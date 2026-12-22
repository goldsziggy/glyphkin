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
  id: string; // gk_001 .. gk_120 (or custom mcp_*)
  dexNumber: number; // 1..120 (or 121+ for custom MCP monsters)
  name: string;
  element: ElementType;
  biome: BiomeId;
  keyboardFocus: string[];
  glyph: string;
  baseWord: string;
  description: string;
  evolutionLine: string;
  stage: 1 | 2 | 3;
  isSolo?: boolean;
  isStarter?: boolean;
  isBoss?: boolean;
  isMythical?: boolean;
  mvp: boolean;
  baseStats: BaseStats;
  moves: string[]; // 4 move IDs from moves.json
  wildLevelBand?: [number, number];
  evolution?: EvolutionRule;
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
  pristineBond: boolean;
  caughtBiome: BiomeId;
  caughtAt: number;
  moves: string[];
}
