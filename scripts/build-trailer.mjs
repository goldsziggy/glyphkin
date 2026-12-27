#!/usr/bin/env node
/**
 * Glyphkin v3.0 — Official Launch Trailer One-Command Orchestrator (`pnpm run build:trailer`)
 *
 * Flags:
 *   --skip-capture       Reuse existing captured gameplay clips
 *   --skip-cards         Reuse existing rendered 1080p60 motion-graphics cards
 *   --only-clip=<ids>    Pass `--only=<ids>` to capture-clips.mjs
 *   --only-card=<id>     Pass `--only=<id>` to render-cards.mjs
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TRAILER_SCRIPTS = path.join(__dirname, 'trailer');
const args = process.argv.slice(2);

function runNode(scriptName, extraArgs = []) {
  const full = path.join(TRAILER_SCRIPTS, scriptName);
  console.log(`\n=== [build-trailer] Running ${scriptName} ${extraArgs.join(' ')} ===`);
  const res = spawnSync(process.execPath, [full, ...extraArgs], { stdio: 'inherit' });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

const skipCapture = args.includes('--skip-capture');
const skipCards = args.includes('--skip-cards');
const onlyClip = args.find((a) => a.startsWith('--only-clip='));
const onlyCard = args.find((a) => a.startsWith('--only-card='));

if (!skipCapture) {
  runNode('capture-clips.mjs', onlyClip ? [`--only=${onlyClip.slice('--only-clip='.length)}`] : []);
}
if (!skipCards) {
  runNode('render-cards.mjs', onlyCard ? [`--only=${onlyCard.slice('--only-card='.length)}`] : []);
}
runNode('assemble-trailer.mjs');
