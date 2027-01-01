// News aggregation: reads public RSS feeds, keeps only items that mention Jabal
// Harir or its district, and stores them as PENDING for an editor to review.
// Nothing is ever published automatically.
import { nowISO, sha256hex } from './lib.js';

const RELEVANT = /حرير|الحصين|حَرير|Harir|Al-?Husayn/i;

const stripTags = (s) => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ').trim();

function pick(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? stripTags(m[1]) : '';
}
function pickLink(block) {
  const direct = pick(block, 'link');
  if (direct && /^https?:/.test(direct)) return direct;
  const href = block.match(/<link[^>]*href="([^"]+)"/i);
  if (href) return href[1];
  const guid = pick(block, 'guid');
  return /^https?:/.test(guid) ? guid : '';
}

export function parseFeed(xml) {
  const items = [];
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || xml.match(/<entry[\s\S]*?<\/entry>/gi) || [];
  for (const b of blocks) {
    const title = pick(b, 'title');
    const link = pickLink(b);
    const date = pick(b, 'pubDate') || pick(b, 'published') || pick(b, 'updated') || '';
    const desc = pick(b, 'description') || pick(b, 'summary') || pick(b, 'content') || '';
    if (!title) continue;
    let iso = '';
    const d = date ? new Date(date) : null;
    if (d && !isNaN(d)) iso = d.toISOString();
    items.push({ title: title.slice(0, 300), link, published_at: iso, snippet: desc.slice(0, 500) });
  }
  return items;
}

export async function runAggregation(env) {
  const db = env.DB;
  const feeds = (await db.prepare('SELECT * FROM feeds WHERE active=1').all()).results || [];
  const report = { feeds: 0, found: 0, added: 0, errors: [] };
  for (const f of feeds) {
    report.feeds++;
    try {
      const res = await fetch(f.url, {
        headers: { 'user-agent': 'HarirForumBot/1.0 (+https://harir-forum.blstwsyl.workers.dev; news aggregation for a cultural archive)', accept: 'application/rss+xml, application/xml, text/xml, */*' },
        cf: { cacheTtl: 600 },
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const xml = await res.text();
      const items = parseFeed(xml).filter(i => RELEVANT.test(i.title + ' ' + i.snippet));
      report.found += items.length;
      for (const it of items) {
        const guid = await sha256hex((it.link || it.title) + '|' + (it.published_at || ''));
        const r = await db.prepare(`INSERT OR IGNORE INTO feed_items (feed_id,guid,title,link,published_at,snippet,status,fetched_at)
          VALUES (?,?,?,?,?,?,?,?)`).bind(f.id, guid, it.title, it.link, it.published_at, it.snippet, 'pending', nowISO()).run();
        if (r.meta && r.meta.changes) report.added++;
      }
      await db.prepare('UPDATE feeds SET last_fetch=?, last_status=? WHERE id=?')
        .bind(nowISO(), `ok · ${items.length}`, f.id).run();
    } catch (e) {
      report.errors.push(`${f.name}: ${e.message}`);
      await db.prepare('UPDATE feeds SET last_fetch=?, last_status=? WHERE id=?')
        .bind(nowISO(), 'error: ' + String(e.message).slice(0, 120), f.id).run();
    }
  }
  return report;
}
