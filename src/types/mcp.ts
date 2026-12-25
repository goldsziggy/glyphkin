import type { AetherPool } from './aether';
import type { BiomeId, ElementType, MonsterDefinition } from './monster';
import type { MoveDefinition, WordPack } from './move';
import type { CustomExpeditionOptions, RunSnapshot } from './roguelike';
import type { ArchetypeTag, KeycapRelicDef, PassiveTraitDef } from './traits';
import type { BiomeSpawnEntry, CatchMode, KeyboardLayoutId, ModBundle, PlayerSettings } from './world';
import type { PlayerAppearanceState, TrainerGenderStyle } from './character';
import type { EconomyState, ZoneInfoSnapshot } from './economy';
import type { SubRouteId } from '../data/subRoutes';

export type GameScreen = 'title' | 'overworld' | 'trail' | 'battle' | 'capture';

export type MilestoneType =
  | 'battle_won'
  | 'monster_caught'
  | 'pristine_bond'
  | 'boss_defeated'
  | 'seal_earned'
  | 'trainer_defeated'
  | 'accuracy_95_streak'
  | 'act_cleared'
  | 'run_completed'
  | 'worthiness_rank_up'
  | 'stagger_break';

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
    inkBlotHp?: number;
    pristineBond: boolean;
  } | null;
  squad?: Array<{
    id: string;
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    inkBlotHp: number;
    pristineBond: boolean;
    isLead: boolean;
  }>;
  enemyMonster: {
    id: string;
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    isBoss: boolean;
    poiseCurrent?: number;
    poiseMax?: number;
    isStaggered?: boolean;
  } | null;
  enemies?: Array<{
    id: string;
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    isBoss: boolean;
    poiseCurrent: number;
    poiseMax: number;
    isStaggered: boolean;
  }>;
  aetherPool?: AetherPool;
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
  activeRun?: {
    runId: string;
    seed: number;
    actIndex: number;
    scribeClass: string;
    inkDrops: number;
    relicIds: string[];
    nodesCleared: number;
  } | null;
  settings: PlayerSettings;
  playerAppearance?: PlayerAppearanceState;
}

export interface ContentPackListing {
  wordPacks: WordPack[];
  monsters: MonsterDefinition[];
  moves: MoveDefinition[];
  biomes: Record<string, BiomeSpawnEntry[]>;
  traits: PassiveTraitDef[];
  relics: KeycapRelicDef[];
}

export interface PacingUpdate {
  cozyMode?: boolean;
  veteranMode?: boolean;
  adaptiveTempo?: boolean;
  tempoScale?: number;
  catchMode?: CatchMode;
  keyboardLayout?: KeyboardLayoutId;
  fingerGuideHints?: boolean;
}

export interface LexidexQueryFilter {
  region?: BiomeId;
  subRoute?: string;
  element?: ElementType;
  glyph?: string;
  archetypeTag?: ArchetypeTag;
  caughtOnly?: boolean;
  startersOnly?: boolean;
  bossesOnly?: boolean;
  mythicalsOnly?: boolean;
  search?: string;
}

export type LexidexQueryEntry = MonsterDefinition & {
  caught: boolean;
  pristine: boolean;
};

export interface LivingTileStats {
  activeWaterTiles: number;
  activeGrassTiles: number;
  windWavePhase: number;
  rustleCount: number;
  rippleCount: number;
  waterFramesAdvanced: number;
  activeParticles: number;
}

export interface StreamSubRouteResult {
  subRouteId: SubRouteId;
  residentMonsterAtlases: number;
  loadedIds: string[];
}

export interface CustomExpeditionRequest extends CustomExpeditionOptions {
  subRoutes?: string[];
}

export interface GlyphkinAPIInterface {
  state: {
    getSnapshot: () => GameSnapshot;
  };
  content: {
    listPacks: () => ContentPackListing;
    queryLexidex: (filter?: LexidexQueryFilter) => LexidexQueryEntry[];
    upsertWordPack: (packJson: WordPack) => Promise<WordPack>;
    upsertMonster: (
      monsterJson: Partial<MonsterDefinition> & { id: string; name: string }
    ) => Promise<MonsterDefinition>;
    upsertBiomeTable: (biomeId: string, spawns: BiomeSpawnEntry[]) => Promise<BiomeSpawnEntry[]>;
    upsertTrait: (traitJson: Partial<PassiveTraitDef> & { id: string; name: string }) => Promise<PassiveTraitDef>;
    upsertRelic: (relicJson: Partial<KeycapRelicDef> & { id: string; name: string }) => Promise<KeycapRelicDef>;
    exportModPack: () => Promise<ModBundle>;
    importModPack: (bundle: ModBundle | string) => Promise<ModBundle>;
  };
  world: {
    getLivingTileStats: () => LivingTileStats;
    getZoneInfo: () => ZoneInfoSnapshot;
    streamSubRoute: (subRouteId: SubRouteId) => Promise<StreamSubRouteResult>;
  };
  economy: {
    getBalance: () => EconomyState;
    buyItem: (itemId: string) => Promise<{ ok: boolean; reason?: string; remainingNibs: number; equippedPresetId?: string }>;
    useItem: (itemId: string, partyIndex?: number) => Promise<{ ok: boolean; message: string; remainingQty: number }>;
  };
  game: {
    setPacing: (opts: PacingUpdate) => Promise<PlayerSettings>;
  };
  dictionary: {
    queueNextWords: (words: string[]) => string[];
  };
  run: {
    startCustomExpedition: (opts?: CustomExpeditionRequest) => Promise<RunSnapshot>;
  };
  player: {
    setAppearance: (opts: {
      style?: TrainerGenderStyle;
      presetId?: string;
      playerName?: string;
    }) => Promise<PlayerAppearanceState>;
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
