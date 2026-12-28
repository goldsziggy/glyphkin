import type {
  AetherPool,
  BiomeId,
  CharacterAnimAction,
  CharacterDirection,
  ElementType,
  EncounterRank,
  PartyMonster,
  PlayerAppearanceState,
  RunSnapshot,
  TrainerPersonaDef,
} from '../types';

export type BuildNetworkProfile = 'offline_strict' | 'offline_lan' | 'hybrid_deployed';
export type RuntimeNetworkMode = 'offline' | 'lan_only' | 'same_network';
export type ConnectionLifecycleState =
  | 'offline'
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export type MultiplayerDifficultyPresetId = 'casual' | 'balanced' | 'heroic' | 'custom';
export type EnemyTempoMode = 'slowest_player' | 'team_average' | 'fastest_player' | 'cozy_sync';
export type SimultaneousEnemyPolicy = 'standard' | 'scaled_by_players' | 'full_3';
export type LevelSyncMode = 'none' | 'bolster_underleveled' | 'sync_to_encounter';
export type PvpLevelCapMode = 'raw' | 'cap_25' | 'cap_50' | 'match_lower';
export type PvpWpmHandicapMode = 'off' | 'relative_avg';
export type WarpPolicy = 'unlocked_regions_only' | 'follow_anywhere';

export interface MultiplayerRoomConfig {
  presetId: MultiplayerDifficultyPresetId;
  maxPlayers: 2 | 3 | 4;
  hpPerExtraPlayer: number; // 0.25 .. 1.50
  atkPerExtraPlayer: number; // 0.00 .. 0.35
  bossPoisePerExtraPlayer: number; // 0 .. 3
  simultaneousEnemies: SimultaneousEnemyPolicy;
  enemyTempoMode: EnemyTempoMode;
  enemyTempoScale: number; // 0.60 .. 1.50
  levelSyncMode: LevelSyncMode;
  rewardBonusPct: number; // 0 .. 50
  pvpLevelCap: PvpLevelCapMode;
  pvpWpmHandicap: PvpWpmHandicapMode;
  pvpAllowOnePotion: boolean;
  warpPolicy: WarpPolicy;
}

export type PlayerActivityStatus =
  | 'exploring'
  | 'in_battle'
  | 'in_pvp'
  | 'trading'
  | 'in_gym'
  | 'in_dojo'
  | 'in_expedition'
  | 'party_ready';

export type OverworldViewMode = 'exterior' | 'gym' | 'dojo';

export type QuickEmoteId =
  | 'team_up'
  | 'gym_time'
  | 'trade'
  | 'duel'
  | 'nice_parry'
  | 'wait_up';

export interface QuickEmoteDef {
  id: QuickEmoteId;
  hotkey: '1' | '2' | '3' | '4' | '5' | '6';
  icon: string;
  label: string;
}

export const QUICK_EMOTES: readonly QuickEmoteDef[] = [
  { id: 'team_up', hotkey: '1', icon: '🤝', label: "Let's team up!" },
  { id: 'gym_time', hotkey: '2', icon: '🏆', label: 'Gym time!' },
  { id: 'trade', hotkey: '3', icon: '🔄', label: 'Want to trade?' },
  { id: 'duel', hotkey: '4', icon: '⚔️', label: 'Friendly duel?' },
  { id: 'nice_parry', hotkey: '5', icon: '✨', label: 'Nice parry!' },
  { id: 'wait_up', hotkey: '6', icon: '👋', label: 'Wait up!' },
] as const;

export interface LeadMonsterPreview {
  monsterId: string;
  name: string;
  level: number;
  element: ElementType;
  pristineBond: boolean;
  currentHp: number;
  maxHp: number;
}

export interface RoomPeerSummary {
  peerId: string;
  name: string;
  appearance: PlayerAppearanceState;
  isHost: boolean;
  rollingWpm: number;
  mapId: string;
  biome: BiomeId;
  viewMode: OverworldViewMode;
  status: PlayerActivityStatus;
  activeBattleId?: string | null;
  activeBattleLabel?: string | null;
  leadMonster: LeadMonsterPreview | null;
  sealsCount: number;
  joinedAt: number;
}

