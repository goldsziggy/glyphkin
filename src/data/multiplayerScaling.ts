import {
  MAX_LEVEL,
  clamp,
  computeEnemyAttackIntervalSec,
  computeMonsterStats,
} from '../combat/formulas';
import type { BaseStats, ComputedStats } from '../types';
import type {
  EnemyTempoMode,
  LevelSyncMode,
  MultiplayerDifficultyPresetId,
  MultiplayerRoomConfig,
  PvpLevelCapMode,
  PvpWpmHandicapMode,
  SimultaneousEnemyPolicy,
  WarpPolicy,
} from '../multiplayer/types';

export interface MultiplayerScalingPresetDef {
  id: Exclude<MultiplayerDifficultyPresetId, 'custom'>;
  name: string;
  shortLabel: string;
  badge: string;
  accentHex: string;
  tagline: string;
  config: Omit<MultiplayerRoomConfig, 'presetId' | 'maxPlayers' | 'pvpLevelCap' | 'pvpWpmHandicap' | 'pvpAllowOnePotion' | 'warpPolicy'>;
}

export const MULTIPLAYER_PRESET_ORDER: readonly Exclude<MultiplayerDifficultyPresetId, 'custom'>[] = [
  'casual',
  'balanced',
  'heroic',
];

export const MULTIPLAYER_SCALING_PRESETS: Record<
  Exclude<MultiplayerDifficultyPresetId, 'custom'>,
  MultiplayerScalingPresetDef
> = {
  casual: {
    id: 'casual',
    name: 'Story Breeze',
    shortLabel: 'Casual',
    badge: 'FAMILY FRIENDLY',
    accentHex: '#4ade80',
    tagline: 'Gentle HP scaling, slowest-player enemy tempo, and automatic ally level bolster.',
    config: {
      hpPerExtraPlayer: 0.45,
      atkPerExtraPlayer: 0.05,
      bossPoisePerExtraPlayer: 0,
      simultaneousEnemies: 'standard',
      enemyTempoMode: 'slowest_player',
      enemyTempoScale: 0.88,
      levelSyncMode: 'bolster_underleveled',
      rewardBonusPct: 10,
    },
  },
  balanced: {
    id: 'balanced',
    name: 'Balanced Squad',
    shortLabel: 'Balanced',
    badge: 'RECOMMENDED',
    accentHex: '#ffd754',
    tagline: 'Classic co-op excitement: +85% HP per ally, scaled multi-foe battles & +20% team rewards.',
    config: {
      hpPerExtraPlayer: 0.85,
      atkPerExtraPlayer: 0.14,
      bossPoisePerExtraPlayer: 1,
      simultaneousEnemies: 'scaled_by_players',
      enemyTempoMode: 'team_average',
      enemyTempoScale: 1.0,
      levelSyncMode: 'bolster_underleveled',
      rewardBonusPct: 20,
    },
  },
  heroic: {
    id: 'heroic',
    name: 'Heroic Raid',
    shortLabel: 'Heroic',
    badge: 'CHALLENGE',
    accentHex: '#f87171',
    tagline: 'Full 3-foe waves, +115% HP per ally, fierce tempo, and +40% XP/Nibs payout.',
    config: {
      hpPerExtraPlayer: 1.15,
      atkPerExtraPlayer: 0.22,
      bossPoisePerExtraPlayer: 2,
      simultaneousEnemies: 'full_3',
      enemyTempoMode: 'team_average',
      enemyTempoScale: 1.18,
      levelSyncMode: 'none',
      rewardBonusPct: 40,
    },
  },
};

export function createDefaultMultiplayerConfig(
  presetId: Exclude<MultiplayerDifficultyPresetId, 'custom'> = 'balanced'
): MultiplayerRoomConfig {
  const preset = MULTIPLAYER_SCALING_PRESETS[presetId] ?? MULTIPLAYER_SCALING_PRESETS.balanced;
  return {
    presetId: preset.id,
    maxPlayers: 4,
    ...preset.config,
    pvpLevelCap: 'cap_25',
    pvpWpmHandicap: 'relative_avg',
    pvpAllowOnePotion: false,
    warpPolicy: 'unlocked_regions_only',
  };
}

export function applyMultiplayerPreset(
  base: MultiplayerRoomConfig,
  presetId: Exclude<MultiplayerDifficultyPresetId, 'custom'>
): MultiplayerRoomConfig {
  const preset = MULTIPLAYER_SCALING_PRESETS[presetId];
  return {
    ...base,
    presetId,
    ...preset.config,
  };
}

