import storeCatalogRaw from '../data/storeCatalog.json';
import type {
  ActiveFieldBuffs,
  EconomyState,
  NibsPayoutBreakdown,
  PlayerSaveData,
  StoreCategory,
  StoreItemDef,
} from '../types';

export const DEFAULT_STARTING_NIBS = 120;
export const DEFAULT_STARTING_GLYPH_ORBS = 5;
export const DEFAULT_UNLOCKED_OUTFITS: readonly string[] = ['boy_cobalt', 'girl_meadow'];

export interface CaptureOrbTierDef {
  id: 'item_glyph_orb' | 'item_great_orb' | 'item_ultra_orb' | 'item_master_orb';
  name: string;
  shortName: string;
  icon: string;
  catchBonusPct: number;
  timerBonusMs: number;
  shinyBonusPct: number; // 0..1 added to perfect-catch shiny roll
  colorHex: number;
}

export const CAPTURE_ORB_TIERS: readonly CaptureOrbTierDef[] = [
  {
    id: 'item_glyph_orb',
    name: 'Glyph Orb',
    shortName: 'GLYPH ORB',
    icon: '🔴',
    catchBonusPct: 0,
    timerBonusMs: 0,
    shinyBonusPct: 0,
    colorHex: 0xef5350,
  },
  {
    id: 'item_great_orb',
    name: 'Great Glyph Orb',
    shortName: 'GREAT ORB',
    icon: '🔵',
    catchBonusPct: 18,
    timerBonusMs: 1500,
    shinyBonusPct: 0,
    colorHex: 0x42a5f5,
  },
  {
    id: 'item_ultra_orb',
    name: 'Ultra Prism Orb',
    shortName: 'ULTRA ORB',
    icon: '🟣',
    catchBonusPct: 35,
    timerBonusMs: 3000,
    shinyBonusPct: 0.15,
    colorHex: 0xab47bc,
  },
  {
    id: 'item_master_orb',
    name: 'Master Folio Orb',
    shortName: 'MASTER ORB',
    icon: '💎',
    catchBonusPct: 50,
    timerBonusMs: 3500,
    shinyBonusPct: 0.25,
    colorHex: 0x4df0ff,
  },
] as const;

export const EVOLUTION_CATALYST_IDS = [
  'item_tideglass_lens',
  'item_sunserif_quill',
  'item_prism_inkstone',
] as const;

export type EvolutionCatalystId = (typeof EVOLUTION_CATALYST_IDS)[number];

const CAPTURE_ORB_BY_ID = new Map<string, CaptureOrbTierDef>(
  CAPTURE_ORB_TIERS.map((o) => [o.id, o])
);

export function isCaptureOrbItem(itemId: string): boolean {
  return CAPTURE_ORB_BY_ID.has(itemId);
}

export function getCaptureOrbDef(itemId: string): CaptureOrbTierDef | undefined {
  return CAPTURE_ORB_BY_ID.get(itemId);
}

export const STORE_CATALOG: readonly StoreItemDef[] = storeCatalogRaw as StoreItemDef[];
const STORE_ITEM_BY_ID = new Map<string, StoreItemDef>(
  STORE_CATALOG.map((item) => [item.id, item])
);

export function createDefaultFieldBuffs(): ActiveFieldBuffs {
  return {
    aetherDraughtCharges: 0,
    gildedPrismCharges: 0,
    glyphIncenseEncounters: 0,
    calmBellExpiresAt: 0,
    compassQuillCharges: 0,
  };
}

export function createDefaultEconomyState(): EconomyState {
  return {
    copperNibs: DEFAULT_STARTING_NIBS,
    inventory: {
      item_glyph_orb: DEFAULT_STARTING_GLYPH_ORBS,
      item_scribe_potion: 2,
      item_ink_revive: 1,
      item_honeybrook_tea: 1,
    },
    unlockedOutfits: [...DEFAULT_UNLOCKED_OUTFITS],
    equippedCharmId: undefined,
    activeBuffs: createDefaultFieldBuffs(),
    lifetimeNibsEarned: DEFAULT_STARTING_NIBS,
    lifetimeNibsSpent: 0,
    transactionsCount: 0,
    starterOrbsGranted: true,
  };
}

