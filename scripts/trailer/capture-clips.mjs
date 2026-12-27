#!/usr/bin/env node
/**
 * Glyphkin v3.0 — Live 1080p60 Gameplay Clip Capturer (CDP High-FPS Screencast)
 *
 * Serves the real built `dist/web` production bundle on an ephemeral localhost port,
 * launches GPU-accelerated headless Chromium at native 1280x800, choreographs every
 * signature v3.0 gameplay beat LIVE via real input events + Phaser scene controls,
 * and captures razor-sharp compositor frames via CDP `Page.startScreencast` -> FFmpeg
 * 1920x1080 @ 60fps H.264 with ambient blurred edge-fill & gilded brass hairlines.
 *
 * Supports `--only=<clip_id>` to re-record a single clip cleanly in seconds.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import {
  AUDIO_ROOT,
  BUILD_DIR,
  CLIPS_DIR,
  CLIPS_MANIFEST,
  DIST_WEB,
  TRAILER_DIR,
  VIDEO_FPS,
  resolveChromePath,
} from './storyboard.mjs';

fs.mkdirSync(TRAILER_DIR, { recursive: true });
fs.mkdirSync(BUILD_DIR, { recursive: true });
fs.mkdirSync(CLIPS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
};

function startDistServer() {
  if (!fs.existsSync(path.join(DIST_WEB, 'index.html'))) {
    throw new Error(`Missing ${DIST_WEB}/index.html — run "pnpm run build" first.`);
  }
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : decodeURIComponent(cleanUrl.replace(/^\/+/, ''));
      const abs = path.resolve(DIST_WEB, rel);
      if (!abs.startsWith(DIST_WEB) || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(abs).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(abs).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

/**
 * Captures true GPU-composited frames (Phaser WebGL + HTML HUD) via CDP Page.startScreencast
 * with wall-clock monotonic timestamps, then encodes to crisp 1920x1080 @ 60fps MP4 with
 * ambient blurred side-glow + thin brass vertical framing lines (zero clipped HUD, zero black bars).
 */
class ScreencastRecorder {
  constructor(cdp, page) {
    this.cdp = cdp;
    this.page = page;
    this.recording = false;
    this.paused = false;
    this.pauseStartedAt = 0;
    this.pausedTotalMs = 0;
    this.startWallMs = 0;
    this.frames = [];
    this.cues = [];
    this.clipDir = '';
    this.keyToggle = false;

    this.cdp.on('Page.screencastFrame', async (ev) => {
      const recvMs = Date.now();
      try {
        await this.cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId });
      } catch {
        // Ignore ack errors on close
      }
      if (!this.recording || this.paused) return;
      const tMs = Math.max(0, recvMs - this.startWallMs - this.pausedTotalMs);
      const idx = this.frames.length;
      const filePath = path.join(this.clipDir, `f_${String(idx).padStart(5, '0')}.jpg`);
      fs.writeFileSync(filePath, Buffer.from(ev.data, 'base64'));
      this.frames.push({ filePath, tMs });
    });
  }

  nowMs() {
    if (!this.recording) return 0;
    const extraPause = this.paused ? Date.now() - this.pauseStartedAt : 0;
    return Math.max(0, Date.now() - this.startWallMs - this.pausedTotalMs - extraPause);
  }

  addCue(relPath, vol = 0.8, offsetMs = 0) {
    const abs = path.join(AUDIO_ROOT, relPath);
    if (!fs.existsSync(abs)) return;
    this.cues.push({
      ms: Math.max(0, Math.round(this.nowMs() + offsetMs)),
      relPath,
      vol,
    });
  }

  async start(clipId) {
    this.clipDir = path.join(CLIPS_DIR, `_frames_${clipId}`);
    fs.rmSync(this.clipDir, { recursive: true, force: true });
    fs.mkdirSync(this.clipDir, { recursive: true });
    this.frames = [];
    this.cues = [];
    this.paused = false;
    this.pausedTotalMs = 0;
    this.startWallMs = Date.now();
    this.recording = true;
    await this.cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 94,
      maxWidth: 1280,
      maxHeight: 800,
      everyNthFrame: 1,
    });
    // Guarantee an immediate Frame 0 even if compositor is temporarily idle
    const firstBuf = await this.page.screenshot({ type: 'jpeg', quality: 94 });
    if (this.frames.length === 0) {
      const f0 = path.join(this.clipDir, 'f_00000.jpg');
      fs.writeFileSync(f0, firstBuf);
      this.frames.push({ filePath: f0, tMs: 0 });
    }
  }

  pause() {
    if (!this.recording || this.paused) return;
    this.paused = true;
    this.pauseStartedAt = Date.now();
  }

  resume() {
    if (!this.recording || !this.paused) return;
    this.pausedTotalMs += Date.now() - this.pauseStartedAt;
    this.paused = false;
  }

  async stop(clipId, opts = {}) {
    const endMs = this.nowMs();
    this.recording = false;
    try {
      await this.cdp.send('Page.stopScreencast');
    } catch {
      // Ignore if already stopped
    }
    await this.page.waitForTimeout(80);

    if (this.frames.length === 0) {
      throw new Error(`Clip ${clipId} captured 0 frames!`);
    }

    // Build FFmpeg concat file with exact wall-clock frame durations
    const concatPath = path.join(this.clipDir, 'frames.ffconcat');
    const lines = ['ffconcat version 1.0'];
    const sorted = this.frames;
    for (let i = 0; i < sorted.length; i += 1) {
      const cur = sorted[i];
      const nextMs = i + 1 < sorted.length ? sorted[i + 1].tMs : Math.max(cur.tMs + 33, endMs);
      const durSec = Math.max(0.012, Math.min(0.65, (nextMs - cur.tMs) / 1000));
      const relFile = path.basename(cur.filePath);
      lines.push(`file '${relFile}'`);
      lines.push(`duration ${durSec.toFixed(4)}`);
    }
    // Repeat final frame per FFmpeg concat demuxer spec
    lines.push(`file '${path.basename(sorted[sorted.length - 1].filePath)}'`);
    fs.writeFileSync(concatPath, lines.join('\n') + '\n');

    const outMp4 = path.join(CLIPS_DIR, `${clipId}.mp4`);
    const trimStart = opts.trimStartSec ? Number(opts.trimStartSec) : 0;
    const maxDur = opts.maxDurationSec ? Number(opts.maxDurationSec) : null;

    // 1280x800 -> 1920x1080 ambient-glow framing + brass hairlines + subtle optional zoom punch
    const filterComplex = [
      `[0:v]split=2[bgraw][fgraw]`,
      `[bgraw]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,gblur=sigma=26,eq=brightness=-0.36:saturation=0.82[bg]`,
      `[fgraw]scale=1728:1080:flags=lanczos[fg]`,
      `[bg][fg]overlay=96:0,drawbox=x=94:y=0:w=2:h=1080:color=0xc99b56@0.78:t=fill,drawbox=x=1824:y=0:w=2:h=1080:color=0xc99b56@0.78:t=fill[vout]`,
    ].join(';');

    const ffArgs = [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatPath,
      ...(trimStart > 0 ? ['-ss', trimStart.toFixed(3)] : []),
      ...(maxDur ? ['-t', maxDur.toFixed(3)] : []),
      '-filter_complex',
      filterComplex,
      '-map',
      '[vout]',
      '-fps_mode',
      'cfr',
      '-r',
      String(VIDEO_FPS),
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      outMp4,
    ];

    const res = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
    if (res.status !== 0) {
      throw new Error(`ffmpeg clip encode failed for ${clipId}: ${res.stderr}`);
    }

    // Probe actual encoded duration
    const probe = spawnSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        outMp4,
      ],
      { encoding: 'utf8' }
    );
    const actualDurationSec = Number(parseFloat(probe.stdout.trim()).toFixed(3));
    const captureFps = Number((sorted.length / Math.max(0.2, endMs / 1000)).toFixed(1));

    // Shift cues if trimStart applied & filter within duration
    const shiftedCues = this.cues
      .map((c) => ({ ...c, ms: Math.round(c.ms - trimStart * 1000) }))
      .filter((c) => c.ms >= 0 && c.ms <= actualDurationSec * 1000);

    // Clean raw jpeg directory to keep disk lean
    fs.rmSync(this.clipDir, { recursive: true, force: true });

    console.log(
      `[capture-clips] ${clipId}.mp4 -> ${actualDurationSec}s (${sorted.length} raw frames, ~${captureFps} capture fps, ${shiftedCues.length} foley cues)`
    );

    return {
      id: clipId,
      path: outMp4,
      durationSec: actualDurationSec,
      rawFrames: sorted.length,
      captureFps,
      cues: shiftedCues,
    };
  }
}