export interface OverworldPlayerPresence {
  peerId: string;
  mapId: string;
  biome: BiomeId;
  viewMode: OverworldViewMode;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: CharacterDirection;
  anim: CharacterAnimAction;
  status: PlayerActivityStatus;
  activeBattleId?: string | null;
  activeBattleLabel?: string | null;
  ts: number;
}

export interface EmoteBroadcastEvent {
  peerId: string;
  peerName: string;
  emoteId: QuickEmoteId;
  mapId: string;
  viewMode: OverworldViewMode;
  ts: number;
}

export interface RoomStateSnapshot {
  roomCode: string;
  policyMode: RuntimeNetworkMode;
  locked: boolean;
  hasPin: boolean;
  hostPeerId: string;
  selfPeerId: string;
  config: MultiplayerRoomConfig;
  peers: RoomPeerSummary[];
  lanAddresses?: string[];
  createdAt: number;
}

// ==================== ATOMIC 2PC TRADING ====================

export type TradePhase =
  | 'invited'
  | 'negotiating'
  | 'locked'
  | 'committing'
  | 'committed'
  | 'cancelled'
  | 'aborted';

export interface TradeParticipantState {
  peerId: string;
  peerName: string;
  offeredMonster: PartyMonster | null;
  offeredFrom: 'party' | 'box' | null;
  locked: boolean;
  confirmed: boolean;
  canTradeAway: boolean;
}

export interface TradeSessionSnapshot {
  tradeId: string;
  phase: TradePhase;
  initiatorPeerId: string;
  partnerPeerId: string;
  participants: Record<string, TradeParticipantState>;
  updatedAt: number;
  reason?: string;
}

export interface TradeCommitReceipt {
  tradeTxId: string;
  tradeId: string;
  committedAt: number;
  fromPeerId: string;
  fromPeerName: string;
  toPeerId: string;
  toPeerName: string;
  sentMonsterUid: string;
  receivedMonster: PartyMonster;
}

// ==================== CO-OP BATTLE ====================

export type CoopEncounterKind = 'wild' | 'trainer' | 'alpha' | 'mythical' | 'gym_acolyte' | 'gym_master' | 'expedition';

export interface CoopPartyMemberSnapshot {
  uid: string;
  monsterId: string;
  name: string;
  element: ElementType;
  level: number;
  effectiveLevel: number;
  currentHp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  pristineBond: boolean;
  moves: string[];
  inkBlotHp: number;
  shieldHp: number;
}

export interface CoopPlayerSlotState {
  peerId: string;
  peerName: string;
  appearancePresetId: string;
  rollingWpm: number;
  squad: CoopPartyMemberSnapshot[];
  activeSquadIndex: number;
  flow: number;
  connected: boolean;
  wordsTyped: number;
  totalTypos: number;
  parriesLanded: number;
  coverParriesLanded: number;
  damageDealt: number;
  cozyTurnReady: boolean;
  catchAttempted: boolean;
  catchSuccess: boolean;
}

export interface CoopEnemySlotState {
  slotIndex: number;
  monsterId: string;
  name: string;
  element: ElementType;
  level: number;
  currentHp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  isBoss: boolean;
  isAlpha: boolean;
  terraShielded: boolean;
  attackIntervalMs: number;
  attackChargeMs: number;
  stunMs: number;
  poiseCurrent: number;
  poiseMax: number;
  staggeredMs: number;
  intentMoveId: string;
  intentMoveName: string;
  intentMovePower: number;
  intentMoveElement: ElementType | 'Universal' | 'Neutral';
  intentTargetPeerId: string;
}

