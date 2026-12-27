import type { BiomeId, TrainerPersonaDef } from '../types';
import { contentRegistry } from '../data/registry';
import { soundManager } from '../audio/soundManager';
import { getTrainerQuoteVoClip } from '../audio/voiceManifest';

const CINEMATIC_STYLE_ID = 'gk-cinematic-overlays-css';
const SKIP_GUARD_MS = 250;

function getOverlayRoot(): HTMLElement {
  let root = document.getElementById('cinematic-overlay-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'cinematic-overlay-root';
    root.style.position = 'fixed';
    root.style.inset = '0';
    root.style.zIndex = '95';
    root.style.pointerEvents = 'none';
    const hudRoot = document.getElementById('hud-overlay-root');
    if (hudRoot && hudRoot.parentElement) {
      hudRoot.parentElement.appendChild(root);
    } else {
      document.body.appendChild(root);
    }
  }
  return root;
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function resolveTrainerLpcPortrait(trainer: TrainerPersonaDef): string {
  if (trainer.rank === 'scribe_boss') {
    const bossChar = contentRegistry.getBossCharacterForBiome(trainer.biome);
    if (bossChar?.portraitPath) return bossChar.portraitPath;
  }
  const digits = trainer.id.replace(/\D/g, '');
  if (digits) {
    const num = Math.max(1, Math.min(12, Number.parseInt(digits, 10) || 1));
    return `./assets/characters/rival_${String(num).padStart(2, '0')}_portrait.webp`;
  }
  return trainer.portraitAsset;
}

function ensureCinematicStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(CINEMATIC_STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = CINEMATIC_STYLE_ID;
  style.textContent = `
    /* Zero backdrop-filter, pure GPU-composited translate3d / scale / opacity */
    @keyframes gkCinShutterTop {
      0% { transform: translate3d(0, -100%, 0); }
      100% { transform: translate3d(0, 0, 0); }
    }
    @keyframes gkCinShutterBot {
      0% { transform: translate3d(0, 100%, 0); }
      100% { transform: translate3d(0, 0, 0); }
    }
    @keyframes gkCinSlideLeft {
      0% { opacity: 0; transform: translate3d(-115%, 0, 0); }
      75% { opacity: 1; transform: translate3d(2%, 0, 0); }
      100% { opacity: 1; transform: translate3d(0, 0, 0); }
    }
    @keyframes gkCinSlideRight {
      0% { opacity: 0; transform: translate3d(115%, 0, 0); }
      75% { opacity: 1; transform: translate3d(-2%, 0, 0); }
      100% { opacity: 1; transform: translate3d(0, 0, 0); }
    }
    @keyframes gkCinVsPop {
      0% { opacity: 0; transform: translate3d(-50%, -50%, 0) scale(2.6) rotate(-18deg); }
      70% { opacity: 1; transform: translate3d(-50%, -50%, 0) scale(0.92) rotate(4deg); }
      100% { opacity: 1; transform: translate3d(-50%, -50%, 0) scale(1) rotate(-4deg); }
    }
    @keyframes gkCinCutIn {
      0% { opacity: 0; transform: translate3d(100%, 0, 0); }
      14% { opacity: 1; transform: translate3d(0, 0, 0); }
      84% { opacity: 1; transform: translate3d(0, 0, 0); }
      100% { opacity: 0; transform: translate3d(-100%, 0, 0); }
    }
    @keyframes gkCinSealStamp {
      0% { opacity: 0; transform: scale(2.5) rotate(-18deg); }
      68% { opacity: 1; transform: scale(0.92) rotate(4deg); }
      100% { opacity: 1; transform: scale(1) rotate(-2deg); }
    }
    @keyframes gkCinBounce {
      0%, 100% { transform: translate3d(0, 0, 0); }
      50% { transform: translate3d(4px, 0, 0); }
    }
    @keyframes gkCinSpeedLine {
      0% { transform: translate3d(-120px, 0, 0); opacity: 0.25; }
      50% { opacity: 0.72; }
      100% { transform: translate3d(120px, 0, 0); opacity: 0.25; }
    }

    .gk-cin-layer {
      position: absolute;
      inset: 0;
      z-index: 88;
      pointer-events: auto;
      overflow: hidden;
      font-family: var(--gk-font-ui, 'Trebuchet MS', sans-serif);
    }

    /* ===== PRE-BATTLE TAUNT DIALOGUE BOX ===== */
    .gk-cin-taunt-wrap {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
      padding: 24px 28px 28px;
      background: rgba(9, 14, 22, 0.42);
    }
    .gk-cin-taunt-box {
      width: min(760px, 94vw);
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 14px 18px;
      background: #1b2a3c;
      border-style: solid;
      border-width: 22px;
      border-image: url('./assets/ui/tray_frame.webp') 52 / 22px stretch;
      border-radius: 16px;
      box-shadow: 0 18px 40px rgba(6, 10, 16, 0.78);
      color: #f6eedc;
    }
    .gk-cin-portrait-frame {
      width: 96px;
      height: 96px;
      border-radius: 10px;
      background: linear-gradient(180deg, #273a52 0%, #141f2e 100%);
      border: 3px solid #e6be6c;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      overflow: hidden;
    }
    .gk-cin-portrait-frame img {
      width: 92px;
      height: 92px;
      image-rendering: pixelated;
      object-fit: contain;
    }
    .gk-cin-cursor {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #ffe27a;
      animation: gkCinBounce 720ms ease-in-out infinite;
    }

    /* ===== DIAGONAL VS PORTRAIT SPLIT BANNER ===== */
    .gk-cin-vs-stage {
      position: absolute;
      inset: 0;
      background: #0d1420;
    }
    .gk-cin-shutter-top,
    .gk-cin-shutter-bot {
      position: absolute;
      left: 0;
      right: 0;
      height: 15%;
      background: #090e16;
      border-color: #d9a94e;
      z-index: 6;
    }
    .gk-cin-shutter-top {
      top: 0;
      border-bottom: 4px solid #d9a94e;
      animation: gkCinShutterTop 220ms cubic-bezier(0.2, 0.9, 0.25, 1) forwards;
    }
    .gk-cin-shutter-bot {
      bottom: 0;
      border-top: 4px solid #d9a94e;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #b7c8db;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      animation: gkCinShutterBot 220ms cubic-bezier(0.2, 0.9, 0.25, 1) forwards;
    }
    .gk-cin-vs-band {
      position: absolute;
      top: 15%;
      bottom: 15%;
      left: 0;
      right: 0;
      display: grid;
      grid-template-columns: 1fr 1fr;
      overflow: hidden;
    }
    .gk-cin-vs-side {
      position: relative;
      display: flex;
      align-items: center;
      padding: 18px 34px;
      gap: 20px;
      overflow: hidden;
    }
    .gk-cin-vs-side.left {
      background: linear-gradient(125deg, #173a5e 0%, #1d5780 62%, #2976a3 100%);
      justify-content: flex-start;
      border-right: 4px solid #ffe078;
      animation: gkCinSlideLeft 380ms cubic-bezier(0.18, 0.9, 0.25, 1) 70ms both;
    }
    .gk-cin-vs-side.right {
      justify-content: flex-end;
      text-align: right;
      border-left: 4px solid #ffe078;
      animation: gkCinSlideRight 380ms cubic-bezier(0.18, 0.9, 0.25, 1) 70ms both;
    }
    .gk-cin-speed-line {
      position: absolute;
      height: 3px;
      border-radius: 99px;
      background: rgba(255, 245, 200, 0.42);
      pointer-events: none;
      animation: gkCinSpeedLine 520ms linear infinite;
    }
    .gk-cin-vs-portrait {
      width: 210px;
      height: 210px;
      image-rendering: pixelated;
      object-fit: contain;
      filter: drop-shadow(0 8px 14px rgba(6, 10, 16, 0.62));
      flex-shrink: 0;
      z-index: 2;
    }
    .gk-cin-vs-side.right .gk-cin-vs-portrait {
      transform: scaleX(-1);
    }
    .gk-cin-vs-meta {
      display: flex;
      flex-direction: column;
      gap: 6px;
      z-index: 2;
      max-width: 280px;
    }
    .gk-cin-vs-name {
      font-size: 26px;
      font-weight: 900;
      letter-spacing: 0.04em;
      color: #fffaf0;
      text-shadow: 0 3px 0 #10161f;
      line-height: 1.08;
    }
    .gk-cin-vs-title {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: #ffe382;
    }
    .gk-cin-prism-row {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      margin-top: 4px;
    }
    .gk-cin-prism-pip {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: linear-gradient(145deg, #9ef7ff 0%, #34a8d9 60%, #1c5f8a 100%);
      border: 2px solid #fff8d6;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
    }
    .gk-cin-vs-emblem {
      position: absolute;
      top: 50%;
      left: 50%;
      z-index: 9;
      width: 96px;
      height: 96px;
      border-radius: 50%;
      background: linear-gradient(145deg, #ffcf4d 0%, #c77b16 100%);
      border: 4px solid #fff7d1;
      box-shadow: 0 0 0 5px #10161f, 0 10px 24px rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--gk-font-mono, monospace);
      font-size: 38px;
      font-weight: 900;
      font-style: italic;
      color: #16100a;
      text-shadow: 0 2px 0 rgba(255, 250, 224, 0.7);
      animation: gkCinVsPop 420ms cubic-bezier(0.22, 1.28, 0.36, 1) 170ms both;
    }

    /* ===== MID-BATTLE LAST-ACE PORTRAIT CUT-IN STRIP ===== */
    .gk-cin-cutin-strip {
      position: absolute;
      top: 15%;
      left: 0;
      right: 0;
      height: 112px;
      background: linear-gradient(90deg, rgba(16, 22, 34, 0.96) 0%, rgba(36, 22, 54, 0.96) 55%, rgba(16, 22, 34, 0.96) 100%);
      border-top: 3px solid #ffd754;
      border-bottom: 3px solid #ffd754;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.65);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 20px;
      padding: 0 36px;
      pointer-events: none;
      animation: gkCinCutIn 1700ms cubic-bezier(0.2, 0.9, 0.25, 1) forwards;
    }
    .gk-cin-cutin-strip img {
      width: 96px;
      height: 96px;
      image-rendering: pixelated;
      object-fit: contain;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.6));
    }

    /* ===== VICTORY CONCESSION & GYM SEAL CEREMONY ===== */
    .gk-cin-ceremony-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(9, 14, 22, 0.78);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: calc(14px + var(--gk-safe-top, 0px)) 12px calc(14px + var(--gk-safe-bottom, 0px));
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
    }
    .gk-cin-ceremony-card {
      width: min(760px, 94vw);
      max-height: calc(var(--gk-vvh, 100dvh) - 24px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      margin: auto 0;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      padding: 26px 24px 28px;
      border-style: solid;
      border-width: 30px;
      background-color: #f6ead4;
      border-image: url('./assets/ui/tray_frame.webp') 84 fill / 30px stretch;
      border-radius: 20px;
      color: #2f2318;
      box-shadow: 0 22px 52px rgba(6, 10, 16, 0.8);
    }
    .gk-cin-seal-badge {
      width: 112px;
      height: 112px;
      image-rendering: pixelated;
      object-fit: contain;
      filter: drop-shadow(0 8px 14px rgba(40, 26, 8, 0.45));
      animation: gkCinSealStamp 460ms cubic-bezier(0.22, 1.32, 0.36, 1) 120ms both;
    }
    .gk-cin-squad-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .gk-cin-squad-mon {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 8px 12px;
      background: #fff9eb;
      border: 2px solid #c5ae89;
      border-radius: 10px;
      box-shadow: 0 3px 6px rgba(45, 30, 16, 0.16);
    }
    .gk-cin-squad-mon img {
      width: 52px;
      height: 52px;
      image-rendering: pixelated;
      object-fit: contain;
    }
    @media (max-width: 760px), (max-height: 620px) {
      .gk-cin-taunt-wrap {
        padding: 12px 10px calc(14px + var(--gk-safe-bottom, 0px));
      }
      .gk-cin-taunt-box {
        border-width: 12px;
        padding: 10px 12px;
        gap: 10px;
      }
      .gk-cin-portrait-frame {
        width: 64px;
        height: 64px;
      }
      .gk-cin-portrait-frame img {
        width: 60px;
        height: 60px;
      }
      .gk-cin-vs-side {
        padding: 10px 12px;
        gap: 8px;
        flex-direction: column;
        justify-content: center !important;
        text-align: center !important;
      }
      .gk-cin-vs-portrait {
        width: 96px;
        height: 96px;
      }
      .gk-cin-vs-name {
        font-size: 16px;
      }
      .gk-cin-vs-emblem {
        width: 58px;
        height: 58px;
        font-size: 22px;
      }
      .gk-cin-ceremony-card {
        width: 100%;
        border-width: 14px;
        padding: 16px 12px 16px;
        gap: 10px;
      }
      .gk-cin-seal-badge {
        width: 74px;
        height: 74px;
      }
      .gk-cin-squad-mon {
        padding: 6px 8px;
      }
      .gk-cin-squad-mon img {
        width: 38px;
        height: 38px;
      }
    }
  `;
  document.head.appendChild(style);
}

/**
 * Step A: Pre-Battle Trainer / Scribe Master Challenge Taunt Dialogue (`[!]` line-of-sight).
 * Instant-skippable via SPACE/ENTER after 250ms accidental-tap guard.
 */
export function playPreBattleTauntOverlay(opts: {
  trainer: TrainerPersonaDef;
}): Promise<void> {
  ensureCinematicStyles();
  return new Promise((resolve) => {
    const root = getOverlayRoot();
    const layer = document.createElement('div');
    layer.className = 'gk-cin-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', `${opts.trainer.name} Challenge`);

    let done = false;
    const readyAt = performance.now() + SKIP_GUARD_MS;

    const finish = () => {
      if (done) return;
      done = true;
      soundManager.stopVo();
      window.removeEventListener('keydown', onKey, true);
      layer.remove();
      resolve();
    };

    const introVo = getTrainerQuoteVoClip(opts.trainer.id, 'intro');
    if (introVo) {
      void soundManager.playVo(introVo);
    }

    const onKey = (e: KeyboardEvent) => {
      if (performance.now() < readyAt) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        soundManager.playSfx('ui_click');
        finish();
      }
    };
    window.addEventListener('keydown', onKey, true);

    const rankTag = opts.trainer.rank === 'scribe_boss' ? '★ SCRIBE MASTER' : '⚡ TRAINER CHALLENGE';
    layer.innerHTML = `
      <div class="gk-cin-taunt-wrap">
        <div class="gk-cin-taunt-box">
          <div class="gk-cin-portrait-frame" style="border-color:${opts.trainer.accentColor};">
            <img src="${escapeHtml(resolveTrainerLpcPortrait(opts.trainer))}" alt="${escapeHtml(opts.trainer.name)}" onerror="this.onerror=null;this.src='${escapeHtml(opts.trainer.portraitAsset)}';" />
          </div>
          <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:10px;font-weight:900;letter-spacing:0.1em;padding:2px 8px;border-radius:4px;background:#121b27;border:1px solid ${opts.trainer.accentColor};color:${opts.trainer.accentColor};">${rankTag}</span>
              <strong style="font-size:18px;color:#fff6dd;">${escapeHtml(opts.trainer.name)}</strong>
              <span style="font-size:12px;color:#a9bdd4;">· ${escapeHtml(opts.trainer.title)}</span>
            </div>
            <div style="font-size:15px;line-height:1.5;color:#f7f1e1;">"${escapeHtml(opts.trainer.introTaunt)}"</div>
            <div style="display:flex;justify-content:flex-end;">
              <span class="gk-cin-cursor">BATTLE! [SPACE ▸]</span>
            </div>
          </div>
        </div>
      </div>
    `;
    layer.addEventListener('pointerdown', () => {
      if (performance.now() >= readyAt) {
        soundManager.playSfx('ui_click');
        finish();
      }
    });
    root.appendChild(layer);
  });
}