async function holdKey(page, key, ms, withShift = false) {
  if (withShift) await page.keyboard.down('Shift');
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  if (withShift) await page.keyboard.up('Shift');
}

async function typeWord(page, rec, word, delayMs = 66) {
  for (const ch of word) {
    if (ch === ' ') {
      rec.addCue('sfx/key_thock_alt.ogg', 0.45);
      await page.keyboard.press('Space');
    } else {
      rec.addCue(rec.keyToggle ? 'sfx/key_thock_alt.ogg' : 'sfx/key_thock.ogg', 0.44);
      rec.keyToggle = !rec.keyToggle;
      if (ch !== ch.toLowerCase() && ch === ch.toUpperCase() && /[A-Z]/.test(ch)) {
        await page.keyboard.down('Shift');
        await page.keyboard.press(`Key${ch}`);
        await page.keyboard.up('Shift');
      } else {
        await page.keyboard.type(ch, { delay: 0 });
      }
    }
    await page.waitForTimeout(delayMs);
  }
}

async function dismissAllDialogs(page) {
  for (let i = 0; i < 6; i += 1) {
    const visible = await page
      .locator('.gk-story-dialog-box, .gk-modal-backdrop, .gk-cin-taunt-wrap')
      .first()
      .isVisible()
      .catch(() => false);
    if (!visible) break;
    await page.keyboard.press('Space');
    await page.waitForTimeout(220);
  }
}

async function resetAndBootOverworld(page, baseUrl) {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    localStorage.clear();
    try {
      await new Promise((resolve) => {
        const req = indexedDB.deleteDatabase('glyphkin_db_v1');
        req.onsuccess = req.onerror = req.onblocked = () => resolve();
      });
    } catch {}
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-action="new-adventure"]', { timeout: 15000 });
  await page.click('[data-action="new-adventure"]');
  await page.waitForSelector('[data-trainer-style="girl"]', { timeout: 10000 });
  await page.click('[data-trainer-style="girl"]');
  await page.waitForTimeout(180);
  await page.click('[data-action="next-starter"]');
  await page.waitForSelector('[data-starter-card="gk_001"]', { timeout: 10000 });
  await page.click('[data-starter-card="gk_001"]');
  await page.waitForTimeout(180);
  await page.click('[data-action="begin-adventure"]');
  await page.waitForSelector('.gk-biome-pill', { timeout: 15000 });
  await page.waitForTimeout(450);
  await dismissAllDialogs(page);

  // Stash reference to Phaser.Game for deterministic scene transitions & unlock all map seals for traversal
  await page.evaluate(() => {
    const ow = window.__glyphkinOverworld;
    if (ow?.game) {
      window.__gkGame = ow.game;
    }
    if (ow?.save) {
      ow.activeOverlay?.close?.();
      ow.activeOverlay = null;
      ow.pauseMenuOpen = false;
      ow.save.flags = ow.save.flags || {};
      ow.save.flags.homeRowSeal = true;
      ow.save.flags.biomeSeals = {
        HomeRowMeadows: true,
        CanopyReach: true,
        SunkenCaverns: true,
        TwinPeakCitadel: true,
        ClockworkFoundry: true,
        InkwellAbyss: true,
        CoralScriptReef: true,
        AmberglassDunes: true,
        VerdantScriptorium: true,
        PrismaticSpire: true,
      };
      // Ensure plenty of capture orbs and copper nibs for showcase clips
      ow.save.economy = ow.save.economy || {};
      ow.save.economy.copperNibs = 500;
      ow.save.economy.inventory = ow.save.economy.inventory || {};
      ow.save.economy.inventory.soul_prism = 15;
    }
  });
}

