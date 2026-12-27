#!/usr/bin/env node
/**
 * Glyphkin v3.0 — 1080p60 Deterministic Motion-Graphics Card Renderer
 *
 * Renders pixel-crisp, full-bleed 1920x1080 @ 60.000fps animated title cards,
 * Unbound Archipelago atlas pan, and Hero Logo End-Slate via headless Chromium
 * frame-stepping (`window.renderFrame(t)`) piped losslessly into FFmpeg.
 *
 * Also writes `docs/trailer/.build/cards-manifest.json` with millisecond-exact
 * typing keystroke `key_thock` and impact cues, plus `glyphkin-trailer-poster.png`.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import {
  BUILD_DIR,
  CARDS_DIR,
  CARDS_MANIFEST,
  OUT_POSTER,
  PUBLIC_ASSETS,
  TRAILER_DIR,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  resolveChromePath,
} from './storyboard.mjs';

fs.mkdirSync(TRAILER_DIR, { recursive: true });
fs.mkdirSync(BUILD_DIR, { recursive: true });
fs.mkdirSync(CARDS_DIR, { recursive: true });

const MIME = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.html': 'text/html; charset=utf-8',
};

function startAssetServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      if (cleanUrl === '/canvas.html') {
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(buildCardHostHtml());
        return;
      }
      if (cleanUrl.startsWith('/assets/')) {
        const rel = decodeURIComponent(cleanUrl.slice('/assets/'.length));
        const abs = path.resolve(PUBLIC_ASSETS, rel);
        if (!abs.startsWith(PUBLIC_ASSETS) || !fs.existsSync(abs)) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(abs).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(abs).pipe(res);
        return;
      }
      res.writeHead(404);
      res.end('Not found');
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

/**
 * Generates typing-synced card specs + exact millisecond sound cues.
 */
