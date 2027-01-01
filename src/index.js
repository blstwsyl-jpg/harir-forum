// Harir Forum — Cloudflare Worker entry point.
// Routes: public AR/EN pages, JSON API (map, health), sitemap, RSS, admin panel,
// and a scheduled handler for news aggregation. No paid services are required.
import { esc, fmtDate, json } from './lib.js';
import { layout, SITE } from './templates.js';
import { currentUser } from './auth.js';
import { LOGO_DATA_URI } from './logo.js';
import { runAggregation } from './feed.js';
import * as C from './content.js';
import * as C2 from './content2.js';
import * as A from './admin.js';
import * as S from './survey.js';

const SITE_URL = (env) => env.SITE_URL || 'https://harir-forum.blstwsyl.workers.dev';
const page = (b, status = 200) => new Response(b, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let path = decodeURIComponent(url.pathname);
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    const method = request.method;
    const db = env.DB;

    // ---- static-ish assets -------------------------------------------------
    if (path === '/logo.jpg') {
      const b64 = LOGO_DATA_URI.split(',')[1];
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      return new Response(bin, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=604800' } });
    }
    if (path === '/robots.txt') {
      return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${SITE_URL(env)}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    if (path === '/sitemap.xml') return sitemap(env, db);
    if (path === '/rss.xml') return rss(env, db);
    if (path === '/api/map.geojson') return mapGeo(env, db);
    if (path === '/api/health') {
      const r = await db.prepare('SELECT count(*) n FROM villages').first().catch(() => null);
      return json({ ok: !!r, villages: r?.n ?? null, time: new Date().toISOString() });
    }

    // ---- admin -------------------------------------------------------------
    if (path === '/admin/login' && method === 'GET') return A.loginPage(request, db);
    if (path === '/admin/login' && method === 'POST') return A.doLogin(request, db, await request.formData());
    if (path === '/admin/logout' && method === 'POST') {
      const user = await currentUser(request, db);
      if (user) await db.prepare('DELETE FROM sessions WHERE id=?').bind(user.sid).run();
      return new Response(null, { status: 302, headers: { location: '/', 'set-cookie': A.logoutCookie ? A.logoutCookie() : 'hf_session=; Max-Age=0; Path=/' } });
    }
    if (path.startsWith('/admin')) {
      const user = await currentUser(request, db);
      if (!user) return Response.redirect(new URL('/admin/login', request.url).toString(), 302);
      const parts = path.split('/').filter(Boolean); // ['admin', ...]
      try {
        if (parts.length === 1) return await A.dashboard(request, db, user);
        if (parts[1] === 'review' && parts.length === 2 && method === 'GET') return await A.reviewQueue(request, db, user);
        if (parts[1] === 'review' && parts.length === 3 && method === 'POST') return await A.reviewAction(request, db, user, parts[2], await request.formData());
        if (parts[1] === 'survey' && parts.length === 2) return await S.surveyAdmin(request, db, user);
        if (parts[1] === 'survey' && parts[3] === 'review' && method === 'POST') return await S.surveyAdmin(request, db, user, 'review', parts[2], await request.formData());
        if (parts[1] === 'audit') return await A.auditPage(request, db, user);
        if (parts[1] === 'export') return await A.exportDb(request, db, user);
        if (parts[1] === 'users' && parts.length === 2) return await A.usersPage(request, db, user);
        if (parts[1] === 'users' && parts[2] === 'new' && method === 'POST') return await A.userCreate(request, db, user, await request.formData());
        if (parts[1] === 'users' && parts[3] === 'toggle' && method === 'POST') return await A.userToggle(request, db, user, parts[2], await request.formData());
        if (parts[1] === 'feeds' && parts.length === 2) return await A.feedsPage(request, db, user);
        if (parts[1] === 'feeds' && parts[2] === 'fetch' && method === 'POST') {
          const form = await request.formData();
          if (form.get('csrf') !== user.csrf) return new Response('csrf', { status: 403 });
          const rep = await runAggregation(env);
          return json(rep);
        }
        if (parts[1] === 't' && parts[2]) {
          const table = parts[2];
          if (parts[3] === 'save' && method === 'POST') return await A.saveTable(request, db, user, table, await request.formData());
          if (parts[3] === 'export.csv') return await A.exportCsv(db, user, table);
          if (parts.length === 3) return await A.listTable(request, db, user, table);
          if (parts[4] === 'delete' && method === 'POST') return await A.deleteRow(request, db, user, table, parts[3], await request.formData());
          return await A.editTable(request, db, user, table, parts[3]);
        }
      } catch (e) {
        return new Response('admin error: ' + e.message, { status: 500 });
      }
      return new Response('not found', { status: 404 });
    }

    // ---- public ------------------------------------------------------------
    const lang = path === '/en' || path.startsWith('/en/') ? 'en' : 'ar';
    const p = lang === 'en' ? (path === '/en' ? '/' : path.slice(3)) : path;
    const ctx = { db, env, lang, url, request };
    const seg = p.split('/').filter(Boolean);
    try {
      let out = null;
      if (p === '/' || p === '') out = await C.home(ctx);
      else if (p === '/history') out = await C2.historyPage(ctx);
      else if (p === '/forum') out = await C2.forum(ctx);
      else if (p === '/villages') out = await C.villages(ctx);
      else if (seg[0] === 'villages' && seg[1]) out = await C.village(ctx, seg[1]);
      else if (p === '/landmarks') out = await C.landmarks(ctx);
      else if (seg[0] === 'landmarks' && seg[1]) out = await C.landmark(ctx, seg[1]);
      else if (p === '/figures') out = await C2.figures(ctx);
      else if (seg[0] === 'figures' && seg[1]) out = await C2.figure(ctx, seg[1]);
      else if (p === '/poets') out = await C2.poets(ctx);
      else if (p === '/schools') out = await C2.schools(ctx);
      else if (p === '/health') out = await C2.health(ctx);
      else if (p === '/projects') out = await C2.projects(ctx);
      else if (p === '/map') out = await C2.mapPage(ctx);
      else if (p === '/library') out = await C2.library(ctx);
      else if (p === '/archive') out = await C2.archive(ctx);
      else if (p === '/sources') out = await C2.sourcesPage(ctx);
      else if (p === '/search') out = await C2.searchPage(ctx);
      else if (p === '/news') out = await C.newsList(ctx);
      else if (seg[0] === 'news' && seg[1]) out = await C.newsItem(ctx, seg[1]);
      else if (p === '/contribute') out = await C2.contribute(ctx, method === 'POST' ? await request.formData() : null);
      else if (p === '/survey' && method === 'POST') out = await S.surveySubmit(ctx, await request.formData());
      else if (p === '/survey') out = await S.surveyForm(ctx);
      else if (p === '/population') out = await S.populationPage(ctx);
      if (!out) return notFound(ctx);
      return page(out);
    } catch (e) {
      return new Response(layout({
        lang, title: 'خطأ', path: p,
        body: `<div class="wrap" style="padding:40px 0"><h1>تعذّر تحميل الصفحة</h1>
        <p style="color:#6b7b8c">${esc(e.message)}</p>
        <p><a class="btn" href="/">العودة إلى الرئيسية</a></p></div>`,
      }), { status: 500, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runAggregation(env));
  },
};

function notFound(ctx) {
  const { lang } = ctx;
  return new Response(layout({
    lang, title: lang === 'en' ? 'Not found' : 'غير موجود', path: '/',
    body: `<div class="wrap" style="padding:50px 0"><h1>${lang === 'en' ? 'Page not found' : 'الصفحة غير موجودة'}</h1>
    <p>${lang === 'en' ? 'The page you asked for is not on the site. Try the search or the section list.' : 'الصفحة المطلوبة غير موجودة. جرّب البحث أو قائمة الأقسام.'}</p>
    <p><a class="btn" href="${lang === 'en' ? '/en' : '/'}">${lang === 'en' ? 'Home' : 'الرئيسية'}</a></p></div>`,
  }), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

async function sitemap(env, db) {
  const base = SITE_URL(env);
  const rows = async (sql) => { try { return (await db.prepare(sql).all()).results || []; } catch { return []; } };
  const [v, l, f, n] = await Promise.all([
    rows('SELECT slug FROM villages WHERE archived=0'), rows('SELECT slug FROM landmarks WHERE archived=0'),
    rows('SELECT slug FROM figures WHERE archived=0'), rows("SELECT slug FROM news WHERE status='approved' AND archived=0"),
  ]);
  const statics = ['/', '/forum', '/history', '/villages', '/landmarks', '/figures', '/poets', '/news', '/schools', '/health', '/projects', '/map', '/library', '/archive', '/sources', '/contribute'];
  const urls = [
    ...statics.map(s => `${base}${s}`), ...statics.map(s => `${base}/en${s === '/' ? '' : s}`),
    ...v.map(r => `${base}/villages/${encodeURIComponent(r.slug)}`), ...l.map(r => `${base}/landmarks/${encodeURIComponent(r.slug)}`),
    ...f.map(r => `${base}/figures/${encodeURIComponent(r.slug)}`), ...n.map(r => `${base}/news/${encodeURIComponent(r.slug)}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}

async function rss(env, db) {
  const base = SITE_URL(env);
  let items = [];
  try { items = (await db.prepare("SELECT * FROM news WHERE status='approved' AND archived=0 ORDER BY published_at DESC LIMIT 30").all()).results || []; } catch {}
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>${esc(SITE.ar)}</title>
  <link>${base}</link>
  <description>${esc(SITE.tagline.ar)}</description>
  <language>ar</language>
  ${items.map(n => `<item><title>${esc(n.title_ar)}</title><link>${base}/news/${encodeURIComponent(n.slug)}</link>
    <guid>${base}/news/${encodeURIComponent(n.slug)}</guid>
    <pubDate>${new Date(n.published_at || Date.now()).toUTCString()}</pubDate>
    <description>${esc(n.summary_ar || '')}</description></item>`).join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
}

async function mapGeo(env, db) {
  const rows = async (sql) => { try { return (await db.prepare(sql).all()).results || []; } catch { return []; } };
  const [v, l, s, f] = await Promise.all([
    rows('SELECT name_ar,slug,lat,lon FROM villages WHERE archived=0 AND lat IS NOT NULL AND lon IS NOT NULL'),
    rows('SELECT name_ar,slug,lat,lon FROM landmarks WHERE archived=0 AND lat IS NOT NULL AND lon IS NOT NULL'),
    rows('SELECT name_ar,slug,lat,lon FROM schools WHERE archived=0 AND lat IS NOT NULL AND lon IS NOT NULL'),
    rows('SELECT name_ar,slug,lat,lon FROM facilities WHERE archived=0 AND lat IS NOT NULL AND lon IS NOT NULL'),
  ]);
  const features = [
    { type: 'Feature', geometry: { type: 'Point', coordinates: [44.88801, 13.75099] }, properties: { name: 'جبل حرير (قمة)', kind: 'قمة الجبل', note: 'GeoNames 75123 — 13.75099, 44.88801', href: '' } },
    ...v.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: { name: r.name_ar, kind: 'قرية', note: '', href: `/villages/${r.slug}` } })),
    ...l.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: { name: r.name_ar, kind: 'معلم', note: '', href: `/landmarks/${r.slug}` } })),
    ...s.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: { name: r.name_ar, kind: 'مدرسة', note: '', href: '' } })),
    ...f.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: { name: r.name_ar, kind: 'مرفق صحي', note: '', href: '' } })),
  ];
  return json({ type: 'FeatureCollection', features });
}
