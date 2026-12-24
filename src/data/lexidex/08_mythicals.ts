import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, type LexidexSeed } from './shared.ts';

const LEGACY_MYTHICALS_RAW: MonsterDefinition[] = [
  {
    "id": "gk_112",
    "dexNumber": 112,
    "name": "Alphadrake",
    "element": "Ember",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "A-Z",
    "baseWord": "alphabet",
    "description": "Twin-crested solar dragon with glowing A and Z wings.",
    "evolutionLine": "myth_alpha",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 79,
      "atk": 93,
      "def": 77,
      "spd": 86
    },
    "moves": [
      "emb_04",
      "emb_09",
      "emb_14",
      "emb_16"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Alphadrake, Twin-crested solar dragon with glowing A and Z wings, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"A-Z\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Alphadrake (alphabet-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "Mender"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_ign_05"
  },
  {
    "id": "gk_113",
    "dexNumber": 113,
    "name": "Vowelfox",
    "element": "Tide",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "A E I O U",
    "baseWord": "vowel",
    "description": "Five-tailed harmonic chime-fox bearing glowing A E I O U lantern-bells.",
    "evolutionLine": "myth_vowel",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 85,
      "atk": 85,
      "def": 88,
      "spd": 80
    },
    "moves": [
      "tid_04",
      "tid_10",
      "tid_13",
      "tid_15"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Vowelfox, Five-tailed harmonic chime-fox bearing glowing A E I O U lantern-bells, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"A E I O U\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Vowelfox (vowel-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 5,
    "archetypeTags": [
      "Deluge",
      "PoiseBreaker"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_del_06"
  },
  {
    "id": "gk_114",
    "dexNumber": 114,
    "name": "Keygolem",
    "element": "Terra",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "f",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "Full Deck",
    "baseWord": "keyboard",
    "description": "Crystalline keycap-colossus plated in shimmering rainbow mechanical keys.",
    "evolutionLine": "myth_keygolem",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 87,
      "atk": 87,
      "def": 92,
      "spd": 72
    },
    "moves": [
      "ter_04",
      "ter_09",
      "ter_13",
      "ter_16"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Keygolem, Crystalline keycap-colossus plated in shimmering rainbow mechanical keys, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"Full Deck\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Keygolem (keyboard-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 5,
    "archetypeTags": [
      "Bulwark",
      "PoiseBreaker",
      "Flowweaver"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_blk_01"
  },
  {
    "id": "gk_115",
    "dexNumber": 115,
    "name": "Spacewhale",
    "element": "Gloom",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "s",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "[ Space ]",
    "baseWord": "spacebar",
    "description": "Serene starry sky-whale shaped like a sleek luminous Spacebar.",
    "evolutionLine": "myth_space",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 79,
      "atk": 91,
      "def": 80,
      "spd": 86
    },
    "moves": [
      "glm_04",
      "glm_09",
      "glm_14",
      "glm_15"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Spacewhale, Serene starry sky-whale shaped like a sleek luminous Spacebar, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"[ Space ]\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Spacewhale (spacebar-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 5,
    "archetypeTags": [
      "Twilight",
      "PoiseBreaker",
      "Mender"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_twi_02"
  },
  {
    "id": "gk_116",
    "dexNumber": 116,
    "name": "Backowl",
    "element": "Volt",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "b",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "Backspace",
    "baseWord": "backspace",
    "description": "Time-rewinding crystal owl shaped like a gleaming Backspace arrow.",
    "evolutionLine": "myth_back",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 75,
      "atk": 91,
      "def": 77,
      "spd": 92
    },
    "moves": [
      "vlt_04",
      "vlt_09",
      "vlt_14",
      "vlt_16"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Backowl, Time-rewinding crystal owl shaped like a gleaming Backspace arrow, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"Backspace\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Backowl (backspace-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_tmp_03"
  },
  {
    "id": "gk_117",
    "dexNumber": 117,
    "name": "Returnhawk",
    "element": "Ember",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "r",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "Return",
    "baseWord": "return",
    "description": "Fiery boomerang-falcon shaped like an angled Enter/Return arrow.",
    "evolutionLine": "myth_return",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 79,
      "atk": 93,
      "def": 77,
      "spd": 86
    },
    "moves": [
      "emb_04",
      "emb_10",
      "emb_13",
      "emb_15"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Returnhawk, Fiery boomerang-falcon shaped like an angled Enter/Return arrow, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant fiery orange, warm amber yellow, molten charcoal, and glowing crimson color palette, clearly showing its signature \"Return\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Returnhawk (return-themed Ember monster), warm crackling ember sizzle and playful hearth chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_ign_04"
  },
  {
    "id": "gk_118",
    "dexNumber": 118,
    "name": "Storygriff",
    "element": "Terra",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "b",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "Bound Tome",
    "baseWord": "storybook",
    "description": "Winged illustrated hardcover griffin whose wings are open story pages.",
    "evolutionLine": "myth_story",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 87,
      "atk": 87,
      "def": 94,
      "spd": 72
    },
    "moves": [
      "ter_04",
      "ter_09",
      "ter_13",
      "ter_16"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Storygriff, Winged illustrated hardcover griffin whose wings are open story pages, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant sunlit moss green, warm terracotta, carved stone beige, and gilded bronze color palette, clearly showing its signature \"Bound Tome\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Storygriff (storybook-themed Terra monster), earthy wooden clack, smooth pebble rattle, and friendly grumble, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 5,
    "archetypeTags": [
      "Bulwark",
      "PoiseBreaker",
      "Mender"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_blk_05"
  },
  {
    "id": "gk_119",
    "dexNumber": 119,
    "name": "Dictiosaur",
    "element": "Tide",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "l",
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "Living Words",
    "baseWord": "dictionary",
    "description": "Wise floating library-dino trailing shimmering ribbons of words.",
    "evolutionLine": "myth_dictio",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 85,
      "atk": 85,
      "def": 86,
      "spd": 80
    },
    "moves": [
      "tid_02",
      "tid_10",
      "tid_13",
      "tid_15"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Dictiosaur, Wise floating library-dino trailing shimmering ribbons of words, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"Living Words\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Dictiosaur (dictionary-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 5,
    "archetypeTags": [
      "Deluge",
      "PoiseBreaker"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_del_06"
  },
  {
    "id": "gk_120",
    "dexNumber": 120,
    "name": "Librarion",
    "element": "Gloom",
    "biome": "InkwellAbyss",
    "keyboardFocus": [
      "a",
      "e",
      "i",
      "o"
    ],
    "glyph": "A-Z Ring",
    "baseWord": "library",
    "description": "Mythic floating star-lion citadel orbited by 26 glowing alphabet moons.",
    "evolutionLine": "myth_librarion",
    "stage": 3,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": true,
    "mvp": false,
    "baseStats": {
      "hp": 79,
      "atk": 91,
      "def": 80,
      "spd": 86
    },
    "moves": [
      "glm_04",
      "glm_10",
      "glm_14",
      "glm_16"
    ],
    "wildLevelBand": [
      28,
      30
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Librarion, Mythic floating star-lion citadel orbited by 26 glowing alphabet moons, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"A-Z Ring\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Majestic resonant fantasy creature vocalization for Librarion (library-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "poisePips": 5,
    "archetypeTags": [
      "Twilight",
      "PoiseBreaker",
      "Flowweaver"
    ],
    "draftCost": 4,
    "pristineTrait": "tr_twi_01"
  }
];

const NEW_MYTHICAL_SEEDS: LexidexSeed[] = [
  {
    dex: 343,
    name: 'Shiftseraph',
    element: 'Volt',
    biome: 'InkwellAbyss',
    keyboardFocus: ['Shift', 'A', 'S', 'D'],
    glyph: '⇧',
    baseWord: 'Shift',
    description: 'Mythical Modifier Titan of Elevation; six-winged golden seraph bearing the rising ⇧ crest.',
    silhouette: 'a radiant six-winged golden electric seraph whose soaring wing-arches frame a luminous \'⇧\'',
    cry: 'Celestial ascending harmonic fanfare sparkling with crisp thunder',
    fierceCry: true,
    evolutionLine: 'myth_shift',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 86, atk: 92, def: 82, spd: 92 },
    poisePips: 5,
    archetypeTags: ['Tempo', 'Flowweaver', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_tmp_06',
    moves: ['vlt_04', 'vlt_09', 'vlt_14', 'uni_10'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 344,
    name: 'Ctrlhydra',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    keyboardFocus: ['c', 't', 'r', 'l'],
    glyph: '⌃',
    baseWord: 'control',
    description: 'Mythical Modifier Titan of Command; three-headed amethyst hydra crowned by ⌃.',
    silhouette: 'a stately three-headed twilight amethyst hydra crowned with floating brass chevrons forming \'⌃\'',
    cry: 'Tri-chord obsidian hydra chorus pulsing with command-key chimes',
    fierceCry: true,
    evolutionLine: 'myth_ctrl',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 90, atk: 92, def: 86, spd: 86 },
    poisePips: 5,
    archetypeTags: ['Twilight', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_twi_06',
    moves: ['glm_04', 'glm_10', 'glm_14', 'glm_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 345,
    name: 'Altchimera',
    element: 'Tide',
    biome: 'InkwellAbyss',
    keyboardFocus: ['a', 'l', 't', 'o'],
    glyph: '⌥',
    baseWord: 'alternate',
    description: 'Mythical Modifier Titan of Divergence; shifting cerulean chimera bearing the forked ⌥ rune.',
    silhouette: 'an ethereal sapphire-and-pearl sea chimera with branching crystal horns shaping a glowing \'⌥\'',
    cry: 'Shifting dual-stream harmonic roar shimmering like tidal prisms',
    fierceCry: true,
    evolutionLine: 'myth_alt',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 88, atk: 90, def: 84, spd: 88 },
    poisePips: 5,
    archetypeTags: ['Deluge', 'Flowweaver', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_del_06',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 346,
    name: 'Tabstrider',
    element: 'Volt',
    biome: 'InkwellAbyss',
    keyboardFocus: ['t', 'a', 'b', 'i'],
    glyph: '⇥',
    baseWord: 'tabulate',
    description: 'Mythical Modifier Titan of Leaps; long-legged lightning kirin bounding cleanly to ⇥ stops.',
    silhouette: 'a swift gilded lightning kirin leaving rhythmic horizontal spark bars tipped with \'⇥\'',
    cry: 'Crisp rhythmic kirin gallop snapping into sudden electric chimes',
    fierceCry: true,
    evolutionLine: 'myth_tab',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 84, atk: 91, def: 80, spd: 94 },
    poisePips: 5,
    archetypeTags: ['Tempo', 'Flowweaver', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_tmp_05',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'vlt_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 347,
    name: 'Enterwyrm',
    element: 'Ember',
    biome: 'InkwellAbyss',
    keyboardFocus: ['e', 'n', 't', 'r'],
    glyph: '↵',
    baseWord: 'enter',
    description: 'Mythical Modifier Titan of Resolve; molten-gold carriage dragon sweeping in a blazing ↵ arc.',
    silhouette: 'a grand scarlet-and-gold mechanical dragon curving its fiery tail into a decisive \'↵\'',
    cry: 'Resounding carriage-return bell roar erupting with blazing embers',
    fierceCry: true,
    evolutionLine: 'myth_enter',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 90, atk: 94, def: 84, spd: 86 },
    poisePips: 5,
    archetypeTags: ['Ignite', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_ign_06',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 348,
    name: 'Spaceleviathan',
    element: 'Tide',
    biome: 'InkwellAbyss',
    keyboardFocus: ['s', 'p', 'a', 'c'],
    glyph: '␣',
    baseWord: 'spacebar',
    description: 'Mythical Modifier Titan of Horizon; vast star-sea leviathan spanning a serene ␣ tide.',
    silhouette: 'a colossal cerulean star-ocean leviathan carrying a broad gleaming ivory horizon bar shaped \'␣\'',
    cry: 'Deep oceanic leviathan song echoing across wide starlit silence',
    fierceCry: true,
    evolutionLine: 'myth_space',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 94, atk: 88, def: 90, spd: 80 },
    poisePips: 5,
    archetypeTags: ['Deluge', 'Bulwark', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_mnd_06',
    moves: ['tid_04', 'tid_10', 'uni_06', 'tid_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 349,
    name: 'Escapheon',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    keyboardFocus: ['e', 's', 'c', 'x'],
    glyph: '⎋',
    baseWord: 'escape',
    description: 'Mythical Modifier Titan of Evasion; phantom moon-panther vanishing through a glowing ⎋ portal.',
    silhouette: 'a sleek midnight-violet phantom panther leaping out of an orbiting silver ring inscribed \'⎋\'',
    cry: 'Whispering phantom panther hiss dissolving into silvery portal chimes',
    fierceCry: true,
    evolutionLine: 'myth_esc',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 84, atk: 93, def: 82, spd: 93 },
    poisePips: 5,
    archetypeTags: ['Twilight', 'Tempo', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_twi_05',
    moves: ['glm_04', 'glm_10', 'glm_14', 'glm_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 350,
    name: 'Capstitan',
    element: 'Terra',
    biome: 'InkwellAbyss',
    keyboardFocus: ['Shift', 'C', 'A', 'P'],
    glyph: '⇪',
    baseWord: 'Capslock',
    description: 'Mythical Modifier Titan of Monuments; jade-granite colossus locked beneath an immovable ⇪ crown.',
    silhouette: 'a monumental jade-and-marble pillar titan wearing a glowing ivory lock-crown stamped \'⇪\'',
    cry: 'Thunderous stone-lock boom resonating with mighty marble chimes',
    fierceCry: true,
    evolutionLine: 'myth_caps',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 94, atk: 90, def: 94, spd: 72 },
    poisePips: 5,
    archetypeTags: ['Bulwark', 'PoiseBreaker', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_blk_06',
    moves: ['ter_04', 'ter_09', 'ter_14', 'ter_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 351,
    name: 'Anagriffin',
    element: 'Volt',
    biome: 'InkwellAbyss',
    keyboardFocus: ['a', 'n', 'g', 'r'],
    glyph: '⇄',
    baseWord: 'anagram',
    description: 'Mythical Wordplay Titan of Rearrangement; puzzle-feathered griffin swapping tiles via ⇄.',
    silhouette: 'a vivid golden-and-cobalt puzzle griffin surrounded by orbiting letter tiles exchanging across \'⇄\'',
    cry: 'Crisp shuffling tile-clack rising into a triumphant electric screech',
    fierceCry: true,
    evolutionLine: 'myth_anagram',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 88, atk: 92, def: 84, spd: 90 },
    poisePips: 5,
    archetypeTags: ['Tempo', 'Flowweaver', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_flw_06',
    moves: ['vlt_04', 'vlt_10', 'vlt_14', 'uni_09'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 352,
    name: 'Acrostag',
    element: 'Terra',
    biome: 'InkwellAbyss',
    keyboardFocus: ['a', 'c', 'r', 'o'],
    glyph: 'A↓',
    baseWord: 'acrostic',
    description: 'Mythical Wordplay Titan of Stanzas; emerald verse-stag whose vertical antler runes read A↓.',
    silhouette: 'a noble emerald-and-gold literary stag with tall stacked parchment antlers spelling \'A↓\'',
    cry: 'Noble harmonic stag horn stepping cleanly down a resonant scale',
    fierceCry: true,
    evolutionLine: 'myth_acrostic',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 92, atk: 88, def: 90, spd: 82 },
    poisePips: 5,
    archetypeTags: ['Bulwark', 'Flowweaver', 'Mender'],
    draftCost: 4,
    pristineTrait: 'tr_blk_05',
    moves: ['ter_04', 'ter_10', 'ter_14', 'ter_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 353,
    name: 'Oxymoroth',
    element: 'Ember',
    biome: 'InkwellAbyss',
    keyboardFocus: ['o', 'x', 'y', 'm'],
    glyph: '±',
    baseWord: 'oxymoron',
    description: 'Mythical Wordplay Titan of Paradox; frost-flame emperor moth balancing fiery ± wings.',
    silhouette: 'a dazzling scarlet-and-ice paradox moth with one blazing wing and one frosted wing framing \'±\'',
    cry: 'Crackling fire-and-ice crystalline trill resonating in dual pitch',
    fierceCry: true,
    evolutionLine: 'myth_oxymoron',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 88, atk: 94, def: 84, spd: 88 },
    poisePips: 5,
    archetypeTags: ['Ignite', 'Flowweaver', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_ign_05',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 354,
    name: 'Sonnetrix',
    element: 'Tide',
    biome: 'InkwellAbyss',
    keyboardFocus: ['s', 'o', 'n', 'e'],
    glyph: '14',
    baseWord: 'sonnet',
    description: 'Mythical Wordplay Titan of Lyric; fourteen-plumed sapphire songbird weaving musical tide-verses.',
    silhouette: 'a luminous sapphire-and-silver songbird phoenix with fourteen trailing lyric plumes forming \'14\'',
    cry: 'Pure lyrical soprano bird-song cascading over liquid harp chords',
    fierceCry: true,
    evolutionLine: 'myth_sonnet',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 90, atk: 90, def: 86, spd: 88 },
    poisePips: 5,
    archetypeTags: ['Deluge', 'Mender', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_mnd_06',
    moves: ['tid_04', 'tid_10', 'tid_14', 'tid_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 355,
    name: 'Haikitsune',
    element: 'Ember',
    biome: 'InkwellAbyss',
    keyboardFocus: ['h', 'a', 'i', 'k'],
    glyph: '5-7-5',
    baseWord: 'haiku',
    description: 'Mythical Wordplay Titan of Cadence; lantern-fox spirit dancing in crisp 5-7-5 ember beats.',
    silhouette: 'a graceful crimson-and-ivory ink-fox spirit surrounded by three floating lanterns reading \'5-7-5\'',
    cry: 'Three crisp poetic fox chimes ringing in exact five-seven-five cadence',
    fierceCry: true,
    evolutionLine: 'myth_haiku',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 86, atk: 93, def: 82, spd: 92 },
    poisePips: 5,
    archetypeTags: ['Ignite', 'Tempo', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_ign_06',
    moves: ['emb_04', 'emb_10', 'emb_14', 'emb_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 356,
    name: 'Foliowyrm',
    element: 'Terra',
    biome: 'InkwellAbyss',
    keyboardFocus: ['f', 'o', 'l', 'i'],
    glyph: '§',
    baseWord: 'folio',
    description: 'Mythical Wordplay Titan of Tomes; gilded parchment-scaled dragon bound by a gleaming § clasp.',
    silhouette: 'an ancient emerald-and-parchment folio dragon with gilt-edged page wings bearing the seal \'§\'',
    cry: 'Grand turning-tome rumble snapping into a resonant brass clasp chime',
    fierceCry: true,
    evolutionLine: 'myth_folio',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 94, atk: 90, def: 92, spd: 78 },
    poisePips: 5,
    archetypeTags: ['Bulwark', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_psb_06',
    moves: ['ter_04', 'ter_10', 'ter_14', 'ter_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 357,
    name: 'Vellumoth',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    keyboardFocus: ['v', 'e', 'l', 'u'],
    glyph: '¶',
    baseWord: 'vellum',
    description: 'Mythical Wordplay Titan of Margins; illuminated parchment moth displaying the silver ¶ pilcrow.',
    silhouette: 'a serene violet-and-cream illuminated vellum moth whose ornate velvet wings glow with \'¶\'',
    cry: 'Soft illuminated-scroll rustle humming with deep twilight bells',
    fierceCry: true,
    evolutionLine: 'myth_vellum',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 90, atk: 92, def: 86, spd: 86 },
    poisePips: 5,
    archetypeTags: ['Twilight', 'Mender', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_twi_06',
    moves: ['glm_04', 'glm_10', 'glm_14', 'glm_16'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 358,
    name: 'Lexemage',
    element: 'Tide',
    biome: 'InkwellAbyss',
    keyboardFocus: ['l', 'e', 'x', 'm'],
    glyph: 'λ',
    baseWord: 'lexeme',
    description: 'Mythical Wordplay Titan of Meaning; crystalline ink-sage conjuring flowing λ roots.',
    silhouette: 'an astral cerulean ink-owl sage floating above liquid crystal rings orbiting a bright \'λ\'',
    cry: 'Crystalline sage chime cascading into deep oceanic harmony',
    fierceCry: true,
    evolutionLine: 'myth_lexeme',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 90, atk: 93, def: 86, spd: 88 },
    poisePips: 5,
    archetypeTags: ['Deluge', 'Flowweaver', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_del_06',
    moves: ['tid_04', 'tid_10', 'tid_14', 'uni_10'],
    wildLevelBand: [28, 30],
  },
  {
    dex: 359,
    name: 'Syntaxion',
    element: 'Gloom',
    biome: 'InkwellAbyss',
    keyboardFocus: ['s', 'y', 'n', 'x'],
    glyph: ';:',
    baseWord: 'syntax',
    description: 'Mythical Wordplay Titan of Grammar; astral obsidian sphinx chaining clauses with ;: stars.',
    silhouette: 'a commanding indigo-and-gold grammar sphinx framed by orbiting punctuation constellations reading \';:\'',
    cry: 'Sovereign astral sphinx call ringing with crisp twin crystal chimes',
    fierceCry: true,
    evolutionLine: 'myth_syntax',
    stage: 3,
    isSolo: true,
    isMythical: true,
    baseStats: { hp: 93, atk: 94, def: 88, spd: 88 },
    poisePips: 6,
    archetypeTags: ['Twilight', 'PoiseBreaker', 'Flowweaver'],
    draftCost: 4,
    pristineTrait: 'tr_twi_06',
    moves: ['glm_04', 'glm_10', 'glm_14', 'uni_10'],
    wildLevelBand: [29, 30],
  },
  {
    dex: 360,
    name: 'Omniscript',
    element: 'Volt',
    biome: 'InkwellAbyss',
    keyboardFocus: ['a', 'z', '0', '9'],
    glyph: 'Ω',
    baseWord: 'omniscript',
    description: 'Apex Prismatic Lexicon Titan #360; radiant sovereign dragon uniting every key, glyph, and rhyme under Ω.',
    silhouette: 'a transcendent prismatic gold-and-starlight sovereign dragon crowned by a radiant orbiting \'Ω\' halo',
    cry: 'Transcendent prismatic dragon chorus ringing like every keycap in harmony',
    fierceCry: true,
    evolutionLine: 'myth_omniscript',
    stage: 3,
    isSolo: true,
    isMythical: true,
    mvp: true,
    baseStats: { hp: 95, atk: 95, def: 92, spd: 94 },
    poisePips: 6,
    archetypeTags: ['Tempo', 'Flowweaver', 'PoiseBreaker'],
    draftCost: 4,
    pristineTrait: 'tr_flw_06',
    moves: ['vlt_04', 'uni_08', 'uni_09', 'uni_10'],
    wildLevelBand: [30, 30],
    paletteSwap: {
      sourceColors: ['#ffd43b', '#38d9ff', '#ff6bd6'],
      pristineColors: ['#ffffff', '#fff078', '#7d5fff'],
    },
  },
];

export const MYTHICAL_MONSTERS: MonsterDefinition[] = [
  ...LEGACY_MYTHICALS_RAW,
  ...NEW_MYTHICAL_SEEDS.map(buildMonster),
];
