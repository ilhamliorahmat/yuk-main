import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'out');
const HOST = process.env.HOST || '0.0.0.0';
const rawPort = Number.parseInt(process.env.PORT || '3000', 10);
const PORT = Number.isInteger(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.wasm': 'application/wasm',
  '.apk': 'application/vnd.android.package-archive',
};

const BASE_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function isInsideOutDir(candidatePath) {
  const resolved = path.resolve(candidatePath);
  return resolved === OUT_DIR || resolved.startsWith(OUT_DIR + path.sep);
}

function isBlockedPath(pathname) {
  if (pathname.includes('\0')) return true;
  const segments = pathname.split('/').filter(Boolean);
  for (const seg of segments) {
    if (seg === '.' || seg === '..' || seg.startsWith('.')) {
      return true;
    }
  }
  const lower = pathname.toLowerCase();
  if (lower.endsWith('.php') || lower.endsWith('.phtml')) {
    return true;
  }
  return false;
}

function isApiPath(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

function getCacheControl(pathname, filePath) {
  if (pathname.startsWith('/_next/static/')) {
    return 'public, max-age=31536000, immutable';
  }
  if (pathname === '/sw.js') {
    return 'no-cache, no-store, must-revalidate';
  }
  if (path.extname(filePath).toLowerCase() === '.html') {
    return 'no-cache';
  }
  return 'public, max-age=3600';
}

function statFileIfReadable(filePath) {
  if (!isInsideOutDir(filePath)) return null;
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return null;
    const real = fs.realpathSync(filePath);
    if (!isInsideOutDir(real)) return null;
    return { filePath: real, stat };
  } catch {
    return null;
  }
}

function resolveStaticFile(pathname) {
  const trimmed = pathname.replace(/\/+$/, '') || '/';
  if (trimmed === '/') {
    return statFileIfReadable(path.join(OUT_DIR, 'index.html'));
  }

  const relative = trimmed.slice(1);
  const direct = statFileIfReadable(path.join(OUT_DIR, relative));
  if (direct) return direct;

  const withHtml = statFileIfReadable(path.join(OUT_DIR, `${relative}.html`));
  if (withHtml) return withHtml;

  const dirIndex = statFileIfReadable(path.join(OUT_DIR, relative, 'index.html'));
  if (dirIndex) return dirIndex;

  return null;
}

function sendFile(req, res, statusCode, pathname, target) {
  const ext = path.extname(target.filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const headers = {
    ...BASE_SECURITY_HEADERS,
    'Content-Type': contentType,
    'Content-Length': String(target.stat.size),
    'Cache-Control': statusCode === 404 ? 'no-cache' : getCacheControl(pathname, target.filePath),
  };

  res.writeHead(statusCode, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(target.filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { ...BASE_SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  });
  stream.pipe(res);
}

if (!fs.existsSync(OUT_DIR) || !fs.statSync(OUT_DIR).isDirectory()) {
  console.error(`Static export directory not found at ${OUT_DIR}. Run "npm run build" first.`);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url || '/';
  let pathname;
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    res.writeHead(400, { ...BASE_SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (isApiPath(pathname)) {
    const body = JSON.stringify({
      ok: false,
      error: 'PHP backend endpoints are unavailable in static Node preview mode.',
    });
    res.writeHead(503, {
      ...BASE_SECURITY_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': String(Buffer.byteLength(body)),
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {
      ...BASE_SECURITY_HEADERS,
      Allow: 'GET, HEAD',
      'Content-Type': 'text/plain; charset=utf-8',
    });
    res.end('Method Not Allowed');
    return;
  }

  if (isBlockedPath(pathname)) {
    res.writeHead(403, { ...BASE_SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const matched = resolveStaticFile(pathname);
  if (matched) {
    sendFile(req, res, 200, pathname, matched);
    return;
  }

  const notFound = statFileIfReadable(path.join(OUT_DIR, '404.html'));
  if (notFound) {
    sendFile(req, res, 404, pathname, notFound);
    return;
  }

  res.writeHead(404, { ...BASE_SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, HOST, () => {
  console.log(`Serving static export from ${OUT_DIR} on http://${HOST}:${PORT}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down static server.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
