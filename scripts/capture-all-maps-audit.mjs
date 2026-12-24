#!/usr/bin/env node
/**
 * Captures all 26 live rendered Glyphkin v2.0 maps (6 Cities, 6 Outpost Towns,
 * 12 Wilderness Routes, Dojo Interior, Gym Interior) at 1280x800 from the live
 * Vite preview server, and stitches labeled contact sheets for visual QA.
 *
 * Usage: node scripts/capture-all-maps-audit.mjs [--tag=before|after] [--port=4174]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME_PATH = 'C:/Users/Z/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe';

const tagArg = process.argv.find((a) => a.startsWith('--tag='));
const portArg = process.argv.find((a) => a.startsWith('--port='));
const TAG = tagArg ? tagArg.split('=')[1] : 'before';
const PORT = portArg ? Number(portArg.split('=')[1]) : 4174;
const OUT_DIR = path.join(ROOT, 'docs', 'qa', `map-audit-${TAG}`);
fs.mkdirSync(OUT_DIR, { recursive: true });

const MAPS = [
  // 6 Regional Gym Cities
  { id: 'HomeRowMeadows', biomeId: 'HomeRowMeadows', view: 'exterior', group: 'cities', label: 'City 1: Meadowvale Town (HomeRowMeadows)' },
  { id: 'CanopyReach', biomeId: 'CanopyReach', view: 'exterior', group: 'cities', label: 'City 2: Treetop Village (CanopyReach)' },
  { id: 'SunkenCaverns', biomeId: 'SunkenCaverns', view: 'exterior', group: 'cities', label: 'City 3: Geode Hollow (SunkenCaverns)' },
  { id: 'TwinPeakCitadel', biomeId: 'TwinPeakCitadel', view: 'exterior', group: 'cities', label: 'City 4: Alpine Bastion (TwinPeakCitadel)' },
  { id: 'ClockworkFoundry', biomeId: 'ClockworkFoundry', view: 'exterior', group: 'cities', label: 'City 5: Gearworks Crossing (ClockworkFoundry)' },
  { id: 'InkwellAbyss', biomeId: 'InkwellAbyss', view: 'exterior', group: 'cities', label: 'City 6: Astral Quay (InkwellAbyss)' },
  // 6 Outpost Towns
  { id: 'Town_Millbrook', biomeId: 'HomeRowMeadows', view: 'exterior', group: 'outposts', label: 'Outpost 1: Millbrook Crossing' },
  { id: 'Town_Sunbough', biomeId: 'CanopyReach', view: 'exterior', group: 'outposts', label: 'Outpost 2: Sunbough Hamlet' },
  { id: 'Town_LanternHollow', biomeId: 'SunkenCaverns', view: 'exterior', group: 'outposts', label: 'Outpost 3: Lantern Hollow' },
  { id: 'Town_Snowcrest', biomeId: 'TwinPeakCitadel', view: 'exterior', group: 'outposts', label: 'Outpost 4: Snowcrest Rest' },
  { id: 'Town_Steamport', biomeId: 'ClockworkFoundry', view: 'exterior', group: 'outposts', label: 'Outpost 5: Steamport Terrace' },
  { id: 'Town_Starwatch', biomeId: 'InkwellAbyss', view: 'exterior', group: 'outposts', label: 'Outpost 6: Starwatch Landing' },
  // 12 Wilderness Routes (Regions 1-3)
  { id: 'Route1_WhisperingPath', biomeId: 'HomeRowMeadows', view: 'exterior', group: 'routes_1_3', label: 'Route 1: Whispering Path' },
  { id: 'Route1B_Cloverstream', biomeId: 'HomeRowMeadows', view: 'exterior', group: 'routes_1_3', label: 'Route 1B: Cloverstream' },
  { id: 'Route2_Galebridge', biomeId: 'CanopyReach', view: 'exterior', group: 'routes_1_3', label: 'Route 2: Galebridge' },
  { id: 'Route2B_Cloudvine', biomeId: 'CanopyReach', view: 'exterior', group: 'routes_1_3', label: 'Route 2B: Cloudvine' },
  { id: 'Route3_CrystalPass', biomeId: 'SunkenCaverns', view: 'exterior', group: 'routes_1_3', label: 'Route 3: Crystal Pass' },
  { id: 'Route3B_GlowstoneGorge', biomeId: 'SunkenCaverns', view: 'exterior', group: 'routes_1_3', label: 'Route 3B: Glowstone Gorge' },
  // 12 Wilderness Routes (Regions 4-6)
  { id: 'Route4_FrostRidge', biomeId: 'TwinPeakCitadel', view: 'exterior', group: 'routes_4_6', label: 'Route 4: Frost Ridge' },
  { id: 'Route4B_GlacierSwitchback', biomeId: 'TwinPeakCitadel', view: 'exterior', group: 'routes_4_6', label: 'Route 4B: Glacier Switchback' },
  { id: 'Route5_BrassCauseway', biomeId: 'ClockworkFoundry', view: 'exterior', group: 'routes_4_6', label: 'Route 5: Brass Causeway' },
  { id: 'Route5B_PistonViaduct', biomeId: 'ClockworkFoundry', view: 'exterior', group: 'routes_4_6', label: 'Route 5B: Piston Viaduct' },
  { id: 'Route6_StarlightRoad', biomeId: 'InkwellAbyss', view: 'exterior', group: 'routes_4_6', label: 'Route 6: Starlight Road' },
  { id: 'Route6B_NebulaAscent', biomeId: 'InkwellAbyss', view: 'exterior', group: 'routes_4_6', label: 'Route 6B: Nebula Ascent' },
  // 2 Interiors
  { id: 'dojo_interior', biomeId: 'HomeRowMeadows', view: 'dojo', group: 'interiors', label: 'Interior: Scribe Dojo & Healing Center' },
  { id: 'gym_interior', biomeId: 'HomeRowMeadows', view: 'gym', group: 'interiors', label: 'Interior: Scribe Master Gym' },
];

async function stitchSheet(items, outName, cols = 2) {
  const thumbW = 640;
  const thumbH = 400;
  const labelH = 30;
  const cellH = thumbH + labelH;
  const rows = Math.ceil(items.length / cols);
  const sheetW = cols * thumbW;
  const sheetH = rows * cellH;

  const composites = [];
  for (let i = 0; i < items.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * thumbW;
    const y = row * cellH;
    const imgBuf = await sharp(items[i].filePath).resize(thumbW, thumbH, { kernel: 'lanczos3' }).png().toBuffer();
    const esc = items[i].label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const svg = Buffer.from(
      `<svg width="${thumbW}" height="${labelH}" xmlns="http://www.w3.org/2000/svg">` +
        `<rect width="${thumbW}" height="${labelH}" fill="#121721"/>` +
        `<text x="12" y="20" fill="#F2EAD8" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="700">${esc}</text>` +
        `</svg>`
    );
    composites.push({ input: svg, left: x, top: y });
    composites.push({ input: imgBuf, left: x, top: y + labelH });
  }

  const outPath = path.join(OUT_DIR, outName);
  await sharp({
    create: { width: sheetW, height: sheetH, channels: 4, background: { r: 14, g: 17, b: 23, alpha: 1 } },
  })
    .composite(composites)
    .png({ compressionLevel: 8 })
    .toFile(outPath);
  return outPath;
}

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-webgl'],
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  await page.goto(`http://127.0.0.1:${PORT}/?visualTheme=obsidian`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-action="new-adventure"]', { timeout: 15000 });
  await page.click('[data-action="new-adventure"]');
  await page.waitForSelector('[data-action="next-starter"]', { timeout: 8000 });
  await page.click('[data-action="next-starter"]');
  await page.waitForSelector('[data-starter-card="gk_001"]', { timeout: 8000 });
  await page.click('[data-starter-card="gk_001"]');
  await page.waitForTimeout(150);
  await page.click('[data-action="begin-adventure"]');
  await page.waitForFunction(() => Boolean(window.__glyphkinOverworld), { timeout: 15000 });
  await page.waitForTimeout(700);

  const results = [];
  for (const m of MAPS) {
    await page.evaluate((cfg) => {
      const ow = window.__glyphkinOverworld;
      if (!ow) throw new Error('No OverworldScene');
      ow.spawnGraceMs = 999999;
      if (ow.activeOverlay) {
        ow.activeOverlay = null;
        ow.setHudVisible?.(true);
      }
      const spawn =
        cfg.view === 'dojo'
          ? { x: 640, y: 520 }
          : cfg.view === 'gym'
            ? { x: 640, y: 520 }
            : { x: 1120, y: 680 };
      ow.transitionToView({
        mapId: cfg.view === 'exterior' ? cfg.id : 'HomeRowMeadows',
        biomeId: cfg.biomeId,
        view: cfg.view,
        spawn,
        dir: 'down',
      });
    }, m);

    // Wait cleanly for fade transition + lazy map texture load to complete (zero black frames!)
    await page.waitForFunction(
      (cfg) => {
        const ow = window.__glyphkinOverworld;
        if (!ow || ow.transitioning) return false;
        if (cfg.view === 'exterior' && ow.currentMapId !== cfg.id) return false;
        if (cfg.view !== 'exterior' && ow.viewMode !== cfg.view) return false;
        const mapTexKey = ow.mapImage?.texture?.key;
        return Boolean(ow.mapImage?.visible && mapTexKey && mapTexKey !== '__MISSING');
      },
      m,
      { timeout: 12000 }
    );
    await page.waitForTimeout(550);
    // Keep grace active & dismiss any auto-triggered story toast/dialogue cleanly
    await page.evaluate(() => {
      const ow = window.__glyphkinOverworld;
      if (ow) ow.spawnGraceMs = 999999;
      if (ow && ow.storyModal) {
        ow.storyModal.remove();
        ow.storyModal = null;
      }
      document.querySelectorAll('.gk-dialogue-overlay, .gk-story-overlay, .gk-modal-backdrop').forEach((el) => el.remove());
    });
    await page.waitForTimeout(180);

    const filePath = path.join(OUT_DIR, `${m.id}.png`);
    await page.screenshot({ path: filePath });
    const stats = await page.evaluate(() => window.GlyphkinAPI?.world?.getLivingTileStats?.() ?? null);
    results.push({ ...m, filePath, stats });
    console.log(`Captured ${m.id} (${m.group}) -> water:${stats?.activeWaterTiles ?? 0} grass:${stats?.activeGrassTiles ?? 0}`);
  }

  const sheets = [];
  for (const group of ['cities', 'outposts', 'routes_1_3', 'routes_4_6', 'interiors']) {
    const groupItems = results.filter((r) => r.group === group);
    const sPath = await stitchSheet(groupItems, `sheet_${group}.png`, 2);
    sheets.push(sPath);
    console.log(`Stitched ${sPath}`);
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'audit-manifest.json'),
    JSON.stringify({ tag: TAG, captured: results.length, consoleErrors, sheets }, null, 2)
  );
  console.log(`Done! Captured ${results.length} maps. Console errors: ${consoleErrors.length}`);
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
