import Phaser from 'phaser';
import type { BiomeId } from '../types';
import { soundManager, type SfxId } from '../audio/soundManager';
import {
  LIVING_TILES_ATLAS_KEY,
  LIVING_TILES_IMAGE_PATH,
  LIVING_TILES_JSON_PATH,
  getLivingLayoutForMap,
  type LivingMapLayout,
} from '../world/cc0OverworldTiles';
import { isMapPointWalkable } from '../world/walkability';
import { isPointInWildEncounterZone } from '../world/encounterEngine';

export interface LivingEntitySample {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isPlayer?: boolean;
}

export interface CityLivingAnchors {
  isTown?: boolean;
  mapTextureKey?: string;
  marketDoor?: { x: number; y: number } | null;
  dojoDoor?: { x: number; y: number } | null;
  gymDoor?: { x: number; y: number } | null;
}

export interface LivingWorldStats {
  activeWaterTiles: number;
  activeGrassTiles: number;
  windWavePhase: number;
  rustleCount: number;
  rippleCount: number;
  waterFramesAdvanced: number;
  activeParticles: number;
}

// ============================================================================
// Pre-baked Frame Name Lookup Tables (ZERO string allocation in update loop)
// ============================================================================
const WATER_FRAMES = ['water_0', 'water_1', 'water_2', 'water_3'] as const;
const SHORE_FOAM_FRAMES = ['shore_foam_0', 'shore_foam_1', 'shore_foam_2', 'shore_foam_3'] as const;
const BRIDGE_FOAM_FRAMES = ['bridge_foam_0', 'bridge_foam_1', 'bridge_foam_2', 'bridge_foam_3'] as const;
const INK_TIDE_FRAMES = ['ink_tide_0', 'ink_tide_1', 'ink_tide_2', 'ink_tide_3'] as const;

const KEYCAP_GLINT_FRAMES = ['keycap_glint_0', 'keycap_glint_1', 'keycap_glint_2'] as const;
const RIPPLE_FRAMES = ['ripple_ring_0', 'ripple_ring_1', 'ripple_ring_2'] as const;
const RUNE_RIPPLE_FRAMES = ['rune_ripple_0', 'rune_ripple_1', 'rune_ripple_2'] as const;
const PARTICLE_FRAMES = ['leaf_blade_0', 'leaf_blade_1', 'pollen_dot'] as const;

const LANTERN_FRAMES = ['lantern_0', 'lantern_1'] as const;
const WEATHERVANE_FRAMES = ['weathervane_0', 'weathervane_1', 'weathervane_2', 'weathervane_3'] as const;
const MAGMA_VENT_FRAMES = ['magma_vent_0', 'magma_vent_1', 'magma_vent_2', 'magma_vent_3'] as const;
const WALL_TORCH_FRAMES = ['wall_torch_0', 'wall_torch_1', 'wall_torch_2', 'wall_torch_3'] as const;
const BRASS_GEAR_FRAMES = ['brass_gear_0', 'brass_gear_1', 'brass_gear_2', 'brass_gear_3'] as const;
const STEAM_PUFF_FRAMES = ['steam_puff_0', 'steam_puff_1', 'steam_puff_2'] as const;

// Lightweight Biome Screen Atmosphere Pool (16 sprites max, single batched atlas, 0 GC)
const ATMOS_POOL_SIZE = 16;
const ATM_WIND = 0;
const ATM_LEAF = 1;
const ATM_POLLEN = 2;
const ATM_BUTTERFLY_GOLD = 3;
const ATM_BUTTERFLY_BLUE = 4;
const ATM_SNOW = 5;
const ATM_EMBER = 6;
const ATM_SMOKE = 7;
const ATM_FIREFLY = 8;
const ATM_STAR = 9;

const ATMOS_FRAMES: ReadonlyArray<readonly [string, string]> = [
  ['wind_streak_0', 'wind_streak_1'],
  ['leaf_blade_0', 'leaf_blade_1'],
  ['pollen_dot', 'pollen_dot'],
  ['butterfly_gold_0', 'butterfly_gold_1'],
  ['butterfly_blue_0', 'butterfly_blue_1'],
  ['snow_flake_0', 'snow_flake_1'],
  ['ember_mote_0', 'ember_mote_1'],
  ['smoke_wisp_0', 'smoke_wisp_1'],
  ['star_wisp_0', 'star_wisp_1'],
  ['star_wisp_0', 'star_wisp_1'],
];

/** Native grass/foliage particle tint per biome so burst blades match existing painted ground */
const GRASS_PARTICLE_TINT_BY_BIOME: Record<BiomeId, number> = {
  HomeRowMeadows: 0x7fd45b,
  CanopyReach: 0x69c770,
  SunkenCaverns: 0x62d9c9,
  TwinPeakCitadel: 0x8cc9b6,
  ClockworkFoundry: 0xaab863,
  InkwellAbyss: 0x8ea6f2,
  CoralScriptReef: 0x4be3cf,
  AmberglassDunes: 0xf4b95a,
  VerdantScriptorium: 0x5cd67b,
  PrismaticSpire: 0xd99bff,
};

// ============================================================================
// Tuning & Pool Constants
// ============================================================================
const HASH_CELL_PX = 48;
const CAMERA_CULL_PAD_PX = 76;
const WATER_FRAME_MS = 166; // 6 FPS stepped water flow highlight
const KEYCAP_CYCLE_MS = 2400;
const KEYCAP_STAGGER_MS = 300;
const KEYCAP_GLINT_DURATION_MS = 420;

const REACTIVE_RADIUS_PX = 26;
const REACTIVE_RADIUS_SQ = REACTIVE_RADIUS_PX * REACTIVE_RADIUS_PX;
const ENTITY_MIN_SPEED_SQ = 16; // speed > 4 px/s
const RUSTLE_DURATION_MS = 380;
const RUSTLE_RETRIGGER_MS = 180;
const RUSTLE_SFX_COOLDOWN_MS = 280;
const RUSTLE_SFX_RANGE_SQ = 220 * 220;

const RIPPLE_DURATION_MS = 450;
const RIPPLE_COOLDOWN_MS = 320;
const RIPPLE_SFX_RANGE_SQ = 240 * 240;
const RIPPLE_START_SCALE = 12 / 48; // 12px diameter from 48px ring frame
const RIPPLE_END_SCALE = 34 / 48;   // 34px diameter from 48px ring frame

const PARTICLE_POOL_SIZE = 48;
const RIPPLE_POOL_SIZE = 20;
const MAX_TRACKED_ENTITIES = 64;

const WATER_KIND_WATER = 0;
const WATER_KIND_SHORE = 1;
const WATER_KIND_BRIDGE = 2;
const WATER_KIND_INK = 3;

const REACTIVE_KIND_GRASS = 0;
const REACTIVE_KIND_SPORE = 1;

const PROP_KIND_LANTERN = 0;
const PROP_KIND_WEATHERVANE = 1;
const PROP_KIND_MAGMA = 2;
const PROP_KIND_TORCH = 3;
const PROP_KIND_GEAR = 4;
const PROP_KIND_STEAM = 5;

const SFX_GRASS_RUSTLE = 'grass_rustle_soft' as SfxId;
const SFX_SPORE_PUFF = 'spore_puff_chime' as SfxId;
const SFX_WATER_RIPPLE = 'water_ripple_step' as SfxId;

/** Preload helper for BootScene or OverworldScene */
export function queueLivingWorldAtlas(scene: Phaser.Scene): void {
  if (scene.textures.exists(LIVING_TILES_ATLAS_KEY)) return;
  scene.load.atlas(LIVING_TILES_ATLAS_KEY, LIVING_TILES_IMAGE_PATH, LIVING_TILES_JSON_PATH);
}

/**
 * Zero-GC In-Place Living Overworld Plugin
 *
 * Keeps 100% of the existing painted overworld art intact (zero overlay grass,
 * zero CC0 tile replacements, zero ambient wildlife clutter) and animates
 * existing map features directly in-place:
 * - In-place 6 FPS water shimmer highlights & pooled concentric step-ripples
 * - In-place entity-reactive grass/spore sway sliced directly from the active
 *   map texture (hidden when idle -> 0 GPU overdraw -> pops & bends +/-11 deg
 *   on actor contact with biome-tinted leaf/pollen bursts & elastic spring-back)
 * - Subtle additive keycap glints & culled native biome accents
 */
