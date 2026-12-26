import type Phaser from 'phaser';
import type { BiomeId, ScreenShakeLevel, TrainerPersonaDef } from '../types';
import { soundManager } from '../audio/soundManager';
import { applyTieredCameraJuice } from '../fx/combatJuice';
import {
  getCharacterTextureKey,
  playCharacterAnim,
} from '../art/lpcCharacter';
import { SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y } from '../world/mapMetrics';
import {
  playMidBossAceCutIn,
  playPreBattleTauntOverlay,
  playTrainerConcessionAndSealCeremony,
  playVsSplashOverlay,
} from '../ui/CinematicOverlays';

/**
 * Coordinates Pokémon-style Battle Intros (Pre-Battle Taunt -> Diagonal VS Banner -> Prism Send-Out),
 * Mid-Battle Final-Ace Cut-In, Slow-Mo KO Finish, and Victory Outro + Embossed Gym Seal Ceremony.
 */
export class BattleCinematicController {
  private scene: Phaser.Scene;
  private trainer: TrainerPersonaDef | null;
  private aceCutInShown = false;
  private activeCutIn: { close: () => void } | null = null;
  private destroyed = false;

  constructor(scene: Phaser.Scene, trainer: TrainerPersonaDef | null) {
    this.scene = scene;
    this.trainer = trainer;
  }

  public getTrainer(): TrainerPersonaDef | null {
    return this.trainer;
  }

  public hasShownAceCutIn(): boolean {
    return this.aceCutInShown;
  }

  /**
   * Runs the full Trainer/Scribe Master pre-battle intro:
   * - Optional taunt box (skipped if Overworld already played the [!] challenge)
   * - Diagonal VS Portrait Split-Banner (~1.3s, instant-skippable via SPACE/ENTER)
   * - Prism Toss & Elemental Send-Out animation on the battle stage!
   */
  public async runBattleIntro(opts: {
    playerName: string;
    playerPresetId?: string;
    playerPortraitPath?: string;
    playerSquadCount: number;
    skipPreBattleTaunt?: boolean;
    playerLeadPos: { x: number; y: number };
    enemyLeadPos: { x: number; y: number };
    onPrismBurst: () => void;
  }): Promise<void> {
    if (!this.trainer || this.destroyed) {
      opts.onPrismBurst();
      return;
    }

    if (!opts.skipPreBattleTaunt) {
      soundManager.playSfx('trainer_exclamation', { gain: 0.9 });
      void soundManager.playMusic('trainer_eyes_meet');
      await playPreBattleTauntOverlay({ trainer: this.trainer });
      if (this.destroyed) return;
    }

    await playVsSplashOverlay({
      playerName: opts.playerName,
      playerPortraitPath: opts.playerPortraitPath,
      playerSquadCount: opts.playerSquadCount,
      trainer: this.trainer,
      durationMs: 1350,
    });
    if (this.destroyed) return;

    // Step C: Live LPC Boy/Girl Trainer `prism_throw` + Crystalline Release Burst on battle stage!
    await this.playPrismSendOut(
      opts.playerLeadPos,
      opts.enemyLeadPos,
      opts.onPrismBurst,
      opts.playerPresetId
    );
  }

  private playPrismSendOut(
    playerPos: { x: number; y: number },
    enemyPos: { x: number; y: number },
    onBurst: () => void,
    playerPresetId?: string
  ): Promise<void> {
    return new Promise((resolve) => {
      if (this.destroyed || !this.scene?.add || !this.scene?.tweens) {
        onBurst();
        resolve();
        return;
      }

      // Render player's chosen Boy/Girl LPC Trainer stepping forward to execute `prism_throw`!
      const charId = playerPresetId || 'boy_cobalt';
      const texKey = getCharacterTextureKey(charId);
      let trainerSprite: Phaser.GameObjects.Sprite | null = null;
      if (this.scene.textures.exists(texKey)) {
        trainerSprite = this.scene.add
          .sprite(playerPos.x - 135, playerPos.y + 8, texKey, 'prism_throw_right_0')
          .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
          .setScale(2.5)
          .setDepth(24);
        playCharacterAnim(trainerSprite, this.scene, charId, 'prism_throw', 'right', true);
      }

      soundManager.playSfx('prism_throw_pop', { gain: 0.9 });

      const spawnToss = (fromX: number, fromY: number, toX: number, toY: number, color: number) => {
        const prism = this.scene.add
          .polygon(fromX, fromY, [0, -11, 8, 0, 0, 11, -8, 0], color, 0.98)
          .setStrokeStyle(2, 0xffffff, 1)
          .setDepth(325);
        this.scene.tweens.add({
          targets: prism,
          x: toX,
          y: toY - 56,
          angle: 360,
          duration: 310,
          ease: 'Quad.easeOut',
          onComplete: () => {
            const burst = this.scene.add
              .circle(toX, toY - 56, 18, color, 0.45)
              .setStrokeStyle(4, 0xffffff, 0.98)
              .setDepth(326);
            prism.destroy();
            this.scene.tweens.add({
              targets: burst,
              scaleX: 3.1,
              scaleY: 3.1,
              alpha: 0,
              duration: 280,
              ease: 'Cubic.easeOut',
              onComplete: () => burst.destroy(),
            });
          },
        });
      };

      spawnToss(playerPos.x - 125, playerPos.y - 54, playerPos.x, playerPos.y, 0x7ef7ff);
      spawnToss(enemyPos.x + 150, enemyPos.y - 40, enemyPos.x, enemyPos.y, 0xffd754);

      this.scene.time.delayedCall(310, () => {
        if (!this.destroyed) onBurst();
      });
      this.scene.time.delayedCall(620, () => {
        if (trainerSprite && trainerSprite.active) {
          this.scene.tweens.add({
            targets: trainerSprite,
            x: playerPos.x - 240,
            alpha: 0,
            duration: 220,
            ease: 'Quad.easeIn',
            onComplete: () => trainerSprite?.destroy(),
          });
        }
        resolve();
      });
    });
  }

