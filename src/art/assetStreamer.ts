import type Phaser from 'phaser';
import type { BiomeId } from '../types';
import {
  ARCHIPELAGO_MYTHICAL_IDS,
  BIOME_METADATA,
  BIOME_ORDER,
  ENDGAME_MYTHICAL_IDS,
} from '../data/biomes';
import {
  SUB_ROUTE_BY_ID,
  getSubRoutesForBiome,
  type SubRouteId,
} from '../data/subRoutes';
import { contentRegistry } from '../data/registry';
import { gameRuntime } from '../gameState';
import { soundManager, type MusicTrackId } from '../audio/soundManager';
import {
  ALL_OVERWORLD_MAP_PATHS,
  BIOME_OVERWORLD_MAP_PATHS,
  DOJO_INTERIOR_KEY,
  DOJO_INTERIOR_PATH,
  GYM_INTERIOR_KEY,
  GYM_INTERIOR_PATH,
  WORLD_ARCHIPELAGO_MAP_KEY,
  WORLD_ARCHIPELAGO_MAP_PATH,
  WORLD_REGION_MAP_KEY,
  WORLD_REGION_MAP_PATH,
  type OverworldMapId,
} from '../world/worldRegions';

export const CORE_STARTER_IDS: readonly string[] = [
  'gk_001',
  'gk_004',
  'gk_007',
  'gk_121',
  'gk_124',
];

export const MAX_RESIDENT_MONSTER_ATLASES = 24;

export const ACT1_CORE_MONSTER_IDS: readonly string[] = [
  'gk_010',
  'gk_011',
  'gk_012',
  'gk_013',
  'gk_014',
  'gk_015',
  'gk_016',
  'gk_017',
  'gk_018',
  'gk_019',
  'gk_022',
  'gk_025',
  'gk_106',
];

export const PROTECTED_SHARED_TEXTURES: ReadonlySet<string> = new Set([
  'bg_title_panorama',
  'bg_home_row_battle',
  'trail_home_row',
  'ow_map_HomeRowMeadows',
  'living_world_tiles',
  GYM_INTERIOR_KEY,
  DOJO_INTERIOR_KEY,
  WORLD_REGION_MAP_KEY,
  WORLD_ARCHIPELAGO_MAP_KEY,
  'elemental_fx',
  'aether_poise_fx',
]);

function isBaseMonsterTextureKey(key: string): boolean {
  if (!key || key.endsWith('_pristine')) return false;
  return /^gk_\d+$/.test(key) || /^mcp_/.test(key);
}

export class BiomeAssetStreamer {
  private loadedBiomes = new Set<BiomeId>();
  private prefetchingBiomes = new Set<BiomeId>();
  private loadedMonsters = new Set<string>();
  private missingAssetKeys = new Set<string>();
  private activeSubRouteId: SubRouteId | null = null;
  private sceneQueues = new WeakMap<Phaser.Scene, Promise<void>>();

  /**
   * Registers assets already loaded during BootScene.preload().
   */
  registerPreloaded(scene: Phaser.Scene, monsterIds: string[]): void {
    for (const id of monsterIds) {
      if (scene.textures.exists(id)) {
        this.loadedMonsters.add(id);
      }
    }
    const route1AIds = this.getSubRouteMonsterIds('1A');
    const allRoute1ALoaded =
      route1AIds.length > 0 && route1AIds.every((id) => scene.textures.exists(id));
    if (
      allRoute1ALoaded &&
      scene.textures.exists(BIOME_METADATA.HomeRowMeadows.battleBackdropKey) &&
      scene.textures.exists(BIOME_OVERWORLD_MAP_PATHS.HomeRowMeadows.key)
    ) {
      this.loadedBiomes.add('HomeRowMeadows');
      this.activeSubRouteId = '1A';
    }
  }

  isBiomeLoaded(biomeId: BiomeId): boolean {
    return this.loadedBiomes.has(biomeId);
  }

  getLoadedBiomes(): BiomeId[] {
    return Array.from(this.loadedBiomes);
  }

  getLoadedMonsterIds(): string[] {
    return Array.from(this.loadedMonsters);
  }

  getActiveSubRouteId(): SubRouteId | null {
    return this.activeSubRouteId;
  }

  /**
   * Counts resident base monster atlases currently occupying VRAM.
   * Runtime-remapped `<id>_pristine` canvases are evicted alongside their base atlas.
   */
  getResidentMonsterAtlasCount(scene?: Phaser.Scene): number {
    if (scene?.textures) {
      const resident = new Set<string>();
      for (const key of scene.textures.getTextureKeys()) {
        if (key.endsWith('_pristine')) continue;
        if (isBaseMonsterTextureKey(key) || this.loadedMonsters.has(key)) {
          resident.add(key);
        }
      }
      return resident.size;
    }
    return this.loadedMonsters.size;
  }

