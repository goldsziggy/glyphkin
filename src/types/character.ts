export type TrainerGenderStyle = 'boy' | 'girl';

export type CharacterDirection = 'up' | 'left' | 'down' | 'right';

export type CharacterAnimAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'prism_throw'
  | 'victory_emote';

export type CharacterRole =
  | 'player_preset'
  | 'sanctuary_npc'
  | 'scribe_boss'
  | 'apprentice_trainer';

export type CharacterBodyType = 'child' | 'teen' | 'male' | 'female';

export interface CharacterLayerSpec {
  /** Sheet definition file stem in Universal LPC Revised (e.g., 'body', 'torso_clothes_vest') */
  defId: string;
  /** Color/style variant name in the LPC sheet definition (e.g., 'blue', 'light') */
  variant: string;
  /** Optional explicit body override for unisex/shared layers */
  bodyOverride?: CharacterBodyType;
  /** Optional tint hex applied cleanly via sharp modulate/tint if needed */
  tintHex?: string;
}

export interface CharacterAppearancePreset {
  id: string;
  name: string;
  title: string;
  role: CharacterRole;
  /** Present on playable trainer presets ('boy' | 'girl') */
  style?: TrainerGenderStyle;
  bodyType: CharacterBodyType;
  /** Short flavor tagline shown in Trainer Picker & Mirror */
  tagline: string;
  accentColor: string;
  swatchHex: string;
  /** Compiled lossless WebP atlas & Phaser JSON Hash paths */
  atlasPath: string;
  atlasJsonPath: string;
  portraitPath: string;
  /** Ordered LPC layer stack (strictly CC0 / OGA-BY 3.0 verified) */
  layers: CharacterLayerSpec[];
}

export interface PlayerAppearanceState {
  style: TrainerGenderStyle;
  presetId: string;
  playerName: string;
}

export const DEFAULT_PLAYER_APPEARANCE: PlayerAppearanceState = {
  style: 'boy',
  presetId: 'boy_cobalt',
  playerName: 'Explorer',
};

export interface CharacterAnimConfig {
  action: CharacterAnimAction;
  fps: number;
  repeat: number; // -1 for loop, 0 for one-shot
  frameCount: number;
}

export const CHARACTER_ANIM_CONFIGS: Record<CharacterAnimAction, CharacterAnimConfig> = {
  idle: { action: 'idle', fps: 5, repeat: -1, frameCount: 2 },
  walk: { action: 'walk', fps: 11, repeat: -1, frameCount: 8 },
  run: { action: 'run', fps: 14, repeat: -1, frameCount: 8 },
  prism_throw: { action: 'prism_throw', fps: 12, repeat: 0, frameCount: 6 },
  victory_emote: { action: 'victory_emote', fps: 9, repeat: -1, frameCount: 4 },
};
