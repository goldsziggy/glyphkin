import type { ArchetypeTag } from './traits';

export type ElementType = 'Ember' | 'Tide' | 'Volt' | 'Terra' | 'Gloom';

export type BiomeId =
  | 'HomeRowMeadows'
  | 'CanopyReach'
  | 'SunkenCaverns'
  | 'TwinPeakCitadel'
  | 'ClockworkFoundry'
  | 'InkwellAbyss';

export interface BaseStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
}

export interface PaletteSwap {
  sourceColors: string[];
  pristineColors: string[];
}

export interface AnimationFrames {
  idle: number[];
  attack: number[];
  hit: number[];
  happy: number[];
}

export interface EvolutionRule {
  evolvesTo: string;
  minLevel: number;
  milestone?: string;
}

export interface MonsterDefinition {
  id: string; // gk_001 .. gk_360 (or custom mcp_*)
  dexNumber: number; // 1..360 (or 361+ for custom MCP monsters)
  name: string;
  element: ElementType;
  biome: BiomeId;
  subRoute?: string; // e.g. '1A', '1B', '1C' .. '6C'
  subRouteName?: string;
  pedagogicalFocus?: string;
  keyboardFocus: string[];
  glyph: string;
  baseWord: string;
  description: string;
  evolutionLine: string;
  stage: 1 | 2 | 3;
  isSolo?: boolean;
  isStarter?: boolean;
  isBoss?: boolean;
  isAlphaWarden?: boolean;
  isAscensionAce?: boolean;
  isMythical?: boolean;
  mvp: boolean;
  baseStats: BaseStats;
  poisePips: number; // 2..6
  archetypeTags: ArchetypeTag[];
  draftCost: number; // 1..4 starter draft budget cost (-1 with Pristine/Worthiness III+)
  pristineTrait: string; // Trait ID unlocked on Shifted / Pristine Bond
  moves: string[]; // 4 move IDs from moves.json
  wildLevelBand?: [number, number];
  evolution?: EvolutionRule;
  evolutionSplits?: Array<{ evolvesTo: string; minLevel: number; condition: string }>;
  visualPrompt: string;
  cryPrompt: string;
  anchor: boolean;
  paletteSwap: PaletteSwap;
  animations: AnimationFrames;
  /** Optional override URLs (data URL or relative URL) for custom MCP monsters */
  spriteUrl?: string;
  iconUrl?: string;
  cryUrl?: string;
}

export interface PartyMonster {
  uid: string;
  monsterId: string;
  nickname?: string;
  level: number;
  xp: number;
  currentHp: number;
  maxHp: number;
  inkBlotHp?: number; // Corrupted MaxHP segment reduced until cleansed
  pristineBond: boolean;
  shifted?: boolean;
  worthinessRank?: 1 | 2 | 3 | 4 | 5;
  traitIds?: string[];
  stickerByMoveId?: Record<string, string>;
  caughtBiome: BiomeId;
  caughtAt: number;
  moves: string[];
}
