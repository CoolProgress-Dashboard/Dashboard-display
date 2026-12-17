// breaking-news.ts - the "breaking news" ribbon (Noah/CCC, 9 Nov 2026: CC-23)
//
// The ribbon is shown ONLY for big climate triggers, for example a major report
// (IPCC, UNEP Emissions Gap, IEA cooling report) or a COP outcome. It is hidden
// the rest of the time.
//
// Rules for whoever edits this file (owner: decided with CCC, see CC-22):
//   - set `active: true` only for an event the owner agrees is "big";
//   - always set `expires` (YYYY-MM-DD); the ribbon disappears after that day;
//   - link to the primary source, never to a summary of a summary;
//   - one or two items at most. If nothing is active, nothing is shown.

export interface BreakingItem {
  id: string;
  active: boolean;
  expires: string;      // last day the item is shown (inclusive), YYYY-MM-DD
  label: string;        // short tag, e.g. "New report"
  text: string;         // one sentence, plain words
  url: string;          // primary source
  linkText?: string;
}

export const BREAKING_NEWS: BreakingItem[] = [
  // Example, switched off. Copy it, fill it in and set active: true when a big report lands.
  {
    id: 'example',
    active: false,
    expires: '2000-01-01',
    label: 'New report',
    text: 'Example: a major cooling or climate report has just been published.',
    url: 'https://example.org',
    linkText: 'Read the report',
  },
];

/** Items to show today: switched on and not yet expired. */
export function activeBreakingNews(today = new Date()): BreakingItem[] {
  const day = today.toISOString().slice(0, 10);
  return BREAKING_NEWS.filter(i => i.active && i.expires >= day);
}
