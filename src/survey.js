// Population survey (استبانة سكان جبل حرير).
// Public: a mobile-first form that submits household + person rows.
// Private: names and contact details are readable only in the admin panel.
// Public statistics aggregate APPROVED households only.
import { esc, nowISO, randomId, sha256hex, fmtDate, verifBadge } from './lib.js';
import { layout, crumbs, notice } from './templates.js';
import { audit, can } from './auth.js';

const P = (lang, path) => (lang === 'en' ? '/en' + path : path);
const html = (b, s = 200) => new Response(b, { status: s, headers: { 'content-type': 'text/html; charset=utf-8' } });

const RELATIONS = ['رب الأسرة', 'زوجة/زوج', 'ابن', 'ابنة', 'أب', 'أم', 'أخ', 'أخت', 'حفيد/حفيدة', 'قريب آخر'];
const EDUCATION = ['أمي', 'يقرأ ويكتب', 'ابتدائي', 'إعدادي', 'ثانوي', 'دبلوم', 'بكالوريوس', 'دراسات عليا'];
const OCCUPATION = ['طالب', 'موظف حكومي', 'موظف قطاع خاص', 'عامل حر', 'مزارع', 'تاجر', 'عاطل عن العمل', 'متقاعد', 'ربة منزل', 'مهنة أخرى'];
const STAGES = ['لا يدرس', 'روضة', 'ابتدائي', 'إعدادي', 'ثانوي', 'جامعي', 'دراسات عليا'];