export interface CoopParryAlert {
  parryId: string;
  attackerSlotIndex: number;
  attackerName: string;
  targetPeerId: string;
  targetPeerName: string;
  moveId: string;
  moveName: string;
  movePower: number;
  moveElement: ElementType | 'Universal' | 'Neutral';
  parryWord: string;
  coverWord: string;
  durationMs: number;
  remainingMs: number;
  resolved: boolean;
  resolvedByPeerId?: string;
  wasCover?: boolean;
}

export interface TeamGrandVerseClause {
  peerId: string;
  peerName: string;
  phrase: string;
  completed: boolean;
  completedByPeerId?: string;
}

export interface TeamGrandVerseState {
  active: boolean;
  bossName: string;
  bossSlotIndex: number;
  clauses: TeamGrandVerseClause[];
  durationMs: number;
  remainingMs: number;
  shattered: boolean;
}

export interface CoopBattleStateSnapshot {
  battleId: string;
  kind: CoopEncounterKind;
  biomeId: BiomeId;
  mapId: string;
  label: string;
  seed: number;
  phase: 'intro' | 'active' | 'victory' | 'defeat';
  trainerId?: string;
  trainerOverride?: Partial<TrainerPersonaDef>;
  encounterRank?: EncounterRank;
  isExpedition: boolean;
  aetherPool?: AetherPool;
  players: CoopPlayerSlotState[];
  enemies: CoopEnemySlotState[];
  enemyReserveQueue: Array<{ monsterId: string; level: number; isBoss: boolean; isAlpha: boolean }>;
  activeParries: CoopParryAlert[];
  grandVerse: TeamGrandVerseState | null;
  grandVerseTriggered: boolean;
  teamFlowLinkCount: number;
  lastLinkPeerId: string | null;
  catchableWild: boolean;
  catchUnlocked: boolean;
  rewardMultiplier: number;
  scalingSummary: string;
  lastEventText?: string;
  tickSeq: number;
}

export interface CoopBattleStartPayload {
  kind: CoopEncounterKind;
  biomeId: BiomeId;
  mapId: string;
  label: string;
  enemyIds: string[];
  enemyLevel: number;
  trainerId?: string;
  trainerOverride?: Partial<TrainerPersonaDef>;
  encounterRank?: EncounterRank;
  rematchTier?: number;
  isExpedition?: boolean;
  nodeId?: string;
  initialSquad: CoopPartyMemberSnapshot[];
}

export interface CoopWordCastPayload {
  battleId: string;
  moveId: string;
  word: string;
  wordWpm: number;
  typos: number;
  elapsedMs: number;
  targetEnemySlot: number;
  useFlowCrit: boolean;
}

// ==================== REAL-TIME PVP ====================

export interface PvpDuelConfig {
  mode: '1v1' | '2v2';
  levelCap: PvpLevelCapMode;
  wpmHandicap: PvpWpmHandicapMode;
  allowOnePotion: boolean;
}

export interface PvpIncomingParryState {
  parryId: string;
  fromPeerId: string;
  fromPeerName: string;
  targetPeerId: string;
  moveId: string;
  moveName: string;
  moveElement: ElementType | 'Universal' | 'Neutral';
  rawDamage: number;
  parryWord: string;
  durationMs: number;
  remainingMs: number;
}

export interface PvpSidePlayerState {
  peerId: string;
  peerName: string;
  appearancePresetId: string;
  team: 0 | 1;
  rollingWpm: number;
  squad: CoopPartyMemberSnapshot[];
  activeSquadIndex: number;
  flow: number;
  potionsUsed: number;
  wordsTyped: number;
  totalTypos: number;
  parriesLanded: number;
  damageDealt: number;
  connected: boolean;
}

export interface PvpBattleStateSnapshot {
  duelId: string;
  config: PvpDuelConfig;
  biomeId: BiomeId;
  seed: number;
  phase: 'countdown' | 'active' | 'finished';
  countdownMs: number;
  players: PvpSidePlayerState[];
  pendingParries: PvpIncomingParryState[];
  winnerTeam: 0 | 1 | null;
  winnerNames: string[];
  lastEventText?: string;
  tickSeq: number;
}

// ==================== DOJO SPRINT & RELAY ====================

