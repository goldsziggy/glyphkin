import Phaser from 'phaser';
import type {
  BattleInitPayload,
  BattleResult,
  PlayerSaveData,
} from '../types';
import { contentRegistry } from '../data/registry';
import { BIOME_WORD_PACK_MAP } from '../data/biomes';
import { createNewSave, saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { ensureMonsterTexture, getMonsterTextureKey } from '../art/fallbackGuard';
import { emitMilestone } from '../api/hostBus';
import {
  BOSS_GATE_POINT,
  BOSS_LEVEL,
  BOSS_MONSTER_ID,
  BRIDGE_RECT,
  CREEK_CENTERLINE,
  DIRT_TRAILS,
  DOJO_CENTER,
  DOJO_INTERACT_POINT,
  KEYCAP_STONES,
  MEADOW_FENCES,
  MEADOW_FLOWERS,
  MEADOW_ROCKS,
  MEADOW_TALL_GRASS,
  MEADOW_TREES,
  SIGNPOST_POS,
  WORLD_H,
  WORLD_W,
  canChallengeBoss,
  getBossGateProgress,
  isOnHardPath,
  isPositionBlocked,
  pickRoamingSpawns,
  resolveMovement,
  type Point2D,
  type RoamingSpawnSpec,
} from '../world/meadowMap';
import {
  ensureOverlayStyles,
  openDojoDialog,
  openPauseOverlay,
  openPostBattleSummary,
  type OverlayHandle,
  type PauseTabId,
} from '../ui/Overlays';

export interface OverworldInitData {
  battleResult?: BattleResult;
  defeatedRoamingUid?: string;
}

interface RoamingEntity {
  spec: RoamingSpawnSpec;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  labelBg: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  alertGroup: Phaser.GameObjects.Container;
  x: number;
  y: number;
  alerted: boolean;
  alertCooldownMs: number;
  hopPhase: number;
  facingLeft: boolean;
}

const RESPAWN_COOLDOWN_MS = 25000;
const defeatedCooldowns = new Map<string, number>();

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hpColor(ratio: number): string {
  if (ratio > 0.5) return '#42c95c';
  if (ratio > 0.25) return '#f7b538';
  return '#e54b4b';
}

function ensureOverworldStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined') return;
  if (document.getElementById('gk-overworld-css')) return;

  const style = document.createElement('style');
  style.id = 'gk-overworld-css';
  style.textContent = `
    .gk-ow-hud {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 25;
    }
    .gk-ow-topleft {
      position: absolute;
      top: 14px;
      left: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .gk-biome-pill {
      padding: 8px 16px;
      font-size: 16px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: var(--gk-ivory);
      text-shadow: 0 2px 0 var(--gk-charcoal);
    }
    .gk-seal-pill {
      padding: 7px 12px;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #ffe382;
      border-color: #ffd454 !important;
      background: linear-gradient(180deg, #5e4214 0%, #3d2a0b 100%) !important;
    }
    .gk-ow-topright {
      position: absolute;
      top: 14px;
      right: 14px;
      padding: 7px 11px;
      display: flex;
      align-items: center;
      gap: 10px;
      pointer-events: auto;
    }
    .gk-party-strip {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .gk-party-mini {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      width: 44px;
    }
    .gk-party-slot-frame {
      width: 42px;
      height: 42px;
      border-radius: 5px;
      background: #141c27;
      border: 2px solid #556a84;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      position: relative;
    }
    .gk-party-slot-frame.lead {
      border-color: var(--gk-brass-light);
    }
    .gk-party-slot-frame img {
      width: 38px;
      height: 38px;
      image-rendering: pixelated;
      object-fit: contain;
    }
    .gk-mini-hp-bg {
      width: 42px;
      height: 5px;
      background: #0e141c;
      border: 1px solid #394a60;
      border-radius: 3px;
      overflow: hidden;
    }
    .gk-mini-hp-fill {
      height: 100%;
    }
    .gk-hud-divider {
      width: 2px;
      height: 44px;
      background: rgba(184, 138, 74, 0.45);
      border-radius: 1px;
    }
    .gk-lexidex-btn {
      background: transparent;
      border: 2px solid transparent;
      border-radius: 5px;
      padding: 4px 8px;
      color: var(--gk-ivory);
      cursor: pointer;
      text-align: center;
      transition: background 110ms ease, border-color 110ms ease;
    }
    .gk-lexidex-btn:hover {
      background: rgba(226, 184, 120, 0.14);
      border-color: var(--gk-brass-light);
    }
    .gk-ow-bottomleft {
      position: absolute;
      bottom: 14px;
      left: 14px;
      padding: 8px 14px;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.06em;
    }
    .gk-key-cluster {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .gk-key-row {
      display: inline-flex;
      gap: 2px;
    }
    .gk-keycap-xs {
      min-width: 19px;
      height: 18px;
      padding: 0 4px;
      font-size: 10px;
      border-bottom-width: 3px;
    }
    .gk-ow-prompt {
      position: absolute;
      bottom: 18px;
      left: 50%;
      transform: translateX(-50%);
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #fff6d6;
      border-color: var(--gk-emerald) !important;
      display: none;
      align-items: center;
      gap: 8px;
      white-space: nowrap;
      pointer-events: auto;
      cursor: pointer;
    }
    .gk-ow-toast {
      position: absolute;
      top: 76px;
      left: 50%;
      transform: translateX(-50%);
      padding: 9px 16px;
      font-size: 13px;
      font-weight: 700;
      color: #fff4d1;
      border-color: var(--gk-amber) !important;
      display: none;
      max-width: min(560px, 90vw);
      text-align: center;
    }
  `;
  document.head.appendChild(style);
}

export class OverworldScene extends Phaser.Scene {
  private initData: OverworldInitData = {};
  private save!: PlayerSaveData;

  private playerSprite!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private playerX = 420;
  private playerY = 430;
  private playerDir: 'down' | 'up' | 'left' | 'right' = 'down';
  private walkAnimTimer = 0;
  private walkFrame = 0;
  private footstepTimer = 0;
  private lastSavedPosX = 420;
  private lastSavedPosY = 430;

  private followerSprite!: Phaser.GameObjects.Sprite;
  private followerShadow!: Phaser.GameObjects.Ellipse;
  private trailPoints: Point2D[] = [];
  private followerX = 384;
  private followerY = 430;
  private followerFacingLeft = true;
  private pristineSparkleTimer = 0;

  private roamingEntities: RoamingEntity[] = [];
  private creekShimmerGfx!: Phaser.GameObjects.Graphics;
  private chimneyPuffs: Array<{ circle: Phaser.GameObjects.Arc; vx: number; vy: number; age: number; maxAge: number }> = [];
  private gateDynamicGfx!: Phaser.GameObjects.Graphics;
  private gateStatusText!: Phaser.GameObjects.Text;

  private pressedKeys = new Set<string>();
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  private keyupHandler: ((e: KeyboardEvent) => void) | null = null;
  private blurHandler: (() => void) | null = null;

  private hudEl: HTMLDivElement | null = null;
  private promptEl: HTMLDivElement | null = null;
  private toastEl: HTMLDivElement | null = null;
  private toastTimeout: number | null = null;

  private activeOverlay: OverlayHandle | null = null;
  private pauseMenuOpen = false;
  private transitioningToBattle = false;
  private spawnGraceMs = 1100;
  private nearbyContext: 'dojo' | 'boss_gate' | null = null;
  private unsubContent: (() => void) | null = null;
  private cleanedUp = false;

  constructor() {
    super('OverworldScene');
  }

  init(data?: OverworldInitData): void {
    this.initData = data ?? {};
  }

  preload(): void {
    // Load optional world textures silently if not already preloaded by BootScene
    if (!this.hasValidTexture('home_row_tiles')) {
      this.load.image('home_row_tiles', './assets/world/home_row_tiles.webp');
    }
    if (!this.hasValidTexture('scribe_dojo')) {
      this.load.image('scribe_dojo', './assets/world/scribe_dojo.webp');
    }

    // Ensure compiled atlases for active party & Home-Row Meadow wilds are queued if not preloaded yet
    const neededIds = new Set<string>(['gk_001', 'gk_004', 'gk_007', BOSS_MONSTER_ID]);
    for (const entry of contentRegistry.getBiomeSpawns('HomeRowMeadows')) {
      neededIds.add(entry.monsterId);
    }
    const save = gameRuntime.save ?? saveStore.getCachedSave();
    if (save) {
      for (const m of save.party) {
        neededIds.add(m.monsterId);
      }
    }

    for (const id of neededIds) {
      const def = contentRegistry.getMonster(id);
      if (!def?.mvp) continue;
      if (!this.hasValidTexture(id)) {
        this.load.atlas(id, `./assets/monsters/${id}.webp`, `./assets/monsters/${id}.json`);
      }
      const pristineKey = getMonsterTextureKey(id, true);
      if (!this.hasValidTexture(pristineKey)) {
        this.load.atlas(
          pristineKey,
          `./assets/monsters/${id}_pristine.webp`,
          `./assets/monsters/${id}_pristine.json`
        );
      }
    }
  }

