import type { BiomeId, BiomeSpawnEntry, BiomeSpawnTable } from '../types';
import { SUB_ROUTE_BY_ID, type SubRouteId } from './subRoutes';

export interface BiomeMetadata {
  id: BiomeId;
  actIndex: number;
  name: string;
  keyboardFocusLabel: string;
  wordPackId: string;
  battleBackdropKey: string;
  battleBackdropPath: string;
  trailBackdropKey: string;
  trailBackdropPath: string;
  exploreMusicTrack: string;
  bossId: string;
  bossName: string;
  accentHex: string;
  levelBand: [number, number];
}

export type ContinentId = 'mainland' | 'archipelago';

export const MAINLAND_BIOME_ORDER: BiomeId[] = [
  'HomeRowMeadows',
  'CanopyReach',
  'SunkenCaverns',
  'TwinPeakCitadel',
  'ClockworkFoundry',
  'InkwellAbyss',
];

export const ARCHIPELAGO_BIOME_ORDER: BiomeId[] = [
  'CoralScriptReef',
  'AmberglassDunes',
  'VerdantScriptorium',
  'PrismaticSpire',
];

export const BIOME_ORDER: BiomeId[] = [
  ...MAINLAND_BIOME_ORDER,
  ...ARCHIPELAGO_BIOME_ORDER,
];

export function getContinentForBiome(biome: BiomeId): ContinentId {
  return ARCHIPELAGO_BIOME_ORDER.includes(biome) ? 'archipelago' : 'mainland';
}