export type DojoChallengeKind = 'sprint' | 'relay';

export interface DojoRunnerState {
  peerId: string;
  peerName: string;
  appearancePresetId: string;
  wordsCompleted: number;
  totalWords: number;
  typos: number;
  wpm: number;
  accuracyPct: number;
  score: number;
  finishedAtMs: number | null;
}

export interface DojoChallengeSnapshot {
  challengeId: string;
  kind: DojoChallengeKind;
  biomeId: BiomeId;
  seed: number;
  phase: 'lobby' | 'countdown' | 'active' | 'finished';
  words: string[];
  runners: DojoRunnerState[];
  /** For relay mode: index into runners currently typing the active baton leg */
  activeRelayRunnerIndex: number;
  relayWordsPerLeg: number;
  targetTimeMs: number;
  elapsedMs: number;
  countdownMs: number;
  relaySuccess?: boolean;
  rewardNibs: number;
}

// ==================== CO-OP ROGUELITE EXPEDITIONS ====================

export interface CoopExpeditionSnapshot {
  expeditionId: string;
  seed: number;
  hostPeerId: string;
  phase: 'voting' | 'in_node' | 'completed' | 'failed';
  run: RunSnapshot;
  votesByPeerId: Record<string, string>;
  voteDeadlineMs: number | null;
  selectedNodeId: string | null;
  activeBattleId: string | null;
  participantPeerIds: string[];
}

// ==================== PROTOCOL MESSAGES ====================

export type NetworkRejectionCode =
  | 'ERR_OFFLINE_STRICT'
  | 'ERR_LAN_ONLY'
  | 'ERR_NETWORK_MISMATCH'
  | 'ERR_PROXY_FORBIDDEN'
  | 'ERR_ROOM_NOT_FOUND'
  | 'ERR_ROOM_LOCKED'
  | 'ERR_ROOM_FULL'
  | 'ERR_BAD_PIN'
  | 'ERR_INVALID_PAYLOAD'
  | 'ERR_RATE_LIMITED';

export interface PeerProfileHandshake {
  name: string;
  appearance: PlayerAppearanceState;
  rollingWpm: number;
  mapId: string;
  biome: BiomeId;
  viewMode: OverworldViewMode;
  leadMonster: LeadMonsterPreview | null;
  sealsCount: number;
}

