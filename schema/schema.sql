-- ============================================================================
--  منتدى حرير الثقافي التنموي — مخطط قاعدة البيانات (Cloudflare D1 / SQLite)
--  Harir Cultural & Development Forum — database schema
--  The whole schema is plain SQLite: export it, move it to any host.
--  verification values: 'high' (موثّق) | 'medium' (متوسط) | 'needs_check' (قيد التحقق)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ---------- users, sessions, audit -----------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'researcher'
                CHECK (role IN ('admin','editor','researcher')),
  pass_hash     TEXT NOT NULL,
  pass_salt     TEXT NOT NULL,
  pass_iter     INTEGER NOT NULL DEFAULT 150000,
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  user_agent TEXT
);

CREATE TABLE IF NOT EXISTS audit (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ts         TEXT NOT NULL,
  user_id    INTEGER,
  user_email TEXT,
  action     TEXT NOT NULL,          -- create | update | delete | approve | reject | login | logout | export
  tbl        TEXT,
  row_id     TEXT,
  summary    TEXT,
  ip         TEXT
);
CREATE INDEX IF NOT EXISTS idx_audit_ts ON audit(ts DESC);

-- ---------- places ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS villages (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT NOT NULL UNIQUE,
  name_ar       TEXT NOT NULL,
  name_en       TEXT,
  center_ar     TEXT,                -- مركز إداري/قروي تتبع له
  lat           REAL, lon REAL,
  coord_note    TEXT,                -- مصدر الإحداثيات أو سبب غيابها
  population    INTEGER, population_year INTEGER, population_source TEXT,
  summary_ar    TEXT, summary_en TEXT,
  services_ar   TEXT,                -- مياه، كهرباء، طرق، اتصالات
  verification  TEXT NOT NULL DEFAULT 'needs_check',
  sources_json  TEXT NOT NULL DEFAULT '[]',
  archived      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS landmarks (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT NOT NULL UNIQUE,
  name_ar       TEXT NOT NULL, name_en TEXT,
  type          TEXT,                -- مسجد | حصن | قلعة | مقبرة | نقش | بئر | سد | موقع أثري
  village_slug  TEXT,
  description_ar TEXT, description_en TEXT,
  built_text    TEXT,                -- تاريخ البناء كما ورد في المصدر (نصّاً، لا تخميناً)
  condition_ar  TEXT,                -- الحالة الراهنة
  lat REAL, lon REAL,
  verification  TEXT NOT NULL DEFAULT 'needs_check',
  sources_json  TEXT NOT NULL DEFAULT '[]',
  archived      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS figures (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT NOT NULL UNIQUE,
  name_ar       TEXT NOT NULL, name_en TEXT,
  kind          TEXT,                -- عالم | قاضٍ | أديب | شاعر | باحث | اجتماعي | مناضل | إداري | تنموي | نسائي
  village_slug  TEXT, birth_year TEXT, death_year TEXT,
  bio_ar        TEXT, bio_en TEXT,
  roles_ar      TEXT, works_ar TEXT,
  photo_url     TEXT, photo_credit TEXT,
  verification  TEXT NOT NULL DEFAULT 'needs_check',
  sources_json  TEXT NOT NULL DEFAULT '[]',
  archived      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS poets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL, name_en TEXT,
  village_slug TEXT, style TEXT,       -- شعبي | حميني | فصيح
  bio_ar TEXT, verification TEXT NOT NULL DEFAULT 'needs_check',
  sources_json TEXT NOT NULL DEFAULT '[]',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS poems (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  poet_slug TEXT NOT NULL,
  title_ar TEXT, text_ar TEXT NOT NULL, meter TEXT,
  source TEXT, rights_note TEXT, verification TEXT NOT NULL DEFAULT 'needs_check',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schools (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar TEXT NOT NULL, name_en TEXT,
  village_slug TEXT, stage TEXT,          -- أساسي | ثانوي | مشترك
  ownership TEXT,                          -- حكومية | أهلية
  students INTEGER, teachers INTEGER,
  building_status TEXT, photo_url TEXT,
  source TEXT, verification TEXT NOT NULL DEFAULT 'needs_check',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS facilities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar TEXT NOT NULL, type TEXT,        -- مركز صحي | وحدة صحية | مستوصف | مبادرة طبية
  village_slug TEXT, services_ar TEXT, hours TEXT, staff_ar TEXT,
  status TEXT,                             -- يعمل | يعمل جزئياً | متوقف | غير محدد
  supporting_org TEXT, source TEXT,
  verification TEXT NOT NULL DEFAULT 'needs_check',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar TEXT NOT NULL, sector TEXT,       -- مياه | تعليم | صحة | طرق | كهرباء | زراعة | إغاثة | تمكين
  area_slug TEXT, funder TEXT, implementer TEXT, year TEXT,
  cost TEXT, beneficiaries TEXT,
  status TEXT NOT NULL DEFAULT 'planned',   -- planned | ongoing | done | stalled
  source TEXT, verification TEXT NOT NULL DEFAULT 'needs_check',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

-- ---------- news, aggregation ----------------------------------------------
CREATE TABLE IF NOT EXISTS news (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_ar TEXT NOT NULL, title_en TEXT,
  summary_ar TEXT, category TEXT,
  source_name TEXT, source_url TEXT,
  published_at TEXT, image_url TEXT, image_credit TEXT,
  status TEXT NOT NULL DEFAULT 'pending',  -- pending | approved | rejected
  verification TEXT NOT NULL DEFAULT 'needs_check',
  editor_note TEXT,
  reviewed_by TEXT, reviewed_at TEXT,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_news_status ON news(status, published_at DESC);

CREATE TABLE IF NOT EXISTS feeds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, url TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL DEFAULT 'rss',
  active INTEGER NOT NULL DEFAULT 1,
  last_fetch TEXT, last_status TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS feed_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  feed_id INTEGER, guid TEXT NOT NULL UNIQUE,
  title TEXT, link TEXT, published_at TEXT, snippet TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | approved | rejected | duplicate | sensitive
  fetched_at TEXT NOT NULL,
  reviewed_by TEXT, reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_feed_status ON feed_items(status, published_at DESC);

-- ---------- forum, timeline, library, archive ------------------------------
CREATE TABLE IF NOT EXISTS forum_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar TEXT NOT NULL, role_ar TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT 'board',     -- board | oversight | prep | founders
  source TEXT, verification TEXT NOT NULL DEFAULT 'needs_check',
  sort INTEGER NOT NULL DEFAULT 100,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS timeline (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date_text TEXT NOT NULL, year INTEGER,
  title_ar TEXT NOT NULL, body_ar TEXT,
  source TEXT, verification TEXT NOT NULL DEFAULT 'needs_check',
  sort INTEGER NOT NULL DEFAULT 100,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title_ar TEXT NOT NULL, kind TEXT, year TEXT, author TEXT,
  source_name TEXT, url TEXT, notes_ar TEXT,
  verification TEXT NOT NULL DEFAULT 'needs_check',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title_ar TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'image', -- image | video | audio
  date_text TEXT, village_slug TEXT,
  source_name TEXT, url TEXT, credit TEXT, rights_note TEXT,
  verification TEXT NOT NULL DEFAULT 'needs_check',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE,
  title TEXT NOT NULL, author TEXT, year TEXT, publisher TEXT,
  url TEXT, accessed_at TEXT, note TEXT,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_ar TEXT NOT NULL, title_en TEXT,
  body_ar TEXT, body_en TEXT,
  verification TEXT NOT NULL DEFAULT 'needs_check',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT, contact TEXT, message TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'contribution', -- contribution | correction | comment
  status TEXT NOT NULL DEFAULT 'new',        -- new | read | archived
  ip TEXT, created_at TEXT NOT NULL
);

-- ---------- population survey (استبانة السكان) ---------------------------
-- Person-level data stays private: it is readable only in the admin panel.
-- The public site shows aggregates of approved households, never names.
CREATE TABLE IF NOT EXISTS survey_households (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT NOT NULL UNIQUE,        -- public reference code
  village_slug  TEXT,
  village_text  TEXT,                        -- as typed by the submitter
  head_name     TEXT NOT NULL,
  contact       TEXT,                        -- private: never shown publicly
  members_count INTEGER,
  address_note  TEXT,
  submitted_at  TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'new', -- new | approved | rejected
  reviewed_by   TEXT, reviewed_at TEXT, editor_note TEXT,
  ip_hash       TEXT
);
CREATE TABLE IF NOT EXISTS survey_persons (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  household_id  INTEGER NOT NULL REFERENCES survey_households(id) ON DELETE CASCADE,
  name          TEXT,
  relation      TEXT,
  sex           TEXT,
  age           INTEGER,
  education     TEXT,
  occupation    TEXT,
  school_stage  TEXT,
  school_name   TEXT,
  health_note   TEXT,
  notes         TEXT
);
CREATE INDEX IF NOT EXISTS idx_survey_status ON survey_households(status, submitted_at DESC);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY, value TEXT
);

-- ---------- views used by the public site ----------------------------------
CREATE VIEW IF NOT EXISTS v_news_public AS
  SELECT * FROM news WHERE status = 'approved' AND archived = 0;
