import type {
  BattleEvolutionRecord,
  BiomeId,
  ElementType,
  MonsterDefinition,
  PartyMonster,
} from '../types';
import { computeMonsterStats } from '../combat/formulas';
import { getSubRouteForMonster } from './subRoutes';

export interface ExtraEvolutionSpec {
  fromId: string;
  toId: string;
  minLevel: number;
  lineId: string;
  fromStage: 1 | 2;
  toStage: 2 | 3;
  milestone?: string;
  catalystItemId?: string;
}

/**
 * Curated visually & elementally cohesive evolution chains linking previously solo/unlinked
 * Glyphkin across the 360 cast (including 4 new 3-stage families & Mythical Spacewhale -> Spaceleviathan).
 */
export const EXTRA_EVOLUTION_CHAINS: readonly ExtraEvolutionSpec[] = [
  // 3-Stage Gloom Time-Symbol Wisp Chain
  { fromId: 'gk_025', toId: 'gk_074', minLevel: 14, lineId: 'wisp_chrono_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_074', toId: 'gk_104', minLevel: 24, lineId: 'wisp_chrono_line', fromStage: 2, toStage: 3 },
  // 3-Stage Ember Fox Chain
  { fromId: 'gk_161', toId: 'gk_177', minLevel: 12, lineId: 'ember_fox_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_177', toId: 'gk_242', minLevel: 22, lineId: 'ember_fox_line', fromStage: 2, toStage: 3 },
  // 3-Stage Volt Winged Insect Chain
  { fromId: 'gk_147', toId: 'gk_163', minLevel: 12, lineId: 'volt_wing_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_163', toId: 'gk_306', minLevel: 22, lineId: 'volt_wing_line', fromStage: 2, toStage: 3 },
  // 3-Stage Gloom Owl Chain
  { fromId: 'gk_260', toId: 'gk_292', minLevel: 20, lineId: 'gloom_owl_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_292', toId: 'gk_308', minLevel: 26, lineId: 'gloom_owl_line', fromStage: 2, toStage: 3 },
  // 2-Stage Cohesive Families
  { fromId: 'gk_145', toId: 'gk_243', minLevel: 16, lineId: 'terra_bear_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_164', toId: 'gk_244', minLevel: 16, lineId: 'gloom_lynx_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_196', toId: 'gk_212', minLevel: 14, lineId: 'gloom_bat_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_179', toId: 'gk_241', minLevel: 16, lineId: 'volt_skybird_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_038', toId: 'gk_072', minLevel: 16, lineId: 'volt_star_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_022', toId: 'gk_211', minLevel: 13, lineId: 'volt_dash_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_039', toId: 'gk_290', minLevel: 18, lineId: 'tide_jelly_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_078', toId: 'gk_103', minLevel: 23, lineId: 'terra_crab_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_148', toId: 'gk_228', minLevel: 15, lineId: 'gloom_spore_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_275', toId: 'gk_323', minLevel: 24, lineId: 'terra_artisan_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_146', toId: 'gk_273', minLevel: 16, lineId: 'tide_amphibian_line', fromStage: 1, toStage: 2 },
  // Mythical Space Whale Ascension
  { fromId: 'gk_115', toId: 'gk_348', minLevel: 28, lineId: 'myth_space', fromStage: 2, toStage: 3, milestone: 'Cosmic Ascension' },
];

/**
 * v3.0 Unbound Archipelago Cross-Region ("Cross-Gen") Evolutions:
 * 10 beloved Base-360 Stage-2 species ascend to Stage-3 Apex forms, and 6 Base-360
 * standalone wilds unlock brand-new Stage-2 evolutions (by Level OR Catalyst Stone!).
 */
