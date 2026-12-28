import type { PlayerSaveData } from '../types';
import type {
  EnemyTempoMode,
  LevelSyncMode,
  MultiplayerDifficultyPresetId,
  MultiplayerRoomConfig,
  PvpLevelCapMode,
  PvpWpmHandicapMode,
  RuntimeNetworkMode,
  SimultaneousEnemyPolicy,
  WarpPolicy,
} from '../multiplayer/types';
import {
  MULTIPLAYER_PRESET_ORDER,
  MULTIPLAYER_SCALING_PRESETS,
  applyMultiplayerPreset,
  createDefaultMultiplayerConfig,
  formatScalingSummary,
  normalizeMultiplayerConfig,
} from '../data/multiplayerScaling';
import {
  getAllowedRuntimeModes,
  getBuildNetworkProfile,
  normalizeRoomCode,
} from '../multiplayer/networkPolicy';
import { multiplayerClient } from '../multiplayer/multiplayerClient';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';

export interface OpenMultiplayerLobbyOptions {
  save: PlayerSaveData | null;
  onEnterOverworld?: () => void;
  onStartCoopExpedition?: () => void;
  onStartDojoChallenge?: (kind: 'sprint' | 'relay') => void;
  onTeamUpGym?: () => void;
  onInteractPeer?: (peerId: string, action: 'trade' | 'pvp' | 'warp') => void;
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

function ensureLobbyStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined' || document.getElementById('gk-mp-lobby-css')) return;
  const style = document.createElement('style');
  style.id = 'gk-mp-lobby-css';
  style.textContent = `
    .gk-mp-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    @media (max-width: 780px) {
      .gk-mp-grid { grid-template-columns: 1fr; }
    }
    .gk-mp-card {
      background: rgba(16, 26, 39, 0.88);
      border: 1.5px solid rgba(114, 158, 212, 0.35);
      border-radius: 10px;
      padding: 13px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .gk-mp-mode-bar {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }
    .gk-mp-mode-pill {
      padding: 9px 10px;
      border-radius: 8px;
      border: 1.5px solid rgba(130, 156, 190, 0.35);
      background: rgba(19, 29, 44, 0.86);
      color: #c5d7ee;
      cursor: pointer;
      text-align: left;
      transition: border-color 0.14s, background 0.14s;
    }
    .gk-mp-mode-pill.active {
      border-color: #63d8ff;
      background: linear-gradient(180deg, rgba(28, 72, 102, 0.85) 0%, rgba(16, 40, 62, 0.92) 100%);
      color: #f0faff;
    }
    .gk-mp-mode-pill.offline-active {
      border-color: #94a3b8;
      background: linear-gradient(180deg, rgba(50, 60, 74, 0.85) 0%, rgba(28, 36, 48, 0.92) 100%);
      color: #f1f5f9;
    }
    .gk-mp-mode-pill:disabled {
      opacity: 0.42;
      cursor: not-allowed;
    }
    .gk-mp-code-box {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 26px;
      font-weight: 900;
      letter-spacing: 0.22em;
      color: #ffe382;
      background: rgba(10, 17, 26, 0.92);
      border: 2px solid #f0b443;
      border-radius: 8px;
      padding: 8px 14px;
      text-align: center;
    }
    .gk-mp-peer-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 8px;
      background: rgba(12, 20, 32, 0.8);
      border: 1px solid rgba(114, 158, 212, 0.25);
    }
    .gk-mp-input {
      background: rgba(10, 17, 26, 0.92);
      border: 1.5px solid rgba(130, 165, 205, 0.42);
      color: #f3f7ff;
      border-radius: 7px;
      padding: 8px 10px;
      font-size: 13px;
      width: 100%;
      box-sizing: border-box;
    }
    .gk-mp-preset-row {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
    }
    .gk-mp-preset-btn {
      padding: 7px 8px;
      border-radius: 7px;
      border: 1.5px solid rgba(140, 165, 198, 0.32);
      background: rgba(14, 23, 36, 0.9);
      color: #d7e5f7;
      cursor: pointer;
      font-size: 12px;
      font-weight: 700;
      text-align: center;
    }
    .gk-mp-preset-btn.active {
      border-color: #ffd754;
      background: rgba(65, 53, 22, 0.82);
      color: #fff3c4;
    }
    .gk-mp-slider-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 12px;
      color: #cfe0f4;
    }
    .gk-mp-banner-err {
      background: rgba(120, 26, 36, 0.9);
      border: 1.5px solid #ff7a8a;
      color: #ffe5e8;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 12.5px;
    }
    .gk-mp-banner-info {
      background: rgba(20, 62, 54, 0.88);
      border: 1.5px solid #4ade80;
      color: #dcffe8;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 12.5px;
    }
  `;
  document.head.appendChild(style);
}

function getInitialRoomCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = new URLSearchParams(window.location.search).get('room') || '';
    return normalizeRoomCode(raw);
  } catch {
    return '';
  }
}

export function openMultiplayerLobbyModal(opts: OpenMultiplayerLobbyOptions): OverlayHandle {
  ensureLobbyStyles();
  const buildProfile = getBuildNetworkProfile();
  const allowedModes = getAllowedRuntimeModes(buildProfile);

  let draftConfig: MultiplayerRoomConfig = createDefaultMultiplayerConfig('balanced');
  let customOpen = false;
  let joinCodeInput = getInitialRoomCodeFromUrl();
  let joinPinInput = '';
  let hostPinInput = '';
  let lanHostUrl =
    typeof window !== 'undefined' && window.location?.host
      ? window.location.host
      : '127.0.0.1:8080';
  let statusNotice = '';
  let busy = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.dataset.testid = 'multiplayer-lobby-modal';
  (document.getElementById('hud-overlay-root') ?? document.body).appendChild(backdrop);

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    unsubState();
    unsubErr();
    window.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    opts.onClose?.();
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      close();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const renderScalingControls = (cfg: MultiplayerRoomConfig, editable: boolean): string => {
    const disabledAttr = editable ? '' : 'disabled';
    return `
      <div class="gk-mp-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="font-size:13px;font-weight:800;color:#ffe69c;letter-spacing:0.04em;">
            MULTIPLAYER DIFFICULTY SCALING
          </div>
          <span class="gk-mono" style="font-size:11px;color:#8ee8ff;">
            ${escapeHtml(formatScalingSummary(cfg.maxPlayers, cfg))}
          </span>
        </div>

        <div class="gk-mp-preset-row">
          ${MULTIPLAYER_PRESET_ORDER.map((pid) => {
            const p = MULTIPLAYER_SCALING_PRESETS[pid];
            return `
              <button type="button" class="gk-mp-preset-btn ${cfg.presetId === pid ? 'active' : ''}" data-mp-preset="${pid}" ${disabledAttr}>
                <div style="color:${p.accentHex};">${escapeHtml(p.shortLabel)}</div>
                <div style="font-size:10px;font-weight:500;opacity:0.85;">+${Math.round(p.config.hpPerExtraPlayer * 100)}% HP/ally</div>
              </button>
            `;
          }).join('')}
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;">
          <span>Max Room Size:</span>
          <div style="display:flex;gap:6px;">
            ${([2, 3, 4] as const)
              .map(
                (n) => `
                <button type="button" class="gk-btn gk-btn-sm ${cfg.maxPlayers === n ? 'gk-btn-primary' : ''}" data-mp-maxp="${n}" ${disabledAttr}>
                  ${n}P
                </button>`
              )
              .join('')}
          </div>
        </div>

        <button type="button" class="gk-btn gk-btn-sm" data-action="toggle-custom-scaling">
          ${customOpen ? '▾ Hide Custom Sliders & PvP Fair Mode' : '▸ Customize Scaling, Tempo & PvP Fair Mode'}
        </button>

        ${
          customOpen
            ? `
          <div style="display:flex;flex-direction:column;gap:8px;padding-top:4px;border-top:1px solid rgba(120,155,205,0.22);">
            <label class="gk-mp-slider-row">
              <span>Enemy HP per extra player (+${Math.round(cfg.hpPerExtraPlayer * 100)}%)</span>
              <input type="range" min="25" max="150" step="5" value="${Math.round(cfg.hpPerExtraPlayer * 100)}" data-mp-range="hpPerExtraPlayer" ${disabledAttr} />
            </label>
            <label class="gk-mp-slider-row">
              <span>Enemy ATK per extra player (+${Math.round(cfg.atkPerExtraPlayer * 100)}%)</span>
              <input type="range" min="0" max="35" step="5" value="${Math.round(cfg.atkPerExtraPlayer * 100)}" data-mp-range="atkPerExtraPlayer" ${disabledAttr} />
            </label>
            <label class="gk-mp-slider-row">
              <span>Enemy ATB Tempo Scale (${cfg.enemyTempoScale.toFixed(2)}×)</span>
              <input type="range" min="60" max="150" step="5" value="${Math.round(cfg.enemyTempoScale * 100)}" data-mp-range="enemyTempoScale" ${disabledAttr} />
            </label>
            <label class="gk-mp-slider-row">
              <span>Co-op Reward Bonus (+${cfg.rewardBonusPct}% XP & Nibs)</span>
              <input type="range" min="0" max="50" step="5" value="${cfg.rewardBonusPct}" data-mp-range="rewardBonusPct" ${disabledAttr} />
            </label>
            <label class="gk-mp-slider-row">
              <span>Enemy Tempo Mode</span>
              <select class="gk-mp-input" style="width:auto;" data-mp-select="enemyTempoMode" ${disabledAttr}>
                <option value="slowest_player" ${cfg.enemyTempoMode === 'slowest_player' ? 'selected' : ''}>Slowest Player WPM (Kid-Friendly)</option>
                <option value="team_average" ${cfg.enemyTempoMode === 'team_average' ? 'selected' : ''}>Team Average WPM</option>
                <option value="fastest_player" ${cfg.enemyTempoMode === 'fastest_player' ? 'selected' : ''}>Fastest Player WPM</option>
                <option value="cozy_sync" ${cfg.enemyTempoMode === 'cozy_sync' ? 'selected' : ''}>Cozy Turn-Synced (No Timer)</option>
              </select>
            </label>
            <label class="gk-mp-slider-row">
              <span>Simultaneous Trainer/Gym Foes</span>
              <select class="gk-mp-input" style="width:auto;" data-mp-select="simultaneousEnemies" ${disabledAttr}>
                <option value="standard" ${cfg.simultaneousEnemies === 'standard' ? 'selected' : ''}>Standard (1-2)</option>
                <option value="scaled_by_players" ${cfg.simultaneousEnemies === 'scaled_by_players' ? 'selected' : ''}>Scaled by Players (2P→2, 3-4P→3)</option>
                <option value="full_3" ${cfg.simultaneousEnemies === 'full_3' ? 'selected' : ''}>Full 3-Foe Waves</option>
              </select>
            </label>
            <label class="gk-mp-slider-row">
              <span>Ally Level Sync</span>
              <select class="gk-mp-input" style="width:auto;" data-mp-select="levelSyncMode" ${disabledAttr}>
                <option value="bolster_underleveled" ${cfg.levelSyncMode === 'bolster_underleveled' ? 'selected' : ''}>Bolster Underleveled Allies</option>
                <option value="sync_to_encounter" ${cfg.levelSyncMode === 'sync_to_encounter' ? 'selected' : ''}>Sync All to Encounter Level</option>
                <option value="none" ${cfg.levelSyncMode === 'none' ? 'selected' : ''}>No Level Sync (Raw Save)</option>
              </select>
            </label>
            <label class="gk-mp-slider-row">
              <span>PvP Fair Mode Level Cap</span>
              <select class="gk-mp-input" style="width:auto;" data-mp-select="pvpLevelCap" ${disabledAttr}>
                <option value="cap_25" ${cfg.pvpLevelCap === 'cap_25' ? 'selected' : ''}>Fair Cap Lv. 25</option>
                <option value="cap_50" ${cfg.pvpLevelCap === 'cap_50' ? 'selected' : ''}>Fair Cap Lv. 50</option>
                <option value="match_lower" ${cfg.pvpLevelCap === 'match_lower' ? 'selected' : ''}>Match Lower Player</option>
                <option value="raw" ${cfg.pvpLevelCap === 'raw' ? 'selected' : ''}>Raw Save Levels</option>
              </select>
            </label>
            <label class="gk-mp-slider-row">
              <span>PvP Typing Speed Fairness</span>
              <select class="gk-mp-input" style="width:auto;" data-mp-select="pvpWpmHandicap" ${disabledAttr}>
                <option value="relative_avg" ${cfg.pvpWpmHandicap === 'relative_avg' ? 'selected' : ''}>Fair Relative-to-Avg WPM</option>
                <option value="off" ${cfg.pvpWpmHandicap === 'off' ? 'selected' : ''}>Raw Typing Speed</option>
              </select>
            </label>
            <label class="gk-mp-slider-row">
              <span>World Map Warp Policy</span>
              <select class="gk-mp-input" style="width:auto;" data-mp-select="warpPolicy" ${disabledAttr}>
                <option value="unlocked_regions_only" ${cfg.warpPolicy === 'unlocked_regions_only' ? 'selected' : ''}>Unlocked Regions Only</option>
                <option value="follow_anywhere" ${cfg.warpPolicy === 'follow_anywhere' ? 'selected' : ''}>Follow Party Anywhere</option>
              </select>
            </label>
          </div>
        `
            : ''
        }
      </div>
    `;
  };

  const render = () => {
    const mode = multiplayerClient.getRuntimeMode();
    const room = multiplayerClient.getRoom();
    const err = multiplayerClient.getLastError();
    const isHost = Boolean(room && room.hostPeerId === room.selfPeerId);
    const activeCfg = room ? room.config : draftConfig;

    const modeOptions: Array<{ id: RuntimeNetworkMode; title: string; sub: string }> = [
      {
        id: 'offline',
        title: '🔒 Offline (No Connections)',
        sub: 'Zero sockets, zero network traffic. 100% standalone.',
      },
      {
        id: 'lan_only',
        title: '🏠 Offline Local LAN',
        sub: 'Same private Wi-Fi/subnet only. Zero internet access.',
      },
      {
        id: 'same_network',
        title: '🌐 Same-Wi-Fi Room (Hybrid)',
        sub: 'Room code locked strictly to your household/school Wi-Fi IP.',
      },
    ];

    const joinUrl =
      room && typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}?room=${room.roomCode}`
        : '';

    const bodyHtml = !opts.save
      ? `
        <div class="gk-mp-banner-err">
          Create or select a Save Slot first so your Trainer &amp; Glyphkin squad can enter Multiplayer!
        </div>
      `
      : mode === 'offline'
        ? `
          <div class="gk-mp-card">
            <div style="font-size:15px;font-weight:800;color:#e2e8f0;">
              🔒 Air-Gapped Offline Mode Active
            </div>
            <p style="margin:0;font-size:13px;line-height:1.5;color:#bfd0e4;">
              Glyphkin has <strong>zero open network connections</strong>.
              ${
                buildProfile === 'offline_strict'
                  ? 'This build is compiled as <code>offline_strict</code> with networking permanently disabled.'
                  : 'Select <strong>Offline Local LAN</strong> or <strong>Same-Wi-Fi Room</strong> above to host or join players on your network.'
              }
            </p>
          </div>
        `
        : room
          ? `
            <div class="gk-mp-grid">
              <div class="gk-mp-card">
                <div style="display:flex;align-items:center;justify-content:space-between;">
                  <span style="font-size:12px;font-weight:800;color:#93c5fd;letter-spacing:0.06em;">
                    ${room.policyMode === 'lan_only' ? 'LOCAL LAN ROOM' : 'SAME-NETWORK ROOM'}
                  </span>
                  <span class="gk-mono" style="font-size:11px;color:${room.locked ? '#f87171' : '#4ade80'};">
                    ${room.locked ? '🔒 LOCKED' : '🔓 OPEN (SAME WIFI)'} · ${room.peers.length}/${room.config.maxPlayers}
                  </span>
                </div>
                <div class="gk-mp-code-box" data-testid="mp-room-code">${escapeHtml(room.roomCode)}</div>
                <div style="font-size:11.5px;color:#b8d0eb;text-align:center;">
                  Same-Network Policy enforced: only devices on your Wi-Fi/network can join.
                </div>
                ${
                  room.lanAddresses && room.lanAddresses.length > 0
                    ? `<div class="gk-mono" style="font-size:11px;color:#a5f3fc;text-align:center;">LAN Host: ${escapeHtml(room.lanAddresses.join(', '))}</div>`
                    : ''
                }
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="gk-btn gk-btn-sm" style="flex:1;" data-action="copy-code">📋 Copy Join Link</button>
                  ${
                    isHost
                      ? `<button type="button" class="gk-btn gk-btn-sm ${room.locked ? 'gk-btn-amber' : ''}" data-action="toggle-lock">
                          ${room.locked ? '🔓 Unlock Room' : '🔒 Lock Room'}
                        </button>`
                      : ''
                  }
                  <button type="button" class="gk-btn gk-btn-sm gk-btn-danger" data-action="leave-room">Leave</button>
                </div>

                <div style="font-size:12px;font-weight:800;color:#d6e6f8;margin-top:4px;">PLAYERS IN ROOM</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${room.peers
                    .map((peer) => {
                      const isSelf = peer.peerId === room.selfPeerId;
                      return `
                        <div class="gk-mp-peer-row" data-peer-id="${escapeHtml(peer.peerId)}">
                          <div>
                            <div style="font-size:13px;font-weight:800;color:#fff;">
                              ${peer.isHost ? '👑 ' : ''}${escapeHtml(peer.name)} ${isSelf ? '(You)' : ''}
                            </div>
                            <div class="gk-mono" style="font-size:11px;color:#9cc2e8;">
                              ${escapeHtml(peer.mapId)} · ${escapeHtml(peer.status)} · ${Math.round(peer.rollingWpm)} WPM
                              ${peer.leadMonster ? ` · ${escapeHtml(peer.leadMonster.name)} Lv.${peer.leadMonster.level}` : ''}
                            </div>
                          </div>
                          ${
                            !isSelf
                              ? `<div style="display:flex;gap:4px;flex-wrap:wrap;">
                                  ${opts.onInteractPeer ? `<button type="button" class="gk-btn gk-btn-sm" data-peer-act="warp" data-pid="${escapeHtml(peer.peerId)}" title="Warp to friend">🧭</button>` : ''}
                                  ${opts.onInteractPeer ? `<button type="button" class="gk-btn gk-btn-sm" data-peer-act="trade" data-pid="${escapeHtml(peer.peerId)}" title="Trade Glyphkin">🔄</button>` : ''}
                                  ${opts.onInteractPeer ? `<button type="button" class="gk-btn gk-btn-sm" data-peer-act="pvp" data-pid="${escapeHtml(peer.peerId)}" title="PvP Typing Clash">⚔️</button>` : ''}
                                  ${isHost ? `<button type="button" class="gk-btn gk-btn-sm gk-btn-danger" data-action="kick-peer" data-pid="${escapeHtml(peer.peerId)}" title="Remove">✕</button>` : ''}
                                </div>`
                              : ''
                          }
                        </div>
                      `;
                    })
                    .join('')}
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
                  ${
                    opts.onEnterOverworld
                      ? `<button type="button" class="gk-btn gk-btn-primary" style="flex:1;" data-action="enter-overworld">▶ Play Co-Op Overworld</button>`
                      : `<button type="button" class="gk-btn gk-btn-primary" style="flex:1;" data-action="close-modal">▶ Return to Map</button>`
                  }
                  ${
                    opts.onStartCoopExpedition
                      ? `<button type="button" class="gk-btn" style="border-color:#a78bfa;color:#efe6ff;" data-action="start-coop-expedition">♛ Co-Op Expedition</button>`
                      : ''
                  }
                  ${
                    opts.onTeamUpGym && room.peers.length >= 2
                      ? `<button type="button" class="gk-btn gk-btn-amber" data-action="team-up-gym">🏆 Team Up for Gym</button>`
                      : ''
                  }
                  ${
                    opts.onStartDojoChallenge
                      ? `<button type="button" class="gk-btn" data-action="start-dojo-sprint">🏁 Dojo Sprint</button>`
                      : ''
                  }
                </div>
              </div>

              ${renderScalingControls(activeCfg, isHost)}
            </div>
          `
          : `
            <div class="gk-mp-grid">
              <div style="display:flex;flex-direction:column;gap:12px;">
                <div class="gk-mp-card">
                  <div style="font-size:13.5px;font-weight:800;color:#7ef7ff;">HOST A SAME-NETWORK ROOM</div>
                  ${
                    mode === 'lan_only'
                      ? `
                        <label style="font-size:12px;color:#bfd5ee;">
                          Local LAN Server Host (IP:Port):
                          <input class="gk-mp-input" style="margin-top:4px;" data-field="lan-host" value="${escapeHtml(lanHostUrl)}" placeholder="192.168.1.42:8080" />
                        </label>
                      `
                      : ''
                  }
                  <label style="font-size:12px;color:#bfd5ee;">
                    Optional 4-Digit Room PIN (extra lock):
                    <input class="gk-mp-input" style="margin-top:4px;" data-field="host-pin" maxlength="6" value="${escapeHtml(hostPinInput)}" placeholder="Leave blank for Wi-Fi lock only" />
                  </label>
                  <button type="button" class="gk-btn gk-btn-primary" data-action="create-room" ${busy ? 'disabled' : ''}>
                    ${busy ? 'Connecting...' : '✨ Host New Room'}
                  </button>
                </div>

                <div class="gk-mp-card">
                  <div style="font-size:13.5px;font-weight:800;color:#ffd754;">JOIN A FRIEND'S ROOM</div>
                  ${
                    mode === 'lan_only'
                      ? `<div style="font-size:11.5px;color:#9cc2e8;">Uses Local LAN Server Host above (only RFC 1918 private LAN IPs allowed).</div>`
                      : ''
                  }
                  <div style="display:flex;gap:8px;">
                    <input class="gk-mp-input gk-mono" style="text-transform:uppercase;letter-spacing:0.15em;font-weight:800;" data-field="join-code" maxlength="6" value="${escapeHtml(joinCodeInput)}" placeholder="ROOM CODE" />
                    <input class="gk-mp-input" style="width:110px;" data-field="join-pin" maxlength="6" value="${escapeHtml(joinPinInput)}" placeholder="PIN (opt)" />
                  </div>
                  <button type="button" class="gk-btn gk-btn-amber" data-action="join-room" ${busy ? 'disabled' : ''}>
                    ${busy ? 'Joining...' : '🤝 Join Room'}
                  </button>
                </div>
              </div>

              ${renderScalingControls(draftConfig, true)}
            </div>
          `;

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:960px;">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">MULTIPLAYER LOBBY · SAME-NETWORK CO-OP</h2>
            <div class="gk-mono" style="font-size:11px;color:#9cc2e8;">
              Build Profile: ${escapeHtml(buildProfile)} · Mode: ${escapeHtml(mode)} ${room ? `· Ping ${multiplayerClient.getPingMs()}ms` : ''}
            </div>
          </div>
          <button type="button" class="gk-btn gk-btn-sm" data-action="close-modal">Close (ESC)</button>
        </div>
        <div class="gk-modal-body" style="display:flex;flex-direction:column;gap:10px;">
          <div class="gk-mp-mode-bar">
            ${modeOptions
              .map((opt) => {
                const allowed = allowedModes.includes(opt.id);
                const active = mode === opt.id;
                const cls = active
                  ? opt.id === 'offline'
                    ? 'offline-active'
                    : 'active'
                  : '';
                return `
                  <button type="button" class="gk-mp-mode-pill ${cls}" data-net-mode="${opt.id}" ${allowed ? '' : 'disabled'}>
                    <div style="font-size:12.5px;font-weight:800;">${opt.title}</div>
                    <div style="font-size:11px;opacity:0.84;margin-top:2px;">${opt.sub}</div>
                  </button>
                `;
              })
              .join('')}
          </div>

          ${err ? `<div class="gk-mp-banner-err" data-testid="mp-error">${escapeHtml(err.message)}</div>` : ''}
          ${statusNotice ? `<div class="gk-mp-banner-info">${escapeHtml(statusNotice)}</div>` : ''}

          ${bodyHtml}
        </div>
      </div>
    `;

    // Wire events
    backdrop.querySelectorAll('[data-action="close-modal"]').forEach((el) => {
      el.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        close();
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-net-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.netMode as RuntimeNetworkMode;
        if (next) {
          soundManager.playSfx('ui_click');
          statusNotice = '';
          multiplayerClient.setRuntimeMode(next);
          render();
        }
      });
    });

    const applyConfigPatch = (patch: Partial<MultiplayerRoomConfig>) => {
      if (room && isHost) {
        multiplayerClient.updateRoomConfig(patch);
      } else {
        draftConfig = normalizeMultiplayerConfig(patch, draftConfig);
        render();
      }
    };

    backdrop.querySelectorAll<HTMLButtonElement>('[data-mp-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.mpPreset as Exclude<MultiplayerDifficultyPresetId, 'custom'>;
        if (!pid) return;
        soundManager.playSfx('ui_click');
        const next = applyMultiplayerPreset(activeCfg, pid);
        applyConfigPatch(next);
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-mp-maxp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = Number(btn.dataset.mpMaxp) as 2 | 3 | 4;
        if (n === 2 || n === 3 || n === 4) {
          soundManager.playSfx('ui_click');
          applyConfigPatch({ maxPlayers: n });
        }
      });
    });

    backdrop.querySelector('[data-action="toggle-custom-scaling"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      customOpen = !customOpen;
      render();
    });

    backdrop.querySelectorAll<HTMLInputElement>('[data-mp-range]').forEach((input) => {
      input.addEventListener('change', () => {
        const key = input.dataset.mpRange;
        const val = Number(input.value);
        if (key === 'hpPerExtraPlayer') applyConfigPatch({ hpPerExtraPlayer: val / 100 });
        if (key === 'atkPerExtraPlayer') applyConfigPatch({ atkPerExtraPlayer: val / 100 });
        if (key === 'enemyTempoScale') applyConfigPatch({ enemyTempoScale: val / 100 });
        if (key === 'rewardBonusPct') applyConfigPatch({ rewardBonusPct: val });
      });
    });

    backdrop.querySelectorAll<HTMLSelectElement>('[data-mp-select]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const key = sel.dataset.mpSelect;
        if (key === 'enemyTempoMode') applyConfigPatch({ enemyTempoMode: sel.value as EnemyTempoMode });
        if (key === 'simultaneousEnemies') applyConfigPatch({ simultaneousEnemies: sel.value as SimultaneousEnemyPolicy });
        if (key === 'levelSyncMode') applyConfigPatch({ levelSyncMode: sel.value as LevelSyncMode });
        if (key === 'pvpLevelCap') applyConfigPatch({ pvpLevelCap: sel.value as PvpLevelCapMode });
        if (key === 'pvpWpmHandicap') applyConfigPatch({ pvpWpmHandicap: sel.value as PvpWpmHandicapMode });
        if (key === 'warpPolicy') applyConfigPatch({ warpPolicy: sel.value as WarpPolicy });
      });
    });

    backdrop.querySelector<HTMLInputElement>('[data-field="lan-host"]')?.addEventListener('input', (e) => {
      lanHostUrl = (e.target as HTMLInputElement).value;
    });
    backdrop.querySelector<HTMLInputElement>('[data-field="host-pin"]')?.addEventListener('input', (e) => {
      hostPinInput = (e.target as HTMLInputElement).value;
    });
    backdrop.querySelector<HTMLInputElement>('[data-field="join-code"]')?.addEventListener('input', (e) => {
      joinCodeInput = normalizeRoomCode((e.target as HTMLInputElement).value);
    });
    backdrop.querySelector<HTMLInputElement>('[data-field="join-pin"]')?.addEventListener('input', (e) => {
      joinPinInput = (e.target as HTMLInputElement).value;
    });

    backdrop.querySelector('[data-action="create-room"]')?.addEventListener('click', () => {
      if (!opts.save || busy) return;
      soundManager.playSfx('ui_click');
      busy = true;
      statusNotice = '';
      render();
      const wsUrl =
        mode === 'lan_only'
          ? multiplayerClient.getDefaultServerWsUrl('lan_only', lanHostUrl)
          : multiplayerClient.getDefaultServerWsUrl('same_network');
      void multiplayerClient
        .createRoom({
          save: opts.save,
          config: draftConfig,
          pin: hostPinInput.trim() || undefined,
          wsUrl,
        })
        .finally(() => {
          busy = false;
          if (!closed) render();
        });
    });

    backdrop.querySelector('[data-action="join-room"]')?.addEventListener('click', () => {
      if (!opts.save || busy) return;
      soundManager.playSfx('ui_click');
      busy = true;
      statusNotice = '';
      render();
      const wsUrl =
        mode === 'lan_only'
          ? multiplayerClient.getDefaultServerWsUrl('lan_only', lanHostUrl)
          : multiplayerClient.getDefaultServerWsUrl('same_network');
      void multiplayerClient
        .joinRoom({
          save: opts.save,
          roomCode: joinCodeInput,
          pin: joinPinInput.trim() || undefined,
          wsUrl,
        })
        .finally(() => {
          busy = false;
          if (!closed) render();
        });
    });

    backdrop.querySelector('[data-action="copy-code"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      const text = joinUrl || room?.roomCode || '';
      if (text && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(text);
        statusNotice = `Copied join link (${room?.roomCode}) to clipboard!`;
      } else {
        statusNotice = `Share code ${room?.roomCode} with friends on your Wi-Fi!`;
      }
      render();
    });

    backdrop.querySelector('[data-action="toggle-lock"]')?.addEventListener('click', () => {
      if (!room) return;
      soundManager.playSfx('ui_click');
      multiplayerClient.setRoomLocked(!room.locked);
    });

    backdrop.querySelector('[data-action="leave-room"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      multiplayerClient.disconnect();
      render();
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-action="kick-peer"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.pid;
        if (pid) multiplayerClient.kickPeer(pid);
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-peer-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.pid;
        const act = btn.dataset.peerAct as 'trade' | 'pvp' | 'warp';
        if (pid && act && opts.onInteractPeer) {
          soundManager.playSfx('ui_click');
          close();
          opts.onInteractPeer(pid, act);
        }
      });
    });

    backdrop.querySelector('[data-action="enter-overworld"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      close();
      opts.onEnterOverworld?.();
    });

    backdrop.querySelector('[data-action="start-coop-expedition"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      close();
      opts.onStartCoopExpedition?.();
    });

    backdrop.querySelector('[data-action="team-up-gym"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      close();
      opts.onTeamUpGym?.();
    });

    backdrop.querySelector('[data-action="start-dojo-sprint"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      close();
      opts.onStartDojoChallenge?.('sprint');
    });
  };

  const unsubState = multiplayerClient.onStateChanged(() => {
    if (!closed) render();
  });
  const unsubErr = multiplayerClient.onError(() => {
    if (!closed) render();
  });

  render();

  return {
    close,
  };
}
