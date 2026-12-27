import Phaser from 'phaser';
import type {
  AetherElement,
  AetherPool,
  ActiveMoveCard,
  ActiveParryState,
  ActiveStatus,
  BattleEnemyState,
  BattleEvolutionRecord,
  BattleInitPayload,
  BattleMoveDamageEntry,
  BattlePhase,
  BattleResult,
  BattleSquadMemberState,
  BattleWordTimelinePoint,
  BiomeId,
  CaptureState,
  ElementType,
  MonsterDefinition,
  MoveDefinition,
  PartyMonster,
  PlayerSaveData,
  PlayerSettings,
  ScribeClassId,
  StatusEffect,
  TrainerPartySlotSpec,
  TrainerPersonaDef,
} from '../types';
import { createEmptyAetherPool } from '../types';
import { contentRegistry } from '../data/registry';
import { applyMonsterEvolution, resolveEvolutionTarget } from '../data/evolutionCatalog';
import { BIOME_METADATA, BIOME_WORD_PACK_MAP } from '../data/biomes';
import { createNewSave, createPartyMonster, normalizeCatchMode, saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { ensureMonsterTexture, getMonsterTextureKey } from '../art/fallbackGuard';
import { queueCharacterAtlas } from '../art/lpcCharacter';
import { emitMilestone } from '../api/hostBus';
import { mobileSupport } from '../platform/mobileSupport';
import { MobileKeyboardOverlay } from '../ui/MobileKeyboardOverlay';
import {
  computeBattleNibsPayout,
  consumeCaptureOrb,
  ensureSaveEconomy,
  getEquippedCharmModifiers,
  getOwnedBattleItems,
  getOwnedCaptureOrbs,
  getTotalBattleItems,
  getTotalCaptureOrbs,
  grantCopperNibs,
  resolveActiveCaptureOrb,
  useFieldItem,
} from '../economy/economyEngine';
import {
  MAX_LEVEL,
  awardBattleXp,
  calculateEnemyDamage,
  calculateTypingDamage,
  clamp,
  computeBattleGrade,
  computeBattleXpReward,
  computeCaptureChancePct,
  computeEnemyAttackIntervalSec,
  computeMonsterStats,
  computeParryWindowSec,
  computeWordWpm,
  getElementMultiplier,
  isEnemyCatchableInBattle,
  rollPerfectCatchShiny,
  smoothWordWpm,
  xpForNextLevel,
} from '../combat/formulas';
import {
  evaluateMonsterAbility,
  evaluateSignatureSkillBonus,
  type AbilityEvalInput,
} from '../combat/abilityEngine';
import { BattleVfxDirector } from '../combat/attackVfx';
import { BattleCinematicController } from './BattleCinematicController';
import {
  applyTieredCameraJuice,
  launchElementalProjectileTrail,
  launchParryDeflectProjectile,
} from '../fx/combatJuice';
import {
  DEFAULT_PARRY_CLEANSE_RATIO,
  DEFAULT_STAGGER_DURATION_SEC,
  addAether,
  applyInkBlot,
  applyPoiseDamage,
  canAffordAether,
  cleanseInkBlot,
  cloneAetherPool,
  computeSynergyMoveForSquad,
  createPoiseState,
  getEffectiveMaxHp,
  spendAether,
  tickStagger,
} from '../combat/aetherEngine';
import {
  collectRelics,
  collectSquadTraits,
  evaluateMoveSticker,
  evaluatePassiveModifiers,
  evaluateTrigger,
  type PassiveModifierSummary,
  type TraitEvalContext,
  type TriggerEffectAggregate,
} from '../combat/traitEngine';
import {
  WordPuller,
  getElementSkillBucket,
  type WordBucket,
} from '../combat/wordPuller';
import {
  BattleHud,
  type BattleHudBadgeIcon,
  type BattleHudEnemyState,
  type BattleHudRenderState,
  type BattleHudSquadMember,
  type ToastTone,
} from '../ui/BattleHud';
import { getFingerGuideForChar, normalizeKeyboardLayout } from '../combat/keyboardLayout';
import {
  createGrandVerseState,
  getGrandVerseProgress,
  matchesGrandVerseChar,
  type GrandVerseState,
} from '../combat/grandVerse';
import { resolveTrainerLpcPortrait } from '../ui/CinematicOverlays';
import { mountBattleActionPicker } from '../ui/BattleActionPickerModal';

const STATUS_TICK_MS = 3500;
const HIT_STOP_MS = 60;
const CATCH_WORD = 'catch';
const BASE_CATCH_HP_THRESHOLD = 0.3;
const STAGGER_CATCH_HP_THRESHOLD = 0.4;
const POST_WORD_GRACE_MS = 120;

const ELEMENT_PARTICLE_COLORS: Record<ElementType | 'Universal' | 'Neutral' | 'Wild', number[]> = {
  Ember: [0xff6b2b, 0xffc83d, 0xfff0a8],
  Tide: [0x38a3ff, 0x7be8ff, 0xe8fbff],
  Volt: [0xffe042, 0xfff7ad, 0x6ce5ff],
  Terra: [0x6cc950, 0xc7a063, 0xe3f29b],
  Gloom: [0x8b6bff, 0xc4adff, 0x452b80],
  Wild: [0x7ef7ff, 0xffe46b, 0xff9ef0],
  Universal: [0xf7e4b0, 0xffffff, 0x9ec5ff],
  Neutral: [0xf7e4b0, 0xffffff, 0xd4a657],
};

const AETHER_ORB_HEX: Record<AetherElement, number> = {
  Ember: 0xff8a3d,
  Tide: 0x4cc3ff,
  Volt: 0xffe04d,
  Terra: 0x73d65b,
  Gloom: 0xa78bfa,
  Wild: 0x7ef7ff,
};

type LockTarget =
  | { kind: 'card'; slotIndex: 0 | 1 | 2 | 3 }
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
  enemyDefMult: number;
  enemyAtkMult: number;
  enemySpdMult: number;
}

interface StagePos {
  x: number;
  y: number;
  scale: number;
  depth: number;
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
  private biomeId: BiomeId = 'HomeRowMeadows';
  private save!: PlayerSaveData;
  private hud: BattleHud | null = null;
  private mobileKeyboard: MobileKeyboardOverlay | null = null;
  private wordPuller = new WordPuller(12);

  private phase: BattlePhase = 'intro';
  private squad: BattleSquadMemberState[] = [];
  private activeSquadIndex = 0; // Index into `this.squad`
  private enemies: BattleEnemyState[] = [];
  private targetEnemyIndex = 0;

  private aetherPool: AetherPool = createEmptyAetherPool();
  private aetherGainTotals: Record<AetherElement, number> = createEmptyAetherPool();
  private synergyTitle: string | null = null;
  private synergyPartnerName: string | null = null;

  private buffs: BattleTempBuffs = createEmptyBuffs();
  private flow = 0; // 0..100
  private rebirthUsed = false;
  private typoForgivesUsed = 0;
  private wordsSinceLastSwap = 99;
  private cleanWordsInBattle = 0;
  private postWordGraceUntil = 0;

  private cards: ActiveMoveCard[] = [];
  private parry: ActiveParryState | null = null;
  private capture: CaptureState | null = null;
  private catchTyped = '';
  private catchStartedAt: number | null = null;
  private catchTypoChars: string[] = [];
  private selectedOrbId = 'item_glyph_orb';
  private battlePickerOverlay: HTMLElement | null = null;
  private battlePickerMode: 'swap' | 'item' | null = null;
  private battlePickerSelectedTargetIdx = 0;
  private moveInspectorOpen = false;
  private lastCaughtMonster: PartyMonster | undefined = undefined;
  private lastCaughtPristine = false;
  private lastCaughtAddedTo: 'party' | 'box' | undefined = undefined;
  private lastCaughtIsNewDiscovery = false;
  private incenseActiveThisBattle = false;
  private grandVerse: GrandVerseState | null = null;
  private grandVerseTriggered = false;
  private lastKeyProgressAtMs = 0;
  private consecutiveCharTypos = 0;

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
  private staggersTriggered = 0;
  private synergiesCast = 0;
  private battleStartedAtMs = 0;
  private totalDamageDealt = 0;
  private totalDamageTaken = 0;
  private maxCleanStreak = 0;
  private wordTimeline: BattleWordTimelinePoint[] = [];
  private damageByMoveMap = new Map<string, BattleMoveDamageEntry>();
  private battleTypoKeyCounts = new Map<string, number>();

  // Move-aware Attack VFX Director & Pokémon-style Trainer Cinematic Controller
  private vfx: BattleVfxDirector | null = null;
  private trainer: TrainerPersonaDef | null = null;
  private trainerQueue: TrainerPartySlotSpec[] = [];
  private trainerTotalParty = 0;
  private trainerDefeatedCount = 0;
  private cinematic: BattleCinematicController | null = null;
  private introRunning = false;
  private outroRunning = false;

  // Stage positions & sprites
  private backdropImg: Phaser.GameObjects.Image | null = null;
  private squadSlots: StagePos[] = [];
  private enemySlots: StagePos[] = [];
  private squadSprites: Array<Phaser.GameObjects.Sprite | null> = [];
  private squadIdleTweens: Array<Phaser.Tweens.Tween | null> = [];
  private enemySprites: Array<Phaser.GameObjects.Sprite | null> = [];
  private enemyIdleTweens: Array<Phaser.Tweens.Tween | null> = [];
  private terraArmorGraphics: Phaser.GameObjects.Graphics | null = null;
  private targetReticleGraphics: Phaser.GameObjects.Graphics | null = null;
  private grandVerseGraphics: Phaser.GameObjects.Graphics | null = null;
  private grandVersePulse = 0;
  private pristineSparkleTimer = 0;
  private armorOrbitAngle = 0;
  private reticlePulse = 0;

  // Zero-GC Pooled Phaser FX
  private particlePool: Phaser.GameObjects.Rectangle[] = [];
  private particleCursor = 0;
  private floatingTextPool: Phaser.GameObjects.Text[] = [];
  private floatingTextCursor = 0;
  private aetherOrbPool: Phaser.GameObjects.Arc[] = [];
  private aetherOrbCursor = 0;

