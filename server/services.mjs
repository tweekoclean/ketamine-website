import crypto from 'node:crypto';
import * as ketCrypto from './crypto.mjs';
import * as db from './db.mjs';

export const STATUS_LOADABLE = new Set(['working', 'testing']);
export const STATUS_ALL = ['working', 'testing', 'update', 'outdated'];
export const ROLES_ALL = ['user', 'reseller', 'admin'];
export const NONCE_TTL = 120;
export const SESSION_TTL = 15 * 60; // 15 minutes
export const DAY = 86400;

// --------------------------------------------------------------------------- //
// Single-use loader nonces                                                    //
// --------------------------------------------------------------------------- //
export async function issueNonce() {
  const now = Math.floor(Date.now() / 1000);
  await db.query('DELETE FROM nonces WHERE created_at < $1', [now - NONCE_TTL]);
  const nonce = ketCrypto.newNonce();
  await db.query('INSERT INTO nonces (nonce, created_at) VALUES ($1, $2)', [nonce, now]);
  return nonce;
}

export async function consumeNonce(nonce) {
  if (!nonce) return false;
  const res = await db.query('DELETE FROM nonces WHERE nonce = $1 RETURNING created_at', [nonce]);
  if (!res.rows[0]) return false;
  return Number(res.rows[0].created_at) >= Math.floor(Date.now() / 1000) - NONCE_TTL;
}

// --------------------------------------------------------------------------- //
// Encrypted DLL storage in PostgreSQL BYTEA                                   //
// --------------------------------------------------------------------------- //
function wrapKey(contentKey) {
  const { nonce, ciphertext, tag } = ketCrypto.aesgcmEncrypt(
    db.getMasterKey(),
    contentKey,
    Buffer.from('content-key', 'utf8')
  );
  return ketCrypto.b64Encode(Buffer.concat([nonce, tag, ciphertext]));
}

function unwrapKey(wrapped) {
  const blob = ketCrypto.b64Decode(wrapped);
  const nonce = blob.subarray(0, 12);
  const tag = blob.subarray(12, 28);
  const ciphertext = blob.subarray(28);
  return ketCrypto.aesgcmDecrypt(
    db.getMasterKey(),
    nonce,
    ciphertext,
    tag,
    Buffer.from('content-key', 'utf8')
  );
}

export async function storeEncryptedDll(productId, filename, plaintextBuf, version, uploadedBy) {
  const contentKey = crypto.randomBytes(32);
  const { nonce, ciphertext, tag } = ketCrypto.aesgcmEncrypt(
    contentKey,
    plaintextBuf,
    Buffer.from('dll-at-rest', 'utf8')
  );
  const sha = crypto.createHash('sha256').update(plaintextBuf).digest('hex');
  const now = Math.floor(Date.now() / 1000);

  const res = await db.query(
    `INSERT INTO files
      (product_id, filename, enc_blob, file_nonce, file_tag, wrapped_key, size, sha256, version, uploaded_at, uploaded_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING id`,
    [
      productId,
      filename,
      ciphertext,
      ketCrypto.b64Encode(nonce),
      ketCrypto.b64Encode(tag),
      wrapKey(contentKey),
      plaintextBuf.length,
      sha,
      version,
      now,
      uploadedBy,
    ]
  );

  const fileId = res.rows[0].id;
  await db.query(
    'UPDATE products SET file_id = $1, version = $2, updated_at = $3 WHERE id = $4',
    [fileId, version, now, productId]
  );
  return fileId;
}

export async function loadDecryptedDll(fileId) {
  const res = await db.query('SELECT * FROM files WHERE id = $1', [fileId]);
  const row = res.rows[0];
  if (!row) throw new Error('file not found');
  const contentKey = unwrapKey(row.wrapped_key);
  const plaintext = ketCrypto.aesgcmDecrypt(
    contentKey,
    ketCrypto.b64Decode(row.file_nonce),
    Buffer.from(row.enc_blob),
    ketCrypto.b64Decode(row.file_tag),
    Buffer.from('dll-at-rest', 'utf8')
  );
  return {
    plaintext,
    meta: {
      filename: row.filename,
      size: Number(row.size),
      sha256: row.sha256,
      version: row.version,
    },
  };
}

