import type { BiomeId } from '../types';
import { clamp } from './formulas';

export interface GrandVerseState {
  active: boolean;
  phrase: string;
  typed: string;
  typos: number;
  durationMs: number;
  remainingMs: number;
  cozyUncapped: boolean;
  bossSlotIndex: number;
  bossName: string;
  startedAt: number;
}

/**
 * Biome-tailored multi-word Grand Verses unleashed once when a Scribe Master's Ace
 * drops to <= 50% HP, training real multi-word SPACE-bar cadence!
 */
export const BIOME_GRAND_VERSES: Record<BiomeId, readonly string[]> = {
  HomeRowMeadows: [
    'ash flask dash',
    'glad lad salad',
    'flash glass flag',
    'half sash fall',
  ],
  CanopyReach: [
    'swift tower plume',
    'quiet wind spire',
    'write pure power',
    'upper tree route',
  ],
  SunkenCaverns: [
    'bronze cavern vault',
    'magic crystal anvil',
    'vivid magma cabin',
    'marble climb zest',
  ],
  TwinPeakCitadel: [
    'Crown Shift Valor',
    'Noble Peak Aegis',
    'Polaris Star Crest',
    'Silver Spire Knight',
  ],
  ClockworkFoundry: [
    'gear-9 spark #40',
    'reset-0 valve 12!',
    'clock-8 steam 100',
    'piston-5 bolt #7',
  ],
  InkwellAbyss: [
    'starlit ink rhythm',
    'zephyr quill abyss',
    'phantom tide glyph',
    'astral verse codex',
  ],
  CoralScriptReef: [
    "don't drift, dive!",
    "tide's calm, steer!",
    "reef's bright pearl",
    "let's chart lagoon!",
  ],
  AmberglassDunes: [
    'blaze across dunes',
    'swift mirage sprint',
    'golden oasis wind',
    'saffron solar burst',
  ],
  VerdantScriptorium: [
    'living folio bloom',
    'verdant bamboo scroll',
    'botanical ink canopy',
    'serene terrace verse',
  ],
  PrismaticSpire: [
    'Refract Aurora Crown!',
    'Boundless Prism Zenith!',
    'Grand Lexicon Symphony!',
    'Luminous Spire Ascend!',
  ],
};

export function pickGrandVersePhrase(
  biomeId: BiomeId,
  rng: () => number = Math.random
): string {
  const pool = BIOME_GRAND_VERSES[biomeId] ?? BIOME_GRAND_VERSES.HomeRowMeadows;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

export function createGrandVerseState(opts: {
  biomeId: BiomeId;
  bossSlotIndex: number;
  bossName: string;
  rollingWpm: number;
  tempoScale?: number;
  cozyMode?: boolean;
  rng?: () => number;
  nowMs?: number;
}): GrandVerseState {
  const phrase = pickGrandVersePhrase(opts.biomeId, opts.rng);
  const wpm = clamp(opts.rollingWpm || 25, 10, 90);
  const tempo = clamp(opts.tempoScale ?? 1.0, 0.5, 2.0);
  const charsPerSec = (wpm * 5) / 60;
  const baseSec = clamp((phrase.length / charsPerSec) * 2.1 + 3.2, 6.5, 18.0) / tempo;
  const durationMs = Math.round(baseSec * 1000);

  return {
    active: true,
    phrase,
    typed: '',
    typos: 0,
    durationMs,
    remainingMs: durationMs,
    cozyUncapped: Boolean(opts.cozyMode),
    bossSlotIndex: opts.bossSlotIndex,
    bossName: opts.bossName,
    startedAt: opts.nowMs ?? Date.now(),
  };
}

export function matchesGrandVerseChar(pressedKey: string, expectedChar: string): boolean {
  if (!expectedChar || pressedKey.length !== 1) return false;
  if (expectedChar === ' ') return pressedKey === ' ';
  const requiresShiftUpper =
    expectedChar !== expectedChar.toLowerCase() && expectedChar === expectedChar.toUpperCase();
  if (requiresShiftUpper) {
    return pressedKey === expectedChar;
  }
  return pressedKey.toLowerCase() === expectedChar.toLowerCase();
}