  create(): void {
    this.cleanedUp = false;
    this.transitioningToBattle = false;
    this.pauseMenuOpen = false;
    this.activeOverlay = null;
    this.nearbyContext = null;
    this.spawnGraceMs = this.initData.battleResult ? 1400 : 800;

    gameRuntime.setScreen('overworld');
    ensureOverworldStyles();

    // Resolve active player save safely
    const existing = gameRuntime.save ?? saveStore.getCachedSave();
    if (existing && existing.party.length > 0) {
      this.save = existing;
    } else {
      const starter = contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
      this.save = createNewSave(starter);
      gameRuntime.setSave(this.save);
    }

    soundManager.setMuted(this.save.settings.muted);
    soundManager.setVolume(this.save.settings.masterVolume);
    void soundManager.playMusic('home_row_meadows');

    // Process incoming battle result before spawning entities so position & gate state are up to date
    let homeRowSealJustEarned = false;
    const battleResult = this.initData.battleResult;
    if (battleResult) {
      if (
        this.initData.defeatedRoamingUid &&
        (battleResult.outcome === 'won' || battleResult.outcome === 'caught')
      ) {
        defeatedCooldowns.set(this.initData.defeatedRoamingUid, Date.now() + RESPAWN_COOLDOWN_MS);
      }

      if (battleResult.outcome === 'lost') {
        for (const member of this.save.party) {
          member.currentHp = member.maxHp;
        }
        this.save.playerPosition = {
          biome: 'HomeRowMeadows',
          x: 420,
          y: 430,
        };
      }

      if (
        battleResult.isBoss &&
        (battleResult.outcome === 'won' || battleResult.outcome === 'caught')
      ) {
        if (!this.save.flags.homeRowSeal) {
          this.save.flags.homeRowSeal = true;
          homeRowSealJustEarned = true;
          emitMilestone('boss_defeated', {
            enemyId: battleResult.enemyId,
            enemyName: battleResult.enemyName,
            enemyLevel: battleResult.enemyLevel,
            homeRowSeal: true,
          });
        }
      }

      void saveStore.save(this.save);
    }

    // Initialize player position cleanly
    this.playerX = Phaser.Math.Clamp(this.save.playerPosition?.x ?? 420, 48, WORLD_W - 48);
    this.playerY = Phaser.Math.Clamp(this.save.playerPosition?.y ?? 430, 48, WORLD_H - 48);
    if (isPositionBlocked(this.playerX, this.playerY, 14)) {
      this.playerX = 420;
      this.playerY = 430;
    }
    this.lastSavedPosX = this.playerX;
    this.lastSavedPosY = this.playerY;

    // Build textures & lush 16-bit Home-Row Meadows world
    this.ensurePlayerSpriteSheet();
    this.buildMeadowGround();
    this.buildStaticWorldProps();
    this.buildDojoCottage();
    this.buildBossGate();
    this.buildPlayerAndFollower();
    this.refreshRoamingSpawns();

    // Camera setup with pixel rounding
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setRoundPixels(true);
    this.cameras.main.startFollow(this.playerSprite, true, 0.14, 0.14);

    // Mount HUD & keyboard handlers
    this.mountHud();
    this.installInputListeners();

    this.unsubContent = gameRuntime.onContentUpdated(() => {
      if (this.cleanedUp) return;
      this.refreshRoamingSpawns();
      this.refreshFollowerTexture();
      this.refreshHud();
      this.updateBossGateVisuals();
      this.showToast('World content updated live!');
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    // Show post-battle summary if returning from combat
    if (battleResult) {
      this.activeOverlay = openPostBattleSummary({
        result: battleResult,
        homeRowSealJustEarned,
        onDismiss: () => {
          this.activeOverlay = null;
          this.refreshHud();
          this.refreshFollowerTexture();
          this.updateBossGateVisuals();
        },
      });
    }
  }

  private hasValidTexture(key: string): boolean {
    if (!this.textures.exists(key)) return false;
    const tex = this.textures.get(key);
    return Boolean(tex && tex.key !== '__MISSING' && tex.source[0]?.width > 0);
  }

  private resolveMonsterFrame(texKey: string): string | undefined {
    const tex = this.textures.get(texKey);
    if (tex && tex.has('idle')) return 'idle';
    return undefined;
  }

  private ensurePlayerSpriteSheet(): void {
    const key = 'gk_scribe_player';
    if (this.textures.exists(key)) return;

    // 4 rows (down, up, left, right) x 3 columns (idle, stepL, stepR) of 32x32 pixel art
    const frameW = 32;
    const frameH = 32;
    const canvas = document.createElement('canvas');
    canvas.width = frameW * 3;
    canvas.height = frameH * 4;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dirs: Array<'down' | 'up' | 'left' | 'right'> = ['down', 'up', 'left', 'right'];
    const px = (ox: number, oy: number, x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, oy + y, w, h);
    };

    dirs.forEach((dir, row) => {
      for (let col = 0; col < 3; col++) {
        const ox = col * frameW;
        const oy = row * frameH;
        const bob = col === 0 ? 0 : -1;
        const leftLegOff = col === 1 ? -1 : col === 2 ? 1 : 0;
        const rightLegOff = col === 1 ? 1 : col === 2 ? -1 : 0;

        // Outline silhouette helper colors
        const outline = '#181e27';
        const capMain = '#377dc4';
        const capLight = '#5da4e8';
        const capDark = '#235387';
        const skin = '#f7cba2';
        const hair = '#523424';
        const tunic = '#2c68a6';
        const pack = '#9e6234';
        const packDark = '#6e401f';
        const pants = '#2c3d52';
        const shoe = '#3e2b20';

        // Boots & legs
        px(ox, oy, 11, 25 + leftLegOff, 4, 4, outline);
        px(ox, oy, 12, 26 + leftLegOff, 2, 2, shoe);
        px(ox, oy, 17, 25 + rightLegOff, 4, 4, outline);
        px(ox, oy, 18, 26 + rightLegOff, 2, 2, shoe);

        // Pants
        px(ox, oy, 11, 22 + bob, 10, 4, outline);
        px(ox, oy, 12, 23 + bob, 8, 2, pants);

        // Backpack (visible from up, left, right)
        if (dir === 'up') {
          px(ox, oy, 10, 14 + bob, 12, 9, outline);
          px(ox, oy, 11, 15 + bob, 10, 7, pack);
          px(ox, oy, 11, 19 + bob, 10, 2, packDark);
        } else if (dir === 'left') {
          px(ox, oy, 19, 14 + bob, 5, 8, outline);
          px(ox, oy, 20, 15 + bob, 3, 6, pack);
        } else if (dir === 'right') {
          px(ox, oy, 8, 14 + bob, 5, 8, outline);
          px(ox, oy, 9, 15 + bob, 3, 6, pack);
        }

        // Torso / tunic
        px(ox, oy, 10, 14 + bob, 12, 9, outline);
        px(ox, oy, 11, 15 + bob, 10, 7, tunic);
        // Collar / strap highlight
        px(ox, oy, 14, 15 + bob, 4, 2, '#d9eefc');
        if (dir === 'down') {
          px(ox, oy, 11, 16 + bob, 2, 5, pack);
          px(ox, oy, 19, 16 + bob, 2, 5, pack);
        }

        // Arms
        const armSwingL = col === 1 ? 1 : col === 2 ? -1 : 0;
        const armSwingR = -armSwingL;
        px(ox, oy, 8, 15 + bob + armSwingL, 3, 6, outline);
        px(ox, oy, 9, 16 + bob + armSwingL, 1, 4, skin);
        px(ox, oy, 21, 15 + bob + armSwingR, 3, 6, outline);
        px(ox, oy, 22, 16 + bob + armSwingR, 1, 4, skin);

        // Head
        px(ox, oy, 9, 5 + bob, 14, 10, outline);
        px(ox, oy, 10, 6 + bob, 12, 8, dir === 'up' ? hair : skin);

        if (dir === 'down') {
          // Eyes & hair tufts
          px(ox, oy, 10, 6 + bob, 12, 2, hair);
          px(ox, oy, 12, 10 + bob, 2, 2, '#181e27');
          px(ox, oy, 18, 10 + bob, 2, 2, '#181e27');
        } else if (dir === 'left') {
          px(ox, oy, 15, 7 + bob, 7, 6, hair);
          px(ox, oy, 11, 10 + bob, 2, 2, '#181e27');
        } else if (dir === 'right') {
          px(ox, oy, 10, 7 + bob, 7, 6, hair);
          px(ox, oy, 19, 10 + bob, 2, 2, '#181e27');
        }

        // Scribe adventurer blue cap
        px(ox, oy, 8, 3 + bob, 16, 5, outline);
        px(ox, oy, 9, 4 + bob, 14, 3, capMain);
        px(ox, oy, 11, 4 + bob, 9, 1, capLight);
        // Visor direction
        if (dir === 'down') {
          px(ox, oy, 9, 7 + bob, 14, 2, capDark);
        } else if (dir === 'left') {
          px(ox, oy, 6, 6 + bob, 6, 2, capDark);
        } else if (dir === 'right') {
          px(ox, oy, 20, 6 + bob, 6, 2, capDark);
        } else {
          px(ox, oy, 10, 6 + bob, 12, 2, capDark);
        }
      }
    });

    const tex = this.textures.addCanvas(key, canvas);
    if (tex) {
      dirs.forEach((dir, row) => {
        for (let col = 0; col < 3; col++) {
          tex.add(`${dir}_${col}`, 0, col * frameW, row * frameH, frameW, frameH);
        }
      });
    }
  }

  /**
   * Renders the sunlit 16-bit meadow ground, dirt trails, keycap stepping stones,
   * creek bed, bridge base, tall grass, and wildflowers onto a cached 1600x1040 texture.
   */
  private buildMeadowGround(): void {
    const texKey = 'gk_meadow_ground_baked';
    if (this.textures.exists(texKey)) {
      this.textures.remove(texKey);
    }

    const canvas = document.createElement('canvas');
    canvas.width = WORLD_W;
    canvas.height = WORLD_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Base warm sunlit meadow grass
    ctx.fillStyle = '#75ae41';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Subtle sunlit meadow dappling (deterministic pseudo-random so map stays cohesive)
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Blend subtle home_row_tiles.webp texture if present
    if (this.hasValidTexture('home_row_tiles')) {
      const src = this.textures.get('home_row_tiles').getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      if (src && (src as HTMLImageElement).width > 0) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        const tileW = Math.min(256, (src as HTMLImageElement).width || 128);
        const tileH = Math.min(256, (src as HTMLImageElement).height || 128);
        for (let y = 0; y < WORLD_H; y += tileH) {
          for (let x = 0; x < WORLD_W; x += tileW) {
            ctx.drawImage(src, 0, 0, tileW, tileH, x, y, tileW, tileH);
          }
        }
        ctx.restore();
      }
    }

    // Dappled warm grass patches
    for (let i = 0; i < 180; i++) {
      const gx = Math.floor(rand() * WORLD_W);
      const gy = Math.floor(rand() * WORLD_H);
      const r = 18 + Math.floor(rand() * 44);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(136, 194, 76, 0.36)' : 'rgba(92, 146, 48, 0.28)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, r, r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp 16-bit pixel grass blades
    for (let i = 0; i < 620; i++) {
      const bx = Math.floor(rand() * (WORLD_W - 12)) + 6;
      const by = Math.floor(rand() * (WORLD_H - 12)) + 6;
      ctx.fillStyle = i % 3 === 0 ? '#5c9132' : '#90c756';
      ctx.fillRect(bx, by, 3, 2);
      ctx.fillRect(bx + 2, by - 2, 2, 3);
      ctx.fillRect(bx + 5, by, 2, 2);
    }

    // 2. Sunlit sandy dirt trails (outer border -> core path -> sunlit highlights)
    const strokeTrail = (width: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const trail of DIRT_TRAILS) {
        if (trail.points.length < 2) continue;
        ctx.lineWidth = trail.width + width;
        ctx.beginPath();
        ctx.moveTo(trail.points[0].x, trail.points[0].y);
        for (let i = 1; i < trail.points.length; i++) {
          ctx.lineTo(trail.points[i].x, trail.points[i].y);
        }
        ctx.stroke();
      }
    };
    strokeTrail(10, '#628d38'); // Soft mossy shoulder
    strokeTrail(4, '#b58d53');  // Earthen trail edge
    strokeTrail(-2, '#d7b77e'); // Warm sunlit sandy path
    strokeTrail(-18, '#e3c794'); // Center sunlit highlight

    // Dojo porch yard clearing & Boss Gate stone plaza
    ctx.fillStyle = '#d7b77e';
    ctx.beginPath();
    ctx.ellipse(355, 405, 88, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c4baa6';
    ctx.beginPath();
    ctx.ellipse(BOSS_GATE_POINT.x, BOSS_GATE_POINT.y + 8, 96, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f6b63';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 3. Tall grass patches
    for (const patch of MEADOW_TALL_GRASS) {
      ctx.fillStyle = 'rgba(63, 114, 34, 0.45)';
      ctx.beginPath();
      ctx.ellipse(
        patch.x + patch.w / 2,
        patch.y + patch.h / 2,
        patch.w * 0.54,
        patch.h * 0.54,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      for (let gx = patch.x + 6; gx < patch.x + patch.w - 6; gx += 12) {
        for (let gy = patch.y + 6; gy < patch.y + patch.h - 6; gy += 12) {
          const ox = gx + ((gy * 7) % 5);
          ctx.fillStyle = '#386c22';
          ctx.fillRect(ox, gy + 2, 8, 8);
          ctx.fillStyle = '#539432';
          ctx.fillRect(ox + 1, gy, 2, 8);
          ctx.fillRect(ox + 4, gy - 2, 2, 10);
          ctx.fillRect(ox + 7, gy + 1, 2, 7);
          ctx.fillStyle = '#84c24c';
          ctx.fillRect(ox + 4, gy - 2, 2, 3);
        }
      }
    }

    // 4. Sparkling Blue Creek winding north-to-south
    const strokeCreek = (width: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(CREEK_CENTERLINE[0].x, CREEK_CENTERLINE[0].y);
      for (let i = 1; i < CREEK_CENTERLINE.length; i++) {
        const prev = CREEK_CENTERLINE[i - 1];
        const cur = CREEK_CENTERLINE[i];
        const mx = (prev.x + cur.x) / 2;
        const my = (prev.y + cur.y) / 2;
        ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
      }
      const last = CREEK_CENTERLINE[CREEK_CENTERLINE.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    };
    strokeCreek(132, '#5e8836'); // Lush mossy riverbank
    strokeCreek(118, '#a48054'); // Warm muddy embankment
    strokeCreek(102, '#3a88b8'); // Deep water edge
    strokeCreek(84, '#56b1de');  // Sparkling cerulean water
    strokeCreek(48, '#77ccf0');  // Shallow sunlit current

    // Submerged creek pebbles
    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      const idx = Math.min(CREEK_CENTERLINE.length - 2, Math.floor(t * (CREEK_CENTERLINE.length - 1)));
      const localT = t * (CREEK_CENTERLINE.length - 1) - idx;
      const p0 = CREEK_CENTERLINE[idx];
      const p1 = CREEK_CENTERLINE[idx + 1];
      const cx = p0.x + (p1.x - p0.x) * localT + (rand() - 0.5) * 64;
      const cy = p0.y + (p1.y - p0.y) * localT;
      ctx.fillStyle = 'rgba(30, 82, 118, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 5 + rand() * 5, 3 + rand() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Embedded Carved Stone Keycap Stepping Stones (A S D F & J K L ;)
    for (const stone of KEYCAP_STONES) {
      ctx.save();
      ctx.translate(stone.x, stone.y);
      ctx.rotate(stone.angle ?? 0);

      // Ground shadow
      ctx.fillStyle = 'rgba(28, 36, 24, 0.36)';
      ctx.fillRect(-25, -18, 52, 42);

      // Outer 1px dark charcoal outline
      ctx.fillStyle = '#242b33';
      ctx.fillRect(-26, -22, 52, 44);

      // Lower beveled stone wall
      ctx.fillStyle = '#737d87';
      ctx.fillRect(-24, -20, 48, 40);

      // Raised stone keycap top face
      ctx.fillStyle = '#b4bcc2';
      ctx.fillRect(-22, -20, 44, 33);

      // Top highlight rim
      ctx.fillStyle = '#d4dadf';
      ctx.fillRect(-20, -18, 40, 4);

      // Engraved letter rune
      ctx.fillStyle = '#2d3740';
      ctx.font = 'bold 21px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stone.label, 0, -2);
      ctx.restore();
    }

    // 6. Wooden Plank Bridge spanning the creek at x:800..940, y:450..560
    ctx.save();
    // Water shadow beneath bridge
    ctx.fillStyle = 'rgba(18, 44, 66, 0.42)';
    ctx.fillRect(BRIDGE_RECT.x + 4, BRIDGE_RECT.y + 12, BRIDGE_RECT.w - 4, BRIDGE_RECT.h + 4);

    // Bridge side beams
    ctx.fillStyle = '#221a14';
    ctx.fillRect(BRIDGE_RECT.x - 2, BRIDGE_RECT.y - 2, BRIDGE_RECT.w + 4, BRIDGE_RECT.h + 4);
    ctx.fillStyle = '#7b4e27';
    ctx.fillRect(BRIDGE_RECT.x, BRIDGE_RECT.y, BRIDGE_RECT.w, BRIDGE_RECT.h);

    // Individual timber planks
    const plankW = 14;
    for (let px = BRIDGE_RECT.x + 2; px < BRIDGE_RECT.x + BRIDGE_RECT.w - 2; px += plankW) {
      ctx.fillStyle = (Math.floor(px / plankW) % 2 === 0) ? '#b8824c' : '#aa7541';
      ctx.fillRect(px, BRIDGE_RECT.y + 6, plankW - 2, BRIDGE_RECT.h - 12);
      // Nail heads
      ctx.fillStyle = '#472c16';
      ctx.fillRect(px + 4, BRIDGE_RECT.y + 11, 2, 2);
      ctx.fillRect(px + 4, BRIDGE_RECT.y + BRIDGE_RECT.h - 14, 2, 2);
    }

    // Bridge wooden rail beams & posts
    const drawRail = (ry: number) => {
      ctx.fillStyle = '#241a12';
      ctx.fillRect(BRIDGE_RECT.x - 2, ry - 4, BRIDGE_RECT.w + 4, 12);
      ctx.fillStyle = '#9e6938';
      ctx.fillRect(BRIDGE_RECT.x, ry - 2, BRIDGE_RECT.w, 8);
      ctx.fillStyle = '#c8925b';
      ctx.fillRect(BRIDGE_RECT.x, ry - 2, BRIDGE_RECT.w, 3);
      for (const postX of [BRIDGE_RECT.x + 4, BRIDGE_RECT.x + 48, BRIDGE_RECT.x + 92, BRIDGE_RECT.x + BRIDGE_RECT.w - 14]) {
        ctx.fillStyle = '#241a12';
        ctx.fillRect(postX - 1, ry - 12, 12, 20);
        ctx.fillStyle = '#8b592c';
        ctx.fillRect(postX + 1, ry - 10, 8, 16);
        ctx.fillStyle = '#d19a62';
        ctx.fillRect(postX + 1, ry - 10, 8, 4);
      }
    };
    drawRail(BRIDGE_RECT.y + 3);
    drawRail(BRIDGE_RECT.y + BRIDGE_RECT.h - 7);
    ctx.restore();

    // 7. Wildflower clusters
    const flowerPalettes = [
      ['#e8524a', '#ffd54f', '#ffffff'],
      ['#ffffff', '#ffd54f', '#ff9b54'],
      ['#b078f0', '#e5d4ff', '#ffe066'],
    ];
    for (const fl of MEADOW_FLOWERS) {
      const cols = flowerPalettes[fl.variant % flowerPalettes.length];
      for (let i = 0; i < 5; i++) {
        const fx = fl.x + ((i * 13) % 24) - 12;
        const fy = fl.y + ((i * 19) % 18) - 9;
        ctx.fillStyle = '#427828';
        ctx.fillRect(fx, fy + 2, 3, 4);
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(fx - 1, fy - 1, 5, 4);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(fx + 1, fy, 2, 2);
      }
    }

    this.textures.addCanvas(texKey, canvas);
    this.add.image(0, 0, texKey).setOrigin(0, 0).setDepth(0);

    // Dynamic creek water sparkle overlay
    this.creekShimmerGfx = this.add.graphics().setDepth(2);
  }

  private buildStaticWorldProps(): void {
    // Wooden picket fences
    for (const fence of MEADOW_FENCES) {
      const g = this.add.graphics().setDepth(fence.y + fence.h);
      // Drop shadow
      g.fillStyle(0x182114, 0.3);
      g.fillRect(fence.x + 2, fence.y + 12, fence.w, 12);
      // Horizontal rails
      g.fillStyle(0x241a12, 1);
      g.fillRect(fence.x, fence.y - 2, fence.w, 8);
      g.fillRect(fence.x, fence.y + 9, fence.w, 7);
      g.fillStyle(0xa8713e, 1);
      g.fillRect(fence.x + 1, fence.y, fence.w - 2, 4);
      g.fillRect(fence.x + 1, fence.y + 11, fence.w - 2, 3);
      // Fence posts
      for (let px = fence.x; px <= fence.x + fence.w - 10; px += 22) {
        g.fillStyle(0x241a12, 1);
        g.fillRect(px, fence.y - 10, 12, 30);
        g.fillStyle(0x8f5b2d, 1);
        g.fillRect(px + 2, fence.y - 8, 8, 26);
        g.fillStyle(0xc9925c, 1);
        g.fillRect(px + 2, fence.y - 8, 8, 4);
      }
    }

    // Crossroads wooden signpost
    const sg = this.add.graphics().setDepth(SIGNPOST_POS.y + 12);
    sg.fillStyle(0x182114, 0.32);
    sg.fillEllipse(SIGNPOST_POS.x, SIGNPOST_POS.y + 10, 28, 10);
    // Post
    sg.fillStyle(0x241a12, 1);
    sg.fillRect(SIGNPOST_POS.x - 5, SIGNPOST_POS.y - 34, 10, 44);
    sg.fillStyle(0x8e5c30, 1);
    sg.fillRect(SIGNPOST_POS.x - 3, SIGNPOST_POS.y - 32, 6, 40);
    // Right-pointing arrow plank (Bridge / East Trail)
    sg.fillStyle(0x241a12, 1);
    sg.fillRect(SIGNPOST_POS.x - 12, SIGNPOST_POS.y - 32, 34, 11);
    sg.fillStyle(0xb9824c, 1);
    sg.fillRect(SIGNPOST_POS.x - 10, SIGNPOST_POS.y - 30, 30, 7);
    // Left-pointing arrow plank (Dojo / West Clearing)
    sg.fillStyle(0x241a12, 1);
    sg.fillRect(SIGNPOST_POS.x - 22, SIGNPOST_POS.y - 19, 32, 11);
    sg.fillStyle(0xa6703c, 1);
    sg.fillRect(SIGNPOST_POS.x - 20, SIGNPOST_POS.y - 17, 28, 7);

    // Mossy boulder clusters
    for (const rock of MEADOW_ROCKS) {
      const g = this.add.graphics().setDepth(rock.y + 8);
      g.fillStyle(0x182114, 0.32);
      g.fillEllipse(rock.x + 2, rock.y + 10, 56, 20);
      // Main boulder
      g.fillStyle(0x262f38, 1);
      g.fillRoundedRect(rock.x - 24, rock.y - 16, 48, 28, 10);
      g.fillStyle(0x7c8791, 1);
      g.fillRoundedRect(rock.x - 22, rock.y - 14, 44, 24, 9);
      g.fillStyle(0xa5b0b8, 1);
      g.fillRoundedRect(rock.x - 18, rock.y - 12, 30, 11, 6);
      // Moss cap
      g.fillStyle(0x5da13d, 1);
      g.fillEllipse(rock.x - 6, rock.y - 11, 22, 8);
      g.fillStyle(0x88c754, 1);
      g.fillEllipse(rock.x - 8, rock.y - 13, 14, 5);
    }

    // Lush 16-bit sunlit trees (depth-sorted by trunk base Y)
    for (const tree of MEADOW_TREES) {
      const g = this.add.graphics().setDepth(tree.y + 16);
      const big = tree.variant === 0;
      const r = big ? 44 : 38;

      // Canopy shadow on grass
      g.fillStyle(0x1b2b14, 0.32);
      g.fillEllipse(tree.x + 4, tree.y + 12, r * 1.9, 26);

      // Trunk
      g.fillStyle(0x241a12, 1);
      g.fillRect(tree.x - 12, tree.y - 24, 24, 38);
      g.fillStyle(0x784a27, 1);
      g.fillRect(tree.x - 10, tree.y - 22, 20, 34);
      g.fillStyle(0x9a6338, 1);
      g.fillRect(tree.x - 8, tree.y - 22, 7, 32);

      // Layered leafy canopy with 1px dark outline
      g.fillStyle(0x1f3619, 1);
      g.fillCircle(tree.x, tree.y - 46, r + 3);
      g.fillCircle(tree.x - r * 0.48, tree.y - 34, r * 0.72 + 3);
      g.fillCircle(tree.x + r * 0.48, tree.y - 34, r * 0.72 + 3);

      // Shaded lower canopy
      g.fillStyle(0x3b7429, 1);
      g.fillCircle(tree.x, tree.y - 46, r);
      g.fillCircle(tree.x - r * 0.48, tree.y - 34, r * 0.72);
      g.fillCircle(tree.x + r * 0.48, tree.y - 34, r * 0.72);

      // Mid sunlit foliage
      g.fillStyle(0x5a9e39, 1);
      g.fillCircle(tree.x - 3, tree.y - 52, r * 0.85);
      g.fillCircle(tree.x - r * 0.42, tree.y - 42, r * 0.56);
      g.fillCircle(tree.x + r * 0.36, tree.y - 44, r * 0.54);

      // Warm golden-green top highlight clusters
      g.fillStyle(0x88c952, 1);
      g.fillCircle(tree.x - 8, tree.y - 62, r * 0.46);
      g.fillCircle(tree.x + 12, tree.y - 56, r * 0.34);
    }
  }

  private buildDojoCottage(): void {
    const cx = DOJO_CENTER.x;
    const cy = DOJO_CENTER.y;

    // Soft ground shadow under cottage
    const shadow = this.add.graphics().setDepth(4);
    shadow.fillStyle(0x1b2416, 0.32);
    shadow.fillEllipse(cx + 6, cy + 88, 286, 76);

    if (this.hasValidTexture('scribe_dojo')) {
      const img = this.add.image(cx, cy, 'scribe_dojo').setOrigin(0.5, 0.5).setDepth(cy + 85);
      const maxW = 290;
      const maxH = 250;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      img.setScale(scale);
    } else {
      // Crisp 16-bit pixel-art Scribe Dojo cottage matching Mockup 02
      const g = this.add.graphics().setDepth(cy + 85);

      // Base stone foundation & timber walls
      g.fillStyle(0x211a16, 1);
      g.fillRect(cx - 116, cy - 30, 232, 118);
      g.fillStyle(0xd8c39e, 1); // Warm stucco wall
      g.fillRect(cx - 112, cy - 26, 224, 108);
      g.fillStyle(0x8f8a82, 1); // Stone base
      g.fillRect(cx - 112, cy + 56, 224, 26);

      // Timber framing beams
      g.fillStyle(0x6b4324, 1);
      g.fillRect(cx - 112, cy - 26, 12, 108);
      g.fillRect(cx + 100, cy - 26, 12, 108);
      g.fillRect(cx - 10, cy - 26, 12, 108);
      g.fillRect(cx - 112, cy + 50, 224, 8);

      // Left window & flower box
      g.fillStyle(0x211a16, 1);
      g.fillRect(cx - 88, cy + 2, 46, 38);
      g.fillStyle(0x52341c, 1);
      g.fillRect(cx - 84, cy + 6, 38, 30);
      g.fillStyle(0xffd98a, 1); // Warm hearth glow inside window
      g.fillRect(cx - 78, cy + 10, 12, 22);
      g.fillRect(cx - 62, cy + 10, 12, 22);
      // Flower planter box
      g.fillStyle(0x7c4c27, 1);
      g.fillRect(cx - 94, cy + 40, 58, 14);
      g.fillStyle(0x4b8f2f, 1);
      g.fillRect(cx - 90, cy + 36, 50, 6);
      g.fillStyle(0xe8524a, 1);
      g.fillRect(cx - 84, cy + 34, 6, 5);
      g.fillStyle(0xffd54f, 1);
      g.fillRect(cx - 66, cy + 34, 6, 5);
      g.fillStyle(0xffffff, 1);
      g.fillRect(cx - 50, cy + 34, 6, 5);

      // Wooden front porch, door & steps toward (350, 390)
      g.fillStyle(0x211a16, 1);
      g.fillRect(cx + 22, cy - 2, 52, 74);
      g.fillStyle(0x8b562b, 1);
      g.fillRect(cx + 26, cy + 2, 44, 66);
      g.fillStyle(0xe2b878, 1); // Brass door handle
      g.fillCircle(cx + 62, cy + 36, 3);

      // Hanging quill plaque sign above door
      g.fillStyle(0x211a16, 1);
      g.fillRect(cx + 20, cy - 28, 56, 22);
      g.fillStyle(0xc89a64, 1);
      g.fillRect(cx + 23, cy - 25, 50, 16);
      g.fillStyle(0xf5efe0, 1);
      g.fillRect(cx + 34, cy - 19, 28, 4);

      // Porch steps
      g.fillStyle(0x211a16, 1);
      g.fillRect(cx + 20, cy + 72, 92, 34);
      g.fillStyle(0xb67f48, 1);
      g.fillRect(cx + 24, cy + 75, 84, 9);
      g.fillStyle(0xa36e3b, 1);
      g.fillRect(cx + 24, cy + 86, 84, 9);
      g.fillStyle(0x926032, 1);
      g.fillRect(cx + 24, cy + 96, 84, 7);

      // Stone chimney
      g.fillStyle(0x211a16, 1);
      g.fillRect(cx - 26, cy - 126, 34, 54);
      g.fillStyle(0x8d959e, 1);
      g.fillRect(cx - 22, cy - 122, 26, 46);
      g.fillStyle(0xb0b8c0, 1);
      g.fillRect(cx - 24, cy - 124, 30, 8);

      // Terracotta shingled pitched roof
      g.fillStyle(0x211a16, 1);
      g.fillTriangle(cx - 134, cy - 22, cx + 134, cy - 22, cx, cy - 116);
      g.fillStyle(0xc45335, 1);
      g.fillTriangle(cx - 126, cy - 26, cx + 126, cy - 26, cx, cy - 110);
      // Shingle rows highlight
      g.fillStyle(0xdc6e4b, 1);
      g.fillTriangle(cx - 108, cy - 38, cx + 82, cy - 38, cx, cy - 104);
      g.fillStyle(0xa33e24, 1);
      for (let ry = cy - 92; ry <= cy - 34; ry += 14) {
        const halfSpan = ((ry - (cy - 110)) / 84) * 116;
        g.fillRect(cx - halfSpan, ry, halfSpan * 2, 3);
      }
    }

    // Subtle "SCRIBE DOJO" wooden sign tag
    this.add
      .text(cx + 42, cy + 104, 'SCRIBE DOJO', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fff2cf',
        backgroundColor: '#243040',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(cy + 92);

    // Gentle animated chimney smoke puffs
    this.chimneyPuffs = [];
    for (let i = 0; i < 4; i++) {
      const circle = this.add
        .circle(cx - 8, cy - 126 - i * 16, 6 + i * 2, 0xf3f1ea, 0.45)
        .setDepth(cy + 95);
      this.chimneyPuffs.push({
        circle,
        vx: 8 + i * 2,
        vy: -16 - i * 2,
        age: i * 0.75,
        maxAge: 3.0,
      });
    }
  }

  private buildBossGate(): void {
    const gx = BOSS_GATE_POINT.x;
    const gy = BOSS_GATE_POINT.y;

    const g = this.add.graphics().setDepth(gy - 10);

    // Grand stone rune archway
    // Left pillar
    g.fillStyle(0x1c222b, 1);
    g.fillRect(gx - 92, gy - 92, 40, 82);
    g.fillStyle(0x7d8794, 1);
    g.fillRect(gx - 88, gy - 88, 32, 74);
    g.fillStyle(0xa7b2bf, 1);
    g.fillRect(gx - 86, gy - 86, 12, 70);

    // Right pillar
    g.fillStyle(0x1c222b, 1);
    g.fillRect(gx + 52, gy - 92, 40, 82);
    g.fillStyle(0x7d8794, 1);
    g.fillRect(gx + 56, gy - 88, 32, 74);
    g.fillStyle(0xa7b2bf, 1);
    g.fillRect(gx + 58, gy - 86, 12, 70);

    // Top lintel & brass crest
    g.fillStyle(0x1c222b, 1);
    g.fillRect(gx - 102, gy - 124, 204, 38);
    g.fillStyle(0x6d7785, 1);
    g.fillRect(gx - 98, gy - 120, 196, 30);
    g.fillStyle(0xb88a4a, 1);
    g.fillRect(gx - 82, gy - 114, 164, 18);
    g.fillStyle(0x202b3a, 1);
    g.fillRect(gx - 78, gy - 111, 156, 12);

    this.add
      .text(gx, gy - 105, 'SCRIBE MASTER GATE', {
        fontFamily: 'Cascadia Mono, Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffe399',
      })
      .setOrigin(0.5)
      .setDepth(gy - 5);

    this.gateDynamicGfx = this.add.graphics().setDepth(gy - 4);
    this.gateStatusText = this.add
      .text(gx, gy - 44, '', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#12171f',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(gy);

    this.updateBossGateVisuals();
  }

  private updateBossGateVisuals(): void {
    if (!this.gateDynamicGfx || !this.gateStatusText) return;
    const gx = BOSS_GATE_POINT.x;
    const gy = BOSS_GATE_POINT.y;
    const unlocked = canChallengeBoss(this.save);
    const hasSeal = Boolean(this.save.flags.homeRowSeal);

    this.gateDynamicGfx.clear();

    if (hasSeal) {
      // Golden victory glow
      this.gateDynamicGfx.fillStyle(0xffd454, 0.28);
      this.gateDynamicGfx.fillRect(gx - 52, gy - 86, 104, 72);
      this.gateDynamicGfx.fillStyle(0xffd454, 1);
      this.gateDynamicGfx.fillCircle(gx - 72, gy - 96, 7);
      this.gateDynamicGfx.fillCircle(gx + 72, gy - 96, 7);
      this.gateStatusText.setText('★ SEAL EARNED · REMATCH').setColor('#ffe382');
    } else if (unlocked) {
      // Bright emerald portal ready to challenge Typorex
      this.gateDynamicGfx.fillStyle(0x2ee877, 0.28);
      this.gateDynamicGfx.fillRect(gx - 52, gy - 86, 104, 72);
      this.gateDynamicGfx.lineStyle(3, 0x2ee877, 0.9);
      this.gateDynamicGfx.strokeRect(gx - 52, gy - 86, 104, 72);
      this.gateDynamicGfx.fillStyle(0x2ee877, 1);
      this.gateDynamicGfx.fillCircle(gx - 72, gy - 96, 7);
      this.gateDynamicGfx.fillCircle(gx + 72, gy - 96, 7);
      this.gateStatusText.setText('OPEN · TYPOREX LV.8').setColor('#86ffb4');
    } else {
      // Amber locked seal bars
      this.gateDynamicGfx.fillStyle(0x18212d, 0.55);
      this.gateDynamicGfx.fillRect(gx - 52, gy - 86, 104, 72);
      this.gateDynamicGfx.lineStyle(3, 0xf7b538, 0.8);
      this.gateDynamicGfx.lineBetween(gx - 52, gy - 62, gx + 52, gy - 38);
      this.gateDynamicGfx.lineBetween(gx - 52, gy - 38, gx + 52, gy - 62);
      this.gateDynamicGfx.fillStyle(0xe54b4b, 1);
      this.gateDynamicGfx.fillCircle(gx - 72, gy - 96, 6);
      this.gateDynamicGfx.fillCircle(gx + 72, gy - 96, 6);
      this.gateStatusText.setText('SEALED GATE').setColor('#ffd075');
    }
  }

  private buildPlayerAndFollower(): void {
    this.playerShadow = this.add
      .ellipse(this.playerX, this.playerY + 12, 28, 11, 0x162014, 0.38)
      .setDepth(this.playerY - 1);

    this.playerSprite = this.add
      .sprite(this.playerX, this.playerY, 'gk_scribe_player', 'down_0')
      .setOrigin(0.5, 0.78)
      .setScale(1.65)
      .setDepth(this.playerY);

    // Seed follower breadcrumb trail behind player
    this.followerX = Math.max(40, this.playerX - 38);
    this.followerY = this.playerY + 4;
    this.trailPoints = [];
    for (let i = 0; i < 12; i++) {
      this.trailPoints.push({
        x: Phaser.Math.Linear(this.followerX, this.playerX, i / 11),
        y: Phaser.Math.Linear(this.followerY, this.playerY, i / 11),
      });
    }

    this.followerShadow = this.add
      .ellipse(this.followerX, this.followerY + 10, 26, 10, 0x162014, 0.34)
      .setDepth(this.followerY - 2);

    const lead = this.save.party[0];
    const leadDef =
      (lead ? contentRegistry.getMonster(lead.monsterId) : null) ??
      contentRegistry.getMonster('gk_001') ??
      contentRegistry.listMonsters()[0];
    const texKey = ensureMonsterTexture(this, leadDef, Boolean(lead?.pristineBond));
    const frame = this.resolveMonsterFrame(texKey);

    this.followerSprite = this.add
      .sprite(this.followerX, this.followerY, texKey, frame)
      .setOrigin(0.5, 0.9)
      .setScale(0.76)
      .setDepth(this.followerY - 1);
  }

  private refreshFollowerTexture(): void {
    if (!this.followerSprite) return;
    const lead = this.save.party[0];
    if (!lead) return;
    const leadDef = contentRegistry.getMonster(lead.monsterId);
    if (!leadDef) return;
    const texKey = ensureMonsterTexture(this, leadDef, lead.pristineBond);
    const frame = this.resolveMonsterFrame(texKey);
    this.followerSprite.setTexture(texKey, frame);
  }

  private clearRoamingEntities(): void {
    for (const ent of this.roamingEntities) {
      ent.sprite.destroy();
      ent.shadow.destroy();
      ent.labelBg.destroy();
      ent.labelText.destroy();
      ent.alertGroup.destroy();
    }
    this.roamingEntities = [];
  }

  private refreshRoamingSpawns(): void {
    this.clearRoamingEntities();

    const now = Date.now();
    const biomeSpawns = contentRegistry.getBiomeSpawns('HomeRowMeadows');
    const specs = pickRoamingSpawns(biomeSpawns);

    for (const spec of specs) {
      // Respect temporary respawn cooldown after victory/capture
      const coolUntil = defeatedCooldowns.get(spec.uid) ?? 0;
      if (coolUntil > now) continue;

      const def = contentRegistry.getMonster(spec.monsterId);
      if (!def) continue;

      const texKey = ensureMonsterTexture(this, def, false);
      const frame = this.resolveMonsterFrame(texKey);

      const shadow = this.add
        .ellipse(spec.homeX, spec.homeY + 6, 30, 11, 0x162014, 0.34)
        .setDepth(spec.homeY - 2);

      const sprite = this.add
        .sprite(spec.homeX, spec.homeY, texKey, frame)
        .setOrigin(0.5, 0.9)
        .setScale(0.84)
        .setDepth(spec.homeY);

      const labelBg = this.add.graphics().setDepth(spec.homeY + 4);
      const labelText = this.add
        .text(spec.homeX, spec.homeY + 14, `${def.name} Lv.${spec.level}`, {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#f5efe0',
          stroke: '#12171f',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(spec.homeY + 5);

      const pillW = labelText.width + 10;
      labelBg.fillStyle(0x1b2533, 0.85);
      labelBg.fillRoundedRect(-pillW / 2, -7, pillW, 14, 4);
      labelBg.lineStyle(1, 0xb88a4a, 0.9);
      labelBg.strokeRoundedRect(-pillW / 2, -7, pillW, 14, 4);
      labelBg.setPosition(spec.homeX, spec.homeY + 14);

      // Crisp yellow '!' alert speech bubble
      const bubbleBg = this.add.graphics();
      bubbleBg.fillStyle(0x12171f, 1);
      bubbleBg.fillRoundedRect(-12, -16, 24, 24, 6);
      bubbleBg.fillStyle(0xffd43b, 1);
      bubbleBg.fillRoundedRect(-10, -14, 20, 20, 5);
      bubbleBg.fillTriangle(-4, 6, 4, 6, 0, 12);
      const bang = this.add
        .text(0, -4, '!', {
          fontFamily: 'Cascadia Mono, Consolas, monospace',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#181e27',
        })
        .setOrigin(0.5);

      const alertGroup = this.add
        .container(spec.homeX, spec.homeY - 56, [bubbleBg, bang])
        .setDepth(spec.homeY + 20)
        .setVisible(false);

      this.roamingEntities.push({
        spec,
        sprite,
        shadow,
        labelBg,
        labelText,
        alertGroup,
        x: spec.homeX,
        y: spec.homeY,
        alerted: false,
        alertCooldownMs: 0,
        hopPhase: spec.phaseOffset,
        facingLeft: true,
      });
    }
  }

  private mountHud(): void {
    const root = document.getElementById('hud-overlay-root') ?? document.body;
    if (this.hudEl) {
      this.hudEl.remove();
    }

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'gk-ow-hud';
    root.appendChild(this.hudEl);
    this.refreshHud();
  }

  private refreshHud(): void {
    if (!this.hudEl || this.cleanedUp) return;

    const caughtCount = saveStore.getCaughtCount(this.save);
    const totalDex = Math.max(120, contentRegistry.listMonsters().length);

    const slotsHtml = [0, 1, 2]
      .map((slotIdx) => {
        const m = this.save.party[slotIdx];
        if (!m) {
          return `
            <div class="gk-party-mini" style="opacity:0.42;">
              <div class="gk-party-slot-frame">
                <span class="gk-mono" style="font-size:12px;color:#556a84;">—</span>
              </div>
              <div class="gk-mini-hp-bg"></div>
            </div>
          `;
        }
        const def = contentRegistry.getMonster(m.monsterId);
        const ratio = m.maxHp > 0 ? Math.max(0, Math.min(1, m.currentHp / m.maxHp)) : 0;
        const iconSrc = def?.iconUrl || `./assets/icons/${encodeURIComponent(m.monsterId)}.webp`;
        return `
          <div class="gk-party-mini" title="${escapeHtml(def?.name ?? m.monsterId)} Lv.${
            m.level
          } (${m.currentHp}/${m.maxHp} HP)">
            <div class="gk-party-slot-frame ${slotIdx === 0 ? 'lead' : ''}">
              <img
                src="${escapeHtml(iconSrc)}"
                alt="${escapeHtml(def?.name ?? m.monsterId)}"
                onerror="this.style.display='none';this.nextElementSibling.style.display='block';"
              />
              <span class="gk-mono" style="display:none;font-size:14px;font-weight:800;color:var(--gk-ivory);">${escapeHtml(
                def?.glyph ?? '?'
              )}</span>
            </div>
            <div class="gk-mini-hp-bg">
              <div class="gk-mini-hp-fill" style="width:${Math.round(
                ratio * 100
              )}%;background:${hpColor(ratio)};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const sealBadgeHtml = this.save.flags.homeRowSeal
      ? `<div class="gk-panel gk-seal-pill">★ HOME-ROW SEAL</div>`
      : '';

    this.hudEl.innerHTML = `
      <div class="gk-ow-topleft">
        <div class="gk-panel gk-biome-pill">HOME-ROW MEADOWS</div>
        ${sealBadgeHtml}
      </div>

      <div class="gk-panel gk-ow-topright">
        <div class="gk-party-strip">${slotsHtml}</div>
        <div class="gk-hud-divider"></div>
        <button class="gk-lexidex-btn" data-action="open-lexidex" title="Open Lexidex & Scribe Menu (ESC)">
          <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;color:var(--gk-brass-light);">LEXIDEX</div>
          <div class="gk-mono" style="font-size:16px;font-weight:800;line-height:1.15;">${caughtCount}/${totalDex}</div>
        </button>
      </div>

      <div class="gk-panel gk-ow-bottomleft">
        <div style="display:flex;align-items:center;gap:6px;">
          <div class="gk-key-cluster">
            <span class="gk-keycap gk-keycap-xs">W</span>
            <div class="gk-key-row">
              <span class="gk-keycap gk-keycap-xs">A</span>
              <span class="gk-keycap gk-keycap-xs">S</span>
              <span class="gk-keycap gk-keycap-xs">D</span>
            </div>
          </div>
          <div class="gk-key-cluster">
            <span class="gk-keycap gk-keycap-xs">▲</span>
            <div class="gk-key-row">
              <span class="gk-keycap gk-keycap-xs">◀</span>
              <span class="gk-keycap gk-keycap-xs">▼</span>
              <span class="gk-keycap gk-keycap-xs">▶</span>
            </div>
          </div>
          <span>MOVE</span>
        </div>

        <div style="display:flex;align-items:center;gap:6px;">
          <span class="gk-keycap" style="height:22px;font-size:11px;">SPACE</span>
          <span>INTERACT</span>
        </div>

        <div style="display:flex;align-items:center;gap:6px;">
          <span class="gk-keycap" style="height:22px;font-size:11px;">ESC</span>
          <span>MENU</span>
        </div>
      </div>

      <div class="gk-panel gk-ow-prompt" id="gk-context-prompt"></div>
      <div class="gk-panel gk-ow-toast" id="gk-ow-toast"></div>
    `;

    this.promptEl = this.hudEl.querySelector<HTMLDivElement>('#gk-context-prompt');
    this.toastEl = this.hudEl.querySelector<HTMLDivElement>('#gk-ow-toast');

    this.hudEl.querySelector('[data-action="open-lexidex"]')?.addEventListener('click', () => {
      if (!this.activeOverlay && !this.transitioningToBattle) {
        this.openPauseMenu('lexidex');
      }
    });

    this.promptEl?.addEventListener('click', () => {
      this.handleInteractAction();
    });

    this.updateContextPromptDom();
  }

  private showToast(message: string, durationMs = 3600): void {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.style.display = 'block';
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      if (this.toastEl) {
        this.toastEl.style.display = 'none';
      }
      this.toastTimeout = null;
    }, durationMs);
  }

  private installInputListeners(): void {
    this.pressedKeys.clear();

    this.keydownHandler = (e: KeyboardEvent) => {
      if (this.cleanedUp) return;

      // Never intercept typing inside textareas/inputs (e.g., Save Import JSON box)
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      const inTextInput = tag === 'TEXTAREA' || tag === 'INPUT';
      if (inTextInput) return;

      // ESC toggles pause overlay when no other overlay is blocking
      if (e.key === 'Escape') {
        if (!this.activeOverlay && !this.transitioningToBattle) {
          e.preventDefault();
          this.openPauseMenu('party');
        }
        return;
      }

      if (this.activeOverlay || this.transitioningToBattle) return;

      const code = e.code;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
        this.pressedKeys.add(code);
        return;
      }

      if (code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          this.handleInteractAction();
        }
      }
    };

    this.keyupHandler = (e: KeyboardEvent) => {
      this.pressedKeys.delete(e.code);
    };

    this.blurHandler = () => {
      this.pressedKeys.clear();
    };

    window.addEventListener('keydown', this.keydownHandler);
    window.addEventListener('keyup', this.keyupHandler);
    window.addEventListener('blur', this.blurHandler);
  }

  private openPauseMenu(initialTab: PauseTabId): void {
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.pressedKeys.clear();
    this.pauseMenuOpen = true;
    soundManager.playSfx('ui_click');
    this.persistPositionNow();

    this.activeOverlay = openPauseOverlay({
      save: this.save,
      initialTab,
      onClose: () => {
        this.activeOverlay = null;
        this.pauseMenuOpen = false;
        this.refreshHud();
        this.refreshFollowerTexture();
        this.updateBossGateVisuals();
      },
      onSaveChanged: (updated) => {
        this.save = updated;
        this.refreshHud();
        this.refreshFollowerTexture();
        this.updateBossGateVisuals();
      },
      onReturnToTitle: () => {
        this.activeOverlay = null;
        this.pauseMenuOpen = false;
        this.persistPositionNow();
        this.scene.start('TitleScene');
      },
    });
  }

  private handleInteractAction(): void {
    if (this.activeOverlay || this.transitioningToBattle) return;

    if (this.nearbyContext === 'dojo') {
      this.pressedKeys.clear();
      soundManager.playSfx('door_open');
      this.persistPositionNow();

      this.activeOverlay = openDojoDialog({
        save: this.save,
        onClose: () => {
          this.activeOverlay = null;
          this.refreshHud();
        },
        onOpenParty: () => {
          this.activeOverlay = null;
          this.openPauseMenu('party');
        },
      });
      return;
    }

    if (this.nearbyContext === 'boss_gate') {
      if (canChallengeBoss(this.save)) {
        const payload: BattleInitPayload = {
          enemyMonsterId: BOSS_MONSTER_ID,
          enemyLevel: BOSS_LEVEL,
          mode: 'boss',
          wordPackId: BIOME_WORD_PACK_MAP.HomeRowMeadows,
        };
        this.startBattleTransition(payload);
      } else {
        const prog = getBossGateProgress(this.save);
        soundManager.playSfx('ui_click');
        this.showToast(
          `Catch ${prog.remainingCatches} more wild Glyphkin or win ${prog.remainingBattles} more battles to challenge Scribe Master Typorex!`,
          4200
        );
      }
    }
  }

  private persistPositionNow(): void {
    this.save.playerPosition = {
      biome: 'HomeRowMeadows',
      x: Math.round(this.playerX),
      y: Math.round(this.playerY),
    };
    this.lastSavedPosX = this.playerX;
    this.lastSavedPosY = this.playerY;
    void saveStore.save(this.save);
  }

  private startBattleTransition(payload: BattleInitPayload): void {
    if (this.transitioningToBattle) return;
    this.transitioningToBattle = true;
    this.pressedKeys.clear();
    this.persistPositionNow();
    soundManager.playSfx('wild_alert', { gain: 0.9 });

    this.cameras.main.flash(180, 255, 248, 214);
    this.time.delayedCall(200, () => {
      if (!this.cleanedUp) {
        this.scene.start('BattleScene', payload);
      }
    });
  }

  private updateContextPromptDom(): void {
    if (!this.promptEl) return;
    if (this.nearbyContext === 'dojo') {
      this.promptEl.innerHTML =
        '<span class="gk-keycap" style="height:20px;font-size:10px;">SPACE</span> Enter Scribe Dojo (Heal &amp; Tips)';
      this.promptEl.style.display = 'inline-flex';
    } else if (this.nearbyContext === 'boss_gate') {
      if (canChallengeBoss(this.save)) {
        this.promptEl.innerHTML =
          '<span class="gk-keycap" style="height:20px;font-size:10px;">SPACE</span> Challenge Scribe Master Typorex (Lv. 8)';
      } else {
        this.promptEl.innerHTML =
          '<span class="gk-keycap" style="height:20px;font-size:10px;">SPACE</span> Inspect Scribe Master Gate (Locked)';
      }
      this.promptEl.style.display = 'inline-flex';
    } else {
      this.promptEl.style.display = 'none';
    }
  }

  update(time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    const t = time / 1000;

    // Ambient creek water shimmer & dojo chimney smoke stay gently alive
    this.updateAmbientAnimations(t, dt);

    if (this.activeOverlay || this.pauseMenuOpen || this.transitioningToBattle) {
      return;
    }

    if (this.spawnGraceMs > 0) {
      this.spawnGraceMs = Math.max(0, this.spawnGraceMs - delta);
    }

    // 1. Player 4-directional movement (WASD + Arrow keys)
    let dx = 0;
    let dy = 0;
    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) dx -= 1;
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) dx += 1;
    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) dy -= 1;
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) dy += 1;

    const moving = dx !== 0 || dy !== 0;
    if (moving) {
      const len = Math.hypot(dx, dy);
      const speed = 198;
      const nx = this.playerX + (dx / len) * speed * dt;
      const ny = this.playerY + (dy / len) * speed * dt;
      const resolved = resolveMovement(this.playerX, this.playerY, nx, ny, 14);
      const movedDist = Math.hypot(resolved.x - this.playerX, resolved.y - this.playerY);
      this.playerX = resolved.x;
      this.playerY = resolved.y;

      // Facing direction
      if (Math.abs(dx) > Math.abs(dy)) {
        this.playerDir = dx < 0 ? 'left' : 'right';
      } else {
        this.playerDir = dy < 0 ? 'up' : 'down';
      }

      // Walk cycle frame
      this.walkAnimTimer += delta;
      if (this.walkAnimTimer >= 150) {
        this.walkAnimTimer = 0;
        this.walkFrame = this.walkFrame === 1 ? 2 : 1;
      }

      // Subtle throttled footsteps
      if (movedDist > 0.5) {
        this.footstepTimer += delta;
        if (this.footstepTimer >= 310) {
          this.footstepTimer = 0;
          const stepSfx = isOnHardPath(this.playerX, this.playerY)
            ? 'footstep_stone'
            : 'footstep_grass';
          void soundManager.playSfx(stepSfx, {
            rate: 0.94 + Math.random() * 0.14,
            gain: 0.28,
          });
        }

        // Record follower breadcrumb trail
        const lastTrail = this.trailPoints[this.trailPoints.length - 1];
        if (!lastTrail || Math.hypot(this.playerX - lastTrail.x, this.playerY - lastTrail.y) >= 8) {
          this.trailPoints.push({ x: this.playerX, y: this.playerY });
          if (this.trailPoints.length > 16) {
            this.trailPoints.shift();
          }
        }
      }

      // Update live save playerPosition periodically
      if (Math.hypot(this.playerX - this.lastSavedPosX, this.playerY - this.lastSavedPosY) >= 80) {
        this.save.playerPosition = {
          biome: 'HomeRowMeadows',
          x: Math.round(this.playerX),
          y: Math.round(this.playerY),
        };
        this.lastSavedPosX = this.playerX;
        this.lastSavedPosY = this.playerY;
      }
    } else {
      this.walkFrame = 0;
      this.walkAnimTimer = 0;
    }

    this.playerSprite
      .setPosition(this.playerX, this.playerY)
      .setFrame(`${this.playerDir}_${this.walkFrame}`)
      .setDepth(this.playerY);
    this.playerShadow
      .setPosition(this.playerX, this.playerY + 12)
      .setDepth(this.playerY - 1);

    // 2. Lead Glyphkin Follower smoothly trailing with sine-wave hop
    const targetTrail = this.trailPoints[Math.max(0, this.trailPoints.length - 6)] ?? {
      x: this.playerX - 36,
      y: this.playerY,
    };
    const fdx = targetTrail.x - this.followerX;
    const fdy = targetTrail.y - this.followerY;
    const fDist = Math.hypot(fdx, fdy);
    if (fDist > 4) {
      const followLerp = Math.min(1, dt * 7.5);
      this.followerX += fdx * followLerp;
      this.followerY += fdy * followLerp;
      if (Math.abs(fdx) > 1.2) {
        this.followerFacingLeft = fdx < 0;
      }
    }
    const followerHop = Math.abs(Math.sin(t * (fDist > 6 ? 8.5 : 4.2))) * (fDist > 6 ? 6 : 2.5);
    // Compiled ElevenAI sprites face left natively -> flipX = true faces right
    this.followerSprite
      .setFlipX(!this.followerFacingLeft)
      .setPosition(this.followerX, this.followerY - followerHop)
      .setDepth(this.followerY - 0.5);
    this.followerShadow
      .setPosition(this.followerX, this.followerY + 6)
      .setScale(1 - followerHop * 0.025)
      .setDepth(this.followerY - 2);

    // Subtle Pristine Bond sparkle on lead follower
    if (this.save.party[0]?.pristineBond) {
      this.pristineSparkleTimer += delta;
      if (this.pristineSparkleTimer >= 720) {
        this.pristineSparkleTimer = 0;
        const star = this.add
          .text(
            this.followerX + Phaser.Math.Between(-16, 16),
            this.followerY - Phaser.Math.Between(14, 34),
            '✦',
            { fontSize: '12px', color: '#ffe875' }
          )
          .setOrigin(0.5)
          .setDepth(this.followerY + 15);
        this.tweens.add({
          targets: star,
          y: star.y - 16,
          alpha: 0,
          duration: 620,
          onComplete: () => star.destroy(),
        });
      }
    }

    // 3. Check interact contexts (Scribe Dojo & Scribe Master Gate)
    const distDojo = Math.hypot(
      this.playerX - DOJO_INTERACT_POINT.x,
      this.playerY - DOJO_INTERACT_POINT.y
    );
    const distGate = Math.hypot(
      this.playerX - BOSS_GATE_POINT.x,
      this.playerY - BOSS_GATE_POINT.y
    );

    const nextContext: 'dojo' | 'boss_gate' | null =
      distDojo <= DOJO_INTERACT_POINT.radius
        ? 'dojo'
        : distGate <= BOSS_GATE_POINT.radius
        ? 'boss_gate'
        : null;

    if (nextContext !== this.nearbyContext) {
      this.nearbyContext = nextContext;
      this.updateContextPromptDom();
    }

    // 4. Update roaming wild Glyphkin (deterministic wander, '!' alert, touch -> battle)
    for (const ent of this.roamingEntities) {
      if (ent.alertCooldownMs > 0) {
        ent.alertCooldownMs = Math.max(0, ent.alertCooldownMs - delta);
      }

      const distToPlayer = Math.hypot(this.playerX - ent.x, this.playerY - ent.y);
      const alertRadius = 118;
      const touchRadius = 38;

      if (distToPlayer <= alertRadius) {
        if (!ent.alerted) {
          ent.alerted = true;
          ent.alertGroup.setVisible(true);
          if (ent.alertCooldownMs <= 0) {
            ent.alertCooldownMs = 3800;
            soundManager.playSfx('wild_alert', { gain: 0.72 });
          }
        }
        // Face player and bounce excitedly
        ent.facingLeft = this.playerX < ent.x;
        const alertHop = Math.abs(Math.sin(t * 10 + ent.hopPhase)) * 7;
        ent.sprite
          .setFlipX(!ent.facingLeft)
          .setPosition(ent.x, ent.y - alertHop)
          .setDepth(ent.y);
        ent.alertGroup
          .setPosition(ent.x, ent.y - 54 - alertHop * 0.6)
          .setDepth(ent.y + 20);
      } else {
        if (ent.alerted) {
          ent.alerted = false;
          ent.alertGroup.setVisible(false);
        }
        // Deterministic figure-8 gentle patrol around home anchor
        const patrolAngle = t * 0.55 + ent.spec.phaseOffset;
        const targetX = ent.spec.homeX + Math.cos(patrolAngle) * ent.spec.wanderRadius;
        const targetY =
          ent.spec.homeY + Math.sin(patrolAngle * 2) * (ent.spec.wanderRadius * 0.45);
        const stepX = Phaser.Math.Linear(ent.x, targetX, dt * 2.4);
        const stepY = Phaser.Math.Linear(ent.y, targetY, dt * 2.4);

        if (!isPositionBlocked(stepX, stepY, 16)) {
          if (Math.abs(stepX - ent.x) > 0.08) {
            ent.facingLeft = stepX < ent.x;
          }
          ent.x = stepX;
          ent.y = stepY;
        }

        const hop = Math.abs(Math.sin(t * 4.5 + ent.hopPhase)) * 4;
        ent.sprite
          .setFlipX(!ent.facingLeft)
          .setPosition(ent.x, ent.y - hop)
          .setDepth(ent.y);
      }

      ent.shadow.setPosition(ent.x, ent.y + 6).setDepth(ent.y - 2);
      ent.labelBg.setPosition(ent.x, ent.y + 16).setDepth(ent.y + 4);
      ent.labelText.setPosition(ent.x, ent.y + 16).setDepth(ent.y + 5);

      // Touching roaming wild triggers BattleScene!
      if (this.spawnGraceMs <= 0 && distToPlayer <= touchRadius) {
        const payload: BattleInitPayload = {
          enemyMonsterId: ent.spec.monsterId,
          enemyLevel: ent.spec.level,
          mode: 'wild',
          wordPackId: BIOME_WORD_PACK_MAP.HomeRowMeadows,
          roamingUid: ent.spec.uid,
        };
        this.startBattleTransition(payload);
        return;
      }
    }
  }

  private updateAmbientAnimations(t: number, dt: number): void {
    // Sparkling animated creek ripples
    if (this.creekShimmerGfx) {
      this.creekShimmerGfx.clear();
      this.creekShimmerGfx.fillStyle(0xdff8ff, 0.78);
      for (let i = 0; i < 22; i++) {
        const frac = (i / 22 + t * 0.045) % 1;
        const scaled = frac * (CREEK_CENTERLINE.length - 1);
        const idx = Math.min(CREEK_CENTERLINE.length - 2, Math.floor(scaled));
        const localT = scaled - idx;
        const p0 = CREEK_CENTERLINE[idx];
        const p1 = CREEK_CENTERLINE[idx + 1];
        const wx = p0.x + (p1.x - p0.x) * localT + Math.sin(i * 2.3 + t * 2.2) * 24;
        const wy = p0.y + (p1.y - p0.y) * localT;
        // Hide shimmer underneath bridge planks
        if (wy >= BRIDGE_RECT.y - 4 && wy <= BRIDGE_RECT.y + BRIDGE_RECT.h + 4) continue;
        const w = 8 + Math.sin(t * 4 + i) * 4;
        this.creekShimmerGfx.fillRect(wx - w / 2, wy, w, 2);
      }
    }

    // Gentle Dojo chimney smoke puffs
    const originX = DOJO_CENTER.x - 8;
    const originY = DOJO_CENTER.y - 126;
    for (const puff of this.chimneyPuffs) {
      puff.age += dt;
      if (puff.age >= puff.maxAge) {
        puff.age = 0;
        puff.circle.setPosition(originX, originY);
      }
      const p = puff.age / puff.maxAge;
      puff.circle.setPosition(
        originX + p * 32 + Math.sin(t * 2 + p * 4) * 5,
        originY - p * 48
      );
      puff.circle.setScale(0.75 + p * 0.9);
      puff.circle.setAlpha((1 - p) * 0.45);
    }
  }

  private cleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;

    this.persistPositionNow();

    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }

    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }

    if (this.unsubContent) {
      this.unsubContent();
      this.unsubContent = null;
    }

    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.keyupHandler) {
      window.removeEventListener('keyup', this.keyupHandler);
      this.keyupHandler = null;
    }
    if (this.blurHandler) {
      window.removeEventListener('blur', this.blurHandler);
      this.blurHandler = null;
    }

    this.pressedKeys.clear();
    this.clearRoamingEntities();

    if (this.hudEl) {
      this.hudEl.remove();
      this.hudEl = null;
    }
    this.promptEl = null;
    this.toastEl = null;
  }
}
