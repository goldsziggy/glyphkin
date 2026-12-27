/**
 * Mobile Overworld Touch Controls (Virtual Thumbstick + Contextual Action FAB)
 *
 * Mounts on #hud-overlay-root when Mobile Play Mode is active during Overworld
 * exploration. Coexists smoothly with Glyphkin's built-in 2D NavGrid A* Tap-to-Walk.
 */

import '../styles/mobileSupport.css';
import { mobileSupport } from '../platform/mobileSupport';

export interface MobileThumbstickVector {
  dx: number;
  dy: number;
  sprint: boolean;
}

export interface MobileOverworldCallbacks {
  onInteract: () => void;
}

const STICK_MAX_RADIUS = 38;
const STICK_DEADZONE = 0.18;
const STICK_SPRINT_THRESHOLD = 0.84;

export class MobileOverworldControls {
  private layerEl: HTMLDivElement;
  private stickZoneEl: HTMLDivElement;
  private stickKnobEl: HTMLDivElement;
  private fabBtnEl: HTMLButtonElement;
  private fabIconEl: HTMLSpanElement;
  private fabTitleEl: HTMLSpanElement;
  private fabSubEl: HTMLSpanElement;
  private toggleStickBtnEl: HTMLButtonElement;

  private activePointerId: number | null = null;
  private vector: MobileThumbstickVector = { dx: 0, dy: 0, sprint: false };
  private hudVisible = true;
  private unsubMobile: (() => void) | null = null;

