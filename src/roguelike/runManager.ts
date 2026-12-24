import type {
  AetherPool,
  CustomExpeditionOptions,
  ExpeditionMode,
  PartyMonster,
  PlayerSaveData,
  RunSnapshot,
  ScribeClassId,
  WorthinessProgress,
} from '../types';
import { getBiomeByActIndex } from '../data/biomes';
import { contentRegistry } from '../data/registry';
import {
  computeMaxHpForSave,
  createPartyMonster,
  saveStore,
} from '../storage/saveStore';
import { emitMilestone } from '../api/hostBus';
import { gameRuntime } from '../gameState';
import { generateActTrailMap } from './trailGenerator';

export interface CreateExpeditionRunOptions extends CustomExpeditionOptions {
  mode?: ExpeditionMode;
  startAct?: number;
}

export interface WorthinessUpdateEntry {
  speciesId: string;
  name: string;
  xpGained: number;
  previousRank: number;
  newRank: 1 | 2 | 3 | 4 | 5;
  rankedUp: boolean;
  progress: WorthinessProgress;
}

export interface RunFinalizationSummary {
  runId: string;
  mode: ExpeditionMode;
  victory: boolean;
  actReached: number;
  nodesCleared: number;
  battlesWon: number;
  staggersTriggered: number;
  parriesLanded: number;
  inkShardsBanked: number;
  worthinessUpdates: WorthinessUpdateEntry[];
  newSoulMementos: string[];
}

/**
 * Deterministic daily seed derived from UTC calendar date (YYYYMMDD).
 */
export function getDailySeed(date = new Date()): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  const code = y * 10000 + m * 100 + d;
  // Mix bits cleanly for Mulberry32
  return ((code * 2654435761) >>> 0) || 20260101;
}

function buildRunSquadMember(
  speciesId: string,
  level: number,
  save: PlayerSaveData
): PartyMonster | null {
  const def = contentRegistry.getMonster(speciesId);
  if (!def) return null;

  const lex = save.lexidex?.[speciesId];
  const worth = save.worthinessBySpecies?.[speciesId];
  const existingOwned =
    save.party.find((m) => m.monsterId === speciesId) ??
    save.box.find((m) => m.monsterId === speciesId);

  const pristineBond = Boolean(lex?.pristine || existingOwned?.pristineBond);
  const rank = (worth?.rank ?? existingOwned?.worthinessRank ?? 1) as 1 | 2 | 3 | 4 | 5;
  const shifted = Boolean(worth?.shiftedUnlocked || existingOwned?.shifted);

  const member = createPartyMonster(def, level, {
    pristineBond,
    shifted,
    worthinessRank: rank,
    caughtBiome: def.biome,
  });

  // Unlock pristine trait automatically when Pristine Bond is active
  if (pristineBond && def.pristineTrait && !member.traitIds?.includes(def.pristineTrait)) {
    member.traitIds = [...(member.traitIds ?? []), def.pristineTrait];
  }

  return member;
}

/**
 * Creates a fresh roguelite Expedition RunSnapshot, attaches it to `save.activeRunSnapshot`,
 * and persists it via `saveStore.save(save)`.
 */
