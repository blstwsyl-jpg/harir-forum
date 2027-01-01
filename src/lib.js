// Small helpers shared by the public site and the admin panel.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data, null, 2), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });

export const html = (body, status = 200, headers = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...headers } });

export const slugify = (s) => String(s || '').trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 90);

export const VERIF = {
  high: { ar: 'موثّق', en: 'Verified', cls: 'high' },
  medium: { ar: 'توثيق متوسط', en: 'Partly verified', cls: 'medium' },
  needs_check: { ar: 'قيد التحقق', en: 'Under verification', cls: 'needs_check' },
};
export const verifLabel = (v, lang = 'ar') => (VERIF[v] || VERIF.needs_check)[lang === 'en' ? 'en' : 'ar'];
export const verifBadge = (v, lang = 'ar') => {
  const k = VERIF[v] ? v : 'needs_check';
  return `<span class="badge ${k}" title="${lang === 'en' ? 'Verification status' : 'حالة التحقق من المعلومة'}">${verifLabel(k, lang)}</span>`;
};

const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
export function fmtDate(value, lang = 'ar') {
  if (!value) return '';
  const d = new Date(value.length <= 10 ? value + 'T00:00:00Z' : value);
  if (isNaN(d)) return String(value);
  if (lang === 'en') return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `${d.getUTCDate()} ${AR_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export const fmtDateTime = (value, lang = 'ar') => {
  const d = new Date(value);
  if (isNaN(d)) return String(value || '');
  const t = d.toISOString().slice(11, 16);
  return `${fmtDate(value, lang)} — ${t} UTC`;
};

export const truncate = (s, n = 180) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : t.slice(0, n - 1).replace(/[\s،,.-]+$/, '') + '…';
};

export const parseCookies = (req) => {
  const out = {};
  const raw = req.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
};

export const cookie = (name, value, opts = {}) => {
  const bits = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (opts.secure !== false) bits.push('Secure');
  if (opts.maxAge) bits.push(`Max-Age=${opts.maxAge}`);
  if (opts.expires) bits.push(`Expires=${new Date(opts.expires).toUTCString()}`);
  return bits.join('; ');
};
export const clearCookie = (name) => `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export const nowISO = () => new Date().toISOString();

export async function sha256hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export const randomId = (n = 24) => {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
};

// Sources are stored as JSON arrays of keys; this loads and orders them.
export async function loadSources(db, keys) {
  const list = Array.isArray(keys) ? keys : [];
  if (!list.length) return [];
  const marks = list.map(() => '?').join(',');
  const { results } = await db.prepare(`SELECT key,title,author,year,publisher,url,note FROM sources WHERE key IN (${marks})`).bind(...list).all();
  const byKey = Object.fromEntries((results || []).map(r => [r.key, r]));
  return list.map(k => byKey[k]).filter(Boolean);
}
export const parseSources = (s) => {
  try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

export const SECTIONS = [
  { key: 'news', ar: 'أخبار جبل حرير', en: 'News' },
  { key: 'history', ar: 'التاريخ', en: 'History' },
  { key: 'villages', ar: 'القرى', en: 'Villages' },
  { key: 'landmarks', ar: 'الآثار والمعالم', en: 'Heritage' },
  { key: 'figures', ar: 'الشخصيات', en: 'People' },
  { key: 'poets', ar: 'الشعر والأدب', en: 'Poetry' },
  { key: 'schools', ar: 'التعليم', en: 'Education' },
  { key: 'health', ar: 'الصحة', en: 'Health' },
  { key: 'projects', ar: 'المشاريع التنموية', en: 'Development' },
  { key: 'library', ar: 'المكتبة', en: 'Library' },
  { key: 'archive', ar: 'الأرشيف', en: 'Archive' },
];
