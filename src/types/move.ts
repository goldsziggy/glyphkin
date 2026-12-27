import type { AetherCost } from './aether';
import type { ElementType } from './monster';

export type MoveElement = ElementType | 'Universal' | 'Neutral';

export type MoveSlot =
  | 'Quick Jab'
  | 'Heavy Strike'
  | 'Skill'
  | 'Finisher'
  | 'Parry Prompt';

export type MoveTier = 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T6';

export type StatusEffect = 'Burn' | 'Soak' | 'Jolt' | 'Guard' | 'Mist' | 'None';

export interface MoveDefinition {
  id: string; // emb_01 .. uni_20, pry_01 .. pry_10
  /** Display name of the technique (e.g. "Cinder Spark", "Supernova Crest") */
  name?: string;
  word: string;
  element: MoveElement;
  slot: MoveSlot;
  tier: MoveTier;
  power: number;
  flowGain: number; // 0.0 .. 1.0 (e.g. 0.15 for +15%)
  status: StatusEffect;
  flags: string[];
  description: string;
  /** Human-readable screen VFX label shown in Move Inspector & menus */
  vfxLabel?: string;
  /** Shared Elemental Aether pips generated on clean cast (1-2 for standard moves, 0 for costly finishers) */
  aetherGen: number;
  /** Total shared Aether pips spent to cast (0 for Quick Jab/Heavy, 2-4 for Synergy Skills/Finishers) */
  aetherCost: number;
  /** Optional explicit elemental Aether requirement for Synergy/Finisher casts */
  aetherCostMap?: AetherCost;
  /** Base Poise Shield damage (1 base, +1 on Super Effective or 0-typo Heavy burst) */
  poiseDamage: number;
}

export interface WordPack {
  id: string;
  name?: string;
  keys: string[];
  parry: string[];
  short: string[];
  medium: string[];
  skill: string[];
  skill_ember?: string[];
  skill_tide?: string[];
  skill_volt?: string[];
  skill_terra?: string[];
  skill_gloom?: string[];
  synergy_combo?: string[];
}

export type DictionaryData = Record<string, WordPack>;
