import type {
  BiomeId,
  BiomeSpawnEntry,
  CharacterAppearancePreset,
  DictionaryData,
  KeycapRelicDef,
  ModBundle,
  MonsterDefinition,
  MoveDefinition,
  MoveStickerDef,
  PassiveTraitDef,
  SanctuaryUpgradeDef,
  ScribeClassDef,
  ScribeClassId,
  TrainerGenderStyle,
  TrainerPersonaDef,
  WordPack,
} from '../types';
import baseMonstersJson from './monsters.json';
import baseMovesJson from './moves.json';
import baseDictionaryJson from './dictionary.json';
import baseTraitsJson from './traits.json';
import baseRelicsJson from './relics.json';
import baseTrainersJson from './trainers.json';
import baseCharactersJson from './characters.json';
import { DEFAULT_BIOME_SPAWNS } from './biomes';

type MonsterHotRegisterHook = (monster: MonsterDefinition) => Promise<void> | void;

interface RelicsCatalogJson {
  relics: KeycapRelicDef[];
  stickers: MoveStickerDef[];
  scribeClasses: ScribeClassDef[];
  sanctuaryUpgrades: SanctuaryUpgradeDef[];
}

export class ContentRegistry {
  private monsters = new Map<string, MonsterDefinition>();
  private moves = new Map<string, MoveDefinition>();
  private wordPacks = new Map<string, WordPack>();
  private biomeSpawns = new Map<string, BiomeSpawnEntry[]>();
  private traits = new Map<string, PassiveTraitDef>();
  private relics = new Map<string, KeycapRelicDef>();
  private stickers = new Map<string, MoveStickerDef>();
  private scribeClasses = new Map<ScribeClassId, ScribeClassDef>();
  private sanctuaryUpgrades = new Map<string, SanctuaryUpgradeDef>();
  private trainers = new Map<string, TrainerPersonaDef>();
  private characters = new Map<string, CharacterAppearancePreset>();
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
    this.traits.clear();
    this.relics.clear();
    this.stickers.clear();
    this.scribeClasses.clear();
    this.sanctuaryUpgrades.clear();
    this.trainers.clear();
    this.characters.clear();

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
    for (const tr of baseTraitsJson as unknown as PassiveTraitDef[]) {
      this.traits.set(tr.id, tr);
    }
    const catalog = baseRelicsJson as unknown as RelicsCatalogJson;
    for (const rel of catalog.relics) {
      this.relics.set(rel.id, rel);
    }
    for (const stk of catalog.stickers) {
      this.stickers.set(stk.id, stk);
    }
    for (const cls of catalog.scribeClasses) {
      this.scribeClasses.set(cls.id, cls);
    }
    for (const upg of catalog.sanctuaryUpgrades) {
      this.sanctuaryUpgrades.set(upg.id, upg);
    }
    for (const trn of baseTrainersJson as TrainerPersonaDef[]) {
      this.trainers.set(trn.id, trn);
    }
    for (const ch of baseCharactersJson as CharacterAppearancePreset[]) {
      this.characters.set(ch.id, ch);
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
    if (Array.isArray(bundle.traits)) {
      for (const tr of bundle.traits) {
        this.traits.set(tr.id, tr);
      }
    }
    if (Array.isArray(bundle.relics)) {
      for (const rel of bundle.relics) {
        this.relics.set(rel.id, rel);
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

  listMonstersByBiome(biomeId: BiomeId): MonsterDefinition[] {
    return this.listMonsters().filter((m) => m.biome === biomeId);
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

  getTrait(id: string): PassiveTraitDef | undefined {
    return this.traits.get(id);
  }

  listTraits(): PassiveTraitDef[] {
    return Array.from(this.traits.values());
  }

  upsertTrait(trait: PassiveTraitDef): PassiveTraitDef {
    this.traits.set(trait.id, trait);
    return trait;
  }

  getRelic(id: string): KeycapRelicDef | undefined {
    return this.relics.get(id);
  }

  listRelics(): KeycapRelicDef[] {
    return Array.from(this.relics.values());
  }

  upsertRelic(relic: KeycapRelicDef): KeycapRelicDef {
    this.relics.set(relic.id, relic);
    return relic;
  }

  getSticker(id: string): MoveStickerDef | undefined {
    return this.stickers.get(id);
  }

  listStickers(): MoveStickerDef[] {
    return Array.from(this.stickers.values());
  }

  getScribeClass(id: ScribeClassId): ScribeClassDef | undefined {
    return this.scribeClasses.get(id);
  }

  listScribeClasses(): ScribeClassDef[] {
    return Array.from(this.scribeClasses.values());
  }

  getSanctuaryUpgrade(id: string): SanctuaryUpgradeDef | undefined {
    return this.sanctuaryUpgrades.get(id);
  }

  listSanctuaryUpgrades(): SanctuaryUpgradeDef[] {
    return Array.from(this.sanctuaryUpgrades.values());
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
      ...(Array.isArray(pack.skill_ember) ? { skill_ember: pack.skill_ember } : {}),
      ...(Array.isArray(pack.skill_tide) ? { skill_tide: pack.skill_tide } : {}),
      ...(Array.isArray(pack.skill_volt) ? { skill_volt: pack.skill_volt } : {}),
      ...(Array.isArray(pack.skill_terra) ? { skill_terra: pack.skill_terra } : {}),
      ...(Array.isArray(pack.skill_gloom) ? { skill_gloom: pack.skill_gloom } : {}),
      ...(Array.isArray(pack.synergy_combo) ? { synergy_combo: pack.synergy_combo } : {}),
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

  listTrainers(): TrainerPersonaDef[] {
    return Array.from(this.trainers.values());
  }

  getTrainer(id: string): TrainerPersonaDef | undefined {
    return this.trainers.get(id);
  }

  getScribeMasterForBiome(biome: BiomeId): TrainerPersonaDef | undefined {
    for (const t of this.trainers.values()) {
      if (t.rank === 'scribe_boss' && t.biome === biome) return t;
    }
    return undefined;
  }

  getTrainersForBiome(biome: BiomeId): TrainerPersonaDef[] {
    return Array.from(this.trainers.values()).filter(
      (t) => t.rank === 'trainer' && t.biome === biome
    );
  }

  listCharacters(): CharacterAppearancePreset[] {
    return Array.from(this.characters.values());
  }

  getCharacter(id: string): CharacterAppearancePreset | undefined {
    return this.characters.get(id);
  }

  listPlayableTrainers(): CharacterAppearancePreset[] {
    return Array.from(this.characters.values()).filter((c) => c.role === 'player_preset');
  }

  getPlayableTrainersByStyle(style: TrainerGenderStyle): CharacterAppearancePreset[] {
    return Array.from(this.characters.values()).filter(
      (c) => c.role === 'player_preset' && c.style === style
    );
  }

  getBossCharacterForBiome(biome: BiomeId): CharacterAppearancePreset | undefined {
    const map: Record<BiomeId, string> = {
      HomeRowMeadows: 'boss_trainer_homerow',
      CanopyReach: 'boss_trainer_canopy',
      SunkenCaverns: 'boss_trainer_caverns',
      TwinPeakCitadel: 'boss_trainer_citadel',
      ClockworkFoundry: 'boss_trainer_foundry',
      InkwellAbyss: 'boss_trainer_inkwell',
      CoralScriptReef: 'boss_trainer_canopy',
      AmberglassDunes: 'boss_trainer_foundry',
      VerdantScriptorium: 'boss_trainer_homerow',
      PrismaticSpire: 'boss_trainer_inkwell',
    };
    return this.characters.get(map[biome]);
  }
}

export const contentRegistry = new ContentRegistry();
