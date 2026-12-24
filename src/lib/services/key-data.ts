// key-data.ts - the tables on the page "Key Data Tables" and their csv files.
// Nothing is typed here: every figure comes from the same loaders and functions as the charts.
import { mt, HEAT_SCENARIO_NAMES } from '$lib/components/shared/config';
import { ncapCategoryOf, NCAP_LABELS } from '$lib/components/charts/NcapLookup.svelte';
import { missingProducts } from './dashboard-data';
import { rankAt, lastYear, RANK_START, type RankRow, type RankScenario, type RankTable } from './emission-ranking';
import type { ApplianceTimeseriesRecord, Country, Kigali, MepsTimelineRecord, NcapRecord, Pledge, RefrigerantBankRecord } from './dashboard-types';

export type Cell = string | number | null | undefined;
/** mt = megatons with one decimal, count = whole number, share = whole percent, link = web address,
 * short = short name on the page, full text in the csv file */
export type Column = { label: string; kind?: 'mt' | 'count' | 'share' | 'two' | 'link' | 'short' };
export type Table = { columns: Column[]; rows: Cell[][] };

const SCENARIOS: RankScenario[] = ['BAU', 'KIP', 'KIP_PLUS', 'IEA', 'NATIONAL', 'NET_ZERO'];
/** The scenarios in the data, none while they load */
export const scenariosIn = (rows: RankRow[]): RankScenario[] => {
  const have = new Set(rows.map((r) => r.scenario_name));
  return SCENARIOS.filter((s) => have.has(s));
};

/** The text on the page. The csv file has the same text without the separators for thousands. */
export function cellText(v: Cell, kind?: Column['kind']): string {
  if (v == null || v === '') return '';
  if (typeof v !== 'number') return kind === 'short' ? String(v).split(/[,;]| \((?!EU\))/)[0] : String(v);
  if (kind === 'mt') return mt(v);
  if (kind === 'share') return v > 0 && v < 1 ? 'below 1' : String(Math.round(v));
  if (kind === 'two') return v.toFixed(2);
  if (kind === 'count') return Math.round(v).toLocaleString('en-GB');
  return String(v); // years
}