  /**
   * Collects the 18 species needed for a single sub-route:
   * 16 wild Glyphkin + Alpha Warden + Scribe Ace.
   */
  getSubRouteMonsterIds(subRouteId: SubRouteId): string[] {
    const route = SUB_ROUTE_BY_ID[subRouteId];
    if (!route) return [];
    const ids = new Set<string>(route.wildIds);
    if (route.alphaWardenId) ids.add(route.alphaWardenId);
    if (route.scribeAceId) ids.add(route.scribeAceId);
    return Array.from(ids);
  }

  /**
   * Collects all species IDs needed for a biome: its wild spawns, Scribe Boss,
   * and Endgame Mythicals for InkwellAbyss.
   */
  getBiomeMonsterIds(biomeId: BiomeId): string[] {
    const ids = new Set<string>();
    const meta = BIOME_METADATA[biomeId];
    if (meta?.bossId) {
      ids.add(meta.bossId);
    }
    for (const entry of contentRegistry.getBiomeSpawns(biomeId)) {
      ids.add(entry.monsterId);
    }
    if (biomeId === 'InkwellAbyss') {
      for (const mythicId of ENDGAME_MYTHICAL_IDS) {
        if (!ARCHIPELAGO_MYTHICAL_IDS.includes(mythicId)) ids.add(mythicId);
      }
    } else if (biomeId === 'PrismaticSpire') {
      for (const mythicId of ARCHIPELAGO_MYTHICAL_IDS) {
        ids.add(mythicId);
      }
    }
    return Array.from(ids);
  }

  private collectActiveSquadIds(): Set<string> {
    const squadIds = new Set<string>();
    const save = gameRuntime.save;
    if (save) {
      for (const m of save.party) {
        if (m.monsterId) squadIds.add(m.monsterId);
      }
      if (save.activeRunSnapshot) {
        for (const m of save.activeRunSnapshot.squad) {
          if (m.monsterId) squadIds.add(m.monsterId);
        }
      }
    }
    return squadIds;
  }

  private detachSpritesUsingTexture(scene: Phaser.Scene, texKey: string): void {
    const visit = (list: Phaser.GameObjects.GameObject[] | undefined) => {
      if (!list) return;
      for (const obj of list) {
        const asContainer = obj as Phaser.GameObjects.Container;
        if (asContainer && Array.isArray(asContainer.list) && asContainer.list.length > 0) {
          visit(asContainer.list);
        }
        const texObj = obj as unknown as {
          texture?: { key?: string };
          setVisible?: (v: boolean) => void;
          setTexture?: (k: string) => void;
          active?: boolean;
        };
        if (texObj?.texture?.key === texKey) {
          texObj.setVisible?.(false);
          if (scene.textures.exists('__DEFAULT')) {
            texObj.setTexture?.('__DEFAULT');
          }
        }
      }
    };
    visit(scene?.children?.list);
  }

  private removeMonsterTexture(scene: Phaser.Scene, id: string): void {
    if (scene.textures.exists(id)) {
      this.detachSpritesUsingTexture(scene, id);
      scene.textures.remove(id);
    }
    const pristineKey = `${id}_pristine`;
    if (scene.textures.exists(pristineKey)) {
      this.detachSpritesUsingTexture(scene, pristineKey);
      scene.textures.remove(pristineKey);
    }
    this.loadedMonsters.delete(id);
  }

  /**
   * Evicts all monster atlases outside `protectedIds` before loading a new sub-route
   * so resident monster atlases in VRAM strictly remain `<= MAX_RESIDENT_MONSTER_ATLASES` (24).
   */
  private evictNonProtectedMonsters(
    scene: Phaser.Scene,
    protectedIds: ReadonlySet<string>,
    incomingIds: readonly string[]
  ): void {
    if (!scene?.textures) return;

    const residentKeys = new Set<string>(this.loadedMonsters);
    for (const key of scene.textures.getTextureKeys()) {
      if (isBaseMonsterTextureKey(key)) {
        residentKeys.add(key);
      }
    }

    for (const id of residentKeys) {
      if (!protectedIds.has(id)) {
        this.removeMonsterTexture(scene, id);
      }
    }

    // Hard cap guard: ensure (remaining resident + incoming unloaded) <= MAX_RESIDENT_MONSTER_ATLASES
    const squadIds = this.collectActiveSquadIds();
    const incomingSet = new Set(incomingIds);
    const remainingResident = Array.from(this.loadedMonsters).filter((id) =>
      scene.textures.exists(id)
    );
    const unloadedIncomingCount = incomingIds.filter(
      (id) => !scene.textures.exists(id) && !this.missingAssetKeys.has(id)
    ).length;

    let overflow = remainingResident.length + unloadedIncomingCount - MAX_RESIDENT_MONSTER_ATLASES;
    if (overflow > 0) {
      for (const id of remainingResident) {
        if (overflow <= 0) break;
        if (squadIds.has(id) || incomingSet.has(id)) continue;
        this.removeMonsterTexture(scene, id);
        overflow--;
      }
    }
  }

