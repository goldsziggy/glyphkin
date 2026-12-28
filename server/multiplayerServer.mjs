import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import {
  computeNetworkFingerprint,
  evaluateServerNetworkPolicy,
  generateRoomCode,
  isPrivateLanIp,
  listLocalLanIpv4Addresses,
  normalizeRoomCode,
  resolveCanonicalClientIp,
  signProbeToken,
  verifyProbeToken,
} from './networkPolicyServer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAX_MESSAGE_BYTES = 32 * 1024;
const MAX_ROOMS_PER_NETWORK = 8;
const MAX_MSGS_PER_SECOND = 45;
const ROOM_IDLE_TTL_MS = 1000 * 60 * 60; // 1 hour
const BATTLE_TICK_MS = 150;

// Load lightweight static combat data once so server authority uses exact monster/move stats!
const DATA_DIR = path.resolve(__dirname, '..', 'src', 'data');
let MONSTERS_BY_ID = new Map();
let MOVES_BY_ID = new Map();
try {
  const rawMonsters = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'monsters.json'), 'utf8'));
  for (const m of rawMonsters) MONSTERS_BY_ID.set(m.id, m);
  const rawMoves = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'moves.json'), 'utf8'));
  for (const mv of rawMoves) MOVES_BY_ID.set(mv.id, mv);
} catch {
  // Fallback when running in trimmed environments
}

const ELEMENT_CHART = {
  Ember: { Ember: 0.75, Tide: 0.75, Volt: 1.0, Terra: 1.5, Gloom: 1.0 },
  Tide: { Ember: 1.5, Tide: 0.75, Volt: 0.75, Terra: 1.5, Gloom: 1.0 },
  Volt: { Ember: 1.0, Tide: 1.5, Volt: 0.75, Terra: 0.75, Gloom: 1.5 },
  Terra: { Ember: 0.75, Tide: 1.0, Volt: 1.5, Terra: 1.0, Gloom: 0.75 },
  Gloom: { Ember: 1.0, Tide: 1.0, Volt: 0.75, Terra: 1.5, Gloom: 1.5 },
};

const PARRY_WORD_POOL = [
  'dash', 'guard', 'ward', 'brace', 'block', 'flash', 'shift', 'glide',
  'spark', 'frost', 'crest', 'swift', 'prism', 'quill', 'shield', 'valor',
];

const COVER_WORD_POOL = [
  'cover', 'assist', 'aegis', 'ally', 'rally', 'save', 'boost', 'stand',
  'bond', 'link', 'cloak', 'anchor',
];

const GRAND_VERSE_CLAUSES = {
  HomeRowMeadows: ['ash flask dash', 'glad lad salad', 'flash glass flag', 'half sash fall'],
  CanopyReach: ['swift tower plume', 'quiet wind spire', 'write pure power', 'upper tree route'],
  SunkenCaverns: ['bronze cavern vault', 'magic crystal anvil', 'vivid magma cabin', 'marble climb zest'],
  TwinPeakCitadel: ['Crown Shift Valor', 'Noble Peak Aegis', 'Polaris Star Crest', 'Silver Spire Knight'],
  ClockworkFoundry: ['gear-9 spark #40', 'reset-0 valve 12!', 'clock-8 steam 100', 'piston-5 bolt #7'],
  InkwellAbyss: ['starlit ink rhythm', 'zephyr quill abyss', 'phantom tide glyph', 'astral verse codex'],
  CoralScriptReef: ["don't drift, dive!", "tide's calm, steer!", "reef's bright pearl", "let's chart lagoon!"],
  AmberglassDunes: ['blaze across dunes', 'swift mirage sprint', 'golden oasis wind', 'saffron solar burst'],
  VerdantScriptorium: ['living folio bloom', 'verdant bamboo scroll', 'botanical ink canopy', 'serene terrace verse'],
  PrismaticSpire: ['Refract Aurora Crown!', 'Boundless Prism Zenith!', 'Grand Lexicon Symphony!', 'Luminous Spire Ascend!'],
};

const DEFAULT_CONFIG = {
  presetId: 'balanced',
  maxPlayers: 4,
  hpPerExtraPlayer: 0.85,
  atkPerExtraPlayer: 0.14,
  bossPoisePerExtraPlayer: 1,
  simultaneousEnemies: 'scaled_by_players',
  enemyTempoMode: 'team_average',
  enemyTempoScale: 1.0,
  levelSyncMode: 'bolster_underleveled',
  rewardBonusPct: 20,
  pvpLevelCap: 'cap_25',
  pvpWpmHandicap: 'relative_avg',
  pvpAllowOnePotion: false,
  warpPolicy: 'unlocked_regions_only',
};

