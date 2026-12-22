import type Phaser from 'phaser';
import type {
  GameScreen,
  GameSnapshot,
  PlayerSaveData,
  PlayerSettings,
} from './types';
import { contentRegistry } from './data/registry';
import { createDefaultSettings, saveStore } from './storage/saveStore';

type SnapshotProvider = () => Partial<GameSnapshot>;
type PacingListener = (settings: PlayerSettings) => void;
type ContentListener = () => void;

class GameRuntime {
  screen: GameScreen = 'title';
  save: PlayerSaveData | null = null;
  game: Phaser.Game | null = null;
  private battleSnapshotProvider: SnapshotProvider | null = null;
  private pacingListeners = new Set<PacingListener>();
  private contentListeners = new Set<ContentListener>();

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
    const lead = save?.party[0] ?? null;
    const leadDef = lead ? contentRegistry.getMonster(lead.monsterId) : null;
    const base: GameSnapshot = {
      screen: this.screen,
      biome: save?.playerPosition.biome ?? 'HomeRowMeadows',
      activeMonster: lead
        ? {
            id: lead.monsterId,
            name: leadDef?.name ?? lead.monsterId,
            level: lead.level,
            hp: lead.currentHp,
            maxHp: lead.maxHp,
            pristineBond: lead.pristineBond,
          }
        : null,
      enemyMonster: null,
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
      settings: { ...(save?.settings ?? createDefaultSettings()) },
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
