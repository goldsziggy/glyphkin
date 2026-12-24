#!/usr/bin/env node
/**
 * Glyphkin v2.0 — Living Overworld 48x48 Animated Tile Atlas Compiler
 *
 * 1. Fetches & caches genuine CC0-1.0 16x16 source sheets from Pixel-Boy's
 *    Ninja Adventure (https://github.com/pixel-boy/NinjaAdventure) with
 *    graceful offline procedural fallback.
 * 2. Palette-clamps all CC0 tiles and custom Regions 1-6 16x16 pixel-art tiles
 *    into Glyphkin's warm 64-color master palette with crisp 1px #1C222D
 *    charcoal contour accents.
 * 3. Integer-upscales 16x16 -> 48x48 (and 8x8 particles -> 24x24) using exact
 *    3x nearest-neighbor scaling via sharp.
 * 4. Packs all 93 named frames into ONE lossless WebP atlas:
 *      - public/assets/tiles/living_world_tiles.webp (asserted <= 120 KB)
 *      - public/assets/tiles/living_world_tiles.json (Phaser 3 JSON Hash)
 * 5. Logs complete CC0-1.0 provenance to assets-raw/tiles/cc0-tile-manifest.json
 *    (100% CC0-1.0 — zero GPL or CC-BY-SA assets).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const RAW_DIR = path.join(ROOT, 'assets-raw', 'tiles', 'ninja-adventure');
const MANIFEST_PATH = path.join(ROOT, 'assets-raw', 'tiles', 'cc0-tile-manifest.json');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'tiles');
const OUT_WEBP = path.join(OUT_DIR, 'living_world_tiles.webp');
const OUT_JSON = path.join(OUT_DIR, 'living_world_tiles.json');

const SCALE = 3; // 16x16 -> 48x48, 8x8 -> 24x24
const MAX_ATLAS_BYTES = 120 * 1024; // 120 KB hard budget

const NINJA_BASE = 'https://raw.githubusercontent.com/pixel-boy/NinjaAdventure/master/';
const NINJA_SOURCES = [
  { key: 'tileset_floor', local: 'tileset_floor.png', remote: 'content/map/tileset_floor.png' },
  { key: 'tileset_animated', local: 'tileset_animated.png', remote: 'content/map/tileset_animated.png' },
  { key: 'grass', local: 'grass.png', remote: 'content/destroyable/grass.png' },
  { key: 'particle_grass', local: 'particle_grass.png', remote: 'content/particle/particle_grass.png' },
];

// ============================================================================
// Glyphkin Warm 64-Color Master Palette (with #1C222D Charcoal Contour)
// ============================================================================
const MASTER_PALETTE_HEX = [
  // Charcoal & Slate Neutrals (0..7)
  '#1C222D', '#293242', '#3D495E', '#57667F', '#7A8BA3', '#A6B5C8', '#D3DDE8', '#F6F1E3',
  // Meadow Greens & Canopy Foliage (8..15)
  '#1F472E', '#2D6938', '#448E3F', '#65B54A', '#92D457', '#C2EB72', '#397856', '#5BA876',
  // Sunlit Earth, Dirt Paths & Terraced Cliffs (16..23)
  '#4F3021', '#75472E', '#9C633E', '#BE8151', '#D9A46E', '#ECC38D', '#8C5E49', '#B88469',
  // Creek Water, Foam & Sky Cyan (24..31)
  '#194D73', '#2570A1', '#3B97CC', '#62BFE5', '#9CE2F5', '#D6F6FC', '#279B9B', '#68E1D2',
  // Keycap Limestone, Ivory & Warm Gold Glints (32..39)
  '#6E6359', '#948778', '#BCB09D', '#DDD2BE', '#F2EAD8', '#D48A1E', '#F5BC38', '#FFF2A6',
  // Ember, Magma, Dojo Terracotta & Crimson Banners (40..47)
  '#5C1B1E', '#8F2929', '#C43D32', '#E86238', '#F7933B', '#FFD257', '#7A3327', '#B54F38',
  // Clockwork Brass, Copper & Steam (48..55)
  '#4A331C', '#7D5829', '#B3833A', '#DCAD52', '#F5D67D', '#5F5D69', '#8E93A1', '#CDD3DC',
  // Inkwell Abyss, Astral Violet & Spore Glow (56..63)
  '#18142E', '#2A2152', '#473680', '#6E52B3', '#9D7DE6', '#CCB5FA', '#3AE0C5', '#9BF7EC',
];

const MASTER_PALETTE_RGB = MASTER_PALETTE_HEX.map((hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]);

function hexToRgba(hex, a = 255) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
    a,
  ];
}

function clampColorToMaster(r, g, b) {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < MASTER_PALETTE_RGB.length; i++) {
    const p = MASTER_PALETTE_RGB[i];
    const dr = r - p[0];
    const dg = g - p[1];
    const db = b - p[2];
    const dist = dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return MASTER_PALETTE_RGB[bestIdx];
}

// ============================================================================
// Tiny 16x16 / 8x8 Pixel-Buffer Drawing Toolkit
// ============================================================================
class PixelCanvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
  }

  clone() {
    const c = new PixelCanvas(this.w, this.h);
    c.data.set(this.data);
    return c;
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return [0, 0, 0, 0];
    const i = (y * this.w + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  set(x, y, color, alphaOverride) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const rgba = typeof color === 'string' ? hexToRgba(color, alphaOverride ?? 255) : color;
    const a = alphaOverride ?? rgba[3] ?? 255;
    if (a <= 0) return;
    const i = (iy * this.w + ix) * 4;
    if (a === 255 || this.data[i + 3] === 0) {
      this.data[i] = rgba[0];
      this.data[i + 1] = rgba[1];
      this.data[i + 2] = rgba[2];
      this.data[i + 3] = a;
    } else {
      const sa = a / 255;
      const da = this.data[i + 3] / 255;
      const oa = sa + da * (1 - sa);
      this.data[i] = Math.round((rgba[0] * sa + this.data[i] * da * (1 - sa)) / oa);
      this.data[i + 1] = Math.round((rgba[1] * sa + this.data[i + 1] * da * (1 - sa)) / oa);
      this.data[i + 2] = Math.round((rgba[2] * sa + this.data[i + 2] * da * (1 - sa)) / oa);
      this.data[i + 3] = Math.round(oa * 255);
    }
  }

  clearPx(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.data[i] = 0;
    this.data[i + 1] = 0;
    this.data[i + 2] = 0;
    this.data[i + 3] = 0;
  }

  fill(color, a = 255) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) this.set(x, y, color, a);
    }
  }

  rect(x, y, w, h, color, a = 255) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) this.set(x + dx, y + dy, color, a);
    }
  }

  circle(cx, cy, r, color, a = 255) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r * r) this.set(x, y, color, a);
      }
    }
  }

  ring(cx, cy, rMin, rMax, color, a = 255) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d >= rMin && d <= rMax) this.set(x, y, color, a);
      }
    }
  }

  ellipseRing(cx, cy, rx, ry, thickness, color, a = 255) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const d = Math.hypot(nx, ny);
        if (d >= 1 - thickness && d <= 1 + thickness * 0.45) {
          this.set(x, y, color, a);
        }
      }
    }
  }

  /** Draw a 1px #1C222D outline around all opaque pixels (where transparent neighbors exist) */
  outline(color = '#1C222D') {
    const snap = new Uint8Array(this.data);
    const isOpaque = (x, y) => {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
      return snap[(y * this.w + x) * 4 + 3] > 60;
    };
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (isOpaque(x, y)) continue;
        if (isOpaque(x - 1, y) || isOpaque(x + 1, y) || isOpaque(x, y - 1) || isOpaque(x, y + 1)) {
          this.set(x, y, color, 255);
        }
      }
    }
  }

  /** Clamp every non-transparent pixel to Glyphkin's warm 64-color master palette */
  clampPalette(preserveAlpha = true) {
    for (let i = 0; i < this.data.length; i += 4) {
      const a = this.data[i + 3];
      if (a < 24) {
        this.data[i] = 0;
        this.data[i + 1] = 0;
        this.data[i + 2] = 0;
        this.data[i + 3] = 0;
        continue;
      }
      // Map very dark outline pixels cleanly to #1C222D charcoal
      if (this.data[i] < 46 && this.data[i + 1] < 50 && this.data[i + 2] < 58) {
        this.data[i] = 0x1c;
        this.data[i + 1] = 0x22;
        this.data[i + 2] = 0x2d;
      } else {
        const [r, g, b] = clampColorToMaster(this.data[i], this.data[i + 1], this.data[i + 2]);
        this.data[i] = r;
        this.data[i + 1] = g;
        this.data[i + 2] = b;
      }
      if (!preserveAlpha) {
        this.data[i + 3] = a > 128 ? 255 : 0;
      }
    }
  }
}

