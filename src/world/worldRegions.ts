import type { BiomeId, BiomeSpawnEntry, MonsterDefinition, PlayerSaveData } from '../types';
import { ARCHIPELAGO_MYTHICAL_IDS, BIOME_ORDER, ENDGAME_MYTHICAL_IDS } from '../data/biomes';
import { MAX_LEVEL } from '../combat/formulas';
import { getSubRoutesForBiome } from '../data/subRoutes';
import type { MusicTrackId } from '../audio/soundManager';
import { EXTERIOR_WORLD_SCALE } from './walkability';
import {
  ARCHIPELAGO_BIOME_MAP_PATHS,
  ARCHIPELAGO_OUTPOST_MAP_PATHS,
  ARCHIPELAGO_ROUTE_MAP_PATHS,
  ARCHIPELAGO_ROUTE_ORDER,
  ARCHIPELAGO_TOWN_CONNECTIONS,
  ARCHIPELAGO_TOWN_ORDER,
  RAW_ARCHIPELAGO_OUTPOSTS,
  RAW_ARCHIPELAGO_REGIONS,
  RAW_ARCHIPELAGO_ROUTES,
  WORLD_ARCHIPELAGO_MAP_KEY,
  WORLD_ARCHIPELAGO_MAP_PATH,
  type ArchipelagoOutpostTownId,
  type ArchipelagoRouteId,
} from './archipelagoRegions';

export {
  ARCHIPELAGO_ROUTE_ORDER,
  ARCHIPELAGO_TOWN_CONNECTIONS,
  ARCHIPELAGO_TOWN_ORDER,
  WORLD_ARCHIPELAGO_MAP_KEY,
  WORLD_ARCHIPELAGO_MAP_PATH,
};

// True Pokémon-scale outdoor maps (1600x900 artwork rendered at 1.5x = 2400x1350 world space -> 2.25x area!)
export const REGION_W = Math.round(1600 * EXTERIOR_WORLD_SCALE); // 2400
export const REGION_H = Math.round(900 * EXTERIOR_WORLD_SCALE);  // 1350
export const INTERIOR_W = 1280;
export const INTERIOR_H = 720;

export const WORLD_REGION_MAP_KEY = 'world_region_map';
export const WORLD_REGION_MAP_PATH = './assets/world/world_region_map.webp';
export const GYM_INTERIOR_KEY = 'ow_gym_interior';
export const GYM_INTERIOR_PATH = './assets/world/gym_interior.webp';
export const DOJO_INTERIOR_KEY = 'ow_dojo_interior';
export const DOJO_INTERIOR_PATH = './assets/world/dojo_interior.webp';

export type OutpostTownId =
  | 'Town_Millbrook'
  | 'Town_Sunbough'
  | 'Town_LanternHollow'
  | 'Town_Snowcrest'
  | 'Town_Steamport'
  | 'Town_Starwatch'
  | ArchipelagoOutpostTownId;

export type WildernessRouteId =
  | 'Route1_WhisperingPath'
  | 'Route1B_Cloverstream'
  | 'Route2_Galebridge'
  | 'Route2B_Cloudvine'
  | 'Route3_CrystalPass'
  | 'Route3B_GlowstoneGorge'
  | 'Route4_FrostRidge'
  | 'Route4B_GlacierSwitchback'
  | 'Route5_BrassCauseway'
  | 'Route5B_PistonViaduct'
  | 'Route6_StarlightRoad'
  | 'Route6B_NebulaAscent'
  | ArchipelagoRouteId;

export type TownMapId = BiomeId | OutpostTownId;
export type OverworldMapId = TownMapId | WildernessRouteId;

export const BIOME_OVERWORLD_MAP_PATHS: Record<BiomeId, { key: string; path: string }> = {
  HomeRowMeadows: { key: 'ow_map_HomeRowMeadows', path: './assets/world/map_home_row_meadows.webp' },
  CanopyReach: { key: 'ow_map_CanopyReach', path: './assets/world/map_canopy_reach.webp' },
  SunkenCaverns: { key: 'ow_map_SunkenCaverns', path: './assets/world/map_sunken_caverns.webp' },
  TwinPeakCitadel: { key: 'ow_map_TwinPeakCitadel', path: './assets/world/map_twin_peak_citadel.webp' },
  ClockworkFoundry: { key: 'ow_map_ClockworkFoundry', path: './assets/world/map_clockwork_foundry.webp' },
  InkwellAbyss: { key: 'ow_map_InkwellAbyss', path: './assets/world/map_inkwell_abyss.webp' },
  ...ARCHIPELAGO_BIOME_MAP_PATHS,
};

export const OUTPOST_OVERWORLD_MAP_PATHS: Record<OutpostTownId, { key: string; path: string }> = {
  Town_Millbrook: { key: 'ow_map_Town_Millbrook', path: './assets/world/town_millbrook.webp' },
  Town_Sunbough: { key: 'ow_map_Town_Sunbough', path: './assets/world/town_sunbough.webp' },
  Town_LanternHollow: { key: 'ow_map_Town_LanternHollow', path: './assets/world/town_lantern_hollow.webp' },
  Town_Snowcrest: { key: 'ow_map_Town_Snowcrest', path: './assets/world/town_snowcrest.webp' },
  Town_Steamport: { key: 'ow_map_Town_Steamport', path: './assets/world/town_steamport.webp' },
  Town_Starwatch: { key: 'ow_map_Town_Starwatch', path: './assets/world/town_starwatch.webp' },
  ...ARCHIPELAGO_OUTPOST_MAP_PATHS,
};

export const ROUTE_OVERWORLD_MAP_PATHS: Record<WildernessRouteId, { key: string; path: string }> = {
  Route1_WhisperingPath: { key: 'ow_map_Route1_WhisperingPath', path: './assets/world/route1_whispering_path.webp' },
  Route1B_Cloverstream: { key: 'ow_map_Route1B_Cloverstream', path: './assets/world/route1b_cloverstream.webp' },
  Route2_Galebridge: { key: 'ow_map_Route2_Galebridge', path: './assets/world/route2_galebridge.webp' },
  Route2B_Cloudvine: { key: 'ow_map_Route2B_Cloudvine', path: './assets/world/route2b_cloudvine.webp' },
  Route3_CrystalPass: { key: 'ow_map_Route3_CrystalPass', path: './assets/world/route3_crystal_pass.webp' },
  Route3B_GlowstoneGorge: { key: 'ow_map_Route3B_GlowstoneGorge', path: './assets/world/route3b_glowstone_gorge.webp' },
  Route4_FrostRidge: { key: 'ow_map_Route4_FrostRidge', path: './assets/world/route4_frost_ridge.webp' },
  Route4B_GlacierSwitchback: { key: 'ow_map_Route4B_GlacierSwitchback', path: './assets/world/route4b_glacier_switchback.webp' },
  Route5_BrassCauseway: { key: 'ow_map_Route5_BrassCauseway', path: './assets/world/route5_brass_causeway.webp' },
  Route5B_PistonViaduct: { key: 'ow_map_Route5B_PistonViaduct', path: './assets/world/route5b_piston_viaduct.webp' },
  Route6_StarlightRoad: { key: 'ow_map_Route6_StarlightRoad', path: './assets/world/route6_starlight_road.webp' },
  Route6B_NebulaAscent: { key: 'ow_map_Route6B_NebulaAscent', path: './assets/world/route6b_nebula_ascent.webp' },
  ...ARCHIPELAGO_ROUTE_MAP_PATHS,
};

export const ALL_OVERWORLD_MAP_PATHS: Record<OverworldMapId, { key: string; path: string }> = {
  ...BIOME_OVERWORLD_MAP_PATHS,
  ...OUTPOST_OVERWORLD_MAP_PATHS,
  ...ROUTE_OVERWORLD_MAP_PATHS,
};

export interface Point2D {
  x: number;
  y: number;
}

export interface RouteExitConfig {
  id: string;
  x: number;
  y: number;
  direction: 'north' | 'south' | 'east' | 'west';
  targetBiome: BiomeId;
  targetMapId: OverworldMapId;
  targetSpawn: Point2D;
  label: string;
  requiredSeals: number;
}

export interface WildRoamAnchor {
  x: number;
  y: number;
  zone: 'west' | 'east';
  radius: number;
}

export interface OverworldNpcConfig {
  id: string;
  name: string;
  role: 'guide' | 'trainer' | 'sage';
  x: number;
  y: number;
  dialogue: string;
  trainerEnemyIds?: string[];
  trainerLevel?: number;
}

export interface GymAcolyteConfig {
  id: string;
  name: string;
  x: number;
  y: number;
  intro: string;
  enemyIds: string[];
  level: number;
}

export interface GymMasterConfig {
  id: string;
  name: string;
  monsterId: string;
  guardIds: string[];
  level: number;
  intro: string;
  victoryLine: string;
}

export interface RegionConfig {
  mapId: OverworldMapId;
  isWildernessRoute?: boolean;
  isOutpostTown?: boolean;
  /** Which 1/4 slice of the biome's 16 wild species spawns on this map (spreads all 120 Glyphkin across 24 maps!) */
  habitatSlot: 0 | 1 | 2 | 3;
  biomeId: BiomeId;
  actNumber: number;
  townName: string;
  routeLabel: string;
  mapTextureKey: string;
  mapImagePath: string;
  keyboardFocus: string;
  keyboardTierShort: string;
  levelRangeLabel: string;
  sealName: string;
  accentHex: string;
  musicTrack: MusicTrackId;
  worldMapPin: { xPct: number; yPct: number };
  spawnPoint: Point2D;
  dojoDoor: { x: number; y: number; label: string } | null;
  marketDoor: { x: number; y: number; label: string } | null;
  gymDoor: { x: number; y: number; label: string; requiredSeals: number } | null;
  routeExits: RouteExitConfig[];
  wildRoamAnchors: WildRoamAnchor[];
  npcs: OverworldNpcConfig[];
  gymAcolytes: GymAcolyteConfig[];
  gymMaster: GymMasterConfig;
  mythicalAltar?: { x: number; y: number; label: string };
}

export interface RegionRoamingSpec {
  uid: string;
  mapId: OverworldMapId;
  biomeId: BiomeId;
  monsterId: string;
  level: number;
  zone: 'west' | 'east';
  homeX: number;
  homeY: number;
  wanderRadius: number;
  phaseOffset: number;
}

export const GYM_INTERIOR_POINTS = {
  bounds: { minX: 150, maxX: 1130, minY: 230, maxY: 650 },
  entrySpawn: { x: 640, y: 585 },
  exitDoor: { x: 640, y: 645, radius: 68 },
  masterPos: { x: 640, y: 205 },
  masterInteract: { x: 640, y: 248, radius: 92 },
  masterAcePos: { x: 718, y: 198 },
} as const;

export const DOJO_INTERIOR_POINTS = {
  bounds: { minX: 330, maxX: 1180, minY: 225, maxY: 654 },
  entrySpawn: { x: 640, y: 590 },
  blackoutSpawn: { x: 640, y: 360 },
  exitMat: { x: 640, y: 646, radius: 68 },
  mentorPos: { x: 640, y: 206 },
  fountainInteract: { x: 640, y: 332, radius: 96 },
  mirrorInteract: { x: 855, y: 345, radius: 92 },
  consoleInteract: { x: 1030, y: 428, radius: 96 },
  loreInteract: { x: 365, y: 410, radius: 88 },
} as const;

/** Scales canonical 1600x900 art-grid coordinates cleanly into 2400x1350 Pokémon world coordinates */
const S = EXTERIOR_WORLD_SCALE;
const sx = (v: number): number => Math.round(v * S);

function scaleExteriorConfig(raw: RegionConfig): RegionConfig {
  return {
    ...raw,
    spawnPoint: { x: sx(raw.spawnPoint.x), y: sx(raw.spawnPoint.y) },
    dojoDoor: raw.dojoDoor
      ? { ...raw.dojoDoor, x: sx(raw.dojoDoor.x), y: sx(raw.dojoDoor.y) }
      : null,
    marketDoor: raw.marketDoor
      ? { ...raw.marketDoor, x: sx(raw.marketDoor.x), y: sx(raw.marketDoor.y) }
      : null,
    gymDoor: raw.gymDoor
      ? { ...raw.gymDoor, x: sx(raw.gymDoor.x), y: sx(raw.gymDoor.y) }
      : null,
    mythicalAltar: raw.mythicalAltar
      ? { ...raw.mythicalAltar, x: sx(raw.mythicalAltar.x), y: sx(raw.mythicalAltar.y) }
      : undefined,
    routeExits: raw.routeExits.map((ex) => ({
      ...ex,
      x: sx(ex.x),
      y: sx(ex.y),
      targetSpawn: { x: sx(ex.targetSpawn.x), y: sx(ex.targetSpawn.y) },
    })),
    wildRoamAnchors: raw.wildRoamAnchors.map((a) => ({
      ...a,
      x: sx(a.x),
      y: sx(a.y),
      radius: sx(a.radius),
    })),
    npcs: raw.npcs.map((n) => ({
      ...n,
      x: sx(n.x),
      y: sx(n.y),
    })),
  };
}

