import type {
  AnimationFrames,
  BaseStats,
  BiomeId,
  ElementType,
  EvolutionRule,
  EvolutionSplitRule,
  MonsterDefinition,
  PaletteSwap,
} from '../../types/monster.ts';
import type { ArchetypeTag } from '../../types/traits.ts';

export const DEFAULT_ANIMATIONS: AnimationFrames = {
  idle: [0],
  attack: [1],
  hit: [2],
  happy: [3],
};

export const ELEMENT_PALETTES: Record<ElementType, PaletteSwap> = {
  Ember: {
    sourceColors: ['#ff6b2b', '#ffb830', '#c93824'],
    pristineColors: ['#38d9ff', '#b8f4ff', '#1b76d1'],
  },
  Tide: {
    sourceColors: ['#2b9eff', '#68e2e8', '#1f5ea8'],
    pristineColors: ['#ff6bd6', '#ffc2f0', '#9c2ea8'],
  },
  Volt: {
    sourceColors: ['#ffd43b', '#fff078', '#d98c00'],
    pristineColors: ['#5effa1', '#c4ffde', '#0e9e5c'],
  },
  Terra: {
    sourceColors: ['#68b849', '#b88856', '#4a7a33'],
    pristineColors: ['#f2c44d', '#fff0a8', '#b57b1b'],
  },
  Gloom: {
    sourceColors: ['#7d5fff', '#b79eff', '#3f2c8c'],
    pristineColors: ['#ff9f43', '#ffe0a3', '#b84f18'],
  },
};

export const ELEMENT_PALETTE_WORD: Record<ElementType, string> = {
  Ember: 'ember',
  Tide: 'tide',
  Volt: 'volt',
  Terra: 'terra',
  Gloom: 'gloom',
};

export interface SubRouteInfo {
  id: string;
  biome: BiomeId;
  name: string;
  pedagogicalFocus: string;
  levelBand: [number, number];
}

