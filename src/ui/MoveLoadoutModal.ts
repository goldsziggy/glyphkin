import type { ElementType, MoveDefinition, PartyMonster, PlayerSaveData } from '../types';
import { contentRegistry } from '../data/registry';
import {
  explainMoveFlags,
  formatAbilityTriggerLabel,
  getMoveDisplayName,
} from '../combat/abilityEngine';
import { ensureSaveEconomy, getOwnedEvolutionCatalysts, getStoreItem } from '../economy/economyEngine';
import { findCatalystEvolutionTarget, resolveEvolutionTarget } from '../data/evolutionCatalog';
import { soundManager } from '../audio/soundManager';
import { saveStore } from '../storage/saveStore';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';

export const CAMPAIGN_MILESTONE_TRAIT_LEVELS = [15, 30] as const;

export const STORE_STICKER_ITEM_IDS = [
  'mod_sticker_ember',
  'mod_sticker_tide',
  'mod_sticker_volt',
] as const;

/**
 * Returns any unclaimed Story Campaign Trait Draft milestone levels (15, 30) for a party monster.
 */
export function getUnclaimedMilestoneTraitLevels(monster: PartyMonster): number[] {
  const claimed = new Set<number>(monster.claimedMilestoneLevels ?? []);
  const nonPristineCount = (monster.traitIds ?? []).length - (monster.pristineBond ? 1 : 0);
  const out: number[] = [];
  for (let i = 0; i < CAMPAIGN_MILESTONE_TRAIT_LEVELS.length; i++) {
    const lv = CAMPAIGN_MILESTONE_TRAIT_LEVELS[i];
    if (monster.level >= lv && !claimed.has(lv) && nonPristineCount <= i) {
      out.push(lv);
    }
  }
  return out;
}

export function markMilestoneTraitClaimed(monster: PartyMonster, milestoneLv: number): void {
  const set = new Set<number>(monster.claimedMilestoneLevels ?? []);
  set.add(milestoneLv);
  monster.claimedMilestoneLevels = Array.from(set).sort((a, b) => a - b);
}

export interface BoxFilterState {
  query: string;
  element: ElementType | 'all';
  status: 'all' | 'pristine' | 'evo_ready';
  sort: 'recent' | 'level' | 'dex';
}

