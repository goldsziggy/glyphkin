import 'fake-indexeddb/auto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it, beforeEach } from 'vitest';

import {
  ELEMENT_CHART,
  calculateTypingDamage,
  computeEnemyAttackIntervalSec,
  computeMaxHp,
  computeMonsterStats,
  computeParryWindowSec,
  computeStat,
  getElementMultiplier,
} from '../src/combat/formulas';
import { WordPuller, scoreWordWeight } from '../src/combat/wordPuller';
import { contentRegistry } from '../src/data/registry';
import { createNewSave, saveStore } from '../src/storage/saveStore';
import { gameRuntime } from '../src/gameState';
import { createGlyphkinApi, dispatchJsonRpc } from '../src/api/glyphkinApi';
import { emitMilestone, initHostBus } from '../src/api/hostBus';
import { inspectAudioFile } from '../scripts/test-audio-levels.mjs';
import type { ElementType, MilestoneEvent } from '../src/types';

const ROOT = path.resolve(__dirname, '..');

describe('Glyphkin Canonical Data & Lexidex Schema', () => {
  beforeEach(() => {
    contentRegistry.resetToBase();
  });

  it('loads all 100 master moves, 120 Lexidex monsters (16 MVP), and 6 dictionary packs', () => {
    const moves = contentRegistry.listMoves();
    const monsters = contentRegistry.listMonsters();
    const mvp = contentRegistry.listMvpMonsters();
    const packs = contentRegistry.listWordPacks();

    expect(moves).toHaveLength(100);
    expect(monsters).toHaveLength(120);
    expect(mvp).toHaveLength(16);
    expect(packs).toHaveLength(6);

    const moveIds = new Set(moves.map((m) => m.id));
    for (const m of monsters) {
      expect(m.baseStats.hp).toBeGreaterThanOrEqual(35);
      expect(m.baseStats.hp).toBeLessThanOrEqual(95);
      expect(m.moves).toHaveLength(4);
      for (const mvId of m.moves) {
        expect(moveIds.has(mvId)).toBe(true);
      }
    }
    for (const m of mvp) {
      expect(m.visualPrompt.length).toBeGreaterThan(80);
      expect(m.cryPrompt.length).toBeGreaterThan(30);
    }
  });
});

describe('Combat Math, Element Chart, Stat Scaling & Adaptive Pacing', () => {
  it('enforces the exact 5-element effectiveness chart', () => {
    const elements: ElementType[] = ['Ember', 'Tide', 'Volt', 'Terra', 'Gloom'];
    for (const atk of elements) {
      for (const def of elements) {
        expect(getElementMultiplier(atk, def)).toBe(ELEMENT_CHART[atk][def]);
      }
    }
    expect(getElementMultiplier('Ember', 'Terra')).toBe(1.5);
    expect(getElementMultiplier('Ember', 'Tide')).toBe(0.75);
    expect(getElementMultiplier('Tide', 'Ember')).toBe(1.5);
    expect(getElementMultiplier('Volt', 'Tide')).toBe(1.5);
    expect(getElementMultiplier('Volt', 'Gloom')).toBe(1.5);
    expect(getElementMultiplier('Terra', 'Volt')).toBe(1.5);
    expect(getElementMultiplier('Gloom', 'Terra')).toBe(1.5);
    expect(getElementMultiplier('Gloom', 'Gloom')).toBe(1.5);
    expect(getElementMultiplier('Universal', 'Terra')).toBe(1.0);
  });

  it('scales Lv. 1-30 stats accurately and Ashkit Lv. 5 === 48 HP', () => {
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const lv5 = computeMonsterStats(ashkit.baseStats, 5, false);
    expect(lv5.maxHp).toBe(48);

    const lv5Pristine = computeMonsterStats(ashkit.baseStats, 5, true);
    expect(lv5Pristine.spd).toBeGreaterThanOrEqual(Math.round(lv5.spd * 1.05));

    // Monotonic scaling across Lv 1..30
    let prevHp = 0;
    for (let lv = 1; lv <= 30; lv++) {
      const hp = computeMaxHp(ashkit.baseStats.hp, lv);
      const atk = computeStat(ashkit.baseStats.atk, lv);
      expect(hp).toBeGreaterThan(prevHp);
      expect(atk).toBeGreaterThanOrEqual(8);
      prevHp = hp;
    }
  });

  it('computes typing damage with STAB, SpeedMult, CleanMult and FlowCrit bounds', () => {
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
    expect(cleanRes.speedMult).toBeGreaterThanOrEqual(0.85);
    expect(cleanRes.speedMult).toBeLessThanOrEqual(1.25);

    const critRes = calculateTypingDamage({
      level: 5,
      attackerElement: 'Ember',
      atk: aStats.atk,
      defenderElement: 'Terra',
      def: sStats.def,
      move: quickJab,
      wordWpm: 35,
      playerAvgWpm: 25,
      typos: 0,
      flowFull: true,
    });
    expect(critRes.flowCrit).toBe(1.5);
    expect(critRes.damage).toBeGreaterThan(cleanRes.damage);
  });

  it('clamps Adaptive Tempo enemy attack interval and parry window cleanly', () => {
    expect(computeEnemyAttackIntervalSec(50, 10)).toBeLessThanOrEqual(14.0);
    expect(computeEnemyAttackIntervalSec(50, 90)).toBeGreaterThanOrEqual(3.5);
    expect(computeEnemyAttackIntervalSec(95, 90)).toBe(3.5);
    expect(computeEnemyAttackIntervalSec(35, 10)).toBe(14.0);

    expect(computeParryWindowSec(3, 90)).toBeGreaterThanOrEqual(2.2);
    expect(computeParryWindowSec(8, 10)).toBeLessThanOrEqual(7.0);
  });
});

