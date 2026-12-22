import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { execSync } from 'node:child_process';

const ROOT = 'C:/Users/Z/.gemini/antigravity/scratch/glyphkin';
const STEPS_DIR = 'C:/Users/Z/.gemini/antigravity/brain/bd88c093-067b-490c-8e45-fd6c43658607/.system_generated/steps';

const GEN_MAP = {
  // Batch 1 (steps/267)
  AJwHwn82fTxY32R7MwN7: { kind: 'backdrop', out: 'assets-raw/world/home_row_meadows_battle.png' },
  eFwoGLpOrfQN7a52eDtM: { kind: 'tiles', out: 'assets-raw/world/home_row_tiles.png' },
  SZoVtGFGiacYWEqGPP48: { kind: 'dojo', out: 'assets-raw/world/scribe_dojo.png' },
  '7SRWZC4yhdTpuqFpvqeh': { kind: 'vfx', out: 'assets-raw/world/elemental_fx.png' },
  wkcM2DSR6yUMcOJsKSaG: { kind: 'cover', out: 'assets-raw/world/cover_2x3.png' },
  '9lNdLjjjrSSoMPIkgb4b': { kind: 'monster', out: 'assets-raw/monsters/gk_010.png' },
  WgDT68tQjX2B4nchRko4: { kind: 'monster', out: 'assets-raw/monsters/gk_011.png' },
  kzlgzr0mC1mmnK2EC4Ws: { kind: 'monster', out: 'assets-raw/monsters/gk_012.png' },
  UWz8dl8v2pM88XrHt8s8: { kind: 'monster', out: 'assets-raw/monsters/gk_013.png' },
  PtiQe6YzPolaJIkRsvBH: { kind: 'monster', out: 'assets-raw/monsters/gk_014.png' },
  qVcajjWO6Ft26eUWoTFB: { kind: 'monster', out: 'assets-raw/monsters/gk_015.png' },
  // Batch 2 (steps/229)
  SRkS6V7WZcdeOPFE1f7b: { kind: 'monster', out: 'assets-raw/monsters/gk_016.png' },
  BjODB77efZF6uNylt0B2: { kind: 'monster', out: 'assets-raw/monsters/gk_017.png' },
  '8hHYXpB0s2blrFF4wSeM': { kind: 'monster', out: 'assets-raw/monsters/gk_018.png' },
  tcs6ehxmfwdtLhrA1t3d: { kind: 'monster', out: 'assets-raw/monsters/gk_019.png' },
  GqrYaVbv0rtTrofjHkpI: { kind: 'monster', out: 'assets-raw/monsters/gk_022.png' },
  IZUP9tdT8kpJSrUq7sKq: { kind: 'monster', out: 'assets-raw/monsters/gk_025.png' },
  zwLgZ43ryG4TqS27M2rF: { kind: 'monster', out: 'assets-raw/monsters/gk_106.png' },
};

function stripMagentaSimple(rgba, w, h) {
  const out = Buffer.from(rgba);
  const visited = new Uint8Array(w * h);
  const isMag = (r, g, b) => (r > 165 && b > 165 && g < 115 && Math.abs(r - b) < 80);
  const q = new Int32Array(w * h);
  let head = 0, tail = 0;
  const seed = (x, y) => {
    const p = y * w + x;
    if (visited[p]) return;
    const i = p * 4;
    if (isMag(out[i], out[i + 1], out[i + 2])) { visited[p] = 1; q[tail++] = p; }
  };
  for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
  for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
  while (head < tail) {
    const p = q[head++];
    out[p * 4 + 3] = 0;
    const x = p % w, y = (p - x) / w;
    for (const np of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
      if (np >= 0 && !visited[np]) {
        const i = np * 4;
        if (isMag(out[i], out[i + 1], out[i + 2])) { visited[np] = 1; q[tail++] = np; }
      }
    }
  }
  // Remove interior pure-magenta pockets & soft fringe
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (out[i + 3] > 0 && out[i] > 215 && out[i + 2] > 215 && out[i + 1] < 55) {
      out[i + 3] = 0;
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        const i = p * 4;
        if (out[i + 3] === 0) continue;
        if (out[(p - 1) * 4 + 3] === 0 || out[(p + 1) * 4 + 3] === 0 || out[(p - w) * 4 + 3] === 0 || out[(p + w) * 4 + 3] === 0) {
          if (out[i] > 120 && out[i + 2] > 120 && out[i + 1] < Math.min(out[i], out[i + 2]) - 28) {
            out[i + 3] = 0;
          }
        }
      }
    }
  }
  return out;
}

