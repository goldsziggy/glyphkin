import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, enrichLegacySubRoute, type LexidexSeed } from './shared.ts';

const LEGACY_CITADEL_RAW: MonsterDefinition[] = [
  {
    "id": "gk_058",
    "dexNumber": 58,
    "name": "Squiret",
    "element": "Terra",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "s",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "S (Serif)",
    "baseWord": "Squire",
    "description": "Plucky wooden-shield page-cub wearing a carved serifed S tunic.",
    "evolutionLine": "squiret_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 53,
      "atk": 53,
      "def": 60,
      "spd": 38
    },
    "moves": [
      "ter_04",
      "ter_07",
      "ter_14",
      "ter_09"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Squiret, Plucky wooden-shield page-cub wearing a carved serifed S tunic, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"S (Serif)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Squiret (Squire-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_059",
      "minLevel": 18
    },
    "poisePips": 3,
    "archetypeTags": [
      "Bulwark",
      "Flowweaver"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_blk_05"
  },
  {
    "id": "gk_059",
    "dexNumber": 59,
    "name": "Knighton",
    "element": "Terra",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "k",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "K (Serif)",
    "baseWord": "Knight",
    "description": "Silver-armored citadel knight-beast whose plumed helm and lance form K.",
    "evolutionLine": "squiret_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 67,
      "atk": 67,
      "def": 72,
      "spd": 52
    },
    "moves": [
      "ter_03",
      "ter_09",
      "ter_12",
      "ter_15"
    ],
    "wildLevelBand": [
      18,
      20
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Knighton, Silver-armored citadel knight-beast whose plumed helm and lance form K, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"K (Serif)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Knighton (Knight-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_060",
    "dexNumber": 60,
    "name": "Princeling",
    "element": "Ember",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "p",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "P (Crown)",
    "baseWord": "Prince",
    "description": "Velvet-cloaked heraldic cub carrying a looped gold P standard.",
    "evolutionLine": "princeling_line",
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
      "emb_03",
      "emb_08",
      "emb_14",
      "emb_09"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Princeling, Velvet-cloaked heraldic cub carrying a looped gold P standard, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"P (Crown)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Princeling (Prince-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_061",
      "minLevel": 18
    },
    "poisePips": 2,
    "archetypeTags": [
      "Ignite",
      "PoiseBreaker"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_ign_01"
  },
  {
    "id": "gk_061",
    "dexNumber": 61,
    "name": "Monarchon",
    "element": "Ember",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "m",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "M (Crown)",
    "baseWord": "Monarch",
    "description": "Noble marble-lion wearing a towering gilded M crown.",
    "evolutionLine": "princeling_line",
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
      "emb_01",
      "emb_09",
      "emb_13",
      "emb_15"
    ],
    "wildLevelBand": [
      18,
      20
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Monarchon, Noble marble-lion wearing a towering gilded M crown, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"M (Crown)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Monarchon (Monarch-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_ign_02"
  },
  {
    "id": "gk_062",
    "dexNumber": 62,
    "name": "Riverot",
    "element": "Tide",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "r",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "R (Serif)",
    "baseWord": "River",
    "description": "Flowing ribbon-otter curving around a stone bridge in a crisp R.",
    "evolutionLine": "riverot_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 51,
      "atk": 51,
      "def": 51,
      "spd": 46
    },
    "moves": [
      "tid_01",
      "tid_08",
      "tid_14",
      "tid_09"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Riverot, Flowing ribbon-otter curving around a stone bridge in a crisp R, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"R (Serif)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Riverot (River-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_063",
      "minLevel": 18
    },
    "poisePips": 2,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_del_03"
  },
  {
    "id": "gk_063",
    "dexNumber": 63,
    "name": "Oceanodon",
    "element": "Tide",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "o",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "O (Serif)",
    "baseWord": "Ocean",
    "description": "Crowned wave-whale circling a compass-ring shaped like O.",
    "evolutionLine": "riverot_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 65,
      "atk": 65,
      "def": 68,
      "spd": 60
    },
    "moves": [
      "tid_02",
      "tid_09",
      "tid_13",
      "tid_15"
    ],
    "wildLevelBand": [
      18,
      20
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Oceanodon, Crowned wave-whale circling a compass-ring shaped like O, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"O (Serif)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Oceanodon (Ocean-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_del_04"
  },
  {
    "id": "gk_064",
    "dexNumber": 64,
    "name": "Bridgling",
    "element": "Terra",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "b",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "B (Pillar)",
    "baseWord": "Bridge",
    "description": "Twin-arched stone bridge-turtle stacked like a sturdy B.",
    "evolutionLine": "bridgling_line",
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
      "ter_04",
      "ter_07",
      "ter_14",
      "ter_09"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Bridgling, Twin-arched stone bridge-turtle stacked like a sturdy B, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"B (Pillar)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Bridgling (Bridge-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_065",
      "minLevel": 18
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
    "id": "gk_065",
    "dexNumber": 65,
    "name": "Fortrex",
    "element": "Terra",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "f",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "F (Pillar)",
    "baseWord": "Fortress",
    "description": "Battlemented mountain citadel-golem shaped like a tall Roman F.",
    "evolutionLine": "bridgling_line",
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
      "ter_03",
      "ter_09",
      "ter_12",
      "ter_15"
    ],
    "wildLevelBand": [
      18,
      20
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Fortrex, Battlemented mountain citadel-golem shaped like a tall Roman F, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"F (Pillar)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Fortrex (Fortress-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_066",
    "dexNumber": 66,
    "name": "Sparkhawk",
    "element": "Volt",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "v",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "V (Chevron)",
    "baseWord": "Spark",
    "description": "Silver lightning-falcon diving in a sharp V chevron.",
    "evolutionLine": "sparkhawk_line",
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
      "vlt_06",
      "vlt_14",
      "vlt_09"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Sparkhawk, Silver lightning-falcon diving in a sharp V chevron, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"V (Chevron)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Sparkhawk (Spark-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_067",
      "minLevel": 18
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
    "id": "gk_067",
    "dexNumber": 67,
    "name": "Thundor",
    "element": "Volt",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "t",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "T (Chevron)",
    "baseWord": "Thunder",
    "description": "Storm-cloud anvil-eagle with broad hammer-wings forming T.",
    "evolutionLine": "sparkhawk_line",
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
      "vlt_08",
      "vlt_13",
      "vlt_15"
    ],
    "wildLevelBand": [
      18,
      20
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Thundor, Storm-cloud anvil-eagle with broad hammer-wings forming T, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"T (Chevron)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Thundor (Thunder-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_tmp_02"
  },
  {
    "id": "gk_068",
    "dexNumber": 68,
    "name": "Glacikub",
    "element": "Tide",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "g",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "G (Serif)",
    "baseWord": "Glacier",
    "description": "Frost-cub wearing a curved G-shaped icicle collar.",
    "evolutionLine": "glacikub_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 51,
      "atk": 51,
      "def": 54,
      "spd": 46
    },
    "moves": [
      "tid_03",
      "tid_08",
      "tid_14",
      "tid_09"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Glacikub, Frost-cub wearing a curved G-shaped icicle collar, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"G (Serif)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Glacikub (Glacier-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_069",
      "minLevel": 18
    },
    "poisePips": 2,
    "archetypeTags": [
      "Deluge",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_del_03"
  },
  {
    "id": "gk_069",
    "dexNumber": 69,
    "name": "Everestix",
    "element": "Tide",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "e",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "E (Serif)",
    "baseWord": "Everest",
    "description": "Snow-capped peak-yeti with three terraced ice-ledges forming E.",
    "evolutionLine": "glacikub_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 65,
      "atk": 65,
      "def": 66,
      "spd": 60
    },
    "moves": [
      "tid_04",
      "tid_09",
      "tid_13",
      "tid_15"
    ],
    "wildLevelBand": [
      18,
      20
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Everestix, Snow-capped peak-yeti with three terraced ice-ledges forming E, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"E (Serif)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Everestix (Everest-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_del_04"
  },
  {
    "id": "gk_070",
    "dexNumber": 70,
    "name": "Shiftwing",
    "element": "Volt",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "s",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "Shift Arrow",
    "baseWord": "Shift",
    "description": "Luminous winged keycap-valkyrie shaped literally like the Shift arrow.",
    "evolutionLine": "shiftwing_solo",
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
      "vlt_03",
      "vlt_08",
      "vlt_14",
      "vlt_09"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Shiftwing, Luminous winged keycap-valkyrie shaped literally like the Shift arrow, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Shift Arrow\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Shiftwing (Shift-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "Flowweaver"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_tmp_05"
  },
  {
    "id": "gk_071",
    "dexNumber": 71,
    "name": "Atlasaur",
    "element": "Terra",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "a",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "A (Serif)",
    "baseWord": "Atlas",
    "description": "Living brass globe-and-stand dino whose stand forms A.",
    "evolutionLine": "atlasaur_solo",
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
      "ter_03",
      "ter_09",
      "ter_12",
      "ter_10"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Atlasaur, Living brass globe-and-stand dino whose stand forms A, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"A (Serif)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Atlasaur (Atlas-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_072",
    "dexNumber": 72,
    "name": "Polarisk",
    "element": "Volt",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "p",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "P (Star)",
    "baseWord": "Polaris",
    "description": "Gleaming North-Star compass sprite with a bright P halo.",
    "evolutionLine": "polarisk_solo",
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
      "vlt_03",
      "vlt_06",
      "vlt_14",
      "vlt_09"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Polarisk, Gleaming North-Star compass sprite with a bright P halo, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"P (Star)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Polarisk (Polaris-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_tmp_01"
  },
  {
    "id": "gk_073",
    "dexNumber": 73,
    "name": "Captorix",
    "element": "Gloom",
    "biome": "TwinPeakCitadel",
    "keyboardFocus": [
      "c",
      "Shift",
      "A",
      "S",
      "D"
    ],
    "glyph": "C (Serif)",
    "baseWord": "Captain",
    "description": "Twilight tricorne-hat & spyglass sprite curving into a bold C.",
    "evolutionLine": "captorix_solo",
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
      "glm_03",
      "glm_09",
      "glm_13",
      "glm_10"
    ],
    "wildLevelBand": [
      15,
      18
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Captorix, Twilight tricorne-hat & spyglass sprite curving into a bold C, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"C (Serif)\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Captorix (Captain-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "draftCost": 2,
    "pristineTrait": "tr_twi_02"
  }
];

