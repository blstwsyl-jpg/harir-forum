// Admin panel: login, generic content editor driven by src/schema.js, news review
// queue, feed management, users and roles, audit log, and a database export.
import { esc, nowISO, slugify, verifBadge, fmtDate, parseSources, randomId } from './lib.js';
import { TABLES } from './schema.js';
import { layout } from './templates.js';
import { hashPassword, verifyPassword, createSession, currentUser, sessionCookie, logoutCookie, audit, can, throttleOk } from './auth.js';

const html = (b, s = 200, h = {}) => new Response(b, { status: s, headers: { 'content-type': 'text/html; charset=utf-8', ...h } });

const adminShell = (user, active, inner, title = 'لوحة التحكم') => html(layout({
  lang: 'ar', active: '', path: '/admin', user,
  title,
  body: `<div class="admin">
    <div class="toolbar" style="justify-content:space-between">
      <div><b>${esc(user.name)}</b> <span class="pill ${user.role === 'admin' ? 'ok' : ''}">${user.role}</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn small blue" href="/admin">الرئيسية</a>
        <a class="btn small blue" href="/admin/review">مراجعة الأخبار</a>
        <a class="btn small blue" href="/admin/survey">استبانات السكان</a>
        <a class="btn small blue" href="/admin/audit">سجل التدقيق</a>
        ${user.role === 'admin' ? '<a class="btn small blue" href="/admin/users">المستخدمون</a><a class="btn small blue" href="/admin/feeds">مصادر التجميع</a>' : ''}
        <a class="btn small blue" href="/admin/export">تصدير قاعدة البيانات</a>
        <a class="btn small" href="/" target="_blank">الموقع</a>
        <form method="post" action="/admin/logout" style="display:inline"><button class="btn small danger" type="submit">خروج</button></form>
      </div>
    </div>${inner}</div>`,
}));

export async function loginPage(req, db, err = '') {
  const user = await currentUser(req, db);
  if (user) return Response.redirect(new URL('/admin', req.url).toString(), 302);
  return html(layout({
    lang: 'ar', title: 'دخول المحررين', path: '/admin',
    body: `<div class="login">
      <h2 style="color:#06385b;margin-top:0">دخول لوحة التحكم</h2>
      <p style="font-size:.9rem;color:#6b7b8c">هذه اللوحة لمحرري وباحثي المنتدى فقط. كل عملية تُسجَّل في سجل التدقيق.</p>
      ${err ? `<div class="err">${esc(err)}</div>` : ''}
      <form method="post" action="/admin/login">
        <label>البريد الإلكتروني</label><input type="email" name="email" required autocomplete="username">
        <label>كلمة المرور</label><input type="password" name="password" required autocomplete="current-password">
        <button class="btn blue" type="submit" style="margin-top:14px;width:100%">دخول</button>
      </form></div>`,
  }));
}

export async function doLogin(req, db, form) {
  const email = (form.get('email') || '').toString().trim().toLowerCase();
  const password = (form.get('password') || '').toString();
  const fp = await throttleOk(db, email, req);
  if (!fp) return loginPage(req, db, 'محاولات كثيرة. انتظر 15 دقيقة ثم أعد المحاولة.');
  const row = await db.prepare('SELECT * FROM users WHERE email=? AND active=1').bind(email).first();
  const ok = row && await verifyPassword(password, row);
  if (!ok) {
    await db.prepare('INSERT INTO audit (ts,user_id,user_email,action,tbl,row_id,summary,ip) VALUES (?,?,?,?,?,?,?,?)')
      .bind(nowISO(), null, email, 'login_failed', 'users', fp, null, null).run();
    return loginPage(req, db, 'البريد أو كلمة المرور غير صحيحة.');
  }
  const s = await createSession(db, row.id, req);
  await db.prepare('UPDATE users SET last_login_at=? WHERE id=?').bind(nowISO(), row.id).run();
  await audit(db, { id: row.id, email: row.email }, 'login', 'users', row.id, 'تسجيل دخول', req);
  return new Response(null, { status: 302, headers: { location: '/admin', 'set-cookie': sessionCookie(s) } });
}

