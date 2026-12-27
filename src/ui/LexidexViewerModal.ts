/**
 * Dedicated Illustrated "Pokédex" (Glyphkin Lexidex) Entry Viewer Screen
 *
 * - Browse all 360 Glyphkin with instant search + Region / Element / Stage / Caught filters
 * - Live crisp sprite stage with Pose switcher (Idle / Attack / Hit / Happy) & ★ Pristine toggle
 * - Play Cry button with animated audio equalizer bars
 * - Full biometrics: Category, Height (m & ft/in), Weight (kg & lbs), Habitat, Keyboard Focus
 * - Base Stats breakdown + Base Stat Total (BST)
 * - Interactive Visual Evolution Chain (click any pre-evo, evolution, or split branch to inspect!)
 * - Full keyboard navigation: [Up/Down / W/S] browse, [Left/Right] prev/next, [C] cry, [ESC/L] close
 */

import type { BiomeId, ElementType, MonsterDefinition, PlayerSaveData } from '../types';
import { BIOME_METADATA, BIOME_ORDER } from '../data/biomes';
import { contentRegistry } from '../data/registry';
import {
  buildEvolutionFamilyGraph,
  deriveDexMetadata,
  formatHeightImperial,
  formatWeightImperial,
  getEvolutionFamilySummary,
} from '../data/evolutionCatalog';
import { getSubRouteForMonster } from '../data/subRoutes';
import { getPristineIconDataUrl } from '../art/pristineRemapper';
import {
  explainMoveFlags,
  formatAbilityTriggerLabel,
  getMoveDisplayName,
} from '../combat/abilityEngine';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';

export interface OpenLexidexViewerOptions {
  save: PlayerSaveData;
  initialMonsterId?: string;
  onClose: () => void;
}

const STYLE_ID = 'gk-lexidex-viewer-css';
type PoseKey = 'idle' | 'attack' | 'hit' | 'happy';
const POSE_COORDS: Record<PoseKey, { sx: number; sy: number; label: string }> = {
  idle: { sx: 2, sy: 2, label: 'Idle' },
  attack: { sx: 70, sy: 2, label: 'Attack' },
  hit: { sx: 2, sy: 70, label: 'Hit' },
  happy: { sx: 70, sy: 70, label: 'Happy' },
};

const ELEMENT_COLOR: Record<ElementType, { bg: string; border: string; text: string }> = {
  Ember: { bg: '#5c2112', border: '#ff7b3b', text: '#ffd3b6' },
  Tide: { bg: '#123659', border: '#48b3ff', text: '#c2ecff' },
  Volt: { bg: '#54400b', border: '#ffd43b', text: '#fff3b8' },
  Terra: { bg: '#1b421d', border: '#65c957', text: '#cbf5c2' },
  Gloom: { bg: '#2f1d59', border: '#a78bfa', text: '#e3d8ff' },
};

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtDex(n: number): string {
  return `#${String(n).padStart(3, '0')}`;
}

function ensureViewerStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes gkCryBar {
      0%, 100% { transform: scaleY(0.35); }
      50% { transform: scaleY(1); }
    }
    .gk-dex-shell {
      width: min(1140px, 97vw);
      height: min(740px, 94vh);
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 13px 16px 14px;
      color: var(--gk-ivory, #f5efe0);
    }
    .gk-dex-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 9px;
      border-bottom: 2px solid rgba(184, 138, 74, 0.45);
      flex-wrap: wrap;
    }
    .gk-dex-body {
      display: grid;
      grid-template-columns: 315px 1fr;
      gap: 13px;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }
    @media (max-width: 840px) {
      .gk-dex-body {
        grid-template-columns: 1fr;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      .gk-dex-sidebar {
        max-height: 44dvh;
      }
      .gk-dex-pill-row {
        flex-wrap: nowrap;
        overflow-x: auto;
        padding-bottom: 3px;
        -webkit-overflow-scrolling: touch;
      }
      .gk-dex-pill {
        flex-shrink: 0;
        padding: 5px 9px;
      }
    }
    .gk-dex-sidebar {
      display: flex;
      flex-direction: column;
      gap: 7px;
      min-height: 0;
      background: #141e2b;
      border: 2px solid #3c5068;
      border-radius: 8px;
      padding: 9px;
    }
    .gk-dex-filters {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .gk-dex-input {
      width: 100%;
      box-sizing: border-box;
      background: #0e1620;
      color: #f5efe0;
      border: 2px solid #455b75;
      border-radius: 5px;
      padding: 5px 9px;
      font-family: var(--gk-font-mono, monospace);
      font-size: 12px;
      outline: none;
    }
    .gk-dex-input:focus {
      border-color: #3cf08c;
    }
    .gk-dex-select-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 5px;
    }
    .gk-dex-select {
      background: #0e1620;
      color: #dce9f7;
      border: 1.5px solid #455b75;
      border-radius: 5px;
      padding: 4px 6px;
      font-size: 11px;
      font-weight: 700;
    }
    .gk-dex-pill-row {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
    }
    .gk-dex-pill {
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px solid #42566e;
      background: #1a2636;
      color: #a8bed6;
      font-size: 10px;
      font-weight: 800;
      cursor: pointer;
    }
    .gk-dex-pill.active {
      background: #1d4432;
      border-color: #3cf08c;
      color: #d9ffe9;
    }
    .gk-dex-list {
      flex: 1;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-right: 3px;
    }
    .gk-dex-list::-webkit-scrollbar,
    .gk-dex-main::-webkit-scrollbar {
      width: 7px;
    }
    .gk-dex-list::-webkit-scrollbar-track,
    .gk-dex-main::-webkit-scrollbar-track {
      background: #0e151f;
      border-radius: 4px;
    }
    .gk-dex-list::-webkit-scrollbar-thumb,
    .gk-dex-main::-webkit-scrollbar-thumb {
      background: #485e78;
      border-radius: 4px;
    }
    .gk-dex-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 7px;
      border-radius: 6px;
      border: 1.5px solid #2f4054;
      background: #192433;
      color: #f5efe0;
      cursor: pointer;
      text-align: left;
      width: 100%;
    }
    .gk-dex-row:hover {
      border-color: #c89d54;
      background: #202f42;
    }
    .gk-dex-row.selected {
      border-color: #3cf08c;
      background: #1b3838;
    }
    .gk-dex-row img {
      width: 30px;
      height: 30px;
      image-rendering: pixelated;
      object-fit: contain;
      flex-shrink: 0;
    }
    .gk-dex-main {
      background: linear-gradient(180deg, #1b2838 0%, #131d2a 100%);
      border: 2px solid #b88a4a;
      border-radius: 9px;
      padding: 14px 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-height: 0;
    }
    .gk-dex-hero {
      display: grid;
      grid-template-columns: 220px 1fr;
      gap: 16px;
      align-items: stretch;
    }
    @media (max-width: 680px) {
      .gk-dex-hero {
        grid-template-columns: 1fr;
      }
    }
    .gk-dex-stage {
      background: radial-gradient(circle at 50% 45%, #2b445e 0%, #152130 68%, #0e1620 100%);
      border: 2.5px solid #e6be6c;
      border-radius: 10px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      position: relative;
      box-shadow: inset 0 0 0 2px #0f1722;
    }
    .gk-dex-stage.pristine {
      border-color: #ffe26b;
      box-shadow: inset 0 0 22px rgba(255, 224, 102, 0.22), 0 0 14px rgba(255, 215, 84, 0.25);
    }
    .gk-dex-sprite-canvas {
      width: 148px;
      height: 148px;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      display: block;
    }
    .gk-dex-pose-bar {
      display: flex;
      gap: 4px;
      width: 100%;
      justify-content: center;
    }
    .gk-dex-pose-btn {
      padding: 2px 6px;
      border-radius: 4px;
      border: 1px solid #485e78;
      background: #131d29;
      color: #a9bed6;
      font-size: 9.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .gk-dex-pose-btn.active {
      background: #23473a;
      border-color: #3cf08c;
      color: #d9ffe9;
    }
    .gk-dex-bio-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 7px;
      margin-top: 8px;
    }
    @media (max-width: 680px) {
      .gk-dex-bio-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .gk-dex-bio-cell {
      background: #111924;
      border: 1.5px solid #33465d;
      border-radius: 6px;
      padding: 6px 8px;
    }
    .gk-dex-bio-label {
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #8ea6c2;
    }
    .gk-dex-bio-val {
      font-family: var(--gk-font-mono, monospace);
      font-size: 12.5px;
      font-weight: 900;
      color: #fff4da;
      margin-top: 2px;
    }
    .gk-dex-lore-card {
      background: linear-gradient(180deg, #1f2b3a 0%, #16202d 100%);
      border-left: 4px solid #f0c259;
      border-top: 1px solid #35475e;
      border-right: 1px solid #35475e;
      border-bottom: 1px solid #35475e;
      border-radius: 6px;
      padding: 10px 12px;
      font-size: 13px;
      line-height: 1.5;
      color: #e4eef9;
    }
    .gk-dex-lower-grid {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      gap: 12px;
    }
    @media (max-width: 720px) {
      .gk-dex-lower-grid {
        grid-template-columns: 1fr;
      }
    }
    .gk-dex-card {
      background: #121b26;
      border: 1.5px solid #354961;
      border-radius: 8px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .gk-evo-chain {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: nowrap;
      overflow-x: auto;
      padding-bottom: 4px;
    }
    .gk-evo-node {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1px;
      padding: 4px 5px;
      border-radius: 7px;
      background: #192534;
      border: 2px solid #415670;
      color: #f5efe0;
      cursor: pointer;
      min-width: 66px;
      flex-shrink: 0;
      transition: transform 90ms ease, border-color 110ms ease;
    }
    .gk-evo-node:hover {
      transform: translateY(-2px);
      border-color: #f0c259;
    }
    .gk-evo-node.current {
      border-color: #3cf08c;
      background: #193b2e;
    }
    .gk-evo-node.split {
      border-color: #ffe066;
      background: #2e2613;
    }
    .gk-evo-node img {
      width: 32px;
      height: 32px;
      image-rendering: pixelated;
      object-fit: contain;
    }
    .gk-evo-arrow {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      font-family: var(--gk-font-mono, monospace);
      font-size: 9.5px;
      font-weight: 900;
      color: #ffd754;
    }
    .gk-cry-bars {
      display: inline-flex;
      align-items: flex-end;
      gap: 2px;
      height: 12px;
    }
    .gk-cry-bars span {
      width: 3px;
      height: 100%;
      background: #ffe066;
      border-radius: 2px;
      transform-origin: bottom;
    }
    .gk-cry-bars.playing span:nth-child(1) { animation: gkCryBar 0.28s ease-in-out infinite; }
    .gk-cry-bars.playing span:nth-child(2) { animation: gkCryBar 0.22s ease-in-out 0.08s infinite; }
    .gk-cry-bars.playing span:nth-child(3) { animation: gkCryBar 0.26s ease-in-out 0.14s infinite; }
  `;
  document.head.appendChild(style);
}

export function openLexidexViewerModal(opts: OpenLexidexViewerOptions): OverlayHandle {
  ensureViewerStyles();
  const root = document.getElementById('hud-overlay-root') ?? document.body;
  const allMonsters = contentRegistry.listMonsters();

  let selectedId = opts.initialMonsterId ?? opts.save.party[0]?.monsterId ?? allMonsters[0]?.id ?? 'gk_001';
  if (!contentRegistry.getMonster(selectedId) && allMonsters[0]) {
    selectedId = allMonsters[0].id;
  }

  let searchQuery = '';
  let biomeFilter: BiomeId | '' = '';
  let elementFilter: ElementType | '' = '';
  let statusFilter: 'all' | 'caught' | 'stage3' | 'stage2' | 'split' | 'crossgen' | 'pristine' = 'all';
  let activePose: PoseKey = 'idle';
  let pristinePreview = false;
  let inspectedDexMoveId: string | null = null;
  let closed = false;
  let drawToken = 0;

  const evoSummaryById = new Map(
    allMonsters.map((m) => [m.id, getEvolutionFamilySummary(m.id, allMonsters)])
  );

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Glyphkin Illustrated Lexidex Encyclopedia');

  const getFiltered = (): MonsterDefinition[] => {
    const q = searchQuery.trim().toLowerCase();
    return allMonsters.filter((m) => {
      if (biomeFilter && m.biome !== biomeFilter) return false;
      if (elementFilter && m.element !== elementFilter) return false;
      const dex = opts.save.lexidex?.[m.id];
      const evoInfo = evoSummaryById.get(m.id);
      if (statusFilter === 'caught' && !dex?.caught) return false;
      if (statusFilter === 'pristine' && !dex?.pristine) return false;
      if (statusFilter === 'stage3' && (evoInfo?.maxStageDepth ?? 1) < 3) return false;
      if (statusFilter === 'stage2' && evoInfo?.maxStageDepth !== 2) return false;
      if (statusFilter === 'split' && !evoInfo?.hasSplit) return false;
      if (statusFilter === 'crossgen' && !evoInfo?.isCrossGen) return false;
      if (q) {
        const dexStr = String(m.dexNumber).padStart(3, '0');
        const hay = `${m.name} #${dexStr} ${m.dexNumber} ${m.glyph} ${m.baseWord} ${m.element} ${m.category ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const closeModal = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onClose();
  };

  const drawSpriteFrame = (
    canvas: HTMLCanvasElement,
    def: MonsterDefinition,
    pose: PoseKey,
    pristine: boolean
  ) => {
    const token = ++drawToken;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (pristine) {
      void getPristineIconDataUrl(def).then((dataUrl) => {
        if (closed || token !== drawToken || !dataUrl) return;
        const img = new Image();
        img.onload = () => {
          if (closed || token !== drawToken) return;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, 10, 10, canvas.width - 20, canvas.height - 20);
        };
        img.src = dataUrl;
      });
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (closed || token !== drawToken) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      const coords = POSE_COORDS[pose];
      if (img.width >= 134 && img.height >= 134) {
        ctx.drawImage(img, coords.sx, coords.sy, 64, 64, 10, 10, canvas.width - 20, canvas.height - 20);
      } else {
        ctx.drawImage(img, 10, 10, canvas.width - 20, canvas.height - 20);
      }
    };
    img.onerror = () => {
      if (closed || token !== drawToken) return;
      const fallback = new Image();
      fallback.onload = () => {
        if (closed || token !== drawToken) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(fallback, 16, 16, canvas.width - 32, canvas.height - 32);
      };
      fallback.src = def.iconUrl || `./assets/icons/${encodeURIComponent(def.id)}.webp`;
    };
    img.src = def.spriteUrl || `./assets/monsters/${encodeURIComponent(def.id)}.webp`;
  };

  let caughtTotal = 0;
  let seenTotal = 0;
  let pristineTotal = 0;
  for (const m of allMonsters) {
    const e = opts.save.lexidex?.[m.id];
    if (e?.caught) caughtTotal++;
    if (e?.seen || e?.caught) seenTotal++;
    if (e?.pristine) pristineTotal++;
  }

  backdrop.innerHTML = `
    <div class="gk-panel gk-modal-shell gk-dex-shell">
      <div class="gk-dex-header">
        <div>
          <h2 class="gk-modal-title" style="font-size:19px;">📖 GLYPHKIN ILLUSTRATED LEXIDEX</h2>
          <div style="font-size:11.5px;color:#a8bfd6;display:flex;gap:10px;flex-wrap:wrap;margin-top:2px;">
            <span>Caught: <strong class="gk-mono" style="color:#7ef5b0;">${caughtTotal}/${allMonsters.length}</strong></span>
            <span>·</span>
            <span>Seen: <strong class="gk-mono" style="color:#ffe494;">${seenTotal}</strong></span>
            <span>·</span>
            <span>★ Pristine: <strong class="gk-mono" style="color:#ffd754;">${pristineTotal}</strong></span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button type="button" class="gk-btn gk-btn-sm" data-action="prev-entry">◀ Prev</button>
          <button type="button" class="gk-btn gk-btn-sm" data-action="next-entry">Next ▶</button>
          <button type="button" class="gk-btn gk-btn-sm" data-action="close">[ESC / L] Close</button>
        </div>
      </div>

      <div class="gk-dex-body">
        <div class="gk-dex-sidebar">
          <div class="gk-dex-filters">
            <input
              type="search"
              class="gk-dex-input"
              data-role="dex-search"
              placeholder="Search name, #001, glyph, word..."
              aria-label="Search Lexidex entries"
            />
            <div class="gk-dex-select-row">
              <select class="gk-dex-select" data-role="dex-biome" aria-label="Filter by region">
                <option value="">All ${BIOME_ORDER.length} Regions</option>
                ${BIOME_ORDER.map((b, i) => `<option value="${b}">${i + 1}. ${esc(BIOME_METADATA[b].name)}</option>`).join('')}
              </select>
              <select class="gk-dex-select" data-role="dex-element" aria-label="Filter by element">
                <option value="">All Elements</option>
                ${(['Ember', 'Tide', 'Volt', 'Terra', 'Gloom'] as const)
                  .map((el) => `<option value="${el}">${el}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="gk-dex-pill-row" data-role="dex-status-pills">
              <button type="button" class="gk-dex-pill active" data-status="all">All</button>
              <button type="button" class="gk-dex-pill" data-status="caught">Caught</button>
              <button type="button" class="gk-dex-pill" data-status="stage3">3-Stage</button>
              <button type="button" class="gk-dex-pill" data-status="stage2">2-Stage</button>
              <button type="button" class="gk-dex-pill" data-status="split">Split</button>
              <button type="button" class="gk-dex-pill" data-status="crossgen">Cross-Gen</button>
              <button type="button" class="gk-dex-pill" data-status="pristine">★ Shiny</button>
            </div>
          </div>
          <div class="gk-dex-list" data-role="dex-list" role="listbox" aria-label="Glyphkin list"></div>
        </div>

        <div class="gk-dex-main" data-role="dex-detail"></div>
      </div>
    </div>
  `;

  const searchEl = backdrop.querySelector<HTMLInputElement>('[data-role="dex-search"]')!;
  const biomeEl = backdrop.querySelector<HTMLSelectElement>('[data-role="dex-biome"]')!;
  const elementEl = backdrop.querySelector<HTMLSelectElement>('[data-role="dex-element"]')!;
  const statusPillsEl = backdrop.querySelector<HTMLElement>('[data-role="dex-status-pills"]')!;
  const listEl = backdrop.querySelector<HTMLElement>('[data-role="dex-list"]')!;
  const detailEl = backdrop.querySelector<HTMLElement>('[data-role="dex-detail"]')!;

  const renderList = (scrollSelected = false) => {
    const list = getFiltered();
    listEl.innerHTML =
      list.length > 0
        ? list
            .map((m) => {
              const dex = opts.save.lexidex?.[m.id];
              const caught = Boolean(dex?.caught);
              const seen = Boolean(dex?.seen || caught);
              const icon = `./assets/icons/${encodeURIComponent(m.id)}${seen ? '' : '_sil'}.webp`;
              return `
                <button
                  type="button"
                  role="option"
                  aria-selected="${m.id === selectedId ? 'true' : 'false'}"
                  class="gk-dex-row ${m.id === selectedId ? 'selected' : ''}"
                  data-dex-id="${esc(m.id)}"
                >
                  <img src="${icon}" alt="" loading="lazy" onerror="this.style.display='none';" />
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                      <span class="gk-mono" style="color:#8da6c2;font-size:10.5px;margin-right:4px;">${fmtDex(m.dexNumber)}</span>${esc(m.name)}
                    </div>
                    <div style="font-size:10px;color:#93abc7;">${esc(m.element)} · Stage ${m.stage}${m.evolution ? ' · Evolves' : ''}</div>
                  </div>
                  <span style="font-size:11px;font-weight:900;color:${dex?.pristine ? '#ffd754' : caught ? '#7ef5b0' : seen ? '#ffe082' : '#586d85'};">
                    ${dex?.pristine ? '★' : caught ? '✓' : seen ? '👁' : '·'}
                  </span>
                </button>
              `;
            })
            .join('')
        : '<div style="padding:18px;text-align:center;color:#93abc7;font-size:12px;">No matching Glyphkin.</div>';

    if (scrollSelected) {
      listEl.querySelector<HTMLElement>(`[data-dex-id="${selectedId}"]`)?.scrollIntoView({ block: 'nearest' });
    }
  };

  const renderDetail = () => {
    const def = contentRegistry.getMonster(selectedId) ?? allMonsters[0];
    if (!def) return;
    const meta = deriveDexMetadata(def);
    const dex = opts.save.lexidex?.[def.id];
    const caught = Boolean(dex?.caught);
    const seen = Boolean(dex?.seen || caught);
    const theme = ELEMENT_COLOR[def.element] ?? ELEMENT_COLOR.Ember;
    const biomeName = BIOME_METADATA[def.biome]?.name ?? def.biome;
    const sr = getSubRouteForMonster(def.id);
    const bst = def.baseStats.hp + def.baseStats.atk + def.baseStats.def + def.baseStats.spd;

    const family = buildEvolutionFamilyGraph(def.id, allMonsters);
    const renderEvoNodeBtn = (node: (typeof family.nodes)[number]) => {
      const nDex = opts.save.lexidex?.[node.monster.id];
      const nCaught = Boolean(nDex?.caught);
      const nIcon = `./assets/icons/${encodeURIComponent(node.monster.id)}.webp`;
      return `
        <button
          type="button"
          class="gk-evo-node ${node.monster.id === def.id ? 'current' : ''} ${node.via?.isSplit ? 'split' : ''}"
          data-jump-id="${esc(node.monster.id)}"
          title="Inspect ${esc(node.monster.name)} (${fmtDex(node.monster.dexNumber)})"
        >
          <img src="${nIcon}" alt="${esc(node.monster.name)}" onerror="this.style.display='none';" />
          <div style="font-size:11px;font-weight:800;">${esc(node.monster.name)}</div>
          <div class="gk-mono" style="font-size:9.5px;color:${nCaught ? '#7ef5b0' : '#96adc7'};">
            ${fmtDex(node.monster.dexNumber)}${nCaught ? ' ✓' : ''}
          </div>
        </button>
      `;
    };
    const stageGroups = new Map<number, typeof family.nodes>();
    for (const n of family.nodes) {
      const list = stageGroups.get(n.stageIndex) ?? [];
      list.push(n);
      stageGroups.set(n.stageIndex, list);
    }
    const orderedStageKeys = Array.from(stageGroups.keys()).sort((a, b) => a - b);
    const evoHtml = family.hasEvolution
      ? `<div class="gk-evo-chain">
          ${orderedStageKeys
            .map((stageIdx, colIdx) => {
              const group = stageGroups.get(stageIdx) ?? [];
              const firstNode = group[0];
              if (group.length === 1 && firstNode) {
                const arrowHtml =
                  colIdx > 0 && firstNode.via
                    ? `<div class="gk-evo-arrow">
                         <span>${firstNode.via.isSplit ? '★ SPLIT' : `Lv.${firstNode.via.minLevel}`}</span>
                         <span style="font-size:14px;">→</span>
                         ${firstNode.via.condition ? `<span style="font-size:8.5px;color:#ffe699;max-width:86px;text-align:center;">${esc(firstNode.via.condition)}</span>` : ''}
                       </div>`
                    : '';
                return `${arrowHtml}${renderEvoNodeBtn(firstNode)}`;
              }
              // Branching column (2+ distinct evolutions at the same stage!)
              return `
                <div style="display:flex;flex-direction:column;gap:8px;align-items:stretch;">
                  ${group
                    .map(
                      (branchNode) => `
                        <div style="display:flex;align-items:center;gap:6px;">
                          <div class="gk-evo-arrow">
                            <span>${branchNode.via?.isSplit ? '★ SPLIT' : `Lv.${branchNode.via?.minLevel ?? '?'}`}</span>
                            <span style="font-size:13px;">→</span>
                            ${branchNode.via?.condition ? `<span style="font-size:8.5px;color:#ffe699;max-width:86px;text-align:center;">${esc(branchNode.via.condition)}</span>` : ''}
                          </div>
                          ${renderEvoNodeBtn(branchNode)}
                        </div>
                      `
                    )
                    .join('')}
                </div>
              `;
            })
            .join('')}
        </div>`
      : `<div style="font-size:11.5px;color:#93abc7;padding:4px 0;">
           Single-stage ${def.isMythical ? 'Mythical' : def.isBoss ? 'Warden Boss' : 'Standalone'} Glyphkin (does not evolve).
         </div>`;

    const stats: Array<[string, number, string]> = [
      ['HP', def.baseStats.hp, '#46e88a'],
      ['ATK', def.baseStats.atk, '#ff8652'],
      ['DEF', def.baseStats.def, '#5ec2ff'],
      ['SPD', def.baseStats.spd, '#ffe052'],
    ];

    const moves = contentRegistry.getMovesForMonster(def.id);
    const activeInspMove = inspectedDexMoveId ? contentRegistry.getMove(inspectedDexMoveId) : undefined;
    const ab = def.ability;
    const sig = def.signatureSkill;

    detailEl.innerHTML = `
      <div class="gk-dex-hero">
        <div class="gk-dex-stage ${pristinePreview ? 'pristine' : ''}">
          <div style="width:100%;display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:900;">
            <span class="gk-mono" style="color:#ffe494;">${fmtDex(def.dexNumber)}</span>
            <span style="color:${dex?.pristine ? '#ffd754' : caught ? '#7ef5b0' : seen ? '#ffe082' : '#90a6bf'};">
              ${dex?.pristine ? '★ PRISTINE' : caught ? `✓ CAUGHT ×${dex?.caughtCount ?? 1}` : seen ? '👁 SEEN' : 'WILD ENTRY'}
            </span>
          </div>
          <canvas class="gk-dex-sprite-canvas" width="148" height="148" data-role="dex-canvas"></canvas>
          <div class="gk-dex-pose-bar">
            ${(['idle', 'attack', 'hit', 'happy'] as const)
              .map(
                (p) =>
                  `<button type="button" class="gk-dex-pose-btn ${activePose === p && !pristinePreview ? 'active' : ''}" data-pose="${p}">${POSE_COORDS[p].label}</button>`
              )
              .join('')}
          </div>
          <div style="display:flex;gap:6px;width:100%;">
            <button type="button" class="gk-btn gk-btn-sm gk-btn-amber" data-action="cry" style="flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;">
              <span>🔊 Cry [C]</span>
              <span class="gk-cry-bars" data-role="cry-bars"><span></span><span></span><span></span></span>
            </button>
            <button type="button" class="gk-btn gk-btn-sm ${pristinePreview ? 'gk-btn-primary' : ''}" data-action="shiny" title="Toggle ★ Shiny Pristine palette">
              ${pristinePreview ? '★ ON' : '★ Shiny'}
            </button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;min-width:0;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:24px;font-weight:900;color:#fff7e3;letter-spacing:0.02em;">${esc(def.name)}</span>
              <span style="padding:2px 9px;border-radius:5px;font-size:11px;font-weight:900;text-transform:uppercase;background:${theme.bg};border:1.5px solid ${theme.border};color:${theme.text};">${esc(def.element)}</span>
              <span class="gk-keycap" style="min-width:24px;height:22px;font-size:11px;" title="Keycap Glyph">${esc(def.glyph)}</span>
              <span class="gk-mono" style="font-size:11.5px;color:#ffe699;">"${esc(def.baseWord)}"</span>
            </div>
            <div style="font-size:13px;font-weight:700;color:#f0c259;margin-top:2px;">
              ${esc(meta.category)} · Stage ${def.stage}
            </div>
          </div>

          <div class="gk-dex-bio-grid">
            <div class="gk-dex-bio-cell">
              <div class="gk-dex-bio-label">Height</div>
              <div class="gk-dex-bio-val">${meta.heightM.toFixed(1)} m</div>
              <div style="font-size:9.5px;color:#8fa6c2;">${formatHeightImperial(meta.heightM)}</div>
            </div>
            <div class="gk-dex-bio-cell">
              <div class="gk-dex-bio-label">Weight</div>
              <div class="gk-dex-bio-val">${meta.weightKg.toFixed(1)} kg</div>
              <div style="font-size:9.5px;color:#8fa6c2;">${formatWeightImperial(meta.weightKg)}</div>
            </div>
            <div class="gk-dex-bio-cell">
              <div class="gk-dex-bio-label">Region</div>
              <div class="gk-dex-bio-val" style="font-size:11px;">${esc(biomeName)}</div>
              <div style="font-size:9.5px;color:#8fa6c2;">${sr ? `Route ${sr.id} · ${esc(sr.name)}` : 'Special Habitat'}</div>
            </div>
            <div class="gk-dex-bio-cell">
              <div class="gk-dex-bio-label">Base Total</div>
              <div class="gk-dex-bio-val" style="color:#7ef5b0;">${bst} BST</div>
              <div style="font-size:9.5px;color:#8fa6c2;">Keys: ${esc(def.keyboardFocus.slice(0, 5).map((k) => k.toUpperCase()).join(' '))}</div>
            </div>
          </div>

          <div class="gk-dex-lore-card">
            <div style="font-size:9.5px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:#f0c259;margin-bottom:3px;">
              LEXIDEX FIELD ENTRY
            </div>
            ${esc(meta.dexEntry)}
          </div>
        </div>
      </div>

      <div class="gk-dex-lower-grid">
        <div class="gk-dex-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:11px;font-weight:900;letter-spacing:0.07em;text-transform:uppercase;color:#f0c259;">BASE STATS</span>
            <span class="gk-mono" style="font-size:11px;color:#7ef5b0;font-weight:800;">TOTAL ${bst}</span>
          </div>
          ${stats
            .map(
              ([lbl, val, col]) => `
              <div class="gk-stat-row" style="font-size:12px;">
                <span class="gk-mono" style="color:#a3b9d1;font-weight:800;">${lbl}</span>
                <div class="gk-stat-bar-bg" style="height:9px;">
                  <div class="gk-stat-bar-fill" style="width:${Math.min(100, Math.round((val / 120) * 100))}%;background:${col};"></div>
                </div>
                <span class="gk-mono" style="text-align:right;font-weight:900;color:#fff6e0;">${val}</span>
              </div>
            `
            )
            .join('')}
          <div style="margin-top:4px;">
            <div style="font-size:10px;font-weight:800;color:#93abc7;margin-bottom:4px;text-transform:uppercase;">Moves (click any move for ? details)</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${moves
                .map((mv) => {
                  const isSig = Boolean(sig && sig.moveId === mv.id);
                  const isSel = inspectedDexMoveId === mv.id;
                  return `<button type="button" class="gk-move-chip" data-dex-move="${esc(mv.id)}" style="cursor:pointer;border-color:${isSel ? '#3cf08c' : isSig ? '#ffd866' : '#465a73'};background:${isSel ? '#183d2e' : '#233042'};" title="Click to inspect ${esc(getMoveDisplayName(mv))}">${isSig ? '★ ' : ''}${esc(getMoveDisplayName(mv))} <span style="opacity:0.7;">(${mv.power || 'Buff'})</span></button>`;
                })
                .join('')}
            </div>
            ${
              activeInspMove
                ? `<div style="margin-top:6px;background:#101a28;border:1.5px solid #ffd866;border-radius:6px;padding:7px 9px;font-size:11px;display:flex;flex-direction:column;gap:3px;">
                     <div style="display:flex;justify-content:space-between;gap:6px;">
                       <strong style="color:#fff4c9;">${esc(getMoveDisplayName(activeInspMove))} <span class="gk-mono" style="color:#7effb5;">"${esc(activeInspMove.word)}"</span></strong>
                       <span class="gk-mono" style="color:#ffe27a;">${activeInspMove.slot} · Pwr ${activeInspMove.power || 'Buff'}</span>
                     </div>
                     <div style="color:#dce9f7;">${esc(activeInspMove.description)}</div>
                     <div style="color:#8ae0ff;font-size:10px;">✨ VFX: ${esc(activeInspMove.vfxLabel || `${activeInspMove.element} Impact`)}${explainMoveFlags(activeInspMove).length ? ` · ${esc(explainMoveFlags(activeInspMove).join(' · '))}` : ''}</div>
                   </div>`
                : ''
            }
          </div>
        </div>

        <div class="gk-dex-card">
          ${
            ab
              ? `<div style="background:#132736;border:1.5px solid #59c9ff;border-radius:6px;padding:7px 9px;display:flex;flex-direction:column;gap:2px;">
                   <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                     <strong style="font-size:11px;color:#8ae8ff;">⚡ ABILITY · ${esc(ab.name)}</strong>
                     <span style="font-size:9.5px;color:#bdeeff;font-weight:800;">${esc(formatAbilityTriggerLabel(ab.trigger))}</span>
                   </div>
                   <div style="font-size:11px;color:#e4f5ff;">${esc(ab.summary)}</div>
                 </div>`
              : ''
          }
          ${
            sig
              ? `<div style="background:#30210d;border:1.5px solid #ffd866;border-radius:6px;padding:7px 9px;display:flex;flex-direction:column;gap:2px;">
                   <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                     <strong style="font-size:11px;color:#ffe680;">★ SIGNATURE · ${esc(sig.name)}</strong>
                     <span style="font-size:9.5px;color:#fff0b3;font-weight:800;">+${sig.bonusPower} PWR</span>
                   </div>
                   <div style="font-size:11px;color:#fff6dc;">${esc(sig.description)}</div>
                 </div>`
              : ''
          }
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:11px;font-weight:900;letter-spacing:0.07em;text-transform:uppercase;color:#f0c259;">EVOLUTION CHAIN</span>
            <span style="font-size:10px;color:#95adc7;">Click any stage to inspect</span>
          </div>
          ${evoHtml}
          <div style="margin-top:auto;padding-top:6px;border-top:1px solid #2b3c50;display:flex;gap:5px;flex-wrap:wrap;">
            ${(def.archetypeTags ?? []).map((t) => `<span class="gk-tag-chip">${esc(t)}</span>`).join('')}
          </div>
        </div>
      </div>
    `;

    const canvas = detailEl.querySelector<HTMLCanvasElement>('[data-role="dex-canvas"]');
    if (canvas) {
      drawSpriteFrame(canvas, def, activePose, pristinePreview);
    }
  };

  const playSelectedCry = () => {
    const def = contentRegistry.getMonster(selectedId);
    if (!def) return;
    soundManager.playCry(def.id, def.cryUrl);
    const bars = detailEl.querySelector<HTMLElement>('[data-role="cry-bars"]');
    if (bars) {
      bars.classList.add('playing');
      window.setTimeout(() => bars.classList.remove('playing'), 900);
    }
  };

  const stepSelection = (delta: number) => {
    const list = getFiltered();
    if (list.length === 0) return;
    const idx = list.findIndex((m) => m.id === selectedId);
    const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
    selectedId = list[nextIdx].id;
    soundManager.playSfx('ui_click', { gain: 0.55 });
    renderList(true);
    renderDetail();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (document.activeElement as HTMLElement | null)?.tagName;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
      return;
    }
    if (tag === 'INPUT' || tag === 'SELECT') return;
    const lower = e.key.toLowerCase();
    if (lower === 'l') {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
      return;
    }
    if (e.key === 'ArrowDown' || lower === 's' || e.key === 'ArrowRight' || lower === 'd') {
      e.preventDefault();
      e.stopPropagation();
      stepSelection(1);
    } else if (e.key === 'ArrowUp' || lower === 'w' || e.key === 'ArrowLeft' || lower === 'a') {
      e.preventDefault();
      e.stopPropagation();
      stepSelection(-1);
    } else if (lower === 'c') {
      e.preventDefault();
      e.stopPropagation();
      playSelectedCry();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) closeModal();
  });
  backdrop.querySelector('[data-action="close"]')?.addEventListener('click', closeModal);
  backdrop.querySelector('[data-action="prev-entry"]')?.addEventListener('click', () => stepSelection(-1));
  backdrop.querySelector('[data-action="next-entry"]')?.addEventListener('click', () => stepSelection(1));

  searchEl.addEventListener('input', () => {
    searchQuery = searchEl.value;
    renderList(false);
  });
  biomeEl.addEventListener('change', () => {
    biomeFilter = (biomeEl.value || '') as BiomeId | '';
    soundManager.playSfx('ui_click');
    renderList(false);
  });
  elementEl.addEventListener('change', () => {
    elementFilter = (elementEl.value || '') as ElementType | '';
    soundManager.playSfx('ui_click');
    renderList(false);
  });
  statusPillsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-status]');
    if (!btn?.dataset.status) return;
    statusFilter = btn.dataset.status as typeof statusFilter;
    statusPillsEl.querySelectorAll<HTMLButtonElement>('[data-status]').forEach((b) => {
      b.classList.toggle('active', b.dataset.status === statusFilter);
    });
    soundManager.playSfx('ui_click');
    renderList(false);
  });
  listEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-dex-id]');
    if (!btn?.dataset.dexId) return;
    selectedId = btn.dataset.dexId;
    inspectedDexMoveId = null;
    soundManager.playSfx('ui_click');
    renderList(false);
    renderDetail();
  });
  detailEl.addEventListener('click', (e) => {
    const el = e.target as HTMLElement | null;
    const dexMoveBtn = el?.closest<HTMLButtonElement>('[data-dex-move]');
    if (dexMoveBtn?.dataset.dexMove) {
      const mid = dexMoveBtn.dataset.dexMove;
      inspectedDexMoveId = inspectedDexMoveId === mid ? null : mid;
      soundManager.playSfx('ui_click', { gain: 0.5 });
      renderDetail();
      return;
    }
    const jump = el?.closest<HTMLButtonElement>('[data-jump-id]');
    if (jump?.dataset.jumpId) {
      selectedId = jump.dataset.jumpId;
      inspectedDexMoveId = null;
      soundManager.playSfx('ui_click');
      renderList(true);
      renderDetail();
      return;
    }
    const poseBtn = el?.closest<HTMLButtonElement>('[data-pose]');
    if (poseBtn?.dataset.pose) {
      activePose = poseBtn.dataset.pose as PoseKey;
      pristinePreview = false;
      soundManager.playSfx('ui_click', { gain: 0.55 });
      renderDetail();
      return;
    }
    const act = el?.closest<HTMLButtonElement>('[data-action]')?.dataset.action;
    if (act === 'cry') {
      playSelectedCry();
    } else if (act === 'shiny') {
      pristinePreview = !pristinePreview;
      soundManager.playSfx('ui_click');
      renderDetail();
    }
  });

  renderList(true);
  renderDetail();
  root.appendChild(backdrop);

  return { close: cleanup };
}