  /**
   * Serializes Phaser Loader batches on a given scene so concurrent calls
   * never collide or lose completion events, and missing files never throw.
   */
  private enqueueSceneLoad(
    scene: Phaser.Scene,
    queueFiles: () => number,
    onProgress?: (progress: number) => void
  ): Promise<void> {
    const prev = this.sceneQueues.get(scene) ?? Promise.resolve();
    const next = prev
      .catch(() => undefined)
      .then(
        () =>
          new Promise<void>((resolve) => {
            if (!scene?.load || !scene?.textures || !scene?.sys) {
              onProgress?.(1);
              resolve();
              return;
            }

            const runBatch = () => {
              if (!scene?.load || !scene?.textures || !scene?.sys) {
                onProgress?.(1);
                resolve();
                return;
              }
              if (scene.load.isLoading()) {
                scene.load.once('complete', () => {
                  setTimeout(runBatch, 0);
                });
                return;
              }

              const queuedKeys = new Set<string>();
              const onFileAdd = (file: Phaser.Loader.File) => {
                if (file?.key) queuedKeys.add(file.key);
              };

              scene.load.on('addfile', onFileAdd);
              let queuedCount = 0;
              try {
                queuedCount = queueFiles();
              } finally {
                scene.load.off('addfile', onFileAdd);
              }

              if (queuedCount <= 0) {
                onProgress?.(1);
                resolve();
                return;
              }

              const onProgressEvt = (value: number) => {
                onProgress?.(Math.max(0, Math.min(1, value)));
              };

              const onLoadError = (file: Phaser.Loader.File) => {
                // Never permanently blacklist overworld map textures so transient glitches always recover
                if (
                  file?.key &&
                  !file.key.startsWith('ow_map_') &&
                  (queuedKeys.size === 0 || queuedKeys.has(file.key))
                ) {
                  this.missingAssetKeys.add(file.key);
                }
              };

              const onComplete = () => {
                scene.load.off('progress', onProgressEvt);
                scene.load.off('loaderror', onLoadError);
                onProgress?.(1);
                resolve();
              };

              scene.load.on('progress', onProgressEvt);
              scene.load.on('loaderror', onLoadError);
              scene.load.once('complete', onComplete);
              scene.load.start();
            };

            runBatch();
          })
      );

    this.sceneQueues.set(scene, next);
    return next;
  }

  /**
   * Loads any unloaded `<id>.webp` + `<id>.json` monster atlases asynchronously
   * using Phaser's scene loader. Pristine textures are remapped at runtime via
   * `ensurePristineAtlasTexture` (< 1.5ms) with zero `_pristine.webp` fetches.
   */
  async ensureMonsterAtlasesLoaded(
    scene: Phaser.Scene,
    monsterIds: string[],
    onProgress?: (progress: number) => void
  ): Promise<void> {
    const uniqueIds = Array.from(new Set(monsterIds.filter((id) => typeof id === 'string' && id.length > 0)));
    if (uniqueIds.length === 0) {
      onProgress?.(1);
      return;
    }

    await this.enqueueSceneLoad(
      scene,
      () => {
        let queued = 0;
        for (const id of uniqueIds) {
          const def = contentRegistry.getMonster(id);
          // Custom MCP monsters with spriteUrl are hot-registered via canvas, not static atlas files
          if (def?.spriteUrl) continue;

          if (!scene.textures.exists(id) && !this.missingAssetKeys.has(id)) {
            scene.load.atlas(id, `./assets/monsters/${id}.webp`, `./assets/monsters/${id}.json`);
            queued++;
          }
        }
        return queued;
      },
      onProgress
    );

    for (const id of uniqueIds) {
      if (scene.textures.exists(id)) {
        this.loadedMonsters.add(id);
      }
    }
  }

