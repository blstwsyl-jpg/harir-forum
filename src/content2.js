// Remaining public pages: people, poetry, education, health, projects, the forum
// itself, map, library, archive, sources, search and the contribution form.
import { esc, truncate, fmtDate, parseSources, loadSources, verifBadge, nowISO } from './lib.js';
import { layout, secHead, crumbs, notice, srcBlock, SITE } from './templates.js';

const P = (lang, path) => (lang === 'en' ? '/en' + (path === '/' ? '' : path) : path || '/');
const all = async (db, sql, ...b) => { try { return (await db.prepare(sql).bind(...b).all()).results || []; } catch { return []; } };
const one = async (db, sql, ...b) => { try { return await db.prepare(sql).bind(...b).first(); } catch { return null; } };
const H = (lang, ar) => (lang === 'en' ? ar : ar);

export async function figures(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT * FROM figures WHERE archived=0 ORDER BY kind, id`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'People' : 'الشخصيات']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Historical and cultural figures' : 'الشخصيات التاريخية والثقافية'}</h1>
  ${notice(lang === 'en'
    ? 'This section lists historical figures only. Names of living members and officials are not published on the site; positions are shown on the forum page instead.'
    : 'هذا القسم للشخصيات التاريخية فقط. لا تُنشر أسماء الأحياء من أعضاء المنتدى ومسؤوليه على الموقع، وتُعرض المناصب في صفحة المنتدى بدلاً من الأسماء.', 'blue')}
  <div class="grid g3">${rows.map(f => `<article class="card">
    <span class="chip">${esc(f.kind || '')}</span>
    <h3><a href="${P(lang, '/figures/' + f.slug)}">${esc(f.name_ar)}</a></h3>
    <p>${esc(truncate(f.bio_ar, 150))}</p>
    <div class="meta">${verifBadge(f.verification, lang)}</div></article>`).join('') || '<p>—</p>'}</div></div>`;
  return layout({ lang, active: 'figures', title: lang === 'en' ? 'People' : 'الشخصيات', body, path: '/figures' });
}

