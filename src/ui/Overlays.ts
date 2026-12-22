import type {
  BattleResult,
  ElementType,
  MonsterDefinition,
  MoveElement,
  PartyMonster,
  PlayerSaveData,
} from '../types';
import { contentRegistry } from '../data/registry';
import { saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { getBossGateProgress } from '../world/meadowMap';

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
  'Drop a wild Glyphkin to 30% HP or lower, then type CATCH to launch the 3-word Soul-Binding ritual.',
  'Complete all 3 Soul-Binding words with zero typos to earn a Pristine Bond: +5% Speed and a shimmering shiny palette!',
  'When the red Parry bar flashes, type the parry word quickly to cancel enemy damage and gain +20% Flow.',
  'Cross the wooden bridge east of the creek to encounter Lv. 4–6 Glyphkin practicing J, K, L, and semicolon keys.',
  'Catch at least 3 wild Glyphkin (4 total in your Lexidex) or win 5 battles to unlock Scribe Master Typorex at the northeast gate!',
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
      padding: 18px;
      pointer-events: auto;
      z-index: 60;
      animation: gkFadeIn 120ms ease-out;
    }
    @keyframes gkFadeIn {
      from { opacity: 0; transform: scale(0.985); }
      to { opacity: 1; transform: scale(1); }
    }
    .gk-modal-shell {
      width: min(980px, 95vw);
      max-height: min(650px, 92vh);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: 14px 16px 16px;
    }
    .gk-modal-compact {
      width: min(560px, 92vw);
      max-height: min(620px, 92vh);
      display: flex;
      flex-direction: column;
      padding: 18px 20px;
      overflow-y: auto;
    }
    .gk-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 10px;
      border-bottom: 2px solid rgba(184, 138, 74, 0.45);
      margin-bottom: 12px;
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
      grid-template-columns: 1fr 295px;
      gap: 12px;
      height: 455px;
    }
    @media (max-width: 780px) {
      .gk-lex-layout {
        grid-template-columns: 1fr;
        height: auto;
      }
    }
    .gk-lex-grid-scroll {
      overflow-y: auto;
      padding-right: 6px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
      gap: 8px;
      align-content: start;
    }
    .gk-lex-cell {
      background: #19222f;
      border: 2px solid #38495e;
      border-radius: 6px;
      padding: 6px 4px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      cursor: pointer;
      position: relative;
      text-align: center;
      color: var(--gk-ivory);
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
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      overflow-y: auto;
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

  let activeTab: PauseTabId = opts.initialTab ?? 'party';
  let lexFilter: 'all' | 'mvp' | 'caught' = 'all';
  let selectedDexId: string = opts.save.party[0]?.monsterId ?? 'gk_001';
  let saveStatusMessage = '';
  let saveStatusIsError = false;
  let exportPreviewText = '';
  let closed = false;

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
          return `<span class="gk-move-chip">${escapeHtml(mv?.word ?? mid)}</span>`;
        })
        .join(' ');

      const actions: string[] = [];
      if (location === 'party') {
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
        const disabled = save.party.length >= 3;
        actions.push(
          `<button class="gk-btn gk-btn-sm gk-btn-primary" data-action="to-party" data-uid="${escapeHtml(
            m.uid
          )}" ${disabled ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''}>Add to Party</button>`
        );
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
              <span>HP</span>
              <span class="gk-mono">${m.currentHp} / ${m.maxHp}</span>
            </div>
            <div class="gk-hp-track">
              <div class="gk-hp-fill" style="width:${Math.round(ratio * 100)}%;background:${hpColor(
                ratio
              )};"></div>
            </div>
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">${moveChips}</div>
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

    const boxHtml =
      save.box.length > 0
        ? `<div class="gk-party-grid">${save.box
            .map((m, i) => renderCard(m, i, 'box'))
            .join('')}</div>`
        : `<div style="background:#161f2b;border:1px dashed #3d4f66;border-radius:6px;padding:16px;text-align:center;color:var(--gk-muted);font-size:13px;">
             Your Reserve Box is currently empty. Extra caught Glyphkin beyond 3 active slots are safely stored here.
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
        <div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 8px;">
          <h3 class="gk-section-heading" style="margin:0;">Reserve Box (${save.box.length})</h3>
          ${
            save.party.length >= 3 && save.box.length > 0
              ? '<span style="font-size:11px;color:var(--gk-amber);">Move a party member to Box first to add from Reserve</span>'
              : ''
          }
        </div>
        ${boxHtml}
      </div>
    `;
  };

  const renderLexidexTab = (): string => {
    const save = opts.save;
    const allMonsters = contentRegistry.listMonsters();
    const caughtCount = saveStore.getCaughtCount(save);
    const seenCount = Object.values(save.lexidex).filter((e) => e.seen).length;
    const pristineCount = Object.values(save.lexidex).filter((e) => e.pristine).length;

    const filtered = allMonsters.filter((m) => {
      if (lexFilter === 'mvp') return m.mvp || m.dexNumber > 120;
      if (lexFilter === 'caught') return Boolean(save.lexidex[m.id]?.caught);
      return true;
    });

    if (!allMonsters.some((m) => m.id === selectedDexId) && allMonsters[0]) {
      selectedDexId = allMonsters[0].id;
    }
    const selectedDef = contentRegistry.getMonster(selectedDexId) ?? allMonsters[0];
    const selectedEntry = selectedDef ? save.lexidex[selectedDef.id] : undefined;
    const isSelectedCaught = Boolean(selectedEntry?.caught);

    const cellsHtml = filtered
      .map((m) => {
        const entry = save.lexidex[m.id];
        const caught = Boolean(entry?.caught);
        const seen = Boolean(entry?.seen);
        const pristine = Boolean(entry?.pristine);
        const selected = m.id === selectedDexId;

        const iconHtml = caught
          ? buildMonsterIconHtml(m, m.id, { size: 48 })
          : m.mvp || Boolean(m.iconUrl)
          ? buildMonsterIconHtml(m, m.id, { silhouette: true, size: 48 })
          : buildMonsterIconHtml(m, m.id, { mystery: true, size: 48 });

        const label = caught || seen ? escapeHtml(m.name) : '???';

        return `
          <button
            class="gk-lex-cell ${caught ? 'caught' : ''} ${selected ? 'selected' : ''}"
            data-action="select-dex"
            data-id="${escapeHtml(m.id)}"
          >
            <div style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:0 3px;font-size:10px;color:var(--gk-muted);" class="gk-mono">
              <span>${formatDexNum(m.dexNumber)}</span>
              ${pristine ? '<span class="gk-pristine-star" title="Pristine Bond">★</span>' : ''}
            </div>
            <div style="width:48px;height:48px;display:flex;align-items:center;justify-content:center;">
              ${iconHtml}
            </div>
            <div style="font-size:11px;font-weight:700;max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${
              caught ? 'var(--gk-ivory)' : 'var(--gk-muted)'
            };">
              ${label}
            </div>
          </button>
        `;
      })
      .join('');

    let detailHtml = '';
    if (selectedDef) {
      if (isSelectedCaught) {
        const stats: Array<[string, number]> = [
          ['HP', selectedDef.baseStats.hp],
          ['ATK', selectedDef.baseStats.atk],
          ['DEF', selectedDef.baseStats.def],
          ['SPD', selectedDef.baseStats.spd],
        ];
        const movesHtml = contentRegistry
          .getMovesForMonster(selectedDef.id)
          .map((mv) => `<span class="gk-move-chip">${escapeHtml(mv.word)}</span>`)
          .join(' ');

        detailHtml = `
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="gk-icon-box" style="width:68px;height:68px;border-color:var(--gk-brass-light);">
              ${buildMonsterIconHtml(selectedDef, selectedDef.id, { size: 60 })}
            </div>
            <div style="flex:1;min-width:0;">
              <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);">${formatDexNum(
                selectedDef.dexNumber
              )} · ${escapeHtml(biomeLabel(selectedDef.biome))}</div>
              <div style="font-size:18px;font-weight:800;display:flex;align-items:center;gap:6px;">
                <span>${escapeHtml(selectedDef.name)}</span>
                ${
                  selectedEntry?.pristine
                    ? '<span class="gk-pristine-star" title="Pristine Bond">★</span>'
                    : ''
                }
              </div>
              <div style="display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap;">
                ${renderElementBadge(selectedDef.element)}
                <span class="gk-keycap" style="min-width:22px;height:22px;font-size:11px;">${escapeHtml(
                  selectedDef.glyph
                )}</span>
                <span class="gk-mono" style="font-size:11px;color:var(--gk-muted);">"${escapeHtml(
                  selectedDef.baseWord
                )}"</span>
              </div>
            </div>
          </div>
          <p style="margin:2px 0;font-size:12.5px;line-height:1.45;color:#d6e0ec;">
            ${escapeHtml(selectedDef.description)}
          </p>
          <div style="display:flex;flex-direction:column;gap:5px;">
            ${stats
              .map(
                ([lbl, val]) => `
                <div class="gk-stat-row">
                  <span class="gk-mono" style="color:var(--gk-muted);font-weight:700;">${lbl}</span>
                  <div class="gk-stat-bar-bg">
                    <div class="gk-stat-bar-fill" style="width:${Math.min(100, Math.round((val / 120) * 100))}%;"></div>
                  </div>
                  <span class="gk-mono" style="text-align:right;font-weight:700;">${val}</span>
                </div>
              `
              )
              .join('')}
          </div>
          <div>
            <div style="font-size:11px;color:var(--gk-muted);margin-bottom:4px;font-weight:700;">SIGNATURE MOVES</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">${movesHtml}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:6px;border-top:1px solid #304054;">
            <span style="font-size:11px;color:var(--gk-muted);">Caught: ${
              selectedEntry?.caughtCount ?? 1
            }×</span>
            <button class="gk-btn gk-btn-sm gk-btn-amber" data-action="play-cry" data-id="${escapeHtml(
              selectedDef.id
            )}">Play Cry</button>
          </div>
        `;
      } else {
        const focusKeys = (selectedDef.keyboardFocus ?? [])
          .slice(0, 8)
          .map((k) => `<span class="gk-keycap" style="min-width:20px;height:20px;font-size:10px;">${escapeHtml(k.toUpperCase())}</span>`)
          .join(' ');
        detailHtml = `
          <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding-top:18px;">
            <div class="gk-icon-box" style="width:76px;height:76px;">
              ${
                selectedDef.mvp
                  ? buildMonsterIconHtml(selectedDef, selectedDef.id, { silhouette: true, size: 62 })
                  : buildMonsterIconHtml(selectedDef, selectedDef.id, { mystery: true, size: 62 })
              }
            </div>
            <div>
              <div class="gk-mono" style="font-size:12px;color:var(--gk-muted);">${formatDexNum(
                selectedDef.dexNumber
              )}</div>
              <div style="font-size:17px;font-weight:800;margin-top:2px;">${
                selectedEntry?.seen ? escapeHtml(selectedDef.name) : 'Undiscovered Glyphkin'
              }</div>
            </div>
            <div style="font-size:12px;color:var(--gk-muted);line-height:1.45;">
              Habitat: <strong style="color:var(--gk-ivory);">${escapeHtml(
                biomeLabel(selectedDef.biome)
              )}</strong><br/>
              ${
                selectedDef.mvp
                  ? 'Roams visibly in this vertical slice—capture it with CATCH to unlock its Lexidex entry &amp; cry!'
                  : 'Part of the 120-monster full realm roster.'
              }
            </div>
            ${
              focusKeys
                ? `<div style="margin-top:4px;"><div style="font-size:10px;color:var(--gk-muted);margin-bottom:5px;text-transform:uppercase;">Keyboard Focus</div><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;">${focusKeys}</div></div>`
                : ''
            }
          </div>
        `;
      }
    }

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div style="display:flex;gap:12px;font-size:13px;align-items:center;">
            <span>Caught: <strong class="gk-mono" style="color:var(--gk-emerald);">${caughtCount}/${allMonsters.length}</strong></span>
            <span>Seen: <strong class="gk-mono">${seenCount}</strong></span>
            <span><span class="gk-pristine-star">★</span> Pristine: <strong class="gk-mono" style="color:#ffd754;">${pristineCount}</strong></span>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="gk-tab-btn ${lexFilter === 'all' ? 'active' : ''}" data-action="lex-filter" data-filter="all">All (${allMonsters.length})</button>
            <button class="gk-tab-btn ${lexFilter === 'mvp' ? 'active' : ''}" data-action="lex-filter" data-filter="mvp">Meadows MVP</button>
            <button class="gk-tab-btn ${lexFilter === 'caught' ? 'active' : ''}" data-action="lex-filter" data-filter="caught">Caught (${caughtCount})</button>
          </div>
        </div>
        <div class="gk-lex-layout">
          <div class="gk-lex-grid-scroll">${cellsHtml || '<div style="color:var(--gk-muted);padding:16px;">No matching Glyphkin yet.</div>'}</div>
          <div class="gk-lex-detail">${detailHtml}</div>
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
    return `
      <div>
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
            <div style="font-weight:700;">Adaptive Tempo</div>
            <div style="font-size:12px;color:var(--gk-muted);">Automatically scales enemy speed to match your rolling WPM.</div>
          </div>
          <input type="checkbox" data-setting="adaptiveTempo" ${s.adaptiveTempo ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gk-emerald);" />
        </label>

        <h3 class="gk-section-heading" style="margin-top:14px;">Audio</h3>
        <div class="gk-setting-row">
          <div>
            <div style="font-weight:700;">Sound Effects, Music &amp; Cries</div>
            <div style="font-size:12px;color:var(--gk-muted);">Master Volume: <span id="gk-vol-label" class="gk-mono">${volPct}%</span></div>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <input type="range" min="0" max="100" value="${volPct}" data-setting="masterVolume" style="width:130px;accent-color:var(--gk-brass-light);" />
            <button class="gk-btn gk-btn-sm ${s.muted ? 'gk-btn-danger' : ''}" data-action="toggle-mute">
              ${s.muted ? 'Unmute' : 'Mute'}
            </button>
          </div>
        </div>

        <h3 class="gk-section-heading" style="margin-top:14px;">Save Data (IndexedDB + Portable JSON)</h3>
        <div style="background:#19222f;border:1px solid #3b4c63;border-radius:6px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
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

        <div style="display:flex;justify-content:flex-end;margin-top:14px;padding-top:10px;border-top:1px solid #304054;">
          <button class="gk-btn gk-btn-danger" data-action="return-title">Return to Title</button>
        </div>
      </div>
    `;
  };

  const render = () => {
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
          <button class="gk-btn gk-btn-sm" data-action="close-modal">Close (ESC)</button>
        </div>
        <div class="gk-modal-body">${bodyHtml}</div>
      </div>
    `;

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

    // Wire Party & Box actions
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

    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="play-cry"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (!id) return;
        const def = contentRegistry.getMonster(id);
        soundManager.playCry(id, def?.cryUrl);
      });
    });

    // Wire Lexidex selection & filter
    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="select-dex"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!btn.dataset.id) return;
        selectedDexId = btn.dataset.id;
        soundManager.playSfx('ui_click');
        render();
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="lex-filter"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        lexFilter = (btn.dataset.filter as 'all' | 'mvp' | 'caught') ?? 'all';
        soundManager.playSfx('ui_click');
        render();
      });
    });

    // Wire Settings controls
    backdrop.querySelectorAll<HTMLInputElement>('input[data-setting]').forEach((input) => {
      const key = input.dataset.setting;
      if (!key) return;
      if (input.type === 'checkbox') {
        input.addEventListener('change', () => {
          if (key === 'cozyMode') opts.save.settings.cozyMode = input.checked;
          if (key === 'veteranMode') opts.save.settings.veteranMode = input.checked;
          if (key === 'adaptiveTempo') opts.save.settings.adaptiveTempo = input.checked;
          soundManager.playSfx('ui_click');
          persistAndNotify(opts.save);
          gameRuntime.notifyPacingChanged(opts.save.settings);
        });
      } else if (input.type === 'range' && key === 'masterVolume') {
        input.addEventListener('input', () => {
          const vol = Number(input.value) / 100;
          opts.save.settings.masterVolume = vol;
          soundManager.setVolume(vol);
          const lbl = backdrop.querySelector('#gk-vol-label');
          if (lbl) lbl.textContent = `${Math.round(vol * 100)}%`;
        });
        input.addEventListener('change', () => {
          persistAndNotify(opts.save);
        });
      }
    });

    backdrop.querySelector('[data-action="toggle-mute"]')?.addEventListener('click', () => {
      opts.save.settings.muted = !opts.save.settings.muted;
      soundManager.setMuted(opts.save.settings.muted);
      persistAndNotify(opts.save);
      render();
    });

    backdrop.querySelector('[data-action="export-save"]')?.addEventListener('click', async () => {
      soundManager.playSfx('ui_click');
      try {
        const json = await saveStore.exportSaveJson();
        exportPreviewText = json;
        // Trigger .json download
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'glyphkin-save.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        // Best-effort clipboard copy
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(json).catch(() => undefined);
        }
        saveStatusIsError = false;
        saveStatusMessage = 'Save JSON exported & downloaded (glyphkin-save.json)!';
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
        soundManager.setMuted(imported.settings.muted);
        soundManager.setVolume(imported.settings.masterVolume);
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
  };

  render();
  root.appendChild(backdrop);

  return { close: cleanup };
}

