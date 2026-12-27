/**
 * Built-in Zero-Lag Glyph Keyboard & Native OS Keyboard Bridge for Mobile Play Mode.
 *
 * Adapts to all 5 Glyphkin keyboard layouts (QWERTY, AZERTY, QWERTZ, Colemak, Dvorak),
 * fires on pointerdown for zero tap latency, highlights live next-expected letters
 * (Emerald for moves/capture, Crimson for Parry, Gold Spacebar for Grand Verse),
 * and automatically splits into Left/Right thumb clusters in phone landscape!
 */

import '../styles/mobileSupport.css';
import { KEYBOARD_LAYOUTS, normalizeKeyboardLayout } from '../combat/keyboardLayout';
import { mobileSupport, type MobileSupportState } from '../platform/mobileSupport';
import type { KeyboardLayoutId } from '../types';

export interface MobileKeyboardHintState {
  visible: boolean;
  parryChar?: string | null;
  attackChars?: ReadonlySet<string> | readonly string[];
  spaceHint?: boolean;
  shiftHint?: boolean;
  catchAvailable?: boolean;
  swapAvailable?: boolean;
  itemAvailable?: boolean;
  itemCount?: number;
  canUnlock?: boolean;
  isGrandVerse?: boolean;
  isCapture?: boolean;
}

export interface MobileKeyboardCallbacks {
  onKey: (key: string) => void;
  onSwap: () => void;
  onSatchel: () => void;
  onCatch: () => void;
  onUnlock: () => void;
}

const DEFAULT_HINTS: MobileKeyboardHintState = {
  visible: false,
  parryChar: null,
  attackChars: [],
  spaceHint: false,
  shiftHint: false,
};

export class MobileKeyboardOverlay {
  private root: HTMLElement;
  private dockEl: HTMLDivElement;
  private summonEl: HTMLButtonElement;
  private layoutId: KeyboardLayoutId;
  private callbacks: MobileKeyboardCallbacks;
  private hints: MobileKeyboardHintState = { ...DEFAULT_HINTS };
  private shiftLatched = false;
  private keyButtons = new Map<string, HTMLButtonElement>();
  private spaceButton: HTMLButtonElement | null = null;
  private shiftButton: HTMLButtonElement | null = null;
  private punctButton: HTMLButtonElement | null = null;
  private activePunctChar = '-';
  private swapButton: HTMLButtonElement | null = null;
  private bagButton: HTMLButtonElement | null = null;
  private catchButton: HTMLButtonElement | null = null;
  private nativeInputEl: HTMLInputElement | null = null;
  private renderedVariant: string = '';
  private unsubMobile: (() => void) | null = null;

