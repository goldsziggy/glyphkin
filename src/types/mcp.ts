import type { BiomeId, MonsterDefinition } from './monster';
import type { MoveDefinition, WordPack } from './move';
import type { BiomeSpawnEntry, ModBundle, PlayerSettings } from './world';

export type GameScreen = 'title' | 'overworld' | 'battle' | 'capture';

export type MilestoneType =
  | 'battle_won'
  | 'monster_caught'
  | 'pristine_bond'
  | 'boss_defeated'
  | 'accuracy_95_streak';

export interface MilestoneEvent {
  source: 'glyphkin';
  event: 'glyphkin:milestone';
  type: MilestoneType;
  timestamp: number;
  payload: Record<string, unknown>;
}

export interface GameSnapshot {
  screen: GameScreen;
  biome: BiomeId;
  activeMonster: {
    id: string;
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    pristineBond: boolean;
  } | null;
  enemyMonster: {
    id: string;
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    isBoss: boolean;
  } | null;
  flow: number; // 0..100
  visibleMoveWords: string[];
  activeParryWord: string | null;
  captureWords: string[] | null;
  rollingWpm: number;
  weakKeys: Record<string, number>;
  queuedWords: string[];
  lexidexCaughtCount: number;
  lexidexTotal: number;
  homeRowSeal: boolean;
  settings: PlayerSettings;
}

export interface ContentPackListing {
  wordPacks: WordPack[];
  monsters: MonsterDefinition[];
  moves: MoveDefinition[];
  biomes: Record<string, BiomeSpawnEntry[]>;
}

export interface PacingUpdate {
  cozyMode?: boolean;
  veteranMode?: boolean;
  adaptiveTempo?: boolean;
  tempoScale?: number;
}

export interface GlyphkinAPIInterface {
  state: {
    getSnapshot: () => GameSnapshot;
  };
  content: {
    listPacks: () => ContentPackListing;
    upsertWordPack: (packJson: WordPack) => Promise<WordPack>;
    upsertMonster: (monsterJson: Partial<MonsterDefinition> & { id: string; name: string }) => Promise<MonsterDefinition>;
    upsertBiomeTable: (biomeId: string, spawns: BiomeSpawnEntry[]) => Promise<BiomeSpawnEntry[]>;
    exportModPack: () => Promise<ModBundle>;
    importModPack: (bundle: ModBundle | string) => Promise<ModBundle>;
  };
  game: {
    setPacing: (opts: PacingUpdate) => Promise<PlayerSettings>;
  };
  dictionary: {
    queueNextWords: (words: string[]) => string[];
  };
}

export interface GlyphkinHostInterface {
  onMilestone?: (event: MilestoneEvent) => void;
  listeners?: Array<(event: MilestoneEvent) => void>;
  emit?: (event: MilestoneEvent) => void;
}

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

declare global {
  interface Window {
    GlyphkinAPI?: GlyphkinAPIInterface;
    GlyphkinHost?: GlyphkinHostInterface;
  }
}
