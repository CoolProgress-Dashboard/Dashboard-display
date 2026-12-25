import { jraiaRegionOf } from './dashboard-data';
import { EU27, REGION_NAMES } from './emission-ranking';

/** Home air conditioners of one country in one year, as in the emissions table */
export type ShareRow = {
  country_code: string; country_name: string; stock: number; energy_twh: number; energy_low_twh: number; energy_high_twh: number;
  indirect_mt: number; direct_bau_mt: number; direct_bau_low_mt: number; direct_bau_high_mt: number;
};
/** Per air conditioner and year. share, low and high: refrigerant emissions in % of electricity and refrigerant emissions */
export type ShareFactors = { code: string; name: string; kwh: number; grid: number; electricity: number; refrigerant: number; share: number; low: number; high: number; reasons: string[] };

type Sum = { name: string; stock: number; twh: number; twhLow: number; twhHigh: number; el: number; rf: number; rfLow: number; rfHigh: number };
const pctOf = (ratio: number) => (100 * ratio) / (1 + ratio);

const perUnit = (s: Sum) => ({ kwh: (s.twh * 1e9) / s.stock, grid: s.el / s.twh, electricity: (s.el * 1e9) / s.stock, refrigerant: (s.rf * 1e9) / s.stock });

/** One rule for all places: a factor counts as a reason when it differs from the world average by a quarter or more, the largest difference first */
function reasonsOf(p: ReturnType<typeof perUnit>, w: ReturnType<typeof perUnit>): string[] {
  return ([
    [p.kwh / w.kwh, 'more electricity used per unit', 'less electricity used per unit'],
    [p.grid / w.grid, 'higher emissions per kWh', 'lower emissions per kWh'],
    [p.refrigerant / w.refrigerant, 'higher refrigerant emissions per unit', 'lower refrigerant emissions per unit'],
  ] as const).map(([ratio, up, down]) => ({ size: Math.abs(Math.log(ratio)), text: ratio > 1 ? up : down }))
    .filter((r) => r.size >= Math.log(1.25)).sort((a, b) => b.size - a.size).map((r) => r.text);
}

/** World average first, then every place by code. Empty when a country has no region, as in the ranking. */
export function shareFactors(rows: ShareRow[], countries: { country_code: string; region?: string | null }[], by: 'region' | 'country'): { world: ShareFactors; places: Map<string, ShareFactors> } | null {
  const continent = new Map(countries.map((c) => [c.country_code, c.region]));
  const empty = (name: string): Sum => ({ name, stock: 0, twh: 0, twhLow: 0, twhHigh: 0, el: 0, rf: 0, rfLow: 0, rfHigh: 0 });
  const world = empty('World');
  const sums = new Map<string, Sum>();
  for (const r of rows) {
    const code = by === 'country' ? (EU27.has(r.country_code) ? 'EU' : r.country_code) : jraiaRegionOf(r.country_code, continent.get(r.country_code));
    if (!code) return null;
    if (!sums.has(code)) sums.set(code, empty(code === 'EU' ? 'European Union*' : by === 'country' ? r.country_name : REGION_NAMES[code]));
    for (const s of [world, sums.get(code)!]) {
      s.stock += r.stock; s.twh += r.energy_twh; s.twhLow += r.energy_low_twh; s.twhHigh += r.energy_high_twh;
      s.el += r.indirect_mt; s.rf += r.direct_bau_mt; s.rfLow += r.direct_bau_low_mt; s.rfHigh += r.direct_bau_high_mt;
    }
  }
  if (!world.stock) return null;
  const average = perUnit(world);
  const finish = (code: string, s: Sum): ShareFactors => {
    const ratio = s.rf / s.el;
    // ponytail: combined as if independent. Both ranges contain the error of the number of units, so the result is rather too wide;
    // a narrower range needs the errors without the units from the calculation
    const down = Math.hypot(Math.log(s.rf / s.rfLow), Math.log(s.twhHigh / s.twh));
    const up = Math.hypot(Math.log(s.rfHigh / s.rf), Math.log(s.twh / s.twhLow));
    return { code, name: s.name, ...perUnit(s), share: pctOf(ratio), low: pctOf(ratio * Math.exp(-down)), high: pctOf(ratio * Math.exp(up)), reasons: reasonsOf(perUnit(s), average) };
  };
  return { world: finish('ALL', world), places: new Map([...sums].filter(([, s]) => s.stock && s.el && s.rf).map(([code, s]) => [code, finish(code, s)])) };
}
