// Public pages. Every list and detail view reads from D1 and prints the
// verification state and the sources attached to each record.
import { esc, truncate, fmtDate, parseSources, loadSources, verifBadge, slugify } from './lib.js';
import { layout, hero, secHead, crumbs, notice, srcBlock, SITE } from './templates.js';

const P = (lang, path) => (lang === 'en' ? '/en' + (path === '/' ? '' : path) : path || '/');

async function all(db, sql, ...binds) {
  try { const r = await db.prepare(sql).bind(...binds).all(); return r.results || []; } catch (e) { return []; }
}
async function one(db, sql, ...binds) {
  try { return await db.prepare(sql).bind(...binds).first(); } catch (e) { return null; }
}

const T = {
  ar: {
    latestNews: 'أحدث أخبار جبل حرير', heritage: 'أبرز المعالم التاريخية', people: 'شخصيات ثقافية وتاريخية',
    poetry: 'التراث والشعر', projects: 'مشاريع ومبادرات تنموية', archive: 'أرشيف الصور والفيديو',
    villages: 'قرى جبل حرير', all: 'الكل', source: 'المصدر', date: 'التاريخ', village: 'القرية',
    readMore: 'التفاصيل', published: 'نُشر', updated: 'آخر تحديث', verify: 'حالة التحقق',
    stats: { villages: 'قرية موثّقة', landmarks: 'معلم أثري وتاريخي', schools: 'مدارس موثّقة بالاسم', projects: 'مشروع موثّق' },
  },
  en: {
    latestNews: 'Latest news from Jabal Harir', heritage: 'Key heritage sites', people: 'People and scholars',
    poetry: 'Heritage and poetry', projects: 'Development projects', archive: 'Photo and video archive',
    villages: 'Villages of Jabal Harir', all: 'All', source: 'Source', date: 'Date', village: 'Village',
    readMore: 'Details', published: 'Published', updated: 'Last updated', verify: 'Verification',
    stats: { villages: 'documented villages', landmarks: 'heritage sites', schools: 'named schools', projects: 'documented projects' },
  },
};

const newsCard = (n, lang) => `<article class="card">
  ${n.image_url ? `<img class="thumb" src="${esc(n.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
  <span class="chip">${esc(n.category || '')}</span>
  <h3><a href="${P(lang, '/news/' + n.slug)}">${esc(n.title_ar)}</a></h3>
  <p>${esc(truncate(n.summary_ar, 150))}</p>
  <div class="meta"><span>${esc(n.source_name || '')}</span><span>·</span><span>${esc(fmtDate(n.published_at, lang))}</span>${verifBadge(n.verification, lang)}</div>
