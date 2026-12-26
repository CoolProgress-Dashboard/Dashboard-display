import { describe, it, expect, vi } from 'vitest';
import book from '$lib/data/source-book.json';
import { calendar, matches, type Source } from '$lib/services/source-book';
import { efficiencyTable, missingNote, cellText, placesTable, scenarioTable, toCsv } from '$lib/services/key-data';
import { buildRankTable, rankAt } from '$lib/services/emission-ranking';

// The component needs SvelteKit; these tests do not use its plan names
vi.mock('$lib/components/charts/NcapLookup.svelte', () => ({ ncapCategoryOf: () => null, NCAP_LABELS: {} }));

const all = book.categories.flatMap((c) => [...c.known, ...c.fresh]) as Source[];

describe('source book', () => {
  it('ranks by relevance, then by rating, and puts every source in the calendar once', () => {
    for (const list of book.categories.flatMap((c) => [c.known, c.fresh] as Source[][]))
      list.slice(1).forEach((s, i) => expect(list[i].relevance * 100 + list[i].total).toBeGreaterThanOrEqual(s.relevance * 100 + s.total));
    const ids = calendar(book.categories, '2026-12-24').flatMap((g) => g.rows.map((r) => r.id));
    expect(ids.sort()).toEqual(all.map((s) => s.id).sort());
  });
  it('finds a source by all words of the search, and by none when one word is missing', () => {
    expect(all.filter((s) => matches(s, 'cooling WATCH 2025')).map((s) => s.id)).toContain('unep-gcw-2025');
    expect(all.filter((s) => matches(s, 'cooling zzzz'))).toEqual([]);
  });
  it('holds nothing internal: the repository is public', () => {
    expect(JSON.stringify(book)).not.toMatch(/confidential|restricted|\/Users\/|\(planned\)|@/i);
  });
});

describe('key data tables', () => {
  const row = (country_code: string, scenario_name: string, year: number, direct: number, indirect: number) =>
    ({ country_code, country_name: country_code === 'IND' ? 'India' : 'Kenya, Republic', scenario_name, year, direct_emission_mt: direct, indirect_emission_mt: indirect });
  const rows = [row('IND', 'BAU', 2025, 100, 1900.04), row('KEN', 'BAU', 2025, 0.01, 0.02), row('IND', 'BAU', 2030, 1, 2), row('KEN', 'BAU', 2030, 1, 2)];
  const table = buildRankTable(rows, [{ country_code: 'IND', region: 'Asia' }, { country_code: 'KEN', region: 'Africa' }], 'country');

  it('writes the same megatons as the ranking chart, with one decimal', () => {
    const csv = toCsv(placesTable(table, 'BAU', 2025, 'Country'), 'HEAT calculation, 2025').split('\r\n');
    expect(csv[1]).toBe('India,2000.0,1900.0,100.0,100');
    expect(csv[2]).toBe('"Kenya, Republic",below 0.1,below 0.1,below 0.1,below 1');
    expect(csv[4]).toBe('"HEAT calculation, 2025"');
    expect(scenarioTable(table, ['BAU']).rows[0][1]).toBe(rankAt(table, 'BAU', 2025).reduce((s, r) => s + r.total, 0));
  });
  it('names the countries where a product is missing', () => {
    const r = (country_name: string, subsector: string) => ({ country_name, subsector });
    const all3 = ['Split residential air conditioners', 'Domestic refrigeration', 'Ceiling and portable fans'];
    const some = [...all3.map((p) => r('India', p)), r('Iraq', all3[0]), r('Cuba', all3[0]), r('Cuba', all3[1])];
    expect(missingNote(some)).toBe('Some figures are missing, so these totals are too low: no refrigerators and fans for Iraq; no fans for Cuba.');
    expect(missingNote(some, 'refrigerators')).toContain('Iraq.');
    expect([missingNote(some, 'air conditioners'), missingNote([])]).toEqual(['', '']);
  });
  it('shows a short name of the standard, keeps the full one in the csv file, and does not state an open start date', () => {
    const base = { country_code: 'X', appliance_type: 'AC', year: 2026, meps_level_cspf_equiv: 3.5 };
    const t = efficiencyTable([
      { ...base, country_name: 'A', status: 'adopted_future', standard_version: 'S 1:2025 Table 1, split; in force 23 Nov 2026' },
      { ...base, country_name: 'B', status: 'in_force', standard_version: 'Reg (EU) 206/2012 Tier 2 (Annex I)' },
    ] as any, 'AC', 2026);
    expect(t.rows[0].slice(3, 6)).toEqual(['Adopted, start date to be confirmed', 'None needed', 'S 1:2025 Table 1']);
    expect(cellText(t.rows[1][5], 'short')).toBe('Regulation (EU) 206/2012 Tier 2');
    expect(toCsv(t, 'x')).toContain('Regulation (EU) 206/2012 Tier 2 (Annex I)');
  });
  it('never writes a text that a spreadsheet would run as a formula', () => {
    expect(toCsv({ columns: [{ label: 'a' }], rows: [['=1+1']] }, 'x')).toContain("\r\n'=1+1\r\n");
  });
});