export const BIOME_METADATA: Record<BiomeId, BiomeMetadata> = {
  HomeRowMeadows: {
    id: 'HomeRowMeadows',
    actIndex: 1,
    name: 'Home-Row Meadows',
    keyboardFocusLabel: 'A S D F · J K L ;',
    wordPackId: 'home_row',
    battleBackdropKey: 'bg_home_row_battle',
    battleBackdropPath: './assets/backgrounds/home_row_meadows_battle.webp',
    trailBackdropKey: 'trail_home_row',
    trailBackdropPath: './assets/backgrounds/home_row_meadows_battle.webp',
    exploreMusicTrack: 'sanctuary_meadows',
    bossId: 'gk_106',
    bossName: 'Typorex',
    accentHex: '#65c957',
    levelBand: [2, 8],
  },
  CanopyReach: {
    id: 'CanopyReach',
    actIndex: 2,
    name: 'Canopy Reach',
    keyboardFocusLabel: 'Top Row Q–P',
    wordPackId: 'top_row',
    battleBackdropKey: 'bg_canopy_reach_battle',
    battleBackdropPath: './assets/backgrounds/canopy_reach_battle.webp',
    trailBackdropKey: 'trail_canopy_reach',
    trailBackdropPath: './assets/backgrounds/canopy_reach_trail.webp',
    exploreMusicTrack: 'canopy_reach',
    bossId: 'gk_107',
    bossName: 'Vanegriff',
    accentHex: '#4cc3ff',
    levelBand: [6, 12],
  },
  SunkenCaverns: {
    id: 'SunkenCaverns',
    actIndex: 3,
    name: 'Sunken Caverns',
    keyboardFocusLabel: 'Bottom Row Z–M',
    wordPackId: 'bottom_row',
    battleBackdropKey: 'bg_sunken_caverns_battle',
    battleBackdropPath: './assets/backgrounds/sunken_caverns_battle.webp',
    trailBackdropKey: 'trail_sunken_caverns',
    trailBackdropPath: './assets/backgrounds/sunken_caverns_trail.webp',
    exploreMusicTrack: 'sunken_caverns',
    bossId: 'gk_108',
    bossName: 'Jackwyrm',
    accentHex: '#ff8a3d',
    levelBand: [10, 16],
  },
  TwinPeakCitadel: {
    id: 'TwinPeakCitadel',
    actIndex: 4,
    name: 'Twin-Peak Citadel',
    keyboardFocusLabel: 'Shift Capitalization',
    wordPackId: 'shift_caps',
    battleBackdropKey: 'bg_twin_peak_battle',
    battleBackdropPath: './assets/backgrounds/twin_peak_citadel_battle.webp',
    trailBackdropKey: 'trail_twin_peak',
    trailBackdropPath: './assets/backgrounds/twin_peak_citadel_trail.webp',
    exploreMusicTrack: 'citadel_foundry',
    bossId: 'gk_109',
    bossName: 'Sceptrion',
    accentHex: '#ffe04d',
    levelBand: [14, 20],
  },
  ClockworkFoundry: {
    id: 'ClockworkFoundry',
    actIndex: 5,
    name: 'Clockwork Foundry',
    keyboardFocusLabel: 'Numbers 0–9 & Symbols',
    wordPackId: 'foundry_symbols',
    battleBackdropKey: 'bg_clockwork_foundry_battle',
    battleBackdropPath: './assets/backgrounds/clockwork_foundry_battle.webp',
    trailBackdropKey: 'trail_clockwork_foundry',
    trailBackdropPath: './assets/backgrounds/clockwork_foundry_trail.webp',
    exploreMusicTrack: 'citadel_foundry',
    bossId: 'gk_110',
    bossName: 'Clocktitan',
    accentHex: '#f7b538',
    levelBand: [18, 24],
  },
  InkwellAbyss: {
    id: 'InkwellAbyss',
    actIndex: 6,
    name: 'The Inkwell Abyss',
    keyboardFocusLabel: 'Full Lexicon & Rare Bigrams',
    wordPackId: 'inkwell_lexicon',
    battleBackdropKey: 'bg_inkwell_abyss_battle',
    battleBackdropPath: './assets/backgrounds/inkwell_abyss_battle.webp',
    trailBackdropKey: 'trail_inkwell_abyss',
    trailBackdropPath: './assets/backgrounds/inkwell_abyss_trail.webp',
    exploreMusicTrack: 'inkwell_abyss',
    bossId: 'gk_111',
    bossName: 'Inkraken',
    accentHex: '#a78bfa',
    levelBand: [22, 30],
  },
  CoralScriptReef: {
    id: 'CoralScriptReef',
    actIndex: 7,
    name: 'Coral-Script Reef',
    keyboardFocusLabel: 'Punctuation & Contractions',
    wordPackId: 'coral_punctuation',
    battleBackdropKey: 'bg_coral_script_reef_battle',
    battleBackdropPath: './assets/backgrounds/coral_script_reef_battle.webp',
    trailBackdropKey: 'trail_coral_script_reef',
    trailBackdropPath: './assets/backgrounds/coral_script_reef_trail.webp',
    exploreMusicTrack: 'coral_script_reef',
    bossId: 'gk_545',
    bossName: 'Pelaglyph',
    accentHex: '#2dd4bf',
    levelBand: [26, 34],
  },
  AmberglassDunes: {
    id: 'AmberglassDunes',
    actIndex: 8,
    name: 'Amberglass Dunes',
    keyboardFocusLabel: 'Burst Speed & Hand Balance',
    wordPackId: 'amber_velocity',
    battleBackdropKey: 'bg_amberglass_dunes_battle',
    battleBackdropPath: './assets/backgrounds/amberglass_dunes_battle.webp',
    trailBackdropKey: 'trail_amberglass_dunes',
    trailBackdropPath: './assets/backgrounds/amberglass_dunes_trail.webp',
    exploreMusicTrack: 'amberglass_dunes',
    bossId: 'gk_546',
    bossName: 'Soliserif',
    accentHex: '#fb923c',
    levelBand: [31, 39],
  },
  VerdantScriptorium: {
    id: 'VerdantScriptorium',
    actIndex: 9,
    name: 'Verdant Scriptorium',
    keyboardFocusLabel: 'Multi-Word Phrases & Vocabulary',
    wordPackId: 'verdant_phrases',
    battleBackdropKey: 'bg_verdant_scriptorium_battle',
    battleBackdropPath: './assets/backgrounds/verdant_scriptorium_battle.webp',
    trailBackdropKey: 'trail_verdant_scriptorium',
    trailBackdropPath: './assets/backgrounds/verdant_scriptorium_trail.webp',
    exploreMusicTrack: 'verdant_scriptorium',
    bossId: 'gk_547',
    bossName: 'Sylvascript',
    accentHex: '#4ade80',
    levelBand: [36, 44],
  },
  PrismaticSpire: {
    id: 'PrismaticSpire',
    actIndex: 10,
    name: 'The Prismatic Spire',
    keyboardFocusLabel: 'Grandmaster Synthesis',
    wordPackId: 'prismatic_grandmaster',
    battleBackdropKey: 'bg_prismatic_spire_battle',
    battleBackdropPath: './assets/backgrounds/prismatic_spire_battle.webp',
    trailBackdropKey: 'trail_prismatic_spire',
    trailBackdropPath: './assets/backgrounds/prismatic_spire_trail.webp',
    exploreMusicTrack: 'prismatic_spire',
    bossId: 'gk_548',
    bossName: 'Prismaxis',
    accentHex: '#f472b6',
    levelBand: [41, 50],
  },
};

