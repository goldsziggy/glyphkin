import type {
  ActTrailMap,
  AnimationFrames,
  ArchetypeTag,
  BaseStats,
  BiomeId,
  BiomeSpawnEntry,
  ContentPackListing,
  CustomExpeditionRequest,
  EconomyState,
  ElementType,
  GlyphkinAPIInterface,
  JsonRpcRequest,
  JsonRpcResponse,
  KeycapRelicDef,
  LexidexQueryEntry,
  LexidexQueryFilter,
  LivingTileStats,
  ModBundle,
  MonsterDefinition,
  PacingUpdate,
  PaletteSwap,
  PartyMonster,
  PassiveTraitDef,
  PlayerAppearanceState,
  PlayerSettings,
  RunSnapshot,
  ScribeClassId,
  StreamSubRouteResult,
  TrainerGenderStyle,
  TrailNodeDef,
  TrailNodeType,
  TraitTriggerHook,
  WordPack,
  ZoneInfoSnapshot,
} from '../types';
import {
  createDefaultFieldBuffs,
  ensureSaveEconomy,
  purchaseStoreItem,
  useFieldItem,
} from '../economy/economyEngine';
import { getBiomeByActIndex } from '../data/biomes';
import { SUB_ROUTE_BY_ID, getSubRouteForMonster, type SubRouteId } from '../data/subRoutes';
import { contentRegistry } from '../data/registry';
import {
  createDefaultSettings,
  createNewSave,
  createPartyMonster,
  saveStore,
} from '../storage/saveStore';
import { gameRuntime } from '../gameState';
import { soundManager } from '../audio/soundManager';
import { registerCustomMonsterTexture } from '../art/fallbackGuard';
import { assetStreamer } from '../art/assetStreamer';
import { normalizeKeyboardLayout } from '../combat/keyboardLayout';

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
  'CoralScriptReef',
  'AmberglassDunes',
  'VerdantScriptorium',
  'PrismaticSpire',
]);

const VALID_ZONES: ReadonlySet<BiomeSpawnEntry['zone']> = new Set(['west', 'east', 'boss']);

const VALID_ARCHETYPE_TAGS: ReadonlySet<ArchetypeTag> = new Set([
  'Ignite',
  'Deluge',
  'Tempo',
  'Bulwark',
  'Twilight',
  'PoiseBreaker',
  'Flowweaver',
  'Mender',
]);

const VALID_TRAIT_TRIGGERS: ReadonlySet<TraitTriggerHook> = new Set([
  'on_battle_start',
  'on_word_complete',
  'on_clean_word',
  'on_aether_gain',
  'on_synergy_cast',
  'on_poise_crack',
  'on_stagger_break',
  'on_parry',
  'on_take_damage',
  'on_status_apply',
  'on_enemy_defeat',
  'on_lead_swap',
  'passive',
]);

const VALID_TRAIT_RARITIES: ReadonlySet<PassiveTraitDef['rarity']> = new Set([
  'common',
  'rare',
  'mythic',
]);

const VALID_RELIC_SLOTS: ReadonlySet<KeycapRelicDef['slot']> = new Set([
  'keycap',
  'switch',
  'cable',
  'pcb',
  'artisan',
]);

const VALID_RELIC_RARITIES: ReadonlySet<KeycapRelicDef['rarity']> = new Set([
  'common',
  'rare',
  'epic',
]);

const VALID_SCRIBE_CLASSES: ReadonlySet<ScribeClassId> = new Set([
  'ember_cantor',
  'tide_weaver',
  'chrono_typist',
  'bastion_scribe',
]);

const DEFAULT_ELEMENT_ARCHETYPE: Record<ElementType, ArchetypeTag> = {
  Ember: 'Ignite',
  Tide: 'Deluge',
  Volt: 'Tempo',
  Terra: 'Bulwark',
  Gloom: 'Twilight',
};

const DEFAULT_ELEMENT_PRISTINE_TRAIT: Record<ElementType, string> = {
  Ember: 'tr_ign_01',
  Tide: 'tr_del_01',
  Volt: 'tr_tmp_01',
  Terra: 'tr_blk_01',
  Gloom: 'tr_twi_01',
};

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

