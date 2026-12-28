import Phaser from 'phaser';
import type {
  BiomeId,
  CharacterAnimAction,
  CharacterDirection,
} from '../types';
import {
  getCharacterTextureKey,
  loadCharacterAtlasLive,
  playCharacterAnim,
} from '../art/lpcCharacter';
import {
  SPRITE_ORIGIN_X,
  SPRITE_ORIGIN_Y,
  WORLD_SPRITE_SCALES,
} from '../world/mapMetrics';
import {
  QUICK_EMOTES,
  type EmoteBroadcastEvent,
  type OverworldPlayerPresence,
  type OverworldViewMode,
  type PlayerActivityStatus,
  type QuickEmoteId,
  type RoomPeerSummary,
  type TradeSessionSnapshot,
  type DojoChallengeSnapshot,
} from './types';
import {
  multiplayerClient,
  type CoopInviteEvent,
  type PartyInviteEvent,
  type PvpInviteEvent,
} from './multiplayerClient';
import { formatScalingSummary } from '../data/multiplayerScaling';
import { soundManager } from '../audio/soundManager';

interface RemoteActorVisual {
  peerId: string;
  presetId: string;
  name: string;
  isHost: boolean;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  dir: CharacterDirection;
  anim: CharacterAnimAction;
  status: PlayerActivityStatus;
  activeBattleId: string | null;
  activeBattleLabel: string | null;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  nameText: Phaser.GameObjects.Text;
  statusText: Phaser.GameObjects.Text;
  emoteText: Phaser.GameObjects.Text;
  emoteExpiresAt: number;
  hasLpc: boolean;
  loadingLpc: boolean;
}

export interface LocalOverworldSnapshot {
  mapId: string;
  biome: BiomeId;
  viewMode: OverworldViewMode;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: CharacterDirection;
  anim: CharacterAnimAction;
  status: PlayerActivityStatus;
}

export interface NearbyRemotePeerHit {
  peerId: string;
  name: string;
  status: PlayerActivityStatus;
  activeBattleId: string | null;
  activeBattleLabel: string | null;
  distance: number;
}

export interface OverworldMultiplayerCallbacks {
  scene: Phaser.Scene;
  getLocalState: () => LocalOverworldSnapshot;
  onOpenLobby: () => void;
  onWarpToMap: (mapId: string, biome: BiomeId, viewMode: OverworldViewMode) => void;
  onPeerInteractMenu: (peer: RoomPeerSummary) => void;
  onJoinCoopBattle: (battleId: string, label: string, biomeId: BiomeId) => void;
  onTradeSessionUpdate: (session: TradeSessionSnapshot) => void;
  onAcceptPvpInvite: (invite: PvpInviteEvent) => void;
  onJoinDojoChallenge: (challenge: DojoChallengeSnapshot) => void;
  onJoinCoopExpedition: () => void;
}

interface PendingBanner {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  acceptLabel: string;
  onAccept: () => void;
  onDecline?: () => void;
  expiresAt: number;
}

const PRESENCE_INTERVAL_MS = 66; // ~15 Hz
const SNAP_TELEPORT_DIST = 280;

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statusPillLabel(status: PlayerActivityStatus, battleLabel?: string | null): string {
  switch (status) {
    case 'in_battle':
      return `⚔️ ${battleLabel ? battleLabel.slice(0, 18) : 'In Battle'} (Join!)`;
    case 'in_pvp':
      return '⚔️ PvP Clash';
    case 'trading':
      return '🔄 Trading';
    case 'in_gym':
      return '🏆 Inside Gym';
    case 'in_dojo':
      return '🏠 In Dojo';
    case 'in_expedition':
      return '♛ Expedition';
    case 'party_ready':
      return '✨ Party Ready';
    default:
      return '';
  }
}

export class OverworldMultiplayerController {
  private readonly cb: OverworldMultiplayerCallbacks;
  private readonly actors = new Map<string, RemoteActorVisual>();
  private readonly unsubs: Array<() => void> = [];
  private dockEl: HTMLDivElement | null = null;
  private bannerHostEl: HTMLDivElement | null = null;
  private banners: PendingBanner[] = [];
  private lastSendAt = 0;
  private lastSentKey = '';
  private destroyed = false;

