import type { RoomPeerSummary, PvpDuelConfig } from '../multiplayer/types';
import { multiplayerClient } from '../multiplayer/multiplayerClient';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';

export interface OpenPeerActionModalOptions {
  peer: RoomPeerSummary;
  onJoinBattle?: (battleId: string, label: string) => void;
  onInviteTrade: (peerId: string) => void;
  onInvitePvp: (peerId: string, config: PvpDuelConfig) => void;
  onInviteParty: (peerId: string) => void;
  onClose?: () => void;
}

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function openPeerActionModal(opts: OpenPeerActionModalOptions): OverlayHandle {
  ensureOverlayStyles();
  const room = multiplayerClient.getRoom();
  const cfg = room?.config;
  const peer = opts.peer;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.dataset.testid = 'mp-peer-action-modal';
  (document.getElementById('hud-overlay-root') ?? document.body).appendChild(backdrop);

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    opts.onClose?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const lead = peer.leadMonster;
  const inBattleJoin =
    peer.status === 'in_battle' && peer.activeBattleId && opts.onJoinBattle
      ? `<button type="button" class="gk-btn gk-btn-primary" style="width:100%;" data-act="join-battle">
           ⚔️ Join ${escapeHtml(peer.name)}'s Battle (${escapeHtml(peer.activeBattleLabel || 'Co-op')})
         </button>`
      : '';

  backdrop.innerHTML = `
    <div class="gk-panel gk-modal-shell" style="max-width:440px;">
      <div class="gk-modal-header">
        <div>
          <h2 class="gk-modal-title">${peer.isHost ? '👑 ' : ''}${escapeHtml(peer.name)}</h2>
          <div class="gk-mono" style="font-size:11px;color:#9cc2e8;">
            ${Math.round(peer.rollingWpm)} WPM · ★ ${peer.sealsCount} Seals · ${escapeHtml(peer.status)}
          </div>
        </div>
        <button type="button" class="gk-btn gk-btn-sm" data-act="close">Close</button>
      </div>
      <div class="gk-modal-body" style="display:flex;flex-direction:column;gap:10px;">
        ${
          lead
            ? `
          <div style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:8px;background:rgba(14,23,36,0.9);border:1px solid rgba(114,158,212,0.35);">
            <img src="./assets/icons/${escapeHtml(lead.monsterId)}.webp" alt="${escapeHtml(lead.name)}" class="gk-pixel" style="width:42px;height:42px;" onerror="this.style.display='none';" />
            <div>
              <div style="font-weight:800;color:#fff;">
                ${escapeHtml(lead.name)} ${lead.pristineBond ? '★' : ''} <span style="color:#ffd754;">Lv.${lead.level}</span>
              </div>
              <div class="gk-mono" style="font-size:11px;color:#9cc2e8;">
                ${escapeHtml(lead.element)} · HP ${lead.currentHp}/${lead.maxHp}
              </div>
            </div>
          </div>
        `
            : ''
        }

        ${inBattleJoin}
        <button type="button" class="gk-btn gk-btn-amber" style="width:100%;" data-act="trade">
          🔄 Trade Glyphkin (Atomic 2-Step Swap)
        </button>
        <button type="button" class="gk-btn" style="width:100%;border-color:#f87171;color:#ffe4e4;" data-act="pvp">
          ⚔️ Challenge to PvP Typing Clash (${escapeHtml(cfg?.pvpLevelCap ?? 'cap_25')} · ${cfg?.pvpWpmHandicap === 'relative_avg' ? 'Fair WPM' : 'Raw WPM'})
        </button>
        <button type="button" class="gk-btn" style="width:100%;border-color:#63d8ff;color:#dff7ff;" data-act="party-invite">
          🧭 Send Team-Up Ping
        </button>
      </div>
    </div>
  `;

  backdrop.querySelector('[data-act="close"]')?.addEventListener('click', () => {
    soundManager.playSfx('ui_click');
    close();
  });
  backdrop.querySelector('[data-act="join-battle"]')?.addEventListener('click', () => {
    soundManager.playSfx('ui_click');
    const bid = peer.activeBattleId;
    const lbl = peer.activeBattleLabel || 'Co-op Battle';
    close();
    if (bid) opts.onJoinBattle?.(bid, lbl);
  });
  backdrop.querySelector('[data-act="trade"]')?.addEventListener('click', () => {
    soundManager.playSfx('ui_click');
    close();
    opts.onInviteTrade(peer.peerId);
  });
  backdrop.querySelector('[data-act="pvp"]')?.addEventListener('click', () => {
    soundManager.playSfx('ui_click');
    close();
    opts.onInvitePvp(peer.peerId, {
      mode: '1v1',
      levelCap: cfg?.pvpLevelCap ?? 'cap_25',
      wpmHandicap: cfg?.pvpWpmHandicap ?? 'relative_avg',
      allowOnePotion: cfg?.pvpAllowOnePotion ?? false,
    });
  });
  backdrop.querySelector('[data-act="party-invite"]')?.addEventListener('click', () => {
    soundManager.playSfx('ui_click');
    close();
    opts.onInviteParty(peer.peerId);
  });

  return { close };
}
