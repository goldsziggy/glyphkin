import type { KeyboardLayoutId, MoveElement, WordPack } from '../types';
import { contentRegistry } from '../data/registry';
import { getLayoutAdaptedPool } from './keyboardLayout';

export type WordBucket =
  | 'parry'
  | 'short'
  | 'medium'
  | 'skill'
  | 'skill_ember'
  | 'skill_tide'
  | 'skill_volt'
  | 'skill_terra'
  | 'skill_gloom'
  | 'synergy_combo';

const CORE_BUCKETS: WordBucket[] = ['short', 'medium', 'skill', 'parry'];

const ELEMENTAL_SKILL_BUCKETS = new Set<WordBucket>([
  'skill_ember',
  'skill_tide',
  'skill_volt',
  'skill_terra',
  'skill_gloom',
  'synergy_combo',
]);

/**
 * Resolves the themed dictionary bucket for a Skill or Dual-Monster Synergy move.
 */
export function getElementSkillBucket(
  element: MoveElement,
  isSynergy = false
): WordBucket {
  if (isSynergy) return 'synergy_combo';
  switch (element) {
    case 'Ember':
      return 'skill_ember';
    case 'Tide':
      return 'skill_tide';
    case 'Volt':
      return 'skill_volt';
    case 'Terra':
      return 'skill_terra';
    case 'Gloom':
      return 'skill_gloom';
    default:
      return 'skill';
  }
}

/**
 * Emergency fallback pool covering every letter a-z so first-letter uniqueness
 * can never deadlock regardless of custom pack size or active exclusions.
 */
const SAFE_ALPHABET_FALLBACK: string[] = [
  'ash',
  'bold',
  'crest',
  'dash',
  'elm',
  'flash',
  'glass',
  'halt',
  'ink',
  'jade',
  'kale',
  'lad',
  'mist',
  'nest',
  'oak',
  'plume',
  'quill',
  'rune',
  'salad',
  'tide',
  'urn',
  'vale',
  'wash',
  'xeno',
  'yarn',
  'zinc',
];

export interface PullWordOptions {
  packIds: string[];
  bucket: WordBucket;
  activeFirstLetters: Set<string>;
  weakKeys?: Record<string, number>;
  queuedWordProvider?: (excludedFirstLetters: Set<string>) => string | null;
  rng?: () => number;
  /** Optional pack resolver override for isolated tests */
  getWordPack?: (packId: string) => WordPack | undefined;
  /** When wild capture prompt "CATCH" is active, avoid 'c' starts so catch never collides */
  reserveCaptureKey?: boolean;
  /** Physical keyboard layout adaptation for Home/Top/Bottom row word packs */
  keyboardLayout?: KeyboardLayoutId;
}

/**
 * Pure weak-key scoring helper:
 * weight = 1.0 + sum(weakKeys[ch] * 6.0) across unique lowercase characters.
 */
export function scoreWordWeight(word: string, weakKeys: Record<string, number> = {}): number {
  const seen = new Set<string>();
  let weight = 1.0;
  for (const ch of word.toLowerCase()) {
    if (seen.has(ch)) continue;
    seen.add(ch);
    const errRate = weakKeys[ch];
    if (typeof errRate === 'number' && Number.isFinite(errRate) && errRate > 0) {
      weight += errRate * 6.0;
    }
  }
  return weight;
}

function normalizeFirstLetter(word: string): string {
  return (word[0] ?? '').toLowerCase();
}

export class WordPuller {
  private recentWords: string[] = [];
  private readonly maxRecent: number;

  constructor(maxRecent = 12) {
    this.maxRecent = Math.max(1, maxRecent);
  }

  getRecentWords(): string[] {
    return [...this.recentWords];
  }

  clearRecent(): void {
    this.recentWords = [];
  }

  recordRecent(word: string): void {
    const normalized = word.trim().toLowerCase();
    if (!normalized) return;
    this.recentWords.push(normalized);
    while (this.recentWords.length > this.maxRecent) {
      this.recentWords.shift();
    }
  }

