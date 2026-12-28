import Phaser from 'phaser';
import type {
  BattleEvolutionRecord,
  BiomeId,
  MoveDefinition,
  PlayerSaveData,
} from '../types';
import type {
  CoopBattleStateSnapshot,
  CoopParryAlert,
  PvpBattleStateSnapshot,
  PvpIncomingParryState,
} from '../multiplayer/types';
import { BIOME_METADATA, BIOME_WORD_PACK_MAP } from '../data/biomes';
import { contentRegistry } from '../data/registry';
import { assetStreamer } from '../art/assetStreamer';
import { ensureMonsterTexture } from '../art/fallbackGuard';
import {
  awardBattleXp,
  computeBattleXpReward,
  computeCaptureChancePct,
  computeWordWpm,
  rollPerfectCatchShiny,
} from '../combat/formulas';
import { matchesGrandVerseChar } from '../combat/grandVerse';
import { getElementSkillBucket, WordPuller } from '../combat/wordPuller';
import { normalizeKeyboardLayout } from '../combat/keyboardLayout';
import { applyMonsterEvolution, resolveEvolutionTarget } from '../data/evolutionCatalog';
import {
  consumeCaptureOrb,
  grantCopperNibs,
  resolveActiveCaptureOrb,
  useFieldItem,
} from '../economy/economyEngine';
import { createPartyMonster, saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { MobileKeyboardOverlay } from '../ui/MobileKeyboardOverlay';
import { playEvolutionSequence } from '../ui/EvolutionCutscene';
import { multiplayerClient } from '../multiplayer/multiplayerClient';
import { computePvpFairCastCooldownMs } from '../data/multiplayerScaling';
import { WORLD_REGIONS, recordTrainerWin } from '../world/worldRegions';
import { ensureOverlayStyles } from '../ui/Overlays';

export interface MultiplayerBattleInitData {
  mode: 'coop' | 'pvp';
  battleId?: string;
  duelId?: string;
  biomeId?: BiomeId;
  roamingUid?: string;
  returnScene?: 'OverworldScene' | 'TrailMapScene';
}

interface LocalCardState {
  slotIndex: number;
  move: MoveDefinition;
  word: string;
  typed: string;
  typos: number;
  startedAt: number | null;
}

interface LocalCatchRitual {
  active: boolean;
  words: [string, string, string];
  wordIndex: number;
  typed: string;
  typos: number;
  perfectWords: number;
  orbId: string;
  orbName: string;
  orbBonusPct: number;
  orbShinyPct: number;
}

interface StageSpriteSlot {
  x: number;
  y: number;
  scale: number;
  depth: number;
}

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hpBarColor(ratio: number): string {
  if (ratio > 0.5) return '#42d46c';
  if (ratio > 0.25) return '#f6be41';
  return '#f25757';
}

function ensureMpBattleStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined' || document.getElementById('gk-mp-battle-css')) return;
  const style = document.createElement('style');
  style.id = 'gk-mp-battle-css';
  style.textContent = `
    .gk-mpb-root {
      position: fixed;
      inset: 0;
      z-index: 42;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: calc(10px + var(--gk-safe-top, 0px)) 14px calc(12px + var(--gk-safe-bottom, 0px));
      font-family: system-ui, -apple-system, sans-serif;
      color: #f0f6ff;
    }
    .gk-mpb-topbar {
      pointer-events: auto;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      flex-wrap: wrap;
    }
    .gk-mpb-roster-col {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 240px;
      max-width: 340px;
    }
    .gk-mpb-unit-card {
      background: rgba(12, 21, 33, 0.88);
      border: 1.5px solid rgba(114, 158, 212, 0.45);
      border-radius: 9px;
      padding: 6px 10px;
      backdrop-filter: blur(4px);
    }
    .gk-mpb-unit-card.targeted {
      border-color: #ffd754;
      box-shadow: 0 0 12px rgba(255, 215, 84, 0.35);
    }
    .gk-mpb-unit-card.self {
      border-color: #63d8ff;
    }
    .gk-mpb-hp-track {
      height: 8px;
      background: rgba(255, 255, 255, 0.12);
      border-radius: 999px;
      overflow: hidden;
      margin-top: 4px;
    }
    .gk-mpb-hp-fill {
      height: 100%;
      transition: width 0.16s ease-out;
    }
    .gk-mpb-center-hud {
      pointer-events: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      flex: 1;
      min-width: 220px;
    }
    .gk-mpb-pill {
      background: rgba(14, 24, 38, 0.92);
      border: 1.5px solid rgba(255, 215, 84, 0.6);
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 11.5px;
      font-weight: 800;
      color: #ffe89e;
      text-align: center;
    }
    .gk-mpb-event-feed {
      background: rgba(10, 17, 28, 0.82);
      border: 1px solid rgba(126, 247, 255, 0.35);
      border-radius: 8px;
      padding: 4px 10px;
      font-size: 12px;
      color: #dcf5ff;
      max-width: 480px;
      text-align: center;
    }
    .gk-mpb-alert-bar {
      pointer-events: auto;
      padding: 9px 16px;
      border-radius: 10px;
      font-weight: 900;
      text-align: center;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.55);
      animation: gkMpbPulse 0.6s ease-in-out infinite alternate;
    }
    @keyframes gkMpbPulse {
      from { transform: scale(1); }
      to { transform: scale(1.025); }
    }
    .gk-mpb-parry {
      background: linear-gradient(180deg, rgba(145, 24, 34, 0.95) 0%, rgba(88, 12, 20, 0.96) 100%);
      border: 2px solid #ff7b89;
      color: #fff2f4;
    }
    .gk-mpb-cover {
      background: linear-gradient(180deg, rgba(20, 92, 128, 0.95) 0%, rgba(12, 54, 82, 0.96) 100%);
      border: 2px solid #7ef7ff;
      color: #e6fbff;
    }
    .gk-mpb-grandverse {
      background: linear-gradient(180deg, rgba(64, 32, 108, 0.96) 0%, rgba(36, 16, 68, 0.98) 100%);
      border: 2px solid #ffd754;
      color: #fff5d6;
      padding: 12px 18px;
      border-radius: 12px;
      max-width: 680px;
      width: 92vw;
    }
    .gk-mpb-bottom {
      pointer-events: auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .gk-mpb-cards {
      display: grid;
      grid-template-columns: repeat(3, minmax(170px, 240px));
      gap: 10px;
      width: min(760px, 96vw);
      justify-content: center;
    }
    @media (max-width: 680px) {
      .gk-mpb-cards { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    }
    .gk-mpb-card {
      background: rgba(14, 24, 38, 0.93);
      border: 2px solid rgba(114, 158, 212, 0.5);
      border-radius: 10px;
      padding: 9px 11px;
      text-align: center;
      transition: border-color 0.12s, transform 0.12s;
    }
    .gk-mpb-card.locked {
      border-color: #4ade80;
      transform: translateY(-3px);
      box-shadow: 0 0 14px rgba(74, 222, 128, 0.4);
    }
    .gk-mpb-card.cooldown {
      opacity: 0.62;
      border-color: #94a3b8;
    }
    .gk-mpb-word {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 21px;
      font-weight: 900;
      letter-spacing: 0.06em;
      margin-top: 4px;
    }
    .gk-mpb-typed { color: #4ade80; }
    .gk-mpb-rest { color: #f8fafc; }
    .gk-mpb-controls {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: center;
      font-size: 11.5px;
      color: #bfd5ec;
    }
    .gk-mpb-summary-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(8, 13, 22, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      pointer-events: auto;
    }
  `;
  document.head.appendChild(style);
}

export class MultiplayerBattleScene extends Phaser.Scene {
  private initData!: MultiplayerBattleInitData;
  private save!: PlayerSaveData;
  private wordPuller = new WordPuller(12);
  private hudRoot: HTMLDivElement | null = null;
  private summaryEl: HTMLDivElement | null = null;
  private mobileKeyboard: MobileKeyboardOverlay | null = null;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;

