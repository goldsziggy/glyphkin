import type { PlayerSettings } from '../types';

export type DifficultyPresetId = 'cozy' | 'standard' | 'master';
export type DetectedDifficultyId = DifficultyPresetId | 'custom';

export type DifficultyPresetFields = Pick<
  PlayerSettings,
  | 'cozyMode'
  | 'veteranMode'
  | 'adaptiveTempo'
  | 'autoHealAfterBattle'
  | 'tempoScale'
  | 'catchMode'
  | 'fingerGuideHints'
>;

export interface DifficultyPresetDefinition {
  id: DifficultyPresetId;
  hotkey: '1' | '2' | '3';
  name: string;
  shortLabel: string;
  badge?: string;
  tagline: string;
  audience: string;
  accentHex: string;
  highlights: string[];
  settings: DifficultyPresetFields;
}

export const DEFAULT_DIFFICULTY_PRESET: DifficultyPresetId = 'standard';

export const DIFFICULTY_PRESET_ORDER: readonly DifficultyPresetId[] = [
  'cozy',
  'standard',
  'master',
];

export const DIFFICULTY_PRESETS: Record<DifficultyPresetId, DifficultyPresetDefinition> = {
  cozy: {
    id: 'cozy',
    hotkey: '1',
    name: 'Cozy Story',
    shortLabel: 'Cozy',
    badge: 'RELAXED',
    tagline: 'Calm, turn-based typing with zero timer pressure and full healing after battles.',
    audience: 'Great for beginners, younger scribes, or relaxed story play.',
    accentHex: '#4ade80',
    highlights: [
      'No enemy ATB attack timer (Cozy Mode ON)',
      'Relaxed Soul-Binding catches with no countdown',
      'Auto-heal & revive squad after every battle',
      'Gentle 0.85× tempo & finger-posture hints ON',
    ],
    settings: {
      cozyMode: true,
      veteranMode: false,
      adaptiveTempo: true,
      autoHealAfterBattle: true,
      tempoScale: 0.85,
      catchMode: 'relaxed',
      fingerGuideHints: true,
    },
  },
  standard: {
    id: 'standard',
    hotkey: '2',
    name: 'Balanced Adventure',
    shortLabel: 'Balanced',
    badge: 'RECOMMENDED',
    tagline: 'Classic typing monster-catcher pacing that adapts smoothly to your typing speed.',
    audience: 'The intended Glyphkin journey across all 10 regions.',
    accentHex: '#ffd754',
    highlights: [
      'Active ATB combat scaled to your rolling WPM (1.00×)',
      'Standard Chance % Soul-Binding catching',
      'Persistent HP — heal with Potions, Revives & Dojo',
      'Progressive Home-Row → Multi-Row biome word packs',
    ],
    settings: {
      cozyMode: false,
      veteranMode: false,
      adaptiveTempo: true,
      autoHealAfterBattle: false,
      tempoScale: 1.0,
      catchMode: 'chance',
      fingerGuideHints: true,
    },
  },
  master: {
    id: 'master',
    hotkey: '3',
    name: 'Master Scribe',
    shortLabel: 'Master',
    badge: 'CHALLENGE',
    tagline: 'Fast real-time combat, strict zero-typo captures, and full-dictionary words from step one.',
    audience: 'Built for confident touch-typists seeking arcade intensity.',
    accentHex: '#f87171',
    highlights: [
      'Fast 1.30× enemy ATB & tighter parry windows',
      'Hard Timed Soul-Binding (0 typos allowed)',
      'Veteran Mode: full dictionary & all regions unlocked',
      'Persistent HP & finger-posture hints OFF',
    ],
    settings: {
      cozyMode: false,
      veteranMode: true,
      adaptiveTempo: true,
      autoHealAfterBattle: false,
      tempoScale: 1.3,
      catchMode: 'hard',
      fingerGuideHints: false,
    },
  },
};

export function isDifficultyPresetId(value: unknown): value is DifficultyPresetId {
  return value === 'cozy' || value === 'standard' || value === 'master';
}

/**
 * Applies a difficulty preset onto an existing PlayerSettings object while preserving
 * personal ergonomics, screen-shake comfort, and audio/voice preferences.
 */
export function applyDifficultyPreset(
  base: PlayerSettings,
  presetId: DifficultyPresetId
): PlayerSettings {
  const preset = DIFFICULTY_PRESETS[presetId];
  return {
    ...base,
    ...preset.settings,
  };
}

/**
 * Detects whether the gameplay difficulty knobs on a PlayerSettings object match one of
 * the 3 default presets, or 'custom' if any gameplay setting has been individually customized.
 */
export function detectDifficultyPreset(settings: Partial<PlayerSettings>): DetectedDifficultyId {
  const cozyMode = Boolean(settings.cozyMode ?? false);
  const veteranMode = Boolean(settings.veteranMode ?? false);
  const adaptiveTempo = settings.adaptiveTempo !== false;
  const autoHealAfterBattle = Boolean(settings.autoHealAfterBattle ?? false);
  const tempoScale =
    typeof settings.tempoScale === 'number' && Number.isFinite(settings.tempoScale)
      ? settings.tempoScale
      : 1.0;
  const catchMode = settings.catchMode ?? 'chance';
  const fingerGuideHints = settings.fingerGuideHints !== false;

  for (const id of DIFFICULTY_PRESET_ORDER) {
    const p = DIFFICULTY_PRESETS[id].settings;
    if (
      cozyMode === p.cozyMode &&
      veteranMode === p.veteranMode &&
      adaptiveTempo === p.adaptiveTempo &&
      autoHealAfterBattle === Boolean(p.autoHealAfterBattle) &&
      Math.abs(tempoScale - p.tempoScale) < 0.015 &&
      catchMode === p.catchMode &&
      fingerGuideHints === Boolean(p.fingerGuideHints)
    ) {
      return id;
    }
  }
  return 'custom';
}

/**
 * Returns true if any non-difficulty comfort/ergonomics/audio preference differs from defaults.
 */
export function hasCustomPersonalPreferences(settings: PlayerSettings): boolean {
  return (
    (settings.keyboardLayout ?? 'qwerty') !== 'qwerty' ||
    (settings.screenShake ?? 'subtle') !== 'subtle' ||
    Boolean(settings.muted) ||
    settings.voiceNarration === false ||
    Math.abs((settings.masterVolume ?? 0.75) - 0.75) > 0.015 ||
    Math.abs((settings.musicVolume ?? 0.85) - 0.85) > 0.015 ||
    Math.abs((settings.sfxVolume ?? 0.9) - 0.9) > 0.015 ||
    Math.abs((settings.voiceVolume ?? 0.95) - 0.95) > 0.015
  );
}
