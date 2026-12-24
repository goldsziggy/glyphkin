#!/usr/bin/env node
/**
 * Glyphkin — Canonical Left-Facing Sprite Normalization Tool
 *
 * The Glyphkin engine assumes all monster sprite atlases natively face LEFT:
 *   - BattleScene: enemy sprites use flipX=false (face left toward player),
 *                  player squad sprites use flipX=true (face right toward enemy).
 *   - OverworldScene: follower & roaming wilds use flipX=!facingLeft.
 *   - TrailMapScene: companion uses flipX=true (face right along trail).
 *
 * This script horizontally mirrors any audited right-facing sprite frames in-place
 * (lossless WebP) so all 360 monsters and all 4 poses (`idle`, `attack`, `hit`, `happy`)
 * consistently face LEFT, and mirrors matching 48x48 Lexidex icons & silhouettes
 * whenever `idle` is flipped.
 *
 * Usage:
 *   node scripts/fix-sprite-facing.mjs            # Apply flips (idempotent marker guard)
 *   node scripts/fix-sprite-facing.mjs --dry-run  # Print summary without writing
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MONSTERS_DIR = path.join(ROOT, 'public', 'assets', 'monsters');
const ICONS_DIR = path.join(ROOT, 'public', 'assets', 'icons');
const MARKER_PATH = path.join(ROOT, 'docs', 'qa', 'sprite-facing-normalized.json');

const ALL_FRAMES = ['idle', 'attack', 'hit', 'happy'];

/**
 * Full visual audit across all 360 Glyphkin atlases (gk_001..gk_360, 1,440 frames).
 * Value is either 'all' (flip all 4 frames) or a list of specific right-facing frame names.
 */
export const RIGHT_FACING_FIXES = {
  // Sheet 1: gk_001 .. gk_040
  gk_002: 'all',
  gk_005: 'all',
  gk_011: ['attack', 'happy'],
  gk_014: 'all',
  gk_018: 'all',
  gk_021: ['attack'],
  gk_022: ['idle', 'attack'],
  gk_023: 'all',
  gk_024: ['attack'],
  gk_029: 'all',
  gk_032: ['attack'],
  gk_033: 'all',
  gk_034: 'all',
  gk_036: 'all',
  gk_037: ['attack'],
  gk_039: 'all',

  // Sheet 2: gk_041 .. gk_080
  gk_041: ['attack'],
  gk_044: 'all',
  gk_045: ['attack'],
  gk_048: 'all',
  gk_049: ['attack'],
  gk_050: 'all',
  gk_052: ['attack'],
  gk_053: 'all',
  gk_054: 'all',
  gk_055: 'all',
  gk_056: 'all',
  gk_058: 'all',
  gk_059: 'all',
  gk_060: 'all',
  gk_061: 'all',
  gk_062: 'all',
  gk_063: 'all',
  gk_064: ['attack'],
  gk_065: 'all',
  gk_066: 'all',
  gk_068: 'all',
  gk_069: 'all',
  gk_070: 'all',
  gk_071: 'all',
  gk_072: 'all',
  gk_073: 'all',
  gk_075: 'all',
  gk_076: 'all',
  gk_078: ['attack'],
  gk_080: 'all',

  // Sheet 3: gk_081 .. gk_120
  gk_081: 'all',
  gk_082: 'all',
  gk_085: ['attack'],
  gk_086: 'all',
  gk_087: ['attack'],
  gk_088: 'all',
  gk_089: 'all',
  gk_091: ['attack'],
  gk_095: 'all',
  gk_096: 'all',
  gk_097: 'all',
  gk_098: 'all',
  gk_099: 'all',
  gk_100: 'all',
  gk_101: 'all',
  gk_102: 'all',
  gk_103: 'all',
  gk_104: ['attack'],
  gk_106: ['attack', 'happy'],
  gk_108: ['attack', 'hit', 'happy'],
  gk_109: ['attack', 'happy'],
  gk_113: 'all',
  gk_116: 'all',
  gk_117: 'all',
  gk_120: 'all',

  // Sheet 4: gk_121 .. gk_160
  gk_122: ['idle', 'happy'],
  gk_131: 'all',
  gk_132: 'all',
  gk_137: 'all',
  gk_140: ['attack', 'happy'],
  gk_144: ['attack', 'happy'],
  gk_150: 'all',
  gk_160: ['attack'],

  // Sheet 5: gk_161 .. gk_200
  gk_162: ['attack'],
  gk_166: ['attack', 'happy'],
  gk_167: ['attack'],
  gk_173: ['attack'],
  gk_175: ['attack'],
  gk_179: ['attack', 'hit'],
  gk_182: ['idle', 'attack', 'happy'],
  gk_183: ['attack'],
  gk_189: 'all',
  gk_194: 'all',

  // Sheet 6: gk_201 .. gk_240
  gk_202: ['happy'],
  gk_205: ['hit', 'happy'],
  gk_213: 'all',
  gk_214: 'all',
  gk_215: 'all',
  gk_218: 'all',
  gk_229: 'all',
  gk_230: 'all',
  gk_232: 'all',
  gk_233: 'all',
  gk_239: 'all',

  // Sheet 7: gk_241 .. gk_280
  gk_245: ['attack', 'hit', 'happy'],
  gk_246: 'all',
  gk_249: 'all',
  gk_250: 'all',
  gk_258: 'all',
  gk_267: ['attack'],
  gk_273: 'all',
  gk_279: 'all',
  gk_280: 'all',

  // Sheet 8: gk_281 .. gk_320
  gk_285: ['happy'],
  gk_287: 'all',
  gk_295: 'all',
  gk_314: ['hit', 'happy'],

  // Sheet 9: gk_321 .. gk_360
  gk_324: 'all',
  gk_325: 'all',
  gk_331: 'all',
  gk_332: ['attack'],
  gk_333: ['attack'],
  gk_335: 'all',
  gk_346: 'all',
  gk_348: 'all',
  gk_358: ['idle', 'attack'],
};