// ============================================================================
// 6 MAJOR GYM CITIES (Canonical 1600x900 coords scaled automatically to 2400x1350!)
// ============================================================================
const RAW_WORLD_REGIONS: Record<BiomeId, RegionConfig> = {
  HomeRowMeadows: {
    mapId: 'HomeRowMeadows',
    habitatSlot: 0,
    biomeId: 'HomeRowMeadows',
    actNumber: 1,
    townName: 'Meadowvale Town',
    routeLabel: 'Home-Row Meadows · Gym City',
    mapTextureKey: BIOME_OVERWORLD_MAP_PATHS.HomeRowMeadows.key,
    mapImagePath: BIOME_OVERWORLD_MAP_PATHS.HomeRowMeadows.path,
    keyboardFocus: 'Home Row (A S D F · J K L ;)',
    keyboardTierShort: 'A–L',
    levelRangeLabel: 'Lv. 2–5',
    sealName: 'Home-Row Seal',
    accentHex: '#65c957',
    musicTrack: 'sanctuary_meadows',
    worldMapPin: { xPct: 24, yPct: 75 },
    spawnPoint: { x: 590, y: 480 },
    dojoDoor: { x: 355, y: 295, label: 'Meadowvale Scribe Dojo' },
    marketDoor: { x: 565, y: 415, label: 'Meadowvale Scribe Market' },
    gymDoor: { x: 1265, y: 345, label: 'Meadowvale Gym', requiredSeals: 0 },
    routeExits: [
      {
        id: 'meadows_north_to_route1',
        x: 992,
        y: 130,
        direction: 'north',
        targetBiome: 'HomeRowMeadows',
        targetMapId: 'Route1_WhisperingPath',
        targetSpawn: { x: 800, y: 825 },
        label: 'North Arch → Route 1: Whispering Keypath',
        requiredSeals: 0,
      },
    ],
    wildRoamAnchors: [
      { x: 430, y: 585, zone: 'west', radius: 34 },
      { x: 265, y: 565, zone: 'west', radius: 30 },
      { x: 355, y: 735, zone: 'west', radius: 30 },
      { x: 745, y: 735, zone: 'west', radius: 34 },
      { x: 815, y: 285, zone: 'east', radius: 34 },
      { x: 1185, y: 575, zone: 'east', radius: 38 },
      { x: 1355, y: 690, zone: 'east', radius: 34 },
      { x: 1145, y: 720, zone: 'east', radius: 34 },
    ],
    npcs: [
      {
        id: 'npc_meadows_guide',
        name: 'Professor Quill',
        role: 'guide',
        x: 415,
        y: 395,
        dialogue:
          'Welcome to Meadowvale Town! Anchor your index fingers on F and J. Heal free inside the Scribe Dojo, browse Copper Nib gear at the Scribe Market Stall, meet Rival Rook by the wooden creek bridge, and head north through the arch to Wild Route 1!',
      },
      {
        id: 'npc_meadows_keysmith',
        name: 'Keysmith Orin',
        role: 'sage',
        x: 470,
        y: 485,
        dialogue:
          'Keep your keycaps crisp! Spend Copper Nibs earned from clean-cadence wild & trainer victories at any Scribe Market for Tea, Calm-Cadence Bells, Move Stickers, and Outfits!',
      },
      {
        id: 'npc_meadows_trainer',
        name: 'Apprentice Toby',
        role: 'trainer',
        x: 985,
        y: 525,
        dialogue:
          'Hey! Our eyes met across the bridge—that means a Scribe duel! Let us see how steady your Home-Row rhythm is!',
        trainerEnemyIds: ['gk_010', 'gk_014'],
        trainerLevel: 4,
      },
      {
        id: 'npc_meadows_sage',
        name: 'Gatekeeper Linden',
        role: 'sage',
        x: 992,
        y: 255,
        dialogue:
          'North through the stone arch lies Route 1: Whispering Keypath and Millbrook Hamlet beyond! Catch wild allies across all 4 Home-Row habitats!',
      },
    ],
    gymAcolytes: [
      {
        id: 'acolyte_meadows_1',
        name: 'Acolyte Ash',
        x: 470,
        y: 470,
        intro: 'No rookie reaches Warden Clavis & Typorex without proving clean A-S-D-F posture!',
        enemyIds: ['gk_010', 'gk_012'],
        level: 5,
      },
      {
        id: 'acolyte_meadows_2',
        name: 'Acolyte Wren',
        x: 810,
        y: 350,
        intro: 'My right-hand J-K-L cadence never drops a beat. Ready for a real Gym test?',
        enemyIds: ['gk_014', 'gk_016'],
        level: 6,
      },
    ],
    gymMaster: {
      id: 'master_meadows',
      name: 'Warden Clavis',
      monsterId: 'gk_106',
      guardIds: ['gk_011', 'gk_013'],
      level: 10,
      intro:
        'I am Warden Clavis of Meadowvale Gym! My ace Typorex and I demand unwavering Home-Row precision for the Home-Row Seal!',
      victoryLine:
        'Magnificent keystrokes! The Home-Row Seal is yours—Cloverstream Woods beyond Millbrook Hamlet now opens up to Treetop Village!',
    },
  },

  CanopyReach: {
    mapId: 'CanopyReach',
    habitatSlot: 0,
    biomeId: 'CanopyReach',
    actNumber: 2,
    townName: 'Treetop Village',
    routeLabel: 'Canopy Reach · Gym City',
    mapTextureKey: BIOME_OVERWORLD_MAP_PATHS.CanopyReach.key,
    mapImagePath: BIOME_OVERWORLD_MAP_PATHS.CanopyReach.path,
    keyboardFocus: 'Top Row (Q W E R T · Y U I O P)',
    keyboardTierShort: 'Q–P',
    levelRangeLabel: 'Lv. 6–10',
    sealName: 'Canopy Seal',
    accentHex: '#4cc3ff',
    musicTrack: 'canopy_reach',
    worldMapPin: { xPct: 25, yPct: 38 },
    spawnPoint: { x: 650, y: 745 },
    dojoDoor: { x: 215, y: 440, label: 'Treetop Scribe Dojo' },
    marketDoor: { x: 535, y: 735, label: 'Treetop Scribe Market' },
    gymDoor: { x: 1140, y: 262, label: 'Treetop Canopy Gym', requiredSeals: 1 },
    routeExits: [
      {
        id: 'canopy_south_to_route1b',
        x: 625,
        y: 855,
        direction: 'south',
        targetBiome: 'HomeRowMeadows',
        targetMapId: 'Route1B_Cloverstream',
        targetSpawn: { x: 800, y: 120 },
        label: 'South Stairs → Route 2: Cloverstream Woods',
        requiredSeals: 0,
      },
      {
        id: 'canopy_east_to_route2',
        x: 1440,
        y: 265,
        direction: 'east',
        targetBiome: 'CanopyReach',
        targetMapId: 'Route2_Galebridge',
        targetSpawn: { x: 125, y: 840 },
        label: 'East Lift → Route 3: Galebridge Walk',
        requiredSeals: 1,
      },
    ],
    wildRoamAnchors: [
      { x: 230, y: 695, zone: 'west', radius: 34 },
      { x: 545, y: 765, zone: 'west', radius: 36 },
      { x: 740, y: 755, zone: 'west', radius: 34 },
      { x: 595, y: 225, zone: 'west', radius: 34 },
      { x: 645, y: 500, zone: 'east', radius: 36 },
      { x: 1090, y: 575, zone: 'east', radius: 32 },
      { x: 1215, y: 515, zone: 'east', radius: 28 },
      { x: 1085, y: 755, zone: 'east', radius: 32 },
    ],
    npcs: [
      {
        id: 'npc_canopy_guide',
        name: 'Ranger Pip',
        role: 'guide',
        x: 565,
        y: 475,
        dialogue:
          'Welcome up to Treetop Village! Canopy Reach trains your Top-Row reach across Q through P. Explore Galebridge Walk east to reach Sunbough Haven!',
      },
      {
        id: 'npc_canopy_trainer',
        name: 'Sky Scout Lena',
        role: 'trainer',
        x: 1140,
        y: 335,
        dialogue:
          'Up here in the boughs, swift Volt & Tide Glyphkin rule the breeze! Care for a Treetop warmup match?',
        trainerEnemyIds: ['gk_026', 'gk_030'],
        trainerLevel: 8,
      },
      {
        id: 'npc_canopy_sage',
        name: 'Arborist Fern',
        role: 'sage',
        x: 1345,
        y: 265,
        dialogue:
          'The eastern vine-lift crosses onto Route 3: Galebridge Walk and Sunbough Haven! Team Redact Admin Smudge seized the Wind-Chime Shrine out there!',
      },
    ],
    gymAcolytes: [
      {
        id: 'acolyte_canopy_1',
        name: 'Acolyte Zephyr',
        x: 470,
        y: 470,
        intro: 'Quick top-row bursts! Let us see if your fingers can keep pace with the wind!',
        enemyIds: ['gk_026', 'gk_028'],
        level: 9,
      },
      {
        id: 'acolyte_canopy_2',
        name: 'Acolyte Lark',
        x: 810,
        y: 350,
        intro: 'Vanegriff only respects Scribes who stay calm under rapid parries!',
        enemyIds: ['gk_030', 'gk_032'],
        level: 10,
      },
    ],
    gymMaster: {
      id: 'master_canopy',
      name: 'Cantor Zephra',
      monsterId: 'gk_107',
      guardIds: ['gk_027', 'gk_029'],
      level: 14,
      intro:
        'I am Cantor Zephra of Treetop Gym! My ace Vanegriff rides the top-row gusts—reach Q through P for the Canopy Feather Seal!',
      victoryLine:
        'Your fingers soared without faltering! Take the Canopy Seal—Cloudvine Canopy beyond Sunbough Haven now descends to Geode Hollow!',
    },
  },

  SunkenCaverns: {
    mapId: 'SunkenCaverns',
    habitatSlot: 0,
    biomeId: 'SunkenCaverns',
    actNumber: 3,
    townName: 'Geode Hollow',
    routeLabel: 'Sunken Caverns · Gym City',
    mapTextureKey: BIOME_OVERWORLD_MAP_PATHS.SunkenCaverns.key,
    mapImagePath: BIOME_OVERWORLD_MAP_PATHS.SunkenCaverns.path,
    keyboardFocus: 'Bottom Row (Z X C V B N M)',
    keyboardTierShort: 'Z–M',
    levelRangeLabel: 'Lv. 10–14',
    sealName: 'Cavern Seal',
    accentHex: '#ff8a3d',
    musicTrack: 'sunken_caverns',
    worldMapPin: { xPct: 46, yPct: 45 },
    spawnPoint: { x: 575, y: 710 },
    dojoDoor: { x: 278, y: 475, label: 'Geode Hollow Dojo' },
    marketDoor: { x: 555, y: 430, label: 'Geode Hollow Market' },
    gymDoor: { x: 1338, y: 390, label: 'Geode Cavern Gym', requiredSeals: 2 },
    routeExits: [
      {
        id: 'caverns_west_to_route2b',
        x: 165,
        y: 710,
        direction: 'west',
        targetBiome: 'CanopyReach',
        targetMapId: 'Route2B_Cloudvine',
        targetSpawn: { x: 1350, y: 580 },
        label: 'West Lift → Route 4: Cloudvine Canopy',
        requiredSeals: 0,
      },
      {
        id: 'caverns_north_to_route3',
        x: 978,
        y: 148,
        direction: 'north',
        targetBiome: 'SunkenCaverns',
        targetMapId: 'Route3_CrystalPass',
        targetSpawn: { x: 160, y: 615 },
        label: 'North Ascent → Route 5: Crystal Chasm Pass',
        requiredSeals: 2,
      },
    ],
    wildRoamAnchors: [
      { x: 375, y: 495, zone: 'west', radius: 26 },
      { x: 375, y: 712, zone: 'west', radius: 26 },
      { x: 550, y: 440, zone: 'west', radius: 30 },
      { x: 575, y: 605, zone: 'west', radius: 26 },
      { x: 1058, y: 460, zone: 'east', radius: 28 },
      { x: 1150, y: 720, zone: 'east', radius: 34 },
      { x: 1338, y: 540, zone: 'east', radius: 24 },
      { x: 980, y: 345, zone: 'east', radius: 24 },
    ],
    npcs: [
      {
        id: 'npc_caverns_guide',
        name: 'Delver Flint',
        role: 'guide',
        x: 575,
        y: 515,
        dialogue:
          'Geode Hollow glows with crystal resonance! Master Bottom-Row letters Z through M, earn the Cavern Seal, and press north through Crystal Chasm Pass to Lantern Hollow!',
      },
      {
        id: 'npc_caverns_trainer',
        name: 'Spelunker Cora',
        role: 'trainer',
        x: 980,
        y: 515,
        dialogue:
          'Watch your footing around those subterranean rivers—my cavern Glyphkin hit like falling quartz! Battle me!',
        trainerEnemyIds: ['gk_042', 'gk_047'],
        trainerLevel: 12,
      },
      {
        id: 'npc_caverns_sage',
        name: 'Crystal Seer',
        role: 'sage',
        x: 980,
        y: 255,
        dialogue:
          'Beyond Crystal Chasm Pass lies Lantern Hollow, our subterranean market town, and Glowstone Gorge climbing up to Twin-Peak Citadel!',
      },
    ],
    gymAcolytes: [
      {
        id: 'acolyte_caverns_1',
        name: 'Acolyte Quartz',
        x: 470,
        y: 470,
        intro: 'Every letter on the bottom row has weight. Show me your poise won’t crack!',
        enemyIds: ['gk_042', 'gk_045'],
        level: 13,
      },
      {
        id: 'acolyte_caverns_2',
        name: 'Acolyte Ember',
        x: 810,
        y: 350,
        intro: 'Jackwyrm’s furnace burns fierce—survive my crystal vanguard first!',
        enemyIds: ['gk_047', 'gk_049'],
        level: 14,
      },
    ],
    gymMaster: {
      id: 'master_caverns',
      name: 'Delver Balthazar',
      monsterId: 'gk_108',
      guardIds: ['gk_043', 'gk_048'],
      level: 18,
      intro:
        'I am Delver Balthazar of Caverns Gym! My ace Jackwyrm guards the deep—strike true with Z-through-M precision for the Cavern Seal!',
      victoryLine:
        'Forged in magma and crystal! The Cavern Seal blazes in your case—pass Lantern Hollow & Glowstone Gorge up to Alpine Bastion!',
    },
  },

  TwinPeakCitadel: {
    mapId: 'TwinPeakCitadel',
    habitatSlot: 0,
    biomeId: 'TwinPeakCitadel',
    actNumber: 4,
    townName: 'Alpine Bastion',
    routeLabel: 'Twin-Peak Citadel · Gym City',
    mapTextureKey: BIOME_OVERWORLD_MAP_PATHS.TwinPeakCitadel.key,
    mapImagePath: BIOME_OVERWORLD_MAP_PATHS.TwinPeakCitadel.path,
    keyboardFocus: 'Shift Capitalization (Left & Right Shift)',
    keyboardTierShort: 'Shift',
    levelRangeLabel: 'Lv. 14–18',
    sealName: 'Citadel Seal',
    accentHex: '#ffe04d',
    musicTrack: 'citadel_foundry',
    worldMapPin: { xPct: 68, yPct: 21 },
    spawnPoint: { x: 705, y: 685 },
    dojoDoor: { x: 318, y: 558, label: 'Alpine Bastion Dojo' },
    marketDoor: { x: 705, y: 405, label: 'Alpine Bastion Market' },
    gymDoor: { x: 1208, y: 625, label: 'Alpine Citadel Gym', requiredSeals: 3 },
    routeExits: [
      {
        id: 'citadel_south_to_route3b',
        x: 705,
        y: 848,
        direction: 'south',
        targetBiome: 'SunkenCaverns',
        targetMapId: 'Route3B_GlowstoneGorge',
        targetSpawn: { x: 1375, y: 175 },
        label: 'South Pass → Route 6: Glowstone Gorge',
        requiredSeals: 0,
      },
      {
        id: 'citadel_east_to_route4',
        x: 1412,
        y: 330,
        direction: 'east',
        targetBiome: 'TwinPeakCitadel',
        targetMapId: 'Route4_FrostRidge',
        targetSpawn: { x: 412, y: 825 },
        label: 'East Mountain Gate → Route 7: Frostbanner Ridge',
        requiredSeals: 3,
      },
    ],
    wildRoamAnchors: [
      { x: 195, y: 590, zone: 'west', radius: 30 },
      { x: 370, y: 685, zone: 'west', radius: 28 },
      { x: 185, y: 695, zone: 'west', radius: 28 },
      { x: 645, y: 405, zone: 'west', radius: 34 },
      { x: 765, y: 475, zone: 'east', radius: 34 },
      { x: 1080, y: 525, zone: 'east', radius: 18 },
      { x: 1478, y: 565, zone: 'east', radius: 24 },
      { x: 1335, y: 685, zone: 'east', radius: 28 },
    ],
    npcs: [
      {
        id: 'npc_citadel_guide',
        name: 'Sentinel Astrid',
        role: 'guide',
        x: 705,
        y: 520,
        dialogue:
          'Welcome to Alpine Bastion! Twin-Peak Citadel demands crisp Shift capitalization. East beyond Frostbanner Ridge lies Snowcrest Village!',
      },
      {
        id: 'npc_citadel_trainer',
        name: 'Knight Roland',
        role: 'trainer',
        x: 1120,
        y: 685,
        dialogue:
          'Proper titles deserve Proper Capitals! En garde, Scribe—test your alpine discipline!',
        trainerEnemyIds: ['gk_058', 'gk_062'],
        trainerLevel: 16,
      },
      {
        id: 'npc_citadel_sage',
        name: 'Banner Keeper',
        role: 'sage',
        x: 1412,
        y: 445,
        dialogue:
          'Through the East Mountain Gate lies Route 7: Frostbanner Ridge and Snowcrest Village beyond! Rival Rook headed up that way earlier.',
      },
    ],
    gymAcolytes: [
      {
        id: 'acolyte_citadel_1',
        name: 'Acolyte Crest',
        x: 470,
        y: 470,
        intro: 'Every royal crest begins with an uppercase stroke! Hold Shift with honor!',
        enemyIds: ['gk_058', 'gk_060'],
        level: 17,
      },
      {
        id: 'acolyte_citadel_2',
        name: 'Acolyte Gale',
        x: 810,
        y: 350,
        intro: 'Sceptrion awaits on the summit dais. Prove your capitalization never slips!',
        enemyIds: ['gk_062', 'gk_064'],
        level: 18,
      },
    ],
    gymMaster: {
      id: 'master_citadel',
      name: 'Dame Valeria',
      monsterId: 'gk_109',
      guardIds: ['gk_059', 'gk_061'],
      level: 21,
      intro:
        'I am Dame Valeria of Alpine Citadel Gym! Match my ace Sceptrion’s thunderous Shift precision for the Citadel Seal!',
      victoryLine:
        'A truly royal performance! The Citadel Seal gleams with twin-peak lightning—cross Snowcrest Village & Glacier Switchback into Clockwork Foundry!',
    },
  },

  ClockworkFoundry: {
    mapId: 'ClockworkFoundry',
    habitatSlot: 0,
    biomeId: 'ClockworkFoundry',
    actNumber: 5,
    townName: 'Gearworks Crossing',
    routeLabel: 'Clockwork Foundry · Gym City',
    mapTextureKey: BIOME_OVERWORLD_MAP_PATHS.ClockworkFoundry.key,
    mapImagePath: BIOME_OVERWORLD_MAP_PATHS.ClockworkFoundry.path,
    keyboardFocus: 'Numbers 0–9 & Symbols',
    keyboardTierShort: '0–9',
    levelRangeLabel: 'Lv. 18–22',
    sealName: 'Foundry Seal',
    accentHex: '#f7b538',
    musicTrack: 'citadel_foundry',
    worldMapPin: { xPct: 81, yPct: 47 },
    spawnPoint: { x: 998, y: 432 },
    dojoDoor: { x: 185, y: 478, label: 'Gearworks Crossing Dojo' },
    marketDoor: { x: 835, y: 432, label: 'Gearworks Crossing Market' },
    gymDoor: { x: 1360, y: 458, label: 'Gearworks Foundry Gym', requiredSeals: 4 },
    routeExits: [
      {
        id: 'foundry_west_to_route4b',
        x: 78,
        y: 520,
        direction: 'west',
        targetBiome: 'TwinPeakCitadel',
        targetMapId: 'Route4B_GlacierSwitchback',
        targetSpawn: { x: 1400, y: 270 },
        label: 'West Viaduct → Route 8: Glacier Switchback',
        requiredSeals: 0,
      },
      {
        id: 'foundry_north_to_route5',
        x: 1005,
        y: 265,
        direction: 'north',
        targetBiome: 'ClockworkFoundry',
        targetMapId: 'Route5_BrassCauseway',
        targetSpawn: { x: 142, y: 460 },
        label: 'North Lift → Route 9: Brassworks Causeway',
        requiredSeals: 4,
      },
    ],
    wildRoamAnchors: [
      { x: 370, y: 520, zone: 'west', radius: 22 },
      { x: 585, y: 400, zone: 'west', radius: 34 },
      { x: 350, y: 765, zone: 'west', radius: 26 },
      { x: 630, y: 765, zone: 'west', radius: 28 },
      { x: 880, y: 432, zone: 'east', radius: 24 },
      { x: 960, y: 660, zone: 'east', radius: 42 },
      { x: 1365, y: 660, zone: 'east', radius: 26 },
      { x: 1185, y: 765, zone: 'east', radius: 28 },
    ],
    npcs: [
      {
        id: 'npc_foundry_guide',
        name: 'Artificer Tessa',
        role: 'guide',
        x: 475,
        y: 520,
        dialogue:
          'Welcome to Gearworks Crossing! Clockwork Foundry synchronizes Numbers 0–9 and symbols. North across Brassworks Causeway lies Steamport Foundry!',
      },
      {
        id: 'npc_foundry_trainer',
        name: 'Tinkerer Bram',
        role: 'trainer',
        x: 1245,
        y: 520,
        dialogue:
          'My automatons run at 120 ticks per minute! Let us calibrate your fingers in battle!',
        trainerEnemyIds: ['gk_074', 'gk_077'],
        trainerLevel: 20,
      },
      {
        id: 'npc_foundry_sage',
        name: 'Chrono Archivist',
        role: 'sage',
        x: 1005,
        y: 345,
        dialogue:
          'Director Redact seized the Brass Signal Relay on Route 9! Shut it down and sail past Steamport Foundry & Piston Viaduct to reach Starwatch Terrace!',
      },
    ],
    gymAcolytes: [
      {
        id: 'acolyte_foundry_1',
        name: 'Acolyte Cog',
        x: 470,
        y: 470,
        intro: 'Zero errors, hundred percent torque! Show me your number-row calibration!',
        enemyIds: ['gk_074', 'gk_075'],
        level: 21,
      },
      {
        id: 'acolyte_foundry_2',
        name: 'Acolyte Pendulum',
        x: 810,
        y: 350,
        intro: 'Clocktitan listens for exact cadence. Keep time or get wound down!',
        enemyIds: ['gk_076', 'gk_077'],
        level: 22,
      },
    ],
    gymMaster: {
      id: 'master_foundry',
      name: 'Foreman Cogsworth',
      monsterId: 'gk_110',
      guardIds: ['gk_078', 'gk_081'],
      level: 25,
      intro:
        'I am Foreman Cogsworth of Foundry Gym! Defeat my ace Clocktitan using 0–9 and symbols to claim the Foundry Gear Seal!',
      victoryLine:
        'Precision worthy of a master horologist! With the Foundry Seal, Piston Viaduct opens to Starwatch Terrace and Starlight Victory Road!',
    },
  },

  InkwellAbyss: {
    mapId: 'InkwellAbyss',
    habitatSlot: 3,
    biomeId: 'InkwellAbyss',
    actNumber: 6,
    townName: 'Astral Quay',
    routeLabel: 'Lexicon League · The Inkwell Abyss',
    mapTextureKey: BIOME_OVERWORLD_MAP_PATHS.InkwellAbyss.key,
    mapImagePath: BIOME_OVERWORLD_MAP_PATHS.InkwellAbyss.path,
    keyboardFocus: 'Full Lexicon & Rare Bigrams',
    keyboardTierShort: 'Full Lexicon',
    levelRangeLabel: 'Lv. 24–28',
    sealName: 'Abyssal Seal',
    accentHex: '#a78bfa',
    musicTrack: 'inkwell_abyss',
    worldMapPin: { xPct: 67, yPct: 80 },
    spawnPoint: { x: 800, y: 630 },
    dojoDoor: { x: 290, y: 395, label: 'Astral Quay Dojo' },
    marketDoor: { x: 920, y: 540, label: 'Astral Quay Market' },
    gymDoor: { x: 1306, y: 382, label: 'Lexicon League Cathedral', requiredSeals: 5 },
    routeExits: [
      {
        id: 'abyss_south_to_route6b',
        x: 885,
        y: 720,
        direction: 'south',
        targetBiome: 'InkwellAbyss',
        targetMapId: 'Route6B_NebulaAscent',
        targetSpawn: { x: 1275, y: 245 },
        label: 'South Portal → Route 12: Nebula Ascent',
        requiredSeals: 0,
      },
      {
        id: 'abyss_east_ferry_to_archipelago',
        x: 1385,
        y: 625,
        direction: 'east',
        targetBiome: 'CoralScriptReef',
        targetMapId: 'CoralScriptReef',
        targetSpawn: { x: 205, y: 550 },
        label: 'East Ferry Dock → Tidequill Harbor (Unbound Archipelago!)',
        requiredSeals: 6,
      },
    ],
    wildRoamAnchors: [
      { x: 225, y: 585, zone: 'west', radius: 30 },
      { x: 395, y: 620, zone: 'west', radius: 28 },
      { x: 705, y: 475, zone: 'west', radius: 34 },
      { x: 690, y: 645, zone: 'west', radius: 34 },
      { x: 925, y: 485, zone: 'east', radius: 34 },
      { x: 1215, y: 425, zone: 'east', radius: 26 },
      { x: 1255, y: 685, zone: 'east', radius: 34 },
      { x: 1355, y: 660, zone: 'east', radius: 32 },
    ],
    npcs: [
      {
        id: 'npc_abyss_guide',
        name: 'Archscribe Cassian',
        role: 'guide',
        x: 785,
        y: 445,
        dialogue:
          'You have reached Astral Quay—pinnacle of the Lexicon! Challenge Archivist Nyx & Inkraken in the Cathedral to the northeast, stock up at the Astral Quay Market, or commune with the Mythical Altar (#112–#120 & #343–#360) across the north bridge!',
      },
      {
        id: 'npc_abyss_trainer',
        name: 'Star Weaver Orion',
        role: 'trainer',
        x: 1308,
        y: 635,
        dialogue:
          'Only Scribes who master every key on the board survive the Inkwell! Show me your final form!',
        trainerEnemyIds: ['gk_090', 'gk_094'],
        trainerLevel: 25,
      },
    ],
    gymAcolytes: [
      {
        id: 'acolyte_abyss_1',
        name: 'League Acolyte Lyra',
        x: 470,
        y: 470,
        intro: 'Welcome to the Lexicon League! Every word here weaves pure astral ink!',
        enemyIds: ['gk_090', 'gk_094'],
        level: 25,
      },
      {
        id: 'acolyte_abyss_2',
        name: 'League Acolyte Vesper',
        x: 810,
        y: 350,
        intro: 'Inkraken awaits beyond my veil. Let us test your complete typing mastery!',
        enemyIds: ['gk_092', 'gk_096'],
        level: 26,
      },
    ],
    gymMaster: {
      id: 'master_abyss',
      name: 'Archivist Nyx',
      monsterId: 'gk_111',
      guardIds: ['gk_091', 'gk_095'],
      level: 28,
      intro:
        'I am Archivist Nyx, Grand Scribe Master of the Lexicon League! Face my ace Inkraken and claim the final Abyssal Quill Seal!',
      victoryLine:
        'Extraordinary! You are crowned Grand Champion of the Mainland! The Mythical Lexicon Altar shines for you—and the eastern ferry now sails to the Unbound Archipelago toward all 560 Glyphkin!',
    },
    mythicalAltar: {
      x: 800,
      y: 148,
      label: 'Mythical Lexicon Altar (#112–#120 & #343–#360)',
    },
  },
  ...RAW_ARCHIPELAGO_REGIONS,
};

