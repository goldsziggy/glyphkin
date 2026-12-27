/**
 * Pokemon-Kid Starter Trainer Portrait Compiler & 112-Frame Pixel-Art Sprite Atlas Generator
 *
 * Replaces the 6 playable starter character presets (boy_cobalt, boy_ember, boy_meadow,
 * girl_meadow, girl_coral, girl_starlight) with cohesive GBA/DS Pokemon-kid trainer visuals:
 *   1. Chroma-keys the 6 Imagen pixel-art portraits (#FF00FF magenta or #00FF00 green),
 *      despills compression fringes, aligns bust cleanly into 128x128 lossless WebP.
 *   2. Renders hand-crafted 64x64 16-bit chibi Pokemon-kid trainer sprites across all
 *      112 frames (4 directions x [idle(2), walk(8), run(8), prism_throw(6), victory_emote(4)]),
 *      applies a crisp 1px #1C222D charcoal outline, pins grounded feet strictly to y = 58,
 *      and packs 512x896 lossless WebP atlases + Phaser JSON descriptors.
 *   3. Outputs a 3x visual QA contact sheet for pixel-level inspection.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const ARTIFACT_DIR =
  process.argv[2] ?? path.join(ROOT, 'assets-raw', 'trainers', 'pokemon_kids');

const OUT_CHAR_DIR = path.join(ROOT, 'public', 'assets', 'characters');
const OUT_HERO_FALLBACK = path.join(ROOT, 'public', 'assets', 'trainers', 'explorer_hero.webp');
const QA_SHEET_OUT = path.join(ROOT, 'assets-raw', 'trainers', 'pokemon_kid_trainers_sheet.png');

const CELL = 64;
const FOOT_BASELINE_Y = 58;
const DIRS = ['up', 'left', 'down', 'right'];
const ANIM_SPECS = [
  { action: 'idle', count: 2 },
  { action: 'walk', count: 8 },
  { action: 'run', count: 8 },
  { action: 'prism_throw', count: 6 },
  { action: 'victory_emote', count: 4 },
];

const ATLAS_COLS = 8;
const TOTAL_FRAMES = ANIM_SPECS.reduce((sum, a) => sum + a.count * DIRS.length, 0); // 112
const ATLAS_ROWS = Math.ceil(TOTAL_FRAMES / ATLAS_COLS); // 14
const ATLAS_W = ATLAS_COLS * CELL; // 512
const ATLAS_H = ATLAS_ROWS * CELL; // 896

// ============================================================================
// 6 PLAYABLE POKEMON-KID TRAINER PRESETS
// ============================================================================
const TRAINERS = [
  {
    id: 'boy_cobalt',
    gender: 'male',
    rawPortrait: 'trainer_male_cobalt_1798339512149.jpg',
    chroma: 'magenta',
    flopPortrait: false,
    headgear: 'cap',
    emblem: 'diamond',
    hairStyle: 'spiky',
    bottomType: 'jeans',
    isVest: false,
    hasScarf: false,
    palette: {
      skinHi: '#FFE1C4',
      skin: '#F8C9A2',
      skinShade: '#DF9F76',
      skinDeep: '#A96B4A',
      blush: '#F29A8E',
      eyeIris: '#246BCE',
      eyeHi: '#62B2FF',
      eyeDark: '#13284A',
      hairHi: '#9C5E3A',
      hair: '#784427',
      hairShade: '#542D18',
      hairDeep: '#361B0E',
      capHi: '#4290E3',
      cap: '#276EC2',
      capShade: '#1A4E8F',
      capDeep: '#123663',
      capWhite: '#F7FAFF',
      capWhiteShade: '#CFDCEB',
      emblem: '#FFD24D',
      emblemShade: '#C88E22',
      torsoHi: '#418DE0',
      torso: '#286EC0',
      torsoShade: '#1B4E8E',
      torsoDeep: '#133763',
      tee: '#F4F7FC',
      teeShade: '#C9D5E3',
      collar: '#F7FAFF',
      collarShade: '#C6D4E3',
      zip: '#DCE6F2',
      packHi: '#FFE066',
      pack: '#F2BF35',
      packShade: '#C98E1D',
      packDeep: '#8F5E10',
      buckle: '#FFF2B2',
      bottomHi: '#455D82',
      bottom: '#2F4363',
      bottomShade: '#202E47',
      sock: '#F2F5FA',
      sockShade: '#C8D2E0',
      shoeHi: '#4893E6',
      shoe: '#2B6EC2',
      shoeShade: '#1A4782',
      sole: '#F6F8FC',
      soleShade: '#C4CEDC',
    },
  },
  {
    id: 'boy_ember',
    gender: 'male',
    rawPortrait: 'trainer_male_ember_1798339507265.jpg',
    chroma: 'green',
    flopPortrait: false,
    headgear: 'cap',
    emblem: 'flame',
    hairStyle: 'spiky',
    bottomType: 'shorts',
    isVest: true,
    hasScarf: false,
    palette: {
      skinHi: '#FFE0BF',
      skin: '#F4C195',
      skinShade: '#D79568',
      skinDeep: '#9E613E',
      blush: '#EE9182',
      eyeIris: '#8F4D22',
      eyeHi: '#CF8446',
      eyeDark: '#3A1D0D',
      hairHi: '#754932',
      hair: '#543221',
      hairShade: '#382014',
      hairDeep: '#24130B',
      capHi: '#EA564B',
      cap: '#CC3832',
      capShade: '#972220',
      capDeep: '#6A1616',
      capWhite: '#F9FAFC',
      capWhiteShade: '#D4DBE6',
      emblem: '#FFBC3B',
      emblemShade: '#DC6E1E',
      torsoHi: '#EA574C',
      torso: '#CC3932',
      torsoShade: '#962220',
      torsoDeep: '#691616',
      tee: '#323E54',
      teeShade: '#212A3A',
      collar: '#F5F7FA',
      collarShade: '#C9D2DE',
      zip: '#F2F5FA',
      packHi: '#D6A469',
      pack: '#B57F47',
      packShade: '#885A2E',
      packDeep: '#5E3B1C',
      buckle: '#FFD86E',
      bottomHi: '#4A5466',
      bottom: '#333B4A',
      bottomShade: '#222833',
      sock: '#F5F7FA',
      sockShade: '#C8D0DC',
      shoeHi: '#EB594E',
      shoe: '#C93832',
      shoeShade: '#8E201D',
      sole: '#F6F8FC',
      soleShade: '#C4CEDC',
    },
  },
  {
    id: 'boy_meadow',
    gender: 'male',
    rawPortrait: 'trainer_male_meadow_1798339512378.jpg',
    chroma: 'magenta',
    flopPortrait: false,
    headgear: 'cap',
    emblem: 'leaf',
    hairStyle: 'spiky',
    bottomType: 'shorts',
    isVest: true,
    hasScarf: false,
    palette: {
      skinHi: '#FFE1C2',
      skin: '#F4C49B',
      skinShade: '#D7986E',
      skinDeep: '#A06542',
      blush: '#F0968A',
      eyeIris: '#248C50',
      eyeHi: '#62D689',
      eyeDark: '#103D24',
      hairHi: '#4D5563',
      hair: '#303642',
      hairShade: '#1F242E',
      hairDeep: '#14171F',
      capHi: '#49B36B',
      cap: '#2E8D52',
      capShade: '#1E643A',
      capDeep: '#134427',
      capWhite: '#F7FBF8',
      capWhiteShade: '#CFE0D5',
      emblem: '#FFD552',
      emblemShade: '#C99021',
      torsoHi: '#4AB36C',
      torso: '#2E8C52',
      torsoShade: '#1E6339',
      torsoDeep: '#144528',
      tee: '#F6F8FB',
      teeShade: '#CDD6E2',
      collar: '#FFD966',
      collarShade: '#2E8C52',
      zip: '#F7D25C',
      packHi: '#FFE16B',
      pack: '#F0BE38',
      packShade: '#C28A1B',
      packDeep: '#8A5D0F',
      buckle: '#FFF3BD',
      bottomHi: '#9A7C58',
      bottom: '#7A5E3E',
      bottomShade: '#584229',
      sock: '#F5F7FA',
      sockShade: '#C8D2DE',
      shoeHi: '#4EB870',
      shoe: '#2D8B51',
      shoeShade: '#1C5E36',
      sole: '#F6F8FC',
      soleShade: '#C4CEDC',
    },
  },
  {
    id: 'girl_meadow',
    gender: 'female',
    rawPortrait: 'trainer_female_meadow_1798339606803.jpg',
    chroma: 'magenta',
    flopPortrait: true, // Flop horizontally so all 6 portraits face 3/4 right cleanly!
    headgear: 'cap',
    emblem: 'leaf',
    hairStyle: 'ponytail',
    bottomType: 'skirt',
    isVest: false,
    hasScarf: false,
    palette: {
      skinHi: '#FFE6CE',
      skin: '#FAD0AE',
      skinShade: '#E0A47D',
      skinDeep: '#AB6E4D',
      blush: '#F69D96',
      eyeIris: '#249464',
      eyeHi: '#6CE0A8',
      eyeDark: '#10402D',
      hairHi: '#AD6944',
      hair: '#874D2E',
      hairShade: '#60341D',
      hairDeep: '#3E1F10',
      capHi: '#47B878',
      cap: '#2D945E',
      capShade: '#1D6A43',
      capDeep: '#13482E',
      capWhite: '#F7FCF9',
      capWhiteShade: '#CFE2D7',
      emblem: '#FFD654',
      emblemShade: '#C89021',
      torsoHi: '#48B879',
      torso: '#2D935E',
      torsoShade: '#1E6942',
      torsoDeep: '#13472C',
      tee: '#F8FAFD',
      teeShade: '#D0DCE8',
      collar: '#F8FAFD',
      collarShade: '#C8D6E4',
      zip: '#E4ECF5',
      packHi: '#FFE26D',
      pack: '#F2C13A',
      packShade: '#C68D1D',
      packDeep: '#8E6010',
      buckle: '#FFF3BD',
      bottomHi: '#455A7A',
      bottom: '#2F415E',
      bottomShade: '#1F2C42',
      sock: '#F7FAFF',
      sockShade: '#CDD8E6',
      shoeHi: '#49BA7A',
      shoe: '#2B8E5A',
      shoeShade: '#1B613D',
      sole: '#F6F8FC',
      soleShade: '#C4CEDC',
    },
  },
  {
    id: 'girl_coral',
    gender: 'female',
    rawPortrait: 'trainer_female_coral_1798339608467.jpg',
    chroma: 'green',
    flopPortrait: false,
    headgear: 'bandana',
    emblem: 'star',
    hairStyle: 'bob',
    bottomType: 'skirt',
    isVest: true,
    hasScarf: false,
    palette: {
      skinHi: '#FFE4C9',
      skin: '#F8CCA6',
      skinShade: '#DD9F75',
      skinDeep: '#A86B49',
      blush: '#F59692',
      eyeIris: '#9B5424',
      eyeHi: '#DA8F4C',
      eyeDark: '#3D1E0B',
      hairHi: '#7C513B',
      hair: '#5C3A29',
      hairShade: '#3E251A',
      hairDeep: '#27160F',
      capHi: '#F5746B',
      cap: '#DF504A',
      capShade: '#AD3130',
      capDeep: '#7A1F20',
      capWhite: '#FAFBFD',
      capWhiteShade: '#D6DDE8',
      emblem: '#FFFFFF',
      emblemShade: '#FFD5D2',
      torsoHi: '#F4736A',
      torso: '#DC4F49',
      torsoShade: '#AA302E',
      torsoDeep: '#781E1E',
      tee: '#F8FAFD',
      teeShade: '#CFD9E6',
      collar: '#F5746B',
      collarShade: '#AA302E',
      zip: '#E8EEF6',
      packHi: '#C88D56',
      pack: '#A46D3D',
      packShade: '#7A4D27',
      packDeep: '#523217',
      buckle: '#FFD870',
      bottomHi: '#465878',
      bottom: '#30405C',
      bottomShade: '#202B40',
      sock: '#F7FAFF',
      sockShade: '#CDD8E6',
      shoeHi: '#F5746B',
      shoe: '#DB4F49',
      shoeShade: '#9F2B2A',
      sole: '#F6F8FC',
      soleShade: '#C4CEDC',
    },
  },
  {
    id: 'girl_starlight',
    gender: 'female',
    rawPortrait: 'trainer_female_starlight_1798339609445.jpg',
    chroma: 'green',
    flopPortrait: false,
    headgear: 'cap',
    emblem: 'star',
    hairStyle: 'long',
    bottomType: 'skirt',
    isVest: false,
    hasScarf: true,
    palette: {
      skinHi: '#FFE8D4',
      skin: '#FAD3B6',
      skinShade: '#DFA582',
      skinDeep: '#A86E4E',
      blush: '#F69FA4',
      eyeIris: '#5E4EB8',
      eyeHi: '#9E8CFF',
      eyeDark: '#261E54',
      hairHi: '#464F70',
      hair: '#2D344D',
      hairShade: '#1D2236',
      hairDeep: '#121524',
      capHi: '#9386E6',
      cap: '#5B4EB0',
      capShade: '#3D327A',
      capDeep: '#282054',
      capWhite: '#F8FAFF',
      capWhiteShade: '#D2D9EC',
      emblem: '#FFDC66',
      emblemShade: '#CC9426',
      torsoHi: '#7365C2',
      torso: '#5548A1',
      torsoShade: '#3B3178',
      torsoDeep: '#272052',
      tee: '#E0D6F5',
      teeShade: '#B9ACDB',
      collar: '#F8FAFF',
      collarShade: '#CDD6E8',
      zip: '#E6ECFA',
      packHi: '#F3DFAC',
      pack: '#D9BC7E',
      packShade: '#AE8F52',
      packDeep: '#7A6032',
      buckle: '#FFF5C9',
      bottomHi: '#3B4261',
      bottom: '#272C45',
      bottomShade: '#191D30',
      sock: '#F5F4FF',
      sockShade: '#C7C3E6',
      shoeHi: '#7668C7',
      shoe: '#5548A1',
      shoeShade: '#382E73',
      sole: '#F6F8FC',
      soleShade: '#C4CEDC',
    },
  },
];

// ============================================================================
// PART 1: PORTRAIT CHROMA-KEY COMPILER (128x128 LOSSLESS WEBP)
// ============================================================================
function isBgPixel(r, g, b, mode) {
  if (mode === 'magenta') {
    const magentaExcess = Math.min(r, b) - g;
    return (255 - r <= 82 && 255 - b <= 82 && g <= 105) || (magentaExcess > 56 && r > 140 && b > 140);
  }
  // green chroma (#00FF00)
  const greenExcess = g - Math.max(r, b);
  return (255 - g <= 82 && r <= 105 && b <= 105) || (greenExcess > 56 && g > 140);
}

function isInteriorPureBg(r, g, b, mode) {
  if (mode === 'magenta') return r >= 210 && b >= 210 && g <= 65;
  return g >= 210 && r <= 65 && b <= 65;
}

function chromaExcessScore(r, g, b, mode) {
  return mode === 'magenta' ? Math.min(r, b) - g : g - Math.max(r, b);
}

async function compilePortraitWebp(rawPath, outPath, mode, flop) {
  let pipeline = sharp(rawPath).ensureAlpha();
  if (flop) pipeline = pipeline.flop();
  const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const rgba = new Uint8ClampedArray(data);
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (rgba[p + 3] === 0 || isBgPixel(rgba[p], rgba[p + 1], rgba[p + 2], mode)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    rgba[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x + 1 < width) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y + 1 < height) tryEnqueue(x, y + 1);
  }

  // Clear isolated interior pure-chroma pockets (gaps between ponytail/collar/straps)
  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    if (rgba[p + 3] > 0 && isInteriorPureBg(rgba[p], rgba[p + 1], rgba[p + 2], mode)) {
      rgba[p + 3] = 0;
    }
  }

  // 3-pass border despill so JPG chroma halos vanish cleanly against dark HUD frames
  for (let pass = 0; pass < 3; pass++) {
    const toZero = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const p = idx * 4;
        if (rgba[p + 3] === 0) continue;
        const hasTransNeighbor =
          rgba[(idx - 1) * 4 + 3] === 0 ||
          rgba[(idx + 1) * 4 + 3] === 0 ||
          rgba[(idx - width) * 4 + 3] === 0 ||
          rgba[(idx + width) * 4 + 3] === 0;
        if (!hasTransNeighbor) continue;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const excess = chromaExcessScore(r, g, b, mode);
        if (excess > 40) {
          toZero.push(idx);
        } else if (excess > 10) {
          if (mode === 'magenta') {
            const neutral = Math.round(g * 0.6 + (r + b) * 0.2);
            rgba[p] = Math.min(r, neutral + 8);
            rgba[p + 2] = Math.min(b, neutral + 8);
          } else {
            const neutral = Math.round(Math.max(r, b));
            rgba[p + 1] = Math.min(g, neutral + 4);
          }
        }
      }
    }
    for (const idx of toZero) {
      rgba[idx * 4 + 3] = 0;
    }
  }

  // Tight bounding box
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  const pad = 4;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);

  // Fit inside 124x124, anchored to bottom-center so shoulders sit cleanly on the bottom rim
  const targetSize = 128;
  const maxInnerW = 122;
  const maxInnerH = 124;
  const scale = Math.min(maxInnerW / cropW, maxInnerH / cropH);
  const outW = Math.max(1, Math.round(cropW * scale));
  const outH = Math.max(1, Math.round(cropH * scale));
  const left = Math.floor((targetSize - outW) / 2);
  const top = targetSize - outH; // Bottom-anchored portrait bust!

  const resized = await sharp(Buffer.from(rgba), { raw: { width, height, channels: 4 } })
    .extract({ left: cropX, top: cropY, width: cropW, height: cropH })
    .resize(outW, outH, { kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await sharp({
    create: {
      width: targetSize,
      height: targetSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resized, left, top }])
    .webp({ lossless: true, effort: 6 })
    .toFile(outPath);

  return fs.statSync(outPath).size / 1024;
}

// ============================================================================
// PART 2: CRISP 64x64 PIXEL CANVAS ENGINE
// ============================================================================
function hexToRgba(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = clean.length >= 8 ? parseInt(clean.slice(6, 8), 16) : 255;
  return [r, g, b, a];
}

class PixelCanvas {
  constructor(w = CELL, h = CELL) {
    this.w = w;
    this.h = h;
    this.buf = new Uint8ClampedArray(w * h * 4);
  }

  px(x, y, hex) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h || !hex) return;
    const [r, g, b, a] = hexToRgba(hex);
    const idx = (iy * this.w + ix) * 4;
    if (a === 255) {
      this.buf[idx] = r;
      this.buf[idx + 1] = g;
      this.buf[idx + 2] = b;
      this.buf[idx + 3] = 255;
    } else if (a > 0) {
      const sa = a / 255;
      const da = this.buf[idx + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA > 0) {
        this.buf[idx] = Math.round((r * sa + this.buf[idx] * da * (1 - sa)) / outA);
        this.buf[idx + 1] = Math.round((g * sa + this.buf[idx + 1] * da * (1 - sa)) / outA);
        this.buf[idx + 2] = Math.round((b * sa + this.buf[idx + 2] * da * (1 - sa)) / outA);
        this.buf[idx + 3] = Math.round(outA * 255);
      }
    }
  }

  rect(x, y, w, h, hex) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x0 + dx, y0 + dy, hex);
      }
    }
  }

  hline(x1, x2, y, hex) {
    const a = Math.min(Math.round(x1), Math.round(x2));
    const b = Math.max(Math.round(x1), Math.round(x2));
    for (let x = a; x <= b; x++) this.px(x, y, hex);
  }

  vline(x, y1, y2, hex) {
    const a = Math.min(Math.round(y1), Math.round(y2));
    const b = Math.max(Math.round(y1), Math.round(y2));
    for (let y = a; y <= b; y++) this.px(x, y, hex);
  }

  stamp(ox, oy, rows, map) {
    const bx = Math.round(ox);
    const by = Math.round(oy);
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '.' || ch === ' ') continue;
        const col = map[ch];
        if (col) this.px(bx + c, by + r, col);
      }
    }
  }

  mirrorHorizontal() {
    const out = new PixelCanvas(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const src = (y * this.w + x) * 4;
        const dst = (y * this.w + (this.w - 1 - x)) * 4;
        out.buf[dst] = this.buf[src];
        out.buf[dst + 1] = this.buf[src + 1];
        out.buf[dst + 2] = this.buf[src + 2];
        out.buf[dst + 3] = this.buf[src + 3];
      }
    }
    return out;
  }
}

const OUTLINE_HEX = '#1C222D';
const INNER_LINE = '#262F3F';

// ============================================================================
// PART 3: POKEMON-KID CHIBI SPRITE RENDERER (DOWN / UP / RIGHT, LEFT=MIRROR)
// ============================================================================
function getPoseParams(action, frameIdx) {
  // Returns unified kinematic state:
  // bodyBob, headBob, leanX, leftLegY, rightLegY, leftLegX, rightLegX,
  // leftArmY, rightArmY, leftArmX, rightArmX, happyMouth, cheerPose, throwPhase, airLiftY
  const p = {
    bodyBob: 0,
    headBob: 0,
    leanX: 0,
    leftFootDx: 0,
    leftFootDy: 0,
    rightFootDx: 0,
    rightFootDy: 0,
    leftArmDy: 0,
    rightArmDy: 0,
    leftArmDx: 0,
    rightArmDx: 0,
    hairBounce: 0,
    happyMouth: false,
    cheerPhase: -1, // 0..3 for victory_emote
    throwPhase: -1, // 0..5 for prism_throw
    airLiftY: 0,
    blink: false,
  };

  if (action === 'idle') {
    if (frameIdx === 1) {
      p.bodyBob = 1;
      p.headBob = 1;
      p.hairBounce = 1;
    }
    return p;
  }

  if (action === 'walk') {
    // Smooth 8-frame classic GBA/DS RPG walk cycle
    // 0: contact L-fwd, 1: down, 2: passing, 3: high, 4: contact R-fwd, 5: down, 6: passing, 7: high
    const bobs = [0, 1, 0, -1, 0, 1, 0, -1];
    const legStrides = [4, 2, 0, -2, -4, -2, 0, 2];
    const leftLift = [0, 0, -1, -2, 0, 0, 0, 0];
    const rightLift = [0, 0, 0, 0, 0, 0, -1, -2];
    p.bodyBob = bobs[frameIdx];
    p.headBob = bobs[frameIdx];
    p.hairBounce = bobs[frameIdx] < 0 ? -1 : bobs[frameIdx] > 0 ? 1 : 0;
    p.leftFootDx = legStrides[frameIdx];
    p.rightFootDx = -legStrides[frameIdx];
    p.leftFootDy = leftLift[frameIdx];
    p.rightFootDy = rightLift[frameIdx];
    p.leftArmDx = -Math.round(legStrides[frameIdx] * 0.75);
    p.rightArmDx = Math.round(legStrides[frameIdx] * 0.75);
    p.leftArmDy = legStrides[frameIdx] > 0 ? 1 : -1;
    p.rightArmDy = legStrides[frameIdx] < 0 ? 1 : -1;
    return p;
  }

  if (action === 'run') {
    const bobs = [-1, 1, 0, -2, -1, 1, 0, -2];
    const legStrides = [6, 3, 0, -3, -6, -3, 0, 3];
    const leftLift = [-1, 0, -2, -3, 0, 0, 0, -1];
    const rightLift = [0, 0, 0, -1, -1, 0, -2, -3];
    p.bodyBob = bobs[frameIdx];
    p.headBob = bobs[frameIdx];
    p.leanX = 1;
    p.hairBounce = bobs[frameIdx] <= -1 ? -1 : 1;
    p.leftFootDx = legStrides[frameIdx];
    p.rightFootDx = -legStrides[frameIdx];
    p.leftFootDy = leftLift[frameIdx];
    p.rightFootDy = rightLift[frameIdx];
    p.leftArmDx = -Math.round(legStrides[frameIdx] * 0.85);
    p.rightArmDx = Math.round(legStrides[frameIdx] * 0.85);
    p.leftArmDy = legStrides[frameIdx] > 0 ? 1 : -2;
    p.rightArmDy = legStrides[frameIdx] < 0 ? 1 : -2;
    return p;
  }

  if (action === 'prism_throw') {
    p.throwPhase = frameIdx;
    // 0: ready/coil, 1: full wind-up, 2: snap forward, 3: release prism, 4: follow-through, 5: hold heroic finish
    const bobs = [0, 1, 0, -1, 0, 0];
    const leans = [-1, -2, 1, 2, 2, 1];
    p.bodyBob = bobs[frameIdx];
    p.headBob = bobs[frameIdx];
    p.leanX = leans[frameIdx];
    p.leftFootDx = frameIdx >= 2 ? 3 : -1;
    p.rightFootDx = frameIdx >= 2 ? -3 : 1;
    p.hairBounce = frameIdx === 3 ? -1 : 0;
    return p;
  }

  if (action === 'victory_emote') {
    p.cheerPhase = frameIdx;
    p.happyMouth = true;
    if (frameIdx === 0) {
      p.bodyBob = 1;
      p.headBob = 1;
    } else if (frameIdx === 1) {
      p.airLiftY = 3;
      p.hairBounce = -1;
    } else if (frameIdx === 2) {
      p.airLiftY = 2;
      p.hairBounce = -1;
    } else {
      p.bodyBob = 0;
      p.headBob = 0;
    }
    return p;
  }

  return p;
}

// ============================================================================
// SHARED COMPONENT STAMPERS: FRONT (DOWN) VIEW
// ============================================================================
function drawDownSprite(c, t, pose) {
  const pal = t.palette;
  const cx = 32;
  const baseY = 14 + pose.bodyBob - pose.airLiftY;
  const headY = 14 + pose.headBob - pose.airLiftY;
  const legY = 47 - pose.airLiftY;
  const isFemale = t.gender === 'female';

  // --- 1. BACK HAIR LAYER (visible behind shoulders for ponytail / long / bob) ---
  if (t.hairStyle === 'ponytail') {
    const py = headY + 11 + pose.hairBounce;
    // Bouncy chestnut ponytail curving out to the left side behind ear/shoulder
    c.stamp(cx - 14, py, [
      '..hhh..',
      '.hHHHh.',
      'hHHBbh.',
      'hHBbbh.',
      '.hBbb..',
      '..hb...',
    ], { h: pal.hairShade, H: pal.hairHi, B: pal.hair, b: pal.hairDeep });
  } else if (t.hairStyle === 'long') {
    // Sleek shoulder-length locks behind collar
    c.rect(cx - 10, headY + 13, 4, 10, pal.hair);
    c.rect(cx + 6, headY + 13, 4, 10, pal.hair);
    c.vline(cx - 10, headY + 14, headY + 21, pal.hairShade);
    c.vline(cx + 9, headY + 14, headY + 21, pal.hairShade);
    c.px(cx - 8, headY + 16, pal.hairHi);
    c.px(cx + 7, headY + 16, pal.hairHi);
  } else if (t.hairStyle === 'bob') {
    c.rect(cx - 10, headY + 12, 3, 8, pal.hair);
    c.rect(cx + 7, headY + 12, 3, 8, pal.hair);
    c.px(cx - 11, headY + 18, pal.hairShade);
    c.px(cx + 10, headY + 18, pal.hairShade);
  }

  // --- 2. LEGS & SNEAKERS (y = 47..57) ---
  const lShiftY = pose.leftFootDy;
  const rShiftY = pose.rightFootDy;
  // In front view, stride alternates subtle vertical step & knee shadow
  const lStepFront = pose.leftFootDx > 1 ? 1 : pose.leftFootDx < -1 ? -1 : 0;
  const rStepFront = pose.rightFootDx > 1 ? 1 : pose.rightFootDx < -1 ? -1 : 0;

  const drawFrontLeg = (lx, shiftY, stepBias) => {
    const footBottom = 57 - pose.airLiftY + Math.min(0, shiftY);
    const kneeTop = legY + 1;
    if (t.bottomType === 'jeans') {
      // Cuffed denim pants all the way down to sneaker top
      c.rect(lx, kneeTop, 5, Math.max(4, footBottom - kneeTop - 2), pal.bottom);
      c.vline(lx, kneeTop, footBottom - 3, pal.bottomShade);
      c.vline(lx + 1, kneeTop, footBottom - 3, pal.bottomHi);
      if (stepBias < 0) c.hline(lx, lx + 4, kneeTop + 2, pal.bottomShade);
    } else if (t.bottomType === 'shorts') {
      // Sporty shorts to mid-thigh + bare shin + ankle sock
      c.rect(lx, kneeTop, 5, 4, pal.bottom);
      c.vline(lx + 1, kneeTop, kneeTop + 3, pal.bottomHi);
      c.vline(lx, kneeTop, kneeTop + 3, pal.bottomShade);
      // Skin knee/shin
      c.rect(lx + 1, kneeTop + 4, 3, Math.max(2, footBottom - (kneeTop + 4) - 2), pal.skin);
      c.px(lx + 1, kneeTop + 4, pal.skinShade);
      // White ankle sock
      c.rect(lx + 1, footBottom - 3, 3, 1, pal.sock);
    } else {
      // Skirt lower leg: bare knee + crisp white knee sock
      c.rect(lx + 1, kneeTop + 3, 3, 2, pal.skin);
      c.px(lx + 1, kneeTop + 3, pal.skinShade);
      c.rect(lx + 1, kneeTop + 5, 3, Math.max(1, footBottom - (kneeTop + 5) - 2), pal.sock);
      c.vline(lx + 1, kneeTop + 5, footBottom - 3, pal.sockShade);
    }
    // Chunky Pokemon-kid sneaker (5px wide x 3px tall)
    const sy = footBottom - 2;
    c.hline(lx, lx + 4, sy, pal.shoeHi);
    c.px(lx, sy, pal.shoeShade);
    c.hline(lx, lx + 4, sy + 1, pal.shoe);
    c.px(lx + 2, sy + 1, pal.sole); // crisp toe lace accent
    c.hline(lx, lx + 4, sy + 2, pal.sole);
    c.px(lx, sy + 2, pal.soleShade);
    c.px(lx + 4, sy + 2, pal.soleShade);
  };

  drawFrontLeg(cx - 6, lShiftY, lStepFront);
  drawFrontLeg(cx + 1, rShiftY, rStepFront);

  // Waistband / Shorts bridge / Pleated Skirt
  if (t.bottomType === 'skirt') {
    // Classic pleated trainer skirt
    const skY = baseY + 32;
    c.hline(cx - 6, cx + 5, skY, pal.bottomShade);
    c.rect(cx - 7, skY + 1, 14, 4, pal.bottom);
    c.hline(cx - 8, cx + 7, skY + 4, pal.bottom);
    // Crisp pleat highlights & shadows
    c.vline(cx - 5, skY + 1, skY + 4, pal.bottomHi);
    c.vline(cx - 1, skY + 1, skY + 4, pal.bottomHi);
    c.vline(cx + 3, skY + 1, skY + 4, pal.bottomHi);
    c.vline(cx - 3, skY + 1, skY + 4, pal.bottomShade);
    c.vline(cx + 1, skY + 1, skY + 4, pal.bottomShade);
    c.vline(cx + 5, skY + 1, skY + 4, pal.bottomShade);
    // Cute trim line at skirt hem
    c.hline(cx - 8, cx + 7, skY + 5, pal.bottomShade);
  } else {
    const wY = baseY + 32;
    c.rect(cx - 6, wY, 12, 3, pal.bottom);
    c.hline(cx - 6, cx + 5, wY, pal.bottomShade);
    c.px(cx - 1, wY + 2, pal.bottomShade);
    c.px(cx, wY + 2, pal.bottomShade);
  }

  // --- 3. TORSO: JACKET / VEST, TEE, BACKPACK STRAPS & COLLAR ---
  const ty = baseY + 22;
  const torsoHalf = isFemale ? 6 : 7;
  // Main torso block
  c.rect(cx - torsoHalf, ty, torsoHalf * 2, 11, pal.torso);
  // Subtle cel-shading along edges & hem
  c.vline(cx - torsoHalf, ty + 1, ty + 9, pal.torsoShade);
  c.vline(cx + torsoHalf - 1, ty + 1, ty + 9, pal.torsoShade);
  c.hline(cx - torsoHalf, cx + torsoHalf - 1, ty + 10, pal.torsoDeep);
  c.vline(cx - torsoHalf + 2, ty + 2, ty + 8, pal.torsoHi);
  c.vline(cx + torsoHalf - 3, ty + 2, ty + 8, pal.torsoHi);

  // Inner tee opening + vertical zipper seam
  const teeW = t.isVest ? 4 : 4;
  c.rect(cx - 2, ty, teeW, t.isVest ? 10 : 5, pal.tee);
  c.vline(cx - 2, ty + 1, ty + (t.isVest ? 9 : 4), pal.teeShade);
  // Crisp zipper line down jacket center
  c.vline(cx - 1, ty + (t.isVest ? 0 : 4), ty + 9, pal.zip);
  c.vline(cx, ty + (t.isVest ? 0 : 4), ty + 9, pal.torsoDeep);
  // Sporty white hem stripe on boy_ember vest
  if (t.id === 'boy_ember') {
    c.hline(cx - torsoHalf + 1, cx - 3, ty + 7, pal.collar);
    c.hline(cx + 2, cx + torsoHalf - 2, ty + 7, pal.collar);
  }

  // Signature Adventure Backpack Straps across both shoulders!
  const strapL = cx - torsoHalf + 1;
  const strapR = cx + torsoHalf - 3;
  c.rect(strapL, ty + 1, 2, 7, pal.pack);
  c.vline(strapL, ty + 1, ty + 7, pal.packHi);
  c.px(strapL + 1, ty + 5, pal.buckle);
  c.rect(strapR, ty + 1, 2, 7, pal.pack);
  c.vline(strapR + 1, ty + 1, ty + 7, pal.packShade);
  c.px(strapR, ty + 5, pal.buckle);

  // Popped white collar OR cozy white scarf (girl_starlight)
  if (t.hasScarf) {
    c.rect(cx - 6, ty - 1, 12, 4, pal.collar);
    c.hline(cx - 5, cx + 4, ty + 2, pal.collarShade);
    c.hline(cx - 4, cx + 3, ty, pal.collarShade);
    c.rect(cx - 2, ty + 2, 4, 2, pal.collar);
  } else {
    // Classic Pokemon popped trainer collar
    c.rect(cx - 5, ty - 1, 3, 3, pal.collar);
    c.rect(cx + 2, ty - 1, 3, 3, pal.collar);
    c.px(cx - 5, ty + 1, pal.collarShade);
    c.px(cx + 4, ty + 1, pal.collarShade);
    // Neck skin peeking inside collar
    c.rect(cx - 2, ty - 1, 4, 2, pal.skinShade);
    c.hline(cx - 1, cx, ty, pal.skin);
  }

  // --- 4. ARMS & HANDS ---
  const drawDownArm = (side, dy, raised) => {
    const ax = side < 0 ? cx - torsoHalf - 3 : cx + torsoHalf;
    const ay = ty + 1 + dy;
    if (raised) {
      // Celebratory V-raised arm stretching outward & overhead!
      const rx = side < 0 ? cx - torsoHalf - 5 : cx + torsoHalf + 2;
      const ry = ty - 9;
      const sleeveCol = t.isVest ? pal.tee : pal.torso;
      const sleeveSh = t.isVest ? pal.teeShade : pal.torsoShade;
      // Diagonal upper sleeve connecting shoulder to raised forearm
      c.rect(side < 0 ? rx + 2 : rx - 2, ty - 2, 3, 4, sleeveCol);
      c.rect(rx, ry + 3, 3, 5, t.isVest ? pal.skin : sleeveCol);
      c.vline(side < 0 ? rx : rx + 2, ry + 3, ry + 7, t.isVest ? pal.skinShade : sleeveSh);
      // Raised celebratory fist!
      c.rect(rx, ry, 3, 3, pal.skin);
      c.px(rx + 1, ry, pal.skinHi);
      c.hline(rx, rx + 2, ry + 2, pal.skinShade);
    } else {
      // Sleeve upper arm
      const sleeveCol = t.isVest ? pal.tee : pal.torso;
      const sleeveHi = t.isVest ? pal.tee : pal.torsoHi;
      const sleeveSh = t.isVest ? pal.teeShade : pal.torsoShade;
      c.rect(ax, ay, 3, t.isVest ? 4 : 7, sleeveCol);
      c.vline(side < 0 ? ax : ax + 2, ay, ay + (t.isVest ? 3 : 6), sleeveSh);
      c.px(ax + 1, ay + 1, sleeveHi);
      if (t.isVest) {
        // Bare forearm below short sleeve tee
        c.rect(ax, ay + 4, 3, 3, pal.skin);
        c.vline(side < 0 ? ax : ax + 2, ay + 4, ay + 6, pal.skinShade);
      } else {
        // Crisp white cuff rim
        c.hline(ax, ax + 2, ay + 6, pal.collarShade);
      }
      // Rounded hand
      c.rect(ax, ay + 7, 3, 3, pal.skin);
      c.px(ax + 1, ay + 7, pal.skinHi);
      c.hline(ax, ax + 2, ay + 9, pal.skinShade);
    }
  };

  if (pose.cheerPhase === 1 || pose.cheerPhase === 2) {
    drawDownArm(-1, 0, true);
    drawDownArm(1, 0, true);
    // Victory sparkle stars above raised fists!
    c.px(cx - 14, ty - 12, '#FFE866');
    c.px(cx - 13, ty - 11, '#FFFFFF');
    c.px(cx + 13, ty - 12, '#FFE866');
    c.px(cx + 12, ty - 11, '#FFFFFF');
  } else if (pose.throwPhase >= 0) {
    drawDownArm(-1, pose.throwPhase >= 2 ? -1 : 1, false);
    drawDownArm(1, pose.throwPhase <= 1 ? -3 : 2, pose.throwPhase === 1);
    // Draw glowing Glyph Prism in hand / tossing downward-front!
    if (pose.throwPhase >= 1 && pose.throwPhase <= 4) {
      const pOffsets = [
        [0, 0],
        [cx + 11, ty - 4],
        [cx + 10, ty + 4],
        [cx + 7, ty + 10],
        [cx + 5, ty + 14],
      ];
      const [px, py] = pOffsets[pose.throwPhase];
      drawGlyphPrism(c, px, py, pose.throwPhase >= 3);
    }
  } else {
    drawDownArm(-1, pose.leftArmDy, false);
    drawDownArm(1, pose.rightArmDy, false);
  }

  // --- 5. HEAD, FACE, EXPRESSIVE ANIME EYES, HAIR & CAP/BANDANA ---
  drawDownHead(c, t, cx, headY, pose);
}

function drawDownHead(c, t, cx, headY, pose) {
  const pal = t.palette;
  const isFemale = t.gender === 'female';

  // Ears
  c.rect(cx - 9, headY + 14, 2, 4, pal.skin);
  c.px(cx - 9, headY + 15, pal.skinShade);
  c.rect(cx + 7, headY + 14, 2, 4, pal.skin);
  c.px(cx + 8, headY + 15, pal.skinShade);

  // Face oval (x = cx-8 .. cx+7, y = headY+10 .. headY+21)
  c.rect(cx - 7, headY + 10, 14, 9, pal.skin);
  c.hline(cx - 6, cx + 5, headY + 19, pal.skin);
  c.hline(cx - 4, cx + 3, headY + 20, pal.skin);
  // Subtle forehead shadow beneath bangs + crisp chin contour over collar
  c.hline(cx - 7, cx + 6, headY + 11, pal.skinShade);
  c.hline(cx - 5, cx + 4, headY + 19, pal.skinShade);
  c.hline(cx - 3, cx + 2, headY + 20, pal.skinDeep);
  // Forehead highlight
  c.hline(cx - 2, cx + 1, headY + 13, pal.skinHi);

  // Expressive Pokemon-Kid Anime Eyes (3x4 px each with crisp dark pupil & catchlight!)
  const ey = headY + 13;
  const drawEye = (ex, isRight) => {
    // Upper dark eyelash arch
    c.hline(ex, ex + 2, ey, OUTLINE_HEX);
    if (isFemale) {
      // Cute 1px outer eyelash flick
      c.px(isRight ? ex + 3 : ex - 1, ey, OUTLINE_HEX);
    }
    // Sclera outer edge + deep dark pupil core + rich colored iris + crisp white catchlight
    if (!isRight) {
      c.vline(ex, ey + 1, ey + 3, '#EEF4FA');
      c.rect(ex + 1, ey + 1, 2, 3, pal.eyeIris);
      c.px(ex + 1, ey + 1, '#FFFFFF'); // sparkle catchlight!
      c.px(ex + 2, ey + 1, OUTLINE_HEX);
      c.px(ex + 2, ey + 2, pal.eyeDark);
      c.px(ex + 1, ey + 3, pal.eyeHi);
    } else {
      c.vline(ex + 2, ey + 1, ey + 3, '#EEF4FA');
      c.rect(ex, ey + 1, 2, 3, pal.eyeIris);
      c.px(ex, ey + 1, '#FFFFFF'); // sparkle catchlight!
      c.px(ex + 1, ey + 1, OUTLINE_HEX);
      c.px(ex + 1, ey + 2, pal.eyeDark);
      c.px(ex, ey + 3, pal.eyeHi);
    }
  };
  drawEye(cx - 6, false);
  drawEye(cx + 3, true);

  // Rosy anime cheeks
  c.hline(cx - 7, cx - 6, headY + 17, pal.blush);
  c.hline(cx + 5, cx + 6, headY + 17, pal.blush);

  // Mouth (friendly smile, or joyful open grin on victory!)
  if (pose.happyMouth) {
    c.hline(cx - 2, cx + 1, headY + 18, '#FFFFFF');
    c.hline(cx - 2, cx + 1, headY + 19, '#D9666A');
  } else {
    c.hline(cx - 2, cx + 1, headY + 18, pal.skinDeep);
    c.px(cx - 2, headY + 18, pal.skinShade);
    c.px(cx + 1, headY + 18, pal.skinShade);
  }

  // --- HAIR BANGS & SIDE TUFTS ---
  if (t.hairStyle === 'spiky') {
    // Spiky anime hair flaring out under cap sides + jagged bangs!
    c.stamp(cx - 11, headY + 9, [
      '..HBBBBBBBBBBBBBBH..',
      '.hHBBhBBBBhBBBhBBHh.',
      'hHBh..hB..hB...hBBHh',
      '.hBh..h....h....hBh.',
      '..hh............hh..',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
    // Extra side tufts
    c.px(cx - 11, headY + 12, pal.hair);
    c.px(cx + 10, headY + 12, pal.hair);
    c.px(cx - 10, headY + 15, pal.hairShade);
    c.px(cx + 9, headY + 15, pal.hairShade);
  } else if (t.hairStyle === 'ponytail') {
    // Wispy bangs + cute cheek-framing side locks
    c.stamp(cx - 10, headY + 9, [
      '.HBBBBBBBBBBBBBBH.',
      'hHBBBhBBBBhBBBBBHh',
      'hBBh..hBBh..hBBhBh',
      'hBh....hh....hh.Bh',
      'hBh.............Bh',
      '.h..............h.',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
  } else if (t.hairStyle === 'bob') {
    // Full rounded hair crown (visible above bandana!) + wispy bangs + framing bob
    c.stamp(cx - 9, headY + 1, [
      '....hBBBBBBBBh....',
      '..hHBBBBBBBBBBHh..',
      '.hHBBBBHBBHBBBBHh.',
      'hBBBBBBBBBBBBBBBBh',
      'hBBBBBBBBBBBBBBBBh',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
    c.stamp(cx - 10, headY + 9, [
      'hHBBBBBBBBBBBBBBHh',
      'hBBBhBBhBBBhBBBBBh',
      'hBBh..h..h..hBBhBh',
      'hBh.............Bh',
      'hBh.............Bh',
      'hBh.............Bh',
      '.h..............h.',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
  } else if (t.hairStyle === 'long') {
    // Sleek straight anime bangs + glossy highlight + long framing locks
    c.stamp(cx - 10, headY + 9, [
      '.hBBBBBBBBBBBBBBh.',
      'hHBBBBHBBBBHBBBBHh',
      'hBBBh.hBBBBh.hBBBh',
      'hBBh...hhhh...hBBh',
      'hBh............hBh',
      'hBh............hBh',
      'hBh............hBh',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
  }

  // --- HEADGEAR: POKEMON BASEBALL CAP OR CORAL BANDANA ---
  if (t.headgear === 'cap') {
    // Top button
    c.hline(cx - 1, cx, headY + 1, pal.capShade);
    // Dome crown (colored side panels + crisp white front panel!)
    c.stamp(cx - 9, headY + 2, [
      '....sCCWWWWWWCCs....',
      '..sCCCWWWWWWWWCCCs..',
      '.sCCHWWWWWWWWWWCCCs.',
      'sCCCHWWWWWWWWWWCCCs.',
      'sCCCCWWWWWWWWWWCCCCs',
      'sCCCCwWWWWWWWWwCCCCs',
    ], {
      C: pal.cap,
      H: pal.capHi,
      s: pal.capShade,
      W: pal.capWhite,
      w: pal.capWhiteShade,
    });
    // Emblem centered on white front panel!
    drawCapEmblem(c, cx - 2, headY + 3, t.emblem, pal.emblem, pal.emblemShade);
    // Sweeping curved baseball visor bill!
    c.hline(cx - 9, cx + 8, headY + 8, pal.capHi);
    c.hline(cx - 10, cx + 9, headY + 9, pal.cap);
    c.hline(cx - 9, cx + 8, headY + 10, pal.capDeep);
    c.px(cx - 10, headY + 9, pal.capShade);
    c.px(cx + 9, headY + 9, pal.capShade);
  } else {
    // Sporty Coral-Red & White Trainer Bandana (May / Ruby-Sapphire feel!)
    c.stamp(cx - 9, headY + 5, [
      '.sCCWWCCCCCCWWCCs.',
      'sCCCWWWCCCCWWWCCCs',
      'sCCCCWWCCCCWWCCCCs',
      '.dCCCCsCCCCsCCCCd.',
    ], {
      C: pal.cap,
      W: pal.capWhite,
      s: pal.capShade,
      d: pal.capDeep,
    });
    // Crisp white star emblem in center of bandana!
    c.px(cx - 1, headY + 6, pal.emblem);
    c.px(cx, headY + 6, pal.emblem);
    c.hline(cx - 2, cx + 1, headY + 7, pal.emblem);
    // Cute fluttering bandana knot ribbon peeking on left side!
    const rbY = headY + 7 + pose.hairBounce;
    c.stamp(cx - 13, rbY, [
      'sCC.',
      '.CCs',
      'sC..',
    ], { C: pal.cap, s: pal.capShade });
  }
}

function drawCapEmblem(c, ex, ey, shape, main, shade) {
  if (shape === 'diamond') {
    c.px(ex + 1, ey, main);
    c.px(ex + 2, ey, main);
    c.hline(ex, ex + 3, ey + 1, main);
    c.px(ex + 1, ey + 1, '#FFF5B8');
    c.hline(ex, ex + 3, ey + 2, shade);
    c.px(ex + 1, ey + 2, main);
    c.px(ex + 1, ey + 3, shade);
    c.px(ex + 2, ey + 3, shade);
  } else if (shape === 'flame') {
    c.px(ex + 1, ey, shade);
    c.px(ex + 2, ey, main);
    c.hline(ex, ex + 3, ey + 1, main);
    c.px(ex + 1, ey + 1, '#FFF3A8');
    c.hline(ex, ex + 3, ey + 2, shade);
    c.px(ex + 1, ey + 2, main);
    c.px(ex + 2, ey + 2, main);
    c.hline(ex + 1, ex + 2, ey + 3, shade);
  } else if (shape === 'leaf') {
    c.px(ex + 2, ey, main);
    c.hline(ex + 1, ex + 3, ey + 1, main);
    c.px(ex + 2, ey + 1, '#FFF4B5');
    c.hline(ex, ex + 2, ey + 2, main);
    c.px(ex + 1, ey + 2, shade);
    c.px(ex + 1, ey + 3, shade);
  } else {
    // Golden star
    c.px(ex + 1, ey, main);
    c.px(ex + 2, ey, main);
    c.hline(ex, ex + 3, ey + 1, main);
    c.px(ex + 1, ey + 1, '#FFF7C2');
    c.hline(ex + 1, ex + 2, ey + 2, main);
    c.px(ex, ey + 3, shade);
    c.px(ex + 3, ey + 3, shade);
  }
}

// ============================================================================
// SHARED COMPONENT STAMPERS: BACK (UP) VIEW
// ============================================================================
function drawUpSprite(c, t, pose) {
  const pal = t.palette;
  const cx = 32;
  const baseY = 14 + pose.bodyBob - pose.airLiftY;
  const headY = 14 + pose.headBob - pose.airLiftY;
  const legY = 47 - pose.airLiftY;
  const isFemale = t.gender === 'female';

  // --- 1. LEGS & SNEAKERS (BACK VIEW) ---
  const drawBackLeg = (lx, shiftY) => {
    const footBottom = 57 - pose.airLiftY + Math.min(0, shiftY);
    const kneeTop = legY + 1;
    if (t.bottomType === 'jeans') {
      c.rect(lx, kneeTop, 5, Math.max(4, footBottom - kneeTop - 2), pal.bottom);
      c.vline(lx, kneeTop, footBottom - 3, pal.bottomShade);
      c.vline(lx + 4, kneeTop, footBottom - 3, pal.bottomShade);
    } else if (t.bottomType === 'shorts') {
      c.rect(lx, kneeTop, 5, 4, pal.bottom);
      c.rect(lx + 1, kneeTop + 4, 3, Math.max(2, footBottom - (kneeTop + 4) - 2), pal.skin);
      c.rect(lx + 1, footBottom - 3, 3, 1, pal.sock);
    } else {
      c.rect(lx + 1, kneeTop + 3, 3, 2, pal.skin);
      c.rect(lx + 1, kneeTop + 5, 3, Math.max(1, footBottom - (kneeTop + 5) - 2), pal.sock);
    }
    const sy = footBottom - 2;
    c.hline(lx, lx + 4, sy, pal.shoeShade);
    c.hline(lx, lx + 4, sy + 1, pal.shoe);
    c.hline(lx, lx + 4, sy + 2, pal.soleShade);
    c.hline(lx + 1, lx + 3, sy + 2, pal.sole);
  };
  drawBackLeg(cx - 6, pose.leftFootDy);
  drawBackLeg(cx + 1, pose.rightFootDy);

  // Skirt / Waistband
  if (t.bottomType === 'skirt') {
    const skY = baseY + 32;
    c.rect(cx - 7, skY + 1, 14, 4, pal.bottom);
    c.hline(cx - 8, cx + 7, skY + 4, pal.bottom);
    c.vline(cx - 4, skY + 1, skY + 4, pal.bottomShade);
    c.vline(cx, skY + 1, skY + 4, pal.bottomShade);
    c.vline(cx + 4, skY + 1, skY + 4, pal.bottomShade);
    c.hline(cx - 8, cx + 7, skY + 5, pal.bottomShade);
  } else {
    c.rect(cx - 6, baseY + 32, 12, 3, pal.bottom);
    c.hline(cx - 6, cx + 5, baseY + 32, pal.bottomShade);
  }

  // --- 2. TORSO + ARMS + ICONIC ADVENTURE BACKPACK ---
  const ty = baseY + 22;
  const torsoHalf = isFemale ? 6 : 7;
  c.rect(cx - torsoHalf, ty, torsoHalf * 2, 11, pal.torso);
  c.hline(cx - torsoHalf, cx + torsoHalf - 1, ty + 10, pal.torsoDeep);

  // Arms
  const drawUpArm = (side, dy, raised) => {
    const ax = side < 0 ? cx - torsoHalf - 3 : cx + torsoHalf;
    const ay = ty + 1 + dy;
    const sleeveCol = t.isVest ? pal.tee : pal.torso;
    const sleeveSh = t.isVest ? pal.teeShade : pal.torsoShade;
    if (raised) {
      const rx = side < 0 ? cx - torsoHalf - 4 : cx + torsoHalf + 1;
      const ry = ty - 6;
      c.rect(rx, ry + 3, 3, 5, sleeveCol);
      c.rect(rx, ry, 3, 3, pal.skin);
    } else {
      c.rect(ax, ay, 3, t.isVest ? 4 : 7, sleeveCol);
      c.vline(side < 0 ? ax : ax + 2, ay, ay + 6, sleeveSh);
      if (t.isVest) c.rect(ax, ay + 4, 3, 3, pal.skin);
      c.rect(ax, ay + 7, 3, 3, pal.skin);
    }
  };
  const cheerUp = pose.cheerPhase === 1 || pose.cheerPhase === 2;
  drawUpArm(-1, pose.leftArmDy, cheerUp);
  drawUpArm(1, pose.rightArmDy, cheerUp || pose.throwPhase === 1);
  if (pose.throwPhase >= 1 && pose.throwPhase <= 4) {
    drawGlyphPrism(c, cx + 10, ty - 2 - (pose.throwPhase - 1) * 3, pose.throwPhase >= 3);
  }

  // Collar / Scarf back
  if (t.hasScarf) {
    c.rect(cx - 6, ty - 1, 12, 3, pal.collar);
    c.hline(cx - 5, cx + 4, ty + 1, pal.collarShade);
  } else {
    c.rect(cx - 5, ty - 1, 10, 2, pal.collar);
    c.hline(cx - 5, cx + 4, ty, pal.collarShade);
  }

  // CHUNKY ADVENTURE BACKPACK (signature Pokemon trainer silhouette from behind!)
  const bpY = ty + 1;
  c.rect(cx - 5, bpY, 10, 10, pal.pack);
  c.hline(cx - 4, cx + 3, bpY, pal.packHi); // rounded top highlight
  c.hline(cx - 5, cx + 4, bpY + 1, pal.packHi);
  c.hline(cx - 5, cx + 4, bpY + 4, pal.packShade); // flap crease
  c.vline(cx - 5, bpY + 1, bpY + 9, pal.packShade);
  c.vline(cx + 4, bpY + 1, bpY + 9, pal.packShade);
  c.hline(cx - 4, cx + 3, bpY + 9, pal.packDeep);
  // Central brass buckle clasp
  c.rect(cx - 1, bpY + 4, 2, 2, pal.buckle);
  c.hline(cx - 4, cx + 3, bpY + 8, pal.packShade);

  // --- 3. BACK HEAD, HAIR & CAP BACK ---
  // Back hair base
  c.rect(cx - 8, headY + 9, 16, 11, pal.hair);
  c.hline(cx - 7, cx + 6, headY + 20, pal.hairShade);
  c.hline(cx - 8, cx + 7, headY + 11, pal.hairHi);
  c.hline(cx - 7, cx + 6, headY + 16, pal.hairShade);
  // Ears
  c.rect(cx - 9, headY + 14, 2, 3, pal.skinShade);
  c.rect(cx + 7, headY + 14, 2, 3, pal.skinShade);

  if (t.hairStyle === 'spiky') {
    c.px(cx - 10, headY + 12, pal.hair);
    c.px(cx + 9, headY + 12, pal.hair);
    c.px(cx - 9, headY + 15, pal.hairShade);
    c.px(cx + 8, headY + 15, pal.hairShade);
    c.hline(cx - 6, cx + 5, headY + 19, pal.hairDeep);
  } else if (t.hairStyle === 'long') {
    // Flowing long dark-navy back hair reaching down over backpack top!
    c.rect(cx - 9, headY + 12, 18, 12, pal.hair);
    c.hline(cx - 8, cx + 7, headY + 14, pal.hairHi);
    c.vline(cx - 9, headY + 13, headY + 23, pal.hairShade);
    c.vline(cx + 8, headY + 13, headY + 23, pal.hairShade);
    c.hline(cx - 7, cx + 6, headY + 23, pal.hairDeep);
  } else if (t.hairStyle === 'bob') {
    c.rect(cx - 9, headY + 3, 18, 17, pal.hair);
    c.hline(cx - 6, cx + 5, headY + 2, pal.hairShade);
    c.hline(cx - 7, cx + 6, headY + 5, pal.hairHi);
    c.px(cx - 10, headY + 17, pal.hairShade);
    c.px(cx + 9, headY + 17, pal.hairShade);
  } else if (t.hairStyle === 'ponytail') {
    // Cute bouncy chestnut ponytail centered/slightly right on back of cap!
    const py = headY + 10 + pose.hairBounce;
    c.stamp(cx - 3, py, [
      '.hHHh.',
      'hHBBHh',
      'hBBBBh',
      'hBbbBh',
      '.hbbh.',
      '..hh..',
    ], { H: pal.hairHi, B: pal.hair, b: pal.hairShade, h: pal.hairDeep });
  }

  // Headgear back
  if (t.headgear === 'cap') {
    c.hline(cx - 1, cx, headY + 1, pal.capShade);
    c.stamp(cx - 9, headY + 2, [
      '....sCCCCCCCs....',
      '..sCCCHHHHHCCCs..',
      '.sCCCHHHHHHHCCCs.',
      'sCCCCCCCCCCCCCCCs',
      'sCCCCCCCCCCCCCCCs',
      'sCCCCCCdddCCCCCCs',
      '.sCCCCdwwwdCCCCs.',
    ], {
      C: pal.cap,
      H: pal.capHi,
      s: pal.capShade,
      d: pal.capDeep,
      w: pal.capWhiteShade, // classic cap back adjuster strap!
    });
  } else {
    // Bandana wrap + cute double knot tails fluttering on back!
    c.hline(cx - 9, cx + 8, headY + 6, pal.cap);
    c.hline(cx - 9, cx + 8, headY + 7, pal.capHi);
    c.hline(cx - 9, cx + 8, headY + 8, pal.capShade);
    const ry = headY + 7 + pose.hairBounce;
    c.stamp(cx - 4, ry, [
      '..sCCs..',
      '.sC..Cs.',
      'sC....Cs',
    ], { C: pal.cap, s: pal.capShade });
  }
}

// ============================================================================
// SHARED COMPONENT STAMPERS: RIGHT SIDE PROFILE VIEW (LEFT = HORIZONTAL MIRROR)
// ============================================================================
function drawRightSprite(c, t, pose) {
  const pal = t.palette;
  const cx = 32 + pose.leanX;
  const baseY = 14 + pose.bodyBob - pose.airLiftY;
  const headY = 14 + pose.headBob - pose.airLiftY;
  const legY = 47 - pose.airLiftY;
  const isFemale = t.gender === 'female';

  // --- 1. FAR ARM (behind torso) ---
  const ty = baseY + 22;
  const drawSideArm = (dx, dy, isNear, raised) => {
    const sleeveCol = t.isVest ? pal.tee : isNear ? pal.torso : pal.torsoShade;
    const sleeveHi = t.isVest ? pal.tee : pal.torsoHi;
    const sleeveSh = t.isVest ? pal.teeShade : pal.torsoDeep;
    const ax = cx - 2 + dx;
    const ay = ty + 2 + dy;
    if (raised) {
      // Throwing / cheering extended arm forward-up!
      c.rect(cx + 3, ty - 3, 6, 3, sleeveCol);
      c.rect(cx + 8, ty - 4, 3, 3, pal.skin);
      c.px(cx + 9, ty - 4, pal.skinHi);
    } else {
      c.rect(ax, ay, 4, t.isVest ? 4 : 6, sleeveCol);
      c.vline(ax, ay, ay + 5, sleeveSh);
      if (isNear) c.px(ax + 2, ay + 1, sleeveHi);
      if (t.isVest) {
        c.rect(ax, ay + 4, 3, 3, pal.skin);
      } else {
        c.hline(ax, ax + 3, ay + 5, pal.collarShade);
      }
      c.rect(ax + (dx > 0 ? 1 : 0), ay + 6, 3, 3, isNear ? pal.skin : pal.skinShade);
    }
  };

  // Far arm swings opposite near arm
  if (pose.throwPhase >= 0) {
    drawSideArm(-4, 0, false, false);
  } else {
    drawSideArm(pose.rightArmDx, pose.rightArmDy, false, pose.cheerPhase === 1 || pose.cheerPhase === 2);
  }

  // --- 2. FAR LEG & NEAR LEG (true stride separation!) ---
  const drawSideLeg = (strideDx, liftDy, isNear) => {
    const lx = cx - 3 + strideDx;
    const footBottom = 57 - pose.airLiftY + Math.min(0, liftDy);
    const topY = legY;
    const bCol = isNear ? pal.bottom : pal.bottomShade;
    const sCol = isNear ? pal.skin : pal.skinShade;
    const skCol = isNear ? pal.sock : pal.sockShade;
    const shCol = isNear ? pal.shoe : pal.shoeShade;

    if (t.bottomType === 'jeans') {
      c.rect(lx, topY, 5, Math.max(4, footBottom - topY - 2), bCol);
      if (isNear) c.vline(lx + 3, topY, footBottom - 3, pal.bottomHi);
    } else if (t.bottomType === 'shorts') {
      c.rect(lx, topY, 5, 4, bCol);
      c.rect(lx + 1, topY + 4, 3, Math.max(2, footBottom - (topY + 4) - 2), sCol);
      c.rect(lx + 1, footBottom - 3, 3, 1, skCol);
    } else {
      c.rect(lx + 1, topY + 3, 3, 2, sCol);
      c.rect(lx + 1, topY + 5, 3, Math.max(1, footBottom - (topY + 5) - 2), skCol);
    }
    // Side-facing chunky trainer sneaker (6px wide facing right!)
    const sy = footBottom - 2;
    c.hline(lx, lx + 4, sy, isNear ? pal.shoeHi : shCol);
    c.hline(lx, lx + 5, sy + 1, shCol);
    c.px(lx + 4, sy + 1, pal.sole); // white toe cap!
    c.hline(lx, lx + 5, sy + 2, isNear ? pal.sole : pal.soleShade);
  };

  // Draw far leg first, then near leg in front
  drawSideLeg(pose.rightFootDx, pose.rightFootDy, false);
  drawSideLeg(pose.leftFootDx, pose.leftFootDy, true);

  // Skirt hem in profile
  if (t.bottomType === 'skirt') {
    const skY = baseY + 32;
    c.rect(cx - 6, skY + 1, 12, 4, pal.bottom);
    c.hline(cx - 7, cx + 6, skY + 4, pal.bottom);
    c.vline(cx - 3, skY + 1, skY + 4, pal.bottomShade);
    c.vline(cx + 1, skY + 1, skY + 4, pal.bottomHi);
    c.hline(cx - 7, cx + 6, skY + 5, pal.bottomShade);
  } else {
    c.rect(cx - 5, baseY + 32, 10, 3, pal.bottom);
  }

  // --- 3. CHUNKY ADVENTURE BACKPACK ON BACK (left side of torso when facing right!) ---
  const bpX = cx - 10;
  const bpY = ty + 1;
  c.rect(bpX, bpY, 6, 10, pal.pack);
  c.hline(bpX + 1, bpX + 5, bpY, pal.packHi);
  c.vline(bpX, bpY + 1, bpY + 8, pal.packShade);
  c.hline(bpX, bpX + 5, bpY + 4, pal.packShade);
  c.hline(bpX + 1, bpX + 5, bpY + 9, pal.packDeep);
  c.rect(bpX + 1, bpY + 4, 2, 2, pal.buckle);

  // --- 4. TORSO (SIDE PROFILE) ---
  const torsoW = isFemale ? 9 : 10;
  c.rect(cx - 5, ty, torsoW, 11, pal.torso);
  c.vline(cx - 5, ty + 1, ty + 9, pal.torsoShade);
  c.vline(cx + torsoW - 6, ty + 1, ty + 9, pal.torsoHi);
  c.hline(cx - 5, cx + torsoW - 6, ty + 10, pal.torsoDeep);
  // Front tee peek + zipper edge
  c.vline(cx + torsoW - 6, ty + 1, ty + (t.isVest ? 9 : 5), pal.tee);
  c.vline(cx + torsoW - 7, ty + 2, ty + 9, pal.zip);
  // Backpack shoulder strap looping over near shoulder
  c.rect(cx - 3, ty + 1, 2, 7, pal.pack);
  c.px(cx - 2, ty + 5, pal.buckle);
  // Collar / Scarf
  if (t.hasScarf) {
    c.rect(cx - 5, ty - 1, 10, 4, pal.collar);
    c.hline(cx - 4, cx + 4, ty + 2, pal.collarShade);
  } else {
    c.rect(cx - 4, ty - 1, 8, 3, pal.collar);
    c.hline(cx - 4, cx + 3, ty + 1, pal.collarShade);
    c.rect(cx + 1, ty - 1, 3, 2, pal.skinShade);
  }

  // --- 5. HEAD IN 3/4 PROFILE FACING RIGHT (ICONIC BILL JUTTING RIGHT!) ---
  // Face profile
  c.rect(cx - 5, headY + 10, 12, 9, pal.skin);
  c.hline(cx - 4, cx + 6, headY + 19, pal.skin);
  c.hline(cx - 2, cx + 5, headY + 20, pal.skinShade);
  c.px(cx + 7, headY + 15, pal.skin); // cute little profile nose!
  c.hline(cx - 3, cx + 5, headY + 11, pal.skinShade);

  // Big expressive profile anime eye!
  const ex = cx + 1;
  const ey = headY + 13;
  c.hline(ex, ex + 2, ey, OUTLINE_HEX);
  if (isFemale) c.px(ex - 1, ey, OUTLINE_HEX);
  c.vline(ex + 2, ey + 1, ey + 3, '#EEF4FA');
  c.rect(ex, ey + 1, 2, 3, pal.eyeIris);
  c.px(ex, ey + 1, '#FFFFFF'); // bright catchlight!
  c.px(ex + 1, ey + 1, OUTLINE_HEX);
  c.px(ex + 1, ey + 2, pal.eyeDark);
  c.px(ex, ey + 3, pal.eyeHi);
  // Cheek blush & happy smile
  c.hline(cx, cx + 1, headY + 17, pal.blush);
  if (pose.happyMouth) {
    c.hline(cx + 4, cx + 6, headY + 18, '#FFFFFF');
    c.hline(cx + 4, cx + 5, headY + 19, '#D9666A');
  } else {
    c.hline(cx + 4, cx + 5, headY + 18, pal.skinDeep);
  }

  // Back & side hair silhouette
  if (t.hairStyle === 'spiky') {
    c.stamp(cx - 10, headY + 9, [
      '..hBBBBBBBBBBBBBH.',
      '.hHBBBBBBBBBBhBBHh',
      'hHBBBBBBh....hB.h.',
      '.hBBBBBh..........',
      '..hBBBh...........',
      '...hhh............',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
    // Ear peeking out cleanly
    c.rect(cx - 3, headY + 14, 2, 3, pal.skin);
    c.px(cx - 3, headY + 15, pal.skinShade);
  } else if (t.hairStyle === 'ponytail') {
    // Sweeping back ponytail bouncing dynamically!
    c.stamp(cx - 9, headY + 9, [
      '..hBBBBBBBBBBBBH.',
      '.hHBBBBBBBBhBBBHh',
      '.hBBBBBBh...hB.h.',
      '..hBBBBh.........',
      '..hBBh...........',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
    const py = headY + 9 + pose.hairBounce;
    c.stamp(cx - 14, py, [
      '..hHHh.',
      '.hHBBHh',
      'hHBBBBh',
      'hBBbbh.',
      '.hbbh..',
      '..hh...',
    ], { H: pal.hairHi, B: pal.hair, b: pal.hairShade, h: pal.hairDeep });
    c.rect(cx - 2, headY + 14, 2, 3, pal.skin);
  } else if (t.hairStyle === 'bob') {
    c.stamp(cx - 9, headY + 1, [
      '....hBBBBBBBBh....',
      '..hHBBBBBBBBBBHh..',
      '.hHBBBBHBBHBBBBHh.',
      'hBBBBBBBBBBBBBBBBh',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
    c.stamp(cx - 10, headY + 9, [
      '.hBBBBBBBBBBBBBH.',
      'hHBBBBBBBBhBBhBHh',
      'hBBBBBBBh..hh..h.',
      'hBBBBBBh.........',
      'hBBBBBh..........',
      '.hBBh............',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
    c.rect(cx - 2, headY + 14, 2, 3, pal.skin);
  } else if (t.hairStyle === 'long') {
    c.stamp(cx - 10, headY + 9, [
      '.hBBBBBBBBBBBBBH.',
      'hHBBBBHBBBBhBBBHh',
      'hBBBBBBBh..hBBBh.',
      'hBBBBBBh....hhh..',
      'hBBBBBBh.........',
      'hBBBBBh..........',
      'hBBBBh...........',
      '.hhhh............',
    ], { H: pal.hairHi, B: pal.hair, h: pal.hairShade });
    c.rect(cx - 2, headY + 14, 2, 3, pal.skin);
  }

  // Headgear in side profile!
  if (t.headgear === 'cap') {
    c.hline(cx - 2, cx - 1, headY + 1, pal.capShade);
    c.stamp(cx - 9, headY + 2, [
      '....sCCCCCCWWs....',
      '..sCCCHHHHWWWWs...',
      '.sCCCHHHHHWWWWWs..',
      'sCCCCCCCCCWWWWWWs.',
      'sCCCCCCCCCWWWWWWs.',
      'sCCCCCCCCCwwWWWWs.',
    ], {
      C: pal.cap,
      H: pal.capHi,
      s: pal.capShade,
      W: pal.capWhite,
      w: pal.capWhiteShade,
    });
    // Emblem peek on front curve of cap
    c.rect(cx + 4, headY + 4, 2, 3, pal.emblem);
    c.px(cx + 5, headY + 5, pal.emblemShade);
    // ICONIC JUTTING POKEMON BASEBALL CAP VISOR BILL pointing right!
    c.hline(cx - 7, cx + 10, headY + 8, pal.capHi);
    c.hline(cx - 6, cx + 12, headY + 9, pal.cap);
    c.hline(cx - 2, cx + 11, headY + 10, pal.capDeep);
  } else {
    // Sporty Coral Bandana + fluttering twin tails streaming behind!
    c.stamp(cx - 9, headY + 5, [
      '.sCCCCCCWWCCCWWs.',
      'sCCCCCCCWWWCCWWWs',
      'sCCCCCCCCWWCCWWCs',
      '.dCCCCCCCCCCCCCCd',
    ], { C: pal.cap, W: pal.capWhite, s: pal.capShade, d: pal.capDeep });
    const ry = headY + 6 + pose.hairBounce;
    c.stamp(cx - 15, ry, [
      'sCCC..',
      '.sCCC.',
      'sCC...',
    ], { C: pal.cap, s: pal.capShade });
  }

  // --- 6. NEAR ARM (on top of torso, with dynamic Prism Throw!) ---
  if (pose.throwPhase >= 0) {
    if (pose.throwPhase === 0) {
      drawSideArm(-3, -1, true, false);
      drawGlyphPrism(c, cx - 4, ty + 4, false);
    } else if (pose.throwPhase === 1) {
      // Full wind-up arm cocked back holding glowing Glyph Prism!
      c.rect(cx - 7, ty - 2, 5, 3, t.isVest ? pal.tee : pal.torso);
      c.rect(cx - 9, ty - 3, 3, 3, pal.skin);
      drawGlyphPrism(c, cx - 10, ty - 6, false);
    } else if (pose.throwPhase === 2) {
      // Mid-throw whip forward!
      c.rect(cx + 2, ty + 1, 6, 3, t.isVest ? pal.tee : pal.torsoHi);
      c.rect(cx + 7, ty, 3, 3, pal.skin);
      drawGlyphPrism(c, cx + 11, ty - 1, false);
    } else if (pose.throwPhase === 3) {
      // Prism released forward with cyan/gold flash!
      c.rect(cx + 3, ty - 1, 7, 3, t.isVest ? pal.tee : pal.torsoHi);
      c.rect(cx + 9, ty - 2, 3, 3, pal.skin);
      drawGlyphPrism(c, cx + 15, ty - 5, true);
    } else if (pose.throwPhase === 4) {
      // Heroic follow-through & sparkle trail
      c.rect(cx + 3, ty, 6, 3, t.isVest ? pal.tee : pal.torsoHi);
      c.rect(cx + 8, ty, 3, 3, pal.skin);
      drawGlyphPrism(c, cx + 19, ty - 8, true);
    } else {
      // Confident finish stance
      c.rect(cx + 2, ty + 1, 5, 3, t.isVest ? pal.tee : pal.torsoHi);
      c.rect(cx + 6, ty + 1, 3, 3, pal.skin);
    }
  } else if (pose.cheerPhase === 1 || pose.cheerPhase === 2) {
    // Raised victorious fist in side profile!
    c.rect(cx + 1, ty - 5, 3, 6, t.isVest ? pal.tee : pal.torsoHi);
    c.rect(cx + 1, ty - 8, 3, 3, pal.skin);
    c.px(cx + 5, ty - 10, '#FFE866');
    c.px(cx + 6, ty - 9, '#FFFFFF');
  } else {
    drawSideArm(pose.leftArmDx, pose.leftArmDy, true, false);
  }
}

/**
 * Draws a vibrant glowing Glyph Prism (the monster-catching crystalline prism!).
 */