describe('WordPuller — Zero First-Letter Collisions, Anti-Repeat & Weak-Key Weighting', () => {
  it('guarantees zero first-letter collisions across 3 cards + active parry across 60 pulls', () => {
    const puller = new WordPuller(12);
    for (let round = 0; round < 60; round++) {
      const used = new Set<string>();
      const w1 = puller.pullWord({ packIds: ['home_row'], bucket: 'short', activeFirstLetters: used, weakKeys: {} });
      used.add(w1[0].toLowerCase());
      const w2 = puller.pullWord({ packIds: ['home_row'], bucket: 'medium', activeFirstLetters: used, weakKeys: {} });
      used.add(w2[0].toLowerCase());
      const w3 = puller.pullWord({ packIds: ['home_row'], bucket: 'skill', activeFirstLetters: used, weakKeys: {} });
      used.add(w3[0].toLowerCase());
      const wp = puller.pullWord({ packIds: ['home_row'], bucket: 'parry', activeFirstLetters: used, weakKeys: {} });
      used.add(wp[0].toLowerCase());

      expect(used.size).toBe(4);
    }
  });

  it('weights weak keys using 1.0 + sum(weakKeys[ch] * 6.0) and prioritizes MCP queued words', () => {
    expect(scoreWordWeight('jazz', { j: 0.5, z: 0.5 })).toBeCloseTo(1 + 3 + 3, 5);
    expect(scoreWordWeight('ash', { j: 0.5, z: 0.5 })).toBe(1.0);

    contentRegistry.clearQueuedWords();
    contentRegistry.queueNextWords(['flask', 'salad']);
    const puller = new WordPuller(12);
    const active = new Set<string>();
    const first = puller.pullWord({
      packIds: ['home_row'],
      bucket: 'short',
      activeFirstLetters: active,
      weakKeys: {},
      queuedWordProvider: (ex) => contentRegistry.consumeQueuedWord(ex),
    });
    expect(first).toBe('flask');
  });
});

describe('Compiled ElevenAI Sprites (16 MVP) & -18 LUFS Audio Engineering', () => {
  it('verifies all 16 MVP compiled WebP atlases exist and pin every frame to y = 58', async () => {
    const mvp = contentRegistry.listMvpMonsters();
    expect(mvp).toHaveLength(16);

    for (const m of mvp) {
      const atlasPath = path.join(ROOT, 'public/assets/monsters', `${m.id}.webp`);
      const jsonPath = path.join(ROOT, 'public/assets/monsters', `${m.id}.json`);
      const pristinePath = path.join(ROOT, 'public/assets/monsters', `${m.id}_pristine.webp`);
      const iconPath = path.join(ROOT, 'public/assets/icons', `${m.id}.webp`);
      const silPath = path.join(ROOT, 'public/assets/icons', `${m.id}_sil.webp`);

      expect(fs.existsSync(atlasPath), `Missing ${atlasPath}`).toBe(true);
      expect(fs.existsSync(jsonPath), `Missing ${jsonPath}`).toBe(true);
      expect(fs.existsSync(pristinePath), `Missing ${pristinePath}`).toBe(true);
      expect(fs.existsSync(iconPath), `Missing ${iconPath}`).toBe(true);
      expect(fs.existsSync(silPath), `Missing ${silPath}`).toBe(true);

      const atlasMeta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      expect(atlasMeta.meta.footBaselineY).toBe(58);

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
        expect(lowestY, `${m.id}.${pose} foot baseline`).toBe(58);
      }
    }
  });

  it('verifies Mono 48kHz Opus .ogg mastering, <= 8KB cries/SFX, and -18 LUFS normalization', () => {
    const musicSample = inspectAudioFile(path.join(ROOT, 'public/assets/audio/music/home_row_meadows.ogg'));
    expect(musicSample.codec).toBe('opus');
    expect(musicSample.channels).toBe(1);
    expect(musicSample.sampleRate).toBe(48000);
    expect(musicSample.lufs).not.toBeNull();
    expect(Math.abs((musicSample.lufs as number) - -18)).toBeLessThanOrEqual(2.5);

    const crySample = inspectAudioFile(path.join(ROOT, 'public/assets/audio/cries/gk_001.ogg'));
    expect(crySample.codec).toBe('opus');
    expect(crySample.channels).toBe(1);
    expect(crySample.sampleRate).toBe(48000);
    expect(crySample.sizeKb).toBeLessThanOrEqual(8.0);

    const sfxSample = inspectAudioFile(path.join(ROOT, 'public/assets/audio/sfx/key_thock.ogg'));
    expect(sfxSample.codec).toBe('opus');
    expect(sfxSample.sizeKb).toBeLessThanOrEqual(8.0);
  });
});