export function normalizeEconomyState(raw?: Partial<EconomyState> | null): EconomyState {
  const base = createDefaultEconomyState();
  if (!raw || typeof raw !== 'object') return base;

  const copperNibs =
    typeof raw.copperNibs === 'number' && Number.isFinite(raw.copperNibs)
      ? Math.max(0, Math.floor(raw.copperNibs))
      : base.copperNibs;

  const inventory: Record<string, number> = {};
  if (raw.inventory && typeof raw.inventory === 'object') {
    for (const [k, v] of Object.entries(raw.inventory)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        inventory[k] = Math.floor(v);
      }
    }
  }

  const unlockedSet = new Set<string>(DEFAULT_UNLOCKED_OUTFITS);
  if (Array.isArray(raw.unlockedOutfits)) {
    for (const id of raw.unlockedOutfits) {
      if (typeof id === 'string' && id.trim()) unlockedSet.add(id.trim());
    }
  }

  const rb = raw.activeBuffs;
  const activeBuffs: ActiveFieldBuffs = {
    aetherDraughtCharges: Math.max(0, Math.floor(rb?.aetherDraughtCharges ?? 0)),
    gildedPrismCharges: Math.max(0, Math.floor(rb?.gildedPrismCharges ?? 0)),
    glyphIncenseEncounters: Math.max(0, Math.floor(rb?.glyphIncenseEncounters ?? 0)),
    calmBellExpiresAt: Math.max(0, Math.floor(rb?.calmBellExpiresAt ?? 0)),
    compassQuillCharges: Math.max(0, Math.floor(rb?.compassQuillCharges ?? 0)),
  };

  // One-time migration for saves created before Glyph Orbs existed
  const hasAnyOrbs = CAPTURE_ORB_TIERS.some((o) => (inventory[o.id] ?? 0) > 0);
  const starterOrbsGranted = Boolean(raw.starterOrbsGranted);
  if (!starterOrbsGranted && !hasAnyOrbs) {
    inventory.item_glyph_orb = DEFAULT_STARTING_GLYPH_ORBS;
  }

  return {
    copperNibs,
    inventory,
    unlockedOutfits: Array.from(unlockedSet),
    equippedCharmId: typeof raw.equippedCharmId === 'string' ? raw.equippedCharmId : undefined,
    activeBuffs,
    lifetimeNibsEarned: Math.max(copperNibs, Math.floor(raw.lifetimeNibsEarned ?? copperNibs)),
    lifetimeNibsSpent: Math.max(0, Math.floor(raw.lifetimeNibsSpent ?? 0)),
    transactionsCount: Math.max(0, Math.floor(raw.transactionsCount ?? 0)),
    starterOrbsGranted: true,
  };
}

export function ensureSaveEconomy(save: PlayerSaveData): EconomyState {
  if (!save.economy) {
    save.economy = createDefaultEconomyState();
    return save.economy;
  }
  const normalized = normalizeEconomyState(save.economy);
  Object.assign(save.economy, normalized);
  return save.economy;
}

export function getStoreItem(itemId: string): StoreItemDef | undefined {
  return STORE_ITEM_BY_ID.get(itemId);
}

export function listStoreItemsByCategory(category?: StoreCategory): StoreItemDef[] {
  if (!category) return [...STORE_CATALOG];
  return STORE_CATALOG.filter((item) => item.category === category);
}

export interface EquippedCharmModifiers {
  nibsMult: number;
  flowBonusPerCast: number;
  speedMultCapBonus: number;
  parryWindowBonusSec: number;
}

export function getEquippedCharmModifiers(equippedCharmId?: string): EquippedCharmModifiers {
  switch (equippedCharmId) {
    case 'charm_brass_fj':
      return { nibsMult: 1.1, flowBonusPerCast: 5, speedMultCapBonus: 0, parryWindowBonusSec: 0 };
    case 'charm_canopy_feather':
      return { nibsMult: 1.0, flowBonusPerCast: 0, speedMultCapBonus: 0.1, parryWindowBonusSec: 0 };
    case 'charm_foundry_gear':
      return { nibsMult: 1.0, flowBonusPerCast: 0, speedMultCapBonus: 0, parryWindowBonusSec: 0.5 };
    default:
      return { nibsMult: 1.0, flowBonusPerCast: 0, speedMultCapBonus: 0, parryWindowBonusSec: 0 };
  }
}

