import type {
  ArchetypeTag,
  BattleResult,
  BiomeId,
  ElementType,
  ExpeditionMode,
  KeyboardLayoutId,
  MonsterDefinition,
  MoveElement,
  PartyMonster,
  PassiveTraitDef,
  PlayerSaveData,
  ScribeClassId,
} from '../types';
import { BIOME_METADATA, BIOME_ORDER } from '../data/biomes';
import { SUB_ROUTES, getSubRouteForMonster, type SubRouteId } from '../data/subRoutes';
import { contentRegistry } from '../data/registry';
import { getPristineIconDataUrl } from '../art/pristineRemapper';
import { WORTHINESS_THRESHOLDS, saveStore } from '../storage/saveStore';
import {
  DIFFICULTY_PRESETS,
  DIFFICULTY_PRESET_ORDER,
  applyDifficultyPreset,
  detectDifficultyPreset,
  isDifficultyPresetId,
} from '../storage/difficultyPresets';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import {
  isDesktopRuntime,
  isFullscreenActive,
  quitDesktopApp,
  toggleFullscreen,
} from '../platform/desktopBridge';
import { openCreditsModal } from './CreditsModal';
import { getBossGateProgress } from '../world/meadowMap';
import {
  draftTraitChoices,
  getEffectiveDraftCost,
  getSquadArchetypeTags,
} from '../roguelike/traitDrafter';
import { getDailySeed, type RunFinalizationSummary } from '../roguelike/runManager';
import {
  KEYBOARD_LAYOUTS,
  KEYBOARD_LAYOUT_ORDER,
  normalizeKeyboardLayout,
} from '../combat/keyboardLayout';
import {
  filterAndSortReserveBox,
  getUnclaimedMilestoneTraitLevels,
  markMilestoneTraitClaimed,
  openMoveLoadoutModal,
  type BoxFilterState,
} from './MoveLoadoutModal';
import {
  downloadRunReceiptPng,
  formatRunReceiptText,
  type RunReceiptMeta,
} from './RunReceiptCard';
import {
  STORE_CATALOG,
  consumeEvolutionCatalyst,
  ensureSaveEconomy,
  getOwnedEvolutionCatalysts,
  getStoreItem,
  isCalmBellActive,
  useFieldItem,
} from '../economy/economyEngine';
import {
  applyMonsterEvolution,
  deriveDexMetadata,
  findCatalystEvolutionTarget,
  formatHeightImperial,
  formatWeightImperial,
  resolveEvolutionTarget,
} from '../data/evolutionCatalog';
import { openLexidexViewerModal } from './LexidexViewerModal';
import { openMonsterInspectorModal } from './MonsterInspectorModal';
import { playEvolutionCutscene } from './EvolutionCutscene';
import { getMoveDisplayName } from '../combat/abilityEngine';

export type PauseTabId = 'party' | 'lexidex' | 'stats' | 'settings';

export interface OverlayHandle {
  close: () => void;
}

export interface OpenPauseOverlayOptions {
  save: PlayerSaveData;
  initialTab?: PauseTabId;
  onClose: () => void;
  onSaveChanged: (save: PlayerSaveData) => void;
  onReturnToTitle?: () => void;
  onOpenMultiplayer?: () => void;
}

export interface OpenPostBattleSummaryOptions {
  result: BattleResult;
  homeRowSealJustEarned?: boolean;
  onDismiss: () => void;
}

export interface OpenDojoDialogOptions {
  save: PlayerSaveData;
  onClose: () => void;
  onOpenParty: () => void;
}

const ELEMENT_THEME: Record<
  ElementType | MoveElement,
  { bg: string; border: string; text: string }
> = {
  Ember: { bg: '#682414', border: '#ff7b3b', text: '#ffd3b6' },
  Tide: { bg: '#153b63', border: '#48b3ff', text: '#c2ecff' },
  Volt: { bg: '#5a450c', border: '#ffd43b', text: '#fff3b8' },
  Terra: { bg: '#1f4a21', border: '#65c957', text: '#cbf5c2' },
  Gloom: { bg: '#321f63', border: '#9c7cff', text: '#dfd3ff' },
  Universal: { bg: '#2c3a4e', border: '#9eb0c4', text: '#e5edf7' },
  Neutral: { bg: '#2c3a4e', border: '#9eb0c4', text: '#e5edf7' },
};

const DOJO_TIPS: string[] = [
  'Rest your left index finger on F and right index finger on J—the tactile bumps anchor your eyes on the screen!',
  'Drop a wild Glyphkin to 30% HP or lower, then type CATCH to throw a Glyph Orb and launch Soul-Binding! Stock up on Orbs at any Town Scribe Market.',
  'Complete all 3 Soul-Binding words with zero typos to earn a Pristine Bond: +5% Speed and a shimmering shiny palette!',
  'When the red Parry bar flashes, type the parry word quickly to cancel enemy damage and gain +20% Flow.',
  'Cross the wooden bridge east of the creek to encounter Lv. 4–6 Glyphkin practicing J, K, L, and semicolon keys.',
  'Catch at least 3 wild Glyphkin (4 total in your Lexidex) or win 5 battles to unlock Warden Clavis and ace Typorex at Meadowvale Gym!',
];

let dojoTipCursor = 0;

function getOverlayRoot(): HTMLElement {
  return document.getElementById('hud-overlay-root') ?? document.body;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDexNum(n: number): string {
  return `#${String(n).padStart(3, '0')}`;
}

function biomeLabel(biomeId: string): string {
  const map: Record<string, string> = {
    HomeRowMeadows: 'Home-Row Meadows',
    CanopyReach: 'Canopy Reach',
    SunkenCaverns: 'Sunken Caverns',
    TwinPeakCitadel: 'Twin-Peak Citadel',
    ClockworkFoundry: 'Clockwork Foundry',
    InkwellAbyss: 'The Inkwell Abyss',
    CoralScriptReef: 'Coral-Script Reef',
    AmberglassDunes: 'Amberglass Dunes',
    VerdantScriptorium: 'Verdant Scriptorium',
    PrismaticSpire: 'The Prismatic Spire',
  };
  return map[biomeId] ?? biomeId;
}

export function ensureOverlayStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById('gk-overlays-css')) return;

  const style = document.createElement('style');
  style.id = 'gk-overlays-css';
  style.textContent = `
    .gk-modal-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(11, 16, 23, 0.78);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: calc(12px + var(--gk-safe-top, 0px)) 12px calc(12px + var(--gk-safe-bottom, 0px));
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      pointer-events: auto;
      z-index: 60;
      animation: gkFadeIn 120ms ease-out;
    }
    @keyframes gkFadeIn {
      from { opacity: 0; transform: scale(0.985); }
      to { opacity: 1; transform: scale(1); }
    }
    .gk-modal-shell {
      width: min(1000px, 95vw);
      max-height: min(670px, calc(var(--gk-vvh, 100dvh) - 24px));
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: 14px 16px 16px;
      margin: auto 0;
      background: #1b2a3c !important;
      border-style: solid !important;
      border-width: 24px !important;
      border-image: url('./assets/ui/tray_frame.webp') 52 / 24px stretch !important;
      border-radius: 18px !important;
      box-shadow: 0 18px 42px rgba(6, 10, 16, 0.78) !important;
    }
    .gk-modal-compact {
      width: min(580px, 92vw);
      max-height: min(640px, calc(var(--gk-vvh, 100dvh) - 24px));
      display: flex;
      flex-direction: column;
      padding: 16px 18px;
      margin: auto 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      background: #1b2a3c !important;
      border-style: solid !important;
      border-width: 24px !important;
      border-image: url('./assets/ui/tray_frame.webp') 52 / 24px stretch !important;
      border-radius: 18px !important;
      box-shadow: 0 18px 42px rgba(6, 10, 16, 0.78) !important;
    }
    @media (max-width: 760px) {
      .gk-modal-backdrop {
        padding: calc(8px + var(--gk-safe-top, 0px)) 8px calc(8px + var(--gk-safe-bottom, 0px));
      }
      .gk-modal-shell,
      .gk-modal-compact {
        width: 100%;
        max-height: calc(var(--gk-vvh, 100dvh) - 16px);
        border-width: 12px !important;
        padding: 10px 10px 12px;
        border-radius: 14px !important;
      }
    }
    .gk-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 10px;
      border-bottom: 2px solid rgba(184, 138, 74, 0.45);
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    .gk-modal-title {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: var(--gk-brass-light);
      text-shadow: 0 2px 0 var(--gk-charcoal);
    }
    .gk-tabs {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    @media (max-width: 760px) {
      .gk-modal-header {
        gap: 6px;
        padding-bottom: 8px;
        margin-bottom: 8px;
      }
      .gk-modal-title {
        font-size: 16px;
      }
      .gk-tabs {
        order: 3;
        width: 100%;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        padding-bottom: 2px;
      }
      .gk-tab-btn {
        flex-shrink: 0;
        font-size: 11.5px;
        padding: 5px 9px;
      }
    }
    .gk-tab-btn {
      background: #1b2533;
      border: 2px solid #596c84;
      color: var(--gk-muted);
      font-weight: 700;
      font-size: 13px;
      letter-spacing: 0.04em;
      padding: 6px 12px;
      border-radius: 5px;
      cursor: pointer;
    }
    .gk-tab-btn:hover {
      color: var(--gk-ivory);
      border-color: var(--gk-brass-mid);
    }
    .gk-tab-btn.active {
      background: linear-gradient(180deg, #354963 0%, #243347 100%);
      border-color: var(--gk-brass-light);
      color: var(--gk-ivory);
      box-shadow: inset 0 0 0 1px var(--gk-charcoal);
    }
    .gk-modal-body {
      flex: 1;
      overflow-y: auto;
      padding-right: 4px;
    }
    .gk-modal-body::-webkit-scrollbar,
    .gk-lex-grid-scroll::-webkit-scrollbar {
      width: 8px;
    }
    .gk-modal-body::-webkit-scrollbar-track,
    .gk-lex-grid-scroll::-webkit-scrollbar-track {
      background: #151d28;
      border-radius: 4px;
    }
    .gk-modal-body::-webkit-scrollbar-thumb,
    .gk-lex-grid-scroll::-webkit-scrollbar-thumb {
      background: #4e627a;
      border-radius: 4px;
    }
    .gk-el-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      border: 1px solid;
    }
    .gk-hp-track {
      width: 100%;
      height: 8px;
      background: #111720;
      border: 1px solid #3c4d63;
      border-radius: 4px;
      overflow: hidden;
    }
    .gk-hp-fill {
      height: 100%;
      transition: width 160ms ease;
    }
    .gk-party-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 10px;
      margin-bottom: 16px;
    }
    .gk-monster-card {
      background: #1a2431;
      border: 2px solid #485b73;
      border-radius: 7px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .gk-monster-card.lead {
      border-color: var(--gk-brass-light);
      box-shadow: inset 0 0 0 1px rgba(226, 184, 120, 0.25);
    }
    .gk-icon-box {
      width: 52px;
      height: 52px;
      border-radius: 6px;
      background: #131b26;
      border: 2px solid #4a5d75;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      position: relative;
      overflow: hidden;
    }
    .gk-icon-box img {
      width: 48px;
      height: 48px;
      image-rendering: pixelated;
      object-fit: contain;
    }
    .gk-pristine-star {
      color: #ffd754;
      font-size: 13px;
      text-shadow: 0 1px 0 #12171f;
    }
    .gk-move-chip {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: var(--gk-font-mono);
      font-size: 11px;
      font-weight: 700;
      background: #233042;
      border: 1px solid #465a73;
      color: var(--gk-ivory);
    }
    .gk-lex-layout {
      display: grid;
      grid-template-columns: 1fr 305px;
      gap: 10px;
      height: 416px;
    }
    @media (max-width: 780px) {
      .gk-lex-layout {
        grid-template-columns: 1fr;
        height: auto;
      }
    }
    .gk-lex-toolbar {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 8px;
    }
    .gk-lex-top-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .gk-lex-search {
      flex: 1;
      min-width: 170px;
      max-width: 260px;
      background: #101824;
      color: var(--gk-ivory);
      border: 2px solid #485d78;
      border-radius: 5px;
      padding: 4px 9px;
      font-size: 12px;
      font-family: var(--gk-font-mono);
      outline: none;
    }
    .gk-lex-search:focus {
      border-color: var(--gk-emerald);
    }
    .gk-lex-select {
      background: #101824;
      color: var(--gk-ivory);
      border: 2px solid #485d78;
      border-radius: 5px;
      padding: 4px 7px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .gk-lex-grid-scroll {
      overflow-y: auto;
      position: relative;
      height: 416px;
      padding-right: 6px;
      contain: strict;
    }
    .gk-lex-vspacer {
      position: relative;
      width: 100%;
    }
    .gk-lex-vwindow {
      position: absolute;
      top: 0;
      left: 0;
      right: 4px;
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 7px;
      will-change: transform;
    }
    @media (max-width: 780px) {
      .gk-lex-vwindow {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
    .gk-lex-cell {
      height: 94px;
      background: #19222f;
      border: 2px solid #38495e;
      border-radius: 6px;
      padding: 5px 4px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      gap: 2px;
      cursor: pointer;
      position: relative;
      text-align: center;
      color: var(--gk-ivory);
      contain: layout style;
    }
    .gk-lex-cell:hover {
      border-color: var(--gk-brass-mid);
      background: #212d3d;
    }
    .gk-lex-cell.selected {
      border-color: var(--gk-emerald);
      background: #213641;
    }
    .gk-lex-cell.caught {
      border-color: #6f86a3;
    }
    .gk-lex-cell.caught.selected {
      border-color: var(--gk-emerald);
    }
    .gk-lex-detail {
      background: #18222f;
      border: 2px solid var(--gk-brass-mid);
      border-radius: 7px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      overflow-y: auto;
      height: 416px;
    }
    .gk-stat-row {
      display: grid;
      grid-template-columns: 36px 1fr 30px;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }
    .gk-stat-bar-bg {
      height: 8px;
      background: #101620;
      border-radius: 4px;
      overflow: hidden;
      border: 1px solid #35455c;
    }
    .gk-stat-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #2ee877, #7cf0a7);
    }
    .gk-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }
    .gk-kpi-card {
      background: #19222f;
      border: 2px solid #445770;
      border-radius: 6px;
      padding: 10px 12px;
      text-align: center;
    }
    .gk-kpi-value {
      font-size: 24px;
      font-weight: 800;
      color: var(--gk-emerald);
      font-family: var(--gk-font-mono);
    }
    .gk-kpi-label {
      font-size: 11px;
      color: var(--gk-muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-top: 2px;
    }
    .gk-setting-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: #19222f;
      border: 1px solid #3b4c63;
      border-radius: 6px;
      padding: 10px 12px;
      margin-bottom: 8px;
    }
    .gk-textarea {
      width: 100%;
      min-height: 92px;
      background: #111822;
      color: var(--gk-ivory);
      border: 2px solid #445770;
      border-radius: 6px;
      padding: 8px;
      font-family: var(--gk-font-mono);
      font-size: 11px;
      resize: vertical;
      user-select: text;
    }
    .gk-section-heading {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--gk-brass-light);
      margin: 0 0 8px;
    }
    .gk-btn-sm {
      padding: 4px 9px;
      font-size: 11px;
    }
    .gk-btn-danger {
      background: linear-gradient(180deg, #8b2e2e 0%, #632020 100%);
      border-color: #e57373;
    }
    .gk-tag-chip {
      display: inline-flex;
      align-items: center;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.04em;
      background: #1f2e42;
      border: 1px solid #4e698a;
      color: #cfe4ff;
    }
    .gk-tag-chip.match {
      background: #1a4731;
      border-color: var(--gk-emerald);
      color: #baffd5;
    }
    .gk-worth-stars {
      color: #ffd754;
      font-size: 11px;
      letter-spacing: 0.04em;
      text-shadow: 0 1px 0 #12171f;
    }
    .gk-draft-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
      gap: 8px;
      max-height: 280px;
      overflow-y: auto;
      padding-right: 4px;
    }
    .gk-draft-card {
      background: #19222f;
      border: 2px solid #3f526b;
      border-radius: 7px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      cursor: pointer;
      color: var(--gk-ivory);
      text-align: left;
      transition: border-color 110ms ease, transform 90ms ease;
    }
    .gk-draft-card:hover {
      border-color: var(--gk-brass-light);
      transform: translateY(-1px);
    }
    .gk-draft-card.picked {
      border-color: var(--gk-emerald);
      background: #1d3538;
    }
    .gk-draft-card.disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .gk-class-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 8px;
      margin-bottom: 10px;
    }
    .gk-class-card {
      background: #18222f;
      border: 2px solid #425670;
      border-radius: 7px;
      padding: 8px 10px;
      cursor: pointer;
      color: var(--gk-ivory);
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .gk-class-card.selected {
      border-color: var(--gk-emerald);
      background: #1e3340;
    }
    .gk-forge-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
      gap: 10px;
    }
    .gk-monolith-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(275px, 1fr));
      gap: 10px;
    }
    .gk-trait-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    @media (max-width: 760px) {
      .gk-trait-grid {
        grid-template-columns: 1fr;
      }
    }
    .gk-trait-card {
      background: linear-gradient(180deg, #212e40 0%, #17202c 100%);
      border: 2px solid #536882;
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      cursor: pointer;
      color: var(--gk-ivory);
      text-align: left;
      transition: transform 90ms ease, border-color 110ms ease;
    }
    .gk-trait-card:hover {
      transform: translateY(-2px);
      border-color: var(--gk-emerald);
    }
    .gk-trait-card.rarity-rare {
      border-color: #48b3ff;
    }
    .gk-trait-card.rarity-mythic {
      border-color: #ffd754;
      background: linear-gradient(180deg, #342c44 0%, #1c192b 100%);
    }
    /* ===== DIRECTION C: TACTILE KEYCAP & TOYBOX DESK POST-BATTLE UI ===== */
    @keyframes gkPostSlideUp {
      0% { opacity: 0; transform: translateY(16px) scale(0.96); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes gkGradeSlam {
      0% { opacity: 0; transform: scale(2.4) rotate(-18deg); }
      68% { opacity: 1; transform: scale(0.92) rotate(9deg); }
      100% { opacity: 1; transform: scale(1) rotate(7deg); }
    }
    @keyframes gkBarGrowX {
      0% { transform: scaleX(0); }
      100% { transform: scaleX(1); }
    }
    @keyframes gkBarGrowY {
      0% { transform: scaleY(0); }
      100% { transform: scaleY(1); }
    }
    @keyframes gkXpGlow {
      0%, 100% { filter: brightness(1); }
      50% { filter: brightness(1.32); }
    }
    .gk-toybox-pb-stage {
      width: min(910px, 95vw);
      position: relative;
      padding-top: 22px;
      padding-bottom: 22px;
      animation: gkPostSlideUp 280ms cubic-bezier(0.2, 0.9, 0.25, 1) forwards;
    }
    .gk-toybox-tray {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 11px;
      padding: 18px 16px 26px;
      background-color: #f6ead4;
      border-style: solid;
      border-width: 34px;
      border-image: url('./assets/ui/tray_frame.webp') 84 fill / 34px stretch;
      border-radius: 22px;
      color: #2f2318;
      box-shadow: 0 22px 52px rgba(6, 10, 16, 0.78);
    }
    .gk-toybox-ribbon {
      position: absolute;
      top: -12px;
      left: 50%;
      transform: translateX(-50%);
      width: 348px;
      height: 82px;
      background: url('./assets/ui/ribbon_banner.webp') center / contain no-repeat;
      display: flex;
      align-items: center;
      justify-content: center;
      padding-bottom: 12px;
      z-index: 12;
      pointer-events: none;
      filter: drop-shadow(0 6px 10px rgba(10, 14, 20, 0.45));
    }
    .gk-toybox-ribbon-text {
      font-size: 22px;
      font-weight: 900;
      letter-spacing: 0.08em;
      color: #ffe999;
      text-shadow: 0 2px 0 #173634, 0 0 8px rgba(255, 224, 110, 0.35);
      text-transform: uppercase;
      white-space: nowrap;
    }
    .gk-toybox-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 70px;
      margin-top: -10px;
      padding: 0 4px;
    }
    .gk-toybox-polaroid {
      width: 72px;
      height: 72px;
      background: #fffdf7;
      border: 3px solid #ffffff;
      border-radius: 9px;
      box-shadow: 0 5px 12px rgba(28, 20, 12, 0.36);
      transform: rotate(-4deg);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
      position: relative;
    }
    .gk-toybox-polaroid-inner {
      width: 100%;
      height: 100%;
      border-radius: 5px;
      background: linear-gradient(180deg, #fff5dc 0%, #f3d7a3 100%);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .gk-toybox-subtitle-pill {
      flex: 1;
      text-align: center;
      padding-top: 28px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .gk-toybox-holo-star {
      width: 88px;
      height: 88px;
      background: url('./assets/ui/holo_star.webp') center / contain no-repeat;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      opacity: 0;
      filter: drop-shadow(0 5px 9px rgba(24, 18, 10, 0.42));
      animation: gkGradeSlam 430ms cubic-bezier(0.22, 1.28, 0.36, 1) 300ms forwards;
    }
    .gk-toybox-grade-letter {
      font-family: var(--gk-font-mono, monospace);
      font-size: 27px;
      font-weight: 900;
      line-height: 0.95;
      color: #4f310c;
      text-shadow: 0 1px 0 rgba(255, 250, 224, 0.85);
    }
    .gk-toybox-grade-sub {
      font-size: 8px;
      font-weight: 900;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #5c3c12;
      margin-top: 1px;
    }
    .gk-toybox-xp-capsule {
      display: flex;
      align-items: center;
      gap: 11px;
      background: #efe1c6;
      border: 2px solid #c5ae89;
      border-radius: 999px;
      padding: 6px 14px 6px 10px;
      box-shadow: inset 0 2px 4px rgba(72, 48, 22, 0.16);
      opacity: 0;
      animation: gkPostSlideUp 260ms ease 80ms forwards;
    }
    .gk-toybox-xp-track {
      flex: 1;
      height: 16px;
      background: #4e3b2b;
      border: 2px solid #7e6248;
      border-radius: 999px;
      overflow: hidden;
      box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.45);
    }
    .gk-toybox-xp-fill {
      width: 100%;
      height: 100%;
      transform-origin: left center;
      transform: scaleX(0);
      background: linear-gradient(180deg, #fff199 0%, #ffc43d 48%, #e88e1f 100%);
      box-shadow: 0 0 10px rgba(255, 206, 77, 0.65);
      transition: transform 680ms cubic-bezier(0.2, 0.85, 0.25, 1);
      will-change: transform;
    }
    .gk-toybox-xp-fill.levelup-flash {
      animation: gkXpGlow 550ms ease 2;
      background: linear-gradient(180deg, #b8fff0 0%, #48e59d 55%, #1cb36e 100%);
    }
    .gk-toybox-keycap-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }
    @media (max-width: 720px) {
      .gk-toybox-keycap-grid { grid-template-columns: repeat(2, 1fr); }
    }
    .gk-toybox-keycap {
      position: relative;
      height: 108px;
      background-size: 100% 100%;
      background-repeat: no-repeat;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 10px 14px 18px;
      text-align: center;
      opacity: 0;
      filter: drop-shadow(0 4px 6px rgba(45, 30, 16, 0.25));
      animation: gkPostSlideUp 260ms ease forwards;
      transition: transform 110ms ease;
    }
    .gk-toybox-keycap:hover {
      transform: translateY(-2px);
    }
    .gk-toybox-keycap.cream {
      background-image: url('./assets/ui/keycap_cream.webp');
      color: #36271b;
    }
    .gk-toybox-keycap.mint {
      background-image: url('./assets/ui/keycap_mint.webp');
      color: #133827;
    }
    .gk-toybox-keycap.sky {
      background-image: url('./assets/ui/keycap_sky.webp');
      color: #102d47;
    }
    .gk-toybox-keycap.amber {
      background-image: url('./assets/ui/keycap_amber.webp');
      color: #422608;
    }
    .gk-toybox-kpi-val {
      font-family: var(--gk-font-mono, monospace);
      font-size: 24px;
      font-weight: 900;
      line-height: 1.05;
    }
    .gk-toybox-kpi-lbl {
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.85;
      margin-top: 2px;
    }
    .gk-toybox-kpi-sub {
      font-size: 9.5px;
      font-weight: 800;
      opacity: 0.72;
      margin-top: 1px;
    }
    .gk-toybox-charts-grid {
      display: grid;
      grid-template-columns: 1.06fr 1fr;
      gap: 12px;
      align-items: stretch;
    }
    @media (max-width: 760px) {
      .gk-toybox-charts-grid { grid-template-columns: 1fr; }
    }
    .gk-toybox-graph-pad {
      background: #f8f2e4 url('./assets/ui/graph_pad.webp') center / 100% 100% no-repeat;
      border-radius: 8px;
      padding: 13px 16px 11px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      box-shadow: 0 5px 12px rgba(45, 30, 16, 0.24);
      opacity: 0;
      animation: gkPostSlideUp 300ms ease 200ms forwards;
    }
    .gk-toybox-wood-board {
      background: #e7cda5 url('./assets/ui/wood_board.webp') center / 100% 100% no-repeat;
      border-radius: 10px;
      padding: 13px 18px 11px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      box-shadow: 0 5px 12px rgba(45, 30, 16, 0.28);
      opacity: 0;
      animation: gkPostSlideUp 300ms ease 250ms forwards;
    }
    .gk-toybox-board-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #2f2318;
      padding: 0 28px;
    }
    .gk-pb-dmg-row {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .gk-pb-dmg-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11.5px;
      color: #2b1d12;
    }
    .gk-pb-dmg-track {
      width: 100%;
      height: 11px;
      background: #6d4c2d;
      border: 1.5px solid #4c331d;
      border-radius: 999px;
      overflow: hidden;
      box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35);
    }
    .gk-pb-dmg-fill {
      height: 100%;
      transform-origin: left center;
      transform: scaleX(0);
      border-radius: 999px;
      animation: gkBarGrowX 560ms cubic-bezier(0.18, 0.9, 0.25, 1) forwards;
    }
    .gk-pb-svg-bar {
      transform-box: fill-box;
      transform-origin: bottom center;
      transform: scaleY(0);
      animation: gkBarGrowY 480ms cubic-bezier(0.2, 0.9, 0.25, 1) forwards;
    }
    .gk-pb-weak-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
      padding-top: 5px;
      border-top: 1px solid rgba(76, 51, 29, 0.26);
      font-size: 10.5px;
      color: #3d2a19;
    }
    .gk-pb-weak-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 5px;
      background: #fff5e6;
      border: 1.5px solid #b84b44;
      color: #8f221d;
      font-family: var(--gk-font-mono, monospace);
      font-weight: 900;
      font-size: 10.5px;
      box-shadow: 0 2px 0 #7a312c;
    }
    .gk-toybox-el-icon {
      width: 22px;
      height: 22px;
      object-fit: contain;
      flex-shrink: 0;
      filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.25));
    }
    .gk-toybox-spacebar-wrap {
      position: absolute;
      bottom: -8px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 12;
    }
    .gk-toybox-spacebar {
      width: 286px;
      max-width: 90vw;
      height: 62px;
      background: url('./assets/ui/spacebar_btn.webp') center / 100% 100% no-repeat;
      border: none;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding-bottom: 4px;
      color: #ffffff;
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      text-shadow: 0 2px 0 #0e452b;
      filter: drop-shadow(0 6px 10px rgba(8, 12, 18, 0.52));
      transition: transform 90ms ease, filter 90ms ease;
      touch-action: manipulation;
    }
    .gk-toybox-spacebar:hover {
      transform: translateY(-2px) scale(1.02);
      filter: drop-shadow(0 8px 14px rgba(8, 12, 18, 0.6)) brightness(1.05);
    }
    .gk-toybox-spacebar:active {
      transform: translateY(3px) scale(0.99);
      filter: drop-shadow(0 2px 4px rgba(8, 12, 18, 0.55));
    }
    .gk-toybox-space-cap {
      font-family: var(--gk-font-mono, monospace);
      font-size: 11px;
      font-weight: 900;
      padding: 2px 8px;
      border-radius: 4px;
      background: rgba(10, 48, 30, 0.42);
      border: 1.5px solid rgba(255, 255, 255, 0.72);
      color: #e9fff3;
    }
    /* Responsive Post-Battle Summary: keep tray scrollable and CONTINUE always visible & tappable */
    @media (max-width: 820px), (max-height: 760px) {
      .gk-toybox-pb-stage {
        width: min(910px, 100%);
        max-height: calc(var(--gk-vvh, 100dvh) - 16px);
        display: flex;
        flex-direction: column;
        padding-top: 26px;
        padding-bottom: 0;
        margin: auto 0;
      }
      .gk-toybox-ribbon {
        top: 0;
        width: min(270px, 78vw);
        height: 54px;
        padding-bottom: 8px;
      }
      .gk-toybox-ribbon-text {
        font-size: 16px;
        letter-spacing: 0.06em;
      }
      .gk-toybox-tray {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        border-width: 14px;
        border-radius: 16px;
        padding: 22px 10px 14px;
        gap: 9px;
      }
      .gk-toybox-top-row {
        gap: 8px;
        min-height: 56px;
        margin-top: 0;
        flex-wrap: wrap;
        justify-content: center;
      }
      .gk-toybox-polaroid {
        width: 52px;
        height: 52px;
      }
      .gk-toybox-holo-star {
        width: 66px;
        height: 66px;
      }
      .gk-toybox-grade-letter {
        font-size: 21px;
      }
      .gk-toybox-subtitle-pill {
        padding-top: 4px;
        min-width: 160px;
        line-height: 1.3;
      }
      .gk-toybox-xp-capsule {
        flex-wrap: wrap;
        gap: 6px;
        padding: 7px 10px;
        margin-top: 6px;
      }
      .gk-toybox-keycap {
        padding: 8px 6px;
      }
      .gk-toybox-kpi-val {
        font-size: 20px;
      }
      .gk-toybox-board-title {
        padding: 0 8px;
      }
      .gk-toybox-spacebar-wrap {
        position: relative;
        bottom: auto;
        left: auto;
        transform: none;
        display: flex;
        justify-content: center;
        flex-shrink: 0;
        padding: 8px 0 calc(2px + var(--gk-safe-bottom, 0px));
        z-index: 20;
      }
      .gk-toybox-spacebar {
        width: min(290px, 88vw);
        height: 52px;
        font-size: 14px;
      }
    }
    .gk-nibs-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      background: linear-gradient(180deg, #4a3312 0%, #2c1d09 100%);
      border: 2px solid #f0c259;
      color: #ffe89e;
      font-family: var(--gk-font-mono, monospace);
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.04em;
      white-space: nowrap;
      box-shadow: inset 0 0 0 1px #171005;
    }
    .gk-satchel-box {
      background: #151e2b;
      border: 2px solid #485d77;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .gk-buff-strip {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .gk-buff-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: 999px;
      background: #17352b;
      border: 1.5px solid #3ce087;
      color: #c8ffe0;
      font-size: 11px;
      font-weight: 800;
    }
    .gk-buff-chip.charm {
      background: #362812;
      border-color: #ebb952;
      color: #ffe8a3;
    }
    .gk-satchel-toast {
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 800;
      border: 1.5px solid #3ce087;
      background: #153827;
      color: #cbffe0;
    }
    .gk-satchel-toast.error {
      border-color: #f08a4b;
      background: #3d2118;
      color: #ffdfc9;
    }
    .gk-satchel-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 8px;
    }
    .gk-satchel-card {
      background: #1b2635;
      border: 1.5px solid #41556e;
      border-radius: 7px;
      padding: 8px 10px;
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .gk-satchel-icon {
      width: 34px;
      height: 34px;
      border-radius: 6px;
      background: #121a24;
      border: 1.5px solid #4e637d;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      flex-shrink: 0;
    }
    .gk-toybox-nibs-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      background: linear-gradient(180deg, #fff1c2 0%, #f5d882 100%);
      border: 2px solid #c28518;
      border-radius: 9px;
      padding: 6px 12px;
      color: #3d2405;
      font-size: 12.5px;
      font-weight: 800;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7), 0 2px 6px rgba(45, 30, 12, 0.18);
      opacity: 0;
      animation: gkPostSlideUp 260ms ease 110ms forwards;
    }
    .gk-toybox-nibs-total {
      font-family: var(--gk-font-mono, monospace);
      font-size: 14px;
      font-weight: 900;
      color: #542e00;
      letter-spacing: 0.03em;
      white-space: nowrap;
    }
    .gk-toybox-nibs-detail {
      font-family: var(--gk-font-mono, monospace);
      font-size: 11px;
      font-weight: 800;
      color: #5c3a0c;
    }
  `;
  document.head.appendChild(style);
}