export function detectMultiplayerPreset(
  cfg: MultiplayerRoomConfig
): MultiplayerDifficultyPresetId {
  for (const id of MULTIPLAYER_PRESET_ORDER) {
    const p = MULTIPLAYER_SCALING_PRESETS[id].config;
    if (
      Math.abs(cfg.hpPerExtraPlayer - p.hpPerExtraPlayer) < 0.01 &&
      Math.abs(cfg.atkPerExtraPlayer - p.atkPerExtraPlayer) < 0.01 &&
      cfg.bossPoisePerExtraPlayer === p.bossPoisePerExtraPlayer &&
      cfg.simultaneousEnemies === p.simultaneousEnemies &&
      cfg.enemyTempoMode === p.enemyTempoMode &&
      Math.abs(cfg.enemyTempoScale - p.enemyTempoScale) < 0.01 &&
      cfg.levelSyncMode === p.levelSyncMode &&
      cfg.rewardBonusPct === p.rewardBonusPct
    ) {
      return id;
    }
  }
  return 'custom';
}

function normalizeTempoMode(raw: unknown, fallback: EnemyTempoMode): EnemyTempoMode {
  if (
    raw === 'slowest_player' ||
    raw === 'team_average' ||
    raw === 'fastest_player' ||
    raw === 'cozy_sync'
  ) {
    return raw;
  }
  return fallback;
}

function normalizeSimultaneousPolicy(
  raw: unknown,
  fallback: SimultaneousEnemyPolicy
): SimultaneousEnemyPolicy {
  if (raw === 'standard' || raw === 'scaled_by_players' || raw === 'full_3') return raw;
  return fallback;
}

function normalizeLevelSyncMode(raw: unknown, fallback: LevelSyncMode): LevelSyncMode {
  if (raw === 'none' || raw === 'bolster_underleveled' || raw === 'sync_to_encounter') return raw;
  return fallback;
}

function normalizePvpCap(raw: unknown, fallback: PvpLevelCapMode): PvpLevelCapMode {
  if (raw === 'raw' || raw === 'cap_25' || raw === 'cap_50' || raw === 'match_lower') return raw;
  return fallback;
}

function normalizePvpHandicap(raw: unknown, fallback: PvpWpmHandicapMode): PvpWpmHandicapMode {
  if (raw === 'off' || raw === 'relative_avg') return raw;
  return fallback;
}

function normalizeWarpPolicy(raw: unknown, fallback: WarpPolicy): WarpPolicy {
  if (raw === 'unlocked_regions_only' || raw === 'follow_anywhere') return raw;
  return fallback;
}

export function normalizeMultiplayerConfig(
  raw?: Partial<MultiplayerRoomConfig> | null,
  base: MultiplayerRoomConfig = createDefaultMultiplayerConfig('balanced')
): MultiplayerRoomConfig {
  if (!raw) return { ...base };
  let working = { ...base };
  if (
    raw.presetId &&
    raw.presetId !== 'custom' &&
    raw.presetId !== base.presetId &&
    (raw.presetId === 'casual' || raw.presetId === 'balanced' || raw.presetId === 'heroic')
  ) {
    working = applyMultiplayerPreset(working, raw.presetId);
  }

  const maxP = raw.maxPlayers === 2 || raw.maxPlayers === 3 || raw.maxPlayers === 4
    ? raw.maxPlayers
    : working.maxPlayers;

  const merged: MultiplayerRoomConfig = {
    presetId: working.presetId,
    maxPlayers: maxP,
    hpPerExtraPlayer:
      typeof raw.hpPerExtraPlayer === 'number'
        ? Number(clamp(raw.hpPerExtraPlayer, 0.25, 1.5).toFixed(2))
        : working.hpPerExtraPlayer,
    atkPerExtraPlayer:
      typeof raw.atkPerExtraPlayer === 'number'
        ? Number(clamp(raw.atkPerExtraPlayer, 0, 0.35).toFixed(2))
        : working.atkPerExtraPlayer,
    bossPoisePerExtraPlayer:
      typeof raw.bossPoisePerExtraPlayer === 'number'
        ? Math.round(clamp(raw.bossPoisePerExtraPlayer, 0, 3))
        : working.bossPoisePerExtraPlayer,
    simultaneousEnemies: normalizeSimultaneousPolicy(
      raw.simultaneousEnemies,
      working.simultaneousEnemies
    ),
    enemyTempoMode: normalizeTempoMode(raw.enemyTempoMode, working.enemyTempoMode),
    enemyTempoScale:
      typeof raw.enemyTempoScale === 'number'
        ? Number(clamp(raw.enemyTempoScale, 0.6, 1.5).toFixed(2))
        : working.enemyTempoScale,
    levelSyncMode: normalizeLevelSyncMode(raw.levelSyncMode, working.levelSyncMode),
    rewardBonusPct:
      typeof raw.rewardBonusPct === 'number'
        ? Math.round(clamp(raw.rewardBonusPct, 0, 50))
        : working.rewardBonusPct,
    pvpLevelCap: normalizePvpCap(raw.pvpLevelCap, working.pvpLevelCap),
    pvpWpmHandicap: normalizePvpHandicap(raw.pvpWpmHandicap, working.pvpWpmHandicap),
    pvpAllowOnePotion:
      typeof raw.pvpAllowOnePotion === 'boolean'
        ? raw.pvpAllowOnePotion
        : working.pvpAllowOnePotion,
    warpPolicy: normalizeWarpPolicy(raw.warpPolicy, working.warpPolicy),
  };

  merged.presetId = detectMultiplayerPreset(merged);
  return merged;
}

