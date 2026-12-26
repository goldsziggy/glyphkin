import type { MilestoneEvent, SaveSlotId } from '../types';

interface TauriInternals {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export interface DesktopPlatformInfo {
  desktop: boolean;
  embedded: boolean;
  steamEnabled: boolean;
  steamUserName?: string | null;
  saveDir?: string | null;
  os: string;
}

let cachedFullscreen = false;
let hotkeysInstalled = false;

/**
 * Returns true ONLY when running inside the native Tauri v2 desktop wrapper.
 * Always returns false in standalone browsers and XploreOS iframes.
 */
export function isDesktopRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof window.__TAURI_INTERNALS__?.invoke === 'function';
}

/**
 * Returns true when embedded inside a host shell such as XploreOS.
 */
export function isXploreOsEmbedded(): boolean {
  if (typeof window === 'undefined' || isDesktopRuntime()) return false;
  try {
    return window.parent !== window || typeof window.GlyphkinHost?.onMilestone === 'function';
  } catch {
    return true;
  }
}

export async function invokeDesktop<T = unknown>(
  cmd: string,
  args?: Record<string, unknown>
): Promise<T | null> {
  if (!isDesktopRuntime()) return null;
  try {
    const invoke = window.__TAURI_INTERNALS__?.invoke;
    if (!invoke) return null;
    return await invoke<T>(cmd, args);
  } catch {
    return null;
  }
}

export async function getDesktopPlatformInfo(): Promise<DesktopPlatformInfo> {
  if (!isDesktopRuntime()) {
    return {
      desktop: false,
      embedded: isXploreOsEmbedded(),
      steamEnabled: false,
      steamUserName: null,
      saveDir: null,
      os: typeof navigator !== 'undefined' ? navigator.platform || 'web' : 'node',
    };
  }
  const info = await invokeDesktop<Partial<DesktopPlatformInfo>>('get_platform_info');
  return {
    desktop: true,
    embedded: false,
    steamEnabled: Boolean(info?.steamEnabled),
    steamUserName: info?.steamUserName ?? null,
    saveDir: info?.saveDir ?? null,
    os: info?.os ?? 'desktop',
  };
}

export function isFullscreenActive(): boolean {
  if (typeof document !== 'undefined' && Boolean(document.fullscreenElement)) {
    return true;
  }
  return cachedFullscreen;
}

export async function syncFullscreenState(): Promise<boolean> {
  if (isDesktopRuntime()) {
    const res = await invokeDesktop<boolean>('get_fullscreen');
    if (typeof res === 'boolean') {
      cachedFullscreen = res;
      return res;
    }
  }
  if (typeof document !== 'undefined') {
    cachedFullscreen = Boolean(document.fullscreenElement);
  }
  return cachedFullscreen;
}

export async function setFullscreen(enabled: boolean): Promise<boolean> {
  if (isDesktopRuntime()) {
    const res = await invokeDesktop<boolean>('set_fullscreen', { fullscreen: enabled });
    if (typeof res === 'boolean') {
      cachedFullscreen = res;
      return res;
    }
  }
  if (typeof document !== 'undefined') {
    try {
      if (enabled && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else if (!enabled && document.fullscreenElement) {
        await document.exitFullscreen?.();
      }
      cachedFullscreen = Boolean(document.fullscreenElement);
      return cachedFullscreen;
    } catch {
      return Boolean(document.fullscreenElement);
    }
  }
  return false;
}

export async function toggleFullscreen(): Promise<boolean> {
  const current = await syncFullscreenState();
  return setFullscreen(!current);
}

/**
 * Installs desktop-standard F11 and Alt+Enter fullscreen hotkeys safely without
 * interfering with typing combat or XploreOS iframe shortcuts.
 */
export function installFullscreenHotkeys(): void {
  if (hotkeysInstalled || typeof window === 'undefined') return;
  hotkeysInstalled = true;

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    const isF11 = e.key === 'F11';
    const isAltEnter = e.key === 'Enter' && e.altKey && !e.ctrlKey && !e.metaKey;
    if (!isF11 && !isAltEnter) return;
    // Let XploreOS host control its own window when embedded
    if (isXploreOsEmbedded() && isF11) return;
    e.preventDefault();
    void toggleFullscreen();
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('fullscreenchange', () => {
      cachedFullscreen = Boolean(document.fullscreenElement);
    });
  }
}

export async function quitDesktopApp(): Promise<boolean> {
  if (!isDesktopRuntime()) return false;
  await invokeDesktop<void>('exit_app');
  return true;
}

// ── File-Backed Save Sync (Steam Auto-Cloud compatible AppData/saves/*.json) ──

export async function readDesktopSaveSlot(slotId: SaveSlotId): Promise<string | null> {
  if (!isDesktopRuntime()) return null;
  const raw = await invokeDesktop<string | null>('read_save_slot', { slotId });
  return typeof raw === 'string' && raw.trim().length > 0 ? raw : null;
}

export async function writeDesktopSaveSlot(slotId: SaveSlotId, payloadJson: string): Promise<boolean> {
  if (!isDesktopRuntime()) return false;
  const ok = await invokeDesktop<boolean>('write_save_slot', { slotId, payload: payloadJson });
  return Boolean(ok);
}

export async function deleteDesktopSaveSlot(slotId: SaveSlotId): Promise<boolean> {
  if (!isDesktopRuntime()) return false;
  const ok = await invokeDesktop<boolean>('delete_save_slot', { slotId });
  return Boolean(ok);
}

export async function readDesktopActiveSlot(): Promise<number | null> {
  if (!isDesktopRuntime()) return null;
  const res = await invokeDesktop<number | null>('read_active_slot');
  return typeof res === 'number' && Number.isFinite(res) ? res : null;
}

export async function writeDesktopActiveSlot(slotId: SaveSlotId): Promise<void> {
  if (!isDesktopRuntime()) return;
  await invokeDesktop<void>('write_active_slot', { slotId });
}

// ── Steamworks Achievement & Telemetry Bridge (preserves XploreOS hostBus) ───

export function forwardMilestoneToDesktop(evt: MilestoneEvent): void {
  if (!isDesktopRuntime()) return;
  void invokeDesktop<void>('report_milestone', {
    milestoneType: evt.type,
    payloadJson: JSON.stringify(evt.payload ?? {}),
  });
}
