import type {
  AetherCost,
  AetherElement,
  AetherPool,
  ElementType,
  MonsterDefinition,
  MoveDefinition,
  PartyMonster,
  PoiseShieldState,
} from '../types';
import { createEmptyAetherPool } from '../types';
import { ELEMENT_CHART, clamp } from './formulas';

export const CORE_ELEMENTS: readonly ElementType[] = [
  'Ember',
  'Tide',
  'Volt',
  'Terra',
  'Gloom',
] as const;

export const AETHER_ELEMENTS: readonly AetherElement[] = [
  'Ember',
  'Tide',
  'Volt',
  'Terra',
  'Gloom',
  'Wild',
] as const;

export const MAX_AETHER_PER_ELEMENT = 9;
export const DEFAULT_STAGGER_DURATION_SEC = 4.5;
export const MAX_INK_BLOT_RATIO = 0.5;
export const DEFAULT_PARRY_CLEANSE_RATIO = 0.02;

export function cloneAetherPool(pool: Partial<AetherPool>): AetherPool {
  const base = createEmptyAetherPool();
  for (const el of AETHER_ELEMENTS) {
    base[el] = clamp(Math.floor(pool[el] ?? 0), 0, MAX_AETHER_PER_ELEMENT);
  }
  return base;
}

export function getTotalAether(pool: AetherPool): number {
  let sum = 0;
  for (const el of AETHER_ELEMENTS) {
    sum += Math.max(0, Math.floor(pool[el] ?? 0));
  }
  return sum;
}

export function getTotalAetherCost(cost: AetherCost): number {
  let sum = 0;
  for (const el of AETHER_ELEMENTS) {
    sum += Math.max(0, Math.floor(cost[el] ?? 0));
  }
  return sum;
}

/**
 * Pure helper: returns a new AetherPool with `amount` added to `element` (clamped 0..cap).
 */
export function addAether(
  pool: AetherPool,
  element: AetherElement,
  amount = 1,
  cap = MAX_AETHER_PER_ELEMENT
): AetherPool {
  const next = cloneAetherPool(pool);
  const safeAmt = Math.max(0, Math.floor(amount));
  if (safeAmt === 0) return next;
  next[element] = clamp(next[element] + safeAmt, 0, Math.max(1, cap));
  return next;
}

/**
 * Reduces a Synergy / Finisher cost by `reduction` pips (e.g. Brushed Copper Plate),
 * preserving a minimum total pip cost (default 2).
 */
export function applyAetherCostReduction(
  cost: AetherCost,
  reduction = 0,
  minTotal = 2
): AetherCost {
  const out: AetherCost = {};
  for (const el of AETHER_ELEMENTS) {
    const val = Math.max(0, Math.floor(cost[el] ?? 0));
    if (val > 0) out[el] = val;
  }

  let rem = Math.max(0, Math.floor(reduction));
  while (rem > 0 && getTotalAetherCost(out) > minTotal) {
    // Prefer reducing Wild first, then the largest elemental bucket
    if ((out.Wild ?? 0) > 0) {
      out.Wild = (out.Wild ?? 0) - 1;
      if (out.Wild <= 0) delete out.Wild;
      rem -= 1;
      continue;
    }
    let largestEl: ElementType | null = null;
    let largestVal = 0;
    for (const el of CORE_ELEMENTS) {
      const v = out[el] ?? 0;
      if (v > largestVal) {
        largestVal = v;
        largestEl = el;
      }
    }
    if (!largestEl) break;
    out[largestEl] = largestVal - 1;
    if ((out[largestEl] ?? 0) <= 0) delete out[largestEl];
    rem -= 1;
  }

  return out;
}

/**
 * Pure check: returns true if `pool` can pay `cost`, where Wild pips automatically
 * fill any elemental shortfall.
 */
export function canAffordAether(pool: AetherPool, cost: AetherCost): boolean {
  let wildNeeded = Math.max(0, Math.floor(cost.Wild ?? 0));

  for (const el of CORE_ELEMENTS) {
    const req = Math.max(0, Math.floor(cost[el] ?? 0));
    if (req === 0) continue;
    const have = Math.max(0, Math.floor(pool[el] ?? 0));
    if (have < req) {
      wildNeeded += req - have;
    }
  }

  return Math.max(0, Math.floor(pool.Wild ?? 0)) >= wildNeeded;
}