async function launchBattleAndWaitActive(page, payload, opts = {}) {
  await page.evaluate(
    async ({ p, leadLevel, squadIds, preLoadBiome }) => {
      const game = window.__gkGame || window.__glyphkinOverworld?.game;
      if (!game) throw new Error('Phaser.Game handle unavailable');
      // Always purge any previous battle cinematic/defeat banner before launching a new battle
      document.querySelectorAll('#cinematic-overlay-root .gk-cin-layer, .gk-modal-backdrop').forEach((el) => el.remove());
      const ow = game.scene.getScene('OverworldScene');
      const activeScene = game.scene.getScenes(true)[0] || ow;
      const streamer = window.__glyphkinAssetStreamer;
      const biome = preLoadBiome || p.biomeId || 'HomeRowMeadows';
      if (streamer && activeScene) {
        try {
          await streamer.ensureBiomeLoaded(activeScene, biome);
        } catch {}
      }
      // Tune save party level if requested for clean combat pacing
      const save = ow?.save;
      if (save && save.party && save.party[0]) {
        if (leadLevel) {
          save.party[0].level = leadLevel;
          save.party[0].maxHp = Math.round(45 + leadLevel * 8);
          save.party[0].currentHp = save.party[0].maxHp;
        }
        if (squadIds && squadIds.length) {
          save.party[0].monsterId = squadIds[0];
        }
      }
      for (const s of game.scene.getScenes(true)) {
        if (s.scene.key !== 'BootScene' && s.scene.key !== 'BattleScene') {
          game.scene.stop(s.scene.key);
        }
      }
      game.scene.start('BattleScene', p);
    },
    { p: payload, leadLevel: opts.leadLevel || 0, squadIds: opts.squadIds || null, preLoadBiome: opts.preLoadBiome || null }
  );

  await page.waitForFunction(
    () => {
      const game = window.__gkGame;
      const bs = game?.scene?.getScene('BattleScene');
      return Boolean(bs && bs.scene.isActive() && bs.phase === 'active');
    },
    { timeout: 15000 }
  );
  await page.waitForTimeout(250);
}

async function returnToOverworld(page, mapId = 'HomeRowMeadows', biomeId = 'HomeRowMeadows', view = 'exterior', spawn = { x: 760, y: 620 }) {
  // 1. Ensure OverworldScene is active and all battle/trail scenes + stray overlays are cleanly closed
  await page.evaluate(({ mapId: m, biomeId: b, spawn: sp }) => {
    const game = window.__gkGame;
    if (!game) return;
    document.querySelectorAll('#cinematic-overlay-root .gk-cin-layer, .gk-modal-backdrop').forEach((el) => el.remove());
    const ow = game.scene.getScene('OverworldScene');
    if (ow?.save) {
      ow.activeOverlay?.close?.();
      ow.activeOverlay = null;
      ow.pauseMenuOpen = false;
      ow.save.flags = ow.save.flags || {};
      ow.save.flags.currentMapId = m;
      ow.save.playerPosition = { biome: b, x: sp.x, y: sp.y };
    }
    for (const s of game.scene.getScenes(true)) {
      if (s.scene.key !== 'BootScene' && s.scene.key !== 'OverworldScene') {
        game.scene.stop(s.scene.key);
      }
    }
    if (!game.scene.isActive('OverworldScene')) {
      game.scene.start('OverworldScene', {});
    }
  }, { mapId, biomeId, spawn });

  // Wait for OverworldScene active AND any camera fadeIn to complete (Phaser ignores fadeOut while fadeIn is running!)
  await page.waitForFunction(
    () => {
      const ow = window.__glyphkinOverworld;
      const fading = Boolean(ow?.cameras?.main?.fadeEffect?.isRunning);
      return Boolean(ow && ow.scene?.isActive() && !ow.transitioning && !fading);
    },
    { timeout: 15000 }
  );
  await page.waitForTimeout(260);
  await dismissAllDialogs(page);

  // 2. Now safely transition to requested map/view if different from current
  const needsSwitch = await page.evaluate(
    ({ mapId: m, biomeId: b, view: v, spawn: sp }) => {
      const ow = window.__glyphkinOverworld;
      if (!ow) return false;
      if (ow.cameras?.main?.fadeEffect?.isRunning) {
        ow.cameras.main.resetFX();
      }
      if (ow.currentMapId !== m || ow.viewMode !== v) {
        ow.transitionToView?.({ mapId: m, biomeId: b, view: v, spawn: sp, dir: 'down' });
        return true;
      }
      ow.playerX = sp.x;
      ow.playerY = sp.y;
      return false;
    },
    { mapId, biomeId, view, spawn }
  );

  if (needsSwitch) {
    await page.waitForFunction(
      ({ m, v }) => {
        const ow = window.__glyphkinOverworld;
        const fading = Boolean(ow?.cameras?.main?.fadeEffect?.isRunning);
        return Boolean(ow && ow.scene?.isActive() && ow.currentMapId === m && ow.viewMode === v && !ow.transitioning && !fading);
      },
      { m: mapId, v: view },
      { timeout: 15000 }
    );
  }
  await page.waitForTimeout(380);
  await dismissAllDialogs(page);
}