function buildCardSpecs() {
  const typingCues = (text, startSec, charIntervalSec, finishCue = 'sfx/flow_ready.ogg', finishVol = 0.55) => {
    const cues = [];
    let toggle = false;
    let idx = 0;
    for (const ch of text) {
      if (ch !== ' ' && ch !== '·') {
        cues.push({
          ms: Math.round((startSec + idx * charIntervalSec) * 1000),
          relPath: toggle ? 'sfx/key_thock_alt.ogg' : 'sfx/key_thock.ogg',
          vol: 0.42,
        });
        toggle = !toggle;
      }
      idx += 1;
    }
    if (finishCue) {
      cues.push({
        ms: Math.round((startSec + text.length * charIntervalSec + 0.04) * 1000),
        relPath: finishCue,
        vol: finishVol,
      });
    }
    return cues;
  };

  return [
    {
      id: 'card_hook',
      mode: 'kinetic',
      durationSec: 2.1,
      eyebrow: 'A TOUCH-TYPING MONSTER-CATCHER RPG',
      headline: 'YOUR KEYBOARD IS YOUR WEAPON.',
      subline: 'CAST ELEMENTAL MOVES WITH EVERY KEYSTROKE',
      accent: '#2ee877',
      accentAlt: '#f7b538',
      keycaps: ['A', 'S', 'D', 'F', 'J', 'K', 'L'],
      typeStart: 0.14,
      charRate: 0.036,
      cues: typingCues('YOUR KEYBOARD IS YOUR WEAPON.', 0.14, 0.036, 'sfx/flow_ready.ogg', 0.62),
    },
    {
      id: 'card_world',
      mode: 'kinetic',
      durationSec: 1.75,
      eyebrow: 'EXPLORE A LIVING PIXEL WORLD',
      headline: '10 REGIONS · 40 PLAYABLE MAPS',
      subline: '6 MAINLAND REALMS  +  4 UNBOUND ARCHIPELAGO ISLANDS',
      accent: '#65c957',
      accentAlt: '#4cc3ff',
      keycaps: ['W', 'A', 'S', 'D'],
      typeStart: 0.12,
      charRate: 0.032,
      cues: typingCues('10 REGIONS · 40 PLAYABLE MAPS', 0.12, 0.032, 'sfx/ui_chart_whoosh.ogg', 0.58),
    },
    {
      id: 'card_archipelago',
      mode: 'atlas',
      durationSec: 2.8,
      eyebrow: 'GLYPHKIN v3.0 EXPANSION INCLUDED',
      headline: 'THE UNBOUND ARCHIPELAGO',
      subline: 'CORAL-SCRIPT REEF · AMBERGLASS DUNES · VERDANT SCRIPTORIUM · PRISMATIC SPIRE',
      imageUrl: '/assets/world/world_archipelago_map.webp',
      cues: [
        { ms: 120, relPath: 'sfx/ui_chart_whoosh.ogg', vol: 0.65 },
        { ms: 900, relPath: 'sfx/combo_chime.ogg', vol: 0.5 },
      ],
    },
    {
      id: 'card_combat',
      mode: 'kinetic',
      durationSec: 1.7,
      eyebrow: 'REAL-TIME KEYSTROKE COMBAT',
      headline: 'TYPE TO STRIKE · PARRY ON BEAT',
      subline: 'DEFLECT INCOMING ATTACKS & UNLEASH FLOW FINISHERS',
      accent: '#ff8a3d',
      accentAlt: '#e54b4b',
      keycaps: ['P', 'A', 'R', 'R', 'Y'],
      typeStart: 0.1,
      charRate: 0.03,
      cues: typingCues('TYPE TO STRIKE · PARRY ON BEAT', 0.1, 0.03, 'sfx/parry_clink.ogg', 0.72),
    },
    {
      id: 'card_catch',
      mode: 'kinetic',
      durationSec: 1.7,
      eyebrow: 'SOUL-BINDING CHANTS & SPLIT EVOLUTIONS',
      headline: 'BIND & EVOLVE 560 GLYPHKIN',
      subline: 'ZERO TYPOS AWAKENS ★ PRISTINE BOND COMPANIONS',
      accent: '#2ee877',
      accentAlt: '#7ef7ff',
      keycaps: ['C', 'A', 'T', 'C', 'H'],
      typeStart: 0.1,
      charRate: 0.032,
      cues: typingCues('BIND & EVOLVE 560 GLYPHKIN', 0.1, 0.032, 'sfx/binding_pulse.ogg', 0.68),
    },
    {
      id: 'card_modes',
      mode: 'kinetic',
      durationSec: 1.8,
      eyebrow: 'TWO COMPLETE WAYS TO PLAY',
      headline: 'STORY RPG + ROGUELITE TRAILS',
      subline: '3V3 AETHER SYNERGIES · POISE STAGGER · KEYCAP RELICS',
      accent: '#b388ff',
      accentAlt: '#f7b538',
      keycaps: ['T', 'A', 'B'],
      typeStart: 0.1,
      charRate: 0.032,
      cues: typingCues('STORY RPG + ROGUELITE TRAILS', 0.1, 0.032, 'sfx/synergy_ready.ogg', 0.65),
    },
    {
      id: 'card_bosses',
      mode: 'kinetic',
      durationSec: 1.75,
      eyebrow: 'HIGH-STAKES MULTI-WORD CLASHES',
      headline: '10 SCRIBE MASTERS · GRAND VERSES',
      subline: 'SHATTER BOSS STANCES IN REAL-TIME BEAM STRUGGLES',
      accent: '#ffd43b',
      accentAlt: '#ff6b2b',
      keycaps: ['S', 'P', 'A', 'C', 'E'],
      typeStart: 0.1,
      charRate: 0.03,
      cues: typingCues('10 SCRIBE MASTERS · GRAND VERSES', 0.1, 0.03, 'sfx/vs_shutter_slam.ogg', 0.78),
    },
    {
      id: 'card_finale',
      mode: 'finale',
      durationSec: 9.8,
      posterTimeSec: 5.8,
      cues: [
        { ms: 420, relPath: 'sfx/vs_shutter_slam.ogg', vol: 0.72 },
        { ms: 900, relPath: 'sfx/flow_ready.ogg', vol: 0.65 },
        { ms: 1650, relPath: 'cries/gk_001.ogg', vol: 0.7 },
        { ms: 2450, relPath: 'sfx/seal_stamp_clink.ogg', vol: 0.62 },
        { ms: 3800, relPath: 'sfx/combo_milestone.ogg', vol: 0.52 },
      ],
    },
  ];
}

function buildCardHostHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px;
    height: 1080px;
    overflow: hidden;
    background: #0d131c;
    font-family: 'Trebuchet MS', 'Segoe UI', system-ui, sans-serif;
    color: #f5efe0;
    -webkit-font-smoothing: antialiased;
  }
  #stage {
    position: relative;
    width: 1920px;
    height: 1080px;
    overflow: hidden;
    background: #0d131c;
  }
  canvas#bg-fx {
    position: absolute;
    inset: 0;
    width: 1920px;
    height: 1080px;
    z-index: 1;
  }
  #content {
    position: relative;
    z-index: 5;
    width: 1920px;
    height: 1080px;
  }
  .pixel {
    image-rendering: pixelated;
    image-rendering: crisp-edges;
  }
  .brass-frame {
    position: absolute;
    inset: 28px;
    border: 3px solid rgba(226, 184, 120, 0.55);
    border-radius: 14px;
    box-shadow: inset 0 0 0 2px rgba(10, 14, 20, 0.85), 0 0 40px rgba(0,0,0,0.45);
    pointer-events: none;
    z-index: 10;
  }
  .rivet {
    position: absolute;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #fff2c6, #c49246 65%, #5c3d15);
    box-shadow: 0 2px 4px rgba(0,0,0,0.6);
  }
  .rivet.tl { top: 14px; left: 14px; }
  .rivet.tr { top: 14px; right: 14px; }
  .rivet.bl { bottom: 14px; left: 14px; }
  .rivet.br { bottom: 14px; right: 14px; }

  /* ── Kinetic Typing Card ── */
  .kinetic-wrap {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 28px;
    padding: 0 120px;
    text-align: center;
  }
  .eyebrow-pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 10px 26px;
    border-radius: 999px;
    background: linear-gradient(180deg, #273549 0%, #17202e 100%);
    border: 2px solid #c99b56;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: 0.2em;
    color: #f0cf8c;
    box-shadow: 0 8px 24px rgba(0,0,0,0.5);
  }
  .headline-box {
    padding: 28px 52px;
    border-radius: 16px;
    background: linear-gradient(180deg, rgba(28, 39, 55, 0.94) 0%, rgba(16, 23, 34, 0.96) 100%);
    border: 4px solid #d4a65e;
    box-shadow:
      inset 0 0 0 3px #0e141d,
      0 18px 50px rgba(0,0,0,0.68),
      0 0 42px var(--glow, rgba(46,232,119,0.22));
  }
  .headline-text {
    font-family: 'Cascadia Mono', 'Consolas', monospace;
    font-size: 74px;
    font-weight: 900;
    letter-spacing: 0.04em;
    line-height: 1.15;
    white-space: nowrap;
  }
  .ch-typed {
    color: #f8f3e6;
    text-shadow: 0 4px 0 #0a0f16;
  }
  .ch-head {
    color: var(--accent, #2ee877);
    text-shadow: 0 0 24px var(--accent, #2ee877), 0 4px 0 #0a0f16;
  }
  .ch-pending {
    color: rgba(158, 176, 196, 0.2);
  }
  .subline {
    font-size: 26px;
    font-weight: 700;
    letter-spacing: 0.16em;
    color: #c7d6e6;
    text-shadow: 0 3px 8px rgba(0,0,0,0.8);
  }
  .keycap-row {
    display: flex;
    gap: 14px;
    margin-top: 6px;
  }
  .keycap {
    min-width: 58px;
    height: 58px;
    padding: 0 18px;
    border-radius: 10px;
    background: linear-gradient(180deg, #32445d 0%, #1d293a 100%);
    border: 2.5px solid #b88a4a;
    box-shadow: 0 6px 0 #0c1118, inset 0 2px 0 rgba(255,255,255,0.16);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Cascadia Mono', 'Consolas', monospace;
    font-size: 26px;
    font-weight: 900;
    color: #ffe8a8;
  }
  .keycap.lit {
    background: linear-gradient(180deg, #2ee877 0%, #199e4e 100%);
    border-color: #c8ffe0;
    color: #09150f;
    transform: translateY(3px);
    box-shadow: 0 2px 0 #0a351c, 0 0 22px rgba(46, 232, 119, 0.7);
  }

  /* ── Atlas Pan Card ── */
  .atlas-img {
    position: absolute;
    inset: 0;
    width: 1920px;
    height: 1080px;
    object-fit: cover;
    transform-origin: center center;
  }
  .atlas-vignette {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse at center, rgba(10,16,26,0.04) 42%, rgba(8,13,22,0.72) 100%),
      linear-gradient(180deg, rgba(10,16,26,0.58) 0%, rgba(10,16,26,0) 24%, rgba(10,16,26,0) 68%, rgba(10,16,26,0.88) 100%);
  }
  .atlas-banner {
    position: absolute;
    left: 50%;
    bottom: 66px;
    transform: translateX(-50%);
    text-align: center;
    width: 1620px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
  }
  .atlas-title {
    font-size: 68px;
    font-weight: 900;
    letter-spacing: 0.14em;
    color: #ffe8a3;
    text-shadow: 0 5px 0 #0c121b, 0 10px 28px rgba(0,0,0,0.85);
  }
  .atlas-sub {
    padding: 10px 28px;
    border-radius: 10px;
    background: rgba(16, 24, 36, 0.88);
    border: 2px solid #c99b56;
    font-family: 'Cascadia Mono', 'Consolas', monospace;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: #9bf5c0;
  }

  /* ── Hero Finale & Steam End-Slate ── */
  .finale-bg {
    position: absolute;
    inset: 0;
    width: 1920px;
    height: 1080px;
    object-fit: cover;
    transform-origin: center 45%;
  }
  .finale-scrim {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse at 58% 42%, rgba(12, 19, 30, 0.25) 0%, rgba(10, 15, 24, 0.78) 72%, rgba(8, 12, 19, 0.92) 100%),
      linear-gradient(180deg, rgba(10,15,24,0.45) 0%, rgba(10,15,24,0.18) 38%, rgba(10,15,24,0.88) 100%);
  }
  .finale-layout {
    position: relative;
    width: 1920px;
    height: 1080px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 78px;
    padding: 72px 110px 96px;
  }
  .cover-frame {
    width: 420px;
    height: 630px;
    border-radius: 18px;
    padding: 10px;
    background: linear-gradient(180deg, #f1cf88 0%, #a87632 52%, #68461a 100%);
    box-shadow: 0 28px 65px rgba(0,0,0,0.78), 0 0 42px rgba(247, 181, 56, 0.28);
    flex-shrink: 0;
    position: relative;
  }
  .cover-frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 12px;
    border: 3px solid #121822;
    display: block;
  }
  .finale-right {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 22px;
    max-width: 1120px;
  }
  .logo-kicker {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 22px;
    border-radius: 999px;
    background: rgba(20, 30, 44, 0.92);
    border: 2px solid #2ee877;
    color: #7ef7b3;
    font-family: 'Cascadia Mono', 'Consolas', monospace;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.18em;
  }
  .logo-title {
    font-size: 142px;
    font-weight: 900;
    line-height: 0.94;
    letter-spacing: 0.1em;
    background: linear-gradient(180deg, #fff8d9 0%, #f7c95c 48%, #d18c2e 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 8px 0 #101722) drop-shadow(0 18px 34px rgba(0,0,0,0.82));
  }
  .logo-subtitle {
    font-size: 38px;
    font-weight: 900;
    letter-spacing: 0.24em;
    color: #9bf5ff;
    text-shadow: 0 4px 0 #0d141f, 0 0 22px rgba(76, 195, 255, 0.45);
    margin-top: -6px;
  }
  .starters-parade {
    display: flex;
    align-items: flex-end;
    gap: 24px;
    padding: 12px 24px;
    border-radius: 14px;
    background: rgba(18, 27, 39, 0.84);
    border: 2px solid rgba(226, 184, 120, 0.55);
  }
  .starter-slot {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .starter-slot img {
    width: 84px;
    height: 84px;
    object-fit: contain;
    filter: drop-shadow(0 6px 8px rgba(0,0,0,0.7));
  }
  .starter-tag {
    font-family: 'Cascadia Mono', 'Consolas', monospace;
    font-size: 13px;
    font-weight: 900;
    letter-spacing: 0.08em;
    color: #f3d794;
  }
  .badges-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 2px;
  }
  .feat-badge {
    padding: 10px 20px;
    border-radius: 9px;
    background: linear-gradient(180deg, #27364a 0%, #182230 100%);
    border: 2px solid #c99b56;
    font-family: 'Cascadia Mono', 'Consolas', monospace;
    font-size: 19px;
    font-weight: 800;
    letter-spacing: 0.06em;
    color: #f8f2e4;
    box-shadow: 0 5px 0 #0c121b;
  }
  .feat-badge strong {
    color: #2ee877;
  }
  .cta-bar {
    display: flex;
    align-items: center;
    gap: 22px;
    margin-top: 6px;
  }
  .cta-pill {
    padding: 15px 34px;
    border-radius: 12px;
    background: linear-gradient(180deg, #34f082 0%, #1aa855 100%);
    border: 3px solid #d7ffe7;
    color: #08170e;
    font-size: 26px;
    font-weight: 900;
    letter-spacing: 0.14em;
    box-shadow: 0 7px 0 #0b4724, 0 0 32px rgba(46, 232, 119, 0.48);
  }
  .layouts-note {
    font-family: 'Cascadia Mono', 'Consolas', monospace;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: #c8d8e8;
    line-height: 1.45;
  }
</style>
</head>
<body>
<div id="stage">
  <canvas id="bg-fx" width="1920" height="1080"></canvas>
  <div id="content"></div>
  <div class="brass-frame">
    <div class="rivet tl"></div>
    <div class="rivet tr"></div>
    <div class="rivet bl"></div>
    <div class="rivet br"></div>
  </div>
</div>
<script>
const canvas = document.getElementById('bg-fx');
const ctx = canvas.getContext('2d');
const content = document.getElementById('content');

const RUNES = ['A','S','D','F','J','K','L','Q','W','E','R','Z','X','C'];
const PARTICLES = Array.from({ length: 46 }, (_, i) => {
  const s = (i * 9301 + 49297) % 233280;
  const r1 = s / 233280;
  const r2 = ((i * 4231 + 12347) % 233280) / 233280;
  const r3 = ((i * 7127 + 91123) % 233280) / 233280;
  return {
    x: r1 * 1920,
    y: r2 * 1080,
    speed: 24 + r3 * 64,
    size: 16 + Math.floor(r3 * 22),
    rune: RUNES[i % RUNES.length],
    phase: r1 * Math.PI * 2,
  };
});

function easeOutCubic(x) {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}
function easeOutBack(x) {
  const c = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

let activeSpec = null;

window.setupCard = async function(spec) {
  activeSpec = spec;
  if (spec.mode === 'kinetic') {
    content.innerHTML = \`
      <div class="kinetic-wrap" id="k-wrap" style="--accent:\${spec.accent};--glow:\${spec.accent}44;">
        <div class="eyebrow-pill" id="k-eye">✦ \${spec.eyebrow} ✦</div>
        <div class="headline-box" id="k-box">
          <div class="headline-text" id="k-head"></div>
        </div>
        <div class="subline" id="k-sub">\${spec.subline}</div>
        <div class="keycap-row" id="k-keys">
          \${spec.keycaps.map((k, i) => \`<div class="keycap" data-ki="\${i}">\${k}</div>\`).join('')}
        </div>
      </div>\`;
  } else if (spec.mode === 'atlas') {
    content.innerHTML = \`
      <img class="atlas-img" id="a-img" src="\${spec.imageUrl}" />
      <div class="atlas-vignette"></div>
      <div class="atlas-banner" id="a-banner">
        <div class="eyebrow-pill">✦ \${spec.eyebrow} ✦</div>
        <div class="atlas-title">\${spec.headline}</div>
        <div class="atlas-sub">\${spec.subline}</div>
      </div>\`;
  } else if (spec.mode === 'finale') {
    const starters = [
      { id: 'gk_001', name: 'ASHKIT [A]' },
      { id: 'gk_004', name: 'FLASKIT [S]' },
      { id: 'gk_007', name: 'PEBBLIN [D]' },
      { id: 'gk_121', name: 'FUSEKIT [F]' },
      { id: 'gk_124', name: 'JINXLING [J]' },
    ];
    content.innerHTML = \`
      <img class="finale-bg" id="f-bg" src="/assets/backgrounds/title_panorama.webp" />
      <div class="finale-scrim"></div>
      <div class="finale-layout">
        <div class="cover-frame" id="f-cover">
          <img class="pixel" src="/assets/cover_2x3.webp" />
        </div>
        <div class="finale-right">
          <div class="logo-kicker" id="f-kicker">✦ TOUCH-TYPING MONSTER-CATCHER RPG ✦</div>
          <div class="logo-title" id="f-title">GLYPHKIN</div>
          <div class="logo-subtitle" id="f-sub">THE UNBOUND ARCHIPELAGO</div>
          <div class="starters-parade" id="f-starters">
            \${starters.map((s, i) => \`
              <div class="starter-slot" data-si="\${i}">
                <img class="pixel" src="/assets/icons/\${s.id}.webp" />
                <span class="starter-tag">\${s.name}</span>
              </div>\`).join('')}
          </div>
          <div class="badges-grid" id="f-badges">
            <div class="feat-badge"><strong>560</strong> GLYPHKIN</div>
            <div class="feat-badge"><strong>10</strong> REGIONS · <strong>40</strong> MAPS</div>
            <div class="feat-badge"><strong>STORY RPG</strong> + <strong>ROGUELITE</strong></div>
            <div class="feat-badge"><strong>GRAND VERSE</strong> CLASHES</div>
          </div>
          <div class="cta-bar" id="f-cta">
            <div class="cta-pill">PLAY NOW · 100% STANDALONE</div>
            <div class="layouts-note">QWERTY · AZERTY · QWERTZ · COLEMAK · DVORAK<br/>10 OFFLINE SAVE SLOTS · ZERO ADS</div>
          </div>
        </div>
      </div>\`;
  }

  // Wait for every img to decode cleanly before frame 0
  const imgs = Array.from(content.querySelectorAll('img'));
  await Promise.all(imgs.map((img) => img.decode().catch(() => {})));
};

window.renderFrame = function(t) {
  const spec = activeSpec;
  ctx.clearRect(0, 0, 1920, 1080);

  if (spec.mode === 'kinetic') {
    // Rich dark-slate radial backdrop + subtle perspective keycap grid + floating runes
    const grad = ctx.createRadialGradient(960, 520, 80, 960, 540, 1100);
    grad.addColorStop(0, '#203047');
    grad.addColorStop(0.55, '#131c29');
    grad.addColorStop(1, '#090e15');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1920, 1080);

    // Subtle brass keycap grid drifting slowly
    ctx.strokeStyle = 'rgba(226, 184, 120, 0.08)';
    ctx.lineWidth = 1.5;
    const cell = 96;
    const ox = (t * 28) % cell;
    const oy = (t * 14) % cell;
    for (let x = -cell; x < 1920 + cell; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x + ox, 0);
      ctx.lineTo(x + ox, 1080);
      ctx.stroke();
    }
    for (let y = -cell; y < 1080 + cell; y += cell) {
      ctx.beginPath();
      ctx.moveTo(0, y + oy);
      ctx.lineTo(1920, y + oy);
      ctx.stroke();
    }

    // Floating rune keycaps
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of PARTICLES) {
      const py = (p.y - t * p.speed + 1200) % 1200 - 60;
      const px = p.x + Math.sin(t * 2 + p.phase) * 14;
      const alpha = 0.07 + 0.06 * Math.sin(t * 3.5 + p.phase);
      ctx.fillStyle = \`rgba(247, 181, 56, \${alpha.toFixed(3)})\`;
      ctx.font = \`900 \${p.size}px Consolas, monospace\`;
      ctx.fillText(p.rune, px, py);
    }

    // Accent flare pulse on typing completion
    const finishT = spec.typeStart + spec.headline.length * spec.charRate;
    if (t >= finishT) {
      const dt = t - finishT;
      const pulseAlpha = Math.max(0, 0.34 * Math.exp(-dt * 4.5));
      const flare = ctx.createRadialGradient(960, 540, 20, 960, 540, 820);
      flare.addColorStop(0, spec.accent);
      flare.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = pulseAlpha;
      ctx.fillStyle = flare;
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.restore();
    }

    // Animate DOM elements deterministically
    const wrap = document.getElementById('k-wrap');
    const eye = document.getElementById('k-eye');
    const box = document.getElementById('k-box');
    const head = document.getElementById('k-head');
    const sub = document.getElementById('k-sub');
    const keys = Array.from(document.querySelectorAll('#k-keys .keycap'));

    const enterP = easeOutCubic(t / 0.22);
    const punch = t >= finishT ? 1 + 0.032 * Math.exp(-(t - finishT) * 11) : 1;
    wrap.style.transform = \`scale(\${(0.95 + 0.05 * enterP) * punch})\`;
    eye.style.opacity = String(easeOutCubic(t / 0.2));
    eye.style.transform = \`translateY(\${(1 - enterP) * -18}px)\`;

    const typedCount = Math.max(
      0,
      Math.min(spec.headline.length, Math.floor((t - spec.typeStart) / spec.charRate) + 1)
    );
    const donePart = spec.headline.slice(0, Math.max(0, typedCount - 1));
    const headPart = typedCount > 0 && typedCount <= spec.headline.length ? spec.headline[typedCount - 1] : '';
    const remPart = spec.headline.slice(typedCount);
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    head.innerHTML =
      \`<span class="ch-typed">\${esc(donePart)}</span>\` +
      (headPart ? \`<span class="ch-head">\${esc(headPart)}</span>\` : '') +
      \`<span class="ch-pending">\${esc(remPart)}</span>\`;

    const subP = easeOutCubic((t - 0.35) / 0.3);
    sub.style.opacity = String(subP);
    sub.style.transform = \`translateY(\${(1 - subP) * 16}px)\`;
    box.style.borderColor = t >= finishT ? spec.accent : '#d4a65e';

    const litIdx = Math.floor(t * 7.5) % Math.max(1, keys.length);
    keys.forEach((el, i) => {
      el.classList.toggle('lit', i === litIdx || t >= finishT);
    });
  } else if (spec.mode === 'atlas') {
    const img = document.getElementById('a-img');
    const banner = document.getElementById('a-banner');
    const p = t / spec.durationSec;
    const scale = 1.03 + p * 0.11;
    const tx = (p - 0.5) * -55;
    const ty = (p - 0.5) * -22;
    img.style.transform = \`translate(\${tx.toFixed(1)}px, \${ty.toFixed(1)}px) scale(\${scale.toFixed(4)})\`;

    const bp = easeOutCubic((t - 0.18) / 0.42);
    banner.style.opacity = String(bp);
    banner.style.transform = \`translateX(-50%) translateY(\${((1 - bp) * 28).toFixed(1)}px)\`;
  } else if (spec.mode === 'finale') {
    const bg = document.getElementById('f-bg');
    const cover = document.getElementById('f-cover');
    const kicker = document.getElementById('f-kicker');
    const title = document.getElementById('f-title');
    const sub = document.getElementById('f-sub');
    const starters = document.getElementById('f-starters');
    const badges = document.getElementById('f-badges');
    const cta = document.getElementById('f-cta');

    // Slow heroic Ken Burns pull-in on sunlit panorama
    const p = t / spec.durationSec;
    const bgScale = 1.09 - p * 0.07;
    const bgY = -12 + p * 18;
    bg.style.transform = \`translateY(\${bgY.toFixed(1)}px) scale(\${bgScale.toFixed(4)})\`;

    // Staggered dramatic reveal choreography
    const coverP = easeOutBack((t - 0.35) / 0.55);
    cover.style.opacity = String(Math.min(1, Math.max(0, (t - 0.3) / 0.3)));
    cover.style.transform = \`translateX(\${((1 - coverP) * -90).toFixed(1)}px) scale(\${(0.92 + 0.08 * coverP).toFixed(4)})\`;

    const titleP = easeOutBack((t - 0.25) / 0.48);
    title.style.opacity = String(Math.min(1, Math.max(0, (t - 0.2) / 0.25)));
    title.style.transform = \`scale(\${(1.22 - 0.22 * titleP).toFixed(4)})\`;

    const kickP = easeOutCubic((t - 0.12) / 0.35);
    kicker.style.opacity = String(kickP);

    const subP = easeOutCubic((t - 0.72) / 0.45);
    sub.style.opacity = String(subP);
    sub.style.transform = \`translateY(\${((1 - subP) * 18).toFixed(1)}px)\`;

    const stP = easeOutCubic((t - 1.15) / 0.45);
    starters.style.opacity = String(stP);
    starters.style.transform = \`translateY(\${((1 - stP) * 20).toFixed(1)}px)\`;

    // Playful wave bounce across the 5 starters
    const slots = Array.from(starters.querySelectorAll('.starter-slot img'));
    slots.forEach((im, idx) => {
      const bob = Math.sin(t * 5.2 - idx * 0.85) * 6;
      im.style.transform = \`translateY(\${bob.toFixed(1)}px)\`;
    });

    const bP = easeOutCubic((t - 1.75) / 0.5);
    badges.style.opacity = String(bP);
    badges.style.transform = \`translateY(\${((1 - bP) * 18).toFixed(1)}px)\`;

    const cP = easeOutBack((t - 2.3) / 0.5);
    cta.style.opacity = String(Math.min(1, Math.max(0, (t - 2.25) / 0.35)));
    cta.style.transform = \`translateY(\${((1 - cP) * 24).toFixed(1)}px)\`;

    // Gentle fade-to-black in final 0.75s
    const frameEl = document.querySelector('.brass-frame');
    if (t > spec.durationSec - 0.75) {
      const fadeA = Math.min(1, (t - (spec.durationSec - 0.75)) / 0.75);
      content.style.opacity = String(Math.max(0, 1 - fadeA));
      if (frameEl) frameEl.style.opacity = String(Math.max(0, 1 - fadeA));
    } else {
      content.style.opacity = '1';
      if (frameEl) frameEl.style.opacity = '1';
    }
  }
};
</script>
</body>
</html>`;
}

async function encodeCardFrames(page, spec) {
  const outMp4 = path.join(CARDS_DIR, `${spec.id}.mp4`);
  const totalFrames = Math.round(spec.durationSec * VIDEO_FPS);
  const posterFrame = spec.posterTimeSec ? Math.round(spec.posterTimeSec * VIDEO_FPS) : -1;

  await page.evaluate((s) => window.setupCard(s), spec);

  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-framerate',
      String(VIDEO_FPS),
      '-i',
      'pipe:0',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-r',
      String(VIDEO_FPS),
      outMp4,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let stderr = '';
  ff.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  for (let f = 0; f < totalFrames; f += 1) {
    const t = f / VIDEO_FPS;
    await page.evaluate((timeSec) => window.renderFrame(timeSec), t);
    const pngBuf = await page.screenshot({ type: 'png' });
    if (f === posterFrame) {
      fs.writeFileSync(OUT_POSTER, pngBuf);
      console.log(`[render-cards] Saved Hero Poster -> ${OUT_POSTER}`);
    }
    if (!ff.stdin.write(pngBuf)) {
      await new Promise((res) => ff.stdin.once('drain', res));
    }
  }
  ff.stdin.end();

  await new Promise((resolve, reject) => {
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg failed for ${spec.id} (code ${code}): ${stderr}`));
    });
  });

  console.log(`[render-cards] Rendered ${spec.id}.mp4 (${spec.durationSec.toFixed(2)}s, ${totalFrames} frames @ 60fps)`);
  return {
    id: spec.id,
    path: outMp4,
    durationSec: Number((totalFrames / VIDEO_FPS).toFixed(3)),
    frames: totalFrames,
    cues: spec.cues || [],
  };
}

async function run() {
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const onlyId = onlyArg ? onlyArg.slice('--only='.length) : null;

  const { server, baseUrl } = await startAssetServer();
  const browser = await chromium.launch({
    executablePath: resolveChromePath(),
    headless: true,
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/canvas.html`, { waitUntil: 'networkidle' });

    const existing = fs.existsSync(CARDS_MANIFEST)
      ? JSON.parse(fs.readFileSync(CARDS_MANIFEST, 'utf8'))
      : {};
    const specs = buildCardSpecs();
    const manifest = { ...existing };

    for (const spec of specs) {
      if (onlyId && spec.id !== onlyId) continue;
      manifest[spec.id] = await encodeCardFrames(page, spec);
    }

    fs.writeFileSync(CARDS_MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`[render-cards] Manifest written -> ${CARDS_MANIFEST}`);
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error('[render-cards] FATAL:', err);
  process.exit(1);
});
