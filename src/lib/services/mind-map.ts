// mind-map.ts - the branches of the page "Mind Map".
// Every HEAT figure is calculated from the same rows as the charts. Only the two IEA figures are typed, with their source on the page.
import { mt, HEAT_SCENARIO_NAMES } from '$lib/components/shared/config';
import { pct, type HouseholdFigures } from '$lib/data/household-figures';
import { scenariosIn } from './key-data';
import { buildRankTable, rankAt, type RankRow } from './emission-ranking';
import type { ApplianceTimeseriesRecord } from './dashboard-types';

export type Leaf = { label: string; value: string; why?: string };
export type Branch = { id: string; label: string; leaves: Leaf[]; note?: string; href: string; link: string };

export const IEA_TWH_2050 = 4030; // air conditioners and fans in homes, IEA 2018, as on the method page
export const IEA_UNITS_2050 = 5.4; // billion air conditioners in all buildings, IEA 2018
const AC = 'Split residential air conditioners';
const COUNTRIES = ['BRA', 'CHN', 'IND', 'JPN', 'SAU', 'USA'];
const years = (at: (y: number) => number) => [2025, 2030, 2050].map((y) => `${y}: ${mt(at(y))}`).join(' · ');

export function mindMap(rows: RankRow[], countries: { country_code: string; region?: string | null }[], h: HouseholdFigures, series: ApplianceTimeseriesRecord[]): Branch[] {
  const regions = buildRankTable(rows, countries, 'region');
  if (!regions.size) return [];
  const world = (s: Parameters<typeof rankAt>[1], y: number) => rankAt(regions, s, y).reduce((t, r) => t + r.total, 0);
  const ac = rankAt(buildRankTable(rows.filter((r) => r.subsector === AC), countries, 'country'), 'BAU', 2025);
  const acRegions = buildRankTable(rows.filter((r) => r.subsector === AC), countries, 'region');
  const acShare = (y: number) => pct((rankAt(acRegions, 'BAU', y).reduce((t, r) => t + r.total, 0) / world('BAU', y)) * 100);
  const twh = series.filter((r) => r.year === 2050 && r.appliance_type !== 'DomRef').reduce((t, r) => t + Number(r.energy_twh ?? 0), 0);
  const gap = Math.round((twh / IEA_TWH_2050 - 1) * 100);
  const steps = Math.round((h.twoSteps / h.today - 1) * 100);
  const range = ([low, high]: [number, number]) => `${mt(low)} to ${mt(high)} Mt`;
  return [
    { id: 'results', label: 'Main results', href: '/dashboard/emissions', link: 'All results on Emissions', leaves: [
      { label: 'Emissions today (2025)', value: `${mt(h.today)} Mt, ${100 - Math.round(h.leakShare)}% from electricity and ${pct(h.leakShare)} from refrigerants` },
      { label: '2050 without new policies', value: `${mt(h.in2050)} Mt, ${pct(h.growth)} ${h.growth > 0 ? 'more' : 'less'} than today` },
      { label: 'Share of air conditioners', value: `${acShare(2025)} in 2025, ${acShare(2050)} in 2050 without new policies. The rest comes from refrigerators and fans` },
      { label: '2050 with the best appliances and Kigali+', value: `${mt(h.twoSteps)} Mt, ${steps ? `${pct(steps)} ${steps > 0 ? 'more' : 'less'} than` : 'about the same as'} today` },
      { label: '2050 with emission-free electricity as well', value: `${mt(h.allSteps)} Mt` },
    ] },
    { id: 'scenarios', label: 'Six scenarios', href: '/methodology/emissions-map#scenarios', link: 'What each scenario means', note: 'Mt CO₂e a year.',
      leaves: scenariosIn(rows).map((s) => ({ label: HEAT_SCENARIO_NAMES[s], value: years((y) => world(s, y)) })) },
    { id: 'regions', label: 'Regions', href: '/dashboard/emissions#topic=where-it-happens', link: 'Map and ranking', note: `Mt CO₂e a year, scenario “${HEAT_SCENARIO_NAMES.BAU}”. The value for the Middle East is too low, because central cooling is missing in the Gulf states.`,
      leaves: rankAt(regions, 'BAU', 2025).map((r) => ({ label: r.name, value: years((y) => rankAt(regions, 'BAU', y).find((x) => x.code === r.code)!.total) })) },
    { id: 'refrigerants', label: 'Refrigerants by country', href: '/dashboard/emissions#topic=where-it-happens', link: 'Emissions by country', note: 'Share of refrigerants in the emissions of air conditioners in homes, 2025, for six large markets.',
      leaves: ac.filter((r) => COUNTRIES.includes(r.code) && r.total).sort((a, b) => b.refrigerant / b.total - a.refrigerant / a.total)
        .map((r) => ({ label: r.name, value: pct((r.refrigerant / r.total) * 100), why: r.certainty.why })) },
    { id: 'method', label: 'How we calculate', href: '/methodology/emissions-map#calculation', link: 'The method in detail', note: 'One method for all countries. National values are used where a source exists, and laws in force are counted.', leaves: [
      { label: 'Electricity emissions', value: 'Units × electricity use per unit × emissions per kWh, with the losses in the grid' },
      { label: 'Refrigerant emissions', value: 'Units × refrigerant in each unit × losses, by type of refrigerant and size of the unit' },
      { label: 'Use per unit', value: 'A published national figure where it passes our test, otherwise one formula with climate and income' },
    ] },
    { id: 'iea', label: 'Comparison with the IEA', href: '/methodology/emissions-map#upper-range', link: 'Why our values are high for this scenario', note: `Year 2050, scenario “${HEAT_SCENARIO_NAMES.BAU}”.`, leaves: [
      { label: 'Electricity for air conditioners and fans in homes', value: `About ${(Math.round(twh / 10) * 10).toLocaleString('en-GB')} TWh, ${gap ? `${pct(gap)} ${gap > 0 ? 'above' : 'below'}` : 'about the same as'} the IEA figure of about ${IEA_TWH_2050.toLocaleString('en-GB')} TWh` },
      { label: 'Number of air conditioners', value: `${(h.acStock2050 / 1e9).toFixed(1)} billion in homes. The IEA expects ${IEA_UNITS_2050} billion in all buildings` },
    ] },
    { id: 'certainty', label: 'How certain it is', href: '/methodology/emissions-map#certainty', link: 'Scores and weak points', note: 'The ranges apply if all countries were wrong in the same direction. They do not include the errors of the emissions per kWh and of the losses in the grid.', leaves: [
      { label: 'Range for 2025', value: range(h.rangeToday) },
      { label: 'Range for 2050 without new policies', value: range(h.range2050) },
      { label: 'Countries marked “uncertain”', value: `${new Set(rows.filter((r) => r.certainty_country_total === 'uncertain').map((r) => r.country_code)).size} for all three products together` },
    ] },
  ];
}
