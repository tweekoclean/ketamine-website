import crypto from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import tls from 'node:tls';
import express from 'express';
import multer from 'multer';
import * as ketCrypto from './crypto.mjs';
import * as db from './db.mjs';
import * as mailer from './mailer.mjs';
import * as services from './services.mjs';

const SITE_DOMAIN = (process.env.SITE_URL || 'https://ketamine.win').replace(/\/+$/, '');
const TOKEN_TTL = 3600;
const COOKIE_NAME = 'ketamine_sid';
const EMAIL_CODE_TTL = 600; // 10 minutes
const EMAIL_RESEND_COOLDOWN = 45; // seconds
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

function isValidEmail(raw) {
  const email = String(raw || '').trim().toLowerCase();
  if (!email || email.length > 254) return false;
  return EMAIL_REGEX.test(email);
}

function hashEmailCode(email, code) {
  return crypto
    .createHash('sha256')
    .update(`${email.toLowerCase()}:${String(code).trim()}`)
    .digest('hex');
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 64 * 1024 * 1024 }, // 64 MiB max
});

function getIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '';
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function setSessionCookie(res, token, req) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${services.SESSION_TTL}`,
  ];
  if (isHttps) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function maskKey(key) {
  return key.length > 8 ? `${key.slice(0, 4)}****${key.slice(-4)}` : key;
}

function parseDuration(body) {
  if (body?.lifetime === true || body?.lifetime === 'true' || body?.lifetime === 'on') return 0;
  const days = Math.max(0, Number(body?.days || 0));
  const hours = Math.max(0, Number(body?.hours || 0));
  return Math.floor(days * services.DAY + hours * 3600);
}

function productEntryForLoader(product, state) {
  const loadable =
    services.STATUS_LOADABLE.has(product.status) &&
    product.file_id !== null &&
    state.status === 'active';
  return {
    slug: product.slug,
    name: product.name,
    description: product.description,
    status: product.status,
    version: product.version,
    pid: Number(product.id),
    has_image: Boolean(product.image),
    loadable,
    key_status: state.status,
    lifetime: state.lifetime,
    started: state.started,
    seconds_left: state.seconds_left,
  };
}

async function fetchLiveTlsSpkiPin(siteUrl) {
  try {
    const parsed = new URL(siteUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname;
    const port = Number(parsed.port || 443);

    return await new Promise((resolvePin) => {
      const sock = tls.connect(
        { host, port, servername: host, rejectUnauthorized: false, timeout: 4000 },
        () => {
          try {
            const peer = sock.getPeerCertificate(false);
            if (!peer?.raw) {
              sock.end();
              resolvePin(null);
              return;
            }
            const x509 = new crypto.X509Certificate(peer.raw);
            const spkiDer = x509.publicKey.export({ type: 'spki', format: 'der' });
            const pin = crypto.createHash('sha256').update(spkiDer).digest();
            sock.end();
            resolvePin(pin);
          } catch {
            sock.end();
            resolvePin(null);
          }
        }
      );
      sock.on('error', () => resolvePin(null));
      sock.on('timeout', () => {
        sock.destroy();
        resolvePin(null);
      });
    });
  } catch {
    return null;
  }
}

export function createApiRouter({ loaderFallbackPath, publicImagesDir }) {
  const router = express.Router();

  // Middleware: require PostgreSQL ready for DB-backed routes
  function requireDb(req, res, next) {
    if (!db.isDbReady()) {
      res.status(503).json({
        ok: false,
        error: 'Database not connected yet. Link PostgreSQL DATABASE_URL in environment variables.',
      });
      return;
    }
    next();
  }

  // Middleware: attach current web session if present
  async function loadSession(req, _res, next) {
    req.ketSession = null;
    if (db.isDbReady()) {
      const cookies = parseCookies(req);
      const sid = cookies[COOKIE_NAME];
      if (sid) {
        try {
          req.ketSession = await services.getWebSession(sid);
          req.ketSessionToken = sid;
        } catch {
          req.ketSession = null;
        }
      }
    }
    next();
  }

  function requireRole(role) {
    return (req, res, next) => {
      if (!req.ketSession || req.ketSession.role !== role) {
        res.status(401).json({ ok: false, error: `${role} authentication required` });
        return;
      }
      next();
    };
  }

  function requireAuth(req, res, next) {
    if (!req.ketSession) {
      res.status(401).json({ ok: false, error: 'Authentication required' });
      return;
    }
    next();
  }

  async function resolveMemberUser(session, { createIfMissing = false, ip = '' } = {}) {
    const byId = await db.query(
      'SELECT id, username, email, role, hwid, created_at FROM users WHERE id = $1 AND LOWER(username) = LOWER($2)',
      [session.id, session.username]
    );
    if (byId.rows[0]) return byId.rows[0];

    const existing = await db.query(
      'SELECT id, username, email, role, hwid, created_at FROM users WHERE LOWER(username) = LOWER($1)',
      [session.username]
    );
    if (existing.rows[0]) return existing.rows[0];
    if (!createIfMissing) return null;

    const { salt, hash } = ketCrypto.hashPassword(crypto.randomBytes(24).toString('hex'));
    const now = Math.floor(Date.now() / 1000);
    const created = await db.query(
      'INSERT INTO users (username, role, pw_salt, pw_hash, last_ip, created_at, last_login) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, username, email, role, hwid, created_at',
      [session.username, session.role || 'user', salt, hash, ip, now, now]
    );
    return created.rows[0];
  }

  async function resolveResellerRecord(session) {
    const existing = await db.query(
      'SELECT * FROM resellers WHERE LOWER(username) = LOWER($1) LIMIT 1',
      [session.username]
    );
    if (existing.rows[0]) return existing.rows[0];

    // If role='reseller' was assigned directly on users without a reseller profile yet,
    // provision a default reseller profile bound to the first available product.
    const uRes = await db.query('SELECT * FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1', [
      session.username,
    ]);
    const pRes = await db.query('SELECT id FROM products ORDER BY id ASC LIMIT 1');
    if (!uRes.rows[0] || !pRes.rows[0]) return null;
    const u = uRes.rows[0];
    const inserted = await db.query(
      `INSERT INTO resellers (username, pw_salt, pw_hash, product_id, credits, active, created_at, created_by)
       VALUES ($1,$2,$3,$4,-1,TRUE,$5,'role_sync')
       RETURNING *`,
      [u.username, u.pw_salt, u.pw_hash, pRes.rows[0].id, Math.floor(Date.now() / 1000)]
    );
    return inserted.rows[0];
  }

  // Signed helper for /api/v1 loader endpoints
  function signed(res, payload, status = 200) {
    const full = { ...payload, server_time: Math.floor(Date.now() / 1000) };
    return res.status(status).json(ketCrypto.envelope(db.getServerKey(), full));
  }

  function failSigned(res, message, status = 400) {
    return signed(res, { ok: false, error: message }, status);
  }

  router.use(loadSession);

  // ========================================================================= //
  // HEALTH & PUBLIC ENDPOINTS                                                 //
  // ========================================================================= //
  router.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      domain: SITE_DOMAIN,
      database_ready: db.isDbReady(),
      database_error: db.isDbReady() ? null : db.getDbError(),
    });
  });

  router.get('/api/public/products', async (_req, res) => {
    if (!db.isDbReady()) {
      res.json({ ok: true, database_ready: false, has_loader: existsSync(loaderFallbackPath), products: [] });
      return;
    }
    try {
      const prodRes = await db.query(
        'SELECT id, slug, name, description, status, version, file_id, image, updated_at FROM products ORDER BY id ASC'
      );
      const loaderDb = await db.query('SELECT id FROM loader_builds ORDER BY id DESC LIMIT 1');
      const hasLoader = loaderDb.rowCount > 0 || existsSync(loaderFallbackPath);

      res.json({
        ok: true,
        database_ready: true,
        has_loader: hasLoader,
        products: prodRes.rows.map((p) => ({
          id: Number(p.id),
          slug: p.slug,
          name: p.name,
          description: p.description,
          status: p.status,
          version: p.version,
          has_file: p.file_id !== null,
          has_image: Boolean(p.image),
          updated_at: Number(p.updated_at),
        })),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.get('/media/product/:pid', async (req, res) => {
    const sendFallbackLogo = async () => {
      const pillPath = publicImagesDir ? resolve(publicImagesDir, 'ketamine-pill.png') : '';
      if (pillPath && existsSync(pillPath)) {
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(await readFile(pillPath));
        return;
      }
      res.status(404).end();
    };

    if (!db.isDbReady()) {
      await sendFallbackLogo();
      return;
    }
    try {
      const pid = Number(req.params.pid);
      const r = await db.query('SELECT image_mime, image_data FROM products WHERE id = $1', [pid]);
      if (r.rows[0]?.image_data) {
        res.setHeader('Content-Type', r.rows[0].image_mime || 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(r.rows[0].image_data);
        return;
      }
      await sendFallbackLogo();
    } catch {
      await sendFallbackLogo();
    }
  });

  async function hasActiveLicense(session) {
    if (!session) return false;
    const member = await resolveMemberUser(session, { createIfMissing: false });
    if (!member) return false;
    const products = await services.userProducts(member.id);
    return products.some((p) => p.key_status === 'active');
  }

  router.get('/download/loader', requireDb, requireAuth, async (req, res) => {
    try {
      const activeLicense = await hasActiveLicense(req.ketSession);
      const allowed = activeLicense || req.ketSession.role === 'admin';
      if (!allowed) {
        res.status(403).json({
          ok: false,
          error: 'An active license is required to download KetamineLoader.exe',
        });
        return;
      }

      const latest = await db.query(
        'SELECT filename, data FROM loader_builds ORDER BY id DESC LIMIT 1'
      );
      if (latest.rows[0]) {
        await db.logEvent('loader_file_download', {
          actorType: req.ketSession.role,
          actor: req.ketSession.username,
          ip: getIp(req),
        });
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${latest.rows[0].filename || 'KetamineLoader.exe'}"`
        );
        res.send(latest.rows[0].data);
        return;
      }

      if (existsSync(loaderFallbackPath)) {
        await db.logEvent('loader_file_download', {
          actorType: req.ketSession.role,
          actor: req.ketSession.username,
          ip: getIp(req),
        });
        const buf = await readFile(resolve(loaderFallbackPath));
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', 'attachment; filename="KetamineLoader.exe"');
        res.send(buf);
        return;
      }

      res.status(404).json({ ok: false, error: 'Loader build not uploaded yet' });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // ========================================================================= //
  // LOADER API (/api/v1) — 100% COMPATIBLE WITH C++ KetamineLoader.exe        //
  // ========================================================================= //
  router.get('/api/v1/hello', requireDb, async (_req, res) => {
    try {
      const nonce = await services.issueNonce();
      return signed(res, {
        ok: true,
        fingerprint: ketCrypto.publicFingerprint(db.getServerKey()),
        nonce,
        min_loader: 1,
      });
    } catch (err) {
      return failSigned(res, err.message, 500);
    }
  });

  function stateRank(st) {
    if (st.status === 'active') return st.lifetime ? 4 : 3;
    if (st.status === 'inactive') return 2;
    if (st.status === 'expired') return 1;
    return 0; // banned
  }

  function isBetterState(a, b) {
    const ra = stateRank(a);
    const rb = stateRank(b);
    if (ra !== rb) return ra > rb;
    return Number(a.seconds_left || 0) > Number(b.seconds_left || 0);
  }

  async function fetchUserKeys(userId) {
    const r = await db.query(
      `SELECT DISTINCT k.*
       FROM keys k
       LEFT JOIN user_keys uk ON uk.key_id = k.id
       WHERE uk.user_id = $1 OR k.bound_user_id = $1
       ORDER BY k.id ASC`,
      [userId]
    );
    return r.rows;
  }

  async function authenticateMemberForLoader(userRow, hwid, ip) {
    let userKeys = await fetchUserKeys(userRow.id);
    if (userKeys.length === 0) {
      await db.logEvent('loader_login_no_license', {
        actorType: 'user',
        actor: userRow.username,
        ip,
        hwid,
      });
      return { ok: false, status: 403, error: 'no license redeemed on this account' };
    }

    let activatedAny = false;
    for (const k of userKeys) {
      if (!k.banned && !k.activated_at) {
        await services.activateKey(k);
        activatedAny = true;
      }
    }
    if (activatedAny) {
      userKeys = await fetchUserKeys(userRow.id);
    }

    const states = userKeys.map((k) => ({ key: k, state: services.keyState(k) }));
    const hasActive = states.some((s) => s.state.status === 'active');
    if (!hasActive) {
      const allBanned = states.every((s) => s.state.status === 'banned');
      return {
        ok: false,
        status: 403,
        error: allBanned ? 'your license is banned' : 'your license has expired',
      };
    }

    const now = Math.floor(Date.now() / 1000);
    if (!userRow.hwid) {
      await db.query('UPDATE users SET hwid = $1, last_ip = $2, last_login = $3 WHERE id = $4', [
        hwid,
        ip,
        now,
        userRow.id,
      ]);
    } else if (userRow.hwid !== hwid) {
      await db.logEvent('loader_login_hwid_mismatch', {
        actorType: 'user',
        actor: userRow.username,
        ip,
        hwid,
      });
      return { ok: false, status: 403, error: 'account locked to another machine' };
    } else {
      await db.query('UPDATE users SET last_ip = $1, last_login = $2 WHERE id = $3', [
        ip,
        now,
        userRow.id,
      ]);
    }

    // Keep HWID synced on active unbound keys of this account for admin visibility
    await db.query(
      `UPDATE keys SET hwid = $1
       WHERE (bound_user_id = $2 OR id IN (SELECT key_id FROM user_keys WHERE user_id = $2))
         AND hwid IS NULL AND banned = FALSE`,
      [hwid, userRow.id]
    );

    const bestByProduct = new Map();
    for (const { key: k, state } of states) {
      const prods = await services.keyProductRows(k);
      for (const p of prods) {
        const pid = Number(p.id);
        const prev = bestByProduct.get(pid);
        if (!prev || isBetterState(state, prev.state)) {
          bestByProduct.set(pid, { product: p, state });
        }
      }
    }

    const products = Array.from(bestByProduct.values())
      .sort((a, b) => a.product.name.localeCompare(b.product.name))
      .map(({ product, state }) => productEntryForLoader(product, state));

    const token = ketCrypto.makeToken(
      db.getServerKey(),
      { uid: Number(userRow.id), role: 'user', hwid, typ: 'loader' },
      TOKEN_TTL
    );

    await db.logEvent('loader_login', {
      actorType: 'user',
      actor: userRow.username,
      ip,
      hwid,
      detail: `${products.length} product(s)`,
    });

    return {
      ok: true,
      payload: {
        ok: true,
        token,
        username: userRow.username,
        key: userRow.username,
        hwid,
        products,
      },
    };
  }

  router.post('/api/v1/login', requireDb, async (req, res) => {
    try {
      const data = req.body || {};
      const username = String(data.username || '').trim();
      const password = String(data.password || '');
      const hwid = ketCrypto.normalizeHwid(data.hwid);
      const nonce = String(data.nonce || '');
      const ip = getIp(req);

      if (!(await services.consumeNonce(nonce))) {
        return failSigned(res, 'stale request, retry', 409);
      }
      if (!username || !password) return failSigned(res, 'missing username or password', 400);
      if (!hwid) return failSigned(res, 'missing hwid', 400);

      // Unified account lookup (supports username OR email, role stored on users.role)
      const userRes = await db.query(
        'SELECT * FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)',
        [username]
      );
      const userRow = userRes.rows[0];
      if (!userRow || !ketCrypto.verifyPassword(password, userRow.pw_salt, userRow.pw_hash)) {
        await db.logEvent('loader_login_fail', {
          actorType: 'user',
          actor: username,
          ip,
          hwid,
        });
        return failSigned(res, 'invalid username or password', 401);
      }

      const role = userRow.role || 'user';
      if (role === 'admin') {
        const now = Math.floor(Date.now() / 1000);
        await db.query('UPDATE users SET last_ip = $1, last_login = $2 WHERE id = $3', [
          ip,
          now,
          userRow.id,
        ]);
        const prodRes = await db.query(
          'SELECT id, slug, name, description, status, version, file_id, image FROM products ORDER BY name ASC'
        );
        const adminState = { status: 'active', lifetime: true, started: true, seconds_left: 0 };
        const products = prodRes.rows.map((p) => productEntryForLoader(p, adminState));
        const token = ketCrypto.makeToken(
          db.getServerKey(),
          { uid: Number(userRow.id), role: 'admin', hwid, typ: 'loader' },
          TOKEN_TTL
        );
        await db.logEvent('loader_login', {
          actorType: 'admin',
          actor: userRow.username,
          ip,
          hwid,
          detail: `${products.length} product(s)`,
        });
        return signed(res, {
          ok: true,
          token,
          username: userRow.username,
          key: userRow.username,
          hwid,
          products,
        });
      }

      const result = await authenticateMemberForLoader(userRow, hwid, ip);
      if (!result.ok) {
        return failSigned(res, result.error, result.status);
      }
      return signed(res, result.payload);
    } catch (err) {
      return failSigned(res, err.message, 500);
    }
  });

  router.post('/api/v1/download', requireDb, async (req, res) => {
    try {
      const data = req.body || {};
      const token = String(data.token || '');
      const slug = String(data.slug || '').trim();
      const hwid = ketCrypto.normalizeHwid(data.hwid);
      const nonce = String(data.nonce || '');

      if (!(await services.consumeNonce(nonce))) {
        return failSigned(res, 'stale request, retry', 409);
      }
      const claims = ketCrypto.readToken(db.getServerKey(), token);
      if (!claims || claims.typ !== 'loader') {
        return failSigned(res, 'not authenticated', 401);
      }
      if (claims.hwid !== hwid) {
        return failSigned(res, 'hwid mismatch', 403);
      }

      let target = null;
      let logActorType = 'user';
      let logActor = '';

      if (claims.uid) {
        const uRes = await db.query('SELECT * FROM users WHERE id = $1', [Number(claims.uid)]);
        const userRow = uRes.rows[0];
        if (!userRow) return failSigned(res, 'not authenticated', 401);

        if (userRow.role === 'admin') {
          const pRes = await db.query('SELECT * FROM products WHERE slug = $1', [slug]);
          target = pRes.rows[0] || null;
          if (!target) return failSigned(res, 'unknown product', 404);
          logActorType = 'admin';
          logActor = userRow.username;
        } else {
          if (userRow.hwid && userRow.hwid !== hwid) return failSigned(res, 'hwid mismatch', 403);

          const userKeys = await fetchUserKeys(userRow.id);
          let fallbackState = null;
          for (const k of userKeys) {
            const prods = await services.keyProductRows(k);
            const match = prods.find((p) => p.slug === slug);
            if (!match) continue;
            const st = services.keyState(k);
            if (st.status === 'active') {
              target = match;
              break;
            }
            if (!fallbackState || isBetterState(st, fallbackState)) {
              fallbackState = st;
            }
          }
          if (!target) {
            if (fallbackState) {
              return failSigned(res, `license is ${fallbackState.status}`, 403);
            }
            return failSigned(res, 'your account does not own this product', 403);
          }
          logActorType = userRow.role || 'user';
          logActor = userRow.username;
        }
      } else if (claims.kid) {
        const keyRes = await db.query('SELECT * FROM keys WHERE id = $1', [Number(claims.kid)]);
        const row = keyRes.rows[0];
        if (!row) return failSigned(res, 'not authenticated', 401);
        if (row.hwid && row.hwid !== hwid) return failSigned(res, 'hwid mismatch', 403);

        const granted = await services.keyProductRows(row);
        target = granted.find((p) => p.slug === slug) || null;
        if (!target) return failSigned(res, 'this key does not grant that product', 403);

        const state = services.keyState(row);
        if (state.status !== 'active') return failSigned(res, `key is ${state.status}`, 403);
        logActorType = 'key';
        logActor = row.key;
      } else {
        return failSigned(res, 'not authenticated', 401);
      }

      if (!services.STATUS_LOADABLE.has(target.status)) {
        return failSigned(res, `product is ${target.status}`, 409);
      }
      if (!target.file_id) {
        return failSigned(res, 'no build uploaded for this product', 409);
      }

      const { plaintext, meta } = await services.loadDecryptedDll(target.file_id);
      const contentKey = crypto.randomBytes(32);
      const aadStr = `${slug}|${hwid}`;
      const { nonce: dlNonce, ciphertext, tag } = ketCrypto.aesgcmEncrypt(
        contentKey,
        plaintext,
        Buffer.from(aadStr, 'utf8')
      );

      await db.logEvent('loader_download', {
        actorType: logActorType,
        actor: logActor,
        ip: getIp(req),
        hwid,
        detail: slug,
      });

      return signed(res, {
        ok: true,
        filename: meta.filename,
        size: meta.size,
        sha256: meta.sha256,
        aad: aadStr,
        content_key: ketCrypto.b64Encode(contentKey),
        nonce: ketCrypto.b64Encode(dlNonce),
        tag: ketCrypto.b64Encode(tag),
        ciphertext: ketCrypto.b64Encode(ciphertext),
      });
    } catch (err) {
      return failSigned(res, err.message, 500);
    }
  });

  // ========================================================================= //
  // WEB AUTH (/api/auth/*)                                                    //
  // ========================================================================= //
  router.get('/api/auth/me', (req, res) => {
    res.json({
      ok: true,
      database_ready: db.isDbReady(),
      session: req.ketSession || null,
    });
  });

  router.post('/api/auth/logout', async (req, res) => {
    if (db.isDbReady() && req.ketSessionToken) {
      await services.deleteWebSession(req.ketSessionToken).catch(() => {});
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.post('/api/auth/send-code', requireDb, async (req, res) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const username = String(req.body?.username || '').trim();
      const ip = getIp(req);

      if (!isValidEmail(email)) {
        res.status(400).json({ ok: false, error: 'Please enter a valid email address' });
        return;
      }

      if (username) {
        if (username.length < 3 || username.length > 24 || !/^[a-zA-Z0-9._-]+$/.test(username)) {
          res.status(400).json({
            ok: false,
            error: 'Username must be 3-24 characters (letters, numbers, ., _, -)',
          });
          return;
        }
        const [uEx, aEx, rEx] = await Promise.all([
          db.query('SELECT 1 FROM users WHERE LOWER(username) = LOWER($1)', [username]),
          db.query('SELECT 1 FROM admins WHERE LOWER(username) = LOWER($1)', [username]),
          db.query('SELECT 1 FROM resellers WHERE LOWER(username) = LOWER($1)', [username]),
        ]);
        if (uEx.rowCount > 0 || aEx.rowCount > 0 || rEx.rowCount > 0) {
          res.status(409).json({ ok: false, error: 'Username already taken' });
          return;
        }
      }

      const emailExists = await db.query('SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)', [
        email,
      ]);
      if (emailExists.rowCount > 0) {
        res.status(409).json({ ok: false, error: 'This email is already registered' });
        return;
      }

      const now = Math.floor(Date.now() / 1000);
      await db.query('DELETE FROM email_verifications WHERE expires_at < $1', [now - 3600]);

      const recent = await db.query(
        'SELECT created_at FROM email_verifications WHERE LOWER(email) = LOWER($1) ORDER BY id DESC LIMIT 1',
        [email]
      );
      if (recent.rows[0]) {
        const elapsed = now - Number(recent.rows[0].created_at);
        if (elapsed < EMAIL_RESEND_COOLDOWN) {
          const wait = EMAIL_RESEND_COOLDOWN - elapsed;
          res.status(429).json({
            ok: false,
            error: `Please wait ${wait}s before requesting another code`,
            retry_after: wait,
          });
          return;
        }
      }

      if (ip) {
        const ipCount = await db.query(
          'SELECT COUNT(*)::int AS c FROM email_verifications WHERE ip = $1 AND created_at > $2',
          [ip, now - 900]
        );
        if (Number(ipCount.rows[0]?.c || 0) >= 8) {
          res.status(429).json({
            ok: false,
            error: 'Too many verification requests. Please try again later.',
          });
          return;
        }
      }

      const code = String(crypto.randomInt(100000, 1000000));
      const codeHash = hashEmailCode(email, code);

      await mailer.sendVerificationEmail(email, code);

      await db.query('DELETE FROM email_verifications WHERE LOWER(email) = LOWER($1)', [email]);
      await db.query(
        'INSERT INTO email_verifications (email, code_hash, attempts, expires_at, created_at, ip) VALUES ($1,$2,0,$3,$4,$5)',
        [email, codeHash, now + EMAIL_CODE_TTL, now, ip]
      );

      await db.logEvent('email_code_sent', {
        actorType: 'guest',
        actor: email,
        ip,
      });

      res.json({
        ok: true,
        cooldown: EMAIL_RESEND_COOLDOWN,
        message: 'Verification code sent to your email',
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message || 'Failed to send verification code' });
    }
  });

  router.post('/api/auth/register', requireDb, async (req, res) => {
    try {
      const username = String(req.body?.username || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      const code = String(req.body?.code || '').replace(/\s+/g, '');
      const ip = getIp(req);

      if (username.length < 3 || username.length > 24 || !/^[a-zA-Z0-9._-]+$/.test(username)) {
        res.status(400).json({
          ok: false,
          error: 'Username must be 3-24 characters (letters, numbers, ., _, -)',
        });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ ok: false, error: 'Please enter a valid email address' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ ok: false, error: 'Password must be at least 6 characters' });
        return;
      }
      if (!/^\d{6}$/.test(code)) {
        res.status(400).json({ ok: false, error: 'Enter the 6-digit verification code sent to your email' });
        return;
      }

      const [existingUser, existingAdmin, existingReseller, existingEmail] = await Promise.all([
        db.query('SELECT 1 FROM users WHERE LOWER(username) = LOWER($1)', [username]),
        db.query('SELECT 1 FROM admins WHERE LOWER(username) = LOWER($1)', [username]),
        db.query('SELECT 1 FROM resellers WHERE LOWER(username) = LOWER($1)', [username]),
        db.query('SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)', [email]),
      ]);
      if (existingUser.rowCount > 0 || existingAdmin.rowCount > 0 || existingReseller.rowCount > 0) {
        res.status(409).json({ ok: false, error: 'Username already taken' });
        return;
      }
      if (existingEmail.rowCount > 0) {
        res.status(409).json({ ok: false, error: 'This email is already registered' });
        return;
      }

      const now = Math.floor(Date.now() / 1000);
      const vRes = await db.query(
        'SELECT * FROM email_verifications WHERE LOWER(email) = LOWER($1) ORDER BY id DESC LIMIT 1',
        [email]
      );
      const vRow = vRes.rows[0];
      if (!vRow) {
        res.status(400).json({ ok: false, error: 'Click "Send Code" first to verify your email' });
        return;
      }
      if (Number(vRow.expires_at) < now) {
        await db.query('DELETE FROM email_verifications WHERE id = $1', [vRow.id]);
        res.status(400).json({ ok: false, error: 'Verification code expired. Please request a new one.' });
        return;
      }
      if (Number(vRow.attempts) >= 5) {
        await db.query('DELETE FROM email_verifications WHERE id = $1', [vRow.id]);
        res.status(429).json({ ok: false, error: 'Too many invalid attempts. Please request a new code.' });
        return;
      }

      const expectedHash = hashEmailCode(email, code);
      if (expectedHash !== vRow.code_hash) {
        await db.query('UPDATE email_verifications SET attempts = attempts + 1 WHERE id = $1', [
          vRow.id,
        ]);
        res.status(400).json({ ok: false, error: 'Invalid verification code' });
        return;
      }

      await db.query('DELETE FROM email_verifications WHERE LOWER(email) = LOWER($1)', [email]);

      const { salt, hash } = ketCrypto.hashPassword(password);
      const uRes = await db.query(
        `INSERT INTO users (username, email, email_verified, pw_salt, pw_hash, last_ip, created_at, last_login)
         VALUES ($1,$2,TRUE,$3,$4,$5,$6,$7) RETURNING id`,
        [username, email, salt, hash, ip, now, now]
      );
      const uid = uRes.rows[0].id;

      await db.logEvent('register', { actorType: 'user', actor: username, ip, detail: email });
      const sid = await services.createWebSession('user', uid, username);
      setSessionCookie(res, sid, req);
      res.json({ ok: true, session: { role: 'user', id: Number(uid), username } });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/auth/login', requireDb, async (req, res) => {
    try {
      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');
      const ip = getIp(req);

      const userRes = await db.query(
        'SELECT * FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)',
        [username]
      );
      const userRow = userRes.rows[0];
      if (userRow && ketCrypto.verifyPassword(password, userRow.pw_salt, userRow.pw_hash)) {
        const role = services.ROLES_ALL.includes(userRow.role) ? userRow.role : 'user';
        await db.query('UPDATE users SET last_ip = $1, last_login = $2 WHERE id = $3', [
          ip,
          Math.floor(Date.now() / 1000),
          userRow.id,
        ]);
        const evType =
          role === 'admin' ? 'admin_login' : role === 'reseller' ? 'reseller_login' : 'web_login';
        await db.logEvent(evType, { actorType: role, actor: userRow.username, ip });
        const sid = await services.createWebSession(role, userRow.id, userRow.username);
        setSessionCookie(res, sid, req);
        res.json({
          ok: true,
          session: { role, id: Number(userRow.id), username: userRow.username },
        });
        return;
      }

      await db.logEvent('web_login_fail', { actorType: 'user', actor: username, ip });
      res.status(401).json({ ok: false, error: 'Invalid username or password' });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/auth/admin/login', requireDb, async (req, res) => {
    try {
      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');
      const r = await db.query(
        "SELECT * FROM users WHERE role = 'admin' AND (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1))",
        [username]
      );
      const row = r.rows[0];
      if (!row || !ketCrypto.verifyPassword(password, row.pw_salt, row.pw_hash)) {
        await db.logEvent('admin_login_fail', { actorType: 'admin', actor: username, ip: getIp(req) });
        res.status(401).json({ ok: false, error: 'Invalid admin credentials' });
        return;
      }
      await db.logEvent('admin_login', { actorType: 'admin', actor: row.username, ip: getIp(req) });
      const sid = await services.createWebSession('admin', row.id, row.username);
      setSessionCookie(res, sid, req);
      res.json({ ok: true, session: { role: 'admin', id: Number(row.id), username: row.username } });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/auth/reseller/login', requireDb, async (req, res) => {
    try {
      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');
      const r = await db.query(
        "SELECT * FROM users WHERE role = 'reseller' AND (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1))",
        [username]
      );
      const row = r.rows[0];
      if (!row || !ketCrypto.verifyPassword(password, row.pw_salt, row.pw_hash)) {
        await db.logEvent('reseller_login_fail', { actorType: 'reseller', actor: username, ip: getIp(req) });
        res.status(401).json({ ok: false, error: 'Invalid reseller credentials' });
        return;
      }
      await db.logEvent('reseller_login', { actorType: 'reseller', actor: row.username, ip: getIp(req) });
      const sid = await services.createWebSession('reseller', row.id, row.username);
      setSessionCookie(res, sid, req);
      res.json({ ok: true, session: { role: 'reseller', id: Number(row.id), username: row.username } });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // ========================================================================= //
  // USER PORTAL (/api/user/*) — Accessible to ALL roles (member + staff)      //
  // ========================================================================= //
  router.get('/api/user/dashboard', requireDb, requireAuth, async (req, res) => {
    try {
      const member = await resolveMemberUser(req.ketSession, { createIfMissing: false });
      const products = member ? await services.userProducts(member.id) : [];
      const activeLicense = products.some((p) => p.key_status === 'active');
      const loaderDb = await db.query('SELECT id FROM loader_builds ORDER BY id DESC LIMIT 1');
      res.json({
        ok: true,
        user: member || {
          id: req.ketSession.id,
          username: req.ketSession.username,
          hwid: null,
          created_at: null,
        },
        products,
        has_loader: loaderDb.rowCount > 0 || existsSync(loaderFallbackPath),
        has_active_license: activeLicense,
        can_download_loader: activeLicense || req.ketSession.role === 'admin',
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/user/redeem', requireDb, requireAuth, async (req, res) => {
    try {
      const key = String(req.body?.key || '').trim().toUpperCase();
      const member = await resolveMemberUser(req.ketSession, {
        createIfMissing: true,
        ip: getIp(req),
      });
      const result = await services.redeemKey(member.id, key, '', getIp(req));
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }
      res.json({ ok: true, message: 'License key redeemed successfully' });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // ========================================================================= //
  // SHARED KEY ACTIONS (ADMIN + RESELLER)                                     //
  // ========================================================================= //
  async function handleKeyAction(req, res, scope) {
    try {
      const kid = Number(req.body?.key_id || 0);
      const action = String(req.body?.action || '');
      const kRes = await db.query('SELECT * FROM keys WHERE id = $1', [kid]);
      const row = kRes.rows[0];
      if (!row) {
        res.status(404).json({ ok: false, error: 'Key not found' });
        return;
      }
      if (scope === 'reseller') {
        const resRec = await resolveResellerRecord(req.ketSession);
        if (
          !resRec ||
          row.created_by_type !== 'reseller' ||
          Number(row.created_by_id) !== Number(resRec.id)
        ) {
          res.status(403).json({ ok: false, error: 'Forbidden' });
          return;
        }
      }

      if (action === 'addproduct') {
        if (scope !== 'admin') {
          res.status(403).json({ ok: false, error: 'Admin only' });
          return;
        }
        const addPid = Number(req.body?.add_product_id || 0);
        if (addPid && addPid !== Number(row.product_id)) {
          await db.query(
            'INSERT INTO key_products (key_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [kid, addPid]
          );
        }
        await db.logEvent('key_add_product', {
          actorType: scope,
          actor: req.ketSession.username,
          detail: `${row.key}+${addPid}`,
        });
        res.json({ ok: true });
        return;
      }

      if (action === 'delproduct') {
        if (scope !== 'admin') {
          res.status(403).json({ ok: false, error: 'Admin only' });
          return;
        }
        const delPid = Number(req.body?.del_product_id || 0);
        await db.query('DELETE FROM key_products WHERE key_id = $1 AND product_id = $2', [kid, delPid]);
        await db.logEvent('key_del_product', {
          actorType: scope,
          actor: req.ketSession.username,
          detail: `${row.key}-${delPid}`,
        });
        res.json({ ok: true });
        return;
      }

      if (action === 'ban') {
        await db.query('UPDATE keys SET banned = TRUE WHERE id = $1', [kid]);
      } else if (action === 'unban') {
        await db.query('UPDATE keys SET banned = FALSE WHERE id = $1', [kid]);
      } else if (action === 'resethwid') {
        await db.query('UPDATE keys SET hwid = NULL WHERE id = $1', [kid]);
        if (row.bound_user_id) {
          await db.query('UPDATE users SET hwid = NULL WHERE id = $1', [row.bound_user_id]);
          await db.query(
            'UPDATE keys SET hwid = NULL WHERE bound_user_id = $1 OR id IN (SELECT key_id FROM user_keys WHERE user_id = $1)',
            [row.bound_user_id]
          );
        }
      } else if (action === 'reset') {
        if (row.bound_user_id) {
          await db.query('DELETE FROM user_keys WHERE key_id = $1', [kid]);
        }
        await db.query(
          'UPDATE keys SET bound_user_id = NULL, hwid = NULL, activated_at = NULL, expires_at = NULL WHERE id = $1',
          [kid]
        );
      } else if (action === 'extend') {
        const add = parseDuration(req.body);
        if (add <= 0) {
          res.status(400).json({ ok: false, error: 'Specify days or hours to extend' });
          return;
        }
        if (row.activated_at && row.expires_at) {
          await db.query('UPDATE keys SET expires_at = expires_at + $1 WHERE id = $2', [add, kid]);
        } else {
          await db.query('UPDATE keys SET duration_seconds = duration_seconds + $1 WHERE id = $2', [
            add,
            kid,
          ]);
        }
      } else if (action === 'delete') {
        await db.query('DELETE FROM user_keys WHERE key_id = $1', [kid]);
        await db.query('DELETE FROM keys WHERE id = $1', [kid]);
      } else {
        res.status(400).json({ ok: false, error: 'Unknown action' });
        return;
      }

      await db.logEvent('key_action', {
        actorType: scope,
        actor: req.ketSession.username,
        detail: `${action} ${row.key}`,
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  }

  // ========================================================================= //
  // ADMIN PANEL (/api/admin/*)                                                //
  // ========================================================================= //
  router.get('/api/admin/overview', requireDb, requireRole('admin'), async (_req, res) => {
    try {
      const now = Math.floor(Date.now() / 1000);
      const [prods, resellers, usersC, keysC, activeC, loaderMeta] = await Promise.all([
        db.query(
          `SELECT p.id, p.slug, p.name, p.description, p.status, p.version, p.file_id, p.image, p.updated_at,
                  f.filename AS file_name, f.size AS file_size, f.uploaded_at AS file_uploaded_at
           FROM products p LEFT JOIN files f ON f.id = p.file_id ORDER BY p.id ASC`
        ),
        db.query(
          `SELECT r.id, r.username, r.product_id, r.credits, r.active, r.created_at, p.name AS product_name
           FROM resellers r JOIN products p ON p.id = r.product_id ORDER BY r.created_at DESC`
        ),
        db.query('SELECT COUNT(*)::int AS c FROM users'),
        db.query('SELECT COUNT(*)::int AS c FROM keys'),
        db.query('SELECT COUNT(*)::int AS c FROM keys WHERE banned = FALSE AND (expires_at IS NULL OR expires_at > $1)', [now]),
        db.query('SELECT filename, size, sha256, uploaded_at FROM loader_builds ORDER BY id DESC LIMIT 1'),
      ]);

      res.json({
        ok: true,
        domain: SITE_DOMAIN,
        fingerprint: ketCrypto.publicFingerprint(db.getServerKey()),
        pinned_header: ketCrypto.emitPinnedKeysHeader(db.getServerKey(), SITE_DOMAIN),
        statuses: services.STATUS_ALL,
        counts: {
          users: usersC.rows[0].c,
          keys: keysC.rows[0].c,
          active: activeC.rows[0].c,
          products: prods.rowCount,
        },
        loader: loaderMeta.rows[0] || (existsSync(loaderFallbackPath) ? { filename: 'KetamineLoader.exe', built_in: true } : null),
        products: prods.rows,
        resellers: resellers.rows,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // Live TLS cert pin fetcher for PinnedKeys.h (matches emit_pin.py)
  router.get('/api/admin/pinned-header', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const includeCertPin = req.query.pin_cert === '1';
      const certPin = includeCertPin ? await fetchLiveTlsSpkiPin(SITE_DOMAIN) : null;
      const header = ketCrypto.emitPinnedKeysHeader(db.getServerKey(), SITE_DOMAIN, certPin);
      res.json({
        ok: true,
        domain: SITE_DOMAIN,
        cert_pin_hex: certPin ? certPin.toString('hex') : null,
        header,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post(
    '/api/admin/products',
    requireDb,
    requireRole('admin'),
    upload.single('image'),
    async (req, res) => {
      try {
        const name = String(req.body?.name || '').trim();
        const slug = String(req.body?.slug || '')
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '')
          .replace(/^-+|-+$/g, '');
        const description = String(req.body?.description || '').trim();
        if (!name || !slug) {
          res.status(400).json({ ok: false, error: 'Name and slug are required' });
          return;
        }
        const exists = await db.query('SELECT 1 FROM products WHERE slug = $1', [slug]);
        if (exists.rowCount > 0) {
          res.status(409).json({ ok: false, error: 'Slug already exists' });
          return;
        }
        const now = Math.floor(Date.now() / 1000);
        const inserted = await db.query(
          `INSERT INTO products (slug, name, description, status, created_at, updated_at)
           VALUES ($1,$2,$3,'testing',$4,$5) RETURNING id`,
          [slug, name, description, now, now]
        );
        const pid = inserted.rows[0].id;
        if (req.file?.buffer) {
          await services.storeProductImage(pid, req.file.buffer);
        }
        await db.logEvent('product_create', {
          actorType: 'admin',
          actor: req.ketSession.username,
          detail: slug,
        });
        res.json({ ok: true, id: pid });
      } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
      }
    }
  );

  router.post('/api/admin/products/:pid/status', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const pid = Number(req.params.pid);
      const status = String(req.body?.status || '');
      if (!services.STATUS_ALL.includes(status)) {
        res.status(400).json({ ok: false, error: 'Invalid status' });
        return;
      }
      await db.query('UPDATE products SET status = $1, updated_at = $2 WHERE id = $3', [
        status,
        Math.floor(Date.now() / 1000),
        pid,
      ]);
      await db.logEvent('product_status', {
        actorType: 'admin',
        actor: req.ketSession.username,
        detail: `${pid}->${status}`,
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post(
    '/api/admin/products/:pid/upload',
    requireDb,
    requireRole('admin'),
    upload.single('dll'),
    async (req, res) => {
      try {
        const pid = Number(req.params.pid);
        const pRes = await db.query('SELECT * FROM products WHERE id = $1', [pid]);
        const prod = pRes.rows[0];
        if (!prod) {
          res.status(404).json({ ok: false, error: 'Product not found' });
          return;
        }
        if (!req.file?.buffer || req.file.buffer.length < 2) {
          res.status(400).json({ ok: false, error: 'Choose a .dll file' });
          return;
        }
        if (req.file.buffer[0] !== 0x4d || req.file.buffer[1] !== 0x5a) {
          res.status(400).json({ ok: false, error: 'Invalid PE/DLL file (missing MZ header)' });
          return;
        }
        const version = String(req.body?.version || '').trim() || prod.version;
        await services.storeEncryptedDll(
          pid,
          req.file.originalname,
          req.file.buffer,
          version,
          `admin:${req.ketSession.username}`
        );
        await db.logEvent('file_upload', {
          actorType: 'admin',
          actor: req.ketSession.username,
          detail: `${prod.slug} ${req.file.originalname} ${req.file.buffer.length}B v${version}`,
        });
        res.json({ ok: true, filename: req.file.originalname, size: req.file.buffer.length, version });
      } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
      }
    }
  );

  router.post(
    '/api/admin/products/:pid/image',
    requireDb,
    requireRole('admin'),
    upload.single('image'),
    async (req, res) => {
      try {
        const pid = Number(req.params.pid);
        if (!req.file?.buffer) {
          res.status(400).json({ ok: false, error: 'Choose an image file' });
          return;
        }
        const out = await services.storeProductImage(pid, req.file.buffer);
        if (!out.ok) {
          res.status(400).json(out);
          return;
        }
        await db.logEvent('product_image', {
          actorType: 'admin',
          actor: req.ketSession.username,
          detail: String(pid),
        });
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
      }
    }
  );

  router.delete('/api/admin/products/:pid', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const pid = Number(req.params.pid);
      const pRes = await db.query('SELECT slug, name FROM products WHERE id = $1', [pid]);
      if (!pRes.rows[0]) {
        res.status(404).json({ ok: false, error: 'Product not found' });
        return;
      }
      await db.query('DELETE FROM products WHERE id = $1', [pid]);
      await db.logEvent('product_delete', {
        actorType: 'admin',
        actor: req.ketSession.username,
        detail: pRes.rows[0].slug,
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post(
    '/api/admin/loader/upload',
    requireDb,
    requireRole('admin'),
    upload.single('loader'),
    async (req, res) => {
      try {
        if (!req.file?.buffer || req.file.buffer.length < 2) {
          res.status(400).json({ ok: false, error: 'Choose a KetamineLoader.exe file' });
          return;
        }
        const sha = crypto.createHash('sha256').update(req.file.buffer).digest('hex');
        await db.query(
          `INSERT INTO loader_builds (filename, data, size, sha256, uploaded_at, uploaded_by)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            req.file.originalname || 'KetamineLoader.exe',
            req.file.buffer,
            req.file.buffer.length,
            sha,
            Math.floor(Date.now() / 1000),
            req.ketSession.username,
          ]
        );
        await db.logEvent('loader_build_upload', {
          actorType: 'admin',
          actor: req.ketSession.username,
          detail: `${req.file.originalname} (${req.file.buffer.length}B)`,
        });
        res.json({ ok: true, filename: req.file.originalname, size: req.file.buffer.length, sha256: sha });
      } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
      }
    }
  );

  router.get('/api/admin/keys', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const pid = req.query.product ? Number(req.query.product) : null;
      const sql = pid
        ? `SELECT k.*, p.name AS product_name, u.username AS owner FROM keys k
           JOIN products p ON p.id = k.product_id LEFT JOIN users u ON u.id = k.bound_user_id
           WHERE k.product_id = $1 ORDER BY k.created_at DESC LIMIT 500`
        : `SELECT k.*, p.name AS product_name, u.username AS owner FROM keys k
           JOIN products p ON p.id = k.product_id LEFT JOIN users u ON u.id = k.bound_user_id
           ORDER BY k.created_at DESC LIMIT 500`;
      const [rowsRes, extrasRes] = await Promise.all([
        db.query(sql, pid ? [pid] : []),
        db.query(
          'SELECT kp.key_id, p.id AS pid, p.name FROM key_products kp JOIN products p ON p.id = kp.product_id'
        ),
      ]);

      const extrasMap = new Map();
      for (const r of extrasRes.rows) {
        const list = extrasMap.get(r.key_id) || [];
        list.push({ id: Number(r.pid), name: r.name });
        extrasMap.set(r.key_id, list);
      }

      const keys = rowsRes.rows.map((r) => {
        const st = services.keyState(r);
        return {
          id: Number(r.id),
          key: r.key,
          product_id: Number(r.product_id),
          product_name: r.product_name,
          owner: r.owner || null,
          hwid: r.hwid || null,
          banned: Boolean(r.banned),
          status: st.status,
          label: services.daysLabel(st),
          created_at: Number(r.created_at),
          extras: extrasMap.get(r.id) || [],
        };
      });

      res.json({ ok: true, keys });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/admin/keys/generate', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const pid = Number(req.body?.product_id || 0);
      const count = Number(req.body?.count || 1);
      const duration = parseDuration(req.body);
      const made = await services.generateKeys(pid, count, duration, 'admin', req.ketSession.id);
      await db.logEvent('key_generate', {
        actorType: 'admin',
        actor: req.ketSession.username,
        detail: `${made.length} for product ${pid}`,
      });
      res.json({ ok: true, keys: made });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/admin/keys/action', requireDb, requireRole('admin'), (req, res) =>
    handleKeyAction(req, res, 'admin')
  );

  router.post('/api/admin/resellers', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');
      const pid = Number(req.body?.product_id || 0);
      const credits = req.body?.credits === '' || req.body?.credits === undefined ? -1 : Number(req.body.credits);

      if (username.length < 3 || password.length < 6 || !pid) {
        res.status(400).json({ ok: false, error: 'Username (3+), password (6+), and product are required' });
        return;
      }
      const exists = await db.query(
        'SELECT 1 FROM resellers WHERE LOWER(username) = LOWER($1)',
        [username]
      );
      const userExists = await db.query(
        'SELECT 1 FROM users WHERE LOWER(username) = LOWER($1)',
        [username]
      );
      if (exists.rowCount > 0 || userExists.rowCount > 0) {
        res.status(409).json({ ok: false, error: 'Username already taken' });
        return;
      }
      const { salt, hash } = ketCrypto.hashPassword(password);
      const now = Math.floor(Date.now() / 1000);
      await db.query(
        `INSERT INTO users (username, role, pw_salt, pw_hash, created_at)
         VALUES ($1, 'reseller', $2, $3, $4)`,
        [username, salt, hash, now]
      );
      await db.query(
        'INSERT INTO resellers (username, pw_salt, pw_hash, product_id, credits, created_at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [username, salt, hash, pid, credits, now, `admin:${req.ketSession.username}`]
      );
      await db.logEvent('reseller_create', {
        actorType: 'admin',
        actor: req.ketSession.username,
        detail: username,
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.get('/api/admin/users', requireDb, requireRole('admin'), async (_req, res) => {
    try {
      const r = await db.query(
        `SELECT u.id, u.username, u.email, u.role, u.hwid, u.last_ip, u.created_at, u.last_login,
                (SELECT COUNT(*)::int FROM user_keys uk WHERE uk.user_id = u.id) AS keys
         FROM users u ORDER BY u.created_at DESC LIMIT 500`
      );
      res.json({ ok: true, users: r.rows });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/admin/users/:uid/role', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const uid = Number(req.params.uid);
      const role = String(req.body?.role || '').trim().toLowerCase();
      if (!services.ROLES_ALL.includes(role)) {
        res.status(400).json({ ok: false, error: `Invalid role (use: ${services.ROLES_ALL.join(', ')})` });
        return;
      }

      const uRes = await db.query('SELECT * FROM users WHERE id = $1', [uid]);
      const targetUser = uRes.rows[0];
      if (!targetUser) {
        res.status(404).json({ ok: false, error: 'User not found' });
        return;
      }
      if (Number(targetUser.id) === Number(req.ketSession.id) && role !== 'admin') {
        res.status(400).json({ ok: false, error: 'You cannot remove your own admin role' });
        return;
      }

      await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, uid]);
      await db.query(
        'UPDATE web_sessions SET subject_type = $1 WHERE LOWER(username) = LOWER($2)',
        [role, targetUser.username]
      );

      if (role === 'reseller') {
        const resRow = await db.query(
          'SELECT id FROM resellers WHERE LOWER(username) = LOWER($1)',
          [targetUser.username]
        );
        if (resRow.rows[0]) {
          await db.query('UPDATE resellers SET active = TRUE WHERE id = $1', [resRow.rows[0].id]);
        } else {
          const requestedPid = Number(req.body?.product_id || 0);
          let pid = requestedPid;
          if (!pid) {
            const firstProd = await db.query('SELECT id FROM products ORDER BY id ASC LIMIT 1');
            pid = Number(firstProd.rows[0]?.id || 0);
          }
          if (pid) {
            await db.query(
              `INSERT INTO resellers (username, pw_salt, pw_hash, product_id, credits, active, created_at, created_by)
               VALUES ($1,$2,$3,$4,-1,TRUE,$5,$6)`,
              [
                targetUser.username,
                targetUser.pw_salt,
                targetUser.pw_hash,
                pid,
                Math.floor(Date.now() / 1000),
                `admin:${req.ketSession.username}`,
              ]
            );
          }
        }
      } else {
        await db.query('UPDATE resellers SET active = FALSE WHERE LOWER(username) = LOWER($1)', [
          targetUser.username,
        ]);
      }

      await db.logEvent('user_role_change', {
        actorType: 'admin',
        actor: req.ketSession.username,
        detail: `${targetUser.username}: ${targetUser.role || 'user'} -> ${role}`,
      });
      res.json({ ok: true, id: uid, role });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/admin/users/:uid/reset-hwid', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const uid = Number(req.params.uid);
      const uRes = await db.query('SELECT id, username FROM users WHERE id = $1', [uid]);
      const targetUser = uRes.rows[0];
      if (!targetUser) {
        res.status(404).json({ ok: false, error: 'User not found' });
        return;
      }
      await db.query('UPDATE users SET hwid = NULL WHERE id = $1', [uid]);
      await db.query(
        'UPDATE keys SET hwid = NULL WHERE bound_user_id = $1 OR id IN (SELECT key_id FROM user_keys WHERE user_id = $1)',
        [uid]
      );
      await db.logEvent('user_reset_hwid', {
        actorType: 'admin',
        actor: req.ketSession.username,
        detail: targetUser.username,
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.get('/api/admin/logs', requireDb, requireRole('admin'), async (req, res) => {
    try {
      const typ = String(req.query.type || '').trim();
      const [logsRes, typesRes] = await Promise.all([
        typ
          ? db.query('SELECT * FROM logs WHERE type = $1 ORDER BY id DESC LIMIT 400', [typ])
          : db.query('SELECT * FROM logs ORDER BY id DESC LIMIT 400'),
        db.query('SELECT DISTINCT type FROM logs ORDER BY type'),
      ]);
      res.json({
        ok: true,
        logs: logsRes.rows,
        types: typesRes.rows.map((r) => r.type),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // ========================================================================= //
  // RESELLER PANEL (/api/reseller/*)                                          //
  // ========================================================================= //
  router.get('/api/reseller/overview', requireDb, requireRole('reseller'), async (req, res) => {
    try {
      const meRec = await resolveResellerRecord(req.ketSession);
      if (!meRec) {
        res.status(404).json({ ok: false, error: 'Reseller profile not configured' });
        return;
      }
      const rid = meRec.id;
      const [meRes, keysRes] = await Promise.all([
        db.query(
          `SELECT r.id, r.username, r.product_id, r.credits, r.active, p.name AS product_name, p.slug AS product_slug
           FROM resellers r JOIN products p ON p.id = r.product_id WHERE r.id = $1`,
          [rid]
        ),
        db.query(
          `SELECT k.*, u.username AS owner FROM keys k LEFT JOIN users u ON u.id = k.bound_user_id
           WHERE k.created_by_type = 'reseller' AND k.created_by_id = $1
           ORDER BY k.created_at DESC LIMIT 500`,
          [rid]
        ),
      ]);

      const keys = keysRes.rows.map((r) => {
        const st = services.keyState(r);
        return {
          id: Number(r.id),
          key: r.key,
          owner: r.owner || null,
          hwid: r.hwid || null,
          banned: Boolean(r.banned),
          status: st.status,
          label: services.daysLabel(st),
          created_at: Number(r.created_at),
        };
      });

      res.json({ ok: true, me: meRes.rows[0], keys });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/reseller/keys/generate', requireDb, requireRole('reseller'), async (req, res) => {
    try {
      const me = await resolveResellerRecord(req.ketSession);
      if (!me) {
        res.status(404).json({ ok: false, error: 'Reseller profile not configured' });
        return;
      }
      const count = Math.max(1, Math.min(Number(req.body?.count || 1), 100));
      const duration = parseDuration(req.body);
      if (me.credits !== -1 && count > me.credits) {
        res.status(400).json({ ok: false, error: 'Not enough credits' });
        return;
      }
      const made = await services.generateKeys(me.product_id, count, duration, 'reseller', me.id);
      if (me.credits !== -1) {
        await db.query('UPDATE resellers SET credits = credits - $1 WHERE id = $2', [made.length, me.id]);
      }
      await db.logEvent('key_generate', {
        actorType: 'reseller',
        actor: req.ketSession.username,
        detail: `${made.length} keys`,
      });
      res.json({ ok: true, keys: made });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message });
    }
  });

  router.post('/api/reseller/keys/action', requireDb, requireRole('reseller'), (req, res) =>
    handleKeyAction(req, res, 'reseller')
  );

  return router;
}
