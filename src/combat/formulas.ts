import type {
  BaseStats,
  BattleMode,
  ComputedStats,
  ElementType,
  EncounterRank,
  MonsterDefinition,
  MoveDefinition,
  MoveElement,
  PartyMonster,
} from '../types';

export const MAX_LEVEL = 50;
export const MIN_ROLLING_WPM = 10;
export const MAX_ROLLING_WPM = 90;

export const ELEMENT_CHART: Record<ElementType, Record<ElementType, number>> = {
  Ember: { Ember: 0.75, Tide: 0.75, Volt: 1.0, Terra: 1.5, Gloom: 1.0 },
  Tide: { Ember: 1.5, Tide: 0.75, Volt: 0.75, Terra: 1.5, Gloom: 1.0 },
  Volt: { Ember: 1.0, Tide: 1.5, Volt: 0.75, Terra: 0.75, Gloom: 1.5 },
  Terra: { Ember: 0.75, Tide: 1.0, Volt: 1.5, Terra: 1.0, Gloom: 0.75 },
  Gloom: { Ember: 1.0, Tide: 1.0, Volt: 0.75, Terra: 1.5, Gloom: 1.5 },
};

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function getElementMultiplier(
  atk: MoveElement,
  def: ElementType,
  flags?: string[]
): number {
  if (atk === 'Universal' || atk === 'Neutral') {
    return 1.0;
  }
  if (def === 'Tide' && flags?.includes('neutral_vs_tide')) {
    return 1.0;
  }
  return ELEMENT_CHART[atk]?.[def] ?? 1.0;
}

export function computeMaxHp(baseHp: number, level: number): number {
  const lv = clamp(Math.floor(level), 1, MAX_LEVEL);
  return Math.floor((2 * baseHp * lv) / 25) + lv + 20;
}

export function computeStat(baseStat: number, level: number): number {
  const lv = clamp(Math.floor(level), 1, MAX_LEVEL);
  return Math.floor((2 * baseStat * lv) / 25) + 8;
}

export function computeMonsterStats(
  baseStats: BaseStats,
  level: number,
  pristineBond = false
): ComputedStats {
  const maxHp = computeMaxHp(baseStats.hp, level);
  const atk = computeStat(baseStats.atk, level);
  const def = computeStat(baseStats.def, level);
  const baseSpd = computeStat(baseStats.spd, level);
  const spd = pristineBond ? Math.max(baseSpd + 1, Math.round(baseSpd * 1.05)) : baseSpd;
  return { maxHp, atk, def, spd };
}

export function computeSpeedMultiplier(
  wordWpm: number,
  playerAvgWpm: number,
  minMult = 0.85,
  maxMult = 1.25
): number {
  const avg = Math.max(MIN_ROLLING_WPM, playerAvgWpm);
  const ratio = Math.max(0, wordWpm) / avg;
  return clamp(minMult + 0.3 * ratio, minMult, maxMult);
}

export function computeCleanMultiplier(typos: number): number {
  if (typos <= 0) return 1.15;
  if (typos === 1) return 1.0;
  return 0.85;
}

export function computeWordWpm(charCount: number, elapsedMs: number): number {
  // Clamp short 2-3 letter words & micro-burst timings so 3-letter Quick Jabs never spike past realistic WPM
  const effectiveChars = Math.max(4, charCount);
  const minDurationMs = Math.max(600, elapsedMs);
  const rawWpm = (effectiveChars / 5) / (minDurationMs / 60000);
  // Short words (<= 4 chars) cap at 95 WPM; longer words cap at 120 WPM
  const maxWpm = charCount <= 4 ? 95 : 120;
  return clamp(Number(rawWpm.toFixed(1)), MIN_ROLLING_WPM, maxWpm);
}

