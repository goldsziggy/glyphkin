import type {
  AetherElement,
  ElementType,
  KeycapRelicDef,
  MonsterDefinition,
  MoveDefinition,
  MoveSlot,
  MoveStickerDef,
  PartyMonster,
  PassiveTraitDef,
  ScribeClassDef,
  ScribeClassId,
  StatusEffect,
  TraitTriggerHook,
} from '../types';
import { contentRegistry } from '../data/registry';
import { clamp } from './formulas';

export interface TraitResolvers {
  getTrait?: (id: string) => PassiveTraitDef | undefined;
  getRelic?: (id: string) => KeycapRelicDef | undefined;
  getSticker?: (id: string) => MoveStickerDef | undefined;
  getScribeClass?: (id: ScribeClassId) => ScribeClassDef | undefined;
  getMonster?: (id: string) => MonsterDefinition | undefined;
}

export interface SquadTraitEntry {
  partyIndex: number;
  monsterId: string;
  element: ElementType;
  trait: PassiveTraitDef;
}

export interface TraitEvalContext {
  squad: PartyMonster[];
  leadIndex?: number;
  relicIds?: string[];
  scribeClassId?: ScribeClassId | null;
  leadHasShield?: boolean;
  resolvers?: TraitResolvers;
}

export interface TriggerPayload {
  // Word / attack metadata
  word?: string;
  move?: Pick<MoveDefinition, 'id' | 'element' | 'slot' | 'power' | 'flags' | 'status'>;
  typos?: number;
  wordWpm?: number;
  rollingWpm?: number;
  isSuperEffective?: boolean;
  isFlowCrit?: boolean;
  isSynergy?: boolean;
  cleanWordStreak?: number;
  cleanWordsInBattle?: number;
  wordsTypedInBattle?: number;
  targetStatuses?: Array<Exclude<StatusEffect, 'None'>>;
  // Aether gain metadata
  aetherElement?: AetherElement;
  aetherGainedAmount?: number;
  aetherGainedTotalBefore?: number;
  aetherGainedTotalAfter?: number;
  // Status apply metadata
  appliedStatus?: Exclude<StatusEffect, 'None'>;
  // Damage taken metadata
  incomingDamage?: number;
  wouldBeLethal?: boolean;
  rebirthUsed?: boolean;
  // Lead swap metadata
  wordsSinceLastSwap?: number;
}

export interface PassiveModifierSummary {
  staggerDamageMult: number;
  dropBonusRatio: number;
  inkDropsMult: number;
  worthinessXpMult: number;
  catchThresholdBonus: number;
  speedMultMin: number;
  speedMultMax: number;
  synergyCostReduction: number;
  parryWindowBonusSec: number;
  forgiveFirstTypoPerBattle: number;
  postBattleHealRatio: number;
  shieldedDamageMult: number;
  shieldedPoiseBonus: number;
  extraRerolls: number;
  activeTraitIds: string[];
  activeRelicIds: string[];
}

export interface TriggerEffectAggregate {
  aetherGains: Partial<Record<AetherElement, number>>;
  flowBonus: number;
  flowCritRefund: number;
  setFlowFull: boolean;
  damageMult: number;
  nextWordMult: number;
  bonusDamage: number;
  aoeDamage: number;
  arcDamage: number;
  arcElement: ElementType;
  pulseDamage: number;
  pulsePoise: number;
  bonusPoise: number;
  aoePoise: number;
  startPoiseCrack: number;
  parryPoiseCrack: number;
  healLeadRatio: number;
  healLowestRatio: number;
  healSquadRatio: number;
  healCastersRatio: number;
  drainRatio: number;
  cleanseBlotRatio: number;
  cleanseSquadBlotRatio: number;
  cleanseStatuses: boolean;
  shieldLeadRatio: number;
  shieldSquadRatio: number;
  applyAllStatus: Exclude<StatusEffect, 'None'> | null;
  parryApplyStatus: Exclude<StatusEffect, 'None'> | null;
  extendBurnTicks: number;
  pushBackSec: number;
  delayAllSec: number;
  extendStaggerSec: number;
  staggerBurnBurstRatio: number;
  echoRatio: number;
  counterPower: number;
  inkBlotResistRatio: number;
  damageReductionRatio: number;
  preventLethalOnce: boolean;
  reviveHpRatio: number;
  triggeredSources: string[];
}

export interface StickerEvaluation {
  sticker: MoveStickerDef | null;
  bonusPower: number;
  bonusPoise: number;
  bonusAether: number;
  statusApply: Exclude<StatusEffect, 'None'> | null;
  damageMult: number;
  flowBonus: number;
}