/**
 * Step B: 60fps Geometric Shutter Wipe & Diagonal VS Portrait Split-Banner (~1.3s, skippable via SPACE/ENTER).
 */
export function playVsSplashOverlay(opts: {
  playerName: string;
  playerPortraitPath?: string;
  playerSquadCount: number;
  trainer: TrainerPersonaDef;
  durationMs?: number;
}): Promise<void> {
  ensureCinematicStyles();
  soundManager.playSfx('vs_shutter_slam', { gain: 0.92 });

  return new Promise((resolve) => {
    const root = getOverlayRoot();
    const layer = document.createElement('div');
    layer.className = 'gk-cin-layer';
    layer.setAttribute('aria-label', `VS ${opts.trainer.name}`);

    let done = false;
    const readyAt = performance.now() + SKIP_GUARD_MS;
    const durationMs = opts.durationMs ?? 1350;

    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(autoTimer);
      window.removeEventListener('keydown', onKey, true);
      layer.remove();
      resolve();
    };

    const autoTimer = window.setTimeout(finish, durationMs);
    const onKey = (e: KeyboardEvent) => {
      if (performance.now() < readyAt) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        finish();
      }
    };
    window.addEventListener('keydown', onKey, true);

    const playerPips = Array.from({ length: Math.max(1, Math.min(3, opts.playerSquadCount)) })
      .map(() => '<span class="gk-cin-prism-pip"></span>')
      .join('');
    const foePips = Array.from({ length: Math.max(1, Math.min(3, opts.trainer.partySpec.length)) })
      .map(() => `<span class="gk-cin-prism-pip" style="background:${opts.trainer.accentColor};"></span>`)
      .join('');

    const rightBg =
      opts.trainer.rank === 'scribe_boss'
        ? `linear-gradient(125deg, #2d183b 0%, #4d2247 55%, ${opts.trainer.accentColor}66 100%)`
        : `linear-gradient(125deg, #3b1c26 0%, #662932 58%, ${opts.trainer.accentColor}55 100%)`;

    const speedLines = [18, 36, 58, 78]
      .map(
        (top, idx) =>
          `<div class="gk-cin-speed-line" style="top:${top}%;left:${10 + idx * 14}%;width:${110 + idx * 35}px;animation-delay:${idx * 90}ms;"></div>`
      )
      .join('');

    const heroPortrait = opts.playerPortraitPath || './assets/characters/boy_cobalt_portrait.webp';
    layer.innerHTML = `
      <div class="gk-cin-vs-stage">
        <div class="gk-cin-shutter-top"></div>
        <div class="gk-cin-vs-band">
          <div class="gk-cin-vs-side left">
            ${speedLines}
            <img class="gk-cin-vs-portrait" src="${escapeHtml(heroPortrait)}" alt="${escapeHtml(opts.playerName)}" onerror="this.src='./assets/trainers/explorer_hero.webp';" />
            <div class="gk-cin-vs-meta">
              <div class="gk-cin-vs-title">EXPLORER SCRIBE</div>
              <div class="gk-cin-vs-name">${escapeHtml(opts.playerName)}</div>
              <div class="gk-cin-prism-row" title="Your Squad">${playerPips}</div>
            </div>
          </div>
          <div class="gk-cin-vs-side right" style="background:${rightBg};">
            ${speedLines}
            <div class="gk-cin-vs-meta" style="align-items:flex-end;">
              <div class="gk-cin-vs-title" style="color:${opts.trainer.accentColor};">${escapeHtml(opts.trainer.title)}</div>
              <div class="gk-cin-vs-name">${escapeHtml(opts.trainer.name)}</div>
              <div class="gk-cin-prism-row" title="Opponent Party">${foePips}</div>
            </div>
            <img class="gk-cin-vs-portrait" src="${escapeHtml(resolveTrainerLpcPortrait(opts.trainer))}" alt="${escapeHtml(opts.trainer.name)}" onerror="this.onerror=null;this.src='${escapeHtml(opts.trainer.portraitAsset)}';" />
          </div>
          <div class="gk-cin-vs-emblem">VS</div>
        </div>
        <div class="gk-cin-shutter-bot">PRESS SPACE OR ENTER TO FAST-FORWARD</div>
      </div>
    `;

    layer.addEventListener('pointerdown', () => {
      if (performance.now() >= readyAt) finish();
    });
    root.appendChild(layer);
  });
}

