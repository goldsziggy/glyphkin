#!/usr/bin/env node
/**
 * Enriches src/data/monsters.json with:
 *  1. Curated new evolution chains (from EXTRA_EVOLUTION_CHAINS) linking cohesive solo Glyphkins
 *  2. Rich Pokédex metadata (`category`, `heightM`, `weightKg`, `dexEntry`) across all 360 monsters
 *
 * Safe & idempotent: preserves all 360 dex numbers, starter/wild/boss/mythical counts, and sub-routes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MONSTERS_PATH = path.join(ROOT, 'src', 'data', 'monsters.json');

const EXTRA_CHAINS = [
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
  [/owl|bird|wren|hawk|falcon|griff|swan|heron|robin|quail|phoenix|crow|wing|jay|lark/i, 'Avian'],
  [/dragon|drake|wyrm|saur|rex|leviathan|serpent/i, 'Drake'],
  [/turtle|tortoise|shell|crab|claw|beetle|bug|snail|slug/i, 'Carapace'],
  [/bear|cub|ursa|ram|goat|bull|ox|stag|deer|fawn|boar|lion|hound|dog|pup|wolf/i, 'Beast'],
  [/whale|fish|dolphin|seal|otter|frog|toad|newt|axolotl|jelly|kraken|squid/i, 'Aquatic'],
  [/bat|moth|bee|wasp|fly|spider|ant|sting/i, 'Wingling'],
  [/wisp|ghost|shade|spirit|imp|jinx|lamp|orb|clock|bell|gear|bot|golem|titan|knight/i, 'Construct'],
];

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const monsters = JSON.parse(fs.readFileSync(MONSTERS_PATH, 'utf8'));
const byId = new Map(monsters.map((m) => [m.id, m]));

let linkedCount = 0;
for (const link of EXTRA_CHAINS) {
  const from = byId.get(link.fromId);
  const to = byId.get(link.toId);
  if (!from || !to) continue;
  from.evolution = link.milestone
    ? { evolvesTo: link.toId, minLevel: link.minLevel, milestone: link.milestone }
    : { evolvesTo: link.toId, minLevel: link.minLevel };
  from.evolutionLine = link.lineId;
  to.evolutionLine = link.lineId;
  from.stage = link.fromStage;
  to.stage = link.toStage;
  from.isSolo = false;
  to.isSolo = false;
  linkedCount++;
}

for (const m of monsters) {
  const h = hashStr(`${m.id}:${m.name}`);
  const adjList = ADJS[m.element] || ['Rune'];
  const adj = adjList[h % adjList.length];
  let noun = 'Glyphkin';
  const search = `${m.name} ${m.description} ${m.visualPrompt || ''}`;
  for (const [re, lbl] of NOUNS) {
    if (re.test(search)) {
      noun = lbl;
      break;
    }
  }
  const roleSuffix = m.isMythical ? 'Mythic' : m.isBoss ? 'Warden' : m.isAlphaWarden ? 'Alpha' : noun;
  m.category = `${adj} ${roleSuffix} Glyphkin`;

  const statPower = (m.baseStats.hp + m.baseStats.atk + m.baseStats.def + m.baseStats.spd) / 4;
  const stageBaseH = m.isMythical
    ? 2.2
    : m.isBoss || m.isAlphaWarden
      ? 2.0
      : m.stage === 3
        ? 1.65
        : m.stage === 2
          ? 1.05
          : 0.45;
  const heightM = Number(Math.max(0.2, Math.min(4.8, stageBaseH + ((h % 45) / 100) + (statPower - 55) * 0.006)).toFixed(1));
  const bulkFactor = (m.baseStats.hp * 0.6 + m.baseStats.def * 0.8) / 80;
  const stageBaseW = m.isMythical
    ? 92
    : m.isBoss || m.isAlphaWarden
      ? 110
      : m.stage === 3
        ? 64
        : m.stage === 2
          ? 26
          : 5.5;
  const jitterW = ((h >> 4) % 35) * (m.stage === 1 ? 0.35 : 0.9);
  const weightKg = Number(Math.max(0.8, Math.min(420, stageBaseW * Math.max(0.55, bulkFactor) + jitterW)).toFixed(1));

  m.heightM = heightM;
  m.weightKg = weightKg;

  const bInfo = BIOME_HABITAT[m.biome] || BIOME_HABITAT.HomeRowMeadows;
  const focusNote =
    m.pedagogicalFocus ||
    (Array.isArray(m.keyboardFocus) && m.keyboardFocus.length
      ? `${m.keyboardFocus.slice(0, 6).map((k) => String(k).toUpperCase()).join('·')} keystrokes`
      : 'steady cadence');

  const stageNote = m.isMythical
    ? `Rarely sighted even by veteran Scribes, it resonates across ${bInfo.habit}.`
    : m.isBoss
      ? `Honored as an apex partner in ${bInfo.label}, it tests a Scribe's poise with ${focusNote}.`
      : m.evolution
        ? `Often spotted roaming ${bInfo.habit}, its "${m.glyph}" mark brightens as it nears evolution.`
        : `Thriving in ${bInfo.habit}, it responds eagerly when a Scribe types "${m.baseWord}" with crisp ${focusNote}.`;

  const cleanDesc = String(m.description || '').trim().replace(/\.$/, '');
  m.dexEntry = `${cleanDesc}. ${stageNote}`;
}

fs.writeFileSync(MONSTERS_PATH, JSON.stringify(monsters, null, 2) + '\n', 'utf8');
const totalEvolving = monsters.filter((m) => Boolean(m.evolution)).length;
console.log(`Enriched all ${monsters.length} monsters with Pokédex metadata + ${linkedCount} new evolution links (${totalEvolving} total evolving monsters).`);
