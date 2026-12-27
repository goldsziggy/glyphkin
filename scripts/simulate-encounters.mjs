#!/usr/bin/env node
/**
 * Glyphkin Overworld Encounter Rate Simulator
 *
 * Uses the LIVE TypeScript world modules (via Vite SSR loader) + actual painted
 * WebP overworld images (via sharp) to run Monte Carlo walking simulations across
 * all 20 Wilderness Routes:
 *   - Scenario A: Road traversal from route entrance to exit (A* NavGrid path)
 *   - Scenario B: Off-road exploration walking for 60s across walkable pockets
 *
 * Reports exact encounter rates (per traversal, per minute, mean seconds & tiles
 * between encounters), hidden-grass vs. roaming-aggro breakdown, and what % of
 * encounters trigger OUTSIDE true wild tall-grass / moss / spore habitats.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

const HASH_CELL_PX = 48;
const REACTIVE_RADIUS_PX = 26;
const REACTIVE_RADIUS_SQ = REACTIVE_RADIUS_PX * REACTIVE_RADIUS_PX;
const DT = 1 / 30; // 30 Hz simulation step
const TRIALS_PER_ROUTE = 30;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Classifies a painted map pixel (plus its local 11x11 neighborhood texture contrast)
 * into whether it is visually TRUE wild tall-grass / cavern crystal-moss / astral spore
 * vs. road / bridge / stone / plain mowed grass verge.
 */
function classifyMapPixel(rgba, w, h, px, py, biomeId) {
  const cx = Math.max(0, Math.min(w - 1, Math.round(px)));
  const cy = Math.max(0, Math.min(h - 1, Math.round(py)));
  const off = (cy * w + cx) * 4;
  const r = rgba[off];
  const g = rgba[off + 1];
  const b = rgba[off + 2];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max > 0 ? (max - min) / max : 0;

  // Compute local green/luma variance across a 9x9 patch to distinguish
  // textured tall-grass blades from flat smooth mowed lawn!
  let lumaSum = 0;
  let lumaSqSum = 0;
  let n = 0;
  let darkBladePx = 0;
  let greenPx = 0;
  let dirtOrStonePx = 0;
  let cavernMossPx = 0;
  let abyssTurfPx = 0;
  for (let dy = -6; dy <= 6; dy += 2) {
    const yy = Math.max(0, Math.min(h - 1, cy + dy));
    for (let dx = -6; dx <= 6; dx += 2) {
      const xx = Math.max(0, Math.min(w - 1, cx + dx));
      const i = (yy * w + xx) * 4;
      const rr = rgba[i];
      const gg = rgba[i + 1];
      const bb = rgba[i + 2];
      const lum = 0.299 * rr + 0.587 * gg + 0.114 * bb;
      lumaSum += lum;
      lumaSqSum += lum * lum;
      n++;

      const isDirt = rr > 155 && gg > 118 && bb < 138 && rr - bb > 35 && rr >= gg * 0.94;
      const isGrayStone = Math.abs(rr - gg) < 22 && Math.abs(gg - bb) < 26 && rr > 70 && rr < 195;
      const isWoodBridge = rr > 105 && gg > 62 && bb < 85 && rr > gg * 1.15 && gg > bb * 1.15;
      if (isDirt || isGrayStone || isWoodBridge) dirtOrStonePx++;

      if (gg >= 64 && gg <= 205 && gg - rr >= 16 && gg - bb >= 18) {
        greenPx++;
        if (gg < 126 && rr < 92) darkBladePx++;
      }
      if (gg >= 95 && bb >= 78 && gg > rr * 1.28 && rr < 118) {
        cavernMossPx++;
      }
      if (rr >= 14 && rr <= 60 && gg >= 22 && gg <= 82 && bb >= 40 && bb <= 112 && gg >= rr * 1.05) {
        abyssTurfPx++;
      }
    }
  }
  const mean = lumaSum / Math.max(1, n);
  const stdDev = Math.sqrt(Math.max(0, lumaSqSum / Math.max(1, n) - mean * mean));

  const dirtFrac = dirtOrStonePx / Math.max(1, n);
  const greenFrac = greenPx / Math.max(1, n);
  const darkBladeFrac = darkBladePx / Math.max(1, n);
  const mossFrac = cavernMossPx / Math.max(1, n);
  const abyssFrac = abyssTurfPx / Math.max(1, n);

  if (dirtFrac >= 0.35) {
    return { surface: 'road_or_bridge', isTrueWildGrass: false, stdDev, greenFrac };
  }

  if (biomeId === 'SunkenCaverns') {
    const isWild = mossFrac >= 0.45;
    return { surface: isWild ? 'wild_cavern_moss' : 'cavern_floor', isTrueWildGrass: isWild, stdDev, greenFrac };
  }
  if (biomeId === 'InkwellAbyss' || biomeId === 'PrismaticSpire') {
    const isWild = abyssFrac >= 0.5 && dirtFrac < 0.2;
    return { surface: isWild ? 'wild_astral_turf' : 'stone_walkway', isTrueWildGrass: isWild, stdDev, greenFrac };
  }
  if (biomeId === 'ClockworkFoundry') {
    const isWild = greenFrac >= 0.4;
    return { surface: isWild ? 'wild_planter_moss' : 'metal_catwalk', isTrueWildGrass: isWild, stdDev, greenFrac };
  }

  // Meadow / Canopy / Alpine / Archipelago foliage:
  // True tall grass has strong green coverage AND blade texture contrast (stdDev >= 13 or dense dark blade tufts),
  // whereas flat mowed roadside verge is smooth & uniform (low stdDev, mostly bright light-green).
  const isTrueTallGrass = greenFrac >= 0.65 && (stdDev >= 13.5 || darkBladeFrac >= 0.25);
  if (isTrueTallGrass) {
    return { surface: 'wild_tall_grass', isTrueWildGrass: true, stdDev, greenFrac };
  }
  if (greenFrac >= 0.4) {
    return { surface: 'plain_meadow_lawn', isTrueWildGrass: false, stdDev, greenFrac };
  }
  // Sky/snow/sand/stone
  return {
    surface: sat < 0.2 ? 'snow_or_stone' : 'open_ground',
    isTrueWildGrass: false,
    stdDev,
    greenFrac,
  };
}