  /**
   * Streams a specific overworld Town or Wilderness Route illustrated map WebP on demand.
   */
  async ensureWorldMapLoaded(
    scene: Phaser.Scene,
    mapId: OverworldMapId,
    onProgress?: (p: number) => void
  ): Promise<void> {
    const entry = ALL_OVERWORLD_MAP_PATHS[mapId];
    if (!entry) {
      onProgress?.(1);
      return;
    }
    await this.enqueueSceneLoad(
      scene,
      () => {
        if (!scene.textures.exists(entry.key)) {
          scene.load.image(entry.key, entry.path);
          return 1;
        }
        return 0;
      },
      onProgress
    );
  }

  /**
   * Streams shared walkable overworld interior maps (Scribe Master Gym & Scribe Dojo)
   * and the interactive 6-region Pokémon Town Map atlas on demand.
   */
  async ensureOverworldInteriorsLoaded(
    scene: Phaser.Scene,
    onProgress?: (p: number) => void
  ): Promise<void> {
    const assets: Array<{ key: string; path: string }> = [
      { key: GYM_INTERIOR_KEY, path: GYM_INTERIOR_PATH },
      { key: DOJO_INTERIOR_KEY, path: DOJO_INTERIOR_PATH },
      { key: WORLD_REGION_MAP_KEY, path: WORLD_REGION_MAP_PATH },
    ];

    await this.enqueueSceneLoad(
      scene,
      () => {
        let queued = 0;
        for (const asset of assets) {
          if (!scene.textures.exists(asset.key) && !this.missingAssetKeys.has(asset.key)) {
            scene.load.image(asset.key, asset.path);
            queued++;
          }
        }
        return queued;
      },
      onProgress
    );
  }

  /**
   * Sub-Route Lazy VRAM Streamer (v2.0):
   * Evicts non-protected monster textures (anything outside the active squad + current
   * sub-route's 16 wilds + Alpha Warden + Scribe Ace) BEFORE loading the new sub-route so
   * resident monster atlases in VRAM strictly stay <= MAX_RESIDENT_MONSTER_ATLASES (24).
   */
  async ensureSubRouteLoaded(
    scene: Phaser.Scene,
    subRouteId: SubRouteId,
    onProgress?: (p: number) => void
  ): Promise<void> {
    const route = SUB_ROUTE_BY_ID[subRouteId];
    if (!route) {
      onProgress?.(1);
      return;
    }

    const meta = BIOME_METADATA[route.biome];
    const owMap = BIOME_OVERWORLD_MAP_PATHS[route.biome];
    const monsterIds = this.getSubRouteMonsterIds(subRouteId);
    const protectedIds = new Set<string>([...this.collectActiveSquadIds(), ...monsterIds]);

    // Evict inactive sub-route monsters BEFORE queueing new atlases so VRAM stays <= 24
    this.evictNonProtectedMonsters(scene, protectedIds, monsterIds);

    await this.enqueueSceneLoad(
      scene,
      () => {
        let queued = 0;

        if (
          owMap &&
          !scene.textures.exists(owMap.key) &&
          !this.missingAssetKeys.has(owMap.key)
        ) {
          scene.load.image(owMap.key, owMap.path);
          queued++;
        }

        if (
          meta &&
          !scene.textures.exists(meta.battleBackdropKey) &&
          !this.missingAssetKeys.has(meta.battleBackdropKey)
        ) {
          scene.load.image(meta.battleBackdropKey, meta.battleBackdropPath);
          queued++;
        }

        if (
          meta &&
          meta.trailBackdropKey !== meta.battleBackdropKey &&
          !scene.textures.exists(meta.trailBackdropKey) &&
          !this.missingAssetKeys.has(meta.trailBackdropKey)
        ) {
          scene.load.image(meta.trailBackdropKey, meta.trailBackdropPath);
          queued++;
        }

        for (const id of monsterIds) {
          const def = contentRegistry.getMonster(id);
          if (def?.spriteUrl) continue;

          if (!scene.textures.exists(id) && !this.missingAssetKeys.has(id)) {
            scene.load.atlas(id, `./assets/monsters/${id}.webp`, `./assets/monsters/${id}.json`);
            queued++;
          }
        }

        return queued;
      },
      onProgress
    );

    for (const id of monsterIds) {
      if (scene.textures.exists(id)) {
        this.loadedMonsters.add(id);
      }
    }

    this.activeSubRouteId = subRouteId;
    this.loadedBiomes.clear();
    this.loadedBiomes.add(route.biome);

    // Non-blocking background prefetch of stereo biome exploration music & sub-route cries
    if (meta?.exploreMusicTrack) {
      soundManager.prefetchMusic(meta.exploreMusicTrack as MusicTrackId);
    }
    soundManager.prefetchCries(monsterIds);
  }

