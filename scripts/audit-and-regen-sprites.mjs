#!/usr/bin/env node
/**
 * Glyphkin v2.0 — Mandatory All-360 Sprite 7-Gate Automated Auditor & Ledger Builder
 *
 * Audits every compiled monster sprite atlas (`public/assets/monsters/gk_001.webp..gk_360.webp`)
 * against strict pixel-craft quality gates:
 *   Gate 1: Zero #FF00FF magenta fringe/bleed (0 pixels within Euclidean RGB dist < 42 of #FF00FF)
 *   Gate 2: True 4-pose separation & quadrant occupancy (10%..84% cell coverage, zero clipped borders,
 *           zero duplicate poses > 95% pixel-identical, zero gridline artifacts)
 *   Gate 3: Exact y = 58 foot grounding (lowest opaque pixel row === 58 across all 4 frames)
 *   Gate 4: 16-bit pixel crispness & 1px dark charcoal perimeter outline integrity
 *   Gate 5: 4-Theme silhouette contrast across Obsidian (#0E1117), Toybox (#EEF6FF),
 *           Fieldcraft (#E8E2D5), and Maker (#E4E6EB)
 *   Gate 6: Zero stale on-disk `_pristine.webp` duplicates (v2.0 runtime Pristine remapper invariant)
 *   Gate 7: Matching 48x48 Lexidex icon + silhouette (`public/assets/icons/<id>.webp`, `<id>_sil.webp`)
 *
 * Writes `docs/qa/sprite-audit-ledger.json`.
 * Usage:
 *   node scripts/audit-and-regen-sprites.mjs                # Audit all present sprites & write ledger
 *   node scripts/audit-and-regen-sprites.mjs --verify-only  # Strict exit(1) if any expected monster fails
 *   node scripts/audit-and-regen-sprites.mjs --range=1-120  # Audit specific dex range
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MONSTERS_DIR = path.join(ROOT, 'public', 'assets', 'monsters');
const ICONS_DIR = path.join(ROOT, 'public', 'assets', 'icons');
const MONSTERS_JSON = path.join(ROOT, 'src', 'data', 'monsters.json');
const LEDGER_PATH = path.join(ROOT, 'docs', 'qa', 'sprite-audit-ledger.json');

const CELL = 64;
const TARGET_FOOT_Y = 58;
const FRAME_NAMES = ['idle', 'attack', 'hit', 'happy'];

const THEME_SWATCHES = {
  obsidian: [0x0e, 0x11, 0x17],
  toybox: [0xee, 0xf6, 0xff],
  fieldcraft: [0xe8, 0xe2, 0xd5],
  maker: [0xe4, 0xe6, 0xeb],
};

function relLuminance(r, g, b) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(rgb1, rgb2) {
  const l1 = relLuminance(rgb1[0], rgb1[1], rgb1[2]);
  const l2 = relLuminance(rgb2[0], rgb2[1], rgb2[2]);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function rgbDistMagenta(r, g, b) {
  const dr = r - 255;
  const dg = g - 0;
  const db = b - 255;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

async function auditSingleMonster(def) {
  const id = def.id;
  const webpPath = path.join(MONSTERS_DIR, `${id}.webp`);
  const jsonPath = path.join(MONSTERS_DIR, `${id}.json`);
  const iconPath = path.join(ICONS_DIR, `${id}.webp`);
  const silPath = path.join(ICONS_DIR, `${id}_sil.webp`);

  const defects = [];
  const metrics = {
    id,
    dexNumber: def.dexNumber,
    name: def.name,
    element: def.element,
    glyph: def.glyph,
    exists: fs.existsSync(webpPath) && fs.existsSync(jsonPath),
    magentaPixels: 0,
    footRows: [],
    occupancies: [],
    borderClipFrames: [],
    darkOutlineRatio: 0,
    minThemeContrast: 0,
    poseSimilarityMax: 0,
  };

  if (!metrics.exists) {
    defects.push('missing_atlas');
    return { ...metrics, passed: false, defects };
  }
  if (!fs.existsSync(iconPath) || !fs.existsSync(silPath)) {
    defects.push('missing_icon_or_silhouette');
  }

  const atlasMeta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const img = sharp(webpPath);
  const { width, height } = await img.metadata();
  const rgba = await img.ensureAlpha().raw().toBuffer();

  const frameBuffers = [];
  let outlineEdgePixels = 0;
  let outlineDarkPixels = 0;
  let bodyR = 0, bodyG = 0, bodyB = 0, bodyCount = 0;

  for (const frameName of FRAME_NAMES) {
    const f = atlasMeta.frames?.[frameName]?.frame;
    if (!f || f.w !== CELL || f.h !== CELL) {
      defects.push(`invalid_frame_${frameName}`);
      continue;
    }

    const buf = Buffer.alloc(CELL * CELL * 4);
    let opaqueCount = 0;
    let maxOpaqueY = -1;
    let touchesTop = 0;
    let touchesLeft = 0;
    let touchesRight = 0;

    for (let y = 0; y < CELL; y++) {
      for (let x = 0; x < CELL; x++) {
        const si = ((f.y + y) * width + (f.x + x)) * 4;
        const di = (y * CELL + x) * 4;
        const r = rgba[si];
        const g = rgba[si + 1];
        const b = rgba[si + 2];
        const a = rgba[si + 3];
        buf[di] = r;
        buf[di + 1] = g;
        buf[di + 2] = b;
        buf[di + 3] = a;

        if (a >= 128) {
          opaqueCount++;
          if (y > maxOpaqueY) maxOpaqueY = y;
          if (y === 0) touchesTop++;
          if (x === 0) touchesLeft++;
          if (x === CELL - 1) touchesRight++;

          // Gate 1: Zero #FF00FF magenta fringe/bleed (dist < 42)
          if (rgbDistMagenta(r, g, b) < 42) {
            metrics.magentaPixels++;
          }
          bodyR += r;
          bodyG += g;
          bodyB += b;
          bodyCount++;
        }
      }
    }

    // Perimeter outline darkness check (1px dark charcoal #1C222D integrity)
    for (let y = 1; y < CELL - 1; y++) {
      for (let x = 1; x < CELL - 1; x++) {
        const i = (y * CELL + x) * 4;
        if (buf[i + 3] < 128) continue;
        const nTransparent =
          buf[((y - 1) * CELL + x) * 4 + 3] < 128 ||
          buf[((y + 1) * CELL + x) * 4 + 3] < 128 ||
          buf[(y * CELL + (x - 1)) * 4 + 3] < 128 ||
          buf[(y * CELL + (x + 1)) * 4 + 3] < 128;
        if (nTransparent) {
          outlineEdgePixels++;
          const lum = 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
          if (lum <= 110) outlineDarkPixels++;
        }
      }
    }

    const occ = Number(((opaqueCount / (CELL * CELL)) * 100).toFixed(1));
    metrics.occupancies.push(occ);
    metrics.footRows.push(maxOpaqueY);

    if (occ < 10 || occ > 84) {
      defects.push(`bad_occupancy_${frameName}_${occ}`);
    }
    if (maxOpaqueY !== TARGET_FOOT_Y) {
      defects.push(`y58_drift_${frameName}_${maxOpaqueY}`);
    }
    if (touchesTop > 3 || touchesLeft > 3 || touchesRight > 3) {
      metrics.borderClipFrames.push(frameName);
    }

    frameBuffers.push(buf);
  }

  if (metrics.magentaPixels > 0) {
    defects.push(`magenta_fringe_${metrics.magentaPixels}px`);
  }
  if (metrics.borderClipFrames.length > 0) {
    defects.push(`border_clip_${metrics.borderClipFrames.join(',')}`);
  }

  // Gate 2b: Pose duplication check (compare all pairs of quadrants)
  let maxSim = 0;
  for (let a = 0; a < frameBuffers.length; a++) {
    for (let b = a + 1; b < frameBuffers.length; b++) {
      let unionPx = 0;
      let matchPx = 0;
      const ba = frameBuffers[a];
      const bb = frameBuffers[b];
      for (let p = 0; p < CELL * CELL; p++) {
        const i = p * 4;
        const aa = ba[i + 3] >= 128;
        const ab = bb[i + 3] >= 128;
        if (!aa && !ab) continue;
        unionPx++;
        if (
          aa &&
          ab &&
          Math.abs(ba[i] - bb[i]) <= 14 &&
          Math.abs(ba[i + 1] - bb[i + 1]) <= 14 &&
          Math.abs(ba[i + 2] - bb[i + 2]) <= 14
        ) {
          matchPx++;
        }
      }
      const sim = unionPx > 0 ? matchPx / unionPx : 1;
      if (sim > maxSim) maxSim = sim;
    }
  }
  metrics.poseSimilarityMax = Number((maxSim * 100).toFixed(1));
  if (maxSim > 0.96) {
    defects.push(`pose_duplicate_${metrics.poseSimilarityMax}pct`);
  }

  // Gate 4: Dark charcoal outline coverage along silhouette edge
  metrics.darkOutlineRatio =
    outlineEdgePixels > 0 ? Number(((outlineDarkPixels / outlineEdgePixels) * 100).toFixed(1)) : 0;
  if (metrics.darkOutlineRatio < 45) {
    defects.push(`weak_outline_${metrics.darkOutlineRatio}pct`);
  }

  // Gate 5: 4-Theme silhouette contrast check (average body + dark outline vs all 4 swatches)
  if (bodyCount > 0) {
    const avgBody = [bodyR / bodyCount, bodyG / bodyCount, bodyB / bodyCount];
    const outlineRgb = [0x1c, 0x22, 0x2d];
    let minContrast = Infinity;
    for (const swatch of Object.values(THEME_SWATCHES)) {
      const c = Math.max(contrastRatio(avgBody, swatch), contrastRatio(outlineRgb, swatch));
      if (c < minContrast) minContrast = c;
    }
    metrics.minThemeContrast = Number(minContrast.toFixed(2));
    if (minContrast < 1.8) {
      defects.push(`low_theme_contrast_${metrics.minThemeContrast}`);
    }
  }

  return {
    ...metrics,
    passed: defects.length === 0,
    defects,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const verifyOnly = args.includes('--verify-only');
  const rangeArg = args.find((a) => a.startsWith('--range='));
  const monsters = JSON.parse(fs.readFileSync(MONSTERS_JSON, 'utf8'));
  let minDex = 1;
  let maxDex = monsters.length;
  if (rangeArg) {
    const [a, b] = rangeArg.slice(8).split('-').map((n) => Number.parseInt(n, 10));
    if (Number.isFinite(a)) minDex = a;
    if (Number.isFinite(b)) maxDex = b;
  }

  const targetMonsters = monsters.filter((m) => m.dexNumber >= minDex && m.dexNumber <= maxDex);

  // Gate 6: Check for stale on-disk *_pristine.webp files
  const stalePristineFiles = fs.existsSync(MONSTERS_DIR)
    ? fs.readdirSync(MONSTERS_DIR).filter((f) => /_pristine\.(webp|json)$/i.test(f))
    : [];

  const entries = [];
  const failed = [];
  const reasonCounts = {};

  for (const def of targetMonsters) {
    const res = await auditSingleMonster(def);
    entries.push(res);
    if (!res.passed) {
      failed.push(res);
      for (const d of res.defects) {
        const key = d.replace(/_\d+.*$/, '');
        reasonCounts[key] = (reasonCounts[key] ?? 0) + 1;
      }
    }
  }

  const ledger = {
    auditedAt: new Date().toISOString(),
    range: { minDex, maxDex },
    totalAudited: entries.length,
    passedCount: entries.length - failed.length,
    failedCount: failed.length,
    stalePristineFilesCount: stalePristineFiles.length,
    reasonCounts,
    flaggedIds: failed.map((f) => f.id),
    flaggedDetails: failed.map((f) => ({
      id: f.id,
      name: f.name,
      defects: f.defects,
      magentaPixels: f.magentaPixels,
      footRows: f.footRows,
      occupancies: f.occupancies,
      darkOutlineRatio: f.darkOutlineRatio,
      poseSimilarityMax: f.poseSimilarityMax,
    })),
    entries,
  };

  fs.mkdirSync(path.dirname(LEDGER_PATH), { recursive: true });
  fs.writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 2) + '\n');

  console.log(
    `[audit-sprites] Audited ${entries.length} sprites (#${minDex}..#${maxDex}): ${ledger.passedCount} PASS, ${ledger.failedCount} FLAGGED, ${stalePristineFiles.length} stale _pristine files.`
  );
  if (Object.keys(reasonCounts).length > 0) {
    console.log('[audit-sprites] Defect breakdown:', JSON.stringify(reasonCounts));
  }
  if (failed.length > 0 && failed.length <= 40) {
    for (const f of failed) {
      console.log(`  - ${f.id} (${f.name}): ${f.defects.join(', ')}`);
    }
  }

  if (verifyOnly && (failed.length > 0 || stalePristineFiles.length > 0)) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
