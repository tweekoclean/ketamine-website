import crypto from 'node:crypto';
import { Pool } from 'pg';
import * as ketCrypto from './crypto.mjs';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  pw_salt TEXT NOT NULL,
  pw_hash TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'working',
  version TEXT NOT NULL DEFAULT '1.0.0',
  file_id INTEGER,
  image TEXT,
  image_mime TEXT,
  image_data BYTEA,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS resellers (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  pw_salt TEXT NOT NULL,
  pw_hash TEXT NOT NULL,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  credits INTEGER NOT NULL DEFAULT -1,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at BIGINT NOT NULL,
  created_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS files (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  enc_blob BYTEA NOT NULL,
  file_nonce TEXT NOT NULL,
  file_tag TEXT NOT NULL,
  wrapped_key TEXT NOT NULL,
  size INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  version TEXT NOT NULL,
  uploaded_at BIGINT NOT NULL,
  uploaded_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  pw_salt TEXT NOT NULL,
  pw_hash TEXT NOT NULL,
  hwid TEXT,
  last_ip TEXT,
  created_at BIGINT NOT NULL,
  last_login BIGINT
);

CREATE TABLE IF NOT EXISTS keys (
  id SERIAL PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  duration_seconds BIGINT NOT NULL,
  created_at BIGINT NOT NULL,
  created_by_type TEXT NOT NULL,
  created_by_id INTEGER NOT NULL,
  activated_at BIGINT,
  expires_at BIGINT,
  bound_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  hwid TEXT,
  banned BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS user_keys (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key_id INTEGER NOT NULL REFERENCES keys(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, key_id)
);

CREATE TABLE IF NOT EXISTS key_products (
  key_id INTEGER NOT NULL REFERENCES keys(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  PRIMARY KEY (key_id, product_id)
);

CREATE TABLE IF NOT EXISTS web_sessions (
  token TEXT PRIMARY KEY,
  subject_type TEXT NOT NULL,
  subject_id INTEGER NOT NULL,
  username TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS nonces (
  nonce TEXT PRIMARY KEY,
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS logs (
  id SERIAL PRIMARY KEY,
  ts BIGINT NOT NULL,
  type TEXT NOT NULL,
  actor_type TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT '',
  hwid TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS loader_builds (
  id SERIAL PRIMARY KEY,
  filename TEXT NOT NULL,
  data BYTEA NOT NULL,
  size INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  uploaded_at BIGINT NOT NULL,
  uploaded_by TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_keys_product ON keys(product_id);
CREATE INDEX IF NOT EXISTS idx_logs_ts ON logs(ts DESC);
CREATE INDEX IF NOT EXISTS idx_userkeys_user ON user_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_web_sessions_exp ON web_sessions(expires_at);
`;

const DEFAULT_PRODUCTS = [
  {
    slug: 'rob-run',
    name: 'ROB RUN',
    description: 'Clean route awareness, objective tracking, and calibrated precision for extraction runs.',
    status: 'working',
    version: '3.4.2',
  },
  {
    slug: 'fortnite',
    name: 'FORTNITE',
    description: 'Consistent precision, native DX11/DX12 rendering, and tournament-grade stability.',
    status: 'working',
    version: '5.8.1',
  },
  {
    slug: 'r6-siege',
    name: 'RAINBOW SIX SIEGE',
    description: 'Surgical operator, gadget, and angle awareness built for close-quarters combat.',
    status: 'working',
    version: '4.2.0',
  },
];

let pool = null;
let ready = false;
let initError = null;
let serverKey = null;
let masterKey = null;

function resolveSslConfig(connectionString) {
  const isLocal =
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1') ||
    connectionString.includes('sslmode=disable');

  if (isLocal) return false;

  const rawCert =
    process.env.DATABASE_CERT ||
    process.env.DATABASE_CA ||
    process.env.PGSSLROOTCERT ||
    process.env.SQUARECLOUD_DB_CERT ||
    '';

  if (rawCert && rawCert.includes('BEGIN CERTIFICATE')) {
    return {
      rejectUnauthorized: true,
      ca: rawCert.replace(/\\n/g, '\n'),
    };
  }

  return { rejectUnauthorized: false };
}

export function isDbReady() {
  return ready && pool !== null;
}

export function getDbError() {
  return initError;
}

export function getPool() {
  if (!pool || !ready) {
    throw new Error('PostgreSQL database is not configured or not ready.');
  }
  return pool;
}

export function getServerKey() {
  return serverKey;
}

export function getMasterKey() {
  return masterKey;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export async function metaGet(k) {
  const res = await query('SELECT v FROM meta WHERE k = $1', [k]);
  return res.rows[0]?.v ?? null;
}

export async function metaSet(k, v) {
  await query(
    'INSERT INTO meta (k, v) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v',
    [k, v]
  );
}

export async function logEvent(
  type,
  { actorType = '', actor = '', ip = '', hwid = '', detail = '' } = {}
) {
  await query(
    'INSERT INTO logs (ts, type, actor_type, actor, ip, hwid, detail) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [Math.floor(Date.now() / 1000), type, actorType, actor, ip, hwid, detail]
  );
}

export async function initDatabase() {
  const connectionString = (process.env.DATABASE_URL || '').trim();
  if (!connectionString) {
    ready = false;
    initError = 'DATABASE_URL not set';
    console.warn('[Ketamine API] DATABASE_URL not set — running frontend-only mode until PostgreSQL is linked.');
    return false;
  }

  try {
    pool = new Pool({
      connectionString,
      ssl: resolveSslConfig(connectionString),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

    await pool.query('SELECT 1');
    await pool.query(SCHEMA);
    ready = true;
    initError = null;

    // Initialize cryptographic secrets inside PostgreSQL meta table
    if (!(await metaGet('server_key_pem'))) {
      await metaSet('server_key_pem', ketCrypto.newServerKeyPem());
    }
    if (!(await metaGet('master_key'))) {
      await metaSet('master_key', ketCrypto.b64Encode(crypto.randomBytes(32)));
    }
    if (!(await metaGet('session_secret'))) {
      await metaSet('session_secret', crypto.randomBytes(32).toString('hex'));
    }

    serverKey = ketCrypto.loadServerKey(await metaGet('server_key_pem'));
    masterKey = ketCrypto.b64Decode(await metaGet('master_key'));

    // Bootstrap default products if table is empty
    const prodCount = Number((await query('SELECT COUNT(*)::int AS c FROM products')).rows[0].c);
    if (prodCount === 0) {
      const now = Math.floor(Date.now() / 1000);
      for (const p of DEFAULT_PRODUCTS) {
        await query(
          `INSERT INTO products (slug, name, description, status, version, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (slug) DO NOTHING`,
          [p.slug, p.name, p.description, p.status, p.version, now, now]
        );
      }
      console.log('[Ketamine API] Seeded default products: ROB RUN, FORTNITE, RAINBOW SIX SIEGE');
    }

    // Bootstrap admin account
    const resetAdmin = process.env.KETAMINE_RESET_ADMIN === '1';
    const existingAdmin = (await query('SELECT id FROM admins LIMIT 1')).rows[0];
    if (resetAdmin || !existingAdmin) {
      const password = (process.env.ADMIN_PASSWORD || '').trim() || ketCrypto.genAdminPassword();
      const { salt, hash } = ketCrypto.hashPassword(password);
      const now = Math.floor(Date.now() / 1000);
      if (existingAdmin) {
        await query(
          "UPDATE admins SET pw_salt = $1, pw_hash = $2 WHERE username = 'admin'",
          [salt, hash]
        );
      } else {
        await query(
          "INSERT INTO admins (username, pw_salt, pw_hash, created_at) VALUES ('admin', $1, $2, $3)",
          [salt, hash, now]
        );
      }
      await logEvent('admin_init', { actorType: 'system', actor: 'admin' });
      const fp = ketCrypto.publicFingerprint(serverKey);
      console.log(
        [
          '',
          '================================================================',
          '  KETAMINE PANEL — ADMIN ACCOUNT READY',
          '================================================================',
          '  username    : admin',
          `  password    : ${password}`,
          `  fingerprint : ${fp}`,
          '  domain      : https://ketamine.win',
          '================================================================',
          '',
        ].join('\n')
      );
    } else {
      console.log(
        `[Ketamine API] PostgreSQL connected. Signing fingerprint: ${ketCrypto.publicFingerprint(serverKey)}`
      );
    }

    return true;
  } catch (err) {
    ready = false;
    initError = err?.message || String(err);
    console.error('[Ketamine API] PostgreSQL connection failed:', initError);
    return false;
  }
}
