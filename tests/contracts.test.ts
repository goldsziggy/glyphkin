import 'fake-indexeddb/auto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { BIOME_ORDER } from '../src/data/biomes';
import { contentRegistry } from '../src/data/registry';
import {
  STORE_CATALOG,
  computeBattleNibsPayout,
  ensureSaveEconomy,
  getEquippedCharmModifiers,
  purchaseStoreItem,
  useFieldItem,
} from '../src/economy/economyEngine';
import { computeBattleGrade, getElementMultiplier } from '../src/combat/formulas';
import { WordPuller } from '../src/combat/wordPuller';
import {
  KEYBOARD_LAYOUTS,
  KEYBOARD_LAYOUT_ORDER,
  getFingerGuideForChar,
  getLayoutAdaptedPool,
  normalizeKeyboardLayout,
} from '../src/combat/keyboardLayout';
import {
  BIOME_GRAND_VERSES,
  createGrandVerseState,
  getGrandVerseProgress,
  matchesGrandVerseChar,
  requiresShiftForChar,
} from '../src/combat/grandVerse';
import { STORY_BEATS, getRivalStarterId, getRivalStarterName } from '../src/story/storyData';
import {
  WORLD_REGIONS,
  getNextMythicalId,
  getOverworldMapConfig,
  getRegionUnlockRequirement,
  isRegionUnlocked,
  pickHiddenTallGrassEncounter,
} from '../src/world/worldRegions';
import {
  SPEAKER_VOICE_MAP,
  VOICE_ACTORS,
  getStoryLineVoClip,
  getTrainerQuoteVoClip,
  resolveVoiceActorForSpeaker,
} from '../src/audio/voiceManifest';
import { getDesktopPlatformInfo, isDesktopRuntime } from '../src/platform/desktopBridge';
import {
  createDefaultSettings,
  createNewSave,
  createPartyMonster,
  saveStore,
} from '../src/storage/saveStore';
import {
  DEFAULT_DIFFICULTY_PRESET,
  DIFFICULTY_PRESETS,
  DIFFICULTY_PRESET_ORDER,
  applyDifficultyPreset,
  detectDifficultyPreset,
  hasCustomPersonalPreferences,
} from '../src/storage/difficultyPresets';
import { gameRuntime } from '../src/gameState';
import { createGlyphkinApi } from '../src/api/glyphkinApi';
import { buildDojoDrillWords } from '../src/ui/DojoDrillModal';
import {
  filterAndSortReserveBox,
  getLearnableMovesForMonster,
  getUnclaimedMilestoneTraitLevels,
  markMilestoneTraitClaimed,
} from '../src/ui/MoveLoadoutModal';
import {
  formatRunReceiptText,
  getDailyChallengeDateKey,
  getDailyChallengeLoadout,
} from '../src/ui/RunReceiptCard';
import { createExpeditionRun, finalizeExpeditionRun } from '../src/roguelike/runManager';
import {
  ENCOUNTER_TUNING,
  ROAMING_TUNING,
  canRoamerAggroPlayer,
  computeTallGrassEncounterChance,
  createWildGrassStepTracker,
  getRoadCorridorPoints,
  getWildEncounterCellCount,
  isPointInWildEncounterZone,
  isPointOnSafeRoadCorridor,
  tickWildGrassEncounter,
} from '../src/world/encounterEngine';
import {
  evaluateMonsterAbility,
  evaluateSignatureSkillBonus,
  explainMoveFlags,
  getMoveDisplayName,
} from '../src/combat/abilityEngine';
import { MOVE_VFX_RECIPES } from '../src/combat/attackVfx';

const ROOT = path.resolve(__dirname, '..');

