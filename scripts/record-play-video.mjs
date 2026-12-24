/**
 * Glyphkin v1.0 Stereo Gameplay Showcase Video Recorder (1280x800 H.264 + Stereo AAC)
 * Captures Sanctuary Soul Draft -> Act 1 Trail Map -> 3v3 Aether/Poise/Stagger Battle
 * -> Multi-Biome Canopy Reach & Clockwork Foundry transition with mastered stereo music & foley!
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const AUDIO_ROOT = path.join(ROOT, 'public', 'assets', 'audio');
const RAW_VIDEO_DIR = path.join(ROOT, 'docs', 'qa', 'raw-video');
const OUT_MP4 = path.join(ROOT, 'docs', 'qa', 'glyphkin-v1-roguelite-demo.mp4');
const CHROME_PATH = 'C:/Users/Z/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe';

fs.rmSync(RAW_VIDEO_DIR, { recursive: true, force: true });
fs.mkdirSync(RAW_VIDEO_DIR, { recursive: true });

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-webgl'],
  });
  const cues = [];
  let tStart = 0;
  let keyToggle = false;

  const nowMs = () => Math.max(0, Date.now() - tStart);
  const addCue = (relPath, vol = 0.8, offsetMs = 0) => {
    const abs = path.join(AUDIO_ROOT, relPath);
    if (fs.existsSync(abs)) {
      cues.push({ ms: Math.max(0, nowMs() + offsetMs), relPath, vol });
    }
  };

  async function typeNatural(page, word, delayMs = 75) {
    for (const ch of word) {
      addCue(keyToggle ? 'sfx/key_thock_alt.ogg' : 'sfx/key_thock.ogg', 0.42);
      keyToggle = !keyToggle;
      if (ch !== ch.toLowerCase() && ch === ch.toUpperCase()) {
        await page.keyboard.down('Shift');
        await page.keyboard.press(ch);
        await page.keyboard.up('Shift');
      } else {
        await page.keyboard.press(ch);
      }
      await page.waitForTimeout(delayMs);
    }
  }

  let tBattle = 0;
  let tMultiBiome = 0;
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

    // 1. Title -> Scribe Sanctuary -> Soul Draft
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-action="new-adventure"]', { timeout: 12000 });
    await page.waitForTimeout(1000);

    addCue('sfx/ui_click.ogg', 0.65);
    await page.click('[data-action="new-adventure"]');
    await page.waitForSelector('[data-starter-card="gk_001"]', { timeout: 6000 });
    await page.click('[data-starter-card="gk_001"]');
    addCue('cries/gk_001.ogg', 0.85);
    await page.waitForTimeout(900);

    await page.click('[data-action="begin-adventure"]');
    await page.waitForSelector('.gk-biome-pill', { timeout: 12000 });
    await page.waitForTimeout(1000);

    // Open Soul Draft Pedestal
    addCue('sfx/ui_click.ogg', 0.65);
    await page.locator('[data-station="soul_draft"], button:has-text("Soul Draft")').first().click();
    await page.waitForTimeout(1400);

    // Launch Act 1 Expedition -> Trail Map
    addCue('sfx/trail_select.ogg', 0.8);
    await page.locator('[data-action="launch-run"]').first().click();
    await page.waitForFunction(() => window.GlyphkinAPI?.state.getSnapshot()?.screen === 'trail', { timeout: 10000 });
    await page.waitForTimeout(1600);

    // Enter Wild Pack Clearing -> 3v3 Combat
    addCue('sfx/trail_step.ogg', 0.75);
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.GlyphkinAPI?.state.getSnapshot()?.screen === 'battle', { timeout: 15000 });
    tBattle = nowMs();
    addCue('sfx/wild_alert.ogg', 0.75);
    await page.waitForTimeout(800);

    // Showcase typing, Tab Lead Swap, Parry, Aether & Poise!
    for (let loop = 0; loop < 28; loop++) {
      const snap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      if (!snap || snap.screen !== 'battle') break;

      if (snap.activeParryWord) {
        addCue('sfx/parry_telegraph.ogg', 0.7);
        await page.waitForTimeout(260);
        await typeNatural(page, snap.activeParryWord, 70);
        addCue('sfx/parry_clink.ogg', 0.9);
        await page.waitForTimeout(320);
        continue;
      }

      if (loop === 2) {
        await page.keyboard.press('Tab');
        addCue('sfx/lead_swap.ogg', 0.8);
        await page.waitForTimeout(450);
      }

      const words = snap.visibleMoveWords ?? [];
      if (words.length > 0) {
        const chosen = words[3] || words[1] || words[0];
        await typeNatural(page, chosen, 75);
        addCue('sfx/aether_pip.ogg', 0.65);
        addCue('sfx/hit_ember.ogg', 0.8, 90);
        await page.waitForTimeout(380);
      } else {
        await page.waitForTimeout(200);
      }
    }

    await page.waitForTimeout(1200);

    // Showcase Multi-Biome Lazy Streaming: Canopy Reach & Clockwork Foundry
    tMultiBiome = nowMs();
    addCue('sfx/act_fanfare.ogg', 0.85);
    await page.evaluate(async () => {
      await window.GlyphkinAPI?.run.startCustomExpedition({
        seed: 2026,
        acts: [2, 5],
        scribeClass: 'chrono_typist',
        starterIds: ['gk_001', 'gk_004', 'gk_007'],
      });
    });
    await page.waitForTimeout(2200);

    addCue('sfx/trail_select.ogg', 0.75);
    await page.evaluate(async () => {
      await window.GlyphkinAPI?.run.startCustomExpedition({
        seed: 5050,
        acts: [5],
        scribeClass: 'bastion_scribe',
        starterIds: ['gk_001', 'gk_004', 'gk_007'],
      });
    });
    await page.waitForTimeout(2200);

    const video = page.video();
    await context.close();
    rawWebmPath = await video.path();
  } finally {
    await browser.close();
  }

  // Mux video with real STEREO music tracks + foley cues at exact timestamps
  const sanctuaryMusic = path.join(AUDIO_ROOT, 'music', 'sanctuary_meadows.ogg');
  const battleMusic = path.join(AUDIO_ROOT, 'music', 'battle_early_rhodes_114bpm.ogg');
  const canopyMusic = path.join(AUDIO_ROOT, 'music', 'canopy_reach.ogg');

  const inputs = ['-i', rawWebmPath, '-i', sanctuaryMusic, '-i', battleMusic, '-i', canopyMusic];
  const activeCues = cues.slice(0, 48);
  for (const c of activeCues) {
    inputs.push('-i', path.join(AUDIO_ROOT, c.relPath));
  }

  const tBatSec = (tBattle / 1000).toFixed(2);
  const tMultiSec = Math.max(Number(tBatSec) + 2, tMultiBiome / 1000).toFixed(2);

  const filterParts = [
    `[1:a]atrim=0:${tBatSec},afade=t=out:st=${Math.max(0, Number(tBatSec) - 0.5).toFixed(2)}:d=0.5,volume=0.40[m1]`,
    `[2:a]atrim=0:${Math.max(2, Number(tMultiSec) - Number(tBatSec)).toFixed(2)},afade=t=in:st=0:d=0.35,adelay=${Math.round(tBattle)}|${Math.round(tBattle)},volume=0.45[m2]`,
    `[3:a]atrim=0:12,afade=t=in:st=0:d=0.35,adelay=${Math.round(tMultiBiome)}|${Math.round(tMultiBiome)},volume=0.42[m3]`,
  ];

  const mixLabels = ['[m1]', '[m2]', '[m3]'];
  activeCues.forEach((c, idx) => {
    const inIdx = 4 + idx;
    const ms = Math.round(c.ms);
    filterParts.push(`[${inIdx}:a]aformat=channel_layouts=stereo,adelay=${ms}|${ms},volume=${c.vol.toFixed(2)}[c${idx}]`);
    mixLabels.push(`[c${idx}]`);
  });

  filterParts.push(
    `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.92[aout]`
  );

  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      ...inputs,
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '0:v:0',
      '-map',
      '[aout]',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '21',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-ac',
      '2',
      '-b:a',
      '192k',
      '-shortest',
      OUT_MP4,
    ],
    { encoding: 'utf8' }
  );

  if (res.status !== 0) {
    throw new Error(`ffmpeg mux failed: ${res.stderr}`);
  }
  const sizeMb = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
  console.log(`[record-play-video] Saved 1280x800 stereo demo -> ${OUT_MP4} (${sizeMb} MB, ${activeCues.length} foley cues)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
