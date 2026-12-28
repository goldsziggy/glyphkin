import {
  getBuildNetworkProfile,
  isRuntimeModeAllowed,
  normalizeRoomCode,
  validateClientConnectUrl,
} from './networkPolicy';
import type {
  BiomeId,
  PartyMonster,
  PlayerSaveData,
  RunSnapshot,
} from '../types';
import type {
  BuildNetworkProfile,
  ClientToServerMessage,
  ConnectionLifecycleState,
  CoopBattleStartPayload,
  CoopBattleStateSnapshot,
  CoopEncounterKind,
  CoopExpeditionSnapshot,
  CoopPartyMemberSnapshot,
  CoopWordCastPayload,
  DojoChallengeKind,
  DojoChallengeSnapshot,
  EmoteBroadcastEvent,
  LeadMonsterPreview,
  MultiplayerRoomConfig,
  NetworkRejectionCode,
  OverworldPlayerPresence,
  OverworldViewMode,
  PeerProfileHandshake,
  PvpBattleStateSnapshot,
  PvpDuelConfig,
  QuickEmoteId,
  RoomStateSnapshot,
  RuntimeNetworkMode,
  ServerToClientMessage,
  TradeCommitReceipt,
  TradeSessionSnapshot,
} from './types';
import { contentRegistry } from '../data/registry';
import { computeMonsterStats } from '../combat/formulas';
import { isDesktopRuntime, invokeDesktop } from '../platform/desktopBridge';

export interface MultiplayerErrorEvent {
  code: NetworkRejectionCode | 'ERR_CONNECTION_FAILED';
  message: string;
}

export interface PartyInviteEvent {
  fromPeerId: string;
  fromPeerName: string;
  message: string;
  mapId: string;
  biome: BiomeId;
  viewMode: OverworldViewMode;
}

export interface CoopInviteEvent {
  battleId: string;
  fromPeerId: string;
  fromPeerName: string;
  label: string;
  kind: CoopEncounterKind;
  biomeId: BiomeId;
}

export interface PvpInviteEvent {
  inviteId: string;
  fromPeerId: string;
  fromPeerName: string;
  config: PvpDuelConfig;
  biomeId: BiomeId;
}

type Unsubscribe = () => void;

export interface DesktopLanHostInfo {
  running: boolean;
  port: number;
  urls: string[];
  lanAddresses: string[];
}

const NET_MODE_STORAGE_KEY = 'glyphkin_net_mode_v1';

export function buildPartySnapshotsFromSave(save: PlayerSaveData): CoopPartyMemberSnapshot[] {
  return (save.party ?? []).slice(0, 3).map((m) => {
    const def = contentRegistry.getMonster(m.monsterId);
    const stats = def
      ? computeMonsterStats(def.baseStats, m.level, m.pristineBond)
      : { maxHp: m.maxHp, atk: 24, def: 22, spd: 22 };
    return {
      uid: m.uid,
      monsterId: m.monsterId,
      name: m.nickname || def?.name || m.monsterId,
      element: def?.element ?? 'Ember',
      level: m.level,
      effectiveLevel: m.level,
      currentHp: m.currentHp,
      maxHp: m.maxHp || stats.maxHp,
      atk: stats.atk,
      def: stats.def,
      spd: stats.spd,
      pristineBond: Boolean(m.pristineBond),
      moves: (m.moves ?? def?.moves ?? []).slice(0, 4),
      inkBlotHp: m.inkBlotHp ?? 0,
      shieldHp: 0,
    };
  });
}

