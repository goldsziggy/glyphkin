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
  name: string;
  level: number;
  element: ElementType;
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
  /** Typing-driven tactical actions (`swap` and `item`) */
  swapWordAvailable?: boolean;
  swapTyped?: string;
  itemWordAvailable?: boolean;
  itemTyped?: string;
  itemTotalCount?: number;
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

const STYLE_ID = 'gk-battle-hud-v2-styles';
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

function getSlotPillLabel(card: ActiveMoveCard, synergyTitle?: string | null): string {
  if (card.isSynergy) {
    return synergyTitle ? `✦ ${synergyTitle.toUpperCase()}` : '✦ DUAL SYNERGY';
  }
  const slot: MoveSlot = card.move.slot;
  if (slot === 'Quick Jab') return 'QUICK JAB';
  if (slot === 'Heavy Strike') return 'HEAVY STRIKE';
  if (slot === 'Finisher') return `${card.move.element.toUpperCase()} FINISHER`;
  if (slot === 'Skill') {
    const el =
      card.move.element === 'Universal' || card.move.element === 'Neutral'
        ? 'LEXICON'
        : card.move.element.toUpperCase();
    return `${el} SKILL`;
  }
  return card.move.word.toUpperCase();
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

function ensureStylesInjected(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gk-battle-hud {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 14px 20px 20px;
      pointer-events: none;
      color: var(--gk-ivory, #f5efe0);
      font-family: var(--gk-font-ui, 'Trebuchet MS', sans-serif);
      max-width: 1440px;
      margin: 0 auto;
    }

    .gk-battle-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      width: 100%;
    }

    /* ===== TOP-LEFT: 3-MEMBER SQUAD HUD ===== */
    .gk-squad-stack {
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 326px;
      flex-shrink: 0;
    }

    .gk-hud-box {
      padding: 9px 13px;
      background: linear-gradient(180deg, #2b394c 0%, #1d2735 100%);
      border: 3px solid #c59852;
      border-radius: 9px;
      box-shadow:
        inset 0 0 0 2px #11161e,
        0 4px 0 rgba(12, 16, 22, 0.78);
      position: relative;
    }

    .gk-rivet {
      position: absolute;
      width: 5px;
      height: 5px;
      background: #e6bf7c;
      border: 1px solid #12171f;
      border-radius: 1px;
      pointer-events: none;
    }
    .gk-rivet.tl { top: 3px; left: 3px; }
    .gk-rivet.tr { top: 3px; right: 3px; }
    .gk-rivet.bl { bottom: 3px; left: 3px; }
    .gk-rivet.br { bottom: 3px; right: 3px; }

    .gk-hud-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 5px;
    }

    .gk-hud-title-group {
      display: flex;
      align-items: baseline;
      gap: 6px;
      min-width: 0;
    }

    .gk-prism-strip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-left: 4px;
    }
    .gk-prism-pip {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      border: 1.5px solid #10151d;
      background: radial-gradient(circle at 35% 30%, #fff8c4 0%, #f5b942 60%, #a66914 100%);
      box-shadow: 0 0 5px rgba(255, 214, 92, 0.65);
      display: inline-block;
    }
    .gk-prism-pip.spent {
      background: #17202d;
      border-color: #4f627a;
      box-shadow: none;
    }
    .gk-trainer-party-bar {
      width: 100%;
      padding: 4px 10px;
      border-radius: 7px;
      background: linear-gradient(90deg, #2a1d2e 0%, #1c2436 100%);
      border: 2px solid #d4a657;
      box-shadow: 0 3px 0 rgba(10, 14, 20, 0.72);
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.05em;
      color: #ffebb8;
    }
    .gk-trainer-party-bar.visible { display: flex; }

    .gk-mon-name {
      font-size: 18px;
      font-weight: 900;
      letter-spacing: 0.04em;
      color: #f9f3e3;
      text-shadow: 0 2px 0 #11161e;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .gk-mon-lv {
      font-size: 12px;
      font-weight: 800;
      color: #e6c989;
      text-shadow: 0 1px 0 #11161e;
      white-space: nowrap;
    }

    .gk-elem-badge {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      border: 2px solid #12171f;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-size: 13px;
      font-weight: 900;
      line-height: 1;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
    }

    .gk-bar-row {
      display: flex;
      align-items: center;
      gap: 7px;
      margin-bottom: 5px;
    }
    .gk-bar-row:last-of-type { margin-bottom: 0; }

    .gk-bar-label {
      width: 38px;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.05em;
      text-shadow: 0 1px 0 #10151d;
      flex-shrink: 0;
    }
    .gk-bar-label.hp { color: #96ec9f; }
    .gk-bar-label.flow { color: #ffd166; }

    .gk-bar-track {
      flex: 1;
      height: 17px;
      background: #121923;
      border: 2px solid #0e131a;
      border-radius: 5px;
      position: relative;
      overflow: hidden;
      box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.65);
    }
    .gk-bar-track.slim { height: 11px; }
    .gk-bar-track.mini { height: 9px; border-width: 1px; }

    .gk-bar-fill {
      position: absolute;
      inset: 0;
      transform-origin: left center;
      border-radius: 2px;
      will-change: transform;
    }
    .gk-bar-fill.hp-high { background: linear-gradient(180deg, #62e076 0%, #37b44f 100%); }
    .gk-bar-fill.hp-mid { background: linear-gradient(180deg, #ffcf54 0%, #d9911e 100%); }
    .gk-bar-fill.hp-low { background: linear-gradient(180deg, #ff6b63 0%, #cc2e2e 100%); }
    .gk-bar-fill.flow { background: linear-gradient(180deg, #ffe27a 0%, #e59824 100%); }
    .gk-bar-fill.flow.flow-full {
      background: linear-gradient(90deg, #ffdf66 0%, #fff7b8 50%, #ffad2e 100%);
      box-shadow: 0 0 10px rgba(255, 215, 92, 0.85);
    }
    .gk-bar-fill.charge { background: linear-gradient(180deg, #e09a43 0%, #b35a24 100%); }
    .gk-bar-fill.charge.stunned { background: linear-gradient(180deg, #67d8ff 0%, #2a87bd 100%); }
    .gk-bar-fill.charge.staggered { background: linear-gradient(180deg, #ffe066 0%, #d49419 100%); }

    /* Ink Blot dark-purple corrupted MaxHP segment anchored right */
    .gk-blot-fill {
      position: absolute;
      inset: 0;
      transform-origin: right center;
      background: repeating-linear-gradient(
        -45deg,
        #4e1b6e 0px,
        #4e1b6e 5px,
        #2b0d42 5px,
        #2b0d42 10px
      );
      border-left: 1px solid #b56dff;
      will-change: transform;
      pointer-events: none;
    }

    /* Shield cyan overlay on top edge of HP bar */
    .gk-shield-fill {
      position: absolute;
      left: 0;
      right: 0;
      top: 0;
      height: 5px;
      transform-origin: left center;
      background: linear-gradient(90deg, #5ce8ff 0%, #c4faff 100%);
      box-shadow: 0 0 6px rgba(92, 232, 255, 0.85);
      will-change: transform;
      pointer-events: none;
    }

    .gk-hp-text {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--gk-font-mono, monospace);
      font-size: 11px;
      font-weight: 900;
      color: #ffffff;
      text-shadow: 0 1px 2px #090d12, 1px 0 1px #090d12, -1px 0 1px #090d12;
      letter-spacing: 0.03em;
      pointer-events: none;
    }

    .gk-catch-tick {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 30%;
      width: 2px;
      background: rgba(255, 232, 125, 0.9);
      box-shadow: 0 0 4px rgba(255, 224, 102, 0.9);
      pointer-events: none;
    }

    .gk-hud-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      margin-top: 6px;
      min-height: 18px;
    }

    .gk-pill {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      border: 1px solid #12171f;
      background: #1a2433;
      color: #dbe6f2;
      white-space: nowrap;
    }
    .gk-pill.pristine { background: #194d66; border-color: #79ecff; color: #d9fbff; }
    .gk-pill.boss { background: #6b2914; border-color: #ffcf6e; color: #ffe8a3; }
    .gk-pill.alpha { background: #59330c; border-color: #ffae42; color: #ffe3b0; }
    .gk-pill.burn { background: #5a2214; border-color: #ff8b4d; color: #ffd4b8; }
    .gk-pill.soak { background: #143959; border-color: #5bc6ff; color: #c7eeff; }
    .gk-pill.jolt { background: #4d3d0c; border-color: #ffe055; color: #fff4b8; }
    .gk-pill.guard { background: #1d4222; border-color: #7ee38c; color: #d5f9da; }
    .gk-pill.mist { background: #311f59; border-color: #b49bff; color: #e4d9ff; }
    .gk-pill.armor { background: #3b3528; border-color: #d9b574; color: #f7e6be; }
    .gk-pill.cozy { background: #1e4237; border-color: #6ce3b8; color: #ccffeb; }
    .gk-pill.shield { background: #133c4c; border-color: #6ceeff; color: #ccfaff; }
    .gk-pill.flow-ready { background: #61430c; border-color: #ffd85c; color: #fff2b2; }
    .gk-pill.swap-btn {
      background: #233348;
      border-color: #c99d56;
      color: #f9eed4;
      cursor: pointer;
      pointer-events: auto;
    }
    .gk-pill.swap-btn:hover { background: #2e435d; border-color: #ffe08a; }

    /* Support mini-bars */
    .gk-support-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }

    .gk-support-card {
      padding: 5px 8px;
      background: linear-gradient(180deg, #243041 0%, #19222f 100%);
      border: 2px solid #7d6741;
      border-radius: 7px;
      box-shadow: 0 3px 0 rgba(10, 14, 20, 0.72);
      cursor: pointer;
      pointer-events: auto;
    }
    .gk-support-card:hover { border-color: #d9b26a; }
    .gk-support-card.fainted { opacity: 0.48; filter: grayscale(0.6); cursor: default; }

    .gk-support-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      margin-bottom: 4px;
      font-size: 11px;
      font-weight: 800;
      color: #e9e0cc;
    }
    .gk-support-name-wrap {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
    }
    .gk-support-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* Active Trait / Relic Icon Row */
    .gk-badges-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .gk-icon-chip {
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.03em;
      border: 1px solid #6b5632;
      background: #1a2330;
      color: #f0dfb8;
      pointer-events: auto;
    }
    .gk-icon-chip.kind-relic { border-color: #60b8e6; background: #142a3a; color: #c7ecff; }
    .gk-icon-chip.kind-class { border-color: #e6b852; background: #362811; color: #ffebb8; }

    /* ===== TOP-CENTER: SHARED AETHER BAR + TELEMETRY + TOAST ===== */
    .gk-center-top {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      min-width: 240px;
    }

    .gk-aether-bar {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 10px;
      background: linear-gradient(180deg, #232f40 0%, #17202d 100%);
      border: 2px solid #b58d4e;
      border-radius: 999px;
      box-shadow: inset 0 0 0 1px #0f141c, 0 4px 0 rgba(10, 14, 20, 0.72);
    }

    .gk-aether-pip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid #3c4a5d;
      background: #141c27;
      font-family: var(--gk-font-mono, monospace);
      font-size: 12px;
      font-weight: 900;
      color: #7c8ea4;
      transition: transform 110ms ease;
    }
    .gk-aether-pip.has-pips {
      color: #ffffff;
      transform: scale(1.04);
    }
    .gk-aether-dot {
      font-size: 11px;
      line-height: 1;
    }
    .gk-aether-count {
      min-width: 11px;
      text-align: center;
    }

    .gk-telemetry-pill {
      padding: 3px 12px;
      border-radius: 999px;
      background: #161f2b;
      border: 2px solid #8c6a38;
      font-family: var(--gk-font-mono, monospace);
      font-size: 11px;
      font-weight: 800;
      color: #e9dec5;
      letter-spacing: 0.05em;
      box-shadow: 0 3px 0 rgba(10, 14, 20, 0.55);
    }

    .gk-toast {
      padding: 5px 15px;
      border-radius: 7px;
      background: #1d2838;
      border: 2px solid #d4a657;
      box-shadow: 0 4px 0 rgba(10, 14, 20, 0.75);
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #fff6dc;
      opacity: 0;
      transform: translateY(-6px) scale(0.96);
      transition: opacity 140ms ease, transform 140ms ease;
      text-align: center;
      max-width: 440px;
    }
    .gk-toast.visible { opacity: 1; transform: translateY(0) scale(1); }
    .gk-toast.tone-gold { border-color: #ffd85c; color: #fff1ad; background: #3b2d10; }
    .gk-toast.tone-emerald { border-color: #36e883; color: #c7ffdd; background: #143627; }
    .gk-toast.tone-crimson { border-color: #ff6b63; color: #ffd4d1; background: #42181c; }
    .gk-toast.tone-cyan { border-color: #5cd4ff; color: #d1f4ff; background: #123347; }
    .gk-toast.tone-violet { border-color: #b794ff; color: #ebe0ff; background: #2c1c4f; }

    /* ===== TOP-RIGHT: MULTI-ENEMY STACK ===== */
    .gk-enemy-stack {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 6px;
      width: 332px;
      flex-shrink: 0;
    }

    .gk-enemy-card {
      width: 100%;
      padding: 8px 12px;
      background: linear-gradient(180deg, #2b394c 0%, #1d2735 100%);
      border: 2px solid #7f6c4a;
      border-radius: 9px;
      box-shadow: inset 0 0 0 1px #11161e, 0 4px 0 rgba(12, 16, 22, 0.76);
      position: relative;
      cursor: pointer;
      pointer-events: auto;
    }
    .gk-enemy-card.is-target {
      border: 3px solid #f0c365;
      box-shadow:
        inset 0 0 0 2px #11161e,
        0 0 14px rgba(245, 200, 96, 0.35),
        0 4px 0 rgba(12, 16, 22, 0.8);
    }
    .gk-enemy-card.is-staggered {
      border-color: #ffe054;
      box-shadow:
        inset 0 0 0 2px #1c1507,
        0 0 18px rgba(255, 214, 72, 0.55),
        0 4px 0 rgba(12, 16, 22, 0.82);
    }
    .gk-enemy-card.is-defeated {
      opacity: 0.36;
      filter: grayscale(0.75);
      pointer-events: none;
    }

    .gk-target-tag {
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #ffe285;
      margin-right: 4px;
    }

    .gk-poise-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-top: 5px;
      min-height: 18px;
    }

    .gk-poise-pips {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .gk-poise-label {
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.05em;
      color: #d6c397;
      margin-right: 2px;
    }
    .gk-poise-pip {
      width: 10px;
      height: 10px;
      transform: rotate(45deg);
      border-radius: 2px;
      background: linear-gradient(135deg, #ffe280 0%, #d4962a 100%);
      border: 1px solid #12171f;
      box-shadow: 0 0 4px rgba(255, 214, 92, 0.65);
    }
    .gk-poise-pip.cracked {
      background: #1a2330;
      border-color: #4b5a70;
      box-shadow: none;
    }

    .gk-stagger-badge {
      padding: 1px 7px;
      border-radius: 4px;
      background: linear-gradient(90deg, #7a4e08 0%, #b57712 100%);
      border: 1px solid #ffe680;
      font-family: var(--gk-font-mono, monospace);
      font-size: 10px;
      font-weight: 900;
      color: #fff6c2;
      letter-spacing: 0.05em;
    }

    .gk-weak-group {
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }
    .gk-weak-label {
      font-size: 9px;
      font-weight: 800;
      color: #9bb0c7;
      letter-spacing: 0.04em;
    }
    .gk-weak-chip {
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 9px;
      font-weight: 900;
      border: 1px solid #10151d;
      color: #fff;
    }

    .gk-enemy-charge-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 4px;
    }

    /* ===== LOWER SECTION: CENTER PARRY/INTENT BRIDGE + MOVE DECK ===== */
    .gk-lower-section {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      width: 100%;
    }

    .gk-bridge-wrap {
      width: 100%;
      max-width: 720px;
      display: flex;
      justify-content: center;
      transition: opacity 150ms ease;
    }
    .gk-bridge-wrap.hidden { opacity: 0; pointer-events: none; }

    .gk-intent-bridge {
      width: 100%;
      max-width: 560px;
      padding: 6px 16px;
      border-radius: 999px;
      background: linear-gradient(180deg, #222e3f 0%, #161f2b 100%);
      border: 2px solid #967746;
      box-shadow: 0 3px 0 rgba(10, 14, 20, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #e7dcc2;
    }

    .gk-intent-bridge.parry-active {
      max-width: 680px;
      border-radius: 10px;
      padding: 8px 18px 11px;
      flex-direction: column;
      gap: 6px;
      background: linear-gradient(180deg, #5e191d 0%, #380e12 100%);
      border: 3px solid #ff6b63;
      box-shadow:
        inset 0 0 0 2px #1c0709,
        0 0 24px rgba(255, 82, 74, 0.58),
        0 5px 0 rgba(10, 14, 20, 0.85);
    }

    .gk-bridge-idle-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .gk-intent-bridge.parry-active .gk-bridge-idle-row { display: none; }

    .gk-bridge-parry-content {
      display: none;
      width: 100%;
      flex-direction: column;
      align-items: center;
      gap: 5px;
    }
    .gk-intent-bridge.parry-active .gk-bridge-parry-content { display: flex; }

    .gk-parry-headline {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #ffd6d4;
    }

    .gk-parry-word-big {
      padding: 2px 12px;
      border-radius: 6px;
      background: #171015;
      border: 2px solid #ff9c96;
      font-family: var(--gk-font-mono, monospace);
      font-size: 24px;
      font-weight: 900;
      letter-spacing: 0.05em;
      text-shadow: 0 2px 0 #0a0608;
    }

    .gk-parry-time {
      font-family: var(--gk-font-mono, monospace);
      font-size: 14px;
      font-weight: 900;
      color: #ffe285;
    }

    .gk-parry-bar-track {
      width: 100%;
      height: 8px;
      border-radius: 99px;
      background: #1d090b;
      border: 1px solid #100506;
      overflow: hidden;
    }
    .gk-parry-bar-fill {
      width: 100%;
      height: 100%;
      transform-origin: left center;
      background: linear-gradient(90deg, #ff544d 0%, #ffb347 100%);
      will-change: transform;
    }

    /* ===== LOWER-THIRD MOVE DECK ===== */
    .gk-cards-tray {
      width: 100%;
      max-width: 1220px;
      margin: 0 auto 6px;
      display: flex;
      align-items: stretch;
      justify-content: center;
      gap: 14px;
      transition: opacity 150ms ease, transform 150ms ease;
    }
    .gk-cards-tray.hidden {
      opacity: 0;
      transform: translateY(14px);
      pointer-events: none;
    }

    .gk-move-card {
      position: relative;
      flex: 1 1 0;
      max-width: 340px;
      min-width: 195px;
      height: 122px;
      background: linear-gradient(180deg, #324257 0%, #243143 60%, #1d2838 100%);
      border: 3px solid #c99d56;
      border-radius: 10px;
      box-shadow:
        inset 0 0 0 2px #131922,
        inset 0 2px 0 rgba(255, 240, 205, 0.12),
        0 6px 0 rgba(12, 16, 22, 0.8);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 14px 12px 18px;
      transition: transform 100ms ease, border-color 110ms ease, opacity 110ms ease;
    }

    .gk-move-card.locked {
      border-color: var(--gk-card-accent, #ffe072);
      box-shadow:
        inset 0 0 0 2px #1a1408,
        0 0 0 2px rgba(255, 220, 102, 0.85),
        0 0 22px rgba(255, 204, 77, 0.62),
        0 6px 0 rgba(12, 16, 22, 0.85);
      transform: translate3d(0, -5px, 0) scale(1.02);
    }

    .gk-move-card.dimmed { opacity: 0.78; }

    .gk-move-card.gk-card-fire {
      transform: translate3d(0, 2px, 0) scale(0.95) !important;
      transition: transform 70ms cubic-bezier(0.2, 0.9, 0.3, 1);
    }

    .gk-move-card.flow-supercharged {
      border-color: #ffd35c;
      box-shadow:
        inset 0 0 0 2px #1a1408,
        0 0 18px rgba(255, 198, 64, 0.45),
        0 6px 0 rgba(12, 16, 22, 0.82);
    }

    /* Dual-Monster Synergy Glow Card */
    .gk-move-card.synergy-card {
      background: linear-gradient(160deg, #3b2a5e 0%, #1d3952 55%, #1d2838 100%);
      border-color: #79f2ff;
      box-shadow:
        inset 0 0 0 2px #121c29,
        0 0 20px rgba(121, 242, 255, 0.52),
        0 6px 0 rgba(12, 16, 22, 0.85);
    }
    .gk-move-card.synergy-card .gk-slot-pill {
      border-color: #79f2ff;
      background: linear-gradient(180deg, #294c66 0%, #182b3d 100%);
      color: #dffcff;
    }

    /* Shimmering Golden SOUL-BIND (catch) Card */
    .gk-move-card.catch-card {
      background: linear-gradient(180deg, #694812 0%, #452e0a 60%, #2e1e06 100%);
      border: 3px solid #ffe066;
      box-shadow:
        inset 0 0 0 2px #241704,
        0 0 24px rgba(255, 214, 72, 0.6),
        0 6px 0 rgba(12, 16, 22, 0.85);
      animation: gkPulseGoldCard 1.3s ease-in-out infinite;
    }
    .gk-move-card.catch-card .gk-slot-pill {
      border-color: #ffe066;
      background: linear-gradient(180deg, #755013 0%, #472f09 100%);
      color: #fff6c9;
    }
    .gk-move-card.catch-card.out-of-orbs {
      background: linear-gradient(180deg, #3c1e1e 0%, #271315 100%);
      border-color: #d96b63;
      box-shadow:
        inset 0 0 0 2px #1a0d0e,
        0 6px 0 rgba(12, 16, 22, 0.85);
      animation: none;
      opacity: 0.92;
    }
    .gk-move-card.catch-card.out-of-orbs .gk-slot-pill {
      border-color: #d96b63;
      background: #421c1c;
      color: #ffd0cc;
    }
    .gk-orb-cycle-btn {
      pointer-events: auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 999px;
      border: 1.5px solid #ffd86b;
      background: rgba(20, 14, 4, 0.72);
      color: #fff3c2;
      font-family: var(--gk-font-mono, monospace);
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.04em;
      cursor: pointer;
      transition: transform 90ms ease, background 90ms ease;
    }
    .gk-orb-cycle-btn:hover {
      background: rgba(74, 52, 12, 0.95);
      transform: scale(1.04);
    }
    .gk-orb-cycle-btn.static {
      cursor: default;
    }
    .gk-orb-cycle-btn.static:hover {
      transform: none;
      background: rgba(20, 14, 4, 0.72);
    }

    .gk-card-top-badges {
      position: absolute;
      top: 6px;
      left: 10px;
      right: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .gk-card-badge-group {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-wrap: nowrap;
      overflow: hidden;
    }

    .gk-card-elem-dot {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: #b7c8db;
    }

    .gk-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      border: 1px solid #10151d;
      display: inline-block;
      flex-shrink: 0;
    }

    .gk-mini-badge {
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: 0.04em;
      border: 1px solid #11161e;
      white-space: nowrap;
    }
    .gk-mini-badge.super { background: #164d2b; border-color: #54f08e; color: #b8ffd2; }
    .gk-mini-badge.resisted { background: #2d3540; border-color: #7c8da1; color: #b5c3d4; }
    .gk-mini-badge.poise { background: #4f3811; border-color: #f0be59; color: #ffe8a8; }
    .gk-mini-badge.aether { background: #14364a; border-color: #63d8ff; color: #ccf4ff; }
    .gk-mini-badge.status { background: #3e224d; border-color: #c28eff; color: #eedbff; }
    .gk-mini-badge.flow { background: #66470c; border-color: #ffe066; color: #fff4b8; }
    .gk-mini-badge.sticker { background: #522436; border-color: #ff8fb8; color: #ffd4e5; }

    .gk-card-word {
      font-family: var(--gk-font-mono, monospace);
      font-size: clamp(24px, 2.7vw, 38px);
      font-weight: 900;
      letter-spacing: 0.04em;
      line-height: 1.08;
      text-shadow: 0 3px 0 #0f151d;
      white-space: nowrap;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 2px;
    }

    .gk-typed {
      display: inline-block;
      color: #36f082;
      text-shadow: 0 0 12px rgba(54, 240, 130, 0.55), 0 2px 0 #0a1f14;
      transform-origin: right center;
    }
    .gk-typed.gk-letter-pop {
      animation: gkLetterSpring 90ms cubic-bezier(0.2, 1.35, 0.35, 1);
    }
    @keyframes gkLetterSpring {
      0% { transform: scale(1.22); }
      100% { transform: scale(1); }
    }

    .gk-remain {
      color: #ffffff;
      transition: opacity 120ms ease;
    }

    .gk-card-sub-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      margin-top: 3px;
      min-height: 14px;
    }

    .gk-sizzle-track {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 14px;
      height: 4px;
      background: #121821;
      border-radius: 99px;
      overflow: hidden;
      display: none;
    }
    .gk-sizzle-track.visible { display: block; }
    .gk-sizzle-fill {
      width: 100%;
      height: 100%;
      transform-origin: left center;
      background: linear-gradient(90deg, #ff542e 0%, #ffb732 100%);
      will-change: transform;
    }

    .gk-slot-pill {
      position: absolute;
      bottom: -13px;
      left: 50%;
      transform: translateX(-50%);
      padding: 2px 13px;
      border-radius: 6px;
      background: linear-gradient(180deg, #2b384a 0%, #18202c 100%);
      border: 2px solid #c99d56;
      box-shadow: inset 0 0 0 1px #0f141c, 0 3px 0 rgba(10, 14, 20, 0.78);
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.07em;
      color: #f6eedc;
      white-space: nowrap;
      text-shadow: 0 1px 0 #0f141c;
    }
    .gk-move-card.locked .gk-slot-pill {
      border-color: #ffe072;
      color: #fff6cf;
    }

    /* Center Soul-Binding Capture Overlay (zero backdrop-filter blur) */
    .gk-capture-overlay {
      position: absolute;
      inset: 0;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      background: radial-gradient(circle at 50% 48%, rgba(18, 28, 42, 0.74) 0%, rgba(10, 15, 24, 0.36) 55%, rgba(10, 15, 24, 0) 80%);
      z-index: 25;
    }
    .gk-capture-overlay.visible { display: flex; }

    .gk-capture-header {
      padding: 5px 16px;
      border-radius: 999px;
      background: #1d293a;
      border: 2px solid #e0b76d;
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.12em;
      color: #ffeaad;
      margin-bottom: 10px;
      box-shadow: 0 3px 0 rgba(10, 14, 20, 0.75);
    }

    .gk-capture-ring-wrap {
      position: relative;
      width: 224px;
      height: 224px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .gk-capture-svg {
      position: absolute;
      inset: 0;
      width: 224px;
      height: 224px;
      transform: rotate(-90deg);
    }

    .gk-capture-word-box {
      position: relative;
      z-index: 2;
      padding: 12px 24px;
      min-width: 196px;
      text-align: center;
      background: linear-gradient(180deg, #273649 0%, #192330 100%);
      border: 3px solid #f0c975;
      border-radius: 10px;
      box-shadow:
        inset 0 0 0 2px #11161f,
        0 0 24px rgba(246, 204, 102, 0.45),
        0 5px 0 rgba(10, 14, 20, 0.8);
    }

    .gk-capture-word {
      font-family: var(--gk-font-mono, monospace);
      font-size: 34px;
      font-weight: 900;
      letter-spacing: 0.05em;
      text-shadow: 0 2px 0 #0d121a;
    }

    .gk-capture-steps {
      display: flex;
      gap: 10px;
      margin-top: 12px;
    }

    .gk-capture-step {
      padding: 4px 12px;
      border-radius: 6px;
      font-family: var(--gk-font-mono, monospace);
      font-size: 13px;
      font-weight: 800;
      border: 2px solid #4c5f78;
      background: #1a2433;
      color: #93a7bf;
    }
    .gk-capture-step.done { border-color: #38e884; background: #153c29; color: #a8ffcb; }
    .gk-capture-step.active {
      border-color: #ffd866;
      background: #3d3012;
      color: #fff3bf;
      transform: scale(1.06);
    }

    .gk-capture-pristine {
      margin-top: 10px;
      padding: 5px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.08em;
      border: 2px solid #75ecff;
      background: linear-gradient(90deg, #16445e 0%, #1d5d73 100%);
      color: #d8fbff;
      box-shadow: 0 3px 0 rgba(10, 14, 20, 0.72);
    }
    .gk-capture-pristine.broken {
      border-color: #a89062;
      background: #222c3b;
    }

    /* Tactical Typing Action Strip ("swap" & "item") */
    .gk-tactical-strip {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin-bottom: 6px;
      pointer-events: auto;
    }
    .gk-tactical-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 14px;
      border-radius: 999px;
      background: linear-gradient(180deg, #223044 0%, #151f2d 100%);
      border: 2px solid #5e7898;
      color: #dce9f7;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.04em;
      cursor: pointer;
      box-shadow: 0 3px 0 rgba(10, 14, 20, 0.78);
      transition: transform 90ms ease, border-color 100ms ease, opacity 100ms ease;
    }
    .gk-tactical-pill:hover {
      transform: translateY(-1px);
      border-color: #82c8ff;
    }
    .gk-tactical-pill.item-pill {
      border-color: #6bc78b;
      background: linear-gradient(180deg, #1b382a 0%, #11241b 100%);
    }
    .gk-tactical-pill.item-pill:hover {
      border-color: #9ff5bc;
    }
    .gk-tactical-pill.locked {
      border-color: #ffe066;
      box-shadow: 0 0 14px rgba(255, 224, 102, 0.48), 0 3px 0 rgba(10, 14, 20, 0.78);
      transform: scale(1.05);
    }
    .gk-tactical-pill.dimmed {
      opacity: 0.45;
    }
    .gk-tactical-word {
      font-family: var(--gk-font-mono, monospace);
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.06em;
    }
    .gk-tactical-meta {
      font-size: 10.5px;
      color: #a8bfd6;
      font-weight: 700;
    }
      color: #d7ccb2;
    }

    /* End-of-battle celebration banner */
    .gk-end-banner {
      position: absolute;
      left: 50%;
      top: 44%;
      transform: translate(-50%, -50%) scale(0.94);
      min-width: 390px;
      max-width: 580px;
      padding: 18px 28px;
      text-align: center;
      background: linear-gradient(180deg, #2a394e 0%, #1a2433 100%);
      border: 3px solid #f0c975;
      border-radius: 12px;
      box-shadow:
        inset 0 0 0 2px #10161f,
        0 0 30px rgba(246, 204, 102, 0.4),
        0 8px 0 rgba(10, 14, 20, 0.85);
      display: none;
      flex-direction: column;
      gap: 6px;
      z-index: 30;
    }
    .gk-end-banner.visible { display: flex; animation: gkPopIn 220ms ease-out forwards; }
    .gk-end-banner.tone-pristine { border-color: #79ecff; }
    .gk-end-banner.tone-recovery { border-color: #8ee0a8; }
    .gk-end-title {
      font-size: 25px;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #fff3c4;
      text-shadow: 0 2px 0 #0e131b;
    }
    .gk-end-sub {
      font-size: 13px;
      font-weight: 700;
      color: #d8e5f2;
      line-height: 1.4;
    }
    .gk-end-hint {
      margin-top: 4px;
      font-family: var(--gk-font-mono, monospace);
      font-size: 11px;
      font-weight: 800;
      color: #e6c989;
      letter-spacing: 0.08em;
    }

    @keyframes gkTypoShake {
      0% { transform: translateX(0); }
      20% { transform: translateX(-7px); }
      45% { transform: translateX(6px); }
      70% { transform: translateX(-4px); }
      100% { transform: translateX(0); }
    }
    .gk-shake {
      animation: gkTypoShake 200ms ease-in-out;
      border-color: #ff625c !important;
    }

    @keyframes gkPulseGoldCard {
      0%, 100% { box-shadow: inset 0 0 0 2px #241704, 0 0 16px rgba(255, 214, 72, 0.45), 0 6px 0 rgba(12, 16, 22, 0.85); }
      50% { box-shadow: inset 0 0 0 2px #241704, 0 0 28px rgba(255, 224, 96, 0.82), 0 6px 0 rgba(12, 16, 22, 0.85); }
    }

    @keyframes gkPopIn {
      from { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
      to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
    }
  `;
  document.head.appendChild(style);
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

export interface BattleHudOptions {
  onSwapClick?: () => void;
  onSwapToIndex?: (partyIndex: number) => void;
  onTargetEnemyClick?: (slotIndex: number) => void;
  onCycleOrbClick?: () => void;
  onItemWordClick?: () => void;
}

export class BattleHud {
  private container: HTMLElement | null = null;
  private root: HTMLElement | null = null;
  private onSwapClick?: () => void;
  private onSwapToIndex?: (partyIndex: number) => void;
  private onTargetEnemyClick?: (slotIndex: number) => void;
  private onCycleOrbClick?: () => void;
  private onItemWordClick?: () => void;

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

  // Shared Aether Bar refs
  private aetherRefs = new Map<AetherElement, AetherPipRefs>();
  private telemetryPillEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private toastTimeout: number | null = null;

  // Multi-enemy refs (3 pre-allocated slots) + Trainer Party Prism bar
  private trainerPartyBarEl!: HTMLElement;
  private trainerPartyNameEl!: HTMLElement;
  private enemyPrismPips: HTMLElement[] = [];
  private enemyRefs: EnemyCardRefs[] = [];

  // Center-Stage Parry & Intent Bridge refs
  private bridgeWrapEl!: HTMLElement;
  private bridgeBoxEl!: HTMLElement;
  private bridgeIdleTextEl!: HTMLElement;
  private parryTypedSpan!: HTMLElement;
  private parryRemainSpan!: HTMLElement;
  private parryTimeEl!: HTMLElement;
  private parryBarFillEl!: HTMLElement;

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
  private swapTypedSpan!: HTMLElement;
  private swapRemainSpan!: HTMLElement;
  private itemPillEl!: HTMLButtonElement;
  private itemTypedSpan!: HTMLElement;
  private itemRemainSpan!: HTMLElement;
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
  }

  mount(parent?: HTMLElement | null): void {
    if (typeof document === 'undefined') return;
    ensureStylesInjected();
    this.destroy();

    const host = parent ?? document.getElementById('hud-overlay-root');
    if (!host) return;
    this.container = host;

    const root = document.createElement('div');
    root.className = 'gk-battle-hud';

    // Build entire static DOM tree ONCE (Zero-GC during live combat!)
    const topRow = document.createElement('div');
    topRow.className = 'gk-battle-top';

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

    // --- 2. TOP-CENTER: TELEMETRY + TOAST ---
    const centerTop = document.createElement('div');
    centerTop.className = 'gk-center-top';
    this.aetherRefs.clear();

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

    // --- 5. END BANNER ---
    const endBanner = document.createElement('div');
    endBanner.className = 'gk-end-banner';
    endBanner.innerHTML = `
      <div class="gk-end-title" data-ref="end-title"></div>
      <div class="gk-end-sub" data-ref="end-sub"></div>
      <div class="gk-end-hint">[SPACE / ENTER] CONTINUE</div>
    `;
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

    // Tactical Typing Action Strip ("swap" & "item")
    this.tacticalStripEl = document.createElement('div');
    this.tacticalStripEl.className = 'gk-tactical-strip';
    this.tacticalStripEl.innerHTML = `
      <button type="button" class="gk-tactical-pill" data-ref="swap-pill" style="display:none;" title="Type SWAP, press [TAB], or click to switch active Glyphkin">
        <span>⇄</span>
        <span class="gk-tactical-word"><span class="gk-typed" data-ref="swap-typed"></span><span class="gk-remain" data-ref="swap-remain">swap</span></span>
        <span class="gk-tactical-meta">[TAB]</span>
      </button>
      <button type="button" class="gk-tactical-pill item-pill" data-ref="item-pill" style="display:none;" title="Type ITEM, press [ENTER], or click to use a Potion or Revive mid-battle">
        <span>🎒</span>
        <span class="gk-tactical-word"><span class="gk-typed" data-ref="item-typed"></span><span class="gk-remain" data-ref="item-remain">item</span></span>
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
            <span class="gk-mini-badge super" data-c="eff" style="display:none;"></span>
            <span class="gk-mini-badge flow" data-c="flow" style="display:none;">1.5× FLOW</span>
            <span class="gk-mini-badge sticker" data-c="sticker" style="display:none;">✦</span>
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
    this.swapTypedSpan = q('swap-typed');
    this.swapRemainSpan = q('swap-remain');
    this.itemPillEl = q('item-pill');
    this.itemTypedSpan = q('item-typed');
    this.itemRemainSpan = q('item-remain');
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

    this.renderSquadPanel(state.player, state.cozyMode);
    this.renderAetherBar(state.aetherPool);
    this.renderTelemetry(state.rollingWpm, state.cleanStreak);
    this.renderTrainerPartyPips(state.enemyPartyPips ?? null);
    this.renderEnemies(state.enemies.length > 0 ? state.enemies : [state.enemy]);
    this.renderBridge(state);
    this.renderCards(state);
    this.renderCapture(state.capture, state.phase);
    this.renderEndBanner(state.bannerMessage ?? null);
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

  private renderAetherBar(_pool: AetherPool): void {
    // Aether mechanic removed for a cleaner typing combat HUD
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

  private renderEnemies(enemies: BattleHudEnemyState[]): void {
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

      ref.root.classList.toggle('is-target', enemy.isTargeted && !defeated);
      ref.root.classList.remove('is-staggered');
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

      // Poise & Stagger removed — hide pips and badge, show only crisp Elemental Weaknesses
      for (let p = 0; p < ref.poisePips.length; p++) {
        ref.poisePips[p].style.display = 'none';
      }
      ref.staggerBadge.style.display = 'none';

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
      setScaleX(ref.chargeFill, defeated ? 0 : enemy.chargeRatio);
      const chCls = `gk-bar-fill charge${enemy.stunMs > 0 ? ' stunned' : ''}`;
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
    const hideBridge =
      state.phase === 'capture' || state.phase === 'victory' || state.phase === 'defeat';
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
      if (state.cozyMode) {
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

  private renderCards(state: BattleHudRenderState): void {
    const hideCards =
      state.phase === 'capture' || state.phase === 'victory' || state.phase === 'defeat';
    this.cardsTrayEl.classList.toggle('hidden', hideCards);
    if (this.tacticalStripEl) {
      this.tacticalStripEl.style.display = hideCards ? 'none' : 'flex';
    }
    if (hideCards) return;

    // Tactical Typing Pills ("swap" & "item")
    const showSwap = Boolean(state.swapWordAvailable) && state.phase === 'active';
    this.swapPillEl.style.display = showSwap ? 'inline-flex' : 'none';
    if (showSwap) {
      const sTyped = state.swapTyped ?? '';
      setText(this.swapTypedSpan, 'swap'.slice(0, sTyped.length));
      setText(this.swapRemainSpan, 'swap'.slice(sTyped.length));
      const sLocked = sTyped.length > 0;
      this.swapPillEl.classList.toggle('locked', sLocked);
      this.swapPillEl.classList.toggle('dimmed', state.anyTargetLocked && !sLocked);
    }

    const showItem = Boolean(state.itemWordAvailable) && state.phase === 'active';
    this.itemPillEl.style.display = showItem ? 'inline-flex' : 'none';
    if (showItem) {
      const iTyped = state.itemTyped ?? '';
      setText(this.itemTypedSpan, 'item'.slice(0, iTyped.length));
      setText(this.itemRemainSpan, 'item'.slice(iTyped.length));
      setText(this.itemCountSpan, `×${state.itemTotalCount ?? 0}`);
      const iLocked = iTyped.length > 0;
      this.itemPillEl.classList.toggle('locked', iLocked);
      this.itemPillEl.classList.toggle('dimmed', state.anyTargetLocked && !iLocked);
    }

    const flowReady = state.player.flow >= 100;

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

      // Poise & Aether badges removed for a crisp, clutter-free typing move card
      ref.poiseBadge.style.display = 'none';

      // Status badge
      if (card.move.status && card.move.status !== 'None') {
        ref.statusBadge.style.display = 'inline-block';
        setText(ref.statusBadge, card.move.status.toUpperCase());
      } else {
        ref.statusBadge.style.display = 'none';
      }

      ref.aetherBadge.style.display = 'none';

      setText(ref.typedSpan, card.word.slice(0, card.typed.length));
      setText(ref.remainSpan, card.word.slice(card.typed.length));
      ref.remainSpan.style.opacity = String(card.fadeAlpha);

      setText(ref.slotPill, getSlotPillLabel(card, state.synergyTitle));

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
    this.aetherRefs.clear();
    this.lastTelemetryText = '';
    this.lastBridgeIdleText = '';
    this.lastBannerKey = '';
  }
}
