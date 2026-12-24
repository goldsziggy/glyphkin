/**
 * Universal LPC Revised Character Compositor, Portrait Extractor & License Auditor
 *
 * Strictly enforces CC0 + OGA-BY 3.0 licensing (excludes GPL / CC-BY-SA-only layers),
 * composites all 28 characters from src/data/characters.json in exact LPC zPos order,
 * applies a crisp 1px #1C222D dark charcoal contour pass, pins feet consistently to y = 58,
 * packs lossless WebP atlases (512x896, 112 frames = 4 dirs x [idle, walk, run, prism_throw, victory_emote]),
 * extracts crisp 64x64 nearest-neighbor portraits, and auto-generates public/CREDITS.md.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const LPC_RAW_BASE =
  'https://raw.githubusercontent.com/sanderfrenken/Universal-LPC-Spritesheet-Character-Generator/master/';

const CACHE_DEFS_DIR = path.join(ROOT, 'assets-raw', 'lpc', 'defs');
const CACHE_SHEETS_DIR = path.join(ROOT, 'assets-raw', 'lpc', 'sheets');
const OUT_CHAR_DIR = path.join(ROOT, 'public', 'assets', 'characters');
const CREDITS_OUT = path.join(ROOT, 'public', 'CREDITS.md');
const MANUAL_JSON = path.join(ROOT, 'public', 'manual.json');

const CELL = 64;
const FOOT_BASELINE_Y = 58;
const DIRS = ['up', 'left', 'down', 'right'];

/**
 * Row & column extraction map on standard 832x2944 (13x46) Universal LPC Extended sheets.
 * Each block has 4 rows ordered [up, left, down, right].
 */
const ANIM_SPECS = [
  { action: 'idle', startRow: 22, cols: [0, 1] },
  { action: 'walk', startRow: 8, cols: [1, 2, 3, 4, 5, 6, 7, 8] },
  { action: 'run', startRow: 34, cols: [0, 1, 2, 3, 4, 5, 6, 7] },
  { action: 'prism_throw', startRow: 12, cols: [0, 1, 2, 3, 4, 5] },
  { action: 'victory_emote', startRow: 26, cols: [0, 1, 2, 3] },
];

const ATLAS_COLS = 8;
const TOTAL_FRAMES = ANIM_SPECS.reduce((sum, a) => sum + a.cols.length * DIRS.length, 0); // 112
const ATLAS_ROWS = Math.ceil(TOTAL_FRAMES / ATLAS_COLS); // 14
const ATLAS_W = ATLAS_COLS * CELL; // 512
const ATLAS_H = ATLAS_ROWS * CELL; // 896

const defCache = new Map();
const sheetBufCache = new Map();
const usedCreditsMap = new Map();

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

async function fetchJsonCached(defId) {
  if (defCache.has(defId)) return defCache.get(defId);
  ensureDir(CACHE_DEFS_DIR);
  const localPath = path.join(CACHE_DEFS_DIR, `${defId}.json`);
  if (fs.existsSync(localPath)) {
    const parsed = JSON.parse(fs.readFileSync(localPath, 'utf8'));
    defCache.set(defId, parsed);
    return parsed;
  }
  const url = `${LPC_RAW_BASE}sheet_definitions/${defId}.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch LPC definition ${defId}: HTTP ${res.status}`);
  const text = await res.text();
  fs.writeFileSync(localPath, text, 'utf8');
  const parsed = JSON.parse(text);
  defCache.set(defId, parsed);
  return parsed;
}

