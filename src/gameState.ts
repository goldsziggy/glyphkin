import type Phaser from 'phaser';
import {
  DEFAULT_PLAYER_APPEARANCE,
  createEmptyAetherPool,
  type CustomExpeditionOptions,
  type GameScreen,
  type GameSnapshot,
  type PlayerAppearanceState,
  type PlayerSaveData,
  type PlayerSettings,
  type RunSnapshot,
} from './types';
import { contentRegistry } from './data/registry';
import { createDefaultSettings, saveStore } from './storage/saveStore';

type SnapshotProvider = () => Partial<GameSnapshot>;
type PacingListener = (settings: PlayerSettings) => void;
type ContentListener = () => void;
type AppearanceListener = (appearance: PlayerAppearanceState) => void;
export type CustomExpeditionHandler = (
  opts: CustomExpeditionOptions,
  save: PlayerSaveData
) => Promise<RunSnapshot> | RunSnapshot;

class GameRuntime {
  screen: GameScreen = 'title';
  save: PlayerSaveData | null = null;
  game: Phaser.Game | null = null;
  private battleSnapshotProvider: SnapshotProvider | null = null;
  private customExpeditionHandler: CustomExpeditionHandler | null = null;
  private pacingListeners = new Set<PacingListener>();
  private contentListeners = new Set<ContentListener>();
  private appearanceListeners = new Set<AppearanceListener>();

  setGame(game: Phaser.Game | null): void {
    this.game = game;
  }

  setScreen(screen: GameScreen): void {
    this.screen = screen;
  }

  setSave(save: PlayerSaveData | null): void {
    this.save = save;
  }

  setBattleSnapshotProvider(provider: SnapshotProvider | null): void {
    this.battleSnapshotProvider = provider;
  }

  registerCustomExpeditionHandler(handler: CustomExpeditionHandler | null): void {
    this.customExpeditionHandler = handler;
  }

  hasCustomExpeditionHandler(): boolean {
    return this.customExpeditionHandler !== null;
  }

  async invokeCustomExpeditionHandler(
    opts: CustomExpeditionOptions,
    save: PlayerSaveData
  ): Promise<RunSnapshot | null> {
    if (!this.customExpeditionHandler) return null;
    return await this.customExpeditionHandler(opts, save);
  }

  /**
   * Transitions the active Phaser game cleanly to the target scene key if running.
   */
  launchScene(sceneKey: string, data?: Record<string, unknown>): boolean {
    const manager = this.game?.scene;
    if (!manager) return false;
    const target = manager.getScene(sceneKey);
    if (!target) return false;

    const activeScenes = manager.getScenes(true);
    for (const active of activeScenes) {
      const key = active.scene.key;
      if (key !== sceneKey && key !== 'BootScene') {
        manager.stop(key);
      }
    }
    manager.start(sceneKey, data);
    return true;
  }

  onPacingChanged(listener: PacingListener): () => void {
    this.pacingListeners.add(listener);
    return () => this.pacingListeners.delete(listener);
  }

  notifyPacingChanged(settings: PlayerSettings): void {
    for (const l of this.pacingListeners) {
      try {
        l(settings);
      } catch {
        // Isolate listener error
      }
    }
  }

  onContentUpdated(listener: ContentListener): () => void {
    this.contentListeners.add(listener);
    return () => this.contentListeners.delete(listener);
  }

  onAppearanceChanged(listener: AppearanceListener): () => void {
    this.appearanceListeners.add(listener);
    return () => this.appearanceListeners.delete(listener);
  }

  notifyAppearanceChanged(appearance: PlayerAppearanceState): void {
    for (const l of this.appearanceListeners) {
      try {
        l(appearance);
      } catch {
        // Isolate listener error
      }
    }
  }

  notifyContentUpdated(): void {
    for (const l of this.contentListeners) {
      try {
        l();
      } catch {
        // Isolate listener error
      }
    }
  }

  getSettings(): PlayerSettings {
    return this.save?.settings ?? createDefaultSettings();
  }

  getSnapshot(): GameSnapshot {
    const save = this.save ?? saveStore.getCachedSave();
    const run = save?.activeRunSnapshot ?? null;
    const partyList = run?.squad?.length ? run.squad : save?.party ?? [];
    const lead = partyList[0] ?? null;
    const leadDef = lead ? contentRegistry.getMonster(lead.monsterId) : null;

    const squad = partyList.map((member, idx) => {
      const def = contentRegistry.getMonster(member.monsterId);
      return {
        id: member.monsterId,
        name: def?.name ?? member.monsterId,
        level: member.level,
        hp: member.currentHp,
        maxHp: member.maxHp,
        inkBlotHp: member.inkBlotHp ?? 0,
        pristineBond: member.pristineBond,
        isLead: idx === 0,
      };
    });

    const base: GameSnapshot = {
      screen: this.screen,
      biome: run?.actMap?.biomeId ?? save?.playerPosition.biome ?? 'HomeRowMeadows',
      activeMonster: lead
        ? {
            id: lead.monsterId,
            name: leadDef?.name ?? lead.monsterId,
            level: lead.level,
            hp: lead.currentHp,
            maxHp: lead.maxHp,
            inkBlotHp: lead.inkBlotHp ?? 0,
            pristineBond: lead.pristineBond,
          }
        : null,
      squad,
      enemyMonster: null,
      enemies: [],
      aetherPool: createEmptyAetherPool(),
      flow: 0,
      visibleMoveWords: [],
      activeParryWord: null,
      captureWords: null,
      rollingWpm: save?.stats.rollingWpm ?? 25,
      weakKeys: { ...(save?.stats.weakKeys ?? {}) },
      queuedWords: contentRegistry.peekQueuedWords(),
      lexidexCaughtCount: save ? saveStore.getCaughtCount(save) : 0,
      lexidexTotal: Math.max(120, contentRegistry.listMonsters().length),
      homeRowSeal: Boolean(save?.flags.homeRowSeal),
      activeRun: run
        ? {
            runId: run.runId,
            seed: run.seed,
            actIndex: run.currentActIndex,
            scribeClass: run.scribeClass,
            inkDrops: run.inkDrops,
            relicIds: [...run.relicIds],
            nodesCleared: run.nodesCleared,
          }
        : null,
      settings: { ...(save?.settings ?? createDefaultSettings()) },
      playerAppearance: {
        ...(save?.playerAppearance ?? DEFAULT_PLAYER_APPEARANCE),
      },
    };

    if (this.battleSnapshotProvider) {
      return {
        ...base,
        ...this.battleSnapshotProvider(),
      };
    }
    return base;
  }
}

export const gameRuntime = new GameRuntime();