describe('Cross-Table Content & Store Catalog Contracts (P3)', () => {
  it('resolves every store move_sticker and trainer_outfit targetId against live registries', () => {
    const stickerItems = STORE_CATALOG.filter((i) => i.effectType === 'move_sticker');
    expect(stickerItems.length).toBeGreaterThanOrEqual(3);
    for (const item of stickerItems) {
      expect(item.targetId, `${item.id} missing targetId`).toBeTruthy();
      const sticker = contentRegistry.getSticker(item.targetId!);
      expect(sticker, `${item.id} -> ${item.targetId} missing in stickers.json`).toBeDefined();
    }

    const outfitItems = STORE_CATALOG.filter((i) => i.effectType === 'trainer_outfit');
    expect(outfitItems.length).toBeGreaterThan(0);
    for (const item of outfitItems) {
      expect(item.targetId, `${item.id} missing targetId`).toBeTruthy();
      const ch = contentRegistry.getCharacter(item.targetId!);
      expect(ch, `${item.id} -> ${item.targetId} missing in characters.json`).toBeDefined();
    }
  });

  it('resolves all 560 monsters moves, pristineTrait, and evolution targets without broken foreign keys', () => {
    const monsters = contentRegistry.listMonsters();
    expect(monsters.length).toBe(560);

    for (const mon of monsters) {
      expect(mon.moves.length, `${mon.id} has no moves`).toBeGreaterThan(0);
      for (const mid of mon.moves) {
        expect(contentRegistry.getMove(mid), `${mon.id} move ${mid} missing`).toBeDefined();
      }
      if (mon.pristineTrait) {
        expect(
          contentRegistry.getTrait(mon.pristineTrait),
          `${mon.id} pristineTrait ${mon.pristineTrait} missing`
        ).toBeDefined();
      }
      if (mon.evolution) {
        expect(
          contentRegistry.getMonster(mon.evolution.evolvesTo),
          `${mon.id} evolvesTo ${mon.evolution.evolvesTo} missing`
        ).toBeDefined();
      }
      for (const split of mon.evolutionSplits ?? []) {
        expect(
          contentRegistry.getMonster(split.evolvesTo),
          `${mon.id} split evolvesTo ${split.evolvesTo} missing`
        ).toBeDefined();
      }
    }
  });

  it('enforces 10 unique Scribe Master names across trainers.json, worldRegions, and manual.json', () => {
    const bosses = contentRegistry.listTrainers().filter((t) => t.rank === 'scribe_boss');
    expect(bosses.length).toBe(10);
    const bossNames = bosses.map((b) => b.name);
    expect(new Set(bossNames).size).toBe(10);
    expect(bossNames).toContain('Dame Valeria');
    expect(bossNames).toContain('Grand Illuminator Aurelia');

    const regionMasterNames = BIOME_ORDER.map((b) => WORLD_REGIONS[b].gymMaster.name);
    expect(new Set(regionMasterNames).size).toBe(10);

    const manualRaw = fs.readFileSync(path.join(ROOT, 'public', 'manual.json'), 'utf8');
    expect(manualRaw).not.toContain('360-Slot');
    const manual = JSON.parse(manualRaw) as {
      scribeMasters: Array<{ act: number; master: string }>;
    };
    expect(manual.scribeMasters.length).toBe(10);
    const manualMasters = manual.scribeMasters.map((m) => m.master);
    expect(new Set(manualMasters).size).toBe(10);
    expect(manualMasters[3]).toBe('Dame Valeria');
    expect(manualMasters[9]).toBe('Grand Illuminator Aurelia');
  });
});

describe('P0 Economy, Stickers, Keycap Charms & Duplicate-Catch Stipend', () => {
  it('purchases and embosses Town Store Move Stickers onto party moves cleanly', () => {
    const starter = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(starter);
    const eco = ensureSaveEconomy(save);
    eco.copperNibs = 500;

    // First purchase auto-embosses onto lead Slot 1
    const res1 = purchaseStoreItem(save, 'mod_sticker_ember');
    expect(res1.ok).toBe(true);
    const slot0Move = save.party[0].moves[0];
    expect(save.party[0].stickerByMoveId?.[slot0Move]).toBe('stk_ember_foil');

    // Second purchase while Slot 1 already has a sticker goes into inventory and can be embossed via useFieldItem
    const res2 = purchaseStoreItem(save, 'mod_sticker_tide');
    expect(res2.ok).toBe(true);
    expect(eco.inventory.mod_sticker_tide).toBe(1);

    const useRes = useFieldItem(save, 'mod_sticker_tide', 0);
    expect(useRes.ok).toBe(true);
    const slot1Move = save.party[0].moves[1];
    expect(save.party[0].stickerByMoveId?.[slot1Move]).toBe('stk_clean_gold');
    expect(eco.inventory.mod_sticker_tide).toBeUndefined();
  });

  it('activates all 3 Keycap Charms and cleans up 0-count buff items', () => {
    const starter = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(starter);
    const eco = ensureSaveEconomy(save);
    eco.copperNibs = 1000;

    // Brass F & J Charm: +10% Nibs & +5% Flow per cast
    const baseReward = computeBattleNibsPayout({
      enemyLevel: 10,
      actIndex: 2,
      accuracyPct: 96,
      maxCleanStreak: 8,
    });

    expect(purchaseStoreItem(save, 'charm_brass_fj').ok).toBe(true);
    const brassMods = getEquippedCharmModifiers(eco.equippedCharmId);
    expect(brassMods.nibsMult).toBeCloseTo(1.1);
    expect(brassMods.flowBonusPerCast).toBe(5);

    const boostedReward = computeBattleNibsPayout({
      enemyLevel: 10,
      actIndex: 2,
      accuracyPct: 96,
      maxCleanStreak: 8,
      equippedCharmId: eco.equippedCharmId,
    });
    expect(boostedReward.totalNibs).toBeGreaterThan(baseReward.totalNibs);

    // Canopy Feather Charm: +0.10 speed multiplier cap
    expect(purchaseStoreItem(save, 'charm_canopy_feather').ok).toBe(true);
    expect(getEquippedCharmModifiers(eco.equippedCharmId).speedMultCapBonus).toBeCloseTo(0.1);

    // Foundry Gear Charm: +0.5s parry window
    expect(purchaseStoreItem(save, 'charm_foundry_gear').ok).toBe(true);
    expect(getEquippedCharmModifiers(eco.equippedCharmId).parryWindowBonusSec).toBeCloseTo(0.5);

    // Compass Quill buff primes activeBuffs and deletes 0-quantity inventory key
    expect(purchaseStoreItem(save, 'item_compass_quill').ok).toBe(true);
    expect(eco.inventory.item_compass_quill).toBe(1);
    const quillUse = useFieldItem(save, 'item_compass_quill');
    expect(quillUse.ok).toBe(true);
    expect(eco.activeBuffs.compassQuillCharges).toBe(1);
    expect('item_compass_quill' in eco.inventory).toBe(false);
  });

  it('awards +20 Lexidex Discovery Stipend only on first-time species discovery', () => {
    const firstCatch = computeBattleNibsPayout({
      enemyLevel: 5,
      actIndex: 1,
      accuracyPct: 92,
      maxCleanStreak: 4,
      newSpeciesCaught: true,
    });
    const duplicateCatch = computeBattleNibsPayout({
      enemyLevel: 5,
      actIndex: 1,
      accuracyPct: 92,
      maxCleanStreak: 4,
      newSpeciesCaught: false,
    });
    expect(firstCatch.lexidexStipend).toBe(20);
    expect(duplicateCatch.lexidexStipend).toBe(0);
    expect(firstCatch.totalNibs - duplicateCatch.totalNibs).toBe(20);
  });
});