export function buildProfileHandshakeFromSave(
  save: PlayerSaveData,
  overrides?: Partial<PeerProfileHandshake>
): PeerProfileHandshake {
  const lead = save.party?.[0] ?? null;
  const leadDef = lead ? contentRegistry.getMonster(lead.monsterId) : null;
  const leadMonster: LeadMonsterPreview | null = lead
    ? {
        monsterId: lead.monsterId,
        name: lead.nickname || leadDef?.name || lead.monsterId,
        level: lead.level,
        element: leadDef?.element ?? 'Ember',
        pristineBond: Boolean(lead.pristineBond),
        currentHp: lead.currentHp,
        maxHp: lead.maxHp,
      }
    : null;
  const sealsCount = Object.values(save.flags?.biomeSeals ?? {}).filter(Boolean).length;
  const name = save.playerAppearance?.playerName || save.playerName || 'Scribe';
  return {
    name,
    appearance: {
      style: save.playerAppearance?.style === 'girl' ? 'girl' : 'boy',
      presetId: save.playerAppearance?.presetId || 'boy_cobalt',
      playerName: name,
    },
    rollingWpm: save.stats?.rollingWpm ?? 25,
    mapId: save.flags?.currentMapId ?? save.playerPosition?.biome ?? 'HomeRowMeadows',
    biome: save.playerPosition?.biome ?? 'HomeRowMeadows',
    viewMode: 'exterior',
    leadMonster,
    sealsCount,
    ...overrides,
  };
}

class MultiplayerClientController {
  private readonly buildProfile: BuildNetworkProfile = getBuildNetworkProfile();
  private runtimeMode: RuntimeNetworkMode = 'offline';
  private lifecycle: ConnectionLifecycleState = 'offline';
  private ws: WebSocket | null = null;
  private currentUrl = '';
  private room: RoomStateSnapshot | null = null;
  private peerPresences = new Map<string, OverworldPlayerPresence>();
  private activeTrade: TradeSessionSnapshot | null = null;
  private activeCoopBattle: CoopBattleStateSnapshot | null = null;
  private activePvpDuel: PvpBattleStateSnapshot | null = null;
  private activeDojoChallenge: DojoChallengeSnapshot | null = null;
  private activeExpedition: CoopExpeditionSnapshot | null = null;
  private lastError: MultiplayerErrorEvent | null = null;
  private pingIntervalId: ReturnType<typeof setInterval> | null = null;
  private lastPingMs = 0;

  private stateListeners = new Set<() => void>();
  private presenceListeners = new Set<(peers: OverworldPlayerPresence[]) => void>();
  private emoteListeners = new Set<(evt: EmoteBroadcastEvent) => void>();
  private partyInviteListeners = new Set<(evt: PartyInviteEvent) => void>();
  private tradeListeners = new Set<(session: TradeSessionSnapshot) => void>();
  private tradeCommitListeners = new Set<(receipt: TradeCommitReceipt) => void>();
  private coopInviteListeners = new Set<(evt: CoopInviteEvent) => void>();
  private coopStateListeners = new Set<(battle: CoopBattleStateSnapshot, ended?: boolean) => void>();
  private pvpInviteListeners = new Set<(evt: PvpInviteEvent) => void>();
  private pvpStateListeners = new Set<(duel: PvpBattleStateSnapshot, ended?: boolean) => void>();
  private dojoListeners = new Set<(challenge: DojoChallengeSnapshot) => void>();
  private expeditionListeners = new Set<(expedition: CoopExpeditionSnapshot) => void>();
  private errorListeners = new Set<(err: MultiplayerErrorEvent) => void>();

  constructor() {
    this.restoreSavedRuntimeMode();
  }