function renderElementBadge(element: ElementType | MoveElement): string {
  const t = ELEMENT_THEME[element] ?? ELEMENT_THEME.Neutral;
  return `<span class="gk-el-badge" style="background:${t.bg};border-color:${t.border};color:${t.text};">${escapeHtml(
    element
  )}</span>`;
}

function hpColor(ratio: number): string {
  if (ratio > 0.5) return '#42c95c';
  if (ratio > 0.25) return '#f7b538';
  return '#e54b4b';
}

function buildMonsterIconHtml(
  def: MonsterDefinition | undefined,
  monsterId: string,
  options?: { silhouette?: boolean; size?: number; mystery?: boolean }
): string {
  const size = options?.size ?? 48;
  const theme = ELEMENT_THEME[def?.element ?? 'Neutral'] ?? ELEMENT_THEME.Neutral;
  const glyph = escapeHtml(def?.glyph ?? '?');

  if (options?.mystery) {
    return `
      <div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;border-radius:6px;background:#111720;border:1px dashed #39485d;color:#52647d;font-family:var(--gk-font-mono);font-size:${Math.round(
        size * 0.44
      )}px;font-weight:800;">?</div>
    `;
  }

  const src = options?.silhouette
    ? `./assets/icons/${encodeURIComponent(monsterId)}_sil.webp`
    : def?.iconUrl || `./assets/icons/${encodeURIComponent(monsterId)}.webp`;

  const fallbackBg = options?.silhouette ? '#18202c' : theme.bg;
  const fallbackColor = options?.silhouette ? '#435266' : theme.text;
  const fallbackText = options?.silhouette ? '?' : glyph;

  return `
    <img
      src="${escapeHtml(src)}"
      alt="${escapeHtml(def?.name ?? monsterId)}"
      class="gk-pixel"
      style="width:${size}px;height:${size}px;object-fit:contain;display:block;"
      onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"
    />
    <div style="display:none;width:${size}px;height:${size}px;align-items:center;justify-content:center;border-radius:5px;background:${fallbackBg};color:${fallbackColor};font-family:var(--gk-font-mono);font-size:${Math.round(
      size * 0.45
    )}px;font-weight:800;">${fallbackText}</div>
  `;
}

/**
 * Pause / Lexidex / Party & Box / Typing Stats / Settings & Save Modal
 */