/**
 * Pure spend: deducts `cost` from `pool` (using Wild pips to cover any elemental shortfall).
 * Returns a new AetherPool if affordable, or `null` if unaffordable.
 */
export function spendAether(pool: AetherPool, cost: AetherCost): AetherPool | null {
  if (!canAffordAether(pool, cost)) {
    return null;
  }

  const next = cloneAetherPool(pool);
  let wildToSpend = Math.max(0, Math.floor(cost.Wild ?? 0));

  for (const el of CORE_ELEMENTS) {
    const req = Math.max(0, Math.floor(cost[el] ?? 0));
    if (req === 0) continue;
    const paidFromElem = Math.min(next[el], req);
    next[el] -= paidFromElem;
    wildToSpend += req - paidFromElem;
  }

  next.Wild = Math.max(0, next.Wild - wildToSpend);
  return next;
}

export interface SquadSynergyMoveResult {
  move: MoveDefinition;
  cost: AetherCost;
  title: string;
  partnerName: string | null;
  partnerElement: ElementType | null;
  isDualElement: boolean;
}

const SYNERGY_PAIR_TITLES: Record<string, string> = {
  'Ember+Tide': 'Steamflare Tempest',
  'Ember+Volt': 'Solar Overcharge',
  'Ember+Terra': 'Magma Bastion',
  'Ember+Gloom': 'Cinder Eclipse',
  'Tide+Volt': 'Stormsurge Arc',
  'Tide+Terra': 'Verdant Deluge',
  'Tide+Gloom': 'Abyssal Undertow',
  'Volt+Terra': 'Magnetite Quake',
  'Volt+Gloom': 'Twilight Flash',
  'Terra+Gloom': 'Obsidian Veil',
};

function getPairSynergyTitle(a: ElementType, b: ElementType): string {
  if (a === b) return `${a} Chorus`;
  return (
    SYNERGY_PAIR_TITLES[`${a}+${b}`] ??
    SYNERGY_PAIR_TITLES[`${b}+${a}`] ??
    `${a}-${b} Synergy`
  );
}

/**
 * Computes the Dual-Monster Synergy Move and its Aether cost for the active Lead + Partner.
 * - Distinct elements: 2 Lead Element + 1 Partner Element (e.g. 2 Ember + 1 Tide)
 * - Same element / solo: 2 Lead Element + 1 Wild
 */
export function computeSynergyMoveForSquad(
  lead: Pick<MonsterDefinition, 'id' | 'name' | 'element'>,
  partner: Pick<MonsterDefinition, 'id' | 'name' | 'element'> | null,
  moves: MoveDefinition[],
  costReduction = 0
): SquadSynergyMoveResult {
  const finisher = moves.find((m) => m.slot === 'Finisher');
  const skill = moves.find((m) => m.slot === 'Skill');
  const strongest =
    finisher ??
    skill ??
    [...moves].sort((a, b) => b.power - a.power)[0] ?? {
      id: `syn_${lead.element.toLowerCase()}`,
      word: 'harmony',
      element: lead.element,
      slot: 'Finisher' as const,
      tier: 'T6' as const,
      power: 95,
      flowGain: 0.15,
      status: 'None' as const,
      flags: ['breaks_terra_armor', 'synergy'],
      description: 'Dual-monster elemental synergy burst.',
      aetherGen: 0,
      aetherCost: 3,
      poiseDamage: 3,
    };

  const isDualElement = Boolean(partner && partner.element !== lead.element);
  const rawCost: AetherCost = isDualElement && partner
    ? { [lead.element]: 2, [partner.element]: 1 }
    : { [lead.element]: 2, Wild: 1 };

  const cost = applyAetherCostReduction(rawCost, costReduction, 2);
  const title = partner
    ? getPairSynergyTitle(lead.element, partner.element)
    : `${lead.element} Resonance`;

  const partnerStatusByElement: Record<ElementType, MoveDefinition['status']> = {
    Ember: 'Burn',
    Tide: 'Soak',
    Volt: 'Jolt',
    Terra: 'Guard',
    Gloom: 'Mist',
  };

  const basePower = Math.max(76, strongest.power);
  const synergyPower = Math.min(135, Math.round(basePower * (partner ? 1.22 : 1.12)));
  const synergyPoise = clamp(Math.max(2, (strongest.poiseDamage || 1) + 1), 2, 4);
  const synergyStatus =
    strongest.status !== 'None'
      ? strongest.status
      : partner
        ? partnerStatusByElement[partner.element]
        : partnerStatusByElement[lead.element];

  const move: MoveDefinition = {
    ...strongest,
    id: `syn_${lead.id}_${partner?.id ?? 'solo'}`,
    element: lead.element,
    slot: 'Finisher',
    power: synergyPower,
    flowGain: Math.max(0.15, strongest.flowGain),
    status: synergyStatus,
    flags: Array.from(new Set([...(strongest.flags ?? []), 'synergy', 'breaks_terra_armor', 'guaranteed_status'])),
    description: partner
      ? `${lead.name} & ${partner.name} unleash ${title}!`
      : `${lead.name} channels ${title}!`,
    aetherGen: 0,
    aetherCost: getTotalAetherCost(cost),
    aetherCostMap: cost,
    poiseDamage: synergyPoise,
  };

  return {
    move,
    cost,
    title,
    partnerName: partner?.name ?? null,
    partnerElement: partner?.element ?? null,
    isDualElement,
  };
}

