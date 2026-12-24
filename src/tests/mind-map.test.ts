import { describe, expect, it, vi } from 'vitest';
import { mindMap } from '$lib/services/mind-map';
import { householdFigures, type HouseholdRow } from '$lib/data/household-figures';
import type { RankRow } from '$lib/services/emission-ranking';
import fixture from './fixtures/household-totals.json';

// The component needs SvelteKit; this test does not use its plan names
vi.mock('$lib/components/charts/NcapLookup.svelte', () => ({ ncapCategoryOf: () => null, NCAP_LABELS: {} }));

const h = householdFigures(fixture.rows as HouseholdRow[]);
const row = (country_code: string, year: number, refrigerant: number, electricity: number, certainty = 'rough estimate') =>
  ({ country_code, country_name: country_code, subsector: 'Split residential air conditioners', scenario_name: 'BAU', year, direct_emission_mt: refrigerant, indirect_emission_mt: electricity, certainty, certainty_country_total: certainty, uncertain_reason: certainty === 'uncertain' ? '3: AC: x' : null }) as unknown as RankRow;
const rows = [2025, 2030, 2050].flatMap((y, i) => [row('BRA', y, 6, 4 + i, 'uncertain'), row('IND', y, 10, 90 + i)]);
rows.push(...rows.filter((r) => r.country_code === 'IND').map((r) => ({ ...r, subsector: 'Fans', direct_emission_mt: 0, indirect_emission_mt: 27.5 }) as RankRow));
const countries = [{ country_code: 'BRA', region: 'Americas' }, { country_code: 'IND', region: 'Asia' }];
const series = [{ appliance_type: 'AC', year: 2050, energy_twh: 4030 }, { appliance_type: 'Fans', year: 2050, energy_twh: 403 }, { appliance_type: 'DomRef', year: 2050, energy_twh: 900 }] as any;

describe('mind map', () => {
  const map = Object.fromEntries(mindMap(rows, countries, h, series).map((b) => [b.id, b.leaves]));
  it('shows the calculated figures', () => {
    expect(map.scenarios).toEqual([{ label: 'No new policies', value: '2025: 137.5 · 2030: 139.5 · 2050: 141.5' }]);
    expect(map.regions.map((l) => l.label)).toEqual(['Rest of Asia', 'Latin America']);
    expect(map.refrigerants).toEqual([{ label: 'BRA', value: '60%', why: expect.stringContaining('more electricity') }, { label: 'IND', value: '10%', why: '' }]);
    expect(map.iea[0].value).toBe('About 4,430 TWh, 10% above the IEA figure of about 4,030 TWh');
    expect(map.results[1].value).toContain('Mt, 133% more than today');
    expect(map.results[2].value).toContain('80% in 2025, 81% in 2050');
    expect(map.certainty[2].value).toBe('1 for all three products together');
  });
  it('stays empty without data', () => expect(mindMap([], countries, h, [])).toEqual([]));
});
