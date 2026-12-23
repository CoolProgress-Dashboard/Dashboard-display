import { describe, it, expect } from 'vitest';
import { rankRegions } from '$lib/services/dashboard-data';

const countries = [
  { country_code: 'CHN', region: 'Asia' }, { country_code: 'IND', region: 'Asia' }, { country_code: 'SAU', region: 'Asia' },
  { country_code: 'USA', region: 'Americas' }, { country_code: 'BRA', region: 'Americas' },
];
const row = (country_code: string, indirect_mt: number, direct_bau_mt: number) => ({ country_code, indirect_mt, direct_bau_mt });

describe('regions ranked by emissions', () => {
  it('adds electricity and refrigerants, largest region first', () => {
    const r = rankRegions([row('BRA', 4, 1), row('USA', 10, 5), row('CHN', 30, 20), row('SAU', 9, 1), row('IND', 15, 5)], countries);
    expect(r.map(x => x.code)).toEqual(['CHN', 'ASIA_EX_JPCN', 'NAM', 'MEA', 'LAC']);
    expect(r[0]).toMatchObject({ electricity: 30, refrigerant: 20, total: 50, pct: 50 });
    expect(r.reduce((s, x) => s + x.pct, 0)).toBeCloseTo(100);
  });
  it('counts Turkey in Europe, as JRAIA does', () => {
    expect(rankRegions([row('TUR', 1, 1)], [{ country_code: 'TUR', region: 'Asia' }])[0].code).toBe('EUR');
  });
  it('shows no ranking when a country cannot be placed', () => {
    expect(rankRegions([row('CHN', 1, 1), row('XXX', 5, 5)], countries)).toEqual([]);
  });
});
