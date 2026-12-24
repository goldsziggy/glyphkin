import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, type LexidexSeed } from './shared.ts';

const LEGACY_STARTERS_RAW: MonsterDefinition[] = [
  {
    "id": "gk_001",
    "dexNumber": 1,
    "name": "Ashkit",
    "element": "Ember",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "A",
    "baseWord": "ash",
    "description": "Playful glowing cinder-kitten with pointed ember ears and a flame-arch forming A.",
    "evolutionLine": "ashkit_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": true,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 58,
      "atk": 58,
      "def": 46,
      "spd": 62
    },
    "moves": [
      "emb_01",
      "emb_05",
      "emb_11",
      "emb_06"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Ashkit, a playful glowing cinder-kitten with molten charcoal fur and pointed ember ears whose flame-arch tail forms the letter A, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant fiery orange and warm amber yellow color palette, featuring a flickering candle-ember tip on its tail and glowing crimson ear tufts. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance with A-shaped tail flame flickering upward. Top-Right: Dynamic forward claw lunge with miniature fire spark particles. Bottom-Left: Flinching damage recoil hit frame recoiling backward with squinted eyes. Bottom-Right: Joyful victory celebration pose sitting upright with a happy expression. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Tiny playful kitten chirp squeak ending in a sharp crackling ember sizzle, cute fantasy monster cry, clean studio recording, no music, dry audio.",
    "anchor": true,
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
    "evolution": {
      "evolvesTo": "gk_002",
      "minLevel": 12
    },
    "poisePips": 2,
    "archetypeTags": [
      "Ignite",
      "Flowweaver"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_ign_02"
  },
  {
    "id": "gk_002",
    "dexNumber": 2,
    "name": "Candling",
    "element": "Ember",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "A",
    "baseWord": "candle",
    "description": "Cheeky wax-knight with a tall A-shaped flame hood and wax-drip cape.",
    "evolutionLine": "ashkit_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 73,
      "def": 57,
      "spd": 66
    },
    "moves": [
      "emb_01",
      "emb_06",
      "emb_11",
      "emb_16"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Candling, Cheeky wax-knight with a tall A-shaped flame hood and wax-drip cape, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"A\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Candling (candle-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "evolution": {
      "evolvesTo": "gk_003",
      "minLevel": 22
    },
    "poisePips": 3,
    "archetypeTags": [
      "Ignite",
      "PoiseBreaker"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_ign_03"
  },
  {
    "id": "gk_003",
    "dexNumber": 3,
    "name": "Lanternox",
    "element": "Ember",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "A",
    "baseWord": "lantern",
    "description": "Regal brass hearth-ox whose peaked iron frame and horns form a blazing A.",
    "evolutionLine": "ashkit_line",
    "stage": 3,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 71,
      "atk": 85,
      "def": 72,
      "spd": 78
    },
    "moves": [
      "emb_02",
      "emb_05",
      "emb_11",
      "emb_15"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Lanternox, Regal brass hearth-ox whose peaked iron frame and horns form a blazing A, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"A\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Lanternox (lantern-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 4,
    "archetypeTags": [
      "Ignite",
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_ign_04"
  },
  {
    "id": "gk_004",
    "dexNumber": 4,
    "name": "Flaskit",
    "element": "Tide",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "s",
      "a",
      "d",
      "f"
    ],
    "glyph": "S",
    "baseWord": "flask",
    "description": "Bouncy glass water-flask otter with a swirling S-shaped splash-tail and cork hat.",
    "evolutionLine": "flaskit_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": true,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 60,
      "atk": 52,
      "def": 54,
      "spd": 56
    },
    "moves": [
      "tid_01",
      "tid_05",
      "tid_11",
      "tid_06"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Flaskit, a bouncy glass water-flask otter with translucent cerulean water sloshing inside its round belly, a cozy cork hat, and a swirling S-shaped splash-tail, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant cerulean aqua, seafoam white, and warm cork tan color palette, featuring bright sparkling water droplets and big cheerful eyes. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance with S-shaped water tail curving behind. Top-Right: Dynamic forward splash attack lunge spraying miniature water droplets. Bottom-Left: Flinching damage recoil hit frame with squinted eyes and tipping cork hat. Bottom-Right: Joyful victory celebration bounce tossing up bubbles happily. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Gentle playful otter chirp with a crisp glass-flask pop and bubbly water splash, cute creature vocalization, clean studio capture, zero background noise.",
    "anchor": true,
    "paletteSwap": {
      "sourceColors": [
        "#2b9eff",
        "#68e2e8",
        "#1f5ea8"
      ],
      "pristineColors": [
        "#ff6bd6",
        "#ffc2f0",
        "#9c2ea8"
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
    "evolution": {
      "evolvesTo": "gk_005",
      "minLevel": 12
    },
    "poisePips": 2,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_del_05"
  },
  {
    "id": "gk_005",
    "dexNumber": 5,
    "name": "Kettling",
    "element": "Tide",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "s",
      "a",
      "d",
      "f"
    ],
    "glyph": "S",
    "baseWord": "kettle",
    "description": "Plump copper tea-kettle drake with a curled S-spout puffing steam.",
    "evolutionLine": "flaskit_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 65,
      "atk": 65,
      "def": 64,
      "spd": 60
    },
    "moves": [
      "tid_02",
      "tid_05",
      "tid_11",
      "tid_15"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Kettling, Plump copper tea-kettle drake with a curled S-spout puffing steam, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"S\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Kettling (kettle-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
    "anchor": false,
    "paletteSwap": {
      "sourceColors": [
        "#2b9eff",
        "#68e2e8",
        "#1f5ea8"
      ],
      "pristineColors": [
        "#ff6bd6",
        "#ffc2f0",
        "#9c2ea8"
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
    "evolution": {
      "evolvesTo": "gk_006",
      "minLevel": 22
    },
    "poisePips": 3,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_del_06"
  },
  {
    "id": "gk_006",
    "dexNumber": 6,
    "name": "Fountadon",
    "element": "Tide",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "s",
      "a",
      "d",
      "f"
    ],
    "glyph": "S",
    "baseWord": "fountain",
    "description": "Majestic garden-fountain dragon streaming twin S-curved waterfalls.",
    "evolutionLine": "flaskit_line",
    "stage": 3,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 77,
      "atk": 77,
      "def": 79,
      "spd": 72
    },
    "moves": [
      "tid_01",
      "tid_06",
      "tid_11",
      "tid_16"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Fountadon, Majestic garden-fountain dragon streaming twin S-curved waterfalls, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"S\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Fountadon (fountain-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
    "anchor": false,
    "paletteSwap": {
      "sourceColors": [
        "#2b9eff",
        "#68e2e8",
        "#1f5ea8"
      ],
      "pristineColors": [
        "#ff6bd6",
        "#ffc2f0",
        "#9c2ea8"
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
      "Deluge",
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_del_01"
  },
  {
    "id": "gk_007",
    "dexNumber": 7,
    "name": "Pebblin",
    "element": "Terra",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "d",
      "a",
      "s",
      "f"
    ],
    "glyph": "D",
    "baseWord": "pebble",
    "description": "Sturdy mossy river-stone critter with a crisp D-curved shell and bright eyes.",
    "evolutionLine": "pebblin_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": true,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 64,
      "atk": 50,
      "def": 64,
      "spd": 44
    },
    "moves": [
      "ter_01",
      "ter_05",
      "ter_11",
      "ter_02"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Pebblin, a sturdy mossy river-stone critter with a crisp curved D-shaped pebble shell, tiny mossy sprout on top, stubby stone feet, and bright warm eyes, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant sunlit moss green, warm sandstone gray, and earthy brown color palette, featuring rounded smooth stone plates forming a bold letter D silhouette. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance planted sturdily. Top-Right: Dynamic forward headbutt shell-bash lunge kicking up small pebbles. Bottom-Left: Flinching damage recoil hit frame tucking slightly under shell with squinted eyes. Bottom-Right: Joyful victory celebration hop with happy glowing eyes. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Friendly miniature critter churr combined with two smooth river pebbles clacking together, warm monster cry, dry acoustic recording.",
    "anchor": true,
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
    "evolution": {
      "evolvesTo": "gk_008",
      "minLevel": 12
    },
    "poisePips": 3,
    "archetypeTags": [
      "Bulwark",
      "Flowweaver"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_blk_02"
  },
  {
    "id": "gk_008",
    "dexNumber": 8,
    "name": "Bouldor",
    "element": "Terra",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "d",
      "a",
      "s",
      "f"
    ],
    "glyph": "D",
    "baseWord": "boulder",
    "description": "Armored moss-golem carrying a heavy D-shaped cliff buckler.",
    "evolutionLine": "pebblin_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 67,
      "atk": 67,
      "def": 74,
      "spd": 52
    },
    "moves": [
      "ter_01",
      "ter_05",
      "ter_11",
      "ter_16"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Bouldor, Armored moss-golem carrying a heavy D-shaped cliff buckler, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"D\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Bouldor (boulder-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "evolution": {
      "evolvesTo": "gk_009",
      "minLevel": 22
    },
    "poisePips": 3,
    "archetypeTags": [
      "Bulwark",
      "Mender"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_blk_03"
  },
  {
    "id": "gk_009",
    "dexNumber": 9,
    "name": "Castledon",
    "element": "Terra",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "d",
      "a",
      "s",
      "f"
    ],
    "glyph": "D",
    "baseWord": "castle",
    "description": "Towering stone-keep tortoise whose arched gatehouse and turret silhouette form D.",
    "evolutionLine": "pebblin_line",
    "stage": 3,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 79,
      "atk": 79,
      "def": 84,
      "spd": 64
    },
    "moves": [
      "ter_02",
      "ter_05",
      "ter_11",
      "ter_15"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Castledon, Towering stone-keep tortoise whose arched gatehouse and turret silhouette form D, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"D\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Castledon (castle-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_blk_04"
  }
];

const STARTER_SPLITS: Record<string, Array<{ evolvesTo: string; minLevel: number; condition: string }>> = {
  gk_002: [{ evolvesTo: 'gk_127', minLevel: 22, condition: 'Pristine Bond or 95%+ Accuracy Mastery' }],
  gk_005: [{ evolvesTo: 'gk_128', minLevel: 22, condition: 'Pristine Bond or 95%+ Accuracy Mastery' }],
  gk_008: [{ evolvesTo: 'gk_129', minLevel: 22, condition: 'Pristine Bond or 95%+ Accuracy Mastery' }],
};

const NEW_STARTER_SEEDS: LexidexSeed[] = [
  {
    dex: 121,
    name: 'Fusekit',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['f', 'a', 's', 'd'],
    glyph: 'F',
    baseWord: 'fuse',
    description: 'Bouncy copper-spark fox kit with a tactile F-shaped brass coil tail.',
    silhouette: 'a bouncy golden-spark fox kit with copper-tipped ears and a glowing lightning-coil tail bent into the letter \'F\'',
    cry: 'Bright playful fox yip ending in a crisp electric coil snap',
    evolutionLine: 'fusekit_line',
    stage: 1,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 56, atk: 59, def: 45, spd: 66 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_02',
    moves: ['vlt_01', 'vlt_05', 'vlt_11', 'vlt_02'],
    wildLevelBand: [2, 4],
    evolution: { evolvesTo: 'gk_122', minLevel: 12 },
  },
  {
    dex: 122,
    name: 'Filamimp',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['f', 'a', 's', 'd'],
    glyph: 'F',
    baseWord: 'filament',
    description: 'Nimble glass-bulb lynx whose glowing twin filament horns trace a radiant F.',
    silhouette: 'an agile lemon-gold glass-bulb lynx wearing copper ankle coils with glowing filament horns shaped like \'F\'',
    cry: 'Zesty lynx trill layered with warm glass-bulb filament hum',
    evolutionLine: 'fusekit_line',
    stage: 2,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 66, atk: 70, def: 56, spd: 78 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_04',
    moves: ['vlt_02', 'vlt_07', 'vlt_12', 'vlt_05'],
    wildLevelBand: [12, 16],
    evolution: { evolvesTo: 'gk_123', minLevel: 22 },
    evolutionSplits: [
      { evolvesTo: 'gk_130', minLevel: 22, condition: 'Pristine Bond or 95%+ Accuracy Mastery' },
    ],
  },
  {
    dex: 123,
    name: 'Faradon',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['f', 'a', 's', 'd'],
    glyph: 'F',
    baseWord: 'faraday',
    description: 'Noble tesla-armored stag whose crackling brass antlers arc into an iconic F.',
    silhouette: 'a noble tesla-armored golden stag with brass shoulder coils and crackling lightning antlers forming a bold \'F\'',
    cry: 'Resonant stag bugle crackling with high-voltage brass thunder',
    fierceCry: true,
    evolutionLine: 'fusekit_line',
    stage: 3,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 78, atk: 84, def: 68, spd: 90 },
    poisePips: 4,
    archetypeTags: ['Tempo', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 3,
    pristineTrait: 'tr_tmp_06',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_15'],
    wildLevelBand: [22, 26],
  },
  {
    dex: 124,
    name: 'Jinxling',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['j', 'k', 'l', ';'],
    glyph: 'J',
    baseWord: 'jinx',
    description: 'Mischievous violet ink-kitten whose hooked moonbeam tail curls into a neat J.',
    silhouette: 'a plump twilight-violet ink-kitten with glowing lavender eyes and a hooked crescent tail curled into the letter \'J\'',
    cry: 'Soft mischievous kitten purr-chirp with a silky bell chime',
    evolutionLine: 'jinxling_line',
    stage: 1,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 57, atk: 58, def: 48, spd: 63 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_twi_01',
    moves: ['glm_01', 'glm_05', 'glm_11', 'glm_02'],
    wildLevelBand: [2, 4],
    evolution: { evolvesTo: 'gk_125', minLevel: 12 },
  },
  {
    dex: 125,
    name: 'Jackalamp',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['j', 'k', 'l', ';'],
    glyph: 'J',
    baseWord: 'jackal',
    description: 'Cloaked dusk jackal balancing a floating starlight lantern hooked like a J.',
    silhouette: 'a slender indigo-cloaked dusk jackal holding a floating amethyst lantern shepherd crook shaped like \'J\'',
    cry: 'Mysterious jackal yip echoing with a gentle glass chime',
    evolutionLine: 'jinxling_line',
    stage: 2,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 67, atk: 71, def: 58, spd: 75 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_02', 'glm_06', 'glm_12', 'glm_07'],
    wildLevelBand: [12, 16],
    evolution: { evolvesTo: 'gk_126', minLevel: 22 },
    evolutionSplits: [
      { evolvesTo: 'gk_131', minLevel: 22, condition: 'Pristine Bond or 95%+ Accuracy Mastery' },
    ],
  },
  {
    dex: 126,
    name: 'Judgowl',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['j', 'k', 'l', ';'],
    glyph: 'J',
    baseWord: 'judge',
    description: 'Regal midnight great-owl whose sweeping violet plumed brow forms a crisp J.',
    silhouette: 'a regal midnight great-owl in an embroidered star-cloak whose golden crest hook forms a sharp \'J\'',
    cry: 'Deep regal owl hoot shimmering with resonant twilight chimes',
    fierceCry: true,
    evolutionLine: 'jinxling_line',
    stage: 3,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 79, atk: 86, def: 72, spd: 84 },
    poisePips: 4,
    archetypeTags: ['Twilight', 'PoiseBreaker', 'Mender'],
    draftCost: 3,
    pristineTrait: 'tr_twi_06',
    moves: ['glm_04', 'glm_09', 'glm_13', 'glm_15'],
    wildLevelBand: [22, 26],
  },
  {
    dex: 127,
    name: 'Hearthox',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['a', 's', 'd', 'f'],
    glyph: 'A',
    baseWord: 'hearth',
    description: 'Stalwart kiln-stone ox split-evolved from Candling with fiery A-arch horns.',
    silhouette: 'a broad-shouldered terracotta hearth-ox with glowing coals on its back and towering flame horns framing an \'A\'',
    cry: 'Warm rumbling ox bellow laced with crackling hearth embers',
    fierceCry: true,
    evolutionLine: 'ashkit_line',
    stage: 3,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 86, atk: 82, def: 80, spd: 68 },
    poisePips: 4,
    archetypeTags: ['Ignite', 'Bulwark', 'PoiseBreaker'],
    draftCost: 3,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_03', 'emb_09', 'emb_14', 'emb_15'],
    wildLevelBand: [22, 26],
  },
  {
    dex: 128,
    name: 'Geyseron',
    element: 'Tide',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['s', 'a', 'd', 'f'],
    glyph: 'S',
    baseWord: 'geyser',
    description: 'Towering thermal sea-drake split-evolved from Kettling with an S-shaped steam crest.',
    silhouette: 'a towering azure thermal sea-drake with copper pressure fins and a pressurized water-spout curving into an \'S\'',
    cry: 'Booming sea-drake call rising with a pressurized steam hiss',
    fierceCry: true,
    evolutionLine: 'flaskit_line',
    stage: 3,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 84, atk: 84, def: 74, spd: 76 },
    poisePips: 4,
    archetypeTags: ['Deluge', 'Flowweaver', 'Mender'],
    draftCost: 3,
    pristineTrait: 'tr_del_06',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_15'],
    wildLevelBand: [22, 26],
  },
  {
    dex: 129,
    name: 'Canyodon',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['d', 'a', 's', 'f'],
    glyph: 'D',
    baseWord: 'canyon',
    description: 'Armored mesa ankylosaur split-evolved from Bouldor with a bold D-shaped plateau shell.',
    silhouette: 'an armored mossy sandstone ankylosaur whose layered canyon-arch carapace curves into a bold letter \'D\'',
    cry: 'Low earthy dino rumble followed by a rolling sandstone clack',
    fierceCry: true,
    evolutionLine: 'pebblin_line',
    stage: 3,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 88, atk: 80, def: 88, spd: 60 },
    poisePips: 4,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 3,
    pristineTrait: 'tr_blk_06',
    moves: ['ter_03', 'ter_09', 'ter_14', 'ter_15'],
    wildLevelBand: [22, 26],
  },
  {
    dex: 130,
    name: 'Fluxgolem',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['f', 'a', 's', 'd'],
    glyph: 'F',
    baseWord: 'flux',
    description: 'Hovering dynamo guardian split-evolved from Filamimp with magnetic F-shaped rings.',
    silhouette: 'a floating brass-and-gold dynamo guardian with orbiting capacitor rings locked into an electric \'F\' emblem',
    cry: 'Deep harmonic magnetic hum snapping into twin electric arcs',
    fierceCry: true,
    evolutionLine: 'fusekit_line',
    stage: 3,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 82, atk: 82, def: 80, spd: 76 },
    poisePips: 4,
    archetypeTags: ['Tempo', 'Bulwark', 'Flowweaver'],
    draftCost: 3,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_15'],
    wildLevelBand: [22, 26],
  },
  {
    dex: 131,
    name: 'Jestrix',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['j', 'k', 'l', ';'],
    glyph: 'J',
    baseWord: 'jester',
    description: 'Acrobatic starlight harlequin lynx split-evolved from Jackalamp with J-curved bells.',
    silhouette: 'an acrobatic violet harlequin lynx with crescent moon-bell ribbons curving into a playful glowing \'J\'',
    cry: 'Playful melodic lynx giggle chiming with silver star-bells',
    fierceCry: true,
    evolutionLine: 'jinxling_line',
    stage: 3,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 74, atk: 88, def: 66, spd: 90 },
    poisePips: 4,
    archetypeTags: ['Twilight', 'Tempo', 'Flowweaver'],
    draftCost: 3,
    pristineTrait: 'tr_twi_05',
    moves: ['glm_04', 'glm_09', 'glm_14', 'glm_16'],
    wildLevelBand: [22, 26],
  },
  {
    dex: 132,
    name: 'Keycub',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    keyboardFocus: ['k', 'j', 'l', ';'],
    glyph: 'K',
    baseWord: 'key',
    description: 'Cheerful Sanctuary bear cub carrying a glowing ivory K keycap satchel.',
    silhouette: 'a cheerful honey-gold bear cub wearing a plush scarf and an oversized glowing \'K\' keycap backpack',
    cry: 'Sweet cub squeak punctuated by a happy mechanical keycap click',
    evolutionLine: 'keycub_solo',
    stage: 1,
    isSolo: true,
    isStarter: true,
    mvp: true,
    baseStats: { hp: 64, atk: 60, def: 58, spd: 68 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Mender', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_flw_02',
    moves: ['vlt_01', 'vlt_05', 'uni_04', 'vlt_11'],
    wildLevelBand: [3, 6],
  },
];

export const STARTER_MONSTERS: MonsterDefinition[] = [
  ...LEGACY_STARTERS_RAW.map((m) => ({
    ...m,
    isStarter: true,
    ...(STARTER_SPLITS[m.id] ? { evolutionSplits: STARTER_SPLITS[m.id] } : {}),
  })),
  ...NEW_STARTER_SEEDS.map(buildMonster),
];
