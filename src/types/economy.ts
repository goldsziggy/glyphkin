import type { BiomeId } from './monster';

export type StoreCategory = 'apothecary' | 'gear' | 'mods' | 'wardrobe';

export type StoreEffectType =
  | 'capture_orb'
  | 'evolution_catalyst'
  | 'heal_hp_flat'
  | 'revive_hp_pct'
  | 'heal_hp_pct'
  | 'cleanse_ink_blot'
  | 'heal_and_cleanse'
  | 'aether_draught'
  | 'gilded_prism'
  | 'glyph_incense'
  | 'calm_bell'
  | 'compass_quill'
  | 'move_sticker'
  | 'keycap_charm'
  | 'trainer_outfit';

export interface StoreItemDef {
  id: string;
  name: string;
  category: StoreCategory;
  priceNibs: number;
  regionUnlockAct: number; // 1..6
  icon: string;
  tagline: string;
  description: string;
  effectType: StoreEffectType;
  repeatable: boolean;
  /** Value parameter (e.g. 0.5 for 50% HP, 2 for +2 Wild Aether, 90 for 90s bell) */
  value?: number;
  /** Linked sticker ID, charm ID, or LPC trainer preset ID */
  targetId?: string;
  /** Optional gender style hint for wardrobe outfits */
  outfitStyle?: 'boy' | 'girl';
}

export interface ActiveFieldBuffs {
  aetherDraughtCharges: number;
  gildedPrismCharges: number;
  glyphIncenseEncounters: number;
  calmBellExpiresAt: number; // Unix ms timestamp
  compassQuillCharges: number;
}

export interface EconomyState {
  copperNibs: number;
  inventory: Record<string, number>;
  unlockedOutfits: string[];
  equippedCharmId?: string;
  activeBuffs: ActiveFieldBuffs;
  lifetimeNibsEarned: number;
  lifetimeNibsSpent: number;
  transactionsCount: number;
  /** True once starter Glyph Orbs have been granted so spending down to 0 stays 0 */
  starterOrbsGranted?: boolean;
}

export interface NibsPayoutBreakdown {
  baseNibs: number;
  cleanCadenceBonus: number;
  lexidexStipend: number;
  totalNibs: number;
  qualifiedCleanBonus: boolean;
}

export interface ZoneBuildingMarker {
  kind: 'dojo_healing' | 'market_store' | 'scribe_gym';
  name: string;
  x: number;
  y: number;
}

export interface ZoneInfoSnapshot {
  mapId: string;
  biomeId: BiomeId;
  zoneType: 'city' | 'interior' | 'wild_zone';
  zoneName: string;
  safeZone: boolean;
  buildings: ZoneBuildingMarker[];
  activeBuffs: ActiveFieldBuffs;
}