export function createExpeditionRun(
  save: PlayerSaveData,
  opts?: CreateExpeditionRunOptions
): RunSnapshot {
  const mode: ExpeditionMode =
    opts?.mode ??
    (opts?.acts && opts.acts.length === 1
      ? 'biome_shortcut'
      : opts?.startAct && !opts?.acts
        ? 'biome_shortcut'
        : 'spire');

  let targetActs: number[];
  if (opts?.acts && opts.acts.length > 0) {
    targetActs = opts.acts.map((a) => Math.max(1, Math.floor(a)));
  } else if (mode === 'archipelago') {
    targetActs = [7, 8, 9, 10];
  } else if (mode === 'biome_shortcut') {
    targetActs = [Math.max(1, Math.min(10, Math.floor(opts?.startAct ?? 1)))];
  } else {
    targetActs = [1, 2, 3, 4, 5, 6];
  }

  const currentActIndex = targetActs[0] ?? 1;
  const isEndless = mode === 'endless_abyss' || currentActIndex > 10;
  const seed =
    typeof opts?.seed === 'number' && Number.isFinite(opts.seed)
      ? Math.max(1, Math.floor(Math.abs(opts.seed)))
      : mode === 'daily_seeded'
        ? getDailySeed()
        : Math.floor(Math.random() * 0x7fffffff) + 1;

  const scribeClass: ScribeClassId =
    opts?.scribeClass ?? save.activeScribeClass ?? 'ember_cantor';
  save.activeScribeClass = scribeClass;

  const biome = getBiomeByActIndex(currentActIndex);
  const startLevel = Math.max(5, biome.levelBand[0]);

  // Enforce strict 1 starting monster for normal roguelite runs (custom_mcp may pass up to 3)
  const maxStartingSquad = mode === 'custom_mcp' ? 3 : 1;
  const squad: PartyMonster[] = [];
  if (opts?.starterIds && opts.starterIds.length > 0) {
    for (const id of opts.starterIds.slice(0, maxStartingSquad)) {
      const built = buildRunSquadMember(id, startLevel, save);
      if (built) squad.push(built);
    }
  } else if (save.party.length > 0) {
    for (const existing of save.party.slice(0, maxStartingSquad)) {
      const def = contentRegistry.getMonster(existing.monsterId);
      const effectiveLevel = Math.max(existing.level, startLevel);
      const maxHp = def
        ? computeMaxHpForSave(def.baseStats.hp, effectiveLevel)
        : existing.maxHp;
      const worthRank = (save.worthinessBySpecies?.[existing.monsterId]?.rank ??
        existing.worthinessRank ??
        1) as 1 | 2 | 3 | 4 | 5;
      squad.push({
        ...existing,
        level: effectiveLevel,
        maxHp,
        currentHp: maxHp,
        inkBlotHp: 0,
        worthinessRank: worthRank,
        traitIds: [...(existing.traitIds ?? [])],
        stickerByMoveId: { ...(existing.stickerByMoveId ?? {}) },
        moves: [...existing.moves],
      });
    }
  }

  // Fallback to single starter if squad is somehow still empty
  if (squad.length === 0) {
    const fallbackId = save.starterId || 'gk_001';
    const built = buildRunSquadMember(fallbackId, startLevel, save);
    if (built) squad.push(built);
  }

  // Compute starting resources from Scribe Class + Sanctuary Meta-Upgrades
  const upgrades = save.sanctuaryUpgrades ?? {};
  const inkReserveRank = upgrades['upg_ink_reserve'] ?? 0;
  const prismPouchRank = upgrades['upg_prism_pouch'] ?? 0;
  const startAetherRank = upgrades['upg_start_aether'] ?? 0;
  const rerollDiceRank = upgrades['upg_reroll_dice'] ?? 0;

  const classDef = contentRegistry.getScribeClass(scribeClass);
  const activeAetherBonus: Partial<AetherPool> = {
    ...(classDef?.startingAether ?? {}),
  };
  if (startAetherRank > 0) {
    activeAetherBonus.Wild = (activeAetherBonus.Wild ?? 0) + startAetherRank;
  }

  const forcedRelics = Array.isArray(opts?.forcedRelics)
    ? opts.forcedRelics.filter((id) => Boolean(contentRegistry.getRelic(id)))
    : [];
  const relicRerollBonus = forcedRelics.includes('rel_hotswap_pcb') ? 1 : 0;

  const actMap = generateActTrailMap(currentActIndex, seed, { endless: isEndless });
  const now = Date.now();

  const run: RunSnapshot = {
    runId: `run_${now.toString(36)}_${(seed % 99991).toString(36)}`,
    seed,
    mode,
    scribeClass,
    currentActIndex,
    targetActs,
    actMap,
    squad,
    relicIds: forcedRelics,
    inkDrops: 35 + inkReserveRank * 25,
    inkShardsEarned: 0,
    soulPrisms: 3 + prismPouchRank,
    activeAetherBonus,
    nodesCleared: 0,
    battlesWon: 0,
    staggersTriggered: 0,
    parriesLanded: 0,
    rerollsRemaining: 1 + rerollDiceRank + relicRerollBonus,
    customWordPackId: opts?.customWordPackId,
    startedAt: now,
    updatedAt: now,
  };

  save.activeRunSnapshot = run;
  gameRuntime.setSave(save);
  void saveStore.save(save);
  return run;
}

/**
 * Marks `nodeId` as cleared on the active ActTrailMap, locks sibling nodes in the
 * same or earlier columns, unlocks connected `nextIds`, and updates progress counters.
 */
