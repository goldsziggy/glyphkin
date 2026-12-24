import type { MonsterDefinition } from '../../types/monster.ts';
import { buildMonster, enrichLegacySubRoute, type LexidexSeed } from './shared.ts';

const LEGACY_HOMEROW_RAW: MonsterDefinition[] = [
  {
    "id": "gk_010",
    "dexNumber": 10,
    "name": "Saladon",
    "element": "Terra",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "s",
      "a",
      "d",
      "f"
    ],
    "glyph": "S",
    "baseWord": "salad",
    "description": "Cheerful leafy bowl-critter whose curled lettuce ribbon forms an S.",
    "evolutionLine": "saladon_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 82,
      "atk": 44,
      "def": 52,
      "spd": 42
    },
    "moves": [
      "ter_01",
      "ter_05",
      "ter_11",
      "uni_01"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Saladon, a cheerful leafy terracotta salad-bowl critter with bright eyes on its wooden bowl body, stubby mossy pebble feet, and a tall curled emerald lettuce ribbon rising on top forming the letter S, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant leafy emerald green, warm wooden bowl tan, and cherry-tomato red accents, featuring crisp ruffled lettuce leaves shaped like an S. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance smiling brightly. Top-Right: Dynamic forward leafy-whip lunge tossing small green leaves. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce rustling its lettuce S-crest. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Cheerful little creature squeak mixed with crisp crunchy fresh lettuce rustle and wooden bowl tap, cute 16-bit RPG monster cry, dry studio recording, no music.",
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
      "evolvesTo": "gk_011",
      "minLevel": 8
    },
    "poisePips": 2,
    "archetypeTags": [
      "Bulwark",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_blk_05"
  },
  {
    "id": "gk_011",
    "dexNumber": 11,
    "name": "Salsaur",
    "element": "Terra",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "s",
      "a",
      "d",
      "f"
    ],
    "glyph": "S",
    "baseWord": "salsa",
    "description": "Fiery pepper-and-tomato dino dancing in a spicy S swirl.",
    "evolutionLine": "saladon_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 68,
      "atk": 64,
      "def": 56,
      "spd": 60
    },
    "moves": [
      "ter_02",
      "ter_06",
      "emb_11",
      "ter_11"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Salsaur, a lively spicy pepper-and-tomato mini dinosaur with a terracotta bowl collar, bright emerald scales, and a flaming red chili-pepper ribbon tail swirling into the letter S, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant chili crimson, leafy lime green, and sunlit salsa orange color palette, featuring twin jalapeño horn-crests and spicy steam puffs. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance ready to dance. Top-Right: Dynamic forward spicy tail-whip lunge with tiny pepper sparks. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration salsa dance hop. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Playful energetic mini-dino yip followed by a spicy sizzling pop and crisp maraca rattle, 16-bit RPG monster cry, clean dry studio audio, no music.",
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
    "id": "gk_012",
    "dexNumber": 12,
    "name": "Glassimp",
    "element": "Tide",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "g",
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "G",
    "baseWord": "glass",
    "description": "Sparkling tumbler-imp with a swirling water-curl shaped like G.",
    "evolutionLine": "glassimp_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 48,
      "atk": 50,
      "def": 44,
      "spd": 58
    },
    "moves": [
      "tid_01",
      "tid_05",
      "tid_11",
      "uni_01"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Glassimp, a sparkling crystal drinking-glass tumbler imp with mischievous glowing eyes, tiny aqua feet, and a swirling curled wave of blue water looping out the rim into the shape of the letter G, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant sky aqua, ice cyan, and bright glass white highlights, featuring translucent glass facets and swirling water curls. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance with bubbling water G-swirl. Top-Right: Dynamic forward splash-cast lunge slinging water beads. Bottom-Left: Flinching damage recoil hit frame rattling with squinted eyes. Bottom-Right: Joyful victory celebration spin with sparkling bubbles. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Playful impish giggle chirp blended with a bright crystal drinking glass clink and quick water splash, 16-bit RPG monster cry, clean dry studio audio, no music.",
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
      "evolvesTo": "gk_013",
      "minLevel": 8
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
    "id": "gk_013",
    "dexNumber": 13,
    "name": "Juggadon",
    "element": "Tide",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "g",
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "G",
    "baseWord": "jug",
    "description": "Round clay water-jug hippo whose handle and spout trace a plump G.",
    "evolutionLine": "glassimp_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 72,
      "atk": 58,
      "def": 66,
      "spd": 46
    },
    "moves": [
      "tid_02",
      "tid_06",
      "tid_11",
      "tid_12"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Juggadon, a stout round glazed clay water-jug hippo with a smiling snout, sturdy pottery legs, and a curled earthen handle plus pouring water spout tracing the bold letter G, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant cobalt pottery blue, warm terracotta clay, and bright aqua splash accents, featuring ceramic stripe patterns and a brimming jug crown. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance planted firmly. Top-Right: Dynamic forward tidal spout blast shooting a jet of water. Bottom-Left: Flinching damage recoil hit frame wobbling backward with squinted eyes. Bottom-Right: Joyful victory celebration stomp spraying a cheerful fountain puff. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Friendly deep hollow ceramic jug hoot with a cheerful hippo snort and rushing water glug, 16-bit RPG monster cry, dry studio recording, no music.",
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
    "id": "gk_014",
    "dexNumber": 14,
    "name": "Flaglet",
    "element": "Volt",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "f",
      "a",
      "s",
      "d"
    ],
    "glyph": "F",
    "baseWord": "flag",
    "description": "Zippy pennant-sprite fluttering from a golden pole into a crisp F.",
    "evolutionLine": "flaglet_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 46,
      "atk": 52,
      "def": 40,
      "spd": 68
    },
    "moves": [
      "vlt_01",
      "vlt_05",
      "vlt_11",
      "uni_01"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Flaglet, a zippy floating golden-pole pennant sprite with bright expressive eyes on its sunlit orange-and-gold triangular banner and twin fluttering cloth streamers forming the crisp letter F, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant electric gold, tangerine pennant orange, and crackling yellow static sparks, featuring a gleaming finial orb atop its brass pole. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle hover fluttering briskly as an F. Top-Right: Dynamic forward electric pennant slash with yellow zaps. Bottom-Left: Flinching damage recoil hit frame crumpled back with squinted eyes. Bottom-Right: Joyful victory celebration twirl waving brightly. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Zippy fluttering fabric snap paired with a bright cheerful electric chirp sparkle, tiny playful 16-bit RPG monster cry, clean dry audio, no music.",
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
      "evolvesTo": "gk_015",
      "minLevel": 8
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
    "id": "gk_015",
    "dexNumber": 15,
    "name": "Bannerix",
    "element": "Volt",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "f",
      "a",
      "s",
      "d"
    ],
    "glyph": "F",
    "baseWord": "banner",
    "description": "Proud tournament standard-bird with two crackling lightning streamers forming F.",
    "evolutionLine": "flaglet_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 64,
      "atk": 68,
      "def": 54,
      "spd": 76
    },
    "moves": [
      "vlt_02",
      "vlt_05",
      "vlt_11",
      "vlt_12"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Bannerix, a proud royal tournament standard-bird perched on a gleaming brass lance pole with crisp lightning-etched crimson and gold heraldic wing streamers extending rightward like the letter F, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant lightning gold, royal crimson, and bright electric cyan sparks, featuring a crested falcon head and crackling static feathers. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral proud combat idle stance with F-streamers billowing. Top-Right: Dynamic forward lightning dive strike with golden sparks. Bottom-Left: Flinching damage recoil hit frame with ruffled feathers and squinted eyes. Bottom-Right: Joyful victory celebration wing-spread triumph. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Proud crisp falcon trill combined with a snappy banner whip and bright electric crackle, 16-bit RPG monster cry, dry studio audio, no music.",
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
    "id": "gk_016",
    "dexNumber": 16,
    "name": "Lamplin",
    "element": "Ember",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "l",
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "L",
    "baseWord": "lamp",
    "description": "Cozy bedside desk-lamp gremlin bent at a neat glowing L.",
    "evolutionLine": "lamplin_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 52,
      "atk": 56,
      "def": 46,
      "spd": 52
    },
    "moves": [
      "emb_01",
      "emb_05",
      "emb_11",
      "uni_01"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Lamplin, a cozy brass bedside desk-lamp gremlin with a warm glowing amber lampshade head, bright peeking eyes under the shade, and a bent articulated brass neck and weighted round base forming the neat letter L, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant warm lamp-glow amber, brushed antique brass, and cozy cream shade tones, featuring tiny dangling pull-chain tail and warm light sparks. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance standing in an L-bend. Top-Right: Dynamic forward glowing heat-beam flash from lampshade. Bottom-Left: Flinching damage recoil hit frame tipping backward with squinted eyes. Bottom-Right: Joyful victory celebration hop with bright warm halo gleam. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Cute clicking lamp pull-chain snap followed by a warm playful gremlin chirp and soft incandescent buzz, 16-bit RPG monster cry, dry studio recording, no music.",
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
      "evolvesTo": "gk_017",
      "minLevel": 8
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
    "id": "gk_017",
    "dexNumber": 17,
    "name": "Torchon",
    "element": "Ember",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "l",
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "L",
    "baseWord": "torch",
    "description": "Upright sconce-falcon perched on an iron L-bracket.",
    "evolutionLine": "lamplin_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 66,
      "atk": 70,
      "def": 58,
      "spd": 64
    },
    "moves": [
      "emb_02",
      "emb_06",
      "emb_11",
      "emb_12"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Torchon, a noble glowing iron sconce-falcon with fiery ember plumage standing upright on a wrought-iron L-shaped wall bracket talon base, blazing orange crest rising high, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant torch-flame orange, blazing gold, and forged charcoal iron palette, featuring glowing ember wing tips and iron L-bracket perch. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral upright combat idle stance atop its L-bracket. Top-Right: Dynamic forward blazing flame-swoop attack with embers. Bottom-Left: Flinching damage recoil hit frame reeling back with squinted eyes. Bottom-Right: Joyful victory celebration flare with bright flame crest. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Crisp fiery falcon screech blended with a bold flaming torch whoosh and iron clink, 16-bit RPG monster cry, dry studio recording, no music.",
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
      "Mender"
    ],
    "draftCost": 2,
    "pristineTrait": "tr_ign_06"
  },
  {
    "id": "gk_018",
    "dexNumber": 18,
    "name": "Deskup",
    "element": "Terra",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "d",
      "a",
      "s",
      "f"
    ],
    "glyph": "D",
    "baseWord": "desk",
    "description": "Stubby wooden school-desk pup with a curved D cubby-arch.",
    "evolutionLine": "deskup_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 58,
      "atk": 48,
      "def": 58,
      "spd": 40
    },
    "moves": [
      "ter_01",
      "ter_05",
      "ter_11",
      "uni_01"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Deskup, a stubby adorable wooden school-desk puppy with floppy notebook ears, a curved D-shaped wooden cubby-arch body, stubby wooden chair-leg paws, and a wagging pencil tail, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant warm honey oak wood, chalkboard slate green, and bright brass hinge accents, featuring a friendly puppy grin and crisp D-curve torso. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance with wagging pencil tail. Top-Right: Dynamic forward wooden desk-lid snap lunge. Bottom-Left: Flinching damage recoil hit frame rattling with squinted eyes. Bottom-Right: Joyful victory celebration bounce with happy tongue out. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Adorable playful puppy bark combined with a warm hollow wooden school desk knock and cheerful yip, 16-bit RPG monster cry, clean dry studio recording, no music.",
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
      "evolvesTo": "gk_019",
      "minLevel": 8
    },
    "poisePips": 2,
    "archetypeTags": [
      "Bulwark",
      "PoiseBreaker"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_blk_01"
  },
  {
    "id": "gk_019",
    "dexNumber": 19,
    "name": "Shelfang",
    "element": "Terra",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "d",
      "a",
      "s",
      "f"
    ],
    "glyph": "D",
    "baseWord": "shelf",
    "description": "Wise oak bookcase-bear with a rounded D-arched top.",
    "evolutionLine": "deskup_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 76,
      "atk": 64,
      "def": 74,
      "spd": 44
    },
    "moves": [
      "ter_02",
      "ter_05",
      "ter_11",
      "ter_07"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Shelfang, a wise sturdy oak bookcase-bear with a tall rounded D-arched wooden shelf frame across its back holding tiny colorful miniature books, mossy forest trim, and warm friendly bear eyes, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant warm mahogany oak, mossy forest green, and colorful jewel-toned book spines, featuring strong wooden paws and a stately D-arch silhouette. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral sturdy combat idle stance. Top-Right: Dynamic forward heavy oak-paw ground slam. Bottom-Left: Flinching damage recoil hit frame bracing with squinted eyes. Bottom-Right: Joyful victory celebration chest-pat with happy smile. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Warm gentle bear grumble paired with a resonant heavy oak wood thump and rustling book pages, 16-bit RPG monster cry, clean dry audio, no music.",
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
    "pristineTrait": "tr_blk_02"
  },
  {
    "id": "gk_020",
    "dexNumber": 20,
    "name": "Sashling",
    "element": "Gloom",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "s",
      "a",
      "d",
      "f"
    ],
    "glyph": "S",
    "baseWord": "sash",
    "description": "Floating velvet ribbon-ghost drifting in a smooth S.",
    "evolutionLine": "sashling_line",
    "stage": 1,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 45,
      "atk": 57,
      "def": 46,
      "spd": 52
    },
    "moves": [
      "glm_01",
      "glm_06",
      "glm_11",
      "glm_06"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Sashling, Floating velvet ribbon-ghost drifting in a smooth S, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"S\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Sashling (sash-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
      "evolvesTo": "gk_021",
      "minLevel": 8
    },
    "poisePips": 2,
    "archetypeTags": [
      "Twilight",
      "Mender"
    ],
    "draftCost": 1,
    "pristineTrait": "tr_twi_03"
  },
  {
    "id": "gk_021",
    "dexNumber": 21,
    "name": "Cloakowl",
    "element": "Gloom",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "s",
      "a",
      "d",
      "f"
    ],
    "glyph": "S",
    "baseWord": "cloak",
    "description": "Hooded twilight cape-owl whose hem sweeps into a shadowy S.",
    "evolutionLine": "sashling_line",
    "stage": 2,
    "isSolo": false,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": false,
    "baseStats": {
      "hp": 59,
      "atk": 71,
      "def": 63,
      "spd": 66
    },
    "moves": [
      "glm_02",
      "glm_05",
      "glm_11",
      "glm_15"
    ],
    "wildLevelBand": [
      4,
      6
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Cloakowl, Hooded twilight cape-owl whose hem sweeps into a shadowy S, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant twilight indigo, glowing amethyst violet, starlit silver, and soft cyan color palette, clearly showing its signature \"S\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Energetic medium-sized fantasy creature vocalization for Cloakowl (cloak-themed Gloom monster), mystical twilight chime, soft ghostly coo, and sparkling echo, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_twi_04"
  },
  {
    "id": "gk_022",
    "dexNumber": 22,
    "name": "Dashkit",
    "element": "Volt",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "d",
      "a",
      "s",
      "f"
    ],
    "glyph": "D",
    "baseWord": "dash",
    "description": "Speedy sneaker-fox zipping forward inside a glowing D wind-trail.",
    "evolutionLine": "dashkit_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 54,
      "atk": 60,
      "def": 46,
      "spd": 78
    },
    "moves": [
      "vlt_01",
      "vlt_05",
      "vlt_11",
      "vlt_02"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Dashkit, a speedy lightning sneaker-fox wearing bright red-and-gold high-top winged sneakers, sleek indigo fur, and zipping inside a glowing curved golden D-shaped wind-and-lightning trail, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant electric yellow, sprint crimson, and sleek royal blue color palette, featuring lightning bolt ear tips and dynamic forward lean. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral ready sprinter idle stance with crackling D-wind arc. Top-Right: Dynamic forward supersonic lightning dash lunge. Bottom-Left: Flinching damage recoil hit frame skidding backward with squinted eyes. Bottom-Right: Joyful victory celebration fist-pump jump. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Zippy playful fox yip paired with a quick sneaker squeak and sharp electric whoosh zip, 16-bit RPG monster cry, clean dry studio audio, no music.",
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
    "id": "gk_023",
    "dexNumber": 23,
    "name": "Jarfly",
    "element": "Tide",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "j",
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "J",
    "baseWord": "jar",
    "description": "Tiny firefly-jar sprite with a hooked wire handle forming J.",
    "evolutionLine": "jarfly_solo",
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
      "tid_02",
      "tid_05",
      "tid_11",
      "tid_06"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Jarfly, Tiny firefly-jar sprite with a hooked wire handle forming J, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant cerulean aqua, crystal turquoise, seafoam pearl, and deep sapphire color palette, clearly showing its signature \"J\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Jarfly (jar-themed Tide monster), bubbly crystal water splash and melodic glass-chime trill, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "pristineTrait": "tr_del_06"
  },
  {
    "id": "gk_024",
    "dexNumber": 24,
    "name": "Keyimp",
    "element": "Volt",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      "k",
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": "K",
    "baseWord": "key",
    "description": "Clinking brass skeleton-key imp whose angled teeth form a sharp K.",
    "evolutionLine": "keyimp_solo",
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
      "vlt_01",
      "vlt_05",
      "vlt_11",
      "vlt_05"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Keyimp, Clinking brass skeleton-key imp whose angled teeth form a sharp K, on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style inspired by Sea of Stars and Cassette Beasts with cohesive 64x64 sprite proportions, crisp shading, and retro charm, vibrant radiant lemon gold, electric cyan, brass copper, and bright ivory color palette, clearly showing its signature \"K\" glyph silhouette. Clean 1px dark charcoal outline, no drop shadows, no text labels, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral combat idle stance. Top-Right: Dynamic forward elemental attack pose. Bottom-Left: Flinching damage recoil hit frame with squinted eyes. Bottom-Right: Joyful victory celebration bounce. Strictly 2x2 grid, studio clarity.",
    "cryPrompt": "Tiny playful fantasy creature vocalization for Keyimp (key-themed Volt monster), snappy electric spark zip and cheerful brass-bell chirp, charming 16-bit RPG monster cry, clean dry studio recording, no background music, no reverb tail.",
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
    "id": "gk_025",
    "dexNumber": 25,
    "name": "Halfwisp",
    "element": "Gloom",
    "biome": "HomeRowMeadows",
    "keyboardFocus": [
      ";",
      "a",
      "s",
      "d",
      "f"
    ],
    "glyph": ";",
    "baseWord": "half",
    "description": "Glowing split-moon lantern: a round orb floating above a crescent tail (;).",
    "evolutionLine": "halfwisp_solo",
    "stage": 1,
    "isSolo": true,
    "isStarter": false,
    "isBoss": false,
    "isMythical": false,
    "mvp": true,
    "baseStats": {
      "hp": 58,
      "atk": 64,
      "def": 52,
      "spd": 66
    },
    "moves": [
      "glm_01",
      "glm_05",
      "glm_11",
      "glm_06"
    ],
    "wildLevelBand": [
      2,
      4
    ],
    "visualPrompt": "A professional 2x2 sprite sheet of a single fantasy creature named Halfwisp, a mystical glowing split-moon lantern spirit with a floating round cyan-and-violet moon-orb head hovering cleanly above a curved crescent-comma shadow tail forming a distinct semicolon glyph (;), on a solid flat magenta background (#FF00FF). Crisp 16-bit retro pixel art monster-catcher style, vibrant twilight indigo, luminous cyan moonlight, and soft lavender purple highlights, featuring cute twinkling eyes in the upper orb and delicate starry sparkles. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective. The 2x2 layout contains exactly four evenly spaced distinct action poses: Top-Left: Neutral floating combat idle hover in clean semicolon silhouette. Top-Right: Dynamic forward ghostly crescent moonbeam cast. Bottom-Left: Flinching damage recoil hit frame flickering backward with squinted eyes. Bottom-Right: Joyful victory celebration twirl with glowing stardust. Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.",
    "cryPrompt": "Ethereal cute ghostly chime hum with a soft crystalline whisper shimmer, playful twilight 16-bit RPG monster cry, clean dry studio audio, no music.",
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

const NEW_HOMEROW_SEEDS: LexidexSeed[] = [
  // === 1B: Honeybrook Orchard (G/H reach, gk_133..gk_148) ===
  {
    dex: 133,
    name: 'Gingermite',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'a', 's'],
    glyph: 'G',
    baseWord: 'ginger',
    description: 'Toasty spice-root beetle with warm cinnamon shell plates curled into a G.',
    silhouette: 'a plump toasted-orange spice beetle with glowing ember antennae and a curled \'G\' spiral carapace',
    cry: 'Cozy spice-beetle chirp with a warm crackling pop',
    evolutionLine: 'gingermite_line',
    stage: 1,
    baseStats: { hp: 50, atk: 54, def: 48, spd: 52 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Bulwark'],
    draftCost: 1,
    pristineTrait: 'tr_ign_01',
    moves: ['emb_01', 'emb_05', 'emb_11', 'emb_02'],
    wildLevelBand: [3, 5],
    evolution: { evolvesTo: 'gk_134', minLevel: 12 },
  },
  {
    dex: 134,
    name: 'Gingersnap',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'a', 's'],
    glyph: 'G',
    baseWord: 'gingersnap',
    description: 'Peppy oven-baked orchard turtle snapping fiery G-shaped ginger sparks.',
    silhouette: 'a sturdy amber-glazed orchard snapping turtle with a cracked hearth-cookie shell patterned with \'G\'',
    cry: 'Crisp cookie-shell snap followed by a cheerful ember chuff',
    evolutionLine: 'gingermite_line',
    stage: 2,
    baseStats: { hp: 68, atk: 72, def: 66, spd: 58 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_ign_03',
    moves: ['emb_02', 'emb_06', 'emb_11', 'emb_07'],
    wildLevelBand: [5, 7],
  },
  {
    dex: 135,
    name: 'Gushlet',
    element: 'Tide',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'd', 'f'],
    glyph: 'G',
    baseWord: 'gush',
    description: 'Bubbly brook-spring tadpole whose swirling water-curl tail draws a G.',
    silhouette: 'a round sky-blue spring tadpole with rosy gills and a splashing swirl tail forming the letter \'G\'',
    cry: 'Bubbly brook bloop ending in a bright splash chirp',
    evolutionLine: 'gushlet_line',
    stage: 1,
    baseStats: { hp: 52, atk: 48, def: 50, spd: 56 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_del_01',
    moves: ['tid_01', 'tid_05', 'tid_11', 'tid_02'],
    wildLevelBand: [3, 5],
    evolution: { evolvesTo: 'gk_136', minLevel: 12 },
  },
  {
    dex: 136,
    name: 'Gushotter',
    element: 'Tide',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'd', 'f'],
    glyph: 'G',
    baseWord: 'gushing',
    description: 'Playful orchard river otter juggling a clear G-shaped brook bubble.',
    silhouette: 'a sleek aqua river otter wearing a leafy neck-ruff with a swirling water-ring tail curled into \'G\'',
    cry: 'Joyful otter whistle splashing into cascading brook ripples',
    evolutionLine: 'gushlet_line',
    stage: 2,
    baseStats: { hp: 68, atk: 65, def: 62, spd: 72 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_del_03',
    moves: ['tid_02', 'tid_06', 'tid_12', 'tid_07'],
    wildLevelBand: [5, 7],
  },
  {
    dex: 137,
    name: 'Grovekit',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'j', 'k'],
    glyph: 'G',
    baseWord: 'grove',
    description: 'Moss-eared orchard fawn sporting a budding apple-twig G emblem.',
    silhouette: 'a gentle mossy-green orchard fawn with tiny wooden antlers and a curling leaf-tail shaped like \'G\'',
    cry: 'Soft baby-fawn bleat rustling with orchard leaves',
    evolutionLine: 'grovekit_line',
    stage: 1,
    baseStats: { hp: 56, atk: 50, def: 56, spd: 48 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_blk_01',
    moves: ['ter_01', 'ter_05', 'ter_11', 'ter_02'],
    wildLevelBand: [3, 5],
    evolution: { evolvesTo: 'gk_138', minLevel: 13 },
  },
  {
    dex: 138,
    name: 'Grovestag',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'j', 'k'],
    glyph: 'G',
    baseWord: 'orchard',
    description: 'Orchard-crowned stag with apple-blossom branches curving around a carved G.',
    silhouette: 'a tall emerald-and-bark orchard stag carrying blossoming apple-bough antlers curving into a proud \'G\'',
    cry: 'Warm woody stag call accompanied by shaking fruit boughs',
    evolutionLine: 'grovekit_line',
    stage: 2,
    baseStats: { hp: 74, atk: 68, def: 72, spd: 62 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_blk_04',
    moves: ['ter_02', 'ter_06', 'ter_11', 'ter_08'],
    wildLevelBand: [5, 7],
  },
  {
    dex: 139,
    name: 'Hummlet',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['h', 'g', 'j', 'k'],
    glyph: 'H',
    baseWord: 'hum',
    description: 'Tiny honey-static bumblechick whose twin golden wings form a crisp H.',
    silhouette: 'a fuzzy lemon-yellow orchard bumblechick with striped wings joined by a bright spark bar forming \'H\'',
    cry: 'Tiny musical bee-chirp buzzing in a cheerful major chord',
    evolutionLine: 'hummlet_line',
    stage: 1,
    baseStats: { hp: 46, atk: 54, def: 44, spd: 66 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_01',
    moves: ['vlt_01', 'vlt_05', 'vlt_11', 'vlt_02'],
    wildLevelBand: [3, 5],
    evolution: { evolvesTo: 'gk_140', minLevel: 12 },
  },
  {
    dex: 140,
    name: 'Hummbird',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['h', 'g', 'j', 'k'],
    glyph: 'H',
    baseWord: 'honeybee',
    description: 'Dazzling nectar-dart hummingbird humming through orchard blossoms in an H pattern.',
    silhouette: 'a radiant golden-striped hummingbird with twin static ribbon tails bridged by a glowing \'H\' rune',
    cry: 'Rapid shimmering wing-thrill snapping into a sweet treble note',
    evolutionLine: 'hummlet_line',
    stage: 2,
    baseStats: { hp: 60, atk: 70, def: 54, spd: 82 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_03',
    moves: ['vlt_02', 'vlt_07', 'vlt_12', 'vlt_06'],
    wildLevelBand: [5, 7],
  },
  {
    dex: 141,
    name: 'Hushmoth',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['h', 'g', 'l', ';'],
    glyph: 'H',
    baseWord: 'hush',
    description: 'Velvet dusk moth resting on apple bark with soft lavender H wing markings.',
    silhouette: 'a fluffy violet dusk moth with wide velvety wings marked by two glowing pillars forming an \'H\'',
    cry: 'Quiet papery moth flutter with a dreamy lavender chime',
    evolutionLine: 'hushmoth_line',
    stage: 1,
    baseStats: { hp: 50, atk: 52, def: 48, spd: 56 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_twi_02',
    moves: ['glm_01', 'glm_05', 'glm_11', 'glm_02'],
    wildLevelBand: [3, 5],
    evolution: { evolvesTo: 'gk_142', minLevel: 13 },
  },
  {
    dex: 142,
    name: 'Hollowowl',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['h', 'g', 'l', ';'],
    glyph: 'H',
    baseWord: 'hollow',
    description: 'Tree-hollow sentinel owl whose pale brow tufts frame a lantern-lit H.',
    silhouette: 'a round indigo tree-hollow owl with glowing amber eyes and arched ear tufts forming an \'H\' crest',
    cry: 'Gentle hollow wood-flute hoot echoing through twilight leaves',
    evolutionLine: 'hushmoth_line',
    stage: 2,
    baseStats: { hp: 68, atk: 68, def: 64, spd: 66 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_twi_03',
    moves: ['glm_02', 'glm_06', 'glm_12', 'glm_07'],
    wildLevelBand: [5, 7],
  },
  {
    dex: 143,
    name: 'Hearthpup',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['h', 'g', 'a', 'f'],
    glyph: 'H',
    baseWord: 'hearth',
    description: 'Warm orchard sheepdog pup whose fluffy collar embers trace a tidy H.',
    silhouette: 'a friendly russet cinder-puppy with glowing biscuit paws and twin flame-ears linked like an \'H\'',
    cry: 'Happy puppy arf puffing a soft crackle of warm hearth sparks',
    evolutionLine: 'hearthpup_line',
    stage: 1,
    baseStats: { hp: 54, atk: 55, def: 48, spd: 55 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_01', 'emb_05', 'emb_11', 'emb_02'],
    wildLevelBand: [3, 5],
    evolution: { evolvesTo: 'gk_144', minLevel: 13 },
  },
  {
    dex: 144,
    name: 'Hearthound',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['h', 'g', 'a', 'f'],
    glyph: 'H',
    baseWord: 'hotcake',
    description: 'Loyal orchard-watch hound radiating bonfire warmth from its H-plated collar.',
    silhouette: 'a noble copper-furred hearth hound wearing an iron-and-ember collar forged into a glowing \'H\'',
    cry: 'Brave hound bark bursting with lively chimney-fire crackles',
    evolutionLine: 'hearthpup_line',
    stage: 2,
    baseStats: { hp: 72, atk: 74, def: 64, spd: 68 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_03', 'emb_06', 'emb_12', 'emb_07'],
    wildLevelBand: [5, 7],
  },
  {
    dex: 145,
    name: 'Honeycub',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['h', 'g', 'a', 's'],
    glyph: 'H',
    baseWord: 'honey',
    description: 'Cheerful orchard bear cub carrying a hexagonal honeycomb stamped with H.',
    silhouette: 'a chubby caramel-and-moss bear cub hugging a golden honeycomb shield engraved with a bold \'H\'',
    cry: 'Playful bear-cub grumble followed by a sticky honey-pot pop',
    evolutionLine: 'honeycub_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 64, atk: 58, def: 62, spd: 46 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_02',
    moves: ['ter_01', 'ter_05', 'ter_11', 'uni_04'],
    wildLevelBand: [4, 7],
  },
  {
    dex: 146,
    name: 'Gillnewt',
    element: 'Tide',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'd', 'l'],
    glyph: 'G',
    baseWord: 'gill',
    description: 'Speckled stream newt whose feathery teal gills curl gently into a G.',
    silhouette: 'a bright cyan brook newt with ruffled coral-blue gill frills and a looped tail shaping the letter \'G\'',
    cry: 'Tiny wet amphibian peep splashing in shallow orchard water',
    evolutionLine: 'gillnewt_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 56, atk: 56, def: 52, spd: 64 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_del_02',
    moves: ['tid_01', 'tid_05', 'tid_11', 'tid_03'],
    wildLevelBand: [4, 7],
  },
  {
    dex: 147,
    name: 'Glintbug',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['g', 'h', 'f', 'j'],
    glyph: 'G',
    baseWord: 'glint',
    description: 'Sunbeam firefly darting across apple rows with a G-shaped lantern tail.',
    silhouette: 'a sparkly golden firefly beetle with translucent lightning wings and a glowing \'G\' lantern abdomen',
    cry: 'Crisp electric cricket-chirp twinkling like a brass bell',
    evolutionLine: 'glintbug_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 50, atk: 60, def: 46, spd: 72 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_flw_01',
    moves: ['vlt_01', 'vlt_05', 'vlt_11', 'uni_02'],
    wildLevelBand: [4, 7],
  },
  {
    dex: 148,
    name: 'Hazefern',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    subRoute: '1B',
    keyboardFocus: ['h', 'g', 'a', 'l'],
    glyph: 'H',
    baseWord: 'haze',
    description: 'Shy orchard fern-spirit unfurling twilight fronds that lean into an H.',
    silhouette: 'a floating violet mist-sprite wrapped in curled silver fern fronds framing a soft glowing \'H\'',
    cry: 'Breezy leafy sigh twinkling with tiny twilight windchimes',
    evolutionLine: 'hazefern_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 58, atk: 56, def: 56, spd: 58 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 1,
    pristineTrait: 'tr_mnd_01',
    moves: ['glm_01', 'glm_05', 'glm_11', 'uni_03'],
    wildLevelBand: [4, 7],
  },

  // === 1C: Double-Key Terraces (ll/ss/ff doubles, gk_149..gk_164) ===
  {
    dex: 149,
    name: 'Hillpup',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['l', 's', 'f', 'a'],
    glyph: 'LL',
    baseWord: 'hill',
    description: 'Pebble-footed meadow sheepdog pup with twin upright LL ear-tufts.',
    silhouette: 'a sturdy grassy-backed terrace pup with pebble paws and twin standing sandstone ears forming \'LL\'',
    cry: 'Energetic terrace puppy bark bouncing off grassy stone steps',
    evolutionLine: 'hillpup_line',
    stage: 1,
    baseStats: { hp: 55, atk: 52, def: 56, spd: 48 },
    poisePips: 2,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 1,
    pristineTrait: 'tr_blk_02',
    moves: ['ter_01', 'ter_05', 'ter_11', 'ter_02'],
    wildLevelBand: [4, 6],
    evolution: { evolvesTo: 'gk_150', minLevel: 13 },
  },
  {
    dex: 150,
    name: 'Hillram',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['l', 's', 'f', 'a'],
    glyph: 'LL',
    baseWord: 'valley',
    description: 'Terrace-leaping mountain ram whose twin stone-stepped horns echo LL.',
    silhouette: 'a muscular mossy mountain ram with terraced limestone armor and twin stepped horns shaped like \'LL\'',
    cry: 'Sturdy ram snort followed by two sharp hoof-stomps on stone',
    evolutionLine: 'hillpup_line',
    stage: 2,
    baseStats: { hp: 74, atk: 72, def: 76, spd: 56 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_psb_02',
    moves: ['ter_02', 'ter_06', 'ter_11', 'ter_07'],
    wildLevelBand: [6, 8],
  },
  {
    dex: 151,
    name: 'Rillfrog',
    element: 'Tide',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['l', 's', 'f', 'd'],
    glyph: 'LL',
    baseWord: 'rill',
    description: 'Terrace-pool treefrog splashing twin LL water ribbons as it hops.',
    silhouette: 'a bright turquoise terrace frog with droplet cheeks and twin trailing water-stream ribbons forming \'LL\'',
    cry: 'Twin bubbly frog ribbits echoing down terraced brook steps',
    evolutionLine: 'rillfrog_line',
    stage: 1,
    baseStats: { hp: 52, atk: 50, def: 48, spd: 58 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_del_01',
    moves: ['tid_01', 'tid_05', 'tid_11', 'tid_02'],
    wildLevelBand: [4, 6],
    evolution: { evolvesTo: 'gk_152', minLevel: 13 },
  },
  {
    dex: 152,
    name: 'Swelltoad',
    element: 'Tide',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['l', 's', 'f', 'd'],
    glyph: 'LL',
    baseWord: 'swell',
    description: 'Pond-king waterfall toad booming harmonic ripples marked with LL.',
    silhouette: 'a plump cobalt cascade toad with lily-pad shoulders and twin waterfall crest streams shaping \'LL\'',
    cry: 'Deep resonant toad croak rolling over a splashing waterfall',
    evolutionLine: 'rillfrog_line',
    stage: 2,
    baseStats: { hp: 76, atk: 66, def: 68, spd: 56 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_del_04',
    moves: ['tid_02', 'tid_06', 'tid_12', 'tid_07'],
    wildLevelBand: [6, 8],
  },
  {
    dex: 153,
    name: 'Mossling',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['s', 'l', 'f', 'k'],
    glyph: 'SS',
    baseWord: 'moss',
    description: 'Sleepy twilight stone-moss sprite trailing twin misty SS curls.',
    silhouette: 'a tiny lavender-and-slate moss sprite hugging a pebble with twin curling mist wisps shaped like \'SS\'',
    cry: 'Soft whispering double-hiss purring like evening dew',
    evolutionLine: 'mossling_line',
    stage: 1,
    baseStats: { hp: 54, atk: 48, def: 54, spd: 46 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Bulwark'],
    draftCost: 1,
    pristineTrait: 'tr_twi_02',
    moves: ['glm_01', 'glm_05', 'glm_11', 'glm_02'],
    wildLevelBand: [4, 6],
    evolution: { evolvesTo: 'gk_154', minLevel: 13 },
  },
  {
    dex: 154,
    name: 'Mossloth',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['s', 'l', 'f', 'k'],
    glyph: 'SS',
    baseWord: 'blossom',
    description: 'Dreamy moon-moss sloth draped in glowing SS star-vine ribbons.',
    silhouette: 'a gentle indigo-furred moon sloth draped in glowing twilight moss vines curving into twin \'SS\' loops',
    cry: 'Slow mellow sloth hum shimmering with soft dusk chimes',
    evolutionLine: 'mossling_line',
    stage: 2,
    baseStats: { hp: 78, atk: 62, def: 72, spd: 48 },
    poisePips: 3,
    archetypeTags: ['Twilight', 'Mender'],
    draftCost: 2,
    pristineTrait: 'tr_mnd_03',
    moves: ['glm_02', 'glm_06', 'glm_12', 'glm_07'],
    wildLevelBand: [6, 8],
  },
  {
    dex: 155,
    name: 'Puffkin',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['f', 'l', 's', 'a'],
    glyph: 'FF',
    baseWord: 'puff',
    description: 'Fluffy warm-ash chick puffing twin FF smoke-rings whenever it hops.',
    silhouette: 'a round fiery-orange ember puff-chick with double-crested flame feathers shaped like \'FF\'',
    cry: 'Double warm puff-peep popping like toasted marshmallows',
    evolutionLine: 'puffkin_line',
    stage: 1,
    baseStats: { hp: 48, atk: 56, def: 44, spd: 58 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Tempo'],
    draftCost: 1,
    pristineTrait: 'tr_ign_01',
    moves: ['emb_01', 'emb_05', 'emb_11', 'emb_02'],
    wildLevelBand: [4, 6],
    evolution: { evolvesTo: 'gk_156', minLevel: 13 },
  },
  {
    dex: 156,
    name: 'Puffdrake',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['f', 'l', 's', 'a'],
    glyph: 'FF',
    baseWord: 'saffron',
    description: 'Saffron-maned terrace drake breathing twin FF ribbons of golden fire.',
    silhouette: 'a lively saffron-and-crimson little drake with a fluffy ember mane and twin flame-wings etched with \'FF\'',
    cry: 'Playful double-burst drake roar snapping with crisp flame puffs',
    evolutionLine: 'puffkin_line',
    stage: 2,
    baseStats: { hp: 66, atk: 76, def: 58, spd: 70 },
    poisePips: 3,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_ign_04',
    moves: ['emb_03', 'emb_06', 'emb_12', 'emb_07'],
    wildLevelBand: [6, 8],
  },
  {
    dex: 157,
    name: 'Buzzlet',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['z', 's', 'f', 'l'],
    glyph: 'ZZ',
    baseWord: 'buzz',
    description: 'Zingy terrace bee-sparkler zipping between clover beds in ZZ zigzags.',
    silhouette: 'a plump yellow static bee-critter with copper stripes and twin jagged lightning wings forming \'ZZ\'',
    cry: 'Double zippy electric buzz ending in a cheerful tiny ding',
    evolutionLine: 'buzzlet_line',
    stage: 1,
    baseStats: { hp: 46, atk: 55, def: 44, spd: 68 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 1,
    pristineTrait: 'tr_tmp_01',
    moves: ['vlt_01', 'vlt_05', 'vlt_11', 'vlt_02'],
    wildLevelBand: [4, 6],
    evolution: { evolvesTo: 'gk_158', minLevel: 13 },
  },
  {
    dex: 158,
    name: 'Fizzwasp',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['z', 's', 'f', 'l'],
    glyph: 'ZZ',
    baseWord: 'fizz',
    description: 'Effervescent sparkling wasp crackling with twin ZZ terrace bolts.',
    silhouette: 'a sleek gold-and-navy spark wasp with translucent lightning blades and glowing \'ZZ\' arc antennae',
    cry: 'Sharp fizzing electric trills snapping into double static arcs',
    evolutionLine: 'buzzlet_line',
    stage: 2,
    baseStats: { hp: 60, atk: 74, def: 52, spd: 84 },
    poisePips: 3,
    archetypeTags: ['Tempo', 'PoiseBreaker'],
    draftCost: 2,
    pristineTrait: 'tr_tmp_04',
    moves: ['vlt_02', 'vlt_06', 'vlt_12', 'vlt_07'],
    wildLevelBand: [6, 8],
  },
  {
    dex: 159,
    name: 'Shellpip',
    element: 'Tide',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['l', 's', 'f', 'j'],
    glyph: 'LL',
    baseWord: 'shell',
    description: 'Bashful brook snail peeking from a pearly shell fluted with LL ridges.',
    silhouette: 'a cute aqua brook snail carrying a gleaming pearl-blue double-ridged shell etched with \'LL\'',
    cry: 'Tiny musical shell clink with a gentle water-drop chirp',
    evolutionLine: 'shellpip_line',
    stage: 1,
    baseStats: { hp: 56, atk: 46, def: 60, spd: 42 },
    poisePips: 2,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 1,
    pristineTrait: 'tr_del_02',
    moves: ['tid_01', 'tid_05', 'tid_11', 'tid_02'],
    wildLevelBand: [4, 6],
    evolution: { evolvesTo: 'gk_160', minLevel: 13 },
  },
  {
    dex: 160,
    name: 'Shellcrest',
    element: 'Tide',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['l', 's', 'f', 'j'],
    glyph: 'LL',
    baseWord: 'scallop',
    description: 'Crested scallop knight gliding along terraced pools behind twin LL shields.',
    silhouette: 'a heroic cerulean scallop-crab knight wielding twin fluted pearl shells bearing glowing \'LL\' crests',
    cry: 'Crisp double-shell clap followed by a bright aquatic fanfare',
    evolutionLine: 'shellpip_line',
    stage: 2,
    baseStats: { hp: 72, atk: 66, def: 78, spd: 54 },
    poisePips: 3,
    archetypeTags: ['Deluge', 'Bulwark'],
    draftCost: 2,
    pristineTrait: 'tr_blk_02',
    moves: ['tid_02', 'tid_06', 'tid_13', 'tid_07'],
    wildLevelBand: [6, 8],
  },
  {
    dex: 161,
    name: 'Fluffox',
    element: 'Ember',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['f', 'l', 's', 'd'],
    glyph: 'FF',
    baseWord: 'fluff',
    description: 'Cloud-tailed cinnamon fox warming chilled hands with twin FF fur puffs.',
    silhouette: 'a ridiculously fluffy apricot ember-fox with twin glowing ribbon tails curled into \'FF\' flourishes',
    cry: 'Cheerful fluffy fox yip ending in a cozy double ember sigh',
    evolutionLine: 'fluffox_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 58, atk: 62, def: 52, spd: 68 },
    poisePips: 2,
    archetypeTags: ['Ignite', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_ign_02',
    moves: ['emb_01', 'emb_05', 'emb_12', 'emb_03'],
    wildLevelBand: [5, 8],
  },
  {
    dex: 162,
    name: 'Cliffgoat',
    element: 'Terra',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['f', 'l', 's', 'd'],
    glyph: 'FF',
    baseWord: 'cliff',
    description: 'Sure-footed stone terrace kid leaping ledges with crisp FF horn ridges.',
    silhouette: 'a nimble slate-and-moss terrace mountain goat with twin hooked brass-stone horns shaping \'FF\'',
    cry: 'Plucky mountain-kid bleat punctuating two crisp stone hoof taps',
    evolutionLine: 'cliffgoat_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 62, atk: 60, def: 64, spd: 58 },
    poisePips: 3,
    archetypeTags: ['Bulwark', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_blk_03',
    moves: ['ter_02', 'ter_05', 'ter_11', 'ter_03'],
    wildLevelBand: [5, 8],
  },
  {
    dex: 163,
    name: 'Glasswing',
    element: 'Volt',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['s', 'l', 'f', 'a'],
    glyph: 'SS',
    baseWord: 'glass',
    description: 'Crystal-winged terrace dragonfly refracting golden SS light-beams.',
    silhouette: 'a shimmering golden dragonfly with stained-glass wings veined with glowing \'SS\' lightning lines',
    cry: 'Crystalline glass-chime flutter snapping with a bright spark',
    evolutionLine: 'glasswing_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 52, atk: 64, def: 48, spd: 78 },
    poisePips: 2,
    archetypeTags: ['Tempo', 'Flowweaver'],
    draftCost: 2,
    pristineTrait: 'tr_flw_02',
    moves: ['vlt_01', 'vlt_05', 'vlt_12', 'vlt_02'],
    wildLevelBand: [5, 8],
  },
  {
    dex: 164,
    name: 'Tasselcat',
    element: 'Gloom',
    biome: 'HomeRowMeadows',
    subRoute: '1C',
    keyboardFocus: ['s', 'l', 'f', 'k'],
    glyph: 'SS',
    baseWord: 'tassel',
    description: 'Velvet-collared terrace cat swishing two braided SS silk tails at dusk.',
    silhouette: 'a sleek plum-violet terrace cat with golden scarf tassels and twin braided tails looping into \'SS\'',
    cry: 'Smooth purring cat meow accented by a silky double swish',
    evolutionLine: 'tasselcat_solo',
    stage: 1,
    isSolo: true,
    baseStats: { hp: 58, atk: 64, def: 54, spd: 68 },
    poisePips: 2,
    archetypeTags: ['Twilight', 'Tempo'],
    draftCost: 2,
    pristineTrait: 'tr_twi_01',
    moves: ['glm_01', 'glm_06', 'glm_11', 'glm_02'],
    wildLevelBand: [5, 8],
  },
];

export const HOMEROW_MONSTERS: MonsterDefinition[] = [
  ...enrichLegacySubRoute(LEGACY_HOMEROW_RAW, '1A'),
  ...NEW_HOMEROW_SEEDS.map(buildMonster),
];
