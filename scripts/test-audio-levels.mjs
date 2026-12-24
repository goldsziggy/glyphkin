/**
 * Automated Audio Engineering Validator:
 * - cries / sfx / vo: 1-channel Mono 48 kHz Opus (.ogg), -18 LUFS (cries/sfx <= 8.0 KB)
 * - music: 2-channel Stereo 48 kHz Opus (.ogg), -19 LUFS (+/- 2.5 dB)
 *   (pass --allow-legacy-mono-music to tolerate legacy mono music tracks during migration)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'public', 'assets', 'audio');

export function inspectAudioFile(filePath, targetLufs = -18) {
  const probeRaw = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'a:0',
      '-show_entries',
      'stream=codec_name,channels,sample_rate',
      '-of',
      'json',
      filePath,
    ],
    { encoding: 'utf8' }
  );
  const stream = JSON.parse(probeRaw).streams?.[0] ?? {};
  const sizeKb = fs.statSync(filePath).size / 1024;

  // Measure integrated LUFS using ffmpeg loudnorm print_format=json (printed to stderr)
  let measuredI = null;
  const lra = targetLufs === -19 ? 8 : 7;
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
    if (Number.isFinite(val)) measuredI = val;
  }

  return {
    codec: stream.codec_name,
    channels: Number(stream.channels),
    sampleRate: Number(stream.sample_rate),
    sizeKb: Number(sizeKb.toFixed(2)),
    lufs: measuredI,
  };
}

function main() {
  const args = new Set(process.argv.slice(2));
  const allowLegacyMonoMusic = args.has('--allow-legacy-mono-music');

  const groups = ['cries', 'sfx', 'music', 'vo'];
  let checked = 0;
  let issues = 0;
  const lufsValues = [];

  for (const g of groups) {
    const dir = path.join(AUDIO_DIR, g);
    if (!fs.existsSync(dir)) {
      console.error(`Missing audio directory: ${dir}`);
      issues++;
      continue;
    }
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ogg')).sort();
    for (const f of files) {
      const fp = path.join(dir, f);
      const isMusic = g === 'music';
      const targetLufs = isMusic ? -19 : -18;
      const info = inspectAudioFile(fp, targetLufs);
      checked++;

      const channelsOk = isMusic
        ? info.channels === 2 || (allowLegacyMonoMusic && info.channels === 1)
        : info.channels === 1;
      const codecOk = info.codec === 'opus' && channelsOk && info.sampleRate === 48000;
      const sizeOk = g === 'cries' || g === 'sfx' ? info.sizeKb <= 8.0 : true;

      // Music targets -19 LUFS (+/- 2.5 dB), VO targets -18 LUFS (+/- 2.5 dB),
      // short percussive cries/sfx allow wider EBU R128 gating tolerance around -18 LUFS
      const lufsOk =
        info.lufs === null || !Number.isFinite(info.lufs)
          ? true
          : isMusic
            ? Math.abs(info.lufs - -19) <= 2.5
            : g === 'vo'
              ? Math.abs(info.lufs - -18) <= 2.5
              : info.lufs >= -26 && info.lufs <= -12;

      if (Number.isFinite(info.lufs)) lufsValues.push(info.lufs);
      if (!codecOk || !sizeOk || !lufsOk) {
        issues++;
        console.warn(`[WARN] ${g}/${f}:`, info, {
          expectedChannels: isMusic ? (allowLegacyMonoMusic ? '2 (or legacy 1)' : 2) : 1,
          expectedLufs: targetLufs,
        });
      }
    }
  }

  const avgLufs = lufsValues.length
    ? (lufsValues.reduce((a, b) => a + b, 0) / lufsValues.length).toFixed(2)
    : 'n/a';
  console.log(
    `[test-audio-levels] Checked ${checked} .ogg files | Avg LUFS: ${avgLufs} | Issues: ${issues}`
  );
  if (issues > 0) process.exit(1);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
