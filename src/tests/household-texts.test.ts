// The household totals in the texts are calculated from the table (household-figures.ts).
// This test fails when somebody types one by hand and it differs from the calculated value.
// The fixture is the table added up for three countries and all others; replace it together with the table.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { householdFigures, gt, riseOrFall, listed, type HouseholdRow } from '$lib/data/household-figures';
import { missingProducts } from '$lib/services/dashboard-data';
import { COOLING_2022, COOLING_BAU } from '$lib/data/cooling-steps';
import fixture from './fixtures/household-totals.json';

const rows = fixture.rows as (HouseholdRow & { share_gb: number })[];
const h = householdFigures(rows);
const TOTALS = [h.in2022, h.today, h.in2050, h.in2050Kigali, h.twoSteps, h.allSteps, h.leaks2050, h.kigaliLeaks, h.kigaliPlusLeaks,
  h.kigaliSaving, h.in2050Iea, h.in2050National, ...h.rangeToday, ...h.range2050];
// Figures of other publications for all cooling, in Mt: UNEP Global Cooling Watch 2025 and Cool Coalition
const OUTSIDE = [4100, 6100, 7200, 9000];

// News and quoted reports keep the figures of their publication
const SKIP = /news|partner-data|country-spotlights|\.json$|\.md$/;
const files = ['src/lib/components', 'src/lib/data', 'src/routes'].flatMap(dir =>
  (readdirSync(dir, { recursive: true }) as string[]).filter(f => /\.(svelte|ts|js)$/.test(f) && !SKIP.test(f)).map(f => `${dir}/${f}`));
const visible = (s: string) => s
  .replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|<style[\s\S]*?<\/style>/g, '').replace(/(^|\s)\/\/.*$/gm, '')
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');

const HOME = /household|at home|in homes|homes only|home air/i;
const AMOUNT = /(\d[\d,]*(?:\.\d+)?)\s*(Gt|Mt|billion tonnes|million tonnes)/g;
/** Typed amounts in sentences about homes that are neither a calculated total nor a figure of another publication */
function wrongTotals(text: string): string[] {
  return visible(text).split(/(?<=[.!?])\s+|\n/).filter(s => HOME.test(s)).flatMap(s => [...s.matchAll(AMOUNT)]).filter(([, value, unit]) => {
    const factor = /^[Gb]/.test(unit) ? 1000 : 1;
    const amount = Number(value.replace(/,/g, '')) * factor;
    const half = (0.5 * factor) / 10 ** (value.split('.')[1]?.length ?? 0);
    return ![...TOTALS, ...OUTSIDE].some(t => Math.abs(t - amount) <= half + 1e-9);
  }).map(([amount]) => amount);
}

describe('household figures', () => {
  it('follow the formulas', () => {
    const row = (year: number, appliance: HouseholdRow['appliance'], power: number, leak: number): HouseholdRow => ({
      country_code: 'USA', country_name: 'United States', appliance, year, stock: 1, energy_twh: power * 2, energy_low_twh: power, energy_high_twh: power * 4,
      indirect_mt: power, indirect_iea_mt: power / 2, indirect_national_mt: power / 4, indirect_nz_mt: 0, direct_bau_low_mt: leak / 2, direct_bau_high_mt: leak * 2, share_bat: 0.5, direct_bau_mt: leak, direct_kip_mt: leak / 2, direct_kip_plus_mt: leak / 10 });
    const f = householdFigures([row(2020, 'AC', 40, 10), row(2025, 'AC', 60, 20), row(2025, 'FAN', 20, 0), row(2050, 'AC', 100, 40), row(2050, 'FAN', 10, 0)]);
    expect(f).toMatchObject({ today: 100, in2050: 150, in2050Kigali: 130, twoSteps: 59, allSteps: 4, leakShare: 20, share: { AC: 80, REF: 0, FAN: 20 },
      kigaliCut: 50, kigaliPlusCut: 90, powerCut: 50, leakGrowthFrom2020: 300, leakGrowthFrom2025: 100, largestToday: ['the United States'], countries: { ALL: 1, REF: 0 } });
    expect(f).toMatchObject({ in2050Iea: 95, in2050National: 31.5, kigaliSaving: 20, rangeToday: [50, 200], range2050: [75, 300] });
    expect(f.growth).toBeCloseTo(50);
    expect(f.acShareOfGrowth).toBeCloseTo(120);
    expect([gt(1735.8), riseOrFall(52.6), riseOrFall(-4), riseOrFall(0.2), listed(['A', 'B', 'C'])]).toEqual(['1.7 Gt', 'rise by 53%', 'fall by 4%', 'stay the same', 'A, B and C']);
    expect([missingProducts(['AC', 'REF', 'FAN']), missingProducts(['Split residential air conditioners'])]).toEqual(['', 'refrigerators and fans']);
  });
});

