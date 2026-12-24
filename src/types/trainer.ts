import type { BiomeId } from './monster';

export type EncounterRank = 'wild' | 'trainer' | 'alpha' | 'scribe_boss';

export type ScreenShakeLevel = 'full' | 'subtle' | 'off';

export interface TrainerPartySlotSpec {
  monsterId: string;
  level: number;
  isAce?: boolean;
}

export interface TrainerPersonaDef {
  id: string;
  name: string;
  title: string;
  rank: 'trainer' | 'scribe_boss';
  biome: BiomeId;
  actIndex: number;
  /** Gym Boss seal metadata (present for rank === 'scribe_boss') */
  sealName?: string;
  sealGlyph?: string;
  sealAsset?: string;
  portraitAsset: string;
  accentColor: string;
  /** Crisp pre-battle challenge taunt (<= 16 words) */
  introTaunt: string;
  /** Mid-battle escalation cut-in when Signature Ace enters or drops <= 50% HP */
  acePhaseQuote: string;
  /** Warm concession & typing-praise quote upon defeat */
  defeatQuote: string;
  /** 2-3 Glyphkin lineup ending in their Signature Ace */
  partySpec: TrainerPartySlotSpec[];
}

export interface EarnedSealRecord {
  biome: BiomeId;
  sealName: string;
  sealGlyph: string;
  earnedAt: number;
  bestWpm: number;
  accuracy: number;
  squadIds: string[];
}
