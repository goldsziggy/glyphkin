import type { BiomeId } from '../types';
import livingTilesRaw from '../data/livingTiles.json';
import { EXTERIOR_WORLD_SCALE } from './walkability';
import { REGION_H, REGION_W } from './worldRegions';

export const LIVING_TILES_ATLAS_KEY = 'living_world_tiles';
export const LIVING_TILES_IMAGE_PATH = './assets/tiles/living_world_tiles.webp';
export const LIVING_TILES_JSON_PATH = './assets/tiles/living_world_tiles.json';

export type WaterTileKind = 'water' | 'shore_foam' | 'bridge_foam' | 'ink_tide';
export type ReactiveTileKind = 'grass' | 'spore';
export type SwayTileKind = 'flower' | 'canopy_leaf' | 'serif_banner';
export type KeycapLetterKey = 'A' | 'S' | 'D' | 'F' | 'J' | 'K' | 'L' | 'semi';
export type AnimatedPropKind =
  | 'lantern'
  | 'weathervane'
  | 'magma_vent'
  | 'wall_torch'
  | 'brass_gear'
  | 'steam_puff';

export type StaticAccentFrame =
  | 'cliff_ledge_top'
  | 'cliff_ledge_face'
  | 'cliff_stairs'
  | 'dirt_center'
  | 'dirt_edge_n'
  | 'dirt_edge_s'
  | 'dirt_edge_e'
  | 'dirt_edge_w'
  | 'dirt_corner_nw'
  | 'dirt_corner_ne'
  | 'dirt_corner_sw'
  | 'dirt_corner_se'
  | 'dojo_roof_tile'
  | 'signpost_wood'
  | 'bridge_plank';

export interface WaterTileSpec {
  x: number;
  y: number;
  kind: WaterTileKind;
  alpha: number;
}

export interface RippleZoneSpec {
  x: number;
  y: number;
  radius: number;
  astral: boolean;
}

export interface ReactiveTileSpec {
  x: number;
  y: number;
  kind: ReactiveTileKind;
  scale: number;
}

export interface SwayTileSpec {
  x: number;
  y: number;
  kind: SwayTileKind;
  scale: number;
}

export interface KeycapStoneSpec {
  x: number;
  y: number;
  key: KeycapLetterKey;
  staggerIndex: number;
  group: 'left' | 'right';
}

export interface AnimatedPropSpec {
  x: number;
  y: number;
  kind: AnimatedPropKind;
  groundLayer: boolean;
  scale: number;
}

export interface StaticAccentSpec {
  x: number;
  y: number;
  frame: StaticAccentFrame;
  groundLayer: boolean;
  alpha: number;
}

export interface LivingMapLayout {
  mapId: string;
  biomeId: BiomeId;
  worldWidth: number;
  worldHeight: number;
  waterTiles: WaterTileSpec[];
  rippleZones: RippleZoneSpec[];
  reactiveTiles: ReactiveTileSpec[];
  swayTiles: SwayTileSpec[];
  keycapStones: KeycapStoneSpec[];
  animatedProps: AnimatedPropSpec[];
  staticAccents: StaticAccentSpec[];
}

interface RawReactivePatch {
  x: number;
  y: number;
  cols?: number;
  rows?: number;
  spacing?: number;
  kind: ReactiveTileKind;
}

interface RawMapEntry {
  biomeId: BiomeId;
  keycapStones: KeycapStoneSpec[];
  waterTiles: Array<{ x: number; y: number; kind: WaterTileKind; alpha?: number }>;
  rippleZones: RippleZoneSpec[];
  reactivePatches: RawReactivePatch[];
  swayTiles: Array<{ x: number; y: number; kind: SwayTileKind; scale?: number }>;
  animatedProps: Array<{
    x: number;
    y: number;
    kind: AnimatedPropKind;
    groundLayer: boolean;
    scale?: number;
  }>;
  staticAccents: Array<{
    x: number;
    y: number;
    frame: StaticAccentFrame;
    groundLayer: boolean;
    alpha?: number;
  }>;
}

interface RawLivingTilesFile {
  version: string;
  coordSpace: string;
  atlasKey: string;
  atlasImagePath: string;
  atlasJsonPath: string;
  maps: Record<string, RawMapEntry>;
}

