import type {
  AnimationFrames,
  BaseStats,
  BiomeId,
  BiomeSpawnEntry,
  ContentPackListing,
  ElementType,
  GlyphkinAPIInterface,
  JsonRpcRequest,
  JsonRpcResponse,
  ModBundle,
  MonsterDefinition,
  PacingUpdate,
  PaletteSwap,
  PlayerSettings,
  WordPack,
} from '../types';
import { contentRegistry } from '../data/registry';
import { createDefaultSettings, saveStore } from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { registerCustomMonsterTexture } from '../art/fallbackGuard';

class ApiValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiValidationError';
  }
}

const VALID_ELEMENTS: ReadonlySet<ElementType> = new Set([
  'Ember',
  'Tide',
  'Volt',
  'Terra',
  'Gloom',
]);

const VALID_BIOMES: ReadonlySet<BiomeId> = new Set([
  'HomeRowMeadows',
  'CanopyReach',
  'SunkenCaverns',
  'TwinPeakCitadel',
  'ClockworkFoundry',
  'InkwellAbyss',
]);

const VALID_ZONES: ReadonlySet<BiomeSpawnEntry['zone']> = new Set(['west', 'east', 'boss']);

const DEFAULT_ELEMENT_MOVES: Record<ElementType, string[]> = {
  Ember: ['emb_01', 'emb_05', 'emb_11', 'emb_06'],
  Tide: ['tid_01', 'tid_05', 'tid_11', 'tid_06'],
  Volt: ['vlt_01', 'vlt_05', 'vlt_11', 'uni_01'],
  Terra: ['ter_01', 'ter_05', 'ter_11', 'ter_02'],
  Gloom: ['glm_01', 'glm_05', 'glm_11', 'uni_01'],
};

const DEFAULT_PALETTE_SWAPS: Record<ElementType, PaletteSwap> = {
  Ember: {
    sourceColors: ['#ff6b2b', '#ffb830', '#c93824'],
    pristineColors: ['#38d9ff', '#b8f4ff', '#1b76d1'],
  },
  Tide: {
    sourceColors: ['#2b9eff', '#68e2e8', '#1f5ea8'],
    pristineColors: ['#ff6bd6', '#ffc2f0', '#9c2ea8'],
  },
  Volt: {
    sourceColors: ['#ffd43b', '#fff078', '#d98c00'],
    pristineColors: ['#5effa1', '#c4ffde', '#0e9e5c'],
  },
  Terra: {
    sourceColors: ['#68b849', '#b88856', '#4a7a33'],
    pristineColors: ['#f2c44d', '#fff0a8', '#b57b1b'],
  },
  Gloom: {
    sourceColors: ['#7d5fff', '#b79eff', '#3f2c8c'],
    pristineColors: ['#ff9f43', '#ffe0a3', '#b84f18'],
  },
};

const DEFAULT_BASE_STATS: BaseStats = {
  hp: 60,
  atk: 58,
  def: 52,
  spd: 58,
};

const DEFAULT_ANIMATIONS: AnimationFrames = {
  idle: [0],
  attack: [1],
  hit: [2],
  happy: [3],
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function validateStringArray(value: unknown, fieldName: string): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new ApiValidationError(`"${fieldName}" must be an array of strings.`);
  }
  return value.map((item) => item.trim()).filter((item) => item.length > 0);
}

function validateWordPack(packJson: unknown): WordPack {
  if (!isPlainObject(packJson)) {
    throw new ApiValidationError('WordPack must be an object.');
  }
  if (typeof packJson.id !== 'string' || packJson.id.trim().length === 0) {
    throw new ApiValidationError('WordPack "id" must be a non-empty string.');
  }
  if (packJson.name !== undefined && typeof packJson.name !== 'string') {
    throw new ApiValidationError('WordPack "name" must be a string if provided.');
  }

  const id = packJson.id.trim();
  return {
    id,
    name: packJson.name?.trim() || id,
    keys: validateStringArray(packJson.keys, 'keys'),
    parry: validateStringArray(packJson.parry, 'parry'),
    short: validateStringArray(packJson.short, 'short'),
    medium: validateStringArray(packJson.medium, 'medium'),
    skill: validateStringArray(packJson.skill, 'skill'),
  };
}

