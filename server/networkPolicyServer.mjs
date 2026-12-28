import os from 'node:os';
import crypto from 'node:crypto';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

export function generateRoomCode() {
  const bytes = crypto.randomBytes(ROOM_CODE_LENGTH);
  let out = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    out += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return out;
}

export function normalizeRoomCode(raw) {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function parseIpv4Octets(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number.parseInt(part, 10);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums;
}

export function normalizeIpAddress(rawIp) {
  if (!rawIp) return '';
  let s = String(rawIp).trim().toLowerCase();
  if (s.startsWith('[') && s.includes(']')) {
    s = s.slice(1, s.indexOf(']'));
  }
  const zoneIdx = s.indexOf('%');
  if (zoneIdx >= 0) {
    s = s.slice(0, zoneIdx);
  }
  if (s.startsWith('::ffff:')) {
    const tail = s.slice(7);
    if (parseIpv4Octets(tail)) return tail;
  }
  return s;
}

export function expandIpv6Groups(rawIp) {
  const ip = normalizeIpAddress(rawIp);
  if (!ip.includes(':')) return null;
  const lastColon = ip.lastIndexOf(':');
  const tail = ip.slice(lastColon + 1);
  let normalized = ip;
  const embeddedV4 = parseIpv4Octets(tail);
  if (embeddedV4) {
    const hi = ((embeddedV4[0] << 8) | embeddedV4[1]).toString(16);
    const lo = ((embeddedV4[2] << 8) | embeddedV4[3]).toString(16);
    normalized = `${ip.slice(0, lastColon)}:${hi}:${lo}`;
  }
  const halves = normalized.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
  if (halves.length === 1 && left.length !== 8) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;
  const groups = [
    ...left,
    ...Array.from({ length: halves.length === 2 ? missing : 0 }, () => '0'),
    ...right,
  ];
  if (groups.length !== 8) return null;
  const padded = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    padded.push(g.padStart(4, '0'));
  }
  return padded;
}

export function isLoopbackIp(rawIp) {
  const ip = normalizeIpAddress(rawIp);
  if (ip === '::1' || ip === 'localhost') return true;
  const v4 = parseIpv4Octets(ip);
  if (v4) return v4[0] === 127;
  const v6 = expandIpv6Groups(ip);
  if (v6) {
    return v6.slice(0, 7).every((g) => g === '0000') && v6[7] === '0001';
  }
  return false;
}

export function isPrivateLanIp(rawIp) {
  const ip = normalizeIpAddress(rawIp);
  if (!ip) return false;
  if (isLoopbackIp(ip)) return true;
  const v4 = parseIpv4Octets(ip);
  if (v4) {
    const [a, b] = v4;
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    return false;
  }
  const v6 = expandIpv6Groups(ip);
  if (v6) {
    const first = Number.parseInt(v6[0], 16);
    if ((first & 0xfe00) === 0xfc00) return true;
    if ((first & 0xffc0) === 0xfe80) return true;
    return false;
  }
  return false;
}

export function computeNetworkFingerprint(rawIp) {
  const ip = normalizeIpAddress(rawIp);
  if (!ip) return null;
  if (isLoopbackIp(ip)) return 'local:loopback';
  const v4 = parseIpv4Octets(ip);
  if (v4) return `v4:${v4.join('.')}`;
  const v6 = expandIpv6Groups(ip);
  if (v6) return `v6:${v6.slice(0, 4).join(':')}::/64`;
  return null;
}

export function isSameLanSubnet(ipA, ipB) {
  const a = normalizeIpAddress(ipA);
  const b = normalizeIpAddress(ipB);
  if (!a || !b) return false;
  if (isLoopbackIp(a) && isLoopbackIp(b)) return true;
  if (!isPrivateLanIp(a) || !isPrivateLanIp(b)) return false;
  const v4a = parseIpv4Octets(a);
  const v4b = parseIpv4Octets(b);
  if (v4a && v4b) {
    return v4a[0] === v4b[0] && v4a[1] === v4b[1] && v4a[2] === v4b[2];
  }
  const v6a = expandIpv6Groups(a);
  const v6b = expandIpv6Groups(b);
  if (v6a && v6b) {
    return v6a.slice(0, 4).join(':') === v6b.slice(0, 4).join(':');
  }
  if (isLoopbackIp(a) || isLoopbackIp(b)) return true;
  return false;
}

