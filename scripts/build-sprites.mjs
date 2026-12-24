/**
 * Glyphkin 2x2 Sprite Sheet Compiler
 * Reads assets-raw/monsters/<id>.png (2x2 grid on #FF00FF magenta) and compiles:
 *   - public/assets/monsters/<id>.webp          (136x136 lossless WebP atlas w/ 2px padding)
 *   - public/assets/monsters/<id>.json          (Phaser 3 JSON Hash atlas)
 *   - public/assets/monsters/<id>_pristine.webp (Pristine Bond shiny palette-swap atlas)
 *   - public/assets/monsters/<id>_pristine.json (Phaser 3 JSON Hash atlas)
 *   - public/assets/icons/<id>.webp             (48x48 Lexidex icon)
 *   - public/assets/icons/<id>_sil.webp         (48x48 solid charcoal silhouette)
 *
 * Guarantees every frame's lowest opaque pixel is anchored to exact y = 58 inside 64x64 cells.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'assets-raw', 'monsters');
const OUT_MONSTERS = path.join(ROOT, 'public', 'assets', 'monsters');
const OUT_ICONS = path.join(ROOT, 'public', 'assets', 'icons');
const MONSTERS_JSON = path.join(ROOT, 'src', 'data', 'monsters.json');

const CELL = 64;
const PAD = 2;
const TARGET_FOOT_Y = 58; // 0-indexed row inside 64x64 cell
const MAX_SPRITE_W = 56;
const MAX_SPRITE_H = 54; // Ensures top >= y=4 when bottom == y=58
const FRAME_NAMES = ['idle', 'attack', 'hit', 'happy'];

// Per-monster optional horizontal flip per quadrant [idle, attack, hit, happy]
// Ensures every compiled sprite faces LEFT in 3/4 battle perspective consistently
const FRAME_FLIP_X = {
  gk_001: [false, false, true, false],
  gk_007: [true, true, true, true],
};

// Hue rotation degrees for Pristine Bond (Shiny) by element
const PRISTINE_HUE_SHIFT = {
  Ember: 175,  // Fiery orange -> electric cerulean flame
  Tide: 115,   // Aqua blue -> prismatic coral/magenta
  Volt: 100,   // Gold yellow -> radiant emerald plasma
  Terra: -55,  // Leaf green -> sunlit gilded autumn gold
  Gloom: 145,  // Indigo violet -> solar amber twilight
};

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hsvToRgb(h, s, v) {
  const hn = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = v - c;
  let r1 = 0, g1 = 0, b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
  ];
}

function isMagentaBg(r, g, b, bgR, bgG, bgB, strict = false) {
  const dr = r - bgR;
  const dg = g - bgG;
  const db = b - bgB;
  const dist = Math.sqrt(dr * dr + dg * dg + db * db);
  const [h, s, v] = rgbToHsv(r, g, b);
  if (strict) {
    // Only strip true pure-magenta enclosed holes (e.g. inside letters/handles), never lavender/orchid fur
    return (dist < 38 && g <= 45) || (h >= 295 && h <= 308 && s >= 0.85 && v >= 0.85 && g <= 38 && r >= 215 && b >= 215);
  }
  if (dist < 72 && g <= 85) return true;
  // Perimeter flood-fill magenta band around 300 deg (excludes lavender/orchid fur)
  const inMagentaHue = h >= 290 && h <= 318;
  return inMagentaHue && s >= 0.66 && v >= 0.60 && g <= 90 && g < Math.min(r, b) - 72;
}

function isMagentaFringe(r, g, b) {
  const [h, s, v] = rgbToHsv(r, g, b);
  return h >= 286 && h <= 324 && s >= 0.46 && v >= 0.25 && g < Math.min(r, b) - 42;
}

/**
 * Strips #FF00FF magenta background via border flood-fill + interior pure-magenta pockets,
 * then cleans magenta color fringe along the 1px dark outline.
 */
