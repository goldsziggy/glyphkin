import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const mode = process.argv[2] || 'hybrid_deployed';
if (!['offline_strict', 'offline_lan', 'hybrid_deployed'].includes(mode)) {
  console.error(`Invalid network build profile: ${mode}`);
  process.exit(1);
}

console.log(`Building Glyphkin with VITE_NET_MODE=${mode}...`);
const env = { ...process.env, VITE_NET_MODE: mode };

const tscBin = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');

const tsc = spawnSync(process.execPath, [tscBin, '--noEmit'], {
  cwd: ROOT,
  stdio: 'inherit',
  env,
});
if (tsc.status !== 0) process.exit(tsc.status ?? 1);

const vite = spawnSync(process.execPath, [viteBin, 'build'], {
  cwd: ROOT,
  stdio: 'inherit',
  env,
});
process.exit(vite.status ?? 0);
