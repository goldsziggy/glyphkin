#!/usr/bin/env node
/**
 * Glyphkin v3.0 — Official Trailer Master Assembler & Audio Loudness Masterer
 *
 * Joins all captured 1080p60 gameplay clips + 1080p60 motion-graphics cards in
 * `storyboard.mjs` TIMELINE order with crisp transitions (`xfade` / hard beat-cuts),
 * mixes the 4-Act Stereo Soundtrack + millisecond-locked foley/cry cues through
 * EBU R128 broadcast loudnorm (`-14 LUFS`, `-1.0 dBTP`), encodes the final Steam-ready
 * `docs/trailer/glyphkin-official-trailer.mp4`, and generates a 4x4 visual QA contact
 * sheet + `docs/trailer/trailer-telemetry.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  AUDIO_ROOT,
  BUILD_DIR,
  CARDS_MANIFEST,
  CLIPS_MANIFEST,
  OUT_CONTACT_SHEET,
  OUT_MP4,
  OUT_TELEMETRY,
  TIMELINE,
  TRAILER_DIR,
  VIDEO_FPS,
} from './storyboard.mjs';

fs.mkdirSync(TRAILER_DIR, { recursive: true });
fs.mkdirSync(BUILD_DIR, { recursive: true });

function ffprobeDuration(filePath) {
  const res = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf8' }
  );
  if (res.status !== 0) {
    throw new Error(`ffprobe failed for ${filePath}: ${res.stderr}`);
  }
  return parseFloat(res.stdout.trim());
}

function ffprobeVideoMeta(filePath) {
  const res = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_streams',
      '-show_format',
      '-of',
      'json',
      filePath,
    ],
    { encoding: 'utf8' }
  );
  return JSON.parse(res.stdout);
}

function measureLoudness(filePath) {
  const res = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-i',
      filePath,
      '-af',
      'ebur128=peak=true',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' }
  );
  const text = `${res.stdout}\n${res.stderr}`;
  const iMatch = text.match(/Integrated loudness:[\s\S]*?I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
  const tpMatch = text.match(/True peak:[\s\S]*?Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/);
  return {
    integratedLufs: iMatch ? Number(iMatch[1]) : null,
    truePeakDbfs: tpMatch ? Number(tpMatch[1]) : null,
  };
}

function run() {
  if (!fs.existsSync(CLIPS_MANIFEST)) {
    throw new Error(`Missing ${CLIPS_MANIFEST} — run capture-clips.mjs first.`);
  }
  if (!fs.existsSync(CARDS_MANIFEST)) {
    throw new Error(`Missing ${CARDS_MANIFEST} — run render-cards.mjs first.`);
  }

  const clipsData = JSON.parse(fs.readFileSync(CLIPS_MANIFEST, 'utf8'));
  const cardsData = JSON.parse(fs.readFileSync(CARDS_MANIFEST, 'utf8'));

  // 1. Resolve ordered segments & exact timeline offsets (accounting for xfade overlaps)
  const segments = [];
  let cursorSec = 0;
  const actStarts = {};

  for (let i = 0; i < TIMELINE.length; i += 1) {
    const item = TIMELINE[i];
    const meta = item.kind === 'card' ? cardsData[item.id] : clipsData.clips?.[item.id];
    if (!meta || !meta.path || !fs.existsSync(meta.path)) {
      throw new Error(`Missing media for timeline segment "${item.id}" (${item.kind}).`);
    }
    const dur = ffprobeDuration(meta.path);
    const xfade = i === 0 ? null : item.transitionIn;
    const overlap = xfade ? Math.min(xfade.duration, dur * 0.35) : 0;
    const startSec = Math.max(0, cursorSec - overlap);
    if (actStarts[item.act] === undefined) {
      actStarts[item.act] = startSec;
    }

    segments.push({
      ...item,
      filePath: meta.path,
      durationSec: dur,
      startSec: Number(startSec.toFixed(3)),
      endSec: Number((startSec + dur).toFixed(3)),
      overlapSec: Number(overlap.toFixed(3)),
      xfadeType: xfade?.type || null,
      cues: meta.cues || [],
    });
    cursorSec = startSec + dur;
  }

  const totalDurationSec = Number(cursorSec.toFixed(3));
  console.log(`[assemble] Timeline resolved: ${segments.length} segments -> ${totalDurationSec}s total`);
  console.log('[assemble] Act cue points (sec):', actStarts);

  // 2. Assemble silent master 1080p60 video with exact xfade / concat transitions
  const videoMasterPath = path.join(BUILD_DIR, 'trailer-video-master.mp4');
  const vInputs = [];
  const vFilters = [];

  segments.forEach((seg, idx) => {
    vInputs.push('-i', seg.filePath);
    vFilters.push(`[${idx}:v]fps=${VIDEO_FPS},settb=AVTB,setpts=PTS-STARTPTS,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v${idx}]`);
  });

  let curLabel = '[v0]';
  let curLen = segments[0].durationSec;
  for (let i = 1; i < segments.length; i += 1) {
    const seg = segments[i];
    const outLabel = i === segments.length - 1 ? '[vfinal]' : `[vx${i}]`;
    if (seg.xfadeType && seg.overlapSec > 0) {
      const offset = Math.max(0, curLen - seg.overlapSec);
      vFilters.push(
        `${curLabel}[v${i}]xfade=transition=${seg.xfadeType}:duration=${seg.overlapSec.toFixed(3)}:offset=${offset.toFixed(3)}${outLabel}`
      );
      curLen = offset + seg.durationSec;
    } else {
      vFilters.push(`${curLabel}[v${i}]concat=n=2:v=1:a=0${outLabel}`);
      curLen += seg.durationSec;
    }
    curLabel = outLabel;
  }

  const vFilterFile = path.join(BUILD_DIR, 'video-filter.txt');
  fs.writeFileSync(vFilterFile, vFilters.join(';\n'));

  console.log('[assemble] Encoding 1080p60 video master...');
  const vRes = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      ...vInputs,
      '-filter_complex',
      vFilters.join(';'),
      '-map',
      '[vfinal]',
      '-r',
      String(VIDEO_FPS),
      '-c:v',
      'libx264',
      '-profile:v',
      'high',
      '-level',
      '4.2',
      '-preset',
      'medium',
      '-crf',
      '18',
      '-color_range',
      'tv',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-pix_fmt',
      'yuv420p',
      videoMasterPath,
    ],
    { encoding: 'utf8' }
  );
  if (vRes.status !== 0) {
    throw new Error(`Video assembly failed:\n${vRes.stderr}`);
  }
  const actualVideoDur = ffprobeDuration(videoMasterPath);
  console.log(`[assemble] Video master encoded -> ${actualVideoDur.toFixed(2)}s`);

  // 3. Build 4-Phase Stereo Soundtrack + Millisecond-Locked Foley & Monster Cries!
  const tAct1World = actStarts.act1_world ?? 5.0;
  const tAct2 = actStarts.act2_combat ?? 18.0;
  const tAct3 = actStarts.act3_boss ?? 45.0;
  const tFinale = actStarts.act4_finale ?? Math.max(52, actualVideoDur - 9.8);

  const musicTracks = [
    {
      path: path.join(AUDIO_ROOT, 'music', 'title_dojo.ogg'),
      startSec: 0,
      endSec: tAct1World + 0.65,
      seekSec: 0,
      fadeIn: 0.05,
      fadeOut: 0.65,
      vol: 0.52,
    },
    {
      path: path.join(AUDIO_ROOT, 'music', 'meadow_living_breeze_96bpm.ogg'),
      startSec: Math.max(0, tAct1World - 0.15),
      endSec: tAct2 + 0.45,
      seekSec: 2.0,
      fadeIn: 0.5,
      fadeOut: 0.55,
      vol: 0.52,
    },
    {
      path: path.join(AUDIO_ROOT, 'music', 'battle_mid_fmfunk_124bpm.ogg'),
      startSec: Math.max(0, tAct2 - 0.08),
      endSec: tAct3 + 0.4,
      seekSec: 0,
      fadeIn: 0.2,
      fadeOut: 0.45,
      vol: 0.56,
    },
    {
      path: path.join(AUDIO_ROOT, 'music', 'battle_scribe_boss_138bpm.ogg'),
      startSec: Math.max(0, tAct3 - 0.08),
      endSec: tFinale + 0.45,
      seekSec: 0,
      fadeIn: 0.18,
      fadeOut: 0.5,
      vol: 0.6,
    },
    {
      path: path.join(AUDIO_ROOT, 'music', 'victory_gym_seal_anthem.ogg'),
      startSec: Math.max(0, tFinale - 0.06),
      endSec: actualVideoDur,
      seekSec: 0,
      fadeIn: 0.15,
      fadeOut: 1.15,
      vol: 0.62,
    },
  ];

  // Collect all foley/cry cues mapped to global timeline ms
  const allCues = [];
  for (const seg of segments) {
    for (const c of seg.cues) {
      const abs = path.join(AUDIO_ROOT, c.relPath);
      if (!fs.existsSync(abs)) continue;
      const globalMs = Math.round(seg.startSec * 1000 + c.ms);
      if (globalMs >= 0 && globalMs <= (actualVideoDur - 0.25) * 1000) {
        allCues.push({ ms: globalMs, absPath: abs, relPath: c.relPath, vol: c.vol ?? 0.7 });
      }
    }
  }
  allCues.sort((a, b) => a.ms - b.ms);
  console.log(`[assemble] Mixing ${musicTracks.length} stereo music acts + ${allCues.length} foley/cry cues...`);

  // Build FFmpeg audio mix in clean chunks (keeps filter graph fast and well within arg limits)
  const audioMasterWav = path.join(BUILD_DIR, 'trailer-audio-master.wav');
  const musicBusWav = path.join(BUILD_DIR, 'bus-music.wav');

  // 3A. Render Music Bus
  {
    const mInputs = [];
    const mFilters = [];
    const mLabels = [];
    musicTracks.forEach((tr, idx) => {
      mInputs.push('-i', tr.path);
      const dur = Math.max(0.5, tr.endSec - tr.startSec);
      const delayMs = Math.round(tr.startSec * 1000);
      const fOutSt = Math.max(0, dur - tr.fadeOut);
      mFilters.push(
        `[${idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=start=${tr.seekSec.toFixed(2)}:duration=${dur.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=${tr.fadeIn.toFixed(2)},afade=t=out:st=${fOutSt.toFixed(2)}:d=${tr.fadeOut.toFixed(2)},volume=${tr.vol.toFixed(2)},adelay=${delayMs}|${delayMs}[m${idx}]`
      );
      mLabels.push(`[m${idx}]`);
    });
    mFilters.push(
      `${mLabels.join('')}amix=inputs=${mLabels.length}:duration=longest:dropout_transition=0:normalize=0,atrim=0:${actualVideoDur.toFixed(3)}[mout]`
    );
    const mfPath = path.join(BUILD_DIR, 'music-filter.txt');
    fs.writeFileSync(mfPath, mFilters.join(';\n'));
    const mRes = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        ...mInputs,
        '-filter_complex',
        mFilters.join(';'),
        '-map',
        '[mout]',
        '-c:a',
        'pcm_s16le',
        '-ar',
        '48000',
        '-ac',
        '2',
        musicBusWav,
      ],
      { encoding: 'utf8' }
    );
    if (mRes.status !== 0) throw new Error(`Music bus mix failed:\n${mRes.stderr}`);
  }

  // 3B. Render Foley/Cry sub-buses in batches of 40 cues so Windows command-line stays tiny!
  const sfxBusPaths = [];
  const BATCH = 40;
  for (let b = 0; b < allCues.length; b += BATCH) {
    const chunk = allCues.slice(b, b + BATCH);
    const busOut = path.join(BUILD_DIR, `bus-sfx-${sfxBusPaths.length}.wav`);
    const sInputs = [];
    const sFilters = [];
    const sLabels = [];
    chunk.forEach((c, idx) => {
      sInputs.push('-i', c.absPath);
      sFilters.push(
        `[${idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${(c.vol * 0.72).toFixed(2)},adelay=${c.ms}|${c.ms}[s${idx}]`
      );
      sLabels.push(`[s${idx}]`);
    });
    sFilters.push(
      `${sLabels.join('')}amix=inputs=${sLabels.length}:duration=longest:dropout_transition=0:normalize=0,atrim=0:${actualVideoDur.toFixed(3)}[sout]`
    );
    const sfPath = path.join(BUILD_DIR, `sfx-filter-${sfxBusPaths.length}.txt`);
    fs.writeFileSync(sfPath, sFilters.join(';\n'));
    const sRes = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        ...sInputs,
        '-filter_complex',
        sFilters.join(';'),
        '-map',
        '[sout]',
        '-c:a',
        'pcm_s16le',
        '-ar',
        '48000',
        '-ac',
        '2',
        busOut,
      ],
      { encoding: 'utf8' }
    );
    if (sRes.status !== 0) throw new Error(`SFX batch ${sfxBusPaths.length} mix failed:\n${sRes.stderr}`);
    sfxBusPaths.push(busOut);
  }

  // 3C. Master Music + SFX buses with broadcast loudnorm (-14 LUFS, -1.0 dBTP)
  {
    const busInputs = ['-i', musicBusWav, ...sfxBusPaths.flatMap((p) => ['-i', p])];
    const busLabels = ['[0:a]', ...sfxBusPaths.map((_, i) => `[${i + 1}:a]`)];
    const masterFilter = `${busLabels.join('')}amix=inputs=${busLabels.length}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.94,loudnorm=I=-14:TP=-1.0:LRA=9,afade=t=out:st=${Math.max(0, actualVideoDur - 0.85).toFixed(3)}:d=0.85[aout]`;
    const aRes = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        ...busInputs,
        '-filter_complex',
        masterFilter,
        '-map',
        '[aout]',
        '-c:a',
        'pcm_s16le',
        '-ar',
        '48000',
        '-ac',
        '2',
        audioMasterWav,
      ],
      { encoding: 'utf8' }
    );
    if (aRes.status !== 0) throw new Error(`Master audio mix failed:\n${aRes.stderr}`);
  }

  // 4. Mux final Steam-ready 1080p60 MP4 (+faststart, 256kbps Stereo AAC)
  const muxRes = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      videoMasterPath,
      '-i',
      audioMasterWav,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-b:a',
      '256k',
      '-movflags',
      '+faststart',
      '-shortest',
      OUT_MP4,
    ],
    { encoding: 'utf8' }
  );
  if (muxRes.status !== 0) {
    throw new Error(`Final mux failed:\n${muxRes.stderr}`);
  }

  // 5. Generate 4x4 visual verification contact sheet spanning the full trailer
  const sheetRes = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      OUT_MP4,
      '-vf',
      `fps=16/${actualVideoDur.toFixed(2)},scale=480:270,tile=4x4:padding=4:color=0x0d131c`,
      '-frames:v',
      '1',
      OUT_CONTACT_SHEET,
    ],
    { encoding: 'utf8' }
  );
  if (sheetRes.status !== 0) {
    console.warn('[assemble] Contact sheet warning:', sheetRes.stderr);
  }

  // 6. Measure final technical & loudness telemetry
  const meta = ffprobeVideoMeta(OUT_MP4);
  const vStream = meta.streams.find((s) => s.codec_type === 'video');
  const aStream = meta.streams.find((s) => s.codec_type === 'audio');
  const loudness = measureLoudness(OUT_MP4);
  const sizeMB = Number((fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2));

  const telemetry = {
    builtAt: new Date().toISOString(),
    outputPath: OUT_MP4,
    sizeMB,
    durationSec: Number(parseFloat(meta.format.duration).toFixed(2)),
    video: {
      codec: vStream?.codec_name,
      profile: vStream?.profile,
      width: vStream?.width,
      height: vStream?.height,
      fps: vStream?.r_frame_rate,
      pixFmt: vStream?.pix_fmt,
      bitrateKbps: vStream?.bit_rate ? Math.round(Number(vStream.bit_rate) / 1000) : null,
    },
    audio: {
      codec: aStream?.codec_name,
      sampleRate: Number(aStream?.sample_rate || 0),
      channels: aStream?.channels,
      bitrateKbps: aStream?.bit_rate ? Math.round(Number(aStream.bit_rate) / 1000) : null,
      integratedLufs: loudness.integratedLufs,
      truePeakDbfs: loudness.truePeakDbfs,
    },
    captureConsoleErrorsCount: clipsData.consoleErrorsCount ?? 0,
    foleyCuesMixed: allCues.length,
    musicActsMixed: musicTracks.length,
    actCuePointsSec: actStarts,
    segments: segments.map((s) => ({
      id: s.id,
      kind: s.kind,
      act: s.act,
      label: s.label,
      startSec: s.startSec,
      endSec: s.endSec,
      durationSec: Number(s.durationSec.toFixed(2)),
    })),
  };

  fs.writeFileSync(OUT_TELEMETRY, JSON.stringify(telemetry, null, 2) + '\n');
  console.log(`\n[assemble] SUCCESS! Official Trailer -> ${OUT_MP4}`);
  console.log(
    `[assemble] ${telemetry.video.width}x${telemetry.video.height} @ ${telemetry.video.fps}fps | ${telemetry.durationSec}s | ${sizeMB} MB | Loudness: ${loudness.integratedLufs} LUFS (True Peak ${loudness.truePeakDbfs} dBFS)`
  );
}

run();