</article>`;

export async function home(ctx) {
  const { db, lang } = ctx;
  const t = T[lang];
  const [news, landmarks, figures, projects, media, villages, counts] = await Promise.all([
    all(db, `SELECT * FROM news WHERE status='approved' AND archived=0 ORDER BY published_at DESC LIMIT 6`),
    all(db, `SELECT * FROM landmarks WHERE archived=0 ORDER BY (verification='high') DESC, id LIMIT 3`),
    all(db, `SELECT * FROM figures WHERE archived=0 ORDER BY id LIMIT 4`),
    all(db, `SELECT * FROM projects WHERE archived=0 ORDER BY year DESC LIMIT 3`),
    all(db, `SELECT * FROM media WHERE archived=0 ORDER BY date_text DESC LIMIT 3`),
    all(db, `SELECT * FROM villages WHERE archived=0 ORDER BY id LIMIT 8`),
    one(db, `SELECT (SELECT count(*) FROM villages WHERE archived=0) v,(SELECT count(*) FROM landmarks WHERE archived=0) l,(SELECT count(*) FROM schools WHERE archived=0) s,(SELECT count(*) FROM projects WHERE archived=0) p`),
  ]);
  const body = hero({ lang, stats: [
    { value: counts?.v || 0, label: t.stats.villages },
    { value: counts?.l || 0, label: t.stats.landmarks },
    { value: counts?.s || 0, label: t.stats.schools },
    { value: counts?.p || 0, label: t.stats.projects },
  ] }) + `
  <div class="wrap">
    ${notice(lang === 'en'
      ? 'Every item carries its source and a verification level. Items marked <b>Under verification</b> are leads, not established facts — no estimate or claim is published here without a source.'
      : 'كل مادة على هذا الموقع تحمل مصدرها ودرجة توثيقها. ما هو موسوم <b>«قيد التحقق»</b> يُعامل كمعلومة أولية لا كحقيقة، ولا يُنشر هنا رقم أو نسبة أو خبر دون مصدر.', 'blue')}
    <section class="block">${secHead(t.latestNews, P(lang, '/news'), t.all)}
      <div class="grid g3">${news.map(n => newsCard(n, lang)).join('') || `<p>${lang === 'en' ? 'No approved news yet.' : 'لا توجد أخبار منشورة بعد.'}</p>`}</div>
    </section>
    <section class="block">${secHead(t.heritage, P(lang, '/landmarks'), t.all)}
      <div class="grid g3">${landmarks.map(l => `<article class="card">
        <span class="chip">${esc(l.type || '')}</span>
        <h3><a href="${P(lang, '/landmarks/' + l.slug)}">${esc(l.name_ar)}</a></h3>
        <p>${esc(truncate(l.description_ar, 150))}</p>
        <div class="meta">${verifBadge(l.verification, lang)}</div></article>`).join('')}</div>
    </section>
    <section class="block">${secHead(t.people, P(lang, '/figures'), t.all)}
      <div class="grid g4">${figures.map(f => `<article class="card">
        <h3><a href="${P(lang, '/figures/' + f.slug)}">${esc(f.name_ar)}</a></h3>
        <p style="font-size:.88rem">${esc(truncate(f.bio_ar, 110))}</p>
        <div class="meta"><span class="chip">${esc(f.kind || '')}</span>${verifBadge(f.verification, lang)}</div></article>`).join('')}</div>
    </section>
    <section class="block">${secHead(t.villages, P(lang, '/villages'), t.all)}
      <div class="grid g4">${villages.map(v => `<a class="card" href="${P(lang, '/villages/' + v.slug)}" style="text-decoration:none">
        <h3 style="font-size:1rem">${esc(v.name_ar)}</h3>
        <p style="font-size:.84rem;margin:0">${esc(v.center_ar || '')}</p></a>`).join('')}</div>
    </section>
    <section class="block">${secHead(t.projects, P(lang, '/projects'), t.all)}
      <div class="grid g3">${projects.map(p => `<article class="card">
        <span class="chip">${esc(p.sector || '')}</span>
        <h3>${esc(p.name_ar)}</h3>
        <p>${esc(truncate(p.source, 130))}</p>
        <div class="meta"><span>${esc(p.year || '')}</span>${verifBadge(p.verification, lang)}</div></article>`).join('')}</div>
    </section>
    <section class="block">${secHead(t.archive, P(lang, '/archive'), t.all)}
      <div class="grid g3">${media.map(m => `<article class="card">
        <span class="chip">${m.kind === 'video' ? (lang === 'en' ? 'Video' : 'فيديو') : (lang === 'en' ? 'Photo' : 'صورة')}</span>
        <h3 style="font-size:1rem"><a href="${esc(m.url)}" target="_blank" rel="noopener nofollow">${esc(m.title_ar)}</a></h3>
        <div class="meta"><span>${esc(m.credit || m.source_name || '')}</span>${verifBadge(m.verification, lang)}</div></article>`).join('')}</div>
      <p style="font-size:.85rem;color:#6b7b8c">${lang === 'en'
        ? 'Photos are linked to their original publisher, not copied, until the forum obtains written permission.'
        : 'الصور تُعرض بالربط إلى ناشرها الأصلي ولا تُنسخ داخل الموقع قبل حصول المنتدى على إذن مكتوب.'}</p>
    </section>
  </div>`;
  return layout({ lang, active: 'home', title: '', description: SITE.tagline[lang], body, path: '/' });
}

export async function newsList(ctx) {
  const { db, lang, url } = ctx;
  const cat = url.searchParams.get('cat') || '';
  const rows = cat
    ? await all(db, `SELECT * FROM news WHERE status='approved' AND archived=0 AND category=? ORDER BY published_at DESC`, cat)
    : await all(db, `SELECT * FROM news WHERE status='approved' AND archived=0 ORDER BY published_at DESC`);
  const cats = await all(db, `SELECT category, count(*) n FROM news WHERE status='approved' AND archived=0 GROUP BY category ORDER BY n DESC`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'News' : 'أخبار جبل حرير']])}
  <div class="wrap">
    <h1>${lang === 'en' ? 'News of Jabal Harir' : 'أخبار جبل حرير'}</h1>
    ${notice(lang === 'en'
      ? 'News here is collected from public sources, summarised by our editors, and published only after review. The full article stays with its publisher — we never republish it in full.'
      : 'تُجمع الأخبار من مصادر عامة، ويُكتب لها ملخص تحريري، ولا تُنشر إلا بعد مراجعة المحرر. المقال الكامل يبقى عند ناشره، ولا نعيد نشره كاملاً.', 'blue')}
    <div class="tags">${cats.map(c => `<a class="chip" href="${P(lang, '/news')}?cat=${encodeURIComponent(c.category || '')}">${esc(c.category || '')} (${c.n})</a>`).join('')}</div>
    <div class="grid g3" style="margin-top:14px">${rows.map(n => newsCard(n, lang)).join('') || '<p>—</p>'}</div>
  </div>`;
  return layout({ lang, active: 'news', title: lang === 'en' ? 'News' : 'أخبار جبل حرير', body, path: '/news' });
}

