/**
 * Glyphkin Mobile Device Detection & Mobile Play Experience Manager
 *
 * Detects phone / mobile touch devices, synchronizes viewport/orientation CSS
 * tokens (including visualViewport height for soft keyboards), and manages
 * persistent Mobile Play Mode preferences (Built-in Game Keyboard vs Native OS
 * Keyboard, Overworld Thumbstick vs Tap-Only, and Touch Pacing Assist).
 */

export type DeviceClass = 'phone' | 'tablet' | 'desktop';
export type OrientationMode = 'portrait' | 'landscape';
export type MobileKeyboardStyle = 'game' | 'native';
export type MobileOverworldControlStyle = 'hybrid' | 'tap-only';
export type MobilePlayChoice = 'mobile' | 'desktop' | null;

export interface DeviceDetectionSignals {
  userAgent: string;
  uaMobile?: boolean;
  coarsePointer: boolean;
  maxTouchPoints: number;
  viewportWidth: number;
  viewportHeight: number;
  queryOverride?: '1' | 'true' | '0' | 'false' | null;
}

export interface DeviceClassification {
  deviceClass: DeviceClass;
  isPhoneOrMobile: boolean;
  isTouchCapable: boolean;
  orientation: OrientationMode;
  forcedByQuery: boolean;
}

export interface MobilePlayPrefs {
  /** User choice: 'mobile' = Mobile Play Mode ON, 'desktop' = Classic controls, null = not chosen yet */
  choice: MobilePlayChoice;
  /** Built-in zero-lag in-game keyboard (default) vs native OS soft keyboard */
  keyboardStyle: MobileKeyboardStyle;
  /** Hybrid (left thumbstick + tap-to-walk + Action FAB) vs tap-only + Action FAB */
  overworldControls: MobileOverworldControlStyle;
  /** Gentle 0.78x enemy charge tempo & +1.2s parry grace for thumb typing */
  touchPacingAssist: boolean;
}

export interface MobileSupportState {
  device: DeviceClassification;
  prefs: MobilePlayPrefs;
  /** True when Mobile Play UI (virtual keyboard / thumbstick / mobile HUD) is active */
  mobileModeActive: boolean;
  /** True when a hardware keyboard was recently used while in mobile mode */
  physicalKeyboardDetected: boolean;
  /** True when the user dismissed the mobile offer for this session */
  offerDismissedThisSession: boolean;
}

const STORAGE_KEY = 'glyphkin_mobile_prefs_v1';

const MOBILE_UA_REGEX =
  /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i;
const TABLET_UA_REGEX = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i;

export const DEFAULT_MOBILE_PREFS: MobilePlayPrefs = {
  choice: null,
  keyboardStyle: 'game',
  overworldControls: 'hybrid',
  touchPacingAssist: true,
};

/**
 * Pure classification function (fully unit-testable in Node / Vitest).
 */
export function classifyDeviceSignals(signals: DeviceDetectionSignals): DeviceClassification {
  const orientation: OrientationMode =
    signals.viewportWidth >= signals.viewportHeight ? 'landscape' : 'portrait';
  const minDim = Math.min(signals.viewportWidth, signals.viewportHeight);
  const isTouchCapable = signals.coarsePointer || signals.maxTouchPoints > 0;

  if (signals.queryOverride === '1' || signals.queryOverride === 'true') {
    return {
      deviceClass: minDim <= 540 ? 'phone' : 'tablet',
      isPhoneOrMobile: true,
      isTouchCapable: true,
      orientation,
      forcedByQuery: true,
    };
  }
  if (signals.queryOverride === '0' || signals.queryOverride === 'false') {
    return {
      deviceClass: 'desktop',
      isPhoneOrMobile: false,
      isTouchCapable,
      orientation,
      forcedByQuery: true,
    };
  }

  const uaPhone = Boolean(signals.uaMobile) || (MOBILE_UA_REGEX.test(signals.userAgent) && !TABLET_UA_REGEX.test(signals.userAgent));
  const uaTablet = TABLET_UA_REGEX.test(signals.userAgent);
  const narrowTouchPhone = isTouchCapable && minDim > 0 && minDim <= 540;
  const touchTablet = isTouchCapable && minDim > 540 && minDim <= 1024;

  let deviceClass: DeviceClass = 'desktop';
  if (uaPhone || narrowTouchPhone) {
    deviceClass = 'phone';
  } else if (uaTablet || touchTablet) {
    deviceClass = 'tablet';
  }

  const isPhoneOrMobile = deviceClass === 'phone' || deviceClass === 'tablet';

  return {
    deviceClass,
    isPhoneOrMobile,
    isTouchCapable,
    orientation,
    forcedByQuery: false,
  };
}

