import Phaser from 'phaser';
import type {
  ActiveMoveCard,
  ActiveParryState,
  ActiveStatus,
  BattleEnemyState,
  BattleInitPayload,
  BattlePhase,
  BattleResult,
  CaptureState,
  ElementType,
  MonsterDefinition,
  MoveDefinition,
  PartyMonster,
  PlayerSaveData,
  PlayerSettings,
  StatusEffect,
} from '../types';
import { contentRegistry } from '../data/registry';
import { BIOME_WORD_PACK_MAP } from '../data/biomes';
import { createNewSave, createPartyMonster, saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { ensureMonsterTexture, getMonsterTextureKey } from '../art/fallbackGuard';
import { emitMilestone } from '../api/hostBus';
import {
  awardBattleXp,
  calculateEnemyDamage,
  calculateTypingDamage,
  clamp,
  computeBattleXpReward,
  computeEnemyAttackIntervalSec,
  computeMonsterStats,
  computeParryWindowSec,
  computeWordWpm,
} from '../combat/formulas';
import { WordPuller, type WordBucket } from '../combat/wordPuller';
import { BattleHud, type BattleHudRenderState, type ToastTone } from '../ui/BattleHud';

const STATUS_TICK_MS = 3500;
const HIT_STOP_MS = 60;
const CATCH_WORD = 'catch';
const CATCH_HP_THRESHOLD = 0.3;

const ELEMENT_PARTICLE_COLORS: Record<ElementType | 'Universal' | 'Neutral', number[]> = {
  Ember: [0xff6b2b, 0xffc83d, 0xfff0a8],
  Tide: [0x38a3ff, 0x7be8ff, 0xe8fbff],
  Volt: [0xffe042, 0xfff7ad, 0x6ce5ff],
  Terra: [0x6cc950, 0xc7a063, 0xe3f29b],
  Gloom: [0x8b6bff, 0xc4adff, 0x452b80],
  Universal: [0xf7e4b0, 0xffffff, 0x9ec5ff],
  Neutral: [0xf7e4b0, 0xffffff, 0xd4a657],
};

type LockTarget =
  | { kind: 'card'; slotIndex: 0 | 1 | 2 }
  | { kind: 'parry' }
  | { kind: 'catch' }
  | null;

interface BattleTempBuffs {
  atkUpTurns: number;
  defUpTurns: number;
  spdUpTurns: number;
  nextAtkMult: number;
  forceMaxSpeed: boolean;
  absorbRatio: number;
  evadeNext: boolean;
  reflectRatio: number;
  shieldHp: number;
  enemyDefMult: number;
  enemyAtkMult: number;
  enemySpdMult: number;
}

function createEmptyBuffs(): BattleTempBuffs {
  return {
    atkUpTurns: 0,
    defUpTurns: 0,
    spdUpTurns: 0,
    nextAtkMult: 1.0,
    forceMaxSpeed: false,
    absorbRatio: 0,
    evadeNext: false,
    reflectRatio: 0,
    shieldHp: 0,
    enemyDefMult: 1.0,
    enemyAtkMult: 1.0,
    enemySpdMult: 1.0,
  };
}

function matchesExpectedKey(pressedKey: string, expectedChar: string): boolean {
  if (!expectedChar || pressedKey.length !== 1) return false;
  const requiresShiftUpper =
    expectedChar !== expectedChar.toLowerCase() && expectedChar === expectedChar.toUpperCase();
  if (requiresShiftUpper) {
    return pressedKey === expectedChar;
  }
  return pressedKey.toLowerCase() === expectedChar.toLowerCase();
}

export class BattleScene extends Phaser.Scene {
  private initPayload!: BattleInitPayload;
  private save!: PlayerSaveData;
  private hud: BattleHud | null = null;
  private wordPuller = new WordPuller(12);

  private phase: BattlePhase = 'intro';
  private activePartyIndex = 0;
  private playerDef!: MonsterDefinition;
  private enemyDef!: MonsterDefinition;
  private enemy!: BattleEnemyState;

  private playerStatuses: ActiveStatus[] = [];
  private buffs: BattleTempBuffs = createEmptyBuffs();
  private flow = 0; // 0..100

  private cards: ActiveMoveCard[] = [];
  private parry: ActiveParryState | null = null;
  private capture: CaptureState | null = null;
  private catchTyped = '';
  private catchStartedAt: number | null = null;
  private catchTypoChars: string[] = [];

  private lockTarget: LockTarget = null;
  private currentTypoChars: string[] = [];

  private statusTickAccumMs = 0;
  private hitStopMs = 0;
  private cozyTurnCounter = 0;

  // Battle telemetry
  private keystrokeCombo = 0;
  private cleanWordStreak = 0;
  private wordsTyped = 0;
  private totalKeystrokes = 0;
  private totalTypos = 0;
  private wordWpms: number[] = [];
  private peakWpm = 0;
  private parriesLanded = 0;

  // Phaser display objects
  private playerBaseX = 365;
  private playerBaseY = 520;
  private enemyBaseX = 915;
  private enemyBaseY = 520;
  private playerSprite: Phaser.GameObjects.Sprite | null = null;
  private enemySprite: Phaser.GameObjects.Sprite | null = null;
  private playerIdleTween: Phaser.Tweens.Tween | null = null;
  private enemyIdleTween: Phaser.Tweens.Tween | null = null;
  private terraArmorGraphics: Phaser.GameObjects.Graphics | null = null;
  private pristineSparkleTimer = 0;
  private armorOrbitAngle = 0;

  // Subscriptions & exit guard
  private unsubPacing: (() => void) | null = null;
  private unsubContent: (() => void) | null = null;
  private endBanner: BattleHudRenderState['bannerMessage'] = null;
  private finalResult: BattleResult | null = null;
  private endReadyAt = 0;
  private exitTimer: Phaser.Time.TimerEvent | null = null;
  private exited = false;
  private hudSyncAccumMs = 0;

  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data?: Partial<BattleInitPayload>): void {
    this.initPayload = {
      enemyMonsterId: data?.enemyMonsterId ?? 'gk_010',
      enemyLevel: Math.max(1, Math.min(30, data?.enemyLevel ?? 4)),
      mode: data?.mode ?? 'wild',
      wordPackId: data?.wordPackId,
      roamingUid: data?.roamingUid,
    };

    let activeSave = gameRuntime.save ?? saveStore.getCachedSave();
    if (!activeSave || activeSave.party.length === 0) {
      const starter =
        contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
      activeSave = createNewSave(starter);
      gameRuntime.setSave(activeSave);
    }
    this.save = activeSave;

    // Pick first living party member (heal lead if somehow all at 0 HP)
    let livingIdx = this.save.party.findIndex((m) => m.currentHp > 0);
    if (livingIdx < 0) {
      this.save.party[0].currentHp = this.save.party[0].maxHp;
      livingIdx = 0;
    }
    this.activePartyIndex = livingIdx;

    const lead = this.getActivePartyMonster();
    this.playerDef =
      contentRegistry.getMonster(lead.monsterId) ??
      contentRegistry.getMonster('gk_001') ??
      contentRegistry.listMonsters()[0];

    this.enemyDef =
      contentRegistry.getMonster(this.initPayload.enemyMonsterId) ??
      contentRegistry.getMonster('gk_010') ??
      contentRegistry.listMonsters()[0];

    saveStore.registerLexidexSeen(this.save, this.enemyDef.id);

    // Reset all transient battle state
    this.phase = 'intro';
    this.playerStatuses = [];
    this.buffs = createEmptyBuffs();
    this.flow = 0;
    this.cards = [];
    this.parry = null;
    this.capture = null;
    this.catchTyped = '';
    this.catchStartedAt = null;
    this.catchTypoChars = [];
    this.lockTarget = null;
    this.currentTypoChars = [];
    this.statusTickAccumMs = 0;
    this.hitStopMs = 0;
    this.cozyTurnCounter = 0;
    this.keystrokeCombo = 0;
    this.cleanWordStreak = 0;
    this.wordsTyped = 0;
    this.totalKeystrokes = 0;
    this.totalTypos = 0;
    this.wordWpms = [];
    this.peakWpm = 0;
    this.parriesLanded = 0;
    this.endBanner = null;
    this.finalResult = null;
    this.endReadyAt = 0;
    this.exitTimer = null;
    this.exited = false;
    this.hudSyncAccumMs = 0;
    this.wordPuller.clearRecent();

    this.enemy = this.buildEnemyState(this.enemyDef, this.initPayload.enemyLevel, this.initPayload.mode === 'boss');
  }

  preload(): void {
    // Load battle backdrop if BootScene did not already preload it
    if (!this.textures.exists('bg_home_row_battle')) {
      this.load.image('bg_home_row_battle', './assets/backgrounds/home_row_meadows_battle.webp');
    }

    // Attempt to preload any party or enemy monster atlas not already cached in TextureManager
    const toEnsure: Array<{ def: MonsterDefinition; pristine: boolean }> = [
      { def: this.enemyDef, pristine: false },
    ];
    for (const pm of this.save.party) {
      const def = contentRegistry.getMonster(pm.monsterId);
      if (def) {
        toEnsure.push({ def, pristine: pm.pristineBond });
      }
    }

    const queued = new Set<string>();
    for (const item of toEnsure) {
      if (item.def.spriteUrl) continue; // Custom MCP sprites use registerCustomMonsterTexture/fallbackGuard
      const baseKey = getMonsterTextureKey(item.def.id, false);
      if (!this.textures.exists(baseKey) && !queued.has(baseKey)) {
        queued.add(baseKey);
        this.load.atlas(
          baseKey,
          `./assets/monsters/${baseKey}.webp`,
          `./assets/monsters/${baseKey}.json`
        );
      }
      if (item.pristine) {
        const pKey = getMonsterTextureKey(item.def.id, true);
        if (!this.textures.exists(pKey) && !queued.has(pKey)) {
          queued.add(pKey);
          this.load.atlas(
            pKey,
            `./assets/monsters/${pKey}.webp`,
            `./assets/monsters/${pKey}.json`
          );
        }
      }
    }

    // Swallow missing optional asset errors gracefully; fallbackGuard covers them in create()
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      // Handled cleanly by ensureMonsterTexture / procedural meadow fallback
    });
  }

  create(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 800;
    this.playerBaseX = Math.round(w * 0.285);
    this.playerBaseY = Math.round(h * 0.65);
    this.enemyBaseX = Math.round(w * 0.715);
    this.enemyBaseY = Math.round(h * 0.65);

    this.renderBackdrop(w, h);
    this.renderGroundShadows();
    this.spawnBattleSprites();
    this.createTerraArmorVisual();

    // Mount BattleHud inside #hud-overlay-root
    this.hud = new BattleHud({
      onSwapClick: () => {
        if (this.phase === 'active') {
          this.swapToNextPartyMonster();
        }
      },
    });
    this.hud.mount();

    // Deal opening 3 non-colliding typing cards
    this.dealAllCards();

    // Register runtime screen & live snapshot provider for window.GlyphkinAPI.state.getSnapshot()
    gameRuntime.setScreen('battle');
    gameRuntime.setBattleSnapshotProvider(() => this.buildSnapshotSlice());

    // Subscribe to live MCP pacing & content updates
    this.unsubPacing = gameRuntime.onPacingChanged((settings) => {
      this.applyLivePacing(settings);
    });
    this.unsubContent = gameRuntime.onContentUpdated(() => {
      this.syncHud();
    });

    // Physical keyboard controller (no mouse needed)
    window.addEventListener('keydown', this.handleKeyDown);

    // Clean up resources on shutdown/destroy
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);

    // Audio entry
    void soundManager.playMusic('battle_theme');
    soundManager.playCry(this.playerDef.id, this.playerDef.cryUrl);
    this.time.delayedCall(340, () => {
      if (!this.exited) {
        soundManager.playCry(this.enemyDef.id, this.enemyDef.cryUrl);
      }
    });

    // Brief energetic entry slide-in then active combat
    this.phase = 'active';
    const introLabel = this.enemy.isBoss
      ? `SCRIBE ACE ${this.enemy.name.toUpperCase()} CHALLENGES YOU!`
      : `WILD ${this.enemy.name.toUpperCase()} APPEARED!`;
    this.hud.showToast(introLabel, this.enemy.isBoss ? 'gold' : 'emerald', 1650);
    this.syncHud();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 100);

    // Animate Terra stone shield plates & Pristine sparkles
    this.updateAmbientVfx(dt);

    if (this.hitStopMs > 0) {
      this.hitStopMs = Math.max(0, this.hitStopMs - dt);
      return;
    }

    if (this.phase === 'active') {
      this.updateActiveCombat(dt);
    } else if (this.phase === 'capture') {
      this.updateCapturePhase(dt);
    }

    // Throttle HUD sync cleanly (~30Hz during idle timers; instant sync on keystrokes/events)
    this.hudSyncAccumMs += dt;
    if (this.hudSyncAccumMs >= 33) {
      this.hudSyncAccumMs = 0;
      this.syncHud();
    }
  }

  private getActivePartyMonster(): PartyMonster {
    return this.save.party[this.activePartyIndex] ?? this.save.party[0];
  }

  private getEffectiveWpm(): number {
    const settings = this.save.settings;
    return settings.adaptiveTempo ? this.save.stats.rollingWpm : 25;
  }

  private getActivePackIds(): string[] {
    if (this.save.settings.veteranMode) {
      return [
        'home_row',
        'home_plus_vowels',
        'top_row',
        'bottom_row',
        'shift_caps',
        'foundry_symbols',
      ];
    }
    const primary =
      this.initPayload.wordPackId ??
      BIOME_WORD_PACK_MAP[this.save.playerPosition.biome] ??
      'home_row';
    return [primary];
  }

  private buildEnemyState(
    def: MonsterDefinition,
    level: number,
    isBoss: boolean
  ): BattleEnemyState {
    const stats = computeMonsterStats(def.baseStats, level, false);
    const maxHp = isBoss ? Math.round(stats.maxHp * 1.35) : stats.maxHp;
    const moves = contentRegistry.getMovesForMonster(def.id);
    const intervalSec = computeEnemyAttackIntervalSec(
      stats.spd,
      this.getEffectiveWpm(),
      this.save.settings.tempoScale
    );
    return {
      monsterId: def.id,
      name: def.name,
      element: def.element,
      level,
      currentHp: maxHp,
      maxHp,
      atk: stats.atk,
      def: stats.def,
      spd: stats.spd,
      moves,
      attackIntervalMs: Math.round(intervalSec * 1000),
      attackChargeMs: Math.round(intervalSec * 1000 * 0.55),
      statuses: [],
      isBoss: isBoss || Boolean(def.isBoss),
      terraShielded: def.element === 'Terra',
      stunMs: 0,
    };
  }

  private renderBackdrop(w: number, h: number): void {
    if (this.textures.exists('bg_home_row_battle')) {
      const bg = this.add.image(w / 2, h / 2, 'bg_home_row_battle');
      const scale = Math.max(w / bg.width, h / bg.height);
      bg.setScale(scale).setDepth(0);
      return;
    }

    // Warm sunlit Home-Row Meadows procedural fallback ONLY when image is missing
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0x7cc8eb, 0x7cc8eb, 0xd8f1d4, 0xd8f1d4, 1);
    g.fillRect(0, 0, w, h * 0.56);

    // Distant rolling sunlit hills
    g.fillStyle(0x75b678, 1);
    g.fillEllipse(w * 0.22, h * 0.5, w * 0.58, h * 0.28);
    g.fillEllipse(w * 0.78, h * 0.52, w * 0.62, h * 0.3);

    // Foreground meadow grass
    g.fillGradientStyle(0x7eb852, 0x7eb852, 0x4d8739, 0x4d8739, 1);
    g.fillRect(0, h * 0.48, w, h * 0.52);

    // Soft dirt paths & battle mounds
    g.fillStyle(0xc5a26d, 0.9);
    g.fillEllipse(this.playerBaseX, this.playerBaseY - 4, 240, 58);
    g.fillEllipse(this.enemyBaseX, this.enemyBaseY - 4, 240, 58);
    g.fillStyle(0x639e43, 0.9);
    g.fillEllipse(this.playerBaseX, this.playerBaseY - 12, 200, 40);
    g.fillEllipse(this.enemyBaseX, this.enemyBaseY - 12, 200, 40);

    // Quiet A / S / D / F keycap monoliths in mid-ground
    const runes = ['A', 'S', 'D', 'F'];
    const xs = [w * 0.14, w * 0.38, w * 0.62, w * 0.86];
    for (let i = 0; i < runes.length; i++) {
      const rx = xs[i];
      const ry = h * 0.38 + (i % 2 === 0 ? 12 : -4);
      g.fillStyle(0x88988d, 0.92);
      g.fillRoundedRect(rx - 34, ry - 48, 68, 92, 10);
      g.lineStyle(3, 0x56645b, 0.9);
      g.strokeRoundedRect(rx - 34, ry - 48, 68, 92, 10);
      this.add
        .text(rx, ry - 4, runes[i], {
          fontFamily: 'Trebuchet MS, sans-serif',
          fontSize: '34px',
          fontStyle: 'bold',
          color: '#5a6a60',
        })
        .setOrigin(0.5)
        .setDepth(1);
    }
  }

  private renderGroundShadows(): void {
    const g = this.add.graphics().setDepth(4);
    g.fillStyle(0x162417, 0.34);
    g.fillEllipse(this.playerBaseX, this.playerBaseY + 2, 164, 30);
    g.fillEllipse(this.enemyBaseX, this.enemyBaseY + 2, 164, 30);
    if (this.enemy.isBoss) {
      g.lineStyle(3, 0xffd866, 0.75);
      g.strokeEllipse(this.enemyBaseX, this.enemyBaseY + 2, 184, 38);
    }
  }

  private spawnBattleSprites(): void {
    const lead = this.getActivePartyMonster();
    const playerTex = ensureMonsterTexture(this, this.playerDef, lead.pristineBond);
    const enemyTex = ensureMonsterTexture(this, this.enemyDef, false);

    // Anchor at y = 58/64 (0.90625) so compiled foot baseline sits seamlessly on the ground mound
    this.playerSprite = this.add
      .sprite(this.playerBaseX - 90, this.playerBaseY, playerTex, this.resolveFrame(playerTex, 'idle'))
      .setOrigin(0.5, 58 / 64)
      .setScale(3)
      .setFlipX(true)
      .setDepth(10);

    this.enemySprite = this.add
      .sprite(this.enemyBaseX + 90, this.enemyBaseY, enemyTex, this.resolveFrame(enemyTex, 'idle'))
      .setOrigin(0.5, 58 / 64)
      .setScale(3)
      .setFlipX(false)
      .setDepth(10);

    // Smooth entry slide-in
    this.tweens.add({
      targets: this.playerSprite,
      x: this.playerBaseX,
      duration: 320,
      ease: 'Back.easeOut',
      onComplete: () => this.startPlayerIdleTween(),
    });
    this.tweens.add({
      targets: this.enemySprite,
      x: this.enemyBaseX,
      duration: 320,
      ease: 'Back.easeOut',
      onComplete: () => this.startEnemyIdleTween(),
    });
  }

  private resolveFrame(textureKey: string, frame: 'idle' | 'attack' | 'hit' | 'happy'): string | number {
    const tex = this.textures.get(textureKey);
    if (tex && tex.has(frame)) return frame;
    if (tex && tex.has('idle')) return 'idle';
    return '__BASE';
  }

  private setSpritePose(
    sprite: Phaser.GameObjects.Sprite | null,
    pose: 'idle' | 'attack' | 'hit' | 'happy'
  ): void {
    if (!sprite || !sprite.active) return;
    const frame = this.resolveFrame(sprite.texture.key, pose);
    sprite.setFrame(frame);
  }

  private startPlayerIdleTween(): void {
    if (this.playerIdleTween) {
      this.playerIdleTween.stop();
      this.playerIdleTween = null;
    }
    if (!this.playerSprite || !this.playerSprite.active) return;
    this.playerSprite.setScale(3, 3);
    this.playerIdleTween = this.tweens.add({
      targets: this.playerSprite,
      scaleX: 3.09,
      scaleY: 2.91,
      duration: 1050,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private startEnemyIdleTween(): void {
    if (this.enemyIdleTween) {
      this.enemyIdleTween.stop();
      this.enemyIdleTween = null;
    }
    if (!this.enemySprite || !this.enemySprite.active) return;
    this.enemySprite.setScale(3, 3);
    this.enemyIdleTween = this.tweens.add({
      targets: this.enemySprite,
      scaleX: 3.09,
      scaleY: 2.91,
      duration: 1180,
      delay: 240,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createTerraArmorVisual(): void {
    this.terraArmorGraphics = this.add.graphics().setDepth(12);
    this.redrawTerraArmor();
  }

  private redrawTerraArmor(): void {
    if (!this.terraArmorGraphics) return;
    this.terraArmorGraphics.clear();
    if (!this.enemy.terraShielded || this.phase === 'victory' || this.phase === 'defeat') return;

    const cx = this.enemyBaseX;
    const cy = this.enemyBaseY - 76;
    for (let i = 0; i < 3; i++) {
      const angle = this.armorOrbitAngle + (i * Math.PI * 2) / 3;
      const px = cx + Math.cos(angle) * 76;
      const py = cy + Math.sin(angle) * 28;
      this.terraArmorGraphics.fillStyle(0xc8a468, 0.92);
      this.terraArmorGraphics.lineStyle(2, 0x262118, 1);
      this.terraArmorGraphics.fillRoundedRect(px - 10, py - 12, 20, 24, 4);
      this.terraArmorGraphics.strokeRoundedRect(px - 10, py - 12, 20, 24, 4);
    }
  }

  private updateAmbientVfx(dt: number): void {
    if (this.enemy.terraShielded) {
      this.armorOrbitAngle += dt * 0.0022;
      this.redrawTerraArmor();
    }

    // Pristine Bond shimmering sparkle aura on player monster
    const lead = this.getActivePartyMonster();
    if (lead.pristineBond && this.playerSprite && this.playerSprite.active) {
      this.pristineSparkleTimer += dt;
      if (this.pristineSparkleTimer >= 280) {
        this.pristineSparkleTimer = 0;
        const sx = this.playerBaseX + Phaser.Math.Between(-64, 64);
        const sy = this.playerBaseY - Phaser.Math.Between(24, 154);
        const star = this.add.rectangle(sx, sy, 6, 6, 0x9cf7ff, 0.95).setDepth(13).setAngle(45);
        this.tweens.add({
          targets: star,
          y: sy - 26,
          alpha: 0,
          scale: 0.2,
          duration: 620,
          ease: 'Sine.easeOut',
          onComplete: () => star.destroy(),
        });
      }
    }
  }

  private getPlayerMoveForSlot(slotIndex: 0 | 1 | 2): MoveDefinition {
    const lead = this.getActivePartyMonster();
    const moves = contentRegistry.getMovesForMonster(lead.monsterId, lead.moves);
    const finisher = moves.find((m) => m.slot === 'Finisher');
    if (slotIndex === 2 && this.flow >= 100 && finisher) {
      return finisher;
    }
    const quick = moves.find((m) => m.slot === 'Quick Jab') ?? moves[0];
    const heavy = moves.find((m) => m.slot === 'Heavy Strike') ?? moves[1] ?? moves[0];
    const skill = moves.find((m) => m.slot === 'Skill') ?? moves[2] ?? moves[0];
    if (slotIndex === 0) return quick;
    if (slotIndex === 1) return heavy;
    return skill;
  }

  private getBucketForMove(move: MoveDefinition): WordBucket {
    if (move.slot === 'Quick Jab') return 'short';
    if (move.slot === 'Heavy Strike') return 'medium';
    return 'skill';
  }

  private getActiveFirstLetters(excludeSlot?: number, includeParry = true): Set<string> {
    const set = new Set<string>();
    for (const c of this.cards) {
      if (excludeSlot !== undefined && c.slotIndex === excludeSlot) continue;
      if (c.word[0]) set.add(c.word[0].toLowerCase());
    }
    if (includeParry && this.parry?.active && this.parry.word[0]) {
      set.add(this.parry.word[0].toLowerCase());
    }
    return set;
  }

  private isCatchAvailable(): boolean {
    return (
      !this.enemy.isBoss &&
      this.enemy.currentHp > 0 &&
      this.enemy.currentHp <= Math.ceil(this.enemy.maxHp * CATCH_HP_THRESHOLD)
    );
  }

  private createCardForSlot(slotIndex: 0 | 1 | 2): ActiveMoveCard {
    const move = this.getPlayerMoveForSlot(slotIndex);
    const excluded = this.getActiveFirstLetters(slotIndex, true);
    const reserveCatch = this.isCatchAvailable();
    const packIds = this.getActivePackIds();

    let word: string;
    const isSignatureFinisher =
      move.slot === 'Finisher' &&
      move.flags.includes('signature') &&
      !excluded.has(move.word[0].toLowerCase()) &&
      (!reserveCatch || move.word[0].toLowerCase() !== 'c');

    if (isSignatureFinisher) {
      word = move.word;
      this.wordPuller.recordRecent(word);
    } else {
      word = this.wordPuller.pullWord({
        packIds,
        bucket: this.getBucketForMove(move),
        activeFirstLetters: excluded,
        weakKeys: this.save.stats.weakKeys,
        queuedWordProvider: (excl) => contentRegistry.consumeQueuedWord(excl),
        reserveCaptureKey: reserveCatch,
      });
    }

    // Ember Quick Jab volatile sizzle timer (disabled in Cozy Mode)
    const isEmberSizzle =
      !this.save.settings.cozyMode &&
      move.slot === 'Quick Jab' &&
      (move.element === 'Ember' || this.playerDef.element === 'Ember');
    const sizzleMaxMs = isEmberSizzle
      ? Math.round(clamp(7800 * (25 / clamp(this.getEffectiveWpm(), 12, 70)), 4200, 9500))
      : undefined;

    return {
      slotIndex,
      move,
      word,
      typed: '',
      typos: 0,
      startedAt: null,
      locked: false,
      sizzleMs: sizzleMaxMs,
      sizzleMaxMs,
      fadeAlpha: 1.0,
    };
  }

  private dealAllCards(): void {
    this.cards = [];
    for (const slot of [0, 1, 2] as const) {
      this.cards.push(this.createCardForSlot(slot));
    }
    this.lockTarget = null;
  }

  private refreshCard(slotIndex: 0 | 1 | 2): void {
    this.cards[slotIndex] = this.createCardForSlot(slotIndex);
  }

  private clearCaptureKeyCollision(): void {
    if (!this.isCatchAvailable()) return;
    for (const card of this.cards) {
      if (!card.locked && card.word[0]?.toLowerCase() === 'c') {
        this.refreshCard(card.slotIndex);
      }
    }
  }

  private applyLivePacing(settings: PlayerSettings): void {
    if (this.save) {
      this.save.settings = { ...this.save.settings, ...settings };
    }
    this.recomputeEnemyInterval();
    // If switched to Cozy Mode mid-battle, clear volatile sizzle timers
    if (settings.cozyMode) {
      for (const card of this.cards) {
        card.sizzleMs = undefined;
        card.sizzleMaxMs = undefined;
      }
    }
    this.syncHud();
  }

  private recomputeEnemyInterval(): void {
    const effectiveSpd = Math.max(10, Math.round(this.enemy.spd * this.buffs.enemySpdMult));
    const sec = computeEnemyAttackIntervalSec(
      effectiveSpd,
      this.getEffectiveWpm(),
      this.save.settings.tempoScale
    );
    const nextMs = Math.round(sec * 1000);
    if (this.enemy.attackIntervalMs > 0) {
      const ratio = clamp(this.enemy.attackChargeMs / this.enemy.attackIntervalMs, 0, 0.99);
      this.enemy.attackIntervalMs = nextMs;
      this.enemy.attackChargeMs = Math.round(ratio * nextMs);
    } else {
      this.enemy.attackIntervalMs = nextMs;
    }
  }

  private updateActiveCombat(dt: number): void {
    const cozyMode = this.save.settings.cozyMode;

    // 1. Update active Parry window countdown (runs even in Cozy Mode once telegraphed as optional bonus)
    if (this.parry && this.parry.active) {
      this.parry.remainingMs = Math.max(0, this.parry.remainingMs - dt);
      if (this.parry.remainingMs <= 0) {
        this.resolveParryMiss();
        return;
      }
    } else if (!cozyMode) {
      // 2. Enemy ATB charge (frozen during stun and Cozy Mode)
      if (this.enemy.stunMs > 0) {
        this.enemy.stunMs = Math.max(0, this.enemy.stunMs - dt);
      } else {
        let chargeRate = 1.0;
        if (this.hasStatus(this.enemy.statuses, 'Soak')) chargeRate *= 0.8;
        if (this.hasStatus(this.enemy.statuses, 'Mist')) chargeRate *= 0.85;
        this.enemy.attackChargeMs += dt * chargeRate;

        if (this.enemy.attackChargeMs >= this.enemy.attackIntervalMs) {
          this.enemy.attackChargeMs = 0;
          this.triggerEnemyParryTelegraph();
        }
      }
    }

    // 3. Ember card sizzle countdown (only on locked card or after start, disabled in Cozy Mode)
    if (!cozyMode) {
      for (const card of this.cards) {
        if (card.sizzleMs !== undefined && card.sizzleMaxMs && card.locked && card.typed.length > 0) {
          card.sizzleMs = Math.max(0, card.sizzleMs - dt);
          if (card.sizzleMs <= 0) {
            this.handleCardSizzleExpired(card);
          }
        }
      }
    }

    // 4. Status effect tick every 3.5s (in Cozy Mode, ticks on player word completion instead)
    if (!cozyMode) {
      this.statusTickAccumMs += dt;
      if (this.statusTickAccumMs >= STATUS_TICK_MS) {
        this.statusTickAccumMs -= STATUS_TICK_MS;
        this.processStatusTick();
      }
    }
  }

  private handleCardSizzleExpired(card: ActiveMoveCard): void {
    soundManager.playTypoThud();
    this.flow = Math.max(0, this.flow - 10);
    this.cleanWordStreak = 0;
    this.keystrokeCombo = 0;
    this.lockTarget = null;
    this.currentTypoChars = [];
    this.spawnElementParticles(this.playerBaseX, this.playerBaseY - 72, 'Ember', 10);
    this.hud?.showToast('EMBER SIZZLED! FRESH WORD!', 'crimson', 1100);
    this.refreshCard(card.slotIndex);
    this.syncHud();
  }

  private triggerEnemyParryTelegraph(): void {
    const parryCandidates = ['pry_01', 'pry_02', 'pry_03', 'pry_04', 'pry_05', 'pry_06'];
    const parryMoveId =
      parryCandidates[Math.floor(Math.random() * parryCandidates.length)];
    const parryMove =
      contentRegistry.getMove(parryMoveId) ??
      contentRegistry.listMoves().find((m) => m.slot === 'Parry Prompt')!;

    const excluded = this.getActiveFirstLetters(undefined, false);
    const word = this.wordPuller.pullWord({
      packIds: this.getActivePackIds(),
      bucket: 'parry',
      activeFirstLetters: excluded,
      weakKeys: this.save.stats.weakKeys,
      reserveCaptureKey: this.isCatchAvailable(),
    });

    const baseSec = computeParryWindowSec(
      word.length,
      this.getEffectiveWpm(),
      this.save.settings.tempoScale
    );
    const durationMs = Math.round(
      (this.save.settings.cozyMode ? Math.min(7.0, baseSec * 1.35) : baseSec) * 1000
    );

    this.parry = {
      active: true,
      move: parryMove,
      word,
      typed: '',
      typos: 0,
      durationMs,
      remainingMs: durationMs,
      startedAt: null,
    };

    soundManager.playParryTelegraph();
    this.hud?.showToast(`INCOMING! TYPE "${word.toUpperCase()}" TO PARRY!`, 'crimson', 1400);
    this.syncHud();
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    // Ignore typing inside modal text inputs if any exist
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.repeat) return;

    const key = event.key;

    // Allow Enter/Space to skip victory/capture celebration cleanly after brief beat
    if (this.phase === 'victory' || this.phase === 'defeat') {
      if ((key === 'Enter' || key === ' ') && performance.now() >= this.endReadyAt) {
        event.preventDefault();
        this.finishExitToOverworld();
      }
      return;
    }

    if (key === 'Tab') {
      event.preventDefault();
      if (this.phase === 'active') {
        this.swapToNextPartyMonster();
      }
      return;
    }

    if (key === 'Backspace') {
      // Mistake/Backspace never wipes the whole word
      event.preventDefault();
      return;
    }

    if (
      key === 'Shift' ||
      key === 'Control' ||
      key === 'Alt' ||
      key === 'Meta' ||
      key === 'CapsLock' ||
      key === 'Escape' ||
      key.length !== 1
    ) {
      return;
    }

    if (key === ' ') {
      event.preventDefault();
      return;
    }

    if (this.phase === 'capture') {
      this.handleCaptureKey(key);
      return;
    }

    if (this.phase === 'active') {
      this.handleActiveCombatKey(key);
    }
  };

  private handleActiveCombatKey(key: string): void {
    // 1. If nothing is currently locked, unambiguously lock onto Parry, CATCH, or one of the 3 Move Cards
    if (!this.lockTarget) {
      // Priority check: active Parry word
      if (this.parry?.active && matchesExpectedKey(key, this.parry.word[0])) {
        this.lockTarget = { kind: 'parry' };
        this.parry.startedAt = performance.now();
        this.currentTypoChars = [];
        this.advanceLockedKey(key);
        return;
      }

      // Check wild CATCH command when enemy HP <= 30%
      if (this.isCatchAvailable() && matchesExpectedKey(key, CATCH_WORD[0])) {
        const collidesWithCard = this.cards.some((c) => matchesExpectedKey(key, c.word[0]));
        if (!collidesWithCard) {
          this.lockTarget = { kind: 'catch' };
          this.catchTyped = '';
          this.catchStartedAt = performance.now();
          this.catchTypoChars = [];
          this.advanceLockedKey(key);
          return;
        }
      }

      // Check the 3 move cards (strictly unique first letters)
      for (const card of this.cards) {
        if (matchesExpectedKey(key, card.word[0])) {
          this.lockTarget = { kind: 'card', slotIndex: card.slotIndex };
          card.locked = true;
          card.startedAt = performance.now();
          this.currentTypoChars = [];
          this.advanceLockedKey(key);
          return;
        }
      }

      // Unmatched printable key while unlocked -> gentle feedback without breaking state
      this.totalKeystrokes += 1;
      this.totalTypos += 1;
      this.keystrokeCombo = 0;
      soundManager.playTypoThud();
      this.syncHud();
      return;
    }

    // 2. Smart Parry Interrupt: if player is mid-card and an urgent Parry appears, allow switching
    // directly to Parry when typing Parry's first letter (if it's not the card's next expected letter).
    if (this.lockTarget.kind === 'card' && this.parry?.active && this.parry.typed.length === 0) {
      const activeCard = this.cards[this.lockTarget.slotIndex];
      const nextCardChar = activeCard?.word[activeCard.typed.length] ?? '';
      if (
        !matchesExpectedKey(key, nextCardChar) &&
        matchesExpectedKey(key, this.parry.word[0])
      ) {
        activeCard.locked = false;
        activeCard.typed = '';
        activeCard.typos = 0;
        activeCard.startedAt = null;
        activeCard.fadeAlpha = 1.0;
        this.lockTarget = { kind: 'parry' };
        this.parry.startedAt = performance.now();
        this.currentTypoChars = [];
        this.advanceLockedKey(key);
        return;
      }
    }

    this.advanceLockedKey(key);
  }

  private advanceLockedKey(key: string): void {
    if (!this.lockTarget) return;

    if (this.lockTarget.kind === 'parry') {
      const parry = this.parry;
      if (!parry || !parry.active) {
        this.lockTarget = null;
        return;
      }
      const expected = parry.word[parry.typed.length];
      this.totalKeystrokes += 1;
      if (matchesExpectedKey(key, expected)) {
        parry.typed += expected;
        this.keystrokeCombo += 1;
        soundManager.playKeyThock(this.keystrokeCombo);
        if (parry.typed.length >= parry.word.length) {
          this.resolveParrySuccess();
        }
      } else {
        parry.typos += 1;
        this.totalTypos += 1;
        this.keystrokeCombo = 0;
        this.currentTypoChars.push(expected.toLowerCase());
        soundManager.playTypoThud();
        this.hud?.triggerParryShake();
      }
      this.syncHud();
      return;
    }

    if (this.lockTarget.kind === 'catch') {
      if (!this.isCatchAvailable()) {
        this.lockTarget = null;
        this.catchTyped = '';
        this.syncHud();
        return;
      }
      const expected = CATCH_WORD[this.catchTyped.length];
      this.totalKeystrokes += 1;
      if (matchesExpectedKey(key, expected)) {
        this.catchTyped += expected;
        this.keystrokeCombo += 1;
        soundManager.playKeyThock(this.keystrokeCombo);
        if (this.catchTyped.length >= CATCH_WORD.length) {
          const elapsed = performance.now() - (this.catchStartedAt ?? performance.now());
          this.recordCompletedWord(CATCH_WORD, elapsed, this.catchTypoChars);
          this.catchTyped = '';
          this.lockTarget = null;
          this.startSoulBindingCapture();
          return;
        }
      } else {
        this.totalTypos += 1;
        this.keystrokeCombo = 0;
        this.catchTypoChars.push(expected.toLowerCase());
        soundManager.playTypoThud();
        this.hud?.triggerCatchShake();
      }
      this.syncHud();
      return;
    }

    // Move card locked
    const card = this.cards[this.lockTarget.slotIndex];
    if (!card) {
      this.lockTarget = null;
      return;
    }

    const expected = card.word[card.typed.length];
    this.totalKeystrokes += 1;

    if (matchesExpectedKey(key, expected)) {
      card.typed += expected;
      this.keystrokeCombo += 1;
      soundManager.playKeyThock(this.keystrokeCombo);

      // Gloom elemental twist: fade remaining untyped letters softly to ~35% midway through typing
      const shouldGloomFade =
        this.enemy.element === 'Gloom' || card.move.flags.includes('gloom_fade');
      if (shouldGloomFade && card.typed.length >= Math.max(1, Math.floor(card.word.length * 0.35))) {
        card.fadeAlpha = 0.35;
      }

      if (card.typed.length >= card.word.length) {
        this.executeCompletedMoveCard(card);
        return;
      }
    } else {
      card.typos += 1;
      this.totalTypos += 1;
      this.keystrokeCombo = 0;
      this.currentTypoChars.push(expected.toLowerCase());
      soundManager.playTypoThud();
      this.hud?.triggerCardShake(card.slotIndex);
    }

    this.syncHud();
  }

  private recordCompletedWord(word: string, elapsedMs: number, typoChars: string[]): number {
    const wordWpm = computeWordWpm(word.length, elapsedMs);
    this.wordsTyped += 1;
    this.wordWpms.push(wordWpm);
    if (wordWpm > this.peakWpm) {
      this.peakWpm = wordWpm;
    }
    if (typoChars.length === 0) {
      this.cleanWordStreak += 1;
    } else {
      this.cleanWordStreak = 0;
    }
    saveStore.recordWordTelemetry(this.save, word, wordWpm, typoChars);
    this.recomputeEnemyInterval();
    return wordWpm;
  }

  private executeCompletedMoveCard(card: ActiveMoveCard): void {
    const now = performance.now();
    const elapsedMs = Math.max(250, now - (card.startedAt ?? now));
    const typos = card.typos;
    const typoChars = [...this.currentTypoChars];
    const wordWpm = this.recordCompletedWord(card.word, elapsedMs, typoChars);

    // Unlock immediately before applying results
    const completedSlot = card.slotIndex;
    const move = card.move;
    const typedWord = card.word;
    this.lockTarget = null;
    this.currentTypoChars = [];

    if (typos === 0) {
      soundManager.playComboChime(this.cleanWordStreak);
    }

    const lead = this.getActivePartyMonster();
    const playerStats = computeMonsterStats(this.playerDef.baseStats, lead.level, lead.pristineBond);
    const effectiveAtk = Math.round(playerStats.atk * (this.buffs.atkUpTurns > 0 ? 1.25 : 1.0));
    const effectiveEnemyDef = move.flags.includes('ignore_def_buffs')
      ? this.enemy.def
      : Math.max(1, Math.round(this.enemy.def * this.buffs.enemyDefMult));

    const flowFull = this.flow >= 100 && move.power > 0;
    const extraMult = this.buffs.nextAtkMult;
    const forceMaxSpeed = this.buffs.forceMaxSpeed;

    const critBonus =
      move.flags.includes('crit_15') && typos === 0 && this.cleanWordStreak >= 2;

    const lexidexRatio =
      saveStore.getCaughtCount(this.save) /
      Math.max(16, contentRegistry.listMonsters().length);

    const dmgResult = calculateTypingDamage({
      level: lead.level,
      move,
      attackerElement: this.playerDef.element,
      defenderElement: this.enemy.element,
      atk: effectiveAtk,
      def: effectiveEnemyDef,
      wordWpm,
      playerAvgWpm: this.save.stats.rollingWpm,
      typos,
      flowFull,
      extraMult,
      typedWord,
      elapsedMs,
      cleanWordStreak: this.cleanWordStreak,
      defenderHasStatus: this.enemy.statuses.length > 0,
      defenderTerraShielded: this.enemy.terraShielded,
      lexidexRatio,
      forceMaxSpeedMult: forceMaxSpeed,
      critBonus,
    });

    // Consume single-use offensive buffs when attacking
    if (move.power > 0) {
      this.buffs.nextAtkMult = 1.0;
      this.buffs.forceMaxSpeed = false;
      if (this.buffs.atkUpTurns > 0) this.buffs.atkUpTurns -= 1;
    }

    // Flow consumption or gain
    const wasFlowFull = this.flow >= 100;
    if (flowFull) {
      this.flow = 0;
      soundManager.playSfx('flow_crit', { gain: 0.95 });
      if (move.flowGain > 0) {
        this.flow = clamp(this.flow + Math.round(move.flowGain * 100), 0, 100);
      }
    } else {
      let flowDelta = Math.round(move.flowGain * 100);
      if (move.flags.includes('clean_bonus_flow') && typos === 0) flowDelta += 10;
      if (move.flags.includes('flow_surge_40')) flowDelta = Math.max(flowDelta, 40);
      this.flow = clamp(this.flow + flowDelta, 0, 100);
      if (!wasFlowFull && this.flow >= 100) {
        soundManager.playSfx('flow_ready', { gain: 0.9 });
      }
    }

    // Animate player lunge
    this.playAttackLunge('player');

    // Deal damage & VFX
    let toastMsg = '';
    let toastTone: ToastTone = 'ivory';

    if (dmgResult.damage > 0) {
      soundManager.playElementHit(move.element);
      this.hitStopMs = HIT_STOP_MS;

      if (dmgResult.brokeTerraArmor) {
        this.enemy.terraShielded = false;
        this.redrawTerraArmor();
        this.spawnElementParticles(this.enemyBaseX, this.enemyBaseY - 76, 'Terra', 22);
        this.spawnFloatingText(this.enemyBaseX, this.enemyBaseY - 155, 'ARMOR BROKEN!', '#ffe078');
        toastMsg = 'TERRA ARMOR SHATTERED!';
        toastTone = 'gold';
      }

      const wasAboveCatchWindow =
        !this.enemy.isBoss &&
        this.enemy.currentHp > Math.floor(this.enemy.maxHp * CATCH_HP_THRESHOLD);
      let nextHp = Math.max(0, this.enemy.currentHp - dmgResult.damage);
      // Kid-friendly Quick Jab catch mercy: never leap straight from >30% HP to 0 HP on a wild Quick Jab
      if (wasAboveCatchWindow && nextHp === 0 && move.slot === 'Quick Jab' && !flowFull) {
        nextHp = Math.max(1, Math.floor(this.enemy.maxHp * 0.22));
        toastMsg = `WEAKENED! TYPE "CATCH" TO BIND ${this.enemy.name.toUpperCase()}!`;
        toastTone = 'gold';
      }
      this.enemy.currentHp = nextHp;
      this.playHitReaction('enemy', flowFull || dmgResult.effectiveness === 'super');
      this.spawnElementParticles(
        this.enemyBaseX,
        this.enemyBaseY - 82,
        move.element,
        flowFull ? 24 : 16
      );

      const dmgColor = flowFull
        ? '#ffe052'
        : dmgResult.effectiveness === 'super'
          ? '#63f599'
          : dmgResult.effectiveness === 'resisted'
            ? '#b8c7d9'
            : '#ffffff';
      const dmgLabel = flowFull ? `CRIT -${dmgResult.damage}!` : `-${dmgResult.damage}`;
      this.spawnFloatingText(this.enemyBaseX, this.enemyBaseY - 122, dmgLabel, dmgColor);

      if (flowFull) {
        toastMsg = `FLOW CRIT! 1.5× (${dmgResult.damage} DMG)`;
        toastTone = 'gold';
      } else if (!toastMsg && dmgResult.effectiveness === 'super') {
        toastMsg = `SUPER EFFECTIVE! (${dmgResult.damage} DMG)`;
        toastTone = 'emerald';
      } else if (!toastMsg && dmgResult.effectiveness === 'resisted') {
        toastMsg = 'RESISTED... TRY ANOTHER ELEMENT!';
        toastTone = 'cyan';
      }
    }

    // Apply move status effects & utility flags
    const effectNote = this.applyMoveEffects(move, typos, dmgResult.damage);
    if (effectNote && !toastMsg) {
      toastMsg = effectNote.message;
      toastTone = effectNote.tone;
    }

    if (toastMsg) {
      this.hud?.showToast(toastMsg, toastTone, 1450);
    }

    // Check enemy defeat
    if (this.enemy.currentHp <= 0) {
      this.handleVictory('won');
      return;
    }

    // Refresh completed card & surface signature Finisher if Flow just hit 100%
    this.refreshCard(completedSlot);
    if (!wasFlowFull && this.flow >= 100 && completedSlot !== 2) {
      const leadMoves = contentRegistry.getMovesForMonster(lead.monsterId, lead.moves);
      if (leadMoves.some((m) => m.slot === 'Finisher')) {
        this.refreshCard(2);
      }
    }
    if (this.isCatchAvailable()) {
      this.clearCaptureKeyCollision();
    }

    // Cozy Mode: advance enemy calmly once per completed player word
    if (this.save.settings.cozyMode) {
      this.processStatusTick();
      if (this.enemy.currentHp <= 0) {
        this.handleVictory('won');
        return;
      }
      this.advanceCozyEnemyTurn();
    }

    this.syncHud();
  }

  private advanceCozyEnemyTurn(): void {
    if (this.parry?.active) return;
    if (this.enemy.stunMs > 0) {
      this.enemy.stunMs = 0;
      this.enemy.attackChargeMs = 0;
      return;
    }
    this.cozyTurnCounter += 1;
    if (this.cozyTurnCounter % 2 === 0) {
      this.enemy.attackChargeMs = 0;
      this.triggerEnemyParryTelegraph();
    } else {
      this.enemy.attackChargeMs = Math.round(this.enemy.attackIntervalMs * 0.55);
    }
  }

  private applyMoveEffects(
    move: MoveDefinition,
    typos: number,
    damageDealt: number
  ): { message: string; tone: ToastTone } | null {
    const flags = move.flags ?? [];
    const lead = this.getActivePartyMonster();
    let note: { message: string; tone: ToastTone } | null = null;

    // Status application
    if (move.status !== 'None') {
      const guaranteed = flags.includes('guaranteed_status') || move.slot === 'Skill';
      let apply = guaranteed;
      if (flags.includes('burn_chance_15')) apply = Math.random() < 0.15;
      if (flags.includes('burn_chance_25')) apply = Math.random() < 0.25;

      if (apply) {
        if (move.status === 'Guard') {
          this.applyStatus(this.playerStatuses, 'Guard', 2);
          soundManager.playSfx('status_guard');
          this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 125, 'GUARD +35% DEF', '#7ee38c');
          note = { message: 'GUARD ACTIVE (+35% DEF FOR 2 HITS)!', tone: 'emerald' };
        } else if (move.status === 'Jolt') {
          this.enemy.attackChargeMs = Math.max(0, this.enemy.attackChargeMs - 1500);
          this.applyStatus(this.enemy.statuses, 'Jolt', 1);
          soundManager.playSfx('status_jolt');
          this.spawnFloatingText(this.enemyBaseX, this.enemyBaseY - 148, 'JOLT -1.5s!', '#ffe04d');
          note = { message: 'JOLTED! ENEMY BAR PUSHED BACK 1.5s!', tone: 'gold' };
        } else {
          this.applyStatus(this.enemy.statuses, move.status, 3);
          const sfxMap: Record<string, 'status_burn' | 'status_soak' | 'status_mist'> = {
            Burn: 'status_burn',
            Soak: 'status_soak',
            Mist: 'status_mist',
          };
          const sfx = sfxMap[move.status];
          if (sfx) soundManager.playSfx(sfx);
          note = {
            message:
              move.status === 'Burn'
                ? `${this.enemy.name.toUpperCase()} IS BURNED!`
                : move.status === 'Soak'
                  ? `SOAKED! ENEMY SLOWED -20%!`
                  : `MIST! ENEMY SLOWED -15%!`,
            tone: move.status === 'Burn' ? 'gold' : move.status === 'Soak' ? 'cyan' : 'violet',
          };
        }
      }
    }

    // Pushback / delay / stun flags
    const pushbackMap: Array<[string, number]> = [
      ['pushback_3000', 3000],
      ['pushback_2500', 2500],
      ['pushback_2000', 2000],
      ['pushback_1500', 1500],
      ['delay_enemy_1000', 1000],
      ['pushback_500', 500],
    ];
    for (const [flag, ms] of pushbackMap) {
      if (flags.includes(flag) && move.status !== 'Jolt') {
        this.enemy.attackChargeMs = Math.max(0, this.enemy.attackChargeMs - ms);
        note = note ?? { message: `PUSHED ENEMY BACK ${(ms / 1000).toFixed(1)}s!`, tone: 'cyan' };
      }
    }
    if (flags.includes('slow_bar_10')) {
      this.enemy.attackChargeMs = Math.max(0, this.enemy.attackChargeMs - this.enemy.attackIntervalMs * 0.1);
    }
    if (flags.includes('shake_enemy_bar')) {
      this.enemy.attackChargeMs = Math.max(0, this.enemy.attackChargeMs - 900);
    }

    if (flags.includes('stun_2000') || flags.includes('freeze_2000')) {
      this.enemy.stunMs = Math.max(this.enemy.stunMs, 2000);
      note = { message: 'ENEMY FROZEN FOR 2.0s!', tone: 'cyan' };
    } else if (flags.includes('stun_1000')) {
      this.enemy.stunMs = Math.max(this.enemy.stunMs, 1000);
    } else if (flags.includes('stun_500')) {
      this.enemy.stunMs = Math.max(this.enemy.stunMs, 500);
    }

    // Self buffs & heals
    if (flags.includes('self_atk_up_25')) {
      this.buffs.atkUpTurns = 2;
      note = { message: 'ATK BOOSTED +25% FOR 2 ATTACKS!', tone: 'gold' };
    }
    if (flags.includes('next_atk_140')) {
      this.buffs.nextAtkMult = Math.max(this.buffs.nextAtkMult, 1.4);
      note = { message: 'CHARGED! NEXT ATTACK 1.4× DMG!', tone: 'gold' };
    }
    if (flags.includes('next_max_speed_mult')) {
      this.buffs.forceMaxSpeed = true;
      note = { message: 'POLARIS LOCK! MAX SPEED MULT NEXT!', tone: 'cyan' };
    }
    if (flags.includes('self_def_up_10')) {
      this.buffs.defUpTurns = 1;
    }
    if (flags.includes('self_spd_up_20')) {
      this.buffs.spdUpTurns = 2;
    }
    if (flags.includes('absorb_20')) {
      this.buffs.absorbRatio = Math.max(this.buffs.absorbRatio, 0.2);
    }
    if (flags.includes('halve_next_hit')) {
      this.buffs.absorbRatio = Math.max(this.buffs.absorbRatio, 0.5);
    }
    if (flags.includes('reflect_25')) {
      this.buffs.reflectRatio = Math.max(this.buffs.reflectRatio, 0.25);
    }
    if (flags.includes('shield_10')) {
      this.buffs.shieldHp += Math.max(4, Math.round(lead.maxHp * 0.1));
    }
    if (flags.includes('clean_evade_next') && typos === 0) {
      this.buffs.evadeNext = true;
      note = { message: 'PHANTOM STEP! NEXT HIT EVADED!', tone: 'violet' };
    }

    // Heals
    let healAmount = 0;
    if (flags.includes('heal_30')) healAmount += Math.round(lead.maxHp * 0.3);
    if (flags.includes('heal_20')) healAmount += Math.round(lead.maxHp * 0.2);
    if (flags.includes('heal_on_hit_25')) healAmount += Math.round(lead.maxHp * 0.25);
    if (flags.includes('clean_heal_15') && typos === 0) healAmount += Math.round(lead.maxHp * 0.15);
    if (flags.includes('lifesteal_25') && damageDealt > 0) healAmount += Math.max(1, Math.round(damageDealt * 0.25));

    if (healAmount > 0) {
      lead.currentHp = Math.min(lead.maxHp, lead.currentHp + healAmount);
      this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 125, `+${healAmount} HP`, '#5ef59b');
      note = note ?? { message: `RESTORED +${healAmount} HP!`, tone: 'emerald' };
    }

    // Cleanses & debuffs
    if (flags.includes('cleanse_all')) {
      this.playerStatuses = this.playerStatuses.filter((s) => s.type === 'Guard');
      note = { message: 'STATUSES CLEANSED!', tone: 'emerald' };
    } else if (flags.includes('clean_cleanse_1') && typos === 0) {
      const idx = this.playerStatuses.findIndex((s) => s.type !== 'Guard');
      if (idx >= 0) this.playerStatuses.splice(idx, 1);
    }
    if (flags.includes('enemy_def_down_10')) {
      this.buffs.enemyDefMult = Math.max(0.7, this.buffs.enemyDefMult * 0.9);
    }
    if (flags.includes('enemy_atk_down_15')) {
      this.buffs.enemyAtkMult = Math.max(0.7, this.buffs.enemyAtkMult * 0.85);
    }
    if (flags.includes('enemy_spd_down_10')) {
      this.buffs.enemySpdMult = Math.max(0.7, this.buffs.enemySpdMult * 0.9);
      this.recomputeEnemyInterval();
    }
    if (flags.includes('enemy_spd_down_15')) {
      this.buffs.enemySpdMult = Math.max(0.65, this.buffs.enemySpdMult * 0.85);
      this.recomputeEnemyInterval();
    }
    if (flags.includes('brief_blind')) {
      this.applyStatus(this.enemy.statuses, 'Mist', 1);
    }

    return note;
  }

  private resolveParrySuccess(): void {
    const parry = this.parry;
    if (!parry) return;

    const elapsedMs = Math.max(250, performance.now() - (parry.startedAt ?? performance.now()));
    this.recordCompletedWord(parry.word, elapsedMs, [...this.currentTypoChars]);

    const move = parry.move;
    this.parry = null;
    this.lockTarget = null;
    this.currentTypoChars = [];
    this.parriesLanded += 1;

    const wasFull = this.flow >= 100;
    const flowGain = Math.max(20, Math.round(move.flowGain * 100));
    this.flow = clamp(this.flow + flowGain, 0, 100);
    if (!wasFull && this.flow >= 100) {
      soundManager.playSfx('flow_ready');
    }

    soundManager.playParryClink();
    this.spawnElementParticles(this.playerBaseX + 34, this.playerBaseY - 76, 'Volt', 16);
    this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 130, 'PARRIED!', '#ffe066');

    // Parry stance bonus flags
    const flags = move.flags ?? [];
    if (flags.includes('pushback_500')) {
      this.enemy.attackChargeMs = Math.max(0, this.enemy.attackChargeMs - 500);
    }
    if (flags.includes('next_atk_up_10')) {
      this.buffs.nextAtkMult = Math.max(this.buffs.nextAtkMult, 1.1);
    }
    if (flags.includes('stun_1000')) {
      this.enemy.stunMs = Math.max(this.enemy.stunMs, 1000);
    }
    if (flags.includes('counter_spark_25')) {
      const counterDmg = Math.max(3, Math.floor(this.enemy.maxHp * 0.08));
      this.enemy.currentHp = Math.max(1, this.enemy.currentHp - counterDmg);
      this.spawnFloatingText(this.enemyBaseX, this.enemyBaseY - 122, `COUNTER -${counterDmg}`, '#ffe052');
      if (this.isCatchAvailable()) {
        this.clearCaptureKeyCollision();
      }
    }

    this.hud?.showToast(`PERFECT PARRY! +${flowGain}% FLOW!`, 'gold', 1400);
    this.syncHud();
  }

  private resolveParryMiss(): void {
    const wasLockedOnParry = this.lockTarget?.kind === 'parry';
    this.parry = null;
    if (wasLockedOnParry) {
      this.lockTarget = null;
      this.currentTypoChars = [];
    }

    soundManager.playParryMiss();
    this.executeEnemyAttack();
  }

  private executeEnemyAttack(): void {
    const lead = this.getActivePartyMonster();
    const playerStats = computeMonsterStats(this.playerDef.baseStats, lead.level, lead.pristineBond);

    this.playAttackLunge('enemy');

    if (this.buffs.evadeNext) {
      this.buffs.evadeNext = false;
      this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 125, 'EVADED!', '#c4adff');
      this.hud?.showToast('PHANTOM EVADE!', 'violet', 1200);
      this.syncHud();
      return;
    }

    const attackMoves = this.enemy.moves.filter((m) => m.power > 0);
    const chosenMove =
      attackMoves[Math.floor(Math.random() * attackMoves.length)] ?? this.enemy.moves[0];

    const guardStatus = this.playerStatuses.find((s) => s.type === 'Guard');
    const playerDef = Math.round(playerStats.def * (this.buffs.defUpTurns > 0 ? 1.1 : 1.0));
    if (this.buffs.defUpTurns > 0) this.buffs.defUpTurns -= 1;

    const enemyAtk = Math.max(1, Math.round(this.enemy.atk * this.buffs.enemyAtkMult));
    const { damage: rawDamage } = calculateEnemyDamage({
      enemyLevel: this.enemy.level,
      movePower: chosenMove?.power ?? 40,
      moveElement: chosenMove?.element ?? this.enemy.element,
      enemyElement: this.enemy.element,
      enemyAtk,
      playerElement: this.playerDef.element,
      playerDef,
      playerGuarded: Boolean(guardStatus),
      isBoss: this.enemy.isBoss,
    });

    // Consume 1 Guard hit
    if (guardStatus) {
      guardStatus.remainingTicks -= 1;
      if (guardStatus.remainingTicks <= 0) {
        this.playerStatuses = this.playerStatuses.filter((s) => s !== guardStatus);
      }
    }

    let finalDamage = Math.max(1, Math.round(rawDamage * (1 - this.buffs.absorbRatio)));
    this.buffs.absorbRatio = 0;

    if (this.buffs.shieldHp > 0) {
      const absorbed = Math.min(this.buffs.shieldHp, finalDamage);
      this.buffs.shieldHp -= absorbed;
      finalDamage = Math.max(0, finalDamage - absorbed);
    }

    // Reflect damage if player had reflect shield
    if (this.buffs.reflectRatio > 0 && rawDamage > 0) {
      const reflected = Math.max(1, Math.round(rawDamage * this.buffs.reflectRatio));
      this.buffs.reflectRatio = 0;
      this.enemy.currentHp = Math.max(1, this.enemy.currentHp - reflected);
      this.spawnFloatingText(this.enemyBaseX, this.enemyBaseY - 125, `REFLECT -${reflected}`, '#7ee38c');
      if (this.isCatchAvailable()) {
        this.clearCaptureKeyCollision();
      }
    }

    soundManager.playElementHit(chosenMove?.element ?? this.enemy.element);
    this.hitStopMs = HIT_STOP_MS;
    this.playHitReaction('player', false);
    this.spawnElementParticles(
      this.playerBaseX,
      this.playerBaseY - 82,
      chosenMove?.element ?? this.enemy.element,
      14
    );

    if (finalDamage > 0) {
      lead.currentHp = Math.max(0, lead.currentHp - finalDamage);
      this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 122, `-${finalDamage}`, '#ff7873');
    }

    // Small chance for enemy Elemental Skill to apply Burn
    if (chosenMove?.status === 'Burn' && Math.random() < 0.35 && lead.currentHp > 0) {
      this.applyStatus(this.playerStatuses, 'Burn', 2);
    }

    if (lead.currentHp <= 0) {
      this.handlePlayerMonsterFainted();
      return;
    }

    this.syncHud();
  }

  private handlePlayerMonsterFainted(): void {
    const nextLivingIdx = this.save.party.findIndex(
      (m, idx) => idx !== this.activePartyIndex && m.currentHp > 0
    );

    if (nextLivingIdx >= 0) {
      const prevName = this.playerDef.name.toUpperCase();
      this.switchToPartyIndex(nextLivingIdx);
      this.hud?.showToast(
        `${prevName} RESTS — GO ${this.playerDef.name.toUpperCase()}!`,
        'cyan',
        1700
      );
      return;
    }

    // All party fainted -> Kid-Friendly Recovery at Scribe Dojo!
    this.handleDefeatRecovery();
  }

  private swapToNextPartyMonster(): void {
    const livingIndices = this.save.party
      .map((m, idx) => ({ m, idx }))
      .filter(({ m }) => m.currentHp > 0)
      .map(({ idx }) => idx);

    if (livingIndices.length <= 1) return;
    const pos = livingIndices.indexOf(this.activePartyIndex);
    const nextIdx = livingIndices[(pos + 1) % livingIndices.length];
    this.switchToPartyIndex(nextIdx);
    this.hud?.showToast(`SWAPPED TO ${this.playerDef.name.toUpperCase()}!`, 'cyan', 1300);
  }

  private switchToPartyIndex(nextIdx: number): void {
    this.activePartyIndex = nextIdx;
    const nextMon = this.getActivePartyMonster();
    this.playerDef =
      contentRegistry.getMonster(nextMon.monsterId) ??
      contentRegistry.getMonster('gk_001') ??
      contentRegistry.listMonsters()[0];

    this.playerStatuses = [];
    this.lockTarget = null;
    this.currentTypoChars = [];
    this.catchTyped = '';

    // Swap player sprite texture cleanly
    const texKey = ensureMonsterTexture(this, this.playerDef, nextMon.pristineBond);
    if (this.playerSprite) {
      this.playerSprite.setTexture(texKey, this.resolveFrame(texKey, 'idle'));
      this.playerSprite.setFlipX(true);
      this.playerSprite.x = this.playerBaseX - 56;
      this.tweens.add({
        targets: this.playerSprite,
        x: this.playerBaseX,
        duration: 240,
        ease: 'Back.easeOut',
        onComplete: () => this.startPlayerIdleTween(),
      });
    }

    soundManager.playSfx('ui_click');
    soundManager.playCry(this.playerDef.id, this.playerDef.cryUrl);
    this.dealAllCards();
    this.syncHud();
  }

  private applyStatus(
    list: ActiveStatus[],
    type: Exclude<StatusEffect, 'None'>,
    ticks: number
  ): void {
    const existing = list.find((s) => s.type === type);
    if (existing) {
      existing.remainingTicks = Math.max(existing.remainingTicks, ticks);
      existing.remainingMs = ticks * STATUS_TICK_MS;
    } else {
      list.push({
        type,
        remainingTicks: ticks,
        remainingMs: ticks * STATUS_TICK_MS,
      });
    }
  }

  private hasStatus(list: ActiveStatus[], type: Exclude<StatusEffect, 'None'>): boolean {
    return list.some((s) => s.type === type && s.remainingTicks > 0);
  }

  private processStatusTick(): void {
    // Enemy statuses
    for (let i = this.enemy.statuses.length - 1; i >= 0; i--) {
      const s = this.enemy.statuses[i];
      if (s.type === 'Burn') {
        const burnDmg = Math.max(1, Math.floor(this.enemy.maxHp * 0.05));
        this.enemy.currentHp = Math.max(0, this.enemy.currentHp - burnDmg);
        soundManager.playSfx('status_burn', { gain: 0.65 });
        this.spawnElementParticles(this.enemyBaseX, this.enemyBaseY - 82, 'Ember', 8);
        this.spawnFloatingText(this.enemyBaseX, this.enemyBaseY - 125, `BURN -${burnDmg}`, '#ff944d');
      }
      s.remainingTicks -= 1;
      if (s.remainingTicks <= 0) {
        this.enemy.statuses.splice(i, 1);
      }
    }

    if (this.enemy.currentHp <= 0) {
      this.handleVictory('won');
      return;
    }

    if (this.isCatchAvailable()) {
      this.clearCaptureKeyCollision();
    }

    // Player Burn ticks (Guard decrements on enemy hit, not time)
    const lead = this.getActivePartyMonster();
    for (let i = this.playerStatuses.length - 1; i >= 0; i--) {
      const s = this.playerStatuses[i];
      if (s.type === 'Guard') continue;
      if (s.type === 'Burn') {
        const burnDmg = Math.max(1, Math.floor(lead.maxHp * 0.05));
        lead.currentHp = Math.max(1, lead.currentHp - burnDmg); // Kid-friendly: Burn won't silently KO player
        this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 125, `BURN -${burnDmg}`, '#ff944d');
      }
      s.remainingTicks -= 1;
      if (s.remainingTicks <= 0) {
        this.playerStatuses.splice(i, 1);
      }
    }
  }

  // ==================== SOUL-BINDING CAPTURE ====================

  private startSoulBindingCapture(): void {
    this.phase = 'capture';
    this.parry = null;
    this.lockTarget = null;
    this.currentTypoChars = [];
    gameRuntime.setScreen('capture');

    const words = this.wordPuller.pullCaptureChant({
      packIds: this.getActivePackIds(),
      weakKeys: this.save.stats.weakKeys,
    });

    const totalChars = words[0].length + words[1].length + words[2].length;
    const charsPerSec = (clamp(this.getEffectiveWpm(), 10, 90) * 5) / 60;
    const baseSec = clamp((totalChars / charsPerSec) * 2.4 + 6.0, 9.5, 24.0);
    const cozyMult = this.save.settings.cozyMode ? 1.6 : 1.0;
    const durationMs = Math.round(baseSec * cozyMult * 1000);

    this.capture = {
      active: true,
      words,
      currentWordIndex: 0,
      typed: '',
      totalTypos: 0,
      ringDurationMs: durationMs,
      ringRemainingMs: durationMs,
      shakeMs: 0,
    };
    this.catchStartedAt = performance.now();

    soundManager.playBindingPulse(0);
    this.hud?.showToast('SOUL-BINDING BEGUN! CHANT ALL 3 WORDS!', 'gold', 1500);
    this.syncHud();
  }

  private updateCapturePhase(dt: number): void {
    const cap = this.capture;
    if (!cap || !cap.active) return;

    cap.ringRemainingMs = Math.max(0, cap.ringRemainingMs - dt);
    if (cap.shakeMs > 0) {
      cap.shakeMs = Math.max(0, cap.shakeMs - dt);
    }

    if (cap.ringRemainingMs <= 0) {
      this.resolveCaptureFailed();
    }
  }

  private handleCaptureKey(key: string): void {
    const cap = this.capture;
    if (!cap || !cap.active) return;

    const activeWord = cap.words[cap.currentWordIndex] ?? '';
    const expected = activeWord[cap.typed.length];
    if (!expected) return;

    this.totalKeystrokes += 1;

    if (matchesExpectedKey(key, expected)) {
      cap.typed += expected;
      this.keystrokeCombo += 1;
      soundManager.playKeyThock(this.keystrokeCombo);

      if (cap.typed.length >= activeWord.length) {
        const now = performance.now();
        const elapsed = Math.max(250, now - (this.catchStartedAt ?? now));
        this.recordCompletedWord(activeWord, elapsed, [...this.currentTypoChars]);
        this.currentTypoChars = [];
        this.catchStartedAt = now;

        cap.currentWordIndex += 1;
        cap.typed = '';
        this.spawnElementParticles(this.enemyBaseX, this.enemyBaseY - 76, 'Volt', 16);

        if (cap.currentWordIndex >= cap.words.length) {
          this.resolveCaptureSuccess();
          return;
        }
        soundManager.playBindingPulse(cap.currentWordIndex);
      }
    } else {
      // Typo shakes ring & subtracts 0.5s, NEVER wipes the word
      cap.totalTypos += 1;
      this.totalTypos += 1;
      this.keystrokeCombo = 0;
      this.currentTypoChars.push(expected.toLowerCase());
      cap.shakeMs = 260;
      cap.ringRemainingMs = Math.max(250, cap.ringRemainingMs - 500);
      soundManager.playBindingShake();
      this.hud?.triggerCaptureShake();
    }

    this.syncHud();
  }

  private resolveCaptureSuccess(): void {
    const cap = this.capture;
    const pristineBond = Boolean(cap && cap.totalTypos === 0);
    if (cap) cap.active = false;
    this.capture = null;

    soundManager.playCaptureFanfare();

    // Celebratory capture animation: enemy pops into happy pose & shrinks into glowing rune
    if (this.enemySprite) {
      this.setSpritePose(this.enemySprite, 'happy');
      if (this.enemyIdleTween) this.enemyIdleTween.stop();
      this.tweens.add({
        targets: this.enemySprite,
        scaleX: 0.15,
        scaleY: 0.15,
        y: this.enemyBaseY - 72,
        alpha: 0.1,
        duration: 520,
        ease: 'Back.easeIn',
      });
    }
    this.spawnElementParticles(
      this.enemyBaseX,
      this.enemyBaseY - 76,
      pristineBond ? 'Tide' : 'Volt',
      30
    );

    const caughtMonster = createPartyMonster(this.enemyDef, this.enemy.level, {
      pristineBond,
      caughtBiome: this.save.playerPosition.biome,
    });
    const { addedTo, isNewDiscovery } = saveStore.registerLexidexCaught(this.save, caughtMonster);

    emitMilestone('monster_caught', {
      monsterId: this.enemyDef.id,
      name: this.enemyDef.name,
      level: this.enemy.level,
      pristineBond,
      addedTo,
      isNewDiscovery,
    });

    if (pristineBond) {
      emitMilestone('pristine_bond', {
        monsterId: this.enemyDef.id,
        name: this.enemyDef.name,
        level: this.enemy.level,
      });
    }

    this.handleVictory('caught', caughtMonster, pristineBond, addedTo);
  }

  private resolveCaptureFailed(): void {
    if (this.capture) this.capture.active = false;
    this.capture = null;
    this.currentTypoChars = [];
    this.phase = 'active';
    gameRuntime.setScreen('battle');

    // Gently nudge enemy HP slightly above 0 while keeping it close to catchable
    const smallBounce = Math.max(2, Math.round(this.enemy.maxHp * 0.08));
    this.enemy.currentHp = Math.min(this.enemy.maxHp, this.enemy.currentHp + smallBounce);
    this.enemy.attackChargeMs = 0;

    soundManager.playParryMiss();
    this.hud?.showToast(`${this.enemy.name.toUpperCase()} BROKE FREE! TRY AGAIN!`, 'crimson', 1600);
    this.dealAllCards();
    this.syncHud();
  }

  // ==================== VICTORY & KID-FRIENDLY RECOVERY ====================

  private handleVictory(
    outcome: 'won' | 'caught',
    caughtMonster?: PartyMonster,
    pristineBond?: boolean,
    addedTo?: 'party' | 'box'
  ): void {
    if (this.phase === 'victory' || this.phase === 'defeat') return;
    this.phase = 'victory';
    this.parry = null;
    this.lockTarget = null;
    this.capture = null;
    gameRuntime.setScreen('battle');

    // Celebration poses
    if (this.playerSprite) {
      this.setSpritePose(this.playerSprite, 'happy');
      this.tweens.add({
        targets: this.playerSprite,
        y: this.playerBaseY - 22,
        duration: 210,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeOut',
      });
    }
    if (outcome === 'won' && this.enemySprite) {
      if (this.enemyIdleTween) this.enemyIdleTween.stop();
      this.setSpritePose(this.enemySprite, 'hit');
      this.tweens.add({
        targets: this.enemySprite,
        alpha: 0,
        y: this.enemyBaseY + 24,
        duration: 420,
        ease: 'Quad.easeIn',
      });
    }

    // Accuracy & streak stats
    const accuracyPct =
      this.totalKeystrokes > 0
        ? Math.round(((this.totalKeystrokes - this.totalTypos) / this.totalKeystrokes) * 100)
        : 100;
    const avgWpm =
      this.wordWpms.length > 0
        ? Math.round(this.wordWpms.reduce((a, b) => a + b, 0) / this.wordWpms.length)
        : Math.round(this.save.stats.rollingWpm);

    this.save.stats.battlesFought += 1;
    this.save.stats.battlesWon += 1;

    if (accuracyPct >= 95 && this.wordsTyped >= 2) {
      this.save.stats.accuracyStreak95 += 1;
      if (this.save.stats.accuracyStreak95 >= 3) {
        emitMilestone('accuracy_95_streak', {
          streak: this.save.stats.accuracyStreak95,
          accuracyPct,
          rollingWpm: this.save.stats.rollingWpm,
        });
      }
    } else if (this.wordsTyped >= 2) {
      this.save.stats.accuracyStreak95 = 0;
    }

    // XP & Evolution for active lead + shared XP for living party
    const xpReward = computeBattleXpReward(
      this.enemy.level,
      this.enemy.isBoss,
      outcome === 'caught'
    );
    const lead = this.getActivePartyMonster();
    const xpResult = awardBattleXp(lead, this.playerDef, xpReward, (id) =>
      contentRegistry.getMonster(id)
    );

    if (xpResult.leveledUp) {
      soundManager.playSfx('level_up', { gain: 0.95 });
    }
    if (xpResult.evolvedTo) {
      const evolvedDef = contentRegistry.getMonster(xpResult.evolvedTo);
      if (evolvedDef) {
        this.playerDef = evolvedDef;
        const prev = this.save.lexidex[evolvedDef.id];
        this.save.lexidex[evolvedDef.id] = {
          seen: true,
          caught: true,
          pristine: Boolean(prev?.pristine || lead.pristineBond),
          caughtCount: (prev?.caughtCount ?? 0) + 1,
        };
      }
    }

    const shareXp = Math.round(xpReward * 0.35);
    for (let i = 0; i < this.save.party.length; i++) {
      if (i === this.activePartyIndex) continue;
      const ally = this.save.party[i];
      if (ally.currentHp <= 0) continue;
      const allyDef = contentRegistry.getMonster(ally.monsterId);
      if (allyDef) {
        awardBattleXp(ally, allyDef, shareXp, (id) => contentRegistry.getMonster(id));
      }
    }

    // Kid-friendly Wild Win recovery: heal living party 50% MaxHP
    for (const member of this.save.party) {
      if (member.currentHp > 0) {
        member.currentHp = Math.min(member.maxHp, member.currentHp + Math.ceil(member.maxHp * 0.5));
      }
    }

    // Milestones
    emitMilestone('battle_won', {
      outcome,
      enemyId: this.enemy.monsterId,
      enemyName: this.enemy.name,
      enemyLevel: this.enemy.level,
      xpGained: xpReward,
      accuracyPct,
      avgWpm,
      rollingWpm: this.save.stats.rollingWpm,
    });

    if (this.enemy.isBoss) {
      if (this.save.playerPosition.biome === 'HomeRowMeadows' || this.enemy.monsterId === 'gk_106') {
        this.save.flags.homeRowSeal = true;
      }
      emitMilestone('boss_defeated', {
        bossId: this.enemy.monsterId,
        bossName: this.enemy.name,
        level: this.enemy.level,
        homeRowSeal: this.save.flags.homeRowSeal,
      });
    }

    void saveStore.save(this.save);

    this.finalResult = {
      outcome,
      enemyId: this.enemy.monsterId,
      enemyName: this.enemy.name,
      enemyLevel: this.enemy.level,
      isBoss: this.enemy.isBoss,
      caughtMonster,
      pristineBond,
      xpGained: xpReward,
      leveledUp: xpResult.leveledUp,
      newLevel: xpResult.leveledUp ? xpResult.newLevel : undefined,
      evolvedFrom: xpResult.evolvedFrom,
      evolvedTo: xpResult.evolvedTo,
      wordsTyped: this.wordsTyped,
      totalKeystrokes: this.totalKeystrokes,
      totalTypos: this.totalTypos,
      accuracyPct,
      peakWpm: Math.round(this.peakWpm || avgWpm),
      avgWpm,
      parriesLanded: this.parriesLanded,
    };

    // Compose celebratory summary banner
    const extras: string[] = [`+${xpReward} XP`, `${accuracyPct}% ACC`, `${avgWpm} WPM`];
    if (xpResult.leveledUp) extras.push(`LV. ${xpResult.newLevel}!`);
    if (xpResult.evolvedTo) {
      const evoName = contentRegistry.getMonster(xpResult.evolvedTo)?.name ?? xpResult.evolvedTo;
      extras.push(`EVOLVED TO ${evoName.toUpperCase()}!`);
    }
    if (outcome === 'caught') {
      extras.push(addedTo === 'party' ? 'JOINED PARTY!' : 'SENT TO BOX!');
    }
    if (this.enemy.isBoss) {
      extras.push('HOME-ROW SEAL EARNED!');
    }

    this.endBanner = {
      title:
        outcome === 'caught'
          ? pristineBond
            ? `✦ PRISTINE BOND! ${this.enemy.name.toUpperCase()} CAUGHT!`
            : `${this.enemy.name.toUpperCase()} BOUND!`
          : this.enemy.isBoss
            ? `★ SCRIBE MASTER DEFEATED!`
            : `VICTORY!`,
      subtitle: extras.join('  •  '),
      tone: outcome === 'caught' ? (pristineBond ? 'pristine' : 'capture') : 'victory',
    };

    this.endReadyAt = performance.now() + 550;
    this.syncHud();

    this.exitTimer = this.time.delayedCall(2600, () => {
      this.finishExitToOverworld();
    });
  }

  private handleDefeatRecovery(): void {
    if (this.phase === 'victory' || this.phase === 'defeat') return;
    this.phase = 'defeat';
    this.parry = null;
    this.lockTarget = null;
    this.capture = null;
    gameRuntime.setScreen('battle');

    const accuracyPct =
      this.totalKeystrokes > 0
        ? Math.round(((this.totalKeystrokes - this.totalTypos) / this.totalKeystrokes) * 100)
        : 100;
    const avgWpm =
      this.wordWpms.length > 0
        ? Math.round(this.wordWpms.reduce((a, b) => a + b, 0) / this.wordWpms.length)
        : Math.round(this.save.stats.rollingWpm);

    this.save.stats.battlesFought += 1;

    // Kid-Friendly Recovery: heal ALL party 100% MaxHP and return safely to Scribe Dojo
    for (const member of this.save.party) {
      member.currentHp = member.maxHp;
    }
    this.save.playerPosition = {
      biome: this.save.playerPosition.biome,
      x: 420,
      y: 430,
    };

    soundManager.playSfx('dojo_heal');
    void saveStore.save(this.save);

    this.finalResult = {
      outcome: 'lost',
      enemyId: this.enemy.monsterId,
      enemyName: this.enemy.name,
      enemyLevel: this.enemy.level,
      isBoss: this.enemy.isBoss,
      xpGained: 0,
      leveledUp: false,
      wordsTyped: this.wordsTyped,
      totalKeystrokes: this.totalKeystrokes,
      totalTypos: this.totalTypos,
      accuracyPct,
      peakWpm: Math.round(this.peakWpm || avgWpm),
      avgWpm,
      parriesLanded: this.parriesLanded,
    };

    this.endBanner = {
      title: 'BACK TO THE SCRIBE DOJO',
      subtitle: 'Your Glyphkin rested up — 100% HP restored for the next adventure!',
      tone: 'recovery',
    };

    this.endReadyAt = performance.now() + 550;
    this.syncHud();

    this.exitTimer = this.time.delayedCall(2500, () => {
      this.finishExitToOverworld();
    });
  }

  private finishExitToOverworld(): void {
    if (this.exited) return;
    this.exited = true;

    if (this.exitTimer) {
      this.exitTimer.remove(false);
      this.exitTimer = null;
    }

    if (this.scene.manager.keys['OverworldScene']) {
      this.scene.start('OverworldScene', {
        battleResult: this.finalResult,
        roamingUid: this.initPayload.roamingUid,
      });
    }
  }

  // ==================== VISUAL JUICE HELPERS ====================

  private playAttackLunge(attacker: 'player' | 'enemy'): void {
    const sprite = attacker === 'player' ? this.playerSprite : this.enemySprite;
    const baseX = attacker === 'player' ? this.playerBaseX : this.enemyBaseX;
    const dir = attacker === 'player' ? 1 : -1;
    if (!sprite || !sprite.active) return;

    this.setSpritePose(sprite, 'attack');
    this.tweens.add({
      targets: sprite,
      x: baseX + dir * 74,
      duration: 110,
      ease: 'Back.easeOut',
      yoyo: true,
      hold: 45,
      onComplete: () => {
        if (sprite.active && this.phase === 'active') {
          sprite.x = baseX;
          this.setSpritePose(sprite, 'idle');
        }
      },
    });
  }

  private playHitReaction(target: 'player' | 'enemy', heavy: boolean): void {
    const sprite = target === 'player' ? this.playerSprite : this.enemySprite;
    const baseX = target === 'player' ? this.playerBaseX : this.enemyBaseX;
    const recoilDir = target === 'player' ? -1 : 1;
    if (!sprite || !sprite.active) return;

    this.setSpritePose(sprite, 'hit');
    sprite.setTintFill(0xffffff);
    this.cameras.main.shake(heavy ? 150 : 100, heavy ? 0.0085 : 0.0045);

    this.time.delayedCall(95, () => {
      if (sprite.active) sprite.clearTint();
    });

    this.tweens.add({
      targets: sprite,
      x: baseX + recoilDir * (heavy ? 28 : 18),
      duration: 80,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (sprite.active && this.phase === 'active') {
          sprite.x = baseX;
          this.setSpritePose(sprite, 'idle');
        }
      },
    });
  }

  private spawnElementParticles(
    x: number,
    y: number,
    element: ElementType | 'Universal' | 'Neutral',
    count: number
  ): void {
    const palette = ELEMENT_PARTICLE_COLORS[element] ?? ELEMENT_PARTICLE_COLORS.Neutral;
    for (let i = 0; i < count; i++) {
      const color = palette[i % palette.length];
      const size = Phaser.Math.Between(6, 12);
      const particle = this.add.rectangle(x, y, size, size, color, 1).setDepth(16);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(36, 118);
      this.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 14,
        alpha: 0,
        scale: 0.25,
        angle: Phaser.Math.Between(-90, 90),
        duration: Phaser.Math.Between(280, 520),
        ease: 'Cubic.easeOut',
        onComplete: () => particle.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x + Phaser.Math.Between(-18, 18), y, label, {
        fontFamily: 'Trebuchet MS, Segoe UI, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color,
        stroke: '#11161f',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setScale(0.7)
      .setDepth(18);

    this.tweens.add({
      targets: txt,
      y: y - 54,
      scale: 1.08,
      duration: 200,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: txt,
          y: y - 82,
          alpha: 0,
          duration: 560,
          ease: 'Quad.easeIn',
          onComplete: () => txt.destroy(),
        });
      },
    });
  }

  // ==================== HUD & RUNTIME SNAPSHOT ====================

  private buildBuffLabels(): string[] {
    const labels: string[] = [];
    if (this.buffs.atkUpTurns > 0) labels.push(`ATK +25% (${this.buffs.atkUpTurns})`);
    if (this.buffs.nextAtkMult > 1.0) labels.push(`NEXT ${this.buffs.nextAtkMult.toFixed(1)}×`);
    if (this.buffs.forceMaxSpeed) labels.push('MAX SPD NEXT');
    if (this.buffs.evadeNext) labels.push('EVADE');
    if (this.buffs.absorbRatio > 0) labels.push(`ABSORB ${Math.round(this.buffs.absorbRatio * 100)}%`);
    if (this.buffs.shieldHp > 0) labels.push(`SHIELD ${this.buffs.shieldHp}`);
    return labels;
  }

  private syncHud(): void {
    if (!this.hud) return;
    const lead = this.getActivePartyMonster();
    const livingPartyCount = this.save.party.filter((m) => m.currentHp > 0).length;

    const state: BattleHudRenderState = {
      phase: this.phase,
      player: {
        name: lead.nickname ?? this.playerDef.name,
        level: lead.level,
        element: this.playerDef.element,
        currentHp: lead.currentHp,
        maxHp: lead.maxHp,
        flow: this.flow,
        pristineBond: lead.pristineBond,
        statuses: this.playerStatuses,
        buffLabels: this.buildBuffLabels(),
        livingPartyCount,
        activePartyIndex: this.activePartyIndex,
        totalPartyCount: this.save.party.length,
      },
      enemy: {
        name: this.enemy.name,
        level: this.enemy.level,
        element: this.enemy.element,
        currentHp: this.enemy.currentHp,
        maxHp: this.enemy.maxHp,
        isBoss: this.enemy.isBoss,
        terraShielded: this.enemy.terraShielded,
        chargeRatio:
          this.enemy.attackIntervalMs > 0
            ? clamp(this.enemy.attackChargeMs / this.enemy.attackIntervalMs, 0, 1)
            : 0,
        stunMs: this.enemy.stunMs,
        statuses: this.enemy.statuses,
      },
      cards: this.cards,
      parry: this.parry,
      catchAvailable: this.isCatchAvailable(),
      catchTyped: this.catchTyped,
      capture: this.capture,
      cozyMode: this.save.settings.cozyMode,
      rollingWpm: this.save.stats.rollingWpm,
      cleanStreak: this.cleanWordStreak,
      anyTargetLocked: this.lockTarget !== null,
      bannerMessage: this.endBanner,
    };

    this.hud.render(state);
  }

  private buildSnapshotSlice() {
    const lead = this.getActivePartyMonster();
    return {
      screen: (this.phase === 'capture' ? 'capture' : 'battle') as 'battle' | 'capture',
      activeMonster: {
        id: lead.monsterId,
        name: lead.nickname ?? this.playerDef.name,
        level: lead.level,
        hp: lead.currentHp,
        maxHp: lead.maxHp,
        pristineBond: lead.pristineBond,
      },
      enemyMonster: {
        id: this.enemy.monsterId,
        name: this.enemy.name,
        level: this.enemy.level,
        hp: this.enemy.currentHp,
        maxHp: this.enemy.maxHp,
        isBoss: this.enemy.isBoss,
      },
      flow: Math.round(this.flow),
      visibleMoveWords: this.cards.map((c) => c.word),
      activeParryWord: this.parry?.active ? this.parry.word : null,
      captureWords: this.capture?.active ? [...this.capture.words] : null,
    };
  }

  private cleanup(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.unsubPacing) {
      this.unsubPacing();
      this.unsubPacing = null;
    }
    if (this.unsubContent) {
      this.unsubContent();
      this.unsubContent = null;
    }
    if (this.exitTimer) {
      this.exitTimer.remove(false);
      this.exitTimer = null;
    }
    if (this.playerIdleTween) {
      this.playerIdleTween.stop();
      this.playerIdleTween = null;
    }
    if (this.enemyIdleTween) {
      this.enemyIdleTween.stop();
      this.enemyIdleTween = null;
    }
    gameRuntime.setBattleSnapshotProvider(null);
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }
  }
}