function stripMagentaAndFringe(rgba, width, height) {
  const out = Buffer.from(rgba);
  const visited = new Uint8Array(width * height);

  // Sample average corner color to handle tiny generator drift (#FE02FD etc.)
  const sampleCoords = [
    [2, 2],
    [width - 3, 2],
    [2, height - 3],
    [width - 3, height - 3],
  ];
  let sumR = 0, sumG = 0, sumB = 0, count = 0;
  for (const [sx, sy] of sampleCoords) {
    const idx = (sy * width + sx) * 4;
    const r = out[idx], g = out[idx + 1], b = out[idx + 2], a = out[idx + 3];
    if (a > 128 && r > 170 && b > 170 && g < 110) {
      sumR += r; sumG += g; sumB += b; count++;
    }
  }
  const bgR = count > 0 ? Math.round(sumR / count) : 255;
  const bgG = count > 0 ? Math.round(sumG / count) : 0;
  const bgB = count > 0 ? Math.round(sumB / count) : 255;

  // BFS queue from all perimeter pixels
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const trySeed = (x, y) => {
    const p = y * width + x;
    if (visited[p]) return;
    const i = p * 4;
    if (out[i + 3] < 20 || isMagentaBg(out[i], out[i + 1], out[i + 2], bgR, bgG, bgB, false)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    const i = p * 4;
    out[i + 3] = 0;

    const neighbors = [
      x > 0 ? p - 1 : -1,
      x < width - 1 ? p + 1 : -1,
      y > 0 ? p - width : -1,
      y < height - 1 ? p + width : -1,
    ];
    for (const np of neighbors) {
      if (np < 0 || visited[np]) continue;
      const ni = np * 4;
      if (out[ni + 3] < 20 || isMagentaBg(out[ni], out[ni + 1], out[ni + 2], bgR, bgG, bgB, false)) {
        visited[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  // Strip enclosed pure-magenta holes (e.g., inside letter A / D / handle loops)
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    if (out[i + 3] > 0 && isMagentaBg(out[i], out[i + 1], out[i + 2], bgR, bgG, bgB, true)) {
      out[i + 3] = 0;
    }
  }

  // Two-pass fringe cleanup along edges adjacent to transparency
  for (let pass = 0; pass < 3; pass++) {
    const toErase = [];
    const toDarken = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        const i = p * 4;
        if (out[i + 3] === 0) continue;

        let touchesTransparent = false;
        for (let dy = -1; dy <= 1 && !touchesTransparent; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
              touchesTransparent = true;
              break;
            }
            if (out[(ny * width + nx) * 4 + 3] === 0) {
              touchesTransparent = true;
              break;
            }
          }
        }
        if (!touchesTransparent) continue;

        const r = out[i], g = out[i + 1], b = out[i + 2];
        if (isMagentaFringe(r, g, b)) {
          const magentaExcess = Math.min(r, b) - g;
          if (magentaExcess > 48) {
            toErase.push(i);
          } else {
            toDarken.push(i);
          }
        }
      }
    }
    for (const i of toErase) {
      out[i + 3] = 0;
    }
    for (const i of toDarken) {
      // Neutralize purple spill on 1px charcoal outline
      const lum = Math.min(out[i + 1], 44);
      out[i] = Math.min(out[i], lum + 6);
      out[i + 1] = Math.min(out[i + 1], lum + 4);
      out[i + 2] = Math.min(out[i + 2], lum + 10);
    }
  }

  return out;
}

/**
 * Remove tiny disconnected speck clusters (< 0.15% of quadrant area) caused by stray dots or grid fragments
 */
