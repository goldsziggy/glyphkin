import Phaser from 'phaser';
import type {
  BattleInitPayload,
  BattleResult,
  BiomeId,
  CharacterDirection,
  PlayerSaveData,
  TrainerPersonaDef,
  ZoneBuildingMarker,
  ZoneInfoSnapshot,
} from '../types';
import {
  computeDojoClinicFee,
  ensureSaveEconomy,
  getOwnedEvolutionCatalysts,
  getTotalCaptureOrbs,
  isCalmBellActive,
} from '../economy/economyEngine';
import {
  findCatalystEvolutionTarget,
  resolveEvolutionTarget,
} from '../data/evolutionCatalog';
import { openTownStoreModal } from '../ui/TownStoreModal';
import { openLexidexViewerModal } from '../ui/LexidexViewerModal';
import { MobileOverworldControls } from '../ui/MobileOverworldControls';
import { playEvolutionSequence } from '../ui/EvolutionCutscene';
import { contentRegistry } from '../data/registry';
import {
  BIOME_ORDER,
  BIOME_WORD_PACK_MAP,
  getContinentForBiome,
  type ContinentId,
} from '../data/biomes';
import { createNewSave, saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import {
  getGymAcolyteVoClip,
  getGymMasterVictoryVoClip,
  getOverworldNpcVoClip,
  getStoryLineVoClip,
  getTrainerQuoteVoClip,
} from '../audio/voiceManifest';
import { ensureMonsterTexture, getMonsterTextureKey } from '../art/fallbackGuard';
import {
  getCharacterTextureKey,
  loadCharacterAtlasLive,
  playCharacterAnim,
  queueCharacterAtlas,
} from '../art/lpcCharacter';
import { openTravelersMirrorModal } from '../ui/TrainerSelectView';
import {
  MAP_CLEARANCES,
  MOVEMENT_SPEEDS,
  SPRITE_ORIGIN_X,
  SPRITE_ORIGIN_Y,
  WORLD_SPRITE_SCALES,
} from '../world/mapMetrics';
import {
  getNavGrid,
  isAnkleBoxWalkable,
  isOutsideExclusionZones,
  resolveChamferedMove,
  sanitizePatrolAnchor,
  type ExclusionZone,
  type NavPoint,
} from '../world/pathfinding';
import { assetStreamer } from '../art/assetStreamer';
import {
  LivingWorldPlugin,
  queueLivingWorldAtlas,
  type LivingEntitySample,
} from '../art/livingWorldPlugin';
import { emitMilestone } from '../api/hostBus';
import {
  ALL_OVERWORLD_MAP_PATHS,
  ALL_OVERWORLD_MAPS,
  ALL_WORLD_TOWNS,
  ARCHIPELAGO_ROUTE_ORDER,
  ARCHIPELAGO_TOWN_CONNECTIONS,
  ARCHIPELAGO_TOWN_ORDER,
  DOJO_INTERIOR_KEY,
  DOJO_INTERIOR_PATH,
  DOJO_INTERIOR_POINTS,
  GYM_INTERIOR_KEY,
  GYM_INTERIOR_PATH,
  GYM_INTERIOR_POINTS,
  INTERIOR_H,
  INTERIOR_W,
  MAINLAND_ROUTE_ORDER,
  MAINLAND_TOWN_ORDER,
  REGION_H,
  REGION_W,
  WORLD_ARCHIPELAGO_MAP_PATH,
  WORLD_REGIONS,
  WORLD_REGION_MAP_PATH,
  WORLD_ROUTE_ORDER,
  WORLD_ROUTES,
  WORLD_TOWN_CONNECTIONS,
  WORLD_TOWN_ORDER,
  computeTrainerRematchSpec,
  getEarnedSealCount,
  getLocalWildSpeciesIds,
  getNextMythicalId,
  getOverworldMapConfig,
  getRegionMonsterRoster,
  getRegionUnlockRequirement,
  getTrainerWinCount,
  hasRegionSeal,
  isGymUnlocked,
  isPlayerSpottedByTrainer,
  isRegionUnlocked,
  isTownMap,
  isWildernessRouteMap,
  pickHiddenTallGrassEncounter,
  pickRegionWildSpawns,
  recordTrainerWin,
  type GymAcolyteConfig,
  type OverworldMapId,
  type OverworldNpcConfig,
  type Point2D,
  type RegionConfig,
  type RegionRoamingSpec,
  type RouteExitConfig,
  type TownMapId,
} from '../world/worldRegions';
import {
  isMapPointWalkable,
  snapToNearestWalkable,
} from '../world/walkability';
import {
  ENCOUNTER_TUNING,
  ROAMING_TUNING,
  canRoamerAggroPlayer,
  createWildGrassStepTracker,
  distanceToRoadCorridorPx,
  getRoadCorridorPoints,
  tickWildGrassEncounter,
  type WildGrassStepTracker,
} from '../world/encounterEngine';
import {
  STORY_BEATS,
  getActiveStoryBeatsForMap,
  getCurrentQuestObjective,
  getRivalStarterId,
  getVisitedMaps,
  markMapVisited,
  markStoryBeatCompleted,
  type StoryBeatDef,
  type StoryDialogueLine,
  type StorySpeakerRole,
} from '../story/storyData';
import '../styles/overworldHud.css';
import {
  ensureOverlayStyles,
  openDojoDialog,
  openPauseOverlay,
  openPostBattleSummary,
  openTraitDraftOverlay,
  type OverlayHandle,
  type PauseTabId,
} from '../ui/Overlays';
import { openDojoDrillModal } from '../ui/DojoDrillModal';
import { openDojoMultiplayerModal } from '../ui/DojoMultiplayerModal';
import { openMultiplayerLobbyModal } from '../ui/MultiplayerLobbyModal';
import { openPeerActionModal } from '../ui/PeerActionModal';
import { openTradeModal } from '../ui/TradeModal';
import { applyAtomicTradeReceipt } from '../multiplayer/tradeEngine';
import { OverworldMultiplayerController } from '../multiplayer/overworldSync';
import {
  buildPartySnapshotsFromSave,
  multiplayerClient,
} from '../multiplayer/multiplayerClient';
import {
  QUICK_EMOTES,
  type RoomPeerSummary,
} from '../multiplayer/types';
import {
  getUnclaimedMilestoneTraitLevels,
  markMilestoneTraitClaimed,
} from '../ui/MoveLoadoutModal';
import { draftTraitChoices } from '../roguelike/traitDrafter';

export interface OverworldInitData {
  battleResult?: BattleResult;
  mpBattleOutcome?: 'won' | 'lost' | 'pvp';
  roamingUid?: string;
  defeatedRoamingUid?: string;
  targetBiome?: BiomeId;
  targetMapId?: OverworldMapId;
}

type OverworldViewMode = 'exterior' | 'gym' | 'dojo';

type NpcSpriteVariant =
  | 'guide'
  | 'trainer'
  | 'sage'
  | 'acolyte'
  | 'master'
  | 'rival'
  | 'villain'
  | 'merchant';

type NpcMicroRole = 'merchant' | 'healer' | 'keysmith' | 'guard' | 'trainer' | 'citizen';

type InteractTarget =
  | { kind: 'dojo_door'; prompt: string }
  | { kind: 'market_door'; prompt: string }
  | { kind: 'gym_door'; prompt: string }
  | { kind: 'route_exit'; exit: RouteExitConfig; prompt: string }
  | { kind: 'exterior_npc'; npc: OverworldNpcConfig; prompt: string }
  | { kind: 'story_beat'; beat: StoryBeatDef; prompt: string }
  | { kind: 'mythical_altar'; prompt: string }
  | { kind: 'gym_exit'; prompt: string }
  | { kind: 'gym_acolyte'; acolyte: GymAcolyteConfig; prompt: string }
  | { kind: 'gym_master'; prompt: string }
  | { kind: 'dojo_exit'; prompt: string }
  | { kind: 'dojo_fountain'; prompt: string }
  | { kind: 'dojo_mirror'; prompt: string }
  | { kind: 'dojo_console'; prompt: string }
  | { kind: 'dojo_lore'; prompt: string }
  | { kind: 'remote_peer'; peerId: string; peerName: string; activeBattleId?: string | null; prompt: string }
  | null;

interface RoamingEntity {
  spec: RegionRoamingSpec;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  labelBg: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  alertGroup: Phaser.GameObjects.Container;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  wanderDir: number;
  wanderPhase: number;
  alerted: boolean;
  alertCooldownMs: number;
  hopPhase: number;
  facingLeft: boolean;
}

interface NpcEntity {
  id: string;
  name: string;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  labelBg: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  badgeText?: Phaser.GameObjects.Text;
  microFx?: Phaser.GameObjects.Text;
  lpcCharId: string;
  dir: CharacterDirection;
  defaultDir: CharacterDirection;
  hasLpc: boolean;
  microRole: NpcMicroRole;
  phase: number;
}

interface StoryActorEntity {
  beat: StoryBeatDef;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  labelBg: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  alertGroup: Phaser.GameObjects.Container;
  lpcCharId: string;
  dir: CharacterDirection;
  hasLpc: boolean;
  phase: number;
}

interface SprintDustPuff {
  ellipse: Phaser.GameObjects.Ellipse;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageMs: number;
  durMs: number;
}

interface PortalBeacon {
  x: number;
  y: number;
  ring: Phaser.GameObjects.Arc;
  innerRing: Phaser.GameObjects.Arc;
  labelBg: Phaser.GameObjects.Rectangle;
  labelText: Phaser.GameObjects.Text;
  baseRadius: number;
  phase: number;
}

interface PendingBattleContext {
  view: OverworldViewMode;
  mapId: OverworldMapId;
  biomeId: BiomeId;
  x: number;
  y: number;
  exteriorReturnPos: Point2D;
  trainerId?: string;
  isGymMaster?: boolean;
  isMythicalAltar?: boolean;
  isStoryBattle?: boolean;
}

interface PendingStoryBeatContext {
  beatId: string;
  mapId: OverworldMapId;
  x: number;
  y: number;
}

const NAMEPLATE_PROXIMITY_PX = 180;
const RESPAWN_COOLDOWN_MS = ROAMING_TUNING.respawnCooldownMs;
const defeatedCooldowns = new Map<string, number>();
const defeatedTrainerIds = new Set<string>();
let mythicalAltarCursor = 0;
let pendingBattleContext: PendingBattleContext | null = null;
let pendingStoryBeat: PendingStoryBeatContext | null = null;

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

function hexToNumber(hex: string): number {
  const cleaned = hex.replace('#', '');
  const parsed = Number.parseInt(cleaned, 16);
  return Number.isNaN(parsed) ? 0x65c957 : parsed;
}

function ensureOverworldStyles(): void {
  ensureOverlayStyles();
}

export class OverworldScene extends Phaser.Scene {
  private initData: OverworldInitData = {};
  private save!: PlayerSaveData;

  private currentMapId: OverworldMapId = 'HomeRowMeadows';
  private currentBiome: BiomeId = 'HomeRowMeadows';
  private viewMode: OverworldViewMode = 'exterior';
  private exteriorReturnPos: Point2D = { x: 885, y: 720 };

  // World layers & dynamic objects rebuilt on every map/interior switch
  private worldContainer!: Phaser.GameObjects.Container;
  private mapImage: Phaser.GameObjects.Image | null = null;
  private mapFallbackRect: Phaser.GameObjects.Rectangle | null = null;
  private portalBeacons: PortalBeacon[] = [];
  private marketStallObjects: Phaser.GameObjects.GameObject[] = [];
  private roamingEntities: RoamingEntity[] = [];
  private npcEntities: NpcEntity[] = [];
  private storyEntities: StoryActorEntity[] = [];
  private gymMasterAceSprite: Phaser.GameObjects.Sprite | null = null;
  private gymMasterAceShadow: Phaser.GameObjects.Ellipse | null = null;
  private mythicalPreviewSprite: Phaser.GameObjects.Sprite | null = null;
  private sprintDustPool: SprintDustPuff[] = [];
  private sprintDustCursor = 0;
  private sprintDustTimerMs = 0;

  // Player & partner follower
  private playerSprite!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private playerX = 885;
  private playerY = 720;
  private playerDir: 'down' | 'up' | 'left' | 'right' = 'down';
  private playerPresetId = 'boy_cobalt';
  private playerLpcReady = false;
  private clickPath: NavPoint[] = [];
  private clickMarker: Phaser.GameObjects.Arc | null = null;
  private followerPath: NavPoint[] = [];
  private patrolExclusionZones: ExclusionZone[] = [];
  private walkAnimTimer = 0;
  private walkFrame = 0;
  private footstepTimer = 0;
  private lastSavedPosX = 885;
  private lastSavedPosY = 720;

  private followerSprite!: Phaser.GameObjects.Sprite;
  private followerShadow!: Phaser.GameObjects.Ellipse;
  private trailPoints: Point2D[] = [];
  private followerX = 850;
  private followerY = 720;
  private followerFacingLeft = true;
  private pristineSparkleTimer = 0;

  // Input & overlays
  private pressedKeys = new Set<string>();
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  private keyupHandler: ((e: KeyboardEvent) => void) | null = null;
  private blurHandler: (() => void) | null = null;

  private hudEl: HTMLDivElement | null = null;
  private mobileControls: MobileOverworldControls | null = null;
  private activeMapWidth = 1600;
  private activeMapHeight = 900;
  private promptEl: HTMLDivElement | null = null;
  private toastEl: HTMLDivElement | null = null;
  private toastTimeout: number | null = null;
  private zoneToastEl: HTMLDivElement | null = null;
  private zoneToastTimeout: number | null = null;

  private activeOverlay: OverlayHandle | null = null;
  private pauseMenuOpen = false;
  private transitioning = false;
  private healChoreographyActive = false;
  private trainerSpotActive = false;
  private spawnGraceMs = 950;
  private exitGraceMs = 900;
  private nearbyTarget: InteractTarget = null;
  private unsubContent: (() => void) | null = null;
  private unsubAppearance: (() => void) | null = null;
  private livingWorld: LivingWorldPlugin | null = null;
  private livingSamples: LivingEntitySample[] = [];
  private prevLivingPlayerX = 885;
  private prevLivingPlayerY = 720;
  private prevLivingFollowerX = 850;
  private prevLivingFollowerY = 720;
  private mpController: OverworldMultiplayerController | null = null;
  private unsubTradeCommit: (() => void) | null = null;
  private unsubPvpStart: (() => void) | null = null;
  private activeTradeId: string | null = null;
  private lastPlayerMoving = false;
  private lastPlayerSprinting = false;
  private wildGrassTracker: WildGrassStepTracker = createWildGrassStepTracker();
  private cleanedUp = false;

  constructor() {
    super('OverworldScene');
  }

  init(data?: OverworldInitData): void {
    this.initData = data ?? {};
  }

  private resolveInitialMapId(save: PlayerSaveData | null): OverworldMapId {
    const savedBiome: BiomeId =
      save?.playerPosition?.biome && WORLD_REGIONS[save.playerPosition.biome]
        ? save.playerPosition.biome
        : 'HomeRowMeadows';
    const savedFlagMap = (save?.flags as unknown as Record<string, unknown> | undefined)?.currentMapId;
    if (this.initData.targetMapId && this.initData.targetMapId in ALL_OVERWORLD_MAP_PATHS) {
      return this.initData.targetMapId;
    }
    if (this.initData.targetBiome && WORLD_REGIONS[this.initData.targetBiome]) {
      return this.initData.targetBiome;
    }
    if (typeof savedFlagMap === 'string' && savedFlagMap in ALL_OVERWORLD_MAP_PATHS) {
      return savedFlagMap as OverworldMapId;
    }
    return savedBiome;
  }

  preload(): void {
    const activeSave = gameRuntime.save ?? saveStore.getCachedSave();
    // Preload the existing player's exact saved map BEFORE create() so frame 1 NEVER shows a dark fallback!
    const initialMapId = this.resolveInitialMapId(activeSave);
    const initialMapAsset = ALL_OVERWORLD_MAP_PATHS[initialMapId];
    if (initialMapAsset && !this.hasValidTexture(initialMapAsset.key)) {
      this.load.image(initialMapAsset.key, initialMapAsset.path);
    }

    // Also ensure Region 1 map is available if BootScene didn't run (e.g. direct dev scene launch)
    const homeMap = WORLD_REGIONS.HomeRowMeadows;
    if (!this.hasValidTexture(homeMap.mapTextureKey)) {
      this.load.image(homeMap.mapTextureKey, homeMap.mapImagePath);
    }

    // Preload interiors if returning from a blackout or gym battle
    if (this.initData.battleResult) {
      if (!this.hasValidTexture(DOJO_INTERIOR_KEY)) {
        this.load.image(DOJO_INTERIOR_KEY, DOJO_INTERIOR_PATH);
      }
      if (!this.hasValidTexture(GYM_INTERIOR_KEY)) {
        this.load.image(GYM_INTERIOR_KEY, GYM_INTERIOR_PATH);
      }
    }

    // Preload active party + initial route wild monster atlases so frame 1 has real sprites & zero blocks
    const preloadMonsterIds = new Set<string>();
    for (const member of activeSave?.party ?? []) {
      if (member.monsterId) preloadMonsterIds.add(member.monsterId);
    }
    const initialCfg = getOverworldMapConfig(initialMapId);
    for (const spec of pickRegionWildSpawns(initialMapId, contentRegistry.getBiomeSpawns(initialCfg.biomeId))) {
      if (spec.monsterId) preloadMonsterIds.add(spec.monsterId);
    }
    for (const id of preloadMonsterIds) {
      const def = contentRegistry.getMonster(id);
      if (def && !def.spriteUrl && !this.textures.exists(def.id)) {
        this.load.atlas(def.id, `./assets/monsters/${def.id}.webp`, `./assets/monsters/${def.id}.json`);
      }
    }

    queueLivingWorldAtlas(this);
    const preset = activeSave?.playerAppearance?.presetId ?? 'boy_cobalt';
    queueCharacterAtlas(this, preset);
    queueCharacterAtlas(this, 'npc_scribe_mentor');
    queueCharacterAtlas(this, 'boss_trainer_homerow');
  }

  create(): void {
    this.cleanedUp = false;
    this.transitioning = false;
    this.healChoreographyActive = false;
    this.trainerSpotActive = false;
    this.pauseMenuOpen = false;
    this.activeOverlay = null;
    this.nearbyTarget = null;
    this.spawnGraceMs = this.initData.battleResult
      ? ENCOUNTER_TUNING.postBattleGraceMs
      : ENCOUNTER_TUNING.entryGraceMs;
    this.exitGraceMs = 1000;
    this.wildGrassTracker = createWildGrassStepTracker(
      this.initData.battleResult
        ? ENCOUNTER_TUNING.postEncounterCooldownMs
        : ENCOUNTER_TUNING.initialGrassCooldownMs
    );

    gameRuntime.setScreen('overworld');
    ensureOverworldStyles();
    this.cameras.main.setRoundPixels(true);
    this.scale.on('resize', this.handleScaleResize, this);

    // Resolve active player save safely
    const existing = gameRuntime.save ?? saveStore.getCachedSave();
    if (existing && existing.party.length > 0) {
      this.save = existing;
    } else {
      const starter = contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
      this.save = createNewSave(starter);
      gameRuntime.setSave(this.save);
    }
    ensureSaveEconomy(this.save);

    if (!this.save.flags.biomeSeals) {
      this.save.flags.biomeSeals = {};
    }
    if (this.save.flags.homeRowSeal) {
      this.save.flags.biomeSeals.HomeRowMeadows = true;
    }

    soundManager.applySettings(this.save.settings);

    // Determine initial mapId & biome (restoring saved route/town state)
    const savedBiome: BiomeId =
      this.save.playerPosition?.biome && WORLD_REGIONS[this.save.playerPosition.biome]
        ? this.save.playerPosition.biome
        : 'HomeRowMeadows';
    const savedFlagMap = (this.save.flags as unknown as Record<string, unknown>).currentMapId;
    const restoredMapId: OverworldMapId =
      this.initData.targetMapId && this.initData.targetMapId in ALL_OVERWORLD_MAPS
        ? this.initData.targetMapId
        : this.initData.targetBiome && WORLD_REGIONS[this.initData.targetBiome]
          ? this.initData.targetBiome
          : typeof savedFlagMap === 'string' && savedFlagMap in ALL_OVERWORLD_MAPS
            ? (savedFlagMap as OverworldMapId)
            : savedBiome;

    this.currentMapId = restoredMapId;
    const initialCfg = getOverworldMapConfig(this.currentMapId);
    this.currentBiome = initialCfg.biomeId;
    this.viewMode = 'exterior';
    this.exteriorReturnPos = {
      x: Phaser.Math.Clamp(
        this.save.playerPosition?.x ?? initialCfg.spawnPoint.x,
        24,
        REGION_W - 24
      ),
      y: Phaser.Math.Clamp(
        this.save.playerPosition?.y ?? initialCfg.spawnPoint.y,
        24,
        REGION_H - 24
      ),
    };
    this.playerX = this.exteriorReturnPos.x;
    this.playerY = this.exteriorReturnPos.y;

    // Process incoming battle result
    const battleResult = this.initData.battleResult;
    const prevContext = pendingBattleContext;
    pendingBattleContext = null;
    const prevStoryBeat = pendingStoryBeat;
    pendingStoryBeat = null;

    let sealJustEarned: { biomeId: BiomeId; sealName: string } | null = null;
    let homeRowSealJustEarned = false;
    let completedStoryBeat: StoryBeatDef | null = null;

    if (battleResult) {
      const roamingUid = this.initData.roamingUid ?? this.initData.defeatedRoamingUid;
      if (roamingUid && (battleResult.outcome === 'won' || battleResult.outcome === 'caught')) {
        defeatedCooldowns.set(roamingUid, Date.now() + RESPAWN_COOLDOWN_MS);
      }

      if (prevStoryBeat) {
        this.currentMapId = prevStoryBeat.mapId;
        this.currentBiome = getOverworldMapConfig(prevStoryBeat.mapId).biomeId;
        this.exteriorReturnPos = { x: prevStoryBeat.x, y: prevStoryBeat.y };
      } else if (prevContext) {
        this.currentMapId = prevContext.mapId;
        this.currentBiome = prevContext.biomeId;
        this.exteriorReturnPos = { ...prevContext.exteriorReturnPos };
      }

      if (battleResult.outcome === 'lost') {
        const autoHealOn = Boolean(
          this.save.settings?.autoHealAfterBattle || this.save.settings?.cozyMode
        );
        if (autoHealOn) {
          this.healPartyFully();
        } else if (this.save.party[0] && this.save.party[0].currentHp <= 0) {
          // Default difficulty blackout: only stabilize lead to 35% HP; rest stay fainted until revived!
          this.save.party[0].currentHp = Math.max(1, Math.ceil(this.save.party[0].maxHp * 0.35));
          void saveStore.save(this.save);
        }
        const localTownBiome = getOverworldMapConfig(this.currentMapId).biomeId;
        const townRegion = WORLD_REGIONS[localTownBiome];
        this.currentMapId = localTownBiome;
        this.currentBiome = localTownBiome;
        this.viewMode = 'dojo';
        this.playerX = DOJO_INTERIOR_POINTS.blackoutSpawn.x;
        this.playerY = DOJO_INTERIOR_POINTS.blackoutSpawn.y;
        this.playerDir = 'up';
        this.exteriorReturnPos = townRegion.dojoDoor
          ? { x: townRegion.dojoDoor.x, y: townRegion.dojoDoor.y + 58 }
          : { ...townRegion.spawnPoint };
        this.save.playerPosition = {
          biome: this.currentBiome,
          x: Math.round(this.exteriorReturnPos.x),
          y: Math.round(this.exteriorReturnPos.y),
        };
        (this.save.flags as unknown as Record<string, unknown>).currentMapId = this.currentMapId;
      } else {
        if (prevStoryBeat) {
          this.viewMode = 'exterior';
          this.playerX = prevStoryBeat.x;
          this.playerY = prevStoryBeat.y;
        } else if (prevContext) {
          this.viewMode = prevContext.view;
          this.playerX = prevContext.x;
          this.playerY = prevContext.y;
        }

        const wonBattle =
          battleResult.outcome === 'won' || battleResult.outcome === 'caught';

        if (prevStoryBeat && wonBattle) {
          const foundBeat = STORY_BEATS.find((b) => b.id === prevStoryBeat.beatId) ?? null;
          if (foundBeat) {
            markStoryBeatCompleted(this.save, foundBeat.id);
            completedStoryBeat = foundBeat;
          }
        }

        if (prevContext?.trainerId && wonBattle) {
          defeatedTrainerIds.add(prevContext.trainerId);
          recordTrainerWin(this.save, prevContext.trainerId);
        }

        const isStoryBeatBattle = Boolean(prevStoryBeat || prevContext?.isStoryBattle);
        const defeatedGymMaster =
          !isStoryBeatBattle &&
          (prevContext?.isGymMaster || battleResult.isBoss) &&
          wonBattle;

        if (defeatedGymMaster) {
          const region = WORLD_REGIONS[this.currentBiome];
          const alreadyHadSeal = hasRegionSeal(this.save, this.currentBiome);
          this.save.flags.biomeSeals[this.currentBiome] = true;
          if (this.currentBiome === 'HomeRowMeadows') {
            this.save.flags.homeRowSeal = true;
          }
          if (!alreadyHadSeal) {
            sealJustEarned = { biomeId: this.currentBiome, sealName: region.sealName };
            homeRowSealJustEarned = this.currentBiome === 'HomeRowMeadows';
            void soundManager.playSfx('act_fanfare', { gain: 0.95 });
            emitMilestone('boss_defeated', {
              biomeId: this.currentBiome,
              sealName: region.sealName,
              enemyId: battleResult.enemyId,
              enemyName: battleResult.enemyName,
              enemyLevel: battleResult.enemyLevel,
              earnedSeals: getEarnedSealCount(this.save),
            });
          }
        }
      }

      void saveStore.save(this.save);
    } else if (this.initData.mpBattleOutcome) {
      const mpOutcome = this.initData.mpBattleOutcome;
      const roamingUid = this.initData.roamingUid ?? this.initData.defeatedRoamingUid;
      if (roamingUid && mpOutcome === 'won') {
        defeatedCooldowns.set(roamingUid, Date.now() + RESPAWN_COOLDOWN_MS);
      }

      if (prevStoryBeat) {
        this.currentMapId = prevStoryBeat.mapId;
        this.currentBiome = getOverworldMapConfig(prevStoryBeat.mapId).biomeId;
        this.exteriorReturnPos = { x: prevStoryBeat.x, y: prevStoryBeat.y };
      } else if (prevContext) {
        this.currentMapId = prevContext.mapId;
        this.currentBiome = prevContext.biomeId;
        this.exteriorReturnPos = { ...prevContext.exteriorReturnPos };
      }

      if (mpOutcome === 'lost') {
        const autoHealOn = Boolean(
          this.save.settings?.autoHealAfterBattle || this.save.settings?.cozyMode
        );
        if (autoHealOn) {
          this.healPartyFully();
        } else if (this.save.party[0] && this.save.party[0].currentHp <= 0) {
          this.save.party[0].currentHp = Math.max(1, Math.ceil(this.save.party[0].maxHp * 0.35));
        }
        const localTownBiome = getOverworldMapConfig(this.currentMapId).biomeId;
        const townRegion = WORLD_REGIONS[localTownBiome];
        this.currentMapId = localTownBiome;
        this.currentBiome = localTownBiome;
        this.viewMode = 'dojo';
        this.playerX = DOJO_INTERIOR_POINTS.blackoutSpawn.x;
        this.playerY = DOJO_INTERIOR_POINTS.blackoutSpawn.y;
        this.playerDir = 'up';
        this.exteriorReturnPos = townRegion.dojoDoor
          ? { x: townRegion.dojoDoor.x, y: townRegion.dojoDoor.y + 58 }
          : { ...townRegion.spawnPoint };
      } else {
        if (prevStoryBeat) {
          this.viewMode = 'exterior';
          this.playerX = prevStoryBeat.x;
          this.playerY = prevStoryBeat.y;
        } else if (prevContext) {
          this.viewMode = prevContext.view;
          this.playerX = prevContext.x;
          this.playerY = prevContext.y;
        }
        if (mpOutcome === 'won') {
          if (prevStoryBeat) {
            const foundBeat = STORY_BEATS.find((b) => b.id === prevStoryBeat.beatId) ?? null;
            if (foundBeat) {
              markStoryBeatCompleted(this.save, foundBeat.id);
              completedStoryBeat = foundBeat;
            }
          }
          if (prevContext?.trainerId) {
            defeatedTrainerIds.add(prevContext.trainerId);
            recordTrainerWin(this.save, prevContext.trainerId);
          }
        }
      }
      void saveStore.save(this.save);
    }

    markMapVisited(this.save, this.currentMapId);
    (this.save.flags as unknown as Record<string, unknown>).currentMapId = this.currentMapId;

    this.lastSavedPosX = this.playerX;
    this.lastSavedPosY = this.playerY;

    // Generate crisp pixel spritesheets for player, NPC archetypes & split-prop market stalls
    this.ensurePlayerSpriteSheet();
    this.ensureNpcSpriteSheets();
    this.ensureMarketStallTextures();

    this.worldContainer = this.add.container(0, 0);
    this.buildPlayerAndFollower();
    this.initSprintDustPool();
    this.mountHud();
    this.installInputListeners();

    // Render active view immediately & stream required region/interior assets cleanly
    this.renderCurrentView();
    this.playMusicForCurrentView();
    void this.ensureAssetsForCurrentView();

    this.unsubContent = gameRuntime.onContentUpdated(() => {
      if (this.cleanedUp) return;
      if (this.viewMode === 'exterior') {
        this.rebuildRoamingSpawns();
      }
      this.refreshFollowerTexture();
      this.refreshHud();
      this.showToast('World content updated live!');
    });

    this.unsubAppearance = gameRuntime.onAppearanceChanged((appearance) => {
      if (this.cleanedUp) return;
      this.applyPlayerLpcAppearance(appearance.presetId);
      this.refreshHud();
    });

    // Click / Tap-to-Walk using 2D NavGrid A* pathfinding (coexists cleanly with WASD/Arrows)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.activeOverlay || this.pauseMenuOpen || this.transitioning || this.healChoreographyActive) return;
      if (pointer.rightButtonDown()) return;
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

      // Direct click on a City's Scribe Market Stall opens TownStoreModal cleanly
      if (this.viewMode === 'exterior') {
        const mapCfg = getOverworldMapConfig(this.currentMapId);
        if (
          mapCfg.marketDoor &&
          Math.abs(wp.x - mapCfg.marketDoor.x) <= 62 &&
          wp.y >= mapCfg.marketDoor.y - 72 &&
          wp.y <= mapCfg.marketDoor.y + 22
        ) {
          this.clickPath = [];
          this.openMarketStoreModal(mapCfg);
          return;
        }
      }

      const walkMapId = this.getActiveWalkMapId();
      const path = getNavGrid(walkMapId).findPath(this.playerX, this.playerY, wp.x, wp.y);
      if (path.length > 0) {
        this.clickPath = path;
        const dest = path[path.length - 1];
        this.showClickMoveMarker(dest.x, dest.y);
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    // Mount live multiplayer overworld presence, emotes & invite HUD (zero footprint when Offline)
    this.mpController = new OverworldMultiplayerController({
      scene: this,
      getLocalState: () => ({
        mapId: this.currentMapId,
        biome: this.currentBiome,
        viewMode: this.viewMode,
        x: this.playerX,
        y: this.playerY,
        vx: 0,
        vy: 0,
        dir: this.playerDir,
        anim: this.lastPlayerMoving ? (this.lastPlayerSprinting ? 'run' : 'walk') : 'idle',
        status:
          this.viewMode === 'gym'
            ? 'in_gym'
            : this.viewMode === 'dojo'
              ? 'in_dojo'
              : 'exploring',
      }),
      onOpenLobby: () => this.openMultiplayerLobby(),
      onWarpToMap: (mapId, biome, viewMode) => this.warpToFriendMap(mapId, biome, viewMode),
      onPeerInteractMenu: (peer) => this.openRemotePeerMenu(peer),
      onJoinCoopBattle: (battleId, label, biomeId) => this.joinCoopBattleFromOverworld(battleId, label, biomeId),
      onTradeSessionUpdate: (session) => {
        if (session.phase === 'cancelled' || session.phase === 'aborted') {
          this.activeTradeId = null;
          if (session.reason) this.showToast(session.reason, 2600);
          return;
        }
        if (this.activeTradeId === session.tradeId) return;
        if (session.phase === 'invited' || session.phase === 'negotiating' || session.phase === 'locked') {
          this.activeTradeId = session.tradeId;
          this.activeOverlay?.close();
          this.pressedKeys.clear();
          this.setHudVisible(false);
          this.activeOverlay = openTradeModal({
            save: this.save,
            initialSession: session,
            onClose: () => {
              this.activeTradeId = null;
              this.activeOverlay = null;
              this.setHudVisible(true);
              this.refreshHud();
              this.refreshFollowerTexture();
            },
          });
        }
      },
      onAcceptPvpInvite: (invite) => {
        multiplayerClient.respondPvp(
          invite.inviteId,
          true,
          buildPartySnapshotsFromSave(this.save)
        );
        this.transitioning = true;
        this.scene.start('MultiplayerBattleScene', {
          mode: 'pvp',
          biomeId: invite.biomeId,
          returnScene: 'OverworldScene',
        });
      },
      onJoinDojoChallenge: (ch) => {
        this.openDojoMultiplayerOverlay(ch, ch.kind);
      },
      onJoinCoopExpedition: () => {
        const exp = multiplayerClient.getActiveExpedition();
        if (exp) {
          this.save.activeRunSnapshot = exp.run;
          this.scene.start('TrailMapScene', { run: exp.run });
        }
      },
    });

    this.unsubPvpStart = multiplayerClient.onPvpUpdate((duel, ended) => {
      if (this.cleanedUp || this.transitioning || ended) return;
      if (duel.phase === 'countdown' || duel.phase === 'active') {
        this.transitioning = true;
        this.pressedKeys.clear();
        this.persistPositionNow();
        this.scene.start('MultiplayerBattleScene', {
          mode: 'pvp',
          duelId: duel.duelId,
          biomeId: duel.biomeId,
          returnScene: 'OverworldScene',
        });
      }
    });

    this.unsubTradeCommit = multiplayerClient.onTradeCommit((receipt) => {
      if (this.cleanedUp) return;
      const res = applyAtomicTradeReceipt(this.save, receipt);
      if (!res.applied || !res.receivedMonster) return;
      void saveStore.save(this.save);
      this.refreshHud();
      this.refreshFollowerTexture();
      const monDef = contentRegistry.getMonster(res.receivedMonster.monsterId);
      this.showToast(
        `🔄 Received ${monDef?.name ?? res.receivedMonster.monsterId} from ${receipt.fromPeerName} (+20% Traded Bond XP)!`,
        4200
      );
      if (res.evolutionRecord) {
        void playEvolutionSequence([res.evolutionRecord]).then(() => {
          if (!this.cleanedUp) {
            void saveStore.save(this.save);
            this.refreshHud();
            this.refreshFollowerTexture();
          }
        });
      }
    });

    // Show post-battle summary (and Pokémon-style Evolution Mini Cutscenes!) if returning from combat
    if (battleResult) {
      this.setHudVisible(false);
      const finishPostBattle = () => {
        this.activeOverlay = null;
        this.setHudVisible(true);
        this.refreshHud();
        this.refreshFollowerTexture();
        if (this.viewMode === 'gym') {
          this.renderCurrentView();
        } else if (this.viewMode === 'exterior') {
          this.rebuildStoryActors();
        }

        if (completedStoryBeat?.battle?.victoryDialogue?.length) {
          this.openStoryDialogueModal(
            completedStoryBeat.battle.victoryDialogue,
            () => {
              this.rebuildStoryActors();
              this.refreshHud();
              this.checkAutoEnterStoryBeats();
            },
            'Continue',
            { beatId: completedStoryBeat.id, phase: 'victory' }
          );
          return;
        }

        if (sealJustEarned) {
          const total = getEarnedSealCount(this.save);
          const sealRegion = WORLD_REGIONS[this.currentBiome];
          const gm = sealRegion?.gymMaster;
          const bossPersona = contentRegistry.getScribeMasterForBiome(this.currentBiome);
          this.showToast(
            `★ Earned the ${sealJustEarned.sealName}! (${total}/${BIOME_ORDER.length} Gym Seals — check [M] World Map for newly unlocked routes!)`,
            5200
          );
          if (gm?.victoryLine) {
            this.openDialogueModal({
              speaker: bossPersona ? `${bossPersona.title} ${bossPersona.name}` : gm.name,
              subtitle: `★ ${sealJustEarned.sealName} Awarded · ${total}/${BIOME_ORDER.length} Gym Seals`,
              body: gm.victoryLine,
              accentColor: bossPersona?.accentColor ?? '#ffd754',
              voClip: getGymMasterVictoryVoClip(gm.id),
            });
          }
        } else if (battleResult.outcome === 'lost') {
          const dojoLabel =
            WORLD_REGIONS[this.currentBiome].dojoDoor?.label ??
            `${WORLD_REGIONS[this.currentBiome].townName} Dojo`;
          const autoHealOn = Boolean(
            this.save.settings?.autoHealAfterBattle || this.save.settings?.cozyMode
          );
          this.showToast(
            autoHealOn
              ? `Restored at ${dojoLabel} — 100% HP & Ink Blot cleansed!`
              : `Returned to ${dojoLabel} — lead stabilized at 35% HP. Stock up on Potions & Revives at the Market!`,
            4200
          );
        } else {
          this.checkAutoEnterStoryBeats();
        }
      };

      const processCampaignMilestoneTraits = (onDone: () => void) => {
        if (this.cleanedUp) return;
        const targetMon = this.save.party.find((m) => getUnclaimedMilestoneTraitLevels(m).length > 0);
        if (!targetMon) {
          onDone();
          return;
        }
        const milestoneLv = getUnclaimedMilestoneTraitLevels(targetMon)[0];
        const ownedTraits = Array.from(
          new Set(this.save.party.flatMap((m) => m.traitIds ?? []))
        );
        const choices = draftTraitChoices(this.save.party, ownedTraits, 3);
        if (choices.length === 0) {
          markMilestoneTraitClaimed(targetMon, milestoneLv);
          void saveStore.save(this.save);
          processCampaignMilestoneTraits(onDone);
          return;
        }
        let rerollsLeft = 1;
        this.activeOverlay = openTraitDraftOverlay({
          targetMember: targetMon,
          squad: this.save.party,
          choices,
          rerollsRemaining: rerollsLeft,
          onReroll: () => {
            rerollsLeft = Math.max(0, rerollsLeft - 1);
            return {
              choices: draftTraitChoices(this.save.party, ownedTraits, 3),
              rerollsRemaining: rerollsLeft,
            };
          },
          onSelect: (trait) => {
            this.activeOverlay = null;
            if (!targetMon.traitIds) targetMon.traitIds = [];
            if (!targetMon.traitIds.includes(trait.id)) {
              targetMon.traitIds.push(trait.id);
            }
            markMilestoneTraitClaimed(targetMon, milestoneLv);
            void saveStore.save(this.save);
            processCampaignMilestoneTraits(onDone);
          },
        });
      };

      this.activeOverlay = openPostBattleSummary({
        result: battleResult,
        homeRowSealJustEarned,
        onDismiss: () => {
          this.activeOverlay = null;
          if (battleResult.evolutions && battleResult.evolutions.length > 0) {
            void playEvolutionSequence(battleResult.evolutions).then(() => {
              if (!this.cleanedUp) {
                processCampaignMilestoneTraits(finishPostBattle);
              }
            });
            return;
          }
          processCampaignMilestoneTraits(finishPostBattle);
        },
      });
    } else if (completedStoryBeat?.battle?.victoryDialogue?.length) {
      const doneBeat = completedStoryBeat;
      this.time.delayedCall(220, () => {
        if (!this.cleanedUp) {
          this.openStoryDialogueModal(
            doneBeat.battle!.victoryDialogue,
            () => {
              this.rebuildStoryActors();
              this.refreshHud();
              this.checkAutoEnterStoryBeats();
            },
            'Continue',
            { beatId: doneBeat.id, phase: 'victory' }
          );
        }
      });
    } else {
      // Auto-trigger chapter opening / coronation beats on fresh map entry
      this.time.delayedCall(220, () => {
        if (!this.cleanedUp) {
          this.checkAutoEnterStoryBeats();
        }
      });
    }
  }

  private getActiveWalkMapId(): string {
    if (this.viewMode === 'gym') return 'gym_interior';
    if (this.viewMode === 'dojo') return 'dojo_interior';
    return this.currentMapId;
  }

  private isRouteExitUnlocked(exit: RouteExitConfig): boolean {
    if (this.save.settings?.veteranMode) return true;
    if (exit.requiredSeals > 0 && exit.targetBiome !== this.currentBiome && isRegionUnlocked(this.save, exit.targetBiome)) {
      return true;
    }
    return getEarnedSealCount(this.save) >= exit.requiredSeals;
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

  private healPartyFully(): void {
    for (const member of this.save.party) {
      member.currentHp = member.maxHp;
      member.inkBlotHp = 0;
    }
    void saveStore.save(this.save);
  }

  private async ensureAssetsForCurrentView(): Promise<void> {
    const mapAtCall = this.currentMapId;
    const cfgAtCall = getOverworldMapConfig(mapAtCall);
    const biomeAtCall = cfgAtCall.biomeId;
    const viewAtCall = this.viewMode;

    // Collect every monster species actually visible on this map/view so NONE ever fall back to blocks!
    const requiredMonsterIds = new Set<string>();
    for (const member of this.save.party) {
      if (member.monsterId) requiredMonsterIds.add(member.monsterId);
    }
    if (viewAtCall === 'exterior') {
      const spawns = pickRegionWildSpawns(mapAtCall, contentRegistry.getBiomeSpawns(biomeAtCall));
      for (const spec of spawns) {
        if (spec.monsterId) requiredMonsterIds.add(spec.monsterId);
      }
      if (cfgAtCall.mythicalAltar) {
        const altarBiome: BiomeId = biomeAtCall === 'PrismaticSpire' ? 'PrismaticSpire' : 'InkwellAbyss';
        const nextMythic = getNextMythicalId(this.save, mythicalAltarCursor, altarBiome);
        if (nextMythic?.monsterId) requiredMonsterIds.add(nextMythic.monsterId);
      }
    } else if (viewAtCall === 'gym') {
      const townRegion = WORLD_REGIONS[biomeAtCall];
      if (townRegion?.gymMaster?.monsterId) {
        requiredMonsterIds.add(townRegion.gymMaster.monsterId);
      }
      for (const gid of townRegion?.gymMaster?.guardIds ?? []) {
        requiredMonsterIds.add(gid);
      }
    }

    // Load map texture first & reveal immediately (never block map background behind 20+ monster atlases!)
    await assetStreamer.ensureWorldMapLoaded(this, mapAtCall);
    if (this.cleanedUp) return;
    if (this.currentMapId === mapAtCall && this.viewMode === viewAtCall) {
      this.applyActiveMapTexture();
    }

    const baseTasks: Array<Promise<void>> = [
      assetStreamer.ensureBiomeLoaded(this, biomeAtCall),
    ];
    if (viewAtCall === 'gym' || viewAtCall === 'dojo') {
      baseTasks.push(assetStreamer.ensureOverworldInteriorsLoaded(this));
    }

    await Promise.all(baseTasks);
    if (this.cleanedUp) return;

    // Load exact monster atlases required on this map AFTER ensureBiomeLoaded so eviction never drops them!
    if (requiredMonsterIds.size > 0) {
      await assetStreamer.ensureMonsterAtlasesLoaded(this, Array.from(requiredMonsterIds));
    }
    if (this.cleanedUp) return;

    // Refresh map image & sprites if still on the same view
    if (this.currentMapId === mapAtCall && this.viewMode === viewAtCall) {
      this.applyActiveMapTexture();
      this.refreshFollowerTexture();
      if (this.viewMode === 'exterior') {
        this.rebuildRoamingSpawns();
        this.refreshMythicalPreviewSprite();
      } else if (this.viewMode === 'gym') {
        this.refreshGymMasterAceTexture();
      }
    }

    // Silently prefetch interiors & adjacent connected map WebPs ONLY (never evict active route monsters!)
    void assetStreamer.ensureOverworldInteriorsLoaded(this);
    for (const exit of cfgAtCall.routeExits) {
      if (this.isRouteExitUnlocked(exit)) {
        void assetStreamer.ensureWorldMapLoaded(this, exit.targetMapId);
      }
    }
  }

  // ============================================================================
  // Crisp Pixel Character & NPC Sprite Sheets
  // ============================================================================

  private ensurePlayerSpriteSheet(): void {
    const key = 'gk_scribe_player';
    if (this.textures.exists(key)) return;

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

        px(ox, oy, 11, 25 + leftLegOff, 4, 4, outline);
        px(ox, oy, 12, 26 + leftLegOff, 2, 2, shoe);
        px(ox, oy, 17, 25 + rightLegOff, 4, 4, outline);
        px(ox, oy, 18, 26 + rightLegOff, 2, 2, shoe);

        px(ox, oy, 11, 22 + bob, 10, 4, outline);
        px(ox, oy, 12, 23 + bob, 8, 2, pants);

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

        px(ox, oy, 10, 14 + bob, 12, 9, outline);
        px(ox, oy, 11, 15 + bob, 10, 7, tunic);
        px(ox, oy, 14, 15 + bob, 4, 2, '#d9eefc');
        if (dir === 'down') {
          px(ox, oy, 11, 16 + bob, 2, 5, pack);
          px(ox, oy, 19, 16 + bob, 2, 5, pack);
        }

        const armSwingL = col === 1 ? 1 : col === 2 ? -1 : 0;
        const armSwingR = -armSwingL;
        px(ox, oy, 8, 15 + bob + armSwingL, 3, 6, outline);
        px(ox, oy, 9, 16 + bob + armSwingL, 1, 4, skin);
        px(ox, oy, 21, 15 + bob + armSwingR, 3, 6, outline);
        px(ox, oy, 22, 16 + bob + armSwingR, 1, 4, skin);

        px(ox, oy, 9, 5 + bob, 14, 10, outline);
        px(ox, oy, 10, 6 + bob, 12, 8, dir === 'up' ? hair : skin);

        if (dir === 'down') {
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

        px(ox, oy, 8, 3 + bob, 16, 5, outline);
        px(ox, oy, 9, 4 + bob, 14, 3, capMain);
        px(ox, oy, 11, 4 + bob, 9, 1, capLight);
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

  private ensureNpcSpriteSheets(): void {
    const palettes: Record<
      NpcSpriteVariant,
      {
        hat: string;
        hatLight: string;
        tunic: string;
        trim: string;
        hair: string;
        crown?: boolean;
        spikyHair?: boolean;
        visor?: boolean;
      }
    > = {
      guide: { hat: '#2c8c58', hatLight: '#58c986', tunic: '#266b46', trim: '#f2e4ba', hair: '#4a2e1d' },
      trainer: { hat: '#c44237', hatLight: '#f07167', tunic: '#9c2f27', trim: '#ffd754', hair: '#2c221d' },
      sage: { hat: '#5c469c', hatLight: '#977ee6', tunic: '#3e2d6e', trim: '#e2b878', hair: '#d8dee8' },
      acolyte: { hat: '#b8681f', hatLight: '#f0a24b', tunic: '#7a2520', trim: '#ffd754', hair: '#38251a' },
      master: {
        hat: '#d49a2a',
        hatLight: '#ffe57a',
        tunic: '#4a1b5c',
        trim: '#ffd754',
        hair: '#221c29',
        crown: true,
      },
      rival: {
        hat: '#a31c24',
        hatLight: '#ff5252',
        tunic: '#c72c35',
        trim: '#ffd754',
        hair: '#2e1a1a',
        spikyHair: true,
      },
      villain: {
        hat: '#2c1442',
        hatLight: '#6e3ba3',
        tunic: '#3b1c54',
        trim: '#d6336c',
        hair: '#1a1124',
        visor: true,
      },
      merchant: {
        hat: '#b8741e',
        hatLight: '#f7b538',
        tunic: '#7c4b1a',
        trim: '#ffe285',
        hair: '#3b2416',
      },
    };

    (Object.keys(palettes) as NpcSpriteVariant[]).forEach((variant) => {
      const key = `gk_npc_${variant}`;
      if (this.textures.exists(key)) return;

      const pal = palettes[variant];
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const px = (x: number, y: number, w: number, h: number, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      };

      const outline = '#161b24';
      const skin = '#f5c79e';

      // Boots & legs
      px(11, 25, 4, 4, outline);
      px(12, 26, 2, 2, variant === 'villain' ? '#241433' : '#3c2a1f');
      px(17, 25, 4, 4, outline);
      px(18, 26, 2, 2, variant === 'villain' ? '#241433' : '#3c2a1f');
      px(11, 22, 10, 4, outline);
      px(12, 23, 8, 2, variant === 'villain' ? '#1c1429' : '#2a3545');

      // Tunic / Jacket / Syndicate Coat
      px(9, 14, 14, 9, outline);
      px(10, 15, 12, 7, pal.tunic);
      if (variant === 'rival') {
        // Crimson/gold athletic jacket with gold collar, zipper & shoulder stripes
        px(10, 15, 12, 2, '#ffd754');
        px(15, 15, 2, 7, '#ffd754');
        px(10, 20, 12, 2, '#8a1a21');
      } else if (variant === 'villain') {
        // Dark-violet Team Redact coat with crimson emblem & high collar
        px(10, 15, 12, 2, '#5e2c8a');
        px(14, 17, 4, 4, pal.trim);
        px(15, 18, 2, 2, '#1a1124');
      } else {
        px(14, 15, 4, 7, pal.trim);
      }

      // Arms
      px(7, 15, 3, 6, outline);
      px(8, 16, 1, 4, variant === 'villain' ? '#5e2c8a' : variant === 'rival' ? '#c72c35' : skin);
      px(22, 15, 3, 6, outline);
      px(23, 16, 1, 4, variant === 'villain' ? '#5e2c8a' : variant === 'rival' ? '#c72c35' : skin);

      // Head & eyes / visor
      px(9, 6, 14, 9, outline);
      px(10, 7, 12, 7, skin);
      px(10, 7, 12, 2, pal.hair);
      if (pal.visor) {
        // Glowing Team Redact tactical visor across eyes
        px(10, 9, 12, 3, outline);
        px(11, 10, 10, 2, '#ff3366');
        px(12, 10, 4, 1, '#ff99b8');
      } else {
        px(12, 10, 2, 2, outline);
        px(18, 10, 2, 2, outline);
      }

      // Hair / Hat / Crown / Hood
      if (pal.spikyHair) {
        // Crisp spiky Rival hair silhouette (no hat)
        px(8, 4, 16, 4, outline);
        px(9, 5, 14, 3, pal.hair);
        px(9, 2, 3, 3, outline);
        px(10, 3, 2, 2, '#4f2222');
        px(14, 1, 4, 4, outline);
        px(15, 2, 2, 3, '#6b2828');
        px(20, 2, 3, 3, outline);
        px(20, 3, 2, 2, '#4f2222');
        px(8, 7, 2, 3, pal.hair);
        px(22, 7, 2, 3, pal.hair);
      } else if (pal.crown) {
        px(9, 2, 14, 5, outline);
        px(10, 4, 12, 2, pal.hat);
        px(10, 2, 2, 2, pal.hatLight);
        px(15, 2, 2, 2, pal.hatLight);
        px(20, 2, 2, 2, pal.hatLight);
      } else {
        px(8, 3, 16, 5, outline);
        px(9, 4, 14, 3, pal.hat);
        px(11, 4, 9, 1, pal.hatLight);
      }

      this.textures.addCanvas(key, canvas);
    });
  }

  /**
   * Builds crisp pixel-craft Split-Prop Y-Sorted Market Stall textures once:
   * - `gk_market_counter` (depth = stallY): grounded oak counter with potions, coin jars & cloaks
   * - `gk_market_awning` (depth = stallY + 34): striped amber canopy eaves so Trainer head tucks behind!
   */
  private ensureMarketStallTextures(): void {
    if (!this.textures.exists('gk_market_counter')) {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 36;
      const ctx = c.getContext('2d');
      if (ctx) {
        const px = (x: number, y: number, w: number, h: number, col: string) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        // Ground contact shadow + walnut frame
        px(4, 30, 88, 5, 'rgba(13,21,32,0.42)');
        px(6, 12, 84, 21, '#1c1512');
        // Oak plank front apron
        px(8, 18, 80, 13, '#7a4b25');
        px(8, 22, 80, 2, '#5e3718');
        px(8, 27, 80, 2, '#5e3718');
        px(24, 18, 2, 13, '#4c2b12');
        px(48, 18, 2, 13, '#4c2b12');
        px(72, 18, 2, 13, '#4c2b12');
        // Brass rivet trim & top tabletop
        px(6, 11, 84, 7, '#1c1512');
        px(8, 12, 80, 5, '#b87d44');
        px(8, 12, 80, 2, '#dba363');
        // Goods on counter: emerald tea jar, gold coin pouch, azure prism box, folded cape
        px(13, 5, 9, 8, '#1c1512');
        px(14, 6, 7, 6, '#38e88c');
        px(16, 4, 3, 2, '#e2b878');
        px(28, 6, 10, 7, '#1c1512');
        px(29, 7, 8, 5, '#f7b538');
        px(31, 8, 4, 2, '#fff2b2');
        px(54, 5, 11, 8, '#1c1512');
        px(55, 6, 9, 6, '#4cc3ff');
        px(57, 7, 5, 2, '#d8f6ff');
        px(71, 6, 12, 7, '#1c1512');
        px(72, 7, 10, 5, '#c9492c');
        px(72, 9, 10, 2, '#ffd754');
      }
      this.textures.addCanvas('gk_market_counter', c);
    }

    if (!this.textures.exists('gk_market_awning')) {
      const c = document.createElement('canvas');
      c.width = 112;
      c.height = 72;
      const ctx = c.getContext('2d');
      if (ctx) {
        const px = (x: number, y: number, w: number, h: number, col: string) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        // Wooden canopy posts (left & right corners down to base)
        px(10, 24, 6, 44, '#1c1512');
        px(11, 25, 4, 42, '#6b3f1d');
        px(96, 24, 6, 44, '#1c1512');
        px(97, 25, 4, 42, '#6b3f1d');

        // Striped amber & cream canvas awning roof
        px(4, 6, 104, 24, '#1c1512');
        for (let i = 0; i < 10; i++) {
          const sx = 6 + i * 10;
          const isAmber = i % 2 === 0;
          px(sx, 8, 10, 15, isAmber ? '#f7b538' : '#fff0c7');
          px(sx, 8, 10, 3, isAmber ? '#ffd76e' : '#ffffff');
          // Scalloped bottom valance
          px(sx, 23, 10, 5, isAmber ? '#cf8a1d' : '#dec894');
          px(sx + 1, 28, 8, 2, '#1c1512');
        }
        // Hanging Brass Coin / Bag Crest Plaque centered on awning eaves
        px(44, 2, 24, 15, '#1c1512');
        px(46, 4, 20, 11, '#4c2c12');
        px(47, 5, 18, 9, '#2b1a0c');
        // Embossed gold Coin Nib emblem
        px(52, 6, 8, 7, '#f7b538');
        px(54, 7, 4, 5, '#fff3ba');
        px(55, 8, 2, 3, '#cf8a1d');
      }
      this.textures.addCanvas('gk_market_awning', c);
    }
  }

  /** Pre-allocates 8 Sprint Dust-Puff ellipses recycled in-place (ZERO mid-frame GC) */
  private initSprintDustPool(): void {
    this.destroySprintDustPool();
    for (let i = 0; i < 8; i++) {
      const ellipse = this.add
        .ellipse(-999, -999, 10, 6, 0xe8d9b8, 0)
        .setVisible(false)
        .setDepth(10);
      this.sprintDustPool.push({
        ellipse,
        active: false,
        x: -999,
        y: -999,
        vx: 0,
        vy: 0,
        ageMs: 0,
        durMs: 320,
      });
    }
    this.sprintDustCursor = 0;
    this.sprintDustTimerMs = 0;
  }

  private destroySprintDustPool(): void {
    for (let i = 0; i < this.sprintDustPool.length; i++) {
      this.sprintDustPool[i].ellipse.destroy();
    }
    this.sprintDustPool = [];
  }

  private emitSprintDustPuff(): void {
    if (this.sprintDustPool.length === 0) return;
    const slot = this.sprintDustPool[this.sprintDustCursor];
    this.sprintDustCursor = (this.sprintDustCursor + 1) % this.sprintDustPool.length;

    const backX = this.playerDir === 'left' ? 1 : this.playerDir === 'right' ? -1 : 0;
    const backY = this.playerDir === 'up' ? 1 : this.playerDir === 'down' ? -1 : 0;
    const jitter = ((this.sprintDustCursor & 1) === 0 ? 1 : -1) * 4;

    slot.active = true;
    slot.x = Math.round(this.playerX + backX * 8 + (backX === 0 ? jitter : 0));
    slot.y = Math.round(this.playerY + 1 + backY * 4);
    slot.vx = backX * 26 + jitter * 2.2;
    slot.vy = backY * 14 - 14;
    slot.ageMs = 0;
    slot.durMs = 300;

    slot.ellipse
      .setFillStyle(this.viewMode === 'exterior' ? 0xe8d9b8 : 0xcfc4ad, 0.72)
      .setPosition(slot.x, slot.y)
      .setScale(0.75)
      .setAlpha(0.72)
      .setDepth(Math.max(4, Math.round(this.playerY) - 2))
      .setVisible(true);
  }

  private updateSprintDustPool(deltaMs: number, dtSec: number): void {
    for (let i = 0; i < this.sprintDustPool.length; i++) {
      const p = this.sprintDustPool[i];
      if (!p.active) continue;
      p.ageMs += deltaMs;
      if (p.ageMs >= p.durMs) {
        p.active = false;
        p.ellipse.setVisible(false);
        continue;
      }
      const u = p.ageMs / p.durMs;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.ellipse
        .setPosition(Math.round(p.x), Math.round(p.y))
        .setScale(0.75 + u * 0.85)
        .setAlpha((1 - u) * 0.7);
    }
  }

  // ============================================================================
  // Player & Lead Partner Follower
  // ============================================================================

  private buildPlayerAndFollower(): void {
    this.playerPresetId = this.save?.playerAppearance?.presetId || 'boy_cobalt';
    this.playerLpcReady = false;
    this.clickPath = [];
    this.followerPath = [];

    this.playerShadow = this.add
      .ellipse(this.playerX, this.playerY + 2, 26, 10, 0x0d1520, 0.42)
      .setDepth(this.playerY - 1);

    const lpcKey = getCharacterTextureKey(this.playerPresetId);
    const hasLpc = this.textures.exists(lpcKey);
    this.playerSprite = this.add
      .sprite(
        this.playerX,
        this.playerY,
        hasLpc ? lpcKey : 'gk_scribe_player',
        hasLpc ? 'idle_down_0' : 'down_0'
      )
      .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
      .setScale(hasLpc ? WORLD_SPRITE_SCALES.playerTrainer : 1.45)
      .setDepth(this.playerY);

    if (hasLpc) {
      this.playerLpcReady = true;
      playCharacterAnim(this.playerSprite, this, this.playerPresetId, 'idle', this.playerDir);
    } else {
      this.applyPlayerLpcAppearance(this.playerPresetId);
    }

    this.followerX = this.playerX - MAP_CLEARANCES.followerTrailDistPx;
    this.followerY = this.playerY + 4;
    this.trailPoints = [{ x: this.playerX, y: this.playerY }];

    this.followerShadow = this.add
      .ellipse(this.followerX, this.followerY + 2, 26, 9, 0x0d1520, 0.36)
      .setDepth(this.followerY - 2);

    this.followerSprite = this.add
      .sprite(this.followerX, this.followerY, 'gk_scribe_player')
      .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
      .setDepth(this.followerY - 0.5);

    this.refreshFollowerTexture();
  }

  private applyPlayerLpcAppearance(presetId: string): void {
    this.playerPresetId = presetId || 'boy_cobalt';
    loadCharacterAtlasLive(this, this.playerPresetId, () => {
      if (this.cleanedUp || !this.playerSprite?.active) return;
      this.playerLpcReady = true;
      this.playerSprite
        .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
        .setScale(WORLD_SPRITE_SCALES.playerTrainer);
      playCharacterAnim(this.playerSprite, this, this.playerPresetId, 'idle', this.playerDir, true);
    });
  }

  private showClickMoveMarker(x: number, y: number): void {
    if (this.clickMarker) {
      this.tweens.killTweensOf(this.clickMarker);
      this.clickMarker.destroy();
      this.clickMarker = null;
    }
    const ring = this.add
      .circle(x, y, 10, 0x36e883, 0.22)
      .setStrokeStyle(2.5, 0x7ef7b2, 0.92)
      .setDepth(Math.max(20, Math.round(y) - 2));
    this.clickMarker = ring;
    this.tweens.add({
      targets: ring,
      scaleX: 1.7,
      scaleY: 1.7,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (this.clickMarker === ring) this.clickMarker = null;
        ring.destroy();
      },
    });
  }

  private resolveLpcIdForNpc(id: string, variant: NpcSpriteVariant): string {
    if (variant === 'master') {
      return contentRegistry.getBossCharacterForBiome(this.currentBiome)?.id ?? 'boss_trainer_homerow';
    }
    if (variant === 'merchant') {
      const act = WORLD_REGIONS[this.currentBiome]?.actNumber ?? 1;
      return act % 2 === 1 ? 'npc_tea_keeper' : 'npc_keysmith';
    }
    if (variant === 'rival') return 'rival_02';
    if (variant === 'villain') return 'boss_trainer_inkwell';
    if (variant === 'sage') {
      return id.includes('key') || id.includes('smith') ? 'npc_keysmith' : 'npc_scribe_mentor';
    }
    if (id === 'npc_meadows_guide' || id.includes('quill') || id.includes('prof') || id.includes('mentor')) {
      return 'npc_scribe_mentor';
    }
    if (variant === 'guide') {
      const hash = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      return hash % 2 === 0 ? 'npc_conservatory_curator' : 'npc_tea_keeper';
    }
    // Trainers & Gym Acolytes map cleanly across rival_01..rival_12 by biome act!
    const act = WORLD_REGIONS[this.currentBiome]?.actNumber ?? 1;
    const hash = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const pairBase = Math.max(1, Math.min(11, (act - 1) * 2 + 1));
    const num = pairBase + (hash % 2);
    return `rival_${String(num).padStart(2, '0')}`;
  }

  private resolveMicroRoleForNpc(id: string, variant: NpcSpriteVariant): NpcMicroRole {
    if (variant === 'merchant') return 'merchant';
    if (id.includes('dojo_mentor') || id.includes('healer')) return 'healer';
    if (id.includes('keysmith') || id.includes('smith') || id.includes('foundry_guide')) return 'keysmith';
    if (variant === 'sage' || id.includes('gate') || id.includes('sentinel') || id.includes('warden')) {
      return 'guard';
    }
    if (variant === 'trainer' || variant === 'acolyte' || variant === 'master') return 'trainer';
    return 'citizen';
  }

  private computeLookDir(fromX: number, fromY: number, toX: number, toY: number): CharacterDirection {
    const dx = toX - fromX;
    const dy = toY - fromY;
    if (Math.abs(dx) > Math.abs(dy)) {
      return dx < 0 ? 'left' : 'right';
    }
    return dy < 0 ? 'up' : 'down';
  }

  private setNpcFacing(npc: NpcEntity, dir: CharacterDirection): void {
    if (npc.dir === dir) return;
    npc.dir = dir;
    if (npc.hasLpc && npc.sprite.active) {
      playCharacterAnim(npc.sprite, this, npc.lpcCharId, 'idle', dir);
    }
  }

  private refreshFollowerTexture(): void {
    if (!this.followerSprite) return;
    const lead = this.save.party[0];
    if (!lead) {
      this.followerSprite.setVisible(false);
      this.followerShadow.setVisible(false);
      return;
    }

    const def = contentRegistry.getMonster(lead.monsterId);
    if (def && !def.spriteUrl && !this.textures.exists(def.id)) {
      this.followerSprite.setVisible(false);
      this.followerShadow.setVisible(true);
      const targetId = def.id;
      void assetStreamer.ensureMonsterAtlasesLoaded(this, [targetId]).then(() => {
        if (!this.cleanedUp && this.save.party[0]?.monsterId === targetId) {
          this.refreshFollowerTexture();
        }
      });
      return;
    }

    const texKey = def
      ? ensureMonsterTexture(this, def, lead.pristineBond)
      : getMonsterTextureKey(lead.monsterId, lead.pristineBond);
    const frame = this.resolveMonsterFrame(texKey);

    this.followerSprite.setVisible(true);
    this.followerShadow.setVisible(true);
    this.followerSprite.setTexture(texKey, frame);
    const baseW = this.followerSprite.width || 64;
    const targetScale = Phaser.Math.Clamp(52 / baseW, 0.45, 1.0);
    this.followerSprite.setScale(targetScale);
  }

  private snapFollowerToPlayer(): void {
    const walkMap = this.getActiveWalkMapId();
    const desiredX = this.playerX - 32;
    const desiredY = this.playerY + 4;
    const safeFollower = isMapPointWalkable(walkMap, desiredX, desiredY, 6)
      ? { x: desiredX, y: desiredY }
      : { x: this.playerX, y: this.playerY };
    this.followerX = safeFollower.x;
    this.followerY = safeFollower.y;
    this.trailPoints = [{ x: this.playerX, y: this.playerY }];
    this.followerSprite.setPosition(this.followerX, this.followerY);
    this.followerShadow.setPosition(this.followerX, this.followerY + 6);
  }

  // ============================================================================
  // View Rendering: Exterior (1600x900) | Gym (1280x720) | Dojo (1280x720)
  // ============================================================================

  private clearWorldViewObjects(): void {
    this.worldContainer.removeAll(true);
    this.mapImage = null;
    this.mapFallbackRect = null;
    this.portalBeacons = [];
    for (const obj of this.marketStallObjects) {
      obj.destroy();
    }
    this.marketStallObjects = [];
    this.clearRoamingEntities();
    this.clearNpcEntities();
    this.clearStoryEntities();
    if (this.gymMasterAceSprite) {
      this.gymMasterAceSprite.destroy();
      this.gymMasterAceSprite = null;
    }
    if (this.gymMasterAceShadow) {
      this.gymMasterAceShadow.destroy();
      this.gymMasterAceShadow = null;
    }
    if (this.mythicalPreviewSprite) {
      this.mythicalPreviewSprite.destroy();
      this.mythicalPreviewSprite = null;
    }
    if (this.livingWorld) {
      this.livingWorld.destroy();
      this.livingWorld = null;
      if (typeof window !== 'undefined') {
        (window as unknown as { __glyphkinLivingWorld?: LivingWorldPlugin | null }).__glyphkinLivingWorld = null;
      }
    }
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

  private clearNpcEntities(): void {
    for (const npc of this.npcEntities) {
      npc.sprite.destroy();
      npc.shadow.destroy();
      npc.labelBg.destroy();
      npc.labelText.destroy();
      npc.badgeText?.destroy();
      npc.microFx?.destroy();
    }
    this.npcEntities = [];
  }

  private clearStoryEntities(): void {
    for (const actor of this.storyEntities) {
      actor.sprite.destroy();
      actor.shadow.destroy();
      actor.labelBg.destroy();
      actor.labelText.destroy();
      actor.alertGroup.destroy();
    }
    this.storyEntities = [];
  }

  private getActiveMapKey(): string {
    if (this.viewMode === 'gym') return GYM_INTERIOR_KEY;
    if (this.viewMode === 'dojo') return DOJO_INTERIOR_KEY;
    return getOverworldMapConfig(this.currentMapId).mapTextureKey;
  }

  private getActiveWorldDimensions(): { w: number; h: number } {
    if (this.viewMode === 'exterior') {
      return { w: REGION_W, h: REGION_H };
    }
    return { w: INTERIOR_W, h: INTERIOR_H };
  }

  private applyActiveMapTexture(): void {
    this.mpController?.syncActorsFromPresences(multiplayerClient.getPeerPresences());
    const key = this.getActiveMapKey();
    const { w, h } = this.getActiveWorldDimensions();
    if (this.hasValidTexture(key)) {
      if (this.mapImage) {
        this.mapImage.setTexture(key, '__BASE').setDisplaySize(w, h).setVisible(true);
      } else {
        this.mapImage = this.add
          .image(0, 0, key, '__BASE')
          .setOrigin(0, 0)
          .setDisplaySize(w, h)
          .setDepth(-100);
        // Always insert at index 0 (or right above mapFallbackRect) so mapImage NEVER covers ground tiles or beacons!
        this.worldContainer.addAt(this.mapImage, 0);
      }
      if (this.mapFallbackRect) {
        this.mapFallbackRect.setVisible(false);
        this.worldContainer.sendToBack(this.mapFallbackRect);
      }
      if (this.viewMode === 'exterior') {
        this.livingWorld?.bindMapTexture(key);
      }
    }
  }

  private renderCurrentView(): void {
    this.clearWorldViewObjects();
    const { w, h } = this.getActiveWorldDimensions();

    // Matte dark-slate frame beneath the illustrated map (never plain green or circle blobs!)
    this.cameras.main.setBackgroundColor('#121a24');
    this.mapFallbackRect = this.add
      .rectangle(0, 0, w, h, 0x1b2430)
      .setOrigin(0, 0)
      .setDepth(-101);
    this.worldContainer.add(this.mapFallbackRect);
    this.applyActiveMapTexture();

    const mapCfg = getOverworldMapConfig(this.currentMapId);
    const townRegion = WORLD_REGIONS[this.currentBiome];

    if (this.viewMode === 'exterior') {
      this.wildGrassTracker = createWildGrassStepTracker();
      this.livingWorld = new LivingWorldPlugin(
        this,
        this.worldContainer,
        this.currentMapId,
        this.currentBiome,
        {
          isTown: isTownMap(this.currentMapId),
          mapTextureKey: mapCfg.mapTextureKey,
          marketDoor: mapCfg.marketDoor,
          dojoDoor: mapCfg.dojoDoor,
          gymDoor: mapCfg.gymDoor,
        }
      );
      if (typeof window !== 'undefined') {
        (window as unknown as { __glyphkinLivingWorld?: LivingWorldPlugin | null }).__glyphkinLivingWorld =
          this.livingWorld;
        (window as unknown as { __glyphkinOverworld?: OverworldScene | null }).__glyphkinOverworld = this;
      }
      this.buildExteriorLandmarksAndNpcs(mapCfg);
      this.rebuildStoryActors();
      this.rebuildRoamingSpawns();
      this.refreshMythicalPreviewSprite();
    } else if (this.viewMode === 'gym') {
      this.buildGymInteriorEntities(townRegion);
    } else {
      // Mount lightweight 6-FPS Healing Fountain shimmer & flickering Dojo wall lanterns
      this.livingWorld = new LivingWorldPlugin(
        this,
        this.worldContainer,
        'dojo_interior',
        this.currentBiome
      );
      if (typeof window !== 'undefined') {
        (window as unknown as { __glyphkinLivingWorld?: LivingWorldPlugin | null }).__glyphkinLivingWorld =
          this.livingWorld;
        (window as unknown as { __glyphkinOverworld?: OverworldScene | null }).__glyphkinOverworld = this;
      }
      this.buildDojoInteriorEntities(townRegion);
    }

    // Snap player cleanly onto nearest walkable pixel & configure camera
    this.clickPath = [];
    this.followerPath = [];
    const safe = snapToNearestWalkable(
      this.getActiveWalkMapId(),
      this.playerX,
      this.playerY,
      11
    );
    this.playerX = safe.x;
    this.playerY = safe.y;
    const footDepth = Math.round(this.playerY);
    this.playerSprite.setPosition(Math.round(this.playerX), footDepth).setDepth(footDepth);
    this.playerShadow.setPosition(Math.round(this.playerX), footDepth + 2).setDepth(footDepth - 1);
    this.snapFollowerToPlayer();

    this.activeMapWidth = w;
    this.activeMapHeight = h;
    this.cameras.main.setBounds(0, 0, w, h);
    this.applyResponsiveCameraZoom();
    this.cameras.main.startFollow(this.playerSprite, true, 0.16, 0.16);
    this.cameras.main.setRoundPixels(true);
    this.cameras.main.centerOn(Math.round(this.playerX), Math.round(this.playerY));

    this.nearbyTarget = null;
    this.updateContextPromptDom();
    this.refreshHud();
    this.publishZoneInfoSnapshot();
  }

  private applyResponsiveCameraZoom(): void {
    if (!this.cameras?.main) return;
    const vw = this.scale.width || window.innerWidth || 1280;
    const vh = this.scale.height || window.innerHeight || 800;
    const mapW = Math.max(320, this.activeMapWidth);
    const mapH = Math.max(320, this.activeMapHeight);
    const coverZoom = Math.max(vw / mapW, vh / mapH);
    const isNarrowMobile = Math.min(vw, vh) <= 540 || vw <= 760;
    const desiredMinZoom = isNarrowMobile ? 0.95 : 1.0;
    const zoom = Math.min(2.6, Math.max(coverZoom * 1.01, desiredMinZoom));
    this.cameras.main.setZoom(zoom);
  }

  private handleScaleResize = (): void => {
    if (this.cleanedUp) return;
    this.applyResponsiveCameraZoom();
  };

  /** Publishes live `window.__glyphkinZoneInfo` snapshot for tooling, HUD sync & E2E verification */
  private publishZoneInfoSnapshot(): void {
    if (typeof window === 'undefined') return;
    const mapCfg = getOverworldMapConfig(this.currentMapId);
    const townRegion = WORLD_REGIONS[this.currentBiome];
    const eco = ensureSaveEconomy(this.save);
    const zoneType: ZoneInfoSnapshot['zoneType'] =
      this.viewMode !== 'exterior'
        ? 'interior'
        : isWildernessRouteMap(this.currentMapId)
          ? 'wild_zone'
          : 'city';
    const safeZone = zoneType !== 'wild_zone';
    const buildings: ZoneBuildingMarker[] = [];

    if (this.viewMode === 'exterior') {
      if (mapCfg.dojoDoor) {
        buildings.push({
          kind: 'dojo_healing',
          name: mapCfg.dojoDoor.label,
          x: mapCfg.dojoDoor.x,
          y: mapCfg.dojoDoor.y,
        });
      }
      if (mapCfg.marketDoor) {
        buildings.push({
          kind: 'market_store',
          name: mapCfg.marketDoor.label,
          x: mapCfg.marketDoor.x,
          y: mapCfg.marketDoor.y,
        });
      }
      if (mapCfg.gymDoor) {
        buildings.push({
          kind: 'scribe_gym',
          name: mapCfg.gymDoor.label,
          x: mapCfg.gymDoor.x,
          y: mapCfg.gymDoor.y,
        });
      }
    }

    const zoneName =
      this.viewMode === 'dojo'
        ? (mapCfg.dojoDoor?.label ?? townRegion.dojoDoor?.label ?? `${mapCfg.townName} Dojo`)
        : this.viewMode === 'gym'
          ? (townRegion.gymDoor?.label ?? `${townRegion.townName} Gym`)
          : mapCfg.townName;

    const snapshot: ZoneInfoSnapshot = {
      mapId: this.viewMode === 'exterior' ? this.currentMapId : `${this.currentMapId}:${this.viewMode}`,
      biomeId: this.currentBiome,
      zoneType,
      zoneName,
      safeZone,
      buildings,
      activeBuffs: { ...eco.activeBuffs },
    };
    (window as unknown as { __glyphkinZoneInfo?: ZoneInfoSnapshot }).__glyphkinZoneInfo = snapshot;
  }

  /** Crossfades cleanly between cozy Town music (`meadow_living_breeze_96bpm`) and Wild exploration themes */
  private playMusicForCurrentView(): void {
    const mapCfg = getOverworldMapConfig(this.currentMapId);
    const inSafeTown =
      this.viewMode === 'dojo' ||
      (this.viewMode === 'exterior' && isTownMap(this.currentMapId));
    if (inSafeTown) {
      void soundManager.playMusic('meadow_living_breeze_96bpm');
    } else {
      void soundManager.playMusic(mapCfg.musicTrack);
    }
  }

  private createPortalBeacon(
    x: number,
    y: number,
    colorHex: number,
    label: string,
    baseRadius = 26
  ): PortalBeacon {
    const ring = this.add
      .circle(x, y, baseRadius, colorHex, 0.22)
      .setStrokeStyle(3, colorHex, 0.92)
      .setDepth(18);
    const innerRing = this.add
      .circle(x, y, Math.max(10, baseRadius * 0.48), 0xffffff, 0.22)
      .setStrokeStyle(2, 0xfff8dc, 0.85)
      .setDepth(19);

    const labelText = this.add
      .text(x, y - baseRadius - 14, label, {
        fontFamily: 'Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fff6db',
      })
      .setOrigin(0.5)
      .setDepth(920);

    const bgW = Math.max(76, labelText.width + 16);
    const labelBg = this.add
      .rectangle(x, y - baseRadius - 14, bgW, 20, 0x131b26, 0.88)
      .setStrokeStyle(1.5, colorHex, 0.9)
      .setDepth(919);

    this.worldContainer.add([ring, innerRing, labelBg, labelText]);

    const beacon: PortalBeacon = {
      x,
      y,
      ring,
      innerRing,
      labelBg,
      labelText,
      baseRadius,
      phase: (x + y) * 0.013,
    };
    this.portalBeacons.push(beacon);
    return beacon;
  }

  private spawnNpcEntity(
    id: string,
    name: string,
    x: number,
    y: number,
    variant: NpcSpriteVariant,
    badge?: string
  ): NpcEntity {
    const lpcCharId = this.resolveLpcIdForNpc(id, variant);
    const lpcKey = getCharacterTextureKey(lpcCharId);
    const hasLpc = this.textures.exists(lpcKey);
    const ix = Math.round(x);
    const iy = Math.round(y);
    const footDepth = iy;
    const microRole = this.resolveMicroRoleForNpc(id, variant);

    const shadow = this.add
      .ellipse(ix, iy + 2, 26, 10, 0x0d1520, 0.42)
      .setDepth(footDepth - 1);

    const sprite = this.add
      .sprite(ix, iy, hasLpc ? lpcKey : `gk_npc_${variant}`, hasLpc ? 'idle_down_0' : undefined)
      .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
      .setScale(hasLpc ? WORLD_SPRITE_SCALES.adultNpc : variant === 'master' ? 1.55 : 1.42)
      .setDepth(footDepth);

    const labelText = this.add
      .text(ix, iy + 14, name, {
        fontFamily: 'Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f5efe0',
        padding: { left: 4, right: 4, top: 1, bottom: 1 },
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(footDepth + 6);

    const labelBg = this.add.graphics().setVisible(false).setDepth(footDepth + 5);
    const bw = Math.max(88, Math.ceil(labelText.width) + 20);
    labelBg.fillStyle(0x131b26, 0.92);
    labelBg.lineStyle(1, 0xb88a4a, 0.95);
    labelBg.fillRoundedRect(-bw / 2, -10, bw, 20, 4);
    labelBg.strokeRoundedRect(-bw / 2, -10, bw, 20, 4);
    labelBg.setPosition(ix, iy + 14);

    let badgeText: Phaser.GameObjects.Text | undefined;
    if (badge) {
      badgeText = this.add
        .text(ix, iy - 56, badge, {
          fontFamily: 'Consolas, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: badge === '✓' ? '#7ee39b' : badge === '🪙' ? '#ffe066' : '#ffe27a',
          stroke: '#12171f',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(footDepth + 12);
    }

    // Subtle role micro-life indicator (Shopkeeper amber coin glint, Healer emerald shimmer, Keysmith anvil glint, Guard beacon)
    let microFx: Phaser.GameObjects.Text | undefined;
    if (microRole === 'merchant') {
      microFx = this.add
        .text(ix + 16, iy - 34, '✦', {
          fontFamily: 'Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ffd754',
          stroke: '#1a1208',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(footDepth + 13);
    } else if (microRole === 'healer') {
      microFx = this.add
        .text(ix + 16, iy - 36, '✦', {
          fontFamily: 'Consolas, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#38e88c',
          stroke: '#0c2419',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(footDepth + 13);
    } else if (microRole === 'keysmith') {
      microFx = this.add
        .text(ix + 15, iy - 28, '✦', {
          fontFamily: 'Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ffaa44',
          stroke: '#241406',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(footDepth + 13);
    } else if (microRole === 'guard') {
      microFx = this.add
        .text(ix + 15, iy - 38, '◈', {
          fontFamily: 'Consolas, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#7ce8ff',
          stroke: '#0d1a26',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(footDepth + 13);
    }

    const entity: NpcEntity = {
      id,
      name,
      x: ix,
      y: iy,
      sprite,
      shadow,
      labelBg,
      labelText,
      badgeText,
      microFx,
      lpcCharId,
      dir: 'down',
      defaultDir: 'down',
      hasLpc,
      microRole,
      phase: (ix * 0.02 + iy * 0.01) % 6.28,
    };

    if (hasLpc) {
      playCharacterAnim(sprite, this, lpcCharId, 'idle', entity.dir);
    } else {
      loadCharacterAtlasLive(this, lpcCharId, () => {
        if (this.cleanedUp || !sprite.active) return;
        entity.hasLpc = true;
        sprite
          .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
          .setScale(WORLD_SPRITE_SCALES.adultNpc);
        playCharacterAnim(sprite, this, lpcCharId, 'idle', entity.dir, true);
      });
    }

    this.npcEntities.push(entity);
    return entity;
  }

  private storyRoleToNpcVariant(role: StorySpeakerRole): NpcSpriteVariant {
    switch (role) {
      case 'rival':
        return 'rival';
      case 'villain':
        return 'villain';
      case 'master':
        return 'master';
      case 'mentor':
        return 'guide';
      default:
        return 'sage';
    }
  }

  private rebuildStoryActors(): void {
    this.clearStoryEntities();
    if (this.viewMode !== 'exterior') return;

    const activeBeats = getActiveStoryBeatsForMap(this.save, this.currentMapId);
    for (const beat of activeBeats) {
      const marker = beat.actorMarker;
      if (!marker) continue;

      const x = marker.x;
      const y = marker.y;
      const variant = this.storyRoleToNpcVariant(marker.role);
      const lpcCharId = this.resolveLpcIdForNpc(beat.id, variant);
      const lpcKey = getCharacterTextureKey(lpcCharId);
      const hasLpc = this.textures.exists(lpcKey);
      const isVillain = marker.role === 'villain';
      const accentNum = isVillain ? 0xe53958 : 0xffd754;
      const textCol = isVillain ? '#ffd9e3' : '#fff4cc';
      const footDepth = Math.round(y);

      const shadow = this.add
        .ellipse(x, y + 2, 28, 10, 0x0d1520, 0.46)
        .setDepth(footDepth - 1);

      const sprite = this.add
        .sprite(x, y, hasLpc ? lpcKey : `gk_npc_${variant}`, hasLpc ? 'idle_down_0' : undefined)
        .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
        .setScale(hasLpc ? WORLD_SPRITE_SCALES.adultNpc : 1.52)
        .setDepth(footDepth);

      if (hasLpc) {
        playCharacterAnim(sprite, this, lpcCharId, 'idle', 'down');
      }

      const labelText = this.add
        .text(x, y + 19, marker.name, {
          fontFamily: 'Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: textCol,
        })
        .setOrigin(0.5)
        .setDepth(y + 8);

      const labelBg = this.add.graphics().setDepth(y + 7);
      const bw = labelText.width + 16;
      labelBg.fillStyle(0x131b26, 0.92);
      labelBg.lineStyle(1.5, accentNum, 0.95);
      labelBg.fillRoundedRect(-bw / 2, -9, bw, 18, 4);
      labelBg.strokeRoundedRect(-bw / 2, -9, bw, 18, 4);
      labelBg.setPosition(x, y + 19);

      // Bobbing golden (Rival/Mentor) or crimson (Team Redact) "!" story alert badge
      const alertBg = this.add
        .circle(0, 0, 12, accentNum)
        .setStrokeStyle(2, 0x161b24);
      const alertExcl = this.add
        .text(0, 0, '!', {
          fontFamily: 'Consolas, monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: isVillain ? '#fff5f7' : '#161b24',
        })
        .setOrigin(0.5);
      const alertGroup = this.add
        .container(x, y - 42, [alertBg, alertExcl])
        .setDepth(y + 22);

      const actorEntity: StoryActorEntity = {
        beat,
        x: Math.round(x),
        y: Math.round(y),
        sprite,
        shadow,
        labelBg,
        labelText,
        alertGroup,
        lpcCharId,
        dir: 'down',
        hasLpc,
        phase: (x * 0.017 + y * 0.013) % 6.28,
      };
      if (!hasLpc) {
        loadCharacterAtlasLive(this, lpcCharId, () => {
          if (this.cleanedUp || !sprite.active) return;
          actorEntity.hasLpc = true;
          sprite
            .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
            .setScale(WORLD_SPRITE_SCALES.adultNpc);
          playCharacterAnim(sprite, this, lpcCharId, 'idle', actorEntity.dir, true);
        });
      }
      this.storyEntities.push(actorEntity);
    }
  }

  private buildExteriorLandmarksAndNpcs(region: RegionConfig): void {
    // 1. Anchor Building 1: Scribe Dojo & Healing Center (Emerald Lantern Sign #38e88c)
    if (region.dojoDoor) {
      this.createPortalBeacon(
        region.dojoDoor.x,
        region.dojoDoor.y,
        0x38e88c,
        `✦ ${region.dojoDoor.label.toUpperCase()} · FREE HEAL`,
        26
      );
    }

    // 2. Anchor Building 2: Scribe Market & Outfitter Store (Split-Prop Y-Sorted Amber Stall #f7b538)
    if (region.marketDoor) {
      this.buildMarketStallAt(region);
    }

    // 3. Anchor Building 3: Regional Scribe Gym (Brass Keycap Crest Beacon #ffe066)
    if (region.gymDoor) {
      const gymOpen = isGymUnlocked(this.save, region.biomeId);
      const sealEarned = hasRegionSeal(this.save, region.biomeId);
      const gymBadge = sealEarned
        ? `★ ${region.gymDoor.label.toUpperCase()} (CLEARED)`
        : gymOpen
          ? `⌨ ${region.gymDoor.label.toUpperCase()}`
          : `🔒 ${region.gymDoor.label.toUpperCase()} (${region.gymDoor.requiredSeals} SEALS)`;
      this.createPortalBeacon(
        region.gymDoor.x,
        region.gymDoor.y,
        sealEarned ? 0xffd754 : gymOpen ? 0xffe066 : 0x7d8fa6,
        gymBadge,
        28
      );
    }

    // 3. Interconnected Route Exit Beacons (Towns <-> Wilderness Routes)
    const dirArrow: Record<RouteExitConfig['direction'], string> = {
      north: '▲',
      south: '▼',
      east: '▶',
      west: '◀',
    };
    for (const exit of region.routeExits) {
      const unlocked = this.isRouteExitUnlocked(exit);
      const targetCfg = getOverworldMapConfig(exit.targetMapId);
      const text = unlocked
        ? `${dirArrow[exit.direction]} ${targetCfg.townName.toUpperCase()}`
        : `🔒 ${targetCfg.townName.toUpperCase()} (${exit.requiredSeals} SEALS)`;
      this.createPortalBeacon(
        exit.x,
        exit.y,
        unlocked ? 0x4cc3ff : 0x6c7c91,
        text,
        28
      );
    }

    // 4. Mythical Lexicon / Prismatic Altar (InkwellAbyss or PrismaticSpire)
    if (region.mythicalAltar) {
      const altarBiome: BiomeId =
        this.currentBiome === 'PrismaticSpire' ? 'PrismaticSpire' : 'InkwellAbyss';
      const nextMythic = getNextMythicalId(this.save, mythicalAltarCursor, altarBiome);
      const mythicDef = contentRegistry.getMonster(nextMythic.monsterId);
      const altarPrefix = altarBiome === 'PrismaticSpire' ? 'PRISMATIC ALTAR' : 'MYTHICAL ALTAR';
      const altarLabel = nextMythic.allCaught
        ? `✦ ${altarPrefix} (ALL ${nextMythic.totalCount} BOUND!)`
        : `✦ ${altarPrefix} · ${mythicDef?.name.toUpperCase() ?? nextMythic.monsterId} (#${mythicDef?.dexNumber ?? '112'})`;
      this.createPortalBeacon(
        region.mythicalAltar.x,
        region.mythicalAltar.y,
        altarBiome === 'PrismaticSpire' ? 0xf472b6 : 0xa78bfa,
        altarLabel,
        34
      );
    }

    // 5. Townsfolk Guides, Sages & Route/Town Trainers
    for (const npc of region.npcs) {
      const wins = npc.role === 'trainer' ? getTrainerWinCount(this.save, npc.id) : 0;
      const badge =
        npc.role === 'trainer'
          ? wins >= 2
            ? `★${wins}`
            : wins === 1
              ? '✓'
              : '⚔'
          : npc.role === 'sage'
            ? '✦'
            : '?';
      this.spawnNpcEntity(npc.id, npc.name, npc.x, npc.y, npc.role, badge);
    }
  }

  /**
   * Renders a Split-Prop Y-Sorted Town Scribe Market Stall:
   * - Grounded wooden counter at `depth = stallY` (Trainer stands in front when south)
   * - Overhead striped amber awning canopy at `depth = stallY + 34` (Trainer head tucks behind eaves when north!)
   * - Animated LPC Merchant NPC behind the counter (`stallY - 12`) with pulsing amber coin sparkle
   */
  private buildMarketStallAt(region: RegionConfig): void {
    const m = region.marketDoor;
    if (!m) return;
    const stallX = Math.round(m.x);
    const stallY = Math.round(m.y);

    // Amber Coin/Bag Beacon ring centered on the walkable front apron + label cleanly ABOVE awning!
    this.createPortalBeacon(
      stallX,
      stallY + 14,
      0xf7b538,
      `🪙 ${m.label.toUpperCase()}`,
      24
    );
    const lastBeacon = this.portalBeacons[this.portalBeacons.length - 1];
    if (lastBeacon) {
      lastBeacon.labelBg.setPosition(stallX, stallY - 76).setDepth(stallY + 42);
      lastBeacon.labelText.setPosition(stallX, stallY - 76).setDepth(stallY + 43);
    }

    // Grounded Counter (depth = stallY)
    const counter = this.add
      .image(stallX, stallY + 4, 'gk_market_counter')
      .setOrigin(0.5, 1.0)
      .setDepth(stallY)
      .setInteractive({ useHandCursor: true });

    // Overhead Striped Amber Awning Canopy (depth = stallY + 34 for split-prop Y-sort!)
    const awning = this.add
      .image(stallX, stallY + 4, 'gk_market_awning')
      .setOrigin(0.5, 1.0)
      .setDepth(stallY + 34)
      .setInteractive({ useHandCursor: true });

    const onStallClick = () => {
      if (!this.activeOverlay && !this.pauseMenuOpen && !this.transitioning && !this.healChoreographyActive) {
        this.clickPath = [];
        this.openMarketStoreModal(region);
      }
    };
    counter.on('pointerdown', onStallClick);
    awning.on('pointerdown', onStallClick);

    this.marketStallObjects.push(counter, awning);

    // Animated Shopkeeper / Outfitter NPC staffed behind the counter
    const merchantNames = [
      'Merchant Pippa',
      'Outfitter Bram',
      'Apothecary Opal',
      'Quartermaster Sven',
      'Tinkerer Mina',
      'Astral Chandler Sol',
    ];
    const merchantName = merchantNames[(region.actNumber - 1) % merchantNames.length] ?? 'Scribe Merchant';
    this.spawnNpcEntity(
      `market_merchant_${region.mapId}`,
      merchantName,
      stallX,
      stallY - 12,
      'merchant',
      '🪙'
    );
  }

  private openMarketStoreModal(region: RegionConfig): void {
    if (this.activeOverlay || this.transitioning) return;
    this.pressedKeys.clear();
    this.clickPath = [];
    this.setHudVisible(false);
    soundManager.playSfx('ui_click');

    // Face the Market Merchant directly toward the player
    const merchant = this.npcEntities.find((n) => n.id === `market_merchant_${region.mapId}`);
    if (merchant) {
      this.setNpcFacing(merchant, this.computeLookDir(merchant.x, merchant.y, this.playerX, this.playerY));
    }

    this.activeOverlay = openTownStoreModal({
      save: this.save,
      townName: region.townName,
      actNumber: region.actNumber,
      onTransaction: () => {
        this.refreshHud();
        this.refreshFollowerTexture();
        this.publishZoneInfoSnapshot();
      },
      onClose: () => {
        this.activeOverlay = null;
        this.setHudVisible(true);
        this.refreshHud();
        this.refreshFollowerTexture();
        this.publishZoneInfoSnapshot();
      },
    });
  }

  private refreshMythicalPreviewSprite(): void {
    if (this.mythicalPreviewSprite) {
      this.mythicalPreviewSprite.destroy();
      this.mythicalPreviewSprite = null;
    }
    const cfg = getOverworldMapConfig(this.currentMapId);
    if (this.viewMode !== 'exterior' || !cfg.mythicalAltar) return;

    const altarBiome: BiomeId =
      this.currentBiome === 'PrismaticSpire' ? 'PrismaticSpire' : 'InkwellAbyss';
    const nextMythic = getNextMythicalId(this.save, mythicalAltarCursor, altarBiome);
    const def = contentRegistry.getMonster(nextMythic.monsterId);
    if (!def) return;

    const texKey = ensureMonsterTexture(this, def, false);
    const frame = this.resolveMonsterFrame(texKey);
    this.mythicalPreviewSprite = this.add
      .sprite(cfg.mythicalAltar.x, cfg.mythicalAltar.y - 8, texKey, frame)
      .setOrigin(0.5, 0.85)
      .setDepth(cfg.mythicalAltar.y + 4);
    const baseW = this.mythicalPreviewSprite.width || 64;
    this.mythicalPreviewSprite.setScale(Phaser.Math.Clamp(64 / baseW, 0.55, 1.1));
  }

  private buildGymInteriorEntities(region: RegionConfig): void {
    // Southern Exit Door Beacon
    this.createPortalBeacon(
      GYM_INTERIOR_POINTS.exitDoor.x,
      GYM_INTERIOR_POINTS.exitDoor.y,
      0x4cc3ff,
      `▼ EXIT TO ${region.townName.toUpperCase()}`,
      24
    );

    // 2 Gym Acolyte Trainers flanking the central carpet
    for (const acolyte of region.gymAcolytes) {
      const wins = getTrainerWinCount(this.save, acolyte.id);
      const spec = computeTrainerRematchSpec({
        baseLevel: acolyte.level,
        baseEnemyIds: acolyte.enemyIds,
        wins,
        biomeSpawns: contentRegistry.getBiomeSpawns(region.biomeId),
        resolveMonster: (id) => contentRegistry.getMonster(id),
      });
      const ent = this.spawnNpcEntity(
        acolyte.id,
        `${acolyte.name} (Lv.${spec.level})`,
        acolyte.x,
        acolyte.y,
        'acolyte',
        wins >= 2 ? `★${wins}` : wins === 1 ? '✓' : '⚔'
      );
      // Face inward toward the Gym's central carpet like classic Pokémon Gyms
      const inwardDir: CharacterDirection = acolyte.x < 640 ? 'right' : 'left';
      ent.defaultDir = inwardDir;
      this.setNpcFacing(ent, inwardDir);
    }

    // Elevated North Champion Podium: Scribe Master + Ace Glyphkin
    const sealEarned = hasRegionSeal(this.save, region.biomeId);
    this.createPortalBeacon(
      GYM_INTERIOR_POINTS.masterInteract.x,
      GYM_INTERIOR_POINTS.masterInteract.y + 10,
      sealEarned ? 0xffd754 : hexToNumber(region.accentHex),
      sealEarned
        ? `★ ${region.sealName.toUpperCase()} EARNED`
        : `♛ ${region.gymMaster.name.toUpperCase()} (LV.${region.gymMaster.level})`,
      28
    );

    this.spawnNpcEntity(
      region.gymMaster.id,
      region.gymMaster.name,
      GYM_INTERIOR_POINTS.masterPos.x,
      GYM_INTERIOR_POINTS.masterPos.y,
      'master',
      sealEarned ? '★' : '♛'
    );

    // Signature Ace Glyphkin floating beside the Scribe Master
    this.gymMasterAceShadow = this.add
      .ellipse(
        GYM_INTERIOR_POINTS.masterAcePos.x,
        GYM_INTERIOR_POINTS.masterAcePos.y + 12,
        42,
        14,
        0x0d1520,
        0.45
      )
      .setDepth(GYM_INTERIOR_POINTS.masterAcePos.y - 2);

    this.gymMasterAceSprite = this.add
      .sprite(
        GYM_INTERIOR_POINTS.masterAcePos.x,
        GYM_INTERIOR_POINTS.masterAcePos.y,
        'gk_scribe_player'
      )
      .setOrigin(0.5, 0.85)
      .setDepth(GYM_INTERIOR_POINTS.masterAcePos.y);

    this.refreshGymMasterAceTexture();
  }

  private refreshGymMasterAceTexture(): void {
    if (!this.gymMasterAceSprite || this.viewMode !== 'gym') return;
    const region = WORLD_REGIONS[this.currentBiome];
    const aceDef = contentRegistry.getMonster(region.gymMaster.monsterId);
    if (!aceDef) return;
    const texKey = ensureMonsterTexture(this, aceDef, false);
    const frame = this.resolveMonsterFrame(texKey);
    this.gymMasterAceSprite.setTexture(texKey, frame);
    const baseW = this.gymMasterAceSprite.width || 64;
    this.gymMasterAceSprite.setScale(Phaser.Math.Clamp(72 / baseW, 0.58, 1.15));
  }

  private buildDojoInteriorEntities(region: RegionConfig): void {
    // Southern Doormat Exit
    this.createPortalBeacon(
      DOJO_INTERIOR_POINTS.exitMat.x,
      DOJO_INTERIOR_POINTS.exitMat.y,
      0x4cc3ff,
      `▼ EXIT TO ${region.townName.toUpperCase()}`,
      24
    );

    // North-Center Healing Fountain Counter + Scribe Mentor Rowan
    this.spawnNpcEntity(
      'dojo_mentor_rowan',
      'Scribe Mentor Rowan',
      DOJO_INTERIOR_POINTS.mentorPos.x,
      DOJO_INTERIOR_POINTS.mentorPos.y,
      'sage',
      '♥'
    );
    this.createPortalBeacon(
      DOJO_INTERIOR_POINTS.fountainInteract.x,
      DOJO_INTERIOR_POINTS.fountainInteract.y,
      0x2ee877,
      '♥ HEALING FOUNTAIN (100% HP + CLEANSE)',
      26
    );

    // North-East Traveler's Mirror Wardrobe (Boy / Girl Trainer + Outfit Hot-Swap!)
    this.createPortalBeacon(
      DOJO_INTERIOR_POINTS.mirrorInteract.x,
      DOJO_INTERIOR_POINTS.mirrorInteract.y,
      0x7ef7ff,
      "✨ TRAVELER'S MIRROR (WARDROBE)",
      24
    );

    // Right Wall Weak-Key Sparring, Party & Lexidex Console
    this.createPortalBeacon(
      DOJO_INTERIOR_POINTS.consoleInteract.x,
      DOJO_INTERIOR_POINTS.consoleInteract.y,
      0xf7b538,
      '⌨ SPARRING DRILL, PARTY & 560-LEXIDEX CONSOLE',
      24
    );

    // Left Wall Region Typing Guide Stand
    this.createPortalBeacon(
      DOJO_INTERIOR_POINTS.loreInteract.x,
      DOJO_INTERIOR_POINTS.loreInteract.y,
      hexToNumber(region.accentHex),
      `📜 ${region.keyboardTierShort.toUpperCase()} TYPING GUIDE`,
      22
    );
  }

  private rebuildRoamingSpawns(): void {
    this.clearRoamingEntities();
    if (this.viewMode !== 'exterior') return;

    // Safe-Zone Rule: ZERO hostile wild spawns inside all 6 Regional Cities & 6 Outpost Towns!
    if (!isWildernessRouteMap(this.currentMapId)) {
      this.patrolExclusionZones = [];
      return;
    }

    const now = Date.now();
    const cfg = getOverworldMapConfig(this.currentMapId);
    const spawns = pickRegionWildSpawns(
      this.currentMapId,
      contentRegistry.getBiomeSpawns(cfg.biomeId)
    );

    // Build >= 96px anti-block exclusion buffers around doors, exits & bridges!
    const buf = MAP_CLEARANCES.patrolExclusionBufferPx;
    const zones: ExclusionZone[] = [];
    if (cfg.dojoDoor) zones.push({ x: cfg.dojoDoor.x, y: cfg.dojoDoor.y, radius: buf, label: 'dojoDoor' });
    if (cfg.marketDoor) zones.push({ x: cfg.marketDoor.x, y: cfg.marketDoor.y, radius: buf, label: 'marketDoor' });
    if (cfg.gymDoor) zones.push({ x: cfg.gymDoor.x, y: cfg.gymDoor.y, radius: buf, label: 'gymDoor' });
    for (const ex of cfg.routeExits) {
      zones.push({ x: ex.x, y: ex.y, radius: buf, label: ex.id });
    }
    // Also keep roaming wilds off the main safe road corridor so walking down roads never gets ambushed
    const roadZones: ExclusionZone[] = [...zones];
    for (const [rx, ry] of getRoadCorridorPoints(this.currentMapId)) {
      roadZones.push({
        x: rx,
        y: ry,
        radius: ROAMING_TUNING.roadSafeCorridorPx,
        label: 'road_corridor',
      });
    }
    this.patrolExclusionZones = roadZones;

    const pendingAtlasIds = new Set<string>();
    const pendingEntities: Array<{ monsterId: string; sprite: Phaser.GameObjects.Sprite }> = [];

    for (const spec of spawns) {
      const cdUntil = defeatedCooldowns.get(spec.uid) ?? 0;
      if (cdUntil > now) continue;

      const def = contentRegistry.getMonster(spec.monsterId);
      if (!def) continue;

      // Prefer off-road wild pocket; if the route is a narrow catwalk with no off-road area, skip road-blocking spawns
      const offRoadCandidate = sanitizePatrolAnchor(this.currentMapId, spec.homeX, spec.homeY, roadZones);
      const isOffRoad =
        isOutsideExclusionZones(offRoadCandidate.x, offRoadCandidate.y, roadZones) &&
        distanceToRoadCorridorPx(this.currentMapId, offRoadCandidate.x, offRoadCandidate.y) >=
          ROAMING_TUNING.roadSafeCorridorPx * 0.85;
      if (!isOffRoad) {
        const fallback = sanitizePatrolAnchor(this.currentMapId, spec.homeX, spec.homeY, zones);
        const minRoadDist = distanceToRoadCorridorPx(this.currentMapId, fallback.x, fallback.y);
        if (minRoadDist < ROAMING_TUNING.roadSafeCorridorPx * 0.85) continue;
      }
      const safeHome = isOffRoad
        ? offRoadCandidate
        : sanitizePatrolAnchor(this.currentMapId, spec.homeX, spec.homeY, zones);
      const sx = safeHome.x;
      const sy = safeHome.y;

      const hasRealAtlas = Boolean(def.spriteUrl) || this.textures.exists(def.id);
      const texKey = hasRealAtlas ? ensureMonsterTexture(this, def, false) : '__DEFAULT';
      const frame = hasRealAtlas ? this.resolveMonsterFrame(texKey) : undefined;

      const shadow = this.add
        .ellipse(sx, sy + 6, 30, 10, 0x0d1520, 0.36)
        .setDepth(sy - 2);

      const sprite = this.add
        .sprite(sx, sy, texKey, frame)
        .setOrigin(0.5, 0.85)
        .setDepth(sy);

      if (!hasRealAtlas) {
        // Hide until real WebP atlas finishes streaming so zero colored blocks ever appear!
        sprite.setVisible(false);
        pendingAtlasIds.add(def.id);
        pendingEntities.push({ monsterId: def.id, sprite });
      } else {
        const baseW = sprite.width || 64;
        sprite.setScale(Phaser.Math.Clamp(52 / baseW, 0.45, 0.98));
      }

      const labelText = this.add
        .text(sx, sy + 16, `${def.name} Lv.${spec.level}`, {
          fontFamily: 'Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#f5efe0',
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(sy + 5);

      const labelBg = this.add.graphics().setVisible(false).setDepth(sy + 4);
      const bw = labelText.width + 12;
      labelBg.fillStyle(0x131b26, 0.86);
      labelBg.lineStyle(1, 0x627a96, 0.9);
      labelBg.fillRoundedRect(-bw / 2, -9, bw, 18, 4);
      labelBg.strokeRoundedRect(-bw / 2, -9, bw, 18, 4);
      labelBg.setPosition(sx, sy + 16);

      const alertBg = this.add.circle(0, 0, 11, 0xf7b538).setStrokeStyle(2, 0x161b24);
      const alertExcl = this.add
        .text(0, 0, '!', {
          fontFamily: 'Consolas, monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#161b24',
        })
        .setOrigin(0.5);
      const alertGroup = this.add
        .container(sx, sy - 52, [alertBg, alertExcl])
        .setVisible(false)
        .setDepth(sy + 20);

      this.roamingEntities.push({
        spec,
        sprite,
        shadow,
        labelBg,
        labelText,
        alertGroup,
        homeX: sx,
        homeY: sy,
        x: sx,
        y: sy,
        wanderDir: 1,
        wanderPhase: 0,
        alerted: false,
        alertCooldownMs: 0,
        hopPhase: spec.phaseOffset,
        facingLeft: true,
      });
    }

    if (pendingAtlasIds.size > 0) {
      const mapAtSpawn = this.currentMapId;
      void assetStreamer
        .ensureMonsterAtlasesLoaded(this, Array.from(pendingAtlasIds))
        .then(() => {
          if (this.cleanedUp || this.currentMapId !== mapAtSpawn || this.viewMode !== 'exterior') {
            return;
          }
          for (const pending of pendingEntities) {
            if (!pending.sprite.active) continue;
            const def = contentRegistry.getMonster(pending.monsterId);
            if (!def) continue;
            const texKey = ensureMonsterTexture(this, def, false);
            const frame = this.resolveMonsterFrame(texKey);
            pending.sprite.setTexture(texKey, frame).setVisible(true);
            const baseW = pending.sprite.width || 64;
            pending.sprite.setScale(Phaser.Math.Clamp(52 / baseW, 0.45, 0.98));
          }
        });
    }
  }

  // ============================================================================
  // Seamless Area, Interior & Fast-Travel Transitions
  // ============================================================================

  private transitionToView(opts: {
    mapId?: OverworldMapId;
    biomeId: BiomeId;
    view: OverworldViewMode;
    spawn: Point2D;
    dir?: 'down' | 'up' | 'left' | 'right';
    exteriorReturnPos?: Point2D;
    toast?: string;
  }): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.pressedKeys.clear();
    soundManager.playSfx('door_open', { gain: 0.72 });

    const targetMapId: OverworldMapId = opts.mapId ?? opts.biomeId;
    const targetCfg = getOverworldMapConfig(targetMapId);
    const targetBiome: BiomeId = targetCfg.biomeId;
    const mapChanged = targetMapId !== this.currentMapId;
    const biomeChanged = targetBiome !== this.currentBiome;

    if (mapChanged) {
      this.showToast(`Traveling to ${targetCfg.townName}...`, 1500);
    }

    this.cameras.main.fadeOut(140, 12, 18, 26);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (this.cleanedUp) return;

      const performSwitch = async () => {
        if (opts.view === 'gym' || opts.view === 'dojo') {
          await assetStreamer.ensureOverworldInteriorsLoaded(this);
        }
        await assetStreamer.ensureWorldMapLoaded(this, targetMapId);
        if (biomeChanged || !assetStreamer.isBiomeLoaded(targetBiome)) {
          await assetStreamer.ensureBiomeLoaded(this, targetBiome);
        }
        if (this.cleanedUp) return;

        this.currentMapId = targetMapId;
        this.currentBiome = targetBiome;
        this.viewMode = opts.view;
        this.playerX = opts.spawn.x;
        this.playerY = opts.spawn.y;
        this.playerDir = opts.dir ?? 'down';
        if (opts.exteriorReturnPos) {
          this.exteriorReturnPos = { ...opts.exteriorReturnPos };
        } else if (opts.view === 'exterior') {
          this.exteriorReturnPos = { ...opts.spawn };
        }

        markMapVisited(this.save, targetMapId);
        this.persistPositionNow();
    soundManager.stopVo();
        this.renderCurrentView();

        // Crossfade cleanly between cozy Town music & Wild Zone regional themes on every transition
        this.playMusicForCurrentView();

        if (biomeChanged) {
          // Unload distant inactive biomes to keep memory lean
          const keep: BiomeId[] = [this.currentBiome];
          for (const exit of targetCfg.routeExits) {
            keep.push(exit.targetBiome);
          }
          assetStreamer.unloadInactiveBiomes(
            this,
            keep,
            this.save.party.map((m) => m.monsterId)
          );
        }

        // Prefetch adjacent connected route/town map WebPs cleanly in the background
        for (const exit of targetCfg.routeExits) {
          if (this.isRouteExitUnlocked(exit)) {
            void assetStreamer.ensureWorldMapLoaded(this, exit.targetMapId);
          }
        }

        this.spawnGraceMs = 950;
        this.exitGraceMs = 950;
        this.cameras.main.fadeIn(140, 12, 18, 26);
        this.transitioning = false;

        if (opts.view === 'exterior' && mapChanged) {
          this.showZoneTransitionToast(targetCfg);
        } else if (opts.toast) {
          this.showToast(opts.toast, 2800);
        }

        if (opts.view === 'exterior') {
          this.time.delayedCall(220, () => {
            if (!this.cleanedUp) {
              this.checkAutoEnterStoryBeats();
            }
          });
        }
      };

      void performSwitch();
    });
  }

  // ============================================================================
  // Overworld HUD (Cleanly hides whenever any modal/dialog opens)
  // ============================================================================

  private mountHud(): void {
    const root = document.getElementById('hud-overlay-root') ?? document.body;
    const hud = document.createElement('div');
    hud.className = 'gk-ow-hud';
    hud.innerHTML = `
      <div class="gk-ow-topleft">
        <div class="gk-ow-topleft-row">
          <div class="gk-panel gk-biome-pill" data-role="area-pill">
            <span class="gk-biome-dot" data-role="area-dot"></span>
            <span data-role="area-text">MEADOWVALE · HOME-ROW MEADOWS</span>
          </div>
          <button class="gk-panel gk-seal-pill" data-action="open-map" title="Open 10-Region World Map (M)">
            ★ SEALS: <span data-role="seal-count">0/${BIOME_ORDER.length}</span>
          </button>
        </div>
        <button class="gk-panel gk-quest-pill" data-action="open-map" data-role="quest-pill" title="Current Story Objective (Press M for World Map)">
          <span>📖</span>
          <span class="gk-quest-ch" data-role="quest-chapter">Ch. 1</span>
          <span style="opacity:0.55;">·</span>
          <span data-role="quest-objective">Listen to Professor Quill in Meadowvale Town.</span>
        </button>
      </div>

      <div class="gk-panel gk-ow-topright">
        <div class="gk-party-strip" data-role="party-strip"></div>
        <div class="gk-hud-divider"></div>
        <div class="gk-nibs-pill" data-role="nibs-pill" title="Copper Nibs — Spend at any Town Scribe Market">
          <span>🪙</span>
          <span class="gk-mono" data-role="nibs-count">120</span>
          <span class="gk-nibs-unit">NIBS</span>
        </div>
        <button class="gk-orbs-pill" data-action="open-menu" data-role="orbs-pill" title="Capture Orbs carried — Buy more at any Town Scribe Market">
          <span>🔴</span>
          <span class="gk-mono" data-role="orbs-count">×5</span>
        </button>
        <button class="gk-btn gk-btn-sm gk-btn-amber" data-action="open-menu" data-role="evolve-ready-pill" style="display:none;padding:3px 8px;font-size:10.5px;font-weight:900;" title="A Glyphkin in your party is ready to evolve! Click to open Party.">
          ✦ EVOLVE!
        </button>
        <div class="gk-hud-divider"></div>
        <button class="gk-lexidex-btn" data-action="open-lexidex" title="Open Illustrated Lexidex Encyclopedia (L)">
          <div style="font-size:10px;font-weight:800;letter-spacing:0.08em;color:var(--gk-brass-light);">[L] LEXIDEX</div>
          <div class="gk-mono" style="font-size:13px;font-weight:800;" data-role="lexidex-count">1/560</div>
        </button>
        <button class="gk-btn gk-btn-sm gk-btn-amber" data-action="open-map">[M] MAP</button>
        <button class="gk-btn gk-btn-sm" data-action="open-menu">[ESC] MENU</button>
      </div>

      <div class="gk-panel gk-ow-bottomleft">
        <span><span class="gk-keycap" style="height:18px;font-size:10px;">WASD</span> / Arrows = MOVE</span>
        <span style="opacity:0.45;">·</span>
        <span><span class="gk-keycap" style="height:18px;font-size:10px;">SHIFT</span> = SPRINT</span>
        <span style="opacity:0.45;">·</span>
        <span><span class="gk-keycap" style="height:18px;font-size:10px;">SPACE</span> = INTERACT</span>
        <span style="opacity:0.45;">·</span>
        <span><span class="gk-keycap" style="height:18px;font-size:10px;">M</span> = WORLD MAP</span>
        <span style="opacity:0.45;">·</span>
        <span><span class="gk-keycap" style="height:18px;font-size:10px;">L</span> = LEXIDEX</span>
        <span style="opacity:0.45;">·</span>
        <span><span class="gk-keycap" style="height:18px;font-size:10px;">ESC</span> = MENU</span>
      </div>

      <div class="gk-panel gk-ow-prompt" data-role="context-prompt"></div>
      <div class="gk-panel gk-zone-toast" data-role="zone-toast"></div>
      <div class="gk-panel gk-ow-toast" data-role="toast"></div>
    `;

    hud.querySelectorAll('[data-action="open-map"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.activeOverlay && !this.transitioning) {
          this.openWorldRegionMapModal();
        }
      });
    });

    hud.querySelector('[data-action="open-lexidex"]')?.addEventListener('click', () => {
      if (!this.activeOverlay && !this.transitioning) {
        this.openLexidexEncyclopedia();
      }
    });

    hud.querySelectorAll('[data-action="open-menu"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.activeOverlay && !this.transitioning) {
          this.openPauseMenu('party');
        }
      });
    });

    const promptEl = hud.querySelector('[data-role="context-prompt"]') as HTMLDivElement | null;
    promptEl?.addEventListener('click', () => this.handleInteractAction());

    root.appendChild(hud);
    this.hudEl = hud;
    this.mobileControls = new MobileOverworldControls(root, {
      onInteract: () => {
        if (!this.activeOverlay && !this.pauseMenuOpen && !this.transitioning) {
          this.handleInteractAction();
        }
      },
    });
    this.promptEl = promptEl;
    this.toastEl = hud.querySelector('[data-role="toast"]') as HTMLDivElement | null;
    this.zoneToastEl = hud.querySelector('[data-role="zone-toast"]') as HTMLDivElement | null;
    this.refreshHud();
  }

  private setHudVisible(visible: boolean): void {
    if (!this.hudEl) return;
    this.hudEl.style.display = visible ? 'block' : 'none';
    this.mobileControls?.setVisible(visible);
  }

  private refreshHud(): void {
    if (!this.hudEl) return;
    const mapCfg = getOverworldMapConfig(this.currentMapId);
    const townRegion = WORLD_REGIONS[this.currentBiome];

    const areaTextEl = this.hudEl.querySelector('[data-role="area-text"]');
    const areaDotEl = this.hudEl.querySelector('[data-role="area-dot"]') as HTMLElement | null;
    if (areaTextEl) {
      if (this.viewMode === 'gym') {
        const gymLabel = townRegion.gymDoor?.label ?? `${townRegion.townName} Gym`;
        areaTextEl.textContent = `${gymLabel.toUpperCase()} · ${townRegion.keyboardTierShort.toUpperCase()}`;
      } else if (this.viewMode === 'dojo') {
        const dojoLabel = mapCfg.dojoDoor?.label ?? townRegion.dojoDoor?.label ?? `${mapCfg.townName} Dojo`;
        areaTextEl.textContent = `${dojoLabel.toUpperCase()} · HEALING CENTER`;
      } else if (isWildernessRouteMap(this.currentMapId)) {
        areaTextEl.textContent = `WILD ZONE · ${mapCfg.townName.toUpperCase()} (${mapCfg.levelRangeLabel.toUpperCase()})`;
      } else {
        areaTextEl.textContent = `SAFE CITY · ${mapCfg.townName.toUpperCase()}`;
      }
    }
    if (areaDotEl) {
      areaDotEl.style.background =
        this.viewMode === 'exterior' && isWildernessRouteMap(this.currentMapId)
          ? '#f7b538'
          : '#38e88c';
    }

    const nibsCountEl = this.hudEl.querySelector('[data-role="nibs-count"]');
    if (nibsCountEl) {
      nibsCountEl.textContent = String(ensureSaveEconomy(this.save).copperNibs);
    }

    const totalOrbs = getTotalCaptureOrbs(this.save);
    const orbsCountEl = this.hudEl.querySelector('[data-role="orbs-count"]');
    const orbsPillEl = this.hudEl.querySelector('[data-role="orbs-pill"]');
    if (orbsCountEl) {
      orbsCountEl.textContent = `×${totalOrbs}`;
    }
    if (orbsPillEl) {
      orbsPillEl.classList.toggle('empty', totalOrbs <= 0);
      orbsPillEl.setAttribute(
        'title',
        totalOrbs > 0
          ? `${totalOrbs} Capture Orb${totalOrbs === 1 ? '' : 's'} in Satchel — Click to view Satchel`
          : '0 Capture Orbs left! Visit any Town Scribe Market to buy Glyph Orbs.'
      );
    }

    const sealCountEl = this.hudEl.querySelector('[data-role="seal-count"]');
    if (sealCountEl) {
      sealCountEl.textContent = `${getEarnedSealCount(this.save)}/${BIOME_ORDER.length}`;
    }

    const evoReadyEl = this.hudEl.querySelector<HTMLButtonElement>('[data-role="evolve-ready-pill"]');
    if (evoReadyEl) {
      const ownedCatalysts = getOwnedEvolutionCatalysts(this.save).map((c) => c.item.id);
      const readyCount = this.save.party.filter((m) => {
        const def = contentRegistry.getMonster(m.monsterId);
        if (!def) return false;
        return Boolean(
          resolveEvolutionTarget(m, def) || findCatalystEvolutionTarget(m, def, ownedCatalysts)
        );
      }).length;
      evoReadyEl.style.display = readyCount > 0 ? 'inline-flex' : 'none';
      if (readyCount > 0) {
        evoReadyEl.textContent = readyCount > 1 ? `✦ EVOLVE (${readyCount})!` : '✦ EVOLVE!';
      }
    }

    const quest = getCurrentQuestObjective(this.save);
    const questChEl = this.hudEl.querySelector('[data-role="quest-chapter"]');
    const questObjEl = this.hudEl.querySelector('[data-role="quest-objective"]');
    if (questChEl) {
      questChEl.textContent = `Ch. ${quest.chapter}`;
    }
    if (questObjEl) {
      questObjEl.textContent = quest.objective;
    }

    const lexCountEl = this.hudEl.querySelector('[data-role="lexidex-count"]');
    if (lexCountEl) {
      const caught = saveStore.getCaughtCount(this.save);
      const total = Math.max(120, contentRegistry.listMonsters().length);
      lexCountEl.textContent = `${caught}/${total}`;
    }

    const stripEl = this.hudEl.querySelector('[data-role="party-strip"]');
    if (stripEl) {
      stripEl.innerHTML = this.save.party
        .slice(0, 3)
        .map((m, idx) => {
          const def = contentRegistry.getMonster(m.monsterId);
          const ratio = m.maxHp > 0 ? Math.max(0, Math.min(1, m.currentHp / m.maxHp)) : 0;
          const iconSrc = def?.iconUrl || `./assets/icons/${encodeURIComponent(m.monsterId)}.webp`;
          return `
            <div class="gk-party-mini" title="${escapeHtml(def?.name ?? m.monsterId)} Lv.${m.level} (${m.currentHp}/${m.maxHp} HP)">
              <div class="gk-party-slot-frame ${idx === 0 ? 'lead' : ''}">
                <img
                  src="${escapeHtml(iconSrc)}"
                  alt="${escapeHtml(def?.name ?? m.monsterId)}"
                  onerror="this.style.display='none';"
                />
              </div>
              <div class="gk-mini-hp-bg">
                <div class="gk-mini-hp-fill" style="width:${Math.round(ratio * 100)}%;background:${hpColor(ratio)};"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  private showZoneTransitionToast(cfg: RegionConfig): void {
    if (!this.zoneToastEl) return;
    const isWild = isWildernessRouteMap(cfg.mapId);
    const tag = isWild ? 'WILD ZONE' : 'SAFE CITY';
    this.zoneToastEl.classList.remove('safe-city', 'wild-zone');
    this.zoneToastEl.classList.add(isWild ? 'wild-zone' : 'safe-city');
    this.zoneToastEl.innerHTML = `<span class="gk-zone-tag">${tag}</span><span>${escapeHtml(cfg.townName)}</span>`;
    this.zoneToastEl.style.display = 'inline-flex';
    if (this.zoneToastTimeout !== null) {
      window.clearTimeout(this.zoneToastTimeout);
    }
    this.zoneToastTimeout = window.setTimeout(() => {
      if (this.zoneToastEl) {
        this.zoneToastEl.style.display = 'none';
      }
      this.zoneToastTimeout = null;
    }, 3200);
  }

  private showToast(message: string, durationMs = 3000): void {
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

  private updateContextPromptDom(): void {
    this.mobileControls?.setContextPrompt(this.nearbyTarget?.prompt ?? null);
    if (!this.promptEl) return;
    if (!this.nearbyTarget) {
      this.promptEl.style.display = 'none';
      return;
    }
    this.promptEl.innerHTML = `<span class="gk-keycap" style="height:20px;font-size:10px;">SPACE</span> ${escapeHtml(
      this.nearbyTarget.prompt
    )}`;
    this.promptEl.style.display = 'inline-flex';
  }

  // ============================================================================
  // Interactive Pokémon World Map Modal (12 Towns, 24 Maps + Local Wild Habitats)
  // ============================================================================

  private openWorldRegionMapModal(): void {
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.pressedKeys.clear();
    this.setHudVisible(false);
    soundManager.playSfx('ui_click');
    void assetStreamer.ensureOverworldInteriorsLoaded(this);

    const root = document.getElementById('hud-overlay-root') ?? document.body;
    const backdrop = document.createElement('div');
    backdrop.className = 'gk-modal-backdrop gk-interactive';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Glyphkin World Region Map');

    let selectedMapId: OverworldMapId = this.currentMapId;
    let activeContinent: ContinentId = getContinentForBiome(
      getOverworldMapConfig(this.currentMapId).biomeId
    );
    let rosterScope: 'local' | 'core' | 'all' = isWildernessRouteMap(this.currentMapId) ? 'local' : 'all';
    let rosterFilter: 'all' | 'caught' | 'missing' = 'all';
    let closed = false;

    const cleanup = () => {
      if (closed) return;
      closed = true;
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.remove();
    };

    const closeModal = () => {
      cleanup();
      soundManager.playSfx('ui_click');
      this.activeOverlay = null;
      this.setHudVisible(true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'KeyM') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    backdrop.addEventListener('pointerdown', (e) => {
      if (e.target === backdrop) {
        closeModal();
      }
    });

    const earnedSeals = getEarnedSealCount(this.save);
    const visitedMaps = getVisitedMaps(this.save);
    const quest = getCurrentQuestObjective(this.save);
    const currentCfg = getOverworldMapConfig(this.currentMapId);
    const playerPresetId = this.save.playerAppearance?.presetId || 'boy_cobalt';
    const playerChar = contentRegistry.getCharacter(playerPresetId);
    const playerPortrait = playerChar?.portraitPath ?? './assets/characters/boy_cobalt_portrait.webp';
    const currentWhereSuffix =
      this.viewMode === 'dojo'
        ? ' · Inside Scribe Dojo'
        : this.viewMode === 'gym'
          ? ' · Inside Gym'
          : isWildernessRouteMap(this.currentMapId)
            ? ' · Wild Route'
            : ' · Safe Town';

    const ELEMENT_DOT: Record<string, string> = {
      Ember: '#ff7b3b',
      Tide: '#48b3ff',
      Volt: '#ffd43b',
      Terra: '#65c957',
      Gloom: '#a78bfa',
    };

    const renderMap = () => {
      const selectedCfg = getOverworldMapConfig(selectedMapId);
      const selectedIsTown = isTownMap(selectedMapId);
      const selectedIsRoute = isWildernessRouteMap(selectedMapId);
      const biomeRegion = WORLD_REGIONS[selectedCfg.biomeId];
      const isGymCity = Boolean(selectedCfg.gymDoor);
      const unlocked = isRegionUnlocked(this.save, selectedCfg.biomeId);
      const visited =
        visitedMaps.has(selectedMapId) || Boolean(this.save.settings?.veteranMode);
      const canFastTravel = selectedIsTown && unlocked && visited;
      const sealEarned = hasRegionSeal(this.save, selectedCfg.biomeId);
      const reqSeals = getRegionUnlockRequirement(selectedCfg.biomeId);
      const isHere = this.currentMapId === selectedMapId;
      const playerContinent = getContinentForBiome(currentCfg.biomeId);
      const isArchipelagoTab = activeContinent === 'archipelago';
      const activeTownOrder = isArchipelagoTab ? ARCHIPELAGO_TOWN_ORDER : MAINLAND_TOWN_ORDER;
      const activeRouteOrder = isArchipelagoTab ? ARCHIPELAGO_ROUTE_ORDER : MAINLAND_ROUTE_ORDER;
      const activeConnections = isArchipelagoTab
        ? ARCHIPELAGO_TOWN_CONNECTIONS
        : WORLD_TOWN_CONNECTIONS;
      const activeAtlasPath = isArchipelagoTab
        ? WORLD_ARCHIPELAGO_MAP_PATH
        : WORLD_REGION_MAP_PATH;
      const routeStartNum = isArchipelagoTab ? 13 : 1;

      const svgLines = activeConnections.map(([fromId, toId]) => {
        const a = ALL_WORLD_TOWNS[fromId].worldMapPin;
        const b = ALL_WORLD_TOWNS[toId].worldMapPin;
        const routeOpen =
          isRegionUnlocked(this.save, ALL_WORLD_TOWNS[fromId].biomeId) &&
          isRegionUnlocked(this.save, ALL_WORLD_TOWNS[toId].biomeId);
        return `
          <line
            x1="${a.xPct}%" y1="${a.yPct}%"
            x2="${b.xPct}%" y2="${b.yPct}%"
            stroke="${routeOpen ? '#ffe382' : '#6c7c91'}"
            stroke-width="${routeOpen ? '3.0' : '2.0'}"
            stroke-dasharray="${routeOpen ? '7 4' : '4 5'}"
            stroke-opacity="${routeOpen ? '0.92' : '0.52'}"
          />
        `;
      }).join('');

      // Pre-compute caught totals per biome for Gym City badges
      const biomeRosterCache = new Map<BiomeId, ReturnType<typeof getRegionMonsterRoster>>();
      const getCachedRegionSummary = (mId: OverworldMapId) => {
        const cfg = getOverworldMapConfig(mId);
        const spawns = contentRegistry.getBiomeSpawns(cfg.biomeId);
        if (isTownMap(mId) && cfg.gymDoor) {
          let cached = biomeRosterCache.get(cfg.biomeId);
          if (!cached) {
            cached = getRegionMonsterRoster(mId, spawns, this.save);
            biomeRosterCache.set(cfg.biomeId, cached);
          }
          return cached;
        }
        return getRegionMonsterRoster(mId, spawns, this.save);
      };

      const pinButtons = activeTownOrder.map((townId) => {
        const t = ALL_WORLD_TOWNS[townId];
        const pinIsGymCity = Boolean(t.gymDoor);
        const pinUnlocked = isRegionUnlocked(this.save, t.biomeId);
        const pinVisited = visitedMaps.has(townId) || Boolean(this.save.settings?.veteranMode);
        const pinSeal = pinIsGymCity && hasRegionSeal(this.save, t.biomeId);
        const isExactHere = this.currentMapId === townId;
        const roomPeersHere = (multiplayerClient.getRoom()?.peers ?? []).filter(
          (p) => p.peerId !== multiplayerClient.getSelfPeerId() && p.mapId === townId
        );
        const friendBadge =
          roomPeersHere.length > 0
            ? `<span style="margin-left:3px;padding:1px 4px;border-radius:999px;background:#1d4ed8;color:#e0f2fe;font-size:9px;font-weight:800;">👥${roomPeersHere.length}</span>`
            : '';
        const classes = [
          'gk-map-pin',
          !pinIsGymCity ? 'outpost' : '',
          townId === selectedMapId ? 'selected' : '',
          isExactHere ? 'current' : '',
          !pinUnlocked ? 'locked' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const icon = pinSeal
          ? '★'
          : !pinUnlocked
            ? '🔒'
            : pinIsGymCity
              ? pinVisited
                ? `${t.actNumber}`
                : '🧭'
              : pinVisited
                ? '◆'
                : '◇';
        const shortName = t.townName.split(' ')[0];
        const gymRoster = pinIsGymCity ? getCachedRegionSummary(townId) : null;
        const dexBadge =
          gymRoster && pinUnlocked
            ? `<span class="gk-map-pin-dex">${gymRoster.regionCaughtCount}/${gymRoster.regionTotalCount}</span>`
            : '';
        return `
          <button
            class="${classes}"
            data-pin="${townId}"
            style="left:${t.worldMapPin.xPct}%;top:${t.worldMapPin.yPct}%;"
            title="${escapeHtml(t.townName)} (${pinIsGymCity ? 'Gym City' : 'Outpost Town'}) — ${escapeHtml(t.routeLabel)}${
              gymRoster ? ` · Caught ${gymRoster.regionCaughtCount}/${gymRoster.regionTotalCount}` : ''
            }${pinUnlocked && !pinVisited ? ' (Walk Route to Discover)' : ''}"
          >
            <span style="color:${pinSeal ? '#ffd754' : t.accentHex};">${icon}</span>
            <span>${escapeHtml(shortName)}</span>
            ${dexBadge}
            ${friendBadge}
          </button>
        `;
      }).join('');

      const routeButtons = activeRouteOrder.map((routeId, rIdx) => {
        const r = WORLD_ROUTES[routeId];
        const rUnlocked = isRegionUnlocked(this.save, r.biomeId);
        const isExactHere = this.currentMapId === routeId;
        const classes = [
          'gk-map-route-pin',
          routeId === selectedMapId ? 'selected' : '',
          isExactHere ? 'current' : '',
          !rUnlocked ? 'locked' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const shortTag = `R${routeStartNum + rIdx}`;
        return `
          <button
            class="${classes}"
            data-pin="${routeId}"
            style="left:${r.worldMapPin.xPct}%;top:${r.worldMapPin.yPct}%;"
            title="${escapeHtml(r.townName)} (${escapeHtml(r.levelRangeLabel)}) — Click to inspect wild Glyphkin on this route"
          >
            ${shortTag}
          </button>
        `;
      }).join('');

      // Unmistakable animated Player Beacon right on the player's exact Town OR Wilderness Route!
      const curPin = currentCfg.worldMapPin;
      const playerBeaconHtml =
        playerContinent === activeContinent
          ? `
        <div
          class="gk-map-player-beacon"
          data-role="player-beacon"
          style="left:${curPin.xPct}%;top:${curPin.yPct}%;"
        >
          <span class="gk-map-beacon-ring"></span>
          <span class="gk-map-beacon-ring delay"></span>
          <div class="gk-map-beacon-tag">
            <img class="gk-map-beacon-avatar" src="${escapeHtml(playerPortrait)}" alt="You" onerror="this.style.display='none';" />
            <span>YOU</span>
          </div>
        </div>
      `
          : '';

      const statusBadgeText = isHere
        ? '📍 YOU ARE HERE'
        : isGymCity && sealEarned
          ? `★ ${escapeHtml(selectedCfg.sealName)}`
          : !unlocked
            ? `LOCKED (${reqSeals} SEALS)`
            : selectedIsRoute
              ? 'WILD ROUTE'
              : visited
                ? 'DISCOVERED'
                : 'ROUTE OPEN · UNVISITED';

      const roster = getRegionMonsterRoster(
        selectedMapId,
        contentRegistry.getBiomeSpawns(selectedCfg.biomeId),
        this.save
      );
      const pctCaught =
        roster.regionTotalCount > 0
          ? Math.round((roster.regionCaughtCount / roster.regionTotalCount) * 100)
          : 0;

      // Ensure scope matches Town vs Route capabilities
      if (selectedIsTown && rosterScope === 'local') {
        rosterScope = 'core';
      } else if (selectedIsRoute && rosterScope === 'core') {
        rosterScope = 'local';
      }

      const activeScopeEntries =
        rosterScope === 'local'
          ? roster.localSpecies
          : rosterScope === 'core'
            ? roster.coreSpecies
            : roster.regionSpecies;

      const filteredEntries = activeScopeEntries.filter((entry) => {
        if (rosterFilter === 'caught') return entry.caught;
        if (rosterFilter === 'missing') return !entry.caught;
        return true;
      });

      const rosterCardsHtml =
        filteredEntries.length > 0
          ? filteredEntries
              .map((entry) => {
                const def = contentRegistry.getMonster(entry.monsterId);
                const iconPath = entry.seen
                  ? `./assets/icons/${encodeURIComponent(entry.monsterId)}.webp`
                  : `./assets/icons/${encodeURIComponent(entry.monsterId)}_sil.webp`;
                const monName = def?.name ?? entry.monsterId;
                const elem = def?.element ?? '';
                const elemColor = ELEMENT_DOT[elem] ?? '#9fb6cf';
                const cardClass = entry.pristine
                  ? 'pristine'
                  : entry.caught
                    ? 'caught'
                    : entry.seen
                      ? 'seen'
                      : '';
                const badgeClass = entry.pristine
                  ? 'pristine'
                  : entry.caught
                    ? 'caught'
                    : entry.seen
                      ? 'seen'
                      : 'missing';
                const badgeText = entry.pristine
                  ? '★ SHINY'
                  : entry.caught
                    ? '✓ CAUGHT'
                    : entry.seen
                      ? '👁 SEEN'
                      : 'NEW';
                const lvText =
                  entry.minLevel && entry.maxLevel
                    ? entry.minLevel === entry.maxLevel
                      ? `Lv.${entry.minLevel}`
                      : `Lv.${entry.minLevel}–${entry.maxLevel}`
                    : '';
                const subTag = [entry.subRouteLabel, lvText].filter(Boolean).join(' · ');
                return `
                  <div class="gk-roster-card ${cardClass}" title="${escapeHtml(
                    `${monName} (${elem}) · ${subTag || 'Wild'} · ${
                      entry.pristine ? 'Pristine Caught' : entry.caught ? 'Caught' : entry.seen ? 'Seen (Uncaught)' : 'Available in Region (Uncaught)'
                    }`
                  )}">
                    <div class="gk-roster-icon">
                      <img src="${iconPath}" alt="${escapeHtml(monName)}" onerror="this.style.display='none';" />
                    </div>
                    <div class="gk-roster-meta">
                      <div class="gk-roster-name">
                        <span style="display:inline-block;width:6px;height:6px;border-radius:999px;background:${elemColor};margin-right:4px;vertical-align:middle;"></span>${escapeHtml(monName)}
                      </div>
                      <div class="gk-roster-sub">${escapeHtml(subTag || elem)}</div>
                    </div>
                    <span class="gk-roster-badge ${badgeClass}">${badgeText}</span>
                  </div>
                `;
              })
              .join('')
          : `<div style="grid-column:1 / -1;text-align:center;color:#93a8c1;font-size:11.5px;padding:18px 8px;">
              ${
                rosterFilter === 'caught'
                  ? 'No Glyphkin caught in this view yet — explore the wild routes with Glyph Orbs!'
                  : 'All Glyphkin in this view have been caught! ★'
              }
            </div>`;

      const connectedRoutes = selectedCfg.routeExits
        .filter((ex) => isWildernessRouteMap(ex.targetMapId))
        .map((ex) => ({ id: ex.targetMapId, cfg: getOverworldMapConfig(ex.targetMapId) }));

      const connectedRoutesHtml =
        selectedIsTown && connectedRoutes.length > 0
          ? `<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:10.5px;color:#b2c7de;">
               <span style="font-weight:800;color:#ffe382;">Nearby Wild Routes:</span>
               ${connectedRoutes
                 .map(
                   (cr) => `
                     <button type="button" class="gk-map-filter-btn" data-pin="${cr.id}" style="border-color:#d9ab4f;color:#ffeab0;">
                       🌿 ${escapeHtml(cr.cfg.townName)}
                     </button>
                   `
                 )
                 .join('')}
             </div>`
          : '';

      const dojoText = selectedCfg.dojoDoor?.label ?? `${selectedCfg.townName} Dojo`;
      const marketText = selectedCfg.marketDoor?.label ?? null;
      const gymText = selectedCfg.gymDoor?.label ?? null;
      const totalOrbs = getTotalCaptureOrbs(this.save);

      backdrop.innerHTML = `
        <div class="gk-panel gk-worldmap-shell">
          <div class="gk-modal-header" style="margin-bottom:0;flex-wrap:wrap;">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <h2 class="gk-modal-title" style="font-size:18px;">GLYPHKIN WORLD REGION MAP</h2>
                <span class="gk-worldmap-loc-banner" data-role="you-are-here-banner">
                  <span>📍 YOU ARE HERE:</span>
                  <span>${escapeHtml(currentCfg.townName)}${escapeHtml(currentWhereSuffix)}</span>
                </span>
              </div>
              <div style="font-size:11.5px;color:var(--gk-muted);display:flex;gap:10px;flex-wrap:wrap;margin-top:3px;">
                <span><strong style="color:#ffd754;">★ ${earnedSeals}/${BIOME_ORDER.length} Seals</strong></span>
                <span>·</span>
                <span><strong style="color:#ffb3ad;">🔴 ×${totalOrbs} Orbs</strong></span>
                <span>·</span>
                <span style="color:#f6ebd2;">
                  <strong style="color:#ffd754;">📖 Ch. ${quest.chapter}:</strong> ${escapeHtml(quest.objective)}
                </span>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button
                type="button"
                class="gk-btn gk-btn-sm ${!isArchipelagoTab ? 'gk-btn-primary' : ''}"
                data-continent="mainland"
              >
                🗺️ Mainland (Acts 1–6)${playerContinent === 'mainland' ? ' ●' : ''}
              </button>
              <button
                type="button"
                class="gk-btn gk-btn-sm ${isArchipelagoTab ? 'gk-btn-primary' : ''}"
                data-continent="archipelago"
              >
                🏝️ Archipelago (Acts 7–10)${playerContinent === 'archipelago' ? ' ●' : ''}
              </button>
              ${
                !isHere || playerContinent !== activeContinent
                  ? `<button class="gk-btn gk-btn-sm gk-btn-amber" data-action="jump-here">📍 My Location</button>`
                  : ''
              }
              <button class="gk-btn gk-btn-sm" data-action="close-map">Close (M / ESC)</button>
            </div>
          </div>

          <div class="gk-worldmap-grid">
            <div class="gk-worldmap-canvas-col">
              <div class="gk-worldmap-canvas">
                <div class="gk-worldmap-canvas-bg">
                  <img
                    src="${activeAtlasPath}"
                    alt="${isArchipelagoTab ? 'Unbound Archipelago World Atlas (Acts 7–10)' : 'Glyphkin Mainland World Atlas (Acts 1–6)'}"
                    onerror="this.style.opacity='0.12';"
                  />
                </div>
                <svg class="gk-worldmap-routes" viewBox="0 0 100 100" preserveAspectRatio="none">
                  ${svgLines}
                </svg>
                ${routeButtons}
                ${pinButtons}
                ${playerBeaconHtml}
              </div>
              <div class="gk-worldmap-legend">
                <span><strong style="color:#ffd754;">● YOU</strong> = Current Location</span>
                <span><strong style="color:#95f2bc;">${isArchipelagoTab ? '7–10' : '1–6'}</strong> = Gym Cities (Region Caught)</span>
                <span><strong style="color:#93c4e6;">◆</strong> = Outpost Towns</span>
                <span><strong style="color:#f7c95c;">${isArchipelagoTab ? 'R13–R20' : 'R1–R12'}</strong> = Wild Routes (Click to inspect!)</span>
              </div>
            </div>

            <div class="gk-worldmap-inspector">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span style="font-size:10.5px;font-weight:800;letter-spacing:0.07em;color:${selectedCfg.accentHex};">
                  REGION ${selectedCfg.actNumber} · ${
                    selectedIsRoute ? 'WILDERNESS ROUTE' : isGymCity ? 'GYM CITY' : 'OUTPOST TOWN'
                  } · ${escapeHtml(selectedCfg.keyboardTierShort.toUpperCase())}
                </span>
                <span style="font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:4px;border:1px solid ${
                  isHere ? '#3cf08c' : isGymCity && sealEarned ? '#ffd754' : canFastTravel ? '#4e698a' : '#5e6d80'
                };background:${
                  isHere ? '#17402c' : isGymCity && sealEarned ? '#4f3812' : '#1d2a3a'
                };color:${
                  isHere ? '#c9ffe1' : isGymCity && sealEarned ? '#ffe382' : canFastTravel ? '#dce8f7' : '#96a7bc'
                };">
                  ${statusBadgeText}
                </span>
              </div>

              <div>
                <div style="font-size:18px;font-weight:800;color:var(--gk-ivory);">${escapeHtml(selectedCfg.townName)}</div>
                <div style="font-size:12px;color:var(--gk-brass-light);font-weight:700;">
                  ${escapeHtml(selectedCfg.routeLabel)} · <span class="gk-mono" style="color:#d6f5e3;">${escapeHtml(selectedCfg.levelRangeLabel)}</span>
                </div>
              </div>

              <div class="gk-map-roster-box">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                  <div style="font-size:10.5px;font-weight:900;letter-spacing:0.06em;text-transform:uppercase;color:#ffe382;">
                    ${escapeHtml(biomeRegion.routeLabel.split('·')[0].trim())} · REGION MONSTERS
                  </div>
                  <div class="gk-mono" style="font-size:11px;font-weight:800;color:#9effc7;">
                    ${roster.regionCaughtCount}/${roster.regionTotalCount} CAUGHT (${pctCaught}%)
                  </div>
                </div>
                <div class="gk-map-progress-track">
                  <div class="gk-map-progress-fill" style="width:${pctCaught}%;"></div>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:10px;color:#a8bdd4;">
                  <span>✓ Caught: <strong style="color:#9effc7;">${roster.regionCaughtCount}</strong></span>
                  <span>👁 Seen: <strong style="color:#ffe299;">${roster.regionSeenCount}</strong></span>
                  <span>Missing: <strong style="color:#dce8f5;">${Math.max(0, roster.regionTotalCount - roster.regionCaughtCount)}</strong></span>
                  <span>★ Pristine: <strong style="color:#ffd754;">${roster.regionPristineCount}</strong></span>
                </div>

                <div class="gk-map-filter-row">
                  <div class="gk-map-pill-group">
                    ${
                      selectedIsRoute
                        ? `<button type="button" class="gk-map-filter-btn ${rosterScope === 'local' ? 'active' : ''}" data-scope="local">This Route (${roster.localCaughtCount}/${roster.localTotalCount})</button>`
                        : `<button type="button" class="gk-map-filter-btn ${rosterScope === 'core' ? 'active' : ''}" data-scope="core">Core Wilds (${roster.coreCaughtCount}/${roster.coreTotalCount})</button>`
                    }
                    <button type="button" class="gk-map-filter-btn ${rosterScope === 'all' ? 'active' : ''}" data-scope="all">All Region (${roster.regionCaughtCount}/${roster.regionTotalCount})</button>
                  </div>
                  <div class="gk-map-pill-group">
                    <button type="button" class="gk-map-filter-btn ${rosterFilter === 'all' ? 'active' : ''}" data-filter="all">All</button>
                    <button type="button" class="gk-map-filter-btn ${rosterFilter === 'caught' ? 'active' : ''}" data-filter="caught">Caught</button>
                    <button type="button" class="gk-map-filter-btn ${rosterFilter === 'missing' ? 'active' : ''}" data-filter="missing">Missing</button>
                  </div>
                </div>

                <div class="gk-roster-grid" data-role="region-roster-grid">
                  ${rosterCardsHtml}
                </div>
                ${connectedRoutesHtml}
              </div>

              <div style="background:#131b26;border:1px solid #35475e;border-radius:6px;padding:6px 9px;font-size:11px;color:#cbd9ea;line-height:1.45;">
                <div>• <strong>Keys:</strong> <span style="color:#d6f5e3;">${escapeHtml(selectedCfg.keyboardFocus)}</span></div>
                ${
                  selectedIsTown
                    ? `<div>• <strong>Services:</strong> ${escapeHtml(dojoText)} (${this.save.settings?.autoHealAfterBattle || this.save.settings?.cozyMode ? 'Free Heal' : 'Scribe Clinic'})${marketText ? ` · ${escapeHtml(marketText)} (Orbs, Potions &amp; Gear)` : ''}${gymText ? ` · ${escapeHtml(gymText)}` : ''}</div>`
                    : `<div>• <strong>Wild Zone:</strong> Roaming Glyphkin &amp; hidden tall-grass encounters · Bring Glyph Orbs!</div>`
                }
                ${
                  selectedCfg.mythicalAltar
                    ? '<div style="color:#d7c7ff;">• <strong>Mythical Altar:</strong> Battle &amp; Catch #112–#120!</div>'
                    : ''
                }
              </div>

              ${(() => {
                const room = multiplayerClient.getRoom();
                const otherPeers = (room?.peers ?? []).filter(
                  (p) => p.peerId !== room?.selfPeerId
                );
                if (otherPeers.length === 0) return '';
                return `
                  <div style="background:rgba(16,32,52,0.9);border:1px solid rgba(99,216,255,0.45);border-radius:6px;padding:7px 9px;display:flex;flex-direction:column;gap:5px;">
                    <div style="font-size:10.5px;font-weight:900;letter-spacing:0.06em;color:#7ef7ff;">
                      🌐 FRIENDS IN ROOM (${otherPeers.length}) — WARP TO FRIEND
                    </div>
                    ${otherPeers
                      .map(
                        (peer) => `
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;color:#dff4ff;">
                          <span><strong>${escapeHtml(peer.name)}</strong> · ${escapeHtml(peer.mapId)} (${escapeHtml(peer.status)})</span>
                          <button type="button" class="gk-btn gk-btn-sm gk-btn-primary" data-warp-peer="${escapeHtml(peer.peerId)}">🧭 Warp</button>
                        </div>
                      `
                      )
                      .join('')}
                  </div>
                `;
              })()}

              <div style="margin-top:auto;display:flex;gap:8px;">
                ${
                  selectedIsTown
                    ? canFastTravel
                      ? `<button class="gk-btn gk-btn-primary" style="flex:1;" data-action="fast-travel">
                          ${isHere && this.viewMode === 'exterior' ? 'Return to Town Plaza' : `Fast Travel to ${escapeHtml(selectedCfg.townName)}`}
                        </button>`
                      : unlocked
                        ? `<button class="gk-btn" style="flex:1;opacity:0.65;cursor:not-allowed;" disabled>
                            Walk Route to Discover
                          </button>`
                        : `<button class="gk-btn" style="flex:1;opacity:0.55;cursor:not-allowed;" disabled>
                            Earn ${reqSeals} Gym Seal${reqSeals === 1 ? '' : 's'} to Unlock
                          </button>`
                    : `<button class="gk-btn gk-btn-amber" style="flex:1;" data-pin="${selectedCfg.biomeId}">
                        Inspect ${escapeHtml(biomeRegion.townName)} (Region Hub)
                      </button>`
                }
              </div>
            </div>
          </div>
        </div>
      `;

      backdrop.querySelector('[data-action="close-map"]')?.addEventListener('click', closeModal);
      backdrop.querySelectorAll<HTMLButtonElement>('[data-continent]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextCont = btn.dataset.continent as ContinentId | undefined;
          if (!nextCont || nextCont === activeContinent) return;
          activeContinent = nextCont;
          selectedMapId =
            nextCont === playerContinent
              ? this.currentMapId
              : nextCont === 'archipelago'
                ? 'CoralScriptReef'
                : 'HomeRowMeadows';
          rosterScope = isWildernessRouteMap(selectedMapId) ? 'local' : 'all';
          soundManager.playSfx('ui_click');
          renderMap();
        });
      });
      backdrop.querySelector('[data-action="jump-here"]')?.addEventListener('click', () => {
        activeContinent = playerContinent;
        selectedMapId = this.currentMapId;
        rosterScope = isWildernessRouteMap(this.currentMapId) ? 'local' : 'all';
        soundManager.playSfx('ui_click');
        renderMap();
      });
      backdrop.querySelectorAll<HTMLButtonElement>('[data-pin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.pin as OverworldMapId;
          if (ALL_OVERWORLD_MAPS[id]) {
            selectedMapId = id;
            rosterScope = isWildernessRouteMap(id) ? 'local' : 'all';
            soundManager.playSfx('ui_click');
            renderMap();
          }
        });
      });
      backdrop.querySelectorAll<HTMLButtonElement>('[data-scope]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sc = btn.dataset.scope as 'local' | 'core' | 'all' | undefined;
          if (sc) {
            rosterScope = sc;
            soundManager.playSfx('ui_click');
            renderMap();
          }
        });
      });
      backdrop.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fl = btn.dataset.filter as 'all' | 'caught' | 'missing' | undefined;
          if (fl) {
            rosterFilter = fl;
            soundManager.playSfx('ui_click');
            renderMap();
          }
        });
      });

      backdrop.querySelectorAll<HTMLButtonElement>('[data-warp-peer]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.dataset.warpPeer;
          const room = multiplayerClient.getRoom();
          const peer = room?.peers.find((p) => p.peerId === pid);
          if (!peer) return;
          cleanup();
          this.activeOverlay = null;
          this.setHudVisible(true);
          this.warpToFriendMap(peer.mapId, peer.biome, peer.viewMode);
        });
      });

      backdrop.querySelector('[data-action="fast-travel"]')?.addEventListener('click', () => {
        if (!isTownMap(selectedMapId)) return;
        const dest = ALL_WORLD_TOWNS[selectedMapId];
        cleanup();
        this.activeOverlay = null;
        this.setHudVisible(true);
        this.transitionToView({
          mapId: selectedMapId,
          biomeId: dest.biomeId,
          view: 'exterior',
          spawn: { ...dest.spawnPoint },
          dir: 'down',
          toast: `Arrived in ${dest.townName} (${dest.routeLabel})!`,
        });
      });
    };

    renderMap();
    root.appendChild(backdrop);
    this.activeOverlay = { close: cleanup };
  }

  // ============================================================================
  // Pokémon-Style Story Dialogue Overlay & Scripted Story Beat Runner
  // ============================================================================

  private openStoryDialogueModal(
    lines: readonly StoryDialogueLine[],
    onFinish: () => void,
    finalButtonLabel = 'Continue',
    voContext?: { beatId: string; phase: 'dialogue' | 'victory' }
  ): void {
    if (lines.length === 0) {
      onFinish();
      return;
    }

    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.pressedKeys.clear();
    this.setHudVisible(false);
    soundManager.playSfx('ui_click');
    if (voContext) {
      soundManager.prefetchVo(
        lines.map((_, i) => getStoryLineVoClip(voContext.beatId, voContext.phase, i))
      );
    }

    const root = document.getElementById('hud-overlay-root') ?? document.body;
    const backdrop = document.createElement('div');
    backdrop.className = 'gk-modal-backdrop gk-interactive';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Story Dialogue');

    const roleMeta: Record<
      StorySpeakerRole,
      { label: string; color: string; bg: string }
    > = {
      mentor: { label: 'MENTOR', color: '#69e89b', bg: '#153626' },
      rival: { label: 'RIVAL', color: '#ff8a80', bg: '#471a20' },
      villain: { label: 'TEAM REDACT', color: '#d78cff', bg: '#33164a' },
      master: { label: 'MASTER', color: '#ffd754', bg: '#4a3610' },
      narrator: { label: 'STORY', color: '#e2b878', bg: '#222e3d' },
    };

    let idx = 0;
    let closed = false;
    let keyboardReady = false;
    let readyTimer = window.setTimeout(() => {
      keyboardReady = true;
    }, 150);

    const cleanup = () => {
      if (closed) return;
      closed = true;
      soundManager.stopVo();
      window.clearTimeout(readyTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.remove();
    };

    const advance = () => {
      if (closed) return;
      soundManager.playSfx('ui_click');
      if (idx + 1 < lines.length) {
        idx += 1;
        keyboardReady = false;
        window.clearTimeout(readyTimer);
        readyTimer = window.setTimeout(() => {
          keyboardReady = true;
        }, 120);
        renderLine();
      } else {
        cleanup();
        this.activeOverlay = null;
        this.setHudVisible(true);
        onFinish();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!keyboardReady) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        advance();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    const renderLine = () => {
      const line = lines[idx];
      const baseMeta = roleMeta[line.role] ?? roleMeta.narrator;
      const isProofreader =
        line.role === 'villain' && /proofreader|serif|margin/i.test(line.speaker);
      const meta = isProofreader
        ? { label: 'PROOFREADERS', color: '#f472b6', bg: '#4a183b' }
        : baseMeta;
      const speakerColor = line.accentHex ?? meta.color;
      const isLast = idx === lines.length - 1;
      const btnText = isLast ? finalButtonLabel : 'Next';
      const lineVoClip = voContext
        ? getStoryLineVoClip(voContext.beatId, voContext.phase, idx)
        : null;
      if (lineVoClip) {
        void soundManager.playVo(lineVoClip);
      }

      backdrop.innerHTML = `
        <div class="gk-panel gk-story-dialog-box">
          <div class="gk-story-header">
            <div class="gk-story-speaker-row">
              <span class="gk-role-pill" style="color:${meta.color};background:${meta.bg};">${meta.label}</span>
              <h2 class="gk-modal-title" style="color:${speakerColor};font-size:18px;">${escapeHtml(line.speaker)}</h2>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              ${lineVoClip ? '<button type="button" class="gk-btn gk-btn-sm" data-action="story-replay-vo" title="Replay voice line">🔊 Replay</button>' : ''}
              <span class="gk-mono gk-story-counter">${idx + 1}/${lines.length}</span>
            </div>
          </div>

          <div class="gk-story-body">
            "${escapeHtml(line.text)}"
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <span style="font-size:11px;color:var(--gk-muted);font-weight:700;">
              Press <span class="gk-keycap" style="height:18px;font-size:10px;">SPACE</span> or <span class="gk-keycap" style="height:18px;font-size:10px;">ENTER</span>
            </span>
            <button class="gk-btn gk-btn-primary" data-action="story-next">
              ${escapeHtml(btnText)}
              <span class="gk-keycap" style="margin-left:7px;height:20px;font-size:10px;">SPACE</span>
            </button>
          </div>
        </div>
      `;

      backdrop.querySelector('[data-action="story-next"]')?.addEventListener('click', advance);
      if (lineVoClip) {
        backdrop.querySelector('[data-action="story-replay-vo"]')?.addEventListener('click', () => {
          void soundManager.playVo(lineVoClip);
        });
      }
    };

    renderLine();
    root.appendChild(backdrop);
    this.activeOverlay = { close: cleanup };
  }

  private checkAutoEnterStoryBeats(): void {
    if (
      this.cleanedUp ||
      this.viewMode !== 'exterior' ||
      this.activeOverlay ||
      this.pauseMenuOpen ||
      this.transitioning
    ) {
      return;
    }
    const activeBeats = getActiveStoryBeatsForMap(this.save, this.currentMapId);
    const autoBeat = activeBeats.find((b) => b.autoOnEnterMap);
    if (autoBeat) {
      this.triggerStoryBeat(autoBeat);
    }
  }

  private triggerStoryBeat(beat: StoryBeatDef): void {
    if (this.cleanedUp || this.activeOverlay || this.transitioning) return;
    this.pressedKeys.clear();
    if (beat.battle) {
      soundManager.playSfx('wild_alert', { gain: 0.72 });
    }

    const finalLabel = beat.battle ? `Battle ${beat.battle.title}!` : 'Continue';
    this.openStoryDialogueModal(
      beat.dialogue,
      () => {
        if (this.cleanedUp) return;

        if (beat.battle) {
          const battleSpec = beat.battle;
          const enemyIds =
            battleSpec.kind === 'rival'
              ? [
                  getRivalStarterId(this.save.starterId, battleSpec.stage ?? 1),
                  ...(battleSpec.extraEnemyIds ?? []),
                ]
              : battleSpec.fixedEnemyIds ?? ['gk_011'];

          pendingStoryBeat = {
            beatId: beat.id,
            mapId: this.currentMapId,
            x: this.playerX,
            y: this.playerY,
          };

          const battleRegion = WORLD_REGIONS[battleSpec.biomeId];
          const isRival = battleSpec.kind === 'rival';
          const isProofreader =
            !isRival && (beat.chapter >= 7 || /proofreader|serif|margin/i.test(battleSpec.title));
          const storyPortrait = isRival
            ? './assets/characters/rival_02_portrait.webp'
            : './assets/characters/boss_trainer_inkwell_portrait.webp';
          const storyTrainerOverride: Partial<TrainerPersonaDef> = {
            id: `story_${beat.id}`,
            name: battleSpec.title,
            title: isRival
              ? 'Crimson Scribe Rival'
              : isProofreader
                ? 'The Unbound Proofreaders'
                : 'Team Redact',
            rank: 'trainer',
            biome: battleSpec.biomeId,
            actIndex: battleRegion.actNumber,
            portraitAsset: storyPortrait,
            accentColor: isRival ? '#ff6b6b' : isProofreader ? '#f472b6' : '#b78cff',
            introTaunt: beat.dialogue[beat.dialogue.length - 1]?.text ?? `Prepare to battle ${battleSpec.title}!`,
            acePhaseQuote: isRival
              ? 'No holding back! My ace is giving everything!'
              : isProofreader
                ? 'Behold the Unbound Proofreaders’ spotless final draft!'
                : 'Witness Team Redact’s final strike!',
            defeatQuote: isRival
              ? 'Whoa—your typing rhythm keeps getting sharper! Next time I’ll catch up!'
              : isProofreader
                ? 'Impossible! Your living cadence shattered our stasis lock!'
                : 'Impossible! Clean keystrokes shattered our redaction!',
          };
          this.startBattleTransition(
            {
              enemyMonsterId: enemyIds[0],
              enemyIds,
              enemyLevel: battleSpec.level,
              mode: battleSpec.kind === 'rival' ? 'trial' : 'alpha',
              biomeId: battleSpec.biomeId,
              wordPackId: BIOME_WORD_PACK_MAP[battleSpec.biomeId],
              actIndex: battleRegion.actNumber,
              returnScene: 'OverworldScene',
              trainerId: isRival ? 'trn_act6_rook' : undefined,
              trainerOverride: storyTrainerOverride,
              encounterRank: 'trainer',
              skipPreBattleTaunt: true,
            },
            { isStoryBattle: true }
          );
          return;
        }

        // Non-battle story beat (e.g. Professor Quill intro, Lexicon Champion coronation)
        markStoryBeatCompleted(this.save, beat.id);
        void saveStore.save(this.save);
        if (beat.id === 'ch6_champion_coronation' || beat.id === 'ch10_archipelago_coronation') {
          void soundManager.playSfx('act_fanfare', { gain: 0.95 });
        }
        this.rebuildStoryActors();
        this.refreshHud();
        this.showToast(`📖 ${beat.chapterTitle} — ${beat.title}`, 4000);
      },
      finalLabel,
      { beatId: beat.id, phase: 'dialogue' }
    );
  }

  // ============================================================================
  // Matte Brass-Slate Dialogue / Trainer Challenge Modal (Zero backdrop-filter)
  // ============================================================================

  private openDialogueModal(opts: {
    speaker: string;
    subtitle: string;
    body: string;
    accentColor?: string;
    primaryLabel?: string;
    onPrimary?: () => void;
    mandatory?: boolean;
    voClip?: string | null;
  }): void {
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.pressedKeys.clear();
    this.setHudVisible(false);
    soundManager.playSfx('ui_click');
    if (opts.voClip) {
      void soundManager.playVo(opts.voClip);
    }

    const isMandatory = Boolean(opts.mandatory && opts.onPrimary);
    const root = document.getElementById('hud-overlay-root') ?? document.body;
    const backdrop = document.createElement('div');
    backdrop.className = 'gk-modal-backdrop gk-interactive';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    let closed = false;
    let keyboardReady = false;
    const readyTimer = window.setTimeout(() => {
      keyboardReady = true;
    }, 160);

    const cleanup = () => {
      if (closed) return;
      closed = true;
      soundManager.stopVo();
      window.clearTimeout(readyTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.remove();
    };

    const closeOnly = () => {
      if (isMandatory) return;
      cleanup();
      soundManager.playSfx('ui_click');
      this.activeOverlay = null;
      this.setHudVisible(true);
    };

    const triggerPrimary = () => {
      cleanup();
      this.activeOverlay = null;
      this.setHudVisible(true);
      opts.onPrimary?.();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!keyboardReady) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (!isMandatory) closeOnly();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (opts.onPrimary) {
          triggerPrimary();
        } else {
          closeOnly();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    backdrop.addEventListener('pointerdown', (e) => {
      if (e.target === backdrop && !isMandatory) {
        closeOnly();
      }
    });

    const accent = opts.accentColor ?? '#e2b878';
    backdrop.innerHTML = `
      <div class="gk-panel gk-dialog-box">
        <div class="gk-modal-header" style="margin-bottom:0;">
          <div>
            <h2 class="gk-modal-title" style="color:${accent};">${escapeHtml(opts.speaker)}</h2>
            <div style="font-size:11.5px;color:var(--gk-muted);font-weight:700;">${escapeHtml(opts.subtitle)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${opts.voClip ? '<button type="button" class="gk-btn gk-btn-sm" data-action="replay-vo" title="Replay voice line">🔊 Replay</button>' : ''}
            ${isMandatory ? '' : '<button class="gk-btn gk-btn-sm" data-action="close">Close (ESC)</button>'}
          </div>
        </div>

        <div style="background:#172230;border:1px solid #41556e;border-radius:7px;padding:13px 15px;font-size:14px;line-height:1.55;color:var(--gk-ivory);">
          "${escapeHtml(opts.body)}"
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
          ${
            opts.onPrimary
              ? `${isMandatory ? '' : '<button class="gk-btn" data-action="close">Step Back</button>'}
                 <button class="gk-btn gk-btn-primary" data-action="primary">
                   ${escapeHtml(opts.primaryLabel ?? 'Battle!')}
                   <span class="gk-keycap" style="margin-left:7px;height:20px;font-size:10px;">SPACE</span>
                 </button>`
              : `<button class="gk-btn gk-btn-primary" data-action="close">
                   Continue <span class="gk-keycap" style="margin-left:7px;height:20px;font-size:10px;">SPACE</span>
                 </button>`
          }
        </div>
      </div>
    `;

    backdrop.querySelectorAll('[data-action="close"]').forEach((b) => {
      b.addEventListener('click', closeOnly);
    });
    backdrop.querySelector('[data-action="primary"]')?.addEventListener('click', triggerPrimary);
    if (opts.voClip) {
      const clipId = opts.voClip;
      backdrop.querySelector('[data-action="replay-vo"]')?.addEventListener('click', () => {
        void soundManager.playVo(clipId);
      });
    }

    root.appendChild(backdrop);
    this.activeOverlay = { close: cleanup };
  }

  private openLexidexEncyclopedia(initialMonsterId?: string): void {
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.pressedKeys.clear();
    this.setHudVisible(false);
    soundManager.playSfx('ui_click');
    this.activeOverlay = openLexidexViewerModal({
      save: this.save,
      initialMonsterId: initialMonsterId ?? this.save.party[0]?.monsterId,
      onClose: () => {
        this.activeOverlay = null;
        this.setHudVisible(true);
        this.refreshHud();
      },
    });
  }

  private openPauseMenu(initialTab: PauseTabId): void {
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.pressedKeys.clear();
    this.pauseMenuOpen = true;
    this.setHudVisible(false);
    soundManager.playSfx('ui_click');
    this.persistPositionNow();
    soundManager.stopVo();

    this.activeOverlay = openPauseOverlay({
      save: this.save,
      initialTab,
      onClose: () => {
        this.activeOverlay = null;
        this.pauseMenuOpen = false;
        this.setHudVisible(true);
        this.refreshHud();
        this.refreshFollowerTexture();
      },
      onSaveChanged: (updated) => {
        this.save = updated;
        this.refreshHud();
        this.refreshFollowerTexture();
      },
      onReturnToTitle: () => {
        this.activeOverlay = null;
        this.pauseMenuOpen = false;
        this.persistPositionNow();
    soundManager.stopVo();
        this.scene.start('TitleScene');
      },
      onOpenMultiplayer: () => {
        this.openMultiplayerLobby();
      },
    });
  }

  private openMultiplayerLobby(): void {
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.pressedKeys.clear();
    this.setHudVisible(false);
    this.activeOverlay = openMultiplayerLobbyModal({
      save: this.save,
      onInteractPeer: (peerId, action) => {
        const room = multiplayerClient.getRoom();
        const peer = room?.peers.find((p) => p.peerId === peerId);
        if (!peer) return;
        if (action === 'warp') {
          this.warpToFriendMap(peer.mapId, peer.biome, peer.viewMode);
        } else if (action === 'trade') {
          multiplayerClient.inviteTrade(peer.peerId);
          this.showToast(`Sent Trade invite to ${peer.name}!`, 2600);
        } else if (action === 'pvp') {
          const cfg = room?.config;
          multiplayerClient.invitePvp(
            peer.peerId,
            {
              mode: '1v1',
              levelCap: cfg?.pvpLevelCap ?? 'cap_25',
              wpmHandicap: cfg?.pvpWpmHandicap ?? 'relative_avg',
              allowOnePotion: cfg?.pvpAllowOnePotion ?? false,
            },
            buildPartySnapshotsFromSave(this.save),
            this.currentBiome
          );
          this.showToast(`Challenged ${peer.name} to a PvP Typing Clash!`, 2600);
        }
      },
      onStartDojoChallenge: (kind) => {
        this.openDojoMultiplayerOverlay(null, kind);
      },
      onTeamUpGym: () => {
        const townRegion = WORLD_REGIONS[this.currentBiome];
        const gm = townRegion?.gymMaster;
        if (!gm) return;
        const bossPersona = contentRegistry.getScribeMasterForBiome(this.currentBiome);
        this.startBattleTransition(
          {
            enemyMonsterId: gm.monsterId,
            enemyIds: [gm.monsterId, ...gm.guardIds],
            enemyLevel: gm.level,
            mode: 'boss',
            biomeId: this.currentBiome,
            wordPackId: BIOME_WORD_PACK_MAP[this.currentBiome],
            actIndex: townRegion.actNumber,
            returnScene: 'OverworldScene',
            trainerId: bossPersona?.id,
            encounterRank: 'scribe_boss',
            skipPreBattleTaunt: true,
          },
          { trainerId: gm.id, isGymMaster: true }
        );
      },
      onClose: () => {
        this.activeOverlay = null;
        this.setHudVisible(true);
        this.refreshHud();
      },
    });
  }

  private warpToFriendMap(
    targetMapId: string,
    targetBiome: BiomeId,
    targetViewMode: OverworldViewMode
  ): void {
    const room = multiplayerClient.getRoom();
    const policy = room?.config.warpPolicy ?? 'unlocked_regions_only';
    if (
      policy === 'unlocked_regions_only' &&
      !isRegionUnlocked(this.save, targetBiome) &&
      !this.save.settings?.veteranMode
    ) {
      this.showToast(
        `Earn more Gym Seals (or set Warp Policy to "Follow Party Anywhere") to warp to ${targetMapId}.`,
        3600
      );
      return;
    }
    const safeMapId = (ALL_OVERWORLD_MAPS[targetMapId as OverworldMapId]
      ? targetMapId
      : targetBiome) as OverworldMapId;
    const cfg = getOverworldMapConfig(safeMapId);
    const spawn =
      targetViewMode === 'gym'
        ? { ...GYM_INTERIOR_POINTS.entrySpawn }
        : targetViewMode === 'dojo'
          ? { ...DOJO_INTERIOR_POINTS.entrySpawn }
          : { ...cfg.spawnPoint };
    this.transitionToView({
      mapId: safeMapId,
      biomeId: cfg.biomeId,
      view: targetViewMode,
      spawn,
      dir: 'down',
      toast: `Warped to friend in ${cfg.townName}!`,
    });
  }

  private openRemotePeerMenu(peer: RoomPeerSummary): void {
    if (this.activeOverlay || this.transitioning) return;
    this.pressedKeys.clear();
    this.setHudVisible(false);
    this.activeOverlay = openPeerActionModal({
      peer,
      onJoinBattle: (battleId, label) => {
        this.joinCoopBattleFromOverworld(battleId, label, peer.biome);
      },
      onInviteTrade: (peerId) => {
        multiplayerClient.inviteTrade(peerId);
        this.showToast(`Sent Trade invite to ${peer.name}!`, 2600);
      },
      onInvitePvp: (peerId, config) => {
        multiplayerClient.invitePvp(
          peerId,
          config,
          buildPartySnapshotsFromSave(this.save),
          this.currentBiome
        );
        this.showToast(`Sent PvP Typing Clash challenge to ${peer.name}!`, 2600);
      },
      onInviteParty: (peerId) => {
        multiplayerClient.sendPartyInvite(
          peerId,
          `Come join me at ${getOverworldMapConfig(this.currentMapId).townName}!`,
          this.currentMapId,
          this.currentBiome,
          this.viewMode
        );
        this.showToast(`Sent Team-Up ping to ${peer.name}!`, 2200);
      },
      onClose: () => {
        this.activeOverlay = null;
        this.setHudVisible(true);
      },
    });
  }

  private openDojoMultiplayerOverlay(
    initialChallenge: import('../multiplayer/types').DojoChallengeSnapshot | null,
    defaultKind: 'sprint' | 'relay' = 'sprint'
  ): void {
    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }
    this.pressedKeys.clear();
    this.setHudVisible(false);
    this.activeOverlay = openDojoMultiplayerModal({
      save: this.save,
      biomeId: this.currentBiome,
      initialChallenge,
      defaultKind,
      onClose: (healed) => {
        this.activeOverlay = null;
        this.setHudVisible(true);
        this.refreshHud();
        if (healed) this.showToast('Squad fully healed & purified from Scribe Dojo challenge!', 2800);
      },
    });
  }

  private joinCoopBattleFromOverworld(battleId: string, label: string, biomeId: BiomeId): void {
    multiplayerClient.joinCoopBattle(battleId, buildPartySnapshotsFromSave(this.save));
    this.showToast(`Joining ${label}...`, 1800);
    this.transitioning = true;
    this.pressedKeys.clear();
    this.persistPositionNow();
    this.scene.start('MultiplayerBattleScene', {
      mode: 'coop',
      battleId,
      biomeId,
      returnScene: 'OverworldScene',
    });
  }

  // ============================================================================
  // Input & Interactions
  // ============================================================================

  private installInputListeners(): void {
    this.keydownHandler = (e: KeyboardEvent) => {
      if (this.cleanedUp || this.transitioning) return;

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (this.activeOverlay || this.pauseMenuOpen) {
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (!e.repeat) {
          this.openPauseMenu('party');
        }
        return;
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        if (!e.repeat) {
          this.openWorldRegionMapModal();
        }
        return;
      }

      if (e.code === 'KeyL') {
        e.preventDefault();
        if (!e.repeat) {
          this.openLexidexEncyclopedia();
        }
        return;
      }

      if (multiplayerClient.isInRoom() && !e.repeat && /^Digit[1-6]$/.test(e.code)) {
        const hotkey = e.code.slice(5);
        const emote = QUICK_EMOTES.find((em) => em.hotkey === hotkey);
        if (emote) {
          e.preventDefault();
          this.mpController?.triggerEmote(emote.id);
          return;
        }
      }

      const code = e.code;
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.pressedKeys.add(code);
        return;
      }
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

      if (code === 'Space' || code === 'Enter') {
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

  private burstHealSparkles(cx: number, cy: number): void {
    const colors = ['#7ee39b', '#ffe382', '#7ce8ff'];
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14;
      const dist = 28 + Math.random() * 24;
      const star = this.add
        .text(cx, cy - 10, i % 2 === 0 ? '✦' : '♥', {
          fontSize: '14px',
          color: colors[i % colors.length],
        })
        .setOrigin(0.5)
        .setDepth(cy + 30);
      this.tweens.add({
        targets: star,
        x: cx + Math.cos(angle) * dist,
        y: cy - 26 + Math.sin(angle) * dist * 0.65,
        alpha: 0,
        duration: 650,
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  /**
   * 900ms Dojo Healing Fountain Choreography:
   * Plays healing chime + rising emerald prism-glow pillar & rings, restoring 100% HP
   * and cleansing 100% inkBlotHp across the entire squad FOR FREE forever.
   */
  private playDojoHealChoreography(): void {
    if (this.healChoreographyActive) return;
    const clinic = computeDojoClinicFee(this.save);
    if (!clinic.needsCare) {
      soundManager.playSfx('ui_click');
      this.showToast('Your Glyphkin squad is already at 100% HP!', 2200);
      return;
    }

    const eco = ensureSaveEconomy(this.save);
    if (clinic.feeNibs > 0) {
      if (eco.copperNibs < clinic.feeNibs) {
        const anyAlive = this.save.party.some((m) => m.currentHp > 0);
        if (!anyAlive && this.save.party[0]) {
          // Anti-softlock Emergency First Aid when completely out of funds & living monsters
          this.save.party[0].currentHp = Math.max(1, Math.ceil(this.save.party[0].maxHp * 0.5));
          void saveStore.save(this.save);
          this.refreshHud();
          soundManager.playSfx('dojo_heal', { gain: 0.7 });
          this.showToast(
            `Emergency First Aid stabilized your lead to 50% HP! Earn Nibs to buy Potions & Revives.`,
            3600
          );
          return;
        }
        soundManager.playSfx('typo_thud', { gain: 0.55 });
        this.showToast(
          `Dojo Clinic fee is ${clinic.feeNibs} Nibs (you have ${eco.copperNibs}). Use Potions/Revives or toggle Auto-Heal in Settings!`,
          3400
        );
        return;
      }
      eco.copperNibs -= clinic.feeNibs;
      eco.lifetimeNibsSpent += clinic.feeNibs;
      eco.transactionsCount += 1;
    }

    this.healChoreographyActive = true;
    this.pressedKeys.clear();
    this.clickPath = [];
    this.playerDir = 'up';
    if (this.playerLpcReady) {
      playCharacterAnim(this.playerSprite, this, this.playerPresetId, 'idle', 'up');
    }

    // Face Mentor Rowan toward the player
    const mentor = this.npcEntities.find((n) => n.id === 'dojo_mentor_rowan');
    if (mentor) {
      this.setNpcFacing(mentor, this.computeLookDir(mentor.x, mentor.y, this.playerX, this.playerY));
    }

    this.healPartyFully();
    void soundManager.playSfx('dojo_heal', { gain: 0.92 });

    const fx = DOJO_INTERIOR_POINTS.fountainInteract.x;
    const fy = 248;

    // Rising emerald prism-glow pillar from fountain basin
    const pillar = this.add
      .rectangle(fx, fy + 10, 86, 12, 0x38e88c, 0.42)
      .setOrigin(0.5, 1)
      .setDepth(fy + 60);
    this.tweens.add({
      targets: pillar,
      height: 120,
      alpha: 0,
      duration: 860,
      ease: 'Cubic.easeOut',
      onComplete: () => pillar.destroy(),
    });

    // 3 staggered rising emerald prism rings
    for (let r = 0; r < 3; r++) {
      this.time.delayedCall(r * 160, () => {
        if (this.cleanedUp) return;
        const ring = this.add
          .ellipse(fx, fy + 6, 48, 22, 0x38e88c, 0.24)
          .setStrokeStyle(3, 0x7effc0, 0.95)
          .setDepth(fy + 62);
        this.tweens.add({
          targets: ring,
          y: fy - 58,
          scaleX: 2.1,
          scaleY: 1.7,
          alpha: 0,
          duration: 580,
          ease: 'Quad.easeOut',
          onComplete: () => ring.destroy(),
        });
      });
    }

    this.burstHealSparkles(fx, fy);
    this.burstHealSparkles(this.playerX, this.playerY);
    this.burstHealSparkles(this.followerX, this.followerY);

    // Mid-choreography cleanse chime + live HUD bar jump to 100%
    this.time.delayedCall(440, () => {
      if (this.cleanedUp) return;
      void soundManager.playSfx('ink_cleanse', { gain: 0.55 });
      this.burstHealSparkles(this.playerX, this.playerY - 8);
      this.refreshHud();
    });

    // Finish 900ms choreography cleanly and open the Dojo confirmation dialog
    this.time.delayedCall(900, () => {
      if (this.cleanedUp) return;
      this.healChoreographyActive = false;
      this.refreshHud();
      this.setHudVisible(false);
      this.activeOverlay = openDojoDialog({
        save: this.save,
        onClose: () => {
          this.activeOverlay = null;
          this.setHudVisible(true);
          this.refreshHud();
          this.showToast('Party restored to 100% HP & all Ink Blot cleansed (Free)!', 2600);
        },
        onOpenParty: () => {
          this.activeOverlay = null;
          this.openPauseMenu('party');
        },
      });
    });
  }

  private handleInteractAction(): void {
    if (this.activeOverlay || this.transitioning || this.healChoreographyActive || !this.nearbyTarget) return;
    const mapCfg = getOverworldMapConfig(this.currentMapId);
    const townRegion = WORLD_REGIONS[this.currentBiome];
    const target = this.nearbyTarget;

    if (target.kind === 'remote_peer') {
      const room = multiplayerClient.getRoom();
      const peer = room?.peers.find((p) => p.peerId === target.peerId);
      if (peer) {
        if (peer.status === 'in_battle' && peer.activeBattleId) {
          this.joinCoopBattleFromOverworld(
            peer.activeBattleId,
            peer.activeBattleLabel || `${peer.name}'s Battle`,
            peer.biome
          );
        } else {
          this.openRemotePeerMenu(peer);
        }
      }
      return;
    }

    if (target.kind === 'story_beat') {
      const actor = this.storyEntities.find((a) => a.beat.id === target.beat.id);
      if (actor) {
        const look = this.computeLookDir(actor.x, actor.y, this.playerX, this.playerY);
        actor.dir = look;
        if (actor.hasLpc && actor.sprite.active) {
          playCharacterAnim(actor.sprite, this, actor.lpcCharId, 'idle', look);
        }
      }
      this.triggerStoryBeat(target.beat);
      return;
    }

    if (target.kind === 'dojo_door') {
      if (!mapCfg.dojoDoor) return;
      this.transitionToView({
        mapId: this.currentMapId,
        biomeId: this.currentBiome,
        view: 'dojo',
        spawn: { ...DOJO_INTERIOR_POINTS.entrySpawn },
        dir: 'up',
        exteriorReturnPos: { x: mapCfg.dojoDoor.x, y: mapCfg.dojoDoor.y + 56 },
        toast: `Entered ${mapCfg.dojoDoor.label}`,
      });
      return;
    }

    if (target.kind === 'market_door') {
      if (!mapCfg.marketDoor) return;
      this.openMarketStoreModal(mapCfg);
      return;
    }

    if (target.kind === 'gym_door') {
      if (!mapCfg.gymDoor) return;
      if (!isGymUnlocked(this.save, mapCfg.biomeId)) {
        soundManager.playSfx('ui_click');
        this.showToast(
          `Earn ${mapCfg.gymDoor.requiredSeals} Gym Seal${
            mapCfg.gymDoor.requiredSeals === 1 ? '' : 's'
          } (or enable Veteran Mode) to enter ${mapCfg.gymDoor.label}!`,
          3600
        );
        return;
      }
      this.transitionToView({
        mapId: this.currentMapId,
        biomeId: this.currentBiome,
        view: 'gym',
        spawn: { ...GYM_INTERIOR_POINTS.entrySpawn },
        dir: 'up',
        exteriorReturnPos: { x: mapCfg.gymDoor.x, y: mapCfg.gymDoor.y + 58 },
        toast: `Entered ${mapCfg.gymDoor.label}`,
      });
      return;
    }

    if (target.kind === 'route_exit') {
      this.attemptRouteExit(target.exit);
      return;
    }

    if (target.kind === 'exterior_npc') {
      const npc = target.npc;
      const npcEnt = this.npcEntities.find((n) => n.id === npc.id);
      if (npcEnt) {
        this.setNpcFacing(npcEnt, this.computeLookDir(npcEnt.x, npcEnt.y, this.playerX, this.playerY));
      }
      if (npc.role === 'trainer' && npc.trainerEnemyIds?.length) {
        this.openTrainerBattleDialog({
          id: npc.id,
          name: npc.name,
          x: npc.x,
          y: npc.y,
          baseLevel: npc.trainerLevel ?? 5,
          baseEnemyIds: npc.trainerEnemyIds,
          introLine: npc.dialogue,
          locationLabel: `${mapCfg.townName} Trainer`,
          actNumber: mapCfg.actNumber,
          mandatory: false,
          voClip: getOverworldNpcVoClip(npc.id),
        });
      } else {
        this.openDialogueModal({
          speaker: npc.name,
          subtitle: `${mapCfg.townName} · ${npc.role === 'sage' ? 'Lore Sage' : 'Town Guide'}`,
          body: npc.dialogue,
          accentColor: mapCfg.accentHex,
          voClip: getOverworldNpcVoClip(npc.id),
        });
      }
      return;
    }

    if (target.kind === 'mythical_altar') {
      const altarBiome: BiomeId =
        this.currentBiome === 'PrismaticSpire' ? 'PrismaticSpire' : 'InkwellAbyss';
      const isArchipelagoAltar = altarBiome === 'PrismaticSpire';
      const nextMythic = getNextMythicalId(this.save, mythicalAltarCursor, altarBiome);
      const def = contentRegistry.getMonster(nextMythic.monsterId);
      const dexStr = def ? `#${String(def.dexNumber).padStart(3, '0')}` : '#112';
      const altarLv = isArchipelagoAltar ? 42 : 26;
      const altarTitle = isArchipelagoAltar
        ? 'Prismatic Mythical Altar'
        : 'Mythical Lexicon Altar';
      this.openDialogueModal({
        speaker: `${altarTitle} · ${def?.name ?? nextMythic.monsterId} (${dexStr})`,
        subtitle: nextMythic.allCaught
          ? `All ${nextMythic.totalCount} ${isArchipelagoAltar ? 'Archipelago Evolving' : 'Lexicon'} Mythicals Bound — Rematch Anytime!`
          : `${nextMythic.uncaughtCount} of ${nextMythic.totalCount} Mythicals Remaining · Catchable in Battle!`,
        body: isArchipelagoAltar
          ? `Prismatic starlight refracts around the summit altar! ${
              def?.name ?? nextMythic.monsterId
            } descends—bind it and raise it to Lv. 45 (or use a Prism Inkstone) to witness its Mythical Ascension!`
          : `Astral ink gathers around the altar! ${
              def?.name ?? nextMythic.monsterId
            } descends from the Great Lexicon. Drop it below 30% HP and type CATCH to bind this Mythical!`,
        accentColor: isArchipelagoAltar ? '#f472b6' : '#c7b8ff',
        primaryLabel: `Summon ${def?.name ?? 'Mythical'} (Lv. ${altarLv})`,
        onPrimary: () => {
          mythicalAltarCursor = (mythicalAltarCursor + 1) % Math.max(1, nextMythic.totalCount);
          this.startBattleTransition(
            {
              enemyMonsterId: nextMythic.monsterId,
              enemyLevel: altarLv,
              mode: 'wild',
              biomeId: altarBiome,
              wordPackId: BIOME_WORD_PACK_MAP[altarBiome],
              actIndex: isArchipelagoAltar ? 10 : 6,
              returnScene: 'OverworldScene',
            },
            { isMythicalAltar: true }
          );
        },
      });
      return;
    }

    if (target.kind === 'gym_exit' || target.kind === 'dojo_exit') {
      const returnMapId: OverworldMapId =
        target.kind === 'dojo_exit' && isTownMap(this.currentMapId)
          ? this.currentMapId
          : this.currentBiome;
      this.transitionToView({
        mapId: returnMapId,
        biomeId: this.currentBiome,
        view: 'exterior',
        spawn: { ...this.exteriorReturnPos },
        dir: 'down',
      });
      return;
    }

    if (target.kind === 'gym_acolyte') {
      const ac = target.acolyte;
      const acEnt = this.npcEntities.find((n) => n.id === ac.id);
      if (acEnt) {
        this.setNpcFacing(acEnt, this.computeLookDir(acEnt.x, acEnt.y, this.playerX, this.playerY));
      }
      const gymLabel = townRegion.gymDoor?.label ?? `${townRegion.townName} Gym`;
      this.openTrainerBattleDialog({
        id: ac.id,
        name: ac.name,
        x: ac.x,
        y: ac.y,
        baseLevel: ac.level,
        baseEnemyIds: ac.enemyIds,
        introLine: ac.intro,
        locationLabel: `${gymLabel} Acolyte`,
        actNumber: townRegion.actNumber,
        accentFallback: '#f7b538',
        mandatory: false,
        voClip: getGymAcolyteVoClip(ac.id),
      });
      return;
    }

    if (target.kind === 'gym_master') {
      const gm = townRegion.gymMaster;
      const sealEarned = hasRegionSeal(this.save, townRegion.biomeId);
      const wins = getTrainerWinCount(this.save, gm.id) || (sealEarned ? 1 : 0);
      const spec = computeTrainerRematchSpec({
        baseLevel: gm.level,
        baseEnemyIds: [gm.monsterId, ...gm.guardIds],
        wins,
        biomeSpawns: contentRegistry.getBiomeSpawns(this.currentBiome),
        resolveMonster: (id) => contentRegistry.getMonster(id),
      });
      const aceDef = contentRegistry.getMonster(gm.monsterId);
      const gymLabel = townRegion.gymDoor?.label ?? `${townRegion.townName} Gym`;
      const bossPersona = contentRegistry.getScribeMasterForBiome(this.currentBiome);
      this.triggerTrainerExclamationBadge(640, 172);
      this.openDialogueModal({
        speaker: bossPersona ? `${bossPersona.title} ${bossPersona.name}` : gm.name,
        subtitle: `${gymLabel} · Ace: ${aceDef?.name ?? gm.monsterId} Lv.${spec.level}${
          sealEarned
            ? ` · ★ ${townRegion.sealName} Held · Rematch #${wins}`
            : ''
        }`,
        body: sealEarned
          ? `We've sharpened our cadence since last time! My team is now Lv. ${spec.level}—care for Rematch #${wins}?`
          : (bossPersona?.introTaunt ?? gm.intro),
        accentColor: bossPersona?.accentColor ?? '#ffd754',
        voClip: !sealEarned && bossPersona ? getTrainerQuoteVoClip(bossPersona.id, 'intro') : null,
        primaryLabel: sealEarned
          ? `Rematch Scribe Master (Lv. ${spec.level})`
          : `Challenge for ${townRegion.sealName}!`,
        onPrimary: () => {
          this.startBattleTransition(
            {
              enemyMonsterId: gm.monsterId,
              enemyIds: [gm.monsterId, ...gm.guardIds],
              enemyLevel: spec.level,
              mode: 'boss',
              biomeId: this.currentBiome,
              wordPackId: BIOME_WORD_PACK_MAP[this.currentBiome],
              actIndex: townRegion.actNumber,
              returnScene: 'OverworldScene',
              trainerId: bossPersona?.id,
              encounterRank: 'scribe_boss',
              skipPreBattleTaunt: true,
              rematchTier: spec.rematchTier,
            },
            { trainerId: gm.id, isGymMaster: true }
          );
        },
      });
      return;
    }

    if (target.kind === 'dojo_fountain') {
      this.playDojoHealChoreography();
      return;
    }

    if (target.kind === 'dojo_mirror') {
      this.pressedKeys.clear();
      this.clickPath = [];
      this.setHudVisible(false);
      soundManager.playSfx('ui_click');
      this.activeOverlay = openTravelersMirrorModal({
        save: this.save,
        onClose: (updated) => {
          this.activeOverlay = null;
          this.setHudVisible(true);
          this.applyPlayerLpcAppearance(updated.presetId);
          this.refreshHud();
          const preset = contentRegistry.getCharacter(updated.presetId);
          this.showToast(
            `✨ Appearance updated: ${updated.playerName} (${preset?.name ?? updated.presetId})`,
            2600
          );
        },
      });
      return;
    }

    if (target.kind === 'dojo_console') {
      this.pressedKeys.clear();
      this.clickPath = [];
      this.setHudVisible(false);
      soundManager.playSfx('ui_click');
      this.activeOverlay = openDojoDrillModal({
        save: this.save,
        biomeId: this.currentBiome,
        onOpenPartyBox: () => {
          this.activeOverlay = null;
          this.openPauseMenu('party');
        },
        onOpenCoopDojo: multiplayerClient.isInRoom()
          ? () => {
              this.activeOverlay = null;
              this.openDojoMultiplayerOverlay(null, 'sprint');
            }
          : undefined,
        onClose: (healedSquad) => {
          this.activeOverlay = null;
          this.setHudVisible(true);
          this.refreshHud();
          if (healedSquad) {
            this.burstHealSparkles(this.playerX, this.playerY);
            this.burstHealSparkles(this.followerX, this.followerY);
            this.showToast(
              '★ Sparring Mastery! Squad restored to 100% HP & all Ink Blot purified for free!',
              3400
            );
          }
        },
      });
      return;
    }

    if (target.kind === 'dojo_lore') {
      const earned = getEarnedSealCount(this.save);
      this.openDialogueModal({
        speaker: `${townRegion.townName} Typing Scroll`,
        subtitle: `Region ${townRegion.actNumber} Curriculum · ${townRegion.keyboardFocus}`,
        body: `Focus on ${townRegion.keyboardFocus} across ${townRegion.routeLabel}. You currently hold ${earned}/${BIOME_ORDER.length} Gym Seals. Practice weak keys at the Dojo Sparring Console on the right wall for a free 100% squad heal, walk each Wilderness Route to discover new towns, and press [M] anywhere to Fast Travel!`,
        accentColor: townRegion.accentHex,
      });
    }
  }

  private attemptRouteExit(exit: RouteExitConfig): void {
    const destCfg = getOverworldMapConfig(exit.targetMapId);
    if (!this.isRouteExitUnlocked(exit)) {
      soundManager.playSfx('ui_click');
      this.showToast(
        `${destCfg.townName} requires ${exit.requiredSeals} Gym Seal${
          exit.requiredSeals === 1 ? '' : 's'
        }! Defeat Scribe Masters inside Region Gyms (or enable Veteran Mode).`,
        3800
      );
      return;
    }

    this.transitionToView({
      mapId: exit.targetMapId,
      biomeId: exit.targetBiome,
      view: 'exterior',
      spawn: { ...exit.targetSpawn },
      dir:
        exit.direction === 'north'
          ? 'up'
          : exit.direction === 'south'
            ? 'down'
            : exit.direction === 'east'
              ? 'right'
              : 'left',
      toast: `${destCfg.townName} · ${destCfg.routeLabel}`,
    });
  }

  private persistPositionNow(): void {
    const extPos =
      this.viewMode === 'exterior'
        ? { x: Math.round(this.playerX), y: Math.round(this.playerY) }
        : { x: Math.round(this.exteriorReturnPos.x), y: Math.round(this.exteriorReturnPos.y) };

    this.save.playerPosition = {
      biome: this.currentBiome,
      x: extPos.x,
      y: extPos.y,
    };
    (this.save.flags as unknown as Record<string, unknown>).currentMapId = this.currentMapId;
    this.lastSavedPosX = this.playerX;
    this.lastSavedPosY = this.playerY;
    void saveStore.save(this.save);
  }

  /**
   * Pops a classic Pokémon-style pixel `[!]` alert badge above a Trainer or Scribe Master,
   * plays `trainer_exclamation.ogg`, and cues the playful pre-battle `trainer_eyes_meet` riff!
   */
  private triggerTrainerExclamationBadge(worldX: number, worldY: number): void {
    soundManager.playSfx('trainer_exclamation', { gain: 0.92 });
    void soundManager.playMusic('trainer_eyes_meet');

    const box = this.add.container(worldX, worldY).setDepth(260).setScale(0.2);
    const bg = this.add
      .rectangle(0, 0, 34, 34, 0xfff8df, 1)
      .setStrokeStyle(3, 0x201511, 1);
    const inner = this.add
      .rectangle(0, 0, 26, 26, 0xe84848, 1);
    const ex = this.add
      .text(0, -1, '!', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#fff9e6',
      })
      .setOrigin(0.5);
    box.add([bg, inner, ex]);

    this.tweens.add({
      targets: box,
      y: worldY - 18,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 180,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: box,
          scaleX: 1,
          scaleY: 1,
          duration: 120,
          ease: 'Sine.easeOut',
          onComplete: () => {
            this.time.delayedCall(620, () => {
              this.tweens.add({
                targets: box,
                alpha: 0,
                y: worldY - 30,
                duration: 180,
                onComplete: () => box.destroy(),
              });
            });
          },
        });
      },
    });
  }

  /**
   * Opens either a first-time Trainer battle dialog (mandatory when spotted on sight!)
   * or an escalating higher-level Rematch dialog whenever the player talks to a defeated trainer.
   */
  /**
   * Resolves a battle TrainerPersonaDef that ALWAYS matches the overworld NPC's true name,
   * role title, intro dialogue, and actual LPC portrait (preventing mismatched personas like Sky Scout Lena).
   */
  private resolveOverworldTrainerPersona(opts: {
    id: string;
    name: string;
    introLine: string;
    locationLabel: string;
    actNumber: number;
    accentFallback?: string;
    enemyIds: readonly string[];
    level: number;
  }): { baseTrainerId?: string; persona: TrainerPersonaDef } {
    const normName = opts.name.trim().toLowerCase();
    const allTrainers = contentRegistry.listTrainers();
    const exactMatch = allTrainers.find(
      (t) => t.rank === 'trainer' && t.name.trim().toLowerCase() === normName
    );

    const variant: NpcSpriteVariant = opts.id.includes('acolyte') ? 'acolyte' : 'trainer';
    const lpcCharId = this.resolveLpcIdForNpc(opts.id, variant);
    const lpcPortrait = `./assets/characters/${lpcCharId}_portrait.webp`;
    const biomeMeta = WORLD_REGIONS[this.currentBiome];
    const accent = exactMatch?.accentColor ?? opts.accentFallback ?? biomeMeta?.accentHex ?? '#ff9b73';

    const partySpec = opts.enemyIds.map((monsterId, idx) => ({
      monsterId,
      level: idx === opts.enemyIds.length - 1 ? opts.level : Math.max(1, opts.level - 1),
      isAce: idx === opts.enemyIds.length - 1,
    }));

    const persona: TrainerPersonaDef = {
      id: exactMatch?.id ?? opts.id,
      name: opts.name,
      title: exactMatch?.title ?? opts.locationLabel,
      rank: 'trainer',
      biome: this.currentBiome,
      actIndex: opts.actNumber,
      portraitAsset: lpcPortrait,
      accentColor: accent,
      introTaunt: opts.introLine || exactMatch?.introTaunt || 'Let us test our typing rhythm in battle!',
      acePhaseQuote:
        exactMatch?.acePhaseQuote ??
        `${opts.name.split(' ')[0]}: Not done yet—here comes my strongest partner!`,
      defeatQuote:
        exactMatch?.defeatQuote ??
        'Awesome accuracy! Your clean cadence completely outpaced my squad!',
      partySpec,
    };

    return { baseTrainerId: exactMatch?.id, persona };
  }

  private openTrainerBattleDialog(opts: {
    id: string;
    name: string;
    x: number;
    y: number;
    baseLevel: number;
    baseEnemyIds: readonly string[];
    introLine: string;
    locationLabel: string;
    actNumber: number;
    accentFallback?: string;
    mandatory: boolean;
    skipExclamation?: boolean;
    voClip?: string | null;
  }): void {
    const wins = getTrainerWinCount(this.save, opts.id);
    const spec = computeTrainerRematchSpec({
      baseLevel: opts.baseLevel,
      baseEnemyIds: opts.baseEnemyIds,
      wins,
      biomeSpawns: contentRegistry.getBiomeSpawns(this.currentBiome),
      resolveMonster: (id) => contentRegistry.getMonster(id),
    });
    const { baseTrainerId, persona } = this.resolveOverworldTrainerPersona({
      id: opts.id,
      name: opts.name,
      introLine: opts.introLine,
      locationLabel: opts.locationLabel,
      actNumber: opts.actNumber,
      accentFallback: opts.accentFallback,
      enemyIds: spec.enemyIds,
      level: spec.level,
    });

    if (!opts.skipExclamation) {
      this.triggerTrainerExclamationBadge(opts.x, opts.y - 54);
    }

    const bodyLine = spec.isRematch
      ? `You beat me ${wins} time${wins === 1 ? '' : 's'}—so I trained my ${spec.enemyIds.length}-Glyphkin squad up to Lv. ${spec.level}! Ready for a tougher rematch?`
      : persona.introTaunt;

    this.openDialogueModal({
      speaker: opts.name,
      subtitle: spec.isRematch
        ? `${opts.locationLabel} · Rematch #${wins} · Lv. ${spec.level} (${spec.enemyIds.length} Glyphkin)`
        : `${opts.locationLabel} · Lv. ${spec.level}`,
      body: bodyLine,
      accentColor: persona.accentColor,
      voClip: !spec.isRematch ? (opts.voClip ?? getTrainerQuoteVoClip(baseTrainerId, 'intro')) : null,
      primaryLabel: spec.isRematch
        ? `Rematch (Lv. ${spec.level})!`
        : opts.mandatory
          ? 'Start Battle!'
          : 'Accept Battle!',
      mandatory: opts.mandatory,
      onPrimary: () => {
        this.startBattleTransition(
          {
            enemyMonsterId: spec.enemyIds[0],
            enemyIds: [...spec.enemyIds],
            enemyLevel: spec.level,
            mode: 'trial',
            biomeId: this.currentBiome,
            wordPackId: BIOME_WORD_PACK_MAP[this.currentBiome],
            actIndex: opts.actNumber,
            returnScene: 'OverworldScene',
            trainerId: baseTrainerId,
            trainerOverride: persona,
            encounterRank: 'trainer',
            skipPreBattleTaunt: true,
            rematchTier: spec.rematchTier,
          },
          { trainerId: opts.id }
        );
      },
    });
  }

  /**
   * Pokémon-Style Line-of-Sight Trainer Aggro:
   * Undefeated Route/Town Trainers & Gym Acolytes immediately stop the player on sight,
   * pop `[!]`, face the player, and initiate their first battle. Once defeated, they never
   * auto-stop the player again (talk with SPACE for escalating higher-level rematches!).
   */
  private checkTrainerLineOfSightAggro(): boolean {
    if (
      this.spawnGraceMs > 0 ||
      this.activeOverlay ||
      this.pauseMenuOpen ||
      this.transitioning ||
      this.healChoreographyActive ||
      this.trainerSpotActive
    ) {
      return false;
    }

    const triggerSpot = (opts: {
      id: string;
      name: string;
      x: number;
      y: number;
      baseLevel: number;
      baseEnemyIds: readonly string[];
      introLine: string;
      locationLabel: string;
      actNumber: number;
      accentFallback?: string;
    }) => {
      this.trainerSpotActive = true;
      this.pressedKeys.clear();
      this.clickPath = [];

      // Stop player immediately & turn to face the trainer
      const lookAtTrainer = this.computeLookDir(this.playerX, this.playerY, opts.x, opts.y);
      this.playerDir = lookAtTrainer;
      if (this.playerLpcReady && this.playerSprite?.active) {
        playCharacterAnim(this.playerSprite, this, this.playerPresetId, 'idle', this.playerDir);
      }

      // Turn trainer to face player & pop classic [!] badge
      const npcEnt = this.npcEntities.find((n) => n.id === opts.id);
      if (npcEnt) {
        this.setNpcFacing(npcEnt, this.computeLookDir(npcEnt.x, npcEnt.y, this.playerX, this.playerY));
      }
      this.triggerTrainerExclamationBadge(opts.x, opts.y - 54);
      this.showToast(`! ${opts.name} spotted you!`, 900);

      this.time.delayedCall(560, () => {
        this.trainerSpotActive = false;
        if (this.cleanedUp || this.transitioning || this.activeOverlay) return;
        this.openTrainerBattleDialog({
          ...opts,
          mandatory: true,
          skipExclamation: true,
        });
      });
    };

    if (this.viewMode === 'exterior') {
      const mapCfg = getOverworldMapConfig(this.currentMapId);
      for (const npc of mapCfg.npcs) {
        if (npc.role !== 'trainer' || !npc.trainerEnemyIds?.length) continue;
        if (getTrainerWinCount(this.save, npc.id) > 0) continue;
        const npcEnt = this.npcEntities.find((n) => n.id === npc.id);
        const facing = npcEnt?.defaultDir ?? 'down';
        if (isPlayerSpottedByTrainer(npc.x, npc.y, facing, this.playerX, this.playerY)) {
          triggerSpot({
            id: npc.id,
            name: npc.name,
            x: npc.x,
            y: npc.y,
            baseLevel: npc.trainerLevel ?? 5,
            baseEnemyIds: npc.trainerEnemyIds,
            introLine: npc.dialogue,
            locationLabel: `${mapCfg.townName} Trainer`,
            actNumber: mapCfg.actNumber,
          });
          return true;
        }
      }
    } else if (this.viewMode === 'gym') {
      const townRegion = WORLD_REGIONS[this.currentBiome];
      const gymLabel = townRegion.gymDoor?.label ?? `${townRegion.townName} Gym`;
      for (const ac of townRegion.gymAcolytes) {
        if (getTrainerWinCount(this.save, ac.id) > 0) continue;
        const facing: CharacterDirection = ac.x < 640 ? 'right' : 'left';
        if (isPlayerSpottedByTrainer(ac.x, ac.y, facing, this.playerX, this.playerY, 155, 58, 86)) {
          triggerSpot({
            id: ac.id,
            name: ac.name,
            x: ac.x,
            y: ac.y,
            baseLevel: ac.level,
            baseEnemyIds: ac.enemyIds,
            introLine: ac.intro,
            locationLabel: `${gymLabel} Acolyte`,
            actNumber: townRegion.actNumber,
            accentFallback: '#f7b538',
          });
          return true;
        }
      }
    }

    return false;
  }

  private startBattleTransition(
    payload: BattleInitPayload,
    ctx?: {
      trainerId?: string;
      isGymMaster?: boolean;
      isMythicalAltar?: boolean;
      isStoryBattle?: boolean;
    }
  ): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.pressedKeys.clear();
    this.persistPositionNow();
    soundManager.stopVo();

    pendingBattleContext = {
      view: this.viewMode,
      mapId: this.currentMapId,
      biomeId: this.currentBiome,
      x: this.playerX,
      y: this.playerY,
      exteriorReturnPos: { ...this.exteriorReturnPos },
      trainerId: ctx?.trainerId,
      isGymMaster: ctx?.isGymMaster,
      isMythicalAltar: ctx?.isMythicalAltar,
      isStoryBattle: ctx?.isStoryBattle,
    };

    soundManager.playSfx('wild_alert', { gain: 0.9 });
    this.cameras.main.flash(180, 255, 248, 214);

    // When in a 2+ player room, automatically launch Co-Op Battle and invite friends to drop in!
    const activeRoom = multiplayerClient.getRoom();
    if (activeRoom && activeRoom.peers.length >= 2) {
      const coopKind = ctx?.isGymMaster
        ? 'gym_master'
        : ctx?.isMythicalAltar
          ? 'mythical'
          : payload.mode === 'alpha'
            ? 'alpha'
            : ctx?.trainerId || payload.trainerId
              ? this.viewMode === 'gym'
                ? 'gym_acolyte'
                : 'trainer'
              : 'wild';
      const enemyIds =
        payload.enemyIds && payload.enemyIds.length > 0
          ? payload.enemyIds
          : [payload.enemyMonsterId];
      const label =
        payload.trainerOverride?.name ??
        (ctx?.isGymMaster
          ? `${WORLD_REGIONS[this.currentBiome]?.gymMaster?.name ?? 'Gym Master'} Gym Battle`
          : contentRegistry.getMonster(payload.enemyMonsterId)?.name ?? 'Co-Op Battle');

      multiplayerClient.startCoopBattle({
        kind: coopKind,
        biomeId: payload.biomeId ?? this.currentBiome,
        mapId: this.currentMapId,
        label,
        enemyIds,
        enemyLevel: payload.enemyLevel,
        trainerId: ctx?.trainerId ?? payload.trainerId,
        trainerOverride: payload.trainerOverride,
        encounterRank: payload.encounterRank,
        rematchTier: payload.rematchTier,
        initialSquad: buildPartySnapshotsFromSave(this.save),
      });

      this.time.delayedCall(200, () => {
        if (!this.cleanedUp) {
          this.scene.start('MultiplayerBattleScene', {
            mode: 'coop',
            biomeId: payload.biomeId ?? this.currentBiome,
            roamingUid: payload.roamingUid,
            returnScene: 'OverworldScene',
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

  // ============================================================================
  // Frame Update Loop
  // ============================================================================

  update(time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    const t = time / 1000;

    this.updateAmbientAnimations(t);
    this.updateSprintDustPool(delta, dt);
    this.mpController?.update(time, dt);

    if (
      this.activeOverlay ||
      this.pauseMenuOpen ||
      this.transitioning ||
      this.healChoreographyActive ||
      this.trainerSpotActive
    ) {
      if (this.livingWorld && (this.viewMode === 'exterior' || this.viewMode === 'dojo')) {
        this.livingWorld.update(time, dt, this.livingSamples, this.cameras.main.worldView);
      }
      return;
    }

    if (this.spawnGraceMs > 0) {
      this.spawnGraceMs = Math.max(0, this.spawnGraceMs - delta);
    }
    if (this.exitGraceMs > 0) {
      this.exitGraceMs = Math.max(0, this.exitGraceMs - delta);
    }

    // 1. 4-directional movement (WASD + Arrows + Shift Sprint) with 22x14 ankle collider,
    //    Chamfered Corner-Sliding & 2D NavGrid A* Click-to-Walk coexistence!
    let dx = 0;
    let dy = 0;
    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) dx -= 1;
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) dx += 1;
    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) dy -= 1;
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) dy += 1;

    let isSprinting =
      this.pressedKeys.has('ShiftLeft') || this.pressedKeys.has('ShiftRight');

    if (dx === 0 && dy === 0 && this.mobileControls) {
      const stick = this.mobileControls.getVector();
      if (stick.dx !== 0 || stick.dy !== 0) {
        dx = stick.dx;
        dy = stick.dy;
        if (stick.sprint) isSprinting = true;
      }
    }
    const manualMoving = dx !== 0 || dy !== 0;
    const walkMapId = this.getActiveWalkMapId();

    // Pressing any manual direction immediately cancels active Click-to-Walk A* path!
    if (manualMoving && this.clickPath.length > 0) {
      this.clickPath = [];
    }

    let moving = manualMoving;
    let movedDist = 0;

    if (manualMoving) {
      const len = Math.hypot(dx, dy);
      const baseSpeed = isSprinting
        ? MOVEMENT_SPEEDS.runPxPerSec
        : this.viewMode === 'exterior'
          ? MOVEMENT_SPEEDS.walkPxPerSec
          : 196;
      const moveX = (dx / len) * baseSpeed * dt;
      const moveY = (dy / len) * baseSpeed * dt;
      const step = resolveChamferedMove(walkMapId, this.playerX, this.playerY, moveX, moveY);
      movedDist = Math.hypot(step.x - this.playerX, step.y - this.playerY);
      this.playerX = step.x;
      this.playerY = step.y;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.playerDir = dx < 0 ? 'left' : 'right';
      } else {
        this.playerDir = dy < 0 ? 'up' : 'down';
      }
    } else if (this.clickPath.length > 0) {
      const wp = this.clickPath[0];
      const wx = wp.x - this.playerX;
      const wy = wp.y - this.playerY;
      const dist = Math.hypot(wx, wy);
      const stepSpeed = isSprinting ? MOVEMENT_SPEEDS.runPxPerSec : MOVEMENT_SPEEDS.clickWalkPxPerSec;
      const maxStep = stepSpeed * dt;

      if (dist <= Math.max(8, maxStep)) {
        this.playerX = wp.x;
        this.playerY = wp.y;
        this.clickPath.shift();
        movedDist = dist;
      } else {
        const step = resolveChamferedMove(
          walkMapId,
          this.playerX,
          this.playerY,
          (wx / dist) * maxStep,
          (wy / dist) * maxStep
        );
        movedDist = Math.hypot(step.x - this.playerX, step.y - this.playerY);
        this.playerX = step.x;
        this.playerY = step.y;
        if (movedDist < 0.25) {
          // NavGrid waypoints are already ankle-box verified; glide cleanly along diagonal bridges
          const nx = this.playerX + (wx / dist) * maxStep;
          const ny = this.playerY + (wy / dist) * maxStep;
          if (isMapPointWalkable(walkMapId, nx, ny, 0)) {
            this.playerX = nx;
            this.playerY = ny;
            movedDist = maxStep;
          } else {
            this.clickPath = [];
          }
        }
      }
      if (Math.abs(wx) > Math.abs(wy)) {
        this.playerDir = wx < 0 ? 'left' : 'right';
      } else if (Math.abs(wy) > 0.1) {
        this.playerDir = wy < 0 ? 'up' : 'down';
      }
      moving = movedDist > 0.1 || this.clickPath.length > 0;
    }

    this.lastPlayerMoving = moving;
    this.lastPlayerSprinting = isSprinting;

    if (moving) {
      this.walkAnimTimer += delta;
      if (this.walkAnimTimer >= 145) {
        this.walkAnimTimer = 0;
        this.walkFrame = this.walkFrame === 1 ? 2 : 1;
      }

      if (movedDist > 0.5) {
        this.footstepTimer += delta;
        const stepInterval = isSprinting ? 235 : 310;
        if (this.footstepTimer >= stepInterval) {
          this.footstepTimer = 0;
          const stepSfx = this.viewMode === 'exterior' ? 'footstep_grass' : 'footstep_stone';
          void soundManager.playSfx(stepSfx, {
            rate: (isSprinting ? 1.08 : 0.94) + Math.random() * 0.14,
            gain: 0.25,
          });
        }

        // Player ASM Secondary Motion: pooled sprint dust-puffs behind ankles every 140ms (ZERO GC)
        if (isSprinting) {
          this.sprintDustTimerMs += delta;
          if (this.sprintDustTimerMs >= 140) {
            this.sprintDustTimerMs = 0;
            this.emitSprintDustPuff();
          }
        } else {
          this.sprintDustTimerMs = 140;
        }

        const lastTrail = this.trailPoints[this.trailPoints.length - 1];
        if (!lastTrail || Math.hypot(this.playerX - lastTrail.x, this.playerY - lastTrail.y) >= 8) {
          this.trailPoints.push({ x: this.playerX, y: this.playerY });
          if (this.trailPoints.length > 20) {
            this.trailPoints.shift();
          }
        }
      }

      if (
        this.viewMode === 'exterior' &&
        Math.hypot(this.playerX - this.lastSavedPosX, this.playerY - this.lastSavedPosY) >= 90
      ) {
        this.save.playerPosition = {
          biome: this.currentBiome,
          x: Math.round(this.playerX),
          y: Math.round(this.playerY),
        };
        (this.save.flags as unknown as Record<string, unknown>).currentMapId = this.currentMapId;
        this.lastSavedPosX = this.playerX;
        this.lastSavedPosY = this.playerY;
      }
    } else {
      this.walkFrame = 0;
      this.walkAnimTimer = 0;
    }

    // Crisp integer pixel-snapped position & dynamic footY Y-sorting!
    const pxInt = Math.round(this.playerX);
    const pyInt = Math.round(this.playerY);
    this.playerSprite.setPosition(pxInt, pyInt).setDepth(pyInt);
    if (this.playerLpcReady) {
      const action = moving ? (isSprinting ? 'run' : 'walk') : 'idle';
      playCharacterAnim(this.playerSprite, this, this.playerPresetId, action, this.playerDir);
    } else {
      this.playerSprite.setFrame(`${this.playerDir}_${this.walkFrame}`);
    }
    this.playerShadow.setPosition(pxInt, pyInt + 2).setDepth(pyInt - 1);

    // 2. Breadcrumb + Micro-A* Water-Safe Companion Follower Pathing (~44px trailing distance)
    const targetTrail = this.trailPoints[Math.max(0, this.trailPoints.length - 6)] ?? {
      x: this.playerX,
      y: this.playerY,
    };
    const distToPlayerNow = Math.hypot(this.playerX - this.followerX, this.playerY - this.followerY);
    if (distToPlayerNow > MAP_CLEARANCES.followerAstarRecoveryDistPx && this.followerPath.length === 0) {
      this.followerPath = getNavGrid(walkMapId).findPath(
        this.followerX,
        this.followerY,
        targetTrail.x,
        targetTrail.y,
        420
      );
    }

    const activeFollowGoal = this.followerPath[0] ?? targetTrail;
    const fdx = activeFollowGoal.x - this.followerX;
    const fdy = activeFollowGoal.y - this.followerY;
    const fDist = Math.hypot(fdx, fdy);
    if (fDist > 4) {
      const followLerp = Math.min(1, dt * (this.followerPath.length > 0 ? 9.5 : 7.8));
      const candX = this.followerX + fdx * followLerp;
      const candY = this.followerY + fdy * followLerp;
      if (isAnkleBoxWalkable(walkMapId, candX, candY)) {
        this.followerX = candX;
        this.followerY = candY;
      } else if (this.followerPath.length === 0) {
        // Obstacle snag (bridge turn / fence): compute water-safe micro-A* path!
        this.followerPath = getNavGrid(walkMapId).findPath(
          this.followerX,
          this.followerY,
          targetTrail.x,
          targetTrail.y,
          360
        );
      } else {
        this.followerX = candX;
        this.followerY = candY;
      }
      if (this.followerPath.length > 0 && Math.hypot(activeFollowGoal.x - this.followerX, activeFollowGoal.y - this.followerY) <= 10) {
        this.followerPath.shift();
      }
      if (Math.abs(fdx) > 1.2) {
        this.followerFacingLeft = fdx < 0;
      }
    } else if (this.followerPath.length > 0) {
      this.followerPath.shift();
    }
    const followerHop = Math.abs(Math.sin(t * (fDist > 6 ? 8.5 : 4.2))) * (fDist > 6 ? 6 : 2.5);
    const fxInt = Math.round(this.followerX);
    const fyInt = Math.round(this.followerY);
    this.followerSprite
      .setFlipX(!this.followerFacingLeft)
      .setPosition(fxInt, Math.round(fyInt - followerHop))
      .setDepth(fyInt - 0.5);
    this.followerShadow
      .setPosition(fxInt, fyInt + 2)
      .setScale(1 - followerHop * 0.025)
      .setDepth(fyInt - 2);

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

    // 3. NPC Aliveness: 4-dir look-at (<= 140px), y = 58 grounded shadows, proximity nameplates & role micro-life
    for (const npc of this.npcEntities) {
      const dist = Math.hypot(this.playerX - npc.x, this.playerY - npc.y);
      if (dist <= 140) {
        this.setNpcFacing(npc, this.computeLookDir(npc.x, npc.y, this.playerX, this.playerY));
      } else if (dist > 175 && npc.dir !== npc.defaultDir) {
        this.setNpcFacing(npc, npc.defaultDir);
      }

      const bob = Math.sin(t * 2.8 + npc.phase) * 1.1;
      const nx = Math.round(npc.x);
      const ny = Math.round(npc.y);
      npc.sprite.setPosition(nx, Math.round(ny + bob)).setDepth(ny);
      npc.shadow.setPosition(nx, ny + 2).setDepth(ny - 1);
      if (npc.badgeText) {
        npc.badgeText.setPosition(nx, Math.round(ny - 54 + bob * 1.4)).setDepth(ny + 12);
      }
      if (npc.microFx) {
        if (npc.microRole === 'merchant') {
          // Pulsing amber coin sparkle
          const pulse = 0.5 + 0.5 * Math.sin(t * 4.4 + npc.phase);
          npc.microFx
            .setPosition(nx + 16, Math.round(ny - 34 - pulse * 5))
            .setAlpha(0.35 + pulse * 0.65)
            .setScale(0.85 + pulse * 0.3)
            .setDepth(ny + 13);
        } else if (npc.microRole === 'healer') {
          // Rising emerald fountain shimmer
          const rise = (t * 0.75 + npc.phase) % 1;
          npc.microFx
            .setPosition(nx + 16 + Math.sin(t * 3 + npc.phase) * 3, Math.round(ny - 26 - rise * 18))
            .setAlpha(Math.sin(rise * Math.PI) * 0.92)
            .setDepth(ny + 13);
        } else if (npc.microRole === 'keysmith') {
          // Rhythmic amber anvil glint
          const beat = Math.pow(Math.max(0, Math.sin(t * 5.2 + npc.phase)), 6);
          npc.microFx
            .setPosition(nx + 15, Math.round(ny - 26 - beat * 4))
            .setAlpha(0.18 + beat * 0.82)
            .setScale(0.75 + beat * 0.55)
            .setDepth(ny + 13);
        } else if (npc.microRole === 'guard') {
          // Gentle beacon pulse
          const glow = 0.5 + 0.5 * Math.sin(t * 2.6 + npc.phase);
          npc.microFx
            .setPosition(nx + 15, Math.round(ny - 38))
            .setAlpha(0.35 + glow * 0.55)
            .setScale(0.85 + glow * 0.22)
            .setDepth(ny + 13);
        }
      }
      const showLabel = dist <= NAMEPLATE_PROXIMITY_PX;
      npc.labelBg.setVisible(showLabel).setPosition(nx, ny + 18).setDepth(ny + 5);
      npc.labelText.setVisible(showLabel).setPosition(nx, ny + 18).setDepth(ny + 6);
    }

    // 3b. Active Story Actors (Rival Rook & Team Redact) with 4-dir look-at & bobbing "!" badge
    for (const actor of this.storyEntities) {
      const dist = Math.hypot(this.playerX - actor.x, this.playerY - actor.y);
      if (dist <= 140) {
        const nextDir = this.computeLookDir(actor.x, actor.y, this.playerX, this.playerY);
        if (actor.dir !== nextDir) {
          actor.dir = nextDir;
          if (actor.hasLpc && actor.sprite.active) {
            playCharacterAnim(actor.sprite, this, actor.lpcCharId, 'idle', nextDir);
          }
        }
      }
      const bob = Math.sin(t * 3.4 + actor.phase) * 1.4;
      const alertBob = Math.abs(Math.sin(t * 5.2 + actor.phase)) * 6;
      const ax = Math.round(actor.x);
      const ay = Math.round(actor.y);
      actor.sprite.setPosition(ax, Math.round(ay + bob)).setDepth(ay);
      actor.shadow.setPosition(ax, ay + 2).setDepth(ay - 1);
      actor.alertGroup.setPosition(ax, Math.round(ay - 48 - alertBob)).setDepth(ay + 22);
      actor.labelBg.setPosition(ax, ay + 19).setDepth(ay + 7);
      actor.labelText.setPosition(ax, ay + 19).setDepth(ay + 8);
    }

    // 4. Contextual interaction detection, story actor auto-triggers & walk-through exits
    this.updateNearbyInteractTarget();

    // 5. Roaming visible wild Glyphkin (Exterior only)
    if (this.viewMode === 'exterior' && !this.activeOverlay && !this.transitioning) {
      this.updateRoamingWilds(t, dt, delta);
    }

    // 5b. Pokémon-style Line-of-Sight Trainer Aggro (First encounter only!)
    if (this.checkTrainerLineOfSightAggro()) {
      return;
    }

    // 6. Living Overworld Animated Tiles, City Life & Dojo Fountain 6-FPS Shimmer (Zero-GC update)
    if (this.livingWorld && (this.viewMode === 'exterior' || this.viewMode === 'dojo')) {
      const invDt = dt > 0.0001 ? 1 / dt : 60;
      const needed = 2 + this.roamingEntities.length;
      while (this.livingSamples.length < needed) {
        this.livingSamples.push({ x: 0, y: 0, vx: 0, vy: 0, isPlayer: false });
      }
      this.livingSamples.length = needed;

      const s0 = this.livingSamples[0];
      s0.x = this.playerX;
      s0.y = this.playerY;
      s0.vx = (this.playerX - this.prevLivingPlayerX) * invDt;
      s0.vy = (this.playerY - this.prevLivingPlayerY) * invDt;
      s0.isPlayer = true;
      this.prevLivingPlayerX = this.playerX;
      this.prevLivingPlayerY = this.playerY;

      const s1 = this.livingSamples[1];
      s1.x = this.followerX;
      s1.y = this.followerY;
      s1.vx = (this.followerX - this.prevLivingFollowerX) * invDt;
      s1.vy = (this.followerY - this.prevLivingFollowerY) * invDt;
      s1.isPlayer = false;
      this.prevLivingFollowerX = this.followerX;
      this.prevLivingFollowerY = this.followerY;

      for (let i = 0; i < this.roamingEntities.length; i++) {
        const ent = this.roamingEntities[i];
        const sample = this.livingSamples[2 + i];
        sample.x = ent.x;
        sample.y = ent.y;
        const speed = ent.alerted ? 96 : 36;
        sample.vx = Math.cos(ent.wanderDir) * speed;
        sample.vy = Math.sin(ent.wanderDir) * speed;
        sample.isPlayer = false;
      }

      this.livingWorld.update(time, dt, this.livingSamples, this.cameras.main.worldView);

      // 7. Surprise Wild Encounters STRICTLY in Verified Tall Grass / Moss / Spore Habitats
      //    (Distance-stepped with grace steps, road reset, and never in Safe Cities or on roads!)
      this.livingWorld.consumePlayerGrassRustle();
      if (
        this.viewMode === 'exterior' &&
        isWildernessRouteMap(this.currentMapId) &&
        !this.transitioning
      ) {
        const hasIncense = (this.save.economy?.activeBuffs?.glyphIncenseEncounters ?? 0) > 0;
        const grassRes = tickWildGrassEncounter(this.wildGrassTracker, {
          mapId: this.currentMapId,
          playerX: this.playerX,
          playerY: this.playerY,
          movedDistPx: movedDist,
          deltaMs: delta,
          spawnGraceMs: this.spawnGraceMs,
          calmBellActive: isCalmBellActive(this.save),
          incenseActive: hasIncense,
        });
        if (grassRes.triggeredEncounter) {
          const visibleIds = this.roamingEntities.map((r) => r.spec.monsterId);
          const pick = pickHiddenTallGrassEncounter(
            this.currentMapId,
            contentRegistry.getBiomeSpawns(this.currentBiome),
            this.save,
            visibleIds,
            Math.random,
            {
              incenseActive: hasIncense,
              resolveMonster: (id) => contentRegistry.getMonster(id),
            }
          );
          if (pick) {
            const def = contentRegistry.getMonster(pick.monsterId);
            const mapCfg = getOverworldMapConfig(this.currentMapId);
            this.showToast(
              `🌿 Hidden ${def?.name ?? 'Glyphkin'} leaped from the tall grass!`,
              1800
            );
            this.startBattleTransition({
              enemyMonsterId: pick.monsterId,
              enemyLevel: pick.level,
              mode: 'wild',
              biomeId: mapCfg.biomeId,
              wordPackId: BIOME_WORD_PACK_MAP[mapCfg.biomeId],
              actIndex: mapCfg.actNumber,
              returnScene: 'OverworldScene',
            });
          }
        }
      }
    }
  }

  private updateNearbyInteractTarget(): void {
    const mapCfg = getOverworldMapConfig(this.currentMapId);
    const townRegion = WORLD_REGIONS[this.currentBiome];
    let best: InteractTarget = null;
    let bestDist = Infinity;

    const consider = (dist: number, radius: number, candidate: InteractTarget) => {
      if (dist <= radius && dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    };

    if (this.viewMode === 'exterior') {
      // Story Actors (auto-trigger when walking close, OR press SPACE nearby)
      for (const actor of this.storyEntities) {
        const beat = actor.beat;
        const pos = beat.triggerPos ?? { x: actor.x, y: actor.y };
        const d = Math.hypot(this.playerX - pos.x, this.playerY - pos.y);
        const autoRadius = Math.min(54, beat.triggerRadius ?? 64);
        if (this.spawnGraceMs <= 0 && d <= autoRadius) {
          this.triggerStoryBeat(beat);
          return;
        }
        const interactRadius = Math.max(84, beat.triggerRadius ?? 72);
        const actorName = beat.actorMarker?.name ?? beat.title;
        consider(d, interactRadius, {
          kind: 'story_beat',
          beat,
          prompt: beat.battle ? `Confront ${actorName}` : `Speak with ${actorName}`,
        });
      }

      // Dojo Door (Towns only)
      if (mapCfg.dojoDoor) {
        const distDojo = Math.hypot(
          this.playerX - mapCfg.dojoDoor.x,
          this.playerY - mapCfg.dojoDoor.y
        );
        consider(distDojo, 74, {
          kind: 'dojo_door',
          prompt: `Enter ${mapCfg.dojoDoor.label}`,
        });
      }

      // Scribe Market & Outfitter Store Stall (Towns only)
      if (mapCfg.marketDoor) {
        const distMarket = Math.hypot(
          this.playerX - mapCfg.marketDoor.x,
          this.playerY - (mapCfg.marketDoor.y + 8)
        );
        consider(distMarket, 88, {
          kind: 'market_door',
          prompt: `Browse ${mapCfg.marketDoor.label} (Copper Nibs)`,
        });
      }

      // Gym Door (Towns only)
      if (mapCfg.gymDoor) {
        const distGym = Math.hypot(
          this.playerX - mapCfg.gymDoor.x,
          this.playerY - mapCfg.gymDoor.y
        );
        consider(distGym, 76, {
          kind: 'gym_door',
          prompt: isGymUnlocked(this.save, mapCfg.biomeId)
            ? `Enter ${mapCfg.gymDoor.label}`
            : `Inspect ${mapCfg.gymDoor.label} (Requires ${mapCfg.gymDoor.requiredSeals} Seals)`,
        });
      }

      // Route Exits (walk onto portal center or pass through the portal arch opening, OR press SPACE nearby)
      for (const exit of mapCfg.routeExits) {
        const d = Math.hypot(this.playerX - exit.x, this.playerY - exit.y);
        const exitUnlocked = this.isRouteExitUnlocked(exit);
        const passedArch =
          (exit.direction === 'north' && this.playerY <= exit.y && Math.abs(this.playerX - exit.x) <= 72) ||
          (exit.direction === 'south' && this.playerY >= exit.y && Math.abs(this.playerX - exit.x) <= 72) ||
          (exit.direction === 'east' && this.playerX >= exit.x && Math.abs(this.playerY - exit.y) <= 72) ||
          (exit.direction === 'west' && this.playerX <= exit.x && Math.abs(this.playerY - exit.y) <= 72);
        if (this.exitGraceMs <= 0 && (d <= 36 || passedArch) && exitUnlocked) {
          this.attemptRouteExit(exit);
          return;
        }
        consider(d, 86, {
          kind: 'route_exit',
          exit,
          prompt: exitUnlocked
            ? `Travel ${exit.label}`
            : `${exit.label} (Locked — ${exit.requiredSeals} Seals)`,
        });
      }

      // Mythical Lexicon Altar
      if (mapCfg.mythicalAltar) {
        const dAltar = Math.hypot(
          this.playerX - mapCfg.mythicalAltar.x,
          this.playerY - mapCfg.mythicalAltar.y
        );
        consider(dAltar, 88, {
          kind: 'mythical_altar',
          prompt: `Commune at ${mapCfg.mythicalAltar.label}`,
        });
      }

      // NPCs
      for (const npc of mapCfg.npcs) {
        const d = Math.hypot(this.playerX - npc.x, this.playerY - npc.y);
        let prompt = `Talk to ${npc.name}`;
        if (npc.role === 'trainer' && npc.trainerEnemyIds?.length) {
          const wins = getTrainerWinCount(this.save, npc.id);
          const spec = computeTrainerRematchSpec({
            baseLevel: npc.trainerLevel ?? 5,
            baseEnemyIds: npc.trainerEnemyIds,
            wins,
            biomeSpawns: contentRegistry.getBiomeSpawns(this.currentBiome),
            resolveMonster: (id) => contentRegistry.getMonster(id),
          });
          prompt = spec.isRematch
            ? `Rematch ${npc.name} (Lv. ${spec.level})`
            : `Challenge ${npc.name} (Lv. ${spec.level})`;
        }
        consider(d, 72, {
          kind: 'exterior_npc',
          npc,
          prompt,
        });
      }
    } else if (this.viewMode === 'gym') {
      // Southern Exit Door (auto step-out at threshold or SPACE)
      const dExit = Math.hypot(
        this.playerX - GYM_INTERIOR_POINTS.exitDoor.x,
        this.playerY - GYM_INTERIOR_POINTS.exitDoor.y
      );
      if (this.exitGraceMs <= 0 && dExit <= 28) {
        this.transitionToView({
          mapId: this.currentBiome,
          biomeId: this.currentBiome,
          view: 'exterior',
          spawn: { ...this.exteriorReturnPos },
          dir: 'down',
        });
        return;
      }
      consider(dExit, GYM_INTERIOR_POINTS.exitDoor.radius, {
        kind: 'gym_exit',
        prompt: `Step Outside to ${townRegion.townName}`,
      });

      // 2 Gym Acolytes
      for (const ac of townRegion.gymAcolytes) {
        const d = Math.hypot(this.playerX - ac.x, this.playerY - ac.y);
        const wins = getTrainerWinCount(this.save, ac.id);
        const spec = computeTrainerRematchSpec({
          baseLevel: ac.level,
          baseEnemyIds: ac.enemyIds,
          wins,
          biomeSpawns: contentRegistry.getBiomeSpawns(this.currentBiome),
          resolveMonster: (id) => contentRegistry.getMonster(id),
        });
        consider(d, 76, {
          kind: 'gym_acolyte',
          acolyte: ac,
          prompt: spec.isRematch
            ? `Rematch ${ac.name} (Lv. ${spec.level})`
            : `Challenge ${ac.name} (Lv. ${spec.level})`,
        });
      }

      // North Champion Podium Scribe Master
      const dMaster = Math.hypot(
        this.playerX - GYM_INTERIOR_POINTS.masterInteract.x,
        this.playerY - GYM_INTERIOR_POINTS.masterInteract.y
      );
      const gmWins =
        getTrainerWinCount(this.save, townRegion.gymMaster.id) ||
        (hasRegionSeal(this.save, townRegion.biomeId) ? 1 : 0);
      const gmSpec = computeTrainerRematchSpec({
        baseLevel: townRegion.gymMaster.level,
        baseEnemyIds: [townRegion.gymMaster.monsterId, ...townRegion.gymMaster.guardIds],
        wins: gmWins,
        biomeSpawns: contentRegistry.getBiomeSpawns(this.currentBiome),
        resolveMonster: (id) => contentRegistry.getMonster(id),
      });
      consider(dMaster, GYM_INTERIOR_POINTS.masterInteract.radius, {
        kind: 'gym_master',
        prompt: gmSpec.isRematch
          ? `Rematch ${townRegion.gymMaster.name} (Lv. ${gmSpec.level})`
          : `Challenge ${townRegion.gymMaster.name} (Lv. ${gmSpec.level})`,
      });
    } else {
      // Dojo Interior Exit Mat
      const dExit = Math.hypot(
        this.playerX - DOJO_INTERIOR_POINTS.exitMat.x,
        this.playerY - DOJO_INTERIOR_POINTS.exitMat.y
      );
      if (this.exitGraceMs <= 0 && dExit <= 28) {
        const returnMapId: OverworldMapId = isTownMap(this.currentMapId)
          ? this.currentMapId
          : this.currentBiome;
        this.transitionToView({
          mapId: returnMapId,
          biomeId: this.currentBiome,
          view: 'exterior',
          spawn: { ...this.exteriorReturnPos },
          dir: 'down',
        });
        return;
      }
      consider(dExit, DOJO_INTERIOR_POINTS.exitMat.radius, {
        kind: 'dojo_exit',
        prompt: `Step Outside to ${mapCfg.townName}`,
      });

      // Healing Fountain Counter (Free when Auto-Heal/Cozy is ON; paid Scribe Clinic on default difficulty)
      const dFountain = Math.hypot(
        this.playerX - DOJO_INTERIOR_POINTS.fountainInteract.x,
        this.playerY - DOJO_INTERIOR_POINTS.fountainInteract.y
      );
      const clinic = computeDojoClinicFee(this.save);
      const fountainPrompt = !clinic.needsCare
        ? 'Scribe Fountain (Squad Already at 100% HP)'
        : clinic.feeNibs > 0
          ? `Scribe Clinic Care — ${clinic.feeNibs} Nibs (100% HP & Revive)`
          : 'Heal Party at Scribe Fountain (Free 100% HP & Cleanse)';
      consider(dFountain, DOJO_INTERIOR_POINTS.fountainInteract.radius, {
        kind: 'dojo_fountain',
        prompt: fountainPrompt,
      });

      // Traveler's Mirror (Boy / Girl Trainer Wardrobe)
      const dMirror = Math.hypot(
        this.playerX - DOJO_INTERIOR_POINTS.mirrorInteract.x,
        this.playerY - DOJO_INTERIOR_POINTS.mirrorInteract.y
      );
      consider(dMirror, DOJO_INTERIOR_POINTS.mirrorInteract.radius, {
        kind: 'dojo_mirror',
        prompt: "Open Traveler's Mirror (Change Gender & Outfit)",
      });

      // Right Wall Party/Box/Lexidex Console
      const dConsole = Math.hypot(
        this.playerX - DOJO_INTERIOR_POINTS.consoleInteract.x,
        this.playerY - DOJO_INTERIOR_POINTS.consoleInteract.y
      );
      consider(dConsole, DOJO_INTERIOR_POINTS.consoleInteract.radius, {
        kind: 'dojo_console',
        prompt: 'Open Weak-Key Sparring Drill, Party & 560-Lexidex Console',
      });

      // Left Wall Typing Guide Stand
      const dLore = Math.hypot(
        this.playerX - DOJO_INTERIOR_POINTS.loreInteract.x,
        this.playerY - DOJO_INTERIOR_POINTS.loreInteract.y
      );
      consider(dLore, DOJO_INTERIOR_POINTS.loreInteract.radius, {
        kind: 'dojo_lore',
        prompt: `Read ${townRegion.townName} Typing Scroll`,
      });
    }

    const nearPeer = this.mpController?.findNearestRemotePeer(this.playerX, this.playerY, 92);
    if (nearPeer) {
      consider(nearPeer.distance, 92, {
        kind: 'remote_peer',
        peerId: nearPeer.peerId,
        peerName: nearPeer.name,
        activeBattleId: nearPeer.activeBattleId,
        prompt:
          nearPeer.status === 'in_battle' && nearPeer.activeBattleId
            ? `Join ${nearPeer.name}'s Battle (${nearPeer.activeBattleLabel || 'Co-Op'})`
            : `Interact with ${nearPeer.name} (Trade / Duel / Team Up)`,
      });
    }

    const prevKey = this.nearbyTarget ? `${this.nearbyTarget.kind}:${this.nearbyTarget.prompt}` : '';
    const nextKey = best ? `${(best as Exclude<InteractTarget, null>).kind}:${(best as Exclude<InteractTarget, null>).prompt}` : '';
    if (prevKey !== nextKey) {
      this.nearbyTarget = best;
      this.updateContextPromptDom();
    }
  }

  private updateRoamingWilds(t: number, dt: number, delta: number): void {
    const mapCfg = getOverworldMapConfig(this.currentMapId);
    const calmBellActive = isCalmBellActive(this.save);

    for (const ent of this.roamingEntities) {
      if (ent.alertCooldownMs > 0) {
        ent.alertCooldownMs = Math.max(0, ent.alertCooldownMs - delta);
      }

      const distToPlayer = Math.hypot(this.playerX - ent.x, this.playerY - ent.y);
      const alertRadius = ROAMING_TUNING.alertRadiusPx;
      const touchRadius = ROAMING_TUNING.touchRadiusPx;
      const canAggro =
        !calmBellActive &&
        distToPlayer <= alertRadius &&
        canRoamerAggroPlayer(
          this.currentMapId,
          ent.homeX,
          ent.homeY,
          ent.spec.wanderRadius,
          this.playerX,
          this.playerY
        );

      // Calm-Cadence Bell & Safe-Road Corridor: wild Glyphkin only pursue closely inside their wild territory!
      if (canAggro) {
        if (!ent.alerted) {
          ent.alerted = true;
          ent.alertGroup.setVisible(true);
          if (ent.alertCooldownMs <= 0) {
            ent.alertCooldownMs = 3800;
            soundManager.playSfx('wild_alert', { gain: 0.68 });
          }
        }
        ent.facingLeft = this.playerX < ent.x;

        // Gentle leashed aggro dash toward the player while staying inside wild pocket & walkable bounds
        if (distToPlayer > touchRadius * 0.7) {
          const dashStep = ROAMING_TUNING.dashSpeedPxPerSec * dt;
          const candX = ent.x + ((this.playerX - ent.x) / distToPlayer) * dashStep;
          const candY = ent.y + ((this.playerY - ent.y) / distToPlayer) * dashStep;
          const withinLeash =
            Math.hypot(candX - ent.homeX, candY - ent.homeY) <=
            ent.spec.wanderRadius + ROAMING_TUNING.leashExtraPx;
          if (
            withinLeash &&
            isMapPointWalkable(this.currentMapId, candX, candY, 8) &&
            isOutsideExclusionZones(candX, candY, this.patrolExclusionZones)
          ) {
            ent.x = candX;
            ent.y = candY;
          }
        }

        const alertHop = Math.abs(Math.sin(t * 10 + ent.hopPhase)) * 7;
        const exInt = Math.round(ent.x);
        const eyInt = Math.round(ent.y);
        ent.sprite
          .setFlipX(!ent.facingLeft)
          .setPosition(exInt, Math.round(eyInt - alertHop))
          .setDepth(eyInt);
        ent.alertGroup
          .setPosition(exInt, Math.round(eyInt - 52 - alertHop * 0.6))
          .setDepth(eyInt + 20);
      } else {
        if (ent.alerted) {
          ent.alerted = false;
          ent.alertGroup.setVisible(false);
        }
        ent.wanderPhase += dt * 0.55 * ent.wanderDir;
        const patrolAngle = ent.wanderPhase + ent.spec.phaseOffset;
        const targetX = ent.homeX + Math.cos(patrolAngle) * ent.spec.wanderRadius;
        const targetY =
          ent.homeY + Math.sin(patrolAngle * 2) * (ent.spec.wanderRadius * 0.45);
        const nextX = Phaser.Math.Linear(ent.x, targetX, dt * 2.4);
        const nextY = Phaser.Math.Linear(ent.y, targetY, dt * 2.4);

        if (
          isMapPointWalkable(this.currentMapId, nextX, nextY, 8) &&
          isOutsideExclusionZones(nextX, nextY, this.patrolExclusionZones) &&
          distanceToRoadCorridorPx(this.currentMapId, nextX, nextY) >=
            ROAMING_TUNING.roadSafeCorridorPx * 0.8
        ) {
          if (Math.abs(nextX - ent.x) > 0.06) {
            ent.facingLeft = nextX < ent.x;
          }
          ent.x = nextX;
          ent.y = nextY;
        } else {
          // Keep previous walkable position & reverse/rotate wander direction
          ent.wanderDir = -ent.wanderDir;
          ent.wanderPhase += 0.9 * ent.wanderDir;
        }

        const hop = Math.abs(Math.sin(t * 4.5 + ent.hopPhase)) * 4;
        const exInt = Math.round(ent.x);
        const eyInt = Math.round(ent.y);
        ent.sprite
          .setFlipX(!ent.facingLeft)
          .setPosition(exInt, Math.round(eyInt - hop))
          .setDepth(eyInt);
      }

      const showLabel = distToPlayer <= NAMEPLATE_PROXIMITY_PX;
      const exInt = Math.round(ent.x);
      const eyInt = Math.round(ent.y);
      ent.shadow.setPosition(exInt, eyInt + 6).setDepth(eyInt - 2);
      ent.labelBg.setVisible(showLabel).setPosition(exInt, eyInt + 16).setDepth(eyInt + 4);
      ent.labelText.setVisible(showLabel).setPosition(exInt, eyInt + 16).setDepth(eyInt + 5);

      if (this.spawnGraceMs <= 0 && !calmBellActive && distToPlayer <= touchRadius) {
        this.startBattleTransition({
          enemyMonsterId: ent.spec.monsterId,
          enemyLevel: ent.spec.level,
          mode: 'wild',
          biomeId: mapCfg.biomeId,
          wordPackId: BIOME_WORD_PACK_MAP[mapCfg.biomeId],
          roamingUid: ent.spec.uid,
          actIndex: mapCfg.actNumber,
          returnScene: 'OverworldScene',
        });
        return;
      }
    }
  }

  private updateAmbientAnimations(t: number): void {
    // Shimmering animated portal beacons
    for (const beacon of this.portalBeacons) {
      const pulse = 1 + Math.sin(t * 3.4 + beacon.phase) * 0.1;
      beacon.ring.setScale(pulse);
      beacon.innerRing.setScale(1 + Math.cos(t * 4.2 + beacon.phase) * 0.14);
      const dist = Math.hypot(this.playerX - beacon.x, this.playerY - beacon.y);
      const alpha = dist <= 240 ? 1 : 0.78;
      beacon.labelBg.setAlpha(alpha);
      beacon.labelText.setAlpha(alpha);
    }

    // Animated Gym Master Ace Glyphkin beside podium
    if (this.gymMasterAceSprite && this.gymMasterAceShadow) {
      const hover = Math.sin(t * 3.2) * 5;
      this.gymMasterAceSprite
        .setPosition(
          GYM_INTERIOR_POINTS.masterAcePos.x,
          GYM_INTERIOR_POINTS.masterAcePos.y - hover
        )
        .setDepth(GYM_INTERIOR_POINTS.masterAcePos.y);
      this.gymMasterAceShadow.setScale(1 - hover * 0.02);
    }

    // Floating Mythical Preview at Inkwell Abyss Altar
    if (this.mythicalPreviewSprite) {
      const altar = getOverworldMapConfig(this.currentMapId).mythicalAltar;
      if (altar) {
        const hover = Math.sin(t * 2.8) * 6;
        this.mythicalPreviewSprite.setPosition(altar.x, altar.y - 10 - hover);
      }
    }
  }

  // ============================================================================
  // Cleanup
  // ============================================================================

  private cleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;

    this.persistPositionNow();
    soundManager.stopVo();

    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    if (this.zoneToastTimeout !== null) {
      window.clearTimeout(this.zoneToastTimeout);
      this.zoneToastTimeout = null;
    }

    if (this.activeOverlay) {
      this.activeOverlay.close();
      this.activeOverlay = null;
    }

    if (this.unsubContent) {
      this.unsubContent();
      this.unsubContent = null;
    }
    if (this.unsubAppearance) {
      this.unsubAppearance();
      this.unsubAppearance = null;
    }
    if (this.clickMarker) {
      this.clickMarker.destroy();
      this.clickMarker = null;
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
    if (this.unsubTradeCommit) {
      this.unsubTradeCommit();
      this.unsubTradeCommit = null;
    }
    if (this.unsubPvpStart) {
      this.unsubPvpStart();
      this.unsubPvpStart = null;
    }
    if (this.mpController) {
      this.mpController.destroy();
      this.mpController = null;
    }
    this.destroySprintDustPool();
    this.clearWorldViewObjects();

    this.scale.off('resize', this.handleScaleResize, this);
    if (this.mobileControls) {
      this.mobileControls.destroy();
      this.mobileControls = null;
    }
    if (this.hudEl) {
      this.hudEl.remove();
      this.hudEl = null;
    }
    this.promptEl = null;
    this.toastEl = null;
    this.zoneToastEl = null;
  }
}
