import type { ArchetypeTag } from './traits';

export type ElementType = 'Ember' | 'Tide' | 'Volt' | 'Terra' | 'Gloom';

export type BiomeId =
  | 'HomeRowMeadows'
  | 'CanopyReach'
  | 'SunkenCaverns'
  | 'TwinPeakCitadel'
  | 'ClockworkFoundry'
  | 'InkwellAbyss'
  | 'CoralScriptReef'
  | 'AmberglassDunes'
  | 'VerdantScriptorium'
  | 'PrismaticSpire';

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
  /** Optional Catalyst Stone item ID that can also trigger this evolution (up to 4 levels early or on demand) */
  catalystItemId?: string;
}

export interface EvolutionSplitRule {
  evolvesTo: string;
  minLevel: number;
  condition: string;
  /** Trigger if avg battle WPM / rolling WPM >= wpmRatioMin (e.g. 1.15 = 115% baseline speed) */
  wpmRatioMin?: number;
  /** Trigger if player uses this Catalyst Stone item on the monster */
  catalystItemId?: string;
  /** Explicit accuracy/pristine branch marker (defaults to true when wpmRatioMin is unset) */
  requiresAccuracyOrPristine?: boolean;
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
  /** Pokédex-style species classification title (e.g. "Ember Kit Glyphkin") */
  category?: string;
  /** Physical height in meters (displayed in m & ft/in inside Lexidex viewer) */
  heightM?: number;
  /** Physical weight in kilograms (displayed in kg & lbs inside Lexidex viewer) */
  weightKg?: number;
  /** Extended Pokédex field study entry */
  dexEntry?: string;
  evolutionLine: string;
  stage: 1 | 2 | 3;
  isSolo?: boolean;
  isStarter?: boolean;
  isBoss?: boolean;
  isAlphaWarden?: boolean;
  isAscensionAce?: boolean;
  isMythical?: boolean;
  /** True when this species is a Cross-Region evolution extending a Base-360 line */
  isCrossGenEvo?: boolean;
  mvp: boolean;
  baseStats: BaseStats;
  poisePips: number; // 2..6
  archetypeTags: ArchetypeTag[];
  draftCost: number; // 1..4 starter draft budget cost (-1 with Pristine/Worthiness III+)
  pristineTrait: string; // Trait ID unlocked on Shifted / Pristine Bond
  moves: string[]; // 4 move IDs from moves.json
  wildLevelBand?: [number, number];
  evolution?: EvolutionRule;
  evolutionSplits?: EvolutionSplitRule[];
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
  /** Story Campaign milestone levels (15, 30) already claimed for Trait Drafts */
  claimedMilestoneLevels?: number[];
  stickerByMoveId?: Record<string, string>;
  caughtBiome: BiomeId;
  caughtAt: number;
  moves: string[];
}