function clamp(v, min, max) {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function getElementMult(atk, def) {
  if (!atk || atk === 'Universal' || atk === 'Neutral') return 1.0;
  return ELEMENT_CHART[atk]?.[def] ?? 1.0;
}

function computeStat(base, lv) {
  return Math.floor((2 * base * clamp(Math.floor(lv), 1, 50)) / 25) + 8;
}

function computeMaxHp(baseHp, lv) {
  const l = clamp(Math.floor(lv), 1, 50);
  return Math.floor((2 * baseHp * l) / 25) + l + 20;
}

function normalizeConfig(raw = {}, base = DEFAULT_CONFIG) {
  const maxP = raw.maxPlayers === 2 || raw.maxPlayers === 3 || raw.maxPlayers === 4 ? raw.maxPlayers : base.maxPlayers;
  return {
    presetId: ['casual', 'balanced', 'heroic', 'custom'].includes(raw.presetId) ? raw.presetId : base.presetId,
    maxPlayers: maxP,
    hpPerExtraPlayer: typeof raw.hpPerExtraPlayer === 'number' ? Number(clamp(raw.hpPerExtraPlayer, 0.25, 1.5).toFixed(2)) : base.hpPerExtraPlayer,
    atkPerExtraPlayer: typeof raw.atkPerExtraPlayer === 'number' ? Number(clamp(raw.atkPerExtraPlayer, 0, 0.35).toFixed(2)) : base.atkPerExtraPlayer,
    bossPoisePerExtraPlayer: typeof raw.bossPoisePerExtraPlayer === 'number' ? Math.round(clamp(raw.bossPoisePerExtraPlayer, 0, 3)) : base.bossPoisePerExtraPlayer,
    simultaneousEnemies: ['standard', 'scaled_by_players', 'full_3'].includes(raw.simultaneousEnemies) ? raw.simultaneousEnemies : base.simultaneousEnemies,
    enemyTempoMode: ['slowest_player', 'team_average', 'fastest_player', 'cozy_sync'].includes(raw.enemyTempoMode) ? raw.enemyTempoMode : base.enemyTempoMode,
    enemyTempoScale: typeof raw.enemyTempoScale === 'number' ? Number(clamp(raw.enemyTempoScale, 0.6, 1.5).toFixed(2)) : base.enemyTempoScale,
    levelSyncMode: ['none', 'bolster_underleveled', 'sync_to_encounter'].includes(raw.levelSyncMode) ? raw.levelSyncMode : base.levelSyncMode,
    rewardBonusPct: typeof raw.rewardBonusPct === 'number' ? Math.round(clamp(raw.rewardBonusPct, 0, 50)) : base.rewardBonusPct,
    pvpLevelCap: ['raw', 'cap_25', 'cap_50', 'match_lower'].includes(raw.pvpLevelCap) ? raw.pvpLevelCap : base.pvpLevelCap,
    pvpWpmHandicap: ['off', 'relative_avg'].includes(raw.pvpWpmHandicap) ? raw.pvpWpmHandicap : base.pvpWpmHandicap,
    pvpAllowOnePotion: typeof raw.pvpAllowOnePotion === 'boolean' ? raw.pvpAllowOnePotion : base.pvpAllowOnePotion,
    warpPolicy: ['unlocked_regions_only', 'follow_anywhere'].includes(raw.warpPolicy) ? raw.warpPolicy : base.warpPolicy,
  };
}

function computeScaledEnemy(monsterId, level, slotIndex, playerCount, config, isBoss, isAlpha, rematchTier = 0) {
  const def = MONSTERS_BY_ID.get(monsterId) || {
    id: monsterId,
    name: monsterId,
    element: 'Ember',
    baseStats: { hp: 50, atk: 50, def: 48, spd: 50 },
    poisePips: isBoss ? 5 : 3,
    moves: ['ember_jab', 'ember_burst'],
  };
  const extra = Math.max(0, playerCount - 1);
  const rematchScale = 1 + Math.min(0.45, rematchTier * 0.08);
  const rankHp = isBoss ? 1.35 : isAlpha ? 1.25 : 1.0;
  const hpMult = 1 + extra * config.hpPerExtraPlayer;
  const atkMult = 1 + extra * config.atkPerExtraPlayer;
  const defMult = 1 + extra * 0.05;
  const baseHp = computeMaxHp(def.baseStats.hp, level);
  const baseAtk = computeStat(def.baseStats.atk, level);
  const baseDef = computeStat(def.baseStats.def, level);
  const baseSpd = computeStat(def.baseStats.spd, level);
  const maxHp = Math.max(10, Math.round(baseHp * rankHp * rematchScale * hpMult));
  const atk = Math.max(4, Math.round((isAlpha ? baseAtk * 1.12 : baseAtk) * rematchScale * atkMult));
  const defStat = Math.max(4, Math.round(baseDef * (1 + Math.min(0.25, rematchTier * 0.04)) * defMult));
  const spd = Math.max(8, Math.round(baseSpd * (1 + Math.min(0.25, rematchTier * 0.05))));
  const poiseMax = Math.max(2, (def.poisePips || (isBoss ? 5 : 3)) + (isBoss || isAlpha ? extra * config.bossPoisePerExtraPlayer : 0));
  const firstMoveId = (def.moves && def.moves[0]) || 'ember_jab';
  const mv = MOVES_BY_ID.get(firstMoveId) || { id: firstMoveId, name: 'Glyph Strike', power: 36, element: def.element };
  return {
    slotIndex,
    monsterId: def.id,
    name: def.name,
    element: def.element,
    level,
    currentHp: maxHp,
    maxHp,
    atk,
    def: defStat,
    spd,
    isBoss: Boolean(isBoss),
    isAlpha: Boolean(isAlpha),
    terraShielded: def.element === 'Terra',
    attackIntervalMs: 6500,
    attackChargeMs: Math.round(6500 * Math.max(0.15, 0.48 - slotIndex * 0.16)),
    stunMs: 0,
    poiseCurrent: poiseMax,
    poiseMax,
    staggeredMs: 0,
    intentMoveId: mv.id,
    intentMoveName: mv.name,
    intentMovePower: Math.max(28, mv.power || 36),
    intentMoveElement: mv.element || def.element,
    intentTargetPeerId: '',
  };
}

function computeCoopEnemyIntervalMs(enemySpd, players, activeEnemyCount, config) {
  const wpms = players.filter((p) => p.connected).map((p) => clamp(p.rollingWpm || 25, 12, 90));
  let baseline = 25;
  if (wpms.length > 0) {
    if (config.enemyTempoMode === 'slowest_player') baseline = Math.min(...wpms);
    else if (config.enemyTempoMode === 'fastest_player') baseline = Math.max(...wpms);
    else baseline = wpms.reduce((a, b) => a + b, 0) / wpms.length;
  }
  const safeSpd = Math.max(10, enemySpd);
  const safeTempo = clamp(config.enemyTempoScale || 1.0, 0.6, 1.5);
  const baseSec = clamp(((6.5 / (safeSpd / 50)) * (25 / baseline)) / safeTempo, 3.5, 14.0);
  const spread = activeEnemyCount > 1 ? 1.18 : 1.0;
  const cadence = 1 / (1 + Math.max(0, players.length - 1) * 0.08);
  return Math.round(clamp(baseSec * spread * cadence, 2.8, 15.0) * 1000);
}

function computeScalingSummary(playerCount, config) {
  const extra = Math.max(0, playerCount - 1);
  const hpPct = Math.round((1 + extra * config.hpPerExtraPlayer) * 100);
  const atkPct = Math.round((1 + extra * config.atkPerExtraPlayer) * 100);
  const tempo =
    config.enemyTempoMode === 'cozy_sync'
      ? 'Cozy Sync'
      : config.enemyTempoMode === 'slowest_player'
        ? 'Slowest WPM'
        : config.enemyTempoMode === 'fastest_player'
          ? 'Fastest WPM'
          : 'Team Avg WPM';
  return `${playerCount}P · ${hpPct}% HP · ${atkPct}% ATK · ${tempo}`;
}

function sanitizeProfile(raw = {}) {
  const name = String(raw.name || raw.appearance?.playerName || 'Scribe').trim().slice(0, 18) || 'Scribe';
  const style = raw.appearance?.style === 'girl' ? 'girl' : 'boy';
  const presetId = typeof raw.appearance?.presetId === 'string' && raw.appearance.presetId.trim()
    ? raw.appearance.presetId.trim().slice(0, 32)
    : style === 'girl'
      ? 'girl_meadow'
      : 'boy_cobalt';
  return {
    name,
    appearance: { style, presetId, playerName: name },
    rollingWpm: clamp(Number(raw.rollingWpm) || 25, 10, 120),
    mapId: String(raw.mapId || 'HomeRowMeadows').slice(0, 48),
    biome: String(raw.biome || 'HomeRowMeadows').slice(0, 48),
    viewMode: ['exterior', 'gym', 'dojo'].includes(raw.viewMode) ? raw.viewMode : 'exterior',
    leadMonster: raw.leadMonster && typeof raw.leadMonster === 'object' ? raw.leadMonster : null,
    sealsCount: clamp(Math.floor(Number(raw.sealsCount) || 0), 0, 20),
  };
}

function normalizePartyForLevel(squad, targetLevelMode, referenceLevel) {
  return (Array.isArray(squad) ? squad.slice(0, 3) : []).map((m) => {
    const def = MONSTERS_BY_ID.get(m.monsterId);
    const actualLv = clamp(Math.floor(Number(m.level) || 5), 1, 50);
    let effLv = actualLv;
    if (targetLevelMode === 'bolster_underleveled' && actualLv < referenceLevel - 2) {
      effLv = clamp(referenceLevel - 1, 1, 50);
    } else if (targetLevelMode === 'sync_to_encounter') {
      effLv = clamp(referenceLevel, 1, 50);
    } else if (targetLevelMode === 'cap_25') {
      effLv = 25;
    } else if (targetLevelMode === 'cap_50') {
      effLv = 50;
    } else if (targetLevelMode === 'match_lower') {
      effLv = clamp(Math.min(actualLv, Math.max(5, referenceLevel)), 5, 50);
    }
    const baseStats = def?.baseStats || { hp: 50, atk: 50, def: 48, spd: 50 };
    const maxHp = computeMaxHp(baseStats.hp, effLv);
    const hpRatio = m.maxHp > 0 ? clamp(m.currentHp / m.maxHp, 0, 1) : 1;
    const isPvpNormalize = targetLevelMode === 'cap_25' || targetLevelMode === 'cap_50' || targetLevelMode === 'match_lower' || targetLevelMode === 'raw';
    const currentHp = isPvpNormalize ? maxHp : Math.max(m.currentHp > 0 ? 1 : 0, Math.round(maxHp * hpRatio));
    return {
      ...m,
      effectiveLevel: effLv,
      maxHp,
      currentHp,
      atk: computeStat(baseStats.atk, effLv),
      def: computeStat(baseStats.def, effLv),
      spd: computeStat(baseStats.spd, effLv),
      inkBlotHp: isPvpNormalize ? 0 : Math.max(0, Number(m.inkBlotHp) || 0),
      shieldHp: 0,
    };
  });
}

function sendJson(ws, payload) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachMultiplayerServer(httpServer, options = {}) {
  const policyMode = options.policyMode || 'same_network'; // 'lan_only' | 'same_network'
  const trustProxy = Boolean(options.trustProxy);
  const trustedHops = Number(options.trustedHops ?? 1) || 1;
  const testIpHeader = options.testIpHeader || null;
  const probeSecret = crypto.randomBytes(32);

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_MESSAGE_BYTES,
  });

  /** @type {Map<string, any>} */
  const rooms = new Map();
  /** @type {Map<any, any>} */
  const clients = new Map();

  function getRoomsCountForFingerprint(fp) {
    let count = 0;
    for (const r of rooms.values()) {
      if (r.networkFingerprints.has(fp)) count += 1;
    }
    return count;
  }

  function broadcastRoom(room, msg, excludePeerId = null) {
    for (const peer of room.peers.values()) {
      if (excludePeerId && peer.peerId === excludePeerId) continue;
      sendJson(peer.ws, msg);
    }
  }

  function buildRoomSnapshot(room, forPeerId) {
    return {
      roomCode: room.roomCode,
      policyMode: room.policyMode,
      locked: room.locked,
      hasPin: Boolean(room.pin),
      hostPeerId: room.hostPeerId,
      selfPeerId: forPeerId,
      config: room.config,
      peers: Array.from(room.peers.values()).map((p) => ({
        peerId: p.peerId,
        name: p.profile.name,
        appearance: p.profile.appearance,
        isHost: p.peerId === room.hostPeerId,
        rollingWpm: p.profile.rollingWpm,
        mapId: p.presence.mapId,
        biome: p.presence.biome,
        viewMode: p.presence.viewMode,
        status: p.presence.status,
        activeBattleId: p.presence.activeBattleId ?? null,
        activeBattleLabel: p.presence.activeBattleLabel ?? null,
        leadMonster: p.profile.leadMonster,
        sealsCount: p.profile.sealsCount,
        joinedAt: p.joinedAt,
      })),
      lanAddresses: policyMode === 'lan_only' ? listLocalLanIpv4Addresses() : undefined,
      createdAt: room.createdAt,
    };
  }

  function broadcastRoomState(room) {
    for (const peer of room.peers.values()) {
      sendJson(peer.ws, { type: 'room:state', room: buildRoomSnapshot(room, peer.peerId) });
    }
  }

  function emitPresenceSnapshot(room, targetPeer) {
    const others = [];
    for (const peer of room.peers.values()) {
      if (peer.peerId !== targetPeer.peerId) {
        others.push({ ...peer.presence, peerId: peer.peerId });
      }
    }
    sendJson(targetPeer.ws, { type: 'presence:snapshot', peers: others });
  }

  function cleanupPeerTrades(room, peerId, reason = 'Player disconnected') {
    for (const [tradeId, trade] of room.trades.entries()) {
      if (trade.initiatorPeerId === peerId || trade.partnerPeerId === peerId) {
        if (trade.phase !== 'committed' && trade.phase !== 'cancelled' && trade.phase !== 'aborted') {
          trade.phase = trade.phase === 'committing' ? 'aborted' : 'cancelled';
          trade.reason = reason;
          trade.updatedAt = Date.now();
          for (const pid of [trade.initiatorPeerId, trade.partnerPeerId]) {
            const p = room.peers.get(pid);
            if (p) sendJson(p.ws, { type: 'trade:update', session: trade });
          }
        }
        room.trades.delete(tradeId);
      }
    }
  }

  function cleanupPeerCoopBattles(room, peerId) {
    for (const [battleId, battle] of room.coopBattles.entries()) {
      const slot = battle.players.find((p) => p.peerId === peerId);
      if (!slot) continue;
      slot.connected = false;
      battle.tickSeq += 1;
      const connectedCount = battle.players.filter((p) => p.connected).length;
      if (connectedCount === 0) {
        room.coopBattles.delete(battleId);
        continue;
      }
      battle.scalingSummary = computeScalingSummary(connectedCount, room.config);
      battle.lastEventText = `${slot.peerName} disconnected — scaling adjusted for ${connectedCount}P.`;
      broadcastCoopState(room, battle);
    }
  }

  function cleanupPeerPvp(room, peerId) {
    for (const [duelId, duel] of room.pvpDuels.entries()) {
      const slot = duel.players.find((p) => p.peerId === peerId);
      if (!slot || duel.phase === 'finished') continue;
      slot.connected = false;
      const otherTeam = slot.team === 0 ? 1 : 0;
      const teamAlive = duel.players.some((p) => p.team === slot.team && p.connected);
      if (!teamAlive) {
        duel.phase = 'finished';
        duel.winnerTeam = otherTeam;
        duel.winnerNames = duel.players.filter((p) => p.team === otherTeam).map((p) => p.peerName);
        duel.lastEventText = `${slot.peerName} disconnected — ${duel.winnerNames.join(' & ')} win!`;
        duel.tickSeq += 1;
        broadcastPvpState(room, duel, true);
        room.pvpDuels.delete(duelId);
      } else {
        duel.tickSeq += 1;
        broadcastPvpState(room, duel, false);
      }
    }
  }

  function removePeerFromRoom(client) {
    if (!client.roomCode) return;
    const room = rooms.get(client.roomCode);
    client.roomCode = null;
    if (!room) return;
    const peerId = client.peerId;
    room.peers.delete(peerId);
    cleanupPeerTrades(room, peerId, 'Partner left the room');
    cleanupPeerCoopBattles(room, peerId);
    cleanupPeerPvp(room, peerId);
    if (room.dojoChallenge) {
      room.dojoChallenge.runners = room.dojoChallenge.runners.filter((r) => r.peerId !== peerId);
      if (room.dojoChallenge.runners.length === 0) {
        room.dojoChallenge = null;
      } else {
        broadcastRoom(room, { type: 'dojo:state', challenge: room.dojoChallenge });
      }
    }
    if (room.expedition) {
      delete room.expedition.votesByPeerId[peerId];
      room.expedition.participantPeerIds = room.expedition.participantPeerIds.filter((id) => id !== peerId);
      if (room.expedition.participantPeerIds.length === 0) {
        room.expedition = null;
      } else {
        broadcastRoom(room, { type: 'expedition:state', expedition: room.expedition });
      }
    }

    if (room.peers.size === 0) {
      rooms.delete(room.roomCode);
      return;
    }

    if (room.hostPeerId === peerId) {
      const nextHost = room.peers.values().next().value;
      room.hostPeerId = nextHost.peerId;
      room.hostIp = nextHost.clientIp;
    }
    broadcastRoom(room, { type: 'presence:remove', peerId });
    broadcastRoomState(room);
  }

  function broadcastCoopState(room, battle, ended = false) {
    for (const slot of battle.players) {
      const peer = room.peers.get(slot.peerId);
      if (!peer) continue;
      if (ended) {
        sendJson(peer.ws, {
          type: 'coop:ended',
          battleId: battle.battleId,
          outcome: battle.phase === 'victory' ? 'victory' : battle.phase === 'defeat' ? 'defeat' : 'aborted',
          battle,
        });
      } else {
        sendJson(peer.ws, { type: 'coop:state', battle });
      }
    }
  }

  function broadcastPvpState(room, duel, ended = false) {
    for (const slot of duel.players) {
      const peer = room.peers.get(slot.peerId);
      if (!peer) continue;
      if (ended) {
        sendJson(peer.ws, { type: 'pvp:ended', duelId: duel.duelId, duel });
      } else {
        sendJson(peer.ws, { type: 'pvp:state', duel });
      }
    }
  }

  function pickParryWord(excludeChar = '') {
    const pool = PARRY_WORD_POOL.filter((w) => !excludeChar || w[0] !== excludeChar);
    return pool[Math.floor(Math.random() * pool.length)] || 'guard';
  }

  function pickCoverWord(excludeChar = '') {
    const pool = COVER_WORD_POOL.filter((w) => !excludeChar || w[0] !== excludeChar);
    return pool[Math.floor(Math.random() * pool.length)] || 'cover';
  }

  function advanceEnemyWaveIfNeeded(room, battle) {
    const livingEnemies = battle.enemies.filter((e) => e.currentHp > 0);
    if (livingEnemies.length > 0) return;
    if (battle.enemyReserveQueue.length === 0) {
      battle.phase = 'victory';
      battle.activeParries = [];
      battle.grandVerse = null;
      for (const p of battle.players) {
        const peer = room.peers.get(p.peerId);
        if (peer) {
          peer.presence.status = 'exploring';
          peer.presence.activeBattleId = null;
          peer.presence.activeBattleLabel = null;
        }
      }
      broadcastCoopState(room, battle, true);
      room.coopBattles.delete(battle.battleId);
      broadcastRoomState(room);
      return;
    }

    const activePlayers = Math.max(1, battle.players.filter((p) => p.connected).length);
    const desiredSlots =
      room.config.simultaneousEnemies === 'full_3'
        ? 3
        : room.config.simultaneousEnemies === 'standard'
          ? Math.min(2, activePlayers)
          : Math.min(3, activePlayers);
    const nextBatch = battle.enemyReserveQueue.splice(0, desiredSlots);
    battle.enemies = nextBatch.map((spec, idx) => {
      const e = computeScaledEnemy(
        spec.monsterId,
        spec.level,
        idx,
        activePlayers,
        room.config,
        spec.isBoss,
        spec.isAlpha,
        0
      );
      e.attackIntervalMs = computeCoopEnemyIntervalMs(e.spd, battle.players, nextBatch.length, room.config);
      e.attackChargeMs = Math.round(e.attackIntervalMs * Math.max(0.15, 0.45 - idx * 0.14));
      return e;
    });
    battle.lastEventText = `Reinforcements entered: ${battle.enemies.map((e) => e.name).join(', ')}!`;
  }

  function triggerEnemyStrikeOnPlayer(battle, enemy, targetPlayer, damageMultiplier = 1.0) {
    const activeMon = targetPlayer.squad[targetPlayer.activeSquadIndex];
    if (!activeMon || activeMon.currentHp <= 0) return 0;
    const baseDmg =
      (((2 * enemy.level) / 5 + 2) * Math.max(28, enemy.intentMovePower) * (enemy.atk / Math.max(1, activeMon.def))) / 12;
    const stab = enemy.intentMoveElement === enemy.element ? 1.15 : 1.0;
    const typeMult = getElementMult(enemy.intentMoveElement, activeMon.element);
    const pacingScale = enemy.isBoss ? 0.78 : 0.66;
    const finalDmg = Math.max(1, Math.floor(baseDmg * stab * typeMult * pacingScale * damageMultiplier));
    activeMon.currentHp = Math.max(0, activeMon.currentHp - finalDmg);
    if (activeMon.currentHp <= 0) {
      const nextAlive = targetPlayer.squad.findIndex((m) => m.currentHp > 0);
      if (nextAlive >= 0) targetPlayer.activeSquadIndex = nextAlive;
    }
    return finalDmg;
  }

  function checkCoopDefeat(room, battle) {
    const anyAlive = battle.players.some(
      (p) => p.connected && p.squad.some((m) => m.currentHp > 0)
    );
    if (!anyAlive) {
      battle.phase = 'defeat';
      battle.activeParries = [];
      battle.grandVerse = null;
      for (const p of battle.players) {
        const peer = room.peers.get(p.peerId);
        if (peer) {
          peer.presence.status = 'exploring';
          peer.presence.activeBattleId = null;
          peer.presence.activeBattleLabel = null;
        }
      }
      broadcastCoopState(room, battle, true);
      room.coopBattles.delete(battle.battleId);
      broadcastRoomState(room);
      return true;
    }
    return false;
  }

  function maybeTriggerTeamGrandVerse(battle) {
    if (battle.grandVerseTriggered || battle.grandVerse?.active) return;
    const boss = battle.enemies.find((e) => e.isBoss && e.currentHp > 0 && e.currentHp / e.maxHp <= 0.5);
    if (!boss) return;
    battle.grandVerseTriggered = true;
    const pool = GRAND_VERSE_CLAUSES[battle.biomeId] || GRAND_VERSE_CLAUSES.HomeRowMeadows;
    const activePlayers = battle.players.filter((p) => p.connected && p.squad.some((m) => m.currentHp > 0));
    const clauses = activePlayers.map((p, idx) => ({
      peerId: p.peerId,
      peerName: p.peerName,
      phrase: pool[idx % pool.length],
      completed: false,
    }));
    const avgWpm =
      activePlayers.reduce((sum, p) => sum + clamp(p.rollingWpm || 25, 12, 90), 0) /
      Math.max(1, activePlayers.length);
    const charsPerSec = (avgWpm * 5) / 60;
    const longestLen = Math.max(...clauses.map((c) => c.phrase.length), 14);
    const durationMs = Math.round(clamp((longestLen / charsPerSec) * 1.9 + 4.0, 9.0, 18.0) * 1000);
    battle.grandVerse = {
      active: true,
      bossName: boss.name,
      bossSlotIndex: boss.slotIndex,
      clauses,
      durationMs,
      remainingMs: durationMs,
      shattered: false,
    };
    battle.lastEventText = `${boss.name} unleashed a TEAM GRAND VERSE! Complete all clauses together!`;
  }

  // Server tick for Co-op ATB / Parries / Grand Verse / PvP countdown & parries / Dojo timer
  const tickInterval = setInterval(() => {
    const now = Date.now();
    for (const [roomCode, room] of rooms.entries()) {
      if (room.peers.size === 0 && now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        rooms.delete(roomCode);
        continue;
      }

      // Tick Co-op Battles
      for (const battle of Array.from(room.coopBattles.values())) {
        if (battle.phase !== 'active') continue;
        let dirty = false;

        // Tick Team Grand Verse
        if (battle.grandVerse?.active) {
          if (room.config.enemyTempoMode !== 'cozy_sync') {
            battle.grandVerse.remainingMs = Math.max(0, battle.grandVerse.remainingMs - BATTLE_TICK_MS);
            dirty = true;
            if (battle.grandVerse.remainingMs <= 0) {
              const boss = battle.enemies[battle.grandVerse.bossSlotIndex] || battle.enemies[0];
              if (boss && boss.currentHp > 0) {
                for (const p of battle.players) {
                  if (p.connected) triggerEnemyStrikeOnPlayer(battle, boss, p, 0.7);
                }
              }
              battle.grandVerse.active = false;
              battle.lastEventText = `Grand Verse expired! ${boss?.name ?? 'Boss'} struck the squad!`;
              battle.tickSeq += 1;
              if (!checkCoopDefeat(room, battle)) broadcastCoopState(room, battle);
              continue;
            }
          }
        }

        // Tick Active Parries
        for (let i = battle.activeParries.length - 1; i >= 0; i--) {
          const parry = battle.activeParries[i];
          if (parry.resolved) {
            battle.activeParries.splice(i, 1);
            continue;
          }
          parry.remainingMs = Math.max(0, parry.remainingMs - BATTLE_TICK_MS);
          dirty = true;
          if (parry.remainingMs <= 0) {
            const enemy = battle.enemies[parry.attackerSlotIndex];
            const target = battle.players.find((p) => p.peerId === parry.targetPeerId);
            battle.activeParries.splice(i, 1);
            if (enemy && enemy.currentHp > 0 && target) {
              const dmg = triggerEnemyStrikeOnPlayer(battle, enemy, target, 1.0);
              battle.lastEventText = `${enemy.name} hit ${target.peerName} for ${dmg} DMG!`;
              if (checkCoopDefeat(room, battle)) {
                dirty = false;
                break;
              }
            }
          }
        }

        // Tick Enemies ATB (skipped during Cozy Sync or active Grand Verse)
        if (!battle.grandVerse?.active && room.config.enemyTempoMode !== 'cozy_sync') {
          for (const enemy of battle.enemies) {
            if (enemy.currentHp <= 0) continue;
            if (enemy.stunMs > 0) {
              enemy.stunMs = Math.max(0, enemy.stunMs - BATTLE_TICK_MS);
              dirty = true;
              continue;
            }
            if (enemy.staggeredMs > 0) {
              enemy.staggeredMs = Math.max(0, enemy.staggeredMs - BATTLE_TICK_MS);
              dirty = true;
            }
            const hasPendingParry = battle.activeParries.some((p) => p.attackerSlotIndex === enemy.slotIndex);
            if (hasPendingParry) continue;

            enemy.attackChargeMs += BATTLE_TICK_MS;
            if (enemy.attackChargeMs >= enemy.attackIntervalMs) {
              enemy.attackChargeMs = 0;
              const livingPlayers = battle.players.filter(
                (p) => p.connected && p.squad.some((m) => m.currentHp > 0)
              );
              if (livingPlayers.length > 0) {
                const target = livingPlayers[Math.floor(Math.random() * livingPlayers.length)];
                enemy.intentTargetPeerId = target.peerId;
                const parryWord = pickParryWord();
                const coverWord = pickCoverWord(parryWord[0]);
                const targetWpm = clamp(target.rollingWpm || 25, 12, 90);
                const charsPerSec = (targetWpm * 5) / 60;
                const durSec = clamp(
                  ((parryWord.length / charsPerSec) * 1.9 + 1.4) / clamp(room.config.enemyTempoScale, 0.6, 1.5),
                  2.4,
                  7.0
                );
                battle.activeParries.push({
                  parryId: `parry_${crypto.randomBytes(4).toString('hex')}`,
                  attackerSlotIndex: enemy.slotIndex,
                  attackerName: enemy.name,
                  targetPeerId: target.peerId,
                  targetPeerName: target.peerName,
                  moveId: enemy.intentMoveId,
                  moveName: enemy.intentMoveName,
                  movePower: enemy.intentMovePower,
                  moveElement: enemy.intentMoveElement,
                  parryWord,
                  coverWord,
                  durationMs: Math.round(durSec * 1000),
                  remainingMs: Math.round(durSec * 1000),
                  resolved: false,
                });
                battle.lastEventText = `${enemy.name} targets ${target.peerName} — PARRY or COVER!`;
                dirty = true;
              }
            }
          }
        }

        if (dirty && room.coopBattles.has(battle.battleId)) {
          battle.tickSeq += 1;
          broadcastCoopState(room, battle);
        }
      }

      // Tick PvP Duels
      for (const duel of Array.from(room.pvpDuels.values())) {
        if (duel.phase === 'finished') continue;
        let dirty = false;
        if (duel.phase === 'countdown') {
          duel.countdownMs = Math.max(0, duel.countdownMs - BATTLE_TICK_MS);
          dirty = true;
          if (duel.countdownMs <= 0) {
            duel.phase = 'active';
            duel.lastEventText = 'CLASH! Type to cast & deflect!';
          }
        } else if (duel.phase === 'active') {
          for (let i = duel.pendingParries.length - 1; i >= 0; i--) {
            const pp = duel.pendingParries[i];
            pp.remainingMs = Math.max(0, pp.remainingMs - BATTLE_TICK_MS);
            dirty = true;
            if (pp.remainingMs <= 0) {
              duel.pendingParries.splice(i, 1);
              const target = duel.players.find((p) => p.peerId === pp.targetPeerId);
              const attacker = duel.players.find((p) => p.peerId === pp.fromPeerId);
              if (target) {
                const activeMon = target.squad[target.activeSquadIndex];
                if (activeMon && activeMon.currentHp > 0) {
                  activeMon.currentHp = Math.max(0, activeMon.currentHp - pp.rawDamage);
                  if (attacker) attacker.damageDealt += pp.rawDamage;
                  if (activeMon.currentHp <= 0) {
                    const nextIdx = target.squad.findIndex((m) => m.currentHp > 0);
                    if (nextIdx >= 0) target.activeSquadIndex = nextIdx;
                  }
                  duel.lastEventText = `${pp.fromPeerName}'s ${pp.moveName} struck ${target.peerName} for ${pp.rawDamage} DMG!`;
                }
              }
              // Check PvP winner
              const team0Alive = duel.players.some((p) => p.team === 0 && p.squad.some((m) => m.currentHp > 0));
              const team1Alive = duel.players.some((p) => p.team === 1 && p.squad.some((m) => m.currentHp > 0));
              if (!team0Alive || !team1Alive) {
                duel.phase = 'finished';
                duel.winnerTeam = team0Alive ? 0 : 1;
                duel.winnerNames = duel.players.filter((p) => p.team === duel.winnerTeam).map((p) => p.peerName);
                duel.pendingParries = [];
                duel.lastEventText = `${duel.winnerNames.join(' & ')} won the Typing Clash!`;
                duel.tickSeq += 1;
                for (const p of duel.players) {
                  const peer = room.peers.get(p.peerId);
                  if (peer) peer.presence.status = 'exploring';
                }
                broadcastPvpState(room, duel, true);
                room.pvpDuels.delete(duel.duelId);
                broadcastRoomState(room);
                dirty = false;
                break;
              }
            }
          }
        }
        if (dirty && room.pvpDuels.has(duel.duelId)) {
          duel.tickSeq += 1;
          broadcastPvpState(room, duel);
        }
      }

      // Tick Dojo Sprint / Relay
      if (room.dojoChallenge && (room.dojoChallenge.phase === 'countdown' || room.dojoChallenge.phase === 'active')) {
        const ch = room.dojoChallenge;
        if (ch.phase === 'countdown') {
          ch.countdownMs = Math.max(0, ch.countdownMs - BATTLE_TICK_MS);
          if (ch.countdownMs <= 0) ch.phase = 'active';
          broadcastRoom(room, { type: 'dojo:state', challenge: ch });
        } else if (ch.phase === 'active') {
          ch.elapsedMs += BATTLE_TICK_MS;
          if (ch.kind === 'relay' && ch.elapsedMs >= ch.targetTimeMs) {
            ch.phase = 'finished';
            ch.relaySuccess = false;
          }
          broadcastRoom(room, { type: 'dojo:state', challenge: ch });
        }
      }
    }
  }, BATTLE_TICK_MS);
  tickInterval.unref?.();

  // HTTP middleware hook for /api/net-probe & /api/multiplayer-info
  function handleHttpRequest(req, res) {
    const reqUrl = String(req.url || '/').split('?')[0];
    if (reqUrl === '/api/net-probe' && req.method === 'GET') {
      const { ip, hadProxyHeader } = resolveCanonicalClientIp(req, {
        trustProxy,
        trustedHops,
        testOverrideHeader: testIpHeader,
      });
      if (policyMode === 'lan_only' && (hadProxyHeader || !isPrivateLanIp(ip))) {
        res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: false, code: 'ERR_LAN_ONLY', message: 'Local LAN connections only.' }));
        return true;
      }
      const fp = computeNetworkFingerprint(ip);
      const token = fp ? signProbeToken(fp, probeSecret) : null;
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(
        JSON.stringify({
          ok: Boolean(token),
          policyMode,
          token,
          lanAddresses: policyMode === 'lan_only' ? listLocalLanIpv4Addresses() : [],
        })
      );
      return true;
    }
    return false;
  }

  // WebSocket Upgrade Handler
  httpServer.on('upgrade', (req, socket, head) => {
    const urlPath = String(req.url || '/').split('?')[0];
    if (urlPath !== '/ws/multiplayer') {
      socket.destroy();
      return;
    }

    const { ip, hadProxyHeader } = resolveCanonicalClientIp(req, {
      trustProxy,
      trustedHops,
      testOverrideHeader: testIpHeader,
    });

    if (policyMode === 'lan_only') {
      if (hadProxyHeader || !isPrivateLanIp(ip)) {
        socket.write('HTTP/1.1 403 Forbidden\r\nContent-Type: text/plain\r\n\r\nERR_LAN_ONLY');
        socket.destroy();
        return;
      }
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req, ip, hadProxyHeader);
    });
  });

  wss.on('connection', (ws, _req, clientIp, hadProxyHeader) => {
    const peerId = `p_${crypto.randomBytes(5).toString('hex')}`;
    const client = {
      ws,
      peerId,
      clientIp,
      hadProxyHeader,
      roomCode: null,
      msgWindowStart: Date.now(),
      msgCount: 0,
    };
    clients.set(ws, client);

    ws.on('message', (rawBuf) => {
      const now = Date.now();
      if (now - client.msgWindowStart > 1000) {
        client.msgWindowStart = now;
        client.msgCount = 0;
      }
      client.msgCount += 1;
      if (client.msgCount > MAX_MSGS_PER_SECOND) {
        sendJson(ws, { type: 'error', code: 'ERR_RATE_LIMITED', message: 'Rate limit exceeded.' });
        return;
      }

      let msg;
      try {
        msg = JSON.parse(rawBuf.toString('utf8'));
      } catch {
        sendJson(ws, { type: 'error', code: 'ERR_INVALID_PAYLOAD', message: 'Invalid JSON payload.' });
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      handleClientMessage(client, msg);
    });

    ws.on('close', () => {
      removePeerFromRoom(client);
      clients.delete(ws);
    });

    ws.on('error', () => {
      removePeerFromRoom(client);
      clients.delete(ws);
    });
  });

  function extractVerifiedTokenFps(tokens) {
    if (!Array.isArray(tokens)) return [];
    const out = [];
    for (const t of tokens.slice(0, 4)) {
      const fp = verifyProbeToken(t, probeSecret);
      if (fp) out.push(fp);
    }
    return out;
  }

  function handleClientMessage(client, msg) {
    const ws = client.ws;

    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong', ts: Number(msg.ts) || Date.now(), serverTs: Date.now() });
      return;
    }

    if (msg.type === 'room:create') {
      removePeerFromRoom(client);
      const fp = computeNetworkFingerprint(client.clientIp);
      if (!fp) {
        sendJson(ws, { type: 'error', code: 'ERR_NETWORK_MISMATCH', message: 'Could not verify network address.' });
        return;
      }
      if (getRoomsCountForFingerprint(fp) >= MAX_ROOMS_PER_NETWORK) {
        sendJson(ws, { type: 'error', code: 'ERR_RATE_LIMITED', message: 'Too many active rooms on this network.' });
        return;
      }

      let roomCode = generateRoomCode();
      while (rooms.has(roomCode)) roomCode = generateRoomCode();

      const profile = sanitizeProfile(msg.profile);
      const config = normalizeConfig(msg.config || {}, DEFAULT_CONFIG);
      const pin = typeof msg.pin === 'string' ? msg.pin.replace(/\D/g, '').slice(0, 6) : '';
      const fingerprints = new Set([fp, ...extractVerifiedTokenFps(msg.dualStackTokens)]);

      const peerEntry = {
        peerId: client.peerId,
        ws,
        clientIp: client.clientIp,
        profile,
        joinedAt: Date.now(),
        presence: {
          peerId: client.peerId,
          mapId: profile.mapId,
          biome: profile.biome,
          viewMode: profile.viewMode,
          x: 885,
          y: 720,
          vx: 0,
          vy: 0,
          dir: 'down',
          anim: 'idle',
          status: 'exploring',
          activeBattleId: null,
          activeBattleLabel: null,
          ts: Date.now(),
        },
      };

      const room = {
        roomCode,
        policyMode,
        hostPeerId: client.peerId,
        hostIp: client.clientIp,
        networkFingerprints: fingerprints,
        locked: false,
        pin,
        config,
        peers: new Map([[client.peerId, peerEntry]]),
        trades: new Map(),
        coopBattles: new Map(),
        pvpInvites: new Map(),
        pvpDuels: new Map(),
        dojoChallenge: null,
        expedition: null,
        createdAt: Date.now(),
        lastActivityAt: Date.now(),
      };

      rooms.set(roomCode, room);
      client.roomCode = roomCode;
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'room:join') {
      const code = normalizeRoomCode(msg.roomCode);
      const room = rooms.get(code);
      if (!room) {
        sendJson(ws, { type: 'error', code: 'ERR_ROOM_NOT_FOUND', message: `Room "${code || '?'}" not found.` });
        return;
      }
      if (room.locked) {
        sendJson(ws, { type: 'error', code: 'ERR_ROOM_LOCKED', message: 'This room is locked by the host.' });
        return;
      }
      if (room.peers.size >= room.config.maxPlayers) {
        sendJson(ws, { type: 'error', code: 'ERR_ROOM_FULL', message: `Room is full (${room.config.maxPlayers}/${room.config.maxPlayers}).` });
        return;
      }
      if (room.pin) {
        const providedPin = typeof msg.pin === 'string' ? msg.pin.replace(/\D/g, '').slice(0, 6) : '';
        if (providedPin !== room.pin) {
          sendJson(ws, { type: 'error', code: 'ERR_BAD_PIN', message: 'Incorrect room PIN.' });
          return;
        }
      }

      const policyCheck = evaluateServerNetworkPolicy({
        policyMode: room.policyMode,
        clientIp: client.clientIp,
        hostIp: room.hostIp,
        roomFingerprints: Array.from(room.networkFingerprints),
        clientExtraFingerprints: extractVerifiedTokenFps(msg.dualStackTokens),
        hadUntrustedProxyHeader: !trustProxy && client.hadProxyHeader,
      });

      if (!policyCheck.allowed) {
        sendJson(ws, {
          type: 'error',
          code: policyCheck.code || 'ERR_NETWORK_MISMATCH',
          message: policyCheck.message || 'Same-Network Policy blocked this connection.',
        });
        return;
      }

      removePeerFromRoom(client);
      const profile = sanitizeProfile(msg.profile);
      const peerEntry = {
        peerId: client.peerId,
        ws,
        clientIp: client.clientIp,
        profile,
        joinedAt: Date.now(),
        presence: {
          peerId: client.peerId,
          mapId: profile.mapId,
          biome: profile.biome,
          viewMode: profile.viewMode,
          x: 885,
          y: 720,
          vx: 0,
          vy: 0,
          dir: 'down',
          anim: 'idle',
          status: 'exploring',
          activeBattleId: null,
          activeBattleLabel: null,
          ts: Date.now(),
        },
      };

      room.peers.set(client.peerId, peerEntry);
      room.lastActivityAt = Date.now();
      client.roomCode = room.roomCode;

      broadcastRoomState(room);
      emitPresenceSnapshot(room, peerEntry);
      broadcastRoom(room, { type: 'presence:delta', peer: peerEntry.presence }, client.peerId);
      if (room.expedition) sendJson(ws, { type: 'expedition:state', expedition: room.expedition });
      if (room.dojoChallenge) sendJson(ws, { type: 'dojo:state', challenge: room.dojoChallenge });
      return;
    }

    if (msg.type === 'room:leave') {
      removePeerFromRoom(client);
      return;
    }

    const room = client.roomCode ? rooms.get(client.roomCode) : null;
    if (!room) return;
    room.lastActivityAt = Date.now();
    const selfPeer = room.peers.get(client.peerId);
    if (!selfPeer) return;

    if (msg.type === 'room:update_config') {
      if (room.hostPeerId !== client.peerId) return;
      room.config = normalizeConfig(msg.config || {}, room.config);
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'room:set_lock') {
      if (room.hostPeerId !== client.peerId) return;
      room.locked = Boolean(msg.locked);
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'room:kick') {
      if (room.hostPeerId !== client.peerId) return;
      const target = room.peers.get(String(msg.targetPeerId || ''));
      if (!target || target.peerId === client.peerId) return;
      sendJson(target.ws, { type: 'room:kicked', reason: 'Removed by room host.' });
      const targetClient = clients.get(target.ws);
      if (targetClient) removePeerFromRoom(targetClient);
      return;
    }

    if (msg.type === 'presence:update') {
      const p = msg.presence || {};
      const mapChanged =
        (typeof p.mapId === 'string' && p.mapId !== selfPeer.presence.mapId) ||
        (typeof p.viewMode === 'string' && p.viewMode !== selfPeer.presence.viewMode) ||
        (typeof p.status === 'string' && p.status !== selfPeer.presence.status);

      selfPeer.presence = {
        peerId: client.peerId,
        mapId: typeof p.mapId === 'string' ? p.mapId.slice(0, 48) : selfPeer.presence.mapId,
        biome: typeof p.biome === 'string' ? p.biome.slice(0, 48) : selfPeer.presence.biome,
        viewMode: ['exterior', 'gym', 'dojo'].includes(p.viewMode) ? p.viewMode : selfPeer.presence.viewMode,
        x: clamp(Number(p.x) || 0, -200, 4000),
        y: clamp(Number(p.y) || 0, -200, 3000),
        vx: clamp(Number(p.vx) || 0, -1000, 1000),
        vy: clamp(Number(p.vy) || 0, -1000, 1000),
        dir: ['up', 'down', 'left', 'right'].includes(p.dir) ? p.dir : 'down',
        anim: ['idle', 'walk', 'run', 'prism_throw', 'victory_emote'].includes(p.anim) ? p.anim : 'idle',
        status: typeof p.status === 'string' ? p.status.slice(0, 24) : selfPeer.presence.status,
        activeBattleId: p.activeBattleId ?? selfPeer.presence.activeBattleId ?? null,
        activeBattleLabel: p.activeBattleLabel ?? selfPeer.presence.activeBattleLabel ?? null,
        ts: Date.now(),
      };
      if (msg.profile && typeof msg.profile === 'object') {
        const merged = sanitizeProfile({ ...selfPeer.profile, ...msg.profile });
        selfPeer.profile = merged;
      }
      broadcastRoom(room, { type: 'presence:delta', peer: selfPeer.presence }, client.peerId);
      if (mapChanged) broadcastRoomState(room);
      return;
    }

    if (msg.type === 'emote:send') {
      const validEmotes = new Set(['team_up', 'gym_time', 'trade', 'duel', 'nice_parry', 'wait_up']);
      if (!validEmotes.has(msg.emoteId)) return;
      broadcastRoom(room, {
        type: 'emote:event',
        event: {
          peerId: client.peerId,
          peerName: selfPeer.profile.name,
          emoteId: msg.emoteId,
          mapId: String(msg.mapId || selfPeer.presence.mapId),
          viewMode: ['exterior', 'gym', 'dojo'].includes(msg.viewMode) ? msg.viewMode : selfPeer.presence.viewMode,
          ts: Date.now(),
        },
      });
      return;
    }

    if (msg.type === 'party:invite') {
      const target = room.peers.get(String(msg.targetPeerId || ''));
      if (!target || target.peerId === client.peerId) return;
      sendJson(target.ws, {
        type: 'party:invited',
        fromPeerId: client.peerId,
        fromPeerName: selfPeer.profile.name,
        message: String(msg.message || 'Join me on the map!').slice(0, 80),
        mapId: String(msg.mapId || selfPeer.presence.mapId),
        biome: String(msg.biome || selfPeer.presence.biome),
        viewMode: ['exterior', 'gym', 'dojo'].includes(msg.viewMode) ? msg.viewMode : selfPeer.presence.viewMode,
      });
      return;
    }

    // ==================== 2PC ATOMIC MONSTER TRADING ====================
    if (msg.type === 'trade:invite') {
      const target = room.peers.get(String(msg.targetPeerId || ''));
      if (!target || target.peerId === client.peerId) return;
      const tradeId = `tr_${crypto.randomBytes(5).toString('hex')}`;
      const session = {
        tradeId,
        phase: 'invited',
        initiatorPeerId: client.peerId,
        partnerPeerId: target.peerId,
        participants: {
          [client.peerId]: {
            peerId: client.peerId,
            peerName: selfPeer.profile.name,
            offeredMonster: null,
            offeredFrom: null,
            locked: false,
            confirmed: false,
            canTradeAway: true,
          },
          [target.peerId]: {
            peerId: target.peerId,
            peerName: target.profile.name,
            offeredMonster: null,
            offeredFrom: null,
            locked: false,
            confirmed: false,
            canTradeAway: true,
          },
        },
        updatedAt: Date.now(),
      };
      room.trades.set(tradeId, session);
      sendJson(ws, { type: 'trade:update', session });
      sendJson(target.ws, { type: 'trade:update', session });
      return;
    }

    if (msg.type === 'trade:respond') {
      const trade = room.trades.get(String(msg.tradeId || ''));
      if (!trade || trade.phase !== 'invited' || trade.partnerPeerId !== client.peerId) return;
      if (!msg.accept) {
        trade.phase = 'cancelled';
        trade.reason = `${selfPeer.profile.name} declined the trade.`;
        trade.updatedAt = Date.now();
        for (const pid of [trade.initiatorPeerId, trade.partnerPeerId]) {
          const p = room.peers.get(pid);
          if (p) sendJson(p.ws, { type: 'trade:update', session: trade });
        }
        room.trades.delete(trade.tradeId);
        return;
      }
      trade.phase = 'negotiating';
      trade.updatedAt = Date.now();
      for (const pid of [trade.initiatorPeerId, trade.partnerPeerId]) {
        const p = room.peers.get(pid);
        if (p) {
          p.presence.status = 'trading';
          sendJson(p.ws, { type: 'trade:update', session: trade });
        }
      }
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'trade:set_offer') {
      const trade = room.trades.get(String(msg.tradeId || ''));
      if (!trade || !trade.participants[client.peerId]) return;
      if (trade.phase !== 'negotiating' && trade.phase !== 'locked') return;
      const part = trade.participants[client.peerId];
      part.offeredMonster = msg.monster || null;
      part.offeredFrom = msg.from === 'party' || msg.from === 'box' ? msg.from : null;
      part.canTradeAway = Boolean(msg.canTradeAway);
      // Changing an offer always unlocks & unconfirms both sides for safety!
      for (const p of Object.values(trade.participants)) {
        p.locked = false;
        p.confirmed = false;
      }
      trade.phase = 'negotiating';
      trade.updatedAt = Date.now();
      for (const pid of [trade.initiatorPeerId, trade.partnerPeerId]) {
        const p = room.peers.get(pid);
        if (p) sendJson(p.ws, { type: 'trade:update', session: trade });
      }
      return;
    }

    if (msg.type === 'trade:set_lock') {
      const trade = room.trades.get(String(msg.tradeId || ''));
      if (!trade || !trade.participants[client.peerId]) return;
      if (trade.phase !== 'negotiating' && trade.phase !== 'locked') return;
      const part = trade.participants[client.peerId];
      if (msg.locked && (!part.offeredMonster || !part.canTradeAway)) return;
      part.locked = Boolean(msg.locked);
      if (!part.locked) {
        for (const p of Object.values(trade.participants)) p.confirmed = false;
      }
      const allLocked = Object.values(trade.participants).every(
        (p) => p.locked && p.offeredMonster && p.canTradeAway
      );
      trade.phase = allLocked ? 'locked' : 'negotiating';
      trade.updatedAt = Date.now();
      for (const pid of [trade.initiatorPeerId, trade.partnerPeerId]) {
        const p = room.peers.get(pid);
        if (p) sendJson(p.ws, { type: 'trade:update', session: trade });
      }
      return;
    }

    if (msg.type === 'trade:confirm') {
      const trade = room.trades.get(String(msg.tradeId || ''));
      if (!trade || trade.phase !== 'locked' || !trade.participants[client.peerId]) return;
      trade.participants[client.peerId].confirmed = true;
      const allConfirmed = Object.values(trade.participants).every(
        (p) => p.locked && p.confirmed && p.offeredMonster && p.canTradeAway
      );
      if (!allConfirmed) {
        trade.updatedAt = Date.now();
        for (const pid of [trade.initiatorPeerId, trade.partnerPeerId]) {
          const p = room.peers.get(pid);
          if (p) sendJson(p.ws, { type: 'trade:update', session: trade });
        }
        return;
      }

      // Atomic Commit with unique tradeTxId
      trade.phase = 'committed';
      trade.updatedAt = Date.now();
      const tradeTxId = `tx_${crypto.randomBytes(8).toString('hex')}`;
      const pA = trade.participants[trade.initiatorPeerId];
      const pB = trade.participants[trade.partnerPeerId];
      const peerA = room.peers.get(trade.initiatorPeerId);
      const peerB = room.peers.get(trade.partnerPeerId);

      const committedAt = Date.now();
      const monForA = { ...pB.offeredMonster, isTraded: true, tradedFromName: pB.peerName };
      const monForB = { ...pA.offeredMonster, isTraded: true, tradedFromName: pA.peerName };

      if (peerA) {
        peerA.presence.status = 'exploring';
        sendJson(peerA.ws, { type: 'trade:update', session: trade });
        sendJson(peerA.ws, {
          type: 'trade:commit',
          receipt: {
            tradeTxId,
            tradeId: trade.tradeId,
            committedAt,
            fromPeerId: pB.peerId,
            fromPeerName: pB.peerName,
            toPeerId: pA.peerId,
            toPeerName: pA.peerName,
            sentMonsterUid: pA.offeredMonster.uid,
            receivedMonster: monForA,
          },
        });
      }
      if (peerB) {
        peerB.presence.status = 'exploring';
        sendJson(peerB.ws, { type: 'trade:update', session: trade });
        sendJson(peerB.ws, {
          type: 'trade:commit',
          receipt: {
            tradeTxId,
            tradeId: trade.tradeId,
            committedAt,
            fromPeerId: pA.peerId,
            fromPeerName: pA.peerName,
            toPeerId: pB.peerId,
            toPeerName: pB.peerName,
            sentMonsterUid: pB.offeredMonster.uid,
            receivedMonster: monForB,
          },
        });
      }
      room.trades.delete(trade.tradeId);
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'trade:cancel') {
      const trade = room.trades.get(String(msg.tradeId || ''));
      if (!trade || !trade.participants[client.peerId]) return;
      if (trade.phase === 'committed') return;
      trade.phase = 'cancelled';
      trade.reason = `${selfPeer.profile.name} cancelled the trade.`;
      trade.updatedAt = Date.now();
      for (const pid of [trade.initiatorPeerId, trade.partnerPeerId]) {
        const p = room.peers.get(pid);
        if (p) {
          p.presence.status = 'exploring';
          sendJson(p.ws, { type: 'trade:update', session: trade });
        }
      }
      room.trades.delete(trade.tradeId);
      broadcastRoomState(room);
      return;
    }

    // ==================== CO-OP BATTLES ====================
    if (msg.type === 'coop:start') {
      const payload = msg.payload || {};
      const battleId = `coop_${crypto.randomBytes(5).toString('hex')}`;
      const isTrainerOrBoss = ['trainer', 'gym_acolyte', 'gym_master'].includes(payload.kind);
      const isBoss = payload.kind === 'gym_master';
      const isAlpha = payload.kind === 'alpha' || payload.kind === 'mythical';
      const enemyIds = Array.isArray(payload.enemyIds) && payload.enemyIds.length > 0 ? payload.enemyIds : ['gk_011'];
      const enemyLevel = clamp(Math.floor(Number(payload.enemyLevel) || 8), 1, 50);

      const initiatorSlot = {
        peerId: client.peerId,
        peerName: selfPeer.profile.name,
        appearancePresetId: selfPeer.profile.appearance.presetId,
        rollingWpm: selfPeer.profile.rollingWpm,
        squad: normalizePartyForLevel(payload.initialSquad, room.config.levelSyncMode, enemyLevel),
        activeSquadIndex: 0,
        flow: 0,
        connected: true,
        wordsTyped: 0,
        totalTypos: 0,
        parriesLanded: 0,
        coverParriesLanded: 0,
        damageDealt: 0,
        cozyTurnReady: false,
        catchAttempted: false,
        catchSuccess: false,
      };
      const firstAlive = initiatorSlot.squad.findIndex((m) => m.currentHp > 0);
      if (firstAlive >= 0) initiatorSlot.activeSquadIndex = firstAlive;

      const allSpecs = enemyIds.map((id, idx) => ({
        monsterId: id,
        level: enemyLevel + (idx === 0 && isBoss ? 1 : 0),
        isBoss: isBoss && idx === 0,
        isAlpha,
      }));

      // Initial active count (scales further when allies drop in!)
      const activeSpecs = allSpecs.slice(0, isTrainerOrBoss ? Math.min(2, allSpecs.length) : Math.min(3, allSpecs.length));
      const reserveQueue = allSpecs.slice(activeSpecs.length);

      const enemies = activeSpecs.map((spec, idx) => {
        const e = computeScaledEnemy(
          spec.monsterId,
          spec.level,
          idx,
          1,
          room.config,
          spec.isBoss,
          spec.isAlpha,
          payload.rematchTier || 0
        );
        e.attackIntervalMs = computeCoopEnemyIntervalMs(e.spd, [initiatorSlot], activeSpecs.length, room.config);
        e.attackChargeMs = Math.round(e.attackIntervalMs * Math.max(0.15, 0.45 - idx * 0.14));
        return e;
      });

      const battle = {
        battleId,
        kind: payload.kind || 'trainer',
        biomeId: payload.biomeId || selfPeer.presence.biome || 'HomeRowMeadows',
        mapId: payload.mapId || selfPeer.presence.mapId || 'HomeRowMeadows',
        label: String(payload.label || 'Co-op Battle').slice(0, 64),
        seed: Math.floor(Math.random() * 1_000_000),
        phase: 'active',
        trainerId: payload.trainerId,
        trainerOverride: payload.trainerOverride,
        encounterRank: payload.encounterRank,
        isExpedition: Boolean(payload.isExpedition),
        players: [initiatorSlot],
        enemies,
        enemyReserveQueue: reserveQueue,
        activeParries: [],
        grandVerse: null,
        grandVerseTriggered: false,
        teamFlowLinkCount: 0,
        lastLinkPeerId: null,
        catchableWild: payload.kind === 'wild' || payload.kind === 'alpha' || payload.kind === 'mythical',
        catchUnlocked: false,
        rewardMultiplier: 1.0,
        scalingSummary: computeScalingSummary(1, room.config),
        lastEventText: `${selfPeer.profile.name} initiated ${payload.label || 'a Co-op Battle'}!`,
        tickSeq: 1,
      };

      room.coopBattles.set(battleId, battle);
      selfPeer.presence.status = 'in_battle';
      selfPeer.presence.activeBattleId = battleId;
      selfPeer.presence.activeBattleLabel = battle.label;

      broadcastCoopState(room, battle);
      broadcastRoomState(room);

      // Invite teammates in the room (or explicitly invited peers)
      const inviteIds = Array.isArray(msg.invitedPeerIds) && msg.invitedPeerIds.length > 0
        ? msg.invitedPeerIds
        : Array.from(room.peers.keys()).filter((id) => id !== client.peerId);
      for (const pid of inviteIds) {
        const peer = room.peers.get(pid);
        if (!peer || peer.peerId === client.peerId) continue;
        sendJson(peer.ws, {
          type: 'coop:invite',
          battleId,
          fromPeerId: client.peerId,
          fromPeerName: selfPeer.profile.name,
          label: battle.label,
          kind: battle.kind,
          biomeId: battle.biomeId,
        });
      }
      return;
    }

    if (msg.type === 'coop:join') {
      const battle = room.coopBattles.get(String(msg.battleId || ''));
      if (!battle || battle.phase !== 'active') return;
      const existing = battle.players.find((p) => p.peerId === client.peerId);
      if (existing) {
        existing.connected = true;
        broadcastCoopState(room, battle);
        return;
      }
      if (battle.players.length >= room.config.maxPlayers) return;

      const prevCount = Math.max(1, battle.players.filter((p) => p.connected).length);
      const refLevel = battle.enemies[0]?.level || 8;
      const newSlot = {
        peerId: client.peerId,
        peerName: selfPeer.profile.name,
        appearancePresetId: selfPeer.profile.appearance.presetId,
        rollingWpm: selfPeer.profile.rollingWpm,
        squad: normalizePartyForLevel(msg.squad, room.config.levelSyncMode, refLevel),
        activeSquadIndex: 0,
        flow: 0,
        connected: true,
        wordsTyped: 0,
        totalTypos: 0,
        parriesLanded: 0,
        coverParriesLanded: 0,
        damageDealt: 0,
        cozyTurnReady: false,
        catchAttempted: false,
        catchSuccess: false,
      };
      const firstAlive = newSlot.squad.findIndex((m) => m.currentHp > 0);
      if (firstAlive >= 0) newSlot.activeSquadIndex = firstAlive;
      battle.players.push(newSlot);

      const newCount = battle.players.filter((p) => p.connected).length;
      const prevHpMult = 1 + Math.max(0, prevCount - 1) * room.config.hpPerExtraPlayer;
      const nextHpMult = 1 + Math.max(0, newCount - 1) * room.config.hpPerExtraPlayer;
      const hpRatioScale = nextHpMult / Math.max(1, prevHpMult);
      const prevAtkMult = 1 + Math.max(0, prevCount - 1) * room.config.atkPerExtraPlayer;
      const nextAtkMult = 1 + Math.max(0, newCount - 1) * room.config.atkPerExtraPlayer;
      const atkRatioScale = nextAtkMult / Math.max(1, prevAtkMult);

      // Pull in an extra reserve enemy if simultaneous policy calls for it
      const desiredSlots =
        room.config.simultaneousEnemies === 'full_3'
          ? 3
          : room.config.simultaneousEnemies === 'scaled_by_players'
            ? Math.min(3, newCount)
            : Math.min(2, newCount);
      while (battle.enemies.length < desiredSlots && battle.enemyReserveQueue.length > 0) {
        const spec = battle.enemyReserveQueue.shift();
        const extraEnemy = computeScaledEnemy(
          spec.monsterId,
          spec.level,
          battle.enemies.length,
          newCount,
          room.config,
          spec.isBoss,
          spec.isAlpha,
          0
        );
        battle.enemies.push(extraEnemy);
      }

      for (const e of battle.enemies) {
        if (e.currentHp > 0) {
          const pct = e.currentHp / Math.max(1, e.maxHp);
          e.maxHp = Math.max(e.maxHp, Math.round(e.maxHp * hpRatioScale));
          e.currentHp = Math.max(1, Math.round(e.maxHp * pct));
          e.atk = Math.max(e.atk, Math.round(e.atk * atkRatioScale));
          e.attackIntervalMs = computeCoopEnemyIntervalMs(e.spd, battle.players, battle.enemies.length, room.config);
        }
      }

      battle.rewardMultiplier = Number((1 + room.config.rewardBonusPct / 100).toFixed(2));
      battle.scalingSummary = computeScalingSummary(newCount, room.config);
      battle.lastEventText = `${selfPeer.profile.name} joined the battle! (${battle.scalingSummary})`;
      battle.tickSeq += 1;

      selfPeer.presence.status = 'in_battle';
      selfPeer.presence.activeBattleId = battle.battleId;
      selfPeer.presence.activeBattleLabel = battle.label;

      broadcastCoopState(room, battle);
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'coop:cast_word') {
      const p = msg.payload || {};
      const battle = room.coopBattles.get(String(p.battleId || ''));
      if (!battle || battle.phase !== 'active') return;
      const slot = battle.players.find((pl) => pl.peerId === client.peerId);
      if (!slot) return;
      const attacker = slot.squad[slot.activeSquadIndex];
      if (!attacker || attacker.currentHp <= 0) return;

      let target = battle.enemies[p.targetEnemySlot];
      if (!target || target.currentHp <= 0) {
        target = battle.enemies.find((e) => e.currentHp > 0);
      }
      if (!target) return;

      const move = MOVES_BY_ID.get(p.moveId) || {
        id: p.moveId || 'quick_jab',
        name: p.moveId || 'Glyph Strike',
        element: attacker.element,
        power: 35,
        slot: 'Quick Jab',
      };

      const typos = Math.max(0, Math.floor(Number(p.typos) || 0));
      const wordWpm = clamp(Number(p.wordWpm) || slot.rollingWpm || 25, 10, 120);
      const ratio = wordWpm / Math.max(10, slot.rollingWpm || 25);
      const speedMult = clamp(0.85 + 0.3 * ratio, 0.85, 1.25);
      const cleanMult = typos <= 0 ? 1.15 : typos === 1 ? 1.0 : 0.85;
      const flowCrit = Boolean(p.useFlowCrit && slot.flow >= 100) ? 1.5 : 1.0;

      // Team Flow Link: clean words from alternating teammates stack up to x4 (+15% DMG)
      if (typos === 0) {
        if (battle.lastLinkPeerId && battle.lastLinkPeerId !== client.peerId) {
          battle.teamFlowLinkCount = Math.min(4, battle.teamFlowLinkCount + 1);
        } else if (battle.teamFlowLinkCount === 0) {
          battle.teamFlowLinkCount = 1;
        }
        battle.lastLinkPeerId = client.peerId;
      } else {
        battle.teamFlowLinkCount = 0;
        battle.lastLinkPeerId = null;
      }
      const linkMult = 1 + Math.max(0, battle.teamFlowLinkCount - 1) * 0.05;
      const staggerMult = target.staggeredMs > 0 ? 1.5 : 1.0;

      const baseDmg =
        (((2 * attacker.effectiveLevel) / 5 + 2) * Math.max(20, move.power || 35) * (attacker.atk / Math.max(1, target.def))) / 12;
      const stab = move.element === attacker.element ? 1.25 : 1.0;
      const typeMult = getElementMult(move.element, target.element);
      const dmg = Math.max(1, Math.floor(baseDmg * stab * typeMult * speedMult * cleanMult * flowCrit * linkMult * staggerMult));

      target.currentHp = Math.max(0, target.currentHp - dmg);
      if (target.poiseCurrent > 0) {
        target.poiseCurrent = Math.max(0, target.poiseCurrent - (typeMult > 1 ? 2 : 1));
        if (target.poiseCurrent === 0) {
          target.staggeredMs = 6000;
          target.stunMs = Math.max(target.stunMs, 2500);
        }
      }

      slot.wordsTyped += 1;
      slot.totalTypos += typos;
      slot.damageDealt += dmg;
      slot.flow = flowCrit > 1 ? 0 : clamp(slot.flow + (typos === 0 ? 18 + battle.teamFlowLinkCount * 2 : 10), 0, 100);
      slot.cozyTurnReady = true;

      // Check wild catch unlock threshold (<= 30% HP or <= 40% if staggered)
      if (battle.catchableWild && target.currentHp > 0) {
        const thresh = target.staggeredMs > 0 ? 0.4 : 0.3;
        if (target.currentHp / Math.max(1, target.maxHp) <= thresh) {
          battle.catchUnlocked = true;
        }
      }

      const linkLabel = battle.teamFlowLinkCount >= 2 ? ` [Link x${battle.teamFlowLinkCount}!]` : '';
      battle.lastEventText = `${slot.peerName}'s ${attacker.name} cast ${move.name} for ${dmg} DMG!${linkLabel}`;

      // Cozy Turn-Synced round check: when all connected living players have acted, each living enemy strikes once!
      if (room.config.enemyTempoMode === 'cozy_sync' && !battle.grandVerse?.active) {
        const livingPlayers = battle.players.filter((pl) => pl.connected && pl.squad.some((m) => m.currentHp > 0));
        if (livingPlayers.length > 0 && livingPlayers.every((pl) => pl.cozyTurnReady)) {
          for (const pl of livingPlayers) pl.cozyTurnReady = false;
          for (const e of battle.enemies) {
            if (e.currentHp <= 0) continue;
            const victim = livingPlayers[Math.floor(Math.random() * livingPlayers.length)];
            triggerEnemyStrikeOnPlayer(battle, e, victim, 0.85);
          }
          if (checkCoopDefeat(room, battle)) return;
        }
      }

      maybeTriggerTeamGrandVerse(battle);
      battle.tickSeq += 1;
      advanceEnemyWaveIfNeeded(room, battle);
      if (room.coopBattles.has(battle.battleId)) {
        broadcastCoopState(room, battle);
      }
      return;
    }

    if (msg.type === 'coop:parry') {
      const battle = room.coopBattles.get(String(msg.battleId || ''));
      if (!battle || battle.phase !== 'active') return;
      const idx = battle.activeParries.findIndex((p) => p.parryId === msg.parryId && !p.resolved);
      if (idx < 0) return;
      const parry = battle.activeParries[idx];
      const actor = battle.players.find((p) => p.peerId === client.peerId);
      const target = battle.players.find((p) => p.peerId === parry.targetPeerId);
      if (!actor || !target) return;

      if (msg.success) {
        parry.resolved = true;
        parry.resolvedByPeerId = client.peerId;
        parry.wasCover = Boolean(msg.isCover && client.peerId !== parry.targetPeerId);
        battle.activeParries.splice(idx, 1);

        actor.parriesLanded += 1;
        actor.flow = clamp(actor.flow + 20, 0, 100);
        if (parry.wasCover) {
          actor.coverParriesLanded += 1;
          target.flow = clamp(target.flow + 15, 0, 100);
          battle.lastEventText = `🛡️ COVER PARRY! ${actor.peerName} shielded ${target.peerName} (+15% Flow both)!`;
        } else {
          battle.lastEventText = `⚡ ${actor.peerName} PARRIED ${parry.attackerName}'s ${parry.moveName}!`;
        }
        battle.tickSeq += 1;
        broadcastCoopState(room, battle);
      }
      return;
    }

    if (msg.type === 'coop:grand_verse_clause') {
      const battle = room.coopBattles.get(String(msg.battleId || ''));
      if (!battle || !battle.grandVerse?.active) return;
      const clause = battle.grandVerse.clauses[msg.clauseIndex];
      if (!clause || clause.completed) return;
      clause.completed = true;
      clause.completedByPeerId = client.peerId;
      const allDone = battle.grandVerse.clauses.every((c) => c.completed);
      if (allDone) {
        battle.grandVerse.shattered = true;
        battle.grandVerse.active = false;
        const boss = battle.enemies[battle.grandVerse.bossSlotIndex] || battle.enemies[0];
        if (boss) {
          boss.stunMs = 3000;
          boss.staggeredMs = 6000;
          boss.poiseCurrent = 0;
        }
        for (const p of battle.players) {
          if (p.connected) p.flow = 100;
        }
        battle.lastEventText = `🌟 TEAM GRAND VERSE SHATTERED! Boss stunned 3s & all allies at 100% Flow!`;
      } else {
        const doneCount = battle.grandVerse.clauses.filter((c) => c.completed).length;
        battle.lastEventText = `${selfPeer.profile.name} completed a Grand Verse clause (${doneCount}/${battle.grandVerse.clauses.length})!`;
      }
      battle.tickSeq += 1;
      broadcastCoopState(room, battle);
      return;
    }

    if (msg.type === 'coop:swap') {
      const battle = room.coopBattles.get(String(msg.battleId || ''));
      if (!battle) return;
      const slot = battle.players.find((p) => p.peerId === client.peerId);
      if (!slot) return;
      const idx = Math.floor(Number(msg.squadIndex));
      if (idx >= 0 && idx < slot.squad.length && slot.squad[idx].currentHp > 0) {
        slot.activeSquadIndex = idx;
        battle.lastEventText = `${slot.peerName} swapped to ${slot.squad[idx].name}!`;
        battle.tickSeq += 1;
        broadcastCoopState(room, battle);
      }
      return;
    }

    if (msg.type === 'coop:heal_self') {
      const battle = room.coopBattles.get(String(msg.battleId || ''));
      if (!battle) return;
      const slot = battle.players.find((p) => p.peerId === client.peerId);
      if (!slot) return;
      const mon = slot.squad[Math.floor(Number(msg.squadIndex))];
      if (!mon) return;
      if (msg.revive && mon.currentHp <= 0) {
        mon.currentHp = Math.min(mon.maxHp, Math.max(1, Math.round(Number(msg.healAmount) || mon.maxHp * 0.5)));
      } else if (mon.currentHp > 0) {
        mon.currentHp = Math.min(mon.maxHp, mon.currentHp + Math.max(1, Math.round(Number(msg.healAmount) || 20)));
      }
      battle.lastEventText = `${slot.peerName} restored ${mon.name}!`;
      battle.tickSeq += 1;
      broadcastCoopState(room, battle);
      return;
    }

    if (msg.type === 'coop:catch_result') {
      const battle = room.coopBattles.get(String(msg.battleId || ''));
      if (!battle || !battle.catchableWild) return;
      const slot = battle.players.find((p) => p.peerId === client.peerId);
      if (!slot) return;
      slot.catchAttempted = true;
      slot.catchSuccess = Boolean(msg.caught);
      battle.lastEventText = msg.caught
        ? `✨ ${slot.peerName} Soul-Bound ${battle.enemies[0]?.name ?? 'the wild Glyphkin'}${msg.pristine ? ' (★ PRISTINE!)' : ''}!`
        : `${slot.peerName}'s Soul-Binding orb broke free!`;
      // End wild raid as victory once all connected players have resolved their catch (or if enemy defeated)
      const allCaughtOrTried = battle.players
        .filter((p) => p.connected)
        .every((p) => p.catchAttempted);
      if (allCaughtOrTried && battle.players.some((p) => p.catchSuccess)) {
        battle.phase = 'victory';
        for (const p of battle.players) {
          const peer = room.peers.get(p.peerId);
          if (peer) {
            peer.presence.status = 'exploring';
            peer.presence.activeBattleId = null;
            peer.presence.activeBattleLabel = null;
          }
        }
        battle.tickSeq += 1;
        broadcastCoopState(room, battle, true);
        room.coopBattles.delete(battle.battleId);
        broadcastRoomState(room);
        return;
      }
      battle.tickSeq += 1;
      broadcastCoopState(room, battle);
      return;
    }

    if (msg.type === 'coop:leave') {
      const battle = room.coopBattles.get(String(msg.battleId || ''));
      if (!battle) return;
      selfPeer.presence.status = 'exploring';
      selfPeer.presence.activeBattleId = null;
      selfPeer.presence.activeBattleLabel = null;
      cleanupPeerCoopBattles(room, client.peerId);
      broadcastRoomState(room);
      return;
    }

    // ==================== REAL-TIME PVP CLASHES ====================
    if (msg.type === 'pvp:invite') {
      const target = room.peers.get(String(msg.targetPeerId || ''));
      if (!target || target.peerId === client.peerId) return;
      const inviteId = `pvp_${crypto.randomBytes(5).toString('hex')}`;
      const cfg = {
        mode: msg.config?.mode === '2v2' ? '2v2' : '1v1',
        levelCap: ['raw', 'cap_25', 'cap_50', 'match_lower'].includes(msg.config?.levelCap)
          ? msg.config.levelCap
          : room.config.pvpLevelCap,
        wpmHandicap: ['off', 'relative_avg'].includes(msg.config?.wpmHandicap)
          ? msg.config.wpmHandicap
          : room.config.pvpWpmHandicap,
        allowOnePotion: Boolean(msg.config?.allowOnePotion ?? room.config.pvpAllowOnePotion),
      };
      room.pvpInvites.set(inviteId, {
        inviteId,
        fromPeerId: client.peerId,
        targetPeerId: target.peerId,
        config: cfg,
        biomeId: msg.biomeId || selfPeer.presence.biome || 'HomeRowMeadows',
        fromSquad: msg.squad || [],
        createdAt: Date.now(),
      });
      sendJson(target.ws, {
        type: 'pvp:invited',
        inviteId,
        fromPeerId: client.peerId,
        fromPeerName: selfPeer.profile.name,
        config: cfg,
        biomeId: msg.biomeId || selfPeer.presence.biome || 'HomeRowMeadows',
      });
      return;
    }

    if (msg.type === 'pvp:respond') {
      const inv = room.pvpInvites.get(String(msg.inviteId || ''));
      if (!inv || inv.targetPeerId !== client.peerId) return;
      room.pvpInvites.delete(inv.inviteId);
      if (!msg.accept) return;

      const peerA = room.peers.get(inv.fromPeerId);
      const peerB = room.peers.get(inv.targetPeerId);
      if (!peerA || !peerB) return;

      const leadLvA = inv.fromSquad?.[0]?.level || 15;
      const leadLvB = msg.squad?.[0]?.level || 15;
      const lowerLv = Math.min(leadLvA, leadLvB);

      const duelId = `duel_${crypto.randomBytes(5).toString('hex')}`;
      const duel = {
        duelId,
        config: inv.config,
        biomeId: inv.biomeId,
        seed: Math.floor(Math.random() * 1_000_000),
        phase: 'countdown',
        countdownMs: 2400,
        players: [
          {
            peerId: peerA.peerId,
            peerName: peerA.profile.name,
            appearancePresetId: peerA.profile.appearance.presetId,
            team: 0,
            rollingWpm: peerA.profile.rollingWpm,
            squad: normalizePartyForLevel(inv.fromSquad, inv.config.levelCap, lowerLv),
            activeSquadIndex: 0,
            flow: 0,
            potionsUsed: 0,
            wordsTyped: 0,
            totalTypos: 0,
            parriesLanded: 0,
            damageDealt: 0,
            connected: true,
          },
          {
            peerId: peerB.peerId,
            peerName: peerB.profile.name,
            appearancePresetId: peerB.profile.appearance.presetId,
            team: 1,
            rollingWpm: peerB.profile.rollingWpm,
            squad: normalizePartyForLevel(msg.squad || [], inv.config.levelCap, lowerLv),
            activeSquadIndex: 0,
            flow: 0,
            potionsUsed: 0,
            wordsTyped: 0,
            totalTypos: 0,
            parriesLanded: 0,
            damageDealt: 0,
            connected: true,
          },
        ],
        pendingParries: [],
        winnerTeam: null,
        winnerNames: [],
        lastEventText: `${peerA.profile.name} vs ${peerB.profile.name} — Get ready!`,
        tickSeq: 1,
      };

      room.pvpDuels.set(duelId, duel);
      peerA.presence.status = 'in_pvp';
      peerB.presence.status = 'in_pvp';
      broadcastPvpState(room, duel);
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'pvp:cast_word') {
      const duel = room.pvpDuels.get(String(msg.duelId || ''));
      if (!duel || duel.phase !== 'active') return;
      const attacker = duel.players.find((p) => p.peerId === client.peerId);
      const defender = duel.players.find((p) => p.team !== attacker?.team && p.squad.some((m) => m.currentHp > 0));
      if (!attacker || !defender) return;
      const atkMon = attacker.squad[attacker.activeSquadIndex];
      const defMon = defender.squad[defender.activeSquadIndex];
      if (!atkMon || atkMon.currentHp <= 0 || !defMon || defMon.currentHp <= 0) return;

      const move = MOVES_BY_ID.get(msg.moveId) || {
        id: msg.moveId || 'quick_jab',
        name: msg.moveId || 'Glyph Strike',
        element: atkMon.element,
        power: 35,
      };

      const typos = Math.max(0, Math.floor(Number(msg.typos) || 0));
      const wordWpm = clamp(Number(msg.wordWpm) || attacker.rollingWpm || 25, 10, 120);
      const speedMult =
        duel.config.wpmHandicap === 'relative_avg'
          ? clamp(0.85 + 0.3 * (wordWpm / Math.max(12, attacker.rollingWpm || 25)), 0.85, 1.25)
          : clamp(0.85 + 0.3 * (wordWpm / 35), 0.85, 1.35);
      const cleanMult = typos <= 0 ? 1.15 : typos === 1 ? 1.0 : 0.85;
      const flowCrit = Boolean(msg.useFlowCrit && attacker.flow >= 100) ? 1.45 : 1.0;

      const baseDmg =
        (((2 * atkMon.effectiveLevel) / 5 + 2) * Math.max(20, move.power || 35) * (atkMon.atk / Math.max(1, defMon.def))) / 14;
      const stab = move.element === atkMon.element ? 1.25 : 1.0;
      const typeMult = getElementMult(move.element, defMon.element);
      const rawDamage = Math.max(2, Math.floor(baseDmg * stab * typeMult * speedMult * cleanMult * flowCrit));

      attacker.wordsTyped += 1;
      attacker.totalTypos += typos;
      attacker.flow = flowCrit > 1 ? 0 : clamp(attacker.flow + (typos === 0 ? 20 : 10), 0, 100);

      // Send live PARRY telegraph to defender (capped at 1 active incoming parry per defender for clarity!)
      const parryWord = pickParryWord();
      const defWpm = clamp(defender.rollingWpm || 25, 12, 90);
      const charsPerSec = (defWpm * 5) / 60;
      const durMs = Math.round(clamp((parryWord.length / charsPerSec) * 1.55 + 1.0, 1.8, 3.8) * 1000);

      // If defender already has an unparried hit pending, apply the new hit immediately at 85% so stacking works cleanly
      const alreadyPending = duel.pendingParries.some((pp) => pp.targetPeerId === defender.peerId);
      if (alreadyPending) {
        const directDmg = Math.max(1, Math.round(rawDamage * 0.85));
        defMon.currentHp = Math.max(0, defMon.currentHp - directDmg);
        attacker.damageDealt += directDmg;
        if (defMon.currentHp <= 0) {
          const nextIdx = defender.squad.findIndex((m) => m.currentHp > 0);
          if (nextIdx >= 0) defender.activeSquadIndex = nextIdx;
        }
        duel.lastEventText = `${attacker.peerName}'s ${move.name} broke through for ${directDmg} DMG!`;
      } else {
        duel.pendingParries.push({
          parryId: `pp_${crypto.randomBytes(4).toString('hex')}`,
          fromPeerId: attacker.peerId,
          fromPeerName: attacker.peerName,
          targetPeerId: defender.peerId,
          moveId: move.id,
          moveName: move.name,
          moveElement: move.element || atkMon.element,
          rawDamage,
          parryWord,
          durationMs: durMs,
          remainingMs: durMs,
        });
        duel.lastEventText = `${attacker.peerName} launched ${move.name} at ${defender.peerName}!`;
      }

      const teamAlive = defender.squad.some((m) => m.currentHp > 0);
      if (!teamAlive) {
        duel.phase = 'finished';
        duel.winnerTeam = attacker.team;
        duel.winnerNames = duel.players.filter((p) => p.team === attacker.team).map((p) => p.peerName);
        duel.pendingParries = [];
        duel.tickSeq += 1;
        for (const p of duel.players) {
          const peer = room.peers.get(p.peerId);
          if (peer) peer.presence.status = 'exploring';
        }
        broadcastPvpState(room, duel, true);
        room.pvpDuels.delete(duel.duelId);
        broadcastRoomState(room);
        return;
      }

      duel.tickSeq += 1;
      broadcastPvpState(room, duel);
      return;
    }

    if (msg.type === 'pvp:parry') {
      const duel = room.pvpDuels.get(String(msg.duelId || ''));
      if (!duel || duel.phase !== 'active') return;
      const idx = duel.pendingParries.findIndex(
        (pp) => pp.parryId === msg.parryId && pp.targetPeerId === client.peerId
      );
      if (idx < 0) return;
      const pp = duel.pendingParries.splice(idx, 1)[0];
      const defender = duel.players.find((p) => p.peerId === client.peerId);
      const attacker = duel.players.find((p) => p.peerId === pp.fromPeerId);
      if (!defender) return;
      const defMon = defender.squad[defender.activeSquadIndex];
      // PvP parry deflects 65% of damage (35% chip so duels always finish cleanly!) + grants +15% Flow
      const chipDmg = msg.success ? Math.max(1, Math.floor(pp.rawDamage * 0.35)) : pp.rawDamage;
      if (defMon && defMon.currentHp > 0) {
        defMon.currentHp = Math.max(0, defMon.currentHp - chipDmg);
        if (attacker) attacker.damageDealt += chipDmg;
        if (defMon.currentHp <= 0) {
          const nextIdx = defender.squad.findIndex((m) => m.currentHp > 0);
          if (nextIdx >= 0) defender.activeSquadIndex = nextIdx;
        }
      }
      if (msg.success) {
        defender.parriesLanded += 1;
        defender.flow = clamp(defender.flow + 15, 0, 100);
        duel.lastEventText = `⚡ ${defender.peerName} PARRIED ${pp.moveName} (deflected 65%, took ${chipDmg})!`;
      } else {
        duel.lastEventText = `${pp.fromPeerName}'s ${pp.moveName} hit ${defender.peerName} for ${chipDmg} DMG!`;
      }

      if (!defender.squad.some((m) => m.currentHp > 0)) {
        duel.phase = 'finished';
        duel.winnerTeam = attacker ? attacker.team : defender.team === 0 ? 1 : 0;
        duel.winnerNames = duel.players.filter((p) => p.team === duel.winnerTeam).map((p) => p.peerName);
        duel.pendingParries = [];
        duel.tickSeq += 1;
        for (const p of duel.players) {
          const peer = room.peers.get(p.peerId);
          if (peer) peer.presence.status = 'exploring';
        }
        broadcastPvpState(room, duel, true);
        room.pvpDuels.delete(duel.duelId);
        broadcastRoomState(room);
        return;
      }

      duel.tickSeq += 1;
      broadcastPvpState(room, duel);
      return;
    }

    if (msg.type === 'pvp:swap') {
      const duel = room.pvpDuels.get(String(msg.duelId || ''));
      if (!duel || duel.phase !== 'active') return;
      const slot = duel.players.find((p) => p.peerId === client.peerId);
      if (!slot) return;
      const idx = Math.floor(Number(msg.squadIndex));
      if (idx >= 0 && idx < slot.squad.length && slot.squad[idx].currentHp > 0) {
        slot.activeSquadIndex = idx;
        duel.lastEventText = `${slot.peerName} sent out ${slot.squad[idx].name}!`;
        duel.tickSeq += 1;
        broadcastPvpState(room, duel);
      }
      return;
    }

    if (msg.type === 'pvp:forfeit') {
      const duel = room.pvpDuels.get(String(msg.duelId || ''));
      if (!duel || duel.phase === 'finished') return;
      const slot = duel.players.find((p) => p.peerId === client.peerId);
      if (!slot) return;
      duel.phase = 'finished';
      duel.winnerTeam = slot.team === 0 ? 1 : 0;
      duel.winnerNames = duel.players.filter((p) => p.team === duel.winnerTeam).map((p) => p.peerName);
      duel.lastEventText = `${slot.peerName} conceded — ${duel.winnerNames.join(' & ')} win!`;
      duel.pendingParries = [];
      duel.tickSeq += 1;
      for (const p of duel.players) {
        const peer = room.peers.get(p.peerId);
        if (peer) peer.presence.status = 'exploring';
      }
      broadcastPvpState(room, duel, true);
      room.pvpDuels.delete(duel.duelId);
      broadcastRoomState(room);
      return;
    }

    // ==================== DOJO SPRINT & RELAY ====================
    if (msg.type === 'dojo:start') {
      const kind = msg.kind === 'relay' ? 'relay' : 'sprint';
      const words = Array.isArray(msg.words) && msg.words.length >= 5
        ? msg.words.map((w) => String(w).slice(0, 24)).slice(0, 24)
        : ['ash', 'flask', 'dash', 'salad', 'glass', 'flag', 'glad', 'half', 'sash', 'fall'];
      const relayWordsPerLeg = 5;
      room.dojoChallenge = {
        challengeId: `dojo_${crypto.randomBytes(4).toString('hex')}`,
        kind,
        biomeId: msg.biomeId || selfPeer.presence.biome || 'HomeRowMeadows',
        seed: Math.floor(Math.random() * 1_000_000),
        phase: 'lobby',
        words,
        runners: [
          {
            peerId: client.peerId,
            peerName: selfPeer.profile.name,
            appearancePresetId: selfPeer.profile.appearance.presetId,
            wordsCompleted: 0,
            totalWords: kind === 'relay' ? relayWordsPerLeg : words.length,
            typos: 0,
            wpm: 0,
            accuracyPct: 100,
            score: 0,
            finishedAtMs: null,
          },
        ],
        activeRelayRunnerIndex: 0,
        relayWordsPerLeg,
        targetTimeMs: clamp(Number(msg.targetTimeMs) || 60_000, 20_000, 180_000),
        elapsedMs: 0,
        countdownMs: 2400,
        rewardNibs: 45,
      };
      selfPeer.presence.status = 'in_dojo';
      broadcastRoom(room, { type: 'dojo:state', challenge: room.dojoChallenge });
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'dojo:join') {
      const ch = room.dojoChallenge;
      if (!ch || ch.challengeId !== msg.challengeId || ch.phase !== 'lobby') return;
      if (!ch.runners.some((r) => r.peerId === client.peerId)) {
        ch.runners.push({
          peerId: client.peerId,
          peerName: selfPeer.profile.name,
          appearancePresetId: selfPeer.profile.appearance.presetId,
          wordsCompleted: 0,
          totalWords: ch.kind === 'relay' ? ch.relayWordsPerLeg : ch.words.length,
          typos: 0,
          wpm: 0,
          accuracyPct: 100,
          score: 0,
          finishedAtMs: null,
        });
      }
      selfPeer.presence.status = 'in_dojo';
      broadcastRoom(room, { type: 'dojo:state', challenge: ch });
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'dojo:begin') {
      const ch = room.dojoChallenge;
      if (!ch || ch.challengeId !== msg.challengeId || ch.phase !== 'lobby') return;
      ch.phase = 'countdown';
      ch.countdownMs = 2400;
      ch.elapsedMs = 0;
      broadcastRoom(room, { type: 'dojo:state', challenge: ch });
      return;
    }

    if (msg.type === 'dojo:progress') {
      const ch = room.dojoChallenge;
      if (!ch || ch.challengeId !== msg.challengeId || ch.phase !== 'active') return;
      const runner = ch.runners.find((r) => r.peerId === client.peerId);
      if (!runner) return;
      runner.wordsCompleted = clamp(Math.floor(Number(msg.wordsCompleted) || 0), 0, runner.totalWords);
      runner.typos = Math.max(0, Math.floor(Number(msg.typos) || 0));
      runner.wpm = clamp(Number(msg.wpm) || 0, 0, 150);
      const totalChars = Math.max(1, runner.wordsCompleted * 5 + runner.typos);
      runner.accuracyPct = Math.round(clamp((1 - runner.typos / totalChars) * 100, 0, 100));
      runner.score = Math.round(runner.wpm * (runner.accuracyPct / 100) * 10 + runner.wordsCompleted * 25);

      if (msg.finished && runner.finishedAtMs === null) {
        runner.finishedAtMs = ch.elapsedMs;
        if (ch.kind === 'relay') {
          if (ch.activeRelayRunnerIndex + 1 < ch.runners.length) {
            ch.activeRelayRunnerIndex += 1;
          } else {
            ch.phase = 'finished';
            ch.relaySuccess = ch.elapsedMs <= ch.targetTimeMs;
          }
        } else if (ch.runners.every((r) => r.finishedAtMs !== null)) {
          ch.phase = 'finished';
        }
      }
      broadcastRoom(room, { type: 'dojo:state', challenge: ch });
      return;
    }

    if (msg.type === 'dojo:leave') {
      if (room.dojoChallenge && room.dojoChallenge.challengeId === msg.challengeId) {
        room.dojoChallenge.runners = room.dojoChallenge.runners.filter((r) => r.peerId !== client.peerId);
        if (room.dojoChallenge.runners.length === 0) room.dojoChallenge = null;
        else broadcastRoom(room, { type: 'dojo:state', challenge: room.dojoChallenge });
      }
      selfPeer.presence.status = 'exploring';
      broadcastRoomState(room);
      return;
    }

    // ==================== CO-OP ROGUELITE EXPEDITIONS ====================
    if (msg.type === 'expedition:start') {
      if (!msg.run) return;
      room.expedition = {
        expeditionId: `exp_${crypto.randomBytes(5).toString('hex')}`,
        seed: Number(msg.run.seed) || Math.floor(Math.random() * 1_000_000),
        hostPeerId: client.peerId,
        phase: 'voting',
        run: msg.run,
        votesByPeerId: {},
        voteDeadlineMs: null,
        selectedNodeId: null,
        activeBattleId: null,
        participantPeerIds: Array.from(room.peers.keys()),
      };
      for (const peer of room.peers.values()) {
        peer.presence.status = 'in_expedition';
      }
      broadcastRoom(room, { type: 'expedition:state', expedition: room.expedition });
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'expedition:vote') {
      const exp = room.expedition;
      if (!exp || exp.expeditionId !== msg.expeditionId) return;
      exp.votesByPeerId[client.peerId] = String(msg.nodeId || '');
      const tally = new Map();
      for (const nodeId of Object.values(exp.votesByPeerId)) {
        tally.set(nodeId, (tally.get(nodeId) || 0) + 1);
      }
      let bestNode = exp.selectedNodeId;
      let bestVotes = 0;
      for (const [nodeId, count] of tally.entries()) {
        if (count > bestVotes || (count === bestVotes && exp.votesByPeerId[exp.hostPeerId] === nodeId)) {
          bestVotes = count;
          bestNode = nodeId;
        }
      }
      exp.selectedNodeId = bestNode;
      broadcastRoom(room, { type: 'expedition:state', expedition: exp });
      return;
    }

    if (msg.type === 'expedition:advance') {
      const exp = room.expedition;
      if (!exp || exp.expeditionId !== msg.expeditionId || exp.hostPeerId !== client.peerId) return;
      exp.run = msg.run;
      exp.votesByPeerId = {};
      exp.selectedNodeId = msg.selectedNodeId ?? null;
      exp.phase = 'voting';
      broadcastRoom(room, { type: 'expedition:state', expedition: exp });
      return;
    }

    if (msg.type === 'expedition:leave') {
      if (room.expedition && room.expedition.expeditionId === msg.expeditionId) {
        room.expedition.participantPeerIds = room.expedition.participantPeerIds.filter((id) => id !== client.peerId);
        if (room.expedition.participantPeerIds.length === 0) room.expedition = null;
        else broadcastRoom(room, { type: 'expedition:state', expedition: room.expedition });
      }
      selfPeer.presence.status = 'exploring';
      broadcastRoomState(room);
      return;
    }
  }

  function close() {
    clearInterval(tickInterval);
    for (const client of clients.values()) {
      try {
        client.ws.close();
      } catch {
        // ignore
      }
    }
    wss.close();
  }

  return {
    wss,
    rooms,
    handleHttpRequest,
    close,
  };
}
