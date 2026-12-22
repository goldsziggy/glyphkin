import type {
  ActiveMoveCard,
  ActiveParryState,
  ActiveStatus,
  BattlePhase,
  CaptureState,
  ElementType,
  MoveSlot,
} from '../types';

export interface BattleHudPlayerState {
  name: string;
  level: number;
  element: ElementType;
  currentHp: number;
  maxHp: number;
  flow: number; // 0..100
  pristineBond: boolean;
  statuses: ActiveStatus[];
  buffLabels: string[];
  livingPartyCount: number;
  activePartyIndex: number;
  totalPartyCount: number;
}

export interface BattleHudEnemyState {
  name: string;
  level: number;
  element: ElementType;
  currentHp: number;
  maxHp: number;
  isBoss: boolean;
  terraShielded: boolean;
  chargeRatio: number; // 0..1
  stunMs: number;
  statuses: ActiveStatus[];
}

export interface BattleHudRenderState {
  phase: BattlePhase;
  player: BattleHudPlayerState;
  enemy: BattleHudEnemyState;
  cards: ActiveMoveCard[];
  parry: ActiveParryState | null;
  catchAvailable: boolean;
  catchTyped: string;
  capture: CaptureState | null;
  cozyMode: boolean;
  rollingWpm: number;
  cleanStreak: number;
  anyTargetLocked: boolean;
  bannerMessage?: {
    title: string;
    subtitle: string;
    tone: 'victory' | 'capture' | 'pristine' | 'recovery';
  } | null;
}

export type ToastTone = 'gold' | 'emerald' | 'crimson' | 'cyan' | 'violet' | 'ivory';

const STYLE_ID = 'gk-battle-hud-styles';
const CAPTURE_RING_RADIUS = 94;
const CAPTURE_RING_CIRCUMFERENCE = 2 * Math.PI * CAPTURE_RING_RADIUS;