function normalizeStat(
  raw: unknown,
  fallback: number,
  fieldName: string
): number {
  if (raw === undefined) return fallback;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    throw new ApiValidationError(`baseStats.${fieldName} must be a finite number.`);
  }
  return Math.round(clamp(raw, 35, 95));
}

function normalizeBaseStats(raw: unknown, fallback?: BaseStats): BaseStats {
  const base = fallback ?? DEFAULT_BASE_STATS;
  if (raw === undefined) {
    return { ...base };
  }
  if (!isPlainObject(raw)) {
    throw new ApiValidationError('Monster "baseStats" must be an object.');
  }
  return {
    hp: normalizeStat(raw.hp, base.hp, 'hp'),
    atk: normalizeStat(raw.atk, base.atk, 'atk'),
    def: normalizeStat(raw.def, base.def, 'def'),
    spd: normalizeStat(raw.spd, base.spd, 'spd'),
  };
}

function normalizePaletteSwap(
  raw: unknown,
  element: ElementType,
  fallback?: PaletteSwap
): PaletteSwap {
  const base = fallback ?? DEFAULT_PALETTE_SWAPS[element];
  if (raw === undefined) {
    return {
      sourceColors: [...base.sourceColors],
      pristineColors: [...base.pristineColors],
    };
  }
  if (!isPlainObject(raw)) {
    throw new ApiValidationError('Monster "paletteSwap" must be an object.');
  }
  return {
    sourceColors:
      raw.sourceColors !== undefined
        ? validateStringArray(raw.sourceColors, 'paletteSwap.sourceColors')
        : [...base.sourceColors],
    pristineColors:
      raw.pristineColors !== undefined
        ? validateStringArray(raw.pristineColors, 'paletteSwap.pristineColors')
        : [...base.pristineColors],
  };
}

function normalizeNumberArray(raw: unknown, fallback: number[], fieldName: string): number[] {
  if (raw === undefined) return [...fallback];
  if (!Array.isArray(raw) || !raw.every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0)) {
    throw new ApiValidationError(`"${fieldName}" must be an array of non-negative integers.`);
  }
  return raw.length > 0 ? [...raw] : [...fallback];
}

function normalizeAnimations(raw: unknown, fallback?: AnimationFrames): AnimationFrames {
  const base = fallback ?? DEFAULT_ANIMATIONS;
  if (raw === undefined) {
    return {
      idle: [...base.idle],
      attack: [...base.attack],
      hit: [...base.hit],
      happy: [...base.happy],
    };
  }
  if (!isPlainObject(raw)) {
    throw new ApiValidationError('Monster "animations" must be an object.');
  }
  return {
    idle: normalizeNumberArray(raw.idle, base.idle, 'animations.idle'),
    attack: normalizeNumberArray(raw.attack, base.attack, 'animations.attack'),
    hit: normalizeNumberArray(raw.hit, base.hit, 'animations.hit'),
    happy: normalizeNumberArray(raw.happy, base.happy, 'animations.happy'),
  };
}

function nextCustomDexNumber(): number {
  let maxDex = 120;
  for (const m of contentRegistry.listMonsters()) {
    if (m.dexNumber > maxDex) {
      maxDex = m.dexNumber;
    }
  }
  return maxDex + 1;
}