export class LivingWorldPlugin {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container | null;
  private readonly layout: LivingMapLayout;
  private readonly isAbyssBiome: boolean;
  private readonly grassParticleTint: number;

  private mapTextureKey: string | null;
  private cropAtlasKey: string | null = null;
  private reactSpritesBoundToMap = false;
  private built = false;
  private destroyed = false;
  private loadListener: (() => void) | null = null;

  // Owned Phaser objects (tracked for clean destroy())
  private readonly ownedSceneSprites: Phaser.GameObjects.Image[] = [];
  private readonly ownedContainerSprites: Phaser.GameObjects.Image[] = [];

  // In-Place Water / Foam / Ink-Tide Highlight Arrays
  private waterSprites: Phaser.GameObjects.Image[] = [];
  private waterX = new Float32Array(0);
  private waterY = new Float32Array(0);
  private waterKind = new Uint8Array(0);
  private waterLastFrame = new Int8Array(0);
  private waterVis = new Uint8Array(0);

  // In-Place Entity-Reactive Grass & Spore Regions (cropped straight from active map texture)
  private reactSprites: Array<Phaser.GameObjects.Image | null> = [];
  private reactX = new Float32Array(0);
  private reactY = new Float32Array(0);
  private reactKind = new Uint8Array(0);
  private reactTimerMs = new Float32Array(0); // >0 while rustling (0..380ms)
  private reactKickDir = new Int8Array(0);    // -1 or +1
  private reactCooldownMs = new Float32Array(0);

  // 48px Intrusive Linked-List Spatial Hash for O(1) reactive tile queries
  private hashCols = 1;
  private hashRows = 1;
  private hashHead = new Int32Array(0);
  private hashNext = new Int32Array(0);

  // Ripple Trigger Zones (shallow banks & Inkwell Abyss floors)
  private zoneX = new Float32Array(0);
  private zoneY = new Float32Array(0);
  private zoneRadiusSq = new Float32Array(0);
  private zoneAstral = new Uint8Array(0);

  // Subtle Staggered Additive Glints Over Existing Keycap Stones (no replacement base tiles)
  private keycapGlintSprites: Phaser.GameObjects.Image[] = [];
  private keycapX = new Float32Array(0);
  private keycapY = new Float32Array(0);
  private keycapStaggerMs = new Float32Array(0);
  private keycapVis = new Uint8Array(0);
  private keycapLastGlint = new Int8Array(0);

  // Native Culled Biome Accents (lanterns, magma vents, torches, gears, steam, weathervanes)
  private propSprites: Phaser.GameObjects.Image[] = [];
  private propX = new Float32Array(0);
  private propY = new Float32Array(0);
  private propKind = new Uint8Array(0);
  private propPhase = new Uint8Array(0);
  private propVis = new Uint8Array(0);
  private propLastFrame = new Int8Array(0);

  // Static 48-Sprite Burst Particle Pool (grass blades, dandelion pollen, cavern spores)
  private readonly particleSprites: Phaser.GameObjects.Image[] = [];
  private readonly pActive = new Uint8Array(PARTICLE_POOL_SIZE);
  private readonly pX = new Float32Array(PARTICLE_POOL_SIZE);
  private readonly pY = new Float32Array(PARTICLE_POOL_SIZE);
  private readonly pVx = new Float32Array(PARTICLE_POOL_SIZE);
  private readonly pVy = new Float32Array(PARTICLE_POOL_SIZE);
  private readonly pAgeMs = new Float32Array(PARTICLE_POOL_SIZE);
  private readonly pDurMs = new Float32Array(PARTICLE_POOL_SIZE);
  private readonly pRot = new Float32Array(PARTICLE_POOL_SIZE);
  private readonly pRotSpeed = new Float32Array(PARTICLE_POOL_SIZE);
  private particleCursor = 0;
  private activeParticleCount = 0;

  // Static 20-Sprite Step-Ripple Pool (water rings & astral rune rings)
  private readonly rippleSprites: Phaser.GameObjects.Image[] = [];
  private readonly rActive = new Uint8Array(RIPPLE_POOL_SIZE);
  private readonly rX = new Float32Array(RIPPLE_POOL_SIZE);
  private readonly rY = new Float32Array(RIPPLE_POOL_SIZE);
  private readonly rAgeMs = new Float32Array(RIPPLE_POOL_SIZE);
  private readonly rAstral = new Uint8Array(RIPPLE_POOL_SIZE);
  private readonly rLastFrame = new Int8Array(RIPPLE_POOL_SIZE);
  private rippleCursor = 0;

  // Lightweight 16-Sprite Biome Screen Atmosphere Pool (Wind Gusts, Blowing Leaves, Snow, Embers, Fireflies)
  private readonly atmosSprites: Phaser.GameObjects.Image[] = [];
  private readonly aX = new Float32Array(ATMOS_POOL_SIZE);
  private readonly aY = new Float32Array(ATMOS_POOL_SIZE);
  private readonly aVx = new Float32Array(ATMOS_POOL_SIZE);
  private readonly aVy = new Float32Array(ATMOS_POOL_SIZE);
  private readonly aPhase = new Float32Array(ATMOS_POOL_SIZE);
  private readonly aAlpha = new Float32Array(ATMOS_POOL_SIZE);
  private readonly aKind = new Uint8Array(ATMOS_POOL_SIZE);
  private readonly aLastFrame = new Int8Array(ATMOS_POOL_SIZE);
  private atmosCount = 0;
  private atmosSeeded = false;

  // Per-entity ripple cooldowns (indexed by entity slot)
  private readonly entityRippleNextMs = new Float32Array(MAX_TRACKED_ENTITIES);

  // Player tall-grass contact latch (consumed by OverworldScene for hidden wild encounters)
  private playerRustledGrass = false;

  // Shared Clocks, Audio Throttles & Deterministic LCG Seed
  private lastWaterStep = -1;
  private lastRustleSfxMs = -1000;
  private lastRippleSfxMs = -1000;
  private rngState = 0x517cc1b7;

  // Pre-allocated Telemetry Snapshot (zero allocations per getStats())
  private readonly stats: LivingWorldStats = {
    activeWaterTiles: 0,
    activeGrassTiles: 0,
    windWavePhase: 0,
    rustleCount: 0,
    rippleCount: 0,
    waterFramesAdvanced: 0,
    activeParticles: 0,
  };

  constructor(
    scene: Phaser.Scene,
    container: Phaser.GameObjects.Container | null,
    mapId: string,
    biomeId: BiomeId,
    cityAnchors?: CityLivingAnchors
  ) {
    this.scene = scene;
    this.container = container;
    this.mapTextureKey = cityAnchors?.mapTextureKey ?? null;
    this.layout =
      mapId === 'dojo_interior'
        ? this.createDojoFountainLayout(biomeId)
        : getLivingLayoutForMap(mapId, biomeId);
    this.isAbyssBiome = biomeId === 'InkwellAbyss';
    this.grassParticleTint = GRASS_PARTICLE_TINT_BY_BIOME[biomeId] ?? 0x7fd45b;

    if (this.hasAtlasReady()) {
      this.buildWorld();
    } else {
      this.deferBuildUntilAtlasLoads();
    }
  }

  /**
   * Called by OverworldScene whenever the active exterior map texture finishes loading,
   * slicing in-place reactive grass/spore crops directly from the native map artwork.
   */
  public bindMapTexture(mapTextureKey: string): void {
    if (this.destroyed || !mapTextureKey) return;
    if (this.mapTextureKey === mapTextureKey && this.reactSpritesBoundToMap) return;
    this.mapTextureKey = mapTextureKey;
    if (this.built) {
      this.bindInPlaceReactiveCrops();
    }
  }

  /**
   * Returns true once if the player entity rustled a tall-grass/spore spot since the last check.
   * Used by OverworldScene to trigger classic Pokémon-style hidden tall-grass encounters.
   */
  public consumePlayerGrassRustle(): boolean {
    if (!this.playerRustledGrass) return false;
    this.playerRustledGrass = false;
    return true;
  }

