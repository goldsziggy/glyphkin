import Phaser from 'phaser';
import { contentRegistry } from '../data/registry';
import { soundManager } from '../audio/soundManager';
import { gameRuntime } from '../gameState';
import {
  CORE_STARTER_IDS,
  assetStreamer,
  type BiomeAssetStreamer,
} from '../art/assetStreamer';
import { queueLivingWorldAtlas } from '../art/livingWorldPlugin';

export class BootScene extends Phaser.Scene {
  private preloadedMonsterIds: string[] = [];

  constructor() {
    super('BootScene');
  }

  preload(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Minimal crisp sunlit loading screen (zero external dependencies)
    this.cameras.main.setBackgroundColor('#18212d');
    const barBg = this.add.rectangle(w / 2, h / 2 + 24, 380, 18, 0x10161f).setStrokeStyle(2, 0xb88a4a);
    const barFill = this.add.rectangle(w / 2 - 186, h / 2 + 24, 0, 12, 0x2ee877).setOrigin(0, 0.5);
    const label = this.add
      .text(w / 2, h / 2 - 14, 'LOADING GLYPHKIN...', {
        fontFamily: 'Consolas, monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f5efe0',
      })
      .setOrigin(0.5);

    this.load.on('progress', (val: number) => {
      barFill.width = Math.max(4, Math.floor(372 * val));
    });

    // Silently tolerate optional assets (e.g. aether_poise_fx before Phase 3 art pack)
    this.load.on('loaderror', () => {
      // Handled gracefully by fallbackGuard / optional VFX checks
    });

    this.load.on('complete', () => {
      barBg.destroy();
      barFill.destroy();
      label.destroy();
    });

    // 1. Ultra-lean cold-boot art: Title panorama, Region 1 illustrated map, battle backdrop & core VFX (< 3.0 MB)
    //    Walkable Gym/Dojo interiors, World Region Map, and Regions 2–6 stream seamlessly on demand via assetStreamer.
    this.load.image('bg_title_panorama', './assets/backgrounds/title_panorama.webp');
    this.load.image('ow_map_HomeRowMeadows', './assets/world/map_home_row_meadows.webp');
    this.load.image('bg_home_row_battle', './assets/backgrounds/home_row_meadows_battle.webp');
    this.load.image('elemental_fx', './assets/vfx/elemental_fx.webp');
    this.load.image('aether_poise_fx', './assets/vfx/aether_poise_fx.webp');
    queueLivingWorldAtlas(this);

    // 2. Cold-boot monster set: 3 base starters + saved active squad ONLY
    //    (Act 1 wilds & Regions 2-6 stream seamlessly on demand via assetStreamer.ensureBiomeLoaded!)
    const bootIds = new Set<string>([...CORE_STARTER_IDS]);
    const save = gameRuntime.save;
    if (save) {
      for (const member of save.party) {
        if (member.monsterId) bootIds.add(member.monsterId);
      }
      if (save.activeRunSnapshot) {
        for (const member of save.activeRunSnapshot.squad) {
          if (member.monsterId) bootIds.add(member.monsterId);
        }
      }
    }

    this.preloadedMonsterIds = [];
    for (const id of bootIds) {
      const def = contentRegistry.getMonster(id);
      if (def?.spriteUrl) continue;
      this.preloadedMonsterIds.push(id);
      this.load.atlas(id, `./assets/monsters/${id}.webp`, `./assets/monsters/${id}.json`);
    }
  }

  create(): void {
    assetStreamer.registerPreloaded(this, this.preloadedMonsterIds);
    if (typeof window !== 'undefined') {
      (window as unknown as { __glyphkinAssetStreamer?: BiomeAssetStreamer }).__glyphkinAssetStreamer =
        assetStreamer;
    }

    // Non-blocking warm preload of core typing SFX
    void soundManager.preloadCoreSfx();
    this.scene.start('TitleScene');
  }
}