/**
 * Mid-Battle "Last Ace / Phase 2" Horizontal Portrait Cut-In Strip (~1.1s, non-blocking).
 */
export function playMidBossAceCutIn(opts: {
  trainer: TrainerPersonaDef;
}): { close: () => void } {
  ensureCinematicStyles();
  const root = getOverlayRoot();
  const layer = document.createElement('div');
  layer.className = 'gk-cin-layer';
  layer.style.pointerEvents = 'none';
  layer.setAttribute('aria-label', `${opts.trainer.name} Ace Cut-In`);

  layer.innerHTML = `
    <div class="gk-cin-cutin-strip" style="border-color:${opts.trainer.accentColor};">
      <img src="${escapeHtml(resolveTrainerLpcPortrait(opts.trainer))}" alt="${escapeHtml(opts.trainer.name)}" onerror="this.onerror=null;this.src='${escapeHtml(opts.trainer.portraitAsset)}';" />
      <div style="display:flex;flex-direction:column;gap:4px;max-width:620px;">
        <div style="font-size:11px;font-weight:900;letter-spacing:0.12em;text-transform:uppercase;color:${opts.trainer.accentColor};">
          ✦ ${escapeHtml(opts.trainer.name)} · FINAL ACE PHASE
        </div>
        <div style="font-size:18px;font-weight:900;color:#fff9e6;text-shadow:0 2px 0 #10161f;">
          "${escapeHtml(opts.trainer.acePhaseQuote)}"
        </div>
      </div>
    </div>
  `;
  root.appendChild(layer);

  const aceVo = getTrainerQuoteVoClip(opts.trainer.id, 'ace');
  if (aceVo) {
    void soundManager.playVo(aceVo);
  }

  let removed = false;
  const close = () => {
    if (removed) return;
    removed = true;
    window.clearTimeout(timer);
    layer.remove();
  };
  const timer = window.setTimeout(close, 1750);
  return { close };
}