export interface BattleNibsInput {
  enemyLevel: number;
  actIndex: number; // 1..6
  isTrainer?: boolean;
  isBoss?: boolean;
  isAlpha?: boolean;
  accuracyPct: number;
  maxCleanStreak: number;
  newSpeciesCaught?: boolean;
  pristineBond?: boolean;
  equippedCharmId?: string;
}

/**
 * Faucet Formula for Standalone Copper Nibs:
 * - Wild victories: +12..35 Nibs scaled by Act (1..6) & enemy level
 * - Trainer / Alpha / Gym Scribe Master purses: +60..250 Nibs
 * - Clean-Cadence Typing Bonus: +25% bonus Nibs for >= 96% accuracy OR >= 10 clean streak
 * - Lexidex Field Stipends: +20 Nibs for first-time species capture, +35 Nibs for Pristine Bond
 */
export function computeBattleNibsPayout(input: BattleNibsInput): NibsPayoutBreakdown {
  const act = Math.max(1, Math.min(10, Math.floor(input.actIndex || 1)));
  const lv = Math.max(1, Math.min(50, Math.floor(input.enemyLevel || 3)));

  let baseNibs: number;
  if (input.isBoss) {
    baseNibs = Math.min(360, 120 + (act - 1) * 26);
  } else if (input.isAlpha) {
    baseNibs = Math.min(260, 80 + (act - 1) * 18);
  } else if (input.isTrainer) {
    baseNibs = Math.min(220, 60 + (act - 1) * 16);
  } else {
    // Wild victory: scaled cleanly across Acts 1–10 (12..35 in Mainland, up to 52 in Archipelago)
    const wildCap = act <= 6 ? 35 : 52;
    baseNibs = Math.max(12, Math.min(wildCap, Math.round(10 + act * 3 + lv * 0.45)));
  }

  const charmMods = getEquippedCharmModifiers(input.equippedCharmId);
  if (charmMods.nibsMult !== 1.0) {
    baseNibs = Math.round(baseNibs * charmMods.nibsMult);
  }

  const qualifiedCleanBonus = input.accuracyPct >= 96 || input.maxCleanStreak >= 10;
  const cleanCadenceBonus = qualifiedCleanBonus ? Math.max(3, Math.round(baseNibs * 0.25)) : 0;

  let lexidexStipend = 0;
  if (input.newSpeciesCaught) lexidexStipend += 20;
  if (input.pristineBond) lexidexStipend += 35;

  const totalNibs = baseNibs + cleanCadenceBonus + lexidexStipend;
  return {
    baseNibs,
    cleanCadenceBonus,
    lexidexStipend,
    totalNibs,
    qualifiedCleanBonus,
  };
}

export function grantCopperNibs(save: PlayerSaveData, amount: number): number {
  const eco = ensureSaveEconomy(save);
  const delta = Math.max(0, Math.floor(amount));
  if (delta <= 0) return eco.copperNibs;
  eco.copperNibs += delta;
  eco.lifetimeNibsEarned += delta;
  return eco.copperNibs;
}

export interface PurchaseResult {
  ok: boolean;
  reason?: 'not_found' | 'insufficient_funds' | 'already_owned';
  item?: StoreItemDef;
  remainingNibs: number;
  equippedPresetId?: string;
}

/**
 * Sink Transaction: Validates funds (strictly preventing negative balances),
 * deducts Copper Nibs, updates inventory/charm/wardrobe, and equips purchased outfits live.
 */