  /** Compact 6-FPS Healing Fountain shimmer & flickering lanterns for Dojo interiors */
  private createDojoFountainLayout(biomeId: BiomeId): LivingMapLayout {
    return {
      mapId: 'dojo_interior',
      biomeId,
      worldWidth: 1280,
      worldHeight: 720,
      waterTiles: [
        { x: 640, y: 232, kind: 'water', alpha: 0.48 },
        { x: 616, y: 238, kind: 'shore_foam', alpha: 0.52 },
        { x: 664, y: 238, kind: 'shore_foam', alpha: 0.52 },
        { x: 640, y: 252, kind: 'bridge_foam', alpha: 0.44 },
      ],
      rippleZones: [{ x: 640, y: 318, radius: 52, astral: false }],
      reactiveTiles: [],
      swayTiles: [],
      keycapStones: [],
      animatedProps: [
        { x: 486, y: 222, kind: 'lantern', groundLayer: false, scale: 0.85 },
        { x: 794, y: 222, kind: 'lantern', groundLayer: false, scale: 0.85 },
      ],
      staticAccents: [],
    };
  }

  private hasAtlasReady(): boolean {
    if (!this.scene.textures.exists(LIVING_TILES_ATLAS_KEY)) return false;
    const tex = this.scene.textures.get(LIVING_TILES_ATLAS_KEY);
    return Boolean(tex && tex.has('water_0') && tex.has('leaf_blade_0'));
  }

  private deferBuildUntilAtlasLoads(): void {
    const loader = this.scene.load;
    if (!loader) return;
    this.loadListener = () => {
      if (this.destroyed || this.built) return;
      if (this.hasAtlasReady()) {
        this.buildWorld();
      }
    };
    loader.once(`filecomplete-atlasjson-${LIVING_TILES_ATLAS_KEY}`, this.loadListener);
    loader.atlas(LIVING_TILES_ATLAS_KEY, LIVING_TILES_IMAGE_PATH, LIVING_TILES_JSON_PATH);
    if (!loader.isLoading()) {
      loader.start();
    }
  }

  private addGroundSprite(x: number, y: number, frame: string, alpha = 1): Phaser.GameObjects.Image {
    const img = this.scene.add.image(x, y, LIVING_TILES_ATLAS_KEY, frame).setAlpha(alpha);
    if (this.container) {
      img.setDepth(2);
      this.container.add(img);
      this.ownedContainerSprites.push(img);
    } else {
      img.setDepth(Math.max(2, Math.round(y) - 1));
      this.ownedSceneSprites.push(img);
    }
    return img;
  }

  private addSortedSprite(
    x: number,
    y: number,
    frame: string,
    originY = 0.88,
    scale = 1
  ): Phaser.GameObjects.Image {
    const footY = Math.round(y);
    const img = this.scene.add
      .image(x, footY, LIVING_TILES_ATLAS_KEY, frame)
      .setOrigin(0.5, originY)
      .setScale(scale)
      .setDepth(footY);
    this.ownedSceneSprites.push(img);
    return img;
  }

  private buildWorld(): void {
    if (this.built || this.destroyed) return;
    this.built = true;

    const L = this.layout;

    // 1. In-Place Water, Shore Foam, Bridge Foam & Abyssal Ink Highlights (Ground Layer)
    const wCount = L.waterTiles.length;
    this.waterSprites = new Array(wCount);
    this.waterX = new Float32Array(wCount);
    this.waterY = new Float32Array(wCount);
    this.waterKind = new Uint8Array(wCount);
    this.waterLastFrame = new Int8Array(wCount).fill(-1);
    this.waterVis = new Uint8Array(wCount).fill(1);
    for (let i = 0; i < wCount; i++) {
      const w = L.waterTiles[i];
      const kindId =
        w.kind === 'water'
          ? WATER_KIND_WATER
          : w.kind === 'shore_foam'
            ? WATER_KIND_SHORE
            : w.kind === 'bridge_foam'
              ? WATER_KIND_BRIDGE
              : WATER_KIND_INK;
      const initFrame =
        kindId === WATER_KIND_WATER
          ? WATER_FRAMES[0]
          : kindId === WATER_KIND_SHORE
            ? SHORE_FOAM_FRAMES[0]
            : kindId === WATER_KIND_BRIDGE
              ? BRIDGE_FOAM_FRAMES[0]
              : INK_TIDE_FRAMES[0];
      const waterImg = this.addGroundSprite(
        w.x,
        w.y,
        initFrame,
        kindId === WATER_KIND_WATER ? Math.min(0.76, Math.max(0.52, w.alpha)) : w.alpha
      );
      if (kindId === WATER_KIND_WATER || kindId === WATER_KIND_INK) {
        waterImg.setBlendMode(Phaser.BlendModes.SCREEN);
      }
      this.waterSprites[i] = waterImg;
      this.waterX[i] = w.x;
      this.waterY[i] = w.y;
      this.waterKind[i] = kindId;
    }

    // 2. Subtle Staggered Additive Glints Over Existing Painted Keycap Stones (Zero Base Replacement)
    const kCount = L.keycapStones.length;
    this.keycapGlintSprites = new Array(kCount);
    this.keycapX = new Float32Array(kCount);
    this.keycapY = new Float32Array(kCount);
    this.keycapStaggerMs = new Float32Array(kCount);
    this.keycapVis = new Uint8Array(kCount).fill(1);
    this.keycapLastGlint = new Int8Array(kCount).fill(-1);
    for (let i = 0; i < kCount; i++) {
      const k = L.keycapStones[i];
      const glintImg = this.addGroundSprite(k.x, k.y, KEYCAP_GLINT_FRAMES[0], 0);
      glintImg.setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
      this.keycapGlintSprites[i] = glintImg;
      this.keycapX[i] = k.x;
      this.keycapY[i] = k.y;
      this.keycapStaggerMs[i] = k.staggerIndex * KEYCAP_STAGGER_MS;
    }

    // 3. Ripple Trigger Zones (Shallow Banks & Inkwell Abyss Floors)
    const zCount = L.rippleZones.length;
    this.zoneX = new Float32Array(zCount);
    this.zoneY = new Float32Array(zCount);
    this.zoneRadiusSq = new Float32Array(zCount);
    this.zoneAstral = new Uint8Array(zCount);
    for (let i = 0; i < zCount; i++) {
      const z = L.rippleZones[i];
      this.zoneX[i] = z.x;
      this.zoneY[i] = z.y;
      this.zoneRadiusSq[i] = z.radius * z.radius;
      this.zoneAstral[i] = z.astral ? 1 : 0;
    }

    // 4. In-Place Entity-Reactive Tall Grass & Spore Spatial Hash (NO overlay grass!)
    const rCount = L.reactiveTiles.length;
    this.reactSprites = new Array(rCount).fill(null);
    this.reactX = new Float32Array(rCount);
    this.reactY = new Float32Array(rCount);
    this.reactKind = new Uint8Array(rCount);
    this.reactTimerMs = new Float32Array(rCount);
    this.reactKickDir = new Int8Array(rCount);
    this.reactCooldownMs = new Float32Array(rCount);

    this.hashCols = Math.max(1, Math.ceil(L.worldWidth / HASH_CELL_PX));
    this.hashRows = Math.max(1, Math.ceil(L.worldHeight / HASH_CELL_PX));
    this.hashHead = new Int32Array(this.hashCols * this.hashRows).fill(-1);
    this.hashNext = new Int32Array(rCount).fill(-1);

    for (let i = 0; i < rCount; i++) {
      const t = L.reactiveTiles[i];
      this.reactX[i] = t.x;
      this.reactY[i] = t.y;
      this.reactKind[i] = t.kind === 'spore' ? REACTIVE_KIND_SPORE : REACTIVE_KIND_GRASS;
      const cx = Math.max(0, Math.min(this.hashCols - 1, Math.floor(t.x / HASH_CELL_PX)));
      const cy = Math.max(0, Math.min(this.hashRows - 1, Math.floor(t.y / HASH_CELL_PX)));
      const cellIdx = cy * this.hashCols + cx;
      this.hashNext[i] = this.hashHead[cellIdx];
      this.hashHead[cellIdx] = i;
    }
    this.bindInPlaceReactiveCrops();

    // 5. Native Culled Biome Accents (Torches, Gears, Magma Vents, Lanterns, Steam)
    const allProps = L.animatedProps;
    const pCount = allProps.length;
    this.propSprites = new Array(pCount);
    this.propX = new Float32Array(pCount);
    this.propY = new Float32Array(pCount);
    this.propKind = new Uint8Array(pCount);
    this.propPhase = new Uint8Array(pCount);
    this.propVis = new Uint8Array(pCount).fill(1);
    this.propLastFrame = new Int8Array(pCount).fill(-1);
    for (let i = 0; i < pCount; i++) {
      const p = allProps[i];
      const kindId =
        p.kind === 'lantern'
          ? PROP_KIND_LANTERN
          : p.kind === 'weathervane'
            ? PROP_KIND_WEATHERVANE
            : p.kind === 'magma_vent'
              ? PROP_KIND_MAGMA
              : p.kind === 'wall_torch'
                ? PROP_KIND_TORCH
                : p.kind === 'brass_gear'
                  ? PROP_KIND_GEAR
                  : PROP_KIND_STEAM;
      const initFrame = this.resolvePropFrame(kindId, 0);
      const img = p.groundLayer
        ? this.addGroundSprite(p.x, p.y, initFrame, 0.92).setScale(p.scale)
        : this.addSortedSprite(p.x, p.y, initFrame, 0.88, p.scale);
      this.propSprites[i] = img;
      this.propX[i] = p.x;
      this.propY[i] = p.y;
      this.propKind[i] = kindId;
      this.propPhase[i] = i & 3;
    }

    // 6. Pre-allocate Static 48-Sprite Burst Particle Pool (ZERO mid-frame GC)
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const img = this.scene.add
        .image(-999, -999, LIVING_TILES_ATLAS_KEY, PARTICLE_FRAMES[0])
        .setOrigin(0.5, 0.5)
        .setVisible(false)
        .setDepth(10);
      this.ownedSceneSprites.push(img);
      this.particleSprites.push(img);
    }