function drawGlyphPrism(c, px, py, withBurst) {
  c.stamp(px - 2, py - 2, [
    '..g..',
    '.gCg.',
    'gCWCg',
    '.gBg.',
    '..g..',
  ], {
    g: '#FFD95A',
    C: '#4CF0FF',
    W: '#FFFFFF',
    B: '#28A9E0',
  });
  if (withBurst) {
    c.px(px - 4, py, '#FFFFFF');
    c.px(px + 4, py, '#FFFFFF');
    c.px(px, py - 4, '#FFE66D');
    c.px(px, py + 4, '#FFE66D');
  }
}

// ============================================================================
// PART 4: OUTLINE + FOOT BASELINE PINNING (STRICT y = 58!)
// ============================================================================
function applyCharcoalOutline(rgba, w, h) {
  const out = new Uint8ClampedArray(rgba);
  const OR = 0x1c;
  const OG = 0x22;
  const OB = 0x2d;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (rgba[idx + 3] > 20) continue;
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

function pinFootBaseline(outlinedRgba, targetLowestY) {
  let lowestY = -1;
  for (let y = CELL - 1; y >= 0 && lowestY < 0; y--) {
    for (let x = 0; x < CELL; x++) {
      if (outlinedRgba[(y * CELL + x) * 4 + 3] > 20) {
        lowestY = y;
        break;
      }
    }
  }
  if (lowestY < 0 || lowestY === targetLowestY) return Buffer.from(outlinedRgba);
  const shiftY = targetLowestY - lowestY;
  const shifted = Buffer.alloc(CELL * CELL * 4, 0);
  for (let y = 0; y < CELL; y++) {
    const destY = y + shiftY;
    if (destY < 0 || destY >= CELL) continue;
    const srcStart = y * CELL * 4;
    const dstStart = destY * CELL * 4;
    shifted.set(outlinedRgba.subarray(srcStart, srcStart + CELL * 4), dstStart);
  }
  return shifted;
}

function renderFrame(trainer, action, dir, frameIdx) {
  const pose = getPoseParams(action, frameIdx);
  let canvas = new PixelCanvas(CELL, CELL);
  if (dir === 'down') {
    drawDownSprite(canvas, trainer, pose);
  } else if (dir === 'up') {
    drawUpSprite(canvas, trainer, pose);
  } else if (dir === 'right') {
    drawRightSprite(canvas, trainer, pose);
  } else {
    // Render right natively and mirror cleanly for left!
    drawRightSprite(canvas, trainer, pose);
    canvas = canvas.mirrorHorizontal();
  }

  const outlined = applyCharcoalOutline(canvas.buf, CELL, CELL);
  // Pin grounded actions strictly to y = 58; allow subtle 3px hop on victory_emote mid-jump frames
  const targetY =
    action === 'victory_emote' && (frameIdx === 1 || frameIdx === 2)
      ? FOOT_BASELINE_Y - 3
      : FOOT_BASELINE_Y;
  return pinFootBaseline(outlined, targetY);
}

async function buildTrainerAtlas(trainer) {
  const atlasBuf = Buffer.alloc(ATLAS_W * ATLAS_H * 4, 0);
  const framesJson = {};
  const previewFrames = {};
  let frameIndex = 0;

  for (const anim of ANIM_SPECS) {
    for (const dir of DIRS) {
      for (let i = 0; i < anim.count; i++) {
        const frameBuf = renderFrame(trainer, anim.action, dir, i);
        const frameKey = `${anim.action}_${dir}_${i}`;

        const dstCol = frameIndex % ATLAS_COLS;
        const dstRow = Math.floor(frameIndex / ATLAS_COLS);
        const dx = dstCol * CELL;
        const dy = dstRow * CELL;
        for (let y = 0; y < CELL; y++) {
          const srcOff = y * CELL * 4;
          const dstOff = ((dy + y) * ATLAS_W + dx) * 4;
          atlasBuf.set(frameBuf.subarray(srcOff, srcOff + CELL * 4), dstOff);
        }

        framesJson[frameKey] = {
          frame: { x: dx, y: dy, w: CELL, h: CELL },
          rotated: false,
          trimmed: false,
          spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL },
          sourceSize: { w: CELL, h: CELL },
          pivot: { x: 0.5, y: Number((FOOT_BASELINE_Y / CELL).toFixed(5)) },
        };

        if (
          frameKey === 'idle_down_0' ||
          frameKey === 'walk_down_2' ||
          frameKey === 'idle_right_0' ||
          frameKey === 'walk_right_0' ||
          frameKey === 'idle_left_0' ||
          frameKey === 'idle_up_0' ||
          frameKey === 'prism_throw_right_3' ||
          frameKey === 'victory_emote_down_1'
        ) {
          previewFrames[frameKey] = frameBuf;
        }

        frameIndex++;
      }
    }
  }

  const atlasWebpPath = path.join(OUT_CHAR_DIR, `${trainer.id}.webp`);
  const atlasJsonPath = path.join(OUT_CHAR_DIR, `${trainer.id}.json`);

  await sharp(atlasBuf, { raw: { width: ATLAS_W, height: ATLAS_H, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(atlasWebpPath);

  const jsonPayload = {
    frames: framesJson,
    meta: {
      app: 'glyphkin-pokemon-kid-compositor',
      version: '2.0',
      image: `${trainer.id}.webp`,
      format: 'RGBA8888',
      size: { w: ATLAS_W, h: ATLAS_H },
      scale: '1',
      footBaselineY: FOOT_BASELINE_Y,
      ankleCollider: { width: 22, height: 14, offsetX: 21, offsetY: 46 },
      bodyType: 'teen',
      license: 'CC0 / OGA-BY 3.0',
    },
  };
  fs.writeFileSync(atlasJsonPath, JSON.stringify(jsonPayload, null, 2));

  const kb = fs.statSync(atlasWebpPath).size / 1024;
  return { kb, previewFrames };
}

// ============================================================================
// PART 5: 3x VISUAL QA CONTACT SHEET BUILDER
// ============================================================================
async function buildQaContactSheet(results) {
  const rowH = 160;
  const colW = 148;
  const pad = 16;
  const previewOrder = [
    'idle_down_0',
    'walk_down_2',
    'idle_right_0',
    'walk_right_0',
    'idle_left_0',
    'idle_up_0',
    'prism_throw_right_3',
    'victory_emote_down_1',
  ];
  const sheetW = pad * 2 + 148 + previewOrder.length * colW;
  const sheetH = pad * 2 + results.length * rowH;

  const composites = [];
  for (let r = 0; r < results.length; r++) {
    const { trainer, portraitPath, previewFrames } = results[r];
    const ry = pad + r * rowH;

    // Portrait card on dark slate + subtle green border
    const cardBg = await sharp({
      create: { width: 132, height: 132, channels: 4, background: { r: 22, g: 32, b: 46, alpha: 255 } },
    })
      .png()
      .toBuffer();
    composites.push({ input: cardBg, left: pad, top: ry + 14 });
    composites.push({ input: portraitPath, left: pad + 2, top: ry + 16 });

    // 8 sprite frames scaled 2x (128x128) over sunlit meadow tiles + red y=58 baseline!
    for (let c = 0; c < previewOrder.length; c++) {
      const key = previewOrder[c];
      const bx = pad + 148 + c * colW;
      const meadowBg = await sharp({
        create: { width: 132, height: 132, channels: 4, background: { r: 58, g: 108, b: 74, alpha: 255 } },
      })
        .png()
        .toBuffer();
      const lineBuf = await sharp({
        create: { width: 128, height: 2, channels: 4, background: { r: 255, g: 95, b: 95, alpha: 180 } },
      })
        .png()
        .toBuffer();
      const sprite2x = await sharp(previewFrames[key], { raw: { width: CELL, height: CELL, channels: 4 } })
        .resize(128, 128, { kernel: sharp.kernel.nearest })
        .png()
        .toBuffer();

      composites.push({ input: meadowBg, left: bx, top: ry + 14 });
      composites.push({ input: lineBuf, left: bx + 2, top: ry + 16 + FOOT_BASELINE_Y * 2 });
      composites.push({ input: sprite2x, left: bx + 2, top: ry + 16 });
    }
  }

  fs.mkdirSync(path.dirname(QA_SHEET_OUT), { recursive: true });
  await sharp({
    create: {
      width: sheetW,
      height: sheetH,
      channels: 4,
      background: { r: 16, g: 22, b: 32, alpha: 255 },
    },
  })
    .composite(composites)
    .png()
    .toFile(QA_SHEET_OUT);

  return QA_SHEET_OUT;
}

async function main() {
  console.log('=== Compiling 6 Pokemon-Kid Starter Portraits & 112-Frame Sprite Atlases ===');
  const results = [];

  for (const trainer of TRAINERS) {
    const rawPortraitPath = path.join(ARTIFACT_DIR, trainer.rawPortrait);
    if (!fs.existsSync(rawPortraitPath)) {
      throw new Error(`Missing raw portrait image: ${rawPortraitPath}`);
    }
    const outPortraitPath = path.join(OUT_CHAR_DIR, `${trainer.id}_portrait.webp`);
    const pKb = await compilePortraitWebp(
      rawPortraitPath,
      outPortraitPath,
      trainer.chroma,
      trainer.flopPortrait
    );
    const { kb: aKb, previewFrames } = await buildTrainerAtlas(trainer);
    console.log(
      `  OK ${trainer.id.padEnd(15)} portrait=${pKb.toFixed(1)} KB (128x128)  atlas=${aKb.toFixed(1)} KB (112f, 512x896)`
    );
    results.push({ trainer, portraitPath: outPortraitPath, previewFrames });
  }

  // Update fallback hero portrait in public/assets/trainers/explorer_hero.webp
  const cobaltPortrait = path.join(OUT_CHAR_DIR, 'boy_cobalt_portrait.webp');
  if (fs.existsSync(cobaltPortrait)) {
    fs.mkdirSync(path.dirname(OUT_HERO_FALLBACK), { recursive: true });
    fs.copyFileSync(cobaltPortrait, OUT_HERO_FALLBACK);
    console.log(`  OK Updated fallback hero portrait -> public/assets/trainers/explorer_hero.webp`);
  }

  const sheetPath = await buildQaContactSheet(results);
  console.log(`\nSaved visual QA contact sheet -> ${sheetPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
