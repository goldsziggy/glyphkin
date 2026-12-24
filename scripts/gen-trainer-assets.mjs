/**
 * Downloads and compiles all Track 1 Trainer & Scribe Master cinematic assets:
 * - 10 16-bit Pixel Portraits -> public/assets/trainers/<id>.webp (128x128 lossless WebP, #FF00FF chroma-keyed)
 * - 6 Embossed Gym Seals      -> public/assets/seals/<biome>.webp (64x64 lossless WebP, #FF00FF chroma-keyed)
 * - 5 Mono SFX Stingers       -> public/assets/audio/sfx/<id>.ogg (48 kHz Mono Opus, -18 LUFS, <= 8 KB)
 * - 3 Stereo Music Themes     -> public/assets/audio/music/<id>.ogg (48 kHz Stereo Opus, 72k, -19 LUFS)
 * - Optimizes public/assets/world/map_home_row_meadows.webp (quality: 82) for cold-boot headroom (< 3.00 MB)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { GROUPS, masterFile } from './master-audio.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const IMAGE_POLL_FILE =
  process.argv[2] ??
  'C:/Users/Z/.gemini/antigravity/brain/e187c5f6-e220-4d65-a431-66ff58764888/.system_generated/steps/1309/output.txt';
const AUDIO_POLL_FILE =
  process.argv[3] ??
  'C:/Users/Z/.gemini/antigravity/brain/e187c5f6-e220-4d65-a431-66ff58764888/.system_generated/steps/1310/output.txt';

const IMAGE_SPECS = [
  { sessionId: 'eq48xXzFbN9IqNkcBckO', raw: 'assets-raw/trainers/boss_home_row.png', out: 'public/assets/trainers/boss_home_row.webp', size: 128 },
  { sessionId: 'biMO9xejbTInseVC9Wzd', raw: 'assets-raw/trainers/boss_canopy.png', out: 'public/assets/trainers/boss_canopy.webp', size: 128 },
  { sessionId: 'NOGyYowH9QcNQQLBIiQs', raw: 'assets-raw/trainers/boss_caverns.png', out: 'public/assets/trainers/boss_caverns.webp', size: 128 },
  { sessionId: 'jAXFmiaUdgKCifVuaOdt', raw: 'assets-raw/trainers/boss_citadel.png', out: 'public/assets/trainers/boss_citadel.webp', size: 128 },
  { sessionId: 'gqV1JkU1MpmdAUQ4OqYX', raw: 'assets-raw/trainers/boss_foundry.png', out: 'public/assets/trainers/boss_foundry.webp', size: 128 },
  { sessionId: 'wgdsKuBjfi4S2YI5OBCJ', raw: 'assets-raw/trainers/boss_abyss.png', out: 'public/assets/trainers/boss_abyss.webp', size: 128 },
  { sessionId: 'CRF5ow76Nem7UdCXCb44', raw: 'assets-raw/trainers/apprentice_scout.png', out: 'public/assets/trainers/apprentice_scout.webp', size: 128 },
  { sessionId: 'ApOnnjff2d3f83uyRAtF', raw: 'assets-raw/trainers/apprentice_scholar.png', out: 'public/assets/trainers/apprentice_scholar.webp', size: 128 },
  { sessionId: '9G74KXtC6q8pLgt6ohjH', raw: 'assets-raw/trainers/apprentice_rival.png', out: 'public/assets/trainers/apprentice_rival.webp', size: 128 },
  { sessionId: 'joNgbApmQDiBRzDCGv7q', raw: 'assets-raw/trainers/explorer_hero.png', out: 'public/assets/trainers/explorer_hero.webp', size: 128 },
  { sessionId: 'OrBsiQyrgiBAvelBsujN', raw: 'assets-raw/seals/HomeRowMeadows.png', out: 'public/assets/seals/HomeRowMeadows.webp', size: 64 },
  { sessionId: 'zDXMOzIyfRIk3JoMCwGL', raw: 'assets-raw/seals/CanopyReach.png', out: 'public/assets/seals/CanopyReach.webp', size: 64 },
  { sessionId: 'lnBzJuUeAm0XjPGAy4A9', raw: 'assets-raw/seals/SunkenCaverns.png', out: 'public/assets/seals/SunkenCaverns.webp', size: 64 },
  { sessionId: '0gXq52eWztzKAFCtXyw5', raw: 'assets-raw/seals/TwinPeakCitadel.png', out: 'public/assets/seals/TwinPeakCitadel.webp', size: 64 },
  { sessionId: 'kJZRwTMuRDgYyhUCOnNR', raw: 'assets-raw/seals/ClockworkFoundry.png', out: 'public/assets/seals/ClockworkFoundry.webp', size: 64 },
  { sessionId: '75GAHyo1bcyWejVahlHk', raw: 'assets-raw/seals/InkwellAbyss.png', out: 'public/assets/seals/InkwellAbyss.webp', size: 64 },
];

const AUDIO_SPECS = [
  { sessionId: 'PU6wKtwAciVXqsoNzpGg', group: 'sfx', raw: 'assets-raw/audio/sfx/trainer_exclamation.mp3', out: 'public/assets/audio/sfx/trainer_exclamation.ogg' },
  { sessionId: 'fVzmANGnwp39kuwpPoi1', group: 'sfx', raw: 'assets-raw/audio/sfx/vs_shutter_slam.mp3', out: 'public/assets/audio/sfx/vs_shutter_slam.ogg' },
  { sessionId: 'Z6blx1K7FZXlU1T2wFXS', group: 'sfx', raw: 'assets-raw/audio/sfx/prism_throw_pop.mp3', out: 'public/assets/audio/sfx/prism_throw_pop.ogg' },
  { sessionId: 'bvNwKJq3gWvyNsO1BBSJ', group: 'sfx', raw: 'assets-raw/audio/sfx/ko_slowmo_boom.mp3', out: 'public/assets/audio/sfx/ko_slowmo_boom.ogg' },
  { sessionId: 'LyMeRyOuIis22TEvl35e', group: 'sfx', raw: 'assets-raw/audio/sfx/seal_stamp_clink.mp3', out: 'public/assets/audio/sfx/seal_stamp_clink.ogg' },
  { sessionId: 'J424lA1P7mSocWn91E53', group: 'music', raw: 'assets-raw/audio/music/trainer_eyes_meet.mp3', out: 'public/assets/audio/music/trainer_eyes_meet.ogg' },
  { sessionId: 'GbddeCrfXmJbFgWN1NQ2', group: 'music', raw: 'assets-raw/audio/music/victory_trainer_fanfare.mp3', out: 'public/assets/audio/music/victory_trainer_fanfare.ogg' },
  { sessionId: 'BrJ5lS4Oe4LatJUuVEdp', group: 'music', raw: 'assets-raw/audio/music/victory_gym_seal_anthem.mp3', out: 'public/assets/audio/music/victory_gym_seal_anthem.ogg' },
];

function buildUrlMap(pollJson) {
  const map = new Map();
  const links = pollJson.generation_links ?? [];
  for (const item of links) {
    const url = item.download_url || item.fallback_download_url;
    if (!url) continue;
    // Extract session_id from .../content_generation/<sessionId>/<generationId>/...
    const m = url.match(/content_generation\/([^/]+)\//);
    if (m) {
      map.set(m[1], {
        generationId: item.generation_id,
        url,
        fallback: item.fallback_download_url,
      });
    }
  }
  return map;
}

async function downloadFile(url, fallbackUrl, destPath) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  for (const candidate of [url, fallbackUrl].filter(Boolean)) {
    try {
      const res = await fetch(candidate);
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(destPath, buf);
      return buf.length;
    } catch {
      // try fallback
    }
  }
  throw new Error(`Failed to download ${destPath}`);
}

function isMagentaBg(r, g, b, tol = 78) {
  const dr = 255 - r;
  const db = 255 - b;
  const magentaScore = Math.min(r, b) - g;
  return (dr <= tol && db <= tol && g <= tol + 25) || (magentaScore > 65 && r > 155 && b > 155);
}

/**
 * Flood-fills contiguous #FF00FF magenta background from borders, despills 2px fringe,
 * trims transparent padding, centers onto a square targetSize canvas, and writes lossless WebP.
 */
