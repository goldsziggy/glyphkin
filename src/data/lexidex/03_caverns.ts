import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, enrichLegacySubRoute, type LexidexSeed } from './shared.ts';

const LEGACY_CAVERNS_RAW: MonsterDefinition[] = [
  {
    "id": "gk_042",
    "dexNumber": 42,
    "name": "Zippling",
    "element": "Volt",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "Z",
    "baseWord": "zipper",
    "description": "Snappy brass zipper-gecko with a jagged Z-bent tail.",
    "evolutionLine": "zippling_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 41,
      "atk": 57,
      "def": 41,
      "spd": 58
    },
    "moves": [
      "vlt_03",
      "vlt_08",
      "vlt_13",
      "vlt_09"
    ],
    "wildLevelBand": [
      11,
      14
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Zippling, Snappy brass zipper-gecko with a jagged Z-bent tail, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Z\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Zippling (zipper-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "evolution": {
      "evolvesTo": "gk_043",
      "minLevel": 14
    },
    "poisePips": 2,
    "archetypeTags": [
      "Tempo",
      "PoiseBreaker"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_tmp_01"
  },
  {
    "id": "gk_043",
    "dexNumber": 43,
    "name": "Zigzagon",
    "element": "Volt",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "Z",
    "baseWord": "zigzag",
    "description": "Crackling crystal cave-lizard whose spine bolts in a bright Z.",
    "evolutionLine": "zippling_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 55,
      "atk": 71,
      "def": 58,
      "spd": 72
    },
    "moves": [
      "vlt_03",
      "vlt_07",
      "vlt_12",
      "vlt_15"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Zigzagon, Crackling crystal cave-lizard whose spine bolts in a bright Z, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Z\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Zigzagon (zigzag-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "evolution": {
      "evolvesTo": "gk_044",
      "minLevel": 22
    },
    "poisePips": 3,
    "archetypeTags": [
      "Tempo",
      "Flowweaver"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_tmp_02"
  },
  {
    "id": "gk_044",
    "dexNumber": 44,
    "name": "Zeppelix",
    "element": "Volt",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "Z",
    "baseWord": "zeppelin",
    "description": "Cavern airship-drake ringed with Z-shaped lightning fins.",
    "evolutionLine": "zippling_line",
    "stage": 3,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 67,
      "atk": 83,
      "def": 68,
      "spd": 84
    },
    "moves": [
      "vlt_03",
      "vlt_06",
      "vlt_13",
      "vlt_16"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Zeppelix, Cavern airship-drake ringed with Z-shaped lightning fins, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Z\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Zeppelix (zeppelin-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 4,
    "archetypeTags": [
      "Tempo",
      "PoiseBreaker"
    ],
    "draftCost": 3,
    "pristineTrait": "tr_tmp_03"
  },
  {
    "id": "gk_045",
    "dexNumber": 45,
    "name": "Boxcrab",
    "element": "Terra",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "x",
      "z",
      "c",
      "v"
    ],
    "glyph": "X",
    "baseWord": "box",
    "description": "Sturdy wooden crate-crab with crossed iron straps (X) on its lid.",
    "evolutionLine": "boxcrab_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 53,
      "def": 56,
      "spd": 38
    },
    "moves": [
      "ter_03",
      "ter_06",
      "ter_12",
      "ter_09"
    ],
    "wildLevelBand": [
      11,
      14
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Boxcrab, Sturdy wooden crate-crab with crossed iron straps (X) on its lid, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"X\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Boxcrab (box-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_046",
      "minLevel": 15
    },
    "poisePips": 2,
    "archetypeTags": [
      "Bulwark",
      "PoiseBreaker"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_blk_04"
  },
  {
    "id": "gk_046",
    "dexNumber": 46,
    "name": "Toolboxer",
    "element": "Terra",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "x",
      "z",
      "c",
      "v"
    ],
    "glyph": "X",
    "baseWord": "toolbox",
    "description": "Heavy red metal toolbox-beetle wielding crossed wrench-mandibles (X).",
    "evolutionLine": "boxcrab_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 67,
      "atk": 67,
      "def": 73,
      "spd": 52
    },
    "moves": [
      "ter_04",
      "ter_08",
      "ter_12",
      "ter_16"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Toolboxer, Heavy red metal toolbox-beetle wielding crossed wrench-mandibles (X), on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"X\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Toolboxer (toolbox-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_blk_05"
  },
  {
    "id": "gk_047",
    "dexNumber": 47,
    "name": "Coinbug",
    "element": "Ember",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "c",
      "z",
      "x",
      "v"
    ],
    "glyph": "C",
    "baseWord": "coin",
    "description": "Gleaming crescent gold-coin scarab curving into a shiny C.",
    "evolutionLine": "coinbug_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 45,
      "atk": 59,
      "def": 43,
      "spd": 52
    },
    "moves": [
      "emb_02",
      "emb_08",
      "emb_12",
      "emb_09"
    ],
    "wildLevelBand": [
      11,
      14
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Coinbug, Gleaming crescent gold-coin scarab curving into a shiny C, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"C\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Coinbug (coin-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_048",
      "minLevel": 15
    },
    "poisePips": 2,
    "archetypeTags": [
      "Ignite",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_ign_06"
  },
  {
    "id": "gk_048",
    "dexNumber": 48,
    "name": "Crowndrake",
    "element": "Ember",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "c",
      "z",
      "x",
      "v"
    ],
    "glyph": "C",
    "baseWord": "crown",
    "description": "Jeweled royal crown-dragon curled into a glowing C halo.",
    "evolutionLine": "coinbug_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 73,
      "def": 60,
      "spd": 66
    },
    "moves": [
      "emb_03",
      "emb_07",
      "emb_13",
      "emb_16"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Crowndrake, Jeweled royal crown-dragon curled into a glowing C halo, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"C\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Crowndrake (crown-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Ignite",
      "PoiseBreaker"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_ign_01"
  },
  {
    "id": "gk_049",
    "dexNumber": 49,
    "name": "Vaseling",
    "element": "Terra",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "v",
      "z",
      "x",
      "c"
    ],
    "glyph": "V",
    "baseWord": "vase",
    "description": "Painted clay cave-vase critter with flared V handles.",
    "evolutionLine": "vaseling_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 53,
      "def": 58,
      "spd": 38
    },
    "moves": [
      "ter_03",
      "ter_08",
      "ter_12",
      "ter_09"
    ],
    "wildLevelBand": [
      11,
      14
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Vaseling, Painted clay cave-vase critter with flared V handles, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"V\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Vaseling (vase-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_050",
      "minLevel": 15
    },
    "poisePips": 2,
    "archetypeTags": [
      "Bulwark",
      "Flowweaver"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_blk_02"
  },
  {
    "id": "gk_050",
    "dexNumber": 50,
    "name": "Vaultodon",
    "element": "Terra",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "v",
      "z",
      "x",
      "c"
    ],
    "glyph": "V",
    "baseWord": "vault",
    "description": "Heavy stone treasure-vault guardian with a V-chevron door.",
    "evolutionLine": "vaseling_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 67,
      "atk": 67,
      "def": 70,
      "spd": 52
    },
    "moves": [
      "ter_04",
      "ter_07",
      "ter_12",
      "ter_16"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Vaultodon, Heavy stone treasure-vault guardian with a V-chevron door, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"V\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Vaultodon (vault-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_blk_03"
  },
  {
    "id": "gk_051",
    "dexNumber": 51,
    "name": "Bellimp",
    "element": "Volt",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "b",
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "B",
    "baseWord": "bell",
    "description": "Chiming brass handbell-imp with twin rounded sound-rings forming B.",
    "evolutionLine": "bellimp_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 41,
      "atk": 57,
      "def": 43,
      "spd": 58
    },
    "moves": [
      "vlt_03",
      "vlt_08",
      "vlt_12",
      "vlt_09"
    ],
    "wildLevelBand": [
      11,
      14
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Bellimp, Chiming brass handbell-imp with twin rounded sound-rings forming B, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"B\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Bellimp (bell-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "evolution": {
      "evolvesTo": "gk_052",
      "minLevel": 15
    },
    "poisePips": 2,
    "archetypeTags": [
      "Tempo",
      "PoiseBreaker"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_tmp_04"
  },
  {
    "id": "gk_052",
    "dexNumber": 52,
    "name": "Bongolem",
    "element": "Volt",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "b",
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "B",
    "baseWord": "bongo",
    "description": "Twin-drummed cavern bongo-golem stacked into a sturdy B.",
    "evolutionLine": "bellimp_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 55,
      "atk": 71,
      "def": 55,
      "spd": 72
    },
    "moves": [
      "vlt_03",
      "vlt_07",
      "vlt_13",
      "vlt_16"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Bongolem, Twin-drummed cavern bongo-golem stacked into a sturdy B, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"B\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Bongolem (bongo-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Tempo",
      "Flowweaver"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_tmp_05"
  },
  {
    "id": "gk_053",
    "dexNumber": 53,
    "name": "Nestling",
    "element": "Gloom",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "n",
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "N",
    "baseWord": "nest",
    "description": "Glowing cave-twig nestling with diagonal firefly trails forming N.",
    "evolutionLine": "nestling_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 45,
      "atk": 57,
      "def": 50,
      "spd": 52
    },
    "moves": [
      "glm_03",
      "glm_07",
      "glm_11",
      "glm_09"
    ],
    "wildLevelBand": [
      11,
      14
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Nestling, Glowing cave-twig nestling with diagonal firefly trails forming N, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"N\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Nestling (nest-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "evolution": {
      "evolvesTo": "gk_054",
      "minLevel": 15
    },
    "poisePips": 2,
    "archetypeTags": [
      "Twilight",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_twi_06"
  },
  {
    "id": "gk_054",
    "dexNumber": 54,
    "name": "Nightlume",
    "element": "Gloom",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "n",
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "N",
    "baseWord": "nightlight",
    "description": "Gentle plug-in cavern nightlight-owl projecting a soft cyan N.",
    "evolutionLine": "nestling_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 71,
      "def": 62,
      "spd": 66
    },
    "moves": [
      "glm_03",
      "glm_07",
      "glm_12",
      "glm_16"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Nightlume, Gentle plug-in cavern nightlight-owl projecting a soft cyan N, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"N\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Nightlume (nightlight-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Twilight",
      "PoiseBreaker"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_twi_01"
  },
  {
    "id": "gk_055",
    "dexNumber": 55,
    "name": "Matchimp",
    "element": "Ember",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "m",
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "M",
    "baseWord": "match",
    "description": "Plucky matchstick-imp with twin forked flame-ears forming M.",
    "evolutionLine": "matchimp_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 45,
      "atk": 59,
      "def": 42,
      "spd": 52
    },
    "moves": [
      "emb_01",
      "emb_08",
      "emb_12",
      "emb_09"
    ],
    "wildLevelBand": [
      11,
      14
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Matchimp, Plucky matchstick-imp with twin forked flame-ears forming M, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"M\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Matchimp (match-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_056",
      "minLevel": 14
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
    "id": "gk_056",
    "dexNumber": 56,
    "name": "Magmaram",
    "element": "Ember",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "m",
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "M",
    "baseWord": "magma",
    "description": "Bubbling lava-ram whose twin glowing horns trace a bold M.",
    "evolutionLine": "matchimp_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 73,
      "def": 59,
      "spd": 66
    },
    "moves": [
      "emb_02",
      "emb_07",
      "emb_13",
      "emb_16"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Magmaram, Bubbling lava-ram whose twin glowing horns trace a bold M, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"M\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Magmaram (magma-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_057",
      "minLevel": 23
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
    "id": "gk_057",
    "dexNumber": 57,
    "name": "Meteorox",
    "element": "Ember",
    "biome": "SunkenCaverns",
    "keyboardFocus": [
      "m",
      "z",
      "x",
      "c",
      "v"
    ],
    "glyph": "M",
    "baseWord": "meteor",
    "description": "Craggy space-rock titan crowned with a blazing M crater-ridge.",
    "evolutionLine": "matchimp_line",
    "stage": 3,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 71,
      "atk": 85,
      "def": 69,
      "spd": 78
    },
    "moves": [
      "emb_03",
      "emb_08",
      "emb_12",
      "emb_15"
    ],
    "wildLevelBand": [
      14,
      16
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Meteorox, Craggy space-rock titan crowned with a blazing M crater-ridge, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"M\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Meteorox (meteor-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
  }
];

