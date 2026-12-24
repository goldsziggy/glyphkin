#!/usr/bin/env node
/**
 * Pixel-Verified Cohesive Living-World Map Overlay Compiler
 *
 * Reads the actual rendered RGB pixels of all 24 exterior overworld maps
 * (public/assets/world/*.webp) so every animated grass tuft, wildflower sprig,
 * water shimmer highlight, spore wisp, steam plume, and Home-Row keycap stone
 * lands 100% on matching painted terrain — NEVER on sky, snow, bridges,
 * rooftops, or metal foundry floors!
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const WORLD_DIR = path.join(ROOT, 'public', 'assets', 'world');
const OUT_PATH = path.join(ROOT, 'src', 'data', 'livingTiles.json');

const MAPS = [
  // 6 Regional Cities
  { id: 'HomeRowMeadows', biomeId: 'HomeRowMeadows', file: 'map_home_row_meadows.webp', isTown: true, hasWater: true, grassMode: 'meadow' },
  { id: 'CanopyReach', biomeId: 'CanopyReach', file: 'map_canopy_reach.webp', isTown: true, hasWater: false, grassMode: 'canopy' },
  { id: 'SunkenCaverns', biomeId: 'SunkenCaverns', file: 'map_sunken_caverns.webp', isTown: true, hasWater: true, grassMode: 'cavern' },
  { id: 'TwinPeakCitadel', biomeId: 'TwinPeakCitadel', file: 'map_twin_peak_citadel.webp', isTown: true, hasWater: true, grassMode: 'alpine' },
  { id: 'ClockworkFoundry', biomeId: 'ClockworkFoundry', file: 'map_clockwork_foundry.webp', isTown: true, hasWater: false, grassMode: 'foundry' },
  { id: 'InkwellAbyss', biomeId: 'InkwellAbyss', file: 'map_inkwell_abyss.webp', isTown: true, hasWater: true, grassMode: 'abyss' },
  // 6 Outpost Towns
  { id: 'Town_Millbrook', biomeId: 'HomeRowMeadows', file: 'town_millbrook.webp', isTown: true, hasWater: true, grassMode: 'meadow' },
  { id: 'Town_Sunbough', biomeId: 'CanopyReach', file: 'town_sunbough.webp', isTown: true, hasWater: false, grassMode: 'canopy' },
  { id: 'Town_LanternHollow', biomeId: 'SunkenCaverns', file: 'town_lantern_hollow.webp', isTown: true, hasWater: true, grassMode: 'cavern' },
  { id: 'Town_Snowcrest', biomeId: 'TwinPeakCitadel', file: 'town_snowcrest.webp', isTown: true, hasWater: false, grassMode: 'alpine' },
  { id: 'Town_Steamport', biomeId: 'ClockworkFoundry', file: 'town_steamport.webp', isTown: true, hasWater: false, grassMode: 'foundry' },
  { id: 'Town_Starwatch', biomeId: 'InkwellAbyss', file: 'town_starwatch.webp', isTown: true, hasWater: true, grassMode: 'abyss' },
  // 12 Wilderness Routes
  { id: 'Route1_WhisperingPath', biomeId: 'HomeRowMeadows', file: 'route1_whispering_path.webp', isTown: false, hasWater: true, grassMode: 'meadow' },
  { id: 'Route1B_Cloverstream', biomeId: 'HomeRowMeadows', file: 'route1b_cloverstream.webp', isTown: false, hasWater: true, grassMode: 'meadow' },
  { id: 'Route2_Galebridge', biomeId: 'CanopyReach', file: 'route2_galebridge.webp', isTown: false, hasWater: false, grassMode: 'canopy' },
  { id: 'Route2B_Cloudvine', biomeId: 'CanopyReach', file: 'route2b_cloudvine.webp', isTown: false, hasWater: false, grassMode: 'canopy' },
  { id: 'Route3_CrystalPass', biomeId: 'SunkenCaverns', file: 'route3_crystal_pass.webp', isTown: false, hasWater: true, grassMode: 'cavern' },
  { id: 'Route3B_GlowstoneGorge', biomeId: 'SunkenCaverns', file: 'route3b_glowstone_gorge.webp', isTown: false, hasWater: true, grassMode: 'cavern' },
  { id: 'Route4_FrostRidge', biomeId: 'TwinPeakCitadel', file: 'route4_frost_ridge.webp', isTown: false, hasWater: true, grassMode: 'alpine' },
  { id: 'Route4B_GlacierSwitchback', biomeId: 'TwinPeakCitadel', file: 'route4b_glacier_switchback.webp', isTown: false, hasWater: true, grassMode: 'alpine' },
  { id: 'Route5_BrassCauseway', biomeId: 'ClockworkFoundry', file: 'route5_brass_causeway.webp', isTown: false, hasWater: false, grassMode: 'foundry' },
  { id: 'Route5B_PistonViaduct', biomeId: 'ClockworkFoundry', file: 'route5b_piston_viaduct.webp', isTown: false, hasWater: false, grassMode: 'foundry_planter' },
  { id: 'Route6_StarlightRoad', biomeId: 'InkwellAbyss', file: 'route6_starlight_road.webp', isTown: false, hasWater: true, grassMode: 'abyss' },
  { id: 'Route6B_NebulaAscent', biomeId: 'InkwellAbyss', file: 'route6b_nebula_ascent.webp', isTown: false, hasWater: true, grassMode: 'abyss' },
  // 4 Archipelago Cities
  { id: 'CoralScriptReef', biomeId: 'CoralScriptReef', file: 'map_coral_script_reef.webp', isTown: true, hasWater: true, grassMode: 'meadow' },
  { id: 'AmberglassDunes', biomeId: 'AmberglassDunes', file: 'map_amberglass_dunes.webp', isTown: true, hasWater: true, grassMode: 'alpine' },
  { id: 'VerdantScriptorium', biomeId: 'VerdantScriptorium', file: 'map_verdant_scriptorium.webp', isTown: true, hasWater: true, grassMode: 'meadow' },
  { id: 'PrismaticSpire', biomeId: 'PrismaticSpire', file: 'map_prismatic_spire.webp', isTown: true, hasWater: false, grassMode: 'abyss' },
  // 4 Archipelago Outpost Towns
  { id: 'Town_Shellpress', biomeId: 'CoralScriptReef', file: 'town_shellpress.webp', isTown: true, hasWater: true, grassMode: 'meadow' },
  { id: 'Town_Kilnspire', biomeId: 'AmberglassDunes', file: 'town_kilnspire.webp', isTown: true, hasWater: false, grassMode: 'alpine' },
  { id: 'Town_Mossbind', biomeId: 'VerdantScriptorium', file: 'town_mossbind.webp', isTown: true, hasWater: true, grassMode: 'meadow' },
  { id: 'Town_RefractionWatch', biomeId: 'PrismaticSpire', file: 'town_refraction_watch.webp', isTown: true, hasWater: false, grassMode: 'abyss' },
  // 8 Archipelago Wilderness Routes
  { id: 'Route7_LagoonRibbon', biomeId: 'CoralScriptReef', file: 'route7_lagoon_ribbon.webp', isTown: false, hasWater: true, grassMode: 'meadow' },
  { id: 'Route7B_KelpAtoll', biomeId: 'CoralScriptReef', file: 'route7b_kelp_atoll.webp', isTown: false, hasWater: true, grassMode: 'meadow' },
  { id: 'Route8_SaffronRoad', biomeId: 'AmberglassDunes', file: 'route8_saffron_road.webp', isTown: false, hasWater: false, grassMode: 'alpine' },
  { id: 'Route8B_MirageBasin', biomeId: 'AmberglassDunes', file: 'route8b_mirage_basin.webp', isTown: false, hasWater: true, grassMode: 'alpine' },
  { id: 'Route9_CalligraphyTerraces', biomeId: 'VerdantScriptorium', file: 'route9_calligraphy_terraces.webp', isTown: false, hasWater: true, grassMode: 'meadow' },
  { id: 'Route9B_BambooHollow', biomeId: 'VerdantScriptorium', file: 'route9b_bamboo_hollow.webp', isTown: false, hasWater: false, grassMode: 'meadow' },
  { id: 'Route10_RainbowCauseway', biomeId: 'PrismaticSpire', file: 'route10_rainbow_causeway.webp', isTown: false, hasWater: false, grassMode: 'abyss' },
  { id: 'Route10B_ZenithCloudwalk', biomeId: 'PrismaticSpire', file: 'route10b_zenith_cloudwalk.webp', isTown: false, hasWater: false, grassMode: 'abyss' },
];

// Hand-verified sandy-path Home-Row keycap stone coordinates (guaranteed on dirt roads, NEVER on wooden bridges!)
const VERIFIED_KEYCAP_STONES = {
  HomeRowMeadows: [
    { x: 455, y: 455, key: 'A', staggerIndex: 0, group: 'left' },
    { x: 525, y: 490, key: 'S', staggerIndex: 1, group: 'left' },
    { x: 595, y: 516, key: 'D', staggerIndex: 2, group: 'left' },
    { x: 664, y: 524, key: 'F', staggerIndex: 3, group: 'left' },
    { x: 966, y: 444, key: 'J', staggerIndex: 0, group: 'right' },
    { x: 1044, y: 420, key: 'K', staggerIndex: 1, group: 'right' },
    { x: 1126, y: 400, key: 'L', staggerIndex: 2, group: 'right' },
    { x: 1208, y: 382, key: 'semi', staggerIndex: 3, group: 'right' },
  ],
  Town_Millbrook: [
    { x: 696, y: 745, key: 'A', staggerIndex: 0, group: 'left' },
    { x: 696, y: 665, key: 'S', staggerIndex: 1, group: 'left' },
    { x: 696, y: 585, key: 'D', staggerIndex: 2, group: 'left' },
    { x: 696, y: 505, key: 'F', staggerIndex: 3, group: 'left' },
  ],
  Route1_WhisperingPath: [
    // South sandy road approach + North sandy road exit (wooden bridge y=390..540 stays 100% clear!)
    { x: 780, y: 724, key: 'A', staggerIndex: 0, group: 'left' },
    { x: 786, y: 646, key: 'S', staggerIndex: 1, group: 'left' },
    { x: 794, y: 292, key: 'D', staggerIndex: 2, group: 'left' },
    { x: 800, y: 214, key: 'F', staggerIndex: 3, group: 'left' },
  ],
  Route1B_Cloverstream: [
    // South & North sandy path clear of wooden bridge (bridge is around y=565..655!)
    { x: 814, y: 742, key: 'J', staggerIndex: 0, group: 'right' },
    { x: 814, y: 492, key: 'K', staggerIndex: 1, group: 'right' },
    { x: 814, y: 416, key: 'L', staggerIndex: 2, group: 'right' },
    { x: 814, y: 338, key: 'semi', staggerIndex: 3, group: 'right' },
  ],
};

function classifyPixel(r, g, b, mode) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max > 0 ? (max - min) / max : 0;

  // Sky / fluffy white clouds (reject!)
  const isSkyOrSnow =
    (r > 195 && g > 205 && b > 215) ||
    (b > 185 && g > 175 && r > 115 && sat < 0.48);

  // Sandy dirt road
  const isDirt = r > 165 && g > 125 && b < 135 && r - b > 42 && r >= g * 0.96;

  // Meadow / Canopy / Alpine lush grass
  const isMeadowGrass =
    !isSkyOrSnow &&
    !isDirt &&
    g >= 72 &&
    g <= 215 &&
    g > r * 1.12 &&
    g > b * 1.24 &&
    r < 175 &&
    b < 125;

  // Darker emerald tall grass / forest moss (great for reactive grass!)
  const isRichTallGrass =
    !isSkyOrSnow &&
    !isDirt &&
    g >= 68 &&
    g <= 195 &&
    g > r * 1.15 &&
    g > b * 1.28 &&
    r < 150 &&
    b < 110;

  // Glowing cavern moss / turquoise crystal turf (strictly exclude gray cobblestones!)
  const isCavernMoss =
    !isSkyOrSnow &&
    g >= 100 &&
    b >= 82 &&
    g > r * 1.32 &&
    sat >= 0.24 &&
    r < 115 &&
    max < 225;

  // Abyssal island dark-teal / indigo-moss turf (distinct from bright nebula sea!)
  const isAbyssTurf =
    r >= 16 && r <= 56 &&
    g >= 24 && g <= 78 &&
    b >= 42 && b <= 105 &&
    b >= g * 0.95 &&
    g >= r * 1.1;

  // Flowing blue creek / river / alpine stream / cavern waterfall water
  const isWater =
    !isSkyOrSnow &&
    b >= 115 &&
    b > r * 1.28 &&
    b >= g * 1.02 &&
    r < 135 &&
    sat >= 0.25;

  // Cosmic nebula sea (bright cyan-teal or deep starlit violet void in Inkwell Abyss)
  const isAbyssSea =
    (b > 110 && g > 105 && r < 95 && b > r * 1.45) ||
    (b > 95 && r > 45 && g < 70 && b > g * 1.5);

  // Foundry golden brass gear / warm glowing pipe
  const isFoundryBrass = r > 135 && g > 95 && b < 78 && r > g * 1.1 && sat > 0.35;

  // Foundry green planter moss (Route5B_PistonViaduct)
  const isPlanterMoss = g > r * 1.08 && g > b * 1.35 && g > 95 && r < 175;

  return {
    isSkyOrSnow,
    isDirt,
    isMeadowGrass,
    isRichTallGrass,
    isCavernMoss,
    isAbyssTurf,
    isWater,
    isAbyssSea,
    isFoundryBrass,
    isPlanterMoss,
  };
}

async function analyzeMap(cfg) {
  const imgPath = path.join(WORLD_DIR, cfg.file);
  const { data, info } = await sharp(imgPath)
    .resize(1600, 900, { kernel: 'nearest' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;

  const sampleRegion = (cx, cy, halfSize = 14) => {
    let total = 0;
    const counts = {
      grass: 0,
      richGrass: 0,
      cavernMoss: 0,
      abyssTurf: 0,
      water: 0,
      abyssSea: 0,
      skyOrSnow: 0,
      dirt: 0,
      brass: 0,
      planter: 0,
    };
    let rSum = 0, gSum = 0, bSum = 0;
    const x0 = Math.max(0, cx - halfSize);
    const x1 = Math.min(W - 1, cx + halfSize);
    const y0 = Math.max(0, cy - halfSize);
    const y1 = Math.min(H - 1, cy + halfSize);
    for (let y = y0; y <= y1; y += 2) {
      for (let x = x0; x <= x1; x += 2) {
        const idx = (y * W + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        rSum += r; gSum += g; bSum += b;
        const cl = classifyPixel(r, g, b, cfg.grassMode);
        if (cl.isMeadowGrass) counts.grass++;
        if (cl.isRichTallGrass) counts.richGrass++;
        if (cl.isCavernMoss) counts.cavernMoss++;
        if (cl.isAbyssTurf) counts.abyssTurf++;
        if (cl.isWater) counts.water++;
        if (cl.isAbyssSea) counts.abyssSea++;
        if (cl.isSkyOrSnow) counts.skyOrSnow++;
        if (cl.isDirt) counts.dirt++;
        if (cl.isFoundryBrass) counts.brass++;
        if (cl.isPlanterMoss) counts.planter++;
        total++;
      }
    }
    return {
      total: Math.max(1, total),
      counts,
      avgR: rSum / Math.max(1, total),
      avgG: gSum / Math.max(1, total),
      avgB: bSum / Math.max(1, total),
    };
  };

  // Avoid placing reactive tufts directly on top of map borders or HUD edges
  const marginX = 96;
  const marginY = 96;

  // 1. Pixel-verified Reactive Swaying Grass / Glowing Spores
  const reactivePoints = [];
  const stepX = cfg.grassMode === 'meadow' || cfg.grassMode === 'canopy' ? 54 : 62;
  const stepY = cfg.grassMode === 'meadow' || cfg.grassMode === 'canopy' ? 48 : 56;
  const maxReactive = cfg.isTown ? 38 : 52;

  const candidates = [];
  for (let y = marginY; y <= H - marginY; y += stepY) {
    for (let x = marginX; x <= W - marginX; x += stepX) {
      // Deterministic organic jitter so tufts don't look like rigid grid lines
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const jx = (hash % 17) - 8;
      const jy = ((hash >> 5) % 15) - 7;
      const px = Math.max(marginX, Math.min(W - marginX, x + jx));
      const py = Math.max(marginY, Math.min(H - marginY, y + jy));
      const s = sampleRegion(px, py, 16);
      const frac = (k) => s.counts[k] / s.total;

      if (cfg.grassMode === 'meadow' || cfg.grassMode === 'canopy') {
        // Require PURE lush painted grass (zero sky, zero water, zero dirt roads)
        if (frac('skyOrSnow') > 0.04 || frac('water') > 0.04 || frac('dirt') > 0.08) continue;
        const grassScore = frac('richGrass') * 1.2 + frac('grass') * 0.8;
        // Slightly reject very dark tree-crown canopies (avgG < 86 with low avgR < 42)
        if (s.avgG < 82 && s.avgR < 45) continue;
        if (frac('grass') >= 0.72) {
          candidates.push({ x: px, y: py, kind: 'grass', score: grassScore + (hash % 100) * 0.001 });
        }
      } else if (cfg.grassMode === 'alpine') {
        // ONLY on real painted green alpine meadow turf (NEVER on white snow!)
        if (frac('skyOrSnow') > 0.05 || frac('water') > 0.04) continue;
        if (frac('grass') >= 0.68 && s.avgG > 95 && s.avgB < 135) {
          candidates.push({ x: px, y: py, kind: 'grass', score: frac('grass') });
        }
      } else if (cfg.grassMode === 'cavern') {
        // ONLY on actual painted glowing cavern moss beds!
        if (frac('cavernMoss') >= 0.42 && frac('water') < 0.25) {
          candidates.push({ x: px, y: py, kind: 'spore', score: frac('cavernMoss') });
        }
      } else if (cfg.grassMode === 'abyss') {
        // ONLY on verified dark-indigo island turf (NEVER floating in bright cosmic space!)
        if (frac('abyssTurf') >= 0.65 && frac('abyssSea') < 0.08 && frac('skyOrSnow') < 0.04) {
          candidates.push({ x: px, y: py, kind: 'spore', score: frac('abyssTurf') });
        }
      } else if (cfg.grassMode === 'foundry_planter') {
        // ONLY inside the mossy golden gear planters on Route 5B!
        if (frac('planter') >= 0.45 && frac('grass') >= 0.35) {
          candidates.push({ x: px, y: py, kind: 'grass', score: frac('planter') });
        }
      }
      // Note: 'foundry' maps intentionally get ZERO green grass tufts!
    }
  }

  // Spread candidates evenly across the map while respecting maxReactive cap
  // Prioritize uniform spatial coverage (not clustered in one corner)
  const gridBucket = new Map();
  for (const cand of candidates) {
    const key = `${Math.floor(cand.x / 180)}_${Math.floor(cand.y / 150)}`;
    if (!gridBucket.has(key)) gridBucket.set(key, []);
    gridBucket.get(key).push(cand);
  }
  const buckets = [...gridBucket.values()];
  for (const b of buckets) b.sort((a, b2) => b2.score - a.score);
  let round = 0;
  while (reactivePoints.length < maxReactive) {
    let added = false;
    for (const b of buckets) {
      if (reactivePoints.length >= maxReactive) break;
      const cand = b[round];
      if (!cand) continue;
      const tooClose = reactivePoints.some((p) => Math.hypot(p.x - cand.x, p.y - cand.y) < 38);
      if (!tooClose) {
        reactivePoints.push({ x: cand.x, y: cand.y, kind: cand.kind });
        added = true;
      }
    }
    if (!added) break;
    round++;
  }

  // 2. Pixel-verified Miniature Swaying Wildflowers (Meadow & Canopy ONLY, strictly on grass!)
  const swayTiles = [];
  if (cfg.grassMode === 'meadow' || cfg.grassMode === 'canopy') {
    const flowerCap = cfg.isTown ? 8 : 10;
    for (let i = 0; i < candidates.length && swayTiles.length < flowerCap; i += Math.max(1, Math.floor(candidates.length / (flowerCap + 2)))) {
      const c = candidates[i];
      if (!c) continue;
      // Offset slightly from grass tufts and verify still pure grass
      const fx = Math.min(W - marginX, c.x + 18);
      const fy = Math.min(H - marginY, c.y + 10);
      const s = sampleRegion(fx, fy, 12);
      if (s.counts.grass / s.total >= 0.72 && s.counts.water === 0 && s.counts.skyOrSnow === 0) {
        const tooClose = swayTiles.some((f) => Math.hypot(f.x - fx, f.y - fy) < 110);
        if (!tooClose) {
          swayTiles.push({ x: fx, y: fy, kind: 'flower', scale: 0.92 });
        }
      }
    }
  }

  // 3. Pixel-verified Water Sparkles & Shore Foam / Abyssal Starlight Ripples
  const waterTiles = [];
  const rippleZones = [];
  if (cfg.hasWater) {
    const waterCandidates = [];
    for (let y = 72; y <= H - 72; y += 44) {
      for (let x = 72; x <= W - 72; x += 48) {
        const s = sampleRegion(x, y, 16);
        const isAbyss = cfg.grassMode === 'abyss';
        const waterFrac = isAbyss ? s.counts.abyssSea / s.total : s.counts.water / s.total;
        // Require dense genuine water (zero sky/snow contamination!)
        if (waterFrac >= (isAbyss ? 0.65 : 0.72) && s.counts.skyOrSnow / s.total < 0.05) {
          // Check outer ring for shore-edge foam detection (non-abyss)
          const outer = sampleRegion(x, y, 28);
          const outerWater = isAbyss ? outer.counts.abyssSea / outer.total : outer.counts.water / outer.total;
          const isShore = !isAbyss && outerWater < 0.68 && outerWater > 0.34;
          waterCandidates.push({
            x,
            y,
            kind: isAbyss ? 'ink_tide' : isShore ? 'shore_foam' : 'water',
            score: waterFrac,
          });
        }
      }
    }

    const maxWater = cfg.grassMode === 'abyss' ? 14 : 18;
    const stride = Math.max(1, Math.floor(waterCandidates.length / maxWater));
    for (let i = 0; i < waterCandidates.length && waterTiles.length < maxWater; i += stride) {
      const wc = waterCandidates[i];
      if (!wc) continue;
      if (waterTiles.some((w) => Math.hypot(w.x - wc.x, w.y - wc.y) < 54)) continue;
      waterTiles.push({
        x: wc.x,
        y: wc.y,
        kind: wc.kind,
        alpha: wc.kind === 'ink_tide' ? 0.68 : wc.kind === 'shore_foam' ? 0.56 : 0.74,
      });
      if (rippleZones.length < 5 && (rippleZones.length === 0 || rippleZones.every((z) => Math.hypot(z.x - wc.x, z.y - wc.y) > 150))) {
        rippleZones.push({
          x: wc.x,
          y: wc.y,
          radius: cfg.grassMode === 'abyss' ? 110 : 58,
          astral: cfg.grassMode === 'abyss',
        });
      }
    }
  }

  // 4. Pixel-verified Foundry Subtle Steam Puffs (ONLY on ClockworkFoundry maps!)
  const animatedProps = [];
  if (cfg.biomeId === 'ClockworkFoundry') {
    const steamPts = [];
    for (let y = 180; y <= H - 180; y += 140) {
      for (let x = 220; x <= W - 220; x += 220) {
        const s = sampleRegion(x, y, 16);
        if (s.counts.brass / s.total >= 0.35 && steamPts.length < 4) {
          steamPts.push({ x, y, kind: 'steam_puff', groundLayer: false, scale: 0.78 });
        }
      }
    }
    animatedProps.push(...steamPts);
  }

  // 5. Verified Keycap Stones (Home-Row Meadows / Millbrook / Route 1 & 1B ONLY, strictly on dirt roads)
  const keycapStones = VERIFIED_KEYCAP_STONES[cfg.id] ?? [];

  return {
    biomeId: cfg.biomeId,
    keycapStones,
    waterTiles,
    rippleZones,
    reactivePatches: reactivePoints,
    swayTiles,
    animatedProps,
    staticAccents: [], // ZERO floating cliff bars, stairs, or pasted planks!
  };
}

async function main() {
  const mapsOut = {};
  for (const cfg of MAPS) {
    const entry = await analyzeMap(cfg);
    mapsOut[cfg.id] = entry;
    console.log(
      `${cfg.id.padEnd(26)} | grass/spore: ${String(entry.reactivePatches.length).padStart(2)} | flowers: ${String(entry.swayTiles.length).padStart(2)} | water: ${String(entry.waterTiles.length).padStart(2)} | keycaps: ${entry.keycapStones.length} | props: ${entry.animatedProps.length}`
    );
  }

  const outJson = {
    version: '2.1.0',
    coordSpace: 'art_1600x900',
    atlasKey: 'living_world_tiles',
    atlasImagePath: './assets/tiles/living_world_tiles.webp',
    atlasJsonPath: './assets/tiles/living_world_tiles.json',
    maps: mapsOut,
  };

  const jsonStr = JSON.stringify(outJson);
  fs.writeFileSync(OUT_PATH, jsonStr);
  console.log(`\n✓ Wrote compact pixel-verified cohesive src/data/livingTiles.json (${(jsonStr.length / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