export type ClientToServerMessage =
  | {
      type: 'room:create';
      profile: PeerProfileHandshake;
      config?: Partial<MultiplayerRoomConfig>;
      pin?: string;
      dualStackTokens?: string[];
    }
  | {
      type: 'room:join';
      roomCode: string;
      profile: PeerProfileHandshake;
      pin?: string;
      dualStackTokens?: string[];
    }
  | { type: 'room:leave' }
  | { type: 'room:update_config'; config: Partial<MultiplayerRoomConfig> }
  | { type: 'room:set_lock'; locked: boolean }
  | { type: 'room:kick'; targetPeerId: string }
  | { type: 'presence:update'; presence: Omit<OverworldPlayerPresence, 'peerId' | 'ts'>; profile?: Partial<PeerProfileHandshake> }
  | { type: 'emote:send'; emoteId: QuickEmoteId; mapId: string; viewMode: OverworldViewMode }
  | { type: 'party:invite'; targetPeerId: string; message: string; mapId: string; biome: BiomeId; viewMode: OverworldViewMode }
  | { type: 'trade:invite'; targetPeerId: string }
  | { type: 'trade:respond'; tradeId: string; accept: boolean }
  | { type: 'trade:set_offer'; tradeId: string; monster: PartyMonster | null; from: 'party' | 'box' | null; canTradeAway: boolean }
  | { type: 'trade:set_lock'; tradeId: string; locked: boolean }
  | { type: 'trade:confirm'; tradeId: string }
  | { type: 'trade:cancel'; tradeId: string }
  | { type: 'coop:start'; payload: CoopBattleStartPayload; invitedPeerIds?: string[] }
  | { type: 'coop:join'; battleId: string; squad: CoopPartyMemberSnapshot[] }
  | { type: 'coop:cast_word'; payload: CoopWordCastPayload }
  | { type: 'coop:parry'; battleId: string; parryId: string; success: boolean; isCover: boolean }
  | { type: 'coop:grand_verse_clause'; battleId: string; clauseIndex: number; typos: number }
  | { type: 'coop:swap'; battleId: string; squadIndex: number }
  | { type: 'coop:heal_self'; battleId: string; squadIndex: number; healAmount: number; revive: boolean }
  | { type: 'coop:catch_result'; battleId: string; caught: boolean; pristine: boolean }
  | { type: 'coop:leave'; battleId: string }
  | { type: 'pvp:invite'; targetPeerId: string; config: PvpDuelConfig; squad: CoopPartyMemberSnapshot[]; biomeId: BiomeId }
  | { type: 'pvp:respond'; inviteId: string; accept: boolean; squad?: CoopPartyMemberSnapshot[] }
  | { type: 'pvp:cast_word'; duelId: string; moveId: string; word: string; wordWpm: number; typos: number; elapsedMs: number; useFlowCrit: boolean }
  | { type: 'pvp:parry'; duelId: string; parryId: string; success: boolean }
  | { type: 'pvp:swap'; duelId: string; squadIndex: number }
  | { type: 'pvp:forfeit'; duelId: string }
  | { type: 'dojo:start'; kind: DojoChallengeKind; biomeId: BiomeId; words: string[]; targetTimeMs: number }
  | { type: 'dojo:join'; challengeId: string }
  | { type: 'dojo:begin'; challengeId: string }
  | { type: 'dojo:progress'; challengeId: string; wordsCompleted: number; typos: number; wpm: number; finished: boolean }
  | { type: 'dojo:leave'; challengeId: string }
  | { type: 'expedition:start'; run: RunSnapshot }
  | { type: 'expedition:vote'; expeditionId: string; nodeId: string }
  | { type: 'expedition:advance'; expeditionId: string; run: RunSnapshot; selectedNodeId: string | null }
  | { type: 'expedition:leave'; expeditionId: string }
  | { type: 'ping'; ts: number };

export type ServerToClientMessage =
  | { type: 'error'; code: NetworkRejectionCode; message: string }
  | { type: 'room:state'; room: RoomStateSnapshot }
  | { type: 'room:kicked'; reason: string }
  | { type: 'presence:snapshot'; peers: OverworldPlayerPresence[] }
  | { type: 'presence:delta'; peer: OverworldPlayerPresence }
  | { type: 'presence:remove'; peerId: string }
  | { type: 'emote:event'; event: EmoteBroadcastEvent }
  | { type: 'party:invited'; fromPeerId: string; fromPeerName: string; message: string; mapId: string; biome: BiomeId; viewMode: OverworldViewMode }
  | { type: 'trade:update'; session: TradeSessionSnapshot }
  | { type: 'trade:commit'; receipt: TradeCommitReceipt }
  | { type: 'coop:invite'; battleId: string; fromPeerId: string; fromPeerName: string; label: string; kind: CoopEncounterKind; biomeId: BiomeId }
  | { type: 'coop:state'; battle: CoopBattleStateSnapshot }
  | { type: 'coop:ended'; battleId: string; outcome: 'victory' | 'defeat' | 'aborted'; battle: CoopBattleStateSnapshot }
  | { type: 'pvp:invited'; inviteId: string; fromPeerId: string; fromPeerName: string; config: PvpDuelConfig; biomeId: BiomeId }
  | { type: 'pvp:state'; duel: PvpBattleStateSnapshot }
  | { type: 'pvp:ended'; duelId: string; duel: PvpBattleStateSnapshot }
  | { type: 'dojo:state'; challenge: DojoChallengeSnapshot }
  | { type: 'expedition:state'; expedition: CoopExpeditionSnapshot }
  | { type: 'pong'; ts: number; serverTs: number };