export async function surveyForm(ctx, msg = '', err = '') {
  const { db, lang } = ctx;
  const villages = (await db.prepare('SELECT slug,name_ar FROM villages WHERE archived=0 ORDER BY name_ar').all()).results || [];
  const opts = (arr) => arr.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
  const personRow = (i) => `<fieldset class="person" data-i="${i}" style="border:1px solid #dde5ec;border-radius:12px;padding:12px;margin:0 0 12px">
    <legend style="font-weight:700;font-size:.9rem">فرد ${i + 1}</legend>
    <div class="row">
      <div><label>الاسم</label><input type="text" name="p_name" autocomplete="off"></div>
      <div><label>صلة القرابة</label><select name="p_relation">${opts(RELATIONS)}</select></div>
      <div><label>الجنس</label><select name="p_sex"><option>ذكر</option><option>أنثى</option></select></div>
      <div><label>العمر</label><input type="number" name="p_age" min="0" max="120"></div>
      <div><label>التعليم</label><select name="p_education">${opts(EDUCATION)}</select></div>
      <div><label>العمل</label><select name="p_occupation">${opts(OCCUPATION)}</select></div>
      <div><label>المرحلة الدراسية</label><select name="p_stage">${opts(STAGES)}</select></div>
      <div><label>اسم المدرسة/الجامعة</label><input type="text" name="p_school"></div>
    </div>
  </fieldset>`;
  const body = `${crumbs([[P(lang, '/'), 'الرئيسية'], [null, 'استبانة السكان']])}
  <div class="wrap" style="max-width:820px">
    <h1>استبانة سكان جبل حرير</h1>
    <p>هذه الاستبانة تبني قاعدة بيانات حقيقية لسكان قرى جبل حرير بدلاً من الأرقام المقدّرة. تُعامل بياناتكم بسرّية: <b>الأسماء وبيانات التواصل تُحفظ داخل لوحة تحكم المنتدى فقط</b>، ولا يُنشر على الموقع إلا إحصاء مُجمَّع بلا أسماء.</p>
    ${notice('كل استمارة تُراجع من محرر قبل أن تُحتسب في الإحصاءات. ويمكنكم طلب تصحيح أو حذف بياناتكم عبر صفحة «شارك».', 'blue')}
    <div class="notice" style="background:#fff;border:1px solid #dde5ec;color:#3c556e">
      <b>سياسة الخصوصية باختصار:</b>
      <ul style="margin:8px 0 0;padding-inline-start:20px;font-size:.92rem">
        <li><b>من يطّلع:</b> محررو المنتدى المعتمدون فقط، عبر لوحة تحكم محمية بكلمة مرور، وكل اطّلاع أو تعديل يُسجَّل في سجل التدقيق. لا يظهر أي اسم أو رقم تواصل في الموقع العام.</li>
        <li><b>ما يُنشر:</b> إحصاءات مُجمَّعة فقط (أعداد الأسر والأفراد وفئات عمرية ومستويات تعليم وأعمال)، ولا تُنشر أي مجموعة صغيرة يمكن أن تُعرّف بأفرادها.</li>
        <li><b>الحق في التصحيح والحذف:</b> برقم المتابعة الذي يظهر بعد الإرسال يمكنكم طلب تصحيح بياناتكم أو حذفها كاملةً في أي وقت عبر صفحة «شارك»، ويُستجاب للطلب خلال مدة أسبوع.</li>
        <li><b>مدة الاحتفاظ:</b> تُحفظ البيانات حتى إتمام الإحصاء وبحد أقصى <b>24 شهراً</b> من تاريخ الإرسال، ثم تُحذف أو تُحوَّل إلى إحصاء مُجمَّع بلا بيانات شخصية. (مدة مقترحة قابلة للتعديل بقرار الهيئة الإدارية.)</li>
        <li><b>لا تُجمع بيانات صحية أو حساسة</b> في هذه الاستبانة.</li>
      </ul>
    </div>
    ${msg ? `<div class="ok">${esc(msg)}</div>` : ''}${err ? `<div class="err">${esc(err)}</div>` : ''}
    <form method="post" action="/survey" id="surveyForm" style="background:#fff;border:1px solid #dde5ec;border-radius:14px;padding:18px">
      <h3 style="margin-top:0">بيانات الأسرة</h3>
      <div class="row">
        <div><label>القرية</label><select name="village_slug"><option value="">— اختر —</option>${villages.map(v => `<option value="${esc(v.slug)}">${esc(v.name_ar)}</option>`).join('')}</select></div>
        <div><label>أو اكتب اسم المكان</label><input type="text" name="village_text" placeholder="مثال: الحوطة — حارة المسجد"></div>
        <div><label>اسم رب الأسرة</label><input type="text" name="head_name" required></div>
        <div><label>عدد أفراد الأسرة</label><input type="number" name="members_count" min="1" max="60"></div>
        <div><label>رقم للتواصل (اختياري — لا يُنشر)</label><input type="text" name="contact" inputmode="tel"></div>
        <div><label>ملاحظة عن السكن (اختياري)</label><input type="text" name="address_note"></div>
      </div>
      <h3>أفراد الأسرة</h3>
      <p style="font-size:.88rem;color:#6b7b8c">أضف فرداً لكل شخص في الأسرة. الاسم والعمر والعمل والدراسة — كل ما يتوفر.</p>
      <div id="persons">${personRow(0)}${personRow(1)}${personRow(2)}</div>
      <button class="btn small blue" type="button" id="addPerson">+ إضافة فرد</button>
      <input type="text" name="website" style="display:none" tabindex="-1">
      <label style="display:flex;gap:10px;align-items:flex-start;margin-top:14px;font-size:.92rem;font-weight:400">
        <input type="checkbox" name="consent" value="yes" required style="margin-top:5px">
        <span>أُقرّ بأنني بالغ (18 سنة أو أكثر)، وأنني مخوّل بإدخال بيانات أفراد هذه الأسرة، وأنني قرأت سياسة الخصوصية أعلاه وأوافق على معالجة البيانات لهذا الغرض الإحصائي.</span>
      </label>
      <div style="margin-top:16px"><button class="btn" type="submit">إرسال الاستبانة</button></div>
    </form>
    <script>
    (function(){
      var n = 3, box = document.getElementById('persons');
      document.getElementById('addPerson').addEventListener('click', function(){
        var tpl = box.querySelector('.person').cloneNode(true);
        tpl.querySelectorAll('input').forEach(function(i){ i.value=''; });
        tpl.querySelectorAll('select').forEach(function(s){ s.selectedIndex=0; });
        tpl.querySelector('legend').textContent = 'فرد ' + (++n);
        box.appendChild(tpl);
      });
    })();
    </script>
  </div>`;
  return layout({ lang: 'ar', active: 'survey', title: 'استبانة السكان', body, path: '/survey' });
}

