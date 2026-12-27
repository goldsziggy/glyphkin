/**
 * Glyphkin Overworld Encounter & Wild-Grass Zone Engine (Article 3: Model the domain)
 *
 * Centralizes all overworld random-encounter rules so players ONLY encounter hidden
 * wild Glyphkin inside verified wild tall-grass / crystal-moss / astral-spore patches —
 * NEVER on dirt roads, stone paths, wooden bridges, metal catwalks, safe towns, or
 * smooth mowed roadside lawns. Also enforces fair, modern Pokémon-style step pacing,
 * post-battle breathing room, and leashed non-ambushing roaming wilds.
 */

import wildZonesRaw from '../data/wildEncounterZones.json';
import { isWildernessRouteMap } from './worldRegions';

interface WildRouteZoneEntry {
  kind: 'grass' | 'spore';
  cells: Array<[number, number]>;
  roadCorridor: Array<[number, number]>;
}

interface WildZonesFile {
  version: number;
  cellPx: number;
  cols: number;
  rows: number;
  routes: Record<string, WildRouteZoneEntry>;
}

const ZONES_DATA = wildZonesRaw as unknown as WildZonesFile;
const CELL_PX = ZONES_DATA.cellPx || 48;
const GRID_COLS = ZONES_DATA.cols || 50;
const GRID_ROWS = ZONES_DATA.rows || 28;

// Pre-baked O(1) lookup bitsets per wilderness route (zero GC during 60fps overworld ticks)
const routeWildGridCache = new Map<string, Uint8Array>();
const routeRoadCorridorCache = new Map<string, ReadonlyArray<readonly [number, number]>>();

function getOrBuildWildGrid(mapId: string): Uint8Array | null {
  const existing = routeWildGridCache.get(mapId);
  if (existing) return existing;
  const entry = ZONES_DATA.routes[mapId];
  if (!entry) return null;

  const grid = new Uint8Array(GRID_COLS * GRID_ROWS);
  for (let i = 0; i < entry.cells.length; i++) {
    const [gx, gy] = entry.cells[i];
    if (gx >= 0 && gx < GRID_COLS && gy >= 0 && gy < GRID_ROWS) {
      grid[gy * GRID_COLS + gx] = 1;
    }
  }
  routeWildGridCache.set(mapId, grid);
  routeRoadCorridorCache.set(mapId, entry.roadCorridor ?? []);
  return grid;
}

/**
 * Modern, frustration-free wild-grass encounter pacing constants.
 * Prevents "Mt. Moon Zubat cave" spam while keeping deliberate tall-grass hunting brisk.
 */
export const ENCOUNTER_TUNING = {
  /** World pixels walked inside wild grass to accumulate 1 encounter step (~1.8 full 48px tiles) */
  stepDistancePx: 88,
  /** Minimum ms between consecutive wild-grass encounter checks (prevents sprint spam) */
  stepCooldownMs: 1050,
  /** Initial steps inside wild grass with 0% chance (briefly grazing a corner never ambushes) */
  graceSteps: 3,
  /** Gradual probability curve per step once past grace steps */
  baseChanceEarly: 0.08, // steps 4..7
  baseChanceMid: 0.13,   // steps 8..11
  baseChanceLate: 0.18,  // steps 12..15
  /** Bonus encounter chance per step while Sub-Route Glyph Incense is active */
  incenseBonusChance: 0.06,
  /** Soft pity threshold (guaranteed encounter if hunting continuously in tall grass) */
  pityStep: 16,
  /** Leaving wild grass onto a safe road/plaza for this duration resets step buildup */
  outsideGrassResetMs: 1800,
  /** Cooldown after a hidden grass encounter before another can roll */
  postEncounterCooldownMs: 7000,
  /** Spawn/movement grace window after returning from any battle */
  postBattleGraceMs: 4500,
  /** Spawn grace window when first entering a new map */
  entryGraceMs: 2000,
  /** Initial grass cooldown on entering a wilderness route */
  initialGrassCooldownMs: 1800,
} as const;

/**
 * Fair roaming wild Glyphkin behavior constants.
 * Roamers patrol their habitat pockets and only give brief chase when approached closely,
 * never ambushing players who stay on the main road.
 */