async function compileChromaKeyWebp(rawPath, outPath, targetSize) {
  const { data, info } = await sharp(rawPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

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
    if (rgba[p + 3] === 0 || isMagentaBg(rgba[p], rgba[p + 1], rgba[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed all 4 borders
  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  // BFS flood-fill exterior magenta
  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    rgba[p + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x + 1 < width) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y + 1 < height) tryEnqueue(x, y + 1);
  }

  // Also clear any isolated bright pure-magenta interior holes (e.g., between arms/ribbons)
  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    if (rgba[p + 3] > 0) {
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      if (r >= 220 && b >= 220 && g <= 45) {
        rgba[p + 3] = 0;
      }
    }
  }

  // 2-pass magenta fringe cleanup on pixels bordering transparency
  for (let pass = 0; pass < 2; pass++) {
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
        const magentaExcess = Math.min(r, b) - g;
        if (magentaExcess > 48) {
          toZero.push(idx);
        } else if (magentaExcess > 16) {
          // Despill magenta fringe into dark neutral charcoal outline
          const avg = Math.round((r + b) * 0.35 + g * 0.3);
          rgba[p] = Math.min(r, avg + 12);
          rgba[p + 2] = Math.min(b, avg + 12);
        }
      }
    }
    for (const idx of toZero) {
      rgba[idx * 4 + 3] = 0;
    }
  }

  // Find tight non-transparent bounding box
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

  const cropX = maxX >= minX ? Math.max(0, minX - 2) : 0;
  const cropY = maxY >= minY ? Math.max(0, minY - 2) : 0;
  const cropW = maxX >= minX ? Math.min(width - cropX, maxX - minX + 5) : width;
  const cropH = maxY >= minY ? Math.min(height - cropY, maxY - minY + 5) : height;

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const innerSize = targetSize - 4;
  const resized = await sharp(Buffer.from(rgba), { raw: { width, height, channels: 4 } })
    .extract({ left: cropX, top: cropY, width: cropW, height: cropH })
    .resize(innerSize, innerSize, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: sharp.kernel.lanczos3,
    })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: targetSize,
      height: targetSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resized, left: 2, top: 2 }])
    .webp({ lossless: true, effort: 6 })
    .toFile(outPath);

  return fs.statSync(outPath).size / 1024;
}

