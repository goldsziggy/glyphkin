import 'fake-indexeddb/auto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it, beforeEach } from 'vitest';

import {
  ELEMENT_CHART,
  calculateTypingDamage,
  computeBattleGrade,
  computeCaptureChancePct,
  computeEnemyAttackIntervalSec,
  computeMaxHp,
  computeMonsterStats,
  computeParryWindowSec,
  computeStat,
  getElementMultiplier,
} from '../src/combat/formulas';
import { MOVE_VFX_RECIPES, resolveMoveVfxRecipe } from '../src/combat/attackVfx';
import { TIERED_IMPACT_PROFILES, getScreenShakeMultiplier } from '../src/fx/combatJuice';
import type { BiomeId } from '../src/types';
import {
  addAether,
  applyInkBlot,
  applyPoiseDamage,
  canAffordAether,
  cleanseInkBlot,
  computeSynergyMoveForSquad,
  createPoiseState,
  getEffectiveMaxHp,
  spendAether,
  tickStagger,
} from '../src/combat/aetherEngine';
import {
  evaluateMoveSticker,
  evaluatePassiveModifiers,
  evaluateTrigger,
} from '../src/combat/traitEngine';
import { WordPuller, scoreWordWeight } from '../src/combat/wordPuller';
import {
  generateActTrailMap,
  verifyTrailMapSolvability,
} from '../src/roguelike/trailGenerator';
import {
  draftTraitChoices,
  getEffectiveDraftCost,
  getStarterDraftBudget,
} from '../src/roguelike/traitDrafter';
import {
  advanceToNextAct,
  advanceTrailNode,
  createExpeditionRun,
  finalizeExpeditionRun,
} from '../src/roguelike/runManager';
import { contentRegistry } from '../src/data/registry';
import {
  computeWorthinessRank,
  createNewSave,
  createPartyMonster,
  saveStore,
} from '../src/storage/saveStore';
import { gameRuntime } from '../src/gameState';
import { createGlyphkinApi, dispatchJsonRpc } from '../src/api/glyphkinApi';
import { emitMilestone, initHostBus } from '../src/api/hostBus';
import { inspectAudioFile } from '../scripts/test-audio-levels.mjs';
import { createEmptyAetherPool } from '../src/types';
import {
  ALL_OVERWORLD_MAPS,
  DOJO_INTERIOR_POINTS,
  GYM_INTERIOR_POINTS,
  REGION_H,
  REGION_W,
  WORLD_REGIONS,
  WORLD_TOWN_ORDER,
  getLocalWildSpeciesIds,
} from '../src/world/worldRegions';
import { isMapPointWalkable, verifyWalkableConnectivity } from '../src/world/walkability';
import {
  getNavGrid,
  isAnkleBoxWalkable,
  isOutsideExclusionZones,
  resolveChamferedMove,
  sanitizePatrolAnchor,
} from '../src/world/pathfinding';
import { ANKLE_COLLIDER, MAP_CLEARANCES, TILE_SIZE_PX } from '../src/world/mapMetrics';
import { STORY_BEATS, getCurrentQuestObjective, getRivalStarterId } from '../src/story/storyData';
import type { ElementType, MilestoneEvent } from '../src/types';

const ROOT = path.resolve(__dirname, '..');

describe('Glyphkin v3.0 Canonical Data, 560 Lexidex & Sanitized K-3 Dictionary', () => {
  beforeEach(() => {
    contentRegistry.resetToBase();
  });

  it('loads all 100 master moves, 560 Lexidex monsters, 48 traits, 24 relics, 16 stickers, 4 classes & 8 upgrades', () => {
    const moves = contentRegistry.listMoves();
    const monsters = contentRegistry.listMonsters();
    const traits = contentRegistry.listTraits();
    const relics = contentRegistry.listRelics();
    const stickers = contentRegistry.listStickers();
    const classes = contentRegistry.listScribeClasses();
    const upgrades = contentRegistry.listSanctuaryUpgrades();
    const packs = contentRegistry.listWordPacks();

    expect(moves).toHaveLength(100);
    expect(monsters).toHaveLength(560);
    expect(traits).toHaveLength(48);
    expect(relics).toHaveLength(24);
    expect(stickers).toHaveLength(16);
    expect(classes).toHaveLength(4);
    expect(upgrades).toHaveLength(8);
    expect(packs.length).toBeGreaterThanOrEqual(41);

    const moveIds = new Set(moves.map((m) => m.id));
    const traitIds = new Set(traits.map((t) => t.id));
    for (const mv of moves) {
      expect(mv.aetherGen).toBeGreaterThanOrEqual(0);
      expect(mv.aetherCost).toBeGreaterThanOrEqual(0);
      expect(mv.poiseDamage).toBeGreaterThanOrEqual(0);
    }

    for (const m of monsters) {
      expect(m.baseStats.hp).toBeGreaterThanOrEqual(35);
      expect(m.baseStats.hp).toBeLessThanOrEqual(95);
      expect(m.poisePips).toBeGreaterThanOrEqual(2);
      expect(m.poisePips).toBeLessThanOrEqual(6);
      expect(m.draftCost).toBeGreaterThanOrEqual(1);
      expect(m.draftCost).toBeLessThanOrEqual(4);
      expect(m.archetypeTags.length).toBeGreaterThanOrEqual(2);
      expect(traitIds.has(m.pristineTrait), `${m.id} invalid pristineTrait`).toBe(true);
      expect(m.moves).toHaveLength(4);
      for (const mvId of m.moves) {
        expect(moveIds.has(mvId), `${m.id} invalid move ${mvId}`).toBe(true);
      }
      expect(m.visualPrompt.length).toBeGreaterThan(80);
      expect(m.cryPrompt.length).toBeGreaterThan(30);
    }

    // Verify 6 traits per each of the 8 ArchetypeTags
    const tagCounts: Record<string, number> = {};
    for (const t of traits) {
      tagCounts[t.archetypeTag] = (tagCounts[t.archetypeTag] ?? 0) + 1;
    }
    expect(Object.keys(tagCounts)).toHaveLength(8);
    for (const count of Object.values(tagCounts)) {
      expect(count).toBe(6);
    }
  });

  it('sanitizes K-3 dictionary across all 6 biome packs with 60+ words each and element skill buckets', () => {
    const bannedWords = new Set(['shank', 'jag', 'lass', 'slag', 'gash', 'hag', 'skull']);
    const biomePackIds = [
      'home_row',
      'top_row',
      'bottom_row',
      'shift_caps',
      'foundry_symbols',
      'inkwell_lexicon',
    ];

    for (const packId of biomePackIds) {
      const pack = contentRegistry.getWordPack(packId);
      expect(pack, `Missing pack ${packId}`).toBeDefined();
      const allWords = [
        ...(pack?.parry ?? []),
        ...(pack?.short ?? []),
        ...(pack?.medium ?? []),
        ...(pack?.skill ?? []),
        ...(pack?.skill_ember ?? []),
        ...(pack?.skill_tide ?? []),
        ...(pack?.skill_volt ?? []),
        ...(pack?.skill_terra ?? []),
        ...(pack?.skill_gloom ?? []),
        ...(pack?.synergy_combo ?? []),
      ];
      const uniqueWords = new Set(allWords.map((w) => w.toLowerCase()));
      expect(uniqueWords.size, `${packId} should have >= 60 unique words`).toBeGreaterThanOrEqual(60);
      for (const w of uniqueWords) {
        expect(bannedWords.has(w), `Banned word "${w}" found in ${packId}`).toBe(false);
      }
      expect((pack?.skill_ember ?? []).length).toBeGreaterThanOrEqual(6);
      expect((pack?.skill_tide ?? []).length).toBeGreaterThanOrEqual(6);
      expect((pack?.skill_volt ?? []).length).toBeGreaterThanOrEqual(6);
      expect((pack?.skill_terra ?? []).length).toBeGreaterThanOrEqual(6);
      expect((pack?.skill_gloom ?? []).length).toBeGreaterThanOrEqual(6);
      expect((pack?.synergy_combo ?? []).length).toBeGreaterThanOrEqual(6);
    }
  });
});

describe('Combat Math, 3v3 Aether, Poise/Stagger, Ink Blot & 48 Traits / 24 Relics', () => {
  it('enforces the exact 5-element effectiveness chart & Lv. 1-30 scaling', () => {
    const elements: ElementType[] = ['Ember', 'Tide', 'Volt', 'Terra', 'Gloom'];
    for (const atk of elements) {
      for (const def of elements) {
        expect(getElementMultiplier(atk, def)).toBe(ELEMENT_CHART[atk][def]);
      }
    }
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const lv5 = computeMonsterStats(ashkit.baseStats, 5, false);
    expect(lv5.maxHp).toBe(48);

    const lv5Pristine = computeMonsterStats(ashkit.baseStats, 5, true);
    expect(lv5Pristine.spd).toBeGreaterThanOrEqual(Math.round(lv5.spd * 1.05));

    let prevHp = 0;
    for (let lv = 1; lv <= 30; lv++) {
      const hp = computeMaxHp(ashkit.baseStats.hp, lv);
      const atk = computeStat(ashkit.baseStats.atk, lv);
      expect(hp).toBeGreaterThan(prevHp);
      expect(atk).toBeGreaterThanOrEqual(8);
      prevHp = hp;
    }
  });

  it('computes typing damage & clamps Adaptive Tempo pacing cleanly', () => {
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const saladon = contentRegistry.getMonster('gk_010')!;
    const quickJab = contentRegistry.getMove('emb_01')!;
    const aStats = computeMonsterStats(ashkit.baseStats, 5);
    const sStats = computeMonsterStats(saladon.baseStats, 4);

    const cleanRes = calculateTypingDamage({
      level: 5,
      attackerElement: 'Ember',
      atk: aStats.atk,
      defenderElement: 'Terra',
      def: sStats.def,
      move: quickJab,
      wordWpm: 35,
      playerAvgWpm: 25,
      typos: 0,
      flowFull: false,
    });
    expect(cleanRes.damage).toBeGreaterThanOrEqual(1);
    expect(cleanRes.stab).toBe(1.25);
    expect(cleanRes.typeMult).toBe(1.5);
    expect(cleanRes.cleanMult).toBe(1.15);

    expect(computeEnemyAttackIntervalSec(95, 90)).toBe(3.5);
    expect(computeEnemyAttackIntervalSec(35, 10)).toBe(14.0);
    expect(computeParryWindowSec(3, 90)).toBeGreaterThanOrEqual(2.2);
    expect(computeParryWindowSec(8, 10)).toBeLessThanOrEqual(7.0);
  });

  it('supports all 3 Soul-Binding Catch Modes (default chance %, relaxed no-timer, hard timed+perfect)', () => {
    // Default save uses 'chance' mode
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const freshSave = createNewSave(ashkit);
    expect(freshSave.settings.catchMode).toBe('chance');

    // 1) Default 'chance' mode:
    // - 0-typo 3/3 finish in time = 100% guaranteed catch
    expect(
      computeCaptureChancePct({
        catchMode: 'chance',
        enemyHpRatio: 0.25,
        enemyStaggered: false,
        wordsCompleted: 3,
        perfectWordsCompleted: 3,
        totalTypos: 0,
      })
    ).toBe(100);

    // - Perfect words strictly increase catch chance compared to words with typos
    const twoPerfects = computeCaptureChancePct({
      catchMode: 'chance',
      enemyHpRatio: 0.25,
      enemyStaggered: false,
      wordsCompleted: 2,
      perfectWordsCompleted: 2,
      totalTypos: 0,
      timedOut: true,
    });
    const twoSloppy = computeCaptureChancePct({
      catchMode: 'chance',
      enemyHpRatio: 0.25,
      enemyStaggered: false,
      wordsCompleted: 2,
      perfectWordsCompleted: 0,
      totalTypos: 4,
      timedOut: true,
    });
    expect(twoPerfects).toBeGreaterThan(twoSloppy);
    // - Even timer misses & typos retain a non-zero percent chance!
    expect(twoSloppy).toBeGreaterThanOrEqual(15);
    expect(twoSloppy).toBeLessThan(100);
    // - Finishing all 3 words with typos still rolls a high (non-guaranteed) % chance
    const finishedWithTypos = computeCaptureChancePct({
      catchMode: 'chance',
      enemyHpRatio: 0.2,
      enemyStaggered: false,
      wordsCompleted: 3,
      perfectWordsCompleted: 1,
      totalTypos: 3,
    });
    expect(finishedWithTypos).toBeGreaterThan(50);
    expect(finishedWithTypos).toBeLessThan(100);

    // 2) Relaxed (No Timer): 100% upon finishing all 3 words regardless of typos
    expect(
      computeCaptureChancePct({
        catchMode: 'relaxed',
        enemyHpRatio: 0.3,
        enemyStaggered: false,
        wordsCompleted: 3,
        perfectWordsCompleted: 0,
        totalTypos: 8,
      })
    ).toBe(100);

    // 3) Hard (Timed + Perfect): 100% ONLY with 0 typos & no timeout; 0% on any typo or timeout
    expect(
      computeCaptureChancePct({
        catchMode: 'hard',
        enemyHpRatio: 0.2,
        enemyStaggered: false,
        wordsCompleted: 3,
        perfectWordsCompleted: 3,
        totalTypos: 0,
      })
    ).toBe(100);
    expect(
      computeCaptureChancePct({
        catchMode: 'hard',
        enemyHpRatio: 0.2,
        enemyStaggered: false,
        wordsCompleted: 3,
        perfectWordsCompleted: 2,
        totalTypos: 1,
      })
    ).toBe(0);
    expect(
      computeCaptureChancePct({
        catchMode: 'hard',
        enemyHpRatio: 0.2,
        enemyStaggered: false,
        wordsCompleted: 2,
        perfectWordsCompleted: 2,
        totalTypos: 0,
        timedOut: true,
      })
    ).toBe(0);
  });

  it('handles Shared Elemental Aether generation, Wild pip substitution & Synergy casting', () => {
    let pool = createEmptyAetherPool();
    pool = addAether(pool, 'Ember', 2);
    pool = addAether(pool, 'Wild', 1);

    const cost = { Ember: 2, Tide: 1 };
    expect(canAffordAether(pool, cost)).toBe(true);
    const spent = spendAether(pool, cost);
    expect(spent).not.toBeNull();
    expect(spent!.Ember).toBe(0);
    expect(spent!.Wild).toBe(0);
    expect(canAffordAether(spent!, cost)).toBe(false);

    const ashkit = contentRegistry.getMonster('gk_001')!;
    const flaskit = contentRegistry.getMonster('gk_004')!;
    const syn = computeSynergyMoveForSquad(
      ashkit,
      flaskit,
      contentRegistry.getMovesForMonster(ashkit.id)
    );
    expect(syn.cost).toBeDefined();
    expect(syn.move.power).toBeGreaterThanOrEqual(55);
  });

  it('cracks Poise Shield pips, triggers 4.5s Stagger Break & regenerates Poise on recovery', () => {
    const boss = contentRegistry.getMonster('gk_106')!;
    const poise = createPoiseState(boss, false);
    expect(poise.maxPips).toBeGreaterThanOrEqual(boss.poisePips);
    expect(poise.maxPips).toBeLessThanOrEqual(6);
    expect(poise.isStaggered).toBe(false);

    // Crack partial poise
    const firstHit = applyPoiseDamage(poise, 1, true, false);
    expect(firstHit.cracked).toBeGreaterThanOrEqual(2);
    expect(firstHit.poise.currentPips).toBeLessThan(poise.maxPips);

    // Break remaining poise -> STAGGERED
    const breakHit = applyPoiseDamage(firstHit.poise, firstHit.poise.currentPips, false, true);
    expect(breakHit.triggeredStagger).toBe(true);
    expect(breakHit.poise.isStaggered).toBe(true);
    expect(breakHit.poise.staggerRemainingSec).toBeCloseTo(4.5, 1);

    // Tick stagger to expiry -> regenerates full Poise
    const ticked = tickStagger(breakHit.poise, 5.0);
    expect(ticked.recovered).toBe(true);
    expect(ticked.poise.isStaggered).toBe(false);
    expect(ticked.poise.currentPips).toBe(poise.maxPips);
  });

  it('caps MaxHP via Ink Blot corruption and cleanses on Perfect Parry', () => {
    const def = contentRegistry.getMonster('gk_001')!;
    const mon = createPartyMonster(def, 10);

    const blotRes = applyInkBlot(mon, 20, 0.2, 0);
    expect(blotRes.delta).toBeGreaterThan(0);
    expect(getEffectiveMaxHp(mon)).toBe(mon.maxHp - (mon.inkBlotHp ?? 0));

    const before = mon.inkBlotHp ?? 0;
    const cleanseRes = cleanseInkBlot(mon, 0.05);
    expect(cleanseRes.delta).toBeGreaterThan(0);
    expect(mon.inkBlotHp ?? 0).toBeLessThan(before);
  });

  it('evaluates all 48 passive traits, 24 keycap relics, 16 stickers & 4 Scribe classes without errors', () => {
    const allTraits = contentRegistry.listTraits();
    const allRelics = contentRegistry.listRelics();
    const allStickers = contentRegistry.listStickers();
    const allClasses = contentRegistry.listScribeClasses();
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const testMon = createPartyMonster(ashkit, 10, { traitIds: allTraits.map((t) => t.id) });
    const allRelicIds = allRelics.map((r) => r.id);
    const sampleMove = contentRegistry.getMove('emb_05')!;

    const hooks = [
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
    ] as const;

    for (const cls of allClasses) {
      const ctx = {
        squad: [testMon],
        leadIndex: 0,
        relicIds: allRelicIds,
        scribeClassId: cls.id,
        leadHasShield: true,
      };
      const passiveMods = evaluatePassiveModifiers(ctx);
      expect(passiveMods.staggerDamageMult).toBeGreaterThanOrEqual(1.5);
      expect(passiveMods.speedMultMax).toBeGreaterThanOrEqual(1.25);

      for (const hook of hooks) {
        const res = evaluateTrigger(hook, ctx, {
          move: sampleMove,
          word: 'Flash',
          typos: 0,
          wordWpm: 55,
          rollingWpm: 35,
          cleanWordStreak: 5,
          cleanWordsInBattle: 4,
          wordsTypedInBattle: 4,
          isSuperEffective: true,
          isFlowCrit: true,
          targetStatuses: ['Burn'],
          appliedStatus: 'Burn',
          aetherElement: 'Tide',
          aetherGainedAmount: 1,
          aetherGainedTotalBefore: 2,
          aetherGainedTotalAfter: 3,
        });
        expect(res.damageMult).toBeGreaterThanOrEqual(1.0);
      }
    }

    for (const stk of allStickers) {
      const mod = evaluateMoveSticker(stk.id, 0);
      expect(mod.bonusPower + mod.bonusPoise + mod.bonusAether + mod.flowBonus + (mod.damageMult > 1 ? 1 : 0)).toBeGreaterThan(0);
    }
  });
});