  constructor(cb: OverworldMultiplayerCallbacks) {
    this.cb = cb;
    this.ensureDockStyles();
    this.mountDock();
    this.subscribe();
    this.syncActorsFromPresences(multiplayerClient.getPeerPresences());
    this.refreshDock();
  }

  private ensureDockStyles(): void {
    if (typeof document === 'undefined' || document.getElementById('gk-mp-ow-css')) return;
    const style = document.createElement('style');
    style.id = 'gk-mp-ow-css';
    style.textContent = `
      .gk-mp-ow-dock {
        position: absolute;
        bottom: calc(12px + var(--gk-safe-bottom, 0px));
        right: 12px;
        z-index: 38;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
        pointer-events: none;
        max-width: 440px;
      }
      .gk-mp-ow-banners {
        position: fixed;
        top: calc(68px + var(--gk-safe-top, 0px));
        right: 14px;
        z-index: 75;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
        pointer-events: none;
        max-width: min(390px, 90vw);
      }
      .gk-mp-ow-bar {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        justify-content: flex-end;
        background: rgba(14, 24, 38, 0.92);
        border: 1.5px solid rgba(99, 216, 255, 0.55);
        border-radius: 12px;
        padding: 4px 9px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
        font-family: system-ui, -apple-system, sans-serif;
        color: #e6f6ff;
        font-size: 11px;
      }
      .gk-mp-emote-btn {
        border: 1px solid rgba(120, 175, 225, 0.35);
        background: rgba(20, 35, 54, 0.9);
        color: #fff;
        border-radius: 6px;
        padding: 2px 6px;
        font-size: 12px;
        cursor: pointer;
        line-height: 1.2;
      }
      .gk-mp-emote-btn:hover {
        border-color: #ffd754;
        background: rgba(54, 46, 22, 0.9);
      }
      .gk-mp-banner-stack {
        pointer-events: auto;
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: min(390px, 90vw);
      }
      .gk-mp-invite-card {
        background: rgba(13, 22, 35, 0.95);
        border: 2px solid #63d8ff;
        border-radius: 10px;
        padding: 8px 11px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
        color: #f0f8ff;
        font-size: 12px;
      }
    `;
    document.head.appendChild(style);
  }

  private mountDock(): void {
    if (typeof document === 'undefined') return;
    const root = document.getElementById('hud-overlay-root') ?? document.body;
    this.dockEl = document.createElement('div');
    this.dockEl.className = 'gk-mp-ow-dock';
    this.dockEl.dataset.testid = 'mp-overworld-dock';
    root.appendChild(this.dockEl);

    this.bannerHostEl = document.createElement('div');
    this.bannerHostEl.className = 'gk-mp-ow-banners';
    this.bannerHostEl.dataset.testid = 'mp-overworld-banners';
    document.body.appendChild(this.bannerHostEl);
  }

