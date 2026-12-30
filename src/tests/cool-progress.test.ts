import { designOf, returnPath, toCurrent, toNew } from '$lib/data/design-path';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { AT_HIGH_RISK, YEARS, emissionsByYear, jraiaByYear, wayDone } from '$lib/data/cool-progress';

// Invented figures: JRAIA values never go into this repository
const region = (region_code: string, year: number, inverter_pct: number | null, avg_gwp_ar6: number | null, split_demand_thousand_units = 5000) =>
  ({ region_code, year, inverter_pct, avg_gwp_ar6, split_demand_thousand_units, hfc_pct: 100, hcfc_pct: 0, is_published: true }) as any;
const series = (code: string, inverter: number) => [region(code, 2017, 40, null), ...YEARS.slice(1).map(y => region(code, y, inverter, 1000))];

describe('figures of the alternative landing page', () => {
  it('share of the way: positive towards the goal, negative away from it', () => {
    expect(wayDone(100, 75, 0)).toBe(25);
    expect(wayDone(100, 110, 0)).toBe(-10);
    expect(wayDone(60, 70, 100)).toBe(25);
  });
  it('one value for every year from 2020', () => {
    expect(YEARS[0]).toBe(2020);
    expect(AT_HIGH_RISK).toHaveLength(YEARS.length);
  });
  it('2020 lies on the line between 2017 and 2021, regions weigh by demand', () => {
    const r = jraiaByYear([...series('AAA', 60), ...series('BBB', 100)])!;
    expect(r.inverter[1]).toBe(80);
    expect(r.inverter[0]).toBe(70); // 40 in 2017, 80 in 2021
    expect(r.inverter).toHaveLength(YEARS.length);
    expect(r.gwp[0]).toBeGreaterThan(r.gwp[1]);
  });
  it('a region without the latest year is left out, and missing data gives nothing', () => {
    expect(jraiaByYear([...series('AAA', 60), ...series('BBB', 100).slice(0, -1)])!.inverter[1]).toBe(60);
    expect(jraiaByYear([])).toBeNull();
    expect(jraiaByYear(series('AAA', 60).filter(r => r.year !== 2023))).toBeNull();
  });
  it('emissions need every year', () => {
    const row = (year: number, appliance: any) => ({ year, appliance, indirect_mt: 2, direct_bau_mt: 1 });
    const rows = YEARS.flatMap(y => ['AC', 'REF', 'FAN'].map(a => row(y, a)));
    expect(emissionsByYear(rows)!.total).toEqual(YEARS.map(() => 9));
    expect(emissionsByYear(rows)!.products.AC).toEqual({ from: 3, to: 3 });
    expect(emissionsByYear(rows.filter(r => r.year !== 2021))).toBeNull();
  });
  it('the Progress page stays, the alternative has its own address', () => {
    expect(readFileSync('src/routes/(protected)/dashboard/progress/+page.svelte', 'utf8')).toContain('<ProgressPillar');
    expect(readFileSync('src/hooks.server.ts', 'utf8')).toContain('/new/progress');
  });
  it('every page has a second address for the new design', () => {
    expect(toCurrent('/new')).toBe('/dashboard');
    expect(toCurrent('/new/news/review')).toBe('/dashboard/news/review');
    expect(toCurrent('/newsletter')).toBe('/newsletter');
    expect(toNew('/dashboard/meps#topic=a')).toBe('/new/meps#topic=a');
    expect(toNew('/dashboards')).toBe('/dashboards');
    expect([designOf('/new/meps'), designOf('/dashboard/meps'), designOf('/methodology')]).toEqual([true, false, null]);
  });
  it('after the login only an address of the new design is accepted', () => {
    expect(returnPath('/new/emissions')).toBe('/new/emissions');
    for (const bad of [undefined, '', '//evil.test', '/new//evil.test', '/new/../login', 'https://evil.test/new']) expect(returnPath(bad)).toBe('/dashboard');
  });
});