// ==================== POISE SHIELD & STAGGER ====================

export function getWeakElementsFor(defenderElement: ElementType): ElementType[] {
  const weak: ElementType[] = [];
  for (const atk of CORE_ELEMENTS) {
    if ((ELEMENT_CHART[atk]?.[defenderElement] ?? 1.0) > 1.0) {
      weak.push(atk);
    }
  }
  return weak;
}

export function createPoiseState(
  def: Pick<MonsterDefinition, 'element' | 'poisePips' | 'isBoss'>,
  isAlpha = false,
  isBossOverride?: boolean
): PoiseShieldState {
  const isBoss = isBossOverride ?? Boolean(def.isBoss);
  const basePips = clamp(Math.floor(def.poisePips ?? 3), 2, 6);
  const maxPips = clamp(basePips + (isAlpha ? 2 : 0) + (isBoss ? 1 : 0), 2, 8);
  return {
    maxPips,
    currentPips: maxPips,
    weakElements: getWeakElementsFor(def.element),
    staggerRemainingSec: 0,
    isStaggered: false,
  };
}

export interface PoiseDamageResult {
  poise: PoiseShieldState;
  cracked: number;
  triggeredStagger: boolean;
  remainingPips: number;
}

/**
 * Pure Poise damage helper:
 * - Super Effective hits (+1) and 0-typo Heavy bursts (+1) crack additional Poise pips.
 * - Breaking the final pip triggers STAGGERED for `staggerDurationSec` (default 4.5s).
 */
export function applyPoiseDamage(
  poise: PoiseShieldState,
  amount: number,
  isSuperEffective: boolean,
  cleanHeavyBurst: boolean,
  staggerDurationSec = DEFAULT_STAGGER_DURATION_SEC
): PoiseDamageResult {
  if (poise.isStaggered || poise.currentPips <= 0) {
    return {
      poise: { ...poise, weakElements: [...poise.weakElements] },
      cracked: 0,
      triggeredStagger: false,
      remainingPips: poise.currentPips,
    };
  }

  const base = Math.max(0, Math.floor(amount));
  const totalDamage = base + (isSuperEffective ? 1 : 0) + (cleanHeavyBurst ? 1 : 0);
  if (totalDamage <= 0) {
    return {
      poise: { ...poise, weakElements: [...poise.weakElements] },
      cracked: 0,
      triggeredStagger: false,
      remainingPips: poise.currentPips,
    };
  }

  const cracked = Math.min(poise.currentPips, totalDamage);
  const remainingPips = Math.max(0, poise.currentPips - cracked);
  const triggeredStagger = poise.currentPips > 0 && remainingPips === 0;

  const nextPoise: PoiseShieldState = {
    ...poise,
    weakElements: [...poise.weakElements],
    currentPips: remainingPips,
    isStaggered: triggeredStagger,
    staggerRemainingSec: triggeredStagger ? Math.max(0.5, staggerDurationSec) : 0,
  };

  return {
    poise: nextPoise,
    cracked,
    triggeredStagger,
    remainingPips,
  };
}

export interface StaggerTickResult {
  poise: PoiseShieldState;
  recovered: boolean;
}

/**
 * Pure stagger timer tick: counts down `staggerRemainingSec` and regenerates full Poise on recovery.
 */