const ELEMENT_META: Record<ElementType, { color: string; bg: string; svg: string }> = {
  Ember: {
    color: '#ff8a3d',
    bg: '#4b1f12',
    svg: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#ff8a3d" d="M12.6 2.3c.6 3.1-1.3 4.8-2.4 6.1-1.4 1.6-2 3.1-2 4.7 0 2.5 1.8 4.4 4 4.4 2.4 0 4.3-1.9 4.3-4.6 0-1.9-.9-3.6-2.1-5.1 2.7 1 5.1 3.7 5.1 7.2 0 4.1-3.3 7.2-7.5 7.2S4.5 19.1 4.5 15c0-3.9 2.6-6.9 4.7-9.1 1.3-1.3 2.5-2.3 3.4-3.6z"/><path fill="#ffd666" d="M12.2 11.4c1.3 1.3 2.1 2.5 2.1 4 0 1.6-1.1 2.8-2.5 2.8-1.3 0-2.3-1-2.3-2.4 0-1.6 1.1-2.8 2.7-4.4z"/></svg>`,
  },
  Tide: {
    color: '#4cc3ff',
    bg: '#10314a',
    svg: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4cc3ff" d="M12 2.4C9 6.7 5.5 10.6 5.5 14.5 5.5 18.4 8.4 21.5 12 21.5s6.5-3.1 6.5-7c0-3.9-3.5-7.8-6.5-12.1z"/><path fill="#b8f1ff" d="M9.7 13.7c-.7 1.3-.5 3.1.8 4.1-.5-1.4-.3-2.9.6-4.2.3-.4-.9-.8-1.4.1z"/></svg>`,
  },
  Volt: {
    color: '#ffe04d',
    bg: '#47390a',
    svg: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#ffe04d" d="M13.8 2.2 5.4 13.3h5.4l-1.3 8.5 9.1-11.6h-5.4l.6-8z"/><path fill="#fff8c4" d="M12.9 5.5 8.2 12h3.7l-.6 4.7 4.7-6h-3.6l.5-5.2z"/></svg>`,
  },
  Terra: {
    color: '#73d65b',
    bg: '#1c3e18',
    svg: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#73d65b" d="M19.5 4.2c-6.9.2-12.5 3.6-14.2 10.2-.4 1.5-.3 3.2.4 4.5 1.7.7 3.8.8 5.8.2 5.4-1.6 8.3-6.7 8-14.9z"/><path fill="#c8f59b" d="M7.1 17.5c2.6-3.7 5.8-6.8 9.8-9.5-3.1 3.4-5.7 6.8-7.7 10.4-.8-.2-1.5-.5-2.1-.9z"/></svg>`,
  },
  Gloom: {
    color: '#a78bfa',
    bg: '#2b1b54',
    svg: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#a78bfa" d="M15.4 3.4a8.6 8.6 0 1 0 5.4 14.3 7.2 7.2 0 0 1-8.9-9.1 7.1 7.1 0 0 1 3.5-5.2z"/><circle cx="16.8" cy="8.2" r="1.5" fill="#e9ddff"/></svg>`,
  },
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSlotPillLabel(card: ActiveMoveCard): string {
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
      padding: 18px 26px 26px;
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
      gap: 16px;
      width: 100%;
    }

    .gk-hud-box {
      width: 318px;
      padding: 11px 15px 11px;
      background: linear-gradient(180deg, #2b394c 0%, #1d2735 100%);
      border: 3px solid #c59852;
      border-radius: 9px;
      box-shadow:
        inset 0 0 0 2px #11161e,
        0 5px 0 rgba(12, 16, 22, 0.78);
      position: relative;
      transition: border-color 140ms ease, box-shadow 140ms ease;
    }

    .gk-hud-box.gk-parry-alert {
      border-color: #ff625c;
      box-shadow:
        inset 0 0 0 2px #11161e,
        0 0 0 2px rgba(255, 98, 92, 0.55),
        0 0 20px rgba(255, 76, 76, 0.55),
        0 5px 0 rgba(12, 16, 22, 0.78);
    }

    .gk-rivet {
      position: absolute;
      width: 6px;
      height: 6px;
      background: #e6bf7c;
      border: 1px solid #12171f;
      border-radius: 1px;
      pointer-events: none;
    }
    .gk-rivet.tl { top: 4px; left: 4px; }
    .gk-rivet.tr { top: 4px; right: 4px; }
    .gk-rivet.bl { bottom: 4px; left: 4px; }
    .gk-rivet.br { bottom: 4px; right: 4px; }

    .gk-hud-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 7px;
    }

    .gk-hud-title-group {
      display: flex;
      align-items: baseline;
      gap: 8px;
      min-width: 0;
    }

    .gk-mon-name {
      font-size: 20px;
      font-weight: 900;
      letter-spacing: 0.05em;
      color: #f9f3e3;
      text-shadow: 0 2px 0 #11161e;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .gk-mon-lv {
      font-size: 14px;
      font-weight: 800;
      color: #e6c989;
      text-shadow: 0 1px 0 #11161e;
      white-space: nowrap;
    }

    .gk-elem-badge {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      border: 2px solid #12171f;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
    }

    .gk-bar-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .gk-bar-row:last-of-type {
      margin-bottom: 0;
    }

    .gk-bar-label {
      width: 44px;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.06em;
      text-shadow: 0 1px 0 #10151d;
      flex-shrink: 0;
    }
    .gk-bar-label.hp { color: #96ec9f; }
    .gk-bar-label.flow { color: #ffd166; }
    .gk-bar-label.next { color: #b8c7d9; }
    .gk-bar-label.parry { color: #ff7a75; width: auto; }

    .gk-bar-track {
      flex: 1;
      height: 18px;
      background: #121923;
      border: 2px solid #0e131a;
      border-radius: 5px;
      position: relative;
      overflow: hidden;
      box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.65);
    }
    .gk-bar-track.slim {
      height: 12px;
    }

    .gk-bar-fill {
      height: 100%;
      width: 100%;
      transition: width 110ms ease-out;
      border-radius: 3px;
    }
    .gk-bar-fill.hp-high {
      background: linear-gradient(180deg, #62e076 0%, #37b44f 100%);
    }
    .gk-bar-fill.hp-mid {
      background: linear-gradient(180deg, #ffcf54 0%, #d9911e 100%);
    }
    .gk-bar-fill.hp-low {
      background: linear-gradient(180deg, #ff6b63 0%, #cc2e2e 100%);
    }
    .gk-bar-fill.flow {
      background: linear-gradient(180deg, #ffe27a 0%, #e59824 100%);
    }
    .gk-bar-fill.flow.flow-full {
      background: linear-gradient(90deg, #ffdf66 0%, #fff7b8 50%, #ffad2e 100%);
      box-shadow: 0 0 12px rgba(255, 215, 92, 0.85);
    }
    .gk-bar-fill.charge {
      background: linear-gradient(180deg, #e09a43 0%, #b35a24 100%);
    }
    .gk-bar-fill.charge.stunned {
      background: linear-gradient(180deg, #67d8ff 0%, #2a87bd 100%);
    }
    .gk-bar-fill.parry-timer {
      background: linear-gradient(180deg, #ff6a64 0%, #c72828 100%);
      transition: width 40ms linear;
    }

    .gk-hp-text {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--gk-font-mono, monospace);
      font-size: 12px;
      font-weight: 900;
      color: #ffffff;
      text-shadow: 0 1px 2px #090d12, 1px 0 1px #090d12, -1px 0 1px #090d12;
      letter-spacing: 0.03em;
    }

    .gk-catch-tick {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 30%;
      width: 2px;
      background: rgba(255, 232, 125, 0.85);
      box-shadow: 0 0 4px rgba(255, 224, 102, 0.9);
      pointer-events: none;
    }

    .gk-parry-row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 22px;
      margin-top: 6px;
    }

    .gk-parry-word {
      font-family: var(--gk-font-mono, monospace);
      font-size: 17px;
      font-weight: 900;
      letter-spacing: 0.04em;
      text-shadow: 0 2px 0 #10151d;
      white-space: nowrap;
    }

    .gk-hud-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      margin-top: 7px;
      min-height: 18px;
    }

    .gk-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      border: 1px solid #12171f;
      background: #1a2433;
      color: #dbe6f2;
    }
    .gk-pill.pristine {
      background: linear-gradient(90deg, #164863 0%, #246f85 100%);
      border-color: #79ecff;
      color: #d9fbff;
    }
    .gk-pill.boss {
      background: linear-gradient(90deg, #5e2412 0%, #8f3e19 100%);
      border-color: #ffcf6e;
      color: #ffe8a3;
    }
    .gk-pill.burn { background: #5a2214; border-color: #ff8b4d; color: #ffd4b8; }
    .gk-pill.soak { background: #143959; border-color: #5bc6ff; color: #c7eeff; }
    .gk-pill.jolt { background: #4d3d0c; border-color: #ffe055; color: #fff4b8; }
    .gk-pill.guard { background: #1d4222; border-color: #7ee38c; color: #d5f9da; }
    .gk-pill.mist { background: #311f59; border-color: #b49bff; color: #e4d9ff; }
    .gk-pill.armor { background: #3b3528; border-color: #d9b574; color: #f7e6be; }
    .gk-pill.cozy { background: #1e4237; border-color: #6ce3b8; color: #ccffeb; }
    .gk-pill.flow-ready {
      background: #61430c;
      border-color: #ffd85c;
      color: #fff2b2;
      animation: gkPulseSoft 900ms ease-in-out infinite;
    }
    .gk-pill.swap-btn {
      background: #233348;
      border-color: #b88a4a;
      color: #f5efe0;
      cursor: pointer;
    }
    .gk-pill.swap-btn:hover {
      border-color: #f2cf8d;
      background: #2e435d;
    }

    .gk-enemy-stack {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
    }

    .gk-catch-banner {
      padding: 7px 14px;
      border-radius: 8px;
      background: linear-gradient(180deg, #6b4710 0%, #442b08 100%);
      border: 2px solid #ffd866;
      box-shadow:
        inset 0 0 0 1px #1a1205,
        0 0 18px rgba(255, 210, 82, 0.45),
        0 4px 0 rgba(12, 16, 22, 0.72);
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #fff3c4;
      text-shadow: 0 1px 0 #140d02;
      animation: gkPulseGold 1.15s ease-in-out infinite;
      display: none;
      align-items: center;
      gap: 8px;
    }
    .gk-catch-banner.visible {
      display: inline-flex;
    }
    .gk-catch-word-preview {
      font-family: var(--gk-font-mono, monospace);
      font-size: 15px;
      padding: 1px 6px;
      background: #171e29;
      border: 1px solid #d4a756;
      border-radius: 4px;
    }

    .gk-center-top {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      min-width: 180px;
      padding-top: 2px;
    }

    .gk-telemetry-pill {
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(20, 28, 39, 0.88);
      border: 2px solid #96723c;
      font-family: var(--gk-font-mono, monospace);
      font-size: 12px;
      font-weight: 800;
      color: #e9dec5;
      letter-spacing: 0.05em;
      box-shadow: 0 3px 0 rgba(10, 14, 20, 0.55);
    }

    .gk-toast {
      padding: 6px 16px;
      border-radius: 7px;
      background: #1d2838;
      border: 2px solid #d4a657;
      box-shadow: 0 4px 0 rgba(10, 14, 20, 0.75);
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #fff6dc;
      opacity: 0;
      transform: translateY(-6px) scale(0.96);
      transition: opacity 150ms ease, transform 150ms ease;
      text-align: center;
      max-width: 420px;
    }
    .gk-toast.visible {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    .gk-toast.tone-gold { border-color: #ffd85c; color: #fff1ad; background: #3b2d10; }
    .gk-toast.tone-emerald { border-color: #36e883; color: #c7ffdd; background: #143627; }
    .gk-toast.tone-crimson { border-color: #ff6b63; color: #ffd4d1; background: #42181c; }
    .gk-toast.tone-cyan { border-color: #5cd4ff; color: #d1f4ff; background: #123347; }
    .gk-toast.tone-violet { border-color: #b794ff; color: #ebe0ff; background: #2c1c4f; }

    /* Center Soul-Binding Capture Overlay (zero backdrop-filter blur) */
    .gk-capture-overlay {
      position: absolute;
      inset: 0;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      background: radial-gradient(circle at 50% 48%, rgba(18, 28, 42, 0.72) 0%, rgba(10, 15, 24, 0.34) 55%, rgba(10, 15, 24, 0) 80%);
    }
    .gk-capture-overlay.visible {
      display: flex;
    }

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
    .gk-capture-step.done {
      border-color: #38e884;
      background: #153c29;
      color: #a8ffcb;
    }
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
      color: #d7ccb2;
    }

    /* Lower Third: 3 Typing Move Cards matching Mockup 01 */
    .gk-cards-tray {
      width: 100%;
      max-width: 1120px;
      margin: 0 auto 6px;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 20px;
      transition: opacity 160ms ease, transform 160ms ease;
    }
    .gk-cards-tray.hidden {
      opacity: 0;
      transform: translateY(14px);
      pointer-events: none;
    }

    .gk-move-card {
      position: relative;
      height: 116px;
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
      padding: 8px 14px 18px;
      transition: transform 110ms ease, border-color 120ms ease, box-shadow 120ms ease, opacity 120ms ease;
    }

    .gk-move-card.locked {
      border-color: #ffe072;
      box-shadow:
        inset 0 0 0 2px #1a1408,
        0 0 0 2px rgba(255, 220, 102, 0.85),
        0 0 26px rgba(255, 204, 77, 0.62),
        0 6px 0 rgba(12, 16, 22, 0.85);
      transform: translateY(-4px);
    }

    .gk-move-card.dimmed {
      opacity: 0.72;
    }

    .gk-move-card.flow-supercharged {
      border-color: #ffd35c;
      box-shadow:
        inset 0 0 0 2px #1a1408,
        0 0 18px rgba(255, 198, 64, 0.45),
        0 6px 0 rgba(12, 16, 22, 0.82);
    }

    .gk-card-top-badges {
      position: absolute;
      top: 7px;
      left: 14px;
      right: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #a9bbd0;
    }

    .gk-card-elem-dot {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .gk-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      border: 1px solid #10151d;
      display: inline-block;
    }

    .gk-card-tag {
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(16, 22, 31, 0.72);
      border: 1px solid #6e5a34;
      color: #f7da92;
      font-size: 10px;
      display: none;
    }
    .gk-card-tag.visible {
      display: inline-block;
    }

    .gk-card-word {
      font-family: var(--gk-font-mono, monospace);
      font-size: clamp(28px, 3.1vw, 42px);
      font-weight: 900;
      letter-spacing: 0.04em;
      line-height: 1.08;
      text-shadow: 0 3px 0 #0f151d;
      white-space: nowrap;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .gk-typed {
      color: #36f082;
      text-shadow: 0 0 12px rgba(54, 240, 130, 0.55), 0 2px 0 #0a1f14;
    }

    .gk-remain {
      color: #ffffff;
      transition: opacity 140ms ease;
    }

    .gk-sizzle-track {
      position: absolute;
      left: 16px;
      right: 16px;
      bottom: 16px;
      height: 5px;
      background: #121821;
      border-radius: 99px;
      overflow: hidden;
      display: none;
    }
    .gk-sizzle-track.visible {
      display: block;
    }
    .gk-sizzle-fill {
      height: 100%;
      width: 100%;
      background: linear-gradient(90deg, #ff542e 0%, #ffb732 100%);
      transition: width 60ms linear;
    }

    .gk-slot-pill {
      position: absolute;
      bottom: -14px;
      left: 50%;
      transform: translateX(-50%);
      padding: 3px 16px;
      border-radius: 6px;
      background: linear-gradient(180deg, #2b384a 0%, #18202c 100%);
      border: 2px solid #c99d56;
      box-shadow: inset 0 0 0 1px #0f141c, 0 3px 0 rgba(10, 14, 20, 0.78);
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.08em;
      color: #f6eedc;
      white-space: nowrap;
      text-shadow: 0 1px 0 #0f141c;
    }
    .gk-move-card.locked .gk-slot-pill {
      border-color: #ffe072;
      color: #fff6cf;
    }

    /* End-of-battle celebration banner */
    .gk-end-banner {
      position: absolute;
      left: 50%;
      top: 44%;
      transform: translate(-50%, -50%) scale(0.94);
      min-width: 390px;
      max-width: 560px;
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
    .gk-end-banner.visible {
      display: flex;
      animation: gkPopIn 220ms ease-out forwards;
    }
    .gk-end-banner.tone-pristine {
      border-color: #79ecff;
      box-shadow:
        inset 0 0 0 2px #10161f,
        0 0 32px rgba(106, 232, 255, 0.5),
        0 8px 0 rgba(10, 14, 20, 0.85);
    }
    .gk-end-banner.tone-recovery {
      border-color: #8ee0a8;
    }
    .gk-end-title {
      font-size: 26px;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #fff3c4;
      text-shadow: 0 2px 0 #0e131b;
    }
    .gk-end-sub {
      font-size: 14px;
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
      animation: gkTypoShake 210ms ease-in-out;
      border-color: #ff625c !important;
    }

    @keyframes gkPulseGold {
      0%, 100% { transform: scale(1); box-shadow: inset 0 0 0 1px #1a1205, 0 0 14px rgba(255, 210, 82, 0.35), 0 4px 0 rgba(12, 16, 22, 0.72); }
      50% { transform: scale(1.03); box-shadow: inset 0 0 0 1px #1a1205, 0 0 24px rgba(255, 216, 98, 0.72), 0 4px 0 rgba(12, 16, 22, 0.72); }
    }

    @keyframes gkPulseSoft {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.72; }
    }

    @keyframes gkPopIn {
      from { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
      to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
    }
  `;
  document.head.appendChild(style);
}

interface CardDomRefs {
  root: HTMLElement;
  dot: HTMLElement;
  elemText: HTMLElement;
  tag: HTMLElement;
  typedSpan: HTMLElement;
  remainSpan: HTMLElement;
  sizzleTrack: HTMLElement;
  sizzleFill: HTMLElement;
  slotPill: HTMLElement;
}

export class BattleHud {
  private container: HTMLElement | null = null;
  private root: HTMLElement | null = null;
  private onSwapClick?: () => void;

  // Player DOM refs
  private playerNameEl!: HTMLElement;
  private playerLvEl!: HTMLElement;
  private playerElemBadgeEl!: HTMLElement;
  private playerHpFillEl!: HTMLElement;
  private playerHpTextEl!: HTMLElement;
  private playerFlowFillEl!: HTMLElement;
  private playerFlowTextEl!: HTMLElement;
  private playerMetaEl!: HTMLElement;

  // Enemy DOM refs
  private enemyBoxEl!: HTMLElement;
  private enemyNameEl!: HTMLElement;
  private enemyLvEl!: HTMLElement;
  private enemyElemBadgeEl!: HTMLElement;
  private enemyHpFillEl!: HTMLElement;
  private enemyHpTextEl!: HTMLElement;
  private enemyCatchTickEl!: HTMLElement;
  private enemyParryRowEl!: HTMLElement;
  private enemyMetaEl!: HTMLElement;
  private catchBannerEl!: HTMLElement;
  private catchTypedSpan!: HTMLElement;
  private catchRemainSpan!: HTMLElement;

  // Top-center telemetry & toast
  private telemetryPillEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private toastTimeout: number | null = null;

  // Capture overlay refs
  private captureOverlayEl!: HTMLElement;
  private captureRingWrapEl!: HTMLElement;
  private captureRingCircleEl!: SVGCircleElement;
  private captureWordBoxEl!: HTMLElement;
  private captureTypedSpan!: HTMLElement;
  private captureRemainSpan!: HTMLElement;
  private captureStepsEl!: HTMLElement;
  private capturePristineEl!: HTMLElement;

  // Cards refs
  private cardsTrayEl!: HTMLElement;
  private cardRefs: CardDomRefs[] = [];

  // End banner refs
  private endBannerEl!: HTMLElement;
  private endTitleEl!: HTMLElement;
  private endSubEl!: HTMLElement;

  // Cached render hashes for minimal DOM updates
  private lastPlayerMetaHtml = '';
  private lastEnemyMetaHtml = '';
  private lastPlayerElement: ElementType | null = null;
  private lastEnemyElement: ElementType | null = null;
  private lastParryMode: 'parry' | 'charge' | null = null;

  constructor(options?: { onSwapClick?: () => void }) {
    this.onSwapClick = options?.onSwapClick;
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
    root.innerHTML = `
      <div class="gk-battle-top">
        <!-- Player Top-Left Panel -->
        <div class="gk-hud-box gk-player-box">
          <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
          <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>
          <div class="gk-hud-header">
            <div class="gk-hud-title-group">
              <span class="gk-mon-name" data-ref="p-name">ASHKIT</span>
              <span class="gk-mon-lv" data-ref="p-lv">Lv. 5</span>
            </div>
            <div class="gk-elem-badge" data-ref="p-elem"></div>
          </div>
          <div class="gk-bar-row">
            <span class="gk-bar-label hp">HP</span>
            <div class="gk-bar-track">
              <div class="gk-bar-fill hp-high" data-ref="p-hp-fill"></div>
              <div class="gk-hp-text" data-ref="p-hp-text">48 / 48</div>
            </div>
          </div>
          <div class="gk-bar-row">
            <span class="gk-bar-label flow">FLOW</span>
            <div class="gk-bar-track slim">
              <div class="gk-bar-fill flow" data-ref="p-flow-fill" style="width: 0%"></div>
              <div class="gk-hp-text" data-ref="p-flow-text" style="font-size: 10px;">0%</div>
            </div>
          </div>
          <div class="gk-hud-meta-row" data-ref="p-meta"></div>
        </div>

        <!-- Top-Center Telemetry & Combat Toast -->
        <div class="gk-center-top">
          <div class="gk-telemetry-pill" data-ref="telemetry">25 WPM</div>
          <div class="gk-toast" data-ref="toast"></div>
        </div>

        <!-- Enemy Top-Right Panel + Capture Prompt -->
        <div class="gk-enemy-stack">
          <div class="gk-hud-box gk-enemy-box" data-ref="e-box">
            <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
            <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>
            <div class="gk-hud-header">
              <div class="gk-hud-title-group">
                <span class="gk-mon-name" data-ref="e-name">SALADON</span>
                <span class="gk-mon-lv" data-ref="e-lv">Lv. 4</span>
              </div>
              <div class="gk-elem-badge" data-ref="e-elem"></div>
            </div>
            <div class="gk-bar-row">
              <span class="gk-bar-label hp">HP</span>
              <div class="gk-bar-track">
                <div class="gk-bar-fill hp-high" data-ref="e-hp-fill"></div>
                <div class="gk-catch-tick" data-ref="e-catch-tick" title="30% Catch Threshold"></div>
                <div class="gk-hp-text" data-ref="e-hp-text">50 / 50</div>
              </div>
            </div>
            <div class="gk-parry-row" data-ref="e-parry-row"></div>
            <div class="gk-hud-meta-row" data-ref="e-meta"></div>
          </div>
          <div class="gk-catch-banner" data-ref="catch-banner">
            <span>✦ TYPE</span>
            <span class="gk-catch-word-preview"><span class="gk-typed" data-ref="catch-typed"></span><span class="gk-remain" data-ref="catch-remain">CATCH</span></span>
            <span>TO BIND! ✦</span>
          </div>
        </div>
      </div>

      <!-- Center Soul-Binding Capture Overlay -->
      <div class="gk-capture-overlay" data-ref="capture-overlay">
        <div class="gk-capture-header">✦ SOUL-BINDING CHANT ✦</div>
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
        <div class="gk-capture-pristine" data-ref="capture-pristine">✦ 0 TYPOS = PRISTINE BOND (+5% SPD)</div>
      </div>

      <!-- End-of-battle Banner -->
      <div class="gk-end-banner" data-ref="end-banner">
        <div class="gk-end-title" data-ref="end-title"></div>
        <div class="gk-end-sub" data-ref="end-sub"></div>
        <div class="gk-end-hint">[SPACE / ENTER] CONTINUE</div>
      </div>

      <!-- Lower Third: 3 Typing Move Cards -->
      <div class="gk-cards-tray" data-ref="cards-tray"></div>
    `;

    host.appendChild(root);
    this.root = root;

    const q = <T extends Element>(ref: string): T =>
      root.querySelector(`[data-ref="${ref}"]`) as T;

    this.playerNameEl = q('p-name');
    this.playerLvEl = q('p-lv');
    this.playerElemBadgeEl = q('p-elem');
    this.playerHpFillEl = q('p-hp-fill');
    this.playerHpTextEl = q('p-hp-text');
    this.playerFlowFillEl = q('p-flow-fill');
    this.playerFlowTextEl = q('p-flow-text');
    this.playerMetaEl = q('p-meta');

    this.enemyBoxEl = q('e-box');
    this.enemyNameEl = q('e-name');
    this.enemyLvEl = q('e-lv');
    this.enemyElemBadgeEl = q('e-elem');
    this.enemyHpFillEl = q('e-hp-fill');
    this.enemyHpTextEl = q('e-hp-text');
    this.enemyCatchTickEl = q('e-catch-tick');
    this.enemyParryRowEl = q('e-parry-row');
    this.enemyMetaEl = q('e-meta');
    this.catchBannerEl = q('catch-banner');
    this.catchTypedSpan = q('catch-typed');
    this.catchRemainSpan = q('catch-remain');

    this.telemetryPillEl = q('telemetry');
    this.toastEl = q('toast');

    this.captureOverlayEl = q('capture-overlay');
    this.captureRingWrapEl = q('capture-ring-wrap');
    this.captureRingCircleEl = q('capture-ring-circle');
    this.captureWordBoxEl = q('capture-word-box');
    this.captureTypedSpan = q('capture-typed');
    this.captureRemainSpan = q('capture-remain');
    this.captureStepsEl = q('capture-steps');
    this.capturePristineEl = q('capture-pristine');

    this.endBannerEl = q('end-banner');
    this.endTitleEl = q('end-title');
    this.endSubEl = q('end-sub');

    this.cardsTrayEl = q('cards-tray');
    this.cardRefs = [];

    for (let i = 0; i < 3; i++) {
      const cardEl = document.createElement('div');
      cardEl.className = 'gk-move-card';
      cardEl.innerHTML = `
        <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
        <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>
        <div class="gk-card-top-badges">
          <span class="gk-card-elem-dot"><span class="gk-dot" data-c="dot"></span><span data-c="elem"></span></span>
          <span class="gk-card-tag" data-c="tag"></span>
        </div>
        <div class="gk-card-word"><span class="gk-typed" data-c="typed"></span><span class="gk-remain" data-c="remain"></span></div>
        <div class="gk-sizzle-track" data-c="sizzle-track"><div class="gk-sizzle-fill" data-c="sizzle-fill"></div></div>
        <div class="gk-slot-pill" data-c="pill"></div>
      `;
      this.cardsTrayEl.appendChild(cardEl);
      this.cardRefs.push({
        root: cardEl,
        dot: cardEl.querySelector('[data-c="dot"]') as HTMLElement,
        elemText: cardEl.querySelector('[data-c="elem"]') as HTMLElement,
        tag: cardEl.querySelector('[data-c="tag"]') as HTMLElement,
        typedSpan: cardEl.querySelector('[data-c="typed"]') as HTMLElement,
        remainSpan: cardEl.querySelector('[data-c="remain"]') as HTMLElement,
        sizzleTrack: cardEl.querySelector('[data-c="sizzle-track"]') as HTMLElement,
        sizzleFill: cardEl.querySelector('[data-c="sizzle-fill"]') as HTMLElement,
        slotPill: cardEl.querySelector('[data-c="pill"]') as HTMLElement,
      });
    }

    // Delegated click for optional [TAB] Swap button
    this.playerMetaEl.addEventListener('click', this.handlePlayerMetaClick);
  }

  private handlePlayerMetaClick = (ev: Event): void => {
    const target = ev.target as HTMLElement | null;
    if (target?.closest('[data-action="swap"]')) {
      this.onSwapClick?.();
    }
  };

  render(state: BattleHudRenderState): void {
    if (!this.root) return;

    this.renderPlayerPanel(state.player, state.cozyMode);
    this.renderEnemyPanel(state.enemy, state.parry, state.cozyMode, state.catchAvailable, state.catchTyped, state.phase);
    this.renderTelemetry(state.rollingWpm, state.cleanStreak);
    this.renderCards(state);
    this.renderCapture(state.capture, state.phase);
    this.renderEndBanner(state.bannerMessage ?? null);
  }

  private renderPlayerPanel(player: BattleHudPlayerState, cozyMode: boolean): void {
    this.playerNameEl.textContent = player.name.toUpperCase();
    this.playerLvEl.textContent = `Lv. ${player.level}`;

    if (this.lastPlayerElement !== player.element) {
      this.lastPlayerElement = player.element;
      const meta = ELEMENT_META[player.element];
      this.playerElemBadgeEl.style.background = meta.bg;
      this.playerElemBadgeEl.innerHTML = meta.svg;
      this.playerElemBadgeEl.title = player.element;
    }

    const hpPct = player.maxHp > 0 ? Math.max(0, Math.min(100, (player.currentHp / player.maxHp) * 100)) : 0;
    this.playerHpFillEl.style.width = `${hpPct.toFixed(1)}%`;
    this.playerHpFillEl.className = `gk-bar-fill ${
      hpPct > 45 ? 'hp-high' : hpPct > 20 ? 'hp-mid' : 'hp-low'
    }`;
    this.playerHpTextEl.textContent = `${Math.max(0, Math.ceil(player.currentHp))} / ${player.maxHp}`;

    const flowPct = Math.max(0, Math.min(100, Math.round(player.flow)));
    this.playerFlowFillEl.style.width = `${flowPct}%`;
    this.playerFlowFillEl.className = `gk-bar-fill flow${flowPct >= 100 ? ' flow-full' : ''}`;
    this.playerFlowTextEl.textContent = flowPct >= 100 ? 'FLOW CRIT READY!' : `${flowPct}%`;

    const pills: string[] = [];
    if (player.pristineBond) {
      pills.push('<span class="gk-pill pristine">✦ PRISTINE</span>');
    }
    if (flowPct >= 100) {
      pills.push('<span class="gk-pill flow-ready">1.5× FLOW CRIT</span>');
    }
    for (const s of player.statuses) {
      const cls = s.type.toLowerCase();
      const suffix = s.type === 'Guard' ? ` (${s.remainingTicks})` : '';
      pills.push(`<span class="gk-pill ${cls}">${s.type}${suffix}</span>`);
    }
    for (const buff of player.buffLabels) {
      pills.push(`<span class="gk-pill">${escapeHtml(buff)}</span>`);
    }
    if (cozyMode) {
      pills.push('<span class="gk-pill cozy">COZY</span>');
    }
    if (player.livingPartyCount > 1) {
      pills.push(
        `<button type="button" class="gk-pill swap-btn gk-interactive" data-action="swap">[TAB] SWAP (${player.activePartyIndex + 1}/${player.totalPartyCount})</button>`
      );
    }

    const metaHtml = pills.join('');
    if (metaHtml !== this.lastPlayerMetaHtml) {
      this.lastPlayerMetaHtml = metaHtml;
      this.playerMetaEl.innerHTML = metaHtml;
    }
  }

  private renderEnemyPanel(
    enemy: BattleHudEnemyState,
    parry: ActiveParryState | null,
    cozyMode: boolean,
    catchAvailable: boolean,
    catchTyped: string,
    phase: BattlePhase
  ): void {
    this.enemyNameEl.textContent = enemy.name.toUpperCase();
    this.enemyLvEl.textContent = `Lv. ${enemy.level}`;

    if (this.lastEnemyElement !== enemy.element) {
      this.lastEnemyElement = enemy.element;
      const meta = ELEMENT_META[enemy.element];
      this.enemyElemBadgeEl.style.background = meta.bg;
      this.enemyElemBadgeEl.innerHTML = meta.svg;
      this.enemyElemBadgeEl.title = enemy.element;
    }

    const hpPct = enemy.maxHp > 0 ? Math.max(0, Math.min(100, (enemy.currentHp / enemy.maxHp) * 100)) : 0;
    this.enemyHpFillEl.style.width = `${hpPct.toFixed(1)}%`;
    this.enemyHpFillEl.className = `gk-bar-fill ${
      hpPct > 45 ? 'hp-high' : hpPct > 20 ? 'hp-mid' : 'hp-low'
    }`;
    this.enemyHpTextEl.textContent = `${Math.max(0, Math.ceil(enemy.currentHp))} / ${enemy.maxHp}`;
    this.enemyCatchTickEl.style.display = enemy.isBoss ? 'none' : 'block';

    const parryActive = Boolean(parry && parry.active);
    this.enemyBoxEl.classList.toggle('gk-parry-alert', parryActive);

    if (parryActive && parry) {
      if (this.lastParryMode !== 'parry') {
        this.lastParryMode = 'parry';
        this.enemyParryRowEl.innerHTML = `
          <span class="gk-bar-label parry">PARRY:</span>
          <span class="gk-parry-word"><span class="gk-typed" data-p="typed"></span><span class="gk-remain" data-p="remain"></span></span>
          <div class="gk-bar-track slim">
            <div class="gk-bar-fill parry-timer" data-p="fill"></div>
          </div>
        `;
      }
      const typedEl = this.enemyParryRowEl.querySelector('[data-p="typed"]') as HTMLElement | null;
      const remainEl = this.enemyParryRowEl.querySelector('[data-p="remain"]') as HTMLElement | null;
      const fillEl = this.enemyParryRowEl.querySelector('[data-p="fill"]') as HTMLElement | null;
      if (typedEl) typedEl.textContent = parry.word.slice(0, parry.typed.length);
      if (remainEl) remainEl.textContent = parry.word.slice(parry.typed.length);
      if (fillEl) {
        const ratio = parry.durationMs > 0 ? Math.max(0, Math.min(1, parry.remainingMs / parry.durationMs)) : 0;
        fillEl.style.width = `${(ratio * 100).toFixed(1)}%`;
      }
    } else {
      if (this.lastParryMode !== 'charge') {
        this.lastParryMode = 'charge';
        this.enemyParryRowEl.innerHTML = `
          <span class="gk-bar-label next" data-c="label">NEXT</span>
          <div class="gk-bar-track slim">
            <div class="gk-bar-fill charge" data-c="fill"></div>
          </div>
        `;
      }
      const labelEl = this.enemyParryRowEl.querySelector('[data-c="label"]') as HTMLElement | null;
      const fillEl = this.enemyParryRowEl.querySelector('[data-c="fill"]') as HTMLElement | null;
      const isStunned = enemy.stunMs > 0;
      if (labelEl) {
        labelEl.textContent = isStunned ? 'STUN' : cozyMode ? 'CALM' : 'NEXT';
      }
      if (fillEl) {
        fillEl.className = `gk-bar-fill charge${isStunned ? ' stunned' : ''}`;
        fillEl.style.width = `${Math.max(0, Math.min(100, enemy.chargeRatio * 100)).toFixed(1)}%`;
      }
    }

    const pills: string[] = [];
    if (enemy.isBoss) {
      pills.push('<span class="gk-pill boss">★ SCRIBE ACE</span>');
    }
    if (enemy.terraShielded) {
      pills.push('<span class="gk-pill armor">⛨ STONE ARMOR</span>');
    }
    for (const s of enemy.statuses) {
      const cls = s.type.toLowerCase();
      const extra =
        s.type === 'Soak' ? ' -20%' : s.type === 'Mist' ? ' -15%' : s.type === 'Burn' ? ` (${s.remainingTicks})` : '';
      pills.push(`<span class="gk-pill ${cls}">${s.type}${extra}</span>`);
    }
    const metaHtml = pills.join('');
    if (metaHtml !== this.lastEnemyMetaHtml) {
      this.lastEnemyMetaHtml = metaHtml;
      this.enemyMetaEl.innerHTML = metaHtml;
    }

    const showCatch = catchAvailable && phase === 'active' && !enemy.isBoss;
    this.catchBannerEl.classList.toggle('visible', showCatch);
    if (showCatch) {
      const fullCatch = 'CATCH';
      this.catchTypedSpan.textContent = fullCatch.slice(0, catchTyped.length);
      this.catchRemainSpan.textContent = fullCatch.slice(catchTyped.length);
    }
  }

  private renderTelemetry(rollingWpm: number, cleanStreak: number): void {
    const wpmText = `${Math.round(rollingWpm)} WPM`;
    const streakText = cleanStreak >= 2 ? ` • ${cleanStreak}× CLEAN` : '';
    this.telemetryPillEl.textContent = `${wpmText}${streakText}`;
  }

  private renderCards(state: BattleHudRenderState): void {
    const hideCards = state.phase === 'capture' || state.phase === 'victory' || state.phase === 'defeat';
    this.cardsTrayEl.classList.toggle('hidden', hideCards);
    if (hideCards) return;

    const flowReady = state.player.flow >= 100;

    for (let i = 0; i < this.cardRefs.length; i++) {
      const ref = this.cardRefs[i];
      const card = state.cards[i];
      if (!card) {
        ref.root.style.visibility = 'hidden';
        continue;
      }
      ref.root.style.visibility = 'visible';

      const elemColor =
        card.move.element === 'Universal' || card.move.element === 'Neutral'
          ? '#d8e3f0'
          : ELEMENT_META[card.move.element]?.color ?? '#d8e3f0';

      ref.dot.style.background = elemColor;
      ref.elemText.textContent =
        card.move.element === 'Universal' || card.move.element === 'Neutral'
          ? 'NEUTRAL'
          : card.move.element.toUpperCase();

      // Contextual badge: armor breaker or Flow Crit
      const breaksArmor =
        state.enemy.terraShielded &&
        (card.move.slot === 'Heavy Strike' ||
          card.move.slot === 'Finisher' ||
          card.move.flags.includes('breaks_terra_armor') ||
          card.move.flags.includes('breaks_shield'));
      if (flowReady && card.move.power > 0) {
        ref.tag.textContent = '1.5× FLOW';
        ref.tag.classList.add('visible');
      } else if (breaksArmor) {
        ref.tag.textContent = 'CRACKS ARMOR';
        ref.tag.classList.add('visible');
      } else {
        ref.tag.classList.remove('visible');
      }

      ref.typedSpan.textContent = card.word.slice(0, card.typed.length);
      ref.remainSpan.textContent = card.word.slice(card.typed.length);
      ref.remainSpan.style.opacity = String(card.fadeAlpha);

      ref.slotPill.textContent = getSlotPillLabel(card);

      ref.root.classList.toggle('locked', card.locked);
      ref.root.classList.toggle('dimmed', state.anyTargetLocked && !card.locked);
      ref.root.classList.toggle('flow-supercharged', flowReady && !card.locked && card.move.power > 0);

      if (card.sizzleMs !== undefined && card.sizzleMaxMs && card.sizzleMaxMs > 0) {
        ref.sizzleTrack.classList.add('visible');
        const ratio = Math.max(0, Math.min(1, card.sizzleMs / card.sizzleMaxMs));
        ref.sizzleFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      } else {
        ref.sizzleTrack.classList.remove('visible');
      }
    }
  }

  private renderCapture(capture: CaptureState | null, phase: BattlePhase): void {
    const visible = phase === 'capture' && Boolean(capture && capture.active);
    this.captureOverlayEl.classList.toggle('visible', visible);
    if (!visible || !capture) return;

    const ratio =
      capture.ringDurationMs > 0
        ? Math.max(0, Math.min(1, capture.ringRemainingMs / capture.ringDurationMs))
        : 0;
    const offset = CAPTURE_RING_CIRCUMFERENCE * (1 - ratio);
    this.captureRingCircleEl.setAttribute('stroke-dashoffset', offset.toFixed(2));
    this.captureRingCircleEl.setAttribute(
      'stroke',
      capture.shakeMs > 0 ? '#ff625c' : ratio > 0.35 ? '#46f092' : '#ffcf54'
    );

    const activeWord = capture.words[capture.currentWordIndex] ?? '';
    this.captureTypedSpan.textContent = activeWord.slice(0, capture.typed.length);
    this.captureRemainSpan.textContent = activeWord.slice(capture.typed.length);

    const stepsHtml = capture.words
      .map((w, idx) => {
        const cls =
          idx < capture.currentWordIndex
            ? 'done'
            : idx === capture.currentWordIndex
              ? 'active'
              : '';
        const prefix = idx < capture.currentWordIndex ? '✓ ' : idx === capture.currentWordIndex ? '► ' : '';
        return `<span class="gk-capture-step ${cls}">${prefix}${escapeHtml(w)}</span>`;
      })
      .join('');
    if (this.captureStepsEl.innerHTML !== stepsHtml) {
      this.captureStepsEl.innerHTML = stepsHtml;
    }

    if (capture.totalTypos === 0) {
      this.capturePristineEl.classList.remove('broken');
      this.capturePristineEl.textContent = '✦ 0 TYPOS = PRISTINE BOND (+5% SPD)';
    } else {
      this.capturePristineEl.classList.add('broken');
      this.capturePristineEl.textContent = `TYPOS: ${capture.totalTypos} — KEEP CHANTING!`;
    }
  }

  private renderEndBanner(banner: BattleHudRenderState['bannerMessage']): void {
    if (!banner) {
      this.endBannerEl.classList.remove('visible', 'tone-victory', 'tone-capture', 'tone-pristine', 'tone-recovery');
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

  triggerParryShake(): void {
    if (!this.enemyBoxEl) return;
    this.pulseShake(this.enemyBoxEl);
  }

  triggerCatchShake(): void {
    if (!this.catchBannerEl) return;
    this.pulseShake(this.catchBannerEl);
  }

  triggerCaptureShake(): void {
    if (!this.captureWordBoxEl) return;
    this.pulseShake(this.captureWordBoxEl);
    this.pulseShake(this.captureRingWrapEl);
  }

  private pulseShake(el: HTMLElement): void {
    el.classList.remove('gk-shake');
    // Force reflow so rapid consecutive typos retrigger the animation
    void el.offsetWidth;
    el.classList.add('gk-shake');
    window.setTimeout(() => {
      el.classList.remove('gk-shake');
    }, 230);
  }

  destroy(): void {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    if (this.playerMetaEl) {
      this.playerMetaEl.removeEventListener('click', this.handlePlayerMetaClick);
    }
    if (this.root && this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
    this.root = null;
    this.container = null;
    this.cardRefs = [];
    this.lastPlayerMetaHtml = '';
    this.lastEnemyMetaHtml = '';
    this.lastPlayerElement = null;
    this.lastEnemyElement = null;
    this.lastParryMode = null;
  }
}