    // 7. Pre-allocate Static 20-Sprite Concentric Step-Ripple Pool (Ground Layer)
    for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
      const img = this.addGroundSprite(-999, -999, RIPPLE_FRAMES[0], 0);
      img.setVisible(false);
      this.rippleSprites.push(img);
      this.rLastFrame[i] = -1;
    }

    // 8. Pre-allocate Lightweight Biome Screen Effects (Wind Gusts, Blowing Leaves, Snow, Embers, Starlight)
    this.buildScreenAtmospherePool();
  }

  private buildScreenAtmospherePool(): void {
    const tex = this.scene.textures.get(LIVING_TILES_ATLAS_KEY);
    if (!tex || !tex.has('wind_streak_0')) return;

    const isDojo = this.layout.mapId === 'dojo_interior';
    const b = this.layout.biomeId;
    const kinds: number[] = isDojo
      ? [ATM_POLLEN, ATM_POLLEN, ATM_POLLEN, ATM_POLLEN]
      : b === 'HomeRowMeadows'
        ? [
            ATM_WIND, ATM_WIND, ATM_WIND, ATM_WIND,
            ATM_LEAF, ATM_LEAF, ATM_LEAF, ATM_LEAF, ATM_LEAF,
            ATM_POLLEN, ATM_POLLEN, ATM_POLLEN, ATM_POLLEN,
            ATM_BUTTERFLY_GOLD, ATM_BUTTERFLY_BLUE,
          ]
        : b === 'CanopyReach'
          ? [
              ATM_WIND, ATM_WIND, ATM_WIND, ATM_WIND, ATM_WIND,
              ATM_LEAF, ATM_LEAF, ATM_LEAF, ATM_LEAF, ATM_LEAF, ATM_LEAF, ATM_LEAF,
              ATM_BUTTERFLY_BLUE, ATM_BUTTERFLY_GOLD, ATM_POLLEN,
            ]
          : b === 'SunkenCaverns'
            ? [
                ATM_FIREFLY, ATM_FIREFLY, ATM_FIREFLY, ATM_FIREFLY, ATM_FIREFLY, ATM_FIREFLY, ATM_FIREFLY, ATM_FIREFLY,
                ATM_EMBER, ATM_EMBER, ATM_EMBER, ATM_EMBER, ATM_EMBER, ATM_EMBER,
              ]
            : b === 'TwinPeakCitadel'
              ? [
                  ATM_SNOW, ATM_SNOW, ATM_SNOW, ATM_SNOW, ATM_SNOW, ATM_SNOW, ATM_SNOW, ATM_SNOW, ATM_SNOW, ATM_SNOW,
                  ATM_WIND, ATM_WIND, ATM_WIND, ATM_WIND,
                ]
              : b === 'ClockworkFoundry'
                ? [
                    ATM_EMBER, ATM_EMBER, ATM_EMBER, ATM_EMBER, ATM_EMBER, ATM_EMBER, ATM_EMBER, ATM_EMBER,
                    ATM_SMOKE, ATM_SMOKE, ATM_SMOKE, ATM_SMOKE, ATM_SMOKE, ATM_SMOKE,
                  ]
                : [
                    ATM_STAR, ATM_STAR, ATM_STAR, ATM_STAR, ATM_STAR, ATM_STAR, ATM_STAR, ATM_STAR,
                    ATM_FIREFLY, ATM_FIREFLY, ATM_FIREFLY, ATM_FIREFLY, ATM_WIND, ATM_WIND,
                  ];

    this.atmosCount = Math.min(ATMOS_POOL_SIZE, kinds.length);
    for (let i = 0; i < this.atmosCount; i++) {
      const k = kinds[i];
      const r1 = this.nextRand();
      const r2 = this.nextRand();
      this.aKind[i] = k;
      this.aPhase[i] = r1 * Math.PI * 2;
      this.aLastFrame[i] = -1;

      const scale =
        k === ATM_WIND
          ? 1.15 + r1 * 0.55
          : k === ATM_LEAF
            ? 0.78 + r1 * 0.32
            : k === ATM_POLLEN
              ? 0.5 + r1 * 0.28
              : k === ATM_SNOW
                ? 0.65 + r1 * 0.45
                : k === ATM_SMOKE
                  ? 0.72 + r1 * 0.42
                  : 0.78 + r1 * 0.25;

      const alpha =
        k === ATM_WIND
          ? 0.36
          : k === ATM_SMOKE
            ? 0.38
            : k === ATM_POLLEN
              ? 0.72
              : k === ATM_SNOW
                ? 0.85
                : 0.92;
      this.aAlpha[i] = alpha;

      if (k === ATM_WIND) {
        this.aVx[i] = 105 + r1 * 65;
        this.aVy[i] = 22 + r2 * 16;
      } else if (k === ATM_LEAF) {
        this.aVx[i] = 44 + r1 * 34;
        this.aVy[i] = 20 + r2 * 18;
      } else if (k === ATM_SNOW) {
        this.aVx[i] = -24 - r1 * 22;
        this.aVy[i] = 34 + r2 * 24;
      } else if (k === ATM_EMBER) {
        this.aVx[i] = (r1 - 0.5) * 20;
        this.aVy[i] = -22 - r2 * 24;
      } else if (k === ATM_SMOKE) {
        this.aVx[i] = 12 + r1 * 12;
        this.aVy[i] = -18 - r2 * 16;
      } else if (k === ATM_BUTTERFLY_GOLD || k === ATM_BUTTERFLY_BLUE) {
        this.aVx[i] = (r1 > 0.5 ? 1 : -1) * (22 + r2 * 18);
        this.aVy[i] = (r2 - 0.5) * 14;
      } else if (k === ATM_STAR || k === ATM_FIREFLY) {
        this.aVx[i] = (r1 - 0.5) * 16;
        this.aVy[i] = -8 - r2 * 12;
      } else {
        this.aVx[i] = 18 + r1 * 16;
        this.aVy[i] = 4 + (r2 - 0.5) * 10;
      }

      const img = this.scene.add
        .image(-999, -999, LIVING_TILES_ATLAS_KEY, ATMOS_FRAMES[k][0])
        .setOrigin(0.5, 0.5)
        .setScale(scale)
        .setAlpha(alpha)
        .setDepth(isDojo ? 760 : 1420);

      if (k === ATM_LEAF) {
        img.setTint(i % 3 === 0 ? 0xcbe86b : this.grassParticleTint);
      } else if (k === ATM_FIREFLY) {
        img.setTint(i % 2 === 0 ? 0x68e1d2 : 0xccb5fa);
      } else if (k === ATM_EMBER || k === ATM_STAR) {
        img.setBlendMode(Phaser.BlendModes.ADD);
      }
      this.ownedSceneSprites.push(img);
      this.atmosSprites.push(img);
    }
  }

  /**
   * Slices compact bottom-anchored grass/spore tufts straight out of the active painted
   * map image into a dedicated feathered offscreen texture (`gk_inplace_grass_<mapId>`),
   * leaving the main map texture (`ow_map_<mapId>`) 100% untouched!
   *
   * Also performs a fast (<0.5ms) 48px grid scan over the painted map image to detect
   * every walkable painted grass tuft (excluding dirt paths, water, bridges, fences & trees)
   * so EVERY tuft in tall-grass fields bends +/-11 deg & pops leaf particles underfoot while
   * remaining hidden (`0` GPU overdraw) when idle.
   */
  private bindInPlaceReactiveCrops(): void {
    if (!this.mapTextureKey) return;
    if (!this.scene.textures.exists(this.mapTextureKey)) return;

    const mapTex = this.scene.textures.get(this.mapTextureKey);
    if (!mapTex || mapTex.key === '__MISSING') return;
    const srcImg = mapTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement | null;
    const texW = (srcImg as { width?: number } | null)?.width ?? 0;
    const texH = (srcImg as { height?: number } | null)?.height ?? 0;
    if (!srcImg || texW < 64 || texH < 64) return;

    const scaleX = this.layout.worldWidth / texW;
    const scaleY = this.layout.worldHeight / texH;
    // Compact tuft crop (~44x38 world px) so bending +/-11 deg is clearly visible & organic on painted turf
    const cropW = Math.max(18, Math.round(44 / scaleX));
    const cropH = Math.max(18, Math.round(38 / scaleY));
    const dispW = cropW * scaleX;
    const dispH = cropH * scaleY;

    // 1. Merge authored reactiveTiles with 48px grid walkable grass tufts detected from the painted map!
    const mapId = this.layout.mapId;
    const isDojo = mapId === 'dojo_interior';
    if (!isDojo && !this.reactSpritesBoundToMap) {
      const colsGrid = Math.floor(this.layout.worldWidth / HASH_CELL_PX);
      const rowsGrid = Math.floor(this.layout.worldHeight / HASH_CELL_PX);
      const occupiedCells = new Set<number>();
      const mergedX: number[] = [];
      const mergedY: number[] = [];
      const mergedKind: number[] = [];

      // Keep all authored spore/grass spots first
      for (let i = 0; i < this.reactX.length; i++) {
        const cx = Math.max(0, Math.min(colsGrid - 1, Math.floor(this.reactX[i] / HASH_CELL_PX)));
        const cy = Math.max(0, Math.min(rowsGrid - 1, Math.floor(this.reactY[i] / HASH_CELL_PX)));
        const cellKey = cy * colsGrid + cx;
        if (!occupiedCells.has(cellKey)) {
          occupiedCells.add(cellKey);
          mergedX.push(this.reactX[i]);
          mergedY.push(this.reactY[i]);
          mergedKind.push(this.reactKind[i]);
        }
      }

      // Sample painted map at 48px cell centers using a tiny 1-pixel-per-tile canvas (~50x28 px)
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = colsGrid;
      sampleCanvas.height = rowsGrid;
      const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
      if (sCtx) {
        sCtx.drawImage(srcImg, 0, 0, colsGrid, rowsGrid);
        const rgba = sCtx.getImageData(0, 0, colsGrid, rowsGrid).data;
        const maxAutoTiles = 260;
        for (let gy = 1; gy < rowsGrid - 1 && mergedX.length < maxAutoTiles; gy++) {
          for (let gx = 1; gx < colsGrid - 1 && mergedX.length < maxAutoTiles; gx++) {
            const cellKey = gy * colsGrid + gx;
            if (occupiedCells.has(cellKey)) continue;
            const wx = gx * HASH_CELL_PX + HASH_CELL_PX * 0.5;
            const wy = gy * HASH_CELL_PX + HASH_CELL_PX * 0.72;
            if (!isMapPointWalkable(mapId, wx, wy, 6)) continue;

            const off = cellKey * 4;
            const r = rgba[off];
            const g = rgba[off + 1];
            const b = rgba[off + 2];
            // Lush painted grass / turf (distinctly greener than tan dirt paths, grey stone, brown bridges & blue water)
            const isGreenGrass = g >= 64 && g <= 190 && g - r >= 16 && g - b >= 18;
            if (isGreenGrass) {
              occupiedCells.add(cellKey);
              mergedX.push(wx);
              mergedY.push(wy);
              mergedKind.push(REACTIVE_KIND_GRASS);
            }
          }
        }
      }

      // Rebuild reactive arrays & 48px spatial hash with the complete dense grass set
      const nextCount = mergedX.length;
      for (let i = 0; i < this.reactSprites.length; i++) {
        this.reactSprites[i]?.destroy();
      }
      this.reactSprites = new Array(nextCount).fill(null);
      this.reactX = new Float32Array(nextCount);
      this.reactY = new Float32Array(nextCount);
      this.reactKind = new Uint8Array(nextCount);
      this.reactTimerMs = new Float32Array(nextCount);
      this.reactKickDir = new Int8Array(nextCount);
      this.reactCooldownMs = new Float32Array(nextCount);

      this.hashHead = new Int32Array(this.hashCols * this.hashRows).fill(-1);
      this.hashNext = new Int32Array(nextCount).fill(-1);

      for (let i = 0; i < nextCount; i++) {
        this.reactX[i] = mergedX[i];
        this.reactY[i] = mergedY[i];
        this.reactKind[i] = mergedKind[i];
        const cx = Math.max(0, Math.min(this.hashCols - 1, Math.floor(mergedX[i] / HASH_CELL_PX)));
        const cy = Math.max(0, Math.min(this.hashRows - 1, Math.floor(mergedY[i] / HASH_CELL_PX)));
        const cellIdx = cy * this.hashCols + cx;
        this.hashNext[i] = this.hashHead[cellIdx];
        this.hashHead[cellIdx] = i;
      }
    }

    const rCount = this.reactSprites.length;
    if (rCount === 0) return;

    const atlasKey = `gk_inplace_grass_${mapId}`;
    if (this.scene.textures.exists(atlasKey)) {
      const existingTex = this.scene.textures.get(atlasKey);
      if (!existingTex || !existingTex.has(`g_${rCount - 1}`)) {
        this.scene.textures.remove(atlasKey);
      }
    }

    if (!this.scene.textures.exists(atlasKey)) {
      const cols = Math.min(18, Math.max(1, Math.ceil(Math.sqrt(rCount))));
      const rows = Math.max(1, Math.ceil(rCount / cols));
      const canvas = document.createElement('canvas');
      canvas.width = cols * cropW;
      canvas.height = rows * cropH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const tileCanvas = document.createElement('canvas');
      tileCanvas.width = cropW;
      tileCanvas.height = cropH;
      const tCtx = tileCanvas.getContext('2d');
      if (!tCtx) return;

      for (let i = 0; i < rCount; i++) {
        const rx = this.reactX[i];
        const ry = this.reactY[i];
        const srcX = Math.max(0, Math.min(texW - cropW, Math.round(rx / scaleX - cropW * 0.5)));
        const srcY = Math.max(0, Math.min(texH - cropH, Math.round(ry / scaleY - cropH)));
        const dstX = (i % cols) * cropW;
        const dstY = Math.floor(i / cols) * cropH;

        tCtx.clearRect(0, 0, cropW, cropH);
        tCtx.globalCompositeOperation = 'source-over';
        tCtx.drawImage(srcImg, srcX, srcY, cropW, cropH, 0, 0, cropW, cropH);

        // Soft organic tuft mask (solid lower blades, feathered upper dome) so bending never shows boxy corners
        tCtx.globalCompositeOperation = 'destination-in';
        const grad = tCtx.createRadialGradient(
          cropW * 0.5,
          cropH * 0.72,
          cropW * 0.16,
          cropW * 0.5,
          cropH * 0.62,
          Math.max(cropW, cropH) * 0.56
        );
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.7, 'rgba(255,255,255,0.94)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        tCtx.fillStyle = grad;
        tCtx.fillRect(0, 0, cropW, cropH);

        ctx.drawImage(tileCanvas, dstX, dstY);
      }

      const cropTex = this.scene.textures.addCanvas(atlasKey, canvas);
      if (!cropTex) return;
      for (let i = 0; i < rCount; i++) {
        const dstX = (i % cols) * cropW;
        const dstY = Math.floor(i / cols) * cropH;
        cropTex.add(`g_${i}`, 0, dstX, dstY, cropW, cropH);
      }
    }

    this.cropAtlasKey = atlasKey;

    for (let i = 0; i < rCount; i++) {
      const rx = this.reactX[i];
      const ry = this.reactY[i];
      const srcX = Math.max(0, Math.min(texW - cropW, Math.round(rx / scaleX - cropW * 0.5)));
      const srcY = Math.max(0, Math.min(texH - cropH, Math.round(ry / scaleY - cropH)));
      const anchorX = Math.round((srcX + cropW * 0.5) * scaleX);
      const anchorY = Math.round((srcY + cropH) * scaleY);
      const frameName = `g_${i}`;

      const existing = this.reactSprites[i];
      if (existing) {
        existing
          .setTexture(atlasKey, frameName)
          .setPosition(anchorX, anchorY)
          .setDisplaySize(dispW, dispH)
          .setDepth(Math.round(ry));
      } else {
        const sp = this.scene.add
          .image(anchorX, anchorY, atlasKey, frameName)
          .setOrigin(0.5, 1.0)
          .setDisplaySize(dispW, dispH)
          .setDepth(Math.round(ry))
          .setVisible(false);
        this.ownedSceneSprites.push(sp);
        this.reactSprites[i] = sp;
      }
    }
    this.reactSpritesBoundToMap = true;
  }

  private resolvePropFrame(kindId: number, step: number): string {
    switch (kindId) {
      case PROP_KIND_LANTERN:
        return LANTERN_FRAMES[step & 1];
      case PROP_KIND_WEATHERVANE:
        return WEATHERVANE_FRAMES[step & 3];
      case PROP_KIND_MAGMA:
        return MAGMA_VENT_FRAMES[step & 3];
      case PROP_KIND_TORCH:
        return WALL_TORCH_FRAMES[step & 3];
      case PROP_KIND_GEAR:
        return BRASS_GEAR_FRAMES[step & 3];
      default:
        return STEAM_PUFF_FRAMES[step % 3];
    }
  }

  /** Fast deterministic PRNG (0..1) — zero Math.random jitter, zero allocations */
  private nextRand(): number {
    let x = this.rngState | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x;
    return ((x >>> 0) % 10000) * 0.0001;
  }

  private spawnBurstParticles(x: number, y: number, kickDir: number, isSpore: boolean): void {
    const count = (this.rngState & 1) === 0 ? 2 : 3;
    const baseDepth = Math.round(y) + 2;
    for (let n = 0; n < count; n++) {
      const slot = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;

      const wasActive = this.pActive[slot] === 1;
      this.pActive[slot] = 1;
      if (!wasActive) this.activeParticleCount++;

      const r1 = this.nextRand();
      const r2 = this.nextRand();
      const frameIdx = isSpore ? 2 : n === count - 1 ? 2 : n & 1;

      const sprite = this.particleSprites[slot];
      sprite.setFrame(PARTICLE_FRAMES[frameIdx]);
      if (isSpore) {
        sprite.setTint(n === 0 ? 0x68e1d2 : 0xccb5fa);
      } else {
        // Tint leaf/pollen particles to match the existing biome's grass tile palette
        sprite.setTint(frameIdx === 2 ? 0xf5eb9a : this.grassParticleTint);
      }

      const px = x + (r1 - 0.5) * 14;
      const py = y - 10 - r2 * 8;
      this.pX[slot] = px;
      this.pY[slot] = py;
      this.pVx[slot] = kickDir * (18 + r1 * 28) + (r2 - 0.5) * 16;
      this.pVy[slot] = -38 + r2 * 8;
      this.pAgeMs[slot] = 0;
      this.pDurMs[slot] = 300 + r1 * 80;
      this.pRot[slot] = (r1 - 0.5) * 0.8;
      this.pRotSpeed[slot] = kickDir * (2.6 + r2 * 3.4);

      sprite
        .setPosition(px, py)
        .setScale(frameIdx === 2 ? 0.56 : 0.7)
        .setRotation(this.pRot[slot])
        .setAlpha(1)
        .setDepth(baseDepth)
        .setVisible(true);
    }
  }

  private spawnStepRipple(x: number, y: number, astral: boolean): void {
    const slot = this.rippleCursor;
    this.rippleCursor = (this.rippleCursor + 1) % RIPPLE_POOL_SIZE;

    this.rActive[slot] = 1;
    this.rX[slot] = x;
    this.rY[slot] = y;
    this.rAgeMs[slot] = 0;
    this.rAstral[slot] = astral ? 1 : 0;
    this.rLastFrame[slot] = 0;

    const sprite = this.rippleSprites[slot];
    sprite
      .setFrame(astral ? RUNE_RIPPLE_FRAMES[0] : RIPPLE_FRAMES[0])
      .setPosition(x, y)
      .setScale(RIPPLE_START_SCALE)
      .setAlpha(0.92)
      .setVisible(true);

    this.stats.rippleCount++;
  }

  public update(
    timeMs: number,
    dtSec: number,
    entities: ReadonlyArray<LivingEntitySample>,
    cameraView: Phaser.Geom.Rectangle
  ): void {
    if (this.destroyed || !this.built) return;

    const dtMs = Math.min(64, Math.max(0, dtSec * 1000));
    const tSec = timeMs * 0.001;
    const minX = cameraView.x - CAMERA_CULL_PAD_PX;
    const maxX = cameraView.x + cameraView.width + CAMERA_CULL_PAD_PX;
    const minY = cameraView.y - CAMERA_CULL_PAD_PX;
    const maxY = cameraView.y + cameraView.height + CAMERA_CULL_PAD_PX;

    // ------------------------------------------------------------------
    // 1. Shared 6 FPS Water / Accent Step Clock (166ms per frame)
    // ------------------------------------------------------------------
    const waterStep = Math.floor(timeMs / WATER_FRAME_MS);
    if (this.lastWaterStep < 0) {
      this.lastWaterStep = waterStep;
    } else if (waterStep > this.lastWaterStep) {
      this.stats.waterFramesAdvanced += waterStep - this.lastWaterStep;
      this.lastWaterStep = waterStep;
    }
    const waterFrameIdx = waterStep & 3;
    this.stats.windWavePhase = (tSec * 5.0) % (Math.PI * 2);

    // ------------------------------------------------------------------
    // 2. Locate Player Position (Zero-GC loop) for Spatial SFX Gating
    // ------------------------------------------------------------------
    let hasPlayer = false;
    let playerX = 0;
    let playerY = 0;
    const entCount = entities.length;
    for (let e = 0; e < entCount; e++) {
      if (entities[e].isPlayer) {
        hasPlayer = true;
        playerX = entities[e].x;
        playerY = entities[e].y;
        break;
      }
    }

    // ------------------------------------------------------------------
    // 3. In-Place Water, Shore Foam, Bridge Foam & Ink Highlights (Culled)
    // ------------------------------------------------------------------
    let activeWater = 0;
    const wLen = this.waterSprites.length;
    for (let i = 0; i < wLen; i++) {
      const wx = this.waterX[i];
      const wy = this.waterY[i];
      const inView = wx >= minX && wx <= maxX && wy >= minY && wy <= maxY;
      if (!inView) {
        if (this.waterVis[i] === 1) {
          this.waterSprites[i].setVisible(false);
          this.waterVis[i] = 0;
        }
        continue;
      }
      activeWater++;
      if (this.waterVis[i] === 0) {
        this.waterSprites[i].setVisible(true);
        this.waterVis[i] = 1;
      }
      const fIdx = (waterFrameIdx + (i & 1)) & 3;
      if (this.waterLastFrame[i] !== fIdx) {
        this.waterLastFrame[i] = fIdx;
        const k = this.waterKind[i];
        const frameName =
          k === WATER_KIND_WATER
            ? WATER_FRAMES[fIdx]
            : k === WATER_KIND_SHORE
              ? SHORE_FOAM_FRAMES[fIdx]
              : k === WATER_KIND_BRIDGE
                ? BRIDGE_FOAM_FRAMES[fIdx]
                : INK_TIDE_FRAMES[fIdx];
        this.waterSprites[i].setFrame(frameName);
      }
    }
    this.stats.activeWaterTiles = activeWater;

    // ------------------------------------------------------------------
    // 4. O(1) Spatial-Hash Entity-Reactive Grass & Spore Impact Checks
    // ------------------------------------------------------------------
    const cols = this.hashCols;
    const rows = this.hashRows;
    for (let e = 0; e < entCount; e++) {
      const ent = entities[e];
      const speedSq = ent.vx * ent.vx + ent.vy * ent.vy;
      if (speedSq <= ENTITY_MIN_SPEED_SQ) continue;

      // 4a. Reactive grass & spore check within 3x3 neighbor cells of 48px hash
      const baseCx = Math.floor(ent.x / HASH_CELL_PX);
      const baseCy = Math.floor(ent.y / HASH_CELL_PX);
      const cMin = baseCx > 0 ? baseCx - 1 : 0;
      const cMax = baseCx + 1 < cols ? baseCx + 1 : cols - 1;
      const rMin = baseCy > 0 ? baseCy - 1 : 0;
      const rMax = baseCy + 1 < rows ? baseCy + 1 : rows - 1;

      for (let cy = rMin; cy <= rMax; cy++) {
        const rowOffset = cy * cols;
        for (let cx = cMin; cx <= cMax; cx++) {
          let idx = this.hashHead[rowOffset + cx];
          while (idx !== -1) {
            if (this.reactCooldownMs[idx] <= 0) {
              const dx = this.reactX[idx] - ent.x;
              const dy = this.reactY[idx] - ent.y;
              if (dx * dx + dy * dy <= REACTIVE_RADIUS_SQ) {
                const kickDir = ent.vx !== 0 ? (ent.vx > 0 ? 1 : -1) : dx >= 0 ? 1 : -1;
                const isSpore = this.reactKind[idx] === REACTIVE_KIND_SPORE;

                // 0ms Contact: show native cropped turf patch & kick +/-11 deg away from actor velocity
                this.reactTimerMs[idx] = 0.001;
                this.reactKickDir[idx] = kickDir;
                this.reactCooldownMs[idx] = RUSTLE_RETRIGGER_MS;

                const sp = this.reactSprites[idx];
                if (sp) {
                  sp.setVisible(true).setAngle(kickDir * 11);
                }

                this.stats.rustleCount++;
                if (
                  ent.isPlayer &&
                  isPointInWildEncounterZone(this.layout.mapId, this.reactX[idx], this.reactY[idx])
                ) {
                  this.playerRustledGrass = true;
                }
                this.spawnBurstParticles(this.reactX[idx], this.reactY[idx], kickDir, isSpore);

                // Audio SFX when within 220px of player with >=280ms cooldown
                if (timeMs - this.lastRustleSfxMs >= RUSTLE_SFX_COOLDOWN_MS) {
                  let withinRange = !hasPlayer;
                  if (hasPlayer) {
                    const pdx = this.reactX[idx] - playerX;
                    const pdy = this.reactY[idx] - playerY;
                    withinRange = pdx * pdx + pdy * pdy <= RUSTLE_SFX_RANGE_SQ;
                  }
                  if (withinRange) {
                    this.lastRustleSfxMs = timeMs;
                    void soundManager.playSfx(isSpore ? SFX_SPORE_PUFF : SFX_GRASS_RUSTLE, {
                      gain: 0.18,
                    });
                  }
                }
              }
            }
            idx = this.hashNext[idx];
          }
        }
      }

      // 4b. Concentric Step-Ripple check near shallow water banks & Inkwell Abyss floors
      const slot = e < MAX_TRACKED_ENTITIES ? e : MAX_TRACKED_ENTITIES - 1;
      if (timeMs >= this.entityRippleNextMs[slot]) {
        let triggered = false;
        let astral = this.isAbyssBiome;
        const zLen = this.zoneX.length;
        for (let z = 0; z < zLen; z++) {
          const dx = ent.x - this.zoneX[z];
          const dy = ent.y - this.zoneY[z];
          if (dx * dx + dy * dy <= this.zoneRadiusSq[z]) {
            triggered = true;
            astral = this.zoneAstral[z] === 1;
            break;
          }
        }
        if (triggered) {
          this.entityRippleNextMs[slot] = timeMs + RIPPLE_COOLDOWN_MS;
          this.spawnStepRipple(ent.x, ent.y, astral);

          if (timeMs - this.lastRippleSfxMs >= RIPPLE_COOLDOWN_MS) {
            let withinRange = !hasPlayer;
            if (hasPlayer) {
              const pdx = ent.x - playerX;
              const pdy = ent.y - playerY;
              withinRange = pdx * pdx + pdy * pdy <= RIPPLE_SFX_RANGE_SQ;
            }
            if (withinRange) {
              this.lastRippleSfxMs = timeMs;
              void soundManager.playSfx(SFX_WATER_RIPPLE, { gain: 0.15 });
            }
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // 5. Update ONLY Active Rustling Grass Patches (0->90->220->380ms Spring)
    //    Idle grass tiles remain hidden -> 0 GPU draw cost & 0 moving-grass clutter!
    // ------------------------------------------------------------------
    let activeGrass = 0;
    const rLen = this.reactSprites.length;
    for (let i = 0; i < rLen; i++) {
      if (this.reactCooldownMs[i] > 0) {
        const nextCd = this.reactCooldownMs[i] - dtMs;
        this.reactCooldownMs[i] = nextCd > 0 ? nextCd : 0;
      }

      const rx = this.reactX[i];
      const ry = this.reactY[i];
      const inView = rx >= minX && rx <= maxX && ry >= minY && ry <= maxY;
      if (inView) activeGrass++;

      const timer = this.reactTimerMs[i];
      if (timer <= 0) continue;

      const sp = this.reactSprites[i];
      const elapsed = timer + dtMs;
      if (elapsed >= RUSTLE_DURATION_MS || !inView) {
        this.reactTimerMs[i] = elapsed >= RUSTLE_DURATION_MS ? 0 : elapsed;
        if (sp) {
          sp.setAngle(0).setVisible(false);
        }
        continue;
      }

      this.reactTimerMs[i] = elapsed;
      if (!sp) continue;

      const dir = this.reactKickDir[i];
      if (elapsed <= 90) {
        // 0-90ms Burst hold at +/-11 deg
        sp.setAngle(dir * 11);
      } else if (elapsed <= 220) {
        // 90-220ms Drift: ease +/-11 deg -> 0 deg
        const u = (elapsed - 90) / 130;
        sp.setAngle(dir * 11 * (1 - u));
      } else if (elapsed <= 300) {
        // 220-300ms Elastic rebound overshoot: 0 -> -3 deg
        const u = (elapsed - 220) / 80;
        sp.setAngle(-dir * 3 * u);
      } else {
        // 300-380ms Settle: -3 deg -> 0 deg
        const u = (elapsed - 300) / 80;
        sp.setAngle(-dir * 3 * (1 - u));
      }
    }
    this.stats.activeGrassTiles = activeGrass;

    // ------------------------------------------------------------------
    // 6. Staggered Additive Glints Over Existing Keycap Stones (2.4s Pulse)
    // ------------------------------------------------------------------
    const cycleMs = timeMs % KEYCAP_CYCLE_MS;
    const kLen = this.keycapGlintSprites.length;
    for (let i = 0; i < kLen; i++) {
      const kx = this.keycapX[i];
      const ky = this.keycapY[i];
      const inView = kx >= minX && kx <= maxX && ky >= minY && ky <= maxY;
      if (!inView) {
        if (this.keycapVis[i] === 1) {
          this.keycapGlintSprites[i].setVisible(false);
          this.keycapVis[i] = 0;
          this.keycapLastGlint[i] = -1;
        }
        continue;
      }
      this.keycapVis[i] = 1;
      const local = cycleMs - this.keycapStaggerMs[i];
      const glintSp = this.keycapGlintSprites[i];
      if (local >= 0 && local < KEYCAP_GLINT_DURATION_MS) {
        const fIdx = local < 140 ? 0 : local < 280 ? 1 : 2;
        if (this.keycapLastGlint[i] !== fIdx) {
          this.keycapLastGlint[i] = fIdx;
          glintSp.setFrame(KEYCAP_GLINT_FRAMES[fIdx]);
        }
        const alpha = fIdx === 1 ? 0.72 : 0.48;
        glintSp.setAlpha(alpha).setVisible(true);
      } else if (this.keycapLastGlint[i] !== -1) {
        this.keycapLastGlint[i] = -1;
        glintSp.setVisible(false);
      }
    }

    // ------------------------------------------------------------------
    // 7. Native Culled Biome Accents (Lanterns, Gears, Torches, Magma, Steam)
    // ------------------------------------------------------------------
    const pLen = this.propSprites.length;
    for (let i = 0; i < pLen; i++) {
      const px = this.propX[i];
      const py = this.propY[i];
      const inView = px >= minX && px <= maxX && py >= minY && py <= maxY;
      if (!inView) {
        if (this.propVis[i] === 1) {
          this.propSprites[i].setVisible(false);
          this.propVis[i] = 0;
        }
        continue;
      }
      if (this.propVis[i] === 0) {
        this.propSprites[i].setVisible(true);
        this.propVis[i] = 1;
      }
      const k = this.propKind[i];
      const step =
        k === PROP_KIND_LANTERN || k === PROP_KIND_WEATHERVANE
          ? (waterStep >> 1) + this.propPhase[i]
          : waterStep + this.propPhase[i];
      const mod = k === PROP_KIND_LANTERN ? 2 : k === PROP_KIND_STEAM ? 3 : 4;
      const fIdx = step % mod;
      if (this.propLastFrame[i] !== fIdx) {
        this.propLastFrame[i] = fIdx;
        this.propSprites[i].setFrame(this.resolvePropFrame(k, fIdx));
      }
      if (k === PROP_KIND_LANTERN) {
        const pulse = 0.84 + Math.sin(tSec * 4.8 + this.propPhase[i] * 1.9) * 0.16;
        this.propSprites[i].setAlpha(pulse);
      }
    }

    // ------------------------------------------------------------------
    // 8. Pooled Burst Particle Physics (0-90ms Burst -> 90-220ms Drift -> 220-380ms Recycle)
    // ------------------------------------------------------------------
    if (this.activeParticleCount > 0) {
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        if (this.pActive[i] === 0) continue;
        const age = this.pAgeMs[i] + dtMs;
        if (age >= this.pDurMs[i]) {
          this.pActive[i] = 0;
          this.activeParticleCount--;
          this.particleSprites[i].setVisible(false);
          continue;
        }
        this.pAgeMs[i] = age;

        let vx = this.pVx[i];
        let vy = this.pVy[i];
        if (age <= 90) {
          vy += 288 * dtSec;
          vx *= 1 - 1.2 * dtSec;
        } else {
          vx += 22 * dtSec;
          vy += 120 * dtSec;
        }
        const nx = this.pX[i] + vx * dtSec;
        const ny = this.pY[i] + vy * dtSec;
        const rot = this.pRot[i] + this.pRotSpeed[i] * dtSec;
        this.pX[i] = nx;
        this.pY[i] = ny;
        this.pVx[i] = vx;
        this.pVy[i] = vy;
        this.pRot[i] = rot;

        const alpha = age < 90 ? 1.0 : age < 160 ? 0.75 : age < 230 ? 0.45 : 0.22;
        this.particleSprites[i].setPosition(nx, ny).setRotation(rot).setAlpha(alpha);
      }
    }
    this.stats.activeParticles = this.activeParticleCount;

    // ------------------------------------------------------------------
    // 9. Pooled Concentric Step-Ripples (12px -> 34px over 450ms)
    // ------------------------------------------------------------------
    for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
      if (this.rActive[i] === 0) continue;
      const age = this.rAgeMs[i] + dtMs;
      if (age >= RIPPLE_DURATION_MS) {
        this.rActive[i] = 0;
        this.rLastFrame[i] = -1;
        this.rippleSprites[i].setVisible(false);
        continue;
      }
      this.rAgeMs[i] = age;
      const u = age / RIPPLE_DURATION_MS;
      const fIdx = u < 0.34 ? 0 : u < 0.67 ? 1 : 2;
      const sp = this.rippleSprites[i];
      if (this.rLastFrame[i] !== fIdx) {
        this.rLastFrame[i] = fIdx;
        sp.setFrame(this.rAstral[i] === 1 ? RUNE_RIPPLE_FRAMES[fIdx] : RIPPLE_FRAMES[fIdx]);
      }
      const scale = RIPPLE_START_SCALE + (RIPPLE_END_SCALE - RIPPLE_START_SCALE) * u;
      sp.setScale(scale).setAlpha((1 - u) * 0.9);
    }

    // ------------------------------------------------------------------
    // 10. Lightweight Biome Screen Atmosphere (Wind Gusts, Blowing Leaves, Snow, Embers, Starlight)
    // ------------------------------------------------------------------
    const aLen = this.atmosCount;
    if (aLen > 0) {
      const pad = 64;
      const vLeft = cameraView.x - pad;
      const vTop = cameraView.y - pad;
      const vW = Math.max(320, cameraView.width + pad * 2);
      const vH = Math.max(240, cameraView.height + pad * 2);

      if (!this.atmosSeeded) {
        this.atmosSeeded = true;
        for (let i = 0; i < aLen; i++) {
          this.aX[i] = vLeft + this.nextRand() * vW;
          this.aY[i] = vTop + this.nextRand() * vH;
        }
      }

      // Organic breeze gust envelope (0.65..1.45x wind speed so gusts breathe naturally)
      const gust = 1.0 + 0.4 * Math.sin(tSec * 0.68) * Math.cos(tSec * 0.31);
      const fastStep = Math.floor(timeMs / 145);
      const slowStep = Math.floor(timeMs / 360);

      for (let i = 0; i < aLen; i++) {
        const k = this.aKind[i];
        const ph = this.aPhase[i];
        const windMult = k === ATM_WIND || k === ATM_LEAF || k === ATM_SNOW ? gust : 1;
        let x = this.aX[i] + this.aVx[i] * windMult * dtSec;
        let y = this.aY[i] + this.aVy[i] * windMult * dtSec;

        if (k === ATM_LEAF || k === ATM_SNOW) {
          x += Math.sin(tSec * 2.4 + ph) * 16 * dtSec;
          y += Math.cos(tSec * 1.9 + ph) * 10 * dtSec;
        } else if (k === ATM_BUTTERFLY_GOLD || k === ATM_BUTTERFLY_BLUE) {
          x += Math.cos(tSec * 1.7 + ph) * 14 * dtSec;
          y += Math.sin(tSec * 3.6 + ph) * 22 * dtSec;
        } else if (k === ATM_FIREFLY || k === ATM_STAR || k === ATM_POLLEN) {
          x += Math.sin(tSec * 1.5 + ph) * 10 * dtSec;
          y += Math.cos(tSec * 1.8 + ph) * 8 * dtSec;
        }

        if (x < vLeft) x += vW;
        else if (x > vLeft + vW) x -= vW;
        if (y < vTop) y += vH;
        else if (y > vTop + vH) y -= vH;

        this.aX[i] = x;
        this.aY[i] = y;

        const sp = this.atmosSprites[i];
        const fIdx =
          k === ATM_BUTTERFLY_GOLD || k === ATM_BUTTERFLY_BLUE
            ? (fastStep + i) & 1
            : (slowStep + i) & 1;
        if (this.aLastFrame[i] !== fIdx) {
          this.aLastFrame[i] = fIdx;
          sp.setFrame(ATMOS_FRAMES[k][fIdx]);
        }

        let alpha = this.aAlpha[i];
        if (k === ATM_WIND) {
          // Wind ribbons fade in gracefully during gusts & dissolve cleanly
          const wave = Math.max(0, Math.sin(tSec * 1.45 + ph));
          alpha *= wave * (0.55 + 0.45 * gust);
          sp.setRotation(0.2);
        } else if (k === ATM_LEAF) {
          sp.setRotation(Math.sin(tSec * 3.1 + ph) * 0.85);
        } else if (k === ATM_FIREFLY || k === ATM_STAR || k === ATM_EMBER) {
          alpha *= 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tSec * 3.1 + ph));
        }
        sp.setPosition(x, y).setAlpha(alpha);
      }
    }
  }

  public getStats(): LivingWorldStats {
    return this.stats;
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    if (this.loadListener && this.scene.load) {
      this.scene.load.off(`filecomplete-atlasjson-${LIVING_TILES_ATLAS_KEY}`, this.loadListener);
      this.loadListener = null;
    }

    for (let i = 0; i < this.ownedSceneSprites.length; i++) {
      this.ownedSceneSprites[i].destroy();
    }
    this.ownedSceneSprites.length = 0;

    for (let i = 0; i < this.ownedContainerSprites.length; i++) {
      this.ownedContainerSprites[i].destroy();
    }
    this.ownedContainerSprites.length = 0;

    this.reactSprites.length = 0;
    this.particleSprites.length = 0;
    this.rippleSprites.length = 0;
    this.atmosSprites.length = 0;
    this.atmosCount = 0;
    this.activeParticleCount = 0;
    this.playerRustledGrass = false;
    this.cropAtlasKey = null;
  }
}
