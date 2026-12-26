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
  bossMonsterName?: string;
  bossAccentColor?: string;
  bossPortraitPath?: string;
  bossQuote?: string;
  startedAt: number;
}

export interface GrandVerseProgress {
  totalChars: number;
  typedChars: number;
  progressRatio: number;
  currentWordIndex: number;
  totalWords: number;
  nextChar: string | null;
  needsSpace: boolean;
  needsShift: boolean;
}

const SHIFTED_SYMBOL_SET = new Set([
  '!',
  '@',
  '#',
  '$',
  '%',
  '^',
  '&',
  '*',
  '(',
  ')',
  '_',
  '+',
  '?',
  ':',
  '"',
  '<',
  '>',
  '{',
  '}',
  '|',
  '~',
]);

export function requiresShiftForChar(ch: string): boolean {
  if (!ch || ch.length !== 1) return false;
  if (SHIFTED_SYMBOL_SET.has(ch)) return true;
  return ch !== ch.toLowerCase() && ch === ch.toUpperCase();
}

export function getGrandVerseProgress(phrase: string, typedLength: number): GrandVerseProgress {
  const safeTyped = clamp(Math.floor(typedLength), 0, phrase.length);
  const words = phrase.split(' ');
  const totalWords = Math.max(1, words.length);
  let currentWordIndex = 0;
  for (let i = 0; i < safeTyped; i++) {
    if (phrase[i] === ' ') {
      currentWordIndex = Math.min(totalWords - 1, currentWordIndex + 1);
    }
  }
  const nextChar = safeTyped < phrase.length ? phrase[safeTyped] : null;
  return {
    totalChars: phrase.length,
    typedChars: safeTyped,
    progressRatio: phrase.length > 0 ? safeTyped / phrase.length : 1,
    currentWordIndex,
    totalWords,
    nextChar,
    needsSpace: nextChar === ' ',
    needsShift: nextChar ? requiresShiftForChar(nextChar) : false,
  };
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
  bossMonsterName?: string;
  bossAccentColor?: string;
  bossPortraitPath?: string;
  bossQuote?: string;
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
  const baseSec = clamp((phrase.length / charsPerSec) * 1.65 + 2.8, 6.5, 13.0) / tempo;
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
    bossMonsterName: opts.bossMonsterName,
    bossAccentColor: opts.bossAccentColor,
    bossPortraitPath: opts.bossPortraitPath,
    bossQuote: opts.bossQuote,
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
