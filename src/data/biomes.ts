import type { BiomeId, BiomeSpawnEntry, BiomeSpawnTable } from '../types';

export const DEFAULT_BIOME_SPAWNS: Record<BiomeId, BiomeSpawnEntry[]> = {
  HomeRowMeadows: [
    // West Clearing (A S D F): Lv. 2–4
    { monsterId: 'gk_010', weight: 28, minLevel: 2, maxLevel: 4, zone: 'west' }, // Saladon
    { monsterId: 'gk_012', weight: 22, minLevel: 2, maxLevel: 4, zone: 'west' }, // Glassimp
    { monsterId: 'gk_014', weight: 22, minLevel: 2, maxLevel: 4, zone: 'west' }, // Flaglet
    { monsterId: 'gk_018', weight: 16, minLevel: 2, maxLevel: 4, zone: 'west' }, // Deskup
    { monsterId: 'gk_022', weight: 12, minLevel: 3, maxLevel: 4, zone: 'west' }, // Dashkit
    // East Trail (J K L ;): Lv. 4–6
    { monsterId: 'gk_016', weight: 20, minLevel: 4, maxLevel: 5, zone: 'east' }, // Lamplin
    { monsterId: 'gk_011', weight: 16, minLevel: 4, maxLevel: 6, zone: 'east' }, // Salsaur
    { monsterId: 'gk_013', weight: 14, minLevel: 4, maxLevel: 6, zone: 'east' }, // Juggadon
    { monsterId: 'gk_015', weight: 14, minLevel: 4, maxLevel: 6, zone: 'east' }, // Bannerix
    { monsterId: 'gk_017', weight: 14, minLevel: 5, maxLevel: 6, zone: 'east' }, // Torchon
    { monsterId: 'gk_019', weight: 12, minLevel: 5, maxLevel: 6, zone: 'east' }, // Shelfang
    { monsterId: 'gk_025', weight: 10, minLevel: 5, maxLevel: 6, zone: 'east' }, // Halfwisp
    // Scribe Master Boss Gate: Lv. 8
    { monsterId: 'gk_106', weight: 100, minLevel: 8, maxLevel: 8, zone: 'boss' }, // Typorex
  ],
  CanopyReach: [
    { monsterId: 'gk_026', weight: 25, minLevel: 7, maxLevel: 10, zone: 'west' },
    { monsterId: 'gk_028', weight: 25, minLevel: 7, maxLevel: 10, zone: 'west' },
    { monsterId: 'gk_107', weight: 100, minLevel: 12, maxLevel: 12, zone: 'boss' },
  ],
  SunkenCaverns: [
    { monsterId: 'gk_042', weight: 25, minLevel: 11, maxLevel: 14, zone: 'west' },
    { monsterId: 'gk_108', weight: 100, minLevel: 16, maxLevel: 16, zone: 'boss' },
  ],
  TwinPeakCitadel: [
    { monsterId: 'gk_058', weight: 25, minLevel: 15, maxLevel: 18, zone: 'west' },
    { monsterId: 'gk_109', weight: 100, minLevel: 20, maxLevel: 20, zone: 'boss' },
  ],
  ClockworkFoundry: [
    { monsterId: 'gk_074', weight: 25, minLevel: 19, maxLevel: 22, zone: 'west' },
    { monsterId: 'gk_110', weight: 100, minLevel: 24, maxLevel: 24, zone: 'boss' },
  ],
  InkwellAbyss: [
    { monsterId: 'gk_090', weight: 25, minLevel: 23, maxLevel: 27, zone: 'west' },
    { monsterId: 'gk_111', weight: 100, minLevel: 28, maxLevel: 28, zone: 'boss' },
  ],
};

export const BIOME_WORD_PACK_MAP: Record<BiomeId, string> = {
  HomeRowMeadows: 'home_row',
  CanopyReach: 'top_row',
  SunkenCaverns: 'bottom_row',
  TwinPeakCitadel: 'shift_caps',
  ClockworkFoundry: 'foundry_symbols',
  InkwellAbyss: 'home_plus_vowels',
};

export function getDefaultBiomeTable(biomeId: BiomeId): BiomeSpawnTable {
  return {
    biomeId,
    wordPackId: BIOME_WORD_PACK_MAP[biomeId] ?? 'home_row',
    spawns: DEFAULT_BIOME_SPAWNS[biomeId].map((s) => ({ ...s })),
  };
}
