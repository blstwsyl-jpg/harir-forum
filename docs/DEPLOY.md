# النشر والنسخ الاحتياطي والنقل | Deploy, backup, migrate

## أ) النشر على Cloudflare (المجاني)
```bash
npm install
npx wrangler login
npx wrangler d1 create harir
# انسخ database_id وضعه في wrangler.toml مكان REPLACE_WITH_YOUR_D1_DATABASE_ID
npx wrangler d1 execute harir --remote --file=./schema/schema.sql
npx wrangler d1 execute harir --remote --file=./schema/seed.sql
node scripts/make_admin.mjs editor@example.com "اسم المحرر" admin > admin.sql
npx wrangler d1 execute harir --remote --file=./admin.sql && rm admin.sql
npx wrangler deploy
```
الناتج: `https://harir-forum.<account>.workers.dev` — ولوحة التحكم على `/admin`.

## ب) نشر نسخة جديدة
```bash
git pull
npx wrangler d1 execute harir --remote --file=./schema/schema.sql   # آمن: CREATE IF NOT EXISTS
npx wrangler deploy
```

## ج) النسخ الاحتياطي (أسبوعياً)
1. من اللوحة: `/admin/export` → ملف JSON كامل لكل الجداول.
2. أو من الطرفية: `npx wrangler d1 export harir --remote --output=backup/harir-$(date +%F).sql`
3. خزّن النسخ خارج الخادم (Google Drive / جهاز محلي). الصور غير مستضافة عندنا، لذا النسخة النصية كافية.

## د) الاستعادة
```bash
npx wrangler d1 execute harir --remote --file=./backup/harir-2027-01-01.sql
```
أو عبر استيراد JSON: `/admin/export` يعيد البنية نفسها، ويُعاد إدخاله بـ`INSERT` عبر سكربت صغير.

## هـ) نقل الموقع إلى استضافة أخرى
- الشيفرة Worker قياسية (Fetch API + SQL عبر `env.DB`)، ولا تستخدم أي API خاص بـCloudflare غير D1.
- على Node: استبدل `env.DB` بطبقة `better-sqlite3` (نفس استعلامات SQLite) وشغّل `src/index.js` داخل خادم Node (مثلاً Hono/Node adapter).
- على Pages + Turso: استبدل استدعاءات `prepare().bind().all()` بطبقة `@libsql/client` (نفس SQL).
- كل الاستعلامات في `src/content*.js` و`src/admin.js` و`src/feed.js`، فلا يوجد SQL مبثوث في القوالب.

## و) الأمان
- لا مفاتيح في المستودع. الأسرار عبر `wrangler secret put`.
- كلمات المرور: PBKDF2-SHA256 بـ150,000 تكرار، وملح لكل مستخدم.
- الجلسات: كوكي HttpOnly + Secure + SameSite=Lax، صلاحية 12 ساعة، وتُحذف عند الخروج.
- كل POST محمي بـCSRF، وكل عملية تُسجّل في `audit`، وتحديد محاولات الدخول 8 لكل 15 دقيقة.
- الصلاحيات: researcher (إضافة/تعديل)، editor (اعتماد الأخبار)، admin (المستخدمون والمصادر والتصدير).
