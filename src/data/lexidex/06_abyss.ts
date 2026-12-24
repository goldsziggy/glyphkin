import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, enrichLegacySubRoute, type LexidexSeed } from './shared.ts';

const LEGACY_ABYSS_RAW: MonsterDefinition[] = [
  {
    "id": "gk_090",
    "dexNumber": 90,
    "name": "Bubblix",
    "element": "Tide",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "b",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "B",
    "baseWord": "bubble",
    "description": "Twin-stacked iridescent soap-bubble jellyfish forming B.",
    "evolutionLine": "bubblix_line",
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
      "tid_09",
      "tid_14",
      "tid_09"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Bubblix, Twin-stacked iridescent soap-bubble jellyfish forming B, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"B\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Bubblix (bubble-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_091",
      "minLevel": 25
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
    "id": "gk_091",
    "dexNumber": 91,
    "name": "Whirlwyrm",
    "element": "Tide",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "w",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "W",
    "baseWord": "whirlpool",
    "description": "Swirling abyssal vortex-eel weaving a glowing W crest.",
    "evolutionLine": "bubblix_line",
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
      "tid_10",
      "tid_13",
      "tid_15"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Whirlwyrm, Swirling abyssal vortex-eel weaving a glowing W crest, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"W\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Whirlwyrm (whirlpool-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_092",
    "dexNumber": 92,
    "name": "Trophimp",
    "element": "Volt",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "t",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "T",
    "baseWord": "trophy",
    "description": "Gleaming two-handled golden trophy-imp shaped like T.",
    "evolutionLine": "trophimp_line",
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
      "vlt_04",
      "vlt_09",
      "vlt_14",
      "vlt_09"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Trophimp, Gleaming two-handled golden trophy-imp shaped like T, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"T\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Trophimp (trophy-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_093",
      "minLevel": 25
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
    "id": "gk_093",
    "dexNumber": 93,
    "name": "Phoenox",
    "element": "Volt",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "p",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "P / X",
    "baseWord": "phoenix",
    "description": "Electric ink-phoenix whose crossed tail-feathers flare into X.",
    "evolutionLine": "trophimp_line",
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
      "vlt_04",
      "vlt_10",
      "vlt_13",
      "vlt_15"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Phoenox, Electric ink-phoenix whose crossed tail-feathers flare into X, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"P / X\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Phoenox (phoenix-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_094",
    "dexNumber": 94,
    "name": "Shadeling",
    "element": "Gloom",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "s",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "S",
    "baseWord": "shadow",
    "description": "Playful silhouetted sock-puppet wisp twisting into S.",
    "evolutionLine": "shadeling_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 45,
      "atk": 57,
      "def": 48,
      "spd": 52
    },
    "moves": [
      "glm_04",
      "glm_09",
      "glm_14",
      "glm_10"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Shadeling, Playful silhouetted sock-puppet wisp twisting into S, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"S\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Shadeling (shadow-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_095",
      "minLevel": 25
    },
    "poisePips": 2,
    "archetypeTags": [
      "Twilight",
      "Flowweaver"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_twi_05"
  },
  {
    "id": "gk_095",
    "dexNumber": 95,
    "name": "Phantomor",
    "element": "Gloom",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "p",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "P",
    "baseWord": "phantom",
    "description": "Hooded lantern-specter curving like a glowing gothic P.",
    "evolutionLine": "shadeling_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 71,
      "def": 60,
      "spd": 66
    },
    "moves": [
      "glm_04",
      "glm_08",
      "glm_14",
      "glm_15"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Phantomor, Hooded lantern-specter curving like a glowing gothic P, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"P\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Phantomor (phantom-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "Mender"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_twi_06"
  },
  {
    "id": "gk_096",
    "dexNumber": 96,
    "name": "Compashell",
    "element": "Tide",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "c",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "C",
    "baseWord": "compass",
    "description": "Floating brass pocket-compass turtle ringed by an open C.",
    "evolutionLine": "compashell_line",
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
      "tid_09",
      "tid_14",
      "tid_09"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Compashell, Floating brass pocket-compass turtle ringed by an open C, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"C\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Compashell (compass-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_097",
      "minLevel": 25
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
    "id": "gk_097",
    "dexNumber": 97,
    "name": "Telescor",
    "element": "Tide",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "t",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "T",
    "baseWord": "telescope",
    "description": "Star-gazing brass telescope-heron balanced on a tripod T.",
    "evolutionLine": "compashell_line",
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
      "tid_10",
      "tid_13",
      "tid_15"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Telescor, Star-gazing brass telescope-heron balanced on a tripod T, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"T\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Telescor (telescope-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_098",
    "dexNumber": 98,
    "name": "Puzzling",
    "element": "Volt",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "z",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "Z",
    "baseWord": "puzzle",
    "description": "Interlocking neon jigsaw-sprite snapping together in a Z.",
    "evolutionLine": "puzzling_line",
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
      "vlt_04",
      "vlt_09",
      "vlt_14",
      "vlt_09"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Puzzling, Interlocking neon jigsaw-sprite snapping together in a Z, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Z\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Puzzling (puzzle-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_099",
      "minLevel": 25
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
    "id": "gk_099",
    "dexNumber": 99,
    "name": "Labyrox",
    "element": "Volt",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "l",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "L",
    "baseWord": "labyrinth",
    "description": "Glowing maze-cube golem framed by a sharp right-angled L.",
    "evolutionLine": "puzzling_line",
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
      "vlt_04",
      "vlt_10",
      "vlt_13",
      "vlt_15"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Labyrox, Glowing maze-cube golem framed by a sharp right-angled L, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"L\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Labyrox (labyrinth-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_100",
    "dexNumber": 100,
    "name": "Crayimp",
    "element": "Ember",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "c",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "C",
    "baseWord": "crayon",
    "description": "Wax crayon-imp wearing a paper wrapper curled into C.",
    "evolutionLine": "crayimp_line",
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
      "emb_04",
      "emb_09",
      "emb_14",
      "emb_09"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Crayimp, Wax crayon-imp wearing a paper wrapper curled into C, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"C\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Crayimp (crayon-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_101",
      "minLevel": 25
    },
    "poisePips": 2,
    "archetypeTags": [
      "Ignite",
      "Flowweaver"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_ign_05"
  },
  {
    "id": "gk_101",
    "dexNumber": 101,
    "name": "Brushfox",
    "element": "Ember",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "p",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "P",
    "baseWord": "paintbrush",
    "description": "Fiery artist brush-fox sweeping a glowing P-arc of color.",
    "evolutionLine": "crayimp_line",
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
      "emb_04",
      "emb_10",
      "emb_13",
      "emb_15"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Brushfox, Fiery artist brush-fox sweeping a glowing P-arc of color, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"P\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Brushfox (paintbrush-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_ign_06"
  },
  {
    "id": "gk_102",
    "dexNumber": 102,
    "name": "Xylophin",
    "element": "Volt",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "x",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "X",
    "baseWord": "xylophone",
    "description": "Rainbow musical xylophone-mallet dolphin crossed into an X.",
    "evolutionLine": "xylophin_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 49,
      "atk": 65,
      "def": 49,
      "spd": 66
    },
    "moves": [
      "vlt_04",
      "vlt_09",
      "vlt_14",
      "vlt_09"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Xylophin, Rainbow musical xylophone-mallet dolphin crossed into an X, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"X\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Xylophin (xylophone-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_tmp_01"
  },
  {
    "id": "gk_103",
    "dexNumber": 103,
    "name": "Anchorab",
    "element": "Terra",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "A",
    "baseWord": "anchor",
    "description": "Heavy deep-sea iron anchor-crab shaped like an inverted A.",
    "evolutionLine": "anchorab_solo",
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
      "ter_03",
      "ter_10",
      "ter_14",
      "ter_10"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Anchorab, Heavy deep-sea iron anchor-crab shaped like an inverted A, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"A\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Anchorab (anchor-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_blk_02"
  },
  {
    "id": "gk_104",
    "dexNumber": 104,
    "name": "Hourwisp",
    "element": "Gloom",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "8",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "8 / Infinity",
    "baseWord": "hourglass",
    "description": "Starry sand-filled hourglass-wisp floating in a glowing 8.",
    "evolutionLine": "hourwisp_solo",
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
      "glm_14",
      "glm_09"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Hourwisp, Starry sand-filled hourglass-wisp floating in a glowing 8, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"8 / Infinity\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Hourwisp (hourglass-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_105",
    "dexNumber": 105,
    "name": "Volcanix",
    "element": "Ember",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "v",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "V",
    "baseWord": "volcano",
    "description": "Deep-sea thermal-vent volcano-crab with a glowing V caldera.",
    "evolutionLine": "volcanix_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 67,
      "def": 50,
      "spd": 60
    },
    "moves": [
      "emb_04",
      "emb_10",
      "emb_13",
      "emb_10"
    ],
    "wildLevelBand": [
      23,
      27
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Volcanix, Deep-sea thermal-vent volcano-crab with a glowing V caldera, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"V\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Volcanix (volcano-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_ign_04"
  }
];

const NEW_ABYSS_SEEDS: LexidexSeed[] = [
  // === 6B: Mirror-Tide Depths (palindromes, gk_293..gk_308) ===
  {
    dex: 293,
    name: 'Kayakub',
    element: 'Tide',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['k', 'a', 'y', 'r'],
    glyph: 'K↔K',
    baseWord: 'kayak',
    description: 'Double-ended ink-sea otter paddling symmetrically with K↔K twin oars.',
    silhouette: 'a sleek turquoise mirror-sea otter riding a symmetrical boat shell etched with \'K↔K\'',
    cry: 'Symmetrical double-paddle splash echoing forward and backward',
    evolutionLine: 'kayakub_line',
    stage: 1,
    baseStats: { hp: 72, atk: 74, def: 72, spd: 78 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_del_03',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_15'],
    wildLevelBand: [23, 25],
    evolution: { evolvesTo: 'gk_294', minLevel: 28 },
  },
  {
    dex: 294,
    name: 'Kayakoi',
    element: 'Tide',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['k', 'a', 'y', 'r'],
    glyph: 'K↔K',
    baseWord: 'kayak',
    description: 'Mirror-scaled abyssal koi whose twin head-and-tail crests reflect K↔K.',
    silhouette: 'a radiant sapphire-and-silver mirror koi with symmetrical twin ribbon fins inscribed \'K↔K\'',
    cry: 'Pure palindrome water-harp chime echoing cleanly in reverse',
    evolutionLine: 'kayakub_line',
    stage: 2,
    baseStats: { hp: 88, atk: 88, def: 84, spd: 86 },
    poisePips: 4,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 3,
    pristineTrait: 'tr_del_06',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_16'],
    wildLevelBand: [25, 28],
  },
  {
    dex: 295,
    name: 'Radarpup',
    element: 'Volt',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['r', 'a', 'd', 'o'],
    glyph: 'R↔R',
    baseWord: 'radar',
    description: 'Echo-dish star pup bouncing golden R↔R sonar rings across ink pools.',
    silhouette: 'an alert golden star-hound pup with symmetrical dish ears pulsing glowing \'R↔R\' rings',
    cry: 'Crisp sonar ping-pong chirp bouncing identically back',
    evolutionLine: 'radarpup_line',
    stage: 1,
    baseStats: { hp: 68, atk: 78, def: 66, spd: 86 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_03',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_15'],
    wildLevelBand: [23, 25],
    evolution: { evolvesTo: 'gk_296', minLevel: 28 },
  },
  {
    dex: 296,
    name: 'Rotorwing',
    element: 'Volt',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['r', 'o', 't', 'a'],
    glyph: 'R↔R',
    baseWord: 'rotor',
    description: 'Symmetrical lightning dragonfly spinning twin golden R↔R mirror turbines.',
    silhouette: 'a regal gold-and-cyan mirror dragonfly with balanced twin rotor wings stenciled \'R↔R\'',
    cry: 'Symmetrical electric turbine chime ascending then descending',
    evolutionLine: 'radarpup_line',
    stage: 2,
    baseStats: { hp: 82, atk: 92, def: 76, spd: 92 },
    poisePips: 4,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 3,
    pristineTrait: 'tr_tmp_06',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_16'],
    wildLevelBand: [25, 28],
  },
  {
    dex: 297,
    name: 'Levelite',
    element: 'Terra',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['l', 'e', 'v', 'c'],
    glyph: 'L↔L',
    baseWord: 'level',
    description: 'Spirit-level crystal tortoise balancing an emerald L↔L prism bubble.',
    silhouette: 'a balanced jade-and-stone mirror tortoise wearing a glowing horizontal level tube marked \'L↔L\'',
    cry: 'Steady crystalline chime settling smoothly in dead center',
    evolutionLine: 'levelite_line',
    stage: 1,
    baseStats: { hp: 78, atk: 72, def: 82, spd: 62 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_blk_04',
    moves: ['ter_04', 'ter_09', 'ter_14', 'ter_15'],
    wildLevelBand: [23, 25],
    evolution: { evolvesTo: 'gk_298', minLevel: 28 },
  },
  {
    dex: 298,
    name: 'Civicrox',
    element: 'Terra',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['c', 'i', 'v', 'l'],
    glyph: 'C↔C',
    baseWord: 'civic',
    description: 'Twin-arched marble citadel guardian reflecting emerald pillars in C↔C.',
    silhouette: 'a monumental jade-and-marble mirror sphinx with symmetrical arched shields engraved \'C↔C\'',
    cry: 'Deep symmetrical marble bell tone resonating through stone halls',
    evolutionLine: 'levelite_line',
    stage: 2,
    baseStats: { hp: 92, atk: 88, def: 92, spd: 66 },
    poisePips: 4,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 3,
    pristineTrait: 'tr_blk_06',
    moves: ['ter_04', 'ter_10', 'ter_14', 'ter_16'],
    wildLevelBand: [25, 28],
  },
  {
    dex: 299,
    name: 'Noonkit',
    element: 'Ember',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['n', 'o', 's', 'l'],
    glyph: 'N↔N',
    baseWord: 'noon',
    description: 'Sun-mirrored amber fennec casting twin bright N↔N flames at high noon.',
    silhouette: 'a glowing marigold mirror fennec with symmetrical sunburst ears framing a bright \'N↔N\'',
    cry: 'Bright mirrored sun-fox chirp chiming twice in symmetry',
    evolutionLine: 'noonkit_line',
    stage: 1,
    baseStats: { hp: 70, atk: 80, def: 68, spd: 80 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_ign_03',
    moves: ['emb_04', 'emb_09', 'emb_14', 'emb_15'],
    wildLevelBand: [23, 25],
    evolution: { evolvesTo: 'gk_300', minLevel: 28 },
  },
  {
    dex: 300,
    name: 'Solosfox',
    element: 'Ember',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['s', 'o', 'l', 'n'],
    glyph: 'S↔S',
    baseWord: 'solos',
    description: 'Twin-tailed solar kitsune reflecting radiant crimson flames across S↔S.',
    silhouette: 'a dazzling twin-tailed scarlet mirror fox whose mirrored flame ribbons arch into \'S↔S\'',
    cry: 'Radiant mirrored solar-fox chorus crackling in glowing stereo',
    evolutionLine: 'noonkit_line',
    stage: 2,
    baseStats: { hp: 86, atk: 92, def: 78, spd: 88 },
    poisePips: 4,
    archetypeTags: ['Ignite', 'PoiseBreaker'],
    draftCost: 3,
    pristineTrait: 'tr_ign_06',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_16'],
    wildLevelBand: [25, 28],
  },
  {
    dex: 301,
    name: 'Tenetimp',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['t', 'e', 'n', 'm'],
    glyph: 'T↔T',
    baseWord: 'tenet',
    description: 'Glass-masked abyssal jester reflecting violet riddles inside a T↔T frame.',
    silhouette: 'a whimsical amethyst mirror-sprite wearing a symmetrical silver glass mask etched \'T↔T\'',
    cry: 'Reversible glass-harp giggle chiming forward and backward',
    evolutionLine: 'tenetimp_line',
    stage: 1,
    baseStats: { hp: 70, atk: 80, def: 70, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_04', 'glm_09', 'glm_13', 'glm_15'],
    wildLevelBand: [23, 25],
    evolution: { evolvesTo: 'gk_302', minLevel: 28 },
  },
  {
    dex: 302,
    name: 'Mirrormoth',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['m', 'a', 'd', 't'],
    glyph: 'M↔M',
    baseWord: 'madam',
    description: 'Silver-glass abyssal emperor moth whose mirrored wings shimmer with M↔M.',
    silhouette: 'a breathtaking indigo-and-silver mirror moth with identical glass-pane wings etched \'M↔M\'',
    cry: 'Ethereal mirrored crystal-chime hum echoing through ink pools',
    evolutionLine: 'tenetimp_line',
    stage: 2,
    baseStats: { hp: 86, atk: 92, def: 82, spd: 86 },
    poisePips: 4,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 3,
    pristineTrait: 'tr_twi_06',
    moves: ['glm_04', 'glm_10', 'glm_14', 'glm_16'],
    wildLevelBand: [25, 28],
  },
  {
    dex: 303,
    name: 'Referay',
    element: 'Tide',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['r', 'e', 'f', 's'],
    glyph: 'R↔R',
    baseWord: 'refer',
    description: 'Reflective ink-sea manta gliding through mirror waves with R↔R markings.',
    silhouette: 'a graceful cerulean mirror-manta ray with symmetrical silvery wingtips marked \'R↔R\'',
    cry: 'Liquid crystalline manta glide singing in mirrored harmonics',
    evolutionLine: 'referay_line',
    stage: 1,
    baseStats: { hp: 74, atk: 76, def: 74, spd: 80 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_del_04',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_15'],
    wildLevelBand: [23, 25],
    evolution: { evolvesTo: 'gk_304', minLevel: 28 },
  },
  {
    dex: 304,
    name: 'Palindrake',
    element: 'Tide',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['p', 's', 't', 'a'],
    glyph: 'P↔P',
    baseWord: 'stats',
    description: 'Twin-crested glass-tide sea dragon reflecting its own silhouette in P↔P.',
    silhouette: 'a noble sapphire mirror-sea dragon with matching forehead and tail crests glowing \'P↔P\'',
    cry: 'Majestic mirrored sea-dragon song resonating across dark water',
    evolutionLine: 'referay_line',
    stage: 2,
    baseStats: { hp: 90, atk: 90, def: 84, spd: 84 },
    poisePips: 4,
    archetypeTags: ['Deluge', 'PoiseBreaker'],
    draftCost: 3,
    pristineTrait: 'tr_del_06',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_16'],
    wildLevelBand: [25, 28],
  },
  {
    dex: 305,
    name: 'Reddercat',
    element: 'Ember',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['r', 'e', 'd', 's'],
    glyph: 'R↔R',
    baseWord: 'redder',
    description: 'Crimson mirror-panther curling its twin fiery whiskers into R↔R.',
    silhouette: 'a sleek scarlet mirror-cat sitting beside its glowing reflection framed by \'R↔R\'',
    cry: 'Warm mirrored panther purr snapping with crisp crimson sparks',
    evolutionLine: 'reddercat_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 78, atk: 88, def: 74, spd: 86 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_04', 'emb_09', 'emb_14', 'uni_08'],
    wildLevelBand: [24, 28],
  },
  {
    dex: 306,
    name: 'Statsbee',
    element: 'Volt',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['s', 't', 'a', 'r'],
    glyph: 'S↔S',
    baseWord: 'stats',
    description: 'Symmetrical golden prism-bee tallying mirror streaks with S↔S wings.',
    silhouette: 'a gleaming golden crystal bee with matching front and rear prism wings etched \'S↔S\'',
    cry: 'Crisp mirrored bee-trill humming up and down a bright chord',
    evolutionLine: 'statsbee_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 74, atk: 86, def: 72, spd: 90 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_flw_04',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'uni_08'],
    wildLevelBand: [24, 28],
  },
  {
    dex: 307,
    name: 'Deedcrab',
    element: 'Terra',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['d', 'e', 'l', 'v'],
    glyph: 'D↔D',
    baseWord: 'deed',
    description: 'Twin-clawed obsidian mirror crab wielding identical D↔D jade shields.',
    silhouette: 'a symmetrical emerald-and-obsidian tide crab raising twin matching shield claws marked \'D↔D\'',
    cry: 'Balanced double-claw stone click chiming cleanly in stereo',
    evolutionLine: 'deedcrab_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 86, atk: 82, def: 88, spd: 68 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_psb_05',
    moves: ['ter_04', 'ter_09', 'ter_14', 'uni_08'],
    wildLevelBand: [24, 28],
  },
  {
    dex: 308,
    name: 'Peepowl',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    subRoute: '6B',
    keyboardFocus: ['p', 'e', 'n', 'o'],
    glyph: 'P↔P',
    baseWord: 'peep',
    description: 'Wide-eyed silver-glass owlet blinking identical P↔P moons in mirror ink.',
    silhouette: 'an adorable violet-and-silver mirror owlet with oversized reflective moon eyes framed \'P↔P\'',
    cry: 'Cute mirrored owl peep echoing back in crystal clarity',
    evolutionLine: 'peepowl_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 80, atk: 84, def: 78, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_05',
    moves: ['glm_04', 'glm_09', 'glm_14', 'uni_08'],
    wildLevelBand: [24, 28],
  },

  // === 6C: Affix Sanctum (prefixes/suffixes, gk_309..gk_324) ===
  {
    dex: 309,
    name: 'Prefox',
    element: 'Ember',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['p', 'r', 'e', 'u'],
    glyph: 'pre-',
    baseWord: 'preview',
    description: 'Forward-scouting archive fox lighting scroll openings with a pre- torch.',
    silhouette: 'a bright scarlet archive fox carrying a glowing amber bookmark banner stamped \'pre-\'',
    cry: 'Keen opening fox chirp igniting a crisp parchment spark',
    evolutionLine: 'prefox_line',
    stage: 1,
    baseStats: { hp: 72, atk: 82, def: 70, spd: 84 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_04', 'emb_09', 'emb_14', 'emb_15'],
    wildLevelBand: [24, 26],
    evolution: { evolvesTo: 'gk_310', minLevel: 29 },
  },
  {
    dex: 310,
    name: 'Reblaze',
    element: 'Ember',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['r', 'e', 'p', 'k'],
    glyph: 're-',
    baseWord: 'rekindle',
    description: 'Ever-renewing phoenix-hound rekindling its golden scroll-wings with re-.',
    silhouette: 'a noble crimson-and-gold sanctum hound spreading renewing scroll-flame wings inscribed \'re-\'',
    cry: 'Resurgent phoenix-hound howl flaring with renewed golden fire',
    evolutionLine: 'prefox_line',
    stage: 2,
    baseStats: { hp: 88, atk: 93, def: 80, spd: 88 },
    poisePips: 4,
    archetypeTags: ['Ignite', 'Mender'],
    draftCost: 3,
    pristineTrait: 'tr_ign_06',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_16'],
    wildLevelBand: [26, 29],
  },
  {
    dex: 311,
    name: 'Unfoldfin',
    element: 'Tide',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['u', 'n', 's', 'b'],
    glyph: 'un-',
    baseWord: 'unfold',
    description: 'Origami sea-angel unfurling translucent aqua parchment wings marked un-.',
    silhouette: 'a delicate cerulean origami sea-angel unfolding crisp pleated paper fins stamped \'un-\'',
    cry: 'Crisp folding-paper ripple splashing with cool sanctum water',
    evolutionLine: 'unfoldfin_line',
    stage: 1,
    baseStats: { hp: 76, atk: 76, def: 74, spd: 80 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_del_04',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_15'],
    wildLevelBand: [24, 26],
    evolution: { evolvesTo: 'gk_312', minLevel: 29 },
  },
  {
    dex: 312,
    name: 'Submaray',
    element: 'Tide',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['s', 'u', 'b', 'm'],
    glyph: 'sub-',
    baseWord: 'submerge',
    description: 'Deep-archive ink-ray diving beneath parchment tides with a glowing sub- seal.',
    silhouette: 'a sweeping sapphire abyssal ray with glowing scroll-fin trails stenciled with \'sub-\'',
    cry: 'Deep underwater sanctum resonance rippling with silvery bubbles',
    evolutionLine: 'unfoldfin_line',
    stage: 2,
    baseStats: { hp: 92, atk: 88, def: 86, spd: 84 },
    poisePips: 4,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 3,
    pristineTrait: 'tr_del_06',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_16'],
    wildLevelBand: [26, 29],
  },
  {
    dex: 313,
    name: 'Hyperbee',
    element: 'Volt',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['h', 'y', 'p', 'e'],
    glyph: 'hyper-',
    baseWord: 'hyper',
    description: 'Turbocharged sanctum hornet darting between lexicons with a hyper- halo.',
    silhouette: 'an electric gold-and-navy sanctum bee wearing twin speed-ring wings stamped \'hyper-\'',
    cry: 'Ultra-fast zippy electric buzz peaking in a triumphant bell ding',
    evolutionLine: 'hyperbee_line',
    stage: 1,
    baseStats: { hp: 68, atk: 82, def: 66, spd: 90 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_04',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_15'],
    wildLevelBand: [24, 26],
    evolution: { evolvesTo: 'gk_314', minLevel: 29 },
  },
  {
    dex: 314,
    name: 'Superjay',
    element: 'Volt',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['s', 'u', 'p', 'r'],
    glyph: 'super-',
    baseWord: 'super',
    description: 'Caped lightning bluejay soaring over sanctum shelves with a super- crest.',
    silhouette: 'a heroic gold-and-cobalt archive jay wearing a crackling lightning cape emblazoned \'super-\'',
    cry: 'Heroic electric bird fanfare cracking with sky-high static',
    evolutionLine: 'hyperbee_line',
    stage: 2,
    baseStats: { hp: 84, atk: 93, def: 78, spd: 92 },
    poisePips: 4,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 3,
    pristineTrait: 'tr_tmp_06',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_16'],
    wildLevelBand: [26, 29],
  },
  {
    dex: 315,
    name: 'Rootling',
    element: 'Terra',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['i', 'n', 'g', 'r'],
    glyph: '-ing',
    baseWord: 'rooting',
    description: 'Living stem-sprite anchoring whole word families with trailing -ing roots.',
    silhouette: 'a sturdy emerald-and-parchment word-root sprite with curling moss tendrils spelling \'-ing\'',
    cry: 'Warm earthy sprout chime rustling like turning book pages',
    evolutionLine: 'rootling_line',
    stage: 1,
    baseStats: { hp: 80, atk: 74, def: 82, spd: 64 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_blk_04',
    moves: ['ter_04', 'ter_09', 'ter_14', 'ter_15'],
    wildLevelBand: [24, 26],
    evolution: { evolvesTo: 'gk_316', minLevel: 29 },
  },
  {
    dex: 316,
    name: 'Stoneful',
    element: 'Terra',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['f', 'u', 'l', 'n'],
    glyph: '-ful',
    baseWord: 'helpful',
    description: 'Generous sanctum monolith bear carrying brimming baskets of -ful runes.',
    silhouette: 'a steadfast mossy-stone archive bear adorned with carved jade tablets ending in \'-ful\'',
    cry: 'Hearty resonant stone-bear hum chiming with warm sanctuary bells',
    evolutionLine: 'rootling_line',
    stage: 2,
    baseStats: { hp: 93, atk: 88, def: 93, spd: 64 },
    poisePips: 4,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 3,
    pristineTrait: 'tr_blk_06',
    moves: ['ter_04', 'ter_10', 'ter_14', 'ter_16'],
    wildLevelBand: [26, 29],
  },
  {
    dex: 317,
    name: 'Mistless',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['l', 'e', 's', 'n'],
    glyph: '-less',
    baseWord: 'fearless',
    description: 'Clear-sighted violet wisp parting fog with a crisp silver -less lantern.',
    silhouette: 'a brave lavender-cloaked sanctum sprite holding a clear-glass beacon trailing \'-less\'',
    cry: 'Clear resolute chime cutting softly through twilight fog',
    evolutionLine: 'mistless_line',
    stage: 1,
    baseStats: { hp: 72, atk: 82, def: 72, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_04', 'glm_09', 'glm_14', 'glm_15'],
    wildLevelBand: [24, 26],
    evolution: { evolvesTo: 'gk_318', minLevel: 29 },
  },
  {
    dex: 318,
    name: 'Kindnessowl',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['n', 'e', 's', 'k'],
    glyph: '-ness',
    baseWord: 'kindness',
    description: 'Gentle archive matriarch owl wrapping young scribes in warm -ness wings.',
    silhouette: 'a majestic amethyst sanctum owl wearing an embroidered starry shawl bordered with \'-ness\'',
    cry: 'Soothing harmonic owl chorus glowing with warm twilight bells',
    evolutionLine: 'mistless_line',
    stage: 2,
    baseStats: { hp: 90, atk: 88, def: 86, spd: 82 },
    poisePips: 4,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 3,
    pristineTrait: 'tr_mnd_06',
    moves: ['glm_04', 'glm_10', 'glm_14', 'glm_16'],
    wildLevelBand: [26, 29],
  },
  {
    dex: 319,
    name: 'Joylet',
    element: 'Tide',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['l', 'y', 'j', 'o'],
    glyph: '-ly',
    baseWord: 'joyfully',
    description: 'Cheerful ink-bubble sprite dancing gracefully with a swirling -ly ribbon.',
    silhouette: 'a joyful aqua ribbon-sprite twirling two shimmering liquid ink streamers forming \'-ly\'',
    cry: 'Bubbly cheerful giggle chiming like sunlit fountain droplets',
    evolutionLine: 'joylet_line',
    stage: 1,
    baseStats: { hp: 74, atk: 78, def: 74, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_flw_03',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_15'],
    wildLevelBand: [24, 26],
    evolution: { evolvesTo: 'gk_320', minLevel: 29 },
  },
  {
    dex: 320,
    name: 'Brightment',
    element: 'Tide',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['m', 'e', 'n', 't'],
    glyph: '-ment',
    baseWord: 'movement',
    description: 'Luminous archive swan weaving fluid silver sentences marked with -ment.',
    silhouette: 'a radiant cerulean-and-pearl sanctum swan whose flowing water-ribbon tail ends in \'-ment\'',
    cry: 'Graceful lyrical swan chord rippling with bright crystal water',
    evolutionLine: 'joylet_line',
    stage: 2,
    baseStats: { hp: 90, atk: 90, def: 84, spd: 86 },
    poisePips: 4,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 3,
    pristineTrait: 'tr_flw_06',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_16'],
    wildLevelBand: [26, 29],
  },
  {
    dex: 321,
    name: 'Overglow',
    element: 'Ember',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['o', 'v', 'e', 'r'],
    glyph: 'over-',
    baseWord: 'overglow',
    description: 'Radiant lantern salamander overflowing with golden over- firelight.',
    silhouette: 'a luminous orange-gold sanctum salamander wearing an arched flame halo etched \'over-\'',
    cry: 'Radiant crackling ember trill swelling with warm golden light',
    evolutionLine: 'overglow_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 82, atk: 90, def: 76, spd: 84 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_04', 'emb_10', 'emb_14', 'uni_08'],
    wildLevelBand: [25, 29],
  },
  {
    dex: 322,
    name: 'Telewisp',
    element: 'Volt',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['t', 'e', 'l', 'p'],
    glyph: 'tele-',
    baseWord: 'teleport',
    description: 'Blinking spark-sprite zipping instantly between bookshelves with tele-.',
    silhouette: 'a zippy golden warp-sprite orbiting a miniature lightning portal inscribed \'tele-\'',
    cry: 'Snappy electric warp-zip chiming across two crisp tones',
    evolutionLine: 'telewisp_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 74, atk: 88, def: 72, spd: 92 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'uni_08'],
    wildLevelBand: [25, 29],
  },
  {
    dex: 323,
    name: 'Craftable',
    element: 'Terra',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['a', 'b', 'l', 'e'],
    glyph: '-able',
    baseWord: 'walkable',
    description: 'Clever bookbinding beaver assembling sturdy sanctum bridges stamped -able.',
    silhouette: 'an industrious jade-and-wood archive beaver holding a gilded book-clasp badge reading \'-able\'',
    cry: 'Crisp wooden mallet tap paired with a happy beaver chatter',
    evolutionLine: 'craftable_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 88, atk: 84, def: 88, spd: 70 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_psb_06',
    moves: ['ter_04', 'ter_10', 'ter_14', 'uni_08'],
    wildLevelBand: [25, 29],
  },
  {
    dex: 324,
    name: 'Misprint',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    subRoute: '6C',
    keyboardFocus: ['m', 'i', 's', 'p'],
    glyph: 'mis-',
    baseWord: 'misspell',
    description: 'Cheeky ink-blot gremlin playfully smudging margins with a glowing mis- stamp.',
    silhouette: 'a mischievous violet ink-gremlin hoisting an oversized tilted rubber stamp reading \'mis-\'',
    cry: 'Playful ink-stamp thump followed by a cheeky gremlin giggle',
    evolutionLine: 'misprint_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 80, atk: 90, def: 76, spd: 86 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_twi_05',
    moves: ['glm_04', 'glm_10', 'glm_14', 'uni_08'],
    wildLevelBand: [25, 29],
  },
];

export const ABYSS_MONSTERS: MonsterDefinition[] = [
  ...enrichLegacySubRoute(LEGACY_ABYSS_RAW, '6A'),
  ...NEW_ABYSS_SEEDS.map(buildMonster),
];
