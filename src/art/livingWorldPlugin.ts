import Phaser from 'phaser';
import type { BiomeId } from '../types';
import { soundManager, type SfxId } from '../audio/soundManager';
import {
  LIVING_TILES_ATLAS_KEY,
  LIVING_TILES_IMAGE_PATH,
  LIVING_TILES_JSON_PATH,
  getLivingLayoutForMap,
  type KeycapLetterKey,
  type LivingMapLayout,
} from '../world/cc0OverworldTiles';

export interface LivingEntitySample {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isPlayer?: boolean;
}

export interface CityLivingAnchors {
  isTown?: boolean;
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

const GRASS_IDLE_FRAMES = ['grass_idle_0', 'grass_idle_1', 'grass_idle_2', 'grass_idle_3'] as const;
const SPORE_IDLE_FRAMES = ['spore_shroom_idle_0', 'spore_shroom_idle_1', 'spore_shroom_idle_2'] as const;
const FLOWER_FRAMES = ['flower_0', 'flower_1', 'flower_2', 'flower_3'] as const;
const CANOPY_LEAF_FRAMES = ['canopy_leaf_0', 'canopy_leaf_1', 'canopy_leaf_2'] as const;
const SERIF_BANNER_FRAMES = ['serif_banner_0', 'serif_banner_1', 'serif_banner_2', 'serif_banner_3'] as const;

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

// Ambient Wildlife & Atmosphere Frame Lookup Tables (Zero-GC)
const BUTTERFLY_GOLD_FRAMES = ['butterfly_gold_0', 'butterfly_gold_1'] as const;
const BUTTERFLY_BLUE_FRAMES = ['butterfly_blue_0', 'butterfly_blue_1'] as const;
const WIND_STREAK_FRAMES = ['wind_streak_0', 'wind_streak_1'] as const;
const SNOW_FLAKE_FRAMES = ['snow_flake_0', 'snow_flake_1'] as const;
const EMBER_MOTE_FRAMES = ['ember_mote_0', 'ember_mote_1'] as const;
const STAR_WISP_FRAMES = ['star_wisp_0', 'star_wisp_1'] as const;
const SMOKE_WISP_FRAMES = ['smoke_wisp_0', 'smoke_wisp_1'] as const;
const AMBIENT_LEAF_FRAMES = ['leaf_blade_0', 'leaf_blade_1'] as const;

const AMBIENT_POOL_SIZE = 28;
const AMB_KIND_BUTTERFLY_GOLD = 0;
const AMB_KIND_BUTTERFLY_BLUE = 1;
const AMB_KIND_WIND_STREAK = 2;
const AMB_KIND_POLLEN = 3;
const AMB_KIND_LEAF = 4;
const AMB_KIND_SNOW = 5;
const AMB_KIND_EMBER = 6;
const AMB_KIND_STAR = 7;
const AMB_KIND_SMOKE = 8;
const AMB_KIND_FIREFLY = 9;

const KEYCAP_FRAME_BY_KEY: Record<KeycapLetterKey, string> = {
  A: 'keycap_A',
  S: 'keycap_S',
  D: 'keycap_D',
  F: 'keycap_F',
  J: 'keycap_J',
  K: 'keycap_K',
  L: 'keycap_L',
  semi: 'keycap_semi',
};

// ============================================================================
// Tuning & Pool Constants
// ============================================================================
const HASH_CELL_PX = 48;
const CAMERA_CULL_PAD_PX = 76;
const WATER_FRAME_MS = 166; // 6 FPS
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
const RIPPLE_COOLDOWN_MS = 260;
const RIPPLE_SFX_RANGE_SQ = 240 * 240;
const RIPPLE_START_SCALE = 12 / 48; // 12px diameter from 48px ring frame
const RIPPLE_END_SCALE = 34 / 48;   // 34px diameter from 48px ring frame

const PARTICLE_POOL_SIZE = 64;
const RIPPLE_POOL_SIZE = 24;
const MAX_TRACKED_ENTITIES = 64;

const WATER_KIND_WATER = 0;
const WATER_KIND_SHORE = 1;
const WATER_KIND_BRIDGE = 2;
const WATER_KIND_INK = 3;

const REACTIVE_KIND_GRASS = 0;
const REACTIVE_KIND_SPORE = 1;

const SWAY_KIND_FLOWER = 0;
const SWAY_KIND_CANOPY = 1;
const SWAY_KIND_BANNER = 2;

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
 * Zero-GC Living Overworld Plugin
 *
 * Mounts animated CC0 & bespoke 48x48 water currents, bridge foam, entity-reactive
 * swaying tall grass & cavern spores, staggered Home-Row keycap glints, and
 * Regions 2-6 biome props directly into OverworldScene with O(1) spatial hashing,
 * camera-rect culling, and static sprite pools.
 */
export class LivingWorldPlugin {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container | null;
  private readonly layout: LivingMapLayout;
  private readonly cityAnchors: CityLivingAnchors | null;
  private readonly isAbyssBiome: boolean;

  private built = false;
  private destroyed = false;
  private loadListener: (() => void) | null = null;

  // Owned Phaser objects (tracked for clean destroy())
  private readonly ownedSceneSprites: Phaser.GameObjects.Image[] = [];
  private readonly ownedContainerSprites: Phaser.GameObjects.Image[] = [];