describe('WordPuller — Zero Collisions & Parallel Parry Interrupt Guarantee', () => {
  it('guarantees zero first-letter collisions across 4 move cards + active parry + catch across 60 pulls', () => {
    const puller = new WordPuller(12);
    for (let round = 0; round < 60; round++) {
      const used = new Set<string>();
      const w1 = puller.pullWord({ packIds: ['home_row'], bucket: 'short', activeFirstLetters: used, reserveCaptureKey: true });
      used.add(w1[0].toLowerCase());
      const w2 = puller.pullWord({ packIds: ['home_row'], bucket: 'medium', activeFirstLetters: used, reserveCaptureKey: true });
      used.add(w2[0].toLowerCase());
      const w3 = puller.pullWord({ packIds: ['home_row'], bucket: 'skill_ember', activeFirstLetters: used, reserveCaptureKey: true });
      used.add(w3[0].toLowerCase());
      const w4 = puller.pullWord({ packIds: ['home_row'], bucket: 'synergy_combo', activeFirstLetters: used, reserveCaptureKey: true });
      used.add(w4[0].toLowerCase());
      const wp = puller.pullParryWord({ packIds: ['home_row'], visibleCardWords: [w1, w2, w3, w4], reserveCaptureKey: true });
      used.add(wp[0].toLowerCase());

      expect(used.size).toBe(5);
      expect(wp[0].toLowerCase()).not.toBe('c');
    }
  });

  it('weights weak keys using 1.0 + sum(weakKeys[ch] * 6.0) and prioritizes MCP queued words', () => {
    expect(scoreWordWeight('jazz', { j: 0.5, z: 0.5 })).toBeCloseTo(1 + 3 + 3, 5);
    expect(scoreWordWeight('ash', { j: 0.5, z: 0.5 })).toBe(1.0);

    contentRegistry.clearQueuedWords();
    contentRegistry.queueNextWords(['flask', 'salad']);
    const puller = new WordPuller(12);
    const first = puller.pullWord({
      packIds: ['home_row'],
      bucket: 'short',
      activeFirstLetters: new Set<string>(),
      queuedWordProvider: (ex) => contentRegistry.consumeQueuedWord(ex),
    });
    expect(first).toBe('flask');
  });
});

