/**
 * Glyphkin v3.0 — Official Launch Trailer Storyboard & Shared Pipeline Config
 *
 * Single source of truth for timeline structure, segment ordering, framing,
 * paths, and music act cue points (~70–75s Steam-grade 1920x1080 @ 60fps).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..', '..');
export const DIST_WEB = path.join(ROOT, 'dist', 'web');
export const PUBLIC_ASSETS = path.join(ROOT, 'public', 'assets');
export const AUDIO_ROOT = path.join(PUBLIC_ASSETS, 'audio');
export const TRAILER_DIR = path.join(ROOT, 'docs', 'trailer');
export const BUILD_DIR = path.join(TRAILER_DIR, '.build');
export const CLIPS_DIR = path.join(BUILD_DIR, 'clips');
export const CARDS_DIR = path.join(BUILD_DIR, 'cards');

export const OUT_MP4 = path.join(TRAILER_DIR, 'glyphkin-official-trailer.mp4');
export const OUT_POSTER = path.join(TRAILER_DIR, 'glyphkin-trailer-poster.png');
export const OUT_CONTACT_SHEET = path.join(BUILD_DIR, 'trailer-contact-sheet.png');
export const OUT_TELEMETRY = path.join(TRAILER_DIR, 'trailer-telemetry.json');
export const CLIPS_MANIFEST = path.join(BUILD_DIR, 'clips-manifest.json');
export const CARDS_MANIFEST = path.join(BUILD_DIR, 'cards-manifest.json');

export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const VIDEO_FPS = 60;

export function resolveChromePath() {
  const candidates = [
    process.env.GLYPHKIN_CHROME_PATH,
    'C:/Users/Z/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe',
    'C:/Users/Z/AppData/Local/ms-playwright/chromium-1148/chrome-win/chrome.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const pwRoot = path.join(localAppData, 'ms-playwright');
    if (fs.existsSync(pwRoot)) {
      const dirs = fs.readdirSync(pwRoot).filter((d) => d.startsWith('chromium-')).sort().reverse();
      for (const dir of dirs) {
        for (const sub of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe']) {
          const full = path.join(pwRoot, dir, sub);
          if (fs.existsSync(full)) return full;
        }
      }
    }
  }
  throw new Error('Chromium executable not found. Set GLYPHKIN_CHROME_PATH or install Playwright Chromium.');
}

/**
 * Ordered Master Trailer Timeline.
 *
 * Each entry references either a rendered motion-graphics card (`kind: 'card'`)
 * or a live captured gameplay clip (`kind: 'clip'`).
 * `transitionIn` defines the FFmpeg xfade transition entering this segment
 * (`null` = hard beat-cut, or `{ type, duration }` in seconds).
 * `act` drives the 4-stage musical progression.
 */
