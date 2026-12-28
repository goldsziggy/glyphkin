import Phaser from 'phaser';
import type {
  CatchMode,
  CharacterAnimAction,
  ElementType,
  MonsterDefinition,
  PlayerSaveData,
  PlayerSettings,
  SaveSlotId,
  SaveSlotSummary,
  ScreenShakeLevel,
  TrainerGenderStyle,
} from '../types';
import { BIOME_METADATA, BIOME_ORDER } from '../data/biomes';
import { contentRegistry } from '../data/registry';
import {
  MAX_SAVE_SLOTS,
  createDefaultSettings,
  createNewSave,
  normalizeSaveSlotId,
  saveStore,
} from '../storage/saveStore';
import {
  DIFFICULTY_PRESETS,
  DIFFICULTY_PRESET_ORDER,
  applyDifficultyPreset,
  detectDifficultyPreset,
  hasCustomPersonalPreferences,
  isDifficultyPresetId,
  type DifficultyPresetId,
} from '../storage/difficultyPresets';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import {
  isDesktopRuntime,
  isFullscreenActive,
  quitDesktopApp,
  toggleFullscreen,
} from '../platform/desktopBridge';
import { openCreditsModal } from '../ui/CreditsModal';
import { openMobilePlayModal } from '../ui/MobilePlayPromptModal';
import { mobileSupport } from '../platform/mobileSupport';
import { ensureOverlayStyles, openSanctuaryForgeOverlay, openSoulDraftOverlay, type OverlayHandle } from '../ui/Overlays';
import { ensureTrainerSelectStyles, startLpcCanvasPreview } from '../ui/TrainerSelectView';
import { createExpeditionRun } from '../roguelike/runManager';
import { getDailyChallengeLoadout } from '../ui/RunReceiptCard';
import { TrailMapScene } from './TrailMapScene';
import { openMultiplayerLobbyModal } from '../ui/MultiplayerLobbyModal';
import { multiplayerClient } from '../multiplayer/multiplayerClient';
import { getBuildNetworkProfile } from '../multiplayer/networkPolicy';

interface ManualPage {
  title: string;
  body: string;
  voClip: string;
}

const FALLBACK_MANUAL_PAGES: ManualPage[] = [
  {
    title: 'Welcome to Home-Row Meadows',
    body: 'Glyphkin are living creatures forged from letters and words. Rest your index fingers on F and J, explore with WASD or Arrow keys, and walk up to visible wild Glyphkin to begin an Active Typing Battle!',
    voClip: 'manual_p1',
  },
  {
    title: 'Type to Cast & Parry',
    body: 'In battle, your keyboard is your sole controller. Type any of the three glowing word cards to strike—no menus or mouse clicks needed! When the crimson Parry bar flashes, type the parry word quickly to deflect damage and gain +20% Flow.',
    voClip: 'manual_p2',
  },
  {
    title: 'Soul-Binding & Pristine Bonds',
    body: 'Lower a wild Glyphkin to 30% HP or less, then type CATCH to begin the 3-word Soul-Binding ritual inside the shrinking ring. Finish all three words with zero typos for a 33% chance to forge a shimmering Shiny Pristine Bond (+5% Speed)!',
    voClip: 'manual_p3',
  },
  {
    title: 'Scribe Dojo & Warden Clavis',
    body: 'Visit the Scribe Dojo cottage anytime and press SPACE to heal your party, practice Weak-Key Sparring Drills, and manage your Reserve Box. Catch wild allies or win battles to challenge Warden Clavis & Typorex!',
    voClip: 'manual_p4',
  },
];

const ELEMENT_PILL: Record<ElementType, { bg: string; border: string; text: string }> = {
  Ember: { bg: '#682414', border: '#ff7b3b', text: '#ffd3b6' },
  Tide: { bg: '#153b63', border: '#48b3ff', text: '#c2ecff' },
  Volt: { bg: '#5a450c', border: '#ffd43b', text: '#fff3b8' },
  Terra: { bg: '#1f4a21', border: '#65c957', text: '#cbf5c2' },
  Gloom: { bg: '#321f63', border: '#9c7cff', text: '#dfd3ff' },
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRelativeSaveTime(ts: number): string {
  if (!ts) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  try {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return 'Saved';
  }
}

function normalizeVoClip(raw: unknown, pageIndex: number): string {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const trimmed = raw.trim();
    const file = trimmed.split('/').pop() ?? trimmed;
    return file.replace(/\.(ogg|mp3|wav)$/i, '');
  }
  return `manual_p${pageIndex + 1}`;
}

function parseManualJson(raw: unknown): ManualPage[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.pages)) {
      list = obj.pages;
    } else if (Array.isArray(obj.sections)) {
      list = obj.sections;
    }
  }

  const parsed: ManualPage[] = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = String(rec.title ?? rec.heading ?? `Page ${i + 1}`);
    const body = String(rec.body ?? rec.text ?? rec.content ?? rec.script ?? '');
    const voClip = normalizeVoClip(rec.voClip ?? rec.vo ?? rec.audio ?? rec.clipId, i);
    if (body.trim()) {
      parsed.push({ title, body, voClip });
    }
  }

  return parsed.length > 0 ? parsed : FALLBACK_MANUAL_PAGES;
}

function ensureTitleStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined') return;
  if (document.getElementById('gk-title-css')) return;

  const style = document.createElement('style');
  style.id = 'gk-title-css';
  style.textContent = `
    .gk-title-root {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: calc(14px + var(--gk-safe-top, 0px)) 14px calc(14px + var(--gk-safe-bottom, 0px));
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      pointer-events: auto;
      z-index: 30;
    }
    .gk-title-layout {
      width: min(940px, 94vw);
      display: grid;
      grid-template-columns: 270px 1fr;
      gap: 22px;
      align-items: center;
      margin: auto 0;
    }
    @media (max-width: 760px) {
      .gk-title-root {
        align-items: flex-start;
        padding: calc(10px + var(--gk-safe-top, 0px)) 10px calc(14px + var(--gk-safe-bottom, 0px));
      }
      .gk-title-layout {
        grid-template-columns: 1fr;
        max-width: 520px;
        width: 100%;
      }
      .gk-cover-column {
        display: none;
      }
      .gk-crest-panel {
        padding: 15px 14px !important;
        gap: 12px !important;
      }
      .gk-logo-title {
        font-size: 30px !important;
      }
    }
    .gk-cover-frame {
      padding: 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .gk-cover-art {
      width: 244px;
      aspect-ratio: 2 / 3;
      border-radius: 5px;
      border: 2px solid var(--gk-charcoal);
      background: linear-gradient(180deg, #3c6e8f 0%, #6ba854 68%, #d4b072 100%);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .gk-cover-art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .gk-crest-panel {
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .gk-logo-title {
      margin: 0;
      font-size: 46px;
      line-height: 1;
      font-weight: 900;
      letter-spacing: 0.12em;
      color: #ffe399;
      text-shadow:
        0 3px 0 #704917,
        0 6px 0 #12171f;
    }
    .gk-logo-sub {
      margin-top: 6px;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--gk-emerald);
    }
    .gk-continue-btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: left;
      padding: 10px 14px;
    }
    .gk-starter-shell {
      width: min(1140px, 96vw);
      max-height: 93vh;
      overflow-y: auto;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .gk-starter-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;
    }
    @media (max-width: 1040px) {
      .gk-starter-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media (max-width: 680px) {
      .gk-starter-grid {
        grid-template-columns: 1fr;
      }
    }
    .gk-starter-card {
      background: linear-gradient(180deg, #243143 0%, #19222f 100%);
      border: 3px solid #596c84;
      box-shadow: inset 0 0 0 2px var(--gk-charcoal), 0 4px 0 rgba(12, 16, 22, 0.72);
      border-radius: 8px;
      padding: 10px 9px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
      cursor: pointer;
      text-align: center;
      color: var(--gk-ivory);
      transition: transform 110ms ease, border-color 140ms ease;
    }
    .gk-starter-card:hover {
      transform: translateY(-2px);
      border-color: var(--gk-brass-light);
    }
    .gk-starter-card.selected {
      border-color: var(--gk-emerald);
      background: linear-gradient(180deg, #27404a 0%, #1a2a33 100%);
      box-shadow:
        inset 0 0 0 2px var(--gk-charcoal),
        0 0 0 2px rgba(46, 232, 119, 0.3),
        0 4px 0 rgba(12, 16, 22, 0.8);
    }
    .gk-starter-stage {
      width: 92px;
      height: 92px;
      border-radius: 8px;
      background: radial-gradient(circle at 50% 68%, rgba(255, 235, 173, 0.24), #131b26 75%);
      border: 2px solid #445770;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .gk-starter-card.selected .gk-starter-stage {
      border-color: var(--gk-emerald);
    }
    .gk-starter-canvas {
      width: 80px;
      height: 80px;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
    .gk-mode-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: rgba(17, 25, 36, 0.72);
      border: 2px solid #41556e;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .gk-mode-section.roguelite {
      border-color: #6b5099;
      background: rgba(27, 21, 44, 0.76);
    }
    .gk-mode-label {
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--gk-brass-light);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .gk-mode-section.roguelite .gk-mode-label {
      color: #d6c2ff;
    }
    .gk-toggle-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      background: #17212e;
      border: 2px solid #42556d;
      border-radius: 7px;
      padding: 10px 14px;
    }
    .gk-toggle-label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      cursor: pointer;
      color: var(--gk-ivory);
    }
    .gk-saves-shell {
      width: min(1060px, 95vw);
      max-height: 92vh;
      overflow-y: auto;
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .gk-saves-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 9px;
    }
    @media (max-width: 820px) {
      .gk-saves-grid {
        grid-template-columns: 1fr;
      }
    }
    .gk-slot-card {
      background: linear-gradient(180deg, #212e3f 0%, #17202d 100%);
      border: 2.5px solid #485b74;
      box-shadow: inset 0 0 0 1.5px var(--gk-charcoal), 0 3px 0 rgba(12, 16, 22, 0.72);
      border-radius: 8px;
      padding: 8px 11px;
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      text-align: left;
      color: var(--gk-ivory);
      transition: transform 90ms ease, border-color 120ms ease;
    }
    .gk-slot-card.empty {
      background: rgba(18, 26, 37, 0.72);
      border-style: dashed;
      border-color: #3a4c63;
      color: var(--gk-muted);
    }
    .gk-slot-card:hover {
      transform: translateY(-1px);
      border-color: var(--gk-brass-light);
    }
    .gk-slot-card.selected {
      border-style: solid;
      border-color: var(--gk-emerald);
      background: linear-gradient(180deg, #243e48 0%, #172a32 100%);
      box-shadow: inset 0 0 0 1.5px var(--gk-charcoal), 0 0 0 2px rgba(46, 232, 119, 0.28), 0 3px 0 rgba(12, 16, 22, 0.8);
      color: var(--gk-ivory);
    }
    .gk-slot-num {
      min-width: 54px;
      text-align: center;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 4px 6px;
      border-radius: 5px;
      background: #111822;
      border: 1.5px solid #4e627b;
      color: var(--gk-brass-light);
    }
    .gk-slot-card.selected .gk-slot-num {
      border-color: var(--gk-emerald);
      color: #b8ffd0;
    }
    .gk-slot-badge {
      display: inline-block;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(46, 232, 119, 0.18);
      border: 1px solid var(--gk-emerald);
      color: #a9ffc7;
      margin-left: 6px;
      vertical-align: middle;
    }
    .gk-slot-badge.run {
      background: rgba(255, 215, 84, 0.18);
      border-color: #ffd754;
      color: #ffe999;
    }
    .gk-diff-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 11px;
    }
    @media (max-width: 820px) {
      .gk-diff-grid {
        grid-template-columns: 1fr;
      }
    }
    .gk-diff-card {
      background: linear-gradient(180deg, #243143 0%, #19222f 100%);
      border: 3px solid #4e627b;
      box-shadow: inset 0 0 0 2px var(--gk-charcoal), 0 4px 0 rgba(12, 16, 22, 0.72);
      border-radius: 9px;
      padding: 13px 13px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      cursor: pointer;
      text-align: left;
      color: var(--gk-ivory);
      transition: transform 110ms ease, border-color 140ms ease;
    }
    .gk-diff-card:hover {
      transform: translateY(-2px);
      border-color: var(--gk-brass-light);
    }
    .gk-diff-card.selected {
      border-color: var(--gk-emerald);
      background: linear-gradient(180deg, #244047 0%, #172930 100%);
      box-shadow:
        inset 0 0 0 2px var(--gk-charcoal),
        0 0 0 2px rgba(46, 232, 119, 0.3),
        0 4px 0 rgba(12, 16, 22, 0.8);
    }
    .gk-diff-badge {
      display: inline-block;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.08em;
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px solid currentColor;
      background: rgba(16, 24, 36, 0.65);
      text-transform: uppercase;
    }
    .gk-diff-highlights {
      margin: 0;
      padding: 0 0 0 15px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 11.5px;
      line-height: 1.35;
      color: #d3e1f0;
    }
    .gk-customize-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      background: linear-gradient(180deg, #1d2838 0%, #151e2b 100%);
      border: 2px solid #536884;
      border-radius: 8px;
      padding: 10px 14px;
    }
    .gk-setting-chip {
      display: inline-flex;
      align-items: center;
      padding: 2px 7px;
      border-radius: 4px;
      background: #101824;
      border: 1px solid #3f526a;
      font-size: 11px;
      color: #cde0f5;
    }
    .gk-anytime-note {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 12px;
      border-radius: 7px;
      background: rgba(25, 45, 58, 0.88);
      border: 1.5px solid #4c86a8;
      color: #d9f1ff;
      font-size: 12px;
      line-height: 1.4;
    }
    .gk-customize-scroll {
      max-height: 54vh;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-right: 4px;
    }
    .gk-custom-section {
      background: #161f2c;
      border: 1.5px solid #3d5068;
      border-radius: 8px;
      padding: 11px 13px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .gk-custom-section-title {
      margin: 0;
      font-size: 11.5px;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--gk-brass-light);
    }
    .gk-custom-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 7px 10px;
      border-radius: 6px;
      background: #1d2938;
      border: 1px solid #33455c;
    }
    .gk-custom-cards-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }
    @media (max-width: 760px) {
      .gk-custom-cards-3 {
        grid-template-columns: 1fr;
      }
    }
    .gk-custom-opt-btn {
      text-align: left;
      padding: 9px 11px;
      border-radius: 7px;
      cursor: pointer;
      border: 2px solid #445770;
      background: #1a2534;
      color: var(--gk-ivory);
    }
    .gk-custom-opt-btn.active {
      border-color: var(--gk-emerald);
      background: linear-gradient(180deg, #1f3b35 0%, #16282a 100%);
    }

    /* ==================== OPTION A: ZERO-SCROLL MOBILE TITLE SCREEN ==================== */
    .gk-mobile-title-shell {
      position: fixed;
      inset: 0;
      width: 100%;
      height: var(--gk-vvh, 100dvh);
      background:
        linear-gradient(180deg, rgba(16, 36, 56, 0.18) 0%, rgba(12, 22, 34, 0.04) 44%, rgba(10, 16, 24, 0.62) 72%, rgba(10, 15, 22, 0.94) 100%),
        url('./assets/title_mobile_bg.webp') center 44% / cover no-repeat;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: calc(10px + var(--gk-safe-top, 0px)) calc(12px + var(--gk-safe-right, 0px)) calc(10px + var(--gk-safe-bottom, 0px)) calc(12px + var(--gk-safe-left, 0px));
      overflow: hidden;
      z-index: 32;
      pointer-events: auto;
    }
    .gk-mt-topbar {
      display: flex;
      align-items: flex-start;
      justify-content: flex-end;
      gap: 8px;
      flex-shrink: 0;
    }
    .gk-mt-icon-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      background: transparent;
      border: none;
      padding: 0;
      cursor: pointer;
      color: #16283a;
      font-family: var(--gk-font-ui);
      font-size: 10.5px;
      font-weight: 800;
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.45);
      touch-action: manipulation;
    }
    .gk-mt-icon-box {
      width: 42px;
      height: 42px;
      border-radius: 9px;
      background: linear-gradient(180deg, #2d3c52 0%, #1b2636 100%);
      border: 2.5px solid #d4a657;
      box-shadow: inset 0 0 0 1.5px #111720, 0 3px 0 rgba(10, 15, 22, 0.72);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 19px;
      color: #f6d48a;
    }
    .gk-mt-hero {
      text-align: center;
      margin-top: 8px;
      flex-shrink: 0;
      pointer-events: none;
    }
    @media (max-width: 760px) {
      .gk-starter-shell .gk-toggle-bar {
        position: sticky;
        bottom: 0;
        z-index: 20;
        background: linear-gradient(180deg, rgba(24, 33, 45, 0.94) 0%, #16202d 100%);
        padding: 10px 8px calc(8px + var(--gk-safe-bottom, 0px));
        border-top: 2px solid var(--gk-brass-mid);
        margin: 4px -8px -8px;
        border-radius: 0 0 8px 8px;
      }
    }
    .gk-mt-logo {
      margin: 0;
      font-size: clamp(36px, 11.2vw, 52px);
      font-weight: 900;
      letter-spacing: 0.08em;
      line-height: 0.96;
      background: linear-gradient(180deg, #fff7cc 0%, #f8cc5c 48%, #c98521 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      filter: drop-shadow(0 3px 0 #3d2409) drop-shadow(0 5px 10px rgba(10, 16, 24, 0.35));
    }
    .gk-mt-sub {
      margin-top: 4px;
      font-size: clamp(11px, 3.2vw, 13px);
      font-weight: 900;
      letter-spacing: 0.14em;
      color: #154252;
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.65);
      text-transform: uppercase;
    }
    .gk-mt-spacer {
      flex: 1 1 auto;
      min-height: 48px;
      pointer-events: none;
    }
    .gk-mt-dock {
      width: min(440px, 100%);
      margin: 0 auto;
      padding: 11px 12px 10px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      flex-shrink: 0;
      background: linear-gradient(180deg, rgba(35, 48, 66, 0.97) 0%, rgba(22, 31, 44, 0.99) 100%);
      border: 3px solid #c99c52;
      border-radius: 12px;
      box-shadow: inset 0 0 0 2px #101620, 0 8px 26px rgba(6, 10, 16, 0.78);
    }
    .gk-mt-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
      padding: 3px;
      border-radius: 8px;
      background: #141c28;
      border: 2px solid #3c4f67;
    }
    .gk-mt-tab {
      border: 1.5px solid transparent;
      border-radius: 6px;
      padding: 8px 6px;
      background: transparent;
      color: #9bb0c9;
      font-family: var(--gk-font-ui);
      font-size: 12.5px;
      font-weight: 900;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      touch-action: manipulation;
      transition: background 110ms ease, color 110ms ease, border-color 110ms ease;
    }
    .gk-mt-tab.active-overworld {
      background: linear-gradient(180deg, #d7a652 0%, #9f7028 100%);
      border-color: #ffe299;
      color: #ffffff;
      text-shadow: 0 1px 0 rgba(36, 22, 4, 0.7);
    }
    .gk-mt-tab.active-roguelite {
      background: linear-gradient(180deg, #6242a8 0%, #3f2878 100%);
      border-color: #c2a4ff;
      color: #ffffff;
      text-shadow: 0 1px 0 rgba(20, 10, 44, 0.7);
    }
    .gk-mt-hero-cta {
      width: 100%;
      padding: 10px 12px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      gap: 10px;
      text-align: left;
      cursor: pointer;
      touch-action: manipulation;
    }
    .gk-mt-hero-cta.emerald {
      background: linear-gradient(180deg, #2fa057 0%, #1d703b 100%);
      border: 2.5px solid #88f5ae;
      box-shadow: inset 0 0 0 1.5px #123820, 0 4px 0 #0d2415;
      color: #ffffff;
    }
    .gk-mt-hero-cta.violet {
      background: linear-gradient(180deg, #5d3fa3 0%, #3b2473 100%);
      border: 2.5px solid #bca0ff;
      box-shadow: inset 0 0 0 1.5px #201242, 0 4px 0 #140b29;
      color: #ffffff;
    }
    .gk-mt-hero-icon {
      width: 44px;
      height: 44px;
      border-radius: 7px;
      background: #132230;
      border: 2px solid rgba(255, 255, 255, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      overflow: hidden;
    }
    .gk-mt-hero-title {
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.05em;
      line-height: 1.15;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gk-mt-hero-sub {
      font-family: var(--gk-font-mono);
      font-size: 11px;
      font-weight: 700;
      color: rgba(235, 255, 242, 0.92);
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gk-mt-row2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .gk-mt-row2 .gk-btn {
      padding: 10px 8px;
      font-size: 12.5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      touch-action: manipulation;
    }
    .gk-mt-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 7px;
      border-top: 1px solid rgba(184, 138, 74, 0.35);
      font-size: 11px;
      color: #a9bcd1;
    }
    .gk-mt-link-btn {
      background: transparent;
      border: none;
      color: #b7c8db;
      font-family: var(--gk-font-mono);
      font-size: 11px;
      font-weight: 700;
      padding: 2px 4px;
      cursor: pointer;
      touch-action: manipulation;
    }
    @media (max-height: 670px) {
      .gk-mt-logo { font-size: 34px; }
      .gk-mt-icon-box { width: 36px; height: 36px; font-size: 16px; }
      .gk-mt-dock { padding: 8px 10px 8px; gap: 7px; }
      .gk-mt-tab { padding: 6px 4px; font-size: 11.5px; }
      .gk-mt-hero-cta { padding: 8px 10px; }
      .gk-mt-hero-icon { width: 38px; height: 38px; }
      .gk-mt-row2 .gk-btn { padding: 8px 6px; font-size: 12px; }
    }
  `;
  document.head.appendChild(style);
}

