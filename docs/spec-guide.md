# **Glyphkin — Game Design, 120-Monster Spec-Guide & Asset Pipeline**

* **Distribution Model:** 100% Standalone HTML5/TypeScript Game (portable Vite \+ Phaser 3 / Canvas 2D bundle, packaged as glyphkin.zip for web browsers or sideloading into XploreOS)  
* **Target Performance Baseline:** Locked 60fps on 2015 Retina MacBook Pro (Intel i915) and modern desktop browsers  
* **Locked Roster Scope:** 120 Monsters (16-Monster MVP Vertical Slice \-\> 120-Monster Full Release)  
* **ElevenLabs Studio Budget:** 700,000 Credits (Audio \+ Image-First Sprite Sheets \+ Phase 3 Animation Reserve)

# **Section 1: Executive Pitch & Core Loop**

## **Genre & High Concept**

* **Genre:** 2D Top-Down Monster-Catcher RPG / Typing Action  
* **Core Pitch:** Explore a world where wild creatures (Glyphkin) are sculpted from living language and orthographic runes. Battle, out-type, and capture 120 creatures by mastering touch typing—where every geographical biome maps directly to an organic physical keyboard tier and syncs natively with XploreOS's underlying Keyboard Meadow developmental telemetry.

## **Core Gameplay Loop**

1. **Explore:** Navigate an expansive 2D tile-based overworld using standard WASD or Arrow Keys. Wild Glyphkin roam visibly across the terrain with deterministic wandering patterns; there are zero random invisible encounters, ensuring young learners maintain strategic agency over their pacing and encounter selection.  
2. **Battle (Active Typing Battle / ATB):** Engage in dynamic real-time encounters. Cast elemental moves, parry oncoming hostile attacks, and execute high-tempo combos entirely by typing displayed lexical runes. Menus, cursor pointing, and mouse clicking are eliminated from combat—the keyboard is the sole controller.  
3. **Capture (Soul-Binding):** When a wild Glyphkin's health pool is depleted to \<=30% HP, typing the keyword `CATCH` engages the Soul-Binding sequence. Players must cleanly enter an escalating 3-word Chant inside a continuously contracting circular Binding Ring. Captures completed with zero typos award a permanent **Pristine Bond** (+5% base combat speed and an exclusive shimmering palette sparkle).  
4. **Grow & Evolve:** Nurture your active party through earned encounter experience points paired with milestone typing achievements (e.g., maintaining 98%+ accuracy streaks across consecutive battles, achieving 50-keystroke combos without backspacing). Overcome 6 dedicated Scribe Masters across the realm to prove full typographic mastery.

# **Section 2: Standalone Architecture, XploreOS Sideloading & Open MCP API**

## **Engine Selection: Phaser 3 / PixiJS vs. Godot 4**

The implementation runtime is locked to **Phaser 3 or PixiJS \+ TypeScript** (with an automatic hardware Canvas 2D fallback) housed within `packages/starter-games/glyphkin/`.

* **The Godot 4 Native Boundary:** Native Linux Godot binaries execute as autonomous Sway Wayland client windows. Hitting this boundary introduces compositing seams against the parent Tauri DOM, disrupting system modal overlays, breaking virtual window parenting, and complicating touch/display server pass-through.  
* **The Godot HTML5 / WASM Friction:** WebAssembly browser exports from Godot incur a 20–35 MB cold-boot payload. Furthermore, managing the dual Cross-Origin Opener Policy (COOP) and Cross-Origin Embedder Policy (COEP) headers required for multithreaded SharedArrayBuffer execution introduces severe instability on older Mesa graphics stacks, specifically 2015-era Intel i915 Iris graphics chips.  
* **The Web-Native Canvas Advantage:** Phaser 3 runs directly inside the Tauri v2 Webview2/WebKit container with zero inter-process IPC overhead, initial assets stream under 4 MB, and memory allocation remains pinned beneath 120 MB total resident set size.

## **Decoupled Standalone Design (Zero Hard-Baked OS Economy)**

* **Independent Web Game:** Glyphkin is engineered as a fully decoupled standalone web application with zero hard-coded XploreOS coin systems, enforced screen-time locks, or platform-level Parent PIN dialogs.  
* **Client-Side Persistence:** Game saves, encounter history, custom word dictionaries, and learner statistics persist locally in standard browser IndexedDB with native JSON import and export capability.  
* **XploreOS Sideloading Pipeline:** The game is compiled into a portable `glyphkin.zip` bundle and sideloaded directly via the XploreOS App Sideloader / GamesLibrary. Any platform coin costs, Learn economy payouts, or daily session constraints are managed externally by the parent operating system wrapper without dirtying core gameplay logic.  
* **Neutral Host Event Bus (`window.GlyphkinHost` / `postMessage`):** The runtime emits generic milestone events (`glyphkin:milestone` with types *battle\_won*, *monster\_caught*, *pristine\_bond*, *boss\_defeated*, *accuracy\_95\_streak*) over a clean event bus. External platform adapters (like XploreOS or third-party LMS containers) can subscribe freely to award achievements or log telemetry without introducing OS dependencies into the game engine.

## **Open MCP Content & Coaching API (`window.GlyphkinAPI` \+ JSON-RPC over postMessage / Local WebSocket)**

Glyphkin exposes an extensible Model Context Protocol (MCP) interface allowing local AI tutors, teachers, and content authors to observe gameplay, adjust tutoring pacing, and inject custom monsters or curriculum word packs in real time:

| Namespace | Method Signature | Role | Operational Description |
| :---- | :---- | :---- | :---- |
| **Observe** | `state.getSnapshot()` | Read | Returns active screen (overworld \| battle \| capture), active monster, HP, Flow, visible move words, and player rolling WPM / weak-key error map. |
| **Observe** | `content.listPacks()` | Read | Lists all loaded word packs, monsters, moves, and biomes (base \+ MCP-injected mods). |
| **Coach** | `game.setPacing({ cozyMode, tempoScale })` | Tutor | Toggles Cozy Mode or adjusts Adaptive Tempo live. |
| **Coach** | `dictionary.queueNextWords(words[])` | Tutor | Queues specific practice words for the next battle turn (e.g., weekly spelling lists). |
| **Author / Edit** | `content.upsertWordPack(packJson)` | Content | Adds or updates a custom word dictionary pack (persisted in IndexedDB). |
| **Author / Edit** | `content.upsertMonster(monsterJson)` | Content | Injects or edits a custom monster (stats, element, moveset, base64/URL 2x2 sprite sheet, cry audio URL) into the live Lexidex. |
| **Author / Edit** | `content.upsertBiomeTable(biomeId, spawns[])` | Content | Edits which monsters and word packs spawn in a biome so an MCP can author custom typing quests on the fly. |
| **Author / Edit** | `content.exportModPack() / importModPack(zip)` | Content | Exports/imports all MCP-created content as a portable JSON/ZIP mod bundle. |

# **Section 3: World Curriculum, Elements & Locked 120-Monster Roster Structure**

## **World Biomes \= Typing Curriculum**

| Biome Index | Biome Name | Physical Keyboard Focus | Target Vocabulary Examples | Environmental & Pedagogical Context |
| :---- | :---- | :---- | :---- | :---- |
| **Biome 1** | Home-Row Meadows | A S D F J K L ; | *lad, flask, fall, dash, salsa, salad, flash* | Starter plains teaching anchored index resting positions and baseline rhythm. |
| **Biome 2** | Canopy Reach | Top Row (Q W E R T Y U I O P) | *quirk, swoop, plume, tower, hyper, tree* | High vertical leaps training upper finger extensions without wrist drift. |
| **Biome 3** | Sunken Caverns | Bottom Row (Z X C V B N M) | *zinc, cavern, magma, crumb, cabin, marble* | Subterranean caverns requiring tight downward contractions and thumb control. |
| **Biome 4** | Twin-Peak Citadel | Capitalization (Left/Right Shift) | *Excalibur, Polaris, Orion, Aegis, Valkyrie* | Mountain fortress drills enforcing opposing-hand Shift key discipline. |
| **Biome 5** | Clockwork Foundry | Numbers & Symbols (1-0, \! ? \-) | *gear-9, \#valve, \[40-rpm\], \!overheat, reset-0* | Industrial puzzle matrix reinforcing upper numeric reach and punctuation. |
| **Biome 6** | The Inkwell Abyss | Full Lexicon & Rare Bigrams | *quizzical, juxtapose, rhythm, sphynx, zephyr* | Endgame oceanic void mastering full keyboard agility and irregular vocabulary. |

* **Pedagogical Toggles:** Includes an optional **Veteran Mode** (unlocks full-dictionary generation globally from minute one), **Adaptive Tempo** (dynamically throttles monster attack timers based on moving average WPM), and a **Cozy Mode** (disables the ATB timer entirely, creating a relaxed turn-based encounter structure for younger learners).

## **The 5 Elemental Typing Twists**

* **Ember (Fire):** Volatile, explosive kinetics. Words are short (3–5 letters) but accompanied by a rapid sizzle timer. Hesitation causes the letters to combust, resetting the combo meter.  
* **Tide (Water):** Flowing linguistic mechanics. Words are long and rhythmic (7–11 letters), specifically curated to induce an alternating left-right hand cadenced flow across the keyboard.  
* **Volt (Electric):** Erratic, high-frequency signals. Incorporates challenging double consonants, complex letter pairings (*zz*, *qu*, *xy*), and abrupt rhythm interruptions.  
* **Terra (Earth):** Reinforced, armored bulk. Monsters are shielded by stone plates that can only be cracked by typing words prefixed with strict Shift capitalizations or segmented by hyphens.  
* **Gloom (Shadow):** Perceptual distortion. Word runes visibly fade into partial transparency midway through typing, forcing learners to rely entirely on muscle memory and true touch-typing habits.