export function smoothWordWpm(prevWpm: number, wordWpm: number, alpha = 0.35): number {
  if (!Number.isFinite(prevWpm) || prevWpm <= 0) return clamp(Number(wordWpm.toFixed(1)), MIN_ROLLING_WPM, 120);
  const blended = prevWpm * (1 - alpha) + wordWpm * alpha;
  return clamp(Number(blended.toFixed(1)), MIN_ROLLING_WPM, 120);
}

export interface TypingDamageInput {
  level: number;
  move: Pick<MoveDefinition, 'element' | 'power' | 'slot' | 'flags'>;
  attackerElement: ElementType;
  defenderElement: ElementType;
  atk: number;
  def: number;
  wordWpm: number;
  playerAvgWpm: number;
  typos: number;
  flowFull: boolean;
  extraMult?: number;
  typedWord?: string;
  elapsedMs?: number;
  cleanWordStreak?: number;
  defenderHasStatus?: boolean;
  defenderTerraShielded?: boolean;
  lexidexRatio?: number;
  forceMaxSpeedMult?: boolean;
  critBonus?: boolean;
  speedMultMin?: number;
  speedMultMax?: number;
}

export interface TypingDamageResult {
  damage: number;
  baseDamage: number;
  stab: number;
  typeMult: number;
  speedMult: number;
  cleanMult: number;
  flowCrit: number;
  extraMult: number;
  effectiveDef: number;
  brokeTerraArmor: boolean;
  effectiveness: 'super' | 'neutral' | 'resisted';
}

export function isCapitalizedOrHyphenatedWord(word?: string): boolean {
  if (!word || word.length === 0) return false;
  const first = word[0];
  const isCap = first !== first.toLowerCase() && first === first.toUpperCase();
  return isCap || word.includes('-');
}

export function calculateTypingDamage(input: TypingDamageInput): TypingDamageResult {
  const flags = input.move.flags ?? [];
  const typeMult = getElementMultiplier(input.move.element, input.defenderElement, flags);
  const effectiveness: 'super' | 'neutral' | 'resisted' =
    typeMult > 1.0 ? 'super' : typeMult < 1.0 ? 'resisted' : 'neutral';

  if (input.move.power <= 0) {
    return {
      damage: 0,
      baseDamage: 0,
      stab: input.move.element === input.attackerElement ? 1.25 : 1.0,
      typeMult,
      speedMult: 1.0,
      cleanMult: computeCleanMultiplier(input.typos),
      flowCrit: input.flowFull ? 1.5 : 1.0,
      extraMult: input.extraMult ?? 1.0,
      effectiveDef: Math.max(1, input.def),
      brokeTerraArmor: false,
      effectiveness,
    };
  }

  let effectiveDef = Math.max(1, input.def);
  if (flags.includes('pierce_def_20')) {
    effectiveDef = Math.max(1, effectiveDef * 0.8);
  }

  const canBreakTerra =
    input.move.slot === 'Heavy Strike' ||
    input.move.slot === 'Finisher' ||
    flags.includes('breaks_terra_armor') ||
    flags.includes('breaks_shift_shield') ||
    flags.includes('breaks_shield') ||
    flags.includes('capitalized') ||
    isCapitalizedOrHyphenatedWord(input.typedWord);

  const brokeTerraArmor = Boolean(input.defenderTerraShielded && canBreakTerra);

  const baseDamage =
    (((2 * input.level) / 5 + 2) * input.move.power * (Math.max(1, input.atk) / effectiveDef)) / 12;

  const stab = input.move.element === input.attackerElement ? 1.25 : 1.0;
  const speedMin = input.speedMultMin ?? 0.85;
  const speedMax = input.speedMultMax ?? 1.25;
  const speedMult = input.forceMaxSpeedMult
    ? speedMax
    : computeSpeedMultiplier(input.wordWpm, input.playerAvgWpm, speedMin, speedMax);
  const cleanMult = computeCleanMultiplier(input.typos);
  const flowCrit = input.flowFull ? 1.5 : 1.0;

  let extraMult = input.extraMult ?? 1.0;

  if (input.defenderTerraShielded && !brokeTerraArmor) {
    extraMult *= 0.7;
  }
  if (flags.includes('fast_bonus_15') && (input.elapsedMs ?? Infinity) < 1200) {
    extraMult *= 1.15;
  }
  if (flags.includes('clean_bonus_20') && input.typos === 0) {
    extraMult *= 1.2;
  }
  if (flags.includes('clean_bonus_150') && input.typos === 0) {
    extraMult *= 1.5;
  }
  if (flags.includes('clean_crit_5') && input.typos === 0) {
    extraMult *= 1.05;
  }
  if (flags.includes('clean_streak_bonus_12') && input.typos === 0 && (input.cleanWordStreak ?? 0) >= 2) {
    extraMult *= 1.12;
  }
  if (flags.includes('streak_3_bonus_125') && input.typos === 0 && (input.cleanWordStreak ?? 0) >= 3) {
    extraMult *= 1.25;
  }
  if (flags.includes('status_bonus_130') && input.defenderHasStatus) {
    extraMult *= 1.3;
  }
  if (flags.includes('lexidex_scale_15')) {
    extraMult *= 1 + 0.15 * clamp(input.lexidexRatio ?? 0, 0, 1);
  }
  if (flags.includes('clean_guaranteed_crit') && input.typos === 0 && !input.flowFull) {
    extraMult *= 1.35;
  }
  if (input.critBonus) {
    extraMult *= 1.25;
  }

  const damage = Math.max(
    1,
    Math.floor(baseDamage * stab * typeMult * speedMult * cleanMult * flowCrit * extraMult)
  );

  return {
    damage,
    baseDamage,
    stab,
    typeMult,
    speedMult,
    cleanMult,
    flowCrit,
    extraMult,
    effectiveDef,
    brokeTerraArmor,
    effectiveness,
  };
}