export async function newsItem(ctx, slug) {
  const { db, lang } = ctx;
  const n = await one(db, `SELECT * FROM news WHERE slug=? AND status='approved'`, slug);
  if (!n) return null;
  const sources = await loadSources(db, parseSources(n.sources_json).concat([]));
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [P(lang, '/news'), lang === 'en' ? 'News' : 'الأخبار'], [null, truncate(n.title_ar, 40)]])}
  <div class="wrap"><article class="article">
    <span class="chip">${esc(n.category || '')}</span>
    <h1>${esc(n.title_ar)}</h1>
    <p class="lead">${esc(n.summary_ar)}</p>
    ${n.image_url ? `<img src="${esc(n.image_url)}" alt="" style="border-radius:12px;margin:14px 0" referrerpolicy="no-referrer"><div style="font-size:.8rem;color:#6b7b8c">${lang === 'en' ? 'Photo' : 'الصورة'}: ${esc(n.image_credit || n.source_name || '')}</div>` : ''}
    <div class="facts">
      <div><dt>${lang === 'en' ? 'Publisher' : 'المصدر'}</dt><dd>${n.source_url ? `<a href="${esc(n.source_url)}" target="_blank" rel="noopener nofollow">${esc(n.source_name)}</a>` : esc(n.source_name)}</dd></div>
      <div><dt>${lang === 'en' ? 'Published' : 'تاريخ النشر'}</dt><dd>${esc(fmtDate(n.published_at, lang))}</dd></div>
      <div><dt>${lang === 'en' ? 'Verification' : 'حالة التحقق'}</dt><dd>${verifBadge(n.verification, lang)}</dd></div>
      <div><dt>${lang === 'en' ? 'Reviewed' : 'المراجعة'}</dt><dd>${esc(n.reviewed_by || '—')} ${n.reviewed_at ? '· ' + esc(fmtDate(n.reviewed_at, lang)) : ''}</dd></div>
    </div>
    ${notice(lang === 'en' ? 'This is an editorial summary. Read the original at the publisher.' : 'هذا ملخص تحريري؛ النص الكامل عند الناشر عبر الرابط أعلاه.')}
    ${srcBlock(sources, lang)}
  </article></div>`;
  return layout({ lang, active: 'news', title: n.title_ar, description: n.summary_ar || '', body, path: '/news/' + slug });
}

export async function villages(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT * FROM villages WHERE archived=0 ORDER BY id`);
  const groups = {};
  for (const v of rows) (groups[v.center_ar || '—'] = groups[v.center_ar || '—'] || []).push(v);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Villages' : 'القرى']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Villages and settlements' : 'قرى ومناطق جبل حرير'}</h1>
  <p style="max-width:75ch">${lang === 'en'
    ? 'Each village has its own page. Only names confirmed in published sources are listed; a village with no page yet is not "nonexistent" — it simply has not been documented here.'
    : 'لكل قرية صفحة مستقلة. لا تُدرج هنا إلا الأسماء الواردة في مصادر منشورة؛ وغياب قرية يعني أنها لم تُوثّق بعد، لا أنها غير موجودة.'}</p>
  ${notice(lang === 'en'
    ? 'Coordinates for the villages are not yet available from a reliable map source, so none are invented. They will be added from a GPS field survey or a citable map.'
    : 'لا تتوفر إحداثيات موثوقة لقرى الجبل بعد، ولذلك لم تُخترع أي إحداثيات؛ تُضاف من مسح GPS ميداني أو من خريطة قابلة للاستشهاد.', '')}
  <div class="tags" style="margin:6px 0 4px"><b style="font-size:.9rem">${lang === 'en' ? 'All documented villages:' : 'كل القرى الموثقة:'}</b>
    ${[...rows].sort((a,b)=>a.name_ar.localeCompare(b.name_ar,'ar')).map(v => `<a class="chip" href="${P(lang, '/villages/' + v.slug)}">${esc(v.name_ar)}</a>`).join('')}
  </div>
  ${Object.entries(groups).map(([center, list]) => `<section class="block">${secHead(lang === 'en' ? 'Centre: ' + center : 'مركز ' + center)}
    <div class="grid g4">${list.map(v => `<a class="card" href="${P(lang, '/villages/' + v.slug)}" style="text-decoration:none">
      <h3 style="font-size:1rem">${esc(v.name_ar)}</h3>
      <div class="meta">${verifBadge(v.verification, lang)}</div></a>`).join('')}</div></section>`).join('')}
  </div>`;
  return layout({ lang, active: 'villages', title: lang === 'en' ? 'Villages' : 'قرى جبل حرير', body, path: '/villages' });
}

export async function village(ctx, slug) {
  const { db, lang } = ctx;
  const v = await one(db, `SELECT * FROM villages WHERE slug=?`, slug);
  if (!v) return null;
  const sources = await loadSources(db, parseSources(v.sources_json));
  const [lm, sc, pr, fx] = await Promise.all([
    all(db, `SELECT * FROM landmarks WHERE village_slug=? AND archived=0`, slug),
    all(db, `SELECT * FROM schools WHERE village_slug=? AND archived=0`, slug),
    all(db, `SELECT * FROM projects WHERE area_slug=? AND archived=0`, slug),
    all(db, `SELECT * FROM figures WHERE village_slug=? AND archived=0`, slug),
  ]);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [P(lang, '/villages'), lang === 'en' ? 'Villages' : 'القرى'], [null, v.name_ar]])}
  <div class="wrap"><article class="article">
    <h1>${esc(v.name_ar)}</h1>
    <div class="tags"><span class="chip">${esc(v.center_ar || '')}</span>${verifBadge(v.verification, lang)}</div>
    <div class="facts">
      ${v.population ? `<div><dt>${lang === 'en' ? 'Population' : 'عدد السكان'}</dt><dd>${esc(String(v.population))} ${v.population_year ? `(${esc(String(v.population_year))})` : ''}</dd></div>` : `<div><dt>${lang === 'en' ? 'Population' : 'عدد السكان'}</dt><dd>${lang === 'en' ? 'No published figure' : 'لا يتوفر رقم منشور'}</dd></div>`}
      <div><dt>${lang === 'en' ? 'Coordinates' : 'الإحداثيات'}</dt><dd>${v.lat && v.lon ? `${v.lat}, ${v.lon}` : (lang === 'en' ? 'Not yet verified' : 'لم تُتحقق بعد')}</dd></div>
    </div>
    <div class="body"><p>${esc(v.summary_ar || '')}</p></div>
    ${v.population_source ? `<p style="font-size:.88rem;color:#6b7b8c">${lang === 'en' ? 'Population source' : 'مصدر الرقم'}: ${esc(v.population_source)}</p>` : ''}
    ${v.services_ar ? `<h3>${lang === 'en' ? 'Services' : 'الخدمات'}</h3><p>${esc(v.services_ar)}</p>` : ''}
    ${lm.length ? `<h3>${lang === 'en' ? 'Heritage in this village' : 'معالم في هذه القرية'}</h3><ul>${lm.map(x => `<li><a href="${P(lang, '/landmarks/' + x.slug)}">${esc(x.name_ar)}</a> — ${esc(x.type || '')}</li>`).join('')}</ul>` : ''}
    ${sc.length ? `<h3>${lang === 'en' ? 'Schools' : 'المدارس'}</h3><ul>${sc.map(x => `<li>${esc(x.name_ar)} — ${esc(x.stage || '')}</li>`).join('')}</ul>` : ''}
    ${pr.length ? `<h3>${lang === 'en' ? 'Projects' : 'المشاريع'}</h3><ul>${pr.map(x => `<li>${esc(x.name_ar)} (${esc(x.year || '')}) — ${esc(x.funder || '')}</li>`).join('')}</ul>` : ''}
    ${fx.length ? `<h3>${lang === 'en' ? 'People' : 'شخصيات'}</h3><ul>${fx.map(x => `<li><a href="${P(lang, '/figures/' + x.slug)}">${esc(x.name_ar)}</a></li>`).join('')}</ul>` : ''}
    ${srcBlock(sources, lang)}
    <p style="font-size:.85rem;color:#6b7b8c">${lang === 'en' ? 'Missing details (students, staff, water, roads) are recorded as gaps for field research rather than filled by guesswork.' : 'التفاصيل الناقصة (أعداد الطلاب والكوادر والمياه والطرق) مسجّلة كفجوات تحتاج بحثاً ميدانياً، ولم تُملأ بالتخمين.'}</p>
  </article></div>`;
  return layout({ lang, active: 'villages', title: v.name_ar, description: v.summary_ar || '', body, path: '/villages/' + slug });
}