describe('texts on the pages', () => {
  it('show no typed household total that differs from the calculated one', () => {
    expect(wrongTotals('Cooling at home caused 1,234.5 Mt. All cooling caused 5.5 Gt.')).toEqual(['1,234.5 Mt']); // the check itself works
    expect(wrongTotals(`Cooling at home caused ${gt(h.today)}.`)).toEqual([]);
    expect(files.flatMap(f => wrongTotals(readFileSync(f, 'utf8')).map(x => `${f}: ${x}`))).toEqual([]);
  });

  it('give the values of the table on the method page', () => {
    const method = readFileSync('src/routes/methodology/emissions-map/+page.svelte', 'utf8');
    const { ALL, AC, REF, FAN } = fixture.countries;
    expect([AC, REF, FAN]).toEqual([ALL, ALL, ALL]); // no gaps
    const mt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const line = (year: string, [value, low, high]: number[]) => `<td>World, ${year}</td>.*<td>${mt(value)} \\(${mt(low)} to ${mt(high)}\\)</td>`;
    for (const l of [line('2025', [h.today, ...h.rangeToday]), line('2050, No new policies', [h.in2050, ...h.range2050]), line('2070, No new policies', fixture.world2070)])
      expect(method).toMatch(new RegExp(l));
    const { AC: ac, all } = fixture.certainty;
    for (const text of [`${ALL} countries, every year`, `${fixture.published} countries pass`, `For ${ALL - fixture.published} countries`, `${fixture.noTarget} countries have no target year`,
      `${ac['published figure']} countries rest on a published figure, ${ac['rough estimate']} are a rough estimate and ${ac.uncertain} are uncertain`, `${all.uncertain} countries are uncertain`])
      expect(method).toContain(text);
    const twh = rows.filter(r => r.year === 2050 && r.appliance !== 'REF').reduce((t, r) => t + r.energy_twh, 0);
    expect([Math.round(twh / 10) * 10, Math.round((twh / 4030 - 1) * 100)]).toEqual([3750, -7]); // "about 3,750 TWh", "7% below the IEA figure"
    expect(1 - h.in2050Iea / h.in2050).toBeCloseTo(0.45, 1); // "about 45% lower"
    const homes = `${(h.acStock2050 / 1e9).toFixed(1)} billion`;
    expect(method).toContain(`${homes} units in homes`);
    expect(readFileSync('src/lib/data/appliance-timeseries-data.ts', 'utf8')).toContain(`homes only, all types, about ${homes} in 2050`);
  });

  it('make statements without a number that still hold', () => {
    const sum = (f: (r: (typeof rows)[number]) => number, appliance: string, year: number) =>
      rows.filter(r => r.appliance === appliance && r.year === year).reduce((t, r) => t + f(r), 0);
    expect(h.share.AC).toBeGreaterThan(Math.max(h.share.REF, h.share.FAN)); // "Largest source of emissions from cooling at home"
    expect(h.stock.FAN).toBeGreaterThan(Math.max(h.stock.AC, h.stock.REF)); // "the most common of the three"
    expect(sum(r => r.direct_bau_mt, 'REF', 2025) / sum(r => r.direct_bau_mt + r.indirect_mt, 'REF', 2025)).toBeLessThan(0.1); // "Efficiency matters most"
    const saved = 1 - sum(r => r.energy_twh * r.share_gb, 'REF', 2050) / sum(r => r.energy_twh, 'REF', 2050);
    expect(Math.round(saved * 100)).toBe(24); // savings of refrigerators at the benchmark level, in appliance-timeseries-data.ts
    expect(Math.abs(h.twoSteps / h.today - 1)).toBeLessThan(0.15); // "Large cuts also need clean electricity"
    expect(h.allSteps / h.today).toBeLessThan(0.05);
  });

  it('use the same figures of other publications everywhere', () => {
    const text = (f: string) => visible(readFileSync(`src/lib/${f}`, 'utf8'));
    const { approved, beyondFirstCut } = fixture.kigaliPlans;
    expect(text('components/overview/ActionAreas.svelte')).toContain(`Of the ${approved} developing countries with a plan approved up to 2025, only ${beyondFirstCut} go`);
    const strip = text('components/shared/PillarProgressStrip.svelte');
    expect(strip).toContain('from: COOLING_2022, to: COOLING_BAU');
    expect([COOLING_2022, COOLING_BAU]).toEqual([4.1, 7.2]);
    expect(strip).not.toContain('9.0 Gt');
    const choice = text('components/charts/CoolingChoiceChart.svelte');
    expect(choice).toContain('start = 4.1');
    expect(choice).toContain('gt: 7.2,');
    const policy = text('components/pillars/PolicyPillar.svelte');
    expect(['about 4.1 Gt CO₂e in 2022', '6.1 Gt by 2050', 'compares it with the 2025 edition', '(7.2 to 2.6 Gt'].filter(t => !policy.includes(t))).toEqual([]);
  });
});