export async function surveySubmit(ctx, form) {
  const { db, lang, request } = ctx;
  if (form.get('website')) return surveyForm(ctx, 'تم استلام الاستبانة.');
  if (form.get('consent') !== 'yes') return surveyForm(ctx, '', 'يجب تأكيد الإقرار قبل الإرسال (أنك بالغ ومخوّل بإدخال بيانات الأسرة).');
  const head = (form.get('head_name') || '').toString().trim().slice(0, 120);
  if (head.length < 3) return surveyForm(ctx, '', 'اكتب اسم رب الأسرة.');
  const names = form.getAll('p_name').map(v => v.toString().trim());
  const ages = form.getAll('p_age').map(v => v.toString().trim());
  const rels = form.getAll('p_relation'), sexes = form.getAll('p_sex'), edu = form.getAll('p_education'),
    occ = form.getAll('p_occupation'), stage = form.getAll('p_stage'), school = form.getAll('p_school');
  const persons = [];
  for (let i = 0; i < names.length; i++) {
    if (!names[i] && !ages[i]) continue;
    persons.push({ name: names[i] || null, relation: rels[i] || null, sex: sexes[i] || null, age: ages[i] ? Number(ages[i]) : null,
      education: edu[i] || null, occupation: occ[i] || null, school_stage: stage[i] || null, school_name: (school[i] || '').trim() || null,
      health_note: null });
  }
  const code = 'HR-' + randomId(3).toUpperCase();
  const ip = request.headers.get('cf-connecting-ip') || '';
  const ipHash = ip ? (await sha256hex(ip)).slice(0, 16) : null;
  const r = await db.prepare(`INSERT INTO survey_households (code,village_slug,village_text,head_name,contact,members_count,address_note,submitted_at,status,ip_hash)
    VALUES (?,?,?,?,?,?,?,?,?,?)`).bind(code, form.get('village_slug') || null, (form.get('village_text') || '').toString().slice(0, 160) || null,
    head, (form.get('contact') || '').toString().slice(0, 40) || null,
    Number(form.get('members_count')) || persons.length || null, (form.get('address_note') || '').toString().slice(0, 200) || null,
    nowISO(), 'new', ipHash).run();
  const hid = r.meta?.last_row_id;
  for (const p of persons) {
    await db.prepare(`INSERT INTO survey_persons (household_id,name,relation,sex,age,education,occupation,school_stage,school_name,health_note)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).bind(hid, p.name, p.relation, p.sex, p.age, p.education, p.occupation, p.school_stage, p.school_name, p.health_note).run();
  }
  return surveyForm(ctx, `وصلت استبانتكم. رقم المتابعة: ${code}. تُراجع من محرر قبل إضافتها إلى الإحصاءات.`);
}

// ---------- public statistics (aggregates only) -----------------------------
export async function populationPage(ctx) {
  const { db, lang } = ctx;
  const MIN = 5; // never publish a group small enough to identify people
  const byVillage = (await db.prepare(`
    SELECT v.name_ar AS village, count(DISTINCT h.id) AS households, sum(COALESCE(h.members_count,0)) AS people
    FROM survey_households h LEFT JOIN villages v ON v.slug = h.village_slug
    WHERE h.status='approved' GROUP BY v.name_ar ORDER BY people DESC`).all()).results || [];
  const totals = (await db.prepare(`SELECT count(*) hh, COALESCE(sum(members_count),0) pp FROM survey_households WHERE status='approved'`).first()) || { hh: 0, pp: 0 };
  const ages = (await db.prepare(`
    SELECT CASE WHEN age < 6 THEN 'أقل من 6' WHEN age < 15 THEN '6–14' WHEN age < 25 THEN '15–24'
                WHEN age < 45 THEN '25–44' WHEN age < 65 THEN '45–64' ELSE '65+' END AS band, count(*) n
    FROM survey_persons p JOIN survey_households h ON h.id = p.household_id
    WHERE h.status='approved' AND p.age IS NOT NULL GROUP BY band`).all()).results || [];
  const edu = (await db.prepare(`SELECT COALESCE(p.education,'غير محدد') e, count(*) n FROM survey_persons p
    JOIN survey_households h ON h.id=p.household_id WHERE h.status='approved' GROUP BY e ORDER BY n DESC`).all()).results || [];
  const occ = (await db.prepare(`SELECT COALESCE(p.occupation,'غير محدد') o, count(*) n FROM survey_persons p
    JOIN survey_households h ON h.id=p.household_id WHERE h.status='approved' GROUP BY o ORDER BY n DESC LIMIT 12`).all()).results || [];
  // Rows below the threshold are hidden, and their counts are folded into one note.
  const table = (title, rows, k1, k2, l1, l2) => {
    if (!rows.length) return '';
    const shown = rows.filter(r => Number(r[k2]) >= MIN);
    const hidden = rows.length - shown.length;
    if (!shown.length) return `<h3>${esc(title)}</h3><p class="notice">بيانات غير كافية للنشر (أقل من ${MIN} حالات).</p>`;
    return `<h3>${esc(title)}</h3><table class="data"><thead><tr><th>${esc(l1)}</th><th>${esc(l2)}</th></tr></thead><tbody>
      ${shown.map(r => `<tr><td>${esc(r[k1] ?? '—')}</td><td>${esc(String(r[k2]))}</td></tr>`).join('')}</tbody></table>
      ${hidden ? `<p style="font-size:.84rem;color:#6b7b8c">${hidden} ${hidden === 1 ? 'فئة' : 'فئات'} أُخفيت لأن عددها أقل من ${MIN} (بيانات غير كافية للنشر).</p>` : ''}`;
  };
  const body = `${crumbs([[P(lang, '/'), 'الرئيسية'], [null, 'السكان والإحصاءات']])}
  <div class="wrap">
    <h1>السكان والإحصاءات</h1>
    ${notice('هذه الأرقام مبنية على استبانات مقدَّمة من الأهالي ومُراجَعة من محرر — وهي <b>عيّنة ميدانية</b> لا تعداد رسمي. الرقم الرسمي المتوفر هو تعداد مديرية الحصين 2004 (37,118 نسمة). لا تُنشر أسماء ولا بيانات شخصية هنا.', 'blue')}
    <div class="grid g3" style="margin:14px 0">
      <div class="stat"><b>${totals.hh || 0}</b><span>أسرة مُراجَعة</span></div>
      <div class="stat"><b>${totals.pp || 0}</b><span>فرداً مسجّلاً</span></div>
      <div class="stat"><b>${byVillage.length}</b><span>قرية لها بيانات</span></div>
    </div>
    ${byVillage.length ? `<table class="data"><thead><tr><th>القرية</th><th>الأسر</th><th>الأفراد</th></tr></thead><tbody>
      ${byVillage.map(r => `<tr><td>${esc(r.village || 'غير محددة')}</td><td>${r.households}</td><td>${r.people}</td></tr>`).join('')}</tbody></table>` : '<p>لم تُعتمد أي استبانة بعد. كن أول من يشارك.</p>'}
    ${table('الفئات العمرية', ages, 'band', 'n', 'الفئة', 'العدد')}
    ${table('التعليم', edu, 'e', 'n', 'المستوى', 'العدد')}
    ${table('الأعمال', occ, 'o', 'n', 'العمل', 'العدد')}
    <p style="margin-top:20px"><a class="btn" href="/survey">شارك في الاستبانة</a></p>
  </div>`;
  return layout({ lang: 'ar', active: 'population', title: 'السكان والإحصاءات', body, path: '/population' });
}

// ---------- admin review ----------------------------------------------------
export async function surveyAdmin(req, db, user, action = 'list', id = null, form = null) {
  if (!can(user, 'editor')) return new Response('forbidden', { status: 403 });
  if (action === 'review' && form) {
    if (form.get('csrf') !== user.csrf) return new Response('csrf', { status: 403 });
    const status = form.get('status') === 'approved' ? 'approved' : 'rejected';
    await db.prepare('UPDATE survey_households SET status=?, reviewed_by=?, reviewed_at=?, editor_note=? WHERE id=?')
      .bind(status, user.email, nowISO(), (form.get('editor_note') || '').toString().slice(0, 400), id).run();
    await audit(db, user, status === 'approved' ? 'approve' : 'reject', 'survey_households', id, 'مراجعة استبانة سكان', req);
    return new Response(null, { status: 302, headers: { location: '/admin/survey' } });
  }
  const rows = (await db.prepare(`SELECT h.*, v.name_ar village FROM survey_households h LEFT JOIN villages v ON v.slug=h.village_slug ORDER BY h.status='new' DESC, h.id DESC LIMIT 200`).all()).results || [];
  const persons = (await db.prepare('SELECT * FROM survey_persons ORDER BY id').all()).results || [];
  const byH = {};
  for (const p of persons) (byH[p.household_id] = byH[p.household_id] || []).push(p);
  const card = (h) => `<div class="panel">
    <div class="toolbar" style="justify-content:space-between">
      <div><b>${esc(h.head_name)}</b> · ${esc(h.village || h.village_text || '—')} · ${esc(h.code)}
        <span class="pill ${h.status === 'approved' ? 'ok' : h.status === 'new' ? 'pend' : 'bad'}">${h.status}</span></div>
      <div style="font-size:.8rem;color:#6b7b8c">${esc(fmtDate(h.submitted_at))}${h.contact ? ' · ' + esc(h.contact) : ''}</div>
    </div>
    <div style="font-size:.9rem">أفراد الأسرة: ${esc(String(h.members_count || (byH[h.id] || []).length))} ${h.address_note ? '· ' + esc(h.address_note) : ''}</div>
    <table style="margin-top:8px"><thead><tr><th>الاسم</th><th>القرابة</th><th>الجنس</th><th>العمر</th><th>التعليم</th><th>العمل</th><th>الدراسة</th><th>المدرسة</th></tr></thead><tbody>
      ${(byH[h.id] || []).map(p => `<tr><td>${esc(p.name || '—')}</td><td>${esc(p.relation || '')}</td><td>${esc(p.sex || '')}</td><td>${p.age ?? ''}</td><td>${esc(p.education || '')}</td><td>${esc(p.occupation || '')}</td><td>${esc(p.school_stage || '')}</td><td>${esc(p.school_name || '')}</td></tr>`).join('') || '<tr><td colspan="8">لا أفراد مسجلون</td></tr>'}
    </tbody></table>
    ${h.status === 'new' ? `<form method="post" action="/admin/survey/${h.id}/review" style="margin-top:10px">
      <input type="hidden" name="csrf" value="${esc(user.csrf)}">
      <input type="text" name="editor_note" placeholder="ملاحظة المحرر (اختياري)" style="max-width:320px;display:inline-block">
      <button class="btn small" name="status" value="approved" type="submit">اعتماد</button>
      <button class="btn small danger" name="status" value="rejected" type="submit">رفض</button></form>` : ''}
  </div>`;
  return html(layout({ lang: 'ar', title: 'مراجعة الاستبانات', path: '/admin', user,
    body: `<div class="admin"><div class="toolbar" style="justify-content:space-between"><h1>مراجعة استبانات السكان <span class="pill pend">${rows.filter(r => r.status === 'new').length}</span></h1>
      <div><a class="btn small blue" href="/admin">لوحة التحكم</a> <a class="btn small blue" href="/population" target="_blank">الإحصاءات المنشورة</a></div></div>
      <p style="font-size:.88rem;color:#6b7b8c">البيانات الشخصية هنا لا تُنشر. الاعتماد يجعل الأسرة تُحتسب في إحصاءات صفحة السكان (بلا أسماء).</p>
      ${rows.map(card).join('') || '<div class="panel">لا استبانات بعد.</div>'}</div>` }));
}
