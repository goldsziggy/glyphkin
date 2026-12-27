import '../styles/battleHud.css';
import { getGrandVerseProgress, requiresShiftForChar } from '../combat/grandVerse';
import {
  explainMoveFlags,
  formatAbilityTriggerLabel,
  getMoveDisplayName,
} from '../combat/abilityEngine';
import { contentRegistry } from '../data/registry';
import type {
  AetherCost,
  AetherElement,
  AetherPool,
  ActiveMoveCard,
  ActiveParryState,
  ActiveStatus,
  BattlePhase,
  CaptureState,
  ElementType,
  MonsterAbilityDef,
  MonsterSignatureSkillDef,
  MoveDefinition,
  MoveSlot,
  PoiseShieldState,
} from '../types';

export interface BattleHudSquadMember {
  partyIndex: number;
  name: string;
  level: number;
  element: ElementType;
  currentHp: number;
  maxHp: number;
  inkBlotHp: number;
  shieldHp: number;
  pristineBond: boolean;
  isLead: boolean;
  statuses: ActiveStatus[];
}

export interface BattleHudBadgeIcon {
  id: string;
  label: string;
  short: string;
  kind: 'trait' | 'relic' | 'class';
}

export interface BattleHudPlayerState {
  monsterId?: string;
  name: string;
  level: number;
  element: ElementType;
  atk?: number;
  def?: number;
  spd?: number;
  ability?: MonsterAbilityDef;
  signatureSkill?: MonsterSignatureSkillDef;
  equippedMoves?: MoveDefinition[];
  currentHp: number;
  maxHp: number;
  inkBlotHp: number;
  shieldHp: number;
  flow: number; // 0..100
  pristineBond: boolean;
  statuses: ActiveStatus[];
  buffLabels: string[];
  livingPartyCount: number;
  activePartyIndex: number;
  totalPartyCount: number;
  squad: BattleHudSquadMember[];
  activeBadges: BattleHudBadgeIcon[];
}

export interface BattleHudEnemyState {
  slotIndex: number;
  name: string;
  level: number;
  element: ElementType;
  currentHp: number;
  maxHp: number;
  isBoss: boolean;
  isAlpha: boolean;
  canBeCaught?: boolean;
  terraShielded: boolean;
  chargeRatio: number; // 0..1
  nextStrikeSec: number;
  intentTargetName: string;
  stunMs: number;
  statuses: ActiveStatus[];
  poise: PoiseShieldState;
  isTargeted: boolean;
  catchThresholdRatio: number;
}

export interface BattleHudIntentState {
  nextStrikeSec: number;
  attackerName: string;
  targetName: string;
  allStaggered: boolean;
}

export interface BattleHudRenderState {
  phase: BattlePhase;
  player: BattleHudPlayerState;
  enemy: BattleHudEnemyState;
  enemies: BattleHudEnemyState[];
  aetherPool: AetherPool;
  intent: BattleHudIntentState;
  cards: ActiveMoveCard[];
  synergyTitle?: string | null;
  synergyPartnerName?: string | null;
  parry: ActiveParryState | null;
  catchAvailable: boolean;
  /** True when target wild is in catch range, but player has 0 Capture Orbs left */
  catchOutOfOrbs?: boolean;
  /** Active capture orb details shown on the CATCH card */
  catchOrb?: {
    icon: string;
    shortName: string;
    qty: number;
    totalOrbs: number;
    canCycle: boolean;
    bonusLabel?: string;
    isExpeditionFree?: boolean;
  } | null;
  catchTyped: string;
  catchTargetName?: string;
  /** Shortcut tactical actions ([TAB] Swap and [ENTER] Satchel) */
  swapWordAvailable?: boolean;
  itemWordAvailable?: boolean;
  itemTotalCount?: number;
  /** Option B Mode-Split: true in Roguelite Expeditions (Aether, Poise/Stagger & Synergy); false in Story Campaign */
  aetherEnabled?: boolean;
  /** P2.A1 Hesitation / 2-Typo Finger-Posture hint */
  fingerGuideHint?: string | null;
  /** P2.A3 Scribe Master multi-word Grand Verse phase */
  grandVerse?: {
    phrase: string;
    typed: string;
    typos: number;
    remainingSec: number;
    ratio: number;
    bossName: string;
    bossMonsterName?: string;
    bossAccentColor?: string;
    bossPortraitPath?: string;
    bossQuote?: string;
    cozyMode: boolean;
  } | null;
  capture: CaptureState | null;
  cozyMode: boolean;
  rollingWpm: number;
  cleanStreak: number;
  anyTargetLocked: boolean;
  enemyPartyPips?: {
    total: number;
    remaining: number;
    trainerName?: string;
    trainerTitle?: string;
  } | null;
  bannerMessage?: {
    title: string;
    subtitle: string;
    tone: 'victory' | 'capture' | 'pristine' | 'recovery';
  } | null;
}

export type ToastTone = 'gold' | 'emerald' | 'crimson' | 'cyan' | 'violet' | 'ivory';

const CAPTURE_RING_RADIUS = 94;
const CAPTURE_RING_CIRCUMFERENCE = 2 * Math.PI * CAPTURE_RING_RADIUS;

const AETHER_ORDER: readonly AetherElement[] = [
  'Ember',
  'Tide',
  'Volt',
  'Terra',
  'Gloom',
  'Wild',
] as const;

const ELEMENT_SHORT: Record<AetherElement, string> = {
  Ember: 'EMB',
  Tide: 'TID',
  Volt: 'VLT',
  Terra: 'TER',
  Gloom: 'GLM',
  Wild: 'WLD',
};

const ELEMENT_GLYPH: Record<AetherElement, string> = {
  Ember: '▲',
  Tide: '💧',
  Volt: '⚡',
  Terra: '◆',
  Gloom: '☾',
  Wild: '✦',
};

const ELEMENT_META: Record<ElementType, { color: string; bg: string; glyph: string }> = {
  Ember: { color: '#ff8a3d', bg: '#4b1f12', glyph: '🔥' },
  Tide: { color: '#4cc3ff', bg: '#10314a', glyph: '💧' },
  Volt: { color: '#ffe04d', bg: '#47390a', glyph: '⚡' },
  Terra: { color: '#73d65b', bg: '#1c3e18', glyph: '◆' },
  Gloom: { color: '#a78bfa', bg: '#2b1b54', glyph: '☾' },
};

const AETHER_META: Record<AetherElement, { color: string; bg: string; border: string; label: string }> = {
  Ember: { color: '#ff964f', bg: '#3e1a10', border: '#e0692b', label: 'EMB' },
  Tide: { color: '#63ceff', bg: '#0f2c42', border: '#38a6e6', label: 'TID' },
  Volt: { color: '#ffe45e', bg: '#3c3008', border: '#e0b92b', label: 'VLT' },
  Terra: { color: '#82e069', bg: '#173614', border: '#55b842', label: 'TER' },
  Gloom: { color: '#b79cff', bg: '#26174a', border: '#8b68eb', label: 'GLM' },
  Wild: { color: '#7ef7ff', bg: '#123845', border: '#66e4f2', label: 'WLD' },
};

function formatAetherCostCompact(cost?: AetherCost): string {
  if (!cost) return 'SYNERGY';
  const parts: string[] = [];
  for (const el of AETHER_ORDER) {
    const n = cost[el] ?? 0;
    if (n > 0) parts.push(`${n} ${ELEMENT_SHORT[el]}`);
  }
  return parts.length > 0 ? parts.join(' + ') : 'SYNERGY';
}

function getSlotPillLabel(
  card: ActiveMoveCard,
  synergyTitle?: string | null,
  signatureSkill?: MonsterSignatureSkillDef
): string {
  if (card.isSynergy) {
    return synergyTitle ? `✦ ${synergyTitle.toUpperCase()}` : '✦ DUAL SYNERGY';
  }
  if (signatureSkill && signatureSkill.moveId === card.move.id) {
    return `★ ${signatureSkill.name.toUpperCase()}`;
  }
  const mvName = getMoveDisplayName(card.move).toUpperCase();
  const slot: MoveSlot = card.move.slot;
  if (slot === 'Quick Jab') return `QUICK · ${mvName}`;
  if (slot === 'Heavy Strike') return `HEAVY · ${mvName}`;
  if (slot === 'Finisher') return `★ FINISHER · ${mvName}`;
  if (slot === 'Skill') return `SKILL · ${mvName}`;
  return mvName;
}