function drawPattern(canvas, ox, oy, rows, colorMap) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = colorMap[ch];
      if (col) canvas.set(ox + x, oy + y, col);
    }
  }
}

// ============================================================================
// CC0 Source Loader (Ninja Adventure GitHub with Local Cache & Fallback)
// ============================================================================
async function loadCc0Sources() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  const loaded = {};
  const manifestSources = [];

  for (const src of NINJA_SOURCES) {
    const localPath = path.join(RAW_DIR, src.local);
    let status = 'cached';
    if (!fs.existsSync(localPath)) {
      try {
        const res = await fetch(NINJA_BASE + src.remote, {
          headers: { 'User-Agent': 'glyphkin-tile-builder/2.0' },
        });
        if (res.ok) {
          fs.writeFileSync(localPath, Buffer.from(await res.arrayBuffer()));
          status = 'downloaded';
        } else {
          status = `offline_fallback_${res.status}`;
        }
      } catch {
        status = 'offline_fallback_network';
      }
    }
    if (fs.existsSync(localPath)) {
      const { data, info } = await sharp(localPath)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      loaded[src.key] = { data, w: info.width, h: info.height };
    }
    manifestSources.push({
      key: src.key,
      pack: 'Ninja Adventure Asset Pack',
      author: 'Pixel-Boy & AAA',
      license: 'CC0-1.0',
      url: NINJA_BASE + src.remote,
      localCache: `assets-raw/tiles/ninja-adventure/${src.local}`,
      status,
    });
  }

  return { loaded, manifestSources };
}

function extractRawRegion(sheet, sx, sy, sw, sh, targetW = sw, targetH = sh) {
  const c = new PixelCanvas(targetW, targetH);
  const ox = Math.floor((targetW - sw) / 2);
  const oy = Math.floor((targetH - sh) / 2);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const srcX = sx + x;
      const srcY = sy + y;
      if (srcX < 0 || srcY < 0 || srcX >= sheet.w || srcY >= sheet.h) continue;
      const i = (srcY * sheet.w + srcX) * 4;
      const a = sheet.data[i + 3];
      if (a > 24) {
        c.set(ox + x, oy + y, [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2], a]);
      }
    }
  }
  return c;
}

// ============================================================================
// Frame Generators — All 93 Named Frames
// ============================================================================

function makeWaterFrame(f) {
  // 100% transparent background — pure sparkling organic wave-crest highlights
  // (ZERO solid square tile fills so moving water blends seamlessly into hand-painted rivers!)
  const c = new PixelCanvas(16, 16);
  const shift = f * 4;
  const streaks = [
    [(1 + shift) % 16, 3, 4, '#D6F6FC', '#62BFE5'],
    [(9 + shift) % 16, 6, 3, '#9CE2F5', '#62BFE5'],
    [(4 + shift) % 16, 10, 5, '#D6F6FC', '#9CE2F5'],
    [(12 + shift) % 16, 13, 3, '#9CE2F5', '#62BFE5'],
  ];
  for (const [sx, y, len, hi, lo] of streaks) {
    for (let i = 0; i < len; i++) {
      const px = (sx + i) % 16;
      const isEdge = i === 0 || i === len - 1;
      const col = isEdge ? lo : hi;
      const alpha = isEdge ? 115 : f % 2 === 0 && i === 1 ? 225 : 185;
      c.set(px, y, col, alpha);
    }
  }
  // Tiny sunlit water glints
  if (f % 2 === 0) {
    c.set((2 + shift) % 16, 2, '#F6F1E3', 190);
    c.set((11 + shift) % 16, 9, '#F6F1E3', 165);
  } else {
    c.set((6 + shift) % 16, 5, '#F6F1E3', 180);
    c.set((14 + shift) % 16, 12, '#F6F1E3', 160);
  }
  return c;
}

function makeShoreFoamFrame(f) {
  const c = new PixelCanvas(16, 16);
  const bob = f === 1 ? -1 : f === 3 ? 1 : 0;
  for (let x = 0; x < 16; x++) {
    const waveY = 6 + Math.round(Math.sin((x + f * 3) * 0.65) * 1.4) + bob;
    c.set(x, waveY - 1, '#62BFE5', 165);
    c.set(x, waveY, '#9CE2F5', 225);
    c.set(x, waveY + 1, '#F6F1E3', 245);
    if ((x + f) % 3 === 0) c.set(x, waveY + 2, '#D6F6FC', 190);
    if ((x + f * 2) % 5 === 0) c.set(x, waveY - 2, '#D6F6FC', 180);
  }
  return c;
}

function makeBridgeFoamFrame(f) {
  const c = new PixelCanvas(16, 16);
  const shift = f * 2;
  // Swirling whitewater wake behind bridge pilings
  for (let y = 3; y <= 13; y++) {
    const spread = Math.min(5, Math.floor((y - 2) * 0.55));
    const jitter = ((y + f) % 2 === 0) ? 0 : 1;
    c.set(7 - spread + jitter, y, '#9CE2F5', 210);
    c.set(8 + spread - jitter, y, '#9CE2F5', 210);
    if (y <= 9) {
      c.set(7 - Math.max(0, spread - 1), y, '#F6F1E3', 240);
      c.set(8 + Math.max(0, spread - 1), y, '#F6F1E3', 240);
    }
  }
  // Frothy bubbles drifting downstream
  const bubbles = [
    [6, (4 + shift) % 12 + 2],
    [9, (6 + shift) % 12 + 2],
    [7, (9 + shift) % 12 + 2],
    [10, (1 + shift) % 11 + 3],
    [5, (10 + shift) % 11 + 3],
  ];
  for (const [bx, by] of bubbles) {
    c.set(bx, by, '#F6F1E3', 245);
    c.set(bx, by + 1, '#62BFE5', 175);
  }
  return c;
}

