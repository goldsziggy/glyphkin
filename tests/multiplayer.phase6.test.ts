import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { attachMultiplayerServer } from '../server/multiplayerServer.mjs';
import { contentRegistry } from '../src/data/registry';
import { createNewSave } from '../src/storage/saveStore';
import { createExpeditionRun } from '../src/roguelike/runManager';
import type {
  CoopExpeditionSnapshot,
  DojoChallengeSnapshot,
} from '../src/multiplayer/types';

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
      next: (pred?: (m: Record<string, unknown>) => boolean, timeoutMs = 4500) => {
        const idx = queue.findIndex((m) => !pred || pred(m));
        if (idx >= 0) return Promise.resolve(queue.splice(idx, 1)[0]);
        return new Promise<Record<string, unknown>>((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('WS timeout')), timeoutMs);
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
  a.send({ type: 'room:create', profile: { name: 'RunnerA', rollingWpm: 60 } });
  const aRoom = (await a.next((m) => m.type === 'room:state')).room as { roomCode: string; selfPeerId: string };
  const b = await mk();
  b.send({ type: 'room:join', roomCode: aRoom.roomCode, profile: { name: 'RunnerB', rollingWpm: 45 } });
  const bRoom = (await b.next((m) => m.type === 'room:state')).room as { roomCode: string; selfPeerId: string };
  return { a, b, aPeerId: aRoom.selfPeerId, bPeerId: bRoom.selfPeerId };
}

describe('Phase 6 — Scribe Dojo Sprint/Relay & Co-Op Roguelite Expeditions', () => {
  it('completes a 2-player Co-Op Baton Relay at Scribe Dojo with baton handoff and victory', async () => {
    const { a, b } = await connectPair();
    a.send({
      type: 'dojo:start',
      kind: 'relay',
      biomeId: 'HomeRowMeadows',
      words: ['ash', 'dash', 'flask', 'glass', 'salad', 'flag', 'glad', 'half', 'sash', 'fall'],
      targetTimeMs: 60_000,
    });
    const lob = (await b.next((m) => m.type === 'dojo:state')).challenge as DojoChallengeSnapshot;
    b.send({ type: 'dojo:join', challengeId: lob.challengeId });
    await a.next(
      (m) => m.type === 'dojo:state' && (m.challenge as DojoChallengeSnapshot).runners.length === 2
    );

    a.send({ type: 'dojo:begin', challengeId: lob.challengeId });
    await a.next(
      (m) => m.type === 'dojo:state' && (m.challenge as DojoChallengeSnapshot).phase === 'active',
      5000
    );

    // Runner A finishes leg 1 (5 words) -> baton automatically passes to Runner B (index 1)!
    a.send({
      type: 'dojo:progress',
      challengeId: lob.challengeId,
      wordsCompleted: 5,
      typos: 0,
      wpm: 62,
      finished: true,
    });
    const handoff = (
      await b.next(
        (m) =>
          m.type === 'dojo:state' &&
          (m.challenge as DojoChallengeSnapshot).activeRelayRunnerIndex === 1
      )
    ).challenge as DojoChallengeSnapshot;
    expect(handoff.activeRelayRunnerIndex).toBe(1);

    // Runner B finishes leg 2 -> relay finishes with relaySuccess === true!
    b.send({
      type: 'dojo:progress',
      challengeId: lob.challengeId,
      wordsCompleted: 5,
      typos: 0,
      wpm: 50,
      finished: true,
    });
    const done = (
      await a.next(
        (m) => m.type === 'dojo:state' && (m.challenge as DojoChallengeSnapshot).phase === 'finished'
      )
    ).challenge as DojoChallengeSnapshot;
    expect(done.relaySuccess).toBe(true);
  }, 10_000);

  it('syncs a shared seeded Co-Op Roguelite Expedition with Trail Map node voting & host tie-breaker', async () => {
    const { a, b } = await connectPair();
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(ashkit, { playerName: 'RunnerA' });
    const run = createExpeditionRun(save, {
      scribeClass: 'ember_cantor',
      starterIds: ['gk_001'],
      seed: 424242,
    });

    a.send({ type: 'expedition:start', run });
    const started = (await b.next((m) => m.type === 'expedition:state')).expedition as CoopExpeditionSnapshot;
    expect(started.seed).toBe(424242);
    expect(started.participantPeerIds.length).toBe(2);

    const nodes = started.run.actMap.nodes;
    const node1 = nodes[1]?.id || nodes[0].id;
    const node2 = nodes[2]?.id || nodes[0].id;

    // Split vote (1 vs 1) -> Host's vote wins tie-breaker!
    b.send({ type: 'expedition:vote', expeditionId: started.expeditionId, nodeId: node2 });
    await a.next((m) => m.type === 'expedition:state');
    a.send({ type: 'expedition:vote', expeditionId: started.expeditionId, nodeId: node1 });
    const tied = (
      await b.next(
        (m) =>
          m.type === 'expedition:state' &&
          Object.keys((m.expedition as CoopExpeditionSnapshot).votesByPeerId).length === 2
      )
    ).expedition as CoopExpeditionSnapshot;
    expect(tied.selectedNodeId).toBe(node1);
  });
});
