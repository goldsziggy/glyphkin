import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, enrichLegacySubRoute, type LexidexSeed } from './shared.ts';

const LEGACY_CANOPY_RAW: MonsterDefinition[] = [
  {
    "id": "gk_026",
    "dexNumber": 26,
    "name": "Quillip",
    "element": "Volt",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "Q",
    "baseWord": "quill",
    "description": "Feathered ink-bird curled around a round ink-pot with its nib sticking out like Q.",
    "evolutionLine": "quillip_line",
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
      "vlt_01",
      "vlt_05",
      "vlt_12",
      "vlt_07"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Quillip, Feathered ink-bird curled around a round ink-pot with its nib sticking out like Q, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Q\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Quillip (quill-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_027",
      "minLevel": 12
    },
    "poisePips": 2,
    "archetypeTags": [
      "Tempo",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_tmp_03"
  },
  {
    "id": "gk_027",
    "dexNumber": 27,
    "name": "Quiverex",
    "element": "Volt",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "Q",
    "baseWord": "quiver",
    "description": "Ringed leather arrow-quiver hawk with a diagonal feather-tail forming Q.",
    "evolutionLine": "quillip_line",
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
      "vlt_02",
      "vlt_07",
      "vlt_11",
      "vlt_15"
    ],
    "wildLevelBand": [
      10,
      12
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Quiverex, Ringed leather arrow-quiver hawk with a diagonal feather-tail forming Q, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Q\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Quiverex (quiver-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_tmp_04"
  },
  {
    "id": "gk_028",
    "dexNumber": 28,
    "name": "Whistling",
    "element": "Volt",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "w",
      "q",
      "e",
      "r"
    ],
    "glyph": "W",
    "baseWord": "whistle",
    "description": "Breezy brass pea-whistle swallow whose double-peaked wings trace W.",
    "evolutionLine": "whistling_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 41,
      "atk": 57,
      "def": 44,
      "spd": 58
    },
    "moves": [
      "vlt_01",
      "vlt_05",
      "vlt_12",
      "vlt_08"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Whistling, Breezy brass pea-whistle swallow whose double-peaked wings trace W, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"W\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Whistling (whistle-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_029",
      "minLevel": 12
    },
    "poisePips": 2,
    "archetypeTags": [
      "Tempo",
      "Flowweaver"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_tmp_05"
  },
  {
    "id": "gk_029",
    "dexNumber": 29,
    "name": "Windmillon",
    "element": "Volt",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "w",
      "q",
      "e",
      "r"
    ],
    "glyph": "W",
    "baseWord": "windmill",
    "description": "Sky-sailing wooden windmill crane whose crossed sails frame a bold W.",
    "evolutionLine": "whistling_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 55,
      "atk": 71,
      "def": 56,
      "spd": 72
    },
    "moves": [
      "vlt_02",
      "vlt_07",
      "vlt_11",
      "vlt_15"
    ],
    "wildLevelBand": [
      10,
      12
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Windmillon, Sky-sailing wooden windmill crane whose crossed sails frame a bold W, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"W\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Windmillon (windmill-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_tmp_06"
  },
  {
    "id": "gk_030",
    "dexNumber": 30,
    "name": "Enveling",
    "element": "Tide",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "e",
      "q",
      "w",
      "r"
    ],
    "glyph": "E",
    "baseWord": "envelope",
    "description": "Folded paper-mail glider with three stacked flap-lines forming E.",
    "evolutionLine": "enveling_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 51,
      "atk": 51,
      "def": 50,
      "spd": 46
    },
    "moves": [
      "tid_01",
      "tid_05",
      "tid_12",
      "tid_07"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Enveling, Folded paper-mail glider with three stacked flap-lines forming E, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"E\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Enveling (envelope-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_031",
      "minLevel": 12
    },
    "poisePips": 2,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_del_01"
  },
  {
    "id": "gk_031",
    "dexNumber": 31,
    "name": "Postawing",
    "element": "Tide",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "e",
      "q",
      "w",
      "r"
    ],
    "glyph": "E",
    "baseWord": "postcard",
    "description": "Stamped airmail-manta with three glowing sky-stripes forming E.",
    "evolutionLine": "enveling_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 65,
      "atk": 65,
      "def": 67,
      "spd": 60
    },
    "moves": [
      "tid_02",
      "tid_06",
      "tid_11",
      "tid_15"
    ],
    "wildLevelBand": [
      10,
      12
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Postawing, Stamped airmail-manta with three glowing sky-stripes forming E, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"E\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Postawing (postcard-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_del_02"
  },
  {
    "id": "gk_032",
    "dexNumber": 32,
    "name": "Ropeling",
    "element": "Terra",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "r",
      "q",
      "w",
      "e"
    ],
    "glyph": "R",
    "baseWord": "rope",
    "description": "Knotted climbing-rope gecko whose looped head and tail form R.",
    "evolutionLine": "ropeling_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 53,
      "def": 57,
      "spd": 38
    },
    "moves": [
      "ter_02",
      "ter_06",
      "ter_11",
      "ter_08"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Ropeling, Knotted climbing-rope gecko whose looped head and tail form R, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"R\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Ropeling (rope-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_033",
      "minLevel": 12
    },
    "poisePips": 2,
    "archetypeTags": [
      "Bulwark",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_blk_03"
  },
  {
    "id": "gk_033",
    "dexNumber": 33,
    "name": "Laddrax",
    "element": "Terra",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "r",
      "q",
      "w",
      "e"
    ],
    "glyph": "R",
    "baseWord": "ladder",
    "description": "Agile rope-ladder monkey-drake leaning into a sturdy R.",
    "evolutionLine": "ropeling_line",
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
      "ter_03",
      "ter_08",
      "ter_11",
      "ter_15"
    ],
    "wildLevelBand": [
      10,
      12
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Laddrax, Agile rope-ladder monkey-drake leaning into a sturdy R, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"R\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Laddrax (ladder-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_blk_04"
  },
  {
    "id": "gk_034",
    "dexNumber": 34,
    "name": "Towerowl",
    "element": "Terra",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "t",
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "T",
    "baseWord": "tower",
    "description": "Lookout watchtower owl with wide wooden eaves forming a crisp T.",
    "evolutionLine": "towerowl_line",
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
      "ter_01",
      "ter_05",
      "ter_11",
      "ter_06"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Towerowl, Lookout watchtower owl with wide wooden eaves forming a crisp T, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"T\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Towerowl (tower-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_035",
      "minLevel": 12
    },
    "poisePips": 2,
    "archetypeTags": [
      "Bulwark",
      "Flowweaver"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_blk_05"
  },
  {
    "id": "gk_035",
    "dexNumber": 35,
    "name": "Treehusk",
    "element": "Terra",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "t",
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "T",
    "baseWord": "treehouse",
    "description": "Cozy canopy treehouse guardian balancing a broad leafy T roof.",
    "evolutionLine": "towerowl_line",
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
      "ter_02",
      "ter_06",
      "ter_11",
      "ter_15"
    ],
    "wildLevelBand": [
      10,
      12
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Treehusk, Cozy canopy treehouse guardian balancing a broad leafy T roof, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"T\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Treehusk (treehouse-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_blk_06"
  },
  {
    "id": "gk_036",
    "dexNumber": 36,
    "name": "Pillowisp",
    "element": "Tide",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "p",
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "P",
    "baseWord": "pillow",
    "description": "Fluffy cloud-pillow puffin with a looped feather-tuft forming P.",
    "evolutionLine": "pillowisp_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 51,
      "atk": 51,
      "def": 53,
      "spd": 46
    },
    "moves": [
      "tid_03",
      "tid_05",
      "tid_12",
      "tid_07"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Pillowisp, Fluffy cloud-pillow puffin with a looped feather-tuft forming P, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"P\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Pillowisp (pillow-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_037",
      "minLevel": 12
    },
    "poisePips": 2,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_del_01"
  },
  {
    "id": "gk_037",
    "dexNumber": 37,
    "name": "Parajelly",
    "element": "Tide",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "p",
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "P",
    "baseWord": "parachute",
    "description": "Drifting canopy parachute-jellyfish whose dome and cord trace P.",
    "evolutionLine": "pillowisp_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 65,
      "atk": 65,
      "def": 65,
      "spd": 60
    },
    "moves": [
      "tid_04",
      "tid_06",
      "tid_11",
      "tid_15"
    ],
    "wildLevelBand": [
      10,
      12
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Parajelly, Drifting canopy parachute-jellyfish whose dome and cord trace P, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"P\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Parajelly (parachute-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 3,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_del_02"
  },
  {
    "id": "gk_038",
    "dexNumber": 38,
    "name": "Yoyozap",
    "element": "Volt",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "y",
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "Y",
    "baseWord": "yoyo",
    "description": "Spinning wooden yoyo-sprite whose twin string-arms shoot upward in a Y.",
    "evolutionLine": "yoyozap_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 49,
      "atk": 65,
      "def": 52,
      "spd": 66
    },
    "moves": [
      "vlt_01",
      "vlt_05",
      "vlt_12",
      "vlt_07"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Yoyozap, Spinning wooden yoyo-sprite whose twin string-arms shoot upward in a Y, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Y\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Yoyozap (yoyo-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_tmp_03"
  },
  {
    "id": "gk_039",
    "dexNumber": 39,
    "name": "Umbrelling",
    "element": "Tide",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "u",
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "U",
    "baseWord": "umbrella",
    "description": "Upside-down rain-umbrella boat critter floating gently like a U.",
    "evolutionLine": "umbrelling_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 59,
      "def": 60,
      "spd": 54
    },
    "moves": [
      "tid_02",
      "tid_05",
      "tid_11",
      "tid_08"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Umbrelling, Upside-down rain-umbrella boat critter floating gently like a U, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"U\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Umbrelling (umbrella-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_del_04"
  },
  {
    "id": "gk_040",
    "dexNumber": 40,
    "name": "Iciclix",
    "element": "Tide",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "i",
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "I",
    "baseWord": "icicle",
    "description": "Shimmering crystal icicle-dragonfly hovering straight as an I.",
    "evolutionLine": "iciclix_solo",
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
      "tid_06",
      "tid_12",
      "tid_07"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Iciclix, Shimmering crystal icicle-dragonfly hovering straight as an I, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"I\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Iciclix (icicle-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_del_05"
  },
  {
    "id": "gk_041",
    "dexNumber": 41,
    "name": "Opalorb",
    "element": "Ember",
    "biome": "CanopyReach",
    "keyboardFocus": [
      "o",
      "q",
      "w",
      "e",
      "r"
    ],
    "glyph": "O",
    "baseWord": "opal",
    "description": "Floating sunlit opal ring-sprite glowing as a perfect O.",
    "evolutionLine": "opalorb_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 67,
      "def": 53,
      "spd": 60
    },
    "moves": [
      "emb_02",
      "emb_07",
      "emb_11",
      "emb_08"
    ],
    "wildLevelBand": [
      7,
      10
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Opalorb, Floating sunlit opal ring-sprite glowing as a perfect O, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"O\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Opalorb (opal-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_ign_06"
  }
];