async function main() {
  fs.mkdirSync(path.join(ROOT, 'assets-raw/monsters'), { recursive: true });
  fs.mkdirSync(path.join(ROOT, 'assets-raw/world'), { recursive: true });
  fs.mkdirSync(path.join(ROOT, 'public/assets/backgrounds'), { recursive: true });
  fs.mkdirSync(path.join(ROOT, 'public/assets/world'), { recursive: true });
  fs.mkdirSync(path.join(ROOT, 'public/assets/vfx'), { recursive: true });

  const b1 = JSON.parse(fs.readFileSync(path.join(STEPS_DIR, '267/output.txt'), 'utf8'));
  const b2 = JSON.parse(fs.readFileSync(path.join(STEPS_DIR, '229/output.txt'), 'utf8'));
  const allMedia = [...(b1.media ?? []), ...(b2.media ?? [])];

  let downloaded = 0;
  for (const m of allMedia) {
    const spec = GEN_MAP[m.generation_id];
    if (!spec) continue;
    const dest = path.join(ROOT, spec.out);
    const url = m.master_url || m.url;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch ${m.generation_id}: ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(dest, buf);
    downloaded++;
    console.log(`Downloaded ${spec.out} (${(buf.length / 1024).toFixed(1)} KB)`);
  }
  console.log(`Total downloaded: ${downloaded}/18`);

  // Process World Art & Cover into public/assets/
  await sharp(path.join(ROOT, 'assets-raw/world/home_row_meadows_battle.png'))
    .resize(1280, 720, { fit: 'cover' })
    .webp({ quality: 88, effort: 5 })
    .toFile(path.join(ROOT, 'public/assets/backgrounds/home_row_meadows_battle.webp'));

  await sharp(path.join(ROOT, 'assets-raw/world/home_row_tiles.png'))
    .resize(256, 256, { kernel: 'mitchell' })
    .webp({ quality: 90, effort: 5 })
    .toFile(path.join(ROOT, 'public/assets/world/home_row_tiles.webp'));

  // Chroma-key Scribe Dojo cottage
  {
    const src = path.join(ROOT, 'assets-raw/world/scribe_dojo.png');
    const meta = await sharp(src).metadata();
    const raw = await sharp(src).ensureAlpha().raw().toBuffer();
    const keyed = stripMagentaSimple(raw, meta.width, meta.height);
    await sharp(keyed, { raw: { width: meta.width, height: meta.height, channels: 4 } })
      .trim()
      .resize(280, 280, { fit: 'inside', kernel: 'mitchell' })
      .webp({ lossless: true, effort: 5 })
      .toFile(path.join(ROOT, 'public/assets/world/scribe_dojo.webp'));
  }

  // Chroma-key Elemental VFX sheet
  {
    const src = path.join(ROOT, 'assets-raw/world/elemental_fx.png');
    const meta = await sharp(src).metadata();
    const raw = await sharp(src).ensureAlpha().raw().toBuffer();
    const keyed = stripMagentaSimple(raw, meta.width, meta.height);
    await sharp(keyed, { raw: { width: meta.width, height: meta.height, channels: 4 } })
      .resize(384, 256, { fit: 'fill', kernel: 'mitchell' })
      .webp({ lossless: true, effort: 5 })
      .toFile(path.join(ROOT, 'public/assets/vfx/elemental_fx.webp'));
  }

  await sharp(path.join(ROOT, 'assets-raw/world/cover_2x3.png'))
    .resize(600, 900, { fit: 'cover' })
    .webp({ quality: 88, effort: 5 })
    .toFile(path.join(ROOT, 'public/assets/cover_2x3.webp'));

  console.log('Processed all 5 world/VFX/cover assets into public/assets/!');
  execSync('node scripts/build-sprites.mjs', { cwd: ROOT, stdio: 'inherit' });
}

main().catch((e) => { console.error(e); process.exit(1); });