export function purchaseStoreItem(save: PlayerSaveData, itemId: string): PurchaseResult {
  const eco = ensureSaveEconomy(save);
  const item = STORE_ITEM_BY_ID.get(itemId);
  if (!item) {
    return { ok: false, reason: 'not_found', remainingNibs: eco.copperNibs };
  }

  // Non-repeatable ownership checks (Wardrobe & Keycap Charms)
  if (!item.repeatable) {
    if (item.effectType === 'trainer_outfit' && item.targetId) {
      if (eco.unlockedOutfits.includes(item.targetId)) {
        // Re-equip owned outfit for free!
        if (save.playerAppearance) {
          save.playerAppearance = {
            ...save.playerAppearance,
            style: item.outfitStyle ?? save.playerAppearance.style,
            presetId: item.targetId,
          };
        }
        return {
          ok: false,
          reason: 'already_owned',
          item,
          remainingNibs: eco.copperNibs,
          equippedPresetId: item.targetId,
        };
      }
    } else if (item.effectType === 'keycap_charm' && (eco.inventory[item.id] ?? 0) > 0) {
      eco.equippedCharmId = item.targetId ?? item.id;
      return { ok: false, reason: 'already_owned', item, remainingNibs: eco.copperNibs };
    }
  }

  if (eco.copperNibs < item.priceNibs) {
    return { ok: false, reason: 'insufficient_funds', item, remainingNibs: eco.copperNibs };
  }

  eco.copperNibs -= item.priceNibs;
  eco.lifetimeNibsSpent += item.priceNibs;
  eco.transactionsCount += 1;

  let equippedPresetId: string | undefined;

  if (item.effectType === 'trainer_outfit' && item.targetId) {
    if (!eco.unlockedOutfits.includes(item.targetId)) {
      eco.unlockedOutfits.push(item.targetId);
    }
    const style = item.outfitStyle ?? (item.targetId.startsWith('girl') ? 'girl' : 'boy');
    save.playerAppearance = {
      style,
      presetId: item.targetId,
      playerName: save.playerAppearance?.playerName || save.playerName || 'Explorer',
    };
    equippedPresetId = item.targetId;
  } else if (item.effectType === 'keycap_charm') {
    eco.inventory[item.id] = 1;
    eco.equippedCharmId = item.targetId ?? item.id;
  } else if (item.effectType === 'move_sticker') {
    const lead = save.party[0];
    const firstMove = lead?.moves?.[0];
    if (lead && firstMove && item.targetId && !lead.stickerByMoveId?.[firstMove]) {
      // Auto-emboss onto lead Slot 1 when unstickered; can also be moved freely in Party → Moves & Stickers!
      lead.stickerByMoveId = { ...(lead.stickerByMoveId ?? {}), [firstMove]: item.targetId };
    } else {
      // Keep extra stickers in satchel so player can emboss any ally & move slot!
      eco.inventory[item.id] = (eco.inventory[item.id] ?? 0) + 1;
    }
  } else {
    eco.inventory[item.id] = (eco.inventory[item.id] ?? 0) + 1;
  }

  return {
    ok: true,
    item,
    remainingNibs: eco.copperNibs,
    equippedPresetId,
  };
}

export interface BulkPurchaseResult {
  ok: boolean;
  purchased: number;
  totalCost: number;
  remainingNibs: number;
  reason?: 'not_found' | 'not_repeatable' | 'insufficient_funds';
  item?: StoreItemDef;
}

/**
 * Buys `quantity` copies of a repeatable store item (e.g. x5 Glyph Orbs) in one atomic transaction.
 */
export function purchaseStoreItemBulk(
  save: PlayerSaveData,
  itemId: string,
  quantity: number
): BulkPurchaseResult {
  const eco = ensureSaveEconomy(save);
  const item = STORE_ITEM_BY_ID.get(itemId);
  const count = Math.max(1, Math.floor(quantity));
  if (!item) {
    return { ok: false, purchased: 0, totalCost: 0, remainingNibs: eco.copperNibs, reason: 'not_found' };
  }
  if (!item.repeatable) {
    return { ok: false, purchased: 0, totalCost: 0, remainingNibs: eco.copperNibs, reason: 'not_repeatable', item };
  }
  const totalCost = item.priceNibs * count;
  if (eco.copperNibs < totalCost) {
    return {
      ok: false,
      purchased: 0,
      totalCost,
      remainingNibs: eco.copperNibs,
      reason: 'insufficient_funds',
      item,
    };
  }
  eco.copperNibs -= totalCost;
  eco.lifetimeNibsSpent += totalCost;
  eco.transactionsCount += 1;
  eco.inventory[item.id] = (eco.inventory[item.id] ?? 0) + count;
  return {
    ok: true,
    purchased: count,
    totalCost,
    remainingNibs: eco.copperNibs,
    item,
  };
}

