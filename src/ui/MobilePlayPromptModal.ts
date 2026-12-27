/**
 * Mobile Device Detection Offer & Mobile Play Experience Configuration Modal.
 *
 * Shown automatically on phones/mobile touch devices when the player hasn't yet
 * selected Mobile Play Mode vs Classic Desktop Controls, and reachable anytime
 * via the Title screen's Mobile Play pill.
 */

import '../styles/mobileSupport.css';
import {
  mobileSupport,
  type MobileKeyboardStyle,
  type MobileOverworldControlStyle,
} from '../platform/mobileSupport';
import { soundManager } from '../audio/soundManager';

export interface MobilePlayModalOptions {
  /** True when auto-shown as a first-visit device detection offer */
  isOffer?: boolean;
  /** Invoked when the player completes or dismisses the modal */
  onDone?: () => void;
}

export interface MobilePlayModalHandle {
  close: () => void;
}

export function openMobilePlayModal(options: MobilePlayModalOptions = {}): MobilePlayModalHandle {
  const existing = document.getElementById('gk-mobile-offer-modal');
  if (existing) existing.remove();

  const state = mobileSupport.getState();
  let kbStyle: MobileKeyboardStyle = state.prefs.keyboardStyle;
  let owStyle: MobileOverworldControlStyle = state.prefs.overworldControls;
  let pacingAssist = state.prefs.touchPacingAssist;

  const isOffer = Boolean(options.isOffer);
  const deviceLabel =
    state.device.deviceClass === 'phone'
      ? 'Phone Detected'
      : state.device.deviceClass === 'tablet'
        ? 'Touch Tablet Detected'
        : 'Mobile Play Mode';

  const backdrop = document.createElement('div');
  backdrop.id = 'gk-mobile-offer-modal';
  backdrop.className = 'gk-mobile-offer-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Mobile Play Experience');

  const close = () => {
    backdrop.remove();
    options.onDone?.();
  };

  const render = () => {
    backdrop.innerHTML = `
      <div class="gk-panel gk-mobile-offer-card">
        <span class="gk-mobile-offer-badge">📱 ${deviceLabel}</span>
        <h2 class="gk-mobile-offer-title">
          ${isOffer ? 'Launch Mobile Play Experience?' : 'Mobile Play Controls'}
        </h2>
        <p class="gk-mobile-offer-sub">
          Glyphkin was crafted for physical typing, so we built a tailored touch experience for phones and tablets. You can switch anytime.
        </p>

        <div class="gk-mobile-feature-list">
          <div class="gk-mobile-feature-item">
            <span class="gk-mobile-feature-icon">⌨️</span>
            <span><strong>Zero-Lag Glyph Keyboard:</strong> Highlights your next move letter (emerald) &amp; incoming PARRY keys (crimson), plus Split-Thumb clusters in landscape.</span>
          </div>
          <div class="gk-mobile-feature-item">
            <span class="gk-mobile-feature-icon">🕹️</span>
            <span><strong>Overworld Touch Controls:</strong> Left virtual thumbstick + right Action button alongside Tap-to-Walk.</span>
          </div>
          <div class="gk-mobile-feature-item">
            <span class="gk-mobile-feature-icon">⚡</span>
            <span><strong>Touch Pacing Assist:</strong> Gentle 0.78× enemy charge speed &amp; +1.2s Parry window tuned for thumb typing.</span>
          </div>
        </div>

        <div class="gk-mobile-offer-options">
          <div class="gk-mobile-toggle-row">
            <span>Battle Keyboard</span>
            <div class="gk-mobile-segmented">
              <button type="button" data-kb="game" class="${kbStyle === 'game' ? 'active' : ''}">Built-in Game</button>
              <button type="button" data-kb="native" class="${kbStyle === 'native' ? 'active' : ''}">Native OS</button>
            </div>
          </div>

          <div class="gk-mobile-toggle-row">
            <span>Overworld Move</span>
            <div class="gk-mobile-segmented">
              <button type="button" data-ow="hybrid" class="${owStyle === 'hybrid' ? 'active' : ''}">Stick + Tap</button>
              <button type="button" data-ow="tap-only" class="${owStyle === 'tap-only' ? 'active' : ''}">Tap Only</button>
            </div>
          </div>

          <label class="gk-mobile-toggle-row" style="cursor:pointer;">
            <span>Touch Pacing Assist (+1.2s Parry)</span>
            <input type="checkbox" data-role="pacing-assist" ${pacingAssist ? 'checked' : ''} style="width:18px;height:18px;accent-color:#2ee877;" />
          </label>
        </div>

        <div class="gk-mobile-offer-actions">
          <button type="button" class="gk-btn gk-btn-primary" data-action="enable-mobile">
            📱 ${isOffer ? 'Launch Mobile Play Experience' : 'Save & Enable Mobile Play Mode'}
          </button>
          <button type="button" class="gk-btn" data-action="use-desktop">
            ⌨️ ${isOffer ? 'Keep Classic Desktop Controls' : 'Switch to Classic Desktop Controls'}
          </button>
        </div>
      </div>
    `;

    backdrop.querySelectorAll('[data-kb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        kbStyle = (btn as HTMLElement).dataset.kb === 'native' ? 'native' : 'game';
        soundManager.playSfx('ui_click', { gain: 0.45 });
        render();
      });
    });

    backdrop.querySelectorAll('[data-ow]').forEach((btn) => {
      btn.addEventListener('click', () => {
        owStyle = (btn as HTMLElement).dataset.ow === 'tap-only' ? 'tap-only' : 'hybrid';
        soundManager.playSfx('ui_click', { gain: 0.45 });
        render();
      });
    });

    const pacingCb = backdrop.querySelector('[data-role="pacing-assist"]') as HTMLInputElement | null;
    pacingCb?.addEventListener('change', () => {
      pacingAssist = Boolean(pacingCb.checked);
    });

    backdrop.querySelector('[data-action="enable-mobile"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click', { gain: 0.65 });
      mobileSupport.enableMobilePlay({
        keyboardStyle: kbStyle,
        overworldControls: owStyle,
        touchPacingAssist: pacingAssist,
      });
      close();
    });

    backdrop.querySelector('[data-action="use-desktop"]')?.addEventListener('click', () => {
      soundManager.playSfx('ui_click', { gain: 0.5 });
      mobileSupport.updatePrefs({
        keyboardStyle: kbStyle,
        overworldControls: owStyle,
        touchPacingAssist: pacingAssist,
      });
      mobileSupport.chooseDesktopControls();
      close();
    });
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      mobileSupport.dismissOfferForSession();
      close();
    }
  });

  render();
  const root = document.getElementById('hud-overlay-root') ?? document.body;
  root.appendChild(backdrop);

  return { close };
}
