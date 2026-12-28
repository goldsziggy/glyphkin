import type { PartyMonster, PlayerSaveData } from '../types';
import type { TradeSessionSnapshot } from '../multiplayer/types';
import { contentRegistry } from '../data/registry';
import { computeMonsterStats } from '../combat/formulas';
import {
  checkTradeMonsterEligibility,
  resolveTradeEvolutionPreview,
} from '../multiplayer/tradeEngine';
import { multiplayerClient } from '../multiplayer/multiplayerClient';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';

export interface OpenTradeModalOptions {
  save: PlayerSaveData;
  initialSession: TradeSessionSnapshot;
  onClose: () => void;
}

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderMonsterInspectorCard(monster: PartyMonster | null, label: string): string {
  if (!monster) {
    return `
      <div style="padding:18px;border-radius:9px;border:1.5px dashed rgba(130,165,205,0.4);text-align:center;color:#93afc9;font-size:12.5px;">
        ${escapeHtml(label)}: No Glyphkin selected yet
      </div>
    `;
  }
  const def = contentRegistry.getMonster(monster.monsterId);
  const stats = def
    ? computeMonsterStats(def.baseStats, monster.level, monster.pristineBond)
    : { maxHp: monster.maxHp, atk: 20, def: 20, spd: 20 };
  const evo = resolveTradeEvolutionPreview(monster);
  const movesHtml = (monster.moves ?? [])
    .map((id) => contentRegistry.getMove(id)?.name ?? id)
    .join(' · ');

  return `
    <div style="padding:11px 12px;border-radius:9px;background:rgba(13,22,35,0.94);border:1.5px solid ${monster.pristineBond ? '#ffd754' : 'rgba(114,158,212,0.45)'};display:flex;flex-direction:column;gap:7px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <img src="./assets/icons/${escapeHtml(monster.monsterId)}.webp" alt="${escapeHtml(def?.name ?? monster.monsterId)}" class="gk-pixel" style="width:48px;height:48px;" onerror="this.style.display='none';" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:14.5px;font-weight:800;color:#fff;">
            ${escapeHtml(monster.nickname || def?.name || monster.monsterId)}
            ${monster.pristineBond ? '<span style="color:#ffd754;"> ★ PRISTINE</span>' : ''}
          </div>
          <div class="gk-mono" style="font-size:11.5px;color:#9cc2e8;">
            Lv.${monster.level} · ${escapeHtml(def?.element ?? 'Ember')} · HP ${monster.currentHp}/${stats.maxHp}
          </div>
        </div>
      </div>
      <div class="gk-mono" style="font-size:11px;color:#d6e8f8;display:flex;gap:12px;flex-wrap:wrap;">
        <span>ATK ${stats.atk}</span>
        <span>DEF ${stats.def}</span>
        <span>SPD ${stats.spd}</span>
        <span style="color:#86efac;">+20% Traded Bond XP</span>
      </div>
      <div style="font-size:11px;color:#b8d0e8;">Moves: ${escapeHtml(movesHtml)}</div>
      ${
        evo?.willEvolve
          ? `<div style="padding:5px 8px;border-radius:6px;background:rgba(68,46,115,0.85);border:1px solid #c084fc;color:#f3e8ff;font-size:11.5px;font-weight:700;">
               ✨ Trade Evolution Bonus: Will evolve into ${escapeHtml(evo.toName)}!
             </div>`
          : ''
      }
    </div>
  `;
}

