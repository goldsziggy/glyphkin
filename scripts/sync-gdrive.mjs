/**
 * Glyphkin v2.0 Google Drive Release & Artifact Sync
 *
 * Syncs:
 *  1) dist/glyphkin.zip -> updates existing Drive file ID 1BOx-7SjpMYXB2J8wbD9H3yejBxI8B_qL
 *  2) dist/glyphkin-source-v2.0.zip -> XploreOS/Glyphkin/Code/ (1iHST8O6eYUlEQx5QzS-bRuxgNlFojRRh)
 *  3) Browsable unpacked key files (SYNC_MANIFEST.json, README.md, public/CREDITS.md, public/manual.json)
 *     -> XploreOS/Glyphkin/Code/ (1iHST8O6eYUlEQx5QzS-bRuxgNlFojRRh)
 *  4) v2_*.png QA screenshots & showcase video (*.mp4 / *.webm)
 *     -> Artifacts/ (1eUm6ee2iw03bjFM15RoF9H3hULbN29fR)
 *
 * Usage:
 *   node scripts/sync-gdrive.mjs [--dry-run] [--rebuild-source]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import archiver from 'archiver';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const QA_DIR = path.join(ROOT, 'docs', 'qa');

const DRIVE_TARGETS = {
  sideloadZipFileId: '1BOx-7SjpMYXB2J8wbD9H3yejBxI8B_qL',
  codeFolderId: '1iHST8O6eYUlEQx5QzS-bRuxgNlFojRRh',
  artifactsFolderId: '1eUm6ee2iw03bjFM15RoF9H3hULbN29fR',
};

const SIDELOAD_ZIP_PATH = path.join(DIST_DIR, 'glyphkin.zip');
const SOURCE_ZIP_PATH = path.join(DIST_DIR, 'glyphkin-source-v3.0.zip');
const SYNC_MANIFEST_PATH = path.join(DIST_DIR, 'SYNC_MANIFEST.json');

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const REBUILD_SOURCE = args.has('--rebuild-source');

function runGdrive(cliArgs) {
  if (DRY_RUN && cliArgs[0] === 'mutate') {
    console.log(`[dry-run] gdrive ${cliArgs.join(' ')}`);
    return '';
  }
  const isWin = process.platform === 'win32';
  const agyBin = path.join(process.env.USERPROFILE || process.env.HOME || '', '.gemini', 'antigravity', 'bin');
  const env = { ...process.env };
  if (fs.existsSync(agyBin) && !(env.PATH || '').includes(agyBin)) {
    env.PATH = `${agyBin}${path.delimiter}${env.PATH || ''}`;
  }
  return execFileSync(isWin ? 'gdrive.cmd' : 'gdrive', cliArgs, {
    cwd: ROOT,
    env,
    shell: isWin,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function listDriveFolderByName(folderId) {
  const byName = new Map();
  if (DRY_RUN) return byName;

  const raw = runGdrive(['readonly', 'ls', folderId]);
  // Parse lines from gdrive readonly ls (handles table/tab/space or JSON formats gracefully)
  const trimmed = raw.trim();
  if (!trimmed) return byName;

  try {
    const parsed = JSON.parse(trimmed);
    const items = Array.isArray(parsed) ? parsed : parsed.files || [];
    for (const item of items) {
      if (item?.id && item?.name) {
        byName.set(String(item.name), String(item.id));
      }
    }
    return byName;
  } catch {
    // Line-oriented output: first token = Drive file ID, remainder = name (or tab-separated)
    for (const line of trimmed.split(/\r?\n/)) {
      const clean = line.trim();
      if (!clean || /^ID\b/i.test(clean) || /^-+$/.test(clean)) continue;
      const parts = clean.split(/\t+|\s{2,}/);
      if (parts.length >= 2 && /^[a-zA-Z0-9_-]{15,}$/.test(parts[0])) {
        byName.set(parts[1].trim(), parts[0].trim());
      }
    }
    return byName;
  }
}

function upsertFileInFolder(localPath, folderId, existingMap) {
  const fileName = path.basename(localPath);
  const existingId = existingMap.get(fileName);
  const sizeKb = (fs.statSync(localPath).size / 1024).toFixed(1);

  if (existingId) {
    console.log(`[sync:gdrive] Updating ${fileName} (${sizeKb} KB) -> file ${existingId}`);
    runGdrive(['mutate', 'update', existingId, localPath]);
    return { action: 'updated', fileName, fileId: existingId };
  }

  console.log(`[sync:gdrive] Uploading ${fileName} (${sizeKb} KB) -> folder ${folderId}`);
  runGdrive(['mutate', 'upload', localPath, '--parent', folderId]);
  return { action: 'uploaded', fileName, folderId };
}

async function buildSourceArchiveIfNeeded() {
  if (fs.existsSync(SOURCE_ZIP_PATH) && !REBUILD_SOURCE) {
    return;
  }
  fs.mkdirSync(DIST_DIR, { recursive: true });
  if (fs.existsSync(SOURCE_ZIP_PATH)) {
    fs.unlinkSync(SOURCE_ZIP_PATH);
  }

  console.log(`[sync:gdrive] Building source archive -> ${SOURCE_ZIP_PATH}`);
  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(SOURCE_ZIP_PATH);
    const archive = archiver('zip', { zlib: { level: 9 } });
    output.on('close', resolve);
    output.on('error', reject);
    archive.on('warning', (err) => {
      if (err.code !== 'ENOENT') reject(err);
    });
    archive.on('error', reject);

    archive.pipe(output);
    archive.glob('**/*', {
      cwd: ROOT,
      dot: false,
      ignore: [
        'node_modules/**',
        'dist/**',
        '.git/**',
        'assets-raw/**',
        'docs/qa/raw-video/**',
        'docs/qa/raw-v2-video/**',
        '**/*.log',
      ],
    });
    void archive.finalize();
  });
}

