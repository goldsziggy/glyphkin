import type { BiomeId, MonsterDefinition, PartyMonster } from './monster';
import type { WordPack } from './move';
import type {
  RunSnapshot,
  SanctuaryUpgradeState,
  WorthinessProgress,
} from './roguelike';
import type { KeycapRelicDef, PassiveTraitDef, ScribeClassId } from './traits';
import type { EarnedSealRecord, ScreenShakeLevel } from './trainer';
import type { PlayerAppearanceState } from './character';
import type { EconomyState } from './economy';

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
  staggersTriggered?: number;
  runsCompleted?: number;
}

/**
 * Soul-Binding Catch Modes:
 * - 'chance' (Default): Timed chant; completing words & perfects boost catch % (100% on 0-typo finish); typos or timer expiry still roll the accumulated % chance.
 * - 'relaxed': No countdown timer; finish all 3 chant words at your own pace for 100% catch (0 typos still grants Pristine Bond).
 * - 'hard': Timed chant requiring 0 typos; any typo or timer expiry immediately breaks the Soul-Binding ring.
 */
export type CatchMode = 'chance' | 'relaxed' | 'hard';

export type KeyboardLayoutId = 'qwerty' | 'azerty' | 'qwertz' | 'colemak' | 'dvorak';

export interface PlayerSettings {
  cozyMode: boolean;
  veteranMode: boolean;
  adaptiveTempo: boolean;
  /** When false (default), HP & fainted states persist between battles so Potions & Revives matter */
  autoHealAfterBattle?: boolean;
  /** Physical keyboard layout used for row-tier word selection & finger-posture hints (default 'qwerty') */
  keyboardLayout?: KeyboardLayoutId;
  /** Shows subtle finger-posture & row guidance pill after hesitation (>=1.6s) or 2 typos (default true) */
  fingerGuideHints?: boolean;
  tempoScale: number; // 0.5..2.0, default 1.0
  catchMode: CatchMode; // default 'chance'
  screenShake?: ScreenShakeLevel; // 'full' | 'subtle' | 'off', default 'subtle'
  muted: boolean;
  masterVolume: number; // 0..1
  musicVolume?: number; // 0..1, default 0.85
  sfxVolume?: number; // 0..1, default 0.90
  voiceVolume?: number; // 0..1, default 0.95
  voiceNarration?: boolean; // default true
}

export interface PlayerFlags {
  homeRowSeal: boolean;
  introSeen: boolean;
  tutorialSeen: boolean;
  biomeSeals?: Partial<Record<BiomeId, boolean>>;
  visitedMaps?: string[];
  storyBeats?: Record<string, boolean>;
  currentMapId?: string;
  /** Number of times each trainer / acolyte / Gym Master has been defeated (drives escalating rematches) */
  trainerWins?: Record<string, number>;
  /** Last battlesFought count when Scribe Dojo Weak-Key Sparring stipend was claimed */
  lastDojoDrillStipendBattle?: number;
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
  // IndexedDB v2 Roguelite Meta-Progression Fields
  worthinessBySpecies: Record<string, WorthinessProgress>;
  soulMementos: string[]; // Unlocked species IDs eligible for Soul Draft
  activeRunSnapshot: RunSnapshot | null;
  sanctuaryUpgrades: SanctuaryUpgradeState;
  inkShards: number;
  activeScribeClass: ScribeClassId;
  unlockedClasses: ScribeClassId[];
  unlockedActs: number[]; // [1..6]
  /** Hall of Scribes: persistent earned Gym Seals with best WPM/Accuracy/Squad */
  earnedSeals?: Partial<Record<BiomeId, EarnedSealRecord>>;
  defeatedTrainers?: string[];
  /** Selected Boy/Girl LPC Trainer appearance preset + explorer display name */
  playerAppearance?: PlayerAppearanceState;
  /** Standalone Copper Nibs RPG economy, field satchel, buffs & wardrobe unlocks */
  economy?: EconomyState;
  /** Idempotent journal of committed atomic multiplayer trade transaction IDs (prevents dupes/loss on reconnect) */
  appliedTradeTxIds?: string[];
}

export type SaveSlotId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  empty: boolean;
  save: PlayerSaveData | null;
  playerName: string;
  presetId: string;
  starterId: string;
  leadMonsterId: string | null;
  leadLevel: number;
  caughtCount: number;
  sealsCount: number;
  copperNibs: number;
  inkShards: number;
  biome: BiomeId;
  hasActiveRun: boolean;
  updatedAt: number;
}

export interface ModBundle {
  version: number;
  exportedAt?: number;
  wordPacks: Record<string, WordPack>;
  monsters: MonsterDefinition[];
  biomeTables: Record<string, BiomeSpawnEntry[]>;
  traits?: PassiveTraitDef[];
  relics?: KeycapRelicDef[];
}