  private subscribe(): void {
    this.unsubs.push(
      multiplayerClient.onStateChanged(() => {
        if (this.destroyed) return;
        this.syncActorsFromPresences(multiplayerClient.getPeerPresences());
        this.refreshDock();
      }),
      multiplayerClient.onPresencesChanged((peers) => {
        if (this.destroyed) return;
        this.syncActorsFromPresences(peers);
      }),
      multiplayerClient.onEmote((evt) => {
        if (this.destroyed) return;
        this.handleEmoteEvent(evt);
      }),
      multiplayerClient.onPartyInvite((inv) => {
        if (this.destroyed) return;
        this.pushPartyInviteBanner(inv);
      }),
      multiplayerClient.onCoopInvite((inv) => {
        if (this.destroyed) return;
        this.pushCoopInviteBanner(inv);
      }),
      multiplayerClient.onTradeUpdate((session) => {
        if (this.destroyed) return;
        const selfId = multiplayerClient.getSelfPeerId();
        if (session.phase === 'invited' && session.partnerPeerId === selfId) {
          const from = session.participants[session.initiatorPeerId];
          this.pushBanner({
            id: `trade_${session.tradeId}`,
            title: `🔄 Trade Request from ${from?.peerName ?? 'Friend'}`,
            subtitle: 'Inspect monsters side-by-side with crash-safe 2-step confirmation.',
            accent: '#ffd754',
            acceptLabel: 'Open Trade',
            onAccept: () => {
              multiplayerClient.respondTrade(session.tradeId, true);
              this.cb.onTradeSessionUpdate(session);
            },
            onDecline: () => {
              multiplayerClient.respondTrade(session.tradeId, false);
            },
            expiresAt: Date.now() + 25_000,
          });
        } else {
          this.cb.onTradeSessionUpdate(session);
        }
      }),
      multiplayerClient.onPvpInvite((inv) => {
        if (this.destroyed) return;
        this.pushBanner({
          id: `pvp_${inv.inviteId}`,
          title: `⚔️ PvP Clash from ${inv.fromPeerName}`,
          subtitle: `Real-time Typing Duel (${inv.config.levelCap} · ${inv.config.wpmHandicap === 'relative_avg' ? 'Fair WPM' : 'Raw WPM'})`,
          accent: '#f87171',
          acceptLabel: 'Accept Duel',
          onAccept: () => this.cb.onAcceptPvpInvite(inv),
          onDecline: () => multiplayerClient.respondPvp(inv.inviteId, false),
          expiresAt: Date.now() + 25_000,
        });
      }),
      multiplayerClient.onDojoChallengeUpdate((ch) => {
        if (this.destroyed) return;
        const selfId = multiplayerClient.getSelfPeerId();
        if (ch.phase === 'lobby' && selfId && !ch.runners.some((r) => r.peerId === selfId)) {
          this.pushBanner({
            id: `dojo_${ch.challengeId}`,
            title: `🏁 Dojo ${ch.kind === 'relay' ? 'Co-Op Relay' : 'Typing Sprint'}!`,
            subtitle: `${ch.runners[0]?.peerName ?? 'A friend'} opened a ${ch.kind} at the Scribe Dojo.`,
            accent: '#4ade80',
            acceptLabel: 'Join Dojo',
            onAccept: () => {
              multiplayerClient.joinDojoChallenge(ch.challengeId);
              this.cb.onJoinDojoChallenge(ch);
            },
            expiresAt: Date.now() + 25_000,
          });
        }
      }),
      multiplayerClient.onExpeditionUpdate((exp) => {
        if (this.destroyed) return;
        const selfId = multiplayerClient.getSelfPeerId();
        if (exp.phase === 'voting' && exp.hostPeerId !== selfId) {
          this.pushBanner({
            id: `exp_${exp.expeditionId}`,
            title: '♛ Co-Op Roguelite Expedition Started!',
            subtitle: 'Join your party on the Trail Map to vote on nodes together.',
            accent: '#a78bfa',
            acceptLabel: 'Join Trail',
            onAccept: () => this.cb.onJoinCoopExpedition(),
            expiresAt: Date.now() + 25_000,
          });
        }
      })
    );
  }

  private pushBanner(banner: PendingBanner): void {
    soundManager.playSfx('ui_click');
    this.banners = this.banners.filter((b) => b.id !== banner.id);
    this.banners.push(banner);
    if (this.banners.length > 3) this.banners.shift();
    this.refreshDock();
  }

  private pushPartyInviteBanner(inv: PartyInviteEvent): void {
    this.pushBanner({
      id: `party_${inv.fromPeerId}`,
      title: `🧭 ${inv.fromPeerName} invited you!`,
      subtitle: `${inv.message} (${inv.mapId})`,
      accent: '#63d8ff',
      acceptLabel: 'Warp Over',
      onAccept: () => this.cb.onWarpToMap(inv.mapId, inv.biome, inv.viewMode),
      expiresAt: Date.now() + 20_000,
    });
  }

  private pushCoopInviteBanner(inv: CoopInviteEvent): void {
    this.pushBanner({
      id: `coop_${inv.battleId}`,
      title: `⚔️ Team Up with ${inv.fromPeerName}!`,
      subtitle: `${inv.label} — Drop in now for scaled co-op rewards!`,
      accent: '#ffd754',
      acceptLabel: 'Join Battle!',
      onAccept: () => this.cb.onJoinCoopBattle(inv.battleId, inv.label, inv.biomeId),
      expiresAt: Date.now() + 30_000,
    });
  }

