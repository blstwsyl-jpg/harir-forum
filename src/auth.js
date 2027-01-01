// Admin authentication: PBKDF2-SHA256 password hashes, D1-backed sessions, roles.
import { randomId, sha256hex, nowISO, parseCookies, cookie, clearCookie } from './lib.js';

const ITER = 10000; // Cloudflare Workers free plan gives 10ms CPU per request; keep hashing inside that budget.
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function hashPassword(password, salt = null, iterations = ITER) {
  salt = salt || b64(crypto.getRandomValues(new Uint8Array(16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64(salt), iterations, hash: 'SHA-256' }, key, 256);
  return { hash: b64(bits), salt, iterations };
}

export async function verifyPassword(password, row) {
  const { hash } = await hashPassword(password, row.pass_salt, row.pass_iter || ITER);
  if (hash.length !== row.pass_hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ row.pass_hash.charCodeAt(i);
  return diff === 0;
}

export const ROLE_RANK = { researcher: 1, editor: 2, admin: 3 };
export const can = (user, need = 'researcher') => !!user && (ROLE_RANK[user.role] || 0) >= (ROLE_RANK[need] || 1);

export async function createSession(db, userId, req) {
  const id = randomId(32), csrf = randomId(16);
  const created = nowISO();
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString();
  await db.prepare('INSERT INTO sessions (id,user_id,csrf,created_at,expires_at,user_agent) VALUES (?,?,?,?,?,?)')
    .bind(id, userId, csrf, created, expires, (req.headers.get('user-agent') || '').slice(0, 180)).run();
  return { id, csrf, expires };
}

export async function currentUser(req, db) {
  const sid = parseCookies(req)['hf_session'];
  if (!sid) return null;
  const row = await db.prepare(
    `SELECT s.id AS sid, s.csrf, s.expires_at, u.id, u.email, u.name, u.role, u.active
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`).bind(sid).first();
  if (!row || !row.active || new Date(row.expires_at) < new Date()) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role, sid: row.sid, csrf: row.csrf };
}

export const sessionCookie = (s) => cookie('hf_session', s.id, { expires: s.expires, maxAge: 43200 });
export const logoutCookie = () => clearCookie('hf_session');

export async function audit(db, user, action, tbl, rowId, summary, req) {
  const ip = req ? (req.headers.get('cf-connecting-ip') || '') : '';
  await db.prepare('INSERT INTO audit (ts,user_id,user_email,action,tbl,row_id,summary,ip) VALUES (?,?,?,?,?,?,?,?)')
    .bind(nowISO(), user?.id ?? null, user?.email ?? null, action, tbl ?? null, rowId != null ? String(rowId) : null, summary ?? null, ip ? await sha256hex(ip).then(h => h.slice(0, 16)) : null).run();
}

// Simple in-D1 throttle for login attempts per email+ip fingerprint.
export async function throttleOk(db, email, req) {
  const ip = req.headers.get('cf-connecting-ip') || '';
  const fp = (await sha256hex(email + '|' + ip)).slice(0, 24);
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const row = await db.prepare(
    `SELECT count(*) AS n FROM audit WHERE action = 'login_failed' AND row_id = ? AND ts > ?`).bind(fp, since).first();
  return (row?.n || 0) < 8 ? fp : null;
}