export async function dashboard(req, db, user) {
  const q = async (sql, ...b) => { try { return (await db.prepare(sql).bind(...b).all()).results || []; } catch { return []; } };
  // D1 caps compound SELECT terms, so counts are scalar subqueries in one row.
  const counts = await (async () => {
    try {
      const row = await db.prepare(`SELECT
        (SELECT count(*) FROM villages) villages, (SELECT count(*) FROM landmarks) landmarks,
        (SELECT count(*) FROM figures) figures, (SELECT count(*) FROM schools) schools,
        (SELECT count(*) FROM projects) projects, (SELECT count(*) FROM news) news,
        (SELECT count(*) FROM news WHERE status='pending') pending_news,
        (SELECT count(*) FROM feed_items WHERE status='pending') pending_feed,
        (SELECT count(*) FROM survey_households WHERE status='new') pending_survey,
        (SELECT count(*) FROM submissions WHERE status='new') submissions`).first();
      return row ? Object.entries(row).map(([k, n]) => ({ k, n })) : [];
    } catch { return []; }
  })();
  const recent = await q(`SELECT ts,user_email,action,tbl,row_id,summary FROM audit ORDER BY id DESC LIMIT 12`);
  const tiles = counts.map(c => `<div class="stat"><b>${c.n}</b><span>${{
    villages: 'قرية', landmarks: 'معلم', figures: 'شخصية', schools: 'مدرسة', projects: 'مشروع', news: 'خبر',
    pending_news: 'خبر بانتظار المراجعة', pending_feed: 'عنصر مجمّع بانتظار المراجعة',
    pending_survey: 'استبانة بانتظار المراجعة', submissions: 'رسالة جديدة' }[c.k] || c.k}</span></div>`).join('');
  const tables = Object.entries(TABLES).filter(([, t]) => can(user, t.minRole))
    .map(([k, t]) => `<a class="btn small blue" href="/admin/t/${k}">${esc(t.label)}</a>`).join(' ');
  return adminShell(user, 'home', `<h1>لوحة التحكم</h1>
    <div class="panel"><div class="grid g3">${tiles}</div></div>
    <div class="panel"><h3>إدارة المحتوى</h3><div class="toolbar">${tables}</div>
      <p style="font-size:.86rem;color:#6b7b8c">كل جدول له محرر عام: أضف سجلاً، عدّله، وحدّد «حالة التحقق» لكل معلومة. الباحث يستطيع الإضافة والتعديل، والمحرر يعتمد الأخبار، والمدير يدير المستخدمين والمصادر.</p></div>
    <div class="panel"><h3>آخر العمليات</h3><table><thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>الجدول</th><th>التفصيل</th></tr></thead><tbody>
      ${recent.map(r => `<tr><td>${esc(fmtDate(r.ts))}</td><td>${esc(r.user_email || '')}</td><td>${esc(r.action)}</td><td>${esc(r.tbl || '')}</td><td>${esc(r.summary || '')}</td></tr>`).join('')}
    </tbody></table></div>`);
}

const fieldInput = async (db, name, type, opts, value) => {
  const v = value === null || value === undefined ? '' : String(value);
  if (type === 'textarea') return `<textarea name="${name}" class="${opts.tall ? 'tall' : ''}"${opts.req ? ' required' : ''}>${esc(v)}</textarea>`;
  if (type === 'select') {
    const list = (opts.options || []).map(o => Array.isArray(o) ? o : [o, o]);
    return `<select name="${name}">${list.map(([val, label]) => `<option value="${esc(val)}"${String(val) === v ? ' selected' : ''}>${esc(label)}</option>`).join('')}</select>`;
  }
  if (type === 'village') {
    const rows = (await db.prepare('SELECT slug,name_ar FROM villages ORDER BY name_ar').all()).results || [];
    return `<select name="${name}"><option value="">—</option>${rows.map(r => `<option value="${esc(r.slug)}"${r.slug === v ? ' selected' : ''}>${esc(r.name_ar)}</option>`).join('')}</select>`;
  }
  if (type === 'number') return `<input type="number" step="${esc(opts.step || 'any')}" name="${name}" value="${esc(v)}">`;
  if (type === 'url') return `<input type="text" name="${name}" value="${esc(v)}" placeholder="https://">`;
  if (type === 'date') return `<input type="text" name="${name}" value="${esc(v)}" placeholder="YYYY-MM-DD">`;
  return `<input type="text" name="${name}" value="${esc(v)}"${opts.req ? ' required' : ''}>`;
};

