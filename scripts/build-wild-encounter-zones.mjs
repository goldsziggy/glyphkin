#!/usr/bin/env node
/**
 * Pixel-Verified Wild Encounter Zone Compiler (Article 9: Build the lever)
 *
 * Scans all 20 Wilderness Route WebP artworks at 1600x900 alongside each route's
 * MAP_WALKABILITY and A* road corridor, producing `src/data/wildEncounterZones.json`:
 * compact 48px world-space cells that are STRICTLY walkable true wild grass,
 * glowing cavern crystal-moss, astral island moss, or foundry planter beds —
 * NEVER dirt roads, stone paths, wooden bridges, metal catwalks, or mowed verges.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_PATH = path.join(ROOT, 'src', 'data', 'wildEncounterZones.json');

const CELL_PX = 48; // 50x28 grid over 2400x1350 world space

function classifyWildHabitatPatch(rgba, w, h, px, py, biomeId) {
  const cx = Math.max(0, Math.min(w - 1, Math.round(px)));
  const cy = Math.max(0, Math.min(h - 1, Math.round(py)));

  let lumaSum = 0;
  let lumaSqSum = 0;
  let n = 0;
  let greenPx = 0;
  let darkBladePx = 0;
  let dirtOrStoneOrWoodPx = 0;
  let cavernMossPx = 0;
  let abyssTurfPx = 0;
  let waterOrVoidPx = 0;

  // Sample an 18x18 pixel window (~27x27 world px) so roadside edge pixels never bleed in
  for (let dy = -9; dy <= 9; dy += 2) {
    const yy = Math.max(0, Math.min(h - 1, cy + dy));
    for (let dx = -9; dx <= 9; dx += 2) {
      const xx = Math.max(0, Math.min(w - 1, cx + dx));
      const i = (yy * w + xx) * 4;
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max > 0 ? (max - min) / max : 0;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lumaSum += lum;
      lumaSqSum += lum * lum;
      n++;

      const isDirt = r > 155 && g > 118 && b < 138 && r - b > 35 && r >= g * 0.94;
      const isGrayStone = Math.abs(r - g) < 22 && Math.abs(g - b) < 26 && r > 70 && r < 195;
      const isWoodBridge = r > 105 && g > 62 && b < 85 && r > g * 1.15 && g > b * 1.15;
      if (isDirt || isGrayStone || isWoodBridge) dirtOrStoneOrWoodPx++;

      const isWater = b >= 115 && b > r * 1.28 && b >= g * 1.02 && r < 135 && sat >= 0.25;
      const isSkySnow = r > 195 && g > 205 && b > 215;
      if (isWater || isSkySnow) waterOrVoidPx++;

      if (g >= 64 && g <= 205 && g - r >= 16 && g - b >= 18) {
        greenPx++;
        if (g < 126 && r < 92) darkBladePx++;
      }
      if (g >= 95 && b >= 78 && g > r * 1.28 && r < 118) {
        cavernMossPx++;
      }
      if (r >= 14 && r <= 60 && g >= 22 && g <= 82 && b >= 40 && b <= 112 && g >= r * 1.05) {
        abyssTurfPx++;
      }
    }
  }

  const mean = lumaSum / Math.max(1, n);
  const stdDev = Math.sqrt(Math.max(0, lumaSqSum / Math.max(1, n) - mean * mean));

  const roadFrac = dirtOrStoneOrWoodPx / Math.max(1, n);
  const waterFrac = waterOrVoidPx / Math.max(1, n);
  const greenFrac = greenPx / Math.max(1, n);
  const darkBladeFrac = darkBladePx / Math.max(1, n);
  const mossFrac = cavernMossPx / Math.max(1, n);
  const abyssFrac = abyssTurfPx / Math.max(1, n);

  // Strict zero-road tolerance: if >= 10% of the patch touches dirt road, cobblestone, or wooden bridge -> NOT wild grass
  if (roadFrac >= 0.10 || waterFrac >= 0.12) {
    return { eligible: false, kind: null };
  }

  if (biomeId === 'SunkenCaverns') {
    return mossFrac >= 0.48 ? { eligible: true, kind: 'spore' } : { eligible: false, kind: null };
  }
  if (biomeId === 'InkwellAbyss' || biomeId === 'PrismaticSpire') {
    return abyssFrac >= 0.55 ? { eligible: true, kind: 'spore' } : { eligible: false, kind: null };
  }
  if (biomeId === 'ClockworkFoundry') {
    return greenFrac >= 0.45 ? { eligible: true, kind: 'grass' } : { eligible: false, kind: null };
  }

  // Meadow / Canopy / Alpine / Archipelago tall grass:
  // Must have rich green foliage AND blade texture contrast (stdDev >= 13.5 or dense dark blades)
  // so smooth flat mowed lawn verges next to roads are excluded!
  if (greenFrac >= 0.72 && (stdDev >= 13.5 || darkBladeFrac >= 0.25)) {
    return { eligible: true, kind: 'grass' };
  }

  return { eligible: false, kind: null };
}

async function run() {
  const vite = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const wr = await vite.ssrLoadModule('/src/world/worldRegions.ts');
    const wk = await vite.ssrLoadModule('/src/world/walkability.ts');
    const pf = await vite.ssrLoadModule('/src/world/pathfinding.ts');

    const cols = Math.floor(wr.REGION_W / CELL_PX); // 50
    const rows = Math.floor(wr.REGION_H / CELL_PX); // 28
    const out = {
      version: 1,
      cellPx: CELL_PX,
      cols,
      rows,
      routes: {},
    };

    let grandTotalCells = 0;

    for (const mapId of wr.WORLD_ROUTE_ORDER) {
      const cfg = wr.getOverworldMapConfig(mapId);
      const relImg = cfg.mapImagePath.replace(/^\.\//, '');
      const absImg = path.join(PUBLIC_DIR, relImg);
      const { data: rgba, info } = await sharp(absImg)
        .resize(1600, 900, { kernel: 'nearest' })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const nav = pf.getNavGrid(mapId);
      const e0 = cfg.routeExits[0];
      const e1 = cfg.routeExits[1] ?? e0;
      const roadPath =
        e0 && e1 && e0 !== e1 ? nav.findPath(e0.x, e0.y, e1.x, e1.y) : [cfg.spawnPoint];

      const cells = [];
      let kind = 'grass';

      for (let gy = 1; gy < rows - 1; gy++) {
        for (let gx = 1; gx < cols - 1; gx++) {
          const wx = gx * CELL_PX + CELL_PX * 0.5;
          const wy = gy * CELL_PX + CELL_PX * 0.5;
          if (!wk.isMapPointWalkable(mapId, wx, wy, 8)) continue;

          // Keep a clean safety buffer around route exits so entering/exiting NEVER triggers an encounter
          const nearExit = cfg.routeExits.some((ex) => Math.hypot(wx - ex.x, wy - ex.y) < 115);
          if (nearExit) continue;

          // Keep a 44px buffer off the centerline of the main A* road path
          const minRoadDist = Math.min(...roadPath.map((p) => Math.hypot(wx - p.x, wy - p.y)));
          if (minRoadDist < 44) continue;

          const res = classifyWildHabitatPatch(
            rgba,
            info.width,
            info.height,
            wx / wk.EXTERIOR_WORLD_SCALE,
            wy / wk.EXTERIOR_WORLD_SCALE,
            cfg.biomeId
          );
          // Also verify 4 inner corners of the 48px cell are true wild grass (prevents roadside edge bleed!)
          if (res.eligible) {
            const offsets = [
              [-14, -14],
              [14, -14],
              [-14, 14],
              [14, 14],
            ];
            let cornerMatches = 0;
            for (const [ox, oy] of offsets) {
              const cRes = classifyWildHabitatPatch(
                rgba,
                info.width,
                info.height,
                (wx + ox) / wk.EXTERIOR_WORLD_SCALE,
                (wy + oy) / wk.EXTERIOR_WORLD_SCALE,
                cfg.biomeId
              );
              if (cRes.eligible) cornerMatches++;
            }
            if (cornerMatches >= 3) {
              cells.push([gx, gy]);
              if (res.kind) kind = res.kind;
            }
          }
        }
      }

      // Compute compact road corridor waypoints (sampled every ~90px) for roaming aggro safety checks
      const roadCorridor = [];
      let lastP = null;
      for (const p of roadPath) {
        if (!lastP || Math.hypot(p.x - lastP.x, p.y - lastP.y) >= 84) {
          roadCorridor.push([Math.round(p.x), Math.round(p.y)]);
          lastP = p;
        }
      }
      if (roadPath.length > 0) {
        const end = roadPath[roadPath.length - 1];
        roadCorridor.push([Math.round(end.x), Math.round(end.y)]);
      }

      out.routes[mapId] = {
        kind,
        cells,
        roadCorridor,
      };
      grandTotalCells += cells.length;
      console.log(
        `${mapId.padEnd(28)} -> ${String(cells.length).padStart(3)} verified wild-${kind} cells | ${roadCorridor.length} road pts`
      );
    }

    fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8');
    console.log(`\nWrote ${OUT_PATH} (${Object.keys(out.routes).length} routes, ${grandTotalCells} verified wild-grass cells).`);
  } finally {
    await vite.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