export function tickStagger(poise: PoiseShieldState, dtSec: number): StaggerTickResult {
  if (!poise.isStaggered) {
    return {
      poise: { ...poise, weakElements: [...poise.weakElements] },
      recovered: false,
    };
  }

  const nextRemaining = Math.max(0, poise.staggerRemainingSec - Math.max(0, dtSec));
  if (nextRemaining <= 0) {
    return {
      poise: {
        ...poise,
        weakElements: [...poise.weakElements],
        currentPips: poise.maxPips,
        isStaggered: false,
        staggerRemainingSec: 0,
      },
      recovered: true,
    };
  }

  return {
    poise: {
      ...poise,
      weakElements: [...poise.weakElements],
      staggerRemainingSec: Number(nextRemaining.toFixed(3)),
    },
    recovered: false,
  };
}

// ==================== INK BLOT CORRUPTION ====================

export function getEffectiveMaxHp(member: Pick<PartyMonster, 'maxHp' | 'inkBlotHp'>): number {
  const maxHp = Math.max(1, Math.floor(member.maxHp));
  const blot = clamp(Math.floor(member.inkBlotHp ?? 0), 0, Math.floor(maxHp * MAX_INK_BLOT_RATIO));
  return Math.max(1, maxHp - blot);
}

export interface InkBlotChangeResult {
  delta: number;
  totalBlot: number;
  effectiveMaxHp: number;
}

/**
 * Applies Ink Blot corruption to a squad member's MaxHP cap (15-25% per heavy/Alpha/Boss hit,
 * clamped to 50% of MaxHP max, reduced by `resistRatio`). Mutates `member.inkBlotHp` and clamps
 * `member.currentHp` to the new effective max HP.
 */
export function applyInkBlot(
  member: PartyMonster,
  rawDamage: number,
  ratio = 0.2,
  resistRatio = 0
): InkBlotChangeResult {
  const maxHp = Math.max(1, Math.floor(member.maxHp));
  const maxCap = Math.floor(maxHp * MAX_INK_BLOT_RATIO);
  const currentBlot = clamp(Math.floor(member.inkBlotHp ?? 0), 0, maxCap);

  const safeResist = clamp(resistRatio, 0, 1);
  const safeRatio = clamp(ratio, 0, MAX_INK_BLOT_RATIO);

  if (rawDamage <= 0 || safeRatio <= 0 || safeResist >= 1 || currentBlot >= maxCap) {
    member.inkBlotHp = currentBlot;
    const eff = getEffectiveMaxHp(member);
    member.currentHp = Math.min(member.currentHp, eff);
    return { delta: 0, totalBlot: currentBlot, effectiveMaxHp: eff };
  }

  const scaledBlot = Math.max(1, Math.round(maxHp * safeRatio * (1 - safeResist)));
  const nextBlot = Math.min(maxCap, currentBlot + scaledBlot);
  const delta = nextBlot - currentBlot;

  member.inkBlotHp = nextBlot;
  const effectiveMaxHp = getEffectiveMaxHp(member);
  member.currentHp = Math.min(member.currentHp, effectiveMaxHp);

  return {
    delta,
    totalBlot: nextBlot,
    effectiveMaxHp,
  };
}

/**
 * Cleanses Ink Blot corruption (default 2% of MaxHP per Perfect Parry or custom ratio).
 */
export function cleanseInkBlot(
  member: PartyMonster,
  ratio = DEFAULT_PARRY_CLEANSE_RATIO
): InkBlotChangeResult {
  const maxHp = Math.max(1, Math.floor(member.maxHp));
  const currentBlot = Math.max(0, Math.floor(member.inkBlotHp ?? 0));
  const safeRatio = clamp(ratio, 0, 1);

  if (currentBlot <= 0 || safeRatio <= 0) {
    member.inkBlotHp = 0;
    return { delta: 0, totalBlot: 0, effectiveMaxHp: maxHp };
  }

  const removeAmt = Math.max(1, Math.ceil(maxHp * safeRatio));
  const nextBlot = Math.max(0, currentBlot - removeAmt);
  const delta = currentBlot - nextBlot;

  member.inkBlotHp = nextBlot;
  return {
    delta,
    totalBlot: nextBlot,
    effectiveMaxHp: getEffectiveMaxHp(member),
  };
}