const NEW_CAVERNS_SEEDS: LexidexSeed[] = [
  // === 3B: Magma Forge-Vents (digraphs ch/sh/th/wh/ck, gk_197..gk_212) ===
  {
    dex: 197,
    name: 'Charkit',
    element: 'Ember',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['c', 'h', 's', 'k'],
    glyph: 'CH',
    baseWord: 'char',
    description: 'Coal-cheeked magma ferret glowing around its CH ember collar.',
    silhouette: 'a lively basalt-and-orange magma ferret with glowing ember whiskers and a chest rune spelling \'CH\'',
    cry: 'Sizzling ferret chirp snapping like fresh forge charcoal',
    evolutionLine: 'charkit_line',
    stage: 1,
    baseStats: { hp: 56, atk: 64, def: 52, spd: 64 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_ign_01',
    moves: ['emb_02', 'emb_08', 'emb_13', 'emb_03'],
    wildLevelBand: [11, 13],
    evolution: { evolvesTo: 'gk_198', minLevel: 19 },
  },
  {
    dex: 198,
    name: 'Chimneyox',
    element: 'Ember',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['c', 'h', 's', 'k'],
    glyph: 'CH',
    baseWord: 'chimney',
    description: 'Forge-vent furnace bull puffing bright orange CH sparks from twin stacks.',
    silhouette: 'a heavy magma-armored forge bull with twin brick chimney stacks venting glowing \'CH\' fire plumes',
    cry: 'Deep furnace bull snort puffing a resonant forge-vent roar',
    evolutionLine: 'charkit_line',
    stage: 2,
    baseStats: { hp: 80, atk: 82, def: 76, spd: 58 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_03', 'emb_08', 'emb_13', 'emb_09'],
    wildLevelBand: [13, 15],
  },
  {
    dex: 199,
    name: 'Shalecub',
    element: 'Terra',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['s', 'h', 'c', 'k'],
    glyph: 'SH',
    baseWord: 'shale',
    description: 'Layered slate-rock bear cub carrying a beveled SH stone buckler.',
    silhouette: 'a chunky slate-and-emerald cavern bear cub with layered shale shoulder plates etched with \'SH\'',
    cry: 'Gruff little cub grumble clapping like flat shale stones',
    evolutionLine: 'shalecub_line',
    stage: 1,
    baseStats: { hp: 62, atk: 58, def: 64, spd: 46 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 1,
    pristineTrait: 'tr_blk_02',
    moves: ['ter_04', 'ter_07', 'ter_12', 'ter_02'],
    wildLevelBand: [11, 13],
    evolution: { evolvesTo: 'gk_200', minLevel: 19 },
  },
  {
    dex: 200,
    name: 'Shieldram',
    element: 'Terra',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['s', 'h', 'c', 'k'],
    glyph: 'SH',
    baseWord: 'shield',
    description: 'Obsidian-horned cavern ram bracing a gleaming SH granite brow-shield.',
    silhouette: 'a stalwart cavern stone-ram with bronze-veined armor and a broad forehead shield carved with \'SH\'',
    cry: 'Booming cavern ram stomp echoing like an iron shield gong',
    evolutionLine: 'shalecub_line',
    stage: 2,
    baseStats: { hp: 82, atk: 76, def: 84, spd: 56 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_04',
    moves: ['ter_04', 'ter_07', 'ter_12', 'ter_08'],
    wildLevelBand: [13, 15],
  },
  {
    dex: 201,
    name: 'Thumpbug',
    element: 'Volt',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['t', 'h', 'w', 'k'],
    glyph: 'TH',
    baseWord: 'thump',
    description: 'Cavern click-beetle drumming bright TH electric pulses on copper pipes.',
    silhouette: 'a stout copper-and-gold cavern beetle with glowing drum-pad shell plates stamped with \'TH\'',
    cry: 'Rhythmic double copper thump sparking with bright cave static',
    evolutionLine: 'thumpbug_line',
    stage: 1,
    baseStats: { hp: 56, atk: 60, def: 56, spd: 64 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_04',
    moves: ['vlt_03', 'vlt_08', 'vlt_13', 'vlt_06'],
    wildLevelBand: [11, 13],
    evolution: { evolvesTo: 'gk_202', minLevel: 19 },
  },
  {
    dex: 202,
    name: 'Thorndrake',
    element: 'Volt',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['t', 'h', 'w', 'k'],
    glyph: 'TH',
    baseWord: 'thunder',
    description: 'Crystal-spined tunnel drake discharging thunderous TH forge lightning.',
    silhouette: 'a fierce yellow-quartz tunnel drake with jagged crystal back-spines crackling around a \'TH\' emblem',
    cry: 'Resonant cavern drake hiss cracking into echoing thunder',
    evolutionLine: 'thumpbug_line',
    stage: 2,
    baseStats: { hp: 74, atk: 84, def: 66, spd: 80 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_03', 'vlt_08', 'vlt_13', 'vlt_09'],
    wildLevelBand: [13, 15],
  },
  {
    dex: 203,
    name: 'Whirlpip',
    element: 'Tide',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['w', 'h', 's', 'c'],
    glyph: 'WH',
    baseWord: 'whirl',
    description: 'Thermal grotto shrimp spinning brisk WH steam eddies in lava-heated pools.',
    silhouette: 'a bright teal cavern pistol-shrimp with swirling steam-ring antennae spelling \'WH\'',
    cry: 'Snappy underwater bubble pop whistling with warm grotto steam',
    evolutionLine: 'whirlpip_line',
    stage: 1,
    baseStats: { hp: 56, atk: 58, def: 54, spd: 66 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_del_02',
    moves: ['tid_03', 'tid_08', 'tid_13', 'tid_04'],
    wildLevelBand: [11, 13],
    evolution: { evolvesTo: 'gk_204', minLevel: 19 },
  },
  {
    dex: 204,
    name: 'Wharfcrab',
    element: 'Tide',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['w', 'h', 's', 'c'],
    glyph: 'WH',
    baseWord: 'whirlpool',
    description: 'Boiling-spring stone crab commanding swirling WH jets from twin claws.',
    silhouette: 'a robust cerulean-and-coral grotto crab with twin swirling hydro-cannon claws marked \'WH\'',
    cry: 'Crisp pincer clack bursting into a swirling cavern torrent',
    evolutionLine: 'whirlpip_line',
    stage: 2,
    baseStats: { hp: 78, atk: 76, def: 78, spd: 62 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_del_04',
    moves: ['tid_04', 'tid_08', 'tid_13', 'tid_09'],
    wildLevelBand: [13, 15],
  },
  {
    dex: 205,
    name: 'Brickpup',
    element: 'Terra',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['c', 'k', 'b', 'r'],
    glyph: 'CK',
    baseWord: 'brick',
    description: 'Kiln-brick bulldog pup guarding forge tunnels with a chunky CK jaw.',
    silhouette: 'a boxy red-clay and moss kiln-brick puppy wearing an iron collar stamped with \'CK\'',
    cry: 'Plucky blocky puppy woof clacking like stacked kiln bricks',
    evolutionLine: 'brickpup_line',
    stage: 1,
    baseStats: { hp: 62, atk: 60, def: 64, spd: 46 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 1,
    pristineTrait: 'tr_psb_02',
    moves: ['ter_04', 'ter_07', 'ter_12', 'ter_02'],
    wildLevelBand: [11, 13],
    evolution: { evolvesTo: 'gk_206', minLevel: 19 },
  },
  {
    dex: 206,
    name: 'Rockgolem',
    element: 'Terra',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['c', 'k', 'b', 'r'],
    glyph: 'CK',
    baseWord: 'bedrock',
    description: 'Forge-arched basalt colossus whose glowing magma seams spell CK.',
    silhouette: 'a towering moss-and-basalt cavern golem with interlocking forge-stone shoulders engraved with \'CK\'',
    cry: 'Rumbling tectonic groan punctuated by a crisp granite knock',
    evolutionLine: 'brickpup_line',
    stage: 2,
    baseStats: { hp: 86, atk: 80, def: 86, spd: 48 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_04', 'ter_07', 'ter_12', 'ter_09'],
    wildLevelBand: [13, 15],
  },
  {
    dex: 207,
    name: 'Shadowrat',
    element: 'Gloom',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['s', 'h', 'c', 'h'],
    glyph: 'SH',
    baseWord: 'shadow',
    description: 'Clever soot-furred cavern dormouse scurrying beneath SH lantern shadows.',
    silhouette: 'a nimble twilight-purple cavern dormouse with glowing lavender eyes and a curling shadow tail forming \'SH\'',
    cry: 'Quick furtive mouse squeak echoing softly in dark tunnels',
    evolutionLine: 'shadowrat_line',
    stage: 1,
    baseStats: { hp: 54, atk: 60, def: 52, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_twi_01',
    moves: ['glm_03', 'glm_07', 'glm_11', 'glm_02'],
    wildLevelBand: [11, 13],
    evolution: { evolvesTo: 'gk_208', minLevel: 19 },
  },
  {
    dex: 208,
    name: 'Chasmowl',
    element: 'Gloom',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['c', 'h', 's', 'h'],
    glyph: 'CH',
    baseWord: 'chasm',
    description: 'Deep-cavern echo owl gliding across magma shafts with glowing CH eyes.',
    silhouette: 'a dramatic deep-violet cavern owl with crystalline amethyst plumage framing a luminous \'CH\' brow',
    cry: 'Echoing deep-cavern owl call shimmering off crystal walls',
    evolutionLine: 'shadowrat_line',
    stage: 2,
    baseStats: { hp: 74, atk: 82, def: 68, spd: 76 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_twi_05',
    moves: ['glm_03', 'glm_07', 'glm_12', 'glm_09'],
    wildLevelBand: [13, 15],
  },
  {
    dex: 209,
    name: 'Wicknewt',
    element: 'Ember',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['c', 'k', 'w', 'h'],
    glyph: 'CK',
    baseWord: 'wick',
    description: 'Candle-backed magma salamander lighting dark vents with a bright CK flame.',
    silhouette: 'a friendly crimson cavern salamander carrying a braided candle-wick spine blazing in a \'CK\' curl',
    cry: 'Cheerful salamander chirp flickering with warm candle crackles',
    evolutionLine: 'wicknewt_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 64, atk: 72, def: 58, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_02', 'emb_08', 'emb_13', 'uni_06'],
    wildLevelBand: [12, 15],
  },
  {
    dex: 210,
    name: 'Shimmerslug',
    element: 'Tide',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['s', 'h', 'm', 'r'],
    glyph: 'SH',
    baseWord: 'shimmer',
    description: 'Iridescent crystal-pool sea slug glowing with undulating SH water rings.',
    silhouette: 'a plump bioluminescent turquoise cave slug with translucent crystal frills stenciled with \'SH\'',
    cry: 'Bubbly liquid chime humming softly through cavern pools',
    evolutionLine: 'shimmerslug_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 74, atk: 62, def: 72, spd: 52 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_03',
    moves: ['tid_03', 'tid_08', 'tid_13', 'uni_04'],
    wildLevelBand: [12, 15],
  },
  {
    dex: 211,
    name: 'Whiskspark',
    element: 'Volt',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['w', 'h', 'k', 's'],
    glyph: 'WH',
    baseWord: 'whisk',
    description: 'Static-whiskered cavern lynx darting between forge crystals with WH arcs.',
    silhouette: 'a snappy yellow-and-copper tunnel bobcat with long lightning whiskers curving into \'WH\'',
    cry: 'Brisk static purr snapping into twin bright electrical chirps',
    evolutionLine: 'whiskspark_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 62, atk: 74, def: 56, spd: 84 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_02',
    moves: ['vlt_03', 'vlt_08', 'vlt_13', 'vlt_06'],
    wildLevelBand: [12, 15],
  },
  {
    dex: 212,
    name: 'Thicketbat',
    element: 'Gloom',
    biome: 'SunkenCaverns',
    subRoute: '3B',
    keyboardFocus: ['t', 'h', 'c', 'k'],
    glyph: 'TH',
    baseWord: 'thicket',
    description: 'Crystal-eared cavern bat hanging from stalactites with glowing TH wing ribs.',
    silhouette: 'a sleek amethyst cave bat with crystal-tipped ears and folded velvet wings displaying \'TH\'',
    cry: 'Crisp sonar bat squeak twinkling off damp cavern ceilings',
    evolutionLine: 'thicketbat_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 62, atk: 72, def: 60, spd: 80 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_twi_03',
    moves: ['glm_03', 'glm_07', 'glm_11', 'uni_06'],
    wildLevelBand: [12, 15],
  },

  // === 3C: Whispering Stalactites (silent/nasals kn/gn/mb/ng, gk_213..gk_228) ===
  {
    dex: 213,
    name: 'Knobbite',
    element: 'Terra',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['k', 'n', 'm', 'b'],
    glyph: 'KN',
    baseWord: 'knob',
    description: 'Stalagmite armadillo curling into a bumpy KN crystal sphere.',
    silhouette: 'a sturdy jade-and-stone cave armadillo with faceted crystal back knobs spelling \'KN\'',
    cry: 'Sturdy pebble-shell click followed by a cheerful cave snuffle',
    evolutionLine: 'knobbite_line',
    stage: 1,
    baseStats: { hp: 62, atk: 60, def: 68, spd: 48 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 1,
    pristineTrait: 'tr_blk_03',
    moves: ['ter_04', 'ter_07', 'ter_12', 'ter_03'],
    wildLevelBand: [12, 14],
    evolution: { evolvesTo: 'gk_214', minLevel: 20 },
  },
  {
    dex: 214,
    name: 'Knuckleram',
    element: 'Terra',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['k', 'n', 'm', 'b'],
    glyph: 'KN',
    baseWord: 'knuckle',
    description: 'Geode-fisted cavern brawler shattering stalactites with KN quartz gauntlets.',
    silhouette: 'a powerful moss-and-quartz cavern ape-ram wearing chunky crystal knuckle gauntlets stamped \'KN\'',
    cry: 'Mighty crystal knuckle-crack booming through stone galleries',
    evolutionLine: 'knobbite_line',
    stage: 2,
    baseStats: { hp: 84, atk: 84, def: 82, spd: 58 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_psb_04',
    moves: ['ter_04', 'ter_07', 'ter_12', 'ter_09'],
    wildLevelBand: [14, 16],
  },
  {
    dex: 215,
    name: 'Gnomelet',
    element: 'Gloom',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['g', 'n', 'k', 'n'],
    glyph: 'GN',
    baseWord: 'gnome',
    description: 'Pointy-capped crystal-lantern imp whispering secrets beneath a GN rune cap.',
    silhouette: 'a whimsical indigo crystal-cave gnome sprite holding a glowing gem lantern under a \'GN\' hat',
    cry: 'Playful subterranean gnome giggle chiming like tiny bells',
    evolutionLine: 'gnomelet_line',
    stage: 1,
    baseStats: { hp: 56, atk: 62, def: 58, spd: 60 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_twi_02',
    moves: ['glm_03', 'glm_07', 'glm_12', 'glm_01'],
    wildLevelBand: [12, 14],
    evolution: { evolvesTo: 'gk_216', minLevel: 20 },
  },
  {
    dex: 216,
    name: 'Gnarlowl',
    element: 'Gloom',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['g', 'n', 'k', 'n'],
    glyph: 'GN',
    baseWord: 'gnarl',
    description: 'Root-horned grotto sage owl guarding whispering crystal arches etched GN.',
    silhouette: 'a wise violet-and-obsidian cave sage owl with gnarled crystal brow-horns framing \'GN\'',
    cry: 'Deep whispering cave-owl hoot reverberating off stalactites',
    evolutionLine: 'gnomelet_line',
    stage: 2,
    baseStats: { hp: 78, atk: 82, def: 72, spd: 72 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_03', 'glm_07', 'glm_13', 'glm_09'],
    wildLevelBand: [14, 16],
  },
  {
    dex: 217,
    name: 'Crumbimp',
    element: 'Ember',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['m', 'b', 'n', 'g'],
    glyph: 'MB',
    baseWord: 'crumb',
    description: 'Warm amber-crumb sprite scattering glowing MB sparks across tunnel floors.',
    silhouette: 'a bouncy orange-amber geode imp with glowing honey-gem cheeks and a chest crack shaped like \'MB\'',
    cry: 'Crisp crunching ember chirp popping with warm cave sparks',
    evolutionLine: 'crumbimp_line',
    stage: 1,
    baseStats: { hp: 56, atk: 66, def: 54, spd: 64 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_02', 'emb_08', 'emb_13', 'emb_03'],
    wildLevelBand: [12, 14],
    evolution: { evolvesTo: 'gk_218', minLevel: 20 },
  },
  {
    dex: 218,
    name: 'Amberlynx',
    element: 'Ember',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['m', 'b', 'n', 'g'],
    glyph: 'MB',
    baseWord: 'ember',
    description: 'Gem-furred cavern lynx blazing through crystal shafts with MB collar flames.',
    silhouette: 'a sleek glowing amber-crystal lynx with fiery ear tufts and a radiant gold ruff etched with \'MB\'',
    cry: 'Fierce crystalline lynx yowl crackling with molten amber heat',
    evolutionLine: 'crumbimp_line',
    stage: 2,
    baseStats: { hp: 74, atk: 86, def: 64, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_03', 'emb_08', 'emb_13', 'emb_09'],
    wildLevelBand: [14, 16],
  },
  {
    dex: 219,
    name: 'Ringbat',
    element: 'Volt',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['n', 'g', 'm', 'b'],
    glyph: 'NG',
    baseWord: 'ring',
    description: 'Chime-winged stalactite bat ringing clear golden NG harmonics.',
    silhouette: 'a bright golden-bell cavern bat with brass chime-rings along its wings forming \'NG\'',
    cry: 'Clear metallic bell-ring bat chirp pulsing with bright static',
    evolutionLine: 'ringbat_line',
    stage: 1,
    baseStats: { hp: 54, atk: 64, def: 50, spd: 76 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_01',
    moves: ['vlt_03', 'vlt_08', 'vlt_13', 'vlt_06'],
    wildLevelBand: [12, 14],
    evolution: { evolvesTo: 'gk_220', minLevel: 20 },
  },
  {
    dex: 220,
    name: 'Clangdrake',
    element: 'Volt',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['n', 'g', 'm', 'b'],
    glyph: 'NG',
    baseWord: 'clang',
    description: 'Tuning-fork cave wyvern echoing thunderous NG bells across echoing domes.',
    silhouette: 'a gleaming brass-and-gold crystal wyvern with tuning-fork tail prongs vibrating around \'NG\'',
    cry: 'Resonant tuning-fork drake roar crackling with cavern thunder',
    evolutionLine: 'ringbat_line',
    stage: 2,
    baseStats: { hp: 74, atk: 84, def: 68, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_03', 'vlt_08', 'vlt_13', 'vlt_09'],
    wildLevelBand: [14, 16],
  },
  {
    dex: 221,
    name: 'Springnewt',
    element: 'Tide',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['n', 'g', 'm', 'b'],
    glyph: 'NG',
    baseWord: 'spring',
    description: 'Underground wellspring axolotl rippling silvery NG echoes through pools.',
    silhouette: 'a glowing cyan cave axolotl with shimmering silver water-ring gills forming \'NG\'',
    cry: 'Musical cavern water-drop trill echoing like a harp string',
    evolutionLine: 'springnewt_line',
    stage: 1,
    baseStats: { hp: 60, atk: 58, def: 58, spd: 64 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_del_01',
    moves: ['tid_03', 'tid_08', 'tid_13', 'tid_04'],
    wildLevelBand: [12, 14],
    evolution: { evolvesTo: 'gk_222', minLevel: 20 },
  },
  {
    dex: 222,
    name: 'Plumbwhale',
    element: 'Tide',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['m', 'b', 'n', 'g'],
    glyph: 'MB',
    baseWord: 'plumb',
    description: 'Subterranean cavern-lake beluga sounding deep MB sonar rings.',
    silhouette: 'a gentle azure subterranean beluga whale carrying a brass plumb-bob lantern etched with \'MB\'',
    cry: 'Deep melodic whale song rippling through underground lakes',
    evolutionLine: 'springnewt_line',
    stage: 2,
    baseStats: { hp: 86, atk: 74, def: 78, spd: 62 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_del_05',
    moves: ['tid_04', 'tid_08', 'tid_13', 'tid_09'],
    wildLevelBand: [14, 16],
  },
  {
    dex: 223,
    name: 'Knotmole',
    element: 'Terra',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['k', 'n', 'm', 'b'],
    glyph: 'KN',
    baseWord: 'knot',
    description: 'Tunnel-digging root-mole tying sturdy KN crystal knots along mineshafts.',
    silhouette: 'a chubby earthy cave mole with shovel claws and a knotted crystal scarf spelling \'KN\'',
    cry: 'Cheerful burrowing mole snuff accompanied by gravel taps',
    evolutionLine: 'knotmole_line',
    stage: 1,
    baseStats: { hp: 64, atk: 62, def: 62, spd: 54 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_blk_01',
    moves: ['ter_04', 'ter_07', 'ter_12', 'ter_03'],
    wildLevelBand: [12, 14],
    evolution: { evolvesTo: 'gk_224', minLevel: 20 },
  },
  {
    dex: 224,
    name: 'Climbear',
    element: 'Terra',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['m', 'b', 'k', 'n'],
    glyph: 'MB',
    baseWord: 'climb',
    description: 'Crag-climbing cavern bear gripping stalactite ledges with MB gem claws.',
    silhouette: 'a mighty emerald-and-granite cave climbing bear wearing rope-harness gear marked \'MB\'',
    cry: 'Hearty bear growl clinking with sturdy climbing pitons',
    evolutionLine: 'knotmole_line',
    stage: 2,
    baseStats: { hp: 86, atk: 82, def: 80, spd: 60 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_04', 'ter_07', 'ter_12', 'ter_09'],
    wildLevelBand: [14, 16],
  },
  {
    dex: 225,
    name: 'Knitfox',
    element: 'Ember',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['k', 'n', 'm', 'b'],
    glyph: 'KN',
    baseWord: 'knit',
    description: 'Warm yarn-tailed tunnel fox knitting glowing KN ember scarves.',
    silhouette: 'a cozy crimson cavern fox wearing a knitted glowing-thread scarf stitched with \'KN\'',
    cry: 'Warm cozy fox chirp clicking like wooden knitting needles',
    evolutionLine: 'knitfox_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 66, atk: 74, def: 60, spd: 76 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_01',
    moves: ['emb_02', 'emb_08', 'emb_13', 'uni_04'],
    wildLevelBand: [13, 16],
  },
  {
    dex: 226,
    name: 'Gnatfish',
    element: 'Tide',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['g', 'n', 'n', 'g'],
    glyph: 'GN',
    baseWord: 'gnat',
    description: 'Glass-finned cavern lanternfish skimming dark pools in swift GN darts.',
    silhouette: 'a tiny luminous sapphire cave fish with gossamer wing-fins etched with glowing \'GN\'',
    cry: 'Bright tiny underwater ping bubbling with rapid ripples',
    evolutionLine: 'gnatfish_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 60, atk: 68, def: 58, spd: 82 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_del_03',
    moves: ['tid_03', 'tid_08', 'tid_13', 'uni_06'],
    wildLevelBand: [13, 16],
  },
  {
    dex: 227,
    name: 'Songmoth',
    element: 'Volt',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['n', 'g', 'g', 'n'],
    glyph: 'NG',
    baseWord: 'song',
    description: 'Harmonic crystal moth humming glowing NG melodies through stalactites.',
    silhouette: 'a radiant golden-winged cavern moth trailing musical spark-notes forming \'NG\'',
    cry: 'Sweet crystalline moth melody humming in bright electric harmony',
    evolutionLine: 'songmoth_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 64, atk: 74, def: 58, spd: 80 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_flw_02',
    moves: ['vlt_03', 'vlt_08', 'vlt_13', 'vlt_06'],
    wildLevelBand: [13, 16],
  },
  {
    dex: 228,
    name: 'Signwisp',
    element: 'Gloom',
    biome: 'SunkenCaverns',
    subRoute: '3C',
    keyboardFocus: ['g', 'n', 'k', 'n'],
    glyph: 'GN',
    baseWord: 'sign',
    description: 'Floating purple cave-marker lantern guiding lost scribes with a GN glyph.',
    silhouette: 'a serene violet crystal-wisp hovering above a carved signpost rune glowing with \'GN\'',
    cry: 'Soft ethereal wisp hum resonating like crystal wind chimes',
    evolutionLine: 'signwisp_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 66, atk: 76, def: 64, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_flw_03',
    moves: ['glm_03', 'glm_07', 'glm_12', 'uni_06'],
    wildLevelBand: [13, 16],
  },
];

export const CAVERNS_MONSTERS: MonsterDefinition[] = [
  ...enrichLegacySubRoute(LEGACY_CAVERNS_RAW, '3A'),
  ...NEW_CAVERNS_SEEDS.map(buildMonster),
];
