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
  id: string; // emb_01 .. pry_10
  word: string;
  element: MoveElement;
  slot: MoveSlot;
  tier: MoveTier;
  power: number;
  flowGain: number; // 0.0 .. 1.0 (e.g. 0.15 for +15%)
  status: StatusEffect;
  flags: string[];
  description: string;
}

export interface WordPack {
  id: string;
  name?: string;
  keys: string[];
  parry: string[];
  short: string[];
  medium: string[];
  skill: string[];
}

export type DictionaryData = Record<string, WordPack>;