  private refreshDock(): void {
    if (!this.dockEl || this.destroyed) return;
    const room = multiplayerClient.getRoom();
    if (!room) {
      this.dockEl.innerHTML = '';
      if (this.bannerHostEl) this.bannerHostEl.innerHTML = '';
      return;
    }

    const now = Date.now();
    this.banners = this.banners.filter((b) => b.expiresAt > now);
    const scalingText = formatScalingSummary(room.peers.length, room.config);

    const emotesHtml = QUICK_EMOTES.map(
      (e) =>
        `<button type="button" class="gk-mp-emote-btn" data-mp-emote="${e.id}" title="[${e.hotkey}] ${escapeHtml(e.label)}">${e.icon}</button>`
    ).join('');

    const bannersHtml =
      this.banners.length > 0
        ? `<div class="gk-mp-banner-stack">
            ${this.banners
              .map(
                (b) => `
                <div class="gk-mp-invite-card" style="border-color:${b.accent};" data-banner-id="${escapeHtml(b.id)}">
                  <div style="min-width:0;">
                    <div style="font-weight:800;color:${b.accent};">${escapeHtml(b.title)}</div>
                    <div style="font-size:11px;color:#cde0f4;">${escapeHtml(b.subtitle)}</div>
                  </div>
                  <div style="display:flex;gap:5px;flex-shrink:0;">
                    <button type="button" class="gk-btn gk-btn-sm gk-btn-primary" data-banner-accept="${escapeHtml(b.id)}">${escapeHtml(b.acceptLabel)}</button>
                    <button type="button" class="gk-btn gk-btn-sm" data-banner-dismiss="${escapeHtml(b.id)}">✕</button>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>`
        : '';

    this.dockEl.innerHTML = `
      <div class="gk-mp-ow-bar">
        <button type="button" class="gk-btn gk-btn-sm" style="border-color:#63d8ff;padding:2px 8px;font-size:11px;" data-action="mp-open-lobby">
          🌐 ${escapeHtml(room.roomCode)} · ${room.peers.length}/${room.config.maxPlayers}P
        </button>
        <span class="gk-mono" style="font-size:10.5px;color:#93d8ff;">${escapeHtml(scalingText)}</span>
        <span style="display:inline-flex;gap:3px;">${emotesHtml}</span>
      </div>
    `;

    if (this.bannerHostEl) {
      this.bannerHostEl.innerHTML = bannersHtml;
    }

    this.dockEl.querySelector('[data-action="mp-open-lobby"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      this.cb.onOpenLobby();
    });

    this.dockEl.querySelectorAll<HTMLButtonElement>('[data-mp-emote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const eid = btn.dataset.mpEmote as QuickEmoteId;
        if (eid) this.triggerEmote(eid);
      });
    });

    this.bannerHostEl?.querySelectorAll<HTMLButtonElement>('[data-banner-accept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.bannerAccept;
        const found = this.banners.find((b) => b.id === id);
        this.banners = this.banners.filter((b) => b.id !== id);
        this.refreshDock();
        found?.onAccept();
      });
    });

    this.bannerHostEl?.querySelectorAll<HTMLButtonElement>('[data-banner-dismiss]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.bannerDismiss;
        const found = this.banners.find((b) => b.id === id);
        this.banners = this.banners.filter((b) => b.id !== id);
        this.refreshDock();
        found?.onDecline?.();
      });
    });
  }

  triggerEmote(emoteId: QuickEmoteId): void {
    if (!multiplayerClient.isInRoom()) return;
    const local = this.cb.getLocalState();
    soundManager.playSfx('ui_click');
    multiplayerClient.sendEmote(emoteId, local.mapId, local.viewMode);
  }

  private handleEmoteEvent(evt: EmoteBroadcastEvent): void {
    const def = QUICK_EMOTES.find((e) => e.id === evt.emoteId);
    if (!def) return;
    const actor = this.actors.get(evt.peerId);
    if (actor) {
      actor.emoteText.setText(`${def.icon} ${def.label}`);
      actor.emoteText.setVisible(true);
      actor.emoteExpiresAt = Date.now() + 3400;
    }
  }

  private createRemoteActor(
    presence: OverworldPlayerPresence,
    summary?: RoomPeerSummary
  ): RemoteActorVisual {
    const scene = this.cb.scene;
    const presetId = summary?.appearance?.presetId || 'boy_cobalt';
    const name = summary?.name || 'Scribe';
    const isHost = Boolean(summary?.isHost);
    const texKey = getCharacterTextureKey(presetId);
    const hasLpc = scene.textures.exists(texKey);

    const shadow = scene.add
      .ellipse(presence.x, presence.y + 2, 34, 14, 0x0b121c, 0.38)
      .setDepth(presence.y - 1);

    const fallbackKey = hasLpc
      ? texKey
      : scene.textures.exists('player_placeholder')
        ? 'player_placeholder'
        : '__DEFAULT';

    const sprite = scene.add
      .sprite(presence.x, presence.y, fallbackKey)
      .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
      .setScale(WORLD_SPRITE_SCALES.playerTrainer)
      .setDepth(presence.y)
      .setInteractive({ useHandCursor: true });

    sprite.on('pointerdown', () => {
      const room = multiplayerClient.getRoom();
      const latest = room?.peers.find((p) => p.peerId === presence.peerId);
      if (latest) this.cb.onPeerInteractMenu(latest);
    });

    const nameText = scene.add
      .text(presence.x, presence.y - 68, `${isHost ? '👑 ' : ''}${name}`, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: isHost ? '#ffe382' : '#d8f4ff',
        backgroundColor: 'rgba(10,18,28,0.78)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(presence.y + 40);

    const statusLabel = statusPillLabel(presence.status, presence.activeBattleLabel);
    const statusText = scene.add
      .text(presence.x, presence.y - 86, statusLabel, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#ffe082',
        backgroundColor: 'rgba(62,28,16,0.88)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setVisible(statusLabel.length > 0)
      .setDepth(presence.y + 42);

    const emoteText = scene.add
      .text(presence.x, presence.y - 106, '', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#0e1726',
        backgroundColor: '#fff6d6',
        padding: { x: 7, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setVisible(false)
      .setDepth(presence.y + 45);

    const actor: RemoteActorVisual = {
      peerId: presence.peerId,
      presetId,
      name,
      isHost,
      x: presence.x,
      y: presence.y,
      targetX: presence.x,
      targetY: presence.y,
      dir: presence.dir,
      anim: presence.anim,
      status: presence.status,
      activeBattleId: presence.activeBattleId ?? null,
      activeBattleLabel: presence.activeBattleLabel ?? null,
      sprite,
      shadow,
      nameText,
      statusText,
      emoteText,
      emoteExpiresAt: 0,
      hasLpc,
      loadingLpc: false,
    };

    if (hasLpc) {
      playCharacterAnim(sprite, scene, presetId, presence.anim, presence.dir);
    } else {
      actor.loadingLpc = true;
      loadCharacterAtlasLive(scene, presetId, () => {
        actor.loadingLpc = false;
        if (this.destroyed || !actor.sprite.active) return;
        actor.hasLpc = true;
        playCharacterAnim(actor.sprite, scene, actor.presetId, actor.anim, actor.dir);
      });
    }

    return actor;
  }

  private destroyActor(peerId: string): void {
    const actor = this.actors.get(peerId);
    if (!actor) return;
    actor.sprite.destroy();
    actor.shadow.destroy();
    actor.nameText.destroy();
    actor.statusText.destroy();
    actor.emoteText.destroy();
    this.actors.delete(peerId);
  }

  clearActors(): void {
    for (const id of Array.from(this.actors.keys())) {
      this.destroyActor(id);
    }
  }

  syncActorsFromPresences(presences: OverworldPlayerPresence[]): void {
    if (this.destroyed) return;
    const room = multiplayerClient.getRoom();
    const selfId = multiplayerClient.getSelfPeerId();
    if (!room) {
      this.clearActors();
      return;
    }

    const local = this.cb.getLocalState();
    const visiblePeerIds = new Set<string>();

    for (const p of presences) {
      if (p.peerId === selfId) continue;
      if (p.mapId !== local.mapId || p.viewMode !== local.viewMode) continue;
      visiblePeerIds.add(p.peerId);
      const summary = room.peers.find((peer) => peer.peerId === p.peerId);
      let actor = this.actors.get(p.peerId);
      if (!actor) {
        actor = this.createRemoteActor(p, summary);
        this.actors.set(p.peerId, actor);
      } else {
        actor.targetX = p.x;
        actor.targetY = p.y;
        actor.dir = p.dir;
        actor.anim = p.anim;
        actor.status = p.status;
        actor.activeBattleId = p.activeBattleId ?? null;
        actor.activeBattleLabel = p.activeBattleLabel ?? null;
        if (summary) {
          actor.name = summary.name;
          actor.isHost = summary.isHost;
          actor.nameText.setText(`${actor.isHost ? '👑 ' : ''}${actor.name}`);
        }
        const stLabel = statusPillLabel(actor.status, actor.activeBattleLabel);
        actor.statusText.setText(stLabel).setVisible(stLabel.length > 0);
        if (actor.hasLpc && actor.sprite.active) {
          playCharacterAnim(actor.sprite, this.cb.scene, actor.presetId, actor.anim, actor.dir);
        }
      }
    }

    for (const existingId of Array.from(this.actors.keys())) {
      if (!visiblePeerIds.has(existingId)) {
        this.destroyActor(existingId);
      }
    }
  }

  findNearestRemotePeer(px: number, py: number, maxDist = 92): NearbyRemotePeerHit | null {
    let best: NearbyRemotePeerHit | null = null;
    for (const actor of this.actors.values()) {
      const d = Math.hypot(actor.x - px, actor.y - py);
      if (d <= maxDist && (!best || d < best.distance)) {
        best = {
          peerId: actor.peerId,
          name: actor.name,
          status: actor.status,
          activeBattleId: actor.activeBattleId,
          activeBattleLabel: actor.activeBattleLabel,
          distance: d,
        };
      }
    }
    return best;
  }

  /**
   * Called every frame from OverworldScene.update(time, delta).
   * Interpolates remote avatars smoothly at 60 FPS and broadcasts local presence at 15 Hz.
   */
  update(nowMs: number, dtSec: number): void {
    if (this.destroyed || !multiplayerClient.isInRoom()) return;

    // 1. Interpolate remote players
    const blend = 1 - Math.exp(-14 * Math.min(0.05, dtSec));
    const wallNow = Date.now();
    for (const actor of this.actors.values()) {
      const dx = actor.targetX - actor.x;
      const dy = actor.targetY - actor.y;
      const dist = Math.hypot(dx, dy);
      if (dist > SNAP_TELEPORT_DIST) {
        actor.x = actor.targetX;
        actor.y = actor.targetY;
      } else if (dist > 0.4) {
        actor.x += dx * blend;
        actor.y += dy * blend;
      }

      actor.sprite.setPosition(actor.x, actor.y).setDepth(actor.y);
      actor.shadow.setPosition(actor.x, actor.y + 2).setDepth(actor.y - 1);
      actor.nameText.setPosition(actor.x, actor.y - 68).setDepth(actor.y + 40);
      actor.statusText.setPosition(actor.x, actor.y - 86).setDepth(actor.y + 42);
      if (actor.emoteText.visible) {
        actor.emoteText.setPosition(actor.x, actor.y - 106).setDepth(actor.y + 45);
        if (wallNow >= actor.emoteExpiresAt) {
          actor.emoteText.setVisible(false);
        }
      }
    }

    // 2. Throttled 15 Hz presence broadcast
    if (nowMs - this.lastSendAt >= PRESENCE_INTERVAL_MS) {
      const local = this.cb.getLocalState();
      const key = `${local.mapId}|${local.viewMode}|${Math.round(local.x)}|${Math.round(local.y)}|${local.dir}|${local.anim}|${local.status}`;
      if (key !== this.lastSentKey || nowMs - this.lastSendAt >= 1500) {
        this.lastSendAt = nowMs;
        this.lastSentKey = key;
        multiplayerClient.sendPresence({
          mapId: local.mapId,
          biome: local.biome,
          viewMode: local.viewMode,
          x: Math.round(local.x),
          y: Math.round(local.y),
          vx: Math.round(local.vx),
          vy: Math.round(local.vy),
          dir: local.dir,
          anim: local.anim,
          status: local.status,
        });
      }
    }

    // 3. Expire stale invite banners lazily
    if (this.banners.length > 0 && this.banners.some((b) => b.expiresAt <= wallNow)) {
      this.refreshDock();
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const u of this.unsubs) u();
    this.unsubs.length = 0;
    this.clearActors();
    if (this.dockEl) {
      this.dockEl.remove();
      this.dockEl = null;
    }
    if (this.bannerHostEl) {
      this.bannerHostEl.remove();
      this.bannerHostEl = null;
    }
  }
}
