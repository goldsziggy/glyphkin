/**
 * Glyphkin Monster Ability & Signature Skill Engine (Article 3: Model the domain)
 *
 * Pure, testable combat evaluator for all 560 species' unique Innate Passive Abilities
 * and Digimon/Pokémon-style Signature Skills, plus clean move-effect formatting helpers
 * shared across the in-battle `?` Move Inspector, Monster Inspector, Loadout, and Lexidex.
 */

import type {
  AbilityTriggerKind,
  MonsterAbilityDef,
  MonsterDefinition,
  MonsterSignatureSkillDef,
  MoveDefinition,
  StatusEffect,
} from '../types';

export const ABILITY_TRIGGER_LABELS: Record<AbilityTriggerKind, string> = {
  on_entry: 'Battle Entry',
  on_clean_cast: '0-Typo Cast',
  on_fast_cast: 'Fast Typing',
  on_parry: 'Perfect Parry',
  on_low_hp: 'Crisis (≤40% HP)',
  on_super_hit: 'Super Effective',
  on_status_hit: 'Status Resonance',
  on_finisher: 'Skill / Finisher',
};

export function formatAbilityTriggerLabel(trigger: AbilityTriggerKind): string {
  return ABILITY_TRIGGER_LABELS[trigger] ?? trigger;
}

export function getMoveDisplayName(move: Pick<MoveDefinition, 'name' | 'word' | 'element'>): string {
  if (move.name && move.name.trim().length > 0) return move.name;
  const w = move.word || 'Strike';
  return `${w[0].toUpperCase()}${w.slice(1)}`;
}

const FLAG_EXPLANATIONS: Record<string, string> = {
  starter: 'Reliable early home-row technique',
  burn_chance_15: '15% chance to inflict Burn (-5% HP/tick)',
  burn_chance_25: '25% chance to inflict Burn (-5% HP/tick)',
  guaranteed_status: 'Guaranteed to apply its status effect',
  clean_crit_5: '+5% bonus damage on a 0-typo cast',
  fast_bonus_15: '+15% damage when typed in under 1.2s',
  brief_blind: 'Briefly flashes and disrupts the enemy',
  neutral_vs_tide: 'Deals neutral (1.0×) damage even vs. Tide',
  breaks_terra_armor: 'Shatters enemy Terra Armor',
  breaks_shift_shield: 'Pierces Shift-armored defenses',
  breaks_shield: 'Shatters enemy barriers & shields',
  pierce_def_20: 'Ignores 20% of enemy Defense',
  self_atk_up_25: 'Raises your Atk +25% for next 2 attacks',
  self_def_up_10: 'Boosts your Def +10%',
  self_spd_up_20: 'Boosts your Speed +20% for 2 turns',
  delay_enemy_1000: 'Pushes enemy attack bar back 1.0s',
  pushback_1500: 'Pushes enemy attack bar back 1.5s',
  pushback_2000: 'Pushes enemy attack bar back 2.0s',
  pushback_2500: 'Pushes enemy attack bar back 2.5s',
  pushback_3000: 'Rewinds enemy attack bar by 3.0s',
  freeze_2000: 'Freezes enemy charge bar solid for 2.0s',
  stun_500: '0.5s micro-stun interrupt',
  stun_2000: 'Stuns enemy for 2.0s',
  clean_heal_15: 'Restores 15% Max HP on a 0-typo cast',
  heal_20: 'Restores 20% Max HP',
  heal_30: 'Restores 30% Max HP',
  heal_on_hit_25: 'Restores 25% Max HP on impact',
  clean_cleanse_1: 'Cleanses 1 debuff on a 0-typo cast',
  cleanse_all: 'Cleanses all negative statuses from self',
  absorb_20: 'Absorbs 20% of next incoming strike',
  shield_10: 'Grants a 10% Max HP Shield',
  def_shield_35: 'Applies Guard (+35% Def for next 2 hits)',
  reflect_25: 'Reflects 25% of the next incoming hit back',
  halve_next_hit: 'Halves damage of the next incoming strike',
  lifesteal_25: 'Drains 25% of damage dealt as HP',
  clean_evade_next: 'Evades the next enemy hit on 0 typos',
  clean_bonus_flow: '+10% bonus Flow on a 0-typo cast',
  flow_surge_40: 'Surges Flow Meter by +40%',
  clean_streak_bonus_12: '+12% damage on a 2+ clean word streak',
  streak_3_bonus_125: '+25% damage on a 3+ clean word streak',
  clean_bonus_20: '+20% damage on a 0-typo cast',
  clean_bonus_150: '+50% damage on a 0-typo cast',
  clean_guaranteed_crit: 'Guaranteed critical surge (1.35×) on 0 typos',
  crit_15: '+25% critical surge on 2+ clean streak',
  next_atk_140: 'Empowers your next typed attack to 1.4× damage',
  next_max_speed_mult: 'Next word automatically gets max 1.25× Speed bonus',
  enemy_spd_down_10: 'Lowers enemy Speed by 10%',
  enemy_spd_down_15: 'Lowers enemy Speed by 15%',
  enemy_def_down_10: 'Lowers enemy Defense by 10%',
  enemy_atk_down_15: 'Lowers enemy Attack by 15%',
  ignore_def_buffs: 'Ignores enemy Defense buffs',
  ignore_mist: 'Bypasses Mist & evasion penalties',
  reset_enemy_buffs: 'Clears all enemy stat buffs',
  silence_buffs: 'Silences enemy stat buffs',
  status_bonus_130: '1.3× bonus damage if target has any status',
  lexidex_scale_15: 'Scales up to +15% stronger with your Lexidex count',
  shake_enemy_bar: 'Shakes & slows the enemy charge bar',
  slow_bar_10: 'Slows enemy attack charge by 10%',
  root_enemy: 'Roots enemy, preventing Speed buffs',
  capitalized: 'Requires Shift capitalization — breaks Shift-shields',
  signature: 'High-impact Signature Finisher (unlocked at 100% Flow)',
};