export function getTotalCaptureOrbs(save: PlayerSaveData): number {
  const eco = ensureSaveEconomy(save);
  let total = 0;
  for (const tier of CAPTURE_ORB_TIERS) {
    total += Math.max(0, Math.floor(eco.inventory[tier.id] ?? 0));
  }
  return total;
}

export function getOwnedCaptureOrbs(
  save: PlayerSaveData
): Array<{ def: CaptureOrbTierDef; qty: number }> {
  const eco = ensureSaveEconomy(save);
  const out: Array<{ def: CaptureOrbTierDef; qty: number }> = [];
  for (const tier of CAPTURE_ORB_TIERS) {
    const qty = Math.max(0, Math.floor(eco.inventory[tier.id] ?? 0));
    if (qty > 0) out.push({ def: tier, qty });
  }
  return out;
}

export function resolveActiveCaptureOrb(
  save: PlayerSaveData,
  preferredId?: string
): { def: CaptureOrbTierDef; qty: number } | null {
  const owned = getOwnedCaptureOrbs(save);
  if (owned.length === 0) return null;
  if (preferredId) {
    const exact = owned.find((entry) => entry.def.id === preferredId);
    if (exact) return exact;
  }
  return owned[0];
}

export interface ConsumeCaptureOrbResult {
  ok: boolean;
  orb?: CaptureOrbTierDef;
  remainingQty: number;
  totalRemaining: number;
}

/**
 * Consumes 1 Capture Orb from the player's satchel when throwing in battle.
 */
export function consumeCaptureOrb(
  save: PlayerSaveData,
  preferredId?: string
): ConsumeCaptureOrbResult {
  const chosen = resolveActiveCaptureOrb(save, preferredId);
  if (!chosen) {
    return { ok: false, remainingQty: 0, totalRemaining: 0 };
  }
  const eco = ensureSaveEconomy(save);
  const nextQty = Math.max(0, chosen.qty - 1);
  if (nextQty <= 0) {
    delete eco.inventory[chosen.def.id];
  } else {
    eco.inventory[chosen.def.id] = nextQty;
  }
  return {
    ok: true,
    orb: chosen.def,
    remainingQty: nextQty,
    totalRemaining: getTotalCaptureOrbs(save),
  };
}

export interface UseFieldItemResult {
  ok: boolean;
  message: string;
  remainingQty: number;
}

/**
 * Consumes an owned Apothecary or Field Gear item outside of battle.
 */
