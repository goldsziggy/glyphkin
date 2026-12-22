import type { WordPack } from '../types';
import { contentRegistry } from '../data/registry';

export type WordBucket = 'parry' | 'short' | 'medium' | 'skill';

const ALL_BUCKETS: WordBucket[] = ['short', 'medium', 'skill', 'parry'];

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
  /** When wild capture prompt "CATCH" is active, avoid 'c' starts if alternatives exist */
  reserveCaptureKey?: boolean;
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

    // 1. Priority MCP queued tutor words
    if (options.queuedWordProvider) {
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
    const otherBuckets = [options.bucket, ...ALL_BUCKETS.filter((b) => b !== options.bucket)];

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
          const list = pack[bucket];
          if (!Array.isArray(list)) continue;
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
    const stages: Array<() => string[]> = [
      // Stage 1: exact requested packs + requested bucket + anti-repeat + capture 'c' reserve
      () => collect(primaryPacks, [options.bucket], excludedWithCapture, true),
      // Stage 2: expanded packs (adds home_plus_vowels) + requested bucket + anti-repeat + capture 'c' reserve
      () => collect(expandedPacks, [options.bucket], excludedWithCapture, true),
      // Stage 3: expanded packs + all buckets + anti-repeat + capture 'c' reserve
      () => collect(expandedPacks, otherBuckets, excludedWithCapture, true),
      // Stage 4: if capture 'c' reserve blocked all candidates, allow 'c' while preserving anti-repeat
      () =>
        options.reserveCaptureKey
          ? collect(expandedPacks, otherBuckets, excludedBase, true)
          : [],
      // Stage 5: relax 12-word anti-repeat while STILL enforcing first-letter uniqueness
      () => collect(primaryPacks, [options.bucket], excludedWithCapture, false),
      () => collect(expandedPacks, otherBuckets, excludedBase, false),
    ];

    let candidates: string[] = [];
    for (const stage of stages) {
      candidates = stage();
      if (candidates.length > 0) break;
    }

    if (candidates.length === 0) {
      candidates = SAFE_ALPHABET_FALLBACK.filter(
        (w) => !excludedWithCapture.has(normalizeFirstLetter(w))
      );
      if (candidates.length === 0) {
        candidates = SAFE_ALPHABET_FALLBACK.filter(
          (w) => !excludedBase.has(normalizeFirstLetter(w))
        );
      }
      if (candidates.length === 0) {
        candidates = ['ash'];
      }
    }

    const chosen = this.weightedPick(candidates, weakKeys, rng);
    this.recordRecent(chosen);
    return chosen;
  }

  pullCaptureChant(options: {
    packIds: string[];
    weakKeys?: Record<string, number>;
    rng?: () => number;
    getWordPack?: (packId: string) => WordPack | undefined;
  }): [string, string, string] {
    const usedFirstLetters = new Set<string>();
    const w1 = this.pullWord({
      packIds: options.packIds,
      bucket: 'short',
      activeFirstLetters: usedFirstLetters,
      weakKeys: options.weakKeys,
      rng: options.rng,
      getWordPack: options.getWordPack,
    });
    usedFirstLetters.add(normalizeFirstLetter(w1));

    const w2 = this.pullWord({
      packIds: options.packIds,
      bucket: 'medium',
      activeFirstLetters: usedFirstLetters,
      weakKeys: options.weakKeys,
      rng: options.rng,
      getWordPack: options.getWordPack,
    });
    usedFirstLetters.add(normalizeFirstLetter(w2));

    const w3 = this.pullWord({
      packIds: options.packIds,
      bucket: 'skill',
      activeFirstLetters: usedFirstLetters,
      weakKeys: options.weakKeys,
      rng: options.rng,
      getWordPack: options.getWordPack,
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
