#!/usr/bin/env node
/**
 * Compiles the modular 360-Monster Lexidex (src/data/lexidex/00_starters.ts .. 08_mythicals.ts)
 * into src/data/monsters.json with strict schema, uniqueness, move, trait, and prompt validation.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { STARTER_MONSTERS } from '../src/data/lexidex/00_starters.ts';
import { HOMEROW_MONSTERS } from '../src/data/lexidex/01_homerow.ts';
import { CANOPY_MONSTERS } from '../src/data/lexidex/02_canopy.ts';
import { CAVERNS_MONSTERS } from '../src/data/lexidex/03_caverns.ts';
import { CITADEL_MONSTERS } from '../src/data/lexidex/04_citadel.ts';
import { FOUNDRY_MONSTERS } from '../src/data/lexidex/05_foundry.ts';
import { ABYSS_MONSTERS } from '../src/data/lexidex/06_abyss.ts';
import { BOSS_MONSTERS } from '../src/data/lexidex/07_bosses.ts';
import { MYTHICAL_MONSTERS } from '../src/data/lexidex/08_mythicals.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const moves = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/moves.json'), 'utf8'));
const traits = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/traits.json'), 'utf8'));
const validMoveIds = new Set(moves.map((m) => m.id));
const validTraitIds = new Set(traits.map((t) => t.id));

const combined = [
  ...STARTER_MONSTERS,
  ...HOMEROW_MONSTERS,
  ...CANOPY_MONSTERS,
  ...CAVERNS_MONSTERS,
  ...CITADEL_MONSTERS,
  ...FOUNDRY_MONSTERS,
  ...ABYSS_MONSTERS,
  ...BOSS_MONSTERS,
  ...MYTHICAL_MONSTERS,
].sort((a, b) => a.dexNumber - b.dexNumber);

const errors = [];
if (combined.length !== 360) {
  errors.push(`Expected 360 monsters, got ${combined.length}`);
}

const idSet = new Set();
const nameSet = new Set();
const allIds = new Set(combined.map((m) => m.id));

let starterCount = 0;
let wildCount = 0;
let bossCount = 0;
let mythicalCount = 0;
const subRouteCounts = {};

for (let i = 0; i < combined.length; i++) {
  const m = combined[i];
  const expectedDex = i + 1;
  const expectedId = `gk_${String(expectedDex).padStart(3, '0')}`;

  if (m.dexNumber !== expectedDex) {
    errors.push(`Index ${i}: expected dexNumber ${expectedDex}, got ${m.dexNumber}`);
  }
  if (m.id !== expectedId) {
    errors.push(`Dex #${m.dexNumber}: expected id ${expectedId}, got ${m.id}`);
  }
  if (idSet.has(m.id)) errors.push(`Duplicate id: ${m.id}`);
  idSet.add(m.id);

  const normName = m.name.trim().toLowerCase();
  if (nameSet.has(normName)) {
    errors.push(`Duplicate name: "${m.name}" (${m.id})`);
  }
  nameSet.add(normName);

  if (m.isStarter) starterCount++;
  else if (m.isBoss) bossCount++;
  else if (m.isMythical) mythicalCount++;
  else {
    wildCount++;
    if (m.subRoute) {
      subRouteCounts[m.subRoute] = (subRouteCounts[m.subRoute] ?? 0) + 1;
    } else {
      errors.push(`Wild monster ${m.id} (${m.name}) is missing subRoute`);
    }
  }

  if (m.baseStats.hp < 35 || m.baseStats.hp > 95) {
    errors.push(`${m.id} (${m.name}) hp ${m.baseStats.hp} out of range [35..95]`);
  }
  if (m.poisePips < 2 || m.poisePips > 6) {
    errors.push(`${m.id} (${m.name}) poisePips ${m.poisePips} out of range [2..6]`);
  }
  if (m.draftCost < 1 || m.draftCost > 4) {
    errors.push(`${m.id} (${m.name}) draftCost ${m.draftCost} out of range [1..4]`);
  }
  if (!Array.isArray(m.archetypeTags) || m.archetypeTags.length < 2) {
    errors.push(`${m.id} (${m.name}) needs >= 2 archetypeTags`);
  }
  if (!validTraitIds.has(m.pristineTrait)) {
    errors.push(`${m.id} (${m.name}) invalid pristineTrait "${m.pristineTrait}"`);
  }
  if (!Array.isArray(m.moves) || m.moves.length !== 4) {
    errors.push(`${m.id} (${m.name}) must have exactly 4 moves`);
  } else {
    for (const mvId of m.moves) {
      if (!validMoveIds.has(mvId)) {
        errors.push(`${m.id} (${m.name}) invalid move "${mvId}"`);
      }
    }
  }

  if (m.evolution && !allIds.has(m.evolution.evolvesTo)) {
    errors.push(`${m.id} (${m.name}) invalid evolution target "${m.evolution.evolvesTo}"`);
  }
  if (m.evolutionSplits) {
    for (const split of m.evolutionSplits) {
      if (!allIds.has(split.evolvesTo)) {
        errors.push(`${m.id} (${m.name}) invalid evolutionSplit target "${split.evolvesTo}"`);
      }
    }
  }

  if (m.dexNumber >= 121) {
    if (m.cryPrompt.length >= 160 || m.cryPrompt.length <= 30) {
      errors.push(`${m.id} (${m.name}) cryPrompt length ${m.cryPrompt.length} out of (30..159)`);
    }
    if (!m.visualPrompt.includes(`named ${m.name},`)) {
      errors.push(`${m.id} (${m.name}) visualPrompt missing creature name`);
    }
  }
}

if (starterCount !== 21) errors.push(`Expected 21 starters, got ${starterCount}`);
if (wildCount !== 288) errors.push(`Expected 288 wilds, got ${wildCount}`);
if (bossCount !== 24) errors.push(`Expected 24 bosses/wardens, got ${bossCount}`);
if (mythicalCount !== 27) errors.push(`Expected 27 mythicals, got ${mythicalCount}`);

const subRouteIds = Object.keys(subRouteCounts).sort();
if (subRouteIds.length !== 18) {
  errors.push(`Expected 18 wild sub-routes, got ${subRouteIds.length}`);
}
for (const sr of subRouteIds) {
  if (subRouteCounts[sr] !== 16) {
    errors.push(`Sub-route ${sr}: expected 16 wilds, got ${subRouteCounts[sr]}`);
  }
}

if (errors.length > 0) {
  console.error('Lexidex compilation FAILED with errors:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

const outPath = path.join(ROOT, 'src/data/monsters.json');
fs.writeFileSync(outPath, JSON.stringify(combined, null, 2) + '\n', 'utf8');

console.log(
  `Compiled 360-Monster Lexidex -> ${path.relative(ROOT, outPath)}\n` +
    `  Starters: ${starterCount} | Wilds: ${wildCount} (${subRouteIds.length}x16) | ` +
    `Bosses/Wardens: ${bossCount} | Mythicals: ${mythicalCount}`
);