async function main() {
  const imgPoll = JSON.parse(fs.readFileSync(IMAGE_POLL_FILE, 'utf8'));
  const audPoll = JSON.parse(fs.readFileSync(AUDIO_POLL_FILE, 'utf8'));
  const imgMap = buildUrlMap(imgPoll);
  const audMap = buildUrlMap(audPoll);

  const generationIds = [];

  console.log('=== Compiling 16 Trainer Portraits & Gym Seals ===');
  for (const spec of IMAGE_SPECS) {
    const entry = imgMap.get(spec.sessionId);
    if (!entry) throw new Error(`Missing image session ${spec.sessionId}`);
    generationIds.push(entry.generationId);
    const rawAbs = path.join(ROOT, spec.raw);
    const outAbs = path.join(ROOT, spec.out);
    await downloadFile(entry.url, entry.fallback, rawAbs);
    const kb = await compileChromaKeyWebp(rawAbs, outAbs, spec.size);
    console.log(`  OK ${spec.out} (${spec.size}x${spec.size}, ${kb.toFixed(1)} KB)`);
  }

  console.log('\n=== Mastering 5 Mono SFX Stingers + 3 Stereo Music Themes ===');
  const groupByName = new Map(GROUPS.map((g) => [g.name, g]));
  for (const spec of AUDIO_SPECS) {
    const entry = audMap.get(spec.sessionId);
    if (!entry) throw new Error(`Missing audio session ${spec.sessionId}`);
    generationIds.push(entry.generationId);
    const rawAbs = path.join(ROOT, spec.raw);
    const outAbs = path.join(ROOT, spec.out);
    await downloadFile(entry.url, entry.fallback, rawAbs);
    const cfg = groupByName.get(spec.group);
    const kb = masterFile(rawAbs, outAbs, cfg);
    console.log(`  OK ${spec.out} (${cfg.channels}ch, ${kb.toFixed(1)} KB)`);
  }

  // Re-compress Home-Row Meadows map for safe < 3.00 MB cold-boot headroom
  const meadowsPath = path.join(ROOT, 'public', 'assets', 'world', 'map_home_row_meadows.webp');
  if (fs.existsSync(meadowsPath)) {
    const beforeKb = fs.statSync(meadowsPath).size / 1024;
    if (beforeKb > 220) {
      const buf = await sharp(meadowsPath).webp({ quality: 82, effort: 6 }).toBuffer();
      fs.writeFileSync(meadowsPath, buf);
      const afterKb = buf.length / 1024;
      console.log(`\n=== Cold-Boot Headroom Optimization ===`);
      console.log(`  map_home_row_meadows.webp: ${beforeKb.toFixed(1)} KB -> ${afterKb.toFixed(1)} KB`);
    }
  }

  // Update credit ledger
  const ledgerPath = path.join(ROOT, 'assets-raw', 'elevenlabs-v1-credit-ledger.json');
  if (fs.existsSync(ledgerPath)) {
    const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
    ledger.trainerCinematicsV1_5 = {
      description: '10 16-bit pixel trainer/boss/hero portraits + 6 embossed gym seals + 5 Mono SFX stingers + 3 Stereo music themes (eyes meet, trainer fanfare, gym seal anthem)',
      images: { count: 16, credits: 6496 },
      sfx: { count: 5, credits: 9 },
      music: { count: 3, credits: 675 },
      totalCredits: 7180,
      flowId: 'KAt4w441NifI2DYt439R',
      generationIds,
    };
    fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2));
    console.log(`\nUpdated ${ledgerPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
