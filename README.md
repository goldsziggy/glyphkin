# Glyphkin v3.0 — The Unbound Archipelago

<p align="center">
  <img src="public/assets/cover_2x3.webp" alt="Glyphkin Cartridge Cover" width="260" />
</p>

**Glyphkin** is a 100% standalone, offline-capable **2D touch-typing monster-catcher RPG & tactical roguelite** built with **Vite + TypeScript + Phaser 3**. Explore **40 playable maps** across **10 vibrant regions** (the 6 Mainland regions and 4 Unbound Archipelago islands), battle and evolve **560 Glyphkin** by typing elemental move words directly on your physical keyboard, deflect incoming strikes with timed **PARRY** words, clash against Scribe Masters in multi-word **Grand Verses**, and bind wild monsters through a 3-word **Soul-Binding Chant** to awaken **Pristine Bond (Shiny)** companions.

> **Live Gameplay Demo (`1280×800`, H.264/AAC with ElevenLabs Music, Cries & Foley):**  
> Watch [`docs/qa/glyphkin-playtest-demo.mp4`](docs/qa/glyphkin-playtest-demo.mp4)

---

## Screenshots

| Starter Pick (`Ashkit` · `Flaskit` · `Pebblin` · `Fusekit` · `Jinxling`) | Overworld (`Home-Row Meadows`) |
| :---: | :---: |
| ![Starter Pick](docs/qa/04_Glyphkin_Starter_Pick.png) | ![Overworld Meadows](docs/qa/05_Glyphkin_Overworld_Live.png) |

| Typing Combat & Live `PARRY:` Telegraph | Soul-Binding `CATCH` & 560-Slot Lexidex |
| :---: | :---: |
| ![Live Battle](docs/qa/06_Glyphkin_Battle_Live.png) | ![Soul-Binding Capture](docs/qa/06b_Glyphkin_SoulBinding_Live.png) |

---

## Key Features

- **560-Entry Lexidex Across 10 Regions & 40 Playable Maps:**
  - **5 Home-Row Starters:** `#001 Ashkit` (`Ember`, `[A]`), `#004 Flaskit` (`Tide`, `[S]`), `#007 Pebblin` (`Terra`, `[D]`), `#121 Fusekit` (`Volt`, `[F]`), and `#124 Jinxling` (`Gloom`, `[J]`), each countered dynamically by Rival Rook's elemental counter-starter.
  - **10 Human Scribe Masters & Signature Aces** across 6 Mainland Regions (`Home-Row Meadows` through `Inkwell Abyss`) and 4 Unbound Archipelago Islands (`Coral-Script Reef`, `Amberglass Dunes`, `Verdant Scriptorium`, and `The Prismatic Spire`), up to **Level 50**.
  - **Rich Evolution Ecosystem:** 2-stage, 3-stage, Velocity/Accuracy Split evolutions, Cross-Region evolutions, and Town Store Evolution Catalysts (`Tideglass Lens`, `Sun-Serif Quill`, `Prism Inkstone`).
- **Mode-Split Typing Combat:**
  - **Story Campaign (Streamlined Flow Combat):** Crisp 3-card move deck + **Flow Gauge** (`1.5× FLOW CRIT` & Signature Finishers), timed `PARRY` deflections, Scribe Master multi-word **Grand Verse Clashes**, and Lv. 15 / Lv. 30 Milestone Trait Drafts.
  - **Roguelite Expeditions & Daily Seeded Challenge:** Full tactical **Elemental Aether Pool**, **Poise Shields & Stagger Breaks (`1.5× DMG`)**, **4th Dual-Monster Synergy Card**, Keycap Relics, Move Stickers, Campfire Partner Ascension, and shareable **Run Receipt Cards (Clipboard & PNG)**.
- **Zero-Conflict Shortcuts & Touch-Typing Ergonomics:**
  - **First-Letter Uniqueness** across all visible move cards and active `PARRY` prompts, with zero letter lockouts (`[TAB]` for Squad Swap, `[ENTER]` / `[F1]` for Battle Satchel).
  - **5 Physical Keyboard Layouts:** `QWERTY`, `AZERTY`, `QWERTZ`, `Colemak`, and `Dvorak` with layout-adapted row curricula and non-intrusive **Finger-Posture Hesitation Hints**.
  - **Scribe Dojo Weak-Key Sparring Console:** Targeted 6-word weak-key drills with live finger-posture coaching; `90%+` accuracy grants free full-squad healing & Ink Blot purification plus a training stipend.
- **Compiled Art & Mastered Audio:**
  - `560` compiled `2×2` WebP sprite atlases (`idle`, `attack`, `hit`, `happy`) pinned to `y = 58` with runtime Pristine palette remapping, `28` Universal LPC Revised character atlases (`CC0` / `OGA-BY 3.0`), `560` Mono Opus cries (`<= 8 KB`), `68+` SFX cues, and Stereo `-19 LUFS` regional & battle music loops.
- **100% Standalone & Open MCP API:**
  - 10 offline IndexedDB save slots (with JSON Export/Import) and live runtime control via `window.GlyphkinAPI`, JSON-RPC 2.0 `postMessage`, or `?mcpWs=ws://127.0.0.1:<port>`.

---

## Controls

| Context | Input | Action |
| --- | --- | --- |
| **Overworld** | `W A S D` / `Arrows` (+ `Shift`) or Click | Walk, sprint, or A* Click-to-Walk across 40 maps |
| **Overworld** | `SPACE` | Interact with Scribe Dojo, Sparring Console, Market, NPCs & Gyms |
| **Overworld** | `M` / `ESC` | Open World Map (`M`) or Pause Menu (`Party`, `560 Lexidex`, `Stats`, `Settings`) |
| **Battle** | Type move word | Cast elemental move (`Emerald` live letter progress) |
| **Battle** | Type red `PARRY` word | Deflect incoming strike, gain Flow & cleanse Ink Blot |
| **Battle (Boss `<= 50% HP`)** | Type multi-word `GRAND VERSE` (`SPACE`) | Shatter Boss stance, stun 2.5s & surge to `100% Flow` |
| **Battle** | `TAB` | Swap active squad Glyphkin |
| **Battle** | `ENTER` or `F1` | Open Battle Satchel (Potions & Revives) |
| **Battle (`<= 30% HP`)** | Type `CATCH` + 3 Chant words | Soul-Bind wild Glyphkin (0 typos = `33%+ ★ Pristine Bond`) |

---

## Quick Start

Requires **Node.js 20+** and **pnpm**.

```bash
# Install dependencies
pnpm install

# Launch local dev server (http://127.0.0.1:5173)
pnpm dev

# Run TypeScript check and Vitest unit/contract test suite
pnpm run typecheck
pnpm test

# Build production web bundle (dist/web) or portable offline dist/glyphkin.zip
pnpm run build
pnpm run build:zip
```

---

## Open MCP Content & Coaching API

Inspect live state, coach weak keys, set keyboard layouts, or hot-author custom word packs, monsters, traits, and relics via `window.GlyphkinAPI`:

```ts
// Observe live game state & query the 560-entry Lexidex
window.GlyphkinAPI.state.getSnapshot();
window.GlyphkinAPI.content.queryLexidex({ region: 'CoralScriptReef', element: 'Tide' });

// Configure pacing, keyboard layout, finger-posture hints, or queue custom practice words
await window.GlyphkinAPI.game.setPacing({
  cozyMode: true,
  keyboardLayout: 'colemak',
  fingerGuideHints: true,
  tempoScale: 0.95,
});
window.GlyphkinAPI.dictionary.queueNextWords(['flask', 'salad', 'dash']);
```
