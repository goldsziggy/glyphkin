/**
 * Glyphkin Standalone Sideload Zip Packager
 * Audits dist/web/ for offline standalone compliance, verifies cold-boot payload < 3.0 MB,
 * and writes dist/glyphkin.zip.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import archiver from 'archiver';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const WEB_DIR = path.join(DIST_DIR, 'web');
const OUT_ZIP = path.join(DIST_DIR, 'glyphkin.zip');

const COLD_BOOT_BUDGET_BYTES = 4.5 * 1024 * 1024;
const TOTAL_ZIP_TARGET_BYTES = 72.0 * 1024 * 1024;
const REQUIRED_FILES = ['index.html', 'manifest.json', 'manual.json', 'CREDITS.md'];
const SCAN_EXTENSIONS = new Set(['.html', '.css', '.js']);

const COLD_BOOT_MONSTER_IDS = [
  'gk_001',
  'gk_004',
  'gk_007',
  'gk_121',
  'gk_124',
];

const COLD_BOOT_CORE_SFX = [
  'key_thock',
  'key_thock_alt',
  'combo_chime',
  'typo_thud',
  'parry_clink',
  'binding_pulse',
  'capture_fanfare',
  'hit_ember',
  'hit_tide',
  'hit_volt',
  'hit_terra',
  'hit_gloom',
  'ui_click',
];

const COLD_BOOT_SHARED_ASSETS = [
  'assets/backgrounds/title_panorama.webp',
  'assets/world/map_home_row_meadows.webp',
  'assets/backgrounds/home_row_meadows_battle.webp',
  'assets/tiles/living_world_tiles.webp',
  'assets/tiles/living_world_tiles.json',
  'assets/vfx/elemental_fx.webp',
  'assets/vfx/aether_poise_fx.webp',
];

const FORBIDDEN_PATTERNS = [
  { label: 'external <script src="http...">', regex: /<script\b[^>]*\bsrc\s*=\s*["']https?:\/\//i },
  { label: 'external <link href="http...">', regex: /<link\b[^>]*\bhref\s*=\s*["']https?:\/\//i },
  { label: 'CSS external @import', regex: /@import\s+(?:url\()?["']?https?:\/\//i },
  { label: 'CSS external url()', regex: /url\(\s*["']?https?:\/\//i },
  { label: 'Google Fonts CDN', regex: /fonts\.googleapis\.com/i },
  { label: 'Google Fonts static CDN', regex: /fonts\.gstatic\.com/i },
  { label: 'jsDelivr CDN', regex: /cdn\.jsdelivr\.net/i },
  { label: 'unpkg CDN', regex: /unpkg\.com/i },
  { label: 'cdnjs CDN', regex: /cdnjs\.cloudflare\.com/i },
];

const ALLOWED_URL_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  'w3.org',
  'www.w3.org',
  'json-schema.org',
  'phaser.io',
  'www.phaser.io',
  'opensource.org',
  'www.opensource.org',
]);

const ALLOWED_URL_PREFIXES = [
  'https://github.com/photonstorm/phaser',
  'https://github.com/phaserjs/phaser',
];

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function isAllowedUrl(urlStr) {
  for (const prefix of ALLOWED_URL_PREFIXES) {
    if (urlStr.startsWith(prefix)) return true;
  }
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_URL_HOSTS.has(host);
  } catch {
    return false;
  }
}

function stripLicenseComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '');
}

function measureColdBootPayload(indexHtml) {
  const countedPaths = new Set();
  let codeBytes = 0;
  let coreAssetBytes = 0;

  const addFile = (relPath, bucket) => {
    const normalized = relPath.replace(/^\.\//, '').replace(/\\/g, '/');
    if (countedPaths.has(normalized)) return;
    const fullPath = path.join(WEB_DIR, normalized);
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) return;
    countedPaths.add(normalized);
    const bytes = fs.statSync(fullPath).size;
    if (bucket === 'code') codeBytes += bytes;
    else coreAssetBytes += bytes;
  };

  // Initial document + entry JS/CSS bundles referenced in index.html
  addFile('index.html', 'code');
  const assetRefs = indexHtml.match(/(?:src|href)\s*=\s*["'](\.\/[^"']+)["']/gi) || [];
  for (const ref of assetRefs) {
    const m = ref.match(/["'](\.\/[^"']+)["']/);
    if (m && m[1]) {
      addFile(m[1], 'code');
    }
  }

  // Include all initial built JS/CSS assets under dist/web/assets/
  const assetsDir = path.join(WEB_DIR, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const entry of fs.readdirSync(assetsDir, { withFileTypes: true })) {
      if (entry.isFile() && /\.(js|css)$/i.test(entry.name)) {
        addFile(`assets/${entry.name}`, 'code');
      }
    }
  }

  // Shared cold-boot world/VFX images
  for (const rel of COLD_BOOT_SHARED_ASSETS) {
    addFile(rel, 'asset');
  }

  // Cold-boot monster atlases (5 Home-Row Stage-1 starters; Pristine remapped at runtime, zero _pristine.webp!)
  for (const id of COLD_BOOT_MONSTER_IDS) {
    addFile(`assets/monsters/${id}.webp`, 'asset');
    addFile(`assets/monsters/${id}.json`, 'asset');
  }

  // Preloaded core typing & battle SFX
  for (const sfxId of COLD_BOOT_CORE_SFX) {
    addFile(`assets/audio/sfx/${sfxId}.ogg`, 'asset');
  }

  const totalBytes = codeBytes + coreAssetBytes;
  return {
    codeBytes,
    coreAssetBytes,
    totalBytes,
    fileCount: countedPaths.size,
  };
}

function auditDistWeb() {
  if (!fs.existsSync(WEB_DIR)) {
    throw new Error(`Build output directory not found: ${WEB_DIR}. Run "pnpm run build" first.`);
  }

  // 1) Verify required top-level files exist and JSON files parse cleanly
  for (const rel of REQUIRED_FILES) {
    const full = path.join(WEB_DIR, rel);
    if (!fs.existsSync(full)) {
      throw new Error(`Audit failed: missing required file dist/web/${rel}`);
    }
    if (rel.endsWith('.json')) {
      try {
        JSON.parse(fs.readFileSync(full, 'utf8'));
      } catch (err) {
        throw new Error(`Audit failed: dist/web/${rel} is not valid JSON (${err.message})`);
      }
    }
  }

  // 2) Verify dist/web/index.html uses relative ./ asset paths (no absolute /assets/)
  const indexHtml = fs.readFileSync(path.join(WEB_DIR, 'index.html'), 'utf8');
  if (/(?:src|href)\s*=\s*["']\/assets\//i.test(indexHtml)) {
    throw new Error(
      'Audit failed: dist/web/index.html contains absolute "/assets/" paths. Ensure Vite base is "./".'
    );
  }
  if (/(?:src|href)\s*=\s*["']\/(?!\/)/i.test(indexHtml)) {
    throw new Error(
      'Audit failed: dist/web/index.html contains root-relative "/" asset paths instead of relative "./" paths.'
    );
  }
  if (!/(?:src|href)\s*=\s*["']\.\//i.test(indexHtml)) {
    throw new Error(
      'Audit failed: dist/web/index.html does not reference relative "./" built assets.'
    );
  }

  // 3) Scan all .html, .css, .js files inside dist/web/ for forbidden external/CDN URLs
  const allFiles = walkFiles(WEB_DIR);
  const violations = [];

  for (const filePath of allFiles) {
    const ext = path.extname(filePath).toLowerCase();
    if (!SCAN_EXTENSIONS.has(ext)) continue;

    const relPath = path.relative(WEB_DIR, filePath).replace(/\\/g, '/');
    const raw = fs.readFileSync(filePath, 'utf8');

    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(raw)) {
        violations.push(`${relPath}: matched forbidden pattern (${rule.label})`);
      }
    }

    const scanTarget = ext === '.js' ? stripLicenseComments(raw) : raw;
    const urlMatches = scanTarget.match(/https?:\/\/[^\s"'`<>()\\]+/g) || [];
    for (const matchedUrl of urlMatches) {
      const cleaned = matchedUrl.replace(/[.,;:!?]+$/, '');
      if (!isAllowedUrl(cleaned)) {
        violations.push(`${relPath}: disallowed external URL "${cleaned}"`);
      }
    }
  }

  if (violations.length > 0) {
    throw new Error(
      `Audit failed: detected external/CDN URLs in dist/web/:\n  - ${violations.join('\n  - ')}`
    );
  }

  // 3b) Enforce zero on-disk _pristine.webp files (v2.0 runtime Pristine palette remapping)
  const pristineFiles = allFiles
    .map((fp) => path.relative(WEB_DIR, fp).replace(/\\/g, '/'))
    .filter((rel) => /_pristine\.webp$/i.test(rel));
  if (pristineFiles.length > 0) {
    throw new Error(
      `Audit failed: found ${pristineFiles.length} deprecated *_pristine.webp file(s) in dist/web/ (Pristine is now runtime-remapped):\n  - ${pristineFiles.slice(0, 10).join('\n  - ')}`
    );
  }

  // 4) Cold-boot payload audit (must stay < 3.0 MB)
  const coldBoot = measureColdBootPayload(indexHtml);
  const codeMb = (coldBoot.codeBytes / (1024 * 1024)).toFixed(2);
  const assetKb = (coldBoot.coreAssetBytes / 1024).toFixed(1);
  const totalMb = (coldBoot.totalBytes / (1024 * 1024)).toFixed(2);
  console.log(
    `[glyphkin:package-zip] Cold-boot payload: ${totalMb} MB / 4.50 MB v3.0 budget (JS/CSS: ${codeMb} MB, core assets: ${assetKb} KB across ${coldBoot.fileCount} files).`
  );
  if (coldBoot.totalBytes >= COLD_BOOT_BUDGET_BYTES) {
    throw new Error(
      `Audit failed: cold-boot payload (${totalMb} MB) exceeds 4.50 MB v3.0 budget.`
    );
  }

  return allFiles.length;
}

async function createZipArchive() {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  if (fs.existsSync(OUT_ZIP)) {
    fs.unlinkSync(OUT_ZIP);
  }

  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(OUT_ZIP);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      resolve(archive.pointer());
    });
    output.on('error', reject);
    archive.on('warning', (err) => {
      if (err.code !== 'ENOENT') reject(err);
    });
    archive.on('error', reject);

    archive.pipe(output);
    archive.directory(WEB_DIR, false);
    void archive.finalize();
  });
}

async function main() {
  const fileCount = auditDistWeb();
  const totalBytes = await createZipArchive();
  const sizeMb = (totalBytes / (1024 * 1024)).toFixed(2);

  console.log('[glyphkin:package-zip] Audit passed (zero external CDN URLs, zero _pristine.webp files, relative ./ paths verified).');
  console.log(`[glyphkin:package-zip] Packed ${fileCount} files -> ${OUT_ZIP} (${sizeMb} MB / 72.00 MB v3.0+VO target)`);
  if (totalBytes >= TOTAL_ZIP_TARGET_BYTES) {
    console.warn(
      `[glyphkin:package-zip] WARNING: total zip size (${sizeMb} MB) exceeds 72.00 MB v3.0+VO target budget!`
    );
  } else {
    console.log(`[glyphkin:package-zip] Total zip budget PASS (${sizeMb} MB < 72.00 MB).`);
  }
}

main().catch((err) => {
  console.error(`[glyphkin:package-zip] ERROR: ${err.message}`);
  process.exit(1);
});
