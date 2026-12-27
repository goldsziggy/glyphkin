/**
 * Keyboard-First Town Scribe Market & Outfitter Modal
 *
 * - Matte dark-slate + brass-riveted HUD v2 aesthetic (zero CSS backdrop-filter blur)
 * - 4 pivot tabs: Apothecary, Field Gear, Tactical Mods, Outfitter
 * - Full keyboard navigation: [1-4 / A-D / Left-Right] tabs, [W/S / Up-Down] items,
 *   [SPACE / ENTER] buy/equip, [U] use owned consumable, [ESC] close
 * - Live animated LPC canvas preview (`startLpcCanvasPreview`) on Outfitter tab
 * - Instant live overworld sprite hot-swap via `gameRuntime.notifyAppearanceChanged`
 */

import type {
  CharacterAnimAction,
  PlayerSaveData,
  StoreCategory,
  StoreItemDef,
} from '../types';
import {
  ensureSaveEconomy,
  getCaptureOrbDef,
  getTotalCaptureOrbs,
  isCalmBellActive,
  listStoreItemsByCategory,
  purchaseStoreItem,
  purchaseStoreItemBulk,
  useFieldItem,
} from '../economy/economyEngine';
import { saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';
import { startLpcCanvasPreview } from './TrainerSelectView';

export interface OpenTownStoreModalOptions {
  save: PlayerSaveData;
  townName: string;
  actNumber: number;
  onTransaction?: () => void;
  onClose: () => void;
}

const STYLE_ID = 'gk-town-store-css';

const STORE_TABS: readonly { id: StoreCategory; keyNum: string; label: string; icon: string }[] = [
  { id: 'apothecary', keyNum: '1', label: 'Apothecary', icon: '🍵' },
  { id: 'gear', keyNum: '2', label: 'Orbs & Gear', icon: '🔴' },
  { id: 'mods', keyNum: '3', label: 'Tactical Mods', icon: '⚙️' },
  { id: 'wardrobe', keyNum: '4', label: 'Outfitter', icon: '🧥' },
];

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ensureTownStoreStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes gkMerchantBob {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-2.5px); }
    }
    @keyframes gkNibsPulse {
      0% { transform: scale(1); }
      40% { transform: scale(1.09); border-color: #ffe88c; }
      100% { transform: scale(1); }
    }
    .gk-ts-shell {
      width: min(980px, 95vw);
      max-height: min(690px, 94vh);
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px 16px 14px;
      position: relative;
      color: var(--gk-ivory, #f5efe0);
    }
    .gk-ts-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 10px;
      border-bottom: 2px solid rgba(184, 138, 74, 0.48);
      flex-wrap: wrap;
    }
    .gk-ts-merchant-box {
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
      flex: 1;
    }
    .gk-ts-portrait-wrap {
      width: 54px;
      height: 54px;
      border-radius: 8px;
      background: linear-gradient(180deg, #27374b 0%, #151e2b 100%);
      border: 2px solid #e6be6c;
      box-shadow: inset 0 0 0 2px #101620, 0 3px 0 rgba(8, 12, 18, 0.72);
      overflow: hidden;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .gk-ts-portrait {
      width: 50px;
      height: 50px;
      object-fit: contain;
      image-rendering: pixelated;
      animation: gkMerchantBob 2.2s ease-in-out infinite;
    }
    .gk-ts-header-right {
      display: flex;
      align-items: center;
      gap: 9px;
      flex-shrink: 0;
    }
    .gk-ts-nibs-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: linear-gradient(180deg, #4b3412 0%, #2d1e0a 100%);
      border: 2px solid #f0c259;
      color: #ffe89e;
      font-family: var(--gk-font-mono, monospace);
      font-size: 13.5px;
      font-weight: 900;
      letter-spacing: 0.04em;
      box-shadow: inset 0 0 0 1px #171005, 0 3px 0 rgba(10, 14, 20, 0.65);
    }
    .gk-ts-nibs-pill.pulse {
      animation: gkNibsPulse 280ms ease;
    }
    .gk-ts-tabs {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 7px;
    }
    @media (max-width: 680px) {
      .gk-ts-shell {
        width: 100%;
        max-height: calc(var(--gk-vvh, 100dvh) - 16px);
        padding: 10px 10px 12px;
        gap: 7px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      .gk-ts-header {
        gap: 6px;
        padding-bottom: 7px;
      }
      .gk-ts-portrait-wrap {
        width: 40px;
        height: 40px;
      }
      .gk-ts-portrait {
        width: 36px;
        height: 36px;
      }
      .gk-ts-header-right {
        width: 100%;
        justify-content: space-between;
      }
      .gk-ts-nibs-pill {
        padding: 4px 9px;
        font-size: 12px;
      }
      .gk-ts-tabs {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .gk-ts-tab {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 6px;
      background: #17212f;
      border: 2px solid #485b74;
      color: #a9bdd4;
      font-size: 12.5px;
      font-weight: 800;
      letter-spacing: 0.03em;
      cursor: pointer;
      transition: border-color 110ms ease, background 110ms ease, color 110ms ease;
    }
    .gk-ts-tab:hover {
      border-color: #d6ac63;
      color: #f7f1e3;
    }
    .gk-ts-tab.active {
      background: linear-gradient(180deg, #2d425c 0%, #1d2c3f 100%);
      border-color: #f0c259;
      color: #fff6db;
      box-shadow: inset 0 0 0 1px #101620;
    }
    .gk-ts-tab-key {
      font-family: var(--gk-font-mono, monospace);
      font-size: 10.5px;
      padding: 1px 5px;
      border-radius: 4px;
      background: #101722;
      border: 1px solid #596f8a;
      color: #dce7f5;
    }
    .gk-ts-tab.active .gk-ts-tab-key {
      background: #423012;
      border-color: #f0c259;
      color: #ffe89e;
    }
    .gk-ts-banner {
      min-height: 30px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 5px 11px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 800;
      border: 2px solid #35475e;
      background: #141d29;
      color: #b5c8de;
    }
    .gk-ts-banner.success {
      background: #153827;
      border-color: #36e883;
      color: #caffdf;
    }
    .gk-ts-banner.warn {
      background: #3d2118;
      border-color: #f08a4b;
      color: #ffdfc9;
    }
    .gk-ts-main {
      display: grid;
      grid-template-columns: 1.15fr 0.95fr;
      gap: 12px;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }
    @media (max-width: 780px) {
      .gk-ts-main {
        grid-template-columns: 1fr;
        overflow-y: auto;
      }
    }
    .gk-ts-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
      overflow-y: auto;
      padding-right: 4px;
      max-height: 375px;
    }
    .gk-ts-list::-webkit-scrollbar {
      width: 7px;
    }
    .gk-ts-list::-webkit-scrollbar-track {
      background: #121a24;
      border-radius: 4px;
    }
    .gk-ts-list::-webkit-scrollbar-thumb {
      background: #4a5e78;
      border-radius: 4px;
    }
    .gk-ts-row {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      text-align: left;
      padding: 9px 11px;
      border-radius: 7px;
      background: #17212f;
      border: 2px solid #3d5068;
      color: var(--gk-ivory, #f5efe0);
      cursor: pointer;
      transition: border-color 100ms ease, background 100ms ease, transform 90ms ease;
    }
    .gk-ts-row:hover {
      border-color: #cfa45a;
      background: #1e2b3c;
    }
    .gk-ts-row.selected {
      background: linear-gradient(180deg, #24384c 0%, #192837 100%);
      border-color: #36e883;
      box-shadow: inset 0 0 0 1px #0f1620;
    }
    .gk-ts-row-icon {
      width: 38px;
      height: 38px;
      border-radius: 6px;
      background: #111924;
      border: 1.5px solid #495d75;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }
    .gk-ts-row.selected .gk-ts-row-icon {
      border-color: #36e883;
    }
    .gk-ts-row-meta {
      flex: 1;
      min-width: 0;
    }
    .gk-ts-row-name {
      font-size: 13.5px;
      font-weight: 800;
      color: #f8f2e4;
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .gk-ts-row-tag {
      font-size: 11px;
      color: #a7bcd4;
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gk-ts-row-right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
      flex-shrink: 0;
    }
    .gk-ts-owned-pill {
      font-family: var(--gk-font-mono, monospace);
      font-size: 10px;
      font-weight: 900;
      padding: 1px 6px;
      border-radius: 4px;
      background: #1f3247;
      border: 1px solid #597ea6;
      color: #cde4ff;
    }
    .gk-ts-owned-pill.equipped {
      background: #163d2a;
      border-color: #36e883;
      color: #c2ffdc;
    }
    .gk-ts-price-pill {
      font-family: var(--gk-font-mono, monospace);
      font-size: 11.5px;
      font-weight: 900;
      padding: 2px 8px;
      border-radius: 999px;
      background: #3b2a0f;
      border: 1.5px solid #e6b853;
      color: #ffe596;
    }
    .gk-ts-price-pill.unaffordable {
      background: #331c1a;
      border-color: #a8544c;
      color: #f2aba3;
    }
    .gk-ts-price-pill.free {
      background: #173a2b;
      border-color: #46d98a;
      color: #c7ffe0;
    }
    .gk-ts-inspector {
      background: linear-gradient(180deg, #1b2736 0%, #141d29 100%);
      border: 2px solid #b88a4a;
      border-radius: 8px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: inset 0 0 0 1px #0f1620;
      overflow-y: auto;
      max-height: 375px;
    }
    .gk-ts-effect-box {
      background: #121a24;
      border: 1.5px solid #354961;
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 11.5px;
      line-height: 1.45;
      color: #d3e3f5;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .gk-ts-outfit-stage {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 14px;
      border-radius: 8px;
      background: linear-gradient(180deg, #3c694b 0%, #2a4d38 60%, #20392a 100%);
      border: 2px solid #e6be6c;
      box-shadow: inset 0 0 0 2px #10161e;
    }
    .gk-ts-outfit-canvas {
      width: 96px;
      height: 96px;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      flex-shrink: 0;
    }
    .gk-ts-actions {
      display: flex;
      gap: 8px;
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid #2f4054;
      flex-wrap: wrap;
    }
    .gk-ts-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding-top: 8px;
      border-top: 2px solid rgba(184, 138, 74, 0.35);
      font-size: 11.5px;
    }
  `;
  document.head.appendChild(style);
}

function getEffectSummary(item: StoreItemDef, save: PlayerSaveData): string {
  const eco = ensureSaveEconomy(save);
  const lead = save.party[0];
  switch (item.effectType) {
    case 'capture_orb': {
      const orbDef = getCaptureOrbDef(item.id);
      const totalOrbs = getTotalCaptureOrbs(save);
      const bonuses: string[] = [];
      if (orbDef && orbDef.catchBonusPct > 0) bonuses.push(`+${orbDef.catchBonusPct}% Catch Chance`);
      if (orbDef && orbDef.timerBonusMs > 0) bonuses.push(`+${(orbDef.timerBonusMs / 1000).toFixed(1)}s Ring Timer`);
      if (orbDef && orbDef.shinyBonusPct > 0) bonuses.push(`+${Math.round(orbDef.shinyBonusPct * 100)}% ★ Shiny Odds`);
      const bonusStr = bonuses.length > 0 ? bonuses.join(' · ') : 'Standard Soul-Binding capture rate';
      return `${bonusStr}. Consumed when you type CATCH in wild battles! (Total Orbs carried: ${totalOrbs})`;
    }
    case 'heal_hp_flat': {
      const hp = Math.round(item.value ?? 35);
      const hpNote = lead ? `Lead HP: ${lead.currentHp}/${lead.maxHp}` : 'Use in Battle ([ENTER] Satchel) or Field Satchel';
      return `Restores +${hp} HP to one conscious Glyphkin in battle ([ENTER] Satchel) or overworld. (${hpNote})`;
    }
    case 'revive_hp_pct': {
      const pct = Math.round((item.value ?? 0.5) * 100);
      const fainted = save.party.filter((m) => m.currentHp <= 0).length;
      return `Revives a fainted (0 HP) Glyphkin to ${pct}% Max HP${pct >= 100 ? ' & cleanses Ink Blot' : ''}. (Fainted in squad: ${fainted})`;
    }
    case 'heal_hp_pct': {
      const pct = Math.round((item.value ?? 0.5) * 100);
      const hpNote = lead ? `Lead HP: ${lead.currentHp}/${lead.maxHp}` : 'Use anytime in Field Satchel';
      return `Restores +${pct}% Max HP to your lead Glyphkin out of battle. (${hpNote})`;
    }
    case 'cleanse_ink_blot': {
      const totalBlot = save.party.reduce((acc, m) => acc + (m.inkBlotHp ?? 0), 0);
      return `Purifies 100% of greyed-out Ink Blot across all party members. (Current Blot: ${totalBlot} HP)`;
    }
    case 'heal_and_cleanse':
      return `Restores lead Glyphkin to 100% Max HP and clears all Ink Blot penalties in one use.`;
    case 'aether_draught':
      return `Primes +${item.value ?? 40}% Starting Flow for your next Campaign battle. (Active charges: ${eco.activeBuffs.aetherDraughtCharges})`;
    case 'gilded_prism':
      return `Adds +${item.value ?? 1.5}s to your next Soul-Binding capture ring timer. (Active charges: ${eco.activeBuffs.gildedPrismCharges})`;
    case 'glyph_incense':
      return `Boosts rare & ★ Pristine wild spawns for ${item.value ?? 5} encounters. (Remaining: ${eco.activeBuffs.glyphIncenseEncounters})`;
    case 'calm_bell': {
      const remSec = isCalmBellActive(save)
        ? Math.ceil((eco.activeBuffs.calmBellExpiresAt - Date.now()) / 1000)
        : 0;
      return `Suppresses lower-level wild aggro for ${item.value ?? 90}s while exploring.${remSec > 0 ? ` (Active: ${remSec}s left)` : ''}`;
    }
    case 'compass_quill':
      return `Grants +20% Battle XP on your next wild victory. (Active charges: ${eco.activeBuffs.compassQuillCharges})`;
    case 'move_sticker':
      return `Embosses onto your lead Glyphkin's primary move (or equip onto any ally/slot via Party → Moves & Stickers)!`;
    case 'keycap_charm':
      return `Permanent equippable Keycap Charm. Purchase once, re-equip anytime for free!`;
    case 'trainer_outfit':
      return `Unlocks this ${item.outfitStyle === 'girl' ? 'Girl' : 'Boy'} LPC Explorer outfit permanently & equips it live in the overworld!`;
    default:
      return item.tagline;
  }
}

export function openTownStoreModal(opts: OpenTownStoreModalOptions): OverlayHandle {
  ensureTownStoreStyles();
  const root = document.getElementById('hud-overlay-root') ?? document.body;
  ensureSaveEconomy(opts.save);

  const startingOrbs = getTotalCaptureOrbs(opts.save);
  let activeCategory: StoreCategory = startingOrbs <= 2 ? 'gear' : 'apothecary';
  let selectedIndex = 0;
  let previewAction: CharacterAnimAction = 'walk';
  let bannerText =
    startingOrbs === 0
      ? 'You are out of Glyph Orbs! Stock up under Orbs & Gear to catch wild Glyphkin!'
      : startingOrbs <= 2
        ? `Only ${startingOrbs} Glyph Orb${startingOrbs === 1 ? '' : 's'} left — stock up under Orbs & Gear before exploring!`
        : 'Welcome, Scribe! Spend Copper Nibs on Glyph Orbs, field supplies, tactical mods & explorer outfits.';
  let bannerTone: 'neutral' | 'success' | 'warn' = startingOrbs <= 2 ? 'warn' : 'neutral';
  let closed = false;
  let stopOutfitPreview: (() => void) | null = null;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', `${opts.townName} Scribe Market & Outfitter`);

  const stopPreview = () => {
    if (stopOutfitPreview) {
      stopOutfitPreview();
      stopOutfitPreview = null;
    }
  };

  const cleanup = () => {
    if (closed) return;
    closed = true;
    stopPreview();
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  };

  const closeModal = () => {
    cleanup();
    soundManager.playSfx('ui_click');
    opts.onClose();
  };

  const getItems = (): StoreItemDef[] => listStoreItemsByCategory(activeCategory);

  const getSelectedItem = (): StoreItemDef | undefined => {
    const items = getItems();
    if (items.length === 0) return undefined;
    if (selectedIndex < 0) selectedIndex = 0;
    if (selectedIndex >= items.length) selectedIndex = items.length - 1;
    return items[selectedIndex];
  };

  const getItemOwnership = (item: StoreItemDef): { owned: boolean; equipped: boolean; qty: number } => {
    const eco = ensureSaveEconomy(opts.save);
    if (item.effectType === 'trainer_outfit' && item.targetId) {
      const owned = eco.unlockedOutfits.includes(item.targetId);
      const equipped = opts.save.playerAppearance?.presetId === item.targetId;
      return { owned, equipped, qty: owned ? 1 : 0 };
    }
    if (item.effectType === 'keycap_charm') {
      const qty = eco.inventory[item.id] ?? 0;
      const owned = qty > 0;
      const charmId = item.targetId ?? item.id;
      const equipped = owned && eco.equippedCharmId === charmId;
      return { owned, equipped, qty };
    }
    const qty = eco.inventory[item.id] ?? 0;
    return { owned: qty > 0, equipped: false, qty };
  };

  // Build static modal shell once so canvas & scroll states stay crisp
  backdrop.innerHTML = `
    <div class="gk-panel gk-modal-shell gk-ts-shell">
      <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
      <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>

      <div class="gk-ts-header">
        <div class="gk-ts-merchant-box">
          <div class="gk-ts-portrait-wrap">
            <img
              class="gk-ts-portrait"
              src="./assets/characters/npc_keysmith_portrait.webp"
              alt="Town Keysmith Merchant"
              onerror="this.style.display='none';"
            />
          </div>
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h2 class="gk-modal-title" style="font-size:18px;">${escapeHtml(
                opts.townName.toUpperCase()
              )} · SCRIBE MARKET &amp; OUTFITTER</h2>
              <span class="gk-tag-chip">ACT ${Math.max(1, Math.floor(opts.actNumber || 1))}</span>
            </div>
            <div style="font-size:11.5px;color:var(--gk-muted);margin-top:2px;">
              Keysmith Bram · Artisan Brews, Capture Prisms, Keycap Mods &amp; LPC Explorer Wardrobe
            </div>
          </div>
        </div>
        <div class="gk-ts-header-right">
          <div class="gk-ts-nibs-pill" data-role="orbs-pill" style="background:linear-gradient(180deg,#3d1d24 0%,#261117 100%);border-color:#eb7a72;color:#ffd9d6;" title="Total Capture Orbs carried in your Satchel"></div>
          <div class="gk-ts-nibs-pill" data-role="nibs-pill" aria-live="polite"></div>
          <button type="button" class="gk-btn gk-btn-sm" data-action="close">[ESC] CLOSE</button>
        </div>
      </div>

      <div class="gk-ts-tabs" data-role="tabs"></div>
      <div class="gk-ts-banner" data-role="banner" aria-live="polite"></div>

      <div class="gk-ts-main">
        <div class="gk-ts-list" data-role="item-list" role="listbox" aria-label="Store Items"></div>
        <div class="gk-ts-inspector" data-role="inspector"></div>
      </div>

      <div class="gk-ts-footer">
        <span style="color:#86ebb1;font-weight:800;">✦ Stock up on Potions, Revives &amp; Glyph Orbs — press [ENTER] in battle to open your Satchel!</span>
        <span class="gk-mono" style="color:#9eb3ca;font-size:10.5px;">[1–4 / A·D] Tabs · [W·S] Browse · [SPACE / ENTER] Buy · [U] Use · [ESC] Close</span>
      </div>
    </div>
  `;

  const orbsPillEl = backdrop.querySelector<HTMLElement>('[data-role="orbs-pill"]')!;
  const nibsPillEl = backdrop.querySelector<HTMLElement>('[data-role="nibs-pill"]')!;
  const tabsEl = backdrop.querySelector<HTMLElement>('[data-role="tabs"]')!;
  const bannerEl = backdrop.querySelector<HTMLElement>('[data-role="banner"]')!;
  const listEl = backdrop.querySelector<HTMLElement>('[data-role="item-list"]')!;
  const inspectorEl = backdrop.querySelector<HTMLElement>('[data-role="inspector"]')!;

  const pulseNibsPill = () => {
    nibsPillEl.classList.remove('pulse');
    void nibsPillEl.offsetWidth;
    nibsPillEl.classList.add('pulse');
  };

  const renderNibsAndBanner = () => {
    const eco = ensureSaveEconomy(opts.save);
    const totalOrbs = getTotalCaptureOrbs(opts.save);
    orbsPillEl.textContent = `🔴 ×${totalOrbs} ORBS`;
    nibsPillEl.textContent = `🪙 ${eco.copperNibs} NIBS`;
    bannerEl.className = `gk-ts-banner ${bannerTone === 'success' ? 'success' : bannerTone === 'warn' ? 'warn' : ''}`;
    bannerEl.innerHTML = `<span>${escapeHtml(bannerText)}</span>`;
  };

  const renderTabs = () => {
    tabsEl.innerHTML = STORE_TABS.map(
      (t) => `
        <button
          type="button"
          class="gk-ts-tab ${activeCategory === t.id ? 'active' : ''}"
          data-tab="${t.id}"
        >
          <span class="gk-ts-tab-key">${t.keyNum}</span>
          <span>${t.icon} ${escapeHtml(t.label)}</span>
        </button>
      `
    ).join('');
  };

  const renderList = (scrollSelectedIntoView = false) => {
    const eco = ensureSaveEconomy(opts.save);
    const items = getItems();
    if (selectedIndex >= items.length) selectedIndex = Math.max(0, items.length - 1);

    listEl.innerHTML = items
      .map((item, idx) => {
        const isSel = idx === selectedIndex;
        const { owned, equipped, qty } = getItemOwnership(item);
        const isFreeEquip = !item.repeatable && owned;
        const canAfford = eco.copperNibs >= item.priceNibs;

        let ownedBadgeHtml = '';
        if (equipped) {
          ownedBadgeHtml = `<span class="gk-ts-owned-pill equipped">EQUIPPED</span>`;
        } else if (!item.repeatable && owned) {
          ownedBadgeHtml = `<span class="gk-ts-owned-pill">OWNED</span>`;
        } else if (qty > 0) {
          ownedBadgeHtml = `<span class="gk-ts-owned-pill">×${qty}</span>`;
        }

        const priceHtml = isFreeEquip
          ? `<span class="gk-ts-price-pill free">${equipped ? 'ACTIVE' : 'FREE EQUIP'}</span>`
          : `<span class="gk-ts-price-pill ${canAfford ? '' : 'unaffordable'}">${item.priceNibs} NIBS</span>`;

        const actBadge =
          item.regionUnlockAct > opts.actNumber
            ? `<span class="gk-tag-chip" style="font-size:9px;padding:0 5px;">Act ${item.regionUnlockAct}</span>`
            : '';

        return `
          <button
            type="button"
            role="option"
            aria-selected="${isSel ? 'true' : 'false'}"
            class="gk-ts-row ${isSel ? 'selected' : ''}"
            data-item-idx="${idx}"
          >
            <div class="gk-ts-row-icon">${escapeHtml(item.icon)}</div>
            <div class="gk-ts-row-meta">
              <div class="gk-ts-row-name">
                <span>${escapeHtml(item.name)}</span>
                ${actBadge}
              </div>
              <div class="gk-ts-row-tag">${escapeHtml(item.tagline)}</div>
            </div>
            <div class="gk-ts-row-right">
              ${ownedBadgeHtml}
              ${priceHtml}
            </div>
          </button>
        `;
      })
      .join('');

    if (scrollSelectedIntoView) {
      const selEl = listEl.querySelector<HTMLElement>(`[data-item-idx="${selectedIndex}"]`);
      selEl?.scrollIntoView({ block: 'nearest' });
    }
  };

  const renderInspector = () => {
    const item = getSelectedItem();
    if (!item) {
      stopPreview();
      inspectorEl.innerHTML = `<div style="color:var(--gk-muted);padding:16px;text-align:center;">No items stocked in this category.</div>`;
      return;
    }

    const eco = ensureSaveEconomy(opts.save);
    const { owned, equipped, qty } = getItemOwnership(item);
    const isWardrobe = item.category === 'wardrobe' && item.effectType === 'trainer_outfit';
    const isCaptureOrb = item.effectType === 'capture_orb';
    const isConsumable =
      ((item.category === 'apothecary' || item.category === 'gear') && !isCaptureOrb) ||
      item.effectType === 'move_sticker';
    const isFreeEquip = !item.repeatable && owned;
    const canAfford = eco.copperNibs >= item.priceNibs;
    const canAffordFive = item.repeatable && eco.copperNibs >= item.priceNibs * 5;

    // Keep live LPC preview canvas alive when switching between wardrobe outfits
    const existingCanvas = isWardrobe
      ? inspectorEl.querySelector<HTMLCanvasElement>('[data-role="outfit-canvas"]')
      : null;

    if (!isWardrobe) {
      stopPreview();
    }

    const primaryBtnLabel = equipped
      ? '✓ EQUIPPED'
      : isFreeEquip
        ? 'EQUIP FOR FREE [SPACE]'
        : `BUY · ${item.priceNibs} NIBS [SPACE]`;

    const primaryBtnClass = equipped
      ? 'gk-btn'
      : isFreeEquip || canAfford
        ? 'gk-btn gk-btn-primary'
        : 'gk-btn gk-btn-amber';

    const buyFiveBtnHtml =
      item.repeatable && (isCaptureOrb || item.category === 'apothecary')
        ? `<button type="button" class="gk-btn ${canAffordFive ? 'gk-btn-amber' : ''}" data-action="buy-five" style="flex:0.95;" title="Buy 5 at once">BUY ×5 · ${item.priceNibs * 5}</button>`
        : '';

    const useNowBtnHtml =
      isConsumable && qty > 0
        ? `<button type="button" class="gk-btn gk-btn-amber" data-action="use-item" style="flex:1;">Use Now [U] (×${qty})</button>`
        : '';

    const poseLabel =
      previewAction === 'walk' ? 'Walk' : previewAction === 'prism_throw' ? 'Throw' : 'Cheer';

    const wardrobeHtml = isWardrobe
      ? `
        <div class="gk-ts-outfit-stage" data-role="outfit-stage">
          <div style="display:flex;align-items:center;gap:10px;">
            <div data-role="outfit-canvas-slot"></div>
            <div>
              <div style="font-size:11px;font-weight:900;letter-spacing:0.06em;text-transform:uppercase;color:#ffe9a3;">
                ${item.outfitStyle === 'girl' ? '♀ Female Trainer' : '♂ Male Trainer'} Preview
              </div>
              <div style="font-size:11px;color:#d6f0de;margin-top:3px;">
                Live animated overworld trainer sprite!
              </div>
              <button type="button" class="gk-btn gk-btn-sm" data-action="toggle-pose" style="margin-top:7px;">
                Pose: ${poseLabel}
              </button>
            </div>
          </div>
        </div>
      `
      : '';

    const catLabel = STORE_TABS.find((t) => t.id === item.category)?.label ?? item.category;

    inspectorEl.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="gk-ts-row-icon" style="width:46px;height:46px;font-size:24px;border-color:#e6be6c;">
          ${escapeHtml(item.icon)}
        </div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:16px;font-weight:900;color:#fff7e2;">${escapeHtml(item.name)}</div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:3px;flex-wrap:wrap;">
            <span class="gk-tag-chip">${escapeHtml(catLabel)}</span>
            ${
              equipped
                ? '<span class="gk-ts-owned-pill equipped">✓ EQUIPPED</span>'
                : !item.repeatable && owned
                  ? '<span class="gk-ts-owned-pill">OWNED</span>'
                  : qty > 0
                    ? `<span class="gk-ts-owned-pill">IN SATCHEL ×${qty}</span>`
                    : ''
            }
          </div>
        </div>
      </div>

      ${wardrobeHtml}

      <p style="margin:0;font-size:12.5px;line-height:1.45;color:#dce8f5;">
        ${escapeHtml(item.description)}
      </p>

      <div class="gk-ts-effect-box">
        <div style="font-size:10px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:#f0c259;">
          EFFECT SUMMARY
        </div>
        <div>${escapeHtml(getEffectSummary(item, opts.save))}</div>
      </div>

      <div class="gk-ts-actions">
        <button
          type="button"
          class="${primaryBtnClass}"
          data-action="buy-item"
          style="flex:1.35;"
        >
          ${primaryBtnLabel}
        </button>
        ${buyFiveBtnHtml}
        ${useNowBtnHtml}
      </div>
    `;

    if (isWardrobe) {
      const slot = inspectorEl.querySelector<HTMLElement>('[data-role="outfit-canvas-slot"]');
      if (slot) {
        if (existingCanvas && stopOutfitPreview) {
          slot.appendChild(existingCanvas);
        } else {
          stopPreview();
          const canvas = document.createElement('canvas');
          canvas.className = 'gk-ts-outfit-canvas';
          canvas.width = 96;
          canvas.height = 96;
          canvas.dataset.role = 'outfit-canvas';
          slot.appendChild(canvas);
          stopOutfitPreview = startLpcCanvasPreview({
            canvas,
            getCharId: () => {
              const cur = getSelectedItem();
              return cur?.effectType === 'trainer_outfit' && cur.targetId
                ? cur.targetId
                : opts.save.playerAppearance?.presetId ?? 'boy_cobalt';
            },
            getAction: () => previewAction,
          });
        }
      }
    }
  };

  const refreshAll = (scrollSelectedIntoView = false) => {
    renderNibsAndBanner();
    renderTabs();
    renderList(scrollSelectedIntoView);
    renderInspector();
  };

  const handleBuy = () => {
    const item = getSelectedItem();
    if (!item) return;

    const res = purchaseStoreItem(opts.save, item.id);
    if (res.ok) {
      soundManager.playSfx('relic_buy', { gain: 0.9 });
      void saveStore.save(opts.save);
      if (res.equippedPresetId && opts.save.playerAppearance) {
        gameRuntime.notifyAppearanceChanged(opts.save.playerAppearance);
      }
      bannerTone = 'success';
      bannerText = res.equippedPresetId
        ? `Equipped ${item.name}! Your live Explorer sprite updated immediately.`
        : `Purchased ${item.name}!`;
      pulseNibsPill();
      opts.onTransaction?.();
      refreshAll();
      return;
    }

    if (res.reason === 'insufficient_funds') {
      const needed = Math.max(1, item.priceNibs - res.remainingNibs);
      soundManager.playSfx('typo_thud', { gain: 0.55 });
      bannerTone = 'warn';
      bannerText = `Need ${needed} more Copper Nibs — win battles cleanly for +25% bonus!`;
      renderNibsAndBanner();
      return;
    }

    if (res.reason === 'already_owned') {
      soundManager.playSfx('ui_click', { gain: 0.9 });
      if (res.equippedPresetId) {
        if (!opts.save.playerAppearance) {
          opts.save.playerAppearance = {
            style: item.outfitStyle ?? (res.equippedPresetId.startsWith('girl') ? 'girl' : 'boy'),
            presetId: res.equippedPresetId,
            playerName: opts.save.playerName || 'Explorer',
          };
        }
        gameRuntime.notifyAppearanceChanged(opts.save.playerAppearance);
      }
      void saveStore.save(opts.save);
      bannerTone = 'success';
      bannerText = `Equipped ${item.name}!`;
      opts.onTransaction?.();
      refreshAll();
    }
  };

  const handleBuyFive = () => {
    const item = getSelectedItem();
    if (!item || !item.repeatable) return;
    const res = purchaseStoreItemBulk(opts.save, item.id, 5);
    if (res.ok) {
      soundManager.playSfx('relic_buy', { gain: 0.95 });
      void saveStore.save(opts.save);
      bannerTone = 'success';
      bannerText = `Purchased ×5 ${item.name} for ${res.totalCost} Nibs!`;
      pulseNibsPill();
      opts.onTransaction?.();
      refreshAll();
    } else if (res.reason === 'insufficient_funds') {
      const needed = Math.max(1, res.totalCost - res.remainingNibs);
      soundManager.playSfx('typo_thud', { gain: 0.55 });
      bannerTone = 'warn';
      bannerText = `Need ${needed} more Copper Nibs for ×5 ${item.name} (total ${res.totalCost} Nibs).`;
      renderNibsAndBanner();
    }
  };

  const handleUseNow = () => {
    const item = getSelectedItem();
    if (!item) return;
    if (
      item.category !== 'apothecary' &&
      item.category !== 'gear' &&
      item.effectType !== 'move_sticker'
    ) {
      return;
    }
    const eco = ensureSaveEconomy(opts.save);
    if ((eco.inventory[item.id] ?? 0) <= 0) return;

    const res = useFieldItem(opts.save, item.id, 0);
    if (res.ok) {
      soundManager.playSfx('dojo_heal', { gain: 0.85 });
      void saveStore.save(opts.save);
      bannerTone = 'success';
      bannerText = res.message;
      opts.onTransaction?.();
      refreshAll();
    } else {
      soundManager.playSfx('typo_thud', { gain: 0.5 });
      bannerTone = 'warn';
      bannerText = res.message;
      renderNibsAndBanner();
    }
  };

  const switchCategory = (cat: StoreCategory) => {
    if (cat === activeCategory) return;
    activeCategory = cat;
    selectedIndex = 0;
    soundManager.playSfx('ui_click');
    refreshAll(true);
  };

  const stepCategory = (delta: number) => {
    const curIdx = STORE_TABS.findIndex((t) => t.id === activeCategory);
    const nextIdx = (curIdx + delta + STORE_TABS.length) % STORE_TABS.length;
    switchCategory(STORE_TABS[nextIdx].id);
  };

  const stepSelection = (delta: number) => {
    const items = getItems();
    if (items.length === 0) return;
    selectedIndex = (selectedIndex + delta + items.length) % items.length;
    soundManager.playSfx('ui_click', { gain: 0.55 });
    renderList(true);
    renderInspector();
  };

  // Event delegation
  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) closeModal();
  });

  backdrop.querySelector('[data-action="close"]')?.addEventListener('click', closeModal);

  tabsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-tab]');
    const tab = btn?.dataset.tab as StoreCategory | undefined;
    if (tab) switchCategory(tab);
  });

  listEl.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-item-idx]');
    if (!row) return;
    const idx = Number(row.dataset.itemIdx);
    if (!Number.isFinite(idx)) return;
    if (idx !== selectedIndex) {
      selectedIndex = idx;
      soundManager.playSfx('ui_click', { gain: 0.55 });
      renderList();
      renderInspector();
    }
  });

  inspectorEl.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-action]');
    const action = target?.dataset.action;
    if (action === 'buy-item') {
      handleBuy();
    } else if (action === 'buy-five') {
      handleBuyFive();
    } else if (action === 'use-item') {
      handleUseNow();
    } else if (action === 'toggle-pose') {
      previewAction =
        previewAction === 'walk'
          ? 'prism_throw'
          : previewAction === 'prism_throw'
            ? 'victory_emote'
            : 'walk';
      soundManager.playSfx('ui_click');
      renderInspector();
    }
  });

  const onKeyDown = (e: KeyboardEvent) => {
    const key = e.key;
    const lower = key.toLowerCase();

    if (key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
      return;
    }
    if (key === 'ArrowLeft' || lower === 'a') {
      e.preventDefault();
      e.stopPropagation();
      stepCategory(-1);
      return;
    }
    if (key === 'ArrowRight' || lower === 'd') {
      e.preventDefault();
      e.stopPropagation();
      stepCategory(1);
      return;
    }
    if (key === '1' || key === '2' || key === '3' || key === '4') {
      e.preventDefault();
      e.stopPropagation();
      const tab = STORE_TABS[Number(key) - 1];
      if (tab) switchCategory(tab.id);
      return;
    }
    if (key === 'ArrowUp' || lower === 'w') {
      e.preventDefault();
      e.stopPropagation();
      stepSelection(-1);
      return;
    }
    if (key === 'ArrowDown' || lower === 's') {
      e.preventDefault();
      e.stopPropagation();
      stepSelection(1);
      return;
    }
    if (key === ' ' || key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleBuy();
      return;
    }
    if (lower === 'u') {
      e.preventDefault();
      e.stopPropagation();
      handleUseNow();
    }
  };

  window.addEventListener('keydown', onKeyDown, true);
  refreshAll();
  root.appendChild(backdrop);

  return { close: cleanup };
}
