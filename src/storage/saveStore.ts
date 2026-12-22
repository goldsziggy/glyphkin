import type {
  BiomeId,
  BiomeSpawnEntry,
  ModBundle,
  MonsterDefinition,
  PartyMonster,
  PlayerSaveData,
  PlayerSettings,
  WordPack,
} from '../types';

const DB_NAME = 'glyphkin_db_v1';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const STORE_MODS = 'mods';
const SAVE_KEY = 'primary_save';
const MODS_KEY = 'active_mods';
const LS_SAVE_FALLBACK = 'glyphkin_save_v1_fallback';
const LS_MODS_FALLBACK = 'glyphkin_mods_v1_fallback';

export const CURRENT_SAVE_VERSION = 1;

export function createDefaultSettings(): PlayerSettings {
  return {
    cozyMode: false,
    veteranMode: false,
    adaptiveTempo: true,
    tempoScale: 1.0,
    muted: false,
    masterVolume: 0.75,
  };
}

export function createDefaultModBundle(): ModBundle {
  return {
    version: 1,
    exportedAt: Date.now(),
    wordPacks: {},
    monsters: [],
    biomeTables: {},
  };
}

export function computeMaxHpForSave(baseHp: number, level: number): number {
  return Math.floor((2 * baseHp * level) / 25) + level + 20;
}

