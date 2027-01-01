export const CSS = `
:root{
  --blue-900:#06385b; --blue-700:#14568c; --blue-500:#2f6ba0; --blue-100:#e7eef6;
  --green-700:#1d6b34; --green-600:#2e7d45; --green-500:#398648; --green-100:#e8f2e9;
  --cream:#faf5d7; --cream-2:#fdfbf2; --ink:#14263a; --ink-2:#3c556e; --line:#dde5ec;
  --amber:#a8700b; --amber-bg:#fdf3dd; --grey:#6b7b8c; --grey-bg:#eef1f4;
  --radius:14px; --shadow:0 2px 10px rgba(6,56,91,.07); --shadow-lg:0 12px 30px rgba(6,56,91,.12);
  --wrap:1180px;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:"Tajawal","Cairo","Segoe UI",system-ui,sans-serif;background:var(--cream-2);color:var(--ink);line-height:1.75;font-size:17px}
a{color:var(--blue-700);text-decoration:none}
a:hover{text-decoration:underline}
img{max-width:100%;height:auto;display:block}
h1,h2,h3,h4{line-height:1.35;margin:0 0 .5em;font-weight:800;letter-spacing:0}
h1{font-size:2rem}h2{font-size:1.5rem}h3{font-size:1.15rem}
p{margin:0 0 1em}
.wrap{max-width:var(--wrap);margin:0 auto;padding:0 18px}
.skip{position:absolute;inset-inline-start:-9999px}
.skip:focus{inset-inline-start:8px;top:8px;background:#fff;padding:8px;z-index:99}
/* header */
.top{background:linear-gradient(180deg,#fff 0%,#fff 60%,rgba(255,255,255,.92) 100%);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:40;box-shadow:var(--shadow)}
.top .bar{display:flex;align-items:center;gap:14px;padding:10px 18px;max-width:var(--wrap);margin:0 auto}
.brand{display:flex;align-items:center;gap:12px;min-width:0}
.brand img{width:58px;height:58px;border-radius:50%;border:2px solid var(--blue-100);object-fit:cover;background:#fff}
.brand .t{min-width:0}
.brand strong{display:block;font-size:1.12rem;color:var(--blue-900);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.brand span{display:block;font-size:.72rem;color:var(--grey);letter-spacing:.02em}
.brand .en{font-family:"Segoe UI",system-ui,sans-serif;direction:ltr;text-align:right}
.top .spacer{flex:1}
.lang{font-size:.85rem;border:1px solid var(--line);border-radius:999px;padding:4px 12px;color:var(--blue-700);white-space:nowrap}
nav.main{border-top:1px solid var(--line);background:#fff}
nav.main ul{display:flex;gap:2px;list-style:none;margin:0;padding:0 18px;max-width:var(--wrap);margin:0 auto;overflow-x:auto;scrollbar-width:none}
nav.main ul::-webkit-scrollbar{display:none}
nav.main li{flex:0 0 auto}
nav.main a{display:block;padding:10px 11px;font-size:.92rem;color:var(--ink-2);font-weight:600;white-space:nowrap;border-bottom:2px solid transparent}
nav.main a:hover{color:var(--blue-700);background:var(--blue-100);text-decoration:none}
nav.main a.on{color:var(--blue-900);border-bottom-color:var(--green-500)}
/* hero */
.hero{background:var(--blue-900);color:#fff;position:relative;overflow:hidden}
.hero .art{position:absolute;inset:0;opacity:.5}
.hero .inner{position:relative;display:grid;grid-template-columns:1.35fr .65fr;gap:26px;align-items:center;padding:44px 18px 40px;max-width:var(--wrap);margin:0 auto}
.hero h1{font-size:2.15rem;margin-bottom:.35em;color:#fff}
.hero p{color:#d9e6f2;font-size:1.02rem;max-width:56ch}
.hero .logo-side{text-align:center}
.hero .logo-side img{width:170px;height:170px;margin:0 auto;border-radius:50%;border:4px solid rgba(255,255,255,.65);background:#fff}
.hero .cta{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
.btn{display:inline-block;background:var(--green-600);color:#fff;padding:11px 20px;border-radius:10px;font-weight:700;border:0;cursor:pointer;font-size:1rem;font-family:inherit}
.btn:hover{background:var(--green-700);text-decoration:none;color:#fff}
.btn.alt{background:transparent;border:1.5px solid rgba(255,255,255,.7)}
.btn.alt:hover{background:rgba(255,255,255,.14)}
.btn.blue{background:var(--blue-700)}
.btn.blue:hover{background:var(--blue-900)}
.btn.small{padding:6px 12px;font-size:.85rem}
.btn.danger{background:#9c2f2f}
.searchbar{display:flex;gap:8px;margin-top:18px;max-width:520px}
.searchbar input{flex:1;padding:11px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.95);font-family:inherit;font-size:1rem}
/* sections */
main{padding:0 0 60px}
section.block{padding:38px 0 8px}
.sec-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:16px;border-bottom:2px solid var(--blue-100);padding-bottom:8px}
.sec-head h2{margin:0;color:var(--blue-900)}
.sec-head a{font-size:.9rem;font-weight:700;white-space:nowrap}
.grid{display:grid;gap:16px}
.g3{grid-template-columns:repeat(3,1fr)}
.g4{grid-template-columns:repeat(4,1fr)}
.g2{grid-template-columns:repeat(2,1fr)}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:16px;box-shadow:var(--shadow);display:flex;flex-direction:column}
.card h3{margin:.2em 0 .4em;color:var(--blue-900);font-size:1.05rem}
.card p{font-size:.94rem;color:var(--ink-2);margin-bottom:.6em}
.card .meta{font-size:.78rem;color:var(--grey);margin-top:auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.card img.thumb{width:100%;height:150px;object-fit:cover;border-radius:10px;margin-bottom:10px;background:var(--grey-bg)}
.stat{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:14px;text-align:center}
.stat b{display:block;font-size:1.7rem;color:var(--blue-700)}
.stat span{font-size:.82rem;color:var(--grey)}
.badge{display:inline-block;font-size:.72rem;padding:2px 9px;border-radius:999px;font-weight:700;border:1px solid transparent;white-space:nowrap}
.badge.high{background:var(--green-100);color:var(--green-700);border-color:#bfdcc4}
.badge.medium{background:var(--amber-bg);color:var(--amber);border-color:#f0dcae}
.badge.needs_check{background:var(--grey-bg);color:var(--grey);border-color:#d7dde3}
.chip{display:inline-block;font-size:.75rem;padding:2px 9px;border-radius:999px;background:var(--blue-100);color:var(--blue-700);font-weight:600}
.notice{background:var(--amber-bg);border:1px solid #f0dcae;color:#6b4a06;border-radius:var(--radius);padding:14px 16px;margin:16px 0;font-size:.94rem}
.notice.blue{background:var(--blue-100);border-color:#c9dcee;color:var(--blue-900)}
.notice.green{background:var(--green-100);border-color:#bfdcc4;color:var(--green-700)}
/* article */
.article{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:26px;box-shadow:var(--shadow)}
.article h1{margin-bottom:.2em}
.article .lead{font-size:1.05rem;color:var(--ink-2)}
.article .body p{white-space:pre-wrap}
.article .facts{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:18px 0;background:var(--cream);border:1px solid #eee2b8;border-radius:12px;padding:14px}
.facts div{font-size:.9rem}
.facts dt{color:var(--grey);font-size:.78rem}
.facts dd{margin:0;font-weight:600}
.crumbs{font-size:.82rem;color:var(--grey);margin:14px 0 10px}
.src-list{list-style:none;padding:0;margin:0}
.src-list li{border-top:1px dashed var(--line);padding:10px 0;font-size:.9rem}
.src-list li:first-child{border-top:0}
table.data{width:100%;border-collapse:collapse;background:#fff;font-size:.92rem;border:1px solid var(--line);border-radius:12px;overflow:hidden}
table.data th,table.data td{padding:10px 12px;text-align:right;border-bottom:1px solid var(--line);vertical-align:top}
table.data th{background:var(--blue-100);color:var(--blue-900);font-size:.82rem;font-weight:700}
table.data tr:last-child td{border-bottom:0}
.tags{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
/* map */
#map{height:460px;border-radius:var(--radius);border:1px solid var(--line);background:#eaf0f4}
/* footer */
footer{background:var(--blue-900);color:#cfe0ee;padding:36px 0 24px;margin-top:30px}
footer .cols{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:24px}
footer h4{color:#fff;font-size:1rem;margin-bottom:.6em}
footer a{color:#cfe0ee}
footer ul{list-style:none;padding:0;margin:0;font-size:.9rem;line-height:2}
footer .bottom{border-top:1px solid rgba(255,255,255,.15);margin-top:22px;padding-top:14px;font-size:.8rem;color:#9fbcd4;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
/* admin */
.admin{max-width:1180px;margin:0 auto;padding:20px 18px 60px}
.admin h1{color:var(--blue-900);font-size:1.5rem}
.admin .panel{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:18px;margin-bottom:18px;box-shadow:var(--shadow)}
.admin label{display:block;font-size:.85rem;font-weight:700;color:var(--ink-2);margin:10px 0 4px}
.admin input[type=text],.admin input[type=email],.admin input[type=password],.admin input[type=number],.admin select,.admin textarea{width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:9px;font-family:inherit;font-size:.95rem;background:#fff}
.admin textarea{min-height:120px;resize:vertical}
.admin textarea.tall{min-height:260px}
.admin .row{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.admin table{width:100%;border-collapse:collapse;font-size:.88rem}
.admin table th,.admin table td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:right}
.admin table th{background:var(--blue-100);color:var(--blue-900)}
.admin .toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.pill{font-size:.72rem;padding:2px 8px;border-radius:999px;background:var(--grey-bg);color:var(--grey);font-weight:700}
.pill.ok{background:var(--green-100);color:var(--green-700)}
.pill.pend{background:var(--amber-bg);color:var(--amber)}
.pill.bad{background:#fbe6e6;color:#9c2f2f}
.login{max-width:420px;margin:60px auto;background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:26px;box-shadow:var(--shadow-lg)}
.err{background:#fbe6e6;color:#7d1f1f;border:1px solid #f0c4c4;padding:10px 12px;border-radius:9px;font-size:.9rem;margin:10px 0}
.ok{background:var(--green-100);color:var(--green-700);border:1px solid #bfdcc4;padding:10px 12px;border-radius:9px;font-size:.9rem;margin:10px 0}
/* english mode */
body.en{direction:ltr}
body.en .brand .en{text-align:left}
body.en table.data th,body.en table.data td,body.en .admin table th,body.en .admin table td{text-align:left}
@media(max-width:900px){
  .hero .inner{grid-template-columns:1fr;padding:30px 18px}
  .hero .logo-side{order:-1}
  .hero .logo-side img{width:120px;height:120px}
  .hero h1{font-size:1.6rem}
  .g3,.g4{grid-template-columns:repeat(2,1fr)}
  footer .cols{grid-template-columns:1fr}
  .article{padding:18px}
  .article .facts{grid-template-columns:1fr}
  .admin .row{grid-template-columns:1fr}
}
@media(max-width:560px){
  body{font-size:16px}
  .g3,.g4,.g2{grid-template-columns:1fr}
  .brand strong{font-size:1rem;white-space:normal}
  .brand img{width:46px;height:46px}
  table.data{font-size:.82rem}
}
`;
