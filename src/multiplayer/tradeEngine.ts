import type {
  BattleEvolutionRecord,
  MonsterDefinition,
  PartyMonster,
  PlayerSaveData,
} from '../types';
import type { TradeCommitReceipt } from './types';
import { contentRegistry } from '../data/registry';
import {
  applyMonsterEvolution,
  resolveEvolutionTarget,
} from '../data/evolutionCatalog';
import { createDefaultWorthiness } from '../storage/saveStore';

const MAX_TRADE_TX_JOURNAL = 50;

export interface TradeEligibilityResult {
  allowed: boolean;
  from: 'party' | 'box' | null;
  reason?: string;
}

/**
 * Verifies a player owns `monsterUid` and trading it will never violate party integrity
 * (at least 1 Glyphkin always remains in the active party; if trading from a 1-monster party,
 * the atomic swap replaces slot 0 cleanly so party size stays >= 1).
 */
export function checkTradeMonsterEligibility(
  save: PlayerSaveData,
  monsterUid: string
): TradeEligibilityResult {
  if (!monsterUid) {
    return { allowed: false, from: null, reason: 'Select a Glyphkin to offer.' };
  }
  const inPartyIdx = (save.party ?? []).findIndex((m) => m.uid === monsterUid);
  if (inPartyIdx >= 0) {
    const totalOwned = (save.party?.length ?? 0) + (save.box?.length ?? 0);
    if (totalOwned < 2 && save.party[inPartyIdx].currentHp <= 0) {
      return {
        allowed: false,
        from: 'party',
        reason: 'Heal your sole Glyphkin before trading.',
      };
    }
    return { allowed: true, from: 'party' };
  }
  const inBoxIdx = (save.box ?? []).findIndex((m) => m.uid === monsterUid);
  if (inBoxIdx >= 0) {
    return { allowed: true, from: 'box' };
  }
  return { allowed: false, from: null, reason: 'Glyphkin not found in Party or Reserve Box.' };
}

export interface TradeEvolutionPreview {
  willEvolve: boolean;
  fromId: string;
  toId: string;
  toName: string;
  reason: string;
  isSplit: boolean;
}

/**
 * Trade Evolution Perk (100% solo-safe — every species remains evolvable solo too!):
 * A traded Glyphkin automatically triggers evolution upon arrival if:
 * 1) It already meets its evolution level or is within 4 levels of `minLevel`, OR
 * 2) It has a Catalyst-stone evolution in its definition.
 */
export function resolveTradeEvolutionPreview(
  monster: PartyMonster,
  resolveMonster: (id: string) => MonsterDefinition | undefined = (id) =>
    contentRegistry.getMonster(id)
): TradeEvolutionPreview | null {
  const fromDef = resolveMonster(monster.monsterId);
  if (!fromDef) return null;

  // 1. Direct level or catalyst evolution check with +4 level Trade-Bond grace
  const boostedClone: PartyMonster = { ...monster, level: Math.min(50, monster.level + 4) };
  const direct = resolveEvolutionTarget(boostedClone, fromDef, {});
  if (direct) {
    const toDef = resolveMonster(direct.toId);
    if (toDef) {
      return {
        willEvolve: true,
        fromId: fromDef.id,
        toId: toDef.id,
        toName: toDef.name,
        reason: direct.condition || 'Trade Bond Awakening',
        isSplit: direct.isSplit,
      };
    }
  }

  // 2. Catalyst evolution bonus via Trade Bond
  if (fromDef.evolution?.catalystItemId) {
    const toDef = resolveMonster(fromDef.evolution.evolvesTo);
    if (toDef) {
      return {
        willEvolve: true,
        fromId: fromDef.id,
        toId: toDef.id,
        toName: toDef.name,
        reason: 'Catalyst Trade Awakening',
        isSplit: false,
      };
    }
  }

  return null;
}

export interface ApplyTradeCommitResult {
  applied: boolean;
  alreadyApplied: boolean;
  reason?: string;
  placedIn?: 'party' | 'box';
  receivedMonster?: PartyMonster;
  evolutionRecord?: BattleEvolutionRecord | null;
}

