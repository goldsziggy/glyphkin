#!/usr/bin/env node
/**
 * Glyphkin Phase 5 Live Playtest QA Driver (1280x800 Viewport)
 * Runs Pass 1 (16-MVP Sprite Bench), Pass 2 (Full Production Playable Loop + MCP API + Reload),
 * and Pass 3 (Optional XploreOS 192.168.1.156:8443 reachability check).
 */

import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = 'C:/Users/Z/.gemini/antigravity/scratch/glyphkin';
const QA_DIR = path.join(ROOT, 'docs', 'qa');
const CHROME_PATH = 'C:/Users/Z/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe';

fs.mkdirSync(QA_DIR, { recursive: true });

function checkTcp(host, port, timeoutMs = 2000) {
  return new Promise((resolve) => {
    const sock = new net.Socket();
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      sock.destroy();
      resolve(ok);
    };
    sock.setTimeout(timeoutMs);
    sock.once('connect', () => done(true));
    sock.once('timeout', () => done(false));
    sock.once('error', () => done(false));
    sock.connect(port, host);
  });
}

async function holdKey(page, key, ms) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

async function typeSlow(page, word, delayMs = 65) {
  for (const ch of word) {
    await page.keyboard.press(ch);
    await page.waitForTimeout(delayMs);
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME_PATH });
  const report = {
    pass1_spriteBench: {},
    pass2_playableLoop: {},
    pass3_xploreos: {},
  };

  try {
    // =========================================================================
    // PASS 1: SPRITE BENCH AUDIT (ALL 16 MVP MONSTERS)
    // =========================================================================
    {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(e.message));

      await page.goto('http://127.0.0.1:5173/tests/sprite-bench.html', { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      const cardCount = await page.locator('.card').count();

      // Cycle all 4 poses + Pristine toggle
      for (const pose of ['attack', 'hit', 'happy', 'idle']) {
        await page.click(`button[data-pose="${pose}"]`);
        await page.waitForTimeout(200);
      }
      await page.click('#toggle-pristine');
      await page.waitForTimeout(200);
      await page.click('#toggle-pristine');
      await page.waitForTimeout(300);

      await page.screenshot({
        path: path.join(QA_DIR, '03_Glyphkin_Sprite_Bench_16MVP.png'),
        fullPage: true,
      });

      report.pass1_spriteBench = {
        cardsRendered: cardCount,
        consoleErrors: errors,
        passed: cardCount === 16 && errors.length === 0,
      };
      await page.close();
      console.log('[Pass 1 Sprite Bench]', report.pass1_spriteBench);
    }

    // =========================================================================
    // PASS 2: END-TO-END PLAYABLE LOOP ON PRODUCTION BUILD (vite preview :4173)
    // =========================================================================
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const consoleErrors = [];
      const externalRequests = [];

      page.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(m.text());
      });
      page.on('pageerror', (e) => consoleErrors.push(e.message));
      page.on('request', (req) => {
        const u = req.url();
        if (!u.startsWith('http://127.0.0.1:4173') && !u.startsWith('data:') && !u.startsWith('blob:')) {
          externalRequests.push(u);
        }
      });

      await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-action="new-adventure"]', { timeout: 10000 });

      // Enter Starter Pick screen, select Ashkit (triggers cry), capture screenshot 04
      await page.click('[data-action="new-adventure"]');
      await page.waitForSelector('[data-starter-card="gk_001"]', { timeout: 5000 });
      await page.click('[data-starter-card="gk_001"]');
      await page.waitForTimeout(450);

      await page.screenshot({ path: path.join(QA_DIR, '04_Glyphkin_Starter_Pick.png') });

      // Start adventure -> OverworldScene
      await page.click('[data-action="begin-adventure"]');
      await page.waitForSelector('.gk-biome-pill', { timeout: 10000 });
      await page.waitForTimeout(500);

      // Walk with WASD + Arrow keys toward Scribe Dojo (starts at 420,430; Dojo interact is at 350,390)
      await holdKey(page, 'KeyA', 420);
      await holdKey(page, 'KeyW', 320);
      await page.waitForTimeout(200);

      // Interact with Scribe Dojo via SPACE
      await page.keyboard.press('Space');
      await page.waitForTimeout(450);
      const dojoOpened = await page.locator('.gk-modal-backdrop, .gk-dialog-card, .gk-overlay-card').count();
      if (dojoOpened > 0) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
      }

      // Walk south-east slightly with Arrow keys to frame Dojo, keycap stones, Ashkit follower, and Saladon!
      await holdKey(page, 'ArrowRight', 280);
      await holdKey(page, 'ArrowDown', 220);
      await page.waitForTimeout(250);

      // Capture screenshot 05 (Overworld Live)
      await page.screenshot({ path: path.join(QA_DIR, '05_Glyphkin_Overworld_Live.png') });

      // Walk diagonally right+down directly into Saladon Lv.2 (anchored at 520, 540, right below-right of player!)
      let enteredBattle = false;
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
      for (const [k1, k2, dur] of walkSteps) {
        const snap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
        if (snap?.screen === 'battle') {
          enteredBattle = true;
          break;
        }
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

      const snapBattleStart = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      console.log('Battle started:', enteredBattle, 'Enemy:', snapBattleStart?.enemyMonster);

      // Wait until red PARRY telegraph activates (~3.5s) so screenshot 06 shows BOTH Emerald typed progress AND active PARRY!
      let parryWord = null;
      for (let t = 0; t < 45; t++) {
        const s = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
        if (s?.activeParryWord) {
          parryWord = s.activeParryWord;
          break;
        }
        await page.waitForTimeout(200);
      }

      // Pick Slot 0 (Quick Jab) if >= 4 letters, else Slot 1 (Heavy Strike, which hits Terra Stone Armor safely for ~24 dmg on 50 HP Saladon!)
      const snapForShot = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
      const words = snapForShot?.visibleMoveWords ?? [];
      const targetMove =
        (words[0] && words[0].length >= 4 ? words[0] : null) ??
        (words[1] && words[1].length >= 4 ? words[1] : null) ??
        words[0] ??
        'flash';
      await typeSlow(page, targetMove.slice(0, 3), 35);
      await page.waitForTimeout(80);

      // Verify NO virtual keyboard exists on screen
      const hasVirtualKb = await page.evaluate(() => Boolean(document.querySelector('[data-virtual-keyboard], .virtual-keyboard')));

      // Capture screenshot 06 (Battle Live: Emerald progress + red PARRY + real sprites + meadow backdrop!)
      await page.screenshot({ path: path.join(QA_DIR, '06_Glyphkin_Battle_Live.png') });

      // Finish typing that move card cleanly
      await typeSlow(page, targetMove.slice(3), 35);
      await page.waitForTimeout(120);

      // Now complete a clean PARRY, weaken Saladon (50 HP) into <= 30% HP (<= 15 HP), and execute CATCH + 3-word Soul-Binding!
      let parriedCleanly = false;
      let capturedCleanly = false;
      let battleLoops = 0;

      while (battleLoops < 110) {
        battleLoops++;
        const s = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
        if (!s) break;
        if (battleLoops <= 18 || s.screen === 'capture' || s.screen === 'overworld') {
          console.log(`[turn ${battleLoops}] screen=${s.screen} hp=${s.enemyMonster?.hp}/${s.enemyMonster?.maxHp} parry=${s.activeParryWord} words=${JSON.stringify(s.visibleMoveWords)}`);
        }
        if (s.screen === 'overworld') {
          break;
        }

        if (s.screen === 'capture' && Array.isArray(s.captureWords)) {
          for (let wi = 0; wi < 6; wi++) {
            const curSnap = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());
            if (curSnap?.screen !== 'capture') break;
            const activeChant = await page.evaluate(() => {
              const rem = document.querySelector('[data-ref="capture-remain"]')?.textContent ?? '';
              return rem.trim();
            });
            if (activeChant) {
              if (wi === 0) {
                // Type first 2 letters and grab a bonus live Soul-Binding Ring proof screenshot!
                await typeSlow(page, activeChant.slice(0, 2), 45);
                await page.waitForTimeout(80);
                await page.screenshot({ path: path.join(QA_DIR, '06b_Glyphkin_SoulBinding_Live.png') });
                await typeSlow(page, activeChant.slice(2), 45);
              } else {
                await typeSlow(page, activeChant, 50);
              }
              await page.waitForTimeout(260);
            } else {
              await page.waitForTimeout(160);
            }
          }
          capturedCleanly = true;
          await page.waitForTimeout(2200);
          continue;
        }

        if (s.activeParryWord) {
          await typeSlow(page, s.activeParryWord, 40);
          parriedCleanly = true;
          await page.waitForTimeout(260);
          continue;
        }

        const enemyHp = s.enemyMonster?.hp ?? 0;
        const enemyMax = s.enemyMonster?.maxHp ?? 1;
        const hpRatio = enemyHp / Math.max(1, enemyMax);

        // Wait for our clean Parry before catching if not yet parried
        if (!parriedCleanly && hpRatio <= 0.45) {
          await page.waitForTimeout(220);
          continue;
        }

        if (hpRatio > 0 && hpRatio <= 0.30 && !s.enemyMonster?.isBoss) {
          await typeSlow(page, 'catch', 50);
          await page.waitForTimeout(380);
          continue;
        }

        // Prefer Quick Jab (slot 0) to safely drop 50 HP Saladon into <= 15 HP (<= 30%) without KO
        const curWords = s.visibleMoveWords ?? [];
        if (curWords.length > 0) {
          const chosen = curWords[0];
          await typeSlow(page, chosen, 65);
          await page.waitForTimeout(360);
        } else {
          await page.waitForTimeout(220);
        }
      }

      // Wait for return to Overworld & Post-Battle Summary Card
      await page.waitForTimeout(1400);
      const summaryVisible = await page.locator('.gk-modal-backdrop, .gk-summary-card, [data-action="dismiss-summary"]').count();
      if (summaryVisible > 0) {
        await page.keyboard.press('Space');
        await page.waitForTimeout(450);
      }

      // Open Esc Pause menu -> Lexidex tab -> Click #010 Saladon -> Screenshot 07!
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      const lexTab = page.locator('[data-tab="lexidex"]');
      if (await lexTab.count()) {
        await lexTab.click();
        await page.waitForTimeout(350);
      }
      const saladonCell = page.locator('[data-dex-id="gk_010"]');
      if (await saladonCell.count()) {
        await saladonCell.click();
        await page.waitForTimeout(250);
      }
      await page.screenshot({ path: path.join(QA_DIR, '07_Glyphkin_Capture_And_Lexidex.png') });

      const snapAfterCapture = await page.evaluate(() => window.GlyphkinAPI?.state.getSnapshot());

      // Live MCP API test: queueNextWords + upsertWordPack + RELOAD persistence!
      const mcpResult = await page.evaluate(async () => {
        const api = window.GlyphkinAPI;
        if (!api) return { ok: false, reason: 'GlyphkinAPI missing' };
        const q = api.dictionary.queueNextWords(['flask', 'salad']);
        const pack = await api.content.upsertWordPack({
          id: 'qa_custom_pack',
          name: 'QA Custom Spelling Pack',
          keys: ['a', 's', 'd', 'f', 'j', 'k', 'l'],
          parry: ['ask', 'all'],
          short: ['dash', 'glad'],
          medium: ['flask', 'salad'],
          skill: ['sizzle', 'splash'],
        });
        return { ok: true, queued: q, packId: pack.id };
      });

      // Reload page and verify IndexedDB persistence!
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('[data-action="continue"]', { timeout: 10000 });
      await page.waitForTimeout(400);

      const postReload = await page.evaluate(() => {
        const api = window.GlyphkinAPI;
        const packs = api?.content.listPacks().wordPacks.map((p) => p.id) ?? [];
        const snap = api?.state.getSnapshot();
        return {
          hasCustomPack: packs.includes('qa_custom_pack'),
          lexidexCaughtCount: snap?.lexidexCaughtCount ?? 0,
          continueVisible: Boolean(document.querySelector('[data-action="continue"]')),
        };
      });

      report.pass2_playableLoop = {
        enteredBattle,
        enemyName: snapBattleStart?.enemyMonster?.name,
        parryTelegraphObserved: Boolean(parryWord),
        parriedCleanly,
        capturedCleanly,
        hasVirtualKeyboard: hasVirtualKb,
        lexidexAfterCapture: snapAfterCapture?.lexidexCaughtCount,
        mcpResult,
        postReload,
        consoleErrors,
        externalRequests,
        passed:
          enteredBattle &&
          Boolean(parryWord) &&
          parriedCleanly &&
          capturedCleanly &&
          !hasVirtualKb &&
          (snapAfterCapture?.lexidexCaughtCount ?? 0) >= 2 &&
          postReload.hasCustomPack &&
          postReload.lexidexCaughtCount >= 2 &&
          postReload.continueVisible &&
          consoleErrors.length === 0 &&
          externalRequests.length === 0,
      };
      console.log('[Pass 2 Playable Loop]', JSON.stringify(report.pass2_playableLoop, null, 2));
      await context.close();
    }

    // =========================================================================
    // PASS 3: OPTIONAL XPLOREOS SIDELOAD REACHABILITY CHECK
    // =========================================================================
    const xploreReachable = await checkTcp('192.168.1.156', 8443, 2000);
    report.pass3_xploreos = {
      target: '192.168.1.156:8443',
      reachable: xploreReachable,
      status: xploreReachable ? 'REACHABLE (ready for sideload)' : 'UNREACHABLE (skipped gracefully)',
    };
    console.log('[Pass 3 XploreOS]', report.pass3_xploreos);

    fs.writeFileSync(path.join(QA_DIR, 'qa-report.json'), JSON.stringify(report, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