/**
 * Post-Battle Summary Card (Victory, Capture, Pristine Bond, Home-Row Seal, or Rested at Dojo)
 */
export function openPostBattleSummary(opts: OpenPostBattleSummaryOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = getOverlayRoot();
  const { result, homeRowSealJustEarned } = opts;

  let closed = false;
  let keyboardReady = false;
  const readyTimer = window.setTimeout(() => {
    keyboardReady = true;
  }, 220);

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Battle Summary');

  const cleanup = () => {
    if (closed) return;
    closed = true;
    window.clearTimeout(readyTimer);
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
  let badgeBg = '#1f6638';
  let badgeBorder = '#7ee39b';
  let subtitle = `Defeated ${result.enemyName} (Lv. ${result.enemyLevel})!`;

  if (homeRowSealJustEarned || (result.isBoss && (result.outcome === 'won' || result.outcome === 'caught'))) {
    badgeLabel = 'HOME-ROW SEAL EARNED!';
    badgeBg = '#8f5a0d';
    badgeBorder = '#ffd754';
    subtitle = `You bested Scribe Master ${result.enemyName} and proved Home-Row mastery!`;
  } else if (result.outcome === 'caught' && result.pristineBond) {
    badgeLabel = 'PRISTINE BOND!';
    badgeBg = '#165a7a';
    badgeBorder = '#7ce8ff';
    subtitle = `Flawless 0-typo Soul-Binding! ${result.enemyName} joined with +5% Speed & shimmering palette!`;
  } else if (result.outcome === 'caught') {
    badgeLabel = 'CAPTURED!';
    badgeBg = '#1f6638';
    badgeBorder = '#7ee39b';
    subtitle = `${result.enemyName} (Lv. ${result.enemyLevel}) was bound to your Lexidex!`;
  } else if (result.outcome === 'lost') {
    badgeLabel = 'RESTED AT DOJO';
    badgeBg = '#6c4418';
    badgeBorder = '#f7b538';
    subtitle = `The Scribe Mentor brought your party back to the Dojo and restored everyone to full HP!`;
  } else if (result.outcome === 'fled') {
    badgeLabel = 'RETREATED SAFELY';
    badgeBg = '#33465e';
    badgeBorder = '#9eb0c4';
    subtitle = `Stepped away from ${result.enemyName} to regroup in Home-Row Meadows.`;
  }

  const enemyDef = contentRegistry.getMonster(result.enemyId);
  const evolvedFromDef = result.evolvedFrom ? contentRegistry.getMonster(result.evolvedFrom) : null;
  const evolvedToDef = result.evolvedTo ? contentRegistry.getMonster(result.evolvedTo) : null;

  const notices: string[] = [];
  if (result.outcome === 'caught' && result.pristineBond) {
    notices.push(
      `<div style="background:#14394d;border:1px solid #63d7ff;border-radius:5px;padding:7px 10px;font-size:12.5px;color:#d6f7ff;">
         <strong style="color:#ffd754;">★ PRISTINE BOND BONUS:</strong> Zero typos during Soul-Binding unlocked permanent +5% Speed &amp; Pristine palette!
       </div>`
    );
  }
  if (result.leveledUp) {
    notices.push(
      `<div style="background:#1a3d27;border:1px solid #4ee384;border-radius:5px;padding:7px 10px;font-size:12.5px;color:#d8ffe5;">
         <strong>LEVEL UP!</strong> Lead Glyphkin reached <strong>Lv. ${result.newLevel ?? '?'}</strong>!
       </div>`
    );
  }
  if (result.evolvedFrom && result.evolvedTo) {
    notices.push(
      `<div style="background:#473110;border:1px solid #ffd454;border-radius:5px;padding:7px 10px;font-size:12.5px;color:#fff2c7;">
         <strong>EVOLUTION!</strong> ${escapeHtml(evolvedFromDef?.name ?? result.evolvedFrom)} evolved into <strong>${escapeHtml(
        evolvedToDef?.name ?? result.evolvedTo
      )}</strong>!
       </div>`
    );
  }

  backdrop.innerHTML = `
    <div class="gk-panel gk-modal-compact" style="gap:12px;">
      <div style="text-align:center;">
        <div style="display:inline-block;padding:5px 14px;border-radius:5px;background:${badgeBg};border:2px solid ${badgeBorder};font-size:14px;font-weight:800;letter-spacing:0.08em;color:#fff;box-shadow:0 2px 0 #12171f;">
          ${escapeHtml(badgeLabel)}
        </div>
        ${
          result.outcome === 'caught' && result.pristineBond
            ? '<div style="margin-top:5px;font-size:11px;font-weight:800;letter-spacing:0.1em;color:var(--gk-emerald);">CAPTURED!</div>'
            : ''
        }
      </div>

      <div style="display:flex;align-items:center;gap:12px;background:#18222f;border:1px solid #3c4f67;border-radius:7px;padding:10px 12px;">
        <div class="gk-icon-box" style="width:58px;height:58px;">
          ${buildMonsterIconHtml(enemyDef, result.enemyId, { size: 52 })}
        </div>
        <div style="flex:1;">
          <div style="font-size:14px;font-weight:700;color:var(--gk-ivory);">${escapeHtml(subtitle)}</div>
          <div style="margin-top:4px;font-size:12px;color:var(--gk-brass-light);font-weight:700;" class="gk-mono">
            XP Gained: +${result.xpGained} XP
          </div>
        </div>
      </div>

      ${notices.join('')}

      <div style="display:grid;grid-template-columns:repeat(2, 1fr);gap:8px;">
        <div class="gk-kpi-card" style="padding:8px;">
          <div class="gk-kpi-value" style="font-size:20px;">${Math.round(result.accuracyPct)}%</div>
          <div class="gk-kpi-label">Accuracy (${result.totalTypos} typos)</div>
        </div>
        <div class="gk-kpi-card" style="padding:8px;">
          <div class="gk-kpi-value" style="font-size:20px;">${Math.round(result.peakWpm)} WPM</div>
          <div class="gk-kpi-label">Peak WPM (Avg ${Math.round(result.avgWpm)})</div>
        </div>
        <div class="gk-kpi-card" style="padding:8px;">
          <div class="gk-kpi-value" style="font-size:20px;">${result.wordsTyped}</div>
          <div class="gk-kpi-label">Words Typed</div>
        </div>
        <div class="gk-kpi-card" style="padding:8px;">
          <div class="gk-kpi-value" style="font-size:20px;">${result.parriesLanded}</div>
          <div class="gk-kpi-label">Parries Landed</div>
        </div>
      </div>

      <div style="display:flex;justify-content:center;padding-top:4px;">
        <button class="gk-btn gk-btn-primary" data-action="dismiss-summary">
          Continue <span class="gk-keycap" style="margin-left:8px;height:20px;font-size:10px;">SPACE</span>
        </button>
      </div>
    </div>
  `;

  backdrop.querySelector('[data-action="dismiss-summary"]')?.addEventListener('click', dismiss);
  root.appendChild(backdrop);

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
