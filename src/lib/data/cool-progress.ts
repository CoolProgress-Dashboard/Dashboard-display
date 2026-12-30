// cool-progress.ts - figures of the alternative landing page (/dashboard/progress-new).
// All five topics start in 2020. Emissions and JRAIA figures come from the database; no JRAIA value is written in this file.
import type { JraiaRegionalRecord } from '$lib/services/dashboard-types';
import type { HouseholdRow } from '$lib/data/household-figures';
import { globalCoolingPledge as gcp } from '$lib/data/partner-data';

export const YEARS = [2020, 2021, 2022, 2023, 2024, 2025];
/** People at high risk in 77 countries, million (SEforALL Global Cooling Access Dashboard, 2026), 2020 to 2025 */
export const AT_HIGH_RISK = [1118.5, 1107.9, 1083.4, 1081.0, 1081.8, 1085.3];
export const ALL_COUNTRIES = 195;
/** End point for the refrigerant thermometer: upper limit of the "low" GWP band of this site, our own reference point */
export const LOW_GWP = 150;

/** Share of the way from the 2020 value to the goal, in percent. Negative = further away than in 2020. */
export const wayDone = (from: number, now: number, goal: number) => ((now - from) / (goal - from)) * 100;

/** Household emissions (Mt CO2e) by appliance and in total for every year in YEARS, without new policies */
export function emissionsByYear(rows: Pick<HouseholdRow, 'year' | 'appliance' | 'indirect_mt' | 'direct_bau_mt'>[]) {
  const sum = (year: number, appliance?: string) => rows.reduce((t, r) =>
    t + (r.year === year && (!appliance || r.appliance === appliance) ? Number(r.indirect_mt ?? 0) + Number(r.direct_bau_mt ?? 0) : 0), 0);
  if (!YEARS.every(y => rows.some(r => r.year === y))) return null; // never show a partial series
  const from = YEARS[0], to = YEARS[YEARS.length - 1];
  return {
    total: YEARS.map(y => sum(y)),
    products: Object.fromEntries(['AC', 'REF', 'FAN'].map(a => [a, { from: sum(from, a), to: sum(to, a) }])) as Record<'AC' | 'REF' | 'FAN', { from: number; to: number }>,
  };
}

/**
 * World average of the JRAIA regions with complete data, weighted by demand for split units, 2020 to 2025.
 * JRAIA has no figures for 2018 to 2020: the 2020 value lies on the straight line between 2017 and 2021.
 * The 2017 GWP is the HEAT estimate used on the Refrigerant Transition page (JraiaProgress.svelte): JRAIA does not split
 * R-32 from R-410A in that year, so all units in Japan and 2.5 million units elsewhere count as R-32.
 */
export function jraiaByYear(rows: JraiaRegionalRecord[]): { inverter: number[]; gwp: number[] } | null {
  const row = (code: string, year: number) => rows.find(r => r.is_published && r.region_code === code && r.year === year);
  const measured = YEARS.slice(1);
  const last = measured[measured.length - 1];
  const full = (r?: JraiaRegionalRecord) => !!r && r.inverter_pct != null && r.avg_gwp_ar6 != null && r.split_demand_thousand_units != null;
  const regions = [...new Set(rows.map(r => r.region_code))].filter(c => full(row(c, measured[0])) && full(row(c, last)));
  const usable = regions.length && measured.every(y => regions.every(c => full(row(c, y))))
    && regions.every(c => { const r = row(c, 2017); return r?.inverter_pct != null && r.hfc_pct != null && r.split_demand_thousand_units != null; });
  if (!usable) return null;

  const demand = (c: string, y: number) => Number(row(c, y)!.split_demand_thousand_units);
  const all = (y: number) => regions.reduce((t, c) => t + demand(c, y), 0);
  const mean = (y: number, key: 'inverter_pct' | 'avg_gwp_ar6' | 'hfc_pct' | 'hcfc_pct') =>
    regions.reduce((t, c) => t + Number(row(c, y)![key] ?? 0) * demand(c, y), 0) / all(y);

  const r32 = (((regions.includes('JPN') ? demand('JPN', 2017) : 0) + 2500) / all(2017)) * 100;
  const hcfc = mean(2017, 'hcfc_pct');
  const r410a = mean(2017, 'hfc_pct') - r32;
  const gwp2017 = Math.round((r32 * 771 + r410a * 2256 + hcfc * 1960) / (r32 + r410a + hcfc) / 50) * 50;
  const in2020 = (v2017: number, v2021: number) => v2017 + (v2021 - v2017) * 0.75;

  const inverter = measured.map(y => mean(y, 'inverter_pct'));
  const gwp = measured.map(y => mean(y, 'avg_gwp_ar6'));
  return { inverter: [in2020(mean(2017, 'inverter_pct'), inverter[0]), ...inverter], gwp: [in2020(gwp2017, gwp[0]), ...gwp] };
}

/** Points of the pledge line: none in 2020, the launch in December 2023, today. Position in years after 2020. */
export const PLEDGE_POINTS = [
  { at: 0, value: 0 }, { at: 3.95, value: gcp.signatoryCountriesAtLaunch }, { at: 6.8, value: gcp.signatoryCountries },
];