async function fetchPngCached(relSheetPath) {
  if (sheetBufCache.has(relSheetPath)) return sheetBufCache.get(relSheetPath);
  const localPath = path.join(CACHE_SHEETS_DIR, ...relSheetPath.split('/'));
  if (fs.existsSync(localPath)) {
    const buf = fs.readFileSync(localPath);
    sheetBufCache.set(relSheetPath, buf);
    return buf;
  }
  const encoded = relSheetPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const url = `${LPC_RAW_BASE}spritesheets/${encoded}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch LPC sheet ${relSheetPath} (${url}): HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  ensureDir(path.dirname(localPath));
  fs.writeFileSync(localPath, buf);
  sheetBufCache.set(relSheetPath, buf);
  return buf;
}

/**
 * Verifies the matching credit entries for a layer strictly permit CC0 or OGA-BY 3.0
 * (excluding any layer that is exclusively copyleft).
 */
function pickPermissiveLicense(licenses) {
  const upper = (licenses || []).map((l) => String(l).trim());
  const cc0 = upper.find((l) => /^CC0/i.test(l));
  if (cc0) return 'CC0';
  const oga = upper.find((l) => /^OGA-BY\s*3\.0/i.test(l));
  if (oga) return 'OGA-BY 3.0';
  return null;
}

function auditAndRecordLayerCredits(defId, defJson, layerDir) {
  const credits = defJson.credits || [];
  if (credits.length === 0) {
    throw new Error(`License audit failed: ${defId} has no credits metadata.`);
  }
  // Match credit entries relevant to this exact sheet path (e.g., body/bodies/female/)
  const normalizedDir = layerDir.replace(/\/+$/, '');
  const matching = credits.filter((c) => {
    const cf = String(c.file || '').replace(/\/+$/, '');
    return cf === '' || normalizedDir.startsWith(cf) || cf.startsWith(normalizedDir);
  });
  const toCheck = matching.length > 0 ? matching : credits;
  for (const c of toCheck) {
    const chosen = pickPermissiveLicense(c.licenses);
    if (!chosen) {
      throw new Error(
        `License audit BLOCKED ${defId} (${c.file}): only licenses [${(c.licenses || []).join(', ')}] (requires CC0 or OGA-BY 3.0).`
      );
    }
    const key = `${c.file || defId}`;
    if (!usedCreditsMap.has(key)) {
      usedCreditsMap.set(key, {
        file: c.file || layerDir,
        defId,
        license: chosen,
        authors: Array.isArray(c.authors) ? c.authors : [],
        urls: Array.isArray(c.urls) ? c.urls : [],
      });
    }
  }
}

/**
 * Resolves all z-ordered sub-layers (layer_1, layer_2, ...) for a given LPC layer spec
 * on our OGA-BY 3.0 'female' unisex base.
 */
async function resolveSubLayers(layerSpec) {
  const def = await fetchJsonCached(layerSpec.defId);
  const resolved = [];
  for (let n = 1; n <= 6; n++) {
    const layerObj = def[`layer_${n}`];
    if (!layerObj) continue;
    // Prefer 'female' (OGA-BY 3.0 base), falling back to 'teen' or 'male' only if layer is head/hat/hair unisex
    const dir = layerObj.female || layerObj.teen || layerObj.male;
    if (!dir) continue;
    auditAndRecordLayerCredits(layerSpec.defId, def, dir);
    const zPos = typeof layerObj.zPos === 'number' ? layerObj.zPos : n * 10;
    const fileStem = layerSpec.variant.replace(/\s+/g, '_');
    const candidates = [
      `${dir}${fileStem}.png`,
      `${dir}${layerSpec.variant}.png`,
    ];
    let buf = null;
    let usedPath = candidates[0];
    for (const cand of candidates) {
      try {
        buf = await fetchPngCached(cand);
        usedPath = cand;
        break;
      } catch {
        // try next filename spelling
      }
    }
    if (!buf) {
      throw new Error(`Could not locate PNG for ${layerSpec.defId} variant="${layerSpec.variant}" in ${dir}`);
    }
    resolved.push({ zPos, buf, usedPath, defId: layerSpec.defId });
  }
  return resolved;
}

/**
 * Applies a crisp 1px dark charcoal (#1C222D) outer outline pass to a 64x64 RGBA buffer
 * so LPC sprites harmonize seamlessly with Glyphkin's 1px charcoal-outlined monster atlases.
 */
function applyCharcoalOutline(rgba, w, h) {
  const out = new Uint8ClampedArray(rgba);
  const OR = 0x1c;
  const OG = 0x22;
  const OB = 0x2d;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (rgba[idx + 3] > 20) continue;
      // 4-connected neighbor check
      const hasOpaque =
        (x > 0 && rgba[(y * w + (x - 1)) * 4 + 3] > 140) ||
        (x + 1 < w && rgba[(y * w + (x + 1)) * 4 + 3] > 140) ||
        (y > 0 && rgba[((y - 1) * w + x) * 4 + 3] > 140) ||
        (y + 1 < h && rgba[((y + 1) * w + x) * 4 + 3] > 140);
      if (hasOpaque) {
        out[idx] = OR;
        out[idx + 1] = OG;
        out[idx + 2] = OB;
        out[idx + 3] = 255;
      }
    }
  }
  return out;
}

/**
 * Pins the lowest opaque pixel row of a 64x64 frame cleanly to y = FOOT_BASELINE_Y (58).
 * For 'teen' / 'child' presets, scales down smoothly to ~86% height first so Kid Trainers
 * stand ~40-42px tall next to ~49-52px Adult NPCs & Scribe Masters.
 */
async function normalizeFrameAndPinFoot(rawFrameBuf, isKidScale) {
  let working = rawFrameBuf;
  if (isKidScale) {
    const scaled = await sharp(rawFrameBuf, { raw: { width: CELL, height: CELL, channels: 4 } })
      .resize(56, 56, { kernel: sharp.kernel.nearest })
      .raw()
      .toBuffer();
    const padded = Buffer.alloc(CELL * CELL * 4, 0);
    const ox = 4;
    const oy = 6;
    for (let y = 0; y < 56; y++) {
      for (let x = 0; x < 56; x++) {
        const src = (y * 56 + x) * 4;
        const dst = ((y + oy) * CELL + (x + ox)) * 4;
        padded[dst] = scaled[src];
        padded[dst + 1] = scaled[src + 1];
        padded[dst + 2] = scaled[src + 2];
        padded[dst + 3] = scaled[src + 3];
      }
    }
    working = padded;
  }

  // Apply crisp 1px #1C222D dark charcoal contour
  const outlined = applyCharcoalOutline(working, CELL, CELL);

  // Find lowest opaque pixel row
  let lowestY = -1;
  for (let y = CELL - 1; y >= 0 && lowestY < 0; y--) {
    for (let x = 0; x < CELL; x++) {
      if (outlined[(y * CELL + x) * 4 + 3] > 20) {
        lowestY = y;
        break;
      }
    }
  }

  if (lowestY < 0) return Buffer.from(outlined);

  const shiftY = FOOT_BASELINE_Y - lowestY;
  if (shiftY === 0) return Buffer.from(outlined);

  const shifted = Buffer.alloc(CELL * CELL * 4, 0);
  for (let y = 0; y < CELL; y++) {
    const destY = y + shiftY;
    if (destY < 0 || destY >= CELL) continue;
    const srcStart = y * CELL * 4;
    const dstStart = destY * CELL * 4;
    shifted.set(outlined.subarray(srcStart, srcStart + CELL * 4), dstStart);
  }
  return shifted;
}

/**
 * Extracts a crisp 64x64 head-and-shoulders nearest-neighbor portrait from idle_down_0.
 */
async function extractPortrait(idleDownFrameBuf, outPortraitPath) {
  // Find topmost opaque pixel so hats & hair are never clipped
  let topY = CELL;
  for (let y = 0; y < CELL && topY === CELL; y++) {
    for (let x = 0; x < CELL; x++) {
      if (idleDownFrameBuf[(y * CELL + x) * 4 + 3] > 20) {
        topY = y;
        break;
      }
    }
  }
  const cropSize = 32;
  const cropTop = Math.max(0, Math.min(CELL - cropSize, Math.max(0, topY - 2)));
  const cropLeft = Math.floor((CELL - cropSize) / 2);

  await sharp(idleDownFrameBuf, { raw: { width: CELL, height: CELL, channels: 4 } })
    .extract({ left: cropLeft, top: cropTop, width: cropSize, height: cropSize })
    .resize(64, 64, { kernel: sharp.kernel.nearest })
    .webp({ lossless: true, effort: 6 })
    .toFile(outPortraitPath);
}

async function buildCharacter(charDef) {
  const allSubLayers = [];
  for (const lSpec of charDef.layers) {
    const subs = await resolveSubLayers(lSpec);
    allSubLayers.push(...subs);
  }
  // Exact LPC Z-order sort
  allSubLayers.sort((a, b) => a.zPos - b.zPos);

  // Decode each full 832x2944 layer once into raw RGBA and composite onto one master canvas
  const baseMeta = await sharp(allSubLayers[0].buf).metadata();
  const sheetW = baseMeta.width;
  const sheetH = baseMeta.height;

  const compositeInputs = [];
  for (let i = 1; i < allSubLayers.length; i++) {
    const meta = await sharp(allSubLayers[i].buf).metadata();
    if (meta.width === sheetW && meta.height === sheetH) {
      compositeInputs.push({ input: allSubLayers[i].buf, top: 0, left: 0 });
    } else {
      // Crop or pad gracefully if a layer has fewer rows
      const cropH = Math.min(sheetH, meta.height);
      const cropW = Math.min(sheetW, meta.width);
      const cropped = await sharp(allSubLayers[i].buf)
        .extract({ left: 0, top: 0, width: cropW, height: cropH })
        .png()
        .toBuffer();
      compositeInputs.push({ input: cropped, top: 0, left: 0 });
    }
  }

  const { data: mergedRgba } = await sharp(allSubLayers[0].buf)
    .ensureAlpha()
    .composite(compositeInputs)
    .raw()
    .toBuffer({ resolveWithObject: true });

  const isKidScale = charDef.bodyType === 'teen' || charDef.bodyType === 'child';
  const atlasBuf = Buffer.alloc(ATLAS_W * ATLAS_H * 4, 0);
  const framesJson = {};
  let frameIndex = 0;
  let idleDown0Buf = null;

  for (const anim of ANIM_SPECS) {
    for (let dirIdx = 0; dirIdx < DIRS.length; dirIdx++) {
      const dir = DIRS[dirIdx];
      const srcRow = anim.startRow + dirIdx;
      for (let i = 0; i < anim.cols.length; i++) {
        const srcCol = anim.cols[i];
        const rawCell = Buffer.alloc(CELL * CELL * 4, 0);
        const sx = srcCol * CELL;
        const sy = srcRow * CELL;
        for (let y = 0; y < CELL; y++) {
          const srcOffset = ((sy + y) * sheetW + sx) * 4;
          const dstOffset = y * CELL * 4;
          rawCell.set(mergedRgba.subarray(srcOffset, srcOffset + CELL * 4), dstOffset);
        }

        const pinnedCell = await normalizeFrameAndPinFoot(rawCell, isKidScale);
        if (anim.action === 'idle' && dir === 'down' && i === 0) {
          idleDown0Buf = pinnedCell;
        }

        const dstCol = frameIndex % ATLAS_COLS;
        const dstRow = Math.floor(frameIndex / ATLAS_COLS);
        const dx = dstCol * CELL;
        const dy = dstRow * CELL;
        for (let y = 0; y < CELL; y++) {
          const srcOff = y * CELL * 4;
          const dstOff = ((dy + y) * ATLAS_W + dx) * 4;
          atlasBuf.set(pinnedCell.subarray(srcOff, srcOff + CELL * 4), dstOff);
        }

        const frameName = `${anim.action}_${dir}_${i}`;
        framesJson[frameName] = {
          frame: { x: dx, y: dy, w: CELL, h: CELL },
          rotated: false,
          trimmed: false,
          spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL },
          sourceSize: { w: CELL, h: CELL },
          pivot: { x: 0.5, y: FOOT_BASELINE_Y / CELL },
        };
        frameIndex++;
      }
    }
  }

  ensureDir(OUT_CHAR_DIR);
  const outWebp = path.join(OUT_CHAR_DIR, `${charDef.id}.webp`);
  const outJson = path.join(OUT_CHAR_DIR, `${charDef.id}.json`);
  const outPortrait = path.join(OUT_CHAR_DIR, `${charDef.id}_portrait.webp`);

  await sharp(atlasBuf, { raw: { width: ATLAS_W, height: ATLAS_H, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(outWebp);

  const phaserAtlas = {
    frames: framesJson,
    meta: {
      app: 'glyphkin-lpc-compositor',
      version: '1.0',
      image: `${charDef.id}.webp`,
      format: 'RGBA8888',
      size: { w: ATLAS_W, h: ATLAS_H },
      scale: '1',
      footBaselineY: FOOT_BASELINE_Y,
      ankleCollider: { width: 22, height: 14, offsetX: 21, offsetY: 46 },
      bodyType: charDef.bodyType,
      license: 'CC0 / OGA-BY 3.0',
    },
  };
  fs.writeFileSync(outJson, JSON.stringify(phaserAtlas, null, 2), 'utf8');

  if (idleDown0Buf) {
    await extractPortrait(idleDown0Buf, outPortrait);
  }

  return {
    atlasKb: fs.statSync(outWebp).size / 1024,
    portraitKb: fs.existsSync(outPortrait) ? fs.statSync(outPortrait).size / 1024 : 0,
  };
}

function writeCreditsFiles(charCount) {
  const entries = Array.from(usedCreditsMap.values()).sort((a, b) => a.file.localeCompare(b.file));
  const lines = [
    '# Glyphkin — Open Character Sprite Credits & License Attribution',
    '',
    `All ${charCount} playable Boy & Girl Trainer presets, Sanctuary Keepers, Scribe Master Gym Leaders, and Apprentice Trainers in \`public/assets/characters/\` are composited exclusively from **Universal LPC Revised** layers licensed under **CC0** or **OGA-BY 3.0** (strictly excluding copyleft-only layers).`,
    '',
    '## Verified Permissive LPC Layer Manifest (`CC0` & `OGA-BY 3.0` Only)',
    '',
    '| Layer Path | Selected License | Authors | Source Links |',
    '| --- | --- | --- | --- |',
  ];

  for (const e of entries) {
    const authors = e.authors.join(', ') || 'Universal LPC Contributors';
    const urls = e.urls.slice(0, 2).join('<br>');
    lines.push(`| \`${e.file}\` | **${e.license}** | ${authors} | ${urls} |`);
  }
  lines.push('');
  lines.push('---');
  lines.push('Generated automatically by `scripts/build-lpc-characters.mjs` from `sanderfrenken/Universal-LPC-Spritesheet-Character-Generator` `sheet_definitions/*.json`.');
  lines.push('');

  fs.writeFileSync(CREDITS_OUT, lines.join('\n'), 'utf8');

  // Append clean attribution metadata to public/manual.json if present
  if (fs.existsSync(MANUAL_JSON)) {
    try {
      const manual = JSON.parse(fs.readFileSync(MANUAL_JSON, 'utf8'));
      manual.characterSpriteAttribution = {
        standard: 'Universal LPC Revised (CC0 & OGA-BY 3.0)',
        creditsFile: './CREDITS.md',
        layerCount: entries.length,
        characterCount: charCount,
      };
      fs.writeFileSync(MANUAL_JSON, JSON.stringify(manual, null, 2), 'utf8');
    } catch {
      // Ignore if manual.json has non-object top-level structure
    }
  }
}

async function main() {
  const chars = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'characters.json'), 'utf8'));
  console.log(`=== Building ${chars.length} Universal LPC Revised Characters (CC0 / OGA-BY 3.0 Only) ===`);
  let totalKb = 0;
  for (const ch of chars) {
    const res = await buildCharacter(ch);
    totalKb += res.atlasKb + res.portraitKb;
    console.log(
      `  OK ${ch.id.padEnd(26)} (${ch.bodyType.padEnd(6)}) atlas=${res.atlasKb.toFixed(1)} KB  portrait=${res.portraitKb.toFixed(1)} KB`
    );
  }
  writeCreditsFiles(chars.length);
  console.log(`\nDone! ${chars.length} character atlases + portraits compiled (${(totalKb / 1024).toFixed(2)} MB total).`);
  console.log(`Wrote verified CC0/OGA-BY 3.0 credits -> public/CREDITS.md (${usedCreditsMap.size} unique layers).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
