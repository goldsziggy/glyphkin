import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, type LexidexSeed } from './shared.ts';

const LEGACY_BOSSES_RAW: MonsterDefinition[] = [
  {
    "id": "gk_106",
    "dexNumber": 106,
    "name": "Typorex",
    "element": "Terra",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "f",
      "a",
      "s",
      "d"
    ],
    "glyph": "F-J",
    "baseWord": "typewriter",
    "description": "Friendly brass typewriter-rex with glowing tactile F/J bumper-keys.",
    "evolutionLine": "boss_homerow",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": true,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 82,
      "atk": 74,
      "def": 76,
      "spd": 62
    },
    "moves": [
      "ter_02",
      "ter_05",
      "ter_11",
      "ter_15"
    ],
    "wildLevelBand": [
      8,
      8
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single boss fantasy creature named Typorex, a friendly imposing brass vintage typewriter-T-Rex with armored forest-green and polished brass body plates, mechanical keycap dorsal spines along its back, glowing tactile F and J bumper-keys on its chunky foreclaws, and a grinning carriage-return jaw, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher boss style, vibrant burnished brass gold, vintage typewriter olive green, ivory keycaps, and warm amber glowing runes, featuring bold mechanical charm and noble boss stature. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral imposing boss combat idle stance flexing F/J keycap claws. Top-Right: Dynamic forward thunderous typewriter-carriage chomp and shockwave strike. Bottom-Left: Flinching damage recoil hit frame clanking backward with squinted eyes. Bottom-Right: Joyful victory celebration roar with tiny brass bell ding sparkles. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Friendly mighty dinosaur roar blended with crisp vintage mechanical typewriter key clatter and a bright brass carriage-return bell ding, 16-bit RPG boss cry, clean dry studio recording, no music.",
    "anchor": false,
    "paletteSwap": {
      "sourceColors": [
        "#68b849",
        "#b88856",
        "#4a7a33"
      ],
      "pristineColors": [
        "#f2c44d",
        "#fff0a8",
        "#b57b1b"
      ]
    },
    "animations": {
      "idle": [
        0
      ],
      "attack": [
        1
      ],
      "hit": [
        2
      ],
      "happy": [
        3
      ]
    },
    "poisePips": 4,
    "archetypeTags": [
      "Bulwark",
      "PoiseBreaker",
      "Mender"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_blk_05"
  },
  {
    "id": "gk_107",
    "dexNumber": 107,
    "name": "Vanegriff",
    "element": "Volt",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "Q-P Arc",
    "baseWord": "weathervane",
    "description": "Gilded rooftop weathervane-griffin with 10 top-row feathers.",
    "evolutionLine": "boss_canopy",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": true,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 71,
      "atk": 87,
      "def": 71,
      "spd": 88
    },
    "moves": [
      "vlt_02",
      "vlt_07",
      "vlt_11",
      "vlt_15"
    ],
    "wildLevelBand": [
      12,
      12
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Vanegriff, Gilded rooftop weathervane-griffin with 10 top-row feathers, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Q-P Arc\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Vanegriff (weathervane-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
    "anchor": false,
    "paletteSwap": {
      "sourceColors": [
        "#ffd43b",
        "#fff078",
        "#d98c00"
      ],
      "pristineColors": [
        "#5effa1",
        "#c4ffde",
        "#0e9e5c"
      ]
    },
    "animations": {
      "idle": [
        0
      ],
      "attack": [
        1
      ],
      "hit": [
        2
      ],
      "happy": [
        3
      ]
    },
    "poisePips": 5,
    "archetypeTags": [
      "Tempo",
      "PoiseBreaker"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_tmp_06"
  },
  {
    "id": "gk_108",
    "dexNumber": 108,
    "name": "Jackwyrm",
    "element": "Ember",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "Z-M Ridge",
    "baseWord": "jackhammer",
    "description": "Rumbling crystal drill-wyrm plated with 7 bottom-row chisel teeth.",
    "evolutionLine": "boss_caverns",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": true,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 75,
      "atk": 89,
      "def": 76,
      "spd": 82
    },
    "moves": [
      "emb_03",
      "emb_07",
      "emb_13",
      "emb_16"
    ],
    "wildLevelBand": [
      16,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Jackwyrm, Rumbling crystal drill-wyrm plated with 7 bottom-row chisel teeth, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"Z-M Ridge\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Jackwyrm (jackhammer-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
    "anchor": false,
    "paletteSwap": {
      "sourceColors": [
        "#ff6b2b",
        "#ffb830",
        "#c93824"
      ],
      "pristineColors": [
        "#38d9ff",
        "#b8f4ff",
        "#1b76d1"
      ]
    },
    "animations": {
      "idle": [
        0
      ],
      "attack": [
        1
      ],
      "hit": [
        2
      ],
      "happy": [
        3
      ]
    },
    "poisePips": 5,
    "archetypeTags": [
      "Ignite",
      "PoiseBreaker",
      "Flowweaver"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_ign_01"
  },
  {
    "id": "gk_109",
    "dexNumber": 109,
    "name": "Sceptrion",
    "element": "Volt",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "s",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "Shift + Crown",
    "baseWord": "scepter",
    "description": "Floating royal heraldic scepter-lion crowned with a gleaming Shift chevron.",
    "evolutionLine": "boss_citadel",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": true,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 71,
      "atk": 87,
      "def": 72,
      "spd": 88
    },
    "moves": [
      "vlt_03",
      "vlt_08",
      "vlt_13",
      "vlt_15"
    ],
    "wildLevelBand": [
      20,
      20
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Sceptrion, Floating royal heraldic scepter-lion crowned with a gleaming Shift chevron, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Shift + Crown\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Sceptrion (scepter-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
    "anchor": false,
    "paletteSwap": {
      "sourceColors": [
        "#ffd43b",
        "#fff078",
        "#d98c00"
      ],
      "pristineColors": [
        "#5effa1",
        "#c4ffde",
        "#0e9e5c"
      ]
    },
    "animations": {
      "idle": [
        0
      ],
      "attack": [
        1
      ],
      "hit": [
        2
      ],
      "happy": [
        3
      ]
    },
    "poisePips": 6,
    "archetypeTags": [
      "Tempo",
      "PoiseBreaker",
      "Mender"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_tmp_02"
  },
  {
    "id": "gk_110",
    "dexNumber": 110,
    "name": "Clocktitan",
    "element": "Terra",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "0-9 Dial",
    "baseWord": "clocktower",
    "description": "Grand brass clocktower-titan encircled by a glowing 0-9 face.",
    "evolutionLine": "boss_foundry",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": true,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 83,
      "atk": 83,
      "def": 86,
      "spd": 68
    },
    "moves": [
      "ter_04",
      "ter_09",
      "ter_13",
      "ter_16"
    ],
    "wildLevelBand": [
      24,
      24
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Clocktitan, Grand brass clocktower-titan encircled by a glowing 0-9 face, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"0-9 Dial\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Clocktitan (clocktower-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
    "anchor": false,
    "paletteSwap": {
      "sourceColors": [
        "#68b849",
        "#b88856",
        "#4a7a33"
      ],
      "pristineColors": [
        "#f2c44d",
        "#fff0a8",
        "#b57b1b"
      ]
    },
    "animations": {
      "idle": [
        0
      ],
      "attack": [
        1
      ],
      "hit": [
        2
      ],
      "happy": [
        3
      ]
    },
    "poisePips": 6,
    "archetypeTags": [
      "Bulwark",
      "PoiseBreaker"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_blk_03"
  },
  {
    "id": "gk_111",
    "dexNumber": 111,
    "name": "Inkraken",
    "element": "Gloom",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "q",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "Quill & Nib",
    "baseWord": "inkwell",
    "description": "Colossal glass inkbottle-kraken wielding golden calligraphy nibs.",
    "evolutionLine": "boss_abyss",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": true,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 75,
      "atk": 87,
      "def": 79,
      "spd": 82
    },
    "moves": [
      "glm_04",
      "glm_10",
      "glm_14",
      "glm_15"
    ],
    "wildLevelBand": [
      28,
      28
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Inkraken, Colossal glass inkbottle-kraken wielding golden calligraphy nibs, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"Quill & Nib\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Inkraken (inkwell-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
    "anchor": false,
    "paletteSwap": {
      "sourceColors": [
        "#7d5fff",
        "#b79eff",
        "#3f2c8c"
      ],
      "pristineColors": [
        "#ff9f43",
        "#ffe0a3",
        "#b84f18"
      ]
    },
    "animations": {
      "idle": [
        0
      ],
      "attack": [
        1
      ],
      "hit": [
        2
      ],
      "happy": [
        3
      ]
    },
    "poisePips": 6,
    "archetypeTags": [
      "Twilight",
      "PoiseBreaker",
      "Flowweaver"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_twi_04"
  }
];

const NEW_BOSS_SEEDS: LexidexSeed[] = [
  // === 12 Sub-Route Alpha Wardens (gk_325..gk_336, isBoss: true, isAlphaWarden: true, poisePips 4-5) ===
  {
    dex: 325,
    name: 'Orchardox',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'a', 's'],
    glyph: 'G-H',
    baseWord: 'harvest',
    description: 'Alpha Warden of Honeybrook Orchard; massive blossom-horned guardian ox.',
    silhouette: 'an imposing emerald-and-bark orchard guardian ox with brass-ringed horns framing \'G-H\'',
    cry: 'Thunderous orchard ox bellow shaking apple boughs and brass bells',
    fierceCry: true,
    evolutionLine: 'warden_1b',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 84, atk: 76, def: 80, spd: 60 },
    poisePips: 4,
    archetypeTags: ['Bulwark', 'PoiseBreaker', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_blk_04',
    moves: ['ter_02', 'ter_05', 'ter_11', 'ter_15'],
    wildLevelBand: [8, 8],
  },
  {
    dex: 326,
    name: 'Doublodon',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['l', 's', 'f', 'z'],
    glyph: 'LL',
    baseWord: 'bellow',
    description: 'Alpha Warden of Double-Key Terraces; twin-crested fiery terrace drake.',
    silhouette: 'a commanding crimson-and-amber twin-crested terrace drake blazing with twin \'LL\' wing plumes',
    cry: 'Twin-pulsing fiery drake roar cracking like double forge bellows',
    fierceCry: true,
    evolutionLine: 'warden_1c',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 82, atk: 80, def: 74, spd: 68 },
    poisePips: 4,
    archetypeTags: ['Ignite', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_02', 'emb_06', 'emb_11', 'emb_15'],
    wildLevelBand: [9, 9],
  },
  {
    dex: 327,
    name: 'Vowelgriff',
    element: 'Tide',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'a', 'o', 'u'],
    glyph: 'EA',
    baseWord: 'stream',
    description: 'Alpha Warden of Sunbough Gliders; cloud-swimming azure griffin of vowel teams.',
    silhouette: 'a regal cerulean sky-griffin with billowing rain-cloud wings stenciled with golden \'EA\'',
    cry: 'Soaring sky-griffin screech rushing like high canopy waterfalls',
    fierceCry: true,
    evolutionLine: 'warden_2b',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 84, atk: 80, def: 76, spd: 78 },
    poisePips: 4,
    archetypeTags: ['Deluge', 'Flowweaver', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_del_05',
    moves: ['tid_03', 'tid_07', 'tid_12', 'tid_15'],
    wildLevelBand: [12, 12],
  },
  {
    dex: 328,
    name: 'Blendwyrm',
    element: 'Volt',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['q', 'u', 't', 'r'],
    glyph: 'QU',
    baseWord: 'squall',
    description: 'Alpha Warden of Cloudvine Spires; storm-weaving feathered sky serpent.',
    silhouette: 'a majestic golden-feathered cloudvine wyrm with braided lightning wings blazing \'QU\'',
    cry: 'Crackling gale-wyrm roar whistling through high cloudvine spires',
    fierceCry: true,
    evolutionLine: 'warden_2c',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 82, atk: 84, def: 72, spd: 86 },
    poisePips: 4,
    archetypeTags: ['Tempo', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_tmp_04',
    moves: ['vlt_02', 'vlt_07', 'vlt_12', 'vlt_15'],
    wildLevelBand: [13, 13],
  },
  {
    dex: 329,
    name: 'Digraphon',
    element: 'Ember',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['s', 'h', 'c', 'k'],
    glyph: 'SH',
    baseWord: 'shatter',
    description: 'Alpha Warden of Magma Forge-Vents; volcanic forge-mantle wyvern.',
    silhouette: 'a mighty molten-iron forge wyvern with glowing magma bellows wings embossed \'SH\'',
    cry: 'Volcanic forge-wyvern bellow rumbling with molten anvil strikes',
    fierceCry: true,
    evolutionLine: 'warden_3b',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 86, atk: 86, def: 80, spd: 74 },
    poisePips: 4,
    archetypeTags: ['Ignite', 'PoiseBreaker', 'Bulwark'],
    draftCost: 4,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_03', 'emb_08', 'emb_13', 'emb_15'],
    wildLevelBand: [16, 16],
  },
  {
    dex: 330,
    name: 'Silentusk',
    element: 'Gloom',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['k', 'n', 'g', 'm'],
    glyph: 'KN',
    baseWord: 'knight',
    description: 'Alpha Warden of Whispering Stalactites; crystal-tusked cavern mammoth.',
    silhouette: 'a grand amethyst-armored cavern mammoth with gleaming crystal tusks inscribed \'KN\'',
    cry: 'Resonant echoing mammoth trumpet humming like deep cave bells',
    fierceCry: true,
    evolutionLine: 'warden_3c',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 90, atk: 84, def: 86, spd: 66 },
    poisePips: 5,
    archetypeTags: ['Twilight', 'Bulwark', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_twi_05',
    moves: ['glm_03', 'glm_07', 'glm_12', 'glm_15'],
    wildLevelBand: [17, 17],
  },
  {
    dex: 331,
    name: 'Starcrestor',
    element: 'Volt',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'S', 'O', 'P'],
    glyph: '★',
    baseWord: 'Starlight',
    description: 'Alpha Warden of Starcrest Observatory; celestial astrolabe lion-griffin.',
    silhouette: 'a noble gilded observatory lion-griffin crowned by a spinning brass star-ring holding \'★\'',
    cry: 'Imperial celestial lion roar ringing with observatory chimes',
    fierceCry: true,
    evolutionLine: 'warden_4b',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 88, atk: 88, def: 80, spd: 86 },
    poisePips: 5,
    archetypeTags: ['Tempo', 'Flowweaver', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_15'],
    wildLevelBand: [20, 20],
  },
  {
    dex: 332,
    name: 'Hyphenox',
    element: 'Terra',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'A', 'B'],
    glyph: 'A-B',
    baseWord: 'Iron-Wall',
    description: 'Alpha Warden of Hyphenated Causeway; twin-headed citadel bridge colossus.',
    silhouette: 'a towering mossy-granite bridge colossus linking twin alpine shields across a bold \'A-B\' bar',
    cry: 'Tectonic stone-bridge roar clanging with twin fortress gates',
    fierceCry: true,
    evolutionLine: 'warden_4c',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 92, atk: 86, def: 90, spd: 66 },
    poisePips: 5,
    archetypeTags: ['Bulwark', 'PoiseBreaker', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_04', 'ter_09', 'ter_14', 'ter_15'],
    wildLevelBand: [21, 21],
  },
  {
    dex: 333,
    name: 'Logititan',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['+', '=', '*', '/'],
    glyph: '+=',
    baseWord: '9*9=81',
    description: 'Alpha Warden of Logic-Gate Lab; towering brass abacus-engine dynamo.',
    silhouette: 'a colossal brass-and-gold logic-gate automaton with glowing equation dials framing \'+=\'',
    cry: 'Grand calculating-engine symphony cracking into high-volt thunder',
    fierceCry: true,
    evolutionLine: 'warden_5b',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 90, atk: 90, def: 84, spd: 86 },
    poisePips: 5,
    archetypeTags: ['Tempo', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_tmp_06',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_16'],
    wildLevelBand: [24, 24],
  },
  {
    dex: 334,
    name: 'Bracketron',
    element: 'Tide',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['{', '}', '[', ']'],
    glyph: '{}',
    baseWord: '{core}',
    description: 'Alpha Warden of Bracket Turbine Hall; armored hydro-turbine leviathan.',
    silhouette: 'a massive cerulean steam-turbine golem enclosed within interlocking gilded \'{}\' guard rails',
    cry: 'Pressurized hydro-turbine roar echoing with crisp metallic chimes',
    fierceCry: true,
    evolutionLine: 'warden_5c',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 92, atk: 88, def: 88, spd: 78 },
    poisePips: 5,
    archetypeTags: ['Deluge', 'Bulwark', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_del_06',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_16'],
    wildLevelBand: [25, 25],
  },
  {
    dex: 335,
    name: 'Palindromaw',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['k', 'a', 'y', 'r'],
    glyph: '↔',
    baseWord: 'rotator',
    description: 'Alpha Warden of Mirror-Tide Depths; twin-visaged obsidian mirror-dragon.',
    silhouette: 'a majestic violet-and-silver mirror leviathan whose twin symmetrical crests reflect \'↔\'',
    cry: 'Reversing crystal dragon roar resonating forward and backward',
    fierceCry: true,
    evolutionLine: 'warden_6b',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 92, atk: 92, def: 86, spd: 86 },
    poisePips: 5,
    archetypeTags: ['Twilight', 'Flowweaver', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_twi_06',
    moves: ['glm_04', 'glm_10', 'glm_14', 'glm_16'],
    wildLevelBand: [28, 28],
  },
  {
    dex: 336,
    name: 'Affixarch',
    element: 'Ember',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['p', 'r', 'e', 'f'],
    glyph: 'pre-',
    baseWord: 'reconstruct',
    description: 'Alpha Warden of Affix Sanctum; flame-script arch-phoenix of prefixes and suffixes.',
    silhouette: 'a blazing scarlet-and-gold archive phoenix trailing luminous ribbon banners inscribed \'pre-\'',
    cry: 'Sovereign phoenix cry igniting a cascade of crackling parchment fire',
    fierceCry: true,
    evolutionLine: 'warden_6c',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAlphaWarden: true,
    baseStats: { hp: 92, atk: 93, def: 84, spd: 88 },
    poisePips: 5,
    archetypeTags: ['Ignite', 'Flowweaver', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_ign_06',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_16'],
    wildLevelBand: [29, 29],
  },

  // === 6 Ascension Rematch Aces (gk_337..gk_342, isBoss: true, isAscensionAce: true, poisePips 5-6) ===
  {
    dex: 337,
    name: 'Keymasterox',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['a', 's', 'd', 'f'],
    glyph: 'ASDF',
    baseWord: 'keyboard',
    description: 'Ascension Rematch Ace of Home-Row Meadows; crowned ivory-keycap grand stegosaur.',
    silhouette: 'a grand brass-and-emerald armored stegosaur with glowing ivory keycap plates spelling \'ASDF\'',
    cry: 'Mighty mechanical stegosaur roar snapping with crisp ivory keystrokes',
    fierceCry: true,
    evolutionLine: 'ace_homerow',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAscensionAce: true,
    baseStats: { hp: 92, atk: 88, def: 90, spd: 74 },
    poisePips: 5,
    archetypeTags: ['Bulwark', 'PoiseBreaker', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_blk_06',
    moves: ['ter_03', 'ter_09', 'ter_14', 'ter_16'],
    wildLevelBand: [14, 14],
  },
  {
    dex: 338,
    name: 'Zephyrarch',
    element: 'Volt',
    biome: 'CanopyReach',
    keyboardFocus: ['q', 'w', 'e', 'r'],
    glyph: 'QWER',
    baseWord: 'whirlwind',
    description: 'Ascension Rematch Ace of Canopy Reach; sovereign thunder-condor of the top row.',
    silhouette: 'a colossal gold-and-sky storm condor whose wide lightning pinions blaze with \'QWER\'',
    cry: 'Sovereign sky-condor shriek rolling with sunlit canopy thunder',
    fierceCry: true,
    evolutionLine: 'ace_canopy',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAscensionAce: true,
    baseStats: { hp: 90, atk: 90, def: 82, spd: 92 },
    poisePips: 5,
    archetypeTags: ['Tempo', 'Flowweaver', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_tmp_06',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_16'],
    wildLevelBand: [18, 18],
  },
  {
    dex: 339,
    name: 'Geodrake',
    element: 'Ember',
    biome: 'SunkenCaverns',
    keyboardFocus: ['z', 'x', 'c', 'v'],
    glyph: 'ZXCV',
    baseWord: 'volcanic',
    description: 'Ascension Rematch Ace of Sunken Caverns; ruby-geode magma dragon.',
    silhouette: 'a fearsome ruby-geode subterranean dragon whose molten crystal chest gleams \'ZXCV\'',
    cry: 'Earth-shaking cavern dragon roar booming with crystalline magma cracks',
    fierceCry: true,
    evolutionLine: 'ace_caverns',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAscensionAce: true,
    baseStats: { hp: 92, atk: 92, def: 86, spd: 80 },
    poisePips: 5,
    archetypeTags: ['Ignite', 'PoiseBreaker', 'Bulwark'],
    draftCost: 4,
    pristineTrait: 'tr_ign_06',
    moves: ['emb_04', 'emb_09', 'emb_14', 'emb_16'],
    wildLevelBand: [22, 22],
  },
  {
    dex: 340,
    name: 'Sovereignix',
    element: 'Tide',
    biome: 'TwinPeakCitadel',
    keyboardFocus: ['Shift', 'S', 'H', 'F'],
    glyph: 'SHIFT',
    baseWord: 'Sovereign',
    description: 'Ascension Rematch Ace of Twin-Peak Citadel; royal glacier-crowned sea-griffin.',
    silhouette: 'an imperial silver-and-sapphire glacier griffin wearing a frost diadem reading \'SHIFT\'',
    cry: 'Royal glacial griffin fanfare ringing across high mountain citadels',
    fierceCry: true,
    evolutionLine: 'ace_citadel',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAscensionAce: true,
    baseStats: { hp: 94, atk: 90, def: 88, spd: 86 },
    poisePips: 6,
    archetypeTags: ['Deluge', 'Bulwark', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_del_06',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_16'],
    wildLevelBand: [26, 26],
  },
  {
    dex: 341,
    name: 'Chronogear',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    keyboardFocus: ['0', '1', '9', '!'],
    glyph: '0-9',
    baseWord: 'clockwork-9',
    description: 'Ascension Rematch Ace of Clockwork Foundry; grand brass horology dragon.',
    silhouette: 'a monumental gold-and-brass horology dragon whose spinning mainspring halo bears \'0-9\'',
    cry: 'Grand astronomical clock chime roaring into electric foundry thunder',
    fierceCry: true,
    evolutionLine: 'ace_foundry',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAscensionAce: true,
    baseStats: { hp: 94, atk: 92, def: 88, spd: 90 },
    poisePips: 6,
    archetypeTags: ['Tempo', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_flw_06',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_16'],
    wildLevelBand: [29, 29],
  },
  {
    dex: 342,
    name: 'Abyssalord',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    keyboardFocus: ['i', 'n', 'k', 'x'],
    glyph: 'INK',
    baseWord: 'manuscript',
    description: 'Ascension Rematch Ace of Inkwell Abyss; grand sovereign ink-leviathan of the archives.',
    silhouette: 'an awe-inspiring midnight-violet ink sovereign dragon crowned with floating quills spelling \'INK\'',
    cry: 'Resonant abyssal sovereign roar echoing with cosmic quill chimes',
    fierceCry: true,
    evolutionLine: 'ace_abyss',
    stage: 3,
    isSolo: true,
    isBoss: true,
    isAscensionAce: true,
    baseStats: { hp: 95, atk: 94, def: 90, spd: 88 },
    poisePips: 6,
    archetypeTags: ['Twilight', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_twi_06',
    moves: ['glm_04', 'glm_10', 'glm_14', 'glm_16'],
    wildLevelBand: [30, 30],
  },
];

export const BOSS_MONSTERS: MonsterDefinition[] = [
  ...LEGACY_BOSSES_RAW,
  ...NEW_BOSS_SEEDS.map(buildMonster),
];
