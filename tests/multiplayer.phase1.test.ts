import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import {
  computeNetworkFingerprint,
  evaluateNetworkPolicy,
  generateRoomCode,
  isPrivateLanIp,
  isSameLanSubnet,
  isValidRoomCode,
  validateClientConnectUrl,
} from '../src/multiplayer/networkPolicy';
import {
  applyMultiplayerPreset,
  computeBolsteredAllyLevel,
  computeCoopEnemyAttackIntervalMs,
  computePvpFairCastCooldownMs,
  computeScaledEnemyStats,
  createDefaultMultiplayerConfig,
  normalizeMultiplayerConfig,
} from '../src/data/multiplayerScaling';
import { attachMultiplayerServer } from '../server/multiplayerServer.mjs';

interface TestClient {
  ws: WebSocket;
  queue: Record<string, unknown>[];
  nextMsg: (predicate?: (m: Record<string, unknown>) => boolean, timeoutMs?: number) => Promise<Record<string, unknown>>;
  send: (msg: Record<string, unknown>) => void;
  close: () => void;
}

const activeCleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  while (activeCleanups.length > 0) {
    const fn = activeCleanups.pop();
    if (fn) await fn();
  }
});

async function startTestServer(opts: {
  policyMode?: 'lan_only' | 'same_network';
  trustProxy?: boolean;
  trustedHops?: number;
  testIpHeader?: string;
} = {}) {
  const server = http.createServer((req, res) => {
    if (mp.handleHttpRequest(req, res)) return;
    res.writeHead(404);
    res.end('not found');
  });
  const mp = attachMultiplayerServer(server, opts);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  activeCleanups.push(
    () =>
      new Promise<void>((resolve) => {
        mp.close();
        server.close(() => resolve());
      })
  );
  return { server, mp, port };
}

