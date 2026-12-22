#!/usr/bin/env node
/**
 * Masters all raw ElevenLabs audio files in assets-raw/audio/ into public/assets/audio/:
 * - Format: Mono 48 kHz Opus (.ogg)
 * - Loudness: Normalized to -18 LUFS (EBU R128 loudnorm)
 * - Leading silence trimmed < 4ms for crisp zero-latency typing & battle SFX/cries
 * - Bitrate tuned so cries & UI/foley SFX stay <= 8 KB while sounding crisp
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'assets-raw', 'audio');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'audio');

const GROUPS = [
  { name: 'cries', bitrate: '28k', trimSilence: true, maxKb: 8.0 },
  { name: 'sfx', bitrate: '28k', trimSilence: true, maxKb: 8.0 },
  { name: 'vo', bitrate: '32k', trimSilence: true, maxKb: 200 },
  { name: 'music', bitrate: '48k', trimSilence: false, maxKb: 950 },
];

function measureLufs(filePath) {
  const res = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-nostats', '-i', filePath, '-af', 'loudnorm=I=-18:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'],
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

function masterFile(inPath, outPath, cfg) {
  const baseFilters = [];
  if (cfg.trimSilence) {
    // Trim leading & trailing dead silence so onset is < 4ms and percussive cues normalize accurately
    baseFilters.push('silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB');
  }
  baseFilters.push('loudnorm=I=-18:TP=-1.5:LRA=7');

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
        '1',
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
        cfg.name === 'vo' ? 'voip' : 'audio',
        outPath,
      ],
      { stdio: 'pipe' }
    );
  };

  let boostDb = 0;
  encode(cfg.bitrate, boostDb);

  // Two-pass corrective boost for very short percussive transients if loudnorm under-shot -18 LUFS
  if (cfg.name === 'cries' || cfg.name === 'sfx') {
    const lufs = measureLufs(outPath);
    if (lufs !== null && lufs < -22.5) {
      boostDb = Math.min(14, -18 - lufs);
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

function main() {
  let total = 0;
  let over8k = 0;
  for (const cfg of GROUPS) {
    const srcGroup = path.join(RAW_DIR, cfg.name);
    const dstGroup = path.join(OUT_DIR, cfg.name);
    fs.mkdirSync(dstGroup, { recursive: true });
    if (!fs.existsSync(srcGroup)) continue;

    const files = fs.readdirSync(srcGroup).filter((f) => /\.(mp3|wav|ogg|m4a)$/i.test(f)).sort();
    for (const file of files) {
      const stem = path.parse(file).name;
      const inPath = path.join(srcGroup, file);
      const outPath = path.join(dstGroup, `${stem}.ogg`);
      const kb = masterFile(inPath, outPath, cfg);
      total++;
      if ((cfg.name === 'cries' || cfg.name === 'sfx') && kb > 8.0) {
        over8k++;
      }
      console.log(`[master-audio] ${cfg.name}/${stem}.ogg -> ${kb.toFixed(2)} KB`);
    }
  }
  console.log(`[master-audio] Mastered ${total} Opus .ogg files (cries/sfx > 8KB: ${over8k}).`);
}

main();
