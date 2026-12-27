/**
 * Dedicated Monster, Move & Skill Inspector Modal
 *
 * Accessible from Pause Menu -> Party & Box (every Party & Reserve Box monster)
 * so players can inspect full computed stats, 4-pose sprite animation, Innate Ability,
 * Unique Signature Skill, Equipped Moves (with detailed `?` move breakdown), Full
 * Learnable Move List, Passive Traits, and Evolution progress!
 */

import type {
  ElementType,
  MoveDefinition,
  PartyMonster,
  PassiveTraitDef,
  PlayerSaveData,
} from '../types';
import { contentRegistry } from '../data/registry';
import { computeMonsterStats, xpForNextLevel } from '../combat/formulas';
import {
  explainMoveFlags,
  formatAbilityTriggerLabel,
  getMoveDisplayName,
} from '../combat/abilityEngine';
import {
  buildEvolutionFamilyGraph,
  deriveDexMetadata,
  resolveEvolutionTarget,
} from '../data/evolutionCatalog';
import { getPristineIconDataUrl } from '../art/pristineRemapper';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';
import { getLearnableMovesForMonster, openMoveLoadoutModal } from './MoveLoadoutModal';

type PoseKey = 'idle' | 'attack' | 'hit' | 'happy';
const POSE_COORDS: Record<PoseKey, { sx: number; sy: number; label: string }> = {
  idle: { sx: 2, sy: 2, label: 'Idle' },
  attack: { sx: 70, sy: 2, label: 'Attack' },
  hit: { sx: 2, sy: 70, label: 'Hit' },
  happy: { sx: 70, sy: 70, label: 'Happy' },
};

const EL_STYLE: Record<ElementType | 'Universal' | 'Neutral', { bg: string; border: string; text: string }> = {
  Ember: { bg: '#5c2112', border: '#ff7b3b', text: '#ffd3b6' },
  Tide: { bg: '#123659', border: '#48b3ff', text: '#c2ecff' },
  Volt: { bg: '#54400b', border: '#ffd43b', text: '#fff3b8' },
  Terra: { bg: '#1b421d', border: '#65c957', text: '#cbf5c2' },
  Gloom: { bg: '#2f1d59', border: '#a78bfa', text: '#e3d8ff' },
  Universal: { bg: '#253549', border: '#8cb3d9', text: '#e5f0ff' },
  Neutral: { bg: '#253549', border: '#8cb3d9', text: '#e5f0ff' },
};

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface OpenMonsterInspectorOptions {
  save: PlayerSaveData;
  monster: PartyMonster;
  location: 'party' | 'box';
  partyIndex?: number;
  initialMoveId?: string;
  onSaveChanged?: () => void;
  onClose: () => void;
}

