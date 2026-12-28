import './style.css';
import './styles/mobileSupport.css';
import Phaser from 'phaser';
import { contentRegistry } from './data/registry';
import { saveStore } from './storage/saveStore';
import { gameRuntime } from './gameState';
import { soundManager } from './audio/soundManager';
import { registerCustomMonsterTexture } from './art/fallbackGuard';
import { initHostBus } from './api/hostBus';
import { initGlyphkinApi } from './api/glyphkinApi';
import { installFullscreenHotkeys } from './platform/desktopBridge';
import { mobileSupport } from './platform/mobileSupport';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { OverworldScene } from './scenes/OverworldScene';
import { TrailMapScene } from './scenes/TrailMapScene';
import { BattleScene } from './scenes/BattleScene';
import { MultiplayerBattleScene } from './scenes/MultiplayerBattleScene';

const VALID_VISUAL_THEMES = new Set(['obsidian', 'toybox', 'fieldcraft', 'maker']);

function applyVisualThemeFromQuery(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const search = window.location?.search;
    if (!search) return;
    const raw = new URLSearchParams(search).get('visualTheme');
    if (!raw) return;
    const theme = raw.trim().toLowerCase();
    if (VALID_VISUAL_THEMES.has(theme)) {
      document.documentElement.dataset.visualTheme = theme;
    }
  } catch {
    // Ignore invalid query string gracefully
  }
}

function installFatalErrorRecovery(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  let shown = false;
  const showBanner = (message: string) => {
    if (shown) return;
    shown = true;
    const banner = document.createElement('div');
    banner.style.cssText =
      'position:fixed;inset:auto 18px 18px 18px;z-index:99999;background:#261319;border:2px solid #ff7b7b;border-radius:8px;padding:12px 16px;color:#ffe6e6;font-family:system-ui,sans-serif;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,0.65);';
    const text = document.createElement('span');
    text.textContent = `Glyphkin encountered a runtime error: ${message.slice(0, 180)}`;
    const btn = document.createElement('button');
    btn.textContent = 'Reload Game';
    btn.style.cssText =
      'padding:6px 12px;border-radius:5px;border:1px solid #ff9d9d;background:#8c2222;color:#fff;font-weight:700;cursor:pointer;flex-shrink:0;';
    btn.onclick = () => window.location.reload();
    banner.appendChild(text);
    banner.appendChild(btn);
    document.body.appendChild(banner);
  };
  window.addEventListener('error', (ev) => {
    if (ev.error instanceof Error) showBanner(ev.error.message);
  });
  window.addEventListener('unhandledrejection', (ev) => {
    const reason = ev.reason instanceof Error ? ev.reason.message : String(ev.reason ?? '');
    if (reason && !/AbortError|play\(\) request was interrupted/i.test(reason)) {
      showBanner(reason);
    }
  });
}

async function bootstrap(): Promise<void> {
  // 0. Apply optional host visual theme token override (?visualTheme=obsidian|toybox|fieldcraft|maker)
  applyVisualThemeFromQuery();
  mobileSupport.init();
  installFullscreenHotkeys();
  installFatalErrorRecovery();

  // 1. Initialize standalone Host Event Bus and Open MCP Content/Coaching API
  initHostBus();
  initGlyphkinApi();

  // 2. Restore local IndexedDB (and desktop Steam Cloud file) save & MCP mods before booting Phaser
  const [mods, saved] = await Promise.all([saveStore.loadMods(), saveStore.loadSave()]);
  contentRegistry.applyModBundle(mods);
  if (saved) {
    gameRuntime.setSave(saved);
    soundManager.applySettings(saved.settings);
  }

  // Register any custom MCP cry URLs immediately
  for (const m of mods.monsters) {
    if (m.cryUrl) {
      soundManager.registerCustomCry(m.id, m.cryUrl);
    }
  }

  // 3. Boot Phaser 3 with full-viewport responsive sizing (zero black letterbox bars on mobile & desktop)
  const initialW = Math.max(320, Math.round(window.innerWidth || 1280));
  const initialH = Math.max(320, Math.round(window.visualViewport?.height ?? window.innerHeight ?? 800));
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-root',
    width: initialW,
    height: initialH,
    backgroundColor: '#18212d',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    fps: {
      target: 60,
      forceSetTimeOut: false,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: initialW,
      height: initialH,
    },
    scene: [BootScene, TitleScene, OverworldScene, TrailMapScene, BattleScene, MultiplayerBattleScene],
  };

  const game = new Phaser.Game(config);
  gameRuntime.setGame(game);

  // Sync Phaser canvas cleanly whenever orientation, window size, or mobile viewport changes
  const syncCanvasViewport = () => {
    requestAnimationFrame(() => {
      try {
        const w = Math.max(320, Math.round(window.innerWidth || 1280));
        const h = Math.max(320, Math.round(window.visualViewport?.height ?? window.innerHeight ?? 800));
        if (game.scale.width !== w || game.scale.height !== h) {
          game.scale.resize(w, h);
        } else {
          game.scale.refresh();
        }
      } catch {
        // ignore during teardown
      }
    });
  };
  mobileSupport.subscribe(syncCanvasViewport);
  window.addEventListener('resize', syncCanvasViewport, { passive: true });

  // Hot-register any persisted custom MCP monster sprite sheets once Phaser boots
  game.events.once('ready', () => {
    for (const m of mods.monsters) {
      if (m.spriteUrl) {
        void registerCustomMonsterTexture(game, m);
      }
    }
  });
}

void bootstrap();