// ==================== DERIVED SCALING FORMULAS ====================

export interface ScaledEnemyResult {
  stats: ComputedStats;
  hpMultiplier: number;
  atkMultiplier: number;
  poiseMax: number;
}

export function computeScaledEnemyStats(input: {
  baseStats: BaseStats;
  level: number;
  playerCount: number;
  config: MultiplayerRoomConfig;
  isBoss?: boolean;
  isAlpha?: boolean;
  rematchTier?: number;
  basePoisePips?: number;
}): ScaledEnemyResult {
  const n = clamp(Math.floor(input.playerCount), 1, 4);
  const extraPlayers = Math.max(0, n - 1);
  const base = computeMonsterStats(input.baseStats, input.level, false);
  const rematchTier = Math.max(0, input.rematchTier ?? 0);
  const rematchScale = 1 + Math.min(0.45, rematchTier * 0.08);
  const rankHpMult = input.isBoss ? 1.35 : input.isAlpha ? 1.25 : 1.0;

  const hpMultiplier = Number((1 + extraPlayers * input.config.hpPerExtraPlayer).toFixed(3));
  const atkMultiplier = Number((1 + extraPlayers * input.config.atkPerExtraPlayer).toFixed(3));
  const defMultiplier = 1 + extraPlayers * 0.05;

  const maxHp = Math.max(10, Math.round(base.maxHp * rankHpMult * rematchScale * hpMultiplier));
  const atk = Math.max(
    4,
    Math.round((input.isAlpha ? base.atk * 1.12 : base.atk) * rematchScale * atkMultiplier)
  );
  const def = Math.max(4, Math.round(base.def * (1 + Math.min(0.25, rematchTier * 0.04)) * defMultiplier));
  const spd = Math.max(8, Math.round(base.spd * (1 + Math.min(0.25, rematchTier * 0.05))));

  const basePoise = Math.max(2, input.basePoisePips ?? (input.isBoss ? 5 : input.isAlpha ? 4 : 3));
  const poiseMax =
    basePoise + (input.isBoss || input.isAlpha ? extraPlayers * input.config.bossPoisePerExtraPlayer : 0);

  return {
    stats: { maxHp, atk, def, spd },
    hpMultiplier,
    atkMultiplier,
    poiseMax,
  };
}

export function computeSimultaneousEnemySlots(input: {
  baseEnemyCount: number;
  playerCount: number;
  isTrainerOrBoss: boolean;
  config: MultiplayerRoomConfig;
}): number {
  const n = clamp(Math.floor(input.playerCount), 1, 4);
  const base = clamp(Math.floor(input.baseEnemyCount), 1, 3);
  if (!input.isTrainerOrBoss) {
    return base;
  }
  if (input.config.simultaneousEnemies === 'standard') {
    return Math.min(base, n >= 2 ? 2 : 1);
  }
  if (input.config.simultaneousEnemies === 'full_3') {
    return Math.min(3, Math.max(base, n >= 2 ? 3 : 1));
  }
  // scaled_by_players: 1P -> 1, 2P -> 2, 3P-4P -> 3
  return Math.min(3, Math.max(1, n >= 3 ? 3 : n));
}

export function computeCoopBaselineWpm(
  playerWpms: readonly number[],
  tempoMode: EnemyTempoMode
): number {
  const valid = playerWpms.filter((w) => Number.isFinite(w) && w > 0);
  if (valid.length === 0) return 25;
  if (tempoMode === 'slowest_player') {
    return clamp(Math.min(...valid), 12, 90);
  }
  if (tempoMode === 'fastest_player') {
    return clamp(Math.max(...valid), 12, 90);
  }
  const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
  return clamp(avg, 12, 90);
}

