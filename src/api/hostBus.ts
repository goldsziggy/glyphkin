import type { GlyphkinHostInterface, MilestoneEvent, MilestoneType } from '../types';
import { forwardMilestoneToDesktop } from '../platform/desktopBridge';

function dispatchMilestoneEvent(evt: MilestoneEvent): void {
  if (typeof window === 'undefined') return;

  const host = window.GlyphkinHost;

  if (typeof host?.onMilestone === 'function') {
    try {
      host.onMilestone(evt);
    } catch {
      // Isolate host handler errors from game runtime
    }
  }

  if (Array.isArray(host?.listeners)) {
    for (const listener of [...host.listeners]) {
      if (typeof listener !== 'function') continue;
      try {
        listener(evt);
      } catch {
        // Isolate individual listener errors
      }
    }
  }

  if (window.parent && typeof window.parent.postMessage === 'function') {
    try {
      window.parent.postMessage(evt, '*');
    } catch {
      // Ignore cross-origin or sandboxed postMessage restrictions
    }
  }

  if (typeof CustomEvent === 'function' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent<MilestoneEvent>('glyphkin:milestone', { detail: evt }));
    } catch {
      // Ignore synthetic dispatch failures in non-DOM test environments
    }
  }

  // Forward to Tauri desktop / Steamworks achievement bridge when running natively (no-op on web/XploreOS)
  forwardMilestoneToDesktop(evt);
}

/**
 * Ensures `window.GlyphkinHost` exists with a `listeners` array and `emit` helper
 * without overwriting a host-supplied `onMilestone` handler.
 */
export function initHostBus(): GlyphkinHostInterface {
  if (typeof window === 'undefined') {
    return {
      listeners: [],
      emit: dispatchMilestoneEvent,
    };
  }

  if (!window.GlyphkinHost || typeof window.GlyphkinHost !== 'object') {
    window.GlyphkinHost = {
      listeners: [],
      emit: dispatchMilestoneEvent,
    };
  } else {
    if (!Array.isArray(window.GlyphkinHost.listeners)) {
      window.GlyphkinHost.listeners = [];
    }
    if (typeof window.GlyphkinHost.emit !== 'function') {
      window.GlyphkinHost.emit = dispatchMilestoneEvent;
    }
  }

  return window.GlyphkinHost;
}

/**
 * Emits a neutral standalone milestone event across `window.GlyphkinHost`,
 * `window.parent.postMessage`, and a `CustomEvent('glyphkin:milestone')` on `window`.
 */
export function emitMilestone(
  type: MilestoneType,
  payload: Record<string, unknown> = {}
): MilestoneEvent {
  const evt: MilestoneEvent = {
    source: 'glyphkin',
    event: 'glyphkin:milestone',
    type,
    timestamp: Date.now(),
    payload: { ...payload },
  };

  dispatchMilestoneEvent(evt);
  return evt;
}