function escapeHtmlHud(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const lastScaleXMap = new WeakMap<HTMLElement, string>();

function setScaleX(el: HTMLElement, ratio: number): void {
  const clamped = Math.max(0, Math.min(1, ratio));
  const next = clamped.toFixed(4);
  if (lastScaleXMap.get(el) !== next) {
    lastScaleXMap.set(el, next);
    el.style.transform = `scaleX(${next})`;
  }
}

function setText(el: HTMLElement, text: string): void {
  if (el.textContent !== text) {
    el.textContent = text;
  }
}

interface SupportMiniRefs {
  root: HTMLElement;
  dot: HTMLElement;
  name: HTMLElement;
  lv: HTMLElement;
  hpFill: HTMLElement;
  blotFill: HTMLElement;
  partyIndex: number;
}

interface EnemyCardRefs {
  root: HTMLElement;
  targetTag: HTMLElement;
  name: HTMLElement;
  lv: HTMLElement;
  rolePill: HTMLElement;
  elemBadge: HTMLElement;
  hpFill: HTMLElement;
  hpText: HTMLElement;
  catchTick: HTMLElement;
  poiseWrap: HTMLElement;
  poisePips: HTMLElement[];
  staggerBadge: HTMLElement;
  weakChips: HTMLElement[];
  chargeFill: HTMLElement;
  statusPills: HTMLElement[];
  slotIndex: number;
}

interface CardDomRefs {
  root: HTMLElement;
  dot: HTMLElement;
  elemText: HTMLElement;
  effBadge: HTMLElement;
  poiseBadge: HTMLElement;
  statusBadge: HTMLElement;
  aetherBadge: HTMLElement;
  flowBadge: HTMLElement;
  stickerBadge: HTMLElement;
  sigBadge: HTMLElement;
  infoBtn: HTMLButtonElement;
  typedSpan: HTMLElement;
  remainSpan: HTMLElement;
  sizzleTrack: HTMLElement;
  sizzleFill: HTMLElement;
  slotPill: HTMLElement;
}

interface AetherPipRefs {
  root: HTMLElement;
  count: HTMLElement;
  lastVal: number;
}

interface GrandVerseWordRefs {
  root: HTMLElement;
  chars: HTMLElement[];
}

const GV_MAX_WORDS = 8;
const GV_MAX_WORD_CHARS = 18;

export interface BattleHudOptions {
  onSwapClick?: () => void;
  onSwapToIndex?: (partyIndex: number) => void;
  onTargetEnemyClick?: (slotIndex: number) => void;
  onCycleOrbClick?: () => void;
  onItemWordClick?: () => void;
  onInspectStateChange?: (isOpen: boolean) => void;
  onEndBannerClick?: () => void;
}

export class BattleHud {
  private container: HTMLElement | null = null;
  private root: HTMLElement | null = null;
  private onSwapClick?: () => void;
  private onSwapToIndex?: (partyIndex: number) => void;
  private onTargetEnemyClick?: (slotIndex: number) => void;
  private onCycleOrbClick?: () => void;
  private onItemWordClick?: () => void;
  private onInspectStateChange?: (isOpen: boolean) => void;
  private onEndBannerClick?: () => void;

  // Move / Monster Inspector popover state (opens when player clicks `?` before typing!)
  private inspectorTarget: { kind: 'card'; slotIndex: number } | { kind: 'monster' } | null = null;
  private inspectorEl!: HTMLElement;
  private leadAbilityBtnEl!: HTMLButtonElement;
  private leadAbilityLabelEl!: HTMLElement;
  private lastRenderedState: BattleHudRenderState | null = null;

  // rAF Zero-GC batch scheduler
  private pendingState: BattleHudRenderState | null = null;
  private rafId: number | null = null;
  private dirty = false;

  // Lead Player DOM refs
  private playerNameEl!: HTMLElement;
  private playerLvEl!: HTMLElement;
  private playerElemBadgeEl!: HTMLElement;
  private playerHpFillEl!: HTMLElement;
  private playerBlotFillEl!: HTMLElement;
  private playerShieldFillEl!: HTMLElement;
  private playerHpTextEl!: HTMLElement;
  private playerFlowFillEl!: HTMLElement;
  private playerFlowTextEl!: HTMLElement;
  private playerPillEls: HTMLElement[] = [];
  private playerPrismPips: HTMLElement[] = [];
  private swapBtnEl!: HTMLButtonElement;
  private supportRefs: SupportMiniRefs[] = [];
  private badgeChipEls: HTMLElement[] = [];

  // Shared Aether Bar refs (Roguelite Expeditions)
  private aetherBarEl!: HTMLElement;
  private aetherRefs = new Map<AetherElement, AetherPipRefs>();
  private telemetryPillEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private toastTimeout: number | null = null;

  // Multi-enemy refs (3 pre-allocated slots) + Trainer Party Prism bar
  private trainerPartyBarEl!: HTMLElement;
  private trainerPartyNameEl!: HTMLElement;
  private enemyPrismPips: HTMLElement[] = [];
  private enemyRefs: EnemyCardRefs[] = [];

  // Top row wrapper (hidden cleanly during cinematic Grand Verse Clash)
  private topRowEl!: HTMLElement;

  // Center-Stage Parry & Intent Bridge refs
  private bridgeWrapEl!: HTMLElement;
  private bridgeBoxEl!: HTMLElement;
  private bridgeIdleTextEl!: HTMLElement;
  private parryTypedSpan!: HTMLElement;
  private parryRemainSpan!: HTMLElement;
  private parryTimeEl!: HTMLElement;
  private parryBarFillEl!: HTMLElement;
  private fingerGuideEl!: HTMLElement;

  // Cinematic Full-Screen Grand Verse Clash Overlay refs (Zero-GC pre-allocated token pool)
  private gvOverlayEl!: HTMLElement;
  private gvShutterTopEl!: HTMLElement;
  private gvPortraitFrameEl!: HTMLElement;
  private gvPortraitImgEl!: HTMLImageElement;
  private gvBossTitleEl!: HTMLElement;
  private gvTimerBoxEl!: HTMLElement;
  private gvTimeEl!: HTMLElement;
  private gvFuseFillEl!: HTMLElement;
  private gvQuoteRibbonEl!: HTMLElement;
  private gvQuoteTextEl!: HTMLElement;
  private gvPanelEl!: HTMLElement;
  private gvDirectiveEl!: HTMLElement;
  private gvWordCounterEl!: HTMLElement;
  private gvAccuracyPillEl!: HTMLElement;
  private gvSentenceEl!: HTMLElement;
  private gvWordRefs: GrandVerseWordRefs[] = [];
  private gvSpaceRefs: HTMLElement[] = [];
  private gvCharSlots: HTMLElement[] = [];
  private gvWordSpansActive: Array<{ wordEl: HTMLElement; start: number; end: number }> = [];
  private gvChargeFillEl!: HTMLElement;
  private gvChargePctEl!: HTMLElement;
  private gvNextCueEl!: HTMLElement;
  private gvNextKeycapEl!: HTMLElement;
  private gvSpaceReminderEl!: HTMLElement;
  private gvFingerHintEl!: HTMLElement;
  private lastGrandVersePhrase = '';
  private lastGrandVersePortrait = '';

  // Lower-third Move Deck refs (4 move cards + 1 Golden Catch card)
  private cardsTrayEl!: HTMLElement;
  private cardRefs: CardDomRefs[] = [];
  private catchCardEl!: HTMLElement;
  private catchHeaderLeftSpan!: HTMLElement;
  private catchTypedSpan!: HTMLElement;
  private catchRemainSpan!: HTMLElement;
  private catchTargetSpan!: HTMLElement;
  private catchOrbBtnEl!: HTMLButtonElement;
  private catchSlotPillEl!: HTMLElement;
  private tacticalStripEl!: HTMLElement;
  private swapPillEl!: HTMLButtonElement;
  private itemPillEl!: HTMLButtonElement;
  private itemCountSpan!: HTMLElement;

  // Capture overlay refs
  private captureOverlayEl!: HTMLElement;
  private captureHeaderEl!: HTMLElement;
  private captureRingWrapEl!: HTMLElement;
  private captureRingCircleEl!: SVGCircleElement;
  private captureWordBoxEl!: HTMLElement;
  private captureTypedSpan!: HTMLElement;
  private captureRemainSpan!: HTMLElement;
  private captureStepEls: HTMLElement[] = [];
  private capturePristineEl!: HTMLElement;

  // End banner refs
  private endBannerEl!: HTMLElement;
  private endTitleEl!: HTMLElement;
  private endSubEl!: HTMLElement;

  // Dirty-check primitive caches
  private lastTelemetryText = '';
  private lastBridgeIdleText = '';
  private lastBannerKey = '';

  constructor(options?: BattleHudOptions) {
    this.onSwapClick = options?.onSwapClick;
    this.onSwapToIndex = options?.onSwapToIndex;
    this.onTargetEnemyClick = options?.onTargetEnemyClick;
    this.onCycleOrbClick = options?.onCycleOrbClick;
    this.onItemWordClick = options?.onItemWordClick;
    this.onInspectStateChange = options?.onInspectStateChange;
    this.onEndBannerClick = options?.onEndBannerClick;
  }

  mount(parent?: HTMLElement | null): void {
    if (typeof document === 'undefined') return;
    this.destroy();

    const host = parent ?? document.getElementById('hud-overlay-root');
    if (!host) return;
    this.container = host;

    const root = document.createElement('div');
    root.className = 'gk-battle-hud';

    // Build entire static DOM tree ONCE (Zero-GC during live combat!)
    const topRow = document.createElement('div');
    topRow.className = 'gk-battle-top';
    this.topRowEl = topRow;

    // --- 1. TOP-LEFT SQUAD HUD ---
    const squadStack = document.createElement('div');
    squadStack.className = 'gk-squad-stack';

    const leadBox = document.createElement('div');
    leadBox.className = 'gk-hud-box';
    leadBox.innerHTML = `
      <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
      <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>
      <div class="gk-hud-header">
        <div class="gk-hud-title-group">
          <span class="gk-mon-name" data-ref="p-name">ASHKIT</span>
          <span class="gk-mon-lv" data-ref="p-lv">Lv. 5</span>
          <span class="gk-prism-strip" data-ref="p-prisms"></span>
        </div>
        <div class="gk-elem-badge" data-ref="p-elem"></div>
      </div>
      <div class="gk-bar-row">
        <span class="gk-bar-label hp">HP</span>
        <div class="gk-bar-track">
          <div class="gk-bar-fill hp-high" data-ref="p-hp-fill"></div>
          <div class="gk-blot-fill" data-ref="p-blot-fill"></div>
          <div class="gk-shield-fill" data-ref="p-shield-fill"></div>
          <div class="gk-hp-text" data-ref="p-hp-text">48 / 48</div>
        </div>
      </div>
      <div class="gk-bar-row">
        <span class="gk-bar-label flow">FLOW</span>
        <div class="gk-bar-track slim">
          <div class="gk-bar-fill flow" data-ref="p-flow-fill"></div>
          <div class="gk-hp-text" data-ref="p-flow-text" style="font-size: 10px;">0%</div>
        </div>
      </div>
      <div class="gk-hud-meta-row" data-ref="p-meta"></div>
    `;
    squadStack.appendChild(leadBox);

    const pPrisms = leadBox.querySelector('[data-ref="p-prisms"]') as HTMLElement;
    this.playerPrismPips = [];
    for (let i = 0; i < 6; i++) {
      const pip = document.createElement('span');
      pip.className = 'gk-prism-pip';
      pip.style.display = 'none';
      pPrisms.appendChild(pip);
      this.playerPrismPips.push(pip);
    }

    const pMeta = leadBox.querySelector('[data-ref="p-meta"]') as HTMLElement;
    this.playerPillEls = [];
    for (let i = 0; i < 6; i++) {
      const pill = document.createElement('span');
      pill.className = 'gk-pill';
      pill.style.display = 'none';
      pMeta.appendChild(pill);
      this.playerPillEls.push(pill);
    }
    this.swapBtnEl = document.createElement('button');
    this.swapBtnEl.type = 'button';
    this.swapBtnEl.className = 'gk-pill swap-btn gk-interactive';
    this.swapBtnEl.textContent = '[TAB] SWAP';
    this.swapBtnEl.style.display = 'none';
    this.swapBtnEl.addEventListener('click', this.handleSwapBtnClick);
    pMeta.appendChild(this.swapBtnEl);

    // Clickable Lead Monster Ability & Full Skill Inspector pill
    this.leadAbilityBtnEl = document.createElement('button');
    this.leadAbilityBtnEl.type = 'button';
    this.leadAbilityBtnEl.className = 'gk-ability-pill-btn';
    this.leadAbilityBtnEl.style.display = 'none';
    this.leadAbilityBtnEl.title = 'Click to inspect active Glyphkin stats, Ability, Signature Skill & Move List (pauses battle while reading)';
    this.leadAbilityBtnEl.innerHTML = `<span>✦</span><span data-ref="p-ability-label">ABILITY</span><span class="gk-ability-q">?</span>`;
    this.leadAbilityLabelEl = this.leadAbilityBtnEl.querySelector('[data-ref="p-ability-label"]') as HTMLElement;
    this.leadAbilityBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.leadAbilityBtnEl.blur();
      this.toggleMonsterInspector();
    });
    const abilityWrap = document.createElement('div');
    abilityWrap.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:2px;';
    abilityWrap.appendChild(this.leadAbilityBtnEl);
    squadStack.appendChild(abilityWrap);

    // 2 Support mini-bars
    const supportRow = document.createElement('div');
    supportRow.className = 'gk-support-row';
    this.supportRefs = [];
    for (let i = 0; i < 2; i++) {
      const sCard = document.createElement('div');
      sCard.className = 'gk-support-card';
      sCard.style.display = 'none';
      sCard.innerHTML = `
        <div class="gk-support-head">
          <span class="gk-support-name-wrap">
            <span class="gk-dot" data-s="dot"></span>
            <span class="gk-support-name" data-s="name"></span>
          </span>
          <span class="gk-mon-lv" data-s="lv"></span>
        </div>
        <div class="gk-bar-track mini">
          <div class="gk-bar-fill hp-high" data-s="hp"></div>
          <div class="gk-blot-fill" data-s="blot"></div>
        </div>
      `;
      const ref: SupportMiniRefs = {
        root: sCard,
        dot: sCard.querySelector('[data-s="dot"]') as HTMLElement,
        name: sCard.querySelector('[data-s="name"]') as HTMLElement,
        lv: sCard.querySelector('[data-s="lv"]') as HTMLElement,
        hpFill: sCard.querySelector('[data-s="hp"]') as HTMLElement,
        blotFill: sCard.querySelector('[data-s="blot"]') as HTMLElement,
        partyIndex: -1,
      };
      sCard.addEventListener('click', () => {
        if (ref.partyIndex >= 0) {
          if (this.onSwapToIndex) this.onSwapToIndex(ref.partyIndex);
          else this.onSwapClick?.();
        }
      });
      supportRow.appendChild(sCard);
      this.supportRefs.push(ref);
    }
    squadStack.appendChild(supportRow);

    // Active Trait / Relic / Class chips
    const badgesStrip = document.createElement('div');
    badgesStrip.className = 'gk-badges-strip';
    this.badgeChipEls = [];
    for (let i = 0; i < 8; i++) {
      const chip = document.createElement('span');
      chip.className = 'gk-icon-chip';
      chip.style.display = 'none';
      badgesStrip.appendChild(chip);
      this.badgeChipEls.push(chip);
    }
    squadStack.appendChild(badgesStrip);
    topRow.appendChild(squadStack);

    // --- 2. TOP-CENTER: ROGUELITE AETHER BAR + TELEMETRY + TOAST ---
    const centerTop = document.createElement('div');
    centerTop.className = 'gk-center-top';
    this.aetherRefs.clear();

    this.aetherBarEl = document.createElement('div');
    this.aetherBarEl.className = 'gk-aether-bar';
    this.aetherBarEl.style.display = 'none';
    for (const el of AETHER_ORDER) {
      const meta = AETHER_META[el];
      const pip = document.createElement('div');
      pip.className = 'gk-aether-pip';
      pip.title = `${el} Aether`;
      pip.innerHTML = `<span class="gk-aether-dot" style="color:${meta.color};">${ELEMENT_GLYPH[el]}</span><span>${meta.label}</span><span class="gk-aether-count" data-ae="${el}">0</span>`;
      const countEl = pip.querySelector(`[data-ae="${el}"]`) as HTMLElement;
      this.aetherBarEl.appendChild(pip);
      this.aetherRefs.set(el, { root: pip, count: countEl, lastVal: -1 });
    }
    centerTop.appendChild(this.aetherBarEl);

    this.telemetryPillEl = document.createElement('div');
    this.telemetryPillEl.className = 'gk-telemetry-pill';
    this.telemetryPillEl.textContent = '25 WPM';
    centerTop.appendChild(this.telemetryPillEl);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'gk-toast';
    centerTop.appendChild(this.toastEl);
    topRow.appendChild(centerTop);

    // --- 3. TOP-RIGHT: MULTI-ENEMY STACK (1..3) + TRAINER PRISM BAR ---
    const enemyStack = document.createElement('div');
    enemyStack.className = 'gk-enemy-stack';

    this.trainerPartyBarEl = document.createElement('div');
    this.trainerPartyBarEl.className = 'gk-trainer-party-bar';
    this.trainerPartyNameEl = document.createElement('span');
    this.trainerPartyNameEl.textContent = 'TRAINER PARTY';
    const enemyPrismWrap = document.createElement('span');
    enemyPrismWrap.className = 'gk-prism-strip';
    this.enemyPrismPips = [];
    for (let i = 0; i < 6; i++) {
      const pip = document.createElement('span');
      pip.className = 'gk-prism-pip';
      pip.style.display = 'none';
      enemyPrismWrap.appendChild(pip);
      this.enemyPrismPips.push(pip);
    }
    this.trainerPartyBarEl.appendChild(this.trainerPartyNameEl);
    this.trainerPartyBarEl.appendChild(enemyPrismWrap);
    enemyStack.appendChild(this.trainerPartyBarEl);

    this.enemyRefs = [];
    for (let i = 0; i < 3; i++) {
      const eCard = document.createElement('div');
      eCard.className = 'gk-enemy-card';
      eCard.style.display = 'none';
      eCard.innerHTML = `
        <div class="gk-hud-header">
          <div class="gk-hud-title-group">
            <span class="gk-target-tag" data-e="target">▸</span>
            <span class="gk-mon-name" data-e="name" style="font-size: 16px;">ENEMY</span>
            <span class="gk-mon-lv" data-e="lv">Lv. 4</span>
            <span class="gk-pill" data-e="role" style="display:none;"></span>
          </div>
          <div class="gk-elem-badge" data-e="elem"></div>
        </div>
        <div class="gk-bar-row">
          <div class="gk-bar-track">
            <div class="gk-bar-fill hp-high" data-e="hp-fill"></div>
            <div class="gk-catch-tick" data-e="catch-tick"></div>
            <div class="gk-hp-text" data-e="hp-text">50 / 50</div>
          </div>
        </div>
        <div class="gk-poise-row">
          <div class="gk-poise-pips" data-e="poise-wrap" style="display:none;"></div>
          <span class="gk-stagger-badge" data-e="stagger" style="display:none;"></span>
          <div class="gk-weak-group" data-e="weak-wrap">
            <span class="gk-weak-label">WEAK</span>
          </div>
        </div>
        <div class="gk-enemy-charge-row">
          <div class="gk-bar-track mini" style="flex:1;">
            <div class="gk-bar-fill charge" data-e="charge-fill"></div>
          </div>
        </div>
        <div class="gk-hud-meta-row" data-e="statuses" style="margin-top:4px;min-height:0;"></div>
      `;

      const poiseWrap = eCard.querySelector('[data-e="poise-wrap"]') as HTMLElement;
      const poiseLbl = document.createElement('span');
      poiseLbl.className = 'gk-poise-label';
      poiseLbl.textContent = 'POISE';
      poiseWrap.appendChild(poiseLbl);
      const poisePips: HTMLElement[] = [];
      for (let p = 0; p < 8; p++) {
        const pip = document.createElement('span');
        pip.className = 'gk-poise-pip';
        pip.style.display = 'none';
        poiseWrap.appendChild(pip);
        poisePips.push(pip);
      }

      const weakWrap = eCard.querySelector('[data-e="weak-wrap"]') as HTMLElement;
      const weakChips: HTMLElement[] = [];
      for (let w = 0; w < 4; w++) {
        const chip = document.createElement('span');
        chip.className = 'gk-weak-chip';
        chip.style.display = 'none';
        weakWrap.appendChild(chip);
        weakChips.push(chip);
      }

      const statusWrap = eCard.querySelector('[data-e="statuses"]') as HTMLElement;
      const statusPills: HTMLElement[] = [];
      for (let s = 0; s < 4; s++) {
        const pill = document.createElement('span');
        pill.className = 'gk-pill';
        pill.style.display = 'none';
        statusWrap.appendChild(pill);
        statusPills.push(pill);
      }

      const ref: EnemyCardRefs = {
        root: eCard,
        targetTag: eCard.querySelector('[data-e="target"]') as HTMLElement,
        name: eCard.querySelector('[data-e="name"]') as HTMLElement,
        lv: eCard.querySelector('[data-e="lv"]') as HTMLElement,
        rolePill: eCard.querySelector('[data-e="role"]') as HTMLElement,
        elemBadge: eCard.querySelector('[data-e="elem"]') as HTMLElement,
        hpFill: eCard.querySelector('[data-e="hp-fill"]') as HTMLElement,
        hpText: eCard.querySelector('[data-e="hp-text"]') as HTMLElement,
        catchTick: eCard.querySelector('[data-e="catch-tick"]') as HTMLElement,
        poiseWrap,
        poisePips,
        staggerBadge: eCard.querySelector('[data-e="stagger"]') as HTMLElement,
        weakChips,
        chargeFill: eCard.querySelector('[data-e="charge-fill"]') as HTMLElement,
        statusPills,
        slotIndex: i,
      };
      eCard.addEventListener('click', () => {
        this.onTargetEnemyClick?.(ref.slotIndex);
      });

      enemyStack.appendChild(eCard);
      this.enemyRefs.push(ref);
    }
    topRow.appendChild(enemyStack);
    root.appendChild(topRow);

    // --- 4. CAPTURE OVERLAY ---
    const captureOverlay = document.createElement('div');
    captureOverlay.className = 'gk-capture-overlay';
    captureOverlay.innerHTML = `
      <div class="gk-capture-header" data-ref="capture-header">✦ SOUL-BINDING CHANT ✦</div>
      <div class="gk-capture-ring-wrap" data-ref="capture-ring-wrap">
        <svg class="gk-capture-svg" viewBox="0 0 224 224" aria-hidden="true">
          <circle cx="112" cy="112" r="${CAPTURE_RING_RADIUS}" fill="none" stroke="rgba(18, 25, 36, 0.85)" stroke-width="14"></circle>
          <circle cx="112" cy="112" r="${CAPTURE_RING_RADIUS}" fill="none" stroke="rgba(224, 183, 109, 0.25)" stroke-width="8"></circle>
          <circle
            data-ref="capture-ring-circle"
            cx="112"
            cy="112"
            r="${CAPTURE_RING_RADIUS}"
            fill="none"
            stroke="#46f092"
            stroke-width="8"
            stroke-linecap="round"
            stroke-dasharray="${CAPTURE_RING_CIRCUMFERENCE.toFixed(2)}"
            stroke-dashoffset="0"
          ></circle>
        </svg>
        <div class="gk-capture-word-box" data-ref="capture-word-box">
          <div class="gk-capture-word">
            <span class="gk-typed" data-ref="capture-typed"></span><span class="gk-remain" data-ref="capture-remain"></span>
          </div>
        </div>
      </div>
      <div class="gk-capture-steps" data-ref="capture-steps"></div>
      <div class="gk-capture-pristine" data-ref="capture-pristine">✦ 0 TYPOS = 33% ★ SHINY PRISTINE (+5% SPD)</div>
    `;
    const capStepsWrap = captureOverlay.querySelector('[data-ref="capture-steps"]') as HTMLElement;
    this.captureStepEls = [];
    for (let i = 0; i < 3; i++) {
      const stepEl = document.createElement('span');
      stepEl.className = 'gk-capture-step';
      capStepsWrap.appendChild(stepEl);
      this.captureStepEls.push(stepEl);
    }
    root.appendChild(captureOverlay);

    // --- 4b. CINEMATIC GRAND VERSE CLASH OVERLAY (FULL-SCREEN FOCUS) ---
    const gvOverlay = document.createElement('div');
    gvOverlay.className = 'gk-grand-verse-overlay';
    gvOverlay.setAttribute('aria-live', 'polite');
    gvOverlay.innerHTML = `
      <div class="gk-gv-vignette"></div>
      <div class="gk-gv-speed-lines">
        <span class="gk-gv-speed-line" style="top:15%;left:6%;width:160px;animation-delay:0ms;"></span>
        <span class="gk-gv-speed-line" style="top:26%;left:64%;width:200px;animation-delay:110ms;"></span>
        <span class="gk-gv-speed-line" style="top:39%;left:14%;width:140px;animation-delay:220ms;"></span>
        <span class="gk-gv-speed-line" style="top:49%;left:72%;width:180px;animation-delay:65ms;"></span>
        <span class="gk-gv-speed-line" style="top:21%;left:36%;width:120px;animation-delay:175ms;"></span>
        <span class="gk-gv-speed-line" style="top:56%;left:42%;width:150px;animation-delay:285ms;"></span>
      </div>

      <div class="gk-gv-shutter-top" data-ref="gv-shutter-top">
        <div class="gk-gv-top-inner">
          <div class="gk-gv-boss-id">
            <div class="gk-gv-portrait-frame" data-ref="gv-portrait-frame" style="display:none;">
              <img data-ref="gv-portrait" alt="" />
            </div>
            <div class="gk-gv-title-stack">
              <div class="gk-gv-kicker">✦ GRAND VERSE CLASH ✦</div>
              <div class="gk-gv-boss-title" data-ref="gv-boss-title">BOSS CLASH</div>
            </div>
          </div>

          <div class="gk-gv-reward-pill">⚡ SHATTER STANCE + 100% FLOW</div>

          <div class="gk-gv-timer-box" data-ref="gv-timer-box">
            <span class="gk-gv-timer-label">TIME</span>
            <span class="gk-gv-timer-val" data-ref="gv-time">10.0s</span>
          </div>
        </div>
        <div class="gk-gv-fuse-track">
          <div class="gk-gv-fuse-fill" data-ref="gv-fuse-fill"></div>
        </div>
      </div>

      <div class="gk-gv-quote-ribbon" data-ref="gv-quote-ribbon" style="display:none;">
        <span data-ref="gv-quote-text"></span>
      </div>

      <div class="gk-gv-stage-wrap">
        <div class="gk-gv-panel" data-ref="gv-panel">
          <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
          <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>

          <div class="gk-gv-panel-head">
            <span class="gk-gv-directive" data-ref="gv-directive">TYPE THE FULL SENTENCE TO UNLEASH FLOW BURST!</span>
            <div class="gk-gv-stats-row">
              <span class="gk-gv-stat-pill" data-ref="gv-word-counter">WORD 1 / 3</span>
              <span class="gk-gv-stat-pill clean" data-ref="gv-accuracy-pill">✦ PERFECT</span>
            </div>
          </div>

          <div class="gk-gv-sentence" data-ref="gv-sentence"></div>

          <div class="gk-gv-charge-row">
            <span class="gk-gv-charge-tag">FLOW SURGE</span>
            <div class="gk-gv-charge-track">
              <div class="gk-gv-charge-fill" data-ref="gv-charge-fill"></div>
            </div>
            <span class="gk-gv-charge-pct" data-ref="gv-charge-pct">0%</span>
          </div>
        </div>
      </div>

      <div class="gk-gv-shutter-bot">
        <div class="gk-gv-bot-inner">
          <div class="gk-gv-next-cue" data-ref="gv-next-cue">
            <span class="gk-gv-next-label">NEXT KEY</span>
            <span class="gk-gv-keycap" data-ref="gv-next-keycap">A</span>
          </div>
          <span class="gk-gv-space-reminder" data-ref="gv-space-reminder">PRESS [SPACE] BETWEEN WORDS</span>
          <span class="gk-gv-finger-hint" data-ref="gv-finger-hint" style="display:none;"></span>
        </div>
      </div>
    `;
    const gvSentenceEl = gvOverlay.querySelector('[data-ref="gv-sentence"]') as HTMLElement;
    this.gvWordRefs = [];
    this.gvSpaceRefs = [];
    this.gvCharSlots = [];
    this.gvWordSpansActive = [];
    for (let w = 0; w < GV_MAX_WORDS; w++) {
      if (w > 0) {
        const spaceEl = document.createElement('span');
        spaceEl.className = 'gk-gv-space';
        spaceEl.style.display = 'none';
        gvSentenceEl.appendChild(spaceEl);
        this.gvSpaceRefs.push(spaceEl);
      }
      const wordEl = document.createElement('span');
      wordEl.className = 'gk-gv-word';
      wordEl.style.display = 'none';
      const chars: HTMLElement[] = [];
      for (let c = 0; c < GV_MAX_WORD_CHARS; c++) {
        const charEl = document.createElement('span');
        charEl.className = 'gk-gv-char';
        charEl.style.display = 'none';
        wordEl.appendChild(charEl);
        chars.push(charEl);
      }
      gvSentenceEl.appendChild(wordEl);
      this.gvWordRefs.push({ root: wordEl, chars });
    }
    root.appendChild(gvOverlay);

    // --- 5. END BANNER ---
    const endBanner = document.createElement('div');
    endBanner.className = 'gk-end-banner';
    endBanner.innerHTML = `
      <div class="gk-end-title" data-ref="end-title"></div>
      <div class="gk-end-sub" data-ref="end-sub"></div>
      <div class="gk-end-hint">TAP OR PRESS [SPACE / ENTER] TO CONTINUE</div>
    `;
    endBanner.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onEndBannerClick?.();
    });
    root.appendChild(endBanner);

    // --- 6. LOWER SECTION: PARRY/INTENT BRIDGE + MOVE DECK ---
    const lower = document.createElement('div');
    lower.className = 'gk-lower-section';

    this.bridgeWrapEl = document.createElement('div');
    this.bridgeWrapEl.className = 'gk-bridge-wrap';
    this.bridgeBoxEl = document.createElement('div');
    this.bridgeBoxEl.className = 'gk-intent-bridge';
    this.bridgeBoxEl.innerHTML = `
      <div class="gk-bridge-idle-row">
        <span data-ref="bridge-idle">Next strike in 4.0s · Target: Ashkit</span>
      </div>
      <div class="gk-bridge-parry-content">
        <div class="gk-parry-headline">
          <span>⛨ INCOMING STRIKE — TYPE:</span>
          <span class="gk-parry-word-big"><span class="gk-typed" data-ref="parry-typed"></span><span class="gk-remain" data-ref="parry-remain"></span></span>
          <span class="gk-parry-time" data-ref="parry-time">[2.0s]</span>
        </div>
        <div class="gk-parry-bar-track">
          <div class="gk-parry-bar-fill" data-ref="parry-fill"></div>
        </div>
      </div>
    `;
    this.bridgeWrapEl.appendChild(this.bridgeBoxEl);
    lower.appendChild(this.bridgeWrapEl);

    // Finger-Posture Hesitation / Typo Hint Pill
    this.fingerGuideEl = document.createElement('div');
    this.fingerGuideEl.className = 'gk-finger-guide-pill';
    this.fingerGuideEl.style.display = 'none';
    lower.appendChild(this.fingerGuideEl);

    // Move & Monster Info Popover (opens above the move deck when clicking `?` on any card or ability pill)
    this.inspectorEl = document.createElement('div');
    this.inspectorEl.className = 'gk-battle-inspector';
    this.inspectorEl.setAttribute('role', 'dialog');
    this.inspectorEl.setAttribute('aria-label', 'Move and Skill Inspector');
    lower.appendChild(this.inspectorEl);

    // Tactical Shortcut Action Strip ([TAB] Swap & [ENTER] Satchel)
    this.tacticalStripEl = document.createElement('div');
    this.tacticalStripEl.className = 'gk-tactical-strip';
    this.tacticalStripEl.innerHTML = `
      <button type="button" class="gk-tactical-pill" data-ref="swap-pill" style="display:none;" title="Press [TAB] or click to switch active Glyphkin">
        <span>⇄</span>
        <span class="gk-tactical-word">SWAP</span>
        <span class="gk-tactical-meta">[TAB]</span>
      </button>
      <button type="button" class="gk-tactical-pill item-pill" data-ref="item-pill" style="display:none;" title="Press [ENTER], [F1], or click to use a Potion or Revive mid-battle">
        <span>🎒</span>
        <span class="gk-tactical-word">SATCHEL</span>
        <span class="gk-tactical-meta">[ENTER] <span data-ref="item-count">×0</span></span>
      </button>
    `;
    lower.appendChild(this.tacticalStripEl);

    // Move Deck Tray (4 pre-allocated Move Cards + 1 Golden SOUL-BIND Catch Card)
    this.cardsTrayEl = document.createElement('div');
    this.cardsTrayEl.className = 'gk-cards-tray';
    this.cardRefs = [];

    for (let i = 0; i < 4; i++) {
      const cardEl = document.createElement('div');
      cardEl.className = 'gk-move-card';
      cardEl.innerHTML = `
        <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
        <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>
        <div class="gk-card-top-badges">
          <span class="gk-card-elem-dot"><span class="gk-dot" data-c="dot"></span><span data-c="elem"></span></span>
          <span class="gk-card-badge-group">
            <span class="gk-mini-badge sig" data-c="sig" style="display:none;">★ SIG</span>
            <span class="gk-mini-badge super" data-c="eff" style="display:none;"></span>
            <span class="gk-mini-badge flow" data-c="flow" style="display:none;">1.5× FLOW</span>
            <span class="gk-mini-badge sticker" data-c="sticker" style="display:none;">✦</span>
            <button type="button" class="gk-card-info-btn" data-c="info-btn" data-card-slot="${i}" title="Inspect this move before typing (pauses enemy timer while reading)" aria-label="Inspect move details">?</button>
          </span>
        </div>
        <div class="gk-card-word"><span class="gk-typed" data-c="typed"></span><span class="gk-remain" data-c="remain"></span></div>
        <div class="gk-card-sub-row">
          <span class="gk-mini-badge poise" data-c="poise" style="display:none;"></span>
          <span class="gk-mini-badge status" data-c="status" style="display:none;"></span>
          <span class="gk-mini-badge aether" data-c="aether" style="display:none;"></span>
        </div>
        <div class="gk-sizzle-track" data-c="sizzle-track"><div class="gk-sizzle-fill" data-c="sizzle-fill"></div></div>
        <div class="gk-slot-pill" data-c="pill"></div>
      `;
      if (i === 3) {
        cardEl.style.display = 'none';
      }
      const infoBtn = cardEl.querySelector('[data-c="info-btn"]') as HTMLButtonElement;
      infoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        infoBtn.blur();
        this.toggleCardInspector(i);
      });
      this.cardsTrayEl.appendChild(cardEl);
      this.cardRefs.push({
        root: cardEl,
        dot: cardEl.querySelector('[data-c="dot"]') as HTMLElement,
        elemText: cardEl.querySelector('[data-c="elem"]') as HTMLElement,
        effBadge: cardEl.querySelector('[data-c="eff"]') as HTMLElement,
        poiseBadge: cardEl.querySelector('[data-c="poise"]') as HTMLElement,
        statusBadge: cardEl.querySelector('[data-c="status"]') as HTMLElement,
        aetherBadge: cardEl.querySelector('[data-c="aether"]') as HTMLElement,
        flowBadge: cardEl.querySelector('[data-c="flow"]') as HTMLElement,
        stickerBadge: cardEl.querySelector('[data-c="sticker"]') as HTMLElement,
        sigBadge: cardEl.querySelector('[data-c="sig"]') as HTMLElement,
        infoBtn,
        typedSpan: cardEl.querySelector('[data-c="typed"]') as HTMLElement,
        remainSpan: cardEl.querySelector('[data-c="remain"]') as HTMLElement,
        sizzleTrack: cardEl.querySelector('[data-c="sizzle-track"]') as HTMLElement,
        sizzleFill: cardEl.querySelector('[data-c="sizzle-fill"]') as HTMLElement,
        slotPill: cardEl.querySelector('[data-c="pill"]') as HTMLElement,
      });
    }

    // Golden 4th/5th SOUL-BIND (`catch`) Card
    this.catchCardEl = document.createElement('div');
    this.catchCardEl.className = 'gk-move-card catch-card';
    this.catchCardEl.style.display = 'none';
    this.catchCardEl.innerHTML = `
      <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
      <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>
      <div class="gk-card-top-badges">
        <span style="color:#ffea9e;" data-ref="catch-header-left">✦ WILD READY</span>
        <span class="gk-mini-badge flow" data-ref="catch-target">BIND</span>
      </div>
      <div class="gk-card-word"><span class="gk-typed" data-ref="catch-typed"></span><span class="gk-remain" data-ref="catch-remain">catch</span></div>
      <div class="gk-card-sub-row">
        <button type="button" class="gk-orb-cycle-btn" data-ref="catch-orb-btn" title="Click to switch Capture Orb tier">🔴 GLYPH ORB ×5</button>
      </div>
      <div class="gk-slot-pill" data-ref="catch-slot-pill">✦ SOUL-BIND</div>
    `;
    this.cardsTrayEl.appendChild(this.catchCardEl);

    lower.appendChild(this.cardsTrayEl);
    root.appendChild(lower);

    host.appendChild(root);
    this.root = root;

    // Cache element refs
    const q = <T extends Element>(ref: string): T =>
      root.querySelector(`[data-ref="${ref}"]`) as T;

    this.playerNameEl = q('p-name');
    this.playerLvEl = q('p-lv');
    this.playerElemBadgeEl = q('p-elem');
    this.playerHpFillEl = q('p-hp-fill');
    this.playerBlotFillEl = q('p-blot-fill');
    this.playerShieldFillEl = q('p-shield-fill');
    this.playerHpTextEl = q('p-hp-text');
    this.playerFlowFillEl = q('p-flow-fill');
    this.playerFlowTextEl = q('p-flow-text');

    this.bridgeIdleTextEl = q('bridge-idle');
    this.parryTypedSpan = q('parry-typed');
    this.parryRemainSpan = q('parry-remain');
    this.parryTimeEl = q('parry-time');
    this.parryBarFillEl = q('parry-fill');

    this.gvOverlayEl = gvOverlay;
    this.gvShutterTopEl = q('gv-shutter-top');
    this.gvPortraitFrameEl = q('gv-portrait-frame');
    this.gvPortraitImgEl = q('gv-portrait');
    this.gvPortraitImgEl.onerror = () => {
      this.gvPortraitFrameEl.style.display = 'none';
    };
    this.gvBossTitleEl = q('gv-boss-title');
    this.gvTimerBoxEl = q('gv-timer-box');
    this.gvTimeEl = q('gv-time');
    this.gvFuseFillEl = q('gv-fuse-fill');
    this.gvQuoteRibbonEl = q('gv-quote-ribbon');
    this.gvQuoteTextEl = q('gv-quote-text');
    this.gvPanelEl = q('gv-panel');
    this.gvDirectiveEl = q('gv-directive');
    this.gvWordCounterEl = q('gv-word-counter');
    this.gvAccuracyPillEl = q('gv-accuracy-pill');
    this.gvSentenceEl = gvSentenceEl;
    this.gvChargeFillEl = q('gv-charge-fill');
    this.gvChargePctEl = q('gv-charge-pct');
    this.gvNextCueEl = q('gv-next-cue');
    this.gvNextKeycapEl = q('gv-next-keycap');
    this.gvSpaceReminderEl = q('gv-space-reminder');
    this.gvFingerHintEl = q('gv-finger-hint');

    this.catchHeaderLeftSpan = q('catch-header-left');
    this.catchTypedSpan = q('catch-typed');
    this.catchRemainSpan = q('catch-remain');
    this.catchTargetSpan = q('catch-target');
    this.catchOrbBtnEl = q('catch-orb-btn');
    this.catchSlotPillEl = q('catch-slot-pill');
    this.catchOrbBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onCycleOrbClick?.();
    });

    this.swapPillEl = q('swap-pill');
    this.itemPillEl = q('item-pill');
    this.itemCountSpan = q('item-count');
    this.swapPillEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onSwapClick?.();
    });
    this.itemPillEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onItemWordClick?.();
    });

    this.captureOverlayEl = captureOverlay;
    this.captureHeaderEl = q('capture-header');
    this.captureRingWrapEl = q('capture-ring-wrap');
    this.captureRingCircleEl = q('capture-ring-circle');
    this.captureWordBoxEl = q('capture-word-box');
    this.captureTypedSpan = q('capture-typed');
    this.captureRemainSpan = q('capture-remain');
    this.capturePristineEl = q('capture-pristine');

    this.endBannerEl = endBanner;
    this.endTitleEl = q('end-title');
    this.endSubEl = q('end-sub');
  }

  private handleSwapBtnClick = (): void => {
    this.onSwapClick?.();
  };

  /**
   * Queues a Zero-GC render flush onto the next animation frame.
   */
  render(state: BattleHudRenderState): void {
    if (!this.root) return;
    this.pendingState = state;
    this.dirty = true;

    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      if (this.rafId === null) {
        this.rafId = window.requestAnimationFrame(this.flushFrame);
      }
    } else {
      this.flushNow();
    }
  }

  private flushFrame = (): void => {
    this.rafId = null;
    this.flushNow();
  };

  flushNow(): void {
    if (!this.root || !this.dirty || !this.pendingState) return;
    this.dirty = false;
    const state = this.pendingState;
    this.lastRenderedState = state;

    const aetherOn = Boolean(state.aetherEnabled);
    const verseActive = state.phase === 'active' && Boolean(state.grandVerse);
    this.topRowEl.classList.toggle('gv-hidden', verseActive);

    if (state.phase !== 'active' || verseActive) {
      if (this.inspectorTarget) this.closeInspector();
    }

    this.renderSquadPanel(state.player, state.cozyMode);
    this.renderAetherBar(state.aetherPool, aetherOn);
    this.renderTelemetry(state.rollingWpm, state.cleanStreak);
    this.renderTrainerPartyPips(state.enemyPartyPips ?? null);
    this.renderEnemies(state.enemies.length > 0 ? state.enemies : [state.enemy], aetherOn);
    this.renderBridge(state);
    this.renderFingerGuide(state.fingerGuideHint ?? null, state.phase, verseActive);
    this.renderCards(state);
    this.renderGrandVerse(state.grandVerse ?? null, state.phase, state.fingerGuideHint ?? null);
    this.renderCapture(state.capture, state.phase);
    this.renderEndBanner(state.bannerMessage ?? null);
    if (this.inspectorTarget) {
      this.renderInspectorContent();
    }
  }

  public closeInspector(): void {
    const wasOpen = this.inspectorTarget !== null;
    this.inspectorTarget = null;
    if (this.inspectorEl) {
      this.inspectorEl.classList.remove('visible');
    }
    this.leadAbilityBtnEl?.classList.remove('active');
    for (const ref of this.cardRefs) {
      ref.infoBtn?.classList.remove('active');
    }
    if (wasOpen) {
      this.onInspectStateChange?.(false);
    }
  }

  private toggleCardInspector(slotIndex: number): void {
    if (this.inspectorTarget?.kind === 'card' && this.inspectorTarget.slotIndex === slotIndex) {
      this.closeInspector();
      return;
    }
    this.inspectorTarget = { kind: 'card', slotIndex };
    this.renderInspectorContent();
    this.onInspectStateChange?.(true);
  }

  private toggleMonsterInspector(): void {
    if (this.inspectorTarget?.kind === 'monster') {
      this.closeInspector();
      return;
    }
    this.inspectorTarget = { kind: 'monster' };
    this.renderInspectorContent();
    this.onInspectStateChange?.(true);
  }

  private renderInspectorContent(): void {
    if (!this.inspectorEl || !this.inspectorTarget || !this.lastRenderedState) return;
    const state = this.lastRenderedState;
    const player = state.player;
    const enemy = state.enemy;

    this.leadAbilityBtnEl?.classList.toggle('active', this.inspectorTarget.kind === 'monster');
    for (let i = 0; i < this.cardRefs.length; i++) {
      this.cardRefs[i].infoBtn?.classList.toggle(
        'active',
        this.inspectorTarget.kind === 'card' && this.inspectorTarget.slotIndex === i
      );
    }

    if (this.inspectorTarget.kind === 'card') {
      const card = state.cards[this.inspectorTarget.slotIndex];
      if (!card) {
        this.closeInspector();
        return;
      }
      const mv = card.move;
      const mvName = getMoveDisplayName(mv);
      const isSig =
        !card.isSynergy &&
        Boolean(player.signatureSkill && player.signatureSkill.moveId === mv.id);
      const sig = isSig ? player.signatureSkill! : null;
      const stk = card.stickerId ? contentRegistry.getSticker(card.stickerId) : undefined;
      const effLabel =
        mv.power <= 0
          ? 'SUPPORT / BUFF'
          : card.effectiveness === 'super'
            ? `▲ 1.5× SUPER vs ${enemy.element}`
            : card.effectiveness === 'resisted'
              ? `▼ 0.75× RESISTED vs ${enemy.element}`
              : `1.0× NEUTRAL vs ${enemy.element}`;
      const effColor =
        card.effectiveness === 'super'
          ? '#63f599'
          : card.effectiveness === 'resisted'
            ? '#ffb5ad'
            : '#d6e5f5';
      const flagNotes = explainMoveFlags(mv);
      const totalPower = mv.power > 0 ? mv.power + (sig?.bonusPower ?? 0) + (stk?.bonusPower ?? 0) : 0;

      this.inspectorEl.innerHTML = `
        <div class="gk-insp-head">
          <div class="gk-insp-title-row">
            <span class="gk-insp-name">${escapeHtmlHud(mvName)}</span>
            <span class="gk-insp-word-chip">TYPE: "${escapeHtmlHud(card.word)}"</span>
            <span class="gk-pill">${escapeHtmlHud(mv.element.toUpperCase())}</span>
            <span class="gk-pill">${escapeHtmlHud(card.isSynergy ? 'DUAL SYNERGY' : mv.slot.toUpperCase())}</span>
            ${isSig ? '<span class="gk-pill flow-ready">★ SIGNATURE SKILL</span>' : ''}
          </div>
          <button type="button" class="gk-insp-close" data-insp-close="1">[ESC] Resume</button>
        </div>
        <div class="gk-insp-stats">
          <div class="gk-insp-stat-cell">
            <div class="gk-insp-stat-lbl">Power</div>
            <div class="gk-insp-stat-val">${totalPower > 0 ? `${totalPower}${sig ? ` (+${sig.bonusPower} Sig)` : ''}` : 'Support'}</div>
          </div>
          <div class="gk-insp-stat-cell">
            <div class="gk-insp-stat-lbl">Matchup</div>
            <div class="gk-insp-stat-val" style="color:${effColor};font-size:11px;">${escapeHtmlHud(effLabel)}</div>
          </div>
          <div class="gk-insp-stat-cell">
            <div class="gk-insp-stat-lbl">Flow Gain</div>
            <div class="gk-insp-stat-val" style="color:#ffe27a;">+${Math.round((mv.flowGain ?? 0) * 100)}%</div>
          </div>
          <div class="gk-insp-stat-cell">
            <div class="gk-insp-stat-lbl">Status / VFX</div>
            <div class="gk-insp-stat-val" style="font-size:11px;color:#9de8ff;">${escapeHtmlHud(mv.status !== 'None' ? `${mv.status} · ` : '')}${escapeHtmlHud(mv.vfxLabel || `${mv.element} Impact`)}</div>
          </div>
        </div>
        <div class="gk-insp-desc">${escapeHtmlHud(mv.description)}</div>
        ${
          flagNotes.length > 0
            ? `<div class="gk-insp-bullets">${flagNotes.map((n) => `<span class="gk-insp-bullet">✦ ${escapeHtmlHud(n)}</span>`).join('')}</div>`
            : ''
        }
        ${
          sig
            ? `<div class="gk-insp-sig-box">
                 <div style="font-size:11.5px;font-weight:900;color:#ffe47a;">${escapeHtmlHud(sig.vfxCallout)} · ${escapeHtmlHud(sig.tagline)}</div>
                 <div style="font-size:11.5px;color:#fff6dc;">${escapeHtmlHud(sig.description)}</div>
               </div>`
            : ''
        }
        ${
          stk
            ? `<div style="font-size:11px;color:#ffb8d9;font-weight:800;">✦ Embossed Sticker: ${escapeHtmlHud(stk.name)} — ${escapeHtmlHud(stk.description)}</div>`
            : ''
        }
        <div class="gk-insp-footer">
          <span>⏸ Enemy timer paused while reading</span>
          <span>Start typing <strong>"${escapeHtmlHud(card.word)}"</strong> or press <strong>[ESC]</strong> to resume</span>
        </div>
      `;
    } else {
      const ab = player.ability;
      const sig = player.signatureSkill;
      const eqMoves = player.equippedMoves ?? [];
      this.inspectorEl.innerHTML = `
        <div class="gk-insp-head">
          <div class="gk-insp-title-row">
            <span class="gk-insp-name">${escapeHtmlHud(player.name)} · Lv.${player.level}</span>
            <span class="gk-pill">${escapeHtmlHud(player.element.toUpperCase())}</span>
            ${player.pristineBond ? '<span class="gk-pill pristine">★ PRISTINE</span>' : ''}
          </div>
          <button type="button" class="gk-insp-close" data-insp-close="1">[ESC] Resume</button>
        </div>
        <div class="gk-insp-stats">
          <div class="gk-insp-stat-cell"><div class="gk-insp-stat-lbl">HP</div><div class="gk-insp-stat-val">${Math.ceil(player.currentHp)} / ${player.maxHp}</div></div>
          <div class="gk-insp-stat-cell"><div class="gk-insp-stat-lbl">ATK</div><div class="gk-insp-stat-val" style="color:#ff9e70;">${player.atk ?? '--'}</div></div>
          <div class="gk-insp-stat-cell"><div class="gk-insp-stat-lbl">DEF</div><div class="gk-insp-stat-val" style="color:#70ceff;">${player.def ?? '--'}</div></div>
          <div class="gk-insp-stat-cell"><div class="gk-insp-stat-lbl">SPD</div><div class="gk-insp-stat-val" style="color:#ffe46b;">${player.spd ?? '--'}</div></div>
        </div>
        ${
          ab
            ? `<div class="gk-insp-ab-box">
                 <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                   <strong style="font-size:12px;color:#82eaff;">⚡ INNATE ABILITY: ${escapeHtmlHud(ab.name)}</strong>
                   <span class="gk-pill" style="border-color:#63d8ff;color:#ccf6ff;">${escapeHtmlHud(formatAbilityTriggerLabel(ab.trigger))}</span>
                 </div>
                 <div style="font-size:11.5px;color:#e6f6ff;">${escapeHtmlHud(ab.summary)}</div>
               </div>`
            : ''
        }
        ${
          sig
            ? `<div class="gk-insp-sig-box">
                 <strong style="font-size:12px;color:#ffe47a;">★ SIGNATURE SKILL: ${escapeHtmlHud(sig.name)}</strong>
                 <div style="font-size:11.5px;color:#fff6dc;">${escapeHtmlHud(sig.description)}</div>
               </div>`
            : ''
        }
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:5px;">
          ${eqMoves
            .map((mv) => {
              const isSigMv = sig && sig.moveId === mv.id;
              return `<div style="background:#101824;border:1px solid ${isSigMv ? '#ffd866' : '#32455c'};border-radius:6px;padding:5px 8px;">
                <div style="display:flex;justify-content:space-between;gap:6px;font-size:11.5px;font-weight:900;">
                  <span>${isSigMv ? '★ ' : ''}${escapeHtmlHud(getMoveDisplayName(mv))}</span>
                  <span style="color:#ffd866;">Pwr ${mv.power || 'Buff'} · ${escapeHtmlHud(mv.slot)}</span>
                </div>
                <div style="font-size:10.5px;color:#a8bfd6;margin-top:1px;">${escapeHtmlHud(mv.description)}</div>
              </div>`;
            })
            .join('')}
        </div>
        <div class="gk-insp-footer">
          <span>⏸ Enemy timer paused while inspecting ${escapeHtmlHud(player.name)}</span>
          <span>Start typing any move word or press <strong>[ESC]</strong> to resume</span>
        </div>
      `;
    }

    this.inspectorEl.classList.add('visible');
    this.inspectorEl.querySelector('[data-insp-close]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeInspector();
    });
  }

  private renderSquadPanel(player: BattleHudPlayerState, cozyMode: boolean): void {
    setText(this.playerNameEl, player.name.toUpperCase());
    setText(this.playerLvEl, `Lv. ${player.level}`);

    // Remaining Player Squad Prism Pips (● ● ○)
    const showPlayerPips = player.totalPartyCount > 1;
    for (let i = 0; i < this.playerPrismPips.length; i++) {
      const pip = this.playerPrismPips[i];
      if (showPlayerPips && i < player.totalPartyCount) {
        pip.style.display = 'inline-block';
        pip.classList.toggle('spent', i >= player.livingPartyCount);
      } else {
        pip.style.display = 'none';
      }
    }

    const elemMeta = ELEMENT_META[player.element];
    this.playerElemBadgeEl.style.background = elemMeta.bg;
    this.playerElemBadgeEl.style.color = elemMeta.color;
    setText(this.playerElemBadgeEl, elemMeta.glyph);
    this.playerElemBadgeEl.title = player.element;

    const maxHp = Math.max(1, player.maxHp);
    const hpRatio = Math.max(0, Math.min(1, player.currentHp / maxHp));
    const blotRatio = Math.max(0, Math.min(0.5, (player.inkBlotHp ?? 0) / maxHp));
    const shieldRatio = Math.max(0, Math.min(1, (player.shieldHp ?? 0) / maxHp));

    setScaleX(this.playerHpFillEl, hpRatio);
    const pHpCls = `gk-bar-fill ${hpRatio > 0.45 ? 'hp-high' : hpRatio > 0.2 ? 'hp-mid' : 'hp-low'}`;
    if (this.playerHpFillEl.className !== pHpCls) this.playerHpFillEl.className = pHpCls;
    setScaleX(this.playerBlotFillEl, blotRatio);
    this.playerBlotFillEl.style.display = blotRatio > 0 ? 'block' : 'none';
    setScaleX(this.playerShieldFillEl, shieldRatio);
    this.playerShieldFillEl.style.display = shieldRatio > 0 ? 'block' : 'none';

    const curHpInt = Math.max(0, Math.ceil(player.currentHp));
    const effMax = Math.max(1, maxHp - Math.floor(player.inkBlotHp ?? 0));
    setText(
      this.playerHpTextEl,
      player.inkBlotHp > 0
        ? `${curHpInt} / ${effMax} (BLOT -${Math.floor(player.inkBlotHp)})`
        : player.shieldHp > 0
          ? `${curHpInt} / ${maxHp} (+${Math.ceil(player.shieldHp)} SHD)`
          : `${curHpInt} / ${maxHp}`
    );

    const flowRatio = Math.max(0, Math.min(1, player.flow / 100));
    setScaleX(this.playerFlowFillEl, flowRatio);
    this.playerFlowFillEl.classList.toggle('flow-full', player.flow >= 100);
    setText(
      this.playerFlowTextEl,
      player.flow >= 100 ? 'FLOW CRIT READY!' : `${Math.round(player.flow)}%`
    );

    // Pre-allocated pills (Zero innerHTML!)
    const pillSpecs: Array<{ text: string; cls: string }> = [];
    if (player.pristineBond) pillSpecs.push({ text: '✦ PRISTINE', cls: 'gk-pill pristine' });
    if (player.flow >= 100) pillSpecs.push({ text: '1.5× FLOW', cls: 'gk-pill flow-ready' });
    if (player.shieldHp > 0) {
      pillSpecs.push({ text: `⛨ ${Math.ceil(player.shieldHp)}`, cls: 'gk-pill shield' });
    }
    for (const s of player.statuses) {
      const suffix = s.type === 'Guard' ? ` (${s.remainingTicks})` : '';
      pillSpecs.push({ text: `${s.type}${suffix}`, cls: `gk-pill ${s.type.toLowerCase()}` });
    }
    for (const buff of player.buffLabels) {
      pillSpecs.push({ text: buff, cls: 'gk-pill' });
    }
    if (cozyMode) pillSpecs.push({ text: 'COZY', cls: 'gk-pill cozy' });

    for (let i = 0; i < this.playerPillEls.length; i++) {
      const el = this.playerPillEls[i];
      const spec = pillSpecs[i];
      if (spec) {
        el.style.display = 'inline-flex';
        if (el.className !== spec.cls) el.className = spec.cls;
        setText(el, spec.text);
      } else {
        el.style.display = 'none';
      }
    }

    const canSwap = player.livingPartyCount > 1;
    this.swapBtnEl.style.display = canSwap ? 'inline-flex' : 'none';
    if (canSwap) {
      setText(this.swapBtnEl, `[TAB] SWAP (${player.activePartyIndex + 1}/${player.totalPartyCount})`);
    }

    // Lead Monster Ability & Inspector Pill
    if (this.leadAbilityBtnEl && this.leadAbilityLabelEl) {
      if (player.ability) {
        this.leadAbilityBtnEl.style.display = 'inline-flex';
        setText(this.leadAbilityLabelEl, `ABILITY: ${player.ability.name.toUpperCase()}`);
      } else {
        this.leadAbilityBtnEl.style.display = 'none';
      }
    }

    // Support mini-bars (all non-lead members)
    const supports = player.squad.filter((m) => !m.isLead).slice(0, 2);
    for (let i = 0; i < this.supportRefs.length; i++) {
      const ref = this.supportRefs[i];
      const mon = supports[i];
      if (!mon) {
        ref.root.style.display = 'none';
        ref.partyIndex = -1;
        continue;
      }
      ref.root.style.display = 'block';
      ref.partyIndex = mon.partyIndex;
      ref.root.classList.toggle('fainted', mon.currentHp <= 0);
      ref.dot.style.background = ELEMENT_META[mon.element].color;
      setText(ref.name, mon.name.toUpperCase());
      setText(ref.lv, `Lv.${mon.level}`);
      const sMax = Math.max(1, mon.maxHp);
      const sHpRatio = Math.max(0, Math.min(1, mon.currentHp / sMax));
      const sBlotRatio = Math.max(0, Math.min(0.5, mon.inkBlotHp / sMax));
      setScaleX(ref.hpFill, sHpRatio);
      const sHpCls = `gk-bar-fill ${sHpRatio > 0.45 ? 'hp-high' : sHpRatio > 0.2 ? 'hp-mid' : 'hp-low'}`;
      if (ref.hpFill.className !== sHpCls) ref.hpFill.className = sHpCls;
      setScaleX(ref.blotFill, sBlotRatio);
      ref.blotFill.style.display = sBlotRatio > 0 ? 'block' : 'none';
    }

    // Active trait / relic / class chips
    const badges = player.activeBadges ?? [];
    for (let i = 0; i < this.badgeChipEls.length; i++) {
      const chip = this.badgeChipEls[i];
      const badge = badges[i];
      if (badge) {
        chip.style.display = 'inline-block';
        const cCls = `gk-icon-chip kind-${badge.kind}`;
        if (chip.className !== cCls) chip.className = cCls;
        setText(chip, badge.short);
        chip.title = badge.label;
      } else {
        chip.style.display = 'none';
      }
    }
  }

  private renderAetherBar(pool: AetherPool, aetherEnabled: boolean): void {
    if (!this.aetherBarEl) return;
    if (!aetherEnabled) {
      this.aetherBarEl.style.display = 'none';
      return;
    }
    this.aetherBarEl.style.display = 'flex';
    for (const el of AETHER_ORDER) {
      const ref = this.aetherRefs.get(el);
      if (!ref) continue;
      const val = Math.max(0, Math.floor(pool[el] ?? 0));
      if (val !== ref.lastVal) {
        ref.lastVal = val;
        setText(ref.count, String(val));
        const has = val > 0;
        ref.root.classList.toggle('has-pips', has);
        const meta = AETHER_META[el];
        ref.root.style.borderColor = has ? meta.border : '#3c4a5d';
        ref.root.style.background = has ? meta.bg : '#141c27';
      }
    }
  }

  private renderTelemetry(rollingWpm: number, cleanStreak: number): void {
    const text =
      cleanStreak >= 2
        ? `${Math.round(rollingWpm)} WPM · ${cleanStreak}× CLEAN`
        : `${Math.round(rollingWpm)} WPM`;
    if (text !== this.lastTelemetryText) {
      this.lastTelemetryText = text;
      this.telemetryPillEl.textContent = text;
    }
  }

  private renderTrainerPartyPips(
    pips: BattleHudRenderState['enemyPartyPips']
  ): void {
    if (!this.trainerPartyBarEl) return;
    if (!pips || pips.total <= 0) {
      this.trainerPartyBarEl.classList.remove('visible');
      return;
    }
    this.trainerPartyBarEl.classList.add('visible');
    const label = pips.trainerName
      ? `${pips.trainerName.toUpperCase()} · ${pips.remaining}/${pips.total}`
      : `PARTY · ${pips.remaining}/${pips.total}`;
    setText(this.trainerPartyNameEl, label);
    for (let i = 0; i < this.enemyPrismPips.length; i++) {
      const pip = this.enemyPrismPips[i];
      if (i < pips.total) {
        pip.style.display = 'inline-block';
        pip.classList.toggle('spent', i >= pips.remaining);
      } else {
        pip.style.display = 'none';
      }
    }
  }

  private renderEnemies(enemies: BattleHudEnemyState[], aetherEnabled: boolean): void {
    const multiEnemy = enemies.length > 1;
    for (let i = 0; i < this.enemyRefs.length; i++) {
      const ref = this.enemyRefs[i];
      const enemy = enemies[i];
      if (!enemy) {
        ref.root.style.display = 'none';
        continue;
      }
      ref.root.style.display = 'block';
      ref.slotIndex = enemy.slotIndex;
      const defeated = enemy.currentHp <= 0;
      const staggered = Boolean(aetherEnabled && !defeated && enemy.poise?.isStaggered);

      ref.root.classList.toggle('is-target', enemy.isTargeted && !defeated);
      ref.root.classList.toggle('is-staggered', staggered);
      ref.root.classList.toggle('is-defeated', defeated);

      ref.targetTag.style.display = enemy.isTargeted && !defeated && multiEnemy ? 'inline' : 'none';
      setText(ref.name, enemy.name.toUpperCase());
      setText(ref.lv, `Lv.${enemy.level}`);

      if (enemy.isBoss) {
        ref.rolePill.style.display = 'inline-flex';
        if (ref.rolePill.className !== 'gk-pill boss') ref.rolePill.className = 'gk-pill boss';
        setText(ref.rolePill, '★ ACE');
      } else if (enemy.isAlpha) {
        ref.rolePill.style.display = 'inline-flex';
        if (ref.rolePill.className !== 'gk-pill alpha') ref.rolePill.className = 'gk-pill alpha';
        setText(ref.rolePill, '◆ ALPHA');
      } else {
        ref.rolePill.style.display = 'none';
      }

      const elemMeta = ELEMENT_META[enemy.element];
      ref.elemBadge.style.background = elemMeta.bg;
      ref.elemBadge.style.color = elemMeta.color;
      setText(ref.elemBadge, elemMeta.glyph);
      ref.elemBadge.title = enemy.element;

      const maxHp = Math.max(1, enemy.maxHp);
      const hpRatio = Math.max(0, Math.min(1, enemy.currentHp / maxHp));
      setScaleX(ref.hpFill, hpRatio);
      const eHpCls = `gk-bar-fill ${hpRatio > 0.45 ? 'hp-high' : hpRatio > 0.2 ? 'hp-mid' : 'hp-low'}`;
      if (ref.hpFill.className !== eHpCls) ref.hpFill.className = eHpCls;
      setText(
        ref.hpText,
        defeated ? 'DEFEATED' : `${Math.max(0, Math.ceil(enemy.currentHp))} / ${maxHp}`
      );

      const showTick = (enemy.canBeCaught ?? !enemy.isBoss) && !defeated;
      ref.catchTick.style.display = showTick ? 'block' : 'none';
      if (showTick) {
        const tickPct = Math.round(Math.max(0.2, Math.min(0.75, enemy.catchThresholdRatio)) * 100);
        ref.catchTick.style.left = `${tickPct}%`;
      }

      // Option B Mode-Split: show Poise Pips & Stagger Break badge in Roguelite Expeditions; keep hidden in Story Campaign
      if (aetherEnabled && !defeated && enemy.poise) {
        if (enemy.poise.isStaggered) {
          ref.poiseWrap.style.display = 'none';
          ref.staggerBadge.style.display = 'inline-block';
          setText(
            ref.staggerBadge,
            `⚡ STAGGER ${Math.max(0, enemy.poise.staggerRemainingSec).toFixed(1)}s`
          );
        } else {
          ref.staggerBadge.style.display = 'none';
          ref.poiseWrap.style.display = 'inline-flex';
          for (let p = 0; p < ref.poisePips.length; p++) {
            const pip = ref.poisePips[p];
            if (p < enemy.poise.maxPips) {
              pip.style.display = 'inline-block';
              pip.classList.toggle('cracked', p >= enemy.poise.currentPips);
            } else {
              pip.style.display = 'none';
            }
          }
        }
      } else {
        ref.poiseWrap.style.display = 'none';
        for (let p = 0; p < ref.poisePips.length; p++) {
          ref.poisePips[p].style.display = 'none';
        }
        ref.staggerBadge.style.display = 'none';
      }

      // Elemental Weaknesses
      const weakEls = enemy.poise?.weakElements ?? [];
      for (let w = 0; w < ref.weakChips.length; w++) {
        const chip = ref.weakChips[w];
        const weakEl = weakEls[w];
        if (weakEl) {
          const wMeta = ELEMENT_META[weakEl];
          chip.style.display = 'inline-block';
          chip.style.background = wMeta.bg;
          chip.style.color = wMeta.color;
          chip.style.borderColor = wMeta.color;
          setText(chip, ELEMENT_SHORT[weakEl]);
        } else {
          chip.style.display = 'none';
        }
      }

      // ATB Charge bar
      setScaleX(ref.chargeFill, defeated ? 0 : staggered ? 1 : enemy.chargeRatio);
      const chCls = `gk-bar-fill charge${staggered ? ' staggered' : enemy.stunMs > 0 ? ' stunned' : ''}`;
      if (ref.chargeFill.className !== chCls) ref.chargeFill.className = chCls;

      // Status pills
      const statusSpecs: Array<{ text: string; cls: string }> = [];
      if (enemy.terraShielded && !defeated) {
        statusSpecs.push({ text: '⛨ ARMOR', cls: 'gk-pill armor' });
      }
      for (const s of enemy.statuses) {
        const extra = s.type === 'Burn' ? ` (${s.remainingTicks})` : '';
        statusSpecs.push({ text: `${s.type}${extra}`, cls: `gk-pill ${s.type.toLowerCase()}` });
      }
      for (let s = 0; s < ref.statusPills.length; s++) {
        const pill = ref.statusPills[s];
        const spec = statusSpecs[s];
        if (spec) {
          pill.style.display = 'inline-flex';
          if (pill.className !== spec.cls) pill.className = spec.cls;
          setText(pill, spec.text);
        } else {
          pill.style.display = 'none';
        }
      }
    }
  }

  private renderBridge(state: BattleHudRenderState): void {
    const verseActive = state.phase === 'active' && Boolean(state.grandVerse);
    const hideBridge =
      verseActive ||
      state.phase === 'capture' ||
      state.phase === 'victory' ||
      state.phase === 'defeat';
    this.bridgeWrapEl.classList.toggle('hidden', hideBridge);
    if (hideBridge) return;

    const parryActive = Boolean(state.parry && state.parry.active);
    this.bridgeBoxEl.classList.toggle('parry-active', parryActive);

    if (parryActive && state.parry) {
      setText(this.parryTypedSpan, state.parry.word.slice(0, state.parry.typed.length));
      setText(this.parryRemainSpan, state.parry.word.slice(state.parry.typed.length));
      const remSec = Math.max(0, state.parry.remainingMs / 1000);
      setText(this.parryTimeEl, `[${remSec.toFixed(1)}s]`);
      const ratio =
        state.parry.durationMs > 0 ? state.parry.remainingMs / state.parry.durationMs : 0;
      setScaleX(this.parryBarFillEl, ratio);
    } else {
      let idleText: string;
      if (state.aetherEnabled && state.intent.allStaggered) {
        idleText = `⚡ ALL FOES STAGGERED (1.5× DMG) · Pour on clean words!`;
      } else if (state.cozyMode) {
        idleText = `COZY TEMPO · Target: ${state.intent.targetName} · Type any card below`;
      } else {
        const sec = Math.max(0.1, state.intent.nextStrikeSec).toFixed(1);
        const multiHint = state.enemies.filter((e) => e.currentHp > 0).length > 1 ? ' · [◀/▶] TARGET' : '';
        idleText = `Next strike in ${sec}s (${state.intent.attackerName}) · Target: ${state.intent.targetName}${multiHint}`;
      }
      if (idleText !== this.lastBridgeIdleText) {
        this.lastBridgeIdleText = idleText;
        this.bridgeIdleTextEl.textContent = idleText;
      }
    }
  }

  private renderFingerGuide(hint: string | null, phase: BattlePhase, verseActive: boolean): void {
    if (!this.fingerGuideEl) return;
    const show = !verseActive && Boolean(hint) && (phase === 'active' || phase === 'capture');
    this.fingerGuideEl.style.display = show ? 'block' : 'none';
    if (show && hint) {
      setText(this.fingerGuideEl, `🤚 ${hint}`);
    }
  }

  private renderCards(state: BattleHudRenderState): void {
    const verseActive = state.phase === 'active' && Boolean(state.grandVerse);
    const hideCards =
      verseActive ||
      state.phase === 'capture' ||
      state.phase === 'victory' ||
      state.phase === 'defeat';
    this.cardsTrayEl.classList.toggle('hidden', hideCards);
    if (this.tacticalStripEl) {
      this.tacticalStripEl.style.display = hideCards ? 'none' : 'flex';
    }
    if (hideCards) return;

    // Tactical Shortcut Pills ([TAB] Swap & [ENTER] Satchel — zero letter reservations!)
    const showSwap = Boolean(state.swapWordAvailable) && state.phase === 'active';
    this.swapPillEl.style.display = showSwap ? 'inline-flex' : 'none';

    const showItem = Boolean(state.itemWordAvailable) && state.phase === 'active';
    this.itemPillEl.style.display = showItem ? 'inline-flex' : 'none';
    if (showItem) {
      setText(this.itemCountSpan, `×${state.itemTotalCount ?? 0}`);
    }

    const flowReady = state.player.flow >= 100;
    const aetherOn = Boolean(state.aetherEnabled);

    for (let i = 0; i < this.cardRefs.length; i++) {
      const ref = this.cardRefs[i];
      const card = state.cards[i];
      if (!card) {
        ref.root.style.display = 'none';
        continue;
      }
      ref.root.style.display = 'flex';

      const elemColor =
        card.move.element === 'Universal' || card.move.element === 'Neutral'
          ? '#d8e3f0'
          : ELEMENT_META[card.move.element]?.color ?? '#d8e3f0';

      ref.dot.style.background = elemColor;
      ref.root.style.setProperty('--gk-card-accent', elemColor);
      setText(
        ref.elemText,
        card.isSynergy
          ? state.synergyPartnerName
            ? `SYNERGY + ${state.synergyPartnerName.toUpperCase()}`
            : 'SYNERGY'
          : card.move.element === 'Universal' || card.move.element === 'Neutral'
            ? 'NEUTRAL'
            : card.move.element.toUpperCase()
      );

      // Effectiveness badge
      if (card.move.power > 0 && card.effectiveness === 'super') {
        ref.effBadge.style.display = 'inline-block';
        if (ref.effBadge.className !== 'gk-mini-badge super') ref.effBadge.className = 'gk-mini-badge super';
        setText(ref.effBadge, '▲ 1.5× SUPER');
      } else if (card.move.power > 0 && card.effectiveness === 'resisted') {
        ref.effBadge.style.display = 'inline-block';
        if (ref.effBadge.className !== 'gk-mini-badge resisted') ref.effBadge.className = 'gk-mini-badge resisted';
        setText(ref.effBadge, '▼ 0.75×');
      } else {
        ref.effBadge.style.display = 'none';
      }

      // Flow badge
      const showFlow = flowReady && card.move.power > 0;
      ref.flowBadge.style.display = showFlow ? 'inline-block' : 'none';

      // Sticker badge
      ref.stickerBadge.style.display = card.stickerId ? 'inline-block' : 'none';

      // Signature Skill badge & styling
      const isSig =
        !card.isSynergy &&
        Boolean(state.player.signatureSkill && state.player.signatureSkill.moveId === card.move.id);
      ref.sigBadge.style.display = isSig ? 'inline-block' : 'none';
      ref.root.classList.toggle('signature-card', isSig);

      // Option B Mode-Split: show Poise & Aether badges in Roguelite Expeditions; keep clean in Story Campaign
      if (aetherOn && (card.estimatedPoiseDamage ?? 0) > 0) {
        ref.poiseBadge.style.display = 'inline-block';
        setText(ref.poiseBadge, `◆ -${card.estimatedPoiseDamage} POISE`);
      } else {
        ref.poiseBadge.style.display = 'none';
      }

      // Status badge
      if (card.move.status && card.move.status !== 'None') {
        ref.statusBadge.style.display = 'inline-block';
        setText(ref.statusBadge, card.move.status.toUpperCase());
      } else {
        ref.statusBadge.style.display = 'none';
      }

      if (aetherOn) {
        if (card.isSynergy) {
          ref.aetherBadge.style.display = 'inline-block';
          setText(ref.aetherBadge, `✦ ${formatAetherCostCompact(card.synergyCost)}`);
        } else if ((card.move.aetherGen ?? 1) > 0) {
          const genEl =
            card.move.element === 'Universal' || card.move.element === 'Neutral'
              ? ELEMENT_SHORT[state.player.element]
              : ELEMENT_SHORT[card.move.element];
          ref.aetherBadge.style.display = 'inline-block';
          setText(ref.aetherBadge, `+${card.move.aetherGen ?? 1} ${genEl}`);
        } else {
          ref.aetherBadge.style.display = 'none';
        }
      } else {
        ref.aetherBadge.style.display = 'none';
      }

      setText(ref.typedSpan, card.word.slice(0, card.typed.length));
      setText(ref.remainSpan, card.word.slice(card.typed.length));
      ref.remainSpan.style.opacity = String(card.fadeAlpha);

      setText(ref.slotPill, getSlotPillLabel(card, state.synergyTitle, state.player.signatureSkill));

      ref.root.classList.toggle('locked', card.locked);
      ref.root.classList.toggle('dimmed', state.anyTargetLocked && !card.locked);
      ref.root.classList.toggle('synergy-card', Boolean(card.isSynergy));
      ref.root.classList.toggle(
        'flow-supercharged',
        flowReady && !card.locked && !card.isSynergy && card.move.power > 0
      );

      if (card.sizzleMs !== undefined && card.sizzleMaxMs && card.sizzleMaxMs > 0) {
        ref.sizzleTrack.classList.add('visible');
        setScaleX(ref.sizzleFill, card.sizzleMs / card.sizzleMaxMs);
      } else {
        ref.sizzleTrack.classList.remove('visible');
      }
    }

    // Shimmering Golden SOUL-BIND (`catch`) Card (or Out-of-Orbs warning when wild is ready)
    const showOutOfOrbs = Boolean(state.catchOutOfOrbs) && !state.catchAvailable && state.phase === 'active';
    const showCatch = (state.catchAvailable || showOutOfOrbs) && state.phase === 'active';
    this.catchCardEl.style.display = showCatch ? 'flex' : 'none';
    if (showCatch) {
      this.catchCardEl.classList.toggle('out-of-orbs', showOutOfOrbs);
      if (showOutOfOrbs) {
        setText(this.catchHeaderLeftSpan, '🔴 0 ORBS LEFT');
        setText(this.catchTargetSpan, 'NO ORBS');
        setText(this.catchTypedSpan, '');
        setText(this.catchRemainSpan, 'NO ORBS');
        setText(this.catchOrbBtnEl, 'BUY AT TOWN MARKET');
        this.catchOrbBtnEl.classList.add('static');
        setText(this.catchSlotPillEl, 'VISIT SCRIBE MARKET');
        this.catchCardEl.classList.remove('locked');
        this.catchCardEl.classList.toggle('dimmed', state.anyTargetLocked);
      } else {
        const fullWord = 'catch';
        setText(this.catchHeaderLeftSpan, '✦ WILD READY');
        setText(this.catchTypedSpan, fullWord.slice(0, state.catchTyped.length));
        setText(this.catchRemainSpan, fullWord.slice(state.catchTyped.length));
        setText(
          this.catchTargetSpan,
          state.catchTargetName ? `BIND ${state.catchTargetName.toUpperCase()}` : 'SOUL-BIND'
        );
        const orb = state.catchOrb;
        if (orb) {
          const suffix = orb.isExpeditionFree
            ? 'EXPEDITION PRISM'
            : `${orb.icon} ${orb.shortName} ×${orb.qty}${orb.canCycle ? ' ⇄' : ''}`;
          setText(this.catchOrbBtnEl, suffix);
          this.catchOrbBtnEl.classList.toggle('static', !orb.canCycle);
          setText(
            this.catchSlotPillEl,
            orb.bonusLabel ? `✦ ${orb.bonusLabel}` : '✦ USES 1 ORB · 0 TYPOS = ★'
          );
        } else {
          setText(this.catchOrbBtnEl, '0 TYPOS = 33% SHINY');
          this.catchOrbBtnEl.classList.add('static');
          setText(this.catchSlotPillEl, '✦ SOUL-BIND');
        }
        const catchLocked = state.catchTyped.length > 0;
        this.catchCardEl.classList.toggle('locked', catchLocked);
        this.catchCardEl.classList.toggle('dimmed', state.anyTargetLocked && !catchLocked);
      }
    }
  }

  private renderGrandVerse(
    gv: BattleHudRenderState['grandVerse'],
    phase: BattlePhase,
    fingerGuideHint: string | null
  ): void {
    if (!this.gvOverlayEl) return;
    const visible = phase === 'active' && Boolean(gv);
    this.gvOverlayEl.classList.toggle('visible', visible);
    if (!visible || !gv) {
      this.lastGrandVersePhrase = '';
      this.lastGrandVersePortrait = '';
      return;
    }

    const accent = gv.bossAccentColor || '#ffd866';
    this.gvOverlayEl.style.setProperty('--gk-gv-accent', accent);

    // Boss header & portrait
    const bossLabel =
      gv.bossMonsterName && gv.bossMonsterName.toUpperCase() !== gv.bossName.toUpperCase()
        ? `${gv.bossName.toUpperCase()} · ${gv.bossMonsterName.toUpperCase()}`
        : gv.bossName.toUpperCase();
    setText(this.gvBossTitleEl, bossLabel);

    if (gv.bossPortraitPath) {
      if (this.lastGrandVersePortrait !== gv.bossPortraitPath) {
        this.lastGrandVersePortrait = gv.bossPortraitPath;
        this.gvPortraitImgEl.src = gv.bossPortraitPath;
        this.gvPortraitImgEl.alt = gv.bossName;
        this.gvPortraitFrameEl.style.display = 'flex';
      }
    } else {
      this.gvPortraitFrameEl.style.display = 'none';
      this.lastGrandVersePortrait = '';
    }

    if (gv.bossQuote) {
      this.gvQuoteRibbonEl.style.display = 'inline-flex';
      setText(this.gvQuoteTextEl, `"${gv.bossQuote}"`);
    } else {
      this.gvQuoteRibbonEl.style.display = 'none';
    }

    // Countdown timer & fuse urgency
    const urgent = !gv.cozyMode && gv.remainingSec <= 3.0;
    this.gvTimerBoxEl.classList.toggle('urgent', urgent);
    this.gvFuseFillEl.classList.toggle('urgent', urgent);
    this.gvFuseFillEl.classList.toggle('cozy', gv.cozyMode);
    setText(this.gvTimeEl, gv.cozyMode ? '∞ COZY' : `${Math.max(0, gv.remainingSec).toFixed(1)}s`);
    setScaleX(this.gvFuseFillEl, gv.cozyMode ? 1 : gv.ratio);

    // Rebuild pre-allocated word & char token layout ONLY when phrase changes (Zero-GC!)
    if (this.lastGrandVersePhrase !== gv.phrase) {
      this.lastGrandVersePhrase = gv.phrase;
      this.gvCharSlots = [];
      this.gvWordSpansActive = [];

      const words = gv.phrase.split(' ');
      let charCursor = 0;

      for (let w = 0; w < this.gvWordRefs.length; w++) {
        const wRef = this.gvWordRefs[w];
        const word = words[w];
        const spaceEl = w > 0 ? this.gvSpaceRefs[w - 1] : null;

        if (word === undefined) {
          wRef.root.style.display = 'none';
          if (spaceEl) spaceEl.style.display = 'none';
          continue;
        }

        if (spaceEl) {
          spaceEl.style.display = 'inline-flex';
          this.gvCharSlots[charCursor] = spaceEl;
          charCursor += 1;
        }

        wRef.root.style.display = 'inline-flex';
        const wordStart = charCursor;
        for (let c = 0; c < wRef.chars.length; c++) {
          const cEl = wRef.chars[c];
          const ch = word[c];
          if (ch === undefined) {
            cEl.style.display = 'none';
            continue;
          }
          cEl.style.display = 'inline-flex';
          setText(cEl, ch);
          if (requiresShiftForChar(ch)) {
            cEl.dataset.shift = '1';
          } else {
            delete cEl.dataset.shift;
          }
          this.gvCharSlots[charCursor] = cEl;
          charCursor += 1;
        }
        this.gvWordSpansActive.push({
          wordEl: wRef.root,
          start: wordStart,
          end: charCursor,
        });
      }
    }

    // Update character & word visual states cleanly without DOM allocations
    const typedLen = gv.typed.length;
    for (let i = 0; i < this.gvCharSlots.length; i++) {
      const el = this.gvCharSlots[i];
      if (!el) continue;
      const isSpace = gv.phrase[i] === ' ';
      const isDone = i < typedLen;
      const isCurrent = i === typedLen;
      if (isSpace) {
        const nextCls = `gk-gv-space${isDone ? ' done' : isCurrent ? ' current' : ''}`;
        if (el.className !== nextCls) el.className = nextCls;
        setText(el, isCurrent ? 'SPACE' : isDone ? '·' : '␣');
      } else {
        el.classList.toggle('done', isDone);
        el.classList.toggle('current', isCurrent);
      }
    }

    for (let w = 0; w < this.gvWordSpansActive.length; w++) {
      const seg = this.gvWordSpansActive[w];
      const wDone = typedLen >= seg.end;
      const wActive = typedLen >= seg.start && typedLen < seg.end;
      seg.wordEl.classList.toggle('word-done', wDone);
      seg.wordEl.classList.toggle('word-active', wActive);
    }

    // Progress & dynamic action directives
    const progress = getGrandVerseProgress(gv.phrase, typedLen);
    setScaleX(this.gvChargeFillEl, progress.progressRatio);
    setText(this.gvChargePctEl, `${Math.round(progress.progressRatio * 100)}%`);
    setText(
      this.gvWordCounterEl,
      `WORD ${Math.min(progress.totalWords, progress.currentWordIndex + 1)} / ${progress.totalWords}`
    );

    if (gv.typos === 0) {
      this.gvAccuracyPillEl.className = 'gk-gv-stat-pill clean';
      setText(this.gvAccuracyPillEl, '✦ PERFECT');
    } else {
      this.gvAccuracyPillEl.className = 'gk-gv-stat-pill';
      setText(this.gvAccuracyPillEl, `${gv.typos} TYPO${gv.typos === 1 ? '' : 'S'}`);
    }

    // Unmistakable live directive + Next Key indicator
    if (progress.needsSpace) {
      setText(this.gvDirectiveEl, 'PRESS [SPACE] NOW FOR THE NEXT WORD!');
      this.gvDirectiveEl.classList.add('space-prompt');
      this.gvNextCueEl.classList.add('is-space');
      this.gvNextCueEl.classList.remove('is-shift');
      setText(this.gvNextKeycapEl, 'SPACE');
    } else if (progress.needsShift && progress.nextChar) {
      setText(this.gvDirectiveEl, `HOLD [SHIFT] + TYPE "${progress.nextChar}"!`);
      this.gvDirectiveEl.classList.remove('space-prompt');
      this.gvNextCueEl.classList.remove('is-space');
      this.gvNextCueEl.classList.add('is-shift');
      setText(this.gvNextKeycapEl, `⇧ SHIFT + ${progress.nextChar}`);
    } else if (progress.nextChar) {
      setText(this.gvDirectiveEl, 'TYPE THE FULL SENTENCE TO UNLEASH FLOW BURST!');
      this.gvDirectiveEl.classList.remove('space-prompt');
      this.gvNextCueEl.classList.remove('is-space', 'is-shift');
      setText(this.gvNextKeycapEl, progress.nextChar.toUpperCase());
    }

    if (fingerGuideHint) {
      this.gvFingerHintEl.style.display = 'inline-flex';
      this.gvSpaceReminderEl.style.display = 'none';
      setText(this.gvFingerHintEl, `🤚 ${fingerGuideHint}`);
    } else {
      this.gvFingerHintEl.style.display = 'none';
      this.gvSpaceReminderEl.style.display = 'inline-flex';
    }
  }

  private renderCapture(capture: CaptureState | null, phase: BattlePhase): void {
    const visible = phase === 'capture' && Boolean(capture && capture.active);
    this.captureOverlayEl.classList.toggle('visible', visible);
    if (!visible || !capture) return;

    const isRelaxed = capture.catchMode === 'relaxed';
    const isHard = capture.catchMode === 'hard';
    const ratio = isRelaxed
      ? 1
      : capture.ringDurationMs > 0
        ? Math.max(0, Math.min(1, capture.ringRemainingMs / capture.ringDurationMs))
        : 0;
    const offset = CAPTURE_RING_CIRCUMFERENCE * (1 - ratio);
    this.captureRingCircleEl.setAttribute('stroke-dashoffset', offset.toFixed(2));
    this.captureRingCircleEl.setAttribute(
      'stroke',
      capture.shakeMs > 0
        ? '#ff625c'
        : isRelaxed
          ? '#63d8ff'
          : isHard
            ? ratio > 0.35
              ? '#ff9d4d'
              : '#ff5c5c'
            : ratio > 0.35
              ? '#46f092'
              : '#ffcf54'
    );

    const orbPrefix = capture.orbIcon && capture.orbName ? `${capture.orbIcon} ${capture.orbName.toUpperCase()} · ` : '✦ ';
    if (isRelaxed) {
      setText(this.captureHeaderEl, `${orbPrefix}SOUL-BINDING · NO TIMER ✦`);
    } else if (isHard) {
      const sec = (capture.ringRemainingMs / 1000).toFixed(1);
      setText(this.captureHeaderEl, `${orbPrefix}HARD BIND · PERFECT ONLY (${sec}s) ✦`);
    } else {
      const sec = (capture.ringRemainingMs / 1000).toFixed(1);
      setText(this.captureHeaderEl, `${orbPrefix}${capture.currentChancePct}% CHANCE (${sec}s) ✦`);
    }

    const activeWord = capture.words[capture.currentWordIndex] ?? '';
    setText(this.captureTypedSpan, activeWord.slice(0, capture.typed.length));
    setText(this.captureRemainSpan, activeWord.slice(capture.typed.length));

    for (let i = 0; i < this.captureStepEls.length; i++) {
      const stepEl = this.captureStepEls[i];
      const w = capture.words[i] ?? '';
      const isDone = i < capture.currentWordIndex;
      const isActive = i === capture.currentWordIndex;
      stepEl.className = `gk-capture-step${isDone ? ' done' : isActive ? ' active' : ''}`;
      stepEl.textContent = `${isDone ? '✓ ' : isActive ? '► ' : ''}${w}`;
    }

    if (isHard) {
      this.capturePristineEl.classList.remove('broken');
      this.capturePristineEl.textContent = '⚠ HARD MODE: 0 TYPOS & BEAT TIMER REQUIRED (33% ★ SHINY)';
    } else if (isRelaxed) {
      if (capture.totalTypos === 0) {
        this.capturePristineEl.classList.remove('broken');
        this.capturePristineEl.textContent = '∞ NO TIMER · 0 TYPOS = 33% ★ SHINY PRISTINE (+5% SPD)';
      } else {
        this.capturePristineEl.classList.add('broken');
        this.capturePristineEl.textContent = `∞ NO TIMER · TYPOS: ${capture.totalTypos} — FINISH ALL 3 TO CATCH!`;
      }
    } else {
      if (capture.totalTypos === 0) {
        this.capturePristineEl.classList.remove('broken');
        this.capturePristineEl.textContent = `CATCH CHANCE: ${capture.currentChancePct}% · 0 TYPOS = 100% + 33% ★ SHINY!`;
      } else {
        this.capturePristineEl.classList.add('broken');
        this.capturePristineEl.textContent = `CATCH CHANCE: ${capture.currentChancePct}% · TYPOS: ${capture.totalTypos} — PERFECT WORDS BOOST %!`;
      }
    }
  }

  private renderEndBanner(banner: BattleHudRenderState['bannerMessage']): void {
    const key = banner ? `${banner.tone}|${banner.title}|${banner.subtitle}` : '';
    if (key === this.lastBannerKey) return;
    this.lastBannerKey = key;

    if (!banner) {
      this.endBannerEl.className = 'gk-end-banner';
      return;
    }
    this.endTitleEl.textContent = banner.title;
    this.endSubEl.textContent = banner.subtitle;
    this.endBannerEl.className = `gk-end-banner visible tone-${banner.tone}`;
  }

  showToast(message: string, tone: ToastTone = 'gold', durationMs = 1500): void {
    if (!this.toastEl) return;
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    this.toastEl.textContent = message;
    this.toastEl.className = `gk-toast visible tone-${tone}`;
    this.toastTimeout = window.setTimeout(() => {
      if (this.toastEl) {
        this.toastEl.classList.remove('visible');
      }
      this.toastTimeout = null;
    }, durationMs);
  }

  triggerCardShake(slotIndex: number): void {
    const ref = this.cardRefs[slotIndex];
    if (!ref) return;
    this.pulseShake(ref.root);
  }

  triggerLetterPop(slotIndex: number): void {
    const ref = this.cardRefs[slotIndex];
    if (!ref) return;
    this.pulseClass(ref.typedSpan, 'gk-letter-pop', 95);
  }

  triggerParryLetterPop(): void {
    if (!this.parryTypedSpan) return;
    this.pulseClass(this.parryTypedSpan, 'gk-letter-pop', 95);
  }

  triggerGrandVerseLetterPop(charIndex: number): void {
    const slotEl = this.gvCharSlots[charIndex];
    if (slotEl) {
      this.pulseClass(slotEl, 'gk-gv-pop', 130);
    }
  }

  triggerGrandVerseWordPulse(): void {
    if (!this.gvPanelEl) return;
    this.pulseClass(this.gvPanelEl, 'gk-gv-word-pulse', 240);
  }

  triggerGrandVerseShake(): void {
    if (!this.gvPanelEl) return;
    this.pulseShake(this.gvPanelEl);
  }

  triggerCatchLetterPop(): void {
    if (!this.catchTypedSpan) return;
    this.pulseClass(this.catchTypedSpan, 'gk-letter-pop', 95);
  }

  triggerSwapShake(): void {
    if (!this.swapPillEl) return;
    this.pulseShake(this.swapPillEl);
  }

  triggerItemShake(): void {
    if (!this.itemPillEl) return;
    this.pulseShake(this.itemPillEl);
  }

  triggerCardFire(slotIndex: number): void {
    const ref = this.cardRefs[slotIndex];
    if (!ref) return;
    this.pulseClass(ref.root, 'gk-card-fire', 75);
  }

  private pulseClass(el: HTMLElement, cls: string, durationMs: number): void {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    window.setTimeout(() => {
      el.classList.remove(cls);
    }, durationMs);
  }

  triggerParryShake(): void {
    if (!this.bridgeBoxEl) return;
    this.pulseShake(this.bridgeBoxEl);
  }

  triggerCatchShake(): void {
    if (!this.catchCardEl) return;
    this.pulseShake(this.catchCardEl);
  }

  triggerCaptureShake(): void {
    if (!this.captureWordBoxEl) return;
    this.pulseShake(this.captureWordBoxEl);
    this.pulseShake(this.captureRingWrapEl);
  }

  private pulseShake(el: HTMLElement): void {
    el.classList.remove('gk-shake');
    void el.offsetWidth;
    el.classList.add('gk-shake');
    window.setTimeout(() => {
      el.classList.remove('gk-shake');
    }, 220);
  }

  destroy(): void {
    this.closeInspector();
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    if (this.swapBtnEl) {
      this.swapBtnEl.removeEventListener('click', this.handleSwapBtnClick);
    }
    if (this.root && this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
    this.root = null;
    this.container = null;
    this.pendingState = null;
    this.dirty = false;
    this.cardRefs = [];
    this.enemyRefs = [];
    this.supportRefs = [];
    this.playerPillEls = [];
    this.playerPrismPips = [];
    this.enemyPrismPips = [];
    this.badgeChipEls = [];
    this.captureStepEls = [];
    this.gvWordRefs = [];
    this.gvSpaceRefs = [];
    this.gvCharSlots = [];
    this.gvWordSpansActive = [];
    this.aetherRefs.clear();
    this.lastTelemetryText = '';
    this.lastBridgeIdleText = '';
    this.lastBannerKey = '';
    this.lastGrandVersePhrase = '';
    this.lastGrandVersePortrait = '';
  }
}