  constructor(
    parentRoot: HTMLElement,
    layoutId: KeyboardLayoutId | undefined,
    callbacks: MobileKeyboardCallbacks
  ) {
    this.root = parentRoot;
    this.layoutId = normalizeKeyboardLayout(layoutId);
    this.callbacks = callbacks;

    this.dockEl = document.createElement('div');
    this.dockEl.className = 'gk-vkb-dock hidden';
    this.dockEl.setAttribute('role', 'group');
    this.dockEl.setAttribute('aria-label', 'Glyphkin Touch Keyboard');

    this.summonEl = document.createElement('button');
    this.summonEl.type = 'button';
    this.summonEl.className = 'gk-vkb-summon-pill';
    this.summonEl.textContent = '⌨ Touch Keys';
    this.summonEl.style.display = 'none';
    this.summonEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      mobileSupport.clearPhysicalKeyboardDetected();
      if (!mobileSupport.isMobileModeActive()) {
        mobileSupport.enableMobilePlay();
      }
      this.renderStructure();
      this.applyHints();
    });

    this.root.appendChild(this.dockEl);
    this.root.appendChild(this.summonEl);

    this.unsubMobile = mobileSupport.subscribe((_state: MobileSupportState) => {
      this.renderStructure();
      this.applyHints();
    });

    this.renderStructure();
  }

  public setLayout(layoutId: KeyboardLayoutId | undefined): void {
    const next = normalizeKeyboardLayout(layoutId);
    if (next === this.layoutId) return;
    this.layoutId = next;
    this.renderedVariant = '';
    this.renderStructure();
    this.applyHints();
  }

  public updateHints(hints: MobileKeyboardHintState): void {
    this.hints = hints;
    this.renderStructure();
    this.applyHints();
  }

  public destroy(): void {
    if (this.unsubMobile) {
      this.unsubMobile();
      this.unsubMobile = null;
    }
    this.dockEl.remove();
    this.summonEl.remove();
    this.setReservedHeight(0);
  }

  private isSplitLandscape(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth > window.innerHeight &&
      window.innerHeight <= 520 &&
      window.innerWidth >= 520
    );
  }

  private getRowsForLayout(): [string[], string[], string[]] {
    const spec = KEYBOARD_LAYOUTS[this.layoutId] ?? KEYBOARD_LAYOUTS.qwerty;
    const isLetter = (k: string) => /^[a-z]$/i.test(k);
    const top = [...spec.topRow].filter(isLetter);
    const home = [...spec.homeRow].filter(isLetter);
    const bot = [...spec.bottomRow].filter(isLetter);
    return [top, home, bot];
  }

  private setReservedHeight(px: number): void {
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--gk-kb-height', `${Math.max(0, Math.round(px))}px`);
    }
  }

  private renderStructure(): void {
    const state = mobileSupport.getState();
    const shouldShowDock =
      this.hints.visible && state.mobileModeActive && !state.physicalKeyboardDetected;

    const shouldShowSummon =
      this.hints.visible &&
      !shouldShowDock &&
      (state.device.isPhoneOrMobile || state.mobileModeActive);

    this.summonEl.style.display = shouldShowSummon ? 'inline-flex' : 'none';

    if (!shouldShowDock) {
      this.dockEl.classList.add('hidden');
      this.dockEl.classList.remove('split-landscape');
      this.setReservedHeight(0);
      return;
    }

    this.dockEl.classList.remove('hidden');

    const kbStyle = state.prefs.keyboardStyle;
    const split = kbStyle === 'game' && this.isSplitLandscape();
    const variantKey = `${kbStyle}:${split ? 'split' : 'portrait'}:${this.layoutId}`;

    if (variantKey === this.renderedVariant) {
      this.measureDockHeight(split);
      return;
    }
    this.renderedVariant = variantKey;

    this.keyButtons.clear();
    this.spaceButton = null;
    this.shiftButton = null;
    this.punctButton = null;
    this.activePunctChar = '-';
    this.swapButton = null;
    this.bagButton = null;
    this.catchButton = null;
    this.nativeInputEl = null;
    this.dockEl.innerHTML = '';
    this.dockEl.classList.toggle('split-landscape', split);

    if (kbStyle === 'native') {
      this.buildNativeBridgeUI();
    } else if (split) {
      this.buildSplitLandscapeUI();
    } else {
      this.buildPortraitGameKeyboardUI();
    }

    this.measureDockHeight(split);
  }

  private measureDockHeight(split: boolean): void {
    if (split) {
      // Split-thumb clusters sit on the left & right flanks, leaving center arena visible
      this.setReservedHeight(130);
      return;
    }
    requestAnimationFrame(() => {
      if (!this.dockEl.classList.contains('hidden')) {
        const h = this.dockEl.getBoundingClientRect().height;
        if (h > 0) this.setReservedHeight(h);
      }
    });
  }

  private createToolBar(): HTMLDivElement {
    const bar = document.createElement('div');
    bar.className = 'gk-vkb-toolbar';

    const swapBtn = document.createElement('button');
    swapBtn.type = 'button';
    swapBtn.className = 'gk-vkb-tool-btn';
    swapBtn.textContent = '⇄ SWAP';
    this.bindTap(swapBtn, () => this.callbacks.onSwap());
    this.swapButton = swapBtn;

    const bagBtn = document.createElement('button');
    bagBtn.type = 'button';
    bagBtn.className = 'gk-vkb-tool-btn';
    bagBtn.textContent = '🎒 BAG';
    this.bindTap(bagBtn, () => this.callbacks.onSatchel());
    this.bagButton = bagBtn;

    const catchBtn = document.createElement('button');
    catchBtn.type = 'button';
    catchBtn.className = 'gk-vkb-tool-btn';
    catchBtn.textContent = '✦ CATCH';
    this.bindTap(catchBtn, () => this.callbacks.onCatch());
    this.catchButton = catchBtn;

    const modeBtn = document.createElement('button');
    modeBtn.type = 'button';
    modeBtn.className = 'gk-vkb-tool-btn compact';
    const isNative = mobileSupport.getState().prefs.keyboardStyle === 'native';
    modeBtn.textContent = isNative ? '⌨ Game KB' : 'OS KB';
    modeBtn.title = isNative ? 'Switch to Built-in Game Keyboard' : 'Switch to Native Phone Keyboard';
    this.bindTap(modeBtn, () => {
      mobileSupport.updatePrefs({ keyboardStyle: isNative ? 'game' : 'native' });
    });

    bar.append(swapBtn, bagBtn, catchBtn, modeBtn);
    return bar;
  }

  private buildPortraitGameKeyboardUI(): void {
    const [top, home, bot] = this.getRowsForLayout();
    this.dockEl.appendChild(this.createToolBar());

    const rowsWrap = document.createElement('div');
    rowsWrap.className = 'gk-vkb-rows';

    // Row 1
    const r1 = document.createElement('div');
    r1.className = 'gk-vkb-row';
    for (const ch of top) r1.appendChild(this.makeLetterKey(ch));
    rowsWrap.appendChild(r1);

    // Row 2
    const r2 = document.createElement('div');
    r2.className = 'gk-vkb-row row-mid';
    for (const ch of home) r2.appendChild(this.makeLetterKey(ch));
    rowsWrap.appendChild(r2);

    // Row 3 (Shift + bottom letters + Backspace/Unlock)
    const r3 = document.createElement('div');
    r3.className = 'gk-vkb-row';

    const shiftBtn = document.createElement('button');
    shiftBtn.type = 'button';
    shiftBtn.className = 'gk-vkb-key key-wide';
    shiftBtn.textContent = '⇧';
    shiftBtn.setAttribute('aria-label', 'Shift');
    this.bindTap(shiftBtn, () => {
      this.shiftLatched = !this.shiftLatched;
      this.applyShiftVisuals();
    });
    this.shiftButton = shiftBtn;
    r3.appendChild(shiftBtn);

    for (const ch of bot) r3.appendChild(this.makeLetterKey(ch));

    const bkspBtn = document.createElement('button');
    bkspBtn.type = 'button';
    bkspBtn.className = 'gk-vkb-key key-wide';
    bkspBtn.textContent = '⌫';
    bkspBtn.setAttribute('aria-label', 'Unlock / Backspace');
    this.bindTap(bkspBtn, () => this.callbacks.onUnlock());
    r3.appendChild(bkspBtn);

    rowsWrap.appendChild(r3);

    // Row 4 (Unlock ESC + SPACE · GRAND VERSE + Apostrophe/Hyphen)
    const r4 = document.createElement('div');
    r4.className = 'gk-vkb-row';

    const escBtn = document.createElement('button');
    escBtn.type = 'button';
    escBtn.className = 'gk-vkb-key key-aux';
    escBtn.textContent = 'UNLOCK';
    this.bindTap(escBtn, () => this.callbacks.onUnlock());

    const spaceBtn = document.createElement('button');
    spaceBtn.type = 'button';
    spaceBtn.className = 'gk-vkb-key key-space';
    spaceBtn.textContent = 'SPACE · VERSE';
    this.bindTap(spaceBtn, () => this.emitKey(' '));
    this.spaceButton = spaceBtn;

    const punctBtn = document.createElement('button');
    punctBtn.type = 'button';
    punctBtn.className = 'gk-vkb-key key-aux';
    punctBtn.textContent = this.activePunctChar;
    punctBtn.setAttribute('aria-label', 'Punctuation');
    this.bindTap(punctBtn, () => {
      punctBtn.classList.add('is-pressed');
      window.setTimeout(() => punctBtn.classList.remove('is-pressed'), 95);
      this.emitKey(this.activePunctChar);
    });
    this.punctButton = punctBtn;

    r4.append(escBtn, spaceBtn, punctBtn);
    rowsWrap.appendChild(r4);

    this.dockEl.appendChild(rowsWrap);
    this.applyShiftVisuals();
  }

  private buildSplitLandscapeUI(): void {
    const [top, home, bot] = this.getRowsForLayout();
    const wrap = document.createElement('div');
    wrap.className = 'gk-vkb-split-wrap';

    const leftCluster = document.createElement('div');
    leftCluster.className = 'gk-vkb-split-cluster';
    const leftRows = [top.slice(0, 5), home.slice(0, 5), bot.slice(0, Math.ceil(bot.length / 2))];
    for (const rowKeys of leftRows) {
      const row = document.createElement('div');
      row.className = 'gk-vkb-row';
      for (const ch of rowKeys) row.appendChild(this.makeLetterKey(ch));
      leftCluster.appendChild(row);
    }

    const centerCol = document.createElement('div');
    centerCol.className = 'gk-vkb-split-center';

    const quickRow = document.createElement('div');
    quickRow.style.display = 'flex';
    quickRow.style.gap = '4px';

    const swapBtn = document.createElement('button');
    swapBtn.type = 'button';
    swapBtn.className = 'gk-vkb-tool-btn';
    swapBtn.textContent = '⇄';
    swapBtn.title = 'Swap';
    this.bindTap(swapBtn, () => this.callbacks.onSwap());
    this.swapButton = swapBtn;

    const bagBtn = document.createElement('button');
    bagBtn.type = 'button';
    bagBtn.className = 'gk-vkb-tool-btn';
    bagBtn.textContent = '🎒';
    bagBtn.title = 'Satchel';
    this.bindTap(bagBtn, () => this.callbacks.onSatchel());
    this.bagButton = bagBtn;

    const catchBtn = document.createElement('button');
    catchBtn.type = 'button';
    catchBtn.className = 'gk-vkb-tool-btn';
    catchBtn.textContent = '✦ CATCH';
    this.bindTap(catchBtn, () => this.callbacks.onCatch());
    this.catchButton = catchBtn;

    quickRow.append(swapBtn, bagBtn, catchBtn);

    const spaceRow = document.createElement('div');
    spaceRow.style.display = 'flex';
    spaceRow.style.gap = '4px';

    const spaceBtn = document.createElement('button');
    spaceBtn.type = 'button';
    spaceBtn.className = 'gk-vkb-key';
    spaceBtn.style.cssText = 'height:30px;padding:0 16px;font-size:10.5px;letter-spacing:0.08em;';
    spaceBtn.textContent = 'SPACE';
    this.bindTap(spaceBtn, () => this.emitKey(' '));
    this.spaceButton = spaceBtn;

    const punctBtn = document.createElement('button');
    punctBtn.type = 'button';
    punctBtn.className = 'gk-vkb-key';
    punctBtn.style.cssText = 'height:30px;padding:0 10px;font-size:13px;display:none;';
    punctBtn.textContent = this.activePunctChar;
    this.bindTap(punctBtn, () => this.emitKey(this.activePunctChar));
    this.punctButton = punctBtn;

    spaceRow.append(spaceBtn, punctBtn);
    centerCol.append(quickRow, spaceRow);

    const rightCluster = document.createElement('div');
    rightCluster.className = 'gk-vkb-split-cluster';
    const rightRows = [top.slice(5), home.slice(5), bot.slice(Math.ceil(bot.length / 2))];
    for (let i = 0; i < rightRows.length; i++) {
      const row = document.createElement('div');
      row.className = 'gk-vkb-row';
      for (const ch of rightRows[i]) row.appendChild(this.makeLetterKey(ch));
      if (i === 2) {
        const bkspBtn = document.createElement('button');
        bkspBtn.type = 'button';
        bkspBtn.className = 'gk-vkb-key';
        bkspBtn.textContent = '⌫';
        this.bindTap(bkspBtn, () => this.callbacks.onUnlock());
        row.appendChild(bkspBtn);
      }
      rightCluster.appendChild(row);
    }

    wrap.append(leftCluster, centerCol, rightCluster);
    this.dockEl.appendChild(wrap);
  }

  private buildNativeBridgeUI(): void {
    this.dockEl.appendChild(this.createToolBar());

    const bar = document.createElement('div');
    bar.className = 'gk-vkb-native-bar';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'gk-vkb-native-input';
    input.placeholder = 'Tap here to type with phone keyboard...';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('enterkeyhint', 'send');

    input.addEventListener('input', () => {
      const val = input.value;
      if (!val) return;
      for (const ch of val) {
        this.callbacks.onKey(ch);
      }
      input.value = '';
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        this.callbacks.onUnlock();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.callbacks.onSatchel();
      }
    });

    this.nativeInputEl = input;
    bar.appendChild(input);
    this.dockEl.appendChild(bar);
  }

  private makeLetterKey(ch: string): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gk-vkb-key';
    btn.dataset.key = ch.toLowerCase();
    btn.textContent = ch.toUpperCase();
    this.bindTap(btn, () => {
      btn.classList.add('is-pressed');
      window.setTimeout(() => btn.classList.remove('is-pressed'), 95);
      const out = this.shiftLatched ? ch.toUpperCase() : ch.toLowerCase();
      if (this.shiftLatched) {
        this.shiftLatched = false;
        this.applyShiftVisuals();
      }
      this.emitKey(out);
    });
    this.keyButtons.set(ch.toLowerCase(), btn);
    return btn;
  }

  private bindTap(el: HTMLElement, fn: () => void): void {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    });
  }

  private emitKey(ch: string): void {
    this.callbacks.onKey(ch);
  }

  private applyShiftVisuals(): void {
    if (this.shiftButton) {
      this.shiftButton.classList.toggle('shift-active', this.shiftLatched);
    }
  }

  private applyHints(): void {
    const parryKey = this.hints.parryChar ? this.hints.parryChar.toLowerCase() : null;
    const attackSet = new Set<string>();
    if (this.hints.attackChars) {
      for (const ch of this.hints.attackChars) {
        if (ch) attackSet.add(ch.toLowerCase());
      }
    }

    for (const [k, btn] of this.keyButtons) {
      btn.classList.toggle('hint-parry', parryKey === k);
      btn.classList.toggle('hint-attack', parryKey !== k && attackSet.has(k));
    }

    if (this.punctButton) {
      const isPunct = (ch: string | null | undefined): ch is string =>
        Boolean(ch && ch !== ' ' && !/^[a-z]$/i.test(ch));

      let neededPunct: string | null = null;
      let isParryPunct = false;
      if (isPunct(this.hints.parryChar)) {
        neededPunct = this.hints.parryChar;
        isParryPunct = true;
      } else if (this.hints.attackChars) {
        for (const ch of this.hints.attackChars) {
          if (isPunct(ch)) {
            neededPunct = ch;
            break;
          }
        }
      }

      this.activePunctChar = neededPunct ?? '-';
      this.punctButton.textContent = this.activePunctChar;
      this.punctButton.classList.toggle('hint-parry', Boolean(neededPunct && isParryPunct));
      this.punctButton.classList.toggle('hint-attack', Boolean(neededPunct && !isParryPunct));

      // In split landscape mode, show the punctuation button only when actually needed
      if (this.dockEl.classList.contains('split-landscape')) {
        this.punctButton.style.display = neededPunct ? 'inline-flex' : 'none';
      }
    }

    if (this.spaceButton) {
      const needSpace = Boolean(this.hints.spaceHint);
      this.spaceButton.classList.toggle('hint-space', needSpace);
      this.spaceButton.textContent = needSpace
        ? 'TAP SPACE NOW!'
        : this.hints.isGrandVerse
          ? 'SPACE · GRAND VERSE'
          : 'SPACE';
    }

    if (this.shiftButton) {
      this.shiftButton.classList.toggle('hint-space', Boolean(this.hints.shiftHint) && !this.shiftLatched);
    }

    if (this.swapButton) {
      this.swapButton.disabled = this.hints.swapAvailable === false;
      this.swapButton.style.opacity = this.hints.swapAvailable === false ? '0.45' : '1';
    }

    if (this.bagButton) {
      const count = this.hints.itemCount ?? 0;
      if (this.bagButton.textContent !== '🎒') {
        this.bagButton.textContent = count > 0 ? `🎒 BAG (${count})` : '🎒 BAG';
      }
      this.bagButton.disabled = this.hints.itemAvailable === false;
      this.bagButton.style.opacity = this.hints.itemAvailable === false ? '0.45' : '1';
    }

    if (this.catchButton) {
      const canCatch = Boolean(this.hints.catchAvailable);
      this.catchButton.classList.toggle('catch-ready', canCatch);
      this.catchButton.disabled = !canCatch;
      this.catchButton.style.opacity = canCatch ? '1' : '0.45';
    }

    if (this.nativeInputEl && this.hints.parryChar) {
      this.nativeInputEl.placeholder = `PARRY! Type next: "${this.hints.parryChar.toUpperCase()}"`;
    } else if (this.nativeInputEl) {
      this.nativeInputEl.placeholder = this.hints.isCapture
        ? 'Type Soul-Binding Chant word...'
        : 'Tap here to type moves...';
    }
  }
}