interface FloatingRune {
  text: Phaser.GameObjects.Text;
  baseY: number;
  phase: number;
  speed: number;
}

interface SunMote {
  dot: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  phase: number;
}

export class TitleScene extends Phaser.Scene {
  private overlayEl: HTMLDivElement | null = null;
  private activeOverlay: OverlayHandle | null = null;
  private existingSave: PlayerSaveData | null = null;
  private saveSlots: SaveSlotSummary[] = [];
  private selectedSlotId: SaveSlotId = 1;
  private targetSlotId: SaveSlotId = 1;
  private confirmAction: { slotId: SaveSlotId; kind: 'delete' | 'overwrite' } | null = null;
  private viewMode: 'main' | 'saves' | 'trainer' | 'starter' | 'difficulty' = 'main';
  private mobileTitleTab: 'overworld' | 'roguelite' = 'overworld';
  private unsubMobileTitle: (() => void) | null = null;
  private lastMobileTitleFlag = false;
  private pendingModeAfterStarter: 'overworld' | 'roguelite' = 'overworld';
  private selectedStyle: TrainerGenderStyle = 'boy';
  private selectedBoyPresetId = 'boy_cobalt';
  private selectedGirlPresetId = 'girl_meadow';
  private playerDisplayName = 'Explorer';
  private trainerPreviewAction: CharacterAnimAction = 'walk';
  private selectedStarterId = 'gk_001';
  private lpcPreviewStops: Array<() => void> = [];
  private onboardingSettings: PlayerSettings = createDefaultSettings();
  private customizeSettingsOpen = false;
  private manualOpen = false;
  private manualPages: ManualPage[] = FALLBACK_MANUAL_PAGES;
  private manualPageIdx = 0;
  private manualLoaded = false;

  private floatingRunes: FloatingRune[] = [];
  private sunMotes: SunMote[] = [];
  private spriteAnimTimer: number | null = null;
  private spriteAnimTick = 0;
  private spriteCanvases = new Map<
    string,
    { canvas: HTMLCanvasElement; atlasImg: HTMLImageElement | null; iconImg: HTMLImageElement | null }
  >();
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  private cleanedUp = false;

  constructor() {
    super('TitleScene');
  }