export interface EnemyAttackDamageInput {
  enemyLevel: number;
  movePower: number;
  moveElement: MoveElement;
  enemyElement: ElementType;
  enemyAtk: number;
  playerElement: ElementType;
  playerDef: number;
  playerGuarded?: boolean;
  isBoss?: boolean;
  extraMult?: number;
}

export function calculateEnemyDamage(input: EnemyAttackDamageInput): {
  damage: number;
  typeMult: number;
} {
  const effectiveDef = Math.max(1, input.playerDef * (input.playerGuarded ? 1.35 : 1.0));
  const power = Math.max(28, input.movePower);
  const baseDamage =
    (((2 * input.enemyLevel) / 5 + 2) * power * (Math.max(1, input.enemyAtk) / effectiveDef)) / 12;
  const stab = input.moveElement === input.enemyElement ? 1.15 : 1.0;
  const typeMult = getElementMultiplier(input.moveElement, input.playerElement);
  // Slightly tuned enemy scale so kid-friendly 3-5 turn wild battles feel exciting without burst KOs
  const pacingScale = input.isBoss ? 0.8 : 0.68;
  const damage = Math.max(
    1,
    Math.floor(baseDamage * stab * typeMult * pacingScale * (input.extraMult ?? 1.0))
  );
  return { damage, typeMult };
}

export function clampRollingWpm(wpm: number): number {
  return clamp(wpm, MIN_ROLLING_WPM, MAX_ROLLING_WPM);
}

export function computeEnemyAttackIntervalSec(
  enemySpd: number,
  rollingWpm: number,
  tempoScale = 1.0
): number {
  const safeSpd = Math.max(10, enemySpd);
  const safeTempo = clamp(tempoScale, 0.5, 2.0);
  const clampedWpm = clampRollingWpm(rollingWpm);
  return clamp(((6.5 / (safeSpd / 50)) * (25 / clampedWpm)) / safeTempo, 3.5, 14.0);
}

export function computeParryWindowSec(
  parryLen: number,
  rollingWpm: number,
  tempoScale = 1.0
): number {
  const safeLen = Math.max(1, parryLen);
  const safeTempo = clamp(tempoScale, 0.5, 2.0);
  const clampedWpm = clampRollingWpm(rollingWpm);
  const charsPerSec = (clampedWpm * 5) / 60;
  const baseWindow = (safeLen / charsPerSec) * 1.8 + 1.2;
  return clamp(baseWindow / safeTempo, 2.2, 7.0);
}