export async function listTable(req, db, user, table) {
  const t = TABLES[table];
  if (!t) return html('unknown table', 404);
  if (!can(user, t.minRole)) return html('forbidden', 403);
  const rows = (await db.prepare(`SELECT * FROM ${table} ORDER BY ${t.order} LIMIT 300`).all()).results || [];
  const head = t.list.map(f => `<th>${esc(f)}</th>`).join('');
  const body = rows.map(r => `<tr>${t.list.map(f => {
    let v = r[f];
    if (f === 'verification') return `<td>${verifBadge(v)}</td>`;
    if (v === null || v === undefined) v = '';
    return `<td>${esc(String(v).slice(0, 70))}</td>`;
  }).join('')}<td style="white-space:nowrap"><a href="/admin/t/${table}/${r.id}">تعديل</a></td></tr>`).join('');
  return adminShell(user, table, `<h1>${esc(t.label)} <span class="pill">${rows.length}</span></h1>
    <div class="panel"><div class="toolbar"><a class="btn small" href="/admin/t/${table}/new">+ إضافة سجل</a>
      <a class="btn small blue" href="/admin/t/${table}/export.csv">تنزيل CSV</a></div>
      <table><thead><tr>${head}<th></th></tr></thead><tbody>${body}</tbody></table></div>`, t.label);
}

export async function editTable(req, db, user, table, id) {
  const t = TABLES[table];
  if (!t) return html('unknown table', 404);
  if (!can(user, t.minRole)) return html('forbidden', 403);
  const row = id === 'new' ? {} : await db.prepare(`SELECT * FROM ${table} WHERE id=?`).bind(id).first();
  if (!row) return html('not found', 404);
  const fields = [];
  for (const [name, label, type, opts = {}] of t.fields) {
    fields.push(`<label>${esc(label)}${opts.hint ? ` <span style="font-weight:400;color:#6b7b8c">— ${esc(opts.hint)}</span>` : ''}</label>${await fieldInput(db, name, type, opts, row[name])}`);
  }
  return adminShell(user, table, `<h1>${id === 'new' ? 'إضافة' : 'تعديل'} — ${esc(t.label)}</h1>
    <div class="panel"><form method="post" action="/admin/t/${table}/save">
      <input type="hidden" name="csrf" value="${esc(user.csrf)}">
      <input type="hidden" name="id" value="${esc(id === 'new' ? '' : id)}">
      <div class="row">${fields.join('')}</div>
      <div class="toolbar" style="margin-top:16px"><button class="btn blue" type="submit">حفظ</button>
      <a class="btn small" href="/admin/t/${table}">رجوع</a></div>
    </form>
    ${id !== 'new' ? `<form method="post" action="/admin/t/${table}/${id}/delete" onsubmit="return confirm('تأكيد الحذف؟')">
      <input type="hidden" name="csrf" value="${esc(user.csrf)}"><button class="btn small danger" type="submit">حذف السجل</button></form>` : ''}
    </div>`, t.label);
}

export async function saveTable(req, db, user, table, form) {
  const t = TABLES[table];
  if (!t || !can(user, t.minRole)) return html('forbidden', 403);
  if ((form.get('csrf') || '') !== user.csrf) return html('csrf', 403);
  const id = form.get('id');
  const vals = {};
  for (const [name, , type] of t.fields) {
    let v = form.get(name);
    if (v === null) continue;
    v = v.toString();
    if (type === 'number') v = v === '' ? null : Number(v);
    if (name === 'slug') v = v ? slugify(v) : (form.get('name_ar') || form.get('title_ar') ? slugify(form.get('name_ar') || form.get('title_ar')) : null);
    vals[name] = v === '' ? null : v;
  }
  if (!vals.verification) vals.verification = 'needs_check';
  if (vals.active !== undefined && typeof vals.active === 'string') vals.active = Number(vals.active) || 0;
  const cols = Object.keys(vals);
  try {
    if (id) {
      await db.prepare(`UPDATE ${table} SET ${cols.map(c => c + '=?').join(',')}, updated_at=? WHERE id=?`)
        .bind(...cols.map(c => vals[c]), nowISO(), id).run();
      await audit(db, user, 'update', table, id, cols.map(c => `${c}`).join(','), req);
    } else {
      await db.prepare(`INSERT INTO ${table} (${cols.join(',')},created_at,updated_at) VALUES (${cols.map(() => '?').join(',')},?,?)`)
        .bind(...cols.map(c => vals[c]), nowISO(), nowISO()).run();
      const last = await db.prepare(`SELECT id FROM ${table} ORDER BY id DESC LIMIT 1`).first();
      await audit(db, user, 'create', table, last?.id, vals.name_ar || vals.title_ar || '', req);
    }
  } catch (e) {
    return adminShell(user, table, `<div class="err">تعذّر الحفظ: ${esc(e.message)}</div><a class="btn" href="/admin/t/${table}">رجوع</a>`);
  }
  return new Response(null, { status: 302, headers: { location: `/admin/t/${table}` } });
}

