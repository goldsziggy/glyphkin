import type { ElementType } from './monster';

export type AetherElement = ElementType | 'Wild';

export interface AetherPool {
  Ember: number;
  Tide: number;
  Volt: number;
  Terra: number;
  Gloom: number;
  Wild: number;
}

export type AetherCost = Partial<Record<AetherElement, number>>;

export interface PoiseShieldState {
  maxPips: number;
  currentPips: number;
  weakElements: ElementType[];
  breakBonusCondition?: string;
  staggerRemainingSec: number;
  isStaggered: boolean;
}

export interface InkBlotState {
  corruptedHp: number;
  maxCorruptibleRatio: number; // e.g., 0.50 max corruption cap so monster stays playable
}

export function createEmptyAetherPool(): AetherPool {
  return {
    Ember: 0,
    Tide: 0,
    Volt: 0,
    Terra: 0,
    Gloom: 0,
    Wild: 0,
  };
}