  private coopState: CoopBattleStateSnapshot | null = null;
  private pvpState: PvpBattleStateSnapshot | null = null;
  private ended = false;
  private rewardsGranted = false;
  private lastOutcome: 'won' | 'lost' | 'pvp' = 'pvp';
  private cleanedUp = false;

  private cards: LocalCardState[] = [];
  private targetEnemySlot = 0;
  private lockKind: 'none' | 'card' | 'parry' | 'cover' | 'catch_trigger' = 'none';
  private lockedCardIdx = -1;
  private activeParryTyped = '';
  private activeParryId: string | null = null;
  private activeCoverTyped = '';
  private activeCoverParryId: string | null = null;
  private grandVerseClauseIdx = -1;
  private grandVerseTyped = '';
  private grandVerseTypos = 0;
  private catchTriggerTyped = '';
  private catchRitual: LocalCatchRitual | null = null;
  private pvpCooldownUntilMs = 0;

  private backdropImg: Phaser.GameObjects.Image | null = null;
  private stageSprites: Phaser.GameObjects.Sprite[] = [];
  private stageShadows: Phaser.GameObjects.Ellipse[] = [];
  private stageLabels: Phaser.GameObjects.Text[] = [];
  private lastStageSignature = '';

  private unsubs: Array<() => void> = [];

  constructor() {
    super('MultiplayerBattleScene');
  }

  init(data: MultiplayerBattleInitData): void {
    this.initData = data ?? { mode: 'coop', biomeId: 'HomeRowMeadows' };
    this.coopState = this.initData.mode === 'coop' ? multiplayerClient.getActiveCoopBattle() : null;
    this.pvpState = this.initData.mode === 'pvp' ? multiplayerClient.getActivePvpDuel() : null;
    this.ended = false;
    this.rewardsGranted = false;
    this.lastOutcome = this.initData.mode === 'pvp' ? 'pvp' : 'lost';
    this.cleanedUp = false;
    this.cards = [];
    this.targetEnemySlot = 0;
    this.lockKind = 'none';
    this.lockedCardIdx = -1;
    this.activeParryTyped = '';
    this.activeParryId = null;
    this.activeCoverTyped = '';
    this.activeCoverParryId = null;
    this.grandVerseClauseIdx = -1;
    this.grandVerseTyped = '';
    this.grandVerseTypos = 0;
    this.catchTriggerTyped = '';
    this.catchRitual = null;
    this.pvpCooldownUntilMs = 0;
    this.lastStageSignature = '';
  }

  create(): void {
    ensureMpBattleStyles();
    this.save = gameRuntime.save ?? saveStore.getCachedSave()!;
    gameRuntime.setScreen('battle');
    soundManager.playMusic(
      this.initData.mode === 'pvp' ? 'battle_scribe_boss_138bpm' : 'battle_early_rhodes_114bpm'
    );

    const w = this.scale.width || 1280;
    const h = this.scale.height || 800;
    this.renderBackdrop(w, h);

    this.hudRoot = document.createElement('div');
    this.hudRoot.className = 'gk-mpb-root';
    this.hudRoot.dataset.testid =
      this.initData.mode === 'pvp' ? 'mp-pvp-battle-hud' : 'mp-coop-battle-hud';
    document.body.appendChild(this.hudRoot);

    this.mobileKeyboard = new MobileKeyboardOverlay(
      document.body,
      this.save?.settings?.keyboardLayout,
      {
        onKey: (ch: string) => this.handleCharInput(ch),
        onSwap: () => this.cycleSquadSwap(),
        onSatchel: () => this.quickSatchelHeal(),
        onCatch: () => this.handleCharInput('c'),
        onUnlock: () => {
          this.resetTypingLock();
          this.renderHud();
        },
      }
    );

    this.keyHandler = (e: KeyboardEvent) => {
      if (this.cleanedUp || this.ended) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        this.cycleSquadSwap();
        return;
      }
      if (e.key === 'Enter' || e.key === 'F1') {
        e.preventDefault();
        if (this.initData.mode === 'coop') this.quickSatchelHeal();
        return;
      }
      if (this.initData.mode === 'coop' && (e.key === '1' || e.key === '2' || e.key === '3') && !this.isGrandVerseActive()) {
        const idx = Number(e.key) - 1;
        if (this.coopState?.enemies[idx] && this.coopState.enemies[idx].currentHp > 0) {
          this.targetEnemySlot = idx;
          this.renderHud();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        this.resetTypingLock();
        this.renderHud();
        return;
      }
      if (e.key.length === 1) {
        e.preventDefault();
        this.handleCharInput(e.key);
      }
    };
    window.addEventListener('keydown', this.keyHandler);

    this.unsubs.push(
      multiplayerClient.onCoopBattleUpdate((battle, isEnded) => {
        if (this.cleanedUp || this.initData.mode !== 'coop') return;
        this.coopState = battle;
        this.ensureValidTarget();
        this.rebuildMoveCardsIfNeeded();
        this.syncStageSprites();
        this.renderHud();
        if (isEnded || battle.phase === 'victory' || battle.phase === 'defeat') {
          this.handleCoopBattleEnded(battle);
        }
      }),
      multiplayerClient.onPvpUpdate((duel, isEnded) => {
        if (this.cleanedUp || this.initData.mode !== 'pvp') return;
        this.pvpState = duel;
        this.rebuildMoveCardsIfNeeded();
        this.syncStageSprites();
        this.renderHud();
        if (isEnded || duel.phase === 'finished') {
          this.handlePvpEnded(duel);
        }
      })
    );

    gameRuntime.setBattleSnapshotProvider(() => ({
      screen: 'battle',
      biome: this.getActiveBiomeId(),
      visibleMoveWords: this.cards.map((c) => c.word),
      activeParryWord: this.getMyIncomingParryWord(),
      flow: this.getMyFlow(),
    }));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    this.rebuildMoveCardsIfNeeded();
    this.syncStageSprites();
    this.renderHud();
  }

  private getActiveBiomeId(): BiomeId {
    return (
      this.coopState?.biomeId ??
      this.pvpState?.biomeId ??
      this.initData.biomeId ??
      this.save?.playerPosition?.biome ??
      'HomeRowMeadows'
    );
  }

  private getSelfPeerId(): string {
    return multiplayerClient.getSelfPeerId() || '';
  }

  private getMyFlow(): number {
    const id = this.getSelfPeerId();
    if (this.initData.mode === 'coop') {
      return this.coopState?.players.find((p) => p.peerId === id)?.flow ?? 0;
    }
    return this.pvpState?.players.find((p) => p.peerId === id)?.flow ?? 0;
  }

  private getMyActiveMonster() {
    const id = this.getSelfPeerId();
    if (this.initData.mode === 'coop') {
      const slot = this.coopState?.players.find((p) => p.peerId === id);
      return slot?.squad[slot.activeSquadIndex] ?? null;
    }
    const slot = this.pvpState?.players.find((p) => p.peerId === id);
    return slot?.squad[slot.activeSquadIndex] ?? null;
  }

  private getMyIncomingParry(): CoopParryAlert | PvpIncomingParryState | null {
    const id = this.getSelfPeerId();
    if (this.initData.mode === 'coop') {
      return (
        this.coopState?.activeParries.find((p) => !p.resolved && p.targetPeerId === id) ?? null
      );
    }
    return this.pvpState?.pendingParries.find((p) => p.targetPeerId === id) ?? null;
  }

  private getTeammateCoverParry(): CoopParryAlert | null {
    if (this.initData.mode !== 'coop') return null;
    const id = this.getSelfPeerId();
    return (
      this.coopState?.activeParries.find((p) => !p.resolved && p.targetPeerId !== id) ?? null
    );
  }

  private getMyIncomingParryWord(): string | null {
    return this.getMyIncomingParry()?.parryWord ?? null;
  }

  private isGrandVerseActive(): boolean {
    return Boolean(this.initData.mode === 'coop' && this.coopState?.grandVerse?.active);
  }

