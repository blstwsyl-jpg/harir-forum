import { esc, verifBadge, fmtDate, SECTIONS } from './lib.js';
import { CSS } from './styles.js';
import { LOGO_DATA_URI } from './logo.js';

export const SITE = {
  ar: 'منتدى حرير الثقافي التنموي',
  en: 'Harir Cultural & Development Forum',
  short: { ar: 'منتدى حرير', en: 'Harir Forum' },
  tagline: {
    ar: 'المرجع الرقمي لجبل حرير: تاريخه وقراه وشخصياته وتراثه وأخباره',
    en: 'The digital reference for Jabal Harir: its history, villages, people, heritage and news',
  },
  place: { ar: 'جبل حرير — مديرية الحصين — محافظة الضالع — اليمن', en: 'Jabal Harir — Al-Husayn District — Al-Dhale’ Governorate — Yemen' },
};

const NAV = {
  ar: [
    ['/', 'الرئيسية', 'home'],
    ['/forum', 'المنتدى', 'forum'],
    ['/history', 'التاريخ', 'history'],
    ['/villages', 'القرى', 'villages'],
    ['/landmarks', 'الآثار والمعالم', 'landmarks'],
    ['/figures', 'الشخصيات', 'figures'],
    ['/poets', 'الشعر والأدب', 'poets'],
    ['/news', 'الأخبار', 'news'],
    ['/schools', 'التعليم', 'schools'],
    ['/health', 'الصحة', 'health'],
    ['/projects', 'المشاريع', 'projects'],
    ['/map', 'الخريطة', 'map'],
    ['/library', 'المكتبة', 'library'],
    ['/archive', 'الأرشيف', 'archive'],
    ['/sources', 'المصادر', 'sources'],
    ['/survey', 'الاستبانة', 'survey'],
    ['/population', 'السكان', 'population'],
    ['/contribute', 'شارك', 'contribute'],
  ],
  en: [
    ['/en', 'Home', 'home'],
    ['/en/forum', 'Forum', 'forum'],
    ['/en/history', 'History', 'history'],
    ['/en/villages', 'Villages', 'villages'],
    ['/en/landmarks', 'Heritage', 'landmarks'],
    ['/en/figures', 'People', 'figures'],
    ['/en/poets', 'Poetry', 'poets'],
    ['/en/news', 'News', 'news'],
    ['/en/schools', 'Education', 'schools'],
    ['/en/health', 'Health', 'health'],
    ['/en/projects', 'Development', 'projects'],
    ['/en/map', 'Map', 'map'],
    ['/en/library', 'Library', 'library'],
    ['/en/archive', 'Archive', 'archive'],
    ['/en/sources', 'Sources', 'sources'],
    ['/en/contribute', 'Contribute', 'contribute'],
  ],
};

export function mountainArt() {
  // An illustration, not a photograph. Labelled as such wherever it appears.
  return `<svg class="art" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0a4468"/><stop offset="1" stop-color="#0e5a80"/></linearGradient>
    <linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d6b34"/><stop offset="1" stop-color="#0f4522"/></linearGradient>
    <linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e7d45"/><stop offset="1" stop-color="#17572b"/></linearGradient>
  </defs>
  <rect width="1200" height="400" fill="url(#sky)"/>
  <circle cx="980" cy="90" r="46" fill="#faf5d7" opacity=".22"/>
  <path d="M0 320 L150 190 L250 250 L360 150 L470 240 L560 200 L700 300 L800 210 L900 270 L1010 180 L1120 250 L1200 210 L1200 400 L0 400 Z" fill="url(#m1)" opacity=".85"/>
  <path d="M0 360 L120 280 L230 320 L340 250 L450 310 L580 270 L690 340 L820 280 L930 330 L1060 260 L1200 320 L1200 400 L0 400 Z" fill="url(#m2)"/>
  <g opacity=".5" fill="#faf5d7"><rect x="120" y="330" width="8" height="16"/><rect x="132" y="322" width="8" height="24"/><rect x="144" y="334" width="8" height="12"/><rect x="820" y="316" width="8" height="14"/><rect x="832" y="308" width="8" height="22"/></g>
  </svg>`;
}