export const SUB_ROUTE_INFO: Record<string, SubRouteInfo> = {
  '1A': {
    id: '1A',
    biome: 'HomeRowMeadows',
    name: 'Meadows Home Trail',
    pedagogicalFocus: 'Home Row A S D F · J K L ;',
    levelBand: [2, 6],
  },
  '1B': {
    id: '1B',
    biome: 'HomeRowMeadows',
    name: 'Honeybrook Orchard',
    pedagogicalFocus: 'Index Reach G / H',
    levelBand: [3, 7],
  },
  '1C': {
    id: '1C',
    biome: 'HomeRowMeadows',
    name: 'Double-Key Terraces',
    pedagogicalFocus: 'Double Letters ll / ss / ff',
    levelBand: [4, 8],
  },
  '2A': {
    id: '2A',
    biome: 'CanopyReach',
    name: 'Sunlit Canopy Walk',
    pedagogicalFocus: 'Top Row Q–P',
    levelBand: [6, 11],
  },
  '2B': {
    id: '2B',
    biome: 'CanopyReach',
    name: 'Sunbough Gliders',
    pedagogicalFocus: 'Vowel Teams ea / ee / oa / ou',
    levelBand: [7, 11],
  },
  '2C': {
    id: '2C',
    biome: 'CanopyReach',
    name: 'Cloudvine Spires',
    pedagogicalFocus: 'Consonant Blends tr / pr / pl / tw / qu',
    levelBand: [8, 12],
  },
  '3A': {
    id: '3A',
    biome: 'SunkenCaverns',
    name: 'Crystal Pass',
    pedagogicalFocus: 'Bottom Row Z–M',
    levelBand: [10, 15],
  },
  '3B': {
    id: '3B',
    biome: 'SunkenCaverns',
    name: 'Magma Forge-Vents',
    pedagogicalFocus: 'Digraphs ch / sh / th / wh / ck',
    levelBand: [11, 15],
  },
  '3C': {
    id: '3C',
    biome: 'SunkenCaverns',
    name: 'Whispering Stalactites',
    pedagogicalFocus: 'Silent & Nasals kn / gn / mb / ng',
    levelBand: [12, 16],
  },
  '4A': {
    id: '4A',
    biome: 'TwinPeakCitadel',
    name: 'Frost Ridge Ramparts',
    pedagogicalFocus: 'Shift Capitalization',
    levelBand: [14, 19],
  },
  '4B': {
    id: '4B',
    biome: 'TwinPeakCitadel',
    name: 'Starcrest Observatory',
    pedagogicalFocus: 'Constellations & Seasons Capitals',
    levelBand: [15, 19],
  },
  '4C': {
    id: '4C',
    biome: 'TwinPeakCitadel',
    name: 'Hyphenated Causeway',
    pedagogicalFocus: 'Compound Words & Hyphens',
    levelBand: [16, 20],
  },
  '5A': {
    id: '5A',
    biome: 'ClockworkFoundry',
    name: 'Brass Causeway',
    pedagogicalFocus: 'Numbers 0–9 & Symbols',
    levelBand: [18, 23],
  },
  '5B': {
    id: '5B',
    biome: 'ClockworkFoundry',
    name: 'Logic-Gate Lab',
    pedagogicalFocus: 'Math Operators + = % / * $ . :',
    levelBand: [19, 23],
  },
  '5C': {
    id: '5C',
    biome: 'ClockworkFoundry',
    name: 'Bracket Turbine Hall',
    pedagogicalFocus: 'Code Brackets () [] {} <> _ ~',
    levelBand: [20, 24],
  },
  '6A': {
    id: '6A',
    biome: 'InkwellAbyss',
    name: 'Starlight Archive',
    pedagogicalFocus: 'Full Lexicon & Rare Bigrams',
    levelBand: [22, 27],
  },
  '6B': {
    id: '6B',
    biome: 'InkwellAbyss',
    name: 'Mirror-Tide Depths',
    pedagogicalFocus: 'Palindromes & Mirror Typing',
    levelBand: [23, 28],
  },
  '6C': {
    id: '6C',
    biome: 'InkwellAbyss',
    name: 'Affix Sanctum',
    pedagogicalFocus: 'Prefixes & Suffixes Mastery',
    levelBand: [24, 29],
  },
  '7A': {
    id: '7A',
    biome: 'CoralScriptReef',
    name: 'Lagoon Ribbon',
    pedagogicalFocus: "Contractions & Apostrophes (don't · we'll)",
    levelBand: [26, 30],
  },
  '7B': {
    id: '7B',
    biome: 'CoralScriptReef',
    name: 'Kelp-Type Atoll',
    pedagogicalFocus: 'Commas, Colons & Rhythm Clauses',
    levelBand: [28, 32],
  },
  '7C': {
    id: '7C',
    biome: 'CoralScriptReef',
    name: 'Tideglass Trench',
    pedagogicalFocus: 'Dialogue Quotes & Exclamations',
    levelBand: [30, 34],
  },
  '8A': {
    id: '8A',
    biome: 'AmberglassDunes',
    name: 'Saffron Caravan Road',
    pedagogicalFocus: 'Alternating-Hand Speed Sprints',
    levelBand: [31, 35],
  },
  '8B': {
    id: '8B',
    biome: 'AmberglassDunes',
    name: 'Mirage Glass-Basin',
    pedagogicalFocus: 'Rapid Short-Burst Combo Chains',
    levelBand: [33, 37],
  },
  '8C': {
    id: '8C',
    biome: 'AmberglassDunes',
    name: 'Sunserif Canyon',
    pedagogicalFocus: 'Pinky & Ring-Finger Endurance',
    levelBand: [35, 39],
  },
  '9A': {
    id: '9A',
    biome: 'VerdantScriptorium',
    name: 'Calligraphy Terraces',
    pedagogicalFocus: 'Two-Word Phrases & Spacebar Cadence',
    levelBand: [36, 40],
  },
  '9B': {
    id: '9B',
    biome: 'VerdantScriptorium',
    name: 'Whisper-Bamboo Hollow',
    pedagogicalFocus: 'Literary & Botanical Vocabulary',
    levelBand: [38, 42],
  },
  '9C': {
    id: '9C',
    biome: 'VerdantScriptorium',
    name: 'Folio Conservatory',
    pedagogicalFocus: 'Precision Long-Word Mastery (9–14 Chars)',
    levelBand: [40, 44],
  },
  '10A': {
    id: '10A',
    biome: 'PrismaticSpire',
    name: 'Rainbow Causeway',
    pedagogicalFocus: 'Mixed-Case & Code-Prose Synthesis',
    levelBand: [41, 45],
  },
  '10B': {
    id: '10B',
    biome: 'PrismaticSpire',
    name: 'Zenith Cloudwalk',
    pedagogicalFocus: 'Tricky Bigrams & Homophones',
    levelBand: [43, 47],
  },
  '10C': {
    id: '10C',
    biome: 'PrismaticSpire',
    name: 'Refraction Summit',
    pedagogicalFocus: 'Grandmaster Marathon Chants',
    levelBand: [45, 50],
  },
};