  private getWordPackIds(): string[] {
    const biome = this.getActiveBiomeId();
    const primary = BIOME_WORD_PACK_MAP[biome] || 'home_row';
    return [primary, 'home_row'];
  }

  private ensureValidTarget(): void {
    if (!this.coopState) return;
    if (
      !this.coopState.enemies[this.targetEnemySlot] ||
      this.coopState.enemies[this.targetEnemySlot].currentHp <= 0
    ) {
      const alive = this.coopState.enemies.findIndex((e) => e.currentHp > 0);
      this.targetEnemySlot = alive >= 0 ? alive : 0;
    }
  }

  private rebuildMoveCardsIfNeeded(force = false): void {
    const active = this.getMyActiveMonster();
    if (!active) return;
    const moveIds = (active.moves?.length ? active.moves : ['ember_jab', 'ember_burst', 'ember_flare']).slice(0, 3);
    const canCatch = Boolean(this.coopState?.catchableWild && this.coopState?.catchUnlocked);
    const hasCatchKeyCollision =
      canCatch && this.cards.some((c) => c.word[0]?.toLowerCase() === 'c');
    if (
      !force &&
      !hasCatchKeyCollision &&
      this.cards.length === moveIds.length &&
      this.cards.every((c, idx) => c.move.id === moveIds[idx])
    ) {
      return;
    }

    const usedFirst = new Set<string>();
    const parryWord = this.getMyIncomingParryWord();
    if (parryWord) usedFirst.add(parryWord[0].toLowerCase());
    const cover = this.getTeammateCoverParry();
    if (cover) usedFirst.add(cover.coverWord[0].toLowerCase());
    if (canCatch) usedFirst.add('c');

    const packIds = this.getWordPackIds();
    const layout = normalizeKeyboardLayout(this.save?.settings?.keyboardLayout);

    this.cards = moveIds.map((id, idx) => {
      const move =
        contentRegistry.getMove(id) ??
        contentRegistry.listMoves()[idx] ?? {
          id,
          name: 'Glyph Strike',
          element: active.element,
          slot: idx === 0 ? 'Quick Jab' : idx === 1 ? 'Heavy Strike' : 'Finisher',
          power: idx === 0 ? 32 : idx === 1 ? 46 : 60,
          wordTier: idx === 0 ? 'short' : idx === 1 ? 'medium' : 'skill',
          description: 'Elemental typing strike.',
        };
      const bucket =
        idx === 0 ? 'short' : idx === 1 ? 'medium' : getElementSkillBucket(move.element, false);
      const word = this.wordPuller.pullWord({
        packIds,
        bucket,
        activeFirstLetters: usedFirst,
        weakKeys: this.save?.stats?.weakKeys,
        reserveCaptureKey: canCatch,
        keyboardLayout: layout,
      });
      usedFirst.add(word[0].toLowerCase());
      return {
        slotIndex: idx,
        move,
        word,
        typed: '',
        typos: 0,
        startedAt: null,
      };
    });
  }

  private replaceCardWord(slotIdx: number): void {
    const card = this.cards[slotIdx];
    if (!card) return;
    const usedFirst = new Set<string>();
    for (const c of this.cards) {
      if (c.slotIndex !== slotIdx && c.word) usedFirst.add(c.word[0].toLowerCase());
    }
    const parryWord = this.getMyIncomingParryWord();
    if (parryWord) usedFirst.add(parryWord[0].toLowerCase());
    const cover = this.getTeammateCoverParry();
    if (cover) usedFirst.add(cover.coverWord[0].toLowerCase());
    const canCatch = Boolean(this.coopState?.catchableWild && this.coopState?.catchUnlocked);
    if (canCatch) usedFirst.add('c');

    const bucket =
      slotIdx === 0 ? 'short' : slotIdx === 1 ? 'medium' : getElementSkillBucket(card.move.element, false);
    card.word = this.wordPuller.pullWord({
      packIds: this.getWordPackIds(),
      bucket,
      activeFirstLetters: usedFirst,
      weakKeys: this.save?.stats?.weakKeys,
      reserveCaptureKey: canCatch,
      keyboardLayout: normalizeKeyboardLayout(this.save?.settings?.keyboardLayout),
    });
    card.typed = '';
    card.typos = 0;
    card.startedAt = null;
  }

  private resetTypingLock(): void {
    this.lockKind = 'none';
    this.lockedCardIdx = -1;
    this.activeParryTyped = '';
    this.activeCoverTyped = '';
    this.catchTriggerTyped = '';
    for (const c of this.cards) {
      c.typed = '';
      c.typos = 0;
      c.startedAt = null;
    }
  }

  // ==================== INPUT & TYPING RESOLUTION ====================

  private handleCharInput(ch: string): void {
    if (this.ended) return;

    // 1. Active Personal Soul-Binding Catch Ritual (Co-op Wild/Alpha/Mythical)
    if (this.catchRitual?.active) {
      this.handleCatchRitualChar(ch);
      return;
    }

    // 2. Active Gym Boss Team Grand Verse Relay!
    if (this.isGrandVerseActive() && this.coopState?.grandVerse) {
      this.handleGrandVerseChar(ch);
      return;
    }

    // 3. PvP Countdown guard
    if (this.initData.mode === 'pvp' && this.pvpState?.phase !== 'active') {
      return;
    }

    const low = ch.toLowerCase();
    const myParry = this.getMyIncomingParry();
    const coverParry = this.getTeammateCoverParry();

    // Clear stale parry locks
    if (this.lockKind === 'parry' && (!myParry || myParry.parryId !== this.activeParryId)) {
      this.lockKind = 'none';
      this.activeParryTyped = '';
      this.activeParryId = null;
    }
    if (this.lockKind === 'cover' && (!coverParry || coverParry.parryId !== this.activeCoverParryId)) {
      this.lockKind = 'none';
      this.activeCoverTyped = '';
      this.activeCoverParryId = null;
    }

    // Check active lock continuation
    if (this.lockKind === 'parry' && myParry) {
      const expected = myParry.parryWord[this.activeParryTyped.length];
      if (expected && low === expected.toLowerCase()) {
        this.activeParryTyped += expected;
        soundManager.playSfx('key_thock', { gain: 0.7 });
        if (this.activeParryTyped.length >= myParry.parryWord.length) {
          this.completeParry(myParry.parryId, false);
        }
      } else {
        soundManager.playSfx('typo_thud', { gain: 0.65 });
      }
      this.renderHud();
      return;
    }

    if (this.lockKind === 'cover' && coverParry) {
      const expected = coverParry.coverWord[this.activeCoverTyped.length];
      if (expected && low === expected.toLowerCase()) {
        this.activeCoverTyped += expected;
        soundManager.playSfx('key_thock', { gain: 0.7 });
        if (this.activeCoverTyped.length >= coverParry.coverWord.length) {
          this.completeParry(coverParry.parryId, true);
        }
      } else {
        soundManager.playSfx('typo_thud', { gain: 0.65 });
      }
      this.renderHud();
      return;
    }

    if (this.lockKind === 'catch_trigger') {
      const targetWord = 'catch';
      const expected = targetWord[this.catchTriggerTyped.length];
      if (expected && low === expected) {
        this.catchTriggerTyped += expected;
        soundManager.playSfx('key_thock', { gain: 0.7 });
        if (this.catchTriggerTyped === targetWord) {
          this.startPersonalCatchRitual();
        }
      } else {
        this.catchTriggerTyped = '';
        this.lockKind = 'none';
        soundManager.playSfx('typo_thud', { gain: 0.65 });
      }
      this.renderHud();
      return;
    }

    if (this.lockKind === 'card' && this.lockedCardIdx >= 0) {
      const card = this.cards[this.lockedCardIdx];
      if (card) {
        const expected = card.word[card.typed.length];
        if (expected && matchesGrandVerseChar(ch, expected)) {
          card.typed += expected;
          soundManager.playSfx('key_thock', { gain: 0.7 });
          if (card.typed.length >= card.word.length) {
            this.completeCardCast(card);
          }
        } else {
          card.typos += 1;
          soundManager.playSfx('typo_thud', { gain: 0.65 });
        }
        this.renderHud();
        return;
      }
    }

    // No active lock -> acquire lock cleanly (priority: Personal Parry -> Cover Parry -> CATCH -> Move Cards)
    if (myParry && myParry.parryWord[0]?.toLowerCase() === low) {
      this.lockKind = 'parry';
      this.activeParryId = myParry.parryId;
      this.activeParryTyped = myParry.parryWord[0];
      soundManager.playSfx('key_thock', { gain: 0.7 });
      if (this.activeParryTyped.length >= myParry.parryWord.length) {
        this.completeParry(myParry.parryId, false);
      }
      this.renderHud();
      return;
    }

    if (coverParry && coverParry.coverWord[0]?.toLowerCase() === low) {
      this.lockKind = 'cover';
      this.activeCoverParryId = coverParry.parryId;
      this.activeCoverTyped = coverParry.coverWord[0];
      soundManager.playSfx('key_thock', { gain: 0.7 });
      if (this.activeCoverTyped.length >= coverParry.coverWord.length) {
        this.completeParry(coverParry.parryId, true);
      }
      this.renderHud();
      return;
    }

    const selfCoop = this.coopState?.players.find((p) => p.peerId === this.getSelfPeerId());
    if (
      this.initData.mode === 'coop' &&
      this.coopState?.catchableWild &&
      this.coopState?.catchUnlocked &&
      selfCoop &&
      !selfCoop.catchAttempted &&
      low === 'c'
    ) {
      this.lockKind = 'catch_trigger';
      this.catchTriggerTyped = 'c';
      soundManager.playSfx('key_thock', { gain: 0.7 });
      this.renderHud();
      return;
    }

    // PvP Fair Mode cast cooldown check
    if (this.initData.mode === 'pvp' && Date.now() < this.pvpCooldownUntilMs) {
      soundManager.playSfx('typo_thud', { gain: 0.45 });
      return;
    }

    const matchedCard = this.cards.find((c) => c.word[0]?.toLowerCase() === low);
    if (matchedCard) {
      this.lockKind = 'card';
      this.lockedCardIdx = matchedCard.slotIndex;
      matchedCard.startedAt = Date.now();
      matchedCard.typed = matchedCard.word[0];
      matchedCard.typos = 0;
      soundManager.playSfx('key_thock', { gain: 0.7 });
      if (matchedCard.typed.length >= matchedCard.word.length) {
        this.completeCardCast(matchedCard);
      }
      this.renderHud();
    }
  }