## **Locked 120-Monster Cast Breakdown**

| Category | Line & Archetype Breakdown | Stage Distribution | Total Monsters |
| :---- | :---- | :---- | :---- |
| **Starter Lines** | 3 Evolutionary Lines (Ember, Tide, Terra) | 3 Stages each (Base \-\> Mid \-\> Final) | 9 Monsters |
| **Biome Wilds** | 6 Biomes x 16 Wild Monsters each | Balanced mix of 2-stage, 3-stage, and rare standalones | 96 Monsters |
| **Scribe Master Aces** | 1 Legendary Archetype per Biome Gym | Standalone Apex Evolutions | 6 Monsters |
| **Lexicon Mythicals** | The Inkwell Abyss Core & Endgame Trials | Mythical Standalones (Apex Orthographic Avatars) | 9 Monsters |
| **Total Roster** | **Complete Production Cast** | **Locked Global Scope** | **120 Monsters** |

* **MVP Vertical Slice Scope (Phase 1):** Locked strictly to **16 Monsters** (3 Base Starters \+ 12 Home-Row Meadows Wild Creatures \+ 1 Scribe Master Gym Boss).

# **Section 4: Asset Creation Pipeline (Sprite-Sheet-First MVP)**

## **Technical Sprite Specification**

* **Battle Cell Canvas:** Rendered at 64x64 px native resolution, scaled integer 2x (128x128 px) or 3x (192x192 px) in-engine via nearest-neighbor filtering (`image-rendering: pixelated`).  
* **Overworld Translation:** Battle idle frames downscaled to 32x32 px utilizing a lightweight runtime sine-wave hop tween, eliminating secondary overworld image generation overhead.  
* **Unified Master Palette:** Quantized strictly across a 64-color shared master palette (derived from classic Resurrect 64 principles) ensuring visual cohesion across all artists and pipelines.  
* **2x2 Master Sprite Layout:** Each generation delivers 4 uniform frames across a 128x128 canvas:  
  * **Top-Left (Frame 0):** Neutral Idle (3/4 battle stance, facing left).  
  * **Top-Right (Frame 1):** Attack Action (dynamic lunge, elemental projection).  
  * **Bottom-Left (Frame 2):** Damage Flinch (recoil compression, eye squint).  
  * **Bottom-Right (Frame 3):** Victory / Capture (triumphant hop, celebratory pose).  
* **Engine-Driven Juice:** Static sprite efficiency is augmented via code-level tweens: squash-and-stretch breathing cycles, screen-shake, localized white silhouette flashes on hit, and modular elemental particle overlays.

## **Single Source of Truth (`monsters.json` Schema)**

```
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "GlyphkinDefinition",
  "type": "object",
  "required": [
    "id",
    "name",
    "element",
    "biome",
    "keyboardFocus",
    "evolutionLine",
    "stage",
    "visualPrompt",
    "cryPrompt",
    "anchor",
    "paletteSwap",
    "animations"
  ],
  "properties": {
    "id": { "type": "string", "pattern": "^gk_[0-9]{3}$" },
    "name": { "type": "string" },
    "element": { "type": "string", "enum": ["Ember", "Tide", "Volt", "Terra", "Gloom"] },
    "biome": { "type": "string", "enum": ["HomeRowMeadows", "CanopyReach", "SunkenCaverns", "TwinPeakCitadel", "ClockworkFoundry", "InkwellAbyss"] },
    "keyboardFocus": { "type": "array", "items": { "type": "string" } },
    "evolutionLine": { "type": "string" },
    "stage": { "type": "integer", "minimum": 1, "maximum": 3 },
    "visualPrompt": { "type": "string" },
    "cryPrompt": { "type": "string" },
    "anchor": { "type": "boolean" },
    "paletteSwap": {
      "type": "object",
      "properties": {
        "sourceColors": { "type": "array", "items": { "type": "string" } },
        "pristineColors": { "type": "array", "items": { "type": "string" } }
      }
    },
    "animations": {
      "type": "object",
      "properties": {
        "idle": { "type": "array", "items": { "type": "integer" } },
        "attack": { "type": "array", "items": { "type": "integer" } },
        "hit": { "type": "array", "items": { "type": "integer" } },
        "happy": { "type": "array", "items": { "type": "integer" } }
      }
    }
  }
}
```

## **Automated Asset Compiler Pipeline (`scripts/build-sprites.mjs`)**

1. **Grid Dissection:** Slices the raw 128x128 px composite image into four discrete 64x64 px quadrants.  
2. **Background Keying:** Detects pure magenta (`#FF00FF`), strips it to full alpha transparency, and removes semi-transparent color bleeding along contour borders.  
3. **Foot Baseline Anchoring:** Scans each frame from bottom to top, locates the lowest non-transparent pixel cluster, and translates the sprite vertically so its contact point locks precisely to `y = 58`. This eliminates vertical wobbling during animation switches.  
4. **Palette Quantization & Shiny Processing:** Clamps raw outputs to the master 64-color palette, generating a secondary **Pristine Bond** variant by remapping primary tonal ramps to complementary shimmering hues.  
5. **Atlas Packaging:** Compiles clean frames into a lossless WebP sprite atlas (`public/assets/monsters/<id>.webp`, \~8–15 KB), generates a Phaser/PixiJS texture JSON atlas, extracts an anti-aliased 48x48 px Lexidex thumbnail, and constructs a solid charcoal silhouette for unencountered compendium entries.

## **Visual Quality Assurance & Audio Standards**

* **The "Sprite Bench":** A dedicated developer harness renders every compiled monster concurrently across all 4 XploreOS theme backdrops (*Obsidian*, *Toybox*, *Fieldcraft*, *Maker*) with an active `y = 58` baseline overlay, validating legibility and contrast.  
* **Audio Engineering Constraints:** All acoustic outputs are encoded to single-channel Mono 48 kHz Opus wrapped in `.ogg` containers, loudness-normalized to `-18 LUFS`, with leading silent buffers truncated beneath 4 milliseconds. Maximum payload per combat cue or creature vocalization must remain \<= 8 KB.

# **Section 5: ElevenLabs 700,000-Credit Master Budget (120 Monsters)**

## **Baseline Model Rate Assumptions**

* **SFX v3 Engine:** Billed at 40 credits per second when passing an explicit `duration_seconds` argument (compared to the 200-credit flat rate for unbounded prompts).  
* **Eleven Music Engine:** Billed at \~900 credits per minute of synthesized audio.  
* **Text-to-Speech:** Billed at 1 credit/character (Studio Standard) and 0.5 credits/character (Flash / Turbo APIs).  
* **Sprite Generation:** 1K resolution imagery modeled at 500 credits baseline per generation (evaluated across 200 cr fast and 1,000 cr premium sensitivities).

## **Phase 1 — Playable MVP Budget (16 Monsters, Direct 2x2 Sheets)**

| Line Item | Volume & Scope Parameters | Rate Metric | Credit Cost |
| :---- | :---- | :---- | :---- |
| **Style-Lock R\&D** | 3 Starter Anchors \+ Systematic Style Iteration | Iterative Generations | 20,000 cr |
| **MVP Sprite Sheets** | 16 Monsters x 4 generation iterations avg | 500 cr / image | 32,000 cr |
| **Shared MVP Art** | 3 Biomes, 1 Overworld Set, 1 VFX Sheet, 1 Cover | 36 image generations | 18,000 cr |
| **Creature Vocalizations** | 16 Monsters x 1.0s x 3 takes | 40 cr / sec | 1,920 cr |
| **Core Foley & UI SFX** | 30 Unique Action Effects x 1.5s x 3 takes | 40 cr / sec | 5,400 cr |
| **Soundtrack Suite** | 3 Full Biome Tracks x 2 min x 3 takes | 900 cr / min | 16,200 cr |
| **Narrative & Tutorial VO** | 10,000 Characters x 1.5 takes | 1.0 cr / char | 15,000 cr |
| **MVP Subtotal** | **16 Fully Playable Monsters \+ Complete Core Systems** | **Phase 1 Total** | **108,520 cr (\~15.5%)** |

## **Phase 2 — Full 120-Monster Expansion (104 Additional Monsters)**

| Line Item | Volume & Scope Parameters | Rate Metric | Credit Cost |
| :---- | :---- | :---- | :---- |
| **Remaining Sprite Sheets** | 104 Monsters x 3 iterations avg (312 images) | 500 cr / img baseline | 156,000 cr |
| **Remaining Biome Art** | 3 Biome Sets, 2 Boss Arenas, 2 UI/VFX Sheets | 30 images @ 500 cr | 15,000 cr |
| **Remaining Cries** | 104 Monsters x 1.0s x 3 takes | 40 cr / sec | 12,480 cr |
| **Combat & World Foley** | 30 Advanced Combat/Status Effects x 1.5s x 3 takes | 40 cr / sec | 5,400 cr |
| **Expanded Soundtrack** | 7 Biome Loops x 2 min x 3 takes | 900 cr / min | 37,800 cr |
| **Expanded Lexidex VO** | 50,000 Characters x 1.5 takes (Hybrid Flash/Studio) | \~0.67 cr / char | 50,000 cr |
| **Phase 2 Subtotal** | **104 Additional Monsters \+ Full World Assets** | **Phase 2 Total** | **276,680 cr (\~39.5%)** |

## **Cumulative Financial Summary & Strategic Reserves**