export async function landmarks(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT * FROM landmarks WHERE archived=0 ORDER BY type, id`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Heritage' : 'الآثار والمعالم']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Heritage, monuments and mosques' : 'الآثار والمعالم التاريخية والمساجد'}</h1>
  ${notice(lang === 'en'
    ? 'No building date is stated unless a source states it. Where the sources only say "old", the page says so.'
    : 'لا يُذكر تاريخ بناء إلا إذا ورد في مصدر. وحيث تكتفي المصادر بوصف المعلم بأنه «قديم»، تُنقل العبارة كما هي.', 'blue')}
  <div class="grid g3">${rows.map(x => `<article class="card">
    <span class="chip">${esc(x.type || '')}</span>
    <h3><a href="${P(lang, '/landmarks/' + x.slug)}">${esc(x.name_ar)}</a></h3>
    <p>${esc(truncate(x.description_ar, 160))}</p>
    <div class="meta">${verifBadge(x.verification, lang)}</div></article>`).join('')}</div></div>`;
  return layout({ lang, active: 'landmarks', title: lang === 'en' ? 'Heritage' : 'الآثار والمعالم', body, path: '/landmarks' });
}

export async function landmark(ctx, slug) {
  const { db, lang } = ctx;
  const x = await one(db, `SELECT * FROM landmarks WHERE slug=?`, slug);
  if (!x) return null;
  const sources = await loadSources(db, parseSources(x.sources_json));
  const v = x.village_slug ? await one(db, `SELECT name_ar,slug FROM villages WHERE slug=?`, x.village_slug) : null;
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [P(lang, '/landmarks'), lang === 'en' ? 'Heritage' : 'المعالم'], [null, x.name_ar]])}
  <div class="wrap"><article class="article">
    <h1>${esc(x.name_ar)}</h1>
    <div class="tags"><span class="chip">${esc(x.type || '')}</span>${verifBadge(x.verification, lang)}</div>
    <div class="facts">
      ${v ? `<div><dt>${lang === 'en' ? 'Village' : 'القرية'}</dt><dd><a href="${P(lang, '/villages/' + v.slug)}">${esc(v.name_ar)}</a></dd></div>` : ''}
      <div><dt>${lang === 'en' ? 'Date of construction' : 'تاريخ البناء'}</dt><dd>${esc(x.built_text || (lang === 'en' ? 'Not established in the sources' : 'لم يثبت في المصادر'))}</dd></div>
      <div><dt>${lang === 'en' ? 'Current condition' : 'الحالة الراهنة'}</dt><dd>${esc(x.condition_ar || '—')}</dd></div>
      <div><dt>${lang === 'en' ? 'Coordinates' : 'الإحداثيات'}</dt><dd>${x.lat && x.lon ? `${x.lat}, ${x.lon}` : (lang === 'en' ? 'Not yet verified' : 'لم تُتحقق بعد')}</dd></div>
    </div>
    <div class="body"><p>${esc(x.description_ar || '')}</p></div>
    ${notice(lang === 'en' ? 'No photograph is shown here yet: images are published only with the owner’s permission, and no AI-generated image is ever presented as a real photo of the site.' : 'لا تُعرض صورة للمعلم بعد: لا تُنشر صورة إلا بإذن صاحبها، ولا تُستخدم صورة مولّدة بالذكاء الاصطناعي على أنها صورة حقيقية للموقع.', '')}
    ${srcBlock(sources, lang)}
  </article></div>`;
  return layout({ lang, active: 'landmarks', title: x.name_ar, description: x.description_ar || '', body, path: '/landmarks/' + slug });
}
