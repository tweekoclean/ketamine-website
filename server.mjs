import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DIST_DIR = resolve(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 80;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer(async (req, res) => {
  try {
    const rawUrl = (req.url || '/').split('?')[0];
    const safePath = normalize(decodeURIComponent(rawUrl)).replace(/^(\.\.[/\\])+/, '');
    let filePath = join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

    // Ensure path stays strictly inside DIST_DIR
    if (!filePath.startsWith(DIST_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    let existsAsFile = false;
    try {
      const info = await stat(filePath);
      existsAsFile = info.isFile();
    } catch {
      existsAsFile = false;
    }

    // SPA fallback for routes like /status and /dashboard
    if (!existsAsFile) {
      filePath = join(DIST_DIR, 'index.html');
    }

    const content = await readFile(filePath);
    const ext = extname(filePath).toLowerCase();
    const isHashedAsset = filePath.includes(`${join('dist', 'assets')}`);

    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': isHashedAsset
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=300',
    });
    res.end(content);
  } catch (err) {
    console.error('Server error:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Ketamine website listening on http://0.0.0.0:${PORT}`);
});