describe('Option B Mode-Split Grading & Shortcuts-Only WordPuller', () => {
  it('allows Story Campaign (aetherMode: false) to earn S+ without Staggers or Synergies', () => {
    const campaignGrade = computeBattleGrade({
      outcome: 'won',
      accuracyPct: 99,
      totalTypos: 0,
      avgWpm: 44,
      baselineWpm: 28,
      parriesLanded: 1,
      staggersTriggered: 0,
      synergiesCast: 0,
      aetherMode: false,
    });
    expect(campaignGrade).toBe('S+');

    const rogueliteGrade = computeBattleGrade({
      outcome: 'won',
      accuracyPct: 99,
      totalTypos: 0,
      avgWpm: 44,
      baselineWpm: 28,
      parriesLanded: 1,
      staggersTriggered: 1,
      synergiesCast: 1,
      aetherMode: true,
    });
    expect(rogueliteGrade).toBe('S+');
  });

  it('restores S-initial and I-initial words to combat move cards when only C is reserved for CATCH', () => {
    const puller = new WordPuller();
    const seenInitials = new Set<string>();
    let seed = 17;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 120; i++) {
      const wHome = puller.pullWord({
        packIds: ['home_row'],
        bucket: 'short',
        activeFirstLetters: new Set(),
        reserveCaptureKey: true,
        rng,
      });
      const wTop = puller.pullWord({
        packIds: ['top_row'],
        bucket: 'short',
        activeFirstLetters: new Set(),
        reserveCaptureKey: true,
        rng,
      });
      seenInitials.add(wHome[0].toLowerCase());
      seenInitials.add(wTop[0].toLowerCase());
    }

    expect(seenInitials.has('s')).toBe(true);
    expect(seenInitials.has('i')).toBe(true);
    expect(seenInitials.has('c')).toBe(false);
  });
});

describe('P1 5-Starter Rival Counter Table, Archipelago API & Glyph Incense', () => {
  it('assigns Rival Rook distinct counter lines for all 5 starters and Stage-3 split evolutions', () => {
    const starters = ['gk_001', 'gk_004', 'gk_007', 'gk_121', 'gk_124'] as const;
    for (const starterId of starters) {
      const playerDef = contentRegistry.getMonster(starterId)!;
      for (const stage of [1, 2, 3] as const) {
        const rivalId = getRivalStarterId(starterId, stage);
        const rivalDef = contentRegistry.getMonster(rivalId)!;
        expect(rivalDef, `Missing rival monster ${rivalId}`).toBeDefined();
        expect(rivalDef.element).not.toBe(playerDef.element);
        if (starterId !== 'gk_004') {
          // Ashkit, Pebblin, Fusekit (Volt), and Jinxling (Gloom) all face 1.5x super-effective counters;
          // Flaskit (gk_004 -> gk_007 Pebblin) preserves the classic Ember/Tide/Terra starter triangle.
          expect(getElementMultiplier(rivalDef.element, playerDef.element)).toBe(1.5);
        }
      }
      expect(getRivalStarterName(starterId, 1).length).toBeGreaterThan(2);
    }

    // Fusekit (Volt) + Stage-3 split gk_130 -> Pebblin line (Terra 1.5x vs Volt)
    expect(getRivalStarterId('gk_121', 1)).toBe('gk_007');
    expect(getRivalStarterId('gk_121', 3)).toBe('gk_009');
    expect(getRivalStarterId('gk_130', 3)).toBe('gk_009');
    // Jinxling (Gloom) + Stage-3 split gk_131 -> Fusekit line (Volt 1.5x vs Gloom)
    expect(getRivalStarterId('gk_124', 1)).toBe('gk_121');
    expect(getRivalStarterId('gk_124', 3)).toBe('gk_123');
    expect(getRivalStarterId('gk_131', 3)).toBe('gk_123');
  });

  it('accepts all 4 Archipelago biomes and 5 keyboard layouts in GlyphkinAPI', async () => {
    const starter = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(starter);
    gameRuntime.setSave(save);
    const api = createGlyphkinApi();

    for (const biome of [
      'CoralScriptReef',
      'AmberglassDunes',
      'VerdantScriptorium',
      'PrismaticSpire',
    ] as const) {
      const entries = api.content.queryLexidex({ region: biome });
      expect(entries.length).toBeGreaterThan(0);
    }

    const updatedSettings = await api.game.setPacing({
      keyboardLayout: 'dvorak',
      fingerGuideHints: false,
    });
    expect(updatedSettings.keyboardLayout).toBe('dvorak');
    expect(updatedSettings.fingerGuideHints).toBe(false);
    expect(save.settings.keyboardLayout).toBe('dvorak');
    expect(save.settings.fingerGuideHints).toBe(false);
  });

  it('biases hidden tall-grass encounters toward Stage-2+ species when Glyph Incense is active', () => {
    const starter = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(starter);
    const spawns = contentRegistry.getBiomeSpawns('HomeRowMeadows');

    const pick = pickHiddenTallGrassEncounter(
      'Route1_WhisperingPath',
      spawns,
      save,
      [],
      () => 0.25,
      {
        incenseActive: true,
        resolveMonster: (id) => contentRegistry.getMonster(id),
      }
    );
    expect(pick).not.toBeNull();
    const pickedDef = contentRegistry.getMonster(pick!.monsterId)!;
    expect(pickedDef.stage).toBeGreaterThanOrEqual(2);
  });
});