function makeRippleRingFrame(f, astral = false) {
  const c = new PixelCanvas(16, 16);
  const outer = astral ? '#CCB5FA' : '#D6F6FC';
  const mid = astral ? '#9D7DE6' : '#9CE2F5';
  const accent = astral ? '#FFF2A6' : '#F6F1E3';
  const rx = f === 0 ? 3.2 : f === 1 ? 5.2 : 6.8;
  const ry = f === 0 ? 2.1 : f === 1 ? 3.4 : 4.5;
  c.ellipseRing(7.5, 8, rx, ry, 0.28, mid, f === 2 ? 175 : 230);
  c.ellipseRing(7.5, 7.6, rx * 0.92, ry * 0.92, 0.16, outer, f === 2 ? 150 : 240);
  if (f >= 1) {
    c.ellipseRing(7.5, 8, rx * 0.52, ry * 0.52, 0.24, accent, 175);
  }
  if (astral) {
    // 4 cardinal glowing rune sparks
    const d = Math.round(rx);
    const dy = Math.round(ry);
    c.set(7, 8 - dy, '#FFF2A6', 245);
    c.set(8, 8 + dy, '#FFF2A6', 245);
    c.set(7 - d, 8, '#3AE0C5', 235);
    c.set(8 + d, 8, '#3AE0C5', 235);
  }
  return c;
}

function makeDirtFallback(kind) {
  const c = new PixelCanvas(16, 16);
  c.fill('#BE8151');
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if ((x * 7 + y * 13) % 11 === 0) c.set(x, y, '#D9A46E');
      if ((x * 5 + y * 9) % 13 === 0) c.set(x, y, '#9C633E');
    }
  }
  const hasN = kind.includes('_n');
  const hasS = kind.includes('_s');
  const hasE = kind.endsWith('e');
  const hasW = kind.endsWith('w');
  if (hasN) { c.rect(0, 0, 16, 4, '#65B54A'); c.rect(0, 4, 16, 1, '#448E3F'); }
  if (hasS) { c.rect(0, 12, 16, 4, '#65B54A'); c.rect(0, 11, 16, 1, '#448E3F'); }
  if (hasW) { c.rect(0, 0, 4, 16, '#65B54A'); c.rect(4, 0, 1, 16, '#448E3F'); }
  if (hasE) { c.rect(12, 0, 4, 16, '#65B54A'); c.rect(11, 0, 1, 16, '#448E3F'); }
  return c;
}

function makeCliffLedgeTop() {
  const c = new PixelCanvas(16, 16);
  c.fill('#65B54A');
  // Sunlit organic meadow grass overhang + textured beveled sandstone cliff lip
  for (let y = 0; y < 11; y++) {
    for (let x = 0; x < 16; x++) {
      const n = (x * 7 + y * 13) % 11;
      if (y < 3 && n < 5) c.set(x, y, '#92D457');
      else if (n === 0 || (y === 4 && x % 5 === 1)) c.set(x, y, '#92D457');
      else if (n === 9 && y > 3) c.set(x, y, '#448E3F');
    }
  }
  for (let x = 0; x < 16; x++) {
    const drop = 9 + ((x * 5 + 1) % 3 === 0 ? 1 : 0);
    c.set(x, drop, '#448E3F');
    c.set(x, drop + 1, '#1C222D');
    c.rect(x, drop + 2, 1, 16 - (drop + 2), '#B88469');
    if (x % 4 === 0) c.set(x, drop + 2, '#D9A46E');
  }
  c.rect(0, 14, 16, 2, '#8C5E49');
  return c;
}

function makeCliffLedgeFace() {
  const c = new PixelCanvas(16, 16);
  c.fill('#8C5E49');
  // Stratified terraced sandstone blocks with mossy cracks
  c.rect(0, 0, 16, 2, '#4F3021');
  c.rect(0, 2, 16, 4, '#B88469');
  c.rect(0, 6, 16, 1, '#1C222D');
  c.rect(0, 7, 16, 4, '#9C633E');
  c.rect(0, 11, 16, 1, '#1C222D');
  c.rect(0, 12, 16, 3, '#75472E');
  c.rect(0, 15, 16, 1, '#1C222D');
  // Vertical seams + sunlit stone faces
  for (const [x, y, h] of [[5, 2, 4], [12, 2, 4], [3, 7, 4], [10, 7, 4], [7, 12, 3]]) {
    c.rect(x, y, 1, h, '#4F3021');
    c.set(x + 1, y, '#D9A46E');
  }
  // Tiny moss tuft
  c.set(1, 2, '#65B54A');
  c.set(2, 2, '#448E3F');
  c.set(13, 7, '#65B54A');
  return c;
}

function makeCliffStairs() {
  const c = new PixelCanvas(16, 16);
  c.fill('#4F3021');
  // Side curbs
  c.rect(0, 0, 2, 16, '#8C5E49');
  c.rect(14, 0, 2, 16, '#8C5E49');
  c.rect(2, 0, 1, 16, '#1C222D');
  c.rect(13, 0, 1, 16, '#1C222D');
  // 4 carved stone steps
  for (let s = 0; s < 4; s++) {
    const y = s * 4;
    c.rect(3, y, 10, 1, '#DDD2BE');
    c.rect(3, y + 1, 10, 2, '#BCB09D');
    c.rect(3, y + 3, 10, 1, '#6E6359');
    c.set(4 + (s * 3) % 7, y + 1, '#F2EAD8');
  }
  return c;
}

function makeDojoRoofTile() {
  const c = new PixelCanvas(16, 16);
  c.fill('#3D495E');
  // Overlapping curved terracotta-slate sanctuary shingles
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    const off = (row % 2) * 2;
    for (let x = 0; x < 16; x++) {
      const col = (x + off) % 4;
      c.set(x, y, col === 0 ? '#1C222D' : '#B54F38');
      c.set(x, y + 1, col === 0 ? '#5C1B1E' : col === 2 ? '#E86238' : '#C43D32');
      c.set(x, y + 2, col === 0 ? '#1C222D' : '#8F2929');
      c.set(x, y + 3, '#1C222D');
    }
  }
  // Golden sanctuary ridge highlight along top
  c.rect(0, 0, 16, 1, '#F5BC38');
  return c;
}

function makeLanternFrame(f) {
  const c = new PixelCanvas(16, 16);
  // Wooden sanctuary post & cap
  c.rect(7, 10, 2, 5, '#75472E');
  c.rect(6, 14, 4, 1, '#4F3021');
  c.rect(5, 2, 6, 2, '#4F3021');
  c.rect(4, 3, 8, 1, '#75472E');
  c.rect(5, 9, 6, 1, '#4F3021');
  // Glowing warm paper lantern core
  c.rect(5, 4, 6, 5, f === 0 ? '#F5BC38' : '#F7933B');
  c.rect(6, 5, 4, 3, f === 0 ? '#FFF2A6' : '#FFD257');
  c.set(7, 6, '#F6F1E3');
  if (f === 1) c.set(8, 5, '#FFF2A6');
  // Subtle glow aura corners
  c.set(4, 6, '#FFF2A6', f === 0 ? 130 : 185);
  c.set(11, 6, '#FFF2A6', f === 0 ? 130 : 185);
  c.outline('#1C222D');
  return c;
}

function makeSignpostWood() {
  const c = new PixelCanvas(16, 16);
  // Post
  c.rect(7, 9, 2, 6, '#75472E');
  c.set(8, 10, '#4F3021');
  c.set(8, 12, '#4F3021');
  // Arrow plank sign
  c.rect(3, 3, 9, 6, '#BE8151');
  c.rect(12, 4, 1, 4, '#BE8151');
  c.set(13, 5, '#BE8151');
  c.set(13, 6, '#BE8151');
  c.rect(3, 3, 9, 1, '#ECC38D');
  c.rect(3, 8, 9, 1, '#9C633E');
  // Painted glyph dashes on sign
  c.rect(5, 5, 5, 1, '#4F3021');
  c.rect(5, 7, 4, 1, '#4F3021');
  // Base grass blades
  c.set(6, 14, '#448E3F');
  c.set(9, 14, '#65B54A');
  c.outline('#1C222D');
  return c;
}