export function advanceTrailNode(run: RunSnapshot, nodeId: string): void {
  const nodes = run.actMap.nodes;
  const target = nodes.find((n) => n.id === nodeId);
  if (!target) return;

  target.cleared = true;
  target.available = false;

  // Lock all other unchosen nodes up through the cleared column
  for (const node of nodes) {
    if (node.column <= target.column) {
      node.available = false;
    }
  }

  // Unlock only direct outgoing connected nodes in column + 1
  const nextSet = new Set(target.nextIds);
  for (const node of nodes) {
    if (nextSet.has(node.id) && !node.cleared) {
      node.available = true;
    }
  }

  run.actMap.currentNodeId = target.id;
  run.nodesCleared += 1;
  if (target.type === 'scribe_boss') {
    run.actMap.bossDefeated = true;
  }
  run.updatedAt = Date.now();
}

/**
 * Transitions the run to the next Act in `run.targetActs` (or generates the next
 * Endless Abyss Act), restores rerolls, grants Act-clear Ink Shards, emits `'act_cleared'`,
 * and persists the updated save.
 * Returns `true` if another Act was started, or `false` if the expedition is complete.
 */
export function advanceToNextAct(
  save: PlayerSaveData,
  run: RunSnapshot
): boolean {
  const clearedAct = run.currentActIndex;
  const clearedBiome = run.actMap.biomeId;

  // Record biome seal on persistent save
  if (!save.flags.biomeSeals) {
    save.flags.biomeSeals = {};
  }
  save.flags.biomeSeals[clearedBiome] = true;
  if (clearedBiome === 'HomeRowMeadows') {
    save.flags.homeRowSeal = true;
  }

  // Award Act-clear Ink Shards into run bank
  const actShards = 20 + clearedAct * 5;
  run.inkShardsEarned += actShards;

  emitMilestone('act_cleared', {
    runId: run.runId,
    actIndex: clearedAct,
    biomeId: clearedBiome,
    mode: run.mode,
    nodesCleared: run.nodesCleared,
    inkShardsEarned: actShards,
  });

  // Determine next Act index
  let nextActIndex: number | null = null;
  if (run.mode === 'endless_abyss') {
    nextActIndex = clearedAct + 1;
  } else {
    const pos = run.targetActs.indexOf(clearedAct);
    if (pos >= 0 && pos + 1 < run.targetActs.length) {
      nextActIndex = run.targetActs[pos + 1];
    }
  }

  if (nextActIndex === null) {
    run.updatedAt = Date.now();
    save.activeRunSnapshot = run;
    void saveStore.save(save);
    return false;
  }

  // Transition to next Act & restore rerolls
  run.currentActIndex = nextActIndex;
  const isEndless = run.mode === 'endless_abyss' || nextActIndex > 10;
  run.actMap = generateActTrailMap(nextActIndex, run.seed, { endless: isEndless });

  const rerollDiceRank = save.sanctuaryUpgrades?.['upg_reroll_dice'] ?? 0;
  const pcbBonus = run.relicIds.includes('rel_hotswap_pcb') ? 1 : 0;
  run.rerollsRemaining = 1 + rerollDiceRank + pcbBonus;

  // Gentle inter-Act breather: restore 35% HP & cleanse 35% Ink Blot for living squad members
  for (const m of run.squad) {
    if (m.currentHp > 0) {
      const blot = m.inkBlotHp ?? 0;
      m.inkBlotHp = Math.max(0, Math.floor(blot * 0.65));
      const effectiveMax = Math.max(1, m.maxHp - m.inkBlotHp);
      m.currentHp = Math.min(effectiveMax, m.currentHp + Math.ceil(m.maxHp * 0.35));
    }
  }

  run.updatedAt = Date.now();
  save.activeRunSnapshot = run;
  gameRuntime.setSave(save);
  void saveStore.save(save);
  return true;
}

/**
 * Concludes an expedition (victory or defeat), tallies Worthiness XP for every squad species,
 * permanently banks newly caught Soul Mementos & Ink Shards, updates `runsCompleted`,
 * clears `activeRunSnapshot`, emits milestones, and persists to IndexedDB.
 */
