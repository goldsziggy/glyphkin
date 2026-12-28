import Phaser from 'phaser';
import type {
  BattleInitPayload,
  BattleResult,
  BiomeId,
  KeycapRelicDef,
  MonsterDefinition,
  MoveStickerDef,
  PartyMonster,
  PlayerSaveData,
  RunSnapshot,
  TrailNodeDef,
  TrailNodeType,
} from '../types';
import { BIOME_METADATA } from '../data/biomes';
import { contentRegistry } from '../data/registry';
import {
  computeMaxHpForSave,
  createNewSave,
  createPartyMonster,
  saveStore,
} from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager, type MusicTrackId } from '../audio/soundManager';
import { emitMilestone } from '../api/hostBus';
import {
  applyMonsterEvolution,
  resolveEvolutionTarget,
} from '../data/evolutionCatalog';
import {
  playEvolutionCutscene,
  playEvolutionSequence,
} from '../ui/EvolutionCutscene';
import {
  getCharacterTextureKey,
  loadCharacterAtlasLive,
  playCharacterAnim,
  queueCharacterAtlas,
} from '../art/lpcCharacter';
import { ensureMonsterTexture } from '../art/fallbackGuard';
import {
  SPRITE_ORIGIN_X,
  SPRITE_ORIGIN_Y,
  WORLD_SPRITE_SCALES,
} from '../world/mapMetrics';
import {
  advanceToNextAct,
  advanceTrailNode,
  createExpeditionRun,
  finalizeExpeditionRun,
} from '../roguelike/runManager';
import {
  draftTraitChoices,
  getSquadArchetypeTags,
} from '../roguelike/traitDrafter';
import {
  ensureOverlayStyles,
  openRunSummaryOverlay,
  openTraitDraftOverlay,
  type OverlayHandle,
} from '../ui/Overlays';
import {
  buildPartySnapshotsFromSave,
  multiplayerClient,
} from '../multiplayer/multiplayerClient';
import type { CoopExpeditionSnapshot } from '../multiplayer/types';

export interface TrailMapInitData {
  battleResult?: BattleResult;
  run?: RunSnapshot;
}

interface AssetStreamerHook {
  ensureBiomeLoaded?: (scene: Phaser.Scene, biomeId: BiomeId) => Promise<void> | void;
}

interface NodeVisual {
  node: TrailNodeDef;
  x: number;
  y: number;
  radius: number;
  container: Phaser.GameObjects.Container;
  ringGfx: Phaser.GameObjects.Graphics;
  hitZone: Phaser.GameObjects.Zone;
}

interface SparkleMote {
  dot: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  phase: number;
}

const NODE_STYLE: Record<
  TrailNodeType,
  { fill: number; border: number; glyph: string; label: string; badgeHex: string }
> = {
  wild_pack: {
    fill: 0x1d4d31,
    border: 0x5ee087,
    glyph: '⚔',
    label: 'Wild Pack',
    badgeHex: '#5ee087',
  },
  alpha_champion: {
    fill: 0x6b3214,
    border: 0xff9b3d,
    glyph: '★',
    label: 'Alpha',
    badgeHex: '#ff9b3d',
  },
  campfire_tea: {
    fill: 0x5e3b17,
    border: 0xffd166,
    glyph: '♨',
    label: 'Tea Camp',
    badgeHex: '#ffd166',
  },
  keysmith: {
    fill: 0x263b57,
    border: 0xe2b878,
    glyph: '⌨',
    label: 'Keysmith',
    badgeHex: '#e2b878',
  },
  aether_spring: {
    fill: 0x14485c,
    border: 0x5ce1ff,
    glyph: '✦',
    label: 'Spring',
    badgeHex: '#5ce1ff',
  },
  rebirth_shrine: {
    fill: 0x542c4d,
    border: 0xff8ad8,
    glyph: '❖',
    label: 'Rebirth',
    badgeHex: '#ff8ad8',
  },
  lexicon_trial: {
    fill: 0x352563,
    border: 0xb69cff,
    glyph: '✎',
    label: 'Trial',
    badgeHex: '#b69cff',
  },
  scribe_boss: {
    fill: 0x731922,
    border: 0xffd754,
    glyph: '♛',
    label: 'Scribe Boss',
    badgeHex: '#ffd754',
  },
};

const BIOME_PALETTES: Record<BiomeId, [number, number, number, number]> = {
  HomeRowMeadows: [0x214a35, 0x2f6841, 0x1d3b29, 0x8ef29b],
  CanopyReach: [0x173e5c, 0x22607d, 0x142c42, 0x7ae3ff],
  SunkenCaverns: [0x3d2219, 0x5e3120, 0x241410, 0xff9e57],
  TwinPeakCitadel: [0x2a3354, 0x454c73, 0x1b2136, 0xffe47a],
  ClockworkFoundry: [0x3b2c1a, 0x594123, 0x241a10, 0xf7b538],
  InkwellAbyss: [0x21173b, 0x362261, 0x130d24, 0xb89cff],
  CoralScriptReef: [0x114552, 0x1c6978, 0x0c2e38, 0x5df2e0],
  AmberglassDunes: [0x543118, 0x7d4c23, 0x38200f, 0xffbe6b],
  VerdantScriptorium: [0x19422b, 0x296643, 0x102b1c, 0x78f09c],
  PrismaticSpire: [0x301d4f, 0x4d2f7a, 0x1c1130, 0xf7a1e8],
};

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

function ensureTrailMapStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined') return;
  if (document.getElementById('gk-trail-css')) return;

  const style = document.createElement('style');
  style.id = 'gk-trail-css';
  style.textContent = `
    .gk-trail-hud {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 25;
    }
    .gk-trail-top {
      position: absolute;
      top: 12px;
      left: 14px;
      right: 14px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      flex-wrap: wrap;
    }
    .gk-trail-banner {
      padding: 8px 14px;
      display: flex;
      align-items: center;
      gap: 12px;
      pointer-events: auto;
    }
    .gk-trail-resources {
      padding: 8px 12px;
      display: flex;
      align-items: center;
      gap: 12px;
      pointer-events: auto;
      font-size: 12.5px;
    }
    .gk-trail-bottom {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 12px;
      flex-wrap: wrap;
    }
    .gk-trail-squad {
      padding: 8px 12px;
      display: flex;
      align-items: center;
      gap: 10px;
      pointer-events: auto;
    }
    .gk-trail-squad-slot {
      display: flex;
      align-items: center;
      gap: 7px;
      background: #141d28;
      border: 2px solid #41556e;
      border-radius: 6px;
      padding: 5px 8px;
      min-width: 138px;
    }
    .gk-trail-squad-slot.fainted {
      opacity: 0.55;
      border-color: #7d3636;
    }
    .gk-trail-preview {
      padding: 10px 14px;
      display: flex;
      align-items: center;
      gap: 14px;
      pointer-events: auto;
      max-width: min(560px, 92vw);
    }
    .gk-trail-toast {
      position: absolute;
      top: 76px;
      left: 50%;
      transform: translateX(-50%);
      padding: 9px 16px;
      font-size: 13px;
      font-weight: 800;
      color: #fff4d1;
      border-color: var(--gk-emerald) !important;
      display: none;
      text-align: center;
      max-width: min(540px, 90vw);
    }
  `;
  document.head.appendChild(style);
}

export class TrailMapScene extends Phaser.Scene {
  private initData: TrailMapInitData = {};
  private save!: PlayerSaveData;
  private run!: RunSnapshot;

  private backdropContainer!: Phaser.GameObjects.Container;
  private graphContainer!: Phaser.GameObjects.Container;
  private edgeGfx!: Phaser.GameObjects.Graphics;
  private pulseGfx!: Phaser.GameObjects.Graphics;
  private nodeVisuals: NodeVisual[] = [];
  private sparkles: SparkleMote[] = [];
  private coordMap = new Map<string, { x: number; y: number }>();
  private trainerSprite: Phaser.GameObjects.Sprite | null = null;
  private trainerShadow: Phaser.GameObjects.Ellipse | null = null;
  private companionSprite: Phaser.GameObjects.Sprite | null = null;
  private companionShadow: Phaser.GameObjects.Ellipse | null = null;
  private trainerPresetId = 'boy_cobalt';
  private walkingToNode = false;

  private selectedNodeId: string | null = null;
  private hudEl: HTMLDivElement | null = null;
  private toastEl: HTMLDivElement | null = null;
  private toastTimeout: number | null = null;

  private activeOverlay: OverlayHandle | null = null;
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  private transitioning = false;
  private cleanedUp = false;

  constructor() {
    super('TrailMapScene');
  }

  init(data?: TrailMapInitData): void {
    this.initData = data ?? {};
  }

  preload(): void {
    const preset =
      (gameRuntime.save ?? saveStore.getCachedSave())?.playerAppearance?.presetId ?? 'boy_cobalt';
    queueCharacterAtlas(this, preset);
  }

  create(): void {
    this.cleanedUp = false;
    this.transitioning = false;
    this.activeOverlay = null;
    this.selectedNodeId = null;
    this.nodeVisuals = [];
    this.sparkles = [];

    gameRuntime.setScreen('trail');
    ensureTrailMapStyles();

    const existing = gameRuntime.save ?? saveStore.getCachedSave();
    if (existing && existing.party.length > 0) {
      this.save = existing;
    } else {
      const starter = contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
      this.save = createNewSave(starter);
      gameRuntime.setSave(this.save);
    }

    const candidateRun = this.initData.run ?? this.save.activeRunSnapshot;
    if (candidateRun) {
      this.run = candidateRun;
      this.save.activeRunSnapshot = this.run;
    } else {
      this.run = createExpeditionRun(this.save);
    }

    soundManager.applySettings(this.save.settings);
    this.playActBiomeMusic();

    this.backdropContainer = this.add.container(0, 0).setDepth(0);
    this.graphContainer = this.add.container(0, 0).setDepth(10);
    this.edgeGfx = this.add.graphics().setDepth(8);
    this.pulseGfx = this.add.graphics().setDepth(14);

    this.ensureBiomeAssetsLoaded(this.run.actMap.biomeId);
    this.rebuildVisualMap();
    this.mountHud();
    this.installInputListeners();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    this.mountCoopExpeditionDock();

    if (this.initData.battleResult) {
      const res = this.initData.battleResult;
      this.initData.battleResult = undefined;
      this.handleIncomingBattleResult(res);
    } else {
      this.selectFirstAvailableNode();
      this.refreshHud();
    }
  }

  private playActBiomeMusic(): void {
    const track = (BIOME_METADATA[this.run.actMap.biomeId]?.exploreMusicTrack ||
      'home_row_meadows') as MusicTrackId;
    void soundManager.playMusic(track);
  }

  private getRunReceiptMeta() {
    const classDef = contentRegistry.getScribeClass(this.run.scribeClass);
    return {
      seed: this.run.seed,
      scribeClass: classDef?.name ?? this.run.scribeClass,
      squadIds: this.run.squad.map((m) => m.monsterId),
      relicCount: this.run.relicIds.length,
    };
  }

  private ensureBiomeAssetsLoaded(biomeId: BiomeId): void {
    if (typeof window === 'undefined') return;
    const streamer = (window as unknown as { __glyphkinAssetStreamer?: AssetStreamerHook })
      .__glyphkinAssetStreamer;
    if (typeof streamer?.ensureBiomeLoaded === 'function') {
      try {
        void Promise.resolve(streamer.ensureBiomeLoaded(this, biomeId)).then(() => {
          if (!this.cleanedUp && this.run?.actMap.biomeId === biomeId) {
            this.renderBackdrop();
          }
        });
      } catch {
        // Ignore optional streamer failure and keep procedural painterly backdrop
      }
    }
  }

  private hasValidTexture(key: string): boolean {
    if (!this.textures.exists(key)) return false;
    const tex = this.textures.get(key);
    return Boolean(tex && tex.key !== '__MISSING' && tex.source[0]?.width > 0);
  }

  private setHudVisible(visible: boolean): void {
    if (!this.hudEl) return;
    this.hudEl.style.display = visible ? '' : 'none';
  }

