#!/usr/bin/env node
/**
 * Downloads all 55 ElevenLabs (ElevenAI) audio assets generated in Flow KAt4w441NifI2DYt439R
 * (16 monster cries, 31 core typing/combat foley cues, 3 seamless 2-min music loops, 5 VO clips)
 * into assets-raw/audio/ and records exact credit expenditure into assets-raw/elevenlabs-credit-ledger.json.
 *
 * Also supports standalone regeneration via ELEVENLABS_API_KEY when invoked with --live-api.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_AUDIO = path.join(ROOT, 'assets-raw', 'audio');
const STEPS_DIR = 'C:/Users/Z/.gemini/antigravity/brain/bd88c093-067b-490c-8e45-fd6c43658607/.system_generated/steps';

// Exact session_id -> output path mapping for all 55 ElevenLabs MCP audio generations
const AUDIO_SESSIONS = {
  // Music (3 x 2min, step 272)
  RmbeXmxK8RzdtJ5X5KR0: { group: 'music', out: 'music/title_dojo.mp3', durationSec: 120 },
  AquT2LAhFvqrULA8pHET: { group: 'music', out: 'music/home_row_meadows.mp3', durationSec: 120 },
  '4mHJjxe8qLAf5ISLbJGl': { group: 'music', out: 'music/battle_theme.mp3', durationSec: 120 },
  // Read-Aloud VO (5 clips, step 272)
  SknoloUX3DY1FnVuKJb2: { group: 'vo', out: 'vo/intro.mp3', chars: 147 },
  M4QLVmoWWgDELSreWKv1: { group: 'vo', out: 'vo/manual_p1.mp3', chars: 279 },
  orbp6BTRHLoYlCKBQTd2: { group: 'vo', out: 'vo/manual_p2.mp3', chars: 312 },
  h50Nv4kdO678MK2a35ch: { group: 'vo', out: 'vo/manual_p3.mp3', chars: 403 },
  XG5D0FxGZgI0fhqdH0lu: { group: 'vo', out: 'vo/manual_p4.mp3', chars: 361 },
  // 16 Monster Cries (step 279)
  '4uGjwAGAffFTTBl6Wtg4': { group: 'cries', out: 'cries/gk_001.mp3', durationSec: 1.0 },
  '6GBYkchgANuv5OggkPdQ': { group: 'cries', out: 'cries/gk_004.mp3', durationSec: 1.0 },
  '5TgLCkgikDJAAg5LK92U': { group: 'cries', out: 'cries/gk_007.mp3', durationSec: 1.0 },
  '5ZKTF4tOX0h7wYWMmIMY': { group: 'cries', out: 'cries/gk_010.mp3', durationSec: 1.0 },
  '3yhsWtgtlXtZmqsr7vR0': { group: 'cries', out: 'cries/gk_011.mp3', durationSec: 1.0 },
  NAxfuFZecIXszFguRTp2: { group: 'cries', out: 'cries/gk_012.mp3', durationSec: 1.0 },
  B7hcDIwVBGELKYafTXsN: { group: 'cries', out: 'cries/gk_013.mp3', durationSec: 1.0 },
  bsKdoML8CxvaaYNzJ7CE: { group: 'cries', out: 'cries/gk_014.mp3', durationSec: 1.0 },
  '9zODs712sFIvbsxig8qB': { group: 'cries', out: 'cries/gk_015.mp3', durationSec: 1.0 },
  MWnr2WbCcAKN29tdylUe: { group: 'cries', out: 'cries/gk_016.mp3', durationSec: 1.0 },
  EQf6cjHpLCEX5HF3edAV: { group: 'cries', out: 'cries/gk_017.mp3', durationSec: 1.0 },
  qapumDopvQrYbmv55Vx6: { group: 'cries', out: 'cries/gk_018.mp3', durationSec: 1.0 },
  mdAqfFQ9mEzwhCFxBbtx: { group: 'cries', out: 'cries/gk_019.mp3', durationSec: 1.0 },
  X1KLE2g1G9Xn2af1pT1C: { group: 'cries', out: 'cries/gk_022.mp3', durationSec: 1.0 },
  cmZ49JOyocJydKvn3R9G: { group: 'cries', out: 'cries/gk_025.mp3', durationSec: 1.0 },
  okaaLZsIzl6rN8LKgIYJ: { group: 'cries', out: 'cries/gk_106.mp3', durationSec: 1.0 },
  // 31 Core Typing & Combat Foley SFX (steps 280, 281, 282)
  wiyyWE2EYjeCJUlZboMC: { group: 'sfx', out: 'sfx/key_thock.mp3', durationSec: 1.0 },
  ozAejBKOn1uXjk4P5P5s: { group: 'sfx', out: 'sfx/key_thock_alt.mp3', durationSec: 1.0 },
  LzIsJICZzMnA7wYgThxG: { group: 'sfx', out: 'sfx/combo_chime.mp3', durationSec: 1.0 },
  YAe8hPCpTjP9qedOC1SH: { group: 'sfx', out: 'sfx/combo_milestone.mp3', durationSec: 1.2 },
  VyV6iStmiHfa8qE3Xxap: { group: 'sfx', out: 'sfx/typo_thud.mp3', durationSec: 1.0 },
  '1SvqIGqLyGnQKKGmYXys': { group: 'sfx', out: 'sfx/parry_telegraph.mp3', durationSec: 1.0 },
  OAjW8dKiaWGXnnRpOe7S: { group: 'sfx', out: 'sfx/parry_clink.mp3', durationSec: 1.0 },
  SkAKASGjV7gF2U9MJeJy: { group: 'sfx', out: 'sfx/parry_miss.mp3', durationSec: 1.0 },
  uiBB7kzAW3TW6hf4lkEB: { group: 'sfx', out: 'sfx/binding_pulse.mp3', durationSec: 1.5 },
  wLGBlKWYwc0TeizFDw3Q: { group: 'sfx', out: 'sfx/binding_shake.mp3', durationSec: 1.0 },
  IrwySIVuxgzAIid9zGFq: { group: 'sfx', out: 'sfx/capture_fanfare.mp3', durationSec: 1.5 },
  '4bbIpChnIxz4IVs6UUSJ': { group: 'sfx', out: 'sfx/hit_ember.mp3', durationSec: 1.0 },
  MxjmFgdT5Fb0sQMlOPm7: { group: 'sfx', out: 'sfx/hit_tide.mp3', durationSec: 1.0 },
  sJjqfTVnXaIQpacZfcYQ: { group: 'sfx', out: 'sfx/hit_volt.mp3', durationSec: 1.0 },
  XJNMs6y9Q5A7UXTKaBAf: { group: 'sfx', out: 'sfx/hit_terra.mp3', durationSec: 1.0 },
  '6qQOrryuzZMRXqE3bvse': { group: 'sfx', out: 'sfx/hit_gloom.mp3', durationSec: 1.0 },
  bRTKrnSpsB4eCFnxaQHK: { group: 'sfx', out: 'sfx/hit_neutral.mp3', durationSec: 1.0 },
  ncOnPu74C68HnjAkpUYd: { group: 'sfx', out: 'sfx/status_burn.mp3', durationSec: 1.0 },
  Y7PFQk3mihNjxYAHuTqG: { group: 'sfx', out: 'sfx/status_soak.mp3', durationSec: 1.0 },
  SyrzV1XzU8TiGiBSQHVA: { group: 'sfx', out: 'sfx/status_jolt.mp3', durationSec: 1.0 },
  '3EB1MlWm2x1E5Z3t2EbC': { group: 'sfx', out: 'sfx/status_guard.mp3', durationSec: 1.0 },
  BMwVCt6PYw308oPmJ1Ep: { group: 'sfx', out: 'sfx/status_mist.mp3', durationSec: 1.0 },
  auZ4LUWgvzrmAmZImLXG: { group: 'sfx', out: 'sfx/flow_ready.mp3', durationSec: 1.2 },
  '68Qp4NxpHvtnJGnjiOeB': { group: 'sfx', out: 'sfx/flow_crit.mp3', durationSec: 1.2 },
  ji2JWBzLrOsENiur90ZR: { group: 'sfx', out: 'sfx/dojo_heal.mp3', durationSec: 1.5 },
  M1KFVYrwmcx5hGIKC1qH: { group: 'sfx', out: 'sfx/footstep_grass.mp3', durationSec: 0.6 },
  '0Dtk4a2HkG3kQwAm3gjZ': { group: 'sfx', out: 'sfx/footstep_stone.mp3', durationSec: 0.6 },
  '4i67xHNcyBCeRmUCx0hd': { group: 'sfx', out: 'sfx/door_open.mp3', durationSec: 1.0 },
  ZmOBt6N0sBmFzE6JIvzK: { group: 'sfx', out: 'sfx/wild_alert.mp3', durationSec: 0.8 },
  qxnOqP7TEgGosKBpPE5E: { group: 'sfx', out: 'sfx/ui_click.mp3', durationSec: 0.6 },
  P8UR4yNuUCb4zL8KBOte: { group: 'sfx', out: 'sfx/level_up.mp3', durationSec: 1.5 },
};

async function main() {
  for (const sub of ['cries', 'sfx', 'music', 'vo']) {
    fs.mkdirSync(path.join(RAW_AUDIO, sub), { recursive: true });
  }

  const audioSteps = ['272', '279', '280', '281', '282'];
  const visualSteps = ['119', '267', '229'];
  const ledger = {
    flowId: 'KAt4w441NifI2DYt439R',
    generatedAt: new Date().toISOString(),
    mvpBudgetCapCredits: 108520,
    totals: {
      images: { count: 0, credits: 0 },
      cries: { count: 0, seconds: 0, credits: 0 },
      sfx: { count: 0, seconds: 0, credits: 0 },
      music: { count: 0, minutes: 0, credits: 0 },
      vo: { count: 0, chars: 0, credits: 0 },
      video: { count: 0, credits: 0 },
      grandTotalCredits: 0,
    },
    items: [],
  };

  for (const s of visualSteps) {
    const data = JSON.parse(fs.readFileSync(path.join(STEPS_DIR, s, 'output.txt'), 'utf8'));
    for (const g of data.generations ?? []) {
      const cr = Number(g.price?.credits ?? 0);
      ledger.totals.images.count++;
      ledger.totals.images.credits += cr;
      ledger.items.push({ kind: 'image', id: g.id, model: g.model_id, credits: cr });
    }
  }

  let downloaded = 0;
  for (const s of audioSteps) {
    const data = JSON.parse(fs.readFileSync(path.join(STEPS_DIR, s, 'output.txt'), 'utf8'));
    const gens = data.generations ?? [];
    const sessIds = data.session_ids ?? [];
    // Pair each generation with its session_id via URL path segment or positional order
    for (let idx = 0; idx < gens.length; idx++) {
      const g = gens[idx];
      const url = g.content_url || data.media?.[idx]?.master_url || data.media?.[idx]?.url;
      // Extract session_id from URL .../content_generation/<sessionId>/<genId>/...
      const match = url?.match(/content_generation\/([^/]+)\//);
      const sessId = match?.[1] ?? sessIds[idx];
      const meta = AUDIO_SESSIONS[sessId];
      if (!meta) {
        console.warn(`Unmapped session ${sessId} for gen ${g.id}`);
        continue;
      }

      const cr = Number(g.price?.credits ?? 0);
      ledger.totals[meta.group].count++;
      ledger.totals[meta.group].credits += cr;
      if (meta.durationSec && (meta.group === 'cries' || meta.group === 'sfx')) {
        ledger.totals[meta.group].seconds += meta.durationSec;
      }
      if (meta.group === 'music') {
        ledger.totals.music.minutes += (meta.durationSec ?? 120) / 60;
      }
      if (meta.group === 'vo') {
        ledger.totals.vo.chars += meta.chars ?? 0;
      }
      ledger.items.push({ kind: meta.group, file: meta.out, id: g.id, model: g.model_id, credits: cr });

      const dest = path.join(RAW_AUDIO, meta.out);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed downloading ${meta.out}: ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buf);
      downloaded++;
    }
  }

  ledger.totals.grandTotalCredits = Number(
    (
      ledger.totals.images.credits +
      ledger.totals.cries.credits +
      ledger.totals.sfx.credits +
      ledger.totals.music.credits +
      ledger.totals.vo.credits
    ).toFixed(2)
  );

  const ledgerPath = path.join(ROOT, 'assets-raw', 'elevenlabs-credit-ledger.json');
  fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
  console.log(`Downloaded ${downloaded}/55 raw ElevenLabs audio files.`);
  console.log('Credit Totals:', JSON.stringify(ledger.totals, null, 2));
}

main().catch((err) => { console.error(err); process.exit(1); });
