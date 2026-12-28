import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { attachMultiplayerServer } from './server/multiplayerServer.mjs';
import { listLocalLanIpv4Addresses } from './server/networkPolicyServer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, 'dist', 'web');
const PORT = Number.parseInt(process.env.PORT ?? '8080', 10) || 8080;
const argv = new Set(process.argv.slice(2));
const RAW_NET_MODE = argv.has('--offline')
  ? 'offline_strict'
  : argv.has('--lan-only')
    ? 'offline_lan'
    : (process.env.GLYPHKIN_NET_MODE ?? 'hybrid_deployed');
const NET_MODE = ['offline_strict', 'offline_lan', 'hybrid_deployed'].includes(RAW_NET_MODE)
  ? RAW_NET_MODE
  : 'hybrid_deployed';
const HOST = NET_MODE === 'offline_strict' ? '127.0.0.1' : '0.0.0.0';
const TRUST_PROXY =
  process.env.TRUST_PROXY === '1' ||
  process.env.TRUST_PROXY === 'true' ||
  Boolean(process.env.K_SERVICE || process.env.CLOUD_RUN_JOB);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.opus': 'audio/ogg; codecs=opus',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.md']);

function resolveStaticPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const cleanPath = decoded.split('?')[0].split('#')[0];
  const relative = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const fullPath = path.resolve(DIST_DIR, relative);
  if (fullPath !== DIST_DIR && !fullPath.startsWith(DIST_DIR + path.sep)) {
    return null;
  }
  return fullPath;
}

let multiplayerApi = null;

const server = http.createServer((req, res) => {
  const method = req.method ?? 'GET';
  const reqUrl = req.url ?? '/';

  if (reqUrl === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('ok');
    return;
  }

  if (multiplayerApi && multiplayerApi.handleHttpRequest(req, res)) {
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let filePath = resolveStaticPath(reqUrl);
  if (!filePath) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  let stat;
  try {
    stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stat = fs.statSync(filePath);
    }
  } catch {
    // SPA fallback for extensionless routes; real missing asset returns 404
    const ext = path.extname(filePath);
    if (!ext) {
      filePath = path.join(DIST_DIR, 'index.html');
      try {
        stat = fs.statSync(filePath);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const isHtml = ext === '.html';
  const isHashedAsset = filePath.includes(`${path.sep}assets${path.sep}`) && !isHtml;

  const headers = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': isHtml
      ? 'no-cache, must-revalidate'
      : isHashedAsset
        ? 'public, max-age=86400'
        : 'public, max-age=3600',
  };

  // Support HTTP Range requests (important for mobile Safari / audio playback)
  const rangeHeader = req.headers.range;
  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
    const [startStr, endStr] = rangeHeader.replace('bytes=', '').split('-');
    const start = startStr ? Number.parseInt(startStr, 10) : 0;
    const end = endStr ? Math.min(Number.parseInt(endStr, 10), stat.size - 1) : stat.size - 1;
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      ...headers,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Content-Length': String(end - start + 1),
    });
    if (method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
  const canGzip = COMPRESSIBLE.has(ext) && stat.size > 1024 && /\bgzip\b/i.test(acceptEncoding);

  if (canGzip) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    res.writeHead(200, headers);
    if (method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(zlib.createGzip({ level: 6 })).pipe(res);
    return;
  }

  headers['Content-Length'] = String(stat.size);
  res.writeHead(200, headers);
  if (method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

if (NET_MODE !== 'offline_strict') {
  multiplayerApi = attachMultiplayerServer(server, {
    policyMode: NET_MODE === 'offline_lan' ? 'lan_only' : 'same_network',
    trustProxy: NET_MODE === 'hybrid_deployed' && TRUST_PROXY,
  });
}

server.listen(PORT, HOST, () => {
  console.log(
    `Glyphkin web server listening on http://${HOST}:${PORT} (mode=${NET_MODE}, serving ${DIST_DIR})`
  );
  if (NET_MODE === 'offline_lan') {
    const lanIps = listLocalLanIpv4Addresses();
    if (lanIps.length > 0) {
      console.log(`Local LAN Join URLs: ${lanIps.map((ip) => `http://${ip}:${PORT}`).join(', ')}`);
    }
  }
});