| Allocation Tier | Credit Expenditure | Percentage of 700k Allocation |
| :---- | :---- | :---- |
| **Phase 1: 16-Monster Vertical Slice** | 108,520 cr | 15.5% |
| **Phase 2: 104-Monster Full World Expansion** | 276,680 cr | 39.5% |
| **Shipped Production Total (120 Monsters)** | **385,200 cr** | **55.0%** |
| **Phase 3: Animation Reserve & Ecosystem Polish** | **314,800 cr** | **45.0%** |

* **Phase 3 Strategic Reserve (314,800 cr):** Retained specifically for image-to-video multi-frame animation upgrades locked exclusively to the 9 Apex Bosses (3 Final Starter Evolutions \+ 6 Scribe Master Aces), supplemental OS-level acoustic soundscapes, and future expansion packs.

## **Credit-Protection Rules**

1. **Constrain Dimensions:** Force `Variations = 1` and lock image generation resolution strictly to 1K square.  
2. **Deterministic SFX Timing:** Always pass explicit `duration_seconds: 1.0` to the SFX v3 API; unbounded generations burn 5x the credit rate.  
3. **Pilot Style Gates:** Validate the 3 Starter Anchors on the Sprite Bench across all four desktop themes before batch-generating the remaining roster.  
4. **Visual Anchoring:** Use locked starter sheets as image reference inputs for subsequent lines to decrease reroll rates by an estimated 50%.  
5. **Asset Persistence:** Commit all generated audio stems and raw textures directly into repository storage (`packages/starter-games/glyphkin/assets`) to safeguard against rolling subscription expiration limits.

# **Section 6: Proposed Production Prompts**

## **1\. Master 2x2 Monster Sprite Sheet Prompt Template**

*Parameters: Aspect Ratio 1:1, Resolution 1K, Variations 1, Model: Image Gen (Pixel Art Style-Locked).*

```
A professional 2x2 sprite sheet of a single fantasy creature named [MONSTER_NAME], [SPECIES_DESCRIPTION], on a solid flat magenta background (#FF00FF). 
Crisp 16-bit retro pixel art monster-catcher style, vibrant [ELEMENT_COLORS] color palette, featuring [SIGNATURE_FEATURE]. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective.
The 2x2 layout contains exactly four evenly spaced distinct action poses:
Top-Left: Neutral combat idle stance.
Top-Right: Dynamic physical lunge or forward elemental attack pose.
Bottom-Left: Flinching damage recoil hit frame with squinted eyes.
Bottom-Right: Joyful victory celebration bounce or captured pose.
Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.
```

### **Production Example: Starter \#1 — Ashkit**

```
A professional 2x2 sprite sheet of a single fantasy creature named Ashkit, a playful glowing cinder-kitten with molten charcoal fur and pointed ember ears whose flame-arch tail forms the letter A, on a solid flat magenta background (#FF00FF). 
Crisp 16-bit retro pixel art monster-catcher style, vibrant fiery orange and warm amber yellow color palette, featuring a flickering candle-ember tip on its tail and glowing crimson ear tufts. Clean 1px dark charcoal outline, no drop shadows, no text, no dividing grid lines. Facing left in 3/4 battle perspective.
The 2x2 layout contains exactly four evenly spaced distinct action poses:
Top-Left: Neutral combat idle stance with A-shaped tail flame flickering upward.
Top-Right: Dynamic forward claw lunge with miniature fire spark particles.
Bottom-Left: Flinching damage recoil hit frame recoiling backward.
Bottom-Right: Joyful victory celebration pose sitting upright with a happy expression.
Perfect integer pixel art, high contrast, studio clarity, strictly 2x2 grid.
```

## **2\. Hero Pose \-\> 2x2 Sheet Image-to-Image Refinement Prompt**