export async function deleteRow(req, db, user, table, id, form) {
  const t = TABLES[table];
  if (!t || !can(user, t.minRole)) return html('forbidden', 403);
  if ((form.get('csrf') || '') !== user.csrf) return html('csrf', 403);
  if (table === 'news') await db.prepare('UPDATE news SET archived=1, updated_at=? WHERE id=?').bind(nowISO(), id).run();
  else await db.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run();
  await audit(db, user, 'delete', table, id, 'حذف/أرشفة', req);
  return new Response(null, { status: 302, headers: { location: `/admin/t/${table}` } });
}

export async function reviewQueue(req, db, user) {
  if (!can(user, 'editor')) return html('forbidden', 403);
  const items = (await db.prepare(`SELECT * FROM feed_items WHERE status='pending' ORDER BY published_at DESC LIMIT 120`).all()).results || [];
  const body = items.map(i => `<tr>
    <td><a href="${esc(i.link)}" target="_blank" rel="noopener nofollow">${esc(i.title)}</a><div style="font-size:.8rem;color:#6b7b8c">${esc(i.snippet || '')}</div></td>
    <td>${esc(fmtDate(i.published_at))}</td>
    <td style="white-space:nowrap">
      <form method="post" action="/admin/review/${i.id}" style="display:inline"><input type="hidden" name="csrf" value="${esc(user.csrf)}"><input type="hidden" name="action" value="approve"><button class="btn small" type="submit">اعتماد</button></form>
      <form method="post" action="/admin/review/${i.id}" style="display:inline"><input type="hidden" name="csrf" value="${esc(user.csrf)}"><input type="hidden" name="action" value="reject"><button class="btn small danger" type="submit">رفض</button></form>
      <form method="post" action="/admin/review/${i.id}" style="display:inline"><input type="hidden" name="csrf" value="${esc(user.csrf)}"><input type="hidden" name="action" value="duplicate"><button class="btn small" type="submit">مكرر</button></form>
    </td></tr>`).join('');
  return adminShell(user, 'review', `<h1>مراجعة الأخبار المجمّعة <span class="pill pend">${items.length}</span></h1>
    <div class="panel"><p style="font-size:.88rem;color:#6b7b8c">الاعتماد ينشئ خبراً في الموقع بمصدره ورابطه. لا يُنشر أي خبر تلقائياً؛ النشر النهائي بيد المحرر دائماً.</p>
    <table><thead><tr><th>العنوان</th><th>التاريخ</th><th>إجراء</th></tr></thead><tbody>${body || '<tr><td colspan="3">لا يوجد عناصر بانتظار المراجعة.</td></tr>'}</tbody></table></div>`, 'مراجعة الأخبار');
}

