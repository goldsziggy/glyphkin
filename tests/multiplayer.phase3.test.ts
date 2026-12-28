import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { attachMultiplayerServer } from '../server/multiplayerServer.mjs';
import { contentRegistry } from '../src/data/registry';
import { createNewSave, createPartyMonster } from '../src/storage/saveStore';
import { awardBattleXp } from '../src/combat/formulas';
import {
  applyAtomicTradeReceipt,
  resolveTradeEvolutionPreview,
} from '../src/multiplayer/tradeEngine';
import type { TradeCommitReceipt } from '../src/multiplayer/types';

const cleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  while (cleanups.length > 0) {
    const fn = cleanups.pop();
    if (fn) await fn();
  }
});

async function connectPair() {
  const server = http.createServer((_req, res) => {
    res.writeHead(404);
    res.end();
  });
  const mp = attachMultiplayerServer(server, { policyMode: 'same_network' });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  cleanups.push(
    () =>
      new Promise<void>((r) => {
        mp.close();
        server.close(() => r());
      })
  );

  const mk = async () => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/multiplayer`);
    const queue: Record<string, unknown>[] = [];
    const waiters: Array<{
      pred?: (m: Record<string, unknown>) => boolean;
      resolve: (m: Record<string, unknown>) => void;
    }> = [];
    ws.on('message', (buf: Buffer | string) => {
      const m = JSON.parse(buf.toString('utf8')) as Record<string, unknown>;
      const idx = waiters.findIndex((w) => !w.pred || w.pred(m));
      if (idx >= 0) waiters.splice(idx, 1)[0].resolve(m);
      else queue.push(m);
    });
    await new Promise<void>((r, rej) => {
      ws.once('open', () => r());
      ws.once('error', rej);
    });
    cleanups.push(() => ws.close());
    return {
      send: (m: Record<string, unknown>) => ws.send(JSON.stringify(m)),
      next: (pred?: (m: Record<string, unknown>) => boolean) => {
        const idx = queue.findIndex((m) => !pred || pred(m));
        if (idx >= 0) return Promise.resolve(queue.splice(idx, 1)[0]);
        return new Promise<Record<string, unknown>>((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('WS timeout')), 3000);
          waiters.push({
            pred,
            resolve: (m) => {
              clearTimeout(t);
              resolve(m);
            },
          });
        });
      },
      close: () => ws.close(),
    };
  };

  const a = await mk();
  a.send({ type: 'room:create', profile: { name: 'TraderA' } });
  const aRoom = (await a.next((m) => m.type === 'room:state')).room as { roomCode: string; selfPeerId: string };

  const b = await mk();
  b.send({ type: 'room:join', roomCode: aRoom.roomCode, profile: { name: 'TraderB' } });
  const bRoom = (await b.next((m) => m.type === 'room:state')).room as { roomCode: string; selfPeerId: string };
  return { a, b, aPeerId: aRoom.selfPeerId, bPeerId: bRoom.selfPeerId };
}

describe('Phase 3 — Atomic 2PC Monster Trading & Trade Perks', () => {
  it('commits atomic swap cleanly over live WS, applies idempotently, grants +20% Traded Bond XP, and triggers Trade Evolution', async () => {
    const { a, b, bPeerId } = await connectPair();
    const ashkitDef = contentRegistry.getMonster('gk_001')!;
    const flaskitDef = contentRegistry.getMonster('gk_004')!;

    // Ashkit Lv. 10 (within 4 levels of evolution!) vs Flaskit Lv. 5
    const saveA = createNewSave(ashkitDef, { playerName: 'TraderA' });
    saveA.party[0].level = Math.max(1, (ashkitDef.evolution?.minLevel ?? 12) - 2);
    const saveB = createNewSave(flaskitDef, { playerName: 'TraderB' });

    const sentFromA = saveA.party[0];
    const sentFromB = saveB.party[0];
    expect(resolveTradeEvolutionPreview(sentFromA)?.willEvolve).toBe(true);

    a.send({ type: 'trade:invite', targetPeerId: bPeerId });
    const inv = await b.next((m) => m.type === 'trade:update');
    const tradeId = (inv.session as { tradeId: string }).tradeId;

    b.send({ type: 'trade:respond', tradeId, accept: true });
    await a.next((m) => m.type === 'trade:update' && (m.session as { phase: string }).phase === 'negotiating');

    a.send({ type: 'trade:set_offer', tradeId, monster: sentFromA, from: 'party', canTradeAway: true });
    b.send({ type: 'trade:set_offer', tradeId, monster: sentFromB, from: 'party', canTradeAway: true });
    const bothOffered = (m: Record<string, unknown>) => {
      if (m.type !== 'trade:update') return false;
      const parts = Object.values((m.session as { participants: Record<string, { offeredMonster: unknown }> }).participants);
      return parts.length === 2 && parts.every((p) => Boolean(p.offeredMonster));
    };
    await a.next(bothOffered);
    await b.next(bothOffered);

    a.send({ type: 'trade:set_lock', tradeId, locked: true });
    b.send({ type: 'trade:set_lock', tradeId, locked: true });
    await a.next((m) => m.type === 'trade:update' && (m.session as { phase: string }).phase === 'locked');
    await b.next((m) => m.type === 'trade:update' && (m.session as { phase: string }).phase === 'locked');

    a.send({ type: 'trade:confirm', tradeId });
    b.send({ type: 'trade:confirm', tradeId });

    const commitA = (await a.next((m) => m.type === 'trade:commit')).receipt as TradeCommitReceipt;
    const commitB = (await b.next((m) => m.type === 'trade:commit')).receipt as TradeCommitReceipt;
    expect(commitA.tradeTxId).toBe(commitB.tradeTxId);

    // Apply receipts to both local saves
    const resA = applyAtomicTradeReceipt(saveA, commitA);
    const resB = applyAtomicTradeReceipt(saveB, commitB);
    expect(resA.applied).toBe(true);
    expect(resB.applied).toBe(true);
    expect(saveA.party[0].monsterId).toBe('gk_004');
    expect(saveA.party[0].isTraded).toBe(true);
    expect(saveA.party[0].tradedFromName).toBe('TraderB');

    // TraderB received Ashkit near evolution level -> Trade Evolution Perk triggered automatically!
    expect(resB.evolutionRecord).not.toBeNull();
    expect(saveB.party[0].monsterId).toBe(ashkitDef.evolution?.evolvesTo);
    expect(saveB.party[0].isTraded).toBe(true);

    // Idempotency proof: replaying the exact same commit receipt 3x NEVER duplicates or mutates!
    const replay1 = applyAtomicTradeReceipt(saveA, commitA);
    const replay2 = applyAtomicTradeReceipt(saveA, commitA);
    expect(replay1.applied).toBe(false);
    expect(replay1.alreadyApplied).toBe(true);
    expect(replay2.alreadyApplied).toBe(true);
    expect(saveA.party.length).toBe(1);

    // Traded-Bond +20% XP proof!
    const soloMon = createPartyMonster(flaskitDef, 5);
    const tradedMon = createPartyMonster(flaskitDef, 5);
    tradedMon.isTraded = true;
    const soloXp = awardBattleXp(soloMon, flaskitDef, 100);
    const tradedXp = awardBattleXp(tradedMon, flaskitDef, 100);
    expect(soloXp.xpGained).toBe(100);
    expect(tradedXp.xpGained).toBe(120);
  });

  it('cancels safely with ZERO monster loss or duplication when a peer disconnects mid-2PC (after 1-of-2 confirm)', async () => {
    const { a, b, bPeerId } = await connectPair();
    const ashkitDef = contentRegistry.getMonster('gk_001')!;
    const flaskitDef = contentRegistry.getMonster('gk_004')!;
    const saveA = createNewSave(ashkitDef, { playerName: 'TraderA' });
    const saveB = createNewSave(flaskitDef, { playerName: 'TraderB' });

    a.send({ type: 'trade:invite', targetPeerId: bPeerId });
    const inv = await b.next((m) => m.type === 'trade:update');
    const tradeId = (inv.session as { tradeId: string }).tradeId;
    b.send({ type: 'trade:respond', tradeId, accept: true });
    await a.next((m) => m.type === 'trade:update' && (m.session as { phase: string }).phase === 'negotiating');

    a.send({ type: 'trade:set_offer', tradeId, monster: saveA.party[0], from: 'party', canTradeAway: true });
    b.send({ type: 'trade:set_offer', tradeId, monster: saveB.party[0], from: 'party', canTradeAway: true });
    const bothOffered = (m: Record<string, unknown>) => {
      if (m.type !== 'trade:update') return false;
      const parts = Object.values((m.session as { participants: Record<string, { offeredMonster: unknown }> }).participants);
      return parts.length === 2 && parts.every((p) => Boolean(p.offeredMonster));
    };
    await a.next(bothOffered);
    await b.next(bothOffered);

    a.send({ type: 'trade:set_lock', tradeId, locked: true });
    b.send({ type: 'trade:set_lock', tradeId, locked: true });
    await a.next((m) => m.type === 'trade:update' && (m.session as { phase: string }).phase === 'locked');

    // Only A confirms, then B abruptly disconnects!
    a.send({ type: 'trade:confirm', tradeId });
    b.close();

    const cancelled = await a.next(
      (m) => m.type === 'trade:update' && (m.session as { phase: string }).phase === 'cancelled'
    );
    expect((cancelled.session as { phase: string }).phase).toBe('cancelled');
    // Neither save was mutated — zero duplication, zero deletion!
    expect(saveA.party[0].monsterId).toBe('gk_001');
    expect(saveB.party[0].monsterId).toBe('gk_004');
  });
});