export const ROAMING_TUNING = {
  /** Proximity at which a roaming monster notices the player (down from 112px) */
  alertRadiusPx: 60,
  /** Direct contact radius to initiate battle (down from 38px) */
  touchRadiusPx: 26,
  /** Gentle aggro speed — comfortably slower than 235 px/s walk / 340 px/s sprint */
  dashSpeedPxPerSec: 40,
  /** Maximum extra distance beyond patrol radius a roamer will chase before leashing back */
  leashExtraPx: 28,
  /** Distance from main A* road centerline where players are safe from roaming aggro & road-blocks */
  roadSafeCorridorPx: 84,
  /** Cooldown before a defeated/caught roaming monster respawns */
  respawnCooldownMs: 45000,
} as const;

/**
 * Returns true ONLY if (worldX, worldY) lies inside a pixel-verified wild tall-grass,
 * cavern crystal-moss, astral spore, or planter encounter cell on a Wilderness Route.
 * Safe Cities, Outpost Towns, roads, bridges, and mowed roadside lawns always return false.
 */
export function isPointInWildEncounterZone(
  mapId: string,
  worldX: number,
  worldY: number
): boolean {
  if (!isWildernessRouteMap(mapId)) return false;
  const grid = getOrBuildWildGrid(mapId);
  if (!grid) return false;
  const gx = Math.floor(worldX / CELL_PX);
  const gy = Math.floor(worldY / CELL_PX);
  if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) return false;
  return grid[gy * GRID_COLS + gx] === 1;
}

/**
 * Returns the route's main road centerline waypoints (world space) for safe-corridor checks.
 */
export function getRoadCorridorPoints(mapId: string): ReadonlyArray<readonly [number, number]> {
  getOrBuildWildGrid(mapId);
  return routeRoadCorridorCache.get(mapId) ?? [];
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq <= 0.0001) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / abLenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

/**
 * Exact minimum Euclidean distance from (worldX, worldY) to the route's main road polyline.
 */
export function distanceToRoadCorridorPx(
  mapId: string,
  worldX: number,
  worldY: number
): number {
  const road = getRoadCorridorPoints(mapId);
  if (road.length === 0) return Infinity;
  if (road.length === 1) {
    return Math.hypot(worldX - road[0][0], worldY - road[0][1]);
  }
  let bestSq = Infinity;
  for (let i = 0; i < road.length - 1; i++) {
    const dSq = pointToSegmentDistSq(
      worldX,
      worldY,
      road[i][0],
      road[i][1],
      road[i + 1][0],
      road[i + 1][1]
    );
    if (dSq < bestSq) bestSq = dSq;
  }
  return Math.sqrt(bestSq);
}

/**
 * Returns true when (worldX, worldY) is on the main safe road/bridge corridor of a wilderness route
 * (and NOT inside a verified wild-grass cell).
 */
export function isPointOnSafeRoadCorridor(
  mapId: string,
  worldX: number,
  worldY: number,
  corridorHalfWidthPx: number = ROAMING_TUNING.roadSafeCorridorPx
): boolean {
  if (!isWildernessRouteMap(mapId)) return true;
  if (isPointInWildEncounterZone(mapId, worldX, worldY)) return false;
  return distanceToRoadCorridorPx(mapId, worldX, worldY) <= corridorHalfWidthPx;
}

/**
 * Determines whether a visible roaming wild Glyphkin is allowed to alert & chase the player.
 * Players walking down main roads or outside a roamer's territory leash are never ambushed.
 */
export function canRoamerAggroPlayer(
  mapId: string,
  homeX: number,
  homeY: number,
  wanderRadius: number,
  playerX: number,
  playerY: number
): boolean {
  if (!isWildernessRouteMap(mapId)) return false;
  // Never aggro a player who is walking along the safe main road / bridge
  if (isPointOnSafeRoadCorridor(mapId, playerX, playerY)) return false;
  // Only aggro if the player stepped near the roamer's territory leash
  const maxTerritory = wanderRadius + ROAMING_TUNING.leashExtraPx + ROAMING_TUNING.alertRadiusPx;
  const dx = playerX - homeX;
  const dy = playerY - homeY;
  return dx * dx + dy * dy <= maxTerritory * maxTerritory;
}

/**
 * Computes the probability (0..1) of triggering a hidden wild-grass encounter on step `stepCount`.
 */