function normalizeOptionalUrl(raw: unknown, fieldName: string, fallback?: string): string | undefined {
  if (raw === undefined) return fallback;
  if (typeof raw !== 'string') {
    throw new ApiValidationError(`Monster "${fieldName}" must be a string.`);
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function validateAndNormalizeMonster(monsterJson: unknown): MonsterDefinition {
  if (!isPlainObject(monsterJson)) {
    throw new ApiValidationError('Monster definition must be an object.');
  }
  if (typeof monsterJson.id !== 'string' || monsterJson.id.trim().length === 0) {
    throw new ApiValidationError('Monster "id" must be a non-empty string.');
  }
  if (typeof monsterJson.name !== 'string' || monsterJson.name.trim().length === 0) {
    throw new ApiValidationError('Monster "name" must be a non-empty string.');
  }

  const id = monsterJson.id.trim();
  const name = monsterJson.name.trim();
  const existing = contentRegistry.getMonster(id);

  let element: ElementType = existing?.element ?? 'Ember';
  if (monsterJson.element !== undefined) {
    if (typeof monsterJson.element !== 'string' || !VALID_ELEMENTS.has(monsterJson.element as ElementType)) {
      throw new ApiValidationError(
        `Monster "element" must be one of: ${Array.from(VALID_ELEMENTS).join(', ')}.`
      );
    }
    element = monsterJson.element as ElementType;
  }

  let biome: BiomeId = existing?.biome ?? 'HomeRowMeadows';
  if (monsterJson.biome !== undefined) {
    if (typeof monsterJson.biome !== 'string' || !VALID_BIOMES.has(monsterJson.biome as BiomeId)) {
      throw new ApiValidationError(
        `Monster "biome" must be one of: ${Array.from(VALID_BIOMES).join(', ')}.`
      );
    }
    biome = monsterJson.biome as BiomeId;
  }

  let dexNumber = existing?.dexNumber ?? nextCustomDexNumber();
  if (monsterJson.dexNumber !== undefined) {
    if (
      typeof monsterJson.dexNumber !== 'number' ||
      !Number.isInteger(monsterJson.dexNumber) ||
      monsterJson.dexNumber < 1
    ) {
      throw new ApiValidationError('Monster "dexNumber" must be a positive integer.');
    }
    dexNumber = monsterJson.dexNumber;
  }

  let stage: 1 | 2 | 3 = existing?.stage ?? 1;
  if (monsterJson.stage !== undefined) {
    if (monsterJson.stage !== 1 && monsterJson.stage !== 2 && monsterJson.stage !== 3) {
      throw new ApiValidationError('Monster "stage" must be 1, 2, or 3.');
    }
    stage = monsterJson.stage;
  }

  const baseStats = normalizeBaseStats(monsterJson.baseStats, existing?.baseStats);

  let moves: string[];
  if (monsterJson.moves !== undefined) {
    const rawMoves = validateStringArray(monsterJson.moves, 'moves');
    const validMoves = rawMoves.filter((moveId) => Boolean(contentRegistry.getMove(moveId)));
    moves = validMoves.length > 0 ? validMoves.slice(0, 4) : [...DEFAULT_ELEMENT_MOVES[element]];
  } else if (existing?.moves?.length) {
    moves = [...existing.moves];
  } else {
    moves = [...DEFAULT_ELEMENT_MOVES[element]];
  }

  const keyboardFocus =
    monsterJson.keyboardFocus !== undefined
      ? validateStringArray(monsterJson.keyboardFocus, 'keyboardFocus')
      : existing?.keyboardFocus
        ? [...existing.keyboardFocus]
        : ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];

  const glyph =
    typeof monsterJson.glyph === 'string' && monsterJson.glyph.trim().length > 0
      ? monsterJson.glyph.trim().slice(0, 2)
      : existing?.glyph ?? name.slice(0, 1).toUpperCase();

  const fallbackWord = name.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 12) || 'glyph';
  const baseWord =
    typeof monsterJson.baseWord === 'string' && monsterJson.baseWord.trim().length > 0
      ? monsterJson.baseWord.trim()
      : existing?.baseWord ?? fallbackWord;

  const description =
    typeof monsterJson.description === 'string' && monsterJson.description.trim().length > 0
      ? monsterJson.description.trim()
      : existing?.description ?? `Custom ${element} Glyphkin sculpted from living keyboard runes.`;

  const evolutionLine =
    typeof monsterJson.evolutionLine === 'string' && monsterJson.evolutionLine.trim().length > 0
      ? monsterJson.evolutionLine.trim()
      : existing?.evolutionLine ?? `${id}_line`;

  const visualPrompt =
    typeof monsterJson.visualPrompt === 'string' && monsterJson.visualPrompt.trim().length > 0
      ? monsterJson.visualPrompt.trim()
      : existing?.visualPrompt ??
        `16-bit retro pixel art 2x2 sprite sheet of ${name}, a ${element} Glyphkin creature, on solid #FF00FF magenta.`;

  const cryPrompt =
    typeof monsterJson.cryPrompt === 'string' && monsterJson.cryPrompt.trim().length > 0
      ? monsterJson.cryPrompt.trim()
      : existing?.cryPrompt ??
        `Playful 16-bit ${element.toLowerCase()} fantasy creature vocalization for ${name}, clean dry studio recording.`;

  const anchor =
    typeof monsterJson.anchor === 'boolean' ? monsterJson.anchor : existing?.anchor ?? true;

  const mvp = typeof monsterJson.mvp === 'boolean' ? monsterJson.mvp : true;

  const spriteUrl = normalizeOptionalUrl(monsterJson.spriteUrl, 'spriteUrl', existing?.spriteUrl);
  const iconUrl = normalizeOptionalUrl(monsterJson.iconUrl, 'iconUrl', existing?.iconUrl);
  const cryUrl = normalizeOptionalUrl(monsterJson.cryUrl, 'cryUrl', existing?.cryUrl);

  const normalized: MonsterDefinition = {
    id,
    dexNumber,
    name,
    element,
    biome,
    keyboardFocus,
    glyph,
    baseWord,
    description,
    evolutionLine,
    stage,
    mvp,
    baseStats,
    moves,
    visualPrompt,
    cryPrompt,
    anchor,
    paletteSwap: normalizePaletteSwap(monsterJson.paletteSwap, element, existing?.paletteSwap),
    animations: normalizeAnimations(monsterJson.animations, existing?.animations),
  };

  if (typeof monsterJson.isSolo === 'boolean') normalized.isSolo = monsterJson.isSolo;
  else if (existing?.isSolo !== undefined) normalized.isSolo = existing.isSolo;

  if (typeof monsterJson.isStarter === 'boolean') normalized.isStarter = monsterJson.isStarter;
  else if (existing?.isStarter !== undefined) normalized.isStarter = existing.isStarter;

  if (typeof monsterJson.isBoss === 'boolean') normalized.isBoss = monsterJson.isBoss;
  else if (existing?.isBoss !== undefined) normalized.isBoss = existing.isBoss;

  if (typeof monsterJson.isMythical === 'boolean') normalized.isMythical = monsterJson.isMythical;
  else if (existing?.isMythical !== undefined) normalized.isMythical = existing.isMythical;

  if (
    Array.isArray(monsterJson.wildLevelBand) &&
    monsterJson.wildLevelBand.length === 2 &&
    typeof monsterJson.wildLevelBand[0] === 'number' &&
    typeof monsterJson.wildLevelBand[1] === 'number'
  ) {
    const low = Math.max(1, Math.floor(monsterJson.wildLevelBand[0]));
    const high = Math.max(low, Math.floor(monsterJson.wildLevelBand[1]));
    normalized.wildLevelBand = [low, high];
  } else if (existing?.wildLevelBand) {
    normalized.wildLevelBand = [...existing.wildLevelBand];
  }

  if (isPlainObject(monsterJson.evolution)) {
    const evo = monsterJson.evolution;
    if (typeof evo.evolvesTo === 'string' && typeof evo.minLevel === 'number') {
      normalized.evolution = {
        evolvesTo: evo.evolvesTo.trim(),
        minLevel: Math.max(1, Math.floor(evo.minLevel)),
        ...(typeof evo.milestone === 'string' ? { milestone: evo.milestone } : {}),
      };
    }
  } else if (existing?.evolution) {
    normalized.evolution = { ...existing.evolution };
  }

  if (spriteUrl !== undefined) normalized.spriteUrl = spriteUrl;
  if (iconUrl !== undefined) normalized.iconUrl = iconUrl;
  if (cryUrl !== undefined) normalized.cryUrl = cryUrl;

  return normalized;
}

