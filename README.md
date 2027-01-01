# منتدى حرير الثقافي التنموي — الموقع الرسمي
# Harir Cultural & Development Forum — official website

موقع مؤسسي مفتوح المصدر (رخصة MIT) يعمل على Cloudflare Workers + D1 بلا أي تكلفة شهرية إلزامية،
ويضم: أقسام جبل حرير (القرى، الآثار، الشخصيات، الشعر، التعليم، الصحة، المشاريع، الأخبار، الخريطة،
المكتبة، الأرشيف)، ولوحة تحكم بصلاحيات وسجل تدقيق، ونظام تجميع أخبار بمراجعة بشرية، وواجهة عربية/إنجليزية.

An open-source (MIT) institutional website running on Cloudflare Workers + D1 with no mandatory
monthly cost: bilingual AR/EN public site, admin panel with roles and audit log, news aggregation
with human review, and a database you can export and move to any host.

---

## 1) التشغيل محلياً | Run locally

```bash
npm install
npx wrangler d1 execute harir --local --file=./schema/schema.sql
npx wrangler d1 execute harir --local --file=./schema/seed.sql
node scripts/make_admin.mjs you@example.com "اسمك" admin > admin.sql   # يطبع كلمة المرور على stderr
npx wrangler d1 execute harir --local --file=./admin.sql
npx wrangler dev            # http://localhost:8787
```

الموقع: `http://localhost:8787` — لوحة التحكم: `http://localhost:8787/admin`.

## 2) النشر | Deploy (free plan)

```bash
npx wrangler login                       # أو: export CLOUDFLARE_API_TOKEN=...
npx wrangler d1 create harir             # انسخ database_id إلى wrangler.toml
npx wrangler d1 execute harir --remote --file=./schema/schema.sql
npx wrangler d1 execute harir --remote --file=./schema/seed.sql
node scripts/make_admin.mjs you@example.com "اسمك" admin > admin.sql
npx wrangler d1 execute harir --remote --file=./admin.sql && rm admin.sql
npx wrangler deploy
```

الخطوات الكاملة والحدود المجانية: `docs/DEPLOY.md` و`docs/HOSTING.md`.

## 3) البنية | Architecture

| المكوّن | الملف | الدور |
| --- | --- | --- |
| الراوتر | `src/index.js` | الصفحات العامة، الـAPI، الخريطة، sitemap/RSS، مسار المهام المجدولة |
| المحتوى | `src/content.js`, `src/content2.js` | كل صفحة عامة تُبنى من D1 مع مصدرها وحالة تحققها |
| القوالب | `src/templates.js`, `src/styles.js` | الهوية البصرية المستخلصة من شعار المنتدى (أزرق/أخضر/أبيض) |
| الإدارة | `src/admin.js`, `src/auth.js`, `src/schema.js` | تسجيل الدخول، الصلاحيات، المحرر العام، سجل التدقيق، التصدير |
| التجميع | `src/feed.js` | قراءة RSS العام، تصفية ما يخص جبل حرير، إيداعه في قائمة المراجعة |
| البيانات | `schema/schema.sql`, `schema/seed.sql`, `data/*.json` | المخطط والبيانات الأولية الموثقة |
| الأدوات | `scripts/build_seed.py`, `scripts/make_admin.mjs`, `scripts/embed_logo.py` | توليد seed، إنشاء حساب إداري، تضمين الشعار |

## 3.1) استبانة السكان | Population survey
- `/survey` استمارة عامة (جوال أولاً): بيانات الأسرة + فرد لكل شخص (اسم، عمر، تعليم، عمل، مرحلة دراسية، مدرسة، ملاحظة صحية).
- البيانات الشخصية **لا تظهر للعامة**: تُقرأ في `/admin/survey` فقط، ويعتمدها محرر.
- `/population` ينشر إحصاءات مُجمَّعة (أسر/أفراد/فئات عمرية/تعليم/أعمال) من المعتمد فقط، بلا أسماء.
- كل اعتماد أو رفض يُسجَّل في `audit`.

## 4) قواعد التحرير | Editorial rules (built into the code)

- كل سجل يحمل `verification`: `high` / `medium` / `needs_check` ويُعرض في الواجهة كشارة.
- كل مادة تُعرض مع مصادرها من جدول `sources`، وتُطبع تحتها.
- لا أخبار بلا مصدر ورابط؛ الأخبار المجمّعة تبقى `pending` حتى يعتمدها محرر.
- لا صور مولّدة بالذكاء الاصطناعي تُعرض كصور حقيقية؛ والصور تُربط إلى ناشرها لا تُنسخ.
- الصفحات التي تنقصها بيانات تقول ذلك صراحةً، ولا تُملأ بالتخمين.

## 5) الترخيص | License

الشيفرة: MIT (`LICENSE`). المحتوى التحريري والأرشيفي: حقوق أصحابه، منسوبة مع كل مادة.
