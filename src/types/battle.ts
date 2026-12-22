import type { ElementType, PartyMonster } from './monster';
import type { MoveDefinition, StatusEffect } from './move';

export type BattleMode = 'wild' | 'boss';

export type BattlePhase =
  | 'intro'
  | 'active'
  | 'capture'
  | 'victory'
  | 'defeat';

export interface ComputedStats {
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
}

export interface ActiveStatus {
  type: Exclude<StatusEffect, 'None'>;
  remainingTicks: number;
  remainingMs: number;
}

export interface ActiveMoveCard {
  slotIndex: 0 | 1 | 2;
  move: MoveDefinition;
  word: string;
  typed: string;
  typos: number;
  startedAt: number | null;
  locked: boolean;
  /** Ember volatile sizzle timer in ms (optional) */
  sizzleMs?: number;
  sizzleMaxMs?: number;
  /** Gloom fade opacity 0.25..1.0 */
  fadeAlpha: number;
}

export interface ActiveParryState {
  active: boolean;
  move: MoveDefinition;
  word: string;
  typed: string;
  typos: number;
  durationMs: number;
  remainingMs: number;
  startedAt: number | null;
}

export interface CaptureState {
  active: boolean;
  words: [string, string, string];
  currentWordIndex: number;
  typed: string;
  totalTypos: number;
  ringDurationMs: number;
  ringRemainingMs: number;
  shakeMs: number;
}

export interface BattleEnemyState {
  monsterId: string;
  name: string;
  element: ElementType;
  level: number;
  currentHp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  moves: MoveDefinition[];
  attackIntervalMs: number;
  attackChargeMs: number;
  statuses: ActiveStatus[];
  isBoss: boolean;
  terraShielded: boolean;
  stunMs: number;
}

export interface BattleResult {
  outcome: 'won' | 'caught' | 'lost' | 'fled';
  enemyId: string;
  enemyName: string;
  enemyLevel: number;
  isBoss: boolean;
  caughtMonster?: PartyMonster;
  pristineBond?: boolean;
  xpGained: number;
  leveledUp: boolean;
  newLevel?: number;
  evolvedFrom?: string;
  evolvedTo?: string;
  wordsTyped: number;
  totalKeystrokes: number;
  totalTypos: number;
  accuracyPct: number;
  peakWpm: number;
  avgWpm: number;
  parriesLanded: number;
}

export interface BattleInitPayload {
  enemyMonsterId: string;
  enemyLevel: number;
  mode: BattleMode;
  wordPackId?: string;
  roamingUid?: string;
}