  // Water / Foam / Ink-Tide Tile Arrays
  private waterSprites: Phaser.GameObjects.Image[] = [];
  private waterX = new Float32Array(0);
  private waterY = new Float32Array(0);
  private waterKind = new Uint8Array(0);
  private waterLastFrame = new Int8Array(0);
  private waterVis = new Uint8Array(0);

  // Reactive Grass & Spore Tile Arrays
  private reactSprites: Phaser.GameObjects.Image[] = [];
  private reactX = new Float32Array(0);
  private reactY = new Float32Array(0);
  private reactTileX = new Int16Array(0);
  private reactTileY = new Int16Array(0);
  private reactKind = new Uint8Array(0);
  private reactVis = new Uint8Array(0);
  private reactLastFrame = new Int8Array(0); // -1 = parted/puff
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

  // Diagonal Wind-Wave Sway Tiles (flowers, canopy leaves, serif banners)
  private swaySprites: Phaser.GameObjects.Image[] = [];
  private swayX = new Float32Array(0);
  private swayY = new Float32Array(0);
  private swayTileX = new Int16Array(0);
  private swayTileY = new Int16Array(0);
  private swayKind = new Uint8Array(0);
  private swayVis = new Uint8Array(0);
  private swayLastFrame = new Int8Array(0);

  // Carved Home-Row Keycap Stepping Stones + Staggered Glint Overlays
  private keycapBaseSprites: Phaser.GameObjects.Image[] = [];
  private keycapGlintSprites: Phaser.GameObjects.Image[] = [];
  private keycapX = new Float32Array(0);
  private keycapY = new Float32Array(0);
  private keycapStaggerMs = new Float32Array(0);
  private keycapVis = new Uint8Array(0);
  private keycapLastGlint = new Int8Array(0);

  // Animated Regional Props (lanterns, weathervanes, magma vents, torches, gears, steam)
  private propSprites: Phaser.GameObjects.Image[] = [];
  private propX = new Float32Array(0);
  private propY = new Float32Array(0);
  private propKind = new Uint8Array(0);
  private propPhase = new Uint8Array(0);
  private propVis = new Uint8Array(0);
  private propLastFrame = new Int8Array(0);

  // Static Accent Tiles (cliffs, stairs, signposts, bridge planks)
  private staticSprites: Phaser.GameObjects.Image[] = [];
  private staticX = new Float32Array(0);
  private staticY = new Float32Array(0);
  private staticVis = new Uint8Array(0);

  // Static 64-Sprite Burst Particle Pool (grass blades, dandelion pollen, cavern spores)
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

  // Static 24-Sprite Step-Ripple Pool (water rings & astral rune rings)
  private readonly rippleSprites: Phaser.GameObjects.Image[] = [];
  private readonly rActive = new Uint8Array(RIPPLE_POOL_SIZE);
  private readonly rX = new Float32Array(RIPPLE_POOL_SIZE);
  private readonly rY = new Float32Array(RIPPLE_POOL_SIZE);
  private readonly rAgeMs = new Float32Array(RIPPLE_POOL_SIZE);
  private readonly rAstral = new Uint8Array(RIPPLE_POOL_SIZE);
  private readonly rLastFrame = new Int8Array(RIPPLE_POOL_SIZE);
  private rippleCursor = 0;

  // Static 28-Sprite Living-World Ambient Wildlife & Atmosphere Pool (Zero-GC)
  private readonly ambientSprites: Phaser.GameObjects.Image[] = [];
  private readonly ambX = new Float32Array(AMBIENT_POOL_SIZE);
  private readonly ambY = new Float32Array(AMBIENT_POOL_SIZE);
  private readonly ambVx = new Float32Array(AMBIENT_POOL_SIZE);
  private readonly ambVy = new Float32Array(AMBIENT_POOL_SIZE);
  private readonly ambPhase = new Float32Array(AMBIENT_POOL_SIZE);
  private readonly ambBaseAlpha = new Float32Array(AMBIENT_POOL_SIZE);
  private readonly ambKind = new Uint8Array(AMBIENT_POOL_SIZE);
  private readonly ambLastFrame = new Int8Array(AMBIENT_POOL_SIZE);
  private ambientActiveCount = 0;
  private ambientSeeded = false;

  // Per-entity ripple cooldowns (indexed by entity slot)
  private readonly entityRippleNextMs = new Float32Array(MAX_TRACKED_ENTITIES);

  // Shared Clocks, Audio Throttles & Deterministic LCG Seed
  private lastWaterStep = -1;
  private lastRustleSfxMs = -1000;
  private lastRippleSfxMs = -1000;
  private rngState = 0x517cc1b7;

  // Pre-allocated Telemetry Snapshot (zero allocations per getStats() if read-only)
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
    this.cityAnchors = cityAnchors ?? null;
    this.layout =
      mapId === 'dojo_interior'
        ? this.createDojoFountainLayout(biomeId)
        : getLivingLayoutForMap(mapId, biomeId);
    this.isAbyssBiome = biomeId === 'InkwellAbyss';

    if (this.hasAtlasReady()) {
      this.buildWorld();
    } else {
      this.deferBuildUntilAtlasLoads();
    }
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
    return Boolean(tex && tex.has('water_0') && tex.has('grass_idle_0'));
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
    originY = 0.85,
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

