#!/usr/bin/env node
/**
 * Idempotent Master Move List (160 Moves) & Unique 560-Monster Skills/Abilities Compiler
 * (Concierge Article 4: Safe to run twice | Article 9: Build the lever)
 *
 * 1. Enriches all 100 canonical moves with RPG names & VFX labels, and appends 60 new
 *    high-personality moves across Ember, Tide, Volt, Terra, Gloom, and Universal (160 total).
 * 2. Assigns EVERY SINGLE ONE of the 560 Glyphkin:
 *    - A refreshed, stage- & theme-matched 4-move default loadout (`moves`)
 *    - A curated 8-12 move `learnset`
 *    - A 100% unique Pokémon-style Innate Passive Ability (`ability`) with trigger, effect & VFX
 *    - A 100% unique Digimon/Pokémon Signature Skill (`signatureSkill`) with callout, bonus & VFX
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MOVES_PATH = path.join(ROOT, 'src', 'data', 'moves.json');
const MONSTERS_PATH = path.join(ROOT, 'src', 'data', 'monsters.json');

// ---------------------------------------------------------------------------
// 1. Existing 100 Moves: RPG Display Names & VFX Labels
// ---------------------------------------------------------------------------
const EXISTING_MOVE_META = {
  // Ember (16)
  emb_01: { name: 'Cinder Spark', vfxLabel: 'Ember Slash' },
  emb_02: { name: 'Charred Claw', vfxLabel: 'Cross Flame Slash' },
  emb_03: { name: 'Searing Lance', vfxLabel: 'Piercing Fire Spear' },
  emb_04: { name: 'Pop-Spark Burst', vfxLabel: 'Triple Firecracker Pop' },
  emb_05: { name: 'Blinding Flare', vfxLabel: 'Solar Flash Burst' },
  emb_06: { name: 'Scalding Jet', vfxLabel: 'Superheated Steam Cone' },
  emb_07: { name: 'Twin Pyre', vfxLabel: 'Twin Flame Pillars' },
  emb_08: { name: 'Magma Slam', vfxLabel: 'Molten Meteor Impact' },
  emb_09: { name: 'Blaze Crescent', vfxLabel: 'Raging Fire Arc' },
  emb_10: { name: 'Thermal Pulse', vfxLabel: 'Heatwave Shock Rings' },
  emb_11: { name: 'Sizzle Vortex', vfxLabel: 'Whirling Ember Swirl' },
  emb_12: { name: 'Kindle Focus', vfxLabel: 'Rising Hearth Aura' },
  emb_13: { name: 'Cinder Shower', vfxLabel: 'Falling Ember Rain' },
  emb_14: { name: 'Solar Ray', vfxLabel: 'Radiant Sunbeam + Heal' },
  emb_15: { name: 'Inferno Nova', vfxLabel: 'Screen-Shaking Fire Nova' },
  emb_16: { name: 'Phoenix Wings', vfxLabel: 'Golden Flame Wings + Heal' },
  // Tide (16)
  tid_01: { name: 'Dew Volley', vfxLabel: 'Triple Water Darts' },
  tid_02: { name: 'Cleansing Wash', vfxLabel: 'Purifying Wave Arc' },
  tid_03: { name: 'Pouring Rain', vfxLabel: 'Cascading Raindrops' },
  tid_04: { name: 'Mist Spray', vfxLabel: 'Chilling Mist Cone' },
  tid_05: { name: 'Flask Crash', vfxLabel: 'Crashing Wave Orb' },
  tid_06: { name: 'Cross Splash', vfxLabel: 'Twin Water Slashes' },
  tid_07: { name: 'Resonant Ripple', vfxLabel: 'Quad Sonar Ripples' },
  tid_08: { name: 'Cavern Geyser', vfxLabel: 'Erupting Hydro Pillar' },
  tid_09: { name: 'Ocean Crest', vfxLabel: 'Towering Tidal Wave' },
  tid_10: { name: 'Hydro Stream', vfxLabel: 'Pressurized Aqua Beam' },
  tid_11: { name: 'Downpour Soak', vfxLabel: 'Torrential Rainstorm' },
  tid_12: { name: 'Healing Tide', vfxLabel: 'Spring Restoration Aura' },
  tid_13: { name: 'Bubble Barrier', vfxLabel: 'Orbiting Bubble Shield' },
  tid_14: { name: 'Glacier Shards', vfxLabel: 'Freezing Crystal Barrage' },
  tid_15: { name: 'Whirlpool Abyss', vfxLabel: 'Raging Hydro Vortex' },
  tid_16: { name: 'Mythic Tsunami', vfxLabel: 'Colossal Tidal Deluge' },
  // Volt (16)
  vlt_01: { name: 'Flash Dash', vfxLabel: 'Lightning Lance Blitz' },
  vlt_02: { name: 'Static Snap', vfxLabel: 'Twin Spark Pops' },
  vlt_03: { name: 'Zip Bolt', vfxLabel: 'Zigzag Electric Arc' },
  vlt_04: { name: 'Shock Zap!', vfxLabel: 'Chained Static Sparks' },
  vlt_05: { name: 'Spark Surge', vfxLabel: 'Quad Chain Lightning' },
  vlt_06: { name: 'Resonant Buzz', vfxLabel: 'Electromagnetic Rings' },
  vlt_07: { name: 'Quirk Arc', vfxLabel: 'Triple Forked Bolts' },
  vlt_08: { name: 'Zigzag Cleave', vfxLabel: 'Plasma X-Slash' },
  vlt_09: { name: 'Sky Thunder', vfxLabel: 'Heavenly Thunderstrike' },
  vlt_10: { name: 'Volt-7 Beam', vfxLabel: 'Overclocked Ion Beam' },
  vlt_11: { name: 'Jolt Burst', vfxLabel: 'Quad Electro Bursts' },
  vlt_12: { name: 'Turbo Charge', vfxLabel: 'Supercharged Speed Aura' },
  vlt_13: { name: 'Static Cyclone', vfxLabel: 'Orbiting Ion Vortex' },
  vlt_14: { name: 'Polaris Call', vfxLabel: 'Starlight Sky Bolt' },
  vlt_15: { name: 'High Voltage', vfxLabel: 'Triple Thunder Barrage' },
  vlt_16: { name: 'Sonic Xylophone', vfxLabel: 'Prismatic Glyph Storm' },
  // Terra (16)
  ter_01: { name: 'Stone Drop', vfxLabel: 'Falling Pebble Shower' },
  ter_02: { name: 'Earth Slam', vfxLabel: 'Seismic Shock Rings' },
  ter_03: { name: 'Rock Volley', vfxLabel: 'Triple Stone Darts' },
  ter_04: { name: 'Crumb Shatter', vfxLabel: 'Armor-Chipping Rock Burst' },
  ter_05: { name: 'Oak Spikes', vfxLabel: 'Rising Stone Spikes' },
  ter_06: { name: 'Tower Crush', vfxLabel: 'Colossal Earth Pillar' },
  ter_07: { name: 'Boulder Roll', vfxLabel: 'Crashing Meteor Boulder' },
  ter_08: { name: 'Fault Quake', vfxLabel: 'Tectonic Ground Fissure' },
  ter_09: { name: 'Castle Rampart', vfxLabel: 'Fortress Spikes + Shield' },
  ter_10: { name: 'Gear-8 Press', vfxLabel: 'Spinning Brass Cogwheel' },
  ter_11: { name: 'Granite Guard', vfxLabel: 'Hexagonal Earth Aegis' },
  ter_12: { name: 'Root Anchor', vfxLabel: 'Tangling Emerald Vines' },
  ter_13: { name: 'Brick Counter', vfxLabel: 'Reflective Masonry Slam' },
  ter_14: { name: 'Living Fortress', vfxLabel: 'Bastion Shield + Heal' },
  ter_15: { name: 'Keycap Monolith', vfxLabel: 'Titanic Monolith Impact' },
  ter_16: { name: 'Gaia Labyrinth', vfxLabel: 'Earth-Shattering Quake' },
  // Gloom (16)
  glm_01: { name: 'Fade Swipe', vfxLabel: 'Twilight Shadow Slash' },
  glm_02: { name: 'Hush Pulse', vfxLabel: 'Silencing Void Rings' },
  glm_03: { name: 'Dim Darts', vfxLabel: 'Shadow Needle Volley' },
  glm_04: { name: 'Wink Hex', vfxLabel: 'Spectral Evil Eye' },
  glm_05: { name: 'Shade Tendrils', vfxLabel: 'Grasping Shadow Vines' },
  glm_06: { name: 'Cloak Wave', vfxLabel: 'Dark Crescent Slash' },
  glm_07: { name: 'Nightfall Arc', vfxLabel: 'Moonlit Shadow Wave' },
  glm_08: { name: 'Riddle Runes', vfxLabel: 'Whirling Arcane Glyphs' },
  glm_09: { name: 'Shadow Rend', vfxLabel: 'Triple Umbral Cross-Slash' },
  glm_10: { name: 'Zero-0 Void', vfxLabel: 'Nullifying Dark Eclipse' },
  glm_11: { name: 'Veil of Mist', vfxLabel: 'Violet Fog Shroud' },
  glm_12: { name: 'Dusk Siphon', vfxLabel: 'Draining Soul Orbs' },
  glm_13: { name: 'Total Eclipse', vfxLabel: 'Black-Sun Corona Blast' },
  glm_14: { name: 'Phantom Wings', vfxLabel: 'Evasive Shadow Wings' },
  glm_15: { name: 'Chrono Hourglass', vfxLabel: 'Time-Rewind Vortex' },
  glm_16: { name: 'Abyssal Nova', vfxLabel: 'Cosmic Void Supernova' },
  // Universal (10)
  uni_01: { name: 'Keycap Tap', vfxLabel: 'Crisp Impact Burst' },
  uni_02: { name: 'Rapid Type', vfxLabel: 'Quad Kinetic Darts' },
  uni_03: { name: 'Clean Erase', vfxLabel: 'Purifying Starlight Aura' },
  uni_04: { name: 'Zen Focus', vfxLabel: 'Golden Flow Overdrive' },
  uni_05: { name: 'Quick Shift', vfxLabel: 'Cyan Haste Surge' },
  uni_06: { name: 'Spacebar Wave', vfxLabel: 'Shockwave Pushback' },
  uni_07: { name: 'Carriage Return', vfxLabel: 'Golden Crescent Strike' },
  uni_08: { name: 'Lexicon Cascade', vfxLabel: 'Arcane Glyph Storm' },
  uni_09: { name: 'Grand Verse', vfxLabel: 'Mega Rune Tempest' },
  uni_10: { name: 'Prismatic Beam', vfxLabel: 'Full-Spectrum Aether Beam' },
  // Parry (10)
  pry_01: { name: 'Aegis Ward', vfxLabel: 'Hex Parry Deflection' },
  pry_02: { name: 'Snap Block', vfxLabel: 'Hex Parry Deflection' },
  pry_03: { name: 'Mirror Guard', vfxLabel: 'Cyan Parry Reflection' },
  pry_04: { name: 'Nimble Dodge', vfxLabel: 'Emerald Counter-Step' },
  pry_05: { name: 'Iron Deflect', vfxLabel: 'Golden Aegis Riposte' },
  pry_06: { name: 'Brace Stance', vfxLabel: 'Amber Shock Barrier' },
  pry_07: { name: 'Shield Parry', vfxLabel: 'Verdant Aegis Burst' },
  pry_08: { name: 'Bastion Parry', vfxLabel: 'Shielding Counter-Ward' },
  pry_09: { name: 'Crimson Riposte', vfxLabel: 'Fierce Parry Ricochet' },
  pry_10: { name: 'Prismatic Aegis', vfxLabel: 'Diamond Counter-Flash' },
};

// ---------------------------------------------------------------------------
// 2. 60 Brand-New High-Personality Moves (10 per Element + 10 Universal) -> 160 Total
// ---------------------------------------------------------------------------
const NEW_MOVES = [
  // ===== EMBER +10 (emb_17..emb_26) =====
  {
    id: 'emb_17', name: 'Ember Fang', word: 'fang', element: 'Ember', slot: 'Quick Jab', tier: 'T1',
    power: 43, flowGain: 0.16, status: 'Burn', flags: ['burn_chance_15'],
    description: 'Fierce blazing bite with a 15% chance to inflict Burn.',
    vfxLabel: 'Flame Fang Bite', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'emb_18', name: 'Hearth Spin', word: 'hearth', element: 'Ember', slot: 'Quick Jab', tier: 'T2',
    power: 46, flowGain: 0.18, status: 'None', flags: ['clean_crit_5'],
    description: 'Whirling flame kick; +5% bonus crit impact on 0 typos.',
    vfxLabel: 'Flame Cyclone Kick', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'emb_19', name: 'Brimstone Smash', word: 'brimstone', element: 'Ember', slot: 'Heavy Strike', tier: 'T3',
    power: 84, flowGain: 0.12, status: 'Burn', flags: ['burn_chance_25', 'breaks_terra_armor'],
    description: 'Crushes Terra Armor with volcanic rock; 25% Burn chance.',
    vfxLabel: 'Magma Eruption Slam', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'emb_20', name: 'Volcanic Lance', word: 'flare-x', element: 'Ember', slot: 'Heavy Strike', tier: 'T5',
    power: 88, flowGain: 0.12, status: 'None', flags: ['pierce_def_20'],
    description: 'Superheated magma spear that pierces 20% of enemy Def.',
    vfxLabel: 'Plasma Fire Lance', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'emb_21', name: 'Flame Cyclone', word: 'cyclone', element: 'Ember', slot: 'Skill', tier: 'T2',
    power: 62, flowGain: 0.18, status: 'Burn', flags: ['guaranteed_status'],
    description: 'Engulfs the foe in a roaring fire tornado; guaranteed Burn.',
    vfxLabel: 'Roaring Flame Cyclone', aetherGen: 1, aetherCost: 2, aetherCostMap: { Ember: 1, Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'emb_22', name: 'Cinder Mirage', word: 'mirage', element: 'Ember', slot: 'Skill', tier: 'T3',
    power: 54, flowGain: 0.15, status: 'Burn', flags: ['clean_evade_next', 'burn_chance_25'],
    description: 'Heat-haze feint; evades next enemy hit if typed with 0 typos.',
    vfxLabel: 'Heatwave Mirage Aura', aetherGen: 1, aetherCost: 2, aetherCostMap: { Ember: 1, Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'emb_23', name: 'Solar Corona', word: 'Corona', element: 'Ember', slot: 'Skill', tier: 'T4',
    power: 68, flowGain: 0.2, status: 'None', flags: ['self_atk_up_25', 'clean_heal_15', 'capitalized'],
    description: 'Ignites a golden sun crown: Atk +25% and heals 15% HP on 0 typos.',
    vfxLabel: 'Solar Aura Overdrive', aetherGen: 1, aetherCost: 2, aetherCostMap: { Ember: 1, Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'emb_24', name: 'Eruption Core', word: 'eruption', element: 'Ember', slot: 'Finisher', tier: 'T6',
    power: 106, flowGain: 0, status: 'Burn', flags: ['guaranteed_status', 'breaks_terra_armor', 'signature'],
    description: 'Splits the battlefield with molten lava pillars; guaranteed Burn.',
    vfxLabel: 'Volcanic Magma Eruption', aetherGen: 0, aetherCost: 3, aetherCostMap: { Ember: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'emb_25', name: 'Starfire Barrage', word: 'starfire', element: 'Ember', slot: 'Finisher', tier: 'T6',
    power: 108, flowGain: 0, status: 'None', flags: ['clean_guaranteed_crit', 'signature'],
    description: 'Rains blazing comet shards from orbit; guaranteed crit on 0 typos.',
    vfxLabel: 'Comet Starfall Barrage', aetherGen: 0, aetherCost: 3, aetherCostMap: { Ember: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'emb_26', name: 'Supernova Crest', word: 'Supernova', element: 'Ember', slot: 'Finisher', tier: 'T6',
    power: 114, flowGain: 0, status: 'Burn', flags: ['heal_on_hit_25', 'guaranteed_status', 'signature', 'capitalized'],
    description: 'Blinding celestial detonation that scorches foes and heals 25% HP.',
    vfxLabel: 'Supernova Digiburst', aetherGen: 0, aetherCost: 3, aetherCostMap: { Ember: 2, Wild: 1 }, poiseDamage: 3,
  },

  // ===== TIDE +10 (tid_17..tid_26) =====
  {
    id: 'tid_17', name: 'Dew Dart', word: 'dew', element: 'Tide', slot: 'Quick Jab', tier: 'T1',
    power: 43, flowGain: 0.17, status: 'None', flags: ['fast_bonus_15'],
    description: 'Razor-fast droplet strike; +15% dmg if typed in under 1.2s.',
    vfxLabel: 'Aqua Crystal Darts', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'tid_18', name: 'Coral Snap', word: 'coral', element: 'Tide', slot: 'Quick Jab', tier: 'T2',
    power: 46, flowGain: 0.16, status: 'None', flags: ['enemy_def_down_10'],
    description: 'Reef-edged pincer snap that cracks enemy Def by 10%.',
    vfxLabel: 'Coral Prism Snap', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'tid_19', name: 'Riptide Crush', word: 'riptide', element: 'Tide', slot: 'Heavy Strike', tier: 'T3',
    power: 82, flowGain: 0.12, status: 'Soak', flags: ['pierce_def_20'],
    description: 'Crushing undertow surge that ignores 20% of enemy Def.',
    vfxLabel: 'Abyssal Maelstrom Surge', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'tid_20', name: 'Geyser Burst', word: 'geyser', element: 'Tide', slot: 'Heavy Strike', tier: 'T3',
    power: 84, flowGain: 0.11, status: 'None', flags: ['breaks_shield', 'breaks_terra_armor'],
    description: 'High-pressure subterranean plume that shatters shields & armor.',
    vfxLabel: 'Hydro Geyser Pillar', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'tid_21', name: 'Frost Veil', word: 'frost', element: 'Tide', slot: 'Skill', tier: 'T2',
    power: 58, flowGain: 0.14, status: 'Soak', flags: ['freeze_2000', 'absorb_20'],
    description: 'Crystalline frost shell freezes foe 2.0s and absorbs 20% of next hit.',
    vfxLabel: 'Crystalline Ice Prism', aetherGen: 1, aetherCost: 2, aetherCostMap: { Tide: 1, Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'tid_22', name: 'Tidal Mending', word: 'spring', element: 'Tide', slot: 'Skill', tier: 'T2',
    power: 0, flowGain: 0.22, status: 'None', flags: ['heal_30', 'cleanse_all'],
    description: 'Restores 30% Max HP and washes away all negative statuses.',
    vfxLabel: 'Healing Spring Bloom', aetherGen: 1, aetherCost: 2, aetherCostMap: { Tide: 1, Wild: 1 }, poiseDamage: 0,
  },
  {
    id: 'tid_23', name: 'Maelstrom Pull', word: 'maelstrom', element: 'Tide', slot: 'Skill', tier: 'T4',
    power: 68, flowGain: 0.15, status: 'Soak', flags: ['guaranteed_status', 'pushback_2000'],
    description: 'Drags the foe into a swirling whirlpool; Soak + 2.0s bar pushback.',
    vfxLabel: 'Abyssal Maelstrom Vortex', aetherGen: 1, aetherCost: 2, aetherCostMap: { Tide: 1, Wild: 1 }, poiseDamage: 2,
  },
  {
    id: 'tid_24', name: 'Leviathan Coil', word: 'leviathan', element: 'Tide', slot: 'Finisher', tier: 'T6',
    power: 106, flowGain: 0.2, status: 'Soak', flags: ['guaranteed_status', 'signature'],
    description: 'Summons a serpentine Tidal Dragon across the arena; refunds 20% Flow.',
    vfxLabel: 'Serpentine Tidal Dragon', aetherGen: 0, aetherCost: 3, aetherCostMap: { Tide: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'tid_25', name: 'Abyssal Deluge', word: 'deluge', element: 'Tide', slot: 'Finisher', tier: 'T6',
    power: 108, flowGain: 0, status: 'Soak', flags: ['ignore_def_buffs', 'clean_streak_bonus_12', 'signature'],
    description: 'Overwhelming deep-sea torrent that ignores all enemy Def buffs.',
    vfxLabel: 'Deep-Sea Maelstrom Nova', aetherGen: 0, aetherCost: 3, aetherCostMap: { Tide: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'tid_26', name: 'Glacier Crown', word: 'Avalanche', element: 'Tide', slot: 'Finisher', tier: 'T6',
    power: 112, flowGain: 0, status: 'Soak', flags: ['freeze_2000', 'breaks_shift_shield', 'signature', 'capitalized'],
    description: 'Titanic glacial collapse that freezes enemy charge solid for 2.0s.',
    vfxLabel: 'Glacial Crystal Storm', aetherGen: 0, aetherCost: 3, aetherCostMap: { Tide: 2, Wild: 1 }, poiseDamage: 3,
  },

  // ===== VOLT +10 (vlt_17..vlt_26) =====
  {
    id: 'vlt_17', name: 'Spark Jab', word: 'arc', element: 'Volt', slot: 'Quick Jab', tier: 'T1',
    power: 43, flowGain: 0.2, status: 'None', flags: ['fast_bonus_15'],
    description: 'Blink-fast electric jab; +15% dmg if typed in under 1.2s.',
    vfxLabel: 'High-Speed Arc Bolt', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'vlt_18', name: 'Pulse Flick', word: 'pulse', element: 'Volt', slot: 'Quick Jab', tier: 'T2',
    power: 46, flowGain: 0.18, status: 'None', flags: ['clean_bonus_flow'],
    description: 'Rhythmic kinetic pulse; grants +10% bonus Flow on 0 typos.',
    vfxLabel: 'Sonic Pulse Rings', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'vlt_19', name: 'Plasma Whip', word: 'plasma', element: 'Volt', slot: 'Heavy Strike', tier: 'T3',
    power: 82, flowGain: 0.12, status: 'None', flags: ['crit_15'],
    description: 'Supercharged ion lash with +15% critical strike chance.',
    vfxLabel: 'Plasma Arc Cleave', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'vlt_20', name: 'Sonic Boom', word: 'sonic', element: 'Volt', slot: 'Heavy Strike', tier: 'T2',
    power: 80, flowGain: 0.14, status: 'None', flags: ['fast_bonus_15', 'ignore_mist'],
    description: 'Mach shockwave that pierces Mist and surges +15% dmg on fast casts.',
    vfxLabel: 'Mach Sonic Rings', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'vlt_21', name: 'Magnet Lock', word: 'magnet', element: 'Volt', slot: 'Skill', tier: 'T2',
    power: 56, flowGain: 0.16, status: 'Jolt', flags: ['next_atk_140', 'pushback_1500'],
    description: 'Locks on with magnetic static; next attack deals 1.4x damage.',
    vfxLabel: 'Magnetic Chain Lock', aetherGen: 1, aetherCost: 2, aetherCostMap: { Volt: 1, Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'vlt_22', name: 'Overdrive Core', word: 'overdrive', element: 'Volt', slot: 'Skill', tier: 'T3',
    power: 0, flowGain: 0.35, status: 'None', flags: ['self_spd_up_20', 'next_max_speed_mult'],
    description: 'Hypercharges circuitry: +35% Flow, +20% Spd, and max speed multiplier.',
    vfxLabel: 'Volt Aura Overdrive', aetherGen: 1, aetherCost: 2, aetherCostMap: { Volt: 1, Wild: 1 }, poiseDamage: 0,
  },
  {
    id: 'vlt_23', name: 'Railgun Beam', word: 'Railgun', element: 'Volt', slot: 'Skill', tier: 'T4',
    power: 72, flowGain: 0.14, status: 'Jolt', flags: ['pierce_def_20', 'guaranteed_status', 'capitalized'],
    description: 'Electromagnetic cannon beam; pierces 20% Def & Jolts foe back.',
    vfxLabel: 'Plasma Railgun Beam', aetherGen: 1, aetherCost: 2, aetherCostMap: { Volt: 1, Wild: 1 }, poiseDamage: 2,
  },
  {
    id: 'vlt_24', name: 'Tempest Lance', word: 'tempest', element: 'Volt', slot: 'Finisher', tier: 'T6',
    power: 106, flowGain: 0, status: 'Jolt', flags: ['pushback_2500', 'breaks_terra_armor', 'signature'],
    description: 'Calls down twin storm-lances; shatters armor & pushes bar back 2.5s.',
    vfxLabel: 'Stormlight Sky Thunder', aetherGen: 0, aetherCost: 3, aetherCostMap: { Volt: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'vlt_25', name: 'Starlight Dynamo', word: 'dynamo', element: 'Volt', slot: 'Finisher', tier: 'T6',
    power: 108, flowGain: 0.2, status: 'None', flags: ['clean_guaranteed_crit', 'signature'],
    description: 'Star-forged lightning burst; guaranteed crit on 0 typos + 20% Flow.',
    vfxLabel: 'Starfall Volt Barrage', aetherGen: 0, aetherCost: 3, aetherCostMap: { Volt: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'vlt_26', name: 'Hyperion Arc', word: 'Hyperion', element: 'Volt', slot: 'Finisher', tier: 'T6',
    power: 114, flowGain: 0, status: 'Jolt', flags: ['pierce_def_20', 'pushback_2500', 'signature', 'capitalized'],
    description: 'Full-screen orbital plasma railgun that shocks and staggers foes.',
    vfxLabel: 'Orbital Plasma Railgun', aetherGen: 0, aetherCost: 3, aetherCostMap: { Volt: 2, Wild: 1 }, poiseDamage: 3,
  },

  // ===== TERRA +10 (ter_17..ter_26) =====
  {
    id: 'ter_17', name: 'Pebble Shot', word: 'pebble', element: 'Terra', slot: 'Quick Jab', tier: 'T1',
    power: 43, flowGain: 0.16, status: 'None', flags: ['clean_crit_5'],
    description: 'Rapid stone sling; +5% crit impact on a 0-typo cast.',
    vfxLabel: 'Ricochet Pebble Volley', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'ter_18', name: 'Thorn Flick', word: 'thorn', element: 'Terra', slot: 'Quick Jab', tier: 'T2',
    power: 46, flowGain: 0.16, status: 'None', flags: ['enemy_def_down_10'],
    description: 'Briar-spine whip that lowers enemy Def by 10%.',
    vfxLabel: 'Emerald Thorn Lash', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'ter_19', name: 'Ironwood Bash', word: 'ironwood', element: 'Terra', slot: 'Heavy Strike', tier: 'T3',
    power: 82, flowGain: 0.12, status: 'None', flags: ['self_def_up_10', 'shield_10'],
    description: 'Ancient timber slam granting a 10% Max HP Shield.',
    vfxLabel: 'Tectonic Timber Slam', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'ter_20', name: 'Crystal Spike', word: 'crystal', element: 'Terra', slot: 'Heavy Strike', tier: 'T3',
    power: 84, flowGain: 0.11, status: 'None', flags: ['breaks_shield', 'pierce_def_20'],
    description: 'Erupts diamond-hard quartz spires; shatters shields & 20% Def.',
    vfxLabel: 'Crystal Prism Eruption', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'ter_21', name: 'Verdant Bloom', word: 'bloom', element: 'Terra', slot: 'Skill', tier: 'T2',
    power: 0, flowGain: 0.22, status: 'Guard', flags: ['heal_20', 'guaranteed_status'],
    description: 'Blossoming sanctuary restores 20% HP and applies Guard (+35% Def).',
    vfxLabel: 'Radiant Emerald Bloom', aetherGen: 1, aetherCost: 2, aetherCostMap: { Terra: 1, Wild: 1 }, poiseDamage: 0,
  },
  {
    id: 'ter_22', name: 'Tectonic Seal', word: 'tectonic', element: 'Terra', slot: 'Skill', tier: 'T3',
    power: 64, flowGain: 0.14, status: 'Guard', flags: ['shake_enemy_bar', 'pushback_1500'],
    description: 'Ground-splitting shockwave pushes enemy bar back 1.5s & grants Guard.',
    vfxLabel: 'Tectonic Shatter Wave', aetherGen: 1, aetherCost: 2, aetherCostMap: { Terra: 1, Wild: 1 }, poiseDamage: 2,
  },
  {
    id: 'ter_23', name: 'Bastion Oath', word: 'Bastion', element: 'Terra', slot: 'Skill', tier: 'T4',
    power: 58, flowGain: 0.16, status: 'Guard', flags: ['reflect_25', 'shield_10', 'capitalized'],
    description: 'Raises a crystal bastion: 10% Shield + reflects 25% of next enemy hit.',
    vfxLabel: 'Diamond Fortress Shield', aetherGen: 1, aetherCost: 2, aetherCostMap: { Terra: 1, Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'ter_24', name: 'Titan Shatter', word: 'titan', element: 'Terra', slot: 'Finisher', tier: 'T6',
    power: 106, flowGain: 0, status: 'None', flags: ['stun_2000', 'breaks_shield', 'signature'],
    description: 'Shatters the earth beneath the foe, stunning them for 2.0s.',
    vfxLabel: 'Tectonic Shatter Quake', aetherGen: 0, aetherCost: 3, aetherCostMap: { Terra: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'ter_25', name: 'Gaia Sanctuary', word: 'sanctuary', element: 'Terra', slot: 'Finisher', tier: 'T6',
    power: 104, flowGain: 0, status: 'Guard', flags: ['heal_on_hit_25', 'guaranteed_status', 'signature'],
    description: 'Unleashes ancient forest energy that strikes hard and heals 25% HP.',
    vfxLabel: 'Sanctuary Emerald Bloom', aetherGen: 0, aetherCost: 3, aetherCostMap: { Terra: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'ter_26', name: 'Worldtree Nova', word: 'Yggdrasil', element: 'Terra', slot: 'Finisher', tier: 'T6',
    power: 114, flowGain: 0, status: 'Guard', flags: ['heal_20', 'guaranteed_status', 'signature', 'capitalized'],
    description: 'Summons colossal luminous roots & golden leaves; massive dmg + Guard.',
    vfxLabel: 'Worldtree Digiburst', aetherGen: 0, aetherCost: 3, aetherCostMap: { Terra: 2, Wild: 1 }, poiseDamage: 3,
  },

  // ===== GLOOM +10 (glm_17..glm_26) =====
  {
    id: 'glm_17', name: 'Wisp Flick', word: 'wisp', element: 'Gloom', slot: 'Quick Jab', tier: 'T1',
    power: 43, flowGain: 0.17, status: 'None', flags: ['slow_bar_10'],
    description: 'Eerie phantom dart that slows enemy charge bar by 10%.',
    vfxLabel: 'Spectral Wisp Volley', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'glm_18', name: 'Hex Needle', word: 'hex', element: 'Gloom', slot: 'Quick Jab', tier: 'T2',
    power: 46, flowGain: 0.16, status: 'Mist', flags: ['silence_buffs'],
    description: 'Cursed rune pin that silences enemy buffs & sparks twilight mist.',
    vfxLabel: 'Spectral Eye Hex', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'glm_19', name: 'Umbral Cleave', word: 'umbral', element: 'Gloom', slot: 'Heavy Strike', tier: 'T3',
    power: 82, flowGain: 0.12, status: 'None', flags: ['clean_bonus_20'],
    description: 'Shadow-forged greatsword slash; +20% damage on 0 typos.',
    vfxLabel: 'Triple Umbral Slash', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'glm_20', name: 'Phantom Scythe', word: 'scythe', element: 'Gloom', slot: 'Heavy Strike', tier: 'T3',
    power: 84, flowGain: 0.12, status: 'None', flags: ['lifesteal_25'],
    description: 'Reaping twilight arc that drains 25% of damage dealt as HP.',
    vfxLabel: 'Soul-Reaping Crescent', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'glm_21', name: 'Spectral Chains', word: 'chains', element: 'Gloom', slot: 'Skill', tier: 'T2',
    power: 60, flowGain: 0.14, status: 'Mist', flags: ['guaranteed_status', 'delay_enemy_1000'],
    description: 'Binds the foe in ethereal chains; guaranteed Mist + 1.0s delay.',
    vfxLabel: 'Ethereal Spectral Chains', aetherGen: 1, aetherCost: 2, aetherCostMap: { Gloom: 1, Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'glm_22', name: 'Mirror Veil', word: 'veil', element: 'Gloom', slot: 'Skill', tier: 'T3',
    power: 54, flowGain: 0.2, status: 'Mist', flags: ['clean_evade_next'],
    description: 'Phases into twilight mirror; evades next enemy attack on 0 typos.',
    vfxLabel: 'Twilight Aura Overdrive', aetherGen: 1, aetherCost: 2, aetherCostMap: { Gloom: 1, Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'glm_23', name: 'Chrono Rift', word: 'Chrono', element: 'Gloom', slot: 'Skill', tier: 'T4',
    power: 68, flowGain: 0.15, status: 'None', flags: ['pushback_2000', 'reset_enemy_buffs', 'capitalized'],
    description: 'Shatters time around the foe, rewinding 2.0s & erasing their buffs.',
    vfxLabel: 'Arcane Chrono Shatter', aetherGen: 1, aetherCost: 2, aetherCostMap: { Gloom: 1, Wild: 1 }, poiseDamage: 2,
  },
  {
    id: 'glm_24', name: 'Void Singularity', word: 'singularity', element: 'Gloom', slot: 'Finisher', tier: 'T6',
    power: 108, flowGain: 0, status: 'Mist', flags: ['status_bonus_130', 'guaranteed_status', 'signature'],
    description: 'Collapses space into a black-hole orb; 1.3x dmg vs statused foes.',
    vfxLabel: 'Void Singularity Implosion', aetherGen: 0, aetherCost: 3, aetherCostMap: { Gloom: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'glm_25', name: 'Nightmare Crown', word: 'nightmare', element: 'Gloom', slot: 'Finisher', tier: 'T6',
    power: 106, flowGain: 0, status: 'Mist', flags: ['lifesteal_25', 'enemy_atk_down_15', 'signature'],
    description: 'Haunting starlit deluge that drains 25% HP and weakens enemy Atk.',
    vfxLabel: 'Spectral Chains Eclipse', aetherGen: 0, aetherCost: 3, aetherCostMap: { Gloom: 2, Wild: 1 }, poiseDamage: 3,
  },
  {
    id: 'glm_26', name: 'Astral Requiem', word: 'Requiem', element: 'Gloom', slot: 'Finisher', tier: 'T6',
    power: 114, flowGain: 0, status: 'Mist', flags: ['pushback_3000', 'clean_guaranteed_crit', 'signature', 'capitalized'],
    description: 'Shatters the cosmic clockface, rewinding 3.0s & critting on 0 typos.',
    vfxLabel: 'Cosmic Chrono Shatter', aetherGen: 0, aetherCost: 3, aetherCostMap: { Gloom: 2, Wild: 1 }, poiseDamage: 3,
  },

  // ===== UNIVERSAL / PRISMATIC +10 (uni_11..uni_20) =====
  {
    id: 'uni_11', name: 'Keycap Flick', word: 'flick', element: 'Universal', slot: 'Quick Jab', tier: 'T1',
    power: 40, flowGain: 0.22, status: 'None', flags: ['fast_bonus_15'],
    description: 'Snappy mechanical keystroke strike; rapid Flow generator.',
    vfxLabel: 'Sonic Keycap Burst', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'uni_12', name: 'Cadence Jab', word: 'cadence', element: 'Universal', slot: 'Quick Jab', tier: 'T2',
    power: 48, flowGain: 0.22, status: 'None', flags: ['clean_bonus_flow'],
    description: 'Rhythmic combo strike; +10% extra Flow on a clean 0-typo cast.',
    vfxLabel: 'Harmonic Sonic Rings', aetherGen: 1, aetherCost: 0, poiseDamage: 1,
  },
  {
    id: 'uni_13', name: 'Glyph Barrage', word: 'barrage', element: 'Universal', slot: 'Heavy Strike', tier: 'T2',
    power: 78, flowGain: 0.14, status: 'None', flags: ['clean_streak_bonus_12'],
    description: 'Fires luminous rune darts; +12% dmg on a 2+ clean word streak.',
    vfxLabel: 'Starfall Glyph Volley', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'uni_14', name: 'Prism Cleave', word: 'prism', element: 'Universal', slot: 'Heavy Strike', tier: 'T3',
    power: 82, flowGain: 0.14, status: 'None', flags: ['pierce_def_20', 'breaks_shield'],
    description: 'Refracted crystal blade that shatters shields & pierces 20% Def.',
    vfxLabel: 'Crystal Prism Cleave', aetherGen: 2, aetherCost: 0, poiseDamage: 2,
  },
  {
    id: 'uni_15', name: 'Aether Chorus', word: 'chorus', element: 'Universal', slot: 'Skill', tier: 'T3',
    power: 0, flowGain: 0.35, status: 'None', flags: ['cleanse_all', 'flow_surge_40'],
    description: 'Harmonic chant cleanses all debuffs and surges Flow by +40%.',
    vfxLabel: 'Prismatic Aura Overdrive', aetherGen: 1, aetherCost: 2, aetherCostMap: { Wild: 1 }, poiseDamage: 0,
  },
  {
    id: 'uni_16', name: 'Digi-Link Pulse', word: 'digilink', element: 'Universal', slot: 'Skill', tier: 'T3',
    power: 60, flowGain: 0.2, status: 'None', flags: ['self_atk_up_25', 'shield_10'],
    description: 'Synchronizes Scribe & Glyphkin: Atk +25% and grants a 10% Shield.',
    vfxLabel: 'Digi-Matrix Link Burst', aetherGen: 1, aetherCost: 2, aetherCostMap: { Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'uni_17', name: 'Refraction Dome', word: 'Refract', element: 'Universal', slot: 'Skill', tier: 'T4',
    power: 62, flowGain: 0.18, status: 'Guard', flags: ['reflect_25', 'capitalized'],
    description: 'Projects a rainbow prism dome: applies Guard & reflects 25% of next hit.',
    vfxLabel: 'Rainbow Prism Refraction', aetherGen: 1, aetherCost: 2, aetherCostMap: { Wild: 1 }, poiseDamage: 1,
  },
  {
    id: 'uni_18', name: 'Starfall Symphony', word: 'symphony', element: 'Universal', slot: 'Finisher', tier: 'T6',
    power: 106, flowGain: 0, status: 'None', flags: ['lexidex_scale_15', 'signature'],
    description: 'Summons a meteor shower of shooting stars scaling with your Lexidex!',
    vfxLabel: 'Celestial Starfall Barrage', aetherGen: 0, aetherCost: 3, aetherCostMap: { Wild: 2 }, poiseDamage: 3,
  },
  {
    id: 'uni_19', name: 'Omniglyph Cannon', word: 'omniglyph', element: 'Universal', slot: 'Finisher', tier: 'T6',
    power: 110, flowGain: 0, status: 'None', flags: ['clean_guaranteed_crit', 'pierce_def_20', 'signature'],
    description: 'Fires five converging rainbow prism lasers; guaranteed crit on 0 typos.',
    vfxLabel: 'Five-Beam Prism Refraction', aetherGen: 0, aetherCost: 3, aetherCostMap: { Wild: 2 }, poiseDamage: 3,
  },
  {
    id: 'uni_20', name: 'Unbound Horizon', word: 'Horizon', element: 'Universal', slot: 'Finisher', tier: 'T6',
    power: 116, flowGain: 0, status: 'None', flags: ['stun_2000', 'heal_on_hit_25', 'signature', 'capitalized'],
    description: 'Ultimate Digimon-style glyph burst: massive dmg, 2.0s stun & 25% heal!',
    vfxLabel: 'Ultimate Digivolve Burst', aetherGen: 0, aetherCost: 3, aetherCostMap: { Wild: 2 }, poiseDamage: 3,
  },
];

// ---------------------------------------------------------------------------
// 3. Handcrafted Signature Abilities & Skills for Starters, Bosses & Icons
// ---------------------------------------------------------------------------
const HANDCRAFTED_MONSTERS = {
  gk_001: {
    moves: ['emb_01', 'emb_05', 'emb_11', 'emb_17'],
    ability: {
      id: 'ab_gk_001', name: 'Cinder Whisker', trigger: 'on_clean_cast',
      summary: '0-typo Ember moves flare for +14% bonus dmg and +6% Flow.',
      lore: 'Ashkit’s A-shaped tail flame leaps higher with every crisp keystroke.',
      vfxPattern: 'aura_overdrive', accentHex: '#ff7b3b',
      effect: { damageMult: 1.14, flowBonus: 6 },
    },
    signatureSkill: {
      id: 'sk_gk_001', name: 'Cinder-A Pounce', moveId: 'emb_11', element: 'Ember',
      tagline: 'Blazing Alphabet Leap',
      description: 'Ashkit curls into a glowing "A" comet and pounces with a roaring flame cyclone (+14 Power + extra Burn burst).',
      vfxPattern: 'flame_cyclone', vfxCallout: '🔥 CINDER-A POUNCE!', accentHex: '#ff6b2b',
      bonusPower: 14, bonusEffect: 'burn_burst',
    },
  },
  gk_002: {
    moves: ['emb_17', 'emb_06', 'emb_21', 'emb_15'],
    ability: {
      id: 'ab_gk_002', name: 'Wax-Knight Mantle', trigger: 'on_low_hp',
      summary: 'Below 40% HP, ignites molten wax armor for +22% dmg and a 10% Shield.',
      lore: 'When cornered, Candling’s wax hood hardens into glowing hearth armor.',
      vfxPattern: 'aura_overdrive', accentHex: '#ff9642',
      effect: { damageMult: 1.22, shieldRatio: 0.10 },
    },
    signatureSkill: {
      id: 'sk_gk_002', name: 'Hearth-Wax Cyclone', moveId: 'emb_21', element: 'Ember',
      tagline: 'Molten Knight Whirl',
      description: 'Candling spins its blazing hood into a scorching fire vortex (+16 Power + Burn burst).',
      vfxPattern: 'flame_cyclone', vfxCallout: '🔥 HEARTH-WAX CYCLONE!', accentHex: '#ff7b3b',
      bonusPower: 16, bonusEffect: 'burn_burst',
    },
  },
  gk_003: {
    moves: ['emb_18', 'emb_19', 'emb_23', 'emb_24'],
    ability: {
      id: 'ab_gk_003', name: 'Furnace Sovereign', trigger: 'on_finisher',
      summary: 'Skills & Finishers erupt with +18% dmg and push enemy bar back 1.0s.',
      lore: 'Lanternox’s iron hearth roars like a cathedral forge during climactic strikes.',
      vfxPattern: 'magma_eruption', accentHex: '#ff5226',
      effect: { damageMult: 1.18, enemyDelayMs: 1000 },
    },
    signatureSkill: {
      id: 'sk_gk_003', name: 'Brass Hearth Eruption', moveId: 'emb_24', element: 'Ember',
      tagline: 'Forge-King Cataclysm',
      description: 'Lanternox slams its blazing iron horns to split the ground in magma plumes (+20 Power + Burn burst).',
      vfxPattern: 'magma_eruption', vfxCallout: '🌋 BRASS HEARTH ERUPTION!', accentHex: '#ff4818',
      bonusPower: 20, bonusEffect: 'burn_burst',
    },
  },
  gk_004: {
    moves: ['tid_01', 'tid_05', 'tid_11', 'tid_17'],
    ability: {
      id: 'ab_gk_004', name: 'Tideglass Brew', trigger: 'on_clean_cast',
      summary: '0-typo Tide moves restore 6% Max HP and grant +6% Flow.',
      lore: 'Flaskit’s enchanted glass belly shimmers with restorative spring water.',
      vfxPattern: 'emerald_bloom', accentHex: '#4cc3ff',
      effect: { healRatio: 0.06, flowBonus: 6 },
    },
    signatureSkill: {
      id: 'sk_gk_004', name: 'S-Wave Surge', moveId: 'tid_11', element: 'Tide',
      tagline: 'Enchanted Flask Deluge',
      description: 'Flaskit uncorks a spiraling S-curve hydro dragon across the field (+14 Power + Soak surge).',
      vfxPattern: 'tidal_dragon', vfxCallout: '💧 S-WAVE SURGE!', accentHex: '#38b6ff',
      bonusPower: 14, bonusEffect: 'soak_surge',
    },
  },
  gk_007: {
    moves: ['ter_01', 'ter_05', 'ter_11', 'ter_17'],
    ability: {
      id: 'ab_gk_007', name: 'Cobblestone Shell', trigger: 'on_entry',
      summary: 'Enters battle with a 14% Max HP Stone Shield and +10% Flow.',
      lore: 'Pebblin stacks home-row keystones into an impenetrable mossy shell.',
      vfxPattern: 'crystal_prism', accentHex: '#73d65b',
      effect: { shieldRatio: 0.14, flowBonus: 10 },
    },
    signatureSkill: {
      id: 'sk_gk_007', name: 'D-Quake Bastion', moveId: 'ter_05', element: 'Terra',
      tagline: 'Keystone Tremor Guard',
      description: 'Pebblin shatters the earth with hexagonal stone spikes (+14 Power + Terra Aegis shield).',
      vfxPattern: 'tectonic_shatter', vfxCallout: '🪨 D-QUAKE BASTION!', accentHex: '#65c957',
      bonusPower: 14, bonusEffect: 'terra_aegis',
    },
  },
  gk_121: {
    moves: ['vlt_01', 'vlt_05', 'vlt_11', 'vlt_17'],
    ability: {
      id: 'ab_gk_121', name: 'F-Key Overclock', trigger: 'on_fast_cast',
      summary: 'Typing above your rolling WPM arcs +14% dmg and +8% Flow.',
      lore: 'Fusekit’s static whiskers crackle whenever your left index finger flies.',
      vfxPattern: 'sonic_rings', accentHex: '#ffe04d',
      effect: { damageMult: 1.14, flowBonus: 8 },
    },
    signatureSkill: {
      id: 'sk_gk_121', name: 'Arc-F Blitz', moveId: 'vlt_11', element: 'Volt',
      tagline: 'High-Voltage Rail Dash',
      description: 'Fusekit accelerates to plasma velocity and blasts an electric rail-beam (+14 Power + Volt chain).',
      vfxPattern: 'plasma_railgun', vfxCallout: '⚡ ARC-F BLITZ!', accentHex: '#ffe042',
      bonusPower: 14, bonusEffect: 'volt_chain',
    },
  },
  gk_124: {
    moves: ['glm_01', 'glm_05', 'glm_11', 'glm_17'],
    ability: {
      id: 'ab_gk_124', name: 'Hex-J Mischief', trigger: 'on_status_hit',
      summary: 'Striking statused foes deals +16% dmg and drains 6% Max HP.',
      lore: 'Jinxling delights in twilight riddles that siphon enemy momentum.',
      vfxPattern: 'spectral_chains', accentHex: '#a78bfa',
      effect: { damageMult: 1.16, healRatio: 0.06 },
    },
    signatureSkill: {
      id: 'sk_gk_124', name: 'Jinx-J Eclipse', moveId: 'glm_11', element: 'Gloom',
      tagline: 'Twilight Trickster Bind',
      description: 'Jinxling snares the foe in spectral violet chains and siphons their spark (+14 Power + Gloom drain).',
      vfxPattern: 'spectral_chains', vfxCallout: '☾ JINX-J ECLIPSE!', accentHex: '#9f7aea',
      bonusPower: 14, bonusEffect: 'gloom_drain',
    },
  },
  gk_106: {
    moves: ['ter_18', 'ter_19', 'ter_22', 'ter_24'],
    ability: {
      id: 'ab_gk_106', name: 'Caps-Lock Sovereign', trigger: 'on_entry',
      summary: 'Enters with 16% Armor Shield, +15% Flow, and shakes foe charge back 1.0s.',
      lore: 'Meadowvale’s legendary Typorex announces every duel with a mechanical thunder-clack.',
      vfxPattern: 'tectonic_shatter', accentHex: '#ffd754',
      effect: { shieldRatio: 0.16, flowBonus: 15, enemyDelayMs: 1000 },
    },
    signatureSkill: {
      id: 'sk_gk_106', name: 'Caps-Lock Extinction', moveId: 'ter_24', element: 'Terra',
      tagline: 'Scribe Master Ace Finisher',
      description: 'Typorex drops a titanic gilded carriage-bar from the heavens, cracking the battlefield (+22 Power + Pierce Crit).',
      vfxPattern: 'digivolve_burst', vfxCallout: '🦖 CAPS-LOCK EXTINCTION!', accentHex: '#ffd754',
      bonusPower: 22, bonusEffect: 'pierce_crit',
    },
  },
};

// ---------------------------------------------------------------------------
// 4. Deterministic Rich Generators for All 560 Monsters
// ---------------------------------------------------------------------------
function fnv1a(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const ELEMENT_ACCENT = {
  Ember: '#ff7b3b',
  Tide: '#4cc3ff',
  Volt: '#ffe04d',
  Terra: '#73d65b',
  Gloom: '#a78bfa',
};

const ELEMENT_EMOJI = {
  Ember: '🔥',
  Tide: '💧',
  Volt: '⚡',
  Terra: '◆',
  Gloom: '☾',
};

const ABILITY_PREFIXES = {
  Ember: [
    'Cinder', 'Pyre', 'Hearth', 'Solar', 'Blaze', 'Magma', 'Scald', 'Forge',
    'Phoenix', 'Flare', 'Scorch', 'Kindle', 'Ash', 'Brimstone', 'Nova', 'Ember',
    'Volcanic', 'Radiant', 'Ignite', 'Brazier', 'Corona', 'Spark', 'Molten', 'Starfire',
  ],
  Tide: [
    'Ripple', 'Tidal', 'Glacier', 'Coral', 'Mist', 'Abyssal', 'Brook', 'Torrent',
    'Maelstrom', 'Dew', 'Lagoon', 'Frost', 'Geyser', 'Siren', 'Spring', 'Brine',
    'Cascade', 'Monsoon', 'Tideglass', 'Surf', 'Kelp', 'Shoal', 'Deluge', 'Prism-Tide',
  ],
  Volt: [
    'Static', 'Plasma', 'Thunder', 'Hyper', 'Arc', 'Sonic', 'Dynamo', 'Polaris',
    'Surge', 'Circuit', 'Magnet', 'Ion', 'Tempest', 'Flash', 'Volt', 'Overclock',
    'Pulse', 'Kinetic', 'Galvanic', 'Tesla', 'Rail', 'Spark', 'Zephyr', 'Beacon',
  ],
  Terra: [
    'Granite', 'Moss', 'Tectonic', 'Verdant', 'Ironwood', 'Crystal', 'Bastion', 'Monolith',
    'Quarry', 'Clover', 'Amber', 'Gaia', 'Fortress', 'Boulder', 'Canopy', 'Thorn',
    'Keystone', 'Folio', 'Root', 'Seismic', 'Quartz', 'Oak', 'Terrace', 'Worldtree',
  ],
  Gloom: [
    'Umbral', 'Spectral', 'Chrono', 'Astral', 'Eclipse', 'Phantom', 'Void', 'Velvet',
    'Hex', 'Twilight', 'Inkwell', 'Dusk', 'Mirage', 'Wisp', 'Nightfall', 'Riddle',
    'Lumen', 'Omen', 'Requiem', 'Nebula', 'Whisper', 'Abyss', 'Mirror', 'Shadow',
  ],
};

const ABILITY_NOUNS = [
  'Heart', 'Core', 'Mantle', 'Cadence', 'Pulse', 'Soul', 'Instinct', 'Resonance',
  'Crest', 'Aura', 'Reflex', 'Tempo', 'Drive', 'Ward', 'Echo', 'Spirit',
  'Veil', 'Matrix', 'Harmony', 'Catalyst', 'Focus', 'Spark', 'Stride', 'Pact',
];

const SKILL_ADJECTIVES = {
  Ember: ['Blazing', 'Crimson', 'Solar', 'Molten', 'Cinder', 'Supernova', 'Radiant', 'Volcanic', 'Inferno', 'Starfire', 'Pyre', 'Hearth'],
  Tide: ['Tidal', 'Glacial', 'Abyssal', 'Crystal', 'Maelstrom', 'Torrent', 'Riptide', 'Azure', 'Monsoon', 'Coral', 'Frosted', 'Leviathan'],
  Volt: ['Hyper', 'Plasma', 'Sonic', 'Thunder', 'Railgun', 'Tempest', 'Static', 'Orbital', 'Kinetic', 'Galvanic', 'Starlight', 'Overdrive'],
  Terra: ['Tectonic', 'Verdant', 'Monolith', 'Crystal', 'Ironwood', 'Seismic', 'Bastion', 'Emerald', 'Worldtree', 'Granite', 'Gaia', 'Quartz'],
  Gloom: ['Abyssal', 'Chrono', 'Spectral', 'Eclipse', 'Phantom', 'Astral', 'Umbral', 'Void', 'Nightmare', 'Requiem', 'Nebula', 'Twilight'],
};

const SKILL_NOUNS = [
  'Cannon', 'Fang', 'Cyclone', 'Nova', 'Lancer', 'Breaker', 'Storm', 'Ray',
  'Eruption', 'Vortex', 'Symphony', 'Shatter', 'Barrage', 'Blade', 'Rift', 'Pulse',
  'Dominion', 'Cascade', 'Flare', 'Overdrive', 'Judgement', 'Spiral', 'Burst', 'Strike',
];

const TRIGGER_TEMPLATES = [
  {
    trigger: 'on_clean_cast',
    build: (el, stage) => ({
      summary: `0-typo ${el} casts ignite +${10 + stage * 3}% bonus dmg and +${4 + stage * 2}% Flow.`,
      vfxPattern: el === 'Terra' ? 'emerald_bloom' : 'aura_overdrive',
      effect: { damageMult: Number((1.10 + stage * 0.03).toFixed(2)), flowBonus: 4 + stage * 2 },
    }),
  },
  {
    trigger: 'on_fast_cast',
    build: (el, stage) => ({
      summary: `Words typed above rolling WPM surge +${12 + stage * 3}% dmg and push foe back ${450 + stage * 150}ms.`,
      vfxPattern: el === 'Volt' ? 'sonic_rings' : 'aura_overdrive',
      effect: { damageMult: Number((1.12 + stage * 0.03).toFixed(2)), enemyDelayMs: 450 + stage * 150 },
    }),
  },
  {
    trigger: 'on_entry',
    build: (el, stage) => ({
      summary: `Enters battle with +${10 + stage * 4}% Flow and a ${8 + stage * 3}% Max HP Shield.`,
      vfxPattern: el === 'Terra' ? 'crystal_prism' : 'digivolve_burst',
      effect: { flowBonus: 10 + stage * 4, shieldRatio: Number((0.08 + stage * 0.03).toFixed(2)) },
    }),
  },
  {
    trigger: 'on_parry',
    build: (el, stage) => ({
      summary: `Perfect Parries unleash a ${8 + stage * 5}-dmg ${el} counter-spark and heal ${5 + stage * 2}% HP.`,
      vfxPattern: el === 'Volt' ? 'chain_arc' : 'prism_refraction',
      effect: { bonusDamage: 8 + stage * 5, healRatio: Number((0.05 + stage * 0.02).toFixed(2)), flowBonus: 6 },
    }),
  },
  {
    trigger: 'on_low_hp',
    build: (el, stage) => ({
      summary: `At <= 40% HP, awakens crisis power: +${18 + stage * 4}% dmg and +${6 + stage * 2}% Flow per cast.`,
      vfxPattern: 'aura_overdrive',
      effect: { damageMult: Number((1.18 + stage * 0.04).toFixed(2)), flowBonus: 6 + stage * 2 },
    }),
  },
  {
    trigger: 'on_super_hit',
    build: (el, stage) => ({
      summary: `Super Effective strikes add +${10 + stage * 3}% dmg, +1 Poise crack, and +${5 + stage * 2}% Flow.`,
      vfxPattern: 'starfall_barrage',
      effect: { damageMult: Number((1.10 + stage * 0.03).toFixed(2)), poiseBonus: 1, flowBonus: 5 + stage * 2 },
    }),
  },
  {
    trigger: 'on_status_hit',
    build: (el, stage) => {
      const stByEl = { Ember: 'Burn', Tide: 'Soak', Volt: 'Jolt', Terra: 'Guard', Gloom: 'Mist' };
      return {
        summary: `VS statused foes deals +${12 + stage * 3}% dmg; ${18 + stage * 4}% chance to spark ${stByEl[el]}.`,
        vfxPattern: el === 'Gloom' ? 'spectral_chains' : 'crystal_prism',
        effect: {
          damageMult: Number((1.12 + stage * 0.03).toFixed(2)),
          statusChance: Number((0.18 + stage * 0.04).toFixed(2)),
          statusType: stByEl[el],
        },
      };
    },
  },
  {
    trigger: 'on_finisher',
    build: (el, stage) => ({
      summary: `Skills & Finishers unleash +${14 + stage * 4}% dmg and heal ${6 + stage * 2}% Max HP.`,
      vfxPattern: 'digivolve_burst',
      effect: { damageMult: Number((1.14 + stage * 0.04).toFixed(2)), healRatio: Number((0.06 + stage * 0.02).toFixed(2)) },
    }),
  },
];

const SIGNATURE_VFX_BY_ELEMENT = {
  Ember: ['flame_cyclone', 'magma_eruption', 'starfall_barrage', 'nova', 'wings', 'solar_flare', 'pillar', 'digivolve_burst'],
  Tide: ['tidal_dragon', 'abyssal_maelstrom', 'ice_shards', 'wave_crest', 'crystal_prism', 'vortex', 'beam', 'emerald_bloom'],
  Volt: ['plasma_railgun', 'sky_thunder', 'sonic_rings', 'starfall_barrage', 'chain_arc', 'prism_refraction', 'glyph_storm', 'digivolve_burst'],
  Terra: ['tectonic_shatter', 'emerald_bloom', 'crystal_prism', 'quake_fissure', 'meteor', 'pillar', 'gears', 'digivolve_burst'],
  Gloom: ['void_singularity', 'spectral_chains', 'chrono_shatter', 'eclipse', 'soul_drain', 'prism_refraction', 'nova', 'starfall_barrage'],
};

const SIGNATURE_BONUS_BY_ELEMENT = {
  Ember: ['burn_burst', 'flow_overdrive', 'pierce_crit', 'prism_nova'],
  Tide: ['soak_surge', 'time_freeze', 'flow_overdrive', 'prism_nova'],
  Volt: ['volt_chain', 'flow_overdrive', 'pierce_crit', 'prism_nova'],
  Terra: ['terra_aegis', 'pierce_crit', 'time_freeze', 'prism_nova'],
  Gloom: ['gloom_drain', 'time_freeze', 'pierce_crit', 'prism_nova'],
};

const BONUS_EFFECT_DESC = {
  burn_burst: 'detonates bonus scorch sparks & ignites Burn',
  soak_surge: 'floods enemy charge back 1.0s & splashes Soak',
  volt_chain: 'arcs bonus chain lightning & surges +12% Flow',
  terra_aegis: 'forges a 12% Max HP Shield & cracks extra Poise',
  gloom_drain: 'siphons 18% of damage dealt as HP & shrouds Mist',
  flow_overdrive: 'surges +18% Flow & accelerates next strike',
  pierce_crit: 'pierces enemy defense & deals amplified crit impact',
  time_freeze: 'freezes & rewinds the enemy charge bar by 1.4s',
  prism_nova: 'refracts rainbow shockwaves for +10% Flow & bonus damage',
};

function run() {
  const rawMoves = JSON.parse(fs.readFileSync(MOVES_PATH, 'utf8'));
  const base100 = rawMoves.filter((m) => !NEW_MOVES.some((nm) => nm.id === m.id));

  // Enrich base 100 moves with names & vfxLabel cleanly
  const enrichedBase = base100.map((m) => {
    const meta = EXISTING_MOVE_META[m.id];
    return {
      ...m,
      name: meta?.name ?? m.name ?? `${m.element} ${m.word[0].toUpperCase()}${m.word.slice(1)}`,
      vfxLabel: meta?.vfxLabel ?? m.vfxLabel ?? `${m.element} Impact`,
    };
  });

  const allMoves = [...enrichedBase, ...NEW_MOVES];
  const moveById = new Map(allMoves.map((m) => [m.id, m]));

  // Partition moves by element and slot for diverse moveset & learnset assembly
  const pool = {};
  for (const el of ['Ember', 'Tide', 'Volt', 'Terra', 'Gloom', 'Universal']) {
    pool[el] = {
      'Quick Jab': allMoves.filter((m) => m.element === el && m.slot === 'Quick Jab'),
      'Heavy Strike': allMoves.filter((m) => m.element === el && m.slot === 'Heavy Strike'),
      Skill: allMoves.filter((m) => m.element === el && m.slot === 'Skill'),
      Finisher: allMoves.filter((m) => m.element === el && m.slot === 'Finisher'),
    };
  }

  const monsters = JSON.parse(fs.readFileSync(MONSTERS_PATH, 'utf8'));
  const usedAbilityNames = new Set();
  const usedSkillNames = new Set();

  // Reserve handcrafted names first
  for (const hc of Object.values(HANDCRAFTED_MONSTERS)) {
    usedAbilityNames.add(hc.ability.name);
    usedSkillNames.add(hc.signatureSkill.name);
  }

  const pickFrom = (arr, h, shift = 0) => arr[(h >>> shift) % arr.length];

  const updatedMonsters = monsters.map((mon) => {
    const h = fnv1a(`${mon.id}:${mon.name}:${mon.element}:${mon.dexNumber}`);
    const el = mon.element;
    const ep = pool[el];
    const up = pool.Universal;
    const hc = HANDCRAFTED_MONSTERS[mon.id];

    // 1. Build refreshed, diverse 4-move loadout (1 Quick Jab, 1 Heavy Strike, 1 Skill, 1 Finisher/2nd Tech)
    let moves;
    if (hc?.moves) {
      moves = [...hc.moves];
    } else {
      // Stage 1 starters keep T1-T2 home-row friendly moves; Stage 2/3/Boss/Mythical unlock higher-tier & new moves!
      const maxTier = mon.isMythical || mon.isBoss || mon.stage === 3 ? 6 : mon.stage === 2 ? 5 : 3;
      const tierNum = (mv) => Number(mv.tier.replace('T', '')) || 1;
      const filterTier = (arr) => {
        const ok = arr.filter((m) => tierNum(m) <= maxTier);
        return ok.length > 0 ? ok : arr;
      };

      const qList = filterTier(ep['Quick Jab']);
      const hList = filterTier(ep['Heavy Strike']);
      const sList = filterTier(ep.Skill);
      const fList = ep.Finisher;
      const uSkills = filterTier([...up.Skill, ...up['Heavy Strike']]);
      const uFinishers = up.Finisher;

      const mQuick = pickFrom(qList, h, 0).id;
      const mHeavy = pickFrom(hList, h, 4).id;
      const mSkill = pickFrom(sList, h, 8).id;

      let mSlot4;
      if (mon.isMythical) {
        // Mythicals get epic elemental or universal prismatic finishers!
        mSlot4 = (h & 1) === 0 ? pickFrom(fList, h, 12).id : pickFrom(uFinishers, h, 12).id;
      } else if (mon.isBoss || mon.isAlphaWarden || mon.stage === 3) {
        mSlot4 = pickFrom(fList, h, 12).id;
      } else if (mon.stage === 2) {
        // Stage 2 gets either an elemental finisher or a second high-impact skill/heavy
        const s2Pool = [...fList, ...sList.filter((m) => m.id !== mSkill), ...hList.filter((m) => m.id !== mHeavy)];
        mSlot4 = pickFrom(s2Pool, h, 12).id;
      } else {
        // Stage 1 gets a distinct second Quick/Heavy/Skill or Universal move for fun early variety
        const s1Pool = [
          ...hList.filter((m) => m.id !== mHeavy),
          ...sList.filter((m) => m.id !== mSkill),
          ...uSkills,
        ];
        mSlot4 = pickFrom(s1Pool, h, 12).id;
      }

      moves = Array.from(new Set([mQuick, mHeavy, mSkill, mSlot4]));
      // Guarantee exactly 4 unique moves
      const allEl = [...ep['Quick Jab'], ...ep['Heavy Strike'], ...ep.Skill, ...ep.Finisher, ...up.Skill];
      let padIdx = 0;
      while (moves.length < 4 && padIdx < allEl.length) {
        const cand = allEl[(h + padIdx) % allEl.length].id;
        if (!moves.includes(cand)) moves.push(cand);
        padIdx++;
      }
    }

    // 2. Build rich curated learnset (10 moves per monster)
    const learnsetSet = new Set(moves);
    const learnCandidates = [
      ...ep['Quick Jab'],
      ...ep['Heavy Strike'],
      ...ep.Skill,
      ...ep.Finisher,
      ...up['Quick Jab'],
      ...up['Heavy Strike'],
      ...up.Skill,
      ...up.Finisher,
    ];
    for (let k = 0; learnsetSet.size < 10 && k < learnCandidates.length; k++) {
      const cand = learnCandidates[(h + k * 7) % learnCandidates.length];
      learnsetSet.add(cand.id);
    }
    const learnset = Array.from(learnsetSet);

    // 3. Unique Innate Passive Ability (guaranteed unique name across all 560 monsters!)
    let ability;
    if (hc?.ability) {
      ability = hc.ability;
    } else {
      const prefixes = ABILITY_PREFIXES[el];
      const tpl = TRIGGER_TEMPLATES[(h >>> 3) % TRIGGER_TEMPLATES.length];
      const built = tpl.build(el, mon.stage);
      const rootWord = mon.baseWord
        ? mon.baseWord.replace(/[^a-zA-Z]/g, '').slice(0, 10)
        : mon.name.slice(0, 8);
      const capRoot = rootWord ? rootWord[0].toUpperCase() + rootWord.slice(1).toLowerCase() : mon.name;

      let abName = '';
      for (let attempt = 0; attempt < 64; attempt++) {
        const p = prefixes[(h + attempt * 5) % prefixes.length];
        const n = ABILITY_NOUNS[((h >>> 6) + attempt * 3) % ABILITY_NOUNS.length];
        const cand =
          attempt === 0
            ? `${p} ${n}`
            : attempt < 8
              ? `${capRoot} ${n}`
              : attempt < 24
                ? `${p} ${capRoot}`
                : `${mon.name}'s ${n}`;
        if (!usedAbilityNames.has(cand)) {
          abName = cand;
          break;
        }
      }
      if (!abName) abName = `${mon.name} Resonance`;
      usedAbilityNames.add(abName);

      ability = {
        id: `ab_${mon.id}`,
        name: abName,
        trigger: tpl.trigger,
        summary: built.summary,
        lore: `Channeling its "${mon.glyph}" glyph, ${mon.name} awakens ${abName} in the heat of typing combat.`,
        vfxPattern: built.vfxPattern,
        accentHex: ELEMENT_ACCENT[el],
        effect: built.effect,
      };
    }

    // 4. Unique Digimon/Pokémon Signature Skill (guaranteed unique name across all 560 monsters!)
    let signatureSkill;
    if (hc?.signatureSkill) {
      signatureSkill = hc.signatureSkill;
    } else {
      // Link signature skill to this monster's Finisher if it has one, otherwise its Skill (slot 2) or Heavy Strike
      const linkedMoveId =
        moves.find((id) => moveById.get(id)?.slot === 'Finisher') ??
        moves.find((id) => moveById.get(id)?.slot === 'Skill') ??
        moves[2] ??
        moves[1] ??
        moves[0];
      const linkedMove = moveById.get(linkedMoveId);
      const adjs = SKILL_ADJECTIVES[el];
      const rootWord = mon.baseWord
        ? mon.baseWord.replace(/[^a-zA-Z]/g, '').slice(0, 10)
        : mon.name.slice(0, 8);
      const capRoot = rootWord ? rootWord[0].toUpperCase() + rootWord.slice(1).toLowerCase() : mon.name;

      let skName = '';
      for (let attempt = 0; attempt < 64; attempt++) {
        const adj = adjs[(h + attempt * 7) % adjs.length];
        const noun = SKILL_NOUNS[((h >>> 5) + attempt * 11) % SKILL_NOUNS.length];
        const cand =
          attempt === 0
            ? `${capRoot} ${noun}`
            : attempt < 8
              ? `${adj} ${capRoot} ${noun}`
              : attempt < 24
                ? `${mon.name} ${noun}`
                : `${adj} ${mon.name} ${noun}`;
        if (!usedSkillNames.has(cand)) {
          skName = cand;
          break;
        }
      }
      if (!skName) skName = `${mon.name} Signature Strike`;
      usedSkillNames.add(skName);

      const vfxPool = SIGNATURE_VFX_BY_ELEMENT[el];
      const vfxPattern = vfxPool[(h >>> 7) % vfxPool.length];
      const bonusPool = SIGNATURE_BONUS_BY_ELEMENT[el];
      const bonusEffect = bonusPool[(h >>> 10) % bonusPool.length];
      const bonusPower = mon.isMythical ? 24 : mon.isBoss ? 22 : 10 + mon.stage * 4;
      const emoji = ELEMENT_EMOJI[el];

      signatureSkill = {
        id: `sk_${mon.id}`,
        name: skName,
        moveId: linkedMoveId,
        element: el,
        tagline: `${mon.name}'s Signature ${el} Technique`,
        description: `Infuses "${linkedMove?.name ?? linkedMoveId}" (+${bonusPower} Power) and ${BONUS_EFFECT_DESC[bonusEffect]}.`,
        vfxPattern,
        vfxCallout: `${emoji} ${skName.toUpperCase()}!`,
        accentHex: ELEMENT_ACCENT[el],
        bonusPower,
        bonusEffect,
      };
    }

    return {
      ...mon,
      moves,
      learnset,
      ability,
      signatureSkill,
    };
  });

  // Strict verification invariants before writing
  if (allMoves.length !== 160) {
    throw new Error(`Expected 160 moves, got ${allMoves.length}`);
  }
  const uniqueAbNames = new Set(updatedMonsters.map((m) => m.ability.name));
  const uniqueSkNames = new Set(updatedMonsters.map((m) => m.signatureSkill.name));
  const distinctLoadouts = new Set(updatedMonsters.map((m) => m.moves.join(',')));

  if (uniqueAbNames.size !== updatedMonsters.length) {
    throw new Error(`Ability name collision: ${uniqueAbNames.size}/${updatedMonsters.length}`);
  }
  if (uniqueSkNames.size !== updatedMonsters.length) {
    throw new Error(`Skill name collision: ${uniqueSkNames.size}/${updatedMonsters.length}`);
  }
  for (const m of updatedMonsters) {
    if (m.moves.length !== 4) throw new Error(`${m.id} has ${m.moves.length} moves`);
    if (!m.moves.includes(m.signatureSkill.moveId)) {
      throw new Error(`${m.id} signatureSkill.moveId ${m.signatureSkill.moveId} not in moves`);
    }
    for (const mid of [...m.moves, ...m.learnset]) {
      if (!moveById.has(mid)) throw new Error(`${m.id} references unknown move ${mid}`);
    }
  }

  fs.writeFileSync(MOVES_PATH, JSON.stringify(allMoves, null, 2) + '\n', 'utf8');
  fs.writeFileSync(MONSTERS_PATH, JSON.stringify(updatedMonsters, null, 2) + '\n', 'utf8');

  console.log(`✅ Enriched ${MOVES_PATH}: ${allMoves.length} master moves.`);
  console.log(
    `✅ Enriched ${MONSTERS_PATH}: ${updatedMonsters.length} monsters | ${uniqueAbNames.size} unique abilities | ${uniqueSkNames.size} unique signature skills | ${distinctLoadouts.size} distinct 4-move loadouts.`
  );
}

run();
