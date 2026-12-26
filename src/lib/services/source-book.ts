// source-book.ts - search, rating text and update calendar for the page "Source Book"
export type Source = {
  id: string; name: string; publisher: string; url: string; relevance: number; authority: number; recency: number; openness: number;
  total: number; confidence: number; edition: string; update: string; last_checked: string; next_due: string; used_for?: string[]; closes_gap?: string;
  /** false: the automatic check could not open the link, a person still has to */ opened?: boolean; collection?: string;
};
type Category = { name: string; known: Source[]; fresh: Source[] };

/** Every word of the search is somewhere in the entry */
export function matches(s: Source, search: string): boolean {
  const text = [s.name, s.publisher, s.edition, s.closes_gap, ...(s.used_for ?? [])].join(' ').toLowerCase();
  return search.toLowerCase().split(/\s+/).every((word) => text.includes(word));
}

/** "2027-01-04" → "4 Jan 2027" */
export const plainDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const lastChecked = (s: Pick<Source, 'last_checked' | 'opened'>) => (s.opened === false ? 'Link not confirmed yet' : plainDate(s.last_checked));

const level = (v: number, words: [string, string, string, string]) => words[v >= 9 ? 0 : v >= 7 ? 1 : v >= 5 ? 2 : 3];
/** The two parts that count most, in words */
export const whyRating = (s: Pick<Source, 'relevance' | 'authority'>) =>
  `${level(s.relevance, ['Central to the topic', 'Important for the topic', 'Useful background', 'Of minor use'])}, from a publisher with ${level(s.authority, ['very high', 'high', 'medium', 'low'])} authority.`;

const GROUPS = [
  { name: 'Weekly', updates: ['weekly'], note: '' },
  { name: 'Monthly', updates: ['monthly'], note: '' },
  { name: 'Quarterly', updates: ['quarterly'], note: '' },
  { name: 'Yearly or twice a year', updates: ['twice a year', 'yearly'], note: '' },
  { name: 'Every two years or less often', updates: ['every two years or less often'], note: '' },
  { name: 'No new edition expected', updates: ['fixed (no update)'], note: 'These publications do not change. We only check whether the link still works or a newer source has replaced them.' },
];

/** Sources by update rhythm, the next check first */
export const calendar = (categories: Category[], today: string) => GROUPS.map((g) => ({
  name: g.name, note: g.note,
  rows: categories.flatMap((c) => [...c.known, ...c.fresh]).filter((s) => g.updates.includes(s.update))
    .sort((a, b) => a.next_due.localeCompare(b.next_due) || a.name.localeCompare(b.name))
    .map((s) => ({ id: s.id, name: s.name, url: s.url, next_due: s.next_due, checked: lastChecked(s), due: s.next_due <= today,
      pages: s.closes_gap ? 'Not used yet' : [...new Set((s.used_for ?? []).flatMap((u) => u.split(': ')[0].split(', ')))].join(', ') || 'None today' })),
}));