/**
 * Classic Pokémon-paced leveling curve so progression naturally spans all 6 Towns,
 * 6 Wilderness Routes, 6 Gyms, Rival duels, and Team Redact encounters (Lv. 5 -> Lv. 30).
 */
export function xpForNextLevel(level: number): number {
  const lv = clamp(Math.floor(level), 1, MAX_LEVEL);
  return Math.floor(65 + lv * lv * 10);
}

export function computeBattleXpReward(
  enemyLevel: number,
  isBoss: boolean,
  caught = false
): number {
  const base = 24 + Math.max(1, enemyLevel) * 10;
  const bossMult = isBoss ? 1.85 : 1.0;
  const catchMult = caught ? 1.15 : 1.0;
  return Math.round(base * bossMult * catchMult);
}

export interface AwardXpResult {
  xpGained: number;
  leveledUp: boolean;
  oldLevel: number;
  newLevel: number;
  evolvedFrom?: string;
  evolvedTo?: string;
}

export function awardBattleXp(
  monster: PartyMonster,
  def: MonsterDefinition,
  xp: number,
  resolveMonsterDef?: (monsterId: string) => MonsterDefinition | undefined,
  options?: { skipAutoEvolve?: boolean }
): AwardXpResult {
  const rawGain = Math.max(0, Math.floor(xp));
  const gain = monster.isTraded ? Math.round(rawGain * 1.2) : rawGain;
  const oldLevel = monster.level;
  let activeDef = def;
  let evolvedFrom: string | undefined;
  let evolvedTo: string | undefined;
  const allowEvolve = !options?.skipAutoEvolve;

  monster.xp += gain;

  while (monster.level < MAX_LEVEL && monster.xp >= xpForNextLevel(monster.level)) {
    monster.xp -= xpForNextLevel(monster.level);
    monster.level += 1;

    const prevMaxHp = monster.maxHp;
    const nextMaxHp = computeMaxHp(activeDef.baseStats.hp, monster.level);
    monster.maxHp = nextMaxHp;
    if (monster.currentHp > 0) {
      monster.currentHp = Math.min(nextMaxHp, monster.currentHp + Math.max(1, nextMaxHp - prevMaxHp));
    }

    if (allowEvolve && activeDef.evolution && monster.level >= activeDef.evolution.minLevel) {
      const targetId = activeDef.evolution.evolvesTo;
      if (!evolvedFrom) {
        evolvedFrom = activeDef.id;
      }
      evolvedTo = targetId;
      monster.monsterId = targetId;

      const evolvedDef = resolveMonsterDef?.(targetId);
      if (evolvedDef) {
        activeDef = evolvedDef;
        const evolvedMaxHp = computeMaxHp(evolvedDef.baseStats.hp, monster.level);
        const hpDelta = Math.max(0, evolvedMaxHp - monster.maxHp);
        monster.maxHp = evolvedMaxHp;
        if (monster.currentHp > 0) {
          monster.currentHp = Math.min(evolvedMaxHp, monster.currentHp + hpDelta);
        }
        monster.moves = evolvedDef.moves.slice(0, 4);
      }
    }
  }

  // Also check evolution in case a monster entered already at or above minLevel
  if (allowEvolve && !evolvedTo && activeDef.evolution && monster.level >= activeDef.evolution.minLevel) {
    evolvedFrom = activeDef.id;
    evolvedTo = activeDef.evolution.evolvesTo;
    monster.monsterId = evolvedTo;
    const evolvedDef = resolveMonsterDef?.(evolvedTo);
    if (evolvedDef) {
      const evolvedMaxHp = computeMaxHp(evolvedDef.baseStats.hp, monster.level);
      const hpDelta = Math.max(0, evolvedMaxHp - monster.maxHp);
      monster.maxHp = evolvedMaxHp;
      if (monster.currentHp > 0) {
        monster.currentHp = Math.min(evolvedMaxHp, monster.currentHp + hpDelta);
      }
      monster.moves = evolvedDef.moves.slice(0, 4);
    }
  }

  if (monster.level >= MAX_LEVEL) {
    monster.level = MAX_LEVEL;
    monster.xp = 0;
  }

  return {
    xpGained: gain,
    leveledUp: monster.level > oldLevel,
    oldLevel,
    newLevel: monster.level,
    evolvedFrom,
    evolvedTo,
  };
}

