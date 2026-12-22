import type {
  BiomeId,
  BiomeSpawnEntry,
  DictionaryData,
  ModBundle,
  MonsterDefinition,
  MoveDefinition,
  WordPack,
} from '../types';
import baseMonstersJson from './monsters.json';
import baseMovesJson from './moves.json';
import baseDictionaryJson from './dictionary.json';
import { DEFAULT_BIOME_SPAWNS } from './biomes';

type MonsterHotRegisterHook = (monster: MonsterDefinition) => Promise<void> | void;

export class ContentRegistry {
  private monsters = new Map<string, MonsterDefinition>();
  private moves = new Map<string, MoveDefinition>();
  private wordPacks = new Map<string, WordPack>();
  private biomeSpawns = new Map<string, BiomeSpawnEntry[]>();
  private queuedWords: string[] = [];
  private monsterHooks = new Set<MonsterHotRegisterHook>();

  constructor() {
    this.resetToBase();
  }

  resetToBase(): void {
    this.monsters.clear();
    this.moves.clear();
    this.wordPacks.clear();
    this.biomeSpawns.clear();

    for (const m of baseMonstersJson as MonsterDefinition[]) {
      this.monsters.set(m.id, m);
    }
    for (const mv of baseMovesJson as MoveDefinition[]) {
      this.moves.set(mv.id, mv);
    }
    const dict = baseDictionaryJson as DictionaryData;
    for (const [id, pack] of Object.entries(dict)) {
      this.wordPacks.set(id, { ...pack, id });
    }
    for (const [biomeId, spawns] of Object.entries(DEFAULT_BIOME_SPAWNS)) {
      this.biomeSpawns.set(
        biomeId,
        spawns.map((s) => ({ ...s }))
      );
    }
  }

  applyModBundle(bundle: ModBundle): void {
    if (bundle.wordPacks) {
      for (const [id, pack] of Object.entries(bundle.wordPacks)) {
        this.wordPacks.set(id, { ...pack, id });
      }
    }
    if (Array.isArray(bundle.monsters)) {
      for (const m of bundle.monsters) {
        this.monsters.set(m.id, m);
      }
    }
    if (bundle.biomeTables) {
      for (const [biomeId, spawns] of Object.entries(bundle.biomeTables)) {
        this.biomeSpawns.set(
          biomeId,
          spawns.map((s) => ({ ...s }))
        );
      }
    }
  }

  onMonsterUpserted(hook: MonsterHotRegisterHook): () => void {
    this.monsterHooks.add(hook);
    return () => this.monsterHooks.delete(hook);
  }

  getMonster(id: string): MonsterDefinition | undefined {
    return this.monsters.get(id);
  }

  listMonsters(): MonsterDefinition[] {
    return Array.from(this.monsters.values()).sort((a, b) => a.dexNumber - b.dexNumber);
  }

  listMvpMonsters(): MonsterDefinition[] {
    return this.listMonsters().filter((m) => m.mvp);
  }

  listStarters(): MonsterDefinition[] {
    return this.listMonsters().filter((m) => m.isStarter);
  }

  async upsertMonster(monster: MonsterDefinition): Promise<MonsterDefinition> {
    this.monsters.set(monster.id, monster);
    for (const hook of this.monsterHooks) {
      await hook(monster);
    }
    return monster;
  }

  getMove(id: string): MoveDefinition | undefined {
    return this.moves.get(id);
  }

  listMoves(): MoveDefinition[] {
    return Array.from(this.moves.values());
  }

  getMovesForMonster(monsterId: string, moveIds?: string[]): MoveDefinition[] {
    const def = this.monsters.get(monsterId);
    const ids = moveIds?.length ? moveIds : def?.moves ?? ['emb_01', 'emb_05', 'emb_11', 'uni_01'];
    const resolved = ids
      .map((id) => this.moves.get(id))
      .filter((m): m is MoveDefinition => Boolean(m));
    if (resolved.length === 0) {
      const fallback = this.moves.get('uni_01');
      if (fallback) resolved.push(fallback);
    }
    return resolved;
  }

  getWordPack(id: string): WordPack | undefined {
    return this.wordPacks.get(id);
  }

  listWordPacks(): WordPack[] {
    return Array.from(this.wordPacks.values());
  }

  upsertWordPack(pack: WordPack): WordPack {
    const normalized: WordPack = {
      id: pack.id,
      name: pack.name ?? pack.id,
      keys: Array.isArray(pack.keys) ? pack.keys : [],
      parry: Array.isArray(pack.parry) ? pack.parry : [],
      short: Array.isArray(pack.short) ? pack.short : [],
      medium: Array.isArray(pack.medium) ? pack.medium : [],
      skill: Array.isArray(pack.skill) ? pack.skill : [],
    };
    this.wordPacks.set(normalized.id, normalized);
    return normalized;
  }

  getBiomeSpawns(biomeId: BiomeId | string): BiomeSpawnEntry[] {
    return this.biomeSpawns.get(biomeId) ?? [];
  }

  listBiomeTables(): Record<string, BiomeSpawnEntry[]> {
    const out: Record<string, BiomeSpawnEntry[]> = {};
    for (const [k, v] of this.biomeSpawns.entries()) {
      out[k] = v.map((s) => ({ ...s }));
    }
    return out;
  }

  upsertBiomeTable(biomeId: string, spawns: BiomeSpawnEntry[]): BiomeSpawnEntry[] {
    const copy = spawns.map((s) => ({ ...s }));
    this.biomeSpawns.set(biomeId, copy);
    return copy;
  }

  queueNextWords(words: string[]): string[] {
    const cleaned = words
      .map((w) => String(w).trim())
      .filter((w) => w.length >= 2 && w.length <= 16);
    this.queuedWords.push(...cleaned);
    return [...this.queuedWords];
  }

  peekQueuedWords(): string[] {
    return [...this.queuedWords];
  }

  consumeQueuedWord(excludedFirstLetters: Set<string>): string | null {
    for (let i = 0; i < this.queuedWords.length; i++) {
      const candidate = this.queuedWords[i];
      const first = candidate[0]?.toLowerCase() ?? '';
      if (!excludedFirstLetters.has(first)) {
        this.queuedWords.splice(i, 1);
        return candidate;
      }
    }
    return null;
  }

  clearQueuedWords(): void {
    this.queuedWords = [];
  }
}

export const contentRegistry = new ContentRegistry();
