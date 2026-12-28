import type {
  BuildNetworkProfile,
  NetworkRejectionCode,
  RuntimeNetworkMode,
} from './types';

declare global {
  // Injected at Vite build time (defaults to 'hybrid_deployed')
  const __GLYPHKIN_NET_PROFILE__: BuildNetworkProfile | undefined;
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

export function getBuildNetworkProfile(): BuildNetworkProfile {
  try {
    if (typeof __GLYPHKIN_NET_PROFILE__ === 'string') {
      if (
        __GLYPHKIN_NET_PROFILE__ === 'offline_strict' ||
        __GLYPHKIN_NET_PROFILE__ === 'offline_lan' ||
        __GLYPHKIN_NET_PROFILE__ === 'hybrid_deployed'
      ) {
        return __GLYPHKIN_NET_PROFILE__;
      }
    }
  } catch {
    // Fallback outside Vite define
  }
  const envMode =
    typeof process !== 'undefined' && process.env
      ? process.env.VITE_NET_MODE || process.env.GLYPHKIN_NET_MODE
      : undefined;
  if (envMode === 'offline_strict' || envMode === 'offline_lan' || envMode === 'hybrid_deployed') {
    return envMode;
  }
  return 'hybrid_deployed';
}

export function getAllowedRuntimeModes(profile: BuildNetworkProfile): RuntimeNetworkMode[] {
  if (profile === 'offline_strict') return ['offline'];
  if (profile === 'offline_lan') return ['offline', 'lan_only'];
  return ['offline', 'lan_only', 'same_network'];
}

export function isRuntimeModeAllowed(
  mode: RuntimeNetworkMode,
  profile: BuildNetworkProfile = getBuildNetworkProfile()
): boolean {
  return getAllowedRuntimeModes(profile).includes(mode);
}

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const idx = Math.floor(rng() * ROOM_CODE_ALPHABET.length) % ROOM_CODE_ALPHABET.length;
    code += ROOM_CODE_ALPHABET[idx];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function isValidRoomCode(code: string): boolean {
  const norm = normalizeRoomCode(code);
  if (norm.length !== ROOM_CODE_LENGTH) return false;
  for (const ch of norm) {
    if (!ROOM_CODE_ALPHABET.includes(ch)) return false;
  }
  return true;
}

/**
 * Strips brackets, IPv6 zone IDs (%eth0), and IPv4-mapped IPv6 prefixes (::ffff:192.168.1.5).
 */
export function normalizeIpAddress(rawIp: string | undefined | null): string {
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

export function parseIpv4Octets(ip: string): [number, number, number, number] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number.parseInt(part, 10);
    if (n < 0 || n > 255) return null;
    nums.push(n);
  }
  return [nums[0], nums[1], nums[2], nums[3]];
}

export function expandIpv6Groups(rawIp: string): string[] | null {
  const ip = normalizeIpAddress(rawIp);
  if (!ip.includes(':')) return null;
  // Handle IPv4-embedded IPv6 tail if present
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

  const padded: string[] = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    padded.push(g.padStart(4, '0'));
  }
  return padded;
}

