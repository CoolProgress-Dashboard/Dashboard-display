import { describe, it, expect } from 'vitest';
import fixture from './fixtures/household-totals.json';
import { plainReason, buildRankTable, rankAt, rankMax, lastYear, EU27, type RankRow } from '$lib/services/emission-ranking';

const countries = [{ country_code: 'CHN', region: 'Asia' }, { country_code: 'IND', region: 'Asia' }, { country_code: 'BRA', region: 'Americas' }];
const row = (country_code: string, year: number, scenario_name: string, indirect_emission_mt: number, direct_emission_mt: number, national_target_year: number | null = 2070): RankRow =>
  ({ country_code, country_name: country_code, year, scenario_name, indirect_emission_mt, direct_emission_mt, national_target_year });
const rows = [
  row('CHN', 2025, 'BAU', 30, 20, 2060), row('CHN', 2050, 'BAU', 30, 10, 2060), row('CHN', 2025, 'NET_ZERO', 30, 20, 2060), row('CHN', 2050, 'NET_ZERO', 0, 5, 2060),
  row('IND', 2025, 'BAU', 10, 5), row('IND', 2025, 'BAU', 5, 0), row('IND', 2050, 'BAU', 70, 30), row('IND', 2025, 'NET_ZERO', 15, 5), row('IND', 2050, 'NET_ZERO', 0, 4),
  row('BRA', 2025, 'BAU', 1, 1), row('BRA', 2050, 'BAU', 2, 1), row('CHN', 2022, 'BAU', 999, 999, 2060),
];

describe('ranking by scenario and year', () => {
  const table = buildRankTable(rows, countries, 'region');
  it('adds all products and reports the change of place since 2025', () => {
    expect(rankAt(table, 'BAU', 2025).map((r) => [r.code, r.total, r.moved])).toEqual([['CHN', 50, 0], ['ASIA_EX_JPCN', 20, 0], ['LAC', 2, 0]]);
    expect(rankAt(table, 'BAU', 2050).map((r) => [r.code, r.total, r.moved])).toEqual([['ASIA_EX_JPCN', 100, 1], ['CHN', 40, -1], ['LAC', 3, 0]]);
  });
  it('gives each place its own net zero target year and the value without new policies', () => {
    expect(rankAt(table, 'NET_ZERO', 2050)[0]).toMatchObject({ code: 'CHN', electricity: 0, total: 5, baseline: 40, targets: [2060] });
  });
  it('runs to the last year in the data and counts countries without a target', () => {
    const t = buildRankTable([...rows, row('BRA', 2070, 'BAU', 1, 1, null)], countries, 'region');
    expect(lastYear(t)).toBe(2070);
    expect(rankAt(t, 'BAU', 2070).find((r) => r.code === 'LAC')).toMatchObject({ noTarget: 1 });
  });
  it('counts the EU members as one entry in the country view', () => {
    const t = buildRankTable([row('DEU', 2025, 'BAU', 3, 1), row('FRA', 2025, 'BAU', 2, 1), row('GBR', 2025, 'BAU', 1, 0)], [], 'country');
    expect(EU27.size).toBe(27);
    expect(rankAt(t, 'BAU', 2025).map((r) => [r.name, r.total])).toEqual([['European Union*', 7], ['GBR', 1]]);
  });
  it('reports no change of place for values that are practically zero', () => {
    const t = buildRankTable([row('BRA', 2025, 'BAU', 1, 0), row('CHN', 2025, 'BAU', 2, 0), row('BRA', 2050, 'BAU', 0, 0), row('CHN', 2050, 'BAU', 0, 0)], countries, 'country');
    expect(rankAt(t, 'BAU', 2050).map((r) => r.moved)).toEqual([0, 0]);
  });
  it('labels a country by product or by its total, but never the EU group', () => {
    const c = { certainty: 'rough estimate', uncertain_reason: null, certainty_country_total: 'uncertain', uncertain_reason_country_total: '4: AC: central cooling is known to be missing from the number of units, value too low' };
    const of = (code: string, products: string[]) => rankAt(buildRankTable(products.map((subsector) => ({ ...row(code, 2025, 'BAU', 1, 1), ...c, subsector })), countries, 'country'), 'BAU', 2025)[0].certainty;
    expect(of('BRA', ['AC']).label).toBe('rough estimate');
    expect(of('BRA', ['AC', 'REF'])).toMatchObject({ label: 'uncertain', why: expect.stringContaining('central cooling') });
    expect(of('DEU', ['AC', 'REF']).label).toBe('');
  });
  it('explains every reason in the table in plain words', () => expect(fixture.reasons.filter((r) => /\d: |wider scope|common formula/.test(plainReason(r)) || !plainReason(r))).toEqual([]));
  it('keeps one scale and ignores years before 2025', () => expect(rankMax(table)).toBe(100));
  it('leaves later years out of the scale', () => expect(rankMax(buildRankTable([row('BRA', 2050, 'BAU', 3, 1), row('BRA', 2070, 'BAU', 8, 1)], countries, 'region'), 2050)).toBe(4));
  it('shows no ranking when a country cannot be placed', () => expect(buildRankTable([row('XXX', 2025, 'BAU', 1, 1)], countries, 'region').size).toBe(0));
});