function validateEffectMap(
  raw: unknown,
  fieldName: string,
  fallback: Record<string, number | string | boolean> = {}
): Record<string, number | string | boolean> {
  if (raw === undefined) {
    return { ...fallback };
  }
  if (!isPlainObject(raw)) {
    throw new ApiValidationError(`"${fieldName}" must be an object map.`);
  }
  const out: Record<string, number | string | boolean> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (
      (typeof v === 'number' && Number.isFinite(v)) ||
      typeof v === 'string' ||
      typeof v === 'boolean'
    ) {
      out[k] = v;
    } else {
      throw new ApiValidationError(
        `"${fieldName}.${k}" must be a finite number, string, or boolean.`
      );
    }
  }
  return out;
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
  const normalized: WordPack = {
    id,
    name: packJson.name?.trim() || id,
    keys: validateStringArray(packJson.keys, 'keys'),
    parry: validateStringArray(packJson.parry, 'parry'),
    short: validateStringArray(packJson.short, 'short'),
    medium: validateStringArray(packJson.medium, 'medium'),
    skill: validateStringArray(packJson.skill, 'skill'),
  };

  if (packJson.skill_ember !== undefined) {
    normalized.skill_ember = validateStringArray(packJson.skill_ember, 'skill_ember');
  }
  if (packJson.skill_tide !== undefined) {
    normalized.skill_tide = validateStringArray(packJson.skill_tide, 'skill_tide');
  }
  if (packJson.skill_volt !== undefined) {
    normalized.skill_volt = validateStringArray(packJson.skill_volt, 'skill_volt');
  }
  if (packJson.skill_terra !== undefined) {
    normalized.skill_terra = validateStringArray(packJson.skill_terra, 'skill_terra');
  }
  if (packJson.skill_gloom !== undefined) {
    normalized.skill_gloom = validateStringArray(packJson.skill_gloom, 'skill_gloom');
  }
  if (packJson.synergy_combo !== undefined) {
    normalized.synergy_combo = validateStringArray(packJson.synergy_combo, 'synergy_combo');
  }

  return normalized;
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
  let maxDex = 360;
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

  const isBoss =
    typeof monsterJson.isBoss === 'boolean' ? monsterJson.isBoss : existing?.isBoss;
  const isMythical =
    typeof monsterJson.isMythical === 'boolean' ? monsterJson.isMythical : existing?.isMythical;

  const baseStats = normalizeBaseStats(monsterJson.baseStats, existing?.baseStats);

  // Phase 0 roguelike fields: poisePips (2..6), archetypeTags, draftCost (1..4), pristineTrait
  let poisePips =
    existing?.poisePips ??
    (isBoss || isMythical ? 5 : stage === 3 ? 4 : stage === 2 ? 3 : 2);
  if (monsterJson.poisePips !== undefined) {
    if (typeof monsterJson.poisePips !== 'number' || !Number.isFinite(monsterJson.poisePips)) {
      throw new ApiValidationError('Monster "poisePips" must be a finite number between 2 and 6.');
    }
    poisePips = Math.round(clamp(monsterJson.poisePips, 2, 6));
  }

  let archetypeTags: ArchetypeTag[];
  if (monsterJson.archetypeTags !== undefined) {
    const rawTags = validateStringArray(monsterJson.archetypeTags, 'archetypeTags');
    for (const tag of rawTags) {
      if (!VALID_ARCHETYPE_TAGS.has(tag as ArchetypeTag)) {
        throw new ApiValidationError(
          `Monster "archetypeTags" contains invalid tag "${tag}". Valid tags: ${Array.from(VALID_ARCHETYPE_TAGS).join(', ')}.`
        );
      }
    }
    archetypeTags =
      rawTags.length > 0
        ? (Array.from(new Set(rawTags)) as ArchetypeTag[])
        : [DEFAULT_ELEMENT_ARCHETYPE[element]];
  } else if (existing?.archetypeTags?.length) {
    archetypeTags = [...existing.archetypeTags];
  } else {
    archetypeTags = [DEFAULT_ELEMENT_ARCHETYPE[element], 'Flowweaver'];
  }

  let draftCost =
    existing?.draftCost ??
    (isBoss || isMythical ? 4 : stage === 3 ? 3 : stage === 2 ? 2 : 1);
  if (monsterJson.draftCost !== undefined) {
    if (typeof monsterJson.draftCost !== 'number' || !Number.isFinite(monsterJson.draftCost)) {
      throw new ApiValidationError('Monster "draftCost" must be a finite number between 1 and 4.');
    }
    draftCost = Math.round(clamp(monsterJson.draftCost, 1, 4));
  }

  let pristineTrait =
    existing?.pristineTrait ?? DEFAULT_ELEMENT_PRISTINE_TRAIT[element];
  if (monsterJson.pristineTrait !== undefined) {
    if (typeof monsterJson.pristineTrait !== 'string' || monsterJson.pristineTrait.trim().length === 0) {
      throw new ApiValidationError('Monster "pristineTrait" must be a non-empty string.');
    }
    pristineTrait = monsterJson.pristineTrait.trim();
  }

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
    poisePips,
    archetypeTags,
    draftCost,
    pristineTrait,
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

  if (isBoss !== undefined) normalized.isBoss = isBoss;
  if (isMythical !== undefined) normalized.isMythical = isMythical;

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

function validateAndNormalizeTrait(traitJson: unknown): PassiveTraitDef {
  if (!isPlainObject(traitJson)) {
    throw new ApiValidationError('Trait definition must be an object.');
  }
  if (typeof traitJson.id !== 'string' || traitJson.id.trim().length === 0) {
    throw new ApiValidationError('Trait "id" must be a non-empty string.');
  }
  if (typeof traitJson.name !== 'string' || traitJson.name.trim().length === 0) {
    throw new ApiValidationError('Trait "name" must be a non-empty string.');
  }

  const id = traitJson.id.trim();
  const name = traitJson.name.trim();
  const existing = contentRegistry.getTrait(id);

  let archetypeTag: ArchetypeTag = existing?.archetypeTag ?? 'Flowweaver';
  if (traitJson.archetypeTag !== undefined) {
    if (
      typeof traitJson.archetypeTag !== 'string' ||
      !VALID_ARCHETYPE_TAGS.has(traitJson.archetypeTag as ArchetypeTag)
    ) {
      throw new ApiValidationError(
        `Trait "archetypeTag" must be one of: ${Array.from(VALID_ARCHETYPE_TAGS).join(', ')}.`
      );
    }
    archetypeTag = traitJson.archetypeTag as ArchetypeTag;
  }

  let rarity: PassiveTraitDef['rarity'] = existing?.rarity ?? 'common';
  if (traitJson.rarity !== undefined) {
    if (
      typeof traitJson.rarity !== 'string' ||
      !VALID_TRAIT_RARITIES.has(traitJson.rarity as PassiveTraitDef['rarity'])
    ) {
      throw new ApiValidationError('Trait "rarity" must be "common", "rare", or "mythic".');
    }
    rarity = traitJson.rarity as PassiveTraitDef['rarity'];
  }

  let trigger: TraitTriggerHook = existing?.trigger ?? 'on_word_complete';
  if (traitJson.trigger !== undefined) {
    if (
      typeof traitJson.trigger !== 'string' ||
      !VALID_TRAIT_TRIGGERS.has(traitJson.trigger as TraitTriggerHook)
    ) {
      throw new ApiValidationError(
        `Trait "trigger" must be one of: ${Array.from(VALID_TRAIT_TRIGGERS).join(', ')}.`
      );
    }
    trigger = traitJson.trigger as TraitTriggerHook;
  }

  const description =
    typeof traitJson.description === 'string' && traitJson.description.trim().length > 0
      ? traitJson.description.trim()
      : existing?.description ?? `Custom passive trait: ${name}.`;

  let elementAffinity = existing?.elementAffinity;
  if (traitJson.elementAffinity !== undefined) {
    if (
      typeof traitJson.elementAffinity !== 'string' ||
      !VALID_ELEMENTS.has(traitJson.elementAffinity as ElementType)
    ) {
      throw new ApiValidationError(
        `Trait "elementAffinity" must be one of: ${Array.from(VALID_ELEMENTS).join(', ')}.`
      );
    }
    elementAffinity = traitJson.elementAffinity as ElementType;
  }

  const effect = validateEffectMap(traitJson.effect, 'trait.effect', existing?.effect ?? {});

  return {
    id,
    name,
    archetypeTag,
    rarity,
    trigger,
    description,
    ...(elementAffinity ? { elementAffinity } : {}),
    effect,
  };
}