/**
 * Crash-safe, idempotent application of an authoritative TradeCommitReceipt to a local save.
 * Safe to run twice (Article 4): duplicate receipts with the same `tradeTxId` are clean no-ops.
 */
export function applyAtomicTradeReceipt(
  save: PlayerSaveData,
  receipt: TradeCommitReceipt,
  resolveMonster: (id: string) => MonsterDefinition | undefined = (id) =>
    contentRegistry.getMonster(id)
): ApplyTradeCommitResult {
  if (!Array.isArray(save.appliedTradeTxIds)) {
    save.appliedTradeTxIds = [];
  }
  if (save.appliedTradeTxIds.includes(receipt.tradeTxId)) {
    return { applied: false, alreadyApplied: true, reason: 'Trade transaction already applied.' };
  }

  const partyIdx = (save.party ?? []).findIndex((m) => m.uid === receipt.sentMonsterUid);
  const boxIdx = partyIdx < 0 ? (save.box ?? []).findIndex((m) => m.uid === receipt.sentMonsterUid) : -1;

  if (partyIdx < 0 && boxIdx < 0) {
    return {
      applied: false,
      alreadyApplied: false,
      reason: 'Sent monster no longer exists in local save.',
    };
  }

  const incoming: PartyMonster = {
    ...receipt.receivedMonster,
    uid: `${receipt.receivedMonster.monsterId}_tr_${receipt.tradeTxId.slice(-6)}`,
    currentHp: Math.max(1, receipt.receivedMonster.currentHp || receipt.receivedMonster.maxHp || 20),
    isTraded: true,
    tradedFromName: receipt.fromPeerName,
    moves: [...(receipt.receivedMonster.moves ?? [])],
    traitIds: [...(receipt.receivedMonster.traitIds ?? [])],
    claimedMilestoneLevels: [...(receipt.receivedMonster.claimedMilestoneLevels ?? [])],
    stickerByMoveId: { ...(receipt.receivedMonster.stickerByMoveId ?? {}) },
  };

  let placedIn: 'party' | 'box' = 'party';
  if (partyIdx >= 0) {
    save.party[partyIdx] = incoming;
    placedIn = 'party';
  } else {
    save.box[boxIdx] = incoming;
    placedIn = 'box';
  }

  // Record incoming species in Lexidex, Mementos & Worthiness
  const registerSpecies = (speciesId: string, pristine: boolean) => {
    const prev = save.lexidex[speciesId];
    save.lexidex[speciesId] = {
      seen: true,
      caught: true,
      pristine: Boolean(prev?.pristine || pristine),
      caughtCount: (prev?.caughtCount ?? 0) + 1,
    };
    if (!save.soulMementos.includes(speciesId)) {
      save.soulMementos.push(speciesId);
    }
    if (!save.worthinessBySpecies[speciesId]) {
      const def = resolveMonster(speciesId);
      save.worthinessBySpecies[speciesId] = createDefaultWorthiness(
        speciesId,
        def?.archetypeTags ?? []
      );
    }
  };

  registerSpecies(incoming.monsterId, Boolean(incoming.pristineBond));

  // Evaluate Trade Evolution Perk!
  let evolutionRecord: BattleEvolutionRecord | null = null;
  const evoPreview = resolveTradeEvolutionPreview(incoming, resolveMonster);
  if (evoPreview?.willEvolve) {
    const fromDef = resolveMonster(evoPreview.fromId);
    const toDef = resolveMonster(evoPreview.toId);
    if (fromDef && toDef) {
      evolutionRecord = applyMonsterEvolution(
        incoming,
        fromDef,
        toDef,
        partyIdx >= 0 ? partyIdx : 0,
        evoPreview.isSplit
      );
      registerSpecies(toDef.id, Boolean(incoming.pristineBond));
    }
  }

  // Persist idempotency journal entry
  save.appliedTradeTxIds.push(receipt.tradeTxId);
  if (save.appliedTradeTxIds.length > MAX_TRADE_TX_JOURNAL) {
    save.appliedTradeTxIds.splice(0, save.appliedTradeTxIds.length - MAX_TRADE_TX_JOURNAL);
  }

  return {
    applied: true,
    alreadyApplied: false,
    placedIn,
    receivedMonster: incoming,
    evolutionRecord,
  };
}