function flipRectHorizontally(rgba, imgWidth, rx, ry, rw, rh) {
  for (let y = 0; y < rh; y++) {
    const rowY = ry + y;
    for (let x = 0; x < Math.floor(rw / 2); x++) {
      const leftIdx = (rowY * imgWidth + (rx + x)) * 4;
      const rightIdx = (rowY * imgWidth + (rx + (rw - 1 - x))) * 4;
      for (let c = 0; c < 4; c++) {
        const tmp = rgba[leftIdx + c];
        rgba[leftIdx + c] = rgba[rightIdx + c];
        rgba[rightIdx + c] = tmp;
      }
    }
  }
}

async function flipWebpInPlace(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const buf = fs.readFileSync(filePath);
  const out = await sharp(buf).flop().webp({ lossless: true, effort: 6 }).toBuffer();
  fs.writeFileSync(filePath, out);
  return true;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const force = process.argv.includes('--force');

  if (!dryRun && !force && fs.existsSync(MARKER_PATH)) {
    console.log(
      `Marker ${path.relative(ROOT, MARKER_PATH)} already exists. Pass --force to re-apply (warning: double-flipping reverses!).`
    );
    return;
  }

  const entries = Object.entries(RIGHT_FACING_FIXES);
  let totalMonsters = 0;
  let totalFrames = 0;
  let totalIcons = 0;

  for (const [id, spec] of entries) {
    const framesToFlip = spec === 'all' ? ALL_FRAMES : spec;
    const webpPath = path.join(MONSTERS_DIR, `${id}.webp`);
    const jsonPath = path.join(MONSTERS_DIR, `${id}.json`);
    if (!fs.existsSync(webpPath) || !fs.existsSync(jsonPath)) {
      console.warn(`Skipping missing atlas: ${id}`);
      continue;
    }

    totalMonsters += 1;
    totalFrames += framesToFlip.length;
    if (dryRun) {
      console.log(`[dry-run] ${id}: flip ${framesToFlip.join(', ')}`);
      continue;
    }

    const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const rawBuf = fs.readFileSync(webpPath);
    const img = sharp(rawBuf);
    const { width, height } = await img.metadata();
    const rgba = Buffer.from(await img.ensureAlpha().raw().toBuffer());

    for (const frameName of framesToFlip) {
      const f = meta.frames?.[frameName]?.frame;
      if (!f) {
        console.warn(`Missing frame ${frameName} on ${id}`);
        continue;
      }
      flipRectHorizontally(rgba, width, f.x, f.y, f.w, f.h);
    }

    const outAtlas = await sharp(rgba, {
      raw: { width, height, channels: 4 },
    })
      .webp({ lossless: true, effort: 6 })
      .toBuffer();
    fs.writeFileSync(webpPath, outAtlas);

    if (framesToFlip.includes('idle')) {
      const flippedIcon = await flipWebpInPlace(path.join(ICONS_DIR, `${id}.webp`));
      await flipWebpInPlace(path.join(ICONS_DIR, `${id}_sil.webp`));
      if (flippedIcon) totalIcons += 1;
    }
  }

  if (!dryRun) {
    fs.mkdirSync(path.dirname(MARKER_PATH), { recursive: true });
    fs.writeFileSync(
      MARKER_PATH,
      JSON.stringify(
        {
          normalizedAt: new Date().toISOString(),
          canonicalFacing: 'left',
          monstersUpdated: totalMonsters,
          framesFlipped: totalFrames,
          iconsFlipped: totalIcons,
          fixes: RIGHT_FACING_FIXES,
        },
        null,
        2
      )
    );
  }

  console.log(
    `${dryRun ? '[dry-run] ' : ''}Normalized ${totalMonsters} monsters (${totalFrames} frames flipped, ${totalIcons} icons/silhouettes mirrored) to canonical LEFT facing.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