export interface EnemyCatchEligibilityInput {
  enemyCurrentHp: number;
  enemyIsBoss: boolean;
  hasTrainer: boolean;
  mode: BattleMode;
  encounterRank?: EncounterRank;
}

/**
 * Determines whether an enemy monster can be captured with a Glyph Orb.
 * Trainer, Rival, Gym Acolyte, Team Redact, and Scribe Master / Boss battles strictly forbid capturing.
 */
export function isEnemyCatchableInBattle(input: EnemyCatchEligibilityInput): boolean {
  if (input.enemyIsBoss || input.enemyCurrentHp <= 0) return false;
  if (input.hasTrainer) return false;
  if (input.mode === 'boss' || input.mode === 'trial') return false;
  if (input.encounterRank === 'trainer' || input.encounterRank === 'scribe_boss') return false;
  return true;
}

export interface CaptureChanceInput {
  catchMode: 'chance' | 'relaxed' | 'hard';
  enemyHpRatio: number; // 0..1
  enemyStaggered: boolean;
  wordsCompleted: number; // 0..3
  perfectWordsCompleted: number; // 0..wordsCompleted
  totalTypos: number;
  activeWordProgress?: number; // 0..1 partial chars typed on current word
  timedOut?: boolean;
  /** Bonus % granted by higher-tier Capture Orbs (e.g. +18 Great Orb, +35 Ultra Orb) */
  orbBonusPct?: number;
}

/**
 * Computes live & final Soul-Binding capture probability (0..100 integer %).
 * - 'relaxed' (No Timer): 100% upon finishing all 3 words.
 * - 'hard' (Timed + Perfect): 100% ONLY if 0 typos and all 3 words finished in time; 0% on any typo or timeout.
 * - 'chance' (Default): Base chance from low HP + Stagger, boosted strongly by completed words & perfects!
 *   0-typo finish in time = 100%; typos or timer expiry still keep a real % catch roll.
 */
export function computeCaptureChancePct(input: CaptureChanceInput): number {
  const hpRatio = clamp(input.enemyHpRatio, 0, 1);
  const completed = clamp(Math.floor(input.wordsCompleted), 0, 3);
  const perfects = clamp(Math.floor(input.perfectWordsCompleted), 0, completed);
  const imperfectCompleted = Math.max(0, completed - perfects);
  const typos = Math.max(0, Math.floor(input.totalTypos));
  const partial = clamp(input.activeWordProgress ?? 0, 0, 1);

  if (input.catchMode === 'relaxed') {
    return completed >= 3 ? 100 : Math.min(99, 25 + completed * 25 + Math.round(partial * 10));
  }

  if (input.catchMode === 'hard') {
    if (typos > 0 || input.timedOut) return 0;
    return completed >= 3 ? 100 : 100;
  }

  // Default 'chance' mode:
  // Perfect 0-typo 3/3 finish before timer expires is guaranteed 100%!
  if (completed >= 3 && typos === 0 && !input.timedOut) {
    return 100;
  }

  // Lower HP yields higher base chance (22% at 30% HP -> 36% at 1% HP), +12% if Staggered
  const lowHpBonus = Math.round((1 - hpRatio) * 20); // ~14 at 30% HP, ~20 at 1% HP
  const baseChance = 10 + lowHpBonus + (input.enemyStaggered ? 12 : 0);

  // Perfect words (+22% each) vs non-perfect completed words (+12% each) + partial word progress (+8% max)
  const wordBonus = perfects * 22 + imperfectCompleted * 12 + Math.round(partial * 8);

  // Gentle typo penalty (-3% per typo, capped at -18%) so mistakes reduce odds without auto-failing
  const typoPenalty = Math.min(18, typos * 3);

  // Timer expiry penalty (-8%) if player ran out of time before finishing all 3 words
  const timeoutPenalty = input.timedOut && completed < 3 ? 8 : 0;

  const orbBonus = Math.max(0, Math.round(input.orbBonusPct ?? 0));
  const raw = baseChance + wordBonus + orbBonus - typoPenalty - timeoutPenalty;
  // Cap non-perfect finished attempts at 94% (98% with upgraded orb) so Perfect 0-typo still uniquely reaches 100%!
  const maxCap = completed >= 3 ? (orbBonus > 0 ? 98 : 94) : orbBonus > 0 ? 94 : 88;
  return Math.round(clamp(raw, 15, maxCap));
}