// --------------------------------------------------------------------------- //
// Product image storage in PostgreSQL BYTEA                                   //
// --------------------------------------------------------------------------- //
function detectImageMime(buf) {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  const head6 = buf.subarray(0, 6).toString('ascii');
  if (head6 === 'GIF87a' || head6 === 'GIF89a') {
    return { ext: 'gif', mime: 'image/gif' };
  }
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

export async function storeProductImage(productId, buf) {
  const detected = detectImageMime(buf);
  if (!detected) return { ok: false, error: 'Unsupported image (use png, jpg, gif, or webp)' };
  if (buf.length > 5 * 1024 * 1024) return { ok: false, error: 'Image too large (max 5 MB)' };

  const name = `${crypto.randomBytes(12).toString('hex')}.${detected.ext}`;
  const now = Math.floor(Date.now() / 1000);
  await db.query(
    'UPDATE products SET image = $1, image_mime = $2, image_data = $3, updated_at = $4 WHERE id = $5',
    [name, detected.mime, buf, now, productId]
  );
  return { ok: true, name };
}

// --------------------------------------------------------------------------- //
// License keys & access state                                                 //
// --------------------------------------------------------------------------- //
export async function generateKeys(productId, count, durationSeconds, byType, byId) {
  const prodRes = await db.query('SELECT slug FROM products WHERE id = $1', [productId]);
  const prod = prodRes.rows[0];
  if (!prod) throw new Error('Unknown product');

  const safeCount = Math.max(1, Math.min(Number(count) || 1, 500));
  const now = Math.floor(Date.now() / 1000);
  const made = [];

  for (let i = 0; i < safeCount; i++) {
    let key = '';
    while (true) {
      key = ketCrypto.genLicenseKey(prod.slug);
      const exists = await db.query('SELECT 1 FROM keys WHERE key = $1', [key]);
      if (exists.rowCount === 0) break;
    }
    await db.query(
      `INSERT INTO keys (key, product_id, duration_seconds, created_at, created_by_type, created_by_id)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [key, productId, durationSeconds, now, byType, byId]
    );
    made.push(key);
  }
  return made;
}

export async function activateKey(keyRow) {
  if (keyRow.activated_at) return;
  const now = Math.floor(Date.now() / 1000);
  const dur = Number(keyRow.duration_seconds);
  const expires = dur === 0 ? null : now + dur;
  await db.query('UPDATE keys SET activated_at = $1, expires_at = $2 WHERE id = $3', [
    now,
    expires,
    keyRow.id,
  ]);
}

export function keyState(keyRow) {
  const now = Math.floor(Date.now() / 1000);
  if (keyRow.banned) {
    return { status: 'banned', started: Boolean(keyRow.activated_at), seconds_left: 0, lifetime: false };
  }
  const lifetime = Number(keyRow.duration_seconds) === 0;
  if (!keyRow.activated_at) {
    return {
      status: 'inactive',
      started: false,
      lifetime,
      seconds_left: lifetime ? 0 : Number(keyRow.duration_seconds),
    };
  }
  if (lifetime || keyRow.expires_at === null) {
    return { status: 'active', started: true, lifetime: true, seconds_left: 0 };
  }
  const left = Number(keyRow.expires_at) - now;
  if (left <= 0) {
    return { status: 'expired', started: true, lifetime: false, seconds_left: 0 };
  }
  return { status: 'active', started: true, lifetime: false, seconds_left: left };
}

export function daysLabel(state) {
  if (state.status === 'banned') return 'banned';
  if (state.lifetime) return 'lifetime';
  if (!state.started) {
    const d = Math.floor(state.seconds_left / DAY);
    return d ? `${d}d (not started)` : `${Math.floor(state.seconds_left / 3600)}h (not started)`;
  }
  if (state.status === 'expired') return 'expired';
  const remSec = Math.max(0, state.seconds_left);
  const d = Math.floor(remSec / DAY);
  const h = Math.floor((remSec % DAY) / 3600);
  const m = Math.floor((remSec % 3600) / 60);
  return d ? `${d}d ${h}h left` : `${h}h ${m}m left`;
}

export async function keyProductRows(keyRow) {
  const ids = [Number(keyRow.product_id)];
  const extras = await db.query('SELECT product_id FROM key_products WHERE key_id = $1', [keyRow.id]);
  for (const r of extras.rows) {
    const pid = Number(r.product_id);
    if (!ids.includes(pid)) ids.push(pid);
  }
  const res = await db.query(
    'SELECT id, slug, name, description, status, version, file_id, image, created_at, updated_at FROM products WHERE id = ANY($1::int[]) ORDER BY name',
    [ids]
  );
  return res.rows;
}

export async function userProducts(userId) {
  const keyRes = await db.query(
    'SELECT k.* FROM user_keys uk JOIN keys k ON k.id = uk.key_id WHERE uk.user_id = $1',
    [userId]
  );
  const out = [];
  for (const k of keyRes.rows) {
    const st = keyState(k);
    const prods = await keyProductRows(k);
    for (const p of prods) {
      out.push({
        pid: p.id,
        has_image: Boolean(p.image),
        slug: p.slug,
        name: p.name,
        description: p.description,
        status: p.status,
        version: p.version,
        has_file: p.file_id !== null,
        key: k.key,
        hwid: k.hwid || null,
        key_status: st.status,
        lifetime: st.lifetime,
        started: st.started,
        seconds_left: st.seconds_left,
        expires_at: k.expires_at ? Number(k.expires_at) : null,
        label: daysLabel(st),
      });
    }
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

export async function redeemKey(userId, keyStr, hwid, ip) {
  const cleanKey = String(keyStr || '').trim().toUpperCase();
  const res = await db.query('SELECT * FROM keys WHERE key = $1', [cleanKey]);
  const row = res.rows[0];
  if (!row) return { ok: false, error: 'Invalid license key' };
  if (row.banned) return { ok: false, error: 'This key is banned' };
  if (row.bound_user_id && Number(row.bound_user_id) !== Number(userId)) {
    return { ok: false, error: 'This key is already in use' };
  }

  const already = await db.query(
    'SELECT 1 FROM user_keys uk JOIN keys k ON k.id = uk.key_id WHERE uk.user_id = $1 AND k.product_id = $2',
    [userId, row.product_id]
  );
  if (already.rowCount > 0 && Number(row.bound_user_id) !== Number(userId)) {
    return { ok: false, error: 'You already have a key for this product' };
  }

  await db.query('UPDATE keys SET bound_user_id = $1 WHERE id = $2', [userId, row.id]);
  if (hwid && !row.hwid) {
    await db.query('UPDATE keys SET hwid = $1 WHERE id = $2', [hwid, row.id]);
  }
  await db.query('INSERT INTO user_keys (user_id, key_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
    userId,
    row.id,
  ]);
  await activateKey(row);
  await db.logEvent('key_redeem', {
    actorType: 'user',
    actor: String(userId),
    ip,
    hwid,
    detail: cleanKey,
  });
  return { ok: true };
}

// --------------------------------------------------------------------------- //
// Persistent PostgreSQL web sessions (user | admin | reseller)                //
// --------------------------------------------------------------------------- //
export async function createWebSession(subjectType, subjectId, username) {
  const token = ketCrypto.newSessionToken();
  const now = Math.floor(Date.now() / 1000);
  const exp = now + SESSION_TTL;
  await db.query('DELETE FROM web_sessions WHERE expires_at < $1', [now]);
  await db.query(
    'INSERT INTO web_sessions (token, subject_type, subject_id, username, created_at, expires_at) VALUES ($1,$2,$3,$4,$5,$6)',
    [token, subjectType, subjectId, username, now, exp]
  );
  return token;
}

export async function getWebSession(token) {
  if (!token) return null;
  const now = Math.floor(Date.now() / 1000);
  const res = await db.query(
    `SELECT ws.token, ws.subject_type, ws.subject_id, ws.username, ws.expires_at,
            u.id AS user_id, u.username AS user_name, u.role AS user_role
     FROM web_sessions ws
     LEFT JOIN users u ON LOWER(u.username) = LOWER(ws.username)
     WHERE ws.token = $1 AND ws.expires_at > $2`,
    [token, now]
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    role: row.user_role || row.subject_type,
    id: Number(row.user_id ?? row.subject_id),
    username: row.user_name || row.username,
  };
}

export async function deleteWebSession(token) {
  if (!token) return;
  await db.query('DELETE FROM web_sessions WHERE token = $1', [token]);
}