export function explainMoveFlags(move: Pick<MoveDefinition, 'flags' | 'status' | 'flowGain'>): string[] {
  const out: string[] = [];
  for (const flag of move.flags ?? []) {
    const label = FLAG_EXPLANATIONS[flag];
    if (label && !out.includes(label)) {
      out.push(label);
    }
  }
  if (move.status && move.status !== 'None' && out.length === 0) {
    out.push(`Status: ${move.status}`);
  }
  return out;
}

export function isSignatureMoveForMonster(
  monsterDef: MonsterDefinition | undefined,
  move: Pick<MoveDefinition, 'id'>
): boolean {
  return Boolean(monsterDef?.signatureSkill && monsterDef.signatureSkill.moveId === move.id);
}

export interface AbilityEvalInput {
  move?: Pick<MoveDefinition, 'id' | 'element' | 'slot' | 'power'>;
  typos?: number;
  wordWpm?: number;
  rollingWpm?: number;
  hpRatio?: number;
  isSuperEffective?: boolean;
  isFlowCrit?: boolean;
  targetHasStatus?: boolean;
  rng?: () => number;
}

export interface AbilityActivationResult {
  triggered: boolean;
  ability: MonsterAbilityDef | null;
  damageMult: number;
  flowBonus: number;
  healRatio: number;
  shieldRatio: number;
  bonusDamage: number;
  enemyDelayMs: number;
  statusApply: Exclude<StatusEffect, 'None'> | null;
  poiseBonus: number;
  atkBuffTurns: number;
  calloutText: string;
}

const EMPTY_ABILITY_RESULT: AbilityActivationResult = {
  triggered: false,
  ability: null,
  damageMult: 1.0,
  flowBonus: 0,
  healRatio: 0,
  shieldRatio: 0,
  bonusDamage: 0,
  enemyDelayMs: 0,
  statusApply: null,
  poiseBonus: 0,
  atkBuffTurns: 0,
  calloutText: '',
};

/**
 * Evaluates a monster's unique innate ability for the given combat event.
 */