export function finalizeExpeditionRun(
  save: PlayerSaveData,
  run: RunSnapshot,
  victory: boolean
): RunFinalizationSummary {
  const upgrades = save.sanctuaryUpgrades ?? {};
  const worthinessBoostRank = upgrades['upg_worthiness_boost'] ?? 0;
  const pcbWorthMult = run.relicIds.includes('rel_hotswap_pcb') ? 1.1 : 1.0;
  const worthMult = (1 + worthinessBoostRank * 0.2) * pcbWorthMult;

  const baseWorthinessXp =
    35 +
    run.nodesCleared * 12 +
    run.battlesWon * 18 +
    (victory ? 85 : 15);
  const xpGain = Math.max(15, Math.round(baseWorthinessXp * worthMult));

  const worthinessUpdates: WorthinessUpdateEntry[] = [];
  const newSoulMementos: string[] = [];

  if (!Array.isArray(save.soulMementos)) {
    save.soulMementos = [];
  }

  const seenSpeciesInSquad = new Set<string>();
  for (const member of run.squad) {
    const def = contentRegistry.getMonster(member.monsterId);

    // Permanently bank Soul Memento & Lexidex discovery
    if (!save.soulMementos.includes(member.monsterId)) {
      save.soulMementos.push(member.monsterId);
      newSoulMementos.push(member.monsterId);
    }
    const prevLex = save.lexidex[member.monsterId];
    save.lexidex[member.monsterId] = {
      seen: true,
      caught: true,
      pristine: Boolean(prevLex?.pristine || member.pristineBond),
      caughtCount: Math.max(1, prevLex?.caughtCount ?? 1),
    };

    if (seenSpeciesInSquad.has(member.monsterId)) continue;
    seenSpeciesInSquad.add(member.monsterId);

    const award = saveStore.awardWorthinessXp(
      save,
      member.monsterId,
      xpGain,
      def?.archetypeTags ?? []
    );
    if (victory) {
      award.progress.runsCompleted += 1;
    }

    if (award.rankedUp) {
      emitMilestone('worthiness_rank_up', {
        speciesId: member.monsterId,
        name: def?.name ?? member.monsterId,
        previousRank: award.previousRank,
        newRank: award.progress.rank,
        xp: award.progress.xp,
        shiftedUnlocked: award.progress.shiftedUnlocked,
      });
    }

    // Sync updated Worthiness rank onto persistent party/box copies
    for (const owned of [...save.party, ...save.box]) {
      if (owned.monsterId === member.monsterId) {
        owned.worthinessRank = award.progress.rank;
        if (award.progress.shiftedUnlocked) {
          owned.shifted = true;
        }
      }
    }

    worthinessUpdates.push({
      speciesId: member.monsterId,
      name: def?.name ?? member.monsterId,
      xpGained: xpGain,
      previousRank: award.previousRank,
      newRank: award.progress.rank,
      rankedUp: award.rankedUp,
      progress: { ...award.progress },
    });
  }

  // Bank persistent Ink Shards
  const bonusShards =
    run.battlesWon * 4 +
    run.nodesCleared * 2 +
    (victory ? 30 : 8);
  const totalShards = run.inkShardsEarned + bonusShards;
  save.inkShards = (save.inkShards ?? 0) + totalShards;

  // Update persistent run statistics
  save.stats.runsCompleted = (save.stats.runsCompleted ?? 0) + (victory ? 1 : 0);
  save.stats.staggersTriggered =
    (save.stats.staggersTriggered ?? 0) + (run.staggersTriggered ?? 0);

  // Restore Sanctuary party to clean full HP & 0 Ink Blot upon returning home
  for (const m of save.party) {
    m.inkBlotHp = 0;
    m.currentHp = m.maxHp;
  }

  // Clear active run snapshot
  save.activeRunSnapshot = null;

  emitMilestone('run_completed', {
    runId: run.runId,
    victory,
    mode: run.mode,
    actReached: run.currentActIndex,
    nodesCleared: run.nodesCleared,
    battlesWon: run.battlesWon,
    inkShardsBanked: totalShards,
  });

  gameRuntime.setSave(save);
  void saveStore.save(save);

  return {
    runId: run.runId,
    mode: run.mode,
    victory,
    actReached: run.currentActIndex,
    nodesCleared: run.nodesCleared,
    battlesWon: run.battlesWon,
    staggersTriggered: run.staggersTriggered,
    parriesLanded: run.parriesLanded,
    inkShardsBanked: totalShards,
    worthinessUpdates,
    newSoulMementos,
  };
}