/**
 * Victory Outro:
 * 1) Defeated Trainer/Scribe Master Concession Slide-In with `defeatQuote`
 * 2) For Scribe Masters: Embossed Gym Seal Stamp Ceremony + Squad Showcase
 * Both beats are instant-skippable via SPACE/ENTER after 250ms guard.
 */
export async function playTrainerConcessionAndSealCeremony(opts: {
  trainer: TrainerPersonaDef;
  isScribeBoss: boolean;
  biome: BiomeId;
  squadIds: string[];
  playerPresetId?: string;
  playerName?: string;
  peakWpm: number;
  accuracyPct: number;
  parriesLanded: number;
  unlockedPerkText?: string;
}): Promise<void> {
  ensureCinematicStyles();

  // Beat 1: Defeated Trainer Concession Dialogue
  await new Promise<void>((resolve) => {
    const root = getOverlayRoot();
    const layer = document.createElement('div');
    layer.className = 'gk-cin-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', `${opts.trainer.name} Concession`);

    let done = false;
    const readyAt = performance.now() + SKIP_GUARD_MS;

    const finish = () => {
      if (done) return;
      done = true;
      soundManager.stopVo();
      window.removeEventListener('keydown', onKey, true);
      layer.remove();
      resolve();
    };

    const defeatVo = getTrainerQuoteVoClip(opts.trainer.id, 'defeat');
    if (defeatVo) {
      void soundManager.playVo(defeatVo);
    }

    const onKey = (e: KeyboardEvent) => {
      if (performance.now() < readyAt) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        soundManager.playSfx('ui_click');
        finish();
      }
    };
    window.addEventListener('keydown', onKey, true);

    layer.innerHTML = `
      <div class="gk-cin-taunt-wrap">
        <div class="gk-cin-taunt-box" style="flex-direction:row-reverse;">
          <div class="gk-cin-portrait-frame" style="border-color:${opts.trainer.accentColor};">
            <img src="${escapeHtml(resolveTrainerLpcPortrait(opts.trainer))}" alt="${escapeHtml(opts.trainer.name)}" onerror="this.onerror=null;this.src='${escapeHtml(opts.trainer.portraitAsset)}';" />
          </div>
          <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:10px;font-weight:900;letter-spacing:0.1em;padding:2px 8px;border-radius:4px;background:#163d28;border:1px solid #6ef29e;color:#c9ffe0;">DEFEATED!</span>
              <strong style="font-size:18px;color:#fff6dd;">${escapeHtml(opts.trainer.name)}</strong>
              <span style="font-size:12px;color:#a9bdd4;">· ${escapeHtml(opts.trainer.title)}</span>
            </div>
            <div style="font-size:15px;line-height:1.5;color:#f7f1e1;">"${escapeHtml(opts.trainer.defeatQuote)}"</div>
            <div style="display:flex;justify-content:flex-end;">
              <span class="gk-cin-cursor">${opts.isScribeBoss ? 'RECEIVE GYM SEAL [SPACE ▸]' : 'CONTINUE [SPACE ▸]'}</span>
            </div>
          </div>
        </div>
      </div>
    `;
    layer.addEventListener('pointerdown', () => {
      if (performance.now() >= readyAt) {
        soundManager.playSfx('ui_click');
        finish();
      }
    });
    root.appendChild(layer);
  });

  if (!opts.isScribeBoss) return;

  // Beat 2: Tactile Embossed Gym Seal Stamp Ceremony + Winning Squad Showcase
  soundManager.playSfx('seal_stamp_clink', { gain: 0.95 });

  await new Promise<void>((resolve) => {
    const root = getOverlayRoot();
    const layer = document.createElement('div');
    layer.className = 'gk-cin-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', `${opts.trainer.sealName ?? 'Gym Seal'} Earned`);

    let done = false;
    const readyAt = performance.now() + SKIP_GUARD_MS + 180;

    const finish = () => {
      if (done) return;
      done = true;
      window.removeEventListener('keydown', onKey, true);
      layer.remove();
      resolve();
    };

    const onKey = (e: KeyboardEvent) => {
      if (performance.now() < readyAt) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        soundManager.playSfx('ui_click');
        finish();
      }
    };
    window.addEventListener('keydown', onKey, true);

    const sealTitle = `${(opts.trainer.sealName ?? 'GYM SEAL').toUpperCase()} EARNED!`;
    const sealAsset = opts.trainer.sealAsset ?? `./assets/seals/${opts.biome}.webp`;
    const heroPresetId = opts.playerPresetId || 'boy_cobalt';
    const heroLabel = opts.playerName || 'Explorer';
    const heroCardHtml = `
      <div class="gk-cin-squad-mon" style="border-color:#42e88a;background:#f0fff6;">
        <img src="./assets/characters/${encodeURIComponent(heroPresetId)}_portrait.webp" alt="${escapeHtml(heroLabel)}" onerror="this.style.display='none';" />
        <span style="font-size:11px;font-weight:900;color:#154a2d;">★ ${escapeHtml(heroLabel)}</span>
      </div>
    `;
    const squadHtml =
      heroCardHtml +
      opts.squadIds
        .slice(0, 3)
        .map((id) => {
          const def = contentRegistry.getMonster(id);
          return `
          <div class="gk-cin-squad-mon">
            <img src="./assets/icons/${encodeURIComponent(id)}.webp" alt="${escapeHtml(def?.name ?? id)}" onerror="this.style.display='none';" />
            <span style="font-size:11px;font-weight:900;color:#2f2318;">${escapeHtml(def?.name ?? id)}</span>
          </div>
        `;
        })
        .join('');

    layer.innerHTML = `
      <div class="gk-cin-ceremony-backdrop">
        <div class="gk-cin-ceremony-card">
          <div style="width:min(450px,88vw);height:68px;background:url('./assets/ui/ribbon_banner.webp') center/100% 100% no-repeat;display:flex;align-items:center;justify-content:center;padding:0 28px 10px;margin-top:-12px;filter:drop-shadow(0 6px 10px rgba(8,12,18,0.45));box-sizing:border-box;">
            <span style="font-size:clamp(12px,3.6vw,15px);font-weight:900;letter-spacing:0.05em;color:#ffe999;text-shadow:0 2px 0 #173634;white-space:nowrap;">${escapeHtml(sealTitle)}</span>
          </div>

          <div style="display:flex;align-items:center;gap:14px;justify-content:center;flex-wrap:wrap;">
            <img class="gk-cin-seal-badge" src="${escapeHtml(sealAsset)}" alt="${escapeHtml(sealTitle)}" onerror="this.style.display='none';" />
            <div style="display:flex;flex-direction:column;gap:5px;max-width:390px;">
              <div style="font-size:12px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:#8a5512;">
                ★ HALL OF SCRIBES · ${escapeHtml(opts.trainer.sealGlyph ?? 'SEAL')}
              </div>
              <div style="font-size:14px;font-weight:800;color:#2f2318;">
                ${escapeHtml(opts.unlockedPerkText ?? 'Next Biome Route & Sanctuary Shortcut Unlocked!')}
              </div>
              <div class="gk-mono" style="font-size:12px;font-weight:800;color:#543d27;display:flex;gap:10px;flex-wrap:wrap;margin-top:2px;">
                <span>⚡ Peak ${Math.round(opts.peakWpm)} WPM</span>
                <span>🎯 ${Math.round(opts.accuracyPct)}% Acc</span>
                <span>🛡 ${opts.parriesLanded} Parries</span>
              </div>
            </div>
          </div>

          <div style="font-size:10.5px;font-weight:900;letter-spacing:0.1em;text-transform:uppercase;color:#6c4f31;">
            WINNING SQUAD SHOWCASE
          </div>
          <div class="gk-cin-squad-row">${squadHtml}</div>

          <button class="gk-toybox-spacebar" data-action="seal-continue" style="margin-top:4px;">
            <span>CONTINUE</span>
            <span class="gk-toybox-space-cap">TAP / SPACE</span>
          </button>
        </div>
      </div>
    `;
    layer.querySelector('[data-action="seal-continue"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() >= readyAt) {
        soundManager.playSfx('ui_click');
        finish();
      }
    });
    layer.querySelector('.gk-cin-ceremony-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget && performance.now() >= readyAt) {
        soundManager.playSfx('ui_click');
        finish();
      }
    });
    root.appendChild(layer);
  });
}