export const CROSS_GEN_EVOLUTION_CHAINS: readonly ExtraEvolutionSpec[] = [
  // 10 Base-360 Stage 2 -> Stage 3 Apex Upgrades (gk_529 .. gk_538)
  { fromId: 'gk_011', toId: 'gk_529', minLevel: 28, lineId: 'saladon_line', fromStage: 2, toStage: 3, milestone: 'Botanical Ascension', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_013', toId: 'gk_530', minLevel: 28, lineId: 'glassimp_line', fromStage: 2, toStage: 3, milestone: 'Tideglass Aegis', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_015', toId: 'gk_531', minLevel: 28, lineId: 'flaglet_line', fromStage: 2, toStage: 3, milestone: 'Sun-Serif Crest', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_017', toId: 'gk_532', minLevel: 28, lineId: 'lamplin_line', fromStage: 2, toStage: 3, milestone: 'Solar Brazier', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_019', toId: 'gk_533', minLevel: 28, lineId: 'deskup_line', fromStage: 2, toStage: 3, milestone: 'Grand Archive Vault', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_021', toId: 'gk_534', minLevel: 28, lineId: 'sashling_line', fromStage: 2, toStage: 3, milestone: 'Prismatic Shroud', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_027', toId: 'gk_535', minLevel: 32, lineId: 'quiv_line', fromStage: 2, toStage: 3, milestone: 'Dune Gale Mastery', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_031', toId: 'gk_536', minLevel: 32, lineId: 'posta_line', fromStage: 2, toStage: 3, milestone: 'Reef Tradewind', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_054', toId: 'gk_537', minLevel: 34, lineId: 'nightlume_line', fromStage: 2, toStage: 3, milestone: 'Umbral Refraction', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_063', toId: 'gk_538', minLevel: 36, lineId: 'oceanodon_line', fromStage: 2, toStage: 3, milestone: 'Abyssal Reef Sovereign', catalystItemId: 'item_tideglass_lens' },
  // 6 Base-360 Standalone Wild -> Stage 2 Upgrades (gk_539 .. gk_544)
  { fromId: 'gk_023', toId: 'gk_539', minLevel: 24, lineId: 'jarfly_line', fromStage: 1, toStage: 2, milestone: 'Tideglass Glow', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_024', toId: 'gk_540', minLevel: 24, lineId: 'keyimp_line', fromStage: 1, toStage: 2, milestone: 'Sun-Serif Overclock', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_040', toId: 'gk_541', minLevel: 26, lineId: 'iciclix_line', fromStage: 1, toStage: 2, milestone: 'Sea-Glass Crystallize', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_041', toId: 'gk_542', minLevel: 26, lineId: 'opalorb_line', fromStage: 1, toStage: 2, milestone: 'Desert Sunfire', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_070', toId: 'gk_543', minLevel: 30, lineId: 'shiftwing_line', fromStage: 1, toStage: 2, milestone: 'Prismatic Shift', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_083', toId: 'gk_544', minLevel: 32, lineId: 'ninetail_line', fromStage: 1, toStage: 2, milestone: 'Folio Awakening', catalystItemId: 'item_prism_inkstone' },
];

const BIOME_HABITAT_FLAVOR: Record<BiomeId, { label: string; habit: string }> = {
  HomeRowMeadows: {
    label: 'Home-Row Meadows',
    habit: 'sunlit clover fields and brass-stone trails around Meadowvale',
  },
  CanopyReach: {
    label: 'Canopy Reach',
    habit: 'wind-swept sky bridges and high boughs above Treetop Village',
  },
  SunkenCaverns: {
    label: 'Sunken Caverns',
    habit: 'bioluminescent crystal tunnels and warm vents beneath Geode Hollow',
  },
  TwinPeakCitadel: {
    label: 'Twin-Peak Citadel',
    habit: 'snow-crowned ramparts and windswept towers around Alpine Bastion',
  },
  ClockworkFoundry: {
    label: 'Clockwork Foundry',
    habit: 'brass viaducts, ticking piston halls, and steam yards near Gearworks Crossing',
  },
  InkwellAbyss: {
    label: 'The Inkwell Abyss',
    habit: 'starlit archive bridges and ink-mirror depths beyond Starwatch Terrace',
  },
  CoralScriptReef: {
    label: 'Coral-Script Reef',
    habit: 'sunlit turquoise tide-pools, coral arches, and harbor boardwalks around Tidequill Harbor',
  },
  AmberglassDunes: {
    label: 'Amberglass Dunes',
    habit: 'golden sandstone canyons, glass wind-chime oases, and caravan roads near Sunserif Oasis',
  },
  VerdantScriptorium: {
    label: 'Verdant Scriptorium',
    habit: 'overgrown botanical glass domes, bamboo calligraphy bridges, and mossy terraces of Folio Grove',
  },
  PrismaticSpire: {
    label: 'The Prismatic Spire',
    habit: 'aurora-lit floating crystal citadels and rainbow sky-bridges crowning Aurora Crown',
  },
};

const ELEMENT_CATEGORY_ADJECTIVE: Record<ElementType, string[]> = {
  Ember: ['Cinder', 'Flame', 'Hearth', 'Spark', 'Blaze'],
  Tide: ['Ripple', 'Brook', 'Dew', 'Mist', 'Torrent'],
  Volt: ['Spark', 'Static', 'Arc', 'Gale', 'Pulse'],
  Terra: ['Moss', 'Pebble', 'Clover', 'Quarry', 'Ironwood'],
  Gloom: ['Shadow', 'Ink', 'Starlit', 'Velvet', 'Echo'],
};

const SPECIES_NOUN_PATTERNS: Array<[RegExp, string]> = [
  [/fox|kit|lynx|cat|feline/i, 'Fox'],
  [/owl|bird|wren|hawk|falcon|griff|swan|heron|robin|quail|phoenix|crow|wing|jay|lark/i, 'Avian'],
  [/dragon|drake|wyrm|saur|rex|leviathan|serpent/i, 'Drake'],
  [/turtle|tortoise|shell|crab|claw|beetle|bug|snail|slug/i, 'Carapace'],
  [/bear|cub|ursa|ram|goat|bull|ox|stag|deer|fawn|boar|lion|hound|dog|pup|wolf/i, 'Beast'],
  [/whale|fish|dolphin|seal|otter|frog|toad|newt|axolotl|jelly|kraken|squid/i, 'Aquatic'],
  [/bat|moth|bee|wasp|fly|spider|ant|sting/i, 'Wingling'],
  [/wisp|ghost|shade|spirit|imp|jinx|lamp|orb|clock|bell|gear|bot|golem|titan|knight/i, 'Construct'],
];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function deriveDexMetadata(def: MonsterDefinition): {
  category: string;
  heightM: number;
  weightKg: number;
  dexEntry: string;
} {
  const hash = deterministicHash(`${def.id}:${def.name}`);
  const adjList = ELEMENT_CATEGORY_ADJECTIVE[def.element] ?? ['Rune'];
  const adj = adjList[hash % adjList.length];

  let noun = 'Glyphkin';
  const searchText = `${def.name} ${def.description} ${def.visualPrompt ?? ''}`;
  for (const [re, label] of SPECIES_NOUN_PATTERNS) {
    if (re.test(searchText)) {
      noun = label;
      break;
    }
  }
  const roleSuffix = def.isMythical
    ? 'Mythic'
    : def.isBoss
      ? 'Warden'
      : def.isAlphaWarden
        ? 'Alpha'
        : noun;

  const category = def.category ?? `${adj} ${roleSuffix} Glyphkin`;

  // Stage- & stat-consistent Height (meters) and Weight (kg)
  const statPower =
    (def.baseStats.hp + def.baseStats.atk + def.baseStats.def + def.baseStats.spd) / 4;
  const stageBaseH = def.isMythical
    ? 2.2
    : def.isBoss || def.isAlphaWarden
      ? 2.0
      : def.stage === 3
        ? 1.65
        : def.stage === 2
          ? 1.05
          : 0.45;
  const jitterH = ((hash % 45) / 100);
  const rawHeight = stageBaseH + jitterH + (statPower - 55) * 0.006;
  const heightM = def.heightM ?? Number(Math.max(0.2, Math.min(4.8, rawHeight)).toFixed(1));

  const bulkFactor = (def.baseStats.hp * 0.6 + def.baseStats.def * 0.8) / 80;
  const stageBaseW = def.isMythical
    ? 92
    : def.isBoss || def.isAlphaWarden
      ? 110
      : def.stage === 3
        ? 64
        : def.stage === 2
          ? 26
          : 5.5;
  const jitterW = ((hash >> 4) % 35) * (def.stage === 1 ? 0.35 : 0.9);
  const rawWeight = stageBaseW * Math.max(0.55, bulkFactor) + jitterW;
  const weightKg = def.weightKg ?? Number(Math.max(0.8, Math.min(420, rawWeight)).toFixed(1));

  const biomeInfo = BIOME_HABITAT_FLAVOR[def.biome] ?? BIOME_HABITAT_FLAVOR.HomeRowMeadows;
  const sr = getSubRouteForMonster(def.id);
  const focusNote =
    def.pedagogicalFocus ??
    sr?.pedagogicalFocus ??
    (def.keyboardFocus?.length
      ? `${def.keyboardFocus.slice(0, 6).map((k) => k.toUpperCase()).join('·')} keystrokes`
      : 'steady cadence');

  const stageNote = def.isMythical
    ? `Rarely sighted even by veteran Scribes, it resonates across ${biomeInfo.habit}.`
    : def.isBoss
      ? `Honored as an apex partner in ${biomeInfo.label}, it tests a Scribe's poise with ${focusNote}.`
      : def.evolution
        ? `Often spotted roaming ${biomeInfo.habit}, its "${def.glyph}" mark brightens as it nears evolution.`
        : `Thriving in ${biomeInfo.habit}, it responds eagerly when a Scribe types "${def.baseWord}" with crisp ${focusNote}.`;

  const cleanDesc = def.description.trim().replace(/\.$/, '');
  const dexEntry = def.dexEntry ?? `${cleanDesc}. ${stageNote}`;

  return { category, heightM, weightKg, dexEntry };
}

export function formatHeightImperial(meters: number): string {
  const totalInches = Math.round(meters * 39.3701);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${String(inches).padStart(2, '0')}"`;
}

export function formatWeightImperial(kg: number): string {
  return `${(kg * 2.20462).toFixed(1)} lbs`;
}

export interface EvolutionStageNode {
  monster: MonsterDefinition;
  stageIndex: number; // 0 = base, 1 = mid, 2 = final
  via?: {
    fromId: string;
    minLevel: number;
    condition?: string;
    isSplit?: boolean;
  };
}

export interface EvolutionFamilyGraph {
  rootId: string;
  nodes: EvolutionStageNode[];
  hasEvolution: boolean;
}

/**
 * Builds the full interactive evolution family graph for ANY Glyphkin (including pre-evolutions,
 * multi-stage linear evolutions, and starter Pristine/Accuracy split branches).
 */
export function buildEvolutionFamilyGraph(
  monsterId: string,
  allMonsters: readonly MonsterDefinition[]
): EvolutionFamilyGraph {
  const byId = new Map<string, MonsterDefinition>(allMonsters.map((m) => [m.id, m]));
  const parentOf = new Map<
    string,
    { fromId: string; minLevel: number; condition?: string; isSplit?: boolean }
  >();
  const childrenOf = new Map<
    string,
    Array<{ toId: string; minLevel: number; condition?: string; isSplit?: boolean }>
  >();

  for (const m of allMonsters) {
    if (m.evolution && byId.has(m.evolution.evolvesTo)) {
      const edge = {
        toId: m.evolution.evolvesTo,
        minLevel: m.evolution.minLevel,
        condition: m.evolution.milestone,
        isSplit: false,
      };
      if (!childrenOf.has(m.id)) childrenOf.set(m.id, []);
      childrenOf.get(m.id)!.push(edge);
      if (!parentOf.has(edge.toId)) {
        parentOf.set(edge.toId, {
          fromId: m.id,
          minLevel: edge.minLevel,
          condition: edge.condition,
          isSplit: false,
        });
      }
    }
    if (m.evolutionSplits) {
      for (const sp of m.evolutionSplits) {
        if (!byId.has(sp.evolvesTo)) continue;
        const edge = {
          toId: sp.evolvesTo,
          minLevel: sp.minLevel,
          condition: sp.condition,
          isSplit: true,
        };
        if (!childrenOf.has(m.id)) childrenOf.set(m.id, []);
        childrenOf.get(m.id)!.push(edge);
        if (!parentOf.has(edge.toId)) {
          parentOf.set(edge.toId, {
            fromId: m.id,
            minLevel: edge.minLevel,
            condition: edge.condition,
            isSplit: true,
          });
        }
      }
    }
  }

  // Walk upward to root ancestor (guarding against cycles)
  let rootId = monsterId;
  const guard = new Set<string>([rootId]);
  while (parentOf.has(rootId)) {
    const p = parentOf.get(rootId)!.fromId;
    if (guard.has(p)) break;
    guard.add(p);
    rootId = p;
  }

  const rootDef = byId.get(rootId);
  if (!rootDef) {
    return { rootId: monsterId, nodes: [], hasEvolution: false };
  }

  // BFS outward to build ordered stages
  const nodes: EvolutionStageNode[] = [];
  const visited = new Set<string>();
  const queue: Array<{ id: string; stageIndex: number; via?: EvolutionStageNode['via'] }> = [
    { id: rootId, stageIndex: 0 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (visited.has(cur.id)) continue;
    visited.add(cur.id);
    const def = byId.get(cur.id);
    if (!def) continue;
    nodes.push({ monster: def, stageIndex: cur.stageIndex, via: cur.via });

    const kids = childrenOf.get(cur.id) ?? [];
    for (const k of kids) {
      if (!visited.has(k.toId)) {
        queue.push({
          id: k.toId,
          stageIndex: cur.stageIndex + 1,
          via: {
            fromId: cur.id,
            minLevel: k.minLevel,
            condition: k.condition,
            isSplit: k.isSplit,
          },
        });
      }
    }
  }

  return {
    rootId,
    nodes,
    hasEvolution: nodes.length > 1,
  };
}

export interface ResolveEvolutionOptions {
  accuracyPct?: number;
  /** Battle avg WPM divided by player rolling baseline WPM (e.g. 1.15 = 115% baseline) */
  wpmRatio?: number;
  /** Optional Evolution Catalyst item ID applied directly by the player */
  catalystItemId?: string;
}

export interface ResolvedEvolutionTarget {
  toId: string;
  isSplit: boolean;
  condition?: string;
  consumedCatalystId?: string;
}

/**
 * Checks whether a PartyMonster is eligible to evolve right now, evaluating:
 * 1. Explicit Catalyst Stone application (can trigger matching split OR primary evolution up to 4 levels early)
 * 2. Velocity / WPM Split (when wpmRatio >= sp.wpmRatioMin)
 * 3. Pristine Bond / Accuracy Mastery Split (>= 95% accuracy or Pristine Bond)
 * 4. Standard Level-Up Evolution
 */
export function resolveEvolutionTarget(
  monster: PartyMonster,
  def: MonsterDefinition,
  opts?: ResolveEvolutionOptions
): ResolvedEvolutionTarget | null {
  const catalyst = opts?.catalystItemId;

  if (catalyst) {
    if (def.evolutionSplits?.length) {
      for (const sp of def.evolutionSplits) {
        if (sp.catalystItemId === catalyst && monster.level >= Math.max(1, sp.minLevel - 4)) {
          return {
            toId: sp.evolvesTo,
            isSplit: true,
            condition: sp.condition,
            consumedCatalystId: catalyst,
          };
        }
      }
    }
    if (
      def.evolution &&
      def.evolution.catalystItemId === catalyst &&
      monster.level >= Math.max(1, def.evolution.minLevel - 4)
    ) {
      return {
        toId: def.evolution.evolvesTo,
        isSplit: false,
        condition: def.evolution.milestone,
        consumedCatalystId: catalyst,
      };
    }
  }

  if (def.evolutionSplits?.length) {
    // Check Velocity / WPM split branches first when player achieves burst cadence
    for (const sp of def.evolutionSplits) {
      if (
        typeof sp.wpmRatioMin === 'number' &&
        opts?.wpmRatio !== undefined &&
        opts.wpmRatio >= sp.wpmRatioMin &&
        monster.level >= sp.minLevel
      ) {
        return { toId: sp.evolvesTo, isSplit: true, condition: sp.condition };
      }
    }
    // Check Pristine Bond / 95%+ Accuracy Mastery splits
    const qualifiesAccuracy =
      Boolean(monster.pristineBond) || (opts?.accuracyPct !== undefined && opts.accuracyPct >= 95);
    if (qualifiesAccuracy) {
      for (const sp of def.evolutionSplits) {
        const isAccuracyBranch =
          sp.requiresAccuracyOrPristine ?? typeof sp.wpmRatioMin !== 'number';
        if (isAccuracyBranch && monster.level >= sp.minLevel) {
          return { toId: sp.evolvesTo, isSplit: true, condition: sp.condition };
        }
      }
    }
  }

  if (def.evolution && monster.level >= def.evolution.minLevel) {
    return {
      toId: def.evolution.evolvesTo,
      isSplit: false,
      condition: def.evolution.milestone,
    };
  }
  return null;
}

/**
 * Finds the first Evolution Catalyst Stone currently in the player's satchel that can
 * immediately awaken `monster` (either a Cross-Gen upgrade or a Catalyst Split branch).
 */
export function findCatalystEvolutionTarget(
  monster: PartyMonster,
  def: MonsterDefinition,
  ownedCatalystIds: readonly string[]
): ResolvedEvolutionTarget | null {
  for (const catId of ownedCatalystIds) {
    const res = resolveEvolutionTarget(monster, def, { catalystItemId: catId });
    if (res?.consumedCatalystId) return res;
  }
  return null;
}

export interface EvolutionFamilySummary {
  maxStageDepth: number; // 1 = standalone, 2 = 2-stage, 3 = 3-stage
  hasSplit: boolean;
  isCrossGen: boolean;
}

export function getEvolutionFamilySummary(
  monsterId: string,
  allMonsters: readonly MonsterDefinition[]
): EvolutionFamilySummary {
  const graph = buildEvolutionFamilyGraph(monsterId, allMonsters);
  if (!graph.hasEvolution) {
    return { maxStageDepth: 1, hasSplit: false, isCrossGen: false };
  }
  let maxStage = 0;
  let hasSplit = false;
  let isCrossGen = false;
  for (const n of graph.nodes) {
    if (n.stageIndex > maxStage) maxStage = n.stageIndex;
    if (n.via?.isSplit) hasSplit = true;
    if (n.monster.isCrossGenEvo) isCrossGen = true;
  }
  return {
    maxStageDepth: Math.min(3, maxStage + 1),
    hasSplit,
    isCrossGen,
  };
}

/**
 * Applies an evolution cleanly to a PartyMonster and returns a rich BattleEvolutionRecord
 * for the Evolution Mini Cutscene (before/after stats, learned moves, split flag).
 */
export function applyMonsterEvolution(
  monster: PartyMonster,
  fromDef: MonsterDefinition,
  toDef: MonsterDefinition,
  partyIndex: number,
  isSplit = false
): BattleEvolutionRecord {
  const oldStats = computeMonsterStats(fromDef.baseStats, monster.level, monster.pristineBond);
  const newStats = computeMonsterStats(toDef.baseStats, monster.level, monster.pristineBond);
  const prevMoves = new Set(monster.moves);
  const nextMoves = toDef.moves.slice(0, 4);
  const learnedMoves = nextMoves.filter((mv) => !prevMoves.has(mv));

  const hpDelta = Math.max(0, newStats.maxHp - monster.maxHp);
  monster.monsterId = toDef.id;
  monster.maxHp = newStats.maxHp;
  if (monster.currentHp > 0) {
    monster.currentHp = Math.min(newStats.maxHp, monster.currentHp + hpDelta);
  }
  monster.moves = nextMoves;

  return {
    partyIndex,
    monsterUid: monster.uid,
    fromId: fromDef.id,
    toId: toDef.id,
    level: monster.level,
    isSplit,
    oldStats,
    newStats,
    learnedMoves,
    pristineBond: monster.pristineBond,
  };
}