function pruneTinySpecks(rgba, width, height) {
  const labels = new Int32Array(width * height);
  const sizes = [0];
  let nextLabel = 1;
  const q = new Int32Array(width * height);

  for (let p = 0; p < width * height; p++) {
    if (labels[p] !== 0 || rgba[p * 4 + 3] === 0) continue;
    const lbl = nextLabel++;
    let head = 0, tail = 0;
    labels[p] = lbl;
    q[tail++] = p;
    let count = 0;
    while (head < tail) {
      const cur = q[head++];
      count++;
      const x = cur % width;
      const y = (cur - x) / width;
      const nbs = [
        x > 0 ? cur - 1 : -1,
        x < width - 1 ? cur + 1 : -1,
        y > 0 ? cur - width : -1,
        y < height - 1 ? cur + width : -1,
      ];
      for (const np of nbs) {
        if (np >= 0 && labels[np] === 0 && rgba[np * 4 + 3] > 0) {
          labels[np] = lbl;
          q[tail++] = np;
        }
      }
    }
    sizes.push(count);
  }

  const maxSize = Math.max(...sizes);
  const minKeep = Math.max(12, Math.floor(maxSize * 0.008));
  for (let p = 0; p < width * height; p++) {
    const lbl = labels[p];
    if (lbl > 0 && sizes[lbl] < minKeep) {
      rgba[p * 4 + 3] = 0;
    }
  }
}

function findBoundingBox(rgba, width, height) {
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function findLowestOpaqueRow(rgba, width, height) {
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] > 0) {
        return y;
      }
    }
  }
  return -1;
}

function applyCrispPixelCleanup(rgba, width, height) {
  // Pass 1: Snap alpha to crisp 0 or 255
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    if (rgba[i + 3] < 120) {
      rgba[i] = 0;
      rgba[i + 1] = 0;
      rgba[i + 2] = 0;
      rgba[i + 3] = 0;
    } else {
      rgba[i + 3] = 255;
    }
  }
  // Pass 2: Purge any neon #FF00FF bleed anywhere (Gate 1) and hot-magenta fringe ONLY on silhouette edges
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (rgba[i + 3] === 0) continue;
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const distFF00FF = Math.sqrt((r - 255) ** 2 + g ** 2 + (b - 255) ** 2);
      let touchesTransparent = false;
      for (let dy = -1; dy <= 1 && !touchesTransparent; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height || rgba[(ny * width + nx) * 4 + 3] === 0) {
            touchesTransparent = true;
            break;
          }
        }
      }
      if (distFF00FF < 48 || (touchesTransparent && isMagentaFringe(r, g, b))) {
        const minCh = Math.min(r, g, b);
        rgba[i] = Math.min(r, Math.max(24, minCh + 10));
        rgba[i + 1] = Math.min(g, Math.max(22, minCh + 8));
        rgba[i + 2] = Math.min(b, Math.max(28, minCh + 14));
      }
    }
  }
  // Pass 3: Ensure crisp 16-bit charcoal perimeter readability when downscaling softens 1px outlines
  const perimeterIdx = [];
  let darkCount = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (rgba[i + 3] === 0) continue;
      let isEdge = false;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || rgba[(ny * width + nx) * 4 + 3] === 0) {
          isEdge = true;
          break;
        }
      }
      if (!isEdge) continue;
      perimeterIdx.push(i);
      const lum = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
      if (lum <= 95) darkCount++;
    }
  }
  if (perimeterIdx.length > 0 && darkCount / perimeterIdx.length < 0.56) {
    for (const i of perimeterIdx) {
      const lum = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
      if (lum > 88) {
        rgba[i] = Math.max(18, Math.round(rgba[i] * 0.34));
        rgba[i + 1] = Math.max(20, Math.round(rgba[i + 1] * 0.34));
        rgba[i + 2] = Math.max(26, Math.round(rgba[i + 2] * 0.38));
      }
    }
  }
}

function createPristineBuffer(rgba, width, height, element) {
  const shift = PRISTINE_HUE_SHIFT[element] ?? 135;
  const out = Buffer.from(rgba);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    if (out[i + 3] === 0) continue;
    const [h, s, v] = rgbToHsv(out[i], out[i + 1], out[i + 2]);
    // Keep crisp dark charcoal outlines and near-white highlights intact
    if (v < 0.22 || s < 0.14) continue;
    const [nr, ng, nb] = hsvToRgb(h + shift, Math.min(1, s * 1.08), Math.min(1, v * 1.06));
    out[i] = nr;
    out[i + 1] = ng;
    out[i + 2] = nb;
  }
  return out;
}