export function openPauseOverlay(opts: OpenPauseOverlayOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();

  type LexFilterId =
    | 'all'
    | 'starters'
    | 'bosses'
    | 'mythical'
    | 'caught'
    | 'pristine'
    | BiomeId;

  let activeTab: PauseTabId = opts.initialTab ?? 'party';
  let lexFilter: LexFilterId = 'all';
  let lexSubRouteFilter: SubRouteId | '' = '';
  let lexSearchQuery = '';
  let detailPristinePreview = false;
  let selectedDexId: string = opts.save.party[0]?.monsterId ?? 'gk_001';
  let saveStatusMessage = '';
  let saveStatusIsError = false;
  let exportPreviewText = '';
  let satchelToast: { text: string; isError: boolean } | null = null;
  let satchelTargetIdx = 0;
  const boxFilter: BoxFilterState = {
    query: '',
    element: 'all',
    status: 'all',
    sort: 'recent',
  };
  let closed = false;

  ensureSaveEconomy(opts.save);

  // Cached 360-monster catalog & virtualized scroll state for < 3.5ms Lexidex open
  const allMonstersCached = contentRegistry.listMonsters();
  let startersCount = 0;
  let bossesCount = 0;
  let mythicalsCount = 0;
  for (let i = 0; i < allMonstersCached.length; i++) {
    const m = allMonstersCached[i];
    if (m.isStarter) startersCount++;
    if (m.isBoss || m.isAlphaWarden || m.isAscensionAce) bossesCount++;
    if (m.isMythical) mythicalsCount++;
  }
  const subRouteOptionsDefault = SUB_ROUTES.map(
    (r) => `<option value="${r.id}">${r.id} · ${escapeHtml(r.name)}</option>`
  ).join('');
  let lexFilteredList: MonsterDefinition[] = allMonstersCached;
  let lexScrollRaf: number | null = null;
  let lexLastStartRow = -1;
  let lexLastEndRow = -1;
  let cachedCols = typeof window !== 'undefined' && window.innerWidth <= 780 ? 4 : 6;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Scribe Menu');

  const persistAndNotify = (updated: PlayerSaveData) => {
    gameRuntime.setSave(updated);
    void saveStore.save(updated);
    opts.onSaveChanged(updated);
  };

  const cleanup = () => {
    if (closed) return;
    closed = true;
    if (lexScrollRaf !== null) {
      cancelAnimationFrame(lexScrollRaf);
      lexScrollRaf = null;
    }
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const closeWithCallback = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      // If a stacked child modal (Inspector / Move Loadout / Lexidex Viewer) is open above Scribe Menu, let it handle Escape first!
      const openBackdrops = document.querySelectorAll('.gk-modal-backdrop');
      if (openBackdrops.length > 1 && openBackdrops[openBackdrops.length - 1] !== backdrop) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      closeWithCallback();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) {
      closeWithCallback();
    }
  });

  const renderPartyTab = (): string => {
    const save = opts.save;
    const renderCard = (m: PartyMonster, idx: number, location: 'party' | 'box'): string => {
      const def = contentRegistry.getMonster(m.monsterId);
      const ratio = m.maxHp > 0 ? Math.max(0, Math.min(1, m.currentHp / m.maxHp)) : 0;
      const isLead = location === 'party' && idx === 0;
      const moveChips = (m.moves ?? [])
        .map((mid) => {
          const mv = contentRegistry.getMove(mid);
          const stkId = m.stickerByMoveId?.[mid];
          const stk = stkId ? contentRegistry.getSticker(stkId) : undefined;
          const isSig = Boolean(def?.signatureSkill && def.signatureSkill.moveId === mid);
          const label = mv ? getMoveDisplayName(mv) : mid;
          return `<button type="button" class="gk-move-chip" data-action="inspect-mon" data-loc="${location}" data-idx="${idx}" data-move-id="${escapeHtml(mid)}" style="cursor:pointer;${isSig ? 'border-color:#ffd866;color:#fff4c2;' : stk ? 'border-color:#ebb952;color:#fff0b8;' : ''}" title="Click to inspect ${escapeHtml(label)} (${escapeHtml(mv?.description ?? '')})">${isSig ? '★ ' : ''}${escapeHtml(label)}${stk ? ' ✦' : ''}</button>`;
        })
        .join(' ');
      const abilityStripHtml = def?.ability
        ? `<div style="display:flex;flex-wrap:wrap;gap:4px;">
             <span class="gk-tag-chip" style="border-color:#59c9ff;color:#ccf4ff;" title="${escapeHtml(def.ability.summary)}">⚡ ${escapeHtml(def.ability.name)}</span>
             ${
               def.signatureSkill
                 ? `<span class="gk-tag-chip" style="border-color:#ffd866;color:#fff2b8;" title="${escapeHtml(def.signatureSkill.description)}">★ ${escapeHtml(def.signatureSkill.name)}</span>`
                 : ''
             }
           </div>`
        : '';
      const traitChips = (m.traitIds ?? [])
        .map((tid) => contentRegistry.getTrait(tid))
        .filter((t): t is PassiveTraitDef => Boolean(t))
        .map(
          (t) =>
            `<span class="gk-tag-chip match" title="${escapeHtml(t.description)}">✦ ${escapeHtml(t.name)}</span>`
        )
        .join(' ');

      const actions: string[] = [];
      const ownedCatalysts = getOwnedEvolutionCatalysts(save).map((c) => c.item.id);
      const readyEvo = def ? resolveEvolutionTarget(m, def) : null;
      const catalystEvo = def ? findCatalystEvolutionTarget(m, def, ownedCatalysts) : null;
      const unclaimedMilestones = location === 'party' ? getUnclaimedMilestoneTraitLevels(m) : [];
      if (unclaimedMilestones.length > 0) {
        actions.push(
          `<button class="gk-btn gk-btn-sm gk-btn-amber" data-action="claim-milestone-trait" data-pidx="${idx}" title="Draft a free Campaign Milestone Passive Trait!">✦ Lv.${unclaimedMilestones[0]} TRAIT!</button>`
        );
      }
      if (readyEvo && location === 'party') {
        const evoToDef = contentRegistry.getMonster(readyEvo.toId);
        actions.push(
          `<button class="gk-btn gk-btn-sm gk-btn-amber" data-action="evolve-mon" data-uid="${escapeHtml(
            m.uid
          )}" title="Evolve into ${escapeHtml(evoToDef?.name ?? readyEvo.toId)}!">✦ EVOLVE!</button>`
        );
      }
      if (
        catalystEvo &&
        catalystEvo.consumedCatalystId &&
        (!readyEvo || catalystEvo.toId !== readyEvo.toId) &&
        location === 'party'
      ) {
        const catItem = getStoreItem(catalystEvo.consumedCatalystId);
        const evoToDef = contentRegistry.getMonster(catalystEvo.toId);
        actions.push(
          `<button class="gk-btn gk-btn-sm gk-btn-amber" data-action="evolve-mon" data-uid="${escapeHtml(
            m.uid
          )}" data-catalyst="${escapeHtml(
            catalystEvo.consumedCatalystId
          )}" title="Use ${escapeHtml(catItem?.name ?? 'Catalyst')} to awaken ${escapeHtml(
            evoToDef?.name ?? catalystEvo.toId
          )}!">${catItem?.icon ?? '💎'} CATALYST!</button>`
        );
      }
      actions.push(
        `<button class="gk-btn gk-btn-sm gk-btn-primary" data-action="inspect-mon" data-loc="${location}" data-idx="${idx}" title="Inspect stats, Unique Ability, Signature Skill &amp; full Move List">🔍 Inspect</button>`
      );
      if (location === 'party') {
        actions.push(
          `<button class="gk-btn gk-btn-sm" data-action="open-move-loadout" data-pidx="${idx}" title="Customize 4-move loadout &amp; emboss Move Stickers">⚔ Moves &amp; Stickers</button>`
        );
        if (!isLead) {
          actions.push(
            `<button class="gk-btn gk-btn-sm gk-btn-primary" data-action="make-lead" data-uid="${escapeHtml(
              m.uid
            )}">Make Lead</button>`
          );
        }
        if (save.party.length > 1) {
          actions.push(
            `<button class="gk-btn gk-btn-sm" data-action="to-box" data-uid="${escapeHtml(
              m.uid
            )}">Move to Box</button>`
          );
        }
      } else {
        if (save.party.length < 3) {
          actions.push(
            `<button class="gk-btn gk-btn-sm gk-btn-primary" data-action="to-party" data-uid="${escapeHtml(
              m.uid
            )}">Add to Party</button>`
          );
        } else {
          save.party.forEach((pm, pSlot) => {
            const pDef = contentRegistry.getMonster(pm.monsterId);
            const pName = pm.nickname || pDef?.name || `Slot ${pSlot + 1}`;
            actions.push(
              `<button class="gk-btn gk-btn-sm gk-btn-primary" data-action="swap-box-party" data-box-idx="${idx}" data-party-idx="${pSlot}" title="Directly swap with ${escapeHtml(
                pName
              )} (Slot ${pSlot + 1})">⇄ Slot ${pSlot + 1}</button>`
            );
          });
        }
      }
      actions.push(
        `<button class="gk-btn gk-btn-sm" data-action="play-cry" data-id="${escapeHtml(
          m.monsterId
        )}">Cry</button>`
      );

      return `
        <div class="gk-monster-card ${isLead ? 'lead' : ''}">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="gk-icon-box">
              ${buildMonsterIconHtml(def, m.monsterId, { size: 46 })}
            </div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:15px;">${escapeHtml(m.nickname || def?.name || m.monsterId)}</strong>
                ${
                  isLead
                    ? '<span style="font-size:10px;font-weight:800;padding:1px 6px;border-radius:3px;background:#b88a4a;color:#12171f;">LEAD</span>'
                    : ''
                }
                ${
                  m.pristineBond
                    ? '<span class="gk-pristine-star" title="Pristine Bond (+5% Speed)">★ Pristine</span>'
                    : ''
                }
              </div>
              <div style="display:flex;align-items:center;gap:6px;margin-top:3px;font-size:12px;color:var(--gk-muted);">
                <span class="gk-mono" style="color:var(--gk-ivory);font-weight:700;">Lv.${m.level}</span>
                ${def ? renderElementBadge(def.element) : ''}
                <span>XP ${m.xp}</span>
              </div>
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;color:var(--gk-muted);">
              <span>HP${(m.inkBlotHp ?? 0) > 0 ? ` <span style="color:#c49bff;">(Blot -${m.inkBlotHp})</span>` : ''}</span>
              <span class="gk-mono">${m.currentHp} / ${m.maxHp}</span>
            </div>
            <div class="gk-hp-track">
              <div class="gk-hp-fill" style="width:${Math.round(ratio * 100)}%;background:${hpColor(
                ratio
              )};"></div>
            </div>
          </div>
          ${abilityStripHtml}
          <div style="display:flex;gap:4px;flex-wrap:wrap;">${moveChips}</div>
          ${traitChips ? `<div style="display:flex;gap:4px;flex-wrap:wrap;">${traitChips}</div>` : ''}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">${actions.join('')}</div>
        </div>
      `;
    };

    const emptySlots = Math.max(0, 3 - save.party.length);
    const emptyHtml = Array.from({ length: emptySlots })
      .map(
        (_, i) => `
        <div class="gk-monster-card" style="border-style:dashed;opacity:0.6;align-items:center;justify-content:center;min-height:132px;text-align:center;">
          <div style="font-weight:700;color:var(--gk-muted);">Empty Party Slot ${
            save.party.length + i + 1
          }</div>
          <div style="font-size:12px;color:#7f93ab;">Type CATCH in battle or add from Reserve Box</div>
        </div>
      `
      )
      .join('');

    const filteredBox = filterAndSortReserveBox(save.box, save, boxFilter);
    const boxToolbarHtml =
      save.box.length > 0
        ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
             <input
               type="search"
               class="gk-lex-search"
               data-role="box-search"
               value="${escapeHtml(boxFilter.query)}"
               placeholder="Search Reserve Box (name, #dex)..."
               aria-label="Search Reserve Box"
               style="min-width:190px;"
             />
             <select class="gk-lex-select" data-role="box-element" aria-label="Filter Box by Element">
               <option value="all" ${boxFilter.element === 'all' ? 'selected' : ''}>All Elements</option>
               ${(['Ember', 'Tide', 'Volt', 'Terra', 'Gloom'] as const)
                 .map(
                   (el) =>
                     `<option value="${el}" ${boxFilter.element === el ? 'selected' : ''}>${el}</option>`
                 )
                 .join('')}
             </select>
             <select class="gk-lex-select" data-role="box-status" aria-label="Filter Box by Status">
               <option value="all" ${boxFilter.status === 'all' ? 'selected' : ''}>All Status</option>
               <option value="pristine" ${boxFilter.status === 'pristine' ? 'selected' : ''}>★ Pristine Only</option>
               <option value="evo_ready" ${boxFilter.status === 'evo_ready' ? 'selected' : ''}>✦ Evolution Ready</option>
             </select>
             <select class="gk-lex-select" data-role="box-sort" aria-label="Sort Reserve Box">
               <option value="recent" ${boxFilter.sort === 'recent' ? 'selected' : ''}>Sort: Recent</option>
               <option value="level" ${boxFilter.sort === 'level' ? 'selected' : ''}>Sort: Highest Lv.</option>
               <option value="dex" ${boxFilter.sort === 'dex' ? 'selected' : ''}>Sort: Lexidex #</option>
             </select>
           </div>`
        : '';

    const boxHtml =
      save.box.length > 0
        ? `${boxToolbarHtml}
           <div data-role="box-grid-wrap">
             ${
               filteredBox.length > 0
                 ? `<div class="gk-party-grid">${filteredBox
                     .map((entry) => renderCard(entry.mon, entry.boxIndex, 'box'))
                     .join('')}</div>`
                 : `<div style="background:#161f2b;border:1px dashed #3d4f66;border-radius:6px;padding:14px;text-align:center;color:var(--gk-muted);font-size:12.5px;">
                      No Reserve Box Glyphkin match your current search or filter.
                    </div>`
             }
           </div>`
        : `<div style="background:#161f2b;border:1px dashed #3d4f66;border-radius:6px;padding:16px;text-align:center;color:var(--gk-muted);font-size:13px;">
             Your Reserve Box is currently empty. Extra caught Glyphkin beyond 3 active slots are safely stored here.
           </div>`;

    const eco = ensureSaveEconomy(save);
    const activeBuffChips: string[] = [];
    if (eco.activeBuffs.aetherDraughtCharges > 0) {
      activeBuffChips.push(
        `<span class="gk-buff-chip">🧪 +40% Flow Ready${eco.activeBuffs.aetherDraughtCharges > 1 ? ` ×${eco.activeBuffs.aetherDraughtCharges}` : ''}</span>`
      );
    }
    if (eco.activeBuffs.gildedPrismCharges > 0) {
      activeBuffChips.push(
        `<span class="gk-buff-chip">💠 Gilded Prism Ready${eco.activeBuffs.gildedPrismCharges > 1 ? ` ×${eco.activeBuffs.gildedPrismCharges}` : ''}</span>`
      );
    }
    if (eco.activeBuffs.glyphIncenseEncounters > 0) {
      activeBuffChips.push(
        `<span class="gk-buff-chip">🪔 Glyph Incense (${eco.activeBuffs.glyphIncenseEncounters} battles)</span>`
      );
    }
    if (isCalmBellActive(save)) {
      const remSec = Math.max(1, Math.ceil((eco.activeBuffs.calmBellExpiresAt - Date.now()) / 1000));
      activeBuffChips.push(`<span class="gk-buff-chip">🔔 Calm Bell Active (${remSec}s)</span>`);
    }
    if (eco.activeBuffs.compassQuillCharges > 0) {
      activeBuffChips.push(
        `<span class="gk-buff-chip">🧭 Compass Quill +20% XP${eco.activeBuffs.compassQuillCharges > 1 ? ` ×${eco.activeBuffs.compassQuillCharges}` : ''}</span>`
      );
    }
    if (eco.equippedCharmId) {
      const charmDef = getStoreItem(eco.equippedCharmId);
      activeBuffChips.push(
        `<span class="gk-buff-chip charm">${escapeHtml(charmDef?.icon ?? '⌨️')} ${escapeHtml(charmDef?.name ?? eco.equippedCharmId)}</span>`
      );
    }

    const satchelItems = STORE_CATALOG.filter(
      (item) => (item.category === 'apothecary' || item.category === 'gear') && (eco.inventory[item.id] ?? 0) > 0
    );

    const satchelGridHtml =
      satchelItems.length > 0
        ? `<div class="gk-satchel-grid">
             ${satchelItems
               .map((item) => {
                 const qty = eco.inventory[item.id] ?? 0;
                 const isOrb = item.effectType === 'capture_orb';
                 return `
                   <div class="gk-satchel-card">
                     <div class="gk-satchel-icon">${escapeHtml(item.icon)}</div>
                     <div style="flex:1;min-width:0;">
                       <div style="font-size:12.5px;font-weight:800;display:flex;align-items:center;gap:5px;">
                         <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.name)}</span>
                         <span class="gk-mono" style="font-size:11px;color:#ffd754;">×${qty}</span>
                       </div>
                       <div style="font-size:10.5px;color:#9eb3ca;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                         ${escapeHtml(item.tagline)}
                       </div>
                     </div>
                     ${
                       isOrb
                         ? `<span class="gk-tag-chip" style="font-size:9.5px;padding:3px 7px;flex-shrink:0;">IN BATTLE</span>`
                         : `<button
                             type="button"
                             class="gk-btn gk-btn-sm gk-btn-primary"
                             data-action="use-satchel-item"
                             data-item-id="${escapeHtml(item.id)}"
                           >USE</button>`
                     }
                   </div>
                 `;
               })
               .join('')}
           </div>`
        : `<div style="font-size:12px;color:var(--gk-muted);padding:4px 2px;">
             Satchel empty — visit any Town Scribe Market to stock up on Honeybrook Tea, Flow Tonics &amp; Field Gear!
           </div>`;

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 class="gk-section-heading" style="margin:0;">Active Party (${save.party.length}/3)</h3>
          <span style="font-size:12px;color:var(--gk-muted);">Slot 1 leads in battles &amp; follows you in the overworld</span>
        </div>
        <div class="gk-party-grid">
          ${save.party.map((m, i) => renderCard(m, i, 'party')).join('')}
          ${emptyHtml}
        </div>

        <div class="gk-satchel-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <h3 class="gk-section-heading" style="margin:0;">🎒 Field Satchel (${satchelItems.reduce((s, it) => s + (eco.inventory[it.id] ?? 0), 0)} Items)</h3>
            <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
              <span style="font-size:10.5px;color:#9eb3ca;">Target:</span>
              ${save.party
                .map((m, idx) => {
                  const def = contentRegistry.getMonster(m.monsterId);
                  const nm = m.nickname ?? def?.name ?? m.monsterId;
                  const fainted = m.currentHp <= 0;
                  const active = idx === Math.min(satchelTargetIdx, Math.max(0, save.party.length - 1));
                  return `<button type="button" class="gk-btn gk-btn-sm ${active ? 'gk-btn-primary' : ''}" data-action="satchel-target" data-idx="${idx}" style="${fainted && !active ? 'border-color:#e57373;color:#ffc4c4;' : ''}">${idx + 1}. ${escapeHtml(nm)} ${fainted ? '(FAINTED)' : `(${m.currentHp}/${m.maxHp})`}</button>`;
                })
                .join('')}
            </div>
          </div>
          ${
            activeBuffChips.length > 0
              ? `<div class="gk-buff-strip">${activeBuffChips.join('')}</div>`
              : ''
          }
          ${
            satchelToast
              ? `<div class="gk-satchel-toast ${satchelToast.isError ? 'error' : ''}">${escapeHtml(satchelToast.text)}</div>`
              : ''
          }
          ${satchelGridHtml}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 8px;flex-wrap:wrap;gap:6px;">
          <h3 class="gk-section-heading" style="margin:0;">Reserve Box (${save.box.length})</h3>
          ${
            save.party.length >= 3 && save.box.length > 0
              ? '<span style="font-size:11px;color:var(--gk-emerald);">Click ⇄ Slot 1–3 on any Box partner for an instant 1-click swap!</span>'
              : ''
          }
        </div>
        ${boxHtml}
      </div>
    `;
  };

  const LEX_ROW_H = 101; // 94px cell + 7px row gap
  const LEX_INIT_VIEWPORT_H = 460;
  const LEX_OVERSCAN_ROWS = 1;
  const ROMAN_RANKS = ['I', 'II', 'III', 'IV', 'V'];
  const renderRankStars = (rank: number) => '★'.repeat(Math.max(1, Math.min(5, rank)));

  const computeLexidexFiltered = (): MonsterDefinition[] => {
    const save = opts.save;
    const q = lexSearchQuery.trim().toLowerCase();
    if (lexFilter === 'all' && !lexSubRouteFilter && !q) {
      return allMonstersCached;
    }
    const qNum = q.startsWith('#') ? q.slice(1) : q;

    const out: MonsterDefinition[] = [];
    for (let i = 0; i < allMonstersCached.length; i++) {
      const m = allMonstersCached[i];
      if (lexFilter === 'starters' && !m.isStarter) continue;
      if (lexFilter === 'bosses' && !(m.isBoss || m.isAlphaWarden || m.isAscensionAce)) continue;
      if (lexFilter === 'mythical' && !m.isMythical) continue;
      if (lexFilter === 'caught' && !save.lexidex[m.id]?.caught) continue;
      if (lexFilter === 'pristine' && !save.lexidex[m.id]?.pristine) continue;
      if (
        lexFilter !== 'all' &&
        lexFilter !== 'starters' &&
        lexFilter !== 'bosses' &&
        lexFilter !== 'mythical' &&
        lexFilter !== 'caught' &&
        lexFilter !== 'pristine' &&
        m.biome !== lexFilter
      ) {
        continue;
      }

      if (lexSubRouteFilter) {
        const sr = m.subRoute ?? getSubRouteForMonster(m.id)?.id;
        if (sr !== lexSubRouteFilter) continue;
      }

      if (q) {
        const dexStr = String(m.dexNumber);
        const dexPadded = dexStr.padStart(3, '0');
        const hit =
          m.name.toLowerCase().includes(q) ||
          m.baseWord.toLowerCase().includes(q) ||
          m.glyph.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          dexStr === qNum ||
          dexPadded.includes(qNum) ||
          (m.subRoute ? m.subRoute.toLowerCase().includes(q) : false);
        if (!hit) continue;
      }

      out.push(m);
    }
    return out;
  };

  const renderLexidexCellHtml = (m: MonsterDefinition): string => {
    const save = opts.save;
    const entry = save.lexidex[m.id];
    const caught = Boolean(entry?.caught);
    const seen = Boolean(entry?.seen);
    const pristine = Boolean(entry?.pristine);
    const selected = m.id === selectedDexId;
    const worthRank = save.worthinessBySpecies?.[m.id]?.rank ?? (caught ? 1 : 0);

    const iconHtml = caught
      ? buildMonsterIconHtml(m, m.id, { size: 42 })
      : buildMonsterIconHtml(m, m.id, { silhouette: true, size: 42 });

    const label = caught || seen ? escapeHtml(m.name) : '???';
    const subTag = m.subRoute ? `<span style="font-size:8.5px;color:#8fa6bf;">${escapeHtml(m.subRoute)}</span>` : '';

    return `<button type="button" class="gk-lex-cell ${caught ? 'caught' : ''} ${selected ? 'selected' : ''}" data-action="select-dex" data-id="${escapeHtml(m.id)}">
      <div style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:0 2px;font-size:9.5px;color:var(--gk-muted);" class="gk-mono">
        <span>${formatDexNum(m.dexNumber)}</span>
        <span>${pristine ? '<span class="gk-pristine-star" title="Pristine Bond">★</span>' : subTag}</span>
      </div>
      <div style="width:42px;height:42px;display:flex;align-items:center;justify-content:center;">${iconHtml}</div>
      <div style="font-size:10.5px;font-weight:700;max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${caught ? 'var(--gk-ivory)' : 'var(--gk-muted)'};">${label}</div>
      ${caught && worthRank > 0 ? `<div class="gk-worth-stars" style="font-size:8.5px;line-height:1;" title="Worthiness Rank ${ROMAN_RANKS[worthRank - 1]}">${renderRankStars(worthRank)}</div>` : ''}
    </button>`;
  };

  const buildLexidexDetailHtml = (selectedDef: MonsterDefinition | undefined): string => {
    if (!selectedDef) {
      return '<div style="color:var(--gk-muted);padding:16px;text-align:center;">Select any Glyphkin to inspect stats, cry, and live Pristine palette.</div>';
    }
    const save = opts.save;
    const selectedEntry = save.lexidex[selectedDef.id];
    const isCaught = Boolean(selectedEntry?.caught);
    const isSeen = Boolean(selectedEntry?.seen);
    const worthProg = save.worthinessBySpecies?.[selectedDef.id];
    const worthRank = worthProg?.rank ?? (isCaught ? 1 : 0);
    const effCost = getEffectiveDraftCost(selectedDef, save);
    const baseCost = Math.max(1, Math.min(4, Math.round(selectedDef.draftCost ?? 2)));
    const subRouteMeta =
      (selectedDef.subRoute ? SUB_ROUTES.find((r) => r.id === selectedDef.subRoute) : undefined) ??
      getSubRouteForMonster(selectedDef.id);
    const subRouteBadge = selectedDef.subRoute || subRouteMeta?.id;
    const subRouteTitle = selectedDef.subRouteName || subRouteMeta?.name || '';
    const pedagogicalFocus =
      selectedDef.pedagogicalFocus ||
      subRouteMeta?.pedagogicalFocus ||
      (selectedDef.keyboardFocus?.length
        ? `Keys: ${selectedDef.keyboardFocus.slice(0, 8).map((k) => k.toUpperCase()).join(' ')}`
        : 'Home Row Mastery');

    const tagChips = (selectedDef.archetypeTags ?? [])
      .map((t) => `<span class="gk-tag-chip">${escapeHtml(t)}</span>`)
      .join(' ');

    const stats: Array<[string, number]> = [
      ['HP', selectedDef.baseStats.hp],
      ['ATK', selectedDef.baseStats.atk],
      ['DEF', selectedDef.baseStats.def],
      ['SPD', selectedDef.baseStats.spd],
    ];

    const movesHtml = contentRegistry
      .getMovesForMonster(selectedDef.id)
      .map((mv) => {
        const isSig = Boolean(selectedDef.signatureSkill && selectedDef.signatureSkill.moveId === mv.id);
        return `<span class="gk-move-chip" ${isSig ? 'style="border-color:#ffd866;color:#fff4c2;"' : ''} title="${escapeHtml(getMoveDisplayName(mv))} (${escapeHtml(mv.slot)}, Pwr ${mv.power || 'Buff'}): ${escapeHtml(mv.description)}">${isSig ? '★ ' : ''}${escapeHtml(getMoveDisplayName(mv))}</span>`;
      })
      .join(' ');
    const lexAbilityHtml =
      selectedDef.ability || selectedDef.signatureSkill
        ? `<div style="display:flex;flex-direction:column;gap:4px;">
             ${
               selectedDef.ability
                 ? `<div style="background:#132736;border:1px solid #59c9ff;border-radius:5px;padding:4px 7px;font-size:10.5px;">
                      <strong style="color:#8ae8ff;">⚡ ${escapeHtml(selectedDef.ability.name)}</strong>: <span style="color:#dff3ff;">${escapeHtml(selectedDef.ability.summary)}</span>
                    </div>`
                 : ''
             }
             ${
               selectedDef.signatureSkill
                 ? `<div style="background:#30210d;border:1px solid #ffd866;border-radius:5px;padding:4px 7px;font-size:10.5px;">
                      <strong style="color:#ffe680;">★ ${escapeHtml(selectedDef.signatureSkill.name)}</strong>: <span style="color:#fff4d1;">${escapeHtml(selectedDef.signatureSkill.description)}</span>
                    </div>`
                 : ''
             }
           </div>`
        : '';

    const roleBadge = selectedDef.isMythical
      ? '<span class="gk-tag-chip" style="border-color:#ffd754;color:#ffe999;">MYTHICAL</span>'
      : selectedDef.isBoss || selectedDef.isAlphaWarden || selectedDef.isAscensionAce
        ? '<span class="gk-tag-chip" style="border-color:#ff7b7b;color:#ffd0d0;">WARDEN / BOSS</span>'
        : selectedDef.isStarter
          ? '<span class="gk-tag-chip match">STARTER</span>'
          : '';

    const iconSrc =
      isCaught || detailPristinePreview
        ? selectedDef.iconUrl || `./assets/icons/${encodeURIComponent(selectedDef.id)}.webp`
        : `./assets/icons/${encodeURIComponent(selectedDef.id)}_sil.webp`;

    return `
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="gk-icon-box" style="width:66px;height:66px;border-color:${
          detailPristinePreview ? '#ffd754' : 'var(--gk-brass-light)'
        };box-shadow:${detailPristinePreview ? '0 0 10px rgba(255,215,84,0.4)' : 'none'};">
          <img
            src="${escapeHtml(iconSrc)}"
            alt="${escapeHtml(selectedDef.name)}"
            data-role="lex-detail-img"
            data-monster-id="${escapeHtml(selectedDef.id)}"
            class="gk-pixel"
            style="width:58px;height:58px;object-fit:contain;display:block;"
            onerror="this.style.opacity='0.35';"
          />
        </div>
        <div style="flex:1;min-width:0;">
          <div class="gk-mono" style="font-size:10.5px;color:var(--gk-muted);">${formatDexNum(
            selectedDef.dexNumber
          )} · ${escapeHtml(biomeLabel(selectedDef.biome))}</div>
          <div style="font-size:16.5px;font-weight:800;display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <span>${escapeHtml(selectedDef.name)}</span>
            ${
              selectedEntry?.pristine || detailPristinePreview
                ? '<span class="gk-pristine-star" title="Pristine Bond">★</span>'
                : ''
            }
          </div>
          <div style="display:flex;align-items:center;gap:5px;margin-top:3px;flex-wrap:wrap;">
            ${renderElementBadge(selectedDef.element)}
            <span class="gk-keycap" style="min-width:20px;height:20px;font-size:10.5px;">${escapeHtml(
              selectedDef.glyph
            )}</span>
            <span class="gk-mono" style="font-size:10.5px;color:var(--gk-muted);">"${escapeHtml(
              selectedDef.baseWord
            )}"</span>
            ${roleBadge}
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:4px;background:#141d28;border:1px solid #35475e;border-radius:5px;padding:6px 8px;font-size:10.5px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span>
            ${
              subRouteBadge
                ? `<span class="gk-tag-chip match" style="margin-right:4px;">Route ${escapeHtml(subRouteBadge)}</span>`
                : ''
            }
            <strong style="color:var(--gk-ivory);">${escapeHtml(subRouteTitle || biomeLabel(selectedDef.biome))}</strong>
          </span>
          <span class="gk-mono" style="color:${isCaught ? 'var(--gk-emerald)' : isSeen ? '#ffd754' : 'var(--gk-muted)'};">
            ${isCaught ? `Caught ${selectedEntry?.caughtCount ?? 1}×` : isSeen ? 'Seen' : 'Wild'}
          </span>
        </div>
        <div style="color:#a9bfd6;">
          <span style="color:var(--gk-muted);">Focus:</span> <strong style="color:#e6f2ff;">${escapeHtml(pedagogicalFocus)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span>
            <span style="color:var(--gk-muted);">Worthiness:</span>
            ${
              worthRank > 0
                ? `<strong class="gk-worth-stars"> ${renderRankStars(worthRank)} (${ROMAN_RANKS[worthRank - 1]})</strong>`
                : '<span style="color:var(--gk-muted);"> Unbound</span>'
            }
          </span>
          <span class="gk-mono" style="color:var(--gk-emerald);">
            Draft: ${effCost < baseCost ? `<s style="color:var(--gk-muted);">${baseCost}</s> ` : ''}${effCost} pt
          </span>
        </div>
      </div>

      ${tagChips ? `<div style="display:flex;gap:4px;flex-wrap:wrap;">${tagChips}</div>` : ''}

      <p style="margin:0;font-size:11.5px;line-height:1.4;color:#d6e0ec;">
        ${escapeHtml(deriveDexMetadata(selectedDef).dexEntry)}
      </p>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;font-size:10.5px;background:#131b26;border:1px solid #35475e;border-radius:5px;padding:5px 7px;">
        <div><span style="color:var(--gk-muted);">Height:</span> <strong class="gk-mono">${deriveDexMetadata(selectedDef).heightM.toFixed(1)}m (${formatHeightImperial(deriveDexMetadata(selectedDef).heightM)})</strong></div>
        <div><span style="color:var(--gk-muted);">Weight:</span> <strong class="gk-mono">${deriveDexMetadata(selectedDef).weightKg.toFixed(1)}kg (${formatWeightImperial(deriveDexMetadata(selectedDef).weightKg)})</strong></div>
        <div style="grid-column:1 / -1;color:#f0c259;font-weight:700;">${escapeHtml(deriveDexMetadata(selectedDef).category)}${selectedDef.evolution ? ` · Evolves Lv.${selectedDef.evolution.minLevel}` : ''}</div>
      </div>

      <div style="display:flex;flex-direction:column;gap:3px;">
        ${stats
          .map(
            ([lbl, val]) => `
            <div class="gk-stat-row" style="font-size:11px;">
              <span class="gk-mono" style="color:var(--gk-muted);font-weight:700;">${lbl}</span>
              <div class="gk-stat-bar-bg" style="height:7px;">
                <div class="gk-stat-bar-fill" style="width:${Math.min(100, Math.round((val / 120) * 100))}%;"></div>
              </div>
              <span class="gk-mono" style="text-align:right;font-weight:700;">${val}</span>
            </div>
          `
          )
          .join('')}
      </div>

      ${lexAbilityHtml}

      <div>
        <div style="font-size:10px;color:var(--gk-muted);margin-bottom:3px;font-weight:700;">SIGNATURE MOVES</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">${movesHtml}</div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-top:auto;padding-top:6px;border-top:1px solid #304054;flex-wrap:wrap;">
        <button type="button" class="gk-btn gk-btn-sm gk-btn-primary" data-action="open-full-dex" data-id="${escapeHtml(
          selectedDef.id
        )}">📖 Full Entry</button>
        <button type="button" class="gk-btn gk-btn-sm ${detailPristinePreview ? 'gk-btn-primary' : ''}" data-action="toggle-pristine-preview" data-id="${escapeHtml(
          selectedDef.id
        )}">${detailPristinePreview ? '★ ON' : '★ Shiny'}</button>
        <button type="button" class="gk-btn gk-btn-sm gk-btn-amber" data-action="play-cry" data-id="${escapeHtml(
          selectedDef.id
        )}">🔊 Cry</button>
      </div>
    `;
  };

  const renderLexidexTab = (): string => {
    const save = opts.save;
    let caughtCount = 0;
    let seenCount = 0;
    let pristineCount = 0;
    const lexValues = Object.values(save.lexidex);
    for (let i = 0; i < lexValues.length; i++) {
      const e = lexValues[i];
      if (e.caught) caughtCount++;
      if (e.seen) seenCount++;
      if (e.pristine) pristineCount++;
    }

    lexFilteredList = computeLexidexFiltered();
    let selectedDef = contentRegistry.getMonster(selectedDexId);
    if (!selectedDef && allMonstersCached[0]) {
      selectedDexId = allMonstersCached[0].id;
      selectedDef = allMonstersCached[0];
    }

    const biomeFilterBtns = BIOME_ORDER.map((bId, idx) => {
      const shortNames = [
        '1:Meadows',
        '2:Canopy',
        '3:Caverns',
        '4:Citadel',
        '5:Foundry',
        '6:Abyss',
        '7:Reef',
        '8:Dunes',
        '9:Scriptorium',
        '10:Spire',
      ];
      return `<button type="button" class="gk-tab-btn ${lexFilter === bId ? 'active' : ''}" style="padding:3px 7px;font-size:10.5px;" data-action="lex-filter" data-filter="${bId}">${shortNames[idx] ?? `${idx + 1}:${bId}`}</button>`;
    }).join('');

    const subRouteOptions = lexSubRouteFilter
      ? SUB_ROUTES.map(
          (r) =>
            `<option value="${r.id}" ${lexSubRouteFilter === r.id ? 'selected' : ''}>${r.id} · ${escapeHtml(r.name)}</option>`
        ).join('')
      : subRouteOptionsDefault;

    // Pre-render initial virtual window inline using fixed viewport estimate (Math.ceil(460 / LEX_ROW_H))
    // so zero layout queries (scrollHeight/offsetHeight/clientHeight) and zero double innerHTML parses run on open!
    const totalItems = lexFilteredList.length;
    const totalRows = Math.ceil(totalItems / cachedCols);
    const spacerH = Math.max(1, totalRows) * LEX_ROW_H;
    const initialVisibleRows = Math.ceil(LEX_INIT_VIEWPORT_H / LEX_ROW_H);
    const initialEndRow = Math.min(totalRows, initialVisibleRows);
    let initialWindowHtml = '';
    if (totalItems === 0) {
      lexLastStartRow = -1;
      lexLastEndRow = -1;
      initialWindowHtml =
        '<div style="grid-column:1/-1;color:var(--gk-muted);padding:18px;text-align:center;">No matching Glyphkin found.</div>';
    } else {
      lexLastStartRow = 0;
      lexLastEndRow = initialEndRow;
      const endIdx = Math.min(totalItems, initialEndRow * cachedCols);
      const parts: string[] = [];
      for (let i = 0; i < endIdx; i++) {
        parts.push(renderLexidexCellHtml(lexFilteredList[i]));
      }
      initialWindowHtml = parts.join('');
    }

    return `
      <div>
        <div class="gk-lex-toolbar">
          <div class="gk-lex-top-strip">
            <div style="display:flex;gap:10px;font-size:12px;align-items:center;flex-wrap:wrap;">
              <span>Caught: <strong class="gk-mono" style="color:var(--gk-emerald);">${caughtCount}/${allMonstersCached.length}</strong></span>
              <span>Seen: <strong class="gk-mono">${seenCount}</strong></span>
              <span><span class="gk-pristine-star">★</span> Pristine: <strong class="gk-mono" style="color:#ffd754;">${pristineCount}</strong></span>
              <span class="gk-mono" style="font-size:11px;color:var(--gk-muted);" data-role="lex-match-count">Showing ${lexFilteredList.length}</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <input
                type="search"
                class="gk-lex-search"
                data-action="lex-search"
                value="${escapeHtml(lexSearchQuery)}"
                placeholder="Search name, #dex, glyph, word..."
                aria-label="Search Lexidex"
              />
              <select class="gk-lex-select" data-action="lex-subroute" aria-label="Filter by Sub-Route">
                <option value="">All Sub-Routes (1A–10C)</option>
                ${subRouteOptions}
              </select>
              <button
                type="button"
                class="gk-btn gk-btn-sm gk-btn-amber"
                data-action="open-full-dex-top"
                title="Open Full Illustrated 4-Pose &amp; Evolution Tree Encyclopedia"
              >📖 Illustrated View</button>
            </div>
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <button type="button" class="gk-tab-btn ${lexFilter === 'all' ? 'active' : ''}" style="padding:3px 7px;font-size:10.5px;" data-action="lex-filter" data-filter="all">All ${allMonstersCached.length}</button>
            <button type="button" class="gk-tab-btn ${lexFilter === 'starters' ? 'active' : ''}" style="padding:3px 7px;font-size:10.5px;" data-action="lex-filter" data-filter="starters">Starters ${startersCount}</button>
            ${biomeFilterBtns}
            <button type="button" class="gk-tab-btn ${lexFilter === 'bosses' ? 'active' : ''}" style="padding:3px 7px;font-size:10.5px;" data-action="lex-filter" data-filter="bosses">Wardens &amp; Bosses ${bossesCount}</button>
            <button type="button" class="gk-tab-btn ${lexFilter === 'mythical' ? 'active' : ''}" style="padding:3px 7px;font-size:10.5px;" data-action="lex-filter" data-filter="mythical">Mythicals ${mythicalsCount}</button>
            <button type="button" class="gk-tab-btn ${lexFilter === 'caught' ? 'active' : ''}" style="padding:3px 7px;font-size:10.5px;" data-action="lex-filter" data-filter="caught">Caught (${caughtCount})</button>
            <button type="button" class="gk-tab-btn ${lexFilter === 'pristine' ? 'active' : ''}" style="padding:3px 7px;font-size:10.5px;" data-action="lex-filter" data-filter="pristine">★ Pristine (${pristineCount})</button>
          </div>
        </div>
        <div class="gk-lex-layout">
          <div class="gk-lex-grid-scroll" data-role="lex-vscroll">
            <div class="gk-lex-vspacer" data-role="lex-vspacer" style="height:${spacerH}px;">
              <div class="gk-lex-vwindow" data-role="lex-vwindow" style="transform:translate3d(0, 0, 0);">${initialWindowHtml}</div>
            </div>
          </div>
          <div class="gk-lex-detail" data-role="lex-detail">${buildLexidexDetailHtml(selectedDef)}</div>
        </div>
      </div>
    `;
  };

  const renderStatsTab = (): string => {
    const stats = opts.save.stats;
    const bossProg = getBossGateProgress(opts.save);

    // Combine all tracked keys from keyAttempts + weakKeys and sort by highest friction (error rate desc)
    const keySet = new Set<string>([
      ...Object.keys(stats.keyAttempts ?? {}),
      ...Object.keys(stats.weakKeys ?? {}),
    ]);

    const keyRows = Array.from(keySet)
      .filter((k) => k.trim().length > 0)
      .map((k) => {
        const attempts = stats.keyAttempts[k] ?? 0;
        const errors = stats.keyErrors[k] ?? 0;
        const friction =
          stats.weakKeys[k] ?? (attempts > 0 ? Math.min(1, errors / Math.max(attempts, 3)) : 0);
        const accuracy =
          attempts > 0
            ? Math.max(0, Math.min(100, Math.round(((attempts - errors) / attempts) * 100)))
            : Math.round((1 - friction) * 100);
        return { key: k, attempts, errors, friction, accuracy };
      })
      .sort((a, b) => b.friction - a.friction || b.errors - a.errors || a.key.localeCompare(b.key));

    const weakKeysHtml =
      keyRows.length > 0
        ? keyRows
            .slice(0, 18)
            .map((row) => {
              const barColor =
                row.accuracy < 80 ? '#e54b4b' : row.accuracy < 93 ? '#f7b538' : '#2ee877';
              return `
                <div style="display:grid;grid-template-columns:36px 1fr 130px;align-items:center;gap:10px;padding:5px 8px;background:#17212e;border:1px solid #304157;border-radius:5px;">
                  <span class="gk-keycap">${escapeHtml(row.key.toUpperCase())}</span>
                  <div class="gk-stat-bar-bg" style="height:10px;">
                    <div style="width:${row.accuracy}%;height:100%;background:${barColor};"></div>
                  </div>
                  <div class="gk-mono" style="font-size:11px;text-align:right;color:var(--gk-muted);">
                    <strong style="color:${barColor};">${row.accuracy}%</strong> · ${row.errors}/${Math.max(
                row.attempts,
                row.errors
              )} err
                  </div>
                </div>
              `;
            })
            .join('')
        : `<div style="background:#17212e;border:1px dashed #3d4f66;border-radius:6px;padding:18px;text-align:center;color:var(--gk-muted);font-size:13px;">
             Battle wild Glyphkin in Home-Row Meadows to record your per-key typing accuracy and weak-key practice insights!
           </div>`;

    return `
      <div>
        <div class="gk-kpi-grid">
          <div class="gk-kpi-card">
            <div class="gk-kpi-value">${Math.round(stats.rollingWpm)}</div>
            <div class="gk-kpi-label">Rolling WPM</div>
          </div>
          <div class="gk-kpi-card">
            <div class="gk-kpi-value">${stats.totalWordsTyped}</div>
            <div class="gk-kpi-label">Total Words Typed</div>
          </div>
          <div class="gk-kpi-card">
            <div class="gk-kpi-value">${stats.accuracyStreak95}</div>
            <div class="gk-kpi-label">95%+ Acc Streak</div>
          </div>
          <div class="gk-kpi-card">
            <div class="gk-kpi-value">${stats.battlesWon} / ${stats.battlesFought}</div>
            <div class="gk-kpi-label">Battles Won</div>
          </div>
        </div>
        <div style="background:#17212e;border:1px solid #3a4c64;border-radius:6px;padding:10px 12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:12.5px;">
          <span>
            <strong>Scribe Master Gate:</strong>
            ${
              opts.save.flags.homeRowSeal
                ? '<span style="color:#ffd754;font-weight:800;"> ★ HOME-ROW SEAL EARNED!</span>'
                : bossProg.unlocked
                ? '<span style="color:var(--gk-emerald);font-weight:800;"> UNLOCKED! Challenge Typorex at the Northeast Gate!</span>'
                : ` Catch ${bossProg.remainingCatches} more wild Glyphkin OR win ${bossProg.remainingBattles} more battles.`
            }
          </span>
          <span class="gk-mono" style="color:var(--gk-muted);">Clean Word Streak: ${stats.cleanWordStreak}</span>
        </div>

        <h3 class="gk-section-heading">Hall of Scribes — Earned Gym Seals (${Object.keys(opts.save.earnedSeals ?? {}).length} / ${BIOME_ORDER.length})</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;margin-bottom:14px;">
          ${(
            [
              { id: 'HomeRowMeadows', name: 'Home-Row Seal', glyph: 'F·J' },
              { id: 'CanopyReach', name: 'Canopy Seal', glyph: 'Q·P' },
              { id: 'SunkenCaverns', name: 'Cavern Seal', glyph: 'Z·M' },
              { id: 'TwinPeakCitadel', name: 'Citadel Seal', glyph: '⇧' },
              { id: 'ClockworkFoundry', name: 'Foundry Seal', glyph: '0·9' },
              { id: 'InkwellAbyss', name: 'Abyssal Seal', glyph: '✒' },
              { id: 'CoralScriptReef', name: 'Reef Seal', glyph: '·,;' },
              { id: 'AmberglassDunes', name: 'Dunes Seal', glyph: 'TH' },
              { id: 'VerdantScriptorium', name: 'Scriptorium Seal', glyph: '{ }' },
              { id: 'PrismaticSpire', name: 'Prismatic Seal', glyph: '✦' },
            ] as const
          )
            .map((seal) => {
              const rec = opts.save.earnedSeals?.[seal.id];
              const earned =
                Boolean(rec) ||
                Boolean(opts.save.flags.biomeSeals?.[seal.id]) ||
                (seal.id === 'HomeRowMeadows' && Boolean(opts.save.flags.homeRowSeal));
              return `
                <div style="padding:8px;border-radius:8px;text-align:center;border:2px solid ${
                  earned ? '#ffd754' : '#304157'
                };background:${earned ? 'linear-gradient(180deg,#2c2a1d 0%,#1a1f2d 100%)' : '#141c28'};">
                  <img src="./assets/seals/${seal.id}.webp" alt="${seal.name}" onerror="this.style.display='none';" style="width:40px;height:40px;image-rendering:pixelated;filter:${
                earned ? 'drop-shadow(0 0 8px rgba(255,215,84,0.65))' : 'grayscale(1) brightness(0.35)'
              };" />
                  <div style="font-size:11px;font-weight:900;color:${earned ? '#fff0b3' : '#73859c'};margin-top:4px;">${seal.name}</div>
                  <div class="gk-mono" style="font-size:10px;color:${earned ? '#7bf2a6' : '#586a80'};">
                    ${rec ? `${Math.round(rec.bestWpm)} WPM · ${Math.round(rec.accuracy)}%` : earned ? '★ EARNED' : `${seal.glyph} LOCKED`}
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
        <h3 class="gk-section-heading">Weak-Key Accuracy Breakdown (Highest Friction First)</h3>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${weakKeysHtml}
        </div>
      </div>
    `;
  };

  const renderSettingsTab = (): string => {
    const s = opts.save.settings;
    const volPct = Math.round((s.masterVolume ?? 0.75) * 100);
    const musicPct = Math.round((s.musicVolume ?? 0.85) * 100);
    const sfxPct = Math.round((s.sfxVolume ?? 0.9) * 100);
    const voicePct = Math.round((s.voiceVolume ?? 0.95) * 100);
    const voiceOn = s.voiceNarration !== false;
    const desktopMode = isDesktopRuntime();
    const fsActive = isFullscreenActive();
    const activeLayout = normalizeKeyboardLayout(s.keyboardLayout);
    const activeDifficulty = detectDifficultyPreset(s);
    const tempoVal = Number((s.tempoScale ?? 1.0).toFixed(2));
    return `
      <div>
        <h3 class="gk-section-heading">Difficulty Preset ${
          activeDifficulty === 'custom'
            ? '<span class="gk-mono" style="margin-left:8px;padding:1px 6px;border-radius:4px;border:1px solid #ffd754;color:#ffe699;font-size:10px;">✦ CUSTOM</span>'
            : ''
        }</h3>
        <div style="font-size:11.5px;color:#b8d7eb;margin-bottom:8px;">
          Switch difficulty presets or customize any individual setting below at any time — changes apply immediately and save automatically.
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin-bottom:14px;">
          ${DIFFICULTY_PRESET_ORDER.map((pid) => {
            const p = DIFFICULTY_PRESETS[pid];
            const active = activeDifficulty === pid;
            return `
              <button
                type="button"
                data-difficulty-preset="${pid}"
                style="text-align:left;padding:10px 12px;border-radius:7px;cursor:pointer;border:2px solid ${
                  active ? 'var(--gk-emerald)' : '#445770'
                };background:${
                  active ? 'linear-gradient(180deg,#1f3b35 0%,#16282a 100%)' : '#17212e'
                };color:var(--gk-ivory);"
              >
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:3px;">
                  <span style="font-size:12.5px;font-weight:800;color:${
                    active ? 'var(--gk-emerald)' : 'var(--gk-ivory)'
                  };">${active ? '● ' : '○ '}${escapeHtml(p.name)}</span>
                  <span class="gk-mono" style="font-size:9.5px;color:${p.accentHex};">${escapeHtml(p.badge ?? p.shortLabel)}</span>
                </div>
                <div style="font-size:11px;line-height:1.32;color:#bfd0e2;">${escapeHtml(p.tagline)}</div>
              </button>
            `;
          }).join('')}
        </div>

        <h3 class="gk-section-heading">Keyboard Layout &amp; Touch-Typing Ergonomics</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:8px;margin-bottom:8px;">
          ${KEYBOARD_LAYOUT_ORDER.map((lid) => {
            const spec = KEYBOARD_LAYOUTS[lid];
            const active = activeLayout === lid;
            return `
              <button
                type="button"
                data-keyboard-layout="${lid}"
                style="text-align:left;padding:9px 11px;border-radius:7px;cursor:pointer;border:2px solid ${
                  active ? 'var(--gk-emerald)' : '#445770'
                };background:${
                  active ? 'linear-gradient(180deg,#1f3b35 0%,#16282a 100%)' : '#17212e'
                };color:var(--gk-ivory);"
              >
                <div style="font-size:12.5px;font-weight:800;color:${
                  active ? 'var(--gk-emerald)' : 'var(--gk-ivory)'
                };margin-bottom:2px;">${active ? '● ' : '○ '}${escapeHtml(spec.label)}</div>
                <div class="gk-mono" style="font-size:10.5px;color:#ffd754;margin-bottom:3px;">${escapeHtml(
                  spec.homeRowLabel
                )}</div>
                <div style="font-size:10.5px;line-height:1.3;color:#bfd0e2;">${escapeHtml(
                  spec.description
                )}</div>
              </button>
            `;
          }).join('')}
        </div>
        <label class="gk-setting-row" style="cursor:pointer;margin-bottom:12px;">
          <div>
            <div style="font-weight:700;">Finger-Posture Hesitation Hints</div>
            <div style="font-size:12px;color:var(--gk-muted);">Gently displays which home-row finger reaches the target key after 1.6s hesitation or repeated typos.</div>
          </div>
          <input type="checkbox" data-setting="fingerGuideHints" ${s.fingerGuideHints !== false ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
        </label>

        <h3 class="gk-section-heading">Typing &amp; Battle Pacing</h3>
        <label class="gk-setting-row" style="cursor:pointer;">
          <div>
            <div style="font-weight:700;">Cozy Mode</div>
            <div style="font-size:12px;color:var(--gk-muted);">Pauses the enemy ATB timer for relaxed, pressure-free turn-based typing.</div>
          </div>
          <input type="checkbox" data-setting="cozyMode" ${s.cozyMode ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
        </label>
        <label class="gk-setting-row" style="cursor:pointer;">
          <div>
            <div style="font-weight:700;">Veteran Mode</div>
            <div style="font-size:12px;color:var(--gk-muted);">Unlocks full-dictionary multi-row words globally right away.</div>
          </div>
          <input type="checkbox" data-setting="veteranMode" ${s.veteranMode ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
        </label>
        <label class="gk-setting-row" style="cursor:pointer;">
          <div>
            <div style="font-weight:700;">Auto-Heal &amp; Revive After Battle</div>
            <div style="font-size:12px;color:var(--gk-muted);">OFF (Default): HP &amp; fainted states persist between battles—heal with Potions, Revives &amp; Dojo Clinic. ON: Auto-heals squad after battles &amp; makes Dojo healing free.</div>
          </div>
          <input type="checkbox" data-setting="autoHealAfterBattle" ${s.autoHealAfterBattle ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
        </label>
        <label class="gk-setting-row" style="cursor:pointer;">
          <div>
            <div style="font-weight:700;">Adaptive Tempo</div>
            <div style="font-size:12px;color:var(--gk-muted);">Automatically scales enemy speed to match your rolling WPM.</div>
          </div>
          <input type="checkbox" data-setting="adaptiveTempo" ${s.adaptiveTempo ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
        </label>
        <div class="gk-setting-row">
          <div>
            <div style="font-weight:700;">Battle Tempo Speed</div>
            <div style="font-size:12px;color:var(--gk-muted);">
              Multiplier for enemy attack speed &amp; parry pace: <span id="gk-tempo-label" class="gk-mono" style="color:var(--gk-brass-light);">${tempoVal.toFixed(2)}×</span> (0.50× calm · 1.00× default · 2.00× turbo)
            </div>
          </div>
          <input type="range" min="50" max="200" step="5" value="${Math.round(tempoVal * 100)}" data-setting="tempoScale" style="width:140px;accent-color:var(--gk-brass-light);" />
        </div>

        <h3 class="gk-section-heading" style="margin-top:14px;">Soul-Binding Catch Mode</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin-bottom:8px;">
          ${(
            [
              {
                id: 'chance',
                title: 'Standard · Chance % (Default)',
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
                <button
                  type="button"
                  data-catch-mode="${opt.id}"
                  style="text-align:left;padding:10px 12px;border-radius:7px;cursor:pointer;border:2px solid ${
                    active ? 'var(--gk-emerald)' : '#445770'
                  };background:${
                    active ? 'linear-gradient(180deg,#1f3b35 0%,#16282a 100%)' : '#17212e'
                  };color:var(--gk-ivory);"
                >
                  <div style="font-size:12.5px;font-weight:800;color:${
                    active ? 'var(--gk-emerald)' : 'var(--gk-ivory)'
                  };margin-bottom:4px;">${active ? '● ' : '○ '}${opt.title}</div>
                  <div style="font-size:11.5px;line-height:1.35;color:#bfd0e2;">${opt.desc}</div>
                </button>
              `;
            })
            .join('')}
        </div>

        <h3 class="gk-section-heading" style="margin-top:14px;">Screen Shake &amp; Impact Comfort</h3>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:8px;">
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
                <button
                  type="button"
                  data-screen-shake="${opt.id}"
                  style="text-align:left;padding:9px 11px;border-radius:7px;cursor:pointer;border:2px solid ${
                    active ? 'var(--gk-emerald)' : '#445770'
                  };background:${
                    active ? 'linear-gradient(180deg,#1f3b35 0%,#16282a 100%)' : '#17212e'
                  };color:var(--gk-ivory);"
                >
                  <div style="font-size:12.5px;font-weight:800;color:${
                    active ? 'var(--gk-emerald)' : 'var(--gk-ivory)'
                  };margin-bottom:3px;">${active ? '● ' : '○ '}${opt.title}</div>
                  <div style="font-size:11px;line-height:1.3;color:#bfd0e2;">${opt.desc}</div>
                </button>
              `;
            })
            .join('')}
        </div>

        <h3 class="gk-section-heading" style="margin-top:14px;">Audio &amp; Voice Narration</h3>
        <div class="gk-setting-row">
          <div>
            <div style="font-weight:700;">Master Volume</div>
            <div style="font-size:12px;color:var(--gk-muted);">Overall output: <span id="gk-vol-label" class="gk-mono">${volPct}%</span></div>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <input type="range" min="0" max="100" value="${volPct}" data-setting="masterVolume" style="width:130px;accent-color:var(--gk-brass-light);" />
            <button class="gk-btn gk-btn-sm ${s.muted ? 'gk-btn-danger' : ''}" data-action="toggle-mute">
              ${s.muted ? 'Unmute' : 'Mute'}
            </button>
          </div>
        </div>
        <div class="gk-setting-row" style="margin-top:6px;">
          <div>
            <div style="font-weight:700;">Music · SFX · Character Voice Mix</div>
            <div style="font-size:11.5px;color:var(--gk-muted);">
              Music <span id="gk-music-vol-label" class="gk-mono">${musicPct}%</span> ·
              SFX <span id="gk-sfx-vol-label" class="gk-mono">${sfxPct}%</span> ·
              Voice <span id="gk-voice-vol-label" class="gk-mono">${voicePct}%</span>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#bfd0e2;">
              Music
              <input type="range" min="0" max="100" value="${musicPct}" data-setting="musicVolume" style="width:76px;accent-color:#63d8ff;" />
            </label>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#bfd0e2;">
              SFX
              <input type="range" min="0" max="100" value="${sfxPct}" data-setting="sfxVolume" style="width:76px;accent-color:var(--gk-emerald);" />
            </label>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#bfd0e2;">
              Voice
              <input type="range" min="0" max="100" value="${voicePct}" data-setting="voiceVolume" style="width:76px;accent-color:#f472b6;" />
            </label>
          </div>
        </div>
        <label class="gk-setting-row" style="margin-top:6px;cursor:pointer;">
          <div>
            <div style="font-weight:700;">Character Voice Narration (Read-Aloud)</div>
            <div style="font-size:12px;color:var(--gk-muted);">Spoken character voices for cutscenes, Scribe Masters, Trainers, NPCs &amp; Field Manual.</div>
          </div>
          <input type="checkbox" data-setting="voiceNarration" ${voiceOn ? 'checked' : ''} style="width:18px;height:18px;accent-color:#f472b6;" />
        </label>

        <h3 class="gk-section-heading" style="margin-top:14px;">Display &amp; Credits</h3>
        <div class="gk-setting-row">
          <div>
            <div style="font-weight:700;">Window Display Mode</div>
            <div style="font-size:12px;color:var(--gk-muted);">Press <span class="gk-keycap" style="height:18px;font-size:10px;">F11</span> or <span class="gk-keycap" style="height:18px;font-size:10px;">ALT+ENTER</span> anytime to toggle fullscreen.</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="gk-btn gk-btn-sm ${fsActive ? 'gk-btn-primary' : ''}" data-action="toggle-fullscreen">
              ${fsActive ? 'Exit Fullscreen' : 'Fullscreen (F11)'}
            </button>
            <button class="gk-btn gk-btn-sm" data-action="open-credits">Credits &amp; Licenses</button>
          </div>
        </div>

        <h3 class="gk-section-heading" style="margin-top:14px;">Save Data — Slot ${saveStore.getActiveSlotId()} of 10 (IndexedDB + Portable JSON)</h3>
        <div style="background:#19222f;border:1px solid #3b4c63;border-radius:6px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:11.5px;color:var(--gk-muted);">
            Currently playing <strong style="color:var(--gk-emerald);">Save Slot ${saveStore.getActiveSlotId()}</strong> (${escapeHtml(opts.save.playerName)}). Return to Title Menu anytime to switch between all 10 save slots.
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button class="gk-btn gk-btn-sm gk-btn-primary" data-action="export-save">Export Save JSON</button>
            <button class="gk-btn gk-btn-sm gk-btn-amber" data-action="import-save">Import Save JSON</button>
            <label class="gk-btn gk-btn-sm" style="display:inline-flex;align-items:center;">
              Load .json File
              <input type="file" accept=".json,application/json" data-action="import-file" style="display:none;" />
            </label>
          </div>
          <textarea class="gk-textarea" id="gk-save-json-area" placeholder="Exported save JSON appears here, or paste a Glyphkin save JSON bundle to import...">${escapeHtml(
            exportPreviewText
          )}</textarea>
          ${
            saveStatusMessage
              ? `<div style="font-size:12px;font-weight:700;color:${
                  saveStatusIsError ? '#ff7b7b' : 'var(--gk-emerald)'
                };">${escapeHtml(saveStatusMessage)}</div>`
              : ''
          }
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:14px;padding-top:10px;border-top:1px solid #304054;">
          <button class="gk-btn gk-btn-danger" data-action="return-title">Return to Title</button>
          ${desktopMode ? '<button class="gk-btn gk-btn-danger" data-action="quit-desktop">Quit to Desktop</button>' : ''}
        </div>
      </div>
    `;
  };

  const render = () => {
    const prevBodyScroll =
      activeTab === 'settings'
        ? backdrop.querySelector<HTMLElement>('.gk-modal-body')?.scrollTop ?? 0
        : 0;
    const lexStartMs = activeTab === 'lexidex' ? performance.now() : 0;
    if (lexScrollRaf !== null) {
      cancelAnimationFrame(lexScrollRaf);
      lexScrollRaf = null;
    }

    const eco = ensureSaveEconomy(opts.save);
    const bodyHtml =
      activeTab === 'party'
        ? renderPartyTab()
        : activeTab === 'lexidex'
        ? renderLexidexTab()
        : activeTab === 'stats'
        ? renderStatsTab()
        : renderSettingsTab();

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell">
        <div class="gk-modal-header">
          <h2 class="gk-modal-title">SCRIBE MENU</h2>
          <div class="gk-tabs">
            <button class="gk-tab-btn ${activeTab === 'party' ? 'active' : ''}" data-tab="party">Party &amp; Box</button>
            <button class="gk-tab-btn ${activeTab === 'lexidex' ? 'active' : ''}" data-tab="lexidex">Lexidex</button>
            <button class="gk-tab-btn ${activeTab === 'stats' ? 'active' : ''}" data-tab="stats">Typing Stats</button>
            <button class="gk-tab-btn ${activeTab === 'settings' ? 'active' : ''}" data-tab="settings">Settings &amp; Save</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            ${
              opts.onOpenMultiplayer
                ? `<button class="gk-btn gk-btn-sm" style="border-color:#63d8ff;color:#dbf7ff;" data-action="open-multiplayer">🌐 Co-Op</button>`
                : ''
            }
            <span class="gk-nibs-pill" data-role="pause-nibs-pill" title="Copper Nibs">🪙 ${eco.copperNibs} NIBS</span>
            <button class="gk-btn gk-btn-sm" data-action="close-modal">Close (ESC)</button>
          </div>
        </div>
        <div class="gk-modal-body">${bodyHtml}</div>
      </div>
    `;

    if (activeTab === 'settings' && prevBodyScroll > 0) {
      const nextBody = backdrop.querySelector<HTMLElement>('.gk-modal-body');
      if (nextBody) nextBody.scrollTop = prevBodyScroll;
    }

    // Wire tab switches
    backdrop.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = (btn.dataset.tab as PauseTabId) ?? 'party';
        soundManager.playSfx('ui_click');
        render();
      });
    });

    // Wire close button
    backdrop.querySelector('[data-action="close-modal"]')?.addEventListener('click', closeWithCallback);
    backdrop.querySelector('[data-action="open-multiplayer"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      closeWithCallback();
      opts.onOpenMultiplayer?.();
    });

    // Wire Party, Satchel & Box actions (only when Party tab is mounted)
    if (activeTab === 'party') {
      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="make-lead"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = btn.dataset.uid;
          const idx = opts.save.party.findIndex((m) => m.uid === uid);
          if (idx > 0) {
            const [picked] = opts.save.party.splice(idx, 1);
            opts.save.party.unshift(picked);
            soundManager.playSfx('ui_click');
            persistAndNotify(opts.save);
            render();
          }
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="to-box"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = btn.dataset.uid;
          if (opts.save.party.length <= 1) return;
          const idx = opts.save.party.findIndex((m) => m.uid === uid);
          if (idx >= 0) {
            const [moved] = opts.save.party.splice(idx, 1);
            opts.save.box.push(moved);
            soundManager.playSfx('ui_click');
            persistAndNotify(opts.save);
            render();
          }
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="to-party"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = btn.dataset.uid;
          if (opts.save.party.length >= 3) return;
          const idx = opts.save.box.findIndex((m) => m.uid === uid);
          if (idx >= 0) {
            const [moved] = opts.save.box.splice(idx, 1);
            opts.save.party.push(moved);
            soundManager.playSfx('ui_click');
            persistAndNotify(opts.save);
            render();
          }
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="swap-box-party"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const boxIdx = Number(btn.dataset.boxIdx);
          const partyIdx = Number(btn.dataset.partyIdx);
          if (
            !Number.isFinite(boxIdx) ||
            !Number.isFinite(partyIdx) ||
            boxIdx < 0 ||
            boxIdx >= opts.save.box.length ||
            partyIdx < 0 ||
            partyIdx >= opts.save.party.length
          ) {
            return;
          }
          const fromBox = opts.save.box[boxIdx];
          opts.save.box[boxIdx] = opts.save.party[partyIdx];
          opts.save.party[partyIdx] = fromBox;
          soundManager.playSfx('ui_click');
          persistAndNotify(opts.save);
          render();
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="inspect-mon"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const loc = btn.dataset.loc === 'box' ? 'box' : 'party';
          const idx = Number(btn.dataset.idx ?? 0);
          const targetMon = loc === 'box' ? opts.save.box[idx] : opts.save.party[idx];
          if (!targetMon) return;
          soundManager.playSfx('ui_click');
          openMonsterInspectorModal({
            save: opts.save,
            monster: targetMon,
            location: loc,
            partyIndex: loc === 'party' ? idx : undefined,
            initialMoveId: btn.dataset.moveId || undefined,
            onSaveChanged: () => {
              persistAndNotify(opts.save);
            },
            onClose: () => {
              if (!closed) render();
            },
          });
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="open-move-loadout"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pIdx = Number(btn.dataset.pidx ?? 0);
          if (!opts.save.party[pIdx]) return;
          soundManager.playSfx('ui_click');
          openMoveLoadoutModal({
            save: opts.save,
            partyIndex: pIdx,
            onChanged: () => {
              persistAndNotify(opts.save);
            },
            onClose: () => {
              if (!closed) render();
            },
          });
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="claim-milestone-trait"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pIdx = Number(btn.dataset.pidx ?? 0);
          const targetMon = opts.save.party[pIdx];
          if (!targetMon) return;
          const unclaimed = getUnclaimedMilestoneTraitLevels(targetMon);
          if (unclaimed.length === 0) return;
          const milestoneLv = unclaimed[0];
          const ownedTraits = Array.from(
            new Set(opts.save.party.flatMap((m) => m.traitIds ?? []))
          );
          const choices = draftTraitChoices(opts.save.party, ownedTraits, 3);
          if (choices.length === 0) {
            markMilestoneTraitClaimed(targetMon, milestoneLv);
            persistAndNotify(opts.save);
            render();
            return;
          }
          soundManager.playSfx('ui_click');
          let rerollsLeft = 1;
          openTraitDraftOverlay({
            targetMember: targetMon,
            squad: opts.save.party,
            choices,
            rerollsRemaining: rerollsLeft,
            onReroll: () => {
              rerollsLeft = Math.max(0, rerollsLeft - 1);
              return {
                choices: draftTraitChoices(opts.save.party, ownedTraits, 3),
                rerollsRemaining: rerollsLeft,
              };
            },
            onSelect: (trait) => {
              if (!targetMon.traitIds) targetMon.traitIds = [];
              if (!targetMon.traitIds.includes(trait.id)) {
                targetMon.traitIds.push(trait.id);
              }
              markMilestoneTraitClaimed(targetMon, milestoneLv);
              persistAndNotify(opts.save);
              if (!closed) render();
            },
          });
        });
      });

      backdrop.querySelector<HTMLInputElement>('[data-role="box-search"]')?.addEventListener('input', (ev) => {
        const inputEl = ev.currentTarget as HTMLInputElement;
        const caret = inputEl.selectionStart ?? inputEl.value.length;
        boxFilter.query = inputEl.value;
        render();
        const nextInput = backdrop.querySelector<HTMLInputElement>('[data-role="box-search"]');
        if (nextInput) {
          nextInput.focus();
          try {
            nextInput.setSelectionRange(caret, caret);
          } catch {
            // Ignore selection range errors on search inputs
          }
        }
      });

      backdrop.querySelector<HTMLSelectElement>('[data-role="box-element"]')?.addEventListener('change', (ev) => {
        boxFilter.element = ((ev.currentTarget as HTMLSelectElement).value || 'all') as BoxFilterState['element'];
        soundManager.playSfx('ui_click');
        render();
      });

      backdrop.querySelector<HTMLSelectElement>('[data-role="box-status"]')?.addEventListener('change', (ev) => {
        boxFilter.status = ((ev.currentTarget as HTMLSelectElement).value || 'all') as BoxFilterState['status'];
        soundManager.playSfx('ui_click');
        render();
      });

      backdrop.querySelector<HTMLSelectElement>('[data-role="box-sort"]')?.addEventListener('change', (ev) => {
        boxFilter.sort = ((ev.currentTarget as HTMLSelectElement).value || 'recent') as BoxFilterState['sort'];
        soundManager.playSfx('ui_click');
        render();
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="satchel-target"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.idx);
          if (Number.isFinite(idx) && idx >= 0 && idx < opts.save.party.length) {
            satchelTargetIdx = idx;
            soundManager.playSfx('ui_click');
            render();
          }
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="use-satchel-item"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const itemId = btn.dataset.itemId;
          if (!itemId) return;
          const itemDef = getStoreItem(itemId);
          let targetIdx = Math.min(satchelTargetIdx, Math.max(0, opts.save.party.length - 1));
          // Smart fallback: if using a Revive on a living ally, auto-pick a fainted ally if one exists
          if (itemDef?.effectType === 'revive_hp_pct' && (opts.save.party[targetIdx]?.currentHp ?? 0) > 0) {
            const faintedIdx = opts.save.party.findIndex((m) => m.currentHp <= 0);
            if (faintedIdx >= 0) targetIdx = faintedIdx;
          }
          const res = useFieldItem(opts.save, itemId, targetIdx);
          satchelToast = { text: res.message, isError: !res.ok };
          if (res.ok) {
            soundManager.playSfx('dojo_heal', { gain: 0.85 });
            persistAndNotify(opts.save);
          } else {
            soundManager.playSfx('typo_thud', { gain: 0.5 });
          }
          render();
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="evolve-mon"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = btn.dataset.uid;
          const pIdx = opts.save.party.findIndex((m) => m.uid === uid);
          if (pIdx < 0) return;
          const mon = opts.save.party[pIdx];
          const fromDef = contentRegistry.getMonster(mon.monsterId);
          if (!fromDef) return;
          const catalystId = btn.dataset.catalyst;
          const target = resolveEvolutionTarget(
            mon,
            fromDef,
            catalystId ? { catalystItemId: catalystId } : undefined
          );
          if (!target) return;
          const toDef = contentRegistry.getMonster(target.toId);
          if (!toDef) return;
          if (target.consumedCatalystId) {
            const consumed = consumeEvolutionCatalyst(opts.save, target.consumedCatalystId);
            if (!consumed) return;
          }

          const record = applyMonsterEvolution(mon, fromDef, toDef, pIdx, target.isSplit);
          const prev = opts.save.lexidex[toDef.id];
          opts.save.lexidex[toDef.id] = {
            seen: true,
            caught: true,
            pristine: Boolean(prev?.pristine || mon.pristineBond),
            caughtCount: (prev?.caughtCount ?? 0) + 1,
          };
          if (!opts.save.soulMementos.includes(toDef.id)) {
            opts.save.soulMementos.push(toDef.id);
          }
          persistAndNotify(opts.save);
          void playEvolutionCutscene(record).then(() => {
            if (!closed) render();
          });
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="play-cry"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.id;
          if (!id) return;
          const def = contentRegistry.getMonster(id);
          soundManager.playCry(id, def?.cryUrl);
        });
      });
    }

    // Wire Virtualized 360-Entry Lexidex (< 3.5ms mount + rAF scroll windowing)
    if (activeTab === 'lexidex') {
      const vscroll = backdrop.querySelector<HTMLDivElement>('[data-role="lex-vscroll"]');
      const vspacer = backdrop.querySelector<HTMLDivElement>('[data-role="lex-vspacer"]');
      const vwindow = backdrop.querySelector<HTMLDivElement>('[data-role="lex-vwindow"]');
      const detailEl = backdrop.querySelector<HTMLDivElement>('[data-role="lex-detail"]');
      const matchCountEl = backdrop.querySelector<HTMLElement>('[data-role="lex-match-count"]');

      const hydrateDetailPristine = (def: MonsterDefinition | undefined) => {
        if (!def || !detailPristinePreview || !detailEl) return;
        const targetId = def.id;
        void getPristineIconDataUrl(def).then((dataUrl) => {
          if (closed || !detailPristinePreview || selectedDexId !== targetId) return;
          const img = detailEl.querySelector<HTMLImageElement>(
            `img[data-role="lex-detail-img"][data-monster-id="${targetId}"]`
          );
          if (img) img.src = dataUrl;
        });
      };

      const wireDetailActions = () => {
        if (!detailEl) return;
        detailEl.querySelector<HTMLButtonElement>('[data-action="open-full-dex"]')?.addEventListener('click', (ev) => {
          const id = (ev.currentTarget as HTMLButtonElement).dataset.id;
          if (!id) return;
          soundManager.playSfx('ui_click');
          openLexidexViewerModal({
            save: opts.save,
            initialMonsterId: id,
            onClose: () => {
              // Returns directly to Pause Menu cleanly
            },
          });
        });
        detailEl.querySelector<HTMLButtonElement>('[data-action="play-cry"]')?.addEventListener('click', (ev) => {
          const id = (ev.currentTarget as HTMLButtonElement).dataset.id;
          if (!id) return;
          const def = contentRegistry.getMonster(id);
          soundManager.playCry(id, def?.cryUrl);
        });
        detailEl
          .querySelector<HTMLButtonElement>('[data-action="toggle-pristine-preview"]')
          ?.addEventListener('click', () => {
            detailPristinePreview = !detailPristinePreview;
            soundManager.playSfx('ui_click');
            const def = contentRegistry.getMonster(selectedDexId) ?? allMonstersCached[0];
            detailEl.innerHTML = buildLexidexDetailHtml(def);
            wireDetailActions();
            hydrateDetailPristine(def);
          });
      };

      const updateDetailInPlace = (monsterId: string) => {
        selectedDexId = monsterId;
        const def = contentRegistry.getMonster(monsterId) ?? allMonstersCached[0];
        if (detailEl) {
          detailEl.innerHTML = buildLexidexDetailHtml(def);
          wireDetailActions();
          hydrateDetailPristine(def);
        }
        if (vwindow) {
          vwindow.querySelectorAll<HTMLElement>('[data-action="select-dex"]').forEach((cell) => {
            cell.classList.toggle('selected', cell.dataset.id === monsterId);
          });
        }
      };

      const renderVirtualRows = (force = false, knownZeroScroll = false) => {
        if (!vscroll || !vspacer || !vwindow) return;
        if (!knownZeroScroll && typeof window !== 'undefined') {
          cachedCols = window.innerWidth <= 780 ? 4 : 6;
        }
        const cols = cachedCols;
        const totalItems = lexFilteredList.length;
        const totalRows = Math.ceil(totalItems / cols);
        vspacer.style.height = `${Math.max(1, totalRows) * LEX_ROW_H}px`;

        if (totalItems === 0) {
          lexLastStartRow = -1;
          lexLastEndRow = -1;
          vwindow.style.transform = 'translate3d(0, 0, 0)';
          vwindow.innerHTML =
            '<div style="grid-column:1/-1;color:var(--gk-muted);padding:18px;text-align:center;">No matching Glyphkin found.</div>';
          return;
        }

        const scrollTop = knownZeroScroll ? 0 : vscroll.scrollTop;
        const viewportH = knownZeroScroll ? LEX_INIT_VIEWPORT_H : vscroll.clientHeight || LEX_INIT_VIEWPORT_H;
        const visibleRowCount = Math.ceil(viewportH / LEX_ROW_H);
        const startRow = Math.max(0, Math.floor(scrollTop / LEX_ROW_H) - LEX_OVERSCAN_ROWS);
        const endRow = Math.min(totalRows, startRow + visibleRowCount + LEX_OVERSCAN_ROWS * 2);

        if (!force && startRow === lexLastStartRow && endRow === lexLastEndRow) return;
        lexLastStartRow = startRow;
        lexLastEndRow = endRow;

        const startIdx = startRow * cols;
        const endIdx = Math.min(totalItems, endRow * cols);
        const parts: string[] = [];
        for (let i = startIdx; i < endIdx; i++) {
          parts.push(renderLexidexCellHtml(lexFilteredList[i]));
        }
        vwindow.style.transform = `translate3d(0, ${startRow * LEX_ROW_H}px, 0)`;
        vwindow.innerHTML = parts.join('');
      };

      const refreshFilteredViewport = () => {
        lexFilteredList = computeLexidexFiltered();
        if (matchCountEl) {
          matchCountEl.textContent = `Showing ${lexFilteredList.length}`;
        }
        if (vscroll) vscroll.scrollTop = 0;
        renderVirtualRows(true, true);
      };

      // Initial virtual rows are already baked into initial HTML — zero synchronous layout reads!
      wireDetailActions();
      if (detailPristinePreview) {
        hydrateDetailPristine(contentRegistry.getMonster(selectedDexId) ?? allMonstersCached[0]);
      }

      // Measure & log virtualized 360-Lexidex open latency (< 3.5ms target)
      const openMs = Number((performance.now() - lexStartMs).toFixed(2));
      if (typeof window !== 'undefined') {
        (window as unknown as { __glyphkinLexidexOpenMs?: number }).__glyphkinLexidexOpenMs = openMs;
      }

      // Event delegation for clicking any cell in the virtual window
      vwindow?.addEventListener('click', (ev) => {
        const btn = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>(
          '[data-action="select-dex"]'
        );
        if (!btn?.dataset.id) return;
        soundManager.playSfx('ui_click');
        updateDetailInPlace(btn.dataset.id);
      });

      // rAF-throttled scroll windowing
      vscroll?.addEventListener(
        'scroll',
        () => {
          if (lexScrollRaf !== null) return;
          lexScrollRaf = requestAnimationFrame(() => {
            lexScrollRaf = null;
            if (!closed) renderVirtualRows(false);
          });
        },
        { passive: true }
      );

      // Filter pills update grid in-place without tearing down search input
      backdrop.querySelectorAll<HTMLButtonElement>('[data-action="lex-filter"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          lexFilter = (btn.dataset.filter as LexFilterId) ?? 'all';
          soundManager.playSfx('ui_click');
          backdrop.querySelectorAll<HTMLButtonElement>('[data-action="lex-filter"]').forEach((b) => {
            b.classList.toggle('active', b.dataset.filter === lexFilter);
          });
          refreshFilteredViewport();
        });
      });

      // Sub-Route dropdown (1A..6C)
      backdrop
        .querySelector<HTMLSelectElement>('[data-action="lex-subroute"]')
        ?.addEventListener('change', (ev) => {
          lexSubRouteFilter = ((ev.currentTarget as HTMLSelectElement).value || '') as SubRouteId | '';
          soundManager.playSfx('ui_click');
          refreshFilteredViewport();
        });

      // Top toolbar button to launch Full Illustrated 4-Pose & Evolution Tree Encyclopedia
      backdrop
        .querySelector<HTMLButtonElement>('[data-action="open-full-dex-top"]')
        ?.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          openLexidexViewerModal({
            save: opts.save,
            initialMonsterId: selectedDexId,
            onClose: () => {
              // Returns directly to Pause Menu cleanly
            },
          });
        });

      // Instant search input (by name, #dex, glyph, or base word)
      backdrop
        .querySelector<HTMLInputElement>('[data-action="lex-search"]')
        ?.addEventListener('input', (ev) => {
          lexSearchQuery = (ev.currentTarget as HTMLInputElement).value;
          refreshFilteredViewport();
        });
    }

    // Wire Settings controls (only when Settings tab is mounted)
    if (activeTab === 'settings') {
      backdrop.querySelectorAll<HTMLButtonElement>('[data-difficulty-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.dataset.difficultyPreset;
          if (isDifficultyPresetId(pid)) {
            opts.save.settings = applyDifficultyPreset(opts.save.settings, pid);
            soundManager.playSfx('ui_click');
            persistAndNotify(opts.save);
            gameRuntime.notifyPacingChanged(opts.save.settings);
            render();
          }
        });
      });

      backdrop.querySelectorAll<HTMLInputElement>('input[data-setting]').forEach((input) => {
        const key = input.dataset.setting;
        if (!key) return;
        if (input.type === 'checkbox') {
          input.addEventListener('change', () => {
            if (key === 'cozyMode') opts.save.settings.cozyMode = input.checked;
            if (key === 'veteranMode') opts.save.settings.veteranMode = input.checked;
            if (key === 'adaptiveTempo') opts.save.settings.adaptiveTempo = input.checked;
            if (key === 'autoHealAfterBattle') opts.save.settings.autoHealAfterBattle = input.checked;
            if (key === 'fingerGuideHints') opts.save.settings.fingerGuideHints = input.checked;
            if (key === 'voiceNarration') {
              opts.save.settings.voiceNarration = input.checked;
              soundManager.setVoiceEnabled(input.checked);
            }
            soundManager.playSfx('ui_click');
            persistAndNotify(opts.save);
            gameRuntime.notifyPacingChanged(opts.save.settings);
            render();
          });
        } else if (input.type === 'range') {
          input.addEventListener('input', () => {
            if (key === 'tempoScale') {
              const tempo = Math.min(2.0, Math.max(0.5, Number((Number(input.value) / 100).toFixed(2))));
              opts.save.settings.tempoScale = tempo;
              const lbl = backdrop.querySelector('#gk-tempo-label');
              if (lbl) lbl.textContent = `${tempo.toFixed(2)}×`;
              return;
            }
            const vol = Number(input.value) / 100;
            if (key === 'masterVolume') {
              opts.save.settings.masterVolume = vol;
              soundManager.setVolume(vol);
              const lbl = backdrop.querySelector('#gk-vol-label');
              if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
            } else if (key === 'musicVolume') {
              opts.save.settings.musicVolume = vol;
              soundManager.setMusicVolume(vol);
              const lbl = backdrop.querySelector('#gk-music-vol-label');
              if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
            } else if (key === 'sfxVolume') {
              opts.save.settings.sfxVolume = vol;
              soundManager.setSfxVolume(vol);
              const lbl = backdrop.querySelector('#gk-sfx-vol-label');
              if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
            } else if (key === 'voiceVolume') {
              opts.save.settings.voiceVolume = vol;
              soundManager.setVoiceVolume(vol);
              const lbl = backdrop.querySelector('#gk-voice-vol-label');
              if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
            }
          });
          input.addEventListener('change', () => {
            persistAndNotify(opts.save);
            if (key === 'tempoScale') {
              gameRuntime.notifyPacingChanged(opts.save.settings);
              render();
            }
          });
        }
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-keyboard-layout]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const layout = normalizeKeyboardLayout(
            btn.dataset.keyboardLayout as KeyboardLayoutId | undefined
          );
          opts.save.settings.keyboardLayout = layout;
          soundManager.playSfx('ui_click');
          persistAndNotify(opts.save);
          gameRuntime.notifyPacingChanged(opts.save.settings);
          render();
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-catch-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.catchMode;
          if (mode === 'chance' || mode === 'relaxed' || mode === 'hard') {
            opts.save.settings.catchMode = mode;
            soundManager.playSfx('ui_click');
            persistAndNotify(opts.save);
            gameRuntime.notifyPacingChanged(opts.save.settings);
            render();
          }
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-screen-shake]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const level = btn.dataset.screenShake;
          if (level === 'full' || level === 'subtle' || level === 'off') {
            opts.save.settings.screenShake = level;
            soundManager.playSfx('ui_click');
            persistAndNotify(opts.save);
            gameRuntime.notifyPacingChanged(opts.save.settings);
            render();
          }
        });
      });

      backdrop.querySelector('[data-action="toggle-mute"]')?.addEventListener('click', () => {
        opts.save.settings.muted = !opts.save.settings.muted;
        soundManager.setMuted(opts.save.settings.muted);
        persistAndNotify(opts.save);
        render();
      });

      backdrop.querySelector('[data-action="toggle-fullscreen"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        void toggleFullscreen().then(() => {
          if (!closed) render();
        });
      });

      backdrop.querySelector('[data-action="open-credits"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        openCreditsModal();
      });

      backdrop.querySelector('[data-action="quit-desktop"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        void quitDesktopApp();
      });

      backdrop.querySelector('[data-action="export-save"]')?.addEventListener('click', async () => {
        soundManager.playSfx('ui_click');
        try {
          const slotId = saveStore.getActiveSlotId();
          const json = await saveStore.exportSaveJson(slotId);
          exportPreviewText = json;
          // Trigger .json download
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `glyphkin-save-slot-${slotId}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          // Best-effort clipboard copy
          if (navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(json).catch(() => undefined);
          }
          saveStatusIsError = false;
          saveStatusMessage = `Slot ${slotId} Save JSON exported & downloaded (glyphkin-save-slot-${slotId}.json)!`;
        } catch (err) {
          saveStatusIsError = true;
          saveStatusMessage = `Export failed: ${err instanceof Error ? err.message : String(err)}`;
        }
        render();
      });

      const handleImportRaw = async (raw: string) => {
        if (!raw.trim()) {
          saveStatusIsError = true;
          saveStatusMessage = 'Paste a valid Glyphkin save JSON bundle into the text box first.';
          render();
          return;
        }
        try {
          const imported = await saveStore.importSaveJson(raw);
          // Mutate opts.save fields in-place so existing references stay synchronized
          Object.assign(opts.save, imported);
          const mods = await saveStore.loadMods();
          contentRegistry.resetToBase();
          contentRegistry.applyModBundle(mods);
          soundManager.applySettings(imported.settings);
          persistAndNotify(opts.save);
          gameRuntime.notifyPacingChanged(opts.save.settings);
          gameRuntime.notifyContentUpdated();
          saveStatusIsError = false;
          saveStatusMessage = `Imported save for ${imported.playerName} (${imported.party.length} party, ${saveStore.getCaughtCount(
            imported
          )} Lexidex caught)!`;
          exportPreviewText = raw;
        } catch (err) {
          saveStatusIsError = true;
          saveStatusMessage = `Import failed: ${err instanceof Error ? err.message : String(err)}`;
        }
        render();
      };

      backdrop.querySelector('[data-action="import-save"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        const area = backdrop.querySelector<HTMLTextAreaElement>('#gk-save-json-area');
        void handleImportRaw(area?.value ?? '');
      });

      backdrop
        .querySelector<HTMLInputElement>('input[data-action="import-file"]')
        ?.addEventListener('change', (ev) => {
          const file = (ev.target as HTMLInputElement).files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            void handleImportRaw(String(reader.result ?? ''));
          };
          reader.readAsText(file);
        });

      backdrop.querySelector('[data-action="return-title"]')?.addEventListener('click', () => {
        cleanup();
        soundManager.playSfx('ui_click');
        opts.onReturnToTitle?.();
      });
    }
  };

  render();
  root.appendChild(backdrop);

  return { close: cleanup };
}

/**
 * Animated Post-Battle Stat & Breakdown Screen
 * Features slammed Grade Seal (S+/S/A/B/C), count-up KPIs, animated RPG XP bar,
 * Accuracy SVG Donut, WPM & Word Accuracy Timeline Chart, and Damage-by-Move Breakdown.
 */
export function openPostBattleSummary(opts: OpenPostBattleSummaryOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();
  const { result, homeRowSealJustEarned } = opts;

  let closed = false;
  let keyboardReady = false;
  const timers: number[] = [];
  let rafId: number | null = null;
  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      if (!closed) fn();
    }, ms);
    timers.push(id);
  };

  schedule(() => {
    keyboardReady = true;
  }, 260);

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Battle Summary');

  const cleanup = () => {
    if (closed) return;
    closed = true;
    for (const id of timers) window.clearTimeout(id);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const dismiss = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onDismiss();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!keyboardReady) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  let badgeLabel = 'VICTORY!';
  let subtitle = `Defeated ${result.enemyName} (Lv. ${result.enemyLevel})!`;

  if (homeRowSealJustEarned || (result.isBoss && (result.outcome === 'won' || result.outcome === 'caught'))) {
    badgeLabel = 'SEAL EARNED!';
    subtitle = `You bested the Scribe Master and ace ${result.enemyName} to prove keyboard mastery!`;
  } else if (result.outcome === 'caught' && result.pristineBond) {
    badgeLabel = 'PRISTINE BOND!';
    subtitle = `Flawless 0-typo Soul-Binding! ${result.enemyName} joined with +5% Speed & shimmering palette!`;
  } else if (result.outcome === 'caught') {
    badgeLabel = 'CAPTURED!';
    subtitle = `${result.enemyName} (Lv. ${result.enemyLevel}) was bound to your Lexidex!`;
  } else if (result.outcome === 'lost') {
    badgeLabel = 'RESTED UP';
    subtitle = `The Scribe Mentor brought your party back to the Dojo and restored everyone to full HP!`;
  } else if (result.outcome === 'fled') {
    badgeLabel = 'RETREATED';
    subtitle = `Stepped away from ${result.enemyName} to regroup safely.`;
  }

  const grade =
    result.grade ??
    (result.outcome === 'lost' || result.outcome === 'fled'
      ? 'C'
      : result.accuracyPct >= 97 && result.totalTypos === 0
        ? 'S+'
        : result.accuracyPct >= 92
          ? 'S'
          : result.accuracyPct >= 82
            ? 'A'
            : 'B');

  const gradeTitleMap: Record<string, string> = {
    'S+': 'MYTHIC',
    S: 'MASTER',
    A: 'GREAT',
    B: 'SOLID',
    C: 'BRAVE',
  };
  const gradeTitle = gradeTitleMap[grade] ?? 'SOLID';

  const ELEMENT_KEYCAP_ICON: Record<string, string> = {
    Ember: './assets/ui/el_ember.webp',
    Tide: './assets/ui/el_tide.webp',
    Volt: './assets/ui/el_volt.webp',
    Terra: './assets/ui/el_terra.webp',
    Gloom: './assets/ui/el_gloom.webp',
  };

  const ELEMENT_SLIDER_GRADIENT: Record<string, string> = {
    Ember: 'linear-gradient(180deg, #ff994f 0%, #e85d22 100%)',
    Tide: 'linear-gradient(180deg, #6bd4ff 0%, #248cd6 100%)',
    Volt: 'linear-gradient(180deg, #fff078 0%, #e0ab16 100%)',
    Terra: 'linear-gradient(180deg, #7be688 0%, #33a349 100%)',
    Gloom: 'linear-gradient(180deg, #c19cff 0%, #7142c4 100%)',
    Universal: 'linear-gradient(180deg, #f5d882 0%, #c48d2b 100%)',
    Neutral: 'linear-gradient(180deg, #dfe7f0 0%, #98a9bd 100%)',
  };

  const enemyDef = contentRegistry.getMonster(result.enemyId);
  const leadDef = result.leadMonsterId ? contentRegistry.getMonster(result.leadMonsterId) : undefined;
  const evolvedFromDef = result.evolvedFrom ? contentRegistry.getMonster(result.evolvedFrom) : null;
  const evolvedToDef = result.evolvedTo ? contentRegistry.getMonster(result.evolvedTo) : null;

  const notices: string[] = [];
  const nibsEarned = result.copperNibsEarned ?? 0;
  if (nibsEarned > 0) {
    const bd = result.nibsBreakdown;
    const detailParts: string[] = [];
    if (bd) {
      detailParts.push(`Base ${bd.baseNibs}`);
      if (bd.cleanCadenceBonus > 0) {
        detailParts.push(`+ ${bd.cleanCadenceBonus} Clean-Cadence +25% Bonus!`);
      }
      if (bd.lexidexStipend > 0) {
        detailParts.push(`+ ${bd.lexidexStipend} Lexidex Stipend`);
      }
    }
    const detailHtml =
      detailParts.length > 0
        ? `<span class="gk-toybox-nibs-detail">(${escapeHtml(detailParts.join(' '))})</span>`
        : '';
    notices.push(
      `<div class="gk-toybox-nibs-banner" data-role="nibs-earned-banner">
         <span class="gk-toybox-nibs-total">🪙 +${nibsEarned} COPPER NIBS</span>
         ${detailHtml}
       </div>`
    );
  }
  if (result.outcome === 'caught' && result.pristineBond) {
    notices.push(
      `<div style="background:#dff4fc;border:2px solid #359dc9;border-radius:8px;padding:6px 11px;font-size:12px;color:#114359;font-weight:700;">
         <strong style="color:#b06807;">★ PRISTINE BOND BONUS:</strong> Zero typos during Soul-Binding unlocked permanent +5% Speed &amp; Pristine palette!
       </div>`
    );
  }
  if (result.evolvedFrom && result.evolvedTo) {
    notices.push(
      `<div style="background:#fff3cf;border:2px solid #d4961c;border-radius:8px;padding:6px 11px;font-size:12px;color:#4a2f06;font-weight:700;">
         <strong>✦ EVOLUTION!</strong> ${escapeHtml(evolvedFromDef?.name ?? result.evolvedFrom)} evolved into <strong>${escapeHtml(
        evolvedToDef?.name ?? result.evolvedTo
      )}</strong>!
       </div>`
    );
  }

  // ===== BUILD WPM & ACCURACY TIMELINE SVG CHART (ON ARCHIVAL GRAPH PAPER) =====
  const timeline = result.wordTimeline ?? [];
  const barPalette = ['#f28c61', '#5eb894', '#5ca6db', '#edb14c'];
  const wpmChartHtml = (() => {
    if (timeline.length === 0) {
      return `<div style="height:122px;display:flex;align-items:center;justify-content:center;color:#5a4a3a;font-size:12px;font-weight:700;">
        Type words in battle to chart your live WPM &amp; accuracy curve!
      </div>`;
    }
    const svgW = 396;
    const svgH = 122;
    const padL = 28;
    const padR = 10;
    const padT = 14;
    const padB = 20;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const maxWpm = Math.max(30, ...timeline.map((p) => p.wpm), result.avgWpm + 8);
    const avgY = padT + plotH - (Math.min(maxWpm, result.avgWpm) / maxWpm) * plotH;
    const slotW = plotW / Math.max(1, timeline.length);
    const barW = Math.max(8, Math.min(28, slotW * 0.6));

    const pts: Array<{ x: number; y: number; p: (typeof timeline)[number] }> = [];
    const barsSvg = timeline
      .map((p, idx) => {
        const cx = padL + slotW * idx + slotW * 0.5;
        const h = Math.max(5, (Math.min(maxWpm, p.wpm) / maxWpm) * plotH);
        const y = padT + plotH - h;
        pts.push({ x: cx, y, p });
        const fill = p.isParry
          ? '#e8a825'
          : p.isSynergy
            ? '#33a3d6'
            : p.typos === 0
              ? barPalette[idx % barPalette.length]
              : '#d95b5b';
        const delayMs = 240 + Math.min(idx, 16) * 35;
        const shortWord = p.word.length > 6 ? `${p.word.slice(0, 5)}…` : p.word;
        const showLabel =
          timeline.length <= 10 ||
          idx === 0 ||
          idx === timeline.length - 1 ||
          idx % Math.ceil(timeline.length / 8) === 0;
        return `
          <g>
            <title>${escapeHtml(p.word)} (${escapeHtml(p.moveName)}) · ${p.wpm} WPM · ${
              p.typos === 0 ? 'Clean!' : `${p.typos} typo${p.typos === 1 ? '' : 's'}`
            }${p.damage > 0 ? ` · ${p.damage} DMG` : ''}</title>
            <rect
              class="gk-pb-svg-bar"
              x="${(cx - barW / 2).toFixed(1)}"
              y="${y.toFixed(1)}"
              width="${barW.toFixed(1)}"
              height="${h.toFixed(1)}"
              rx="4"
              fill="${fill}"
              stroke="#3b2c1e"
              stroke-width="1.3"
              style="animation-delay:${delayMs}ms;"
            />
            <circle cx="${cx.toFixed(1)}" cy="${y.toFixed(1)}" r="${
              p.isCrit || p.isSynergy ? 4.2 : 3
            }" fill="${p.isCrit ? '#ffe169' : '#fffdf7'}" stroke="#2d4c6b" stroke-width="1.6" />
            ${
              showLabel
                ? `<text x="${cx.toFixed(1)}" y="${svgH - 4}" text-anchor="middle" fill="#47596e" font-size="8.5" font-weight="bold" font-family="Consolas, monospace">${escapeHtml(shortWord)}</text>`
                : ''
            }
          </g>
        `;
      })
      .join('');

    const polyLine = pts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');

    return `
      <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;height:122px;display:block;overflow:visible;">
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#2f4f6f" stroke-width="1.8" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${svgW - padR}" y2="${padT + plotH}" stroke="#2f4f6f" stroke-width="1.8" />
        <text x="${padL - 4}" y="${padT + 4}" text-anchor="end" fill="#4b627a" font-size="8.5" font-weight="bold" font-family="Consolas, monospace">${Math.round(maxWpm)}</text>
        <text x="${padL - 4}" y="${(padT + plotH * 0.5 + 3).toFixed(1)}" text-anchor="end" fill="#4b627a" font-size="8.5" font-weight="bold" font-family="Consolas, monospace">${Math.round(maxWpm / 2)}</text>
        <text x="${padL - 4}" y="${padT + plotH}" text-anchor="end" fill="#4b627a" font-size="8.5" font-weight="bold" font-family="Consolas, monospace">0</text>
        <line x1="${padL}" y1="${avgY.toFixed(1)}" x2="${svgW - padR}" y2="${avgY.toFixed(1)}" stroke="#c98718" stroke-width="1.5" stroke-dasharray="4 3" />
        <text x="${svgW - padR}" y="${Math.max(10, avgY - 3).toFixed(1)}" text-anchor="end" fill="#9c6306" font-size="8.5" font-weight="900" font-family="Consolas, monospace">AVG ${Math.round(result.avgWpm)}</text>
        ${barsSvg}
        ${pts.length > 1 ? `<polyline points="${polyLine}" fill="none" stroke="#c98718" stroke-width="2.2" />` : ''}
      </svg>
    `;
  })();

  // ===== BUILD DAMAGE BREAKDOWN BY MOVE ON MAPLE WOOD BOARD =====
  const dmgEntries = (result.damageByMove ?? []).slice(0, 4);
  const totalMoveDmg = Math.max(1, dmgEntries.reduce((sum, e) => sum + e.totalDamage, 0));
  const maxMoveDmg = Math.max(1, ...dmgEntries.map((e) => e.totalDamage));
  const dmgChartHtml =
    dmgEntries.length > 0
      ? dmgEntries
          .map((entry, idx) => {
            const widthPct = Math.max(10, Math.round((entry.totalDamage / maxMoveDmg) * 100));
            const sharePct = Math.round((entry.totalDamage / totalMoveDmg) * 100);
            const delayMs = 260 + idx * 75;
            const iconSrc = ELEMENT_KEYCAP_ICON[entry.element];
            const barGrad = ELEMENT_SLIDER_GRADIENT[entry.element] ?? ELEMENT_SLIDER_GRADIENT.Neutral;
            return `
              <div class="gk-pb-dmg-row">
                <div class="gk-pb-dmg-meta">
                  <span style="display:inline-flex;align-items:center;gap:6px;font-weight:800;">
                    ${
                      iconSrc
                        ? `<img class="gk-toybox-el-icon" src="${iconSrc}" alt="${escapeHtml(entry.element)}" />`
                        : ''
                    }
                    <span>${escapeHtml(entry.moveName)}</span>
                    <span style="color:#61472e;font-size:10px;font-weight:800;">×${entry.uses}${entry.crits > 0 ? ` · ${entry.crits}★` : ''}</span>
                  </span>
                  <span class="gk-mono" style="font-weight:900;color:#2b1d12;">${entry.totalDamage} <span style="color:#61472e;font-weight:800;">(${sharePct}%)</span></span>
                </div>
                <div class="gk-pb-dmg-track">
                  <div class="gk-pb-dmg-fill" style="width:${widthPct}%;background:${barGrad};animation-delay:${delayMs}ms;"></div>
                </div>
              </div>
            `;
          })
          .join('')
      : `<div style="padding:18px 0;text-align:center;color:#543d27;font-size:12px;font-weight:700;">No direct attack damage recorded this battle.</div>`;

  const weakKeys = result.battleWeakKeys ?? [];
  const weakKeysHtml =
    weakKeys.length > 0
      ? `<div class="gk-pb-weak-strip">
           <span style="font-weight:900;text-transform:uppercase;letter-spacing:0.05em;">Practice Keys:</span>
           <span style="display:inline-flex;gap:5px;flex-wrap:wrap;">
             ${weakKeys
               .map(
                 (wk) =>
                   `<span class="gk-pb-weak-chip">${escapeHtml(wk.key.toUpperCase())} <span style="opacity:0.75;">×${wk.errors}</span></span>`
               )
               .join('')}
           </span>
         </div>`
      : `<div class="gk-pb-weak-strip">
           <span style="color:#1b6136;font-weight:900;">✦ FLAWLESS 0-TYPO KEYSTROKES!</span>
           <span style="display:inline-flex;gap:3px;">
             <img class="gk-toybox-el-icon" src="./assets/ui/el_ember.webp" alt="Ember" />
             <img class="gk-toybox-el-icon" src="./assets/ui/el_tide.webp" alt="Tide" />
             <img class="gk-toybox-el-icon" src="./assets/ui/el_volt.webp" alt="Volt" />
             <img class="gk-toybox-el-icon" src="./assets/ui/el_terra.webp" alt="Terra" />
             <img class="gk-toybox-el-icon" src="./assets/ui/el_gloom.webp" alt="Gloom" />
           </span>
         </div>`;

  // Accuracy Ring SVG inside Cream Sculpted Keycap
  const donutR = 30;
  const donutCirc = 2 * Math.PI * donutR;
  const accClamped = Math.max(0, Math.min(100, Math.round(result.accuracyPct)));
  const accRingColor = accClamped >= 95 ? '#e0a224' : accClamped >= 85 ? '#35a86b' : '#d65a47';

  // XP Bar ratios
  const xpBeforeRatio =
    result.xpToNextBefore && result.xpToNextBefore > 0
      ? Math.max(0, Math.min(1, (result.xpBefore ?? 0) / result.xpToNextBefore))
      : 0;
  const xpAfterRatio =
    result.xpToNextAfter && result.xpToNextAfter > 0
      ? Math.max(0, Math.min(1, (result.xpAfter ?? 0) / result.xpToNextAfter))
      : result.xpGained > 0
        ? 0.65
        : 0;

  const durationText = result.battleDurationSec ? `${result.battleDurationSec}s` : '';
  const totalDmg = result.totalDamageDealt ?? totalMoveDmg;
  const totalTaken = result.totalDamageTaken ?? 0;

  backdrop.innerHTML = `
    <div class="gk-toybox-pb-stage">
      <!-- OVERHANGING TEAL-GOLD ENAMEL VICTORY RIBBON -->
      <div class="gk-toybox-ribbon">
        <span class="gk-toybox-ribbon-text">${escapeHtml(badgeLabel)}</span>
      </div>

      <!-- CARVED WALNUT-WOOD & BRASS-SCREW 9-SLICE TRAY -->
      <div class="gk-toybox-tray">
        <!-- TOP HEADER: POLAROID STICKER + SUBTITLE + SLAM-IN HOLO STAR -->
        <div class="gk-toybox-top-row">
          <div class="gk-toybox-polaroid" title="${escapeHtml(result.enemyName)}">
            <div class="gk-toybox-polaroid-inner">
              ${buildMonsterIconHtml(enemyDef, result.enemyId, { size: 54 })}
            </div>
          </div>

          <div class="gk-toybox-subtitle-pill">
            <div style="font-size:15px;font-weight:900;color:#2e2014;">${escapeHtml(subtitle)}</div>
            <div class="gk-mono" style="font-size:11.5px;font-weight:800;color:#63482d;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;">
              ${durationText ? `<span>⏱ ${durationText}</span>` : ''}
              ${result.inkDropsGained ? `<span>• +${result.inkDropsGained} Drops</span>` : ''}
              ${result.inkShardsGained ? `<span style="color:#1b6a8a;">• +${result.inkShardsGained} Shards</span>` : ''}
              ${
                (result.maxCleanStreak ?? 0) >= 2
                  ? `<span style="color:#1e7a48;">• ⚡ ${result.maxCleanStreak}× Clean Streak</span>`
                  : ''
              }
            </div>
          </div>

          <div class="gk-toybox-holo-star" aria-label="Battle Grade ${escapeHtml(grade)}">
            <div class="gk-toybox-grade-letter">${escapeHtml(grade)}</div>
            <div class="gk-toybox-grade-sub">${gradeTitle}</div>
          </div>
        </div>

        <!-- ILLUMINATED LED CAPSULE XP BAR -->
        <div class="gk-toybox-xp-capsule">
          ${
            leadDef
              ? `<div style="width:34px;height:34px;border-radius:7px;background:#fff8e8;border:2px solid #c5ae89;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                   ${buildMonsterIconHtml(leadDef, leadDef.id, { size: 30 })}
                 </div>`
              : ''
          }
          <span style="font-size:14px;font-weight:900;color:#2e2014;white-space:nowrap;">
            ${escapeHtml(result.leadMonsterName ?? 'Lead Glyphkin')}
            <span class="gk-mono" style="color:#6c4f31;font-size:12.5px;margin-left:3px;" data-role="xp-level-label">
              Lv.${result.leadLevelBefore ?? result.newLevel ?? 1}${result.leveledUp ? ` → Lv.${result.leadLevelAfter ?? result.newLevel ?? '?'}` : ''}
            </span>
          </span>
          <div class="gk-toybox-xp-track">
            <div class="gk-toybox-xp-fill" data-role="xp-bar-fill" style="transform:scaleX(${xpBeforeRatio.toFixed(3)});"></div>
          </div>
          <span
            class="gk-mono"
            data-count="xp"
            data-target="${result.xpGained}"
            data-prefix="+"
            data-suffix="${result.leveledUp ? ' XP ★' : ' XP'}"
            style="font-size:13.5px;font-weight:900;color:${result.leveledUp ? '#177a42' : '#7a4d0e'};white-space:nowrap;"
          >+0 XP</span>
        </div>

        ${notices.join('')}

        <!-- 4 SCULPTED ARTISAN MECHANICAL KEYCAP STAT TILES -->
        <div class="gk-toybox-keycap-grid">
          <div class="gk-toybox-keycap cream" style="animation-delay:105ms;">
            <div style="position:relative;width:72px;height:72px;display:flex;align-items:center;justify-content:center;">
              <svg width="72" height="72" viewBox="0 0 72 72" style="position:absolute;inset:0;transform:rotate(-90deg);">
                <circle cx="36" cy="36" r="${donutR}" fill="none" stroke="rgba(92,68,42,0.18)" stroke-width="6.5" />
                <circle
                  data-role="acc-donut"
                  cx="36"
                  cy="36"
                  r="${donutR}"
                  fill="none"
                  stroke="${accRingColor}"
                  stroke-width="6.5"
                  stroke-linecap="round"
                  stroke-dasharray="${donutCirc.toFixed(2)}"
                  stroke-dashoffset="${donutCirc.toFixed(2)}"
                  style="transition:stroke-dashoffset 760ms cubic-bezier(0.2, 0.9, 0.25, 1);"
                />
              </svg>
              <div style="display:flex;flex-direction:column;align-items:center;z-index:2;">
                <span class="gk-toybox-kpi-val" style="font-size:17px;" data-count="acc" data-target="${accClamped}" data-suffix="%">0%</span>
                <span style="font-size:7.5px;font-weight:900;letter-spacing:0.05em;opacity:0.78;">ACCURACY</span>
              </div>
            </div>
          </div>

          <div class="gk-toybox-keycap mint" style="animation-delay:150ms;">
            <div class="gk-toybox-kpi-val" data-count="wpm" data-target="${Math.round(result.peakWpm)}">0</div>
            <div class="gk-toybox-kpi-lbl">PEAK WPM</div>
            <div class="gk-toybox-kpi-sub">AVG ${Math.round(result.avgWpm)} WPM</div>
          </div>

          <div class="gk-toybox-keycap sky" style="animation-delay:195ms;">
            <div class="gk-toybox-kpi-val" data-count="dmg" data-target="${totalDmg}">0</div>
            <div class="gk-toybox-kpi-lbl">DMG DEALT</div>
            <div class="gk-toybox-kpi-sub">${totalTaken} DMG TAKEN</div>
          </div>

          <div class="gk-toybox-keycap amber" style="animation-delay:240ms;">
            <div class="gk-toybox-kpi-val">
              <span data-count="words" data-target="${result.wordsTyped}">0</span>
              <span style="opacity:0.55;margin:0 2px;">·</span>
              <span data-count="parries" data-target="${result.parriesLanded}">0</span>
            </div>
            <div class="gk-toybox-kpi-lbl">WORDS · PARRIES</div>
            <div class="gk-toybox-kpi-sub">${result.maxCleanStreak ?? 0} MAX STREAK · ${result.totalTypos} TYPOS</div>
          </div>
        </div>

        <!-- 2 ILLUSTRATED CHART PANELS: GRAPH PAD & MAPLE WOOD BOARD -->
        <div class="gk-toybox-charts-grid">
          <div class="gk-toybox-graph-pad">
            <div class="gk-toybox-board-title">
              <span>WPM TIMELINE</span>
              <span class="gk-mono" style="color:#2b6345;">${result.cleanWordsCount ?? result.wordsTyped}/${result.wordsTyped} CLEAN</span>
            </div>
            ${wpmChartHtml}
          </div>

          <div class="gk-toybox-wood-board">
            <div class="gk-toybox-board-title">
              <span>DAMAGE BY MOVE</span>
              <span class="gk-mono" style="color:#5c3d22;">${dmgEntries.length} MOVE${dmgEntries.length === 1 ? '' : 'S'}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:7px;flex:1;justify-content:center;padding:0 4px;">
              ${dmgChartHtml}
            </div>
            ${weakKeysHtml}
          </div>
        </div>
      </div>

      <!-- CHUNKY EMERALD MECHANICAL SPACEBAR CTA -->
      <div class="gk-toybox-spacebar-wrap">
        <button class="gk-toybox-spacebar" data-action="dismiss-summary">
          <span>CONTINUE</span>
          <span class="gk-toybox-space-cap">SPACE</span>
        </button>
      </div>
    </div>
  `;

  const dismissBtn = backdrop.querySelector('[data-action="dismiss-summary"]');
  dismissBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    dismiss();
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop && keyboardReady) {
      dismiss();
    }
  });
  root.appendChild(backdrop);

  // ===== DRIVE SMOOTH 60FPS ANIMATIONS & ELEVENLABS UI JUICE AUDIO =====
  soundManager.playSfx('ui_chart_whoosh', { gain: 0.72 });

  // Slam-in grade stamp SFX
  schedule(() => {
    soundManager.playSfx('ui_rank_stamp', { gain: 0.85 });
  }, 340);

  // Animate Accuracy Donut & XP Progress Bar after initial paint
  schedule(() => {
    const donut = backdrop.querySelector('[data-role="acc-donut"]') as SVGCircleElement | null;
    if (donut) {
      const targetOffset = donutCirc * (1 - accClamped / 100);
      donut.style.strokeDashoffset = targetOffset.toFixed(2);
    }

    const xpFill = backdrop.querySelector('[data-role="xp-bar-fill"]') as HTMLElement | null;
    if (xpFill) {
      if (result.leveledUp) {
        xpFill.style.transform = 'scaleX(1)';
        schedule(() => {
          xpFill.classList.add('levelup-flash');
          soundManager.playSfx('ui_xp_ding', { gain: 0.92 });
          schedule(() => {
            xpFill.style.transition = 'none';
            xpFill.style.transform = 'scaleX(0)';
            void xpFill.offsetWidth;
            xpFill.style.transition = 'transform 520ms cubic-bezier(0.2, 0.85, 0.25, 1)';
            xpFill.style.transform = `scaleX(${xpAfterRatio.toFixed(3)})`;
          }, 420);
        }, 520);
      } else {
        xpFill.style.transform = `scaleX(${xpAfterRatio.toFixed(3)})`;
      }
    }
  }, 80);

  // Count-up KPI rollers with crisp throttled ElevenLabs stat ticks
  const counterEls = Array.from(backdrop.querySelectorAll<HTMLElement>('[data-count]')).map((el) => ({
    el,
    target: Number(el.dataset.target ?? '0') || 0,
    prefix: el.dataset.prefix ?? '',
    suffix: el.dataset.suffix ?? '',
  }));
  const rollStart = performance.now();
  const rollDurationMs = 720;
  let lastTickMs = 0;

  const tickCounters = (now: number) => {
    if (closed) return;
    const t = Math.min(1, (now - rollStart) / rollDurationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    for (const item of counterEls) {
      const val = Math.round(item.target * eased);
      item.el.textContent = `${item.prefix}${val}${item.suffix}`;
    }
    if (t < 0.95 && now - lastTickMs >= 95 && counterEls.some((c) => c.target > 0)) {
      lastTickMs = now;
      soundManager.playSfx('ui_stat_tick', { gain: 0.32, rate: 0.96 + t * 0.28 });
    }
    if (t < 1) {
      rafId = window.requestAnimationFrame(tickCounters);
    } else {
      rafId = null;
    }
  };
  rafId = window.requestAnimationFrame(tickCounters);

  return { close: cleanup };
}

/**
 * Scribe Dojo Mentor Dialog — heals party to 100% HP, shares Home-Row tip, opens Party/Box swapper
 */
export function openDojoDialog(opts: OpenDojoDialogOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();

  // Heal all party members to 100% HP immediately upon entering Scribe Dojo
  for (const member of opts.save.party) {
    member.currentHp = member.maxHp;
  }
  void saveStore.save(opts.save);
  void soundManager.playSfx('dojo_heal');

  const tip = DOJO_TIPS[dojoTipCursor % DOJO_TIPS.length];
  dojoTipCursor += 1;
  const bossProg = getBossGateProgress(opts.save);

  let closed = false;
  let keyboardReady = false;
  const readyTimer = window.setTimeout(() => {
    keyboardReady = true;
  }, 180);

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Scribe Dojo');

  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.clearTimeout(readyTimer);
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const closeAndReturn = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!keyboardReady) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      closeAndReturn();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) {
      closeAndReturn();
    }
  });

  const healedPartyHtml = opts.save.party
    .map((m) => {
      const def = contentRegistry.getMonster(m.monsterId);
      return `
        <div style="display:flex;align-items:center;gap:8px;background:#162230;border:1px solid #3c5468;border-radius:6px;padding:6px 8px;flex:1;min-width:135px;">
          <div class="gk-icon-box" style="width:40px;height:40px;">
            ${buildMonsterIconHtml(def, m.monsterId, { size: 36 })}
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
              def?.name ?? m.monsterId
            )}</div>
            <div class="gk-hp-track" style="margin-top:3px;">
              <div class="gk-hp-fill" style="width:100%;background:#42c95c;"></div>
            </div>
            <div class="gk-mono" style="font-size:10px;color:#7ee39b;margin-top:2px;">${m.currentHp}/${m.maxHp} HP</div>
          </div>
        </div>
      `;
    })
    .join('');

  backdrop.innerHTML = `
    <div class="gk-panel gk-modal-compact" style="gap:12px;">
      <div class="gk-modal-header" style="margin-bottom:0;">
        <h2 class="gk-modal-title">SCRIBE DOJO</h2>
        <span style="font-size:11px;font-weight:800;padding:3px 8px;border-radius:4px;background:#1e5c35;border:1px solid #7ee39b;color:#d6ffe3;">
          PARTY HEALED 100%
        </span>
      </div>

      <div style="background:#182331;border:1px solid #445a73;border-radius:7px;padding:12px;line-height:1.5;font-size:13.5px;">
        <div style="font-weight:800;color:var(--gk-brass-light);margin-bottom:4px;">Scribe Mentor Rowan:</div>
        "Welcome back, ${escapeHtml(
          opts.save.playerName
        )}! Your Glyphkin have rested by the hearth and are restored to full strength."
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid #2e3e52;color:#cfe2f5;font-size:12.5px;">
          <strong style="color:var(--gk-emerald);">Dojo Tip:</strong> ${escapeHtml(tip)}
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">${healedPartyHtml}</div>

      <div style="font-size:12px;color:var(--gk-muted);background:#151e29;border-radius:5px;padding:8px 10px;border:1px solid #2e3d50;">
        ${
          opts.save.flags.homeRowSeal
            ? '<span style="color:#ffd754;font-weight:700;">★ You hold the Home-Row Seal!</span> Keep exploring to catch every Meadow Glyphkin and hunt Pristine Bonds.'
            : bossProg.unlocked
            ? '<span style="color:var(--gk-emerald);font-weight:700;">The Northeast Scribe Master Gate is open!</span> Cross the creek and challenge Typorex (Lv. 8)!'
            : `<strong>Gate Progress:</strong> ${bossProg.caughtTotal}/${bossProg.neededCaughtTotal} Lexidex caught · ${bossProg.battlesWon}/${bossProg.neededBattlesWon} battles won`
        }
      </div>

      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:4px;">
        <button class="gk-btn gk-btn-amber" data-action="open-party">Party &amp; Box Swapper</button>
        <button class="gk-btn gk-btn-primary" data-action="close-dojo">
          Back to Meadows <span class="gk-keycap" style="margin-left:6px;height:20px;font-size:10px;">SPACE</span>
        </button>
      </div>
    </div>
  `;

  backdrop.querySelector('[data-action="open-party"]')?.addEventListener('click', () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onOpenParty();
  });
  backdrop.querySelector('[data-action="close-dojo"]')?.addEventListener('click', closeAndReturn);

  root.appendChild(backdrop);
  return { close: cleanup };
}


// ============================================================================
// Roguelite Sanctuary & Expedition Overlays (Zero backdrop-filter blur)
// ============================================================================

export interface OpenSoulDraftOverlayOptions {
  save: PlayerSaveData;
  defaultMode?: ExpeditionMode;
  onClose: () => void;
  onSaveChanged?: (save: PlayerSaveData) => void;
  onLaunchExpedition: (config: {
    scribeClass: ScribeClassId;
    starterIds: string[];
    mode: ExpeditionMode;
  }) => void;
}

export function openSoulDraftOverlay(opts: OpenSoulDraftOverlayOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();

  let selectedClass: ScribeClassId = opts.save.activeScribeClass ?? 'ember_cantor';
  let selectedMode: ExpeditionMode = opts.defaultMode ?? 'spire';
  let closed = false;

  const unlockedSet = new Set<string>([
    ...(opts.save.soulMementos ?? []),
    ...Object.entries(opts.save.lexidex ?? {})
      .filter(([, entry]) => entry.caught)
      .map(([id]) => id),
  ]);
  if (opts.save.starterId) {
    unlockedSet.add(opts.save.starterId);
  }
  if (unlockedSet.size === 0) {
    unlockedSet.add(opts.save.party[0]?.monsterId ?? 'gk_001');
  }
  const unlockedIds = Array.from(unlockedSet);

  const unlockedDefs = unlockedIds
    .map((id) => contentRegistry.getMonster(id))
    .filter((d): d is MonsterDefinition => Boolean(d))
    .sort((a, b) => a.dexNumber - b.dexNumber);

  // Enforce strict 1 Starting Monster (1/1): pickedIds length is ALWAYS 1
  const initialLeadId =
    (opts.save.party[0]?.monsterId && unlockedIds.includes(opts.save.party[0].monsterId)
      ? opts.save.party[0].monsterId
      : opts.save.starterId && unlockedIds.includes(opts.save.starterId)
        ? opts.save.starterId
        : unlockedDefs[0]?.id) ?? 'gk_001';
  const pickedIds: string[] = [initialLeadId];

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Soul Draft Pedestal');

  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const closeAndReturn = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeAndReturn();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) {
      closeAndReturn();
    }
  });

  const render = () => {
    opts.save.activeScribeClass = selectedClass;
    const selectedLeadId = pickedIds[0] ?? unlockedDefs[0]?.id ?? 'gk_001';
    const selectedLeadDef = contentRegistry.getMonster(selectedLeadId) ?? unlockedDefs[0];

    const classes = contentRegistry.listScribeClasses();
    const classCardsHtml = classes
      .map((cls) => {
        const isSel = cls.id === selectedClass;
        return `
          <button class="gk-class-card ${isSel ? 'selected' : ''}" data-action="pick-class" data-id="${cls.id}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:13.5px;color:${isSel ? 'var(--gk-emerald)' : 'var(--gk-brass-light)'};">${escapeHtml(cls.name)}</strong>
              ${renderElementBadge(cls.primaryElement)}
            </div>
            <div style="font-size:11px;color:var(--gk-muted);">${escapeHtml(cls.title)}</div>
            <div style="font-size:11px;line-height:1.35;color:#d6e2f0;">${escapeHtml(cls.passiveDescription)}</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:2px;">
              ${cls.favoredTags.map((t) => `<span class="gk-tag-chip">${escapeHtml(t)}</span>`).join('')}
            </div>
          </button>
        `;
      })
      .join('');

    const pickedDockHtml = [0, 1, 2]
      .map((slot) => {
        if (slot === 0 && selectedLeadDef) {
          const isPristine = Boolean(opts.save.lexidex?.[selectedLeadDef.id]?.pristine);
          return `
            <div style="flex:1;min-width:170px;background:#1b2c3b;border:2px solid var(--gk-emerald);border-radius:7px;padding:7px 10px;display:flex;align-items:center;gap:8px;">
              <div class="gk-icon-box" style="width:40px;height:40px;">
                ${buildMonsterIconHtml(selectedLeadDef, selectedLeadDef.id, { size: 36 })}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(selectedLeadDef.name)} ${isPristine ? '<span class="gk-pristine-star">★</span>' : ''}
                </div>
                <div class="gk-mono" style="font-size:10.5px;color:var(--gk-emerald);">STARTING LEAD · 1/1</div>
              </div>
            </div>
          `;
        }
        return `
          <div style="flex:1;min-width:170px;background:#141d29;border:2px dashed #3d5169;border-radius:7px;padding:8px 10px;display:flex;align-items:center;justify-content:center;gap:6px;color:var(--gk-muted);font-size:11.5px;text-align:center;">
            <span>🔒 Slot ${slot + 1} — Catch during run (CATCH)</span>
          </div>
        `;
      })
      .join('');

    const cardsHtml = unlockedDefs
      .map((def) => {
        const isPicked = def.id === selectedLeadId;
        const worthRank = opts.save.worthinessBySpecies?.[def.id]?.rank ?? 1;
        const isPristine = Boolean(opts.save.lexidex?.[def.id]?.pristine);

        return `
          <button
            class="gk-draft-card ${isPicked ? 'picked' : ''}"
            data-action="toggle-pick"
            data-id="${escapeHtml(def.id)}"
          >
            <div style="display:flex;align-items:center;gap:8px;">
              <div class="gk-icon-box" style="width:42px;height:42px;">
                ${buildMonsterIconHtml(def, def.id, { size: 38 })}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(def.name)} ${isPristine ? '<span class="gk-pristine-star">★</span>' : ''}
                </div>
                <div style="display:flex;align-items:center;gap:4px;margin-top:2px;">
                  ${renderElementBadge(def.element)}
                  <span class="gk-worth-stars" title="Worthiness Rank ${worthRank}">${'★'.repeat(worthRank)}</span>
                </div>
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-top:2px;">
              <div style="display:flex;gap:3px;flex-wrap:wrap;">
                ${(def.archetypeTags ?? []).slice(0, 2).map((t) => `<span class="gk-tag-chip">${escapeHtml(t)}</span>`).join('')}
              </div>
              <span class="gk-mono" style="font-size:10.5px;font-weight:800;color:${isPicked ? 'var(--gk-emerald)' : 'var(--gk-muted)'};">
                ${isPicked ? 'SELECTED' : 'SELECT'}
              </span>
            </div>
          </button>
        `;
      })
      .join('');

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-height:min(710px, 95vh);">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">SOUL DRAFT PEDESTAL</h2>
            <div style="font-size:12px;color:var(--gk-muted);">Choose a Scribe Class &amp; 1 Starting Glyphkin from your caught Soul Mementos. Catch up to 2 more allies during your run!</div>
          </div>
          <button class="gk-btn gk-btn-sm" data-action="close">Close (ESC)</button>
        </div>

        <div class="gk-modal-body">
          <h3 class="gk-section-heading">1. Scribe Class</h3>
          <div class="gk-class-grid">${classCardsHtml}</div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin:8px 0 6px;flex-wrap:wrap;">
            <h3 class="gk-section-heading" style="margin:0;">2. Starting Glyphkin (1/1)</h3>
            <span class="gk-mono" style="font-size:11.5px;color:var(--gk-emerald);">
              Catch wild Glyphkin mid-run with CATCH to fill Slots 2 &amp; 3!
            </span>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">${pickedDockHtml}</div>

          <div style="font-size:11px;color:var(--gk-muted);margin-bottom:6px;">
            Unlocked Soul Mementos (${unlockedDefs.length}) · Click any previously caught Glyphkin to make it your starting lead.
          </div>
          <div class="gk-draft-grid">${cardsHtml}</div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:10px;margin-top:8px;border-top:2px solid rgba(184,138,74,0.4);">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="gk-tab-btn ${selectedMode === 'spire' ? 'active' : ''}" data-action="pick-mode" data-mode="spire">6-Act Mainland</button>
            <button class="gk-tab-btn ${selectedMode === 'archipelago' ? 'active' : ''}" data-action="pick-mode" data-mode="archipelago">🏝️ Archipelago (Acts 7–10)</button>
            <button class="gk-tab-btn ${selectedMode === 'daily_seeded' ? 'active' : ''}" data-action="pick-mode" data-mode="daily_seeded">Daily Seed (#${getDailySeed() % 100000})</button>
            <button class="gk-tab-btn ${selectedMode === 'endless_abyss' ? 'active' : ''}" data-action="pick-mode" data-mode="endless_abyss">Endless Abyss</button>
          </div>
          <button
            class="gk-btn gk-btn-primary"
            data-action="launch-run"
          >
            Launch Run with ${escapeHtml(selectedLeadDef?.name ?? 'Glyphkin')}
          </button>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-action="close"]')?.addEventListener('click', closeAndReturn);

    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="pick-class"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id as ScribeClassId | undefined;
        if (!id) return;
        selectedClass = id;
        opts.save.activeScribeClass = id;
        soundManager.playSfx('ui_click');
        void saveStore.save(opts.save);
        opts.onSaveChanged?.(opts.save);
        render();
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="toggle-pick"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (!id) return;
        const def = contentRegistry.getMonster(id);
        if (!def) return;
        pickedIds.splice(0, pickedIds.length, id);
        soundManager.playCry(id, def.cryUrl);
        render();
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="pick-mode"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMode = (btn.dataset.mode as ExpeditionMode) ?? 'spire';
        soundManager.playSfx('ui_click');
        render();
      });
    });

    backdrop.querySelector('[data-action="launch-run"]')?.addEventListener('click', () => {
      const leadId = pickedIds[0] ?? unlockedDefs[0]?.id;
      if (!leadId) return;
      cleanup();
      soundManager.playSfx('door_open');
      opts.onLaunchExpedition({
        scribeClass: selectedClass,
        starterIds: [leadId],
        mode: selectedMode,
      });
    });
  };

  render();
  root.appendChild(backdrop);
  return { close: cleanup };
}

export interface OpenSanctuaryForgeOverlayOptions {
  save: PlayerSaveData;
  onClose: () => void;
  onSaveChanged?: (save: PlayerSaveData) => void;
}

export function openSanctuaryForgeOverlay(opts: OpenSanctuaryForgeOverlayOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();
  let closed = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Scribe Forge');

  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const closeAndReturn = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeAndReturn();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) {
      closeAndReturn();
    }
  });

  const render = () => {
    const shards = opts.save.inkShards ?? 0;
    const upgrades = contentRegistry.listSanctuaryUpgrades();

    const cardsHtml = upgrades
      .map((upg) => {
        const rank = opts.save.sanctuaryUpgrades?.[upg.id] ?? 0;
        const maxed = rank >= upg.maxRank;
        const cost = upg.baseCostShards + rank * upg.costStepShards;
        const canBuy = !maxed && shards >= cost;
        const pipsHtml = Array.from({ length: upg.maxRank })
          .map(
            (_, i) =>
              `<span style="display:inline-block;width:14px;height:8px;border-radius:2px;background:${
                i < rank ? '#2ee877' : '#1b2636'
              };border:1px solid ${i < rank ? '#93ffb9' : '#4a5f78'};"></span>`
          )
          .join('');

        return `
          <div style="background:#18222f;border:2px solid ${maxed ? '#ffd754' : '#455973'};border-radius:7px;padding:10px 12px;display:flex;flex-direction:column;gap:7px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:14px;color:var(--gk-ivory);">${escapeHtml(upg.name)}</strong>
              <span class="gk-mono" style="font-size:11px;color:${maxed ? '#ffd754' : 'var(--gk-muted)'};">Rank ${rank}/${upg.maxRank}</span>
            </div>
            <div style="display:flex;gap:4px;">${pipsHtml}</div>
            <div style="font-size:12px;line-height:1.4;color:#cad8e8;flex:1;">${escapeHtml(upg.description)}</div>
            <div style="display:flex;justify-content:flex-end;margin-top:2px;">
              ${
                maxed
                  ? '<span class="gk-mono" style="font-size:11.5px;font-weight:800;color:#ffd754;padding:4px 8px;">★ MAXED</span>'
                  : `<button class="gk-btn gk-btn-sm ${canBuy ? 'gk-btn-primary' : ''}" data-action="buy-upg" data-id="${escapeHtml(
                      upg.id
                    )}" ${canBuy ? '' : 'disabled style="opacity:0.45;cursor:not-allowed;"'}>Upgrade · ${cost} Shards</button>`
              }
            </div>
          </div>
        `;
      })
      .join('');

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">SCRIBE FORGE — PERMANENT UPGRADES</h2>
            <div style="font-size:12px;color:var(--gk-muted);">Invest Ink Shards earned from expeditions into permanent Sanctuary boons.</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="gk-mono" style="background:#2b2240;border:2px solid #a78bfa;border-radius:6px;padding:5px 12px;font-size:13px;font-weight:800;color:#e4d9ff;">
              ◆ ${shards} INK SHARDS
            </div>
            <button class="gk-btn gk-btn-sm" data-action="close">Close (ESC)</button>
          </div>
        </div>
        <div class="gk-modal-body">
          <div class="gk-forge-grid">${cardsHtml}</div>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-action="close"]')?.addEventListener('click', closeAndReturn);

    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="buy-upg"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (!id) return;
        const upg = contentRegistry.getSanctuaryUpgrade(id);
        if (!upg) return;
        const rank = opts.save.sanctuaryUpgrades?.[id] ?? 0;
        if (rank >= upg.maxRank) return;
        const cost = upg.baseCostShards + rank * upg.costStepShards;
        if ((opts.save.inkShards ?? 0) < cost) return;

        opts.save.inkShards -= cost;
        if (!opts.save.sanctuaryUpgrades) opts.save.sanctuaryUpgrades = {};
        opts.save.sanctuaryUpgrades[id] = rank + 1;
        soundManager.playSfx('level_up');
        gameRuntime.setSave(opts.save);
        void saveStore.save(opts.save);
        opts.onSaveChanged?.(opts.save);
        render();
      });
    });
  };

  render();
  root.appendChild(backdrop);
  return { close: cleanup };
}

export interface OpenBiomeMonolithsOverlayOptions {
  save: PlayerSaveData;
  title?: string;
  onClose: () => void;
  onLaunchAct: (actIndex: number) => void;
  onLaunchMode: (mode: ExpeditionMode) => void;
  onResumeActiveRun?: () => void;
}

export function openBiomeMonolithsOverlay(opts: OpenBiomeMonolithsOverlayOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();
  let closed = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', opts.title ?? 'Biome Monoliths & Expedition Arch');

  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const closeAndReturn = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeAndReturn();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) {
      closeAndReturn();
    }
  });

  const activeRun = opts.save.activeRunSnapshot;
  const dailySeed = getDailySeed();

  const resumeBannerHtml = activeRun
    ? `
      <div style="background:#1a3629;border:2px solid var(--gk-emerald);border-radius:7px;padding:10px 14px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="font-size:13px;font-weight:800;color:var(--gk-emerald);">ACTIVE EXPEDITION IN PROGRESS</div>
          <div class="gk-mono" style="font-size:12px;color:#d6ffe3;margin-top:2px;">
            Act ${activeRun.currentActIndex} · ${escapeHtml(BIOME_METADATA[activeRun.actMap.biomeId]?.name ?? activeRun.actMap.biomeId)} · Nodes Cleared: ${activeRun.nodesCleared} · Ink Drops: ${activeRun.inkDrops}
          </div>
        </div>
        <button class="gk-btn gk-btn-primary" data-action="resume-run">Resume Expedition</button>
      </div>
    `
    : '';

  const monolithCardsHtml = BIOME_ORDER.map((bId) => {
    const meta = BIOME_METADATA[bId];
    const sealed = Boolean(
      opts.save.flags.biomeSeals?.[bId] || (bId === 'HomeRowMeadows' && opts.save.flags.homeRowSeal)
    );
    return `
      <div style="background:#18222f;border:2px solid ${sealed ? '#ffd754' : '#435873'};border-radius:7px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span class="gk-mono" style="font-size:11px;font-weight:800;color:${meta.accentHex};">ACT ${meta.actIndex}</span>
          ${
            sealed
              ? '<span style="font-size:10px;font-weight:800;color:#ffd754;">★ SEAL EARNED</span>'
              : `<span class="gk-mono" style="font-size:10.5px;color:var(--gk-muted);">Lv.${meta.levelBand[0]}–${meta.levelBand[1]}</span>`
          }
        </div>
        <div style="font-size:15px;font-weight:800;color:var(--gk-ivory);">${escapeHtml(meta.name)}</div>
        <div class="gk-mono" style="font-size:11.5px;color:#cfe4ff;background:#121a24;border:1px solid #304258;border-radius:4px;padding:3px 7px;">
          Keys: ${escapeHtml(meta.keyboardFocusLabel)}
        </div>
        <div style="font-size:11.5px;color:var(--gk-muted);">Scribe Boss: <strong style="color:var(--gk-brass-light);">${escapeHtml(meta.bossName)}</strong></div>
        <button class="gk-btn gk-btn-sm gk-btn-amber" style="margin-top:auto;" data-action="launch-act" data-act="${meta.actIndex}">
          Practice Act ${meta.actIndex} Trail
        </button>
      </div>
    `;
  }).join('');

  backdrop.innerHTML = `
    <div class="gk-panel gk-modal-shell">
      <div class="gk-modal-header">
        <div>
          <h2 class="gk-modal-title">${escapeHtml(opts.title ?? 'EXPEDITION ARCH & BIOME MONOLITHS')}</h2>
          <div style="font-size:12px;color:var(--gk-muted);">Embark on a full 6-Act Spire climb, Daily Seeded run, Endless Mythic Abyss, or jump to any Act to practice its keyboard row!</div>
        </div>
        <button class="gk-btn gk-btn-sm" data-action="close">Close (ESC)</button>
      </div>
      <div class="gk-modal-body">
        ${resumeBannerHtml}

        <h3 class="gk-section-heading">Expedition Modes</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-bottom:14px;">
          <div style="background:#1c2a3a;border:2px solid var(--gk-emerald);border-radius:7px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;">
            <strong style="font-size:14px;color:var(--gk-emerald);">Full 6-Act Spire Run</strong>
            <div style="font-size:12px;color:#cde0f2;flex:1;">Climb Acts 1 through 6 from Home-Row Meadows to The Inkwell Abyss with branching trails, relics &amp; traits.</div>
            <button class="gk-btn gk-btn-sm gk-btn-primary" data-action="launch-mode" data-mode="spire">Start Spire Run</button>
          </div>
          <div style="background:#1c2738;border:2px solid #48b3ff;border-radius:7px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;">
            <strong style="font-size:14px;color:#7ce0ff;">Daily Seeded Run</strong>
            <div style="font-size:12px;color:#cde0f2;flex:1;">Everyone shares today's procedural trail map &amp; encounters. Seed <span class="gk-mono">#${dailySeed % 1000000}</span>.</div>
            <button class="gk-btn gk-btn-sm" style="border-color:#48b3ff;" data-action="launch-mode" data-mode="daily_seeded">Start Daily Run</button>
          </div>
          <div style="background:#261c38;border:2px solid #a78bfa;border-radius:7px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;">
            <strong style="font-size:14px;color:#d8c4ff;">Endless Mythic Abyss</strong>
            <div style="font-size:12px;color:#ddd2f5;flex:1;">Escalating infinite Acts featuring Endgame Lexicon Mythicals (#112–#120) and huge Ink Shard payouts!</div>
            <button class="gk-btn gk-btn-sm" style="border-color:#a78bfa;" data-action="launch-mode" data-mode="endless_abyss">Enter Endless Abyss</button>
          </div>
        </div>

        <h3 class="gk-section-heading">Biome Shortcut Monoliths (Targeted Keyboard-Row Practice)</h3>
        <div class="gk-monolith-grid">${monolithCardsHtml}</div>
      </div>
    </div>
  `;

  backdrop.querySelector('[data-action="close"]')?.addEventListener('click', closeAndReturn);
  backdrop.querySelector('[data-action="resume-run"]')?.addEventListener('click', () => {
    cleanup();
    soundManager.playSfx('door_open');
    opts.onResumeActiveRun?.();
  });
  backdrop.querySelectorAll<HTMLButtonElement>('[data-action="launch-mode"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = (btn.dataset.mode as ExpeditionMode) ?? 'spire';
      cleanup();
      soundManager.playSfx('door_open');
      opts.onLaunchMode(mode);
    });
  });
  backdrop.querySelectorAll<HTMLButtonElement>('[data-action="launch-act"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = Number(btn.dataset.act ?? 1);
      cleanup();
      soundManager.playSfx('door_open');
      opts.onLaunchAct(act);
    });
  });

  root.appendChild(backdrop);
  return { close: cleanup };
}

export interface OpenTraitDraftOverlayOptions {
  targetMember?: PartyMonster;
  squad: PartyMonster[];
  choices: PassiveTraitDef[];
  rerollsRemaining: number;
  onSelect: (trait: PassiveTraitDef) => void;
  onReroll?: () => { choices: PassiveTraitDef[]; rerollsRemaining: number };
}

export function openTraitDraftOverlay(opts: OpenTraitDraftOverlayOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();

  let currentChoices = [...opts.choices];
  let rerolls = opts.rerollsRemaining;
  let closed = false;
  let inputReady = false;
  const readyTimer = window.setTimeout(() => {
    inputReady = true;
  }, 180);

  const squadTags: Set<ArchetypeTag> = getSquadArchetypeTags(opts.squad);
  const targetDef = opts.targetMember
    ? contentRegistry.getMonster(opts.targetMember.monsterId)
    : undefined;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Level-Up Passive Trait Draft');

  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.clearTimeout(readyTimer);
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const chooseTrait = (index: number) => {
    const picked = currentChoices[index];
    if (!picked) return;
    cleanup();
    soundManager.playSfx('level_up');
    opts.onSelect(picked);
  };

  const triggerReroll = () => {
    if (rerolls <= 0 || !opts.onReroll) return;
    const next = opts.onReroll();
    currentChoices = next.choices;
    rerolls = next.rerollsRemaining;
    soundManager.playSfx('ui_click');
    render();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!inputReady) return;
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      e.preventDefault();
      e.stopPropagation();
      chooseTrait(Number(e.key) - 1);
    } else if ((e.key === 'r' || e.key === 'R') && rerolls > 0 && opts.onReroll) {
      e.preventDefault();
      e.stopPropagation();
      triggerReroll();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  const render = () => {
    const rarityBadgeColor = (rarity: PassiveTraitDef['rarity']) =>
      rarity === 'mythic' ? '#ffd754' : rarity === 'rare' ? '#63c8ff' : '#9eb0c4';

    const cardsHtml = currentChoices
      .map((tr, i) => {
        const isMatch = squadTags.has(tr.archetypeTag);
        return `
          <button class="gk-trait-card rarity-${tr.rarity}" data-action="pick-trait" data-idx="${i}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span class="gk-keycap">${i + 1}</span>
              <span class="gk-mono" style="font-size:10.5px;font-weight:800;text-transform:uppercase;color:${rarityBadgeColor(
                tr.rarity
              )};">${escapeHtml(tr.rarity)}</span>
            </div>
            <div style="font-size:16px;font-weight:800;color:var(--gk-ivory);">${escapeHtml(tr.name)}</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <span class="gk-tag-chip ${isMatch ? 'match' : ''}">${escapeHtml(tr.archetypeTag)}${
          isMatch ? ' ★' : ''
        }</span>
              ${tr.elementAffinity ? renderElementBadge(tr.elementAffinity) : ''}
            </div>
            <p style="margin:2px 0 0;font-size:12.5px;line-height:1.45;color:#d6e3f0;flex:1;">
              ${escapeHtml(tr.description)}
            </p>
            <div class="gk-mono" style="font-size:10.5px;color:var(--gk-muted);padding-top:6px;border-top:1px solid #304157;">
              Trigger: ${escapeHtml(tr.trigger.replace(/_/g, ' '))}
            </div>
          </button>
        `;
      })
      .join('');

    const headerSub = opts.targetMember
      ? `${targetDef?.name ?? opts.targetMember.monsterId} leveled up to Lv.${opts.targetMember.level}! Pick 1 of 3 Passive Traits:`
      : 'Pick 1 of 3 Passive Traits weighted to your squad Archetypes:';

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:880px;">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">LEVEL-UP TRAIT DRAFT</h2>
            <div style="font-size:12.5px;color:var(--gk-muted);">${escapeHtml(headerSub)}</div>
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            ${Array.from(squadTags)
              .slice(0, 5)
              .map((t) => `<span class="gk-tag-chip match">${escapeHtml(t)}</span>`)
              .join('')}
          </div>
        </div>

        <div class="gk-modal-body">
          <div class="gk-trait-grid">${cardsHtml}</div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:10px;margin-top:8px;border-top:1px solid rgba(184,138,74,0.4);">
          <div style="font-size:12px;color:var(--gk-muted);">
            Press <span class="gk-keycap" style="height:20px;font-size:10px;">1</span>
            <span class="gk-keycap" style="height:20px;font-size:10px;">2</span>
            <span class="gk-keycap" style="height:20px;font-size:10px;">3</span> to draft instantly
          </div>
          ${
            opts.onReroll
              ? `<button class="gk-btn gk-btn-sm gk-btn-amber" data-action="reroll-traits" ${
                  rerolls <= 0 ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''
                }>Reroll (${rerolls} left) <span class="gk-keycap" style="margin-left:5px;height:18px;font-size:10px;">R</span></button>`
              : ''
          }
        </div>
      </div>
    `;

    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="pick-trait"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chooseTrait(Number(btn.dataset.idx ?? 0));
      });
    });

    backdrop.querySelector('[data-action="reroll-traits"]')?.addEventListener('click', triggerReroll);
  };

  render();
  root.appendChild(backdrop);
  return { close: cleanup };
}

