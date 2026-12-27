/**
 * Interactive Boy / Girl LPC Trainer Picker & In-Game Traveler's Mirror Wardrobe
 *
 * - Matte dark-slate + brass-riveted HUD style (zero CSS backdrop-filter blur)
 * - Live animated LPC sprite canvas preview (walk / prism_throw / victory_emote)
 * - 3 Boy Trainer presets + 3 Girl Trainer presets with swatch pills, 1-6 quick-select,
 *   A/D / Arrow navigation, and optional Explorer nickname input.
 * - Traveler's Mirror modal allows hot-swapping appearance mid-save with IndexedDB persistence.
 */

import type {
  CharacterAnimAction,
  CharacterAppearancePreset,
  PlayerAppearanceState,
  PlayerSaveData,
  TrainerGenderStyle,
} from '../types';
import { CHARACTER_ANIM_CONFIGS, DEFAULT_PLAYER_APPEARANCE } from '../types';
import { contentRegistry } from '../data/registry';
import { saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { ensureOverlayStyles, type OverlayHandle } from './Overlays';

const STYLE_ID = 'gk-trainer-select-css';

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function ensureTrainerSelectStyles(): void {
  ensureOverlayStyles();
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gk-tp-gender-switch {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      padding: 6px;
      border-radius: 10px;
      background: #121a26;
      border: 2px solid #41556e;
      box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.45);
    }
    .gk-tp-gender-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 14px;
      border-radius: 7px;
      border: 2px solid #445872;
      background: linear-gradient(180deg, #223044 0%, #172130 100%);
      color: #c7d6ea;
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      cursor: pointer;
      transition: transform 90ms ease, border-color 120ms ease, background 120ms ease;
    }
    .gk-tp-gender-btn:hover {
      border-color: #e6be6c;
      color: #fff8e6;
    }
    .gk-tp-gender-btn.active.male {
      border-color: #5bc2ff;
      background: linear-gradient(180deg, #1f558f 0%, #14365e 100%);
      color: #ffffff;
      box-shadow: 0 0 0 2px rgba(91, 194, 255, 0.28), 0 3px 0 rgba(10, 14, 20, 0.75);
    }
    .gk-tp-gender-btn.active.female {
      border-color: #ff85a8;
      background: linear-gradient(180deg, #8f2d56 0%, #5c1b37 100%);
      color: #ffffff;
      box-shadow: 0 0 0 2px rgba(255, 133, 168, 0.28), 0 3px 0 rgba(10, 14, 20, 0.75);
    }
    .gk-tp-gender-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    @media (max-width: 720px) {
      .gk-tp-gender-grid { grid-template-columns: 1fr; }
      .gk-tp-card:not(.selected) { display: none; }
    }
    .gk-tp-card {
      background: linear-gradient(180deg, #253347 0%, #182230 100%);
      border: 3px solid #566b85;
      border-radius: 10px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      cursor: pointer;
      color: var(--gk-ivory, #f5efe0);
      box-shadow: inset 0 0 0 2px #10151d, 0 4px 0 rgba(10, 14, 20, 0.78);
      transition: transform 110ms ease, border-color 140ms ease;
    }
    .gk-tp-card:hover {
      transform: translateY(-2px);
      border-color: #e6be6c;
    }
    .gk-tp-card.selected {
      border-color: #36e883;
      background: linear-gradient(180deg, #26414b 0%, #192b34 100%);
      box-shadow: inset 0 0 0 2px #10151d, 0 0 0 2px rgba(54, 232, 131, 0.35), 0 4px 0 rgba(10, 14, 20, 0.85);
    }
    .gk-tp-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .gk-tp-badge {
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 2px 8px;
      border-radius: 999px;
      background: #131b27;
      border: 1px solid #6b819e;
      color: #cfe0f5;
    }
    .gk-tp-card.selected .gk-tp-badge {
      background: #143d29;
      border-color: #42e88a;
      color: #c7ffe0;
    }
    .gk-tp-stage {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding: 10px;
      border-radius: 8px;
      background: linear-gradient(180deg, #3c694b 0%, #2a4d38 58%, #223b2c 100%);
      border: 2px solid #131b24;
      position: relative;
    }
    .gk-tp-canvas {
      width: 96px;
      height: 96px;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
    .gk-tp-portrait {
      width: 78px;
      height: 78px;
      image-rendering: pixelated;
      border-radius: 9px;
      border: 2px solid #e6be6c;
      background: radial-gradient(circle at 50% 60%, #2b425e 0%, #141e2c 100%);
      object-fit: contain;
      padding: 2px 2px 0;
    }
    .gk-tp-swatches {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .gk-tp-swatch {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 9px;
      border-radius: 6px;
      border: 2px solid #485b73;
      background: #161f2c;
      color: #dce6f2;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
    }
    .gk-tp-swatch.active {
      border-color: #ffe072;
      background: #2d3d52;
      color: #fff6cf;
    }
    .gk-tp-swatch-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      border: 1.5px solid #0e131b;
      display: inline-block;
    }
    .gk-tp-duo-stage {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      padding: 10px 16px;
      border-radius: 9px;
      background: linear-gradient(180deg, #4b7d50 0%, #37613d 65%, #27472c 100%);
      border: 2px solid #c99d56;
      box-shadow: inset 0 0 0 2px #11161f;
    }
    .gk-tp-name-input {
      background: #131b26;
      border: 2px solid #596f8a;
      border-radius: 6px;
      padding: 7px 10px;
      color: #fff7e3;
      font-size: 13px;
      font-weight: 800;
      font-family: var(--gk-font-mono, monospace);
      width: 190px;
      outline: none;
    }
    .gk-tp-name-input:focus {
      border-color: #42e88a;
    }
  `;
  document.head.appendChild(style);
}

interface LoadedAtlasData {
  img: HTMLImageElement;
  frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
}

const atlasPreviewCache = new Map<string, Promise<LoadedAtlasData | null>>();

export function loadPreviewAtlas(charId: string): Promise<LoadedAtlasData | null> {
  if (atlasPreviewCache.has(charId)) return atlasPreviewCache.get(charId)!;
  const p = (async (): Promise<LoadedAtlasData | null> => {
    try {
      const [jsonRes, img] = await Promise.all([
        fetch(`./assets/characters/${charId}.json`).then((r) => (r.ok ? r.json() : null)),
        new Promise<HTMLImageElement | null>((resolve) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => resolve(null);
          el.src = `./assets/characters/${charId}.webp`;
        }),
      ]);
      if (!jsonRes?.frames || !img) return null;
      return { img, frames: jsonRes.frames };
    } catch {
      return null;
    }
  })();
  atlasPreviewCache.set(charId, p);
  return p;
}

/**
 * Starts a lightweight rAF animator rendering an LPC character (plus optional partner monster)
 * onto a `<canvas>` element. Returns a `stop()` cleanup handle.
 */
export function startLpcCanvasPreview(opts: {
  canvas: HTMLCanvasElement;
  getCharId: () => string;
  getAction?: () => CharacterAnimAction;
  getPartnerMonsterId?: () => string | null;
}): () => void {
  const ctx = opts.canvas.getContext('2d');
  if (!ctx) return () => undefined;
  ctx.imageSmoothingEnabled = false;

  let stopped = false;
  let rafId = 0;
  let cachedCharId = '';
  let cachedAtlas: LoadedAtlasData | null = null;
  let cachedMonId = '';
  let cachedMonImg: HTMLImageElement | null = null;
  let cachedMonFrame: { x: number; y: number; w: number; h: number } | null = null;

  const ensureLoaded = (charId: string, monId: string | null) => {
    if (charId && charId !== cachedCharId) {
      cachedCharId = charId;
      cachedAtlas = null;
      void loadPreviewAtlas(charId).then((res) => {
        if (!stopped && cachedCharId === charId) cachedAtlas = res;
      });
    }
    if (monId && monId !== cachedMonId) {
      cachedMonId = monId;
      cachedMonImg = null;
      cachedMonFrame = null;
      void Promise.all([
        fetch(`./assets/monsters/${monId}.json`).then((r) => (r.ok ? r.json() : null)),
        new Promise<HTMLImageElement | null>((resolve) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = `./assets/monsters/${monId}.webp`;
        }),
      ]).then(([j, im]) => {
        if (!stopped && cachedMonId === monId && j?.frames?.idle?.frame && im) {
          cachedMonImg = im;
          cachedMonFrame = j.frames.idle.frame;
        }
      });
    }
  };

  const loop = (now: number) => {
    if (stopped) return;
    const charId = opts.getCharId();
    const monId = opts.getPartnerMonsterId ? opts.getPartnerMonsterId() : null;
    ensureLoaded(charId, monId);

    const w = opts.canvas.width;
    const h = opts.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    const action: CharacterAnimAction = opts.getAction ? opts.getAction() : 'walk';
    const cfg = CHARACTER_ANIM_CONFIGS[action] ?? CHARACTER_ANIM_CONFIGS.walk;
    const fIdx = Math.floor((now / 1000) * cfg.fps) % cfg.frameCount;
    const dir = action === 'prism_throw' ? 'right' : 'down';
    const frameKey = `${action}_${dir}_${fIdx}`;

    // Soft ground shadows
    ctx.fillStyle = 'rgba(12, 20, 14, 0.34)';
    if (monId) {
      ctx.beginPath();
      ctx.ellipse(w * 0.34, h - 10, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(w * 0.68, h - 10, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h - 8, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (cachedAtlas) {
      const fr =
        cachedAtlas.frames[frameKey]?.frame ??
        cachedAtlas.frames.idle_down_0?.frame;
      if (fr) {
        const drawSize = monId ? 84 : Math.min(w, h);
        const dx = monId ? Math.round(w * 0.34 - drawSize / 2) : Math.round((w - drawSize) / 2);
        const dy = Math.round(h - drawSize - 2);
        ctx.drawImage(cachedAtlas.img, fr.x, fr.y, fr.w, fr.h, dx, dy, drawSize, drawSize);
      }
    }

    if (monId && cachedMonImg && cachedMonFrame) {
      const mSize = 74;
      const bob = Math.round(Math.sin(now / 260) * 2);
      const mx = Math.round(w * 0.68 - mSize / 2);
      const my = Math.round(h - mSize - 4 + bob);
      ctx.drawImage(
        cachedMonImg,
        cachedMonFrame.x,
        cachedMonFrame.y,
        cachedMonFrame.w,
        cachedMonFrame.h,
        mx,
        my,
        mSize,
        mSize
      );
    }

    rafId = window.requestAnimationFrame(loop);
  };

  rafId = window.requestAnimationFrame(loop);
  return () => {
    stopped = true;
    window.cancelAnimationFrame(rafId);
  };
}

/**
 * In-Game "Traveler's Mirror" Wardrobe Modal (accessible inside Scribe Dojo / Sanctuary).
 * Hot-swaps between Boy & Girl LPC Trainer presets and saves immediately to IndexedDB.
 */
export function openTravelersMirrorModal(opts: {
  save: PlayerSaveData;
  onClose: (updated: PlayerAppearanceState) => void;
}): OverlayHandle {
  ensureTrainerSelectStyles();

  const root = document.getElementById('hud-overlay-root') ?? document.body;
  const backdrop = document.createElement('div');
  backdrop.className = 'gk-modal-backdrop gk-interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', "Traveler's Mirror Wardrobe");

  const current = opts.save.playerAppearance ?? { ...DEFAULT_PLAYER_APPEARANCE };
  const boyPresets = contentRegistry.getPlayableTrainersByStyle('boy');
  const girlPresets = contentRegistry.getPlayableTrainersByStyle('girl');
  const allPresets = [...boyPresets, ...girlPresets];

  let selectedStyle: TrainerGenderStyle = current.style;
  let boyPresetId = boyPresets.some((p) => p.id === current.presetId)
    ? current.presetId
    : boyPresets[0]?.id ?? 'boy_cobalt';
  let girlPresetId = girlPresets.some((p) => p.id === current.presetId)
    ? current.presetId
    : girlPresets[0]?.id ?? 'girl_meadow';
  let playerName = current.playerName || opts.save.playerName || 'Explorer';
  let previewAction: CharacterAnimAction = 'walk';
  const stopFns: Array<() => void> = [];

  const getActivePreset = (): CharacterAppearancePreset => {
    const targetId = selectedStyle === 'girl' ? girlPresetId : boyPresetId;
    return contentRegistry.getCharacter(targetId) ?? allPresets[0];
  };

  const stopAnimators = () => {
    while (stopFns.length > 0) {
      stopFns.pop()?.();
    }
  };

  let closed = false;
  const close = (saveChanges = false) => {
    if (closed) return;
    closed = true;
    stopAnimators();
    window.removeEventListener('keydown', onKey, true);
    backdrop.remove();

    let finalApp = opts.save.playerAppearance ?? { ...DEFAULT_PLAYER_APPEARANCE };
    if (saveChanges) {
      const preset = getActivePreset();
      finalApp = saveStore.setPlayerAppearance(opts.save, {
        style: selectedStyle,
        presetId: preset.id,
        playerName: playerName.trim() || 'Explorer',
      });
      void saveStore.save(opts.save);
      gameRuntime.notifyAppearanceChanged(finalApp);
    }
    opts.onClose(finalApp);
  };

  const render = () => {
    stopAnimators();
    const boyPreset = contentRegistry.getCharacter(boyPresetId) ?? boyPresets[0];
    const girlPreset = contentRegistry.getCharacter(girlPresetId) ?? girlPresets[0];

    const renderSwatches = (list: CharacterAppearancePreset[], activeId: string, baseNum: number) =>
      list
        .map(
          (p, i) => `
          <button type="button" class="gk-tp-swatch ${p.id === activeId ? 'active' : ''}" data-preset="${p.id}" data-style="${p.style}">
            <span class="gk-tp-swatch-dot" style="background:${p.swatchHex};"></span>
            <span>[${baseNum + i}] ${escapeHtml(p.name.split(' ')[0])}</span>
          </button>`
        )
        .join('');

    backdrop.innerHTML = `
      <div class="gk-panel gk-modal-shell" style="width:min(820px,95vw);padding:18px 20px;">
        <span class="gk-rivet tl"></span><span class="gk-rivet tr"></span>
        <span class="gk-rivet bl"></span><span class="gk-rivet br"></span>

        <div class="gk-modal-header" style="margin-bottom:12px;">
          <div>
            <h2 class="gk-modal-title">✦ TRAVELER'S MIRROR — GENDER &amp; OUTFIT</h2>
            <div style="font-size:12px;color:var(--gk-muted);margin-top:2px;">
              Choose Male or Female Trainer &amp; swap outfits anytime! [A/D] Gender · [1–6] Outfits · [ENTER] Save
            </div>
          </div>
          <button type="button" class="gk-btn gk-btn-sm" data-action="close">Close (ESC)</button>
        </div>

        <div class="gk-tp-gender-switch" role="radiogroup" aria-label="Choose Your Gender" style="margin-bottom:12px;">
          <button
            type="button"
            class="gk-tp-gender-btn male ${selectedStyle === 'boy' ? 'active' : ''}"
            data-pick-style="boy"
            aria-pressed="${selectedStyle === 'boy' ? 'true' : 'false'}"
          >
            <span>♂ Male</span>
          </button>
          <button
            type="button"
            class="gk-tp-gender-btn female ${selectedStyle === 'girl' ? 'active' : ''}"
            data-pick-style="girl"
            aria-pressed="${selectedStyle === 'girl' ? 'true' : 'false'}"
          >
            <span>♀ Female</span>
          </button>
        </div>

        <div class="gk-tp-gender-grid">
          <div class="gk-tp-card ${selectedStyle === 'boy' ? 'selected' : ''}" data-pick-style="boy">
            <div class="gk-tp-head">
              <strong style="font-size:16px;color:#fff6dc;">♂ Male Trainer</strong>
              <span class="gk-tp-badge">${selectedStyle === 'boy' ? '✓ MALE' : 'SELECT MALE'}</span>
            </div>
            <div class="gk-tp-stage">
              <canvas class="gk-tp-canvas" width="96" height="96" data-canvas="boy"></canvas>
              <img class="gk-tp-portrait" src="${escapeHtml(boyPreset.portraitPath)}" alt="${escapeHtml(boyPreset.name)}" />
            </div>
            <div style="font-size:12px;color:#c5d6e8;"><strong>${escapeHtml(boyPreset.name)}</strong> — ${escapeHtml(boyPreset.tagline)}</div>
            <div class="gk-tp-swatches">${renderSwatches(boyPresets, boyPresetId, 1)}</div>
          </div>

          <div class="gk-tp-card ${selectedStyle === 'girl' ? 'selected' : ''}" data-pick-style="girl">
            <div class="gk-tp-head">
              <strong style="font-size:16px;color:#fff6dc;">♀ Female Trainer</strong>
              <span class="gk-tp-badge">${selectedStyle === 'girl' ? '✓ FEMALE' : 'SELECT FEMALE'}</span>
            </div>
            <div class="gk-tp-stage">
              <canvas class="gk-tp-canvas" width="96" height="96" data-canvas="girl"></canvas>
              <img class="gk-tp-portrait" src="${escapeHtml(girlPreset.portraitPath)}" alt="${escapeHtml(girlPreset.name)}" />
            </div>
            <div style="font-size:12px;color:#c5d6e8;"><strong>${escapeHtml(girlPreset.name)}</strong> — ${escapeHtml(girlPreset.tagline)}</div>
            <div class="gk-tp-swatches">${renderSwatches(girlPresets, girlPresetId, 4)}</div>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-top:14px;padding-top:12px;border-top:1px solid #35475e;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <label style="font-size:12px;font-weight:800;color:#d6e3f2;">
              Trainer Name:
              <input type="text" class="gk-tp-name-input" maxlength="18" value="${escapeHtml(playerName)}" data-input="name" />
            </label>
            <button type="button" class="gk-btn gk-btn-sm" data-action="toggle-pose">
              Pose: ${previewAction === 'walk' ? 'Walk' : previewAction === 'prism_throw' ? 'Prism Throw' : 'Victory Cheer'}
            </button>
          </div>
          <div style="display:flex;gap:10px;">
            <button type="button" class="gk-btn" data-action="close">Cancel</button>
            <button type="button" class="gk-btn gk-btn-primary" data-action="apply">Save Appearance (ENTER)</button>
          </div>
        </div>
      </div>
    `;

    const boyCanvas = backdrop.querySelector<HTMLCanvasElement>('[data-canvas="boy"]');
    const girlCanvas = backdrop.querySelector<HTMLCanvasElement>('[data-canvas="girl"]');
    if (boyCanvas) {
      stopFns.push(
        startLpcCanvasPreview({
          canvas: boyCanvas,
          getCharId: () => boyPresetId,
          getAction: () => previewAction,
        })
      );
    }
    if (girlCanvas) {
      stopFns.push(
        startLpcCanvasPreview({
          canvas: girlCanvas,
          getCharId: () => girlPresetId,
          getAction: () => previewAction,
        })
      );
    }

    backdrop.querySelectorAll<HTMLElement>('[data-pick-style]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('[data-preset]')) return;
        const st = el.dataset.pickStyle as TrainerGenderStyle;
        if (st === 'boy' || st === 'girl') {
          selectedStyle = st;
          soundManager.playSfx('ui_click');
          render();
        }
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.preset;
        const st = btn.dataset.style as TrainerGenderStyle;
        if (pid && (st === 'boy' || st === 'girl')) {
          selectedStyle = st;
          if (st === 'boy') boyPresetId = pid;
          else girlPresetId = pid;
          soundManager.playSfx('ui_click');
          render();
        }
      });
    });

    backdrop.querySelector<HTMLInputElement>('[data-input="name"]')?.addEventListener('input', (e) => {
      playerName = (e.target as HTMLInputElement).value;
    });

    backdrop.querySelector('[data-action="toggle-pose"]')?.addEventListener('click', () => {
      previewAction =
        previewAction === 'walk'
          ? 'prism_throw'
          : previewAction === 'prism_throw'
            ? 'victory_emote'
            : 'walk';
      soundManager.playSfx('ui_click');
      render();
    });

    backdrop.querySelectorAll('[data-action="close"]').forEach((btn) =>
      btn.addEventListener('click', () => {
        soundManager.playSfx('ui_click');
        close(false);
      })
    );

    backdrop.querySelector('[data-action="apply"]')?.addEventListener('click', () => {
      soundManager.playSfx('combo_milestone');
      close(true);
    });
  };

  const onKey = (e: KeyboardEvent) => {
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (activeTag === 'INPUT' && e.key !== 'Escape' && e.key !== 'Enter') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      soundManager.playSfx('combo_milestone');
      close(true);
    } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
      selectedStyle = 'boy';
      soundManager.playSfx('ui_click');
      render();
    } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
      selectedStyle = 'girl';
      soundManager.playSfx('ui_click');
      render();
    } else if (/^[1-6]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      const preset = allPresets[idx];
      if (preset && preset.style) {
        selectedStyle = preset.style;
        if (preset.style === 'boy') boyPresetId = preset.id;
        else girlPresetId = preset.id;
        soundManager.playSfx('ui_click');
        render();
      }
    }
  };

  window.addEventListener('keydown', onKey, true);
  render();
  root.appendChild(backdrop);

  return {
    close: () => close(false),
  };
}