export const PERFECT_CATCH_SHINY_CHANCE = 0.33;

/**
 * Perfect 0-typo Soul-Binding catches roll a 33% base chance (+ optional orb bonus) to awaken
 * a Shiny Pristine Bond. Non-perfect catches never roll a Shiny Pristine Bond.
 */
export function rollPerfectCatchShiny(
  isPerfectCatch: boolean,
  rng: () => number = Math.random,
  bonusChance = 0
): boolean {
  if (!isPerfectCatch) return false;
  return rng() < clamp(PERFECT_CATCH_SHINY_CHANCE + Math.max(0, bonusChance), 0, 0.95);
}

export interface BattleGradeInput {
  outcome: 'won' | 'caught' | 'lost' | 'fled';
  accuracyPct: number;
  avgWpm: number;
  baselineWpm: number;
  parriesLanded: number;
  staggersTriggered: number;
  synergiesCast: number;
  pristineBond?: boolean;
  totalTypos: number;
  /** True in Roguelite Expeditions (scores Staggers & Synergies); false in Story Campaign (scores pure Flow, WPM, Accuracy & Parries). Defaults to true. */
  aetherMode?: boolean;
}

/**
 * Computes an RPG battle grade ('S+' | 'S' | 'A' | 'B' | 'C') for the animated post-battle breakdown.
 */
export function computeBattleGrade(input: BattleGradeInput): 'S+' | 'S' | 'A' | 'B' | 'C' {
  if (input.outcome === 'lost' || input.outcome === 'fled') return 'C';

  const wpmRatio = input.avgWpm / Math.max(12, input.baselineWpm || 20);
  let score = 0;

  if (input.aetherMode === false) {
    // Streamlined Story Campaign formula: S+ achievable through clean typing, WPM rhythm, and Parries
    score += clamp(input.accuracyPct, 0, 100) * 0.6;
    score += clamp(wpmRatio, 0.5, 1.35) * 21.5;
    score += Math.min(10, input.parriesLanded * 4);
    if (input.pristineBond) score += 10;
    if (input.totalTypos === 0) score += 8;
  } else {
    // Roguelite Expedition formula: rewards Accuracy, WPM, Parries, Poise Staggers & Dual Synergies
    score += clamp(input.accuracyPct, 0, 100) * 0.55;
    score += clamp(wpmRatio, 0.5, 1.35) * 18.5;
    score += Math.min(10, input.parriesLanded * 4);
    score += Math.min(8, input.staggersTriggered * 4);
    score += Math.min(6, input.synergiesCast * 3);
    if (input.pristineBond) score += 10;
    if (input.totalTypos === 0) score += 6;
  }

  if (score >= 92 && input.accuracyPct >= 97) return 'S+';
  if (score >= 78 && input.accuracyPct >= 90) return 'S';
  if (score >= 66) return 'A';
  if (score >= 52) return 'B';
  return 'C';
}
