#!/usr/bin/env node
/**
 * Glyphkin 1280x800 Full Gameplay Demo Video Recorder
 * Drives the live production build (vite preview :4173) via playwright-core,
 * captures 1280x800 video via Playwright recordVideo, and muxes real mastered
 * ElevenLabs music, monster cries, typing thocks, combat hits, parry clink,
 * and capture fanfare at exact event timestamps via ffmpeg into H.264/AAC MP4.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const ROOT = 'C:/Users/Z/.gemini/antigravity/scratch/glyphkin';
const AUDIO_ROOT = path.join(ROOT, 'public', 'assets', 'audio');
const RAW_VIDEO_DIR = path.join(ROOT, 'docs', 'qa', 'raw-video');
const OUT_MP4 = path.join(ROOT, 'docs', 'qa', 'glyphkin-playtest-demo.mp4');
const ARTIFACT_MP4 = 'C:/Users/Z/.gemini/antigravity/brain/bd88c093-067b-490c-8e45-fd6c43658607/glyphkin-playtest-demo.mp4';
const CHROME_PATH = 'C:/Users/Z/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe';

fs.rmSync(RAW_VIDEO_DIR, { recursive: true, force: true });
fs.mkdirSync(RAW_VIDEO_DIR, { recursive: true });

async function holdKey(page, key, ms) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME_PATH });
  const cues = []; // { ms, relPath, vol }
  let tStart = 0;
  let keyToggle = false;

  const nowMs = () => Math.max(0, Date.now() - tStart);
  const addCue = (relPath, vol = 0.85, offsetMs = 0) => {
    cues.push({ ms: Math.max(0, nowMs() + offsetMs), relPath, vol });
  };

  async function typeNatural(page, word, delayMs = 95) {
    for (const ch of word) {
      addCue(keyToggle ? 'sfx/key_thock_alt.ogg' : 'sfx/key_thock.ogg', 0.42);
      keyToggle = !keyToggle;
      await page.keyboard.press(ch);
      await page.waitForTimeout(delayMs);
    }
  }

  let tOverworld = 0;
  let tBattle = 0;
  let tPostBattle = 0;
  let rawWebmPath = '';

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: {
        dir: RAW_VIDEO_DIR,
        size: { width: 1280, height: 800 },
      },
    });

    const page = await context.newPage();
    tStart = Date.now();

    const consoleErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push(e.message));

    // 1. Title Screen
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-action="new-adventure"]', { timeout: 10000 });
    await page.waitForTimeout(1500);

    // 2. Starter Pick (showcase all 3 starters with cries!)
    addCue('sfx/ui_click.ogg', 0.65);
    await page.click('[data-action="new-adventure"]');
    await page.waitForSelector('[data-starter-card="gk_001"]', { timeout: 5000 });
    await page.waitForTimeout(650);

    await page.click('[data-starter-card="gk_007"]');
    addCue('cries/gk_007.ogg', 0.82);
    await page.waitForTimeout(900);

    await page.click('[data-starter-card="gk_004"]');
    addCue('cries/gk_004.ogg', 0.82);
    await page.waitForTimeout(900);

    await page.click('[data-starter-card="gk_001"]');
    addCue('cries/gk_001.ogg', 0.88);
    await page.waitForTimeout(1050);

    addCue('sfx/ui_click.ogg', 0.70);
    await page.click('[data-action="begin-adventure"]');
    await page.waitForSelector('.gk-biome-pill', { timeout: 10000 });
    tOverworld = nowMs();
    await page.waitForTimeout(950);

    // 3. Overworld Exploration (Home-Row Meadows + Scribe Dojo Heal)
    addCue('sfx/footstep_grass.ogg', 0.40);
    await holdKey(page, 'KeyA', 420);
    addCue('sfx/footstep_grass.ogg', 0.40);
    await holdKey(page, 'KeyW', 320);
    await page.waitForTimeout(260);

    // Interact with Scribe Dojo via SPACE
    await page.keyboard.press('Space');
    addCue('sfx/dojo_heal.ogg', 0.80);
    await page.waitForTimeout(1400);
    const dojoOpened = await page.locator('.gk-modal-backdrop, .gk-dialog-card, .gk-overlay-card').count();
    if (dojoOpened > 0) {
      addCue('sfx/ui_click.ogg', 0.55);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(350);
    }

    // Walk smoothly down-right across the meadow & keycap stones into Saladon Lv. 4
    addCue('sfx/footstep_stone.ogg', 0.42);
    await holdKey(page, 'ArrowRight', 280);
    await holdKey(page, 'ArrowDown', 220);
    await page.waitForTimeout(450);

    const walkSteps = [
      ['KeyD', 'KeyS', 520],
      ['KeyS', 'KeyD', 320],
      ['KeyD', null, 280],
      ['KeyS', null, 280],
      ['KeyA', null, 300],
      ['KeyW', null, 280],
      ['KeyD', 'KeyS', 350],
      ['KeyD', 'KeyW', 450],
      ['KeyD', null, 380],
      ['KeyW', null, 380],
    ];
    let enteredBattle = false;
    for (const [k1, k2, dur] of walkSteps) {
      const snap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      if (snap?.screen === 'battle') {
        enteredBattle = true;
        break;
      }
      addCue('sfx/footstep_grass.ogg', 0.35);
      await page.keyboard.down(k1);
      if (k2) await page.keyboard.down(k2);
      await page.waitForTimeout(dur);
      if (k2) await page.keyboard.up(k2);
      await page.keyboard.up(k1);
      await page.waitForTimeout(120);
    }
    if (!enteredBattle) {
      const snap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      enteredBattle = snap?.screen === 'battle';
    }
    if (!enteredBattle) {
      throw new Error('Failed to enter battle with Saladon during video recording.');
    }

    // 4. Battle Scene (Typing Attack, Red PARRY Deflection, Weakening, Soul-Binding CATCH!)
    tBattle = nowMs();
    addCue('sfx/wild_alert.ogg', 0.80);
    addCue('cries/gk_010.ogg', 0.82, 260);
    await page.waitForTimeout(950);

    let parriedCleanly = false;
    let capturedCleanly = false;
    let parryTelegraphCued = false;
    let battleLoops = 0;

    while (battleLoops < 110) {
      battleLoops++;
      const s = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      if (!s) break;
      if (s.screen === 'overworld') break;

      if (s.screen === 'capture' && Array.isArray(s.captureWords)) {
        await page.waitForTimeout(450);
        for (let wi = 0; wi < 6; wi++) {
          const curSnap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
          if (curSnap?.screen !== 'capture') break;
          const activeChant = await page.evaluate(() => {
            return (document.querySelector('[data-ref="capture-remain"]')?.textContent ?? '').trim();
          });
          if (activeChant) {
            await typeNatural(page, activeChant, 95);
            addCue('sfx/binding_pulse.ogg', 0.82);
            addCue('sfx/combo_chime.ogg', 0.72, 80);
            await page.waitForTimeout(320);
          } else {
            await page.waitForTimeout(180);
          }
        }
        capturedCleanly = true;
        addCue('sfx/capture_fanfare.ogg', 0.90, 120);
        addCue('cries/gk_010.ogg', 0.78, 950);
        await page.waitForTimeout(2100);
        continue;
      }

      if (s.activeParryWord) {
        if (!parryTelegraphCued) {
          addCue('sfx/parry_telegraph.ogg', 0.75);
          parryTelegraphCued = true;
          await page.waitForTimeout(420); // Let viewer see red PARRY bar!
        }
        await typeNatural(page, s.activeParryWord, 90);
        addCue('sfx/parry_clink.ogg', 0.92);
        parriedCleanly = true;
        await page.waitForTimeout(450);
        continue;
      }

      const enemyHp = s.enemyMonster?.hp ?? 0;
      const enemyMax = s.enemyMonster?.maxHp ?? 1;
      const hpRatio = enemyHp / Math.max(1, enemyMax);

      // Pause briefly if Saladon is low and we haven't parried yet so we always showcase a Parry!
      if (!parriedCleanly && hpRatio <= 0.45) {
        await page.waitForTimeout(220);
        continue;
      }

      if (hpRatio > 0 && hpRatio <= 0.30 && !s.enemyMonster?.isBoss) {
        await page.waitForTimeout(650); // Let viewer spot golden CATCH prompt!
        await typeNatural(page, 'catch', 105);
        addCue('sfx/binding_pulse.ogg', 0.85);
        await page.waitForTimeout(420);
        continue;
      }

      const curWords = s.visibleMoveWords ?? [];
      if (curWords.length > 0) {
        // Use Slot 0 (Quick Jab) — crisp typing, safe catch-mercy clamp at 22% HP!
        await typeNatural(page, curWords[0], 100);
        addCue('sfx/hit_ember.ogg', 0.85);
        addCue('sfx/combo_chime.ogg', 0.62, 100);
        await page.waitForTimeout(500);
      } else {
        await page.waitForTimeout(200);
      }
    }

    // 5. Post-Battle Summary Card -> Overworld -> Esc Lexidex Showcase!
    tPostBattle = nowMs();
    await page.waitForTimeout(2200); // Hold Post-Battle Summary Card!

    const summaryVisible = await page.locator('.gk-modal-backdrop, .gk-summary-card, [data-action="dismiss-summary"]').count();
    if (summaryVisible > 0) {
      addCue('sfx/ui_click.ogg', 0.65);
      await page.keyboard.press('Space');
      await page.waitForTimeout(700);
    }

    // Open Esc Pause Menu -> Lexidex -> Click #010 Saladon (2/120 + Pristine Bond!)
    addCue('sfx/ui_click.ogg', 0.65);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(550);

    const lexTab = page.locator('[data-tab="lexidex"]');
    if (await lexTab.count()) {
      addCue('sfx/ui_click.ogg', 0.65);
      await lexTab.click();
      await page.waitForTimeout(600);
    }
    const saladonCell = page.locator('[data-dex-id="gk_010"]');
    if (await saladonCell.count()) {
      addCue('sfx/ui_click.ogg', 0.65);
      await saladonCell.click();
      addCue('cries/gk_010.ogg', 0.82, 120);
      await page.waitForTimeout(2400);
    }

    const finalSnap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
    console.log('Recording gameplay complete:', {
      durationMs: nowMs(),
      tOverworld,
      tBattle,
      tPostBattle,
      parriedCleanly,
      capturedCleanly,
      lexidexCaughtCount: finalSnap?.lexidexCaughtCount,
      cueCount: cues.length,
      consoleErrors,
    });

    const video = page.video();
    await context.close();
    rawWebmPath = await video.path();
  } finally {
    await browser.close();
  }

  // Probe exact duration of recorded WebM
  const probe = spawnSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    rawWebmPath,
  ], { encoding: 'utf8' });
  const totalSec = Math.max(5, parseFloat((probe.stdout || '25').trim()) || 25);
  console.log(`Raw WebM saved (${rawWebmPath}), duration=${totalSec.toFixed(2)}s`);

  // Build ffmpeg filter_complex_script combining:
  // Input 0: raw video (.webm)
  // Input 1: music/title_dojo.ogg
  // Input 2: music/home_row_meadows.ogg (overworld)
  // Input 3: music/battle_theme.ogg (battle)
  // Input 4: music/home_row_meadows.ogg (post-battle/lexidex)
  // Inputs 5..N: timestamped SFX & cries!
  const ffArgs = [
    '-y',
    '-i', rawWebmPath,
    '-i', path.join(AUDIO_ROOT, 'music', 'title_dojo.ogg'),
    '-i', path.join(AUDIO_ROOT, 'music', 'home_row_meadows.ogg'),
    '-i', path.join(AUDIO_ROOT, 'music', 'battle_theme.ogg'),
    '-i', path.join(AUDIO_ROOT, 'music', 'home_row_meadows.ogg'),
  ];

  const t1 = Math.min(totalSec - 1, Math.max(1, tOverworld / 1000));
  const t2 = Math.min(totalSec - 1, Math.max(t1 + 1, tBattle / 1000));
  const t3 = Math.min(totalSec - 0.5, Math.max(t2 + 1, tPostBattle / 1000));
  const d1 = Math.max(0.5, t1);
  const d2 = Math.max(0.5, t2 - t1);
  const d3 = Math.max(0.5, t3 - t2);
  const d4 = Math.max(0.5, totalSec - t3);

  const filterLines = [
    `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${d1.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=out:st=${Math.max(0, d1 - 0.5).toFixed(3)}:d=0.5,volume=0.45[m1]`,
    `[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${d2.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(0, d2 - 0.4).toFixed(3)}:d=0.4,adelay=${Math.round(t1 * 1000)}|${Math.round(t1 * 1000)},volume=0.45[m2]`,
    `[3:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${d3.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.3,afade=t=out:st=${Math.max(0, d3 - 0.5).toFixed(3)}:d=0.5,adelay=${Math.round(t2 * 1000)}|${Math.round(t2 * 1000)},volume=0.48[m3]`,
    `[4:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=10:${(10 + d4).toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(0, d4 - 1.2).toFixed(3)}:d=1.2,adelay=${Math.round(t3 * 1000)}|${Math.round(t3 * 1000)},volume=0.42[m4]`,
  ];

  const mixInputs = ['[m1]', '[m2]', '[m3]', '[m4]'];

  cues.forEach((cue, idx) => {
    const absPath = path.join(AUDIO_ROOT, cue.relPath);
    if (!fs.existsSync(absPath)) return;
    const inputIndex = 5 + mixInputs.length - 4;
    ffArgs.push('-i', absPath);
    const delay = Math.min(Math.round(totalSec * 1000) - 50, Math.round(cue.ms));
    const label = `[c${idx}]`;
    filterLines.push(`[${inputIndex}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${cue.vol.toFixed(2)},adelay=${delay}|${delay}${label}`);
    mixInputs.push(label);
  });

  filterLines.push(
    `${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=longest:normalize=0,atrim=0:${totalSec.toFixed(3)},alimiter=limit=0.92[aout]`
  );

  ffArgs.push(
    '-filter_complex', filterLines.join(';'),
    '-map', '0:v:0',
    '-map', '[aout]',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '20',
    '-pix_fmt', 'yuv420p',
    '-r', '30',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '48000',
    '-movflags', '+faststart',
    '-shortest',
    OUT_MP4,
  );

  console.log(`Muxing H.264/AAC MP4 with ${mixInputs.length} real ElevenLabs audio layers...`);
  const mux = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
  if (mux.status !== 0) {
    console.error('ffmpeg mux failed:\n', mux.stderr);
    process.exit(1);
  }

  fs.copyFileSync(OUT_MP4, ARTIFACT_MP4);
  fs.rmSync(RAW_VIDEO_DIR, { recursive: true, force: true });

  const sizeMb = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
  console.log(`SUCCESS! Saved gameplay video: ${OUT_MP4} (${sizeMb} MB) and copied to artifact dir.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