    // 1. Static Ground / Sorted Accents
    const sCount = L.staticAccents.length;
    this.staticSprites = new Array(sCount);
    this.staticX = new Float32Array(sCount);
    this.staticY = new Float32Array(sCount);
    this.staticVis = new Uint8Array(sCount);
    for (let i = 0; i < sCount; i++) {
      const a = L.staticAccents[i];
      // Avoid stamping a lone flat plank tile over hand-painted diagonal wooden bridges
      const effAlpha = a.frame === 'bridge_plank' ? 0 : a.alpha;
      const img = a.groundLayer
        ? this.addGroundSprite(a.x, a.y, a.frame, effAlpha)
        : this.addSortedSprite(a.x, a.y, a.frame, 0.88, 1);
      if (!a.groundLayer && effAlpha < 1) img.setAlpha(effAlpha);
      if (effAlpha <= 0) img.setVisible(false);
      this.staticSprites[i] = img;
      this.staticX[i] = a.x;
      this.staticY[i] = a.y;
      this.staticVis[i] = 1;
    }

    // 2. Water, Shore Foam, Bridge Foam & Abyssal Ink Tides (Ground Layer)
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
        kindId === WATER_KIND_WATER ? Math.min(0.82, Math.max(0.58, w.alpha)) : w.alpha
      );
      if (kindId === WATER_KIND_WATER || kindId === WATER_KIND_INK) {
        waterImg.setBlendMode(Phaser.BlendModes.SCREEN);
      }
      this.waterSprites[i] = waterImg;
      this.waterX[i] = w.x;
      this.waterY[i] = w.y;
      this.waterKind[i] = kindId;
    }

    // 3. Carved Home-Row Keycap Stepping Stones + Golden Glint Overlays (Ground Layer)
    const kCount = L.keycapStones.length;
    this.keycapBaseSprites = new Array(kCount);
    this.keycapGlintSprites = new Array(kCount);
    this.keycapX = new Float32Array(kCount);
    this.keycapY = new Float32Array(kCount);
    this.keycapStaggerMs = new Float32Array(kCount);
    this.keycapVis = new Uint8Array(kCount).fill(1);
    this.keycapLastGlint = new Int8Array(kCount).fill(-1);
    for (let i = 0; i < kCount; i++) {
      const k = L.keycapStones[i];
      const baseImg = this.addGroundSprite(k.x, k.y, KEYCAP_FRAME_BY_KEY[k.key], 0.96);
      const glintImg = this.addGroundSprite(k.x, k.y, KEYCAP_GLINT_FRAMES[0], 0);
      glintImg.setVisible(false);
      this.keycapBaseSprites[i] = baseImg;
      this.keycapGlintSprites[i] = glintImg;
      this.keycapX[i] = k.x;
      this.keycapY[i] = k.y;
      this.keycapStaggerMs[i] = k.staggerIndex * KEYCAP_STAGGER_MS;
    }

    // 4. Ripple Trigger Zones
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

    // 5. Entity-Reactive Tall Grass & Cavern Spores + 48px Spatial Hash
    const rCount = L.reactiveTiles.length;
    this.reactSprites = new Array(rCount);
    this.reactX = new Float32Array(rCount);
    this.reactY = new Float32Array(rCount);
    this.reactTileX = new Int16Array(rCount);
    this.reactTileY = new Int16Array(rCount);
    this.reactKind = new Uint8Array(rCount);
    this.reactVis = new Uint8Array(rCount).fill(1);
    this.reactLastFrame = new Int8Array(rCount).fill(-2);
    this.reactTimerMs = new Float32Array(rCount);
    this.reactKickDir = new Int8Array(rCount);
    this.reactCooldownMs = new Float32Array(rCount);

    this.hashCols = Math.max(1, Math.ceil(L.worldWidth / HASH_CELL_PX));
    this.hashRows = Math.max(1, Math.ceil(L.worldHeight / HASH_CELL_PX));
    this.hashHead = new Int32Array(this.hashCols * this.hashRows).fill(-1);
    this.hashNext = new Int32Array(rCount).fill(-1);

    const grassTintByBiome: Partial<Record<BiomeId, number>> = {
      HomeRowMeadows: 0xeaf7d8,
      CanopyReach: 0xc2f0be,
      TwinPeakCitadel: 0xb0d9cb,
      ClockworkFoundry: 0xc2d18a,
      SunkenCaverns: 0x9ce3d6,
      InkwellAbyss: 0xa4b8f5,
    };
    const grassTint = grassTintByBiome[L.biomeId];

    for (let i = 0; i < rCount; i++) {
      const t = L.reactiveTiles[i];
      const kindId = t.kind === 'spore' ? REACTIVE_KIND_SPORE : REACTIVE_KIND_GRASS;
      const initFrame = kindId === REACTIVE_KIND_SPORE ? SPORE_IDLE_FRAMES[0] : GRASS_IDLE_FRAMES[0];
      const organicScale = t.scale * (0.86 + ((i * 37) % 21) * 0.01);
      const sp = this.addSortedSprite(t.x, t.y, initFrame, 0.86, organicScale);
      if (kindId === REACTIVE_KIND_GRASS) {
        sp.setAlpha(0.92);
        if (grassTint !== undefined) sp.setTint(grassTint);
      } else {
        sp.setAlpha(0.88);
      }
      this.reactSprites[i] = sp;
      this.reactX[i] = t.x;
      this.reactY[i] = t.y;
      const cx = Math.max(0, Math.min(this.hashCols - 1, Math.floor(t.x / HASH_CELL_PX)));
      const cy = Math.max(0, Math.min(this.hashRows - 1, Math.floor(t.y / HASH_CELL_PX)));
      this.reactTileX[i] = cx;
      this.reactTileY[i] = cy;
      this.reactKind[i] = kindId;
      const cellIdx = cy * this.hashCols + cx;
      this.hashNext[i] = this.hashHead[cellIdx];
      this.hashHead[cellIdx] = i;
    }

    // 6. Diagonal Wind-Wave Sway Tiles (Delicate Wildflowers, Canopy Fronds, Banners)
    const allSway = L.swayTiles;
    const swCount = allSway.length;
    this.swaySprites = new Array(swCount);
    this.swayX = new Float32Array(swCount);
    this.swayY = new Float32Array(swCount);
    this.swayTileX = new Int16Array(swCount);
    this.swayTileY = new Int16Array(swCount);
    this.swayKind = new Uint8Array(swCount);
    this.swayVis = new Uint8Array(swCount).fill(1);
    this.swayLastFrame = new Int8Array(swCount).fill(-1);
    for (let i = 0; i < swCount; i++) {
      const s = allSway[i];
      const kindId =
        s.kind === 'flower'
          ? SWAY_KIND_FLOWER
          : s.kind === 'canopy_leaf'
            ? SWAY_KIND_CANOPY
            : SWAY_KIND_BANNER;
      const initFrame =
        kindId === SWAY_KIND_FLOWER
          ? FLOWER_FRAMES[0]
          : kindId === SWAY_KIND_CANOPY
            ? CANOPY_LEAF_FRAMES[0]
            : SERIF_BANNER_FRAMES[0];
      this.swaySprites[i] = this.addSortedSprite(s.x, s.y, initFrame, 0.85, s.scale);
      this.swayX[i] = s.x;
      this.swayY[i] = s.y;
      this.swayTileX[i] = Math.floor(s.x / HASH_CELL_PX);
      this.swayTileY[i] = Math.floor(s.y / HASH_CELL_PX);
      this.swayKind[i] = kindId;
    }

    // 7. Animated Regional & City Props (Subtle flickering lanterns, foundry steam)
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
        ? this.addGroundSprite(p.x, p.y, initFrame, 0.94).setScale(p.scale)
        : this.addSortedSprite(p.x, p.y, initFrame, 0.88, p.scale);
      this.propSprites[i] = img;
      this.propX[i] = p.x;
      this.propY[i] = p.y;
      this.propKind[i] = kindId;
      this.propPhase[i] = i & 3;
    }

    // 8. Pre-allocate Static 64-Sprite Burst Particle Pool (ZERO mid-frame GC)
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const img = this.scene.add
        .image(-999, -999, LIVING_TILES_ATLAS_KEY, PARTICLE_FRAMES[0])
        .setOrigin(0.5, 0.5)
        .setVisible(false)
        .setDepth(10);
      this.ownedSceneSprites.push(img);
      this.particleSprites.push(img);
    }

    // 9. Pre-allocate Static 24-Sprite Concentric Step-Ripple Pool (Ground Layer)
    for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
      const img = this.addGroundSprite(-999, -999, RIPPLE_FRAMES[0], 0);
      img.setVisible(false);
      this.rippleSprites.push(img);
      this.rLastFrame[i] = -1;
    }

    // 10. Pre-allocate Biome-Native Living Atmosphere Pool (Butterflies, Wind Streaks, Snow, Embers, Starlight)
    this.buildAmbientWildlifePool();
  }

  private buildAmbientWildlifePool(): void {
    const tex = this.scene.textures.get(LIVING_TILES_ATLAS_KEY);
    if (!tex || !tex.has('butterfly_gold_0')) {
      this.ambientActiveCount = 0;
      return;
    }
    const isDojo = this.layout.mapId === 'dojo_interior';
    const biome = this.layout.biomeId;
    const kinds: number[] = [];

    if (isDojo) {
      for (let i = 0; i < 8; i++) kinds.push(i % 2 === 0 ? AMB_KIND_POLLEN : AMB_KIND_FIREFLY);
    } else if (biome === 'HomeRowMeadows') {
      for (let i = 0; i < 5; i++) kinds.push(i % 2 === 0 ? AMB_KIND_BUTTERFLY_GOLD : AMB_KIND_BUTTERFLY_BLUE);
      for (let i = 0; i < 7; i++) kinds.push(AMB_KIND_WIND_STREAK);
      for (let i = 0; i < 8; i++) kinds.push(AMB_KIND_POLLEN);
      for (let i = 0; i < 4; i++) kinds.push(this.cityAnchors?.isTown ? AMB_KIND_SMOKE : AMB_KIND_LEAF);
    } else if (biome === 'CanopyReach') {
      for (let i = 0; i < 4; i++) kinds.push(i % 2 === 0 ? AMB_KIND_BUTTERFLY_BLUE : AMB_KIND_BUTTERFLY_GOLD);
      for (let i = 0; i < 12; i++) kinds.push(AMB_KIND_LEAF);
      for (let i = 0; i < 8; i++) kinds.push(AMB_KIND_WIND_STREAK);
    } else if (biome === 'SunkenCaverns') {
      for (let i = 0; i < 14; i++) kinds.push(AMB_KIND_FIREFLY);
      for (let i = 0; i < 10; i++) kinds.push(AMB_KIND_EMBER);
    } else if (biome === 'TwinPeakCitadel') {
      for (let i = 0; i < 20; i++) kinds.push(AMB_KIND_SNOW);
      for (let i = 0; i < 6; i++) kinds.push(AMB_KIND_WIND_STREAK);
    } else if (biome === 'ClockworkFoundry') {
      for (let i = 0; i < 12; i++) kinds.push(AMB_KIND_SMOKE);
      for (let i = 0; i < 14; i++) kinds.push(AMB_KIND_EMBER);
    } else {
      // InkwellAbyss
      for (let i = 0; i < 18; i++) kinds.push(AMB_KIND_STAR);
      for (let i = 0; i < 6; i++) kinds.push(AMB_KIND_FIREFLY);
    }

    this.ambientActiveCount = Math.min(AMBIENT_POOL_SIZE, kinds.length);
    for (let i = 0; i < this.ambientActiveCount; i++) {
      const k = kinds[i];
      this.ambKind[i] = k;
      this.ambPhase[i] = this.nextRand() * Math.PI * 2;
      this.ambLastFrame[i] = -1;

      const initFrame = this.resolveAmbientFrame(k, 0);
      const scale =
        k === AMB_KIND_WIND_STREAK
          ? 0.95 + this.nextRand() * 0.45
          : k === AMB_KIND_SMOKE
            ? 0.65 + this.nextRand() * 0.4
            : k === AMB_KIND_SNOW
              ? 0.55 + this.nextRand() * 0.45
              : k === AMB_KIND_POLLEN
                ? 0.48 + this.nextRand() * 0.25
                : 0.72 + this.nextRand() * 0.28;

      const baseAlpha =
        k === AMB_KIND_WIND_STREAK
          ? 0.34
          : k === AMB_KIND_SMOKE
            ? 0.38
            : k === AMB_KIND_POLLEN
              ? 0.68
              : k === AMB_KIND_SNOW
                ? 0.82
                : 0.9;
      this.ambBaseAlpha[i] = baseAlpha;

      // Velocity tailored to each organic atmospheric element
      if (k === AMB_KIND_BUTTERFLY_GOLD || k === AMB_KIND_BUTTERFLY_BLUE) {
        this.ambVx[i] = (this.nextRand() > 0.5 ? 1 : -1) * (18 + this.nextRand() * 18);
        this.ambVy[i] = (this.nextRand() - 0.5) * 14;
      } else if (k === AMB_KIND_WIND_STREAK) {
        this.ambVx[i] = 68 + this.nextRand() * 44;
        this.ambVy[i] = 16 + this.nextRand() * 12;
      } else if (k === AMB_KIND_LEAF) {
        this.ambVx[i] = 28 + this.nextRand() * 24;
        this.ambVy[i] = 18 + this.nextRand() * 16;
      } else if (k === AMB_KIND_SNOW) {
        this.ambVx[i] = -18 - this.nextRand() * 18;
        this.ambVy[i] = 28 + this.nextRand() * 22;
      } else if (k === AMB_KIND_EMBER) {
        this.ambVx[i] = (this.nextRand() - 0.5) * 16;
        this.ambVy[i] = -18 - this.nextRand() * 22;
      } else if (k === AMB_KIND_SMOKE) {
        this.ambVx[i] = 8 + this.nextRand() * 10;
        this.ambVy[i] = -14 - this.nextRand() * 14;
      } else if (k === AMB_KIND_STAR || k === AMB_KIND_FIREFLY) {
        this.ambVx[i] = (this.nextRand() - 0.5) * 14;
        this.ambVy[i] = -6 - this.nextRand() * 10;
      } else {
        // Sunlit pollen
        this.ambVx[i] = 12 + this.nextRand() * 14;
        this.ambVy[i] = -4 + this.nextRand() * 10;
      }

      const img = this.scene.add
        .image(-999, -999, LIVING_TILES_ATLAS_KEY, initFrame)
        .setOrigin(0.5, 0.5)
        .setScale(scale)
        .setAlpha(baseAlpha)
        .setDepth(isDojo ? 760 : 1420);

      if (k === AMB_KIND_FIREFLY) {
        img.setTint(i % 2 === 0 ? 0x68e1d2 : 0xccb5fa);
      } else if (k === AMB_KIND_EMBER || k === AMB_KIND_STAR) {
        img.setBlendMode(Phaser.BlendModes.ADD);
      }
      this.ownedSceneSprites.push(img);
      this.ambientSprites.push(img);
    }
  }

  private resolveAmbientFrame(kind: number, step: number): string {
    const f = step & 1;
    switch (kind) {
      case AMB_KIND_BUTTERFLY_GOLD:
        return BUTTERFLY_GOLD_FRAMES[f];
      case AMB_KIND_BUTTERFLY_BLUE:
        return BUTTERFLY_BLUE_FRAMES[f];
      case AMB_KIND_WIND_STREAK:
        return WIND_STREAK_FRAMES[f];
      case AMB_KIND_LEAF:
        return AMBIENT_LEAF_FRAMES[f];
      case AMB_KIND_SNOW:
        return SNOW_FLAKE_FRAMES[f];
      case AMB_KIND_EMBER:
        return EMBER_MOTE_FRAMES[f];
      case AMB_KIND_STAR:
      case AMB_KIND_FIREFLY:
        return STAR_WISP_FRAMES[f];
      case AMB_KIND_SMOKE:
        return SMOKE_WISP_FRAMES[f];
      default:
        return 'pollen_dot';
    }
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
      this.particleCursor = (this.particleCursor + 1) & (PARTICLE_POOL_SIZE - 1);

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
        sprite.clearTint();
      }

      const px = x + (r1 - 0.5) * 14;
      const py = y - 10 - r2 * 8;
      this.pX[slot] = px;
      this.pY[slot] = py;
      // Outward burst away from ankles + upward vy (-38 -> -12 px/s over 0..90ms)
      this.pVx[slot] = kickDir * (18 + r1 * 28) + (r2 - 0.5) * 16;
      this.pVy[slot] = -38 + r2 * 8;
      this.pAgeMs[slot] = 0;
      this.pDurMs[slot] = 300 + r1 * 80; // recycles cleanly inside 220..380ms window
      this.pRot[slot] = (r1 - 0.5) * 0.8;
      this.pRotSpeed[slot] = kickDir * (2.6 + r2 * 3.4);

      sprite
        .setPosition(px, py)
        .setScale(frameIdx === 2 ? 0.58 : 0.72)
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
    // 1. Shared 6 FPS Water / Prop Step Clock (166ms per frame)
    // ------------------------------------------------------------------
    const waterStep = Math.floor(timeMs / WATER_FRAME_MS);
    if (this.lastWaterStep < 0) {
      this.lastWaterStep = waterStep;
    } else if (waterStep > this.lastWaterStep) {
      this.stats.waterFramesAdvanced += waterStep - this.lastWaterStep;
      this.lastWaterStep = waterStep;
    }
    const waterFrameIdx = waterStep & 3;

    // ------------------------------------------------------------------
    // 2. Shared 5 FPS Travelling Diagonal Wind Wave Clock
    //    phi = t * 5.0 + (tileX * 0.35 + tileY * 0.2)
    // ------------------------------------------------------------------
    const windClock = tSec * 5.0;
    this.stats.windWavePhase = windClock % (Math.PI * 2);

    // ------------------------------------------------------------------
    // 3. Locate Player Position (Zero-GC loop) for Spatial SFX Gating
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
    // 4. Water, Shore Foam, Bridge Foam & Abyssal Ink Tides (Culled)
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
    // 5. O(1) Spatial-Hash Entity-Reactive Grass & Spore Impact Checks
    // ------------------------------------------------------------------
    const cols = this.hashCols;
    const rows = this.hashRows;
    for (let e = 0; e < entCount; e++) {
      const ent = entities[e];
      const speedSq = ent.vx * ent.vx + ent.vy * ent.vy;
      if (speedSq <= ENTITY_MIN_SPEED_SQ) continue;

      // 5a. Reactive grass & spore check within 3x3 neighbor cells of 48px hash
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

                // 0ms Impact: swap to parted tuft / puffed spore + kick +/-11 deg
                this.reactTimerMs[idx] = 0.001;
                this.reactKickDir[idx] = kickDir;
                this.reactCooldownMs[idx] = RUSTLE_RETRIGGER_MS;
                this.reactLastFrame[idx] = -1;

                const sp = this.reactSprites[idx];
                sp.setFrame(
                  isSpore
                    ? 'spore_shroom_puff'
                    : kickDir > 0
                      ? 'grass_parted_r'
                      : 'grass_parted_l'
                );
                sp.setAngle(kickDir * 11);

                this.stats.rustleCount++;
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

      // 5b. Concentric Step-Ripple check near shallow water banks & Inkwell Abyss floors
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
    // 6. Animate Reactive Grass & Spore Tiles (Wind Wave + 0->90->220->380ms Spring)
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
      const timer = this.reactTimerMs[i];

      if (!inView) {
        if (this.reactVis[i] === 1) {
          this.reactSprites[i].setVisible(false);
          this.reactVis[i] = 0;
        }
        if (timer > 0) {
          const nextT = timer + dtMs;
          this.reactTimerMs[i] = nextT >= RUSTLE_DURATION_MS ? 0 : nextT;
        }
        continue;
      }

      activeGrass++;
      const sp = this.reactSprites[i];
      if (this.reactVis[i] === 0) {
        sp.setVisible(true);
        this.reactVis[i] = 1;
      }

      if (timer > 0) {
        const elapsed = timer + dtMs;
        if (elapsed >= RUSTLE_DURATION_MS) {
          this.reactTimerMs[i] = 0;
          this.reactLastFrame[i] = -2;
          sp.setAngle(0);
        } else {
          this.reactTimerMs[i] = elapsed;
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
            // Restore idle silhouette partway into rebound
            if (this.reactLastFrame[i] === -1) {
              const isSpore = this.reactKind[i] === REACTIVE_KIND_SPORE;
              sp.setFrame(isSpore ? SPORE_IDLE_FRAMES[0] : GRASS_IDLE_FRAMES[0]);
              this.reactLastFrame[i] = 0;
            }
          } else {
            // 300-380ms Settle: -3 deg -> 0 deg
            const u = (elapsed - 300) / 80;
            sp.setAngle(-dir * 3 * (1 - u));
          }
          continue;
        }
      }

      // Idle 5 FPS Travelling Diagonal Wind Wave
      const phi = windClock + (this.reactTileX[i] * 0.35 + this.reactTileY[i] * 0.2);
      const isSpore = this.reactKind[i] === REACTIVE_KIND_SPORE;
      if (isSpore) {
        const fIdx = Math.floor(phi * 0.6) % 3;
        if (this.reactLastFrame[i] !== fIdx) {
          this.reactLastFrame[i] = fIdx;
          sp.setFrame(SPORE_IDLE_FRAMES[fIdx]);
        }
        sp.setAngle(0);
      } else {
        const fIdx = Math.floor(phi) & 3;
        if (this.reactLastFrame[i] !== fIdx) {
          this.reactLastFrame[i] = fIdx;
          sp.setFrame(GRASS_IDLE_FRAMES[fIdx]);
        }
        sp.setAngle(Math.sin(phi) * 3.4);
      }
    }
    this.stats.activeGrassTiles = activeGrass;

    // ------------------------------------------------------------------
    // 7. Diagonal Wind-Wave Sway Tiles (Flowers, Canopy Leaves, Banners)
    // ------------------------------------------------------------------
    const swLen = this.swaySprites.length;
    for (let i = 0; i < swLen; i++) {
      const sx = this.swayX[i];
      const sy = this.swayY[i];
      const inView = sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
      if (!inView) {
        if (this.swayVis[i] === 1) {
          this.swaySprites[i].setVisible(false);
          this.swayVis[i] = 0;
        }
        continue;
      }
      const sp = this.swaySprites[i];
      if (this.swayVis[i] === 0) {
        sp.setVisible(true);
        this.swayVis[i] = 1;
      }
      const phi = windClock + (this.swayTileX[i] * 0.35 + this.swayTileY[i] * 0.2);
      const k = this.swayKind[i];
      if (k === SWAY_KIND_CANOPY) {
        const fIdx = Math.floor(phi) % 3;
        if (this.swayLastFrame[i] !== fIdx) {
          this.swayLastFrame[i] = fIdx;
          sp.setFrame(CANOPY_LEAF_FRAMES[fIdx]);
        }
      } else if (k === SWAY_KIND_BANNER) {
        const fIdx = Math.floor(phi) & 3;
        if (this.swayLastFrame[i] !== fIdx) {
          this.swayLastFrame[i] = fIdx;
          sp.setFrame(SERIF_BANNER_FRAMES[fIdx]);
        }
        sp.setAngle(Math.sin(phi) * 2.4);
      } else {
        const fIdx = Math.floor(phi) & 3;
        if (this.swayLastFrame[i] !== fIdx) {
          this.swayLastFrame[i] = fIdx;
          sp.setFrame(FLOWER_FRAMES[fIdx]);
        }
      }
    }

    // ------------------------------------------------------------------
    // 8. Carved Keycap Stepping-Stone Glints (2.4s Staggered +300ms Pulse)
    // ------------------------------------------------------------------
    const cycleMs = timeMs % KEYCAP_CYCLE_MS;
    const kLen = this.keycapBaseSprites.length;
    for (let i = 0; i < kLen; i++) {
      const kx = this.keycapX[i];
      const ky = this.keycapY[i];
      const inView = kx >= minX && kx <= maxX && ky >= minY && ky <= maxY;
      if (!inView) {
        if (this.keycapVis[i] === 1) {
          this.keycapBaseSprites[i].setVisible(false);
          this.keycapGlintSprites[i].setVisible(false);
          this.keycapVis[i] = 0;
        }
        continue;
      }
      if (this.keycapVis[i] === 0) {
        this.keycapBaseSprites[i].setVisible(true);
        this.keycapVis[i] = 1;
      }
      const local = cycleMs - this.keycapStaggerMs[i];
      const glintSp = this.keycapGlintSprites[i];
      if (local >= 0 && local < KEYCAP_GLINT_DURATION_MS) {
        const fIdx = local < 140 ? 0 : local < 280 ? 1 : 2;
        if (this.keycapLastGlint[i] !== fIdx) {
          this.keycapLastGlint[i] = fIdx;
          glintSp.setFrame(KEYCAP_GLINT_FRAMES[fIdx]);
        }
        const alpha = fIdx === 1 ? 0.95 : 0.72;
        glintSp.setAlpha(alpha).setVisible(true);
      } else if (this.keycapLastGlint[i] !== -1) {
        this.keycapLastGlint[i] = -1;
        glintSp.setVisible(false);
      }
    }

    // ------------------------------------------------------------------
    // 9. Animated Regional Props (Lanterns, Gears, Magma, Torches, Vanes, Steam)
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
        k === PROP_KIND_LANTERN
          ? (waterStep >> 1) + this.propPhase[i]
          : k === PROP_KIND_WEATHERVANE
            ? (waterStep >> 1) + this.propPhase[i]
            : waterStep + this.propPhase[i];
      const mod = k === PROP_KIND_LANTERN ? 2 : k === PROP_KIND_STEAM ? 3 : 4;
      const fIdx = step % mod;
      if (this.propLastFrame[i] !== fIdx) {
        this.propLastFrame[i] = fIdx;
        this.propSprites[i].setFrame(this.resolvePropFrame(k, fIdx));
      }
      if (k === PROP_KIND_LANTERN) {
        // Warm town lantern glow flicker/pulse (zero allocations)
        const pulse = 0.84 + Math.sin(tSec * 4.8 + this.propPhase[i] * 1.9) * 0.16;
        this.propSprites[i].setAlpha(pulse);
      }
    }

    // ------------------------------------------------------------------
    // 10. Static Accent Culling
    // ------------------------------------------------------------------
    const sLen = this.staticSprites.length;
    for (let i = 0; i < sLen; i++) {
      const sx = this.staticX[i];
      const sy = this.staticY[i];
      const inView = sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
      if (inView !== (this.staticVis[i] === 1)) {
        this.staticSprites[i].setVisible(inView);
        this.staticVis[i] = inView ? 1 : 0;
      }
    }

    // ------------------------------------------------------------------
    // 11. Pooled Burst Particle Physics (0-90ms Burst -> 90-220ms Drift -> 220-380ms Recycle)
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

        // 0-90ms upward burst (-38 -> -12 px/s), 90-220ms breeze drift & gentle drop
        let vx = this.pVx[i];
        let vy = this.pVy[i];
        if (age <= 90) {
          vy += 288 * dtSec; // -38 -> ~-12 over 0.09s
          vx *= 1 - 1.2 * dtSec;
        } else {
          vx += 22 * dtSec; // diagonal breeze drift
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

        // Crisp retro step-fade (1.0 -> 0.72 -> 0.45 -> 0.22)
        const alpha = age < 90 ? 1.0 : age < 160 ? 0.75 : age < 230 ? 0.45 : 0.22;
        this.particleSprites[i].setPosition(nx, ny).setRotation(rot).setAlpha(alpha);
      }
    }
    this.stats.activeParticles = this.activeParticleCount;

    // ------------------------------------------------------------------
    // 12. Pooled Concentric Step-Ripples (12px -> 34px over 450ms)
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
    // 13. Zero-GC Biome-Native Ambient Wildlife & Atmosphere Loop
    // ------------------------------------------------------------------
    const ambCount = this.ambientActiveCount;
    if (ambCount > 0) {
      const pad = 72;
      const viewLeft = cameraView.x - pad;
      const viewTop = cameraView.y - pad;
      const viewW = Math.max(320, cameraView.width + pad * 2);
      const viewH = Math.max(240, cameraView.height + pad * 2);

      if (!this.ambientSeeded) {
        this.ambientSeeded = true;
        for (let i = 0; i < ambCount; i++) {
          this.ambX[i] = viewLeft + this.nextRand() * viewW;
          this.ambY[i] = viewTop + this.nextRand() * viewH;
        }
      }

      const flapStep = Math.floor(timeMs / 135);
      const slowStep = Math.floor(timeMs / 340);

      for (let i = 0; i < ambCount; i++) {
        const k = this.ambKind[i];
        const ph = this.ambPhase[i];
        let x = this.ambX[i] + this.ambVx[i] * dtSec;
        let y = this.ambY[i] + this.ambVy[i] * dtSec;

        if (k === AMB_KIND_BUTTERFLY_GOLD || k === AMB_KIND_BUTTERFLY_BLUE) {
          x += Math.cos(tSec * 1.6 + ph) * 12 * dtSec;
          y += Math.sin(tSec * 3.4 + ph) * 20 * dtSec;
        } else if (k === AMB_KIND_LEAF || k === AMB_KIND_SNOW) {
          x += Math.sin(tSec * 2.1 + ph) * 14 * dtSec;
        } else if (k === AMB_KIND_FIREFLY || k === AMB_KIND_POLLEN || k === AMB_KIND_STAR) {
          x += Math.sin(tSec * 1.4 + ph) * 9 * dtSec;
          y += Math.cos(tSec * 1.7 + ph) * 7 * dtSec;
        }

        // Seamless camera-viewport wrap (always rich & alive wherever the player walks!)
        if (x < viewLeft) x += viewW;
        else if (x > viewLeft + viewW) x -= viewW;
        if (y < viewTop) y += viewH;
        else if (y > viewTop + viewH) y -= viewH;

        this.ambX[i] = x;
        this.ambY[i] = y;

        const sp = this.ambientSprites[i];
        const fIdx =
          k === AMB_KIND_BUTTERFLY_GOLD || k === AMB_KIND_BUTTERFLY_BLUE
            ? (flapStep + i) & 1
            : (slowStep + i) & 1;
        if (this.ambLastFrame[i] !== fIdx) {
          this.ambLastFrame[i] = fIdx;
          sp.setFrame(this.resolveAmbientFrame(k, fIdx));
        }

        let alpha = this.ambBaseAlpha[i];
        if (k === AMB_KIND_FIREFLY || k === AMB_KIND_STAR || k === AMB_KIND_EMBER) {
          alpha *= 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * 3.2 + ph));
        } else if (k === AMB_KIND_WIND_STREAK) {
          alpha *= 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * 2.2 + ph));
        }
        sp.setPosition(x, y).setAlpha(alpha);
        if (k === AMB_KIND_LEAF) {
          sp.setRotation(Math.sin(tSec * 2.6 + ph) * 0.65);
        } else if (k === AMB_KIND_WIND_STREAK) {
          sp.setRotation(0.22);
        }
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

    this.particleSprites.length = 0;
    this.rippleSprites.length = 0;
    this.ambientSprites.length = 0;
    this.ambientActiveCount = 0;
    this.activeParticleCount = 0;
  }
}