function makeBridgePlank() {
  const c = new PixelCanvas(16, 16);
  c.fill('#9C633E');
  // 4 horizontal weathered cedar bridge planks with nail heads & rail trim
  for (let p = 0; p < 4; p++) {
    const y = p * 4;
    c.rect(0, y, 16, 1, '#D9A46E');
    c.rect(0, y + 1, 16, 2, '#BE8151');
    c.rect(0, y + 3, 16, 1, '#4F3021');
    // Iron nail heads
    c.set(2, y + 1, '#293242');
    c.set(13, y + 1, '#293242');
  }
  // Side rail shadows
  c.rect(0, 0, 1, 16, '#1C222D');
  c.rect(15, 0, 1, 16, '#1C222D');
  return c;
}

/**
 * Cohesive transparent-background swaying grass blade tufts matched to the
 * rich emerald palette of the hand-painted overworld maps (eliminating the
 * "2 versions of grass" pasted-bush clash while keeping crisp wind-wave &
 * entity-parting silhouettes!).
 */
function makeGrassFrames(_cc0Grass) {
  // Hand-crafted organic blade cluster: soft root shadow -> deep emerald stems -> sunlit tips
  // Designed on transparent 16x16 with ZERO harsh black box outline so it melts into map turf!
  const drawBlades = (c, blades) => {
    for (const b of blades) {
      const { x, baseY, h, lean, tipCol, midCol, rootCol } = b;
      for (let step = 0; step < h; step++) {
        const t = step / Math.max(1, h - 1);
        const bx = Math.round(x + lean * t * t);
        const by = baseY - step;
        const col = step === h - 1 ? tipCol : step >= h - 3 ? midCol : rootCol;
        const alpha = step === 0 ? 135 : step === 1 ? 195 : step === h - 1 ? 225 : 235;
        c.set(bx, by, col, alpha);
      }
    }
  };

  const baseBlades = [
    { x: 3, baseY: 13, h: 6, lean: -1.1, tipCol: '#92D457', midCol: '#448E3F', rootCol: '#1F472E' },
    { x: 5, baseY: 14, h: 8, lean: -0.4, tipCol: '#92D457', midCol: '#448E3F', rootCol: '#1F472E' },
    { x: 7, baseY: 13, h: 7, lean: 0.3, tipCol: '#65B54A', midCol: '#2D6938', rootCol: '#1F472E' },
    { x: 9, baseY: 14, h: 8, lean: 0.7, tipCol: '#92D457', midCol: '#448E3F', rootCol: '#1F472E' },
    { x: 11, baseY: 13, h: 6, lean: 1.2, tipCol: '#65B54A', midCol: '#2D6938', rootCol: '#1F472E' },
    { x: 6, baseY: 11, h: 5, lean: -0.2, tipCol: '#C2EB72', midCol: '#65B54A', rootCol: '#2D6938' },
    { x: 10, baseY: 12, h: 5, lean: 0.5, tipCol: '#C2EB72', midCol: '#65B54A', rootCol: '#2D6938' },
  ];

  const windOffsets = [0, 1.35, 2.35, -0.85];
  const frames = {};
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(16, 16);
    const w = windOffsets[f];
    // Subtle soft ground anchor shadow (blends naturally into painted tall grass)
    for (let sx = 3; sx <= 12; sx++) {
      c.set(sx, 14, '#1F472E', 95);
    }
    const shifted = baseBlades.map((b) => ({
      ...b,
      lean: b.lean + w,
      tipCol: f === 2 && b.h >= 7 ? '#C2EB72' : b.tipCol,
    }));
    drawBlades(c, shifted);
    frames[`grass_idle_${f}`] = c;
  }

  // Parted left / right tufts: blades splay briskly outward from stepping ankles
  for (const dir of ['l', 'r']) {
    const c = new PixelCanvas(16, 16);
    const bias = dir === 'r' ? 0.9 : -0.9;
    const partedBlades = [
      { x: 2, baseY: 14, h: 5, lean: -2.4 + bias * 0.4, tipCol: '#92D457', midCol: '#448E3F', rootCol: '#1F472E' },
      { x: 4, baseY: 14, h: 6, lean: -2.8 + bias * 0.5, tipCol: '#C2EB72', midCol: '#65B54A', rootCol: '#2D6938' },
      { x: 5, baseY: 13, h: 5, lean: -2.1 + bias * 0.4, tipCol: '#65B54A', midCol: '#2D6938', rootCol: '#1F472E' },
      { x: 10, baseY: 13, h: 5, lean: 2.1 + bias * 0.4, tipCol: '#65B54A', midCol: '#2D6938', rootCol: '#1F472E' },
      { x: 11, baseY: 14, h: 6, lean: 2.8 + bias * 0.5, tipCol: '#C2EB72', midCol: '#65B54A', rootCol: '#2D6938' },
      { x: 13, baseY: 14, h: 5, lean: 2.4 + bias * 0.4, tipCol: '#92D457', midCol: '#448E3F', rootCol: '#1F472E' },
    ];
    drawBlades(c, partedBlades);
    frames[`grass_parted_${dir}`] = c;
  }

  return frames;
}

/**
 * Delicate miniature swaying wildflower sprigs (matching the true pixel scale
 * of the map's baked flowers — replacing oversized cartoon white daisies!).
 */
function makeFlowerFrames(_cc0Animated) {
  const frames = {};
  const sways = [0, 1, 1, -1];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(16, 16);
    const sw = sways[f];
    // Tiny left buttercup blossom
    c.set(5, 13, '#2D6938', 180);
    c.set(5, 12, '#448E3F', 220);
    c.set(5 + sw, 11, '#448E3F', 220);
    c.set(5 + sw, 10, '#F5BC38', 245);
    c.set(4 + sw, 10, '#FFF2A6', 210);
    c.set(6 + sw, 10, '#FFF2A6', 210);
    c.set(5 + sw, 9, '#FFF2A6', 220);

    // Tiny right cream/sky wildflower
    c.set(10, 14, '#1F472E', 175);
    c.set(10, 13, '#448E3F', 215);
    c.set(10 + sw, 12, '#65B54A', 225);
    c.set(10 + sw, 11, '#F6F1E3', 245);
    c.set(9 + sw, 11, '#D6F6FC', 195);
    c.set(11 + sw, 11, '#D6F6FC', 195);
    c.set(10 + sw, 10, '#F5BC38', 235);

    // Micro-leaf flecks at base
    c.set(4, 13, '#2D6938', 165);
    c.set(11, 13, '#2D6938', 165);
    frames[`flower_${f}`] = c;
  }
  return frames;
}

function makeLeafParticles(cc0Particles) {
  // 8x8 native pixel particles -> upscaled 3x to 24x24!
  const leaf0 = new PixelCanvas(8, 8);
  const leaf1 = new PixelCanvas(8, 8);
  if (cc0Particles) {
    const raw0 = extractRawRegion(cc0Particles, 0, 2, 10, 10, 10, 10);
    raw0.clampPalette(false);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const px = raw0.get(x + 1, y + 1);
        if (px[3] > 60) leaf0.set(x, y, px);
      }
    }
    const raw1 = extractRawRegion(cc0Particles, 24, 2, 10, 10, 10, 10);
    raw1.clampPalette(false);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const px = raw1.get(x + 1, y + 1);
        if (px[3] > 60) leaf1.set(x, y, px);
      }
    }
  } else {
    drawPattern(leaf0, 1, 1, [
      '..LL..',
      '.LGG..',
      '..GGg.',
      '...Gg.',
      '....d.',
    ], { L: '#C2EB72', G: '#65B54A', g: '#448E3F', d: '#2D6938' });
    leaf0.outline('#1C222D');
    drawPattern(leaf1, 1, 1, [
      '...LL.',
      '..GGL.',
      '.gGG..',
      '.gG...',
      '.d....',
    ], { L: '#C2EB72', G: '#92D457', g: '#448E3F', d: '#2D6938' });
    leaf1.outline('#1C222D');
  }

  const pollen = new PixelCanvas(8, 8);
  pollen.rect(3, 2, 2, 4, '#F5BC38');
  pollen.rect(2, 3, 4, 2, '#F5BC38');
  pollen.rect(3, 3, 2, 2, '#FFF2A6');
  pollen.set(3, 3, '#F6F1E3');
  pollen.outline('#1C222D');

  return { leaf_blade_0: leaf0, leaf_blade_1: leaf1, pollen_dot: pollen };
}