/**
 * Extracts canonical client IP safely:
 * - When trustProxy is false (default / LAN), ignores X-Forwarded-For completely and uses socket IP.
 * - When trustProxy is true (Cloud Run / trusted load balancer), takes the rightmost non-proxy hop
 *   so client-injected leftmost X-Forwarded-For values can NEVER spoof another network!
 */
export function resolveCanonicalClientIp(req, { trustProxy = false, trustedHops = 1, testOverrideHeader = null } = {}) {
  const rawXff = req.headers['x-forwarded-for'];
  const hasXff = typeof rawXff === 'string' && rawXff.trim().length > 0;
  if (testOverrideHeader && req.headers[testOverrideHeader]) {
    const raw = String(req.headers[testOverrideHeader]).split(',')[0].trim();
    const norm = normalizeIpAddress(raw);
    if (norm) return { ip: norm, hadProxyHeader: hasXff };
  }
  const socketIp = normalizeIpAddress(req.socket?.remoteAddress || '');

  if (!trustProxy) {
    return { ip: socketIp, hadProxyHeader: hasXff };
  }

  if (hasXff) {
    const parts = rawXff
      .split(',')
      .map((s) => normalizeIpAddress(s))
      .filter(Boolean);
    if (parts.length > 0) {
      // Cloud Run / reverse proxy appends the true connecting peer IP at the end;
      // select from right according to trustedHops (default 1 = rightmost entry)
      const idx = Math.max(0, parts.length - Math.max(1, trustedHops));
      return { ip: parts[idx], hadProxyHeader: true };
    }
  }
  return { ip: socketIp, hadProxyHeader: hasXff };
}

export function evaluateServerNetworkPolicy({
  policyMode,
  clientIp,
  hostIp,
  roomFingerprints,
  clientExtraFingerprints = [],
  hadUntrustedProxyHeader = false,
}) {
  if (policyMode === 'offline') {
    return {
      allowed: false,
      code: 'ERR_OFFLINE_STRICT',
      message: 'Offline mode is active: multiplayer server disabled.',
    };
  }
  const clientFp = computeNetworkFingerprint(clientIp);
  if (!clientFp) {
    return {
      allowed: false,
      code: 'ERR_NETWORK_MISMATCH',
      message: 'Unable to determine client network identity.',
    };
  }
  if (policyMode === 'lan_only') {
    if (hadUntrustedProxyHeader) {
      return {
        allowed: false,
        code: 'ERR_PROXY_FORBIDDEN',
        message: 'Local LAN mode rejects proxied connections.',
      };
    }
    if (!isPrivateLanIp(clientIp)) {
      return {
        allowed: false,
        code: 'ERR_LAN_ONLY',
        message: 'Local LAN Policy: Only private LAN/Wi-Fi devices may join.',
      };
    }
    if (hostIp && !isSameLanSubnet(hostIp, clientIp)) {
      return {
        allowed: false,
        code: 'ERR_LAN_ONLY',
        message: 'Local LAN Policy: Device must be on the same local subnet as the host.',
      };
    }
    return { allowed: true };
  }

  if (hostIp && isPrivateLanIp(hostIp) && isPrivateLanIp(clientIp) && isSameLanSubnet(hostIp, clientIp)) {
    return { allowed: true };
  }

  const candidates = new Set([clientFp]);
  for (const fp of clientExtraFingerprints) {
    if (fp) candidates.add(fp);
  }
  for (const roomFp of roomFingerprints) {
    if (candidates.has(roomFp)) {
      return { allowed: true };
    }
  }
  return {
    allowed: false,
    code: 'ERR_NETWORK_MISMATCH',
    message:
      'Same-Network Policy: You must be on the same Wi-Fi/network as the room host to join.',
  };
}

export function signProbeToken(fingerprint, secret, ttlMs = 120_000) {
  const exp = Date.now() + ttlMs;
  const payload = `${fingerprint}|${exp}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}|${sig}`;
}

export function verifyProbeToken(token, secret) {
  if (typeof token !== 'string') return null;
  const parts = token.split('|');
  if (parts.length !== 3) return null;
  const [fp, expStr, sig] = parts;
  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp) || exp < Date.now()) return null;
  const expected = crypto.createHmac('sha256', secret).update(`${fp}|${expStr}`).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return fp;
}

export function listLocalLanIpv4Addresses() {
  const ifaces = os.networkInterfaces();
  const out = [];
  for (const entries of Object.values(ifaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal && isPrivateLanIp(info.address)) {
        out.push(info.address);
      }
    }
  }
  return out;
}