  constructor(parentRoot: HTMLElement, callbacks: MobileOverworldCallbacks) {
    this.layerEl = document.createElement('div');
    this.layerEl.className = 'gk-mobile-ow-layer hidden';

    // Left Virtual Thumbstick
    this.stickZoneEl = document.createElement('div');
    this.stickZoneEl.className = 'gk-thumbstick-zone';
    this.stickZoneEl.setAttribute('aria-label', 'Move Thumbstick');

    this.stickKnobEl = document.createElement('div');
    this.stickKnobEl.className = 'gk-thumbstick-knob';
    const stickLabel = document.createElement('span');
    stickLabel.className = 'gk-thumbstick-label';
    stickLabel.textContent = 'MOVE · SPRINT';

    this.stickZoneEl.append(this.stickKnobEl, stickLabel);

    // Right Action Stack (Mode pill + Contextual Action FAB)
    const actionStack = document.createElement('div');
    actionStack.className = 'gk-ow-action-stack';

    this.toggleStickBtnEl = document.createElement('button');
    this.toggleStickBtnEl.type = 'button';
    this.toggleStickBtnEl.className = 'gk-ow-mini-pill';
    this.toggleStickBtnEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const cur = mobileSupport.getState().prefs.overworldControls;
      mobileSupport.updatePrefs({
        overworldControls: cur === 'hybrid' ? 'tap-only' : 'hybrid',
      });
    });

    this.fabBtnEl = document.createElement('button');
    this.fabBtnEl.type = 'button';
    this.fabBtnEl.className = 'gk-ow-fab';
    this.fabBtnEl.setAttribute('aria-label', 'Interact');

    this.fabIconEl = document.createElement('span');
    this.fabIconEl.style.fontSize = '18px';
    this.fabIconEl.textContent = '✦';

    const fabTextWrap = document.createElement('span');
    fabTextWrap.className = 'gk-ow-fab-text';

    this.fabTitleEl = document.createElement('span');
    this.fabTitleEl.className = 'gk-ow-fab-title';
    this.fabTitleEl.textContent = 'INTERACT';

    this.fabSubEl = document.createElement('span');
    this.fabSubEl.className = 'gk-ow-fab-sub';
    this.fabSubEl.textContent = 'Tap to walk or talk';

    fabTextWrap.append(this.fabTitleEl, this.fabSubEl);
    this.fabBtnEl.append(this.fabIconEl, fabTextWrap);
    this.fabBtnEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      callbacks.onInteract();
    });

    actionStack.append(this.toggleStickBtnEl, this.fabBtnEl);
    this.layerEl.append(this.stickZoneEl, actionStack);
    parentRoot.appendChild(this.layerEl);

    this.bindStickEvents();

    this.unsubMobile = mobileSupport.subscribe(() => this.refreshVisibility());
    this.refreshVisibility();
  }

  public getVector(): MobileThumbstickVector {
    return this.vector;
  }

  public resetVector(): void {
    this.activePointerId = null;
    this.vector = { dx: 0, dy: 0, sprint: false };
    this.stickZoneEl.classList.remove('active');
    this.stickKnobEl.style.transform = 'translate3d(0, 0, 0)';
  }

  public setVisible(visible: boolean): void {
    this.hudVisible = visible;
    if (!visible) {
      this.resetVector();
    }
    this.refreshVisibility();
  }

  public setContextPrompt(promptText: string | null): void {
    if (!promptText) {
      this.fabBtnEl.classList.remove('has-context');
      this.fabIconEl.textContent = '✦';
      this.fabTitleEl.textContent = 'INTERACT';
      this.fabSubEl.textContent = 'Walk near NPC / Door';
      return;
    }

    this.fabBtnEl.classList.add('has-context');
    const lower = promptText.toLowerCase();
    if (lower.includes('dojo') || lower.includes('heal')) {
      this.fabIconEl.textContent = '🏠';
    } else if (lower.includes('gym') || lower.includes('challenge') || lower.includes('rematch')) {
      this.fabIconEl.textContent = '⚔️';
    } else if (lower.includes('market') || lower.includes('store') || lower.includes('merchant')) {
      this.fabIconEl.textContent = '🛍️';
    } else if (lower.includes('talk')) {
      this.fabIconEl.textContent = '💬';
    } else {
      this.fabIconEl.textContent = '✨';
    }

    this.fabTitleEl.textContent = promptText;
    this.fabSubEl.textContent = 'Tap to interact';
  }

  public destroy(): void {
    this.resetVector();
    if (this.unsubMobile) {
      this.unsubMobile();
      this.unsubMobile = null;
    }
    this.layerEl.remove();
  }

  private refreshVisibility(): void {
    const state = mobileSupport.getState();
    const show = this.hudVisible && state.mobileModeActive;
    this.layerEl.classList.toggle('hidden', !show);
    if (!show) {
      this.resetVector();
      return;
    }

    const showStick = state.prefs.overworldControls === 'hybrid';
    this.stickZoneEl.style.display = showStick ? 'flex' : 'none';
    this.toggleStickBtnEl.textContent = showStick ? '🕹 Stick: ON' : '👆 Tap-Walk Only';
  }

  private bindStickEvents(): void {
    const updateFromPointer = (clientX: number, clientY: number) => {
      const rect = this.stickZoneEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rawX = clientX - cx;
      const rawY = clientY - cy;
      const dist = Math.hypot(rawX, rawY);
      const clamped = Math.min(dist, STICK_MAX_RADIUS);
      const normX = dist > 0 ? (rawX / dist) * (clamped / STICK_MAX_RADIUS) : 0;
      const normY = dist > 0 ? (rawY / dist) * (clamped / STICK_MAX_RADIUS) : 0;
      const mag = Math.hypot(normX, normY);

      this.stickKnobEl.style.transform = `translate3d(${Math.round(normX * STICK_MAX_RADIUS)}px, ${Math.round(normY * STICK_MAX_RADIUS)}px, 0)`;

      if (mag < STICK_DEADZONE) {
        this.vector = { dx: 0, dy: 0, sprint: false };
      } else {
        this.vector = {
          dx: normX,
          dy: normY,
          sprint: mag >= STICK_SPRINT_THRESHOLD,
        };
      }
    };

    this.stickZoneEl.addEventListener('pointerdown', (e) => {
      if (this.activePointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();
      this.activePointerId = e.pointerId;
      this.stickZoneEl.setPointerCapture(e.pointerId);
      this.stickZoneEl.classList.add('active');
      updateFromPointer(e.clientX, e.clientY);
    });

    this.stickZoneEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      updateFromPointer(e.clientX, e.clientY);
    });

    const release = (e: PointerEvent) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      try {
        this.stickZoneEl.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      this.resetVector();
    };

    this.stickZoneEl.addEventListener('pointerup', release);
    this.stickZoneEl.addEventListener('pointercancel', release);
  }
}
