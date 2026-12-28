#!/usr/bin/env node
/**
 * Glyphkin Multiplayer Scaling & PvP Fair-Mode Balance Simulator
 *
 * Imports the LIVE TypeScript combat formulas (src/combat/formulas.ts) and
 * scaling data (src/data/multiplayerScaling.ts) via Vite SSR loader and steps
 * 1,200+ deterministic seeded encounters across 1P-4P Co-op Trainers/Gyms and
 * mixed-WPM PvP duels.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx];
}

const monstersRaw = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'monsters.json'), 'utf8')
);
const trainersRaw = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'trainers.json'), 'utf8')
);
const monstersById = new Map(monstersRaw.map((m) => [m.id, m]));

const vite = await createServer({
  root: ROOT,
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
});

try {
  const formulas = await vite.ssrLoadModule('/src/combat/formulas.ts');
  const scaling = await vite.ssrLoadModule('/src/data/multiplayerScaling.ts');

  const bossHomeRow = trainersRaw.find((t) => t.id === 'boss_home_row') || trainersRaw[0];
  const bossCaverns = trainersRaw.find((t) => t.id === 'boss_caverns') || trainersRaw[2];
  const starterDefs = ['gk_001', 'gk_004', 'gk_007', 'gk_121'].map((id) => monstersById.get(id));

  function simulateCoopGym({ boss, playerWpms, presetId, trials = 120, seedOffset = 1 }) {
    const cfg = scaling.createDefaultMultiplayerConfig(presetId);
    const n = playerWpms.length;
    const ttks = [];
    let wins = 0;
    let wipeouts = 0;
    const avgBossLevel = Math.round(
      boss.partySpec.reduce((s, p) => s + p.level, 0) / boss.partySpec.length
    );

    for (let trial = 0; trial < trials; trial++) {
      const rng = mulberry32(seedOffset * 10007 + trial * 97);

      // Build player squads (each brings 2 Glyphkin near boss level - 1)
      const players = playerWpms.map((wpm, pIdx) => {
        const def = starterDefs[pIdx % starterDefs.length];
        const lv = Math.max(5, avgBossLevel - 1);
        const effLv = scaling.computeBolsteredAllyLevel(lv, avgBossLevel, cfg.levelSyncMode);
        const st = formulas.computeMonsterStats(def.baseStats, effLv, false);
        return {
          wpm,
          level: effLv,
          element: def.element,
          hp: st.maxHp,
          maxHp: st.maxHp,
          reserveHp: st.maxHp,
          atk: st.atk,
          def: st.def,
          flow: 0,
          nextCastMs: Math.round((5 / ((wpm * 5) / 60)) * 1000 * (0.85 + rng() * 0.3)),
          parryRate: presetId === 'heroic' ? 0.55 : 0.65,
        };
      });

      // Build enemy wave using real computeScaledEnemyStats & computeSimultaneousEnemySlots
      const simSlots = scaling.computeSimultaneousEnemySlots({
        baseEnemyCount: boss.partySpec.length,
        playerCount: n,
        isTrainerOrBoss: true,
        config: cfg,
      });

      const queue = boss.partySpec.map((spec) => {
        const mDef = monstersById.get(spec.monsterId);
        const scaled = scaling.computeScaledEnemyStats({
          baseStats: mDef.baseStats,
          level: spec.level,
          playerCount: n,
          config: cfg,
          isBoss: Boolean(spec.isAce),
          basePoisePips: mDef.poisePips,
        });
        return {
          level: spec.level,
          element: mDef.element,
          hp: scaled.stats.maxHp,
          maxHp: scaled.stats.maxHp,
          atk: scaled.stats.atk,
          def: scaled.stats.def,
          spd: scaled.stats.spd,
          isBoss: Boolean(spec.isAce),
          chargeMs: 0,
        };
      });

      const activeEnemies = queue.splice(0, Math.min(simSlots, queue.length));
      let elapsedMs = 0;
      const DT_MS = 200;
      let linkCount = 0;
      let lastPeer = -1;

      while (elapsedMs < 360_000) {
        elapsedMs += DT_MS;

        // Players type words at their realistic WPM cadence
        for (let pIdx = 0; pIdx < players.length; pIdx++) {
          const p = players[pIdx];
          if (p.hp <= 0 && p.reserveHp <= 0) continue;
          p.nextCastMs -= DT_MS;
          if (p.nextCastMs <= 0) {
            const wordLen = 4 + Math.floor(rng() * 4);
            const charsPerSec = (p.wpm * 5) / 60;
            const castTimeMs = Math.max(700, Math.round((wordLen / charsPerSec) * 1000 * (0.9 + rng() * 0.25)));
            p.nextCastMs = castTimeMs + 350; // natural reading/target reaction gap
            const typos = rng() < 0.14 ? 1 : 0;
            const wordWpm = formulas.computeWordWpm(wordLen, castTimeMs);
            const target = activeEnemies.find((e) => e.hp > 0);
            if (!target) break;

            if (typos === 0) {
              if (lastPeer >= 0 && lastPeer !== pIdx) linkCount = Math.min(4, linkCount + 1);
              else if (linkCount === 0) linkCount = 1;
              lastPeer = pIdx;
            } else {
              linkCount = 0;
              lastPeer = -1;
            }
            const linkMult = 1 + Math.max(0, linkCount - 1) * 0.05;
            const res = formulas.calculateTypingDamage({
              level: p.level,
              move: { element: p.element, power: 42, slot: 'Heavy Strike', flags: [] },
              attackerElement: p.element,
              defenderElement: target.element,
              atk: p.atk,
              def: target.def,
              wordWpm,
              playerAvgWpm: p.wpm,
              typos,
              flowFull: p.flow >= 100,
              extraMult: linkMult,
            });
            target.hp = Math.max(0, target.hp - res.damage);
            p.flow = p.flow >= 100 ? 0 : Math.min(100, p.flow + (typos === 0 ? 18 : 10));
          }
        }

        // Refill enemy wave if cleared
        if (activeEnemies.every((e) => e.hp <= 0)) {
          if (queue.length === 0) {
            wins += 1;
            ttks.push(elapsedMs / 1000);
            break;
          }
          activeEnemies.length = 0;
          activeEnemies.push(...queue.splice(0, Math.min(simSlots, queue.length)));
        }

        // Enemies charge ATB & attack (with personal parry or teammate Cover-Parry!)
        const livingEnemies = activeEnemies.filter((e) => e.hp > 0);
        for (const e of livingEnemies) {
          const intervalMs = scaling.computeCoopEnemyAttackIntervalMs({
            enemySpd: e.spd,
            playerWpms,
            activeEnemyCount: livingEnemies.length,
            playerCount: n,
            config: cfg,
          });
          e.chargeMs += DT_MS;
          if (e.chargeMs >= intervalMs) {
            e.chargeMs = 0;
            const alivePlayers = players.filter((p) => p.hp > 0 || p.reserveHp > 0);
            if (alivePlayers.length === 0) break;
            const victim = alivePlayers[Math.floor(rng() * alivePlayers.length)];
            // Teammate cover-parry chance adds ~12% extra parry defense in 2P+
            const effectiveParryRate = Math.min(0.85, victim.parryRate + (n > 1 ? 0.1 : 0));
            if (rng() < effectiveParryRate) {
              victim.flow = Math.min(100, victim.flow + 18);
              continue;
            }
            const hit = formulas.calculateEnemyDamage({
              enemyLevel: e.level,
              movePower: 38,
              moveElement: e.element,
              enemyElement: e.element,
              enemyAtk: e.atk,
              playerElement: victim.element,
              playerDef: victim.def,
              isBoss: e.isBoss,
            });
            if (victim.hp > 0) {
              victim.hp = Math.max(0, victim.hp - hit.damage);
              if (victim.hp === 0 && victim.reserveHp > 0) {
                victim.hp = victim.reserveHp;
                victim.reserveHp = 0;
              }
            }
          }
        }

        if (players.every((p) => p.hp <= 0 && p.reserveHp <= 0)) {
          wipeouts += 1;
          break;
        }
      }
    }

    ttks.sort((a, b) => a - b);
    return {
      boss: boss.name,
      preset: presetId,
      players: n,
      wpms: playerWpms.join('/'),
      trials,
      winRatePct: Number(((wins / trials) * 100).toFixed(1)),
      wipeoutPct: Number(((wipeouts / trials) * 100).toFixed(1)),
      minTtkSec: Number((ttks[0] ?? 0).toFixed(1)),
      medianTtkSec: Number(percentile(ttks, 0.5).toFixed(1)),
      p95TtkSec: Number(percentile(ttks, 0.95).toFixed(1)),
    };
  }

  function simulatePvpFairMode({ wpmA, wpmB, handicapMode, trials = 250 }) {
    let winsA = 0;
    // Mirror matchup (identical species stats) to isolate pure WPM handicap fairness!
    const defA = monstersById.get('gk_001');
    const defB = monstersById.get('gk_001');
    const stA = formulas.computeMonsterStats(defA.baseStats, 25, false);
    const stB = formulas.computeMonsterStats(defB.baseStats, 25, false);
    const cdA = scaling.computePvpFairCastCooldownMs(wpmA, wpmB, handicapMode);
    const cdB = scaling.computePvpFairCastCooldownMs(wpmB, wpmA, handicapMode);

    for (let trial = 0; trial < trials; trial++) {
      const rng = mulberry32(9901 + trial * 131);
      // 2-monster PvP squads normalized to Lv. 25
      let hpA = stA.maxHp * 2;
      let hpB = stB.maxHp * 2;
      let nextA = 1200;
      let nextB = 1200;
      let flowA = 0;
      let flowB = 0;

      for (let t = 0; t < 180_000; t += 100) {
        nextA -= 100;
        nextB -= 100;
        if (nextA <= 0) {
          const len = 5 + Math.floor(rng() * 3);
          const castMs = Math.round((len / ((wpmA * 5) / 60)) * 1000 * (0.9 + rng() * 0.25));
          nextA = castMs + 300 + cdA;
          const typos = rng() < 0.12 ? 1 : 0;
          const wordWpm = formulas.computeWordWpm(len, castMs);
          const dmg = formulas.calculateTypingDamage({
            level: 25,
            move: { element: 'Universal', power: 40, slot: 'Heavy Strike', flags: [] },
            attackerElement: defA.element,
            defenderElement: defB.element,
            atk: stA.atk,
            def: stB.def,
            wordWpm: handicapMode === 'relative_avg' ? wordWpm : wordWpm * (wpmA / 40),
            playerAvgWpm: handicapMode === 'relative_avg' ? wpmA : 40,
            typos,
            flowFull: flowA >= 100,
          }).damage;
          const parried = rng() < 0.5;
          hpB -= Math.max(1, Math.floor(dmg * (parried ? 0.35 : 0.85)));
          flowA = flowA >= 100 ? 0 : Math.min(100, flowA + 20);
          if (parried) flowB = Math.min(100, flowB + 15);
          if (hpB <= 0) {
            winsA += 1;
            break;
          }
        }
        if (nextB <= 0) {
          const len = 5 + Math.floor(rng() * 3);
          const castMs = Math.round((len / ((wpmB * 5) / 60)) * 1000 * (0.9 + rng() * 0.25));
          nextB = castMs + 300 + cdB;
          const typos = rng() < 0.12 ? 1 : 0;
          const wordWpm = formulas.computeWordWpm(len, castMs);
          const dmg = formulas.calculateTypingDamage({
            level: 25,
            move: { element: 'Universal', power: 40, slot: 'Heavy Strike', flags: [] },
            attackerElement: defB.element,
            defenderElement: defA.element,
            atk: stB.atk,
            def: stA.def,
            wordWpm: handicapMode === 'relative_avg' ? wordWpm : wordWpm * (wpmB / 40),
            playerAvgWpm: handicapMode === 'relative_avg' ? wpmB : 40,
            typos,
            flowFull: flowB >= 100,
          }).damage;
          const parried = rng() < 0.5;
          hpA -= Math.max(1, Math.floor(dmg * (parried ? 0.35 : 0.85)));
          flowB = flowB >= 100 ? 0 : Math.min(100, flowB + 20);
          if (parried) flowA = Math.min(100, flowA + 15);
          if (hpA <= 0) break;
        }
      }
    }
    return {
      matchup: `${wpmA} WPM vs ${wpmB} WPM`,
      handicapMode,
      trials,
      fastPlayerWinRatePct: Number(((winsA / trials) * 100).toFixed(1)),
    };
  }

  const coopResults = [
    simulateCoopGym({ boss: bossHomeRow, playerWpms: [40], presetId: 'balanced', trials: 150, seedOffset: 1 }),
    simulateCoopGym({ boss: bossHomeRow, playerWpms: [40, 40], presetId: 'balanced', trials: 150, seedOffset: 2 }),
    simulateCoopGym({ boss: bossHomeRow, playerWpms: [40, 40, 40], presetId: 'balanced', trials: 150, seedOffset: 3 }),
    simulateCoopGym({ boss: bossHomeRow, playerWpms: [40, 40, 40, 40], presetId: 'balanced', trials: 150, seedOffset: 4 }),
    simulateCoopGym({ boss: bossCaverns, playerWpms: [22, 75], presetId: 'casual', trials: 150, seedOffset: 5 }),
    simulateCoopGym({ boss: bossCaverns, playerWpms: [45, 50, 55], presetId: 'heroic', trials: 150, seedOffset: 6 }),
  ];

  const pvpResults = [
    simulatePvpFairMode({ wpmA: 80, wpmB: 30, handicapMode: 'off', trials: 250 }),
    simulatePvpFairMode({ wpmA: 80, wpmB: 30, handicapMode: 'relative_avg', trials: 250 }),
  ];

  console.log('\n=== GLYPHKIN MULTIPLAYER CO-OP GYM SCALING SIMULATION (900 CO-OP + 500 PVP = 1,400 RUNS) ===');
  console.table(coopResults);
  console.log('\n=== PVP FAIR-MODE HANDICAP SIMULATION (80 WPM vs 30 WPM, EQUAL ACCURACY) ===');
  console.table(pvpResults);
} finally {
  await vite.close();
}