export const TIMELINE = [
  // ── ACT I: COLD OPEN HOOK & LIVING WORLD ──────────────────────────────────
  {
    id: 'clip_01_cold_open',
    kind: 'clip',
    act: 'act1_hook',
    label: 'Cold Open: Kinetic Typing Combat',
    transitionIn: null,
  },
  {
    id: 'card_hook',
    kind: 'card',
    act: 'act1_hook',
    label: 'Title Card: Your Keyboard Is Your Weapon',
    transitionIn: { type: 'fadewhite', duration: 0.14 },
  },
  {
    id: 'clip_02_starters',
    kind: 'clip',
    act: 'act1_world',
    label: '5 Home-Row Starters',
    transitionIn: { type: 'fade', duration: 0.22 },
  },
  {
    id: 'clip_03_overworld',
    kind: 'clip',
    act: 'act1_world',
    label: 'Living Overworld: Meadowvale Town & Route 1',
    transitionIn: { type: 'fade', duration: 0.2 },
  },
  {
    id: 'card_world',
    kind: 'card',
    act: 'act1_world',
    label: 'Title Card: 10 Regions · 40 Playable Maps',
    transitionIn: { type: 'wipeleft', duration: 0.16 },
  },
  {
    id: 'clip_04a_canopy',
    kind: 'clip',
    act: 'act1_world',
    label: 'Biome Flash: Canopy Reach',
    transitionIn: null,
  },
  {
    id: 'clip_04b_caverns',
    kind: 'clip',
    act: 'act1_world',
    label: 'Biome Flash: Sunken Caverns',
    transitionIn: null,
  },
  {
    id: 'clip_04c_coral_reef',
    kind: 'clip',
    act: 'act1_world',
    label: 'Biome Flash: Coral-Script Reef',
    transitionIn: null,
  },
  {
    id: 'clip_04d_prismatic_spire',
    kind: 'clip',
    act: 'act1_world',
    label: 'Biome Flash: The Prismatic Spire',
    transitionIn: null,
  },
  {
    id: 'card_archipelago',
    kind: 'card',
    act: 'act1_world',
    label: 'Atlas Pan: The Unbound Archipelago',
    transitionIn: { type: 'fade', duration: 0.22 },
  },

  // ── ACT II: COMBAT, PARRY, SOUL-BIND, EVOLVE & ROGUELITE ──────────────────
  {
    id: 'card_combat',
    kind: 'card',
    act: 'act2_combat',
    label: 'Title Card: Type to Strike · Parry on Beat',
    transitionIn: { type: 'fadewhite', duration: 0.14 },
  },
  {
    id: 'clip_05_battle_parry',
    kind: 'clip',
    act: 'act2_combat',
    label: 'Live Typing Combat & Timed Parry Deflect',
    transitionIn: null,
  },
  {
    id: 'card_catch',
    kind: 'card',
    act: 'act2_combat',
    label: 'Title Card: Bind & Evolve 560 Glyphkin',
    transitionIn: { type: 'wipeleft', duration: 0.14 },
  },
  {
    id: 'clip_06_soul_binding',
    kind: 'clip',
    act: 'act2_combat',
    label: 'Soul-Binding 3-Word Chant & Pristine Bond',
    transitionIn: null,
  },
  {
    id: 'clip_07a_evolution',
    kind: 'clip',
    act: 'act2_combat',
    label: 'Live Evolution Cutscene: Ashkit -> Candling',
    transitionIn: { type: 'fadewhite', duration: 0.16 },
  },
  {
    id: 'clip_07b_lexidex',
    kind: 'clip',
    act: 'act2_combat',
    label: '560-Entry Illustrated Lexidex',
    transitionIn: { type: 'fade', duration: 0.18 },
  },
  {
    id: 'card_modes',
    kind: 'card',
    act: 'act2_combat',
    label: 'Title Card: Story RPG + Roguelite Expeditions',
    transitionIn: { type: 'wipeleft', duration: 0.16 },
  },
  {
    id: 'clip_08a_trail_map',
    kind: 'clip',
    act: 'act2_combat',
    label: 'Branching Roguelite Expedition Trail Map',
    transitionIn: null,
  },
  {
    id: 'clip_08b_3v3_synergy',
    kind: 'clip',
    act: 'act2_combat',
    label: '3v3 Tactical Aether, Poise & Synergy Combat',
    transitionIn: null,
  },

  // ── ACT III: SCRIBE MASTERS, GRAND VERSE CLASH & GRAND FINALE ─────────────
  {
    id: 'card_bosses',
    kind: 'card',
    act: 'act3_boss',
    label: 'Title Card: Clash Against 10 Scribe Masters',
    transitionIn: { type: 'fadewhite', duration: 0.14 },
  },
  {
    id: 'clip_09_gym_vs_slam',
    kind: 'clip',
    act: 'act3_boss',
    label: 'Scribe Gym Challenge & Diagonal VS Slam',
    transitionIn: null,
  },
  {
    id: 'clip_10_grand_verse',
    kind: 'clip',
    act: 'act3_boss',
    label: 'Grand Verse Multi-Word Beam Clash Climax',
    transitionIn: { type: 'fadewhite', duration: 0.16 },
  },
  {
    id: 'clip_11a_sizzle_reef',
    kind: 'clip',
    act: 'act3_boss',
    label: 'Endgame Sizzle: Coral-Script Reef Battle',
    transitionIn: null,
  },
  {
    id: 'clip_11b_sizzle_dunes',
    kind: 'clip',
    act: 'act3_boss',
    label: 'Endgame Sizzle: Amberglass Dunes Battle',
    transitionIn: null,
  },
  {
    id: 'clip_11c_sizzle_spire',
    kind: 'clip',
    act: 'act3_boss',
    label: 'Endgame Sizzle: Prismatic Spire Climax',
    transitionIn: null,
  },

  // ── FINALE: HERO LOGO REVEAL & STEAM END-SLATE ────────────────────────────
  {
    id: 'card_finale',
    kind: 'card',
    act: 'act4_finale',
    label: 'Hero Logo Reveal & End-Slate',
    transitionIn: { type: 'fadewhite', duration: 0.24 },
  },
];
