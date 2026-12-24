#!/usr/bin/env node
/**
 * Compiles the modular 560-Monster Lexidex (src/data/lexidex/00_starters.ts .. 14_exp_bosses_mythicals.ts)
 * into src/data/monsters.json with strict schema, uniqueness, move, trait, evolution-graph, and prompt validation,
 * and applies curated + Cross-Gen evolution links and full Pokédex biometric metadata.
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
import { CORAL_REEF_MONSTERS } from '../src/data/lexidex/09_coral_reef.ts';
import { AMBER_DUNES_MONSTERS } from '../src/data/lexidex/10_amber_dunes.ts';
import { SCRIPTORIUM_MONSTERS } from '../src/data/lexidex/11_scriptorium.ts';
import { PRISMATIC_SPIRE_MONSTERS } from '../src/data/lexidex/12_prismatic_spire.ts';
import { CROSS_GEN_MONSTERS } from '../src/data/lexidex/13_crossgen_evos.ts';
import { EXP_BOSS_MYTHIC_MONSTERS } from '../src/data/lexidex/14_exp_bosses_mythicals.ts';

const EXTRA_EVOLUTION_CHAINS = [
  { fromId: 'gk_025', toId: 'gk_074', minLevel: 14, lineId: 'wisp_chrono_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_074', toId: 'gk_104', minLevel: 24, lineId: 'wisp_chrono_line', fromStage: 2, toStage: 3 },
  { fromId: 'gk_161', toId: 'gk_177', minLevel: 12, lineId: 'ember_fox_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_177', toId: 'gk_242', minLevel: 22, lineId: 'ember_fox_line', fromStage: 2, toStage: 3 },
  { fromId: 'gk_147', toId: 'gk_163', minLevel: 12, lineId: 'volt_wing_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_163', toId: 'gk_306', minLevel: 22, lineId: 'volt_wing_line', fromStage: 2, toStage: 3 },
  { fromId: 'gk_260', toId: 'gk_292', minLevel: 20, lineId: 'gloom_owl_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_292', toId: 'gk_308', minLevel: 26, lineId: 'gloom_owl_line', fromStage: 2, toStage: 3 },
  { fromId: 'gk_145', toId: 'gk_243', minLevel: 16, lineId: 'terra_bear_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_164', toId: 'gk_244', minLevel: 16, lineId: 'gloom_lynx_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_196', toId: 'gk_212', minLevel: 14, lineId: 'gloom_bat_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_179', toId: 'gk_241', minLevel: 16, lineId: 'volt_skybird_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_038', toId: 'gk_072', minLevel: 16, lineId: 'volt_star_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_022', toId: 'gk_211', minLevel: 13, lineId: 'volt_dash_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_039', toId: 'gk_290', minLevel: 18, lineId: 'tide_jelly_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_078', toId: 'gk_103', minLevel: 23, lineId: 'terra_crab_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_148', toId: 'gk_228', minLevel: 15, lineId: 'gloom_spore_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_275', toId: 'gk_323', minLevel: 24, lineId: 'terra_artisan_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_146', toId: 'gk_273', minLevel: 16, lineId: 'tide_amphibian_line', fromStage: 1, toStage: 2 },
  { fromId: 'gk_115', toId: 'gk_348', minLevel: 28, lineId: 'myth_space', fromStage: 2, toStage: 3, milestone: 'Cosmic Ascension' },
];

const CROSS_GEN_EVOLUTION_CHAINS = [
  { fromId: 'gk_011', toId: 'gk_529', minLevel: 28, lineId: 'saladon_line', fromStage: 2, toStage: 3, milestone: 'Botanical Ascension', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_013', toId: 'gk_530', minLevel: 28, lineId: 'glassimp_line', fromStage: 2, toStage: 3, milestone: 'Tideglass Aegis', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_015', toId: 'gk_531', minLevel: 28, lineId: 'flaglet_line', fromStage: 2, toStage: 3, milestone: 'Sun-Serif Crest', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_017', toId: 'gk_532', minLevel: 28, lineId: 'lamplin_line', fromStage: 2, toStage: 3, milestone: 'Solar Brazier', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_019', toId: 'gk_533', minLevel: 28, lineId: 'deskup_line', fromStage: 2, toStage: 3, milestone: 'Grand Archive Vault', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_021', toId: 'gk_534', minLevel: 28, lineId: 'sashling_line', fromStage: 2, toStage: 3, milestone: 'Prismatic Shroud', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_027', toId: 'gk_535', minLevel: 32, lineId: 'quiv_line', fromStage: 2, toStage: 3, milestone: 'Dune Gale Mastery', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_031', toId: 'gk_536', minLevel: 32, lineId: 'posta_line', fromStage: 2, toStage: 3, milestone: 'Reef Tradewind', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_054', toId: 'gk_537', minLevel: 34, lineId: 'nightlume_line', fromStage: 2, toStage: 3, milestone: 'Umbral Refraction', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_063', toId: 'gk_538', minLevel: 36, lineId: 'oceanodon_line', fromStage: 2, toStage: 3, milestone: 'Abyssal Reef Sovereign', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_023', toId: 'gk_539', minLevel: 24, lineId: 'jarfly_line', fromStage: 1, toStage: 2, milestone: 'Tideglass Glow', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_024', toId: 'gk_540', minLevel: 24, lineId: 'keyimp_line', fromStage: 1, toStage: 2, milestone: 'Sun-Serif Overclock', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_040', toId: 'gk_541', minLevel: 26, lineId: 'iciclix_line', fromStage: 1, toStage: 2, milestone: 'Sea-Glass Crystallize', catalystItemId: 'item_tideglass_lens' },
  { fromId: 'gk_041', toId: 'gk_542', minLevel: 26, lineId: 'opalorb_line', fromStage: 1, toStage: 2, milestone: 'Desert Sunfire', catalystItemId: 'item_sunserif_quill' },
  { fromId: 'gk_070', toId: 'gk_543', minLevel: 30, lineId: 'shiftwing_line', fromStage: 1, toStage: 2, milestone: 'Prismatic Shift', catalystItemId: 'item_prism_inkstone' },
  { fromId: 'gk_083', toId: 'gk_544', minLevel: 32, lineId: 'ninetail_line', fromStage: 1, toStage: 2, milestone: 'Folio Awakening', catalystItemId: 'item_prism_inkstone' },
];

const BIOME_HABITAT = {
  HomeRowMeadows: { label: 'Home-Row Meadows', habit: 'sunlit clover fields and brass-stone trails around Meadowvale' },
  CanopyReach: { label: 'Canopy Reach', habit: 'wind-swept sky bridges and high boughs above Treetop Village' },
  SunkenCaverns: { label: 'Sunken Caverns', habit: 'bioluminescent crystal tunnels and warm vents beneath Geode Hollow' },
  TwinPeakCitadel: { label: 'Twin-Peak Citadel', habit: 'snow-crowned ramparts and windswept towers around Alpine Bastion' },
  ClockworkFoundry: { label: 'Clockwork Foundry', habit: 'brass viaducts, ticking piston halls, and steam yards near Gearworks Crossing' },
  InkwellAbyss: { label: 'The Inkwell Abyss', habit: 'starlit archive bridges and ink-mirror depths beyond Starwatch Terrace' },
  CoralScriptReef: { label: 'Coral-Script Reef', habit: 'sunlit turquoise tide-pools, coral arches, and harbor boardwalks around Tidequill Harbor' },
  AmberglassDunes: { label: 'Amberglass Dunes', habit: 'golden sandstone canyons, glass wind-chime oases, and caravan roads near Sunserif Oasis' },
  VerdantScriptorium: { label: 'Verdant Scriptorium', habit: 'overgrown botanical glass domes, bamboo calligraphy bridges, and mossy terraces of Folio Grove' },
  PrismaticSpire: { label: 'The Prismatic Spire', habit: 'aurora-lit floating crystal citadels and rainbow sky-bridges crowning Aurora Crown' },
};

const ADJS = {
  Ember: ['Cinder', 'Flame', 'Hearth', 'Spark', 'Blaze'],
  Tide: ['Ripple', 'Brook', 'Dew', 'Mist', 'Torrent'],
  Volt: ['Spark', 'Static', 'Arc', 'Gale', 'Pulse'],
  Terra: ['Moss', 'Pebble', 'Clover', 'Quarry', 'Ironwood'],
  Gloom: ['Shadow', 'Ink', 'Starlit', 'Velvet', 'Echo'],
};

const NOUNS = [
  [/fox|kit|lynx|cat|feline/i, 'Fox'],
  [/owl|bird|wren|hawk|falcon|griff|swan|heron|robin|quail|phoenix|crow|wing|jay|lark|ibis|gull|kestrel/i, 'Avian'],
  [/dragon|drake|wyrm|saur|rex|leviathan|serpent|wyvern/i, 'Drake'],
  [/turtle|tortoise|shell|crab|claw|beetle|bug|snail|slug|conch|clam|scallop|scarab|nautilus/i, 'Carapace'],
  [/bear|cub|ursa|ram|goat|bull|ox|stag|deer|fawn|boar|lion|hound|dog|pup|wolf|colt|oryx|kirin|sphinx/i, 'Beast'],
  [/whale|fish|dolphin|seal|otter|frog|toad|newt|axolotl|jelly|kraken|squid|moray|narwhal|ray|koi|prawn|krill|seahorse/i, 'Aquatic'],
  [/bat|moth|bee|wasp|fly|spider|ant|sting|mantis/i, 'Wingling'],
  [/wisp|ghost|shade|spirit|imp|jinx|lamp|orb|clock|bell|gear|bot|golem|titan|knight|seraph|prism/i, 'Construct'],
];

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function deriveDexMetadata(m) {
  const h = hashStr(`${m.id}:${m.name}`);
  const adjList = ADJS[m.element] || ['Rune'];
  const adj = adjList[h % adjList.length];
  let noun = 'Glyphkin';
  const search = `${m.name} ${m.description} ${m.visualPrompt || ''}`;
  for (const [re, lbl] of NOUNS) {
    if (re.test(search)) { noun = lbl; break; }
  }
  const roleSuffix = m.isMythical ? 'Mythic' : m.isBoss ? 'Warden' : m.isAlphaWarden ? 'Alpha' : noun;
  const category = `${adj} ${roleSuffix} Glyphkin`;
  const statPower = (m.baseStats.hp + m.baseStats.atk + m.baseStats.def + m.baseStats.spd) / 4;
  const stageBaseH = m.isMythical ? 2.2 : m.isBoss || m.isAlphaWarden ? 2.0 : m.stage === 3 ? 1.65 : m.stage === 2 ? 1.05 : 0.45;
  const heightM = Number(Math.max(0.2, Math.min(4.8, stageBaseH + ((h % 45) / 100) + (statPower - 55) * 0.006)).toFixed(1));
  const bulkFactor = (m.baseStats.hp * 0.6 + m.baseStats.def * 0.8) / 80;
  const stageBaseW = m.isMythical ? 92 : m.isBoss || m.isAlphaWarden ? 110 : m.stage === 3 ? 64 : m.stage === 2 ? 26 : 5.5;
  const weightKg = Number(Math.max(0.8, Math.min(420, stageBaseW * Math.max(0.55, bulkFactor) + ((h >> 4) % 35) * (m.stage === 1 ? 0.35 : 0.9))).toFixed(1));
  const bInfo = BIOME_HABITAT[m.biome] || BIOME_HABITAT.HomeRowMeadows;
  const focusNote = m.pedagogicalFocus || (m.keyboardFocus?.length ? `${m.keyboardFocus.slice(0, 6).map((k) => k.toUpperCase()).join('·')} keystrokes` : 'steady cadence');
  const stageNote = m.isMythical
    ? `Rarely sighted even by veteran Scribes, it resonates across ${bInfo.habit}.`
    : m.isBoss
      ? `Honored as an apex partner in ${bInfo.label}, it tests a Scribe's poise with ${focusNote}.`
      : m.evolution
        ? `Often spotted roaming ${bInfo.habit}, its "${m.glyph}" mark brightens as it nears evolution.`
        : `Thriving in ${bInfo.habit}, it responds eagerly when a Scribe types "${m.baseWord}" with crisp ${focusNote}.`;
  const cleanDesc = m.description.trim().replace(/\.$/, '');
  return { category, heightM, weightKg, dexEntry: `${cleanDesc}. ${stageNote}` };
}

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
  ...CORAL_REEF_MONSTERS,
  ...AMBER_DUNES_MONSTERS,
  ...SCRIPTORIUM_MONSTERS,
  ...PRISMATIC_SPIRE_MONSTERS,
  ...CROSS_GEN_MONSTERS,
  ...EXP_BOSS_MYTHIC_MONSTERS,
]
  .map((m) => structuredClone(m))
  .sort((a, b) => a.dexNumber - b.dexNumber);

const byId = new Map(combined.map((m) => [m.id, m]));

// Apply curated v2.0 + v3.0 Cross-Region evolution links onto Base-360 cast
for (const link of [...EXTRA_EVOLUTION_CHAINS, ...CROSS_GEN_EVOLUTION_CHAINS]) {
  const from = byId.get(link.fromId);
  const to = byId.get(link.toId);
  if (!from || !to) continue;
  from.evolution = {
    evolvesTo: link.toId,
    minLevel: link.minLevel,
    ...(link.milestone ? { milestone: link.milestone } : {}),
    ...(link.catalystItemId ? { catalystItemId: link.catalystItemId } : {}),
  };
  from.evolutionLine = link.lineId;
  to.evolutionLine = link.lineId;
  from.stage = link.fromStage;
  to.stage = link.toStage;
  from.isSolo = false;
  to.isSolo = false;
}

// Enrich all 560 monsters with deterministic Pokédex biometrics & field entries
for (const m of combined) {
  const meta = deriveDexMetadata(m);
  m.category = meta.category;
  m.heightM = meta.heightM;
  m.weightKg = meta.weightKg;
  m.dexEntry = meta.dexEntry;
}

const errors = [];
const EXPECTED_TOTAL = 560;
if (combined.length !== EXPECTED_TOTAL) {
  errors.push(`Expected ${EXPECTED_TOTAL} monsters, got ${combined.length}`);
}

const idSet = new Set();
const nameSet = new Set();
const allIds = new Set(combined.map((m) => m.id));

let starterCount = 0;
let wildCount = 0;
let bossCount = 0;
let mythicalCount = 0;
let crossGenCount = 0;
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
  else if (m.isCrossGenEvo) crossGenCount++;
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
if (wildCount !== 456) errors.push(`Expected 456 wilds (288 Mainland + 168 Archipelago), got ${wildCount}`);
if (crossGenCount !== 16) errors.push(`Expected 16 cross-gen evolutions, got ${crossGenCount}`);
if (bossCount !== 36) errors.push(`Expected 36 bosses/wardens (24 Mainland + 12 Archipelago), got ${bossCount}`);
if (mythicalCount !== 31) errors.push(`Expected 31 mythicals (27 Mainland + 4 Archipelago), got ${mythicalCount}`);

const subRouteIds = Object.keys(subRouteCounts).sort();
if (subRouteIds.length !== 30) {
  errors.push(`Expected 30 wild sub-routes (18 Mainland + 12 Archipelago), got ${subRouteIds.length}`);
}

if (errors.length > 0) {
  console.error('Lexidex compilation FAILED with errors:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

const outPath = path.join(ROOT, 'src/data/monsters.json');
fs.writeFileSync(outPath, JSON.stringify(combined, null, 2) + '\n', 'utf8');

console.log(
  `Compiled 560-Monster Lexidex -> ${path.relative(ROOT, outPath)}\n` +
    `  Starters: ${starterCount} | Wilds: ${wildCount} (${subRouteIds.length} sub-routes) | ` +
    `Cross-Gen: ${crossGenCount} | Bosses/Wardens: ${bossCount} | Mythicals: ${mythicalCount}`
);
