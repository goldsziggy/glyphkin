#!/usr/bin/env node
/**
 * Glyphkin Standalone Sideload Zip Packager
 * Audits dist/web/ for offline standalone compliance and writes dist/glyphkin.zip.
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

const REQUIRED_FILES = ['index.html', 'manifest.json', 'manual.json'];
const SCAN_EXTENSIONS = new Set(['.html', '.css', '.js']);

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

  console.log('[glyphkin:package-zip] Audit passed (zero external CDN URLs, relative ./ paths verified).');
  console.log(`[glyphkin:package-zip] Packed ${fileCount} files -> ${OUT_ZIP} (${sizeMb} MB)`);
}

main().catch((err) => {
  console.error(`[glyphkin:package-zip] ERROR: ${err.message}`);
  process.exit(1);
});
