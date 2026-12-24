import type Phaser from 'phaser';
import type { ElementType, MonsterDefinition } from '../types';
import { ensurePristineAtlasTexture } from './pristineRemapper';

const ELEMENT_COLORS: Record<ElementType, { primary: string; accent: string; dark: string }> = {
  Ember: { primary: '#ff7033', accent: '#ffd166', dark: '#5e1a0c' },
  Tide: { primary: '#38a3ff', accent: '#9df2ff', dark: '#113a66' },
  Volt: { primary: '#ffd43b', accent: '#fff7ad', dark: '#634808' },
  Terra: { primary: '#63b848', accent: '#c5e884', dark: '#24471b' },
  Gloom: { primary: '#7d5fff', accent: '#c7b8ff', dark: '#281859' },
};

const FRAME_NAMES = ['idle', 'attack', 'hit', 'happy'] as const;

export function getMonsterTextureKey(monsterId: string, pristine = false): string {
  return pristine ? `${monsterId}_pristine` : monsterId;
}

/**
 * Minimal in-memory procedural texture guard ONLY for custom MCP monsters that omit a spriteUrl.
 * All 16 MVP monsters load their real compiled ElevenAI WebP atlases.
 */
export function ensureMonsterTexture(
  scene: Phaser.Scene,
  monster: MonsterDefinition,
  pristine = false
): string {
  const key = getMonsterTextureKey(monster.id, pristine);
  if (scene.textures.exists(key)) return key;

  // Runtime Pristine Bond palette remapper (< 1.5ms on canvas — zero duplicate _pristine.webp files!)
  if (pristine && scene.textures.exists(monster.id)) {
    return ensurePristineAtlasTexture(scene, monster.id, monster.element);
  }

  // Never poison the canonical atlas key `key` so assetStreamer can still load the real WebP atlas!
  const fallbackKey = `${key}__fallback`;
  if (scene.textures.exists(fallbackKey)) return fallbackKey;

  // Generate clean 128x128 4-frame procedural placeholder for custom MCP monsters or pre-stream ticks
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return fallbackKey;

  const colors = ELEMENT_COLORS[monster.element] ?? ELEMENT_COLORS.Ember;
  const offsets: Array<[number, number]> = [
    [0, 0],
    [64, 0],
    [0, 64],
    [64, 64],
  ];

  for (let i = 0; i < 4; i++) {
    const [ox, oy] = offsets[i];
    const bounceY = i === 3 ? -3 : i === 2 ? 2 : 0;
    const lungeX = i === 1 ? -4 : i === 2 ? 4 : 0;

    // Rounded body pinned to y = 58
    ctx.fillStyle = '#181c24';
    ctx.fillRect(ox + 15 + lungeX, oy + 20 + bounceY, 34, 39);
    ctx.fillStyle = pristine ? colors.accent : colors.primary;
    ctx.fillRect(ox + 17 + lungeX, oy + 22 + bounceY, 30, 35);
    ctx.fillStyle = colors.dark;
    ctx.fillRect(ox + 17 + lungeX, oy + 46 + bounceY, 30, 11);

    // Eyes & signature glyph
    ctx.fillStyle = '#ffffff';
    if (i === 2) {
      // Hit squint
      ctx.fillRect(ox + 22 + lungeX, oy + 32 + bounceY, 5, 2);
      ctx.fillRect(ox + 35 + lungeX, oy + 32 + bounceY, 5, 2);
    } else {
      ctx.fillRect(ox + 22 + lungeX, oy + 30 + bounceY, 4, 5);
      ctx.fillRect(ox + 36 + lungeX, oy + 30 + bounceY, 4, 5);
      ctx.fillStyle = '#12171f';
      ctx.fillRect(ox + 23 + lungeX, oy + 32 + bounceY, 2, 3);
      ctx.fillRect(ox + 37 + lungeX, oy + 32 + bounceY, 2, 3);
    }

    ctx.fillStyle = '#fff9e6';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText((monster.glyph || monster.name[0] || '?').slice(0, 2), ox + 32 + lungeX, oy + 53 + bounceY);
  }

  const tex = scene.textures.addCanvas(fallbackKey, canvas);
  if (tex) {
    tex.add('idle', 0, 0, 0, 64, 64);
    tex.add('attack', 0, 64, 0, 64, 64);
    tex.add('hit', 0, 0, 64, 64, 64);
    tex.add('happy', 0, 64, 64, 64, 64);
  }
  return fallbackKey;
}

/**
 * Hot-registers a custom MCP monster's base64/URL 2x2 sprite sheet into Phaser TextureManager
 * with #FF00FF chroma-key removal and 4-frame quadrant slicing.
 */
export async function registerCustomMonsterTexture(
  game: Phaser.Game,
  monster: MonsterDefinition
): Promise<boolean> {
  const spriteUrl = monster.spriteUrl;
  if (!spriteUrl || typeof document === 'undefined') return false;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 128;
        const h = 128;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(false);
          return;
        }
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          if (r > 180 && b > 180 && g < 90) {
            d[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);

        if (game.textures.exists(monster.id)) {
          game.textures.remove(monster.id);
        }
        const tex = game.textures.addCanvas(monster.id, canvas);
        if (tex) {
          const rects: Array<[string, number, number]> = [
            [FRAME_NAMES[0], 0, 0],
            [FRAME_NAMES[1], 64, 0],
            [FRAME_NAMES[2], 0, 64],
            [FRAME_NAMES[3], 64, 64],
          ];
          for (const [name, rx, ry] of rects) {
            tex.add(name, 0, rx, ry, 64, 64);
          }
        }
        resolve(true);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = spriteUrl;
  });
}
