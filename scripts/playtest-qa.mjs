/**
 * Glyphkin v2.0 Live Playtest & Hardening QA Driver (1280x800 Viewport)
 * - Pass 1: Paginated 360-Monster Sprite Bench (15 pages x 24, live canvas Pristine, zero _pristine.webp fetches)
 * - Pass 2: Full v2.0 Gameplay & Hardening Audit on production vite preview (:4173):
 *     * 5 Home-Row Starters Picker (gk_001, gk_004, gk_007, gk_121, gk_124)
 *     * Living Overworld Tiles: grassRustlesTriggered >= 3, waterFramesAdvanced >= 4
 *     * Zero "Scribe Mar" text truncation anywhere in DOM
 *     * Virtualized 360-Entry Lexidex: openMs < 4ms, queryLexidex() === 360, zero _pristine.webp fetches
 *     * Sub-Route Lazy VRAM Streaming: <= 24 resident monster atlases across 1B -> 3B -> 5B
 *     * Active Typing Combat: parriesSeen >= 1, staggersSeen >= 1, peakWpm <= 95 on 3-letter Quick Jabs
 *     * 60fps Profiler, ?visualTheme token check, zero console errors, zero external requests
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const QA_DIR = path.join(ROOT, 'docs', 'qa');
const CHROME_PATH = 'C:/Users/Z/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe';

fs.mkdirSync(QA_DIR, { recursive: true });

async function typeWord(page, word, delayMs = 85) {
  for (const ch of word) {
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

async function holdKey(page, code, durationMs) {
  await page.keyboard.down(code);
  await page.waitForTimeout(durationMs);
  await page.keyboard.up(code);
}

async function measureFrameTime(page, sampleFrames = 90) {
  return page.evaluate(
    (count) =>
      new Promise((resolve) => {
        const deltas = [];
        let last = performance.now();
        function step(now) {
          deltas.push(now - last);
          last = now;
          if (deltas.length >= count) {
            const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
            const sorted = [...deltas].sort((a, b) => a - b);
            const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? avg;
            resolve({
              avgMs: Number(avg.toFixed(2)),
              p95Ms: Number(p95.toFixed(2)),
              fps: Number((1000 / Math.max(1, avg)).toFixed(1)),
            });
          } else {
            requestAnimationFrame(step);
          }
        }
        requestAnimationFrame(step);
      }),
    sampleFrames
  );
}

async function run() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-webgl'],
  });

  const report = {
    generatedAt: new Date().toISOString(),
    version: '2.0.0',
    pass1_spriteBench360: {},
    pass2_v2Playtest: {},
    v2Assertions: {},
    frameMetrics: {},
    visualThemeCheck: {},
  };

  try {
    // =========================================================================
    // PASS 1: PAGINATED 360-MONSTER SPRITE BENCH AUDIT (15 pages x 24)
    // =========================================================================
    {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const errors = [];
      const pristineFetches = [];
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('request', (req) => {
        if (/_pristine\.webp/i.test(req.url())) pristineFetches.push(req.url());
      });

      await page.goto('http://127.0.0.1:5173/tests/sprite-bench.html', { waitUntil: 'networkidle' });
      await page.waitForFunction(() => document.querySelectorAll('.card').length === 24, { timeout: 25000 });
      await page.waitForTimeout(500);

      const benchState = await page.evaluate(() => window.__spriteBench?.getState?.());
      const page1Cards = await page.locator('.card').count();
      const pageButtonsCount = await page.locator('button[data-page]').count();

      // Cycle all 4 poses + live Pristine canvas toggle (verify zero _pristine.webp requests!)
      for (const pose of ['attack', 'hit', 'happy', 'idle']) {
        await page.click(`button[data-pose="${pose}"]`);
        await page.waitForTimeout(160);
      }
      await page.click('#toggle-pristine');
      await page.waitForTimeout(260);
      await page.screenshot({ path: path.join(QA_DIR, 'v2_01_sprite_bench_p1.png') });
      await page.click('#toggle-pristine');
      await page.waitForTimeout(200);

      // Jump to page 15 to verify final page (#337-#360) renders 24 cards
      await page.click('button[data-page="15"]');
      await page.waitForTimeout(400);
      const page15Cards = await page.locator('.card').count();

      report.pass1_spriteBench360 = {
        totalMonsters: benchState?.totalMonsters ?? 0,
        totalPages: pageButtonsCount,
        page1Cards,
        page15Cards,
        pristineWebpFetches: pristineFetches.length,
        consoleErrors: errors,
        passed:
          (benchState?.totalMonsters ?? 0) === 360 &&
          pageButtonsCount === 15 &&
          page1Cards === 24 &&
          page15Cards === 24 &&
          pristineFetches.length === 0 &&
          errors.length === 0,
      };
      await page.close();
      console.log('[Pass 1 — 360-Sprite Bench]', report.pass1_spriteBench360);
    }

    // =========================================================================
    // PASS 2: FULL v2.0 PLAYTEST, LIVING WORLD, 360-LEXIDEX, VRAM & COMBAT QA
    // =========================================================================
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const consoleErrors = [];
      const externalRequests = [];
      const pristineFetches = [];

      page.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(m.text());
      });
      page.on('pageerror', (e) => consoleErrors.push(e.message));
      page.on('request', (req) => {
        const u = req.url();
        if (/_pristine\.webp/i.test(u)) pristineFetches.push(u);
        if (!u.startsWith('http://127.0.0.1:4173') && !u.startsWith('data:') && !u.startsWith('blob:')) {
          externalRequests.push(u);
        }
      });

      // Verify ?visualTheme token inheritance on load
      await page.goto('http://127.0.0.1:4173/?visualTheme=obsidian', { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-action="new-adventure"]', { timeout: 15000 });
      const appliedTheme = await page.evaluate(() => document.documentElement.dataset.visualTheme);
      report.visualThemeCheck = {
        requested: 'obsidian',
        applied: appliedTheme,
        passed: appliedTheme === 'obsidian',
      };

      // 1. Step 1 Trainer Picker -> Step 2 (5 Home-Row Starters Picker)
      await page.click('[data-action="new-adventure"]');
      await page.waitForSelector('[data-action="next-starter"]', { timeout: 8000 });
      await page.click('[data-action="next-starter"]');
      await page.waitForSelector('[data-starter-card="gk_001"]', { timeout: 8000 });

      const starterIdsPresent = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-starter-card]')).map((el) => el.dataset.starterCard)
      );
      await page.screenshot({ path: path.join(QA_DIR, 'v2_02_5_starters_picker.png') });

      await page.click('[data-starter-card="gk_001"]');
      await page.waitForTimeout(200);
      await page.click('[data-action="begin-adventure"]');
      await page.waitForSelector('.gk-biome-pill', { timeout: 12000 });
      await page.waitForTimeout(900);

      // 2. Living Overworld Tiles: walk through tall grass & let water animate
      await holdKey(page, 'KeyD', 750);
      await holdKey(page, 'KeyS', 750);
      await holdKey(page, 'KeyA', 750);
      await holdKey(page, 'KeyW', 650);
      await holdKey(page, 'KeyD', 650);
      await page.waitForTimeout(500);

      const livingStats = await page.evaluate(() => window.GlyphkinAPI?.world.getLivingTileStats());
      const grassRustlesTriggered = livingStats?.rustleCount ?? 0;
      const waterFramesAdvanced = livingStats?.waterFramesAdvanced ?? 0;

      // Zero "Scribe Mar" truncation audit on visible DOM
      const scribeMarTruncationFound = await page.evaluate(() => {
        const text = document.body?.innerText || '';
        return /\bScribe Mar\b(?!k|a|i|t|c|s|y)/i.test(text) || text.includes('Scribe Mar...');
      });

      await page.screenshot({ path: path.join(QA_DIR, 'v2_03_living_overworld.png') });

      // 3. Virtualized < 4ms 360-Entry Lexidex audit
      const lexBtn = page.locator('[data-action="open-lexidex"]').first();
      await lexBtn.click();
      await page.waitForSelector('[data-role="lex-vscroll"]', { timeout: 6000 });
      await page.waitForTimeout(200);

      const lexidexOpenMs = await page.evaluate(() => window.__glyphkinLexidexOpenMs ?? 999);
      const lexidexQueryCount = await page.evaluate(
        () => window.GlyphkinAPI?.content.queryLexidex()?.length ?? 0
      );

      // Click Toggle Pristine inside Lexidex detail card to verify live in-memory canvas remap
      const togglePristineBtn = page.locator('[data-action="toggle-pristine-preview"]').first();
      if ((await togglePristineBtn.count()) > 0) {
        await togglePristineBtn.click();
        await page.waitForTimeout(250);
      }
      await page.screenshot({ path: path.join(QA_DIR, 'v2_04_lexidex_360.png') });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // 4. Sub-Route Lazy VRAM Streaming <= 24 check across 1B -> 3B -> 5B
      const vramSteps = [];
      for (const sr of ['1B', '3B', '5B']) {
        const res = await page.evaluate(
          (id) => window.GlyphkinAPI?.world.streamSubRoute(id),
          sr
        );
        vramSteps.push(res);
      }
      const maxResidentAtlases = Math.max(
        0,
        ...vramSteps.map((s) => Number(s?.residentMonsterAtlases ?? 999))
      );

      // 5. Launch Expedition with subRoutes & test 3v3 Combat (Parry, Stagger, Quick-Jab WPM <= 95)
      const expRun = await page.evaluate(() =>
        window.GlyphkinAPI?.run.startCustomExpedition({
          seed: 2026,
          subRoutes: ['1B', '3B', '5B'],
          scribeClass: 'chrono_typist',
          starterIds: ['gk_001', 'gk_004', 'gk_007'],
          forcedRelics: ['rel_coiled_aviator'],
        })
      );
      await page.waitForFunction(
        () => window.GlyphkinAPI?.state.getSnapshot()?.screen === 'trail',
        { timeout: 12000 }
      );
      await page.waitForTimeout(600);

      // Enter first Wild Pack node
      await page.keyboard.press('Space');
      await page.waitForFunction(
        () => window.GlyphkinAPI?.state.getSnapshot()?.screen === 'battle',
        { timeout: 15000 }
      );
      await page.waitForTimeout(700);

      const hasVirtualKb = await page.evaluate(() =>
        Boolean(document.querySelector('[data-virtual-keyboard], .virtual-keyboard'))
      );

      const battleFps = await measureFrameTime(page, 90);
      report.frameMetrics = battleFps;

      let parriesSeen = 0;
      let staggersSeen = 0;
      let peakQuickJabWpm = 0;
      let capturedBattleShot = false;

      for (let loop = 0; loop < 75; loop++) {
        const snap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
        if (!snap || snap.screen !== 'battle') break;

        if (snap.enemies?.some((e) => e.isStaggered)) {
          staggersSeen++;
        }

        if (snap.activeParryWord) {
          await typeWord(page, snap.activeParryWord, 65);
          parriesSeen++;
          if (!capturedBattleShot) {
            await page.screenshot({ path: path.join(QA_DIR, 'v2_05_battle_parry_stagger.png') });
            capturedBattleShot = true;
          }
          await page.waitForTimeout(180);
          continue;
        }

        const words = snap.visibleMoveWords ?? [];
        if (words.length > 0) {
          // Alternate 3-letter Quick Jab (slot 0) to sample peakWpm and Heavy Strike (slot 1) to crack Poise!
          const quickJab = words.find((w) => w.length === 3) ?? words[0];
          const heavyOrSynergy = words[3] || words[1] || words[0];
          const useQuickJab = loop < 2;
          const chosen = useQuickJab ? quickJab : heavyOrSynergy;

          await typeWord(page, chosen, useQuickJab ? 95 : 55);
          await page.waitForTimeout(180);

          if (useQuickJab) {
            const afterSnap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
            const wpm = Number(afterSnap?.rollingWpm ?? 0);
            if (wpm > peakQuickJabWpm) peakQuickJabWpm = wpm;
          }

          if (!capturedBattleShot && (staggersSeen > 0 || loop >= 3)) {
            await page.screenshot({ path: path.join(QA_DIR, 'v2_05_battle_parry_stagger.png') });
            capturedBattleShot = true;
          }
        } else {
          await page.waitForTimeout(180);
        }
      }

      if (!capturedBattleShot) {
        await page.screenshot({ path: path.join(QA_DIR, 'v2_05_battle_parry_stagger.png') });
      }

      // 6. Multi-SubRoute visual proof (3B + 5B)
      await page.evaluate(() =>
        window.GlyphkinAPI?.run.startCustomExpedition({
          seed: 3030,
          subRoutes: ['3B'],
          scribeClass: 'tide_weaver',
          starterIds: ['gk_001', 'gk_121', 'gk_124'],
        })
      );
      await page.waitForTimeout(1200);
      const buf3B = await page.screenshot();

      await page.evaluate(() =>
        window.GlyphkinAPI?.run.startCustomExpedition({
          seed: 5050,
          subRoutes: ['5B'],
          scribeClass: 'bastion_scribe',
          starterIds: ['gk_001', 'gk_121', 'gk_124'],
        })
      );
      await page.waitForTimeout(1200);
      const buf5B = await page.screenshot();

      const topHalf = await sharp(buf3B).resize(1280, 400, { fit: 'cover' }).toBuffer();
      const botHalf = await sharp(buf5B).resize(1280, 400, { fit: 'cover' }).toBuffer();
      await sharp({
        create: { width: 1280, height: 800, channels: 4, background: { r: 16, g: 22, b: 31, alpha: 1 } },
      })
        .composite([
          { input: topHalf, top: 0, left: 0 },
          { input: botHalf, top: 400, left: 0 },
        ])
        .png()
        .toFile(path.join(QA_DIR, 'v2_06_multi_subroute.png'));

      const v2Assertions = {
        fiveHomeRowStarters:
          starterIdsPresent.length === 5 &&
          ['gk_001', 'gk_004', 'gk_007', 'gk_121', 'gk_124'].every((id) =>
            starterIdsPresent.includes(id)
          ),
        parriesSeen: { value: parriesSeen, min: 1, passed: parriesSeen >= 1 },
        staggersSeen: { value: staggersSeen, min: 1, passed: staggersSeen >= 1 },
        peakWpmQuickJab: { value: peakQuickJabWpm, max: 95, passed: peakQuickJabWpm <= 95 },
        grassRustlesTriggered: { value: grassRustlesTriggered, min: 3, passed: grassRustlesTriggered >= 3 },
        waterFramesAdvanced: { value: waterFramesAdvanced, min: 4, passed: waterFramesAdvanced >= 4 },
        zeroScribeMarTruncation: { found: scribeMarTruncationFound, passed: !scribeMarTruncationFound },
        lexidex360OpenMs: { value: lexidexOpenMs, max: 4, queryCount: lexidexQueryCount, passed: lexidexOpenMs < 4 && lexidexQueryCount === 360 },
        vramResidentCap24: { maxResidentAtlases, cap: 24, steps: vramSteps, passed: maxResidentAtlases <= 24 },
        zeroPristineWebpFetches: { count: pristineFetches.length, passed: pristineFetches.length === 0 },
      };

      report.v2Assertions = v2Assertions;
      report.pass2_v2Playtest = {
        hasVirtualKb,
        customExpeditionSeed: expRun?.seed ?? null,
        consoleErrors,
        externalRequests,
        passed:
          !hasVirtualKb &&
          consoleErrors.length === 0 &&
          externalRequests.length === 0 &&
          v2Assertions.fiveHomeRowStarters &&
          v2Assertions.parriesSeen.passed &&
          v2Assertions.staggersSeen.passed &&
          v2Assertions.peakWpmQuickJab.passed &&
          v2Assertions.grassRustlesTriggered.passed &&
          v2Assertions.waterFramesAdvanced.passed &&
          v2Assertions.zeroScribeMarTruncation.passed &&
          v2Assertions.lexidex360OpenMs.passed &&
          v2Assertions.vramResidentCap24.passed &&
          v2Assertions.zeroPristineWebpFetches.passed,
      };

      console.log('[Pass 2 — v2.0 Assertions]', JSON.stringify(v2Assertions, null, 2));
      await context.close();
    }
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(QA_DIR, 'qa-report-v2.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('[QA Report Written]', path.join(QA_DIR, 'qa-report-v2.json'));
  if (!report.pass1_spriteBench360.passed || !report.pass2_v2Playtest.passed) {
    process.exitCode = 1;
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
