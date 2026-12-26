import { describe, expect, it } from 'vitest';
import { audiencesOf, isDecision, sitePrompt, triggerFor } from '$lib/data/news-lens.js';
import { partnerNews } from '$lib/data/partner-news';

describe('news that moves the needle', () => {
  it('sorts by who it matters to, whole names only', () => {
    expect(audiencesOf('Morocco launches its plan with UNEP, funded by the Climate and Clean Air Coalition', true)).toEqual(['donors', 'countries', 'stakeholders', 'site']);
    expect(audiencesOf('Heat records in Indiana and the Greek islands')).toEqual([]);
  });
  it('counts decisions, not invitations or studies', () => {
    expect(isDecision('South Sudan ratifies the Kigali Amendment')).toBe(true);
    expect(isDecision('Building Climate-Resilient Cities: Join Us at the Pavilion at COP31')).toBe(false);
    expect(isDecision('Hottest summer on record in the US and France')).toBe(false);
  });
  it('every item marked in the digest names somebody it matters to', () => {
    for (const i of partnerNews.filter((n) => n.needle)) expect(audiencesOf(`${i.headline} ${i.summary} ${i.needle}`), i.id).not.toEqual([]);
  });
  it('a new cooling plan gives a prompt that names the table and forbids running SQL', () => {
    expect(triggerFor('Morocco launches its National Cooling Action Plan')?.key).toBe('ncap');
    const p = sitePrompt({ headline: 'Morocco launches its National Cooling Action Plan', site_update: 'Set Morocco to "adopted".', source_label: 'Cool Coalition', source_url: 'https://coolcoalition.org' });
    expect(p).toContain('`ncap`');
    expect(p).toContain('do not run it');
  });
});