  preload(): void {
    if (!this.textures.exists('bg_title_panorama')) {
      this.load.image('bg_title_panorama', './assets/backgrounds/title_panorama.webp');
    }
    if (!this.textures.exists('bg_home_row_battle')) {
      this.load.image('bg_home_row_battle', './assets/backgrounds/home_row_meadows_battle.webp');
    }
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      // Handled gracefully by fallback texture selection in buildSunlitAtmosphere
    });
  }

  create(): void {
    this.cleanedUp = false;
    this.activeOverlay = null;
    this.viewMode = 'main';
    this.confirmAction = null;
    this.pendingModeAfterStarter = 'overworld';
    this.manualOpen = false;
    this.selectedStarterId = 'gk_001';
    this.onboardingSettings = createDefaultSettings();
    this.customizeSettingsOpen = false;

    gameRuntime.setScreen('title');
    ensureTitleStyles();
    ensureTrainerSelectStyles();
    this.buildSunlitAtmosphere();
    void soundManager.playMusic('title_dojo');

    const root = document.getElementById('hud-overlay-root') ?? document.body;
    this.overlayEl = document.createElement('div');
    this.overlayEl.className = 'gk-title-root';
    root.appendChild(this.overlayEl);

    this.keydownHandler = (e: KeyboardEvent) => this.handleKeyDown(e);
    window.addEventListener('keydown', this.keydownHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    this.lastMobileTitleFlag = this.shouldUseMobileTitleLayout();
    this.unsubMobileTitle = mobileSupport.subscribe(() => {
      if (this.cleanedUp || this.viewMode !== 'main') return;
      const nextFlag = this.shouldUseMobileTitleLayout();
      if (nextFlag !== this.lastMobileTitleFlag) {
        this.lastMobileTitleFlag = nextFlag;
        this.renderDom();
      }
    });

    this.renderDom();

    if (mobileSupport.shouldOfferMobileExperience()) {
      openMobilePlayModal({
        isOffer: true,
        onDone: () => {
          if (!this.cleanedUp) this.renderDom();
        },
      });
    }

    // Load all 10 IndexedDB save slots asynchronously and hydrate active slot cleanly
    void this.refreshSaveSlots(true);
  }

  private shouldUseMobileTitleLayout(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    return w <= 760 || (mobileSupport.isMobileModeActive() && h > w && w <= 900);
  }

  private async refreshSaveSlots(pickInitialSlot = false): Promise<void> {
    const slots = await saveStore.listSaveSlots();
    if (this.cleanedUp) return;
    this.saveSlots = slots;

    if (pickInitialSlot) {
      const activeId = saveStore.getActiveSlotId();
      const activeSummary = slots.find((s) => s.slotId === activeId);
      if (activeSummary && !activeSummary.empty) {
        this.selectedSlotId = activeId;
      } else {
        const occupied = slots
          .filter((s) => !s.empty)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        this.selectedSlotId = occupied[0]?.slotId ?? activeId;
      }
      const firstEmpty = slots.find((s) => s.empty)?.slotId ?? this.selectedSlotId;
      this.targetSlotId = firstEmpty;
    }

    const activeSummary = slots.find((s) => s.slotId === this.selectedSlotId);
    this.existingSave =
      activeSummary && !activeSummary.empty && activeSummary.save ? activeSummary.save : null;

    if (this.existingSave) {
      soundManager.applySettings(this.existingSave.settings);
    }
    this.renderDom();
  }

  private getSlotSummary(slotId: SaveSlotId): SaveSlotSummary | undefined {
    return this.saveSlots.find((s) => s.slotId === slotId);
  }

  private selectSaveSlot(slotId: SaveSlotId): void {
    const normalized = normalizeSaveSlotId(slotId);
    if (this.confirmAction && this.confirmAction.slotId !== normalized) {
      this.confirmAction = null;
    }
    this.selectedSlotId = normalized;
    const summary = this.getSlotSummary(normalized);
    this.existingSave = summary && !summary.empty && summary.save ? summary.save : null;
    soundManager.playSfx('ui_click');
    this.renderDom();
  }

  private startNewAdventureInSlot(slotId: SaveSlotId, mode: 'overworld' | 'roguelite' = 'overworld'): void {
    this.targetSlotId = normalizeSaveSlotId(slotId);
    this.selectedSlotId = this.targetSlotId;
    this.confirmAction = null;
    this.pendingModeAfterStarter = mode;
    this.onboardingSettings = createDefaultSettings();
    this.customizeSettingsOpen = false;
    this.viewMode = 'trainer';
    soundManager.playSfx('ui_click');
    this.renderDom();
  }

  private async activateAndContinueSlot(slotId: SaveSlotId): Promise<void> {
    const normalized = normalizeSaveSlotId(slotId);
    const save = await saveStore.setActiveSlot(normalized);
    if (!save || save.party.length === 0) return;
    this.selectedSlotId = normalized;
    this.existingSave = save;
    soundManager.applySettings(save.settings);
    soundManager.playSfx('door_open');
    gameRuntime.setSave(save);
    await saveStore.save(save, normalized);
    this.scene.start('OverworldScene');
  }

  private async activateAndResumeExpeditionSlot(slotId: SaveSlotId): Promise<void> {
    const normalized = normalizeSaveSlotId(slotId);
    const save = await saveStore.setActiveSlot(normalized);
    if (!save || !save.activeRunSnapshot) return;
    this.selectedSlotId = normalized;
    this.existingSave = save;
    soundManager.playSfx('door_open');
    gameRuntime.setSave(save);
    await saveStore.save(save, normalized);
    this.launchTrailMap(save.activeRunSnapshot);
  }

  private async deleteSelectedSlot(slotId: SaveSlotId): Promise<void> {
    const normalized = normalizeSaveSlotId(slotId);
    await saveStore.deleteSaveSlot(normalized);
    this.confirmAction = null;
    soundManager.playSfx('ui_click');
    await this.refreshSaveSlots(false);
  }

  private hasValidTexture(key: string): boolean {
    if (!this.textures.exists(key)) return false;
    const tex = this.textures.get(key);
    return Boolean(tex && tex.key !== '__MISSING' && tex.source[0]?.width > 0);
  }

  private buildSunlitAtmosphere(): void {
    const { width, height } = this.scale;
    this.floatingRunes = [];
    this.sunMotes = [];

    // Illustrated panorama backdrop (ElevenLabs title panorama with battle panorama fallback)
    const backdropKey = this.hasValidTexture('bg_title_panorama')
      ? 'bg_title_panorama'
      : this.hasValidTexture('bg_home_row_battle')
        ? 'bg_home_row_battle'
        : null;

    if (backdropKey) {
      const img = this.add.image(width / 2, height / 2, backdropKey);
      const scale = Math.max(width / img.width, height / img.height);
      img.setScale(scale).setDepth(0);
    }

    // Subtle warm atmospheric scrim so title typography and cards pop crisply over artwork
    this.add.rectangle(width / 2, height / 2, width, height, 0x0c131d, 0.28).setDepth(1);

    // Subtle floating Home-Row rune keycaps across the sky
    const glyphs = ['A', 'S', 'D', 'F', 'J', 'K', 'L', ';'];
    glyphs.forEach((ch, i) => {
      const gx = ((i + 0.6) / glyphs.length) * width;
      const gy = height * (0.14 + (i % 3) * 0.08);
      const txt = this.add
        .text(gx, gy, ch, {
          fontFamily: 'Cascadia Mono, Consolas, monospace',
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#fff3c4',
          stroke: '#1c261c',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setAlpha(0.32)
        .setDepth(2);
      this.floatingRunes.push({
        text: txt,
        baseY: gy,
        phase: i * 0.85,
        speed: 1.1 + (i % 3) * 0.25,
      });
    });

    // Warm sunlit pollen / dust motes
    for (let i = 0; i < 24; i++) {
      const dot = this.add
        .circle(
          Phaser.Math.Between(0, width),
          Phaser.Math.Between(0, height),
          Phaser.Math.Between(2, 4),
          0xfff3b0,
          0.48
        )
        .setDepth(2);
      this.sunMotes.push({
        dot,
        vx: Phaser.Math.FloatBetween(6, 18),
        vy: Phaser.Math.FloatBetween(-12, -4),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }
  }

  update(time: number, delta: number): void {
    const dt = delta / 1000;
    const t = time / 1000;
    const { width, height } = this.scale;

    for (const r of this.floatingRunes) {
      r.text.y = r.baseY + Math.sin(t * r.speed + r.phase) * 9;
    }
    for (const m of this.sunMotes) {
      m.dot.x += m.vx * dt;
      m.dot.y += m.vy * dt;
      m.dot.alpha = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + m.phase));
      if (m.dot.x > width + 10) m.dot.x = -10;
      if (m.dot.y < -10) m.dot.y = height + 10;
    }
  }

  private getStarters(): MonsterDefinition[] {
    const homeRowOrder = ['gk_001', 'gk_004', 'gk_007', 'gk_121', 'gk_124'];
    const filtered = contentRegistry
      .listStarters()
      .filter((m) => m.stage === 1 && homeRowOrder.includes(m.id))
      .sort((a, b) => homeRowOrder.indexOf(a.id) - homeRowOrder.indexOf(b.id));
    if (filtered.length > 0) return filtered;
    return homeRowOrder
      .map((id) => contentRegistry.getMonster(id))
      .filter((m): m is MonsterDefinition => Boolean(m));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.cleanedUp || this.activeOverlay) return;

    if (this.manualOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeManual();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.setManualPage(this.manualPageIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.setManualPage(this.manualPageIdx - 1);
      }
      return;
    }

    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (this.viewMode === 'saves') {
      const idx = this.selectedSlotId - 1;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        this.selectSaveSlot(((idx + 1) % MAX_SAVE_SLOTS + 1) as SaveSlotId);
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        this.selectSaveSlot(((idx + MAX_SAVE_SLOTS - 1) % MAX_SAVE_SLOTS + 1) as SaveSlotId);
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.selectSaveSlot(((idx + 2) % MAX_SAVE_SLOTS + 1) as SaveSlotId);
      } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        this.selectSaveSlot(((idx + MAX_SAVE_SLOTS - 2) % MAX_SAVE_SLOTS + 1) as SaveSlotId);
      } else if (/^[1-9]$/.test(e.key)) {
        e.preventDefault();
        this.selectSaveSlot(Number(e.key) as SaveSlotId);
      } else if (e.key === '0') {
        e.preventDefault();
        this.selectSaveSlot(10);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const summary = this.getSlotSummary(this.selectedSlotId);
        if (summary && !summary.empty) {
          void this.activateAndContinueSlot(this.selectedSlotId);
        } else {
          this.startNewAdventureInSlot(this.selectedSlotId, 'overworld');
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.confirmAction = null;
        this.viewMode = 'main';
        soundManager.playSfx('ui_click');
        this.renderDom();
      }
      return;
    }

    if (this.viewMode === 'trainer') {
      if (activeTag === 'INPUT' && e.key !== 'Escape' && e.key !== 'Enter') return;
      const allPresets = contentRegistry.listPlayableTrainers();
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        this.selectedStyle = 'boy';
        soundManager.playSfx('ui_click');
        this.renderDom();
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        this.selectedStyle = 'girl';
        soundManager.playSfx('ui_click');
        this.renderDom();
      } else if (/^[1-6]$/.test(e.key)) {
        const chosen = allPresets[Number(e.key) - 1];
        if (chosen && chosen.style) {
          this.selectedStyle = chosen.style;
          if (chosen.style === 'boy') this.selectedBoyPresetId = chosen.id;
          else this.selectedGirlPresetId = chosen.id;
          soundManager.playSfx('ui_click');
          this.renderDom();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        soundManager.playSfx('ui_click');
        this.viewMode = 'starter';
        this.renderDom();
        const def = contentRegistry.getMonster(this.selectedStarterId);
        soundManager.playCry(this.selectedStarterId, def?.cryUrl);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.viewMode = 'main';
        this.stopLpcPreviewAnimators();
        soundManager.playSfx('ui_click');
        this.renderDom();
      }
      return;
    }

    if (this.viewMode === 'starter') {
      const starters = this.getStarters();
      const idx = Math.max(
        0,
        starters.findIndex((s) => s.id === this.selectedStarterId)
      );
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const next = starters[(idx + 1) % starters.length];
        if (next) this.selectStarter(next.id);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        const prev = starters[(idx + starters.length - 1) % starters.length];
        if (prev) this.selectStarter(prev.id);
      } else if (/^[1-5]$/.test(e.key)) {
        const chosen = starters[Number(e.key) - 1];
        if (chosen) this.selectStarter(chosen.id);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        soundManager.playSfx('ui_click');
        this.customizeSettingsOpen = false;
        this.viewMode = 'difficulty';
        this.stopStarterCanvasTimer();
        this.renderDom();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.viewMode = 'trainer';
        this.stopStarterCanvasTimer();
        soundManager.playSfx('ui_click');
        this.renderDom();
      }
      return;
    }

    if (this.viewMode === 'difficulty') {
      if (this.customizeSettingsOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.customizeSettingsOpen = false;
          soundManager.playSfx('ui_click');
          this.renderDom();
        }
        return;
      }

      if (activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'TEXTAREA') return;

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        const presetId = DIFFICULTY_PRESET_ORDER[Number(e.key) - 1];
        if (presetId) this.selectDifficultyPreset(presetId);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const detected = detectDifficultyPreset(this.onboardingSettings);
        const curIdx = detected === 'custom' ? 1 : DIFFICULTY_PRESET_ORDER.indexOf(detected);
        const nextId = DIFFICULTY_PRESET_ORDER[(curIdx + 1) % DIFFICULTY_PRESET_ORDER.length];
        if (nextId) this.selectDifficultyPreset(nextId);
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const detected = detectDifficultyPreset(this.onboardingSettings);
        const curIdx = detected === 'custom' ? 1 : DIFFICULTY_PRESET_ORDER.indexOf(detected);
        const prevId =
          DIFFICULTY_PRESET_ORDER[
            (curIdx + DIFFICULTY_PRESET_ORDER.length - 1) % DIFFICULTY_PRESET_ORDER.length
          ];
        if (prevId) this.selectDifficultyPreset(prevId);
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        this.customizeSettingsOpen = true;
        soundManager.playSfx('ui_click');
        this.renderDom();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        void this.beginNewAdventure();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.viewMode = 'starter';
        soundManager.playSfx('ui_click');
        this.renderDom();
      }
    }
  }

  private getSelectedTrainerPresetId(): string {
    return this.selectedStyle === 'girl' ? this.selectedGirlPresetId : this.selectedBoyPresetId;
  }

  private stopLpcPreviewAnimators(): void {
    while (this.lpcPreviewStops.length > 0) {
      this.lpcPreviewStops.pop()?.();
    }
  }

  private selectStarter(monsterId: string): void {
    this.selectedStarterId = monsterId;
    const def = contentRegistry.getMonster(monsterId);
    soundManager.playSfx('ui_click');
    soundManager.playCry(monsterId, def?.cryUrl);
    this.updateStarterSelectionDom();
  }

  private launchTrailMap(run: PlayerSaveData['activeRunSnapshot']): void {
    if (!run) return;
    if (!this.scene.manager.keys['TrailMapScene']) {
      this.scene.add('TrailMapScene', TrailMapScene, false);
    }
    this.scene.start('TrailMapScene', { run });
  }

  private openRogueliteSoulDraft(save: PlayerSaveData): void {
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.activeOverlay = openSoulDraftOverlay({
      save,
      onClose: () => {
        this.activeOverlay = null;
      },
      onSaveChanged: (updated) => {
        this.existingSave = updated;
      },
      onLaunchExpedition: ({ scribeClass, starterIds, mode }) => {
        this.activeOverlay = null;
        const run = createExpeditionRun(save, {
          scribeClass,
          starterIds: starterIds.slice(0, 1),
          mode,
        });
        this.existingSave = save;
        this.launchTrailMap(run);
      },
    });
  }

  private startRogueliteFlow(): void {
    soundManager.playSfx('ui_click');
    if (this.existingSave) {
      void saveStore.setActiveSlot(this.selectedSlotId);
      this.openRogueliteSoulDraft(this.existingSave);
      return;
    }
    // Brand-new player: target first empty slot (or selected slot), pick Boy/Girl Trainer + 1 starter
    const firstEmpty = this.saveSlots.find((s) => s.empty)?.slotId ?? this.selectedSlotId;
    this.startNewAdventureInSlot(firstEmpty, 'roguelite');
  }

  private async startDailyChallengeFlow(): Promise<void> {
    soundManager.playSfx('door_open');
    const daily = getDailyChallengeLoadout();
    let save = this.existingSave;
    let slotId = this.selectedSlotId;
    if (!save) {
      slotId = this.saveSlots.find((s) => s.empty)?.slotId ?? 1;
      const starter =
        contentRegistry.getMonster(daily.starterId) ??
        contentRegistry.getMonster('gk_001') ??
        contentRegistry.listMonsters()[0];
      save = createNewSave(starter, {
        playerName: 'Explorer',
        scribeClass: daily.scribeClass,
      });
    }
    await saveStore.setActiveSlot(slotId);
    const run = createExpeditionRun(save, {
      mode: 'daily_seeded',
      seed: daily.seed,
      scribeClass: daily.scribeClass,
      starterIds: [daily.starterId],
    });
    gameRuntime.setSave(save);
    await saveStore.save(save, slotId);
    this.selectedSlotId = slotId;
    this.existingSave = save;
    this.launchTrailMap(run);
  }

  private async resumeExpedition(): Promise<void> {
    if (!this.existingSave?.activeRunSnapshot) return;
    await this.activateAndResumeExpeditionSlot(this.selectedSlotId);
  }

  private async continueAdventure(): Promise<void> {
    if (!this.existingSave) return;
    await this.activateAndContinueSlot(this.selectedSlotId);
  }

  private selectDifficultyPreset(presetId: DifficultyPresetId): void {
    this.onboardingSettings = applyDifficultyPreset(this.onboardingSettings, presetId);
    soundManager.playSfx('ui_click');
    this.renderDom();
  }

  private async beginNewAdventure(): Promise<void> {
    const starters = this.getStarters();
    const starter =
      contentRegistry.getMonster(this.selectedStarterId) ??
      starters[0] ??
      contentRegistry.listMonsters()[0];
    if (!starter) return;

    const chosenPresetId = this.getSelectedTrainerPresetId();
    const chosenName = this.playerDisplayName.trim() || 'Explorer';
    const newSave = createNewSave(starter, {
      playerName: chosenName,
      playerAppearance: {
        style: this.selectedStyle,
        presetId: chosenPresetId,
        playerName: chosenName,
      },
      settings: { ...this.onboardingSettings },
    });

    const slotId = normalizeSaveSlotId(this.targetSlotId);
    soundManager.applySettings(newSave.settings);
    await saveStore.setActiveSlot(slotId);
    gameRuntime.setSave(newSave);
    await saveStore.save(newSave, slotId);
    this.selectedSlotId = slotId;
    this.existingSave = newSave;

    if (this.pendingModeAfterStarter === 'roguelite') {
      this.pendingModeAfterStarter = 'overworld';
      this.viewMode = 'main';
      this.stopStarterCanvasTimer();
      await this.refreshSaveSlots(false);
      this.openRogueliteSoulDraft(newSave);
      return;
    }

    soundManager.playSfx('door_open');
    this.scene.start('OverworldScene');
  }

  private async openManual(): Promise<void> {
    soundManager.playSfx('ui_click');
    this.manualOpen = true;
    this.manualPageIdx = 0;

    if (!this.manualLoaded) {
      this.manualLoaded = true;
      try {
        const res = await fetch('./manual.json');
        if (res.ok) {
          const json: unknown = await res.json();
          this.manualPages = parseManualJson(json);
        }
      } catch {
        this.manualPages = FALLBACK_MANUAL_PAGES;
      }
    }

    if (this.cleanedUp) return;
    this.renderDom();
    const first = this.manualPages[0];
    if (first) {
      void soundManager.playVo(first.voClip);
    }
  }

  private setManualPage(nextIdx: number): void {
    const clamped = Math.max(0, Math.min(this.manualPages.length - 1, nextIdx));
    if (clamped === this.manualPageIdx) return;
    this.manualPageIdx = clamped;
    soundManager.playSfx('ui_click');
    this.renderDom();
    const page = this.manualPages[this.manualPageIdx];
    if (page) {
      void soundManager.playVo(page.voClip);
    }
  }

  private closeManual(): void {
    this.manualOpen = false;
    soundManager.stopVo();
    soundManager.playSfx('ui_click');
    this.renderDom();
  }

  private stopStarterCanvasTimer(): void {
    if (this.spriteAnimTimer !== null) {
      window.clearInterval(this.spriteAnimTimer);
      this.spriteAnimTimer = null;
    }
    this.spriteCanvases.clear();
  }

  private drawStarterPreviewFrame(monsterId: string): void {
    const entry = this.spriteCanvases.get(monsterId);
    if (!entry) return;
    const { canvas, atlasImg, iconImg } = entry;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;

    const isSelected = monsterId === this.selectedStarterId;
    const bounceOffset = isSelected && this.spriteAnimTick % 2 === 1 ? -4 : 0;

    if (atlasImg && atlasImg.complete && atlasImg.naturalWidth >= 128) {
      // Compiled atlas layout: 136x136 with 2px padding (idle: 2,2; happy: 70,70)
      const pad = atlasImg.naturalWidth >= 136 ? 2 : 0;
      const cell = 64;
      const useHappy = isSelected && this.spriteAnimTick % 4 >= 2;
      const sx = useHappy ? pad * 3 + cell : pad;
      const sy = useHappy ? pad * 3 + cell : pad;
      ctx.drawImage(atlasImg, sx, sy, cell, cell, 0, bounceOffset, 64, 64);
      return;
    }

    if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
      ctx.drawImage(iconImg, 8, 8 + bounceOffset, 48, 48);
    }
  }

  private hydrateStarterCanvases(): void {
    this.stopStarterCanvasTimer();
    if (!this.overlayEl) return;

    const starters = this.getStarters();
    for (const s of starters) {
      const canvas = this.overlayEl.querySelector<HTMLCanvasElement>(
        `canvas[data-starter-canvas="${s.id}"]`
      );
      if (!canvas) continue;

      const entry: {
        canvas: HTMLCanvasElement;
        atlasImg: HTMLImageElement | null;
        iconImg: HTMLImageElement | null;
      } = {
        canvas,
        atlasImg: null,
        iconImg: null,
      };
      this.spriteCanvases.set(s.id, entry);

      const atlasImg = new Image();
      atlasImg.onload = () => {
        entry.atlasImg = atlasImg;
        this.drawStarterPreviewFrame(s.id);
      };
      atlasImg.onerror = () => {
        const iconImg = new Image();
        iconImg.onload = () => {
          entry.iconImg = iconImg;
          this.drawStarterPreviewFrame(s.id);
        };
        iconImg.src = s.iconUrl || `./assets/icons/${s.id}.webp`;
      };
      atlasImg.src = s.spriteUrl || `./assets/monsters/${s.id}.webp`;
    }

    this.spriteAnimTick = 0;
    this.spriteAnimTimer = window.setInterval(() => {
      this.spriteAnimTick += 1;
      for (const id of this.spriteCanvases.keys()) {
        this.drawStarterPreviewFrame(id);
      }
    }, 340);
  }

  private updateStarterSelectionDom(): void {
    if (!this.overlayEl) return;
    this.overlayEl.querySelectorAll<HTMLElement>('[data-starter-card]').forEach((card) => {
      const id = card.dataset.starterCard;
      card.classList.toggle('selected', id === this.selectedStarterId);
    });
    const def = contentRegistry.getMonster(this.selectedStarterId);
    const summaryEl = this.overlayEl.querySelector<HTMLElement>('[data-starter-summary]');
    if (summaryEl && def) {
      summaryEl.textContent = `Selected: ${def.name} (${def.element} · [${def.glyph}] "${def.baseWord}")`;
    }
    const nextBtn = this.overlayEl.querySelector<HTMLButtonElement>('[data-action="next-difficulty"]');
    if (nextBtn && def) {
      nextBtn.textContent = `Next: Choose Difficulty for ${def.name} (ENTER) ▸`;
    }
    for (const id of this.spriteCanvases.keys()) {
      this.drawStarterPreviewFrame(id);
    }
  }

  private renderMainView(): string {
    const save = this.existingSave;
    const lead = save?.party[0];
    const leadDef = lead ? contentRegistry.getMonster(lead.monsterId) : null;
    const caughtCount = save ? saveStore.getCaughtCount(save) : 0;
    const totalDex = Math.max(560, contentRegistry.listMonsters().length);
    const totalSeals = BIOME_ORDER.length;
    const daily = getDailyChallengeLoadout();
    const occupiedCount = this.saveSlots.filter((s) => !s.empty).length;
    const firstEmptySlot =
      this.saveSlots.length === 0 ? 1 : (this.saveSlots.find((s) => s.empty)?.slotId ?? null);
    const sealsCount = save
      ? Object.values(save.flags?.biomeSeals ?? {}).filter(Boolean).length
      : 0;
    const saveExplorerName = save?.playerAppearance?.playerName || save?.playerName || 'Explorer';

    const activeRun = save?.activeRunSnapshot ?? null;
    const activeRunBiome = activeRun ? BIOME_METADATA[activeRun.actMap.biomeId] : null;
    const resumeExpeditionHtml =
      save && activeRun
        ? `
          <button class="gk-btn gk-btn-primary gk-continue-btn" style="border-color:#ffd754;background:linear-gradient(180deg,#2d6e4a 0%,#1a4530 100%);" data-action="resume-expedition">
            <div class="gk-icon-box" style="width:46px;height:46px;border-color:#ffd754;font-size:20px;color:#ffd754;font-weight:900;">
              ♛
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:15px;font-weight:800;letter-spacing:0.05em;color:#fff6d6;">RESUME EXPEDITION (SLOT ${this.selectedSlotId})</div>
              <div class="gk-mono" style="font-size:12px;color:#d6ffe3;margin-top:2px;">
                Act ${activeRun.currentActIndex} · ${escapeHtml(activeRunBiome?.name ?? activeRun.actMap.biomeId)} · Nodes ${activeRun.nodesCleared} · ● ${activeRun.inkDrops} Drops
              </div>
            </div>
          </button>
        `
        : '';

    const continueHtml =
      save && lead
        ? `
          <button class="gk-btn gk-btn-primary gk-continue-btn" data-action="continue">
            <div class="gk-icon-box" style="width:46px;height:46px;border-color:#7ee39b;">
              <img
                src="${escapeHtml(leadDef?.iconUrl || `./assets/icons/${lead.monsterId}.webp`)}"
                alt="${escapeHtml(leadDef?.name ?? lead.monsterId)}"
                class="gk-pixel"
                style="width:42px;height:42px;"
                onerror="this.style.display='none';"
              />
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:15px;font-weight:800;letter-spacing:0.05em;">CONTINUE SLOT ${this.selectedSlotId} · ${escapeHtml(saveExplorerName.toUpperCase())}</div>
              <div class="gk-mono" style="font-size:12px;color:#d6ffe3;margin-top:2px;">
                ${escapeHtml(leadDef?.name ?? lead.monsterId)} Lv.${lead.level} · Lexidex ${caughtCount}/${totalDex} · ★ ${sealsCount}/${totalSeals} · 🪙 ${save.economy?.copperNibs ?? 0}
              </div>
            </div>
          </button>
        `
        : '';

    const newAdvLabel =
      firstEmptySlot !== null
        ? `NEW ADVENTURE (SLOT ${firstEmptySlot})`
        : `NEW ADVENTURE (ALL ${MAX_SAVE_SLOTS} SLOTS FULL — PICK SLOT)`;

    if (this.shouldUseMobileTitleLayout()) {
      const mobileActive = mobileSupport.isMobileModeActive();
      const tab = this.mobileTitleTab;
      const mobileLeadIcon =
        save && lead
          ? `<img src="${escapeHtml(leadDef?.iconUrl || `./assets/icons/${lead.monsterId}.webp`)}" alt="${escapeHtml(leadDef?.name ?? lead.monsterId)}" class="gk-pixel" style="width:38px;height:38px;" onerror="this.style.display='none';" />`
          : `<img src="./assets/icons/gk_001.webp" alt="Ashkit" class="gk-pixel" style="width:38px;height:38px;" onerror="this.style.display='none';" />`;

      const overworldTabHtml = `
        ${
          save && lead
            ? `<button type="button" class="gk-mt-hero-cta emerald" data-action="continue">
                 <div class="gk-mt-hero-icon">${mobileLeadIcon}</div>
                 <div style="flex:1;min-width:0;">
                   <div class="gk-mt-hero-title">CONTINUE · ${escapeHtml(saveExplorerName.toUpperCase())}</div>
                   <div class="gk-mt-hero-sub">Lv.${lead.level} · Lexidex ${caughtCount}/${totalDex} · ${save.economy?.copperNibs ?? 0} Nibs</div>
                 </div>
               </button>`
            : `<button type="button" class="gk-mt-hero-cta emerald" data-action="new-adventure">
                 <div class="gk-mt-hero-icon">${mobileLeadIcon}</div>
                 <div style="flex:1;min-width:0;">
                   <div class="gk-mt-hero-title">START NEW ADVENTURE</div>
                   <div class="gk-mt-hero-sub">Pick Trainer &amp; Starter · Slot ${firstEmptySlot ?? 1}</div>
                 </div>
               </button>`
        }
        <div class="gk-mt-row2">
          <button type="button" class="gk-btn ${occupiedCount > 0 ? 'gk-btn-amber' : ''}" data-action="open-save-slots">
            SAVE FILES (${occupiedCount}/${MAX_SAVE_SLOTS})
          </button>
          <button type="button" class="gk-btn" data-action="new-adventure">
            NEW GAME
          </button>
        </div>
      `;

      const rogueliteTabHtml = `
        ${
          save && activeRun
            ? `<button type="button" class="gk-mt-hero-cta emerald" style="border-color:#ffd754;" data-action="resume-expedition">
                 <div class="gk-mt-hero-icon" style="color:#ffd754;font-size:20px;font-weight:900;">♛</div>
                 <div style="flex:1;min-width:0;">
                   <div class="gk-mt-hero-title">RESUME EXPEDITION</div>
                   <div class="gk-mt-hero-sub">Act ${activeRun.currentActIndex} · Nodes ${activeRun.nodesCleared} · ${activeRun.inkDrops} Drops</div>
                 </div>
               </button>`
            : `<button type="button" class="gk-mt-hero-cta violet" data-action="start-roguelite">
                 <div class="gk-mt-hero-icon" style="color:#d6c2ff;font-size:20px;">⚔</div>
                 <div style="flex:1;min-width:0;">
                   <div class="gk-mt-hero-title">ROGUELITE EXPEDITION</div>
                   <div class="gk-mt-hero-sub">Aether · Poise Stagger · Dual Synergy · Relics</div>
                 </div>
               </button>`
        }
        <div class="gk-mt-row2">
          <button type="button" class="gk-btn" style="border-color:#63d8ff;background:linear-gradient(180deg,#1a3b52 0%,#122838 100%);color:#dff7ff;" data-action="start-daily-challenge" title="Daily Seed (${escapeHtml(daily.dateKey)})">
            📅 DAILY RUN
          </button>
          ${
            save
              ? `<button type="button" class="gk-btn gk-btn-amber" data-action="open-forge">Forge (${save.inkShards ?? 0} ◆)</button>`
              : `<button type="button" class="gk-btn" data-action="start-roguelite">SOUL DRAFT</button>`
          }
        </div>
      `;

      return `
        <div class="gk-mobile-title-shell">
          <div class="gk-mt-topbar">
            <button type="button" class="gk-mt-icon-btn" data-action="open-manual" aria-label="Field Manual">
              <span class="gk-mt-icon-box">📖</span>
              <span>Manual</span>
            </button>
            <button type="button" class="gk-mt-icon-btn" data-action="open-mobile-play" aria-label="Mobile Settings">
              <span class="gk-mt-icon-box">⚙</span>
              <span>Settings</span>
            </button>
          </div>

          <div class="gk-mt-hero">
            <h1 class="gk-mt-logo">GLYPHKIN</h1>
            <div class="gk-mt-sub">Typing Monster-Catcher RPG</div>
          </div>

          <div class="gk-mt-spacer"></div>

          <div class="gk-mt-dock">
            <div class="gk-mt-tabs" role="tablist" aria-label="Game Modes">
              <button type="button" role="tab" aria-selected="${tab === 'overworld' ? 'true' : 'false'}" class="gk-mt-tab ${tab === 'overworld' ? 'active-overworld' : ''}" data-mobile-tab="overworld">
                OVERWORLD
              </button>
              <button type="button" role="tab" aria-selected="${tab === 'roguelite' ? 'true' : 'false'}" class="gk-mt-tab ${tab === 'roguelite' ? 'active-roguelite' : ''}" data-mobile-tab="roguelite">
                ROGUELITE
              </button>
            </div>

            ${tab === 'overworld' ? overworldTabHtml : rogueliteTabHtml}

            <div class="gk-mt-footer">
              <button type="button" class="gk-mobile-mode-pill ${mobileActive ? 'active' : ''}" data-action="open-mobile-play" style="padding:4px 9px;font-size:11px;">
                ${mobileActive ? '● Mobile Play: ON' : '○ Mobile Play: OFF'}
              </button>
              ${
                getBuildNetworkProfile() !== 'offline_strict'
                  ? `<button type="button" class="gk-mobile-mode-pill ${multiplayerClient.isInRoom() ? 'active' : ''}" data-action="open-multiplayer" style="padding:4px 9px;font-size:11px;">
                      ${multiplayerClient.isInRoom() ? `🌐 Room ${escapeHtml(multiplayerClient.getRoom()?.roomCode ?? '')}` : '🌐 Co-Op'}
                    </button>`
                  : ''
              }
              <button type="button" class="gk-mt-link-btn" data-action="open-credits">
                v3.0 · ${getBuildNetworkProfile() === 'offline_strict' ? 'Offline' : 'Co-Op'} · Credits
              </button>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="gk-title-layout">
        <div class="gk-panel gk-cover-frame gk-cover-column">
          <div class="gk-cover-art">
            <img
              src="./assets/cover_2x3.webp"
              alt="Glyphkin Cover Art"
              onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"
            />
            <div style="display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;text-align:center;width:100%;height:100%;">
              <div style="font-size:22px;font-weight:900;letter-spacing:0.12em;color:#fff3c4;text-shadow:0 2px 0 #12171f;">GLYPHKIN</div>
              <div style="display:flex;gap:8px;align-items:flex-end;">
                <img src="./assets/icons/gk_001.webp" alt="Ashkit" class="gk-pixel" style="width:56px;height:56px;" />
                <img src="./assets/icons/gk_004.webp" alt="Flaskit" class="gk-pixel" style="width:62px;height:62px;" />
                <img src="./assets/icons/gk_007.webp" alt="Pebblin" class="gk-pixel" style="width:56px;height:56px;" />
              </div>
              <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;color:#18242e;background:rgba(255,245,214,0.85);padding:4px 10px;border-radius:4px;">HOME-ROW MEADOWS EDITION</div>
            </div>
          </div>
          <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);letter-spacing:0.06em;">
            ${totalSeals} REGIONS · ${totalDex} LEXIDEX · ${MAX_SAVE_SLOTS} SAVE SLOTS
          </div>
        </div>

        <div class="gk-panel gk-crest-panel">
          <div>
            <h1 class="gk-logo-title">GLYPHKIN</h1>
            <div class="gk-logo-sub">The Unbound Archipelago · Typing Monster-Catcher RPG</div>
            <p style="margin:8px 0 0;font-size:13px;line-height:1.45;color:#d6e1ee;">
              Choose your save file, pick your Trainer &amp; starter Glyphkin, cast elemental words without touching the mouse, parry attacks, and capture wild Glyphkin across ${totalSeals} regions or tactical roguelite trails.
            </p>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="gk-mode-section">
              <div class="gk-mode-label">
                <span>OVERWORLD ADVENTURE</span>
                <span class="gk-mono" style="font-size:10px;color:var(--gk-muted);">${occupiedCount}/${MAX_SAVE_SLOTS} Save Slots Used</span>
              </div>
              ${continueHtml}
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="gk-btn ${occupiedCount > 0 ? 'gk-btn-amber' : ''}" style="flex:1;min-width:190px;padding:10px 14px;font-size:13.5px;" data-action="open-save-slots">
                  ${occupiedCount > 0 ? `CHOOSE SAVE FILE (${occupiedCount}/${MAX_SAVE_SLOTS})` : `SAVE SLOTS (0/${MAX_SAVE_SLOTS})`}
                </button>
                <button class="gk-btn ${save ? '' : 'gk-btn-primary'}" style="flex:1;min-width:210px;padding:10px 14px;font-size:13.5px;" data-action="new-adventure">
                  ${escapeHtml(newAdvLabel)}
                </button>
              </div>
            </div>

            <div class="gk-mode-section roguelite">
              <div class="gk-mode-label">
                <span>ROGUELITE EXPEDITION</span>
                <span class="gk-mono" style="font-size:10px;color:#c8b6f2;">Aether · Poise Stagger · Dual Synergy · Relics</span>
              </div>
              ${resumeExpeditionHtml}
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="gk-btn" style="flex:1;min-width:200px;padding:11px 16px;font-size:14px;border-color:#a78bfa;background:linear-gradient(180deg,#44306e 0%,#2b1d4a 100%);color:#f3ecff;" data-action="start-roguelite">
                  ${activeRun ? 'NEW EXPEDITION (SOUL DRAFT)' : 'ROGUELITE EXPEDITION'}
                </button>
                <button class="gk-btn" style="padding:11px 13px;font-size:12.5px;border-color:#63d8ff;background:linear-gradient(180deg,#1a3b52 0%,#122838 100%);color:#dff7ff;" data-action="start-daily-challenge" title="Today's seeded expedition: ${escapeHtml(daily.className)} + ${escapeHtml(daily.starterName)}">
                  📅 DAILY (${escapeHtml(daily.dateKey)})
                </button>
                ${
                  save
                    ? `<button class="gk-btn" style="padding:11px 12px;font-size:12.5px;border-color:#b88a4a;" data-action="open-forge">Forge (${save.inkShards ?? 0} ◆)</button>`
                    : ''
                }
              </div>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="gk-btn" style="flex:1;min-width:165px;padding:9px 14px;font-size:13px;border-color:#63d8ff;background:linear-gradient(180deg,#1a3d56 0%,#12283a 100%);color:#e3f8ff;" data-action="open-multiplayer">
                ${
                  multiplayerClient.isInRoom()
                    ? `🌐 MULTIPLAYER ROOM (${escapeHtml(multiplayerClient.getRoom()?.roomCode ?? '')} · ${multiplayerClient.getRoom()?.peers.length ?? 1}P)`
                    : getBuildNetworkProfile() === 'offline_strict'
                      ? '🔒 OFFLINE (NO CONNECTIONS)'
                      : '🌐 MULTIPLAYER (SAME WI-FI / LAN)'
                }
              </button>
              <button class="gk-btn" style="flex:1;min-width:140px;padding:9px 14px;font-size:13px;" data-action="open-manual">
                Field Manual (Read-Aloud)
              </button>
              <button class="gk-btn" style="padding:9px 14px;font-size:13px;" data-action="open-credits">
                Credits &amp; Licenses
              </button>
              <button class="gk-btn" style="padding:9px 12px;font-size:12.5px;" data-action="toggle-fullscreen">
                ${isFullscreenActive() ? 'Windowed' : 'Fullscreen (F11)'}
              </button>
              ${
                isDesktopRuntime()
                  ? '<button class="gk-btn gk-btn-danger" style="padding:9px 14px;font-size:13px;" data-action="quit-desktop">Quit</button>'
                  : ''
              }
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid rgba(184,138,74,0.35);font-size:12px;color:var(--gk-muted);">
            ${
              mobileSupport.isMobileModeActive()
                ? `<button type="button" class="gk-mobile-mode-pill active" data-action="open-mobile-play">
                    📱 Mobile Play: ON · ${mobileSupport.getState().prefs.keyboardStyle === 'native' ? 'Native OS KB' : 'Glyph KB'} ⚙
                  </button>`
                : mobileSupport.isPhoneOrMobile()
                  ? `<button type="button" class="gk-mobile-mode-pill" data-action="open-mobile-play">
                      📱 Enable Mobile Play Mode
                    </button>`
                  : `<span style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span>
                        <span class="gk-keycap">W</span>
                        <span class="gk-keycap">A</span>
                        <span class="gk-keycap">S</span>
                        <span class="gk-keycap">D</span> Move ·
                        <span class="gk-keycap">SPACE</span> Interact
                      </span>
                      <button type="button" class="gk-mobile-mode-pill" data-action="open-mobile-play" title="Configure or preview touch mobile controls">
                        📱 Mobile Play
                      </button>
                    </span>`
            }
            <span class="gk-mono">100% Standalone · ${MAX_SAVE_SLOTS} Offline Save Slots</span>
          </div>
        </div>
      </div>
    `;
  }

  private renderSaveSlotsView(): string {
    const totalDex = Math.max(560, contentRegistry.listMonsters().length);
    const totalSeals = BIOME_ORDER.length;
    const activeStoreSlotId = saveStore.getActiveSlotId();
    const selectedSummary = this.getSlotSummary(this.selectedSlotId);
    const occupiedCount = this.saveSlots.filter((s) => !s.empty).length;

    const cardsHtml = Array.from({ length: MAX_SAVE_SLOTS }, (_, i) => {
      const slotId = (i + 1) as SaveSlotId;
      const s = this.getSlotSummary(slotId);
      const isSelected = slotId === this.selectedSlotId;
      const isCurrentActive = slotId === activeStoreSlotId && Boolean(s && !s.empty);

      if (!s || s.empty) {
        return `
          <button type="button" class="gk-slot-card empty ${isSelected ? 'selected' : ''}" data-save-slot="${slotId}">
            <span class="gk-slot-num gk-mono">SLOT ${slotId}</span>
            <div style="flex:1;min-width:0;">
              <div style="font-size:13.5px;font-weight:700;color:${isSelected ? '#d6ffe3' : '#9eb1c8'};">+ Empty Save Slot</div>
              <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);margin-top:2px;">
                Click or press ENTER to start a new adventure here
              </div>
            </div>
          </button>
        `;
      }

      const leadDef = s.leadMonsterId ? contentRegistry.getMonster(s.leadMonsterId) : null;
      const charDef = contentRegistry.getCharacter(s.presetId);
      const biomeName = BIOME_METADATA[s.biome]?.name ?? s.biome;
      const relTime = formatRelativeSaveTime(s.updatedAt);

      return `
        <button type="button" class="gk-slot-card ${isSelected ? 'selected' : ''}" data-save-slot="${slotId}">
          <span class="gk-slot-num gk-mono">SLOT ${slotId}</span>
          <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
            <img
              src="${escapeHtml(charDef?.portraitPath || './assets/characters/boy_cobalt_portrait.webp')}"
              alt="${escapeHtml(s.playerName)}"
              class="gk-pixel"
              style="width:34px;height:34px;border-radius:5px;border:1.5px solid #596c84;background:#101722;"
              onerror="this.style.display='none';"
            />
            <img
              src="${escapeHtml(leadDef?.iconUrl || `./assets/icons/${s.leadMonsterId || 'gk_001'}.webp`)}"
              alt="${escapeHtml(leadDef?.name || 'Glyphkin')}"
              class="gk-pixel"
              style="width:36px;height:36px;border-radius:5px;border:1.5px solid #485b74;background:#101722;"
              onerror="this.style.display='none';"
            />
          </div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <div style="font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${escapeHtml(s.playerName)}
                ${isCurrentActive ? '<span class="gk-slot-badge">LAST PLAYED</span>' : ''}
                ${s.hasActiveRun ? '<span class="gk-slot-badge run">♛ RUN</span>' : ''}
              </div>
              <span class="gk-mono" style="font-size:10.5px;color:var(--gk-muted);flex-shrink:0;">${escapeHtml(relTime)}</span>
            </div>
            <div class="gk-mono" style="font-size:11.5px;color:#cde4f7;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${escapeHtml(leadDef?.name ?? s.leadMonsterId ?? 'Glyphkin')} Lv.${s.leadLevel} · ${escapeHtml(biomeName)}
            </div>
            <div class="gk-mono" style="font-size:10.5px;color:var(--gk-muted);margin-top:1px;">
              Lexidex ${s.caughtCount}/${totalDex} · ★ ${s.sealsCount}/${totalSeals} Seals · 🪙 ${s.copperNibs} · ◆ ${s.inkShards}
            </div>
          </div>
        </button>
      `;
    }).join('');

    const isConfirmDelete =
      this.confirmAction?.slotId === this.selectedSlotId && this.confirmAction.kind === 'delete';
    const isConfirmOverwrite =
      this.confirmAction?.slotId === this.selectedSlotId && this.confirmAction.kind === 'overwrite';

    const footerActionsHtml =
      selectedSummary && !selectedSummary.empty
        ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="gk-btn gk-btn-sm" style="border-color:#d9534f;color:${isConfirmDelete ? '#fff' : '#ffb8b5'};background:${isConfirmDelete ? '#8f2424' : '#261820'};" data-action="slot-delete">
              ${isConfirmDelete ? `Confirm Delete Slot ${this.selectedSlotId}?` : `Delete Slot ${this.selectedSlotId}`}
            </button>
            <button type="button" class="gk-btn gk-btn-sm gk-btn-amber" data-action="slot-overwrite">
              ${isConfirmOverwrite ? `Confirm Overwrite Slot ${this.selectedSlotId}?` : `Overwrite with New`}
            </button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${
              selectedSummary.hasActiveRun
                ? `<button type="button" class="gk-btn gk-btn-amber" style="padding:10px 16px;font-size:13.5px;" data-action="slot-resume-run">♛ Resume Expedition</button>`
                : ''
            }
            <button type="button" class="gk-btn gk-btn-primary" style="padding:10px 22px;font-size:14.5px;" data-action="slot-continue">
              Continue Slot ${this.selectedSlotId} (${escapeHtml(selectedSummary.playerName)}) ▸
            </button>
          </div>
        `
        : `
          <div class="gk-mono" style="font-size:12px;color:var(--gk-muted);">
            Slot ${this.selectedSlotId} is empty — ready for a brand-new Explorer!
          </div>
          <button type="button" class="gk-btn gk-btn-primary" style="padding:10px 22px;font-size:14.5px;" data-action="slot-new">
            Start New Adventure in Slot ${this.selectedSlotId} (ENTER) ▸
          </button>
        `;

    return `
      <div class="gk-panel gk-saves-shell">
        <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
        <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <h2 class="gk-modal-title" style="font-size:21px;">CHOOSE SAVE FILE (${occupiedCount}/${MAX_SAVE_SLOTS} SLOTS)</h2>
            <div style="font-size:12px;color:var(--gk-muted);margin-top:2px;">
              Pick any of the ${MAX_SAVE_SLOTS} save slots to continue or start a new adventure · [WASD/Arrows] Move · [1–9, 0] Quick Pick · [ENTER] Launch
            </div>
          </div>
          <button type="button" class="gk-btn gk-btn-sm" data-action="back-main">← Main Menu (ESC)</button>
        </div>

        <div class="gk-saves-grid">${cardsHtml}</div>

        <div class="gk-toggle-bar">${footerActionsHtml}</div>
      </div>
    `;
  }

  private renderTrainerPickerView(): string {
    const boyPresets = contentRegistry.getPlayableTrainersByStyle('boy');
    const girlPresets = contentRegistry.getPlayableTrainersByStyle('girl');
    const boyPreset = contentRegistry.getCharacter(this.selectedBoyPresetId) ?? boyPresets[0];
    const girlPreset = contentRegistry.getCharacter(this.selectedGirlPresetId) ?? girlPresets[0];
    const activePreset = this.selectedStyle === 'girl' ? girlPreset : boyPreset;

    const renderSwatches = (
      list: typeof boyPresets,
      activeId: string,
      baseNum: number
    ) =>
      list
        .map(
          (p, i) => `
          <button type="button" class="gk-tp-swatch ${p.id === activeId ? 'active' : ''}" data-trainer-preset="${p.id}" data-trainer-style="${p.style}">
            <span class="gk-tp-swatch-dot" style="background:${p.swatchHex};"></span>
            <span>[${baseNum + i}] ${escapeHtml(p.name.split(' ')[0])}</span>
          </button>`
        )
        .join('');

    return `
      <div class="gk-panel gk-starter-shell" style="width:min(900px,95vw);">
        <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
        <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <h2 class="gk-modal-title" style="font-size:21px;">STEP 1 OF 3 · CHOOSE YOUR GENDER <span class="gk-slot-badge">SLOT ${this.targetSlotId}</span></h2>
            <div style="font-size:12.5px;color:var(--gk-muted);margin-top:2px;">
              Choose Male or Female Trainer &amp; pick your starter outfit! [A/D] Gender · [1–6] Outfits · [ENTER] Next
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="gk-btn gk-btn-sm" data-action="open-save-slots">Change Slot</button>
            <button type="button" class="gk-btn gk-btn-sm" data-action="back-main">Back</button>
          </div>
        </div>

        <div class="gk-tp-gender-switch" role="radiogroup" aria-label="Choose Your Gender">
          <button
            type="button"
            class="gk-tp-gender-btn male ${this.selectedStyle === 'boy' ? 'active' : ''}"
            data-pick-gender="boy"
            aria-pressed="${this.selectedStyle === 'boy' ? 'true' : 'false'}"
          >
            <span>♂ Male</span>
          </button>
          <button
            type="button"
            class="gk-tp-gender-btn female ${this.selectedStyle === 'girl' ? 'active' : ''}"
            data-pick-gender="girl"
            aria-pressed="${this.selectedStyle === 'girl' ? 'true' : 'false'}"
          >
            <span>♀ Female</span>
          </button>
        </div>

        <div class="gk-tp-gender-grid">
          <div class="gk-tp-card ${this.selectedStyle === 'boy' ? 'selected' : ''}" data-pick-gender="boy">
            <div class="gk-tp-head">
              <strong style="font-size:17px;color:#fff6dc;">♂ Male Trainer</strong>
              <span class="gk-tp-badge">${this.selectedStyle === 'boy' ? '✓ MALE' : 'SELECT MALE'}</span>
            </div>
            <div class="gk-tp-stage">
              <canvas class="gk-tp-canvas" width="96" height="96" data-lpc-canvas="boy"></canvas>
              <img class="gk-tp-portrait" src="${escapeHtml(boyPreset.portraitPath)}" alt="${escapeHtml(boyPreset.name)}" />
            </div>
            <div style="font-size:12.5px;color:#c9d8ea;">
              <strong>${escapeHtml(boyPreset.name)}</strong> — ${escapeHtml(boyPreset.tagline)}
            </div>
            <div class="gk-tp-swatches">${renderSwatches(boyPresets, this.selectedBoyPresetId, 1)}</div>
          </div>

          <div class="gk-tp-card ${this.selectedStyle === 'girl' ? 'selected' : ''}" data-pick-gender="girl">
            <div class="gk-tp-head">
              <strong style="font-size:17px;color:#fff6dc;">♀ Female Trainer</strong>
              <span class="gk-tp-badge">${this.selectedStyle === 'girl' ? '✓ FEMALE' : 'SELECT FEMALE'}</span>
            </div>
            <div class="gk-tp-stage">
              <canvas class="gk-tp-canvas" width="96" height="96" data-lpc-canvas="girl"></canvas>
              <img class="gk-tp-portrait" src="${escapeHtml(girlPreset.portraitPath)}" alt="${escapeHtml(girlPreset.name)}" />
            </div>
            <div style="font-size:12.5px;color:#c9d8ea;">
              <strong>${escapeHtml(girlPreset.name)}</strong> — ${escapeHtml(girlPreset.tagline)}
            </div>
            <div class="gk-tp-swatches">${renderSwatches(girlPresets, this.selectedGirlPresetId, 4)}</div>
          </div>
        </div>

        <div class="gk-toggle-bar">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <label style="font-size:12.5px;font-weight:800;color:#dce6f2;display:inline-flex;align-items:center;gap:8px;">
              <span>Trainer Name:</span>
              <input type="text" class="gk-tp-name-input" maxlength="18" value="${escapeHtml(this.playerDisplayName)}" id="gk-trainer-name-input" placeholder="Explorer" />
            </label>
            <button type="button" class="gk-btn gk-btn-sm" data-action="toggle-trainer-pose">
              Preview: ${this.trainerPreviewAction === 'walk' ? 'Walk Cycle' : this.trainerPreviewAction === 'prism_throw' ? 'Prism Throw' : 'Victory Cheer'}
            </button>
          </div>
          <button type="button" class="gk-btn gk-btn-primary" style="padding:10px 22px;font-size:14.5px;" data-action="next-starter">
            Next: Pick Starter as ${this.selectedStyle === 'girl' ? '♀' : '♂'} ${escapeHtml(activePreset.name)} (ENTER) ▸
          </button>
        </div>
      </div>
    `;
  }

  private renderStarterView(): string {
    const starters = this.getStarters();
    const selectedDef =
      starters.find((s) => s.id === this.selectedStarterId) ?? starters[0];
    const trainerPreset = contentRegistry.getCharacter(this.getSelectedTrainerPresetId());

    const cardsHtml = starters
      .map((s, idx) => {
        const isSelected = s.id === this.selectedStarterId;
        const pill = ELEMENT_PILL[s.element] ?? ELEMENT_PILL.Ember;
        const stats: Array<[string, number]> = [
          ['HP', s.baseStats.hp],
          ['ATK', s.baseStats.atk],
          ['DEF', s.baseStats.def],
          ['SPD', s.baseStats.spd],
        ];

        return `
          <div
            class="gk-starter-card ${isSelected ? 'selected' : ''}"
            data-starter-card="${escapeHtml(s.id)}"
            role="button"
            tabindex="0"
          >
            <div style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:4px;">
              <span class="gk-mono" style="font-size:10.5px;color:var(--gk-muted);">[${idx + 1}] #${String(
                s.dexNumber
              ).padStart(3, '0')}</span>
              <span class="gk-el-badge" style="padding:2px 6px;font-size:10px;background:${pill.bg};border-color:${pill.border};color:${pill.text};">${escapeHtml(
          s.element
        )}</span>
              <span class="gk-keycap" style="min-width:21px;height:21px;font-size:10.5px;" title="Home-Row Anchor Key">${escapeHtml(
                s.glyph
              )}</span>
            </div>

            <div class="gk-starter-stage">
              <canvas
                class="gk-starter-canvas"
                width="64"
                height="64"
                data-starter-canvas="${escapeHtml(s.id)}"
              ></canvas>
            </div>

            <div>
              <div style="font-size:15.5px;font-weight:800;letter-spacing:0.03em;">${escapeHtml(
                s.name
              )}</div>
              <div class="gk-mono" style="font-size:10.5px;color:var(--gk-brass-light);">[${escapeHtml(
                s.glyph
              )}] "${escapeHtml(s.baseWord)}"</div>
            </div>

            <p style="margin:0;font-size:11px;line-height:1.35;color:#cad8e8;min-height:42px;">
              ${escapeHtml(s.description)}
            </p>

            <div style="width:100%;display:flex;flex-direction:column;gap:3px;margin-top:auto;">
              ${stats
                .map(
                  ([lbl, val]) => `
                  <div class="gk-stat-row" style="font-size:10.5px;grid-template-columns:28px 1fr 24px;gap:5px;">
                    <span class="gk-mono" style="text-align:left;color:var(--gk-muted);">${lbl}</span>
                    <div class="gk-stat-bar-bg" style="height:6px;">
                      <div class="gk-stat-bar-fill" style="width:${Math.min(
                        100,
                        Math.round((val / 80) * 100)
                      )}%;"></div>
                    </div>
                    <span class="gk-mono" style="text-align:right;font-weight:700;">${val}</span>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="gk-panel gk-starter-shell">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <h2 class="gk-modal-title" style="font-size:20px;">STEP 2 OF 3 · CHOOSE YOUR STARTER GLYPHKIN <span class="gk-slot-badge">SLOT ${this.targetSlotId}</span></h2>
            <div style="font-size:12px;color:var(--gk-muted);margin-top:2px;">
              5 Home-Row Starters for ${escapeHtml(this.playerDisplayName.trim() || 'Explorer')} (${escapeHtml(trainerPreset?.name ?? 'Explorer')}) · [1–5] or Click · [ENTER] Next: Difficulty
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="gk-tp-duo-stage" title="Live Explorer + Starter Duo Preview">
              <canvas width="180" height="92" style="width:180px;height:92px;image-rendering:pixelated;" data-lpc-duo-canvas="1"></canvas>
            </div>
            <button class="gk-btn gk-btn-sm" data-action="back-trainer">← Change Trainer</button>
          </div>
        </div>

        <div class="gk-starter-grid">${cardsHtml}</div>

        <div class="gk-toggle-bar">
          <div style="display:flex;flex-direction:column;gap:2px;">
            <div data-starter-summary style="font-size:13.5px;font-weight:800;color:#fff4cf;">
              Selected: ${escapeHtml(selectedDef?.name ?? 'Ashkit')} (${escapeHtml(selectedDef?.element ?? 'Ember')} · [${escapeHtml(selectedDef?.glyph ?? 'A')}] "${escapeHtml(selectedDef?.baseWord ?? 'ash')}")
            </div>
            <div style="font-size:11.5px;color:var(--gk-muted);">
              Next step: Pick one of 3 difficulty presets or customize all game settings.
            </div>
          </div>

          <button type="button" class="gk-btn gk-btn-primary" style="padding:10px 22px;font-size:14.5px;" data-action="next-difficulty">
            Next: Choose Difficulty for ${escapeHtml(selectedDef?.name ?? 'Ashkit')} (ENTER) ▸
          </button>
        </div>
      </div>
    `;
  }

  private renderDifficultyView(): string {
    const starters = this.getStarters();
    const selectedDef =
      starters.find((s) => s.id === this.selectedStarterId) ?? starters[0];
    const trainerPreset = contentRegistry.getCharacter(this.getSelectedTrainerPresetId());
    const s = this.onboardingSettings;
    const detected = detectDifficultyPreset(s);
    const hasPersonalTweaks = hasCustomPersonalPreferences(s);
    const catchLabel =
      s.catchMode === 'relaxed'
        ? 'Catch: Relaxed'
        : s.catchMode === 'hard'
          ? 'Catch: Hard'
          : 'Catch: Standard %';
    const shakeLabel =
      s.screenShake === 'full' ? 'Shake: Full' : s.screenShake === 'off' ? 'Shake: Off' : 'Shake: Subtle';
    const beginLabel =
      this.pendingModeAfterStarter === 'roguelite'
        ? `Select ${escapeHtml(selectedDef?.name ?? 'Ashkit')} for Expedition (ENTER) ▸`
        : `Begin Adventure with ${escapeHtml(selectedDef?.name ?? 'Ashkit')} (ENTER) ▸`;

    if (this.customizeSettingsOpen) {
      const volPct = Math.round((s.masterVolume ?? 0.75) * 100);
      const musicPct = Math.round((s.musicVolume ?? 0.85) * 100);
      const sfxPct = Math.round((s.sfxVolume ?? 0.9) * 100);
      const voicePct = Math.round((s.voiceVolume ?? 0.95) * 100);
      const voiceOn = s.voiceNarration !== false;
      const tempoVal = Number((s.tempoScale ?? 1.0).toFixed(2));
      const statusBadge =
        detected === 'custom'
          ? '<span class="gk-slot-badge run">✦ CUSTOM SETTINGS</span>'
          : `<span class="gk-slot-badge">${escapeHtml(DIFFICULTY_PRESETS[detected].name.toUpperCase())}</span>`;

      return `
        <div class="gk-panel gk-starter-shell" style="width:min(1040px,96vw);">
          <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
          <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <h2 class="gk-modal-title" style="font-size:20px;">
                STEP 3 OF 3 · CUSTOMIZE ALL SETTINGS ${statusBadge}
              </h2>
              <div style="font-size:12px;color:var(--gk-muted);margin-top:2px;">
                Fine-tune every gameplay, typing, comfort, and audio option for ${escapeHtml(this.playerDisplayName.trim() || 'Explorer')} &amp; ${escapeHtml(selectedDef?.name ?? 'Ashkit')}.
              </div>
            </div>
            <button type="button" class="gk-btn gk-btn-sm" data-action="close-customize-settings">
              ← Back to 3 Difficulty Presets (ESC)
            </button>
          </div>

          <div class="gk-anytime-note" data-testid="customize-change-anytime-note">
            <span style="font-size:15px;flex-shrink:0;">ℹ</span>
            <span>
              <strong>Change any time:</strong> Every setting here can be changed later at any point during your adventure in the <strong>Scribe Menu (<span class="gk-mono">[ESC] → Settings</span>)</strong>.
            </span>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#17212e;border:1.5px solid #42556d;border-radius:7px;padding:8px 12px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="gk-mono" style="font-size:11px;color:var(--gk-brass-light);font-weight:800;">START FROM PRESET:</span>
              ${DIFFICULTY_PRESET_ORDER.map((pid) => {
                const p = DIFFICULTY_PRESETS[pid];
                const isActive = detected === pid;
                return `
                  <button
                    type="button"
                    class="gk-btn gk-btn-sm ${isActive ? 'gk-btn-primary' : ''}"
                    data-difficulty-preset="${pid}"
                  >
                    ${isActive ? '✓ ' : ''}${escapeHtml(p.name)}
                  </button>
                `;
              }).join('')}
            </div>
            <button type="button" class="gk-btn gk-btn-sm" data-action="reset-onboarding-settings">
              Reset All Defaults
            </button>
          </div>

          <div class="gk-customize-scroll" data-testid="onboarding-customize-panel">
            <div class="gk-custom-section">
              <h3 class="gk-custom-section-title">Typing &amp; Battle Pacing</h3>
              <label class="gk-custom-row" style="cursor:pointer;">
                <div>
                  <div style="font-weight:700;font-size:13px;">Cozy Mode</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">Pauses the enemy ATB timer for relaxed, pressure-free turn-based typing.</div>
                </div>
                <input type="checkbox" data-onboard-setting="cozyMode" ${s.cozyMode ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
              </label>
              <label class="gk-custom-row" style="cursor:pointer;">
                <div>
                  <div style="font-weight:700;font-size:13px;">Veteran Mode</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">Unlocks full-dictionary multi-row words and all regions right away.</div>
                </div>
                <input type="checkbox" data-onboard-setting="veteranMode" ${s.veteranMode ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
              </label>
              <label class="gk-custom-row" style="cursor:pointer;">
                <div>
                  <div style="font-weight:700;font-size:13px;">Auto-Heal &amp; Revive After Battle</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">OFF: HP &amp; faints persist between battles (heal with Potions &amp; Dojo Clinic). ON: Full auto-heal after battles &amp; free Dojo healing.</div>
                </div>
                <input type="checkbox" data-onboard-setting="autoHealAfterBattle" ${s.autoHealAfterBattle ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
              </label>
              <label class="gk-custom-row" style="cursor:pointer;">
                <div>
                  <div style="font-weight:700;font-size:13px;">Adaptive Tempo</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">Automatically scales enemy combat speed to match your rolling WPM.</div>
                </div>
                <input type="checkbox" data-onboard-setting="adaptiveTempo" ${s.adaptiveTempo ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
              </label>
              <label class="gk-custom-row" style="cursor:pointer;">
                <div>
                  <div style="font-weight:700;font-size:13px;">Finger-Posture Hesitation Hints</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">Gently shows which home-row finger reaches the target key after hesitation or repeated typos.</div>
                </div>
                <input type="checkbox" data-onboard-setting="fingerGuideHints" ${s.fingerGuideHints !== false ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
              </label>
              <div class="gk-custom-row">
                <div>
                  <div style="font-weight:700;font-size:13px;">Battle Tempo Speed</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">
                    Multiplier for enemy attack speed &amp; parry pace: <strong id="gk-onboard-tempo-label" class="gk-mono" style="color:var(--gk-brass-light);">${tempoVal.toFixed(2)}×</strong> (0.50× calm · 1.00× balanced · 2.00× turbo)
                  </div>
                </div>
                <input type="range" min="50" max="200" step="5" value="${Math.round(tempoVal * 100)}" data-onboard-setting="tempoScale" style="width:160px;accent-color:var(--gk-brass-light);" />
              </div>
            </div>

            <div class="gk-custom-section">
              <h3 class="gk-custom-section-title">Soul-Binding Catch Mode</h3>
              <div class="gk-custom-cards-3">
                ${(
                  [
                    {
                      id: 'chance',
                      title: 'Standard · Chance %',
                      desc: 'Timed chant where typos & timer misses still roll a % catch chance. Perfect words boost odds up to 100%!',
                    },
                    {
                      id: 'relaxed',
                      title: 'Relaxed · No Timer',
                      desc: 'No countdown ring at all. Type all 3 Soul-Binding words at your own pace to catch every time.',
                    },
                    {
                      id: 'hard',
                      title: 'Hard · Timed & Perfect',
                      desc: 'Strict countdown timer with 0 typos allowed. Any typo or timeout breaks the Soul-Binding ring.',
                    },
                  ] as const
                )
                  .map((opt) => {
                    const active = (s.catchMode ?? 'chance') === opt.id;
                    return `
                      <button type="button" class="gk-custom-opt-btn ${active ? 'active' : ''}" data-onboard-catch="${opt.id}">
                        <div style="font-size:12.5px;font-weight:800;color:${active ? 'var(--gk-emerald)' : 'var(--gk-ivory)'};margin-bottom:3px;">
                          ${active ? '● ' : '○ '}${opt.title}
                        </div>
                        <div style="font-size:11px;line-height:1.35;color:#bfd0e2;">${opt.desc}</div>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div class="gk-custom-section">
              <h3 class="gk-custom-section-title">Screen Shake &amp; Impact Comfort</h3>
              <div class="gk-custom-cards-3">
                ${(
                  [
                    {
                      id: 'full',
                      title: 'Full',
                      desc: 'Punchy arcade camera thump & hit-stop recoil.',
                    },
                    {
                      id: 'subtle',
                      title: 'Subtle (Default)',
                      desc: 'Gentle kid-friendly motion with full particle VFX.',
                    },
                    {
                      id: 'off',
                      title: 'Off',
                      desc: 'Zero camera shake for maximum visual steadiness.',
                    },
                  ] as const
                )
                  .map((opt) => {
                    const active = (s.screenShake ?? 'subtle') === opt.id;
                    return `
                      <button type="button" class="gk-custom-opt-btn ${active ? 'active' : ''}" data-onboard-shake="${opt.id}">
                        <div style="font-size:12.5px;font-weight:800;color:${active ? 'var(--gk-emerald)' : 'var(--gk-ivory)'};margin-bottom:3px;">
                          ${active ? '● ' : '○ '}${opt.title}
                        </div>
                        <div style="font-size:11px;line-height:1.3;color:#bfd0e2;">${opt.desc}</div>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div class="gk-custom-section">
              <h3 class="gk-custom-section-title">Audio &amp; Voice Narration</h3>
              <div class="gk-custom-row">
                <div>
                  <div style="font-weight:700;font-size:13px;">Master Volume</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">Overall output: <span id="gk-onboard-vol-label" class="gk-mono">${volPct}%</span></div>
                </div>
                <div style="display:flex;align-items:center;gap:10px;">
                  <input type="range" min="0" max="100" value="${volPct}" data-onboard-setting="masterVolume" style="width:130px;accent-color:var(--gk-brass-light);" />
                  <button type="button" class="gk-btn gk-btn-sm ${s.muted ? 'gk-btn-danger' : ''}" data-action="onboard-toggle-mute">
                    ${s.muted ? 'Unmute' : 'Mute'}
                  </button>
                </div>
              </div>
              <div class="gk-custom-row">
                <div>
                  <div style="font-weight:700;font-size:13px;">Music · SFX · Character Voice Mix</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">
                    Music <span id="gk-onboard-music-label" class="gk-mono">${musicPct}%</span> ·
                    SFX <span id="gk-onboard-sfx-label" class="gk-mono">${sfxPct}%</span> ·
                    Voice <span id="gk-onboard-voice-label" class="gk-mono">${voicePct}%</span>
                  </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                  <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#bfd0e2;">
                    Music
                    <input type="range" min="0" max="100" value="${musicPct}" data-onboard-setting="musicVolume" style="width:76px;accent-color:#63d8ff;" />
                  </label>
                  <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#bfd0e2;">
                    SFX
                    <input type="range" min="0" max="100" value="${sfxPct}" data-onboard-setting="sfxVolume" style="width:76px;accent-color:var(--gk-emerald);" />
                  </label>
                  <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#bfd0e2;">
                    Voice
                    <input type="range" min="0" max="100" value="${voicePct}" data-onboard-setting="voiceVolume" style="width:76px;accent-color:#f472b6;" />
                  </label>
                </div>
              </div>
              <label class="gk-custom-row" style="cursor:pointer;">
                <div>
                  <div style="font-weight:700;font-size:13px;">Character Voice Narration (Read-Aloud)</div>
                  <div style="font-size:11.5px;color:var(--gk-muted);">Spoken character voices for cutscenes, Scribe Masters, Trainers, NPCs &amp; Field Manual.</div>
                </div>
                <input type="checkbox" data-onboard-setting="voiceNarration" ${voiceOn ? 'checked' : ''} style="width:18px;height:18px;accent-color:#f472b6;" />
              </label>
            </div>
          </div>

          <div class="gk-toggle-bar">
            <button type="button" class="gk-btn gk-btn-sm" data-action="close-customize-settings">
              ← Done &amp; Back to Presets (ESC)
            </button>
            <button type="button" class="gk-btn gk-btn-primary" style="padding:10px 22px;font-size:14.5px;" data-action="begin-adventure">
              ${beginLabel}
            </button>
          </div>
        </div>
      `;
    }

    const presetCardsHtml = DIFFICULTY_PRESET_ORDER.map((pid) => {
      const p = DIFFICULTY_PRESETS[pid];
      const isSelected = detected === pid;
      return `
        <button
          type="button"
          class="gk-diff-card ${isSelected ? 'selected' : ''}"
          data-difficulty-preset="${pid}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
        >
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span class="gk-mono" style="font-size:11px;color:var(--gk-muted);">[${p.hotkey}] PRESET</span>
            <span class="gk-diff-badge" style="color:${isSelected ? 'var(--gk-emerald)' : p.accentHex};">
              ${isSelected ? '✓ SELECTED' : escapeHtml(p.badge ?? p.shortLabel)}
            </span>
          </div>

          <div>
            <div style="font-size:17px;font-weight:900;color:#fff6dc;letter-spacing:0.02em;">
              ${escapeHtml(p.name)}
            </div>
            <div style="font-size:12px;line-height:1.38;color:#c7d8ea;margin-top:3px;">
              ${escapeHtml(p.tagline)}
            </div>
          </div>

          <ul class="gk-diff-highlights">
            ${p.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>

          <div style="margin-top:auto;padding-top:7px;border-top:1px solid rgba(120,148,180,0.28);font-size:11px;color:${p.accentHex};font-weight:700;">
            ${escapeHtml(p.audience)}
          </div>
        </button>
      `;
    }).join('');

    const activeSummaryTitle =
      detected === 'custom'
        ? '✦ Custom Difficulty Settings Active'
        : `Active Preset: ${DIFFICULTY_PRESETS[detected].name}${hasPersonalTweaks ? ' + Custom Preferences' : ''}`;

    return `
      <div class="gk-panel gk-starter-shell" style="width:min(1040px,96vw);">
        <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
        <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <h2 class="gk-modal-title" style="font-size:20px;">STEP 3 OF 3 · CHOOSE YOUR DIFFICULTY <span class="gk-slot-badge">SLOT ${this.targetSlotId}</span></h2>
            <div style="font-size:12px;color:var(--gk-muted);margin-top:2px;">
              For ${escapeHtml(this.playerDisplayName.trim() || 'Explorer')} (${escapeHtml(trainerPreset?.name ?? 'Explorer')}) &amp; ${escapeHtml(selectedDef?.name ?? 'Ashkit')} · [1–3] Pick Preset · [C] Customize · [ENTER] Begin
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="gk-tp-duo-stage" title="Live Explorer + Starter Duo Preview">
              <canvas width="180" height="92" style="width:180px;height:92px;image-rendering:pixelated;" data-lpc-duo-canvas="1"></canvas>
            </div>
            <button type="button" class="gk-btn gk-btn-sm" data-action="back-starter">← Change Starter</button>
          </div>
        </div>

        <div class="gk-diff-grid" data-testid="difficulty-preset-grid">
          ${presetCardsHtml}
        </div>

        <div class="gk-customize-bar">
          <div style="display:flex;flex-direction:column;gap:5px;flex:1;min-width:240px;">
            <div style="font-size:13px;font-weight:800;color:${detected === 'custom' ? '#ffe082' : '#e6f5ea'};">
              ${escapeHtml(activeSummaryTitle)}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <span class="gk-setting-chip gk-mono">${escapeHtml(catchLabel)}</span>
              <span class="gk-setting-chip gk-mono">Tempo ${Number(s.tempoScale ?? 1).toFixed(2)}×</span>
              <span class="gk-setting-chip gk-mono">${s.autoHealAfterBattle ? 'Auto-Heal ON' : 'Tactical Heal'}</span>
              <span class="gk-setting-chip gk-mono">${s.fingerGuideHints !== false ? 'Finger Hints ON' : 'Finger Hints OFF'}</span>
              <span class="gk-setting-chip gk-mono">${escapeHtml(shakeLabel)}</span>
              <span class="gk-setting-chip gk-mono">${s.muted ? 'Audio Muted' : `Voice ${s.voiceNarration === false ? 'OFF' : 'ON'}`}</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${
              detected === 'custom' || hasPersonalTweaks
                ? `<button type="button" class="gk-btn gk-btn-sm" data-action="reset-onboarding-settings">Reset Defaults</button>`
                : ''
            }
            <button
              type="button"
              class="gk-btn gk-btn-amber"
              style="padding:9px 15px;font-size:13.5px;"
              data-action="open-customize-settings"
            >
              ⚙ Customize All Settings [C]
            </button>
          </div>
        </div>

        <div class="gk-anytime-note" data-testid="difficulty-change-anytime-note">
          <span style="font-size:16px;flex-shrink:0;">ℹ</span>
          <span>
            <strong>No pressure — these settings may be changed at any time!</strong> Open the <strong>Scribe Menu (<span class="gk-mono">[ESC] → Settings</span>)</strong> whenever you want to switch difficulty presets or tweak any setting.
          </span>
        </div>

        <div class="gk-toggle-bar">
          <button type="button" class="gk-btn gk-btn-sm" data-action="back-starter">
            ← Back to Starter (ESC)
          </button>
          <button type="button" class="gk-btn gk-btn-primary" style="padding:10px 22px;font-size:15px;" data-action="begin-adventure">
            ${beginLabel}
          </button>
        </div>
      </div>
    `;
  }

  private renderManualModal(): string {
    if (!this.manualOpen) return '';
    const page = this.manualPages[this.manualPageIdx] ?? FALLBACK_MANUAL_PAGES[0];
    const isFirst = this.manualPageIdx <= 0;
    const isLast = this.manualPageIdx >= this.manualPages.length - 1;

    return `
      <div class="gk-modal-backdrop" data-action="manual-backdrop">
        <div class="gk-panel gk-modal-compact" style="gap:14px;">
          <div class="gk-modal-header" style="margin-bottom:0;">
            <div>
              <h2 class="gk-modal-title">SCRIBE FIELD MANUAL</h2>
              <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);">
                Page ${this.manualPageIdx + 1} of ${this.manualPages.length}
              </div>
            </div>
            <button class="gk-btn gk-btn-sm" data-action="manual-close">Close</button>
          </div>

          <div style="background:#182331;border:1px solid #445a73;border-radius:7px;padding:14px 16px;">
            <h3 style="margin:0 0 8px;font-size:17px;color:var(--gk-emerald);">${escapeHtml(
              page.title
            )}</h3>
            <p style="margin:0;font-size:14px;line-height:1.6;color:var(--gk-ivory);">${escapeHtml(
              page.body
            )}</p>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;">
              <button class="gk-btn gk-btn-sm gk-btn-amber" data-action="manual-play-vo">Read Aloud</button>
              <button class="gk-btn gk-btn-sm" data-action="manual-stop-vo">Stop Audio</button>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="gk-btn gk-btn-sm" data-action="manual-prev" ${
                isFirst ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''
              }>Prev</button>
              <button class="gk-btn gk-btn-sm gk-btn-primary" data-action="manual-next" ${
                isLast ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''
              }>Next</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderDom(): void {
    if (!this.overlayEl || this.cleanedUp) return;
    const prevCustomizeScroll =
      this.overlayEl.querySelector<HTMLElement>('.gk-customize-scroll')?.scrollTop ?? 0;
    this.stopLpcPreviewAnimators();

    const mainHtml =
      this.viewMode === 'main'
        ? this.renderMainView()
        : this.viewMode === 'saves'
          ? this.renderSaveSlotsView()
          : this.viewMode === 'trainer'
            ? this.renderTrainerPickerView()
            : this.viewMode === 'starter'
              ? this.renderStarterView()
              : this.renderDifficultyView();

    this.overlayEl.innerHTML = mainHtml + this.renderManualModal();

    if (this.viewMode === 'difficulty' && this.customizeSettingsOpen && prevCustomizeScroll > 0) {
      const nextCustomizeScroll = this.overlayEl.querySelector<HTMLElement>('.gk-customize-scroll');
      if (nextCustomizeScroll) nextCustomizeScroll.scrollTop = prevCustomizeScroll;
    }

    if (this.viewMode === 'main') {
      this.stopStarterCanvasTimer();
      this.overlayEl.querySelector('[data-action="resume-expedition"]')?.addEventListener('click', () => {
        void this.resumeExpedition();
      });
      this.overlayEl.querySelector('[data-action="continue"]')?.addEventListener('click', () => {
        void this.continueAdventure();
      });
      this.overlayEl.querySelector('[data-action="open-save-slots"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        this.confirmAction = null;
        this.viewMode = 'saves';
        this.renderDom();
      });
      this.overlayEl
        .querySelectorAll('[data-action="new-adventure"]')
        .forEach((btn) =>
          btn.addEventListener('click', () => {
            const firstEmpty = this.saveSlots.find((s) => s.empty)?.slotId ?? null;
            if (firstEmpty === null && this.saveSlots.length >= MAX_SAVE_SLOTS) {
              // All 10 slots full -> let the user pick which slot to overwrite
              soundManager.playSfx('ui_click');
              this.confirmAction = null;
              this.viewMode = 'saves';
              this.renderDom();
              return;
            }
            this.startNewAdventureInSlot(firstEmpty ?? 1, 'overworld');
          })
        );
      this.overlayEl.querySelectorAll('[data-action="start-roguelite"]').forEach((btn) =>
        btn.addEventListener('click', () => {
          this.startRogueliteFlow();
        })
      );
      this.overlayEl.querySelector('[data-action="start-daily-challenge"]')?.addEventListener('click', () => {
        void this.startDailyChallengeFlow();
      });
      this.overlayEl.querySelector('[data-action="open-forge"]')?.addEventListener('click', () => {
        if (!this.existingSave) return;
        soundManager.playSfx('ui_click');
        void saveStore.setActiveSlot(this.selectedSlotId);
        if (this.activeOverlay) {
          this.activeOverlay.close();
          this.activeOverlay = null;
        }
        this.activeOverlay = openSanctuaryForgeOverlay({
          save: this.existingSave,
          onClose: () => {
            this.activeOverlay = null;
            void this.refreshSaveSlots(false);
          },
          onSaveChanged: (updated) => {
            this.existingSave = updated;
          },
        });
      });
      this.overlayEl.querySelector('[data-action="open-manual"]')?.addEventListener('click', () => {
        void this.openManual();
      });
      this.overlayEl.querySelector('[data-action="open-credits"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        if (this.activeOverlay) {
          this.activeOverlay.close();
          this.activeOverlay = null;
        }
        this.activeOverlay = openCreditsModal(() => {
          this.activeOverlay = null;
        });
      });
      this.overlayEl.querySelectorAll<HTMLElement>('[data-mobile-tab]').forEach((tabBtn) => {
        tabBtn.addEventListener('click', () => {
          const nextTab = tabBtn.dataset.mobileTab === 'roguelite' ? 'roguelite' : 'overworld';
          if (this.mobileTitleTab !== nextTab) {
            this.mobileTitleTab = nextTab;
            soundManager.playSfx('ui_click');
            this.renderDom();
          }
        });
      });
      this.overlayEl.querySelectorAll('[data-action="open-mobile-play"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          openMobilePlayModal({
            isOffer: false,
            onDone: () => {
              if (!this.cleanedUp) this.renderDom();
            },
          });
        });
      });
      this.overlayEl.querySelector('[data-action="open-multiplayer"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        const activeSave = this.existingSave ?? saveStore.getCachedSave();
        this.activeOverlay?.close();
        this.activeOverlay = openMultiplayerLobbyModal({
          save: activeSave,
          onEnterOverworld: () => {
            if (activeSave) {
              void this.activateAndContinueSlot(this.selectedSlotId);
            }
          },
          onStartCoopExpedition: () => {
            if (!activeSave) return;
            const run = createExpeditionRun(activeSave, {
              scribeClass: activeSave.activeScribeClass ?? 'ember_cantor',
              starterIds: activeSave.party.slice(0, 3).map((m) => m.monsterId),
            });
            activeSave.activeRunSnapshot = run;
            void saveStore.save(activeSave);
            multiplayerClient.startCoopExpedition(run);
            this.scene.start('TrailMapScene', { run });
          },
          onClose: () => {
            this.activeOverlay = null;
            if (!this.cleanedUp) this.renderDom();
          },
        });
      });
      this.overlayEl.querySelector('[data-action="toggle-fullscreen"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        void toggleFullscreen().then(() => {
          if (!this.cleanedUp) this.renderDom();
        });
      });
      this.overlayEl.querySelector('[data-action="quit-desktop"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        void quitDesktopApp();
      });
    } else if (this.viewMode === 'saves') {
      this.stopStarterCanvasTimer();
      this.overlayEl.querySelector('[data-action="back-main"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        this.confirmAction = null;
        this.viewMode = 'main';
        this.renderDom();
      });
      this.overlayEl.querySelectorAll<HTMLElement>('[data-save-slot]').forEach((card) => {
        const slotId = normalizeSaveSlotId(card.dataset.saveSlot);
        card.addEventListener('click', () => {
          this.selectSaveSlot(slotId);
        });
        card.addEventListener('dblclick', () => {
          this.selectedSlotId = slotId;
          const summary = this.getSlotSummary(slotId);
          if (summary && !summary.empty) {
            void this.activateAndContinueSlot(slotId);
          } else {
            this.startNewAdventureInSlot(slotId, 'overworld');
          }
        });
      });
      this.overlayEl.querySelector('[data-action="slot-continue"]')?.addEventListener('click', () => {
        void this.activateAndContinueSlot(this.selectedSlotId);
      });
      this.overlayEl.querySelector('[data-action="slot-resume-run"]')?.addEventListener('click', () => {
        void this.activateAndResumeExpeditionSlot(this.selectedSlotId);
      });
      this.overlayEl.querySelector('[data-action="slot-new"]')?.addEventListener('click', () => {
        this.startNewAdventureInSlot(this.selectedSlotId, 'overworld');
      });
      this.overlayEl.querySelector('[data-action="slot-overwrite"]')?.addEventListener('click', () => {
        if (this.confirmAction?.slotId === this.selectedSlotId && this.confirmAction.kind === 'overwrite') {
          this.startNewAdventureInSlot(this.selectedSlotId, 'overworld');
        } else {
          this.confirmAction = { slotId: this.selectedSlotId, kind: 'overwrite' };
          soundManager.playSfx('ui_click');
          this.renderDom();
        }
      });
      this.overlayEl.querySelector('[data-action="slot-delete"]')?.addEventListener('click', () => {
        if (this.confirmAction?.slotId === this.selectedSlotId && this.confirmAction.kind === 'delete') {
          void this.deleteSelectedSlot(this.selectedSlotId);
        } else {
          this.confirmAction = { slotId: this.selectedSlotId, kind: 'delete' };
          soundManager.playSfx('ui_click');
          this.renderDom();
        }
      });
    } else if (this.viewMode === 'trainer') {
      this.stopStarterCanvasTimer();
      this.overlayEl.querySelector('[data-action="open-save-slots"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        this.confirmAction = null;
        this.viewMode = 'saves';
        this.renderDom();
      });
      const boyC = this.overlayEl.querySelector<HTMLCanvasElement>('[data-lpc-canvas="boy"]');
      const girlC = this.overlayEl.querySelector<HTMLCanvasElement>('[data-lpc-canvas="girl"]');
      if (boyC) {
        this.lpcPreviewStops.push(
          startLpcCanvasPreview({
            canvas: boyC,
            getCharId: () => this.selectedBoyPresetId,
            getAction: () => this.trainerPreviewAction,
          })
        );
      }
      if (girlC) {
        this.lpcPreviewStops.push(
          startLpcCanvasPreview({
            canvas: girlC,
            getCharId: () => this.selectedGirlPresetId,
            getAction: () => this.trainerPreviewAction,
          })
        );
      }
      this.overlayEl.querySelector('[data-action="back-main"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        this.viewMode = 'main';
        this.renderDom();
      });
      this.overlayEl.querySelectorAll<HTMLElement>('[data-pick-gender]').forEach((card) => {
        card.addEventListener('click', (ev) => {
          if ((ev.target as HTMLElement).closest('[data-trainer-preset]')) return;
          const st = card.dataset.pickGender as TrainerGenderStyle;
          if (st === 'boy' || st === 'girl') {
            this.selectedStyle = st;
            soundManager.playSfx('ui_click');
            this.renderDom();
          }
        });
      });
      this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-trainer-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.dataset.trainerPreset;
          const st = btn.dataset.trainerStyle as TrainerGenderStyle;
          if (pid && (st === 'boy' || st === 'girl')) {
            this.selectedStyle = st;
            if (st === 'boy') this.selectedBoyPresetId = pid;
            else this.selectedGirlPresetId = pid;
            soundManager.playSfx('ui_click');
            this.renderDom();
          }
        });
      });
      this.overlayEl.querySelector<HTMLInputElement>('#gk-trainer-name-input')?.addEventListener('input', (e) => {
        this.playerDisplayName = (e.target as HTMLInputElement).value;
      });
      this.overlayEl.querySelector('[data-action="toggle-trainer-pose"]')?.addEventListener('click', () => {
        this.trainerPreviewAction =
          this.trainerPreviewAction === 'walk'
            ? 'prism_throw'
            : this.trainerPreviewAction === 'prism_throw'
              ? 'victory_emote'
              : 'walk';
        soundManager.playSfx('ui_click');
        this.renderDom();
      });
      this.overlayEl.querySelector('[data-action="next-starter"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        this.viewMode = 'starter';
        this.renderDom();
        const def = contentRegistry.getMonster(this.selectedStarterId);
        soundManager.playCry(this.selectedStarterId, def?.cryUrl);
      });
    } else if (this.viewMode === 'starter') {
      this.hydrateStarterCanvases();
      const duoC = this.overlayEl.querySelector<HTMLCanvasElement>('[data-lpc-duo-canvas="1"]');
      if (duoC) {
        this.lpcPreviewStops.push(
          startLpcCanvasPreview({
            canvas: duoC,
            getCharId: () => this.getSelectedTrainerPresetId(),
            getAction: () => 'walk',
            getPartnerMonsterId: () => this.selectedStarterId,
          })
        );
      }
      this.overlayEl.querySelector('[data-action="back-trainer"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        this.viewMode = 'trainer';
        this.stopStarterCanvasTimer();
        this.renderDom();
      });

      this.overlayEl.querySelectorAll<HTMLElement>('[data-starter-card]').forEach((card) => {
        const id = card.dataset.starterCard;
        if (!id) return;
        card.addEventListener('click', () => this.selectStarter(id));
        card.addEventListener('dblclick', () => {
          this.selectedStarterId = id;
          soundManager.playSfx('ui_click');
          this.customizeSettingsOpen = false;
          this.viewMode = 'difficulty';
          this.stopStarterCanvasTimer();
          this.renderDom();
        });
      });

      this.overlayEl
        .querySelector('[data-action="next-difficulty"]')
        ?.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          this.customizeSettingsOpen = false;
          this.viewMode = 'difficulty';
          this.stopStarterCanvasTimer();
          this.renderDom();
        });
    } else {
      this.stopStarterCanvasTimer();
      const duoC = this.overlayEl.querySelector<HTMLCanvasElement>('[data-lpc-duo-canvas="1"]');
      if (duoC) {
        this.lpcPreviewStops.push(
          startLpcCanvasPreview({
            canvas: duoC,
            getCharId: () => this.getSelectedTrainerPresetId(),
            getAction: () => 'walk',
            getPartnerMonsterId: () => this.selectedStarterId,
          })
        );
      }

      this.overlayEl.querySelectorAll('[data-action="back-starter"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          this.customizeSettingsOpen = false;
          this.viewMode = 'starter';
          this.renderDom();
        });
      });

      this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-difficulty-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.dataset.difficultyPreset;
          if (isDifficultyPresetId(pid)) {
            this.selectDifficultyPreset(pid);
          }
        });
      });

      this.overlayEl
        .querySelector('[data-action="open-customize-settings"]')
        ?.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          this.customizeSettingsOpen = true;
          this.renderDom();
        });

      this.overlayEl.querySelectorAll('[data-action="close-customize-settings"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          this.customizeSettingsOpen = false;
          this.renderDom();
        });
      });

      this.overlayEl
        .querySelector('[data-action="reset-onboarding-settings"]')
        ?.addEventListener('click', () => {
          this.onboardingSettings = createDefaultSettings();
          soundManager.applySettings(this.onboardingSettings);
          soundManager.playSfx('ui_click');
          this.renderDom();
        });

      this.overlayEl
        .querySelectorAll<HTMLInputElement>('input[data-onboard-setting]')
        .forEach((input) => {
          const key = input.dataset.onboardSetting;
          if (!key) return;
          if (input.type === 'checkbox') {
            input.addEventListener('change', () => {
              if (key === 'cozyMode') this.onboardingSettings.cozyMode = input.checked;
              if (key === 'veteranMode') this.onboardingSettings.veteranMode = input.checked;
              if (key === 'adaptiveTempo') this.onboardingSettings.adaptiveTempo = input.checked;
              if (key === 'autoHealAfterBattle') {
                this.onboardingSettings.autoHealAfterBattle = input.checked;
              }
              if (key === 'fingerGuideHints') {
                this.onboardingSettings.fingerGuideHints = input.checked;
              }
              if (key === 'voiceNarration') {
                this.onboardingSettings.voiceNarration = input.checked;
                soundManager.setVoiceEnabled(input.checked);
              }
              soundManager.playSfx('ui_click');
              this.renderDom();
            });
          } else if (input.type === 'range') {
            input.addEventListener('input', () => {
              if (key === 'tempoScale') {
                const tempo = Number((Number(input.value) / 100).toFixed(2));
                this.onboardingSettings.tempoScale = Math.min(2.0, Math.max(0.5, tempo));
                const lbl = this.overlayEl?.querySelector('#gk-onboard-tempo-label');
                if (lbl) lbl.textContent = `${this.onboardingSettings.tempoScale.toFixed(2)}×`;
              } else {
                const vol = Number((Number(input.value) / 100).toFixed(2));
                if (key === 'masterVolume') {
                  this.onboardingSettings.masterVolume = vol;
                  soundManager.setVolume(vol);
                  const lbl = this.overlayEl?.querySelector('#gk-onboard-vol-label');
                  if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
                } else if (key === 'musicVolume') {
                  this.onboardingSettings.musicVolume = vol;
                  soundManager.setMusicVolume(vol);
                  const lbl = this.overlayEl?.querySelector('#gk-onboard-music-label');
                  if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
                } else if (key === 'sfxVolume') {
                  this.onboardingSettings.sfxVolume = vol;
                  soundManager.setSfxVolume(vol);
                  const lbl = this.overlayEl?.querySelector('#gk-onboard-sfx-label');
                  if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
                } else if (key === 'voiceVolume') {
                  this.onboardingSettings.voiceVolume = vol;
                  soundManager.setVoiceVolume(vol);
                  const lbl = this.overlayEl?.querySelector('#gk-onboard-voice-label');
                  if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
                }
              }
            });
            if (key === 'tempoScale') {
              input.addEventListener('change', () => {
                soundManager.playSfx('ui_click');
                this.renderDom();
              });
            }
          }
        });

      this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-onboard-catch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.dataset.onboardCatch as CatchMode | undefined;
          if (val === 'chance' || val === 'relaxed' || val === 'hard') {
            this.onboardingSettings.catchMode = val;
            soundManager.playSfx('ui_click');
            this.renderDom();
          }
        });
      });

      this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-onboard-shake]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const level = btn.dataset.onboardShake as ScreenShakeLevel | undefined;
          if (level === 'full' || level === 'subtle' || level === 'off') {
            this.onboardingSettings.screenShake = level;
            soundManager.playSfx('ui_click');
            this.renderDom();
          }
        });
      });

      this.overlayEl
        .querySelector('[data-action="onboard-toggle-mute"]')
        ?.addEventListener('click', () => {
          this.onboardingSettings.muted = !this.onboardingSettings.muted;
          soundManager.setMuted(this.onboardingSettings.muted);
          this.renderDom();
        });

      this.overlayEl
        .querySelector('[data-action="begin-adventure"]')
        ?.addEventListener('click', () => {
          void this.beginNewAdventure();
        });
    }

    if (this.manualOpen) {
      this.overlayEl.querySelector('[data-action="manual-close"]')?.addEventListener('click', () => {
        this.closeManual();
      });
      this.overlayEl
        .querySelector('[data-action="manual-backdrop"]')
        ?.addEventListener('pointerdown', (e) => {
          if (e.target === e.currentTarget) {
            this.closeManual();
          }
        });
      this.overlayEl
        .querySelector('[data-action="manual-play-vo"]')
        ?.addEventListener('click', () => {
          const page = this.manualPages[this.manualPageIdx];
          if (page) void soundManager.playVo(page.voClip);
        });
      this.overlayEl
        .querySelector('[data-action="manual-stop-vo"]')
        ?.addEventListener('click', () => {
          soundManager.stopVo();
        });
      this.overlayEl.querySelector('[data-action="manual-prev"]')?.addEventListener('click', () => {
        this.setManualPage(this.manualPageIdx - 1);
      });
      this.overlayEl.querySelector('[data-action="manual-next"]')?.addEventListener('click', () => {
        this.setManualPage(this.manualPageIdx + 1);
      });
    }
  }

  private cleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.stopStarterCanvasTimer();
    this.stopLpcPreviewAnimators();
    soundManager.stopVo();
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    if (this.unsubMobileTitle) {
      this.unsubMobileTitle();
      this.unsubMobileTitle = null;
    }
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
  }
}
