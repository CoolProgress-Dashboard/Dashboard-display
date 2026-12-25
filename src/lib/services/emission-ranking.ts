import { jraiaRegionOf } from './dashboard-data';
import type { CertaintyFields } from './dashboard-types';

export type RankScenario = 'BAU' | 'KIP' | 'KIP_PLUS' | 'IEA' | 'NATIONAL' | 'NET_ZERO';
export type RankRow = CertaintyFields & {
  country_code: string; country_name: string; subsector?: string; year: number; scenario_name: string;
  direct_emission_mt: number; indirect_emission_mt: number; grid_zero_year?: number | null; national_target_year?: number | null;
};
/** label: published figure, rough estimate or uncertain; empty for groups of countries. why: only for uncertain */
export type Certainty = { label: string; why: string };
type Part = { electricity: number; refrigerant: number };
export type RankTable = Map<string, { name: string; clean: Set<number>; targets: Set<number>; noTarget: Set<string>; certainty: Certainty; values: Map<string, Part> }>;
export type Ranked = Part & { code: string; name: string; total: number; pct: number; rank: number; moved: number; baseline: number; clean: number[]; targets: number[]; noTarget: number; certainty: Certainty };

export const RANK_START = 2025;
export const REGION_NAMES: Record<string, string> = {
  CHN: 'China', ASIA_EX_JPCN: 'Rest of Asia', NAM: 'North America', MEA: 'Middle East', LAC: 'Latin America',
  AFR: 'Africa', JPN: 'Japan', EUR: 'Europe', OCE: 'Oceania',
};

export const EU27 = new Set('AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE'.split(' '));

const PRODUCT_WORDS: Record<string, string> = { AC: 'air conditioners', REF: 'refrigerators', FAN: 'fans' };
/** The reasons in the table ("1: AC: the latest published figure ...; 3: ...") in the words of the website */
export const plainReason = (reason: string | null | undefined): string => (reason ?? '').split(';').map((part) => {
  const [, no, product, text] = part.trim().match(/^(\d): (?:(AC|REF|FAN): )?(.*)$/) ?? [];
  const what = `${/refrigerant/.test(text ?? '') ? 'refrigerant emissions' : 'electricity use'}${product ? ` of ${PRODUCT_WORDS[product]}` : ''}`;
  return no === '1' ? `the latest published figure for the ${what} in homes is far from the result of our method, so our range was widened to include it`
    : no === '2' ? `our figure for the ${what} is above a published total that covers more than homes`
    : no === '3' ? 'the three products together would use more electricity than all homes are reported to use'
    : no === '4' ? 'central cooling of whole buildings is missing from the number of units, so the value is too low'
    : no === '5' ? 'the published electricity figure we use is far from what our formula gives'
    : part.trim();
}).join(', and ');

/** Label of a country: for one product, or for all three together */
export const certaintyOf = (r: CertaintyFields | undefined, oneProduct: boolean): Certainty => {
  const label = (oneProduct ? r?.certainty : r?.certainty_country_total) ?? '';
  return { label, why: label === 'uncertain' ? plainReason(oneProduct ? r?.uncertain_reason : r?.uncertain_reason_country_total) : '' };
};

/** Adds up all products once, by region or by country. The country view counts the EU as one entry instead of its 27 members.
 * Empty when a country has no region, so no partial ranking is shown. */
export function buildRankTable(
  rows: RankRow[], countries: { country_code: string; region?: string | null }[], by: 'region' | 'country',
): RankTable {
  const continent = new Map(countries.map((c) => [c.country_code, c.region]));
  const table: RankTable = new Map();
  const oneProduct = new Set(rows.map((r) => r.subsector)).size === 1;
  for (const r of rows) {
    if (r.year < RANK_START) continue;
    const code = by === 'country' ? (EU27.has(r.country_code) ? 'EU' : r.country_code) : jraiaRegionOf(r.country_code, continent.get(r.country_code));
    if (!code) return new Map();
    let entry = table.get(code);
    if (!entry) table.set(code, (entry = { name: code === 'EU' ? 'European Union*' : by === 'country' ? r.country_name : REGION_NAMES[code], clean: new Set(), targets: new Set(), noTarget: new Set(), certainty: by === 'country' && code !== 'EU' ? certaintyOf(r, oneProduct) : { label: '', why: '' }, values: new Map() }));
    if (r.grid_zero_year) entry.clean.add(Number(r.grid_zero_year));
    if (r.national_target_year) entry.targets.add(Number(r.national_target_year));
    else entry.noTarget.add(r.country_code);
    const key = `${r.scenario_name}|${r.year}`;
    const v = entry.values.get(key) ?? { electricity: 0, refrigerant: 0 };
    v.electricity += Number(r.indirect_emission_mt ?? 0);
    v.refrigerant += Number(r.direct_emission_mt ?? 0);
    entry.values.set(key, v);
  }
  return table;
}

const totalOf = (p?: Part) => (p ? p.electricity + p.refrigerant : 0);

/** Largest first; `moved` is the number of places gained (+) or lost (-) since 2025, 0 for values shown as below 0.1 Mt. */
export function rankAt(table: RankTable, scenario: RankScenario, year: number): Ranked[] {
  const order = (y: number) => [...table].map(([code, e]) => ({ code, total: totalOf(e.values.get(`${scenario}|${y}`)) }))
    .sort((a, b) => b.total - a.total || a.code.localeCompare(b.code)).map((x) => x.code);
  const start = new Map(order(RANK_START).map((c, i) => [c, i]));
  const now = order(year);
  const all = now.reduce((s, c) => s + totalOf(table.get(c)!.values.get(`${scenario}|${year}`)), 0);
  return now.map((code, i) => {
    const e = table.get(code)!;
    const p = e.values.get(`${scenario}|${year}`) ?? { electricity: 0, refrigerant: 0 };
    return {
      code, name: e.name, ...p, total: totalOf(p), pct: all ? (totalOf(p) / all) * 100 : 0, rank: i + 1, moved: totalOf(p) < 0.05 ? 0 : start.get(code)! - i,
      baseline: totalOf(e.values.get(`BAU|${year}`)), clean: [...e.clean].sort(), targets: [...e.targets].sort(), noTarget: e.noTarget.size, certainty: e.certainty,
    };
  });
}

/** Longest bar over all scenarios and all years up to `to`, so bars can be compared between these years. */
export const rankMax = (table: RankTable, to = Infinity): number =>
  Math.max(0, ...[...table.values()].flatMap((e) => [...e.values].filter(([k]) => Number(k.split('|')[1]) <= to).map(([, p]) => totalOf(p))));

export const lastYear = (table: RankTable): number =>
  Math.max(RANK_START, ...[...table.values()].flatMap((e) => [...e.values.keys()].map((k) => Number(k.split('|')[1]))));
