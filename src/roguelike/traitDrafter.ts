import type {
  ArchetypeTag,
  MonsterDefinition,
  PartyMonster,
  PassiveTraitDef,
  PlayerSaveData,
  ScribeClassId,
} from '../types';
import { contentRegistry } from '../data/registry';
import { gameRuntime } from '../gameState';

/**
 * Collects all active ArchetypeTags represented across the current squad.
 */
export function getSquadArchetypeTags(squad: PartyMonster[]): Set<ArchetypeTag> {
  const tags = new Set<ArchetypeTag>();
  for (const member of squad) {
    const def = contentRegistry.getMonster(member.monsterId);
    if (!def?.archetypeTags) continue;
    for (const tag of def.archetypeTags) {
      tags.add(tag);
    }
  }
  return tags;
}

/**
 * Produces `count` (default 3) unique passive traits weighted heavily (3x weight)
 * toward the squad's active archetypeTags and active Scribe Class favored tags.
 */
export function draftTraitChoices(
  squad: PartyMonster[],
  excludeIds: string[] = [],
  count = 3,
  rng: () => number = Math.random,
  scribeClassId?: ScribeClassId
): PassiveTraitDef[] {
  const excluded = new Set<string>(excludeIds);
  const allTraits = contentRegistry.listTraits();
  const candidates = allTraits.filter((t) => !excluded.has(t.id));
  const working = candidates.length >= count ? [...candidates] : [...allTraits];

  const squadTags = getSquadArchetypeTags(squad);
  const resolvedClassId = scribeClassId ?? gameRuntime.save?.activeScribeClass;
  const classDef = resolvedClassId ? contentRegistry.getScribeClass(resolvedClassId) : undefined;
  const classTags = new Set<ArchetypeTag>(classDef?.favoredTags ?? []);

  const squadElements = new Set(
    squad
      .map((m) => contentRegistry.getMonster(m.monsterId)?.element)
      .filter((el): el is NonNullable<typeof el> => Boolean(el))
  );

  const computeWeight = (trait: PassiveTraitDef): number => {
    let weight = 1;
    const matchesSquadTag = squadTags.has(trait.archetypeTag);
    const matchesClassTag = classTags.has(trait.archetypeTag);

    // 3x weight for matching squad ArchetypeTags or Scribe Class favored tags
    if (matchesSquadTag || matchesClassTag) {
      weight *= 3;
      if (matchesSquadTag && matchesClassTag) {
        weight *= 1.35;
      }
    }

    if (trait.elementAffinity && squadElements.has(trait.elementAffinity)) {
      weight *= 1.25;
    }

    if (trait.rarity === 'mythic') {
      weight *= 0.85;
    }

    return weight;
  };

  const picked: PassiveTraitDef[] = [];
  const targetCount = Math.min(count, working.length);

  while (picked.length < targetCount && working.length > 0) {
    const weights = working.map(computeWeight);
    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = rng() * total;
    let chosenIdx = working.length - 1;

    for (let i = 0; i < working.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        chosenIdx = i;
        break;
      }
    }

    const [chosen] = working.splice(chosenIdx, 1);
    if (chosen) {
      picked.push(chosen);
    }
  }

  return picked;
}

/**
 * Returns a species' effective Soul Draft cost:
 * Base `def.draftCost` (1..4), reduced by 1 (minimum 1) if the player owns a
 * ★ Pristine Bond or Worthiness Rank >= 3 for that species.
 */
export function getEffectiveDraftCost(
  def: MonsterDefinition,
  save: PlayerSaveData
): number {
  const base = Math.max(1, Math.min(4, Math.round(def.draftCost ?? 2)));
  const lexEntry = save.lexidex?.[def.id];
  const hasPristineInSave =
    Boolean(lexEntry?.pristine) ||
    save.party.some((m) => m.monsterId === def.id && m.pristineBond) ||
    save.box.some((m) => m.monsterId === def.id && m.pristineBond);

  const worthinessRank = save.worthinessBySpecies?.[def.id]?.rank ?? 1;
  const discounted = hasPristineInSave || worthinessRank >= 3;

  return discounted ? Math.max(1, base - 1) : base;
}

/**
 * Computes the player's total Starter Draft Point budget at the Soul Draft Pedestal:
 * Base 6 + ScribeClass.starterBudgetBonus + sanctuaryUpgrades['upg_draft_budget'].
 */
export function getStarterDraftBudget(save: PlayerSaveData): number {
  const baseBudget = 6;
  const classDef = contentRegistry.getScribeClass(save.activeScribeClass);
  const classBonus = classDef?.starterBudgetBonus ?? 0;
  const upgradeBonus = save.sanctuaryUpgrades?.['upg_draft_budget'] ?? 0;
  return baseBudget + classBonus + upgradeBonus;
}
