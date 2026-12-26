/**
 * Look for news that moves the needle on the Cool Coalition website and suggest it for Cool News.
 *
 * 1. Country launched or adopted a National Cooling Action Plan, but the dashboard table `ncap` does not say
 *    "adopted": suggests the news and the update of the table.
 * 2. Other decisions (plans, money, standards) that concern a partner, donor, focus country or key stakeholder.
 * The rules and names are in src/lib/data/news-lens.js. A person approves everything on /dashboard/news/review.
 *
 * Usage:
 *   node scripts/check_cooling_news.mjs                                  # report only, changes nothing
 *   SUPABASE_SERVICE_KEY=... node scripts/check_cooling_news.mjs --queue # put the finds into the approval queue
 */
import { readFileSync } from 'fs';
import { audiencesOf, AUDIENCES, isDecision, triggerFor } from '../src/lib/data/news-lens.js';

const SITE = 'https://coolcoalition.org';
const SUPABASE_URL = 'https://hcpmdkkavtadgugrqohl.supabase.co';
const QUEUE = process.argv.includes('--queue');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || null;
const envKey = () => {
  try { return readFileSync(new URL('../.env', import.meta.url), 'utf-8').match(/^PUBLIC_SUPABASE_ANON_KEY=["']?([^"'\r\n]+)/m)?.[1] ?? null; } catch { return null; }
};
const KEY = SERVICE_KEY || envKey();
if (!KEY || (QUEUE && !SERVICE_KEY)) {
  console.error('Error: no Supabase key (reading: PUBLIC_SUPABASE_ANON_KEY in .env; --queue: SUPABASE_SERVICE_KEY)');
  process.exit(1);
}
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

const plain = (html) => html
  .replace(/<(script|style|nav|footer)[\s\S]*?<\/\1>/g, ' ').replace(/<\/(p|h\d|li|div)>/g, '. ').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;/g, '’').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

async function get(url, options) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000), ...options });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res;
}
const table = async (path) => (await get(`${SUPABASE_URL}/rest/v1/${path}`, { headers })).json();

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
// The list shows month and day only; a date in the future belongs to last year
function isoDate(month, day, today = new Date()) {
  const m = MONTHS.indexOf(month);
  if (m < 0) return null;
  const inYear = (y) => `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const y = today.getUTCFullYear();
  return inYear(y) > today.toISOString().slice(0, 10) ? inYear(y - 1) : inYear(y);
}

const list = await (await get(`${SITE}/news`)).text();
const cards = [...list.matchAll(/<article[\s\S]*?<\/article>/g)].map(([a]) => ({
  path: a.match(/href="(\/news\/[^"]+)"/)?.[1],
  title: plain(a.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] ?? ''),
  date: isoDate(a.match(/class="month">\s*(\w+)/)?.[1], a.match(/class="day">\s*(\d+)/)?.[1]),
})).filter((c) => c.path && c.title);
if (cards.length < 5) throw new Error(`only ${cards.length} news items found: has the page layout changed?`);

const [countries, plans] = await Promise.all([
  table('countries?select=country_code,country_name&limit=1000'),
  table('ncap?select=country_code,plan_status&limit=1000'),
]);
const status = new Map(plans.map((p) => [p.country_code, p.plan_status]));
const LAUNCH = /\b(launched|launches|adopted|adopts|approved|approves|published|unveiled|endorsed)\b/i;
const NCAP = /National Cooling (Action )?Plan(?! Methodology)|\bNCAP\b(?! Methodology)/i;

const finds = [];
for (const c of cards) {
  const url = SITE + c.path;
  const html = await (await get(url)).text();
  const intro = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const body = plain(html);
  const base = { source_label: 'Cool Coalition', source_url: url, event_date: c.date, summary: null };

  for (const s of body.split(/(?<=[.!?])\s+/).filter((x) => LAUNCH.test(x) && NCAP.test(x) && !/\b(will|expected to|process)\b/i.test(x))) {
    for (const k of countries) {
      // The country must be the one that acts: "Morocco (officially) launched its National Cooling Action Plan"
      if (!new RegExp(`${k.country_name}(?: has)?(?: \\w+ly)? ${LAUNCH.source}`, 'i').test(s) || status.get(k.country_code) === 'adopted') continue;
      if (finds.some((f) => f.dedupe_key === `ncap:${k.country_code}`)) continue;
      finds.push({ ...base, dedupe_key: `ncap:${k.country_code}`, category: 'ncap', headline: `${k.country_name} launches its National Cooling Action Plan`,
        score: 9, confidence: 80, score_reason: `${k.country_name} moves from planning to a national cooling plan.`,
        site_update: `Set ${k.country_name} to "adopted" in the list of National Cooling Action Plans, with year, document and source. The table says "${status.get(k.country_code) ?? 'no entry'}" today.` });
    }
  }

  const text = `${c.title}. ${plain(intro)}`;
  const who = audiencesOf(text).map((a) => AUDIENCES.find((x) => x.key === a).label.toLowerCase());
  if (isDecision(c.title) && who.length && !finds.some((f) => f.source_url === url)) {
    const t = triggerFor(text);
    finds.push({ ...base, dedupe_key: url, category: 'news', headline: c.title, score: 7, confidence: 60,
      score_reason: `Reports a decision or a plan and concerns: ${who.join(', ')}.`,
      site_update: t ? `Check whether this changes the ${t.page} page, and update it if it does.` : null });
  }
}

console.log(`Cool Coalition: ${cards.length} news items read, ${finds.length} suggested.`);
for (const f of finds) console.log(`\n[${f.category}] ${f.event_date}  ${f.headline}\n  Why: ${f.score_reason}\n  Update: ${f.site_update ?? 'none'}\n  ${f.source_url}`);

if (QUEUE && finds.length) {
  await get(`${SUPABASE_URL}/rest/v1/news_candidates?on_conflict=dedupe_key`, {
    method: 'POST', headers: { ...headers, Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(finds),
  });
  console.log(`\nPut ${finds.length} suggestion(s) into the approval queue (known ones are skipped).`);
}
