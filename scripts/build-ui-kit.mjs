#!/usr/bin/env node
/**
 * Compiles Direction C ("Tactile Keycap & Toybox Desk") illustrated UI assets
 * into clean transparent-alpha & 9-slice WebP graphics under public/assets/ui/.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ART = 'C:/Users/Z/.gemini/antigravity/brain/e187c5f6-e220-4d65-a431-66ff58764888';
const OUT = 'C:/Dev/Repos/goldsziggy/glyphkin/public/assets/ui';
fs.mkdirSync(OUT, { recursive: true });

/**
 * Flood-fill outer #FF00FF magenta background + smooth anti-aliased edge despill.
 * Preserves interior colors (including purple Gloom crescent & pastel holo shimmer!).
 */
function chromaKeyMagenta(data, w, h) {
  const visited = new Uint8Array(w * h);
  const bg = new Uint8Array(w * h);

  const isMagentaBg = (idx) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    return r > 155 && b > 155 && g < 115 && (r - g) > 70 && (b - g) > 70;
  };

  // BFS flood fill from all 4 image edges so interior purple/pink pixels are 100% protected!
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const push = (x, y) => {
    const p = y * w + x;
    if (visited[p]) return;
    const idx = p * 4;
    if (isMagentaBg(idx)) {
      visited[p] = 1;
      bg[p] = 1;
      queue[tail++] = p;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Pass 1: Clear flood-filled outer magenta
  for (let p = 0; p < w * h; p++) {
    if (bg[p]) {
      const idx = p * 4;
      data[idx] = 0;
      data[idx + 1] = 0;
      data[idx + 2] = 0;
      data[idx + 3] = 0;
    }
  }

  // Pass 2: 2-pixel fringe despill on pixels bordering transparent background
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        const idx = p * 4;
        if (data[idx + 3] === 0) continue;
        const touchesBg =
          data[(p - 1) * 4 + 3] === 0 ||
          data[(p + 1) * 4 + 3] === 0 ||
          data[(p - w) * 4 + 3] === 0 ||
          data[(p + w) * 4 + 3] === 0;
        if (!touchesBg) continue;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const magScore = Math.min(r, b) - g;
        if (magScore > 48) {
          // Pure magenta fringe pixel -> clear cleanly
          data[idx + 3] = 0;
        } else if (magScore > 14) {
          // Soft anti-aliased edge -> despill magenta tint & feather alpha
          const excess = Math.min(r, b) - g;
          data[idx] = Math.max(0, r - excess * 0.65);
          data[idx + 2] = Math.max(0, b - excess * 0.65);
          data[idx + 3] = Math.max(40, Math.round(data[idx + 3] * (1 - magScore / 70)));
        }
      }
    }
  }
}

function getOpaqueBounds(data, w, h, rx = 0, ry = 0, rw = w, rh = h) {
  let minX = rx + rw;
  let minY = ry + rh;
  let maxX = rx - 1;
  let maxY = ry - 1;
  for (let y = ry; y < ry + rh; y++) {
    for (let x = rx; x < rx + rw; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  const pad = 2;
  const left = Math.max(rx, minX - pad);
  const top = Math.max(ry, minY - pad);
  const right = Math.min(rx + rw - 1, maxX + pad);
  const bottom = Math.min(ry + rh - 1, maxY + pad);
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

async function compileKeyedSprite(srcFile, outName, maxW, maxH) {
  const { data, info } = await sharp(path.join(ART, srcFile))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  chromaKeyMagenta(data, info.width, info.height);
  const bounds = getOpaqueBounds(data, info.width, info.height);
  if (!bounds) throw new Error(`No opaque pixels in ${srcFile}`);
  const outPath = path.join(OUT, outName);
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract(bounds)
    .resize(maxW, maxH, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 95 })
    .toFile(outPath);
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`✓ ${outName} (${kb} KB)`);
}

async function compilePanel(srcFile, outName, targetW, targetH) {
  const outPath = path.join(OUT, outName);
  await sharp(path.join(ART, srcFile))
    .resize(targetW, targetH, { fit: 'fill' })
    .webp({ quality: 90 })
    .toFile(outPath);
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`✓ ${outName} (${kb} KB)`);
}