export function evaluateMonsterAbility(
  monsterDef: MonsterDefinition | undefined,
  trigger: AbilityTriggerKind,
  input: AbilityEvalInput = {}
): AbilityActivationResult {
  const ab = monsterDef?.ability;
  if (!ab || ab.trigger !== trigger) {
    return EMPTY_ABILITY_RESULT;
  }

  let matches = false;
  switch (trigger) {
    case 'on_entry':
    case 'on_parry':
      matches = true;
      break;
    case 'on_clean_cast':
      matches = (input.typos ?? 1) === 0 && (!input.move || input.move.element === monsterDef.element || input.move.element === 'Universal');
      break;
    case 'on_fast_cast':
      matches = (input.wordWpm ?? 0) >= Math.max(12, input.rollingWpm ?? 25);
      break;
    case 'on_low_hp':
      matches = (input.hpRatio ?? 1) <= 0.40 && (input.hpRatio ?? 0) > 0;
      break;
    case 'on_super_hit':
      matches = Boolean(input.isSuperEffective);
      break;
    case 'on_status_hit':
      matches = Boolean(input.targetHasStatus) || Boolean(ab.effect.statusChance);
      break;
    case 'on_finisher':
      matches =
        Boolean(input.isFlowCrit) ||
        input.move?.slot === 'Skill' ||
        input.move?.slot === 'Finisher';
      break;
  }

  if (!matches) return EMPTY_ABILITY_RESULT;

  const eff = ab.effect ?? {};
  let statusApply: Exclude<StatusEffect, 'None'> | null = null;
  if (eff.statusType && eff.statusChance) {
    const roll = (input.rng ?? Math.random)();
    if (roll < eff.statusChance) {
      statusApply = eff.statusType;
    }
  }

  // For on_status_hit, only boost damage if target actually has a status (even when statusChance rolls)
  const damageMult =
    trigger === 'on_status_hit' && !input.targetHasStatus
      ? 1.0
      : Math.max(1.0, eff.damageMult ?? 1.0);

  // If on_status_hit neither hit a statused foe nor rolled status proc, don't flash banner
  if (
    trigger === 'on_status_hit' &&
    !input.targetHasStatus &&
    !statusApply &&
    !eff.flowBonus &&
    !eff.healRatio
  ) {
    return EMPTY_ABILITY_RESULT;
  }

  return {
    triggered: true,
    ability: ab,
    damageMult,
    flowBonus: eff.flowBonus ?? 0,
    healRatio: eff.healRatio ?? 0,
    shieldRatio: eff.shieldRatio ?? 0,
    bonusDamage: eff.bonusDamage ?? 0,
    enemyDelayMs: eff.enemyDelayMs ?? 0,
    statusApply,
    poiseBonus: eff.poiseBonus ?? 0,
    atkBuffTurns: eff.atkBuffTurns ?? 0,
    calloutText: `✦ ABILITY: ${ab.name.toUpperCase()}`,
  };
}

export interface SignatureSkillEvalResult {
  triggered: boolean;
  skill: MonsterSignatureSkillDef | null;
  bonusPower: number;
  bonusDamage: number;
  flowBonus: number;
  shieldRatio: number;
  healAmount: number;
  enemyDelayMs: number;
  statusApply: Exclude<StatusEffect, 'None'> | null;
  poiseBonus: number;
}

/**
 * Evaluates the mechanical bonus when a monster casts its unique Signature Skill move!
 */
export function evaluateSignatureSkillBonus(
  monsterDef: MonsterDefinition | undefined,
  move: Pick<MoveDefinition, 'id' | 'power'>,
  damageDealt: number
): SignatureSkillEvalResult {
  const skill = monsterDef?.signatureSkill;
  if (!skill || skill.moveId !== move.id) {
    return {
      triggered: false,
      skill: null,
      bonusPower: 0,
      bonusDamage: 0,
      flowBonus: 0,
      shieldRatio: 0,
      healAmount: 0,
      enemyDelayMs: 0,
      statusApply: null,
      poiseBonus: 0,
    };
  }

  let bonusDamage = 0;
  let flowBonus = 0;
  let shieldRatio = 0;
  let healAmount = 0;
  let enemyDelayMs = 0;
  let statusApply: Exclude<StatusEffect, 'None'> | null = null;
  let poiseBonus = 0;

  switch (skill.bonusEffect) {
    case 'burn_burst':
      bonusDamage = Math.max(4, Math.round(damageDealt * 0.14));
      statusApply = 'Burn';
      break;
    case 'soak_surge':
      enemyDelayMs = 1000;
      statusApply = 'Soak';
      break;
    case 'volt_chain':
      bonusDamage = Math.max(4, Math.round(damageDealt * 0.12));
      flowBonus = 12;
      break;
    case 'terra_aegis':
      shieldRatio = 0.12;
      poiseBonus = 1;
      break;
    case 'gloom_drain':
      healAmount = Math.max(3, Math.round(damageDealt * 0.18));
      statusApply = 'Mist';
      break;
    case 'flow_overdrive':
      flowBonus = 18;
      break;
    case 'pierce_crit':
      bonusDamage = Math.max(5, Math.round(damageDealt * 0.16));
      poiseBonus = 1;
      break;
    case 'time_freeze':
      enemyDelayMs = 1400;
      break;
    case 'prism_nova':
      bonusDamage = Math.max(4, Math.round(damageDealt * 0.10));
      flowBonus = 10;
      break;
  }

  return {
    triggered: true,
    skill,
    bonusPower: skill.bonusPower,
    bonusDamage,
    flowBonus,
    shieldRatio,
    healAmount,
    enemyDelayMs,
    statusApply,
    poiseBonus,
  };
}
