/**
 * Universal LPC Revised Character Atlas Loader & Phaser Animation Helper
 *
 * Registers crisp 4-directional animations (idle, walk, run, prism_throw, victory_emote)
 * for any compiled CC0 / OGA-BY 3.0 character atlas in public/assets/characters/<id>.webp.
 */

import type Phaser from 'phaser';
import {
  CHARACTER_ANIM_CONFIGS,
  type CharacterAnimAction,
  type CharacterDirection,
} from '../types';

const DIRECTIONS: readonly CharacterDirection[] = ['up', 'left', 'down', 'right'];
const ACTIONS: readonly CharacterAnimAction[] = [
  'idle',
  'walk',
  'run',
  'prism_throw',
  'victory_emote',
];

export function getCharacterTextureKey(charId: string): string {
  return `lpc_${charId}`;
}

export function getCharacterAnimKey(
  charId: string,
  action: CharacterAnimAction,
  dir: CharacterDirection
): string {
  return `lpc_${charId}:${action}_${dir}`;
}

/**
 * Queues a character's lossless WebP atlas in a scene's preload() phase if not already loaded.
 */
export function queueCharacterAtlas(scene: Phaser.Scene, charId: string): void {
  const key = getCharacterTextureKey(charId);
  if (scene.textures.exists(key)) return;
  scene.load.atlas(
    key,
    `./assets/characters/${charId}.webp`,
    `./assets/characters/${charId}.json`
  );
}

/**
 * Streams a character atlas dynamically at runtime (e.g. when hot-swapping via Traveler's Mirror)
 * and invokes `onReady` once the texture & animations are registered.
 */
export function loadCharacterAtlasLive(
  scene: Phaser.Scene,
  charId: string,
  onReady?: (textureKey: string) => void
): void {
  const key = getCharacterTextureKey(charId);
  if (scene.textures.exists(key)) {
    ensureCharacterAnimations(scene, charId);
    onReady?.(key);
    return;
  }
  const notifyIfReady = () => {
    if (scene.textures.exists(key)) {
      ensureCharacterAnimations(scene, charId);
      onReady?.(key);
    }
  };
  const startAtlasLoad = () => {
    if (!scene?.load || !scene?.textures || !scene?.sys) return;
    if (scene.textures.exists(key)) {
      notifyIfReady();
      return;
    }
    if (scene.load.isLoading()) {
      scene.load.once('complete', () => setTimeout(startAtlasLoad, 0));
      return;
    }
    scene.load.atlas(
      key,
      `./assets/characters/${charId}.webp`,
      `./assets/characters/${charId}.json`
    );
    scene.load.once(`filecomplete-atlasjson-${key}`, notifyIfReady);
    scene.load.once('complete', notifyIfReady);
    scene.load.start();
  };
  startAtlasLoad();
}

/**
 * Registers all 20 directional LPC animations (4 dirs x 5 actions) for a loaded character texture.
 */
export function ensureCharacterAnimations(scene: Phaser.Scene, charId: string): boolean {
  const texKey = getCharacterTextureKey(charId);
  if (!scene.textures.exists(texKey)) return false;
  const tex = scene.textures.get(texKey);

  for (const action of ACTIONS) {
    const cfg = CHARACTER_ANIM_CONFIGS[action];
    for (const dir of DIRECTIONS) {
      const animKey = getCharacterAnimKey(charId, action, dir);
      if (scene.anims.exists(animKey)) continue;

      const frames: Phaser.Types.Animations.AnimationFrame[] = [];
      for (let i = 0; i < cfg.frameCount; i++) {
        const frameName = `${action}_${dir}_${i}`;
        if (tex.has(frameName)) {
          frames.push({ key: texKey, frame: frameName });
        }
      }
      if (frames.length === 0) continue;

      scene.anims.create({
        key: animKey,
        frames,
        frameRate: cfg.fps,
        repeat: cfg.repeat,
      });
    }
  }
  return true;
}

/**
 * Plays a directional LPC animation on a Phaser Sprite cleanly, avoiding redundant restarts.
 */
export function playCharacterAnim(
  sprite: Phaser.GameObjects.Sprite | null | undefined,
  scene: Phaser.Scene,
  charId: string,
  action: CharacterAnimAction,
  dir: CharacterDirection,
  forceRestart = false
): boolean {
  if (!sprite || !sprite.active) return false;
  const texKey = getCharacterTextureKey(charId);
  if (!scene.textures.exists(texKey)) return false;

  ensureCharacterAnimations(scene, charId);
  const animKey = getCharacterAnimKey(charId, action, dir);
  if (!scene.anims.exists(animKey)) return false;

  if (sprite.texture.key !== texKey) {
    sprite.setTexture(texKey, `${action}_${dir}_0`);
  }
  if (forceRestart || sprite.anims.currentAnim?.key !== animKey || !sprite.anims.isPlaying) {
    sprite.anims.play(animKey, !forceRestart);
  }
  return true;
}
