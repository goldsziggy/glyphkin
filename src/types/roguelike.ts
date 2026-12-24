import type { AetherPool } from './aether';
import type { BiomeId, PartyMonster } from './monster';
import type { ArchetypeTag, ScribeClassId } from './traits';

export interface WorthinessProgress {
  speciesId: string;
  xp: number;
  rank: 1 | 2 | 3 | 4 | 5;
  unlockedTraitTags: ArchetypeTag[];
  shiftedUnlocked: boolean;
  runsCompleted: number;
}

export type TrailNodeType =
  | 'wild_pack'
  | 'alpha_champion'
  | 'campfire_tea'
  | 'keysmith'
  | 'aether_spring'
  | 'rebirth_shrine'
  | 'lexicon_trial'
  | 'scribe_boss';

export interface TrailNodeDef {
  id: string;
  actIndex: number; // 1..6
  column: number; // 0..7 (8-node progression across Act)
  row: number; // 0..2 lane
  type: TrailNodeType;
  title: string;
  subtitle: string;
  nextIds: string[];
  cleared: boolean;
  available: boolean;
  enemyIds?: string[];
  enemyLevel?: number;
  rewardPreview?: string;
}

export interface ActTrailMap {
  actIndex: number;
  biomeId: BiomeId;
  seed: number;
  nodes: TrailNodeDef[];
  currentNodeId: string | null;
  bossDefeated: boolean;
}

export type ExpeditionMode =
  | 'spire'
  | 'archipelago'
  | 'biome_shortcut'
  | 'daily_seeded'
  | 'endless_abyss'
  | 'custom_mcp';

export interface RunSnapshot {
  runId: string;
  seed: number;
  mode: ExpeditionMode;
  scribeClass: ScribeClassId;
  currentActIndex: number; // 1..6 (or >6 in endless_abyss)
  targetActs: number[]; // e.g. [1,2,3,4,5,6] or [2] for shortcut
  actMap: ActTrailMap;
  squad: PartyMonster[];
  relicIds: string[];
  inkDrops: number;
  inkShardsEarned: number;
  soulPrisms: number;
  activeAetherBonus: Partial<AetherPool>;
  nodesCleared: number;
  battlesWon: number;
  staggersTriggered: number;
  parriesLanded: number;
  rerollsRemaining: number;
  customWordPackId?: string;
  startedAt: number;
  updatedAt: number;
}

export type SanctuaryUpgradeState = Record<string, number>;

export interface CustomExpeditionOptions {
  seed?: number;
  acts?: number[];
  scribeClass?: ScribeClassId;
  starterIds?: string[];
  customWordPackId?: string;
  forcedRelics?: string[];
}