*Usage: Option B pipeline for Starters and Scribe Bosses using a single concept hero frame as visual input.*t  
Expand this exact character concept into a balanced 2x2 sprite sheet on a solid flat magenta background (\#FF00FF).  
Maintain identical color palette, proportions, 1px dark outline, and 16-bit pixel art density as the reference image.  
Arrange four evenly spaced poses facing left:  
Top-Left: Neutral idle battle stance.  
Top-Right: Forward offensive attack thrust.  
Bottom-Left: Hurt flinch reaction frame.  
Bottom-Right: Victory cheer pose.  
No grid lines, no background bleed, perfectly separated sprites.

````

### 3. Biome Battle Backdrop Prompt Template
*Parameters: Aspect Ratio 16:9, Style: Pixel Art Scenic, Variations 1.*

```text
Widescreen 16:9 battle backdrop for a 16-bit retro monster-catcher RPG depicting [BIOME_NAME], [ENVIRONMENTAL_DETAILS]. 
Soft low-contrast pixel art style, calm atmospheric perspective, painterly background values that allow bright 64x64 foreground sprites to pop clearly. Subdued [COLOR_PALETTE] tones. 
Flat walkable battle terrain in foreground, beautiful environmental depth in background. Zero characters, zero UI elements, no text, clean landscape art.
````

### **Production Example: Home-Row Meadows**

t  
Widescreen 16:9 battle backdrop for a 16-bit retro monster-catcher RPG depicting Home-Row Meadows, a serene sunlit rolling grassland dotted with ancient carved stone tablets resembling keyboard keys.  
Soft low-contrast pixel art style, calm atmospheric perspective, painterly background values that allow bright 64x64 foreground sprites to pop clearly. Subdued meadow greens, warm honey sunlight, and soft sky blue tones.  
Flat grassy clearing in the foreground, distant gentle rolling hills and peaceful clouds in background. Zero characters, zero UI elements, no text, clean landscape art.

````

### 4. GameOpenBox 2:3 Cartridge Cover Art Prompt

```text
Vertical 2:3 key art box cover for an indie educational fantasy monster-catcher RPG titled Glyphkin. 
Front cover composition featuring three charismatic starter creatures—Ashkit (fiery cinder-kitten with an A-shaped flame arch), Flaskit (bouncy glass water-flask otter with an S-shaped splash-tail), and Pebblin (sturdy mossy river-stone critter with a D-curved shell)—standing triumphantly on an ancient stone plaza surrounded by glowing mystical typographic runes. 
Dynamic lighting, lush painterly 16-bit inspired digital illustration style, rich color saturation, magical aura. Generous clean negative space at the upper third to allow placement of a game logo. No typography, no UI badges, no barcodes.
````

## **5\. ElevenLabs SFX v3 Monster Cry Prompts**

*Parameters: Model: ElevenLabs SFX v3, `duration_seconds: 1.0`.*

* **Template Formula:**

```
[size/temperament] fantasy creature vocalization, [elemental texture], playful 16-bit RPG monster cry, clean studio recording, no background music, no reverb tail.
```

* **Ashkit (Ember Starter):**

```
Tiny playful kitten chirp squeak ending in a sharp crackling ember sizzle, cute fantasy monster cry, clean studio recording, no music, dry audio.
```

* Flaskit **(Tide Starter):**

```
Gentle playful otter chirp with a crisp glass-flask pop and bubbly water splash, cute creature vocalization, clean studio capture, zero background noise.
```

* Pebblin **(Terra Starter):**

```
Friendly miniature critter churr combined with two smooth river pebbles clacking together, warm monster cry, dry acoustic recording.
```

## **6\. ElevenLabs SFX v3 Core Typing & Combat Foley Prompts**

*Parameters: Model: ElevenLabs SFX v3, `duration_seconds: 1.0–1.5`.*

* **Mechanical Keystroke Thock:**

```
Deep satisfying mechanical keyboard keystroke bottoming out, lubricated custom tactile switch, acoustic studio room sound, crisp click.
```

* **High Combo Chime:**

```
Glistening crystalline bell chime resonance, rising harmonic musical note, sparkling achievement cue, clean sample.
```

* **Perfect Defensive Parry:**

```
Sharp high-pitched metallic blade deflection clink, bright acoustic parry chime, punchy impact, zero echo.
```

* **Binding Ring Pulse:**

```
Pulsing ethereal energy hum contracting inward, hypnotic science-fantasy magical ring whoosh, focused bass sweep.
```

* **Successful Capture Fanfare:**

```
Short 4-note ascending chiptune victory fanfare, triumphant retro RPG level-up sting, bright synthetic bells, charming celebration.
```

## **7\. ElevenLabs Music Biome Soundtrack Prompts**

*Parameters: Model: ElevenLabs Music, `loop: true`, Target Duration: 2:00, Instrumental.*

* **Home-Row Meadows Biome Loop:**

```
Loopable cozy 16-bit RPG overworld theme, gentle acoustic guitars, light chiptune arpeggios, warm marimba melodies, and light hand percussion. Peaceful, curious, steady 92 BPM walking rhythm, nostalgic handheld adventure soundtrack, no vocals.
```

* **Scribe Master Gym Boss Battle:**

```
Loopable dynamic retro RPG boss battle theme, driving 128 BPM typing rhythm, driving synth bassline, rapid melodic chiptune square-wave leads, dramatic orchestral brass stabs, intense academic showdown, energetic and focused, no vocals.
```

# **Section 7: Immediate Next Steps & Folder Organization**

## **Drive & Monorepo Folder Structure**

```
packages/starter-games/glyphkin/
├── docs/
│   └── spec-guide.md                   # This master production specification document
├── public/
│   ├── assets/
│   │   ├── monsters/                   # Compiled WebP sheets (<id>.webp + <id>.json)
│   │   ├── icons/                      # 48x48 px Lexidex compendium icons
│   │   ├── audio/
│   │   │   ├── cries/                  # Normalized Mono 48kHz Opus cries
│   │   │   ├── sfx/                    # UI and combat foley cues
│   │   │   └── music/                  # 2-minute seamless biome loops
│   │   └── backgrounds/                # 16:9 pixel art battle stages
│   └── manifest.json                   # XploreOS game package manifest
├── scripts/
│   ├── build-sprites.mjs               # Node.js + sharp slicing and anchoring compiler
│   └── test-audio-levels.mjs           # Automated -18 LUFS normalization validator
├── src/
│   ├── scenes/                         # Phaser 3 / PixiJS scene controllers
│   ├── telemetry/                      # Keyboard Meadow & Compass MCP hooks
│   └── data/
│       └── monsters.json               # Single source of truth monster definitions
└── tests/
    └── sprite-bench.html               # 4-theme visual validation matrix harness
```

## **Production Execution Roadmap**

1. **Style Anchor Lock:** Generate the 3 base Starter 2x2 sprite sheets (Ashkit, Flaskit, Pebblin) using the Master 2x2 Monster Prompt. Verify silhouette balance and color density.  
2. **Build Toolchain Initialization:** Implement `scripts/build-sprites.mjs` using Node.js and `sharp`. Construct the `sprite-bench.html` test harness to verify transparency keying, `y = 58` baseline locking, and palette quantization across Obsidian, Toybox, Fieldcraft, and Maker themes.  
3. **Phase 1 Production Run:** Execute generations for the remaining 13 MVP monsters, 3 biome backgrounds, and the core audio foley suite, staying strictly within the projected 108,520 credit limit.  
4. **Platform Integration:** Scaffold `packages/starter-games/glyphkin/` within the monorepo, connecting standard typing events directly to `xploreos-sdk.js`, establishing the Keyboard Meadow error-key hook, and registering module metadata inside `GameOpenBox`.

# **Section 8: Locked 120-Monster Lexidex (Object/Typing-Word \+ Monster Cast)**

*Design Rule: Every Glyphkin fuses a real everyday object or typing word with a classic monster-catcher creature suffix (-kit, \-ling, \-imp, \-don, \-rex, \-wyrm, \-wisp, \-golem), and its primary silhouette forms its signature Alphabet/Symbol glyph at 64x64 pixel art.*

## **Subsection 8.1: The 3 Starter Evolution Lines (\#001–\#009 · 9 Monsters — Anchored to A, S, D on Home Row)**

| ID | Monster Name | Stage | Element | Glyph | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| \#001 | **Ashkit (★ MVP)** | Stage 1 | Ember | A | ash | Playful glowing cinder-kitten with pointed ember ears and a flame-arch forming A. |
| \#002 | **Candling** | Stage 2 | Ember | A | candle | Cheeky wax-knight with a tall A-shaped flame hood and wax-drip cape. |
| \#003 | **Lanternox** | Stage 3 | Ember | A | lantern | Regal brass hearth-ox whose peaked iron frame and horns form a blazing A. |
| \#004 | **Flaskit (★ MVP)** | Stage 1 | Tide | S | flask | Bouncy glass water-flask otter with a swirling S-shaped splash-tail and cork hat. |
| \#005 | **Kettling** | Stage 2 | Tide | S | kettle | Plump copper tea-kettle drake with a curled S-spout puffing steam. |
| \#006 | **Fountadon** | Stage 3 | Tide | S | fountain | Majestic garden-fountain dragon streaming twin S-curved waterfalls. |
| \#007 | **Pebblin (★ MVP)** | Stage 1 | Terra | D | pebble | Sturdy mossy river-stone critter with a crisp D-curved shell and bright eyes. |
| \#008 | **Bouldor** | Stage 2 | Terra | D | boulder | Armored moss-golem carrying a heavy D-shaped cliff buckler. |
| \#009 | **Castledon** | Stage 3 | Terra | D | castle | Towering stone-keep tortoise whose arched gatehouse and turret silhouette form D. |

## **Subsection 8.2: Biome 1 — Home-Row Meadows (\#010–\#025 · 16 Wild Monsters · Focus: A S D F G H J K L ;)**

| ID | Monster Name | Stage | Element | Glyph | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| \#010 | **Saladon (★ MVP)** | 1 | Terra | S | salad | Cheerful leafy bowl-critter whose curled lettuce ribbon forms an S. |
| \#011 | **Salsaur (★ MVP)** | 2 | Terra | S | salsa | Fiery pepper-and-tomato dino dancing in a spicy S swirl. |
| \#012 | **Glassimp (★ MVP)** | 1 | Tide | G | glass | Sparkling tumbler-imp with a swirling water-curl shaped like G. |
| \#013 | **Juggadon (★ MVP)** | 2 | Tide | G | jug | Round clay water-jug hippo whose handle and spout trace a plump G. |
| \#014 | **Flaglet (★ MVP)** | 1 | Volt | F | flag | Zippy pennant-sprite fluttering from a golden pole into a crisp F. |
| \#015 | **Bannerix (★ MVP)** | 2 | Volt | F | banner | Proud tournament standard-bird with two crackling lightning streamers forming F. |
| \#016 | **Lamplin (★ MVP)** | 1 | Ember | L | lamp | Cozy bedside desk-lamp gremlin bent at a neat glowing L. |
| \#017 | **Torchon (★ MVP)** | 2 | Ember | L | torch | Upright sconce-falcon perched on an iron L-bracket. |
| \#018 | **Deskup (★ MVP)** | 1 | Terra | D | desk | Stubby wooden school-desk pup with a curved D cubby-arch. |
| \#019 | **Shelfang (★ MVP)** | 2 | Terra | D | shelf | Wise oak bookcase-bear with a rounded D-arched top. |
| \#020 | **Sashling** | 1 | Gloom | S | sash | Floating velvet ribbon-ghost drifting in a smooth S. |
| \#021 | **Cloakowl** | 2 | Gloom | S | cloak | Hooded twilight cape-owl whose hem sweeps into a shadowy S. |
| \#022 | **Dashkit (★ MVP)** | Solo | Volt | D | dash | Speedy sneaker-fox zipping forward inside a glowing D wind-trail. |
| \#023 | **Jarfly** | Solo | Tide | J | jar | Tiny firefly-jar sprite with a hooked wire handle forming J. |
| \#024 | **Keyimp** | Solo | Volt | K | key | Clinking brass skeleton-key imp whose angled teeth form a sharp K. |
| \#025 | **Halfwisp (★ MVP)** | Solo | Gloom | ; | half | Glowing split-moon lantern: a round orb floating above a crescent tail (;). |

## **Subsection 8.3: Biome 2 — Canopy Reach (\#026–\#041 · 16 Wild Monsters · Focus: Top Row Q–P)**

| ID | Monster Name | Stage | Element | Glyph | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| \#026 | **Quillip** | 1 | Volt | Q | quill | Feathered ink-bird curled around a round ink-pot with its nib sticking out like Q. |
| \#027 | **Quiverex** | 2 | Volt | Q | quiver | Ringed leather arrow-quiver hawk with a diagonal feather-tail forming Q. |
| \#028 | **Whistling** | 1 | Volt | W | whistle | Breezy brass pea-whistle swallow whose double-peaked wings trace W. |
| \#029 | **Windmillon** | 2 | Volt | W | windmill | Sky-sailing wooden windmill crane whose crossed sails frame a bold W. |
| \#030 | **Enveling** | 1 | Tide | E | envelope | Folded paper-mail glider with three stacked flap-lines forming E. |
| \#031 | **Postawing** | 2 | Tide | E | postcard | Stamped airmail-manta with three glowing sky-stripes forming E. |
| \#032 | **Ropeling** | 1 | Terra | R | rope | Knotted climbing-rope gecko whose looped head and tail form R. |
| \#033 | **Laddrax** | 2 | Terra | R | ladder | Agile rope-ladder monkey-drake leaning into a sturdy R. |
| \#034 | **Towerowl** | 1 | Terra | T | tower | Lookout watchtower owl with wide wooden eaves forming a crisp T. |
| \#035 | **Treehusk** | 2 | Terra | T | treehouse | Cozy canopy treehouse guardian balancing a broad leafy T roof. |
| \#036 | **Pillowisp** | 1 | Tide | P | pillow | Fluffy cloud-pillow puffin with a looped feather-tuft forming P. |
| \#037 | **Parajelly** | 2 | Tide | P | parachute | Drifting canopy parachute-jellyfish whose dome and cord trace P. |
| \#038 | **Yoyozap** | Solo | Volt | Y | yoyo | Spinning wooden yoyo-sprite whose twin string-arms shoot upward in a Y. |
| \#039 | **Umbrelling** | Solo | Tide | U | umbrella | Upside-down rain-umbrella boat critter floating gently like a U. |
| \#040 | **Iciclix** | Solo | Tide | I | icicle | Shimmering crystal icicle-dragonfly hovering straight as an I. |
| \#041 | **Opalorb** | Solo | Ember | O | opal | Floating sunlit opal ring-sprite glowing as a perfect O. |

## **Subsection 8.4: Biome 3 — Sunken Caverns (\#042–\#057 · 16 Wild Monsters · Focus: Bottom Row Z–M)**

| ID | Monster Name | Stage | Element | Glyph | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| \#042 | **Zippling** | 1 | Volt | Z | zipper | Snappy brass zipper-gecko with a jagged Z-bent tail. |
| \#043 | **Zigzagon** | 2 | Volt | Z | zigzag | Crackling crystal cave-lizard whose spine bolts in a bright Z. |
| \#044 | **Zeppelix** | 3 | Volt | Z | zeppelin | Cavern airship-drake ringed with Z-shaped lightning fins. |
| \#045 | **Boxcrab** | 1 | Terra | X | box | Sturdy wooden crate-crab with crossed iron straps (X) on its lid. |
| \#046 | **Toolboxer** | 2 | Terra | X | toolbox | Heavy red metal toolbox-beetle wielding crossed wrench-mandibles (X). |
| \#047 | **Coinbug** | 1 | Ember | C | coin | Gleaming crescent gold-coin scarab curving into a shiny C. |
| \#048 | **Crowndrake** | 2 | Ember | C | crown | Jeweled royal crown-dragon curled into a glowing C halo. |
| \#049 | **Vaseling** | 1 | Terra | V | vase | Painted clay cave-vase critter with flared V handles. |
| \#050 | **Vaultodon** | 2 | Terra | V | vault | Heavy stone treasure-vault guardian with a V-chevron door. |
| \#051 | **Bellimp** | 1 | Volt | B | bell | Chiming brass handbell-imp with twin rounded sound-rings forming B. |
| \#052 | **Bongolem** | 2 | Volt | B | bongo | Twin-drummed cavern bongo-golem stacked into a sturdy B. |
| \#053 | **Nestling** | 1 | Gloom | N | nest | Glowing cave-twig nestling with diagonal firefly trails forming N. |
| \#054 | **Nightlume** | 2 | Gloom | N | nightlight | Gentle plug-in cavern nightlight-owl projecting a soft cyan N. |
| \#055 | **Matchimp** | 1 | Ember | M | match | Plucky matchstick-imp with twin forked flame-ears forming M. |
| \#056 | **Magmaram** | 2 | Ember | M | magma | Bubbling lava-ram whose twin glowing horns trace a bold M. |
| \#057 | **Meteorox** | 3 | Ember | M | meteor | Craggy space-rock titan crowned with a blazing M crater-ridge. |

## **Subsection 8.5: Biome 4 — Twin-Peak Citadel (\#058–\#073 · 16 Wild Monsters · Focus: Capitalization / Shift)**

| ID | Monster Name | Stage | Element | Glyph | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| \#058 | **Squiret** | 1 | Terra | S (Serif) | Squire | Plucky wooden-shield page-cub wearing a carved serifed S tunic. |
| \#059 | **Knighton** | 2 | Terra | K (Serif) | Knight | Silver-armored citadel knight-beast whose plumed helm and lance form K. |
| \#060 | **Princeling** | 1 | Ember | P (Crown) | Prince | Velvet-cloaked heraldic cub carrying a looped gold P standard. |
| \#061 | **Monarchon** | 2 | Ember | M (Crown) | Monarch | Noble marble-lion wearing a towering gilded M crown. |
| \#062 | **Riverot** | 1 | Tide | R (Serif) | River | Flowing ribbon-otter curving around a stone bridge in a crisp R. |
| \#063 | **Oceanodon** | 2 | Tide | O (Serif) | Ocean | Crowned wave-whale circling a compass-ring shaped like O. |
| \#064 | **Bridgling** | 1 | Terra | B (Pillar) | Bridge | Twin-arched stone bridge-turtle stacked like a sturdy B. |
| \#065 | **Fortrex** | 2 | Terra | F (Pillar) | Fortress | Battlemented mountain citadel-golem shaped like a tall Roman F. |
| \#066 | **Sparkhawk** | 1 | Volt | V (Chevron) | Spark | Silver lightning-falcon diving in a sharp V chevron. |
| \#067 | **Thundor** | 2 | Volt | T (Chevron) | Thunder | Storm-cloud anvil-eagle with broad hammer-wings forming T. |
| \#068 | **Glacikub** | 1 | Tide | G (Serif) | Glacier | Frost-cub wearing a curved G-shaped icicle collar. |
| \#069 | **Everestix** | 2 | Tide | E (Serif) | Everest | Snow-capped peak-yeti with three terraced ice-ledges forming E. |
| \#070 | **Shiftwing** | Solo | Volt | Shift Arrow | Shift | Luminous winged keycap-valkyrie shaped literally like the Shift arrow. |
| \#071 | **Atlasaur** | Solo | Terra | A (Serif) | Atlas | Living brass globe-and-stand dino whose stand forms A. |
| \#072 | **Polarisk** | Solo | Volt | P (Star) | Polaris | Gleaming North-Star compass sprite with a bright P halo. |
| \#073 | **Captorix** | Solo | Gloom | C (Serif) | Captain | Twilight tricorne-hat & spyglass sprite curving into a bold C. |

## **Subsection 8.6: Biome 5 — Clockwork Foundry (\#074–\#089 · 16 Wild Monsters · Focus: Numbers 0–9 & Symbols)**

| ID | Monster Name | Stage | Element | Glyph | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| \#074 | **Zerowisp** | Solo | Gloom | 0 | zero | Floating brass stopwatch-wisp with a glowing hollow 0 face. |
| \#075 | **Onebot** | Solo | Volt | 1 | one | Copper battery-bot standing tall as a sleek 1\. |
| \#076 | **Twoswan** | Solo | Tide | 2 | two | Wind-up brass swan-boat whose arched neck forms a graceful 2\. |
| \#077 | **Threedrake** | Solo | Ember | 3 | three | Triple-coil brass toaster-drake whose heating pipes loop into 3\. |
| \#078 | **Fourclaw** | Solo | Terra | 4 | four | Bronze drafting-caliper crab angled into a crisp 4\. |
| \#079 | **Fivesting** | Solo | Ember | 5 | five | Clockwork kitchen-timer scorpion whose curled tail forms 5\. |
| \#080 | **Sixnail** | Solo | Tide | 6 | six | Brass steam-whistle snail whose spiral pipe curls into 6\. |
| \#081 | **Sevencrane** | Solo | Volt | 7 | seven | Tall mechanical crane-arm bot bent sharply like a 7\. |
| \#082 | **Eightgear** | Solo | Terra | 8 | eight | Twin-gear iron beetle whose interlocking rings form an 8\. |
| \#083 | **Ninetail** | Solo | Gloom | 9 | nine | Brass magnifying-glass cat curled neatly into a 9\. |
| \#084 | **Bangbell** | Solo | Ember | \! | bang | Bouncing brass alarm-bell imp hovering above its glowing clapper (\!). |
| \#085 | **Riddling** | Solo | Gloom | ? | riddle | Clockwork puzzle-hook sprite perched over a spinning marble (?). |
| \#086 | **Minusmole** | Solo | Terra | \- | minus | Flat brass bubble-level mole shaped like a sturdy horizontal \-. |
| \#087 | **Waffloid** | Solo | Terra | \# | waffle | Cast-iron waffle-bot whose toasted grid shell forms a crisp \#. |
| \#088 | **Pretzelot** | Solo | Tide | & | pretzel | Golden twisted pretzel-otter tied into a cheerful & knot. |
| \#089 | **Snailmat** | Solo | Volt | @ | snailmail | Copper-wire mail-snail whose stamped spiral shell traces @. |

## **Subsection 8.7: Biome 6 — The Inkwell Abyss (\#090–\#105 · 16 Wild Monsters · Focus: Full Keyboard & Rare Combos)**

| ID | Monster Name | Stage | Element | Glyph | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| \#090 | **Bubblix** | 1 | Tide | B | bubble | Twin-stacked iridescent soap-bubble jellyfish forming B. |
| \#091 | **Whirlwyrm** | 2 | Tide | W | whirlpool | Swirling abyssal vortex-eel weaving a glowing W crest. |
| \#092 | **Trophimp** | 1 | Volt | T | trophy | Gleaming two-handled golden trophy-imp shaped like T. |
| \#093 | **Phoenox** | 2 | Volt | P / X | phoenix | Electric ink-phoenix whose crossed tail-feathers flare into X. |
| \#094 | **Shadeling** | 1 | Gloom | S | shadow | Playful silhouetted sock-puppet wisp twisting into S. |
| \#095 | **Phantomor** | 2 | Gloom | P | phantom | Hooded lantern-specter curving like a glowing gothic P. |
| \#096 | **Compashell** | 1 | Tide | C | compass | Floating brass pocket-compass turtle ringed by an open C. |
| \#097 | **Telescor** | 2 | Tide | T | telescope | Star-gazing brass telescope-heron balanced on a tripod T. |
| \#098 | **Puzzling** | 1 | Volt | Z | puzzle | Interlocking neon jigsaw-sprite snapping together in a Z. |
| \#099 | **Labyrox** | 2 | Volt | L | labyrinth | Glowing maze-cube golem framed by a sharp right-angled L. |
| \#100 | **Crayimp** | 1 | Ember | C | crayon | Wax crayon-imp wearing a paper wrapper curled into C. |
| \#101 | **Brushfox** | 2 | Ember | P | paintbrush | Fiery artist's brush-fox sweeping a glowing P-arc of color. |
| \#102 | **Xylophin** | Solo | Volt | X | xylophone | Rainbow musical xylophone-mallet dolphin crossed into an X. |
| \#103 | **Anchorab** | Solo | Terra | A | anchor | Heavy deep-sea iron anchor-crab shaped like an inverted A. |
| \#104 | **Hourwisp** | Solo | Gloom | 8 / Infinity | hourglass | Starry sand-filled hourglass-wisp floating in a glowing 8\. |
| \#105 | **Volcanix** | Solo | Ember | V | volcano | Deep-sea thermal-vent volcano-crab with a glowing V caldera. |

## **Subsection 8.8: The 6 Scribe Master Signature Aces (\#106–\#111 · 6 Boss Monsters)**

| ID | Monster Name | Biome / Gym | Element | Glyph Focus | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| \#106 | **Typorex (★ MVP)** | Home-Row Meadows | Terra | F — J (Home Bars) | typewriter | Friendly brass typewriter-rex with glowing tactile F/J bumper-keys. |
| \#107 | **Vanegriff** | Canopy Reach | Volt | Q–P Arc | weathervane | Gilded rooftop weathervane-griffin with 10 top-row feathers. |
| \#108 | **Jackwyrm** | Sunken Caverns | Ember | Z–M Ridge | jackhammer | Rumbling crystal drill-wyrm plated with 7 bottom-row chisel teeth. |
| \#109 | **Sceptrion** | Twin-Peak Citadel | Volt | Shift \+ Crown | scepter | Floating royal heraldic scepter-lion crowned with a gleaming Shift chevron. |
| \#110 | **Clocktitan** | Clockwork Foundry | Terra | 0–9 Dial | clocktower | Grand brass clocktower-titan encircled by a glowing 0–9 face. |
| \#111 | **Inkraken** | The Inkwell Abyss | Gloom | Quill & Nib | inkwell | Colossal glass inkbottle-kraken wielding golden calligraphy nibs. |

## **Subsection 8.9: The 9 Endgame Lexicon Mythicals (\#112–\#120 · 9 Endgame Monsters)**

| ID | Monster Name | Element | Glyph Focus | Base Word | Visual & Morphological Description |
| :---- | :---- | :---- | :---- | :---- | :---- |
| \#112 | **Alphadrake** | Ember | A–Z | alphabet | Twin-crested solar dragon with glowing A and Z wings. |
| \#113 | **Vowelfox** | Tide | A E I O U | vowel | Five-tailed harmonic chime-fox bearing glowing A E I O U lantern-bells. |
| \#114 | **Keygolem** | Terra | Full Deck | keyboard | Crystalline keycap-colossus plated in shimmering rainbow mechanical keys. |
| \#115 | **Spacewhale** | Gloom | \[ Space \] | spacebar | Serene starry sky-whale shaped like a sleek luminous Spacebar. |
| \#116 | **Backowl** | Volt | Backspace | backspace | Time-rewinding crystal owl shaped like a gleaming Backspace arrow. |
| \#117 | **Returnhawk** | Ember | Return | return | Fiery boomerang-falcon shaped like an angled Enter/Return arrow. |
| \#118 | **Storygriff** | Terra | Bound Tome | storybook | Winged illustrated hardcover griffin whose wings are open story pages. |
| \#119 | **Dictiosaur** | Tide | Living Words | dictionary | Wise floating library-dino trailing shimmering ribbons of words. |
| \#120 | **Librarion** | Gloom | A–Z Ring | library | Mythic floating star-lion citadel orbited by 26 glowing alphabet moons. |

# **Section 9: Combat Math, Damage & Pacing Formulas, and Word-Pull Dictionary**

## **Subsection 9.1: 5-Element Effectiveness Chart**

| Attacking \\ Defending | vs. Ember | vs. Tide | vs. Volt | vs. Terra | vs. Gloom |
| :---- | :---- | :---- | :---- | :---- | :---- |
| **Ember** | 0.75x | 0.75x | 1.0x | **1.5x** | 1.0x |
| **Tide** | **1.5x** | 0.75x | 0.75x | **1.5x** | 1.0x |
| **Volt** | 1.0x | **1.5x** | 0.75x | 0.75x | **1.5x** |
| **Terra** | 0.75x | 1.0x | **1.5x** | 1.0x | 0.75x |
| **Gloom** | 1.0x | 1.0x | 0.75x | **1.5x** | **1.5x** |

## **Subsection 9.2: Renamed Typeable-Word Move Archetypes & MVP Move Table**

| Move Slot | Power | Word Length | Tactical Role & Flow Mechanics |
| :---- | :---- | :---- | :---- |
| **Slot 1: Quick Jab** | 40 | 3–4 letters | Fast poke, builds \+15% Flow Meter, lowest keystroke friction. |
| **Slot 2: Heavy Strike** | 75 | 5–6 letters | High raw damage, breaks through fortified Terra Armor. |
| **Slot 3: Elemental Skill** | 55 | 4–7 letters | Applies elemental status effect (Burn, Soak, Jolt, Guard, Mist). |
| **Parry Prompt** | 0 | 3–4 letters | Cancels incoming enemy hit, grants \+20% Flow Meter, triggers defensive counter-spark. |

**MVP Element Move Manifest:**

| Element | Quick Jab Words | Heavy Strike Words | Elemental Skill (Status Effect) |
| :---- | :---- | :---- | :---- |
| **Ember** | *Ash, Sing, Char* | *Flash, Scald, Blaze* | **Sizzle** (Burn: deals \-5% enemy Max HP per active battle tick) |
| **Tide** | *Drip, Wash, Gush* | *Splash, Flask, Flood* | **Soak** (Slows enemy incoming charge bar by 20%) |
| **Volt** | *Zap, Dash, Snap* | *Spark, Shock, Bolt* | **Jolt** (Delays enemy parry bar trigger by 1.5 seconds) |
| **Terra** | *Slam, Fall, Thud* | *Crush, Shelf, Quake* | **Guard** (Grants \+25% Defense shield against next incoming strike) |
| **Gloom** | *Fade, Hush, Dim* | *Shade, Cloak, Gloom* | **Mist** (Blinds opponent: slows attack charging cadence by 15%) |

## **Subsection 9.3: Stat Scaling, Typing Damage & Adaptive Pacing Formulas**

**Stat Scaling (Levels 1–30, Base Stat Bands 35–95):**

* MaxHP \= floor(((2 \* BaseHP) \* Level) / 25\) \+ Level \+ 20  
* Stat (Atk / Def / Spd) \= floor(((2 \* BaseStat) \* Level) / 25\) \+ 8  
* **Scale Check:** At Level 5, Ashkit (Base HP 55\) has exactly 48 Max HP. A Quick Jab deals 11–14 damage, keeping wild encounters crisp at 3–5 clean typed words.

**Typing Damage Formula:**

* BaseDmg \= (((2 \* Level) / 5\) \+ 2\) \* MovePower \* (Atk / Def) / 12  
* FinalDmg \= max(1, floor(BaseDmg \* STAB \* TypeMult \* SpeedMult \* CleanMult \* FlowCrit))  
* **STAB (Same-Type Attack Bonus):** 1.25x if move element matches attacker element, else 1.0x.  
* **TypeMult:** 1.5x (Super Effective), 1.0x (Neutral), 0.75x (Resisted).  
* **SpeedMult (Relative to Player’s Own Baseline):** clamp(0.85 \+ 0.30 \* (WordWPM / PlayerAvgWPM), 0.85, 1.25). Rewards personal bursts equally for 15 WPM beginners and 80 WPM veterans.  
* **CleanMult:** 1.15x for 0 typos on the word, 1.0x for 1 typo, 0.85x for 2+ typos.  
* **FlowCrit:** 1.5x multiplier when Flow Meter reaches 100% (discharges meter back to 0%).

**Adaptive Pacing & Parry Timer Formulas:**

* **Player Rolling Speed (WPM\_roll):** Exponential moving average of last 10 completed words, clamped between 10 WPM and 90 WPM.  
* **Enemy Attack Interval:** T\_attack \= clamp((6.5 / (EnemySpd / 50)) \* (25 / WPM\_roll), 3.5s, 14.0s)  
* **Parry Window Duration:** T\_parry \= clamp((ParryWordLength / (WPM\_roll \* 5 / 60)) \* 1.8 \+ 1.2, 2.2s, 7.0s)  
* **Cozy Mode Override:** Freezes T\_attack until the player finishes typing a word, establishing a calm, turn-based battle environment while keeping Parry active as an optional protective bonus.

## **Subsection 9.4: Flat Dictionary Format (`data/dictionary.json`) & pullWord() Algorithm**

```json
{
  "home_row": {
    "keys": ["a", "s", "d", "f", "j", "k", "l", ";"],
    "parry": ["dad", "sad", "lad", "all", "ask", "fall"],
    "short": ["ash", "fad", "lag", "has", "dash", "flask"],
    "medium": ["flash", "salad", "salsa", "glass", "shall"],
    "skill": ["sizzle", "splash", "guard", "jolt", "shade"]
  },
  "home_plus_vowels": {
    "keys": ["a", "s", "d", "f", "j", "k", "l", "e", "o", "u"],
    "parry": ["led", "oak", "elm", "sea", "foe", "leaf"],
    "short": ["lake", "soak", "fuel", "duke", "foam", "sole"],
    "medium": ["shield", "flame", "smoke", "castle", "cloud"],
    "skill": ["freeze", "blaze", "thunder", "quench", "bloom"]
  }
}
```

**The pullWord() Selection Pipeline Rules:**

5. **First-Letter Uniqueness:** Filter out any word whose initial character already matches an active slot in `activeFirstLetters`. Slot 1, Slot 2, and Slot 3 never share starting letters, guaranteeing zero typing collisions and immediate lock-on without mouse input.  
6. **Anti-Repeat Ring Buffer:** Exclude the last 12 utilized words tracked in the session buffer (`recentWords`).  
7. **Weak-Key Weighting:** Calculated as `base_weight (1.0) + sum(weakKeys[char] * 6.0)` for unique characters present in the candidate word. High-friction keys surface naturally through valid English words rather than unpronounceable gibberish.

## **Subsection 9.5: Full 100-Move Master Pool (data/moves.json)**

**Move Tier Legend:**

* **T1:** Home Row (a s d f g h j k l ;)  
* **T2:** Top Row (q w e r t y u i o p)  
* **T3:** Bottom Row (z x c v b n m)  
* **T4:** Capitalization (Left / Right Shift discipline)  
* **T5:** Numbers & Symbols (0–9, \! ? \- \# @ ;)  
* **T6:** Full Lexicon, Rare Bigrams & Mythical Finishers

**1\. Ember (Fire) — 16 Moves (Burn: \-5% Max HP/tick for 3 ticks)**

| Move ID | Type Word | Move Slot | Tier | Power | Flow Gain | Tactical Role & Mechanical Effect |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `emb_01` | *ash* | Quick Jab | T1 | 40 | \+15% | Fast home-row spark; starter jab. |
| `emb_02` | *char* | Quick Jab | T1 | 42 | \+15% | 15% chance to inflict Burn. |
| `emb_03` | *sear* | Quick Jab | T2 | 44 | \+15% | Quick top-row slash; \+5% crit on 0 typos. |
| `emb_04` | *pop\!* | Quick Jab | T5 | 45 | \+20% | Symbol burst; \+15% dmg if typed in \< 1.2s. |
| `emb_05` | *flash* | Heavy Strike | T1 | 70 | \+10% | Pure home-row flare; briefly blinds enemy. |
| `emb_06` | *scald* | Heavy Strike | T1 | 75 | \+10% | Deals neutral (1.0x) damage even vs. Tide. |
| `emb_07` | *pyre* | Heavy Strike | T2 | 78 | \+10% | Top-row flame; cracks Terra Armor. |
| `emb_08` | *magma* | Heavy Strike | T3 | 80 | \+10% | Bottom-row molten slam; 25% Burn. |
| `emb_09` | *Blaze* | Heavy Strike | T4 | 82 | \+10% | Capitalized strike; shatters Shift-shields. |
| `emb_10` | *heat-9* | Heavy Strike | T5 | 85 | \+10% | Foundry thermal jet; ignores 20% enemy Def. |
| `emb_11` | *sizzle* | Skill | T1 | 55 | \+12% | Guaranteed Burn (-5% HP/tick). |
| `emb_12` | *kindle* | Skill | T2 | 0 | \+30% | Boosts self Atk \+25% for next 2 attacks. |
| `emb_13` | *cinder* | Skill | T3 | 58 | \+12% | Delays enemy's next attack bar by 1.0s. |
| `emb_14` | *Solar* | Skill | T4 | 62 | \+15% | Restores 15% Max HP if typed with 0 typos. |
| `emb_15` | *inferno* | Finisher | T6 | 100 | 0% | Stage-3 / Boss burst; guaranteed Burn. |
| `emb_16` | *Phoenix* | Finisher | T6 | 110 | 0% | Mythical finisher; restores 25% Max HP on hit. |

**2\. Tide (Water) — 16 Moves (Soak: slows enemy charge bar by 20%)**

| Move ID | Type Word | Move Slot | Tier | Power | Flow Gain | Tactical Role & Mechanical Effect |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `tid_01` | *drip* | Quick Jab | T1 | 40 | \+15% | Crisp starter splash. |
| `tid_02` | *wash* | Quick Jab | T1 | 42 | \+15% | Cleanses 1 debuff from self on 0-typo cast. |
| `tid_03` | *pour* | Quick Jab | T2 | 44 | \+15% | Smooth top-row stream. |
| `tid_04` | *spray* | Quick Jab | T2 | 45 | \+15% | Lowers enemy Speed by 10%. |
| `tid_05` | *flask* | Heavy Strike | T1 | 70 | \+10% | Pure home-row wave crash. |
| `tid_06` | *splash* | Heavy Strike | T1 | 75 | \+10% | Classic alternating-hand surge. |
| `tid_07` | *ripple* | Heavy Strike | T2 | 78 | \+10% | \+12% bonus damage on a 0-typo streak. |
| `tid_08` | *cavern* | Heavy Strike | T3 | 80 | \+10% | Subterranean geyser; breaks shields. |
| `tid_09` | *Ocean* | Heavy Strike | T4 | 82 | \+10% | Capitalized tidal wave; pierces Shift-armor. |
| `tid_10` | *flow-2* | Heavy Strike | T5 | 85 | \+10% | Pressurized steam-pipe jet. |
| `tid_11` | *soak* | Skill | T1 | 55 | \+12% | Guaranteed Soak (-20% enemy charge speed). |
| `tid_12` | *tide* | Skill | T2 | 0 | \+20% | Restores 30% Max HP. |
| `tid_13` | *bubble* | Skill | T3 | 58 | \+12% | Wraps self in a bubble absorbing 20% of next hit. |
| `tid_14` | *Glacier* | Skill | T4 | 65 | \+12% | Freezes enemy charge bar solid for 2.0s. |
| `tid_15` | *whirlpool* | Finisher | T6 | 100 | \+25% | Guaranteed Soak \+ refunds 25% Flow. |
| `tid_16` | *tsunami* | Finisher | T6 | 110 | 0% | Mythical deluge; ignores enemy Def buffs. |

**3\. Volt (Electric) — 16 Moves (Jolt: pushes enemy bar back 1.5s)**

| Move ID | Type Word | Move Slot | Tier | Power | Flow Gain | Tactical Role & Mechanical Effect |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `vlt_01` | *dash* | Quick Jab | T1 | 40 | \+20% | Ultra-fast home-row blitz; extra Flow gain. |
| `vlt_02` | *snap* | Quick Jab | T1 | 42 | \+15% | Crisp static crackle. |
| `vlt_03` | *zip* | Quick Jab | T3 | 44 | \+18% | Bottom-row z dart. |
| `vlt_04` | *zap\!* | Quick Jab | T5 | 45 | \+20% | Symbol-tipped shock; 0.5s micro-stun. |
| `vlt_05` | *spark* | Heavy Strike | T1 | 72 | \+10% | Reliable early electric strike. |
| `vlt_06` | *buzz* | Heavy Strike | T3 | 74 | \+15% | Double-z shock; bonus Flow on 0 typos. |
| `vlt_07` | *quirk* | Heavy Strike | T2 | 76 | \+10% | Top-row qu burst; \+15% crit chance. |
| `vlt_08` | *zigzag* | Heavy Strike | T3 | 80 | \+10% | Bottom-row bolt; ignores Mist blind. |
| `vlt_09` | *Thunder* | Heavy Strike | T4 | 84 | \+10% | Capitalized sky-bolt; shatters Terra Armor. |
| `vlt_10` | *volt-7* | Heavy Strike | T5 | 85 | \+10% | Overclocked foundry surge. |
| `vlt_11` | *jolt* | Skill | T1 | 55 | \+12% | Guaranteed Jolt (pushes enemy bar back 1.5s). |
| `vlt_12` | *charge* | Skill | T2 | 0 | \+25% | Next typed attack deals 1.4x damage. |
| `vlt_13` | *static* | Skill | T3 | 58 | \+12% | Lowers enemy Speed by 15%. |
| `vlt_14` | *Polaris* | Skill | T4 | 62 | \+15% | Next word gets automatic max 1.25x SpeedMult. |
| `vlt_15` | *voltage* | Finisher | T6 | 100 | 0% | Chain lightning; pushes enemy bar back 2.5s. |
| `vlt_16` | *xylophone* | Finisher | T6 | 108 | 0% | Rare-bigram sonic shock (xy/ph); guaranteed crit on 0 typos. |

**4\. Terra (Earth) — 16 Moves (Guard: \+25-35% Def shield)**

| Move ID | Type Word | Move Slot | Tier | Power | Flow Gain | Tactical Role & Mechanical Effect |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `ter_01` | *fall* | Quick Jab | T1 | 40 | \+15% | Pure home-row drop. |
| `ter_02` | *slam* | Quick Jab | T1 | 42 | \+15% | Solid earth thump. |
| `ter_03` | *rock* | Quick Jab | T2 | 44 | \+15% | Top-row pebble toss. |
| `ter_04` | *crumb* | Quick Jab | T3 | 45 | \+15% | Bottom-row chip; lowers enemy Def 10%. |
| `ter_05` | *shelf* | Heavy Strike | T1 | 70 | \+10% | Home-row oak slam. |
| `ter_06` | *tower* | Heavy Strike | T2 | 76 | \+10% | Top-row stone drop; breaks shields. |
| `ter_07` | *boulder* | Heavy Strike | T3 | 80 | \+10% | Heavy cavern roll; \+10% Def for 1 turn. |
| `ter_08` | *quake* | Heavy Strike | T2 | 82 | \+10% | Seismic qu tremor; shakes enemy charge bar. |
| `ter_09` | *Castle* | Heavy Strike | T4 | 84 | \+10% | Capitalized fortress crash; grants 10% shield. |
| `ter_10` | *gear-8* | Heavy Strike | T5 | 85 | \+10% | Foundry iron press; ignores Mist/evasion. |
| `ter_11` | *guard* | Skill | T1 | 0 | \+15% | Applies Guard (+35% Def for next 2 hits). |
| `ter_12` | *anchor* | Skill | T3 | 55 | \+12% | Roots enemy (blocks enemy Speed buffs). |
| `ter_13` | *brick\#* | Skill | T5 | 60 | \+12% | Symbol-wall; reflects 25% of next incoming hit. |
| `ter_14` | *Fortress* | Skill | T4 | 0 | \+20% | Restores 20% HP and halves next incoming hit. |
| `ter_15` | *monolith* | Finisher | T6 | 102 | 0% | Colossal keycap tablet slam; stuns enemy 2.0s. |
| `ter_16` | *labyrinth* | Finisher | T6 | 110 | 0% | Mythical earth maze; heavy dmg \+ grants Guard. |

**5\. Gloom (Shadow) — 16 Moves (Mist: slows enemy charge 15%)**

| Move ID | Type Word | Move Slot | Tier | Power | Flow Gain | Tactical Role & Mechanical Effect |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `glm_01` | *fade* | Quick Jab | T1 | 40 | \+15% | Home-row shadow swipe. |
| `glm_02` | *hush* | Quick Jab | T1 | 42 | \+15% | Silences enemy Atk/Spd buffs for 1 turn. |
| `glm_03` | *dim* | Quick Jab | T3 | 44 | \+15% | Bottom-row flicker. |
| `glm_04` | *wink;* | Quick Jab | T5 | 45 | \+20% | Semicolon trick; slows enemy bar by 10%. |
| `glm_05` | *shade* | Heavy Strike | T1 | 72 | \+10% | Classic home-row shadow strike. |
| `glm_06` | *cloak* | Heavy Strike | T1 | 75 | \+12% | Wraps target in twilight. |
| `glm_07` | *night* | Heavy Strike | T3 | 78 | \+10% | Bottom-row phantom strike. |
| `glm_08` | *riddle?* | Heavy Strike | T5 | 80 | \+12% | Question-mark strike; \+20% dmg on 0 typos. |
| `glm_09` | *Shadow* | Heavy Strike | T4 | 82 | \+10% | Capitalized dusk blade; letters shimmer softly. |
| `glm_10` | *zero-0* | Heavy Strike | T5 | 85 | \+10% | Foundry void pulse; resets all enemy buffs to 0\. |
| `glm_11` | *mist* | Skill | T1 | 55 | \+12% | Guaranteed Mist (-15% enemy charge speed). |
| `glm_12` | *dusk* | Skill | T2 | 58 | \+12% | Drains 25% of damage dealt as HP. |
| `glm_13` | *Eclipse* | Skill | T4 | 65 | \+12% | Applies Mist \+ lowers enemy Atk 15%. |
| `glm_14` | *phantom* | Skill | T6 | 62 | \+15% | Evades next enemy hit if typed with 0 typos. |
| `glm_15` | *hourglass* | Finisher | T6 | 102 | 0% | Rewinds 3.0s off the enemy's attack bar. |
| `glm_16` | *abyssal* | Finisher | T6 | 110 | 0% | Deals 1.3x bonus dmg if target has any status. |

**6\. Universal Lexicon Moves — 10 Moves (Neutral 1.0x)**

| Move ID | Type Word | Move Slot | Tier | Power | Flow Gain | Tactical Role & Mechanical Effect |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `uni_01` | *tap* | Quick Jab | T1 | 35 | \+20% | Universal starter poke; fast Flow builder. |
| `uni_02` | *type* | Quick Jab | T2 | 50 | \+20% | Smooth top-row combo builder. |
| `uni_03` | *erase* | Skill | T2 | 0 | \+15% | Cleanses all negative statuses from self. |
| `uni_04` | *focus* | Skill | T3 | 0 | \+40% | Instantly surges the Flow Meter by \+40%. |
| `uni_05` | *shift* | Skill | T4 | 0 | \+20% | Boosts self Speed \+20% for 2 turns. |
| `uni_06` | *space* | Skill | T3 | 60 | \+15% | Pushes enemy attack bar back 2.0s. |
| `uni_07` | *return* | Heavy Strike | T2 | 75 | \+15% | Deals 1.25x dmg on a 3+ zero-typo streak. |
| `uni_08` | *chapter* | Heavy Strike | T6 | 85 | \+10% | Scales up to \+15% dmg with Lexidex progress. |
| `uni_09` | *alphabet* | Finisher | T6 | 100 | 0% | Mythical strike; deals pure neutral damage. |
| `uni_10` | *lexicon* | Finisher | T6 | 115 | 0% | Ultimate Mythical strike; 1.5x if 0 typos. |

**7\. Parry Stances — 10 Moves (Parry Slot, 0 Power, Cancels Hit \+ \+20% Flow)**

| Move ID | Type Word | Move Slot | Tier | Power | Flow Gain | Tactical Role & Mechanical Effect |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| `pry_01` | *ask* | Parry Prompt | T1 | 0 | \+20% | Standard home-row parry. |
| `pry_02` | *all* | Parry Prompt | T1 | 0 | \+20% | Standard home-row parry. |
| `pry_03` | *halt* | Parry Prompt | T1 | 0 | \+20% | Pushes enemy's next attack bar back 0.5s. |
| `pry_04` | *leap* | Parry Prompt | T2 | 0 | \+25% | Grants \+25% Flow instead of \+20%. |
| `pry_05` | *parry* | Parry Prompt | T2 | 0 | \+20% | Fires a free 25-Power counter-spark. |
| `pry_06` | *duck* | Parry Prompt | T3 | 0 | \+20% | Boosts your next attack's damage by \+10%. |
| `pry_07` | *block* | Parry Prompt | T3 | 0 | \+20% | Reflects 15% of blocked damage back. |
| `pry_08` | *Guard* | Parry Prompt | T4 | 0 | \+20% | Capitalized parry; grants a 10% HP shield. |
| `pry_09` | *stop\!* | Parry Prompt | T5 | 0 | \+20% | Symbol parry; stuns attacker for 1.0s. |
| `pry_10` | *deflect* | Parry Prompt | T6 | 0 | \+20% | Master parry; reflects 35% of blocked damage. |

**8\. Monster Move Assignment Rules & Schema**

8. **Slot Matching:** Each monster in `data/monsters.json` references 4 move IDs matched by Element \+ Biome Tier \+ Stage (Slot 1 Quick Jab, Slot 2 Heavy Strike, Slot 3 Elemental Skill, Slot 4 Flow Finisher unlocked at Stage 2/3, Bosses & Mythicals).  
9. **Dynamic Word Rotation:** After casting, standard move cards pull a fresh non-colliding word from `data/dictionary.json` matching the move's tier and slot bucket so players never spam identical words, while Boss/Finisher moves keep their signature word identity.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "GlyphkinMoveDefinition",
  "type": "object",
  "required": [
    "id",
    "word",
    "element",
    "slot",
    "tier",
    "power",
    "flowGain",
    "description"
  ],
  "properties": {
    "id": { "type": "string", "pattern": "^(emb|tid|vlt|ter|glm|uni|pry)_[0-9]{2}$" },
    "word": { "type": "string" },
    "element": { "type": "string", "enum": ["Ember", "Tide", "Volt", "Terra", "Gloom", "Universal", "Neutral"] },
    "slot": { "type": "string", "enum": ["Quick Jab", "Heavy Strike", "Skill", "Finisher", "Parry Prompt"] },
    "tier": { "type": "string", "enum": ["T1", "T2", "T3", "T4", "T5", "T6"] },
    "power": { "type": "integer", "minimum": 0, "maximum": 150 },
    "flowGain": { "type": "number", "minimum": 0, "maximum": 1 },
    "status": { "type": "string", "enum": ["Burn", "Soak", "Jolt", "Guard", "Mist", "None"] },
    "flags": { "type": "array", "items": { "type": "string" } },
    "description": { "type": "string" }
  }
}
```

# **Section 10: Locked Art Guide & HUD/UX Layout Baseline**

This section locks the visual benchmark, staging aesthetics, and user interface layouts established by the approved design mockups archived in Google Drive (`XploreOS/Glyphkin/Artifacts/`):

* [**01\_Glyphkin\_Battle\_Screen\_HUD\_Mockup.jpg**](https://drive.google.com/file/d/1P4CxHCzr0V2__hWvr5L8ycYN4QnANHwU/view?usp=drivesdk): Widescreen 16:9 battle scene featuring Ashkit facing Saladon in the sunlit Home-Row Meadows. Carved keycap monoliths (A, S, D, F) stand quietly in the background, top corners feature matte dark-slate HUD panels with brass-riveted accents, and three lower-third typing move cards glow with bright emerald letter progress. The virtual on-screen keyboard is omitted to keep combat spacious.  
* [**02\_Glyphkin\_Overworld\_HomeRowMeadows\_Mockup.jpg**](https://drive.google.com/file/d/1N_7bDuqe_58Cm3hAxt6HVCYO0IGT8WwH/view?usp=drivesdk): Top-down 16-bit grassland map featuring embedded A/S/D/F and J/K/L/; keycap stepping-stone trails, Scribe Dojo cottage, gentle stream with a wooden bridge, visible roaming wild creatures, top-left biome badge, top-right active party status and Lexidex counter, and a tactile bottom-left control hint pill (WASD / Arrows \= MOVE, SPACE \= INTERACT).

## **Locked Visual & HUD Rules**

* **Palette & Line Weight:** Warm, sunlit 16-bit modern indie pixel aesthetic inspired by Sea of Stars and Cassette Beasts. Sprites utilize crisp 1px dark charcoal outlines. Scenic backdrops maintain soft, painterly low contrast, ensuring 64x64 foreground sprites and dark-slate HUD containers pop with absolute clarity.  
* **Battle Screen Layout (No Virtual Keyboard):** The on-screen keyboard is intentionally omitted from combat to preserve screen real estate and prevent learners from visual pecking. Top corners anchor player and opponent status badges (HP bar, Flow gauge, and telegraphic red Parry timer bar). The lower third is reserved for the three high-contrast typing cards with real-time emerald letter completion.  
* **Overworld HUD Layout:** Clean, unobtrusive interface. The top-left corner features the active biome identifier pill; the top-right corner displays party health icons and Lexidex completion (e.g., 4/120); the bottom-left corner anchors a friendly controls indicator pill (WASD \+ Arrow Keys \= MOVE, SPACE \= INTERACT). The interface contains zero hard-coded coin displays or external OS chrome.