describe('Open MCP API, Neutral Host Event Bus & IndexedDB Persistence', () => {
  beforeEach(async () => {
    contentRegistry.resetToBase();
    contentRegistry.clearQueuedWords();
    await saveStore.clearSave();
    await saveStore.saveMods({ version: 1, wordPacks: {}, monsters: [], biomeTables: {} });
  });

  it('persists upsertWordPack and upsertMonster to IndexedDB and serves JSON-RPC 2.0', async () => {
    const ashkit = contentRegistry.getMonster('gk_001')!;
    const save = createNewSave(ashkit);
    await saveStore.save(save);
    gameRuntime.setSave(save);
    gameRuntime.setScreen('overworld');

    const api = createGlyphkinApi();

    const queued = api.dictionary.queueNextWords(['flask', 'salad']);
    expect(queued).toEqual(['flask', 'salad']);

    await api.content.upsertWordPack({
      id: 'weekly_spelling',
      name: 'Weekly Spelling',
      keys: ['a', 's', 'd', 'f'],
      parry: ['dad', 'sad'],
      short: ['dash', 'glad'],
      medium: ['salad', 'flask'],
      skill: ['sizzle', 'splash'],
    });

    await api.content.upsertMonster({
      id: 'mcp_901',
      name: 'Runebot',
      element: 'Volt',
      glyph: 'R',
      baseStats: { hp: 62, atk: 68, def: 54, spd: 72 },
    });

    const pacing = await api.game.setPacing({ cozyMode: true, tempoScale: 1.25 });
    expect(pacing.cozyMode).toBe(true);
    expect(pacing.tempoScale).toBe(1.25);

    // Simulate reload: reset in-memory registry and rehydrate from IndexedDB
    contentRegistry.resetToBase();
    const loadedMods = await saveStore.loadMods();
    contentRegistry.applyModBundle(loadedMods);
    const reloadedSave = await saveStore.loadSave();

    expect(contentRegistry.getWordPack('weekly_spelling')?.short).toContain('dash');
    expect(contentRegistry.getMonster('mcp_901')?.name).toBe('Runebot');
    expect(reloadedSave?.settings.cozyMode).toBe(true);

    // JSON-RPC 2.0 dispatch check
    const rpcRes = await dispatchJsonRpc({ jsonrpc: '2.0', id: 7, method: 'state.getSnapshot' }, api);
    expect(rpcRes.error).toBeUndefined();
    expect((rpcRes.result as { screen: string }).screen).toBe('overworld');
  });

  it('emits neutral glyphkin:milestone events via hostBus without OS coupling', () => {
    const received: MilestoneEvent[] = [];
    (globalThis as unknown as { window?: Record<string, unknown> }).window = {
      GlyphkinHost: {
        onMilestone: (e: MilestoneEvent) => received.push(e),
      },
      dispatchEvent: () => true,
    };
    initHostBus();
    const evt = emitMilestone('monster_caught', { monsterId: 'gk_010', pristineBond: true });
    expect(evt.source).toBe('glyphkin');
    expect(evt.event).toBe('glyphkin:milestone');
    expect(evt.type).toBe('monster_caught');
    expect(received).toHaveLength(1);
    delete (globalThis as unknown as { window?: unknown }).window;
  });
});