const NEW_CITADEL_SEEDS: LexidexSeed[] = [
  // === 4B: Starcrest Observatory (constellations/seasons capitals, gk_229..gk_244) ===
  {
    dex: 229,
    name: 'Orionet',
    element: 'Volt',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'O', 'R', 'S'],
    glyph: 'Or',
    baseWord: 'Orion',
    description: 'Star-belted observatory falconet tracing three bright Or stars.',
    silhouette: 'a proud golden starlight falconet wearing a three-star sash that gleams with the rune \'Or\'',
    cry: 'Crisp starry falconet chirp twinkling with brass astrolabe chimes',
    evolutionLine: 'orionet_line',
    stage: 1,
    baseStats: { hp: 60, atk: 68, def: 58, spd: 76 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_03',
    moves: ['vlt_02', 'vlt_09', 'vlt_14', 'uni_05'],
    wildLevelBand: [15, 17],
    evolution: { evolvesTo: 'gk_230', minLevel: 23 },
  },
  {
    dex: 230,
    name: 'Orionox',
    element: 'Volt',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'O', 'R', 'S'],
    glyph: 'Or',
    baseWord: 'Orion',
    description: 'Constellation hunter-stag clad in gilded brass star-rings etched Or.',
    silhouette: 'a majestic star-armored observatory stag with glowing constellation belt plates inscribed \'Or\'',
    cry: 'Noble celestial stag call cracking with high-altitude thunder',
    evolutionLine: 'orionet_line',
    stage: 2,
    baseStats: { hp: 80, atk: 88, def: 74, spd: 86 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_08'],
    wildLevelBand: [17, 19],
  },
  {
    dex: 231,
    name: 'Wintercub',
    element: 'Tide',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'W', 'I', 'S'],
    glyph: 'Wi',
    baseWord: 'Winter',
    description: 'Frost-scarved polar cub carrying an icicle lantern inscribed Wi.',
    silhouette: 'an endearing snow-blue observatory polar bear cub wearing a crystalline frost scarf marked \'Wi\'',
    cry: 'Playful chilly bear-cub squeak chiming like icicles',
    evolutionLine: 'wintercub_line',
    stage: 1,
    baseStats: { hp: 66, atk: 62, def: 66, spd: 58 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 1,
    pristineTrait: 'tr_del_02',
    moves: ['tid_04', 'tid_09', 'tid_14', 'uni_05'],
    wildLevelBand: [15, 17],
    evolution: { evolvesTo: 'gk_232', minLevel: 23 },
  },
  {
    dex: 232,
    name: 'Winterstag',
    element: 'Tide',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'W', 'I', 'S'],
    glyph: 'Wi',
    baseWord: 'Winter',
    description: 'Glacier-antlered solstice elk crowned with frosted silver Wi chimes.',
    silhouette: 'a regal glacial-blue mountain elk whose branching crystal-ice antlers frame a shimmering \'Wi\'',
    cry: 'Clear winter elk horn echoing across crystalline snow peaks',
    evolutionLine: 'wintercub_line',
    stage: 2,
    baseStats: { hp: 86, atk: 82, def: 82, spd: 72 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_del_05',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_08'],
    wildLevelBand: [17, 19],
  },
  {
    dex: 233,
    name: 'Summerpup',
    element: 'Ember',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'S', 'U', 'A'],
    glyph: 'Su',
    baseWord: 'Summer',
    description: 'Sun-dial corgi pup wearing a warm golden solstice halo stamped Su.',
    silhouette: 'a sunny marigold observatory pup with a tiny brass sundial collar gleaming with \'Su\'',
    cry: 'Sunny lively puppy yap radiating a warm brass bell chime',
    evolutionLine: 'summerpup_line',
    stage: 1,
    baseStats: { hp: 62, atk: 68, def: 58, spd: 68 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_ign_03',
    moves: ['emb_03', 'emb_09', 'emb_14', 'uni_05'],
    wildLevelBand: [15, 17],
    evolution: { evolvesTo: 'gk_234', minLevel: 23 },
  },
  {
    dex: 234,
    name: 'Solstix',
    element: 'Ember',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'S', 'O', 'A'],
    glyph: 'So',
    baseWord: 'Solstice',
    description: 'Radiant sun-crest griffin bearing an observatory armillary ring marked So.',
    silhouette: 'a luminous gold-and-flame observatory griffin framed by a spinning brass solstice ring reading \'So\'',
    cry: 'Glorious solar griffin call chiming like sunlit bronze bells',
    evolutionLine: 'summerpup_line',
    stage: 2,
    baseStats: { hp: 80, atk: 88, def: 74, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_04', 'emb_09', 'emb_14', 'emb_08'],
    wildLevelBand: [17, 19],
  },
  {
    dex: 235,
    name: 'Autumkit',
    element: 'Terra',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'A', 'U', 'H'],
    glyph: 'Au',
    baseWord: 'Autumn',
    description: 'Maple-cloaked mountain red-panda waving an amber Au leaf lantern.',
    silhouette: 'a cozy russet-and-sage mountain red panda with a maple-leaf mantle stitched with \'Au\'',
    cry: 'Gentle red-panda squeak rustling like crisp autumn leaves',
    evolutionLine: 'autumkit_line',
    stage: 1,
    baseStats: { hp: 66, atk: 62, def: 66, spd: 60 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_blk_02',
    moves: ['ter_03', 'ter_09', 'ter_14', 'uni_05'],
    wildLevelBand: [15, 17],
    evolution: { evolvesTo: 'gk_236', minLevel: 23 },
  },
  {
    dex: 236,
    name: 'Harveston',
    element: 'Terra',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'H', 'A', 'U'],
    glyph: 'Ha',
    baseWord: 'Harvest',
    description: 'Citadel harvest-moon bison wearing bronze sheaf armor inscribed Ha.',
    silhouette: 'a grand moss-and-gold harvest bison with curved bronze crescent horns framing a crest of \'Ha\'',
    cry: 'Warm resonant mountain bison bellow rattling brass bells',
    evolutionLine: 'autumkit_line',
    stage: 2,
    baseStats: { hp: 88, atk: 82, def: 86, spd: 62 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_blk_04',
    moves: ['ter_04', 'ter_09', 'ter_14', 'ter_08'],
    wildLevelBand: [17, 19],
  },
  {
    dex: 237,
    name: 'Lyrabit',
    element: 'Gloom',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'L', 'Y', 'D'],
    glyph: 'Ly',
    baseWord: 'Lyra',
    description: 'Star-harp moon-hare plucking glowing Ly chords on its velvet ears.',
    silhouette: 'a graceful indigo star-hare whose tall arched ears form a glowing celestial harp displaying \'Ly\'',
    cry: 'Sweet celestial harp-pluck paired with a soft hare trill',
    evolutionLine: 'lyrabit_line',
    stage: 1,
    baseStats: { hp: 60, atk: 68, def: 58, spd: 76 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_twi_02',
    moves: ['glm_03', 'glm_09', 'glm_13', 'uni_05'],
    wildLevelBand: [15, 17],
    evolution: { evolvesTo: 'gk_238', minLevel: 23 },
  },
  {
    dex: 238,
    name: 'Draconis',
    element: 'Gloom',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'D', 'R', 'L'],
    glyph: 'Dr',
    baseWord: 'Draco',
    description: 'Constellation observatory serpent coiling star-charts in glowing Dr coils.',
    silhouette: 'a regal starlight-violet sky serpent with glittering constellation scales patterned with \'Dr\'',
    cry: 'Deep starry serpent chime humming like a grand observatory dome',
    evolutionLine: 'lyrabit_line',
    stage: 2,
    baseStats: { hp: 82, atk: 88, def: 74, spd: 80 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_twi_05',
    moves: ['glm_04', 'glm_09', 'glm_13', 'glm_07'],
    wildLevelBand: [17, 19],
  },
  {
    dex: 239,
    name: 'Springlet',
    element: 'Tide',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'S', 'P', 'E'],
    glyph: 'Sp',
    baseWord: 'Spring',
    description: 'Snowmelt bluebird chick splashing blossom-dew rings inscribed Sp.',
    silhouette: 'a cheerful sky-blue alpine bluebird with snowmelt ribbon wings stamped with \'Sp\'',
    cry: 'Bright alpine spring songbird trill over melting icicles',
    evolutionLine: 'springlet_line',
    stage: 1,
    baseStats: { hp: 62, atk: 64, def: 60, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_del_01',
    moves: ['tid_04', 'tid_09', 'tid_14', 'uni_05'],
    wildLevelBand: [15, 17],
    evolution: { evolvesTo: 'gk_240', minLevel: 23 },
  },
  {
    dex: 240,
    name: 'Equinoxen',
    element: 'Tide',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'E', 'Q', 'S'],
    glyph: 'Eq',
    baseWord: 'Equinox',
    description: 'Balanced twin-wing celestial crane harmonizing day and night with Eq.',
    silhouette: 'a serene silver-and-cerulean observatory crane with balanced sun-and-moon wings marking \'Eq\'',
    cry: 'Pure twin-tone crane chorus echoing in perfect harmony',
    evolutionLine: 'springlet_line',
    stage: 2,
    baseStats: { hp: 82, atk: 82, def: 78, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_flw_04',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_08'],
    wildLevelBand: [17, 19],
  },
  {
    dex: 241,
    name: 'Cygnusky',
    element: 'Volt',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'C', 'Y', 'G'],
    glyph: 'Cy',
    baseWord: 'Cygnus',
    description: 'Star-swan sailing across aurora currents with glowing golden Cy wings.',
    silhouette: 'an elegant golden aurora swan whose outstretched starlight wings form a gleaming \'Cy\' emblem',
    cry: 'Graceful electric swan trumpet shimmering with aurora chimes',
    evolutionLine: 'cygnusky_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 72, atk: 78, def: 68, spd: 84 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_04',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'uni_05'],
    wildLevelBand: [16, 19],
  },
  {
    dex: 242,
    name: 'Cometfox',
    element: 'Ember',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'C', 'O', 'M'],
    glyph: 'Co',
    baseWord: 'Comet',
    description: 'Shooting-star snow fox streaking across observatory domes with a Co tail.',
    silhouette: 'a dazzling fiery-tailed alpine star fox streaking amber comet dust into a curving \'Co\'',
    cry: 'Swift sparkling fox yip trailing a bright meteor shimmer',
    evolutionLine: 'cometfox_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 68, atk: 82, def: 62, spd: 88 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_03', 'emb_09', 'emb_14', 'uni_05'],
    wildLevelBand: [16, 19],
  },
  {
    dex: 243,
    name: 'Ursacrag',
    element: 'Terra',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'U', 'R', 'S'],
    glyph: 'Ur',
    baseWord: 'Ursa',
    description: 'Star-dipper alpine bear carrying a seven-star stone crown stamped Ur.',
    silhouette: 'a noble emerald-and-granite constellation bear wearing a seven-star stone crown etched with \'Ur\'',
    cry: 'Deep friendly star-bear rumble resonating with stone chimes',
    evolutionLine: 'ursacrag_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 86, atk: 80, def: 84, spd: 58 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_03', 'ter_09', 'ter_14', 'uni_05'],
    wildLevelBand: [16, 19],
  },
  {
    dex: 244,
    name: 'Nebulynx',
    element: 'Gloom',
    biome: 'TwinPeakCitadel',
    subRoute: '4B',
    keyboardFocus: ['Shift', 'N', 'E', 'B'],
    glyph: 'Ne',
    baseWord: 'Nebula',
    description: 'Star-cloud observatory lynx peering through brass lenses engraved Ne.',
    silhouette: 'a dreamy violet nebula-maned lynx wearing brass telescope goggles glowing with \'Ne\'',
    cry: 'Soft cosmic lynx purr twinkling with quiet starlight notes',
    evolutionLine: 'nebulynx_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 72, atk: 82, def: 68, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_03', 'glm_09', 'glm_13', 'uni_05'],
    wildLevelBand: [16, 19],
  },

  // === 4C: Hyphenated Causeway (compounds/hyphens, gk_245..gk_260) ===
  {
    dex: 245,
    name: 'Sun-Pup',
    element: 'Ember',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'S', 'P'],
    glyph: 's-p',
    baseWord: 'sun-lit',
    description: 'Bridge-bounding flame spaniel linked by a glowing amber hyphen belt.',
    silhouette: 'a cheery orange-gold alpine spaniel wearing a glowing hyphen bridge-buckle marked \'s-p\'',
    cry: 'Double-beat happy spaniel bark linked by a warm spark pop',
    evolutionLine: 'sunpup_line',
    stage: 1,
    baseStats: { hp: 62, atk: 70, def: 58, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_03', 'emb_09', 'emb_14', 'emb_10'],
    wildLevelBand: [16, 18],
    evolution: { evolvesTo: 'gk_246', minLevel: 24 },
  },
  {
    dex: 246,
    name: 'Fire-Crest',
    element: 'Ember',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'F', 'C'],
    glyph: 'f-c',
    baseWord: 'fire-fox',
    description: 'Causeway herald hound bridging twin braziers with a blazing f-c hyphen bar.',
    silhouette: 'a sleek crimson-armored bridge hound with twin flame-banners joined by an iron hyphen reading \'f-c\'',
    cry: 'Twin-chord herald hound bay echoing across stone arches',
    evolutionLine: 'sunpup_line',
    stage: 2,
    baseStats: { hp: 82, atk: 88, def: 74, spd: 84 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_04', 'emb_09', 'emb_14', 'emb_10'],
    wildLevelBand: [18, 20],
  },
  {
    dex: 247,
    name: 'Ice-Fin',
    element: 'Tide',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'I', 'F'],
    glyph: 'i-f',
    baseWord: 'ice-cap',
    description: 'Frost-stream flying fish skating causeway icicles with linked i-f fins.',
    silhouette: 'a crisp glacier-blue flying fish with twin crystal wing-fins connected by a hyphen bar reading \'i-f\'',
    cry: 'Crisp frosty splash chiming in two clear ascending notes',
    evolutionLine: 'icefin_line',
    stage: 1,
    baseStats: { hp: 64, atk: 66, def: 62, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_del_03',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_10'],
    wildLevelBand: [16, 18],
    evolution: { evolvesTo: 'gk_248', minLevel: 24 },
  },
  {
    dex: 248,
    name: 'Snow-Drake',
    element: 'Tide',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'S', 'D'],
    glyph: 's-d',
    baseWord: 'snow-cap',
    description: 'Twin-ridge ice dragon gliding between citadel spans with an s-d frost ribbon.',
    silhouette: 'a graceful white-and-cerulean snow wyvern trailing an icicle bridge-ribbon inscribed \'s-d\'',
    cry: 'Resonant alpine drake cry ringing like wind over ice bridges',
    evolutionLine: 'icefin_line',
    stage: 2,
    baseStats: { hp: 84, atk: 84, def: 80, spd: 78 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_del_05',
    moves: ['tid_04', 'tid_09', 'tid_14', 'tid_10'],
    wildLevelBand: [18, 20],
  },
  {
    dex: 249,
    name: 'Sky-Hop',
    element: 'Volt',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'S', 'H'],
    glyph: 's-h',
    baseWord: 'sky-high',
    description: 'Bouncy cloud-hare leaping hyphen-arch stepping stones with s-h sparks.',
    silhouette: 'a peppy golden alpine jackrabbit with spring-coil boots linked by a glowing \'s-h\' spark arc',
    cry: 'Two crisp bouncy electric hops ending in a cheerful squeak',
    evolutionLine: 'skyhop_line',
    stage: 1,
    baseStats: { hp: 58, atk: 70, def: 56, spd: 82 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_02',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_10'],
    wildLevelBand: [16, 18],
    evolution: { evolvesTo: 'gk_250', minLevel: 24 },
  },
  {
    dex: 250,
    name: 'Wind-Spire',
    element: 'Volt',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'W', 'S'],
    glyph: 'w-s',
    baseWord: 'wind-up',
    description: 'Weathervane citadel eagle chaining twin peaks with crackling w-s cables.',
    silhouette: 'a gleaming brass-and-gold ridge eagle with lightning-rod tail vanes joined by \'w-s\'',
    cry: 'Sharp electric eagle call snapping between mountain cables',
    evolutionLine: 'skyhop_line',
    stage: 2,
    baseStats: { hp: 78, atk: 88, def: 70, spd: 90 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_10'],
    wildLevelBand: [18, 20],
  },
  {
    dex: 251,
    name: 'Rock-Ram',
    element: 'Terra',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'R', 'P'],
    glyph: 'r-r',
    baseWord: 'rock-rib',
    description: 'Keystone mountain lamb bracing arched bridges with twin r-r stone horns.',
    silhouette: 'a chunky mossy-granite causeway lamb with twin bridge-arch horns joined by an \'r-r\' keystone',
    cry: 'Two solid stone hoof-clacks paired with a plucky bleat',
    evolutionLine: 'rockram_line',
    stage: 1,
    baseStats: { hp: 68, atk: 64, def: 70, spd: 54 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 1,
    pristineTrait: 'tr_blk_03',
    moves: ['ter_03', 'ter_09', 'ter_14', 'ter_10'],
    wildLevelBand: [16, 18],
    evolution: { evolvesTo: 'gk_252', minLevel: 24 },
  },
  {
    dex: 252,
    name: 'Peak-Guard',
    element: 'Terra',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'P', 'G'],
    glyph: 'p-g',
    baseWord: 'cliff-top',
    description: 'Causeway sentinel gargoyle uniting twin citadel towers with a p-g shield.',
    silhouette: 'a noble mossy-stone citadel sentinel with twin bridge-tower pauldrons bolted by a \'p-g\' bar',
    cry: 'Deep stone-bridge rumble chiming with twin iron gate bells',
    evolutionLine: 'rockram_line',
    stage: 2,
    baseStats: { hp: 88, atk: 82, def: 90, spd: 56 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_04', 'ter_09', 'ter_14', 'ter_10'],
    wildLevelBand: [18, 20],
  },
  {
    dex: 253,
    name: 'Moon-Moth',
    element: 'Gloom',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'M', 'D'],
    glyph: 'm-m',
    baseWord: 'moon-lit',
    description: 'Crescent-winged causeway moth glowing with linked lavender m-m eyespots.',
    silhouette: 'a dreamy violet luna moth with twin silver crescent eyespots joined by a hyphen reading \'m-m\'',
    cry: 'Silky two-beat twilight wing chime echoing over moonlit stone',
    evolutionLine: 'moonmoth_line',
    stage: 1,
    baseStats: { hp: 62, atk: 68, def: 60, spd: 74 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_twi_02',
    moves: ['glm_03', 'glm_09', 'glm_13', 'glm_08'],
    wildLevelBand: [16, 18],
    evolution: { evolvesTo: 'gk_254', minLevel: 24 },
  },
  {
    dex: 254,
    name: 'Dusk-Hawk',
    element: 'Gloom',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'D', 'H'],
    glyph: 'd-h',
    baseWord: 'dusk-wing',
    description: 'Twilight bridge falcon patrolling high causeways under a d-h shadow crest.',
    silhouette: 'a sharp indigo mountain kestrel with twin starlight scarf-wings bridged by a glowing \'d-h\'',
    cry: 'Crisp twilight hawk whistle splitting into twin echoing notes',
    evolutionLine: 'moonmoth_line',
    stage: 2,
    baseStats: { hp: 78, atk: 88, def: 72, spd: 86 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_twi_04',
    moves: ['glm_04', 'glm_09', 'glm_13', 'glm_10'],
    wildLevelBand: [18, 20],
  },
  {
    dex: 255,
    name: 'Star-Bell',
    element: 'Volt',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'S', 'B'],
    glyph: 's-b',
    baseWord: 'star-lit',
    description: 'Chiming brass bridge-bell sprite ringing clear hyphenated s-b intervals.',
    silhouette: 'a cheerful golden alpine bell-sprite with twin swinging clapper charms linked as \'s-b\'',
    cry: 'Bright two-note brass bell chime sparkling with static',
    evolutionLine: 'starbell_line',
    stage: 1,
    baseStats: { hp: 62, atk: 68, def: 62, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_mnd_02',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'uni_05'],
    wildLevelBand: [16, 18],
    evolution: { evolvesTo: 'gk_256', minLevel: 24 },
  },
  {
    dex: 256,
    name: 'Bell-Tower',
    element: 'Volt',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'B', 'T'],
    glyph: 'b-t',
    baseWord: 'bell-top',
    description: 'Belfry chime guardian sounding thunderous b-t chords across both peaks.',
    silhouette: 'a towering brass-and-gold clock-belfry automaton with twin ringing bell-shoulders linked by \'b-t\'',
    cry: 'Grand dual-bell cathedral chime crackling with sky lightning',
    evolutionLine: 'starbell_line',
    stage: 2,
    baseStats: { hp: 86, atk: 84, def: 82, spd: 72 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_flw_04',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'vlt_10'],
    wildLevelBand: [18, 20],
  },
  {
    dex: 257,
    name: 'Red-Robin',
    element: 'Ember',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'R', 'H'],
    glyph: 'r-r',
    baseWord: 'red-hot',
    description: 'Scarlet-breasted alpine robin warming snow-posts with a bright r-r glow.',
    silhouette: 'a plump scarlet-and-amber snow robin wearing a cozy hyphen scarf stitched with \'r-r\'',
    cry: 'Cheerful alpine robin warble popping with warm fireplace sparks',
    evolutionLine: 'redrobin_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 70, atk: 78, def: 66, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_01',
    moves: ['emb_03', 'emb_09', 'emb_14', 'uni_05'],
    wildLevelBand: [17, 20],
  },
  {
    dex: 258,
    name: 'Dew-Drop',
    element: 'Tide',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'D', 'W'],
    glyph: 'd-d',
    baseWord: 'dew-drop',
    description: 'Crystalline frost-dew slime bouncing across bridge rails in paired d-d hops.',
    silhouette: 'a sparkling twin-droplet aqua water spirit linked by a shimmering ice bridge reading \'d-d\'',
    cry: 'Twin crisp water-droplet plinks ringing like crystal bells',
    evolutionLine: 'dewdrop_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 76, atk: 70, def: 74, spd: 72 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_del_04',
    moves: ['tid_04', 'tid_09', 'tid_14', 'uni_05'],
    wildLevelBand: [17, 20],
  },
  {
    dex: 259,
    name: 'Pine-Cone',
    element: 'Terra',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'P', 'C'],
    glyph: 'p-c',
    baseWord: 'pine-nut',
    description: 'Scaled alpine hedgehog-pinecone rolling smoothly along hyphenated trails.',
    silhouette: 'a sturdy pine-scaled mountain hedgehog wearing evergreen crest needles linked as \'p-c\'',
    cry: 'Dry woody pinecone rattle followed by a cheerful hedgehog snuffle',
    evolutionLine: 'pinecone_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 80, atk: 74, def: 82, spd: 62 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_psb_02',
    moves: ['ter_03', 'ter_09', 'ter_14', 'uni_05'],
    wildLevelBand: [17, 20],
  },
  {
    dex: 260,
    name: 'Owl-Watch',
    element: 'Gloom',
    biome: 'TwinPeakCitadel',
    subRoute: '4C',
    keyboardFocus: ['-', 'Shift', 'O', 'W'],
    glyph: 'o-w',
    baseWord: 'owl-eye',
    description: 'Sentinel snow-owl perched atop causeway lanterns blinking o-w signals.',
    silhouette: 'a vigilant violet-and-white sentry owl wearing twin spectacles bridged by a glowing \'o-w\'',
    cry: 'Two sharp sentinel owl hoots echoing across frosty spires',
    evolutionLine: 'owlwatch_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 74, atk: 80, def: 74, spd: 78 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_twi_03',
    moves: ['glm_03', 'glm_09', 'glm_13', 'uni_05'],
    wildLevelBand: [17, 20],
  },
];

export const CITADEL_MONSTERS: MonsterDefinition[] = [
  ...enrichLegacySubRoute(LEGACY_CITADEL_RAW, '4A'),
  ...NEW_CITADEL_SEEDS.map(buildMonster),
];