describe('P2 Keyboard Layouts, Grand Verse Clash, Dojo Drills, Loadouts & Daily Receipts', () => {
  it('adapts home-row word pools across QWERTY, AZERTY, QWERTZ, Colemak, and Dvorak & computes finger guides', () => {
    expect(KEYBOARD_LAYOUT_ORDER).toEqual(['qwerty', 'azerty', 'qwertz', 'colemak', 'dvorak']);
    expect(normalizeKeyboardLayout('unknown')).toBe('qwerty');
    expect(normalizeKeyboardLayout('colemak')).toBe('colemak');

    for (const lid of KEYBOARD_LAYOUT_ORDER) {
      const pool = getLayoutAdaptedPool(['home_row'], ['sad', 'dad', 'flask', 'ash'], lid);
      expect(pool.length).toBeGreaterThan(0);
      expect(KEYBOARD_LAYOUTS[lid].homeRow.length).toBe(10);
      expect(KEYBOARD_LAYOUTS[lid].homeRowStarterWords.length).toBeGreaterThanOrEqual(15);
    }

    // AZERTY home row uses Q S D F G H J K L M (no 'a' on home row)
    const azertyHome = getLayoutAdaptedPool(['home_row'], ['sad', 'dad', 'ash'], 'azerty');
    expect(azertyHome.some((w) => w.includes('m') || w.includes('i') || !w.includes('a'))).toBe(
      true
    );

    const guideLower = getFingerGuideForChar('f', 'qwerty');
    expect(guideLower.fingerLabel).toContain('Left Index');
    expect(guideLower.shiftHint).toBeUndefined();

    const guideUpper = getFingerGuideForChar('F', 'qwerty');
    expect(guideUpper.shiftHint).toContain('Right Shift');

    const guideSpace = getFingerGuideForChar(' ', 'dvorak');
    expect(guideSpace.fingerLabel).toBe('Thumb');
  });

  it('creates multi-word Grand Verse Clashes for all 10 Scribe Master biomes with spacebar & Shift matching', () => {
    for (const biome of BIOME_ORDER) {
      expect(BIOME_GRAND_VERSES[biome].length).toBeGreaterThanOrEqual(2);
      const verse = createGrandVerseState({
        biomeId: biome,
        bossSlotIndex: 0,
        bossName: WORLD_REGIONS[biome].gymMaster.name,
        rollingWpm: 30,
        rng: () => 0,
      });
      expect(verse.phrase).toContain(' ');
      expect(verse.durationMs).toBeGreaterThanOrEqual(6500);
      expect(verse.durationMs).toBeLessThanOrEqual(13000);
    }

    expect(matchesGrandVerseChar(' ', ' ')).toBe(true);
    expect(matchesGrandVerseChar('t', 'T')).toBe(false);
    expect(matchesGrandVerseChar('T', 'T')).toBe(true);
    expect(matchesGrandVerseChar('T', 't')).toBe(true);

    // Full-sentence progress tracking for cinematic overlay (word index, Space & Shift cues)
    const startProg = getGrandVerseProgress('Crown Shift Valor!', 0);
    expect(startProg.totalWords).toBe(3);
    expect(startProg.currentWordIndex).toBe(0);
    expect(startProg.nextChar).toBe('C');
    expect(startProg.needsShift).toBe(true);
    expect(startProg.needsSpace).toBe(false);

    const spaceProg = getGrandVerseProgress('Crown Shift Valor!', 5);
    expect(spaceProg.needsSpace).toBe(true);
    expect(spaceProg.needsShift).toBe(false);

    const secondWordProg = getGrandVerseProgress('Crown Shift Valor!', 6);
    expect(secondWordProg.currentWordIndex).toBe(1);
    expect(secondWordProg.nextChar).toBe('S');
    expect(secondWordProg.needsShift).toBe(true);

    expect(requiresShiftForChar('!')).toBe(true);
    expect(requiresShiftForChar('#')).toBe(true);
    expect(requiresShiftForChar('a')).toBe(false);
    expect(requiresShiftForChar(' ')).toBe(false);
  });

  it('builds weak-key weighted Dojo drills, unlocks Lv.15/30 milestone traits, filters Box & formats Daily Receipts', () => {
    const starter = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(starter);
    save.stats.weakKeys = { k: 0.85, l: 0.75 };
    save.settings.keyboardLayout = 'colemak';

    const drillWords = buildDojoDrillWords(save, 'HomeRowMeadows', 6);
    expect(drillWords.length).toBe(6);

    // Campaign milestone traits at Lv. 15 and Lv. 30
    const lead = save.party[0];
    lead.level = 16;
    expect(getUnclaimedMilestoneTraitLevels(lead)).toEqual([15]);
    markMilestoneTraitClaimed(lead, 15);
    lead.traitIds = [...(lead.traitIds ?? []), contentRegistry.listTraits()[0].id];
    expect(getUnclaimedMilestoneTraitLevels(lead)).toEqual([]);
    lead.level = 30;
    expect(getUnclaimedMilestoneTraitLevels(lead)).toEqual([30]);

    // Compatible learnable moves for monster
    const learnable = getLearnableMovesForMonster(lead);
    expect(learnable.length).toBeGreaterThan(starter.moves.length);

    // Reserve Box filter & sort
    const tideMon = createPartyMonster(contentRegistry.getMonster('gk_004')!, 12, {
      pristineBond: true,
    });
    const terraMon = createPartyMonster(contentRegistry.getMonster('gk_007')!, 6);
    save.box.push(terraMon, tideMon);

    const pristineTideOnly = filterAndSortReserveBox(save.box, save, {
      query: '',
      element: 'Tide',
      status: 'pristine',
      sort: 'level',
    });
    expect(pristineTideOnly.length).toBe(1);
    expect(pristineTideOnly[0].mon.monsterId).toBe('gk_004');
    expect(pristineTideOnly[0].boxIndex).toBe(1);

    // Daily Seeded Challenge & Run Receipt formatting
    const fixedDate = new Date('2026-12-25T12:00:00Z');
    expect(getDailyChallengeDateKey(fixedDate)).toBe('2026-12-25');
    const daily = getDailyChallengeLoadout(fixedDate);
    expect(['gk_001', 'gk_004', 'gk_007', 'gk_121', 'gk_124']).toContain(daily.starterId);

    const run = createExpeditionRun(save, {
      mode: 'daily_seeded',
      seed: daily.seed,
      scribeClass: daily.scribeClass,
      starterIds: [daily.starterId],
    });
    run.battlesWon = 5;
    run.nodesCleared = 6;
    const summary = finalizeExpeditionRun(save, run, true);
    const receipt = formatRunReceiptText(summary, {
      seed: daily.seed,
      scribeClass: daily.className,
      squadIds: [daily.starterId],
      relicCount: 2,
    });
    expect(receipt).toContain('EXPEDITION VICTORY');
    expect(receipt).toContain('2 Relics');
  });

  it('enforces scaled Archipelago story coords, sequential Archipelago gates, continuity fixes, Prismatic Altar biome, voice casting & safe desktop bridge fallback', async () => {
    // 1) Chapters 7, 9, 10 ambushes must lie on the 2400x1350 road corridors
    const ch7 = STORY_BEATS.find((b) => b.id === 'ch7_proofreader_lagoon')!;
    const ch9 = STORY_BEATS.find((b) => b.id === 'ch9_proofreader_terraces')!;
    const ch10 = STORY_BEATS.find((b) => b.id === 'ch10_zenith_showdown')!;
    expect(ch7.triggerPos).toEqual({ x: 1260, y: 750 });
    expect(ch9.triggerPos).toEqual({ x: 1200, y: 705 });
    expect(ch10.triggerPos).toEqual({ x: 1200, y: 690 });

    // 2) Archipelago progression gates prevent sequence-breaking to final boss
    expect(getRegionUnlockRequirement('CoralScriptReef')).toBe(6);
    expect(WORLD_REGIONS.CoralScriptReef.gymDoor?.requiredSeals).toBe(6);
    expect(WORLD_REGIONS.AmberglassDunes.gymDoor?.requiredSeals).toBe(7);
    expect(WORLD_REGIONS.VerdantScriptorium.gymDoor?.requiredSeals).toBe(8);
    expect(WORLD_REGIONS.PrismaticSpire.gymDoor?.requiredSeals).toBe(9);
    expect(
      getOverworldMapConfig('Route7B_KelpAtoll').routeExits.find((e) => e.targetMapId === 'AmberglassDunes')
        ?.requiredSeals
    ).toBe(7);
    expect(
      getOverworldMapConfig('Route8B_MirageBasin').routeExits.find((e) => e.targetMapId === 'VerdantScriptorium')
        ?.requiredSeals
    ).toBe(8);
    expect(
      getOverworldMapConfig('Route9B_BambooHollow').routeExits.find((e) => e.targetMapId === 'Route10_RainbowCauseway')
        ?.requiredSeals
    ).toBe(9);

    const starter = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(starter);
    expect(isRegionUnlocked(save, 'CoralScriptReef')).toBe(false);
    save.flags.biomeSeals = {
      HomeRowMeadows: true,
      CanopyReach: true,
      SunkenCaverns: true,
      TwinPeakCitadel: true,
      ClockworkFoundry: true,
      InkwellAbyss: true,
    };
    expect(isRegionUnlocked(save, 'CoralScriptReef')).toBe(true);
    expect(isRegionUnlocked(save, 'AmberglassDunes')).toBe(false);
    save.flags.biomeSeals.CoralScriptReef = true;
    expect(isRegionUnlocked(save, 'AmberglassDunes')).toBe(true);

    // 3) Prismatic Spire Mythical Altar resolves Archipelago evolving Mythicals (#557 / #559)
    const spireMythic = getNextMythicalId(save, 0, 'PrismaticSpire');
    expect(['gk_557', 'gk_559']).toContain(spireMythic.monsterId);
    expect(spireMythic.totalCount).toBe(2);

    // 4) Zero legacy monster-as-Gym-Master names or stale 360 count in story/region text
    const allStoryText = STORY_BEATS.flatMap((b) => [
      b.objectiveText,
      ...b.dialogue.map((l) => l.text),
      ...(b.battle?.victoryDialogue?.map((l) => l.text) ?? []),
    ]).join(' ');
    expect(allStoryText).not.toMatch(/Scribe Master Vanegriff|Scribe Master Jackwyrm|Scribe Master Clocktitan|Grand Master Inkraken|Geode Outpost|Gearworks Town|Astral Sanctum/i);
    expect(WORLD_REGIONS.InkwellAbyss.gymMaster.victoryLine).toContain('560 Glyphkin');
    expect(WORLD_REGIONS.InkwellAbyss.npcs.some((n) => n.name === 'Archscribe Nyx')).toBe(false);

    // 5) Character voice casting covers all story speakers & bosses cleanly
    for (const beat of STORY_BEATS) {
      for (const line of [...beat.dialogue, ...(beat.battle?.victoryDialogue ?? [])]) {
        const actor = resolveVoiceActorForSpeaker(line.speaker);
        expect(actor.voiceId.length).toBeGreaterThan(8);
        expect(SPEAKER_VOICE_MAP[line.speaker]).toBeDefined();
      }
    }
    expect(Object.keys(VOICE_ACTORS).length).toBeGreaterThanOrEqual(20);
    expect(getStoryLineVoClip('ch1_prof_quill_intro', 'dialogue', 0)).toBe('story_ch1_prof_quill_intro_d1');
    expect(getTrainerQuoteVoClip('boss_meadows', 'intro')).toBe('trn_boss_meadows_intro');

    // Verify all 266 mastered ElevenLabs .ogg narration files exist and are non-empty on disk
    const voDir = path.resolve(__dirname, '../public/assets/audio/vo');
    const voFiles = fs.readdirSync(voDir).filter((f) => f.endsWith('.ogg'));
    expect(voFiles.length).toBeGreaterThanOrEqual(266);
    for (const p of ['manual_p1', 'manual_p2', 'manual_p3', 'manual_p4']) {
      expect(fs.statSync(path.join(voDir, `${p}.ogg`)).size).toBeGreaterThan(2000);
    }
    for (const beat of STORY_BEATS) {
      beat.dialogue.forEach((_, idx) => {
        const fp = path.join(voDir, `${getStoryLineVoClip(beat.id, 'dialogue', idx)}.ogg`);
        expect(fs.existsSync(fp), `Missing story VO ${fp}`).toBe(true);
        expect(fs.statSync(fp).size).toBeGreaterThan(1000);
      });
      beat.battle?.victoryDialogue?.forEach((_, idx) => {
        const fp = path.join(voDir, `${getStoryLineVoClip(beat.id, 'victory', idx)}.ogg`);
        expect(fs.existsSync(fp), `Missing story victory VO ${fp}`).toBe(true);
        expect(fs.statSync(fp).size).toBeGreaterThan(1000);
      });
    }

    // 6) Desktop Tauri bridge degrades safely in web/XploreOS/Node runtimes
    expect(isDesktopRuntime()).toBe(false);
    const info = await getDesktopPlatformInfo();
    expect(info.desktop).toBe(false);
    expect(info.steamEnabled).toBe(false);
  });
});