function validateAndNormalizeRelic(relicJson: unknown): KeycapRelicDef {
  if (!isPlainObject(relicJson)) {
    throw new ApiValidationError('Relic definition must be an object.');
  }
  if (typeof relicJson.id !== 'string' || relicJson.id.trim().length === 0) {
    throw new ApiValidationError('Relic "id" must be a non-empty string.');
  }
  if (typeof relicJson.name !== 'string' || relicJson.name.trim().length === 0) {
    throw new ApiValidationError('Relic "name" must be a non-empty string.');
  }

  const id = relicJson.id.trim();
  const name = relicJson.name.trim();
  const existing = contentRegistry.getRelic(id);

  let slot: KeycapRelicDef['slot'] = existing?.slot ?? 'keycap';
  if (relicJson.slot !== undefined) {
    if (
      typeof relicJson.slot !== 'string' ||
      !VALID_RELIC_SLOTS.has(relicJson.slot as KeycapRelicDef['slot'])
    ) {
      throw new ApiValidationError(
        `Relic "slot" must be one of: ${Array.from(VALID_RELIC_SLOTS).join(', ')}.`
      );
    }
    slot = relicJson.slot as KeycapRelicDef['slot'];
  }

  let rarity: KeycapRelicDef['rarity'] = existing?.rarity ?? 'common';
  if (relicJson.rarity !== undefined) {
    if (
      typeof relicJson.rarity !== 'string' ||
      !VALID_RELIC_RARITIES.has(relicJson.rarity as KeycapRelicDef['rarity'])
    ) {
      throw new ApiValidationError('Relic "rarity" must be "common", "rare", or "epic".');
    }
    rarity = relicJson.rarity as KeycapRelicDef['rarity'];
  }

  let costDrops = existing?.costDrops ?? 50;
  if (relicJson.costDrops !== undefined) {
    if (
      typeof relicJson.costDrops !== 'number' ||
      !Number.isFinite(relicJson.costDrops) ||
      relicJson.costDrops < 0
    ) {
      throw new ApiValidationError('Relic "costDrops" must be a non-negative finite number.');
    }
    costDrops = Math.round(relicJson.costDrops);
  }

  let trigger: TraitTriggerHook = existing?.trigger ?? 'on_word_complete';
  if (relicJson.trigger !== undefined) {
    if (
      typeof relicJson.trigger !== 'string' ||
      !VALID_TRAIT_TRIGGERS.has(relicJson.trigger as TraitTriggerHook)
    ) {
      throw new ApiValidationError(
        `Relic "trigger" must be one of: ${Array.from(VALID_TRAIT_TRIGGERS).join(', ')}.`
      );
    }
    trigger = relicJson.trigger as TraitTriggerHook;
  }

  const description =
    typeof relicJson.description === 'string' && relicJson.description.trim().length > 0
      ? relicJson.description.trim()
      : existing?.description ?? `Custom keycap relic: ${name}.`;

  const effect = validateEffectMap(relicJson.effect, 'relic.effect', existing?.effect ?? {});

  return {
    id,
    name,
    slot,
    rarity,
    costDrops,
    description,
    trigger,
    effect,
  };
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

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function describeNodeMeta(type: TrailNodeType, bossName: string): {
  title: string;
  subtitle: string;
  rewardPreview: string;
} {
  switch (type) {
    case 'wild_pack':
      return {
        title: 'Wild Pack',
        subtitle: '2v3 Typing Skirmish',
        rewardPreview: '+Ink Drops · Trait Draft',
      };
    case 'alpha_champion':
      return {
        title: 'Alpha Champion',
        subtitle: 'Elite Poise Duel',
        rewardPreview: '+Relic · Rare Trait · +45 Drops',
      };
    case 'campfire_tea':
      return {
        title: 'Campfire Tea',
        subtitle: 'Rest & Cleanse Ink Blot',
        rewardPreview: 'Heal 45% HP · Cleanse Blot',
      };
    case 'keysmith':
      return {
        title: 'Keysmith Stall',
        subtitle: 'Relics & Move Stickers',
        rewardPreview: 'Spend Ink Drops',
      };
    case 'aether_spring':
      return {
        title: 'Aether Spring',
        subtitle: 'Attune Squad Resonance',
        rewardPreview: '+Starting Aether',
      };
    case 'rebirth_shrine':
      return {
        title: 'Rebirth Shrine',
        subtitle: 'Soul Draft Reinforcement',
        rewardPreview: 'Recruit or Evolve Ally',
      };
    case 'lexicon_trial':
      return {
        title: 'Lexicon Trial',
        subtitle: 'Timed Precision Challenge',
        rewardPreview: '+Soul Prism · Bonus Shards',
      };
    case 'scribe_boss':
      return {
        title: `Scribe Boss: ${bossName}`,
        subtitle: 'Act Guardian Encounter',
        rewardPreview: 'Act Seal · +Ink Shards',
      };
  }
}

function buildDeterministicActTrailMap(
  actIndex: number,
  seed: number,
  subRouteId?: SubRouteId
): ActTrailMap {
  const biome = getBiomeByActIndex(actIndex);
  const route = subRouteId ? SUB_ROUTE_BY_ID[subRouteId] : undefined;
  const rng = createMulberry32((seed ^ Math.imul(actIndex, 0x9e3779b1)) >>> 0);
  const spawns = contentRegistry.getBiomeSpawns(biome.id);
  const wildPool = route?.wildIds?.length
    ? [...route.wildIds]
    : spawns.filter((s) => s.zone !== 'boss').map((s) => s.monsterId);
  const fallbackPool = wildPool.length > 0 ? wildPool : ['gk_010', 'gk_012', 'gk_014', 'gk_016'];
  const bossId = route?.alphaWardenId || biome.bossId;
  const bossName = contentRegistry.getMonster(bossId)?.name ?? biome.bossName;

  const pickWild = (count: number): string[] => {
    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      out.push(fallbackPool[Math.floor(rng() * fallbackPool.length)]);
    }
    return out;
  };

  // 8-column branching Act Trail (columns 0..7)
  const columnLayouts: Array<{ rows: number[]; pool: TrailNodeType[] }> = [
    { rows: [1], pool: ['wild_pack'] },
    { rows: [0, 2], pool: ['wild_pack', 'aether_spring', 'lexicon_trial'] },
    { rows: [0, 1, 2], pool: ['wild_pack', 'keysmith', 'campfire_tea'] },
    { rows: [0, 2], pool: ['alpha_champion', 'wild_pack', 'rebirth_shrine'] },
    { rows: [0, 1, 2], pool: ['campfire_tea', 'keysmith', 'aether_spring', 'lexicon_trial'] },
    { rows: [0, 2], pool: ['alpha_champion', 'wild_pack'] },
    { rows: [1], pool: ['campfire_tea'] },
    { rows: [1], pool: ['scribe_boss'] },
  ];

  const nodesByCol: TrailNodeDef[][] = [];
  const baseLevel = route?.levelBand?.[0] ?? biome.levelBand[0];
  const maxLevel = route?.levelBand?.[1] ?? biome.levelBand[1];

  for (let col = 0; col < columnLayouts.length; col++) {
    const spec = columnLayouts[col];
    const colNodes: TrailNodeDef[] = [];
    for (const row of spec.rows) {
      const type = spec.pool[Math.floor(rng() * spec.pool.length)];
      const meta = describeNodeMeta(type, bossName);
      const nodeId = `act${actIndex}_c${col}_r${row}`;
      const enemyLevel = Math.min(maxLevel, baseLevel + Math.floor(col * 0.7));
      const enemyIds =
        type === 'scribe_boss'
          ? [bossId]
          : type === 'alpha_champion'
            ? pickWild(2)
            : type === 'wild_pack'
              ? pickWild(col >= 3 ? 2 : 1)
              : undefined;

      colNodes.push({
        id: nodeId,
        actIndex,
        column: col,
        row,
        type,
        title: meta.title,
        subtitle: meta.subtitle,
        nextIds: [],
        cleared: false,
        available: col === 0,
        ...(enemyIds ? { enemyIds, enemyLevel } : {}),
        rewardPreview: meta.rewardPreview,
      });
    }
    nodesByCol.push(colNodes);
  }

  // Wire forward DAG edges cleanly so every node connects to at least one node in the next column
  for (let col = 0; col < nodesByCol.length - 1; col++) {
    const current = nodesByCol[col];
    const next = nodesByCol[col + 1];
    for (const node of current) {
      const sorted = [...next].sort(
        (a, b) => Math.abs(a.row - node.row) - Math.abs(b.row - node.row)
      );
      node.nextIds.push(sorted[0].id);
      if (sorted.length > 1 && (Math.abs(sorted[1].row - node.row) <= 1 || current.length === 1)) {
        node.nextIds.push(sorted[1].id);
      }
      if (current.length === 1 && sorted.length > 2) {
        node.nextIds.push(sorted[2].id);
      }
    }
    // Guarantee every next node has at least one incoming parent
    for (const target of next) {
      const hasParent = current.some((n) => n.nextIds.includes(target.id));
      if (!hasParent) {
        const nearest = [...current].sort(
          (a, b) => Math.abs(a.row - target.row) - Math.abs(b.row - target.row)
        )[0];
        nearest.nextIds.push(target.id);
      }
    }
  }

  return {
    actIndex,
    biomeId: biome.id,
    seed,
    nodes: nodesByCol.flat(),
    currentNodeId: null,
    bossDefeated: false,
  };
}

