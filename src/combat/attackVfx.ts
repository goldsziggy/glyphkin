import type Phaser from 'phaser';
import type { ElementType, MoveDefinition, MoveElement, ScreenShakeLevel } from '../types';
import type { SfxId } from '../audio/soundManager';
import { getScreenShakeMultiplier } from '../fx/combatJuice';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export type VfxPatternId =
  | 'slash'
  | 'cross_slash'
  | 'lance'
  | 'pop_burst'
  | 'solar_flare'
  | 'steam_cone'
  | 'pillar'
  | 'meteor'
  | 'crescent_wave'
  | 'shock_rings'
  | 'vortex'
  | 'rain'
  | 'beam'
  | 'nova'
  | 'wings'
  | 'dart_volley'
  | 'wave_crest'
  | 'bubbles'
  | 'ice_shards'
  | 'zigzag_bolt'
  | 'sky_thunder'
  | 'chain_arc'
  | 'spikes'
  | 'quake_fissure'
  | 'gears'
  | 'vines'
  | 'spectral_eye'
  | 'soul_drain'
  | 'eclipse'
  | 'glyph_storm'
  | 'buff_aura'
  | 'hex_shield'
  | 'parry_aegis';

export interface MoveVfxRecipe {
  pattern: VfxPatternId;
  primary: number;
  secondary: number;
  accent: number;
  sfx: SfxId;
  /** 0.7..1.6 visual scale multiplier */
  scale: number;
  /** Camera shake intensity (0 = none, 0.004 = light, 0.014 = epic) */
  shake: number;
  /** Camera zoom punch delta (e.g. 0.03 -> 1.03x) */
  zoomPunch: number;
  /** Hitstop freeze duration in ms */
  hitStopMs: number;
  /** Brief tinted screen flash alpha (0..0.32) */
  flashAlpha: number;
  /** Self-targeted support aura or hybrid target+self effect */
  selfEffect?: 'aura' | 'shield' | 'heal' | 'speed';
  /** Number of hits / streaks / projectiles */
  count?: number;
}

const PALETTES: Record<MoveElement | 'Wild', [number, number, number]> = {
  Ember: [0xff6b2b, 0xffbe3d, 0xfff2c2],
  Tide: [0x29b6f6, 0x7ce8ff, 0xe8fbff],
  Volt: [0xffe042, 0xfff799, 0x70f3ff],
  Terra: [0x6fd457, 0xc79b52, 0xe8ffd1],
  Gloom: [0x9f7aea, 0x5c36b8, 0xf2d9ff],
  Universal: [0xf0c975, 0x7ce8ff, 0xfff8e6],
  Neutral: [0xffe078, 0xdbe6f5, 0xffffff],
  Wild: [0x7ef7ff, 0xffd754, 0xff75c3],
};

function r(
  pattern: VfxPatternId,
  el: MoveElement,
  sfx: SfxId,
  overrides: Partial<MoveVfxRecipe> = {}
): MoveVfxRecipe {
  const [primary, secondary, accent] = PALETTES[el] ?? PALETTES.Neutral;
  return {
    pattern,
    primary,
    secondary,
    accent,
    sfx,
    scale: 1.0,
    shake: 0.005,
    zoomPunch: 0.018,
    hitStopMs: 42,
    flashAlpha: 0,
    ...overrides,
  };
}

/**
 * Explicit bespoke visual choreography for ALL 100 canonical Glyphkin moves.
 * Every move ID has its own tailored pattern, palette accent, screen-shake,
 * zoom punch, hitstop, and ElevenLabs SFX cue.
 */