export interface OpenRunSummaryOverlayOptions {
  summary: RunFinalizationSummary;
  receiptMeta?: RunReceiptMeta;
  onReturnToSanctuary: () => void;
}

export function openRunSummaryOverlay(opts: OpenRunSummaryOverlayOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();
  const { summary } = opts;

  let closed = false;
  let inputReady = false;
  const readyTimer = window.setTimeout(() => {
    inputReady = true;
  }, 220);

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Expedition Summary');

  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.clearTimeout(readyTimer);
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const finish = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onReturnToSanctuary();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!inputReady) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      finish();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  const romanRanks = ['I', 'II', 'III', 'IV', 'V'];
  const worthRowsHtml = summary.worthinessUpdates
    .map((u) => {
      const def = contentRegistry.getMonster(u.speciesId);
      const nextThreshold: number =
        u.newRank < 5
          ? (WORTHINESS_THRESHOLDS[u.newRank as 1 | 2 | 3 | 4] ?? WORTHINESS_THRESHOLDS[4])
          : WORTHINESS_THRESHOLDS[4];
      const prevThreshold: number =
        WORTHINESS_THRESHOLDS[Math.max(0, Math.min(4, u.newRank - 1)) as 0 | 1 | 2 | 3 | 4];
      const pct =
        u.newRank >= 5
          ? 100
          : Math.max(
              4,
              Math.min(
                100,
                Math.round(
                  ((u.progress.xp - prevThreshold) / Math.max(1, nextThreshold - prevThreshold)) * 100
                )
              )
            );
      return `
        <div style="display:flex;align-items:center;gap:10px;background:#17212e;border:1px solid ${
          u.rankedUp ? '#ffd754' : '#354860'
        };border-radius:6px;padding:8px 10px;">
          <div class="gk-icon-box" style="width:44px;height:44px;">
            ${buildMonsterIconHtml(def, u.speciesId, { size: 40 })}
          </div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div>
                <strong style="font-size:13.5px;">${escapeHtml(u.name)}</strong>
                <span class="gk-worth-stars" style="margin-left:6px;">${'★'.repeat(u.newRank)} (Rank ${romanRanks[u.newRank - 1]})</span>
              </div>
              <div class="gk-mono" style="font-size:11.5px;color:var(--gk-emerald);">
                +${u.xpGained} XP ${u.rankedUp ? '<span style="color:#ffd754;font-weight:800;margin-left:4px;">★ RANK UP!</span>' : ''}
              </div>
            </div>
            <div class="gk-hp-track" style="margin-top:5px;height:7px;">
              <div class="gk-hp-fill" style="width:${pct}%;background:linear-gradient(90deg,#f7b538,#ffe47a);"></div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  const mementosHtml =
    summary.newSoulMementos.length > 0
      ? `
        <div style="background:#19342b;border:1px solid var(--gk-emerald);border-radius:6px;padding:8px 10px;font-size:12px;color:#d6ffe3;">
          <strong>New Soul Mementos Banked:</strong> ${summary.newSoulMementos
            .map((id) => escapeHtml(contentRegistry.getMonster(id)?.name ?? id))
            .join(', ')}
        </div>
      `
      : '';

  const bannerBg = summary.victory ? '#1f6638' : '#5e3d19';
  const bannerBorder = summary.victory ? '#7ee39b' : '#f7b538';
  const bannerLabel = summary.victory ? 'EXPEDITION TRIUMPH!' : 'RETURNED TO SANCTUARY';

  backdrop.innerHTML = `
    <div class="gk-panel gk-modal-compact" style="width:min(660px,94vw);gap:12px;">
      <div style="text-align:center;">
        <div style="display:inline-block;padding:6px 16px;border-radius:5px;background:${bannerBg};border:2px solid ${bannerBorder};font-size:15px;font-weight:800;letter-spacing:0.08em;color:#fff;">
          ${bannerLabel}
        </div>
        <div style="font-size:12.5px;color:var(--gk-muted);margin-top:5px;">
          ${
            summary.victory
              ? 'Your Scribe squad conquered the trail and engraved its legend in the Sanctuary!'
              : 'Your squad rests safely by the hearth—all Ink Shards, Worthiness XP &amp; Soul Mementos are permanently banked!'
          }
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
        <div class="gk-kpi-card" style="padding:8px;">
          <div class="gk-kpi-value" style="font-size:20px;color:#d8c4ff;">+${summary.inkShardsBanked}</div>
          <div class="gk-kpi-label">Ink Shards</div>
        </div>
        <div class="gk-kpi-card" style="padding:8px;">
          <div class="gk-kpi-value" style="font-size:20px;">Act ${summary.actReached}</div>
          <div class="gk-kpi-label">Reached</div>
        </div>
        <div class="gk-kpi-card" style="padding:8px;">
          <div class="gk-kpi-value" style="font-size:20px;">${summary.nodesCleared}</div>
          <div class="gk-kpi-label">Nodes Cleared</div>
        </div>
        <div class="gk-kpi-card" style="padding:8px;">
          <div class="gk-kpi-value" style="font-size:20px;">${summary.battlesWon}</div>
          <div class="gk-kpi-label">Battles Won</div>
        </div>
      </div>

      ${mementosHtml}

      <div>
        <h3 class="gk-section-heading">Squad Worthiness Progression</h3>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${worthRowsHtml}
        </div>
      </div>

      <div data-role="receipt-toast" style="display:none;text-align:center;font-size:12px;font-weight:800;color:var(--gk-emerald);"></div>

      <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;padding-top:4px;">
        <button class="gk-btn gk-btn-sm" data-action="copy-run-receipt" title="Copy formatted Scribe Run Receipt to clipboard">
          📋 Copy Scribe Receipt
        </button>
        <button class="gk-btn gk-btn-sm gk-btn-amber" data-action="save-run-png" title="Download shareable Run Receipt PNG card">
          🖼 Save Run Card PNG
        </button>
        <button class="gk-btn gk-btn-primary" data-action="return-sanctuary">
          Return to Scribe Sanctuary <span class="gk-keycap" style="margin-left:8px;height:20px;font-size:10px;">SPACE</span>
        </button>
      </div>
    </div>
  `;

  const receiptToastEl = backdrop.querySelector<HTMLDivElement>('[data-role="receipt-toast"]');
  const showReceiptNotice = (msg: string) => {
    if (!receiptToastEl) return;
    receiptToastEl.textContent = msg;
    receiptToastEl.style.display = 'block';
  };

  backdrop.querySelector('[data-action="copy-run-receipt"]')?.addEventListener('click', () => {
    soundManager.playSfx('ui_click');
    const receipt = formatRunReceiptText(summary, opts.receiptMeta);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(receipt)
        .then(() => showReceiptNotice('✓ Scribe Run Receipt copied to clipboard!'))
        .catch(() => showReceiptNotice(receipt.split('\n')[0]));
    } else {
      showReceiptNotice('✓ Receipt formatted: ' + receipt.split('\n')[1]);
    }
  });

  backdrop.querySelector('[data-action="save-run-png"]')?.addEventListener('click', () => {
    soundManager.playSfx('ui_click');
    void downloadRunReceiptPng(summary, opts.receiptMeta).then((ok) => {
      showReceiptNotice(ok ? '✓ Downloaded Run Card PNG!' : 'Could not export PNG in this browser.');
    });
  });

  backdrop.querySelector('[data-action="return-sanctuary"]')?.addEventListener('click', finish);
  root.appendChild(backdrop);
  return { close: cleanup };
}