export function computeTallGrassEncounterChance(
  stepCount: number,
  incenseActive = false
): number {
  if (stepCount <= ENCOUNTER_TUNING.graceSteps) return 0;
  if (stepCount >= ENCOUNTER_TUNING.pityStep) return 1.0;

  let base: number;
  if (stepCount <= 7) {
    base = ENCOUNTER_TUNING.baseChanceEarly;
  } else if (stepCount <= 11) {
    base = ENCOUNTER_TUNING.baseChanceMid;
  } else {
    base = ENCOUNTER_TUNING.baseChanceLate;
  }
  const bonus = incenseActive ? ENCOUNTER_TUNING.incenseBonusChance : 0;
  return Math.min(0.95, base + bonus);
}

export interface WildGrassStepTracker {
  steps: number;
  distanceInGrassPx: number;
  cooldownMs: number;
  outsideGrassMs: number;
}

export function createWildGrassStepTracker(
  initialCooldownMs: number = ENCOUNTER_TUNING.initialGrassCooldownMs
): WildGrassStepTracker {
  return {
    steps: 0,
    distanceInGrassPx: 0,
    cooldownMs: initialCooldownMs,
    outsideGrassMs: 0,
  };
}

export interface WildGrassTickInput {
  mapId: string;
  playerX: number;
  playerY: number;
  movedDistPx: number;
  deltaMs: number;
  spawnGraceMs: number;
  calmBellActive: boolean;
  incenseActive: boolean;
  rng?: () => number;
}

export interface WildGrassTickResult {
  inWildGrass: boolean;
  stepRolled: boolean;
  triggeredEncounter: boolean;
  chanceUsed: number;
}

/**
 * Advances the distance-stepped wild-grass encounter tracker for a single overworld tick.
 * Pure, deterministic when passed `rng`, and zero-allocation on the hot path.
 */
export function tickWildGrassEncounter(
  tracker: WildGrassStepTracker,
  input: WildGrassTickInput
): WildGrassTickResult {
  if (tracker.cooldownMs > 0) {
    tracker.cooldownMs = Math.max(0, tracker.cooldownMs - input.deltaMs);
  }

  const inWildGrass = isPointInWildEncounterZone(input.mapId, input.playerX, input.playerY);
  if (!inWildGrass) {
    tracker.outsideGrassMs += input.deltaMs;
    if (tracker.outsideGrassMs >= ENCOUNTER_TUNING.outsideGrassResetMs) {
      tracker.steps = 0;
      tracker.distanceInGrassPx = 0;
    }
    return { inWildGrass: false, stepRolled: false, triggeredEncounter: false, chanceUsed: 0 };
  }

  tracker.outsideGrassMs = 0;
  if (input.movedDistPx <= 0.25 || input.calmBellActive) {
    return { inWildGrass: true, stepRolled: false, triggeredEncounter: false, chanceUsed: 0 };
  }

  tracker.distanceInGrassPx += input.movedDistPx;
  if (
    input.spawnGraceMs > 0 ||
    tracker.cooldownMs > 0 ||
    tracker.distanceInGrassPx < ENCOUNTER_TUNING.stepDistancePx
  ) {
    return { inWildGrass: true, stepRolled: false, triggeredEncounter: false, chanceUsed: 0 };
  }

  tracker.distanceInGrassPx -= ENCOUNTER_TUNING.stepDistancePx;
  tracker.steps += 1;
  tracker.cooldownMs = ENCOUNTER_TUNING.stepCooldownMs;

  const chance = computeTallGrassEncounterChance(tracker.steps, input.incenseActive);
  if (chance <= 0) {
    return { inWildGrass: true, stepRolled: true, triggeredEncounter: false, chanceUsed: 0 };
  }

  const roll = (input.rng ?? Math.random)();
  if (roll < chance) {
    tracker.steps = 0;
    tracker.distanceInGrassPx = 0;
    tracker.cooldownMs = ENCOUNTER_TUNING.postEncounterCooldownMs;
    return { inWildGrass: true, stepRolled: true, triggeredEncounter: true, chanceUsed: chance };
  }

  return { inWildGrass: true, stepRolled: true, triggeredEncounter: false, chanceUsed: chance };
}

/**
 * Returns total verified wild-grass cells for a route (for QA/diagnostics & tests).
 */
export function getWildEncounterCellCount(mapId: string): number {
  return ZONES_DATA.routes[mapId]?.cells.length ?? 0;
}