function getGitCommitShort() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim();
  } catch {
    return 'unknown';
  }
}

function collectArtifactFiles() {
  const found = [];
  const searchDirs = [QA_DIR, path.join(ROOT, 'artifacts'), DIST_DIR];
  const seen = new Set();

  for (const dir of searchDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const name = entry.name;
      const isV2Png = /^v2_.*\.png$/i.test(name);
      const isShowcaseVideo =
        /(?:showcase|glyphkin|demo|v2).*\.(?:mp4|webm)$/i.test(name) ||
        /\.(?:mp4|webm)$/i.test(name);
      if (!isV2Png && !isShowcaseVideo) continue;
      if (seen.has(name)) continue;
      seen.add(name);
      found.push(path.join(dir, name));
    }
  }
  return found.sort();
}

function writeSyncManifest(keyFiles, artifactFiles) {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const fileEntry = (p) => ({
    name: path.basename(p),
    relativePath: path.relative(ROOT, p).replace(/\\/g, '/'),
    bytes: fs.existsSync(p) ? fs.statSync(p).size : 0,
  });

  const manifest = {
    project: pkg.name ?? 'glyphkin',
    version: pkg.version ?? '2.0.0',
    syncedAt: new Date().toISOString(),
    gitCommit: getGitCommitShort(),
    driveTargets: DRIVE_TARGETS,
    bundles: {
      sideloadZip: fileEntry(SIDELOAD_ZIP_PATH),
      sourceZip: fileEntry(SOURCE_ZIP_PATH),
    },
    codeFiles: keyFiles.map(fileEntry),
    artifacts: artifactFiles.map(fileEntry),
  };

  fs.writeFileSync(SYNC_MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifest;
}

async function main() {
  if (!DRY_RUN) {
    // Verify gdrive CLI is reachable before mutating anything
    const ver = runGdrive(['--version']).trim();
    console.log(`[sync:gdrive] Using ${ver}`);
  } else {
    console.log('[sync:gdrive] DRY-RUN mode enabled (no remote Drive writes).');
  }

  if (!fs.existsSync(SIDELOAD_ZIP_PATH)) {
    throw new Error(
      `Missing ${SIDELOAD_ZIP_PATH}. Run "pnpm run build:zip" before syncing to Google Drive.`
    );
  }

  await buildSourceArchiveIfNeeded();

  const unpackedKeyFiles = [
    path.join(ROOT, 'README.md'),
    path.join(ROOT, 'public', 'CREDITS.md'),
    path.join(ROOT, 'public', 'manual.json'),
  ].filter((p) => fs.existsSync(p));

  const artifactFiles = collectArtifactFiles();
  writeSyncManifest(unpackedKeyFiles, artifactFiles);

  // 1) Update dist/glyphkin.zip in-place (preserves Drive link & permissions)
  const zipMb = (fs.statSync(SIDELOAD_ZIP_PATH).size / (1024 * 1024)).toFixed(2);
  console.log(
    `[sync:gdrive] Updating sideload zip dist/glyphkin.zip (${zipMb} MB) -> ${DRIVE_TARGETS.sideloadZipFileId}`
  );
  runGdrive(['mutate', 'update', DRIVE_TARGETS.sideloadZipFileId, SIDELOAD_ZIP_PATH]);

  // 2) Sync source zip + unpacked key files + SYNC_MANIFEST.json into XploreOS/Glyphkin/Code/
  const existingCodeFiles = listDriveFolderByName(DRIVE_TARGETS.codeFolderId);
  const codeUploadList = [SOURCE_ZIP_PATH, SYNC_MANIFEST_PATH, ...unpackedKeyFiles];
  for (const filePath of codeUploadList) {
    upsertFileInFolder(filePath, DRIVE_TARGETS.codeFolderId, existingCodeFiles);
  }

  // 3) Sync v2_*.png screenshots & showcase videos into Artifacts/
  const existingArtifactFiles = listDriveFolderByName(DRIVE_TARGETS.artifactsFolderId);
  if (artifactFiles.length === 0) {
    console.log('[sync:gdrive] No v2_*.png or showcase video artifacts found yet; skipping Artifacts/ upload.');
  } else {
    for (const artPath of artifactFiles) {
      upsertFileInFolder(artPath, DRIVE_TARGETS.artifactsFolderId, existingArtifactFiles);
    }
  }

  console.log(
    `[sync:gdrive] Complete! Synced sideload zip, ${codeUploadList.length} Code/ files, and ${artifactFiles.length} Artifacts/ files.`
  );
}

main().catch((err) => {
  console.error(`[sync:gdrive] ERROR: ${err.message}`);
  process.exit(1);
});
