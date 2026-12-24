import type { BiomeId } from '../types';

export type SubRouteId =
  | '1A'
  | '1B'
  | '1C'
  | '2A'
  | '2B'
  | '2C'
  | '3A'
  | '3B'
  | '3C'
  | '4A'
  | '4B'
  | '4C'
  | '5A'
  | '5B'
  | '5C'
  | '6A'
  | '6B'
  | '6C';

export type SubRouteSlot = 'A' | 'B' | 'C';

export interface SubRouteMetadata {
  id: SubRouteId;
  biome: BiomeId;
  actIndex: number;
  slot: SubRouteSlot;
  name: string;
  pedagogicalFocus: string;
  wordPackId: string;
  wildIds: string[];
  alphaWardenId: string;
  scribeAceId: string;
  levelBand: [number, number];
}

function rangeIds(start: number, end: number): string[] {
  const out: string[] = [];
  for (let i = start; i <= end; i++) {
    out.push(`gk_${String(i).padStart(3, '0')}`);
  }
  return out;
}

export const SUB_ROUTES: SubRouteMetadata[] = [
  // Act 1 — Home-Row Meadows
  {
    id: '1A',
    biome: 'HomeRowMeadows',
    actIndex: 1,
    slot: 'A',
    name: 'Meadows Home Trail',
    pedagogicalFocus: 'Home Row A S D F · J K L ;',
    wordPackId: 'sub_1a',
    wildIds: rangeIds(10, 25),
    alphaWardenId: 'gk_106',
    scribeAceId: 'gk_337',
    levelBand: [2, 6],
  },
  {
    id: '1B',
    biome: 'HomeRowMeadows',
    actIndex: 1,
    slot: 'B',
    name: 'Honeybrook Orchard',
    pedagogicalFocus: 'Index Reach G / H',
    wordPackId: 'sub_1b',
    wildIds: rangeIds(133, 148),
    alphaWardenId: 'gk_325',
    scribeAceId: 'gk_337',
    levelBand: [3, 7],
  },
  {
    id: '1C',
    biome: 'HomeRowMeadows',
    actIndex: 1,
    slot: 'C',
    name: 'Double-Key Terraces',
    pedagogicalFocus: 'Double Letters ll / ss / ff',
    wordPackId: 'sub_1c',
    wildIds: rangeIds(149, 164),
    alphaWardenId: 'gk_326',
    scribeAceId: 'gk_337',
    levelBand: [4, 8],
  },

  // Act 2 — Canopy Reach
  {
    id: '2A',
    biome: 'CanopyReach',
    actIndex: 2,
    slot: 'A',
    name: 'Sunlit Canopy Walk',
    pedagogicalFocus: 'Top Row Q–P',
    wordPackId: 'sub_2a',
    wildIds: rangeIds(26, 41),
    alphaWardenId: 'gk_107',
    scribeAceId: 'gk_338',
    levelBand: [6, 11],
  },
  {
    id: '2B',
    biome: 'CanopyReach',
    actIndex: 2,
    slot: 'B',
    name: 'Sunbough Gliders',
    pedagogicalFocus: 'Vowel Teams ea / ee / oa / ou',
    wordPackId: 'sub_2b',
    wildIds: rangeIds(165, 180),
    alphaWardenId: 'gk_327',
    scribeAceId: 'gk_338',
    levelBand: [7, 11],
  },
  {
    id: '2C',
    biome: 'CanopyReach',
    actIndex: 2,
    slot: 'C',
    name: 'Cloudvine Spires',
    pedagogicalFocus: 'Consonant Blends tr / pr / pl / tw / qu',
    wordPackId: 'sub_2c',
    wildIds: rangeIds(181, 196),
    alphaWardenId: 'gk_328',
    scribeAceId: 'gk_338',
    levelBand: [8, 12],
  },

  // Act 3 — Sunken Caverns
  {
    id: '3A',
    biome: 'SunkenCaverns',
    actIndex: 3,
    slot: 'A',
    name: 'Crystal Pass',
    pedagogicalFocus: 'Bottom Row Z–M',
    wordPackId: 'sub_3a',
    wildIds: rangeIds(42, 57),
    alphaWardenId: 'gk_108',
    scribeAceId: 'gk_339',
    levelBand: [10, 15],
  },
  {
    id: '3B',
    biome: 'SunkenCaverns',
    actIndex: 3,
    slot: 'B',
    name: 'Magma Forge-Vents',
    pedagogicalFocus: 'Digraphs ch / sh / th / wh / ck',
    wordPackId: 'sub_3b',
    wildIds: rangeIds(197, 212),
    alphaWardenId: 'gk_329',
    scribeAceId: 'gk_339',
    levelBand: [11, 15],
  },
  {
    id: '3C',
    biome: 'SunkenCaverns',
    actIndex: 3,
    slot: 'C',
    name: 'Whispering Stalactites',
    pedagogicalFocus: 'Silent & Nasals kn / gn / mb / ng',
    wordPackId: 'sub_3c',
    wildIds: rangeIds(213, 228),
    alphaWardenId: 'gk_330',
    scribeAceId: 'gk_339',
    levelBand: [12, 16],
  },

  // Act 4 — Twin-Peak Citadel
  {
    id: '4A',
    biome: 'TwinPeakCitadel',
    actIndex: 4,
    slot: 'A',
    name: 'Frost Ridge Ramparts',
    pedagogicalFocus: 'Shift Capitalization',
    wordPackId: 'sub_4a',
    wildIds: rangeIds(58, 73),
    alphaWardenId: 'gk_109',
    scribeAceId: 'gk_340',
    levelBand: [14, 19],
  },
  {
    id: '4B',
    biome: 'TwinPeakCitadel',
    actIndex: 4,
    slot: 'B',
    name: 'Starcrest Observatory',
    pedagogicalFocus: 'Constellations & Seasons Capitals',
    wordPackId: 'sub_4b',
    wildIds: rangeIds(229, 244),
    alphaWardenId: 'gk_331',
    scribeAceId: 'gk_340',
    levelBand: [15, 19],
  },
  {
    id: '4C',
    biome: 'TwinPeakCitadel',
    actIndex: 4,
    slot: 'C',
    name: 'Hyphenated Causeway',
    pedagogicalFocus: 'Compound Words & Hyphens',
    wordPackId: 'sub_4c',
    wildIds: rangeIds(245, 260),
    alphaWardenId: 'gk_332',
    scribeAceId: 'gk_340',
    levelBand: [16, 20],
  },

  // Act 5 — Clockwork Foundry
  {
    id: '5A',
    biome: 'ClockworkFoundry',
    actIndex: 5,
    slot: 'A',
    name: 'Brass Causeway',
    pedagogicalFocus: 'Numbers 0–9 & Symbols',
    wordPackId: 'sub_5a',
    wildIds: rangeIds(74, 89),
    alphaWardenId: 'gk_110',
    scribeAceId: 'gk_341',
    levelBand: [18, 23],
  },
  {
    id: '5B',
    biome: 'ClockworkFoundry',
    actIndex: 5,
    slot: 'B',
    name: 'Logic-Gate Lab',
    pedagogicalFocus: 'Math Operators + = % / * $ . :',
    wordPackId: 'sub_5b',
    wildIds: rangeIds(261, 276),
    alphaWardenId: 'gk_333',
    scribeAceId: 'gk_341',
    levelBand: [19, 23],
  },
  {
    id: '5C',
    biome: 'ClockworkFoundry',
    actIndex: 5,
    slot: 'C',
    name: 'Bracket Turbine Hall',
    pedagogicalFocus: 'Code Brackets () [] {} <> _ ~',
    wordPackId: 'sub_5c',
    wildIds: rangeIds(277, 292),
    alphaWardenId: 'gk_334',
    scribeAceId: 'gk_341',
    levelBand: [20, 24],
  },

  // Act 6 — The Inkwell Abyss
  {
    id: '6A',
    biome: 'InkwellAbyss',
    actIndex: 6,
    slot: 'A',
    name: 'Starlight Archive',
    pedagogicalFocus: 'Full Lexicon & Rare Bigrams',
    wordPackId: 'sub_6a',
    wildIds: rangeIds(90, 105),
    alphaWardenId: 'gk_111',
    scribeAceId: 'gk_342',
    levelBand: [22, 27],
  },
  {
    id: '6B',
    biome: 'InkwellAbyss',
    actIndex: 6,
    slot: 'B',
    name: 'Mirror-Tide Depths',
    pedagogicalFocus: 'Palindromes & Mirror Typing',
    wordPackId: 'sub_6b',
    wildIds: rangeIds(293, 308),
    alphaWardenId: 'gk_335',
    scribeAceId: 'gk_342',
    levelBand: [23, 28],
  },
  {
    id: '6C',
    biome: 'InkwellAbyss',
    actIndex: 6,
    slot: 'C',
    name: 'Affix Sanctum',
    pedagogicalFocus: 'Prefixes & Suffixes Mastery',
    wordPackId: 'sub_6c',
    wildIds: rangeIds(309, 324),
    alphaWardenId: 'gk_336',
    scribeAceId: 'gk_342',
    levelBand: [24, 29],
  },
];

export const SUB_ROUTE_ORDER: SubRouteId[] = SUB_ROUTES.map((r) => r.id);

export const SUB_ROUTE_BY_ID: Record<SubRouteId, SubRouteMetadata> = Object.fromEntries(
  SUB_ROUTES.map((r) => [r.id, r])
) as Record<SubRouteId, SubRouteMetadata>;

export function getSubRoutesForBiome(biome: BiomeId): SubRouteMetadata[] {
  return SUB_ROUTES.filter((r) => r.biome === biome);
}

export function getSubRouteForMonster(monsterId: string): SubRouteMetadata | undefined {
  return SUB_ROUTES.find(
    (r) =>
      r.wildIds.includes(monsterId) ||
      r.alphaWardenId === monsterId ||
      r.scribeAceId === monsterId
  );
}
