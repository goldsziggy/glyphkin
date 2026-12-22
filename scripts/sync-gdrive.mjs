#!/usr/bin/env node
/**
 * Glyphkin Idempotent Code Sync -> Google Drive (XploreOS/Glyphkin/Code/)
 *
 * 1. Builds a clean git archive (`dist/glyphkin-source-main.zip`) from HEAD.
 * 2. Ensures `Code/` exists inside the target Drive folder (default: XploreOS/Glyphkin/).
 * 3. Uploads/updates `glyphkin-source-main.zip` (complete repo snapshot) AND
 *    mirrors the full browsable source tree (`src/`, `scripts/`, `tests/`,
 *    `public/{manifest,manual}.json`, root configs, `README.md`) in-place
 *    using `gdrive mutate upload` / `gdrive mutate update` (no duplicates).
 * 4. Writes `SYNC_MANIFEST.json` recording commit SHA, GitHub link, and Drive IDs.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const DRIVE_ROOT_ID = process.env.GLYPHKIN_GDRIVE_ROOT_ID || '1pi_7O3j1_lkca2Iz34VcNfB66x9aYtsb';
const GITHUB_URL = 'https://github.com/goldsziggy/glyphkin';
const RELEASE_URL = 'https://github.com/goldsziggy/glyphkin/releases/tag/v1.0.0-mvp';

const ROOT_FILES = [
  'README.md',
  '.gitignore',
  'index.html',
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.json',
  'vite.config.ts',
];

const EXTRA_FILES = [
  'public/manifest.json',
  'public/manual.json',
];

const MIRROR_DIRS = ['src', 'scripts', 'tests'];

function ensureGdriveOnPath() {
  const agyBin = path.join(os.homedir(), '.gemini', 'antigravity', 'bin');
  const current = process.env.PATH || '';
  if (fs.existsSync(agyBin) && !current.toLowerCase().includes(agyBin.toLowerCase())) {
    process.env.PATH = `${agyBin}${path.delimiter}${current}`;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseJsonLoose(stdout) {
  const text = (stdout || '').trim();
  const startObj = text.indexOf('{');
  const startArr = text.indexOf('[');
  let start = -1;
  if (startObj >= 0 && startArr >= 0) start = Math.min(startObj, startArr);
  else start = Math.max(startObj, startArr);
  if (start < 0) return null;
  try {
    return JSON.parse(text.slice(start));
  } catch {
    return null;
  }
}

function quoteWinArg(arg) {
  if (/[\s"&|<>^()]/.test(arg)) {
    return `"${arg.replace(/"/g, '\\"')}"`;
  }
  return arg;
}

async function runGdrive(args, maxRetries = 6) {
  const backoff = [2500, 5000, 9000, 15000, 22000, 30000];
  const isWin = process.platform === 'win32';
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = isWin
      ? spawnSync('gdrive', args.map(quoteWinArg), { encoding: 'utf8', env: process.env, shell: true })
      : spawnSync('gdrive', args, { encoding: 'utf8', env: process.env });
    if (res.status === 0) {
      return { stdout: res.stdout || '', stderr: res.stderr || '' };
    }
    const combined = `${res.error ? `${res.error.message}\n` : ''}${res.stdout || ''}\n${res.stderr || ''}`;
    const isTransient = /RATE_LIMIT_EXCEEDED|rateLimitExceeded|userRateLimitExceeded|429|503|500|timeout/i.test(combined);
    if (!isTransient || attempt === maxRetries) {
      throw new Error(`gdrive ${args.join(' ')} failed (code ${res.status}):\n${combined.trim()}`);
    }
    const waitMs = backoff[Math.min(attempt, backoff.length - 1)];
    console.warn(`[gdrive retry ${attempt + 1}/${maxRetries}] transient quota/network error; waiting ${(waitMs / 1000).toFixed(1)}s...`);
    await sleep(waitMs);
  }
  throw new Error('Unreachable retry state');
}

const folderChildrenCache = new Map(); // folderId -> Map<name, { id, mimeType }>

async function listFolder(folderId) {
  if (folderChildrenCache.has(folderId)) return folderChildrenCache.get(folderId);
  const { stdout } = await runGdrive(['readonly', 'ls', folderId, '--json']);
  const items = parseJsonLoose(stdout) || [];
  const map = new Map();
  for (const item of items) {
    if (item && item.name && item.id) {
      map.set(item.name, { id: item.id, mimeType: item.mimeType || '' });
    }
  }
  folderChildrenCache.set(folderId, map);
  return map;
}

async function ensureFolder(parentId, name) {
  const children = await listFolder(parentId);
  const existing = children.get(name);
  if (existing && existing.mimeType === 'application/vnd.google-apps.folder') {
    return existing.id;
  }
  const { stdout } = await runGdrive(['mutate', 'mkdir', name, '--parent', parentId, '--json']);
  const parsed = parseJsonLoose(stdout);
  let id = parsed?.id;
  if (!id) {
    const m = stdout.match(/ID:\s*([A-Za-z0-9_-]+)/);
    id = m ? m[1] : null;
  }
  if (!id) {
    // Re-list parent as fallback
    folderChildrenCache.delete(parentId);
    const refreshed = await listFolder(parentId);
    id = refreshed.get(name)?.id;
  }
  if (!id) throw new Error(`Could not determine Drive folder ID for created folder "${name}"`);
  children.set(name, { id, mimeType: 'application/vnd.google-apps.folder' });
  folderChildrenCache.set(id, new Map());
  await sleep(120);
  return id;
}

async function upsertFile(parentId, localPath, remoteName = path.basename(localPath)) {
  const children = await listFolder(parentId);
  const existing = children.get(remoteName);
  let action = 'upload';
  let fileId = existing?.id || null;

  if (existing && existing.mimeType !== 'application/vnd.google-apps.folder') {
    action = 'update';
    await runGdrive(['mutate', 'update', existing.id, localPath, '--json']);
  } else {
    const { stdout } = await runGdrive(['mutate', 'upload', localPath, '--parent', parentId, '--json']);
    const parsed = parseJsonLoose(stdout);
    fileId = parsed?.id || (stdout.match(/ID:\s*([A-Za-z0-9_-]+)/)?.[1] ?? null);
    if (fileId) {
      children.set(remoteName, { id: fileId, mimeType: 'application/octet-stream' });
    }
  }
  await sleep(120);
  return { action, id: fileId };
}

function collectFilesRecursive(relDir) {
  const absDir = path.join(ROOT, relDir);
  if (!fs.existsSync(absDir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const rel = path.posix.join(relDir.replace(/\\/g, '/'), entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(rel));
    } else if (entry.isFile()) {
      results.push(rel);
    }
  }
  return results;
}

async function run() {
  ensureGdriveOnPath();

  const shaRes = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  const fullShaRes = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  const branchRes = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  const commitShort = (shaRes.stdout || 'unknown').trim();
  const commitFull = (fullShaRes.stdout || 'unknown').trim();
  const branch = (branchRes.stdout || 'main').trim();

  // 1. Build clean git archive snapshot of tracked HEAD
  fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
  const archiveName = `glyphkin-source-${branch}.zip`;
  const archivePath = path.join(ROOT, 'dist', archiveName);
  const arch = spawnSync('git', ['archive', '--format=zip', '--prefix=glyphkin/', `--output=${archivePath}`, 'HEAD'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (arch.status !== 0) {
    throw new Error(`git archive failed:\n${arch.stderr}`);
  }
  const archiveBytes = fs.statSync(archivePath).size;
  console.log(`Built ${archiveName} (${(archiveBytes / (1024 * 1024)).toFixed(2)} MB) from ${branch}@${commitShort}`);

  // 2. Ensure Code/ folder under XploreOS/Glyphkin/
  const codeFolderId = await ensureFolder(DRIVE_ROOT_ID, 'Code');
  console.log(`Target Drive folder: XploreOS/Glyphkin/Code/ (ID: ${codeFolderId})`);

  // 3. Upload/update full repo archive
  const archiveRes = await upsertFile(codeFolderId, archivePath, archiveName);
  console.log(`[${archiveRes.action}] ${archiveName} (ID: ${archiveRes.id})`);

  // 4. Gather all browsable source files
  const relFiles = [
    ...ROOT_FILES.filter((f) => fs.existsSync(path.join(ROOT, f))),
    ...EXTRA_FILES.filter((f) => fs.existsSync(path.join(ROOT, f))),
    ...MIRROR_DIRS.flatMap((d) => collectFilesRecursive(d)),
  ].sort();

  const synced = [];
  let uploadedCount = 0;
  let updatedCount = 0;

  for (let i = 0; i < relFiles.length; i++) {
    const rel = relFiles[i];
    const parts = rel.split('/');
    const fileName = parts.pop();
    let parentId = codeFolderId;
    for (const seg of parts) {
      parentId = await ensureFolder(parentId, seg);
    }
    const localAbs = path.join(ROOT, ...rel.split('/'));
    const res = await upsertFile(parentId, localAbs, fileName);
    if (res.action === 'upload') uploadedCount++;
    else updatedCount++;
    synced.push({ path: rel, id: res.id, action: res.action });
    if ((i + 1) % 10 === 0 || i === relFiles.length - 1) {
      console.log(`Synced ${i + 1}/${relFiles.length} source files...`);
    }
  }

  // 5. Upload/update SYNC_MANIFEST.json
  const manifestPath = path.join(ROOT, 'dist', 'SYNC_MANIFEST.json');
  const manifest = {
    project: 'Glyphkin',
    syncedAt: new Date().toISOString(),
    git: {
      branch,
      commit: commitFull,
      shortSha: commitShort,
      githubRepo: GITHUB_URL,
      releaseUrl: RELEASE_URL,
    },
    drive: {
      rootFolderId: DRIVE_ROOT_ID,
      codeFolderId,
      codeFolderUrl: `https://drive.google.com/drive/folders/${codeFolderId}`,
      fullRepoArchive: {
        name: archiveName,
        id: archiveRes.id,
        bytes: archiveBytes,
      },
    },
    counts: {
      totalSourceFiles: synced.length,
      uploaded: uploadedCount,
      updated: updatedCount,
    },
    files: synced,
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const manifestRes = await upsertFile(codeFolderId, manifestPath, 'SYNC_MANIFEST.json');

  console.log('\nGoogle Drive Code Sync COMPLETE:');
  console.log(JSON.stringify({
    codeFolderId,
    codeFolderUrl: manifest.drive.codeFolderUrl,
    archiveId: archiveRes.id,
    manifestId: manifestRes.id,
    commit: `${branch}@${commitShort}`,
    totalSourceFiles: synced.length,
    uploaded: uploadedCount,
    updated: updatedCount,
  }, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