export function useFieldItem(
  save: PlayerSaveData,
  itemId: string,
  partyIndex = 0,
  nowMs = Date.now()
): UseFieldItemResult {
  const eco = ensureSaveEconomy(save);
  const item = STORE_ITEM_BY_ID.get(itemId);
  if (!item) return { ok: false, message: 'Unknown item.', remainingQty: 0 };

  const qty = eco.inventory[itemId] ?? 0;
  if (qty <= 0) return { ok: false, message: `No ${item.name} in satchel.`, remainingQty: 0 };

  const target = save.party[partyIndex] ?? save.party[0];

  switch (item.effectType) {
    case 'heal_hp_flat': {
      if (!target) return { ok: false, message: 'No active Glyphkin to heal.', remainingQty: qty };
      if (target.currentHp <= 0) {
        return { ok: false, message: 'Fainted! Use an Ink Revive first.', remainingQty: qty };
      }
      const cap = Math.max(1, target.maxHp - (target.inkBlotHp ?? 0));
      if (target.currentHp >= cap) {
        return { ok: false, message: 'Already at full effective HP!', remainingQty: qty };
      }
      const healAmt = Math.max(10, Math.round(item.value ?? 35));
      const before = target.currentHp;
      target.currentHp = Math.min(cap, target.currentHp + healAmt);
      const gained = target.currentHp - before;
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: `${item.name} restored +${gained} HP!`,
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'revive_hp_pct': {
      if (!target) return { ok: false, message: 'No active Glyphkin.', remainingQty: qty };
      if (target.currentHp > 0) {
        return { ok: false, message: 'Only fainted (0 HP) Glyphkin need a Revive!', remainingQty: qty };
      }
      const ratio = Math.max(0.25, Math.min(1, item.value ?? 0.5));
      if (ratio >= 1) target.inkBlotHp = 0;
      const cap = Math.max(1, target.maxHp - (target.inkBlotHp ?? 0));
      const revivedHp = Math.max(1, Math.min(cap, Math.ceil(target.maxHp * ratio)));
      target.currentHp = revivedHp;
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: `${item.name} revived ally with ${revivedHp} HP!`,
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'heal_hp_pct': {
      if (!target) return { ok: false, message: 'No active Glyphkin to heal.', remainingQty: qty };
      if (target.currentHp <= 0) {
        return { ok: false, message: 'Fainted! Use an Ink Revive first.', remainingQty: qty };
      }
      const cap = Math.max(1, target.maxHp - (target.inkBlotHp ?? 0));
      if (target.currentHp >= cap) {
        return { ok: false, message: 'Already at full effective HP!', remainingQty: qty };
      }
      const healAmt = Math.max(6, Math.round(target.maxHp * (item.value ?? 0.5)));
      target.currentHp = Math.min(cap, target.currentHp + healAmt);
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: `${item.name} restored +${healAmt} HP!`,
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'cleanse_ink_blot': {
      let cleared = 0;
      for (const m of save.party) {
        if ((m.inkBlotHp ?? 0) > 0) {
          cleared += m.inkBlotHp ?? 0;
          m.inkBlotHp = 0;
        }
      }
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message:
          cleared > 0
            ? `${item.name} purified ${cleared} Ink Blot across your squad!`
            : `${item.name} refreshed your squad (0 Ink Blot remaining)!`,
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'heal_and_cleanse': {
      if (!target) return { ok: false, message: 'No active Glyphkin.', remainingQty: qty };
      if (target.currentHp <= 0) {
        return { ok: false, message: 'Fainted! Use an Ink Revive first.', remainingQty: qty };
      }
      target.inkBlotHp = 0;
      target.currentHp = target.maxHp;
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: `${item.name} fully restored HP & purified all Ink Blot!`,
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'aether_draught': {
      eco.activeBuffs.aetherDraughtCharges += 1;
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: '+40% Starting Flow primed for your next battle!',
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'gilded_prism': {
      eco.activeBuffs.gildedPrismCharges += 1;
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: 'Gilded Lexi-Prism primed (+1.5s Soul-Binding ring)!',
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'glyph_incense': {
      eco.activeBuffs.glyphIncenseEncounters += Math.max(1, Math.round(item.value ?? 5));
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: `Sub-Route Glyph Incense lit (${eco.activeBuffs.glyphIncenseEncounters} encounters)!`,
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'calm_bell': {
      const durationMs = Math.max(15, Math.round(item.value ?? 90)) * 1000;
      eco.activeBuffs.calmBellExpiresAt = Math.max(eco.activeBuffs.calmBellExpiresAt, nowMs) + durationMs;
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: 'Calm-Cadence Bell chimes! Lower-level wild aggro suppressed for 90s.',
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'compass_quill': {
      eco.activeBuffs.compassQuillCharges += 1;
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: 'Wayfinder Compass Quill primed (+20% XP next wild battle)!',
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'move_sticker': {
      if (!target || !target.moves.length || !item.targetId) {
        return { ok: false, message: 'No active Glyphkin move slot available.', remainingQty: qty };
      }
      const chosenMoveId =
        target.moves.find((mid) => !target.stickerByMoveId?.[mid]) ?? target.moves[0];
      target.stickerByMoveId = {
        ...(target.stickerByMoveId ?? {}),
        [chosenMoveId]: item.targetId,
      };
      eco.inventory[itemId] = qty - 1;
      if (eco.inventory[itemId] <= 0) delete eco.inventory[itemId];
      return {
        ok: true,
        message: `Embossed ${item.name} onto move slot!`,
        remainingQty: eco.inventory[itemId] ?? 0,
      };
    }
    case 'capture_orb': {
      return {
        ok: false,
        message: `${item.name} is thrown in wild battles when you type CATCH!`,
        remainingQty: qty,
      };
    }
    case 'evolution_catalyst': {
      return {
        ok: false,
        message: `Open Party in Pause Menu [ESC] to awaken an eligible Glyphkin with ${item.name}!`,
        remainingQty: qty,
      };
    }
    case 'keycap_charm': {
      eco.equippedCharmId = item.targetId ?? item.id;
      return { ok: true, message: `Equipped ${item.name}!`, remainingQty: qty };
    }
    default:
      return { ok: false, message: `${item.name} is applied automatically.`, remainingQty: qty };
  }
}

export function isCalmBellActive(save: PlayerSaveData, nowMs = Date.now()): boolean {
  const eco = ensureSaveEconomy(save);
  return eco.activeBuffs.calmBellExpiresAt > nowMs;
}

const BATTLE_USABLE_EFFECTS = new Set<string>([
  'heal_hp_flat',
  'heal_hp_pct',
  'revive_hp_pct',
  'cleanse_ink_blot',
  'heal_and_cleanse',
]);

export function isBattleUsableItem(item: StoreItemDef): boolean {
  return BATTLE_USABLE_EFFECTS.has(item.effectType);
}

export function getOwnedBattleItems(
  save: PlayerSaveData
): Array<{ item: StoreItemDef; qty: number }> {
  const eco = ensureSaveEconomy(save);
  const out: Array<{ item: StoreItemDef; qty: number }> = [];
  for (const item of STORE_CATALOG) {
    if (!isBattleUsableItem(item)) continue;
    const qty = Math.max(0, Math.floor(eco.inventory[item.id] ?? 0));
    if (qty > 0) out.push({ item, qty });
  }
  return out;
}

export function getTotalBattleItems(save: PlayerSaveData): number {
  return getOwnedBattleItems(save).reduce((sum, entry) => sum + entry.qty, 0);
}

export function getOwnedEvolutionCatalysts(
  save: PlayerSaveData
): Array<{ item: StoreItemDef; qty: number }> {
  const eco = ensureSaveEconomy(save);
  const out: Array<{ item: StoreItemDef; qty: number }> = [];
  for (const id of EVOLUTION_CATALYST_IDS) {
    const qty = Math.max(0, Math.floor(eco.inventory[id] ?? 0));
    const item = STORE_ITEM_BY_ID.get(id);
    if (qty > 0 && item) out.push({ item, qty });
  }
  return out;
}

export function consumeEvolutionCatalyst(save: PlayerSaveData, itemId: string): boolean {
  const eco = ensureSaveEconomy(save);
  const qty = Math.max(0, Math.floor(eco.inventory[itemId] ?? 0));
  if (qty <= 0) return false;
  if (qty - 1 <= 0) {
    delete eco.inventory[itemId];
  } else {
    eco.inventory[itemId] = qty - 1;
  }
  return true;
}

/**
 * Computes the Dojo Scribe Clinic fee on default difficulty (when autoHealAfterBattle is OFF).
 * Returns 0 when auto-heal/Cozy mode is enabled or the squad is already at 100% HP.
 */
export function computeDojoClinicFee(save: PlayerSaveData): {
  feeNibs: number;
  faintedCount: number;
  injuredCount: number;
  needsCare: boolean;
} {
  let faintedCount = 0;
  let injuredCount = 0;
  for (const m of save.party) {
    if (m.currentHp <= 0) faintedCount += 1;
    else if (m.currentHp < m.maxHp || (m.inkBlotHp ?? 0) > 0) injuredCount += 1;
  }
  const needsCare = faintedCount > 0 || injuredCount > 0;
  if (!needsCare || save.settings?.autoHealAfterBattle || save.settings?.cozyMode) {
    return { feeNibs: 0, faintedCount, injuredCount, needsCare };
  }
  const feeNibs = faintedCount * 15 + injuredCount * 10;
  return { feeNibs, faintedCount, injuredCount, needsCare };
}