  private showToast(msg: string, durationMs = 3400): void {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.style.display = 'block';
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      if (this.toastEl) this.toastEl.style.display = 'none';
      this.toastTimeout = null;
    }, durationMs);
  }

  private persistRun(): void {
    this.run.updatedAt = Date.now();
    this.save.activeRunSnapshot = this.run;
    gameRuntime.setSave(this.save);
    void saveStore.save(this.save);
  }

  private renderBackdrop(): void {
    this.backdropContainer.removeAll(true);
    this.sparkles = [];

    const { width, height } = this.scale;
    const biome = BIOME_METADATA[this.run.actMap.biomeId];
    const [topCol, midCol, botCol, sparkCol] =
      BIOME_PALETTES[this.run.actMap.biomeId] ?? BIOME_PALETTES.HomeRowMeadows;

    if (biome && this.hasValidTexture(biome.trailBackdropKey)) {
      const img = this.add.image(width / 2, height / 2, biome.trailBackdropKey);
      const scale = Math.max(width / img.width, height / img.height);
      img.setScale(scale);
      const shade = this.add.rectangle(width / 2, height / 2, width, height, 0x0e1520, 0.56);
      this.backdropContainer.add([img, shade]);
    } else {
      // Rich painterly multi-band biome canvas gradient fallback
      const g = this.add.graphics();
      g.fillGradientStyle(topCol, topCol, midCol, midCol, 1);
      g.fillRect(0, 0, width, height * 0.52);
      g.fillGradientStyle(midCol, midCol, botCol, botCol, 1);
      g.fillRect(0, height * 0.52, width, height * 0.48);

      // Soft rolling ridge silhouettes for depth
      g.fillStyle(botCol, 0.55);
      g.fillEllipse(width * 0.22, height * 0.78, width * 0.78, height * 0.44);
      g.fillEllipse(width * 0.78, height * 0.82, width * 0.72, height * 0.42);
      g.fillStyle(0x0c131d, 0.35);
      g.fillRect(0, 0, width, height);

      // Subtle parchment map border frame lines
      g.lineStyle(2, 0xb88a4a, 0.35);
      g.strokeRoundedRect(34, 88, width - 68, height - 186, 14);
      this.backdropContainer.add(g);
    }

    // Parallax drifting biome sparkles
    for (let i = 0; i < 28; i++) {
      const dot = this.add.circle(
        Phaser.Math.Between(30, width - 30),
        Phaser.Math.Between(90, height - 90),
        Phaser.Math.Between(1, 3),
        sparkCol,
        0.38
      );
      this.backdropContainer.add(dot);
      this.sparkles.push({
        dot,
        vx: Phaser.Math.FloatBetween(6, 20),
        vy: Phaser.Math.FloatBetween(-10, -2),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }
  }

  private computeNodeCoords(node: TrailNodeDef): { x: number; y: number } {
    const { width, height } = this.scale;
    const leftPad = 112;
    const rightPad = width - 112;
    const stepX = (rightPad - leftPad) / 7; // ~151px column spacing (>= 130px standard!)
    const x = Math.round(leftPad + node.column * stepX);

    const laneYs = [height * 0.26, height * 0.50, height * 0.74]; // ~192px vertical spacing (>= 130px!)
    const baseY = laneYs[Math.max(0, Math.min(2, node.row))] ?? height * 0.50;
    const wave =
      node.column === 0 || node.column === 7
        ? 0
        : Math.round(Math.sin(node.column * 1.4 + node.row * 2.1) * 14);
    return { x, y: Math.round(baseY + wave) };
  }

  private getTrailHeadCoord(): { x: number; y: number } {
    const { height } = this.scale;
    if (this.run.actMap.currentNodeId) {
      const cur = this.coordMap.get(this.run.actMap.currentNodeId);
      if (cur) return { x: cur.x, y: cur.y };
    }
    return { x: 46, y: Math.round(height * 0.5) };
  }

  private spawnTrailWalkers(): void {
    this.trainerSprite?.destroy();
    this.trainerShadow?.destroy();
    this.companionSprite?.destroy();
    this.companionShadow?.destroy();

    const start = this.getTrailHeadCoord();
    this.trainerPresetId = this.save?.playerAppearance?.presetId || 'boy_cobalt';

    this.trainerShadow = this.add
      .ellipse(start.x, start.y + 4, 24, 8, 0x0b1017, 0.5)
      .setDepth(18);
    const lpcKey = getCharacterTextureKey(this.trainerPresetId);
    const hasLpc = this.textures.exists(lpcKey);
    this.trainerSprite = this.add
      .sprite(start.x, start.y + 2, hasLpc ? lpcKey : '__DEFAULT', hasLpc ? 'idle_right_0' : undefined)
      .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
      .setScale(WORLD_SPRITE_SCALES.trailMapTrainer) // 0.75x = 48x48 crisp pixel-snapped!
      .setDepth(20);

    if (hasLpc) {
      playCharacterAnim(this.trainerSprite, this, this.trainerPresetId, 'idle', 'right');
    } else {
      this.trainerSprite.setVisible(false);
      loadCharacterAtlasLive(this, this.trainerPresetId, () => {
        if (this.cleanedUp || !this.trainerSprite?.active) return;
        this.trainerSprite.setVisible(true);
        playCharacterAnim(this.trainerSprite, this, this.trainerPresetId, 'idle', 'right', true);
      });
    }

    // Tiny lead Glyphkin walking beside the LPC Trainer on the Trail Map
    const leadMon = this.run.squad[0];
    const leadDef = leadMon ? contentRegistry.getMonster(leadMon.monsterId) : null;
    if (leadDef) {
      const mKey = ensureMonsterTexture(this, leadDef, Boolean(leadMon?.pristineBond));
      const mFrame = this.textures.get(mKey)?.has('idle') ? 'idle' : '__BASE';
      this.companionShadow = this.add
        .ellipse(start.x - 26, start.y + 8, 18, 6, 0x0b1017, 0.42)
        .setDepth(17);
      this.companionSprite = this.add
        .sprite(start.x - 26, start.y + 6, mKey, mFrame)
        .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
        .setScale(WORLD_SPRITE_SCALES.trailMapFollower)
        .setFlipX(true)
        .setDepth(19);
    }
  }

  private walkAlongCurveToNode(targetNode: TrailNodeDef, onArrive: () => void): void {
    const dest = this.coordMap.get(targetNode.id);
    if (!dest || !this.trainerSprite || !this.trainerSprite.active) {
      onArrive();
      return;
    }

    const p0 = new Phaser.Math.Vector2(this.trainerSprite.x, this.trainerSprite.y);
    const p3 = new Phaser.Math.Vector2(dest.x, dest.y + 2);
    const midX = (p0.x + p3.x) * 0.5;
    const archY = Math.min(p0.y, p3.y) - 24;
    const p1 = new Phaser.Math.Vector2(midX - (p3.x - p0.x) * 0.16, archY);
    const p2 = new Phaser.Math.Vector2(midX + (p3.x - p0.x) * 0.16, archY);
    const curve = new Phaser.Curves.CubicBezier(p0, p1, p2, p3);

    const dx = p3.x - p0.x;
    const dy = p3.y - p0.y;
    const dir =
      Math.abs(dx) >= Math.abs(dy)
        ? dx >= 0
          ? 'right'
          : 'left'
        : dy >= 0
          ? 'down'
          : 'up';

    this.walkingToNode = true;
    playCharacterAnim(this.trainerSprite, this, this.trainerPresetId, 'walk', dir, true);
    soundManager.playSfx('trail_step', { gain: 0.72 });

    const progress = { t: 0 };
    const pt = new Phaser.Math.Vector2();
    const lagPt = new Phaser.Math.Vector2();
    this.tweens.add({
      targets: progress,
      t: 1,
      duration: 540,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (this.cleanedUp || !this.trainerSprite?.active) return;
        curve.getPoint(progress.t, pt);
        const rx = Math.round(pt.x);
        const ry = Math.round(pt.y);
        this.trainerSprite.setPosition(rx, ry);
        this.trainerShadow?.setPosition(rx, ry + 2);

        if (this.companionSprite?.active) {
          curve.getPoint(Math.max(0, progress.t - 0.16), lagPt);
          const hop = Math.abs(Math.sin(progress.t * Math.PI * 5)) * 5;
          const cx = Math.round(lagPt.x - 16);
          const cy = Math.round(lagPt.y + 4);
          this.companionSprite.setPosition(cx, Math.round(cy - hop));
          this.companionShadow?.setPosition(cx, cy + 2);
        }
      },
      onComplete: () => {
        this.walkingToNode = false;
        if (this.cleanedUp) return;
        playCharacterAnim(this.trainerSprite, this, this.trainerPresetId, 'idle', 'right');
        onArrive();
      },
    });
  }

  private rebuildVisualMap(): void {
    this.renderBackdrop();
    this.graphContainer.removeAll(true);
    this.nodeVisuals = [];

    const nodes = this.run.actMap.nodes;
    const coordMap = new Map<string, { x: number; y: number }>();
    for (const node of nodes) {
      coordMap.set(node.id, this.computeNodeCoords(node));
    }
    this.coordMap = coordMap;

    // Draw smooth curved dotted & glowing trail paths
    this.drawEdges(coordMap);

    // Draw tactile medallions for each node
    for (const node of nodes) {
      const pos = coordMap.get(node.id)!;
      const style = NODE_STYLE[node.type] ?? NODE_STYLE.wild_pack;
      const radius = node.type === 'scribe_boss' ? 32 : 24;

      const container = this.add.container(pos.x, pos.y);
      const ringGfx = this.add.graphics();
      const baseGfx = this.add.graphics();

      // Shadow
      baseGfx.fillStyle(0x0b1017, 0.55);
      baseGfx.fillCircle(0, 5, radius + 3);

      // Outer dark charcoal outline
      baseGfx.fillStyle(0x12171f, 1);
      baseGfx.fillCircle(0, 0, radius + 3);

      // Brass/status bezel
      const borderCol = node.cleared
        ? 0x7ee39b
        : node.available
          ? style.border
          : 0x52657c;
      const fillCol = node.cleared
        ? 0x1a3828
        : node.available
          ? style.fill
          : 0x1a2330;

      baseGfx.fillStyle(borderCol, 1);
      baseGfx.fillCircle(0, 0, radius);
      baseGfx.fillStyle(fillCol, 1);
      baseGfx.fillCircle(0, 0, radius - 3);

      // Glyph icon
      const iconText = this.add
        .text(0, -1, node.cleared ? '✓' : style.glyph, {
          fontFamily: 'Trebuchet MS, Segoe UI, sans-serif',
          fontSize: node.type === 'scribe_boss' ? '26px' : '20px',
          fontStyle: 'bold',
          color: node.cleared ? '#7ee39b' : node.available ? '#fff7dc' : '#7f93ab',
        })
        .setOrigin(0.5);

      // Compact pill label beneath node
      const labelText = this.add
        .text(0, radius + 14, style.label, {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: node.available ? '#f5efe0' : node.cleared ? '#8fe6ad' : '#8598b0',
          backgroundColor: '#141d28',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5);

      const hitZone = this.add
        .zone(0, 0, (radius + 10) * 2, (radius + 10) * 2)
        .setInteractive({ useHandCursor: node.available });

      hitZone.on('pointerover', () => {
        if (this.activeOverlay || this.transitioning) return;
        if (node.available) {
          this.selectedNodeId = node.id;
          this.refreshHud();
        }
      });

      hitZone.on('pointerdown', () => {
        if (this.activeOverlay || this.transitioning) return;
        if (node.available) {
          this.selectedNodeId = node.id;
          soundManager.playSfx('ui_click');
          this.enterSelectedNode();
        } else {
          this.showToast('Choose one of the glowing unlocked nodes ahead on your trail!');
        }
      });

      container.add([ringGfx, baseGfx, iconText, labelText, hitZone]);
      container.setAlpha(node.available || node.cleared ? 1 : 0.72);
      this.graphContainer.add(container);

      this.nodeVisuals.push({
        node,
        x: pos.x,
        y: pos.y,
        radius,
        container,
        ringGfx,
        hitZone,
      });
    }

    this.spawnTrailWalkers();
  }

  private drawEdges(coordMap: Map<string, { x: number; y: number }>): void {
    this.edgeGfx.clear();
    const byId = new Map(this.run.actMap.nodes.map((n) => [n.id, n]));

    const drawCurvedPath = (
      p1: { x: number; y: number },
      p2: { x: number; y: number },
      color: number,
      alpha: number,
      width: number,
      dotted: boolean
    ) => {
      const midX = (p1.x + p2.x) * 0.5;
      const archY = Math.min(p1.y, p2.y) - 22;
      const curve = new Phaser.Curves.CubicBezier(
        new Phaser.Math.Vector2(p1.x, p1.y),
        new Phaser.Math.Vector2(midX - (p2.x - p1.x) * 0.16, archY),
        new Phaser.Math.Vector2(midX + (p2.x - p1.x) * 0.16, archY),
        new Phaser.Math.Vector2(p2.x, p2.y)
      );
      if (dotted) {
        const pts = curve.getSpacedPoints(12);
        this.edgeGfx.fillStyle(color, alpha);
        for (const pt of pts) {
          this.edgeGfx.fillCircle(pt.x, pt.y, Math.max(1.8, width * 0.72));
        }
      } else {
        this.edgeGfx.lineStyle(width, color, alpha);
        curve.draw(this.edgeGfx, 20);
      }
    };

    for (const src of this.run.actMap.nodes) {
      const p1 = coordMap.get(src.id);
      if (!p1) continue;
      for (const nextId of src.nextIds) {
        const dst = byId.get(nextId);
        const p2 = coordMap.get(nextId);
        if (!dst || !p2) continue;

        const isActiveEdge =
          (src.id === this.run.actMap.currentNodeId && dst.available) ||
          (src.cleared && dst.available);
        const isClearedEdge = src.cleared && dst.cleared;

        if (isActiveEdge) {
          drawCurvedPath(p1, p2, 0x2ee877, 0.28, 6, false);
          drawCurvedPath(p1, p2, 0x7ee39b, 0.95, 3, true);
        } else if (isClearedEdge) {
          drawCurvedPath(p1, p2, 0xffd754, 0.9, 4, false);
        } else if (dst.column > (this.getCurrentColumn() ?? -1)) {
          drawCurvedPath(p1, p2, 0xd4a657, 0.56, 2.5, true);
        } else {
          drawCurvedPath(p1, p2, 0x455870, 0.28, 1.8, true);
        }
      }
    }
  }

  private getCurrentColumn(): number | null {
    if (!this.run.actMap.currentNodeId) return null;
    const cur = this.run.actMap.nodes.find((n) => n.id === this.run.actMap.currentNodeId);
    return cur ? cur.column : null;
  }

  private getAvailableNodes(): TrailNodeDef[] {
    return this.run.actMap.nodes
      .filter((n) => n.available && !n.cleared)
      .sort((a, b) => a.column - b.column || a.row - b.row);
  }

  private selectFirstAvailableNode(): void {
    const avail = this.getAvailableNodes();
    if (avail.length === 0) {
      this.selectedNodeId = null;
      return;
    }
    if (!this.selectedNodeId || !avail.some((n) => n.id === this.selectedNodeId)) {
      this.selectedNodeId = avail[0].id;
    }
  }

  private cycleSelectedNode(delta: number): void {
    const avail = this.getAvailableNodes();
    if (avail.length === 0) return;
    const idx = Math.max(
      0,
      avail.findIndex((n) => n.id === this.selectedNodeId)
    );
    const nextIdx = (idx + delta + avail.length) % avail.length;
    this.selectedNodeId = avail[nextIdx].id;
    soundManager.playSfx('ui_click');
    this.refreshHud();
  }

  update(time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    const t = time / 1000;
    const { width, height } = this.scale;

    for (const m of this.sparkles) {
      m.dot.x += m.vx * dt;
      m.dot.y += m.vy * dt;
      m.dot.alpha = 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(t * 2.2 + m.phase));
      if (m.dot.x > width + 10) m.dot.x = -10;
      if (m.dot.y < 70) m.dot.y = height - 70;
    }

    // Animated selection halo & current-node beacon
    this.pulseGfx.clear();
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);

    for (const vis of this.nodeVisuals) {
      if (vis.node.id === this.run.actMap.currentNodeId) {
        this.pulseGfx.lineStyle(3, 0xffd754, 0.5 + 0.45 * pulse);
        this.pulseGfx.strokeCircle(vis.x, vis.y, vis.radius + 7 + pulse * 3);
      }
      if (vis.node.id === this.selectedNodeId && vis.node.available) {
        this.pulseGfx.lineStyle(4, 0x2ee877, 0.65 + 0.35 * pulse);
        this.pulseGfx.strokeCircle(vis.x, vis.y, vis.radius + 8 + pulse * 5);
        // Beacon pointer arrow above selected node
        const tipY = vis.y - vis.radius - 13 - pulse * 4;
        this.pulseGfx.fillStyle(0x2ee877, 1);
        this.pulseGfx.fillTriangle(vis.x - 8, tipY - 10, vis.x + 8, tipY - 10, vis.x, tipY);
      }
    }
  }

  private mountHud(): void {
    const root = document.getElementById('hud-overlay-root') ?? document.body;
    if (this.hudEl) this.hudEl.remove();

    this.hudEl = document.createElement('div');
    this.hudEl.className = 'gk-trail-hud';
    root.appendChild(this.hudEl);
    this.refreshHud();
  }

  private refreshHud(): void {
    if (!this.hudEl || this.cleanedUp) return;

    const biome = BIOME_METADATA[this.run.actMap.biomeId];
    const classDef = contentRegistry.getScribeClass(this.run.scribeClass);
    const totalActsLabel =
      this.run.mode === 'endless_abyss'
        ? `ENDLESS ACT ${this.run.currentActIndex}`
        : `ACT ${this.run.currentActIndex}/${Math.max(...this.run.targetActs, this.run.currentActIndex)}`;

    const selectedNode = this.run.actMap.nodes.find((n) => n.id === this.selectedNodeId) ?? null;

    const squadHtml = this.run.squad
      .map((m, idx) => {
        const def = contentRegistry.getMonster(m.monsterId);
        const blot = m.inkBlotHp ?? 0;
        const hpRatio = m.maxHp > 0 ? Math.max(0, Math.min(1, m.currentHp / m.maxHp)) : 0;
        const blotRatio = m.maxHp > 0 ? Math.max(0, Math.min(0.5, blot / m.maxHp)) : 0;
        const iconSrc = def?.iconUrl || `./assets/icons/${encodeURIComponent(m.monsterId)}.webp`;
        return `
          <div class="gk-trail-squad-slot ${m.currentHp <= 0 ? 'fainted' : ''}">
            <div class="gk-icon-box" style="width:36px;height:36px;border-color:${
              idx === 0 ? 'var(--gk-brass-light)' : '#445770'
            };">
              <img src="${escapeHtml(iconSrc)}" alt="${escapeHtml(def?.name ?? m.monsterId)}" class="gk-pixel" style="width:32px;height:32px;" onerror="this.style.display='none';" />
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${escapeHtml(def?.name ?? m.monsterId)} ${m.pristineBond ? '<span class="gk-pristine-star">★</span>' : ''}
              </div>
              <div class="gk-mono" style="font-size:10px;color:var(--gk-muted);">Lv.${m.level} · ${m.currentHp}/${m.maxHp}${blot > 0 ? ` (-${blot})` : ''}</div>
              <div class="gk-hp-track" style="height:6px;margin-top:2px;position:relative;">
                <div class="gk-hp-fill" style="width:${Math.round(hpRatio * 100)}%;background:${hpColor(hpRatio)};"></div>
                ${
                  blotRatio > 0
                    ? `<div style="position:absolute;top:0;right:0;bottom:0;width:${Math.round(
                        blotRatio * 100
                      )}%;background:#7c3aed;"></div>`
                    : ''
                }
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const emptySlotCount = Math.max(0, 3 - this.run.squad.length);
    const emptySquadHtml = Array.from({ length: emptySlotCount })
      .map(
        (_, i) => `
          <div class="gk-trail-squad-slot" style="border-style:dashed;opacity:0.65;justify-content:center;text-align:center;">
            <div style="font-size:10.5px;color:var(--gk-muted);line-height:1.3;">
              <strong style="color:#9eb5cf;">Slot ${this.run.squad.length + i + 1}</strong><br/>
              Catch in battle
            </div>
          </div>
        `
      )
      .join('');

    const previewHtml = selectedNode
      ? `
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:14px;font-weight:800;color:${NODE_STYLE[selectedNode.type].badgeHex};">${escapeHtml(
              selectedNode.title
            )}</span>
            <span class="gk-mono" style="font-size:10.5px;color:var(--gk-muted);">Node ${selectedNode.column + 1}/8</span>
          </div>
          <div style="font-size:12px;color:var(--gk-ivory);margin-top:2px;">${escapeHtml(selectedNode.subtitle)}</div>
          ${
            selectedNode.rewardPreview
              ? `<div class="gk-mono" style="font-size:11px;color:var(--gk-emerald);margin-top:2px;">Reward: ${escapeHtml(
                  selectedNode.rewardPreview
                )}</div>`
              : ''
          }
        </div>
        <button class="gk-btn gk-btn-primary" data-action="enter-node">
          ENTER <span class="gk-keycap" style="margin-left:6px;height:20px;font-size:10px;">SPACE</span>
        </button>
      `
      : `<div style="font-size:12.5px;color:var(--gk-muted);">Act Complete — preparing next trail...</div>`;

    this.hudEl.innerHTML = `
      <div class="gk-trail-top">
        <div class="gk-panel gk-trail-banner">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="gk-mono" style="font-size:11px;font-weight:800;padding:2px 7px;border-radius:4px;background:#16202d;border:1px solid ${
                biome.accentHex
              };color:${biome.accentHex};">${totalActsLabel}</span>
              <strong style="font-size:16px;letter-spacing:0.06em;">${escapeHtml(biome.name.toUpperCase())}</strong>
            </div>
            <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);margin-top:2px;">
              Keys: ${escapeHtml(biome.keyboardFocusLabel)} · Class: ${escapeHtml(classDef?.name ?? this.run.scribeClass)} · Seed #${this.run.seed % 1000000}
            </div>
          </div>
        </div>

        <div class="gk-panel gk-trail-resources">
          <div class="gk-mono" title="Run-only Ink Drops (spent at Keysmith)">
            <span style="color:#63c8ff;font-weight:800;">● ${this.run.inkDrops}</span> <span style="color:var(--gk-muted);font-size:11px;">Drops</span>
          </div>
          <div class="gk-mono" title="Persistent Ink Shards earned this run">
            <span style="color:#c8b0ff;font-weight:800;">◆ ${this.run.inkShardsEarned}</span> <span style="color:var(--gk-muted);font-size:11px;">Shards</span>
          </div>
          <div class="gk-mono" title="Soul Prisms">
            <span style="color:#7ee39b;font-weight:800;">◇ ${this.run.soulPrisms}</span> <span style="color:var(--gk-muted);font-size:11px;">Prisms</span>
          </div>
          <div class="gk-mono" title="Active Keycap Relics">
            <span style="color:#ffd754;font-weight:800;">⌨ ${this.run.relicIds.length}</span> <span style="color:var(--gk-muted);font-size:11px;">Relics</span>
          </div>
          <button class="gk-btn gk-btn-sm" data-action="open-run-menu">Run Menu (ESC)</button>
        </div>
      </div>

      <div class="gk-panel gk-trail-toast" id="gk-trail-toast"></div>

      <div class="gk-trail-bottom">
        <div class="gk-panel gk-trail-squad">
          ${squadHtml}${emptySquadHtml}
        </div>
        <div class="gk-panel gk-trail-preview">
          ${previewHtml}
        </div>
      </div>
    `;

    this.toastEl = this.hudEl.querySelector<HTMLDivElement>('#gk-trail-toast');
    this.hudEl.querySelector('[data-action="enter-node"]')?.addEventListener('click', () => {
      this.enterSelectedNode();
    });
    this.hudEl.querySelector('[data-action="open-run-menu"]')?.addEventListener('click', () => {
      if (!this.activeOverlay && !this.transitioning) {
        this.openRunMenuModal();
      }
    });
  }

  private installInputListeners(): void {
    this.keydownHandler = (e: KeyboardEvent) => {
      if (this.cleanedUp || this.activeOverlay || this.transitioning) return;

      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        this.openRunMenuModal();
        return;
      }

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowLeft' ||
        e.key === 'w' ||
        e.key === 'W' ||
        e.key === 'a' ||
        e.key === 'A'
      ) {
        e.preventDefault();
        this.cycleSelectedNode(-1);
        return;
      }

      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowRight' ||
        e.key === 's' ||
        e.key === 'S' ||
        e.key === 'd' ||
        e.key === 'D'
      ) {
        e.preventDefault();
        this.cycleSelectedNode(1);
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) {
          this.enterSelectedNode();
        }
      }
    };
    window.addEventListener('keydown', this.keydownHandler);
  }

  private enterSelectedNode(): void {
    if (this.activeOverlay || this.transitioning || this.walkingToNode) return;
    const node = this.run.actMap.nodes.find((n) => n.id === this.selectedNodeId);
    if (!node || !node.available || node.cleared) return;

    soundManager.playSfx('ui_click');
    this.walkAlongCurveToNode(node, () => {
      if (this.cleanedUp) return;
      switch (node.type) {
        case 'wild_pack':
        case 'alpha_champion':
        case 'scribe_boss':
          this.launchCombatNode(node);
          break;
        case 'campfire_tea':
          this.openCampfireTeaModal(node);
          break;
        case 'keysmith':
          this.openKeysmithModal(node);
          break;
        case 'aether_spring':
        case 'lexicon_trial':
          this.openTypingTrialModal(node);
          break;
        case 'rebirth_shrine':
          this.openRebirthShrineModal(node);
          break;
      }
    });
  }

  private launchCombatNode(node: TrailNodeDef): void {
    if (this.transitioning) return;
    this.transitioning = true;

    const biome = BIOME_METADATA[this.run.actMap.biomeId];
    this.ensureBiomeAssetsLoaded(biome.id);

    // Persist active expedition snapshot cleanly without touching Overworld save.party
    this.persistRun();

    const enemyIds =
      node.enemyIds && node.enemyIds.length > 0 ? [...node.enemyIds] : [biome.bossId];
    const mode =
      node.type === 'scribe_boss'
        ? 'boss'
        : node.type === 'alpha_champion'
          ? 'alpha'
          : 'wild';
    const bossPersona =
      node.type === 'scribe_boss'
        ? contentRegistry.getScribeMasterForBiome(biome.id)
        : undefined;

    const payload: BattleInitPayload = {
      enemyMonsterId: enemyIds[0],
      enemyLevel: node.enemyLevel ?? biome.levelBand[0],
      enemyIds,
      mode,
      biomeId: biome.id,
      wordPackId: this.run.customWordPackId || biome.wordPackId,
      nodeId: node.id,
      actIndex: this.run.currentActIndex,
      returnScene: 'TrailMapScene',
      initialAether: { ...this.run.activeAetherBonus },
      trainerId: bossPersona?.id,
      encounterRank: node.type === 'scribe_boss' ? 'scribe_boss' : node.type === 'alpha_champion' ? 'alpha' : 'wild',
    };

    soundManager.playSfx('wild_alert', { gain: 0.9 });
    this.cameras.main.flash(180, 255, 248, 214);

    // Co-Op Expedition Battle when 2+ peers share the room!
    const room = multiplayerClient.getRoom();
    if (room && room.peers.length >= 2) {
      const expSquad = this.run.squad.map((m) => {
        const def = contentRegistry.getMonster(m.monsterId);
        return {
          uid: m.uid,
          monsterId: m.monsterId,
          name: m.nickname || def?.name || m.monsterId,
          element: def?.element ?? 'Ember',
          level: m.level,
          effectiveLevel: m.level,
          currentHp: m.currentHp,
          maxHp: m.maxHp,
          atk: 26 + m.level * 2,
          def: 24 + m.level * 2,
          spd: 24 + m.level * 2,
          pristineBond: Boolean(m.pristineBond),
          moves: m.moves.slice(0, 4),
          inkBlotHp: m.inkBlotHp ?? 0,
          shieldHp: 0,
        };
      });
      multiplayerClient.startCoopBattle({
        kind: node.type === 'scribe_boss' ? 'gym_master' : node.type === 'alpha_champion' ? 'alpha' : 'expedition',
        biomeId: biome.id,
        mapId: biome.id,
        label: `Expedition Act ${this.run.currentActIndex}: ${node.type.replace(/_/g, ' ')}`,
        enemyIds,
        enemyLevel: node.enemyLevel ?? biome.levelBand[0],
        trainerId: bossPersona?.id,
        encounterRank: payload.encounterRank,
        isExpedition: true,
        nodeId: node.id,
        initialSquad: expSquad.length > 0 ? expSquad : buildPartySnapshotsFromSave(this.save),
      });
      this.time.delayedCall(200, () => {
        if (!this.cleanedUp) {
          this.scene.start('MultiplayerBattleScene', {
            mode: 'coop',
            biomeId: biome.id,
            returnScene: 'TrailMapScene',
          });
        }
      });
      return;
    }

    this.time.delayedCall(200, () => {
      if (!this.cleanedUp) {
        this.scene.start('BattleScene', payload);
      }
    });
  }

  private handleIncomingBattleResult(result: BattleResult): void {
    // Sync post-battle run squad directly from activeRunSnapshot (preserving newly caught run allies & mode separation)
    if (this.save.activeRunSnapshot && this.save.activeRunSnapshot.squad.length > 0) {
      this.run.squad = this.save.activeRunSnapshot.squad.slice(0, 3).map((m) => ({
        ...m,
        traitIds: [...(m.traitIds ?? [])],
        stickerByMoveId: { ...(m.stickerByMoveId ?? {}) },
        moves: [...m.moves],
      }));
    }

    this.run.staggersTriggered += result.staggersTriggered ?? 0;
    this.run.parriesLanded += result.parriesLanded ?? 0;

    if (result.outcome === 'lost') {
      const receiptMeta = this.getRunReceiptMeta();
      const summary = finalizeExpeditionRun(this.save, this.run, false);
      this.setHudVisible(false);
      this.activeOverlay = openRunSummaryOverlay({
        summary,
        receiptMeta,
        onReturnToSanctuary: () => {
          this.activeOverlay = null;
          this.scene.start('TitleScene');
        },
      });
      return;
    }

    if (result.outcome === 'fled') {
      this.persistRun();
      this.rebuildVisualMap();
      this.selectFirstAvailableNode();
      this.refreshHud();
      this.showToast('Retreated safely to the trail fork.');
      return;
    }

    // Victory or Capture!
    this.run.battlesWon += 1;
    const clearedNode =
      this.run.actMap.nodes.find((n) => n.id === result.nodeId) ??
      this.getAvailableNodes()[0];

    // Award Ink Drops (honoring Calligrapher's Ink Bottle 1.35x relic!)
    const baseDrops =
      result.inkDropsGained ??
      (clearedNode?.type === 'scribe_boss'
        ? 55 + this.run.currentActIndex * 10
        : clearedNode?.type === 'alpha_champion'
          ? 34 + this.run.currentActIndex * 6
          : 18 + this.run.currentActIndex * 4);
    const dropMult = this.run.relicIds.includes('rel_ink_reservoir') ? 1.35 : 1.0;
    const gainedDrops = Math.round(baseDrops * dropMult);
    this.run.inkDrops += gainedDrops;

    // Apply Walnut Wrist Rest post-battle heal relic if owned
    if (this.run.relicIds.includes('rel_amber_wristrest')) {
      for (const m of this.run.squad) {
        if (m.currentHp > 0) {
          const effMax = Math.max(1, m.maxHp - (m.inkBlotHp ?? 0));
          m.currentHp = Math.min(effMax, m.currentHp + Math.ceil(m.maxHp * 0.1));
        }
      }
    }

    if (clearedNode) {
      advanceTrailNode(this.run, clearedNode.id);
    }
    this.persistRun();
    this.rebuildVisualMap();
    this.selectFirstAvailableNode();
    this.refreshHud();

    // Sequential post-combat reward queue: Trait Draft(s) -> Alpha Relic Draft -> Boss Act Advance / Summary
    const leveledIndices =
      result.leveledUpPartyIndices && result.leveledUpPartyIndices.length > 0
        ? [...result.leveledUpPartyIndices]
        : result.leveledUp
          ? [0]
          : [];

    const afterRelics = () => {
      if (clearedNode?.type === 'scribe_boss') {
        const hasNextAct = advanceToNextAct(this.save, this.run);
        if (hasNextAct) {
          const nextBiome = BIOME_METADATA[this.run.actMap.biomeId];
          this.ensureBiomeAssetsLoaded(nextBiome.id);
          this.playActBiomeMusic();
          this.rebuildVisualMap();
          this.selectFirstAvailableNode();
          this.setHudVisible(true);
          this.refreshHud();
          soundManager.playSfx('capture_fanfare');
          this.showToast(`Act Cleared! Welcome to Act ${this.run.currentActIndex}: ${nextBiome.name}!`, 4400);
        } else {
          const receiptMeta = this.getRunReceiptMeta();
          const summary = finalizeExpeditionRun(this.save, this.run, true);
          soundManager.playSfx('capture_fanfare');
          this.setHudVisible(false);
          this.activeOverlay = openRunSummaryOverlay({
            summary,
            receiptMeta,
            onReturnToSanctuary: () => {
              this.activeOverlay = null;
              this.scene.start('TitleScene');
            },
          });
        }
      } else {
        this.setHudVisible(true);
        this.refreshHud();
        if (result.outcome === 'caught' && result.caughtMonster) {
          const caughtDef = contentRegistry.getMonster(result.caughtMonster.monsterId);
          const inSquadNow = this.run.squad.some((m) => m.uid === result.caughtMonster?.uid);
          this.showToast(
            inSquadNow
              ? `${caughtDef?.name ?? result.enemyName} joined your expedition squad! (+${gainedDrops} Ink Drops)`
              : `${caughtDef?.name ?? result.enemyName} saved to Soul Mementos! (+${gainedDrops} Ink Drops)`
          );
        } else {
          this.showToast(`Victory! +${gainedDrops} Ink Drops earned.`);
        }
      }
    };

    const afterTraits = () => {
      if (clearedNode?.type === 'alpha_champion') {
        this.openAlphaRelicDraftModal(afterRelics);
      } else {
        afterRelics();
      }
    };

    const processNextTraitDraft = () => {
      const nextIdx = leveledIndices.shift();
      if (nextIdx === undefined) {
        afterTraits();
        return;
      }
      const member = this.run.squad[nextIdx] ?? this.run.squad[0];
      if (!member) {
        afterTraits();
        return;
      }
      const ownedTraits = Array.from(
        new Set(this.run.squad.flatMap((m) => m.traitIds ?? []))
      );
      const initialChoices = draftTraitChoices(
        this.run.squad,
        ownedTraits,
        3,
        Math.random,
        this.run.scribeClass
      );
      if (initialChoices.length === 0) {
        processNextTraitDraft();
        return;
      }

      this.setHudVisible(false);
      this.activeOverlay = openTraitDraftOverlay({
        targetMember: member,
        squad: this.run.squad,
        choices: initialChoices,
        rerollsRemaining: this.run.rerollsRemaining,
        onReroll: () => {
          this.run.rerollsRemaining = Math.max(0, this.run.rerollsRemaining - 1);
          this.persistRun();
          const fresh = draftTraitChoices(
            this.run.squad,
            ownedTraits,
            3,
            Math.random,
            this.run.scribeClass
          );
          return { choices: fresh, rerollsRemaining: this.run.rerollsRemaining };
        },
        onSelect: (trait) => {
          this.activeOverlay = null;
          member.traitIds = [...(member.traitIds ?? []), trait.id];
          this.persistRun();
          processNextTraitDraft();
        },
      });
    };

    if (result.evolutions && result.evolutions.length > 0) {
      this.setHudVisible(false);
      void playEvolutionSequence(result.evolutions).then(() => {
        if (!this.cleanedUp) {
          this.spawnTrailWalkers();
          processNextTraitDraft();
        }
      });
    } else {
      processNextTraitDraft();
    }
  }

  private completeUtilityNode(node: TrailNodeDef, toastMessage: string): void {
    advanceTrailNode(this.run, node.id);
    this.persistRun();
    this.rebuildVisualMap();
    this.selectFirstAvailableNode();
    this.setHudVisible(true);
    this.refreshHud();
    this.showToast(toastMessage);
  }

  private createSimpleModal(ariaLabel: string): {
    backdrop: HTMLDivElement;
    close: () => void;
    onEsc: (cb: () => void) => void;
  } {
    const root = document.getElementById('hud-overlay-root') ?? document.body;
    this.setHudVisible(false);
    const backdrop = document.createElement('div');
    backdrop.className = 'gk-modal-backdrop gk-interactive';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', ariaLabel);

    let closed = false;
    let escCallback: (() => void) | null = null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && escCallback) {
        e.preventDefault();
        e.stopPropagation();
        escCallback();
      }
    };
    window.addEventListener('keydown', onKey, true);

    const close = () => {
      if (closed) return;
      closed = true;
      window.removeEventListener('keydown', onKey, true);
      backdrop.remove();
      this.activeOverlay = null;
      this.setHudVisible(true);
    };

    root.appendChild(backdrop);
    this.activeOverlay = { close };

    return {
      backdrop,
      close,
      onEsc: (cb) => {
        escCallback = cb;
      },
    };
  }

  // ── Node Modal: Alpha Champion Free Keycap Relic Draft ──
  private openAlphaRelicDraftModal(onDone: () => void): void {
    const unowned = contentRegistry
      .listRelics()
      .filter((r) => !this.run.relicIds.includes(r.id));
    if (unowned.length === 0) {
      onDone();
      return;
    }

    const pool = [...unowned];
    const choices: KeycapRelicDef[] = [];
    while (choices.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      choices.push(pool.splice(idx, 1)[0]);
    }

    const modal = this.createSimpleModal('Alpha Keycap Relic Draft');
    const cardsHtml = choices
      .map(
        (rel, i) => `
        <button class="gk-trait-card rarity-${rel.rarity === 'epic' ? 'mythic' : rel.rarity}" data-pick-rel="${i}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="gk-keycap">${i + 1}</span>
            <span class="gk-mono" style="font-size:10.5px;color:var(--gk-brass-light);text-transform:uppercase;">${escapeHtml(
              rel.slot
            )} · ${escapeHtml(rel.rarity)}</span>
          </div>
          <strong style="font-size:15px;">${escapeHtml(rel.name)}</strong>
          <p style="margin:0;font-size:12.5px;line-height:1.45;color:#d6e3f0;">${escapeHtml(
            rel.description
          )}</p>
        </button>
      `
      )
      .join('');

    modal.backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:860px;">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">ALPHA SPOILS — DRAFT A KEYCAP RELIC</h2>
            <div style="font-size:12px;color:var(--gk-muted);">Claim 1 Keycap Relic free for defeating the Alpha Champion!</div>
          </div>
        </div>
        <div class="gk-modal-body">
          <div class="gk-trait-grid">${cardsHtml}</div>
        </div>
      </div>
    `;

    modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-pick-rel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = choices[Number(btn.dataset.pickRel ?? 0)];
        if (picked) {
          this.run.relicIds.push(picked.id);
          if (picked.id === 'rel_hotswap_pcb') {
            this.run.rerollsRemaining += 1;
          }
          soundManager.playSfx('level_up');
          this.persistRun();
        }
        modal.close();
        onDone();
      });
    });
  }

  // ── Node Modal: Campfire Tea (Brew Tea OR Apply Free Move Sticker) ──
  private openCampfireTeaModal(node: TrailNodeDef): void {
    const teaRank = this.save.sanctuaryUpgrades?.['upg_campfire_tea'] ?? 0;
    const healPct = Math.min(100, 60 + teaRank * 15);
    const cleansePct = Math.min(100, 50 + teaRank * 15);

    const stickers = contentRegistry.listStickers();
    const stickerPool = [...stickers];
    const offeredStickers: MoveStickerDef[] = [];
    while (offeredStickers.length < 3 && stickerPool.length > 0) {
      offeredStickers.push(stickerPool.splice(Math.floor(Math.random() * stickerPool.length), 1)[0]);
    }

    const modal = this.createSimpleModal('Campfire Tea');
    let subView: 'choice' | 'sticker' | 'train' = 'choice';
    let selectedSticker: MoveStickerDef | null = offeredStickers[0] ?? null;

    const render = () => {
      if (subView === 'choice') {
        modal.backdrop.innerHTML = `
          <div class="gk-panel gk-modal-compact" style="width:min(760px,95vw);gap:14px;">
            <div class="gk-modal-header" style="margin-bottom:0;">
              <div>
                <h2 class="gk-modal-title">CAMPFIRE TEA REST</h2>
                <div style="font-size:12px;color:var(--gk-muted);">Warm kettle steam rises along the trail. Choose one camp action:</div>
              </div>
              <button class="gk-btn gk-btn-sm" data-action="cancel">Back</button>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:12px;">
              <div style="background:#172722;border:2px solid var(--gk-emerald);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;">
                <strong style="font-size:15.5px;color:var(--gk-emerald);">♨ Brew Campfire Tea</strong>
                <div style="font-size:12.5px;line-height:1.45;color:#d6f5e3;flex:1;">
                  Restore <strong>${healPct}% Max HP</strong> and cleanse <strong>${cleansePct}% Ink Blot</strong> corruption across every living squad member.
                </div>
                <button class="gk-btn gk-btn-primary" data-action="brew-tea">Brew &amp; Rest</button>
              </div>

              <div style="background:#262119;border:2px solid var(--gk-amber);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;">
                <strong style="font-size:15.5px;color:var(--gk-amber);">✦ Apply Move Sticker</strong>
                <div style="font-size:12.5px;line-height:1.45;color:#f7e4c1;flex:1;">
                  Choose 1 of 3 free calligraphy stickers and affix it directly to any move on your squad!
                </div>
                <button class="gk-btn gk-btn-amber" data-action="choose-sticker">Browse Free Stickers</button>
              </div>

              <div style="background:#1c2235;border:2px solid #7ce8ff;border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;">
                <strong style="font-size:15.5px;color:#7ce8ff;">⬆ Partner Ascension Drill</strong>
                <div style="font-size:12.5px;line-height:1.45;color:#dceeff;flex:1;">
                  Train 1 partner <strong>+2 Levels</strong> by firelight—immediately triggering <strong>Mid-Run Evolution</strong> if they reach their threshold!
                </div>
                <button class="gk-btn" style="border-color:#7ce8ff;color:#e4f7ff;" data-action="choose-train">Train &amp; Ascend</button>
              </div>
            </div>
          </div>
        `;

        modal.backdrop.querySelector('[data-action="cancel"]')?.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          modal.close();
        });

        modal.backdrop.querySelector('[data-action="brew-tea"]')?.addEventListener('click', () => {
          for (const m of this.run.squad) {
            if (m.currentHp <= 0) continue;
            const blot = m.inkBlotHp ?? 0;
            m.inkBlotHp = Math.max(0, Math.floor(blot * (1 - cleansePct / 100)));
            const effMax = Math.max(1, m.maxHp - m.inkBlotHp);
            m.currentHp = Math.min(effMax, m.currentHp + Math.ceil((m.maxHp * healPct) / 100));
          }
          soundManager.playSfx('dojo_heal');
          modal.close();
          this.completeUtilityNode(node, `Campfire Tea restored ${healPct}% HP & cleansed ${cleansePct}% Ink Blot!`);
        });

        modal.backdrop.querySelector('[data-action="choose-sticker"]')?.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          subView = 'sticker';
          render();
        });

        modal.backdrop.querySelector('[data-action="choose-train"]')?.addEventListener('click', () => {
          soundManager.playSfx('ui_click');
          subView = 'train';
          render();
        });
      } else if (subView === 'train') {
        const trainRows = this.run.squad
          .map((m, mIdx) => {
            const def = contentRegistry.getMonster(m.monsterId);
            const nextLv = Math.min(50, m.level + 2);
            const previewMon: PartyMonster = { ...m, level: nextLv };
            const evoTarget = def ? resolveEvolutionTarget(previewMon, def) : null;
            const evoDef = evoTarget ? contentRegistry.getMonster(evoTarget.toId) : undefined;
            const evoHint = evoDef
              ? `<span style="color:#ffd754;font-weight:800;">✦ Evolves into ${escapeHtml(evoDef.name)}!</span>`
              : def?.evolution
                ? `<span style="color:var(--gk-muted);">Evolves at Lv.${def.evolution.minLevel}</span>`
                : `<span style="color:var(--gk-muted);">Peak Form</span>`;
            return `
              <div style="background:#17212e;border:1.5px solid ${
                evoDef ? '#ffd754' : '#3c5068'
              };border-radius:7px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="font-size:13.5px;font-weight:800;">${escapeHtml(
                    def?.name ?? m.monsterId
                  )} <span class="gk-mono" style="color:#7ce8ff;">Lv.${m.level} → Lv.${nextLv}</span></div>
                  <div style="font-size:11.5px;margin-top:2px;">${evoHint}</div>
                </div>
                <button class="gk-btn gk-btn-sm ${evoDef ? 'gk-btn-amber' : 'gk-btn-primary'}" data-train-midx="${mIdx}">
                  ${evoDef ? `✦ Ascend to ${escapeHtml(evoDef.name)}` : 'Train +2 Levels'}
                </button>
              </div>
            `;
          })
          .join('');

        modal.backdrop.innerHTML = `
          <div class="gk-panel gk-modal-compact" style="width:min(620px,94vw);gap:12px;">
            <div class="gk-modal-header" style="margin-bottom:0;">
              <div>
                <h2 class="gk-modal-title">PARTNER ASCENSION DRILL</h2>
                <div style="font-size:12px;color:var(--gk-muted);">Select 1 squad partner to train +2 Levels (and evolve if ready):</div>
              </div>
              <button class="gk-btn gk-btn-sm" data-action="back-choice">Back</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">${trainRows}</div>
          </div>
        `;

        modal.backdrop.querySelector('[data-action="back-choice"]')?.addEventListener('click', () => {
          subView = 'choice';
          render();
        });

        modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-train-midx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mIdx = Number(btn.dataset.trainMidx ?? 0);
            const target = this.run.squad[mIdx];
            if (!target) return;
            const fromDef = contentRegistry.getMonster(target.monsterId);
            const oldMax = target.maxHp;
            target.level = Math.min(50, target.level + 2);
            if (fromDef) {
              target.maxHp = computeMaxHpForSave(fromDef.baseStats.hp, target.level);
              const hpGain = Math.max(4, target.maxHp - oldMax);
              if (target.currentHp > 0) {
                const effMax = Math.max(1, target.maxHp - (target.inkBlotHp ?? 0));
                target.currentHp = Math.min(effMax, target.currentHp + hpGain);
              }
            }
            const evoTarget = fromDef ? resolveEvolutionTarget(target, fromDef) : null;
            const toDef = evoTarget ? contentRegistry.getMonster(evoTarget.toId) : undefined;
            if (fromDef && evoTarget && toDef) {
              const rec = applyMonsterEvolution(target, fromDef, toDef, mIdx, evoTarget.isSplit);
              const prevLex = this.save.lexidex[toDef.id];
              this.save.lexidex[toDef.id] = {
                seen: true,
                caught: true,
                pristine: Boolean(prevLex?.pristine || target.pristineBond),
                caughtCount: Math.max(1, (prevLex?.caughtCount ?? 0) + 1),
              };
              if (!this.save.soulMementos.includes(toDef.id)) {
                this.save.soulMementos.push(toDef.id);
              }
              soundManager.playSfx('level_up');
              modal.close();
              this.setHudVisible(false);
              void playEvolutionCutscene(rec).then(() => {
                if (!this.cleanedUp) {
                  this.spawnTrailWalkers();
                  this.completeUtilityNode(
                    node,
                    `✦ ${fromDef.name} evolved into ${toDef.name} (Lv.${target.level}) at Campfire!`
                  );
                }
              });
              return;
            }
            soundManager.playSfx('level_up');
            modal.close();
            this.completeUtilityNode(
              node,
              `${fromDef?.name ?? target.monsterId} trained to Lv.${target.level} by the campfire!`
            );
          });
        });
      } else {
        const stickerBtns = offeredStickers
          .map(
            (stk) => `
            <button class="gk-class-card ${selectedSticker?.id === stk.id ? 'selected' : ''}" data-pick-stk="${escapeHtml(
              stk.id
            )}">
              <strong style="font-size:13.5px;color:var(--gk-amber);">${escapeHtml(stk.name)}</strong>
              <div style="font-size:11.5px;color:#d6e2f0;">${escapeHtml(stk.description)}</div>
            </button>
          `
          )
          .join('');

        const squadMoveRows = this.run.squad
          .map((m, mIdx) => {
            const def = contentRegistry.getMonster(m.monsterId);
            const moveBtns = m.moves
              .map((mid) => {
                const mv = contentRegistry.getMove(mid);
                const existingStk = m.stickerByMoveId?.[mid]
                  ? contentRegistry.getSticker(m.stickerByMoveId[mid])?.name
                  : null;
                return `
                  <button class="gk-btn gk-btn-sm" data-apply-mid="${escapeHtml(mid)}" data-midx="${mIdx}">
                    ${escapeHtml(mv?.word ?? mid)}${existingStk ? ` [${escapeHtml(existingStk)}]` : ''}
                  </button>
                `;
              })
              .join(' ');
            return `
              <div style="background:#17212e;border:1px solid #3c5068;border-radius:6px;padding:8px 10px;">
                <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">${escapeHtml(
                  def?.name ?? m.monsterId
                )} (Lv.${m.level})</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">${moveBtns}</div>
              </div>
            `;
          })
          .join('');

        modal.backdrop.innerHTML = `
          <div class="gk-panel gk-modal-shell" style="max-width:740px;">
            <div class="gk-modal-header">
              <div>
                <h2 class="gk-modal-title">AFFIX FREE MOVE STICKER</h2>
                <div style="font-size:12px;color:var(--gk-muted);">1. Pick a Sticker · 2. Click the move to emboss it!</div>
              </div>
              <button class="gk-btn gk-btn-sm" data-action="back-choice">Back</button>
            </div>
            <div class="gk-modal-body">
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;">${stickerBtns}</div>
              <h3 class="gk-section-heading">Select Move to Emboss with "${escapeHtml(selectedSticker?.name ?? '')}"</h3>
              <div style="display:flex;flex-direction:column;gap:8px;">${squadMoveRows}</div>
            </div>
          </div>
        `;

        modal.backdrop.querySelector('[data-action="back-choice"]')?.addEventListener('click', () => {
          subView = 'choice';
          render();
        });
        modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-pick-stk]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedSticker = offeredStickers.find((s) => s.id === btn.dataset.pickStk) ?? selectedSticker;
            soundManager.playSfx('ui_click');
            render();
          });
        });
        modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-apply-mid]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mid = btn.dataset.applyMid;
            const mIdx = Number(btn.dataset.midx ?? 0);
            const target = this.run.squad[mIdx];
            if (!mid || !target || !selectedSticker) return;
            if (!target.stickerByMoveId) target.stickerByMoveId = {};
            target.stickerByMoveId[mid] = selectedSticker.id;
            soundManager.playSfx('level_up');
            modal.close();
            const mv = contentRegistry.getMove(mid);
            this.completeUtilityNode(
              node,
              `Embossed "${selectedSticker.name}" onto ${mv?.word ?? mid}!`
            );
          });
        });
      }
    };

    modal.onEsc(() => modal.close());
    render();
  }

  // ── Node Modal: Keysmith Peddler Shop ──
  private openKeysmithModal(node: TrailNodeDef): void {
    const permitRank = this.save.sanctuaryUpgrades?.['upg_keysmith_slots'] ?? 0;
    const discountMult = Math.max(0.6, 1 - permitRank * 0.1);
    const relicSlotCount = 3 + permitRank;

    const unownedRelics = contentRegistry
      .listRelics()
      .filter((r) => !this.run.relicIds.includes(r.id));
    const stockRelics: KeycapRelicDef[] = [];
    const relPool = [...unownedRelics];
    while (stockRelics.length < relicSlotCount && relPool.length > 0) {
      stockRelics.push(relPool.splice(Math.floor(Math.random() * relPool.length), 1)[0]);
    }

    const stkPool = [...contentRegistry.listStickers()];
    const stockStickers: MoveStickerDef[] = [];
    while (stockStickers.length < 3 && stkPool.length > 0) {
      stockStickers.push(stkPool.splice(Math.floor(Math.random() * stkPool.length), 1)[0]);
    }

    const boughtRelics = new Set<string>();
    const boughtStickers = new Set<string>();
    let pendingSticker: MoveStickerDef | null = null;
    const prismPrice = Math.max(10, Math.round(25 * discountMult));

    const modal = this.createSimpleModal('Keysmith Peddler');

    const render = () => {
      const priceOf = (base: number) => Math.max(10, Math.round(base * discountMult));

      if (pendingSticker) {
        const moveRows = this.run.squad
          .map((m, mIdx) => {
            const def = contentRegistry.getMonster(m.monsterId);
            return `
              <div style="background:#17212e;border:1px solid #3d5168;border-radius:6px;padding:8px 10px;">
                <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">${escapeHtml(
                  def?.name ?? m.monsterId
                )}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${m.moves
                    .map((mid) => {
                      const mv = contentRegistry.getMove(mid);
                      return `<button class="gk-btn gk-btn-sm gk-btn-amber" data-affix-mid="${escapeHtml(
                        mid
                      )}" data-midx="${mIdx}">${escapeHtml(mv?.word ?? mid)}</button>`;
                    })
                    .join('')}
                </div>
              </div>
            `;
          })
          .join('');

        modal.backdrop.innerHTML = `
          <div class="gk-panel gk-modal-compact" style="width:min(620px,94vw);gap:12px;">
            <h2 class="gk-modal-title">AFFIX "${escapeHtml(pendingSticker.name.toUpperCase())}"</h2>
            <div style="font-size:12.5px;color:#cfe2f5;">${escapeHtml(pendingSticker.description)}</div>
            <div style="display:flex;flex-direction:column;gap:8px;">${moveRows}</div>
          </div>
        `;

        modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-affix-mid]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mid = btn.dataset.affixMid;
            const target = this.run.squad[Number(btn.dataset.midx ?? 0)];
            if (mid && target && pendingSticker) {
              if (!target.stickerByMoveId) target.stickerByMoveId = {};
              target.stickerByMoveId[mid] = pendingSticker.id;
              soundManager.playSfx('level_up');
              pendingSticker = null;
              this.persistRun();
              render();
            }
          });
        });
        return;
      }

      const relicCards = stockRelics
        .map((rel) => {
          const sold = boughtRelics.has(rel.id);
          const cost = priceOf(rel.costDrops);
          const canBuy = !sold && this.run.inkDrops >= cost;
          return `
            <div style="background:#18222f;border:2px solid ${sold ? '#3a4a5e' : '#506785'};border-radius:7px;padding:9px 10px;display:flex;flex-direction:column;gap:5px;opacity:${
              sold ? 0.5 : 1
            };">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:13px;">${escapeHtml(rel.name)}</strong>
                <span class="gk-mono" style="font-size:10px;color:var(--gk-muted);text-transform:uppercase;">${escapeHtml(
                  rel.slot
                )}</span>
              </div>
              <div style="font-size:11.5px;color:#cad8e8;flex:1;">${escapeHtml(rel.description)}</div>
              <button class="gk-btn gk-btn-sm ${canBuy ? 'gk-btn-primary' : ''}" data-buy-rel="${escapeHtml(
                rel.id
              )}" ${canBuy ? '' : 'disabled style="opacity:0.45;cursor:not-allowed;"'}>
                ${sold ? 'Purchased' : `Buy · ${cost} Drops`}
              </button>
            </div>
          `;
        })
        .join('');

      const stickerCards = stockStickers
        .map((stk) => {
          const sold = boughtStickers.has(stk.id);
          const cost = priceOf(stk.costDrops);
          const canBuy = !sold && this.run.inkDrops >= cost;
          return `
            <div style="background:#18222f;border:2px solid ${sold ? '#3a4a5e' : '#6b532f'};border-radius:7px;padding:9px 10px;display:flex;flex-direction:column;gap:5px;opacity:${
              sold ? 0.5 : 1
            };">
              <strong style="font-size:13px;color:var(--gk-amber);">${escapeHtml(stk.name)}</strong>
              <div style="font-size:11.5px;color:#cad8e8;flex:1;">${escapeHtml(stk.description)}</div>
              <button class="gk-btn gk-btn-sm ${canBuy ? 'gk-btn-amber' : ''}" data-buy-stk="${escapeHtml(
                stk.id
              )}" ${canBuy ? '' : 'disabled style="opacity:0.45;cursor:not-allowed;"'}>
                ${sold ? 'Applied' : `Buy & Affix · ${cost} Drops`}
              </button>
            </div>
          `;
        })
        .join('');

      modal.backdrop.innerHTML = `
        <div class="gk-panel gk-modal-shell">
          <div class="gk-modal-header">
            <div>
              <h2 class="gk-modal-title">KEYSMITH PEDDLER</h2>
              <div style="font-size:12px;color:var(--gk-muted);">
                Spend run-only Ink Drops on Keycap Relics, Move Stickers &amp; Soul Prisms${
                  permitRank > 0 ? ` (${permitRank * 10}% Guild Discount Active!)` : ''
                }.
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="gk-mono" style="background:#162838;border:2px solid #63c8ff;border-radius:6px;padding:5px 12px;font-size:13px;font-weight:800;color:#c2f0ff;">
                ● ${this.run.inkDrops} DROPS
              </div>
              <button class="gk-btn gk-btn-sm gk-btn-primary" data-action="leave-shop">Continue Trail</button>
            </div>
          </div>

          <div class="gk-modal-body">
            <h3 class="gk-section-heading">Keycap Relics</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-bottom:12px;">${relicCards}</div>

            <h3 class="gk-section-heading">Move Stickers &amp; Supplies</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;">
              ${stickerCards}
              <div style="background:#172722;border:2px solid #3f7a58;border-radius:7px;padding:9px 10px;display:flex;flex-direction:column;gap:5px;">
                <strong style="font-size:13px;color:var(--gk-emerald);">◇ Soul Prism (Owned: ${this.run.soulPrisms})</strong>
                <div style="font-size:11.5px;color:#cad8e8;flex:1;">Stock up on Soul Prisms for capturing wild Glyphkin &amp; unlocking Soul Mementos!</div>
                <button class="gk-btn gk-btn-sm ${
                  this.run.inkDrops >= prismPrice ? 'gk-btn-primary' : ''
                }" data-buy-prism ${
                  this.run.inkDrops >= prismPrice ? '' : 'disabled style="opacity:0.45;cursor:not-allowed;"'
                }>Buy +1 Prism · ${prismPrice} Drops</button>
              </div>
            </div>
          </div>
        </div>
      `;

      modal.backdrop.querySelector('[data-action="leave-shop"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        modal.close();
        this.completeUtilityNode(node, 'Departed the Keysmith Peddler with fresh gear!');
      });

      modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-buy-rel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rel = stockRelics.find((r) => r.id === btn.dataset.buyRel);
          if (!rel || boughtRelics.has(rel.id)) return;
          const cost = priceOf(rel.costDrops);
          if (this.run.inkDrops < cost) return;
          this.run.inkDrops -= cost;
          this.run.relicIds.push(rel.id);
          if (rel.id === 'rel_hotswap_pcb') this.run.rerollsRemaining += 1;
          boughtRelics.add(rel.id);
          soundManager.playSfx('combo_milestone');
          this.persistRun();
          render();
        });
      });

      modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-buy-stk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const stk = stockStickers.find((s) => s.id === btn.dataset.buyStk);
          if (!stk || boughtStickers.has(stk.id)) return;
          const cost = priceOf(stk.costDrops);
          if (this.run.inkDrops < cost) return;
          this.run.inkDrops -= cost;
          boughtStickers.add(stk.id);
          pendingSticker = stk;
          soundManager.playSfx('ui_click');
          this.persistRun();
          render();
        });
      });

      modal.backdrop.querySelector('[data-buy-prism]')?.addEventListener('click', () => {
        if (this.run.inkDrops < prismPrice) return;
        this.run.inkDrops -= prismPrice;
        this.run.soulPrisms += 1;
        soundManager.playSfx('combo_chime');
        this.persistRun();
        render();
      });
    };

    modal.onEsc(() => {
      modal.close();
      this.completeUtilityNode(node, 'Departed the Keysmith Peddler.');
    });
    render();
  }

  // ── Node Modal: Aether Spring / Lexicon Trial (30-Second Zero-Typo Typing Trial!) ──
  private openTypingTrialModal(node: TrailNodeDef): void {
    const biome = BIOME_METADATA[this.run.actMap.biomeId];
    const pack =
      contentRegistry.getWordPack(this.run.customWordPackId || biome.wordPackId) ??
      contentRegistry.getWordPack('home_row');

    const sourceWords = [
      ...(pack?.short ?? []),
      ...(pack?.medium ?? []),
      ...(pack?.skill ?? []),
    ].filter((w) => w.length >= 3 && w.length <= 10);
    const fallbackWords = ['ask', 'dash', 'flask', 'gala', 'jade', 'salad'];

    const trialWords: string[] = [];
    const pool = sourceWords.length >= 6 ? [...sourceWords] : [...fallbackWords];
    while (trialWords.length < 6 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      trialWords.push(pool.splice(idx, 1)[0]);
    }

    const modal = this.createSimpleModal(node.title);
    let phase: 'typing' | 'reward' = 'typing';
    let wordIdx = 0;
    let typed = '';
    let typos = 0;
    let totalCorrectChars = 0;
    let remainingMs = 30000;
    let startedAt: number | null = null;
    let timerInterval: number | null = null;

    const stopTimer = () => {
      if (timerInterval !== null) {
        window.clearInterval(timerInterval);
        timerInterval = null;
      }
    };

    const finishTypingPhase = () => {
      stopTimer();
      window.removeEventListener('keydown', onTrialKey, true);
      phase = 'reward';
      soundManager.playSfx(typos === 0 && wordIdx >= trialWords.length ? 'capture_fanfare' : 'combo_chime');
      render();
    };

    const onTrialKey = (e: KeyboardEvent) => {
      if (phase !== 'typing') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishTypingPhase();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      e.preventDefault();
      e.stopPropagation();

      if (startedAt === null) {
        startedAt = Date.now();
        timerInterval = window.setInterval(() => {
          remainingMs = Math.max(0, 30000 - (Date.now() - (startedAt ?? Date.now())));
          const timerEl = modal.backdrop.querySelector('#gk-trial-timer');
          if (timerEl) timerEl.textContent = `${(remainingMs / 1000).toFixed(1)}s`;
          if (remainingMs <= 0) {
            finishTypingPhase();
          }
        }, 100);
      }

      const currentWord = trialWords[wordIdx] ?? '';
      const expected = currentWord[typed.length];
      if (!expected) return;

      const requiresUpper =
        expected !== expected.toLowerCase() && expected === expected.toUpperCase();
      const match = requiresUpper
        ? e.key === expected
        : e.key.toLowerCase() === expected.toLowerCase();

      if (match) {
        typed += expected;
        totalCorrectChars += 1;
        soundManager.playKeyThock(typed.length);
        if (typed.length >= currentWord.length) {
          wordIdx += 1;
          typed = '';
          soundManager.playComboChime(wordIdx);
          if (wordIdx >= trialWords.length) {
            finishTypingPhase();
            return;
          }
        }
      } else {
        typos += 1;
        soundManager.playTypoThud();
      }
      render();
    };

    window.addEventListener('keydown', onTrialKey, true);

    const render = () => {
      if (phase === 'typing') {
        const currentWord = trialWords[wordIdx] ?? '';
        const lettersHtml = currentWord
          .split('')
          .map((ch, i) => {
            const done = i < typed.length;
            const cur = i === typed.length;
            const color = done ? '#2ee877' : cur ? '#ffe382' : '#f5efe0';
            const underline = cur ? 'border-bottom:3px solid #ffe382;' : '';
            return `<span style="color:${color};${underline}padding:0 1px;">${escapeHtml(ch)}</span>`;
          })
          .join('');

        const elapsedMin = startedAt ? Math.max(0.02, (Date.now() - startedAt) / 60000) : 0;
        const wpm = startedAt ? Math.round(totalCorrectChars / 5 / elapsedMin) : 0;

        modal.backdrop.innerHTML = `
          <div class="gk-panel gk-modal-compact" style="width:min(620px,94vw);gap:14px;text-align:center;">
            <div class="gk-modal-header" style="margin-bottom:0;text-align:left;">
              <div>
                <h2 class="gk-modal-title">${escapeHtml(node.title.toUpperCase())}</h2>
                <div style="font-size:12px;color:var(--gk-muted);">Type all ${trialWords.length} biome words within 30s with ZERO typos for a Pristine Blessing!</div>
              </div>
              <div id="gk-trial-timer" class="gk-mono" style="font-size:18px;font-weight:800;color:#7ce8ff;">${(
                remainingMs / 1000
              ).toFixed(1)}s</div>
            </div>

            <div style="background:#131b26;border:2px solid ${
              typos === 0 ? '#5ce1ff' : '#f7b538'
            };border-radius:8px;padding:22px 16px;">
              <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);margin-bottom:8px;">
                WORD ${Math.min(wordIdx + 1, trialWords.length)} / ${trialWords.length} · ${escapeHtml(
          biome.keyboardFocusLabel
        )}
              </div>
              <div class="gk-mono" style="font-size:36px;font-weight:900;letter-spacing:0.12em;">
                ${lettersHtml}
              </div>
            </div>

            <div style="display:flex;justify-content:space-around;font-size:12.5px;" class="gk-mono">
              <span>Typos: <strong style="color:${typos === 0 ? '#2ee877' : '#ff7b7b'};">${typos}</strong></span>
              <span>Speed: <strong style="color:#ffd754;">${wpm} WPM</strong></span>
              <span>Status: <strong style="color:${
                typos === 0 ? '#5ce1ff' : '#f7b538'
              };">${typos === 0 ? 'PRISTINE' : 'STANDARD'}</strong></span>
            </div>
          </div>
        `;
      } else {
        const cleanSuccess = wordIdx >= trialWords.length && typos === 0;
        const squadBlessBtns = this.run.squad
          .map((m, idx) => {
            const def = contentRegistry.getMonster(m.monsterId);
            return `
              <button class="gk-btn gk-btn-sm ${m.pristineBond ? '' : 'gk-btn-primary'}" data-bless-idx="${idx}">
                ${escapeHtml(def?.name ?? m.monsterId)} ${m.pristineBond ? '★ Already Pristine' : '→ ★ Pristine Bond'}
              </button>
            `;
          })
          .join(' ');

        modal.backdrop.innerHTML = `
          <div class="gk-panel gk-modal-compact" style="width:min(620px,94vw);gap:14px;">
            <div style="text-align:center;">
              <div style="display:inline-block;padding:5px 14px;border-radius:5px;background:${
                cleanSuccess ? '#155873' : '#4a3d1e'
              };border:2px solid ${
          cleanSuccess ? '#7ce8ff' : '#f7b538'
        };font-size:14px;font-weight:800;letter-spacing:0.08em;">
                ${cleanSuccess ? '★ FLAWLESS ZERO-TYPO TRIAL!' : 'TRIAL COMPLETED'}
              </div>
              <div style="font-size:12.5px;color:var(--gk-muted);margin-top:6px;">
                Completed ${wordIdx}/${trialWords.length} words with ${typos} typo${typos === 1 ? '' : 's'}.
              </div>
            </div>

            ${
              cleanSuccess
                ? `
                  <div style="background:#152a38;border:2px solid #5ce1ff;border-radius:8px;padding:12px;">
                    <strong style="font-size:14px;color:#7ce8ff;">Option A: Bless a Squad Member into ★ Pristine Bond</strong>
                    <div style="font-size:12px;color:#cfeaf5;margin:4px 0 8px;">Unlocks shimmering Pristine palette, +5% Speed, signature Pristine Trait &amp; permanent -1 Draft Cost!</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">${squadBlessBtns}</div>
                  </div>
                  <div style="background:#1a2b24;border:2px solid var(--gk-emerald);border-radius:8px;padding:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                    <div>
                      <strong style="font-size:14px;color:var(--gk-emerald);">Option B: +2 Starting Wild Aether Every Battle</strong>
                      <div style="font-size:12px;color:#d6ffe3;">Begin every remaining battle in this run with +2 Wild Aether to fuel Dual-Synergy casts!</div>
                    </div>
                    <button class="gk-btn gk-btn-primary" data-action="take-wild-2">Claim +2 Wild Aether</button>
                  </div>
                `
                : `
                  <div style="background:#1b2634;border:2px solid var(--gk-amber);border-radius:8px;padding:12px;text-align:center;">
                    <div style="font-size:13px;color:#f5e5c4;margin-bottom:10px;">
                      The spring still honors your cadence! Claim <strong>+1 Starting Wild Aether</strong> for the rest of the run &amp; restore 15% squad HP.
                    </div>
                    <button class="gk-btn gk-btn-amber" data-action="take-consolation">Claim Spring Blessing</button>
                  </div>
                `
            }
          </div>
        `;

        modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-bless-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const member = this.run.squad[Number(btn.dataset.blessIdx ?? 0)];
            if (!member) return;
            const def = contentRegistry.getMonster(member.monsterId);
            member.pristineBond = true;
            if (def?.pristineTrait && !member.traitIds?.includes(def.pristineTrait)) {
              member.traitIds = [...(member.traitIds ?? []), def.pristineTrait];
            }
            const prevLex = this.save.lexidex[member.monsterId];
            this.save.lexidex[member.monsterId] = {
              seen: true,
              caught: true,
              pristine: true,
              caughtCount: Math.max(1, prevLex?.caughtCount ?? 1),
            };
            emitMilestone('pristine_bond', {
              monsterId: member.monsterId,
              name: def?.name ?? member.monsterId,
              source: node.type,
            });
            soundManager.playSfx('capture_fanfare');
            modal.close();
            this.completeUtilityNode(node, `★ ${def?.name ?? member.monsterId} ascended to Pristine Bond!`);
          });
        });

        modal.backdrop.querySelector('[data-action="take-wild-2"]')?.addEventListener('click', () => {
          this.run.activeAetherBonus.Wild = (this.run.activeAetherBonus.Wild ?? 0) + 2;
          soundManager.playSfx('level_up');
          modal.close();
          this.completeUtilityNode(node, 'Blessed with +2 Starting Wild Aether at battle start for this run!');
        });

        modal.backdrop.querySelector('[data-action="take-consolation"]')?.addEventListener('click', () => {
          this.run.activeAetherBonus.Wild = (this.run.activeAetherBonus.Wild ?? 0) + 1;
          for (const m of this.run.squad) {
            if (m.currentHp > 0) {
              const effMax = Math.max(1, m.maxHp - (m.inkBlotHp ?? 0));
              m.currentHp = Math.min(effMax, m.currentHp + Math.ceil(m.maxHp * 0.15));
            }
          }
          soundManager.playSfx('dojo_heal');
          modal.close();
          this.completeUtilityNode(node, 'Claimed +1 Starting Wild Aether & 15% squad recovery!');
        });
      }
    };

    render();
  }

  // ── Node Modal: Rebirth Shrine (Revive Fainted Ally OR Draft Archetype-Aligned Recruit) ──
  private openRebirthShrineModal(node: TrailNodeDef): void {
    const squadTags = getSquadArchetypeTags(this.run.squad);
    const unlockedIds = new Set<string>([
      ...(this.save.soulMementos ?? []),
      ...Object.entries(this.save.lexidex ?? {})
        .filter(([, e]) => e.caught)
        .map(([id]) => id),
    ]);
    if (this.save.starterId) {
      unlockedIds.add(this.save.starterId);
    }
    const inSquad = new Set(this.run.squad.map((m) => m.monsterId));

    const candidates = Array.from(unlockedIds)
      .filter((id) => !inSquad.has(id))
      .map((id) => contentRegistry.getMonster(id))
      .filter((d): d is MonsterDefinition => Boolean(d));

    // Sort by Archetype Tag overlap with squad first
    candidates.sort((a, b) => {
      const scoreA = (a.archetypeTags ?? []).filter((t) => squadTags.has(t)).length;
      const scoreB = (b.archetypeTags ?? []).filter((t) => squadTags.has(t)).length;
      return scoreB - scoreA || a.dexNumber - b.dexNumber;
    });

    // If the player hasn't caught any other species yet, offer 2 wild biome spirits from current Act
    let recruits = candidates.slice(0, 3);
    let offeringWildBiomeSpirits = false;
    if (recruits.length === 0) {
      offeringWildBiomeSpirits = true;
      const biomeSpawns = contentRegistry
        .getBiomeSpawns(this.run.actMap.biomeId)
        .filter((s) => s.zone !== 'boss' && !inSquad.has(s.monsterId));
      const uniqueIds = Array.from(new Set(biomeSpawns.map((s) => s.monsterId)));
      const wildPool = uniqueIds
        .map((id) => contentRegistry.getMonster(id))
        .filter((d): d is MonsterDefinition => Boolean(d));
      wildPool.sort((a, b) => {
        const scoreA = (a.archetypeTags ?? []).filter((t) => squadTags.has(t)).length;
        const scoreB = (b.archetypeTags ?? []).filter((t) => squadTags.has(t)).length;
        return scoreB - scoreA || a.dexNumber - b.dexNumber;
      });
      recruits = wildPool.slice(0, 2);
    }
    const fainted = this.run.squad.filter((m) => m.currentHp <= 0);
    const avgLevel = Math.max(
      5,
      Math.round(this.run.squad.reduce((s, m) => s + m.level, 0) / Math.max(1, this.run.squad.length))
    );

    const modal = this.createSimpleModal('Rebirth Shrine');
    let pendingRecruit: MonsterDefinition | null = null;

    const render = () => {
      if (pendingRecruit) {
        const swapBtns = this.run.squad
          .map((m, idx) => {
            const def = contentRegistry.getMonster(m.monsterId);
            return `
              <button class="gk-btn gk-btn-sm gk-btn-amber" data-swap-slot="${idx}">
                Replace Slot ${idx + 1}: ${escapeHtml(def?.name ?? m.monsterId)} (Lv.${m.level})
              </button>
            `;
          })
          .join(' ');
        modal.backdrop.innerHTML = `
          <div class="gk-panel gk-modal-compact" style="width:min(560px,92vw);gap:12px;">
            <h2 class="gk-modal-title">CHOOSE SQUAD SLOT FOR ${escapeHtml(pendingRecruit.name.toUpperCase())}</h2>
            <div style="font-size:12.5px;color:var(--gk-muted);">Your squad is at 3/3 members. Pick a slot to reincarnate into ${escapeHtml(
              pendingRecruit.name
            )} (Lv.${avgLevel}):</div>
            <div style="display:flex;flex-direction:column;gap:8px;">${swapBtns}</div>
            <button class="gk-btn gk-btn-sm" data-action="cancel-swap">Back</button>
          </div>
        `;
        modal.backdrop.querySelector('[data-action="cancel-swap"]')?.addEventListener('click', () => {
          pendingRecruit = null;
          render();
        });
        modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-swap-slot]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const slot = Number(btn.dataset.swapSlot ?? 0);
            if (!pendingRecruit) return;
            const fresh = createPartyMonster(pendingRecruit, avgLevel, {
              pristineBond: Boolean(this.save.lexidex?.[pendingRecruit.id]?.pristine),
              worthinessRank: (this.save.worthinessBySpecies?.[pendingRecruit.id]?.rank ?? 1) as 1 | 2 | 3 | 4 | 5,
            });
            this.run.squad[slot] = fresh;
            soundManager.playSfx('level_up');
            modal.close();
            this.completeUtilityNode(node, `Rebirth Shrine summoned ${pendingRecruit.name} (Lv.${avgLevel})!`);
          });
        });
        return;
      }

      const reviveSection =
        fainted.length > 0
          ? fainted
              .map((m) => {
                const def = contentRegistry.getMonster(m.monsterId);
                return `<button class="gk-btn gk-btn-primary" data-revive-uid="${escapeHtml(m.uid)}">Revive ${escapeHtml(
                  def?.name ?? m.monsterId
                )} (100% HP, 0 Blot)</button>`;
              })
              .join(' ')
          : `<button class="gk-btn gk-btn-primary" data-revive-all>Purify &amp; Full-Heal Lowest-HP Ally (0 Ink Blot)</button>`;

      const recruitCards = recruits
        .map((def) => {
          const matchedTags = (def.archetypeTags ?? []).map(
            (t) => `<span class="gk-tag-chip ${squadTags.has(t) ? 'match' : ''}">${escapeHtml(t)}</span>`
          );
          return `
            <div style="background:#18222f;border:2px solid #6b4675;border-radius:7px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;">
              <strong style="font-size:13.5px;color:#ffc4ee;">${escapeHtml(def.name)} (Lv.${avgLevel})</strong>
              <div style="display:flex;gap:4px;flex-wrap:wrap;">${matchedTags.join('')}</div>
              <div style="font-size:11.5px;color:#cad8e8;flex:1;">${escapeHtml(def.description)}</div>
              <button class="gk-btn gk-btn-sm gk-btn-amber" data-recruit-id="${escapeHtml(def.id)}">
                ${this.run.squad.length < 3 ? 'Add to Squad' : 'Summon & Swap'}
              </button>
            </div>
          `;
        })
        .join('');

      modal.backdrop.innerHTML = `
        <div class="gk-panel gk-modal-shell" style="max-width:760px;">
          <div class="gk-modal-header">
            <div>
              <h2 class="gk-modal-title">REBIRTH SHRINE</h2>
              <div style="font-size:12px;color:var(--gk-muted);">Reincarnate a fallen Glyphkin or call a fresh Soul-Bound partner aligned to your squad.</div>
            </div>
            <button class="gk-btn gk-btn-sm" data-action="close-shrine">Back</button>
          </div>
          <div class="gk-modal-body">
            <div style="background:#1b2833;border:2px solid var(--gk-emerald);border-radius:7px;padding:10px 12px;margin-bottom:14px;">
              <h3 class="gk-section-heading" style="color:var(--gk-emerald);">Option 1: Soul Reincarnation</h3>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">${reviveSection}</div>
            </div>

            <h3 class="gk-section-heading">Option 2: ${
              offeringWildBiomeSpirits
                ? 'Befriend a Wild Biome Spirit'
                : 'Draft Fresh Archetype-Aligned Glyphkin'
            }</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;">
              ${recruitCards || '<div style="color:var(--gk-muted);font-size:12.5px;">Catch more species in Expeditions to expand your Rebirth Shrine roster!</div>'}
            </div>
          </div>
        </div>
      `;

      modal.backdrop.querySelector('[data-action="close-shrine"]')?.addEventListener('click', () => {
        modal.close();
      });

      modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-revive-uid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = this.run.squad.find((m) => m.uid === btn.dataset.reviveUid);
          if (!target) return;
          const def = contentRegistry.getMonster(target.monsterId);
          target.inkBlotHp = 0;
          target.maxHp = def ? computeMaxHpForSave(def.baseStats.hp, target.level) : target.maxHp;
          target.currentHp = target.maxHp;
          soundManager.playSfx('dojo_heal');
          modal.close();
          this.completeUtilityNode(node, `${def?.name ?? target.monsterId} reincarnated at 100% HP!`);
        });
      });

      modal.backdrop.querySelector('[data-revive-all]')?.addEventListener('click', () => {
        const sorted = [...this.run.squad].sort(
          (a, b) => a.currentHp / Math.max(1, a.maxHp) - b.currentHp / Math.max(1, b.maxHp)
        );
        const target = sorted[0];
        if (target) {
          target.inkBlotHp = 0;
          target.currentHp = target.maxHp;
        }
        soundManager.playSfx('dojo_heal');
        modal.close();
        this.completeUtilityNode(node, 'Rebirth Shrine purified & restored your ally to 100% HP!');
      });

      modal.backdrop.querySelectorAll<HTMLButtonElement>('[data-recruit-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const def = recruits.find((r) => r.id === btn.dataset.recruitId);
          if (!def) return;
          if (this.run.squad.length < 3) {
            const fresh = createPartyMonster(def, avgLevel, {
              pristineBond: Boolean(this.save.lexidex?.[def.id]?.pristine),
              worthinessRank: (this.save.worthinessBySpecies?.[def.id]?.rank ?? 1) as 1 | 2 | 3 | 4 | 5,
            });
            this.run.squad.push(fresh);
            soundManager.playSfx('capture_fanfare');
            modal.close();
            this.completeUtilityNode(node, `${def.name} (Lv.${avgLevel}) joined your expedition squad!`);
          } else {
            pendingRecruit = def;
            render();
          }
        });
      });
    };

    modal.onEsc(() => modal.close());
    render();
  }

  // ── Run Menu (ESC): Inspect Squad, Traits, Relics, Save & Return to Sanctuary ──
  private openRunMenuModal(): void {
    const modal = this.createSimpleModal('Expedition Run Menu');

    const squadCards = this.run.squad
      .map((m) => {
        const def = contentRegistry.getMonster(m.monsterId);
        const traits = (m.traitIds ?? [])
          .map((tid) => contentRegistry.getTrait(tid)?.name ?? tid)
          .map((name) => `<span class="gk-tag-chip match">${escapeHtml(name)}</span>`)
          .join(' ');
        return `
          <div style="background:#17212e;border:1px solid #3f536b;border-radius:6px;padding:8px 10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>${escapeHtml(def?.name ?? m.monsterId)} · Lv.${m.level}</strong>
              <span class="gk-mono" style="font-size:11px;color:var(--gk-emerald);">${m.currentHp}/${m.maxHp} HP${
          (m.inkBlotHp ?? 0) > 0 ? ` (-${m.inkBlotHp} Blot)` : ''
        }</span>
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:5px;">
              ${traits || '<span style="font-size:11px;color:var(--gk-muted);">No drafted passive traits yet</span>'}
            </div>
          </div>
        `;
      })
      .join('');

    const relicsHtml =
      this.run.relicIds.length > 0
        ? this.run.relicIds
            .map((rid) => {
              const rel = contentRegistry.getRelic(rid);
              return `
                <div style="background:#17212e;border:1px solid #526782;border-radius:5px;padding:6px 8px;font-size:12px;">
                  <strong style="color:var(--gk-brass-light);">${escapeHtml(rel?.name ?? rid)}</strong>
                  <div style="font-size:11px;color:#cad8e8;">${escapeHtml(rel?.description ?? '')}</div>
                </div>
              `;
            })
            .join('')
        : '<div style="font-size:12px;color:var(--gk-muted);">No Keycap Relics equipped yet. Visit Keysmiths or defeat Alpha Champions!</div>';

    modal.backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:740px;">
        <div class="gk-modal-header">
          <div>
            <h2 class="gk-modal-title">EXPEDITION RUN MENU</h2>
            <div class="gk-mono" style="font-size:11px;color:var(--gk-muted);">Mode: ${escapeHtml(
              this.run.mode
            )} · Seed #${this.run.seed} · Rerolls: ${this.run.rerollsRemaining}</div>
          </div>
          <button class="gk-btn gk-btn-sm" data-action="resume">Resume Trail (ESC)</button>
        </div>

        <div class="gk-modal-body">
          <h3 class="gk-section-heading">Active Squad &amp; Drafted Traits</h3>
          <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:14px;">${squadCards}</div>

          <h3 class="gk-section-heading">Keycap Relics (${this.run.relicIds.length})</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:7px;">${relicsHtml}</div>
        </div>

        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:10px;margin-top:8px;border-top:1px solid rgba(184,138,74,0.4);">
          <button class="gk-btn gk-btn-danger" data-action="abandon-run">Conclude &amp; Bank Rewards</button>
          <button class="gk-btn gk-btn-amber" data-action="save-return">Save &amp; Return to Title</button>
        </div>
      </div>
    `;

    modal.backdrop.querySelector('[data-action="resume"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      modal.close();
    });
    modal.backdrop.querySelector('[data-action="save-return"]')?.addEventListener('click', () => {
      this.persistRun();
      soundManager.playSfx('door_open');
      modal.close();
      this.scene.start('TitleScene');
    });
    modal.backdrop.querySelector('[data-action="abandon-run"]')?.addEventListener('click', () => {
      modal.close();
      const receiptMeta = this.getRunReceiptMeta();
      const summary = finalizeExpeditionRun(this.save, this.run, false);
      this.setHudVisible(false);
      this.activeOverlay = openRunSummaryOverlay({
        summary,
        receiptMeta,
        onReturnToSanctuary: () => {
          this.activeOverlay = null;
          this.scene.start('TitleScene');
        },
      });
    });

    modal.onEsc(() => {
      soundManager.playSfx('ui_click');
      modal.close();
    });
  }

  private coopDockEl: HTMLDivElement | null = null;
  private coopUnsubs: Array<() => void> = [];

  private mountCoopExpeditionDock(): void {
    const room = multiplayerClient.getRoom();
    if (!room) return;
    const renderDock = (exp: CoopExpeditionSnapshot | null) => {
      if (this.cleanedUp) return;
      if (!this.coopDockEl) {
        this.coopDockEl = document.createElement('div');
        this.coopDockEl.style.cssText =
          'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:46;background:rgba(16,22,42,0.94);border:2px solid #a78bfa;border-radius:10px;padding:6px 12px;color:#f2ecff;font-family:system-ui,sans-serif;font-size:11.5px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;box-shadow:0 8px 24px rgba(0,0,0,0.55);max-width:72vw;';
        this.coopDockEl.dataset.testid = 'mp-expedition-dock';
        document.body.appendChild(this.coopDockEl);
      }
      const votes = exp ? Object.values(exp.votesByPeerId).length : 0;
      const topNode = exp?.selectedNodeId ? `Leading: ${exp.selectedNodeId}` : 'Pick a node to vote!';
      this.coopDockEl.innerHTML = `
        <span><strong>♛ CO-OP EXPEDITION</strong> · Seed #${this.run.seed} · ${room.peers.length}P · Votes ${votes}/${room.peers.length} (${topNode})</span>
        <button type="button" class="gk-btn gk-btn-sm gk-btn-primary" data-act="vote-node">🗳️ Vote Selected Node</button>
      `;
      this.coopDockEl.querySelector('[data-act="vote-node"]')?.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        const activeExp = multiplayerClient.getActiveExpedition();
        if (activeExp && this.selectedNodeId) {
          multiplayerClient.voteExpeditionNode(activeExp.expeditionId, this.selectedNodeId);
        }
      });
    };

    renderDock(multiplayerClient.getActiveExpedition());
    this.coopUnsubs.push(
      multiplayerClient.onExpeditionUpdate((exp) => {
        if (this.cleanedUp) return;
        if (exp.selectedNodeId) {
          const found = this.run.actMap.nodes.find((n) => n.id === exp.selectedNodeId);
          if (found && found.available) this.selectedNodeId = found.id;
        }
        renderDock(exp);
      }),
      multiplayerClient.onCoopInvite((inv) => {
        if (this.cleanedUp || this.transitioning) return;
        multiplayerClient.joinCoopBattle(inv.battleId, buildPartySnapshotsFromSave(this.save));
        this.transitioning = true;
        this.scene.start('MultiplayerBattleScene', {
          mode: 'coop',
          battleId: inv.battleId,
          biomeId: inv.biomeId,
          returnScene: 'TrailMapScene',
        });
      })
    );
  }

  private cleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;

    for (const u of this.coopUnsubs) u();
    this.coopUnsubs = [];
    if (this.coopDockEl) {
      this.coopDockEl.remove();
      this.coopDockEl = null;
    }

    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.hudEl) {
      this.hudEl.remove();
      this.hudEl = null;
    }
    this.toastEl = null;
  }
}