export async function figure(ctx, slug) {
  const { db, lang } = ctx;
  const f = await one(db, `SELECT * FROM figures WHERE slug=?`, slug);
  if (!f) return null;
  const sources = await loadSources(db, parseSources(f.sources_json));
  const v = f.village_slug ? await one(db, `SELECT name_ar,slug FROM villages WHERE slug=?`, f.village_slug) : null;
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [P(lang, '/figures'), lang === 'en' ? 'People' : 'الشخصيات'], [null, f.name_ar]])}
  <div class="wrap"><article class="article">
    <h1>${esc(f.name_ar)}</h1>
    <div class="tags"><span class="chip">${esc(f.kind || '')}</span>${verifBadge(f.verification, lang)}</div>
    <div class="facts">
      ${v ? `<div><dt>${lang === 'en' ? 'Village' : 'القرية'}</dt><dd><a href="${P(lang, '/villages/' + v.slug)}">${esc(v.name_ar)}</a></dd></div>` : ''}
      ${f.birth_year ? `<div><dt>${lang === 'en' ? 'Born' : 'الميلاد'}</dt><dd>${esc(f.birth_year)}</dd></div>` : ''}
      ${f.death_year ? `<div><dt>${lang === 'en' ? 'Died' : 'الوفاة'}</dt><dd>${esc(f.death_year)}</dd></div>` : ''}
    </div>
    <div class="body"><p>${esc(f.bio_ar || '')}</p></div>
    ${f.roles_ar ? `<h3>${lang === 'en' ? 'Roles' : 'المناصب والأعمال'}</h3><p>${esc(f.roles_ar)}</p>` : ''}
    ${f.works_ar ? `<h3>${lang === 'en' ? 'Works' : 'المؤلفات'}</h3><p>${esc(f.works_ar)}</p>` : ''}
    ${srcBlock(sources, lang)}
  </article></div>`;
  return layout({ lang, active: 'figures', title: f.name_ar, description: f.bio_ar || '', body, path: '/figures/' + slug });
}

export async function poets(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT * FROM poets WHERE archived=0 ORDER BY name_ar`);
  const poems = await all(db, `SELECT p.*, pt.name_ar poet FROM poems p LEFT JOIN poets pt ON pt.slug = p.poet_slug WHERE p.archived=0 ORDER BY p.id DESC`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Poetry' : 'الشعر والأدب']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Poets and popular literature' : 'الشعراء والأدب الشعبي'}</h1>
  ${notice(lang === 'en'
    ? 'No published collection of Jabal Harir poetry has been found in accessible sources yet, so this section is empty of names rather than filled with unverified ones. Poems are published only as written, with the author and the source, and only with the rights holder’s permission.'
    : 'لم يُعثر في المصادر المتاحة على ديوان أو مجموعة منشورة لشعراء جبل حرير، لذلك تُركت هذه الصفحة بلا أسماء على أن تُملأ بأسماء غير موثقة. تُنشر القصيدة كما وردت، مع صاحبها ومصدرها، وبإذن صاحب الحق.', 'blue')}
  ${rows.length ? `<div class="grid g3">${rows.map(p => `<article class="card"><h3>${esc(p.name_ar)}</h3><p>${esc(truncate(p.bio_ar, 140))}</p><div class="meta"><span class="chip">${esc(p.style || '')}</span>${verifBadge(p.verification, lang)}</div></article>`).join('')}</div>` : `<div class="card"><h3>${lang === 'en' ? 'The section is ready, the names are not' : 'القسم جاهز… والأسماء لم تُوثّق بعد'}</h3>
    <p>${lang === 'en' ? 'The forum is collecting names of poets and poetesses from the villages, with recordings and written texts. Each entry will carry the poet, the source, and the rights note.' : 'يجمع المنتدى أسماء الشعراء والشاعرات من القرى، مع التسجيلات والنصوص المكتوبة. وستُرفق كل مادة باسم صاحبها ومصدرها وملاحظة الحقوق.'}</p>
    <a class="btn small" href="${P(lang, '/contribute')}">${lang === 'en' ? 'Send a name or a poem' : 'أرسل اسماً أو قصيدة'}</a></div>`}
  ${poems.length ? `<section class="block">${secHead(lang === 'en' ? 'Published poems' : 'القصائد المنشورة')}
    ${poems.map(p => `<article class="article" style="margin-bottom:14px"><h3>${esc(p.title_ar || '')} — ${esc(p.poet || '')}</h3><div class="body"><p>${esc(p.text_ar)}</p></div>
    <div class="meta"><span>${lang === 'en' ? 'Source' : 'المصدر'}: ${esc(p.source || '')}</span>${verifBadge(p.verification, lang)}</div></article>`).join('')}</section>` : ''}
  </div>`;
  return layout({ lang, active: 'poets', title: lang === 'en' ? 'Poetry' : 'الشعر والأدب', body, path: '/poets' });
}

export async function schools(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT s.*, v.name_ar village FROM schools s LEFT JOIN villages v ON v.slug = s.village_slug WHERE s.archived=0 ORDER BY v.name_ar, s.name_ar`);
  const total = rows.length;
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Education' : 'التعليم']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Education and schools' : 'التعليم والمدارس'}</h1>
  <div class="stat" style="max-width:260px"><b>${total}</b><span>${lang === 'en' ? 'schools named in published sources' : 'مدرسة موثّقة بالاسم من مصادر منشورة'}</span></div>
  ${notice(lang === 'en'
    ? 'This is a partial list: it holds only the schools whose names appear in a published source. The real number of schools in the mountain is higher, and a field survey from the Education Office is required before any total is published as official.'
    : 'هذه قائمة جزئية: تضم فقط المدارس التي وردت أسماؤها في مصدر منشور. العدد الحقيقي للمدارس في الجبل أكبر، ولا يُنشر أي إجمالي رسمي قبل مسح ميداني من مكتب التربية.', '')}
  <table class="data"><thead><tr><th>${lang === 'en' ? 'School' : 'المدرسة'}</th><th>${lang === 'en' ? 'Village' : 'القرية'}</th><th>${lang === 'en' ? 'Stage' : 'المرحلة'}</th><th>${lang === 'en' ? 'Students' : 'الطلاب'}</th><th>${lang === 'en' ? 'Teachers' : 'المعلمون'}</th><th>${lang === 'en' ? 'Verification' : 'التحقق'}</th></tr></thead><tbody>
  ${rows.map(s => `<tr><td>${esc(s.name_ar)}</td><td>${esc(s.village || '')}</td><td>${esc(s.stage || '')}</td><td>${s.students ?? '—'}</td><td>${s.teachers ?? '—'}</td><td>${verifBadge(s.verification, lang)}</td></tr>`).join('')}
  </tbody></table>
  <p style="font-size:.85rem;color:#6b7b8c;margin-top:10px">${lang === 'en' ? 'Student and teacher counts are left blank rather than estimated.' : 'أعداد الطلاب والمعلمين تُركت فارغة بدل تقديرها.'}</p></div>`;
  return layout({ lang, active: 'schools', title: lang === 'en' ? 'Education' : 'التعليم', body, path: '/schools' });
}

export async function health(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT f.*, v.name_ar village FROM facilities f LEFT JOIN villages v ON v.slug=f.village_slug WHERE f.archived=0 ORDER BY f.id`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Health' : 'الصحة']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Health facilities' : 'الصحة والمرافق الطبية'}</h1>
  ${notice(lang === 'en'
    ? 'No official list of health facilities in the mountain has been published. What is listed is what a source names. No facility is described as operating today without a recent source.'
    : 'لا توجد قائمة رسمية منشورة لمرافق الجبل الصحية. ما يُدرج هنا هو ما تسمّيه المصادر فقط، ولا يوصف أي مرفق بأنه يعمل حالياً دون مصدر حديث.', '')}
  <div class="grid g2">${rows.map(f => `<article class="card">
    <span class="chip">${esc(f.type || '')}</span>
    <h3>${esc(f.name_ar)}</h3>
    <p>${esc(f.source || '')}</p>
    <div class="facts" style="margin:0 0 8px">
      <div><dt>${lang === 'en' ? 'Village' : 'القرية'}</dt><dd>${esc(f.village || '—')}</dd></div>
      <div><dt>${lang === 'en' ? 'Status' : 'حالة التشغيل'}</dt><dd>${esc(f.status || 'غير محدد')}</dd></div>
    </div>
    <div class="meta">${verifBadge(f.verification, lang)}</div></article>`).join('') || '<p>—</p>'}</div></div>`;
  return layout({ lang, active: 'health', title: lang === 'en' ? 'Health' : 'الصحة', body, path: '/health' });
}

const STATUS = { planned: ['مخطط له', 'Planned'], ongoing: ['قيد التنفيذ', 'Ongoing'], done: ['منفذ', 'Completed'], stalled: ['متعثر', 'Stalled'] };
export async function projects(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT p.*, v.name_ar area FROM projects p LEFT JOIN villages v ON v.slug=p.area_slug WHERE p.archived=0 ORDER BY p.year DESC, p.id`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Development' : 'المشاريع']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Organisations and development projects' : 'المنظمات والتدخلات التنموية'}</h1>
  <p style="max-width:78ch">${lang === 'en'
    ? 'Each card states the funder, the implementer, the year and the source. Planned, ongoing, completed and stalled projects are kept apart.'
    : 'كل بطاقة تذكر الجهة الممولة والمنفذة والسنة والمصدر، ويفصل الجدول بين المشروع المخطط والقائم والمنفذ والمتعثر.'}</p>
  <div class="grid g3">${rows.map(p => `<article class="card">
    <span class="chip">${esc(p.sector || '')}</span>
    <h3>${esc(p.name_ar)}</h3>
    <p style="font-size:.9rem">${esc(truncate(p.source, 170))}</p>
    <div class="facts" style="margin:0 0 8px;grid-template-columns:1fr">
      <div><dt>${lang === 'en' ? 'Area' : 'المنطقة'}</dt><dd>${esc(p.area || '—')}</dd></div>
      <div><dt>${lang === 'en' ? 'Funder / implementer' : 'التمويل والتنفيذ'}</dt><dd>${esc(p.funder || '—')} / ${esc(p.implementer || '—')}</dd></div>
      <div><dt>${lang === 'en' ? 'Year' : 'السنة'}</dt><dd>${esc(p.year || '—')} ${p.cost ? '· ' + esc(p.cost) : ''}</dd></div>
      <div><dt>${lang === 'en' ? 'Status' : 'الحالة'}</dt><dd>${esc((STATUS[p.status] || STATUS.planned)[lang === 'en' ? 1 : 0])}</dd></div>
    </div>
    <div class="meta">${verifBadge(p.verification, lang)}</div></article>`).join('') || '<p>—</p>'}</div></div>`;
  return layout({ lang, active: 'projects', title: lang === 'en' ? 'Development' : 'المشاريع التنموية', body, path: '/projects' });
}

export async function forum(ctx) {
  const { db, lang } = ctx;
  const pages = await all(db, `SELECT * FROM pages WHERE slug IN ('about','vision','history')`);
  const page = (slug) => pages.find(p => p.slug === slug);
  const members = await all(db, `SELECT * FROM forum_members WHERE archived=0 ORDER BY sort, id`);
  const tl = await all(db, `SELECT * FROM timeline WHERE archived=0 ORDER BY year DESC, sort, date_text DESC`);
  const bodyGroups = [['board', lang === 'en' ? 'Board' : 'الهيئة الإدارية'], ['oversight', lang === 'en' ? 'Oversight and inspection committee' : 'لجنة الرقابة والتفتيش'], ['founders', lang === 'en' ? 'Founders' : 'المؤسسون'], ['prep', lang === 'en' ? 'Preparatory committee' : 'اللجنة التحضيرية']];
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'The forum' : 'المنتدى']])}
  <div class="wrap"><article class="article">
    <h1>${esc(SITE[lang === 'en' ? 'en' : 'ar'])}</h1>
    <p class="lead">${esc(lang === 'en' ? SITE.tagline.en : SITE.tagline.ar)}</p>
    <div class="body"><p>${esc(page('about')?.body_ar || '')}</p></div>
    ${notice(lang === 'en' ? 'The name, board and declaration details below come from the published coverage of 4 November 2025 and from the forum’s own statement. The date of legal registration is still under verification and is not the same as the declaration date.' : 'الاسم والهيئة وتفاصيل الإشهار أدناه مأخوذة من التغطية المنشورة في 4 نوفمبر 2025 ومن بيان المنتدى. أما تاريخ التسجيل القانوني فما زال قيد التحقق، ولا يُعدّ تاريخ الإشهار تاريخاً للتأسيس القانوني.', 'blue')}
    ${notice(lang === 'en'
      ? 'Names of board members and founders are withheld from the public site on the board’s instruction; the record is kept in the admin panel. Positions are shown instead.'
      : 'أسماء أعضاء الهيئة الإدارية والمؤسسين محجوبة عن الموقع العام بناءً على توجيه إدارة المنتدى، والسجل محفوظ في لوحة التحكم. وتُعرض الصفات والمناصب بدلاً من الأسماء.', 'blue')}
    ${bodyGroups.map(([key, label]) => {
      const list = members.filter(m => m.body === key);
      if (!list.length) return '';
      return `<h3>${esc(label)}</h3><table class="data"><tbody>${list.map(m => `<tr><td>${esc(m.role_ar)}</td><td>${verifBadge(m.verification, lang)}</td></tr>`).join('')}</tbody></table>`;
    }).join('')}
    <h3>${lang === 'en' ? 'Timeline' : 'الخط الزمني'}</h3>
    <ul class="src-list">${tl.map(x => `<li><b>${esc(fmtDate(x.date_text, lang))}</b> — <b>${esc(x.title_ar)}</b><div>${esc(x.body_ar || '')}</div><div style="margin-top:4px">${verifBadge(x.verification, lang)}</div></li>`).join('')}</ul>
    <h3>${lang === 'en' ? 'Vision, mission and goals' : 'الرؤية والرسالة والأهداف'}</h3>
    <div class="body"><p>${esc(page('vision')?.body_ar || '')}</p></div>
    <h3>${lang === 'en' ? 'Contact and social media' : 'التواصل ووسائل التواصل'}</h3>
    <p>${lang === 'en' ? 'Official channels are published here once the board confirms them. Until then, use the contribution form.' : 'تُنشر القنوات الرسمية هنا بعد تأكيدها من الهيئة الإدارية. وحتى ذلك الحين استخدم نموذج المراسلة.'}
    <a href="${P(lang, '/contribute')}">${lang === 'en' ? 'Write to the forum' : 'راسل المنتدى'}</a></p>
  </article></div>`;
  return layout({ lang, active: 'forum', title: lang === 'en' ? 'The forum' : 'عن المنتدى', body, path: '/forum' });
}

