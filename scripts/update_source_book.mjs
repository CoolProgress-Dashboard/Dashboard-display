// Copies the public source book into the website: src/lib/data/source-book.json
// Run after every rebuild of the source book:  node scripts/update_source_book.mjs <path to public.json>
// The repository is public. Only the fields below are copied, uses that are only planned are left out,
// and the script stops when a text looks internal.
import { readFileSync, writeFileSync } from 'node:fs';

const [, , from] = process.argv;
if (!from) throw new Error('Usage: node scripts/update_source_book.mjs <path to public.json>');
const book = JSON.parse(readFileSync(from, 'utf8'));

const FIELDS = ['id', 'name', 'publisher', 'url', 'relevance', 'authority', 'recency', 'openness', 'total', 'confidence', 'edition', 'update', 'last_checked', 'next_due'];
const pick = (s) => ({
  ...Object.fromEntries(FIELDS.map((f) => [f, s[f]])),
  ...(s.opened ? {} : { opened: false }),
  ...(s.collection ? { collection: s.collection } : {}),
  ...(s.used_for ? { used_for: s.used_for.filter((u) => !u.includes('(planned)')) } : {}),
  ...(s.closes_gap ? { closes_gap: s.closes_gap.replaceAll('the register', 'this source book') } : {}),
});
const out = {
  date: book.date,
  weights: book.weights_in_percent,
  categories: book.categories.map((c) => ({ name: c.name, known: c.in_the_register.map(pick), fresh: c.new_not_yet_used.map(pick) })),
};

const text = JSON.stringify(out, null, 1);
for (const bad of [/confidential/i, /restricted/i, /\b(in|of|from) the register\b/i, /, version \d/, /\/Users\/|\/private\//, /@/, /\u2014/, /\bmust\b/i])
  if (bad.test(text)) throw new Error(`Not copied. This text looks internal: ${text.match(new RegExp(`.{0,80}${bad.source}.{0,40}`, bad.flags))?.[0]}`);
for (const s of out.categories.flatMap((c) => [...c.known, ...c.fresh]))
  if (!/^https?:\/\//.test(s.url)) throw new Error(`Not copied. No web link: ${s.id}`);

writeFileSync(new URL('../src/lib/data/source-book.json', import.meta.url), text + '\n');
console.log(`${out.categories.flatMap((c) => c.known).length} sources and ${out.categories.flatMap((c) => c.fresh).length} new sources copied.`);
