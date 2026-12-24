import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { initDatabase } from './server/db.mjs';
import { createApiRouter } from './server/routes.mjs';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DIST_DIR = resolve(__dirname, 'dist');
const PUBLIC_IMAGES_DIR = resolve(__dirname, 'public', 'images');
const LOADER_PATH = resolve(__dirname, 'storage', 'download', 'KetamineLoader.exe');
const PORT = Number(process.env.PORT) || 80;

const app = express();
app.set('trust proxy', 1);

// Security headers (matching ketamine_panel)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(express.json({ limit: '16mb' }));
app.use(express.urlencoded({ extended: true, limit: '16mb' }));

// Mount Ketamine Licensing API (/api/v1/*, /api/public/*, /api/auth/*, /api/user/*, /api/admin/*, /api/reseller/*, /media/*, /download/loader)
app.use(createApiRouter({ loaderFallbackPath: LOADER_PATH, publicImagesDir: PUBLIC_IMAGES_DIR }));

// Serve built Vite React frontend
if (existsSync(DIST_DIR)) {
  app.use(
    '/assets',
    express.static(join(DIST_DIR, 'assets'), {
      maxAge: '365d',
      immutable: true,
    })
  );
  app.use(express.static(DIST_DIR, { maxAge: '5m' }));

  // SPA fallback for /, /status, /dashboard, /admin, /reseller, /login, /register
  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      res.status(404).json({ ok: false, error: 'Endpoint not found' });
      return;
    }
    res.sendFile(join(DIST_DIR, 'index.html'));
  });
}

async function boot() {
  await initDatabase();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Ketamine] Server running on http://0.0.0.0:${PORT} (domain: https://ketamine.win)`);
  });
}

boot().catch((err) => {
  console.error('[Ketamine] Fatal boot error:', err);
  process.exit(1);
});