describe('Wild-Grass Encounter Zones, Fair Pacing & Non-Ambushing Roamers', () => {
  it('restricts hidden wild encounters strictly to verified wild-grass routes and never towns or metal catwalks', () => {
    expect(getWildEncounterCellCount('HomeRowMeadows')).toBe(0);
    expect(getWildEncounterCellCount('Town_Millbrook')).toBe(0);
    expect(isPointInWildEncounterZone('HomeRowMeadows', 900, 700)).toBe(false);

    // Tall-grass routes have pixel-verified wild cells; bare metal catwalk routes have 0 hidden grass cells
    expect(getWildEncounterCellCount('Route1_WhisperingPath')).toBeGreaterThan(80);
    expect(getWildEncounterCellCount('Route3_CrystalPass')).toBeGreaterThan(10);
    expect(getWildEncounterCellCount('Route5_BrassCauseway')).toBe(0);

    // Main road corridor points are never inside wild-grass encounter zones & suppress roaming aggro
    const route1Road = getRoadCorridorPoints('Route1_WhisperingPath');
    expect(route1Road.length).toBeGreaterThan(3);
    for (const [rx, ry] of route1Road) {
      expect(isPointInWildEncounterZone('Route1_WhisperingPath', rx, ry)).toBe(false);
      expect(isPointOnSafeRoadCorridor('Route1_WhisperingPath', rx, ry)).toBe(true);
      expect(canRoamerAggroPlayer('Route1_WhisperingPath', rx + 50, ry, 34, rx, ry)).toBe(false);
    }
    expect(ROAMING_TUNING.alertRadiusPx).toBeLessThanOrEqual(70);
    expect(ROAMING_TUNING.dashSpeedPxPerSec).toBeLessThan(60);
  });

  it('enforces grace steps, gradual probabilities, road-reset, and Calm Bell suppression', () => {
    // Steps 1..graceSteps have 0% chance; pityStep is guaranteed 100%
    for (let s = 1; s <= ENCOUNTER_TUNING.graceSteps; s++) {
      expect(computeTallGrassEncounterChance(s, false)).toBe(0);
    }
    expect(computeTallGrassEncounterChance(ENCOUNTER_TUNING.graceSteps + 1, false)).toBeGreaterThan(0);
    expect(computeTallGrassEncounterChance(ENCOUNTER_TUNING.graceSteps + 1, false)).toBeLessThan(0.12);
    expect(computeTallGrassEncounterChance(ENCOUNTER_TUNING.pityStep, false)).toBe(1.0);

    // Find a verified wild-grass coordinate on Route 1
    let grassX = 0;
    let grassY = 0;
    outer: for (let gy = 1; gy < 27; gy++) {
      for (let gx = 1; gx < 49; gx++) {
        const wx = gx * 48 + 24;
        const wy = gy * 48 + 24;
        if (isPointInWildEncounterZone('Route1_WhisperingPath', wx, wy)) {
          grassX = wx;
          grassY = wy;
          break outer;
        }
      }
    }
    expect(grassX).toBeGreaterThan(0);

    const tracker = createWildGrassStepTracker(0);
    // First 3 steps NEVER trigger even with rng = 0
    for (let i = 0; i < ENCOUNTER_TUNING.graceSteps; i++) {
      const res = tickWildGrassEncounter(tracker, {
        mapId: 'Route1_WhisperingPath',
        playerX: grassX,
        playerY: grassY,
        movedDistPx: ENCOUNTER_TUNING.stepDistancePx + 4,
        deltaMs: ENCOUNTER_TUNING.stepCooldownMs + 50,
        spawnGraceMs: 0,
        calmBellActive: false,
        incenseActive: false,
        rng: () => 0,
      });
      expect(res.triggeredEncounter).toBe(false);
    }
    expect(tracker.steps).toBe(ENCOUNTER_TUNING.graceSteps);

    // Calm Bell blocks step triggers even past grace steps
    const calmRes = tickWildGrassEncounter(tracker, {
      mapId: 'Route1_WhisperingPath',
      playerX: grassX,
      playerY: grassY,
      movedDistPx: ENCOUNTER_TUNING.stepDistancePx + 4,
      deltaMs: ENCOUNTER_TUNING.stepCooldownMs + 50,
      spawnGraceMs: 0,
      calmBellActive: true,
      incenseActive: false,
      rng: () => 0,
    });
    expect(calmRes.triggeredEncounter).toBe(false);

    // Leaving wild grass onto the road resets accumulated step count
    const roadPt = getRoadCorridorPoints('Route1_WhisperingPath')[2];
    tickWildGrassEncounter(tracker, {
      mapId: 'Route1_WhisperingPath',
      playerX: roadPt[0],
      playerY: roadPt[1],
      movedDistPx: 50,
      deltaMs: ENCOUNTER_TUNING.outsideGrassResetMs + 100,
      spawnGraceMs: 0,
      calmBellActive: false,
      incenseActive: false,
      rng: () => 0,
    });
    expect(tracker.steps).toBe(0);
  });
});