  private completeCardCast(card: LocalCardState): void {
    const elapsedMs = Math.max(450, Date.now() - (card.startedAt ?? Date.now()));
    const wordWpm = computeWordWpm(card.word.length, elapsedMs);
    const useFlowCrit = this.getMyFlow() >= 100;
    soundManager.playSfx(useFlowCrit ? 'flow_crit' : 'hit_neutral', { gain: 0.85 });

    if (this.initData.mode === 'coop' && this.coopState) {
      multiplayerClient.sendCoopWordCast({
        battleId: this.coopState.battleId,
        moveId: card.move.id,
        word: card.word,
        wordWpm,
        typos: card.typos,
        elapsedMs,
        targetEnemySlot: this.targetEnemySlot,
        useFlowCrit,
      });
    } else if (this.initData.mode === 'pvp' && this.pvpState) {
      multiplayerClient.sendPvpWordCast({
        duelId: this.pvpState.duelId,
        moveId: card.move.id,
        word: card.word,
        wordWpm,
        typos: card.typos,
        elapsedMs,
        useFlowCrit,
      });
      // Apply Fair Mode cast cooldown if enabled and player is faster than opponent
      const selfId = this.getSelfPeerId();
      const me = this.pvpState.players.find((p) => p.peerId === selfId);
      const opp = this.pvpState.players.find((p) => p.team !== me?.team);
      if (me && opp) {
        const cdMs = computePvpFairCastCooldownMs(
          me.rollingWpm,
          opp.rollingWpm,
          this.pvpState.config.wpmHandicap
        );
        if (cdMs > 0) this.pvpCooldownUntilMs = Date.now() + cdMs;
      }
    }

    this.cameras.main.shake(90, 0.004);
    this.lockKind = 'none';
    this.lockedCardIdx = -1;
    this.replaceCardWord(card.slotIndex);
  }

  private completeParry(parryId: string, isCover: boolean): void {
    soundManager.playSfx('parry_clink', { gain: 0.9 });
    if (this.initData.mode === 'coop' && this.coopState) {
      multiplayerClient.sendCoopParry(this.coopState.battleId, parryId, true, isCover);
    } else if (this.initData.mode === 'pvp' && this.pvpState) {
      multiplayerClient.sendPvpParry(this.pvpState.duelId, parryId, true);
    }
    this.lockKind = 'none';
    this.activeParryTyped = '';
    this.activeParryId = null;
    this.activeCoverTyped = '';
    this.activeCoverParryId = null;
  }

  private getActiveGrandVerseClauseIndex(): number {
    const gv = this.coopState?.grandVerse;
    if (!gv?.active) return -1;
    const selfId = this.getSelfPeerId();
    // Prefer player's own unfinished clause; once finished, seamlessly pick up any teammate's unfinished clause!
    const mine = gv.clauses.findIndex((c) => c.peerId === selfId && !c.completed);
    if (mine >= 0) return mine;
    return gv.clauses.findIndex((c) => !c.completed);
  }

  private handleGrandVerseChar(ch: string): void {
    const gv = this.coopState?.grandVerse;
    if (!gv?.active || !this.coopState) return;
    const targetIdx = this.getActiveGrandVerseClauseIndex();
    if (targetIdx < 0) return;
    if (this.grandVerseClauseIdx !== targetIdx) {
      this.grandVerseClauseIdx = targetIdx;
      this.grandVerseTyped = '';
      this.grandVerseTypos = 0;
    }
    const clause = gv.clauses[targetIdx];
    const expected = clause.phrase[this.grandVerseTyped.length];
    if (expected && matchesGrandVerseChar(ch, expected)) {
      this.grandVerseTyped += expected;
      soundManager.playSfx('key_thock', { gain: 0.75 });
      if (this.grandVerseTyped.length >= clause.phrase.length) {
        soundManager.playSfx('parry_clink', { gain: 0.95 });
        multiplayerClient.sendCoopGrandVerseClause(
          this.coopState.battleId,
          targetIdx,
          this.grandVerseTypos
        );
        this.grandVerseTyped = '';
        this.grandVerseClauseIdx = -1;
      }
    } else {
      this.grandVerseTypos += 1;
      soundManager.playSfx('typo_thud', { gain: 0.65 });
    }
    this.renderHud();
  }

  private startPersonalCatchRitual(): void {
    const orb = resolveActiveCaptureOrb(this.save);
    if (!orb || orb.qty <= 0) {
      this.lockKind = 'none';
      this.catchTriggerTyped = '';
      soundManager.playSfx('typo_thud');
      return;
    }
    consumeCaptureOrb(this.save, orb.def.id);
    const words = this.wordPuller.pullCaptureChant({
      packIds: this.getWordPackIds(),
      weakKeys: this.save?.stats?.weakKeys,
      keyboardLayout: normalizeKeyboardLayout(this.save?.settings?.keyboardLayout),
    });
    this.catchRitual = {
      active: true,
      words,
      wordIndex: 0,
      typed: '',
      typos: 0,
      perfectWords: 0,
      orbId: orb.def.id,
      orbName: orb.def.name,
      orbBonusPct: orb.def.catchBonusPct ?? 0,
      orbShinyPct: orb.def.shinyBonusPct ?? 0,
    };
    this.lockKind = 'none';
    this.catchTriggerTyped = '';
    soundManager.playSfx('binding_pulse', { gain: 0.85 });
    this.renderHud();
  }