  pullWord(options: PullWordOptions): string {
    const rng = options.rng ?? Math.random;
    const weakKeys = options.weakKeys ?? {};
    const resolvePack = options.getWordPack ?? ((id: string) => contentRegistry.getWordPack(id));

    const excludedBase = new Set<string>();
    for (const ch of options.activeFirstLetters) {
      const lowered = ch.trim().toLowerCase();
      if (lowered) excludedBase.add(lowered[0]);
    }

    const excludedWithCapture = options.reserveCaptureKey
      ? new Set<string>([...excludedBase, 'c'])
      : excludedBase;

    // 1. Priority MCP queued tutor words (skip for parry so parries stay snappy & non-colliding)
    if (options.queuedWordProvider && options.bucket !== 'parry') {
      const queuedPreferred = options.queuedWordProvider(excludedWithCapture);
      if (queuedPreferred) {
        this.recordRecent(queuedPreferred);
        return queuedPreferred;
      }
      if (options.reserveCaptureKey) {
        const queuedFallback = options.queuedWordProvider(excludedBase);
        if (queuedFallback) {
          this.recordRecent(queuedFallback);
          return queuedFallback;
        }
      }
    }

    const recentSet = new Set(this.recentWords);
    const primaryPacks = options.packIds.length > 0 ? options.packIds : ['home_row'];
    const expandedPacks = Array.from(new Set([...primaryPacks, 'home_plus_vowels', 'home_row']));
    const isElementalSkill = ELEMENTAL_SKILL_BUCKETS.has(options.bucket);
    const fallbackBuckets: WordBucket[] = isElementalSkill
      ? [options.bucket, 'skill', ...CORE_BUCKETS.filter((b) => b !== 'skill')]
      : [options.bucket, ...CORE_BUCKETS.filter((b) => b !== options.bucket)];

    const collect = (
      packIds: string[],
      buckets: WordBucket[],
      excludedFirst: Set<string>,
      enforceRecent: boolean
    ): string[] => {
      const seenWords = new Set<string>();
      const out: string[] = [];
      for (const packId of packIds) {
        const pack = resolvePack(packId);
        if (!pack) continue;
        for (const bucket of buckets) {
          const rawList = pack[bucket];
          if (!Array.isArray(rawList)) continue;
          const list =
            options.keyboardLayout && options.keyboardLayout !== 'qwerty'
              ? getLayoutAdaptedPool([packId], rawList, options.keyboardLayout)
              : rawList;
          for (const raw of list) {
            const word = raw.trim();
            if (word.length < 2) continue;
            const lower = word.toLowerCase();
            if (seenWords.has(lower)) continue;
            const first = normalizeFirstLetter(word);
            if (!first || excludedFirst.has(first)) continue;
            if (enforceRecent && recentSet.has(lower)) continue;
            seenWords.add(lower);
            out.push(word);
          }
        }
      }
      return out;
    };

    // Progressive fallback stages while ALWAYS preserving activeFirstLetters uniqueness
    // and strictly reserving 'c' whenever catch is active (especially for Parry!)
    const stages: Array<() => string[]> = [
      // Stage 1: exact requested packs + requested bucket + anti-repeat + capture 'c' reserve
      () => collect(primaryPacks, [options.bucket], excludedWithCapture, true),
      // Stage 1b: if elemental/synergy skill bucket was empty in primary packs, try generic 'skill' in primary packs
      () => (isElementalSkill ? collect(primaryPacks, ['skill'], excludedWithCapture, true) : []),
      // Stage 2: expanded packs + requested bucket + anti-repeat + capture 'c' reserve
      () => collect(expandedPacks, [options.bucket], excludedWithCapture, true),
      // Stage 3: expanded packs + fallback buckets + anti-repeat + capture 'c' reserve
      () => collect(expandedPacks, fallbackBuckets, excludedWithCapture, true),
      // Stage 4: relax 12-word anti-repeat while STILL enforcing first-letter uniqueness & 'c' reserve
      () => collect(primaryPacks, [options.bucket], excludedWithCapture, false),
      () => collect(expandedPacks, fallbackBuckets, excludedWithCapture, false),
      // Stage 5: safe alphabet fallback respecting both activeFirstLetters AND capture 'c' reserve
      () => SAFE_ALPHABET_FALLBACK.filter((w) => !excludedWithCapture.has(normalizeFirstLetter(w))),
      // Stage 6 (last resort if all 25 non-'c' letters somehow excluded): allow 'c'
      () =>
        options.reserveCaptureKey
          ? collect(expandedPacks, fallbackBuckets, excludedBase, false)
          : [],
    ];

    let candidates: string[] = [];
    for (const stage of stages) {
      candidates = stage();
      if (candidates.length > 0) break;
    }

    if (candidates.length === 0) {
      candidates = SAFE_ALPHABET_FALLBACK.filter(
        (w) => !excludedBase.has(normalizeFirstLetter(w))
      );
      if (candidates.length === 0) {
        candidates = ['ash'];
      }
    }

    const chosen = this.weightedPick(candidates, weakKeys, rng);
    this.recordRecent(chosen);
    return chosen;
  }