describe('160 Master Moves, 560 Unique Monster Abilities & Signature Skills, and Screen VFX', () => {
  it('assigns every one of the 560 monsters a unique Ability, unique Signature Skill, and valid 160-move learnset', () => {
    const moves = contentRegistry.listMoves();
    expect(moves).toHaveLength(160);
    for (const mv of moves) {
      expect(getMoveDisplayName(mv).length).toBeGreaterThan(2);
      expect(mv.vfxLabel?.length).toBeGreaterThan(3);
      expect(MOVE_VFX_RECIPES[mv.id], `Missing VFX recipe for ${mv.id}`).toBeDefined();
    }

    const monsters = contentRegistry.listMonsters();
    expect(monsters).toHaveLength(560);
    const abilityNames = new Set<string>();
    const skillNames = new Set<string>();

    for (const mon of monsters) {
      expect(mon.ability, `${mon.id} missing unique ability`).toBeDefined();
      expect(mon.signatureSkill, `${mon.id} missing unique signatureSkill`).toBeDefined();
      abilityNames.add(mon.ability!.name);
      skillNames.add(mon.signatureSkill!.name);
      expect(mon.moves).toContain(mon.signatureSkill!.moveId);
      expect((mon.learnset ?? []).length).toBeGreaterThanOrEqual(8);
      for (const mid of mon.learnset ?? []) {
        expect(contentRegistry.getMove(mid), `${mon.id} learnset move ${mid} missing`).toBeDefined();
      }
    }

    expect(abilityNames.size).toBe(560);
    expect(skillNames.size).toBe(560);
  });

  it('evaluates Innate Abilities, Signature Skill bonuses, and human-readable move flags accurately', () => {
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const pebblin = contentRegistry.getMonster('gk_007')!;
    const fusekit = contentRegistry.getMonster('gk_121')!;

    const cleanProc = evaluateMonsterAbility(ashkit, 'on_clean_cast', {
      move: contentRegistry.getMove('emb_01')!,
      typos: 0,
    });
    expect(cleanProc.triggered).toBe(true);
    expect(cleanProc.damageMult).toBeGreaterThan(1.0);
    expect(cleanProc.flowBonus).toBeGreaterThan(0);

    const entryProc = evaluateMonsterAbility(pebblin, 'on_entry', {});
    expect(entryProc.triggered).toBe(true);
    expect(entryProc.shieldRatio).toBeGreaterThan(0);

    const fastProc = evaluateMonsterAbility(fusekit, 'on_fast_cast', {
      wordWpm: 50,
      rollingWpm: 30,
    });
    expect(fastProc.triggered).toBe(true);
    expect(fastProc.damageMult).toBeGreaterThan(1.0);

    const sigMove = contentRegistry.getMove(ashkit.signatureSkill!.moveId)!;
    const sigRes = evaluateSignatureSkillBonus(ashkit, sigMove, 30);
    expect(sigRes.triggered).toBe(true);
    expect(sigRes.bonusPower).toBeGreaterThanOrEqual(10);
    expect(sigRes.statusApply).toBe('Burn');

    const flags = explainMoveFlags(contentRegistry.getMove('emb_26')!);
    expect(flags.length).toBeGreaterThanOrEqual(2);
  });
});

