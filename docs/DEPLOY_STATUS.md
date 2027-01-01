# حالة النشر | Deployment status

آخر تحديث: 1 يناير 2027، 22:05 (+03).

## تم
- الشيفرة كاملة ومُختبرة محلياً: كل الصفحات العامة 200، تسجيل الدخول 302، لوحة التحكم/الجداول/المراجعة/التصدير 200.
- المستودع العام: https://github.com/blstwsyl-jpg/harir-forum (فرع main).
- قاعدة D1 محلية مُحمّلة بالمخطط + 142 عبارة بيانات أولية.
- الشعار الرسمي مضمّن، والألوان مستخلصة منه.

## المتبقي (بالترتيب)
1. **توكن Cloudflare** بصلاحيتين: `Workers Scripts:Edit` و`D1:Edit` (حساب `af908b61533564e4b1b596f88991e8d5`).
   ملاحظة: قالب «Edit Cloudflare Workers» لا يمنح D1؛ يجب إضافة سياسة D1 من لوحة إنشاء التوكن.
2. `npx wrangler d1 create harir` ثم وضع `database_id` في `wrangler.toml`.
3. `npx wrangler d1 execute harir --remote --file=./schema/schema.sql` ثم `seed.sql`.
4. `node scripts/make_admin.mjs <email> "<name>" admin > admin.sql` ثم تنفيذه عن بعد، وحفظ كلمة المرور في الخزنة.
5. `npx wrangler deploy` → الموقع على `https://harir-forum.<account>.workers.dev`.
6. تحقق بصري بلقطات شاشة: الرئيسية، صفحة قرية، صفحة خبر، لوحة التحكم، الخريطة.
7. تقرير التسليم: رابط الموقع، المستودع، لوحة التحكم، تصدير قاعدة البيانات، حدود الخطط المجانية، وقائمة الفجوات.

## بدائل إن تعذّر التوكن
- إنشاء قاعدة D1 من واجهة Cloudflare (Workers & Pages → D1 → Create) ثم لصق `schema.sql` و`seed.sql` في وحدة تحكم SQL.
- أو النشر على مزوّد آخر يدعم SQLite (Turso/Postgres) — الشيفرة لا تعتمد على Cloudflare إلا في `env.DB`.
