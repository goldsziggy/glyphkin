import type { AetherCost, AetherPool, InkBlotState, PoiseShieldState } from './aether';
import type { NibsPayoutBreakdown } from './economy';
import type { BiomeId, ElementType, PartyMonster } from './monster';
import type { MoveDefinition, StatusEffect } from './move';
import type { EncounterRank, TrainerPersonaDef } from './trainer';
import type { CatchMode } from './world';

export type BattleMode = 'wild' | 'boss' | 'alpha' | 'trial';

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
  slotIndex: 0 | 1 | 2 | 3;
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
  /** Synergy dual-monster combo metadata */
  isSynergy?: boolean;
  synergyPartnerIndex?: number;
  synergyCost?: AetherCost;
  synergyReady?: boolean;
  /** Computed badge metadata for Battle HUD v2 */
  effectiveness?: 'super' | 'neutral' | 'resisted';
  estimatedPoiseDamage?: number;
  stickerId?: string;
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
  attackerIndex?: number;
  targetPartyIndex?: number;
  inkBlotRiskRatio?: number;
}

export interface CaptureState {
  active: boolean;
  catchMode: CatchMode;
  targetEnemyIndex: number;
  words: [string, string, string];
  currentWordIndex: number;
  typed: string;
  totalTypos: number;
  currentWordTypos: number;
  perfectWordsCompleted: number;
  currentChancePct: number; // 0..100 live catch probability
  ringDurationMs: number;
  ringRemainingMs: number;
  shakeMs: number;
  /** Capture Orb thrown to initiate this Soul-Binding ritual */
  orbId?: string;
  orbName?: string;
  orbIcon?: string;
  orbCatchBonusPct?: number;
  orbShinyBonusPct?: number;
}

export interface BattleSquadMemberState {
  partyIndex: number;
  monster: PartyMonster;
  name: string;
  element: ElementType;
  atk: number;
  def: number;
  spd: number;
  inkBlot: InkBlotState;
  statuses: ActiveStatus[];
  shieldHp: number;
}

export interface BattleEnemyState {
  slotIndex: number;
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
  isAlpha?: boolean;
  terraShielded: boolean;
  stunMs: number;
  poise: PoiseShieldState;
  intentMoveIndex: number;
  intentTargetIndex: number;
}

export type BattleGrade = 'S+' | 'S' | 'A' | 'B' | 'C';

export interface BattleWordTimelinePoint {
  index: number;
  word: string;
  wpm: number;
  typos: number;
  moveId?: string;
  moveName: string;
  element: ElementType | 'Universal' | 'Neutral';
  damage: number;
  isParry?: boolean;
  isSynergy?: boolean;
  isCrit?: boolean;
}

export interface BattleMoveDamageEntry {
  moveId: string;
  moveName: string;
  element: ElementType | 'Universal' | 'Neutral';
  totalDamage: number;
  uses: number;
  crits: number;
}

export interface BattleKeyStatEntry {
  key: string;
  errors: number;
}

export interface BattleEvolutionRecord {
  partyIndex: number;
  monsterUid: string;
  fromId: string;
  toId: string;
  level: number;
  isSplit?: boolean;
  oldStats: ComputedStats;
  newStats: ComputedStats;
  learnedMoves: string[];
  pristineBond?: boolean;
}

export interface BattleResult {
  outcome: 'won' | 'caught' | 'lost' | 'fled';
  enemyId: string;
  enemyName: string;
  enemyLevel: number;
  enemyIds?: string[];
  isBoss: boolean;
  isAlpha?: boolean;
  caughtMonster?: PartyMonster;
  pristineBond?: boolean;
  xpGained: number;
  copperNibsEarned?: number;
  nibsBreakdown?: NibsPayoutBreakdown;
  inkDropsGained?: number;
  inkShardsGained?: number;
  worthinessXpGained?: number;
  leveledUp: boolean;
  leveledUpPartyIndices?: number[];
  newLevel?: number;
  evolvedFrom?: string;
  evolvedTo?: string;
  /** Full list of squad evolutions triggered after this battle for mini-cutscene playback */
  evolutions?: BattleEvolutionRecord[];
  wordsTyped: number;
  totalKeystrokes: number;
  totalTypos: number;
  accuracyPct: number;
  peakWpm: number;
  avgWpm: number;
  parriesLanded: number;
  staggersTriggered?: number;
  synergiesCast?: number;
  // Post-Battle Analytics, Charts & Animated Progression
  battleDurationSec?: number;
  totalDamageDealt?: number;
  totalDamageTaken?: number;
  maxCleanStreak?: number;
  cleanWordsCount?: number;
  grade?: BattleGrade;
  wordTimeline?: BattleWordTimelinePoint[];
  damageByMove?: BattleMoveDamageEntry[];
  battleWeakKeys?: BattleKeyStatEntry[];
  leadMonsterId?: string;
  leadMonsterName?: string;
  leadLevelBefore?: number;
  leadLevelAfter?: number;
  xpBefore?: number;
  xpAfter?: number;
  xpToNextBefore?: number;
  xpToNextAfter?: number;
  nodeId?: string;
  returnScene?: 'OverworldScene' | 'TrailMapScene';
  trainerId?: string;
  encounterRank?: EncounterRank;
  sealEarnedBiome?: BiomeId;
}

export interface BattleInitPayload {
  enemyMonsterId: string;
  enemyLevel: number;
  enemyIds?: string[];
  mode: BattleMode;
  biomeId?: BiomeId;
  wordPackId?: string;
  roamingUid?: string;
  nodeId?: string;
  actIndex?: number;
  returnScene?: 'OverworldScene' | 'TrailMapScene';
  initialAether?: Partial<AetherPool>;
  /** Optional Trainer or Scribe Master persona driving Pokémon-style VS intro, party send-out & outro */
  trainerId?: string;
  /** Explicit overworld trainer identity override (name, title, matching LPC portrait, dialogue) */
  trainerOverride?: Partial<TrainerPersonaDef>;
  encounterRank?: EncounterRank;
  skipPreBattleTaunt?: boolean;
  /** 0 for first encounter, 1+ for progressively harder & higher-level rematches */
  rematchTier?: number;
}
