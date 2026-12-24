# Glyphkin

<p align="center">
  <img src="public/assets/cover_2x3.webp" alt="Glyphkin Cartridge Cover" width="260" />
</p>

**Glyphkin** is a 100% standalone, offline-capable **2D typing monster-catcher RPG** built with **Vite + TypeScript + Phaser 3**. Explore sunlit **Home-Row Meadows**, battle wild Glyphkin by typing move words directly on your physical keyboard (no virtual on-screen keyboard), deflect incoming strikes with timed **PARRY** words, and capture weakened monsters through a 3-word **Soul-Binding Chant** to earn **Pristine Bond (Shiny)** companions.

> **Live Gameplay Demo (`1280×800`, H.264/AAC with ElevenLabs Music, Cries & Foley):**  
> Watch [`docs/qa/glyphkin-playtest-demo.mp4`](docs/qa/glyphkin-playtest-demo.mp4)

---

## Screenshots

| Starter Pick (`Ashkit` · `Flaskit` · `Pebblin`) | Overworld (`Home-Row Meadows`) |
| :---: | :---: |
| ![Starter Pick](docs/qa/04_Glyphkin_Starter_Pick.png) | ![Overworld Meadows](docs/qa/05_Glyphkin_Overworld_Live.png) |

| Typing Combat & Live `PARRY:` Telegraph | Soul-Binding `CATCH` & 120-Slot Lexidex |
| :---: | :---: |
| ![Live Battle](docs/qa/06_Glyphkin_Battle_Live.png) | ![Soul-Binding Capture](docs/qa/06b_Glyphkin_SoulBinding_Live.png) |

<details>
<summary>More QA Views: 16-MVP Sprite Bench & Lexidex Entry</summary>

| 16-MVP Sprite Bench (`y = 58` Grounding Audit) | Lexidex & Pristine Bond (`2/120`) |
| :---: | :---: |
| ![Sprite Bench](docs/qa/03_Glyphkin_Sprite_Bench_16MVP.png) | ![Capture and Lexidex](docs/qa/07_Glyphkin_Capture_And_Lexidex.png) |

</details>

---

## Key Features

- **16 Playable MVP Monsters (120-Entry Lexidex Schema):** 3 starters (`#001 Ashkit`, `#004 Flaskit`, `#007 Pebblin`), 12 roaming Home-Row wilds (`#010–#019`, `#022`, `#025`), and Gym Boss `#106 Typorex`, backed by a complete 120-monster Lexidex schema and 100-move master pool across 5 elements (`Ember`, `Tide`, `Volt`, `Terra`, `Gloom`).
- **Zero-Conflict Typing Combat:**
  - **First-Letter Uniqueness** across all 3 active move cards + active `PARRY:` telegraph so your very first keystroke locks onto the target move with zero mouse clicks.
  - **Adaptive Tempo & Weak-Key Coaching:** Rolling EMA WPM scales enemy timers to each player's own baseline (`WPM_roll`) while weighting dictionary pulls toward keys with recent typos.
  - **Cozy Mode & Veteran Mode:** Cozy Mode pauses enemy attack charge while you type while keeping `PARRY:` active as an optional shield bonus.
  - **Soul-Binding Capture:** Below `30%` HP, type `CATCH` to launch a 3-word Chant; 0 typos awards a permanent **Pristine Bond `★`** (`+5%` speed + shiny palette swap).
- **Real ElevenLabs Art & Audio Pipeline:**
  - 16 compiled `2×2` pixel-art sprite atlases (`idle`, `attack`, `hit`, `happy`) with automatic `#FF00FF` chroma-keying, fringe cleanup, `y = 58` foot pinning, Pristine Bond palette swaps, and `48×48` icons/silhouettes (`scripts/build-sprites.mjs`).
  - 55 mastered **Mono 48 kHz Opus `.ogg`** audio clips normalized to `-18 LUFS` (`16` monster cries, `31` foley SFX, `3` seamless 2-minute music loops, and `5` read-aloud VO clips).
- **100% Standalone & Portable:** Local saves and custom mods persist in **IndexedDB** (with JSON Export/Import). Builds to an offline-ready `dist/glyphkin.zip` (`base: './'`, zero external CDN calls) with `manifest.json` and 4-page `manual.json`.
- **Open MCP Content & Coaching API:** Live runtime control via `window.GlyphkinAPI`, JSON-RPC 2.0 `postMessage`, or optional `?mcpWs=ws://127.0.0.1:<port>`, plus neutral milestone events over `window.GlyphkinHost`.

---

## Controls

| Context | Input | Action |
| --- | --- | --- |
| **Overworld** | `W A S D` or `Arrow Keys` | Move across Home-Row Meadows |
| **Overworld** | `SPACE` | Interact with Scribe Dojo / Mentor / Boss Gate |
| **Overworld / Menus** | `ESC` | Open Party, 120-Slot Lexidex, Stats, Save Export & Mode Toggles |
| **Battle** | Type move word | Execute move (`Emerald` live letter progress) |
| **Battle** | Type red `PARRY:` word | Deflect incoming strike & boost Flow meter |
| **Battle** | `TAB` | Cycle active party teammate |
| **Battle (`<= 30% HP`)** | Type `CATCH` + 3 Chant words | Soul-Bind wild Glyphkin (0 typos = `★ Pristine Bond`) |

---

## Quick Start

Requires **Node.js 20+** and **pnpm** (plus `ffmpeg` only if re-mastering audio or re-recording video).

