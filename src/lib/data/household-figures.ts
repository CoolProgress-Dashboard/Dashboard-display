// household-figures.ts - the one place where the household cooling totals in the texts are calculated.
// All pages read them from here, so a new version of the table changes every text at the same time.
// All values are in Mt CO2e a year for the whole world, without new policies unless the name says otherwise.

export type HouseholdRow = {
  country_code: string; country_name: string; appliance: Appliance; year: number; stock: number; energy_twh: number;
  indirect_mt: number; indirect_iea_mt: number; indirect_national_mt: number; indirect_nz_mt: number; share_bat: number;
  direct_bau_mt: number; direct_kip_mt: number; direct_kip_plus_mt: number;
  energy_low_twh: number; energy_high_twh: number; direct_bau_low_mt: number; direct_bau_high_mt: number;
};
export const HOUSEHOLD_COLUMNS = 'country_code,country_name,appliance,year,stock,energy_twh,indirect_mt,indirect_iea_mt,indirect_national_mt,indirect_nz_mt,share_bat,direct_bau_mt,direct_kip_mt,direct_kip_plus_mt,energy_low_twh,energy_high_twh,direct_bau_low_mt,direct_bau_high_mt';
type Appliance = 'AC' | 'REF' | 'FAN';
const APPLIANCES: Appliance[] = ['AC', 'REF', 'FAN'];

/** The years the texts need */
export const HOUSEHOLD_YEARS = [2020, 2022, 2025, 2050];

export type HouseholdFigures = ReturnType<typeof householdFigures>;

export function householdFigures(rows: HouseholdRow[]) {
  const sum = (year: number, value: (r: HouseholdRow) => number, appliance?: Appliance) =>
    rows.reduce((t, r) => t + (r.year === year && (!appliance || r.appliance === appliance) ? value(r) : 0), 0);
  const power = (r: HouseholdRow) => Number(r.indirect_mt ?? 0);
  const leaks = (r: HouseholdRow) => Number(r.direct_bau_mt ?? 0);
  const all = (r: HouseholdRow) => power(r) + leaks(r);
  const each = <T>(f: (a: Appliance) => T) => Object.fromEntries(APPLIANCES.map(a => [a, f(a)])) as Record<Appliance, T>;
  const change = (from: number, to: number) => (to / from - 1) * 100;

  const today = sum(2025, all);
  const end = sum(2050, all);
  const power2050 = sum(2050, power);
  const leaks2025 = sum(2025, leaks);
  const leaks2050 = sum(2050, leaks);
  const bestPower = sum(2050, r => power(r) * Number(r.share_bat));
  const kigaliLeaks = sum(2050, r => Number(r.direct_kip_mt ?? 0));
  const kigaliPlusLeaks = sum(2050, r => Number(r.direct_kip_plus_mt ?? 0));

  /** Low and high result without new policies, if all countries were wrong in the same direction. The error of the grid is not included. */
  const range = (year: number) => (['low', 'high'] as const).map(end => sum(year, r =>
    (Number(r.energy_twh) ? power(r) * Number(r[`energy_${end}_twh`]) / Number(r.energy_twh) : 0) + Number(r[`direct_bau_${end}_mt`] ?? 0))) as [number, number];

  const largest = (year: number) => {
    const byCountry = new Map<string, number>();
    for (const r of rows) if (r.year === year) byCountry.set(r.country_name, (byCountry.get(r.country_name) ?? 0) + all(r));
    return [...byCountry].sort((a, b) => b[1] - a[1]).map(([name]) => (name.startsWith('United ') ? `the ${name}` : name));
  };
  const codes = (a?: Appliance) => new Set(rows.filter(r => !a || r.appliance === a).map(r => r.country_code)).size;

  // Whole percent that add up to 100, so the fans take what is left
  const acShare = Math.round((sum(2025, all, 'AC') / today) * 100);
  const refShare = Math.round((sum(2025, all, 'REF') / today) * 100);

  return {
    in2022: sum(2022, all),
    today,
    in2050: end,
    /** percent, 2025 to 2050 */
    growth: change(today, end),
    /** 2050 with the agreed Kigali steps */
    in2050Kigali: power2050 + kigaliLeaks,
    /** 2050 in the scenario Current policies (IEA), and with the national net zero targets and Kigali+ */
    in2050Iea: sum(2050, r => Number(r.indirect_iea_mt ?? 0)) + leaks2050,
    in2050National: sum(2050, r => Number(r.indirect_national_mt ?? 0)) + kigaliPlusLeaks,
    rangeToday: range(2025),
    range2050: range(2050),
    /** 2050 with efficient appliances and Kigali+, and with clean electricity on top */
    twoSteps: bestPower + kigaliPlusLeaks,
    allSteps: sum(2050, r => Number(r.indirect_nz_mt ?? 0) * Number(r.share_bat)) + kigaliPlusLeaks,
    leakShare: (leaks2025 / today) * 100,
    leaks2050, kigaliLeaks, kigaliPlusLeaks,
    /** Mt that the agreed Kigali steps would avoid in 2050 */
    kigaliSaving: leaks2050 - kigaliLeaks,
    leakGrowthFrom2020: change(sum(2020, leaks), leaks2050),
    leakGrowthFrom2025: change(leaks2025, leaks2050),
    /** cuts in percent, compared with no new policies in 2050 */
    powerCut: -change(power2050, bestPower),
    kigaliCut: -change(leaks2050, kigaliLeaks),
    kigaliPlusCut: -change(leaks2050, kigaliPlusLeaks),
    share: { AC: acShare, REF: refShare, FAN: 100 - acShare - refShare } as Record<Appliance, number>,
    productGrowth: each(a => change(sum(2025, all, a), sum(2050, all, a))),
    /** share of air conditioners in the growth from 2025 to 2050, percent */
    acShareOfGrowth: ((sum(2050, all, 'AC') - sum(2025, all, 'AC')) / (end - today)) * 100,
    stock: each(a => sum(2025, r => Number(r.stock ?? 0), a)),
    acStock2050: sum(2050, r => Number(r.stock ?? 0), 'AC'),
    largestToday: largest(2025).slice(0, 3),
    largest2050: largest(2050)[0],
    countries: { ALL: codes(), ...each(codes) },
  };
}

/** 1295.8 → "1.3 Gt" */
export const gt = (mt: number) => `${(mt / 1000).toFixed(1)} Gt`;
export const pct = (v: number) => `${Math.abs(Math.round(v))}%`;
/** 53 → "rise by 53%", -4 → "fall by 4%", 0.2 → "stay the same" */
export const riseOrFall = (v: number) => (Math.round(v) === 0 ? 'stay the same' : `${v > 0 ? 'rise' : 'fall'} by ${pct(v)}`);
/** "A, B and C" */
export const listed = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