export function getBiomeByActIndex(actIndex: number): BiomeMetadata {
  const clamped = (Math.max(1, actIndex) - 1) % BIOME_ORDER.length;
  return BIOME_METADATA[BIOME_ORDER[clamped]];
}

export const ENDGAME_MYTHICAL_IDS: string[] = [
  'gk_112',
  'gk_113',
  'gk_114',
  'gk_115',
  'gk_116',
  'gk_117',
  'gk_118',
  'gk_119',
  'gk_120',
  'gk_343',
  'gk_344',
  'gk_345',
  'gk_346',
  'gk_347',
  'gk_348',
  'gk_349',
  'gk_350',
  'gk_351',
  'gk_352',
  'gk_353',
  'gk_354',
  'gk_355',
  'gk_356',
  'gk_357',
  'gk_358',
  'gk_359',
  'gk_360',
  'gk_557',
  'gk_558',
  'gk_559',
  'gk_560',
];

export const ARCHIPELAGO_MYTHICAL_IDS: string[] = [
  'gk_557',
  'gk_558',
  'gk_559',
  'gk_560',
];

export const ALPHA_WARDEN_IDS: string[] = [
  'gk_325',
  'gk_326',
  'gk_327',
  'gk_328',
  'gk_329',
  'gk_330',
  'gk_331',
  'gk_332',
  'gk_333',
  'gk_334',
  'gk_335',
  'gk_336',
  'gk_549',
  'gk_550',
  'gk_551',
  'gk_552',
  'gk_553',
  'gk_554',
  'gk_555',
  'gk_556',
];

export const ASCENSION_ACE_IDS: string[] = [
  'gk_337',
  'gk_338',
  'gk_339',
  'gk_340',
  'gk_341',
  'gk_342',
];

function buildSubRouteWildSpawns(
  subRouteId: SubRouteId,
  baseWeight = 12
): BiomeSpawnEntry[] {
  const sr = SUB_ROUTE_BY_ID[subRouteId];
  const [minLv, maxLv] = sr.levelBand;
  const midLv = Math.floor((minLv + maxLv) / 2);
  return sr.wildIds.map((monsterId, idx) => {
    const isEarly = idx < 12 ? idx % 2 === 0 : idx < 14;
    return {
      monsterId,
      weight: isEarly ? baseWeight + 2 : baseWeight,
      minLevel: isEarly ? minLv : Math.min(maxLv, midLv),
      maxLevel: isEarly ? Math.max(minLv, midLv) : maxLv,
      zone: isEarly ? 'west' : 'east',
    };
  });
}

