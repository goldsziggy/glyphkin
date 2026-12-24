import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, enrichLegacySubRoute, type LexidexSeed } from './shared.ts';

const LEGACY_FOUNDRY_RAW: MonsterDefinition[] = [
  {
    "id": "gk_074",
    "dexNumber": 74,
    "name": "Zerowisp",
    "element": "Gloom",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "0",
    "baseWord": "zero",
    "description": "Floating brass stopwatch-wisp with a glowing hollow 0 face.",
    "evolutionLine": "zerowisp_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 65,
      "def": 56,
      "spd": 60
    },
    "moves": [
      "glm_04",
      "glm_08",
      "glm_13",
      "glm_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Zerowisp, Floating brass stopwatch-wisp with a glowing hollow 0 face, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"0\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Zerowisp (zero-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Twilight",
      "Mender"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_twi_03"
  },
  {
    "id": "gk_075",
    "dexNumber": 75,
    "name": "Onebot",
    "element": "Volt",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "1",
      "0",
      "2",
      "3"
    ],
    "glyph": "1",
    "baseWord": "one",
    "description": "Copper battery-bot standing tall as a sleek 1.",
    "evolutionLine": "onebot_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 49,
      "atk": 65,
      "def": 48,
      "spd": 66
    },
    "moves": [
      "vlt_04",
      "vlt_10",
      "vlt_13",
      "vlt_10"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Onebot, Copper battery-bot standing tall as a sleek 1, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"1\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Onebot (one-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Tempo",
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_tmp_04"
  },
  {
    "id": "gk_076",
    "dexNumber": 76,
    "name": "Twoswan",
    "element": "Tide",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "2",
      "0",
      "1",
      "3"
    ],
    "glyph": "2",
    "baseWord": "two",
    "description": "Wind-up brass swan-boat whose arched neck forms a graceful 2.",
    "evolutionLine": "twoswan_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 59,
      "def": 61,
      "spd": 54
    },
    "moves": [
      "tid_03",
      "tid_09",
      "tid_14",
      "tid_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Twoswan, Wind-up brass swan-boat whose arched neck forms a graceful 2, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"2\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Twoswan (two-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_del_05"
  },
  {
    "id": "gk_077",
    "dexNumber": 77,
    "name": "Threedrake",
    "element": "Ember",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "3",
      "0",
      "1",
      "2"
    ],
    "glyph": "3",
    "baseWord": "three",
    "description": "Triple-coil brass toaster-drake whose heating pipes loop into 3.",
    "evolutionLine": "threedrake_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 67,
      "def": 51,
      "spd": 60
    },
    "moves": [
      "emb_04",
      "emb_10",
      "emb_13",
      "emb_10"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Threedrake, Triple-coil brass toaster-drake whose heating pipes loop into 3, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"3\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Threedrake (three-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Ignite",
      "Mender"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_ign_06"
  },
  {
    "id": "gk_078",
    "dexNumber": 78,
    "name": "Fourclaw",
    "element": "Terra",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "4",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "4",
    "baseWord": "four",
    "description": "Bronze drafting-caliper crab angled into a crisp 4.",
    "evolutionLine": "fourclaw_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 61,
      "atk": 61,
      "def": 68,
      "spd": 46
    },
    "moves": [
      "ter_04",
      "ter_09",
      "ter_13",
      "ter_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Fourclaw, Bronze drafting-caliper crab angled into a crisp 4, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"4\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Fourclaw (four-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Bulwark",
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_blk_01"
  },
  {
    "id": "gk_079",
    "dexNumber": 79,
    "name": "Fivesting",
    "element": "Ember",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "5",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "5",
    "baseWord": "five",
    "description": "Clockwork kitchen-timer scorpion whose curled tail forms 5.",
    "evolutionLine": "fivesting_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 67,
      "def": 52,
      "spd": 60
    },
    "moves": [
      "emb_04",
      "emb_10",
      "emb_13",
      "emb_10"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Fivesting, Clockwork kitchen-timer scorpion whose curled tail forms 5, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"5\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Fivesting (five-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Ignite",
      "Flowweaver"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_ign_02"
  },
  {
    "id": "gk_080",
    "dexNumber": 80,
    "name": "Sixnail",
    "element": "Tide",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "6",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "6",
    "baseWord": "six",
    "description": "Brass steam-whistle snail whose spiral pipe curls into 6.",
    "evolutionLine": "sixnail_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 59,
      "def": 58,
      "spd": 54
    },
    "moves": [
      "tid_03",
      "tid_09",
      "tid_14",
      "tid_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Sixnail, Brass steam-whistle snail whose spiral pipe curls into 6, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"6\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Sixnail (six-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_del_03"
  },
  {
    "id": "gk_081",
    "dexNumber": 81,
    "name": "Sevencrane",
    "element": "Volt",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "7",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "7",
    "baseWord": "seven",
    "description": "Tall mechanical crane-arm bot bent sharply like a 7.",
    "evolutionLine": "sevencrane_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 49,
      "atk": 65,
      "def": 51,
      "spd": 66
    },
    "moves": [
      "vlt_04",
      "vlt_10",
      "vlt_13",
      "vlt_10"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Sevencrane, Tall mechanical crane-arm bot bent sharply like a 7, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"7\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Sevencrane (seven-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Tempo",
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_tmp_04"
  },
  {
    "id": "gk_082",
    "dexNumber": 82,
    "name": "Eightgear",
    "element": "Terra",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "8",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "8",
    "baseWord": "eight",
    "description": "Twin-gear iron beetle whose interlocking rings form an 8.",
    "evolutionLine": "eightgear_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 61,
      "atk": 61,
      "def": 65,
      "spd": 46
    },
    "moves": [
      "ter_04",
      "ter_09",
      "ter_13",
      "ter_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Eightgear, Twin-gear iron beetle whose interlocking rings form an 8, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"8\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Eightgear (eight-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Bulwark",
      "Flowweaver"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_blk_05"
  },
  {
    "id": "gk_083",
    "dexNumber": 83,
    "name": "Ninetail",
    "element": "Gloom",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "9",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "9",
    "baseWord": "nine",
    "description": "Brass magnifying-glass cat curled neatly into a 9.",
    "evolutionLine": "ninetail_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 65,
      "def": 58,
      "spd": 60
    },
    "moves": [
      "glm_04",
      "glm_08",
      "glm_13",
      "glm_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Ninetail, Brass magnifying-glass cat curled neatly into a 9, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"9\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Ninetail (nine-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Twilight",
      "Mender"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_twi_06"
  },
  {
    "id": "gk_084",
    "dexNumber": 84,
    "name": "Bangbell",
    "element": "Ember",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "!",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "!",
    "baseWord": "bang",
    "description": "Bouncing brass alarm-bell imp hovering above its glowing clapper (!).",
    "evolutionLine": "bangbell_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 67,
      "def": 52,
      "spd": 60
    },
    "moves": [
      "emb_04",
      "emb_09",
      "emb_14",
      "emb_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Bangbell, Bouncing brass alarm-bell imp hovering above its glowing clapper (!), on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"!\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Bangbell (bang-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Ignite",
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_ign_01"
  },
  {
    "id": "gk_085",
    "dexNumber": 85,
    "name": "Riddling",
    "element": "Gloom",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "?",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "?",
    "baseWord": "riddle",
    "description": "Clockwork puzzle-hook sprite perched over a spinning marble (?).",
    "evolutionLine": "riddling_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 65,
      "def": 54,
      "spd": 60
    },
    "moves": [
      "glm_04",
      "glm_09",
      "glm_13",
      "glm_10"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Riddling, Clockwork puzzle-hook sprite perched over a spinning marble (?), on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"?\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Riddling (riddle-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Twilight",
      "Flowweaver"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_twi_02"
  },
  {
    "id": "gk_086",
    "dexNumber": 86,
    "name": "Minusmole",
    "element": "Terra",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "-",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "-",
    "baseWord": "minus",
    "description": "Flat brass bubble-level mole shaped like a sturdy horizontal -.",
    "evolutionLine": "minusmole_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 61,
      "atk": 61,
      "def": 67,
      "spd": 46
    },
    "moves": [
      "ter_04",
      "ter_09",
      "ter_13",
      "ter_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Minusmole, Flat brass bubble-level mole shaped like a sturdy horizontal -, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"-\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Minusmole (minus-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Bulwark",
      "Mender"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_blk_03"
  },
  {
    "id": "gk_087",
    "dexNumber": 87,
    "name": "Waffloid",
    "element": "Terra",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "#",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "#",
    "baseWord": "waffle",
    "description": "Cast-iron waffle-bot whose toasted grid shell forms a crisp #.",
    "evolutionLine": "waffloid_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 61,
      "atk": 61,
      "def": 65,
      "spd": 46
    },
    "moves": [
      "ter_03",
      "ter_10",
      "ter_14",
      "ter_10"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Waffloid, Cast-iron waffle-bot whose toasted grid shell forms a crisp #, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"#\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Waffloid (waffle-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Bulwark",
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_blk_04"
  },
  {
    "id": "gk_088",
    "dexNumber": 88,
    "name": "Pretzelot",
    "element": "Tide",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "&",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "&",
    "baseWord": "pretzel",
    "description": "Golden twisted pretzel-otter tied into a cheerful & knot.",
    "evolutionLine": "pretzelot_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 59,
      "def": 62,
      "spd": 54
    },
    "moves": [
      "tid_03",
      "tid_09",
      "tid_14",
      "tid_09"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Pretzelot, Golden twisted pretzel-otter tied into a cheerful & knot, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"&\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Pretzelot (pretzel-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_del_05"
  },
  {
    "id": "gk_089",
    "dexNumber": 89,
    "name": "Snailmat",
    "element": "Volt",
    "biome": "ClockworkFoundry",
    "keyboardFocus": [
      "@",
      "0",
      "1",
      "2",
      "3"
    ],
    "glyph": "@",
    "baseWord": "snailmail",
    "description": "Copper-wire mail-snail whose stamped spiral shell traces @.",
    "evolutionLine": "snailmat_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 49,
      "atk": 65,
      "def": 50,
      "spd": 66
    },
    "moves": [
      "vlt_04",
      "vlt_10",
      "vlt_13",
      "vlt_10"
    ],
    "wildLevelBand": [
      19,
      23
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Snailmat, Copper-wire mail-snail whose stamped spiral shell traces @, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"@\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Snailmat (snailmail-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 2,
    "archetypeTags": [
      "Tempo",
      "Mender"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_tmp_06"
  }
];

const NEW_FOUNDRY_SEEDS: LexidexSeed[] = [
  // === 5B: Logic-Gate Lab (math operators + = % / * $ . :, gk_261..gk_276) ===
  {
    dex: 261,
    name: 'Pluspip',
    element: 'Ember',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['+', '=', '2', '4'],
    glyph: '+',
    baseWord: '2+2=4',
    description: 'Copper calculator-cub tallying forge heat with a glowing orange + crest.',
    silhouette: 'a perky copper clockwork cub with glowing furnace eyes and a bright brass \'+\' dial on its chest',
    cry: 'Crisp brass adder-click ending in a happy warm ember ding',
    evolutionLine: 'pluspip_line',
    stage: 1,
    baseStats: { hp: 66, atk: 74, def: 64, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_ign_03',
    moves: ['emb_04', 'emb_10', 'emb_13', 'emb_09'],
    wildLevelBand: [19, 21],
    evolution: { evolvesTo: 'gk_262', minLevel: 26 },
  },
  {
    dex: 262,
    name: 'Sumdrake',
    element: 'Ember',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['+', '=', '5', '0'],
    glyph: '+=',
    baseWord: '5+5=10',
    description: 'Furnace tally-wyvern stacking molten brass rings into fiery += equations.',
    silhouette: 'a sleek brass-and-crimson foundry drake with glowing abacus ribs flashing a molten \'+=\' core',
    cry: 'Mechanical calculator clatter erupting into a warm furnace roar',
    evolutionLine: 'pluspip_line',
    stage: 2,
    baseStats: { hp: 84, atk: 90, def: 78, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_15'],
    wildLevelBand: [21, 23],
  },
  {
    dex: 263,
    name: 'Equalot',
    element: 'Tide',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['=', '+', '3', '8'],
    glyph: '=',
    baseWord: '3=3',
    description: 'Twin-pan pressure-scale otter balancing cool steam gauges stamped =.',
    silhouette: 'a clever aqua clockwork otter carrying twin balanced brass water-scales forming an \'=\' beam',
    cry: 'Even twin-tone brass scale chime bubbling with calm steam',
    evolutionLine: 'equalot_line',
    stage: 1,
    baseStats: { hp: 70, atk: 68, def: 70, spd: 70 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_del_03',
    moves: ['tid_04', 'tid_10', 'tid_13', 'tid_09'],
    wildLevelBand: [19, 21],
    evolution: { evolvesTo: 'gk_264', minLevel: 26 },
  },
  {
    dex: 264,
    name: 'Balancor',
    element: 'Tide',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['=', '+', '8', '4'],
    glyph: '=',
    baseWord: '8=8',
    description: 'Hydraulic equilibrium tortoise leveling turbine pressure with twin = bars.',
    silhouette: 'an armored cerulean foundry tortoise carrying twin pressurized glass cylinders aligned as \'=\'',
    cry: 'Steady hydraulic hiss resolving into a pure balanced chime',
    evolutionLine: 'equalot_line',
    stage: 2,
    baseStats: { hp: 90, atk: 80, def: 88, spd: 68 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_del_05',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_15'],
    wildLevelBand: [21, 23],
  },
  {
    dex: 265,
    name: 'Starisk',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['*', '=', '3', '9'],
    glyph: '*',
    baseWord: '3*3=9',
    description: 'Six-spoked dynamo spark-sprite multiplying volts with a spinning * core.',
    silhouette: 'a zippy golden lab spark-sprite with six crackling copper rays spinning like an \'*\' gear',
    cry: 'Rapid multiplying electric ticks snapping into a bright star chime',
    evolutionLine: 'starisk_line',
    stage: 1,
    baseStats: { hp: 62, atk: 76, def: 60, spd: 86 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_02',
    moves: ['vlt_04', 'vlt_10', 'vlt_13', 'vlt_09'],
    wildLevelBand: [19, 21],
    evolution: { evolvesTo: 'gk_266', minLevel: 26 },
  },
  {
    dex: 266,
    name: 'Multibolt',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['*', '=', '4', '5'],
    glyph: '*',
    baseWord: '4*5=20',
    description: 'Tesla-turbine clockwork falcon amplifying surge currents via an * rotor.',
    silhouette: 'a sleek gold-and-brass circuit falcon with a spinning six-blade \'*\' dynamo turbine chest',
    cry: 'Accelerating dynamo whirr cracking into a crisp triple bolt',
    evolutionLine: 'starisk_line',
    stage: 2,
    baseStats: { hp: 80, atk: 90, def: 72, spd: 92 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_15'],
    wildLevelBand: [21, 23],
  },
  {
    dex: 267,
    name: 'Slashcrab',
    element: 'Terra',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['/', '=', '8', '2'],
    glyph: '/',
    baseWord: '8/2=4',
    description: 'Brass caliper-crab dividing ore ingots cleanly along a diagonal / edge.',
    silhouette: 'a sturdy olive-brass foundry crab wielding a gleaming diagonal drafting-blade claw shaped like \'/\'',
    cry: 'Clean metallic caliper snip clacking twice in crisp rhythm',
    evolutionLine: 'slashcrab_line',
    stage: 1,
    baseStats: { hp: 70, atk: 72, def: 74, spd: 62 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 1,
    pristineTrait: 'tr_psb_02',
    moves: ['ter_04', 'ter_10', 'ter_13', 'ter_09'],
    wildLevelBand: [19, 21],
    evolution: { evolvesTo: 'gk_268', minLevel: 26 },
  },
  {
    dex: 268,
    name: 'Ratiox',
    element: 'Terra',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['/', '=', '9', '3'],
    glyph: '/',
    baseWord: '9/3=3',
    description: 'Precision drafting-armored foundry ox slicing steel gears with a / horn.',
    silhouette: 'a heavy brass-and-emerald clockwork ox with a sweeping diagonal ruler-crest etched \'/\'',
    cry: 'Solid gear-press thump followed by a proud brass ox snort',
    evolutionLine: 'slashcrab_line',
    stage: 2,
    baseStats: { hp: 90, atk: 86, def: 90, spd: 64 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_04', 'ter_10', 'ter_13', 'ter_15'],
    wildLevelBand: [21, 23],
  },
  {
    dex: 269,
    name: 'Percentix',
    element: 'Gloom',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['%', '5', '0', '1'],
    glyph: '%',
    baseWord: '50%',
    description: 'Twin-lens clockwork tabby reading lab dials through glowing % goggles.',
    silhouette: 'a clever violet mechanical tabby wearing twin diagonal monocle dials forming a glowing \'%\'',
    cry: 'Soft mechanical shutter click ending in a sleek tabby chirp',
    evolutionLine: 'percentix_line',
    stage: 1,
    baseStats: { hp: 64, atk: 74, def: 64, spd: 78 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_twi_02',
    moves: ['glm_04', 'glm_10', 'glm_13', 'glm_08'],
    wildLevelBand: [19, 21],
    evolution: { evolvesTo: 'gk_270', minLevel: 26 },
  },
  {
    dex: 270,
    name: 'Modulusowl',
    element: 'Gloom',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['%', '1', '0', '0'],
    glyph: '%',
    baseWord: '100%',
    description: 'Clockwork logic-owl calculating exact remainders behind luminous % eyes.',
    silhouette: 'a stately indigo brass-feathered lab owl with twin circular clock-gears crossed into \'%\'',
    cry: 'Precise ticking metronome hoot chiming on the hundredth beat',
    evolutionLine: 'percentix_line',
    stage: 2,
    baseStats: { hp: 82, atk: 88, def: 78, spd: 80 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_twi_05',
    moves: ['glm_04', 'glm_10', 'glm_13', 'glm_15'],
    wildLevelBand: [21, 23],
  },
  {
    dex: 271,
    name: 'Coinmint',
    element: 'Ember',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['$', '.', '2', '5'],
    glyph: '$',
    baseWord: '$2.50',
    description: 'Gilded foundry badger stamping warm brass tokens with a crisp $ crest.',
    silhouette: 'a bright copper-and-gold foundry badger holding a glowing coin-press seal stamped \'$\'',
    cry: 'Cheerful cash-register ding followed by a warm badger chuff',
    evolutionLine: 'coinmint_line',
    stage: 1,
    baseStats: { hp: 68, atk: 74, def: 68, spd: 68 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Bulwark'],
    draftCost: 1,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_04', 'emb_10', 'emb_13', 'emb_09'],
    wildLevelBand: [19, 21],
    evolution: { evolvesTo: 'gk_272', minLevel: 26 },
  },
  {
    dex: 272,
    name: 'Vaultbull',
    element: 'Ember',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['$', '.', '9', '9'],
    glyph: '$',
    baseWord: '$9.99',
    description: 'Gilded bullion-armored mint guardian emblazoned with a blazing $ seal.',
    silhouette: 'an armored golden-furnace treasury bull with glowing vault-wheel shoulders forged around \'$\'',
    cry: 'Heavy brass vault latch clank booming with warm forge steam',
    evolutionLine: 'coinmint_line',
    stage: 2,
    baseStats: { hp: 90, atk: 88, def: 86, spd: 66 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_15'],
    wildLevelBand: [21, 23],
  },
  {
    dex: 273,
    name: 'Dotfrog',
    element: 'Tide',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['.', '3', '1', '4'],
    glyph: '.',
    baseWord: '3.14',
    description: 'Precision decimal treefrog leaping between brass lily-gears with a . bead.',
    silhouette: 'a glossy cyan clockwork frog balancing a gleaming crystal decimal pearl marked \'.\'',
    cry: 'Exact rhythmic frog blip splashing in a crisp decimal beat',
    evolutionLine: 'dotfrog_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 74, atk: 76, def: 72, spd: 80 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_flw_02',
    moves: ['tid_04', 'tid_10', 'tid_13', 'tid_09'],
    wildLevelBand: [20, 23],
  },
  {
    dex: 274,
    name: 'Colonbee',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: [':', '1', '2', '0'],
    glyph: ':',
    baseWord: '12:00',
    description: 'Clock-face bumblebee keeping exact foundry time with twin blinking : dots.',
    silhouette: 'a golden mechanical lab bumblebee carrying a glowing twin-dot digital clockface reading \':\'',
    cry: 'Double-beep quartz watch chirp buzzing with tidy static',
    evolutionLine: 'colonbee_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 68, atk: 82, def: 66, spd: 90 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_03',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_09'],
    wildLevelBand: [20, 23],
  },
  {
    dex: 275,
    name: 'Abacub',
    element: 'Terra',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: ['+', '=', '1', '3'],
    glyph: '+=',
    baseWord: '1+2=3',
    description: 'Wooden-bead foundry bear cub sliding counting beads in tidy += rows.',
    silhouette: 'an adorable olive-and-brass bear cub wearing a colorful abacus vest displaying \'+=\'',
    cry: 'Playful wooden abacus bead clack paired with a happy cub squeak',
    evolutionLine: 'abacub_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 82, atk: 76, def: 82, spd: 66 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_03',
    moves: ['ter_04', 'ter_10', 'ter_13', 'ter_14'],
    wildLevelBand: [20, 23],
  },
  {
    dex: 276,
    name: 'Logixfox',
    element: 'Gloom',
    biome: 'ClockworkFoundry',
    subRoute: '5B',
    keyboardFocus: [':', '=', '4', '2'],
    glyph: ':=',
    baseWord: '4:2',
    description: 'Clever circuit-board silver fox solving foundry relays with a := tail.',
    silhouette: 'a sleek amethyst clockwork fox with glowing logic-gate ear circuits framing \':=\'',
    cry: 'Crisp relay-switch click followed by a bright clever fox yip',
    evolutionLine: 'logixfox_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 74, atk: 84, def: 72, spd: 86 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_04', 'glm_10', 'glm_13', 'glm_08'],
    wildLevelBand: [20, 23],
  },

  // === 5C: Bracket Turbine Hall (code brackets () [] {} <> _ ~, gk_277..gk_292) ===
  {
    dex: 277,
    name: 'Parenpup',
    element: 'Tide',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['(', ')', '[', ']'],
    glyph: '()',
    baseWord: '(go)',
    description: 'Curved-ear turbine seal pup cradling bubbles inside glowing () fins.',
    silhouette: 'a playful cyan turbine seal pup whose curved brass ear-rings wrap like neat \'()\'',
    cry: 'Smooth curved-pipe bloop ending in a bouncy seal pup chirp',
    evolutionLine: 'parenpup_line',
    stage: 1,
    baseStats: { hp: 68, atk: 70, def: 68, spd: 74 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_del_02',
    moves: ['tid_04', 'tid_10', 'tid_13', 'tid_09'],
    wildLevelBand: [20, 22],
    evolution: { evolvesTo: 'gk_278', minLevel: 27 },
  },
  {
    dex: 278,
    name: 'Arcwhale',
    element: 'Tide',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['(', ')', '[', ']'],
    glyph: '()',
    baseWord: '(wave)',
    description: 'Turbine-hall steam narwhal enclosing tidal surges in grand () copper arcs.',
    silhouette: 'a majestic cerulean steam-turbine whale framed by twin curved brass parenthesis ribs forming \'()\'',
    cry: 'Resonant brass-pipe whale song sweeping in curved harmonic arcs',
    evolutionLine: 'parenpup_line',
    stage: 2,
    baseStats: { hp: 92, atk: 84, def: 84, spd: 72 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_del_05',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_15'],
    wildLevelBand: [22, 24],
  },
  {
    dex: 279,
    name: 'Boxling',
    element: 'Terra',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['[', ']', '(', ')'],
    glyph: '[]',
    baseWord: '[up]',
    description: 'Square-shelled brass turtle stacking tidy iron frame brackets into [].',
    silhouette: 'a sturdy emerald-and-brass mechanical turtle framed by twin square iron brackets forming \'[]\'',
    cry: 'Crisp double-bracket snap followed by a steady gear click',
    evolutionLine: 'boxling_line',
    stage: 1,
    baseStats: { hp: 72, atk: 70, def: 78, spd: 58 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 1,
    pristineTrait: 'tr_blk_03',
    moves: ['ter_04', 'ter_10', 'ter_13', 'ter_09'],
    wildLevelBand: [20, 22],
    evolution: { evolvesTo: 'gk_280', minLevel: 27 },
  },
  {
    dex: 280,
    name: 'Arrayram',
    element: 'Terra',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['[', ']', '(', ')'],
    glyph: '[]',
    baseWord: '[grid]',
    description: 'Matrix-armored turbine ram locking heavy iron plates inside sturdy [] rails.',
    silhouette: 'an armored foundry ram with modular square-grid shoulder shields braced by bold \'[]\' girders',
    cry: 'Heavy industrial bracket lock followed by a sturdy ram stomp',
    evolutionLine: 'boxling_line',
    stage: 2,
    baseStats: { hp: 92, atk: 86, def: 92, spd: 62 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_04', 'ter_10', 'ter_13', 'ter_15'],
    wildLevelBand: [22, 24],
  },
  {
    dex: 281,
    name: 'Curlyimp',
    element: 'Ember',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['{', '}', '[', ']'],
    glyph: '{}',
    baseWord: '{hi}',
    description: 'Fancy filigree spark-sprite waving twin curled ember-iron {} antlers.',
    silhouette: 'a spirited fiery-brass turbine imp with ornate scrolled iron antennae curving into \'{}\'',
    cry: 'Fancy spring-coil twang snapping with lively warm sparks',
    evolutionLine: 'curlyimp_line',
    stage: 1,
    baseStats: { hp: 66, atk: 78, def: 64, spd: 76 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_04', 'emb_10', 'emb_13', 'emb_09'],
    wildLevelBand: [20, 22],
    evolution: { evolvesTo: 'gk_282', minLevel: 27 },
  },
  {
    dex: 282,
    name: 'Bracewyrm',
    element: 'Ember',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['{', '}', '[', ']'],
    glyph: '{}',
    baseWord: '{fire}',
    description: 'Ornate boiler-hall serpent framing its furnace core with wrought-iron {}.',
    silhouette: 'a glowing crimson clockwork wyrm whose twin ornate scrolled brass wings wrap a \'{}\' furnace',
    cry: 'Roaring boiler-valve hiss chiming with ornate iron rings',
    evolutionLine: 'curlyimp_line',
    stage: 2,
    baseStats: { hp: 86, atk: 92, def: 78, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_15'],
    wildLevelBand: [22, 24],
  },
  {
    dex: 283,
    name: 'Anglebird',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['<', '>', '_', '~'],
    glyph: '<>',
    baseWord: '<go>',
    description: 'Chevron-winged turbine swift zooming through air ducts in sharp <> darts.',
    silhouette: 'a sharp golden clockwork swift with angled copper chevron wings pointing outward like \'<>\'',
    cry: 'Sharp directional laser-tweet whistling cleanly left to right',
    evolutionLine: 'anglebird_line',
    stage: 1,
    baseStats: { hp: 64, atk: 78, def: 60, spd: 88 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_01',
    moves: ['vlt_04', 'vlt_10', 'vlt_13', 'vlt_09'],
    wildLevelBand: [20, 22],
    evolution: { evolvesTo: 'gk_284', minLevel: 27 },
  },
  {
    dex: 284,
    name: 'Taghawk',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['<', '>', '_', '~'],
    glyph: '<>',
    baseWord: '<zap>',
    description: 'High-speed relay falcon framing lightning bolts between razor <> wings.',
    silhouette: 'a dazzling gilded turbine falcon with twin razor-chevron wings locking around a \'<>\' beacon',
    cry: 'Crisp high-voltage falcon screech snapping like a relay gate',
    evolutionLine: 'anglebird_line',
    stage: 2,
    baseStats: { hp: 80, atk: 92, def: 72, spd: 92 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_15'],
    wildLevelBand: [22, 24],
  },
  {
    dex: 285,
    name: 'Undernewt',
    element: 'Gloom',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['_', '~', '<', '>'],
    glyph: '_',
    baseWord: 'a_b',
    description: 'Low-slung wire-rail gecko skimming brass conduit lines stamped with _.',
    silhouette: 'a sleek purple circuit-gecko gliding along a glowing flat underscore rail marked \'_\'',
    cry: 'Low humming wire-slide beep ending in a cheeky gecko chirp',
    evolutionLine: 'undernewt_line',
    stage: 1,
    baseStats: { hp: 66, atk: 74, def: 66, spd: 80 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_twi_01',
    moves: ['glm_04', 'glm_10', 'glm_13', 'glm_08'],
    wildLevelBand: [20, 22],
    evolution: { evolvesTo: 'gk_286', minLevel: 27 },
  },
  {
    dex: 286,
    name: 'Snakebot',
    element: 'Gloom',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['_', '~', '<', '>'],
    glyph: '_',
    baseWord: 'run_ok',
    description: 'Articulated brass-and-violet cable python linking turbine nodes with _.',
    silhouette: 'an articulated indigo clockwork python with glowing underscore conduit links spelling \'_\'',
    cry: 'Smooth segmented servo hiss chiming with steady logic pulses',
    evolutionLine: 'undernewt_line',
    stage: 2,
    baseStats: { hp: 84, atk: 90, def: 78, spd: 84 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_twi_05',
    moves: ['glm_04', 'glm_10', 'glm_13', 'glm_15'],
    wildLevelBand: [22, 24],
  },
  {
    dex: 287,
    name: 'Tildebug',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['~', '_', '(', ')'],
    glyph: '~',
    baseWord: '~wave',
    description: 'Wavy sine-oscillator firefly surfing alternating currents in a bright ~.',
    silhouette: 'a bouncy yellow clockwork ladybug with a glowing wavy sine-antenna shaped like \'~\'',
    cry: 'Wavy oscillating synth-chirp warbling like a tiny theremin',
    evolutionLine: 'tildebug_line',
    stage: 1,
    baseStats: { hp: 64, atk: 74, def: 64, spd: 84 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_flw_02',
    moves: ['vlt_04', 'vlt_10', 'vlt_13', 'vlt_09'],
    wildLevelBand: [20, 22],
    evolution: { evolvesTo: 'gk_288', minLevel: 27 },
  },
  {
    dex: 288,
    name: 'Wavecoil',
    element: 'Volt',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['~', '_', '(', ')'],
    glyph: '~',
    baseWord: '~volt',
    description: 'Alternating-current copper serpent undulating through turbine bays as ~.',
    silhouette: 'a radiant golden-copper coil serpent rippling in an alternating current arc shaped like \'~\'',
    cry: 'Rich oscillating electric hum rising into a bright wave crackle',
    evolutionLine: 'tildebug_line',
    stage: 2,
    baseStats: { hp: 82, atk: 90, def: 74, spd: 88 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_04',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_15'],
    wildLevelBand: [22, 24],
  },
  {
    dex: 289,
    name: 'Turbimp',
    element: 'Ember',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['[', ']', '{', '}'],
    glyph: '[]',
    baseWord: '[rpm]',
    description: 'Jet-fan boiler gremlin spinning warm ember blades inside a [] housing.',
    silhouette: 'a fiery orange mechanical gremlin with a glowing square turbine fan chest framed by \'[]\'',
    cry: 'Spinning mini-turbine whoosh popping with cheerful furnace sparks',
    evolutionLine: 'turbimp_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 76, atk: 84, def: 72, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_09'],
    wildLevelBand: [21, 24],
  },
  {
    dex: 290,
    name: 'Scopejelly',
    element: 'Tide',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['{', '}', '(', ')'],
    glyph: '{}',
    baseWord: '{sea}',
    description: 'Oscilloscope glass jellyfish pulsing turquoise waveforms inside {} rings.',
    silhouette: 'a floating glass-and-cyan foundry jellyfish with curly filament tentacles shaping \'{}\'',
    cry: 'Smooth sonar ping echoing through glowing glass water tubes',
    evolutionLine: 'scopejelly_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 82, atk: 78, def: 78, spd: 76 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_del_04',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_09'],
    wildLevelBand: [21, 24],
  },
  {
    dex: 291,
    name: 'Nodebeetle',
    element: 'Terra',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['<', '>', '[', ']'],
    glyph: '<>',
    baseWord: '<ore>',
    description: 'Riveted iron scarab carrying modular turbine cores between <> mandibles.',
    silhouette: 'a polished olive-iron clockwork scarab with angled copper pincers framing \'<>\'',
    cry: 'Crisp riveted iron click humming with sturdy gear torque',
    evolutionLine: 'nodebeetle_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 84, atk: 80, def: 86, spd: 68 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_psb_03',
    moves: ['ter_04', 'ter_10', 'ter_13', 'ter_14'],
    wildLevelBand: [21, 24],
  },
  {
    dex: 292,
    name: 'Nestowl',
    element: 'Gloom',
    biome: 'ClockworkFoundry',
    subRoute: '5C',
    keyboardFocus: ['(', ')', '{', '}'],
    glyph: '()',
    baseWord: '(owl)',
    description: 'Nested-ring clockwork owlet peering from concentric () brass halos.',
    silhouette: 'a wise amethyst clockwork owlet perched inside nested glowing brass rings shaped like \'()\'',
    cry: 'Two crisp nested bell-hoots chiming in mirror cadence',
    evolutionLine: 'nestowl_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 78, atk: 84, def: 78, spd: 78 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_04',
    moves: ['glm_04', 'glm_10', 'glm_13', 'glm_08'],
    wildLevelBand: [21, 24],
  },
];

export const FOUNDRY_MONSTERS: MonsterDefinition[] = [
  ...enrichLegacySubRoute(LEGACY_FOUNDRY_RAW, '5A'),
  ...NEW_FOUNDRY_SEEDS.map(buildMonster),
];