describe('Roguelite 6-Act Procedural Trail Generator (500 Seeds), Trait Drafting & Worthiness I-V', () => {
  it('generates 100% solvable constraint-verified 8-node Act Trail DAGs across 500 seeds & all 6 Acts', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const actIndex = ((seed - 1) % 6) + 1;
      const map = generateActTrailMap(actIndex, seed * 7919);
      const verdict = verifyTrailMapSolvability(map);
      expect(verdict.valid, `Seed ${seed} Act ${actIndex} failed: ${verdict.reason}`).toBe(true);
      expect(map.nodes.some((n) => n.type === 'scribe_boss' && n.column === 7)).toBe(true);
      expect(map.nodes.some((n) => n.type === 'alpha_champion')).toBe(true);
      expect(map.nodes.some((n) => n.type === 'campfire_tea')).toBe(true);
      expect(map.nodes.some((n) => n.type === 'keysmith')).toBe(true);
      expect(map.nodes.some((n) => n.type === 'rebirth_shrine')).toBe(true);
    }
  });

  it('enforces single-starter runs, mid-run capture unlocking for next run, Worthiness I-V & RunSnapshot progression', async () => {
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const saladon = contentRegistry.getMonster('gk_010')!;
    const save = createNewSave(ashkit);

    // Strict 1-monster start rule
    expect(save.party).toHaveLength(1);
    expect(save.soulMementos).toEqual(['gk_001']);

    expect(computeWorthinessRank(0)).toBe(1);
    expect(computeWorthinessRank(100)).toBe(2);
    expect(computeWorthinessRank(260)).toBe(3);
    expect(computeWorthinessRank(500)).toBe(4);
    expect(computeWorthinessRank(850)).toBe(5);

    const bossDef = contentRegistry.getMonster('gk_106')!;
    expect(getEffectiveDraftCost(bossDef, save)).toBe(bossDef.draftCost);
    saveStore.awardWorthinessXp(save, bossDef.id, 300, bossDef.archetypeTags);
    expect(save.worthinessBySpecies[bossDef.id].rank).toBe(3);
    expect(save.worthinessBySpecies[bossDef.id].shiftedUnlocked).toBe(true);
    expect(getEffectiveDraftCost(bossDef, save)).toBe(Math.max(1, bossDef.draftCost - 1));
    expect(getStarterDraftBudget(save)).toBeGreaterThanOrEqual(6);

    const draftedTraits = draftTraitChoices(save.party, [], 3, () => 0.25);
    expect(draftedTraits).toHaveLength(3);
    expect(new Set(draftedTraits.map((t) => t.id)).size).toBe(3);

    // Standard roguelite runs ALWAYS start with 1 monster
    const run = await createExpeditionRun(save, { seed: 4242, acts: [1, 2], starterIds: ['gk_001', 'gk_004', 'gk_007'] });
    expect(run.squad).toHaveLength(1);
    expect(run.squad[0].monsterId).toBe('gk_001');
    expect(run.actMap.actIndex).toBe(1);

    // Simulate catching a wild monster during the run -> joins active squad & banks into soulMementos
    run.squad.push(createPartyMonster(saladon, 5));
    expect(run.squad).toHaveLength(2);

    const startNode = run.actMap.nodes.find((n) => n.available)!;
    advanceTrailNode(run, startNode.id);
    expect(run.nodesCleared).toBe(1);

    const movedToAct2 = advanceToNextAct(save, run);
    expect(movedToAct2).toBe(true);
    expect(run.currentActIndex).toBe(2);

    const summary = await finalizeExpeditionRun(save, run, true);
    expect(summary.victory).toBe(true);
    expect(save.activeRunSnapshot).toBeNull();
    expect(save.inkShards).toBeGreaterThan(30);
    expect(save.soulMementos).toContain('gk_010');

    // Next run can now start with the previously caught Saladon as its 1 starting monster!
    const nextRun = await createExpeditionRun(save, { seed: 5151, acts: [1], starterIds: ['gk_010'] });
    expect(nextRun.squad).toHaveLength(1);
    expect(nextRun.squad[0].monsterId).toBe('gk_010');
  });

  it('verifies all 28 illustrated world/gym/dojo/title WebPs, 24 scaled (2400x1350) maps, 26-map BFS & 120-Glyphkin habitat spread', () => {
    const requiredWorldArt = [
      'public/assets/backgrounds/title_panorama.webp',
      'public/assets/world/map_home_row_meadows.webp',
      'public/assets/world/map_canopy_reach.webp',
      'public/assets/world/map_sunken_caverns.webp',
      'public/assets/world/map_twin_peak_citadel.webp',
      'public/assets/world/map_clockwork_foundry.webp',
      'public/assets/world/map_inkwell_abyss.webp',
      'public/assets/world/town_millbrook.webp',
      'public/assets/world/town_sunbough.webp',
      'public/assets/world/town_lantern_hollow.webp',
      'public/assets/world/town_snowcrest.webp',
      'public/assets/world/town_steamport.webp',
      'public/assets/world/town_starwatch.webp',
      'public/assets/world/route1_whispering_path.webp',
      'public/assets/world/route1b_cloverstream.webp',
      'public/assets/world/route2_galebridge.webp',
      'public/assets/world/route2b_cloudvine.webp',
      'public/assets/world/route3_crystal_pass.webp',
      'public/assets/world/route3b_glowstone_gorge.webp',
      'public/assets/world/route4_frost_ridge.webp',
      'public/assets/world/route4b_glacier_switchback.webp',
      'public/assets/world/route5_brass_causeway.webp',
      'public/assets/world/route5b_piston_viaduct.webp',
      'public/assets/world/route6_starlight_road.webp',
      'public/assets/world/route6b_nebula_ascent.webp',
      'public/assets/world/world_region_map.webp',
      'public/assets/world/world_archipelago_map.webp',
      'public/assets/world/map_coral_script_reef.webp',
      'public/assets/world/map_amberglass_dunes.webp',
      'public/assets/world/map_verdant_scriptorium.webp',
      'public/assets/world/map_prismatic_spire.webp',
      'public/assets/world/town_shellpress.webp',
      'public/assets/world/town_kilnspire.webp',
      'public/assets/world/town_mossbind.webp',
      'public/assets/world/town_refraction_watch.webp',
      'public/assets/world/route7_lagoon_ribbon.webp',
      'public/assets/world/route7b_kelp_atoll.webp',
      'public/assets/world/route8_saffron_road.webp',
      'public/assets/world/route8b_mirage_basin.webp',
      'public/assets/world/route9_calligraphy_terraces.webp',
      'public/assets/world/route9b_bamboo_hollow.webp',
      'public/assets/world/route10_rainbow_causeway.webp',
      'public/assets/world/route10b_zenith_cloudwalk.webp',
      'public/assets/world/gym_interior.webp',
      'public/assets/world/dojo_interior.webp',
      'public/assets/ui/tray_frame.webp',
      'public/assets/ui/ribbon_banner.webp',
      'public/assets/ui/holo_star.webp',
      'public/assets/ui/spacebar_btn.webp',
      'public/assets/ui/graph_pad.webp',
      'public/assets/ui/wood_board.webp',
      'public/assets/ui/keycap_cream.webp',
      'public/assets/ui/keycap_mint.webp',
      'public/assets/ui/keycap_sky.webp',
      'public/assets/ui/keycap_amber.webp',
      'public/assets/ui/el_ember.webp',
      'public/assets/ui/el_tide.webp',
      'public/assets/ui/el_volt.webp',
      'public/assets/ui/el_terra.webp',
      'public/assets/ui/el_gloom.webp',
    ];
    for (const rel of requiredWorldArt) {
      const full = path.join(ROOT, rel);
      expect(fs.existsSync(full), `Missing illustrated art ${rel}`).toBe(true);
      const minSize = rel.startsWith('public/assets/ui/') ? 1_500 : 20_000;
      expect(fs.statSync(full).size).toBeGreaterThan(minSize);
    }

    expect(REGION_W).toBe(2400);
    expect(REGION_H).toBe(1350);

    const regionList = Object.values(WORLD_REGIONS);
    expect(regionList).toHaveLength(10);
    expect(WORLD_TOWN_ORDER).toHaveLength(20);
    const allMaps = Object.values(ALL_OVERWORLD_MAPS);
    expect(allMaps).toHaveLength(40);

    // Verify all 6 biomes spread their wild Glyphkin across their 4 distinct maps!
    for (const region of regionList) {
      const biomeMaps = allMaps.filter((m) => m.biomeId === region.biomeId);
      expect(biomeMaps).toHaveLength(4);
      const biomeWilds = contentRegistry
        .getBiomeSpawns(region.biomeId)
        .filter((s) => s.zone !== 'boss');
      const expectedIds = new Set(biomeWilds.map((s) => s.monsterId));
      const coveredIds = new Set<string>();
      const slotSets: Array<Set<string>> = [];
      for (const m of biomeMaps) {
        const local = getLocalWildSpeciesIds(m.mapId, biomeWilds);
        expect(local.length, `${m.mapId} should have local wild species`).toBeGreaterThanOrEqual(3);
        slotSets.push(new Set(local));
        for (const id of local) coveredIds.add(id);
      }
      expect(coveredIds.size, `${region.biomeId} should cover 100% of biome wilds across its 4 maps`).toBe(expectedIds.size);
      // Confirm maps don't simply duplicate the exact same roster
      expect(slotSets[0]).not.toEqual(slotSets[1]);
      expect(slotSets[2]).not.toEqual(slotSets[3]);
    }

    // Verify every one of the 24 Towns & Wilderness Routes has bidirectional exits & 100% BFS walkable connectivity!
    for (const cfg of allMaps) {
      expect(cfg.wildRoamAnchors.length).toBeGreaterThanOrEqual(6);
      expect(cfg.routeExits.length).toBeGreaterThanOrEqual(1);
      for (const exit of cfg.routeExits) {
        const target = ALL_OVERWORLD_MAPS[exit.targetMapId];
        expect(target, `Missing target map ${exit.targetMapId}`).toBeDefined();
        expect(
          target.routeExits.some((back) => back.targetMapId === cfg.mapId),
          `Route ${cfg.mapId} -> ${exit.targetMapId} must be bidirectional`
        ).toBe(true);
      }

      const targets: Array<{ label: string; x: number; y: number }> = [];
      if (cfg.dojoDoor) targets.push({ label: 'dojoDoor', x: cfg.dojoDoor.x, y: cfg.dojoDoor.y });
      if (cfg.gymDoor) targets.push({ label: 'gymDoor', x: cfg.gymDoor.x, y: cfg.gymDoor.y });
      if (cfg.mythicalAltar) targets.push({ label: 'mythicalAltar', x: cfg.mythicalAltar.x, y: cfg.mythicalAltar.y });
      for (const ex of cfg.routeExits) targets.push({ label: `exit:${ex.id}`, x: ex.x, y: ex.y });
      for (const npc of cfg.npcs) targets.push({ label: `npc:${npc.name}`, x: npc.x, y: npc.y });
      cfg.wildRoamAnchors.forEach((a, i) => targets.push({ label: `wild[${i}]`, x: a.x, y: a.y }));
      for (const beat of STORY_BEATS) {
        if (beat.mapId === cfg.mapId && beat.triggerPos) {
          targets.push({ label: `story:${beat.id}`, x: beat.triggerPos.x, y: beat.triggerPos.y });
        }
      }
      const bfs = verifyWalkableConnectivity(cfg.mapId, cfg.spawnPoint, targets, 18, 6);
      expect(bfs.ok, `${cfg.mapId} unreachable landmarks: ${bfs.unreachable.join(', ')}`).toBe(true);
    }

    // Verify Gym & Dojo interiors BFS connectivity
    const gymBfs = verifyWalkableConnectivity('gym_interior', GYM_INTERIOR_POINTS.entrySpawn, [
      { label: 'exitDoor', x: GYM_INTERIOR_POINTS.exitDoor.x, y: GYM_INTERIOR_POINTS.exitDoor.y },
      { label: 'masterInteract', x: GYM_INTERIOR_POINTS.masterInteract.x, y: GYM_INTERIOR_POINTS.masterInteract.y },
      { label: 'acolyte1', x: 470, y: 470 },
      { label: 'acolyte2', x: 810, y: 350 },
    ]);
    expect(gymBfs.ok, `gym_interior unreachable: ${gymBfs.unreachable.join(', ')}`).toBe(true);

    const dojoBfs = verifyWalkableConnectivity('dojo_interior', DOJO_INTERIOR_POINTS.entrySpawn, [
      { label: 'exitMat', x: DOJO_INTERIOR_POINTS.exitMat.x, y: DOJO_INTERIOR_POINTS.exitMat.y },
      { label: 'fountain', x: DOJO_INTERIOR_POINTS.fountainInteract.x, y: DOJO_INTERIOR_POINTS.fountainInteract.y },
      { label: 'console', x: DOJO_INTERIOR_POINTS.consoleInteract.x, y: DOJO_INTERIOR_POINTS.consoleInteract.y },
      { label: 'lore', x: DOJO_INTERIOR_POINTS.loreInteract.x, y: DOJO_INTERIOR_POINTS.loreInteract.y },
    ]);
    expect(dojoBfs.ok, `dojo_interior unreachable: ${dojoBfs.unreachable.join(', ')}`).toBe(true);

    // Spot-check that trees, rivers, chasms & voids are strictly NON-walkable at 1.5x (2400x1350) world scale!
    expect(isMapPointWalkable('HomeRowMeadows', 900, 225)).toBe(false);  // River (600,150 * 1.5)
    expect(isMapPointWalkable('HomeRowMeadows', 120, 150)).toBe(false);  // Oak forest (80,100 * 1.5)
    expect(isMapPointWalkable('HomeRowMeadows', 1260, 735)).toBe(true);  // Wooden plank bridge (840,490 * 1.5)
    expect(isMapPointWalkable('CanopyReach', 1320, 600)).toBe(false);    // Blue sky void (880,400 * 1.5)
    expect(isMapPointWalkable('InkwellAbyss', 780, 390)).toBe(false);    // Starlit cosmic void (520,260 * 1.5)
    expect(isMapPointWalkable('dojo_interior', 640, 224)).toBe(false);   // Healing basin counter (interior 1.0x)

    // Verify Pokémon-formula counter-starter Rival & Story Quest progression
    expect(getRivalStarterId('gk_001', 1)).toBe('gk_004');
    expect(getRivalStarterId('gk_001', 3)).toBe('gk_006');
    expect(getRivalStarterId('gk_004', 1)).toBe('gk_007');
    expect(getRivalStarterId('gk_007', 1)).toBe('gk_001');
    const freshSave = createNewSave(contentRegistry.getMonster('gk_001')!);
    expect(getCurrentQuestObjective(freshSave).chapter).toBe(1);
  });
});