async function run() {
  const modeArg = process.argv.find((a) => a.startsWith('--mode='))?.split('=')[1] ?? 'auto';
  const vite = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const worldRegions = await vite.ssrLoadModule('/src/world/worldRegions.ts');
    const walkability = await vite.ssrLoadModule('/src/world/walkability.ts');
    const pathfinding = await vite.ssrLoadModule('/src/world/pathfinding.ts');
    const cc0Tiles = await vite.ssrLoadModule('/src/world/cc0OverworldTiles.ts');
    const mapMetrics = await vite.ssrLoadModule('/src/world/mapMetrics.ts');
    const registryMod = await vite.ssrLoadModule('/src/data/registry.ts');

    let encounterMod = null;
    try {
      encounterMod = await vite.ssrLoadModule('/src/world/encounterEngine.ts');
    } catch {
      encounterMod = null;
    }

    const useNewEngine = modeArg === 'new' || (modeArg === 'auto' && Boolean(encounterMod));
    const walkSpeed = mapMetrics.MOVEMENT_SPEEDS.walkPxPerSec; // 235 px/s
    const tilePx = mapMetrics.TILE_SIZE_PX; // 48 px

    const routeIds = [
      ...worldRegions.WORLD_ROUTE_ORDER,
    ];

    console.log(`\n====================================================================`);
    console.log(`GLYPHKIN OVERWORLD ENCOUNTER SIMULATION (${useNewEngine ? 'POST-FIX ENCOUNTER ENGINE' : 'BASELINE CURRENT CODE'})`);
    console.log(`Routes: ${routeIds.length} wilderness routes | Walk Speed: ${walkSpeed} px/s (${(walkSpeed / tilePx).toFixed(1)} tiles/s)`);
    console.log(`Trials/route: ${TRIALS_PER_ROUTE} road traversals + ${TRIALS_PER_ROUTE} off-road 60s walks`);
    console.log(`====================================================================\n`);

    const routeSummaries = [];

    for (const mapId of routeIds) {
      const cfg = worldRegions.getOverworldMapConfig(mapId);
      const layout = cc0Tiles.getLivingLayoutForMap(mapId, cfg.biomeId);
      const relImg = cfg.mapImagePath.replace(/^\.\//, '');
      const absImg = path.join(PUBLIC_DIR, relImg);

      const { data: fullRgba, info: fullInfo } = await sharp(absImg)
        .resize(1600, 900, { kernel: 'nearest' })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      // Build the EXACT 48px grid sample used by LivingWorldPlugin.bindInPlaceReactiveCrops()
      const colsGrid = Math.floor(layout.worldWidth / HASH_CELL_PX); // 50
      const rowsGrid = Math.floor(layout.worldHeight / HASH_CELL_PX); // 28
      const { data: gridRgba } = await sharp(absImg)
        .resize(colsGrid, rowsGrid)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      // Construct reactive tiles exactly as LivingWorldPlugin does
      const occupied = new Set();
      const reactiveTiles = [];

      // 1. Authored livingTiles.json reactiveTiles
      for (const t of layout.reactiveTiles) {
        const cx = Math.max(0, Math.min(colsGrid - 1, Math.floor(t.x / HASH_CELL_PX)));
        const cy = Math.max(0, Math.min(rowsGrid - 1, Math.floor(t.y / HASH_CELL_PX)));
        const key = cy * colsGrid + cx;
        if (!occupied.has(key)) {
          occupied.add(key);
          const cls = classifyMapPixel(
            fullRgba,
            fullInfo.width,
            fullInfo.height,
            t.x / walkability.EXTERIOR_WORLD_SCALE,
            t.y / walkability.EXTERIOR_WORLD_SCALE,
            cfg.biomeId
          );
          const encounterEligible = useNewEngine
            ? encounterMod.isPointInWildEncounterZone(mapId, t.x, t.y)
            : true;
          reactiveTiles.push({
            x: t.x,
            y: t.y,
            authored: true,
            encounterEligible,
            isTrueWildGrass: cls.isTrueWildGrass,
            surface: cls.surface,
          });
        }
      }

      // 2. Auto-scanned 48px green cells (the LivingWorldPlugin maxAutoTiles=260 scan!)
      const maxAutoTiles = 260;
      for (let gy = 1; gy < rowsGrid - 1 && reactiveTiles.length < maxAutoTiles; gy++) {
        for (let gx = 1; gx < colsGrid - 1 && reactiveTiles.length < maxAutoTiles; gx++) {
          const key = gy * colsGrid + gx;
          if (occupied.has(key)) continue;
          const wx = gx * HASH_CELL_PX + HASH_CELL_PX * 0.5;
          const wy = gy * HASH_CELL_PX + HASH_CELL_PX * 0.72;
          if (!walkability.isMapPointWalkable(mapId, wx, wy, 6)) continue;
          const off = key * 4;
          const r = gridRgba[off];
          const g = gridRgba[off + 1];
          const b = gridRgba[off + 2];
          const isGreenGrass = g >= 64 && g <= 190 && g - r >= 16 && g - b >= 18;
          if (isGreenGrass) {
            occupied.add(key);
            const cls = classifyMapPixel(
              fullRgba,
              fullInfo.width,
              fullInfo.height,
              wx / walkability.EXTERIOR_WORLD_SCALE,
              wy / walkability.EXTERIOR_WORLD_SCALE,
              cfg.biomeId
            );
            // In baseline: ALL auto-scanned green cells trigger encounters!
            // In new engine: auto-scanned cells only trigger if strictly inside wild encounter zones!
            const encounterEligible = useNewEngine
              ? encounterMod.isPointInWildEncounterZone(mapId, wx, wy)
              : true;
            reactiveTiles.push({
              x: wx,
              y: wy,
              authored: false,
              encounterEligible,
              isTrueWildGrass: cls.isTrueWildGrass,
              surface: cls.surface,
            });
          }
        }
      }

      // Count how many walkable tiles exist & how many encounter-eligible tiles exist
      let totalWalkableCells = 0;
      let trueWildCells = 0;
      let eligibleCells = 0;
      let eligibleOutsideWild = 0;
      for (const rt of reactiveTiles) {
        if (rt.encounterEligible) {
          eligibleCells++;
          if (!rt.isTrueWildGrass) eligibleOutsideWild++;
        }
      }
      for (let gy = 1; gy < rowsGrid - 1; gy++) {
        for (let gx = 1; gx < colsGrid - 1; gx++) {
          const wx = gx * HASH_CELL_PX + 24;
          const wy = gy * HASH_CELL_PX + 24;
          if (walkability.isMapPointWalkable(mapId, wx, wy, 6)) {
            totalWalkableCells++;
            const cls = classifyMapPixel(
              fullRgba,
              fullInfo.width,
              fullInfo.height,
              wx / walkability.EXTERIOR_WORLD_SCALE,
              wy / walkability.EXTERIOR_WORLD_SCALE,
              cfg.biomeId
            );
            if (cls.isTrueWildGrass) trueWildCells++;
          }
        }
      }

      // Build roaming specs & exclusion zones exactly as OverworldScene.rebuildRoamingSpawns()
      const spawns = worldRegions.pickRegionWildSpawns(
        mapId,
        registryMod.contentRegistry.getBiomeSpawns(cfg.biomeId)
      );
      const buf = mapMetrics.MAP_CLEARANCES.patrolExclusionBufferPx;
      const exZones = cfg.routeExits.map((ex) => ({ x: ex.x, y: ex.y, radius: buf }));
      const roadZones = useNewEngine
        ? [
            ...exZones,
            ...encounterMod.getRoadCorridorPoints(mapId).map(([rx, ry]) => ({
              x: rx,
              y: ry,
              radius: encounterMod.ROAMING_TUNING.roadSafeCorridorPx,
            })),
          ]
        : exZones;
      const baseRoamers = [];
      for (const spec of spawns) {
        if (useNewEngine) {
          const offRoad = pathfinding.sanitizePatrolAnchor(mapId, spec.homeX, spec.homeY, roadZones);
          const isOffRoad =
            pathfinding.isOutsideExclusionZones(offRoad.x, offRoad.y, roadZones) &&
            encounterMod.distanceToRoadCorridorPx(mapId, offRoad.x, offRoad.y) >=
              encounterMod.ROAMING_TUNING.roadSafeCorridorPx * 0.85;
          if (!isOffRoad) {
            const fallback = pathfinding.sanitizePatrolAnchor(mapId, spec.homeX, spec.homeY, exZones);
            const minRoadDist = encounterMod.distanceToRoadCorridorPx(mapId, fallback.x, fallback.y);
            if (minRoadDist < encounterMod.ROAMING_TUNING.roadSafeCorridorPx * 0.85) continue;
            baseRoamers.push({ spec, homeX: fallback.x, homeY: fallback.y });
          } else {
            baseRoamers.push({ spec, homeX: offRoad.x, homeY: offRoad.y });
          }
        } else {
          const home = pathfinding.sanitizePatrolAnchor(mapId, spec.homeX, spec.homeY, exZones);
          baseRoamers.push({ spec, homeX: home.x, homeY: home.y });
        }
      }

      // Helper to simulate walking along a polyline of waypoints
      const simulateWalk = (waypoints, rng, maxDurationSec = 120) => {
        const roamers = baseRoamers.map((r, i) => ({
          homeX: r.homeX,
          homeY: r.homeY,
          x: r.homeX,
          y: r.homeY,
          wanderDir: 1,
          wanderPhase: 0,
          phaseOffset: r.spec.phaseOffset,
          wanderRadius: r.spec.wanderRadius,
          alerted: false,
          defeatedUntil: -1,
          idx: i,
        }));

        let px = waypoints[0].x;
        let py = waypoints[0].y;
        let wpIdx = 1;
        let t = 0;

        // Encounter state
        let spawnGraceMs = useNewEngine ? encounterMod.ENCOUNTER_TUNING.entryGraceMs : 850;
        let tallGrassSteps = 0;
        let grassCooldownMs = useNewEngine ? encounterMod.ENCOUNTER_TUNING.initialGrassCooldownMs : 1400;
        let distAccumInGrassPx = 0;
        let timeOutsideGrassMs = 0;
        const tileCooldowns = new Float32Array(reactiveTiles.length);

        let hiddenEncounters = 0;
        let hiddenOutsideTrueGrass = 0;
        let hiddenOnRoad = 0;
        let roamingEncounters = 0;
        let roamingOnRoad = 0;
        let totalDistPx = 0;
        const encounterTimes = [];

        while (t < maxDurationSec && wpIdx < waypoints.length) {
          const dtMs = DT * 1000;
          if (spawnGraceMs > 0) spawnGraceMs = Math.max(0, spawnGraceMs - dtMs);
          if (grassCooldownMs > 0) grassCooldownMs = Math.max(0, grassCooldownMs - dtMs);
          for (let i = 0; i < tileCooldowns.length; i++) {
            if (tileCooldowns[i] > 0) tileCooldowns[i] = Math.max(0, tileCooldowns[i] - dtMs);
          }

          // Move player toward current waypoint
          const target = waypoints[wpIdx];
          const dx = target.x - px;
          const dy = target.y - py;
          const dist = Math.hypot(dx, dy);
          const step = walkSpeed * DT;
          let movedPx = 0;
          if (dist <= step) {
            px = target.x;
            py = target.y;
            movedPx = dist;
            wpIdx++;
          } else {
            px += (dx / dist) * step;
            py += (dy / dist) * step;
            movedPx = step;
          }
          totalDistPx += movedPx;
          t += DT;

          const curSurface = classifyMapPixel(
            fullRgba,
            fullInfo.width,
            fullInfo.height,
            px / walkability.EXTERIOR_WORLD_SCALE,
            py / walkability.EXTERIOR_WORLD_SCALE,
            cfg.biomeId
          );

          // Check reactive tile rustle (same radius 26px as LivingWorldPlugin)
          let playerRustledEncounterGrass = false;
          for (let i = 0; i < reactiveTiles.length; i++) {
            if (tileCooldowns[i] > 0) continue;
            const rt = reactiveTiles[i];
            const ddx = rt.x - px;
            const ddy = rt.y - py;
            if (ddx * ddx + ddy * ddy <= REACTIVE_RADIUS_SQ) {
              tileCooldowns[i] = 180;
              if (rt.encounterEligible) {
                playerRustledEncounterGrass = true;
              }
            }
          }

          // In new engine, check direct wild encounter zone membership too (so wild grass without an overlapping 48px point still tracks cleanly)
          const inWildZone = useNewEngine
            ? encounterMod.isPointInWildEncounterZone(mapId, px, py)
            : playerRustledEncounterGrass;

          // Update hidden tall-grass encounter roll
          if (useNewEngine) {
            if (inWildZone && movedPx > 0.5) {
              timeOutsideGrassMs = 0;
              distAccumInGrassPx += movedPx;
              if (
                spawnGraceMs <= 0 &&
                grassCooldownMs <= 0 &&
                distAccumInGrassPx >= encounterMod.ENCOUNTER_TUNING.stepDistancePx
              ) {
                distAccumInGrassPx -= encounterMod.ENCOUNTER_TUNING.stepDistancePx;
                tallGrassSteps += 1;
                grassCooldownMs = encounterMod.ENCOUNTER_TUNING.stepCooldownMs;
                const chance = encounterMod.computeTallGrassEncounterChance(tallGrassSteps, false);
                if (chance > 0 && rng() < chance) {
                  hiddenEncounters++;
                  encounterTimes.push(t);
                  if (!curSurface.isTrueWildGrass) hiddenOutsideTrueGrass++;
                  if (curSurface.surface === 'road_or_bridge') hiddenOnRoad++;
                  tallGrassSteps = 0;
                  distAccumInGrassPx = 0;
                  grassCooldownMs = encounterMod.ENCOUNTER_TUNING.postEncounterCooldownMs;
                  spawnGraceMs = encounterMod.ENCOUNTER_TUNING.postBattleGraceMs;
                }
              }
            } else {
              timeOutsideGrassMs += dtMs;
              if (timeOutsideGrassMs >= encounterMod.ENCOUNTER_TUNING.outsideGrassResetMs) {
                tallGrassSteps = 0;
                distAccumInGrassPx = 0;
              }
            }
          } else {
            // BASELINE OverworldScene.ts lines 5461-5491 exact logic
            if (playerRustledEncounterGrass && spawnGraceMs <= 0 && grassCooldownMs <= 0) {
              tallGrassSteps += 1;
              grassCooldownMs = 950;
              if (tallGrassSteps >= 2) {
                const chance = tallGrassSteps >= 8 ? 1.0 : 0.18;
                if (rng() < chance) {
                  hiddenEncounters++;
                  encounterTimes.push(t);
                  if (!curSurface.isTrueWildGrass) hiddenOutsideTrueGrass++;
                  if (curSurface.surface === 'road_or_bridge') hiddenOnRoad++;
                  tallGrassSteps = 0;
                  grassCooldownMs = 4500;
                  spawnGraceMs = 1300;
                }
              }
            }
          }

          // Update roaming wilds (baseline vs new engine tuning)
          const alertRadius = useNewEngine ? encounterMod.ROAMING_TUNING.alertRadiusPx : 112;
          const touchRadius = useNewEngine ? encounterMod.ROAMING_TUNING.touchRadiusPx : 38;
          const dashSpeed = useNewEngine ? encounterMod.ROAMING_TUNING.dashSpeedPxPerSec : 74;

          for (const ent of roamers) {
            if (ent.defeatedUntil > t) continue;
            const dToPlayer = Math.hypot(px - ent.x, py - ent.y);
            const playerInZoneForAggro = useNewEngine
              ? encounterMod.canRoamerAggroPlayer(mapId, ent.homeX, ent.homeY, ent.wanderRadius, px, py)
              : true;

            if (dToPlayer <= alertRadius && playerInZoneForAggro) {
              ent.alerted = true;
              if (dToPlayer > touchRadius * 0.7) {
                const dash = dashSpeed * DT;
                const candX = ent.x + ((px - ent.x) / dToPlayer) * dash;
                const candY = ent.y + ((py - ent.y) / dToPlayer) * dash;
                const withinLeash = useNewEngine
                  ? Math.hypot(candX - ent.homeX, candY - ent.homeY) <=
                    ent.wanderRadius + encounterMod.ROAMING_TUNING.leashExtraPx
                  : true;
                if (
                  withinLeash &&
                  walkability.isMapPointWalkable(mapId, candX, candY, 8) &&
                  pathfinding.isOutsideExclusionZones(candX, candY, useNewEngine ? roadZones : exZones)
                ) {
                  ent.x = candX;
                  ent.y = candY;
                }
              }
            } else {
              ent.alerted = false;
              ent.wanderPhase += DT * 0.55 * ent.wanderDir;
              const ang = ent.wanderPhase + ent.phaseOffset;
              const tx = ent.homeX + Math.cos(ang) * ent.wanderRadius;
              const ty = ent.homeY + Math.sin(ang * 2) * (ent.wanderRadius * 0.45);
              const nx = ent.x + (tx - ent.x) * Math.min(1, DT * 2.4);
              const ny = ent.y + (ty - ent.y) * Math.min(1, DT * 2.4);
              if (
                walkability.isMapPointWalkable(mapId, nx, ny, 8) &&
                pathfinding.isOutsideExclusionZones(nx, ny, useNewEngine ? roadZones : exZones) &&
                (!useNewEngine ||
                  encounterMod.distanceToRoadCorridorPx(mapId, nx, ny) >=
                    encounterMod.ROAMING_TUNING.roadSafeCorridorPx * 0.8)
              ) {
                ent.x = nx;
                ent.y = ny;
              } else {
                ent.wanderDir = -ent.wanderDir;
                ent.wanderPhase += 0.9 * ent.wanderDir;
              }
            }

            if (spawnGraceMs <= 0 && Math.hypot(px - ent.x, py - ent.y) <= touchRadius) {
              roamingEncounters++;
              encounterTimes.push(t);
              if (curSurface.surface === 'road_or_bridge') roamingOnRoad++;
              ent.defeatedUntil = t + 25;
              spawnGraceMs = useNewEngine ? encounterMod.ENCOUNTER_TUNING.postBattleGraceMs : 1300;
              grassCooldownMs = Math.max(
                grassCooldownMs,
                useNewEngine ? encounterMod.ENCOUNTER_TUNING.postEncounterCooldownMs : 1400
              );
              tallGrassSteps = 0;
              distAccumInGrassPx = 0;
            }
          }
        }

        return {
          durationSec: t,
          totalDistPx,
          hiddenEncounters,
          hiddenOutsideTrueGrass,
          hiddenOnRoad,
          roamingEncounters,
          roamingOnRoad,
          totalEncounters: hiddenEncounters + roamingEncounters,
          encounterTimes,
        };
      };

      // Scenario A: Road Traversal (Exit 0 -> Exit 1 via A* NavGrid)
      const nav = pathfinding.getNavGrid(mapId);
      const startExit = cfg.routeExits[0];
      const endExit = cfg.routeExits[1] ?? cfg.routeExits[0];
      const roadPath =
        startExit && endExit && startExit !== endExit
          ? nav.findPath(startExit.x, startExit.y, endExit.x, endExit.y)
          : [cfg.spawnPoint];

      let roadTotalEnc = 0;
      let roadHiddenEnc = 0;
      let roadHiddenOutside = 0;
      let roadRoamingEnc = 0;
      let roadOnRoadTotal = 0;
      let roadDurationSum = 0;

      for (let trial = 0; trial < TRIALS_PER_ROUTE; trial++) {
        const res = simulateWalk(roadPath, mulberry32(1000 + trial * 97 + mapId.length), 60);
        roadTotalEnc += res.totalEncounters;
        roadHiddenEnc += res.hiddenEncounters;
        roadHiddenOutside += res.hiddenOutsideTrueGrass;
        roadRoamingEnc += res.roamingEncounters;
        roadOnRoadTotal += res.hiddenOnRoad + res.roamingOnRoad;
        roadDurationSum += res.durationSec;
      }

      // Scenario B: Wild Grass / Off-Road Exploration (60s looping through wild grass / roam anchors)
      const grassPoints = reactiveTiles
        .filter((rt) => rt.isTrueWildGrass)
        .map((rt) => ({ x: rt.x, y: rt.y }));
      const exploreTargets =
        grassPoints.length >= 4
          ? grassPoints
          : baseRoamers.map((r) => ({ x: r.homeX, y: r.homeY }));

      let wildTotalEnc = 0;
      let wildHiddenEnc = 0;
      let wildHiddenOutside = 0;
      let wildRoamingEnc = 0;
      let wildDurationSum = 0;
      let wildDistSum = 0;

      for (let trial = 0; trial < TRIALS_PER_ROUTE; trial++) {
        const rng = mulberry32(9000 + trial * 131 + mapId.length * 17);
        const loopWaypoints = [exploreTargets[trial % exploreTargets.length] ?? cfg.spawnPoint];
        let cur = loopWaypoints[0];
        for (let hop = 0; hop < 14; hop++) {
          const next = exploreTargets[Math.floor(rng() * exploreTargets.length)] ?? cur;
          const seg = nav.findPath(cur.x, cur.y, next.x, next.y);
          if (seg.length > 1) {
            loopWaypoints.push(...seg.slice(1));
            cur = seg[seg.length - 1];
          }
        }
        const res = simulateWalk(loopWaypoints, rng, 60);
        wildTotalEnc += res.totalEncounters;
        wildHiddenEnc += res.hiddenEncounters;
        wildHiddenOutside += res.hiddenOutsideTrueGrass;
        wildRoamingEnc += res.roamingEncounters;
        wildDurationSum += res.durationSec;
        wildDistSum += res.totalDistPx;
      }

      routeSummaries.push({
        mapId,
        biomeId: cfg.biomeId,
        walkableCells: totalWalkableCells,
        trueWildCells,
        eligibleCells,
        eligibleOutsideWild,
        roadAvgSec: roadDurationSum / TRIALS_PER_ROUTE,
        roadAvgEnc: roadTotalEnc / TRIALS_PER_ROUTE,
        roadAvgHidden: roadHiddenEnc / TRIALS_PER_ROUTE,
        roadAvgRoaming: roadRoamingEnc / TRIALS_PER_ROUTE,
        roadHiddenOutsidePct: roadHiddenEnc > 0 ? (roadHiddenOutside / roadHiddenEnc) * 100 : 0,
        roadOnRoadEnc: roadOnRoadTotal / TRIALS_PER_ROUTE,
        wildEncPerMin: wildDurationSum > 0 ? (wildTotalEnc / wildDurationSum) * 60 : 0,
        wildHiddenPerMin: wildDurationSum > 0 ? (wildHiddenEnc / wildDurationSum) * 60 : 0,
        wildRoamingPerMin: wildDurationSum > 0 ? (wildRoamingEnc / wildDurationSum) * 60 : 0,
        wildSecBetweenEnc: wildTotalEnc > 0 ? wildDurationSum / wildTotalEnc : Infinity,
        wildTilesBetweenHidden: wildHiddenEnc > 0 ? (wildDistSum / tilePx) / wildHiddenEnc : Infinity,
        wildHiddenOutsidePct: wildHiddenEnc > 0 ? (wildHiddenOutside / wildHiddenEnc) * 100 : 0,
      });
    }

    // Print detailed table
    console.log(
      'Route'.padEnd(28) +
        'Elig/OutWild'.padStart(13) +
        'Road(s)'.padStart(9) +
        'RoadEnc'.padStart(9) +
        'RdHid/Rm'.padStart(11) +
        'Wild/min'.padStart(10) +
        'Sec/Enc'.padStart(9) +
        'HidOutGrass%'.padStart(14)
    );
    console.log('-'.repeat(103));
    for (const s of routeSummaries) {
      const secStr = Number.isFinite(s.wildSecBetweenEnc) ? s.wildSecBetweenEnc.toFixed(1) + 's' : '  none';
      console.log(
        s.mapId.padEnd(28) +
          `${s.eligibleCells}/${s.eligibleOutsideWild}`.padStart(13) +
          s.roadAvgSec.toFixed(1).padStart(9) +
          s.roadAvgEnc.toFixed(2).padStart(9) +
          `${s.roadAvgHidden.toFixed(1)}/${s.roadAvgRoaming.toFixed(1)}`.padStart(11) +
          s.wildEncPerMin.toFixed(2).padStart(10) +
          secStr.padStart(9) +
          `${s.wildHiddenOutsidePct.toFixed(0)}%`.padStart(14)
      );
    }

    // Aggregate metrics
    const avg = (fn) => routeSummaries.reduce((a, b) => a + fn(b), 0) / routeSummaries.length;
    const finiteSec = routeSummaries.filter((s) => Number.isFinite(s.wildSecBetweenEnc));
    const meanWildSec =
      finiteSec.length > 0
        ? finiteSec.reduce((a, b) => a + b.wildSecBetweenEnc, 0) / finiteSec.length
        : Infinity;
    const totalElig = routeSummaries.reduce((a, b) => a + b.eligibleCells, 0);
    const totalEligOutside = routeSummaries.reduce((a, b) => a + b.eligibleOutsideWild, 0);

    console.log('\n====================================================================');
    console.log('AGGREGATE SUMMARY ACROSS ALL 20 WILDERNESS ROUTES');
    console.log('====================================================================');
    console.log(
      `• Encounter-eligible 48px cells:           ${totalElig} total (${totalEligOutside} [${((totalEligOutside / Math.max(1, totalElig)) * 100).toFixed(1)}%] OUTSIDE true tall grass!)`
    );
    console.log(
      `• Road Traversal (Exit → Exit, avg ${avg((s) => s.roadAvgSec).toFixed(1)}s): ${avg((s) => s.roadAvgEnc).toFixed(2)} encounters/route (${avg((s) => s.roadAvgHidden).toFixed(2)} hidden grass + ${avg((s) => s.roadAvgRoaming).toFixed(2)} roaming)`
    );
    console.log(
      `• Road Ambush Rate (on actual road/bridge): ${avg((s) => s.roadOnRoadEnc).toFixed(2)} encounters/route`
    );
    console.log(
      `• Off-Road Wild Exploration (60s walk):    ${avg((s) => s.wildEncPerMin).toFixed(2)} encounters/min (${avg((s) => s.wildHiddenPerMin).toFixed(2)} hidden + ${avg((s) => s.wildRoamingPerMin).toFixed(2)} roaming)`
    );
    console.log(
      `• Mean Time Between Wild Encounters:       ${Number.isFinite(meanWildSec) ? meanWildSec.toFixed(1) + 's' : 'None'}`
    );
    console.log(
      `• Hidden Encounters Outside Wild Grass:    ${avg((s) => s.wildHiddenOutsidePct).toFixed(1)}% (wild walk) / ${avg((s) => s.roadHiddenOutsidePct).toFixed(1)}% (road walk)`
    );
    console.log('====================================================================\n');
  } finally {
    await vite.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