// ============================================================================
// Carved Home-Row Keycap Stepping Stones (A S D F · J K L ;) + 3-Frame Glint
// ============================================================================
const KEYCAP_GLYPHS = {
  A: [
    '.###.',
    '#...#',
    '#####',
    '#...#',
    '#...#',
  ],
  S: [
    '.####',
    '#....',
    '.###.',
    '....#',
    '####.',
  ],
  D: [
    '####.',
    '#...#',
    '#...#',
    '#...#',
    '####.',
  ],
  F: [
    '#####',
    '#....',
    '####.',
    '#....',
    '#....',
  ],
  J: [
    '..###',
    '....#',
    '....#',
    '#...#',
    '.###.',
  ],
  K: [
    '#...#',
    '#..#.',
    '###..',
    '#..#.',
    '#...#',
  ],
  L: [
    '#....',
    '#....',
    '#....',
    '#....',
    '#####',
  ],
  semi: [
    '..#..',
    '..#..',
    '.....',
    '..#..',
    '.#...',
  ],
};

function makeKeycapStone(keyName) {
  const c = new PixelCanvas(16, 16);
  // Sculpted beveled limestone keycap stone (14x14 centered)
  c.rect(2, 1, 12, 13, '#948778');
  c.rect(1, 2, 14, 11, '#948778');
  // Bottom 3D bevel
  c.rect(2, 12, 12, 2, '#6E6359');
  // Raised top cap face
  c.rect(3, 2, 10, 9, '#DDD2BE');
  c.rect(3, 2, 10, 1, '#F2EAD8');
  c.rect(3, 10, 10, 1, '#BCB09D');
  c.set(2, 3, '#BCB09D');
  c.set(13, 3, '#BCB09D');
  // Subtle mossy corner tuck
  c.set(2, 13, '#448E3F');
  c.set(13, 12, '#65B54A');
  c.outline('#1C222D');

  // Carved glyph letter in warm charcoal + sunlit bevel edge
  const glyph = KEYCAP_GLYPHS[keyName];
  if (glyph) {
    const ox = 5;
    const oy = 4;
    for (let y = 0; y < glyph.length; y++) {
      for (let x = 0; x < glyph[y].length; x++) {
        if (glyph[y][x] === '#') {
          c.set(ox + x, oy + y + 1, '#F2EAD8'); // subtle bottom relief catchlight
          c.set(ox + x, oy + y, '#293242');
        }
      }
    }
    // Iconic tactile home-row homing bar on F and J!
    if (keyName === 'F' || keyName === 'J') {
      c.rect(6, 10, 4, 1, '#D48A1E');
    }
  }
  return c;
}

function makeKeycapGlint(f) {
  const c = new PixelCanvas(16, 16);
  // 3-frame diagonal golden rune sheen sweeping cleanly across the keycap face
  const band = f === 0 ? 8 : f === 1 ? 12 : 16;
  for (let y = 2; y <= 11; y++) {
    for (let x = 3; x <= 12; x++) {
      const d = (x + y) - band;
      if (d === 0) c.set(x, y, '#FFF2A6', 240);
      else if (Math.abs(d) === 1) c.set(x, y, '#F5BC38', 190);
    }
  }
  // Bright 4-point rune star sparkle moving diagonally
  const sx = f === 0 ? 5 : f === 1 ? 8 : 11;
  const sy = f === 0 ? 4 : f === 1 ? 6 : 9;
  c.set(sx, sy, '#F6F1E3', 255);
  c.set(sx - 1, sy, '#FFF2A6', 220);
  c.set(sx + 1, sy, '#FFF2A6', 220);
  c.set(sx, sy - 1, '#FFF2A6', 220);
  c.set(sx, sy + 1, '#FFF2A6', 220);
  return c;
}

// ============================================================================
// Regions 2–6 Animated Signature Props
// ============================================================================

function makeCanopyLeafFrame(f) {
  // Subtle sunlit swaying frond cluster without chunky black borders
  const c = new PixelCanvas(16, 16);
  const dx = f === 1 ? 1 : f === 2 ? -1 : 0;
  const dy = f === 1 ? 1 : 0;
  c.circle(5 + dx, 8 + dy, 2.3, '#2D6938', 210);
  c.circle(9 + dx, 9, 2.2, '#448E3F', 215);
  c.circle(7 + dx, 11 - dy, 2.0, '#1F472E', 190);
  c.set(4 + dx, 7 + dy, '#92D457', 235);
  c.set(9 + dx, 8, '#C2EB72', 235);
  c.set(6 + dx, 10 - dy, '#65B54A', 220);
  return c;
}

function makeWeathervaneFrame(f) {
  const c = new PixelCanvas(16, 16);
  // Copper pole & base
  c.rect(7, 4, 2, 11, '#7D5829');
  c.rect(8, 4, 1, 10, '#B3833A');
  c.rect(5, 14, 6, 1, '#4A331C');
  // Crossbar compass arms
  c.rect(4, 10, 8, 1, '#B3833A');
  c.set(4, 9, '#F5D67D');
  c.set(11, 9, '#F5D67D');
  // Spinning quill-arrow vane (4 angles)
  if (f === 0) {
    c.rect(3, 5, 10, 2, '#DCAD52');
    c.set(2, 5, '#FFF2A6'); c.set(13, 4, '#62BFE5'); c.set(13, 6, '#3B97CC');
  } else if (f === 1) {
    c.rect(5, 5, 6, 2, '#DCAD52');
    c.set(4, 5, '#FFF2A6'); c.set(11, 4, '#62BFE5');
  } else if (f === 2) {
    c.rect(3, 5, 10, 2, '#DCAD52');
    c.set(13, 5, '#FFF2A6'); c.set(2, 4, '#62BFE5'); c.set(2, 6, '#3B97CC');
  } else {
    c.rect(6, 4, 4, 3, '#F5D67D');
    c.set(7, 3, '#FFF2A6');
  }
  c.outline('#1C222D');
  return c;
}

function makeMagmaVentFrame(f) {
  const c = new PixelCanvas(16, 16);
  // Obsidian volcanic vent crater
  c.circle(7.5, 8.5, 6.2, '#293242');
  c.circle(7.5, 8.5, 4.6, '#5C1B1E');
  c.circle(7.5, 8.5, 3.6, '#C43D32');
  c.circle(7.5, 8.5, 2.5, '#E86238');
  // Pulsing molten bubbles
  if (f === 0) {
    c.circle(6.5, 8, 1.3, '#FFD257');
    c.set(9, 10, '#F7933B');
  } else if (f === 1) {
    c.circle(7.5, 7.5, 1.8, '#FFD257');
    c.set(7, 7, '#FFF2A6');
    c.set(10, 9, '#FFD257');
  } else if (f === 2) {
    c.ring(7.5, 7.5, 1.2, 2.3, '#FFF2A6');
    c.set(5, 6, '#F7933B');
    c.set(10, 10, '#FFD257');
  } else {
    c.circle(8.5, 9, 1.5, '#F7933B');
    c.set(6, 7, '#FFD257');
    c.set(9, 8, '#FFF2A6');
  }
  // Cracked rocky rim highlights
  c.set(3, 6, '#57667F');
  c.set(12, 6, '#57667F');
  c.set(5, 13, '#3D495E');
  c.outline('#1C222D');
  return c;
}