export const MOVE_VFX_RECIPES: Record<string, MoveVfxRecipe> = {
  // ===== EMBER (16) =====
  emb_01: r('slash', 'Ember', 'vfx_ember_slash', { scale: 0.95, shake: 0.004, hitStopMs: 36 }),
  emb_02: r('cross_slash', 'Ember', 'vfx_ember_slash', { scale: 1.0, shake: 0.005, count: 2 }),
  emb_03: r('lance', 'Ember', 'vfx_ember_slash', { scale: 1.05, shake: 0.005, primary: 0xff5226 }),
  emb_04: r('pop_burst', 'Ember', 'vfx_ember_slash', { scale: 1.0, count: 3, shake: 0.006 }),
  emb_05: r('solar_flare', 'Ember', 'vfx_ember_blast', { scale: 1.2, shake: 0.007, zoomPunch: 0.028, flashAlpha: 0.24, hitStopMs: 56 }),
  emb_06: r('steam_cone', 'Ember', 'vfx_ember_blast', { scale: 1.15, secondary: 0xdff6ff, shake: 0.006, hitStopMs: 52 }),
  emb_07: r('pillar', 'Ember', 'vfx_ember_blast', { scale: 1.25, count: 2, shake: 0.008, zoomPunch: 0.03, hitStopMs: 60 }),
  emb_08: r('meteor', 'Ember', 'vfx_ember_blast', { scale: 1.25, primary: 0xe63e18, shake: 0.01, zoomPunch: 0.034, hitStopMs: 68 }),
  emb_09: r('crescent_wave', 'Ember', 'vfx_ember_blast', { scale: 1.3, shake: 0.009, zoomPunch: 0.032, flashAlpha: 0.14, hitStopMs: 62 }),
  emb_10: r('shock_rings', 'Ember', 'vfx_ember_blast', { scale: 1.25, count: 3, shake: 0.009, zoomPunch: 0.03 }),
  emb_11: r('vortex', 'Ember', 'vfx_ember_slash', { scale: 1.1, shake: 0.006, count: 5 }),
  emb_12: r('buff_aura', 'Ember', 'vfx_buff_aura', { scale: 1.1, shake: 0.002, zoomPunch: 0.015, hitStopMs: 0, selfEffect: 'aura' }),
  emb_13: r('rain', 'Ember', 'vfx_ember_slash', { scale: 1.15, count: 8, shake: 0.006 }),
  emb_14: r('beam', 'Ember', 'vfx_ember_blast', { scale: 1.2, primary: 0xffd24d, secondary: 0xfff5ba, selfEffect: 'heal', flashAlpha: 0.14 }),
  emb_15: r('nova', 'Ember', 'vfx_ember_blast', { scale: 1.5, shake: 0.014, zoomPunch: 0.048, flashAlpha: 0.28, hitStopMs: 88 }),
  emb_16: r('wings', 'Ember', 'vfx_ember_blast', { scale: 1.55, primary: 0xff7b29, secondary: 0xffe46b, selfEffect: 'heal', shake: 0.013, zoomPunch: 0.05, flashAlpha: 0.24, hitStopMs: 85 }),

  // ===== TIDE (16) =====
  tid_01: r('dart_volley', 'Tide', 'vfx_tide_splash', { scale: 0.9, count: 3, shake: 0.003, hitStopMs: 34 }),
  tid_02: r('crescent_wave', 'Tide', 'vfx_tide_splash', { scale: 0.95, selfEffect: 'heal', shake: 0.004 }),
  tid_03: r('rain', 'Tide', 'vfx_tide_splash', { scale: 0.95, count: 6, shake: 0.004 }),
  tid_04: r('steam_cone', 'Tide', 'vfx_tide_splash', { scale: 1.0, primary: 0x3ec8ff, secondary: 0xbaf2ff, shake: 0.004 }),
  tid_05: r('meteor', 'Tide', 'vfx_tide_wave', { scale: 1.05, primary: 0x38b6ff, secondary: 0x99f0ff, shake: 0.007, hitStopMs: 52 }),
  tid_06: r('cross_slash', 'Tide', 'vfx_tide_wave', { scale: 1.15, count: 2, shake: 0.007, zoomPunch: 0.025 }),
  tid_07: r('shock_rings', 'Tide', 'vfx_tide_wave', { scale: 1.2, count: 4, shake: 0.007, zoomPunch: 0.024 }),
  tid_08: r('pillar', 'Tide', 'vfx_tide_wave', { scale: 1.25, primary: 0x1e88e5, secondary: 0x7ce8ff, shake: 0.009, zoomPunch: 0.032, hitStopMs: 62 }),
  tid_09: r('wave_crest', 'Tide', 'vfx_tide_wave', { scale: 1.3, shake: 0.01, zoomPunch: 0.035, flashAlpha: 0.14, hitStopMs: 64 }),
  tid_10: r('beam', 'Tide', 'vfx_tide_wave', { scale: 1.25, shake: 0.009, zoomPunch: 0.032, hitStopMs: 60 }),
  tid_11: r('rain', 'Tide', 'vfx_tide_splash', { scale: 1.2, count: 10, shake: 0.005 }),
  tid_12: r('buff_aura', 'Tide', 'vfx_buff_aura', { scale: 1.15, primary: 0x3ee8b5, secondary: 0x7ce8ff, shake: 0.002, zoomPunch: 0.016, hitStopMs: 0, selfEffect: 'heal' }),
  tid_13: r('bubbles', 'Tide', 'vfx_tide_splash', { scale: 1.15, count: 10, selfEffect: 'shield', shake: 0.005 }),
  tid_14: r('ice_shards', 'Tide', 'vfx_tide_wave', { scale: 1.25, primary: 0x99f2ff, secondary: 0xe6fbff, count: 5, shake: 0.008, zoomPunch: 0.03, flashAlpha: 0.16, hitStopMs: 64 }),
  tid_15: r('vortex', 'Tide', 'vfx_tide_wave', { scale: 1.45, count: 8, shake: 0.012, zoomPunch: 0.044, flashAlpha: 0.2, hitStopMs: 82 }),
  tid_16: r('wave_crest', 'Tide', 'vfx_tide_wave', { scale: 1.6, shake: 0.015, zoomPunch: 0.052, flashAlpha: 0.26, hitStopMs: 90 }),

  // ===== VOLT (16) =====
  vlt_01: r('lance', 'Volt', 'vfx_volt_zap', { scale: 0.95, shake: 0.004, hitStopMs: 36 }),
  vlt_02: r('pop_burst', 'Volt', 'vfx_volt_zap', { scale: 0.95, count: 2, shake: 0.005 }),
  vlt_03: r('zigzag_bolt', 'Volt', 'vfx_volt_zap', { scale: 1.0, shake: 0.005, hitStopMs: 40 }),
  vlt_04: r('chain_arc', 'Volt', 'vfx_volt_zap', { scale: 1.05, count: 3, shake: 0.006, flashAlpha: 0.1 }),
  vlt_05: r('chain_arc', 'Volt', 'vfx_volt_thunder', { scale: 1.15, count: 4, shake: 0.007, zoomPunch: 0.025 }),
  vlt_06: r('shock_rings', 'Volt', 'vfx_volt_zap', { scale: 1.15, count: 3, shake: 0.007, zoomPunch: 0.024 }),
  vlt_07: r('zigzag_bolt', 'Volt', 'vfx_volt_thunder', { scale: 1.2, count: 3, shake: 0.008, zoomPunch: 0.028 }),
  vlt_08: r('cross_slash', 'Volt', 'vfx_volt_thunder', { scale: 1.25, count: 2, shake: 0.009, zoomPunch: 0.03, flashAlpha: 0.14 }),
  vlt_09: r('sky_thunder', 'Volt', 'vfx_volt_thunder', { scale: 1.35, shake: 0.011, zoomPunch: 0.038, flashAlpha: 0.24, hitStopMs: 68 }),
  vlt_10: r('beam', 'Volt', 'vfx_volt_thunder', { scale: 1.3, shake: 0.01, zoomPunch: 0.036, flashAlpha: 0.18, hitStopMs: 64 }),
  vlt_11: r('pop_burst', 'Volt', 'vfx_volt_zap', { scale: 1.2, count: 4, shake: 0.008, flashAlpha: 0.14 }),
  vlt_12: r('buff_aura', 'Volt', 'vfx_buff_aura', { scale: 1.15, shake: 0.003, zoomPunch: 0.018, hitStopMs: 0, selfEffect: 'speed' }),
  vlt_13: r('vortex', 'Volt', 'vfx_volt_zap', { scale: 1.15, count: 6, shake: 0.006 }),
  vlt_14: r('sky_thunder', 'Volt', 'vfx_volt_thunder', { scale: 1.25, primary: 0x7ef7ff, secondary: 0xfff599, selfEffect: 'speed', flashAlpha: 0.18 }),
  vlt_15: r('sky_thunder', 'Volt', 'vfx_volt_thunder', { scale: 1.55, count: 3, shake: 0.015, zoomPunch: 0.05, flashAlpha: 0.3, hitStopMs: 88 }),
  vlt_16: r('glyph_storm', 'Volt', 'vfx_volt_thunder', { scale: 1.5, primary: 0xffe042, secondary: 0x7ef7ff, accent: 0xff8fe6, count: 6, shake: 0.013, zoomPunch: 0.048, flashAlpha: 0.24, hitStopMs: 85 }),

  // ===== TERRA (16) =====
  ter_01: r('rain', 'Terra', 'vfx_terra_strike', { scale: 0.9, count: 5, shake: 0.004, hitStopMs: 38 }),
  ter_02: r('shock_rings', 'Terra', 'vfx_terra_strike', { scale: 1.0, count: 2, shake: 0.006 }),
  ter_03: r('dart_volley', 'Terra', 'vfx_terra_strike', { scale: 1.0, count: 3, primary: 0xc79b52, shake: 0.005 }),
  ter_04: r('pop_burst', 'Terra', 'vfx_terra_strike', { scale: 1.05, count: 4, primary: 0xb88b4a, shake: 0.006 }),
  ter_05: r('spikes', 'Terra', 'vfx_terra_quake', { scale: 1.15, count: 4, shake: 0.008, zoomPunch: 0.028, hitStopMs: 56 }),
  ter_06: r('pillar', 'Terra', 'vfx_terra_quake', { scale: 1.25, primary: 0x9c8260, secondary: 0x78db63, shake: 0.01, zoomPunch: 0.032, hitStopMs: 62 }),
  ter_07: r('meteor', 'Terra', 'vfx_terra_quake', { scale: 1.3, primary: 0xa67c46, secondary: 0x7ae366, shake: 0.011, zoomPunch: 0.036, hitStopMs: 68 }),
  ter_08: r('quake_fissure', 'Terra', 'vfx_terra_quake', { scale: 1.35, shake: 0.013, zoomPunch: 0.04, flashAlpha: 0.14, hitStopMs: 70 }),
  ter_09: r('spikes', 'Terra', 'vfx_terra_quake', { scale: 1.3, count: 5, selfEffect: 'shield', shake: 0.01, zoomPunch: 0.034 }),
  ter_10: r('gears', 'Terra', 'vfx_terra_quake', { scale: 1.25, primary: 0xe2b868, secondary: 0x9fb5cc, shake: 0.009, zoomPunch: 0.032 }),
  ter_11: r('hex_shield', 'Terra', 'vfx_buff_aura', { scale: 1.15, shake: 0.002, zoomPunch: 0.016, hitStopMs: 0, selfEffect: 'shield' }),
  ter_12: r('vines', 'Terra', 'vfx_terra_strike', { scale: 1.15, count: 5, shake: 0.006 }),
  ter_13: r('meteor', 'Terra', 'vfx_terra_quake', { scale: 1.15, primary: 0xc26e48, selfEffect: 'shield', shake: 0.008 }),
  ter_14: r('hex_shield', 'Terra', 'vfx_buff_aura', { scale: 1.35, primary: 0x5ce67a, secondary: 0xffe078, shake: 0.003, zoomPunch: 0.02, hitStopMs: 0, selfEffect: 'heal' }),
  ter_15: r('pillar', 'Terra', 'vfx_terra_quake', { scale: 1.55, primary: 0x8799ad, secondary: 0x73f08a, shake: 0.015, zoomPunch: 0.05, flashAlpha: 0.22, hitStopMs: 88 }),
  ter_16: r('quake_fissure', 'Terra', 'vfx_terra_quake', { scale: 1.6, primary: 0x5be37a, secondary: 0xffe066, selfEffect: 'shield', shake: 0.015, zoomPunch: 0.052, flashAlpha: 0.24, hitStopMs: 92 }),

  // ===== GLOOM (16) =====
  glm_01: r('slash', 'Gloom', 'vfx_gloom_slash', { scale: 0.95, shake: 0.004, hitStopMs: 36 }),
  glm_02: r('shock_rings', 'Gloom', 'vfx_gloom_slash', { scale: 1.0, count: 2, shake: 0.004 }),
  glm_03: r('dart_volley', 'Gloom', 'vfx_gloom_slash', { scale: 1.0, count: 3, shake: 0.004 }),
  glm_04: r('spectral_eye', 'Gloom', 'vfx_gloom_slash', { scale: 1.05, shake: 0.005 }),
  glm_05: r('vines', 'Gloom', 'vfx_gloom_void', { scale: 1.15, primary: 0x6f42c1, secondary: 0xc49cff, count: 5, shake: 0.007, zoomPunch: 0.025 }),
  glm_06: r('crescent_wave', 'Gloom', 'vfx_gloom_void', { scale: 1.2, shake: 0.008, zoomPunch: 0.028 }),
  glm_07: r('crescent_wave', 'Gloom', 'vfx_gloom_void', { scale: 1.25, primary: 0xd4bfff, secondary: 0x7a4de0, shake: 0.009, zoomPunch: 0.032 }),
  glm_08: r('glyph_storm', 'Gloom', 'vfx_gloom_void', { scale: 1.2, count: 5, shake: 0.008, zoomPunch: 0.03 }),
  glm_09: r('cross_slash', 'Gloom', 'vfx_gloom_void', { scale: 1.28, count: 3, shake: 0.009, zoomPunch: 0.034, flashAlpha: 0.16 }),
  glm_10: r('eclipse', 'Gloom', 'vfx_gloom_void', { scale: 1.25, primary: 0x160c2e, secondary: 0xb78cff, shake: 0.01, zoomPunch: 0.035 }),
  glm_11: r('steam_cone', 'Gloom', 'vfx_gloom_slash', { scale: 1.2, primary: 0x8659d9, secondary: 0xd6b8ff, shake: 0.005 }),
  glm_12: r('soul_drain', 'Gloom', 'vfx_gloom_void', { scale: 1.15, count: 6, selfEffect: 'heal', shake: 0.006 }),
  glm_13: r('eclipse', 'Gloom', 'vfx_gloom_void', { scale: 1.35, primary: 0x1d1138, secondary: 0xffb84d, shake: 0.01, zoomPunch: 0.036, flashAlpha: 0.18 }),
  glm_14: r('wings', 'Gloom', 'vfx_gloom_slash', { scale: 1.15, selfEffect: 'speed', shake: 0.006 }),
  glm_15: r('vortex', 'Gloom', 'vfx_gloom_void', { scale: 1.5, primary: 0xe6be5c, secondary: 0x9f7aea, count: 7, shake: 0.013, zoomPunch: 0.046, flashAlpha: 0.22, hitStopMs: 84 }),
  glm_16: r('nova', 'Gloom', 'vfx_gloom_void', { scale: 1.6, primary: 0x4b21a8, secondary: 0xd6b8ff, accent: 0x7ef7ff, shake: 0.015, zoomPunch: 0.054, flashAlpha: 0.28, hitStopMs: 92 }),

  // ===== UNIVERSAL (10) =====
  uni_01: r('pop_burst', 'Universal', 'vfx_terra_strike', { scale: 0.9, count: 2, shake: 0.004, hitStopMs: 34 }),
  uni_02: r('dart_volley', 'Universal', 'vfx_volt_zap', { scale: 1.0, count: 4, shake: 0.005 }),
  uni_03: r('buff_aura', 'Universal', 'vfx_buff_aura', { scale: 1.15, primary: 0xffffff, secondary: 0x7ef7ff, shake: 0.002, hitStopMs: 0, selfEffect: 'heal' }),
  uni_04: r('buff_aura', 'Universal', 'vfx_buff_aura', { scale: 1.2, primary: 0xffd754, secondary: 0xfff5c2, shake: 0.003, hitStopMs: 0, selfEffect: 'aura' }),
  uni_05: r('buff_aura', 'Universal', 'vfx_buff_aura', { scale: 1.15, primary: 0x6ce8ff, secondary: 0xffe46b, shake: 0.002, hitStopMs: 0, selfEffect: 'speed' }),
  uni_06: r('wave_crest', 'Universal', 'vfx_terra_quake', { scale: 1.2, primary: 0xf5d682, secondary: 0x7ce8ff, shake: 0.009, zoomPunch: 0.03 }),
  uni_07: r('crescent_wave', 'Universal', 'vfx_ember_slash', { scale: 1.25, primary: 0xffd45c, secondary: 0xffffff, shake: 0.009, zoomPunch: 0.032 }),
  uni_08: r('glyph_storm', 'Universal', 'vfx_synergy_beam', { scale: 1.3, count: 6, shake: 0.01, zoomPunch: 0.036, flashAlpha: 0.16 }),
  uni_09: r('glyph_storm', 'Universal', 'vfx_synergy_beam', { scale: 1.48, count: 9, shake: 0.013, zoomPunch: 0.046, flashAlpha: 0.22, hitStopMs: 84 }),
  uni_10: r('beam', 'Universal', 'vfx_synergy_beam', { scale: 1.6, primary: 0xffd754, secondary: 0x7ef7ff, accent: 0xffffff, shake: 0.016, zoomPunch: 0.056, flashAlpha: 0.3, hitStopMs: 94 }),

  // ===== PARRY STANCES (10) =====
  pry_01: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.0, shake: 0.005, zoomPunch: 0.022, hitStopMs: 55 }),
  pry_02: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.0, shake: 0.005, zoomPunch: 0.022, hitStopMs: 55 }),
  pry_03: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.1, primary: 0x7ce8ff, shake: 0.006, zoomPunch: 0.026, hitStopMs: 60 }),
  pry_04: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.05, primary: 0x7ee39b, shake: 0.005, zoomPunch: 0.024, hitStopMs: 55 }),
  pry_05: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.15, primary: 0xffe04d, shake: 0.007, zoomPunch: 0.028, hitStopMs: 62 }),
  pry_06: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.05, primary: 0xff9f4d, shake: 0.005, zoomPunch: 0.024, hitStopMs: 55 }),
  pry_07: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.15, primary: 0x73d65b, shake: 0.007, zoomPunch: 0.028, hitStopMs: 62 }),
  pry_08: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.2, primary: 0x6fd457, selfEffect: 'shield', shake: 0.007, zoomPunch: 0.03, hitStopMs: 64 }),
  pry_09: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.2, primary: 0xff6b6b, shake: 0.008, zoomPunch: 0.032, hitStopMs: 68 }),
  pry_10: r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.28, primary: 0x7ef7ff, secondary: 0xffd754, shake: 0.009, zoomPunch: 0.036, hitStopMs: 72 }),
};