function readBrowserSignals(): DeviceDetectionSignals {
  if (typeof window === 'undefined') {
    return {
      userAgent: '',
      coarsePointer: false,
      maxTouchPoints: 0,
      viewportWidth: 1280,
      viewportHeight: 800,
    };
  }

  let queryOverride: DeviceDetectionSignals['queryOverride'] = null;
  try {
    const raw = new URLSearchParams(window.location.search).get('mobile');
    if (raw === '1' || raw === 'true' || raw === '0' || raw === 'false') {
      queryOverride = raw;
    }
  } catch {
    // ignore invalid query strings
  }

  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } };
  const coarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches ||
        window.matchMedia('(hover: none)').matches
      : false;

  return {
    userAgent: navigator.userAgent || '',
    uaMobile: nav.userAgentData?.mobile,
    coarsePointer,
    maxTouchPoints: navigator.maxTouchPoints || 0,
    viewportWidth: window.innerWidth || 1280,
    viewportHeight: window.innerHeight || 800,
    queryOverride,
  };
}

function loadSavedPrefs(): MobilePlayPrefs {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_MOBILE_PREFS };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MOBILE_PREFS };
    const parsed = JSON.parse(raw) as Partial<MobilePlayPrefs>;
    return {
      choice: parsed.choice === 'mobile' || parsed.choice === 'desktop' ? parsed.choice : null,
      keyboardStyle: parsed.keyboardStyle === 'native' ? 'native' : 'game',
      overworldControls: parsed.overworldControls === 'tap-only' ? 'tap-only' : 'hybrid',
      touchPacingAssist: parsed.touchPacingAssist !== false,
    };
  } catch {
    return { ...DEFAULT_MOBILE_PREFS };
  }
}

function savePrefs(prefs: MobilePlayPrefs): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore private browsing / storage quota errors
  }
}

type MobileListener = (state: MobileSupportState) => void;

class MobileSupportManager {
  private device: DeviceClassification;
  private prefs: MobilePlayPrefs;
  private physicalKeyboardDetected = false;
  private offerDismissedThisSession = false;
  private listeners = new Set<MobileListener>();
  private initialized = false;

  constructor() {
    this.device = readBrowserSignals ? classifyDeviceSignals(readBrowserSignals()) : {
      deviceClass: 'desktop',
      isPhoneOrMobile: false,
      isTouchCapable: false,
      orientation: 'landscape',
      forcedByQuery: false,
    };
    this.prefs = loadSavedPrefs();
    // If ?mobile=1 is explicitly set, activate mobile play immediately for previewing
    if (this.device.forcedByQuery && this.device.isPhoneOrMobile && this.prefs.choice === null) {
      this.prefs.choice = 'mobile';
    }
  }

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    this.refreshDevice();
    this.syncDocumentAttributes();