  private handleCatchRitualChar(ch: string): void {
    const r = this.catchRitual;
    if (!r?.active || !this.coopState) return;
    const word = r.words[r.wordIndex];
    const expected = word[r.typed.length];
    if (expected && ch.toLowerCase() === expected.toLowerCase()) {
      r.typed += expected;
      soundManager.playSfx('key_thock', { gain: 0.75 });
      if (r.typed.length >= word.length) {
        if (r.typos === 0) r.perfectWords += 1;
        r.wordIndex += 1;
        r.typed = '';
        if (r.wordIndex >= 3) {
          const target = this.coopState.enemies[this.targetEnemySlot] || this.coopState.enemies[0];
          const pct = computeCaptureChancePct({
            catchMode: this.save.settings?.catchMode ?? 'chance',
            enemyHpRatio: target ? target.currentHp / Math.max(1, target.maxHp) : 0.25,
            enemyStaggered: Boolean(target && target.staggeredMs > 0),
            wordsCompleted: 3,
            perfectWordsCompleted: r.perfectWords,
            totalTypos: r.typos,
            orbBonusPct: r.orbBonusPct,
          });
          const caught = Math.random() * 100 < pct;
          const pristine = caught && rollPerfectCatchShiny(r.typos === 0, Math.random, r.orbShinyPct / 100);
          if (caught && target) {
            const def = contentRegistry.getMonster(target.monsterId);
            if (def) {
              const caughtMon = createPartyMonster(def, target.level, {
                pristineBond: pristine,
                caughtBiome: this.coopState.biomeId,
              });
              if (this.save.party.length < 3) this.save.party.push(caughtMon);
              else this.save.box.push(caughtMon);
              const prev = this.save.lexidex[def.id];
              this.save.lexidex[def.id] = {
                seen: true,
                caught: true,
                pristine: Boolean(prev?.pristine || pristine),
                caughtCount: (prev?.caughtCount ?? 0) + 1,
              };
              void saveStore.save(this.save);
            }
          }
          this.catchRitual = null;
          multiplayerClient.sendCoopCatchResult(this.coopState.battleId, caught, pristine);
        }
      }
    } else {
      r.typos += 1;
      soundManager.playSfx('typo_thud', { gain: 0.65 });
    }
    this.renderHud();
  }

  private cycleSquadSwap(): void {
    const id = this.getSelfPeerId();
    const list = this.initData.mode === 'coop' ? this.coopState?.players : this.pvpState?.players;
    const slot = list?.find((p) => p.peerId === id);
    if (!slot || slot.squad.length <= 1) return;
    for (let offset = 1; offset < slot.squad.length; offset++) {
      const nextIdx = (slot.activeSquadIndex + offset) % slot.squad.length;
      if (slot.squad[nextIdx].currentHp > 0) {
        soundManager.playSfx('ui_click');
        if (this.initData.mode === 'coop' && this.coopState) {
          multiplayerClient.sendCoopSwap(this.coopState.battleId, nextIdx);
        } else if (this.initData.mode === 'pvp' && this.pvpState) {
          multiplayerClient.sendPvpSwap(this.pvpState.duelId, nextIdx);
        }
        this.resetTypingLock();
        return;
      }
    }
  }

  private cycleEnemyTarget(): void {
    if (!this.coopState || this.coopState.enemies.length <= 1) return;
    for (let step = 1; step <= this.coopState.enemies.length; step++) {
      const idx = (this.targetEnemySlot + step) % this.coopState.enemies.length;
      if (this.coopState.enemies[idx].currentHp > 0) {
        this.targetEnemySlot = idx;
        this.renderHud();
        return;
      }
    }
  }

  private quickSatchelHeal(): void {
    if (this.initData.mode !== 'coop' || !this.coopState) return;
    const selfSlot = this.coopState.players.find((p) => p.peerId === this.getSelfPeerId());
    if (!selfSlot) return;
    const activeIdx = selfSlot.activeSquadIndex;
    const activeMon = selfSlot.squad[activeIdx];
    const localPartyMon = this.save.party[activeIdx];
    if (!activeMon || !localPartyMon) return;
    const res = useFieldItem(this.save, 'item_ink_potion', activeIdx);
    if (res.ok) {
      soundManager.playSfx('dojo_heal', { gain: 0.85 });
      multiplayerClient.sendCoopHeal(this.coopState.battleId, activeIdx, 45, false);
      void saveStore.save(this.save);
    }
  }

  // ==================== STAGE RENDERING ====================

  private renderBackdrop(w: number, h: number): void {
    const meta = BIOME_METADATA[this.getActiveBiomeId()] ?? BIOME_METADATA.HomeRowMeadows;
    const key = this.textures.exists(meta.battleBackdropKey)
      ? meta.battleBackdropKey
      : this.textures.exists('bg_home_row_battle')
        ? 'bg_home_row_battle'
        : null;
    if (key) {
      const bg = this.add.image(w / 2, h / 2, key).setDepth(0);
      bg.setScale(Math.max(w / bg.width, h / bg.height));
      this.backdropImg = bg;
    } else {
      const g = this.add.graphics().setDepth(0);
      g.fillGradientStyle(0x1b334f, 0x1b334f, 0x102235, 0x102235, 1);
      g.fillRect(0, 0, w, h);
    }
  }

  private clearStageSprites(): void {
    for (const s of this.stageSprites) s.destroy();
    for (const sh of this.stageShadows) sh.destroy();
    for (const lb of this.stageLabels) lb.destroy();
    this.stageSprites = [];
    this.stageShadows = [];
    this.stageLabels = [];
  }

