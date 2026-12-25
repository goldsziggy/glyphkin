import type { BattleSquadMemberState, PlayerSaveData } from '../types';
import { getOwnedBattleItems } from '../economy/economyEngine';
import { soundManager } from '../audio/soundManager';

export interface OpenBattleActionPickerOptions {
  mode: 'swap' | 'item';
  squad: BattleSquadMemberState[];
  activeSquadIndex: number;
  selectedTargetIdx: number;
  save: PlayerSaveData;
  onSelectTarget: (targetIdx: number) => void;
  onSwapToPartyIndex: (partyIndex: number) => void;
  onApplyItem: (itemId: string) => void;
  onClose: () => void;
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders the modal overlay for mid-battle `[TAB]` Squad Swap or `[ENTER]` Battle Satchel Item use.
 */
export function mountBattleActionPicker(opts: OpenBattleActionPickerOptions): {
  element: HTMLElement;
  rerender: (nextTargetIdx: number) => void;
} {
  let currentTargetIdx = opts.selectedTargetIdx;
  const host = document.getElementById('hud-overlay-root') ?? document.body;
  const backdrop = document.createElement('div');
  backdrop.style.cssText =
    'position:absolute;inset:0;z-index:75;background:rgba(9,14,21,0.72);display:flex;align-items:center;justify-content:center;padding:16px;pointer-events:auto;';

  const renderPicker = () => {
    if (opts.mode === 'swap') {
      const cardsHtml = opts.squad
        .map((m, idx) => {
          const isLead = idx === opts.activeSquadIndex;
          const fainted = m.monster.currentHp <= 0;
          const disabled = isLead || fainted;
          const iconPath = `./assets/icons/${encodeURIComponent(m.monster.monsterId)}.webp`;
          return `
            <button
              type="button"
              data-pick-swap="${idx}"
              ${disabled ? 'disabled' : ''}
              style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:8px;text-align:left;cursor:${disabled ? 'not-allowed' : 'pointer'};opacity:${disabled ? '0.52' : '1'};border:2px solid ${isLead ? '#ffd754' : fainted ? '#a64d4d' : '#5880a8'};background:${isLead ? '#2b2a19' : '#172332'};color:#f5efe0;"
            >
              <span style="font-family:monospace;font-size:13px;font-weight:900;padding:2px 7px;border-radius:4px;background:#0f1722;border:1px solid #4e6580;color:#ffe699;">${idx + 1}</span>
              <img src="${iconPath}" alt="" style="width:40px;height:40px;image-rendering:pixelated;object-fit:contain;" onerror="this.style.display='none';" />
              <div style="flex:1;min-width:0;">
                <div style="font-size:14px;font-weight:800;">${escapeHtml(m.name)} <span style="font-size:11px;color:#9fb6cf;">Lv.${m.monster.level} · ${escapeHtml(m.element)}</span></div>
                <div style="font-family:monospace;font-size:11.5px;color:${fainted ? '#ff8f8f' : '#8ef2b4'};">
                  ${fainted ? 'FAINTED (0 HP) — Needs Revive' : `HP ${m.monster.currentHp} / ${m.monster.maxHp}`}
                </div>
              </div>
              <span style="font-size:11px;font-weight:900;color:${isLead ? '#ffd754' : '#7ae8ff'};">${isLead ? 'ACTIVE' : fainted ? 'KO' : 'SWAP IN →'}</span>
            </button>
          `;
        })
        .join('');
      backdrop.innerHTML = `
        <div class="gk-panel" style="width:min(520px,94vw);padding:16px 18px;background:#192636;border:3px solid #d4a657;border-radius:12px;display:flex;flex-direction:column;gap:10px;color:#f5efe0;box-shadow:0 18px 42px rgba(0,0,0,0.75);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div style="font-size:16px;font-weight:900;letter-spacing:0.06em;color:#ffe494;">⇄ SWAP ACTIVE GLYPHKIN</div>
            <button type="button" class="gk-btn gk-btn-sm" data-pick-close>[ESC] CANCEL</button>
          </div>
          <div style="font-size:11.5px;color:#a7bdd4;">Press [1–3] or click a conscious squad ally to swap in immediately. (Combat paused)</div>
          <div style="display:flex;flex-direction:column;gap:8px;">${cardsHtml}</div>
        </div>
      `;
    } else {
      const items = getOwnedBattleItems(opts.save);
      const targetStripHtml = opts.squad
        .map((m, idx) => {
          const sel = idx === currentTargetIdx;
          const fainted = m.monster.currentHp <= 0;
          return `
            <button
              type="button"
              data-pick-target="${idx}"
              style="flex:1;padding:6px 8px;border-radius:6px;cursor:pointer;border:2px solid ${sel ? '#38e88c' : fainted ? '#c75b5b' : '#445a75'};background:${sel ? '#183d2c' : '#131d29'};color:#f5efe0;text-align:left;"
            >
              <div style="font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${idx === opts.activeSquadIndex ? '★ ' : ''}${escapeHtml(m.name)}</div>
              <div style="font-family:monospace;font-size:10.5px;color:${fainted ? '#ff9696' : '#8ef2b4'};">
                ${fainted ? 'FAINTED (0 HP)' : `HP ${m.monster.currentHp}/${m.monster.maxHp}`}
              </div>
            </button>
          `;
        })
        .join('');
      const itemRowsHtml =
        items.length > 0
          ? items
              .map(
                ({ item, qty }, i) => `
                <button
                  type="button"
                  data-pick-item="${escapeHtml(item.id)}"
                  style="display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:7px;cursor:pointer;border:2px solid #445a75;background:#172332;color:#f5efe0;text-align:left;"
                >
                  <span style="font-family:monospace;font-size:11.5px;font-weight:900;padding:2px 6px;border-radius:4px;background:#0f1722;border:1px solid #4e6580;color:#ffe699;">${i + 1}</span>
                  <span style="font-size:20px;">${escapeHtml(item.icon)}</span>
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:13px;font-weight:800;">${escapeHtml(item.name)} <span style="font-family:monospace;color:#ffd754;">×${qty}</span></div>
                    <div style="font-size:10.5px;color:#a7bdd4;">${escapeHtml(item.tagline)}</div>
                  </div>
                  <span style="font-size:11px;font-weight:900;color:#7effb2;">USE →</span>
                </button>
              `
              )
              .join('')
          : '<div style="padding:14px;text-align:center;color:#9eb3ca;font-size:12px;">No battle items left!</div>';

      backdrop.innerHTML = `
        <div class="gk-panel" style="width:min(560px,95vw);padding:16px 18px;background:#192636;border:3px solid #59c987;border-radius:12px;display:flex;flex-direction:column;gap:10px;color:#f5efe0;box-shadow:0 18px 42px rgba(0,0,0,0.75);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div style="font-size:16px;font-weight:900;letter-spacing:0.06em;color:#9effc7;">🎒 BATTLE SATCHEL — USE ITEM</div>
            <button type="button" class="gk-btn gk-btn-sm" data-pick-close>[ESC] CANCEL</button>
          </div>
          <div style="font-size:11px;font-weight:800;color:#ffe494;text-transform:uppercase;letter-spacing:0.06em;">1. Choose Target Ally ([TAB] cycles):</div>
          <div style="display:flex;gap:7px;">${targetStripHtml}</div>
          <div style="font-size:11px;font-weight:800;color:#ffe494;text-transform:uppercase;letter-spacing:0.06em;">2. Pick Potion / Revive (or press 1–${Math.min(9, items.length)}):</div>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto;">${itemRowsHtml}</div>
        </div>
      `;
    }

    backdrop.querySelector('[data-pick-close]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click', { gain: 0.55 });
      opts.onClose();
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-pick-swap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pickSwap);
        if (Number.isFinite(idx) && opts.squad[idx]) {
          opts.onClose();
          opts.onSwapToPartyIndex(opts.squad[idx].partyIndex);
        }
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-pick-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pickTarget);
        if (Number.isFinite(idx) && idx >= 0 && idx < opts.squad.length) {
          currentTargetIdx = idx;
          opts.onSelectTarget(idx);
          soundManager.playSfx('ui_click', { gain: 0.6 });
          renderPicker();
        }
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-pick-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pickItem;
        if (id) opts.onApplyItem(id);
      });
    });
  };

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) {
      opts.onClose();
    }
  });

  renderPicker();
  host.appendChild(backdrop);
  soundManager.playSfx('ui_click', { gain: 0.7 });

  return {
    element: backdrop,
    rerender: (nextTargetIdx: number) => {
      currentTargetIdx = nextTargetIdx;
      renderPicker();
    },
  };
}