export function layout({ lang = 'ar', active = '', title, description = '', body, user = null, path = '/' }) {
  const L = lang === 'en' ? 'en' : 'ar';
  const dir = L === 'en' ? 'ltr' : 'rtl';
  const site = SITE[L];
  const fullTitle = title ? `${title} | ${site}` : `${site} — ${SITE.tagline[L]}`;
  const other = L === 'en' ? (path.replace(/^\/en/, '') || '/') : ('/en' + (path === '/' ? '' : path));
  const nav = NAV[L].map(([href, label, key]) =>
    `<li><a class="${key === active ? 'on' : ''}" href="${href}"${key === active ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`).join('');
  return `<!doctype html>
<html lang="${L}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || SITE.tagline[L])}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description || SITE.tagline[L])}">
<meta property="og:type" content="website">
<meta property="og:image" content="/logo.jpg">
<meta name="theme-color" content="#06385b">
<link rel="icon" href="/logo.jpg" type="image/jpeg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
<link rel="alternate" hreflang="${L === 'ar' ? 'en' : 'ar'}" href="${esc(other)}">
<style>${CSS}</style>
</head>
<body class="${L === 'en' ? 'en' : ''}">
<a class="skip" href="#main">${L === 'en' ? 'Skip to content' : 'تجاوز إلى المحتوى'}</a>
<header class="top">
  <div class="bar">
    <a class="brand" href="${L === 'en' ? '/en' : '/'}">
      <img src="/logo.jpg" alt="${L === 'en' ? 'Forum logo' : 'شعار المنتدى'}" width="58" height="58">
      <span class="t">
        <strong>${esc(site)}</strong>
        <span class="en">${esc(L === 'ar' ? SITE.en : SITE.ar)}</span>
      </span>
    </a>
    <span class="spacer"></span>
    ${user ? `<a class="lang" href="/admin">${L === 'en' ? 'Admin' : 'لوحة التحكم'}</a>` : ''}
    <a class="lang" href="${esc(other)}">${L === 'en' ? 'العربية' : 'English'}</a>
  </div>
  <nav class="main" aria-label="${L === 'en' ? 'Main navigation' : 'التنقل الرئيسي'}"><ul>${nav}</ul></nav>
</header>
<main id="main">${body}</main>
<footer>
  <div class="wrap">
    <div class="cols">
      <div>
        <h4>${esc(site)}</h4>
        <p style="font-size:.9rem">${esc(SITE.tagline[L])}</p>
        <p style="font-size:.85rem">${esc(SITE.place[L])}</p>
      </div>
      <div>
        <h4>${L === 'en' ? 'Sections' : 'أقسام الموقع'}</h4>
        <ul>${SECTIONS.slice(0, 6).map(s => `<li><a href="${L === 'en' ? '/en' : ''}/${s.key === 'health' ? 'health' : s.key}">${esc(L === 'en' ? s.en : s.ar)}</a></li>`).join('')}</ul>
      </div>
      <div>
        <h4>${L === 'en' ? 'Project' : 'المشروع'}</h4>
        <ul>
          <li><a href="${L === 'en' ? '/en' : ''}/sources">${L === 'en' ? 'Sources & verification' : 'المصادر وحالة التوثيق'}</a></li>
          <li><a href="${L === 'en' ? '/en' : ''}/contribute">${L === 'en' ? 'Contribute or correct' : 'ساهم أو صحّح معلومة'}</a></li>
          <li><a href="/admin">${L === 'en' ? 'Editor login' : 'دخول المحررين'}</a></li>
          <li><a href="/sitemap.xml">Sitemap</a> · <a href="/rss.xml">RSS</a></li>
        </ul>
      </div>
    </div>
    <div class="bottom">
      <span>© ${new Date().getFullYear()} ${esc(site)} — ${L === 'en' ? 'content credited to its sources; code under MIT.' : 'المحتوى منسوب إلى مصادره، والشيفرة تحت رخصة MIT.'}</span>
      <span>${L === 'en' ? 'No fabricated data. Unverified items are marked.' : 'لا تُنشر معلومة دون مصدر، وما لم يُتحقق منه موسوم «قيد التحقق».'}</span>
    </div>
  </div>
</footer>
</body></html>`;
}

export const hero = ({ lang = 'ar', stats = [] }) => {
  const L = lang;
  return `<div class="hero">${mountainArt()}
  <div class="inner">
    <div>
      <h1>${esc(L === 'en' ? SITE.en : SITE.ar)}</h1>
      <p>${esc(SITE.tagline[L])}</p>
      <form class="searchbar" action="${L === 'en' ? '/en/search' : '/search'}" method="get" role="search">
        <input type="search" name="q" placeholder="${L === 'en' ? 'Search villages, landmarks, people, news…' : 'ابحث في القرى والمعالم والشخصيات والأخبار…'}" aria-label="${L === 'en' ? 'Search' : 'بحث'}">
        <button class="btn" type="submit">${L === 'en' ? 'Search' : 'بحث'}</button>
      </form>
      <div class="cta">
        <a class="btn alt" href="${L === 'en' ? '/en/forum' : '/forum'}">${L === 'en' ? 'About the forum' : 'عن المنتدى'}</a>
        <a class="btn alt" href="${L === 'en' ? '/en/map' : '/map'}">${L === 'en' ? 'Interactive map' : 'الخريطة التفاعلية'}</a>
      </div>
    </div>
    <div class="logo-side"><img src="/logo.jpg" alt="${L === 'en' ? 'Official forum logo' : 'الشعار الرسمي للمنتدى'}" width="170" height="170"></div>
  </div></div>
  <div class="wrap"><div class="grid g4" style="margin-top:-22px;position:relative;z-index:2">
    ${stats.map(s => `<div class="stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('')}
  </div></div>`;
};

export const secHead = (title, moreHref, moreLabel) =>
  `<div class="sec-head"><h2>${esc(title)}</h2>${moreHref ? `<a href="${moreHref}">${esc(moreLabel || 'الكل')} ←</a>` : ''}</div>`;

export const crumbs = (items) => `<div class="wrap"><div class="crumbs">${items.map(([href, label], i) =>
  (i ? ' / ' : '') + (href ? `<a href="${href}">${esc(label)}</a>` : esc(label))).join('')}</div></div>`;

export const notice = (text, kind = '') => `<div class="notice ${kind}">${text}</div>`;

export const srcBlock = (sources, lang = 'ar') => {
  if (!sources || !sources.length) return `<div class="notice">${lang === 'en'
    ? 'No published source is attached to this item yet. Treat it as under verification.'
    : 'لا يوجد مصدر منشور مرفق بهذه المادة بعد؛ تُعامل على أنها قيد التحقق.'}</div>`;
  return `<h3>${lang === 'en' ? 'Sources' : 'المصادر'}</h3><ul class="src-list">${sources.map(s => `<li>
    ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.title)}</a>` : `<strong>${esc(s.title)}</strong>`}
    ${s.author ? ` — ${esc(s.author)}` : ''}${s.year ? ` (${esc(s.year)})` : ''}
    ${s.note ? `<div style="color:#6b7b8c;font-size:.84rem">${esc(s.note)}</div>` : ''}</li>`).join('')}</ul>`;
};

export const factRow = (label, value) => (value ? `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>` : '');
export const vBadge = verifBadge;
export const d = fmtDate;