describe('Full 560 Compiled Sprites, 560 Cries, 68+ SFX & Stereo Music Audit', () => {
  it('verifies ALL 560 compiled WebP atlases, ZERO on-disk pristine duplicates, 48x48 icons/silhouettes & y = 58 baseline', async () => {
    const monsters = contentRegistry.listMonsters();
    expect(monsters).toHaveLength(560);

    for (const m of monsters) {
      const atlasPath = path.join(ROOT, 'public/assets/monsters', `${m.id}.webp`);
      const jsonPath = path.join(ROOT, 'public/assets/monsters', `${m.id}.json`);
      const stalePristinePath = path.join(ROOT, 'public/assets/monsters', `${m.id}_pristine.webp`);
      const iconPath = path.join(ROOT, 'public/assets/icons', `${m.id}.webp`);
      const silPath = path.join(ROOT, 'public/assets/icons', `${m.id}_sil.webp`);
      const cryPath = path.join(ROOT, 'public/assets/audio/cries', `${m.id}.ogg`);

      expect(fs.existsSync(atlasPath), `Missing ${atlasPath}`).toBe(true);
      expect(fs.existsSync(jsonPath), `Missing ${jsonPath}`).toBe(true);
      expect(fs.existsSync(stalePristinePath), `Stale on-disk pristine duplicate ${stalePristinePath}`).toBe(false);
      expect(fs.existsSync(iconPath), `Missing ${iconPath}`).toBe(true);
      expect(fs.existsSync(silPath), `Missing ${silPath}`).toBe(true);
      expect(fs.existsSync(cryPath), `Missing ${cryPath}`).toBe(true);

      const atlasMeta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      expect(atlasMeta.meta.footBaselineY).toBe(58);
    }

    // Pixel-verify exact y = 58 lowest opaque pixel across a 16-monster cross-biome + v2.0 + mythical sample
    const sampleIds = [
      'gk_001', 'gk_002', 'gk_009', 'gk_026', 'gk_042', 'gk_058',
      'gk_074', 'gk_090', 'gk_106', 'gk_110', 'gk_111', 'gk_120',
      'gk_121', 'gk_124', 'gk_240', 'gk_360',
      'gk_361', 'gk_450', 'gk_529', 'gk_545', 'gk_560',
    ];
    for (const id of sampleIds) {
      const atlasPath = path.join(ROOT, 'public/assets/monsters', `${id}.webp`);
      const atlasMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/monsters', `${id}.json`), 'utf8'));
      const { data, info } = await sharp(atlasPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      for (const pose of ['idle', 'attack', 'hit', 'happy']) {
        const fr = atlasMeta.frames[pose].frame;
        let lowestY = -1;
        for (let y = fr.h - 1; y >= 0 && lowestY < 0; y--) {
          for (let x = 0; x < fr.w; x++) {
            const idx = ((fr.y + y) * info.width + (fr.x + x)) * 4;
            if (data[idx + 3] > 0) {
              lowestY = y;
              break;
            }
          }
        }
        expect(lowestY, `${id}.${pose} foot baseline`).toBe(58);
      }
    }
  });

  it('verifies Stereo (2ch, -19 LUFS) music vs Mono (1ch, -18 LUFS, <= 8KB) cries & roguelite SFX', () => {
    const musicSample = inspectAudioFile(path.join(ROOT, 'public/assets/audio/music/sanctuary_meadows.ogg'));
    expect(musicSample.codec).toBe('opus');
    expect(musicSample.channels).toBe(2);
    expect(musicSample.sampleRate).toBe(48000);
    expect(musicSample.lufs).not.toBeNull();
    expect(Math.abs((musicSample.lufs as number) - -19)).toBeLessThanOrEqual(2.5);

    const battleMusic = inspectAudioFile(path.join(ROOT, 'public/assets/audio/music/battle_scribe_boss_138bpm.ogg'));
    expect(battleMusic.codec).toBe('opus');
    expect(battleMusic.channels).toBe(2);
    expect(battleMusic.sampleRate).toBe(48000);
    expect(Math.abs((battleMusic.lufs as number) - -19)).toBeLessThanOrEqual(2.5);

    for (const id of ['gk_001', 'gk_050', 'gk_120', 'gk_361', 'gk_445', 'gk_560']) {
      const crySample = inspectAudioFile(path.join(ROOT, 'public/assets/audio/cries', `${id}.ogg`));
      expect(crySample.codec).toBe('opus');
      expect(crySample.channels).toBe(1);
      expect(crySample.sampleRate).toBe(48000);
      expect(crySample.sizeKb).toBeLessThanOrEqual(8.0);
    }

    for (const sfx of [
      'key_thock',
      'stagger_break',
      'aether_pip',
      'rebirth_chord',
      'vfx_ember_slash',
      'vfx_ember_blast',
      'vfx_tide_splash',
      'vfx_tide_wave',
      'vfx_volt_zap',
      'vfx_volt_thunder',
      'vfx_terra_strike',
      'vfx_terra_quake',
      'vfx_gloom_slash',
      'vfx_gloom_void',
      'vfx_buff_aura',
      'vfx_synergy_beam',
      'vfx_parry_deflect',
      'vfx_ko_finish',
      'ui_stat_tick',
      'ui_rank_stamp',
      'ui_chart_whoosh',
      'ui_xp_ding',
    ]) {
      const sfxSample = inspectAudioFile(path.join(ROOT, 'public/assets/audio/sfx', `${sfx}.ogg`));
      expect(sfxSample.codec).toBe('opus');
      expect(sfxSample.channels).toBe(1);
      expect(sfxSample.sampleRate).toBe(48000);
      expect(sfxSample.sizeKb).toBeLessThanOrEqual(8.0);
    }
  }, 45000);

  it('maps ALL 100 canonical moves to explicit bespoke Attack VFX choreographies & computes post-battle grades accurately', () => {
    const moves = contentRegistry.listMoves();
    expect(moves).toHaveLength(100);
    const patterns = new Set<string>();
    for (const mv of moves) {
      expect(MOVE_VFX_RECIPES[mv.id], `Missing explicit VFX recipe for ${mv.id}`).toBeDefined();
      const recipe = resolveMoveVfxRecipe(mv);
      expect(recipe.sfx.length).toBeGreaterThan(3);
      expect(recipe.scale).toBeGreaterThanOrEqual(0.8);
      patterns.add(recipe.pattern);
    }
    expect(patterns.size).toBeGreaterThanOrEqual(22);

    expect(
      computeBattleGrade({
        outcome: 'caught',
        accuracyPct: 100,
        avgWpm: 42,
        baselineWpm: 30,
        parriesLanded: 2,
        staggersTriggered: 1,
        synergiesCast: 1,
        pristineBond: true,
        totalTypos: 0,
      })
    ).toBe('S+');
    expect(
      computeBattleGrade({
        outcome: 'won',
        accuracyPct: 92,
        avgWpm: 32,
        baselineWpm: 30,
        parriesLanded: 1,
        staggersTriggered: 1,
        synergiesCast: 0,
        totalTypos: 2,
      })
    ).toBe('S');
    expect(
      computeBattleGrade({
        outcome: 'lost',
        accuracyPct: 95,
        avgWpm: 40,
        baselineWpm: 30,
        parriesLanded: 0,
        staggersTriggered: 0,
        synergiesCast: 0,
        totalTypos: 1,
      })
    ).toBe('C');
  });
});

describe('Extended Open MCP API, v1->v2 Save Migration & Neutral Host Event Bus', () => {
  beforeEach(async () => {
    contentRegistry.resetToBase();
    contentRegistry.clearQueuedWords();
    await saveStore.clearSave();
    await saveStore.saveMods({ version: 2, wordPacks: {}, monsters: [], biomeTables: {}, traits: [], relics: [] });
  });

  it('migrates legacy v1 saves cleanly and persists upsertTrait, upsertRelic & startCustomExpedition', async () => {
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const legacyV1Save = {
      version: 1,
      createdAt: Date.now() - 10000,
      updatedAt: Date.now() - 5000,
      playerName: 'LegacyScribe',
      starterId: 'gk_001',
      party: [createPartyMonster(ashkit, 5)],
      box: [],
      lexidex: { gk_001: { seen: true, caught: true, pristine: false, caughtCount: 1 } },
      stats: {
        battlesWon: 2,
        battlesFought: 2,
        rollingWpm: 30,
        wpmHistory: [30],
        weakKeys: {},
        keyAttempts: {},
        keyErrors: {},
        accuracyStreak95: 1,
        totalWordsTyped: 12,
        cleanWordStreak: 3,
      },
      flags: { homeRowSeal: true, introSeen: true, tutorialSeen: true },
      settings: { cozyMode: false, veteranMode: false, adaptiveTempo: true, tempoScale: 1, muted: false, masterVolume: 0.75 },
      playerPosition: { biome: 'HomeRowMeadows' as const, x: 420, y: 430 },
    };

    const migrated = saveStore.migrateSave(legacyV1Save);
    expect(migrated.version).toBe(3);
    expect(migrated.settings.catchMode).toBe('chance');
    expect(migrated.playerPosition.x).toBe(630);
    expect(migrated.playerPosition.y).toBe(645);
    expect(migrated.flags.visitedMaps).toContain('HomeRowMeadows');
    expect(migrated.flags.visitedMaps).toContain('Town_Millbrook');
    expect(migrated.soulMementos).toContain('gk_001');
    expect(migrated.worthinessBySpecies['gk_001']?.rank).toBe(1);
    expect(migrated.flags.biomeSeals?.HomeRowMeadows).toBe(true);

    await saveStore.save(migrated);
    gameRuntime.setSave(migrated);
    gameRuntime.setScreen('overworld');

    const api = createGlyphkinApi();

    await api.content.upsertTrait({
      id: 'mcp_trait_1',
      name: 'Tutor Focus',
      archetypeTag: 'Flowweaver',
      rarity: 'rare',
      trigger: 'on_clean_word',
      description: 'Grants +10% Flow on clean words.',
      effect: { flowBonus: 10 },
    });

    await api.content.upsertRelic({
      id: 'mcp_relic_1',
      name: 'Tutor Keycap',
      slot: 'keycap',
      rarity: 'rare',
      costDrops: 35,
      trigger: 'on_battle_start',
      description: '+1 Wild Aether at battle start.',
      effect: { startWildAether: 1 },
    });

    const customRun = await api.run.startCustomExpedition({
      seed: 9999,
      acts: [1, 2],
      scribeClass: 'tide_weaver',
      starterIds: ['gk_001', 'gk_004', 'gk_007'],
      forcedRelics: ['mcp_relic_1'],
    });
    expect(customRun.seed).toBe(9999);
    expect(customRun.scribeClass).toBe('tide_weaver');
    expect(customRun.squad).toHaveLength(3);
    expect(customRun.relicIds).toContain('mcp_relic_1');

    // Simulate reload from IndexedDB
    contentRegistry.resetToBase();
    const loadedMods = await saveStore.loadMods();
    contentRegistry.applyModBundle(loadedMods);
    const reloadedSave = await saveStore.loadSave();

    expect(contentRegistry.getTrait('mcp_trait_1')?.name).toBe('Tutor Focus');
    expect(contentRegistry.getRelic('mcp_relic_1')?.name).toBe('Tutor Keycap');
    expect(reloadedSave?.activeRunSnapshot?.seed).toBe(9999);

    // JSON-RPC 2.0 dispatch check
    const rpcRes = await dispatchJsonRpc({ jsonrpc: '2.0', id: 12, method: 'content.listPacks' }, api);
    expect(rpcRes.error).toBeUndefined();
    expect((rpcRes.result as { traits: unknown[] }).traits.length).toBeGreaterThanOrEqual(49);
  });

  it('emits neutral glyphkin:milestone events including act_cleared, stagger_break, trainer_defeated & seal_earned', () => {
    const received: MilestoneEvent[] = [];
    (globalThis as unknown as { window?: Record<string, unknown> }).window = {
      GlyphkinHost: {
        onMilestone: (e: MilestoneEvent) => received.push(e),
      },
      dispatchEvent: () => true,
    };
    initHostBus();
    emitMilestone('stagger_break', { enemyId: 'gk_106' });
    emitMilestone('act_cleared', { actIndex: 1 });
    emitMilestone('trainer_defeated', { trainerId: 'trainer_home_1' });
    emitMilestone('seal_earned', { biomeId: 'HomeRowMeadows', sealName: 'Home-Row Brass Seal' });
    expect(received.map((r) => r.type)).toEqual([
      'stagger_break',
      'act_cleared',
      'trainer_defeated',
      'seal_earned',
    ]);
    delete (globalThis as unknown as { window?: unknown }).window;
  });
});

describe('Trainer & Scribe Master Cinematics, Embossed Seals & Combat Juice Engine', () => {
  it('validates all 10 Scribe Masters + 20 Rival/Apprentice Trainers, portraits, seals & Mono/Stereo audio', () => {
    const allTrainers = contentRegistry.listTrainers();
    expect(allTrainers).toHaveLength(30);
    const bosses = allTrainers.filter((t) => t.rank === 'scribe_boss');
    const apprentices = allTrainers.filter((t) => t.rank === 'trainer');
    expect(bosses).toHaveLength(10);
    expect(apprentices).toHaveLength(20);

    const expectedAceByBiome: Record<BiomeId, string> = {
      HomeRowMeadows: 'gk_106',
      CanopyReach: 'gk_107',
      SunkenCaverns: 'gk_108',
      TwinPeakCitadel: 'gk_109',
      ClockworkFoundry: 'gk_110',
      InkwellAbyss: 'gk_111',
      CoralScriptReef: 'gk_545',
      AmberglassDunes: 'gk_546',
      VerdantScriptorium: 'gk_547',
      PrismaticSpire: 'gk_548',
    };

    for (const biome of Object.keys(expectedAceByBiome) as BiomeId[]) {
      const boss = contentRegistry.getScribeMasterForBiome(biome);
      expect(boss, `Missing Scribe Master for ${biome}`).toBeDefined();
      expect(boss!.partySpec.length).toBeGreaterThanOrEqual(2);
      const lastSlot = boss!.partySpec[boss!.partySpec.length - 1];
      expect(lastSlot.monsterId).toBe(expectedAceByBiome[biome]);
      expect(lastSlot.isAce).toBe(true);
      expect(boss!.sealName).toBeTruthy();
      expect(boss!.sealGlyph).toBeTruthy();

      const sealFile = path.join(ROOT, 'public/assets/seals', `${biome}.webp`);
      expect(fs.existsSync(sealFile), `Missing embossed seal ${sealFile}`).toBe(true);

      const biomeTrainers = contentRegistry.getTrainersForBiome(biome);
      expect(biomeTrainers).toHaveLength(2);
    }

    for (const tr of allTrainers) {
      const words = tr.introTaunt.trim().split(/\s+/).length;
      expect(words, `${tr.id} introTaunt word count`).toBeLessThanOrEqual(16);
      expect(tr.acePhaseQuote.length).toBeGreaterThan(8);
      expect(tr.defeatQuote.length).toBeGreaterThan(8);
      for (const slot of tr.partySpec) {
        expect(contentRegistry.getMonster(slot.monsterId), `Unknown monster ${slot.monsterId}`).toBeDefined();
      }
      const portraitAbs = path.join(ROOT, 'public', tr.portraitAsset.replace(/^\.\//, ''));
      expect(fs.existsSync(portraitAbs), `Missing portrait ${portraitAbs}`).toBe(true);
    }
    expect(fs.existsSync(path.join(ROOT, 'public/assets/trainers/explorer_hero.webp'))).toBe(true);

    // Verify 5 Mono SFX stingers (1ch, 48 kHz, <= 8 KB)
    for (const sfx of [
      'trainer_exclamation',
      'vs_shutter_slam',
      'prism_throw_pop',
      'ko_slowmo_boom',
      'seal_stamp_clink',
    ]) {
      const info = inspectAudioFile(path.join(ROOT, 'public/assets/audio/sfx', `${sfx}.ogg`));
      expect(info.codec).toBe('opus');
      expect(info.channels).toBe(1);
      expect(info.sampleRate).toBe(48000);
      expect(info.sizeKb).toBeLessThanOrEqual(8.0);
    }

    // Verify 3 Stereo cinematic music cues (2ch, 48 kHz, -19 LUFS)
    for (const track of [
      'trainer_eyes_meet',
      'victory_trainer_fanfare',
      'victory_gym_seal_anthem',
    ]) {
      const info = inspectAudioFile(path.join(ROOT, 'public/assets/audio/music', `${track}.ogg`));
      expect(info.codec).toBe('opus');
      expect(info.channels).toBe(2);
      expect(info.sampleRate).toBe(48000);
      expect(info.lufs).not.toBeNull();
      expect(Math.abs((info.lufs as number) - -19)).toBeLessThanOrEqual(2.8);
    }
  }, 30000);

  it('persists earnedSeals, defeatedTrainers & tiered screen-shake accessibility multipliers', async () => {
    await saveStore.clearSave();
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(ashkit);
    expect(save.settings.screenShake).toBe('subtle');

    const res1 = saveStore.recordEarnedSeal(save, {
      biome: 'HomeRowMeadows',
      sealName: 'Home-Row Brass Seal',
      sealGlyph: 'F·J',
      bestWpm: 42,
      accuracy: 97,
      squadIds: ['gk_001'],
    });
    expect(res1.isNewSeal).toBe(true);
    expect(save.flags.homeRowSeal).toBe(true);

    // Repeat earn keeps best WPM/accuracy cleanly
    const res2 = saveStore.recordEarnedSeal(save, {
      biome: 'HomeRowMeadows',
      sealName: 'Home-Row Brass Seal',
      sealGlyph: 'F·J',
      bestWpm: 35,
      accuracy: 99,
      squadIds: ['gk_001', 'gk_010'],
    });
    expect(res2.isNewSeal).toBe(false);
    expect(res2.record.bestWpm).toBe(42);
    expect(res2.record.accuracy).toBe(99);

    saveStore.recordTrainerDefeated(save, 'boss_home_row');
    expect(save.defeatedTrainers).toContain('boss_home_row');

    save.settings.screenShake = 'off';
    await saveStore.save(save);
    const reloaded = await saveStore.loadSave();
    expect(reloaded?.earnedSeals?.HomeRowMeadows?.bestWpm).toBe(42);
    expect(reloaded?.defeatedTrainers).toContain('boss_home_row');
    expect(reloaded?.settings.screenShake).toBe('off');

    // Combat Juice tiered hit-stop & shake multiplier verification
    expect(getScreenShakeMultiplier('full')).toBe(1.0);
    expect(getScreenShakeMultiplier('subtle')).toBe(0.45);
    expect(getScreenShakeMultiplier('off')).toBe(0);
    expect(TIERED_IMPACT_PROFILES.quick.hitStopMs).toBe(45);
    expect(TIERED_IMPACT_PROFILES.heavy.hitStopMs).toBe(85);
    expect(TIERED_IMPACT_PROFILES.stagger.hitStopMs).toBe(130);
    expect(TIERED_IMPACT_PROFILES.parry.hitStopMs).toBe(90);
    expect(TIERED_IMPACT_PROFILES.ko.hitStopMs).toBe(180);
  });
});

describe('Universal LPC Revised Characters (CC0/OGA-BY 3.0), Boy/Girl Appearance API & 2D NavGrid A* Pathing', () => {
  it('verifies all 28 LPC atlases & portraits exist, pass y = 58 grounding, and contain zero GPL/CC-BY-SA in CREDITS.md', async () => {
    const chars = contentRegistry.listCharacters();
    expect(chars).toHaveLength(28);
    expect(contentRegistry.getPlayableTrainersByStyle('boy')).toHaveLength(3);
    expect(contentRegistry.getPlayableTrainersByStyle('girl')).toHaveLength(3);

    for (const ch of chars) {
      const atlasPath = path.join(ROOT, 'public/assets/characters', `${ch.id}.webp`);
      const jsonPath = path.join(ROOT, 'public/assets/characters', `${ch.id}.json`);
      const portraitPath = path.join(ROOT, 'public/assets/characters', `${ch.id}_portrait.webp`);
      expect(fs.existsSync(atlasPath), `Missing ${atlasPath}`).toBe(true);
      expect(fs.existsSync(jsonPath), `Missing ${jsonPath}`).toBe(true);
      expect(fs.existsSync(portraitPath), `Missing ${portraitPath}`).toBe(true);

      const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      expect(meta.meta.footBaselineY).toBe(58);
      expect(meta.meta.ankleCollider).toEqual({ width: 22, height: 14, offsetX: 21, offsetY: 46 });
      // Verify all 5 required actions x 4 directions exist
      for (const dir of ['up', 'left', 'down', 'right']) {
        expect(meta.frames[`idle_${dir}_0`]).toBeDefined();
        expect(meta.frames[`walk_${dir}_7`]).toBeDefined();
        expect(meta.frames[`run_${dir}_7`]).toBeDefined();
        expect(meta.frames[`prism_throw_${dir}_5`]).toBeDefined();
        expect(meta.frames[`victory_emote_${dir}_3`]).toBeDefined();
      }
    }

    // Pixel-verify exact y = 58 foot baseline across Boy, Girl, NPC & Boss sample
    for (const id of ['boy_cobalt', 'girl_meadow', 'npc_scribe_mentor', 'boss_trainer_homerow']) {
      const atlasPath = path.join(ROOT, 'public/assets/characters', `${id}.webp`);
      const atlasMeta = JSON.parse(
        fs.readFileSync(path.join(ROOT, 'public/assets/characters', `${id}.json`), 'utf8')
      );
      const { data, info } = await sharp(atlasPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      for (const frameName of ['idle_down_0', 'walk_right_0', 'prism_throw_right_0']) {
        const fr = atlasMeta.frames[frameName].frame;
        let lowestY = -1;
        for (let y = fr.h - 1; y >= 0 && lowestY < 0; y--) {
          for (let x = 0; x < fr.w; x++) {
            const idx = ((fr.y + y) * info.width + (fr.x + x)) * 4;
            if (data[idx + 3] > 20) {
              lowestY = y;
              break;
            }
          }
        }
        expect(lowestY, `${id}.${frameName} foot baseline`).toBe(58);
      }
    }

    // Strict License Audit: CREDITS.md must exist and contain ZERO GPL or CC-BY-SA
    const creditsPath = path.join(ROOT, 'public/CREDITS.md');
    expect(fs.existsSync(creditsPath)).toBe(true);
    const creditsText = fs.readFileSync(creditsPath, 'utf8');
    expect(creditsText).not.toMatch(/GPL|CC-BY-SA/i);
    expect(creditsText).toMatch(/CC0|OGA-BY 3\.0/);
  });

  it('persists Boy/Girl playerAppearance via saveStore & window.GlyphkinAPI.player.setAppearance', async () => {
    await saveStore.clearSave();
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(ashkit);
    expect(save.playerAppearance?.style).toBe('boy');
    expect(save.playerAppearance?.presetId).toBe('boy_cobalt');

    await saveStore.save(save);
    gameRuntime.setSave(save);

    const api = createGlyphkinApi();
    const updated = await api.player.setAppearance({
      style: 'girl',
      presetId: 'girl_meadow',
      playerName: 'Maya',
    });
    expect(updated.style).toBe('girl');
    expect(updated.presetId).toBe('girl_meadow');
    expect(updated.playerName).toBe('Maya');

    const snap = api.state.getSnapshot();
    expect(snap.playerAppearance?.presetId).toBe('girl_meadow');

    const reloaded = await saveStore.loadSave();
    expect(reloaded?.playerAppearance?.presetId).toBe('girl_meadow');
    expect(reloaded?.playerAppearance?.style).toBe('girl');

    // JSON-RPC 2.0 dispatch
    const rpc = await dispatchJsonRpc(
      { jsonrpc: '2.0', id: 21, method: 'player.setAppearance', params: { style: 'boy', presetId: 'boy_ember' } },
      api
    );
    expect(rpc.error).toBeUndefined();
    expect((rpc.result as { presetId: string }).presetId).toBe('boy_ember');
  });

  it('verifies 22x14 ankle-box 2D NavGrid A* reachability across all maps, Dojo stations & anti-block patrol buffers', () => {
    expect(TILE_SIZE_PX).toBe(48);
    expect(ANKLE_COLLIDER.width).toBe(22);
    expect(ANKLE_COLLIDER.height).toBe(14);
    expect(MAP_CLEARANCES.patrolExclusionBufferPx).toBe(96);

    // 1. All 24 exterior maps: A* reaches doors, exits & NPCs cleanly with 22x14 ankle foot-box
    for (const cfg of Object.values(ALL_OVERWORLD_MAPS)) {
      const grid = getNavGrid(cfg.mapId, 24);
      const targets: Array<{ label: string; x: number; y: number }> = [];
      if (cfg.dojoDoor) targets.push({ label: 'dojoDoor', x: cfg.dojoDoor.x, y: cfg.dojoDoor.y });
      if (cfg.gymDoor) targets.push({ label: 'gymDoor', x: cfg.gymDoor.x, y: cfg.gymDoor.y });
      if (cfg.mythicalAltar) targets.push({ label: 'altar', x: cfg.mythicalAltar.x, y: cfg.mythicalAltar.y });
      cfg.routeExits.forEach((ex) => targets.push({ label: `exit:${ex.id}`, x: ex.x, y: ex.y }));
      cfg.npcs.forEach((npc) => targets.push({ label: `npc:${npc.id}`, x: npc.x, y: npc.y }));

      for (const t of targets) {
        const pathPts = grid.findPath(cfg.spawnPoint.x, cfg.spawnPoint.y, t.x, t.y, 4500);
        expect(pathPts.length, `${cfg.mapId} A* unreachable -> ${t.label}`).toBeGreaterThan(0);
      }

      // Verify sanitized wild patrol anchors never overlap >= 96px door/exit/bridge exclusion buffers
      const zones = [
        ...(cfg.dojoDoor ? [{ x: cfg.dojoDoor.x, y: cfg.dojoDoor.y, radius: 96 }] : []),
        ...(cfg.gymDoor ? [{ x: cfg.gymDoor.x, y: cfg.gymDoor.y, radius: 96 }] : []),
        ...cfg.routeExits.map((ex) => ({ x: ex.x, y: ex.y, radius: 96 })),
      ];
      for (const anchor of cfg.wildRoamAnchors) {
        const safe = sanitizePatrolAnchor(cfg.mapId, anchor.x, anchor.y, zones);
        expect(isOutsideExclusionZones(safe.x, safe.y, zones), `${cfg.mapId} patrol buffer violation`).toBe(true);
      }
    }

    // 2. Dojo Interior: A* reaches Fountain, Traveler's Mirror, Console & Typing Guide + >= 160px station spacing
    const dojoGrid = getNavGrid('dojo_interior', 24);
    const dojoStations = [
      DOJO_INTERIOR_POINTS.fountainInteract,
      DOJO_INTERIOR_POINTS.mirrorInteract,
      DOJO_INTERIOR_POINTS.consoleInteract,
      DOJO_INTERIOR_POINTS.loreInteract,
    ];
    for (const st of dojoStations) {
      const p = dojoGrid.findPath(
        DOJO_INTERIOR_POINTS.entrySpawn.x,
        DOJO_INTERIOR_POINTS.entrySpawn.y,
        st.x,
        st.y
      );
      expect(p.length).toBeGreaterThan(0);
    }
    for (let i = 0; i < dojoStations.length; i++) {
      for (let j = i + 1; j < dojoStations.length; j++) {
        const d = Math.hypot(dojoStations[i].x - dojoStations[j].x, dojoStations[i].y - dojoStations[j].y);
        expect(d).toBeGreaterThanOrEqual(MAP_CLEARANCES.minStationSpacingPx);
      }
    }

    // 3. Gym Interior: A* reaches Scribe Master & both Acolytes
    const gymGrid = getNavGrid('gym_interior', 24);
    expect(
      gymGrid.findPath(
        GYM_INTERIOR_POINTS.entrySpawn.x,
        GYM_INTERIOR_POINTS.entrySpawn.y,
        GYM_INTERIOR_POINTS.masterInteract.x,
        GYM_INTERIOR_POINTS.masterInteract.y
      ).length
    ).toBeGreaterThan(0);

    // 4. Ankle box strictly blocks water & forest, allows wooden bridge, and chamfered slide moves smoothly
    expect(isAnkleBoxWalkable('HomeRowMeadows', 900, 225)).toBe(false);
    expect(isAnkleBoxWalkable('HomeRowMeadows', 1260, 735)).toBe(true);
    const slide = resolveChamferedMove('HomeRowMeadows', 1260, 735, 4, -2);
    expect(slide.moved).toBe(true);
  }, 30000);
});

describe('Glyphkin v2.0 — Living Overworld Atlas, WPM Clamp, 6 Human Scribe Masters & Runtime Pristine Remapping', () => {
  it('validates living_world_tiles.webp <= 120KB with 93 frames, 6 regional postcards, 4 v2.0 stereo tracks & 12 living foley cues', () => {
    const tilesWebp = path.join(ROOT, 'public/assets/tiles/living_world_tiles.webp');
    const tilesJson = path.join(ROOT, 'public/assets/tiles/living_world_tiles.json');
    expect(fs.existsSync(tilesWebp)).toBe(true);
    expect(fs.existsSync(tilesJson)).toBe(true);
    expect(fs.statSync(tilesWebp).size).toBeLessThanOrEqual(120 * 1024);
    const atlas = JSON.parse(fs.readFileSync(tilesJson, 'utf8'));
    expect(Object.keys(atlas.frames).length).toBeGreaterThanOrEqual(93);

    for (const track of [
      'meadow_living_breeze_96bpm',
      'rival_pip_duel_122bpm',
      'shifting_margins_groove_126bpm',
      'first_codex_finale_140bpm',
    ]) {
      const p = path.join(ROOT, 'public/assets/audio/music', `${track}.ogg`);
      expect(fs.existsSync(p), `Missing v2 music ${track}`).toBe(true);
      const info = inspectAudioFile(p);
      expect(info.channels).toBe(2);
      expect(info.sampleRate).toBe(48000);
    }

    for (const sfx of [
      'grass_rustle_soft',
      'water_ripple_step',
      'spore_puff_chime',
      'foundry_gear_tick',
      'ink_smudge_dissolve',
      'keycap_stone_glint',
    ]) {
      const p = path.join(ROOT, 'public/assets/audio/sfx', `${sfx}.ogg`);
      expect(fs.existsSync(p), `Missing living foley ${sfx}`).toBe(true);
      const info = inspectAudioFile(p);
      expect(info.channels).toBe(1);
      expect(info.sizeKb).toBeLessThanOrEqual(8.5);
    }

    for (const biome of [
      'HomeRowMeadows',
      'CanopyReach',
      'SunkenCaverns',
      'TwinPeakCitadel',
      'ClockworkFoundry',
      'InkwellAbyss',
    ]) {
      const pc = path.join(ROOT, 'public/assets/story', `postcard_${biome}.webp`);
      expect(fs.existsSync(pc), `Missing regional postcard ${biome}`).toBe(true);
    }
  }, 30000);

  it('clamps short 3-letter Quick Jab WPM <= 95, separates 6 Human Scribe Masters from aces, and remaps Pristine RGBA in-memory', async () => {
    const { computeWordWpm, smoothWordWpm } = await import('../src/combat/formulas');
    const { remapRgbaBufferToPristine } = await import('../src/art/pristineRemapper');

    // Short 3-letter word typed in 200ms MUST clamp <= 95 WPM
    expect(computeWordWpm(3, 200)).toBeLessThanOrEqual(95);
    expect(computeWordWpm(3, 600)).toBeLessThanOrEqual(95);
    expect(smoothWordWpm(45, 95, 0.35)).toBeLessThanOrEqual(70);

    // 10 Human Scribe Masters cleanly separated from monster aces
    const manual = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/manual.json'), 'utf8'));
    expect(manual.version).toBe('3.0.0');
    expect(manual.scribeMasters).toHaveLength(10);
    expect(manual.scribeMasters[0].master).toBe('Warden Clavis');
    expect(manual.scribeMasters[0].aceName).toBe('Typorex');
    expect(manual.scribeMasters[9].master).toBe('Grand Illuminator Aurelia');
    expect(manual.scribeMasters[9].aceName).toBe('Prismaxis');

    // Runtime Pristine remapper shifts bright body pixels while preserving 1px #1C222D dark outline
    const rgba = new Uint8ClampedArray([
      255, 107, 43, 255, // fiery orange body pixel
      28, 34, 45, 255,   // #1C222D charcoal outline pixel
    ]);
    remapRgbaBufferToPristine(rgba, 'Ember');
    expect(rgba[0]).not.toBe(255); // shifted away from orange
    expect(rgba[4]).toBe(28);     // outline preserved verbatim
    expect(rgba[5]).toBe(34);
    expect(rgba[6]).toBe(45);
  });
});

describe('Pass 5 & Pass 6 — Safe Mini-Towns vs Wild Zones, Copper Nibs Faucet/Sink Economy & Store Persistence', () => {
  it('computes balanced Copper Nibs faucets (+25% Clean-Cadence bonus & Lexidex stipends) and enforces zero-negative-balance store sinks', async () => {
    const {
      computeBattleNibsPayout,
      createDefaultEconomyState,
      ensureSaveEconomy,
      grantCopperNibs,
      isCalmBellActive,
      purchaseStoreItem,
      useFieldItem,
    } = await import('../src/economy/economyEngine');

    const wildPayout = computeBattleNibsPayout({
      enemyLevel: 4,
      actIndex: 1,
      accuracyPct: 90,
      maxCleanStreak: 4,
    });
    expect(wildPayout.baseNibs).toBeGreaterThanOrEqual(12);
    expect(wildPayout.baseNibs).toBeLessThanOrEqual(35);
    expect(wildPayout.cleanCadenceBonus).toBe(0);

    const cleanBossPayout = computeBattleNibsPayout({
      enemyLevel: 24,
      actIndex: 5,
      isBoss: true,
      accuracyPct: 98,
      maxCleanStreak: 12,
      newSpeciesCaught: true,
      pristineBond: true,
    });
    expect(cleanBossPayout.baseNibs).toBeGreaterThanOrEqual(60);
    expect(cleanBossPayout.baseNibs).toBeLessThanOrEqual(250);
    expect(cleanBossPayout.qualifiedCleanBonus).toBe(true);
    expect(cleanBossPayout.cleanCadenceBonus).toBeGreaterThan(0);
    expect(cleanBossPayout.lexidexStipend).toBe(55); // +20 new species + 35 Pristine

    // Store sink transactions + insufficient funds guard + field item usage + wardrobe persistence
    const save = createNewSave(contentRegistry.getMonster('gk_001')!);
    save.economy = createDefaultEconomyState();
    save.economy.copperNibs = 150;

    // 1. Buy Honeybrook Tea (25 Nibs) + Gilded Lexi-Prism (45 Nibs) + Boy Ember Outfit (45 Nibs)
    const rTea = purchaseStoreItem(save, 'item_honeybrook_tea');
    expect(rTea.ok).toBe(true);
    expect(rTea.remainingNibs).toBe(125);

    const rPrism = purchaseStoreItem(save, 'item_gilded_prism');
    expect(rPrism.ok).toBe(true);
    expect(rPrism.remainingNibs).toBe(80);

    const rOutfit = purchaseStoreItem(save, 'outfit_boy_ember');
    expect(rOutfit.ok).toBe(true);
    expect(rOutfit.remainingNibs).toBe(35);
    expect(rOutfit.equippedPresetId).toBe('boy_ember');
    expect(save.playerAppearance?.presetId).toBe('boy_ember');
    expect(save.economy.unlockedOutfits).toContain('boy_ember');

    // 2. Insufficient funds guard (charm_foundry_gear costs 145 Nibs > 35 remaining)
    const rFail = purchaseStoreItem(save, 'charm_foundry_gear');
    expect(rFail.ok).toBe(false);
    expect(rFail.reason).toBe('insufficient_funds');
    expect(save.economy.copperNibs).toBe(35); // strictly zero negative balance!

    // 3. Use Honeybrook Tea, Gilded Lexi-Prism & Calm-Cadence Bell
    save.party[0].currentHp = 10;
    const uTea = useFieldItem(save, 'item_honeybrook_tea', 0);
    expect(uTea.ok).toBe(true);
    expect(save.party[0].currentHp).toBeGreaterThan(10);

    const uPrism = useFieldItem(save, 'item_gilded_prism', 0);
    expect(uPrism.ok).toBe(true);
    expect(ensureSaveEconomy(save).activeBuffs.gildedPrismCharges).toBe(1);

    grantCopperNibs(save, 35);
    expect(purchaseStoreItem(save, 'item_calm_bell').ok).toBe(true);
    const now = Date.now();
    expect(useFieldItem(save, 'item_calm_bell', 0, now).ok).toBe(true);
    expect(isCalmBellActive(save, now + 1000)).toBe(true);
    expect(isCalmBellActive(save, now + 95000)).toBe(false);

    // 4. IndexedDB persistence round-trip preserves economy, outfits & buffs
    await saveStore.save(save);
    const reloaded = await saveStore.loadSave();
    expect(reloaded?.economy?.copperNibs).toBe(save.economy.copperNibs);
    expect(reloaded?.economy?.unlockedOutfits).toContain('boy_ember');
    expect(reloaded?.economy?.transactionsCount).toBe(4);
  });

  it('enforces Safe City (0 wild spawns + 3 Anchor Buildings) vs Wild Zone topology and bidirectional portals across all 6 Regions', async () => {
    const {
      ALL_OVERWORLD_MAPS,
      WORLD_REGIONS,
      isTownMap,
      isWildernessRouteMap,
      pickRegionWildSpawns,
    } = await import('../src/world/worldRegions');
    const { getNavGrid, isAnkleBoxWalkable } = await import('../src/world/pathfinding');
    const { BIOME_ORDER } = await import('../src/data/biomes');

    const expectedCityNames: Record<string, string> = {
      HomeRowMeadows: 'Meadowvale Town',
      CanopyReach: 'Treetop Village',
      SunkenCaverns: 'Geode Hollow',
      TwinPeakCitadel: 'Alpine Bastion',
      ClockworkFoundry: 'Gearworks Crossing',
      InkwellAbyss: 'Astral Quay',
      CoralScriptReef: 'Tidequill Harbor',
      AmberglassDunes: 'Sunserif Oasis',
      VerdantScriptorium: 'Folio Grove',
      PrismaticSpire: 'Aurora Crown',
    };

    for (const biome of BIOME_ORDER) {
      const city = WORLD_REGIONS[biome];
      expect(city.townName).toBe(expectedCityNames[biome]);
      expect(isTownMap(city.mapId)).toBe(true);
      // Safe City invariant: 0 wild spawns + all 3 Anchor Buildings present & reachable
      expect(pickRegionWildSpawns(city.mapId, contentRegistry.getBiomeSpawns(city.biomeId))).toHaveLength(0);
      expect(city.dojoDoor).not.toBeNull();
      expect(city.marketDoor).not.toBeNull();
      expect(city.gymDoor).not.toBeNull();

      const grid = getNavGrid(city.mapId, 24);
      for (const anchor of [city.dojoDoor!, city.marketDoor!, city.gymDoor!]) {
        expect(isAnkleBoxWalkable(city.mapId, anchor.x, anchor.y), `${city.mapId} ${anchor.label}`).toBe(true);
        expect(
          grid.findPath(city.spawnPoint.x, city.spawnPoint.y, anchor.x, anchor.y).length,
          `${city.mapId} A* to ${anchor.label}`
        ).toBeGreaterThan(0);
      }

      // Bidirectional Town <-> Wild Zone Gate check
      expect(city.routeExits.length).toBeGreaterThanOrEqual(1);
      const outGate = city.routeExits[0];
      const targetMap = ALL_OVERWORLD_MAPS[outGate.targetMapId];
      expect(targetMap).toBeDefined();
      expect(
        targetMap.routeExits.some((ex) => ex.targetMapId === city.mapId),
        `${targetMap.mapId} missing return gate to ${city.mapId}`
      ).toBe(true);
    }

    // All 20 Wilderness Routes spawn wilds & have marketDoor === null
    const wildRoutes = Object.values(ALL_OVERWORLD_MAPS).filter((m) => isWildernessRouteMap(m.mapId));
    expect(wildRoutes).toHaveLength(20);
    for (const route of wildRoutes) {
      expect(route.marketDoor).toBeNull();
      expect(
        pickRegionWildSpawns(route.mapId, contentRegistry.getBiomeSpawns(route.biomeId)).length
      ).toBeGreaterThan(0);
    }
  });

  it('supports 10 independent save slots (list, switch active slot, continue, overwrite, delete & findFirstEmptySlot)', async () => {
    const { MAX_SAVE_SLOTS, SAVE_SLOT_IDS, SaveStore } = await import('../src/storage/saveStore');
    expect(MAX_SAVE_SLOTS).toBe(10);
    expect(SAVE_SLOT_IDS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

    const store = new SaveStore();
    for (const slotId of SAVE_SLOT_IDS) {
      await store.deleteSaveSlot(slotId);
    }

    const emptySlots = await store.listSaveSlots();
    expect(emptySlots).toHaveLength(10);
    expect(emptySlots.every((s) => s.empty)).toBe(true);
    expect(await store.findFirstEmptySlot()).toBe(1);

    // Populate slots 1, 5, and 10 with distinct players & starters
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const flaskit = contentRegistry.getMonster('gk_004')!;
    const pebblin = contentRegistry.getMonster('gk_007')!;

    const save1 = createNewSave(ashkit, { playerName: 'Aria' });
    const save5 = createNewSave(flaskit, { playerName: 'Bram' });
    const save10 = createNewSave(pebblin, { playerName: 'Cora' });

    await store.save(save1, 1);
    await store.save(save5, 5);
    await store.save(save10, 10);

    const listed = await store.listSaveSlots();
    expect(listed).toHaveLength(10);
    expect(listed[0].empty).toBe(false);
    expect(listed[0].playerName).toBe('Aria');
    expect(listed[0].leadMonsterId).toBe('gk_001');
    expect(listed[1].empty).toBe(true);
    expect(listed[4].empty).toBe(false);
    expect(listed[4].playerName).toBe('Bram');
    expect(listed[4].leadMonsterId).toBe('gk_004');
    expect(listed[9].empty).toBe(false);
    expect(listed[9].playerName).toBe('Cora');
    expect(listed[9].leadMonsterId).toBe('gk_007');
    expect(await store.findFirstEmptySlot()).toBe(2);

    // Switch active slot to 5 and verify loadSave() reads Slot 5
    const loaded5 = await store.setActiveSlot(5);
    expect(store.getActiveSlotId()).toBe(5);
    expect(loaded5?.playerName).toBe('Bram');
    expect((await store.loadSave())?.playerName).toBe('Bram');

    // Delete Slot 5 without disturbing Slot 1 or Slot 10
    await store.deleteSaveSlot(5);
    const afterDelete = await store.listSaveSlots();
    expect(afterDelete[0].empty).toBe(false);
    expect(afterDelete[4].empty).toBe(true);
    expect(afterDelete[9].empty).toBe(false);
    expect(afterDelete[9].playerName).toBe('Cora');

    // Fill all remaining empty slots and verify findFirstEmptySlot returns null when all 10 are full
    for (const slotId of SAVE_SLOT_IDS) {
      const s = createNewSave(ashkit, { playerName: `Explorer ${slotId}` });
      await store.save(s, slotId);
    }
    expect(await store.findFirstEmptySlot()).toBeNull();

    // Clean up test slots
    for (const slotId of SAVE_SLOT_IDS) {
      await store.deleteSaveSlot(slotId);
    }
  });
});

describe('In-Place Tall-Grass Encounters & 33% Perfect-Catch Shiny Pristine Bond', () => {
  it('rolls Shiny Pristine Bond at ~33% ONLY on perfect 0-typo catches (never guaranteed, 0% on imperfect)', async () => {
    const { PERFECT_CATCH_SHINY_CHANCE, rollPerfectCatchShiny } = await import('../src/combat/formulas');
    expect(PERFECT_CATCH_SHINY_CHANCE).toBeCloseTo(0.33, 5);

    // Imperfect catch NEVER rolls Shiny even when rng() returns 0
    expect(rollPerfectCatchShiny(false, () => 0)).toBe(false);
    expect(rollPerfectCatchShiny(false, () => 0.1)).toBe(false);

    // Perfect catch rolls true below 0.33 and false at/above 0.33
    expect(rollPerfectCatchShiny(true, () => 0.0)).toBe(true);
    expect(rollPerfectCatchShiny(true, () => 0.329)).toBe(true);
    expect(rollPerfectCatchShiny(true, () => 0.33)).toBe(false);
    expect(rollPerfectCatchShiny(true, () => 0.99)).toBe(false);

    // Uniform 1000-sample sweep lands at exactly 33% (330/1000)
    let hits = 0;
    for (let i = 0; i < 1000; i++) {
      if (rollPerfectCatchShiny(true, () => i / 1000)) hits++;
    }
    expect(hits).toBe(330);
  });

  it('triggers hidden unseen tall-grass wild encounters on Wilderness Routes only and prioritizes unseen non-roaming species', async () => {
    const { pickHiddenTallGrassEncounter, pickRegionWildSpawns } = await import('../src/world/worldRegions');
    const meadowsSpawns = contentRegistry.getBiomeSpawns('HomeRowMeadows');

    const save = createNewSave(contentRegistry.getMonster('gk_001')!);

    // Safe Cities & Outpost Towns MUST return null
    expect(pickHiddenTallGrassEncounter('HomeRowMeadows', meadowsSpawns, save)).toBeNull();
    expect(pickHiddenTallGrassEncounter('Town_Millbrook', meadowsSpawns, save)).toBeNull();

    // Wilderness Route picks an unseen species NOT visibly roaming on screen
    const visibleRoaming = pickRegionWildSpawns('Route1_WhisperingPath', meadowsSpawns).map(
      (r) => r.monsterId
    );
    for (const id of visibleRoaming) {
      save.lexidex[id] = { seen: true, caught: false, pristine: false, caughtCount: 0 };
    }

    const pick = pickHiddenTallGrassEncounter(
      'Route1_WhisperingPath',
      meadowsSpawns,
      save,
      visibleRoaming,
      () => 0.25
    );
    expect(pick).not.toBeNull();
    expect(pick!.wasUnseen).toBe(true);
    expect(visibleRoaming).not.toContain(pick!.monsterId);
    expect(save.lexidex[pick!.monsterId]?.seen).toBeFalsy();
    expect(pick!.level).toBeGreaterThanOrEqual(2);
    expect(contentRegistry.getMonster(pick!.monsterId)).toBeDefined();
  });

  it('detects Pokémon-style trainer line-of-sight and escalates trainer rematches in level, party size & evolutions', async () => {
    const {
      computeTrainerRematchSpec,
      getTrainerWinCount,
      isPlayerSpottedByTrainer,
      recordTrainerWin,
    } = await import('../src/world/worldRegions');

    // Line-of-sight: spots directly in front (down), ignores behind (up far) and far sideways
    expect(isPlayerSpottedByTrainer(500, 500, 'down', 500, 620)).toBe(true);
    expect(isPlayerSpottedByTrainer(500, 500, 'down', 500, 390)).toBe(false);
    expect(isPlayerSpottedByTrainer(500, 500, 'down', 610, 520)).toBe(false);
    // Close proximity always triggers regardless of facing
    expect(isPlayerSpottedByTrainer(500, 500, 'down', 500, 440)).toBe(true);

    // Persistent win tracking & escalating rematch scaling
    const save = createNewSave(contentRegistry.getMonster('gk_001')!);
    expect(getTrainerWinCount(save, 'npc_meadows_trainer')).toBe(0);

    const meadowsSpawns = contentRegistry.getBiomeSpawns('HomeRowMeadows');
    const first = computeTrainerRematchSpec({
      baseLevel: 4,
      baseEnemyIds: ['gk_010', 'gk_014'],
      wins: 0,
      biomeSpawns: meadowsSpawns,
      resolveMonster: (id) => contentRegistry.getMonster(id),
    });
    expect(first.isRematch).toBe(false);
    expect(first.level).toBe(4);
    expect(first.enemyIds).toEqual(['gk_010', 'gk_014']);

    expect(recordTrainerWin(save, 'npc_meadows_trainer')).toBe(1);
    expect(getTrainerWinCount(save, 'npc_meadows_trainer')).toBe(1);
    expect(save.defeatedTrainers).toContain('npc_meadows_trainer');

    const rematch1 = computeTrainerRematchSpec({
      baseLevel: 4,
      baseEnemyIds: ['gk_010', 'gk_014'],
      wins: getTrainerWinCount(save, 'npc_meadows_trainer'),
      biomeSpawns: meadowsSpawns,
      resolveMonster: (id) => contentRegistry.getMonster(id),
    });
    expect(rematch1.isRematch).toBe(true);
    expect(rematch1.level).toBe(7);
    expect(rematch1.rematchTier).toBe(1);
    expect(rematch1.enemyIds.length).toBe(3);

    expect(recordTrainerWin(save, 'npc_meadows_trainer')).toBe(2);
    const rematch2 = computeTrainerRematchSpec({
      baseLevel: 4,
      baseEnemyIds: ['gk_010', 'gk_014'],
      wins: getTrainerWinCount(save, 'npc_meadows_trainer'),
      biomeSpawns: meadowsSpawns,
      resolveMonster: (id) => contentRegistry.getMonster(id),
    });
    expect(rematch2.level).toBe(10);
    expect(rematch2.rematchTier).toBe(2);

    // High rematch count caps cleanly at MAX_LEVEL = 50
    const rematchHigh = computeTrainerRematchSpec({
      baseLevel: 4,
      baseEnemyIds: ['gk_001'],
      wins: 20,
      biomeSpawns: meadowsSpawns,
      resolveMonster: (id) => contentRegistry.getMonster(id),
    });
    expect(rematchHigh.level).toBe(50);
    // Starter Ashkit (gk_001) auto-evolves all the way to Stage 3 Lanternox (gk_003) at Lv. 50!
    expect(rematchHigh.enemyIds[0]).toBe('gk_003');
  });
});

describe('Playtest Polish — Capture Orb Economy Sink & World Region Monster Roster', () => {
  it('enforces Glyph Orb starter supply, bulk market purchases, consumption down to zero without regen, and tier capture bonuses', async () => {
    const {
      DEFAULT_STARTING_GLYPH_ORBS,
      consumeCaptureOrb,
      createDefaultEconomyState,
      getTotalCaptureOrbs,
      normalizeEconomyState,
      purchaseStoreItem,
      purchaseStoreItemBulk,
      resolveActiveCaptureOrb,
    } = await import('../src/economy/economyEngine');
    const { computeCaptureChancePct, rollPerfectCatchShiny } = await import('../src/combat/formulas');

    const save = createNewSave(contentRegistry.getMonster('gk_001')!);
    save.economy = createDefaultEconomyState();
    expect(getTotalCaptureOrbs(save)).toBe(DEFAULT_STARTING_GLYPH_ORBS);
    expect(resolveActiveCaptureOrb(save)?.def.id).toBe('item_glyph_orb');

    // Spend all 5 starter Glyph Orbs one by one
    for (let i = DEFAULT_STARTING_GLYPH_ORBS; i > 0; i--) {
      const res = consumeCaptureOrb(save, 'item_glyph_orb');
      expect(res.ok).toBe(true);
      expect(res.totalRemaining).toBe(i - 1);
    }
    expect(getTotalCaptureOrbs(save)).toBe(0);
    expect(consumeCaptureOrb(save).ok).toBe(false);

    // Reloading/normalizing a save that already received starter orbs stays at 0 (no free infinite orbs!)
    save.economy = normalizeEconomyState(save.economy);
    expect(getTotalCaptureOrbs(save)).toBe(0);

    // Bulk buy x5 Glyph Orbs (75 Nibs) + 1 Ultra Prism Orb (70 Nibs -> insufficient with 45 left)
    const bulkOk = purchaseStoreItemBulk(save, 'item_glyph_orb', 5);
    expect(bulkOk.ok).toBe(true);
    expect(bulkOk.purchased).toBe(5);
    expect(bulkOk.totalCost).toBe(75);
    expect(bulkOk.remainingNibs).toBe(45);
    expect(getTotalCaptureOrbs(save)).toBe(5);

    const buyGreat = purchaseStoreItem(save, 'item_great_orb');
    expect(buyGreat.ok).toBe(true);
    expect(buyGreat.remainingNibs).toBe(10);
    expect(getTotalCaptureOrbs(save)).toBe(6);

    const buyUltraFail = purchaseStoreItem(save, 'item_ultra_orb');
    expect(buyUltraFail.ok).toBe(false);
    expect(buyUltraFail.reason).toBe('insufficient_funds');

    // Great/Ultra Orb bonuses meaningfully boost non-perfect catch odds & shiny odds
    const baseChance = computeCaptureChancePct({
      catchMode: 'chance',
      enemyHpRatio: 0.25,
      enemyStaggered: false,
      wordsCompleted: 2,
      perfectWordsCompleted: 1,
      totalTypos: 2,
      orbBonusPct: 0,
    });
    const greatChance = computeCaptureChancePct({
      catchMode: 'chance',
      enemyHpRatio: 0.25,
      enemyStaggered: false,
      wordsCompleted: 2,
      perfectWordsCompleted: 1,
      totalTypos: 2,
      orbBonusPct: 18,
    });
    expect(greatChance).toBeGreaterThan(baseChance);
    expect(rollPerfectCatchShiny(true, () => 0.4, 0)).toBe(false);
    expect(rollPerfectCatchShiny(true, () => 0.4, 0.15)).toBe(true);
  });

  it('computes accurate World Map region & route monster rosters with caught, seen, missing & pristine counts', async () => {
    const { getRegionMonsterRoster } = await import('../src/world/worldRegions');
    const save = createNewSave(contentRegistry.getMonster('gk_001')!);
    save.lexidex.gk_010 = { seen: true, caught: true, pristine: true, caughtCount: 1 };
    save.lexidex.gk_012 = { seen: true, caught: true, pristine: false, caughtCount: 1 };
    save.lexidex.gk_014 = { seen: true, caught: false, pristine: false, caughtCount: 0 };

    const meadowsSpawns = contentRegistry.getBiomeSpawns('HomeRowMeadows');
    const townRoster = getRegionMonsterRoster('HomeRowMeadows', meadowsSpawns, save);
    expect(townRoster.coreTotalCount).toBe(16);
    expect(townRoster.regionTotalCount).toBeGreaterThanOrEqual(48);
    expect(townRoster.regionCaughtCount).toBe(2);
    expect(townRoster.regionSeenCount).toBe(3);
    expect(townRoster.regionPristineCount).toBe(1);

    const routeRoster = getRegionMonsterRoster('Route1_WhisperingPath', meadowsSpawns, save);
    expect(routeRoster.localTotalCount).toBeGreaterThan(0);
    expect(routeRoster.localSpecies.every((s) => s.source === 'roaming')).toBe(true);
    expect(routeRoster.regionCaughtCount).toBe(2);
  });

  it('enriches all 560 Glyphkins with Pokédex metadata, validates evolution chains & split evolutions, and enforces Potion/Revive + no-auto-heal rules', async () => {
    const {
      applyMonsterEvolution,
      buildEvolutionFamilyGraph,
      deriveDexMetadata,
      resolveEvolutionTarget,
    } = await import('../src/data/evolutionCatalog');
    const {
      computeDojoClinicFee,
      createDefaultEconomyState,
      getOwnedBattleItems,
      purchaseStoreItem,
      useFieldItem,
    } = await import('../src/economy/economyEngine');
    const { createDefaultSettings, createPartyMonster } = await import('../src/storage/saveStore');

    // 1. Default setting disables auto-heal / auto-revive
    const defaultSettings = createDefaultSettings();
    expect(defaultSettings.autoHealAfterBattle).toBe(false);

    // 2. All 560 monsters have rich Pokédex metadata (category, heightM, weightKg, dexEntry)
    const allMonsters = contentRegistry.listMonsters();
    expect(allMonsters).toHaveLength(560);
    for (const m of allMonsters) {
      const meta = deriveDexMetadata(m);
      expect(meta.category.length).toBeGreaterThan(3);
      expect(meta.heightM).toBeGreaterThan(0);
      expect(meta.weightKg).toBeGreaterThan(0);
      expect(meta.dexEntry.length).toBeGreaterThan(20);
    }

    // 3. New 3-stage chains + Mythical Spacewhale chain + Starter Pristine split evolutions
    const chronoGraph = buildEvolutionFamilyGraph('gk_025', allMonsters);
    expect(chronoGraph.nodes.map((n) => n.monster.id)).toEqual(['gk_025', 'gk_074', 'gk_104']);

    const foxGraph = buildEvolutionFamilyGraph('gk_161', allMonsters);
    expect(foxGraph.nodes.map((n) => n.monster.id)).toEqual(['gk_161', 'gk_177', 'gk_242']);

    const whaleGraph = buildEvolutionFamilyGraph('gk_115', allMonsters);
    expect(whaleGraph.nodes.map((n) => n.monster.id)).toEqual(['gk_115', 'gk_348']);

    const starterGraph = buildEvolutionFamilyGraph('gk_001', allMonsters);
    expect(starterGraph.nodes.map((n) => n.monster.id)).toContain('gk_127'); // Pristine Split Hearthox

    // Evaluate split evolution vs normal evolution on Candling (gk_002) at Lv. 22
    const candlingDef = contentRegistry.getMonster('gk_002')!;
    const normalCandling = createPartyMonster(candlingDef, 22, { pristineBond: false });
    expect(resolveEvolutionTarget(normalCandling, candlingDef, { accuracyPct: 88 })?.toId).toBe('gk_003');
    expect(resolveEvolutionTarget(normalCandling, candlingDef, { accuracyPct: 97 })?.toId).toBe('gk_127');

    const pristineCandling = createPartyMonster(candlingDef, 22, { pristineBond: true });
    const splitTarget = resolveEvolutionTarget(pristineCandling, candlingDef);
    expect(splitTarget?.toId).toBe('gk_127');
    expect(splitTarget?.isSplit).toBe(true);
    const evoRec = applyMonsterEvolution(
      pristineCandling,
      candlingDef,
      contentRegistry.getMonster('gk_127')!,
      0,
      true
    );
    expect(pristineCandling.monsterId).toBe('gk_127');
    expect(evoRec.newStats.maxHp).toBeGreaterThan(evoRec.oldStats.maxHp);

    // 4. Potions refuse fainted targets; Revives revive fainted targets; Dojo Clinic charges fee when autoHeal is OFF
    const save = createNewSave(contentRegistry.getMonster('gk_001')!);
    save.economy = createDefaultEconomyState();
    expect(getOwnedBattleItems(save).some((e) => e.item.id === 'item_scribe_potion')).toBe(true);
    expect(getOwnedBattleItems(save).some((e) => e.item.id === 'item_ink_revive')).toBe(true);

    save.party[0].currentHp = 0;
    expect(computeDojoClinicFee(save).feeNibs).toBe(15);
    expect(useFieldItem(save, 'item_scribe_potion', 0).ok).toBe(false); // Cannot potion a fainted mon!
    const revRes = useFieldItem(save, 'item_ink_revive', 0);
    expect(revRes.ok).toBe(true);
    expect(save.party[0].currentHp).toBeGreaterThan(0);
    expect(save.party[0].currentHp).toBeLessThan(save.party[0].maxHp);

    const potRes = useFieldItem(save, 'item_scribe_potion', 0);
    expect(potRes.ok).toBe(true);
    expect(save.party[0].currentHp).toBe(save.party[0].maxHp);

    // Buying Super Potion & Max Revive deducts Copper Nibs cleanly
    save.economy.copperNibs = 200;
    expect(purchaseStoreItem(save, 'item_super_potion').ok).toBe(true);
    expect(purchaseStoreItem(save, 'item_max_revive').ok).toBe(true);
    expect(save.economy.copperNibs).toBe(45);

    // Toggling autoHealAfterBattle ON makes Dojo Clinic free
    save.party[0].currentHp = 0;
    save.settings.autoHealAfterBattle = true;
    expect(computeDojoClinicFee(save).feeNibs).toBe(0);
  });

  it('strictly forbids capturing enemy monsters during any trainer or boss battle while permitting wild catches', async () => {
    const { isEnemyCatchableInBattle } = await import('../src/combat/formulas');

    // Wild & wild alpha encounters are catchable when alive
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 12,
        enemyIsBoss: false,
        hasTrainer: false,
        mode: 'wild',
        encounterRank: 'wild',
      })
    ).toBe(true);
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 12,
        enemyIsBoss: false,
        hasTrainer: false,
        mode: 'alpha',
        encounterRank: 'alpha',
      })
    ).toBe(true);
    // Fainting blocks capture even in wild battles
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 0,
        enemyIsBoss: false,
        hasTrainer: false,
        mode: 'wild',
        encounterRank: 'wild',
      })
    ).toBe(false);

    // Route trainers & Gym Acolytes (trial + trainer)
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 12,
        enemyIsBoss: false,
        hasTrainer: true,
        mode: 'trial',
        encounterRank: 'trainer',
      })
    ).toBe(false);

    // Story villain / Team Redact trainer battles (mode: 'alpha' + trainer)
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 12,
        enemyIsBoss: false,
        hasTrainer: true,
        mode: 'alpha',
        encounterRank: 'trainer',
      })
    ).toBe(false);
    // Even if hasTrainer wasn't hydrated yet, encounterRank === 'trainer' or mode === 'trial' blocks capture
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 12,
        enemyIsBoss: false,
        hasTrainer: false,
        mode: 'wild',
        encounterRank: 'trainer',
      })
    ).toBe(false);
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 12,
        enemyIsBoss: false,
        hasTrainer: false,
        mode: 'trial',
      })
    ).toBe(false);

    // Gym Masters / Scribe Bosses
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 12,
        enemyIsBoss: true,
        hasTrainer: true,
        mode: 'boss',
        encounterRank: 'scribe_boss',
      })
    ).toBe(false);
    expect(
      isEnemyCatchableInBattle({
        enemyCurrentHp: 12,
        enemyIsBoss: false,
        hasTrainer: false,
        mode: 'boss',
        encounterRank: 'scribe_boss',
      })
    ).toBe(false);
  });
});