/**
 * Resolves the exact visual & audio choreography recipe for any move (including custom MCP moves).
 */
export function resolveMoveVfxRecipe(move: MoveDefinition): MoveVfxRecipe {
  const direct = MOVE_VFX_RECIPES[move.id];
  if (direct) return direct;

  const el = move.element;
  if (move.slot === 'Parry Prompt') {
    return r('parry_aegis', 'Neutral', 'vfx_parry_deflect', { scale: 1.1, shake: 0.006, zoomPunch: 0.025, hitStopMs: 58 });
  }
  if (move.power <= 0) {
    return r('buff_aura', el, 'vfx_buff_aura', { scale: 1.15, shake: 0.002, hitStopMs: 0, selfEffect: 'aura' });
  }
  const heavy = move.slot === 'Heavy Strike' || move.slot === 'Finisher' || move.power >= 70;
  const sfxByEl: Record<ElementType, [SfxId, SfxId]> = {
    Ember: ['vfx_ember_slash', 'vfx_ember_blast'],
    Tide: ['vfx_tide_splash', 'vfx_tide_wave'],
    Volt: ['vfx_volt_zap', 'vfx_volt_thunder'],
    Terra: ['vfx_terra_strike', 'vfx_terra_quake'],
    Gloom: ['vfx_gloom_slash', 'vfx_gloom_void'],
  };
  const pair = el in sfxByEl ? sfxByEl[el as ElementType] : (['vfx_terra_strike', 'vfx_synergy_beam'] as [SfxId, SfxId]);
  const patternByEl: Record<ElementType, [VfxPatternId, VfxPatternId]> = {
    Ember: ['slash', 'meteor'],
    Tide: ['dart_volley', 'wave_crest'],
    Volt: ['zigzag_bolt', 'sky_thunder'],
    Terra: ['spikes', 'quake_fissure'],
    Gloom: ['cross_slash', 'eclipse'],
  };
  const patPair = el in patternByEl ? patternByEl[el as ElementType] : (['dart_volley', 'beam'] as [VfxPatternId, VfxPatternId]);
  return r(heavy ? patPair[1] : patPair[0], el, heavy ? pair[1] : pair[0], {
    scale: move.slot === 'Finisher' ? 1.48 : heavy ? 1.22 : 1.0,
    shake: move.slot === 'Finisher' ? 0.014 : heavy ? 0.009 : 0.005,
    zoomPunch: move.slot === 'Finisher' ? 0.048 : heavy ? 0.03 : 0.018,
    hitStopMs: move.slot === 'Finisher' ? 84 : heavy ? 60 : 40,
    flashAlpha: move.slot === 'Finisher' ? 0.24 : 0,
  });
}

export interface AttackVfxContext {
  scene: Phaser.Scene;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  move: MoveDefinition;
  isCrit?: boolean;
  isSuperEffective?: boolean;
  isSynergy?: boolean;
  partnerFrom?: { x: number; y: number; element: ElementType };
  shakeLevel?: ScreenShakeLevel;
}

/**
 * Lightweight GPU-accelerated 60fps Phaser VFX renderer for every move,
 * Dual Synergy, Perfect Parry deflection, Stagger Break, and KO finish.
 * All temporary display objects are automatically cleaned up on tween completion.
 */
export class BattleVfxDirector {
  private scene: Phaser.Scene;
  private flashRect: Phaser.GameObjects.Rectangle | null = null;
  private shakeLevel: ScreenShakeLevel = 'subtle';

  constructor(scene: Phaser.Scene, shakeLevel: ScreenShakeLevel = 'subtle') {
    this.scene = scene;
    this.shakeLevel = shakeLevel;
  }

  public setShakeLevel(level: ScreenShakeLevel): void {
    this.shakeLevel = level;
  }

  private getOrCreateFlashOverlay(): Phaser.GameObjects.Rectangle {
    if (this.flashRect && this.flashRect.active) return this.flashRect;
    const cam = this.scene.cameras.main;
    this.flashRect = this.scene.add
      .rectangle(cam.width * 0.5, cam.height * 0.5, cam.width + 80, cam.height + 80, 0xffffff, 0)
      .setDepth(420)
      .setScrollFactor(0);
    return this.flashRect;
  }