function createSilhouetteBuffer(rgba, width, height) {
  const out = Buffer.alloc(width * height * 4);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    if (rgba[i + 3] > 0) {
      out[i] = 88;
      out[i + 1] = 112;
      out[i + 2] = 141;
      out[i + 3] = 255;
    }
  }
  return out;
}

export async function compileMonsterSprite(inputPngPath, monsterId, element = 'Ember') {
  fs.mkdirSync(OUT_MONSTERS, { recursive: true });
  fs.mkdirSync(OUT_ICONS, { recursive: true });

  const meta = await sharp(inputPngPath).metadata();
  const fullW = meta.width;
  const fullH = meta.height;
  if (!fullW || !fullH) throw new Error(`Invalid image dimensions for ${inputPngPath}`);

  const halfW = Math.floor(fullW / 2);
  const halfH = Math.floor(fullH / 2);
  const inset = Math.max(2, Math.floor(Math.min(halfW, halfH) * 0.015));

  // Step 1: Slice 2x2 quadrants, strip #FF00FF magenta + fringe, find bounding boxes
  const cleanedQuadrants = [];
  for (let q = 0; q < 4; q++) {
    const col = q % 2;
    const row = Math.floor(q / 2);
    const left = col * halfW + inset;
    const top = row * halfH + inset;
    const qw = halfW - inset * 2;
    const qh = halfH - inset * 2;

    const raw = await sharp(inputPngPath)
      .extract({ left, top, width: qw, height: qh })
      .ensureAlpha()
      .raw()
      .toBuffer();

    const keyed = stripMagentaAndFringe(raw, qw, qh);
    pruneTinySpecks(keyed, qw, qh);
    const bbox = findBoundingBox(keyed, qw, qh);
    if (!bbox) {
      throw new Error(`Quadrant ${q} (${FRAME_NAMES[q]}) for ${monsterId} became completely empty after keying!`);
    }
    cleanedQuadrants.push({ keyed, qw, qh, bbox });
  }

  // Step 2: Uniform scale across all 4 frames so creature scale never jumps between poses
  const maxBboxW = Math.max(...cleanedQuadrants.map((q) => q.bbox.w));
  const maxBboxH = Math.max(...cleanedQuadrants.map((q) => q.bbox.h));
  const uniformScale = Math.min(MAX_SPRITE_W / maxBboxW, MAX_SPRITE_H / maxBboxH);

  // Step 3: Downscale each frame cleanly and anchor lowest opaque pixel to exact y = 58 in 64x64 cell
  const cells = [];
  const footRows = [];

  for (let q = 0; q < 4; q++) {
    const { keyed, qw, qh, bbox } = cleanedQuadrants[q];
    const targetW = Math.max(8, Math.min(MAX_SPRITE_W, Math.round(bbox.w * uniformScale)));
    const targetH = Math.max(8, Math.min(MAX_SPRITE_H, Math.round(bbox.h * uniformScale)));

    let pipeline = sharp(keyed, { raw: { width: qw, height: qh, channels: 4 } })
      .extract({ left: bbox.minX, top: bbox.minY, width: bbox.w, height: bbox.h })
      .resize(targetW, targetH, { kernel: 'mitchell', fit: 'fill' });
    if (FRAME_FLIP_X[monsterId]?.[q]) {
      pipeline = pipeline.flop();
    }
    const resized = await pipeline.ensureAlpha().raw().toBuffer();

    applyCrispPixelCleanup(resized, targetW, targetH);

    // Find exact lowest opaque row inside resized sprite
    let lowest = findLowestOpaqueRow(resized, targetW, targetH);
    if (lowest < 0) lowest = targetH - 1;

    // Place onto 64x64 cell so lowest opaque row lands on TARGET_FOOT_Y (58)
    const cellBuf = Buffer.alloc(CELL * CELL * 4);
    const offsetX = Math.floor((CELL - targetW) / 2);
    const offsetY = TARGET_FOOT_Y - lowest;

    for (let sy = 0; sy < targetH; sy++) {
      const dy = sy + offsetY;
      if (dy < 0 || dy >= CELL) continue;
      for (let sx = 0; sx < targetW; sx++) {
        const dx = sx + offsetX;
        if (dx < 0 || dx >= CELL) continue;
        const si = (sy * targetW + sx) * 4;
        if (resized[si + 3] === 0) continue;
        const di = (dy * CELL + dx) * 4;
        cellBuf[di] = resized[si];
        cellBuf[di + 1] = resized[si + 1];
        cellBuf[di + 2] = resized[si + 2];
        cellBuf[di + 3] = 255;
      }
    }

    const verifiedFootY = findLowestOpaqueRow(cellBuf, CELL, CELL);
    footRows.push(verifiedFootY);
    cells.push(cellBuf);
  }

  // Step 4: Pack 2x2 lossless WebP atlas with 2px outer/inner padding (136x136)
  const atlasSize = PAD * 4 + CELL * 2; // 2 + 64 + 4 + 64 + 2 = 136
  const coords = [
    [PAD, PAD],
    [PAD * 3 + CELL, PAD],
    [PAD, PAD * 3 + CELL],
    [PAD * 3 + CELL, PAD * 3 + CELL],
  ];

  const atlasBuf = Buffer.alloc(atlasSize * atlasSize * 4);
  for (let q = 0; q < 4; q++) {
    const [ax, ay] = coords[q];
    const cell = cells[q];
    for (let y = 0; y < CELL; y++) {
      for (let x = 0; x < CELL; x++) {
        const si = (y * CELL + x) * 4;
        const di = ((ay + y) * atlasSize + (ax + x)) * 4;
        atlasBuf[di] = cell[si];
        atlasBuf[di + 1] = cell[si + 1];
        atlasBuf[di + 2] = cell[si + 2];
        atlasBuf[di + 3] = cell[si + 3];
      }
    }
  }

  const webpPath = path.join(OUT_MONSTERS, `${monsterId}.webp`);

  await sharp(atlasBuf, { raw: { width: atlasSize, height: atlasSize, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(webpPath);

  // Clean up any legacy on-disk _pristine duplicates (v2.0 uses runtime canvas Pristine remapping!)
  for (const stale of [`${monsterId}_pristine.webp`, `${monsterId}_pristine.json`]) {
    const p = path.join(OUT_MONSTERS, stale);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  // Phaser 3 JSON Hash Atlas
  const buildAtlasJson = (imageFile) => {
    const frames = {};
    for (let q = 0; q < 4; q++) {
      const [ax, ay] = coords[q];
      frames[FRAME_NAMES[q]] = {
        frame: { x: ax, y: ay, w: CELL, h: CELL },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL },
        sourceSize: { w: CELL, h: CELL },
        pivot: { x: 0.5, y: TARGET_FOOT_Y / CELL },
      };
    }
    return {
      frames,
      meta: {
        app: 'glyphkin-build-sprites',
        version: '2.0',
        image: imageFile,
        format: 'RGBA8888',
        size: { w: atlasSize, h: atlasSize },
        scale: '1',
        footBaselineY: TARGET_FOOT_Y,
      },
    };
  };

  fs.writeFileSync(
    path.join(OUT_MONSTERS, `${monsterId}.json`),
    JSON.stringify(buildAtlasJson(`${monsterId}.webp`), null, 2) + '\n'
  );

  // Step 5: 48x48 Lexidex icon & solid dark silhouette (from idle frame)
  const idleCell = cells[0];
  const idleBbox = findBoundingBox(idleCell, CELL, CELL) ?? { minX: 0, minY: 0, w: CELL, h: CELL };
  const iconInner = 42;
  const iconScale = Math.min(iconInner / idleBbox.w, iconInner / idleBbox.h);
  const iw = Math.max(4, Math.round(idleBbox.w * iconScale));
  const ih = Math.max(4, Math.round(idleBbox.h * iconScale));

  const iconResized = await sharp(idleCell, { raw: { width: CELL, height: CELL, channels: 4 } })
    .extract({ left: idleBbox.minX, top: idleBbox.minY, width: idleBbox.w, height: idleBbox.h })
    .resize(iw, ih, { kernel: 'nearest', fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const icon48 = Buffer.alloc(48 * 48 * 4);
  const iox = Math.floor((48 - iw) / 2);
  const ioy = Math.floor((48 - ih) / 2);
  for (let y = 0; y < ih; y++) {
    for (let x = 0; x < iw; x++) {
      const si = (y * iw + x) * 4;
      if (iconResized[si + 3] < 128) continue;
      const di = ((y + ioy) * 48 + (x + iox)) * 4;
      icon48[di] = iconResized[si];
      icon48[di + 1] = iconResized[si + 1];
      icon48[di + 2] = iconResized[si + 2];
      icon48[di + 3] = 255;
    }
  }

  const sil48 = createSilhouetteBuffer(icon48, 48, 48);

  await sharp(icon48, { raw: { width: 48, height: 48, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(path.join(OUT_ICONS, `${monsterId}.webp`));

  await sharp(sil48, { raw: { width: 48, height: 48, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(path.join(OUT_ICONS, `${monsterId}_sil.webp`));

  const sizeKb = (fs.statSync(webpPath).size / 1024).toFixed(1);
  return { monsterId, footRows, sizeKb: Number(sizeKb), webpPath };
}

async function main() {
  const args = process.argv.slice(2);
  const onlyIds = new Set();
  for (const a of args) {
    if (a.startsWith('--ids=')) {
      for (const id of a.slice(6).split(',')) {
        if (id.trim()) onlyIds.add(id.trim());
      }
    } else if (!a.startsWith('-')) {
      onlyIds.add(a.trim());
    }
  }

  if (!fs.existsSync(RAW_DIR)) {
    console.log(`No raw directory yet at ${RAW_DIR}`);
    return;
  }

  const monsters = fs.existsSync(MONSTERS_JSON)
    ? JSON.parse(fs.readFileSync(MONSTERS_JSON, 'utf8'))
    : [];
  const elementById = new Map(monsters.map((m) => [m.id, m.element]));

  const files = fs
    .readdirSync(RAW_DIR)
    .filter((f) => /\.(png|webp|jpg|jpeg)$/i.test(f))
    .sort();

  const results = [];
  for (const file of files) {
    const monsterId = path.parse(file).name;
    if (onlyIds.size > 0 && !onlyIds.has(monsterId)) continue;
    const element = elementById.get(monsterId) ?? 'Ember';
    const res = await compileMonsterSprite(path.join(RAW_DIR, file), monsterId, element);
    const ok = res.footRows.every((r) => r === TARGET_FOOT_Y);
    console.log(
      `[build-sprites] ${res.monsterId}: footRows=[${res.footRows.join(',')}] (${ok ? 'OK y=58' : 'WARN'}) atlas=${res.sizeKb} KB`
    );
    results.push(res);
  }

  // Write compiled manifest for sprite-bench.html
  const manifestPath = path.join(OUT_MONSTERS, 'compiled-manifest.json');
  const existingIds = fs
    .readdirSync(OUT_MONSTERS)
    .filter((f) => /^gk_\d{3}\.webp$/.test(f))
    .map((f) => f.replace('.webp', ''))
    .sort();
  const manifest = existingIds.map((id) => {
    const m = monsters.find((x) => x.id === id);
    return {
      id,
      name: m?.name ?? id,
      element: m?.element ?? 'Ember',
      glyph: m?.glyph ?? '?',
      isStarter: Boolean(m?.isStarter),
      isBoss: Boolean(m?.isBoss),
    };
  });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`[build-sprites] Compiled ${results.length} sprite sheets. Manifest lists ${manifest.length} monsters.`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