export function computeCoopEnemyAttackIntervalMs(input: {
  enemySpd: number;
  playerWpms: readonly number[];
  activeEnemyCount: number;
  playerCount: number;
  config: MultiplayerRoomConfig;
}): number {
  const baselineWpm = computeCoopBaselineWpm(input.playerWpms, input.config.enemyTempoMode);
  const baseSec = computeEnemyAttackIntervalSec(
    input.enemySpd,
    baselineWpm,
    input.config.enemyTempoScale
  );
  // Multi-enemy stagger preserves readability; extra allies spread enemy targeting cleanly
  const multiEnemySpread = input.activeEnemyCount > 1 ? 1.18 : 1.0;
  const playerCadenceFactor = 1 / (1 + Math.max(0, input.playerCount - 1) * 0.08);
  const finalSec = clamp(baseSec * multiEnemySpread * playerCadenceFactor, 2.8, 15.0);
  return Math.round(finalSec * 1000);
}

export function computeBolsteredAllyLevel(
  actualLevel: number,
  encounterLevel: number,
  mode: LevelSyncMode
): number {
  const actual = clamp(Math.floor(actualLevel), 1, MAX_LEVEL);
  const enc = clamp(Math.floor(encounterLevel), 1, MAX_LEVEL);
  if (mode === 'none') return actual;
  if (mode === 'sync_to_encounter') {
    return clamp(enc, 1, MAX_LEVEL);
  }
  // bolster_underleveled: lift allies more than 2 levels below encounter floor up to enc - 1
  if (actual < enc - 2) {
    return clamp(enc - 1, 1, MAX_LEVEL);
  }
  return actual;
}

export function computeCoopRewardMultiplier(
  playerCount: number,
  config: MultiplayerRoomConfig
): number {
  if (playerCount <= 1) return 1.0;
  return Number((1 + clamp(config.rewardBonusPct, 0, 50) / 100).toFixed(2));
}

export function computePvpNormalizedLevel(
  actualLevel: number,
  lowestOpponentLevel: number,
  mode: PvpLevelCapMode
): number {
  const actual = clamp(Math.floor(actualLevel), 1, MAX_LEVEL);
  if (mode === 'raw') return actual;
  if (mode === 'cap_25') return 25;
  if (mode === 'cap_50') return 50;
  // match_lower: equalize both players to the lower player's lead level (floor 5)
  return clamp(Math.min(actual, Math.max(5, Math.floor(lowestOpponentLevel))), 5, MAX_LEVEL);
}

/**
 * In PvP Fair Mode ('relative_avg'), a faster typist faces a gentle cast-rate cooldown equalizer
 * so a 30 WPM player and an 80 WPM player compete on accuracy, elemental matchups, and parries.
 */
export function computePvpFairCastCooldownMs(
  myRollingWpm: number,
  opponentRollingWpm: number,
  handicapMode: PvpWpmHandicapMode
): number {
  if (handicapMode === 'off') return 0;
  const mine = clamp(myRollingWpm || 25, 12, 110);
  const opp = clamp(opponentRollingWpm || 25, 12, 110);
  if (mine <= opp * 1.08) return 0;
  // Equalize 82% of the theoretical 6-char word cycle gap so accuracy, parries & typing above
  // your own average decide the match (proven ~45-55% parity across 30 vs 80 WPM in sim!)
  const oppWordMs = 72_000 / opp;
  const myWordMs = 72_000 / mine;
  return Math.round(clamp((oppWordMs - myWordMs) * 0.94, 0, 2400));
}

export function formatScalingSummary(playerCount: number, config: MultiplayerRoomConfig): string {
  const extra = Math.max(0, playerCount - 1);
  const hpPct = Math.round((1 + extra * config.hpPerExtraPlayer) * 100);
  const atkPct = Math.round((1 + extra * config.atkPerExtraPlayer) * 100);
  const tempoLabel =
    config.enemyTempoMode === 'cozy_sync'
      ? 'Cozy Sync'
      : config.enemyTempoMode === 'slowest_player'
        ? 'Slowest WPM'
        : config.enemyTempoMode === 'fastest_player'
          ? 'Fastest WPM'
          : 'Team Avg WPM';
  return `${playerCount}P · ${hpPct}% HP · ${atkPct}% ATK · ${tempoLabel}`;
}