  private syncStageSprites(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 800;

    const leftUnits: Array<{ monsterId: string; pristine: boolean; name: string; hp: number }> = [];
    const rightUnits: Array<{ monsterId: string; pristine: boolean; name: string; hp: number }> = [];

    if (this.initData.mode === 'coop' && this.coopState) {
      for (const p of this.coopState.players) {
        const m = p.squad[p.activeSquadIndex] ?? p.squad[0];
        if (m) {
          leftUnits.push({
            monsterId: m.monsterId,
            pristine: m.pristineBond,
            name: `${p.peerName} · ${m.name}`,
            hp: m.currentHp,
          });
        }
      }
      for (const e of this.coopState.enemies) {
        rightUnits.push({
          monsterId: e.monsterId,
          pristine: false,
          name: `${e.name} Lv.${e.level}`,
          hp: e.currentHp,
        });
      }
    } else if (this.initData.mode === 'pvp' && this.pvpState) {
      const selfId = this.getSelfPeerId();
      const myTeam = this.pvpState.players.find((p) => p.peerId === selfId)?.team ?? 0;
      for (const p of this.pvpState.players) {
        const m = p.squad[p.activeSquadIndex] ?? p.squad[0];
        if (!m) continue;
        const entry = {
          monsterId: m.monsterId,
          pristine: m.pristineBond,
          name: `${p.peerName} · ${m.name}`,
          hp: m.currentHp,
        };
        if (p.team === myTeam) leftUnits.push(entry);
        else rightUnits.push(entry);
      }
    }

    const sig = JSON.stringify({
      l: leftUnits.map((u) => [u.monsterId, u.hp > 0, this.textures.exists(u.monsterId)]),
      r: rightUnits.map((u) => [u.monsterId, u.hp > 0, this.textures.exists(u.monsterId)]),
    });
    if (sig === this.lastStageSignature) return;
    this.lastStageSignature = sig;

    const missingIds = [...leftUnits, ...rightUnits]
      .map((u) => u.monsterId)
      .filter((id) => Boolean(id) && !this.textures.exists(id));
    if (missingIds.length > 0) {
      void assetStreamer.ensureMonsterAtlasesLoaded(this, missingIds).then(() => {
        if (!this.cleanedUp) {
          this.lastStageSignature = '';
          this.syncStageSprites();
        }
      });
    }

    this.clearStageSprites();

    // Support 1-4 allied players on left and 1-3 enemies on right
    const leftPositions: StageSpriteSlot[] = [
      { x: Math.round(w * 0.30), y: Math.round(h * 0.62), scale: 2.75, depth: 12 },
      { x: Math.round(w * 0.18), y: Math.round(h * 0.54), scale: 2.3, depth: 10 },
      { x: Math.round(w * 0.21), y: Math.round(h * 0.71), scale: 2.35, depth: 13 },
      { x: Math.round(w * 0.11), y: Math.round(h * 0.63), scale: 2.1, depth: 11 },
    ];
    const rightPositions: StageSpriteSlot[] = [
      { x: Math.round(w * 0.70), y: Math.round(h * 0.61), scale: 2.85, depth: 12 },
      { x: Math.round(w * 0.81), y: Math.round(h * 0.53), scale: 2.45, depth: 10 },
      { x: Math.round(w * 0.80), y: Math.round(h * 0.71), scale: 2.45, depth: 13 },
    ];

    const spawnUnit = (
      u: { monsterId: string; pristine: boolean; name: string; hp: number },
      pos: StageSpriteSlot,
      flipX: boolean
    ) => {
      const def =
        contentRegistry.getMonster(u.monsterId) ??
        contentRegistry.getMonster('gk_001') ??
        contentRegistry.listMonsters()[0];
      const texKey = ensureMonsterTexture(this, def, u.pristine);
      const shadow = this.add.ellipse(pos.x, pos.y + 4, 128, 24, 0x0b121c, 0.36).setDepth(4);
      const sp = this.add
        .sprite(pos.x, pos.y, texKey)
        .setOrigin(0.5, 58 / 64)
        .setScale(pos.scale)
        .setFlipX(flipX)
        .setAlpha(u.hp > 0 ? 1 : 0.28)
        .setDepth(pos.depth);
      const lb = this.add
        .text(pos.x, pos.y + 18, u.name, {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: flipX ? '#dff7ff' : '#ffe6a3',
          backgroundColor: 'rgba(10,18,28,0.78)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 0)
        .setDepth(pos.depth + 2);
      this.stageShadows.push(shadow);
      this.stageSprites.push(sp);
      this.stageLabels.push(lb);
    };

    leftUnits.slice(0, 4).forEach((u, i) => spawnUnit(u, leftPositions[i], true));
    rightUnits.slice(0, 3).forEach((u, i) => spawnUnit(u, rightPositions[i], false));
  }

  // ==================== HUD RENDERING ====================

  private renderHud(): void {
    if (!this.hudRoot || this.cleanedUp) return;
    const selfId = this.getSelfPeerId();

    const leftCardsHtml =
      this.initData.mode === 'coop' && this.coopState
        ? this.coopState.players
            .map((p) => {
              const m = p.squad[p.activeSquadIndex] ?? p.squad[0];
              const ratio = m ? m.currentHp / Math.max(1, m.maxHp) : 0;
              return `
                <div class="gk-mpb-unit-card ${p.peerId === selfId ? 'self' : ''}">
                  <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;">
                    <span>${escapeHtml(p.peerName)} · ${escapeHtml(m?.name ?? '?')} Lv.${m?.effectiveLevel ?? 1}</span>
                    <span class="gk-mono" style="color:#7ef7ff;">Flow ${Math.round(p.flow)}%</span>
                  </div>
                  <div class="gk-mpb-hp-track">
                    <div class="gk-mpb-hp-fill" style="width:${Math.round(ratio * 100)}%;background:${hpBarColor(ratio)};"></div>
                  </div>
                  <div class="gk-mono" style="font-size:10.5px;color:#b8d0e8;margin-top:3px;">
                    HP ${m?.currentHp ?? 0}/${m?.maxHp ?? 0} · DMG ${p.damageDealt}${p.coverParriesLanded > 0 ? ` · 🛡️${p.coverParriesLanded}` : ''}
                  </div>
                </div>
              `;
            })
            .join('')
        : this.pvpState
          ? this.pvpState.players
              .filter((p) => p.team === (this.pvpState?.players.find((x) => x.peerId === selfId)?.team ?? 0))
              .map((p) => {
                const m = p.squad[p.activeSquadIndex] ?? p.squad[0];
                const ratio = m ? m.currentHp / Math.max(1, m.maxHp) : 0;
                const alivePips = p.squad.map((s) => (s.currentHp > 0 ? '●' : '○')).join('');
                return `
                  <div class="gk-mpb-unit-card self">
                    <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;">
                      <span>${escapeHtml(p.peerName)} · ${escapeHtml(m?.name ?? '?')} Lv.${m?.effectiveLevel ?? 25}</span>
                      <span class="gk-mono" style="color:#7ef7ff;">${alivePips} · Flow ${Math.round(p.flow)}%</span>
                    </div>
                    <div class="gk-mpb-hp-track">
                      <div class="gk-mpb-hp-fill" style="width:${Math.round(ratio * 100)}%;background:${hpBarColor(ratio)};"></div>
                    </div>
                  </div>
                `;
              })
              .join('')
          : '';

    const rightCardsHtml =
      this.initData.mode === 'coop' && this.coopState
        ? this.coopState.enemies
            .map((e, idx) => {
              const ratio = e.currentHp / Math.max(1, e.maxHp);
              const targeted = idx === this.targetEnemySlot && e.currentHp > 0;
              return `
                <div class="gk-mpb-unit-card ${targeted ? 'targeted' : ''}" data-target-slot="${idx}" style="cursor:pointer;">
                  <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;">
                    <span>[${idx + 1}] ${e.isBoss ? '👑 ' : ''}${escapeHtml(e.name)} Lv.${e.level}</span>
                    <span class="gk-mono" style="color:#ffd754;">Poise ${e.poiseCurrent}/${e.poiseMax}</span>
                  </div>
                  <div class="gk-mpb-hp-track">
                    <div class="gk-mpb-hp-fill" style="width:${Math.round(ratio * 100)}%;background:${hpBarColor(ratio)};"></div>
                  </div>
                  <div class="gk-mono" style="font-size:10.5px;color:#d6e4f2;margin-top:3px;">
                    HP ${e.currentHp}/${e.maxHp} · ${escapeHtml(e.element)}${e.staggeredMs > 0 ? ' · ⚡ STAGGERED' : ''}
                  </div>
                </div>
              `;
            })
            .join('')
        : this.pvpState
          ? this.pvpState.players
              .filter((p) => p.team !== (this.pvpState?.players.find((x) => x.peerId === selfId)?.team ?? 0))
              .map((p) => {
                const m = p.squad[p.activeSquadIndex] ?? p.squad[0];
                const ratio = m ? m.currentHp / Math.max(1, m.maxHp) : 0;
                const alivePips = p.squad.map((s) => (s.currentHp > 0 ? '●' : '○')).join('');
                return `
                  <div class="gk-mpb-unit-card targeted">
                    <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;">
                      <span>⚔️ ${escapeHtml(p.peerName)} · ${escapeHtml(m?.name ?? '?')} Lv.${m?.effectiveLevel ?? 25}</span>
                      <span class="gk-mono" style="color:#fda4af;">${alivePips} · Flow ${Math.round(p.flow)}%</span>
                    </div>
                    <div class="gk-mpb-hp-track">
                      <div class="gk-mpb-hp-fill" style="width:${Math.round(ratio * 100)}%;background:${hpBarColor(ratio)};"></div>
                    </div>
                  </div>
                `;
              })
              .join('')
          : '';

    const modeTitle =
      this.initData.mode === 'coop' && this.coopState
        ? `${this.coopState.label} · ${this.coopState.scalingSummary}${
            this.coopState.teamFlowLinkCount >= 2 ? ` · ✨ LINK x${this.coopState.teamFlowLinkCount}` : ''
          }`
        : this.pvpState
          ? `⚔️ PVP TYPING CLASH · ${this.pvpState.config.levelCap.toUpperCase()} · ${
              this.pvpState.config.wpmHandicap === 'relative_avg' ? 'FAIR WPM' : 'RAW WPM'
            }`
          : 'Connecting to Battle...';

    const eventText =
      this.coopState?.lastEventText ??
      this.pvpState?.lastEventText ??
      'Waiting for server sync...';

    // Center Alerts: Countdown, Team Grand Verse, Catch Ritual, Parry, or Cover-Parry!
    let centerAlertHtml = '';
    if (this.initData.mode === 'pvp' && this.pvpState?.phase === 'countdown') {
      const secs = Math.max(1, Math.ceil(this.pvpState.countdownMs / 1000));
      centerAlertHtml = `<div class="gk-mpb-alert-bar gk-mpb-grandverse" style="font-size:24px;">GET READY... ${secs}</div>`;
    } else if (this.catchRitual?.active) {
      const w = this.catchRitual.words[this.catchRitual.wordIndex] || '';
      centerAlertHtml = `
        <div class="gk-mpb-alert-bar gk-mpb-grandverse" data-testid="mp-catch-ritual">
          <div style="font-size:12px;color:#7ef7ff;">✨ PERSONAL SOUL-BINDING (${this.catchRitual.wordIndex + 1}/3 · ${escapeHtml(this.catchRitual.orbName)})</div>
          <div class="gk-mpb-word" style="font-size:28px;">
            <span class="gk-mpb-typed">${escapeHtml(this.catchRitual.typed)}</span><span class="gk-mpb-rest">${escapeHtml(w.slice(this.catchRitual.typed.length))}</span>
          </div>
        </div>
      `;
    } else if (this.isGrandVerseActive() && this.coopState?.grandVerse) {
      const gv = this.coopState.grandVerse;
      const activeIdx = this.getActiveGrandVerseClauseIndex();
      const clause = activeIdx >= 0 ? gv.clauses[activeIdx] : null;
      const typed = this.grandVerseClauseIdx === activeIdx ? this.grandVerseTyped : '';
      centerAlertHtml = `
        <div class="gk-mpb-alert-bar gk-mpb-grandverse" data-testid="mp-grand-verse">
          <div style="font-size:12px;color:#ffd754;">🌟 TEAM GRAND VERSE RELAY · ${Math.ceil(gv.remainingMs / 1000)}s LEFT</div>
          ${
            clause
              ? `<div style="font-size:11px;color:#cfe7ff;margin-top:2px;">${clause.peerId === selfId ? 'YOUR CLAUSE:' : `ASSISTING ${escapeHtml(clause.peerName.toUpperCase())}:`}</div>
                 <div class="gk-mpb-word" style="font-size:24px;">
                   <span class="gk-mpb-typed">${escapeHtml(typed)}</span><span class="gk-mpb-rest">${escapeHtml(clause.phrase.slice(typed.length))}</span>
                 </div>`
              : `<div style="color:#4ade80;">All clauses complete!</div>`
          }
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:6px;font-size:11px;">
            ${gv.clauses
              .map(
                (c) =>
                  `<span style="padding:2px 7px;border-radius:999px;background:${c.completed ? '#166534' : '#312e81'};">${c.completed ? '✅' : '⏳'} ${escapeHtml(c.peerName)}</span>`
              )
              .join('')}
          </div>
        </div>
      `;
    } else {
      const myParry = this.getMyIncomingParry();
      const cover = this.getTeammateCoverParry();
      if (myParry) {
        const typed = this.lockKind === 'parry' ? this.activeParryTyped : '';
        centerAlertHtml += `
          <div class="gk-mpb-alert-bar gk-mpb-parry" data-testid="mp-parry-prompt">
            <div style="font-size:11.5px;">⚡ INCOMING ${escapeHtml(myParry.moveName.toUpperCase())} — TYPE TO PARRY (${(myParry.remainingMs / 1000).toFixed(1)}s)</div>
            <div class="gk-mpb-word" style="font-size:26px;">
              <span class="gk-mpb-typed">${escapeHtml(typed)}</span><span class="gk-mpb-rest">${escapeHtml(myParry.parryWord.slice(typed.length))}</span>
            </div>
          </div>
        `;
      }
      if (cover) {
        const typed = this.lockKind === 'cover' ? this.activeCoverTyped : '';
        centerAlertHtml += `
          <div class="gk-mpb-alert-bar gk-mpb-cover" data-testid="mp-cover-prompt">
            <div style="font-size:11.5px;">🛡️ COVER-PARRY FOR ${escapeHtml(cover.targetPeerName.toUpperCase())}! (+15% Flow Both)</div>
            <div class="gk-mpb-word" style="font-size:24px;">
              <span class="gk-mpb-typed">${escapeHtml(typed)}</span><span class="gk-mpb-rest">${escapeHtml(cover.coverWord.slice(typed.length))}</span>
            </div>
          </div>
        `;
      }
    }

    const onCooldown = this.initData.mode === 'pvp' && Date.now() < this.pvpCooldownUntilMs;
    const selfCoop = this.coopState?.players.find((p) => p.peerId === selfId);
    const catchPromptHtml =
      this.initData.mode === 'coop' &&
      this.coopState?.catchableWild &&
      this.coopState?.catchUnlocked &&
      selfCoop &&
      !selfCoop.catchAttempted &&
      !this.catchRitual
        ? `<div class="gk-mpb-pill" style="border-color:#4ade80;color:#d6ffe3;">
             ✨ WILD WEAKENED! Type <strong style="color:#4ade80;">CATCH</strong> for your personal Soul-Binding roll!
           </div>`
        : '';

    const cardsHtml = this.cards
      .map((c) => {
        const isLocked = this.lockKind === 'card' && this.lockedCardIdx === c.slotIndex;
        return `
          <div class="gk-mpb-card ${isLocked ? 'locked' : ''} ${onCooldown ? 'cooldown' : ''}" data-card-slot="${c.slotIndex}">
            <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#9cc2e8;">
              <span>${escapeHtml(c.move.element)}</span>
              <span>PWR ${c.move.power}</span>
            </div>
            <div style="font-size:12.5px;font-weight:800;color:#ffe69c;margin-top:2px;">${escapeHtml(c.move.name || c.move.id)}</div>
            <div class="gk-mpb-word">
              <span class="gk-mpb-typed">${escapeHtml(c.typed)}</span><span class="gk-mpb-rest">${escapeHtml(c.word.slice(c.typed.length))}</span>
            </div>
          </div>
        `;
      })
      .join('');

    this.hudRoot.innerHTML = `
      <div class="gk-mpb-topbar">
        <div class="gk-mpb-roster-col">${leftCardsHtml}</div>
        <div class="gk-mpb-center-hud">
          <div class="gk-mpb-pill">${escapeHtml(modeTitle)}</div>
          <div class="gk-mpb-event-feed">${escapeHtml(eventText)}</div>
          ${centerAlertHtml}
        </div>
        <div class="gk-mpb-roster-col">${rightCardsHtml}</div>
      </div>

      <div class="gk-mpb-bottom">
        ${catchPromptHtml}
        ${onCooldown ? `<div class="gk-mono" style="font-size:11px;color:#ffd754;">Fair Mode Pacing Window...</div>` : ''}
        <div class="gk-mpb-cards">${cardsHtml}</div>
        <div class="gk-mpb-controls">
          <span><strong>[TAB]</strong> Swap Squad</span>
          ${this.initData.mode === 'coop' ? '<span><strong>[1-3]</strong> Switch Target</span><span><strong>[ENTER]</strong> Use Potion</span>' : ''}
          <button type="button" class="gk-btn gk-btn-sm gk-btn-danger" data-act="leave-battle">
            ${this.initData.mode === 'pvp' ? 'Concede Duel' : 'Leave Co-Op'}
          </button>
        </div>
      </div>
    `;

    this.hudRoot.querySelectorAll<HTMLElement>('[data-target-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.targetSlot);
        if (Number.isFinite(idx) && this.coopState?.enemies[idx]?.currentHp) {
          this.targetEnemySlot = idx;
          this.renderHud();
        }
      });
    });