function validateCustomExpeditionOptions(rawOpts: unknown): {
  seed: number;
  acts: number[];
  subRoutes?: SubRouteId[];
  scribeClass?: ScribeClassId;
  starterIds?: string[];
  customWordPackId?: string;
  forcedRelics: string[];
} {
  if (rawOpts !== undefined && !isPlainObject(rawOpts)) {
    throw new ApiValidationError('run.startCustomExpedition expects an options object.');
  }
  const opts = (rawOpts ?? {}) as Record<string, unknown>;

  let seed = Date.now() >>> 0;
  if (opts.seed !== undefined) {
    if (typeof opts.seed !== 'number' || !Number.isFinite(opts.seed)) {
      throw new ApiValidationError('CustomExpeditionOptions "seed" must be a finite number.');
    }
    seed = Math.floor(opts.seed) >>> 0;
  }

  let subRoutes: SubRouteId[] | undefined;
  if (opts.subRoutes !== undefined) {
    const rawSubRoutes = validateStringArray(opts.subRoutes, 'subRoutes').map((sr) =>
      sr.toUpperCase()
    );
    if (rawSubRoutes.length === 0) {
      throw new ApiValidationError('CustomExpeditionOptions "subRoutes" must be a non-empty array of sub-route IDs (e.g. "1B", "3B", "5B").');
    }
    for (const sr of rawSubRoutes) {
      if (!(sr in SUB_ROUTE_BY_ID)) {
        throw new ApiValidationError(
          `Unknown sub-route ID "${sr}". Valid sub-routes: ${Object.keys(SUB_ROUTE_BY_ID).join(', ')}.`
        );
      }
    }
    subRoutes = Array.from(new Set(rawSubRoutes)) as SubRouteId[];
  }

  let acts = subRoutes?.length
    ? Array.from(new Set(subRoutes.map((sr) => SUB_ROUTE_BY_ID[sr].actIndex)))
    : [1, 2, 3, 4, 5, 6];
  if (opts.acts !== undefined) {
    if (
      !Array.isArray(opts.acts) ||
      opts.acts.length === 0 ||
      !opts.acts.every((a) => typeof a === 'number' && Number.isInteger(a) && a >= 1 && a <= 6)
    ) {
      throw new ApiValidationError(
        'CustomExpeditionOptions "acts" must be a non-empty array of integers between 1 and 6.'
      );
    }
    acts = Array.from(new Set(opts.acts as number[]));
  }

  let scribeClass: ScribeClassId | undefined;
  if (opts.scribeClass !== undefined) {
    if (
      typeof opts.scribeClass !== 'string' ||
      !VALID_SCRIBE_CLASSES.has(opts.scribeClass as ScribeClassId)
    ) {
      throw new ApiValidationError(
        `CustomExpeditionOptions "scribeClass" must be one of: ${Array.from(VALID_SCRIBE_CLASSES).join(', ')}.`
      );
    }
    scribeClass = opts.scribeClass as ScribeClassId;
  }

  let starterIds: string[] | undefined;
  if (opts.starterIds !== undefined) {
    const ids = validateStringArray(opts.starterIds, 'starterIds');
    if (ids.length === 0 || ids.length > 3) {
      throw new ApiValidationError('CustomExpeditionOptions "starterIds" must contain 1 to 3 monster IDs.');
    }
    for (const id of ids) {
      if (!contentRegistry.getMonster(id)) {
        throw new ApiValidationError(`Unknown starter monster ID "${id}".`);
      }
    }
    starterIds = ids;
  }

  let customWordPackId: string | undefined;
  if (opts.customWordPackId !== undefined) {
    if (typeof opts.customWordPackId !== 'string' || opts.customWordPackId.trim().length === 0) {
      throw new ApiValidationError('CustomExpeditionOptions "customWordPackId" must be a non-empty string.');
    }
    const packId = opts.customWordPackId.trim();
    if (!contentRegistry.getWordPack(packId)) {
      throw new ApiValidationError(`Unknown word pack ID "${packId}".`);
    }
    customWordPackId = packId;
  }

  let forcedRelics: string[] = [];
  if (opts.forcedRelics !== undefined) {
    const relicIds = validateStringArray(opts.forcedRelics, 'forcedRelics');
    for (const relicId of relicIds) {
      if (!contentRegistry.getRelic(relicId)) {
        throw new ApiValidationError(`Unknown relic ID "${relicId}".`);
      }
    }
    forcedRelics = Array.from(new Set(relicIds));
  }

  return {
    seed,
    acts,
    subRoutes,
    scribeClass,
    starterIds,
    customWordPackId,
    forcedRelics,
  };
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
          traits: contentRegistry.listTraits(),
          relics: contentRegistry.listRelics(),
        };
      },

      queryLexidex(filter?: LexidexQueryFilter): LexidexQueryEntry[] {
        if (filter !== undefined && !isPlainObject(filter as unknown)) {
          throw new ApiValidationError('content.queryLexidex expects an optional filter object.');
        }
        const f: LexidexQueryFilter = filter ?? {};
        const save = gameRuntime.save ?? saveStore.getCachedSave();
        const searchQ = typeof f.search === 'string' ? f.search.trim().toLowerCase() : '';
        const searchNum = searchQ.startsWith('#') ? searchQ.slice(1) : searchQ;
        const subRouteNorm = typeof f.subRoute === 'string' ? f.subRoute.trim().toUpperCase() : '';
        const glyphNorm = typeof f.glyph === 'string' ? f.glyph.trim().toLowerCase() : '';

        const out: LexidexQueryEntry[] = [];
        for (const m of contentRegistry.listMonsters()) {
          const entry = save?.lexidex?.[m.id];
          const caught = Boolean(entry?.caught);
          const pristine = Boolean(entry?.pristine);

          if (f.region && m.biome !== f.region) continue;
          if (subRouteNorm) {
            const sr = (m.subRoute ?? getSubRouteForMonster(m.id)?.id ?? '').toUpperCase();
            if (sr !== subRouteNorm) continue;
          }
          if (f.element && m.element !== f.element) continue;
          if (glyphNorm && m.glyph.toLowerCase() !== glyphNorm) continue;
          if (f.archetypeTag && !(m.archetypeTags ?? []).includes(f.archetypeTag)) continue;
          if (f.caughtOnly && !caught) continue;
          if (f.startersOnly && !m.isStarter) continue;
          if (f.bossesOnly && !(m.isBoss || m.isAlphaWarden || m.isAscensionAce)) continue;
          if (f.mythicalsOnly && !m.isMythical) continue;
          if (searchQ) {
            const dexStr = String(m.dexNumber);
            const dexPad = dexStr.padStart(3, '0');
            const hit =
              m.name.toLowerCase().includes(searchQ) ||
              m.id.toLowerCase().includes(searchQ) ||
              m.baseWord.toLowerCase().includes(searchQ) ||
              m.glyph.toLowerCase().includes(searchQ) ||
              dexStr === searchNum ||
              dexPad.includes(searchNum) ||
              (m.subRoute ? m.subRoute.toLowerCase().includes(searchQ) : false) ||
              (m.subRouteName ? m.subRouteName.toLowerCase().includes(searchQ) : false);
            if (!hit) continue;
          }

          out.push({
            ...m,
            caught,
            pristine,
          });
        }
        return out;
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

      async upsertTrait(
        traitJson: Partial<PassiveTraitDef> & { id: string; name: string }
      ): Promise<PassiveTraitDef> {
        const normalized = validateAndNormalizeTrait(traitJson);
        contentRegistry.upsertTrait(normalized);
        await saveStore.upsertModTrait(normalized);
        gameRuntime.notifyContentUpdated();
        return normalized;
      },

      async upsertRelic(
        relicJson: Partial<KeycapRelicDef> & { id: string; name: string }
      ): Promise<KeycapRelicDef> {
        const normalized = validateAndNormalizeRelic(relicJson);
        contentRegistry.upsertRelic(normalized);
        await saveStore.upsertModRelic(normalized);
        gameRuntime.notifyContentUpdated();
        return normalized;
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
          parsed.biomeTables !== undefined ||
          parsed.traits !== undefined ||
          parsed.relics !== undefined;
        if (!hasSection) {
          throw new ApiValidationError(
            'ModBundle must include at least one of: wordPacks, monsters, biomeTables, traits, or relics.'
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

        const validatedTraits: PassiveTraitDef[] = [];
        if (parsed.traits !== undefined) {
          if (!Array.isArray(parsed.traits)) {
            throw new ApiValidationError('ModBundle "traits" must be an array.');
          }
          for (const rawTrait of parsed.traits) {
            validatedTraits.push(validateAndNormalizeTrait(rawTrait));
          }
        }

        const validatedRelics: KeycapRelicDef[] = [];
        if (parsed.relics !== undefined) {
          if (!Array.isArray(parsed.relics)) {
            throw new ApiValidationError('ModBundle "relics" must be an array.');
          }
          for (const rawRelic of parsed.relics) {
            validatedRelics.push(validateAndNormalizeRelic(rawRelic));
          }
        }

        const existing = await saveStore.loadMods();
        const mergedMonstersMap = new Map<string, MonsterDefinition>();
        for (const m of existing.monsters) mergedMonstersMap.set(m.id, m);
        for (const m of validatedMonsters) mergedMonstersMap.set(m.id, m);

        const mergedTraitsMap = new Map<string, PassiveTraitDef>();
        for (const t of existing.traits ?? []) mergedTraitsMap.set(t.id, t);
        for (const t of validatedTraits) mergedTraitsMap.set(t.id, t);

        const mergedRelicsMap = new Map<string, KeycapRelicDef>();
        for (const r of existing.relics ?? []) mergedRelicsMap.set(r.id, r);
        for (const r of validatedRelics) mergedRelicsMap.set(r.id, r);

        const merged: ModBundle = {
          version:
            typeof parsed.version === 'number' && Number.isFinite(parsed.version)
              ? parsed.version
              : existing.version || 2,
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
          traits: Array.from(mergedTraitsMap.values()),
          relics: Array.from(mergedRelicsMap.values()),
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

    world: {
      getLivingTileStats(): LivingTileStats {
        const lw =
          typeof window !== 'undefined'
            ? (
                window as unknown as {
                  __glyphkinLivingWorld?: { getStats?: () => LivingTileStats } | null;
                }
              ).__glyphkinLivingWorld
            : null;
        const stats = lw?.getStats?.();
        if (stats) {
          return {
            activeWaterTiles: Number(stats.activeWaterTiles ?? 0),
            activeGrassTiles: Number(stats.activeGrassTiles ?? 0),
            windWavePhase: Number(stats.windWavePhase ?? 0),
            rustleCount: Number(stats.rustleCount ?? 0),
            rippleCount: Number(stats.rippleCount ?? 0),
            waterFramesAdvanced: Number(stats.waterFramesAdvanced ?? 0),
            activeParticles: Number(stats.activeParticles ?? 0),
          };
        }
        return {
          activeWaterTiles: 0,
          activeGrassTiles: 0,
          windWavePhase: 0,
          rustleCount: 0,
          rippleCount: 0,
          waterFramesAdvanced: 0,
          activeParticles: 0,
        };
      },

      getZoneInfo(): ZoneInfoSnapshot {
        const live =
          typeof window !== 'undefined'
            ? (window as unknown as { __glyphkinZoneInfo?: ZoneInfoSnapshot | null }).__glyphkinZoneInfo
            : null;
        const save = gameRuntime.save ?? saveStore.getCachedSave();
        const buffs = save ? ensureSaveEconomy(save).activeBuffs : createDefaultFieldBuffs();
        if (live) {
          return {
            ...live,
            activeBuffs: { ...buffs },
          };
        }
        return {
          mapId: save?.flags?.currentMapId ?? 'HomeRowMeadows',
          biomeId: save?.playerPosition?.biome ?? 'HomeRowMeadows',
          zoneType: 'city',
          zoneName: 'Meadowvale Town',
          safeZone: true,
          buildings: [],
          activeBuffs: { ...buffs },
        };
      },

      async streamSubRoute(subRouteId: SubRouteId): Promise<StreamSubRouteResult> {
        if (typeof subRouteId !== 'string') {
          throw new ApiValidationError('world.streamSubRoute expects a valid SubRouteId string.');
        }
        const normalized = subRouteId.trim().toUpperCase() as SubRouteId;
        if (!(normalized in SUB_ROUTE_BY_ID)) {
          throw new ApiValidationError(
            `Unknown subRouteId "${subRouteId}". Valid IDs: ${Object.keys(SUB_ROUTE_BY_ID).join(', ')}.`
          );
        }

        const activeScenes = gameRuntime.game?.scene?.getScenes(true) ?? [];
        const fallbackScenes = gameRuntime.game?.scene?.getScenes(false) ?? [];
        const scene = activeScenes[0] ?? fallbackScenes[0];

        if (scene) {
          await assetStreamer.ensureSubRouteLoaded(scene, normalized);
        }

        return {
          subRouteId: normalized,
          residentMonsterAtlases: assetStreamer.getResidentMonsterAtlasCount(scene),
          loadedIds: assetStreamer.getLoadedMonsterIds(),
        };
      },
    },

    economy: {
      getBalance(): EconomyState {
        const save = gameRuntime.save ?? saveStore.getCachedSave();
        if (!save) {
          const starter = contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
          const fresh = createNewSave(starter);
          return { ...ensureSaveEconomy(fresh) };
        }
        const eco = ensureSaveEconomy(save);
        return {
          ...eco,
          inventory: { ...eco.inventory },
          unlockedOutfits: [...eco.unlockedOutfits],
          activeBuffs: { ...eco.activeBuffs },
        };
      },

      async buyItem(itemId: string) {
        if (typeof itemId !== 'string' || !itemId.trim()) {
          throw new ApiValidationError('economy.buyItem expects a non-empty itemId string.');
        }
        let save = gameRuntime.save ?? saveStore.getCachedSave() ?? (await saveStore.loadSave());
        if (!save) {
          const starter = contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
          save = createNewSave(starter);
          gameRuntime.setSave(save);
        }
        const res = purchaseStoreItem(save, itemId.trim());
        if (res.ok || res.equippedPresetId) {
          await saveStore.save(save);
          if (res.equippedPresetId && save.playerAppearance) {
            gameRuntime.notifyAppearanceChanged(save.playerAppearance);
          }
        }
        return {
          ok: res.ok,
          reason: res.reason,
          remainingNibs: res.remainingNibs,
          equippedPresetId: res.equippedPresetId,
        };
      },

      async useItem(itemId: string, partyIndex = 0) {
        if (typeof itemId !== 'string' || !itemId.trim()) {
          throw new ApiValidationError('economy.useItem expects a non-empty itemId string.');
        }
        let save = gameRuntime.save ?? saveStore.getCachedSave() ?? (await saveStore.loadSave());
        if (!save) {
          const starter = contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
          save = createNewSave(starter);
          gameRuntime.setSave(save);
        }
        const res = useFieldItem(save, itemId.trim(), partyIndex);
        if (res.ok) {
          await saveStore.save(save);
        }
        return res;
      },
    },

    game: {
      async setPacing(opts: PacingUpdate): Promise<PlayerSettings> {
        if (opts !== undefined && !isPlainObject(opts)) {
          throw new ApiValidationError('game.setPacing expects an options object.');
        }
        const update = (opts ?? {}) as PacingUpdate &
          Partial<Pick<PlayerSettings, 'muted' | 'masterVolume'>>;
        const save = gameRuntime.save ?? saveStore.getCachedSave();
        const current: PlayerSettings = save
          ? save.settings
          : { ...createDefaultSettings(), ...gameRuntime.getSettings() };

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
        if (update.catchMode !== undefined) {
          if (
            update.catchMode !== 'chance' &&
            update.catchMode !== 'relaxed' &&
            update.catchMode !== 'hard'
          ) {
            throw new ApiValidationError('catchMode must be "chance", "relaxed", or "hard".');
          }
          current.catchMode = update.catchMode;
        }
        if (update.keyboardLayout !== undefined) {
          if (
            update.keyboardLayout !== 'qwerty' &&
            update.keyboardLayout !== 'azerty' &&
            update.keyboardLayout !== 'qwertz' &&
            update.keyboardLayout !== 'colemak' &&
            update.keyboardLayout !== 'dvorak'
          ) {
            throw new ApiValidationError(
              'keyboardLayout must be "qwerty", "azerty", "qwertz", "colemak", or "dvorak".'
            );
          }
          current.keyboardLayout = normalizeKeyboardLayout(update.keyboardLayout);
        }
        if (update.fingerGuideHints !== undefined) {
          if (typeof update.fingerGuideHints !== 'boolean') {
            throw new ApiValidationError('fingerGuideHints must be a boolean.');
          }
          current.fingerGuideHints = update.fingerGuideHints;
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

    run: {
      async startCustomExpedition(opts?: CustomExpeditionRequest): Promise<RunSnapshot> {
        const validated = validateCustomExpeditionOptions(opts);
        let save = gameRuntime.save ?? saveStore.getCachedSave() ?? (await saveStore.loadSave());

        const chosenStarterIds =
          validated.starterIds ??
          (save?.party?.length
            ? save.party.slice(0, 3).map((m) => m.monsterId)
            : ['gk_001', 'gk_004', 'gk_007']);

        const starterDefs = chosenStarterIds
          .map((id) => contentRegistry.getMonster(id))
          .filter((def): def is MonsterDefinition => Boolean(def));
        if (starterDefs.length === 0) {
          const fallback = contentRegistry.getMonster('gk_001');
          if (!fallback) {
            throw new ApiValidationError('No valid starter monsters found in ContentRegistry.');
          }
          starterDefs.push(fallback);
        }

        const scribeClass: ScribeClassId =
          validated.scribeClass ?? save?.activeScribeClass ?? 'ember_cantor';

        if (!save) {
          save = createNewSave(starterDefs[0], {
            scribeClass,
            extraStarters: starterDefs.slice(1),
          });
          gameRuntime.setSave(save);
        }

        const firstSubRoute = validated.subRoutes?.[0];
        const effectiveWordPackId =
          validated.customWordPackId ??
          (firstSubRoute && contentRegistry.getWordPack(SUB_ROUTE_BY_ID[firstSubRoute].wordPackId)
            ? SUB_ROUTE_BY_ID[firstSubRoute].wordPackId
            : undefined);

        const normalizedOpts: CustomExpeditionRequest = {
          seed: validated.seed,
          acts: validated.acts,
          ...(validated.subRoutes ? { subRoutes: validated.subRoutes } : {}),
          scribeClass,
          starterIds: starterDefs.map((d) => d.id),
          ...(effectiveWordPackId ? { customWordPackId: effectiveWordPackId } : {}),
          forcedRelics: validated.forcedRelics,
        };

        let snapshot: RunSnapshot;
        if (!validated.subRoutes && gameRuntime.hasCustomExpeditionHandler()) {
          const delegated = await gameRuntime.invokeCustomExpeditionHandler(normalizedOpts, save);
          if (delegated) {
            snapshot = delegated;
          } else {
            snapshot = buildCustomRunSnapshot(normalizedOpts, starterDefs, scribeClass);
          }
        } else {
          snapshot = buildCustomRunSnapshot(normalizedOpts, starterDefs, scribeClass);
        }

        save.activeRunSnapshot = snapshot;
        save.activeScribeClass = snapshot.scribeClass;
        save.party = snapshot.squad.map((m) => ({ ...m }));
        save.playerPosition.biome = snapshot.actMap.biomeId;

        gameRuntime.setSave(save);
        await saveStore.save(save);

        // Transition live Phaser game straight to TrailMapScene if running
        if (gameRuntime.game) {
          gameRuntime.launchScene('TrailMapScene', { runSnapshot: snapshot });
        }

        return snapshot;
      },
    },

    player: {
      async setAppearance(opts: {
        style?: TrainerGenderStyle;
        presetId?: string;
        playerName?: string;
      }): Promise<PlayerAppearanceState> {
        if (!isPlainObject(opts)) {
          throw new ApiValidationError('player.setAppearance expects an options object.');
        }
        if (opts.style !== undefined && opts.style !== 'boy' && opts.style !== 'girl') {
          throw new ApiValidationError('style must be "boy" or "girl".');
        }
        let resolvedPresetId = opts.presetId;
        let resolvedStyle = opts.style;
        if (resolvedPresetId !== undefined) {
          const found = contentRegistry.getCharacter(resolvedPresetId);
          if (!found || found.role !== 'player_preset') {
            throw new ApiValidationError(`Unknown playable trainer preset "${resolvedPresetId}".`);
          }
          resolvedStyle = resolvedStyle ?? found.style ?? 'boy';
        } else if (resolvedStyle) {
          const byStyle = contentRegistry.getPlayableTrainersByStyle(resolvedStyle);
          resolvedPresetId = byStyle[0]?.id;
        }

        let save = gameRuntime.save ?? saveStore.getCachedSave() ?? (await saveStore.loadSave());
        if (!save) {
          const starter = contentRegistry.getMonster('gk_001') ?? contentRegistry.listMonsters()[0];
          save = createNewSave(starter);
          gameRuntime.setSave(save);
        }
        const updated = saveStore.setPlayerAppearance(save, {
          ...(resolvedStyle ? { style: resolvedStyle } : {}),
          ...(resolvedPresetId ? { presetId: resolvedPresetId } : {}),
          ...(typeof opts.playerName === 'string' ? { playerName: opts.playerName } : {}),
        });
        await saveStore.save(save);
        gameRuntime.notifyAppearanceChanged(updated);
        return { ...updated };
      },
    },
  };
}

function buildCustomRunSnapshot(
  opts: CustomExpeditionRequest,
  starterDefs: MonsterDefinition[],
  scribeClass: ScribeClassId
): RunSnapshot {
  const seed = opts.seed ?? (Date.now() >>> 0);
  const firstSubRoute = opts.subRoutes?.[0]?.toUpperCase() as SubRouteId | undefined;
  const resolvedRoute = firstSubRoute && firstSubRoute in SUB_ROUTE_BY_ID ? SUB_ROUTE_BY_ID[firstSubRoute] : undefined;
  const targetActs = opts.acts?.length
    ? [...opts.acts]
    : resolvedRoute
      ? [resolvedRoute.actIndex]
      : [1, 2, 3, 4, 5, 6];
  const firstAct = resolvedRoute?.actIndex ?? targetActs[0];
  const biome = getBiomeByActIndex(firstAct);
  const startLevel = Math.max(5, resolvedRoute?.levelBand?.[0] ?? biome.levelBand[0]);
  const actMap = buildDeterministicActTrailMap(firstAct, seed, resolvedRoute?.id);
  const classDef = contentRegistry.getScribeClass(scribeClass);

  const squad: PartyMonster[] = starterDefs.slice(0, 3).map((def) =>
    createPartyMonster(def, startLevel, {
      pristineBond: false,
      caughtBiome: biome.id,
    })
  );

  const now = Date.now();
  return {
    runId: `run_mcp_${seed.toString(36)}_${firstAct}`,
    seed,
    mode: 'custom_mcp',
    scribeClass,
    currentActIndex: firstAct,
    targetActs,
    actMap,
    squad,
    relicIds: [...(opts.forcedRelics ?? [])],
    inkDrops: 45,
    inkShardsEarned: 0,
    soulPrisms: 3,
    activeAetherBonus: { ...(classDef?.startingAether ?? {}) },
    nodesCleared: 0,
    battlesWon: 0,
    staggersTriggered: 0,
    parriesLanded: 0,
    rerollsRemaining: 2,
    ...(opts.customWordPackId ? { customWordPackId: opts.customWordPackId } : {}),
    startedAt: now,
    updatedAt: now,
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

      case 'content.queryLexidex': {
        const filter =
          params === undefined
            ? undefined
            : extractSingleParam<LexidexQueryFilter>(params, 'filter');
        result = api.content.queryLexidex(filter);
        break;
      }

      case 'world.getLivingTileStats':
        result = api.world.getLivingTileStats();
        break;

      case 'world.getZoneInfo':
        result = api.world.getZoneInfo();
        break;

      case 'economy.getBalance':
        result = api.economy.getBalance();
        break;

      case 'economy.buyItem': {
        const itemId = extractSingleParam<string>(params, 'itemId', 'id');
        result = await api.economy.buyItem(itemId);
        break;
      }

      case 'economy.useItem': {
        let itemId: string;
        let partyIndex = 0;
        if (Array.isArray(params)) {
          itemId = params[0] as string;
          partyIndex = typeof params[1] === 'number' ? params[1] : 0;
        } else if (isPlainObject(params)) {
          itemId = (params.itemId ?? params.id) as string;
          partyIndex = typeof params.partyIndex === 'number' ? params.partyIndex : 0;
        } else {
          itemId = params as string;
        }
        result = await api.economy.useItem(itemId, partyIndex);
        break;
      }

      case 'world.streamSubRoute': {
        const subRouteId = extractSingleParam<SubRouteId>(params, 'subRouteId', 'subRoute');
        result = await api.world.streamSubRoute(subRouteId);
        break;
      }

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

      case 'content.upsertTrait': {
        const trait = extractSingleParam<Partial<PassiveTraitDef> & { id: string; name: string }>(
          params,
          'traitJson',
          'trait'
        );
        result = await api.content.upsertTrait(trait);
        break;
      }

      case 'content.upsertRelic': {
        const relic = extractSingleParam<Partial<KeycapRelicDef> & { id: string; name: string }>(
          params,
          'relicJson',
          'relic'
        );
        result = await api.content.upsertRelic(relic);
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

      case 'run.startCustomExpedition': {
        const opts =
          params === undefined
            ? undefined
            : extractSingleParam<CustomExpeditionRequest>(params, 'opts', 'options');
        result = await api.run.startCustomExpedition(opts);
        break;
      }

      case 'player.setAppearance': {
        const opts = extractSingleParam<{
          style?: TrainerGenderStyle;
          presetId?: string;
          playerName?: string;
        }>(params, 'opts', 'appearance');
        result = await api.player.setAppearance(opts ?? {});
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