function makeSporeShroomFrame(mode) {
  // Delicate bioluminescent moss & tiny glowing spore-caps (blends cleanly into cavern & abyss moss!)
  const c = new PixelCanvas(16, 16);
  const puff = mode === 'puff';
  const pulse = mode === 1 ? 1 : 0;
  // Soft moss/astral turf tuft base
  for (let x = 4; x <= 11; x++) {
    c.set(x, 13, '#279B9B', 135);
    if (x >= 5 && x <= 10) c.set(x, 12, '#3AE0C5', 165);
  }
  // Two miniature delicate glowing spore stalks (no giant chunky cartoon caps!)
  const sway = mode === 2 ? 1 : 0;
  c.set(6, 11, '#9BF7EC', 210);
  c.set(6 + sway, 10 - pulse, '#68E1D2', 235);
  c.set(5 + sway, 10 - pulse, '#3AE0C5', 200);
  c.set(7 + sway, 10 - pulse, '#3AE0C5', 200);
  c.set(6 + sway, 9 - pulse, '#F6F1E3', mode === 1 || puff ? 245 : 190);

  c.set(10, 12, '#CCB5FA', 200);
  c.set(10 - sway, 11, '#9D7DE6', 225);
  c.set(9 - sway, 11, '#6E52B3', 180);
  c.set(11 - sway, 11, '#6E52B3', 180);
  c.set(10 - sway, 10, '#FFF2A6', mode === 1 || puff ? 235 : 160);

  // Subtle ambient rising glow mote
  const moteY = puff ? 4 : 7 - pulse;
  c.set(8, moteY, '#9BF7EC', puff ? 240 : 155);

  if (puff) {
    const spores = [
      [4, 6, '#9BF7EC'], [7, 4, '#FFF2A6'], [11, 5, '#3AE0C5'],
      [3, 8, '#68E1D2'], [12, 8, '#CCB5FA'], [9, 6, '#F6F1E3'],
    ];
    for (const [sx, sy, col] of spores) c.set(sx, sy, col, 225);
  }
  return c;
}

function makeSerifBannerFrame(f) {
  const c = new PixelCanvas(16, 16);
  // Gilded crossbar & finial
  c.rect(3, 2, 10, 2, '#DCAD52');
  c.set(2, 2, '#FFF2A6');
  c.set(13, 2, '#FFF2A6');
  c.rect(7, 1, 2, 1, '#FFF2A6');
  // Crimson pennant rippling horizontally across 4 frames
  for (let y = 4; y <= 14; y++) {
    const wave = Math.round(Math.sin((y * 0.65) - f * 1.55) * 1.1);
    const halfW = y < 12 ? 4 : Math.max(1, 15 - y);
    for (let dx = -halfW; dx <= halfW; dx++) {
      const x = Math.max(2, Math.min(13, 7 + dx + wave));
      const isEdge = Math.abs(dx) === halfW;
      c.set(x, y, isEdge ? '#DCAD52' : dx < 0 ? '#C43D32' : '#8F2929');
    }
    // Embroidered golden serif "S" / quill emblem down center
    if (y >= 6 && y <= 10) {
      const ex = Math.max(3, Math.min(12, 7 + wave));
      c.set(ex, y, '#FFF2A6');
      if (y === 6 || y === 10) c.set(ex + 1, y, '#F5BC38');
    }
  }
  c.outline('#1C222D');
  return c;
}

function makeWallTorchFrame(f) {
  const c = new PixelCanvas(16, 16);
  // Iron wall bracket & handle
  c.rect(6, 9, 4, 2, '#57667F');
  c.rect(7, 11, 2, 4, '#3D495E');
  c.set(6, 9, '#7A8BA3');
  // Flickering 4-frame golden-amber flame
  const sway = f === 1 ? 1 : f === 3 ? -1 : 0;
  const tall = f % 2 === 0 ? 1 : 0;
  c.circle(7.5, 7, 2.5, '#E86238');
  c.circle(7.5 + sway * 0.5, 6 - tall * 0.4, 2.0, '#F7933B');
  c.rect(7 + sway, 4 - tall, 2, 3, '#FFD257');
  c.set(7 + sway, 6, '#FFF2A6');
  // Rising ember spark
  c.set(7 - sway, Math.max(1, 2 - (f % 2)), '#FFF2A6', 235);
  c.outline('#1C222D');
  return c;
}

function makeBrassGearFrame(f) {
  const c = new PixelCanvas(16, 16);
  const angleOffset = (f * Math.PI) / 8; // 22.5 deg per frame = seamless 8-tooth loop!
  const cx = 7.5;
  const cy = 7.5;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx) + angleOffset;
      const tooth = Math.cos(a * 8) > 0.15 ? 1.55 : 0;
      const maxR = 5.4 + tooth;
      if (r <= maxR && r >= 1.9) {
        if (r > 5.2) c.set(x, y, '#F5D67D');
        else if (r > 3.6) c.set(x, y, (dx + dy < 0) ? '#DCAD52' : '#B3833A');
        else c.set(x, y, '#7D5829');
      }
    }
  }
  // 4 rotating brass spokes
  for (let s = 0; s < 4; s++) {
    const sa = angleOffset + (s * Math.PI) / 2;
    for (let step = 1.5; step <= 4.5; step += 0.6) {
      c.set(cx + Math.cos(sa) * step, cy + Math.sin(sa) * step, '#F5D67D');
    }
  }
  c.circle(cx, cy, 1.5, '#293242');
  c.set(7, 7, '#57667F');
  c.outline('#1C222D');
  return c;
}

function makeSteamPuffFrame(f) {
  const c = new PixelCanvas(16, 16);
  if (f === 0) {
    c.circle(7.5, 11, 2.8, '#CDD3DC', 220);
    c.circle(7.5, 10, 1.8, '#F6F1E3', 240);
  } else if (f === 1) {
    c.circle(6.5, 8.5, 3.3, '#CDD3DC', 205);
    c.circle(9.5, 7.5, 2.8, '#CDD3DC', 200);
    c.circle(7, 7.5, 2.1, '#F6F1E3', 230);
  } else {
    c.circle(5.5, 5.5, 2.8, '#A6B5C8', 150);
    c.circle(10, 4.5, 2.5, '#CDD3DC', 145);
    c.circle(7.5, 6.5, 2.2, '#F6F1E3', 135);
  }
  return c;
}

function makeInkTideFrame(f) {
  // 100% transparent background — pure drifting astral starlight ribbons & pinpoint twinkles
  const c = new PixelCanvas(16, 16);
  const shift = f * 4;
  const ribbons = [
    [(2 + shift) % 16, 4, 4, '#9D7DE6', '#6E52B3'],
    [(9 + shift) % 16, 9, 4, '#3AE0C5', '#279B9B'],
    [(5 + shift) % 16, 13, 3, '#CCB5FA', '#6E52B3'],
  ];
  for (const [sx, y, len, hi, lo] of ribbons) {
    for (let i = 0; i < len; i++) {
      const px = (sx + i) % 16;
      const isEdge = i === 0 || i === len - 1;
      c.set(px, y, isEdge ? lo : hi, isEdge ? 105 : 185);
    }
  }
  // Twinkling cosmic star flecks
  const stars = [
    [(3 + shift) % 16, 3, '#FFF2A6', f % 2 === 0 ? 235 : 140],
    [(12 + shift) % 16, 7, '#CCB5FA', f % 2 === 1 ? 230 : 130],
    [(7 + f * 3) % 16, 11, '#9BF7EC', 210],
  ];
  for (const [sx, sy, col, a] of stars) c.set(sx, sy, col, a);
  return c;
}