export async function mapPage(ctx) {
  const { db, lang } = ctx;
  const vs = await all(db, `SELECT name_ar,slug,lat,lon FROM villages WHERE archived=0 AND lat IS NOT NULL AND lon IS NOT NULL`);
  const ls = await all(db, `SELECT name_ar,slug,lat,lon FROM landmarks WHERE archived=0 AND lat IS NOT NULL AND lon IS NOT NULL`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Map' : 'الخريطة']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Interactive map of Jabal Harir' : 'خريطة جبل حرير'}</h1>
  ${notice(lang === 'en'
    ? `Only points with a citable coordinate are shown (${vs.length} villages, ${ls.length} sites, plus the mountain summit). No location is invented: village coordinates will be added from a GPS field survey or an official map.`
    : `لا تُعرض إلا النقاط التي لها إحداثيات قابلة للاستشهاد (${vs.length} قرية، ${ls.length} معلماً، إضافة إلى قمة الجبل). لا يُخترع أي موقع: تُضاف إحداثيات القرى من مسح GPS ميداني أو خريطة رسمية.`, '')}
  <div id="map"></div>
  <div id="map-legend" style="margin-top:12px;font-size:.9rem"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <script>
  (function(){
    var map = L.map('map').setView([13.75099, 44.88801], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:18, attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
    fetch('/api/map.geojson').then(function(r){return r.json()}).then(function(g){
      var layer = L.geoJSON(g, {onEachFeature:function(f,l){ l.bindPopup('<b>'+f.properties.name+'</b><br>'+f.properties.kind+(f.properties.note?'<br><small>'+f.properties.note+'</small>':'')+(f.properties.href?'<br><a href="'+f.properties.href+'">${lang === 'en' ? 'Open page' : 'فتح الصفحة'}</a>':'')); }}).addTo(map);
      var c = L.circle([13.75099, 44.88801], {radius:6000, color:'#14568c', weight:1, fillOpacity:.06}).addTo(map);
      document.getElementById('map-legend').innerHTML = '${lang === 'en' ? 'Blue circle: the mountain area as located by GeoNames (13.75099, 44.88801).' : 'الدائرة الزرقاء: نطاق الجبل كما حدده GeoNames (13.75099, 44.88801).'}';
      if(layer.getBounds().isValid()) map.fitBounds(layer.getBounds().pad(0.3));
    });
  })();
  </script>
  <p style="font-size:.85rem;color:#6b7b8c">${lang === 'en' ? 'Base map © OpenStreetMap contributors. Coordinates: GeoNames 75123 and Wikipedia; see Sources.' : 'الخريطة الأساسية © مساهمو OpenStreetMap. الإحداثيات من GeoNames 75123 وويكيبيديا؛ انظر صفحة المصادر.'}</p>
  </div>`;
  return layout({ lang, active: 'map', title: lang === 'en' ? 'Map' : 'خريطة جبل حرير', body, path: '/map' });
}

export async function library(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT * FROM documents WHERE archived=0 ORDER BY year DESC, id`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Library' : 'المكتبة']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Documents and references library' : 'مكتبة الوثائق والمراجع'}</h1>
  <p style="max-width:78ch">${lang === 'en'
    ? 'Books, studies, statistics and reports on Jabal Harir and Al-Dhale’. Only material that is legally readable is linked; copyrighted books are listed as references, not uploaded.'
    : 'كتب ودراسات وإحصاءات وتقارير عن جبل حرير والضالع. يُربط فقط بما هو متاح قانوناً، أما الكتب المحمية بحقوق النشر فتُذكر كمراجع ولا تُرفع.'}</p>
  <table class="data"><thead><tr><th>${lang === 'en' ? 'Title' : 'العنوان'}</th><th>${lang === 'en' ? 'Type' : 'النوع'}</th><th>${lang === 'en' ? 'Year' : 'السنة'}</th><th>${lang === 'en' ? 'Author / publisher' : 'المؤلف/الناشر'}</th><th>${lang === 'en' ? 'Link' : 'الرابط'}</th><th>${lang === 'en' ? 'Verification' : 'التحقق'}</th></tr></thead><tbody>
  ${rows.map(d => `<tr><td><b>${esc(d.title_ar)}</b><div style="font-size:.8rem;color:#6b7b8c">${esc(d.notes_ar || '')}</div></td><td>${esc(d.kind || '')}</td><td>${esc(d.year || '')}</td><td>${esc(d.author || '')}<div style="font-size:.8rem;color:#6b7b8c">${esc(d.source_name || '')}</div></td><td>${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener nofollow">${lang === 'en' ? 'Open' : 'فتح'}</a>` : '—'}</td><td>${verifBadge(d.verification, lang)}</td></tr>`).join('')}
  </tbody></table></div>`;
  return layout({ lang, active: 'library', title: lang === 'en' ? 'Library' : 'المكتبة', body, path: '/library' });
}

export async function archive(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT m.*, v.name_ar village FROM media m LEFT JOIN villages v ON v.slug=m.village_slug WHERE m.archived=0 ORDER BY m.date_text DESC`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Archive' : 'الأرشيف']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Photo and video archive' : 'أرشيف الصور والفيديوهات'}</h1>
  ${notice(lang === 'en'
    ? 'Every item states its owner and date. Photographs are linked to the publisher, not re-hosted, and no AI-generated image is used as if it were a real photograph of Jabal Harir.'
    : 'كل مادة تذكر صاحبها وتاريخها. الصور تُربط إلى ناشرها ولا يُعاد استضافتها، ولا تُستخدم أي صورة مولّدة بالذكاء الاصطناعي على أنها صورة حقيقية لجبل حرير.', 'blue')}
  <div class="grid g3">${rows.map(m => `<article class="card">
    <span class="chip">${m.kind === 'video' ? (lang === 'en' ? 'Video' : 'فيديو') : m.kind === 'audio' ? (lang === 'en' ? 'Audio' : 'صوت') : (lang === 'en' ? 'Photo' : 'صورة')}</span>
    <h3 style="font-size:1rem"><a href="${esc(m.url)}" target="_blank" rel="noopener nofollow">${esc(m.title_ar)}</a></h3>
    <div class="facts" style="grid-template-columns:1fr;margin:0 0 8px">
      <div><dt>${lang === 'en' ? 'Date' : 'التاريخ'}</dt><dd>${esc(m.date_text || '—')}</dd></div>
      <div><dt>${lang === 'en' ? 'Owner / publisher' : 'صاحب المادة/الناشر'}</dt><dd>${esc(m.credit || m.source_name || '—')}</dd></div>
    </div>
    <p style="font-size:.82rem;color:#6b7b8c">${esc(m.rights_note || '')}</p>
    <div class="meta">${verifBadge(m.verification, lang)}</div></article>`).join('') || '<p>—</p>'}</div></div>`;
  return layout({ lang, active: 'archive', title: lang === 'en' ? 'Archive' : 'الأرشيف', body, path: '/archive' });
}

export async function sourcesPage(ctx) {
  const { db, lang } = ctx;
  const rows = await all(db, `SELECT * FROM sources WHERE archived=0 ORDER BY id`);
  const counts = await one(db, `SELECT (SELECT count(*) FROM villages WHERE verification='needs_check') a,(SELECT count(*) FROM landmarks WHERE verification='needs_check') b,(SELECT count(*) FROM news WHERE verification='needs_check') c`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Sources' : 'المصادر']])}
  <div class="wrap"><h1>${lang === 'en' ? 'Sources, verification and gaps' : 'المصادر وحالة التوثيق والفجوات'}</h1>
  <div class="grid g3" style="margin:14px 0">
    <div class="stat"><b>${rows.length}</b><span>${lang === 'en' ? 'sources in the reference list' : 'مصدراً في قائمة المراجع'}</span></div>
    <div class="stat"><b>${counts?.a || 0}</b><span>${lang === 'en' ? 'village records under verification' : 'سجل قرية قيد التحقق'}</span></div>
    <div class="stat"><b>${counts?.b || 0}</b><span>${lang === 'en' ? 'heritage records under verification' : 'سجل معلم قيد التحقق'}</span></div>
  </div>
  ${notice(lang === 'en'
    ? 'Method: published sources first (newspapers, ministries, statistics), then encyclopaedias, then the forum’s own statements, then the community archive. Social-media posts alone never establish a historical fact. Where the sources conflict, both figures are shown and the conflict is stated.'
    : 'المنهج: المصادر المنشورة أولاً (الصحف والوزارات والإحصاء)، ثم الموسوعات، ثم بيانات المنتدى، ثم أرشيف المجتمع. ومنشورات التواصل الاجتماعي وحدها لا تثبت واقعة تاريخية. وعند تعارض المصادر يُعرض الرقمان ويُذكر التعارض.', 'blue')}
  <table class="data"><thead><tr><th>${lang === 'en' ? 'Source' : 'المصدر'}</th><th>${lang === 'en' ? 'Author' : 'المؤلف'}</th><th>${lang === 'en' ? 'Year' : 'السنة'}</th><th>${lang === 'en' ? 'Link' : 'الرابط'}</th></tr></thead><tbody>
  ${rows.map(s => `<tr><td><b>${esc(s.title)}</b><div style="font-size:.8rem;color:#6b7b8c">${esc(s.note || '')}</div></td><td>${esc(s.author || '')}</td><td>${esc(s.year || '')}</td><td>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${lang === 'en' ? 'Open' : 'فتح'}</a>` : '—'}</td></tr>`).join('')}
  </tbody></table>
  <h3 style="margin-top:26px">${lang === 'en' ? 'Known gaps (needing field research)' : 'الفجوات المعروفة (تحتاج بحثاً ميدانياً)'}</h3>
  <ul>
    <li>${lang === 'en' ? 'No official population figure for the mountain alone; only Al-Husayn district (2004 census) and press estimates.' : 'لا يوجد رقم رسمي لسكان الجبل وحده؛ لا يتوفر سوى رقم مديرية الحصين (تعداد 2004) وتقديرات صحفية.'}</li>
    <li>${lang === 'en' ? 'No published list of schools, health facilities, or their staff and student numbers.' : 'لا توجد قائمة منشورة بالمدارس والمرافق الصحية وكوادرها وأعداد طلابها.'}</li>
    <li>${lang === 'en' ? 'Village coordinates, and the exact number of villages (sources say 16 and "more than 26").' : 'إحداثيات القرى، والعدد الدقيق للقرى (المصادر تذكر 16 و«أكثر من 26»).'}</li>
    <li>${lang === 'en' ? 'Legal registration date and licence number of the forum.' : 'تاريخ التسجيل القانوني للمنتدى ورقم ترخيصه.'}</li>
    <li>${lang === 'en' ? 'British colonial archive documents naming Jabal Harir.' : 'وثائق الأرشيف البريطاني التي تذكر جبل حرير.'}</li>
    <li>${lang === 'en' ? 'Poets and published poems from the mountain.' : 'الشعراء والقصائد المنشورة من الجبل.'}</li>
  </ul></div>`;
  return layout({ lang, active: 'sources', title: lang === 'en' ? 'Sources' : 'المصادر', body, path: '/sources' });
}

export async function searchPage(ctx) {
  const { db, lang, url } = ctx;
  const q = (url.searchParams.get('q') || '').trim();
  let results = [];
  if (q.length >= 2) {
    const like = `%${q}%`;
    const [v, l, f, n, p] = await Promise.all([
      all(db, `SELECT name_ar t, slug, 'villages' k, summary_ar s FROM villages WHERE (name_ar LIKE ? OR summary_ar LIKE ?) AND archived=0 LIMIT 12`, like, like),
      all(db, `SELECT name_ar t, slug, 'landmarks' k, description_ar s FROM landmarks WHERE (name_ar LIKE ? OR description_ar LIKE ?) AND archived=0 LIMIT 12`, like, like),
      all(db, `SELECT name_ar t, slug, 'figures' k, bio_ar s FROM figures WHERE (name_ar LIKE ? OR bio_ar LIKE ?) AND archived=0 LIMIT 12`, like, like),
      all(db, `SELECT title_ar t, slug, 'news' k, summary_ar s FROM news WHERE (title_ar LIKE ? OR summary_ar LIKE ?) AND status='approved' LIMIT 12`, like, like),
      all(db, `SELECT name_ar t, '' slug, 'projects' k, source s FROM projects WHERE (name_ar LIKE ? OR source LIKE ?) AND archived=0 LIMIT 12`, like, like),
    ]);
    results = [...v, ...l, ...f, ...n, ...p];
  }
  const labels = { villages: lang === 'en' ? 'Village' : 'قرية', landmarks: lang === 'en' ? 'Heritage' : 'معلم', figures: lang === 'en' ? 'Person' : 'شخصية', news: lang === 'en' ? 'News' : 'خبر', projects: lang === 'en' ? 'Project' : 'مشروع' };
  const body = `<div class="wrap" style="padding-top:20px">
  <h1>${lang === 'en' ? 'Search' : 'البحث'}</h1>
  <form class="searchbar" action="${P(lang, '/search')}" method="get" style="margin:10px 0 20px">
    <input type="search" name="q" value="${esc(q)}" placeholder="${lang === 'en' ? 'Search…' : 'ابحث…'}" aria-label="${lang === 'en' ? 'Search' : 'بحث'}">
    <button class="btn blue" type="submit">${lang === 'en' ? 'Search' : 'بحث'}</button>
  </form>
  ${q ? `<p style="color:#6b7b8c">${results.length} ${lang === 'en' ? 'results' : 'نتيجة'}</p>` : ''}
  <div class="grid g2">${results.map(r => `<a class="card" style="text-decoration:none" href="${P(lang, '/' + r.k + (r.slug ? '/' + r.slug : ''))}">
    <span class="chip">${esc(labels[r.k] || r.k)}</span><h3 style="font-size:1rem">${esc(r.t)}</h3>
    <p style="font-size:.86rem">${esc(truncate(r.s, 120))}</p></a>`).join('')}</div></div>`;
  return layout({ lang, active: '', title: lang === 'en' ? 'Search' : 'البحث', body, path: '/search' });
}

export async function contribute(ctx, form) {
  const { db, lang } = ctx;
  let msg = '', err = '';
  if (form) {
    const name = (form.get('name') || '').toString().slice(0, 120);
    const contact = (form.get('contact') || '').toString().slice(0, 160);
    const message = (form.get('message') || '').toString().slice(0, 4000);
    const kind = ['contribution', 'correction', 'comment'].includes(form.get('kind')) ? form.get('kind') : 'contribution';
    if (message.trim().length < 10) err = lang === 'en' ? 'Please write at least a short sentence.' : 'اكتب جملة واحدة على الأقل.';
    else if (form.get('website')) err = '';
    else {
      await db.prepare('INSERT INTO submissions (name,contact,message,kind,status,ip,created_at) VALUES (?,?,?,?,?,?,?)')
        .bind(name || null, contact || null, message, kind, 'new', null, nowISO()).run();
      msg = lang === 'en' ? 'Thank you — your message reached the forum’s editors for review.' : 'وصلت رسالتك إلى محرري المنتدى للمراجعة. شكراً لك.';
    }
  }
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'Contribute' : 'شارك']])}
  <div class="wrap" style="max-width:760px"><h1>${lang === 'en' ? 'Contribute, correct, or send a document' : 'ساهم أو صحّح معلومة أو أرسل وثيقة'}</h1>
  <p>${lang === 'en' ? 'Have a photograph, a document, a poem, a name, or a correction? Send it with its source. Every contribution is reviewed by an editor before publication.' : 'هل لديك صورة أو وثيقة أو قصيدة أو اسم أو تصحيح؟ أرسله مع مصدره. كل مساهمة تُراجع من محرر قبل النشر.'}</p>
  ${msg ? `<div class="ok">${esc(msg)}</div>` : ''}${err ? `<div class="err">${esc(err)}</div>` : ''}
  <form method="post" action="${P(lang, '/contribute')}" class="panel" style="background:#fff;border:1px solid #dde5ec;border-radius:14px;padding:18px">
    <label>${lang === 'en' ? 'Your name (optional)' : 'الاسم (اختياري)'}<input type="text" name="name"></label>
    <label>${lang === 'en' ? 'How to reach you (optional)' : 'وسيلة التواصل (اختياري)'}<input type="text" name="contact"></label>
    <label>${lang === 'en' ? 'Type' : 'نوع الرسالة'}<select name="kind"><option value="contribution">${lang === 'en' ? 'Contribution' : 'مساهمة'}</option><option value="correction">${lang === 'en' ? 'Correction' : 'تصحيح'}</option><option value="comment">${lang === 'en' ? 'Comment' : 'تعليق'}</option></select></label>
    <label>${lang === 'en' ? 'Your message and its source' : 'نص الرسالة ومصدرها'}<textarea name="message" required></textarea></label>
    <input type="text" name="website" style="display:none" tabindex="-1" autocomplete="off">
    <button class="btn blue" type="submit" style="margin-top:12px">${lang === 'en' ? 'Send' : 'إرسال'}</button>
  </form></div>`;
  return layout({ lang, active: 'contribute', title: lang === 'en' ? 'Contribute' : 'شارك', body, path: '/contribute' });
}

export async function historyPage(ctx) {
  const { db, lang } = ctx;
  const p = await one(db, `SELECT * FROM pages WHERE slug='history'`);
  const sources = await all(db, `SELECT * FROM sources WHERE key IN ('hamdani','bamatraf','luqman','jarjara','ayyam2008','wiki_ar')`);
  const body = `${crumbs([[P(lang, '/'), lang === 'en' ? 'Home' : 'الرئيسية'], [null, lang === 'en' ? 'History' : 'تاريخ جبل حرير']])}
  <div class="wrap"><article class="article">
    <h1>${lang === 'en' ? 'History of Jabal Harir' : 'تاريخ جبل حرير'}</h1>
    <div class="tags">${verifBadge(p?.verification || 'medium', lang)}</div>
    <div class="body"><p>${esc(p?.body_ar || '')}</p></div>
    ${srcBlock(sources, lang)}
    ${notice(lang === 'en' ? 'This page is deliberately short: the medieval and modern history of the mountain has not been documented in accessible sources. Expanding it needs archive work (British colonial records, Ottoman and sultanate papers) and oral-history interviews.' : 'هذه الصفحة قصيرة عن قصد: تاريخ الجبل الوسيط والحديث غير موثّق في المصادر المتاحة. وتوسيعها يحتاج عملاً أرشيفياً (سجلات الاستعمار البريطاني، ووثائق عثمانية وسلطنية) ومقابلات تاريخ شفهي.', '')}
  </article></div>`;
  return layout({ lang, active: 'history', title: lang === 'en' ? 'History' : 'تاريخ جبل حرير', body, path: '/history' });
}