function validateBiomeSpawns(
  biomeId: unknown,
  spawns: unknown
): { biomeId: string; spawns: BiomeSpawnEntry[] } {
  if (typeof biomeId !== 'string' || biomeId.trim().length === 0) {
    throw new ApiValidationError('Biome "biomeId" must be a non-empty string.');
  }
  if (!Array.isArray(spawns)) {
    throw new ApiValidationError('Biome "spawns" must be an array.');
  }

  const normalized: BiomeSpawnEntry[] = spawns.map((entry, idx) => {
    if (!isPlainObject(entry)) {
      throw new ApiValidationError(`Spawn entry [${idx}] must be an object.`);
    }
    if (typeof entry.monsterId !== 'string' || entry.monsterId.trim().length === 0) {
      throw new ApiValidationError(`Spawn entry [${idx}].monsterId must be a non-empty string.`);
    }
    if (typeof entry.weight !== 'number' || !Number.isFinite(entry.weight) || entry.weight <= 0) {
      throw new ApiValidationError(`Spawn entry [${idx}].weight must be a positive number.`);
    }
    if (
      typeof entry.minLevel !== 'number' ||
      !Number.isFinite(entry.minLevel) ||
      entry.minLevel < 1
    ) {
      throw new ApiValidationError(`Spawn entry [${idx}].minLevel must be >= 1.`);
    }
    if (
      typeof entry.maxLevel !== 'number' ||
      !Number.isFinite(entry.maxLevel) ||
      entry.maxLevel < entry.minLevel
    ) {
      throw new ApiValidationError(`Spawn entry [${idx}].maxLevel must be >= minLevel.`);
    }
    if (typeof entry.zone !== 'string' || !VALID_ZONES.has(entry.zone as BiomeSpawnEntry['zone'])) {
      throw new ApiValidationError(`Spawn entry [${idx}].zone must be "west", "east", or "boss".`);
    }

    return {
      monsterId: entry.monsterId.trim(),
      weight: Number(entry.weight),
      minLevel: Math.floor(entry.minLevel),
      maxLevel: Math.floor(entry.maxLevel),
      zone: entry.zone as BiomeSpawnEntry['zone'],
    };
  });

  return { biomeId: biomeId.trim(), spawns: normalized };
}