export function buildVisualPrompt(
  name: string,
  silhouette: string,
  glyph: string,
  element: ElementType
): string {
  const elLabel = ELEMENT_PALETTE_WORD[element];
  return (
    `A professional 2x2 sprite sheet of a single fantasy creature named ${name}, ` +
    `${silhouette}, on a solid flat magenta background (#FF00FF). ` +
    `Crisp 16-bit retro pixel art monster-catcher style matching Ashkit, vibrant ${elLabel} palette, ` +
    `clean 1px dark charcoal (#1C222D) outer outline, no drop shadows, no text, no dividing grid lines. ` +
    `Facing left in 3/4 battle perspective. Exactly four evenly spaced distinct poses in a 2x2 grid with full creature inside margins: ` +
    `Top-Left: Neutral idle stance with '${glyph}' motif visible. ` +
    `Top-Right: Dynamic forward attack lunge with elemental sparks. ` +
    `Bottom-Left: Flinching hit recoil with squinted eyes. ` +
    `Bottom-Right: Happy victory pose. Crisp integer pixel art, strictly 2x2 grid.`
  );
}

export function buildCryPrompt(soundDesc: string, fierce = false): string {
  const suffix = fierce
    ? 'fierce fantasy monster cry, dry studio recording, no music.'
    : 'cute fantasy monster cry, dry studio recording, no music.';
  const clean = soundDesc.replace(/[.,\s]+$/, '');
  const full = `${clean}, ${suffix}`;
  if (full.length >= 160) {
    throw new Error(`cryPrompt exceeds 159 chars (${full.length}): ${full}`);
  }
  return full;
}

export interface LexidexSeed {
  dex: number;
  name: string;
  element: ElementType;
  biome: BiomeId;
  subRoute?: string;
  keyboardFocus: string[];
  glyph: string;
  baseWord: string;
  description: string;
  silhouette: string;
  cry: string;
  fierceCry?: boolean;
  evolutionLine: string;
  stage: 1 | 2 | 3;
  isSolo?: boolean;
  isStarter?: boolean;
  isBoss?: boolean;
  isAlphaWarden?: boolean;
  isAscensionAce?: boolean;
  isMythical?: boolean;
  isCrossGenEvo?: boolean;
  mvp?: boolean;
  baseStats: BaseStats;
  poisePips: number;
  archetypeTags: ArchetypeTag[];
  draftCost: number;
  pristineTrait: string;
  moves: [string, string, string, string];
  wildLevelBand?: [number, number];
  evolution?: EvolutionRule;
  evolutionSplits?: EvolutionSplitRule[];
  paletteSwap?: PaletteSwap;
}

export function formatMonsterId(dex: number): string {
  return `gk_${String(dex).padStart(3, '0')}`;
}

export function buildMonster(seed: LexidexSeed): MonsterDefinition {
  const sr = seed.subRoute ? SUB_ROUTE_INFO[seed.subRoute] : undefined;
  const def: MonsterDefinition = {
    id: formatMonsterId(seed.dex),
    dexNumber: seed.dex,
    name: seed.name,
    element: seed.element,
    biome: seed.biome,
    ...(sr
      ? {
          subRoute: sr.id,
          subRouteName: sr.name,
          pedagogicalFocus: sr.pedagogicalFocus,
        }
      : {}),
    keyboardFocus: seed.keyboardFocus,
    glyph: seed.glyph,
    baseWord: seed.baseWord,
    description: seed.description,
    evolutionLine: seed.evolutionLine,
    stage: seed.stage,
    isSolo: seed.isSolo ?? false,
    isStarter: seed.isStarter ?? false,
    isBoss: seed.isBoss ?? false,
    ...(seed.isAlphaWarden ? { isAlphaWarden: true } : {}),
    ...(seed.isAscensionAce ? { isAscensionAce: true } : {}),
    isMythical: seed.isMythical ?? false,
    ...(seed.isCrossGenEvo ? { isCrossGenEvo: true } : {}),
    mvp: seed.mvp ?? false,
    baseStats: seed.baseStats,
    poisePips: seed.poisePips,
    archetypeTags: seed.archetypeTags,
    draftCost: seed.draftCost,
    pristineTrait: seed.pristineTrait,
    moves: [...seed.moves],
    wildLevelBand: seed.wildLevelBand ?? sr?.levelBand ?? [2, 4],
    ...(seed.evolution ? { evolution: seed.evolution } : {}),
    ...(seed.evolutionSplits ? { evolutionSplits: seed.evolutionSplits } : {}),
    visualPrompt: buildVisualPrompt(seed.name, seed.silhouette, seed.glyph, seed.element),
    cryPrompt: buildCryPrompt(seed.cry, seed.fierceCry ?? Boolean(seed.isBoss || seed.isMythical)),
    anchor: false,
    paletteSwap: seed.paletteSwap ?? ELEMENT_PALETTES[seed.element],
    animations: { ...DEFAULT_ANIMATIONS },
  };
  return def;
}

export function enrichLegacySubRoute(
  monsters: MonsterDefinition[],
  subRouteId: string
): MonsterDefinition[] {
  const sr = SUB_ROUTE_INFO[subRouteId];
  return monsters.map((m) => ({
    ...m,
    subRoute: sr.id,
    subRouteName: sr.name,
    pedagogicalFocus: sr.pedagogicalFocus,
  }));
}