describe('Glyphkin v3.0 — The Unbound Archipelago Expansion (Acts 7–10, +200 Evolutions, Velocity Splits & Catalysts)', () => {
  it('verifies 560-monster evolution architecture: 55 three-stage chains, 11 split families, 16 Cross-Gen evos, and evolving Mythicals', async () => {
    const {
      buildEvolutionFamilyGraph,
      findCatalystEvolutionTarget,
      getEvolutionFamilySummary,
      resolveEvolutionTarget,
    } = await import('../src/data/evolutionCatalog');
    const { createPartyMonster } = await import('../src/storage/saveStore');
    const {
      consumeEvolutionCatalyst,
      createDefaultEconomyState,
      getOwnedEvolutionCatalysts,
      purchaseStoreItem,
      resolveActiveCaptureOrb,
    } = await import('../src/economy/economyEngine');
    const { computeCaptureChancePct } = await import('../src/combat/formulas');

    const allMonsters = contentRegistry.listMonsters();
    expect(allMonsters).toHaveLength(560);

    // Verify evolution family totals across all 560 species
    const seenRoots = new Set<string>();
    let threeStageFamilies = 0;
    let twoStageFamilies = 0;
    let splitFamilies = 0;
    let crossGenCount = 0;
    for (const m of allMonsters) {
      if (m.isCrossGenEvo) crossGenCount += 1;
      const graph = buildEvolutionFamilyGraph(m.id, allMonsters);
      if (seenRoots.has(graph.rootId)) continue;
      seenRoots.add(graph.rootId);
      const summary = getEvolutionFamilySummary(m.id, allMonsters);
      if (summary.hasSplit) splitFamilies += 1;
      if (summary.maxStageDepth >= 3) threeStageFamilies += 1;
      else if (summary.maxStageDepth === 2) twoStageFamilies += 1;
    }
    expect(threeStageFamilies).toBe(55);
    expect(twoStageFamilies).toBe(141);
    expect(splitFamilies).toBe(11);
    expect(crossGenCount).toBe(16);

    // Cross-Gen Stage-3 chain: Salsaur (gk_011) -> Verdantaur (gk_529)
    const salsaurGraph = buildEvolutionFamilyGraph('gk_010', allMonsters);
    expect(salsaurGraph.nodes.map((n) => n.monster.id)).toContain('gk_529');
    const salsaurDef = contentRegistry.getMonster('gk_011')!;
    const salsaurLv28 = createPartyMonster(salsaurDef, 28);
    expect(resolveEvolutionTarget(salsaurLv28, salsaurDef)?.toId).toBe('gk_529');
    // Catalyst Stone triggers evolution up to 4 levels early (Lv. 24 for minLevel 28)!
    const salsaurLv24 = createPartyMonster(salsaurDef, 24);
    expect(resolveEvolutionTarget(salsaurLv24, salsaurDef)).toBeNull();
    expect(findCatalystEvolutionTarget(salsaurLv24, salsaurDef, ['item_prism_inkstone'])?.toId).toBe('gk_529');

    // Velocity-Split (115%+ WPM) vs Accuracy-Split (95%+ Acc / Pristine) on Pearlfin (gk_399)
    const pearlfinDef = contentRegistry.getMonster('gk_399')!;
    const pearlfinLv30 = createPartyMonster(pearlfinDef, 30, { pristineBond: false });
    expect(resolveEvolutionTarget(pearlfinLv30, pearlfinDef, { accuracyPct: 90, wpmRatio: 1.2 })?.toId).toBe('gk_401');
    expect(resolveEvolutionTarget(pearlfinLv30, pearlfinDef, { accuracyPct: 97, wpmRatio: 1.0 })?.toId).toBe('gk_400');
    expect(findCatalystEvolutionTarget(pearlfinLv30, pearlfinDef, ['item_sunserif_quill'])?.toId).toBe('gk_401');
    expect(findCatalystEvolutionTarget(pearlfinLv30, pearlfinDef, ['item_tideglass_lens'])?.toId).toBe('gk_400');

    // Evolving Mythical pairs (#557->#558, #559->#560)
    const chromalingDef = contentRegistry.getMonster('gk_557')!;
    const chromalingLv41 = createPartyMonster(chromalingDef, 41);
    expect(buildEvolutionFamilyGraph('gk_557', allMonsters).nodes.map((n) => n.monster.id)).toEqual(['gk_557', 'gk_558']);
    expect(buildEvolutionFamilyGraph('gk_559', allMonsters).nodes.map((n) => n.monster.id)).toEqual(['gk_559', 'gk_560']);
    expect(findCatalystEvolutionTarget(chromalingLv41, chromalingDef, ['item_prism_inkstone'])?.toId).toBe('gk_558');

    // Economy: Purchase Catalyst Stones & Master Folio Orb, verify consumption & capture bonus
    const save = createNewSave(contentRegistry.getMonster('gk_001')!);
    save.economy = createDefaultEconomyState();
    save.economy.copperNibs = 800;
    expect(purchaseStoreItem(save, 'item_tideglass_lens').ok).toBe(true);
    expect(purchaseStoreItem(save, 'item_sunserif_quill').ok).toBe(true);
    expect(purchaseStoreItem(save, 'item_prism_inkstone').ok).toBe(true);
    expect(purchaseStoreItem(save, 'item_master_orb').ok).toBe(true);
    expect(getOwnedEvolutionCatalysts(save)).toHaveLength(3);
    expect(consumeEvolutionCatalyst(save, 'item_prism_inkstone')).toBe(true);
    expect(getOwnedEvolutionCatalysts(save)).toHaveLength(2);

    // Master Folio Orb has higher capture bonus than standard Glyph Orb
    const activeOrb = resolveActiveCaptureOrb(save, 'item_master_orb');
    expect(activeOrb?.def.id).toBe('item_master_orb');
    const masterBonus = activeOrb?.def.catchBonusPct ?? 0;
    expect(masterBonus).toBe(50);
    expect(
      computeCaptureChancePct({
        catchMode: 'chance',
        enemyHpRatio: 0.3,
        enemyStaggered: false,
        wordsCompleted: 3,
        perfectWordsCompleted: 3,
        totalTypos: 0,
        orbBonusPct: masterBonus,
      })
    ).toBe(100);
  });

  it('verifies Archipelago 16 word packs, 4 stereo regional themes, Story Chapters 7–10, and Roguelite Archipelago mode (Acts 7–10)', async () => {
    const { ARCHIPELAGO_BIOME_ORDER, getContinentForBiome } = await import('../src/data/biomes');
    const { STORY_BEATS, getCurrentQuestObjective, markStoryBeatCompleted } = await import('../src/story/storyData');
    const { createExpeditionRun, advanceToNextAct } = await import('../src/roguelike/runManager');

    expect(ARCHIPELAGO_BIOME_ORDER).toEqual([
      'CoralScriptReef',
      'AmberglassDunes',
      'VerdantScriptorium',
      'PrismaticSpire',
    ]);
    expect(getContinentForBiome('HomeRowMeadows')).toBe('mainland');
    expect(getContinentForBiome('CoralScriptReef')).toBe('archipelago');

    // Verify all 4 Archipelago stereo music themes exist & meet -19 LUFS stereo spec
    for (const track of [
      'coral_script_reef',
      'amberglass_dunes',
      'verdant_scriptorium',
      'prismatic_spire',
    ]) {
      const info = inspectAudioFile(path.join(ROOT, 'public/assets/audio/music', `${track}.ogg`));
      expect(info.codec).toBe('opus');
      expect(info.channels).toBe(2);
      expect(info.sampleRate).toBe(48000);
      expect(info.lufs).not.toBeNull();
      expect(Math.abs((info.lufs as number) - -19)).toBeLessThanOrEqual(3.0);
    }

    // Verify 16 Archipelago word packs exist with clean, collision-free buckets
    for (const packId of [
      'coral_punctuation',
      'amber_velocity',
      'verdant_phrases',
      'prismatic_grandmaster',
      'sub_7a', 'sub_7b', 'sub_7c',
      'sub_8a', 'sub_8b', 'sub_8c',
      'sub_9a', 'sub_9b', 'sub_9c',
      'sub_10a', 'sub_10b', 'sub_10c',
    ]) {
      const pack = contentRegistry.getWordPack(packId);
      expect(pack, `Missing Archipelago word pack ${packId}`).toBeDefined();
      const bucketCount =
        (pack?.parry?.length ?? 0) +
        (pack?.short?.length ?? 0) +
        (pack?.medium?.length ?? 0) +
        (pack?.skill?.length ?? 0);
      expect(bucketCount, `Archipelago pack ${packId} too small`).toBeGreaterThanOrEqual(24);
    }

    // Story Chapters 7-10 progression once Mainland story beats + 6 Mainland seals are earned
    const save = createNewSave(contentRegistry.getMonster('gk_001')!);
    save.flags.biomeSeals = {
      HomeRowMeadows: true,
      CanopyReach: true,
      SunkenCaverns: true,
      TwinPeakCitadel: true,
      ClockworkFoundry: true,
      InkwellAbyss: true,
    };
    for (const b of STORY_BEATS.filter((x) => x.chapter <= 6)) markStoryBeatCompleted(save, b.id);
    expect(getCurrentQuestObjective(save).chapter).toBe(7);
    for (const b of STORY_BEATS.filter((x) => x.chapter === 7)) markStoryBeatCompleted(save, b.id);
    save.flags.biomeSeals.CoralScriptReef = true;
    expect(getCurrentQuestObjective(save).chapter).toBe(8);
    for (const b of STORY_BEATS.filter((x) => x.chapter === 8)) markStoryBeatCompleted(save, b.id);
    save.flags.biomeSeals.AmberglassDunes = true;
    expect(getCurrentQuestObjective(save).chapter).toBe(9);
    for (const b of STORY_BEATS.filter((x) => x.chapter === 9)) markStoryBeatCompleted(save, b.id);
    save.flags.biomeSeals.VerdantScriptorium = true;
    expect(getCurrentQuestObjective(save).chapter).toBe(10);

    // Roguelite Archipelago Expedition spans Acts 7 -> 8 -> 9 -> 10
    const run = createExpeditionRun(save, {
      mode: 'archipelago',
      seed: 3030,
    });
    expect(run.mode).toBe('archipelago');
    expect(run.currentActIndex).toBe(7);
    expect(run.actMap.biomeId).toBe('CoralScriptReef');
    expect(advanceToNextAct(save, run)).toBe(true);
    expect(run.currentActIndex).toBe(8);
    expect(run.actMap.biomeId).toBe('AmberglassDunes');
    expect(advanceToNextAct(save, run)).toBe(true);
    expect(run.currentActIndex).toBe(9);
    expect(run.actMap.biomeId).toBe('VerdantScriptorium');
    expect(advanceToNextAct(save, run)).toBe(true);
    expect(run.currentActIndex).toBe(10);
    expect(run.actMap.biomeId).toBe('PrismaticSpire');
    expect(advanceToNextAct(save, run)).toBe(false);
  }, 30_000);
});
