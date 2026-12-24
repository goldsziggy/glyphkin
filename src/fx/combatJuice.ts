import type Phaser from 'phaser';
import type { ElementType, MoveElement, ScreenShakeLevel } from '../types';

export type ImpactTier = 'quick' | 'heavy' | 'super' | 'stagger' | 'parry' | 'ko';

export interface TieredImpactProfile {
  hitStopMs: number;
  shakePx: number;
  shakeDurationMs: number;
  zoomPunch: number;
  whiteFlashMs: number;
}

export const TIERED_IMPACT_PROFILES: Record<ImpactTier, TieredImpactProfile> = {
  quick: {
    hitStopMs: 45,
    shakePx: 2,
    shakeDurationMs: 85,
    zoomPunch: 0.015,
    whiteFlashMs: 75,
  },
  heavy: {
    hitStopMs: 85,
    shakePx: 5,
    shakeDurationMs: 145,
    zoomPunch: 0.032,
    whiteFlashMs: 105,
  },
  super: {
    hitStopMs: 85,
    shakePx: 5.5,
    shakeDurationMs: 160,
    zoomPunch: 0.038,
    whiteFlashMs: 115,
  },
  stagger: {
    hitStopMs: 130,
    shakePx: 8,
    shakeDurationMs: 220,
    zoomPunch: 0.05,
    whiteFlashMs: 140,
  },
  parry: {
    hitStopMs: 90,
    shakePx: 3.5,
    shakeDurationMs: 120,
    zoomPunch: 0.026,
    whiteFlashMs: 0,
  },
  ko: {
    hitStopMs: 180,
    shakePx: 9,
    shakeDurationMs: 260,
    zoomPunch: 0.07,
    whiteFlashMs: 160,
  },
};

export function getScreenShakeMultiplier(level?: ScreenShakeLevel): number {
  if (level === 'off') return 0;
  if (level === 'full') return 1.0;
  return 0.45; // Default 'subtle' for comfortable kid play
}

const PROJECTILE_COLORS: Record<MoveElement, [number, number]> = {
  Ember: [0xff7733, 0xffe484],
  Tide: [0x38c2ff, 0xd4f6ff],
  Volt: [0xffe042, 0xffffff],
  Terra: [0x70d95b, 0xffe394],
  Gloom: [0xa78bfa, 0xf2d9ff],
  Universal: [0xf5d47a, 0x7ef7ff],
  Neutral: [0xffe49c, 0xffffff],
};

/**
 * Applies a directional camera punch & screen-shake respecting the player's
 * Screen Shake accessibility setting ('full' | 'subtle' | 'off').
 */
export function applyTieredCameraJuice(
  scene: Phaser.Scene,
  tier: ImpactTier,
  shakeLevel: ScreenShakeLevel | undefined,
  dirX = 1
): number {
  const prof = TIERED_IMPACT_PROFILES[tier];
  const mult = getScreenShakeMultiplier(shakeLevel);
  const cam = scene.cameras?.main;
  if (cam && mult > 0) {
    const viewportW = cam.width || 1280;
    const normalizedIntensity = Math.min(0.018, (prof.shakePx * mult) / viewportW);
    if (normalizedIntensity > 0.0005) {
      cam.shake(prof.shakeDurationMs, normalizedIntensity);
    }
    const zoomDelta = prof.zoomPunch * (shakeLevel === 'full' ? 1.0 : 0.65);
    if (zoomDelta > 0.003) {
      scene.tweens.killTweensOf(cam);
      const targetZoom = Math.min(1.08, 1.0 + zoomDelta);
      cam.setZoom(targetZoom);
      // Slight directional offset nudge that snaps back cleanly
      const nudgeX = Math.round(dirX * prof.shakePx * mult * 1.1);
      cam.scrollX = nudgeX;
      scene.tweens.add({
        targets: cam,
        zoom: 1.0,
        scrollX: 0,
        duration: Math.max(150, Math.round(prof.shakeDurationMs * 1.35)),
        ease: 'Cubic.easeOut',
      });
    }
  }
  return prof.hitStopMs;
}

/**
 * Launches a fast elemental projectile streak from the attacker / card zone straight into the target.
 */
export function launchElementalProjectileTrail(
  scene: Phaser.Scene,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  element: MoveElement
): void {
  const [primary, core] = PROJECTILE_COLORS[element] ?? PROJECTILE_COLORS.Neutral;
  const ang = Math.atan2(toY - fromY, toX - fromX);
  const bolt = scene.add
    .ellipse(fromX, fromY, 30, 10, primary, 0.95)
    .setStrokeStyle(2, core, 0.95)
    .setRotation(ang)
    .setDepth(312);
  const halo = scene.add
    .circle(fromX, fromY, 13, core, 0.48)
    .setDepth(311);

  scene.tweens.add({
    targets: [bolt, halo],
    x: toX,
    y: toY,
    duration: 135,
    ease: 'Cubic.easeIn',
    onComplete: () => {
      bolt.destroy();
      halo.destroy();
    },
  });
}

/**
 * Deflects an incoming enemy projectile diagonally off-screen with metallic golden clash sparks.
 */
export function launchParryDeflectProjectile(
  scene: Phaser.Scene,
  clashX: number,
  clashY: number,
  enemyElement: ElementType
): void {
  const [primary] = PROJECTILE_COLORS[enemyElement] ?? PROJECTILE_COLORS.Neutral;
  const orb = scene.add
    .circle(clashX, clashY, 14, primary, 0.95)
    .setStrokeStyle(3, 0xffe46b, 1)
    .setDepth(324);

  scene.tweens.add({
    targets: orb,
    x: clashX + 340,
    y: clashY - 290,
    scaleX: 0.35,
    scaleY: 0.35,
    alpha: 0,
    duration: 310,
    ease: 'Cubic.easeOut',
    onComplete: () => orb.destroy(),
  });
}