export function toCsv({ columns, rows }: Table, source: string): string {
  const quote = (s: string) => {
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // a text is never read as a formula
    return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  const lines = [
    columns.map((c) => quote(c.label)),
    ...rows.map((r) => r.map((v, i) => (typeof v === 'number' ? cellText(v, columns[i].kind).replaceAll(',', '') : quote(cellText(v))))),
    [],
    [quote(source)],
  ];
  return '\uFEFF' + lines.map((l) => l.join(',')).join('\r\n') + '\r\n'; // the first character tells Excel to read CO₂ correctly
}

/** Every fifth year from 2025 to the last year in the data */
export const tableYears = (table: RankTable): number[] => {
  const years: number[] = [];
  for (let y = RANK_START; y <= lastYear(table); y += 5) years.push(y);
  return years;
};

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** `certainty` adds how well each figure is supported and why it is uncertain (only for countries) */
export const placesTable = (table: RankTable, scenario: RankScenario, year: number, place: string, certainty = false): Table => ({
  columns: [{ label: place }, ...(certainty ? [{ label: 'Certainty' }] : []), { label: 'Electricity emissions, Mt CO₂e', kind: 'mt' }, { label: 'Refrigerant emissions, Mt CO₂e', kind: 'mt' }, { label: 'Total, Mt CO₂e', kind: 'mt' }, { label: 'Share of the world, %', kind: 'share' }, ...(certainty ? [{ label: 'Why it is uncertain' }] : [])],
  rows: rankAt(table, scenario, year).map((r) => [r.name.replace('*', ''), ...(certainty ? [upper(r.certainty.label) || 'Group of countries'] : []), r.electricity, r.refrigerant, r.total, r.pct, ...(certainty ? [upper(r.certainty.why)] : [])]),
});

/** Which countries lack a product, so that a partial total is never shown without a word. `product` keeps only the gaps of one product. */
export function missingNote(rows: Pick<RankRow, 'country_name' | 'subsector'>[], product = ''): string {
  const have = new Map<string, Set<string>>();
  for (const r of rows) have.set(r.country_name, (have.get(r.country_name) ?? new Set()).add(r.subsector ?? ''));
  const gaps = new Map<string, string[]>();
  for (const [name, products] of [...have].sort((a, b) => a[0].localeCompare(b[0]))) {
    const missing = missingProducts(products);
    if (missing && missing.includes(product)) gaps.set(missing, [...(gaps.get(missing) ?? []), name]);
  }
  const parts = [...gaps].sort((a, b) => b[0].length - a[0].length).map(([what, names]) => `no ${what} for ${names.join(', ')}`);
  return parts.length ? `Some figures are missing, so these totals are too low: ${parts.join('; ')}.` : '';
}

export function scenarioTable(table: RankTable, scenarios: RankScenario[]): Table {
  const years = tableYears(table);
  return {
    columns: [{ label: 'Scenario' }, ...years.map((y) => ({ label: `${y}, Mt CO₂e`, kind: 'mt' as const }))],
    rows: table.size ? scenarios.map((s) => [HEAT_SCENARIO_NAMES[s], ...years.map((y) => rankAt(table, s, y).reduce((t, r) => t + r.total, 0))]) : [],
  };
}

const PRODUCT: Record<string, string> = { AC: 'Air conditioners', DomRef: 'Refrigerators', Fans: 'Fans' };
export const unitsTable = (series: ApplianceTimeseriesRecord[]): Table => ({
  columns: [{ label: 'Product' }, { label: 'Year' }, { label: 'Units in use, million', kind: 'count' }, { label: 'Electricity, TWh', kind: 'count' }, { label: 'Electricity emissions, Mt CO₂e', kind: 'mt' }, { label: 'Refrigerant emissions, Mt CO₂e', kind: 'mt' }, { label: 'Total, Mt CO₂e', kind: 'mt' }],
  rows: Object.keys(PRODUCT).flatMap((p) => series.filter((r) => r.appliance_type === p && r.year % 5 === 0).sort((a, b) => a.year - b.year)
    .map((r) => [PRODUCT[p], r.year, r.stock_millions, r.energy_twh, r.indirect_emission_mt, r.direct_emission_mt, r.total_emission_mt])),
});

const STATUS: Record<string, string> = {
  in_force: 'In force', superseded: 'Replaced by a later level', adopted_future: 'Adopted, starts later',
  adopted_future_estimated: 'Estimate, limits not published yet', regional_approved: 'Approved by the region, not yet national law',
  endorsed_target: 'Regional target, not a binding standard',
};
/** Same rows as the lines in MepsLevelChart. The U4E lines are recommendations and stay on the chart. */
export const efficiencyTable = (rows: MepsTimelineRecord[], product: 'AC' | 'Refrigerator', thisYear = new Date().getFullYear()): Table => ({
  columns: [{ label: 'Country or region' }, { label: 'Start year' }, product === 'AC' ? { label: 'Minimum level (CSPF)', kind: 'two' } : { label: 'Maximum level (index)', kind: 'count' },
    { label: 'Status' }, { label: 'Conversion' }, { label: 'Standard', kind: 'short' }, { label: 'Source', kind: 'link' }],
  rows: rows.filter((r) => r.appliance_type === product && !r.country_code.startsWith('U4E') && r.meps_level_cspf_equiv != null)
    .sort((a, b) => a.country_name.localeCompare(b.country_name) || a.year - b.year)
    .map((r) => {
      const c = r.conversion ?? '';
      const standard = (r.standard_version ?? '').replace(/^Reg /, 'Regulation ');
      // A future level whose start year is already here: the data give no confirmed day, so neither does the table
      const open = r.status === 'adopted_future' && r.year <= thisYear;
      return [r.country_name, r.year, Number(r.meps_level_cspf_equiv), open ? 'Adopted, start date to be confirmed' : STATUS[r.status ?? ''] ?? '',
        /ESTIMATED|probable/.test(c) ? 'Estimate' : /approximat|fixed-speed/.test(c) ? 'Approximate' : /^(1:1|native|Index)/.test(c) || !c ? 'None needed' : 'Converted from the national unit',
        open ? cellText(standard, 'short') : standard, r.source_url];
    }),
});

// The six refrigerants of the chart in KigaliPillar; the others are not shown on the website
const BANK_GASES = new Set(['HCFC-22', 'HFC-134a', 'HFC-32', 'HFC-125', 'HFC-143a', 'HFC-152a']);
/** Same sum as the chart on the refrigerant bank */
export function bankTable(all: RefrigerantBankRecord[]): Table {
  const rows = all.filter((r) => BANK_GASES.has(r.refrigerant));
  const years = [...new Set(rows.map((r) => r.year))].sort((a, b) => a - b);
  const sum = (gas: string, y: number) => rows.reduce((t, r) => t + (r.refrigerant === gas && r.year === y ? Number(r.bank_tonnes ?? 0) : 0), 0);
  const last = years[years.length - 1];
  return {
    columns: [{ label: 'Refrigerant' }, ...years.map((y) => ({ label: `${y}, tonnes`, kind: 'count' as const }))],
    rows: [...new Set(rows.map((r) => r.refrigerant))].sort((a, b) => sum(b, last) - sum(a, last)).map((g) => [g, ...years.map((y) => sum(g, y))]),
  };
}

export const plansTable = (ncap: NcapRecord[]): Table => ({
  columns: [{ label: 'Country' }, { label: 'Status' }, { label: 'Year' }, { label: 'Plan' }, { label: 'Document', kind: 'link' }],
  rows: ncap.flatMap((r) => {
    const cat = ncapCategoryOf(r);
    return cat ? [[r.country_name, NCAP_LABELS[cat].replace('NCAP', 'National Cooling Action Plan'), r.year ?? 'Not stated', r.plan_name, r.document_url]] : [];
  }).sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
});

/** Every country that signed the pledge or ratified the Kigali Amendment */
export function treatiesTable(countries: Country[], pledge: Pledge[], kigali: Kigali[]): Table {
  const signed = new Set(pledge.filter((p) => p.signatory === 1).map((p) => p.country_code));
  const ratified = new Set(kigali.filter((k) => k.kigali_party === 1).map((k) => k.country_code));
  const names = new Map<string, string>([...pledge, ...kigali, ...countries].filter((c) => c.country_name).map((c) => [c.country_code, String(c.country_name)]));
  return {
    columns: [{ label: 'Country or economy' }, { label: 'Signed the Global Cooling Pledge' }, { label: 'Ratified the Kigali Amendment' }],
    rows: [...new Set([...signed, ...ratified])].map((c) => [names.get(c) ?? c, signed.has(c) ? 'Yes' : 'No', ratified.has(c) ? 'Yes' : 'No'])
      .sort((a, b) => a[0].localeCompare(b[0])),
  };
}
