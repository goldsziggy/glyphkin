import {
  DEFAULT_PLAYER_APPEARANCE,
  type ArchetypeTag,
  type BiomeId,
  type BiomeSpawnEntry,
  type CatchMode,
  type EarnedSealRecord,
  type KeycapRelicDef,
  type ModBundle,
  type MonsterDefinition,
  type PartyMonster,
  type PassiveTraitDef,
  type PlayerAppearanceState,
  type PlayerSaveData,
  type PlayerSettings,
  type RunSnapshot,
  type SaveSlotId,
  type SaveSlotSummary,
  type ScreenShakeLevel,
  type ScribeClassId,
  type WordPack,
  type WorthinessProgress,
} from '../types';

import {
  createDefaultEconomyState,
  normalizeEconomyState,
} from '../economy/economyEngine';
import { normalizeKeyboardLayout } from '../combat/keyboardLayout';
import {
  deleteDesktopSaveSlot,
  isDesktopRuntime,
  readDesktopActiveSlot,
  readDesktopSaveSlot,
  writeDesktopActiveSlot,
  writeDesktopSaveSlot,
} from '../platform/desktopBridge';

const DB_NAME = 'glyphkin_db_v1';
const DB_VERSION = 2;
const STORE_SAVES = 'saves';
const STORE_MODS = 'mods';
const STORE_RUNS = 'runs';
const SAVE_KEY = 'primary_save';
const MODS_KEY = 'active_mods';
const ACTIVE_RUN_KEY = 'active_run_snapshot';
const ACTIVE_SLOT_KEY = 'active_slot_id';
const LS_SAVE_FALLBACK = 'glyphkin_save_v2_fallback';
const LS_SAVE_V1_FALLBACK = 'glyphkin_save_v1_fallback';
const LS_ACTIVE_SLOT = 'glyphkin_active_slot_v1';
const LS_MODS_FALLBACK = 'glyphkin_mods_v2_fallback';

export const MAX_SAVE_SLOTS = 10;
export const SAVE_SLOT_IDS: readonly SaveSlotId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function normalizeSaveSlotId(raw: unknown): SaveSlotId {
  const n = typeof raw === 'number' ? Math.trunc(raw) : Number.parseInt(String(raw ?? ''), 10);
  if (Number.isFinite(n) && n >= 1 && n <= MAX_SAVE_SLOTS) {
    return n as SaveSlotId;
  }
  return 1;
}

const slotSaveKey = (slotId: SaveSlotId): string => `save_slot_${slotId}`;
const slotRunKey = (slotId: SaveSlotId): string => `active_run_slot_${slotId}`;
const lsSlotSaveKey = (slotId: SaveSlotId): string => `glyphkin_save_slot_${slotId}`;

export const CURRENT_SAVE_VERSION = 3;
const EXTERIOR_SCALE_UPGRADE = 1.5;

export const WORTHINESS_THRESHOLDS = [0, 100, 260, 500, 850] as const;

export function computeWorthinessRank(xp: number): 1 | 2 | 3 | 4 | 5 {
  if (xp >= WORTHINESS_THRESHOLDS[4]) return 5;
  if (xp >= WORTHINESS_THRESHOLDS[3]) return 4;
  if (xp >= WORTHINESS_THRESHOLDS[2]) return 3;
  if (xp >= WORTHINESS_THRESHOLDS[1]) return 2;
  return 1;
}

export function createDefaultWorthiness(
  speciesId: string,
  tags: ArchetypeTag[] = []
): WorthinessProgress {
  return {
    speciesId,
    xp: 0,
    rank: 1,
    unlockedTraitTags: [...tags],
    shiftedUnlocked: false,
    runsCompleted: 0,
  };
}

export function normalizeCatchMode(raw: unknown): CatchMode {
  if (raw === 'relaxed' || raw === 'hard' || raw === 'chance') return raw;
  return 'chance';
}

export function normalizeScreenShake(raw: unknown): ScreenShakeLevel {
  if (raw === 'full' || raw === 'subtle' || raw === 'off') return raw;
  return 'subtle';
}

export function normalizePlayerAppearance(
  raw: Partial<PlayerAppearanceState> | undefined | null,
  fallbackName?: string
): PlayerAppearanceState {
  const style = raw?.style === 'girl' ? 'girl' : 'boy';
  const presetId =
    typeof raw?.presetId === 'string' && raw.presetId.trim().length > 0
      ? raw.presetId.trim()
      : style === 'girl'
        ? 'girl_meadow'
        : DEFAULT_PLAYER_APPEARANCE.presetId;
  const playerName =
    typeof raw?.playerName === 'string' && raw.playerName.trim().length > 0
      ? raw.playerName.trim().slice(0, 18)
      : fallbackName?.trim() || DEFAULT_PLAYER_APPEARANCE.playerName;
  return { style, presetId, playerName };
}