  /**
   * Triggers the sleek Mid-Battle Last-Ace Cut-In Strip once when the Trainer/Gym Master's
   * Signature Ace enters or drops <= 50% HP, and boosts music shimmer intensity!
   */
  public triggerAceCutInIfNeeded(shouldTrigger: boolean): boolean {
    if (!this.trainer || this.aceCutInShown || !shouldTrigger || this.destroyed) {
      return false;
    }
    this.aceCutInShown = true;
    this.activeCutIn?.close();
    soundManager.playSfx('wild_alert', { gain: 0.8 });
    soundManager.setFlowShimmer(true);
    this.activeCutIn = playMidBossAceCutIn({ trainer: this.trainer });
    return true;
  }

  public dismissAceCutIn(markShown = false): void {
    if (markShown) {
      this.aceCutInShown = true;
    }
    this.activeCutIn?.close();
    this.activeCutIn = null;
  }

  /**
   * Climactic KO Slow-Mo Finish -> Victory Fanfare -> Trainer Concession -> Gym Seal Ceremony.
   */
  public async runVictoryOutro(opts: {
    biome: BiomeId;
    squadIds: string[];
    playerPresetId?: string;
    playerName?: string;
    playerStagePos?: { x: number; y: number };
    peakWpm: number;
    accuracyPct: number;
    parriesLanded: number;
    screenShake?: ScreenShakeLevel;
    unlockedPerkText?: string;
  }): Promise<void> {
    if (!this.trainer || this.destroyed) return;

    // Step A: Slow-Mo Final KO boom & 1.07x camera focus punch
    soundManager.playSfx('ko_slowmo_boom', { gain: 0.96 });
    applyTieredCameraJuice(this.scene, 'ko', opts.screenShake, 1);

    // Step A2: Spawn player's chosen Boy/Girl LPC Trainer doing `victory_emote` cheer beside squad!
    const charId = opts.playerPresetId || 'boy_cobalt';
    const texKey = getCharacterTextureKey(charId);
    let cheerSprite: Phaser.GameObjects.Sprite | null = null;
    if (this.scene?.textures?.exists(texKey) && opts.playerStagePos) {
      cheerSprite = this.scene.add
        .sprite(opts.playerStagePos.x - 120, opts.playerStagePos.y + 6, texKey, 'victory_emote_down_0')
        .setOrigin(SPRITE_ORIGIN_X, SPRITE_ORIGIN_Y)
        .setScale(2.4)
        .setDepth(24);
      playCharacterAnim(cheerSprite, this.scene, charId, 'victory_emote', 'down', true);
    }

    // Cut battle music and roll triumphant victory fanfare / gym anthem
    const isBoss = this.trainer.rank === 'scribe_boss';
    await new Promise<void>((r) => {
      this.scene.time.delayedCall(420, () => r());
    });
    if (this.destroyed) {
      cheerSprite?.destroy();
      return;
    }

    void soundManager.playMusic(isBoss ? 'victory_gym_seal_anthem' : 'victory_trainer_fanfare');

    // Step B + C: Defeated Trainer Concession + Embossed Gym Seal Stamp Ceremony
    await playTrainerConcessionAndSealCeremony({
      trainer: this.trainer,
      isScribeBoss: isBoss,
      biome: opts.biome,
      squadIds: opts.squadIds,
      playerPresetId: charId,
      playerName: opts.playerName,
      peakWpm: opts.peakWpm,
      accuracyPct: opts.accuracyPct,
      parriesLanded: opts.parriesLanded,
      unlockedPerkText: opts.unlockedPerkText,
    });
    cheerSprite?.destroy();
  }

  public destroy(): void {
    this.destroyed = true;
    this.activeCutIn?.close();
    this.activeCutIn = null;
  }
}