const NEW_CANOPY_SEEDS: LexidexSeed[] = [
  // === 2B: Sunbough Gliders (vowel teams ea/ee/oa/ou, gk_165..gk_180) ===
  {
    dex: 165,
    name: 'Leafkit',
    element: 'Terra',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'a', 'o', 'u'],
    glyph: 'EA',
    baseWord: 'leaf',
    description: 'Canopy sugar-glider cub sailing between sunboughs on EA-veined leaf wings.',
    silhouette: 'an adorable emerald tree-glider kit with broad sunlit leaf-membranes patterned with \'EA\' veins',
    cry: 'Sweet gliding squirrel-chirp rustling with crisp canopy leaves',
    evolutionLine: 'leafkit_line',
    stage: 1,
    baseStats: { hp: 52, atk: 54, def: 50, spd: 64 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_blk_01',
    moves: ['ter_01', 'ter_06', 'ter_11', 'ter_03'],
    wildLevelBand: [7, 9],
    evolution: { evolvesTo: 'gk_166', minLevel: 15 },
  },
  {
    dex: 166,
    name: 'Leaflynx',
    element: 'Terra',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'a', 'o', 'u'],
    glyph: 'EA',
    baseWord: 'meadow',
    description: 'Graceful treetop lynx with sun-dappled emerald fur and EA leaf-cape ruff.',
    silhouette: 'a lithe emerald-and-gold canopy lynx wearing a feathered leaf mantle embossed with \'EA\' glyphs',
    cry: 'Breezy lynx trill sweeping through sunlit upper treetops',
    evolutionLine: 'leafkit_line',
    stage: 2,
    baseStats: { hp: 68, atk: 74, def: 64, spd: 78 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_03', 'ter_06', 'ter_11', 'ter_08'],
    wildLevelBand: [9, 11],
  },
  {
    dex: 167,
    name: 'Beaklet',
    element: 'Volt',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'a', 'r', 't'],
    glyph: 'EA',
    baseWord: 'beak',
    description: 'Sunny toucan chick tapping rhythmic sparks from its golden EA bill.',
    silhouette: 'a perky canary-gold canopy chick with an oversized glowing toucan beak etched with \'EA\'',
    cry: 'Cheerful toucan clack-chirp sparkling with crisp treble static',
    evolutionLine: 'beaklet_line',
    stage: 1,
    baseStats: { hp: 48, atk: 56, def: 46, spd: 68 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_01',
    moves: ['vlt_01', 'vlt_07', 'vlt_12', 'vlt_02'],
    wildLevelBand: [7, 9],
    evolution: { evolvesTo: 'gk_168', minLevel: 15 },
  },
  {
    dex: 168,
    name: 'Beamhawk',
    element: 'Volt',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'a', 'r', 't'],
    glyph: 'EA',
    baseWord: 'sunbeam',
    description: 'Solar-feathered glider hawk diving on sunbeams shaped like glowing EA arcs.',
    silhouette: 'a regal gold-and-sky hawk with sweeping sunbeam pinions framing a luminous \'EA\' crest',
    cry: 'Piercing joyful hawk shriek trailing a bright electric shimmer',
    evolutionLine: 'beaklet_line',
    stage: 2,
    baseStats: { hp: 64, atk: 78, def: 58, spd: 86 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_04',
    moves: ['vlt_02', 'vlt_07', 'vlt_12', 'vlt_09'],
    wildLevelBand: [9, 11],
  },
  {
    dex: 169,
    name: 'Breezlet',
    element: 'Ember',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'r', 't', 'y'],
    glyph: 'EE',
    baseWord: 'breeze',
    description: 'Warm thermal jay chick riding updrafts on twin orange EE tail streamers.',
    silhouette: 'a breezy apricot-and-gold fledgling jay with twin flame-ribbon tail feathers curving into \'EE\'',
    cry: 'Light airy bird tweet whistling over a warm breeze',
    evolutionLine: 'breezlet_line',
    stage: 1,
    baseStats: { hp: 50, atk: 58, def: 44, spd: 66 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_03', 'emb_07', 'emb_12', 'emb_01'],
    wildLevelBand: [7, 9],
    evolution: { evolvesTo: 'gk_170', minLevel: 15 },
  },
  {
    dex: 170,
    name: 'Gleamjay',
    element: 'Ember',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'r', 't', 'y'],
    glyph: 'EE',
    baseWord: 'gleam',
    description: 'Radiant crested jay whose sunlit saffron plumage flashes double EE flares.',
    silhouette: 'a vibrant amber-crested sun jay spreading gleaming fiery wing-fans stenciled with \'EE\'',
    cry: 'Melodic jay fanfare popping with bright sun-warmed sparks',
    evolutionLine: 'breezlet_line',
    stage: 2,
    baseStats: { hp: 66, atk: 78, def: 58, spd: 80 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_03', 'emb_07', 'emb_12', 'emb_06'],
    wildLevelBand: [9, 11],
  },
  {
    dex: 171,
    name: 'Floatfin',
    element: 'Tide',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['o', 'a', 'u', 'i'],
    glyph: 'OA',
    baseWord: 'float',
    description: 'Mist-swimming sky minnow drifting through dew clouds with OA bubble fins.',
    silhouette: 'a translucent sky-blue cloud minnow with ballooning dew-bubble fins looping into \'OA\'',
    cry: 'Airy water-bubble chime floating softly upward',
    evolutionLine: 'floatfin_line',
    stage: 1,
    baseStats: { hp: 54, atk: 50, def: 50, spd: 62 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_del_01',
    moves: ['tid_03', 'tid_07', 'tid_12', 'tid_01'],
    wildLevelBand: [7, 9],
    evolution: { evolvesTo: 'gk_172', minLevel: 15 },
  },
  {
    dex: 172,
    name: 'Soarkoi',
    element: 'Tide',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['o', 'a', 'u', 'i'],
    glyph: 'OA',
    baseWord: 'soar',
    description: 'Kite-finned sky koi swimming through sunbough mist trailing OA pearl arcs.',
    silhouette: 'a graceful azure-and-ivory wind-koi with billowing sail fins patterned with luminous \'OA\' rings',
    cry: 'Serene harmonic bell-splash soaring on cool mountain air',
    evolutionLine: 'floatfin_line',
    stage: 2,
    baseStats: { hp: 72, atk: 68, def: 66, spd: 74 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_del_05',
    moves: ['tid_04', 'tid_07', 'tid_12', 'tid_06'],
    wildLevelBand: [9, 11],
  },
  {
    dex: 173,
    name: 'Oakling',
    element: 'Terra',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['o', 'a', 'e', 'u'],
    glyph: 'OA',
    baseWord: 'oak',
    description: 'Acorn-capped tree sprite sprouting tidy OA branches from its cap.',
    silhouette: 'a sturdy little acorn-capped canopy sprite with mossy boots and twin twig ears shaping \'OA\'',
    cry: 'Hollow wooden knock followed by a cheerful sprout squeak',
    evolutionLine: 'oakling_line',
    stage: 1,
    baseStats: { hp: 58, atk: 52, def: 60, spd: 46 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_blk_03',
    moves: ['ter_03', 'ter_06', 'ter_11', 'ter_01'],
    wildLevelBand: [7, 9],
    evolution: { evolvesTo: 'gk_174', minLevel: 16 },
  },
  {
    dex: 174,
    name: 'Oakstag',
    element: 'Terra',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['o', 'a', 'e', 'u'],
    glyph: 'OA',
    baseWord: 'acorn',
    description: 'Ancient sunbough hart wearing a grand oak-ring crown etched with OA.',
    silhouette: 'a stately canopy oak-stag with mossy bark armor and sweeping acorn-bearing antlers curving into \'OA\'',
    cry: 'Deep forest stag call resonating like a wooden cello',
    evolutionLine: 'oakling_line',
    stage: 2,
    baseStats: { hp: 78, atk: 72, def: 78, spd: 60 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_04',
    moves: ['ter_03', 'ter_08', 'ter_11', 'ter_06'],
    wildLevelBand: [9, 11],
  },
  {
    dex: 175,
    name: 'Cloudpip',
    element: 'Gloom',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['o', 'u', 'e', 'i'],
    glyph: 'OU',
    baseWord: 'cloud',
    description: 'Fluffy dusk-cloud owlet floating on purple OU vapor cushions.',
    silhouette: 'a round lavender twilight-cloud puffling with twinkling eyes and curled mist wings forming \'OU\'',
    cry: 'Soft pillowy owlet coo fading into a gentle cloud whoosh',
    evolutionLine: 'cloudpip_line',
    stage: 1,
    baseStats: { hp: 54, atk: 54, def: 52, spd: 58 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_twi_02',
    moves: ['glm_01', 'glm_06', 'glm_12', 'glm_02'],
    wildLevelBand: [7, 9],
    evolution: { evolvesTo: 'gk_176', minLevel: 15 },
  },
  {
    dex: 176,
    name: 'Boughowl',
    element: 'Gloom',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['o', 'u', 'e', 'i'],
    glyph: 'OU',
    baseWord: 'bough',
    description: 'Perch-guarding star-bough owl gliding silently with OU crescent plumage.',
    silhouette: 'a stately violet-plumed canopy owl perched on a mist branch with glowing crescent wings framing \'OU\'',
    cry: 'Mellow moonlit owl hoot drifting softly through high boughs',
    evolutionLine: 'cloudpip_line',
    stage: 2,
    baseStats: { hp: 72, atk: 74, def: 66, spd: 70 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_02', 'glm_06', 'glm_12', 'glm_07'],
    wildLevelBand: [9, 11],
  },
  {
    dex: 177,
    name: 'Peachfox',
    element: 'Ember',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'a', 'p', 'o'],
    glyph: 'EA',
    baseWord: 'peach',
    description: 'Sun-ripened treetop fox carrying an amber EA peach-lantern tail.',
    silhouette: 'a rosy-orange sun-peach fox with leafy ears and a glowing lantern tail curved into \'EA\'',
    cry: 'Sweet playful fox chirp popping with warm orchard sparkle',
    evolutionLine: 'peachfox_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 60, atk: 66, def: 54, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_ign_03',
    moves: ['emb_03', 'emb_07', 'emb_12', 'uni_02'],
    wildLevelBand: [8, 11],
  },
  {
    dex: 178,
    name: 'Reedheron',
    element: 'Tide',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['e', 'r', 'i', 'o'],
    glyph: 'EE',
    baseWord: 'reed',
    description: 'Long-legged mist heron balancing on canopy ponds with EE plume feathers.',
    silhouette: 'a slender cerulean canopy heron with trailing aqua head-plumes shaped into twin \'EE\' curves',
    cry: 'Graceful watery reed-whistle ending in a gentle splash',
    evolutionLine: 'reedheron_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 64, atk: 64, def: 60, spd: 70 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_del_03',
    moves: ['tid_03', 'tid_07', 'tid_12', 'tid_04'],
    wildLevelBand: [8, 11],
  },
  {
    dex: 179,
    name: 'Scoutwren',
    element: 'Volt',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['o', 'u', 'w', 'r'],
    glyph: 'OU',
    baseWord: 'scout',
    description: 'Zippy canopy messenger wren wearing leather goggles marked with OU.',
    silhouette: 'a lively golden scout wren wearing aviator goggles and a lightning satchel stamped with \'OU\'',
    cry: 'Quick staccato wren whistle snapping with crisp sky static',
    evolutionLine: 'scoutwren_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 54, atk: 66, def: 50, spd: 84 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_02',
    moves: ['vlt_01', 'vlt_07', 'vlt_12', 'uni_02'],
    wildLevelBand: [8, 11],
  },
  {
    dex: 180,
    name: 'Coatimist',
    element: 'Gloom',
    biome: 'CanopyReach',
    subRoute: '2B',
    keyboardFocus: ['o', 'a', 'i', 'e'],
    glyph: 'OA',
    baseWord: 'coat',
    description: 'Ring-tailed twilight coati balancing along cloud-branches with OA star rings.',
    silhouette: 'a curious violet-ringed canopy coati holding a starry mist scarf curled into an \'OA\' pattern',
    cry: 'Curious chirping coati chitter echoed by twinkling dusk bells',
    evolutionLine: 'coatimist_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 62, atk: 64, def: 58, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_twi_01',
    moves: ['glm_01', 'glm_06', 'glm_12', 'uni_04'],
    wildLevelBand: [8, 11],
  },

  // === 2C: Cloudvine Spires (blends tr/pr/pl/tw/qu, gk_181..gk_196) ===
  {
    dex: 181,
    name: 'Twiglet',
    element: 'Terra',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['t', 'w', 'r', 'p'],
    glyph: 'TW',
    baseWord: 'twig',
    description: 'Twisted vine-sprout gecko weaving sky-bridges in sturdy TW loops.',
    silhouette: 'a spry mossy cloudvine gecko with curled sprout horns and a braided twig tail spelling \'TW\'',
    cry: 'Crisp snapping twig chirp rustling with climbing vines',
    evolutionLine: 'twiglet_line',
    stage: 1,
    baseStats: { hp: 54, atk: 54, def: 56, spd: 58 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_blk_02',
    moves: ['ter_03', 'ter_06', 'ter_11', 'ter_02'],
    wildLevelBand: [8, 10],
    evolution: { evolvesTo: 'gk_182', minLevel: 16 },
  },
  {
    dex: 182,
    name: 'Twinehart',
    element: 'Terra',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['t', 'w', 'r', 'p'],
    glyph: 'TW',
    baseWord: 'twine',
    description: 'Spire-striding vine antelope whose braided emerald antlers twist into TW.',
    silhouette: 'a graceful cloudvine antelope clad in woven leaf-rope armor with twisted antlers forming \'TW\'',
    cry: 'Resonant woodwind antelope call snapping like taut vine rope',
    evolutionLine: 'twiglet_line',
    stage: 2,
    baseStats: { hp: 74, atk: 74, def: 72, spd: 72 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_03', 'ter_08', 'ter_11', 'ter_06'],
    wildLevelBand: [10, 12],
  },
  {
    dex: 183,
    name: 'Trailkit',
    element: 'Volt',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['t', 'r', 'q', 'u'],
    glyph: 'TR',
    baseWord: 'trail',
    description: 'Cloud-dashing kestrel chick tracing crisp TR lightning streaks across spires.',
    silhouette: 'an energetic golden kestrel chick with wind-scarf feathers and glowing wingtips flashing \'TR\'',
    cry: 'Snappy high-altitude kestrel chirp zipping with static',
    evolutionLine: 'trailkit_line',
    stage: 1,
    baseStats: { hp: 50, atk: 58, def: 46, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_03',
    moves: ['vlt_01', 'vlt_07', 'vlt_12', 'vlt_02'],
    wildLevelBand: [8, 10],
    evolution: { evolvesTo: 'gk_184', minLevel: 16 },
  },
  {
    dex: 184,
    name: 'Treetalon',
    element: 'Volt',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['t', 'r', 'q', 'u'],
    glyph: 'TR',
    baseWord: 'treetop',
    description: 'Storm-crested spire falcon riding thunderheads with crackling TR talons.',
    silhouette: 'a commanding gold-and-azure spire falcon with lightning tail-forks and brass talons framed in \'TR\'',
    cry: 'Sharp triumphant falcon cry rolling with crisp sky thunder',
    evolutionLine: 'trailkit_line',
    stage: 2,
    baseStats: { hp: 68, atk: 82, def: 60, spd: 88 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_02', 'vlt_07', 'vlt_12', 'vlt_09'],
    wildLevelBand: [10, 12],
  },
  {
    dex: 185,
    name: 'Prismoth',
    element: 'Ember',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['p', 'r', 'l', 't'],
    glyph: 'PR',
    baseWord: 'prism',
    description: 'Sun-crystal spire moth scattering fiery rainbow PR glints from its wings.',
    silhouette: 'a glowing coral-orange crystal moth with prism-faceted wings marked with bright \'PR\' chevrons',
    cry: 'Shimmering prism-wing chime ending in a warm ember trill',
    evolutionLine: 'prismoth_line',
    stage: 1,
    baseStats: { hp: 50, atk: 60, def: 48, spd: 64 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_03', 'emb_07', 'emb_12', 'emb_01'],
    wildLevelBand: [8, 10],
    evolution: { evolvesTo: 'gk_186', minLevel: 16 },
  },
  {
    dex: 186,
    name: 'Prancefox',
    element: 'Ember',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['p', 'r', 'l', 't'],
    glyph: 'PR',
    baseWord: 'prance',
    description: 'Acrobatic cloud-dancing solar fox leaping spire ropes in PR flame arcs.',
    silhouette: 'a radiant crimson-gold cloud fox wearing sun-prism anklets with a swirling flame ruff etched with \'PR\'',
    cry: 'Lively rhythmic fox bark crackling with sunlit prism sparks',
    evolutionLine: 'prismoth_line',
    stage: 2,
    baseStats: { hp: 68, atk: 80, def: 60, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_03', 'emb_07', 'emb_12', 'emb_06'],
    wildLevelBand: [10, 12],
  },
  {
    dex: 187,
    name: 'Plumepip',
    element: 'Tide',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['p', 'l', 'r', 'w'],
    glyph: 'PL',
    baseWord: 'plume',
    description: 'Dew-feathered cloud puffin bobbing atop spire mist with a PL head plume.',
    silhouette: 'a cheerful sky-blue cloud puffin with fluffy rain-plume cheeks and a crest feather shaped like \'PL\'',
    cry: 'Bubbly puffin peep splashing with light misty drizzle',
    evolutionLine: 'plumepip_line',
    stage: 1,
    baseStats: { hp: 54, atk: 54, def: 52, spd: 60 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_del_02',
    moves: ['tid_03', 'tid_07', 'tid_12', 'tid_04'],
    wildLevelBand: [8, 10],
    evolution: { evolvesTo: 'gk_188', minLevel: 16 },
  },
  {
    dex: 188,
    name: 'Plumehawk',
    element: 'Tide',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['p', 'l', 'r', 'w'],
    glyph: 'PL',
    baseWord: 'splash',
    description: 'Mist-crested osprey swooping between cloudvine waterfalls with PL wing plumes.',
    silhouette: 'a majestic cerulean cloud-osprey with streaming rain-plume wings stenciled with silver \'PL\' motifs',
    cry: 'Sweeping osprey whistle echoing through misty spire cascades',
    evolutionLine: 'plumepip_line',
    stage: 2,
    baseStats: { hp: 72, atk: 76, def: 66, spd: 78 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_del_05',
    moves: ['tid_04', 'tid_07', 'tid_12', 'tid_06'],
    wildLevelBand: [10, 12],
  },
  {
    dex: 189,
    name: 'Quailimp',
    element: 'Gloom',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['q', 'u', 't', 'w'],
    glyph: 'QU',
    baseWord: 'quail',
    description: 'Dusk-plumed spire quail sporting a bouncy purple QU teardrop crest.',
    silhouette: 'a plump twilight-violet mountain quail with a bobbing curled forehead plume forming \'QU\'',
    cry: 'Soft melodic quail three-note call chiming at dusk',
    evolutionLine: 'quailimp_line',
    stage: 1,
    baseStats: { hp: 52, atk: 56, def: 52, spd: 62 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_twi_01',
    moves: ['glm_01', 'glm_06', 'glm_12', 'glm_02'],
    wildLevelBand: [8, 10],
    evolution: { evolvesTo: 'gk_190', minLevel: 16 },
  },
  {
    dex: 190,
    name: 'Quietowl',
    element: 'Gloom',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['q', 'u', 't', 'w'],
    glyph: 'QU',
    baseWord: 'quiet',
    description: 'Silent star-spire owl drifting through cloud shadows with QU rune feathers.',
    silhouette: 'a serene deep-indigo great owl with starlight collar feathers wrapping a glowing \'QU\' emblem',
    cry: 'Velvety hushed owl hoot ringing like a distant glass bell',
    evolutionLine: 'quailimp_line',
    stage: 2,
    baseStats: { hp: 72, atk: 78, def: 66, spd: 74 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_02', 'glm_06', 'glm_12', 'glm_07'],
    wildLevelBand: [10, 12],
  },
  {
    dex: 191,
    name: 'Twirlbug',
    element: 'Volt',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['t', 'w', 'q', 'u'],
    glyph: 'TW',
    baseWord: 'twirl',
    description: 'Helicopter-winged sky beetle spinning glowing TW golden halos.',
    silhouette: 'a cheery brass-yellow whirligig sky beetle with propeller wing-blades spinning a glowing \'TW\' trail',
    cry: 'Playful whirring rotor-buzz popping into a bright spark chime',
    evolutionLine: 'twirlbug_line',
    stage: 1,
    baseStats: { hp: 50, atk: 58, def: 48, spd: 70 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_02',
    moves: ['vlt_01', 'vlt_07', 'vlt_12', 'vlt_05'],
    wildLevelBand: [8, 10],
    evolution: { evolvesTo: 'gk_192', minLevel: 16 },
  },
  {
    dex: 192,
    name: 'Quilldrake',
    element: 'Volt',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['q', 'u', 't', 'w'],
    glyph: 'QU',
    baseWord: 'quill',
    description: 'Feather-winged spire dragonet writing lightning arcs with its QU tail-quill.',
    silhouette: 'a sleek gold-and-teal feathered wind-drake with a luminous fountain-quill tail curving into \'QU\'',
    cry: 'Crisp electric drake chirp scratching like a lightning quill',
    evolutionLine: 'twirlbug_line',
    stage: 2,
    baseStats: { hp: 70, atk: 80, def: 62, spd: 84 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_flw_03',
    moves: ['vlt_02', 'vlt_07', 'vlt_12', 'vlt_09'],
    wildLevelBand: [10, 12],
  },
  {
    dex: 193,
    name: 'Plumsloth',
    element: 'Terra',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['p', 'l', 't', 'r'],
    glyph: 'PL',
    baseWord: 'plum',
    description: 'Easygoing cloudvine sloth snacking on purple canopy plums marked PL.',
    silhouette: 'a cozy mossy-brown tree sloth hanging from a sky vine beside glowing plum berries shaped like \'PL\'',
    cry: 'Relaxed cheerful sloth yawn rustling through soft canopy vines',
    evolutionLine: 'plumsloth_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 72, atk: 60, def: 70, spd: 46 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_02',
    moves: ['ter_03', 'ter_06', 'ter_11', 'uni_04'],
    wildLevelBand: [9, 12],
  },
  {
    dex: 194,
    name: 'Trotfawn',
    element: 'Ember',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['t', 'r', 'p', 'r'],
    glyph: 'TR',
    baseWord: 'trot',
    description: 'Spire-bounding ember fawn kicking warm TR spark trails across rope bridges.',
    silhouette: 'a sprightly amber-coated sky fawn with glowing flame hooves and budding antlers tracing \'TR\'',
    cry: 'Bouncy hooves clatter paired with a cheerful warm fawn chirp',
    evolutionLine: 'trotfawn_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 62, atk: 68, def: 56, spd: 76 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_ign_01',
    moves: ['emb_03', 'emb_07', 'emb_12', 'uni_07'],
    wildLevelBand: [9, 12],
  },
  {
    dex: 195,
    name: 'Prowlseal',
    element: 'Tide',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['p', 'r', 'w', 'l'],
    glyph: 'PR',
    baseWord: 'prowl',
    description: 'Cloud-surfing sky seal balancing raindrop spheres patterned with PR.',
    silhouette: 'a playful aqua cloud-seal with fluttering ribbon flippers and a floating water ring etched with \'PR\'',
    cry: 'Playful aquatic seal bark splashing with bright mist chimes',
    evolutionLine: 'prowlseal_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 68, atk: 66, def: 64, spd: 66 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_del_04',
    moves: ['tid_03', 'tid_07', 'tid_12', 'tid_04'],
    wildLevelBand: [9, 12],
  },
  {
    dex: 196,
    name: 'Quirkbat',
    element: 'Gloom',
    biome: 'CanopyReach',
    subRoute: '2C',
    keyboardFocus: ['q', 'u', 'r', 'k'],
    glyph: 'QU',
    baseWord: 'quirk',
    description: 'Upside-down twilight fruit-bat grinning under a luminous QU ear-crest.',
    silhouette: 'a playful violet spire fruit-bat with big star-lined ears and curled wing hooks shaping \'QU\'',
    cry: 'Quirky squeaky bat chirp bouncing with a playful echo',
    evolutionLine: 'quirkbat_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 60, atk: 70, def: 54, spd: 78 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_twi_03',
    moves: ['glm_01', 'glm_06', 'glm_12', 'uni_02'],
    wildLevelBand: [9, 12],
  },
];

export const CANOPY_MONSTERS: MonsterDefinition[] = [
  ...enrichLegacySubRoute(LEGACY_CANOPY_RAW, '2A'),
  ...NEW_CANOPY_SEEDS.map(buildMonster),
];