    const onViewportChange = () => {
      this.refreshDevice();
      this.syncDocumentAttributes();
      this.emit();
    };

    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('orientationchange', onViewportChange, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportChange, { passive: true });
    }
  }

  public getState(): MobileSupportState {
    return {
      device: { ...this.device },
      prefs: { ...this.prefs },
      mobileModeActive: this.isMobileModeActive(),
      physicalKeyboardDetected: this.physicalKeyboardDetected,
      offerDismissedThisSession: this.offerDismissedThisSession,
    };
  }

  public isMobileModeActive(): boolean {
    if (this.device.forcedByQuery && !this.device.isPhoneOrMobile) return false;
    return this.prefs.choice === 'mobile';
  }

  public isPhoneOrMobile(): boolean {
    return this.device.isPhoneOrMobile;
  }

  public isLandscape(): boolean {
    return this.device.orientation === 'landscape';
  }

  /**
   * True when a phone or mobile/tablet touch device is detected and the player
   * has not yet explicitly picked Mobile Play Mode or Desktop Controls.
   */
  public shouldOfferMobileExperience(): boolean {
    if (!this.device.isPhoneOrMobile) return false;
    if (this.offerDismissedThisSession) return false;
    return this.prefs.choice === null;
  }

  public isTouchPacingAssistActive(): boolean {
    return this.isMobileModeActive() && this.prefs.touchPacingAssist && !this.physicalKeyboardDetected;
  }

  public enableMobilePlay(options?: Partial<Omit<MobilePlayPrefs, 'choice'>>): void {
    this.prefs = {
      ...this.prefs,
      ...options,
      choice: 'mobile',
    };
    this.physicalKeyboardDetected = false;
    this.offerDismissedThisSession = true;
    savePrefs(this.prefs);
    this.syncDocumentAttributes();
    this.emit();
  }

  public chooseDesktopControls(): void {
    this.prefs = {
      ...this.prefs,
      choice: 'desktop',
    };
    this.offerDismissedThisSession = true;
    savePrefs(this.prefs);
    this.syncDocumentAttributes();
    this.emit();
  }

  public toggleMobilePlay(): boolean {
    if (this.isMobileModeActive()) {
      this.chooseDesktopControls();
      return false;
    }
    this.enableMobilePlay();
    return true;
  }

  public updatePrefs(patch: Partial<Omit<MobilePlayPrefs, 'choice'>>): void {
    this.prefs = { ...this.prefs, ...patch };
    savePrefs(this.prefs);
    this.syncDocumentAttributes();
    this.emit();
  }

  public dismissOfferForSession(): void {
    this.offerDismissedThisSession = true;
    this.emit();
  }

  public notePhysicalKeyboardInput(): void {
    if (!this.physicalKeyboardDetected) {
      this.physicalKeyboardDetected = true;
      this.syncDocumentAttributes();
      this.emit();
    }
  }

  public clearPhysicalKeyboardDetected(): void {
    if (this.physicalKeyboardDetected) {
      this.physicalKeyboardDetected = false;
      this.syncDocumentAttributes();
      this.emit();
    }
  }

  public subscribe(listener: MobileListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private refreshDevice(): void {
    this.device = classifyDeviceSignals(readBrowserSignals());
  }

  private syncDocumentAttributes(): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.deviceClass = this.device.deviceClass;
    root.dataset.mobileDetected = this.device.isPhoneOrMobile ? 'true' : 'false';
    root.dataset.mobilePlay = this.isMobileModeActive() ? 'true' : 'false';
    root.dataset.orientation = this.device.orientation;
    root.dataset.kbStyle = this.prefs.keyboardStyle;
    root.dataset.physicalKb = this.physicalKeyboardDetected ? 'true' : 'false';

    if (typeof window !== 'undefined') {
      const vvh = window.visualViewport?.height ?? window.innerHeight;
      if (vvh > 0) {
        root.style.setProperty('--gk-vvh', `${Math.round(vvh)}px`);
      }
    }
  }

  private emit(): void {
    const snap = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(snap);
      } catch {
        // Never allow a UI subscriber error to break event broadcast
      }
    }
  }
}

export const mobileSupport = new MobileSupportManager();