async function hotRegisterMonsterMedia(monster: MonsterDefinition): Promise<void> {
  if (monster.spriteUrl && gameRuntime.game) {
    await registerCustomMonsterTexture(gameRuntime.game, monster);
  }
  if (monster.cryUrl) {
    soundManager.registerCustomCry(monster.id, monster.cryUrl);
  }
}

export function createGlyphkinApi(): GlyphkinAPIInterface {
  return {
    state: {
      getSnapshot() {
        return gameRuntime.getSnapshot();
      },
    },

    content: {
      listPacks(): ContentPackListing {
        return {
          wordPacks: contentRegistry.listWordPacks(),
          monsters: contentRegistry.listMonsters(),
          moves: contentRegistry.listMoves(),
          biomes: contentRegistry.listBiomeTables(),
        };
      },

      async upsertWordPack(packJson: WordPack): Promise<WordPack> {
        const validated = validateWordPack(packJson);
        const normalized = contentRegistry.upsertWordPack(validated);
        await saveStore.upsertModWordPack(normalized);
        gameRuntime.notifyContentUpdated();
        return normalized;
      },

      async upsertMonster(
        monsterJson: Partial<MonsterDefinition> & { id: string; name: string }
      ): Promise<MonsterDefinition> {
        const normalized = validateAndNormalizeMonster(monsterJson);
        await saveStore.upsertModMonster(normalized);
        await contentRegistry.upsertMonster(normalized);
        await hotRegisterMonsterMedia(normalized);
        gameRuntime.notifyContentUpdated();
        return normalized;
      },

      async upsertBiomeTable(
        biomeId: string,
        spawns: BiomeSpawnEntry[]
      ): Promise<BiomeSpawnEntry[]> {
        const validated = validateBiomeSpawns(biomeId, spawns);
        const updated = contentRegistry.upsertBiomeTable(validated.biomeId, validated.spawns);
        await saveStore.upsertModBiomeTable(validated.biomeId, updated);
        gameRuntime.notifyContentUpdated();
        return updated;
      },

      async exportModPack(): Promise<ModBundle> {
        return saveStore.loadMods();
      },

      async importModPack(bundle: ModBundle | string): Promise<ModBundle> {
        let parsed: unknown = bundle;
        if (typeof bundle === 'string') {
          try {
            parsed = JSON.parse(bundle);
          } catch {
            throw new ApiValidationError('Invalid ModBundle JSON string.');
          }
        }

        if (!isPlainObject(parsed)) {
          throw new ApiValidationError('ModBundle must be an object or JSON string.');
        }

        const hasSection =
          parsed.wordPacks !== undefined ||
          parsed.monsters !== undefined ||
          parsed.biomeTables !== undefined;
        if (!hasSection) {
          throw new ApiValidationError(
            'ModBundle must include at least one of: wordPacks, monsters, or biomeTables.'
          );
        }

        const validatedWordPacks: Record<string, WordPack> = {};
        if (parsed.wordPacks !== undefined) {
          if (!isPlainObject(parsed.wordPacks)) {
            throw new ApiValidationError('ModBundle "wordPacks" must be an object map.');
          }
          for (const [key, rawPack] of Object.entries(parsed.wordPacks)) {
            const candidate = isPlainObject(rawPack)
              ? { ...rawPack, id: rawPack.id ?? key }
              : rawPack;
            const pack = validateWordPack(candidate);
            validatedWordPacks[pack.id] = pack;
          }
        }

        const validatedMonsters: MonsterDefinition[] = [];
        if (parsed.monsters !== undefined) {
          if (!Array.isArray(parsed.monsters)) {
            throw new ApiValidationError('ModBundle "monsters" must be an array.');
          }
          for (const rawMonster of parsed.monsters) {
            validatedMonsters.push(validateAndNormalizeMonster(rawMonster));
          }
        }

        const validatedBiomes: Record<string, BiomeSpawnEntry[]> = {};
        if (parsed.biomeTables !== undefined) {
          if (!isPlainObject(parsed.biomeTables)) {
            throw new ApiValidationError('ModBundle "biomeTables" must be an object map.');
          }
          for (const [biomeId, rawSpawns] of Object.entries(parsed.biomeTables)) {
            const validated = validateBiomeSpawns(biomeId, rawSpawns);
            validatedBiomes[validated.biomeId] = validated.spawns;
          }
        }

        const existing = await saveStore.loadMods();
        const mergedMonstersMap = new Map<string, MonsterDefinition>();
        for (const m of existing.monsters) {
          mergedMonstersMap.set(m.id, m);
        }
        for (const m of validatedMonsters) {
          mergedMonstersMap.set(m.id, m);
        }

        const merged: ModBundle = {
          version: typeof parsed.version === 'number' && Number.isFinite(parsed.version)
            ? parsed.version
            : existing.version || 1,
          exportedAt: Date.now(),
          wordPacks: {
            ...existing.wordPacks,
            ...validatedWordPacks,
          },
          monsters: Array.from(mergedMonstersMap.values()),
          biomeTables: {
            ...existing.biomeTables,
            ...validatedBiomes,
          },
        };

        await saveStore.saveMods(merged);
        contentRegistry.applyModBundle(merged);

        for (const monster of merged.monsters) {
          await hotRegisterMonsterMedia(monster);
        }

        gameRuntime.notifyContentUpdated();
        return merged;
      },
    },

    game: {
      async setPacing(opts: PacingUpdate): Promise<PlayerSettings> {
        if (opts !== undefined && !isPlainObject(opts)) {
          throw new ApiValidationError('game.setPacing expects an options object.');
        }
        const update = (opts ?? {}) as PacingUpdate & Partial<Pick<PlayerSettings, 'muted' | 'masterVolume'>>;
        const save = gameRuntime.save ?? saveStore.getCachedSave();
        const current: PlayerSettings = save ? save.settings : { ...createDefaultSettings(), ...gameRuntime.getSettings() };

        if (update.cozyMode !== undefined) {
          if (typeof update.cozyMode !== 'boolean') {
            throw new ApiValidationError('cozyMode must be a boolean.');
          }
          current.cozyMode = update.cozyMode;
        }
        if (update.veteranMode !== undefined) {
          if (typeof update.veteranMode !== 'boolean') {
            throw new ApiValidationError('veteranMode must be a boolean.');
          }
          current.veteranMode = update.veteranMode;
        }
        if (update.adaptiveTempo !== undefined) {
          if (typeof update.adaptiveTempo !== 'boolean') {
            throw new ApiValidationError('adaptiveTempo must be a boolean.');
          }
          current.adaptiveTempo = update.adaptiveTempo;
        }
        if (update.tempoScale !== undefined) {
          if (typeof update.tempoScale !== 'number' || !Number.isFinite(update.tempoScale)) {
            throw new ApiValidationError('tempoScale must be a finite number.');
          }
          current.tempoScale = Number(clamp(update.tempoScale, 0.5, 2.0).toFixed(3));
        }
        if (typeof update.muted === 'boolean') {
          current.muted = update.muted;
          soundManager.setMuted(current.muted);
        }
        if (typeof update.masterVolume === 'number' && Number.isFinite(update.masterVolume)) {
          current.masterVolume = clamp(update.masterVolume, 0, 1);
          soundManager.setVolume(current.masterVolume);
        }

        if (save) {
          save.settings = current;
          await saveStore.save(save);
        }

        const snapshot = { ...current };
        gameRuntime.notifyPacingChanged(snapshot);
        return snapshot;
      },
    },

    dictionary: {
      queueNextWords(words: string[]): string[] {
        if (!Array.isArray(words) || !words.every((w) => typeof w === 'string')) {
          throw new ApiValidationError('dictionary.queueNextWords expects an array of strings.');
        }
        return contentRegistry.queueNextWords(words);
      },
    },
  };
}

