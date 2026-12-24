/**
 * Pokémon-Style Glyphkin Evolution Mini Cutscene
 *
 * Plays an interactive 3-stage transformation celebration whenever a Glyphkin evolves:
 *   1. Anticipation ("What?! Ashkit is evolving!") with pre-evo cry & glowing rune pedestal
 *   2. Metamorphosis: accelerating white-gold silhouette morph flashes & swirling energy ring
 *   3. Grand Reveal ("Congratulations! Your Ashkit evolved into Candling!") with new cry,
 *      capture fanfare, Before -> After Stat Growth table, and newly learned moves!
 */

import type { BattleEvolutionRecord, ElementType } from '../types';
import { contentRegistry } from '../data/registry';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles } from './Overlays';

const STYLE_ID = 'gk-evo-cutscene-css';

const ELEMENT_GLOW: Record<ElementType, string> = {
  Ember: '#ff8a3d',
  Tide: '#48b3ff',
  Volt: '#ffe04d',
  Terra: '#65e073',
  Gloom: '#b388ff',
};

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ensureEvoStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes gkEvoSpin {
      from { transform: translate(-50%, -50%) rotate(0deg); }
      to { transform: translate(-50%, -50%) rotate(360deg); }
    }
    @keyframes gkEvoBurst {
      0% { transform: translate(-50%, -50%) scale(0.25); opacity: 0.95; }
      100% { transform: translate(-50%, -50%) scale(2.8); opacity: 0; }
    }
    @keyframes gkEvoBounce {
      0%, 100% { transform: translateY(0) scale(1); }
      50% { transform: translateY(-9px) scale(1.06); }
    }
    .gk-evo-shell {
      width: min(640px, 95vw);
      padding: 18px 20px 18px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      color: #f5efe0;
      text-align: center;
      position: relative;
      overflow: hidden;
    }
    .gk-evo-stage {
      width: 100%;
      height: 220px;
      border-radius: 10px;
      background: radial-gradient(circle at 50% 54%, #253b54 0%, #131f2e 65%, #0c131d 100%);
      border: 2.5px solid #e6be6c;
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: inset 0 0 0 2px #0d141e;
    }
    .gk-evo-ring {
      position: absolute;
      left: 50%;
      top: 52%;
      width: 170px;
      height: 170px;
      border-radius: 999px;
      border: 3px dashed rgba(255, 224, 110, 0.55);
      animation: gkEvoSpin 9s linear infinite;
      pointer-events: none;
    }
    .gk-evo-ring.fast {
      border-color: #ffffff;
      animation-duration: 1.4s;
      box-shadow: 0 0 24px rgba(255, 240, 150, 0.7);
    }
    .gk-evo-flash-burst {
      position: absolute;
      left: 50%;
      top: 52%;
      width: 140px;
      height: 140px;
      border-radius: 999px;
      background: radial-gradient(circle, #ffffff 0%, #ffe680 48%, rgba(255,224,102,0) 75%);
      pointer-events: none;
      opacity: 0;
    }
    .gk-evo-flash-burst.active {
      animation: gkEvoBurst 680ms cubic-bezier(0.18, 0.85, 0.25, 1) forwards;
    }
    .gk-evo-sprite {
      width: 136px;
      height: 136px;
      image-rendering: pixelated;
      object-fit: contain;
      position: relative;
      z-index: 4;
      transition: filter 120ms ease, transform 140ms ease;
    }
    .gk-evo-sprite.glow-white {
      filter: brightness(0) invert(1) drop-shadow(0 0 18px #fff5b8);
      transform: scale(1.12);
    }
    .gk-evo-sprite.revealed {
      animation: gkEvoBounce 1.15s ease-in-out infinite;
      filter: drop-shadow(0 0 16px rgba(255, 224, 110, 0.55));
    }
    .gk-evo-headline {
      font-size: 19px;
      font-weight: 900;
      letter-spacing: 0.04em;
      color: #ffe89e;
      text-shadow: 0 2px 0 #0d141d;
      min-height: 28px;
    }
    .gk-evo-stats-grid {
      width: 100%;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 7px;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 280ms ease, transform 280ms ease;
    }
    .gk-evo-stats-grid.visible {
      opacity: 1;
      transform: translateY(0);
    }
    .gk-evo-stat-card {
      background: #121b26;
      border: 1.5px solid #3c516b;
      border-radius: 7px;
      padding: 7px 6px;
    }
    .gk-evo-stat-lbl {
      font-size: 9.5px;
      font-weight: 800;
      color: #93abc7;
      letter-spacing: 0.06em;
    }
    .gk-evo-stat-val {
      font-family: var(--gk-font-mono, monospace);
      font-size: 13px;
      font-weight: 900;
      color: #fff6e0;
      margin-top: 2px;
    }
    .gk-evo-stat-delta {
      font-family: var(--gk-font-mono, monospace);
      font-size: 11px;
      font-weight: 900;
      color: #63f599;
    }
  `;
  document.head.appendChild(style);
}

/**
 * Plays a single Pokémon-style Evolution Mini Cutscene and resolves when the player continues.
 */
export function playEvolutionCutscene(record: BattleEvolutionRecord): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  ensureEvoStyles();

  const fromDef = contentRegistry.getMonster(record.fromId);
  const toDef = contentRegistry.getMonster(record.toId);
  const fromName = fromDef?.name ?? record.fromId;
  const toName = toDef?.name ?? record.toId;
  const fromIcon = fromDef?.iconUrl || `./assets/icons/${encodeURIComponent(record.fromId)}.webp`;
  const toIcon = toDef?.iconUrl || `./assets/icons/${encodeURIComponent(record.toId)}.webp`;
  const glowHex = ELEMENT_GLOW[toDef?.element ?? 'Volt'] ?? '#ffe066';

  const learnedMoveChips = record.learnedMoves
    .map((id) => contentRegistry.getMove(id)?.word ?? id)
    .map((nm) => `<span class="gk-move-chip" style="border-color:#59d98c;color:#c9ffe1;">+ ${esc(nm)}</span>`)
    .join(' ');

  return new Promise((resolve) => {
    const root = document.getElementById('hud-overlay-root') ?? document.body;
    const backdrop = document.createElement('div');
    backdrop.className = 'gk-modal-backdrop gk-interactive';
    backdrop.style.zIndex = '85';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', `${fromName} evolving into ${toName}`);

    const statPairs: Array<[string, number, number]> = [
      ['HP', record.oldStats.maxHp, record.newStats.maxHp],
      ['ATK', record.oldStats.atk, record.newStats.atk],
      ['DEF', record.oldStats.def, record.newStats.def],
      ['SPD', record.oldStats.spd, record.newStats.spd],
    ];

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-compact gk-evo-shell">
        <div style="font-size:11px;font-weight:900;letter-spacing:0.12em;color:${glowHex};text-transform:uppercase;">
          ${record.isSplit ? '★ MASTER SPLIT EVOLUTION ★' : '✦ GLYPHKIN EVOLUTION ✦'}
        </div>
        <div class="gk-evo-headline" data-role="evo-headline">What?! ${esc(fromName)} is evolving!</div>

        <div class="gk-evo-stage">
          <div class="gk-evo-ring" data-role="evo-ring" style="border-color:${glowHex};"></div>
          <div class="gk-evo-flash-burst" data-role="evo-burst"></div>
          <img class="gk-evo-sprite" data-role="evo-img" src="${esc(fromIcon)}" alt="${esc(fromName)}" />
        </div>

        <div class="gk-evo-stats-grid" data-role="evo-stats">
          ${statPairs
            .map(([lbl, prev, next]) => {
              const delta = next - prev;
              return `
                <div class="gk-evo-stat-card">
                  <div class="gk-evo-stat-lbl">${lbl}</div>
                  <div class="gk-evo-stat-val">${prev} → ${next}</div>
                  <div class="gk-evo-stat-delta">${delta >= 0 ? `+${delta}` : delta}</div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div data-role="evo-moves" style="display:none;flex-direction:column;gap:5px;align-items:center;">
          ${
            learnedMoveChips
              ? `<div style="font-size:10px;font-weight:800;color:#95adc7;text-transform:uppercase;letter-spacing:0.06em;">New Moves Mastered</div>
                 <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center;">${learnedMoveChips}</div>`
              : ''
          }
          <div style="font-size:11.5px;color:#b7cde3;">
            ${esc(toName)} (Lv.${record.level}) has been registered in your Illustrated Lexidex!
          </div>
        </div>

        <button type="button" class="gk-btn gk-btn-primary" data-role="evo-btn" style="min-width:220px;">
          Skip Animation [SPACE]
        </button>
      </div>
    `;

    const headlineEl = backdrop.querySelector<HTMLElement>('[data-role="evo-headline"]')!;
    const ringEl = backdrop.querySelector<HTMLElement>('[data-role="evo-ring"]')!;
    const burstEl = backdrop.querySelector<HTMLElement>('[data-role="evo-burst"]')!;
    const imgEl = backdrop.querySelector<HTMLImageElement>('[data-role="evo-img"]')!;
    const statsEl = backdrop.querySelector<HTMLElement>('[data-role="evo-stats"]')!;
    const movesEl = backdrop.querySelector<HTMLElement>('[data-role="evo-moves"]')!;
    const btnEl = backdrop.querySelector<HTMLButtonElement>('[data-role="evo-btn"]')!;

    let revealed = false;
    let closed = false;
    const timers: number[] = [];

    const clearTimers = () => {
      for (const t of timers) window.clearTimeout(t);
      timers.length = 0;
    };

    const finish = () => {
      if (closed) return;
      closed = true;
      clearTimers();
      window.removeEventListener('keydown', onKeyDown, true);
      backdrop.remove();
      resolve();
    };

    const triggerReveal = () => {
      if (revealed || closed) return;
      revealed = true;
      clearTimers();
      ringEl.classList.remove('fast');
      imgEl.classList.remove('glow-white');
      imgEl.src = toIcon;
      imgEl.alt = toName;
      imgEl.classList.add('revealed');
      burstEl.classList.add('active');
      headlineEl.textContent = `Congratulations! ${fromName} evolved into ${toName}!`;
      statsEl.classList.add('visible');
      movesEl.style.display = 'flex';
      btnEl.textContent = 'Continue [SPACE / ENTER]';
      soundManager.playCaptureFanfare();
      if (toDef) {
        timers.push(window.setTimeout(() => {
          if (!closed) soundManager.playCry(toDef.id, toDef.cryUrl);
        }, 320));
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (!revealed) triggerReveal();
        else finish();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    btnEl.addEventListener('click', () => {
      if (!revealed) triggerReveal();
      else finish();
    });

    root.appendChild(backdrop);

    // Phase 1: Play pre-evolution cry & begin glowing cadence
    if (fromDef) soundManager.playCry(fromDef.id, fromDef.cryUrl);

    // Phase 2: Accelerating silhouette morph sequence
    const morphOffsets = [650, 1020, 1340, 1610, 1830, 2010, 2150, 2270, 2370];
    morphOffsets.forEach((ms, stepIdx) => {
      timers.push(
        window.setTimeout(() => {
          if (revealed || closed) return;
          if (stepIdx === 0) {
            ringEl.classList.add('fast');
            imgEl.classList.add('glow-white');
          }
          const showNew = stepIdx % 2 === 1;
          imgEl.src = showNew ? toIcon : fromIcon;
          imgEl.style.transform = showNew ? 'scale(1.18)' : 'scale(0.95)';
          soundManager.playBindingPulse(stepIdx % 3);
        }, ms)
      );
    });

    // Phase 3: Grand Reveal!
    timers.push(window.setTimeout(triggerReveal, 2560));
  });
}

/**
 * Sequentially plays Evolution Mini Cutscenes for every evolving Glyphkin in a party.
 */
export async function playEvolutionSequence(
  records: readonly BattleEvolutionRecord[]
): Promise<void> {
  for (const rec of records) {
    await playEvolutionCutscene(rec);
  }
}