export function openMonsterInspectorModal(opts: OpenMonsterInspectorOptions): OverlayHandle {
  ensureOverlayStyles();
  const root = document.getElementById('hud-overlay-root') ?? document.body;
  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.style.zIndex = '80';
  backdrop.style.background = 'rgba(8, 12, 18, 0.9)';
  backdrop.style.animation = 'none';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Monster Skills and Moves Inspector');

  const mon = opts.monster;
  let activePose: PoseKey = 'idle';
  let moveTab: 'equipped' | 'learnable' = 'equipped';
  let selectedMoveId: string = opts.initialMoveId ?? mon.moves[0] ?? 'emb_01';
  let closed = false;
  let drawToken = 0;

  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    backdrop.remove();
    opts.onClose();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);

  const drawSprite = (canvas: HTMLCanvasElement, monsterId: string, pose: PoseKey, pristine: boolean) => {
    const def = contentRegistry.getMonster(monsterId);
    if (!def) return;
    const token = ++drawToken;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (pristine) {
      void getPristineIconDataUrl(def).then((dataUrl) => {
        if (closed || token !== drawToken || !dataUrl) return;
        const img = new Image();
        img.onload = () => {
          if (closed || token !== drawToken) return;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, 8, 8, canvas.width - 16, canvas.height - 16);
        };
        img.src = dataUrl;
      });
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (closed || token !== drawToken) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      const c = POSE_COORDS[pose];
      if (img.width >= 134 && img.height >= 134) {
        ctx.drawImage(img, c.sx, c.sy, 64, 64, 8, 8, canvas.width - 16, canvas.height - 16);
      } else {
        ctx.drawImage(img, 8, 8, canvas.width - 16, canvas.height - 16);
      }
    };
    img.src = def.spriteUrl || `./assets/monsters/${encodeURIComponent(def.id)}.webp`;
  };

  const renderMoveDetailBox = (mv: MoveDefinition | undefined): string => {
    if (!mv) return '';
    const def = contentRegistry.getMonster(mon.monsterId);
    const sig = def?.signatureSkill;
    const isSig = Boolean(sig && sig.moveId === mv.id);
    const stkId = mon.stickerByMoveId?.[mv.id];
    const stk = stkId ? contentRegistry.getSticker(stkId) : undefined;
    const theme = EL_STYLE[mv.element] ?? EL_STYLE.Universal;
    const flags = explainMoveFlags(mv);
    const totalPwr = mv.power > 0 ? mv.power + (isSig ? sig!.bonusPower : 0) + (stk?.bonusPower ?? 0) : 0;

    return `
      <div style="background:#101824;border:2px solid ${isSig ? '#ffd866' : theme.border};border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="font-size:15px;color:#fff7e0;">${isSig ? '★ ' : ''}${esc(getMoveDisplayName(mv))}</strong>
            <span class="gk-mono" style="padding:1px 7px;border-radius:4px;background:#172638;border:1px solid #46f092;color:#7effb5;font-size:11px;font-weight:800;">"${esc(mv.word)}"</span>
            <span style="padding:1px 7px;border-radius:4px;font-size:10px;font-weight:900;background:${theme.bg};border:1px solid ${theme.border};color:${theme.text};">${esc(mv.element.toUpperCase())}</span>
            <span style="padding:1px 7px;border-radius:4px;font-size:10px;font-weight:800;background:#1f2c3d;border:1px solid #4e6682;color:#cfe3f7;">${esc(mv.slot)} · ${esc(mv.tier)}</span>
          </div>
          <span class="gk-mono" style="font-size:11.5px;font-weight:900;color:#ffe27a;">
            ${totalPwr > 0 ? `PWR ${totalPwr}${isSig ? ` (+${sig!.bonusPower})` : ''}` : 'SUPPORT'} · FLOW +${Math.round(mv.flowGain * 100)}%
          </span>
        </div>
        <div style="font-size:12.5px;color:#e4eef9;line-height:1.45;">${esc(mv.description)}</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">
          <span class="gk-tag-chip" style="border-color:#63d8ff;color:#ccf4ff;">✨ VFX: ${esc(mv.vfxLabel || `${mv.element} Impact`)}</span>
          ${mv.status !== 'None' ? `<span class="gk-tag-chip" style="border-color:#c28eff;color:#eedbff;">Status: ${esc(mv.status)}</span>` : ''}
          ${flags.map((f) => `<span class="gk-tag-chip">✦ ${esc(f)}</span>`).join('')}
        </div>
        ${
          isSig && sig
            ? `<div style="background:rgba(115,76,12,0.42);border:1px solid #ffd866;border-radius:6px;padding:6px 9px;font-size:11.5px;color:#fff4c9;">
                 <strong>${esc(sig.vfxCallout)}</strong> — ${esc(sig.description)}
               </div>`
            : ''
        }
        ${
          stk
            ? `<div style="font-size:11px;color:#ffb8d9;font-weight:800;">✦ Sticker: ${esc(stk.name)} (${esc(stk.description)})</div>`
            : ''
        }
      </div>
    `;
  };

  const render = () => {
    const def = contentRegistry.getMonster(mon.monsterId);
    if (!def) {
      close();
      return;
    }
    const meta = deriveDexMetadata(def);
    const stats = computeMonsterStats(def.baseStats, mon.level, mon.pristineBond);
    const xpNeed = xpForNextLevel(mon.level);
    const xpRatio = Math.min(1, mon.xp / Math.max(1, xpNeed));
    const hpRatio = mon.maxHp > 0 ? Math.max(0, Math.min(1, mon.currentHp / mon.maxHp)) : 0;
    const theme = EL_STYLE[def.element] ?? EL_STYLE.Ember;

    const equippedMoves = contentRegistry.getMovesForMonster(mon.monsterId, mon.moves);
    const learnableMoves = getLearnableMovesForMonster(mon);
    const visibleMoves = moveTab === 'equipped' ? equippedMoves : learnableMoves;
    const selectedMove =
      contentRegistry.getMove(selectedMoveId) ?? visibleMoves[0] ?? equippedMoves[0];
    if (selectedMove) selectedMoveId = selectedMove.id;

    const ab = def.ability;
    const sig = def.signatureSkill;
    const traits = (mon.traitIds ?? [])
      .map((id) => contentRegistry.getTrait(id))
      .filter((t): t is PassiveTraitDef => Boolean(t));
    if (mon.pristineBond && def.pristineTrait) {
      const pt = contentRegistry.getTrait(def.pristineTrait);
      if (pt && !traits.some((t) => t.id === pt.id)) traits.push(pt);
    }

    const evoGraph = buildEvolutionFamilyGraph(def.id, contentRegistry.listMonsters());
    const readyEvo = resolveEvolutionTarget(mon, def);

    const statRows: Array<[string, number, number, string]> = [
      ['HP', mon.maxHp, 180, '#46e88a'],
      ['ATK', stats.atk, 140, '#ff8652'],
      ['DEF', stats.def, 140, '#5ec2ff'],
      ['SPD', stats.spd, 140, '#ffe052'],
    ];

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="max-width:960px;max-height:min(710px,94vh);">
        <div class="gk-modal-header">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <h2 class="gk-modal-title">🔍 ${esc((mon.nickname ?? def.name).toUpperCase())} · SKILLS &amp; MOVES</h2>
            <span style="padding:2px 9px;border-radius:5px;font-size:11px;font-weight:900;background:${theme.bg};border:1.5px solid ${theme.border};color:${theme.text};">${esc(def.element.toUpperCase())}</span>
            <span class="gk-mono" style="font-size:12px;font-weight:800;color:#ffe699;">Lv.${mon.level} · #${String(def.dexNumber).padStart(3, '0')} · "${esc(def.glyph)}"</span>
            ${mon.pristineBond ? '<span class="gk-pristine-star">★ PRISTINE (+5% SPD)</span>' : ''}
          </div>
          <div style="display:flex;gap:6px;">
            ${
              opts.location === 'party' && opts.partyIndex !== undefined
                ? `<button type="button" class="gk-btn gk-btn-sm gk-btn-amber" data-action="customize">⚔ Customize Moves</button>`
                : ''
            }
            <button type="button" class="gk-btn gk-btn-sm" data-action="close">[ESC] Close</button>
          </div>
        </div>

        <div class="gk-modal-body" style="display:grid;grid-template-columns:255px 1fr;gap:14px;align-items:start;">
          <!-- LEFT COLUMN: SPRITE, VITALS & STATS -->
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="background:radial-gradient(circle at 50% 42%, #29425c 0%, #142030 70%, #0d1520 100%);border:2px solid ${mon.pristineBond ? '#ffe26b' : '#c59852'};border-radius:10px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:7px;">
              <canvas width="136" height="136" data-role="insp-canvas" style="width:136px;height:136px;image-rendering:pixelated;"></canvas>
              <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;">
                ${(['idle', 'attack', 'hit', 'happy'] as const)
                  .map(
                    (p) =>
                      `<button type="button" class="gk-btn gk-btn-sm ${activePose === p ? 'gk-btn-primary' : ''}" data-pose="${p}" style="padding:2px 6px;font-size:10px;">${POSE_COORDS[p].label}</button>`
                  )
                  .join('')}
              </div>
              <button type="button" class="gk-btn gk-btn-sm gk-btn-amber" data-action="cry" style="width:100%;">🔊 Play Cry</button>
            </div>

            <div style="background:#141e2b;border:1.5px solid #3c5068;border-radius:8px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:11px;font-weight:900;color:#f0c259;letter-spacing:0.06em;">VITALS &amp; STATS</div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px;">
                  <span style="color:#9eb5cf;">HP</span>
                  <span class="gk-mono" style="font-weight:800;">${mon.currentHp} / ${mon.maxHp}</span>
                </div>
                <div class="gk-hp-track"><div class="gk-hp-fill" style="width:${Math.round(hpRatio * 100)}%;background:${hpRatio > 0.5 ? '#42c95c' : hpRatio > 0.25 ? '#f7b538' : '#e54b4b'};"></div></div>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;">
                  <span style="color:#9eb5cf;">XP to Lv.${Math.min(50, mon.level + 1)}</span>
                  <span class="gk-mono">${mon.xp} / ${xpNeed}</span>
                </div>
                <div class="gk-hp-track" style="height:6px;"><div class="gk-hp-fill" style="width:${Math.round(xpRatio * 100)}%;background:#59c9ff;"></div></div>
              </div>
              ${statRows
                .map(
                  ([lbl, val, cap, col]) => `
                  <div class="gk-stat-row" style="font-size:11.5px;">
                    <span class="gk-mono" style="color:#a3b9d1;font-weight:800;">${lbl}</span>
                    <div class="gk-stat-bar-bg"><div class="gk-stat-bar-fill" style="width:${Math.min(100, Math.round((val / cap) * 100))}%;background:${col};"></div></div>
                    <span class="gk-mono" style="text-align:right;font-weight:900;">${val}</span>
                  </div>
                `
                )
                .join('')}
              <div style="font-size:10.5px;color:#95adc7;margin-top:2px;">
                ${esc(meta.category)} · Poise ${def.poisePips}◆${readyEvo ? ' · <strong style="color:#ffe066;">✦ READY TO EVOLVE!</strong>' : evoGraph.hasEvolution ? ` · Stage ${def.stage}` : ' · Standalone'}
              </div>
            </div>
          </div>

          <!-- RIGHT COLUMN: UNIQUE ABILITY, SIGNATURE SKILL & MOVE INSPECTOR -->
          <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
            ${
              ab
                ? `<div style="background:linear-gradient(135deg, #173345 0%, #152130 100%);border:2px solid #59c9ff;border-radius:9px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;">
                     <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                       <strong style="font-size:13.5px;color:#8ae8ff;">⚡ UNIQUE ABILITY · ${esc(ab.name)}</strong>
                       <span class="gk-tag-chip" style="border-color:#59c9ff;color:#d6f7ff;">Trigger: ${esc(formatAbilityTriggerLabel(ab.trigger))}</span>
                     </div>
                     <div style="font-size:12.5px;color:#edf7ff;font-weight:700;">${esc(ab.summary)}</div>
                     <div style="font-size:11px;color:#9fc2db;font-style:italic;">${esc(ab.lore)}</div>
                   </div>`
                : ''
            }

            ${
              sig
                ? `<div style="background:linear-gradient(135deg, #422d10 0%, #1b2434 100%);border:2px solid #ffd866;border-radius:9px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;">
                     <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                       <strong style="font-size:13.5px;color:#ffe680;">★ SIGNATURE SKILL · ${esc(sig.name)}</strong>
                       <span class="gk-tag-chip" style="border-color:#ffd866;color:#fff4c2;">✨ VFX: ${esc(sig.vfxPattern.replace(/_/g, ' '))} · +${sig.bonusPower} PWR</span>
                     </div>
                     <div style="font-size:12.5px;color:#fff7e3;font-weight:700;">${esc(sig.description)}</div>
                   </div>`
                : ''
            }

            <!-- MOVE LIST TABS + CLICKABLE MOVE CARDS -->
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;">
                <button type="button" class="gk-tab-btn ${moveTab === 'equipped' ? 'active' : ''}" data-mtab="equipped">Equipped Moves (${equippedMoves.length})</button>
                <button type="button" class="gk-tab-btn ${moveTab === 'learnable' ? 'active' : ''}" data-mtab="learnable">Full Learnable List (${learnableMoves.length})</button>
              </div>
              <span style="font-size:11px;color:#93abc7;">Click any move to inspect full power, effects &amp; VFX</span>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:6px;max-height:170px;overflow-y:auto;padding-right:3px;">
              ${visibleMoves
                .map((mv) => {
                  const sel = mv.id === selectedMoveId;
                  const isSig = Boolean(sig && sig.moveId === mv.id);
                  const isEq = mon.moves.includes(mv.id);
                  return `
                    <button
                      type="button"
                      data-select-move="${esc(mv.id)}"
                      style="text-align:left;padding:7px 9px;border-radius:6px;cursor:pointer;border:1.5px solid ${sel ? '#3cf08c' : isSig ? '#ffd866' : '#3b4f66'};background:${sel ? '#17382e' : '#15202e'};color:#f5efe0;display:flex;flex-direction:column;gap:2px;"
                    >
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                        <strong style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${isSig ? '★ ' : ''}${esc(getMoveDisplayName(mv))}</strong>
                        <span class="gk-mono" style="font-size:10px;color:#ffd866;flex-shrink:0;">${mv.power || 'Buff'}</span>
                      </div>
                      <div style="font-size:10px;color:#9cb5cf;display:flex;justify-content:space-between;gap:4px;">
                        <span>${esc(mv.element)} · ${esc(mv.slot)}</span>
                        ${moveTab === 'learnable' && isEq ? '<span style="color:#7effb2;font-weight:800;">EQUIPPED</span>' : ''}
                      </div>
                    </button>
                  `;
                })
                .join('')}
            </div>

            ${renderMoveDetailBox(selectedMove)}

            ${
              traits.length > 0
                ? `<div style="background:#141e2b;border:1px solid #394d66;border-radius:7px;padding:7px 10px;">
                     <div style="font-size:10.5px;font-weight:900;color:#82e8b0;margin-bottom:4px;">PASSIVE TRAITS (${traits.length})</div>
                     <div style="display:flex;flex-direction:column;gap:4px;">
                       ${traits
                         .map(
                           (t) =>
                             `<div style="font-size:11.5px;"><strong style="color:#d6ffe7;">✦ ${esc(t.name)}</strong> — <span style="color:#b8cde3;">${esc(t.description)}</span></div>`
                         )
                         .join('')}
                     </div>
                   </div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;

    const canvas = backdrop.querySelector<HTMLCanvasElement>('[data-role="insp-canvas"]');
    if (canvas) drawSprite(canvas, mon.monsterId, activePose, mon.pristineBond);

    backdrop.querySelector('[data-action="close"]')?.addEventListener('click', close);
    backdrop.querySelector('[data-action="cry"]')?.addEventListener('click', () => {
      soundManager.playCry(def.id, def.cryUrl);
    });
    backdrop.querySelector('[data-action="customize"]')?.addEventListener('click', () => {
      if (opts.location !== 'party' || opts.partyIndex === undefined) return;
      soundManager.playSfx('ui_click');
      openMoveLoadoutModal({
        save: opts.save,
        partyIndex: opts.partyIndex,
        onChanged: () => {
          opts.onSaveChanged?.();
        },
        onClose: () => {
          if (!closed) render();
        },
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-pose]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activePose = (btn.dataset.pose as PoseKey) ?? 'idle';
        soundManager.playSfx('ui_click', { gain: 0.5 });
        render();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-mtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        moveTab = btn.dataset.mtab === 'learnable' ? 'learnable' : 'equipped';
        soundManager.playSfx('ui_click', { gain: 0.5 });
        render();
      });
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-select-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.selectMove) {
          selectedMoveId = btn.dataset.selectMove;
          soundManager.playSfx('ui_click', { gain: 0.5 });
          render();
        }
      });
    });
  };

  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) close();
  });

  root.appendChild(backdrop);
  render();
  return { close };
}