// ============================================================================
// 6 NEW OUTPOST TOWNS (Doubling the Towns from 6 -> 12! Each has its own Dojo!)
// ============================================================================
const RAW_OUTPOST_TOWNS: Record<OutpostTownId, RegionConfig> = {
  Town_Millbrook: {
    mapId: 'Town_Millbrook',
    isOutpostTown: true,
    habitatSlot: 2,
    biomeId: 'HomeRowMeadows',
    actNumber: 1,
    townName: 'Millbrook Hamlet',
    routeLabel: 'Home-Row Meadows · Riverside Village',
    mapTextureKey: OUTPOST_OVERWORLD_MAP_PATHS.Town_Millbrook.key,
    mapImagePath: OUTPOST_OVERWORLD_MAP_PATHS.Town_Millbrook.path,
    keyboardFocus: 'Home Row (A S D F · J K L ;)',
    keyboardTierShort: 'A–L',
    levelRangeLabel: 'Lv. 4–7',
    sealName: 'Home-Row Seal',
    accentHex: '#7ee39b',
    musicTrack: 'sanctuary_meadows',
    worldMapPin: { xPct: 26, yPct: 57 },
    spawnPoint: { x: 812, y: 785 },
    dojoDoor: { x: 605, y: 295, label: 'Millbrook Scribe Dojo' },
    marketDoor: { x: 395, y: 585, label: 'Millbrook Outfitter Stall' },
    gymDoor: null,
    routeExits: [
      {
        id: 'millbrook_south_to_route1',
        x: 812,
        y: 860,
        direction: 'south',
        targetBiome: 'HomeRowMeadows',
        targetMapId: 'Route1_WhisperingPath',
        targetSpawn: { x: 800, y: 175 },
        label: 'South Road → Route 1: Whispering Keypath',
        requiredSeals: 0,
      },
      {
        id: 'millbrook_north_to_route1b',
        x: 812,
        y: 55,
        direction: 'north',
        targetBiome: 'HomeRowMeadows',
        targetMapId: 'Route1B_Cloverstream',
        targetSpawn: { x: 800, y: 825 },
        label: 'North Road → Route 2: Cloverstream Woods',
        requiredSeals: 0,
      },
    ],
    wildRoamAnchors: [
      { x: 350, y: 585, zone: 'west', radius: 36 },
      { x: 325, y: 695, zone: 'west', radius: 32 },
      { x: 430, y: 660, zone: 'west', radius: 32 },
      { x: 1095, y: 215, zone: 'east', radius: 38 },
      { x: 1235, y: 215, zone: 'east', radius: 36 },
      { x: 1165, y: 270, zone: 'east', radius: 30 },
    ],
    npcs: [
      {
        id: 'npc_millbrook_miller',
        name: 'Miller Bramwell',
        role: 'guide',
        x: 685,
        y: 295,
        dialogue:
          'Welcome to Millbrook Hamlet! Rest your squad at our thatched Scribe Dojo beside the waterwheel, and explore the tall-grass fields here for Home-Row Glyphkin you won’t find back in Meadowvale!',
      },
      {
        id: 'npc_millbrook_trainer',
        name: 'Gardener Fern',
        role: 'trainer',
        x: 920,
        y: 500,
        dialogue:
          'The waterwheel keeps a steady rhythm—just like clean touch-typing! Ready for a village spar?',
        trainerEnemyIds: ['gk_015', 'gk_018'],
        trainerLevel: 6,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.HomeRowMeadows.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.HomeRowMeadows.gymMaster,
  },

  Town_Sunbough: {
    mapId: 'Town_Sunbough',
    isOutpostTown: true,
    habitatSlot: 2,
    biomeId: 'CanopyReach',
    actNumber: 2,
    townName: 'Sunbough Haven',
    routeLabel: 'Canopy Reach · Observatory Outpost',
    mapTextureKey: OUTPOST_OVERWORLD_MAP_PATHS.Town_Sunbough.key,
    mapImagePath: OUTPOST_OVERWORLD_MAP_PATHS.Town_Sunbough.path,
    keyboardFocus: 'Top Row (Q W E R T · Y U I O P)',
    keyboardTierShort: 'Q–P',
    levelRangeLabel: 'Lv. 9–12',
    sealName: 'Canopy Seal',
    accentHex: '#63d8ff',
    musicTrack: 'canopy_reach',
    worldMapPin: { xPct: 34, yPct: 25 },
    spawnPoint: { x: 245, y: 458 },
    dojoDoor: { x: 928, y: 400, label: 'Sunbough Healing Dojo' },
    marketDoor: { x: 815, y: 535, label: 'Sunbough Outfitter Stall' },
    gymDoor: null,
    routeExits: [
      {
        id: 'sunbough_west_to_route2',
        x: 45,
        y: 458,
        direction: 'west',
        targetBiome: 'CanopyReach',
        targetMapId: 'Route2_Galebridge',
        targetSpawn: { x: 1360, y: 545 },
        label: 'West Bridge → Route 3: Galebridge Walk',
        requiredSeals: 0,
      },
      {
        id: 'sunbough_east_to_route2b',
        x: 1500,
        y: 230,
        direction: 'east',
        targetBiome: 'CanopyReach',
        targetMapId: 'Route2B_Cloudvine',
        targetSpawn: { x: 95, y: 458 },
        label: 'East Canopy Stairs → Route 4: Cloudvine Canopy',
        requiredSeals: 1,
      },
    ],
    wildRoamAnchors: [
      { x: 205, y: 425, zone: 'west', radius: 26 },
      { x: 275, y: 495, zone: 'west', radius: 26 },
      { x: 640, y: 475, zone: 'west', radius: 28 },
      { x: 1320, y: 430, zone: 'east', radius: 32 },
      { x: 1300, y: 555, zone: 'east', radius: 32 },
      { x: 1395, y: 545, zone: 'east', radius: 28 },
    ],
    npcs: [
      {
        id: 'npc_sunbough_astronomer',
        name: 'Observatory Keeper Sol',
        role: 'guide',
        x: 735,
        y: 435,
        dialogue:
          'Welcome to Sunbough Haven! From our brass telescope we can see all the way to Sunken Caverns. Heal inside the green-roofed HP Dojo before braving Route 4: Cloudvine Canopy!',
      },
      {
        id: 'npc_sunbough_trainer',
        name: 'Windcaller Kestrel',
        role: 'trainer',
        x: 1335,
        y: 475,
        dialogue:
          'Rare Top-Row species roost in these high sunboughs! Test your tempo against my sky team!',
        trainerEnemyIds: ['gk_034', 'gk_037'],
        trainerLevel: 10,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.CanopyReach.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.CanopyReach.gymMaster,
  },

  Town_LanternHollow: {
    mapId: 'Town_LanternHollow',
    isOutpostTown: true,
    habitatSlot: 2,
    biomeId: 'SunkenCaverns',
    actNumber: 3,
    townName: 'Lantern Hollow',
    routeLabel: 'Sunken Caverns · Crystal Market',
    mapTextureKey: OUTPOST_OVERWORLD_MAP_PATHS.Town_LanternHollow.key,
    mapImagePath: OUTPOST_OVERWORLD_MAP_PATHS.Town_LanternHollow.path,
    keyboardFocus: 'Bottom Row (Z X C V B N M)',
    keyboardTierShort: 'Z–M',
    levelRangeLabel: 'Lv. 13–16',
    sealName: 'Cavern Seal',
    accentHex: '#ffa35c',
    musicTrack: 'sunken_caverns',
    worldMapPin: { xPct: 55, yPct: 31 },
    spawnPoint: { x: 255, y: 500 },
    dojoDoor: { x: 525, y: 375, label: 'Lantern Hollow Dojo' },
    marketDoor: { x: 808, y: 692, label: 'Lantern Hollow Market' },
    gymDoor: null,
    routeExits: [
      {
        id: 'lantern_west_to_route3',
        x: 145,
        y: 455,
        direction: 'west',
        targetBiome: 'SunkenCaverns',
        targetMapId: 'Route3_CrystalPass',
        targetSpawn: { x: 800, y: 175 },
        label: 'West Tunnel → Route 5: Crystal Chasm Pass',
        requiredSeals: 0,
      },
      {
        id: 'lantern_north_to_route3b',
        x: 808,
        y: 145,
        direction: 'north',
        targetBiome: 'SunkenCaverns',
        targetMapId: 'Route3B_GlowstoneGorge',
        targetSpawn: { x: 265, y: 745 },
        label: 'North Tunnel → Route 6: Glowstone Gorge',
        requiredSeals: 2,
      },
    ],
    wildRoamAnchors: [
      { x: 405, y: 610, zone: 'west', radius: 34 },
      { x: 445, y: 670, zone: 'west', radius: 28 },
      { x: 965, y: 295, zone: 'west', radius: 30 },
      { x: 1035, y: 315, zone: 'east', radius: 26 },
      { x: 1455, y: 535, zone: 'east', radius: 28 },
      { x: 1335, y: 770, zone: 'east', radius: 34 },
    ],
    npcs: [
      {
        id: 'npc_lantern_merchant',
        name: 'Crystal Merchant Opal',
        role: 'guide',
        x: 808,
        y: 380,
        dialogue:
          'Welcome to Lantern Hollow Market! Stock up on rest at the Scribe Dojo, explore the glowing waterfall bridge east, then take the northern tunnel into Glowstone Gorge!',
      },
      {
        id: 'npc_lantern_trainer',
        name: 'Lanternsmith Cole',
        role: 'trainer',
        x: 1040,
        y: 535,
        dialogue:
          'Down by the turquoise falls, the rarest Bottom-Row crystal Glyphkin gather! Duel me!',
        trainerEnemyIds: ['gk_050', 'gk_053'],
        trainerLevel: 14,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.SunkenCaverns.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.SunkenCaverns.gymMaster,
  },

  Town_Snowcrest: {
    mapId: 'Town_Snowcrest',
    isOutpostTown: true,
    habitatSlot: 2,
    biomeId: 'TwinPeakCitadel',
    actNumber: 4,
    townName: 'Snowcrest Village',
    routeLabel: 'Twin-Peak Citadel · Belltower Village',
    mapTextureKey: OUTPOST_OVERWORLD_MAP_PATHS.Town_Snowcrest.key,
    mapImagePath: OUTPOST_OVERWORLD_MAP_PATHS.Town_Snowcrest.path,
    keyboardFocus: 'Shift Capitalization (Left & Right Shift)',
    keyboardTierShort: 'Shift',
    levelRangeLabel: 'Lv. 17–20',
    sealName: 'Citadel Seal',
    accentHex: '#fff08a',
    musicTrack: 'citadel_foundry',
    worldMapPin: { xPct: 77, yPct: 34 },
    spawnPoint: { x: 800, y: 790 },
    dojoDoor: { x: 305, y: 325, label: 'Snowcrest Healing Dojo' },
    marketDoor: { x: 605, y: 445, label: 'Snowcrest Outfitter Stall' },
    gymDoor: null,
    routeExits: [
      {
        id: 'snowcrest_south_to_route4',
        x: 800,
        y: 860,
        direction: 'south',
        targetBiome: 'TwinPeakCitadel',
        targetMapId: 'Route4_FrostRidge',
        targetSpawn: { x: 1320, y: 260 },
        label: 'South Avenue → Route 7: Frostbanner Ridge',
        requiredSeals: 0,
      },
      {
        id: 'snowcrest_east_to_route4b',
        x: 1545,
        y: 445,
        direction: 'east',
        targetBiome: 'TwinPeakCitadel',
        targetMapId: 'Route4B_GlacierSwitchback',
        targetSpawn: { x: 110, y: 535 },
        label: 'East Road → Route 8: Glacier Switchback',
        requiredSeals: 3,
      },
    ],
    wildRoamAnchors: [
      { x: 300, y: 575, zone: 'west', radius: 34 },
      { x: 380, y: 660, zone: 'west', radius: 34 },
      { x: 280, y: 685, zone: 'west', radius: 28 },
      { x: 1175, y: 270, zone: 'east', radius: 36 },
      { x: 1275, y: 330, zone: 'east', radius: 34 },
      { x: 1170, y: 360, zone: 'east', radius: 28 },
    ],
    npcs: [
      {
        id: 'npc_snowcrest_keeper',
        name: 'Bellkeeper Freya',
        role: 'guide',
        x: 705,
        y: 445,
        dialogue:
          'Hear the Snowcrest bell ring! Warm your hands at our northwest Scribe Dojo before crossing Route 8: Glacier Switchback down toward Clockwork Foundry!',
      },
      {
        id: 'npc_snowcrest_trainer',
        name: 'Alpine Scout Torin',
        role: 'trainer',
        x: 1055,
        y: 445,
        dialogue:
          'Snowcrest’s wild yards hide rare Shift-Caps Glyphkin! Let’s test your capitalization!',
        trainerEnemyIds: ['gk_066', 'gk_069'],
        trainerLevel: 18,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.TwinPeakCitadel.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.TwinPeakCitadel.gymMaster,
  },

  Town_Steamport: {
    mapId: 'Town_Steamport',
    isOutpostTown: true,
    habitatSlot: 2,
    biomeId: 'ClockworkFoundry',
    actNumber: 5,
    townName: 'Steamport Foundry',
    routeLabel: 'Clockwork Foundry · Brass Harbor',
    mapTextureKey: OUTPOST_OVERWORLD_MAP_PATHS.Town_Steamport.key,
    mapImagePath: OUTPOST_OVERWORLD_MAP_PATHS.Town_Steamport.path,
    keyboardFocus: 'Numbers 0–9 & Symbols',
    keyboardTierShort: '0–9',
    levelRangeLabel: 'Lv. 20–24',
    sealName: 'Foundry Seal',
    accentHex: '#ffd166',
    musicTrack: 'citadel_foundry',
    worldMapPin: { xPct: 83, yPct: 60 },
    spawnPoint: { x: 245, y: 450 },
    dojoDoor: { x: 430, y: 295, label: 'Steamport Repair Dojo' },
    marketDoor: { x: 800, y: 355, label: 'Steamport Brass Market' },
    gymDoor: null,
    routeExits: [
      {
        id: 'steamport_west_to_route5',
        x: 55,
        y: 450,
        direction: 'west',
        targetBiome: 'ClockworkFoundry',
        targetMapId: 'Route5_BrassCauseway',
        targetSpawn: { x: 1455, y: 345 },
        label: 'West Steel Bridge → Route 9: Brassworks Causeway',
        requiredSeals: 0,
      },
      {
        id: 'steamport_east_to_route5b',
        x: 1545,
        y: 450,
        direction: 'east',
        targetBiome: 'ClockworkFoundry',
        targetMapId: 'Route5B_PistonViaduct',
        targetSpawn: { x: 135, y: 225 },
        label: 'East Harbor Bridge → Route 10: Piston Viaduct',
        requiredSeals: 4,
      },
    ],
    wildRoamAnchors: [
      { x: 335, y: 315, zone: 'west', radius: 26 },
      { x: 755, y: 145, zone: 'west', radius: 34 },
      { x: 845, y: 155, zone: 'west', radius: 30 },
      { x: 1140, y: 285, zone: 'east', radius: 26 },
      { x: 1210, y: 675, zone: 'east', radius: 38 },
      { x: 565, y: 745, zone: 'east', radius: 28 },
    ],
    npcs: [
      {
        id: 'npc_steamport_captain',
        name: 'Airship Captain Gwendolyn',
        role: 'guide',
        x: 800,
        y: 455,
        dialogue:
          'Ahoy from Steamport Foundry! Recharge your squad at the Brass Repair Dojo, then head east across Route 10: Piston Viaduct to reach Starwatch Terrace!',
      },
      {
        id: 'npc_steamport_trainer',
        name: 'Harbor Machinist Rex',
        role: 'trainer',
        x: 1095,
        y: 455,
        dialogue:
          'Every gear in Steamport ticks to exact numeric keystrokes! Show me your 0–9 mastery!',
        trainerEnemyIds: ['gk_083', 'gk_086'],
        trainerLevel: 21,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.ClockworkFoundry.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.ClockworkFoundry.gymMaster,
  },

  Town_Starwatch: {
    mapId: 'Town_Starwatch',
    isOutpostTown: true,
    habitatSlot: 0,
    biomeId: 'InkwellAbyss',
    actNumber: 6,
    townName: 'Starwatch Terrace',
    routeLabel: 'The Inkwell Abyss · League Basecamp',
    mapTextureKey: OUTPOST_OVERWORLD_MAP_PATHS.Town_Starwatch.key,
    mapImagePath: OUTPOST_OVERWORLD_MAP_PATHS.Town_Starwatch.path,
    keyboardFocus: 'Full Lexicon & Rare Bigrams',
    keyboardTierShort: 'Abyss',
    levelRangeLabel: 'Lv. 22–26',
    sealName: 'Abyssal Seal',
    accentHex: '#c4b5fd',
    musicTrack: 'inkwell_abyss',
    worldMapPin: { xPct: 78, yPct: 72 },
    spawnPoint: { x: 368, y: 655 },
    dojoDoor: { x: 368, y: 428, label: 'Starwatch Astral Dojo' },
    marketDoor: { x: 1090, y: 520, label: 'Starwatch Outfitter Stall' },
    gymDoor: null,
    routeExits: [
      {
        id: 'starwatch_south_to_route5b',
        x: 368,
        y: 725,
        direction: 'south',
        targetBiome: 'ClockworkFoundry',
        targetMapId: 'Route5B_PistonViaduct',
        targetSpawn: { x: 800, y: 175 },
        label: 'South Arch → Route 10: Piston Viaduct',
        requiredSeals: 0,
      },
      {
        id: 'starwatch_north_to_route6',
        x: 1240,
        y: 75,
        direction: 'north',
        targetBiome: 'InkwellAbyss',
        targetMapId: 'Route6_StarlightRoad',
        targetSpawn: { x: 1255, y: 785 },
        label: 'North Victory Bridge → Route 11: Starlight Victory Road',
        requiredSeals: 5,
      },
    ],
    wildRoamAnchors: [
      { x: 245, y: 525, zone: 'west', radius: 30 },
      { x: 545, y: 525, zone: 'west', radius: 30 },
      { x: 235, y: 425, zone: 'west', radius: 24 },
      { x: 1120, y: 420, zone: 'east', radius: 32 },
      { x: 1345, y: 530, zone: 'east', radius: 30 },
      { x: 1135, y: 655, zone: 'east', radius: 32 },
    ],
    npcs: [
      {
        id: 'npc_starwatch_warden',
        name: 'League Warden Cassiopeia',
        role: 'guide',
        x: 520,
        y: 515,
        dialogue:
          'Welcome to Starwatch Terrace—the final basecamp before Starlight Victory Road! Heal at our Astral Dojo and prepare your strongest squad for Rival Rook and the Lexicon League!',
      },
      {
        id: 'npc_starwatch_trainer',
        name: 'Cosmic Duelist Nova',
        role: 'trainer',
        x: 1240,
        y: 515,
        dialogue:
          'Before you climb Victory Road across the northern bridge, test your full-lexicon rhythm against me!',
        trainerEnemyIds: ['gk_093', 'gk_098'],
        trainerLevel: 23,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.InkwellAbyss.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.InkwellAbyss.gymMaster,
  },
  ...RAW_ARCHIPELAGO_OUTPOSTS,
};

// ============================================================================
// 12 WILDERNESS ROUTE MAPS (2 Routes per Region -> 24 Outdoor Maps Total!)
// ============================================================================
const RAW_WORLD_ROUTES: Record<WildernessRouteId, RegionConfig> = {
  Route1_WhisperingPath: {
    mapId: 'Route1_WhisperingPath',
    isWildernessRoute: true,
    habitatSlot: 1,
    biomeId: 'HomeRowMeadows',
    actNumber: 1,
    townName: 'Route 1 · Whispering Keypath',
    routeLabel: 'Meadowvale ↔ Millbrook Hamlet',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route1_WhisperingPath.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route1_WhisperingPath.path,
    keyboardFocus: 'Home Row (A S D F · J K L ;)',
    keyboardTierShort: 'A–L',
    levelRangeLabel: 'Lv. 3–6',
    sealName: 'Home-Row Seal',
    accentHex: '#65c957',
    musicTrack: 'sanctuary_meadows',
    worldMapPin: { xPct: 25, yPct: 64 },
    spawnPoint: { x: 800, y: 815 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route1_south_to_meadowvale',
        x: 800,
        y: 862,
        direction: 'south',
        targetBiome: 'HomeRowMeadows',
        targetMapId: 'HomeRowMeadows',
        targetSpawn: { x: 992, y: 205 },
        label: 'South → Meadowvale Town',
        requiredSeals: 0,
      },
      {
        id: 'route1_north_to_millbrook',
        x: 800,
        y: 142,
        direction: 'north',
        targetBiome: 'HomeRowMeadows',
        targetMapId: 'Town_Millbrook',
        targetSpawn: { x: 812, y: 800 },
        label: 'North Tunnel → Millbrook Hamlet',
        requiredSeals: 0,
      },
    ],
    wildRoamAnchors: [
      { x: 430, y: 660, zone: 'west', radius: 34 },
      { x: 430, y: 270, zone: 'west', radius: 34 },
      { x: 1020, y: 660, zone: 'east', radius: 38 },
      { x: 1000, y: 250, zone: 'east', radius: 36 },
      { x: 440, y: 740, zone: 'west', radius: 26 },
      { x: 1050, y: 330, zone: 'east', radius: 26 },
    ],
    npcs: [
      {
        id: 'npc_r1_scout',
        name: 'Youngster Joey',
        role: 'trainer',
        x: 560,
        y: 665,
        dialogue: 'My shorts are comfy and my Home-Row typing is unstoppable! Let’s battle on Route 1!',
        trainerEnemyIds: ['gk_010', 'gk_012'],
        trainerLevel: 4,
      },
      {
        id: 'npc_r1_lass',
        name: 'Picnicker Clara',
        role: 'trainer',
        x: 590,
        y: 260,
        dialogue: 'Watch how clean my Flow meter gets when I type zero-typo words across the creek!',
        trainerEnemyIds: ['gk_013', 'gk_016'],
        trainerLevel: 5,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.HomeRowMeadows.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.HomeRowMeadows.gymMaster,
  },

  Route1B_Cloverstream: {
    mapId: 'Route1B_Cloverstream',
    isWildernessRoute: true,
    habitatSlot: 3,
    biomeId: 'HomeRowMeadows',
    actNumber: 1,
    townName: 'Route 2 · Cloverstream Woods',
    routeLabel: 'Millbrook Hamlet ↔ Treetop Village',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route1B_Cloverstream.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route1B_Cloverstream.path,
    keyboardFocus: 'Home Row (A S D F · J K L ;)',
    keyboardTierShort: 'A–L',
    levelRangeLabel: 'Lv. 5–8',
    sealName: 'Home-Row Seal',
    accentHex: '#65c957',
    musicTrack: 'sanctuary_meadows',
    worldMapPin: { xPct: 26, yPct: 46 },
    spawnPoint: { x: 800, y: 815 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route1b_south_to_millbrook',
        x: 800,
        y: 862,
        direction: 'south',
        targetBiome: 'HomeRowMeadows',
        targetMapId: 'Town_Millbrook',
        targetSpawn: { x: 812, y: 120 },
        label: 'South → Millbrook Hamlet',
        requiredSeals: 0,
      },
      {
        id: 'route1b_north_to_canopy',
        x: 800,
        y: 55,
        direction: 'north',
        targetBiome: 'CanopyReach',
        targetMapId: 'CanopyReach',
        targetSpawn: { x: 625, y: 785 },
        label: 'North Vine Stairs → Treetop Village (Canopy Reach)',
        requiredSeals: 1,
      },
    ],
    wildRoamAnchors: [
      { x: 645, y: 225, zone: 'west', radius: 34 },
      { x: 645, y: 395, zone: 'west', radius: 34 },
      { x: 585, y: 425, zone: 'west', radius: 28 },
      { x: 1015, y: 395, zone: 'east', radius: 36 },
      { x: 1030, y: 475, zone: 'east', radius: 28 },
      { x: 965, y: 718, zone: 'east', radius: 26 },
    ],
    npcs: [
      {
        id: 'npc_r1b_bugcatcher',
        name: 'Woods Scout Leo',
        role: 'trainer',
        x: 800,
        y: 660,
        dialogue: 'Cloverstream Woods is home to the rarest Home-Row creatures! Let’s test your squad before the climb to Canopy Reach!',
        trainerEnemyIds: ['gk_019', 'gk_022'],
        trainerLevel: 6,
      },
      {
        id: 'npc_r1b_botanist',
        name: 'Botanist Willow',
        role: 'trainer',
        x: 870,
        y: 315,
        dialogue: 'Only Scribes bearing the Home-Row Seal from Meadowvale Gym may ascend those northern vine stairs!',
        trainerEnemyIds: ['gk_023', 'gk_025'],
        trainerLevel: 7,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.HomeRowMeadows.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.HomeRowMeadows.gymMaster,
  },

  Route2_Galebridge: {
    mapId: 'Route2_Galebridge',
    isWildernessRoute: true,
    habitatSlot: 1,
    biomeId: 'CanopyReach',
    actNumber: 2,
    townName: 'Route 3 · Galebridge Walk',
    routeLabel: 'Treetop Village ↔ Sunbough Haven',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route2_Galebridge.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route2_Galebridge.path,
    keyboardFocus: 'Top Row (Q W E R T · Y U I O P)',
    keyboardTierShort: 'Q–P',
    levelRangeLabel: 'Lv. 8–11',
    sealName: 'Canopy Seal',
    accentHex: '#4cc3ff',
    musicTrack: 'canopy_reach',
    worldMapPin: { xPct: 31, yPct: 35 },
    spawnPoint: { x: 125, y: 840 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route2_west_to_canopy',
        x: 105,
        y: 860,
        direction: 'west',
        targetBiome: 'CanopyReach',
        targetMapId: 'CanopyReach',
        targetSpawn: { x: 1360, y: 265 },
        label: 'Southwest Bridge → Treetop Village',
        requiredSeals: 0,
      },
      {
        id: 'route2_east_to_sunbough',
        x: 1412,
        y: 545,
        direction: 'east',
        targetBiome: 'CanopyReach',
        targetMapId: 'Town_Sunbough',
        targetSpawn: { x: 145, y: 458 },
        label: 'East Vine-Bridge → Sunbough Haven',
        requiredSeals: 1,
      },
    ],
    wildRoamAnchors: [
      { x: 265, y: 505, zone: 'west', radius: 24 },
      { x: 385, y: 365, zone: 'west', radius: 24 },
      { x: 745, y: 455, zone: 'west', radius: 30 },
      { x: 825, y: 385, zone: 'east', radius: 28 },
      { x: 1215, y: 635, zone: 'east', radius: 34 },
      { x: 1350, y: 545, zone: 'east', radius: 28 },
    ],
    npcs: [
      {
        id: 'npc_r2_birdkeeper',
        name: 'Birdkeeper Milo',
        role: 'trainer',
        x: 345,
        y: 355,
        dialogue: 'My Top-Row flyers dive faster than a gale! Ready to test your Q-through-P wings?',
        trainerEnemyIds: ['gk_027', 'gk_031'],
        trainerLevel: 9,
      },
      {
        id: 'npc_r2_ranger',
        name: 'Canopy Ranger Iris',
        role: 'trainer',
        x: 1235,
        y: 615,
        dialogue: 'Clear Admin Smudge from the Wind-Chime Shrine, then cross east into Sunbough Haven!',
        trainerEnemyIds: ['gk_032', 'gk_035'],
        trainerLevel: 10,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.CanopyReach.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.CanopyReach.gymMaster,
  },

  Route2B_Cloudvine: {
    mapId: 'Route2B_Cloudvine',
    isWildernessRoute: true,
    habitatSlot: 3,
    biomeId: 'CanopyReach',
    actNumber: 2,
    townName: 'Route 4 · Cloudvine Canopy',
    routeLabel: 'Sunbough Haven ↔ Geode Hollow',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route2B_Cloudvine.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route2B_Cloudvine.path,
    keyboardFocus: 'Top Row (Q W E R T · Y U I O P)',
    keyboardTierShort: 'Q–P',
    levelRangeLabel: 'Lv. 10–13',
    sealName: 'Canopy Seal',
    accentHex: '#4cc3ff',
    musicTrack: 'canopy_reach',
    worldMapPin: { xPct: 43, yPct: 33 },
    spawnPoint: { x: 110, y: 458 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route2b_west_to_sunbough',
        x: 45,
        y: 458,
        direction: 'west',
        targetBiome: 'CanopyReach',
        targetMapId: 'Town_Sunbough',
        targetSpawn: { x: 1435, y: 315 },
        label: 'West Bridge → Sunbough Haven',
        requiredSeals: 0,
      },
      {
        id: 'route2b_east_to_caverns',
        x: 1350,
        y: 645,
        direction: 'east',
        targetBiome: 'SunkenCaverns',
        targetMapId: 'SunkenCaverns',
        targetSpawn: { x: 245, y: 710 },
        label: 'Cavern Descent Lift → Geode Hollow (Sunken Caverns)',
        requiredSeals: 2,
      },
    ],
    wildRoamAnchors: [
      { x: 430, y: 385, zone: 'west', radius: 32 },
      { x: 445, y: 535, zone: 'west', radius: 30 },
      { x: 845, y: 445, zone: 'west', radius: 32 },
      { x: 960, y: 475, zone: 'east', radius: 28 },
      { x: 1320, y: 375, zone: 'east', radius: 30 },
      { x: 645, y: 215, zone: 'east', radius: 24 },
    ],
    npcs: [
      {
        id: 'npc_r2b_glider',
        name: 'Cloud Glider Wren',
        role: 'trainer',
        x: 455,
        y: 455,
        dialogue: 'Take the high wooden boardwalk or the mossy low bridges—either way, you’re dueling my Top-Row aces!',
        trainerEnemyIds: ['gk_036', 'gk_038'],
        trainerLevel: 11,
      },
      {
        id: 'npc_r2b_warden',
        name: 'Lift Keeper Rowan',
        role: 'trainer',
        x: 1275,
        y: 445,
        dialogue: 'With the Canopy Seal from Treetop Gym, the stone cavern lift opens straight down to Geode Hollow!',
        trainerEnemyIds: ['gk_039', 'gk_041'],
        trainerLevel: 12,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.CanopyReach.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.CanopyReach.gymMaster,
  },

  Route3_CrystalPass: {
    mapId: 'Route3_CrystalPass',
    isWildernessRoute: true,
    habitatSlot: 1,
    biomeId: 'SunkenCaverns',
    actNumber: 3,
    townName: 'Route 5 · Crystal Chasm Pass',
    routeLabel: 'Geode Hollow ↔ Lantern Hollow',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route3_CrystalPass.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route3_CrystalPass.path,
    keyboardFocus: 'Bottom Row (Z X C V B N M)',
    keyboardTierShort: 'Z–M',
    levelRangeLabel: 'Lv. 12–15',
    sealName: 'Cavern Seal',
    accentHex: '#ff8a3d',
    musicTrack: 'sunken_caverns',
    worldMapPin: { xPct: 52, yPct: 31 },
    spawnPoint: { x: 165, y: 615 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route3_west_to_caverns',
        x: 152,
        y: 538,
        direction: 'west',
        targetBiome: 'SunkenCaverns',
        targetMapId: 'SunkenCaverns',
        targetSpawn: { x: 978, y: 225 },
        label: 'West Tunnel → Geode Hollow',
        requiredSeals: 0,
      },
      {
        id: 'route3_north_to_lantern',
        x: 800,
        y: 142,
        direction: 'north',
        targetBiome: 'SunkenCaverns',
        targetMapId: 'Town_LanternHollow',
        targetSpawn: { x: 220, y: 500 },
        label: 'North Stairs → Lantern Hollow',
        requiredSeals: 2,
      },
    ],
    wildRoamAnchors: [
      { x: 310, y: 615, zone: 'west', radius: 26 },
      { x: 1045, y: 735, zone: 'west', radius: 30 },
      { x: 1100, y: 535, zone: 'west', radius: 24 },
      { x: 1070, y: 310, zone: 'east', radius: 32 },
      { x: 1390, y: 310, zone: 'east', radius: 32 },
      { x: 1285, y: 525, zone: 'east', radius: 24 },
    ],
    npcs: [
      {
        id: 'npc_r3_hiker',
        name: 'Hiker Garret',
        role: 'trainer',
        x: 945,
        y: 625,
        dialogue: 'Bahaha! Nothing beats the echo of sturdy Bottom-Row keystrokes down in Crystal Chasm! Face my rock squad!',
        trainerEnemyIds: ['gk_043', 'gk_046'],
        trainerLevel: 13,
      },
      {
        id: 'npc_r3_geologist',
        name: 'Geologist Nora',
        role: 'trainer',
        x: 1180,
        y: 395,
        dialogue: 'Admin Blott tried to steal the ancient cipher stones! Let’s spar before you continue to Lantern Hollow!',
        trainerEnemyIds: ['gk_048', 'gk_052'],
        trainerLevel: 14,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.SunkenCaverns.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.SunkenCaverns.gymMaster,
  },

  Route3B_GlowstoneGorge: {
    mapId: 'Route3B_GlowstoneGorge',
    isWildernessRoute: true,
    habitatSlot: 3,
    biomeId: 'SunkenCaverns',
    actNumber: 3,
    townName: 'Route 6 · Glowstone Gorge',
    routeLabel: 'Lantern Hollow ↔ Alpine Bastion',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route3B_GlowstoneGorge.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route3B_GlowstoneGorge.path,
    keyboardFocus: 'Bottom Row (Z X C V B N M)',
    keyboardTierShort: 'Z–M',
    levelRangeLabel: 'Lv. 14–17',
    sealName: 'Cavern Seal',
    accentHex: '#ff8a3d',
    musicTrack: 'sunken_caverns',
    worldMapPin: { xPct: 60, yPct: 27 },
    spawnPoint: { x: 265, y: 745 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route3b_south_to_lantern',
        x: 265,
        y: 660,
        direction: 'south',
        targetBiome: 'SunkenCaverns',
        targetMapId: 'Town_LanternHollow',
        targetSpawn: { x: 808, y: 215 },
        label: 'West Cavern Tunnel → Lantern Hollow',
        requiredSeals: 0,
      },
      {
        id: 'route3b_north_to_citadel',
        x: 1375,
        y: 125,
        direction: 'north',
        targetBiome: 'TwinPeakCitadel',
        targetMapId: 'TwinPeakCitadel',
        targetSpawn: { x: 705, y: 780 },
        label: 'Snowy Alpine Arch → Alpine Bastion (Twin-Peak Citadel)',
        requiredSeals: 3,
      },
    ],
    wildRoamAnchors: [
      { x: 425, y: 750, zone: 'west', radius: 28 },
      { x: 525, y: 610, zone: 'west', radius: 24 },
      { x: 465, y: 210, zone: 'west', radius: 26 },
      { x: 765, y: 210, zone: 'east', radius: 28 },
      { x: 1020, y: 585, zone: 'east', radius: 28 },
      { x: 1235, y: 655, zone: 'east', radius: 32 },
    ],
    npcs: [
      {
        id: 'npc_r3b_spelunker',
        name: 'Chasm Runner Jasper',
        role: 'trainer',
        x: 525,
        y: 505,
        dialogue: 'One step across Glowstone Bridge and you’ll feel the alpine chill from Twin-Peak Citadel! Duel me first!',
        trainerEnemyIds: ['gk_054', 'gk_056'],
        trainerLevel: 15,
      },
      {
        id: 'npc_r3b_climber',
        name: 'Frost Miner Petra',
        role: 'trainer',
        x: 1185,
        y: 645,
        dialogue: 'Rare deep-cavern Glyphkin shelter right here before the frosty climb! Show me your Cavern Seal spirit!',
        trainerEnemyIds: ['gk_055', 'gk_057'],
        trainerLevel: 16,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.SunkenCaverns.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.SunkenCaverns.gymMaster,
  },

  Route4_FrostRidge: {
    mapId: 'Route4_FrostRidge',
    isWildernessRoute: true,
    habitatSlot: 1,
    biomeId: 'TwinPeakCitadel',
    actNumber: 4,
    townName: 'Route 7 · Frostbanner Ridge',
    routeLabel: 'Alpine Bastion ↔ Snowcrest Village',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route4_FrostRidge.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route4_FrostRidge.path,
    keyboardFocus: 'Shift Capitalization (Left & Right Shift)',
    keyboardTierShort: 'Shift',
    levelRangeLabel: 'Lv. 16–19',
    sealName: 'Citadel Seal',
    accentHex: '#ffe04d',
    musicTrack: 'citadel_foundry',
    worldMapPin: { xPct: 70, yPct: 28 },
    spawnPoint: { x: 412, y: 810 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route4_south_to_citadel',
        x: 412,
        y: 855,
        direction: 'south',
        targetBiome: 'TwinPeakCitadel',
        targetMapId: 'TwinPeakCitadel',
        targetSpawn: { x: 1412, y: 405 },
        label: 'South Highway → Alpine Bastion',
        requiredSeals: 0,
      },
      {
        id: 'route4_east_to_snowcrest',
        x: 1355,
        y: 235,
        direction: 'east',
        targetBiome: 'TwinPeakCitadel',
        targetMapId: 'Town_Snowcrest',
        targetSpawn: { x: 800, y: 800 },
        label: 'East Mountain Gate → Snowcrest Village',
        requiredSeals: 3,
      },
    ],
    wildRoamAnchors: [
      { x: 285, y: 585, zone: 'west', radius: 34 },
      { x: 450, y: 425, zone: 'west', radius: 32 },
      { x: 565, y: 635, zone: 'west', radius: 36 },
      { x: 565, y: 480, zone: 'east', radius: 26 },
      { x: 1125, y: 345, zone: 'east', radius: 24 },
      { x: 1245, y: 300, zone: 'east', radius: 24 },
    ],
    npcs: [
      {
        id: 'npc_r4_skier',
        name: 'Mountaineer Sven',
        role: 'trainer',
        x: 455,
        y: 535,
        dialogue: 'Up on Frostbanner Ridge, every Capital Letter shines like alpine snow! Ready for a mountain duel?',
        trainerEnemyIds: ['gk_059', 'gk_063'],
        trainerLevel: 17,
      },
      {
        id: 'npc_r4_valkyrie',
        name: 'Valkyrie Ingrid',
        role: 'trainer',
        x: 1175,
        y: 330,
        dialogue: 'Beyond the mountain gate sits cozy Snowcrest Village! Sharpen your Shift-key poise against me first!',
        trainerEnemyIds: ['gk_065', 'gk_068'],
        trainerLevel: 18,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.TwinPeakCitadel.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.TwinPeakCitadel.gymMaster,
  },

  Route4B_GlacierSwitchback: {
    mapId: 'Route4B_GlacierSwitchback',
    isWildernessRoute: true,
    habitatSlot: 3,
    biomeId: 'TwinPeakCitadel',
    actNumber: 4,
    townName: 'Route 8 · Glacier Switchback',
    routeLabel: 'Snowcrest Village ↔ Gearworks Crossing',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route4B_GlacierSwitchback.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route4B_GlacierSwitchback.path,
    keyboardFocus: 'Shift Capitalization (Left & Right Shift)',
    keyboardTierShort: 'Shift',
    levelRangeLabel: 'Lv. 18–21',
    sealName: 'Citadel Seal',
    accentHex: '#ffe04d',
    musicTrack: 'citadel_foundry',
    worldMapPin: { xPct: 77, yPct: 39 },
    spawnPoint: { x: 120, y: 535 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route4b_west_to_snowcrest',
        x: 45,
        y: 535,
        direction: 'west',
        targetBiome: 'TwinPeakCitadel',
        targetMapId: 'Town_Snowcrest',
        targetSpawn: { x: 1470, y: 445 },
        label: 'West Road → Snowcrest Village',
        requiredSeals: 0,
      },
      {
        id: 'route4b_east_to_foundry',
        x: 1400,
        y: 235,
        direction: 'east',
        targetBiome: 'ClockworkFoundry',
        targetMapId: 'ClockworkFoundry',
        targetSpawn: { x: 155, y: 520 },
        label: 'Brass Gate → Gearworks Crossing (Clockwork Foundry)',
        requiredSeals: 4,
      },
    ],
    wildRoamAnchors: [
      { x: 745, y: 690, zone: 'west', radius: 34 },
      { x: 775, y: 365, zone: 'west', radius: 24 },
      { x: 915, y: 235, zone: 'west', radius: 24 },
      { x: 1055, y: 475, zone: 'east', radius: 24 },
      { x: 1235, y: 605, zone: 'east', radius: 34 },
      { x: 1400, y: 485, zone: 'east', radius: 24 },
    ],
    npcs: [
      {
        id: 'npc_r4b_paladin',
        name: 'Glacier Knight Hal',
        role: 'trainer',
        x: 770,
        y: 525,
        dialogue: 'This switchback bridges the snowy heights and the steaming gears of Clockwork Foundry! En garde!',
        trainerEnemyIds: ['gk_070', 'gk_072'],
        trainerLevel: 19,
      },
      {
        id: 'npc_r4b_courier',
        name: 'Royal Courier Lin',
        role: 'trainer',
        x: 1200,
        y: 705,
        dialogue: 'With 4 Gym Seals, the golden Foundry Gate ahead swings wide open! Let’s have a royal Shift-key test!',
        trainerEnemyIds: ['gk_071', 'gk_073'],
        trainerLevel: 20,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.TwinPeakCitadel.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.TwinPeakCitadel.gymMaster,
  },

  Route5_BrassCauseway: {
    mapId: 'Route5_BrassCauseway',
    isWildernessRoute: true,
    habitatSlot: 1,
    biomeId: 'ClockworkFoundry',
    actNumber: 5,
    townName: 'Route 9 · Brassworks Causeway',
    routeLabel: 'Gearworks Crossing ↔ Steamport Foundry',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route5_BrassCauseway.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route5_BrassCauseway.path,
    keyboardFocus: 'Numbers 0–9 & Symbols',
    keyboardTierShort: '0–9',
    levelRangeLabel: 'Lv. 19–23',
    sealName: 'Foundry Seal',
    accentHex: '#f7b538',
    musicTrack: 'citadel_foundry',
    worldMapPin: { xPct: 81, yPct: 52 },
    spawnPoint: { x: 142, y: 460 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route5_west_to_foundry',
        x: 142,
        y: 225,
        direction: 'west',
        targetBiome: 'ClockworkFoundry',
        targetMapId: 'ClockworkFoundry',
        targetSpawn: { x: 1005, y: 340 },
        label: 'West Portal → Gearworks Crossing',
        requiredSeals: 0,
      },
      {
        id: 'route5_east_to_steamport',
        x: 1455,
        y: 280,
        direction: 'east',
        targetBiome: 'ClockworkFoundry',
        targetMapId: 'Town_Steamport',
        targetSpawn: { x: 140, y: 450 },
        label: 'Brass Gate → Steamport Foundry',
        requiredSeals: 4,
      },
    ],
    wildRoamAnchors: [
      { x: 142, y: 650, zone: 'west', radius: 22 },
      { x: 380, y: 460, zone: 'west', radius: 24 },
      { x: 560, y: 460, zone: 'west', radius: 24 },
      { x: 800, y: 720, zone: 'east', radius: 24 },
      { x: 1125, y: 460, zone: 'east', radius: 26 },
      { x: 1325, y: 460, zone: 'east', radius: 26 },
    ],
    npcs: [
      {
        id: 'npc_r5_engineer',
        name: 'Engineer Vance',
        role: 'trainer',
        x: 470,
        y: 460,
        dialogue: 'Team Redact hijacked the central Brass Relay! Warm up your Number Row on my clockwork team first!',
        trainerEnemyIds: ['gk_075', 'gk_079'],
        trainerLevel: 20,
      },
      {
        id: 'npc_r5_sentinel',
        name: 'Gear Warden Otto',
        role: 'trainer',
        x: 1225,
        y: 460,
        dialogue: 'Beyond the gilded brass gate lies Steamport Foundry harbor! Show me crisp numeric cadence!',
        trainerEnemyIds: ['gk_081', 'gk_085'],
        trainerLevel: 21,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.ClockworkFoundry.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.ClockworkFoundry.gymMaster,
  },

  Route5B_PistonViaduct: {
    mapId: 'Route5B_PistonViaduct',
    isWildernessRoute: true,
    habitatSlot: 3,
    biomeId: 'ClockworkFoundry',
    actNumber: 5,
    townName: 'Route 10 · Piston Viaduct',
    routeLabel: 'Steamport Foundry ↔ Starwatch Terrace',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route5B_PistonViaduct.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route5B_PistonViaduct.path,
    keyboardFocus: 'Numbers 0–9 & Symbols',
    keyboardTierShort: '0–9',
    levelRangeLabel: 'Lv. 21–24',
    sealName: 'Foundry Seal',
    accentHex: '#f7b538',
    musicTrack: 'citadel_foundry',
    worldMapPin: { xPct: 80, yPct: 64 },
    spawnPoint: { x: 145, y: 225 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route5b_west_to_steamport',
        x: 100,
        y: 225,
        direction: 'west',
        targetBiome: 'ClockworkFoundry',
        targetMapId: 'Town_Steamport',
        targetSpawn: { x: 1465, y: 450 },
        label: 'West Tunnel → Steamport Foundry',
        requiredSeals: 0,
      },
      {
        id: 'route5b_north_to_starwatch',
        x: 800,
        y: 135,
        direction: 'north',
        targetBiome: 'InkwellAbyss',
        targetMapId: 'Town_Starwatch',
        targetSpawn: { x: 368, y: 655 },
        label: 'Starlit Portal Arch → Starwatch Terrace (Inkwell Abyss)',
        requiredSeals: 5,
      },
    ],
    wildRoamAnchors: [
      { x: 465, y: 225, zone: 'west', radius: 24 },
      { x: 565, y: 795, zone: 'west', radius: 36 },
      { x: 645, y: 795, zone: 'west', radius: 30 },
      { x: 1055, y: 380, zone: 'east', radius: 36 },
      { x: 1165, y: 380, zone: 'east', radius: 32 },
      { x: 1225, y: 665, zone: 'east', radius: 24 },
    ],
    npcs: [
      {
        id: 'npc_r5b_mechanic',
        name: 'Viaduct Chief Vera',
        role: 'trainer',
        x: 305,
        y: 475,
        dialogue: 'Check both glowing golden gear-gardens along the viaduct for the rarest Clockwork Glyphkin!',
        trainerEnemyIds: ['gk_084', 'gk_087'],
        trainerLevel: 22,
      },
      {
        id: 'npc_r5b_keeper',
        name: 'Portal Engineer Knox',
        role: 'trainer',
        x: 1090,
        y: 225,
        dialogue: 'With 5 Gym Seals, the starlit obsidian portal straight ahead opens to Starwatch Terrace!',
        trainerEnemyIds: ['gk_088', 'gk_089'],
        trainerLevel: 23,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.ClockworkFoundry.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.ClockworkFoundry.gymMaster,
  },

  Route6_StarlightRoad: {
    mapId: 'Route6_StarlightRoad',
    isWildernessRoute: true,
    habitatSlot: 1,
    biomeId: 'InkwellAbyss',
    actNumber: 6,
    townName: 'Route 11 · Starlight Victory Road',
    routeLabel: 'Starwatch Terrace ↔ Nebula Ascent',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route6_StarlightRoad.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route6_StarlightRoad.path,
    keyboardFocus: 'Full Lexicon & Rare Bigrams',
    keyboardTierShort: 'Victory Road',
    levelRangeLabel: 'Lv. 23–26',
    sealName: 'Abyssal Seal',
    accentHex: '#a78bfa',
    musicTrack: 'inkwell_abyss',
    worldMapPin: { xPct: 74, yPct: 72 },
    spawnPoint: { x: 1255, y: 785 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route6_south_to_starwatch',
        x: 1255,
        y: 855,
        direction: 'south',
        targetBiome: 'InkwellAbyss',
        targetMapId: 'Town_Starwatch',
        targetSpawn: { x: 1240, y: 155 },
        label: 'South Gate → Starwatch Terrace',
        requiredSeals: 0,
      },
      {
        id: 'route6_north_to_route6b',
        x: 1255,
        y: 168,
        direction: 'north',
        targetBiome: 'InkwellAbyss',
        targetMapId: 'Route6B_NebulaAscent',
        targetSpawn: { x: 265, y: 745 },
        label: 'Triumphal Arch → Route 12: Nebula Ascent',
        requiredSeals: 5,
      },
    ],
    wildRoamAnchors: [
      { x: 430, y: 660, zone: 'west', radius: 36 },
      { x: 310, y: 660, zone: 'west', radius: 28 },
      { x: 380, y: 260, zone: 'west', radius: 34 },
      { x: 1125, y: 670, zone: 'east', radius: 30 },
      { x: 1385, y: 660, zone: 'east', radius: 28 },
      { x: 1140, y: 270, zone: 'east', radius: 30 },
    ],
    npcs: [
      {
        id: 'npc_r6_ace1',
        name: 'Ace Scribe Celeste',
        role: 'trainer',
        x: 560,
        y: 662,
        dialogue: 'Welcome to Starlight Victory Road! Only champions-in-the-making survive my full-lexicon barrage!',
        trainerEnemyIds: ['gk_091', 'gk_095'],
        trainerLevel: 23,
      },
      {
        id: 'npc_r6_ace2',
        name: 'Ace Scribe Darius',
        role: 'trainer',
        x: 1255,
        y: 285,
        dialogue: 'Defeat Rival Rook and cross the Triumphal Arch onto Nebula Ascent—the final step to the Lexicon League!',
        trainerEnemyIds: ['gk_097', 'gk_101'],
        trainerLevel: 25,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.InkwellAbyss.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.InkwellAbyss.gymMaster,
  },

  Route6B_NebulaAscent: {
    mapId: 'Route6B_NebulaAscent',
    isWildernessRoute: true,
    habitatSlot: 2,
    biomeId: 'InkwellAbyss',
    actNumber: 6,
    townName: 'Route 12 · Nebula Ascent',
    routeLabel: 'Victory Road ↔ Astral Quay',
    mapTextureKey: ROUTE_OVERWORLD_MAP_PATHS.Route6B_NebulaAscent.key,
    mapImagePath: ROUTE_OVERWORLD_MAP_PATHS.Route6B_NebulaAscent.path,
    keyboardFocus: 'Full Lexicon & Rare Bigrams',
    keyboardTierShort: 'Final Pass',
    levelRangeLabel: 'Lv. 24–27',
    sealName: 'Abyssal Seal',
    accentHex: '#a78bfa',
    musicTrack: 'inkwell_abyss',
    worldMapPin: { xPct: 71, yPct: 74 },
    spawnPoint: { x: 265, y: 745 },
    dojoDoor: null,
    marketDoor: null,
    gymDoor: null,
    routeExits: [
      {
        id: 'route6b_south_to_route6',
        x: 245,
        y: 785,
        direction: 'south',
        targetBiome: 'InkwellAbyss',
        targetMapId: 'Route6_StarlightRoad',
        targetSpawn: { x: 1255, y: 225 },
        label: 'Gilded Gate → Route 11: Starlight Victory Road',
        requiredSeals: 0,
      },
      {
        id: 'route6b_north_to_abyss',
        x: 1300,
        y: 225,
        direction: 'north',
        targetBiome: 'InkwellAbyss',
        targetMapId: 'InkwellAbyss',
        targetSpawn: { x: 845, y: 690 },
        label: 'Swirling Astral Portal → Astral Quay (Lexicon League)',
        requiredSeals: 5,
      },
    ],
    wildRoamAnchors: [
      { x: 365, y: 725, zone: 'west', radius: 30 },
      { x: 545, y: 770, zone: 'west', radius: 32 },
      { x: 895, y: 315, zone: 'west', radius: 32 },
      { x: 1020, y: 385, zone: 'east', radius: 30 },
      { x: 1205, y: 475, zone: 'east', radius: 34 },
      { x: 1315, y: 385, zone: 'east', radius: 28 },
    ],
    npcs: [
      {
        id: 'npc_r6b_elite1',
        name: 'Grand Scribe Helena',
        role: 'trainer',
        x: 420,
        y: 690,
        dialogue: 'Few Scribes ever cross Nebula Ascent! Let me test your poise before the golden bridge!',
        trainerEnemyIds: ['gk_099', 'gk_102'],
        trainerLevel: 25,
      },
      {
        id: 'npc_r6b_elite2',
        name: 'Grand Scribe Alaric',
        role: 'trainer',
        x: 1110,
        y: 350,
        dialogue: 'Beyond that swirling golden portal awaits Astral Quay, Director Redact, and Archivist Nyx & Inkraken!',
        trainerEnemyIds: ['gk_103', 'gk_105'],
        trainerLevel: 26,
      },
    ],
    gymAcolytes: RAW_WORLD_REGIONS.InkwellAbyss.gymAcolytes,
    gymMaster: RAW_WORLD_REGIONS.InkwellAbyss.gymMaster,
  },
  ...RAW_ARCHIPELAGO_ROUTES,
};

export const WORLD_REGIONS: Record<BiomeId, RegionConfig> = {
  HomeRowMeadows: scaleExteriorConfig(RAW_WORLD_REGIONS.HomeRowMeadows),
  CanopyReach: scaleExteriorConfig(RAW_WORLD_REGIONS.CanopyReach),
  SunkenCaverns: scaleExteriorConfig(RAW_WORLD_REGIONS.SunkenCaverns),
  TwinPeakCitadel: scaleExteriorConfig(RAW_WORLD_REGIONS.TwinPeakCitadel),
  ClockworkFoundry: scaleExteriorConfig(RAW_WORLD_REGIONS.ClockworkFoundry),
  InkwellAbyss: scaleExteriorConfig(RAW_WORLD_REGIONS.InkwellAbyss),
  CoralScriptReef: scaleExteriorConfig(RAW_WORLD_REGIONS.CoralScriptReef),
  AmberglassDunes: scaleExteriorConfig(RAW_WORLD_REGIONS.AmberglassDunes),
  VerdantScriptorium: scaleExteriorConfig(RAW_WORLD_REGIONS.VerdantScriptorium),
  PrismaticSpire: scaleExteriorConfig(RAW_WORLD_REGIONS.PrismaticSpire),
};

export const WORLD_OUTPOST_TOWNS: Record<OutpostTownId, RegionConfig> = {
  Town_Millbrook: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_Millbrook),
  Town_Sunbough: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_Sunbough),
  Town_LanternHollow: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_LanternHollow),
  Town_Snowcrest: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_Snowcrest),
  Town_Steamport: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_Steamport),
  Town_Starwatch: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_Starwatch),
  Town_Shellpress: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_Shellpress),
  Town_Kilnspire: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_Kilnspire),
  Town_Mossbind: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_Mossbind),
  Town_RefractionWatch: scaleExteriorConfig(RAW_OUTPOST_TOWNS.Town_RefractionWatch),
};

export const WORLD_ROUTES: Record<WildernessRouteId, RegionConfig> = {
  Route1_WhisperingPath: scaleExteriorConfig(RAW_WORLD_ROUTES.Route1_WhisperingPath),
  Route1B_Cloverstream: scaleExteriorConfig(RAW_WORLD_ROUTES.Route1B_Cloverstream),
  Route2_Galebridge: scaleExteriorConfig(RAW_WORLD_ROUTES.Route2_Galebridge),
  Route2B_Cloudvine: scaleExteriorConfig(RAW_WORLD_ROUTES.Route2B_Cloudvine),
  Route3_CrystalPass: scaleExteriorConfig(RAW_WORLD_ROUTES.Route3_CrystalPass),
  Route3B_GlowstoneGorge: scaleExteriorConfig(RAW_WORLD_ROUTES.Route3B_GlowstoneGorge),
  Route4_FrostRidge: scaleExteriorConfig(RAW_WORLD_ROUTES.Route4_FrostRidge),
  Route4B_GlacierSwitchback: scaleExteriorConfig(RAW_WORLD_ROUTES.Route4B_GlacierSwitchback),
  Route5_BrassCauseway: scaleExteriorConfig(RAW_WORLD_ROUTES.Route5_BrassCauseway),
  Route5B_PistonViaduct: scaleExteriorConfig(RAW_WORLD_ROUTES.Route5B_PistonViaduct),
  Route6_StarlightRoad: scaleExteriorConfig(RAW_WORLD_ROUTES.Route6_StarlightRoad),
  Route6B_NebulaAscent: scaleExteriorConfig(RAW_WORLD_ROUTES.Route6B_NebulaAscent),
  Route7_LagoonRibbon: scaleExteriorConfig(RAW_WORLD_ROUTES.Route7_LagoonRibbon),
  Route7B_KelpAtoll: scaleExteriorConfig(RAW_WORLD_ROUTES.Route7B_KelpAtoll),
  Route8_SaffronRoad: scaleExteriorConfig(RAW_WORLD_ROUTES.Route8_SaffronRoad),
  Route8B_MirageBasin: scaleExteriorConfig(RAW_WORLD_ROUTES.Route8B_MirageBasin),
  Route9_CalligraphyTerraces: scaleExteriorConfig(RAW_WORLD_ROUTES.Route9_CalligraphyTerraces),
  Route9B_BambooHollow: scaleExteriorConfig(RAW_WORLD_ROUTES.Route9B_BambooHollow),
  Route10_RainbowCauseway: scaleExteriorConfig(RAW_WORLD_ROUTES.Route10_RainbowCauseway),
  Route10B_ZenithCloudwalk: scaleExteriorConfig(RAW_WORLD_ROUTES.Route10B_ZenithCloudwalk),
};

/** Mainland Wilderness Routes (Routes 1..12) */
export const MAINLAND_ROUTE_ORDER: readonly WildernessRouteId[] = [
  'Route1_WhisperingPath',
  'Route1B_Cloverstream',
  'Route2_Galebridge',
  'Route2B_Cloudvine',
  'Route3_CrystalPass',
  'Route3B_GlowstoneGorge',
  'Route4_FrostRidge',
  'Route4B_GlacierSwitchback',
  'Route5_BrassCauseway',
  'Route5B_PistonViaduct',
  'Route6_StarlightRoad',
  'Route6B_NebulaAscent',
];

/** All 20 Wilderness Routes in canonical adventure order */
export const WORLD_ROUTE_ORDER: readonly WildernessRouteId[] = [
  ...MAINLAND_ROUTE_ORDER,
  ...ARCHIPELAGO_ROUTE_ORDER,
];

/** Mainland Towns (6 Gym Cities + 6 Outpost Towns) */
export const MAINLAND_TOWN_ORDER: readonly TownMapId[] = [
  'HomeRowMeadows',
  'Town_Millbrook',
  'CanopyReach',
  'Town_Sunbough',
  'SunkenCaverns',
  'Town_LanternHollow',
  'TwinPeakCitadel',
  'Town_Snowcrest',
  'ClockworkFoundry',
  'Town_Steamport',
  'Town_Starwatch',
  'InkwellAbyss',
];

/** All 20 Towns (10 Gym Cities + 10 Outpost Towns) in canonical Pokémon adventure order */
export const WORLD_TOWN_ORDER: readonly TownMapId[] = [
  ...MAINLAND_TOWN_ORDER,
  ...ARCHIPELAGO_TOWN_ORDER,
];

export const ALL_WORLD_TOWNS: Record<TownMapId, RegionConfig> = {
  ...WORLD_REGIONS,
  ...WORLD_OUTPOST_TOWNS,
};

export const ALL_OVERWORLD_MAPS: Record<OverworldMapId, RegionConfig> = {
  ...WORLD_REGIONS,
  ...WORLD_OUTPOST_TOWNS,
  ...WORLD_ROUTES,
};

export function getOverworldMapConfig(mapId: string): RegionConfig {
  return (ALL_OVERWORLD_MAPS as Record<string, RegionConfig>)[mapId] ?? WORLD_REGIONS.HomeRowMeadows;
}

export function isWildernessRouteMap(mapId: string): mapId is WildernessRouteId {
  return mapId in WORLD_ROUTES;
}

export function isTownMap(mapId: string): mapId is TownMapId {
  return mapId in ALL_WORLD_TOWNS;
}

export const WORLD_TOWN_CONNECTIONS: Array<[TownMapId, TownMapId]> = [
  ['HomeRowMeadows', 'Town_Millbrook'],
  ['Town_Millbrook', 'CanopyReach'],
  ['CanopyReach', 'Town_Sunbough'],
  ['Town_Sunbough', 'SunkenCaverns'],
  ['SunkenCaverns', 'Town_LanternHollow'],
  ['Town_LanternHollow', 'TwinPeakCitadel'],
  ['TwinPeakCitadel', 'Town_Snowcrest'],
  ['Town_Snowcrest', 'ClockworkFoundry'],
  ['ClockworkFoundry', 'Town_Steamport'],
  ['Town_Steamport', 'Town_Starwatch'],
  ['Town_Starwatch', 'InkwellAbyss'],
];

export const REGION_ROUTE_CONNECTIONS: Array<[BiomeId, BiomeId]> = [
  ['HomeRowMeadows', 'CanopyReach'],
  ['CanopyReach', 'SunkenCaverns'],
  ['SunkenCaverns', 'TwinPeakCitadel'],
  ['TwinPeakCitadel', 'ClockworkFoundry'],
  ['ClockworkFoundry', 'InkwellAbyss'],
];

export function hasRegionSeal(save: PlayerSaveData, biomeId: BiomeId): boolean {
  if (biomeId === 'HomeRowMeadows') {
    return Boolean(save.flags?.homeRowSeal || save.flags?.biomeSeals?.HomeRowMeadows);
  }
  return Boolean(save.flags?.biomeSeals?.[biomeId]);
}

export function getEarnedSealCount(save: PlayerSaveData): number {
  let count = 0;
  for (const biomeId of BIOME_ORDER) {
    if (hasRegionSeal(save, biomeId)) count++;
  }
  return count;
}

export function getRegionUnlockRequirement(biomeId: BiomeId): number {
  switch (biomeId) {
    case 'HomeRowMeadows':
      return 0;
    case 'CanopyReach':
      return 1;
    case 'SunkenCaverns':
      return 2;
    case 'TwinPeakCitadel':
      return 3;
    case 'ClockworkFoundry':
      return 4;
    case 'InkwellAbyss':
      return 5;
    case 'CoralScriptReef':
      return 6; // Unlocks after conquering the Mainland Lexicon League (6 Seals, or Veteran Mode)
    case 'AmberglassDunes':
      return 7;
    case 'VerdantScriptorium':
      return 8;
    case 'PrismaticSpire':
      return 9;
  }
}

export function isRegionUnlocked(save: PlayerSaveData, biomeId: BiomeId): boolean {
  if (save.settings?.veteranMode) return true;
  // Allow chaining directly through the Archipelago once Tidequill Ferry is unlocked!
  if (biomeId === 'AmberglassDunes' && hasRegionSeal(save, 'CoralScriptReef')) return true;
  if (biomeId === 'VerdantScriptorium' && hasRegionSeal(save, 'AmberglassDunes')) return true;
  if (biomeId === 'PrismaticSpire' && hasRegionSeal(save, 'VerdantScriptorium')) return true;
  return getEarnedSealCount(save) >= getRegionUnlockRequirement(biomeId);
}

export function isGymUnlocked(save: PlayerSaveData, biomeId: BiomeId): boolean {
  if (save.settings?.veteranMode) return true;
  if (!isRegionUnlocked(save, biomeId)) return false;
  const req = WORLD_REGIONS[biomeId]?.gymDoor?.requiredSeals ?? 0;
  return getEarnedSealCount(save) >= req;
}

export function getNextMythicalId(
  save: PlayerSaveData,
  cursor = 0,
  biomeId: BiomeId = 'InkwellAbyss'
): {
  monsterId: string;
  uncaughtCount: number;
  totalCount: number;
  allCaught: boolean;
} {
  const pool =
    biomeId === 'PrismaticSpire'
      ? ARCHIPELAGO_MYTHICAL_IDS.filter((id) => id === 'gk_557' || id === 'gk_559')
      : ENDGAME_MYTHICAL_IDS.filter((id) => !ARCHIPELAGO_MYTHICAL_IDS.includes(id));
  const safePool = pool.length > 0 ? pool : ENDGAME_MYTHICAL_IDS;
  const uncaught = safePool.filter((id) => !save.lexidex?.[id]?.caught);
  if (uncaught.length > 0) {
    return {
      monsterId: uncaught[cursor % uncaught.length],
      uncaughtCount: uncaught.length,
      totalCount: safePool.length,
      allCaught: false,
    };
  }
  return {
    monsterId: safePool[cursor % safePool.length],
    uncaughtCount: 0,
    totalCount: safePool.length,
    allCaught: true,
  };
}

/**
 * Partitions a biome's 16 wild species into 4 distinct habitat slices (habitatSlot 0..3)
 * so all 120 Glyphkin are thoughtfully spread out across all 24 Towns & Wilderness Routes!
 */
export function getLocalHabitatPool(
  mapOrBiomeId: OverworldMapId,
  biomeSpawns: BiomeSpawnEntry[]
): BiomeSpawnEntry[] {
  const region = getOverworldMapConfig(mapOrBiomeId);
  const nonBoss = biomeSpawns.filter((s) => s.zone !== 'boss');
  if (nonBoss.length <= 4) return nonBoss;

  const sorted = [...nonBoss].sort((a, b) => a.monsterId.localeCompare(b.monsterId));
  const start = Math.floor((region.habitatSlot * sorted.length) / 4);
  const end = Math.floor(((region.habitatSlot + 1) * sorted.length) / 4);
  const slice = sorted.slice(start, Math.max(start + 1, end));
  return slice.length > 0 ? slice : sorted;
}

export function getLocalWildSpeciesIds(
  mapOrBiomeId: OverworldMapId,
  biomeSpawns: BiomeSpawnEntry[]
): string[] {
  return Array.from(new Set(getLocalHabitatPool(mapOrBiomeId, biomeSpawns).map((e) => e.monsterId)));
}

export interface RegionMonsterRosterEntry {
  monsterId: string;
  source: 'roaming' | 'core_wild' | 'sub_route' | 'boss' | 'mythical';
  subRouteLabel?: string;
  minLevel?: number;
  maxLevel?: number;
  seen: boolean;
  caught: boolean;
  pristine: boolean;
}

export interface RegionMonsterRosterSummary {
  mapId: OverworldMapId;
  biomeId: BiomeId;
  /** Species directly roaming on this route (or local habitat slice for a town) */
  localSpecies: RegionMonsterRosterEntry[];
  /** Core base-route wilds (16 species) in this region */
  coreSpecies: RegionMonsterRosterEntry[];
  /** Complete region wild roster: core + sub-routes B/C + gym boss/mythicals */
  regionSpecies: RegionMonsterRosterEntry[];
  localCaughtCount: number;
  localTotalCount: number;
  coreCaughtCount: number;
  coreTotalCount: number;
  regionCaughtCount: number;
  regionSeenCount: number;
  regionTotalCount: number;
  regionPristineCount: number;
}

/**
 * Computes the complete monster availability & player caught/seen/pristine breakdown
 * for any Town or Wilderness Route on the World Region Map.
 */
export function getRegionMonsterRoster(
  mapId: OverworldMapId,
  biomeSpawns: BiomeSpawnEntry[],
  save: Pick<PlayerSaveData, 'lexidex'>
): RegionMonsterRosterSummary {
  const region = getOverworldMapConfig(mapId);
  const biomeId = region.biomeId;
  const lexidex = save.lexidex ?? {};
  const levelBoost = region.habitatSlot === 3 ? 2 : region.habitatSlot === 2 ? 1 : 0;

  const makeEntry = (
    monsterId: string,
    source: RegionMonsterRosterEntry['source'],
    extra?: { subRouteLabel?: string; minLevel?: number; maxLevel?: number }
  ): RegionMonsterRosterEntry => {
    const dex = lexidex[monsterId];
    const caught = Boolean(dex?.caught);
    const seen = Boolean(dex?.seen || caught);
    const pristine = Boolean(dex?.pristine);
    return {
      monsterId,
      source,
      subRouteLabel: extra?.subRouteLabel,
      minLevel: extra?.minLevel,
      maxLevel: extra?.maxLevel,
      seen,
      caught,
      pristine,
    };
  };

  // 1. Local habitat slice (exact roaming wilds on a wilderness route)
  const localPool = getLocalHabitatPool(mapId, biomeSpawns);
  const localSeenIds = new Set<string>();
  const localSpecies: RegionMonsterRosterEntry[] = [];
  for (const s of localPool) {
    if (localSeenIds.has(s.monsterId)) continue;
    localSeenIds.add(s.monsterId);
    localSpecies.push(
      makeEntry(s.monsterId, isWildernessRouteMap(mapId) ? 'roaming' : 'core_wild', {
        minLevel: Math.max(1, s.minLevel + levelBoost),
        maxLevel: Math.max(1, s.maxLevel + levelBoost),
      })
    );
  }

  // 2. Sub-routes for this biome (A = core 16, B/C = extra tall-grass / sub-route habitats)
  const subRoutes = getSubRoutesForBiome(biomeId);
  const subRouteLookup = new Map<string, { id: string; slot: string; levelBand: [number, number] }>();
  for (const sr of subRoutes) {
    for (const id of sr.wildIds) {
      subRouteLookup.set(id, { id: sr.id, slot: sr.slot, levelBand: sr.levelBand });
    }
  }

  const coreSpecies: RegionMonsterRosterEntry[] = [];
  const regionSpeciesMap = new Map<string, RegionMonsterRosterEntry>();

  for (const s of biomeSpawns) {
    if (regionSpeciesMap.has(s.monsterId)) continue;
    if (s.zone === 'boss') {
      regionSpeciesMap.set(
        s.monsterId,
        makeEntry(s.monsterId, 'boss', {
          subRouteLabel: 'Gym Ace',
          minLevel: s.minLevel,
          maxLevel: s.maxLevel,
        })
      );
      continue;
    }
    const srInfo = subRouteLookup.get(s.monsterId);
    const isCore = !srInfo || srInfo.slot === 'A';
    const isLocalRoaming = isWildernessRouteMap(mapId) && localSeenIds.has(s.monsterId);
    const entry = makeEntry(
      s.monsterId,
      isLocalRoaming ? 'roaming' : isCore ? 'core_wild' : 'sub_route',
      {
        subRouteLabel: isLocalRoaming
          ? 'Roaming Here'
          : srInfo
            ? `Zone ${srInfo.id}`
            : 'Wild',
        minLevel: s.minLevel,
        maxLevel: s.maxLevel,
      }
    );
    regionSpeciesMap.set(s.monsterId, entry);
    if (isCore) coreSpecies.push(entry);
  }

  for (const sr of subRoutes) {
    for (const id of sr.wildIds) {
      if (regionSpeciesMap.has(id)) continue;
      const entry = makeEntry(id, sr.slot === 'A' ? 'core_wild' : 'sub_route', {
        subRouteLabel: `Zone ${sr.id}`,
        minLevel: sr.levelBand[0],
        maxLevel: sr.levelBand[1],
      });
      regionSpeciesMap.set(id, entry);
      if (sr.slot === 'A') coreSpecies.push(entry);
    }
  }

  // Sort: Roaming/Core first, then Sub-Routes, then Boss; within each group by monsterId
  const sourceOrder: Record<RegionMonsterRosterEntry['source'], number> = {
    roaming: 0,
    core_wild: 1,
    sub_route: 2,
    boss: 3,
    mythical: 4,
  };
  const regionSpecies = Array.from(regionSpeciesMap.values()).sort((a, b) => {
    const diff = sourceOrder[a.source] - sourceOrder[b.source];
    return diff !== 0 ? diff : a.monsterId.localeCompare(b.monsterId);
  });

  return {
    mapId,
    biomeId,
    localSpecies,
    coreSpecies,
    regionSpecies,
    localCaughtCount: localSpecies.filter((e) => e.caught).length,
    localTotalCount: localSpecies.length,
    coreCaughtCount: coreSpecies.filter((e) => e.caught).length,
    coreTotalCount: coreSpecies.length,
    regionCaughtCount: regionSpecies.filter((e) => e.caught).length,
    regionSeenCount: regionSpecies.filter((e) => e.seen).length,
    regionTotalCount: regionSpecies.length,
    regionPristineCount: regionSpecies.filter((e) => e.pristine).length,
  };
}

/**
 * Deterministically picks roaming visible wild Glyphkin for ANY of the 24 Town or Wilderness Route maps,
 * spreading each biome's 16 wild species across its 4 distinct map habitats!
 */
export function pickRegionWildSpawns(
  mapOrBiomeId: OverworldMapId,
  biomeSpawns: BiomeSpawnEntry[]
): RegionRoamingSpec[] {
  const region = getOverworldMapConfig(mapOrBiomeId);
  if (!region) return [];
  // Safe-Zone Rule: Cities & Outpost Towns have ZERO hostile wild spawns
  if (isTownMap(region.mapId)) return [];

  const habitatPool = getLocalHabitatPool(mapOrBiomeId, biomeSpawns);
  if (habitatPool.length === 0) return [];

  const levelBoost = region.habitatSlot === 3 ? 2 : region.habitatSlot === 2 ? 1 : 0;

  const pickLevel = (entry: BiomeSpawnEntry, idx: number): number => {
    const minLv = Math.max(1, entry.minLevel + levelBoost);
    const maxLv = Math.max(minLv, entry.maxLevel + levelBoost);
    if (minLv === maxLv) return minLv;
    return minLv + (idx % (maxLv - minLv + 1));
  };

  const results: RegionRoamingSpec[] = [];
  let cursor = 0;

  region.wildRoamAnchors.forEach((anchor, i) => {
    let chosen: BiomeSpawnEntry;
    let level: number;

    if (region.mapId === 'HomeRowMeadows' && i === 0) {
      const saladon = habitatPool.find((e) => e.monsterId === 'gk_010') ?? habitatPool[0];
      chosen = saladon;
      level = Math.min(chosen.maxLevel, Math.max(chosen.minLevel, 4));
    } else {
      chosen = habitatPool[cursor % habitatPool.length];
      level = pickLevel(chosen, cursor);
      cursor++;
    }

    results.push({
      uid: `roam_${region.mapId}_${i}_${chosen.monsterId}`,
      mapId: region.mapId,
      biomeId: region.biomeId,
      monsterId: chosen.monsterId,
      level,
      zone: anchor.zone,
      homeX: anchor.x,
      homeY: anchor.y,
      wanderRadius: anchor.radius,
      phaseOffset: i * 1.19,
    });
  });

  return results;
}

export interface HiddenGrassEncounterPick {
  monsterId: string;
  level: number;
  wasUnseen: boolean;
}

/**
 * Picks a surprise tall-grass encounter on Wilderness Routes from the region's full wild
 * roster (base biome spawns + 3 regional sub-routes), prioritizing unseen & non-roaming
 * species so hidden Glyphkin emerge organically when players explore tall grass!
 * Strictly returns `null` inside Safe Cities & Outpost Towns.
 */
export function pickHiddenTallGrassEncounter(
  mapId: OverworldMapId,
  biomeSpawns: BiomeSpawnEntry[],
  save: Pick<PlayerSaveData, 'lexidex'> & Partial<Pick<PlayerSaveData, 'economy'>>,
  visibleRoamingIds: ReadonlyArray<string> = [],
  rng: () => number = Math.random,
  options?: {
    incenseActive?: boolean;
    resolveMonster?: (id: string) => MonsterDefinition | undefined;
  }
): HiddenGrassEncounterPick | null {
  if (!isWildernessRouteMap(mapId)) return null;
  const region = getOverworldMapConfig(mapId);
  if (!region) return null;

  const incenseOn =
    options?.incenseActive ?? (save.economy?.activeBuffs?.glyphIncenseEncounters ?? 0) > 0;
  const levelBoost =
    (region.habitatSlot === 3 ? 2 : region.habitatSlot === 2 ? 1 : 0) + (incenseOn ? 1 : 0);
  const candidateMap = new Map<string, { monsterId: string; minLevel: number; maxLevel: number }>();

  for (const entry of biomeSpawns) {
    if (entry.zone === 'boss') continue;
    const minLevel = Math.max(1, entry.minLevel + levelBoost);
    const maxLevel = Math.max(minLevel, entry.maxLevel + levelBoost);
    candidateMap.set(entry.monsterId, { monsterId: entry.monsterId, minLevel, maxLevel });
  }

  for (const subRoute of getSubRoutesForBiome(region.biomeId)) {
    const [bandMin, bandMax] = subRoute.levelBand;
    const minLevel = Math.max(1, bandMin + (levelBoost > 0 ? 1 : 0));
    const maxLevel = Math.max(minLevel, bandMax + (incenseOn ? 1 : 0));
    for (const id of subRoute.wildIds) {
      if (!candidateMap.has(id)) {
        candidateMap.set(id, { monsterId: id, minLevel, maxLevel });
      }
    }
  }

  const allCandidates = Array.from(candidateMap.values());
  if (allCandidates.length === 0) return null;

  const lexidex = save.lexidex ?? {};
  const visibleSet = new Set(visibleRoamingIds);

  const unseenHidden = allCandidates.filter((c) => !lexidex[c.monsterId]?.seen && !visibleSet.has(c.monsterId));
  const unseenAny = allCandidates.filter((c) => !lexidex[c.monsterId]?.seen);
  const uncaughtHidden = allCandidates.filter((c) => !lexidex[c.monsterId]?.caught && !visibleSet.has(c.monsterId));
  const hiddenAny = allCandidates.filter((c) => !visibleSet.has(c.monsterId));

  let pool =
    unseenHidden.length > 0
      ? unseenHidden
      : unseenAny.length > 0
        ? unseenAny
        : uncaughtHidden.length > 0
          ? uncaughtHidden
          : hiddenAny.length > 0
            ? hiddenAny
            : allCandidates;

  // Sub-Route Glyph Incense: strongly prioritize Stage-2+ evolved / rarer sub-route encounters!
  if (incenseOn && options?.resolveMonster) {
    const stage2InPool = pool.filter((c) => (options.resolveMonster!(c.monsterId)?.stage ?? 1) >= 2);
    const stage2InAll = allCandidates.filter(
      (c) => (options.resolveMonster!(c.monsterId)?.stage ?? 1) >= 2
    );
    if (stage2InPool.length > 0) {
      pool = stage2InPool;
    } else if (stage2InAll.length > 0 && rng() < 0.65) {
      pool = stage2InAll;
    }
  }

  const r1 = Math.max(0, Math.min(0.999999, rng()));
  const chosen = pool[Math.floor(r1 * pool.length)] ?? pool[0];
  const r2 = Math.max(0, Math.min(0.999999, rng()));
  const levelSpan = Math.max(1, chosen.maxLevel - chosen.minLevel + 1);
  const level = chosen.minLevel + Math.floor(r2 * levelSpan);

  return {
    monsterId: chosen.monsterId,
    level,
    wasUnseen: !lexidex[chosen.monsterId]?.seen,
  };
}

// ============================================================================
// Pokémon-Style Trainer Sight-Spot Detection & Escalating Rematch Scaling
// ============================================================================

export function getTrainerWinCount(
  save: Pick<PlayerSaveData, 'flags' | 'defeatedTrainers'> | null | undefined,
  trainerId: string
): number {
  if (!save || !trainerId) return 0;
  const fromMap = save.flags?.trainerWins?.[trainerId];
  if (typeof fromMap === 'number' && Number.isFinite(fromMap) && fromMap > 0) {
    return Math.floor(fromMap);
  }
  if (Array.isArray(save.defeatedTrainers) && save.defeatedTrainers.includes(trainerId)) {
    return 1;
  }
  return 0;
}

export function recordTrainerWin(save: PlayerSaveData, trainerId: string): number {
  if (!save.flags) {
    save.flags = { homeRowSeal: false, introSeen: false, tutorialSeen: false };
  }
  if (!save.flags.trainerWins) {
    save.flags.trainerWins = {};
  }
  const prev = getTrainerWinCount(save, trainerId);
  const next = prev + 1;
  save.flags.trainerWins[trainerId] = next;
  if (!Array.isArray(save.defeatedTrainers)) {
    save.defeatedTrainers = [];
  }
  if (!save.defeatedTrainers.includes(trainerId)) {
    save.defeatedTrainers.push(trainerId);
  }
  return next;
}

export interface TrainerRematchSpec {
  level: number;
  enemyIds: string[];
  rematchTier: number;
  isRematch: boolean;
}

/**
 * Scales a trainer's party level (+3 Lv per win, capped at Lv. 30), expands their team
 * up to 3 Glyphkin on rematches, and evolves their monsters when they reach evolution level!
 */
export function computeTrainerRematchSpec(opts: {
  baseLevel: number;
  baseEnemyIds: readonly string[];
  wins: number;
  biomeSpawns?: readonly BiomeSpawnEntry[];
  resolveMonster?: (id: string) => MonsterDefinition | undefined;
}): TrainerRematchSpec {
  const safeWins = Math.max(0, Math.floor(opts.wins));
  const baseLv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(opts.baseLevel || 4)));

  if (safeWins <= 0) {
    return {
      level: baseLv,
      enemyIds: [...opts.baseEnemyIds],
      rematchTier: 0,
      isRematch: false,
    };
  }

  const scaledLevel = Math.min(MAX_LEVEL, baseLv + safeWins * 3);
  const party = [...opts.baseEnemyIds];

  // Expand team size up to 3 Glyphkin on rematches so trainers feel genuinely tougher!
  if (party.length < 3 && opts.biomeSpawns && opts.biomeSpawns.length > 0) {
    const desiredSize = Math.min(3, opts.baseEnemyIds.length + safeWins);
    const pool = opts.biomeSpawns
      .filter((s) => s.zone !== 'boss' && !party.includes(s.monsterId))
      .map((s) => s.monsterId);
    for (let i = 0; i < pool.length && party.length < desiredSize; i++) {
      party.push(pool[i]);
    }
  }

  // Automatically evolve party members whose evolution milestone has been reached at scaledLevel
  const evolvedParty = opts.resolveMonster
    ? party.map((id) => {
        let curId = id;
        for (let hop = 0; hop < 3; hop++) {
          const def = opts.resolveMonster!(curId);
          if (def?.evolution && scaledLevel >= def.evolution.minLevel) {
            curId = def.evolution.evolvesTo;
          } else {
            break;
          }
        }
        return curId;
      })
    : party;

  return {
    level: scaledLevel,
    enemyIds: evolvedParty,
    rematchTier: safeWins,
    isRematch: true,
  };
}

/**
 * Classic Pokémon-style trainer line-of-sight detection:
 * Triggers when the player walks into the trainer's forward gaze corridor (up to `sightDist`)
 * OR enters close proximity (`proximityDist`).
 */
export function isPlayerSpottedByTrainer(
  trainerX: number,
  trainerY: number,
  facing: 'up' | 'down' | 'left' | 'right',
  playerX: number,
  playerY: number,
  sightDist = 148,
  corridorHalfW = 54,
  proximityDist = 82
): boolean {
  const dx = playerX - trainerX;
  const dy = playerY - trainerY;
  const distSq = dx * dx + dy * dy;
  if (distSq <= proximityDist * proximityDist) return true;
  if (distSq > sightDist * sightDist) return false;

  switch (facing) {
    case 'down':
      return dy >= 0 && dy <= sightDist && Math.abs(dx) <= corridorHalfW;
    case 'up':
      return dy <= 0 && -dy <= sightDist && Math.abs(dx) <= corridorHalfW;
    case 'right':
      return dx >= 0 && dx <= sightDist && Math.abs(dy) <= corridorHalfW;
    case 'left':
      return dx <= 0 && -dx <= sightDist && Math.abs(dy) <= corridorHalfW;
  }
}