export function filterAndSortReserveBox(
  box: readonly PartyMonster[],
  save: PlayerSaveData,
  filter: BoxFilterState
): Array<{ mon: PartyMonster; boxIndex: number }> {
  const q = filter.query.trim().toLowerCase();
  const ownedCatalystIds = getOwnedEvolutionCatalysts(save).map((c) => c.item.id);

  const entries = box.map((mon, boxIndex) => ({
    mon,
    boxIndex,
    def: contentRegistry.getMonster(mon.monsterId),
  }));

  const filtered = entries.filter(({ mon, def }) => {
    if (filter.element !== 'all' && def?.element !== filter.element) return false;
    if (filter.status === 'pristine' && !mon.pristineBond) return false;
    if (filter.status === 'evo_ready') {
      if (!def) return false;
      const lvlReady = Boolean(resolveEvolutionTarget(mon, def));
      const catReady = Boolean(findCatalystEvolutionTarget(mon, def, ownedCatalystIds));
      if (!lvlReady && !catReady) return false;
    }
    if (q) {
      const name = (mon.nickname ?? def?.name ?? mon.monsterId).toLowerCase();
      const species = (def?.name ?? '').toLowerCase();
      const dex = def ? String(def.dexNumber) : '';
      if (!name.includes(q) && !species.includes(q) && !dex.includes(q.replace(/^#/, ''))) {
        return false;
      }
    }
    return true;
  });

  if (filter.sort === 'level') {
    filtered.sort((a, b) => b.mon.level - a.mon.level || (a.def?.dexNumber ?? 999) - (b.def?.dexNumber ?? 999));
  } else if (filter.sort === 'dex') {
    filtered.sort((a, b) => (a.def?.dexNumber ?? 999) - (b.def?.dexNumber ?? 999) || b.mon.level - a.mon.level);
  } else {
    filtered.sort((a, b) => (b.mon.caughtAt ?? 0) - (a.mon.caughtAt ?? 0));
  }

  return filtered.map(({ mon, boxIndex }) => ({ mon, boxIndex }));
}

/**
 * Returns all compatible learnable moves for a species (its signature/species moves, curated learnset,
 * plus element & Universal moves).
 */
export function getLearnableMovesForMonster(monster: PartyMonster): MoveDefinition[] {
  const def = contentRegistry.getMonster(monster.monsterId);
  const el = def?.element ?? 'Ember';
  const allMoves = contentRegistry.listMoves().filter((m) => m.slot !== 'Parry Prompt');
  const speciesMoveSet = new Set<string>([
    ...(def?.moves ?? []),
    ...(def?.learnset ?? []),
    ...(monster.moves ?? []),
  ]);
  const sigId = def?.signatureSkill?.moveId;

  return allMoves
    .filter(
      (mv) =>
        speciesMoveSet.has(mv.id) ||
        mv.element === el ||
        mv.element === 'Universal' ||
        mv.element === 'Neutral'
    )
    .sort((a, b) => {
      const aSig = a.id === sigId ? 0 : 1;
      const bSig = b.id === sigId ? 0 : 1;
      if (aSig !== bSig) return aSig - bSig;
      const aSpec = speciesMoveSet.has(a.id) ? 0 : 1;
      const bSpec = speciesMoveSet.has(b.id) ? 0 : 1;
      return aSpec - bSpec || b.power - a.power;
    });
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface OpenMoveLoadoutModalOptions {
  save: PlayerSaveData;
  partyIndex: number;
  onChanged: () => void;
  onClose: () => void;
}

/**
 * Modal allowing players to customize any Party Glyphkin's 4 active moves AND emboss owned
 * Town Store Move Stickers onto any chosen move slot!
 */
export function openMoveLoadoutModal(opts: OpenMoveLoadoutModalOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = document.getElementById('hud-overlay-root') ?? document.body;
  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.style.zIndex = '85';
  backdrop.style.background = 'rgba(8, 12, 18, 0.9)';
  backdrop.style.animation = 'none';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Customize Moves and Stickers');

  let selectedSlot = 0;
  let inspectedMoveId: string | null = null;
  let toastText = '';
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    backdrop.remove();
    opts.onClose();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);

  const render = () => {
    const mon = opts.save.party[opts.partyIndex];
    if (!mon) {
      close();
      return;
    }
    const def = contentRegistry.getMonster(mon.monsterId);
    const eco = ensureSaveEconomy(opts.save);
    const learnable = getLearnableMovesForMonster(mon);
    const activeMoves = mon.moves.slice(0, 4);
    selectedSlot = Math.max(0, Math.min(Math.max(0, activeMoves.length - 1), selectedSlot));

    const ownedStickerItems = STORE_STICKER_ITEM_IDS.map((id) => ({
      item: getStoreItem(id),
      qty: eco.inventory[id] ?? 0,
    })).filter((e) => e.item && e.qty > 0);

    const slotsHtml = activeMoves
      .map((mid, idx) => {
        const mv = contentRegistry.getMove(mid);
        const stkId = mon.stickerByMoveId?.[mid];
        const stk = stkId ? contentRegistry.getSticker(stkId) : undefined;
        const isSig = Boolean(def?.signatureSkill && def.signatureSkill.moveId === mid);
        const sel = idx === selectedSlot;
        return `
          <div style="position:relative;display:flex;flex-direction:column;">
            <button
              type="button"
              data-slot-idx="${idx}"
              style="text-align:left;padding:9px 32px 9px 11px;border-radius:7px;cursor:pointer;border:2px solid ${sel ? '#38e88c' : isSig ? '#ffd866' : '#4a607a'};background:${sel ? '#18382c' : '#16212f'};color:#f5efe0;display:flex;flex-direction:column;gap:3px;width:100%;"
            >
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong style="font-size:13px;">${isSig ? '★ ' : ''}Slot ${idx + 1}: ${escapeHtml(mv ? getMoveDisplayName(mv) : mid)}</strong>
                <span class="gk-mono" style="font-size:10.5px;color:#ffd754;">${escapeHtml(mv?.slot ?? '')} · Pwr ${mv?.power ?? 0}</span>
              </div>
              <div style="font-size:11px;color:#a9bfd6;">${escapeHtml(mv?.description ?? '')}</div>
              ${
                mv?.vfxLabel
                  ? `<div style="font-size:10px;color:#82d9ff;">✨ VFX: ${escapeHtml(mv.vfxLabel)}${isSig ? ' · ★ Signature Boost' : ''}</div>`
                  : ''
              }
              ${
                stk
                  ? `<div style="font-size:10.5px;color:#ffb8d9;font-weight:800;">✦ Sticker: ${escapeHtml(stk.name)} (${escapeHtml(stk.description)})</div>`
                  : ''
              }
            </button>
            <button
              type="button"
              data-inspect-move="${escapeHtml(mid)}"
              title="Inspect full move details"
              style="position:absolute;top:7px;right:7px;width:20px;height:20px;border-radius:50%;border:1.5px solid #ffd866;background:#1e2d40;color:#fff4c2;font-family:monospace;font-size:11px;font-weight:900;cursor:pointer;"
            >?</button>
          </div>
        `;
      })
      .join('');

    const currentMoveId = activeMoves[selectedSlot];
    const currentMove = currentMoveId ? contentRegistry.getMove(currentMoveId) : undefined;
    const otherStickeredMoves = activeMoves
      .map((mid, idx) => ({ mid, idx, stkId: mon.stickerByMoveId?.[mid] }))
      .filter((e) => e.stkId && e.idx !== selectedSlot);

    const relocateHtml = otherStickeredMoves
      .map((e) => {
        const stk = contentRegistry.getSticker(e.stkId!);
        return `<button type="button" class="gk-btn gk-btn-sm" data-move-stk-from="${escapeHtml(e.mid)}">⇄ Move ${escapeHtml(stk?.name ?? 'Sticker')} from Slot ${e.idx + 1} → Slot ${selectedSlot + 1}</button>`;
      })
      .join(' ');

    const stickerStripHtml =
      ownedStickerItems.length > 0 || relocateHtml
        ? `${ownedStickerItems
            .map(
              ({ item, qty }) => `
              <button type="button" class="gk-btn gk-btn-sm gk-btn-amber" data-affix-store-stk="${escapeHtml(item!.id)}">
                ${escapeHtml(item!.icon)} Emboss ${escapeHtml(item!.name)} (×${qty}) onto Slot ${selectedSlot + 1}
              </button>
            `
            )
            .join(' ')} ${relocateHtml}`
        : `<span style="font-size:11.5px;color:var(--gk-muted);">Buy Move Stickers at any Town Scribe Market to emboss bonus power &amp; Flow onto Slot ${selectedSlot + 1}!</span>`;

    const poolHtml = learnable
      .map((mv) => {
        const equippedIdx = activeMoves.indexOf(mv.id);
        const isHere = equippedIdx === selectedSlot;
        const isSig = Boolean(def?.signatureSkill && def.signatureSkill.moveId === mv.id);
        return `
          <div style="display:flex;gap:4px;align-items:stretch;">
            <button
              type="button"
              data-equip-move="${escapeHtml(mv.id)}"
              ${isHere ? 'disabled' : ''}
              style="flex:1;min-width:0;text-align:left;padding:7px 10px;border-radius:6px;cursor:${isHere ? 'default' : 'pointer'};opacity:${isHere ? '0.6' : '1'};border:1.5px solid ${isSig ? '#ffd866' : equippedIdx >= 0 ? '#d4a657' : '#3a4e66'};background:#15202d;color:#f5efe0;display:flex;justify-content:space-between;align-items:center;gap:8px;"
            >
              <div style="min-width:0;">
                <div style="font-size:12.5px;font-weight:800;">${isSig ? '★ ' : ''}${escapeHtml(getMoveDisplayName(mv))} <span style="font-size:10.5px;color:#9eb5cf;">(${escapeHtml(mv.element)} · ${escapeHtml(mv.slot)})</span></div>
                <div style="font-size:10.5px;color:#a7bdd4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(mv.description)}</div>
              </div>
              <span class="gk-mono" style="font-size:11px;font-weight:800;color:${equippedIdx >= 0 ? '#ffd754' : '#7effb2'};flex-shrink:0;">
                ${isHere ? 'EQUIPPED' : equippedIdx >= 0 ? `SLOT ${equippedIdx + 1} ⇄` : `Pwr ${mv.power} →`}
              </span>
            </button>
            <button
              type="button"
              data-inspect-move="${escapeHtml(mv.id)}"
              title="Inspect ${escapeHtml(getMoveDisplayName(mv))}"
              style="width:26px;border-radius:6px;border:1.5px solid #4e6682;background:#1b2838;color:#ffe699;font-family:monospace;font-size:12px;font-weight:900;cursor:pointer;flex-shrink:0;"
            >?</button>
          </div>
        `;
      })
      .join('');

    const inspectedMv = inspectedMoveId ? contentRegistry.getMove(inspectedMoveId) : undefined;
    const inspectedHtml = inspectedMv
      ? `<div style="background:#101a28;border:2px solid #ffd866;border-radius:7px;padding:8px 11px;display:flex;flex-direction:column;gap:4px;">
           <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
             <strong style="font-size:13px;color:#fff4cc;">? ${escapeHtml(getMoveDisplayName(inspectedMv))} <span style="color:#7effb5;font-family:monospace;">("${escapeHtml(inspectedMv.word)}")</span> · ${escapeHtml(inspectedMv.element)} · ${escapeHtml(inspectedMv.slot)}</strong>
             <button type="button" class="gk-btn gk-btn-sm" data-close-inspect="1">Hide</button>
           </div>
           <div style="font-size:11.5px;color:#dceaf7;">${escapeHtml(inspectedMv.description)}</div>
           <div style="font-size:10.5px;color:#93dfff;display:flex;flex-wrap:wrap;gap:8px;">
             <span>PWR: <strong>${inspectedMv.power || 'Support'}</strong></span>
             <span>FLOW: <strong>+${Math.round(inspectedMv.flowGain * 100)}%</strong></span>
             <span>VFX: <strong>${escapeHtml(inspectedMv.vfxLabel || `${inspectedMv.element} Impact`)}</strong></span>
             ${explainMoveFlags(inspectedMv).map((f) => `<span>✦ ${escapeHtml(f)}</span>`).join('')}
           </div>
         </div>`
      : '';

    const kitBannerHtml =
      def?.ability || def?.signatureSkill
        ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:7px;">
             ${
               def.ability
                 ? `<div style="background:#132736;border:1.5px solid #59c9ff;border-radius:6px;padding:6px 9px;font-size:11px;">
                      <strong style="color:#8ae8ff;">⚡ Ability: ${escapeHtml(def.ability.name)}</strong> <span style="color:#9ec5df;">(${escapeHtml(formatAbilityTriggerLabel(def.ability.trigger))})</span>
                      <div style="color:#e3f3ff;margin-top:2px;">${escapeHtml(def.ability.summary)}</div>
                    </div>`
                 : ''
             }
             ${
               def.signatureSkill
                 ? `<div style="background:#31220e;border:1.5px solid #ffd866;border-radius:6px;padding:6px 9px;font-size:11px;">
                      <strong style="color:#ffe47a;">★ Signature Skill: ${escapeHtml(def.signatureSkill.name)}</strong>
                      <div style="color:#fff4d1;margin-top:2px;">${escapeHtml(def.signatureSkill.description)}</div>
                    </div>`
                 : ''
             }
           </div>`
        : '';

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:820px;">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">⚔ ${escapeHtml((mon.nickname ?? def?.name ?? mon.monsterId).toUpperCase())} · MOVES &amp; STICKERS</h2>
            <div style="font-size:12px;color:var(--gk-muted);">Select an active Move Slot (1–4), click [?] on any move to read its details &amp; VFX, or assign a new move!</div>
          </div>
          <button class="gk-btn gk-btn-sm" data-action="close">[ESC] Done</button>
        </div>
        <div class="gk-modal-body" style="display:flex;flex-direction:column;gap:9px;">
          ${toastText ? `<div style="background:#173b2b;border:1.5px solid #38e88c;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:800;color:#d4ffe6;">${escapeHtml(toastText)}</div>` : ''}
          ${kitBannerHtml}
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;">${slotsHtml}</div>
          ${inspectedHtml}
          <div style="background:#172230;border:1.5px solid #594a2a;border-radius:7px;padding:8px 10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <strong style="font-size:11.5px;color:#ffe382;">✦ Stickers for ${escapeHtml(currentMove ? getMoveDisplayName(currentMove) : `Slot ${selectedSlot + 1}`)}:</strong>
            ${stickerStripHtml}
          </div>
          <h3 class="gk-section-heading" style="margin:2px 0 0;">Compatible Move Pool (${learnable.length} Moves) — Click to Assign to Slot ${selectedSlot + 1}</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:6px;max-height:220px;overflow-y:auto;padding-right:4px;">${poolHtml}</div>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-action="close"]')?.addEventListener('click', close);
    backdrop.querySelector('[data-close-inspect]')?.addEventListener('click', () => {
      inspectedMoveId = null;
      render();
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-inspect-move]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mid = btn.dataset.inspectMove ?? null;
        inspectedMoveId = inspectedMoveId === mid ? null : mid;
        soundManager.playSfx('ui_click', { gain: 0.5 });
        render();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-slot-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSlot = Number(btn.dataset.slotIdx ?? 0);
        soundManager.playSfx('ui_click', { gain: 0.55 });
        render();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-equip-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMid = btn.dataset.equipMove;
        if (!nextMid) return;
        const existingIdx = mon.moves.indexOf(nextMid);
        if (existingIdx >= 0 && existingIdx !== selectedSlot) {
          const tmp = mon.moves[selectedSlot];
          mon.moves[selectedSlot] = nextMid;
          mon.moves[existingIdx] = tmp;
        } else {
          mon.moves[selectedSlot] = nextMid;
        }
        const mv = contentRegistry.getMove(nextMid);
        toastText = `Equipped ${mv?.word.toUpperCase() ?? nextMid} in Slot ${selectedSlot + 1}!`;
        soundManager.playSfx('ui_click', { gain: 0.8 });
        void saveStore.save(opts.save);
        opts.onChanged();
        render();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-affix-store-stk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.affixStoreStk;
        const storeItem = itemId ? getStoreItem(itemId) : undefined;
        const targetMid = mon.moves[selectedSlot];
        if (!itemId || !storeItem?.targetId || !targetMid) return;
        const curQty = eco.inventory[itemId] ?? 0;
        if (curQty <= 0) return;
        if (curQty - 1 <= 0) delete eco.inventory[itemId];
        else eco.inventory[itemId] = curQty - 1;
        mon.stickerByMoveId = { ...(mon.stickerByMoveId ?? {}), [targetMid]: storeItem.targetId };
        const stk = contentRegistry.getSticker(storeItem.targetId);
        const mv = contentRegistry.getMove(targetMid);
        toastText = `Embossed ${stk?.name ?? storeItem.name} onto ${mv?.word.toUpperCase() ?? targetMid}!`;
        soundManager.playSfx('sticker_apply', { gain: 0.9 });
        void saveStore.save(opts.save);
        opts.onChanged();
        render();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-move-stk-from]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fromMid = btn.dataset.moveStkFrom;
        const targetMid = mon.moves[selectedSlot];
        const stkId = fromMid ? mon.stickerByMoveId?.[fromMid] : undefined;
        if (!fromMid || !targetMid || !stkId || fromMid === targetMid) return;
        const nextMap = { ...(mon.stickerByMoveId ?? {}) };
        const existingTargetStk = nextMap[targetMid];
        nextMap[targetMid] = stkId;
        if (existingTargetStk) nextMap[fromMid] = existingTargetStk;
        else delete nextMap[fromMid];
        mon.stickerByMoveId = nextMap;
        const stk = contentRegistry.getSticker(stkId);
        const mv = contentRegistry.getMove(targetMid);
        toastText = `Moved ${stk?.name ?? 'Sticker'} onto ${mv?.word.toUpperCase() ?? targetMid}!`;
        soundManager.playSfx('sticker_apply', { gain: 0.85 });
        void saveStore.save(opts.save);
        opts.onChanged();
        render();
      });
    });
  };

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) close();
  });

  root.appendChild(backdrop);
  render();
  return { close };
}
