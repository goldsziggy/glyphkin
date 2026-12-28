import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { attachMultiplayerServer } from '../server/multiplayerServer.mjs';
import { contentRegistry } from '../src/data/registry';
import { createNewSave } from '../src/storage/saveStore';
import { buildPartySnapshotsFromSave } from '../src/multiplayer/multiplayerClient';
import type {
  CoopBattleStateSnapshot,
  PvpBattleStateSnapshot,
} from '../src/multiplayer/types';

const cleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  while (cleanups.length > 0) {
    const fn = cleanups.pop();
    if (fn) await fn();
  }
});

async function connectTwoPlayers(config: Record<string, unknown> = {}) {
  const server = http.createServer((_req, res) => {
    res.writeHead(404);
    res.end();
  });
  const mp = attachMultiplayerServer(server, { policyMode: 'same_network' });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  cleanups.push(
    () =>
      new Promise<void>((r) => {
        mp.close();
        server.close(() => r());
      })
  );

  const mk = async () => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/multiplayer`);
    const queue: Record<string, unknown>[] = [];
    const waiters: Array<{
      pred?: (m: Record<string, unknown>) => boolean;
      resolve: (m: Record<string, unknown>) => void;
    }> = [];
    ws.on('message', (buf: Buffer | string) => {
      const m = JSON.parse(buf.toString('utf8')) as Record<string, unknown>;
      const idx = waiters.findIndex((w) => !w.pred || w.pred(m));
      if (idx >= 0) waiters.splice(idx, 1)[0].resolve(m);
      else queue.push(m);
    });
    await new Promise<void>((r, rej) => {
      ws.once('open', () => r());
      ws.once('error', rej);
    });
    cleanups.push(() => ws.close());
    return {
      send: (m: Record<string, unknown>) => ws.send(JSON.stringify(m)),
      next: (pred?: (m: Record<string, unknown>) => boolean, timeoutMs = 4500) => {
        const idx = queue.findIndex((m) => !pred || pred(m));
        if (idx >= 0) return Promise.resolve(queue.splice(idx, 1)[0]);
        return new Promise<Record<string, unknown>>((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('WS timeout')), timeoutMs);
          waiters.push({
            pred,
            resolve: (m) => {
              clearTimeout(t);
              resolve(m);
            },
          });
        });
      },
      close: () => ws.close(),
    };
  };

  const a = await mk();
  a.send({ type: 'room:create', profile: { name: 'HeroA', rollingWpm: 55 }, config });
  const aRoom = (await a.next((m) => m.type === 'room:state')).room as { roomCode: string; selfPeerId: string };

  const b = await mk();
  b.send({ type: 'room:join', roomCode: aRoom.roomCode, profile: { name: 'HeroB', rollingWpm: 35 } });
  const bRoom = (await b.next((m) => m.type === 'room:state')).room as { roomCode: string; selfPeerId: string };
  return { a, b, aPeerId: aRoom.selfPeerId, bPeerId: bRoom.selfPeerId };
}

describe('Phase 4 & 5 — Co-Op Scaled Gym Battles, Assists, Wild Catch & Real-Time PvP', () => {
  it('runs a 2P Co-Op Gym Master battle with drop-in HP scaling, Team Flow Link, Team Grand Verse Relay, and Victory', async () => {
    const { a, b } = await connectTwoPlayers({
      presetId: 'balanced',
      hpPerExtraPlayer: 0.85,
      enemyTempoMode: 'cozy_sync',
    });

    const ashkit = contentRegistry.getMonster('gk_001')!;
    const flaskit = contentRegistry.getMonster('gk_004')!;
    const saveA = createNewSave(ashkit, { playerName: 'HeroA' });
    const saveB = createNewSave(flaskit, { playerName: 'HeroB' });
    saveA.party[0].level = 16;
    saveB.party[0].level = 16;
    const squadA = buildPartySnapshotsFromSave(saveA);
    const squadB = buildPartySnapshotsFromSave(saveB);

    // HeroA starts Gym Master battle
    a.send({
      type: 'coop:start',
      payload: {
        kind: 'gym_master',
        biomeId: 'HomeRowMeadows',
        mapId: 'HomeRowMeadows',
        label: 'Warden Clavis Gym Battle',
        enemyIds: ['gk_106'],
        enemyLevel: 10,
        trainerId: 'boss_home_row',
        initialSquad: squadA,
      },
    });

    const initialStateMsg = await a.next((m) => m.type === 'coop:state');
    const initBattle = initialStateMsg.battle as CoopBattleStateSnapshot;
    const soloBossHp = initBattle.enemies[0].maxHp;

    // HeroB receives live coop:invite and drops in!
    const inv = await b.next((m) => m.type === 'coop:invite');
    expect(inv.battleId).toBe(initBattle.battleId);
    b.send({ type: 'coop:join', battleId: initBattle.battleId, squad: squadB });

    const scaledMsg = await b.next(
      (m) => m.type === 'coop:state' && (m.battle as CoopBattleStateSnapshot).players.length === 2
    );
    const scaledBattle = scaledMsg.battle as CoopBattleStateSnapshot;
    // Enemy HP dynamically scaled up ~1.85x for 2P!
    expect(scaledBattle.enemies[0].maxHp).toBeGreaterThan(Math.round(soloBossHp * 1.7));
    expect(scaledBattle.scalingSummary).toContain('2P');

    // Alternating clean casts build Team Flow Link x2!
    a.send({
      type: 'coop:cast_word',
      payload: {
        battleId: initBattle.battleId,
        moveId: squadA[0].moves[0],
        word: 'ash',
        wordWpm: 60,
        typos: 0,
        elapsedMs: 800,
        targetEnemySlot: 0,
        useFlowCrit: false,
      },
    });
    await a.next((m) => m.type === 'coop:state');

    b.send({
      type: 'coop:cast_word',
      payload: {
        battleId: initBattle.battleId,
        moveId: squadB[0].moves[0],
        word: 'dash',
        wordWpm: 40,
        typos: 0,
        elapsedMs: 1100,
        targetEnemySlot: 0,
        useFlowCrit: false,
      },
    });
    const afterLink = (
      await b.next(
        (m) =>
          m.type === 'coop:state' && (m.battle as CoopBattleStateSnapshot).teamFlowLinkCount === 2
      )
    ).battle as CoopBattleStateSnapshot;
    expect(afterLink.teamFlowLinkCount).toBe(2);

    // Keep striking until Team Grand Verse triggers (<= 50% HP) and boss falls
    let latest: CoopBattleStateSnapshot = afterLink;
    let sawGrandVerse = Boolean(latest.grandVerse?.active);
    for (let i = 0; i < 20 && latest.phase === 'active'; i++) {
      if (latest.grandVerse?.active) {
        sawGrandVerse = true;
        // Both players complete their assigned Grand Verse clauses!
        a.send({ type: 'coop:grand_verse_clause', battleId: latest.battleId, clauseIndex: 0, typos: 0 });
        b.send({ type: 'coop:grand_verse_clause', battleId: latest.battleId, clauseIndex: 1, typos: 0 });
        const gvMsg = await a.next(
          (m) =>
            m.type === 'coop:state' &&
            Boolean((m.battle as CoopBattleStateSnapshot).grandVerse?.shattered)
        );
        latest = gvMsg.battle as CoopBattleStateSnapshot;
        expect(latest.players.every((p) => p.flow === 100)).toBe(true);
      }

      const prevSeq = latest.tickSeq;
      const actor = i % 2 === 0 ? a : b;
      const mv = i % 2 === 0 ? squadA[0].moves[0] : squadB[0].moves[0];
      actor.send({
        type: 'coop:cast_word',
        payload: {
          battleId: latest.battleId,
          moveId: mv,
          word: 'flash',
          wordWpm: 65,
          typos: 0,
          elapsedMs: 800,
          targetEnemySlot: 0,
          useFlowCrit: true,
        },
      });
      const res = await actor.next(
        (m) =>
          m.type === 'coop:ended' ||
          (m.type === 'coop:state' && (m.battle as CoopBattleStateSnapshot).tickSeq > prevSeq)
      );
      latest = res.battle as CoopBattleStateSnapshot;
      if (res.type === 'coop:ended') break;
    }

    expect(sawGrandVerse).toBe(true);
    expect(latest.phase).toBe('victory');
  });

  it('supports Cover-Parry assists and per-player Catch rolls on Co-Op Wild Raids', async () => {
    const { a, b } = await connectTwoPlayers({
      presetId: 'balanced',
      enemyTempoMode: 'fastest_player',
      enemyTempoScale: 1.5,
    });
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const saveA = createNewSave(ashkit, { playerName: 'HeroA' });
    const saveB = createNewSave(ashkit, { playerName: 'HeroB' });
    saveA.party[0].level = 8;
    saveB.party[0].level = 8;
    const sqA = buildPartySnapshotsFromSave(saveA);
    const sqB = buildPartySnapshotsFromSave(saveB);

    a.send({
      type: 'coop:start',
      payload: {
        kind: 'wild',
        biomeId: 'HomeRowMeadows',
        mapId: 'HomeRowMeadows',
        label: 'Wild Saladon Raid',
        enemyIds: ['gk_011'],
        enemyLevel: 12,
        initialSquad: sqA,
      },
    });
    const st = (await a.next((m) => m.type === 'coop:state')).battle as CoopBattleStateSnapshot;
    b.send({ type: 'coop:join', battleId: st.battleId, squad: sqB });
    await b.next((m) => m.type === 'coop:state' && (m.battle as CoopBattleStateSnapshot).players.length === 2);

    // Wait for server ATB to emit a Parry alert and let the OTHER player perform a Cover-Parry!
    const parryMsg = await a.next(
      (m) => m.type === 'coop:state' && (m.battle as CoopBattleStateSnapshot).activeParries.length > 0,
      6000
    );
    const withParry = parryMsg.battle as CoopBattleStateSnapshot;
    const alert = withParry.activeParries[0];
    const coverActor = alert.targetPeerId === withParry.players[0].peerId ? b : a;
    coverActor.send({
      type: 'coop:parry',
      battleId: st.battleId,
      parryId: alert.parryId,
      success: true,
      isCover: true,
    });
    const afterCover = (
      await coverActor.next(
        (m) => m.type === 'coop:state' && String((m.battle as CoopBattleStateSnapshot).lastEventText || '').includes('COVER PARRY')
      )
    ).battle as CoopBattleStateSnapshot;
    expect(afterCover.players.some((p) => p.coverParriesLanded === 1)).toBe(true);

    // Both players submit independent catch results -> raid ends cleanly as victory!
    a.send({ type: 'coop:catch_result', battleId: st.battleId, caught: true, pristine: true });
    b.send({ type: 'coop:catch_result', battleId: st.battleId, caught: true, pristine: false });
    const ended = await a.next((m) => m.type === 'coop:ended');
    expect(ended.outcome).toBe('victory');
  }, 10_000);

  it('runs a live Real-Time PvP Typing Clash with Fair Mode level cap, incoming Parry deflection, and KO winner', async () => {
    const { a, b, bPeerId } = await connectTwoPlayers();
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const flaskit = contentRegistry.getMonster('gk_004')!;
    const saveA = createNewSave(ashkit, { playerName: 'HeroA' });
    const saveB = createNewSave(flaskit, { playerName: 'HeroB' });
    saveA.party[0].level = 5;
    saveB.party[0].level = 40; // Huge raw level gap -> Fair Mode Cap Lv. 25 normalizes both!

    a.send({
      type: 'pvp:invite',
      targetPeerId: bPeerId,
      config: { mode: '1v1', levelCap: 'cap_25', wpmHandicap: 'relative_avg', allowOnePotion: false },
      squad: buildPartySnapshotsFromSave(saveA),
      biomeId: 'HomeRowMeadows',
    });

    const inv = await b.next((m) => m.type === 'pvp:invited');
    b.send({
      type: 'pvp:respond',
      inviteId: inv.inviteId,
      accept: true,
      squad: buildPartySnapshotsFromSave(saveB),
    });

    const activeMsg = await a.next(
      (m) => m.type === 'pvp:state' && (m.duel as PvpBattleStateSnapshot).phase === 'active',
      5000
    );
    const duel = activeMsg.duel as PvpBattleStateSnapshot;
    // Both normalized cleanly to effectiveLevel 25!
    expect(duel.players[0].squad[0].effectiveLevel).toBe(25);
    expect(duel.players[1].squad[0].effectiveLevel).toBe(25);

    // HeroA casts -> HeroB receives live incoming parry -> HeroB parries (deflects 65% + gains Flow)!
    a.send({
      type: 'pvp:cast_word',
      duelId: duel.duelId,
      moveId: duel.players[0].squad[0].moves[0],
      word: 'ash',
      wordWpm: 60,
      typos: 0,
      elapsedMs: 750,
      useFlowCrit: false,
    });
    const pendingMsg = await b.next(
      (m) => m.type === 'pvp:state' && (m.duel as PvpBattleStateSnapshot).pendingParries.length > 0
    );
    const parry = (pendingMsg.duel as PvpBattleStateSnapshot).pendingParries[0];
    b.send({ type: 'pvp:parry', duelId: duel.duelId, parryId: parry.parryId, success: true });
    const afterParry = (
      await b.next(
        (m) => m.type === 'pvp:state' && (m.duel as PvpBattleStateSnapshot).players[1].parriesLanded === 1
      )
    ).duel as PvpBattleStateSnapshot;
    expect(afterParry.players[1].flow).toBe(15);

    // HeroB concedes -> clean pvp:ended winner!
    b.send({ type: 'pvp:forfeit', duelId: duel.duelId });
    const ended = await a.next((m) => m.type === 'pvp:ended');
    expect((ended.duel as PvpBattleStateSnapshot).winnerTeam).toBe(0);
    expect((ended.duel as PvpBattleStateSnapshot).winnerNames).toContain('HeroA');
  }, 10_000);
});