async function main() {
  // 1) 9-Slice Walnut Tray Frame (512x512 crisp square)
  await compilePanel('ui_c_tray_frame_1798052410665.jpg', 'tray_frame.webp', 512, 512);

  // 2) Maple Wood Board & Pinned Graph-Paper Pad
  await compilePanel('ui_c_wood_board_1798052425979.jpg', 'wood_board.webp', 640, 360);
  await compilePanel('ui_c_graph_pad_v2_1798052439987.jpg', 'graph_pad.webp', 640, 360);

  // 3) Transparent Chroma-Keyed Sprites: Ribbon, Holo Star, Spacebar Button
  await compileKeyedSprite('ui_c_ribbon_banner_1798052410158.jpg', 'ribbon_banner.webp', 560, 180);
  await compileKeyedSprite('ui_c_holo_star_1798052411981.jpg', 'holo_star.webp', 192, 192);
  await compileKeyedSprite('ui_c_spacebar_btn_1798052426884.jpg', 'spacebar_btn.webp', 420, 128);

  // 4) Split 2x2 Sculpted Keycap Tiles -> 4 individual WebPs
  {
    const { data, info } = await sharp(path.join(ART, 'ui_c_keycaps_2x2_1798052409821.jpg'))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    chromaKeyMagenta(data, info.width, info.height);
    const hw = Math.floor(info.width / 2);
    const hh = Math.floor(info.height / 2);
    const cells = [
      ['keycap_cream.webp', 0, 0],
      ['keycap_mint.webp', hw, 0],
      ['keycap_sky.webp', 0, hh],
      ['keycap_amber.webp', hw, hh],
    ];
    for (const [name, rx, ry] of cells) {
      const b = getOpaqueBounds(data, info.width, info.height, rx, ry, hw, hh);
      const outPath = path.join(OUT, name);
      await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
        .extract(b)
        .resize(240, 240, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 92, alphaQuality: 95 })
        .toFile(outPath);
      console.log(`✓ ${name} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
    }
  }

  // 5) Split 5-in-a-row Element Mini Keycaps by exact opaque horizontal runs -> 5 individual icons
  {
    const { data, info } = await sharp(path.join(ART, 'ui_c_element_keycaps_1798052427867.jpg'))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    chromaKeyMagenta(data, info.width, info.height);

    // Find exact horizontal opaque spans (5 separated keycaps)
    const runs = [];
    let inRun = false;
    let startX = 0;
    for (let x = 0; x < info.width; x++) {
      let hasOpaque = false;
      for (let y = 0; y < info.height; y++) {
        if (data[(y * info.width + x) * 4 + 3] > 25) {
          hasOpaque = true;
          break;
        }
      }
      if (hasOpaque && !inRun) {
        inRun = true;
        startX = x;
      } else if (!hasOpaque && inRun) {
        inRun = false;
        if (x - startX > 20) runs.push([startX, x - 1]);
      }
    }
    if (inRun && info.width - startX > 20) runs.push([startX, info.width - 1]);
    if (runs.length !== 5) {
      throw new Error(`Expected 5 element keycap runs, found ${runs.length}`);
    }

    const names = [
      'el_ember.webp',
      'el_tide.webp',
      'el_volt.webp',
      'el_terra.webp',
      'el_gloom.webp',
    ];
    for (let i = 0; i < 5; i++) {
      const [rx, rxEnd] = runs[i];
      const b = getOpaqueBounds(data, info.width, info.height, rx, 0, rxEnd - rx + 1, info.height);
      const outPath = path.join(OUT, names[i]);
      await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
        .extract(b)
        .resize(96, 96, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 92, alphaQuality: 95 })
        .toFile(outPath);
      console.log(`✓ ${names[i]} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB, span ${rx}..${rxEnd})`);
    }
  }

  let total = 0;
  for (const f of fs.readdirSync(OUT)) {
    total += fs.statSync(path.join(OUT, f)).size;
  }
  console.log(`\nTotal Direction C UI Image Kit: ${(total / 1024).toFixed(1)} KB across ${fs.readdirSync(OUT).length} WebP files.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