let activeApiInstance: GlyphkinAPIInterface | null = null;
let messageListenerInstalled = false;
let activeMcpSocket: WebSocket | null = null;

function getDefaultApi(): GlyphkinAPIInterface {
  if (!activeApiInstance) {
    activeApiInstance = createGlyphkinApi();
  }
  return activeApiInstance;
}

function extractSingleParam<T>(params: unknown, ...namedKeys: string[]): T {
  if (Array.isArray(params)) {
    return params[0] as T;
  }
  if (isPlainObject(params)) {
    for (const key of namedKeys) {
      if (key in params) {
        return params[key] as T;
      }
    }
  }
  return params as T;
}

export async function dispatchJsonRpc(
  req: JsonRpcRequest,
  api: GlyphkinAPIInterface = getDefaultApi()
): Promise<JsonRpcResponse> {
  const id = req?.id ?? null;

  if (!isPlainObject(req) || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32600,
        message: 'Invalid JSON-RPC 2.0 request.',
      },
    };
  }

  try {
    const params = req.params;
    let result: unknown;

    switch (req.method) {
      case 'state.getSnapshot':
        result = api.state.getSnapshot();
        break;

      case 'content.listPacks':
        result = api.content.listPacks();
        break;

      case 'game.setPacing': {
        const opts = Array.isArray(params) ? (params[0] as PacingUpdate) : (params as PacingUpdate);
        result = await api.game.setPacing(opts ?? {});
        break;
      }

      case 'dictionary.queueNextWords': {
        let words: unknown;
        if (Array.isArray(params)) {
          words = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        } else if (isPlainObject(params) && 'words' in params) {
          words = params.words;
        } else {
          words = params;
        }
        result = api.dictionary.queueNextWords(words as string[]);
        break;
      }

      case 'content.upsertWordPack': {
        const pack = extractSingleParam<WordPack>(params, 'packJson', 'pack');
        result = await api.content.upsertWordPack(pack);
        break;
      }

      case 'content.upsertMonster': {
        const monster = extractSingleParam<Partial<MonsterDefinition> & { id: string; name: string }>(
          params,
          'monsterJson',
          'monster'
        );
        result = await api.content.upsertMonster(monster);
        break;
      }

      case 'content.upsertBiomeTable': {
        let biomeId: unknown;
        let spawns: unknown;
        if (Array.isArray(params)) {
          [biomeId, spawns] = params;
        } else if (isPlainObject(params)) {
          biomeId = params.biomeId;
          spawns = params.spawns;
        }
        result = await api.content.upsertBiomeTable(biomeId as string, spawns as BiomeSpawnEntry[]);
        break;
      }

      case 'content.exportModPack':
        result = await api.content.exportModPack();
        break;

      case 'content.importModPack': {
        const bundle = extractSingleParam<ModBundle | string>(params, 'bundle');
        result = await api.content.importModPack(bundle);
        break;
      }

      default:
        return {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32601,
            message: `Method not found: ${req.method}`,
          },
        };
    }

    return {
      jsonrpc: '2.0',
      id,
      result,
    };
  } catch (err) {
    const isValidation = err instanceof ApiValidationError;
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: isValidation ? -32602 : -32603,
        message: err instanceof Error ? err.message : 'Internal JSON-RPC error.',
      },
    };
  }
}