  // Subscriptions & exit guard
  private unsubPacing: (() => void) | null = null;
  private unsubContent: (() => void) | null = null;
  private endBanner: BattleHudRenderState['bannerMessage'] = null;
  private finalResult: BattleResult | null = null;
  private endReadyAt = 0;
  private exitTimer: Phaser.Time.TimerEvent | null = null;
  private exited = false;
  private hudSyncAccumMs = 0;
  private flowShimmerOn = false;

  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data?: Partial<BattleInitPayload>): void {
    const enemyIds =
      Array.isArray(data?.enemyIds) && data.enemyIds.length > 0
        ? data.enemyIds.slice(0, 3)
        : [data?.enemyMonsterId ?? 'gk_010'];

    this.initPayload = {
      enemyMonsterId: data?.enemyMonsterId ?? enemyIds[0] ?? 'gk_010',
      enemyLevel: Math.max(1, Math.min(MAX_LEVEL, data?.enemyLevel ?? 4)),
      enemyIds,
      mode: data?.mode ?? 'wild',
      biomeId: data?.biomeId,
      wordPackId: data?.wordPackId,
      roamingUid: data?.roamingUid,
      nodeId: data?.nodeId,
      actIndex: data?.actIndex,
      returnScene: data?.returnScene ?? 'OverworldScene',
      initialAether: data?.initialAether,
      trainerId: data?.trainerId,
      trainerOverride: data?.trainerOverride,
      encounterRank: data?.encounterRank,
      skipPreBattleTaunt: data?.skipPreBattleTaunt,
      rematchTier: Math.max(0, Math.floor(data?.rematchTier ?? 0)),
    };

    let activeSave = gameRuntime.save ?? saveStore.getCachedSave();
    if (!activeSave || activeSave.party.length === 0) {
      const starter =
        contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
      activeSave = createNewSave(starter);
      gameRuntime.setSave(activeSave);
    }
    this.save = activeSave;

    const isRoguelite = this.isRogueliteBattle();
    this.biomeId =
      this.initPayload.biomeId ??
      (isRoguelite ? this.save.activeRunSnapshot?.actMap.biomeId : undefined) ??
      this.save.playerPosition.biome ??
      'HomeRowMeadows';

    // Keep Roguelite expedition squad 100% separated from Overworld Adventure party
    const sourceSquad = isRoguelite
      ? this.save.activeRunSnapshot!.squad
      : this.save.party;
    const partySlice = sourceSquad.slice(0, 3);
    let livingIdx = partySlice.findIndex((m) => m.currentHp > 0);
    if (livingIdx < 0 && partySlice[0]) {
      // Emergency anti-softlock: if every party member entered at 0 HP, stabilize lead at 25% HP
      // (or 100% only when autoHealAfterBattle / cozyMode is enabled)
      const emergencyRatio =
        this.save.settings.autoHealAfterBattle || this.save.settings.cozyMode ? 1.0 : 0.25;
      partySlice[0].currentHp = Math.max(
        1,
        Math.ceil(getEffectiveMaxHp(partySlice[0]) * emergencyRatio)
      );
      livingIdx = 0;
    }
    this.activeSquadIndex = Math.max(0, livingIdx);

    // Build 3-member squad runtime states
    this.squad = partySlice.map((mon, idx) => {
      const def =
        contentRegistry.getMonster(mon.monsterId) ??
        contentRegistry.getMonster('gk_001') ??
        contentRegistry.listMonsters()[0];
      const stats = computeMonsterStats(def.baseStats, mon.level, mon.pristineBond);
      const maxHp = Math.max(1, mon.maxHp || stats.maxHp);
      mon.maxHp = maxHp;
      mon.inkBlotHp = Math.max(0, Math.min(Math.floor(maxHp * 0.5), Math.floor(mon.inkBlotHp ?? 0)));
      mon.currentHp = Math.min(mon.currentHp, getEffectiveMaxHp(mon));
      return {
        partyIndex: idx,
        monster: mon,
        name: mon.nickname ?? def.name,
        element: def.element,
        atk: stats.atk,
        def: stats.def,
        spd: stats.spd,
        inkBlot: {
          corruptedHp: mon.inkBlotHp,
          maxCorruptibleRatio: 0.5,
        },
        statuses: [],
        shieldHp: 0,
      };
    });

    // Resolve canonical Trainer/Scribe Master OR bespoke Overworld Trainer override so
    // every Overworld NPC keeps their true name, title, dialogue & matching LPC portrait!
    const biomeBossPersona = contentRegistry.getScribeMasterForBiome(this.biomeId) ?? null;
    const bossAceId = biomeBossPersona?.partySpec[biomeBossPersona.partySpec.length - 1]?.monsterId;
    const basePersona = this.initPayload.trainerId
      ? contentRegistry.getTrainer(this.initPayload.trainerId) ?? null
      : this.initPayload.encounterRank === 'scribe_boss' ||
          (this.initPayload.mode === 'boss' && bossAceId && enemyIds.includes(bossAceId))
        ? biomeBossPersona
        : null;
    if (this.initPayload.trainerOverride) {
      const ov = this.initPayload.trainerOverride;
      const fallbackParty: TrainerPartySlotSpec[] = enemyIds.map((id, idx) => ({
        monsterId: id,
        level:
          idx === enemyIds.length - 1
            ? this.initPayload.enemyLevel
            : Math.max(1, this.initPayload.enemyLevel - 1),
        isAce: idx === enemyIds.length - 1,
      }));
      this.trainer = {
        id: ov.id ?? basePersona?.id ?? `trainer_${this.biomeId}`,
        name: ov.name ?? basePersona?.name ?? 'Scribe Trainer',
        title: ov.title ?? basePersona?.title ?? 'Route Trainer',
        rank: ov.rank ?? basePersona?.rank ?? 'trainer',
        biome: ov.biome ?? basePersona?.biome ?? this.biomeId,
        actIndex: ov.actIndex ?? basePersona?.actIndex ?? (this.initPayload.actIndex ?? 1),
        portraitAsset: ov.portraitAsset ?? basePersona?.portraitAsset ?? './assets/trainers/apprentice_scout.webp',
        accentColor: ov.accentColor ?? basePersona?.accentColor ?? '#ff9b73',
        introTaunt: ov.introTaunt ?? basePersona?.introTaunt ?? 'Let us test our rhythm!',
        acePhaseQuote: ov.acePhaseQuote ?? basePersona?.acePhaseQuote ?? 'Here comes my strongest partner!',
        defeatQuote: ov.defeatQuote ?? basePersona?.defeatQuote ?? 'Great typing rhythm!',
        sealName: ov.sealName ?? basePersona?.sealName,
        sealGlyph: ov.sealGlyph ?? basePersona?.sealGlyph,
        sealAsset: ov.sealAsset ?? basePersona?.sealAsset,
        partySpec: ov.partySpec?.length ? ov.partySpec : basePersona?.partySpec ?? fallbackParty,
      };
    } else {
      this.trainer = basePersona;
    }
    this.trainerQueue = [];
    this.trainerTotalParty = 0;
    this.trainerDefeatedCount = 0;
    this.introRunning = false;
    this.outroRunning = false;

    // Build 1-3 enemies (or sequential Pokémon-style Trainer party starting with lead!)
    // Always honor scaled rematch level & party roster when initPayload provides them!
    if (this.trainer && this.trainer.partySpec.length > 0) {
      const rematchTier = this.initPayload.rematchTier ?? 0;
      const usePayloadRoster =
        this.trainer.rank !== 'scribe_boss' && enemyIds.length > 0;
      const specs: TrainerPartySlotSpec[] = usePayloadRoster
        ? enemyIds.map((id, idx) => ({
            monsterId: id,
            level: Math.max(
              1,
              Math.min(MAX_LEVEL, idx === enemyIds.length - 1 ? this.initPayload.enemyLevel : Math.max(1, this.initPayload.enemyLevel - 1))
            ),
            isAce: idx === enemyIds.length - 1,
          }))
        : this.trainer.partySpec.map((s) => {
            const baseAceLv = this.trainer!.partySpec[this.trainer!.partySpec.length - 1]?.level || s.level;
            const boost = Math.max(0, this.initPayload.enemyLevel - baseAceLv);
            return {
              ...s,
              level: Math.max(1, Math.min(MAX_LEVEL, (s.level || this.initPayload.enemyLevel) + boost)),
            };
          });

      this.trainerTotalParty = specs.length;
      const leadSpec = specs[0];
      this.trainerQueue = specs.slice(1).map((s) => ({ ...s }));
      const leadEnemyDef =
        contentRegistry.getMonster(leadSpec.monsterId) ??
        contentRegistry.getMonster(enemyIds[0] ?? 'gk_010') ??
        contentRegistry.listMonsters()[0];
      saveStore.registerLexidexSeen(this.save, leadEnemyDef.id);
      const isBossAce =
        this.trainer.rank === 'scribe_boss' && Boolean(leadSpec.isAce);
      const baseLvl = Math.max(1, Math.min(MAX_LEVEL, leadSpec.level || this.initPayload.enemyLevel));
      this.enemies = [this.buildEnemyState(leadEnemyDef, baseLvl, 0, isBossAce, rematchTier >= 2 && Boolean(leadSpec.isAce))];
    } else {
      this.enemies = enemyIds.map((eId, slotIdx) => {
        const def =
          contentRegistry.getMonster(eId) ??
          contentRegistry.getMonster('gk_010') ??
          contentRegistry.listMonsters()[0];
        saveStore.registerLexidexSeen(this.save, def.id);
        const isBoss =
          (this.initPayload.mode === 'boss' && slotIdx === 0) || Boolean(def.isBoss);
        const isAlpha = this.initPayload.mode === 'alpha' && slotIdx === 0;
        const lvl =
          slotIdx === 0
            ? this.initPayload.enemyLevel
            : Math.max(1, this.initPayload.enemyLevel - 1);
        return this.buildEnemyState(def, lvl, slotIdx, isBoss, isAlpha);
      });
    }
    this.targetEnemyIndex = 0;

    // Reset transient combat state
    this.phase = 'intro';
    this.aetherPool = createEmptyAetherPool();
    this.aetherGainTotals = createEmptyAetherPool();
    this.synergyTitle = null;
    this.synergyPartnerName = null;
    this.buffs = createEmptyBuffs();
    this.flow = 0;
    this.rebirthUsed = false;
    this.typoForgivesUsed = 0;
    this.wordsSinceLastSwap = 99;
    this.cleanWordsInBattle = 0;
    this.postWordGraceUntil = 0;
    this.cards = [];
    this.parry = null;
    this.capture = null;
    this.catchTyped = '';
    this.catchStartedAt = null;
    this.catchTypoChars = [];
    this.closeBattleActionPicker();
    this.lastCaughtMonster = undefined;
    this.lastCaughtPristine = false;
    this.lastCaughtAddedTo = undefined;
    this.lastCaughtIsNewDiscovery = false;
    this.incenseActiveThisBattle = false;
    this.grandVerse = null;
    this.grandVerseTriggered = false;
    this.lastKeyProgressAtMs = performance.now();
    this.consecutiveCharTypos = 0;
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
    this.staggersTriggered = 0;
    this.synergiesCast = 0;
    this.battleStartedAtMs = performance.now();
    this.totalDamageDealt = 0;
    this.totalDamageTaken = 0;
    this.maxCleanStreak = 0;
    this.wordTimeline = [];
    this.damageByMoveMap.clear();
    this.battleTypoKeyCounts.clear();
    this.endBanner = null;
    this.finalResult = null;
    this.endReadyAt = 0;
    this.exitTimer = null;
    this.exited = false;
    this.hudSyncAccumMs = 0;
    this.flowShimmerOn = false;
    this.wordPuller.clearRecent();
  }

  preload(): void {
    const biomeMeta = BIOME_METADATA[this.biomeId] ?? BIOME_METADATA.HomeRowMeadows;
    if (!this.textures.exists(biomeMeta.battleBackdropKey)) {
      this.load.image(biomeMeta.battleBackdropKey, biomeMeta.battleBackdropPath);
    }
    if (!this.textures.exists('bg_home_row_battle')) {
      this.load.image('bg_home_row_battle', './assets/backgrounds/home_row_meadows_battle.webp');
    }

    // Queue player's chosen Boy/Girl LPC Trainer atlas for prism_throw & victory_emote!
    const playerPresetId = this.save?.playerAppearance?.presetId || 'boy_cobalt';
    queueCharacterAtlas(this, playerPresetId);

    const toEnsure: Array<{ def: MonsterDefinition; pristine: boolean }> = [];
    for (const enemy of this.enemies) {
      const def = contentRegistry.getMonster(enemy.monsterId);
      if (def) toEnsure.push({ def, pristine: false });
    }
    for (const queuedSpec of this.trainerQueue) {
      const def = contentRegistry.getMonster(queuedSpec.monsterId);
      if (def) toEnsure.push({ def, pristine: false });
    }
    for (const member of this.squad) {
      const def = contentRegistry.getMonster(member.monster.monsterId);
      if (def) toEnsure.push({ def, pristine: member.monster.pristineBond });
    }

    const queued = new Set<string>();
    for (const item of toEnsure) {
      if (item.def.spriteUrl) continue;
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

    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      // Handled gracefully by ensureMonsterTexture & fallback backdrop
    });
  }

  create(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 800;

    this.computeStageSlots(w, h);

    this.renderBackdrop(w, h);
    this.scale.on('resize', this.handleScaleResize, this);
    this.vfx = new BattleVfxDirector(this, this.save.settings.screenShake ?? 'subtle');
    this.cinematic = new BattleCinematicController(this, this.trainer);
    this.initFxPools();
    this.renderGroundShadows();
    this.spawnBattleSprites(Boolean(this.trainer));
    this.terraArmorGraphics = this.add.graphics().setDepth(13);
    this.targetReticleGraphics = this.add.graphics().setDepth(6);
    this.grandVerseGraphics = this.add.graphics().setDepth(318);
    this.redrawTerraArmor();
    this.redrawTargetReticle();

    // Mount BattleHud v2
    this.hud = new BattleHud({
      onSwapClick: () => {
        if (this.phase === 'active') this.triggerSwapCommand();
      },
      onSwapToIndex: (partyIdx) => {
        if (this.phase === 'active') this.trySwapToPartyIndex(partyIdx);
      },
      onTargetEnemyClick: (slotIdx) => {
        if (this.phase === 'active') this.selectTargetEnemy(slotIdx);
      },
      onCycleOrbClick: () => {
        if (this.phase === 'active') this.cycleSelectedOrb();
      },
      onItemWordClick: () => {
        if (this.phase === 'active') this.openBattleActionPicker('item');
      },
      onInspectStateChange: (isOpen) => {
        this.moveInspectorOpen = isOpen;
      },
      onEndBannerClick: () => {
        if (
          (this.phase === 'victory' || this.phase === 'defeat') &&
          performance.now() >= this.endReadyAt
        ) {
          this.finishExitBattle();
        }
      },
    });
    this.hud.mount();

    const overlayRoot = document.getElementById('hud-overlay-root');
    if (overlayRoot) {
      this.mobileKeyboard = new MobileKeyboardOverlay(
        overlayRoot,
        this.save.settings.keyboardLayout,
        {
          onKey: (ch) => this.handleVirtualKeyInput(ch),
          onSwap: () => {
            if (this.phase === 'active' && !this.grandVerse?.active) {
              this.swapToNextPartyMonster();
            }
          },
          onSatchel: () => {
            if (this.phase === 'active' && !this.grandVerse?.active) {
              this.openBattleActionPicker('item');
            }
          },
          onCatch: () => {
            if (this.phase === 'active' && !this.grandVerse?.active && this.isCatchAvailable()) {
              this.unlockCurrentTarget();
              for (const ch of CATCH_WORD) {
                if (this.phase !== 'active') break;
                this.handleActiveCombatKey(ch);
              }
            }
          },
          onUnlock: () => {
            if (this.phase === 'active' && !this.grandVerse?.active) {
              this.unlockCurrentTarget();
            }
          },
        }
      );
    }

    // Seed starting Aether + fire on_battle_start traits/relics/class
    this.applyBattleStartEffects();

    // Deal opening non-colliding cards + check Synergy
    this.dealAllCards();
    this.syncSynergyCard();

    // Runtime hooks
    gameRuntime.setScreen('battle');
    gameRuntime.setBattleSnapshotProvider(() => this.buildSnapshotSlice());

    this.unsubPacing = gameRuntime.onPacingChanged((settings) => this.applyLivePacing(settings));
    this.unsubContent = gameRuntime.onContentUpdated(() => this.syncHud());

    window.addEventListener('keydown', this.handleKeyDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);

    // Audio & Pokémon-Style Trainer / Scribe Master Intro Choreography
    this.safeAudioHook('setBattleDucking', false);
    this.safeAudioHook('setCaptureFilter', false);
    this.safeAudioHook('setFlowShimmer', false);

    const startCombatNow = () => {
      if (this.exited) return;
      this.introRunning = false;
      const biomeActMap: Record<BiomeId, number> = {
        HomeRowMeadows: 1,
        CanopyReach: 2,
        SunkenCaverns: 3,
        TwinPeakCitadel: 4,
        ClockworkFoundry: 5,
        InkwellAbyss: 6,
        CoralScriptReef: 7,
        AmberglassDunes: 8,
        VerdantScriptorium: 9,
        PrismaticSpire: 10,
      };
      const actNum = this.initPayload.actIndex ?? biomeActMap[this.biomeId] ?? 1;
      const musicMode: 'wild' | 'alpha' | 'boss' | 'trial' =
        this.trainer?.rank === 'scribe_boss' || this.initPayload.mode === 'boss'
          ? 'boss'
          : this.initPayload.mode === 'alpha'
            ? 'alpha'
            : this.trainer
              ? 'trial'
              : 'wild';
      soundManager.playBattleMusicForAct(actNum, musicMode);

      const leadDef = this.getLeadMonsterDef();
      soundManager.playCry(leadDef.id, leadDef.cryUrl);
      const primaryEnemyDef = contentRegistry.getMonster(this.enemies[0]?.monsterId ?? '');
      if (primaryEnemyDef) {
        this.time.delayedCall(340, () => {
          if (!this.exited) soundManager.playCry(primaryEnemyDef.id, primaryEnemyDef.cryUrl);
        });
      }

      this.phase = 'active';
      this.lastKeyProgressAtMs = performance.now();
      this.consecutiveCharTypos = 0;
      const leadEnemy = this.enemies[0];
      const introLabel = this.trainer
        ? `${this.trainer.title.toUpperCase()} ${this.trainer.name.toUpperCase()} SENT OUT ${leadEnemy.name.toUpperCase()}!`
        : leadEnemy.isBoss
          ? `SCRIBE MASTER ${leadEnemy.name.toUpperCase()} CHALLENGES YOUR SQUAD!`
          : leadEnemy.isAlpha
            ? `ALPHA CHAMPION ${leadEnemy.name.toUpperCase()} APPEARED!`
            : this.enemies.length > 1
              ? `WILD PACK (${this.enemies.length} GLYPHKIN) APPEARED!`
              : `WILD ${leadEnemy.name.toUpperCase()} APPEARED!`;
      this.hud?.showToast(
        introLabel,
        this.trainer || leadEnemy.isBoss || leadEnemy.isAlpha ? 'gold' : 'emerald',
        1750
      );
      // Fire lead monster's unique Innate Ability if it activates on Battle Entry!
      this.triggerLeadAbility('on_entry', {});
      this.syncHud();
    };

    if (this.trainer && this.cinematic) {
      this.phase = 'intro';
      this.introRunning = true;
      this.syncHud();
      const playerSlot = this.squadSlots[0] ?? { x: 390, y: 515 };
      const enemySlot = this.enemySlots[0] ?? { x: 915, y: 520 };
      const playerPresetId = this.save.playerAppearance?.presetId || 'boy_cobalt';
      const playerChar = contentRegistry.getCharacter(playerPresetId);
      const playerDisplayName =
        this.save.playerAppearance?.playerName || this.save.playerName || 'EXPLORER';
      void this.cinematic
        .runBattleIntro({
          playerName: playerDisplayName.toUpperCase(),
          playerPresetId,
          playerPortraitPath: playerChar?.portraitPath,
          playerSquadCount: this.squad.length,
          skipPreBattleTaunt: Boolean(this.initPayload.skipPreBattleTaunt),
          playerLeadPos: { x: playerSlot.x, y: playerSlot.y },
          enemyLeadPos: { x: enemySlot.x, y: enemySlot.y },
          onPrismBurst: () => {
            if (!this.exited) this.revealSpritesFromPrism();
          },
        })
        .then(() => {
          startCombatNow();
        });
    } else {
      startCombatNow();
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 100);
    this.updateAmbientVfx(dt);

    if (this.hitStopMs > 0) {
      this.hitStopMs = Math.max(0, this.hitStopMs - dt);
      return;
    }

    if (this.phase === 'active') {
      if (!this.battlePickerOverlay) {
        this.updateActiveCombat(dt);
      }
    } else if (this.phase === 'capture') {
      this.updateCapturePhase(dt);
    }

    this.hudSyncAccumMs += dt;
    if (this.hudSyncAccumMs >= 33) {
      this.hudSyncAccumMs = 0;
      this.syncHud();
    }
  }

  // ==================== SAFE AUDIO HELPERS ====================

  private safeAudioHook(
    method: 'setBattleDucking' | 'setFlowShimmer' | 'setCaptureFilter',
    value: boolean
  ): void {
    const sm = soundManager as unknown as Record<string, ((v: boolean) => void) | undefined>;
    if (typeof sm[method] === 'function') {
      try {
        sm[method]!(value);
      } catch {
        // Ignore optional audio hook failures
      }
    }
  }

  private playStaggerBreakSfx(): void {
    const sm = soundManager as unknown as {
      playStaggerBreak?: () => void;
      playSfx: (id: string, opts?: { rate?: number; gain?: number }) => Promise<void>;
    };
    if (typeof sm.playStaggerBreak === 'function') {
      sm.playStaggerBreak();
      return;
    }
    // Try stagger_break if Track 4 registered it, plus crisp fallback chime
    void sm.playSfx('stagger_break', { gain: 0.95 });
    void soundManager.playSfx('flow_crit', { rate: 1.18, gain: 0.85 });
  }

  private updateFlowShimmer(): void {
    const nextShimmer = this.flow >= 80 && this.phase === 'active';
    if (nextShimmer !== this.flowShimmerOn) {
      this.flowShimmerOn = nextShimmer;
      this.safeAudioHook('setFlowShimmer', nextShimmer);
    }
  }

  // ==================== SQUAD & TRAIT CONTEXT HELPERS ====================

  private getLeadMember(): BattleSquadMemberState {
    return this.squad[this.activeSquadIndex] ?? this.squad[0];
  }

  private getLeadMonsterDef(): MonsterDefinition {
    const lead = this.getLeadMember();
    return (
      contentRegistry.getMonster(lead.monster.monsterId) ??
      contentRegistry.getMonster('gk_001') ??
      contentRegistry.listMonsters()[0]
    );
  }

  private getLivingSupportPartner(): {
    squadIndex: number;
    member: BattleSquadMemberState;
    def: MonsterDefinition;
  } | null {
    for (let offset = 1; offset < this.squad.length; offset++) {
      const idx = (this.activeSquadIndex + offset) % this.squad.length;
      const member = this.squad[idx];
      if (member && member.monster.currentHp > 0) {
        const def = contentRegistry.getMonster(member.monster.monsterId);
        if (def) {
          return { squadIndex: idx, member, def };
        }
      }
    }
    return null;
  }

  private getTargetEnemy(): BattleEnemyState {
    const current = this.enemies[this.targetEnemyIndex];
    if (current && current.currentHp > 0) return current;
    const livingIdx = this.enemies.findIndex((e) => e.currentHp > 0);
    if (livingIdx >= 0) {
      this.targetEnemyIndex = livingIdx;
      return this.enemies[livingIdx];
    }
    return this.enemies[0];
  }

  private isRogueliteBattle(): boolean {
    return (
      this.initPayload.returnScene === 'TrailMapScene' &&
      Boolean(this.save?.activeRunSnapshot && this.save.activeRunSnapshot.squad.length > 0)
    );
  }

  /**
   * Option B Mode-Split Combat:
   * - Roguelite Expeditions enable Aether Pool, Poise Shields / Stagger Break, and 4th Dual-Synergy Card.
   * - Story Campaign keeps streamlined 3-card + Flow Gauge combat.
   */
  private isAetherModeEnabled(): boolean {
    return this.isRogueliteBattle();
  }

  private getCharmMods() {
    return this.isRogueliteBattle()
      ? getEquippedCharmModifiers(undefined)
      : getEquippedCharmModifiers(this.save?.economy?.equippedCharmId);
  }

  private getActiveRelicIds(): string[] {
    return this.isRogueliteBattle() ? (this.save.activeRunSnapshot?.relicIds ?? []) : [];
  }

  private getActiveScribeClassId(): ScribeClassId | null {
    return this.isRogueliteBattle()
      ? (this.save.activeRunSnapshot?.scribeClass ?? this.save.activeScribeClass ?? null)
      : (this.save.activeScribeClass ?? null);
  }

  private getTraitContext(): TraitEvalContext {
    const lead = this.getLeadMember();
    return {
      squad: this.squad.map((s) => s.monster),
      leadIndex: this.activeSquadIndex,
      relicIds: this.getActiveRelicIds(),
      scribeClassId: this.getActiveScribeClassId(),
      leadHasShield: (lead?.shieldHp ?? 0) > 0,
    };
  }

  private getPassiveMods(): PassiveModifierSummary {
    return evaluatePassiveModifiers(this.getTraitContext());
  }

  private getEffectiveWpm(): number {
    return this.save.settings.adaptiveTempo ? this.save.stats.rollingWpm : 25;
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
        'inkwell_lexicon',
      ];
    }
    const primary =
      this.initPayload.wordPackId ??
      this.save.activeRunSnapshot?.customWordPackId ??
      BIOME_WORD_PACK_MAP[this.biomeId] ??
      'home_row';
    return [primary];
  }

  private getCatchThresholdFor(enemy: BattleEnemyState): number {
    const mods = this.getPassiveMods();
    const sanctuaryBonus = (this.save.sanctuaryUpgrades?.upg_prism_pouch ?? 0) * 0.05;
    const baseThreshold =
      this.isAetherModeEnabled() && enemy.poise.isStaggered
        ? STAGGER_CATCH_HP_THRESHOLD
        : BASE_CATCH_HP_THRESHOLD;
    return clamp(baseThreshold + mods.catchThresholdBonus + sanctuaryBonus, 0.25, 0.75);
  }

  private canEnemyBeCaught(enemy: BattleEnemyState | undefined): boolean {
    if (!enemy) return false;
    return isEnemyCatchableInBattle({
      enemyCurrentHp: enemy.currentHp,
      enemyIsBoss: enemy.isBoss,
      hasTrainer: Boolean(
        this.trainer || this.initPayload.trainerId || this.initPayload.trainerOverride
      ),
      mode: this.initPayload.mode,
      encounterRank: this.initPayload.encounterRank,
    });
  }

  private isEnemyInCatchRange(): boolean {
    const target = this.getTargetEnemy();
    if (!this.canEnemyBeCaught(target)) return false;
    const threshold = this.getCatchThresholdFor(target);
    return target.currentHp <= Math.ceil(target.maxHp * threshold);
  }

  private isCatchOutOfOrbs(): boolean {
    if (this.isRogueliteBattle()) return false;
    return this.isEnemyInCatchRange() && getTotalCaptureOrbs(this.save) <= 0;
  }

  private isCatchAvailable(): boolean {
    if (!this.isEnemyInCatchRange()) return false;
    if (this.isRogueliteBattle()) return true;
    return getTotalCaptureOrbs(this.save) > 0;
  }

  private cycleSelectedOrb(): void {
    if (this.isRogueliteBattle()) return;
    const owned = getOwnedCaptureOrbs(this.save);
    if (owned.length <= 1) return;
    const curIdx = owned.findIndex((o) => o.def.id === this.selectedOrbId);
    const next = owned[(curIdx + 1) % owned.length];
    if (next) {
      this.selectedOrbId = next.def.id;
      soundManager.playSfx('ui_click', { gain: 0.75 });
      this.hud?.showToast(
        `ACTIVE ORB: ${next.def.icon} ${next.def.name.toUpperCase()} (×${next.qty})`,
        'gold',
        1200
      );
      this.syncHud();
    }
  }

  private buildCatchOrbHudInfo(): BattleHudRenderState['catchOrb'] {
    if (this.isRogueliteBattle()) {
      return {
        icon: '💠',
        shortName: 'EXPEDITION PRISM',
        qty: 1,
        totalOrbs: 1,
        canCycle: false,
        isExpeditionFree: true,
      };
    }
    const owned = getOwnedCaptureOrbs(this.save);
    const active = resolveActiveCaptureOrb(this.save, this.selectedOrbId);
    if (!active) return null;
    this.selectedOrbId = active.def.id;
    const bonuses: string[] = [];
    if (active.def.catchBonusPct > 0) bonuses.push(`+${active.def.catchBonusPct}% CATCH`);
    if (active.def.timerBonusMs > 0) bonuses.push(`+${(active.def.timerBonusMs / 1000).toFixed(1)}s`);
    if (active.def.shinyBonusPct > 0) bonuses.push(`+${Math.round(active.def.shinyBonusPct * 100)}% ★`);
    return {
      icon: active.def.icon,
      shortName: active.def.shortName,
      qty: active.qty,
      totalOrbs: getTotalCaptureOrbs(this.save),
      canCycle: owned.length > 1,
      bonusLabel: bonuses.length > 0 ? bonuses.join(' · ') : undefined,
    };
  }

  private launchCaptureOrbThrow(colorHex: number, targetSlot: StagePos): void {
    const startSlot = this.squadSlots[0] ?? { x: 340, y: 520 };
    const startX = startSlot.x - 40;
    const startY = startSlot.y - 75;
    const endX = targetSlot.x;
    const endY = targetSlot.y - 54;

    const orb = this.add.container(startX, startY).setDepth(320);
    const outer = this.add.circle(0, 0, 14, colorHex, 1).setStrokeStyle(3, 0x101720, 1);
    const bottomHalf = this.add.arc(0, 0, 12, 0, 180, false, 0xf5efe0, 1);
    const band = this.add.rectangle(0, 0, 26, 4, 0x101720, 1);
    const core = this.add.circle(0, 0, 4.5, 0xffffff, 1).setStrokeStyle(2, 0x101720, 1);
    orb.add([outer, bottomHalf, band, core]);

    soundManager.playSfx('prism_throw_pop', { gain: 0.85 });

    this.tweens.add({
      targets: orb,
      x: endX,
      duration: 380,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => {
        const p = tween.progress;
        const arcY = Phaser.Math.Linear(startY, endY, p) - Math.sin(p * Math.PI) * 145;
        orb.y = arcY;
        orb.angle += 16;
      },
      onComplete: () => {
        const burst = this.add
          .circle(endX, endY, 16, colorHex, 0.55)
          .setStrokeStyle(4, 0xffffff, 0.95)
          .setDepth(325);
        this.tweens.add({
          targets: burst,
          scaleX: 3.4,
          scaleY: 3.4,
          alpha: 0,
          duration: 320,
          ease: 'Cubic.easeOut',
          onComplete: () => burst.destroy(),
        });
        orb.destroy();
      },
    });
  }

  // ==================== BUILD ENEMIES & BATTLE START ====================

  private buildEnemyState(
    def: MonsterDefinition,
    level: number,
    slotIndex: number,
    isBoss: boolean,
    isAlpha: boolean
  ): BattleEnemyState {
    const stats = computeMonsterStats(def.baseStats, level, false);
    const rematchTier = Math.max(0, this.initPayload.rematchTier ?? 0);
    const rematchScale = 1 + Math.min(0.45, rematchTier * 0.08);
    const hpMult = (isBoss ? 1.35 : isAlpha ? 1.25 : 1.0) * rematchScale;
    const maxHp = Math.round(stats.maxHp * hpMult);
    const moves = contentRegistry.getMovesForMonster(def.id);
    const scaledSpd = Math.round(stats.spd * (1 + Math.min(0.25, rematchTier * 0.05)));
    const intervalSec = computeEnemyAttackIntervalSec(
      scaledSpd,
      this.getEffectiveWpm(),
      this.save.settings.tempoScale
    );
    // Stagger multi-enemy opening timers so 3 foes never strike on the exact same frame
    const staggerOffset = Math.max(0.12, 0.52 - slotIndex * 0.18);
    const intervalMs = Math.round(intervalSec * 1000 * (this.enemies.length > 1 ? 1.15 : 1.0));
    return {
      slotIndex,
      monsterId: def.id,
      name: def.name,
      element: def.element,
      level,
      currentHp: maxHp,
      maxHp,
      atk: Math.round((isAlpha ? stats.atk * 1.12 : stats.atk) * rematchScale),
      def: Math.round(stats.def * (1 + Math.min(0.25, rematchTier * 0.04))),
      spd: scaledSpd,
      moves,
      attackIntervalMs: intervalMs,
      attackChargeMs: Math.round(intervalMs * staggerOffset),
      statuses: [],
      isBoss,
      isAlpha,
      terraShielded: def.element === 'Terra',
      stunMs: 0,
      poise: createPoiseState(def, isAlpha, isBoss),
      intentMoveIndex: 0,
      intentTargetIndex: this.activeSquadIndex,
    };
  }

  private applyBattleStartEffects(): void {
    const aetherOn = this.isAetherModeEnabled();
    let bonusFlow = 0;

    if (aetherOn) {
      // Roguelite Expedition: seed starting Aether from initialAether, Aether Spring bonus, Scribe Class, and Sanctuary Well!
      this.aetherPool = cloneAetherPool(this.initPayload.initialAether ?? {});
      const runBonus = this.save.activeRunSnapshot?.activeAetherBonus ?? {};
      for (const [el, amt] of Object.entries(runBonus)) {
        if (typeof amt === 'number' && amt > 0) {
          this.aetherPool = addAether(this.aetherPool, el as AetherElement, amt);
        }
      }
      const clsId = this.getActiveScribeClassId();
      const cls = clsId ? contentRegistry.getScribeClass(clsId) : undefined;
      if (cls?.startingAether) {
        for (const [el, amt] of Object.entries(cls.startingAether)) {
          if (typeof amt === 'number' && amt > 0) {
            this.aetherPool = addAether(this.aetherPool, el as AetherElement, amt);
          }
        }
      }
      const upgWild = this.save.sanctuaryUpgrades?.upg_start_aether ?? 0;
      if (upgWild > 0) {
        this.aetherPool = addAether(this.aetherPool, 'Wild', upgWild);
      }
    } else {
      // Story Campaign: convert Sanctuary Resonance Well + primed Flow Tonic into starting Flow, and track Glyph Incense!
      const upgFlow = this.save.sanctuaryUpgrades?.upg_start_aether ?? 0;
      if (upgFlow > 0) bonusFlow += upgFlow * 15;

      const eco = ensureSaveEconomy(this.save);
      if (eco.activeBuffs.aetherDraughtCharges > 0) {
        bonusFlow += 40;
        eco.activeBuffs.aetherDraughtCharges = Math.max(0, eco.activeBuffs.aetherDraughtCharges - 1);
      }
      if (eco.activeBuffs.glyphIncenseEncounters > 0) {
        this.incenseActiveThisBattle = true;
        eco.activeBuffs.glyphIncenseEncounters = Math.max(
          0,
          eco.activeBuffs.glyphIncenseEncounters - 1
        );
      }
    }

    if (bonusFlow > 0) {
      this.flow = clamp(this.flow + bonusFlow, 0, 100);
      this.updateFlowShimmer();
    }

    // Evaluate on_battle_start traits, relics, and active Scribe Class
    const agg = evaluateTrigger('on_battle_start', this.getTraitContext(), {});
    if (agg.startPoiseCrack > 0) {
      for (const e of this.enemies) {
        if (e.currentHp > 0) this.applyPoiseToEnemy(e, agg.startPoiseCrack, false, false);
      }
    }
    this.applyAggregateToBattle(agg, false);
  }

  // ==================== BACKDROP, SPRITES & POOLED FX ====================

  private computeStageSlots(w: number, h: number): void {
    const isPortraitPhone = w < 760 && h > w;
    const isLandscapePhone = h <= 520 && w > h;

    if (isPortraitPhone) {
      // Frame combatants cleanly in the open arena strip (between top HUD and bottom cards + keyboard)
      const leadScale = Math.max(1.9, Math.min(2.6, w / 162));
      const supScale = leadScale * 0.76;
      const baseY = Math.round(h * 0.435);
      this.squadSlots = [
        { x: Math.round(w * 0.27), y: baseY, scale: leadScale, depth: 12 },
        { x: Math.round(w * 0.14), y: Math.round(h * 0.375), scale: supScale, depth: 9 },
        { x: Math.round(w * 0.16), y: Math.round(h * 0.485), scale: supScale, depth: 11 },
      ];

      if (this.enemies.length === 1) {
        this.enemySlots = [
          { x: Math.round(w * 0.74), y: baseY, scale: leadScale, depth: 11 },
        ];
      } else if (this.enemies.length === 2) {
        this.enemySlots = [
          { x: Math.round(w * 0.69), y: Math.round(h * 0.455), scale: leadScale, depth: 12 },
          { x: Math.round(w * 0.84), y: Math.round(h * 0.385), scale: leadScale * 0.86, depth: 9 },
        ];
      } else {
        this.enemySlots = [
          { x: Math.round(w * 0.68), y: baseY, scale: leadScale * 0.96, depth: 12 },
          { x: Math.round(w * 0.84), y: Math.round(h * 0.375), scale: leadScale * 0.82, depth: 9 },
          { x: Math.round(w * 0.83), y: Math.round(h * 0.49), scale: leadScale * 0.84, depth: 11 },
        ];
      }
      return;
    }

    if (isLandscapePhone) {
      const leadScale = Math.max(1.85, Math.min(2.45, h / 182));
      const supScale = leadScale * 0.78;
      this.squadSlots = [
        { x: Math.round(w * 0.27), y: Math.round(h * 0.56), scale: leadScale, depth: 12 },
        { x: Math.round(w * 0.15), y: Math.round(h * 0.49), scale: supScale, depth: 9 },
        { x: Math.round(w * 0.17), y: Math.round(h * 0.62), scale: supScale, depth: 11 },
      ];
      if (this.enemies.length === 1) {
        this.enemySlots = [
          { x: Math.round(w * 0.73), y: Math.round(h * 0.56), scale: leadScale, depth: 11 },
        ];
      } else if (this.enemies.length === 2) {
        this.enemySlots = [
          { x: Math.round(w * 0.69), y: Math.round(h * 0.58), scale: leadScale, depth: 12 },
          { x: Math.round(w * 0.82), y: Math.round(h * 0.49), scale: leadScale * 0.86, depth: 9 },
        ];
      } else {
        this.enemySlots = [
          { x: Math.round(w * 0.68), y: Math.round(h * 0.56), scale: leadScale * 0.96, depth: 12 },
          { x: Math.round(w * 0.82), y: Math.round(h * 0.48), scale: leadScale * 0.82, depth: 9 },
          { x: Math.round(w * 0.81), y: Math.round(h * 0.62), scale: leadScale * 0.84, depth: 11 },
        ];
      }
      return;
    }

    // Desktop / Tablet standard 3v3 stage positions
    this.squadSlots = [
      { x: Math.round(w * 0.305), y: Math.round(h * 0.644), scale: 3.0, depth: 12 },
      { x: Math.round(w * 0.184), y: Math.round(h * 0.569), scale: 2.35, depth: 9 },
      { x: Math.round(w * 0.203), y: Math.round(h * 0.719), scale: 2.35, depth: 11 },
    ];

    if (this.enemies.length === 1) {
      this.enemySlots = [
        { x: Math.round(w * 0.715), y: Math.round(h * 0.65), scale: 3.0, depth: 11 },
      ];
    } else if (this.enemies.length === 2) {
      this.enemySlots = [
        { x: Math.round(w * 0.675), y: Math.round(h * 0.675), scale: 3.0, depth: 12 },
        { x: Math.round(w * 0.8), y: Math.round(h * 0.575), scale: 2.65, depth: 9 },
      ];
    } else {
      this.enemySlots = [
        { x: Math.round(w * 0.665), y: Math.round(h * 0.645), scale: 2.95, depth: 12 },
        { x: Math.round(w * 0.795), y: Math.round(h * 0.555), scale: 2.55, depth: 9 },
        { x: Math.round(w * 0.785), y: Math.round(h * 0.725), scale: 2.6, depth: 11 },
      ];
    }
  }

  private handleScaleResize = (): void => {
    if (this.exited || !this.scale) return;
    const w = this.scale.width || 1280;
    const h = this.scale.height || 800;
    this.computeStageSlots(w, h);
    if (this.backdropImg && this.backdropImg.active) {
      this.backdropImg.setPosition(w / 2, h / 2);
      const scale = Math.max(w / this.backdropImg.width, h / this.backdropImg.height);
      this.backdropImg.setScale(scale);
    }
    this.squadSprites.forEach((sp, idx) => {
      const slot = this.getSquadVisualSlotFor(idx);
      if (sp && sp.active) {
        sp.setPosition(slot.x, slot.y).setScale(slot.scale).setDepth(slot.depth);
      }
    });
    this.enemySprites.forEach((sp, idx) => {
      const slot = this.enemySlots[idx];
      if (sp && sp.active && slot) {
        sp.setPosition(slot.x, slot.y).setScale(slot.scale).setDepth(slot.depth);
      }
    });
    this.redrawTerraArmor();
    this.redrawTargetReticle();
  };

  private renderBackdrop(w: number, h: number): void {
    const biomeMeta = BIOME_METADATA[this.biomeId] ?? BIOME_METADATA.HomeRowMeadows;
    const preferredKey = this.textures.exists(biomeMeta.battleBackdropKey)
      ? biomeMeta.battleBackdropKey
      : this.textures.exists('bg_home_row_battle')
        ? 'bg_home_row_battle'
        : null;

    if (preferredKey) {
      const bg = this.add.image(w / 2, h / 2, preferredKey);
      const scale = Math.max(w / bg.width, h / bg.height);
      bg.setScale(scale).setDepth(0);
      this.backdropImg = bg;
      return;
    }

    // Warm sunlit Home-Row Meadows procedural fallback
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0x7cc8eb, 0x7cc8eb, 0xd8f1d4, 0xd8f1d4, 1);
    g.fillRect(0, 0, w, h * 0.56);
    g.fillStyle(0x75b678, 1);
    g.fillEllipse(w * 0.22, h * 0.5, w * 0.58, h * 0.28);
    g.fillEllipse(w * 0.78, h * 0.52, w * 0.62, h * 0.3);
    g.fillGradientStyle(0x7eb852, 0x7eb852, 0x4d8739, 0x4d8739, 1);
    g.fillRect(0, h * 0.48, w, h * 0.52);
  }

  private initFxPools(): void {
    this.grandVerse = null;
    this.grandVerseGraphics?.destroy();
    this.grandVerseGraphics = null;

    this.particlePool = [];
    for (let i = 0; i < 64; i++) {
      const r = this.add
        .rectangle(-100, -100, 10, 10, 0xffffff, 1)
        .setDepth(18)
        .setVisible(false);
      this.particlePool.push(r);
    }
    this.particleCursor = 0;

    this.floatingTextPool = [];
    for (let i = 0; i < 24; i++) {
      const t = this.add
        .text(-100, -100, '', {
          fontFamily: 'Trebuchet MS, Segoe UI, sans-serif',
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#11161f',
          strokeThickness: 6,
        })
        .setOrigin(0.5)
        .setDepth(20)
        .setVisible(false);
      this.floatingTextPool.push(t);
    }
    this.floatingTextCursor = 0;

    this.aetherOrbPool = [];
    for (let i = 0; i < 16; i++) {
      const orb = this.add
        .circle(-100, -100, 8, 0x7ef7ff, 1)
        .setStrokeStyle(2, 0xffffff, 0.9)
        .setDepth(19)
        .setVisible(false);
      this.aetherOrbPool.push(orb);
    }
    this.aetherOrbCursor = 0;
  }

  private renderGroundShadows(): void {
    const g = this.add.graphics().setDepth(4);
    g.fillStyle(0x162417, 0.34);
    for (let i = 0; i < this.squad.length; i++) {
      const pos = this.squadSlots[i] ?? this.squadSlots[0];
      const rx = i === 0 ? 156 : 116;
      const ry = i === 0 ? 28 : 22;
      g.fillEllipse(pos.x, pos.y + 2, rx, ry);
    }
    for (let i = 0; i < this.enemies.length; i++) {
      const pos = this.enemySlots[i] ?? this.enemySlots[0];
      const enemy = this.enemies[i];
      const mult = enemy.isAlpha ? 1.25 : enemy.isBoss ? 1.15 : 1.0;
      g.fillStyle(0x162417, 0.34);
      g.fillEllipse(pos.x, pos.y + 2, 156 * mult, 28 * mult);
      if (enemy.isBoss || enemy.isAlpha) {
        g.lineStyle(3, enemy.isBoss ? 0xffd866 : 0xffa63d, 0.8);
        g.strokeEllipse(pos.x, pos.y + 2, 178 * mult, 36 * mult);
      }
    }
  }

  private getSquadVisualSlotFor(squadIdx: number): StagePos {
    if (squadIdx === this.activeSquadIndex) return this.squadSlots[0];
    let supportOrder = 0;
    for (let i = 0; i < this.squad.length; i++) {
      if (i === this.activeSquadIndex) continue;
      if (i === squadIdx) break;
      supportOrder += 1;
    }
    return this.squadSlots[Math.min(this.squadSlots.length - 1, 1 + supportOrder)];
  }

  private spawnBattleSprites(hideUntilPrism = false): void {
    this.squadSprites = [];
    this.squadIdleTweens = [];

    for (let i = 0; i < this.squad.length; i++) {
      const member = this.squad[i];
      const def =
        contentRegistry.getMonster(member.monster.monsterId) ??
        contentRegistry.getMonster('gk_001') ??
        contentRegistry.listMonsters()[0];
      const texKey = ensureMonsterTexture(this, def, member.monster.pristineBond);
      const slot = this.getSquadVisualSlotFor(i);

      const sprite = this.add
        .sprite(
          hideUntilPrism ? slot.x : slot.x - 90,
          slot.y,
          texKey,
          this.resolveFrame(texKey, 'idle')
        )
        .setOrigin(0.5, 58 / 64)
        .setScale(hideUntilPrism ? 0.2 : slot.scale)
        .setAlpha(hideUntilPrism ? 0 : member.monster.currentHp <= 0 ? 0.32 : 1)
        .setFlipX(true)
        .setDepth(slot.depth);

      this.squadSprites.push(sprite);
      this.squadIdleTweens.push(null);

      if (!hideUntilPrism) {
        this.tweens.add({
          targets: sprite,
          x: slot.x,
          duration: 300 + i * 70,
          ease: 'Back.easeOut',
          onComplete: () => this.startSquadIdleTween(i),
        });
      }
    }

    this.enemySprites = [];
    this.enemyIdleTweens = [];
    for (let i = 0; i < this.enemies.length; i++) {
      const enemy = this.enemies[i];
      const def =
        contentRegistry.getMonster(enemy.monsterId) ??
        contentRegistry.getMonster('gk_010') ??
        contentRegistry.listMonsters()[0];
      const texKey = ensureMonsterTexture(this, def, false);
      const slot = this.enemySlots[i] ?? this.enemySlots[0];
      const sizeMult = enemy.isAlpha ? 1.25 : enemy.isBoss ? 1.15 : 1.0;
      const finalScale = slot.scale * sizeMult;

      const sprite = this.add
        .sprite(
          hideUntilPrism ? slot.x : slot.x + 90,
          slot.y,
          texKey,
          this.resolveFrame(texKey, 'idle')
        )
        .setOrigin(0.5, 58 / 64)
        .setScale(hideUntilPrism ? 0.2 : finalScale)
        .setAlpha(hideUntilPrism ? 0 : 1)
        .setFlipX(false)
        .setDepth(slot.depth)
        .setInteractive({ useHandCursor: true });

      sprite.on('pointerdown', () => {
        if (this.phase === 'active') this.selectTargetEnemy(i);
      });

      this.enemySprites.push(sprite);
      this.enemyIdleTweens.push(null);

      if (!hideUntilPrism) {
        this.tweens.add({
          targets: sprite,
          x: slot.x,
          duration: 300 + i * 70,
          ease: 'Back.easeOut',
          onComplete: () => this.startEnemyIdleTween(i),
        });
      }
    }
  }

  private revealSpritesFromPrism(): void {
    for (let i = 0; i < this.squadSprites.length; i++) {
      const sprite = this.squadSprites[i];
      const member = this.squad[i];
      if (!sprite || !sprite.active || !member) continue;
      const slot = this.getSquadVisualSlotFor(i);
      const targetAlpha = member.monster.currentHp <= 0 ? 0.32 : 1;
      sprite.setScale(0.2);
      sprite.setAlpha(0);
      this.tweens.add({
        targets: sprite,
        scaleX: slot.scale,
        scaleY: slot.scale,
        alpha: targetAlpha,
        duration: 320 + i * 55,
        ease: 'Back.easeOut',
        onComplete: () => this.startSquadIdleTween(i),
      });
    }
    for (let i = 0; i < this.enemySprites.length; i++) {
      const sprite = this.enemySprites[i];
      const enemy = this.enemies[i];
      if (!sprite || !sprite.active || !enemy) continue;
      const slot = this.enemySlots[i] ?? this.enemySlots[0];
      const sizeMult = enemy.isAlpha ? 1.25 : enemy.isBoss ? 1.15 : 1.0;
      const finalScale = slot.scale * sizeMult;
      sprite.setScale(0.2);
      sprite.setAlpha(0);
      this.tweens.add({
        targets: sprite,
        scaleX: finalScale,
        scaleY: finalScale,
        alpha: 1,
        duration: 340 + i * 55,
        ease: 'Back.easeOut',
        onComplete: () => this.startEnemyIdleTween(i),
      });
    }
  }

  private resolveFrame(
    textureKey: string,
    frame: 'idle' | 'attack' | 'hit' | 'happy'
  ): string | number {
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
    sprite.setFrame(this.resolveFrame(sprite.texture.key, pose));
  }

  private startSquadIdleTween(squadIdx: number): void {
    const prev = this.squadIdleTweens[squadIdx];
    if (prev) {
      prev.stop();
      this.squadIdleTweens[squadIdx] = null;
    }
    const sprite = this.squadSprites[squadIdx];
    const member = this.squad[squadIdx];
    if (!sprite || !sprite.active || !member || member.monster.currentHp <= 0) return;

    const slot = this.getSquadVisualSlotFor(squadIdx);
    sprite.setScale(slot.scale, slot.scale);
    this.squadIdleTweens[squadIdx] = this.tweens.add({
      targets: sprite,
      scaleX: slot.scale * 1.03,
      scaleY: slot.scale * 0.97,
      duration: 1020 + squadIdx * 110,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private startEnemyIdleTween(enemyIdx: number): void {
    const prev = this.enemyIdleTweens[enemyIdx];
    if (prev) {
      prev.stop();
      this.enemyIdleTweens[enemyIdx] = null;
    }
    const sprite = this.enemySprites[enemyIdx];
    const enemy = this.enemies[enemyIdx];
    if (!sprite || !sprite.active || !enemy || enemy.currentHp <= 0) return;

    const slot = this.enemySlots[enemyIdx] ?? this.enemySlots[0];
    const sizeMult = enemy.isAlpha ? 1.25 : enemy.isBoss ? 1.15 : 1.0;
    const baseScale = slot.scale * sizeMult;
    sprite.setScale(baseScale, baseScale);
    this.enemyIdleTweens[enemyIdx] = this.tweens.add({
      targets: sprite,
      scaleX: baseScale * 1.03,
      scaleY: baseScale * 0.97,
      duration: 1120 + enemyIdx * 130,
      delay: 140 * enemyIdx,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private redrawTerraArmor(): void {
    if (!this.terraArmorGraphics) return;
    this.terraArmorGraphics.clear();
    if (this.phase === 'victory' || this.phase === 'defeat') return;

    for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
      const enemy = this.enemies[eIdx];
      if (!enemy.terraShielded || enemy.currentHp <= 0) continue;
      const slot = this.enemySlots[eIdx] ?? this.enemySlots[0];
      const cx = slot.x;
      const cy = slot.y - 74;
      for (let i = 0; i < 3; i++) {
        const angle = this.armorOrbitAngle + (i * Math.PI * 2) / 3 + eIdx;
        const px = cx + Math.cos(angle) * 70;
        const py = cy + Math.sin(angle) * 24;
        this.terraArmorGraphics.fillStyle(0xc8a468, 0.92);
        this.terraArmorGraphics.lineStyle(2, 0x262118, 1);
        this.terraArmorGraphics.fillRoundedRect(px - 9, py - 11, 18, 22, 4);
        this.terraArmorGraphics.strokeRoundedRect(px - 9, py - 11, 18, 22, 4);
      }
    }
  }

  private redrawTargetReticle(): void {
    if (!this.targetReticleGraphics) return;
    this.targetReticleGraphics.clear();
    if (this.phase !== 'active' && this.phase !== 'intro') return;
    const target = this.getTargetEnemy();
    if (!target || target.currentHp <= 0) return;

    const slot = this.enemySlots[target.slotIndex] ?? this.enemySlots[0];
    const pulse = 1 + Math.sin(this.reticlePulse) * 0.05;
    const color = target.poise.isStaggered ? 0xffe04d : 0xf2c86b;
    this.targetReticleGraphics.lineStyle(3, color, 0.85);
    this.targetReticleGraphics.strokeEllipse(slot.x, slot.y + 4, 174 * pulse, 34 * pulse);
  }

  private updateAmbientVfx(dt: number): void {
    this.reticlePulse += dt * 0.0055;
    this.redrawTargetReticle();

    if (this.grandVerse?.active) {
      this.grandVersePulse += dt * 0.012;
      this.redrawGrandVerseClashBeam();
    } else if (this.grandVerseGraphics) {
      this.grandVerseGraphics.clear();
    }

    if (this.enemies.some((e) => e.terraShielded && e.currentHp > 0)) {
      this.armorOrbitAngle += dt * 0.0022;
      this.redrawTerraArmor();
    }

    const lead = this.getLeadMember();
    const leadSprite = this.squadSprites[this.activeSquadIndex];
    if (lead.monster.pristineBond && leadSprite && leadSprite.active) {
      this.pristineSparkleTimer += dt;
      if (this.pristineSparkleTimer >= 320) {
        this.pristineSparkleTimer = 0;
        const slot = this.squadSlots[0];
        this.spawnPooledParticle(
          slot.x + Phaser.Math.Between(-58, 58),
          slot.y - Phaser.Math.Between(24, 146),
          0x9cf7ff,
          6,
          0,
          -26,
          560
        );
      }
    }
  }

  // ==================== MOVE CARDS & SYNERGY DECK ====================

  private getPlayerMoveForSlot(slotIndex: 0 | 1 | 2): MoveDefinition {
    const lead = this.getLeadMember();
    const moves = contentRegistry.getMovesForMonster(lead.monster.monsterId, lead.monster.moves);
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

  private getBucketForMove(move: MoveDefinition, isSynergy = false): WordBucket {
    if (isSynergy) return 'synergy_combo';
    if (move.slot === 'Quick Jab') return 'short';
    if (move.slot === 'Heavy Strike') return 'medium';
    return getElementSkillBucket(move.element, false);
  }

  private isSwapWordAvailable(): boolean {
    return this.squad.filter((m) => m.monster.currentHp > 0).length >= 2;
  }

  private isItemWordAvailable(): boolean {
    if (this.isRogueliteBattle()) return false;
    return getTotalBattleItems(this.save) > 0;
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

  private computeCardBadges(
    move: MoveDefinition,
    stickerId?: string
  ): { effectiveness: 'super' | 'neutral' | 'resisted'; estimatedPoiseDamage: number } {
    const target = this.getTargetEnemy();
    const typeMult = target
      ? getElementMultiplier(move.element, target.element, move.flags)
      : 1.0;
    const effectiveness: 'super' | 'neutral' | 'resisted' =
      typeMult > 1.0 ? 'super' : typeMult < 1.0 ? 'resisted' : 'neutral';

    const stk = evaluateMoveSticker(stickerId, 0);
    const mods = this.getPassiveMods();
    const basePoise = Math.max(0, (move.poiseDamage ?? 1) + stk.bonusPoise + mods.shieldedPoiseBonus);
    const estimatedPoiseDamage =
      move.power > 0
        ? basePoise + (effectiveness === 'super' ? 1 : 0) + (move.slot === 'Heavy Strike' ? 1 : 0)
        : 0;

    return { effectiveness, estimatedPoiseDamage };
  }

  private createCardForSlot(slotIndex: 0 | 1 | 2): ActiveMoveCard {
    const lead = this.getLeadMember();
    const leadDef = this.getLeadMonsterDef();
    const move = this.getPlayerMoveForSlot(slotIndex);
    const excluded = this.getActiveFirstLetters(slotIndex, true);
    const reserveCatch = this.isCatchAvailable();
    const packIds = this.getActivePackIds();
    const stickerId = lead.monster.stickerByMoveId?.[move.id];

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
        bucket: this.getBucketForMove(move, false),
        activeFirstLetters: excluded,
        weakKeys: this.save.stats.weakKeys,
        queuedWordProvider: (excl) => contentRegistry.consumeQueuedWord(excl),
        reserveCaptureKey: reserveCatch,
        keyboardLayout: this.save.settings.keyboardLayout,
      });
    }

    const isEmberSizzle =
      !this.save.settings.cozyMode &&
      move.slot === 'Quick Jab' &&
      (move.element === 'Ember' || leadDef.element === 'Ember');
    const sizzleMaxMs = isEmberSizzle
      ? Math.round(clamp(7800 * (25 / clamp(this.getEffectiveWpm(), 12, 70)), 4200, 9500))
      : undefined;

    const badges = this.computeCardBadges(move, stickerId);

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
      effectiveness: badges.effectiveness,
      estimatedPoiseDamage: badges.estimatedPoiseDamage,
      stickerId,
    };
  }

  private dealAllCards(): void {
    this.cards = [];
    for (const slot of [0, 1, 2] as const) {
      this.cards.push(this.createCardForSlot(slot));
    }
    this.lockTarget = null;
    this.syncSynergyCard();
  }

  private refreshCard(slotIndex: 0 | 1 | 2): void {
    this.cards[slotIndex] = this.createCardForSlot(slotIndex);
    this.refreshCardBadgesForTarget();
  }

  private refreshCardBadgesForTarget(): void {
    for (const card of this.cards) {
      const badges = this.computeCardBadges(card.move, card.stickerId);
      card.effectiveness = badges.effectiveness;
      card.estimatedPoiseDamage = badges.estimatedPoiseDamage;
    }
  }

  /**
   * Option B Mode-Split:
   * - Story Campaign: keeps streamlined 3-card deck + Golden CATCH card.
   * - Roguelite Expeditions: activates Card Slot 3 (4th move slot: Dual-Monster Synergy Card)
   *   whenever the shared Elemental Aether pool meets the squad Synergy requirements.
   */
  private syncSynergyCard(): void {
    if (!this.isAetherModeEnabled()) {
      this.synergyTitle = null;
      this.synergyPartnerName = null;
      if (this.cards[3]) {
        if (this.lockTarget?.kind === 'card' && this.lockTarget.slotIndex === 3) {
          this.lockTarget = null;
          this.currentTypoChars = [];
        }
        this.cards.splice(3, 1);
      }
      return;
    }

    const lead = this.getLeadMember();
    const leadDef = this.getLeadMonsterDef();
    const partner = this.getLivingSupportPartner();
    const leadMoves = contentRegistry.getMovesForMonster(lead.monster.monsterId, lead.monster.moves);
    const passiveMods = this.getPassiveMods();
    const syn = computeSynergyMoveForSquad(
      leadDef,
      partner?.def ?? null,
      leadMoves,
      passiveMods.synergyCostReduction
    );

    if (!canAffordAether(this.aetherPool, syn.cost)) {
      if (this.cards[3] && !this.cards[3].locked) {
        this.synergyTitle = null;
        this.synergyPartnerName = null;
        this.cards.splice(3, 1);
      }
      return;
    }

    this.synergyTitle = syn.title;
    this.synergyPartnerName = syn.partnerName;
    const badges = this.computeCardBadges(syn.move, undefined);

    if (this.cards[3]) {
      if (!this.cards[3].locked) {
        this.cards[3].move = syn.move;
        this.cards[3].synergyCost = syn.cost;
        this.cards[3].synergyPartnerIndex = partner?.squadIndex;
        this.cards[3].effectiveness = badges.effectiveness;
        this.cards[3].estimatedPoiseDamage = badges.estimatedPoiseDamage;
      }
      return;
    }

    const word = this.wordPuller.pullWord({
      packIds: this.getActivePackIds(),
      bucket: 'synergy_combo',
      activeFirstLetters: this.getActiveFirstLetters(3, true),
      weakKeys: this.save.stats.weakKeys,
      reserveCaptureKey: this.isCatchAvailable(),
      keyboardLayout: this.save.settings.keyboardLayout,
    });

    this.cards[3] = {
      slotIndex: 3,
      move: syn.move,
      word,
      typed: '',
      typos: 0,
      startedAt: null,
      locked: false,
      fadeAlpha: 1.0,
      isSynergy: true,
      synergyPartnerIndex: partner?.squadIndex,
      synergyCost: syn.cost,
      synergyReady: true,
      effectiveness: badges.effectiveness,
      estimatedPoiseDamage: badges.estimatedPoiseDamage,
    };
  }

  private clearCaptureKeyCollision(): void {
    if (!this.isCatchAvailable()) return;
    for (const card of this.cards) {
      if (!card.locked && card.word[0]?.toLowerCase() === 'c') {
        if (card.slotIndex === 3) {
          this.cards.splice(3, 1);
          this.syncSynergyCard();
        } else {
          this.refreshCard(card.slotIndex);
        }
      }
    }
  }

  private applyLivePacing(settings: PlayerSettings): void {
    if (this.save) {
      this.save.settings = { ...this.save.settings, ...settings };
    }
    this.mobileKeyboard?.setLayout(this.save?.settings?.keyboardLayout);
    this.vfx?.setShakeLevel(this.save?.settings?.screenShake ?? 'subtle');
    this.recomputeEnemyIntervals();
    if (settings.cozyMode) {
      for (const card of this.cards) {
        card.sizzleMs = undefined;
        card.sizzleMaxMs = undefined;
      }
    }
    this.syncHud();
  }

  private recomputeEnemyIntervals(): void {
    const livingCount = this.enemies.filter((e) => e.currentHp > 0).length;
    const packScale = livingCount > 1 ? 1.15 : 1.0;
    for (const enemy of this.enemies) {
      if (enemy.currentHp <= 0) continue;
      const effectiveSpd = Math.max(10, Math.round(enemy.spd * this.buffs.enemySpdMult));
      const sec =
        computeEnemyAttackIntervalSec(
          effectiveSpd,
          this.getEffectiveWpm(),
          this.save.settings.tempoScale
        ) * packScale;
      const nextMs = Math.round(sec * 1000);
      if (enemy.attackIntervalMs > 0) {
        const ratio = clamp(enemy.attackChargeMs / enemy.attackIntervalMs, 0, 0.99);
        enemy.attackIntervalMs = nextMs;
        enemy.attackChargeMs = Math.round(ratio * nextMs);
      } else {
        enemy.attackIntervalMs = nextMs;
      }
    }
  }

  // ==================== ACTIVE COMBAT TICK ====================

  private updateActiveCombat(dt: number): void {
    // Pause enemy charge & sizzle timers cleanly while player reads a Move/Monster `?` Inspector popover!
    if (this.moveInspectorOpen) return;

    const cozyMode = this.save.settings.cozyMode;
    const dtSec = dt / 1000;

    // 1. Tick Stagger timers on all living enemies (in Cozy Mode, stagger ticks on player word complete instead)
    if (!cozyMode) {
      for (const enemy of this.enemies) {
        if (enemy.currentHp <= 0 || !enemy.poise.isStaggered) continue;
        const ticked = tickStagger(enemy.poise, dtSec);
        enemy.poise = ticked.poise;
        if (ticked.recovered) {
          const slot = this.enemySlots[enemy.slotIndex] ?? this.enemySlots[0];
          this.spawnFloatingText(slot.x, slot.y - 125, 'POISE RESTORED', '#d9c598');
        }
      }
    }

    // 1b. Active Scribe Master Multi-Word Grand Verse phase pauses normal ATB & parries while player types phrase
    if (this.grandVerse && this.grandVerse.active) {
      if (!this.grandVerse.cozyUncapped) {
        this.grandVerse.remainingMs = Math.max(0, this.grandVerse.remainingMs - dt);
        if (this.grandVerse.remainingMs <= 0) {
          this.resolveGrandVerseExpired();
          return;
        }
      }
      return;
    }

    // 2. Active Parry countdown
    if (this.parry && this.parry.active) {
      this.parry.remainingMs = Math.max(0, this.parry.remainingMs - dt);
      if (this.parry.remainingMs <= 0) {
        this.resolveParryMiss();
        return;
      }
    } else if (!cozyMode) {
      // 3. Enemy ATB charge across all living, non-staggered, non-stunned enemies
      for (const enemy of this.enemies) {
        if (enemy.currentHp <= 0) continue;
        if (enemy.poise.isStaggered) continue;
        if (enemy.stunMs > 0) {
          enemy.stunMs = Math.max(0, enemy.stunMs - dt);
          continue;
        }
        let chargeRate = 1.0;
        if (this.hasStatus(enemy.statuses, 'Soak')) chargeRate *= 0.8;
        if (this.hasStatus(enemy.statuses, 'Mist')) chargeRate *= 0.85;
        if (mobileSupport.isTouchPacingAssistActive()) chargeRate *= 0.78;
        enemy.attackChargeMs += dt * chargeRate;

        if (enemy.attackChargeMs >= enemy.attackIntervalMs) {
          enemy.attackChargeMs = 0;
          this.triggerEnemyParryTelegraph(enemy.slotIndex);
          break; // One Parry window active at a time
        }
      }
    }

    // 4. Ember sizzle countdown (disabled in Cozy Mode)
    if (!cozyMode) {
      for (const card of this.cards) {
        if (
          card.sizzleMs !== undefined &&
          card.sizzleMaxMs &&
          card.locked &&
          card.typed.length > 0
        ) {
          card.sizzleMs = Math.max(0, card.sizzleMs - dt);
          if (card.sizzleMs <= 0) {
            this.handleCardSizzleExpired(card);
          }
        }
      }
    }

    // 5. Status effect tick every 3.5s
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
    this.updateFlowShimmer();
    this.cleanWordStreak = 0;
    this.keystrokeCombo = 0;
    this.lockTarget = null;
    this.currentTypoChars = [];
    const slot = this.squadSlots[0];
    this.spawnElementParticles(slot.x, slot.y - 72, 'Ember', 10);
    this.hud?.showToast('EMBER SIZZLED! FRESH WORD!', 'crimson', 1100);
    if (card.slotIndex < 3) {
      this.refreshCard(card.slotIndex as 0 | 1 | 2);
    }
    this.syncHud();
  }

  private triggerEnemyParryTelegraph(attackerIdx: number): void {
    if (this.grandVerse?.active) return;
    const attacker = this.enemies[attackerIdx];
    if (!attacker || attacker.currentHp <= 0 || attacker.poise.isStaggered) return;

    const parryCandidates = ['pry_01', 'pry_02', 'pry_03', 'pry_04', 'pry_05', 'pry_06'];
    const parryMoveId = parryCandidates[Math.floor(Math.random() * parryCandidates.length)];
    const parryMove =
      contentRegistry.getMove(parryMoveId) ??
      contentRegistry.listMoves().find((m) => m.slot === 'Parry Prompt')!;

    // Exclude ALL visible move cards (0..3), 'c' when catch available, AND next expected char of any locked card
    const extraExcluded: string[] = [];
    if (this.lockTarget?.kind === 'card') {
      const lockedCard = this.cards[this.lockTarget.slotIndex];
      const nextChar = lockedCard?.word[lockedCard.typed.length];
      if (nextChar) extraExcluded.push(nextChar);
    }

    const word = this.wordPuller.pullParryWord({
      packIds: this.getActivePackIds(),
      visibleCardWords: this.cards.map((c) => c.word),
      reserveCaptureKey: this.isCatchAvailable(),
      extraExcludedFirstLetters: extraExcluded,
      weakKeys: this.save.stats.weakKeys,
      keyboardLayout: this.save.settings.keyboardLayout,
    });

    const mods = this.getPassiveMods();
    const charmMods = this.getCharmMods();
    const baseSec =
      computeParryWindowSec(word.length, this.getEffectiveWpm(), this.save.settings.tempoScale) +
      mods.parryWindowBonusSec +
      charmMods.parryWindowBonusSec;
    const touchBonusSec = mobileSupport.isTouchPacingAssistActive() ? 1.2 : 0;
    const totalSec = baseSec + touchBonusSec;
    const durationMs = Math.round(
      (this.save.settings.cozyMode ? Math.min(8.5, totalSec * 1.35) : Math.min(8.5, totalSec)) * 1000
    );

    const inkBlotRiskRatio = attacker.isBoss ? 0.25 : attacker.isAlpha ? 0.2 : 0.15;

    this.parry = {
      active: true,
      move: parryMove,
      word,
      typed: '',
      typos: 0,
      durationMs,
      remainingMs: durationMs,
      startedAt: null,
      attackerIndex: attackerIdx,
      targetPartyIndex: this.activeSquadIndex,
      inkBlotRiskRatio,
    };

    this.safeAudioHook('setBattleDucking', true);
    soundManager.playParryTelegraph();
    this.hud?.showToast(
      `${attacker.name.toUpperCase()} STRIKES! TYPE "${word.toUpperCase()}" TO PARRY!`,
      'crimson',
      1400
    );
    this.syncHud();
  }

  // ==================== ZERO-FRUSTRATION KEYBOARD INPUT ====================

  private handleVirtualKeyInput(key: string): void {
    if (this.introRunning || this.outroRunning || this.battlePickerOverlay) {
      return;
    }
    if (this.phase === 'victory' || this.phase === 'defeat') {
      if (performance.now() >= this.endReadyAt) {
        this.finishExitBattle();
      }
      return;
    }
    if (key === ' ') {
      if (this.phase === 'active' && this.grandVerse?.active) {
        this.handleGrandVerseKey(' ');
      }
      return;
    }
    if (this.phase === 'capture') {
      this.handleCaptureKey(key);
      return;
    }
    if (this.phase === 'active') {
      if (this.moveInspectorOpen) {
        this.hud?.closeInspector();
        this.moveInspectorOpen = false;
      }
      this.handleActiveCombatKey(key);
    }
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.repeat) return;

    const key = event.key;

    if (event.isTrusted && (key.length === 1 || key === 'Tab' || key === 'Enter')) {
      mobileSupport.notePhysicalKeyboardInput();
    }

    if (this.introRunning || this.outroRunning) {
      return;
    }

    // Intercept keys cleanly when the In-Battle Swap or Item Satchel picker is open
    if (this.battlePickerOverlay && this.battlePickerMode) {
      event.preventDefault();
      if (key === 'Escape') {
        this.closeBattleActionPicker();
        soundManager.playSfx('ui_click', { gain: 0.55 });
        return;
      }
      if (this.battlePickerMode === 'swap' && key === 'Tab') {
        this.closeBattleActionPicker();
        this.swapToNextPartyMonster();
        return;
      }
      if (this.battlePickerMode === 'swap' && (key === '1' || key === '2' || key === '3')) {
        const idx = Number(key) - 1;
        if (idx >= 0 && idx < this.squad.length && idx !== this.activeSquadIndex && this.squad[idx].monster.currentHp > 0) {
          this.closeBattleActionPicker();
          this.trySwapToPartyIndex(this.squad[idx].partyIndex);
        }
        return;
      }
      if (this.battlePickerMode === 'item' && key === 'Tab' && this.squad.length > 1) {
        this.battlePickerSelectedTargetIdx =
          (this.battlePickerSelectedTargetIdx + 1) % this.squad.length;
        soundManager.playSfx('ui_click', { gain: 0.55 });
        this.openBattleActionPicker('item', this.battlePickerSelectedTargetIdx);
        return;
      }
      if (this.battlePickerMode === 'item' && key >= '1' && key <= '9') {
        const items = getOwnedBattleItems(this.save);
        const picked = items[Number(key) - 1];
        if (picked) {
          this.applyBattleSatchelItem(picked.item.id);
        }
        return;
      }
      return;
    }

    if (this.phase === 'victory' || this.phase === 'defeat') {
      if ((key === 'Enter' || key === ' ') && performance.now() >= this.endReadyAt) {
        event.preventDefault();
        this.finishExitBattle();
      }
      return;
    }

    if (key === 'Tab') {
      event.preventDefault();
      if (this.phase === 'active' && !this.grandVerse?.active) {
        this.swapToNextPartyMonster();
      }
      return;
    }

    // Single-button Battle Satchel shortcut ([ENTER] or [F1]) during active combat
    if (key === 'Enter' || key === 'F1') {
      event.preventDefault();
      if (this.phase === 'active' && !this.grandVerse?.active) {
        this.openBattleActionPicker('item');
      }
      return;
    }

    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      if (this.phase === 'active' && !this.grandVerse?.active) {
        this.cycleTargetEnemy(key === 'ArrowRight' ? 1 : -1);
      }
      return;
    }

    // Unlock Guard: Escape closes Move Inspector first, or cleanly unlocks any started card/catch
    if (key === 'Escape') {
      event.preventDefault();
      if (this.moveInspectorOpen) {
        this.hud?.closeInspector();
        this.moveInspectorOpen = false;
        soundManager.playSfx('ui_click', { gain: 0.45 });
        return;
      }
      if (this.phase === 'active' && !this.grandVerse?.active) {
        this.unlockCurrentTarget();
      }
      return;
    }

    if (key === 'Backspace') {
      event.preventDefault();
      if (this.phase === 'active' && !this.grandVerse?.active && this.lockTarget) {
        if (this.lockTarget.kind === 'card') {
          const card = this.cards[this.lockTarget.slotIndex];
          if (card && card.typed.length === 1) {
            this.unlockCurrentTarget();
          }
        } else if (this.lockTarget.kind === 'catch' && this.catchTyped.length === 1) {
          this.unlockCurrentTarget();
        }
      }
      return;
    }

    if (
      key === 'Shift' ||
      key === 'Control' ||
      key === 'Alt' ||
      key === 'Meta' ||
      key === 'CapsLock' ||
      key.length !== 1
    ) {
      return;
    }

    if (key === ' ') {
      event.preventDefault();
      if (this.phase === 'active' && this.grandVerse?.active) {
        this.handleGrandVerseKey(' ');
      }
      return;
    }

    if (this.phase === 'capture') {
      this.handleCaptureKey(key);
      return;
    }

    if (this.phase === 'active') {
      if (this.moveInspectorOpen) {
        this.hud?.closeInspector();
        this.moveInspectorOpen = false;
      }
      this.handleActiveCombatKey(key);
    }
  };

  private unlockCurrentTarget(): void {
    if (!this.lockTarget) return;
    if (this.lockTarget.kind === 'card') {
      const card = this.cards[this.lockTarget.slotIndex];
      if (card) {
        card.locked = false;
        card.typed = '';
        card.typos = 0;
        card.startedAt = null;
        card.fadeAlpha = 1.0;
      }
    } else if (this.lockTarget.kind === 'catch') {
      this.catchTyped = '';
      this.catchStartedAt = null;
      this.catchTypoChars = [];
    } else if (this.lockTarget.kind === 'parry') {
      return; // Never accidentally abandon an in-progress Parry on Esc
    }
    this.lockTarget = null;
    this.currentTypoChars = [];
    this.consecutiveCharTypos = 0;
    this.lastKeyProgressAtMs = performance.now();
    soundManager.playSfx('ui_click', { gain: 0.45 });
    this.syncHud();
  }

  private handleActiveCombatKey(key: string): void {
    // 0. Scribe Master Multi-Word Grand Verse intercepts active keys (including Spacebar)
    if (this.grandVerse?.active) {
      this.handleGrandVerseKey(key);
      return;
    }

    // 1. Unlocked state: lock unambiguously onto Parry, Catch, or Cards[0..3]
    if (!this.lockTarget) {
      if (this.parry?.active && matchesExpectedKey(key, this.parry.word[0])) {
        this.lockTarget = { kind: 'parry' };
        this.parry.startedAt = performance.now();
        this.currentTypoChars = [];
        this.advanceLockedKey(key);
        return;
      }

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

      // 120ms Post-Word Inertia Guard: silently drop stray trailing keystrokes after completing a word
      if (performance.now() < this.postWordGraceUntil) {
        return;
      }

      this.totalKeystrokes += 1;
      this.totalTypos += 1;
      this.keystrokeCombo = 0;
      this.consecutiveCharTypos += 1;
      soundManager.playTypoThud();
      this.syncHud();
      return;
    }

    // 2. Parallel Parry Interrupt: pressing parry.word[0] even while mid-word on an attack card
    // or catch IMMEDIATELY switches lock-on to Parry cleanly resetting the attack buffer!
    if (
      (this.lockTarget.kind === 'card' || this.lockTarget.kind === 'catch') &&
      this.parry?.active &&
      this.parry.typed.length === 0 &&
      matchesExpectedKey(key, this.parry.word[0])
    ) {
      if (this.lockTarget.kind === 'card') {
        const activeCard = this.cards[this.lockTarget.slotIndex];
        if (activeCard) {
          activeCard.locked = false;
          activeCard.typed = '';
          activeCard.typos = 0;
          activeCard.startedAt = null;
          activeCard.fadeAlpha = 1.0;
        }
      } else {
        this.catchTyped = '';
        this.catchStartedAt = null;
        this.catchTypoChars = [];
      }
      this.lockTarget = { kind: 'parry' };
      this.parry.startedAt = performance.now();
      this.currentTypoChars = [];
      this.advanceLockedKey(key);
      return;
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
        this.consecutiveCharTypos = 0;
        this.lastKeyProgressAtMs = performance.now();
        soundManager.playKeyThock(this.keystrokeCombo);
        soundManager.playPentatonicKeystroke(
          parry.typed.length - 1,
          parry.typed.length >= parry.word.length,
          'Volt'
        );
        this.hud?.triggerParryLetterPop();
        if (parry.typed.length >= parry.word.length) {
          this.resolveParrySuccess();
          return;
        }
      } else {
        parry.typos += 1;
        this.totalTypos += 1;
        this.keystrokeCombo = 0;
        this.consecutiveCharTypos += 1;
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
        this.consecutiveCharTypos = 0;
        this.lastKeyProgressAtMs = performance.now();
        soundManager.playKeyThock(this.keystrokeCombo);
        soundManager.playPentatonicKeystroke(
          this.catchTyped.length - 1,
          this.catchTyped.length >= CATCH_WORD.length,
          'Universal'
        );
        this.hud?.triggerCatchLetterPop();
        if (this.catchTyped.length >= CATCH_WORD.length) {
          const elapsed = performance.now() - (this.catchStartedAt ?? performance.now());
          this.recordCompletedWord(CATCH_WORD, elapsed, this.catchTypoChars);
          this.catchTyped = '';
          this.lockTarget = null;
          this.postWordGraceUntil = performance.now() + POST_WORD_GRACE_MS;
          this.startSoulBindingCapture();
          return;
        }
      } else {
        this.totalTypos += 1;
        this.keystrokeCombo = 0;
        this.consecutiveCharTypos += 1;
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
      this.consecutiveCharTypos = 0;
      this.lastKeyProgressAtMs = performance.now();
      soundManager.playKeyThock(this.keystrokeCombo);
      soundManager.playPentatonicKeystroke(
        card.typed.length - 1,
        card.typed.length >= card.word.length,
        card.move.element
      );
      this.hud?.triggerLetterPop(card.slotIndex);

      const target = this.getTargetEnemy();
      const shouldGloomFade =
        target?.element === 'Gloom' || card.move.flags.includes('gloom_fade');
      if (
        shouldGloomFade &&
        card.typed.length >= Math.max(1, Math.floor(card.word.length * 0.35))
      ) {
        card.fadeAlpha = 0.35;
      }

      if (card.typed.length >= card.word.length) {
        this.executeCompletedMoveCard(card);
        return;
      }
    } else {
      // PBT Double-Shot Set relic: forgive first typo once per battle
      const mods = this.getPassiveMods();
      if (
        card.typos === 0 &&
        this.typoForgivesUsed < mods.forgiveFirstTypoPerBattle
      ) {
        this.typoForgivesUsed += 1;
        this.hud?.showToast('PBT DOUBLE-SHOT FORGAVE TYPO!', 'cyan', 950);
      } else {
        card.typos += 1;
        this.totalTypos += 1;
        this.keystrokeCombo = 0;
        this.consecutiveCharTypos += 1;
        this.currentTypoChars.push(expected.toLowerCase());
      }
      soundManager.playTypoThud();
      this.hud?.triggerCardShake(card.slotIndex);
    }

    this.syncHud();
  }

  private recordCompletedWord(
    word: string,
    elapsedMs: number,
    typoChars: string[],
    meta?: {
      moveId?: string;
      moveName?: string;
      element?: ElementType | 'Universal' | 'Neutral';
      damage?: number;
      isParry?: boolean;
      isSynergy?: boolean;
      isCrit?: boolean;
    }
  ): number {
    const rawWordWpm = computeWordWpm(word.length, elapsedMs);
    const prevEma = this.wordWpms.length > 0 ? this.wordWpms[this.wordWpms.length - 1] : rawWordWpm;
    const wordWpm = smoothWordWpm(prevEma, rawWordWpm, 0.4);
    this.wordsTyped += 1;
    this.wordsSinceLastSwap += 1;
    this.wordWpms.push(wordWpm);
    if (wordWpm > this.peakWpm) {
      this.peakWpm = wordWpm;
    }
    if (typoChars.length === 0) {
      this.cleanWordStreak += 1;
      this.cleanWordsInBattle += 1;
      if (this.cleanWordStreak > this.maxCleanStreak) {
        this.maxCleanStreak = this.cleanWordStreak;
      }
    } else {
      this.cleanWordStreak = 0;
      for (const ch of typoChars) {
        const lower = ch.toLowerCase();
        this.battleTypoKeyCounts.set(lower, (this.battleTypoKeyCounts.get(lower) ?? 0) + 1);
      }
    }
    this.wordTimeline.push({
      index: this.wordsTyped,
      word,
      wpm: Math.round(wordWpm),
      typos: typoChars.length,
      moveId: meta?.moveId,
      moveName: meta?.moveName ?? word.toUpperCase(),
      element: meta?.element ?? 'Neutral',
      damage: meta?.damage ?? 0,
      isParry: meta?.isParry,
      isSynergy: meta?.isSynergy,
      isCrit: meta?.isCrit,
    });
    saveStore.recordWordTelemetry(this.save, word, wordWpm, typoChars);
    this.recomputeEnemyIntervals();
    return wordWpm;
  }

  private recordMoveDamageTelemetry(
    move: MoveDefinition,
    damage: number,
    isCrit: boolean,
    isSynergy: boolean
  ): void {
    const key = isSynergy ? `synergy_${move.id}` : move.id;
    const label = isSynergy
      ? this.synergyTitle || `${move.word.toUpperCase()} Synergy`
      : `${move.word.toUpperCase()} (${move.slot})`;
    const prev = this.damageByMoveMap.get(key);
    if (prev) {
      prev.totalDamage += damage;
      prev.uses += 1;
      if (isCrit) prev.crits += 1;
    } else {
      this.damageByMoveMap.set(key, {
        moveId: key,
        moveName: label,
        element: move.element,
        totalDamage: damage,
        uses: 1,
        crits: isCrit ? 1 : 0,
      });
    }
  }

  private buildBattleWeakKeys(): Array<{ key: string; errors: number }> {
    return Array.from(this.battleTypoKeyCounts.entries())
      .map(([key, errors]) => ({ key, errors }))
      .sort((a, b) => b.errors - a.errors)
      .slice(0, 6);
  }

  private triggerLeadAbility(
    trigger:
      | 'on_entry'
      | 'on_clean_cast'
      | 'on_fast_cast'
      | 'on_parry'
      | 'on_low_hp'
      | 'on_super_hit'
      | 'on_status_hit'
      | 'on_finisher',
    input: AbilityEvalInput,
    targetOverride?: BattleEnemyState
  ): number {
    const lead = this.getLeadMember();
    const leadDef = this.getLeadMonsterDef();
    if (!lead || lead.monster.currentHp <= 0 || !leadDef?.ability) return 1.0;

    const res = evaluateMonsterAbility(leadDef, trigger, input);
    if (!res.triggered || !res.ability) return 1.0;

    const leadSlot = this.squadSlots[0] ?? { x: 390, y: 515 };
    const target = targetOverride ?? this.getTargetEnemy();

    // Play bespoke Ability Cut-In Banner + Particle Aura VFX on screen!
    this.vfx?.playAbilityActivationVfx(
      leadSlot.x,
      leadSlot.y - 72,
      res.ability.name,
      leadDef.element,
      res.ability.accentHex,
      res.ability.vfxPattern
    );
    soundManager.playSfx('vfx_buff_aura', { gain: 0.65 });

    if (res.flowBonus > 0) {
      const wasFull = this.flow >= 100;
      this.flow = clamp(this.flow + res.flowBonus, 0, 100);
      if (!wasFull && this.flow >= 100) soundManager.playSfx('flow_ready');
      this.updateFlowShimmer();
    }
    if (res.healRatio > 0 && lead.monster.currentHp > 0) {
      const heal = Math.max(2, Math.round(lead.monster.maxHp * res.healRatio));
      lead.monster.currentHp = Math.min(getEffectiveMaxHp(lead.monster), lead.monster.currentHp + heal);
      this.spawnFloatingText(leadSlot.x, leadSlot.y - 118, `+${heal} HP`, '#5ef59b', 0.95);
    }
    if (res.shieldRatio > 0) {
      const shd = Math.max(3, Math.round(lead.monster.maxHp * res.shieldRatio));
      lead.shieldHp += shd;
      this.spawnFloatingText(leadSlot.x, leadSlot.y - 138, `+${shd} SHIELD`, '#6ceeff', 0.95);
    }
    if (res.atkBuffTurns > 0) {
      this.buffs.atkUpTurns = Math.max(this.buffs.atkUpTurns, res.atkBuffTurns);
    }
    if (target && target.currentHp > 0) {
      if (res.enemyDelayMs > 0) {
        target.attackChargeMs = Math.max(0, target.attackChargeMs - res.enemyDelayMs);
      }
      if (res.bonusDamage > 0) {
        this.dealDamageToEnemy(target, res.bonusDamage, leadDef.element, false, 'neutral', false);
      }
      if (res.statusApply) {
        if (res.statusApply === 'Guard') {
          this.applyStatus(lead.statuses, 'Guard', 2);
        } else {
          this.applyStatus(target.statuses, res.statusApply, 2);
        }
      }
      if (res.poiseBonus > 0 && this.isAetherModeEnabled()) {
        this.applyPoiseToEnemy(target, res.poiseBonus, false, false);
      }
    }

    return res.damageMult;
  }

  // ==================== MOVE EXECUTION, AETHER, POISE & TRAITS ====================

  private executeCompletedMoveCard(card: ActiveMoveCard): void {
    const now = performance.now();
    const elapsedMs = Math.max(250, now - (card.startedAt ?? now));
    const typos = card.typos;
    const typoChars = [...this.currentTypoChars];
    const wordWpm = this.recordCompletedWord(card.word, elapsedMs, typoChars);

    const completedSlot = card.slotIndex;
    const isSynergy = Boolean(card.isSynergy);
    const synergyCost = card.synergyCost;
    const synergyPartnerIdx = card.synergyPartnerIndex;
    const stickerId = card.stickerId;
    const move = card.move;
    const typedWord = card.word;

    this.lockTarget = null;
    this.currentTypoChars = [];
    this.postWordGraceUntil = now + POST_WORD_GRACE_MS;

    if (typos === 0) {
      soundManager.playComboChime(this.cleanWordStreak);
    }

    // Spend Aether if Synergy Card
    if (isSynergy && synergyCost) {
      const afterSpend = spendAether(this.aetherPool, synergyCost);
      if (afterSpend) {
        this.aetherPool = afterSpend;
      }
      this.synergiesCast += 1;
    }

    const lead = this.getLeadMember();
    const leadDef = this.getLeadMonsterDef();
    const target = this.getTargetEnemy();
    const targetSlot = this.enemySlots[target.slotIndex] ?? this.enemySlots[0];
    const leadSlot = this.squadSlots[0];

    const passiveMods = this.getPassiveMods();
    const stickerEval = evaluateMoveSticker(stickerId, typos);
    const isSigSkill =
      !isSynergy &&
      Boolean(leadDef.signatureSkill && leadDef.signatureSkill.moveId === move.id);
    const sigBonusPower = isSigSkill && move.power > 0 ? leadDef.signatureSkill!.bonusPower : 0;
    const totalPowerBoost = stickerEval.bonusPower + sigBonusPower;
    const moveWithSticker: MoveDefinition =
      totalPowerBoost > 0
        ? { ...move, power: move.power + totalPowerBoost }
        : move;

    const effectiveAtk = Math.round(lead.atk * (this.buffs.atkUpTurns > 0 ? 1.25 : 1.0));
    const effectiveEnemyDef = move.flags.includes('ignore_def_buffs')
      ? target.def
      : Math.max(1, Math.round(target.def * this.buffs.enemyDefMult));

    const flowFull = this.flow >= 100 && moveWithSticker.power > 0;
    const isSuperEffective =
      getElementMultiplier(moveWithSticker.element, target.element, moveWithSticker.flags) > 1.0;

    // Evaluate on_word_complete, on_clean_word, and on_synergy_cast across ALL 3 living squad members
    const traitCtx = this.getTraitContext();
    const triggerPayload = {
      word: typedWord,
      move: moveWithSticker,
      typos,
      wordWpm,
      rollingWpm: this.save.stats.rollingWpm,
      isSuperEffective,
      isFlowCrit: flowFull,
      isSynergy,
      cleanWordStreak: this.cleanWordStreak,
      cleanWordsInBattle: this.cleanWordsInBattle,
      wordsTypedInBattle: this.wordsTyped,
      targetStatuses: target.statuses.map((s) => s.type),
    };

    const wordAgg = evaluateTrigger('on_word_complete', traitCtx, triggerPayload);
    const cleanAgg =
      typos === 0 ? evaluateTrigger('on_clean_word', traitCtx, triggerPayload) : null;
    const synAgg = isSynergy
      ? evaluateTrigger('on_synergy_cast', traitCtx, triggerPayload)
      : null;

    // Evaluate Lead Glyphkin's unique Innate Passive Ability for offensive/casting triggers!
    const hpRatio = lead.monster.currentHp / Math.max(1, lead.monster.maxHp);
    const abInput: AbilityEvalInput = {
      move: moveWithSticker,
      typos,
      wordWpm,
      rollingWpm: this.save.stats.rollingWpm,
      hpRatio,
      isSuperEffective,
      isFlowCrit: flowFull,
      targetHasStatus: target.statuses.length > 0,
    };
    let abilityDamageMult = 1.0;
    if (leadDef.ability) {
      const t = leadDef.ability.trigger;
      if (
        t === 'on_clean_cast' ||
        t === 'on_fast_cast' ||
        t === 'on_low_hp' ||
        t === 'on_super_hit' ||
        t === 'on_status_hit' ||
        t === 'on_finisher'
      ) {
        abilityDamageMult = this.triggerLeadAbility(t, abInput, target);
      }
    }

    let totalExtraMult =
      this.buffs.nextAtkMult *
      passiveMods.shieldedDamageMult *
      stickerEval.damageMult *
      wordAgg.damageMult *
      (cleanAgg?.damageMult ?? 1.0) *
      (synAgg?.damageMult ?? 1.0) *
      abilityDamageMult;

    if (target.poise.isStaggered) {
      totalExtraMult *= passiveMods.staggerDamageMult;
    }

    const forceMaxSpeed = this.buffs.forceMaxSpeed;
    const critBonus =
      move.flags.includes('crit_15') && typos === 0 && this.cleanWordStreak >= 2;
    const lexidexRatio =
      saveStore.getCaughtCount(this.save) / Math.max(16, contentRegistry.listMonsters().length);

    const charmMods = this.getCharmMods();
    const dmgResult = calculateTypingDamage({
      level: lead.monster.level,
      move: moveWithSticker,
      attackerElement: leadDef.element,
      defenderElement: target.element,
      atk: effectiveAtk,
      def: effectiveEnemyDef,
      wordWpm,
      playerAvgWpm: this.save.stats.rollingWpm,
      typos,
      flowFull,
      extraMult: totalExtraMult,
      typedWord,
      elapsedMs,
      cleanWordStreak: this.cleanWordStreak,
      defenderHasStatus: target.statuses.length > 0,
      defenderTerraShielded: target.terraShielded,
      lexidexRatio,
      forceMaxSpeedMult: forceMaxSpeed,
      critBonus,
      speedMultMin: passiveMods.speedMultMin,
      speedMultMax: passiveMods.speedMultMax + charmMods.speedMultCapBonus,
    });

    // Consume offensive single-use buffs
    if (moveWithSticker.power > 0) {
      this.buffs.nextAtkMult = 1.0;
      this.buffs.forceMaxSpeed = false;
      if (this.buffs.atkUpTurns > 0) this.buffs.atkUpTurns -= 1;
    }

    // Flow consumption / gain
    const wasFlowFull = this.flow >= 100;
    if (flowFull) {
      this.flow = clamp(wordAgg.flowCritRefund, 0, 100);
      soundManager.playSfx('flow_crit', { gain: 0.95 });
      if (move.flowGain > 0) {
        this.flow = clamp(
          this.flow + Math.round(move.flowGain * 100) + charmMods.flowBonusPerCast,
          0,
          100
        );
      }
    } else {
      let flowDelta =
        Math.round(move.flowGain * 100) + stickerEval.flowBonus + charmMods.flowBonusPerCast;
      if (move.flags.includes('clean_bonus_flow') && typos === 0) flowDelta += 10;
      if (move.flags.includes('flow_surge_40')) flowDelta = Math.max(flowDelta, 40);
      this.flow = clamp(this.flow + flowDelta, 0, 100);
      if (!wasFlowFull && this.flow >= 100) {
        soundManager.playSfx('flow_ready', { gain: 0.9 });
      }
    }
    this.updateFlowShimmer();

    // Animate Lead lunge (and Partner assist lunge on Dual Synergy!)
    this.playSquadAttackLunge(this.activeSquadIndex);
    const partnerSlot =
      isSynergy && synergyPartnerIdx !== undefined && synergyPartnerIdx !== this.activeSquadIndex
        ? this.getSquadVisualSlotFor(synergyPartnerIdx)
        : null;
    if (isSynergy && synergyPartnerIdx !== undefined && synergyPartnerIdx !== this.activeSquadIndex) {
      this.playSquadAttackLunge(synergyPartnerIdx);
    }

    // Tactile card keyswitch depress + elemental projectile streak from Lead straight into target
    this.hud?.triggerCardFire(completedSlot);
    if (move.power > 0) {
      launchElementalProjectileTrail(
        this,
        leadSlot.x + 28,
        leadSlot.y - 78,
        targetSlot.x,
        targetSlot.y - 78,
        move.element
      );
    }

    // Play bespoke move-specific on-screen Attack VFX & ElevenLabs SFX!
    // When casting this monster's Unique Signature Skill, unleash its full Digimon/Pokémon Cut-In & Screen Spectacle!
    const partnerMember =
      synergyPartnerIdx !== undefined ? this.squad[synergyPartnerIdx] : undefined;
    const vfxRecipe = this.vfx?.playMoveVfx({
      scene: this,
      fromX: leadSlot.x + 28,
      fromY: leadSlot.y - 78,
      toX: targetSlot.x,
      toY: targetSlot.y - 78,
      move: moveWithSticker,
      isCrit: flowFull,
      isSuperEffective,
      isSynergy,
      shakeLevel: this.save.settings.screenShake ?? 'subtle',
      partnerFrom:
        partnerSlot && partnerMember
          ? { x: partnerSlot.x + 24, y: partnerSlot.y - 72, element: partnerMember.element }
          : undefined,
    });
    if (isSigSkill && leadDef.signatureSkill) {
      this.vfx?.playSignatureSkillCalloutVfx(
        leadSlot.x + 28,
        leadSlot.y - 78,
        targetSlot.x,
        targetSlot.y - 78,
        leadDef.signatureSkill,
        flowFull || isSuperEffective
      );
    }
    // Deduplicate camera shake & zoom tween: BattleVfxDirector.playMoveVfx already executes
    // the tailored camera shake + zoom punch; only fall back to applyTieredCameraJuice if no VFX ran!
    if (vfxRecipe) {
      soundManager.playSfx(vfxRecipe.sfx, { gain: flowFull || isSynergy ? 1.0 : 0.9 });
      if (vfxRecipe.hitStopMs > 0) {
        this.hitStopMs = Math.max(this.hitStopMs, vfxRecipe.hitStopMs);
      }
    } else if (move.power > 0) {
      const impactTier =
        flowFull || isSuperEffective || isSynergy
          ? 'super'
          : move.slot === 'Heavy Strike' || move.slot === 'Finisher'
            ? 'heavy'
            : 'quick';
      const tieredStop = applyTieredCameraJuice(
        this,
        impactTier,
        this.save.settings.screenShake ?? 'subtle',
        1
      );
      this.hitStopMs = Math.max(this.hitStopMs, tieredStop);
    }

    // Crisp floating speed/clean feedback above Lead monster on 0-typo words
    if (typos === 0 && wordWpm >= 18) {
      const cleanTag =
        this.cleanWordStreak >= 3
          ? `${Math.round(wordWpm)} WPM · ${this.cleanWordStreak}× STREAK!`
          : `${Math.round(wordWpm)} WPM · CLEAN!`;
      this.spawnFloatingText(leadSlot.x, leadSlot.y - 134, cleanTag, '#7ef7ff', 0.85);
    }

    let toastMsg = isSynergy
      ? `✦ ${this.synergyTitle?.toUpperCase() ?? 'DUAL SYNERGY'}!`
      : isSigSkill && leadDef.signatureSkill
        ? leadDef.signatureSkill.vfxCallout
        : '';
    let toastTone: ToastTone = isSynergy ? 'cyan' : isSigSkill ? 'gold' : 'ivory';

    // Deal primary damage + Poise
    let dealtPrimaryDamage = 0;
    if (dmgResult.damage > 0) {
      if (!vfxRecipe) soundManager.playElementHit(move.element);
      this.hitStopMs = Math.max(this.hitStopMs, HIT_STOP_MS);

      if (dmgResult.brokeTerraArmor) {
        target.terraShielded = false;
        this.redrawTerraArmor();
        this.spawnElementParticles(targetSlot.x, targetSlot.y - 74, 'Terra', 20);
        this.spawnFloatingText(targetSlot.x, targetSlot.y - 150, 'ARMOR BROKEN!', '#ffe078');
        toastMsg = 'TERRA ARMOR SHATTERED!';
        toastTone = 'gold';
      }

      const finalDamage = dmgResult.damage + wordAgg.bonusDamage + (cleanAgg?.bonusDamage ?? 0);
      dealtPrimaryDamage = finalDamage;
      this.recordMoveDamageTelemetry(moveWithSticker, finalDamage, flowFull, isSynergy);
      this.dealDamageToEnemy(
        target,
        finalDamage,
        move.element,
        flowFull,
        dmgResult.effectiveness,
        move.slot === 'Quick Jab'
      );

      // Update most recent wordTimeline entry with exact move & damage metadata
      const latestWord = this.wordTimeline[this.wordTimeline.length - 1];
      if (latestWord && latestWord.word === typedWord) {
        latestWord.moveId = moveWithSticker.id;
        latestWord.moveName = isSynergy
          ? this.synergyTitle || `${moveWithSticker.word.toUpperCase()} Synergy`
          : moveWithSticker.word.toUpperCase();
        latestWord.element = moveWithSticker.element;
        latestWord.damage = finalDamage;
        latestWord.isSynergy = isSynergy;
        latestWord.isCrit = flowFull;
      }

      // Abyssal Mirror Shadow Echo on Synergy Cast
      if (synAgg && synAgg.echoRatio > 0 && target.currentHp > 0) {
        const echoDmg = Math.max(1, Math.round(finalDamage * synAgg.echoRatio));
        this.dealDamageToEnemy(target, echoDmg, 'Gloom', false, 'neutral', false);
        this.spawnFloatingText(targetSlot.x + 20, targetSlot.y - 146, `ECHO -${echoDmg}`, '#c4adff');
      }

      if (flowFull && !toastMsg) {
        toastMsg = `FLOW CRIT! 1.5× (${finalDamage} DMG)`;
        toastTone = 'gold';
      } else if (!toastMsg && target.poise.isStaggered) {
        toastMsg = `STAGGER BURST! (${finalDamage} DMG)`;
        toastTone = 'gold';
      } else if (!toastMsg && dmgResult.effectiveness === 'super') {
        toastMsg = `SUPER EFFECTIVE! (${finalDamage} DMG)`;
        toastTone = 'emerald';
      } else if (!toastMsg && dmgResult.effectiveness === 'resisted') {
        toastMsg = 'RESISTED... TRY ANOTHER ELEMENT!';
        toastTone = 'cyan';
      }

      // Apply Poise damage if target survived
      if (target.currentHp > 0) {
        const basePoise =
          (move.poiseDamage ?? 1) +
          stickerEval.bonusPoise +
          passiveMods.shieldedPoiseBonus +
          wordAgg.bonusPoise +
          (cleanAgg?.bonusPoise ?? 0);
        const cleanHeavyBurst = typos === 0 && move.slot === 'Heavy Strike';
        this.applyPoiseToEnemy(target, basePoise, isSuperEffective, cleanHeavyBurst);
      }
    }

    // Track support/buff move usage in timeline even when power === 0
    if (dealtPrimaryDamage === 0) {
      const latestWord = this.wordTimeline[this.wordTimeline.length - 1];
      if (latestWord && latestWord.word === typedWord) {
        latestWord.moveId = moveWithSticker.id;
        latestWord.moveName = moveWithSticker.word.toUpperCase();
        latestWord.element = moveWithSticker.element;
        latestWord.isSynergy = isSynergy;
      }
    }

    // Generate Shared Elemental Aether (standard moves; +1 Wild on clean above rolling WPM)
    if (!isSynergy) {
      const baseGen = Math.max(0, move.aetherGen ?? 1);
      const genAmount = typos === 0 ? baseGen + stickerEval.bonusAether : Math.max(0, baseGen - 1);
      if (genAmount > 0) {
        const aetherEl: AetherElement =
          move.element === 'Universal' || move.element === 'Neutral'
            ? leadDef.element
            : move.element;
        this.grantAether(aetherEl, genAmount, leadSlot.x, leadSlot.y - 76);
      }
      if (typos === 0 && wordWpm >= this.save.stats.rollingWpm) {
        this.grantAether('Wild', 1, leadSlot.x, leadSlot.y - 96);
      }
    }

    // Apply unique Signature Skill bonus effects (burn burst, soak surge, volt chain, terra aegis, gloom drain, etc.)
    if (isSigSkill) {
      const sigBonus = evaluateSignatureSkillBonus(leadDef, move, dealtPrimaryDamage);
      if (sigBonus.triggered) {
        if (sigBonus.flowBonus > 0) {
          this.flow = clamp(this.flow + sigBonus.flowBonus, 0, 100);
          this.updateFlowShimmer();
        }
        if (sigBonus.shieldRatio > 0) {
          const shd = Math.max(4, Math.round(lead.monster.maxHp * sigBonus.shieldRatio));
          lead.shieldHp += shd;
          this.spawnFloatingText(leadSlot.x, leadSlot.y - 144, `+${shd} AEGIS`, '#7ef7ff', 1.0);
        }
        if (sigBonus.healAmount > 0 && lead.monster.currentHp > 0) {
          lead.monster.currentHp = Math.min(
            getEffectiveMaxHp(lead.monster),
            lead.monster.currentHp + sigBonus.healAmount
          );
          this.spawnFloatingText(leadSlot.x, leadSlot.y - 126, `+${sigBonus.healAmount} SIPHON`, '#c4adff', 1.0);
        }
        if (target.currentHp > 0) {
          if (sigBonus.bonusDamage > 0) {
            this.dealDamageToEnemy(target, sigBonus.bonusDamage, leadDef.element, false, 'neutral', false);
          }
          if (sigBonus.enemyDelayMs > 0) {
            target.attackChargeMs = Math.max(0, target.attackChargeMs - sigBonus.enemyDelayMs);
          }
          if (sigBonus.statusApply) {
            this.applyStatus(target.statuses, sigBonus.statusApply, 3);
          }
          if (sigBonus.poiseBonus > 0 && this.isAetherModeEnabled()) {
            this.applyPoiseToEnemy(target, sigBonus.poiseBonus, false, false);
          }
        }
      }
    }

    // Apply move effects, sticker status, & trait/relic aggregates
    const effectNote = this.applyMoveEffects(
      move,
      typos,
      dmgResult.damage,
      target,
      stickerEval.statusApply
    );
    if (effectNote && !toastMsg) {
      toastMsg = effectNote.message;
      toastTone = effectNote.tone;
    }

    this.applyAggregateToBattle(wordAgg, true);
    if (cleanAgg) this.applyAggregateToBattle(cleanAgg, true);
    if (synAgg) this.applyAggregateToBattle(synAgg, true, synergyPartnerIdx);

    if (toastMsg) {
      this.hud?.showToast(toastMsg, toastTone, 1450);
    }

    // Check enemy defeats
    if (this.checkAndHandleEnemyDefeats()) {
      return;
    }

    // Refresh completed card & Synergy slot
    if (completedSlot === 3) {
      this.cards.splice(3, 1);
    } else {
      this.refreshCard(completedSlot);
    }
    if (!wasFlowFull && this.flow >= 100 && completedSlot !== 2) {
      const leadMoves = contentRegistry.getMovesForMonster(lead.monster.monsterId, lead.monster.moves);
      if (leadMoves.some((m) => m.slot === 'Finisher')) {
        this.refreshCard(2);
      }
    }
    this.syncSynergyCard();

    if (this.isCatchAvailable()) {
      this.clearCaptureKeyCollision();
    }

    // Cozy Mode: calm turn progression on completed word (paused while Grand Verse Clash is active!)
    if (this.save.settings.cozyMode && !this.grandVerse?.active) {
      for (const enemy of this.enemies) {
        if (enemy.currentHp > 0 && enemy.poise.isStaggered) {
          const ticked = tickStagger(enemy.poise, 1.5);
          enemy.poise = ticked.poise;
        }
      }
      this.processStatusTick();
      if (this.checkAndHandleEnemyDefeats()) {
        return;
      }
      this.advanceCozyEnemyTurn();
    }

    this.syncHud();
  }

  private dealDamageToEnemy(
    enemy: BattleEnemyState,
    amount: number,
    element: ElementType | 'Universal' | 'Neutral',
    isCrit: boolean,
    effectiveness: 'super' | 'neutral' | 'resisted',
    allowQuickJabCatchMercy: boolean
  ): void {
    if (enemy.currentHp <= 0 || amount <= 0) return;
    const slot = this.enemySlots[enemy.slotIndex] ?? this.enemySlots[0];
    const threshold = this.getCatchThresholdFor(enemy);
    const wasAboveCatchWindow =
      this.canEnemyBeCaught(enemy) &&
      enemy.currentHp > Math.floor(enemy.maxHp * threshold);

    let nextHp = Math.max(0, enemy.currentHp - Math.max(1, Math.floor(amount)));
    if (allowQuickJabCatchMercy && wasAboveCatchWindow && nextHp === 0 && !isCrit) {
      nextHp = Math.max(1, Math.floor(enemy.maxHp * 0.22));
      this.hud?.showToast(
        `WEAKENED! TYPE "CATCH" TO BIND ${enemy.name.toUpperCase()}!`,
        'gold',
        1450
      );
    }
    this.totalDamageDealt += Math.max(1, Math.floor(amount));
    enemy.currentHp = nextHp;

    this.playEnemyHitReaction(enemy.slotIndex, isCrit || effectiveness === 'super');
    this.spawnElementParticles(slot.x, slot.y - 80, element, isCrit ? 22 : 14);

    const dmgColor = isCrit
      ? '#ffe052'
      : effectiveness === 'super'
        ? '#63f599'
        : effectiveness === 'resisted'
          ? '#b8c7d9'
          : '#ffffff';
    const dmgLabel = isCrit ? `CRIT -${amount}!` : effectiveness === 'super' ? `-${amount}!` : `-${amount}`;
    const popScale = isCrit ? 1.32 : effectiveness === 'super' ? 1.15 : effectiveness === 'resisted' ? 0.9 : 1.0;
    this.spawnFloatingText(slot.x, slot.y - 118, dmgLabel, dmgColor, popScale);

    // P2.A3 Scribe Master Boss Grand Verse Clash (once per Boss fight at <= 50% HP)
    const willTriggerGrandVerse =
      enemy.isBoss &&
      !this.grandVerseTriggered &&
      enemy.currentHp > 0 &&
      enemy.currentHp <= Math.ceil(enemy.maxHp * 0.5);

    // Mid-Battle Last-Ace Cut-In when a non-Grand-Verse Trainer's final Ace crosses <= 50% HP
    if (
      !willTriggerGrandVerse &&
      this.trainer &&
      this.trainerQueue.length === 0 &&
      enemy.currentHp > 0 &&
      enemy.currentHp <= Math.ceil(enemy.maxHp * 0.5)
    ) {
      this.cinematic?.triggerAceCutInIfNeeded(true);
    }

    if (willTriggerGrandVerse) {
      this.startGrandVerseClash(enemy);
    }
  }

  private resolveAccentHex(colorStr?: string, fallbackElement?: ElementType): number {
    if (colorStr && /^#[0-9a-fA-F]{6}$/.test(colorStr)) {
      return Number.parseInt(colorStr.slice(1), 16);
    }
    const colors = fallbackElement ? ELEMENT_PARTICLE_COLORS[fallbackElement] : undefined;
    return colors?.[0] ?? 0xffd866;
  }

  private redrawGrandVerseClashBeam(): void {
    if (!this.grandVerseGraphics || !this.grandVerse?.active) return;
    const g = this.grandVerseGraphics;
    g.clear();

    const gv = this.grandVerse;
    const boss = this.enemies[gv.bossSlotIndex] ?? this.getTargetEnemy();
    const leadSlot = this.squadSlots[0];
    const bossSlot = this.enemySlots[boss?.slotIndex ?? 0] ?? this.enemySlots[0];
    if (!leadSlot || !bossSlot) return;

    const px = leadSlot.x + 36;
    const py = leadSlot.y - 78;
    const bx = bossSlot.x - 36;
    const by = bossSlot.y - 78;

    const progress = getGrandVerseProgress(gv.phrase, gv.typed.length).progressRatio;
    const clashT = clamp(0.24 + progress * 0.68, 0.24, 0.92);
    const cx = px + (bx - px) * clashT;
    const cy = py + (by - py) * clashT - 8 + Math.sin(this.grandVersePulse * 1.4) * 3;
    const pulse = 0.85 + Math.sin(this.grandVersePulse * 2.1) * 0.15;

    const bossColor = this.resolveAccentHex(gv.bossAccentColor, boss?.element);

    // Player radiant emerald-cyan stream pushing right
    g.lineStyle(12 + progress * 8, 0x36f082, 0.28 * pulse);
    g.lineBetween(px, py, cx, cy);
    g.lineStyle(5 + progress * 4, 0x7ef7ff, 0.88);
    g.lineBetween(px, py, cx, cy);
    g.lineStyle(2.5, 0xffffff, 0.96);
    g.lineBetween(px, py, cx, cy);

    // Boss opposing surge pushing left
    g.lineStyle(11, bossColor, 0.34 * pulse);
    g.lineBetween(bx, by, cx, cy);
    g.lineStyle(4.5, 0xffe066, 0.82);
    g.lineBetween(bx, by, cx, cy);

    // Crackling center clash orb that grows as player approaches 100%
    const coreRad = (14 + progress * 14) * pulse;
    g.fillStyle(0xffe066, 0.26);
    g.fillCircle(cx, cy, coreRad * 1.65);
    g.fillStyle(0x7ef7ff, 0.55);
    g.fillCircle(cx, cy, coreRad);
    g.fillStyle(0xffffff, 0.96);
    g.fillCircle(cx, cy, coreRad * 0.48);
    g.lineStyle(3, 0xffe066, 0.95);
    g.strokeCircle(cx, cy, coreRad * 1.28);
  }

  private startGrandVerseClash(boss: BattleEnemyState): void {
    this.grandVerseTriggered = true;
    this.closeBattleActionPicker();
    this.cinematic?.dismissAceCutIn(true);

    if (this.parry?.active) {
      this.parry = null;
    }
    if (this.lockTarget) {
      this.unlockCurrentTarget();
    }

    const bossAccentColor = this.trainer?.accentColor ?? '#ffd866';
    const bossPortraitPath = this.trainer
      ? resolveTrainerLpcPortrait(this.trainer)
      : `./assets/icons/${encodeURIComponent(boss.monsterId)}.webp`;

    this.grandVerse = createGrandVerseState({
      biomeId: this.biomeId,
      bossSlotIndex: boss.slotIndex,
      bossName: this.trainer?.name ?? boss.name,
      bossMonsterName: boss.name,
      bossAccentColor,
      bossPortraitPath,
      bossQuote: this.trainer?.acePhaseQuote,
      rollingWpm: this.getEffectiveWpm(),
      tempoScale: this.save.settings.tempoScale,
      cozyMode: this.save.settings.cozyMode,
      nowMs: performance.now(),
    });
    this.grandVersePulse = 0;
    this.currentTypoChars = [];
    this.consecutiveCharTypos = 0;
    this.lastKeyProgressAtMs = performance.now();
    this.postWordGraceUntil = performance.now() + 180;

    // Distinct dramatic clash audio & subtle cinematic camera focus (never the parry alarm!)
    this.safeAudioHook('setBattleDucking', true);
    this.safeAudioHook('setFlowShimmer', true);
    void soundManager.playSfx('flow_ready', { gain: 0.95 });
    void soundManager.playSfx('vs_shutter_slam', { gain: 0.65 });

    const leadSlot = this.squadSlots[0] ?? { x: 390, y: 515 };
    const bossSlot = this.enemySlots[boss.slotIndex] ?? this.enemySlots[0] ?? { x: 915, y: 520 };
    const accentHex = this.resolveAccentHex(bossAccentColor, boss.element);
    this.vfx?.playGrandVerseStartVfx(leadSlot.x + 28, leadSlot.y - 78, bossSlot.x, bossSlot.y - 78, accentHex);

    this.redrawGrandVerseClashBeam();
    this.syncHud();
  }

  private handleGrandVerseKey(key: string): void {
    const gv = this.grandVerse;
    if (!gv || !gv.active) return;
    const expected = gv.phrase[gv.typed.length];
    if (!expected) return;

    const lead = this.getLeadMember();
    const boss = this.enemies[gv.bossSlotIndex] ?? this.getTargetEnemy();
    const leadSlot = this.squadSlots[0] ?? { x: 390, y: 515 };
    const bossSlot = this.enemySlots[boss?.slotIndex ?? 0] ?? this.enemySlots[0] ?? { x: 915, y: 520 };
    const accentHex = this.resolveAccentHex(gv.bossAccentColor, boss?.element);

    if (matchesGrandVerseChar(key, expected)) {
      this.totalKeystrokes += 1;
      const typedIdx = gv.typed.length;
      gv.typed += expected;
      this.keystrokeCombo += 1;
      this.consecutiveCharTypos = 0;
      this.lastKeyProgressAtMs = performance.now();

      const progress = getGrandVerseProgress(gv.phrase, gv.typed.length);
      const completedWord =
        expected !== ' ' &&
        (gv.typed.length >= gv.phrase.length || gv.phrase[gv.typed.length] === ' ');
      const wordCharIdx = gv.typed.length - (gv.typed.lastIndexOf(' ') + 1);

      soundManager.playKeyThock(this.keystrokeCombo);
      soundManager.playPentatonicKeystroke(
        Math.max(0, wordCharIdx - 1),
        completedWord || expected === ' ',
        expected === ' ' ? 'Volt' : lead.element
      );
      this.hud?.triggerGrandVerseLetterPop(typedIdx);

      if (completedWord) {
        soundManager.playComboChime(progress.currentWordIndex + 2);
        this.hud?.triggerGrandVerseWordPulse();
      }

      this.vfx?.playGrandVerseKeystrokePulse(
        leadSlot.x + 28,
        leadSlot.y - 78,
        bossSlot.x,
        bossSlot.y - 78,
        progress.progressRatio,
        completedWord,
        accentHex
      );

      if (gv.typed.length >= gv.phrase.length) {
        this.resolveGrandVerseSuccess();
        return;
      }
    } else {
      // Brief inertia guard on char 0 so a trailing stroke from the move that triggered Grand Verse never buzzes
      if (gv.typed.length === 0 && performance.now() < this.postWordGraceUntil) {
        return;
      }
      this.totalKeystrokes += 1;
      gv.typos += 1;
      this.totalTypos += 1;
      this.keystrokeCombo = 0;
      this.consecutiveCharTypos += 1;
      if (expected !== ' ') {
        this.currentTypoChars.push(expected.toLowerCase());
      }
      soundManager.playTypoThud();
      this.hud?.triggerGrandVerseShake();
    }
    this.syncHud();
  }

  private resolveGrandVerseSuccess(): void {
    const gv = this.grandVerse;
    if (!gv) return;
    const boss = this.enemies[gv.bossSlotIndex] ?? this.getTargetEnemy();
    const lead = this.getLeadMember();
    const leadSlot = this.squadSlots[0] ?? { x: 390, y: 515 };
    const bossSlot = this.enemySlots[boss?.slotIndex ?? 0] ?? this.enemySlots[0] ?? { x: 915, y: 520 };
    const accentHex = this.resolveAccentHex(gv.bossAccentColor, boss?.element);
    const elapsedMs = Math.max(400, performance.now() - gv.startedAt);
    const burstDmg = Math.max(8, Math.round((boss?.maxHp ?? 60) * 0.18));

    this.recordCompletedWord(gv.phrase, elapsedMs, [...this.currentTypoChars], {
      moveName: 'GRAND VERSE',
      element: 'Universal',
      damage: burstDmg,
      isCrit: true,
    });

    this.grandVerse = null;
    this.grandVerseGraphics?.clear();
    this.currentTypoChars = [];
    this.consecutiveCharTypos = 0;
    this.lastKeyProgressAtMs = performance.now();
    this.postWordGraceUntil = performance.now() + POST_WORD_GRACE_MS;

    this.safeAudioHook('setBattleDucking', false);
    const wasFlowFull = this.flow >= 100;
    this.flow = 100;
    this.updateFlowShimmer();

    if (this.cameras?.main) {
      this.tweens.killTweensOf(this.cameras.main);
      this.cameras.main.setZoom(1.0);
    }

    // Climactic Grand Lexicon Beam + Boss Stance Shatter VFX & Hitstop!
    this.playSquadAttackLunge(this.activeSquadIndex);
    this.vfx?.playGrandVerseShatterVfx(
      leadSlot.x + 28,
      leadSlot.y - 78,
      bossSlot.x,
      bossSlot.y - 78,
      accentHex
    );
    void soundManager.playSfx('vfx_synergy_beam', { gain: 0.95 });
    void soundManager.playSfx('flow_crit', { gain: 1.0 });
    this.hitStopMs = Math.max(this.hitStopMs, 100);

    this.spawnFloatingText(leadSlot.x, leadSlot.y - 142, '✦ +100% FLOW!', '#ffe066', 1.2);
    this.spawnFloatingText(bossSlot.x, bossSlot.y - 152, 'GRAND VERSE SHATTER!', '#7ef7ff', 1.28);

    if (boss && boss.currentHp > 0) {
      boss.attackChargeMs = 0;
      boss.stunMs = Math.max(boss.stunMs, 2500);
      this.dealDamageToEnemy(boss, burstDmg, 'Universal', true, 'super', false);
      if (boss.currentHp > 0 && this.isAetherModeEnabled()) {
        this.applyPoiseToEnemy(boss, 2, true, true);
        this.grantAether('Wild', 2, leadSlot.x, leadSlot.y - 84);
      }
    }

    // Immediately upgrade Slot 2 card into the Lead's Signature Finisher now that Flow = 100%!
    if (!wasFlowFull) {
      const leadMoves = contentRegistry.getMovesForMonster(lead.monster.monsterId, lead.monster.moves);
      if (leadMoves.some((m) => m.slot === 'Finisher')) {
        this.refreshCard(2);
      }
    }

    this.hud?.showToast(
      '✦ GRAND VERSE SHATTER! BOSS STUNNED + 100% FLOW READY! ✦',
      'gold',
      2200
    );
    this.syncSynergyCard();
    if (this.checkAndHandleEnemyDefeats()) return;
    this.syncHud();
  }

  private resolveGrandVerseExpired(): void {
    const gv = this.grandVerse;
    const boss = gv ? this.enemies[gv.bossSlotIndex] ?? this.getTargetEnemy() : null;
    this.grandVerse = null;
    this.grandVerseGraphics?.clear();
    this.currentTypoChars = [];
    this.consecutiveCharTypos = 0;
    this.lastKeyProgressAtMs = performance.now();

    this.safeAudioHook('setBattleDucking', false);
    this.updateFlowShimmer();
    if (this.cameras?.main) {
      this.tweens.add({
        targets: this.cameras.main,
        zoom: 1.0,
        duration: 220,
        ease: 'Cubic.easeOut',
      });
    }

    // Give a brief grace window before the Boss strikes after the overlay closes
    if (boss && boss.currentHp > 0 && boss.attackIntervalMs > 0) {
      boss.attackChargeMs = Math.min(boss.attackChargeMs, Math.round(boss.attackIntervalMs * 0.4));
    }

    soundManager.playParryMiss();
    this.hud?.showToast('GRAND VERSE TIMED OUT — RESUME COMBAT!', 'crimson', 1550);
    this.syncHud();
  }

  private applyPoiseToEnemy(
    enemy: BattleEnemyState,
    baseAmount: number,
    isSuperEffective: boolean,
    cleanHeavyBurst: boolean
  ): void {
    if (enemy.currentHp <= 0) return;

    // Option B Mode-Split: Story Campaign keeps streamlined Flow combat (bonus trait poise nudges enemy ATB bar)
    if (!this.isAetherModeEnabled()) {
      if (baseAmount > 1) {
        enemy.attackChargeMs = Math.max(0, enemy.attackChargeMs - 250);
      }
      return;
    }

    if (enemy.poise.isStaggered) return;
    const res = applyPoiseDamage(
      enemy.poise,
      baseAmount,
      isSuperEffective,
      cleanHeavyBurst,
      DEFAULT_STAGGER_DURATION_SEC
    );
    enemy.poise = res.poise;
    if (res.cracked <= 0) return;

    const slot = this.enemySlots[enemy.slotIndex] ?? this.enemySlots[0];
    const crackAgg = evaluateTrigger('on_poise_crack', this.getTraitContext(), {
      targetStatuses: enemy.statuses.map((s) => s.type),
    });
    if (crackAgg.bonusDamage > 0 && enemy.currentHp > 0) {
      this.dealDamageToEnemy(enemy, crackAgg.bonusDamage, 'Neutral', false, 'neutral', false);
    }
    this.applyAggregateToBattle(crackAgg, true);

    if (res.triggeredStagger) {
      this.staggersTriggered += 1;
      this.save.stats.staggersTriggered = (this.save.stats.staggersTriggered ?? 0) + 1;
      enemy.attackChargeMs = 0;

      if (this.parry?.active && this.parry.attackerIndex === enemy.slotIndex) {
        this.parry = null;
        if (this.lockTarget?.kind === 'parry') this.lockTarget = null;
        this.safeAudioHook('setBattleDucking', false);
      }

      this.playStaggerBreakSfx();
      const staggerStop = applyTieredCameraJuice(
        this,
        'stagger',
        this.save.settings.screenShake ?? 'subtle',
        1
      );
      this.hitStopMs = Math.max(this.hitStopMs, staggerStop);
      this.spawnElementParticles(slot.x, slot.y - 82, 'Wild', 22);
      this.spawnFloatingText(slot.x, slot.y - 146, '⚡ STAGGER BREAK! 1.5× DMG!', '#ffe052', 1.28);

      emitMilestone('stagger_break', {
        enemyId: enemy.monsterId,
        enemyName: enemy.name,
        actIndex: this.initPayload.actIndex ?? 1,
      });

      const stagAgg = evaluateTrigger('on_stagger_break', this.getTraitContext(), {
        targetStatuses: enemy.statuses.map((s) => s.type),
      });
      if (stagAgg.extendStaggerSec > 0) {
        enemy.poise.staggerRemainingSec += stagAgg.extendStaggerSec;
      }
      if (
        stagAgg.staggerBurnBurstRatio > 0 &&
        this.hasStatus(enemy.statuses, 'Burn') &&
        enemy.currentHp > 0
      ) {
        const burstDmg = Math.max(5, Math.round(enemy.maxHp * stagAgg.staggerBurnBurstRatio));
        this.dealDamageToEnemy(enemy, burstDmg, 'Ember', true, 'super', false);
        this.spawnFloatingText(slot.x, slot.y - 168, `IGNITE DETONATE -${burstDmg}!`, '#ff964f', 1.15);
      }
      this.applyAggregateToBattle(stagAgg, true);
    }
  }

  private grantAether(
    element: AetherElement,
    amount: number,
    fromX?: number,
    fromY?: number
  ): void {
    const safeAmt = Math.floor(amount);
    if (safeAmt <= 0) return;

    // Option B Mode-Split: in Story Campaign, convert trait-granted Aether into +5% Flow per pip
    if (!this.isAetherModeEnabled()) {
      const wasFull = this.flow >= 100;
      this.flow = clamp(this.flow + safeAmt * 5, 0, 100);
      if (!wasFull && this.flow >= 100) soundManager.playSfx('flow_ready');
      this.updateFlowShimmer();
      return;
    }

    const beforeTotal = this.aetherGainTotals[element] ?? 0;
    const afterTotal = beforeTotal + safeAmt;
    this.aetherGainTotals[element] = afterTotal;
    this.aetherPool = addAether(this.aetherPool, element, safeAmt);

    if (fromX !== undefined && fromY !== undefined) {
      this.spawnAetherOrb(fromX, fromY, element);
    }
    soundManager.playSfx('aether_pip', { rate: element === 'Wild' ? 1.15 : 1.0, gain: 0.72 });

    const gainAgg = evaluateTrigger('on_aether_gain', this.getTraitContext(), {
      aetherElement: element,
      aetherGainedAmount: safeAmt,
      aetherGainedTotalBefore: beforeTotal,
      aetherGainedTotalAfter: afterTotal,
    });
    if (gainAgg.flowBonus > 0) {
      const wasFull = this.flow >= 100;
      this.flow = clamp(this.flow + gainAgg.flowBonus, 0, 100);
      if (!wasFull && this.flow >= 100) soundManager.playSfx('flow_ready');
      this.updateFlowShimmer();
    }
    if (gainAgg.aoeDamage > 0) {
      this.dealAoeDamageToEnemies(gainAgg.aoeDamage, 'Tide');
    }
  }

  private applyAggregateToBattle(
    agg: TriggerEffectAggregate,
    allowSecondaryDamage: boolean,
    synergyPartnerIdx?: number
  ): void {
    const lead = this.getLeadMember();
    const leadSlot = this.squadSlots[0];
    const target = this.getTargetEnemy();

    // Aether gains
    for (const [el, amt] of Object.entries(agg.aetherGains)) {
      if (typeof amt === 'number' && amt > 0) {
        this.grantAether(el as AetherElement, amt, leadSlot.x, leadSlot.y - 84);
      }
    }

    // Flow
    if (agg.setFlowFull) {
      this.flow = 100;
      soundManager.playSfx('flow_ready');
      this.updateFlowShimmer();
    } else if (agg.flowBonus > 0) {
      const wasFull = this.flow >= 100;
      this.flow = clamp(this.flow + agg.flowBonus, 0, 100);
      if (!wasFull && this.flow >= 100) soundManager.playSfx('flow_ready');
      this.updateFlowShimmer();
    }

    // Next word multiplier
    if (agg.nextWordMult > 1.0) {
      this.buffs.nextAtkMult = Math.max(this.buffs.nextAtkMult, agg.nextWordMult);
    }

    // Shields
    if (agg.shieldLeadRatio > 0) {
      const gain = Math.max(3, Math.round(lead.monster.maxHp * agg.shieldLeadRatio));
      lead.shieldHp += gain;
      this.spawnFloatingText(leadSlot.x, leadSlot.y - 135, `+${gain} SHIELD`, '#6ceeff');
    }
    if (agg.shieldSquadRatio > 0) {
      for (const m of this.squad) {
        if (m.monster.currentHp <= 0) continue;
        m.shieldHp += Math.max(3, Math.round(m.monster.maxHp * agg.shieldSquadRatio));
      }
    }

    // Heals & Ink Blot cleanses
    if (agg.healLeadRatio > 0 && lead.monster.currentHp > 0) {
      const heal = Math.max(1, Math.round(lead.monster.maxHp * agg.healLeadRatio));
      lead.monster.currentHp = Math.min(getEffectiveMaxHp(lead.monster), lead.monster.currentHp + heal);
      this.spawnFloatingText(leadSlot.x, leadSlot.y - 122, `+${heal} HP`, '#5ef59b');
    }
    if (agg.drainRatio > 0 && lead.monster.currentHp > 0) {
      const heal = Math.max(1, Math.round(lead.monster.maxHp * agg.drainRatio));
      lead.monster.currentHp = Math.min(getEffectiveMaxHp(lead.monster), lead.monster.currentHp + heal);
      this.spawnFloatingText(leadSlot.x, leadSlot.y - 122, `+${heal} HP`, '#c4adff');
    }
    if (agg.healLowestRatio > 0) {
      const living = this.squad.filter((m) => m.monster.currentHp > 0);
      living.sort(
        (a, b) =>
          a.monster.currentHp / Math.max(1, a.monster.maxHp) -
          b.monster.currentHp / Math.max(1, b.monster.maxHp)
      );
      const lowest = living[0];
      if (lowest) {
        const heal = Math.max(1, Math.round(lowest.monster.maxHp * agg.healLowestRatio));
        lowest.monster.currentHp = Math.min(
          getEffectiveMaxHp(lowest.monster),
          lowest.monster.currentHp + heal
        );
      }
    }
    if (agg.healSquadRatio > 0) {
      for (const m of this.squad) {
        if (m.monster.currentHp <= 0) continue;
        const heal = Math.max(1, Math.round(m.monster.maxHp * agg.healSquadRatio));
        m.monster.currentHp = Math.min(getEffectiveMaxHp(m.monster), m.monster.currentHp + heal);
      }
    }
    if (agg.healCastersRatio > 0) {
      const casterIdxs = new Set<number>([this.activeSquadIndex]);
      if (synergyPartnerIdx !== undefined) casterIdxs.add(synergyPartnerIdx);
      for (const idx of casterIdxs) {
        const m = this.squad[idx];
        if (!m || m.monster.currentHp <= 0) continue;
        const heal = Math.max(1, Math.round(m.monster.maxHp * agg.healCastersRatio));
        m.monster.currentHp = Math.min(getEffectiveMaxHp(m.monster), m.monster.currentHp + heal);
      }
    }
    if (agg.cleanseBlotRatio > 0) {
      const res = cleanseInkBlot(lead.monster, agg.cleanseBlotRatio);
      lead.inkBlot.corruptedHp = res.totalBlot;
    }
    if (agg.cleanseSquadBlotRatio > 0) {
      for (const m of this.squad) {
        const res = cleanseInkBlot(m.monster, agg.cleanseSquadBlotRatio);
        m.inkBlot.corruptedHp = res.totalBlot;
      }
    }
    if (agg.cleanseStatuses) {
      for (const m of this.squad) {
        m.statuses = m.statuses.filter((s) => s.type === 'Guard');
      }
    }

    // Enemy delays, pushbacks, statuses, and AoE/Arc/Pulse damage
    if (agg.pushBackSec > 0 && target && target.currentHp > 0) {
      target.attackChargeMs = Math.max(0, target.attackChargeMs - Math.round(agg.pushBackSec * 1000));
    }
    if (agg.delayAllSec > 0) {
      const ms = Math.round(agg.delayAllSec * 1000);
      for (const e of this.enemies) {
        if (e.currentHp > 0) e.attackChargeMs = Math.max(0, e.attackChargeMs - ms);
      }
    }
    if (agg.extendBurnTicks > 0 && target && target.currentHp > 0) {
      const burn = target.statuses.find((s) => s.type === 'Burn');
      if (burn) burn.remainingTicks += agg.extendBurnTicks;
    }
    if (agg.applyAllStatus) {
      for (const e of this.enemies) {
        if (e.currentHp <= 0) continue;
        this.applyStatus(e.statuses, agg.applyAllStatus, 3);
      }
    }
    if (agg.aoePoise > 0) {
      for (const e of this.enemies) {
        if (e.currentHp > 0) this.applyPoiseToEnemy(e, agg.aoePoise, false, false);
      }
    }

    if (allowSecondaryDamage) {
      if (agg.aoeDamage > 0) {
        this.dealAoeDamageToEnemies(agg.aoeDamage, 'Neutral');
      }
      if (agg.arcDamage > 0) {
        const secondary =
          this.enemies.find((e) => e.currentHp > 0 && e.slotIndex !== target.slotIndex) ?? target;
        if (secondary && secondary.currentHp > 0) {
          this.dealDamageToEnemy(secondary, agg.arcDamage, agg.arcElement, false, 'neutral', false);
        }
      }
      if (agg.pulseDamage > 0 && target && target.currentHp > 0) {
        this.dealDamageToEnemy(target, agg.pulseDamage, 'Neutral', false, 'neutral', false);
        if (agg.pulsePoise > 0 && target.currentHp > 0) {
          this.applyPoiseToEnemy(target, agg.pulsePoise, false, false);
        }
      }
    }
  }

  private dealAoeDamageToEnemies(
    amount: number,
    element: ElementType | 'Universal' | 'Neutral'
  ): void {
    for (const enemy of this.enemies) {
      if (enemy.currentHp <= 0) continue;
      this.dealDamageToEnemy(enemy, amount, element, false, 'neutral', false);
    }
  }

  private advanceCozyEnemyTurn(): void {
    if (this.parry?.active || this.grandVerse?.active) return;
    const readyEnemy = this.enemies.find(
      (e) => e.currentHp > 0 && !e.poise.isStaggered && e.stunMs <= 0
    );
    if (!readyEnemy) {
      for (const e of this.enemies) {
        if (e.stunMs > 0) e.stunMs = 0;
      }
      return;
    }
    this.cozyTurnCounter += 1;
    if (this.cozyTurnCounter % 2 === 0) {
      readyEnemy.attackChargeMs = 0;
      this.triggerEnemyParryTelegraph(readyEnemy.slotIndex);
    } else {
      readyEnemy.attackChargeMs = Math.round(readyEnemy.attackIntervalMs * 0.55);
    }
  }

  private applyMoveEffects(
    move: MoveDefinition,
    typos: number,
    damageDealt: number,
    target: BattleEnemyState,
    stickerStatus: Exclude<StatusEffect, 'None'> | null
  ): { message: string; tone: ToastTone } | null {
    const flags = move.flags ?? [];
    const lead = this.getLeadMember();
    const leadSlot = this.squadSlots[0];
    const targetSlot = this.enemySlots[target.slotIndex] ?? this.enemySlots[0];
    let note: { message: string; tone: ToastTone } | null = null;

    const statusesToApply: Array<Exclude<StatusEffect, 'None'>> = [];
    if (move.status !== 'None') {
      const guaranteed = flags.includes('guaranteed_status') || move.slot === 'Skill';
      let apply = guaranteed;
      if (flags.includes('burn_chance_15')) apply = Math.random() < 0.15;
      if (flags.includes('burn_chance_25')) apply = Math.random() < 0.25;
      if (apply) statusesToApply.push(move.status);
    }
    if (stickerStatus && !statusesToApply.includes(stickerStatus)) {
      statusesToApply.push(stickerStatus);
    }

    for (const st of statusesToApply) {
      if (st === 'Guard') {
        this.applyStatus(lead.statuses, 'Guard', 2);
        soundManager.playSfx('status_guard');
        this.spawnFloatingText(leadSlot.x, leadSlot.y - 125, 'GUARD +35% DEF', '#7ee38c');
        note = { message: 'GUARD ACTIVE (+35% DEF FOR 2 HITS)!', tone: 'emerald' };
      } else if (st === 'Jolt') {
        target.attackChargeMs = Math.max(0, target.attackChargeMs - 1500);
        this.applyStatus(target.statuses, 'Jolt', 1);
        soundManager.playSfx('status_jolt');
        this.spawnFloatingText(targetSlot.x, targetSlot.y - 148, 'JOLT -1.5s!', '#ffe04d');
        note = { message: 'JOLTED! ENEMY BAR PUSHED BACK 1.5s!', tone: 'gold' };
      } else {
        this.applyStatus(target.statuses, st, 3);
        const sfxMap: Record<string, 'status_burn' | 'status_soak' | 'status_mist'> = {
          Burn: 'status_burn',
          Soak: 'status_soak',
          Mist: 'status_mist',
        };
        const sfx = sfxMap[st];
        if (sfx) soundManager.playSfx(sfx);
        note = {
          message:
            st === 'Burn'
              ? `${target.name.toUpperCase()} IS BURNED!`
              : st === 'Soak'
                ? 'SOAKED! ENEMY SLOWED -20%!'
                : 'MIST! ENEMY SLOWED -15%!',
          tone: st === 'Burn' ? 'gold' : st === 'Soak' ? 'cyan' : 'violet',
        };
      }

      // Fire on_status_apply across all 3 squad members
      const stAgg = evaluateTrigger('on_status_apply', this.getTraitContext(), {
        appliedStatus: st,
        targetStatuses: target.statuses.map((s) => s.type),
      });
      if (stAgg.bonusDamage > 0 && target.currentHp > 0) {
        this.dealDamageToEnemy(target, stAgg.bonusDamage, 'Ember', false, 'neutral', false);
      }
      if (stAgg.bonusPoise > 0 && target.currentHp > 0) {
        this.applyPoiseToEnemy(target, stAgg.bonusPoise, false, false);
      }
      this.applyAggregateToBattle(stAgg, true);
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
        target.attackChargeMs = Math.max(0, target.attackChargeMs - ms);
        note = note ?? { message: `PUSHED ENEMY BACK ${(ms / 1000).toFixed(1)}s!`, tone: 'cyan' };
      }
    }
    if (flags.includes('slow_bar_10')) {
      target.attackChargeMs = Math.max(0, target.attackChargeMs - target.attackIntervalMs * 0.1);
    }
    if (flags.includes('shake_enemy_bar')) {
      target.attackChargeMs = Math.max(0, target.attackChargeMs - 900);
    }
    if (flags.includes('stun_2000') || flags.includes('freeze_2000')) {
      target.stunMs = Math.max(target.stunMs, 2000);
      note = { message: 'ENEMY FROZEN FOR 2.0s!', tone: 'cyan' };
    } else if (flags.includes('stun_1000')) {
      target.stunMs = Math.max(target.stunMs, 1000);
    } else if (flags.includes('stun_500')) {
      target.stunMs = Math.max(target.stunMs, 500);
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
    if (flags.includes('self_def_up_10')) this.buffs.defUpTurns = 1;
    if (flags.includes('self_spd_up_20')) this.buffs.spdUpTurns = 2;
    if (flags.includes('absorb_20')) this.buffs.absorbRatio = Math.max(this.buffs.absorbRatio, 0.2);
    if (flags.includes('halve_next_hit')) this.buffs.absorbRatio = Math.max(this.buffs.absorbRatio, 0.5);
    if (flags.includes('reflect_25')) this.buffs.reflectRatio = Math.max(this.buffs.reflectRatio, 0.25);
    if (flags.includes('shield_10')) {
      lead.shieldHp += Math.max(4, Math.round(lead.monster.maxHp * 0.1));
    }
    if (flags.includes('clean_evade_next') && typos === 0) {
      this.buffs.evadeNext = true;
      note = { message: 'PHANTOM STEP! NEXT HIT EVADED!', tone: 'violet' };
    }

    let healAmount = 0;
    if (flags.includes('heal_30')) healAmount += Math.round(lead.monster.maxHp * 0.3);
    if (flags.includes('heal_20')) healAmount += Math.round(lead.monster.maxHp * 0.2);
    if (flags.includes('heal_on_hit_25')) healAmount += Math.round(lead.monster.maxHp * 0.25);
    if (flags.includes('clean_heal_15') && typos === 0) {
      healAmount += Math.round(lead.monster.maxHp * 0.15);
    }
    if (flags.includes('lifesteal_25') && damageDealt > 0) {
      healAmount += Math.max(1, Math.round(damageDealt * 0.25));
    }
    if (healAmount > 0) {
      lead.monster.currentHp = Math.min(
        getEffectiveMaxHp(lead.monster),
        lead.monster.currentHp + healAmount
      );
      this.spawnFloatingText(leadSlot.x, leadSlot.y - 125, `+${healAmount} HP`, '#5ef59b');
      note = note ?? { message: `RESTORED +${healAmount} HP!`, tone: 'emerald' };
    }

    if (flags.includes('cleanse_all')) {
      lead.statuses = lead.statuses.filter((s) => s.type === 'Guard');
      note = { message: 'STATUSES CLEANSED!', tone: 'emerald' };
    } else if (flags.includes('clean_cleanse_1') && typos === 0) {
      const idx = lead.statuses.findIndex((s) => s.type !== 'Guard');
      if (idx >= 0) lead.statuses.splice(idx, 1);
    }
    if (flags.includes('enemy_def_down_10')) {
      this.buffs.enemyDefMult = Math.max(0.7, this.buffs.enemyDefMult * 0.9);
    }
    if (flags.includes('enemy_atk_down_15')) {
      this.buffs.enemyAtkMult = Math.max(0.7, this.buffs.enemyAtkMult * 0.85);
    }
    if (flags.includes('enemy_spd_down_10')) {
      this.buffs.enemySpdMult = Math.max(0.7, this.buffs.enemySpdMult * 0.9);
      this.recomputeEnemyIntervals();
    }
    if (flags.includes('enemy_spd_down_15')) {
      this.buffs.enemySpdMult = Math.max(0.65, this.buffs.enemySpdMult * 0.85);
      this.recomputeEnemyIntervals();
    }
    if (flags.includes('brief_blind')) {
      this.applyStatus(target.statuses, 'Mist', 1);
    }

    return note;
  }

  private checkAndHandleEnemyDefeats(): boolean {
    let anyDefeatedNow = false;
    for (let i = 0; i < this.enemies.length; i++) {
      const enemy = this.enemies[i];
      const sprite = this.enemySprites[i];
      if (enemy.currentHp <= 0 && sprite && sprite.active && sprite.alpha > 0.05) {
        anyDefeatedNow = true;
        const tween = this.enemyIdleTweens[i];
        if (tween) {
          tween.stop();
          this.enemyIdleTweens[i] = null;
        }
        this.setSpritePose(sprite, 'hit');
        const koSlot = this.enemySlots[i] ?? this.enemySlots[0];
        this.vfx?.playKoFinishVfx(koSlot.x, koSlot.y - 76, enemy.element);
        soundManager.playSfx('vfx_ko_finish', { gain: 0.95 });
        this.tweens.add({
          targets: sprite,
          alpha: 0,
          y: sprite.y + 22,
          scaleX: sprite.scaleX * 0.72,
          scaleY: sprite.scaleY * 1.18,
          duration: 420,
          ease: 'Quad.easeIn',
        });

        // Cancel parry if defeated enemy was the attacker
        if (this.parry?.active && this.parry.attackerIndex === i) {
          this.parry = null;
          if (this.lockTarget?.kind === 'parry') this.lockTarget = null;
          this.safeAudioHook('setBattleDucking', false);
        }

        // Fire on_enemy_defeat traits
        const defeatAgg = evaluateTrigger('on_enemy_defeat', this.getTraitContext(), {});
        this.applyAggregateToBattle(defeatAgg, false);
      }
    }

    const livingIdx = this.enemies.findIndex((e) => e.currentHp > 0);
    if (livingIdx < 0) {
      // Multi-Monster Trainer / Scribe Master sequential Lexi-Prism send-out!
      if (this.trainer && this.trainerQueue.length > 0) {
        this.trainerDefeatedCount += 1;
        this.sendOutNextTrainerMonster();
        return true;
      }
      if (this.trainer) {
        this.trainerDefeatedCount = this.trainerTotalParty;
      }
      const outcome = this.lastCaughtMonster ? 'caught' : 'won';
      this.handleVictory(
        outcome,
        this.lastCaughtMonster,
        this.lastCaughtPristine,
        this.lastCaughtAddedTo
      );
      return true;
    }

    if (anyDefeatedNow) {
      if (this.enemies[this.targetEnemyIndex]?.currentHp <= 0) {
        this.targetEnemyIndex = livingIdx;
        this.refreshCardBadgesForTarget();
      }
      this.recomputeEnemyIntervals();
      this.redrawTerraArmor();
      this.redrawTargetReticle();
    }
    return false;
  }

  private sendOutNextTrainerMonster(): void {
    const nextSpec = this.trainerQueue.shift();
    if (!nextSpec || !this.trainer) return;

    const nextDef =
      contentRegistry.getMonster(nextSpec.monsterId) ??
      contentRegistry.getMonster('gk_010') ??
      contentRegistry.listMonsters()[0];
    saveStore.registerLexidexSeen(this.save, nextDef.id);

    const isBossAce = this.trainer.rank === 'scribe_boss' && Boolean(nextSpec.isAce);
    const nextLvl = Math.max(1, Math.min(MAX_LEVEL, nextSpec.level || this.initPayload.enemyLevel));
    const nextEnemy = this.buildEnemyState(nextDef, nextLvl, 0, isBossAce, false);
    this.enemies = [nextEnemy];
    this.targetEnemyIndex = 0;

    // Clean up old defeated sprite cleanly
    const oldSprite = this.enemySprites[0];
    if (oldSprite) {
      this.tweens.killTweensOf(oldSprite);
      oldSprite.destroy();
    }
    const oldTween = this.enemyIdleTweens[0];
    if (oldTween) {
      oldTween.stop();
      this.enemyIdleTweens[0] = null;
    }

    const slot = this.enemySlots[0] ?? { x: 915, y: 520, scale: 3.0, depth: 11 };
    const sizeMult = nextEnemy.isBoss ? 1.15 : 1.0;
    const finalScale = slot.scale * sizeMult;
    const texKey = ensureMonsterTexture(this, nextDef, false);

    soundManager.playSfx('prism_throw_pop', { gain: 0.92 });
    const burst = this.add
      .circle(slot.x, slot.y - 56, 20, 0xffd754, 0.5)
      .setStrokeStyle(4, 0xffffff, 0.98)
      .setDepth(326);
    this.tweens.add({
      targets: burst,
      scaleX: 3.2,
      scaleY: 3.2,
      alpha: 0,
      duration: 300,
      ease: 'Cubic.easeOut',
      onComplete: () => burst.destroy(),
    });

    const newSprite = this.add
      .sprite(slot.x, slot.y, texKey, this.resolveFrame(texKey, 'idle'))
      .setOrigin(0.5, 58 / 64)
      .setScale(0.2)
      .setAlpha(0)
      .setFlipX(false)
      .setDepth(slot.depth)
      .setInteractive({ useHandCursor: true });
    newSprite.on('pointerdown', () => {
      if (this.phase === 'active') this.selectTargetEnemy(0);
    });
    this.enemySprites = [newSprite];
    this.enemyIdleTweens = [null];

    this.tweens.add({
      targets: newSprite,
      scaleX: finalScale,
      scaleY: finalScale,
      alpha: 1,
      duration: 340,
      ease: 'Back.easeOut',
      onComplete: () => this.startEnemyIdleTween(0),
    });

    soundManager.playCry(nextDef.id, nextDef.cryUrl);
    this.hud?.showToast(
      `${this.trainer.name.toUpperCase()} SENT OUT ${nextDef.name.toUpperCase()}!`,
      'gold',
      1750
    );

    // Mid-Battle Last-Ace Cut-In when Trainer/Scribe Master sends out their final Signature Ace!
    if (nextSpec.isAce || this.trainerQueue.length === 0) {
      this.cinematic?.triggerAceCutInIfNeeded(true);
    }

    this.dealAllCards();
    this.syncSynergyCard();
    this.recomputeEnemyIntervals();
    this.redrawTerraArmor();
    this.redrawTargetReticle();
    this.syncHud();
  }

  // ==================== PARRY & ENEMY ATTACKS (WITH INK BLOT) ====================

  private resolveParrySuccess(): void {
    const parry = this.parry;
    if (!parry) return;

    const elapsedMs = Math.max(250, performance.now() - (parry.startedAt ?? performance.now()));
    this.recordCompletedWord(parry.word, elapsedMs, [...this.currentTypoChars], {
      moveId: parry.move.id,
      moveName: `PARRY (${parry.word.toUpperCase()})`,
      element: 'Volt',
      damage: 0,
      isParry: true,
    });

    const move = parry.move;
    const attacker = this.enemies[parry.attackerIndex ?? 0] ?? this.getTargetEnemy();
    const attackerSlot = this.enemySlots[attacker.slotIndex] ?? this.enemySlots[0];
    const lead = this.getLeadMember();
    const leadSlot = this.squadSlots[0];

    this.parry = null;
    this.lockTarget = null;
    this.currentTypoChars = [];
    this.postWordGraceUntil = performance.now() + POST_WORD_GRACE_MS;
    this.parriesLanded += 1;
    this.safeAudioHook('setBattleDucking', false);

    const wasFull = this.flow >= 100;
    const flowGain = Math.max(20, Math.round(move.flowGain * 100));
    this.flow = clamp(this.flow + flowGain, 0, 100);
    if (!wasFull && this.flow >= 100) soundManager.playSfx('flow_ready');
    this.updateFlowShimmer();

    // Base 2% Ink Blot cleanse on Perfect Parry + trait/relic/class bonuses
    const parryAgg = evaluateTrigger('on_parry', this.getTraitContext(), {
      word: parry.word,
      typos: parry.typos,
    });
    const totalCleanse = DEFAULT_PARRY_CLEANSE_RATIO + parryAgg.cleanseBlotRatio;
    const cleansed = cleanseInkBlot(lead.monster, totalCleanse);
    lead.inkBlot.corruptedHp = cleansed.totalBlot;
    // Prevent double-cleanse inside applyAggregateToBattle
    parryAgg.cleanseBlotRatio = 0;

    soundManager.playSfx('vfx_parry_deflect', { gain: 0.95 });
    const parryStop = applyTieredCameraJuice(
      this,
      'parry',
      this.save.settings.screenShake ?? 'subtle',
      -1
    );
    this.hitStopMs = Math.max(this.hitStopMs, parryStop);
    this.vfx?.playParryDeflectVfx(leadSlot.x + 42, leadSlot.y - 78, 0xffe066);
    launchParryDeflectProjectile(this, leadSlot.x + 42, leadSlot.y - 78, attacker.element);
    this.spawnElementParticles(leadSlot.x + 34, leadSlot.y - 76, 'Volt', 16);
    this.spawnFloatingText(
      leadSlot.x,
      leadSlot.y - 130,
      cleansed.delta > 0 ? `PARRIED! -${cleansed.delta} BLOT` : 'PARRIED!',
      '#ffe066',
      1.22
    );

    // Parry stance bonus flags
    const flags = move.flags ?? [];
    if (flags.includes('pushback_500')) {
      attacker.attackChargeMs = Math.max(0, attacker.attackChargeMs - 500);
    }
    if (flags.includes('next_atk_up_10')) {
      this.buffs.nextAtkMult = Math.max(this.buffs.nextAtkMult, 1.1);
    }
    if (flags.includes('stun_1000')) {
      attacker.stunMs = Math.max(attacker.stunMs, 1000);
    }
    if (flags.includes('counter_spark_25') && attacker.currentHp > 0) {
      const counterDmg = Math.max(3, Math.floor(attacker.maxHp * 0.08));
      this.dealDamageToEnemy(attacker, counterDmg, 'Volt', false, 'neutral', false);
    }

    // Trait/relic/class parry effects
    if (parryAgg.counterPower > 0 && attacker.currentHp > 0) {
      const counterDmg = Math.max(
        4,
        Math.round((parryAgg.counterPower * lead.atk) / Math.max(10, attacker.def))
      );
      this.dealDamageToEnemy(attacker, counterDmg, 'Volt', false, 'neutral', false);
      this.spawnFloatingText(attackerSlot.x, attackerSlot.y - 142, `COUNTER -${counterDmg}`, '#ffe052');
    }
    if (parryAgg.parryPoiseCrack > 0 && attacker.currentHp > 0) {
      this.applyPoiseToEnemy(attacker, parryAgg.parryPoiseCrack, false, false);
    }
    if (parryAgg.parryApplyStatus && attacker.currentHp > 0) {
      this.applyStatus(attacker.statuses, parryAgg.parryApplyStatus, 2);
    }

    this.applyAggregateToBattle(parryAgg, true);
    // Fire Lead Glyphkin's unique Parry Innate Ability if applicable!
    this.triggerLeadAbility('on_parry', { typos: parry.typos }, attacker);
    this.syncSynergyCard();

    if (this.checkAndHandleEnemyDefeats()) return;
    if (this.isCatchAvailable()) this.clearCaptureKeyCollision();

    this.hud?.showToast(`PERFECT PARRY! +${flowGain}% FLOW!`, 'gold', 1400);
    this.syncHud();
  }

  private resolveParryMiss(): void {
    const attackerIdx = this.parry?.attackerIndex ?? 0;
    const blotRisk = this.parry?.inkBlotRiskRatio ?? 0.15;
    const wasLockedOnParry = this.lockTarget?.kind === 'parry';
    this.parry = null;
    if (wasLockedOnParry) {
      this.lockTarget = null;
      this.currentTypoChars = [];
    }
    this.safeAudioHook('setBattleDucking', false);

    soundManager.playParryMiss();
    this.executeEnemyAttack(attackerIdx, blotRisk);
  }

  private executeEnemyAttack(attackerIdx: number, inkBlotRiskRatio: number): void {
    const attacker = this.enemies[attackerIdx];
    if (!attacker || attacker.currentHp <= 0 || attacker.poise.isStaggered) return;

    const lead = this.getLeadMember();
    const leadDef = this.getLeadMonsterDef();
    const leadSlot = this.squadSlots[0];
    const attackerSlot = this.enemySlots[attacker.slotIndex] ?? this.enemySlots[0];

    this.playEnemyAttackLunge(attacker.slotIndex);

    if (this.buffs.evadeNext) {
      this.buffs.evadeNext = false;
      this.spawnFloatingText(leadSlot.x, leadSlot.y - 125, 'EVADED!', '#c4adff');
      this.hud?.showToast('PHANTOM EVADE!', 'violet', 1200);
      this.syncHud();
      return;
    }

    const attackMoves = attacker.moves.filter((m) => m.power > 0);
    const chosenMove =
      attackMoves[Math.floor(Math.random() * attackMoves.length)] ?? attacker.moves[0];

    const guardStatus = lead.statuses.find((s) => s.type === 'Guard');
    const playerDef = Math.round(lead.def * (this.buffs.defUpTurns > 0 ? 1.1 : 1.0));
    if (this.buffs.defUpTurns > 0) this.buffs.defUpTurns -= 1;

    const enemyAtk = Math.max(1, Math.round(attacker.atk * this.buffs.enemyAtkMult));
    const { damage: rawDamage } = calculateEnemyDamage({
      enemyLevel: attacker.level,
      movePower: chosenMove?.power ?? 40,
      moveElement: chosenMove?.element ?? attacker.element,
      enemyElement: attacker.element,
      enemyAtk,
      playerElement: leadDef.element,
      playerDef,
      playerGuarded: Boolean(guardStatus),
      isBoss: attacker.isBoss,
    });

    if (guardStatus) {
      guardStatus.remainingTicks -= 1;
      if (guardStatus.remainingTicks <= 0) {
        lead.statuses = lead.statuses.filter((s) => s !== guardStatus);
      }
    }

    // Evaluate on_take_damage traits & relics (damage reduction, Ink Blot resist, hit Aether, Rebirth Feather)
    let prelimDmg = Math.max(1, Math.round(rawDamage * (1 - this.buffs.absorbRatio)));
    this.buffs.absorbRatio = 0;

    const dmgAgg = evaluateTrigger('on_take_damage', this.getTraitContext(), {
      incomingDamage: prelimDmg,
      wouldBeLethal: prelimDmg >= lead.monster.currentHp + lead.shieldHp,
      rebirthUsed: this.rebirthUsed,
    });

    if (dmgAgg.damageReductionRatio > 0) {
      prelimDmg = Math.max(1, Math.round(prelimDmg * (1 - dmgAgg.damageReductionRatio)));
    }

    let finalDamage = prelimDmg;
    if (lead.shieldHp > 0) {
      const absorbed = Math.min(lead.shieldHp, finalDamage);
      lead.shieldHp -= absorbed;
      finalDamage = Math.max(0, finalDamage - absorbed);
    }

    if (this.buffs.reflectRatio > 0 && rawDamage > 0) {
      const reflected = Math.max(1, Math.round(rawDamage * this.buffs.reflectRatio));
      this.buffs.reflectRatio = 0;
      this.dealDamageToEnemy(attacker, reflected, 'Terra', false, 'neutral', false);
      this.spawnFloatingText(attackerSlot.x, attackerSlot.y - 125, `REFLECT -${reflected}`, '#7ee38c');
    }

    // Play enemy's bespoke move VFX across the stage toward our Lead!
    if (chosenMove && this.vfx) {
      const eRecipe = this.vfx.playMoveVfx({
        scene: this,
        fromX: attackerSlot.x - 28,
        fromY: attackerSlot.y - 78,
        toX: leadSlot.x,
        toY: leadSlot.y - 78,
        move: chosenMove,
      });
      soundManager.playSfx(eRecipe.sfx, { gain: 0.85 });
      this.hitStopMs = Math.max(this.hitStopMs, eRecipe.hitStopMs);
    } else {
      soundManager.playElementHit(chosenMove?.element ?? attacker.element);
      this.hitStopMs = Math.max(this.hitStopMs, HIT_STOP_MS);
    }
    this.playSquadHitReaction(this.activeSquadIndex);
    this.spawnElementParticles(
      leadSlot.x,
      leadSlot.y - 82,
      chosenMove?.element ?? attacker.element,
      14
    );
    this.totalDamageTaken += finalDamage;

    // Apply HP damage + Rebirth Feather check
    if (finalDamage > 0) {
      if (finalDamage >= lead.monster.currentHp && dmgAgg.preventLethalOnce && !this.rebirthUsed) {
        this.rebirthUsed = true;
        lead.monster.inkBlotHp = 0;
        lead.inkBlot.corruptedHp = 0;
        lead.monster.currentHp = Math.max(
          1,
          Math.round(lead.monster.maxHp * (dmgAgg.reviveHpRatio || 0.35))
        );
        this.spawnFloatingText(leadSlot.x, leadSlot.y - 135, '✦ REBIRTH FEATHER! ✦', '#ffe680');
        this.hud?.showToast('REBIRTH FEATHER PREVENTED FATAL BLOW!', 'gold', 1550);
      } else {
        lead.monster.currentHp = Math.max(0, lead.monster.currentHp - finalDamage);
        this.spawnFloatingText(leadSlot.x, leadSlot.y - 122, `-${finalDamage}`, '#ff7873');
      }
    }

    // Apply Ink Blot corruption on unparried heavy / Alpha / Boss hits (ZERO in Cozy Mode!)
    const isHeavyStrike =
      (chosenMove?.power ?? 0) >= 65 ||
      chosenMove?.slot === 'Heavy Strike' ||
      chosenMove?.slot === 'Finisher' ||
      attacker.isAlpha ||
      attacker.isBoss;
    if (
      !this.save.settings.cozyMode &&
      isHeavyStrike &&
      finalDamage > 0 &&
      lead.monster.currentHp > 0
    ) {
      const blotRes = applyInkBlot(
        lead.monster,
        finalDamage,
        inkBlotRiskRatio,
        dmgAgg.inkBlotResistRatio
      );
      lead.inkBlot.corruptedHp = blotRes.totalBlot;
      if (blotRes.delta > 0) {
        this.spawnFloatingText(leadSlot.x, leadSlot.y - 150, `INK BLOT -${blotRes.delta}`, '#c48bff');
      }
    }

    // Apply hit Aether gains from Mossy Carapace etc.
    this.applyAggregateToBattle(dmgAgg, false);
    this.syncSynergyCard();

    if (chosenMove?.status === 'Burn' && Math.random() < 0.35 && lead.monster.currentHp > 0) {
      this.applyStatus(lead.statuses, 'Burn', 2);
    }

    if (this.checkAndHandleEnemyDefeats()) return;

    if (lead.monster.currentHp <= 0) {
      this.handlePlayerMonsterFainted();
      return;
    }

    this.syncHud();
  }

  // ==================== SQUAD SWAP & TARGET SELECTION ====================

  private handlePlayerMonsterFainted(): void {
    const sprite = this.squadSprites[this.activeSquadIndex];
    if (sprite) sprite.setAlpha(0.32);

    const nextLivingIdx = this.squad.findIndex(
      (m, idx) => idx !== this.activeSquadIndex && m.monster.currentHp > 0
    );

    if (nextLivingIdx >= 0) {
      const prevName = this.getLeadMember().name.toUpperCase();
      this.switchToSquadIndex(nextLivingIdx, false);
      this.hud?.showToast(
        `${prevName} RESTS — GO ${this.getLeadMember().name.toUpperCase()}!`,
        'cyan',
        1650
      );
      return;
    }

    this.handleDefeatRecovery();
  }

  private triggerSwapCommand(): void {
    const livingOthers = this.squad.filter(
      (m, idx) => idx !== this.activeSquadIndex && m.monster.currentHp > 0
    );
    if (livingOthers.length === 0) {
      this.hud?.showToast('NO OTHER CONSCIOUS ALLY TO SWAP IN!', 'crimson', 1250);
      return;
    }
    if (livingOthers.length === 1) {
      this.trySwapToPartyIndex(livingOthers[0].partyIndex);
      return;
    }
    this.openBattleActionPicker('swap');
  }

  private closeBattleActionPicker(): void {
    if (this.battlePickerOverlay) {
      this.battlePickerOverlay.remove();
      this.battlePickerOverlay = null;
    }
    this.battlePickerMode = null;
  }

  private applyBattleSatchelItem(itemId: string): void {
    const targetIdx = Math.min(
      this.battlePickerSelectedTargetIdx,
      Math.max(0, this.squad.length - 1)
    );
    const targetMember = this.squad[targetIdx];
    if (!targetMember) return;

    const wasFainted = targetMember.monster.currentHp <= 0;
    const res = useFieldItem(this.save, itemId, targetMember.partyIndex);
    if (!res.ok) {
      soundManager.playTypoThud();
      this.hud?.showToast(res.message.toUpperCase(), 'crimson', 1450);
      return;
    }

    // Sync BattleSquadMemberState & sprite alpha if a fainted bench ally was revived!
    targetMember.inkBlot.corruptedHp = targetMember.monster.inkBlotHp ?? 0;
    const sprite = this.squadSprites[targetIdx];
    const slot = this.getSquadVisualSlotFor(targetIdx);
    if (wasFainted && targetMember.monster.currentHp > 0 && sprite && sprite.active) {
      sprite.setAlpha(1);
      this.startSquadIdleTween(targetIdx);
    }

    soundManager.playSfx('dojo_heal', { gain: 0.92 });
    this.spawnElementParticles(slot.x, slot.y - 68, 'Terra', 18);
    this.spawnFloatingText(
      slot.x,
      slot.y - 122,
      wasFainted ? `★ REVIVED! ${targetMember.monster.currentHp} HP` : `♥ ${res.message}`,
      '#7effb2',
      1.15
    );
    this.hud?.showToast(`${targetMember.name.toUpperCase()}: ${res.message.toUpperCase()}`, 'emerald', 1550);
    void saveStore.save(this.save);
    this.closeBattleActionPicker();
    this.dealAllCards();
    this.syncHud();
  }

  private openBattleActionPicker(mode: 'swap' | 'item', preserveTargetIdx?: number): void {
    if (this.phase !== 'active') return;
    this.closeBattleActionPicker();
    if (mode === 'item' && !this.isItemWordAvailable()) {
      this.hud?.showToast('NO POTIONS OR REVIVES IN SATCHEL! BUY AT TOWN MARKET!', 'crimson', 1600);
      return;
    }
    this.battlePickerMode = mode;
    // Smart default target: fainted ally if player owns a Revive, otherwise active lead or injured ally
    if (mode === 'item') {
      if (
        preserveTargetIdx !== undefined &&
        preserveTargetIdx >= 0 &&
        preserveTargetIdx < this.squad.length
      ) {
        this.battlePickerSelectedTargetIdx = preserveTargetIdx;
      } else {
        const faintedIdx = this.squad.findIndex((m) => m.monster.currentHp <= 0);
        const injuredIdx = this.squad.findIndex((m) => m.monster.currentHp > 0 && m.monster.currentHp < m.monster.maxHp);
        const ownsRevive = getOwnedBattleItems(this.save).some((e) => e.item.effectType === 'revive_hp_pct');
        if (faintedIdx >= 0 && ownsRevive) {
          this.battlePickerSelectedTargetIdx = faintedIdx;
        } else if (injuredIdx >= 0) {
          this.battlePickerSelectedTargetIdx = injuredIdx;
        } else {
          this.battlePickerSelectedTargetIdx = this.activeSquadIndex;
        }
      }
    }

    const mounted = mountBattleActionPicker({
      mode,
      squad: this.squad,
      activeSquadIndex: this.activeSquadIndex,
      selectedTargetIdx: this.battlePickerSelectedTargetIdx,
      save: this.save,
      onSelectTarget: (targetIdx) => {
        this.battlePickerSelectedTargetIdx = targetIdx;
      },
      onSwapToPartyIndex: (partyIndex) => this.trySwapToPartyIndex(partyIndex),
      onApplyItem: (itemId) => this.applyBattleSatchelItem(itemId),
      onClose: () => this.closeBattleActionPicker(),
    });
    this.battlePickerOverlay = mounted.element;
  }

  private swapToNextPartyMonster(): void {
    const livingIndices = this.squad
      .map((m, idx) => ({ m, idx }))
      .filter(({ m }) => m.monster.currentHp > 0)
      .map(({ idx }) => idx);

    if (livingIndices.length <= 1) return;
    const pos = livingIndices.indexOf(this.activeSquadIndex);
    const nextIdx = livingIndices[(pos + 1) % livingIndices.length];
    this.switchToSquadIndex(nextIdx, true);
    this.hud?.showToast(`SWAPPED TO ${this.getLeadMember().name.toUpperCase()}!`, 'cyan', 1250);
  }

  private trySwapToPartyIndex(partyIndex: number): void {
    const squadIdx = this.squad.findIndex((s) => s.partyIndex === partyIndex);
    if (squadIdx < 0 || squadIdx === this.activeSquadIndex) return;
    if (this.squad[squadIdx].monster.currentHp <= 0) return;
    this.switchToSquadIndex(squadIdx, true);
    this.hud?.showToast(`SWAPPED TO ${this.getLeadMember().name.toUpperCase()}!`, 'cyan', 1250);
  }

  private switchToSquadIndex(nextIdx: number, voluntary: boolean): void {
    this.activeSquadIndex = nextIdx;
    this.lockTarget = null;
    this.currentTypoChars = [];
    this.catchTyped = '';

    // Smoothly tween ALL squad sprites to their updated Lead/Support stage positions
    for (let i = 0; i < this.squad.length; i++) {
      const sprite = this.squadSprites[i];
      if (!sprite || !sprite.active) continue;
      const slot = this.getSquadVisualSlotFor(i);
      sprite.setDepth(slot.depth);
      const prevTween = this.squadIdleTweens[i];
      if (prevTween) {
        prevTween.stop();
        this.squadIdleTweens[i] = null;
      }
      this.tweens.add({
        targets: sprite,
        x: slot.x,
        y: slot.y,
        scaleX: slot.scale,
        scaleY: slot.scale,
        duration: 240,
        ease: 'Back.easeOut',
        onComplete: () => this.startSquadIdleTween(i),
      });
    }

    if (voluntary) {
      const swapAgg = evaluateTrigger('on_lead_swap', this.getTraitContext(), {
        wordsSinceLastSwap: this.wordsSinceLastSwap,
      });
      if (swapAgg.triggeredSources.includes('rel_split_spacebar')) {
        this.wordsSinceLastSwap = 0;
      }
      this.applyAggregateToBattle(swapAgg, false);
    }

    const leadDef = this.getLeadMonsterDef();
    soundManager.playSfx('ui_click');
    soundManager.playCry(leadDef.id, leadDef.cryUrl);
    // Fire new Lead's unique Battle Entry Ability on swap-in!
    this.triggerLeadAbility('on_entry', {});
    this.dealAllCards();
    this.syncHud();
  }

  private cycleTargetEnemy(dir: 1 | -1): void {
    const living = this.enemies
      .map((e, idx) => ({ e, idx }))
      .filter(({ e }) => e.currentHp > 0)
      .map(({ idx }) => idx);
    if (living.length <= 1) return;
    const pos = living.indexOf(this.targetEnemyIndex);
    const nextPos = (pos + dir + living.length) % living.length;
    this.selectTargetEnemy(living[nextPos]);
  }

  private selectTargetEnemy(slotIndex: number): void {
    const enemy = this.enemies[slotIndex];
    if (!enemy || enemy.currentHp <= 0) return;
    if (this.targetEnemyIndex === slotIndex) return;
    this.targetEnemyIndex = slotIndex;
    soundManager.playSfx('ui_click', { gain: 0.55 });
    this.refreshCardBadgesForTarget();
    this.redrawTargetReticle();
    if (this.isCatchAvailable()) {
      this.clearCaptureKeyCollision();
    }
    this.syncHud();
  }

  // ==================== STATUS EFFECTS ====================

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
    for (const enemy of this.enemies) {
      if (enemy.currentHp <= 0) continue;
      const slot = this.enemySlots[enemy.slotIndex] ?? this.enemySlots[0];
      for (let i = enemy.statuses.length - 1; i >= 0; i--) {
        const s = enemy.statuses[i];
        if (s.type === 'Burn') {
          const burnDmg = Math.max(1, Math.floor(enemy.maxHp * 0.05));
          enemy.currentHp = Math.max(0, enemy.currentHp - burnDmg);
          soundManager.playSfx('status_burn', { gain: 0.65 });
          this.spawnElementParticles(slot.x, slot.y - 82, 'Ember', 8);
          this.spawnFloatingText(slot.x, slot.y - 125, `BURN -${burnDmg}`, '#ff944d');
        }
        s.remainingTicks -= 1;
        if (s.remainingTicks <= 0) enemy.statuses.splice(i, 1);
      }
    }

    if (this.checkAndHandleEnemyDefeats()) return;
    if (this.isCatchAvailable()) this.clearCaptureKeyCollision();

    const lead = this.getLeadMember();
    const leadSlot = this.squadSlots[0];
    for (let i = lead.statuses.length - 1; i >= 0; i--) {
      const s = lead.statuses[i];
      if (s.type === 'Guard') continue;
      if (s.type === 'Burn') {
        const burnDmg = Math.max(1, Math.floor(lead.monster.maxHp * 0.05));
        lead.monster.currentHp = Math.max(1, lead.monster.currentHp - burnDmg);
        this.spawnFloatingText(leadSlot.x, leadSlot.y - 125, `BURN -${burnDmg}`, '#ff944d');
      }
      s.remainingTicks -= 1;
      if (s.remainingTicks <= 0) lead.statuses.splice(i, 1);
    }
  }

  // ==================== SOUL-BINDING CAPTURE ====================

  private computeLiveCaptureChance(cap: CaptureState, timedOut = false): number {
    const target = this.enemies[cap.targetEnemyIndex] ?? this.getTargetEnemy();
    const hpRatio = target && target.maxHp > 0 ? target.currentHp / target.maxHp : 0.25;
    const activeWord = cap.words[cap.currentWordIndex] ?? '';
    const activeWordProgress =
      activeWord.length > 0 ? Math.min(1, cap.typed.length / activeWord.length) : 0;
    return computeCaptureChancePct({
      catchMode: cap.catchMode,
      enemyHpRatio: hpRatio,
      enemyStaggered: Boolean(target?.poise.isStaggered),
      wordsCompleted: cap.currentWordIndex,
      perfectWordsCompleted: cap.perfectWordsCompleted,
      totalTypos: cap.totalTypos,
      activeWordProgress,
      timedOut,
      orbBonusPct: cap.orbCatchBonusPct ?? 0,
    });
  }

  private startSoulBindingCapture(): void {
    const target = this.getTargetEnemy();
    if (!this.canEnemyBeCaught(target)) return;

    let thrownOrb = null as ReturnType<typeof consumeCaptureOrb>['orb'] | null;
    if (!this.isRogueliteBattle()) {
      const consumeRes = consumeCaptureOrb(this.save, this.selectedOrbId);
      if (!consumeRes.ok || !consumeRes.orb) {
        soundManager.playTypoThud();
        this.hud?.showToast(
          'OUT OF GLYPH ORBS! BUY MORE AT ANY TOWN SCRIBE MARKET!',
          'crimson',
          1850
        );
        this.syncHud();
        return;
      }
      thrownOrb = consumeRes.orb;
      // Keep active selection aligned if the current tier ran out
      const nextActive = resolveActiveCaptureOrb(this.save, this.selectedOrbId);
      if (nextActive) this.selectedOrbId = nextActive.def.id;
      void saveStore.save(this.save);
    }

    const targetSlot = this.enemySlots[target.slotIndex] ?? this.enemySlots[0];
    if (targetSlot) {
      this.launchCaptureOrbThrow(thrownOrb?.colorHex ?? 0x4cc3ff, targetSlot);
    }

    this.phase = 'capture';
    this.parry = null;
    this.lockTarget = null;
    this.currentTypoChars = [];
    gameRuntime.setScreen('capture');
    this.safeAudioHook('setBattleDucking', true);
    this.safeAudioHook('setCaptureFilter', true);

    const catchMode = normalizeCatchMode(this.save.settings.catchMode);
    const words = this.wordPuller.pullCaptureChant({
      packIds: this.getActivePackIds(),
      weakKeys: this.save.stats.weakKeys,
      keyboardLayout: this.save.settings.keyboardLayout,
    });

    const totalChars = words[0].length + words[1].length + words[2].length;
    const charsPerSec = (clamp(this.getEffectiveWpm(), 10, 90) * 5) / 60;
    const baseSec = clamp((totalChars / charsPerSec) * 2.4 + 6.0, 9.5, 24.0);
    const modeMult =
      catchMode === 'hard' ? 0.9 : this.save.settings.cozyMode ? 1.6 : 1.0;
    const ecoCapture = ensureSaveEconomy(this.save);
    let gildedBonusMs = 0;
    if (ecoCapture.activeBuffs.gildedPrismCharges > 0) {
      gildedBonusMs = 1500;
      ecoCapture.activeBuffs.gildedPrismCharges = Math.max(
        0,
        ecoCapture.activeBuffs.gildedPrismCharges - 1
      );
    }
    const orbTimerBonusMs = thrownOrb?.timerBonusMs ?? 0;
    const durationMs =
      catchMode === 'relaxed'
        ? 0
        : Math.round(baseSec * modeMult * 1000) + gildedBonusMs + orbTimerBonusMs;

    const captureState: CaptureState = {
      active: true,
      catchMode,
      targetEnemyIndex: target.slotIndex,
      words,
      currentWordIndex: 0,
      typed: '',
      totalTypos: 0,
      currentWordTypos: 0,
      perfectWordsCompleted: 0,
      currentChancePct: 0,
      ringDurationMs: durationMs,
      ringRemainingMs: durationMs,
      shakeMs: 0,
      orbId: thrownOrb?.id,
      orbName: thrownOrb?.name,
      orbIcon: thrownOrb?.icon,
      orbCatchBonusPct: thrownOrb?.catchBonusPct ?? 0,
      orbShinyBonusPct: thrownOrb?.shinyBonusPct ?? 0,
    };
    captureState.currentChancePct = this.computeLiveCaptureChance(captureState, false);
    this.capture = captureState;
    this.catchStartedAt = performance.now();

    soundManager.playBindingPulse(0);
    const orbTag = thrownOrb ? `${thrownOrb.icon} THREW ${thrownOrb.name.toUpperCase()}! ` : '';
    const toastMsg =
      catchMode === 'relaxed'
        ? `${orbTag}SOUL-BINDING ${target.name.toUpperCase()}! CHANT ALL 3 WORDS!`
        : catchMode === 'hard'
          ? `${orbTag}HARD BIND: ${target.name.toUpperCase()}! 0 TYPOS & BEAT TIMER!`
          : `${orbTag}SOUL-BINDING ${target.name.toUpperCase()}! PERFECT WORDS BOOST %!`;
    this.hud?.showToast(toastMsg, catchMode === 'hard' ? 'crimson' : 'gold', 1700);
    this.syncHud();
  }

  private updateCapturePhase(dt: number): void {
    const cap = this.capture;
    if (!cap || !cap.active) return;

    if (cap.shakeMs > 0) cap.shakeMs = Math.max(0, cap.shakeMs - dt);

    // Relaxed mode has NO countdown timer!
    if (cap.catchMode === 'relaxed') {
      return;
    }

    cap.ringRemainingMs = Math.max(0, cap.ringRemainingMs - dt);

    if (cap.ringRemainingMs <= 0) {
      if (cap.catchMode === 'hard') {
        this.resolveCaptureFailed('TIME UP! HARD MODE REQUIRES FINISHING IN TIME!');
        return;
      }
      // Default 'chance' mode: timer expiry still rolls your accumulated % chance!
      const finalChance = this.computeLiveCaptureChance(cap, true);
      cap.currentChancePct = finalChance;
      if (Math.random() * 100 < finalChance) {
        this.resolveCaptureSuccess(finalChance, true);
      } else {
        const target = this.enemies[cap.targetEnemyIndex] ?? this.getTargetEnemy();
        this.resolveCaptureFailed(
          `${target?.name.toUpperCase() ?? 'WILD GLYPHKIN'} BROKE FREE! (${finalChance}% CHANCE)`
        );
      }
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
      this.consecutiveCharTypos = 0;
      this.lastKeyProgressAtMs = performance.now();
      soundManager.playKeyThock(this.keystrokeCombo);

      if (cap.typed.length >= activeWord.length) {
        const now = performance.now();
        const elapsed = Math.max(250, now - (this.catchStartedAt ?? now));
        this.recordCompletedWord(activeWord, elapsed, [...this.currentTypoChars]);
        this.currentTypoChars = [];
        this.catchStartedAt = now;

        if (cap.currentWordTypos === 0) {
          cap.perfectWordsCompleted += 1;
        }
        cap.currentWordTypos = 0;
        cap.currentWordIndex += 1;
        cap.typed = '';
        const slot = this.enemySlots[cap.targetEnemyIndex] ?? this.enemySlots[0];
        this.spawnElementParticles(slot.x, slot.y - 76, 'Volt', 16);

        cap.currentChancePct = this.computeLiveCaptureChance(cap, false);

        if (cap.currentWordIndex >= cap.words.length) {
          if (cap.catchMode === 'chance' && cap.totalTypos > 0) {
            const finalChance = cap.currentChancePct;
            if (Math.random() * 100 < finalChance) {
              this.resolveCaptureSuccess(finalChance, false);
            } else {
              const target = this.enemies[cap.targetEnemyIndex] ?? this.getTargetEnemy();
              this.resolveCaptureFailed(
                `${target?.name.toUpperCase() ?? 'WILD GLYPHKIN'} BROKE FREE! (${finalChance}% CHANCE — PERFECTS BOOST ODDS!)`
              );
            }
          } else {
            this.resolveCaptureSuccess(100, false);
          }
          return;
        }
        soundManager.playBindingPulse(cap.currentWordIndex);
      } else {
        cap.currentChancePct = this.computeLiveCaptureChance(cap, false);
      }
    } else {
      cap.totalTypos += 1;
      cap.currentWordTypos += 1;
      this.totalTypos += 1;
      this.keystrokeCombo = 0;
      this.consecutiveCharTypos += 1;
      this.currentTypoChars.push(expected.toLowerCase());
      cap.shakeMs = 260;

      if (cap.catchMode === 'hard') {
        soundManager.playBindingShake();
        this.hud?.triggerCaptureShake();
        this.resolveCaptureFailed('TYPO! HARD MODE REQUIRES A PERFECT 0-TYPO CHANT!');
        return;
      }

      if (cap.catchMode === 'chance') {
        cap.ringRemainingMs = Math.max(250, cap.ringRemainingMs - 350);
      }
      cap.currentChancePct = this.computeLiveCaptureChance(cap, false);
      soundManager.playBindingShake();
      this.hud?.triggerCaptureShake();
    }

    this.syncHud();
  }

  private resolveCaptureSuccess(rolledChancePct = 100, caughtOnTimeout = false): void {
    const cap = this.capture;
    const targetIdx = cap?.targetEnemyIndex ?? this.targetEnemyIndex;
    const target = this.enemies[targetIdx] ?? this.getTargetEnemy();
    const targetDef =
      contentRegistry.getMonster(target.monsterId) ?? contentRegistry.listMonsters()[0];
    const targetSlot = this.enemySlots[targetIdx] ?? this.enemySlots[0];
    const targetSprite = this.enemySprites[targetIdx];

    const isPerfectCatch = Boolean(
      cap && cap.totalTypos === 0 && !caughtOnTimeout && cap.currentWordIndex >= cap.words.length
    );
    const pristineBond = rollPerfectCatchShiny(
      isPerfectCatch,
      Math.random,
      (cap?.orbShinyBonusPct ?? 0) + (this.incenseActiveThisBattle ? 0.12 : 0)
    );
    if (cap) cap.active = false;
    this.capture = null;
    this.safeAudioHook('setBattleDucking', false);
    this.safeAudioHook('setCaptureFilter', false);

    soundManager.playCaptureFanfare();

    if (pristineBond) {
      this.hud?.showToast(
        `★ SHINY PRISTINE BOND! ${targetDef.name.toUpperCase()} SHIMMERS!`,
        'gold',
        2400
      );
    } else if (isPerfectCatch) {
      this.hud?.showToast(
        `✦ PERFECT CATCH! ${targetDef.name.toUpperCase()} BOUND!`,
        'emerald',
        2000
      );
    } else if (rolledChancePct < 100) {
      this.hud?.showToast(
        `${targetDef.name.toUpperCase()} CAUGHT ON ${rolledChancePct}% BIND CHANCE!`,
        'emerald',
        2000
      );
    }

    if (targetSprite) {
      this.setSpritePose(targetSprite, 'happy');
      const tween = this.enemyIdleTweens[targetIdx];
      if (tween) {
        tween.stop();
        this.enemyIdleTweens[targetIdx] = null;
      }
      this.tweens.add({
        targets: targetSprite,
        scaleX: 0.15,
        scaleY: 0.15,
        y: targetSlot.y - 72,
        alpha: 0,
        duration: 500,
        ease: 'Back.easeIn',
      });
    }
    this.spawnElementParticles(
      targetSlot.x,
      targetSlot.y - 76,
      pristineBond ? 'Tide' : 'Volt',
      28
    );

    const caughtMonster = createPartyMonster(targetDef, target.level, {
      pristineBond,
      caughtBiome: this.biomeId,
    });
    const { addedTo, isNewDiscovery } = saveStore.registerLexidexCaught(this.save, caughtMonster);

    let effectiveAddedTo: 'party' | 'box' = addedTo;
    let rogueliteCaptureToast: string | null = null;
    if (this.initPayload.returnScene === 'TrailMapScene' && this.save.activeRunSnapshot) {
      if (this.save.activeRunSnapshot.squad.length < 3) {
        const runCopy: PartyMonster = {
          ...caughtMonster,
          traitIds: [...(caughtMonster.traitIds ?? [])],
          stickerByMoveId: { ...(caughtMonster.stickerByMoveId ?? {}) },
          moves: [...caughtMonster.moves],
        };
        this.save.activeRunSnapshot.squad.push(runCopy);
        this.save.activeRunSnapshot.updatedAt = Date.now();
        effectiveAddedTo = 'party';
        rogueliteCaptureToast = `${targetDef.name.toUpperCase()} JOINED YOUR RUN SQUAD!`;
      } else {
        effectiveAddedTo = 'box';
        rogueliteCaptureToast = `${targetDef.name.toUpperCase()} SENT TO SOUL MEMENTOS — START NEXT RUN WITH IT!`;
      }
      void saveStore.save(this.save);
    }

    this.lastCaughtMonster = caughtMonster;
    this.lastCaughtPristine = pristineBond;
    this.lastCaughtAddedTo = effectiveAddedTo;
    this.lastCaughtIsNewDiscovery = isNewDiscovery;

    emitMilestone('monster_caught', {
      monsterId: targetDef.id,
      name: targetDef.name,
      level: target.level,
      pristineBond,
      addedTo: effectiveAddedTo,
      isNewDiscovery,
    });

    if (pristineBond) {
      emitMilestone('pristine_bond', {
        monsterId: targetDef.id,
        name: targetDef.name,
        level: target.level,
      });
    }

    target.currentHp = 0;

    // If other pack enemies still live, return to active combat! Otherwise win!
    const nextLiving = this.enemies.findIndex((e) => e.currentHp > 0);
    if (nextLiving >= 0) {
      this.phase = 'active';
      gameRuntime.setScreen('battle');
      this.targetEnemyIndex = nextLiving;
      this.hud?.showToast(
        rogueliteCaptureToast
          ? `${rogueliteCaptureToast} FINISH THE PACK!`
          : `${targetDef.name.toUpperCase()} BOUND! FINISH THE PACK!`,
        'gold',
        1800
      );
      this.dealAllCards();
      this.syncHud();
      return;
    }

    if (rogueliteCaptureToast) {
      this.hud?.showToast(rogueliteCaptureToast, 'gold', 2200);
    }

    this.handleVictory('caught', caughtMonster, pristineBond, effectiveAddedTo);
  }

  private resolveCaptureFailed(reasonToast?: string): void {
    const targetIdx = this.capture?.targetEnemyIndex ?? this.targetEnemyIndex;
    const target = this.enemies[targetIdx] ?? this.getTargetEnemy();
    if (this.capture) this.capture.active = false;
    this.capture = null;
    this.currentTypoChars = [];
    this.phase = 'active';
    gameRuntime.setScreen('battle');
    this.safeAudioHook('setBattleDucking', false);
    this.safeAudioHook('setCaptureFilter', false);

    const smallBounce = Math.max(2, Math.round(target.maxHp * 0.08));
    target.currentHp = Math.min(target.maxHp, target.currentHp + smallBounce);
    target.attackChargeMs = 0;

    soundManager.playParryMiss();
    this.hud?.showToast(
      reasonToast || `${target.name.toUpperCase()} BROKE FREE! TRY AGAIN!`,
      'crimson',
      1900
    );
    this.dealAllCards();
    this.syncHud();
  }

  // ==================== VICTORY, REWARDS & RETURN ROUTING ====================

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
    this.safeAudioHook('setBattleDucking', false);
    this.safeAudioHook('setFlowShimmer', false);
    this.safeAudioHook('setCaptureFilter', false);

    // Celebration poses for all living squad members
    for (let i = 0; i < this.squad.length; i++) {
      const sprite = this.squadSprites[i];
      if (!sprite || this.squad[i].monster.currentHp <= 0) continue;
      this.setSpritePose(sprite, 'happy');
      this.tweens.add({
        targets: sprite,
        y: sprite.y - 20,
        duration: 210,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeOut',
      });
    }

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

    const primaryEnemy = this.enemies[0];
    const hasBoss = this.enemies.some((e) => e.isBoss);
    const hasAlpha = this.enemies.some((e) => e.isAlpha);
    const passiveMods = this.getPassiveMods();

    // XP & Evolution across entire participating squad (with Wayfinder Compass Quill +20% wild XP buff)
    const isRoguelite = this.isRogueliteBattle();
    const ecoReward = ensureSaveEconomy(this.save);
    const packXpScale = 1 + (this.enemies.length - 1) * 0.35;
    let xpReward = Math.round(
      computeBattleXpReward(primaryEnemy.level, hasBoss, outcome === 'caught') * packXpScale
    );
    if (!isRoguelite && !this.trainer && !hasBoss && (ecoReward.activeBuffs.compassQuillCharges ?? 0) > 0) {
      xpReward = Math.round(xpReward * 1.2);
      ecoReward.activeBuffs.compassQuillCharges = Math.max(
        0,
        ecoReward.activeBuffs.compassQuillCharges - 1
      );
    }
    const lead = this.getLeadMember();
    const leadDef = this.getLeadMonsterDef();
    const leadLevelBefore = lead.monster.level;
    const xpBefore = lead.monster.xp;
    const xpToNextBefore = xpForNextLevel(leadLevelBefore);
    const xpResult = awardBattleXp(
      lead.monster,
      leadDef,
      xpReward,
      (id) => contentRegistry.getMonster(id),
      { skipAutoEvolve: true }
    );
    const leadLevelAfter = lead.monster.level;
    const xpAfter = lead.monster.xp;
    const xpToNextAfter = xpForNextLevel(leadLevelAfter);

    const leveledUpPartyIndices: number[] = [];
    const triggeredEvolutions: BattleEvolutionRecord[] = [];
    const registerEvolvedSpecies = (evolvedDef: MonsterDefinition, pristine: boolean) => {
      const prev = this.save.lexidex[evolvedDef.id];
      this.save.lexidex[evolvedDef.id] = {
        seen: true,
        caught: true,
        pristine: Boolean(prev?.pristine || pristine),
        caughtCount: (prev?.caughtCount ?? 0) + 1,
      };
      if (!this.save.soulMementos.includes(evolvedDef.id)) {
        this.save.soulMementos.push(evolvedDef.id);
      }
    };

    const battleWpmRatio = avgWpm / Math.max(12, this.save.stats.rollingWpm || 20);
    const tryEvolveSquadMember = (member: BattleSquadMemberState): BattleEvolutionRecord | null => {
      let curDef = contentRegistry.getMonster(member.monster.monsterId);
      if (!curDef) return null;
      const target = resolveEvolutionTarget(member.monster, curDef, {
        accuracyPct,
        wpmRatio: battleWpmRatio,
      });
      if (!target) return null;
      const toDef = contentRegistry.getMonster(target.toId);
      if (!toDef) return null;
      const rec = applyMonsterEvolution(
        member.monster,
        curDef,
        toDef,
        member.partyIndex,
        target.isSplit
      );
      member.name = toDef.name;
      member.element = toDef.element;
      registerEvolvedSpecies(toDef, member.monster.pristineBond);
      return rec;
    };

    if (xpResult.leveledUp) {
      leveledUpPartyIndices.push(lead.partyIndex);
      soundManager.playSfx('level_up', { gain: 0.95 });
    }
    const leadEvo = tryEvolveSquadMember(lead);
    if (leadEvo) {
      xpResult.evolvedFrom = leadEvo.fromId;
      xpResult.evolvedTo = leadEvo.toId;
      triggeredEvolutions.push(leadEvo);
    }

    const shareXp = Math.round(xpReward * 0.5);
    for (const member of this.squad) {
      if (member.partyIndex === lead.partyIndex) continue;
      if (member.monster.currentHp <= 0 && !this.save.settings.cozyMode) continue;
      const allyDef = contentRegistry.getMonster(member.monster.monsterId);
      if (allyDef) {
        const allyRes = awardBattleXp(
          member.monster,
          allyDef,
          shareXp,
          (id) => contentRegistry.getMonster(id),
          { skipAutoEvolve: true }
        );
        if (allyRes.leveledUp) leveledUpPartyIndices.push(member.partyIndex);
        const allyEvo = tryEvolveSquadMember(member);
        if (allyEvo) triggeredEvolutions.push(allyEvo);
      }
    }

    // Ink Drops, Ink Shards & Worthiness XP rewards
    const baseDrops = hasBoss
      ? 75 + primaryEnemy.level * 4
      : hasAlpha
        ? 48 + primaryEnemy.level * 3
        : 22 + this.enemies.length * 8 + primaryEnemy.level * 2;
    const staggerDropBonus =
      this.staggersTriggered > 0 ? 1 + passiveMods.dropBonusRatio : 1.0;
    const inkDropsGained = Math.round(baseDrops * passiveMods.inkDropsMult * staggerDropBonus);
    const inkShardsGained = hasBoss ? 25 : hasAlpha ? 12 : 4;
    this.save.inkShards = (this.save.inkShards ?? 0) + inkShardsGained;

    // Copper Nibs Standalone Campaign Faucet (with +25% Clean-Cadence Typing Bonus & first-time Lexidex Stipend)
    const actIndex = BIOME_METADATA[this.biomeId]?.actIndex ?? 1;
    const nibsBreakdown = computeBattleNibsPayout({
      enemyLevel: primaryEnemy.level,
      actIndex,
      isTrainer: Boolean(this.trainer && !hasBoss),
      isBoss: hasBoss || this.trainer?.rank === 'scribe_boss',
      isAlpha: hasAlpha,
      accuracyPct,
      maxCleanStreak: this.maxCleanStreak,
      newSpeciesCaught: outcome === 'caught' && this.lastCaughtIsNewDiscovery,
      pristineBond,
      equippedCharmId: ecoReward.equippedCharmId,
    });
    grantCopperNibs(this.save, nibsBreakdown.totalNibs);

    const baseWorthiness = hasBoss ? 40 : hasAlpha ? 24 : 12;
    const upgWorthBonus = 1 + (this.save.sanctuaryUpgrades?.upg_worthiness_boost ?? 0) * 0.2;
    const worthinessXpGained = Math.round(
      baseWorthiness * passiveMods.worthinessXpMult * upgWorthBonus
    );
    for (const member of this.squad) {
      const mDef = contentRegistry.getMonster(member.monster.monsterId);
      const wRes = saveStore.awardWorthinessXp(
        this.save,
        member.monster.monsterId,
        worthinessXpGained,
        mDef?.archetypeTags ?? []
      );
      member.monster.worthinessRank = wRes.progress.rank;
      if (wRes.rankedUp) {
        emitMilestone('worthiness_rank_up', {
          speciesId: member.monster.monsterId,
          rank: wRes.progress.rank,
        });
      }
    }

    // Post-battle healing rules: on default difficulty (autoHealAfterBattle = false),
    // monsters do NOT auto-heal or auto-revive — Potions & Revives are required!
    const autoHealOn = Boolean(
      this.save.settings.autoHealAfterBattle || this.save.settings.cozyMode
    );
    const postBattleSquad = isRoguelite
      ? this.save.activeRunSnapshot!.squad
      : this.save.party;
    for (const member of postBattleSquad) {
      if (autoHealOn) {
        member.inkBlotHp = 0;
        if (member.currentHp <= 0) {
          member.currentHp = Math.ceil(member.maxHp * 0.5);
        } else if (!isRoguelite) {
          member.currentHp = Math.min(member.maxHp, member.currentHp + Math.ceil(member.maxHp * 0.5));
        }
      } else if (member.currentHp > 0 && passiveMods.postBattleHealRatio > 0) {
        // Only explicit passive traits/relics heal when autoHealAfterBattle is OFF
        member.currentHp = Math.min(
          getEffectiveMaxHp(member),
          member.currentHp + Math.ceil(member.maxHp * passiveMods.postBattleHealRatio)
        );
      }
    }

    // Touch activeRunSnapshot timestamp only for Roguelite battles (TrailMapScene accumulates stats & preserves squad)
    if (isRoguelite && this.save.activeRunSnapshot) {
      this.save.activeRunSnapshot.updatedAt = Date.now();
    }

    emitMilestone('battle_won', {
      outcome,
      enemyId: primaryEnemy.monsterId,
      enemyName: primaryEnemy.name,
      enemyLevel: primaryEnemy.level,
      xpGained: xpReward,
      copperNibsEarned: nibsBreakdown.totalNibs,
      nibsBreakdown,
      inkDropsGained,
      inkShardsGained,
      staggersTriggered: this.staggersTriggered,
      synergiesCast: this.synergiesCast,
      accuracyPct,
      avgWpm,
      rollingWpm: this.save.stats.rollingWpm,
    });

    if (hasBoss || this.trainer?.rank === 'scribe_boss') {
      if (this.biomeId === 'HomeRowMeadows' || primaryEnemy.monsterId === 'gk_106') {
        this.save.flags.homeRowSeal = true;
      }
      this.save.flags.biomeSeals = {
        ...(this.save.flags.biomeSeals ?? {}),
        [this.biomeId]: true,
      };
      const sealRes = saveStore.recordEarnedSeal(this.save, {
        biome: this.biomeId,
        sealName: this.trainer?.sealName ?? `${this.biomeId} Seal`,
        sealGlyph: this.trainer?.sealGlyph ?? '★',
        bestWpm: Math.round(this.peakWpm || avgWpm),
        accuracy: accuracyPct,
        squadIds: this.squad.map((m) => m.monster.monsterId),
      });
      emitMilestone('boss_defeated', {
        bossId: primaryEnemy.monsterId,
        bossName: primaryEnemy.name,
        biomeId: this.biomeId,
        level: primaryEnemy.level,
        homeRowSeal: this.save.flags.homeRowSeal,
      });
      emitMilestone('seal_earned', {
        biomeId: this.biomeId,
        sealName: sealRes.record.sealName,
        trainerId: this.trainer?.id,
        isFirstEarn: sealRes.isNewSeal,
        bestWpm: sealRes.record.bestWpm,
        accuracy: sealRes.record.accuracy,
        squadIds: sealRes.record.squadIds,
      });
    }

    if (this.trainer) {
      saveStore.recordTrainerDefeated(this.save, this.trainer.id);
      emitMilestone('trainer_defeated', {
        trainerId: this.trainer.id,
        trainerName: this.trainer.name,
        rank: this.trainer.rank,
        biomeId: this.biomeId,
        accuracyPct,
        avgWpm,
      });
    }

    void saveStore.save(this.save);

    const battleDurationSec = Math.max(
      1,
      Math.round((performance.now() - this.battleStartedAtMs) / 1000)
    );
    const battleGrade = computeBattleGrade({
      outcome,
      accuracyPct,
      avgWpm,
      baselineWpm: this.save.stats.rollingWpm,
      parriesLanded: this.parriesLanded,
      staggersTriggered: this.staggersTriggered,
      synergiesCast: this.synergiesCast,
      pristineBond,
      totalTypos: this.totalTypos,
      aetherMode: isRoguelite,
    });
    const damageByMove = Array.from(this.damageByMoveMap.values()).sort(
      (a, b) => b.totalDamage - a.totalDamage
    );

    this.finalResult = {
      outcome,
      enemyId: primaryEnemy.monsterId,
      enemyName: primaryEnemy.name,
      enemyLevel: primaryEnemy.level,
      enemyIds: this.enemies.map((e) => e.monsterId),
      isBoss: hasBoss,
      isAlpha: hasAlpha,
      caughtMonster,
      pristineBond,
      xpGained: xpReward,
      copperNibsEarned: nibsBreakdown.totalNibs,
      nibsBreakdown,
      inkDropsGained,
      inkShardsGained,
      worthinessXpGained,
      leveledUp: leveledUpPartyIndices.length > 0,
      leveledUpPartyIndices,
      newLevel: xpResult.leveledUp ? xpResult.newLevel : undefined,
      evolvedFrom: xpResult.evolvedFrom,
      evolvedTo: xpResult.evolvedTo,
      evolutions: triggeredEvolutions.length > 0 ? triggeredEvolutions : undefined,
      wordsTyped: this.wordsTyped,
      totalKeystrokes: this.totalKeystrokes,
      totalTypos: this.totalTypos,
      accuracyPct,
      peakWpm: Math.round(this.peakWpm || avgWpm),
      avgWpm,
      parriesLanded: this.parriesLanded,
      staggersTriggered: this.staggersTriggered,
      synergiesCast: this.synergiesCast,
      battleDurationSec,
      totalDamageDealt: this.totalDamageDealt,
      totalDamageTaken: this.totalDamageTaken,
      maxCleanStreak: this.maxCleanStreak,
      cleanWordsCount: this.cleanWordsInBattle,
      grade: battleGrade,
      wordTimeline: this.wordTimeline.slice(0, 40),
      damageByMove,
      battleWeakKeys: this.buildBattleWeakKeys(),
      leadMonsterId: lead.monster.monsterId,
      leadMonsterName: contentRegistry.getMonster(lead.monster.monsterId)?.name ?? lead.name,
      leadLevelBefore,
      leadLevelAfter,
      xpBefore,
      xpAfter,
      xpToNextBefore,
      xpToNextAfter,
      nodeId: this.initPayload.nodeId,
      returnScene: this.initPayload.returnScene,
      sealEarnedBiome:
        hasBoss || this.trainer?.rank === 'scribe_boss' ? this.biomeId : undefined,
    };

    const extras: string[] = [
      `+${xpReward} XP`,
      `+${nibsBreakdown.totalNibs} NIBS`,
      `+${inkDropsGained} DROPS`,
      `${accuracyPct}% ACC`,
      `${avgWpm} WPM`,
    ];
    if (this.staggersTriggered > 0) extras.push(`${this.staggersTriggered} STAGGER`);
    if (xpResult.leveledUp) extras.push(`LV. ${xpResult.newLevel}!`);
    if (xpResult.evolvedTo) {
      const evoName = contentRegistry.getMonster(xpResult.evolvedTo)?.name ?? xpResult.evolvedTo;
      extras.push(`EVOLVED TO ${evoName.toUpperCase()}!`);
    }
    if (outcome === 'caught') {
      if (isRoguelite) {
        extras.push(addedTo === 'party' ? 'JOINED RUN SQUAD!' : 'SENT TO SOUL MEMENTOS!');
      } else {
        extras.push(addedTo === 'party' ? 'JOINED SQUAD!' : 'SENT TO BOX!');
      }
    }

    if (this.trainer && this.cinematic) {
      this.outroRunning = true;
      this.endBanner = null;
      this.syncHud();
      const biomeMeta = BIOME_METADATA[this.biomeId];
      const unlockedPerk =
        this.trainer.rank === 'scribe_boss'
          ? `Biome Shortcut Monolith & Sanctuary Rank Unlocked (${biomeMeta?.name ?? this.biomeId})`
          : undefined;
      const playerPresetId = this.save.playerAppearance?.presetId || 'boy_cobalt';
      const playerDisplayName =
        this.save.playerAppearance?.playerName || this.save.playerName || 'Explorer';
      const playerSlot = this.squadSlots[0] ?? { x: 390, y: 515 };
      void this.cinematic
        .runVictoryOutro({
          biome: this.biomeId,
          squadIds: this.squad.map((m) => m.monster.monsterId),
          playerPresetId,
          playerName: playerDisplayName,
          playerStagePos: { x: playerSlot.x, y: playerSlot.y },
          peakWpm: Math.round(this.peakWpm || avgWpm),
          accuracyPct,
          parriesLanded: this.parriesLanded,
          screenShake: this.save.settings.screenShake ?? 'subtle',
          unlockedPerkText: unlockedPerk,
        })
        .then(() => {
          this.outroRunning = false;
          this.finishExitBattle();
        });
      return;
    }

    this.endBanner = {
      title:
        outcome === 'caught'
          ? pristineBond
            ? `✦ PRISTINE BOND! ${primaryEnemy.name.toUpperCase()} CAUGHT!`
            : `${primaryEnemy.name.toUpperCase()} BOUND!`
          : hasBoss
            ? '★ SCRIBE MASTER DEFEATED!'
            : hasAlpha
              ? '◆ ALPHA CHAMPION DEFEATED!'
              : 'VICTORY!',
      subtitle: extras.join('  •  '),
      tone: outcome === 'caught' ? (pristineBond ? 'pristine' : 'capture') : 'victory',
    };

    this.endReadyAt = performance.now() + 550;
    this.syncHud();

    this.exitTimer = this.time.delayedCall(2500, () => this.finishExitBattle());
  }

  private handleDefeatRecovery(): void {
    if (this.phase === 'victory' || this.phase === 'defeat') return;
    this.phase = 'defeat';
    this.parry = null;
    this.lockTarget = null;
    this.capture = null;
    gameRuntime.setScreen('battle');
    this.safeAudioHook('setBattleDucking', false);
    this.safeAudioHook('setFlowShimmer', false);
    this.safeAudioHook('setCaptureFilter', false);

    const accuracyPct =
      this.totalKeystrokes > 0
        ? Math.round(((this.totalKeystrokes - this.totalTypos) / this.totalKeystrokes) * 100)
        : 100;
    const avgWpm =
      this.wordWpms.length > 0
        ? Math.round(this.wordWpms.reduce((a, b) => a + b, 0) / this.wordWpms.length)
        : Math.round(this.save.stats.rollingWpm);

    this.save.stats.battlesFought += 1;

    if (!this.isRogueliteBattle()) {
      const autoHealOn = Boolean(
        this.save.settings.autoHealAfterBattle || this.save.settings.cozyMode
      );
      if (autoHealOn) {
        for (const member of this.save.party) {
          member.inkBlotHp = 0;
          member.currentHp = member.maxHp;
        }
      } else if (this.save.party[0]) {
        // Default difficulty blackout: stabilize ONLY the lead to 35% HP; fainted allies need Revives!
        this.save.party[0].currentHp = Math.max(
          1,
          Math.ceil(getEffectiveMaxHp(this.save.party[0]) * 0.35)
        );
      }
      this.save.playerPosition = {
        biome: this.save.playerPosition.biome,
        x: 885,
        y: 720,
      };
    }

    soundManager.playSfx('dojo_heal');
    void saveStore.save(this.save);

    const primaryEnemy = this.enemies[0];
    const lead = this.getLeadMember();
    const battleDurationSec = Math.max(
      1,
      Math.round((performance.now() - this.battleStartedAtMs) / 1000)
    );
    const damageByMove = Array.from(this.damageByMoveMap.values()).sort(
      (a, b) => b.totalDamage - a.totalDamage
    );
    this.finalResult = {
      outcome: 'lost',
      enemyId: primaryEnemy.monsterId,
      enemyName: primaryEnemy.name,
      enemyLevel: primaryEnemy.level,
      enemyIds: this.enemies.map((e) => e.monsterId),
      isBoss: primaryEnemy.isBoss,
      isAlpha: primaryEnemy.isAlpha,
      xpGained: 0,
      inkDropsGained: 0,
      inkShardsGained: 5,
      worthinessXpGained: 6,
      leveledUp: false,
      wordsTyped: this.wordsTyped,
      totalKeystrokes: this.totalKeystrokes,
      totalTypos: this.totalTypos,
      accuracyPct,
      peakWpm: Math.round(this.peakWpm || avgWpm),
      avgWpm,
      parriesLanded: this.parriesLanded,
      staggersTriggered: this.staggersTriggered,
      synergiesCast: this.synergiesCast,
      battleDurationSec,
      totalDamageDealt: this.totalDamageDealt,
      totalDamageTaken: this.totalDamageTaken,
      maxCleanStreak: this.maxCleanStreak,
      cleanWordsCount: this.cleanWordsInBattle,
      grade: 'C',
      wordTimeline: this.wordTimeline.slice(0, 40),
      damageByMove,
      battleWeakKeys: this.buildBattleWeakKeys(),
      leadMonsterId: lead.monster.monsterId,
      leadMonsterName: lead.name,
      leadLevelBefore: lead.monster.level,
      leadLevelAfter: lead.monster.level,
      xpBefore: lead.monster.xp,
      xpAfter: lead.monster.xp,
      xpToNextBefore: xpForNextLevel(lead.monster.level),
      xpToNextAfter: xpForNextLevel(lead.monster.level),
      nodeId: this.initPayload.nodeId,
      returnScene: this.initPayload.returnScene,
    };

    const defeatAutoHealOn = Boolean(
      this.save.settings.autoHealAfterBattle || this.save.settings.cozyMode
    );
    this.endBanner = {
      title:
        this.initPayload.returnScene === 'TrailMapScene'
          ? 'EXPEDITION RETURN TO SANCTUARY'
          : 'BACK TO THE SCRIBE DOJO',
      subtitle:
        this.initPayload.returnScene === 'TrailMapScene'
          ? 'Expedition ended — Ink Shards & Worthiness banked at the Sanctuary!'
          : defeatAutoHealOn
            ? 'Your Glyphkin rested up — 100% HP & Ink restored for the next adventure!'
            : 'Returned to the Scribe Dojo — lead stabilized at 35% HP. Visit the Healing Fountain, Sparring Console, or Market!',
      tone: 'recovery',
    };

    this.endReadyAt = performance.now() + 550;
    this.syncHud();

    this.exitTimer = this.time.delayedCall(2500, () => this.finishExitBattle());
  }

  private finishExitBattle(): void {
    if (this.exited) return;
    this.exited = true;

    if (this.exitTimer) {
      this.exitTimer.remove(false);
      this.exitTimer = null;
    }

    if (
      this.initPayload.returnScene === 'TrailMapScene' &&
      this.scene.manager.keys['TrailMapScene']
    ) {
      this.scene.start('TrailMapScene', {
        battleResult: this.finalResult,
        nodeId: this.initPayload.nodeId,
      });
      return;
    }

    if (this.scene.manager.keys['OverworldScene']) {
      this.scene.start('OverworldScene', {
        battleResult: this.finalResult,
        roamingUid: this.initPayload.roamingUid,
      });
    }
  }

  // ==================== ZERO-GC POOLED PHASER FX ====================

  private playSquadAttackLunge(squadIdx: number): void {
    const sprite = this.squadSprites[squadIdx];
    const slot = this.getSquadVisualSlotFor(squadIdx);
    if (!sprite || !sprite.active) return;

    this.setSpritePose(sprite, 'attack');
    this.tweens.add({
      targets: sprite,
      x: slot.x + 74,
      scaleX: slot.scale * 1.15,
      scaleY: slot.scale * 0.88,
      duration: 105,
      ease: 'Back.easeOut',
      yoyo: true,
      hold: 48,
      onComplete: () => {
        if (sprite.active && this.phase === 'active') {
          sprite.x = slot.x;
          sprite.setScale(slot.scale);
          this.setSpritePose(sprite, 'idle');
        }
      },
    });
  }

  private playEnemyAttackLunge(enemyIdx: number): void {
    const sprite = this.enemySprites[enemyIdx];
    const slot = this.enemySlots[enemyIdx] ?? this.enemySlots[0];
    if (!sprite || !sprite.active) return;

    this.setSpritePose(sprite, 'attack');
    this.tweens.add({
      targets: sprite,
      x: slot.x - 74,
      scaleX: slot.scale * 1.15,
      scaleY: slot.scale * 0.88,
      duration: 105,
      ease: 'Back.easeOut',
      yoyo: true,
      hold: 48,
      onComplete: () => {
        if (sprite.active && this.phase === 'active') {
          sprite.x = slot.x;
          sprite.setScale(slot.scale);
          this.setSpritePose(sprite, 'idle');
        }
      },
    });
  }

  private playSquadHitReaction(squadIdx: number): void {
    const sprite = this.squadSprites[squadIdx];
    const slot = this.getSquadVisualSlotFor(squadIdx);
    if (!sprite || !sprite.active) return;

    this.setSpritePose(sprite, 'hit');
    sprite.setTintFill(0xffffff);
    this.time.delayedCall(95, () => {
      if (sprite.active) sprite.clearTint();
    });
    this.tweens.add({
      targets: sprite,
      x: slot.x - 24,
      scaleX: slot.scale * 0.86,
      scaleY: slot.scale * 1.14,
      duration: 85,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (sprite.active && this.phase === 'active') {
          sprite.x = slot.x;
          sprite.setScale(slot.scale);
          this.setSpritePose(sprite, 'idle');
        }
      },
    });
  }

  private playEnemyHitReaction(enemyIdx: number, heavy: boolean): void {
    const sprite = this.enemySprites[enemyIdx];
    const slot = this.enemySlots[enemyIdx] ?? this.enemySlots[0];
    if (!sprite || !sprite.active) return;

    this.setSpritePose(sprite, 'hit');
    sprite.setTintFill(0xffffff);
    this.time.delayedCall(heavy ? 110 : 88, () => {
      if (sprite.active) sprite.clearTint();
    });
    this.tweens.add({
      targets: sprite,
      x: slot.x + (heavy ? 30 : 18),
      scaleX: slot.scale * (heavy ? 0.82 : 0.9),
      scaleY: slot.scale * (heavy ? 1.18 : 1.1),
      duration: heavy ? 95 : 80,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (sprite.active && this.phase === 'active') {
          sprite.x = slot.x;
          sprite.setScale(slot.scale);
          this.setSpritePose(sprite, 'idle');
        }
      },
    });
  }

  private spawnPooledParticle(
    x: number,
    y: number,
    color: number,
    size: number,
    dx: number,
    dy: number,
    duration: number
  ): void {
    if (this.particlePool.length === 0) return;
    const p = this.particlePool[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.particlePool.length;
    this.tweens.killTweensOf(p);
    p.setPosition(x, y)
      .setSize(size, size)
      .setFillStyle(color, 1)
      .setAlpha(1)
      .setScale(1)
      .setAngle(45)
      .setVisible(true);
    this.tweens.add({
      targets: p,
      x: x + dx,
      y: y + dy,
      alpha: 0,
      scale: 0.22,
      angle: Phaser.Math.Between(-90, 90),
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => p.setVisible(false),
    });
  }

  private spawnElementParticles(
    x: number,
    y: number,
    element: ElementType | 'Universal' | 'Neutral' | 'Wild',
    count: number
  ): void {
    const palette = ELEMENT_PARTICLE_COLORS[element] ?? ELEMENT_PARTICLE_COLORS.Neutral;
    const capped = Math.min(count, 24);
    for (let i = 0; i < capped; i++) {
      const color = palette[i % palette.length];
      const size = Phaser.Math.Between(6, 12);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(34, 112);
      this.spawnPooledParticle(
        x,
        y,
        color,
        size,
        Math.cos(angle) * dist,
        Math.sin(angle) * dist - 14,
        Phaser.Math.Between(260, 480)
      );
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    label: string,
    color: string,
    popScale = 1.0
  ): void {
    if (this.floatingTextPool.length === 0) return;
    const txt = this.floatingTextPool[this.floatingTextCursor];
    this.floatingTextCursor = (this.floatingTextCursor + 1) % this.floatingTextPool.length;
    this.tweens.killTweensOf(txt);
    const startX = x + Phaser.Math.Between(-18, 18);
    const driftX = Phaser.Math.Between(-14, 14);
    txt
      .setPosition(startX, y)
      .setText(label)
      .setColor(color)
      .setAlpha(1)
      .setScale(0.55 * popScale)
      .setVisible(true);

    this.tweens.add({
      targets: txt,
      x: startX + driftX * 0.5,
      y: y - 46 * Math.min(1.25, popScale),
      scale: 1.18 * popScale,
      duration: 185,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: txt,
          x: startX + driftX,
          y: y - 82,
          scale: 0.92 * popScale,
          alpha: 0,
          duration: 500,
          ease: 'Quad.easeIn',
          onComplete: () => txt.setVisible(false),
        });
      },
    });
  }

  private spawnAetherOrb(fromX: number, fromY: number, element: AetherElement): void {
    if (this.aetherOrbPool.length === 0) return;
    const orb = this.aetherOrbPool[this.aetherOrbCursor];
    this.aetherOrbCursor = (this.aetherOrbCursor + 1) % this.aetherOrbPool.length;
    this.tweens.killTweensOf(orb);

    const w = this.scale.width || 1280;
    const targetX = w * 0.5 + Phaser.Math.Between(-64, 64);
    const targetY = 38;

    orb
      .setPosition(fromX, fromY)
      .setFillStyle(AETHER_ORB_HEX[element], 1)
      .setAlpha(1)
      .setScale(1.1)
      .setVisible(true);

    this.tweens.add({
      targets: orb,
      x: targetX,
      y: targetY,
      scale: 0.45,
      alpha: 0.25,
      duration: 420,
      ease: 'Quad.easeInOut',
      onComplete: () => orb.setVisible(false),
    });
  }

  // ==================== HUD & RUNTIME SNAPSHOT ====================

  private buildBuffLabels(): string[] {
    const labels: string[] = [];
    if (this.buffs.atkUpTurns > 0) labels.push(`ATK +25% (${this.buffs.atkUpTurns})`);
    if (this.buffs.nextAtkMult > 1.0) labels.push(`NEXT ${this.buffs.nextAtkMult.toFixed(1)}×`);
    if (this.buffs.forceMaxSpeed) labels.push('MAX SPD');
    if (this.buffs.evadeNext) labels.push('EVADE');
    if (this.buffs.absorbRatio > 0) labels.push(`ABSORB ${Math.round(this.buffs.absorbRatio * 100)}%`);
    return labels;
  }

  private buildActiveBadges(): BattleHudBadgeIcon[] {
    const out: BattleHudBadgeIcon[] = [];
    const clsId = this.getActiveScribeClassId();
    const cls = clsId ? contentRegistry.getScribeClass(clsId) : undefined;
    if (cls) {
      out.push({
        id: cls.id,
        label: `${cls.name}: ${cls.passiveDescription}`,
        short: `★ ${cls.name.split(' ')[0]}`,
        kind: 'class',
      });
    }
    const traits = collectSquadTraits(
      this.squad.map((s) => s.monster),
      true
    );
    const seen = new Set<string>();
    for (const t of traits) {
      if (seen.has(t.trait.id) || out.length >= 8) continue;
      seen.add(t.trait.id);
      out.push({
        id: t.trait.id,
        label: `${t.trait.name}: ${t.trait.description}`,
        short: `◆ ${t.trait.name.slice(0, 10)}`,
        kind: 'trait',
      });
    }
    const relics = collectRelics(this.getActiveRelicIds());
    for (const r of relics) {
      if (out.length >= 8) break;
      out.push({
        id: r.id,
        label: `${r.name}: ${r.description}`,
        short: `⌨ ${r.name.slice(0, 10)}`,
        kind: 'relic',
      });
    }
    return out;
  }

  private computeFingerGuideHint(): string | null {
    if (this.save.settings.fingerGuideHints === false) return null;
    if (this.phase !== 'active' && this.phase !== 'capture') return null;

    let expectedChar: string | undefined;
    if (this.phase === 'capture' && this.capture?.active) {
      const w = this.capture.words[this.capture.currentWordIndex] ?? '';
      expectedChar = w[this.capture.typed.length];
    } else if (this.grandVerse?.active) {
      expectedChar = this.grandVerse.phrase[this.grandVerse.typed.length];
    } else if (this.parry?.active) {
      expectedChar = this.parry.word[this.parry.typed.length];
    } else if (this.lockTarget?.kind === 'card') {
      const c = this.cards[this.lockTarget.slotIndex];
      expectedChar = c?.word[c.typed.length];
    } else if (this.lockTarget?.kind === 'catch') {
      expectedChar = CATCH_WORD[this.catchTyped.length];
    }

    if (!expectedChar) return null;
    const idleMs = performance.now() - this.lastKeyProgressAtMs;
    if (this.consecutiveCharTypos < 2 && idleMs < 1600) return null;

    const layoutId = normalizeKeyboardLayout(this.save.settings.keyboardLayout);
    return getFingerGuideForChar(expectedChar, layoutId).summary;
  }

  private syncHud(): void {
    if (!this.hud) return;

    const lead = this.getLeadMember();
    const leadDef = this.getLeadMonsterDef();
    const livingPartyCount = this.squad.filter((m) => m.monster.currentHp > 0).length;
    const squadHud: BattleHudSquadMember[] = this.squad.map((m, idx) => ({
      partyIndex: m.partyIndex,
      name: m.name,
      level: m.monster.level,
      element: m.element,
      currentHp: m.monster.currentHp,
      maxHp: m.monster.maxHp,
      inkBlotHp: m.monster.inkBlotHp ?? 0,
      shieldHp: m.shieldHp,
      pristineBond: m.monster.pristineBond,
      isLead: idx === this.activeSquadIndex,
      statuses: m.statuses,
    }));

    const enemiesHud: BattleHudEnemyState[] = this.enemies.map((e) => {
      const chargeRatio =
        e.attackIntervalMs > 0 ? clamp(e.attackChargeMs / e.attackIntervalMs, 0, 1) : 0;
      const remMs = Math.max(0, e.attackIntervalMs - e.attackChargeMs);
      return {
        slotIndex: e.slotIndex,
        name: e.name,
        level: e.level,
        element: e.element,
        currentHp: e.currentHp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isAlpha: Boolean(e.isAlpha),
        canBeCaught: this.canEnemyBeCaught(e),
        terraShielded: e.terraShielded,
        chargeRatio,
        nextStrikeSec: remMs / 1000,
        intentTargetName: lead.name,
        stunMs: e.stunMs,
        statuses: e.statuses,
        poise: e.poise,
        isTargeted: e.slotIndex === this.targetEnemyIndex,
        catchThresholdRatio: this.getCatchThresholdFor(e),
      };
    });

    const livingEnemies = enemiesHud.filter((e) => e.currentHp > 0);
    const nonStaggered = livingEnemies.filter((e) => !e.poise.isStaggered);
    const soonest = [...nonStaggered].sort((a, b) => a.nextStrikeSec - b.nextStrikeSec)[0];
    const targetHud = enemiesHud[this.targetEnemyIndex] ?? enemiesHud[0];

    const state: BattleHudRenderState = {
      phase: this.phase,
      player: {
        monsterId: lead.monster.monsterId,
        name: lead.name,
        level: lead.monster.level,
        element: lead.element,
        atk: lead.atk,
        def: lead.def,
        spd: lead.spd,
        ability: leadDef.ability,
        signatureSkill: leadDef.signatureSkill,
        equippedMoves: contentRegistry.getMovesForMonster(lead.monster.monsterId, lead.monster.moves),
        currentHp: lead.monster.currentHp,
        maxHp: lead.monster.maxHp,
        inkBlotHp: lead.monster.inkBlotHp ?? 0,
        shieldHp: lead.shieldHp,
        flow: this.flow,
        pristineBond: lead.monster.pristineBond,
        statuses: lead.statuses,
        buffLabels: this.buildBuffLabels(),
        livingPartyCount,
        activePartyIndex: this.activeSquadIndex,
        totalPartyCount: this.squad.length,
        squad: squadHud,
        activeBadges: this.buildActiveBadges(),
      },
      enemy: targetHud,
      enemies: enemiesHud,
      aetherPool: this.aetherPool,
      intent: {
        nextStrikeSec: soonest?.nextStrikeSec ?? 0,
        attackerName: soonest?.name ?? targetHud.name,
        targetName: lead.name,
        allStaggered: livingEnemies.length > 0 && nonStaggered.length === 0,
      },
      cards: this.cards,
      synergyTitle: this.synergyTitle,
      synergyPartnerName: this.synergyPartnerName,
      parry: this.parry,
      catchAvailable: this.isCatchAvailable(),
      catchOutOfOrbs: this.isCatchOutOfOrbs(),
      catchOrb: this.buildCatchOrbHudInfo(),
      catchTyped: this.catchTyped,
      catchTargetName: targetHud?.name,
      swapWordAvailable: this.isSwapWordAvailable(),
      itemWordAvailable: this.isItemWordAvailable(),
      itemTotalCount: getTotalBattleItems(this.save),
      aetherEnabled: this.isAetherModeEnabled(),
      fingerGuideHint: this.computeFingerGuideHint(),
      grandVerse: this.grandVerse?.active
        ? {
            phrase: this.grandVerse.phrase,
            typed: this.grandVerse.typed,
            typos: this.grandVerse.typos,
            remainingSec: this.grandVerse.remainingMs / 1000,
            ratio:
              this.grandVerse.durationMs > 0
                ? this.grandVerse.remainingMs / this.grandVerse.durationMs
                : 0,
            bossName: this.grandVerse.bossName,
            bossMonsterName: this.grandVerse.bossMonsterName,
            bossAccentColor: this.grandVerse.bossAccentColor,
            bossPortraitPath: this.grandVerse.bossPortraitPath,
            bossQuote: this.grandVerse.bossQuote,
            cozyMode: this.grandVerse.cozyUncapped,
          }
        : null,
      capture: this.capture,
      cozyMode: this.save.settings.cozyMode,
      rollingWpm: this.save.stats.rollingWpm,
      cleanStreak: this.cleanWordStreak,
      anyTargetLocked: this.lockTarget !== null,
      enemyPartyPips: this.trainer
        ? {
            total: Math.max(1, this.trainerTotalParty),
            remaining: Math.max(
              0,
              this.enemies.filter((e) => e.currentHp > 0).length + this.trainerQueue.length
            ),
            trainerName: this.trainer.name,
            trainerTitle: this.trainer.title,
          }
        : null,
      bannerMessage: this.endBanner,
    };

    this.hud.render(state);
    this.syncMobileKeyboardHints(livingPartyCount);
  }

  private syncMobileKeyboardHints(livingPartyCount: number): void {
    if (!this.mobileKeyboard) return;
    const isCombatVisible =
      !this.introRunning &&
      !this.outroRunning &&
      !this.battlePickerOverlay &&
      (this.phase === 'active' || this.phase === 'capture');

    let parryChar: string | null = null;
    const attackChars = new Set<string>();
    let spaceHint = false;
    let shiftHint = false;

    if (this.phase === 'capture' && this.capture?.active) {
      const w = this.capture.words[this.capture.currentWordIndex] ?? '';
      const next = w[this.capture.typed.length];
      if (next) attackChars.add(next);
    } else if (this.grandVerse?.active) {
      const next = this.grandVerse.phrase[this.grandVerse.typed.length];
      if (next === ' ') {
        spaceHint = true;
      } else if (next) {
        attackChars.add(next);
        if (/^[A-Z!@#$%^&*()_+{}|:"<>?]$/.test(next)) shiftHint = true;
      }
    } else if (this.phase === 'active') {
      if (this.parry?.active) {
        parryChar = this.parry.word[this.parry.typed.length] ?? null;
      }
      if (this.lockTarget?.kind === 'card') {
        const lockedCard = this.cards[this.lockTarget.slotIndex];
        const next = lockedCard?.word[lockedCard.typed.length];
        if (next) attackChars.add(next);
      } else if (this.lockTarget?.kind === 'catch') {
        const next = CATCH_WORD[this.catchTyped.length];
        if (next) attackChars.add(next);
      } else {
        for (const c of this.cards) {
          if (c.word[0]) attackChars.add(c.word[0]);
        }
      }
    }

    const totalItems = getTotalBattleItems(this.save);
    this.mobileKeyboard.updateHints({
      visible: isCombatVisible,
      parryChar,
      attackChars,
      spaceHint,
      shiftHint,
      catchAvailable: this.isCatchAvailable(),
      swapAvailable: livingPartyCount > 1 && !this.grandVerse?.active,
      itemAvailable: totalItems > 0 && !this.grandVerse?.active,
      itemCount: totalItems,
      canUnlock: Boolean(this.lockTarget && this.lockTarget.kind !== 'parry'),
      isGrandVerse: Boolean(this.grandVerse?.active),
      isCapture: this.phase === 'capture',
    });
  }

  private buildSnapshotSlice() {
    const lead = this.getLeadMember();
    const target = this.getTargetEnemy();
    return {
      screen: (this.phase === 'capture' ? 'capture' : 'battle') as 'battle' | 'capture',
      biome: this.biomeId,
      activeMonster: {
        id: lead.monster.monsterId,
        name: lead.name,
        level: lead.monster.level,
        hp: lead.monster.currentHp,
        maxHp: lead.monster.maxHp,
        inkBlotHp: lead.monster.inkBlotHp ?? 0,
        pristineBond: lead.monster.pristineBond,
      },
      squad: this.squad.map((m, idx) => ({
        id: m.monster.monsterId,
        name: m.name,
        level: m.monster.level,
        hp: m.monster.currentHp,
        maxHp: m.monster.maxHp,
        inkBlotHp: m.monster.inkBlotHp ?? 0,
        pristineBond: m.monster.pristineBond,
        isLead: idx === this.activeSquadIndex,
      })),
      enemyMonster: {
        id: target.monsterId,
        name: target.name,
        level: target.level,
        hp: target.currentHp,
        maxHp: target.maxHp,
        isBoss: target.isBoss,
        poiseCurrent: target.poise.currentPips,
        poiseMax: target.poise.maxPips,
        isStaggered: target.poise.isStaggered,
      },
      enemies: this.enemies.map((e) => ({
        id: e.monsterId,
        name: e.name,
        level: e.level,
        hp: e.currentHp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        poiseCurrent: e.poise.currentPips,
        poiseMax: e.poise.maxPips,
        isStaggered: e.poise.isStaggered,
      })),
      aetherPool: cloneAetherPool(this.aetherPool),
      flow: Math.round(this.flow),
      visibleMoveWords: this.cards.map((c) => c.word),
      activeParryWord: this.parry?.active ? this.parry.word : null,
      captureWords: this.capture?.active ? [...this.capture.words] : null,
    };
  }

  private cleanup(): void {
    this.scale.off('resize', this.handleScaleResize, this);
    this.backdropImg = null;
    this.closeBattleActionPicker();
    window.removeEventListener('keydown', this.handleKeyDown);
    this.safeAudioHook('setBattleDucking', false);
    this.safeAudioHook('setFlowShimmer', false);
    this.safeAudioHook('setCaptureFilter', false);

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
    for (const tw of this.squadIdleTweens) {
      tw?.stop();
    }
    this.squadIdleTweens = [];
    for (const tw of this.enemyIdleTweens) {
      tw?.stop();
    }
    this.enemyIdleTweens = [];

    this.grandVerse = null;
    this.grandVerseGraphics?.destroy();
    this.grandVerseGraphics = null;

    this.particlePool = [];
    this.floatingTextPool = [];
    this.aetherOrbPool = [];

    this.vfx?.destroy();
    this.vfx = null;
    this.cinematic?.destroy();
    this.cinematic = null;

    gameRuntime.setBattleSnapshotProvider(null);
    if (this.mobileKeyboard) {
      this.mobileKeyboard.destroy();
      this.mobileKeyboard = null;
    }
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }
  }
}
