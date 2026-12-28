import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { attachMultiplayerServer } from '../server/multiplayerServer.mjs';

const cleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  while (cleanups.length > 0) {
    const fn = cleanups.pop();
    if (fn) await fn();
  }
});

async function setupRoomWithTwoPeers() {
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

  const connect = async () => {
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

  const a = await connect();
  a.send({ type: 'room:create', profile: { name: 'Alice', mapId: 'HomeRowMeadows', biome: 'HomeRowMeadows' } });
  const aRoom = (await a.next((m) => m.type === 'room:state')).room as { roomCode: string; selfPeerId: string };

  const b = await connect();
  b.send({
    type: 'room:join',
    roomCode: aRoom.roomCode,
    profile: { name: 'Bob', mapId: 'HomeRowMeadows', biome: 'HomeRowMeadows' },
  });
  const bRoom = (await b.next((m) => m.type === 'room:state')).room as { roomCode: string; selfPeerId: string };
  return { a, b, roomCode: aRoom.roomCode, aPeerId: aRoom.selfPeerId, bPeerId: bRoom.selfPeerId };
}

describe('Phase 2 — Live Overworld Presence, Kid-Safe Emotes & Party Warp', () => {
  it('syncs presence deltas, broadcasts kid-safe emotes, delivers party warp invites, and removes peers on leave', async () => {
    const { a, b, aPeerId, bPeerId } = await setupRoomWithTwoPeers();

    // Alice moves across HomeRowMeadows -> Bob receives presence:delta with exact coords & anim
    a.send({
      type: 'presence:update',
      presence: {
        mapId: 'HomeRowMeadows',
        biome: 'HomeRowMeadows',
        viewMode: 'exterior',
        x: 940,
        y: 780,
        vx: 140,
        vy: 0,
        dir: 'right',
        anim: 'run',
        status: 'exploring',
      },
    });
    const delta = await b.next((m) => m.type === 'presence:delta' && (m.peer as { x: number }).x === 940);
    expect((delta.peer as { peerId: string; anim: string }).peerId).toBe(aPeerId);
    expect((delta.peer as { anim: string }).anim).toBe('run');

    // Bob triggers kid-safe emote 'gym_time' -> Alice receives emote:event
    b.send({ type: 'emote:send', emoteId: 'gym_time', mapId: 'HomeRowMeadows', viewMode: 'exterior' });
    const emoteEvt = await a.next((m) => m.type === 'emote:event');
    expect((emoteEvt.event as { emoteId: string; peerId: string }).emoteId).toBe('gym_time');
    expect((emoteEvt.event as { peerId: string }).peerId).toBe(bPeerId);

    // Alice invites Bob to warp to her Gym interior
    a.send({
      type: 'party:invite',
      targetPeerId: bPeerId,
      message: 'Meet me at the Home-Row Gym!',
      mapId: 'HomeRowMeadows',
      biome: 'HomeRowMeadows',
      viewMode: 'gym',
    });
    const partyInv = await b.next((m) => m.type === 'party:invited');
    expect(partyInv.viewMode).toBe('gym');
    expect(partyInv.fromPeerId).toBe(aPeerId);

    // Bob leaves -> Alice receives presence:remove
    b.send({ type: 'room:leave' });
    const removed = await a.next((m) => m.type === 'presence:remove');
    expect(removed.peerId).toBe(bPeerId);
  });
});
