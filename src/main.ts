import './style.css';
import Phaser from 'phaser';
import { contentRegistry } from './data/registry';
import { saveStore } from './storage/saveStore';
import { gameRuntime } from './gameState';
import { soundManager } from './audio/soundManager';
import { registerCustomMonsterTexture } from './art/fallbackGuard';
import { initHostBus } from './api/hostBus';
import { initGlyphkinApi } from './api/glyphkinApi';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { OverworldScene } from './scenes/OverworldScene';
import { BattleScene } from './scenes/BattleScene';

async function bootstrap(): Promise<void> {
  // 1. Initialize standalone Host Event Bus and Open MCP Content/Coaching API
  initHostBus();
  initGlyphkinApi();

  // 2. Restore local IndexedDB save & MCP mods before booting Phaser
  const [mods, saved] = await Promise.all([saveStore.loadMods(), saveStore.loadSave()]);
  contentRegistry.applyModBundle(mods);
  if (saved) {
    gameRuntime.setSave(saved);
    soundManager.setMuted(saved.settings.muted);
    soundManager.setVolume(saved.settings.masterVolume);
  }

  // Register any custom MCP cry URLs immediately
  for (const m of mods.monsters) {
    if (m.cryUrl) {
      soundManager.registerCustomCry(m.id, m.cryUrl);
    }
  }

  // 3. Boot Phaser 3 with automatic Canvas 2D fallback & crisp pixel art settings
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-root',
    width: 1280,
    height: 800,
    backgroundColor: '#18212d',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    fps: {
      target: 60,
      forceSetTimeOut: false,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1280,
      height: 800,
    },
    scene: [BootScene, TitleScene, OverworldScene, BattleScene],
  };

  const game = new Phaser.Game(config);
  gameRuntime.setGame(game);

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