export function openTradeModal(opts: OpenTradeModalOptions): OverlayHandle {
  ensureOverlayStyles();
  let session: TradeSessionSnapshot = opts.initialSession;
  let closed = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.dataset.testid = 'mp-trade-modal';
  (document.getElementById('hud-overlay-root') ?? document.body).appendChild(backdrop);

  const close = (sendCancel = false) => {
    if (closed) return;
    closed = true;
    unsubUpdate();
    window.removeEventListener('keydown', onKeyDown);
    if (sendCancel && session.phase !== 'committed' && session.phase !== 'cancelled') {
      multiplayerClient.cancelTrade(session.tradeId);
    }
    backdrop.remove();
    opts.onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const render = () => {
    const selfId = multiplayerClient.getSelfPeerId() || '';
    const me = session.participants[selfId];
    const partner = Object.values(session.participants).find((p) => p.peerId !== selfId);

    const allOwned: Array<{ m: PartyMonster; from: 'party' | 'box' }> = [
      ...(opts.save.party ?? []).map((m) => ({ m, from: 'party' as const })),
      ...(opts.save.box ?? []).map((m) => ({ m, from: 'box' as const })),
    ];

    const phaseStep =
      session.phase === 'invited'
        ? 'Waiting for partner to accept...'
        : session.phase === 'negotiating'
          ? 'Step 1/3: Pick a Glyphkin & click Lock Offer'
          : session.phase === 'locked'
            ? 'Step 2/3: Both offers locked! Inspect carefully & click Final Confirm Swap'
            : session.phase === 'committed'
              ? '✅ Atomic Swap Committed!'
              : session.reason || 'Trade Cancelled';

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:900px;">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">🔄 ATOMIC MONSTER TRADE · 2-PHASE SAFE SWAP</h2>
            <div class="gk-mono" style="font-size:11px;color:#ffd754;">${escapeHtml(phaseStep)}</div>
          </div>
          <button type="button" class="gk-btn gk-btn-sm gk-btn-danger" data-act="cancel">Cancel Trade</button>
        </div>
        <div class="gk-modal-body" style="display:flex;flex-direction:column;gap:12px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div style="display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:12.5px;font-weight:800;color:#7ef7ff;">
                YOUR OFFER (${escapeHtml(me?.peerName ?? 'You')})
                ${me?.locked ? ' · 🔒 LOCKED' : ''}
                ${me?.confirmed ? ' · ✅ CONFIRMED' : ''}
              </div>
              ${renderMonsterInspectorCard(me?.offeredMonster ?? null, 'Your Offer')}
              <div style="display:flex;gap:8px;">
                <button type="button" class="gk-btn ${me?.locked ? 'gk-btn-amber' : 'gk-btn-primary'}" style="flex:1;" data-act="toggle-lock" ${!me?.offeredMonster || session.phase === 'invited' ? 'disabled' : ''}>
                  ${me?.locked ? '🔓 Unlock Offer' : '🔒 Lock Offer'}
                </button>
                <button type="button" class="gk-btn gk-btn-primary" style="flex:1;border-color:#4ade80;" data-act="confirm" ${session.phase !== 'locked' || me?.confirmed ? 'disabled' : ''}>
                  ${me?.confirmed ? '⏳ Waiting Partner...' : '✅ Final Confirm Swap'}
                </button>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:12.5px;font-weight:800;color:#ffd754;">
                PARTNER OFFER (${escapeHtml(partner?.peerName ?? 'Friend')})
                ${partner?.locked ? ' · 🔒 LOCKED' : ''}
                ${partner?.confirmed ? ' · ✅ CONFIRMED' : ''}
              </div>
              ${renderMonsterInspectorCard(partner?.offeredMonster ?? null, 'Partner Offer')}
            </div>
          </div>

          <div style="border-top:1px solid rgba(120,155,205,0.28);padding-top:10px;">
            <div style="font-size:12px;font-weight:800;color:#cfe2f7;margin-bottom:6px;">
              SELECT FROM YOUR PARTY &amp; RESERVE BOX (${allOwned.length} Glyphkin)
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:6px;max-height:210px;overflow-y:auto;">
              ${allOwned
                .map(({ m, from }) => {
                  const def = contentRegistry.getMonster(m.monsterId);
                  const selected = me?.offeredMonster?.uid === m.uid;
                  return `
                    <button type="button" class="gk-btn gk-btn-sm ${selected ? 'gk-btn-primary' : ''}" data-pick-uid="${escapeHtml(m.uid)}" style="display:flex;align-items:center;gap:7px;justify-content:flex-start;text-align:left;padding:6px 8px;">
                      <img src="./assets/icons/${escapeHtml(m.monsterId)}.webp" alt="" class="gk-pixel" style="width:28px;height:28px;" onerror="this.style.display='none';" />
                      <div style="min-width:0;">
                        <div style="font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                          ${escapeHtml(m.nickname || def?.name || m.monsterId)}${m.pristineBond ? ' ★' : ''}
                        </div>
                        <div class="gk-mono" style="font-size:10px;opacity:0.85;">Lv.${m.level} · ${from.toUpperCase()}</div>
                      </div>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="cancel"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      close(true);
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-pick-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.pickUid || '';
        const elig = checkTradeMonsterEligibility(opts.save, uid);
        if (!elig.allowed || !elig.from) return;
        const found =
          elig.from === 'party'
            ? opts.save.party.find((m) => m.uid === uid)
            : opts.save.box.find((m) => m.uid === uid);
        if (!found) return;
        soundManager.playSfx('ui_click');
        multiplayerClient.setTradeOffer(session.tradeId, found, elig.from, true);
      });
    });

    backdrop.querySelector('[data-act="toggle-lock"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      multiplayerClient.setTradeLock(session.tradeId, !me?.locked);
    });

    backdrop.querySelector('[data-act="confirm"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      multiplayerClient.confirmTrade(session.tradeId);
    });
  };

  const unsubUpdate = multiplayerClient.onTradeUpdate((next) => {
    if (closed || next.tradeId !== session.tradeId) return;
    session = next;
    if (next.phase === 'cancelled' || next.phase === 'aborted' || next.phase === 'committed') {
      close(false);
      return;
    }
    render();
  });

  render();
  return { close: () => close(true) };
}
