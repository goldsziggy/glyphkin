/**
 * Masters raw ElevenLabs audio files in assets-raw/audio/ into public/assets/audio/:
 * - cries & sfx: Mono (-ac 1) 48 kHz Opus (.ogg), -18 LUFS, < 4ms head silence trimmed, <= 8.0 KB
 * - vo: Mono (-ac 1) 48 kHz Opus (.ogg), -18 LUFS
 * - music: Stereo (-ac 2) 48 kHz Opus (.ogg), 72k bitrate, -19 LUFS (I=-19:TP=-1.5:LRA=8), no silence trim
 *
 * CLI usage:
 *   node scripts/master-audio.mjs
 *   node scripts/master-audio.mjs --only=music
 *   node scripts/master-audio.mjs --only=sfx,cries
 *   node scripts/master-audio.mjs music/sanctuary_meadows.mp3 sfx/aether_pip.mp3
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'assets-raw', 'audio');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'audio');

export const GROUPS = [
  {
    name: 'cries',
    channels: 1,
    bitrate: '28k',
    targetLufs: -18,
    lra: 7,
    trimSilence: true,
    maxKb: 8.0,
    application: 'audio',
  },
  {
    name: 'sfx',
    channels: 1,
    bitrate: '28k',
    targetLufs: -18,
    lra: 7,
    trimSilence: true,
    maxKb: 8.0,
    application: 'audio',
  },
  {
    name: 'vo',
    channels: 1,
    bitrate: '32k',
    targetLufs: -18,
    lra: 7,
    trimSilence: true,
    maxKb: 200,
    application: 'voip',
  },
  {
    name: 'music',
    channels: 2,
    bitrate: '72k',
    targetLufs: -19,
    lra: 8,
    trimSilence: false,
    maxKb: 1600,
    application: 'audio',
  },
];

const GROUP_BY_NAME = new Map(GROUPS.map((g) => [g.name, g]));

export function measureLufs(filePath, targetLufs = -18, lra = 7) {
  const res = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-nostats',
      '-i',
      filePath,
      '-af',
      `loudnorm=I=${targetLufs}:TP=-1.5:LRA=${lra}:print_format=json`,
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' }
  );
  const combined = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
  const m = combined.match(/"input_i"\s*:\s*"([^"]+)"/);
  if (m && m[1] !== '-inf') {
    const val = Number(m[1]);
    if (Number.isFinite(val)) return val;
  }
  return null;
}

export function masterFile(inPath, outPath, cfg) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const baseFilters = [];
  if (cfg.trimSilence) {
    // Trim leading dead silence so percussive cues start within < 4ms
    baseFilters.push('silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB');
  }
  baseFilters.push(`loudnorm=I=${cfg.targetLufs}:TP=-1.5:LRA=${cfg.lra}`);

  const encode = (bitrate, extraBoostDb = 0) => {
    const filters = [...baseFilters];
    if (extraBoostDb > 0.5) {
      filters.push(`volume=${extraBoostDb.toFixed(1)}dB`, 'alimiter=limit=0.89:attack=2:release=40');
    }
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        inPath,
        '-ac',
        String(cfg.channels),
        '-ar',
        '48000',
        '-af',
        filters.join(','),
        '-c:a',
        'libopus',
        '-b:a',
        bitrate,
        '-vbr',
        'on',
        '-application',
        cfg.application,
        outPath,
      ],
      { stdio: 'pipe' }
    );
  };

  let boostDb = 0;
  encode(cfg.bitrate, boostDb);

  // Two-pass corrective boost for very short percussive transients if loudnorm under-shot -18 LUFS
  if (cfg.name === 'cries' || cfg.name === 'sfx') {
    const lufs = measureLufs(outPath, cfg.targetLufs, cfg.lra);
    if (lufs !== null && lufs < -22.5) {
      boostDb = Math.min(14, cfg.targetLufs - lufs);
      encode(cfg.bitrate, boostDb);
    }
  }

  let sizeKb = fs.statSync(outPath).size / 1024;
  if ((cfg.name === 'cries' || cfg.name === 'sfx') && sizeKb > cfg.maxKb) {
    encode('20k', boostDb);
    sizeKb = fs.statSync(outPath).size / 1024;
  }
  if ((cfg.name === 'cries' || cfg.name === 'sfx') && sizeKb > cfg.maxKb) {
    encode('16k', boostDb);
    sizeKb = fs.statSync(outPath).size / 1024;
  }
  return sizeKb;
}

function parseCliArgs(argv) {
  let onlyGroups = null;
  const fileSpecs = [];

  for (const arg of argv) {
    if (arg.startsWith('--only=')) {
      const list = arg
        .slice('--only='.length)
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (list.length > 0) {
        onlyGroups = new Set(list);
      }
    } else if (!arg.startsWith('--')) {
      fileSpecs.push(arg);
    }
  }

  return { onlyGroups, fileSpecs };
}

function resolveIndividualFileTask(spec) {
  const normalized = spec.replace(/\\/g, '/');
  let inPath = path.isAbsolute(spec) ? spec : path.resolve(ROOT, spec);
  if (!fs.existsSync(inPath)) {
    const underRaw = path.join(RAW_DIR, normalized);
    if (fs.existsSync(underRaw)) {
      inPath = underRaw;
    }
  }
  if (!fs.existsSync(inPath)) {
    throw new Error(`Audio source file not found: ${spec}`);
  }

  const relToRaw = path.relative(RAW_DIR, inPath).replace(/\\/g, '/');
  const firstSegment = relToRaw.split('/')[0];
  const cfg = GROUP_BY_NAME.get(firstSegment) ?? GROUP_BY_NAME.get('sfx');
  const stem = path.parse(inPath).name;
  const outPath = path.join(OUT_DIR, cfg.name, `${stem}.ogg`);
  return { inPath, outPath, cfg, stem };
}

function main() {
  const { onlyGroups, fileSpecs } = parseCliArgs(process.argv.slice(2));
  let total = 0;
  let over8k = 0;

  if (fileSpecs.length > 0) {
    for (const spec of fileSpecs) {
      const { inPath, outPath, cfg, stem } = resolveIndividualFileTask(spec);
      if (onlyGroups && !onlyGroups.has(cfg.name)) continue;
      const kb = masterFile(inPath, outPath, cfg);
      total++;
      if ((cfg.name === 'cries' || cfg.name === 'sfx') && kb > cfg.maxKb) {
        over8k++;
      }
      const chLabel = cfg.channels === 2 ? 'stereo' : 'mono';
      console.log(`[master-audio] ${cfg.name}/${stem}.ogg (${chLabel}, ${cfg.targetLufs} LUFS) -> ${kb.toFixed(2)} KB`);
    }
  } else {
    for (const cfg of GROUPS) {
      if (onlyGroups && !onlyGroups.has(cfg.name)) continue;
      const srcGroup = path.join(RAW_DIR, cfg.name);
      const dstGroup = path.join(OUT_DIR, cfg.name);
      fs.mkdirSync(dstGroup, { recursive: true });
      if (!fs.existsSync(srcGroup)) continue;

      const files = fs
        .readdirSync(srcGroup)
        .filter((f) => /\.(mp3|wav|ogg|m4a|flac)$/i.test(f))
        .sort();
      for (const file of files) {
        const stem = path.parse(file).name;
        const inPath = path.join(srcGroup, file);
        const outPath = path.join(dstGroup, `${stem}.ogg`);
        const kb = masterFile(inPath, outPath, cfg);
        total++;
        if ((cfg.name === 'cries' || cfg.name === 'sfx') && kb > cfg.maxKb) {
          over8k++;
        }
        const chLabel = cfg.channels === 2 ? 'stereo' : 'mono';
        console.log(`[master-audio] ${cfg.name}/${stem}.ogg (${chLabel}, ${cfg.targetLufs} LUFS) -> ${kb.toFixed(2)} KB`);
      }
    }
  }

  console.log(`[master-audio] Mastered ${total} Opus .ogg files (cries/sfx > 8KB: ${over8k}).`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