async function connectWsClient(
  port: number,
  headers: Record<string, string> = {}
): Promise<TestClient> {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/multiplayer`, { headers });
  const queue: Record<string, unknown>[] = [];
  const waiters: Array<{
    predicate?: (m: Record<string, unknown>) => boolean;
    resolve: (m: Record<string, unknown>) => void;
  }> = [];

  ws.on('message', (buf: Buffer | string) => {
    const msg = JSON.parse(buf.toString('utf8')) as Record<string, unknown>;
    const idx = waiters.findIndex((w) => !w.predicate || w.predicate(msg));
    if (idx >= 0) {
      const [w] = waiters.splice(idx, 1);
      w.resolve(msg);
    } else {
      queue.push(msg);
    }
  });

  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', (err: Error) => reject(err));
    ws.once('unexpected-response', (_req: unknown, res: { statusCode?: number }) => {
      reject(new Error(`HTTP_${res.statusCode}`));
    });
  });

  activeCleanups.push(() => {
    try { ws.close(); } catch { /* ignore */ }
  });

  return {
    ws,
    queue,
    send: (msg) => ws.send(JSON.stringify(msg)),
    close: () => ws.close(),
    nextMsg: (predicate, timeoutMs = 3000) => {
      const queuedIdx = queue.findIndex((m) => !predicate || predicate(m));
      if (queuedIdx >= 0) {
        return Promise.resolve(queue.splice(queuedIdx, 1)[0]);
      }
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Timed out waiting for WS message')), timeoutMs);
        waiters.push({
          predicate,
          resolve: (m) => {
            clearTimeout(timer);
            resolve(m);
          },
        });
      });
    },
  };
}

describe('Phase 1 — Network Policy, 3 Modes & Scaling Contracts', () => {
  it('validates RFC 1918 LAN IPs, IPv6 /64 fingerprints, and same-subnet checks', () => {
    expect(isPrivateLanIp('192.168.1.42')).toBe(true);
    expect(isPrivateLanIp('::ffff:10.0.0.15')).toBe(true);
    expect(isPrivateLanIp('172.20.4.9')).toBe(true);
    expect(isPrivateLanIp('127.0.0.1')).toBe(true);
    expect(isPrivateLanIp('8.8.8.8')).toBe(false);
    expect(isPrivateLanIp('203.0.113.10')).toBe(false);

    expect(isSameLanSubnet('192.168.1.12', '192.168.1.99')).toBe(true);
    expect(isSameLanSubnet('192.168.1.12', '192.168.2.99')).toBe(false);

    expect(computeNetworkFingerprint('2001:db8:abcd:12::42')).toBe('v6:2001:0db8:abcd:0012::/64');
    expect(computeNetworkFingerprint('2001:db8:abcd:12::99')).toBe('v6:2001:0db8:abcd:0012::/64');
    expect(computeNetworkFingerprint('2001:db8:abcd:99::1')).toBe('v6:2001:0db8:abcd:0099::/64');

    const code = generateRoomCode(() => 0.25);
    expect(isValidRoomCode(code)).toBe(true);
  });

  it('enforces offline_strict (0 sockets), offline_lan (LAN-only), and hybrid URL rules', () => {
    expect(
      validateClientConnectUrl('ws://192.168.1.5:8080/ws/multiplayer', 'lan_only', 'offline_strict').allowed
    ).toBe(false);
    expect(
      validateClientConnectUrl('ws://127.0.0.1:8080/ws/multiplayer', 'offline', 'hybrid_deployed').allowed
    ).toBe(false);
    expect(
      validateClientConnectUrl('ws://192.168.1.5:8080/ws/multiplayer', 'lan_only', 'offline_lan').allowed
    ).toBe(true);
    expect(
      validateClientConnectUrl('wss://glyphkin.example.com/ws/multiplayer', 'lan_only', 'offline_lan').allowed
    ).toBe(false);
    expect(
      validateClientConnectUrl(
        'wss://glyphkin.example.com/ws/multiplayer',
        'same_network',
        'hybrid_deployed',
        'glyphkin.example.com'
      ).allowed
    ).toBe(true);
    expect(
      validateClientConnectUrl(
        'wss://evil.example.net/ws/multiplayer',
        'same_network',
        'hybrid_deployed',
        'glyphkin.example.com'
      ).allowed
    ).toBe(false);
  });

  it('evaluates Same-Network and LAN-only policy deterministically', () => {
    const ok = evaluateNetworkPolicy({
      policyMode: 'same_network',
      clientIp: '198.51.100.7',
      hostIp: '198.51.100.7',
      roomFingerprints: ['v4:198.51.100.7'],
    });
    expect(ok.allowed).toBe(true);

    const diffNet = evaluateNetworkPolicy({
      policyMode: 'same_network',
      clientIp: '203.0.113.88',
      hostIp: '198.51.100.7',
      roomFingerprints: ['v4:198.51.100.7'],
    });
    expect(diffNet.allowed).toBe(false);
    expect(diffNet.code).toBe('ERR_NETWORK_MISMATCH');

    const lanRejectProxy = evaluateNetworkPolicy({
      policyMode: 'lan_only',
      clientIp: '192.168.1.25',
      hostIp: '192.168.1.10',
      roomFingerprints: ['v4:192.168.1.10'],
      hasUntrustedProxyHeader: true,
    });
    expect(lanRejectProxy.allowed).toBe(false);
    expect(lanRejectProxy.code).toBe('ERR_PROXY_FORBIDDEN');
  });

  it('scales enemy stats, ally bolster, tempo, and PvP Fair Mode cleanly across 1P-4P', () => {
    const balanced = createDefaultMultiplayerConfig('balanced');
    const s1 = computeScaledEnemyStats({
      baseStats: { hp: 60, atk: 55, def: 50, spd: 48 },
      level: 10,
      playerCount: 1,
      config: balanced,
      isBoss: true,
    });
    const s4 = computeScaledEnemyStats({
      baseStats: { hp: 60, atk: 55, def: 50, spd: 48 },
      level: 10,
      playerCount: 4,
      config: balanced,
      isBoss: true,
    });
    expect(s4.hpMultiplier).toBeCloseTo(3.55, 2);
    expect(s4.stats.maxHp).toBeGreaterThan(s1.stats.maxHp * 3);
    expect(s4.poiseMax).toBe(s1.poiseMax + 3);

    const casual = applyMultiplayerPreset(balanced, 'casual');
    const slowMs = computeCoopEnemyAttackIntervalMs({
      enemySpd: 50,
      playerWpms: [20, 80],
      activeEnemyCount: 2,
      playerCount: 2,
      config: casual,
    });
    const avgMs = computeCoopEnemyAttackIntervalMs({
      enemySpd: 50,
      playerWpms: [20, 80],
      activeEnemyCount: 2,
      playerCount: 2,
      config: balanced,
    });
    expect(slowMs).toBeGreaterThan(avgMs);
    expect(computeBolsteredAllyLevel(6, 14, 'bolster_underleveled')).toBe(13);
    expect(computePvpFairCastCooldownMs(80, 30, 'relative_avg')).toBeGreaterThan(800);
    expect(normalizeMultiplayerConfig({ hpPerExtraPlayer: 9.9 }).hpPerExtraPlayer).toBe(1.5);
  });
});

describe('Phase 1 — Live WebSocket Room Server Security & Lifecycle', () => {
  it('allows same-network joins and hard-rejects different-network IPs, spoofed XFF, lock, PIN, and room full', async () => {
    const { port } = await startTestServer({
      policyMode: 'same_network',
      trustProxy: true,
      trustedHops: 1,
    });

    // Host behind household NAT IP 198.51.100.44
    const host = await connectWsClient(port, { 'x-forwarded-for': '198.51.100.44' });
    host.send({
      type: 'room:create',
      profile: { name: 'HostA', rollingWpm: 50 },
      config: { maxPlayers: 2 },
      pin: '1234',
    });
    const created = await host.nextMsg((m) => m.type === 'room:state');
    const roomCode = (created.room as { roomCode: string }).roomCode;
    expect(roomCode).toHaveLength(6);

    // Attacker on DIFFERENT network trying to spoof leftmost X-Forwarded-For!
    // Proxy appends real client IP 203.0.113.99 on the right, so server MUST see 203.0.113.99 and reject!
    const outsider = await connectWsClient(port, {
      'x-forwarded-for': '198.51.100.44, 203.0.113.99',
    });
    outsider.send({
      type: 'room:join',
      roomCode,
      pin: '1234',
      profile: { name: 'Outsider', rollingWpm: 60 },
    });
    const rejected = await outsider.nextMsg((m) => m.type === 'error');
    expect(rejected.code).toBe('ERR_NETWORK_MISMATCH');

    // Same-network friend with wrong PIN -> ERR_BAD_PIN
    const friend = await connectWsClient(port, { 'x-forwarded-for': '198.51.100.44' });
    friend.send({
      type: 'room:join',
      roomCode,
      pin: '9999',
      profile: { name: 'FriendB', rollingWpm: 35 },
    });
    const badPin = await friend.nextMsg((m) => m.type === 'error');
    expect(badPin.code).toBe('ERR_BAD_PIN');

    // Host locks room -> even same-network friend with valid PIN gets ERR_ROOM_LOCKED
    host.send({ type: 'room:set_lock', locked: true });
    await host.nextMsg((m) => m.type === 'room:state' && (m.room as { locked: boolean }).locked);
    friend.send({
      type: 'room:join',
      roomCode,
      pin: '1234',
      profile: { name: 'FriendB', rollingWpm: 35 },
    });
    const lockedErr = await friend.nextMsg((m) => m.type === 'error');
    expect(lockedErr.code).toBe('ERR_ROOM_LOCKED');

    // Unlock -> FriendB joins cleanly!
    host.send({ type: 'room:set_lock', locked: false });
    await host.nextMsg((m) => m.type === 'room:state' && !(m.room as { locked: boolean }).locked);
    friend.send({
      type: 'room:join',
      roomCode,
      pin: '1234',
      profile: { name: 'FriendB', rollingWpm: 35 },
    });
    const joined = await friend.nextMsg((m) => m.type === 'room:state');
    expect(((joined.room as { peers: unknown[] }).peers).length).toBe(2);

    // 3rd same-network player rejected because maxPlayers = 2
    const third = await connectWsClient(port, { 'x-forwarded-for': '198.51.100.44' });
    third.send({
      type: 'room:join',
      roomCode,
      pin: '1234',
      profile: { name: 'ThirdC', rollingWpm: 40 },
    });
    const fullErr = await third.nextMsg((m) => m.type === 'error');
    expect(fullErr.code).toBe('ERR_ROOM_FULL');

    // Host disconnects -> FriendB automatically promoted to Host!
    host.close();
    const migrated = await friend.nextMsg(
      (m) =>
        m.type === 'room:state' &&
        (m.room as { hostPeerId: string; selfPeerId: string }).hostPeerId ===
          (m.room as { selfPeerId: string }).selfPeerId
    );
    expect((migrated.room as { peers: unknown[] }).peers.length).toBe(1);
  });

  it('enforces strict LAN-only mode (rejects public IPs and proxied headers at HTTP upgrade)', async () => {
    const { port } = await startTestServer({
      policyMode: 'lan_only',
      trustProxy: false,
      testIpHeader: 'x-test-client-ip',
    });

    // Public IP rejected at upgrade (HTTP 403)
    await expect(connectWsClient(port, { 'x-test-client-ip': '203.0.113.55' })).rejects.toThrow(
      'HTTP_403'
    );

    // Proxied X-Forwarded-For rejected in LAN-only mode (HTTP 403)
    await expect(
      connectWsClient(port, { 'x-test-client-ip': '192.168.1.22', 'x-forwarded-for': '192.168.1.22' })
    ).rejects.toThrow('HTTP_403');

    // Same-subnet LAN devices succeed, different LAN subnet rejected
    const lanHost = await connectWsClient(port, { 'x-test-client-ip': '192.168.1.10' });
    lanHost.send({ type: 'room:create', profile: { name: 'LanHost' } });
    const st = await lanHost.nextMsg((m) => m.type === 'room:state');
    const code = (st.room as { roomCode: string }).roomCode;

    const otherSubnet = await connectWsClient(port, { 'x-test-client-ip': '192.168.55.12' });
    otherSubnet.send({ type: 'room:join', roomCode: code, profile: { name: 'OtherSubnet' } });
    const err = await otherSubnet.nextMsg((m) => m.type === 'error');
    expect(err.code).toBe('ERR_LAN_ONLY');

    const sameSubnet = await connectWsClient(port, { 'x-test-client-ip': '192.168.1.88' });
    sameSubnet.send({ type: 'room:join', roomCode: code, profile: { name: 'SameSubnet' } });
    const joined = await sameSubnet.nextMsg((m) => m.type === 'room:state');
    expect(((joined.room as { peers: unknown[] }).peers).length).toBe(2);
  });

  it('supports dual-stack signed /api/net-probe tokens so IPv4 & IPv6 devices on the same router match', async () => {
    const { port } = await startTestServer({
      policyMode: 'same_network',
      trustProxy: true,
    });

    // Fetch a signed probe token for the router's IPv6 /64 prefix
    const probeRes = await fetch(`http://127.0.0.1:${port}/api/net-probe`, {
      headers: { 'x-forwarded-for': '2001:db8:1111:2222::5' },
    });
    const probeData = (await probeRes.json()) as { ok: boolean; token: string };
    expect(probeData.ok).toBe(true);

    // Host connects on IPv4 198.51.100.77 and registers its signed IPv6 dual-stack token
    const host = await connectWsClient(port, { 'x-forwarded-for': '198.51.100.77' });
    host.send({
      type: 'room:create',
      profile: { name: 'DualHost' },
      dualStackTokens: [probeData.token],
    });
    const created = await host.nextMsg((m) => m.type === 'room:state');
    const code = (created.room as { roomCode: string }).roomCode;

    // Tablet on same router connects over IPv6 in the same /64 -> allowed!
    const ipv6Tablet = await connectWsClient(port, { 'x-forwarded-for': '2001:db8:1111:2222::99' });
    ipv6Tablet.send({ type: 'room:join', roomCode: code, profile: { name: 'iPadV6' } });
    const joined = await ipv6Tablet.nextMsg((m) => m.type === 'room:state');
    expect(((joined.room as { peers: unknown[] }).peers).length).toBe(2);

    // Outsider on different IPv6 /64 -> STILL hard-rejected!
    const outsiderV6 = await connectWsClient(port, { 'x-forwarded-for': '2001:db8:9999:8888::1' });
    outsiderV6.send({ type: 'room:join', roomCode: code, profile: { name: 'OutsiderV6' } });
    const err = await outsiderV6.nextMsg((m) => m.type === 'error');
    expect(err.code).toBe('ERR_NETWORK_MISMATCH');
  });
});