  private restoreSavedRuntimeMode(): void {
    if (this.buildProfile === 'offline_strict') {
      this.runtimeMode = 'offline';
      this.lifecycle = 'offline';
      return;
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        const stored = globalThis.localStorage.getItem(NET_MODE_STORAGE_KEY) as RuntimeNetworkMode | null;
        if (stored && isRuntimeModeAllowed(stored, this.buildProfile)) {
          this.runtimeMode = stored;
          this.lifecycle = stored === 'offline' ? 'offline' : 'disconnected';
        }
      }
    } catch {
      // Ignore storage access failures
    }
  }

  getBuildProfile(): BuildNetworkProfile {
    return this.buildProfile;
  }

  getRuntimeMode(): RuntimeNetworkMode {
    return this.runtimeMode;
  }

  setRuntimeMode(mode: RuntimeNetworkMode): boolean {
    if (!isRuntimeModeAllowed(mode, this.buildProfile)) {
      this.emitError({
        code: 'ERR_OFFLINE_STRICT',
        message: `Mode "${mode}" is disabled in this ${this.buildProfile} build.`,
      });
      return false;
    }
    if (mode === 'offline') {
      this.disconnect();
      this.runtimeMode = 'offline';
      this.lifecycle = 'offline';
    } else {
      if (this.runtimeMode !== mode && this.ws) {
        this.disconnect();
      }
      this.runtimeMode = mode;
      this.lifecycle = this.ws && this.ws.readyState === WebSocket.OPEN ? 'connected' : 'disconnected';
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(NET_MODE_STORAGE_KEY, this.runtimeMode);
      }
    } catch {
      // ignore
    }
    this.notifyState();
    return true;
  }

  getLifecycle(): ConnectionLifecycleState {
    return this.lifecycle;
  }

  isConnected(): boolean {
    return this.lifecycle === 'connected' && this.ws?.readyState === WebSocket.OPEN;
  }

  isInRoom(): boolean {
    return this.isConnected() && this.room !== null;
  }

  getRoom(): RoomStateSnapshot | null {
    return this.room;
  }

  getSelfPeerId(): string | null {
    return this.room?.selfPeerId ?? null;
  }

  getPeerPresences(): OverworldPlayerPresence[] {
    return Array.from(this.peerPresences.values());
  }

  getActiveTrade(): TradeSessionSnapshot | null {
    return this.activeTrade;
  }

  getActiveCoopBattle(): CoopBattleStateSnapshot | null {
    return this.activeCoopBattle;
  }

  getActivePvpDuel(): PvpBattleStateSnapshot | null {
    return this.activePvpDuel;
  }

  getActiveDojoChallenge(): DojoChallengeSnapshot | null {
    return this.activeDojoChallenge;
  }

  getActiveExpedition(): CoopExpeditionSnapshot | null {
    return this.activeExpedition;
  }

  getLastError(): MultiplayerErrorEvent | null {
    return this.lastError;
  }

  getPingMs(): number {
    return this.lastPingMs;
  }

  getDefaultServerWsUrl(mode: RuntimeNetworkMode = this.runtimeMode, lanHostOverride?: string): string {
    if (mode === 'offline' || this.buildProfile === 'offline_strict') return '';
    if (mode === 'lan_only') {
      const host = (lanHostOverride || '').trim();
      if (host) {
        if (host.startsWith('ws://') || host.startsWith('wss://')) {
          return host.includes('/ws/multiplayer') ? host : `${host.replace(/\/+$/, '')}/ws/multiplayer`;
        }
        const cleaned = host.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
        const withPort = cleaned.includes(':') ? cleaned : `${cleaned}:8080`;
        return `ws://${withPort}/ws/multiplayer`;
      }
      if (typeof window !== 'undefined' && window.location?.host) {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${proto}//${window.location.host}/ws/multiplayer`;
      }
      return 'ws://127.0.0.1:8080/ws/multiplayer';
    }

    if (typeof window !== 'undefined' && window.location?.host) {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${window.location.host}/ws/multiplayer`;
    }
    return 'ws://127.0.0.1:8080/ws/multiplayer';
  }

  /**
   * Optional Desktop Tauri Rust LAN host start (strictly no-op on web or offline builds).
   */
  async startDesktopLanHost(port = 8765): Promise<DesktopLanHostInfo | null> {
    if (this.buildProfile === 'offline_strict' || !isDesktopRuntime()) return null;
    return invokeDesktop<DesktopLanHostInfo>('start_lan_host', { port });
  }

  async stopDesktopLanHost(): Promise<void> {
    if (!isDesktopRuntime()) return;
    await invokeDesktop<void>('stop_lan_host');
  }

  async getDesktopLanInfo(): Promise<DesktopLanHostInfo | null> {
    if (this.buildProfile === 'offline_strict' || !isDesktopRuntime()) return null;
    return invokeDesktop<DesktopLanHostInfo>('get_lan_info');
  }

  private async fetchDualStackProbeTokens(wsUrl: string): Promise<string[]> {
    if (this.buildProfile === 'offline_strict' || this.runtimeMode === 'offline') return [];
    try {
      const parsed = new URL(wsUrl);
      const httpProto = parsed.protocol === 'wss:' ? 'https:' : 'http:';
      const probeUrl = `${httpProto}//${parsed.host}/api/net-probe`;
      const res = await fetch(probeUrl, { cache: 'no-store' });
      if (!res.ok) return [];
      const data = (await res.json()) as { token?: string };
      return data.token ? [data.token] : [];
    } catch {
      return [];
    }
  }

  async connect(explicitWsUrl?: string): Promise<boolean> {
    if (this.buildProfile === 'offline_strict' || this.runtimeMode === 'offline') {
      this.emitError({
        code: 'ERR_OFFLINE_STRICT',
        message: 'Offline (No Connections) mode is active. Switch to Local LAN or Same-Wi-Fi Room first.',
      });
      return false;
    }

    const wsUrl = explicitWsUrl || this.getDefaultServerWsUrl(this.runtimeMode);
    const originHost = typeof window !== 'undefined' ? window.location?.hostname : undefined;
    const check = validateClientConnectUrl(wsUrl, this.runtimeMode, this.buildProfile, originHost);
    if (!check.allowed) {
      this.emitError({
        code: check.code ?? 'ERR_NETWORK_MISMATCH',
        message: check.message ?? 'Connection blocked by Same-Network Policy.',
      });
      return false;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.currentUrl === wsUrl) {
      return true;
    }

    this.disconnectSocketOnly();
    this.currentUrl = wsUrl;
    this.lifecycle = 'connecting';
    this.lastError = null;
    this.notifyState();

    return new Promise<boolean>((resolve) => {
      let settled = false;
      try {
        const ws = new WebSocket(wsUrl);
        this.ws = ws;

        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            try { ws.close(); } catch { /* ignore */ }
            this.lifecycle = 'disconnected';
            this.emitError({
              code: 'ERR_CONNECTION_FAILED',
              message: `Could not reach multiplayer host at ${wsUrl}.`,
            });
            resolve(false);
          }
        }, 5000);

        ws.onopen = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          this.lifecycle = 'connected';
          this.startHeartbeat();
          this.notifyState();
          resolve(true);
        };

        ws.onmessage = (ev) => {
          this.handleIncomingRaw(String(ev.data ?? ''));
        };

        ws.onerror = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timeout);
            this.lifecycle = 'disconnected';
            this.emitError({
              code: 'ERR_CONNECTION_FAILED',
              message: `Unable to connect to ${wsUrl}. Check that both devices are on the same network.`,
            });
            resolve(false);
          }
        };

        ws.onclose = () => {
          this.stopHeartbeat();
          if (this.ws === ws) {
            this.ws = null;
          }
          if (this.runtimeMode !== 'offline') {
            this.lifecycle = 'disconnected';
          }
          this.room = null;
          this.peerPresences.clear();
          this.activeTrade = null;
          this.activeCoopBattle = null;
          this.activePvpDuel = null;
          this.activeDojoChallenge = null;
          this.notifyState();
          this.notifyPresences();
        };
      } catch (err) {
        if (!settled) {
          settled = true;
          this.lifecycle = 'disconnected';
          this.emitError({
            code: 'ERR_CONNECTION_FAILED',
            message: err instanceof Error ? err.message : 'Failed to open WebSocket.',
          });
          resolve(false);
        }
      }
    });
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingIntervalId = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.send({ type: 'ping', ts: Date.now() });
      }
    }, 8000);
  }

  private stopHeartbeat(): void {
    if (this.pingIntervalId !== null) {
      clearInterval(this.pingIntervalId);
      this.pingIntervalId = null;
    }
  }

  private disconnectSocketOnly(): void {
    this.stopHeartbeat();
    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.onmessage = null;
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }

  disconnect(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'room:leave' });
    }
    this.disconnectSocketOnly();
    this.room = null;
    this.peerPresences.clear();
    this.activeTrade = null;
    this.activeCoopBattle = null;
    this.activePvpDuel = null;
    this.activeDojoChallenge = null;
    this.activeExpedition = null;
    this.lifecycle = this.runtimeMode === 'offline' ? 'offline' : 'disconnected';
    this.notifyState();
    this.notifyPresences();
  }

  send(msg: ClientToServerMessage): boolean {
    if (this.buildProfile === 'offline_strict' || this.runtimeMode === 'offline') return false;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }

  // ==================== HIGH-LEVEL ROOM ACTIONS ====================

  async createRoom(opts: {
    save: PlayerSaveData;
    config?: Partial<MultiplayerRoomConfig>;
    pin?: string;
    wsUrl?: string;
  }): Promise<boolean> {
    const ok = await this.connect(opts.wsUrl);
    if (!ok) return false;
    const tokens = await this.fetchDualStackProbeTokens(this.currentUrl);
    const profile = buildProfileHandshakeFromSave(opts.save);
    return this.send({
      type: 'room:create',
      profile,
      config: opts.config,
      pin: opts.pin,
      dualStackTokens: tokens,
    });
  }

  async joinRoom(opts: {
    save: PlayerSaveData;
    roomCode: string;
    pin?: string;
    wsUrl?: string;
  }): Promise<boolean> {
    const code = normalizeRoomCode(opts.roomCode);
    if (code.length < 4) {
      this.emitError({ code: 'ERR_ROOM_NOT_FOUND', message: 'Enter a valid 6-character room code.' });
      return false;
    }
    const ok = await this.connect(opts.wsUrl);
    if (!ok) return false;
    const tokens = await this.fetchDualStackProbeTokens(this.currentUrl);
    const profile = buildProfileHandshakeFromSave(opts.save);
    return this.send({
      type: 'room:join',
      roomCode: code,
      profile,
      pin: opts.pin,
      dualStackTokens: tokens,
    });
  }

  updateRoomConfig(config: Partial<MultiplayerRoomConfig>): boolean {
    return this.send({ type: 'room:update_config', config });
  }

  setRoomLocked(locked: boolean): boolean {
    return this.send({ type: 'room:set_lock', locked });
  }

  kickPeer(targetPeerId: string): boolean {
    return this.send({ type: 'room:kick', targetPeerId });
  }

  sendPresence(
    presence: Omit<OverworldPlayerPresence, 'peerId' | 'ts'>,
    profile?: Partial<PeerProfileHandshake>
  ): boolean {
    return this.send({ type: 'presence:update', presence, profile });
  }

  sendEmote(emoteId: QuickEmoteId, mapId: string, viewMode: OverworldViewMode): boolean {
    return this.send({ type: 'emote:send', emoteId, mapId, viewMode });
  }

  sendPartyInvite(
    targetPeerId: string,
    message: string,
    mapId: string,
    biome: BiomeId,
    viewMode: OverworldViewMode
  ): boolean {
    return this.send({ type: 'party:invite', targetPeerId, message, mapId, biome, viewMode });
  }

  // Trade actions
  inviteTrade(targetPeerId: string): boolean {
    return this.send({ type: 'trade:invite', targetPeerId });
  }

  respondTrade(tradeId: string, accept: boolean): boolean {
    return this.send({ type: 'trade:respond', tradeId, accept });
  }

  setTradeOffer(
    tradeId: string,
    monster: PartyMonster | null,
    from: 'party' | 'box' | null,
    canTradeAway: boolean
  ): boolean {
    return this.send({ type: 'trade:set_offer', tradeId, monster, from, canTradeAway });
  }

  setTradeLock(tradeId: string, locked: boolean): boolean {
    return this.send({ type: 'trade:set_lock', tradeId, locked });
  }

  confirmTrade(tradeId: string): boolean {
    return this.send({ type: 'trade:confirm', tradeId });
  }

  cancelTrade(tradeId: string): boolean {
    return this.send({ type: 'trade:cancel', tradeId });
  }

  // Co-op Battle actions
  startCoopBattle(payload: CoopBattleStartPayload, invitedPeerIds?: string[]): boolean {
    return this.send({ type: 'coop:start', payload, invitedPeerIds });
  }

  joinCoopBattle(battleId: string, squad: CoopPartyMemberSnapshot[]): boolean {
    return this.send({ type: 'coop:join', battleId, squad });
  }

  sendCoopWordCast(payload: CoopWordCastPayload): boolean {
    return this.send({ type: 'coop:cast_word', payload });
  }

  sendCoopParry(battleId: string, parryId: string, success: boolean, isCover: boolean): boolean {
    return this.send({ type: 'coop:parry', battleId, parryId, success, isCover });
  }

  sendCoopGrandVerseClause(battleId: string, clauseIndex: number, typos: number): boolean {
    return this.send({ type: 'coop:grand_verse_clause', battleId, clauseIndex, typos });
  }

  sendCoopSwap(battleId: string, squadIndex: number): boolean {
    return this.send({ type: 'coop:swap', battleId, squadIndex });
  }

  sendCoopHeal(battleId: string, squadIndex: number, healAmount: number, revive = false): boolean {
    return this.send({ type: 'coop:heal_self', battleId, squadIndex, healAmount, revive });
  }

  sendCoopCatchResult(battleId: string, caught: boolean, pristine: boolean): boolean {
    return this.send({ type: 'coop:catch_result', battleId, caught, pristine });
  }

  leaveCoopBattle(battleId: string): boolean {
    this.activeCoopBattle = null;
    return this.send({ type: 'coop:leave', battleId });
  }

  // PvP actions
  invitePvp(
    targetPeerId: string,
    config: PvpDuelConfig,
    squad: CoopPartyMemberSnapshot[],
    biomeId: BiomeId
  ): boolean {
    return this.send({ type: 'pvp:invite', targetPeerId, config, squad, biomeId });
  }

  respondPvp(inviteId: string, accept: boolean, squad?: CoopPartyMemberSnapshot[]): boolean {
    return this.send({ type: 'pvp:respond', inviteId, accept, squad });
  }

  sendPvpWordCast(opts: {
    duelId: string;
    moveId: string;
    word: string;
    wordWpm: number;
    typos: number;
    elapsedMs: number;
    useFlowCrit: boolean;
  }): boolean {
    return this.send({ type: 'pvp:cast_word', ...opts });
  }

  sendPvpParry(duelId: string, parryId: string, success: boolean): boolean {
    return this.send({ type: 'pvp:parry', duelId, parryId, success });
  }

  sendPvpSwap(duelId: string, squadIndex: number): boolean {
    return this.send({ type: 'pvp:swap', duelId, squadIndex });
  }

  forfeitPvp(duelId: string): boolean {
    return this.send({ type: 'pvp:forfeit', duelId });
  }

  // Dojo Sprint & Relay
  startDojoChallenge(kind: DojoChallengeKind, biomeId: BiomeId, words: string[], targetTimeMs: number): boolean {
    return this.send({ type: 'dojo:start', kind, biomeId, words, targetTimeMs });
  }

  joinDojoChallenge(challengeId: string): boolean {
    return this.send({ type: 'dojo:join', challengeId });
  }

  beginDojoChallenge(challengeId: string): boolean {
    return this.send({ type: 'dojo:begin', challengeId });
  }

  sendDojoProgress(
    challengeId: string,
    wordsCompleted: number,
    typos: number,
    wpm: number,
    finished: boolean
  ): boolean {
    return this.send({ type: 'dojo:progress', challengeId, wordsCompleted, typos, wpm, finished });
  }

  leaveDojoChallenge(challengeId: string): boolean {
    this.activeDojoChallenge = null;
    return this.send({ type: 'dojo:leave', challengeId });
  }

  // Co-op Expeditions
  startCoopExpedition(run: RunSnapshot): boolean {
    return this.send({ type: 'expedition:start', run });
  }

  voteExpeditionNode(expeditionId: string, nodeId: string): boolean {
    return this.send({ type: 'expedition:vote', expeditionId, nodeId });
  }

  advanceCoopExpedition(expeditionId: string, run: RunSnapshot, selectedNodeId: string | null): boolean {
    return this.send({ type: 'expedition:advance', expeditionId, run, selectedNodeId });
  }

  leaveCoopExpedition(expeditionId: string): boolean {
    this.activeExpedition = null;
    return this.send({ type: 'expedition:leave', expeditionId });
  }

  // ==================== INCOMING DISPATCH ====================

  private handleIncomingRaw(raw: string): void {
    let msg: ServerToClientMessage;
    try {
      msg = JSON.parse(raw) as ServerToClientMessage;
    } catch {
      return;
    }

    switch (msg.type) {
      case 'pong':
        this.lastPingMs = Math.max(0, Date.now() - msg.ts);
        return;
      case 'error':
        this.emitError({ code: msg.code, message: msg.message });
        return;
      case 'room:state':
        this.room = msg.room;
        this.lastError = null;
        this.notifyState();
        return;
      case 'room:kicked':
        this.room = null;
        this.peerPresences.clear();
        this.emitError({ code: 'ERR_ROOM_LOCKED', message: msg.reason });
        this.notifyPresences();
        return;
      case 'presence:snapshot':
        this.peerPresences.clear();
        for (const p of msg.peers) this.peerPresences.set(p.peerId, p);
        this.notifyPresences();
        return;
      case 'presence:delta':
        this.peerPresences.set(msg.peer.peerId, msg.peer);
        this.notifyPresences();
        return;
      case 'presence:remove':
        this.peerPresences.delete(msg.peerId);
        this.notifyPresences();
        return;
      case 'emote:event':
        for (const l of this.emoteListeners) try { l(msg.event); } catch { /* isolate */ }
        return;
      case 'party:invited':
        for (const l of this.partyInviteListeners) try { l(msg); } catch { /* isolate */ }
        return;
      case 'trade:update':
        this.activeTrade =
          msg.session.phase === 'cancelled' || msg.session.phase === 'aborted' || msg.session.phase === 'committed'
            ? null
            : msg.session;
        for (const l of this.tradeListeners) try { l(msg.session); } catch { /* isolate */ }
        this.notifyState();
        return;
      case 'trade:commit':
        this.activeTrade = null;
        for (const l of this.tradeCommitListeners) try { l(msg.receipt); } catch { /* isolate */ }
        this.notifyState();
        return;
      case 'coop:invite':
        for (const l of this.coopInviteListeners) try { l(msg); } catch { /* isolate */ }
        return;
      case 'coop:state':
        this.activeCoopBattle = msg.battle;
        for (const l of this.coopStateListeners) try { l(msg.battle, false); } catch { /* isolate */ }
        return;
      case 'coop:ended':
        this.activeCoopBattle = null;
        for (const l of this.coopStateListeners) try { l(msg.battle, true); } catch { /* isolate */ }
        return;
      case 'pvp:invited':
        for (const l of this.pvpInviteListeners) try { l(msg); } catch { /* isolate */ }
        return;
      case 'pvp:state':
        this.activePvpDuel = msg.duel;
        for (const l of this.pvpStateListeners) try { l(msg.duel, false); } catch { /* isolate */ }
        return;
      case 'pvp:ended':
        this.activePvpDuel = null;
        for (const l of this.pvpStateListeners) try { l(msg.duel, true); } catch { /* isolate */ }
        return;
      case 'dojo:state':
        this.activeDojoChallenge = msg.challenge;
        for (const l of this.dojoListeners) try { l(msg.challenge); } catch { /* isolate */ }
        return;
      case 'expedition:state':
        this.activeExpedition = msg.expedition;
        for (const l of this.expeditionListeners) try { l(msg.expedition); } catch { /* isolate */ }
        return;
    }
  }

  private emitError(err: MultiplayerErrorEvent): void {
    this.lastError = err;
    for (const l of this.errorListeners) try { l(err); } catch { /* isolate */ }
    this.notifyState();
  }

  private notifyState(): void {
    for (const l of this.stateListeners) try { l(); } catch { /* isolate */ }
  }

  private notifyPresences(): void {
    const snap = this.getPeerPresences();
    for (const l of this.presenceListeners) try { l(snap); } catch { /* isolate */ }
  }

  // ==================== SUBSCRIPTIONS ====================

  onStateChanged(listener: () => void): Unsubscribe {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  onPresencesChanged(listener: (peers: OverworldPlayerPresence[]) => void): Unsubscribe {
    this.presenceListeners.add(listener);
    return () => this.presenceListeners.delete(listener);
  }

  onEmote(listener: (evt: EmoteBroadcastEvent) => void): Unsubscribe {
    this.emoteListeners.add(listener);
    return () => this.emoteListeners.delete(listener);
  }

  onPartyInvite(listener: (evt: PartyInviteEvent) => void): Unsubscribe {
    this.partyInviteListeners.add(listener);
    return () => this.partyInviteListeners.delete(listener);
  }

  onTradeUpdate(listener: (session: TradeSessionSnapshot) => void): Unsubscribe {
    this.tradeListeners.add(listener);
    return () => this.tradeListeners.delete(listener);
  }

  onTradeCommit(listener: (receipt: TradeCommitReceipt) => void): Unsubscribe {
    this.tradeCommitListeners.add(listener);
    return () => this.tradeCommitListeners.delete(listener);
  }

  onCoopInvite(listener: (evt: CoopInviteEvent) => void): Unsubscribe {
    this.coopInviteListeners.add(listener);
    return () => this.coopInviteListeners.delete(listener);
  }

  onCoopBattleUpdate(listener: (battle: CoopBattleStateSnapshot, ended?: boolean) => void): Unsubscribe {
    this.coopStateListeners.add(listener);
    return () => this.coopStateListeners.delete(listener);
  }

  onPvpInvite(listener: (evt: PvpInviteEvent) => void): Unsubscribe {
    this.pvpInviteListeners.add(listener);
    return () => this.pvpInviteListeners.delete(listener);
  }

  onPvpUpdate(listener: (duel: PvpBattleStateSnapshot, ended?: boolean) => void): Unsubscribe {
    this.pvpStateListeners.add(listener);
    return () => this.pvpStateListeners.delete(listener);
  }

  onDojoChallengeUpdate(listener: (challenge: DojoChallengeSnapshot) => void): Unsubscribe {
    this.dojoListeners.add(listener);
    return () => this.dojoListeners.delete(listener);
  }

  onExpeditionUpdate(listener: (expedition: CoopExpeditionSnapshot) => void): Unsubscribe {
    this.expeditionListeners.add(listener);
    return () => this.expeditionListeners.delete(listener);
  }

  onError(listener: (err: MultiplayerErrorEvent) => void): Unsubscribe {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }
}

export const multiplayerClient = new MultiplayerClientController();