/**
 * Strictly validates that an optional `?mcpWs=` URL targets a local `ws://127.0.0.1:`
 * or `ws://localhost:` WebSocket endpoint with no credentials.
 */
export function isAllowedLocalMcpWsUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('ws://127.0.0.1:') && !trimmed.startsWith('ws://localhost:')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'ws:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return host === '127.0.0.1' || host === 'localhost';
  } catch {
    return false;
  }
}

export function connectLocalMcpWebSocket(
  wsUrl: string,
  api: GlyphkinAPIInterface = getDefaultApi()
): WebSocket | null {
  if (!isAllowedLocalMcpWsUrl(wsUrl) || typeof WebSocket === 'undefined') {
    return null;
  }

  try {
    if (activeMcpSocket && activeMcpSocket.readyState <= WebSocket.OPEN) {
      activeMcpSocket.close();
    }
    const ws = new WebSocket(wsUrl);
    activeMcpSocket = ws;

    ws.addEventListener('message', (event) => {
      void (async () => {
        try {
          const parsed = JSON.parse(String(event.data)) as unknown;
          if (!isPlainObject(parsed) || parsed.jsonrpc !== '2.0' || typeof parsed.method !== 'string') {
            return;
          }
          const response = await dispatchJsonRpc(parsed as unknown as JsonRpcRequest, api);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(response));
          }
        } catch {
          // Ignore malformed incoming messages gracefully
        }
      })();
    });

    ws.addEventListener('error', () => {
      // Fail gracefully when local MCP bridge is offline
    });

    ws.addEventListener('close', () => {
      if (activeMcpSocket === ws) {
        activeMcpSocket = null;
      }
    });

    return ws;
  } catch {
    return null;
  }
}