describe('New User Onboarding Difficulty Presets & Full Settings Customization', () => {
  it('defines 3 default difficulty presets that preserve personal ergonomics/audio and detect custom tweaks', () => {
    expect(DIFFICULTY_PRESET_ORDER).toEqual(['cozy', 'standard', 'master']);
    expect(DEFAULT_DIFFICULTY_PRESET).toBe('standard');

    const defaults = createDefaultSettings();
    expect(detectDifficultyPreset(defaults)).toBe('standard');
    expect(hasCustomPersonalPreferences(defaults)).toBe(false);

    // Personal preferences survive switching between all 3 presets
    const personalBase = {
      ...defaults,
      keyboardLayout: 'colemak' as const,
      screenShake: 'full' as const,
      masterVolume: 0.6,
      voiceNarration: false,
    };
    expect(hasCustomPersonalPreferences(personalBase)).toBe(true);

    const cozy = applyDifficultyPreset(personalBase, 'cozy');
    expect(cozy.cozyMode).toBe(true);
    expect(cozy.autoHealAfterBattle).toBe(true);
    expect(cozy.catchMode).toBe('relaxed');
    expect(cozy.tempoScale).toBe(0.85);
    expect(cozy.keyboardLayout).toBe('colemak');
    expect(cozy.screenShake).toBe('full');
    expect(cozy.masterVolume).toBe(0.6);
    expect(cozy.voiceNarration).toBe(false);
    expect(detectDifficultyPreset(cozy)).toBe('cozy');

    const master = applyDifficultyPreset(personalBase, 'master');
    expect(master.cozyMode).toBe(false);
    expect(master.veteranMode).toBe(true);
    expect(master.catchMode).toBe('hard');
    expect(master.tempoScale).toBe(1.3);
    expect(master.fingerGuideHints).toBe(false);
    expect(master.keyboardLayout).toBe('colemak');
    expect(detectDifficultyPreset(master)).toBe('master');

    // Tweaking any gameplay knob switches detection cleanly to 'custom'
    const custom = { ...DIFFICULTY_PRESETS.standard.settings, ...defaults, autoHealAfterBattle: true };
    expect(detectDifficultyPreset(custom)).toBe('custom');
  });

  it('persists all customized onboarding settings through createNewSave and SaveStore round-trip', async () => {
    const starter = contentRegistry.getMonster('gk_004')!;
    const customized = {
      ...applyDifficultyPreset(createDefaultSettings(), 'cozy'),
      tempoScale: 1.15,
      veteranMode: true,
      keyboardLayout: 'dvorak' as const,
      screenShake: 'off' as const,
      muted: true,
      masterVolume: 0.45,
      musicVolume: 0.5,
      sfxVolume: 0.7,
      voiceVolume: 0.8,
      voiceNarration: false,
    };
    expect(detectDifficultyPreset(customized)).toBe('custom');

    const save = createNewSave(starter, {
      playerName: 'Nova',
      settings: customized,
    });
    expect(save.settings).toMatchObject({
      cozyMode: true,
      veteranMode: true,
      adaptiveTempo: true,
      autoHealAfterBattle: true,
      tempoScale: 1.15,
      catchMode: 'relaxed',
      keyboardLayout: 'dvorak',
      fingerGuideHints: true,
      screenShake: 'off',
      muted: true,
      masterVolume: 0.45,
      musicVolume: 0.5,
      sfxVolume: 0.7,
      voiceVolume: 0.8,
      voiceNarration: false,
    });

    // Save to slot 9 and reload to verify IndexedDB normalization preserves every field
    await saveStore.save(save, 9);
    const loaded = await saveStore.loadSave(9);
    expect(loaded).not.toBeNull();
    expect(loaded!.settings).toEqual(save.settings);
    await saveStore.deleteSaveSlot(9);
  });
});