  /**
   * Loads a biome's active sub-route (defaulting to `<act>A` when no sub-route is specified),
   * honoring the `<= 24` resident monster atlas eviction cap.
   */
  async ensureBiomeLoaded(
    scene: Phaser.Scene,
    biomeId: BiomeId,
    onProgress?: (p: number) => void,
    subRouteId?: SubRouteId
  ): Promise<void> {
    const meta = BIOME_METADATA[biomeId];
    if (!meta) {
      onProgress?.(1);
      return;
    }

    const defaultSubRoute =
      (subRouteId && SUB_ROUTE_BY_ID[subRouteId]?.id) ||
      getSubRoutesForBiome(biomeId)[0]?.id ||
      (`${meta.actIndex}A` as SubRouteId);

    await this.ensureSubRouteLoaded(scene, defaultSubRoute, onProgress);
  }

  /**
   * Destroys unused biome backdrop & enemy atlas textures to keep RSS memory < 120 MB
   * and resident monster atlases <= 24.
   * Never unloads active squad, protected shared textures, or explicitly kept biomes/monsters.
   */
  unloadInactiveBiomes(
    scene: Phaser.Scene,
    keepBiomes: BiomeId[],
    keepMonsterIds: string[]
  ): void {
    if (!scene?.textures) return;

    const protectedBiomes = new Set<BiomeId>(['HomeRowMeadows', ...keepBiomes]);
    const protectedMonsters = new Set<string>([
      ...this.collectActiveSquadIds(),
      ...keepMonsterIds,
    ]);

    if (this.activeSubRouteId) {
      for (const id of this.getSubRouteMonsterIds(this.activeSubRouteId)) {
        protectedMonsters.add(id);
      }
    }

    // Protect backdrops belonging to kept biomes
    const protectedTextures = new Set<string>(PROTECTED_SHARED_TEXTURES);
    for (const keptBiome of protectedBiomes) {
      const meta = BIOME_METADATA[keptBiome];
      if (meta) {
        protectedTextures.add(meta.battleBackdropKey);
        protectedTextures.add(meta.trailBackdropKey);
      }
      const owMap = BIOME_OVERWORLD_MAP_PATHS[keptBiome];
      if (owMap) {
        protectedTextures.add(owMap.key);
      }
    }

    for (const biomeId of BIOME_ORDER) {
      if (protectedBiomes.has(biomeId)) continue;

      const meta = BIOME_METADATA[biomeId];
      if (meta) {
        if (!protectedTextures.has(meta.battleBackdropKey) && scene.textures.exists(meta.battleBackdropKey)) {
          scene.textures.remove(meta.battleBackdropKey);
        }
        if (!protectedTextures.has(meta.trailBackdropKey) && scene.textures.exists(meta.trailBackdropKey)) {
          scene.textures.remove(meta.trailBackdropKey);
        }
      }
      const owMap = BIOME_OVERWORLD_MAP_PATHS[biomeId];
      if (owMap && !protectedTextures.has(owMap.key) && scene.textures.exists(owMap.key)) {
        scene.textures.remove(owMap.key);
      }

      for (const id of this.getBiomeMonsterIds(biomeId)) {
        if (protectedMonsters.has(id)) continue;
        this.removeMonsterTexture(scene, id);
      }

      this.loadedBiomes.delete(biomeId);
    }
  }

  /**
   * Non-blocking background prefetch during Trail Map / Act transitions.
   */
  prefetchBiomeInBackground(scene: Phaser.Scene, biomeId: BiomeId): void {
    if (this.loadedBiomes.has(biomeId) || this.prefetchingBiomes.has(biomeId)) return;
    this.prefetchingBiomes.add(biomeId);

    const run = () => {
      void this.ensureBiomeLoaded(scene, biomeId)
        .catch(() => undefined)
        .finally(() => {
          this.prefetchingBiomes.delete(biomeId);
        });
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
        run,
        { timeout: 600 }
      );
    } else {
      setTimeout(run, 40);
    }
  }
}

export const assetStreamer = new BiomeAssetStreamer();

if (typeof window !== 'undefined') {
  (window as unknown as { __glyphkinAssetStreamer?: BiomeAssetStreamer }).__glyphkinAssetStreamer =
    assetStreamer;
}