export function createPartyMonster(
  def: MonsterDefinition,
  level: number,
  options?: { pristineBond?: boolean; caughtBiome?: BiomeId }
): PartyMonster {
  const maxHp = computeMaxHpForSave(def.baseStats.hp, level);
  return {
    uid: `${def.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    monsterId: def.id,
    level,
    xp: 0,
    currentHp: maxHp,
    maxHp,
    pristineBond: options?.pristineBond ?? false,
    caughtBiome: options?.caughtBiome ?? 'HomeRowMeadows',
    caughtAt: Date.now(),
    moves: def.moves.slice(0, 4),
  };
}

export function createNewSave(
  starter: MonsterDefinition,
  options?: { playerName?: string; cozyMode?: boolean; adaptiveTempo?: boolean }
): PlayerSaveData {
  const starterMonster = createPartyMonster(starter, 5, {
    pristineBond: false,
    caughtBiome: 'HomeRowMeadows',
  });
  const now = Date.now();
  return {
    version: CURRENT_SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    playerName: options?.playerName?.trim() || 'Scribe',
    starterId: starter.id,
    party: [starterMonster],
    box: [],
    lexidex: {
      [starter.id]: {
        seen: true,
        caught: true,
        pristine: false,
        caughtCount: 1,
      },
    },
    stats: {
      battlesWon: 0,
      battlesFought: 0,
      rollingWpm: 25,
      wpmHistory: [],
      weakKeys: {},
      keyAttempts: {},
      keyErrors: {},
      accuracyStreak95: 0,
      totalWordsTyped: 0,
      cleanWordStreak: 0,
    },
    flags: {
      homeRowSeal: false,
      introSeen: true,
      tutorialSeen: false,
    },
    settings: {
      ...createDefaultSettings(),
      cozyMode: options?.cozyMode ?? false,
      adaptiveTempo: options?.adaptiveTempo ?? true,
    },
    playerPosition: {
      biome: 'HomeRowMeadows',
      x: 420,
      y: 430,
    },
  };
}

function hasIndexedDB(): boolean {
  return typeof globalThis !== 'undefined' && typeof globalThis.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SAVES)) {
        db.createObjectStore(STORE_SAVES);
      }
      if (!db.objectStoreNames.contains(STORE_MODS)) {
        db.createObjectStore(STORE_MODS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as T | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('IndexedDB get failed'));
    };
  });
}

async function idbPut<T>(storeName: string, key: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value, key);
    req.onsuccess = () => {
      db.close();
      resolve();
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('IndexedDB put failed'));
    };
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(key);
    req.onsuccess = () => {
      db.close();
      resolve();
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('IndexedDB delete failed'));
    };
  });
}

export class SaveStore {
  private cachedSave: PlayerSaveData | null = null;
  private cachedMods: ModBundle = createDefaultModBundle();

  async loadSave(): Promise<PlayerSaveData | null> {
    try {
      const data = await idbGet<PlayerSaveData>(STORE_SAVES, SAVE_KEY);
      if (data) {
        this.cachedSave = this.migrateSave(data);
        return this.cachedSave;
      }
    } catch {
      // Fall through to localStorage fallback
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        const raw = globalThis.localStorage.getItem(LS_SAVE_FALLBACK);
        if (raw) {
          this.cachedSave = this.migrateSave(JSON.parse(raw) as PlayerSaveData);
          return this.cachedSave;
        }
      }
    } catch {
      // Ignore parse failures
    }
    return this.cachedSave;
  }

  getCachedSave(): PlayerSaveData | null {
    return this.cachedSave;
  }

  async save(data: PlayerSaveData): Promise<void> {
    data.updatedAt = Date.now();
    this.cachedSave = data;
    try {
      await idbPut(STORE_SAVES, SAVE_KEY, data);
    } catch {
      // Fallback
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(LS_SAVE_FALLBACK, JSON.stringify(data));
      }
    } catch {
      // Ignore quota issues
    }
  }

  async clearSave(): Promise<void> {
    this.cachedSave = null;
    try {
      await idbDelete(STORE_SAVES, SAVE_KEY);
    } catch {
      // Ignore
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.removeItem(LS_SAVE_FALLBACK);
      }
    } catch {
      // Ignore
    }
  }

  async loadMods(): Promise<ModBundle> {
    try {
      const data = await idbGet<ModBundle>(STORE_MODS, MODS_KEY);
      if (data) {
        this.cachedMods = {
          version: data.version ?? 1,
          exportedAt: data.exportedAt ?? Date.now(),
          wordPacks: data.wordPacks ?? {},
          monsters: Array.isArray(data.monsters) ? data.monsters : [],
          biomeTables: data.biomeTables ?? {},
        };
        return this.cachedMods;
      }
    } catch {
      // Fallback
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        const raw = globalThis.localStorage.getItem(LS_MODS_FALLBACK);
        if (raw) {
          this.cachedMods = JSON.parse(raw) as ModBundle;
          return this.cachedMods;
        }
      }
    } catch {
      // Ignore
    }
    return this.cachedMods;
  }

  getCachedMods(): ModBundle {
    return this.cachedMods;
  }

  async saveMods(mods: ModBundle): Promise<void> {
    mods.exportedAt = Date.now();
    this.cachedMods = mods;
    try {
      await idbPut(STORE_MODS, MODS_KEY, mods);
    } catch {
      // Fallback
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(LS_MODS_FALLBACK, JSON.stringify(mods));
      }
    } catch {
      // Ignore
    }
  }

  async upsertModWordPack(pack: WordPack): Promise<ModBundle> {
    const mods = await this.loadMods();
    mods.wordPacks[pack.id] = pack;
    await this.saveMods(mods);
    return mods;
  }

  async upsertModMonster(monster: MonsterDefinition): Promise<ModBundle> {
    const mods = await this.loadMods();
    const idx = mods.monsters.findIndex((m) => m.id === monster.id);
    if (idx >= 0) {
      mods.monsters[idx] = monster;
    } else {
      mods.monsters.push(monster);
    }
    await this.saveMods(mods);
    return mods;
  }

  async upsertModBiomeTable(biomeId: string, spawns: BiomeSpawnEntry[]): Promise<ModBundle> {
    const mods = await this.loadMods();
    mods.biomeTables[biomeId] = spawns;
    await this.saveMods(mods);
    return mods;
  }

  async exportSaveJson(): Promise<string> {
    const save = (await this.loadSave()) ?? this.cachedSave;
    const mods = await this.loadMods();
    return JSON.stringify(
      {
        format: 'glyphkin-save-bundle',
        version: CURRENT_SAVE_VERSION,
        exportedAt: new Date().toISOString(),
        save,
        mods,
      },
      null,
      2
    );
  }

  async importSaveJson(rawJson: string): Promise<PlayerSaveData> {
    const parsed = JSON.parse(rawJson) as {
      format?: string;
      save?: PlayerSaveData;
      mods?: ModBundle;
    } & Partial<PlayerSaveData>;

    const candidateSave = parsed.save ?? (parsed.party ? (parsed as PlayerSaveData) : null);
    if (!candidateSave || !Array.isArray(candidateSave.party) || candidateSave.party.length === 0) {
      throw new Error('Invalid Glyphkin save JSON: missing party data.');
    }

    const migrated = this.migrateSave(candidateSave);
    await this.save(migrated);

    if (parsed.mods) {
      await this.saveMods({
        version: parsed.mods.version ?? 1,
        exportedAt: Date.now(),
        wordPacks: parsed.mods.wordPacks ?? {},
        monsters: Array.isArray(parsed.mods.monsters) ? parsed.mods.monsters : [],
        biomeTables: parsed.mods.biomeTables ?? {},
      });
    }

    return migrated;
  }

  recordWordTelemetry(
    save: PlayerSaveData,
    word: string,
    wordWpm: number,
    typoChars: string[]
  ): void {
    const clampedWpm = Math.max(10, Math.min(90, wordWpm));
    const history = [...save.stats.wpmHistory, clampedWpm].slice(-10);
    save.stats.wpmHistory = history;
    // Exponential moving average over last 10 words (alpha = 2 / (10 + 1))
    const alpha = 2 / 11;
    save.stats.rollingWpm = Math.max(
      10,
      Math.min(90, Number((save.stats.rollingWpm * (1 - alpha) + clampedWpm * alpha).toFixed(2)))
    );
    save.stats.totalWordsTyped += 1;
    if (typoChars.length === 0) {
      save.stats.cleanWordStreak += 1;
    } else {
      save.stats.cleanWordStreak = 0;
    }

    for (const ch of word.toLowerCase()) {
      save.stats.keyAttempts[ch] = (save.stats.keyAttempts[ch] ?? 0) + 1;
    }
    for (const errCh of typoChars) {
      const k = errCh.toLowerCase();
      save.stats.keyErrors[k] = (save.stats.keyErrors[k] ?? 0) + 1;
    }

    // Recompute normalized weakKeys error rate 0..1
    const nextWeak: Record<string, number> = {};
    for (const [k, attempts] of Object.entries(save.stats.keyAttempts)) {
      const errs = save.stats.keyErrors[k] ?? 0;
      if (errs > 0 && attempts > 0) {
        nextWeak[k] = Number(Math.min(1, errs / Math.max(attempts, 3)).toFixed(3));
      }
    }
    save.stats.weakKeys = nextWeak;
  }

  registerLexidexSeen(save: PlayerSaveData, monsterId: string): void {
    const existing = save.lexidex[monsterId];
    if (!existing) {
      save.lexidex[monsterId] = { seen: true, caught: false, pristine: false, caughtCount: 0 };
    } else {
      existing.seen = true;
    }
  }

  registerLexidexCaught(
    save: PlayerSaveData,
    monster: PartyMonster
  ): { addedTo: 'party' | 'box'; isNewDiscovery: boolean } {
    const prev = save.lexidex[monster.monsterId];
    const isNewDiscovery = !prev?.caught;
    save.lexidex[monster.monsterId] = {
      seen: true,
      caught: true,
      pristine: Boolean(prev?.pristine || monster.pristineBond),
      caughtCount: (prev?.caughtCount ?? 0) + 1,
    };

    if (save.party.length < 3) {
      save.party.push(monster);
      return { addedTo: 'party', isNewDiscovery };
    } else {
      save.box.push(monster);
      return { addedTo: 'box', isNewDiscovery };
    }
  }

  getCaughtCount(save: PlayerSaveData): number {
    return Object.values(save.lexidex).filter((e) => e.caught).length;
  }

  private migrateSave(raw: PlayerSaveData): PlayerSaveData {
    return {
      version: CURRENT_SAVE_VERSION,
      createdAt: raw.createdAt ?? Date.now(),
      updatedAt: raw.updatedAt ?? Date.now(),
      playerName: raw.playerName ?? 'Scribe',
      starterId: raw.starterId ?? 'gk_001',
      party: Array.isArray(raw.party) ? raw.party : [],
      box: Array.isArray(raw.box) ? raw.box : [],
      lexidex: raw.lexidex ?? {},
      stats: {
        battlesWon: raw.stats?.battlesWon ?? 0,
        battlesFought: raw.stats?.battlesFought ?? 0,
        rollingWpm: raw.stats?.rollingWpm ?? 25,
        wpmHistory: Array.isArray(raw.stats?.wpmHistory) ? raw.stats.wpmHistory : [],
        weakKeys: raw.stats?.weakKeys ?? {},
        keyAttempts: raw.stats?.keyAttempts ?? {},
        keyErrors: raw.stats?.keyErrors ?? {},
        accuracyStreak95: raw.stats?.accuracyStreak95 ?? 0,
        totalWordsTyped: raw.stats?.totalWordsTyped ?? 0,
        cleanWordStreak: raw.stats?.cleanWordStreak ?? 0,
      },
      flags: {
        homeRowSeal: Boolean(raw.flags?.homeRowSeal),
        introSeen: Boolean(raw.flags?.introSeen ?? true),
        tutorialSeen: Boolean(raw.flags?.tutorialSeen),
      },
      settings: {
        ...createDefaultSettings(),
        ...(raw.settings ?? {}),
      },
      playerPosition: raw.playerPosition ?? {
        biome: 'HomeRowMeadows',
        x: 420,
        y: 430,
      },
    };
  }
}

export const saveStore = new SaveStore();