export const DEFAULT_BIOME_SPAWNS: Record<BiomeId, BiomeSpawnEntry[]> = {
  HomeRowMeadows: [
    // 1A West Clearing (A S D F): Lv. 2–4
    { monsterId: 'gk_010', weight: 18, minLevel: 2, maxLevel: 4, zone: 'west' },
    { monsterId: 'gk_012', weight: 16, minLevel: 2, maxLevel: 4, zone: 'west' },
    { monsterId: 'gk_014', weight: 16, minLevel: 2, maxLevel: 4, zone: 'west' },
    { monsterId: 'gk_018', weight: 14, minLevel: 2, maxLevel: 4, zone: 'west' },
    { monsterId: 'gk_020', weight: 12, minLevel: 2, maxLevel: 4, zone: 'west' },
    { monsterId: 'gk_022', weight: 12, minLevel: 3, maxLevel: 4, zone: 'west' },
    { monsterId: 'gk_023', weight: 12, minLevel: 3, maxLevel: 4, zone: 'west' },
    // 1A East Trail (J K L ;): Lv. 4–6
    { monsterId: 'gk_016', weight: 14, minLevel: 4, maxLevel: 5, zone: 'east' },
    { monsterId: 'gk_011', weight: 12, minLevel: 4, maxLevel: 6, zone: 'east' },
    { monsterId: 'gk_013', weight: 12, minLevel: 4, maxLevel: 6, zone: 'east' },
    { monsterId: 'gk_015', weight: 12, minLevel: 4, maxLevel: 6, zone: 'east' },
    { monsterId: 'gk_017', weight: 12, minLevel: 5, maxLevel: 6, zone: 'east' },
    { monsterId: 'gk_019', weight: 10, minLevel: 5, maxLevel: 6, zone: 'east' },
    { monsterId: 'gk_021', weight: 10, minLevel: 5, maxLevel: 6, zone: 'east' },
    { monsterId: 'gk_024', weight: 9, minLevel: 5, maxLevel: 6, zone: 'east' },
    { monsterId: 'gk_025', weight: 9, minLevel: 5, maxLevel: 6, zone: 'east' },
    // 1B Honeybrook Orchard + 1C Double-Key Terraces
    ...buildSubRouteWildSpawns('1B', 11),
    ...buildSubRouteWildSpawns('1C', 10),
    // Scribe Master Boss Gate: Lv. 8
    { monsterId: 'gk_106', weight: 100, minLevel: 8, maxLevel: 8, zone: 'boss' },
  ],
  CanopyReach: [
    // 2A Sunlit Canopy Walk
    { monsterId: 'gk_026', weight: 16, minLevel: 6, maxLevel: 8, zone: 'west' },
    { monsterId: 'gk_028', weight: 16, minLevel: 6, maxLevel: 8, zone: 'west' },
    { monsterId: 'gk_030', weight: 15, minLevel: 6, maxLevel: 8, zone: 'west' },
    { monsterId: 'gk_032', weight: 15, minLevel: 6, maxLevel: 8, zone: 'west' },
    { monsterId: 'gk_034', weight: 14, minLevel: 7, maxLevel: 9, zone: 'west' },
    { monsterId: 'gk_036', weight: 12, minLevel: 7, maxLevel: 9, zone: 'west' },
    { monsterId: 'gk_038', weight: 12, minLevel: 7, maxLevel: 9, zone: 'west' },
    { monsterId: 'gk_027', weight: 12, minLevel: 8, maxLevel: 10, zone: 'east' },
    { monsterId: 'gk_029', weight: 12, minLevel: 8, maxLevel: 10, zone: 'east' },
    { monsterId: 'gk_031', weight: 12, minLevel: 8, maxLevel: 10, zone: 'east' },
    { monsterId: 'gk_033', weight: 12, minLevel: 8, maxLevel: 10, zone: 'east' },
    { monsterId: 'gk_035', weight: 11, minLevel: 9, maxLevel: 11, zone: 'east' },
    { monsterId: 'gk_037', weight: 11, minLevel: 9, maxLevel: 11, zone: 'east' },
    { monsterId: 'gk_039', weight: 10, minLevel: 9, maxLevel: 11, zone: 'east' },
    { monsterId: 'gk_040', weight: 10, minLevel: 9, maxLevel: 11, zone: 'east' },
    { monsterId: 'gk_041', weight: 10, minLevel: 9, maxLevel: 11, zone: 'east' },
    // 2B Sunbough Gliders + 2C Cloudvine Spires
    ...buildSubRouteWildSpawns('2B', 11),
    ...buildSubRouteWildSpawns('2C', 10),
    { monsterId: 'gk_107', weight: 100, minLevel: 12, maxLevel: 12, zone: 'boss' },
  ],
  SunkenCaverns: [
    // 3A Crystal Pass
    { monsterId: 'gk_042', weight: 15, minLevel: 10, maxLevel: 12, zone: 'west' },
    { monsterId: 'gk_045', weight: 15, minLevel: 10, maxLevel: 12, zone: 'west' },
    { monsterId: 'gk_047', weight: 15, minLevel: 10, maxLevel: 12, zone: 'west' },
    { monsterId: 'gk_049', weight: 14, minLevel: 10, maxLevel: 12, zone: 'west' },
    { monsterId: 'gk_051', weight: 14, minLevel: 11, maxLevel: 13, zone: 'west' },
    { monsterId: 'gk_053', weight: 14, minLevel: 11, maxLevel: 13, zone: 'west' },
    { monsterId: 'gk_055', weight: 13, minLevel: 11, maxLevel: 13, zone: 'west' },
    { monsterId: 'gk_043', weight: 12, minLevel: 12, maxLevel: 14, zone: 'east' },
    { monsterId: 'gk_044', weight: 10, minLevel: 13, maxLevel: 15, zone: 'east' },
    { monsterId: 'gk_046', weight: 12, minLevel: 12, maxLevel: 14, zone: 'east' },
    { monsterId: 'gk_048', weight: 12, minLevel: 12, maxLevel: 14, zone: 'east' },
    { monsterId: 'gk_050', weight: 11, minLevel: 12, maxLevel: 14, zone: 'east' },
    { monsterId: 'gk_052', weight: 11, minLevel: 13, maxLevel: 15, zone: 'east' },
    { monsterId: 'gk_054', weight: 11, minLevel: 13, maxLevel: 15, zone: 'east' },
    { monsterId: 'gk_056', weight: 11, minLevel: 13, maxLevel: 15, zone: 'east' },
    { monsterId: 'gk_057', weight: 10, minLevel: 14, maxLevel: 15, zone: 'east' },
    // 3B Magma Forge-Vents + 3C Whispering Stalactites
    ...buildSubRouteWildSpawns('3B', 11),
    ...buildSubRouteWildSpawns('3C', 10),
    { monsterId: 'gk_108', weight: 100, minLevel: 16, maxLevel: 16, zone: 'boss' },
  ],
  TwinPeakCitadel: [
    // 4A Frost Ridge Ramparts
    { monsterId: 'gk_058', weight: 15, minLevel: 14, maxLevel: 16, zone: 'west' },
    { monsterId: 'gk_060', weight: 15, minLevel: 14, maxLevel: 16, zone: 'west' },
    { monsterId: 'gk_062', weight: 15, minLevel: 14, maxLevel: 16, zone: 'west' },
    { monsterId: 'gk_064', weight: 14, minLevel: 14, maxLevel: 16, zone: 'west' },
    { monsterId: 'gk_066', weight: 14, minLevel: 15, maxLevel: 17, zone: 'west' },
    { monsterId: 'gk_068', weight: 14, minLevel: 15, maxLevel: 17, zone: 'west' },
    { monsterId: 'gk_070', weight: 13, minLevel: 15, maxLevel: 17, zone: 'west' },
    { monsterId: 'gk_059', weight: 12, minLevel: 16, maxLevel: 18, zone: 'east' },
    { monsterId: 'gk_061', weight: 12, minLevel: 16, maxLevel: 18, zone: 'east' },
    { monsterId: 'gk_063', weight: 12, minLevel: 16, maxLevel: 18, zone: 'east' },
    { monsterId: 'gk_065', weight: 12, minLevel: 16, maxLevel: 18, zone: 'east' },
    { monsterId: 'gk_067', weight: 11, minLevel: 17, maxLevel: 19, zone: 'east' },
    { monsterId: 'gk_069', weight: 11, minLevel: 17, maxLevel: 19, zone: 'east' },
    { monsterId: 'gk_071', weight: 10, minLevel: 17, maxLevel: 19, zone: 'east' },
    { monsterId: 'gk_072', weight: 10, minLevel: 17, maxLevel: 19, zone: 'east' },
    { monsterId: 'gk_073', weight: 10, minLevel: 17, maxLevel: 19, zone: 'east' },
    // 4B Starcrest Observatory + 4C Hyphenated Causeway
    ...buildSubRouteWildSpawns('4B', 11),
    ...buildSubRouteWildSpawns('4C', 10),
    { monsterId: 'gk_109', weight: 100, minLevel: 20, maxLevel: 20, zone: 'boss' },
  ],
  ClockworkFoundry: [
    // 5A Brass Causeway
    { monsterId: 'gk_074', weight: 13, minLevel: 18, maxLevel: 20, zone: 'west' },
    { monsterId: 'gk_075', weight: 13, minLevel: 18, maxLevel: 20, zone: 'west' },
    { monsterId: 'gk_076', weight: 13, minLevel: 18, maxLevel: 20, zone: 'west' },
    { monsterId: 'gk_077', weight: 13, minLevel: 18, maxLevel: 20, zone: 'west' },
    { monsterId: 'gk_078', weight: 12, minLevel: 19, maxLevel: 21, zone: 'west' },
    { monsterId: 'gk_079', weight: 12, minLevel: 19, maxLevel: 21, zone: 'west' },
    { monsterId: 'gk_080', weight: 12, minLevel: 19, maxLevel: 21, zone: 'west' },
    { monsterId: 'gk_081', weight: 12, minLevel: 19, maxLevel: 21, zone: 'west' },
    { monsterId: 'gk_082', weight: 13, minLevel: 20, maxLevel: 22, zone: 'east' },
    { monsterId: 'gk_083', weight: 13, minLevel: 20, maxLevel: 22, zone: 'east' },
    { monsterId: 'gk_084', weight: 13, minLevel: 20, maxLevel: 22, zone: 'east' },
    { monsterId: 'gk_085', weight: 13, minLevel: 20, maxLevel: 22, zone: 'east' },
    { monsterId: 'gk_086', weight: 12, minLevel: 21, maxLevel: 23, zone: 'east' },
    { monsterId: 'gk_087', weight: 12, minLevel: 21, maxLevel: 23, zone: 'east' },
    { monsterId: 'gk_088', weight: 12, minLevel: 21, maxLevel: 23, zone: 'east' },
    { monsterId: 'gk_089', weight: 12, minLevel: 21, maxLevel: 23, zone: 'east' },
    // 5B Logic-Gate Lab + 5C Bracket Turbine Hall
    ...buildSubRouteWildSpawns('5B', 11),
    ...buildSubRouteWildSpawns('5C', 10),
    { monsterId: 'gk_110', weight: 100, minLevel: 24, maxLevel: 24, zone: 'boss' },
  ],
  InkwellAbyss: [
    // 6A Starlight Archive
    { monsterId: 'gk_090', weight: 14, minLevel: 22, maxLevel: 24, zone: 'west' },
    { monsterId: 'gk_092', weight: 14, minLevel: 22, maxLevel: 24, zone: 'west' },
    { monsterId: 'gk_094', weight: 14, minLevel: 22, maxLevel: 24, zone: 'west' },
    { monsterId: 'gk_096', weight: 14, minLevel: 22, maxLevel: 24, zone: 'west' },
    { monsterId: 'gk_098', weight: 14, minLevel: 23, maxLevel: 25, zone: 'west' },
    { monsterId: 'gk_100', weight: 14, minLevel: 23, maxLevel: 25, zone: 'west' },
    { monsterId: 'gk_102', weight: 16, minLevel: 23, maxLevel: 25, zone: 'west' },
    { monsterId: 'gk_091', weight: 12, minLevel: 24, maxLevel: 27, zone: 'east' },
    { monsterId: 'gk_093', weight: 12, minLevel: 24, maxLevel: 27, zone: 'east' },
    { monsterId: 'gk_095', weight: 12, minLevel: 24, maxLevel: 27, zone: 'east' },
    { monsterId: 'gk_097', weight: 12, minLevel: 24, maxLevel: 27, zone: 'east' },
    { monsterId: 'gk_099', weight: 12, minLevel: 25, maxLevel: 27, zone: 'east' },
    { monsterId: 'gk_101', weight: 11, minLevel: 25, maxLevel: 27, zone: 'east' },
    { monsterId: 'gk_103', weight: 10, minLevel: 25, maxLevel: 27, zone: 'east' },
    { monsterId: 'gk_104', weight: 10, minLevel: 25, maxLevel: 27, zone: 'east' },
    { monsterId: 'gk_105', weight: 9, minLevel: 26, maxLevel: 27, zone: 'east' },
    // 6B Mirror-Tide Depths + 6C Affix Sanctum
    ...buildSubRouteWildSpawns('6B', 11),
    ...buildSubRouteWildSpawns('6C', 10),
    { monsterId: 'gk_111', weight: 100, minLevel: 28, maxLevel: 28, zone: 'boss' },
  ],
  CoralScriptReef: [
    ...buildSubRouteWildSpawns('7A', 14),
    ...buildSubRouteWildSpawns('7B', 11),
    ...buildSubRouteWildSpawns('7C', 10),
    { monsterId: 'gk_545', weight: 100, minLevel: 34, maxLevel: 34, zone: 'boss' },
  ],
  AmberglassDunes: [
    ...buildSubRouteWildSpawns('8A', 14),
    ...buildSubRouteWildSpawns('8B', 11),
    ...buildSubRouteWildSpawns('8C', 10),
    { monsterId: 'gk_546', weight: 100, minLevel: 39, maxLevel: 39, zone: 'boss' },
  ],
  VerdantScriptorium: [
    ...buildSubRouteWildSpawns('9A', 14),
    ...buildSubRouteWildSpawns('9B', 11),
    ...buildSubRouteWildSpawns('9C', 10),
    { monsterId: 'gk_547', weight: 100, minLevel: 44, maxLevel: 44, zone: 'boss' },
  ],
  PrismaticSpire: [
    ...buildSubRouteWildSpawns('10A', 14),
    ...buildSubRouteWildSpawns('10B', 11),
    ...buildSubRouteWildSpawns('10C', 10),
    { monsterId: 'gk_548', weight: 100, minLevel: 50, maxLevel: 50, zone: 'boss' },
  ],
};

