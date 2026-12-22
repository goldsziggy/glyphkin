import type { BiomeId, MonsterDefinition, PartyMonster } from './monster';
import type { WordPack } from './move';

export type OverworldZoneId = 'dojo' | 'west_clearing' | 'east_trail' | 'boss_gate';

export interface BiomeSpawnEntry {
  monsterId: string;
  weight: number;
  minLevel: number;
  maxLevel: number;
  zone: 'west' | 'east' | 'boss';
}

export interface BiomeSpawnTable {
  biomeId: BiomeId;
  wordPackId: string;
  spawns: BiomeSpawnEntry[];
}

export interface LexidexEntryState {
  seen: boolean;
  caught: boolean;
  pristine: boolean;
  caughtCount: number;
}

export interface PlayerStats {
  battlesWon: number;
  battlesFought: number;
  rollingWpm: number;
  wpmHistory: number[];
  /** Error rate 0..1 per lowercase character */
  weakKeys: Record<string, number>;
  keyAttempts: Record<string, number>;
  keyErrors: Record<string, number>;
  accuracyStreak95: number;
  totalWordsTyped: number;
  cleanWordStreak: number;
}

export interface PlayerSettings {
  cozyMode: boolean;
  veteranMode: boolean;
  adaptiveTempo: boolean;
  tempoScale: number; // 0.5..2.0, default 1.0
  muted: boolean;
  masterVolume: number; // 0..1
}

export interface PlayerFlags {
  homeRowSeal: boolean;
  introSeen: boolean;
  tutorialSeen: boolean;
}

export interface PlayerSaveData {
  version: number;
  createdAt: number;
  updatedAt: number;
  playerName: string;
  starterId: string;
  party: PartyMonster[];
  box: PartyMonster[];
  lexidex: Record<string, LexidexEntryState>;
  stats: PlayerStats;
  flags: PlayerFlags;
  settings: PlayerSettings;
  playerPosition: {
    biome: BiomeId;
    x: number;
    y: number;
  };
}

export interface ModBundle {
  version: number;
  exportedAt?: number;
  wordPacks: Record<string, WordPack>;
  monsters: MonsterDefinition[];
  biomeTables: Record<string, BiomeSpawnEntry[]>;
}