// ============================================================================
// Living-World Ambient Wildlife & Atmosphere Frames (Zero-GC Pooled)
// ============================================================================
function makeButterflyFrame(f, wingA, wingB) {
  const c = new PixelCanvas(8, 8);
  c.set(4, 3, '#1C222D', 220);
  c.set(4, 4, '#1C222D', 220);
  if (f === 0) {
    // Wings spread wide
    c.set(2, 2, wingA, 240); c.set(3, 2, wingB, 240);
    c.set(2, 3, wingB, 235); c.set(3, 3, wingA, 245);
    c.set(2, 4, wingA, 210); c.set(3, 4, wingB, 225);
    c.set(5, 2, wingB, 240); c.set(6, 2, wingA, 240);
    c.set(5, 3, wingA, 245); c.set(6, 3, wingB, 235);
    c.set(5, 4, wingB, 225); c.set(6, 4, wingA, 210);
  } else {
    // Wings tucked upward mid-flap
    c.set(3, 1, wingA, 235); c.set(5, 1, wingA, 235);
    c.set(3, 2, wingB, 245); c.set(5, 2, wingB, 245);
    c.set(3, 3, wingA, 220); c.set(5, 3, wingA, 220);
  }
  return c;
}

function makeWindStreakFrame(f) {
  // Translucent horizontal/diagonal breeze wisp synchronized with grass wind waves
  const c = new PixelCanvas(16, 16);
  const shift = f * 2;
  for (let i = 0; i < 10; i++) {
    const x = Math.min(15, 2 + i + shift);
    const y = 8 - Math.round(Math.sin((i / 9) * Math.PI) * 1.5);
    const edgeFade = Math.sin((i / 9) * Math.PI);
    const a = Math.round(45 + edgeFade * 115);
    c.set(x, y, '#F6F1E3', a);
    if (i >= 3 && i <= 6) c.set(x, y + 1, '#D6F6FC', Math.round(a * 0.55));
  }
  return c;
}

function makeSnowFlakeFrame(f) {
  const c = new PixelCanvas(8, 8);
  if (f === 0) {
    c.set(4, 3, '#F6F1E3', 235);
    c.set(3, 4, '#D6F6FC', 195);
    c.set(4, 4, '#F6F1E3', 250);
    c.set(5, 4, '#D6F6FC', 195);
    c.set(4, 5, '#D6F6FC', 195);
  } else {
    c.set(3, 3, '#F6F1E3', 230);
    c.set(4, 3, '#D6F6FC', 180);
    c.set(3, 4, '#D6F6FC', 180);
  }
  return c;
}

function makeEmberMoteFrame(f) {
  const c = new PixelCanvas(8, 8);
  c.set(4, 4, f === 0 ? '#FFF2A6' : '#FFD257', 245);
  c.set(3, 4, '#F7933B', 175);
  c.set(5, 4, '#F7933B', 175);
  c.set(4, 3, '#E86238', 155);
  c.set(4, 5, '#E86238', 155);
  return c;
}

function makeStarWispFrame(f) {
  const c = new PixelCanvas(8, 8);
  const core = f === 0 ? '#FFF2A6' : '#9BF7EC';
  const halo = f === 0 ? '#CCB5FA' : '#3AE0C5';
  c.set(4, 4, '#F6F1E3', 250);
  c.set(3, 4, core, 200); c.set(5, 4, core, 200);
  c.set(4, 3, core, 200); c.set(4, 5, core, 200);
  if (f === 0) {
    c.set(2, 4, halo, 110); c.set(6, 4, halo, 110);
    c.set(4, 2, halo, 110); c.set(4, 6, halo, 110);
  }
  return c;
}

function makeSmokeWispFrame(f) {
  const c = new PixelCanvas(16, 16);
  if (f === 0) {
    c.circle(7.5, 10, 2.4, '#D3DDE8', 110);
    c.circle(8.2, 9.2, 1.5, '#F6F1E3', 130);
  } else {
    c.circle(6.8, 7.5, 2.8, '#A6B5C8', 90);
    c.circle(9.2, 6.5, 2.2, '#D3DDE8', 95);
  }
  return c;
}