export const BIOME_WORD_PACK_MAP: Record<BiomeId, string> = {
  HomeRowMeadows: 'home_row',
  CanopyReach: 'top_row',
  SunkenCaverns: 'bottom_row',
  TwinPeakCitadel: 'shift_caps',
  ClockworkFoundry: 'foundry_symbols',
  InkwellAbyss: 'inkwell_lexicon',
  CoralScriptReef: 'coral_punctuation',
  AmberglassDunes: 'amber_velocity',
  VerdantScriptorium: 'verdant_phrases',
  PrismaticSpire: 'prismatic_grandmaster',
};

export function getDefaultBiomeTable(biomeId: BiomeId): BiomeSpawnTable {
  return {
    biomeId,
    wordPackId: BIOME_WORD_PACK_MAP[biomeId] ?? 'home_row',
    spawns: DEFAULT_BIOME_SPAWNS[biomeId].map((s) => ({ ...s })),
  };
}

export const BIOME_SPAWN_TABLES: Record<BiomeId, BiomeSpawnTable> = {
  HomeRowMeadows: getDefaultBiomeTable('HomeRowMeadows'),
  CanopyReach: getDefaultBiomeTable('CanopyReach'),
  SunkenCaverns: getDefaultBiomeTable('SunkenCaverns'),
  TwinPeakCitadel: getDefaultBiomeTable('TwinPeakCitadel'),
  ClockworkFoundry: getDefaultBiomeTable('ClockworkFoundry'),
  InkwellAbyss: getDefaultBiomeTable('InkwellAbyss'),
  CoralScriptReef: getDefaultBiomeTable('CoralScriptReef'),
  AmberglassDunes: getDefaultBiomeTable('AmberglassDunes'),
  VerdantScriptorium: getDefaultBiomeTable('VerdantScriptorium'),
  PrismaticSpire: getDefaultBiomeTable('PrismaticSpire'),
};

export function getSubRouteSpawnTable(subRouteId: SubRouteId): BiomeSpawnTable {
  const sr = SUB_ROUTE_BY_ID[subRouteId];
  const [, maxLv] = sr.levelBand;
  return {
    biomeId: sr.biome,
    wordPackId: sr.wordPackId,
    spawns: [
      ...buildSubRouteWildSpawns(subRouteId, 12),
      {
        monsterId: sr.alphaWardenId,
        weight: 100,
        minLevel: maxLv + 1,
        maxLevel: maxLv + 1,
        zone: 'boss',
      },
    ],
  };
}