  public triggerScreenFlash(color: number, alpha: number, durationMs = 150): void {
    if (alpha <= 0.01) return;
    const rect = this.getOrCreateFlashOverlay();
    this.scene.tweens.killTweensOf(rect);
    rect.setFillStyle(color, Math.min(0.36, alpha));
    rect.setAlpha(1);
    this.scene.tweens.add({
      targets: rect,
      alpha: 0,
      duration: durationMs,
      ease: 'Quad.easeOut',
    });
  }

  public triggerCameraPunch(
    shakeIntensity: number,
    zoomPunch: number,
    durationMs = 180,
    baseZoom = 1.0
  ): void {
    const cam = this.scene.cameras.main;
    if (!cam) return;
    const mult = getScreenShakeMultiplier(this.shakeLevel);
    if (mult <= 0) return;
    const scaledShake = shakeIntensity * mult;
    const scaledZoom = zoomPunch * (0.55 + mult * 0.45);
    if (scaledShake > 0.0008) {
      cam.shake(Math.min(260, Math.round(durationMs * 0.9)), scaledShake);
    }
    if (scaledZoom > 0.004) {
      const targetZoom = Math.min(1.09, baseZoom + scaledZoom);
      this.scene.tweens.killTweensOf(cam);
      cam.setZoom(targetZoom);
      this.scene.tweens.add({
        targets: cam,
        zoom: baseZoom,
        duration: Math.round(durationMs * 1.15),
        ease: 'Cubic.easeOut',
      });
    }
  }