export async function reviewAction(req, db, user, id, form) {
  if (!can(user, 'editor')) return html('forbidden', 403);
  if ((form.get('csrf') || '') !== user.csrf) return html('csrf', 403);
  const action = form.get('action');
  const item = await db.prepare('SELECT * FROM feed_items WHERE id=?').bind(id).first();
  if (!item) return html('not found', 404);
  if (action === 'approve') {
    const slug = slugify(item.title) + '-' + id;
    await db.prepare(`INSERT OR IGNORE INTO news (slug,title_ar,summary_ar,category,source_name,source_url,published_at,status,verification,reviewed_by,reviewed_at,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(slug, item.title, item.snippet || '', 'أخبار عامة', item.feed_id ? 'تجميع تلقائي' : 'مصدر عام', item.link, item.published_at, 'pending', 'needs_check', user.email, nowISO(), nowISO(), nowISO()).run();
    await db.prepare(`UPDATE feed_items SET status='approved', reviewed_by=?, reviewed_at=? WHERE id=?`).bind(user.email, nowISO(), id).run();
    await audit(db, user, 'approve', 'feed_items', id, item.title, req);
    return new Response(null, { status: 302, headers: { location: '/admin/review' } });
  }
  const st = action === 'reject' ? 'rejected' : 'duplicate';
  await db.prepare(`UPDATE feed_items SET status=?, reviewed_by=?, reviewed_at=? WHERE id=?`).bind(st, user.email, nowISO(), id).run();
  await audit(db, user, st === 'rejected' ? 'reject' : 'duplicate', 'feed_items', id, item.title, req);
  return new Response(null, { status: 302, headers: { location: '/admin/review' } });
}

export async function usersPage(req, db, user) {
  if (user.role !== 'admin') return html('forbidden', 403);
  const rows = (await db.prepare('SELECT id,email,name,role,active,created_at,last_login_at FROM users ORDER BY id').all()).results || [];
  return adminShell(user, 'users', `<h1>المستخدمون والصلاحيات</h1>
    <div class="panel"><table><thead><tr><th>#</th><th>الاسم</th><th>البريد</th><th>الدور</th><th>مفعّل</th><th>آخر دخول</th><th></th></tr></thead><tbody>
    ${rows.map(u => `<tr><td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td><span class="pill">${esc(u.role)}</span></td><td>${u.active ? 'نعم' : 'لا'}</td><td>${esc(u.last_login_at ? fmtDate(u.last_login_at) : '—')}</td>
      <td><form method="post" action="/admin/users/${u.id}/toggle"><input type="hidden" name="csrf" value="${esc(user.csrf)}"><button class="btn small" type="submit">${u.active ? 'تعطيل' : 'تفعيل'}</button></form></td></tr>`).join('')}
    </tbody></table></div>
    <div class="panel"><h3>إضافة مستخدم</h3>
      <form method="post" action="/admin/users/new"><input type="hidden" name="csrf" value="${esc(user.csrf)}">
        <div class="row"><div><label>الاسم</label><input type="text" name="name" required></div>
        <div><label>البريد</label><input type="email" name="email" required></div>
        <div><label>كلمة المرور (12 حرفاً على الأقل)</label><input type="password" name="password" minlength="12" required></div>
        <div><label>الدور</label><select name="role"><option value="researcher">researcher — باحث (إضافة وتعديل المحتوى)</option><option value="editor">editor — محرر (اعتماد الأخبار)</option><option value="admin">admin — مدير</option></select></div></div>
        <button class="btn blue" type="submit" style="margin-top:12px">إضافة</button></form></div>`, 'المستخدمون');
}

export async function userCreate(req, db, user, form) {
  if (user.role !== 'admin' || (form.get('csrf') || '') !== user.csrf) return html('forbidden', 403);
  const email = (form.get('email') || '').toString().trim().toLowerCase();
  const name = (form.get('name') || '').toString().slice(0, 120);
  const role = ['admin', 'editor', 'researcher'].includes(form.get('role')) ? form.get('role') : 'researcher';
  const password = (form.get('password') || '').toString();
  if (!email || password.length < 12) return html('invalid input', 400);
  const { hash, salt, iterations } = await hashPassword(password);
  await db.prepare('INSERT INTO users (email,name,role,pass_hash,pass_salt,pass_iter,created_at) VALUES (?,?,?,?,?,?,?)')
    .bind(email, name, role, hash, salt, iterations, nowISO()).run();
  await audit(db, user, 'create', 'users', null, `مستخدم جديد: ${email} (${role})`, req);
  return new Response(null, { status: 302, headers: { location: '/admin/users' } });
}

export async function userToggle(req, db, user, id, form) {
  if (user.role !== 'admin' || (form.get('csrf') || '') !== user.csrf) return html('forbidden', 403);
  const row = await db.prepare('SELECT active,email FROM users WHERE id=?').bind(id).first();
  if (!row) return html('not found', 404);
  await db.prepare('UPDATE users SET active=? WHERE id=?').bind(row.active ? 0 : 1, id).run();
  await audit(db, user, 'update', 'users', id, `${row.active ? 'تعطيل' : 'تفعيل'} ${row.email}`, req);
  return new Response(null, { status: 302, headers: { location: '/admin/users' } });
}

export async function auditPage(req, db, user) {
  const rows = (await db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 300').all()).results || [];
  return adminShell(user, 'audit', `<h1>سجل التدقيق</h1>
    <div class="panel"><p style="font-size:.86rem;color:#6b7b8c">كل إضافة أو تعديل أو حذف أو اعتماد يُسجَّل هنا بالوقت والمستخدم. السجل للقراءة فقط ولا يمكن حذفه من اللوحة.</p>
    <table><thead><tr><th>#</th><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>الجدول</th><th>السجل</th><th>التفصيل</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${r.id}</td><td>${esc(fmtDate(r.ts))}</td><td>${esc(r.user_email || '')}</td><td>${esc(r.action)}</td><td>${esc(r.tbl || '')}</td><td>${esc(r.row_id || '')}</td><td>${esc(r.summary || '')}</td></tr>`).join('')}
    </tbody></table></div>`, 'سجل التدقيق');
}

export async function exportDb(req, db, user) {
  // Full-database export includes survey personal data, so it is admin-only.
  if (user.role !== 'admin') return html('forbidden: تصدير قاعدة البيانات للمدير فقط', 403);
  const tables = ['villages', 'landmarks', 'figures', 'poets', 'poems', 'schools', 'facilities', 'projects',
    'news', 'feed_items', 'feeds', 'forum_members', 'timeline', 'documents', 'media', 'sources', 'pages',
    'submissions', 'settings', 'audit'];
  const dump = { exported_at: nowISO(), site: 'harir-forum', tables: {} };
  for (const t of tables) {
    try { dump.tables[t] = (await db.prepare(`SELECT * FROM ${t}`).all()).results || []; } catch { dump.tables[t] = []; }
  }
  await audit(db, user, 'export', 'db', null, 'تصدير قاعدة البيانات', req);
  return new Response(JSON.stringify(dump, null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="harir-db-${new Date().toISOString().slice(0, 10)}.json"` },
  });
}