    this.hudRoot.querySelector('[data-act="leave-battle"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      if (this.initData.mode === 'coop' && this.coopState) {
        multiplayerClient.leaveCoopBattle(this.coopState.battleId);
        this.returnToOriginScene();
      } else if (this.initData.mode === 'pvp' && this.pvpState) {
        multiplayerClient.forfeitPvp(this.pvpState.duelId);
      }
    });
  }

  // ==================== VICTORY, SHARED CREDIT & SUMMARY ====================

  private handleCoopBattleEnded(battle: CoopBattleStateSnapshot): void {
    if (this.ended) return;
    this.ended = true;
    const won = battle.phase === 'victory';
    this.lastOutcome = won ? 'won' : 'lost';
    const evolutions: BattleEvolutionRecord[] = [];
    let xpEarned = 0;
    let nibsEarned = 0;
    let earnedSealName: string | null = null;

    if (won && !this.rewardsGranted) {
      this.rewardsGranted = true;
      const maxLv = Math.max(...battle.enemies.map((e) => e.level), 6);
      const isBoss = battle.kind === 'gym_master' || battle.enemies.some((e) => e.isBoss);
      const baseXp = computeBattleXpReward(maxLv, isBoss, false);
      xpEarned = Math.round(baseXp * (battle.rewardMultiplier || 1.0));
      nibsEarned = Math.round((25 + maxLv * 6) * (isBoss ? 2 : 1) * (battle.rewardMultiplier || 1.0));

      grantCopperNibs(this.save, nibsEarned);
      this.save.stats.battlesWon = (this.save.stats.battlesWon ?? 0) + 1;
      this.save.stats.battlesFought = (this.save.stats.battlesFought ?? 0) + 1;

      // Sync party HP & award XP (Traded-Bond +20% automatically applied inside awardBattleXp!)
      const selfSlot = battle.players.find((p) => p.peerId === this.getSelfPeerId());
      this.save.party.forEach((mon, idx) => {
        const snap = selfSlot?.squad[idx];
        if (snap && !this.save.settings?.autoHealAfterBattle) {
          mon.currentHp = Math.min(mon.maxHp, Math.max(0, snap.currentHp));
        } else if (this.save.settings?.autoHealAfterBattle) {
          mon.currentHp = mon.maxHp;
        }
        const def = contentRegistry.getMonster(mon.monsterId);
        if (def) {
          awardBattleXp(mon, def, xpEarned, (id) => contentRegistry.getMonster(id), {
            skipAutoEvolve: true,
          });
          const evo = resolveEvolutionTarget(mon, def, {});
          if (evo) {
            const toDef = contentRegistry.getMonster(evo.toId);
            if (toDef) {
              evolutions.push(applyMonsterEvolution(mon, def, toDef, idx, evo.isSplit));
            }
          }
        }
      });

      if (battle.trainerId) {
        recordTrainerWin(this.save, battle.trainerId);
      }

      // Shared Gym Seal credit for ALL co-op participants!
      if (battle.kind === 'gym_master') {
        const biome = battle.biomeId;
        if (!this.save.flags.biomeSeals) this.save.flags.biomeSeals = {};
        if (!this.save.flags.biomeSeals[biome]) {
          this.save.flags.biomeSeals[biome] = true;
          if (biome === 'HomeRowMeadows') this.save.flags.homeRowSeal = true;
          const region = WORLD_REGIONS[biome];
          const sealName = region?.townName ? `${region.townName} Seal` : `${biome} Seal`;
          earnedSealName = sealName;
          if (!this.save.earnedSeals) this.save.earnedSeals = {};
          this.save.earnedSeals[biome] = {
            biome,
            sealName,
            sealGlyph: '★',
            earnedAt: Date.now(),
            bestWpm: Math.round(this.save.stats.rollingWpm || 30),
            accuracy: 95,
            squadIds: this.save.party.map((m) => m.monsterId),
          };
        }
      }

      void saveStore.save(this.save);
    }

    this.showSummaryModal({
      title: won ? `🏆 CO-OP VICTORY! · ${battle.label}` : `💔 DEFEAT · ${battle.label}`,
      accent: won ? '#4ade80' : '#f87171',
      subtitle: won
        ? `+${xpEarned} XP · +${nibsEarned} Copper Nibs (${Math.round((battle.rewardMultiplier - 1) * 100)}% Co-Op Bonus)${earnedSealName ? ` · ★ Earned ${earnedSealName}!` : ''}`
        : 'Heal up at the Scribe Dojo and team up again!',
      rows: battle.players.map(
        (p) =>
          `${p.peerName}: ${p.damageDealt} DMG · ${p.wordsTyped} words · ⚡${p.parriesLanded} parries · 🛡️${p.coverParriesLanded} cover-parries`
      ),
      onContinue: () => {
        if (evolutions.length > 0) {
          void playEvolutionSequence(evolutions).then(() => {
            void saveStore.save(this.save);
            this.returnToOriginScene();
          });
        } else {
          this.returnToOriginScene();
        }
      },
    });
  }

  private handlePvpEnded(duel: PvpBattleStateSnapshot): void {
    if (this.ended) return;
    this.ended = true;
    const selfId = this.getSelfPeerId();
    const myTeam = duel.players.find((p) => p.peerId === selfId)?.team ?? 0;
    const iWon = duel.winnerTeam === myTeam;
    soundManager.playSfx(iWon ? 'act_fanfare' : 'parry_miss', { gain: 0.85 });

    this.showSummaryModal({
      title: iWon ? '🏆 PVP CLASH VICTORY!' : '⚔️ PVP CLASH COMPLETE',
      accent: iWon ? '#ffd754' : '#93c5fd',
      subtitle: `Winner: ${duel.winnerNames.join(' & ')} (${duel.config.levelCap} · ${duel.config.wpmHandicap === 'relative_avg' ? 'Fair WPM' : 'Raw WPM'})`,
      rows: duel.players.map(
        (p) =>
          `${p.peerName}: ${p.damageDealt} DMG · ${p.wordsTyped} words · ${p.totalTypos} typos · ⚡${p.parriesLanded} parries`
      ),
      onContinue: () => this.returnToOriginScene(),
    });
  }

  private showSummaryModal(opts: {
    title: string;
    subtitle: string;
    accent: string;
    rows: string[];
    onContinue: () => void;
  }): void {
    this.summaryEl?.remove();
    const wrap = document.createElement('div');
    wrap.className = 'gk-mpb-summary-backdrop';
    wrap.dataset.testid = 'mp-battle-summary';
    wrap.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:540px;border-color:${opts.accent};">
        <div class="gk-modal-header">
          <h2 class="gk-modal-title" style="color:${opts.accent};">${escapeHtml(opts.title)}</h2>
        </div>
        <div class="gk-modal-body" style="display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:13.5px;font-weight:700;color:#eef6ff;">${escapeHtml(opts.subtitle)}</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${opts.rows
              .map(
                (r) =>
                  `<div class="gk-mono" style="padding:7px 10px;border-radius:7px;background:rgba(12,21,34,0.9);border:1px solid rgba(114,158,212,0.3);font-size:12px;">${escapeHtml(r)}</div>`
              )
              .join('')}
          </div>
          <button type="button" class="gk-btn gk-btn-primary" style="width:100%;" data-act="continue">Continue</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    this.summaryEl = wrap;
    wrap.querySelector('[data-act="continue"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click');
      wrap.remove();
      this.summaryEl = null;
      opts.onContinue();
    });
  }

  private returnToOriginScene(): void {
    const dest = this.initData.returnScene || 'OverworldScene';
    if (dest === 'TrailMapScene') {
      this.scene.start('TrailMapScene', { run: this.save.activeRunSnapshot ?? undefined });
    } else {
      this.scene.start('OverworldScene', {
        mpBattleOutcome: this.lastOutcome,
        roamingUid: this.initData.roamingUid,
      });
    }
  }

  private cleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    gameRuntime.setBattleSnapshotProvider(null);
    for (const u of this.unsubs) u();
    this.unsubs.length = 0;
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
    this.mobileKeyboard?.destroy();
    this.mobileKeyboard = null;
    this.hudRoot?.remove();
    this.hudRoot = null;
    this.summaryEl?.remove();
    this.summaryEl = null;
    this.clearStageSprites();
  }
}
