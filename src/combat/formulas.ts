import type {
  BaseStats,
  ComputedStats,
  ElementType,
  MonsterDefinition,
  MoveDefinition,
  MoveElement,
  PartyMonster,
} from '../types';

export const MAX_LEVEL = 30;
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

export function computeSpeedMultiplier(wordWpm: number, playerAvgWpm: number): number {
  const avg = Math.max(MIN_ROLLING_WPM, playerAvgWpm);
  const ratio = Math.max(0, wordWpm) / avg;
  return clamp(0.85 + 0.3 * ratio, 0.85, 1.25);
}

export function computeCleanMultiplier(typos: number): number {
  if (typos <= 0) return 1.15;
  if (typos === 1) return 1.0;
  return 0.85;
}

export function computeWordWpm(charCount: number, elapsedMs: number): number {
  const safeChars = Math.max(1, charCount);
  const safeMs = Math.max(250, elapsedMs);
  const rawWpm = (safeChars / 5) / (safeMs / 60000);
  return clamp(Number(rawWpm.toFixed(1)), MIN_ROLLING_WPM, 150);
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
  const speedMult = input.forceMaxSpeedMult
    ? 1.25
    : computeSpeedMultiplier(input.wordWpm, input.playerAvgWpm);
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

export function xpForNextLevel(level: number): number {
  const lv = clamp(Math.floor(level), 1, MAX_LEVEL);
  return Math.floor(40 + lv * lv * 5);
}

export function computeBattleXpReward(
  enemyLevel: number,
  isBoss: boolean,
  caught = false
): number {
  const base = 36 + Math.max(1, enemyLevel) * 14;
  const bossMult = isBoss ? 2.25 : 1.0;
  const catchMult = caught ? 1.2 : 1.0;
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
  resolveMonsterDef?: (monsterId: string) => MonsterDefinition | undefined
): AwardXpResult {
  const gain = Math.max(0, Math.floor(xp));
  const oldLevel = monster.level;
  let activeDef = def;
  let evolvedFrom: string | undefined;
  let evolvedTo: string | undefined;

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

    if (activeDef.evolution && monster.level >= activeDef.evolution.minLevel) {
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
  if (!evolvedTo && activeDef.evolution && monster.level >= activeDef.evolution.minLevel) {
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