export async function exportCsv(db, user, table) {
  if (!can(user, 'researcher')) return html('forbidden', 403);
  const rows = (await db.prepare(`SELECT * FROM ${table} LIMIT 5000`).all()).results || [];
  if (!rows.length) return new Response('', { headers: { 'content-type': 'text/csv; charset=utf-8' } });
  const cols = Object.keys(rows[0]);
  const esc2 = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\ufeff' + [cols.join(','), ...rows.map(r => cols.map(c => esc2(r[c])).join(','))].join('\n');
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${table}.csv"` } });
}

export async function feedsPage(req, db, user) {
  if (user.role !== 'admin') return html('forbidden', 403);
  const rows = (await db.prepare('SELECT * FROM feeds ORDER BY id').all()).results || [];
  return adminShell(user, 'feeds', `<h1>مصادر التجميع</h1>
    <div class="panel"><p style="font-size:.88rem;color:#6b7b8c">تُقرأ المصادر تلقائياً كل 6 ساعات (Cron Trigger) وتُخزَّن العناصر الجديدة في قائمة المراجعة. لا يُنشر شيء تلقائياً.</p>
    <table><thead><tr><th>#</th><th>الاسم</th><th>الرابط</th><th>مفعّل</th><th>آخر سحب</th><th>الحالة</th></tr></thead><tbody>
    ${rows.map(f => `<tr><td>${f.id}</td><td>${esc(f.name)}</td><td style="word-break:break-all">${esc(f.url)}</td><td>${f.active ? 'نعم' : 'لا'}</td><td>${esc(f.last_fetch || '—')}</td><td>${esc(f.last_status || '')}</td></tr>`).join('')}
    </tbody></table>
    <form method="post" action="/admin/feeds/fetch" style="margin-top:12px"><input type="hidden" name="csrf" value="${esc(user.csrf)}"><button class="btn" type="submit">اسحب الآن</button></form></div>`, 'مصادر التجميع');
}