async function run() {
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const onlySet = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',')) : null;
  const shouldRun = (id) => !onlySet || onlySet.has(id);

  const { server, baseUrl } = await startDistServer();
  const browser = await chromium.launch({
    executablePath: resolveChromePath(),
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });

  const consoleErrors = [];
  const existingManifest = fs.existsSync(CLIPS_MANIFEST)
    ? JSON.parse(fs.readFileSync(CLIPS_MANIFEST, 'utf8'))
    : { clips: {}, consoleErrors: [] };
  const clips = { ...(existingManifest.clips || {}) };
  const checkpoint = () => {
    fs.writeFileSync(
      CLIPS_MANIFEST,
      JSON.stringify(
        {
          capturedAt: new Date().toISOString(),
          consoleErrorsCount: consoleErrors.length,
          consoleErrors,
          clips,
        },
        null,
        2
      ) + '\n'
    );
  };

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(String(err)));

    const cdp = await context.newCDPSession(page);
    const rec = new ScreencastRecorder(cdp, page);

    // ── CLIP 2: 5 Home-Row Starters (done before booting full save!) ────────
    if (shouldRun('clip_02_starters')) {
      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await page.evaluate(async () => {
        localStorage.clear();
        try {
          await new Promise((r) => {
            const req = indexedDB.deleteDatabase('glyphkin_db_v1');
            req.onsuccess = req.onerror = req.onblocked = () => r();
          });
        } catch {}
      });
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('[data-action="new-adventure"]', { timeout: 15000 });
      await page.click('[data-action="new-adventure"]');
      await page.waitForSelector('[data-trainer-style="girl"]', { timeout: 10000 });
      await page.click('[data-trainer-style="girl"]');
      await page.waitForTimeout(200);
      await page.click('[data-action="next-starter"]');
      await page.waitForSelector('[data-starter-card="gk_001"]', { timeout: 10000 });
      await page.waitForTimeout(300);

      await rec.start('clip_02_starters');
      await page.waitForTimeout(360);
      for (const [id, cry] of [
        ['gk_004', 'cries/gk_004.ogg'],
        ['gk_007', 'cries/gk_007.ogg'],
        ['gk_121', 'cries/gk_121.ogg'],
        ['gk_124', 'cries/gk_124.ogg'],
        ['gk_001', 'cries/gk_001.ogg'],
      ]) {
        rec.addCue('sfx/ui_click.ogg', 0.45);
        await page.click(`[data-starter-card="${id}"]`);
        if (id === 'gk_001') rec.addCue(cry, 0.78, 60);
        await page.waitForTimeout(id === 'gk_001' ? 760 : 420);
      }
      clips.clip_02_starters = await rec.stop('clip_02_starters', { maxDurationSec: 3.1 });
      checkpoint();
    }

    // Boot cleanly into Overworld for all remaining clips
    await resetAndBootOverworld(page, baseUrl);

    // ── CLIP 1: Cold Open Instant Kinetic Typing Combat (0:00 hook!) ────────
    if (shouldRun('clip_01_cold_open')) {
      await launchBattleAndWaitActive(
        page,
        {
          enemyMonsterId: 'gk_011',
          enemyLevel: 7,
          biomeId: 'HomeRowMeadows',
          mode: 'wild',
        },
        { leadLevel: 8 }
      );
      // Keep enemy tanky enough so both cold-open fiery strikes land without stopping on a VICTORY popup
      await page.evaluate(() => {
        const bs = window.__gkGame?.scene?.getScene('BattleScene');
        const enemy = bs?.enemies?.[0];
        if (enemy) {
          enemy.maxHp = 240;
          enemy.currentHp = 240;
          enemy.attackChargeMs = 0;
          bs.syncHud?.();
        }
      });
      await rec.start('clip_01_cold_open');
      await page.waitForTimeout(160);
      for (let shot = 0; shot < 2; shot += 1) {
        const snap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
        const words = snap?.visibleMoveWords || [];
        const chosen = words[shot === 0 ? 1 : 2] || words[0];
        if (chosen) {
          await typeWord(page, rec, chosen, 64);
          rec.addCue(shot === 0 ? 'sfx/vfx_ember_blast.ogg' : 'sfx/vfx_ember_slash.ogg', 0.88, 30);
          rec.addCue('sfx/hit_ember.ogg', 0.82, 90);
          await page.waitForTimeout(shot === 0 ? 620 : 720);
        }
      }
      clips.clip_01_cold_open = await rec.stop('clip_01_cold_open', { maxDurationSec: 2.85 });
      checkpoint();
    }

    // ── CLIP 3: Living Overworld (Meadowvale Plaza + Route 1 Wind Grass) ────
    if (shouldRun('clip_03_overworld')) {
      await returnToOverworld(page, 'HomeRowMeadows', 'HomeRowMeadows', 'exterior', { x: 640, y: 540 });
      await rec.start('clip_03_overworld');
      rec.addCue('sfx/footstep_stone.ogg', 0.45);
      // Crisp sunlit plaza sprint past Scribe Market awning & Prof. Quill (staying north of Rival Rook's dialog trigger!)
      await holdKey(page, 'KeyD', 900, true);
      await holdKey(page, 'KeyW', 500, true);
      await holdKey(page, 'KeyD', 550, true);

      // Pause cleanly during transition into Route 1 Whispering Keypath wild grass!
      rec.pause();
      await page.evaluate(() => {
        const ow = window.__glyphkinOverworld;
        ow?.transitionToView?.({
          mapId: 'Route1_WhisperingPath',
          biomeId: 'HomeRowMeadows',
          view: 'exterior',
          spawn: { x: 1180, y: 1100 },
          dir: 'up',
        });
      });
      await page.waitForFunction(
        () => window.__glyphkinOverworld?.currentMapId === 'Route1_WhisperingPath' && !window.__glyphkinOverworld?.transitioning,
        { timeout: 12000 }
      );
      await page.waitForTimeout(420);
      rec.resume();

      rec.addCue('sfx/grass_rustle_soft.ogg', 0.72, 120);
      await holdKey(page, 'KeyW', 1100, true);
      rec.addCue('sfx/water_ripple_step.ogg', 0.68, 120);
      await holdKey(page, 'KeyD', 1150, true);
      clips.clip_03_overworld = await rec.stop('clip_03_overworld', { maxDurationSec: 4.5 });
      checkpoint();
    }

    // ── CLIP 4A–4D: 4 Distinct Biomes Rapid Montage (Mainland + Archipelago) ─
    const biomeStops = [
      { id: 'clip_04a_canopy', mapId: 'CanopyReach', biomeId: 'CanopyReach', spawn: { x: 1180, y: 780 }, dir: 'KeyD', cue: 'sfx/wind_gust_canopy.ogg' },
      { id: 'clip_04b_caverns', mapId: 'SunkenCaverns', biomeId: 'SunkenCaverns', spawn: { x: 1120, y: 760 }, dir: 'KeyW', cue: 'sfx/crystal_chime_cavern.ogg' },
      { id: 'clip_04c_coral_reef', mapId: 'CoralScriptReef', biomeId: 'CoralScriptReef', spawn: { x: 1200, y: 820 }, dir: 'KeyD', cue: 'sfx/water_ripple_step.ogg' },
      { id: 'clip_04d_prismatic_spire', mapId: 'PrismaticSpire', biomeId: 'PrismaticSpire', spawn: { x: 1200, y: 820 }, dir: 'KeyW', cue: 'sfx/combo_chime.ogg' },
    ];
    for (const stop of biomeStops) {
      if (!shouldRun(stop.id)) continue;
      await returnToOverworld(page, stop.mapId, stop.biomeId, 'exterior', stop.spawn);
      await rec.start(stop.id);
      rec.addCue(stop.cue, 0.72, 100);
      await holdKey(page, stop.dir, 1250, true);
      await page.waitForTimeout(160);
      clips[stop.id] = await rec.stop(stop.id, { maxDurationSec: 1.3 });
      checkpoint();
    }

    // ── CLIP 5: Real-Time Typing Combat + Live Red PARRY Deflect ────────────
    if (shouldRun('clip_05_battle_parry')) {
      await launchBattleAndWaitActive(
        page,
        {
          enemyMonsterId: 'gk_027',
          enemyLevel: 9,
          biomeId: 'CanopyReach',
          mode: 'wild',
        },
        { leadLevel: 11, preLoadBiome: 'CanopyReach' }
      );
      await rec.start('clip_05_battle_parry');
      await page.waitForTimeout(180);

      // Fast opening strike
      const snap1 = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      const w1 = snap1?.visibleMoveWords?.[0];
      if (w1) {
        await typeWord(page, rec, w1, 60);
        rec.addCue('sfx/vfx_ember_blast.ogg', 0.85, 30);
        rec.addCue('sfx/hit_ember.ogg', 0.8, 90);
      }
      await page.waitForTimeout(420);

      // Advance enemy's real attack timer so its genuine in-engine PARRY telegraph fires right on cue!
      await page.evaluate(() => {
        const bs = window.__gkGame?.scene?.getScene('BattleScene');
        const enemy = bs?.enemies?.[0];
        if (enemy && enemy.currentHp > 0) {
          enemy.attackChargeMs = Math.max(0, enemy.attackIntervalMs - 180);
        }
      });

      // Wait for real activeParryWord
      await page.waitForFunction(() => Boolean(window.GlyphkinAPI?.state.getSnapshot()?.activeParryWord), {
        timeout: 4000,
      }).catch(() => {});
      const parrySnap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      if (parrySnap?.activeParryWord) {
        rec.addCue('sfx/parry_telegraph.ogg', 0.78);
        await page.waitForTimeout(360);
        await typeWord(page, rec, parrySnap.activeParryWord, 66);
        rec.addCue('sfx/parry_clink.ogg', 0.95, 20);
        rec.addCue('sfx/vfx_parry_deflect.ogg', 0.88, 60);
        await page.waitForTimeout(540);
      }

      // Immediate counter-strike!
      const snap2 = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      const w2 = snap2?.visibleMoveWords?.[2] || snap2?.visibleMoveWords?.[1] || snap2?.visibleMoveWords?.[0];
      if (w2) {
        await typeWord(page, rec, w2, 58);
        rec.addCue('sfx/flow_crit.ogg', 0.88, 40);
        rec.addCue('sfx/vfx_ember_slash.ogg', 0.85, 70);
        await page.waitForTimeout(760);
      }
      clips.clip_05_battle_parry = await rec.stop('clip_05_battle_parry', { maxDurationSec: 5.0 });
      checkpoint();
    }

    // ── CLIP 6: Live Soul-Binding 3-Word Chant & ★ Pristine Bond Capture ────
    if (shouldRun('clip_06_soul_binding')) {
      await launchBattleAndWaitActive(
        page,
        {
          enemyMonsterId: 'gk_010',
          enemyLevel: 4,
          biomeId: 'HomeRowMeadows',
          mode: 'wild',
        },
        { leadLevel: 8 }
      );
      // Set wild enemy neatly to 22% HP so the golden CATCH card glows immediately
      await page.evaluate(() => {
        const bs = window.__gkGame?.scene?.getScene('BattleScene');
        const enemy = bs?.enemies?.[0];
        if (enemy) {
          enemy.currentHp = Math.max(1, Math.floor(enemy.maxHp * 0.22));
          enemy.attackChargeMs = 0;
          bs.syncHud?.();
        }
      });
      await page.waitForTimeout(380);

      await rec.start('clip_06_soul_binding');
      await page.waitForTimeout(280);
      await typeWord(page, rec, 'catch', 68);
      rec.addCue('sfx/binding_pulse.ogg', 0.85, 40);

      // Wait for real 3-word Soul-Binding Chant to appear
      await page.waitForFunction(
        () => {
          const bs = window.__gkGame?.scene?.getScene('BattleScene');
          return Boolean(bs && bs.phase === 'capture' && bs.capture?.words?.length);
        },
        { timeout: 4000 }
      ).catch(() => {});
      await page.waitForTimeout(260);

      for (let i = 0; i < 3; i += 1) {
        const word = await page.evaluate(() => {
          const bs = window.__gkGame?.scene?.getScene('BattleScene');
          if (!bs?.capture?.words) return null;
          const idx = bs.capture.wordIndex ?? bs.capture.currentWordIndex ?? 0;
          return bs.capture.words[idx] || null;
        });
        if (!word) break;
        await typeWord(page, rec, word, 66);
        rec.addCue(i === 2 ? 'sfx/capture_fanfare.ogg' : 'sfx/binding_pulse.ogg', i === 2 ? 0.92 : 0.78, 30);
        await page.waitForTimeout(i === 2 ? 1200 : 280);
      }
      clips.clip_06_soul_binding = await rec.stop('clip_06_soul_binding', { maxDurationSec: 4.8 });
      checkpoint();
    }

    // ── CLIP 7A: Live Evolution Cutscene (Ashkit -> Candling!) ──────────────
    if (shouldRun('clip_07a_evolution')) {
      await returnToOverworld(page, 'HomeRowMeadows', 'HomeRowMeadows', 'exterior', { x: 760, y: 620 });
      // Raise Ashkit to Lv.12 so the real Pause Menu -> Party -> [Evolve] button is live!
      await page.evaluate(() => {
        const ow = window.__glyphkinOverworld;
        if (ow) {
          ow.activeOverlay?.close?.();
          ow.activeOverlay = null;
          ow.pauseMenuOpen = false;
        }
        const lead = ow?.save?.party?.[0];
        if (lead) {
          lead.monsterId = 'gk_001';
          lead.level = 12;
        }
      });
      await page.waitForTimeout(180);
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-action="evolve-mon"]', { timeout: 8000 });
      await page.waitForTimeout(200);

      await rec.start('clip_07a_evolution');
      rec.addCue('sfx/ui_click.ogg', 0.55);
      await page.click('[data-action="evolve-mon"]');
      rec.addCue('cries/gk_001.ogg', 0.72, 220);
      rec.addCue('sfx/flow_ready.ogg', 0.75, 1100);
      // Wait for metamorphosis & grand reveal (~2.5s in EvolutionCutscene), then hold Candling reveal cleanly!
      await page.waitForTimeout(2750);
      rec.addCue('sfx/capture_fanfare.ogg', 0.88);
      rec.addCue('cries/gk_002.ogg', 0.85, 320);
      await page.waitForTimeout(1950);
      clips.clip_07a_evolution = await rec.stop('clip_07a_evolution', { maxDurationSec: 4.65 });
      checkpoint();

      // Dismiss evolution & pause modal cleanly
      await page.keyboard.press('Space');
      await page.waitForTimeout(250);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }

    // ── CLIP 7B: Live 560-Entry Illustrated Lexidex ─────────────────────────
    if (shouldRun('clip_07b_lexidex')) {
      await returnToOverworld(page, 'HomeRowMeadows', 'HomeRowMeadows', 'exterior', { x: 760, y: 620 });
      // Mark a rich curated showcase of entries as caught in the Lexidex so thumbnails gleam!
      await page.evaluate(() => {
        const ow = window.__glyphkinOverworld;
        if (ow?.save) {
          const showcaseIds = [
            'gk_001','gk_002','gk_003','gk_004','gk_005','gk_006','gk_007','gk_008','gk_009',
            'gk_121','gk_122','gk_123','gk_124','gk_125','gk_126','gk_106','gk_107','gk_108',
            'gk_109','gk_110','gk_111','gk_010','gk_011','gk_013','gk_027','gk_029','gk_043',
          ];
          for (const id of showcaseIds) {
            ow.save.lexidex[id] = { seen: true, caught: true, pristine: id === 'gk_001' || id === 'gk_106', caughtCount: 1 };
          }
          ow.openLexidexEncyclopedia?.('gk_001');
        }
      });
      await page.waitForSelector('.gk-dex-shell', { timeout: 8000 });
      await page.waitForTimeout(350);

      await rec.start('clip_07b_lexidex');
      await page.waitForTimeout(450);
      for (let i = 0; i < 4; i += 1) {
        rec.addCue('sfx/ui_click.ogg', 0.45);
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(420);
      }
      await page.waitForTimeout(350);
      clips.clip_07b_lexidex = await rec.stop('clip_07b_lexidex', { maxDurationSec: 2.35 });
      checkpoint();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(280);
    }

    // ── CLIP 8A & 8B: Roguelite Trail Map + 3v3 Aether / Poise / Synergy ────
    if (shouldRun('clip_08a_trail_map') || shouldRun('clip_08b_3v3_synergy')) {
      await page.evaluate(async () => {
        await window.GlyphkinAPI?.run.startCustomExpedition({
          seed: 2026,
          acts: [2, 5],
          scribeClass: 'ember_cantor',
          starterIds: ['gk_001', 'gk_004', 'gk_007'],
        });
      });
      await page.waitForFunction(() => window.GlyphkinAPI?.state.getSnapshot()?.screen === 'trail', {
        timeout: 12000,
      });
      await page.waitForTimeout(550);

      if (shouldRun('clip_08a_trail_map')) {
        await rec.start('clip_08a_trail_map');
        rec.addCue('sfx/ui_chart_whoosh.ogg', 0.65, 80);
        await page.waitForTimeout(1350);
        rec.addCue('sfx/trail_select.ogg', 0.78);
        await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(650);
        rec.addCue('sfx/trail_step.ogg', 0.78);
        await page.keyboard.press('Space');
        await page.waitForTimeout(450);
        clips.clip_08a_trail_map = await rec.stop('clip_08a_trail_map', { maxDurationSec: 2.45 });
        checkpoint();
      } else {
        await page.keyboard.press('Space');
      }

      await page.waitForFunction(
        () => {
          const bs = window.__gkGame?.scene?.getScene('BattleScene');
          return Boolean(bs && bs.scene.isActive() && bs.phase === 'active');
        },
        { timeout: 15000 }
      );
      await page.waitForTimeout(350);

      if (shouldRun('clip_08b_3v3_synergy')) {
        // Fuel Aether Pool cleanly so the 4th Dual-Monster Synergy Card glows ready, and give foes enough HP for full showcase!
        await page.evaluate(() => {
          const bs = window.__gkGame?.scene?.getScene('BattleScene');
          if (bs?.aetherPool) {
            bs.aetherPool.Ember = 5;
            bs.aetherPool.Tide = 4;
            bs.aetherPool.Terra = 4;
            bs.aetherPool.Wild = 3;
          }
          if (bs?.enemies) {
            for (const e of bs.enemies) {
              e.maxHp = Math.max(e.maxHp, 260);
              e.currentHp = e.maxHp;
            }
          }
          bs?.syncHud?.();
        });
        await page.waitForTimeout(240);

        await rec.start('clip_08b_3v3_synergy');
        await page.waitForTimeout(260);

        // Quick strike to crack Poise
        const s1 = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
        const move1 = s1?.visibleMoveWords?.[1] || s1?.visibleMoveWords?.[0];
        if (move1) {
          await typeWord(page, rec, move1, 56);
          rec.addCue('sfx/poise_crack.ogg', 0.85, 30);
          rec.addCue('sfx/hit_ember.ogg', 0.8, 70);
          await page.waitForTimeout(450);
        }

        // Crisp [TAB] Lead Swap!
        rec.addCue('sfx/lead_swap.ogg', 0.82);
        await page.keyboard.press('Tab');
        await page.waitForTimeout(420);

        // Unleash the glowing 4th Dual-Monster Synergy Card!
        const s2 = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
        const synWord = s2?.visibleMoveWords?.[3] || s2?.visibleMoveWords?.[2] || s2?.visibleMoveWords?.[0];
        if (synWord) {
          await typeWord(page, rec, synWord, 56);
          rec.addCue('sfx/synergy_cast.ogg', 0.92, 20);
          rec.addCue('sfx/vfx_synergy_beam.ogg', 0.95, 70);
          rec.addCue('sfx/stagger_break.ogg', 0.85, 220);
          await page.waitForTimeout(1050);
        }
        clips.clip_08b_3v3_synergy = await rec.stop('clip_08b_3v3_synergy', { maxDurationSec: 4.35 });
        checkpoint();
      }
    }

    // ── CLIP 9: Scribe Gym Challenge -> Warden Clavis VS Slam & Prism Throw ─
    if (shouldRun('clip_09_gym_vs_slam')) {
      await page.evaluate(() => {
        const ow = window.__glyphkinOverworld;
        if (ow?.save) {
          ow.save.activeRunSnapshot = null;
          ow.save.flags.homeRowSeal = false;
          if (ow.save.flags.biomeSeals) ow.save.flags.biomeSeals.HomeRowMeadows = false;
        }
      });
      await returnToOverworld(page, 'HomeRowMeadows', 'HomeRowMeadows', 'gym', { x: 640, y: 245 });
      await page.evaluate(() => {
        const ow = window.__glyphkinOverworld;
        if (ow) {
          ow.playerX = 640;
          ow.playerY = 232;
          ow.playerDir = 'up';
          // Ensure starter is Ashkit for iconic prism throw
          if (ow.save?.party?.[0]) {
            ow.save.party[0].monsterId = 'gk_001';
            ow.save.party[0].level = 11;
            ow.save.party[0].currentHp = ow.save.party[0].maxHp;
          }
        }
      });
      await page.waitForTimeout(320);

      await rec.start('clip_09_gym_vs_slam');
      await page.waitForTimeout(160);
      rec.addCue('sfx/trainer_exclamation.ogg', 0.88);
      await page.keyboard.press('Space');
      await page.waitForTimeout(700);

      // Advance taunt -> Face-to-Face Diagonal VS Split-Banner!
      rec.addCue('sfx/vs_shutter_slam.ogg', 0.95);
      await page.keyboard.press('Space');
      await page.waitForTimeout(1450);

      // Live ElevenAI Pokémon-style prism_throw lunge on the battle stage!
      rec.addCue('sfx/prism_throw_pop.ogg', 0.9);
      rec.addCue('cries/gk_001.ogg', 0.85, 280);
      await page.waitForTimeout(1650);
      clips.clip_09_gym_vs_slam = await rec.stop('clip_09_gym_vs_slam', { maxDurationSec: 4.45 });
      checkpoint();
    }

    // ── CLIP 10: THE MONEY SHOT — LIVE GRAND VERSE MULTI-WORD BEAM CLASH! ───
    if (shouldRun('clip_10_grand_verse')) {
      await page.evaluate(() => {
        const ow = window.__glyphkinOverworld;
        if (ow?.save) ow.save.activeRunSnapshot = null;
      });
      await launchBattleAndWaitActive(
        page,
        {
          enemyMonsterId: 'gk_106',
          enemyIds: ['gk_106'],
          enemyLevel: 12,
          biomeId: 'HomeRowMeadows',
          mode: 'boss',
          trainerId: 'boss_home_row',
          trainerOverride: {
            partySpec: [{ monsterId: 'gk_106', level: 12, isAce: true }],
          },
          encounterRank: 'scribe_boss',
          skipPreBattleTaunt: true,
        },
        { leadLevel: 14, squadIds: ['gk_002'] }
      );

      // Ensure Warden Clavis's true Boss Ace Typorex is right above 50% HP so Grand Verse Clash triggers cleanly
      await page.evaluate(() => {
        const bs = window.__gkGame?.scene?.getScene('BattleScene');
        if (!bs) return;
        bs.trainerQueue = [];
        const boss = bs.enemies?.[0];
        if (boss) {
          boss.isBoss = true;
          boss.maxHp = Math.max(boss.maxHp, 320);
          boss.currentHp = Math.ceil(boss.maxHp * 0.56);
          boss.attackChargeMs = 0;
          bs.grandVerseTriggered = false;
          bs.syncHud?.();
        }
      });
      await page.waitForTimeout(300);

      await rec.start('clip_10_grand_verse');
      await page.waitForTimeout(180);

      // Trigger the genuine in-engine Grand Verse Clash!
      const triggered = await page.evaluate(() => {
        const bs = window.__gkGame?.scene?.getScene('BattleScene');
        const boss = bs?.enemies?.[0];
        if (bs && boss && typeof bs.startGrandVerseClash === 'function') {
          boss.currentHp = Math.floor(boss.maxHp * 0.48);
          bs.startGrandVerseClash(boss);
          return bs.grandVerse?.phrase || null;
        }
        return null;
      });
      rec.addCue('sfx/vs_shutter_slam.ogg', 0.85);
      rec.addCue('sfx/flow_ready.ogg', 0.95, 80);
      await page.waitForTimeout(550);

      if (triggered) {
        // Rapidly type the ENTIRE multi-word Grand Verse phrase, pushing the crackling beam orb across the arena!
        await typeWord(page, rec, triggered, 84);
        rec.addCue('sfx/stagger_break.ogg', 0.95, 30);
        rec.addCue('sfx/vfx_synergy_beam.ogg', 0.92, 80);
        await page.waitForTimeout(950);

        // Immediately unleash the 100% Flow Finisher!
        const finSnap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
        const finWord = finSnap?.visibleMoveWords?.[2] || finSnap?.visibleMoveWords?.[0];
        if (finWord) {
          await typeWord(page, rec, finWord, 56);
          rec.addCue('sfx/flow_crit.ogg', 0.95, 30);
          rec.addCue('sfx/vfx_ko_finish.ogg', 0.92, 120);
          await page.waitForTimeout(1100);
        }
      } else {
        await page.waitForTimeout(3500);
      }
      clips.clip_10_grand_verse = await rec.stop('clip_10_grand_verse', { maxDurationSec: 5.9 });
      checkpoint();
    }

    // ── CLIP 11A–11C: Rapid-Fire Unbound Archipelago Endgame Battle Sizzle ──
    const sizzleBattles = [
      { id: 'clip_11a_sizzle_reef', biomeId: 'CoralScriptReef', enemyId: 'gk_363', leadId: 'gk_005', sfx: 'sfx/vfx_tide_wave.ogg', hit: 'sfx/hit_tide.ogg' },
      { id: 'clip_11b_sizzle_dunes', biomeId: 'AmberglassDunes', enemyId: 'gk_407', leadId: 'gk_003', sfx: 'sfx/vfx_ember_blast.ogg', hit: 'sfx/hit_ember.ogg' },
      { id: 'clip_11c_sizzle_spire', biomeId: 'PrismaticSpire', enemyId: 'gk_491', leadId: 'gk_123', sfx: 'sfx/vfx_volt_thunder.ogg', hit: 'sfx/hit_volt.ogg' },
    ];
    for (const sz of sizzleBattles) {
      if (!shouldRun(sz.id)) continue;
      await page.evaluate(() => {
        const ow = window.__glyphkinOverworld;
        if (ow?.save) ow.save.activeRunSnapshot = null;
      });
      await launchBattleAndWaitActive(
        page,
        {
          enemyMonsterId: sz.enemyId,
          enemyLevel: 32,
          biomeId: sz.biomeId,
          mode: 'wild',
        },
        { leadLevel: 35, squadIds: [sz.leadId], preLoadBiome: sz.biomeId }
      );
      await rec.start(sz.id);
      await page.waitForTimeout(140);
      const szSnap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      const w = szSnap?.visibleMoveWords?.[1] || szSnap?.visibleMoveWords?.[0];
      if (w) {
        await typeWord(page, rec, w, 52);
        rec.addCue(sz.sfx, 0.92, 20);
        rec.addCue(sz.hit, 0.88, 80);
        await page.waitForTimeout(680);
      } else {
        await page.waitForTimeout(950);
      }
      clips[sz.id] = await rec.stop(sz.id, { maxDurationSec: 1.25 });
      checkpoint();
    }

    checkpoint();
    console.log(`[capture-clips] Manifest written -> ${CLIPS_MANIFEST} (consoleErrors: ${consoleErrors.length})`);
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error('[capture-clips] FATAL:', err);
  process.exit(1);
});
