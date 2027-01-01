#!/usr/bin/env node
// Creates the SQL needed to add an admin/editor/researcher account.
// The password is printed on stderr only, so it never lands in a file by accident.
//   node scripts/make_admin.mjs you@example.com "Your Name" admin > admin.sql
import { webcrypto as crypto } from 'node:crypto';
import { randomBytes } from 'node:crypto';

const [email, name, role = 'admin', given] = process.argv.slice(2);
if (!email || !name) {
  console.error('usage: node scripts/make_admin.mjs <email> "<name>" [admin|editor|researcher] [password]');
  process.exit(1);
}
const password = given || randomBytes(12).toString('base64url') + 'Aa1!';
const salt = randomBytes(16);
const iterations = 150000;
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
const b64 = (buf) => Buffer.from(new Uint8Array(buf)).toString('base64');
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
console.log(`INSERT INTO users (email,name,role,pass_hash,pass_salt,pass_iter,created_at) VALUES (${q(email.toLowerCase())},${q(name)},${q(role)},${q(b64(bits))},${q(b64(salt))},${iterations},'${new Date().toISOString()}');`);
console.error('PASSWORD: ' + password);