export function createDefaultSettings(): PlayerSettings {
  return {
    cozyMode: false,
    veteranMode: false,
    adaptiveTempo: true,
    autoHealAfterBattle: false,
    tempoScale: 1.0,
    catchMode: 'chance',
    screenShake: 'subtle',
    keyboardLayout: 'qwerty',
    fingerGuideHints: true,
    muted: false,
    masterVolume: 0.75,
    musicVolume: 0.85,
    sfxVolume: 0.9,
    voiceVolume: 0.95,
    voiceNarration: true,
  };
}

export function createDefaultModBundle(): ModBundle {
  return {
    version: 2,
    exportedAt: Date.now(),
    wordPacks: {},
    monsters: [],
    biomeTables: {},
    traits: [],
    relics: [],
  };
}

export function computeMaxHpForSave(baseHp: number, level: number): number {
  return Math.floor((2 * baseHp * level) / 25) + level + 20;
}

export function createPartyMonster(
  def: MonsterDefinition,
  level: number,
  options?: {
    pristineBond?: boolean;
    caughtBiome?: BiomeId;
    shifted?: boolean;
    worthinessRank?: 1 | 2 | 3 | 4 | 5;
    traitIds?: string[];
  }
): PartyMonster {
  const maxHp = computeMaxHpForSave(def.baseStats.hp, level);
  const initialTraits = options?.traitIds
    ? [...options.traitIds]
    : options?.pristineBond && def.pristineTrait
      ? [def.pristineTrait]
      : [];
  return {
    uid: `${def.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    monsterId: def.id,
    level,
    xp: 0,
    currentHp: maxHp,
    maxHp,
    inkBlotHp: 0,
    pristineBond: options?.pristineBond ?? false,
    shifted: options?.shifted ?? false,
    worthinessRank: options?.worthinessRank ?? 1,
    traitIds: initialTraits,
    stickerByMoveId: {},
    caughtBiome: options?.caughtBiome ?? 'HomeRowMeadows',
    caughtAt: Date.now(),
    moves: def.moves.slice(0, 4),
  };
}

export function createNewSave(
  starter: MonsterDefinition,
  options?: {
    playerName?: string;
    playerAppearance?: Partial<PlayerAppearanceState>;
    cozyMode?: boolean;
    adaptiveTempo?: boolean;
    catchMode?: CatchMode;
    settings?: Partial<PlayerSettings>;
    scribeClass?: ScribeClassId;
    extraStarters?: MonsterDefinition[];
  }
): PlayerSaveData {
  const starterMonster = createPartyMonster(starter, 5, {
    pristineBond: false,
    caughtBiome: 'HomeRowMeadows',
  });
  const party: PartyMonster[] = [starterMonster];
  const lexidex: PlayerSaveData['lexidex'] = {
    [starter.id]: {
      seen: true,
      caught: true,
      pristine: false,
      caughtCount: 1,
    },
  };
  const soulMementos = new Set<string>([starter.id]);
  const worthinessBySpecies: Record<string, WorthinessProgress> = {
    [starter.id]: createDefaultWorthiness(starter.id, starter.archetypeTags ?? []),
  };

  if (options?.extraStarters) {
    for (const extra of options.extraStarters) {
      if (party.length >= 3 || extra.id === starter.id) continue;
      party.push(
        createPartyMonster(extra, 5, {
          pristineBond: false,
          caughtBiome: 'HomeRowMeadows',
        })
      );
      lexidex[extra.id] = {
        seen: true,
        caught: true,
        pristine: false,
        caughtCount: 1,
      };
      soulMementos.add(extra.id);
      worthinessBySpecies[extra.id] = createDefaultWorthiness(extra.id, extra.archetypeTags ?? []);
    }
  }

  const defaultSettings = createDefaultSettings();
  const rawSettings = options?.settings;
  const clampVolume = (val: unknown, fallback: number): number =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.min(1, Math.max(0, Number(val.toFixed(2))))
      : fallback;
  const clampTempo = (val: unknown, fallback: number): number =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.min(2.0, Math.max(0.5, Number(val.toFixed(2))))
      : fallback;

  const mergedSettings: PlayerSettings = {
    ...defaultSettings,
    ...(rawSettings ?? {}),
    cozyMode: options?.cozyMode ?? rawSettings?.cozyMode ?? defaultSettings.cozyMode,
    veteranMode:
      typeof rawSettings?.veteranMode === 'boolean'
        ? rawSettings.veteranMode
        : defaultSettings.veteranMode,
    adaptiveTempo:
      options?.adaptiveTempo ?? rawSettings?.adaptiveTempo ?? defaultSettings.adaptiveTempo,
    autoHealAfterBattle:
      typeof rawSettings?.autoHealAfterBattle === 'boolean'
        ? rawSettings.autoHealAfterBattle
        : defaultSettings.autoHealAfterBattle,
    tempoScale: clampTempo(rawSettings?.tempoScale, defaultSettings.tempoScale),
    catchMode: normalizeCatchMode(
      options?.catchMode ?? rawSettings?.catchMode ?? defaultSettings.catchMode
    ),
    screenShake: normalizeScreenShake(rawSettings?.screenShake ?? defaultSettings.screenShake),
    keyboardLayout: normalizeKeyboardLayout(
      rawSettings?.keyboardLayout ?? defaultSettings.keyboardLayout
    ),
    fingerGuideHints:
      typeof rawSettings?.fingerGuideHints === 'boolean'
        ? rawSettings.fingerGuideHints
        : defaultSettings.fingerGuideHints,
    muted:
      typeof rawSettings?.muted === 'boolean' ? rawSettings.muted : defaultSettings.muted,
    masterVolume: clampVolume(rawSettings?.masterVolume, defaultSettings.masterVolume),
    musicVolume: clampVolume(rawSettings?.musicVolume, defaultSettings.musicVolume ?? 0.85),
    sfxVolume: clampVolume(rawSettings?.sfxVolume, defaultSettings.sfxVolume ?? 0.9),
    voiceVolume: clampVolume(rawSettings?.voiceVolume, defaultSettings.voiceVolume ?? 0.95),
    voiceNarration:
      typeof rawSettings?.voiceNarration === 'boolean'
        ? rawSettings.voiceNarration
        : defaultSettings.voiceNarration,
  };

  const now = Date.now();
  return {
    version: CURRENT_SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    playerName: options?.playerName?.trim() || 'Scribe',
    starterId: starter.id,
    party,
    box: [],
    lexidex,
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
      staggersTriggered: 0,
      runsCompleted: 0,
    },
    flags: {
      homeRowSeal: false,
      introSeen: true,
      tutorialSeen: false,
      biomeSeals: {},
    },
    settings: mergedSettings,
    playerPosition: {
      biome: 'HomeRowMeadows',
      x: 885,
      y: 720,
    },
    worthinessBySpecies,
    soulMementos: Array.from(soulMementos),
    activeRunSnapshot: null,
    sanctuaryUpgrades: {},
    inkShards: 30,
    activeScribeClass: options?.scribeClass ?? 'ember_cantor',
    unlockedClasses: ['ember_cantor', 'tide_weaver', 'chrono_typist', 'bastion_scribe'],
    unlockedActs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    earnedSeals: {},
    defeatedTrainers: [],
    playerAppearance: normalizePlayerAppearance(options?.playerAppearance, options?.playerName),
    economy: createDefaultEconomyState(),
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
      if (!db.objectStoreNames.contains(STORE_RUNS)) {
        db.createObjectStore(STORE_RUNS);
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
  private activeSlotId: SaveSlotId = 1;
  private activeSlotHydrated = false;
  private legacyMigrationChecked = false;
  private readonly slotCache = new Map<SaveSlotId, PlayerSaveData | null>();
  private cachedSave: PlayerSaveData | null = null;
  private cachedMods: ModBundle = createDefaultModBundle();

  getActiveSlotId(): SaveSlotId {
    return this.activeSlotId;
  }

  private async hydrateActiveSlotId(): Promise<SaveSlotId> {
    if (this.activeSlotHydrated) return this.activeSlotId;
    this.activeSlotHydrated = true;
    if (isDesktopRuntime()) {
      const desktopSlot = await readDesktopActiveSlot();
      if (desktopSlot !== null) {
        this.activeSlotId = normalizeSaveSlotId(desktopSlot);
        return this.activeSlotId;
      }
    }
    try {
      const stored = await idbGet<number>(STORE_SAVES, ACTIVE_SLOT_KEY);
      if (stored !== null) {
        this.activeSlotId = normalizeSaveSlotId(stored);
        return this.activeSlotId;
      }
    } catch {
      // Fallback
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        const raw = globalThis.localStorage.getItem(LS_ACTIVE_SLOT);
        if (raw) {
          this.activeSlotId = normalizeSaveSlotId(raw);
        }
      }
    } catch {
      // Ignore
    }
    return this.activeSlotId;
  }

  private async persistActiveSlotId(slotId: SaveSlotId): Promise<void> {
    this.activeSlotId = slotId;
    this.activeSlotHydrated = true;
    try {
      await idbPut(STORE_SAVES, ACTIVE_SLOT_KEY, slotId);
    } catch {
      // Fallback
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(LS_ACTIVE_SLOT, String(slotId));
      }
    } catch {
      // Ignore
    }
    if (isDesktopRuntime()) {
      void writeDesktopActiveSlot(slotId);
    }
  }

  private async readSlotRaw(slotId: SaveSlotId): Promise<PlayerSaveData | null> {
    const key = slotSaveKey(slotId);
    const runKey = slotRunKey(slotId);
    let idbSave: PlayerSaveData | null = null;
    try {
      const data = await idbGet<PlayerSaveData>(STORE_SAVES, key);
      if (data) {
        const migrated = this.migrateSave(data);
        if (!migrated.activeRunSnapshot) {
          const runSnap = await idbGet<RunSnapshot>(STORE_RUNS, runKey).catch(() => null);
          if (runSnap) migrated.activeRunSnapshot = runSnap;
        }
        idbSave = migrated;
      }
    } catch {
      // Fall through to localStorage fallback
    }
    if (!idbSave) {
      try {
        if (typeof globalThis.localStorage !== 'undefined') {
          const raw = globalThis.localStorage.getItem(lsSlotSaveKey(slotId));
          if (raw) {
            idbSave = this.migrateSave(JSON.parse(raw) as PlayerSaveData);
          }
        }
      } catch {
        // Ignore parse failures
      }
    }

    // In Tauri desktop runtime, also read Steam Auto-Cloud JSON file and pick the freshest timestamp
    if (isDesktopRuntime()) {
      try {
        const rawDesktop = await readDesktopSaveSlot(slotId);
        if (rawDesktop) {
          const parsedDesktop = this.migrateSave(JSON.parse(rawDesktop) as PlayerSaveData);
          if (!idbSave || (parsedDesktop.updatedAt || 0) >= (idbSave.updatedAt || 0)) {
            return parsedDesktop;
          }
        }
      } catch {
        // Ignore corrupt desktop file and keep IndexedDB save
      }
    }

    return idbSave ?? this.slotCache.get(slotId) ?? null;
  }

  private async readLegacySingleSave(): Promise<PlayerSaveData | null> {
    try {
      const data = await idbGet<PlayerSaveData>(STORE_SAVES, SAVE_KEY);
      if (data) {
        const migrated = this.migrateSave(data);
        if (!migrated.activeRunSnapshot) {
          const runSnap = await idbGet<RunSnapshot>(STORE_RUNS, ACTIVE_RUN_KEY).catch(() => null);
          if (runSnap) migrated.activeRunSnapshot = runSnap;
        }
        return migrated;
      }
    } catch {
      // Fall through
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        const raw =
          globalThis.localStorage.getItem(LS_SAVE_FALLBACK) ??
          globalThis.localStorage.getItem(LS_SAVE_V1_FALLBACK);
        if (raw) {
          return this.migrateSave(JSON.parse(raw) as PlayerSaveData);
        }
      }
    } catch {
      // Ignore
    }
    return null;
  }

  private async clearLegacySingleSaveKeys(): Promise<void> {
    try {
      await idbDelete(STORE_SAVES, SAVE_KEY);
      await idbDelete(STORE_RUNS, ACTIVE_RUN_KEY);
    } catch {
      // Ignore
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.removeItem(LS_SAVE_FALLBACK);
        globalThis.localStorage.removeItem(LS_SAVE_V1_FALLBACK);
      }
    } catch {
      // Ignore
    }
  }

  /** Seamlessly migrates a pre-multi-slot single save into Slot 1 without data loss */
  private async ensureLegacyMigrated(): Promise<void> {
    if (this.legacyMigrationChecked) return;
    this.legacyMigrationChecked = true;
    const slot1 = await this.readSlotRaw(1);
    if (slot1 && slot1.party.length > 0) return;

    const legacy = await this.readLegacySingleSave();
    if (legacy && legacy.party.length > 0) {
      await this.writeSlotRaw(1, legacy);
      await this.clearLegacySingleSaveKeys();
    }
  }

  private async writeSlotRaw(slotId: SaveSlotId, data: PlayerSaveData): Promise<void> {
    data.version = CURRENT_SAVE_VERSION;
    data.updatedAt = Date.now();
    this.slotCache.set(slotId, data);
    if (slotId === this.activeSlotId) {
      this.cachedSave = data;
    }
    try {
      await idbPut(STORE_SAVES, slotSaveKey(slotId), data);
      if (data.activeRunSnapshot) {
        await idbPut(STORE_RUNS, slotRunKey(slotId), data.activeRunSnapshot);
      } else {
        await idbDelete(STORE_RUNS, slotRunKey(slotId));
      }
    } catch {
      // Fallback
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(lsSlotSaveKey(slotId), JSON.stringify(data));
      }
    } catch {
      // Ignore quota issues
    }
    if (isDesktopRuntime()) {
      await writeDesktopSaveSlot(slotId, JSON.stringify(data));
    }
  }

  private buildSlotSummary(slotId: SaveSlotId, save: PlayerSaveData | null): SaveSlotSummary {
    if (!save || !Array.isArray(save.party) || save.party.length === 0) {
      return {
        slotId,
        empty: true,
        save: null,
        playerName: '',
        presetId: DEFAULT_PLAYER_APPEARANCE.presetId,
        starterId: 'gk_001',
        leadMonsterId: null,
        leadLevel: 0,
        caughtCount: 0,
        sealsCount: 0,
        copperNibs: 0,
        inkShards: 0,
        biome: 'HomeRowMeadows',
        hasActiveRun: false,
        updatedAt: 0,
      };
    }
    const lead = save.party[0] ?? null;
    const sealsCount = Object.values(save.flags?.biomeSeals ?? {}).filter(Boolean).length;
    return {
      slotId,
      empty: false,
      save,
      playerName: save.playerAppearance?.playerName || save.playerName || 'Explorer',
      presetId: save.playerAppearance?.presetId || DEFAULT_PLAYER_APPEARANCE.presetId,
      starterId: save.starterId || lead?.monsterId || 'gk_001',
      leadMonsterId: lead?.monsterId ?? null,
      leadLevel: lead?.level ?? 5,
      caughtCount: this.getCaughtCount(save),
      sealsCount,
      copperNibs: save.economy?.copperNibs ?? 0,
      inkShards: save.inkShards ?? 0,
      biome: save.playerPosition?.biome ?? 'HomeRowMeadows',
      hasActiveRun: Boolean(save.activeRunSnapshot),
      updatedAt: save.updatedAt || save.createdAt || 0,
    };
  }

  async setActiveSlot(slotId: SaveSlotId): Promise<PlayerSaveData | null> {
    const normalized = normalizeSaveSlotId(slotId);
    await this.ensureLegacyMigrated();
    await this.persistActiveSlotId(normalized);
    const loaded = await this.readSlotRaw(normalized);
    this.slotCache.set(normalized, loaded);
    this.cachedSave = loaded;
    return loaded;
  }

  async listSaveSlots(): Promise<SaveSlotSummary[]> {
    await this.ensureLegacyMigrated();
    await this.hydrateActiveSlotId();
    const results = await Promise.all(
      SAVE_SLOT_IDS.map(async (slotId) => {
        const save = await this.readSlotRaw(slotId);
        this.slotCache.set(slotId, save);
        if (slotId === this.activeSlotId) {
          this.cachedSave = save;
        }
        return this.buildSlotSummary(slotId, save);
      })
    );
    return results;
  }

  async findFirstEmptySlot(): Promise<SaveSlotId | null> {
    const slots = await this.listSaveSlots();
    const empty = slots.find((s) => s.empty);
    return empty ? empty.slotId : null;
  }

  async loadSave(slotId?: SaveSlotId): Promise<PlayerSaveData | null> {
    await this.ensureLegacyMigrated();
    const targetSlot = slotId !== undefined ? normalizeSaveSlotId(slotId) : await this.hydrateActiveSlotId();
    if (slotId !== undefined && slotId !== this.activeSlotId) {
      await this.persistActiveSlotId(targetSlot);
    }
    const loaded = await this.readSlotRaw(targetSlot);
    this.slotCache.set(targetSlot, loaded);
    this.cachedSave = loaded;
    return loaded;
  }

  getCachedSave(): PlayerSaveData | null {
    return this.cachedSave;
  }

  async save(data: PlayerSaveData, slotId?: SaveSlotId): Promise<void> {
    const targetSlot = slotId !== undefined ? normalizeSaveSlotId(slotId) : this.activeSlotId;
    if (slotId !== undefined && targetSlot !== this.activeSlotId) {
      await this.persistActiveSlotId(targetSlot);
    } else if (!this.activeSlotHydrated) {
      await this.persistActiveSlotId(targetSlot);
    }
    await this.writeSlotRaw(targetSlot, data);
  }

  async saveActiveRunSnapshot(run: RunSnapshot | null, slotId?: SaveSlotId): Promise<void> {
    const targetSlot = slotId !== undefined ? normalizeSaveSlotId(slotId) : this.activeSlotId;
    const cached = targetSlot === this.activeSlotId ? this.cachedSave : this.slotCache.get(targetSlot) ?? null;
    if (cached) {
      cached.activeRunSnapshot = run;
      await this.save(cached, targetSlot);
      return;
    }
    try {
      if (run) {
        await idbPut(STORE_RUNS, slotRunKey(targetSlot), run);
      } else {
        await idbDelete(STORE_RUNS, slotRunKey(targetSlot));
      }
    } catch {
      // Ignore
    }
  }

  async deleteSaveSlot(slotId: SaveSlotId): Promise<void> {
    const targetSlot = normalizeSaveSlotId(slotId);
    this.slotCache.set(targetSlot, null);
    if (targetSlot === this.activeSlotId) {
      this.cachedSave = null;
    }
    try {
      await idbDelete(STORE_SAVES, slotSaveKey(targetSlot));
      await idbDelete(STORE_RUNS, slotRunKey(targetSlot));
    } catch {
      // Ignore
    }
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.removeItem(lsSlotSaveKey(targetSlot));
      }
    } catch {
      // Ignore
    }
    if (targetSlot === 1) {
      await this.clearLegacySingleSaveKeys();
    }
    if (isDesktopRuntime()) {
      await deleteDesktopSaveSlot(targetSlot);
    }
  }

  async clearSave(slotId?: SaveSlotId): Promise<void> {
    const targetSlot = slotId !== undefined ? normalizeSaveSlotId(slotId) : this.activeSlotId;
    await this.deleteSaveSlot(targetSlot);
  }

  async loadMods(): Promise<ModBundle> {
    try {
      const data = await idbGet<ModBundle>(STORE_MODS, MODS_KEY);
      if (data) {
        this.cachedMods = {
          version: data.version ?? 2,
          exportedAt: data.exportedAt ?? Date.now(),
          wordPacks: data.wordPacks ?? {},
          monsters: Array.isArray(data.monsters) ? data.monsters : [],
          biomeTables: data.biomeTables ?? {},
          traits: Array.isArray(data.traits) ? data.traits : [],
          relics: Array.isArray(data.relics) ? data.relics : [],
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
    mods.version = 2;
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

  async upsertModTrait(trait: PassiveTraitDef): Promise<ModBundle> {
    const mods = await this.loadMods();
    const list = Array.isArray(mods.traits) ? [...mods.traits] : [];
    const idx = list.findIndex((t) => t.id === trait.id);
    if (idx >= 0) list[idx] = trait;
    else list.push(trait);
    mods.traits = list;
    await this.saveMods(mods);
    return mods;
  }

  async upsertModRelic(relic: KeycapRelicDef): Promise<ModBundle> {
    const mods = await this.loadMods();
    const list = Array.isArray(mods.relics) ? [...mods.relics] : [];
    const idx = list.findIndex((r) => r.id === relic.id);
    if (idx >= 0) list[idx] = relic;
    else list.push(relic);
    mods.relics = list;
    await this.saveMods(mods);
    return mods;
  }

  async exportSaveJson(slotId?: SaveSlotId): Promise<string> {
    const targetSlot = slotId !== undefined ? normalizeSaveSlotId(slotId) : this.activeSlotId;
    const save = (await this.loadSave(targetSlot)) ?? this.cachedSave;
    const mods = await this.loadMods();
    return JSON.stringify(
      {
        format: 'glyphkin-save-bundle',
        version: CURRENT_SAVE_VERSION,
        slotId: targetSlot,
        exportedAt: new Date().toISOString(),
        save,
        mods,
      },
      null,
      2
    );
  }

  async importSaveJson(rawJson: string, slotId?: SaveSlotId): Promise<PlayerSaveData> {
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
    await this.save(migrated, slotId);

    if (parsed.mods) {
      await this.saveMods({
        version: parsed.mods.version ?? 2,
        exportedAt: Date.now(),
        wordPacks: parsed.mods.wordPacks ?? {},
        monsters: Array.isArray(parsed.mods.monsters) ? parsed.mods.monsters : [],
        biomeTables: parsed.mods.biomeTables ?? {},
        traits: Array.isArray(parsed.mods.traits) ? parsed.mods.traits : [],
        relics: Array.isArray(parsed.mods.relics) ? parsed.mods.relics : [],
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

    const nextWeak: Record<string, number> = {};
    for (const [k, attempts] of Object.entries(save.stats.keyAttempts)) {
      const errs = save.stats.keyErrors[k] ?? 0;
      if (errs > 0 && attempts > 0) {
        nextWeak[k] = Number(Math.min(1, errs / Math.max(attempts, 3)).toFixed(3));
      }
    }
    save.stats.weakKeys = nextWeak;
  }

  awardWorthinessXp(
    save: PlayerSaveData,
    speciesId: string,
    xpGain: number,
    defaultTags: ArchetypeTag[] = []
  ): { progress: WorthinessProgress; rankedUp: boolean; previousRank: number } {
    if (!save.worthinessBySpecies) {
      save.worthinessBySpecies = {};
    }
    const existing =
      save.worthinessBySpecies[speciesId] ?? createDefaultWorthiness(speciesId, defaultTags);
    const previousRank = existing.rank;
    existing.xp = Math.max(0, existing.xp + Math.floor(xpGain));
    const nextRank = computeWorthinessRank(existing.xp);
    existing.rank = nextRank;
    if (nextRank >= 3) {
      existing.shiftedUnlocked = true;
    }
    save.worthinessBySpecies[speciesId] = existing;
    return {
      progress: existing,
      rankedUp: nextRank > previousRank,
      previousRank,
    };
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

    // Permanently unlock Soul Memento for Soul Draft Pedestal
    if (!Array.isArray(save.soulMementos)) {
      save.soulMementos = [];
    }
    if (!save.soulMementos.includes(monster.monsterId)) {
      save.soulMementos.push(monster.monsterId);
    }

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

  recordEarnedSeal(
    save: PlayerSaveData,
    entry: Omit<EarnedSealRecord, 'earnedAt'> & { earnedAt?: number }
  ): { isNewSeal: boolean; record: EarnedSealRecord } {
    if (!save.earnedSeals) save.earnedSeals = {};
    if (!save.flags.biomeSeals) save.flags.biomeSeals = {};
    const prev = save.earnedSeals[entry.biome];
    const isNewSeal = !prev && !save.flags.biomeSeals[entry.biome];
    const record: EarnedSealRecord = {
      biome: entry.biome,
      sealName: entry.sealName,
      sealGlyph: entry.sealGlyph,
      earnedAt: prev?.earnedAt ?? entry.earnedAt ?? Date.now(),
      bestWpm: Math.max(prev?.bestWpm ?? 0, Math.round(entry.bestWpm)),
      accuracy: Math.max(prev?.accuracy ?? 0, Math.round(entry.accuracy)),
      squadIds: entry.squadIds.slice(0, 3),
    };
    save.earnedSeals[entry.biome] = record;
    save.flags.biomeSeals[entry.biome] = true;
    if (entry.biome === 'HomeRowMeadows') {
      save.flags.homeRowSeal = true;
    }
    return { isNewSeal, record };
  }

  recordTrainerDefeated(save: PlayerSaveData, trainerId: string): boolean {
    if (!Array.isArray(save.defeatedTrainers)) {
      save.defeatedTrainers = [];
    }
    if (!save.defeatedTrainers.includes(trainerId)) {
      save.defeatedTrainers.push(trainerId);
      return true;
    }
    return false;
  }

  migrateSave(
    raw: Partial<Omit<PlayerSaveData, 'settings'>> & { settings?: Partial<PlayerSettings> }
  ): PlayerSaveData {
    const party = Array.isArray(raw.party)
      ? raw.party.map((m) => ({
          ...m,
          inkBlotHp: typeof m.inkBlotHp === 'number' ? m.inkBlotHp : 0,
          traitIds: Array.isArray(m.traitIds) ? m.traitIds : [],
          claimedMilestoneLevels: Array.isArray(m.claimedMilestoneLevels)
            ? m.claimedMilestoneLevels
            : [],
          stickerByMoveId: m.stickerByMoveId ?? {},
          worthinessRank: m.worthinessRank ?? 1,
        }))
      : [];
    const box = Array.isArray(raw.box)
      ? raw.box.map((m) => ({
          ...m,
          inkBlotHp: typeof m.inkBlotHp === 'number' ? m.inkBlotHp : 0,
          traitIds: Array.isArray(m.traitIds) ? m.traitIds : [],
          claimedMilestoneLevels: Array.isArray(m.claimedMilestoneLevels)
            ? m.claimedMilestoneLevels
            : [],
          stickerByMoveId: m.stickerByMoveId ?? {},
          worthinessRank: m.worthinessRank ?? 1,
        }))
      : [];
    const lexidex = raw.lexidex ?? {};

    // Derive soulMementos only from persisted mementos, caught lexidex entries, party/box, and starterId
    const starterId = raw.starterId ?? party[0]?.monsterId ?? 'gk_001';
    const mementos = new Set<string>();
    if (Array.isArray(raw.soulMementos)) {
      for (const id of raw.soulMementos) {
        if (id) mementos.add(id);
      }
    }
    for (const [id, entry] of Object.entries(lexidex)) {
      if (entry.caught) mementos.add(id);
    }
    for (const m of [...party, ...box]) {
      if (m.monsterId) mementos.add(m.monsterId);
    }
    if (starterId) {
      mementos.add(starterId);
    }

    const worthinessBySpecies: Record<string, WorthinessProgress> = {
      ...(raw.worthinessBySpecies ?? {}),
    };
    for (const m of [...party, ...box]) {
      if (!worthinessBySpecies[m.monsterId]) {
        worthinessBySpecies[m.monsterId] = createDefaultWorthiness(m.monsterId);
      }
    }

    const prevVersion = typeof raw.version === 'number' ? raw.version : 1;
    const rawPos = raw.playerPosition ?? {
      biome: 'HomeRowMeadows' as BiomeId,
      x: 590,
      y: 480,
    };
    // Seamlessly upgrade v1/v2 saves (1600x900) into v3 Pokémon-scale outdoor coordinates (2400x1350)!
    const upgradedPos =
      prevVersion < 3
        ? {
            biome: rawPos.biome,
            x: Math.round(rawPos.x * EXTERIOR_SCALE_UPGRADE),
            y: Math.round(rawPos.y * EXTERIOR_SCALE_UPGRADE),
          }
        : rawPos;

    // Backfill visitedMaps for existing players who already earned Gym Seals or unlocked towns
    const mergedBiomeSeals: Partial<Record<BiomeId, boolean>> = {
      ...(raw.flags?.biomeSeals ?? {}),
      ...(raw.flags?.homeRowSeal ? { HomeRowMeadows: true } : {}),
    };
    const rawFlagsRec = (raw.flags ?? {}) as Record<string, unknown>;
    const visitedSet = new Set<string>(['HomeRowMeadows']);
    if (Array.isArray(rawFlagsRec.visitedMaps)) {
      for (const m of rawFlagsRec.visitedMaps) {
        if (typeof m === 'string') visitedSet.add(m);
      }
    }
    if (rawPos.biome) visitedSet.add(rawPos.biome);
    if (typeof rawFlagsRec.currentMapId === 'string') visitedSet.add(rawFlagsRec.currentMapId);
    if (mergedBiomeSeals.HomeRowMeadows) {
      visitedSet.add('Route1_WhisperingPath');
      visitedSet.add('Town_Millbrook');
    }
    if (mergedBiomeSeals.CanopyReach) {
      visitedSet.add('CanopyReach');
      visitedSet.add('Town_Sunbough');
    }
    if (mergedBiomeSeals.SunkenCaverns) {
      visitedSet.add('SunkenCaverns');
      visitedSet.add('Town_LanternHollow');
    }
    if (mergedBiomeSeals.TwinPeakCitadel) {
      visitedSet.add('TwinPeakCitadel');
      visitedSet.add('Town_Snowcrest');
    }
    if (mergedBiomeSeals.ClockworkFoundry) {
      visitedSet.add('ClockworkFoundry');
      visitedSet.add('Town_Steamport');
    }
    if (mergedBiomeSeals.InkwellAbyss) {
      visitedSet.add('InkwellAbyss');
      visitedSet.add('Town_Starwatch');
    }

    return {
      version: CURRENT_SAVE_VERSION,
      createdAt: raw.createdAt ?? Date.now(),
      updatedAt: raw.updatedAt ?? Date.now(),
      playerName: raw.playerName ?? 'Scribe',
      starterId,
      party,
      box,
      lexidex,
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
        staggersTriggered: raw.stats?.staggersTriggered ?? 0,
        runsCompleted: raw.stats?.runsCompleted ?? 0,
      },
      flags: {
        ...(raw.flags ?? {}),
        homeRowSeal: Boolean(raw.flags?.homeRowSeal),
        introSeen: Boolean(raw.flags?.introSeen ?? true),
        tutorialSeen: Boolean(raw.flags?.tutorialSeen),
        biomeSeals: mergedBiomeSeals,
        visitedMaps: Array.from(visitedSet),
      } as PlayerSaveData['flags'],
      settings: {
        ...createDefaultSettings(),
        ...(raw.settings ?? {}),
        tempoScale:
          typeof raw.settings?.tempoScale === 'number' && Number.isFinite(raw.settings.tempoScale)
            ? Math.min(2.0, Math.max(0.5, Number(raw.settings.tempoScale.toFixed(2))))
            : 1.0,
        catchMode: normalizeCatchMode(raw.settings?.catchMode),
        screenShake: normalizeScreenShake(raw.settings?.screenShake),
        keyboardLayout: normalizeKeyboardLayout(raw.settings?.keyboardLayout),
        fingerGuideHints:
          typeof raw.settings?.fingerGuideHints === 'boolean'
            ? raw.settings.fingerGuideHints
            : true,
        musicVolume:
          typeof raw.settings?.musicVolume === 'number' && Number.isFinite(raw.settings.musicVolume)
            ? raw.settings.musicVolume
            : 0.85,
        sfxVolume:
          typeof raw.settings?.sfxVolume === 'number' && Number.isFinite(raw.settings.sfxVolume)
            ? raw.settings.sfxVolume
            : 0.9,
        voiceVolume:
          typeof raw.settings?.voiceVolume === 'number' && Number.isFinite(raw.settings.voiceVolume)
            ? raw.settings.voiceVolume
            : 0.95,
        voiceNarration:
          typeof raw.settings?.voiceNarration === 'boolean'
            ? raw.settings.voiceNarration
            : true,
      },
      playerPosition: upgradedPos,
      worthinessBySpecies,
      soulMementos: Array.from(mementos),
      activeRunSnapshot: raw.activeRunSnapshot ?? null,
      sanctuaryUpgrades: { ...(raw.sanctuaryUpgrades ?? {}) },
      inkShards: typeof raw.inkShards === 'number' ? raw.inkShards : 30,
      activeScribeClass: raw.activeScribeClass ?? 'ember_cantor',
      unlockedClasses: Array.isArray(raw.unlockedClasses) && raw.unlockedClasses.length > 0
        ? raw.unlockedClasses
        : ['ember_cantor', 'tide_weaver', 'chrono_typist', 'bastion_scribe'],
      unlockedActs: Array.isArray(raw.unlockedActs) && raw.unlockedActs.length > 0
        ? Array.from(new Set([...raw.unlockedActs, 7, 8, 9, 10])).sort((a, b) => a - b)
        : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      earnedSeals: { ...(raw.earnedSeals ?? {}) },
      defeatedTrainers: Array.isArray(raw.defeatedTrainers) ? [...raw.defeatedTrainers] : [],
      playerAppearance: normalizePlayerAppearance(raw.playerAppearance, raw.playerName),
      economy: normalizeEconomyState(raw.economy),
    };
  }

  setPlayerAppearance(
    save: PlayerSaveData,
    update: Partial<PlayerAppearanceState>
  ): PlayerAppearanceState {
    const next = normalizePlayerAppearance(
      {
        ...(save.playerAppearance ?? DEFAULT_PLAYER_APPEARANCE),
        ...update,
      },
      update.playerName ?? save.playerName
    );
    save.playerAppearance = next;
    if (update.playerName && update.playerName.trim().length > 0) {
      save.playerName = next.playerName;
    }
    return next;
  }
}

export const saveStore = new SaveStore();