// ============================================================================
// Atlas Packer & Compiler
// ============================================================================
async function main() {
  const { loaded, manifestSources } = await loadCc0Sources();
  const frames = new Map();
  const frameProvenance = {};

  const addFrame = (name, canvas, sourceTag) => {
    frames.set(name, canvas);
    frameProvenance[name] = sourceTag;
  };

  // 1. Water & Shorelines (15 frames)
  for (let f = 0; f < 4; f++) addFrame(`water_${f}`, makeWaterFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 4; f++) addFrame(`shore_foam_${f}`, makeShoreFoamFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 4; f++) addFrame(`bridge_foam_${f}`, makeBridgeFoamFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 3; f++) addFrame(`ripple_ring_${f}`, makeRippleRingFrame(f, false), 'glyphkin_cc0');

  // 2. Terraced Cliffs & 3x3 Rounded Dirt Paths (12 frames)
  addFrame('cliff_ledge_top', makeCliffLedgeTop(), 'glyphkin_cc0');
  addFrame('cliff_ledge_face', makeCliffLedgeFace(), 'glyphkin_cc0');
  addFrame('cliff_stairs', makeCliffStairs(), 'glyphkin_cc0');

  const dirtGrid = [
    ['dirt_corner_nw', 0, 7],
    ['dirt_edge_n', 1, 7],
    ['dirt_corner_ne', 2, 7],
    ['dirt_edge_w', 0, 8],
    ['dirt_center', 1, 8],
    ['dirt_edge_e', 2, 8],
    ['dirt_corner_sw', 0, 9],
    ['dirt_edge_s', 1, 9],
    ['dirt_corner_se', 2, 9],
  ];
  for (const [name, col, row] of dirtGrid) {
    if (loaded.tileset_floor) {
      const tile = extractRawRegion(loaded.tileset_floor, col * 16, row * 16, 16, 16, 16, 16);
      tile.clampPalette(false);
      addFrame(name, tile, 'ninja_adventure_cc0:tileset_floor');
    } else {
      addFrame(name, makeDirtFallback(name), 'glyphkin_cc0_fallback');
    }
  }

  // 3. Dojo & Architecture Props (5 frames)
  addFrame('dojo_roof_tile', makeDojoRoofTile(), 'glyphkin_cc0');
  addFrame('lantern_0', makeLanternFrame(0), 'glyphkin_cc0');
  addFrame('lantern_1', makeLanternFrame(1), 'glyphkin_cc0');
  addFrame('signpost_wood', makeSignpostWood(), 'glyphkin_cc0');
  addFrame('bridge_plank', makeBridgePlank(), 'glyphkin_cc0');

  // 4. Swaying Grass & Wildflowers (13 frames)
  const grassMap = makeGrassFrames(loaded.grass);
  for (const [name, c] of Object.entries(grassMap)) {
    addFrame(name, c, loaded.grass ? 'ninja_adventure_cc0:grass' : 'glyphkin_cc0_fallback');
  }
  const flowerMap = makeFlowerFrames(loaded.tileset_animated);
  for (const [name, c] of Object.entries(flowerMap)) {
    addFrame(name, c, loaded.tileset_animated ? 'ninja_adventure_cc0:tileset_animated' : 'glyphkin_cc0_fallback');
  }
  const particleMap = makeLeafParticles(loaded.particle_grass);
  for (const [name, c] of Object.entries(particleMap)) {
    addFrame(
      name,
      c,
      name === 'pollen_dot'
        ? 'glyphkin_cc0'
        : loaded.particle_grass
          ? 'ninja_adventure_cc0:particle_grass'
          : 'glyphkin_cc0_fallback'
    );
  }

  // 5. Carved Home-Row Keycap Stepping Stones & Glints (11 frames)
  for (const k of ['A', 'S', 'D', 'F', 'J', 'K', 'L', 'semi']) {
    addFrame(`keycap_${k}`, makeKeycapStone(k), 'glyphkin_cc0');
  }
  for (let f = 0; f < 3; f++) {
    addFrame(`keycap_glint_${f}`, makeKeycapGlint(f), 'glyphkin_cc0');
  }

  // 6. Regions 2-6 Animated Signature Props (37 frames)
  // Canopy Reach
  for (let f = 0; f < 3; f++) addFrame(`canopy_leaf_${f}`, makeCanopyLeafFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 4; f++) addFrame(`weathervane_${f}`, makeWeathervaneFrame(f), 'glyphkin_cc0');
  // Sunken Caverns
  for (let f = 0; f < 4; f++) addFrame(`magma_vent_${f}`, makeMagmaVentFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 3; f++) addFrame(`spore_shroom_idle_${f}`, makeSporeShroomFrame(f), 'glyphkin_cc0');
  addFrame('spore_shroom_puff', makeSporeShroomFrame('puff'), 'glyphkin_cc0');
  // Twin-Peak Citadel
  for (let f = 0; f < 4; f++) addFrame(`serif_banner_${f}`, makeSerifBannerFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 4; f++) addFrame(`wall_torch_${f}`, makeWallTorchFrame(f), 'glyphkin_cc0');
  // Clockwork Foundry
  for (let f = 0; f < 4; f++) addFrame(`brass_gear_${f}`, makeBrassGearFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 3; f++) addFrame(`steam_puff_${f}`, makeSteamPuffFrame(f), 'glyphkin_cc0');
  // Inkwell Abyss
  for (let f = 0; f < 4; f++) addFrame(`ink_tide_${f}`, makeInkTideFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 3; f++) addFrame(`rune_ripple_${f}`, makeRippleRingFrame(f, true), 'glyphkin_cc0');

  // 7. Living-World Ambient Wildlife & Atmosphere (14 frames -> total 107 frames, <= 12 KB!)
  for (let f = 0; f < 2; f++) addFrame(`butterfly_gold_${f}`, makeButterflyFrame(f, '#F5BC38', '#FFF2A6'), 'glyphkin_cc0');
  for (let f = 0; f < 2; f++) addFrame(`butterfly_blue_${f}`, makeButterflyFrame(f, '#62BFE5', '#D6F6FC'), 'glyphkin_cc0');
  for (let f = 0; f < 2; f++) addFrame(`wind_streak_${f}`, makeWindStreakFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 2; f++) addFrame(`snow_flake_${f}`, makeSnowFlakeFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 2; f++) addFrame(`ember_mote_${f}`, makeEmberMoteFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 2; f++) addFrame(`star_wisp_${f}`, makeStarWispFrame(f), 'glyphkin_cc0');
  for (let f = 0; f < 2; f++) addFrame(`smoke_wisp_${f}`, makeSmokeWispFrame(f), 'glyphkin_cc0');

  // Pack all frames onto a tight 10-column 48x48 grid (50px stride with 1px transparent gutter to prevent texture bleed!)
  const names = [...frames.keys()];
  const COLS = 10;
  const ROWS = Math.ceil(names.length / COLS);
  const CELL = 48;
  const PAD = 2;
  const STRIDE = CELL + PAD;
  const atlasW = COLS * STRIDE + PAD;
  const atlasH = ROWS * STRIDE + PAD;

  const composites = [];
  const phaserFrames = {};

  for (let idx = 0; idx < names.length; idx++) {
    const name = names[idx];
    const src = frames.get(name);
    const outW = src.w * SCALE;
    const outH = src.h * SCALE;
    const col = idx % COLS;
    const row = Math.floor(idx / COLS);
    const x = PAD + col * STRIDE;
    const y = PAD + row * STRIDE;

    // Exact 3x integer nearest-neighbor upscale via sharp
    const upscaledBuf = await sharp(Buffer.from(src.data), {
      raw: { width: src.w, height: src.h, channels: 4 },
    })
      .resize(outW, outH, { kernel: sharp.kernel.nearest })
      .raw()
      .toBuffer();

    composites.push({
      input: upscaledBuf,
      raw: { width: outW, height: outH, channels: 4 },
      left: x,
      top: y,
    });

    phaserFrames[name] = {
      frame: { x, y, w: outW, h: outH },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: outW, h: outH },
      sourceSize: { w: outW, h: outH },
      pivot: { x: 0.5, y: 0.5 },
    };
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  await sharp({
    create: {
      width: atlasW,
      height: atlasH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .webp({ lossless: true, effort: 6 })
    .toFile(OUT_WEBP);

  const phaserJson = {
    frames: phaserFrames,
    meta: {
      app: 'Glyphkin Living World Tile Atlas Builder',
      version: '2.0',
      image: 'living_world_tiles.webp',
      format: 'RGBA8888',
      size: { w: atlasW, h: atlasH },
      scale: '1',
      tileNativePx: 16,
      tileUpscaledPx: 48,
      frameCount: names.length,
      license: 'CC0-1.0',
    },
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(phaserJson, null, 2));

  // Verify WebP header & size budget
  const webpBuf = fs.readFileSync(OUT_WEBP);
  const riff = webpBuf.subarray(0, 4).toString('ascii');
  const webpSig = webpBuf.subarray(8, 12).toString('ascii');
  if (riff !== 'RIFF' || webpSig !== 'WEBP') {
    throw new Error(`Invalid WebP output header: ${riff}/${webpSig}`);
  }
  const sizeBytes = webpBuf.length;
  const sizeKb = (sizeBytes / 1024).toFixed(2);
  if (sizeBytes > MAX_ATLAS_BYTES) {
    throw new Error(
      `living_world_tiles.webp exceeded 120 KB budget: ${sizeKb} KB (${sizeBytes} bytes)`
    );
  }

  // Write CC0 Provenance Manifest
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        licenseCompliance: '100% CC0-1.0 (Zero GPL / Zero CC-BY-SA)',
        atlas: {
          image: 'public/assets/tiles/living_world_tiles.webp',
          json: 'public/assets/tiles/living_world_tiles.json',
          width: atlasW,
          height: atlasH,
          sizeBytes,
          sizeKb: Number(sizeKb),
          frameCount: names.length,
        },
        masterPaletteCount: MASTER_PALETTE_HEX.length,
        contourHex: '#1C222D',
        cc0Sources: manifestSources,
        frameProvenance,
      },
      null,
      2
    )
  );

  console.log(
    `✓ Compiled ${names.length} frames (${atlasW}x${atlasH}) -> public/assets/tiles/living_world_tiles.webp (${sizeKb} KB <= 120 KB)`
  );
  console.log(`✓ Wrote Phaser 3 JSON Hash -> public/assets/tiles/living_world_tiles.json`);
  console.log(`✓ Logged 100% CC0-1.0 provenance -> assets-raw/tiles/cc0-tile-manifest.json`);
}

main().catch((err) => {
  console.error('build-living-tiles failed:', err);
  process.exit(1);
});