export function isLoopbackIp(rawIp: string): boolean {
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

/**
 * Returns true strictly for RFC 1918 private LAN, link-local, ULA IPv6, or loopback addresses.
 */
export function isPrivateLanIp(rawIp: string): boolean {
  const ip = normalizeIpAddress(rawIp);
  if (!ip) return false;
  if (isLoopbackIp(ip)) return true;

  const v4 = parseIpv4Octets(ip);
  if (v4) {
    const [a, b] = v4;
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
    return false;
  }

  const v6 = expandIpv6Groups(ip);
  if (v6) {
    const first = Number.parseInt(v6[0], 16);
    if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 Unique Local Address
    if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 Link-Local
    return false;
  }

  return false;
}

/**
 * Returns a canonical same-network fingerprint:
 * - Loopback collapses to 'local:loopback' so localhost IPv4/IPv6 dev tabs match cleanly.
 * - IPv4 returns 'v4:a.b.c.d' (same household NAT gateway / host IP).
 * - IPv6 returns 'v6:gggg:gggg:gggg:gggg::/64' (same router /64 prefix).
 */
export function computeNetworkFingerprint(rawIp: string): string | null {
  const ip = normalizeIpAddress(rawIp);
  if (!ip) return null;
  if (isLoopbackIp(ip)) return 'local:loopback';

  const v4 = parseIpv4Octets(ip);
  if (v4) {
    return `v4:${v4.join('.')}`;
  }
  const v6 = expandIpv6Groups(ip);
  if (v6) {
    return `v6:${v6.slice(0, 4).join(':')}::/64`;
  }
  return null;
}

/**
 * Checks whether two private LAN IPs share the same local network segment (same /24 for IPv4,
 * same /64 for IPv6, or both loopback / same machine).
 */
export function isSameLanSubnet(ipA: string, ipB: string): boolean {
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
  // Allow loopback host paired with private LAN peer on the host machine itself
  if (isLoopbackIp(a) || isLoopbackIp(b)) return true;
  return false;
}

export interface NetworkPolicyCheckInput {
  policyMode: RuntimeNetworkMode;
  clientIp: string;
  hostIp?: string;
  roomFingerprints: readonly string[];
  clientExtraFingerprints?: readonly string[];
  hasUntrustedProxyHeader?: boolean;
}

export interface NetworkPolicyCheckResult {
  allowed: boolean;
  code?: NetworkRejectionCode;
  message?: string;
}

/**
 * Authoritative Same-Network & LAN-Only Gate.
 */
export function evaluateNetworkPolicy(input: NetworkPolicyCheckInput): NetworkPolicyCheckResult {
  if (input.policyMode === 'offline') {
    return {
      allowed: false,
      code: 'ERR_OFFLINE_STRICT',
      message: 'Offline mode is active: all multiplayer connections are disabled.',
    };
  }

  const clientFp = computeNetworkFingerprint(input.clientIp);
  if (!clientFp) {
    return {
      allowed: false,
      code: 'ERR_NETWORK_MISMATCH',
      message: 'Unable to verify client network address.',
    };
  }

  if (input.policyMode === 'lan_only') {
    if (input.hasUntrustedProxyHeader) {
      return {
        allowed: false,
        code: 'ERR_PROXY_FORBIDDEN',
        message: 'Local LAN mode rejects proxied internet connections.',
      };
    }
    if (!isPrivateLanIp(input.clientIp)) {
      return {
        allowed: false,
        code: 'ERR_LAN_ONLY',
        message: 'Local LAN Policy: Only devices on your local private Wi-Fi/LAN may join.',
      };
    }
    if (input.hostIp && !isSameLanSubnet(input.hostIp, input.clientIp)) {
      return {
        allowed: false,
        code: 'ERR_LAN_ONLY',
        message: 'Local LAN Policy: Device must be on the same local subnet as the host.',
      };
    }
    return { allowed: true };
  }

  // Hybrid deployed same_network policy:
  // If client & host are both private LAN (e.g., self-hosted on home LAN), allow same LAN subnet.
  if (input.hostIp && isPrivateLanIp(input.hostIp) && isPrivateLanIp(input.clientIp)) {
    if (isSameLanSubnet(input.hostIp, input.clientIp)) {
      return { allowed: true };
    }
  }

  const candidateFps = new Set<string>([clientFp]);
  for (const extra of input.clientExtraFingerprints ?? []) {
    if (extra) candidateFps.add(extra);
  }

  for (const roomFp of input.roomFingerprints) {
    if (candidateFps.has(roomFp)) {
      return { allowed: true };
    }
  }

  return {
    allowed: false,
    code: 'ERR_NETWORK_MISMATCH',
    message:
      'Same-Network Policy: You must be connected to the same Wi-Fi/network as the room host to join.',
  };
}

/**
 * Validates whether a client WebSocket URL is allowed under the active build profile & runtime mode.
 */
export function validateClientConnectUrl(
  rawUrl: string,
  runtimeMode: RuntimeNetworkMode,
  profile: BuildNetworkProfile = getBuildNetworkProfile(),
  currentOriginHost?: string
): NetworkPolicyCheckResult {
  if (profile === 'offline_strict' || runtimeMode === 'offline') {
    return {
      allowed: false,
      code: 'ERR_OFFLINE_STRICT',
      message: 'Offline (No Connections) mode blocks all outbound network connections.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      allowed: false,
      code: 'ERR_INVALID_PAYLOAD',
      message: 'Invalid multiplayer server URL.',
    };
  }

  if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') {
    return {
      allowed: false,
      code: 'ERR_INVALID_PAYLOAD',
      message: 'Multiplayer transport requires ws:// or wss://.',
    };
  }

  const host = normalizeIpAddress(parsed.hostname);
  const isLocalHostOrLan =
    host === 'localhost' || host.endsWith('.local') || isPrivateLanIp(host);

  if (profile === 'offline_lan' || runtimeMode === 'lan_only') {
    if (!isLocalHostOrLan) {
      return {
        allowed: false,
        code: 'ERR_LAN_ONLY',
        message:
          'Local LAN mode only connects to private local network addresses (192.168.x.x, 10.x.x.x, 172.16-31.x.x, localhost, or .local).',
      };
    }
    return { allowed: true };
  }

  // Hybrid deployed mode: allow same-origin host or local LAN host
  if (isLocalHostOrLan) return { allowed: true };
  if (currentOriginHost && normalizeIpAddress(currentOriginHost) === host) {
    return { allowed: true };
  }

  return {
    allowed: false,
    code: 'ERR_NETWORK_MISMATCH',
    message: 'Hybrid Same-Network mode only connects to this game origin or a local LAN host.',
  };
}