function handleWindowMessage(event: MessageEvent): void {
  const data = event.data;
  if (!isPlainObject(data) || data.jsonrpc !== '2.0' || typeof data.method !== 'string') {
    return;
  }

  const source = event.source;
  void dispatchJsonRpc(data as unknown as JsonRpcRequest, getDefaultApi()).then((response) => {
    if (!source || typeof (source as Window).postMessage !== 'function') return;
    try {
      (source as Window).postMessage(response, '*');
    } catch {
      try {
        (source as MessagePort).postMessage(response);
      } catch {
        // Ignore reply transport failures
      }
    }
  });
}

/**
 * Installs `window.GlyphkinAPI`, attaches the `window` postMessage JSON-RPC 2.0 responder,
 * and optionally connects a local `?mcpWs=ws://127.0.0.1:<port>` MCP WebSocket bridge.
 */
export function initGlyphkinApi(): GlyphkinAPIInterface {
  const api = createGlyphkinApi();
  activeApiInstance = api;

  if (typeof window !== 'undefined') {
    window.GlyphkinAPI = api;

    if (!messageListenerInstalled && typeof window.addEventListener === 'function') {
      window.addEventListener('message', handleWindowMessage);
      messageListenerInstalled = true;
    }

    try {
      const search = window.location?.search;
      if (search) {
        const wsParam = new URLSearchParams(search).get('mcpWs');
        if (wsParam && isAllowedLocalMcpWsUrl(wsParam)) {
          connectLocalMcpWebSocket(wsParam, api);
        }
      }
    } catch {
      // Ignore query parsing failures in non-browser contexts
    }
  }

  return api;
}