  /**
   * Dedicated helper guaranteeing activeParryWord[0] is NEVER shared with any visible move card
   * (cards[0..3]) or 'c' when catch is available.
   */
  pullParryWord(options: {
    packIds: string[];
    visibleCardWords: string[];
    reserveCaptureKey: boolean;
    extraExcludedFirstLetters?: Iterable<string>;
    weakKeys?: Record<string, number>;
    rng?: () => number;
    getWordPack?: (packId: string) => WordPack | undefined;
    keyboardLayout?: KeyboardLayoutId;
  }): string {
    const activeFirstLetters = new Set<string>();
    for (const word of options.visibleCardWords) {
      const first = normalizeFirstLetter(word);
      if (first) activeFirstLetters.add(first);
    }
    if (options.extraExcludedFirstLetters) {
      for (const ch of options.extraExcludedFirstLetters) {
        const first = normalizeFirstLetter(ch);
        if (first) activeFirstLetters.add(first);
      }
    }

    return this.pullWord({
      packIds: options.packIds,
      bucket: 'parry',
      activeFirstLetters,
      weakKeys: options.weakKeys,
      rng: options.rng,
      getWordPack: options.getWordPack,
      reserveCaptureKey: options.reserveCaptureKey,
      keyboardLayout: options.keyboardLayout,
    });
  }

  pullCaptureChant(options: {
    packIds: string[];
    weakKeys?: Record<string, number>;
    rng?: () => number;
    getWordPack?: (packId: string) => WordPack | undefined;
    keyboardLayout?: KeyboardLayoutId;
  }): [string, string, string] {
    const usedFirstLetters = new Set<string>();
    const w1 = this.pullWord({
      packIds: options.packIds,
      bucket: 'short',
      activeFirstLetters: usedFirstLetters,
      weakKeys: options.weakKeys,
      rng: options.rng,
      getWordPack: options.getWordPack,
      keyboardLayout: options.keyboardLayout,
    });
    usedFirstLetters.add(normalizeFirstLetter(w1));

    const w2 = this.pullWord({
      packIds: options.packIds,
      bucket: 'medium',
      activeFirstLetters: usedFirstLetters,
      weakKeys: options.weakKeys,
      rng: options.rng,
      getWordPack: options.getWordPack,
      keyboardLayout: options.keyboardLayout,
    });
    usedFirstLetters.add(normalizeFirstLetter(w2));

    const w3 = this.pullWord({
      packIds: options.packIds,
      bucket: 'skill',
      activeFirstLetters: usedFirstLetters,
      weakKeys: options.weakKeys,
      rng: options.rng,
      getWordPack: options.getWordPack,
      keyboardLayout: options.keyboardLayout,
    });

    return [w1, w2, w3];
  }

  private weightedPick(
    candidates: string[],
    weakKeys: Record<string, number>,
    rng: () => number
  ): string {
    if (candidates.length === 1) return candidates[0];

    const weights = candidates.map((w) => scoreWordWeight(w, weakKeys));
    const totalWeight = weights.reduce((acc, v) => acc + v, 0);
    if (totalWeight <= 0) {
      return candidates[Math.floor(rng() * candidates.length) % candidates.length];
    }

    let roll = Math.max(0, Math.min(0.9999999, rng())) * totalWeight;
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        return candidates[i];
      }
    }
    return candidates[candidates.length - 1];
  }
}