const RAW_DATA = livingTilesRaw as unknown as RawLivingTilesFile;
const LAYOUT_CACHE = new Map<string, LivingMapLayout>();

const scaleCoord = (v: number): number => Math.round(v * EXTERIOR_WORLD_SCALE);

function expandRawEntry(mapId: string, biomeId: BiomeId, raw: RawMapEntry): LivingMapLayout {
  const waterTiles: WaterTileSpec[] = raw.waterTiles.map((t) => ({
    x: scaleCoord(t.x),
    y: scaleCoord(t.y),
    kind: t.kind,
    alpha: t.alpha ?? 0.72,
  }));

  const rippleZones: RippleZoneSpec[] = raw.rippleZones.map((z) => ({
    x: scaleCoord(z.x),
    y: scaleCoord(z.y),
    radius: scaleCoord(z.radius),
    astral: z.astral,
  }));

  const reactiveTiles: ReactiveTileSpec[] = [];
  for (let pIdx = 0; pIdx < raw.reactivePatches.length; pIdx++) {
    const patch = raw.reactivePatches[pIdx];
    const cols = patch.cols ?? 1;
    const rows = patch.rows ?? 1;
    const step = scaleCoord(patch.spacing ?? 38);
    const originX = scaleCoord(patch.x);
    const originY = scaleCoord(patch.y);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Deterministic subtle organic offset (+/- 6px) so clearings feel hand-placed
        const seed = pIdx * 31 + r * 17 + c * 13;
        const jx = cols === 1 && rows === 1 ? 0 : ((seed * 7) % 13) - 6;
        const jy = cols === 1 && rows === 1 ? 0 : ((seed * 11) % 11) - 5;
        reactiveTiles.push({
          x: originX + c * step + jx,
          y: originY + r * step + jy,
          kind: patch.kind,
          scale: 1.0,
        });
      }
    }
  }

  const swayTiles: SwayTileSpec[] = raw.swayTiles.map((s) => ({
    x: scaleCoord(s.x),
    y: scaleCoord(s.y),
    kind: s.kind,
    scale: s.scale ?? 1.0,
  }));

  const keycapStones: KeycapStoneSpec[] = raw.keycapStones.map((k) => ({
    ...k,
    x: scaleCoord(k.x),
    y: scaleCoord(k.y),
  }));

  const animatedProps: AnimatedPropSpec[] = raw.animatedProps.map((p) => ({
    x: scaleCoord(p.x),
    y: scaleCoord(p.y),
    kind: p.kind,
    groundLayer: p.groundLayer,
    scale: p.scale ?? 1.0,
  }));

  const staticAccents: StaticAccentSpec[] = raw.staticAccents.map((a) => ({
    x: scaleCoord(a.x),
    y: scaleCoord(a.y),
    frame: a.frame,
    groundLayer: a.groundLayer,
    alpha: a.alpha ?? 1.0,
  }));

  return {
    mapId,
    biomeId,
    worldWidth: REGION_W,
    worldHeight: REGION_H,
    waterTiles,
    rippleZones,
    reactiveTiles,
    swayTiles,
    keycapStones,
    animatedProps,
    staticAccents,
  };
}

/**
 * Returns the scaled 2400x1350 non-blocking living-tile layout for any
 * regional overworld, outpost town, or wilderness route. Falls back cleanly
 * to the biome's primary layout if a custom/modded mapId is requested.
 */
export function getLivingLayoutForMap(mapId: string, biomeId: BiomeId): LivingMapLayout {
  const cacheKey = `${mapId}::${biomeId}`;
  const cached = LAYOUT_CACHE.get(cacheKey);
  if (cached) return cached;

  const entry = RAW_DATA.maps[mapId] ?? RAW_DATA.maps[biomeId] ?? RAW_DATA.maps.HomeRowMeadows;
  const layout = expandRawEntry(mapId, biomeId, entry);
  LAYOUT_CACHE.set(cacheKey, layout);
  return layout;
}

export function getRegisteredLivingMapIds(): string[] {
  return Object.keys(RAW_DATA.maps);
}
