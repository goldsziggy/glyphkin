import type { AetherPool } from './aether';
import type { ElementType } from './monster';
import type { StatusEffect } from './move';

export type ArchetypeTag =
  | 'Ignite'
  | 'Deluge'
  | 'Tempo'
  | 'Bulwark'
  | 'Twilight'
  | 'PoiseBreaker'
  | 'Flowweaver'
  | 'Mender';

export type TraitTriggerHook =
  | 'on_battle_start'
  | 'on_word_complete'
  | 'on_clean_word'
  | 'on_aether_gain'
  | 'on_synergy_cast'
  | 'on_poise_crack'
  | 'on_stagger_break'
  | 'on_parry'
  | 'on_take_damage'
  | 'on_status_apply'
  | 'on_enemy_defeat'
  | 'on_lead_swap'
  | 'passive';

export interface PassiveTraitDef {
  id: string;
  name: string;
  archetypeTag: ArchetypeTag;
  rarity: 'common' | 'rare' | 'mythic';
  trigger: TraitTriggerHook;
  description: string;
  elementAffinity?: ElementType;
  effect: Record<string, number | string | boolean>;
}

export interface KeycapRelicDef {
  id: string;
  name: string;
  slot: 'keycap' | 'switch' | 'cable' | 'pcb' | 'artisan';
  rarity: 'common' | 'rare' | 'epic';
  costDrops: number;
  description: string;
  trigger: TraitTriggerHook;
  effect: Record<string, number | string | boolean>;
}

export interface MoveStickerDef {
  id: string;
  name: string;
  costDrops: number;
  description: string;
  bonusPower?: number;
  bonusPoise?: number;
  bonusAether?: number;
  statusApply?: Exclude<StatusEffect, 'None'>;
  cleanDamageMult?: number;
  flowBonus?: number;
}

export type ScribeClassId =
  | 'ember_cantor'
  | 'tide_weaver'
  | 'chrono_typist'
  | 'bastion_scribe';

export interface ScribeClassDef {
  id: ScribeClassId;
  name: string;
  title: string;
  primaryElement: ElementType;
  favoredTags: ArchetypeTag[];
  starterBudgetBonus: number;
  startingAether: Partial<AetherPool>;
  passiveName: string;
  passiveDescription: string;
  unlockCondition: string;
  effect: Record<string, number | string | boolean>;
}

export interface SanctuaryUpgradeDef {
  id: string;
  name: string;
  maxRank: number;
  baseCostShards: number;
  costStepShards: number;
  description: string;
  effectKey: string;
  valuePerRank: number;
}