```bash
# Install dependencies
pnpm install

# Launch local dev server (http://localhost:5173)
pnpm dev

# Run TypeScript check and Vitest unit/compiler/API test suite
pnpm run typecheck
pnpm test

# Build production web bundle and portable offline dist/glyphkin.zip
pnpm run build:zip

# Preview the production bundle locally (http://127.0.0.1:4173)
pnpm run preview

# Sync source tree + git archive snapshot to Google Drive (XploreOS/Glyphkin/Code/)
pnpm run sync:gdrive
```

---

## Open MCP Content & Coaching API

Inspect live state, coach weak keys, or hot-author custom word packs and monsters directly from DevTools, an iframe host (`postMessage` JSON-RPC 2.0), or an MCP bridge (`?mcpWs=ws://127.0.0.1:<port>`):

```ts
// Observe live game state & registered content packs
window.GlyphkinAPI.state.getSnapshot();
window.GlyphkinAPI.content.listPacks();

// Coach typing pacing or inject target spelling words
window.GlyphkinAPI.game.setPacing({ cozyMode: true, tempoScale: 0.9 });
window.GlyphkinAPI.dictionary.queueNextWords(['flask', 'salad', 'dash']);

// Author persistent custom word packs, monsters, or biome spawn tables (IndexedDB)
await window.GlyphkinAPI.content.upsertWordPack({
  id: 'custom_home_row',
  name: 'Custom Spelling Practice',
  keys: ['a', 's', 'd', 'f', 'j', 'k', 'l'],
  parry: ['ask', 'all'],
  short: ['dash', 'glad'],
  medium: ['flask', 'salad'],
  skill: ['sizzle', 'splash'],
});

// Export / import portable JSON mod bundles
const bundle = window.GlyphkinAPI.content.exportModPack();
await window.GlyphkinAPI.content.importModPack(bundle);
```

Neutral milestone events (`battle_won`, `monster_caught`, `pristine_bond`, `boss_defeated`, `accuracy_95_streak`) are emitted to `window.GlyphkinHost` and `window.parent.postMessage({ source: 'glyphkin', event: 'glyphkin:milestone', type, payload }, '*')`.

---

## Asset Pipeline & ElevenLabs Credit Summary

All 16 MVP sprites, world art, cover art, cries, foley, music loops, and VO were generated under the `108,520 cr` MVP cap (`0` video credits):

| Category | Count | Pipeline / Mastering | Credits |
| --- | :---: | --- | ---: |
| 2×2 Sprite Sheets & World/Cover Art (`1K`, `Variations = 1`) | 21 images | `scripts/build-sprites.mjs` (`sharp`, `y = 58` pin, WebP + Pristine) | `35,323.74` |
| Monster Cries (`SFX v3`, `1.0s` explicit) | 16 clips | Mono 48 kHz Opus `.ogg`, `-18 LUFS`, `<= 8 KB` | `26.67` |
| Typing & Combat Foley (`SFX v3`, `1.0–1.5s`) | 31 clips | Mono 48 kHz Opus `.ogg`, `-18 LUFS`, `<= 8 KB` | `53.67` |
| Seamless Music Loops (`Eleven Music`, `2 min`) | 3 loops | Mono 48 kHz Opus `.ogg`, `-18 LUFS` | `2,700.00` |
| Intro & 4-Page Manual VO (`Flash v2.5`) | 5 clips | Mono 48 kHz Opus `.ogg`, `-18 LUFS` | `752.00` |
| Video | 0 | Procedural tweens, hit-stop & particles | `0.00` |
| **Total MVP Spend** | **76 assets** | **64.2% under the `108,520` MVP budget cap** | **`38,856.07`** |

---

## Repository Structure

```text
glyphkin/
├── docs/
│   ├── spec-guide.md              # Locked Game Design, 120-Monster Spec & Pipeline
│   ├── mocks/                     # Visual HUD & Overworld target benchmarks
│   └── qa/                        # Live 1280x800 QA screenshots, report & playtest MP4
├── public/
│   ├── assets/                    # Compiled WebP atlases, icons, backdrops & 55 Opus .ogg clips
│   ├── manifest.json              # Portable cartridge manifest
│   └── manual.json                # 4-page Daylight Ivory player manual
├── scripts/
│   ├── build-sprites.mjs          # 2x2 chroma-key, fringe cleanup, y=58 alignment & Pristine compiler
│   ├── master-audio.mjs           # ffmpeg -18 LUFS Opus .ogg mastering pipeline
│   ├── test-audio-levels.mjs      # Audio loudness & size verifier
│   ├── package-zip.mjs            # Builds offline-verified dist/glyphkin.zip
│   ├── playtest-qa.mjs            # Automated 1280x800 Chromium QA harness
│   └── record-play-video.mjs      # 1280x800 gameplay demo recorder with audio muxing
├── src/
│   ├── api/                       # Open MCP API (GlyphkinAPI) & neutral Host Event Bus
│   ├── art/                       # Procedural fallback guard for custom MCP monsters
│   ├── audio/                     # Web Audio + Phaser SoundManager with combo pitch scaling
│   ├── combat/                    # 5-element formulas, Adaptive Tempo & zero-conflict wordPuller
│   ├── data/                      # 120 monsters, 100 moves, 6-tier dictionary & biome spawns
│   ├── scenes/                    # BootScene, TitleScene, OverworldScene & BattleScene
│   ├── storage/                   # Versioned IndexedDB save & mod store (JSON Export/Import)
│   ├── types/                     # Shared TypeScript contracts
│   ├── ui/                        # BattleHud & Overlays (Pause, Lexidex, Post-Battle Summary)
│   └── world/                     # Home-Row Meadows tilemap, Dojo, stepping stones & NPCs
└── tests/
    ├── glyphkin.test.ts           # Unit, compiler & MCP persistence tests (Vitest)
    └── sprite-bench.html          # Interactive 4-pose / 4-background sprite grounding bench
```