const HOME_ROW_REGEX = /^[asdfghjkl;]+$/i;
const SHIFT_OR_SYMBOL_REGEX = /[A-Z0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/;

export function isHomeRowWord(word?: string): boolean {
  if (!word || word.length === 0) return false;
  return HOME_ROW_REGEX.test(word);
}

export function isShiftOrSymbolWord(word?: string): boolean {
  if (!word || word.length === 0) return false;
  return SHIFT_OR_SYMBOL_REGEX.test(word);
}

export function createEmptyTriggerAggregate(): TriggerEffectAggregate {
  return {
    aetherGains: {},
    flowBonus: 0,
    flowCritRefund: 0,
    setFlowFull: false,
    damageMult: 1.0,
    nextWordMult: 1.0,
    bonusDamage: 0,
    aoeDamage: 0,
    arcDamage: 0,
    arcElement: 'Volt',
    pulseDamage: 0,
    pulsePoise: 0,
    bonusPoise: 0,
    aoePoise: 0,
    startPoiseCrack: 0,
    parryPoiseCrack: 0,
    healLeadRatio: 0,
    healLowestRatio: 0,
    healSquadRatio: 0,
    healCastersRatio: 0,
    drainRatio: 0,
    cleanseBlotRatio: 0,
    cleanseSquadBlotRatio: 0,
    cleanseStatuses: false,
    shieldLeadRatio: 0,
    shieldSquadRatio: 0,
    applyAllStatus: null,
    parryApplyStatus: null,
    extendBurnTicks: 0,
    pushBackSec: 0,
    delayAllSec: 0,
    extendStaggerSec: 0,
    staggerBurnBurstRatio: 0,
    echoRatio: 0,
    counterPower: 0,
    inkBlotResistRatio: 0,
    damageReductionRatio: 0,
    preventLethalOnce: false,
    reviveHpRatio: 0,
    triggeredSources: [],
  };
}

function addGain(
  gains: Partial<Record<AetherElement, number>>,
  element: AetherElement,
  amount: number
): void {
  const safe = Math.floor(amount);
  if (safe <= 0) return;
  gains[element] = (gains[element] ?? 0) + safe;
}

function asNumber(val: number | string | boolean | undefined, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function asString(val: number | string | boolean | undefined): string | undefined {
  return typeof val === 'string' ? val : undefined;
}

function asAetherElement(val: number | string | boolean | undefined): AetherElement | null {
  if (
    val === 'Ember' ||
    val === 'Tide' ||
    val === 'Volt' ||
    val === 'Terra' ||
    val === 'Gloom' ||
    val === 'Wild'
  ) {
    return val;
  }
  return null;
}

function asStatusEffect(
  val: number | string | boolean | undefined
): Exclude<StatusEffect, 'None'> | null {
  if (val === 'Burn' || val === 'Soak' || val === 'Jolt' || val === 'Guard' || val === 'Mist') {
    return val;
  }
  return null;
}

/**
 * Collects all passive traits across the squad (up to 3 living members by default).
 * Includes each member's explicit `traitIds` and their species `pristineTrait` when `pristineBond` is active.
 */
export function collectSquadTraits(
  squad: PartyMonster[],
  livingOnly = true,
  resolvers?: TraitResolvers
): SquadTraitEntry[] {
  const getTrait = resolvers?.getTrait ?? ((id: string) => contentRegistry.getTrait(id));
  const getMonster = resolvers?.getMonster ?? ((id: string) => contentRegistry.getMonster(id));
  const entries: SquadTraitEntry[] = [];

  const limit = Math.min(3, squad.length);
  for (let i = 0; i < limit; i++) {
    const member = squad[i];
    if (!member) continue;
    if (livingOnly && member.currentHp <= 0) continue;

    const monDef = getMonster(member.monsterId);
    const element: ElementType = monDef?.element ?? 'Ember';

    const seenForMember = new Set<string>();
    const ids: string[] = [...(member.traitIds ?? [])];
    if (member.pristineBond && monDef?.pristineTrait) {
      ids.push(monDef.pristineTrait);
    }

    for (const id of ids) {
      if (!id || seenForMember.has(id)) continue;
      seenForMember.add(id);
      const trait = getTrait(id);
      if (trait) {
        entries.push({
          partyIndex: i,
          monsterId: member.monsterId,
          element,
          trait,
        });
      }
    }
  }

  return entries;
}

export function collectRelics(
  relicIds: string[] = [],
  resolvers?: TraitResolvers
): KeycapRelicDef[] {
  const getRelic = resolvers?.getRelic ?? ((id: string) => contentRegistry.getRelic(id));
  const seen = new Set<string>();
  const out: KeycapRelicDef[] = [];
  for (const id of relicIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const rel = getRelic(id);
    if (rel) out.push(rel);
  }
  return out;
}

/**
 * Evaluates a single move's equipped Move Sticker (`stickers` in relics.json).
 */
export function evaluateMoveSticker(
  stickerId?: string,
  typos = 0,
  resolvers?: TraitResolvers
): StickerEvaluation {
  if (!stickerId) {
    return {
      sticker: null,
      bonusPower: 0,
      bonusPoise: 0,
      bonusAether: 0,
      statusApply: null,
      damageMult: 1.0,
      flowBonus: 0,
    };
  }
  const getSticker = resolvers?.getSticker ?? ((id: string) => contentRegistry.getSticker(id));
  const sticker = getSticker(stickerId) ?? null;
  if (!sticker) {
    return {
      sticker: null,
      bonusPower: 0,
      bonusPoise: 0,
      bonusAether: 0,
      statusApply: null,
      damageMult: 1.0,
      flowBonus: 0,
    };
  }

  const isClean = typos <= 0;
  return {
    sticker,
    bonusPower: sticker.bonusPower ?? 0,
    bonusPoise: sticker.bonusPoise ?? 0,
    bonusAether: isClean ? sticker.bonusAether ?? 0 : 0,
    statusApply:
      sticker.statusApply && (sticker.statusApply === 'Guard' || isClean)
        ? sticker.statusApply
        : null,
    damageMult: isClean && sticker.cleanDamageMult ? sticker.cleanDamageMult : 1.0,
    flowBonus: sticker.flowBonus ?? 0,
  };
}

/**
 * Evaluates all continuous / passive modifiers from living squad traits, relics, and Scribe Class.
 */
export function evaluatePassiveModifiers(ctx: TraitEvalContext): PassiveModifierSummary {
  const traits = collectSquadTraits(ctx.squad, true, ctx.resolvers);
  const relics = collectRelics(ctx.relicIds, ctx.resolvers);

  const summary: PassiveModifierSummary = {
    staggerDamageMult: 1.5,
    dropBonusRatio: 0,
    inkDropsMult: 1.0,
    worthinessXpMult: 1.0,
    catchThresholdBonus: 0,
    speedMultMin: 0.85,
    speedMultMax: 1.25,
    synergyCostReduction: 0,
    parryWindowBonusSec: 0,
    forgiveFirstTypoPerBattle: 0,
    postBattleHealRatio: 0,
    shieldedDamageMult: 1.0,
    shieldedPoiseBonus: 0,
    extraRerolls: 0,
    activeTraitIds: traits.map((t) => t.trait.id),
    activeRelicIds: relics.map((r) => r.id),
  };

  for (const entry of traits) {
    const eff = entry.trait.effect;
    if (entry.trait.trigger === 'passive') {
      const stagMult = asNumber(eff.staggerDamageMult, 0);
      if (stagMult > summary.staggerDamageMult) {
        summary.staggerDamageMult = stagMult;
      }
      summary.dropBonusRatio += asNumber(eff.dropBonusRatio, 0);

      if (ctx.leadHasShield) {
        const shMult = asNumber(eff.shieldedDamageMult, 1.0);
        if (shMult > 1.0) summary.shieldedDamageMult *= shMult;
        summary.shieldedPoiseBonus += asNumber(eff.shieldedPoiseBonus, 0);
      }
    }
  }

  for (const rel of relics) {
    const eff = rel.effect;
    summary.extraRerolls += asNumber(eff.extraRerolls, 0);
    const worthMult = asNumber(eff.worthinessXpMult, 1.0);
    if (worthMult > 1.0) summary.worthinessXpMult *= worthMult;

    summary.catchThresholdBonus += asNumber(eff.catchThresholdBonus, 0);

    const dropMult = asNumber(eff.inkDropsMult, 1.0);
    if (dropMult > 1.0) summary.inkDropsMult *= dropMult;

    const minSpd = asNumber(eff.speedMultMin, 0);
    if (minSpd > summary.speedMultMin) summary.speedMultMin = minSpd;
    const maxSpd = asNumber(eff.speedMultMax, 0);
    if (maxSpd > summary.speedMultMax) summary.speedMultMax = maxSpd;

    summary.synergyCostReduction += asNumber(eff.synergyCostReduction, 0);
    summary.parryWindowBonusSec += asNumber(eff.parryWindowBonusSec, 0);
    summary.forgiveFirstTypoPerBattle += asNumber(eff.forgiveFirstTypoPerBattle, 0);
    summary.postBattleHealRatio += asNumber(eff.postBattleHealRatio, 0);
  }

  return summary;
}

/**
 * Pure real-time trigger evaluator across ALL 3 living squad members' traits,
 * active Keycap Relics, and the active Scribe Class passive.
 */
export function evaluateTrigger(
  trigger: TraitTriggerHook,
  ctx: TraitEvalContext,
  payload: TriggerPayload = {}
): TriggerEffectAggregate {
  const agg = createEmptyTriggerAggregate();
  const traits = collectSquadTraits(ctx.squad, true, ctx.resolvers);
  const relics = collectRelics(ctx.relicIds, ctx.resolvers);
  const getScribeClass =
    ctx.resolvers?.getScribeClass ?? ((id: ScribeClassId) => contentRegistry.getScribeClass(id));
  const getMonster =
    ctx.resolvers?.getMonster ?? ((id: string) => contentRegistry.getMonster(id));
  const scribeClass = ctx.scribeClassId ? getScribeClass(ctx.scribeClassId) : undefined;

  const move = payload.move;
  const word = payload.word ?? '';
  const typos = payload.typos ?? 0;
  const isClean = typos <= 0;
  const wordWpm = payload.wordWpm ?? 0;
  const rollingWpm = payload.rollingWpm ?? 25;
  const aboveWpm = wordWpm > rollingWpm;
  const targetStatuses = payload.targetStatuses ?? [];
  const cleanStreak = payload.cleanWordStreak ?? 0;
  const cleanCount = payload.cleanWordsInBattle ?? cleanStreak;
  const wordsCount = payload.wordsTypedInBattle ?? 0;

  // 1. Evaluate all matching living squad traits
  for (const entry of traits) {
    const tr = entry.trait;
    if (tr.trigger !== trigger) continue;
    const eff = tr.effect;

    switch (trigger) {
      case 'on_battle_start': {
        let fired = false;
        const startEl = asAetherElement(eff.startAetherElement);
        const startAmt = asNumber(eff.startAetherAmount, 0);
        if (startEl && startAmt > 0) {
          addGain(agg.aetherGains, startEl, startAmt);
          fired = true;
        }
        const startWild = asNumber(eff.startWildAmount, 0);
        if (startWild > 0) {
          addGain(agg.aetherGains, 'Wild', startWild);
          fired = true;
        }
        const startPoise = asNumber(eff.startPoiseCrack, 0);
        if (startPoise > 0) {
          agg.startPoiseCrack += startPoise;
          fired = true;
        }
        const startShield = asNumber(eff.startShieldRatio, 0);
        if (startShield > 0) {
          agg.shieldSquadRatio += startShield;
          fired = true;
        }
        const startApplyAll = asStatusEffect(eff.startApplyAll);
        if (startApplyAll) {
          agg.applyAllStatus = startApplyAll;
          fired = true;
        }
        const squadElAmt = asNumber(eff.startSquadElementsAether, 0);
        if (squadElAmt > 0) {
          const limit = Math.min(3, ctx.squad.length);
          for (let i = 0; i < limit; i++) {
            const m = ctx.squad[i];
            if (!m || m.currentHp <= 0) continue;
            const mDef = getMonster(m.monsterId);
            if (mDef) {
              addGain(agg.aetherGains, mDef.element, squadElAmt);
            }
          }
          fired = true;
        }
        const startHeal = asNumber(eff.startHealSquadRatio, 0);
        if (startHeal > 0) {
          agg.healSquadRatio += startHeal;
          fired = true;
        }
        const startCleanse = asNumber(eff.startCleanseBlotRatio, 0);
        if (startCleanse > 0) {
          agg.cleanseSquadBlotRatio += startCleanse;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_word_complete': {
        let fired = false;

        // tr_ign_06 Phoenix Ink
        const vsStatus = asStatusEffect(eff.vsStatus);
        if (vsStatus && targetStatuses.includes(vsStatus)) {
          const mult = asNumber(eff.damageMult, 1.0);
          if (mult > 1.0) agg.damageMult *= mult;
          if (payload.isFlowCrit) {
            const critEl = asAetherElement(eff.critAetherElement);
            const critAmt = asNumber(eff.critAetherAmount, 0);
            if (critEl && critAmt > 0) addGain(agg.aetherGains, critEl, critAmt);
          }
          fired = true;
        }

        // tr_del_05 Monsoon Rhythm
        const minLen = asNumber(eff.minWordLength, 0);
        if (minLen > 0 && word.length >= minLen) {
          const el = asAetherElement(eff.aetherElement);
          const amt = asNumber(eff.aetherAmount, 0);
          if (el && amt > 0) addGain(agg.aetherGains, el, amt);
          agg.flowBonus += asNumber(eff.flowBonus, 0);
          fired = true;
        }

        // tr_tmp_01 Static Chain
        const arcDmg = asNumber(eff.aboveWpmArcDamage, 0);
        if (arcDmg > 0 && aboveWpm) {
          agg.arcDamage += arcDmg;
          const arcEl = asString(eff.arcElement);
          if (
            arcEl === 'Ember' ||
            arcEl === 'Tide' ||
            arcEl === 'Volt' ||
            arcEl === 'Terra' ||
            arcEl === 'Gloom'
          ) {
            agg.arcElement = arcEl;
          }
          fired = true;
        }

        // tr_twi_01 Dusk Echo
        const elemMatch = asString(eff.elementMatch);
        const vsAnyMult = asNumber(eff.vsAnyStatusMult, 1.0);
        if (
          elemMatch &&
          vsAnyMult > 1.0 &&
          move?.element === elemMatch &&
          targetStatuses.length > 0
        ) {
          agg.damageMult *= vsAnyMult;
          fired = true;
        }

        // tr_psb_04 Weakpoint Scribe
        if (payload.isSuperEffective) {
          const sePoise = asNumber(eff.superEffectivePoiseBonus, 0);
          const seMult = asNumber(eff.superEffectiveDamageMult, 1.0);
          if (sePoise > 0) {
            agg.bonusPoise += sePoise;
            fired = true;
          }
          if (seMult > 1.0) {
            agg.damageMult *= seMult;
            fired = true;
          }
        }

        // tr_flw_04 Flow Conduit
        const refund = asNumber(eff.flowCritRefund, 0);
        if (refund > 0 && payload.isFlowCrit) {
          agg.flowCritRefund += refund;
          const el = asAetherElement(eff.aetherElement);
          const amt = asNumber(eff.aetherAmount, 0);
          if (el && amt > 0) addGain(agg.aetherGains, el, amt);
          fired = true;
        }

        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_clean_word': {
        if (!isClean) break;
        let fired = false;

        const elemMatch = asString(eff.elementMatch);
        const slotMatch = asString(eff.slotMatch) as MoveSlot | undefined;
        const minCleanStreak = asNumber(eff.minCleanStreak, 0);
        const everyCleanWords = asNumber(eff.everyCleanWords, 0);

        const elemOk = !elemMatch || move?.element === elemMatch;
        const slotOk = !slotMatch || move?.slot === slotMatch;
        const streakOk = minCleanStreak <= 0 || cleanStreak >= minCleanStreak;

        let cadenceOk = true;
        if (everyCleanWords > 0) {
          // Pristine Balm ("Every 4th clean word in battle") vs Prismatic Keystroke ("Every 2nd consecutive 0-typo word")
          const counter =
            asNumber(eff.cleanseSquadBlotRatio, 0) > 0 ? cleanCount : cleanStreak;
          cadenceOk = counter > 0 && counter % everyCleanWords === 0;
        }

        if (elemOk && slotOk && streakOk && cadenceOk) {
          const mult = asNumber(eff.damageMult, 1.0);
          if (mult > 1.0) {
            agg.damageMult *= mult;
            fired = true;
          }
          const extBurn = asNumber(eff.extendBurnTicks, 0);
          if (extBurn > 0) {
            agg.extendBurnTicks += extBurn;
            fired = true;
          }
          const healLow = asNumber(eff.healLowestRatio, 0);
          if (healLow > 0) {
            agg.healLowestRatio += healLow;
            fired = true;
          }
          const el = asAetherElement(eff.aetherElement);
          const amt = asNumber(eff.aetherAmount, 0);
          if (el && amt > 0) {
            addGain(agg.aetherGains, el, amt);
            fired = true;
          }
          const shRatio = asNumber(eff.shieldRatio, 0);
          if (shRatio > 0) {
            agg.shieldLeadRatio += shRatio;
            fired = true;
          }
          const bPoise = asNumber(eff.bonusPoise, 0);
          if (bPoise > 0) {
            agg.bonusPoise += bPoise;
            fired = true;
          }
          const clSquad = asNumber(eff.cleanseSquadBlotRatio, 0);
          if (clSquad > 0) {
            agg.cleanseSquadBlotRatio += clSquad;
            fired = true;
          }
        }

        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_aether_gain': {
        let fired = false;
        const gainedAmt = Math.max(0, Math.floor(payload.aetherGainedAmount ?? 0));
        if (gainedAmt <= 0) break;

        // tr_flw_02 Harmonic Overflow
        const flowPerPip = asNumber(eff.flowPerPip, 0);
        if (flowPerPip > 0) {
          agg.flowBonus += flowPerPip * gainedAmt;
          fired = true;
        }

        // tr_del_06 Oceanic Crest
        const elemMatch = asString(eff.elementMatch);
        const everyCount = asNumber(eff.everyCount, 0);
        const aoeDmg = asNumber(eff.aoeDamage, 0);
        if (elemMatch && everyCount > 0 && aoeDmg > 0 && payload.aetherElement === elemMatch) {
          const before = Math.max(0, Math.floor(payload.aetherGainedTotalBefore ?? 0));
          const after = Math.max(
            before + gainedAmt,
            Math.floor(payload.aetherGainedTotalAfter ?? before + gainedAmt)
          );
          const procs = Math.floor(after / everyCount) - Math.floor(before / everyCount);
          if (procs > 0) {
            agg.aoeDamage += aoeDmg * procs;
            fired = true;
          }
        }

        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_synergy_cast': {
        let fired = false;
        const applyAll = asStatusEffect(eff.applyAllStatus);
        if (applyAll) {
          agg.applyAllStatus = applyAll;
          fired = true;
        }
        const flowB = asNumber(eff.flowBonus, 0);
        if (flowB > 0) {
          agg.flowBonus += flowB;
          fired = true;
        }
        const clBlot = asNumber(eff.cleanseBlotRatio, 0);
        if (clBlot > 0) {
          agg.cleanseBlotRatio += clBlot;
          fired = true;
        }
        const delayAll = asNumber(eff.delayAllSec, 0);
        if (delayAll > 0) {
          agg.delayAllSec += delayAll;
          fired = true;
        }
        const refundWild = asNumber(eff.refundWild, 0);
        if (refundWild > 0) {
          addGain(agg.aetherGains, 'Wild', refundWild);
          fired = true;
        }
        const echo = asNumber(eff.echoRatio, 0);
        if (echo > 0) {
          agg.echoRatio += echo;
          fired = true;
        }
        const synMult = asNumber(eff.synergyDamageMult, 1.0);
        if (synMult > 1.0) {
          agg.damageMult *= synMult;
          fired = true;
        }
        const synPoise = asNumber(eff.synergyAoePoise, 0);
        if (synPoise > 0) {
          agg.aoePoise += synPoise;
          fired = true;
        }
        const healSq = asNumber(eff.healSquadRatio, 0);
        if (healSq > 0) {
          agg.healSquadRatio += healSq;
          fired = true;
        }
        if (eff.cleanseStatuses === true) {
          agg.cleanseStatuses = true;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_poise_crack': {
        let fired = false;
        const flowB = asNumber(eff.flowBonus, 0);
        const dmg = asNumber(eff.bonusDamage, 0);
        if (flowB > 0) {
          agg.flowBonus += flowB;
          fired = true;
        }
        if (dmg > 0) {
          agg.bonusDamage += dmg;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_stagger_break': {
        let fired = false;
        const burnBurst = asNumber(eff.staggerBurnBurstRatio, 0);
        if (burnBurst > 0 && targetStatuses.includes('Burn')) {
          agg.staggerBurnBurstRatio += burnBurst;
          fired = true;
        }
        const el = asAetherElement(eff.aetherElement);
        const amt = asNumber(eff.aetherAmount, 0);
        if (el && amt > 0) {
          addGain(agg.aetherGains, el, amt);
          fired = true;
        }
        const ext = asNumber(eff.extendStaggerSec, 0);
        if (ext > 0) {
          agg.extendStaggerSec += ext;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_parry': {
        let fired = false;
        const counterPow = asNumber(eff.counterPower, 0);
        if (counterPow > 0) {
          agg.counterPower += counterPow;
          fired = true;
        }
        const el = asAetherElement(eff.aetherElement);
        const amt = asNumber(eff.aetherAmount, 0);
        if (el && amt > 0) {
          addGain(agg.aetherGains, el, amt);
          fired = true;
        }
        const pShield = asNumber(eff.parryShieldRatio, 0);
        if (pShield > 0) {
          agg.shieldLeadRatio += pShield;
          fired = true;
        }
        const pPoise = asNumber(eff.parryPoiseCrack, 0);
        if (pPoise > 0) {
          agg.parryPoiseCrack += pPoise;
          fired = true;
        }
        const pStatus = asStatusEffect(eff.parryApplyStatus);
        if (pStatus) {
          agg.parryApplyStatus = pStatus;
          fired = true;
        }
        const nextMult = asNumber(eff.nextWordMult, 1.0);
        if (nextMult > 1.0) {
          agg.nextWordMult = Math.max(agg.nextWordMult, nextMult);
          fired = true;
        }
        const clBlot = asNumber(eff.cleanseBlotRatio, 0);
        if (clBlot > 0) {
          agg.cleanseBlotRatio += clBlot;
          fired = true;
        }
        const healLead = asNumber(eff.healLeadRatio, 0);
        if (healLead > 0) {
          agg.healLeadRatio += healLead;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_take_damage': {
        let fired = false;
        const resist = asNumber(eff.inkBlotResistRatio, 0);
        if (resist > 0) {
          agg.inkBlotResistRatio += resist;
          fired = true;
        }
        const hitEl = asAetherElement(eff.hitAetherElement);
        const hitAmt = asNumber(eff.hitAetherAmount, 0);
        if (hitEl && hitAmt > 0) {
          addGain(agg.aetherGains, hitEl, hitAmt);
          fired = true;
        }
        if (eff.preventLethalOnce === true && payload.wouldBeLethal && !payload.rebirthUsed) {
          agg.preventLethalOnce = true;
          agg.reviveHpRatio = Math.max(agg.reviveHpRatio, asNumber(eff.reviveHpRatio, 0.35));
          fired = true;
        }
        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_status_apply': {
        const statusMatch = asStatusEffect(eff.statusMatch);
        if (!statusMatch || payload.appliedStatus !== statusMatch) break;
        let fired = false;

        const el = asAetherElement(eff.aetherElement);
        const amt = asNumber(eff.aetherAmount, 0);
        if (el && amt > 0) {
          addGain(agg.aetherGains, el, amt);
          fired = true;
        }
        const dmg = asNumber(eff.bonusDamage, 0);
        if (dmg > 0) {
          agg.bonusDamage += dmg;
          fired = true;
        }
        const push = asNumber(eff.pushBackSec, 0);
        if (push > 0) {
          agg.pushBackSec += push;
          fired = true;
        }
        const bPoise = asNumber(eff.bonusPoise, 0);
        if (bPoise > 0) {
          agg.bonusPoise += bPoise;
          fired = true;
        }
        const shareShield = asNumber(eff.shareSquadShieldRatio, 0);
        if (shareShield > 0) {
          agg.shieldSquadRatio += shareShield;
          fired = true;
        }
        const drain = asNumber(eff.drainRatio, 0);
        if (drain > 0) {
          agg.drainRatio += drain;
          fired = true;
        }

        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_enemy_defeat': {
        let fired = false;
        const healLead = asNumber(eff.healRatio, 0);
        if (healLead > 0) {
          agg.healLeadRatio += healLead;
          fired = true;
        }
        const healSq = asNumber(eff.healSquadRatio, 0);
        if (healSq > 0) {
          agg.healSquadRatio += healSq;
          fired = true;
        }
        const clBlot = asNumber(eff.cleanseBlotRatio, 0);
        if (clBlot > 0) {
          agg.cleanseBlotRatio += clBlot;
          fired = true;
        }
        const el = asAetherElement(eff.aetherElement);
        const amt = asNumber(eff.aetherAmount, 0);
        if (el && amt > 0) {
          addGain(agg.aetherGains, el, amt);
          fired = true;
        }
        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'on_lead_swap': {
        let fired = false;
        const flowB = asNumber(eff.flowBonus, 0);
        if (flowB > 0) {
          agg.flowBonus += flowB;
          fired = true;
        }
        const nextMult = asNumber(eff.nextWordMult, 1.0);
        if (nextMult > 1.0) {
          agg.nextWordMult = Math.max(agg.nextWordMult, nextMult);
          fired = true;
        }
        if (fired) agg.triggeredSources.push(tr.id);
        break;
      }

      case 'passive':
      default:
        break;
    }
  }

  // 2. Evaluate all matching Keycap Relics
  for (const rel of relics) {
    if (rel.trigger !== trigger) continue;
    const eff = rel.effect;

    switch (trigger) {
      case 'on_battle_start': {
        let fired = false;
        const startWild = asNumber(eff.startWildAether, 0);
        if (startWild > 0) {
          addGain(agg.aetherGains, 'Wild', startWild);
          fired = true;
        }
        const startFlow = asNumber(eff.startFlow, 0);
        if (startFlow > 0) {
          agg.flowBonus += startFlow;
          fired = true;
        }
        const startShield = asNumber(eff.startShieldRatio, 0);
        if (startShield > 0) {
          agg.shieldLeadRatio += startShield;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(rel.id);
        break;
      }

      case 'on_word_complete': {
        let fired = false;

        // rel_brass_homerow
        const homeMult = asNumber(eff.homeRowBonusMult, 1.0);
        if (homeMult > 1.0 && isHomeRowWord(word)) {
          agg.damageMult *= homeMult;
          fired = true;
        }

        // rel_tactile_bumps (contains 'f' or 'j')
        const containsChars = asString(eff.containsChars);
        if (containsChars && word.length > 0) {
          const lower = word.toLowerCase();
          const matched = Array.from(containsChars.toLowerCase()).some((ch) => lower.includes(ch));
          if (matched) {
            agg.bonusPoise += asNumber(eff.bonusPoise, 0);
            fired = true;
          }
        }

        // rel_gold_stabilizer (6+ letters)
        const minLen = asNumber(eff.minWordLength, 0);
        if (minLen > 0 && word.length >= minLen) {
          const mult = asNumber(eff.damageMult, 1.0);
          if (mult > 1.0) agg.damageMult *= mult;
          agg.bonusPoise += asNumber(eff.bonusPoise, 0);
          fired = true;
        }

        // rel_shift_prism (capitalized or symbol words)
        const shiftMult = asNumber(eff.shiftSymbolBonusMult, 1.0);
        if (shiftMult > 1.0 && isShiftOrSymbolWord(word)) {
          agg.damageMult *= shiftMult;
          const wildAmt = asNumber(eff.shiftSymbolWildAether, 0);
          if (wildAmt > 0) addGain(agg.aetherGains, 'Wild', wildAmt);
          fired = true;
        }

        // rel_macro_pad (every 4th typed word)
        const everyWords = asNumber(eff.everyWords, 0);
        if (everyWords > 0 && wordsCount > 0 && wordsCount % everyWords === 0) {
          agg.pulseDamage += asNumber(eff.pulseDamage, 0);
          agg.pulsePoise += asNumber(eff.pulsePoise, 0);
          fired = true;
        }

        if (fired) agg.triggeredSources.push(rel.id);
        break;
      }

      case 'on_clean_word': {
        if (!isClean) break;
        let fired = false;

        // rel_lubed_linears
        const cleanFlow = asNumber(eff.cleanFlowBonus, 0);
        if (cleanFlow > 0) {
          agg.flowBonus += cleanFlow;
          fired = true;
        }

        // rel_enter_bar (every 5 consecutive clean words)
        const everyClean = asNumber(eff.everyCleanWords, 0);
        if (everyClean > 0 && cleanStreak > 0 && cleanStreak % everyClean === 0) {
          agg.aoeDamage += asNumber(eff.aoeDamage, 0);
          const wildAmt = asNumber(eff.wildAether, 0);
          if (wildAmt > 0) addGain(agg.aetherGains, 'Wild', wildAmt);
          fired = true;
        }

        if (fired) agg.triggeredSources.push(rel.id);
        break;
      }

      case 'on_lead_swap': {
        // rel_split_spacebar (once per 2 words; allowed if wordsSinceLastSwap undefined or >= 2)
        const cooldownOk =
          payload.wordsSinceLastSwap === undefined || payload.wordsSinceLastSwap >= 2;
        if (!cooldownOk) break;
        let fired = false;
        const swapHeal = asNumber(eff.swapHealRatio, 0);
        if (swapHeal > 0) {
          agg.healLeadRatio += swapHeal;
          fired = true;
        }
        const swapWild = asNumber(eff.swapWildAether, 0);
        if (swapWild > 0) {
          addGain(agg.aetherGains, 'Wild', swapWild);
          fired = true;
        }
        if (fired) agg.triggeredSources.push(rel.id);
        break;
      }

      case 'on_parry': {
        let fired = false;
        const clBlot = asNumber(eff.cleanseBlotRatio, 0);
        if (clBlot > 0) {
          agg.cleanseBlotRatio += clBlot;
          fired = true;
        }
        const delayAll = asNumber(eff.parryDelayAllSec, 0);
        if (delayAll > 0) {
          agg.delayAllSec += delayAll;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(rel.id);
        break;
      }

      case 'on_poise_crack': {
        const aoe = asNumber(eff.poiseCrackAoeDamage, 0);
        if (aoe > 0) {
          agg.aoeDamage += aoe;
          agg.triggeredSources.push(rel.id);
        }
        break;
      }

      case 'on_synergy_cast': {
        let fired = false;
        const flowB = asNumber(eff.flowBonus, 0);
        if (flowB > 0) {
          agg.flowBonus += flowB;
          fired = true;
        }
        const healCast = asNumber(eff.healCastersRatio, 0);
        if (healCast > 0) {
          agg.healCastersRatio += healCast;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(rel.id);
        break;
      }

      case 'on_stagger_break': {
        let fired = false;
        const ext = asNumber(eff.extendStaggerSec, 0);
        if (ext > 0) {
          agg.extendStaggerSec += ext;
          fired = true;
        }
        if (eff.setFlowFull === true) {
          agg.setFlowFull = true;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(rel.id);
        break;
      }

      case 'on_take_damage': {
        let fired = false;
        const resist = asNumber(eff.inkBlotResistRatio, 0);
        if (resist > 0) {
          agg.inkBlotResistRatio += resist;
          fired = true;
        }
        const dmgRed = asNumber(eff.damageReductionRatio, 0);
        if (dmgRed > 0) {
          agg.damageReductionRatio += dmgRed;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(rel.id);
        break;
      }

      default:
        break;
    }
  }

  // 3. Evaluate Active Scribe Class Passive
  if (scribeClass) {
    const eff = scribeClass.effect;
    switch (trigger) {
      case 'on_battle_start': {
        let fired = false;
        for (const [elKey, amt] of Object.entries(scribeClass.startingAether ?? {})) {
          const el = asAetherElement(elKey);
          if (el && typeof amt === 'number' && amt > 0) {
            addGain(agg.aetherGains, el, amt);
            fired = true;
          }
        }
        const startShield = asNumber(eff.startShieldRatio, 0);
        if (startShield > 0) {
          agg.shieldLeadRatio += startShield;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(`class:${scribeClass.id}`);
        break;
      }

      case 'on_word_complete': {
        let fired = false;
        // ember_cantor: Burned foes take +1 Poise from Ember moves
        const burnPoise = asNumber(eff.burnBonusPoise, 0);
        if (burnPoise > 0 && move?.element === 'Ember' && targetStatuses.includes('Burn')) {
          agg.bonusPoise += burnPoise;
          fired = true;
        }
        // chrono_typist: Words typed above rolling WPM grant +10% Flow and +12% damage
        const aboveFlow = asNumber(eff.aboveWpmFlowBonus, 0);
        const aboveMult = asNumber(eff.aboveWpmDamageMult, 1.0);
        if (aboveWpm && (aboveFlow > 0 || aboveMult > 1.0)) {
          agg.flowBonus += aboveFlow;
          if (aboveMult > 1.0) agg.damageMult *= aboveMult;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(`class:${scribeClass.id}`);
        break;
      }

      case 'on_clean_word': {
        if (!isClean) break;
        const cleanMult = asNumber(eff.cleanDamageMult, 1.0);
        if (cleanMult > 1.0) {
          agg.damageMult *= cleanMult;
          agg.triggeredSources.push(`class:${scribeClass.id}`);
        }
        break;
      }

      case 'on_synergy_cast': {
        let fired = false;
        const synHeal = asNumber(eff.synergySquadHealRatio, 0);
        if (synHeal > 0) {
          agg.healSquadRatio += synHeal;
          fired = true;
        }
        const synCleanse = asNumber(eff.synergyCleanseBlotRatio, 0);
        if (synCleanse > 0) {
          agg.cleanseSquadBlotRatio += synCleanse;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(`class:${scribeClass.id}`);
        break;
      }

      case 'on_parry': {
        let fired = false;
        const pPoise = asNumber(eff.parryPoiseCrack, 0);
        if (pPoise > 0) {
          agg.parryPoiseCrack += pPoise;
          fired = true;
        }
        const pCleanse = asNumber(eff.parryCleanseBlotRatio, 0);
        if (pCleanse > 0) {
          agg.cleanseBlotRatio += pCleanse;
          fired = true;
        }
        if (fired) agg.triggeredSources.push(`class:${scribeClass.id}`);
        break;
      }

      default:
        break;
    }
  }

  // Clamp defensive ratios sensibly
  agg.inkBlotResistRatio = clamp(agg.inkBlotResistRatio, 0, 0.9);
  agg.damageReductionRatio = clamp(agg.damageReductionRatio, 0, 0.75);

  return agg;
}