  public playMoveVfx(ctx: AttackVfxContext): MoveVfxRecipe {
    if (ctx.shakeLevel) {
      this.shakeLevel = ctx.shakeLevel;
    }
    const recipe = resolveMoveVfxRecipe(ctx.move);
    const boost = (ctx.isCrit ? 1.2 : 1.0) * (ctx.isSuperEffective ? 1.1 : 1.0);
    const s = recipe.scale * boost;

    if (ctx.isSynergy && ctx.partnerFrom) {
      this.playDualSynergyVfx(ctx.fromX, ctx.fromY, ctx.partnerFrom.x, ctx.partnerFrom.y, ctx.toX, ctx.toY, recipe, ctx.partnerFrom.element);
      this.triggerCameraPunch(Math.max(0.013, recipe.shake), Math.max(0.048, recipe.zoomPunch), 240);
      this.triggerScreenFlash(recipe.accent, 0.25, 190);
      return { ...recipe, sfx: 'vfx_synergy_beam', hitStopMs: Math.max(85, recipe.hitStopMs) };
    }

    // Self-only or hybrid self effect
    if (recipe.selfEffect) {
      this.playSelfAura(ctx.fromX, ctx.fromY, recipe, recipe.selfEffect);
    }

    // Dispatch primary move choreography
    switch (recipe.pattern) {
      case 'slash':
        this.fxSlash(ctx.toX, ctx.toY, recipe, s, 1);
        break;
      case 'cross_slash':
        this.fxSlash(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 2);
        break;
      case 'lance':
        this.fxLance(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'pop_burst':
        this.fxPopBurst(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 3);
        break;
      case 'solar_flare':
        this.fxSolarFlare(ctx.toX, ctx.toY, recipe, s);
        break;
      case 'steam_cone':
        this.fxCone(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'pillar':
        this.fxPillar(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 1);
        break;
      case 'meteor':
        this.fxMeteor(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'crescent_wave':
        this.fxCrescentWave(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'shock_rings':
        this.fxShockRings(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 3);
        break;
      case 'vortex':
        this.fxVortex(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 6);
        break;
      case 'rain':
        this.fxRain(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 7);
        break;
      case 'beam':
        this.fxBeam(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'nova':
        this.fxNova(ctx.toX, ctx.toY, recipe, s);
        break;
      case 'wings':
        this.fxWings(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'dart_volley':
        this.fxDartVolley(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s, recipe.count ?? 3);
        break;
      case 'wave_crest':
        this.fxWaveCrest(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'bubbles':
        this.fxBubbles(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s, recipe.count ?? 9);
        break;
      case 'ice_shards':
        this.fxIceShards(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s, recipe.count ?? 5);
        break;
      case 'zigzag_bolt':
        this.fxZigzagBolt(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s, recipe.count ?? 1);
        break;
      case 'sky_thunder':
        this.fxSkyThunder(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 1);
        break;
      case 'chain_arc':
        this.fxChainArc(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 3);
        break;
      case 'spikes':
        this.fxSpikes(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 4);
        break;
      case 'quake_fissure':
        this.fxQuakeFissure(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'gears':
        this.fxGears(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s);
        break;
      case 'vines':
        this.fxVines(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 5);
        break;
      case 'spectral_eye':
        this.fxSpectralEye(ctx.toX, ctx.toY, recipe, s);
        break;
      case 'soul_drain':
        this.fxSoulDrain(ctx.fromX, ctx.fromY, ctx.toX, ctx.toY, recipe, s, recipe.count ?? 6);
        break;
      case 'eclipse':
        this.fxEclipse(ctx.toX, ctx.toY, recipe, s);
        break;
      case 'glyph_storm':
        this.fxGlyphStorm(ctx.toX, ctx.toY, recipe, s, recipe.count ?? 6);
        break;
      case 'buff_aura':
      case 'hex_shield':
        if (!recipe.selfEffect) {
          this.playSelfAura(ctx.fromX, ctx.fromY, recipe, recipe.pattern === 'hex_shield' ? 'shield' : 'aura');
        }
        break;
      case 'parry_aegis':
        this.playParryDeflectVfx(ctx.fromX + 42, ctx.fromY, recipe.primary);
        break;
    }

    // Impact camera punch & micro-flash
    const critZoom = ctx.isCrit ? 0.022 : ctx.isSuperEffective ? 0.012 : 0;
    const critShake = ctx.isCrit ? 0.005 : ctx.isSuperEffective ? 0.0025 : 0;
    this.triggerCameraPunch(recipe.shake + critShake, recipe.zoomPunch + critZoom, ctx.isCrit ? 220 : 170);
    const flash = Math.max(recipe.flashAlpha, ctx.isCrit ? 0.2 : 0);
    if (flash > 0) {
      this.triggerScreenFlash(ctx.isCrit ? 0xfff5c0 : recipe.accent, flash, 155);
    }

    return recipe;
  }

  public playParryDeflectVfx(x: number, y: number, color = 0xffe066): void {
    const g = this.scene.add.graphics().setPosition(x, y).setDepth(320);
    // Crisp hexagonal Aegis barrier
    const drawHex = (rad: number, lineW: number, col: number, alpha: number) => {
      g.lineStyle(lineW, col, alpha);
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.strokePath();
    };
    g.fillStyle(color, 0.22);
    g.fillCircle(0, 0, 48);
    drawHex(52, 4.5, color, 0.98);
    drawHex(34, 2.5, 0xffffff, 0.9);
    g.setScale(0.4);
    this.scene.tweens.add({
      targets: g,
      scaleX: 1.55,
      scaleY: 1.55,
      alpha: 0,
      duration: 320,
      ease: 'Cubic.easeOut',
      onComplete: () => g.destroy(),
    });

    // Ricochet spark rays shooting forward
    for (let i = 0; i < 10; i++) {
      const ang = -0.95 + (i / 9) * 1.9;
      const spark = this.scene.add
        .rectangle(x, y, 22, 3.5, i % 2 === 0 ? 0xffffff : color, 0.98)
        .setRotation(ang)
        .setDepth(322);
      const dist = 68 + Math.random() * 54;
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        scaleX: 0.2,
        alpha: 0,
        duration: 240 + Math.random() * 90,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }

    this.triggerCameraPunch(0.007, 0.026, 175);
    this.triggerScreenFlash(0xfff4c2, 0.16, 120);
  }

  public playStaggerBreakVfx(x: number, y: number): void {
    // Expanding golden diamond shatter burst
    for (let i = 0; i < 2; i++) {
      const ring = this.scene.add
        .circle(x, y, 28 + i * 16, 0xffe45e, 0)
        .setStrokeStyle(5 - i * 1.5, i === 0 ? 0xffffff : 0xffd754, 0.98)
        .setDepth(330);
      this.scene.tweens.add({
        targets: ring,
        scaleX: 3.4 + i * 0.9,
        scaleY: 3.4 + i * 0.9,
        alpha: 0,
        duration: 360 + i * 90,
        delay: i * 45,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.PI / 8;
      const shard = this.scene.add
        .polygon(x, y, [0, -10, 7, 0, 0, 10, -7, 0], i % 2 === 0 ? 0xffe04d : 0x7ef7ff, 0.96)
        .setDepth(332);
      this.scene.tweens.add({
        targets: shard,
        x: x + Math.cos(a) * 115,
        y: y + Math.sin(a) * 95,
        angle: 220,
        scaleX: 0.2,
        scaleY: 0.2,
        alpha: 0,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => shard.destroy(),
      });
    }
    this.triggerCameraPunch(0.012, 0.044, 240);
    this.triggerScreenFlash(0xfff0a6, 0.24, 175);
  }

  public playKoFinishVfx(x: number, y: number, element: ElementType): void {
    const [primary, secondary, accent] = PALETTES[element] ?? PALETTES.Wild;
    // Dramatic radial KO ring + rising starlight dissolve
    const ring = this.scene.add
      .circle(x, y, 32, accent, 0.22)
      .setStrokeStyle(6, accent, 0.95)
      .setDepth(335);
    this.scene.tweens.add({
      targets: ring,
      scaleX: 4.0,
      scaleY: 4.0,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    for (let i = 0; i < 16; i++) {
      const ang = (Math.PI * 2 * i) / 16;
      const star = this.scene.add
        .star(x, y, 4, 4, 11, i % 3 === 0 ? accent : i % 2 === 0 ? primary : secondary, 0.95)
        .setDepth(336);
      const dist = 55 + Math.random() * 90;
      this.scene.tweens.add({
        targets: star,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist - 24,
        angle: 180,
        scale: 0.1,
        alpha: 0,
        duration: 460 + Math.random() * 180,
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
    this.triggerCameraPunch(0.014, 0.05, 280);
    this.triggerScreenFlash(accent, 0.26, 200);
  }

  /**
   * Dramatic arena clash ignition when a Boss Grand Verse begins:
   * twin power rings around Lead & Boss + golden rift flash at center stage.
   */
  public playGrandVerseStartVfx(
    playerX: number,
    playerY: number,
    bossX: number,
    bossY: number,
    accentHex = 0xffd866
  ): void {
    const midX = (playerX + bossX) * 0.5;
    const midY = (playerY + bossY) * 0.5 - 12;

    const pRing = this.scene.add
      .circle(playerX, playerY, 24, 0x36f082, 0.14)
      .setStrokeStyle(4, 0x7ef7ff, 0.95)
      .setDepth(328);
    const bRing = this.scene.add
      .circle(bossX, bossY, 28, accentHex, 0.16)
      .setStrokeStyle(4, accentHex, 0.96)
      .setDepth(328);

    this.scene.tweens.add({
      targets: [pRing, bRing],
      scaleX: 2.9,
      scaleY: 2.9,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        pRing.destroy();
        bRing.destroy();
      },
    });

    // Center clash diamond ignition
    const clashCore = this.scene.add
      .star(midX, midY, 4, 8, 28, 0xfff5c2, 0.96)
      .setStrokeStyle(2, accentHex, 0.95)
      .setDepth(330)
      .setScale(0.25);
    this.scene.tweens.add({
      targets: clashCore,
      scaleX: 2.2,
      scaleY: 2.2,
      angle: 90,
      alpha: 0,
      duration: 340,
      ease: 'Back.easeOut',
      onComplete: () => clashCore.destroy(),
    });

    this.triggerCameraPunch(0.008, 0.03, 220, 1.035);
    this.triggerScreenFlash(accentHex, 0.18, 165);
  }

  /**
   * Snappy per-keystroke & per-word energy surge fired from Player Lead into the
   * Grand Verse clash focal point, visually pushing the beam toward the Boss.
   */
  public playGrandVerseKeystrokePulse(
    playerX: number,
    playerY: number,
    bossX: number,
    bossY: number,
    progressRatio: number,
    isWordComplete: boolean,
    accentHex = 0xffd866
  ): void {
    const clamped = Math.max(0, Math.min(1, progressRatio));
    const clashT = 0.25 + clamped * 0.68;
    const clashX = lerp(playerX, bossX, clashT);
    const clashY = lerp(playerY, bossY, clashT) - 10;

    // Fast glowing energy streak from player into clash core
    const ang = Math.atan2(clashY - playerY, clashX - playerX);
    const streak = this.scene.add
      .ellipse(playerX + 12, playerY - 6, isWordComplete ? 34 : 22, isWordComplete ? 10 : 6, 0x36f082, 0.95)
      .setStrokeStyle(2, 0xfff5c2, 0.95)
      .setRotation(ang)
      .setDepth(325);
    this.scene.tweens.add({
      targets: streak,
      x: clashX,
      y: clashY,
      scaleX: 0.4,
      alpha: 0.2,
      duration: 110,
      ease: 'Cubic.easeIn',
      onComplete: () => streak.destroy(),
    });

    if (isWordComplete) {
      // Word-completed surge shockwave at the advancing clash core!
      const ring = this.scene.add
        .circle(clashX, clashY, 16, 0xffe066, 0.18)
        .setStrokeStyle(4, 0x7ef7ff, 0.96)
        .setDepth(329);
      this.scene.tweens.add({
        targets: ring,
        scaleX: 3.1,
        scaleY: 3.1,
        alpha: 0,
        duration: 280,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const spark = this.scene.add
          .star(clashX, clashY, 4, 3, 8, i % 2 === 0 ? 0xffe066 : accentHex, 0.95)
          .setDepth(330);
        this.scene.tweens.add({
          targets: spark,
          x: clashX + Math.cos(a) * 64,
          y: clashY + Math.sin(a) * 52,
          scale: 0.15,
          alpha: 0,
          duration: 250,
          ease: 'Quad.easeOut',
          onComplete: () => spark.destroy(),
        });
      }
      this.triggerCameraPunch(0.004, 0.015, 130, 1.035);
    }
  }

  /**
   * Climactic Grand Verse Completion: converging golden-cyan Lexicon Beam
   * ripping through the Boss + prismatic Stance Shatter nova & heavy camera punch!
   */
  public playGrandVerseShatterVfx(
    playerX: number,
    playerY: number,
    bossX: number,
    bossY: number,
    accentHex = 0xffd866
  ): void {
    const dx = bossX - playerX;
    const dy = bossY - playerY;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);

    // Massive golden-cyan Grand Lexicon Beam
    const outerBeam = this.scene.add
      .rectangle(playerX, playerY, len + 24, 34, accentHex, 0.88)
      .setOrigin(0, 0.5)
      .setRotation(ang)
      .setDepth(332)
      .setScale(0.08, 1);
    const midBeam = this.scene.add
      .rectangle(playerX, playerY, len + 24, 18, 0x7ef7ff, 0.95)
      .setOrigin(0, 0.5)
      .setRotation(ang)
      .setDepth(333)
      .setScale(0.08, 1);
    const coreBeam = this.scene.add
      .rectangle(playerX, playerY, len + 24, 7, 0xffffff, 1)
      .setOrigin(0, 0.5)
      .setRotation(ang)
      .setDepth(334)
      .setScale(0.08, 1);

    this.scene.tweens.add({
      targets: [outerBeam, midBeam, coreBeam],
      scaleX: 1,
      duration: 145,
      ease: 'Expo.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: [outerBeam, midBeam, coreBeam],
          scaleY: 0.05,
          alpha: 0,
          duration: 260,
          ease: 'Quad.easeIn',
          onComplete: () => {
            outerBeam.destroy();
            midBeam.destroy();
            coreBeam.destroy();
          },
        });
      },
    });

    // Multi-ring Stance Shatter Nova & diamond shards at Boss!
    for (let i = 0; i < 3; i++) {
      const ring = this.scene.add
        .circle(bossX, bossY, 26 + i * 16, accentHex, i === 0 ? 0.25 : 0)
        .setStrokeStyle(6 - i * 1.5, i === 0 ? 0xffffff : i === 1 ? 0xffe066 : 0x7ef7ff, 0.98)
        .setDepth(336);
      this.scene.tweens.add({
        targets: ring,
        scaleX: 3.8 + i * 0.9,
        scaleY: 3.8 + i * 0.9,
        alpha: 0,
        duration: 420 + i * 80,
        delay: 70 + i * 45,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }

    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const shard = this.scene.add
        .polygon(
          bossX,
          bossY,
          [0, -12, 8, 0, 0, 12, -8, 0],
          i % 3 === 0 ? 0xffffff : i % 2 === 0 ? 0xffe066 : 0x7ef7ff,
          0.98
        )
        .setDepth(338);
      const dist = 92 + (i % 3) * 34;
      this.scene.tweens.add({
        targets: shard,
        x: bossX + Math.cos(a) * dist,
        y: bossY + Math.sin(a) * (dist * 0.85),
        angle: 260,
        scaleX: 0.15,
        scaleY: 0.15,
        alpha: 0,
        duration: 460 + (i % 4) * 50,
        delay: 75,
        ease: 'Cubic.easeOut',
        onComplete: () => shard.destroy(),
      });
    }

    this.triggerCameraPunch(0.015, 0.055, 290);
    this.triggerScreenFlash(0xfff5c0, 0.28, 210);
  }

  // ==================== INDIVIDUAL PATTERN CHOREOGRAPHIES ====================

  private playDualSynergyVfx(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    toX: number,
    toY: number,
    recipe: MoveVfxRecipe,
    partnerEl: ElementType
  ): void {
    const [pCol, pSec] = PALETTES[partnerEl] ?? PALETTES.Wild;
    const drawConvergingBeam = (sx: number, sy: number, col: number, sec: number, delay: number) => {
      const dx = toX - sx;
      const dy = toY - sy;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const outer = this.scene.add
        .rectangle(sx, sy, len, 22, col, 0.85)
        .setOrigin(0, 0.5)
        .setRotation(ang)
        .setDepth(315)
        .setScale(0.05, 1);
      const core = this.scene.add
        .rectangle(sx, sy, len, 9, sec, 0.98)
        .setOrigin(0, 0.5)
        .setRotation(ang)
        .setDepth(316)
        .setScale(0.05, 1);
      this.scene.tweens.add({
        targets: [outer, core],
        scaleX: 1,
        duration: 150,
        delay,
        ease: 'Expo.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: [outer, core],
            scaleY: 0.05,
            alpha: 0,
            duration: 210,
            ease: 'Quad.easeIn',
            onComplete: () => {
              outer.destroy();
              core.destroy();
            },
          });
        },
      });
    };

    drawConvergingBeam(x1, y1, recipe.primary, recipe.accent, 0);
    drawConvergingBeam(x2, y2, pCol, pSec, 35);
    this.scene.time.delayedCall(120, () => {
      this.fxNova(toX, toY, { ...recipe, primary: recipe.primary, secondary: pCol, accent: 0xffffff }, 1.45);
    });
  }

  private playSelfAura(
    x: number,
    y: number,
    recipe: MoveVfxRecipe,
    kind: 'aura' | 'shield' | 'heal' | 'speed'
  ): void {
    const ringCount = kind === 'shield' ? 2 : 3;
    for (let i = 0; i < ringCount; i++) {
      const ring = this.scene.add
        .ellipse(x, y + 32 - i * 16, 94, 30, recipe.primary, 0.16)
        .setStrokeStyle(3, i % 2 === 0 ? recipe.primary : recipe.accent, 0.92)
        .setDepth(305);
      this.scene.tweens.add({
        targets: ring,
        y: y - 54 - i * 14,
        scaleX: 1.25,
        alpha: 0,
        duration: 420,
        delay: i * 65,
        ease: 'Quad.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
    if (kind === 'shield') {
      const g = this.scene.add.graphics().setPosition(x, y).setDepth(308);
      g.lineStyle(4, recipe.primary, 0.95);
      g.fillStyle(recipe.secondary, 0.16);
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(a) * 58;
        const py = Math.sin(a) * 58;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.setScale(0.55);
      this.scene.tweens.add({
        targets: g,
        scaleX: 1.15,
        scaleY: 1.15,
        alpha: 0,
        duration: 440,
        ease: 'Back.easeOut',
        onComplete: () => g.destroy(),
      });
    } else if (kind === 'heal') {
      for (let i = 0; i < 6; i++) {
        const plus = this.scene.add
          .text(x + randInt(-42, 42), y + randInt(-10, 28), '✦', {
            fontSize: '18px',
            color: '#99ffcb',
          })
          .setOrigin(0.5)
          .setDepth(310);
        this.scene.tweens.add({
          targets: plus,
          y: plus.y - 64,
          alpha: 0,
          duration: 460 + i * 35,
          ease: 'Quad.easeOut',
          onComplete: () => plus.destroy(),
        });
      }
    }
  }

  private fxSlash(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    const angles = count === 1 ? [-0.65] : count === 2 ? [-0.72, 0.72] : [-0.8, 0.8, 0];
    angles.forEach((ang, idx) => {
      const g = this.scene.add.graphics().setPosition(x, y).setRotation(ang).setDepth(315);
      const len = 76 * s;
      const thick = 14 * s;
      g.fillStyle(recipe.primary, 0.92);
      g.fillPoints(
        [
          { x: -len, y: 0 },
          { x: 0, y: -thick },
          { x: len, y: 0 },
          { x: 0, y: thick * 0.45 },
        ],
        true
      );
      g.fillStyle(recipe.accent, 0.98);
      g.fillPoints(
        [
          { x: -len * 0.85, y: 0 },
          { x: 0, y: -thick * 0.45 },
          { x: len * 0.85, y: 0 },
          { x: 0, y: thick * 0.18 },
        ],
        true
      );
      g.setScale(0.2, 1.35);
      this.scene.tweens.add({
        targets: g,
        scaleX: 1.35,
        scaleY: 0.4,
        alpha: 0,
        duration: 230,
        delay: idx * 65,
        ease: 'Expo.easeOut',
        onComplete: () => g.destroy(),
      });
    });
  }

  private fxLance(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    const ang = Math.atan2(toY - fromY, toX - fromX);
    const spear = this.scene.add
      .polygon(fromX, fromY, [-42 * s, 0, -14 * s, -9 * s, 46 * s, 0, -14 * s, 9 * s], recipe.primary, 0.96)
      .setStrokeStyle(2.5, recipe.accent, 0.95)
      .setRotation(ang)
      .setDepth(315);
    this.scene.tweens.add({
      targets: spear,
      x: toX,
      y: toY,
      duration: 155,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        spear.destroy();
        this.fxShockRings(toX, toY, recipe, s * 0.85, 2);
      },
    });
  }

  private fxPopBurst(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ox = (i === 0 ? 0 : randInt(-46, 46)) * s;
      const oy = (i === 0 ? 0 : randInt(-36, 36)) * s;
      const star = this.scene.add
        .star(x + ox, y + oy, 6, 12 * s, 32 * s, i % 2 === 0 ? recipe.primary : recipe.secondary, 0.96)
        .setStrokeStyle(2.5, recipe.accent, 0.95)
        .setDepth(316)
        .setScale(0.2);
      this.scene.tweens.add({
        targets: star,
        scaleX: 1.45,
        scaleY: 1.45,
        angle: 50,
        alpha: 0,
        duration: 250,
        delay: i * 55,
        ease: 'Back.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  private fxSolarFlare(x: number, y: number, recipe: MoveVfxRecipe, s: number): void {
    const core = this.scene.add
      .star(x, y, 8, 18 * s, 68 * s, recipe.accent, 0.95)
      .setStrokeStyle(3, recipe.primary, 0.95)
      .setDepth(320)
      .setScale(0.15);
    this.scene.tweens.add({
      targets: core,
      scaleX: 1.65,
      scaleY: 1.65,
      angle: 65,
      alpha: 0,
      duration: 340,
      ease: 'Expo.easeOut',
      onComplete: () => core.destroy(),
    });
    this.fxShockRings(x, y, recipe, s * 1.1, 2);
  }

  private fxCone(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    const baseAng = Math.atan2(toY - fromY, toX - fromX);
    const dist = Math.hypot(toX - fromX, toY - fromY);
    for (let i = 0; i < 12; i++) {
      const spread = (Math.random() - 0.5) * 0.42;
      const rad = (10 + Math.random() * 14) * s;
      const puff = this.scene.add
        .circle(fromX + Math.cos(baseAng) * 30, fromY + Math.sin(baseAng) * 30, rad, i % 2 === 0 ? recipe.secondary : recipe.primary, 0.78)
        .setDepth(314);
      const travel = dist * (0.78 + Math.random() * 0.34);
      this.scene.tweens.add({
        targets: puff,
        x: fromX + Math.cos(baseAng + spread) * travel,
        y: fromY + Math.sin(baseAng + spread) * travel,
        scaleX: 1.9,
        scaleY: 1.9,
        alpha: 0,
        duration: 280 + Math.random() * 120,
        delay: i * 16,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private fxPillar(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i === 0 ? -36 : 36);
      const colW = 48 * s;
      const colH = 220 * s;
      const outer = this.scene.add
        .rectangle(x + offset, y + 48, colW, colH, recipe.primary, 0.84)
        .setOrigin(0.5, 1)
        .setDepth(315)
        .setScale(1, 0.05);
      const core = this.scene.add
        .rectangle(x + offset, y + 48, colW * 0.46, colH * 0.92, recipe.accent, 0.94)
        .setOrigin(0.5, 1)
        .setDepth(316)
        .setScale(1, 0.05);
      this.scene.tweens.add({
        targets: [outer, core],
        scaleY: 1,
        duration: 150,
        delay: i * 65,
        ease: 'Expo.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: [outer, core],
            scaleX: 0.25,
            alpha: 0,
            duration: 240,
            ease: 'Quad.easeIn',
            onComplete: () => {
              outer.destroy();
              core.destroy();
            },
          });
        },
      });
    }
    this.fxShockRings(x, y + 36, recipe, s, 2);
  }

  private fxMeteor(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    const startX = (fromX + toX) * 0.5 - (toX > fromX ? 90 : -90);
    const startY = Math.max(20, toY - 230);
    const orb = this.scene.add
      .circle(startX, startY, 26 * s, recipe.primary, 0.98)
      .setStrokeStyle(4, recipe.accent, 0.95)
      .setDepth(318);
    const trail = this.scene.add
      .circle(startX, startY, 34 * s, recipe.secondary, 0.4)
      .setDepth(317);
    this.scene.tweens.add({
      targets: [orb, trail],
      x: toX,
      y: toY,
      duration: 210,
      ease: 'Quad.easeIn',
      onComplete: () => {
        orb.destroy();
        trail.destroy();
        this.fxShockRings(toX, toY + 12, recipe, s * 1.15, 3);
        this.fxPopBurst(toX, toY, recipe, s * 0.95, 2);
      },
    });
  }

  private fxCrescentWave(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    const dir = toX >= fromX ? 1 : -1;
    const g = this.scene.add.graphics().setPosition(fromX + dir * 35, fromY).setDepth(316);
    g.lineStyle(12 * s, recipe.primary, 0.92);
    g.beginPath();
    g.arc(0, 0, 52 * s, dir > 0 ? -1.05 : Math.PI - 1.05, dir > 0 ? 1.05 : Math.PI + 1.05, false);
    g.strokePath();
    g.lineStyle(5 * s, recipe.accent, 0.98);
    g.beginPath();
    g.arc(dir * 4, 0, 50 * s, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9, false);
    g.strokePath();

    this.scene.tweens.add({
      targets: g,
      x: toX + dir * 24,
      y: toY,
      scaleX: 1.35,
      scaleY: 1.35,
      alpha: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => g.destroy(),
    });
  }

  private fxShockRings(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ring = this.scene.add
        .circle(x, y, 22 * s, recipe.primary, 0.08)
        .setStrokeStyle(4 - i * 0.6, i === 0 ? recipe.accent : recipe.primary, 0.95)
        .setDepth(315);
      this.scene.tweens.add({
        targets: ring,
        scaleX: (2.8 + i * 0.7) * s,
        scaleY: (2.4 + i * 0.6) * s,
        alpha: 0,
        duration: 280 + i * 65,
        delay: i * 48,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
  }

  private fxVortex(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    const container = this.scene.add.container(x, y).setDepth(316);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count;
      const rDist = 66 * s;
      const dot = this.scene.add.circle(
        Math.cos(ang) * rDist,
        Math.sin(ang) * rDist * 0.72,
        10 * s,
        i % 2 === 0 ? recipe.primary : recipe.secondary,
        0.92
      );
      container.add(dot);
    }
    this.scene.tweens.add({
      targets: container,
      angle: 340,
      scaleX: 0.15,
      scaleY: 0.15,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeInOut',
      onComplete: () => container.destroy(),
    });
    this.fxShockRings(x, y, recipe, s * 0.9, 2);
  }

  private fxRain(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ox = randInt(-75, 75) * s;
      const drop = this.scene.add
        .rectangle(x + ox - 25, y - 165, 5 * s, 26 * s, i % 2 === 0 ? recipe.primary : recipe.accent, 0.92)
        .setRotation(-0.18)
        .setDepth(315);
      this.scene.tweens.add({
        targets: drop,
        x: x + ox,
        y: y + randInt(-15, 36),
        alpha: 0,
        duration: 220 + Math.random() * 90,
        delay: i * 26,
        ease: 'Quad.easeIn',
        onComplete: () => drop.destroy(),
      });
    }
  }

  private fxBeam(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const outer = this.scene.add
      .rectangle(fromX, fromY, len, 28 * s, recipe.primary, 0.85)
      .setOrigin(0, 0.5)
      .setRotation(ang)
      .setDepth(315)
      .setScale(0.05, 1);
    const core = this.scene.add
      .rectangle(fromX, fromY, len, 11 * s, recipe.accent, 0.98)
      .setOrigin(0, 0.5)
      .setRotation(ang)
      .setDepth(316)
      .setScale(0.05, 1);
    this.scene.tweens.add({
      targets: [outer, core],
      scaleX: 1,
      duration: 135,
      ease: 'Expo.easeOut',
      onComplete: () => {
        this.fxShockRings(toX, toY, recipe, s, 2);
        this.scene.tweens.add({
          targets: [outer, core],
          scaleY: 0.05,
          alpha: 0,
          duration: 210,
          ease: 'Quad.easeIn',
          onComplete: () => {
            outer.destroy();
            core.destroy();
          },
        });
      },
    });
  }

  private fxNova(x: number, y: number, recipe: MoveVfxRecipe, s: number): void {
    const core = this.scene.add.circle(x, y, 28 * s, recipe.accent, 0.96).setDepth(320);
    const halo = this.scene.add
      .circle(x, y, 42 * s, recipe.primary, 0.55)
      .setStrokeStyle(5, recipe.secondary, 0.95)
      .setDepth(319);
    this.scene.tweens.add({
      targets: [core, halo],
      scaleX: 3.3,
      scaleY: 3.3,
      alpha: 0,
      duration: 380,
      ease: 'Expo.easeOut',
      onComplete: () => {
        core.destroy();
        halo.destroy();
      },
    });
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const ray = this.scene.add
        .rectangle(x, y, 54 * s, 5 * s, i % 2 === 0 ? recipe.primary : recipe.accent, 0.95)
        .setRotation(ang)
        .setDepth(318);
      this.scene.tweens.add({
        targets: ray,
        x: x + Math.cos(ang) * 125 * s,
        y: y + Math.sin(ang) * 110 * s,
        scaleX: 0.15,
        alpha: 0,
        duration: 340,
        ease: 'Cubic.easeOut',
        onComplete: () => ray.destroy(),
      });
    }
  }

  private fxWings(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    for (const sign of [-1, 1]) {
      const g = this.scene.add.graphics().setPosition(fromX, fromY).setDepth(317);
      g.fillStyle(recipe.primary, 0.88);
      g.fillTriangle(0, 0, 72 * s, sign * 48 * s, 26 * s, sign * 12 * s);
      g.fillStyle(recipe.secondary, 0.94);
      g.fillTriangle(8 * s, 0, 56 * s, sign * 32 * s, 24 * s, sign * 8 * s);
      this.scene.tweens.add({
        targets: g,
        x: toX,
        y: toY + sign * 14,
        scaleX: 1.5,
        scaleY: 1.5,
        alpha: 0,
        duration: 340,
        ease: 'Cubic.easeOut',
        onComplete: () => g.destroy(),
      });
    }
    this.scene.time.delayedCall(120, () => this.fxShockRings(toX, toY, recipe, s, 2));
  }

  private fxDartVolley(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    recipe: MoveVfxRecipe,
    s: number,
    count: number
  ): void {
    const ang = Math.atan2(toY - fromY, toX - fromX);
    for (let i = 0; i < count; i++) {
      const oy = (i - (count - 1) / 2) * 18;
      const dart = this.scene.add
        .ellipse(fromX, fromY + oy, 26 * s, 9 * s, i % 2 === 0 ? recipe.primary : recipe.secondary, 0.95)
        .setStrokeStyle(2, recipe.accent, 0.9)
        .setRotation(ang)
        .setDepth(315);
      this.scene.tweens.add({
        targets: dart,
        x: toX + randInt(-18, 18),
        y: toY + randInt(-24, 24),
        duration: 165,
        delay: i * 45,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          dart.destroy();
          if (i === count - 1) this.fxShockRings(toX, toY, recipe, s * 0.75, 1);
        },
      });
    }
  }

  private fxWaveCrest(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    const dir = toX >= fromX ? 1 : -1;
    const g = this.scene.add.graphics().setPosition(fromX + dir * 40, toY + 35).setDepth(316);
    g.fillStyle(recipe.primary, 0.85);
    g.fillRoundedRect(-26 * s, -96 * s, 52 * s, 108 * s, 24 * s);
    g.fillStyle(recipe.accent, 0.95);
    g.fillCircle(dir * 12 * s, -86 * s, 18 * s);
    g.fillCircle(dir * 22 * s, -62 * s, 13 * s);
    this.scene.tweens.add({
      targets: g,
      x: toX + dir * 28,
      scaleX: 1.45,
      scaleY: 1.25,
      alpha: 0,
      duration: 340,
      ease: 'Cubic.easeOut',
      onComplete: () => g.destroy(),
    });
    this.scene.time.delayedCall(120, () => this.fxShockRings(toX, toY, recipe, s, 2));
  }

  private fxBubbles(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    recipe: MoveVfxRecipe,
    s: number,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const rSize = (8 + Math.random() * 10) * s;
      const b = this.scene.add
        .circle(fromX + randInt(-18, 18), fromY + randInt(-22, 22), rSize, recipe.secondary, 0.38)
        .setStrokeStyle(2.5, recipe.accent, 0.95)
        .setDepth(316);
      this.scene.tweens.add({
        targets: b,
        x: toX + randInt(-48, 48),
        y: toY + randInt(-42, 34),
        scaleX: 1.35,
        scaleY: 1.35,
        alpha: 0,
        duration: 310 + Math.random() * 110,
        delay: i * 24,
        ease: 'Quad.easeOut',
        onComplete: () => b.destroy(),
      });
    }
  }

  private fxIceShards(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    recipe: MoveVfxRecipe,
    s: number,
    count: number
  ): void {
    const ang = Math.atan2(toY - fromY, toX - fromX);
    for (let i = 0; i < count; i++) {
      const oy = (i - (count - 1) / 2) * 20;
      const shard = this.scene.add
        .polygon(fromX, fromY + oy, [-22 * s, 0, 0, -7 * s, 28 * s, 0, 0, 7 * s], recipe.primary, 0.92)
        .setStrokeStyle(2, recipe.accent, 0.98)
        .setRotation(ang)
        .setDepth(317);
      this.scene.tweens.add({
        targets: shard,
        x: toX + randInt(-24, 24),
        y: toY + randInt(-28, 28),
        duration: 185,
        delay: i * 35,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          shard.destroy();
          if (i === count - 1) this.fxShockRings(toX, toY, recipe, s, 2);
        },
      });
    }
  }

  private fxZigzagBolt(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    recipe: MoveVfxRecipe,
    s: number,
    count: number
  ): void {
    for (let b = 0; b < count; b++) {
      const g = this.scene.add.graphics().setDepth(318);
      const segments = 7;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const j = i === 0 || i === segments ? 0 : (i % 2 === 0 ? -1 : 1) * (18 + Math.random() * 14) * s;
        pts.push({
          x: lerp(fromX, toX, t),
          y: lerp(fromY, toY, t) + j + (b - (count - 1) / 2) * 16,
        });
      }
      g.lineStyle(7 * s, recipe.primary, 0.85);
      g.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.strokePath();
      g.lineStyle(3 * s, 0xffffff, 0.98);
      g.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.strokePath();
      this.scene.tweens.add({
        targets: g,
        alpha: 0,
        duration: 210,
        delay: b * 55,
        ease: 'Quad.easeOut',
        onComplete: () => g.destroy(),
      });
    }
  }

  private fxSkyThunder(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    for (let b = 0; b < count; b++) {
      const bx = x + (b === 0 ? 0 : (b % 2 === 0 ? 48 : -48));
      const g = this.scene.add.graphics().setDepth(320);
      const topY = 12;
      const steps = 8;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const jx = i === 0 || i === steps ? 0 : (i % 2 === 0 ? -1 : 1) * (16 + Math.random() * 18) * s;
        pts.push({ x: bx + jx, y: lerp(topY, y + 26, t) });
      }
      g.lineStyle(11 * s, recipe.primary, 0.85);
      g.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.strokePath();
      g.lineStyle(4.5 * s, 0xffffff, 1);
      g.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.strokePath();

      this.scene.tweens.add({
        targets: g,
        alpha: 0,
        duration: 270,
        delay: b * 75,
        ease: 'Quad.easeOut',
        onComplete: () => g.destroy(),
      });
    }
    this.fxShockRings(x, y + 24, recipe, s * 1.15, 3);
  }

  private fxChainArc(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a1 = Math.random() * Math.PI * 2;
      const a2 = a1 + 1.4 + Math.random() * 1.2;
      const rad = 56 * s;
      this.fxZigzagBolt(
        x + Math.cos(a1) * rad,
        y + Math.sin(a1) * rad,
        x + Math.cos(a2) * rad,
        y + Math.sin(a2) * rad,
        recipe,
        s * 0.72,
        1
      );
    }
  }

  private fxSpikes(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) / 2) * 32 * s;
      const h = (78 + (i % 2) * 26) * s;
      const spike = this.scene.add
        .triangle(x + ox, y + 48, 0, h, 18 * s, 0, 36 * s, h, i % 2 === 0 ? recipe.secondary : recipe.primary, 0.96)
        .setStrokeStyle(2.5, recipe.accent, 0.9)
        .setOrigin(0.5, 1)
        .setDepth(316)
        .setScale(1, 0.05);
      this.scene.tweens.add({
        targets: spike,
        scaleY: 1,
        duration: 135,
        delay: i * 40,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: spike,
            y: spike.y + 18,
            alpha: 0,
            duration: 220,
            ease: 'Quad.easeIn',
            onComplete: () => spike.destroy(),
          });
        },
      });
    }
  }

  private fxQuakeFissure(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    const g = this.scene.add.graphics().setDepth(314);
    const yFloor = Math.max(fromY, toY) + 34;
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push({
        x: lerp(fromX + 40, toX + 35, t),
        y: yFloor + (i % 2 === 0 ? -9 : 9) * s,
      });
    }
    g.lineStyle(10 * s, 0x261d15, 0.92);
    g.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.strokePath();
    g.lineStyle(4 * s, recipe.primary, 0.95);
    g.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.strokePath();
    this.scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: 460,
      ease: 'Quad.easeOut',
      onComplete: () => g.destroy(),
    });
    this.fxSpikes(toX, toY, recipe, s * 1.05, 4);
  }

  private fxGears(fromX: number, fromY: number, toX: number, toY: number, recipe: MoveVfxRecipe, s: number): void {
    const gear = this.scene.add
      .star(fromX, fromY, 8, 18 * s, 28 * s, recipe.primary, 0.95)
      .setStrokeStyle(3, recipe.secondary, 0.95)
      .setDepth(317);
    this.scene.tweens.add({
      targets: gear,
      x: toX,
      y: toY,
      angle: 540,
      duration: 240,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        gear.destroy();
        this.fxPopBurst(toX, toY, recipe, s, 3);
      },
    });
  }

  private fxVines(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) / 2) * 24 * s;
      const g = this.scene.add.graphics().setPosition(x + ox, y + 48).setDepth(316);
      g.lineStyle(6 * s, i % 2 === 0 ? recipe.primary : recipe.secondary, 0.94);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-14 * s, -38 * s);
      g.lineTo(14 * s, -78 * s);
      g.lineTo(-8 * s, -118 * s);
      g.strokePath();
      g.setScale(1, 0.08);
      this.scene.tweens.add({
        targets: g,
        scaleY: 1,
        duration: 180,
        delay: i * 35,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: g,
            alpha: 0,
            duration: 230,
            onComplete: () => g.destroy(),
          });
        },
      });
    }
  }

  private fxSpectralEye(x: number, y: number, recipe: MoveVfxRecipe, s: number): void {
    const g = this.scene.add.graphics().setPosition(x, y - 28).setDepth(319);
    g.fillStyle(recipe.secondary, 0.9);
    g.fillEllipse(0, 0, 96 * s, 44 * s);
    g.lineStyle(3.5, recipe.accent, 0.98);
    g.strokeEllipse(0, 0, 96 * s, 44 * s);
    g.fillStyle(0xffd754, 0.98);
    g.fillCircle(0, 0, 14 * s);
    g.fillStyle(0x160b29, 1);
    g.fillEllipse(0, 0, 7 * s, 22 * s);
    g.setScale(0.2, 0.05);
    this.scene.tweens.add({
      targets: g,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 180,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.fxShockRings(x, y, recipe, s * 0.9, 2);
        this.scene.tweens.add({
          targets: g,
          scaleY: 0.05,
          alpha: 0,
          duration: 210,
          onComplete: () => g.destroy(),
        });
      },
    });
  }

  private fxSoulDrain(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    recipe: MoveVfxRecipe,
    s: number,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const orb = this.scene.add
        .circle(
          toX + randInt(-34, 34),
          toY + randInt(-34, 34),
          9 * s,
          i % 2 === 0 ? recipe.primary : recipe.accent,
          0.95
        )
        .setDepth(318);
      this.scene.tweens.add({
        targets: orb,
        x: fromX,
        y: fromY,
        scale: 0.35,
        alpha: 0,
        duration: 340,
        delay: i * 38,
        ease: 'Cubic.easeInOut',
        onComplete: () => orb.destroy(),
      });
    }
  }

  private fxEclipse(x: number, y: number, recipe: MoveVfxRecipe, s: number): void {
    const corona = this.scene.add
      .circle(x, y, 52 * s, recipe.secondary, 0.85)
      .setDepth(317)
      .setScale(0.2);
    const moon = this.scene.add
      .circle(x, y, 42 * s, 0x0e071c, 0.98)
      .setStrokeStyle(3, recipe.accent, 0.9)
      .setDepth(318)
      .setScale(0.2);
    this.scene.tweens.add({
      targets: [corona, moon],
      scaleX: 1.25,
      scaleY: 1.25,
      duration: 190,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.fxShockRings(x, y, recipe, s * 1.1, 2);
        this.scene.tweens.add({
          targets: [corona, moon],
          scaleX: 0.1,
          scaleY: 0.1,
          alpha: 0,
          duration: 210,
          ease: 'Quad.easeIn',
          onComplete: () => {
            corona.destroy();
            moon.destroy();
          },
        });
      },
    });
  }

  private fxGlyphStorm(x: number, y: number, recipe: MoveVfxRecipe, s: number, count: number): void {
    const glyphs = ['✦', '❖', '⚡', '★', '◆', 'A', 'Z', 'Ω', '§'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count;
      const rad = 82 * s;
      const ch = glyphs[i % glyphs.length];
      const txt = this.scene.add
        .text(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad, ch, {
          fontFamily: 'Consolas, monospace',
          fontSize: `${Math.round(24 * s)}px`,
          fontStyle: 'bold',
          color: `#${recipe.accent.toString(16).padStart(6, '0')}`,
          stroke: `#${recipe.primary.toString(16).padStart(6, '0')}`,
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(320);
      this.scene.tweens.add({
        targets: txt,
        x,
        y,
        angle: 180,
        scale: 1.5,
        alpha: 0,
        duration: 300,
        delay: i * 32,
        ease: 'Cubic.easeIn',
        onComplete: () => txt.destroy(),
      });
    }
    this.scene.time.delayedCall(150, () => this.fxShockRings(x, y, recipe, s, 2));
  }

  public destroy(): void {
    if (this.flashRect) {
      this.flashRect.destroy();
      this.flashRect = null;
    }
  }
}
