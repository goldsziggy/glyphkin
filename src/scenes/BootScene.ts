import Phaser from 'phaser';
import { contentRegistry } from '../data/registry';
import { soundManager } from '../audio/soundManager';

export class BootScene extends Phaser.Scene {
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

    this.load.on('complete', () => {
      barBg.destroy();
      barFill.destroy();
      label.destroy();
    });

    // Shared world art & battle backdrop
    this.load.image('bg_home_row_battle', './assets/backgrounds/home_row_meadows_battle.webp');
    this.load.image('home_row_tiles', './assets/world/home_row_tiles.webp');
    this.load.image('scribe_dojo', './assets/world/scribe_dojo.webp');
    this.load.image('elemental_fx', './assets/vfx/elemental_fx.webp');

    // All 16 real ElevenAI compiled MVP monster atlases + Pristine Bond shiny atlases
    const mvpMonsters = contentRegistry.listMvpMonsters();
    for (const m of mvpMonsters) {
      if (!m.spriteUrl) {
        this.load.atlas(m.id, `./assets/monsters/${m.id}.webp`, `./assets/monsters/${m.id}.json`);
        this.load.atlas(
          `${m.id}_pristine`,
          `./assets/monsters/${m.id}_pristine.webp`,
          `./assets/monsters/${m.id}_pristine.json`
        );
      }
    }
  }

  create(): void {
    // Non-blocking warm preload of core typing SFX
    void soundManager.preloadCoreSfx();
    this.scene.start('TitleScene');
  }
}
