import type {
  AccessCountryPct,
  AccessFilters,
  AccessForecastRecord,
  AccessRecord,
  AcGrowthRecord,
  AcInverterRecord,
  ApplianceTimeseriesRecord,
  ClaspEnergyRecord,
  CoolingMilestoneRecord,
  Country,
  CountrySpotlightRecord,
  DashboardData,
  EmissionsFilters,
  EmissionsRecord,
  Kigali,
  KigaliCountryOverride,
  Meps,
  MepsLevelRecord,
  MepsTimelineRecord,
  NcapRecord,
  NdcFilters,
  NdcTrackerRecord,
  PeakLoadRecord,
  Pledge,
  RefrigerantRecord,
  RegionRecord,
  SubcoolRecord
} from './dashboard-types';

const fetchTable = async <T>(
  url: string,
  key: string,
  table: string,
  columns = '*',
  filter = '',
  limit = 1000
): Promise<T[]> => {
  const batchSize = 1000;
  // Pages are fetched in parallel. Without a fixed order the database may repeat or skip rows between pages,
  // which silently changes every total. The view has no id, so it is sorted by the columns that identify a row.
  const order = limit <= batchSize ? '' :
    `&order=${table === 'v_emissions_summary' ? 'country_code,year,scenario_code,appliance_category' : 'id'}`;
  const endpoint = (offset: number) =>
    `${url}/rest/v1/${table}?select=${columns}${filter}${order}&limit=${batchSize}&offset=${offset}`;

  // First request — include Prefer: count=exact so Supabase returns the total
  // row count in the Content-Range header (e.g. "0-999/15432").
  const firstRes = await fetch(endpoint(0), {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' }
  });
  if (!firstRes.ok) {
    const body = await firstRes.text().catch(() => '');
    throw new Error(`Failed to fetch ${table}: ${firstRes.status} ${body}`);
  }

  const firstBatch: T[] = await firstRes.json();

  // Parse total from Content-Range: "0-999/15432"
  const contentRange = firstRes.headers.get('Content-Range') ?? '';
  const totalMatch = contentRange.match(/\/(\d+)$/);
  const totalRows = totalMatch ? parseInt(totalMatch[1], 10) : firstBatch.length;
  const effectiveLimit = Math.min(limit, totalRows);

  if (firstBatch.length >= effectiveLimit) {
    return firstBatch.slice(0, effectiveLimit);
  }

  // Build the list of remaining page offsets and fetch them all in parallel
  // instead of sequentially — turns N round-trips into 2 (first + all others).
  const remainingOffsets: number[] = [];
  for (let offset = batchSize; offset < effectiveLimit; offset += batchSize) {
    remainingOffsets.push(offset);
  }

  const remainingBatches = await Promise.all(
    remainingOffsets.map(async (offset) => {
      const res = await fetch(endpoint(offset), {
        headers: { apikey: key, Authorization: `Bearer ${key}` }
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`Failed to fetch ${table} at offset ${offset}: ${res.status} ${body}`);
      }
      return res.json() as Promise<T[]>;
    })
  );

  return ([firstBatch, ...remainingBatches] as T[][]).flat().slice(0, effectiveLimit);
};

export const createDefaultData = (): DashboardData => ({
  countries: [],
  pledge: [],
  kigali: [],
  meps: [],
  access: [],
  accessForecast: [],
  ndc: [],
  emissions: [],
  ndcTracker: [],
  ncap: [],
  claspEnergy: [],
  subcool: [],
  regions: [],
  refrigerants: [],
  acInverterShare: [],
  acGrowthData: [],
  coolingMilestones: [],
  applianceTimeseries: [],
  peakLoadData: [],
  countrySpotlights: [],
  mepsTimeline: [],
  mepsLevels: [],
  kigaliGroupSchedules: [],
  kigaliCountryOverrides: [],
  accessCountryPct: []
});

const safeFetch = async <T>(
  url: string,
  key: string,
  table: string,
  columns: string,
  filter = '',
  limit = 1000
): Promise<T[]> => {
  try {
    return await fetchTable<T>(url, key, table, columns, filter, limit);
  } catch (err) {
    console.error(`[Dashboard] Failed to load "${table}":`, err);
    return [];
  }
};

// Loads refrigerant bank data for the 4 chart years (small table — 48 rows).
export const loadRefrigerantBankData = async (
  url: string,
  key: string
): Promise<import('./dashboard-types').RefrigerantBankRecord[]> => {
  return safeFetch<import('./dashboard-types').RefrigerantBankRecord>(
    url, key, 'refrigerant_bank_data',
    'id,year,refrigerant,region,bank_tonnes',
    '&year=in.(2015,2020,2025,2030)'
  );
};

// Verified JRAIA 2017 actual regional room AC demand weights (thousand units)
// Source: JRAIA, Estimates of World Air Conditioner Demand (2019 edition, S4-2019; World total 96,405k).
// Staged in sql/jraia_2017_demand_weights_2026-12-20.sql; enriched on this branch so 2017 global
// weighting works without mutating production Supabase before merge to main.
export const JRAIA_2017_DEMAND_K: Record<string, number> = {
  CHN: 43487,
  JPN: 8924,
  ASIA_EX_JPCN: 15983,
  EUR: 5943,
  MEA: 4422,
  NAM: 8133,
  OCE: 1097,
  LAC: 6089,
  AFR: 2327,
};

// JRAIA demand for single split units (thousand units), the product group the inverter and refrigerant shares describe.
// Used as weight for global values, so window units (84% of North America's residential demand in 2024) do not count.
// Source: JRAIA, Estimates of World Air Conditioner Demand, editions 2019 (2017), 2024 (2021, 2022), 2026 (2023, 2024),
// column "Split-type (single)". Japan: total, JRAIA gives no breakdown.
export const JRAIA_SPLIT_DEMAND_K: Record<number, Record<string, number>> = {
  2017: { CHN: 40600, JPN: 8924, ASIA_EX_JPCN: 13956, EUR: 5202, MEA: 2405, NAM: 586, OCE: 1006, LAC: 4816, AFR: 1985 },
  2021: { CHN: 35174, JPN: 9373, ASIA_EX_JPCN: 14507, EUR: 6970, MEA: 2123, NAM: 854, OCE: 1109, LAC: 4997, AFR: 2788 },
  2022: { CHN: 36491, JPN: 9059, ASIA_EX_JPCN: 16328, EUR: 7453, MEA: 2671, NAM: 1137, OCE: 1129, LAC: 5523, AFR: 2855 },
  2023: { CHN: 40617, JPN: 8784, ASIA_EX_JPCN: 18531, EUR: 7480, MEA: 2492, NAM: 1038, OCE: 1034, LAC: 5803, AFR: 2949 },
  2024: { CHN: 43844, JPN: 9354, ASIA_EX_JPCN: 21609, EUR: 7344, MEA: 3793, NAM: 1094, OCE: 1049, LAC: 6008, AFR: 3023 },
};

// 2025: no split figures here (JRAIA figures stay out of this public code), so the household demand from the table is the weight.
// It gives the same rounded shares and an average GWP about 2 points higher.
export const applyJraiaSplitWeights = (
  rows: import('./dashboard-types').JraiaRegionalRecord[]
): import('./dashboard-types').JraiaRegionalRecord[] =>
  rows.map((row) => ({ ...row, split_demand_thousand_units: JRAIA_SPLIT_DEMAND_K[row.year]?.[row.region_code] ?? row.region_ac_demand_thousand_units }));

export function applyJraia2017DemandWeights(
  rows: import('./dashboard-types').JraiaRegionalRecord[]
): import('./dashboard-types').JraiaRegionalRecord[] {
  return rows.map((row) => {
    if (
      row.year === 2017 &&
      row.region_ac_demand_thousand_units == null &&
      JRAIA_2017_DEMAND_K[row.region_code] != null
    ) {
      return {
        ...row,
        region_ac_demand_thousand_units: JRAIA_2017_DEMAND_K[row.region_code],
        units_value_kind: row.units_value_kind ?? 'actual',
      };
    }
    return row;
  });
}

// Loads JRAIA regional inverter and refrigerant-class series (split room ACs, 54 rows).
export const loadJraiaRegionalData = async (
  url: string,
  key: string
): Promise<import('./dashboard-types').JraiaRegionalRecord[]> => {
  const rows = await safeFetch<import('./dashboard-types').JraiaRegionalRecord>(
    url, key, 'jraia_inverter_refrigerant_regional',
    'id,year,region_code,region_name,equipment_group,inverter_pct,a2l_pct,hfc_pct,hcfc_pct,others_pct,avg_gwp_ar6,region_ac_demand_thousand_units,units_value_kind,is_published,source_edition,source_url,notes',
    '&equipment_group=eq.RAC%20Split-Type'
  );
  return applyJraiaSplitWeights(applyJraia2017DemandWeights(rows));
};

// Refrigerant emissions per scenario for the Kigali chart
export const loadSubcoolGlobalSummary = async (
  url: string,
  key: string
): Promise<{ scenario_name: string; year: number; direct_emission_mt: number }[]> =>
  coolingToSubcool(await loadCooling(url, key)).filter((r) => r.scenario_name !== 'NET_ZERO') as any;

// ── Corrected household cooling data (HEAT calculation, cooling_emissions_v2) ──────────────
// One row per country, year (2020 to 2050) and appliance. It replaces the two model tables below wherever
// they were read, so every page shows the same figures. The table must exist before this version goes online.
type CoolingRow = {
  country_code: string; country_name: string; appliance: 'AC' | 'REF' | 'FAN'; year: number; stock: number; energy_twh: number;
  indirect_mt: number; indirect_nz_mt: number; share_gb: number; share_bat: number;
  direct_bau_mt: number; direct_kip_mt: number; direct_kip_plus_mt: number;
  grid_zero_year: number; national_target_year: number | null;
};
const COOLING_COLUMNS = 'country_code,country_name,appliance,year,stock,energy_twh,indirect_mt,indirect_nz_mt,share_gb,share_bat,direct_bau_mt,direct_kip_mt,direct_kip_plus_mt,grid_zero_year,national_target_year';
const CLASP_NAME = { AC: 'Air Conditioning', REF: 'Refrigerator-Freezers', FAN: 'Ceiling and Portable Fans' };
const SUBSECTOR_NAME = { AC: 'Split residential air conditioners', REF: 'Domestic refrigeration', FAN: 'Ceiling and portable fans' };

let coolingCache: Promise<CoolingRow[]> | null = null;
// All rows are loaded once per visit; a failed load is not kept, so the next call tries again
const loadCooling = (url: string, key: string): Promise<CoolingRow[]> =>
  (coolingCache ??= safeFetch<CoolingRow>(url, key, 'cooling_emissions_v2', COOLING_COLUMNS, '', 50000).then((rows) => {
    if (!rows.length) coolingCache = null;
    return rows;
  }));

/** Electricity view: baseline, two efficiency levels and the emission-free grid */
export const coolingToClasp = (rows: CoolingRow[]): ClaspEnergyRecord[] => rows.map((r) => ({
  country_code: r.country_code, country_name: r.country_name, year: r.year, appliance: CLASP_NAME[r.appliance],
  appliance_units_in_use: r.stock,
  bau_final_energy_twh: r.energy_twh, gb_final_energy_twh: r.energy_twh * r.share_gb, bat_final_energy_twh: r.energy_twh * r.share_bat,
  bau_co2_mt: r.indirect_mt, gb_co2_mt: r.indirect_mt * r.share_gb, bat_co2_mt: r.indirect_mt * r.share_bat,
  nz_co2_mt: r.indirect_nz_mt, bat_co2_nzg_mt: r.indirect_nz_mt * r.share_bat,
}) as unknown as ClaspEnergyRecord);

/** Refrigerant view: one row per scenario. Net zero = Kigali+ refrigerants with emission-free electricity. */
export const coolingToSubcool = (rows: CoolingRow[]): SubcoolRecord[] => rows.flatMap((r) =>
  ([['BAU', r.direct_bau_mt, r.indirect_mt], ['KIP', r.direct_kip_mt, r.indirect_mt],
    ['KIP_PLUS', r.direct_kip_plus_mt, r.indirect_mt], ['NET_ZERO', r.direct_kip_plus_mt, r.indirect_nz_mt]] as const)
    .map(([scenario_name, direct_emission_mt, indirect_emission_mt]) => ({
      scenario_name, direct_emission_mt, indirect_emission_mt, country_code: r.country_code, country_name: r.country_name,
      year: r.year, subsector: SUBSECTOR_NAME[r.appliance],
      grid_zero_year: r.grid_zero_year, national_target_year: r.national_target_year,
    }) as unknown as SubcoolRecord));

// ── Regions ranked by the emissions of home air conditioners ──────────────
export type RegionWeight = { code: string; electricity: number; refrigerant: number; total: number; pct: number };
// Countries as in JRAIA's demand report (August 2026), which counts Turkey in Europe (Cyprus: 2022 edition).
// Countries it does not name: Middle East by the list below, all others by continent (HEAT).
const MIDDLE_EAST = new Set(['ARE', 'BHR', 'IRN', 'IRQ', 'ISR', 'JOR', 'KWT', 'LBN', 'OMN', 'PSE', 'QAT', 'SAU', 'SYR', 'YEM']);
const CONTINENT: Record<string, string> = { Africa: 'AFR', Americas: 'LAC', Asia: 'ASIA_EX_JPCN', Europe: 'EUR', Oceania: 'OCE' };
const jraiaRegionOf = (code: string, continent: string | null | undefined): string | undefined =>
  code === 'CHN' || code === 'JPN' ? code
  : code === 'USA' || code === 'CAN' ? 'NAM'
  : code === 'TUR' || code === 'CYP' ? 'EUR'
  : MIDDLE_EAST.has(code) ? 'MEA'
  : CONTINENT[continent ?? ''];

/** Sum per region, largest first. Empty when a country has no region, so that no partial ranking is ever shown. */
export function rankRegions(
  rows: { country_code: string; indirect_mt: number; direct_bau_mt: number }[],
  countries: { country_code: string; region?: string | null }[],
): RegionWeight[] {
  const continent = new Map(countries.map(c => [c.country_code, c.region]));
  const sums = new Map<string, { electricity: number; refrigerant: number }>();
  for (const r of rows) {
    const code = jraiaRegionOf(r.country_code, continent.get(r.country_code));
    if (!code) return [];
    const s = sums.get(code) ?? { electricity: 0, refrigerant: 0 };
    s.electricity += Number(r.indirect_mt ?? 0);
    s.refrigerant += Number(r.direct_bau_mt ?? 0);
    sums.set(code, s);
  }
  const all = [...sums.values()].reduce((t, s) => t + s.electricity + s.refrigerant, 0);
  return [...sums].map(([code, s]) => ({ code, ...s, total: s.electricity + s.refrigerant, pct: ((s.electricity + s.refrigerant) / all) * 100 }))
    .sort((a, b) => b.total - a.total);
}

export const REGION_WEIGHT_YEAR = 2025;
export const loadRegionWeights = async (url: string, key: string): Promise<RegionWeight[]> => {
  const [rows, countries] = await Promise.all([
    safeFetch<CoolingRow>(url, key, 'cooling_emissions_v2', 'country_code,indirect_mt,direct_bau_mt', `&appliance=eq.AC&year=eq.${REGION_WEIGHT_YEAR}`),
    safeFetch<Country>(url, key, 'countries', 'country_code,country_name,region'),
  ]);
  return rankRegions(rows, countries);
};

export type CountryPledgeData = { start: number; bau: number; best: number; clean: number };

// One country's household cooling emissions (Mt CO2e) in 2022 and 2050, for CountryPledgeChart.
// null when one of the parts is missing, so that no partial sum is ever shown.
export const loadCountryPledgeData = async (url: string, key: string, code: string): Promise<CountryPledgeData | null> => {
  const where = `&country_code=eq.${encodeURIComponent(code)}&year=in.(2022,2050)`;
  const rows = await safeFetch<CoolingRow>(url, key, 'cooling_emissions_v2', COOLING_COLUMNS, where);
  return sumCountryPledge(coolingToClasp(rows) as any, coolingToSubcool(rows) as any);
};

export function sumCountryPledge(
  power: { year: number; bau_co2_mt: number; bat_co2_mt: number; bat_co2_nzg_mt: number }[],
  leaks: { year: number; scenario_name: string; direct_emission_mt: number }[],
): CountryPledgeData | null {
  const p = (y: number) => power.filter(r => r.year === y);
  const l = (y: number, s: string) => leaks.filter(r => r.year === y && r.scenario_name === s);
  const parts = [p(2022), p(2050), l(2022, 'BAU'), l(2050, 'BAU'), l(2050, 'KIP_PLUS')];
  if (parts.some(x => !x.length)) return null;
  const sum = (rows: any[], k: string) => rows.reduce((t, r) => t + Number(r[k] ?? 0), 0);
  const plus = sum(l(2050, 'KIP_PLUS'), 'direct_emission_mt');
  const d = {
    start: sum(p(2022), 'bau_co2_mt') + sum(l(2022, 'BAU'), 'direct_emission_mt'),
    bau: sum(p(2050), 'bau_co2_mt') + sum(l(2050, 'BAU'), 'direct_emission_mt'),
    best: sum(p(2050), 'bat_co2_mt') + plus,
    clean: sum(p(2050), 'bat_co2_nzg_mt') + plus,
  };
  return d.start > 0 ? d : null;
}

// Household cooling data for the Emissions page: electricity view and refrigerant view of the same rows
export const loadEmissionsHeavyData = async (
  url: string,
  key: string
): Promise<{ claspEnergy: ClaspEnergyRecord[]; subcool: SubcoolRecord[] }> => {
  const rows = await loadCooling(url, key);
  return { claspEnergy: coolingToClasp(rows), subcool: coolingToSubcool(rows) };
};

export const loadDashboardData = async (
  url: string,
  key: string
): Promise<DashboardData> => {
  // clasp_energy_consumption and global_model_subcool are intentionally excluded —
  // they require 60+ sequential requests. EmissionsPillar loads them lazily.
  const [countries, pledge, kigali, meps, access, accessForecast, emissions, ndcTracker, ncap, regions, refrigerants, acInverterShare, acGrowthData, coolingMilestones, applianceTimeseries, peakLoadData, countrySpotlights, kigaliCountryOverrides, accessCountryPct, mepsTimelineV2] =
    await Promise.all([
      safeFetch<Country>(url, key, 'countries', 'country_code,country_name,region'),
      safeFetch<Pledge>(url, key, 'global_cooling_pledge', 'country_code,country_name,signatory'),
      safeFetch<Kigali>(url, key, 'kip', 'country_code,kigali_party,montreal_protocol_party,group_type'),
      safeFetch<Meps>(
        url,
        key,
        'meps',
        'country_code,country_name,policy_name,equipment_type,requirement_type,policy_instrument,status,year_adopted,year_revised,region,notes'
      ),
      safeFetch<AccessRecord>(
        url,
        key,
        'access_to_cooling_seeforall',
        'id,country_code,country_name,region,impact_category,population_category,impact_level,gender_type,year,population_without_cooling',
        '',
        5000
      ),
      safeFetch<AccessForecastRecord>(
        url,
        key,
        'access_to_cooling_forecast',
        'id,country_code,country_name,region,impact_category,population_category,impact_level,gender_type,year,population_without_cooling',
        '',
        10000
      ),
      safeFetch<EmissionsRecord>(
        url,
        key,
        'v_emissions_summary',
        'country_code,country_name,region,year,scenario_code,appliance_category,total_emissions,direct_emissions,indirect_emissions',
        '',
        10000
      ),
      safeFetch<NdcTrackerRecord>(
        url,
        key,
        'ndc_tracker_clasp',
        'country_code,country_name,continent,subregion,annex_status,ndc_type,category,mention_status,mention_value',
        '',
        15000
      ),
      safeFetch<NcapRecord>(
        url,
        key,
        'ncap',
        // PO-26: select all columns (30 rows) so the proposed plan_type,
        // plan_name, plan_status, document_url and source columns
        // (sql/ncap_links_equivalents.sql) flow through as soon as they exist.
        // Naming them explicitly today would make PostgREST reject the query.
        '*'
      ),
      safeFetch<RegionRecord>(
        url,
        key,
        'regions',
        'id,country_code,region,subregion,continent'
      ),
      safeFetch<RefrigerantRecord>(
        url,
        key,
        'refrigerants',
        'id,refrigerant_code,gwp_100_ar6,gwp_source,ref_type,natural_refrigerant'
      ),
      safeFetch<AcInverterRecord>(
        url,
        key,
        'ac_inverter_share',
        'id,region,country_code,country_name,year_label,year_start,year_end,inverter_pct,non_inverter_pct,confidence,is_estimate,scope_notes,source_name,source_url'
      ),
      safeFetch<AcGrowthRecord>(url, key, 'ac_growth_data', 'id,year,stock_millions,is_projected,source'),
      safeFetch<CoolingMilestoneRecord>(url, key, 'cooling_milestones', 'id,year,label,description,appliance_type'),
      safeFetch<ApplianceTimeseriesRecord>(
        url,
        key,
        'appliance_timeseries',
        'id,year,appliance_type,scenario,stock_millions,energy_twh,indirect_emission_mt,direct_emission_mt,total_emission_mt,is_projected,source,source_url'
      ),
      safeFetch<PeakLoadRecord>(
        url,
        key,
        'peak_load_data',
        'id,country,country_code,baseline_year,baseline_percent,projected_year,projected_percent,source,is_global_avg'
      ),
      safeFetch<CountrySpotlightRecord>(
        url,
        key,
        'country_spotlights',
        'id,spotlight_id,name,region,flag_emoji,narrative,meps_status,dominant_refrigerant,key_challenge,source,stats'
      ),
      safeFetch<KigaliCountryOverride>(url, key, 'kigali_country_schedule_overrides',
        'country_code,group_type,freeze_year,step1_year,step1_pct,step2_year,step2_pct,step3_year,step3_pct,step4_year,step4_pct,step5_year,step5_pct,notes'),
      safeFetch<AccessCountryPct>(url, key, 'access_country_pct', 'country_code,country_name,national_pop,total_at_risk,pct_at_risk,female_at_risk,male_at_risk,year'),
      safeFetch<MepsTimelineRecord>(
        url,
        key,
        'meps_level_timeline_v2',
        'id,country_code,country_name,appliance_type,year,meps_level_national,metric_name,meps_level_cspf_equiv,standard_version,is_projected,source,status,conversion,conversion_source,source_url,notes'
      )
    ]);
  // meps_level_timeline_v2 holds the source-verified July 2026 review data.
  // If the table is missing or empty, MepsLevelChart falls back to the bundled
  // src/lib/data/meps_timeline_v2.json. The v1 table and JSON remain untouched.
  const mepsTimeline: MepsTimelineRecord[] = mepsTimelineV2 ?? [];
  const mepsLevels: MepsLevelRecord[] = [];

  return {
    countries,
    pledge,
    kigali,
    kigaliGroupSchedules: [],
    kigaliCountryOverrides: kigaliCountryOverrides ?? [],
    meps,
    access,
    accessForecast,
    emissions,
    ndcTracker,
    ncap,
    claspEnergy: [],  // loaded lazily by EmissionsPillar
    subcool: [],      // loaded lazily by EmissionsPillar
    regions,
    refrigerants,
    acInverterShare,
    acGrowthData,
    coolingMilestones,
    applianceTimeseries,
    peakLoadData,
    countrySpotlights,
    mepsTimeline,
    mepsLevels,
    accessCountryPct: accessCountryPct ?? [],
    ndc: []
  };
};

/** World totals per appliance and year without new policies, for ApplianceGrowthChart */
export const buildApplianceTimeseries = (
  claspEnergy: ClaspEnergyRecord[],
  subcool: SubcoolRecord[]
): ApplianceTimeseriesRecord[] => {
  const TYPE: Record<string, string> = { 'Air Conditioning': 'AC', 'Refrigerator-Freezers': 'DomRef', 'Ceiling and Portable Fans': 'Fans' };
  const LEAK_TYPE: Record<string, string> = { 'Split residential air conditioners': 'AC', 'Domestic refrigeration': 'DomRef' };
  const sums: Record<string, { type: string; year: number; stock: number; energy: number; indirect: number; direct: number }> = {};
  for (const r of claspEnergy) {
    const type = TYPE[r.appliance];
    if (!type) continue;
    const s = (sums[`${type}_${r.year}`] ??= { type, year: r.year, stock: 0, energy: 0, indirect: 0, direct: 0 });
    s.stock += r.appliance_units_in_use ?? 0;
    s.energy += r.bau_final_energy_twh ?? 0;
    s.indirect += r.bau_co2_mt ?? 0;
  }
  for (const r of subcool) {
    const s = sums[`${LEAK_TYPE[r.subsector ?? '']}_${r.year}`];
    if (s && r.scenario_name === 'BAU') s.direct += r.direct_emission_mt ?? 0;
  }
  return Object.values(sums).sort((a, b) => a.year - b.year).map((s, i) => ({
    id: i + 1,
    year: s.year,
    appliance_type: s.type,
    scenario: 'BAU',
    stock_millions: Math.round(s.stock / 1_000_000),
    energy_twh: Math.round(s.energy),
    indirect_emission_mt: s.indirect,
    direct_emission_mt: s.direct,
    total_emission_mt: s.indirect + s.direct,
    is_projected: s.year > 2025,
    source: 'HEAT calculation',
    source_url: '/methodology/emissions-map',
  }));
};

export const getEmissionsData = (
  data: DashboardData,
  filters: EmissionsFilters
): EmissionsRecord[] => {
  return data.emissions.filter(
    (record) =>
      record.scenario_code === filters.scenario &&
      record.year === filters.year &&
      (filters.appliance === 'all' || record.appliance_category === filters.appliance)
  );
};

export const getNdcRecord = (
  data: DashboardData,
  countryCode: string,
  filters: NdcFilters
): NdcTrackerRecord | undefined => {
  return data.ndcTracker.find(
    (record) =>
      record.country_code === countryCode &&
      record.ndc_type === filters.type &&
      record.category === filters.category
  );
};

export const getAccessData = (
  data: DashboardData,
  filters: AccessFilters
): AccessRecord[] => {
  return data.access.filter((record) => {
    // Year filter (required)
    if (record.year !== filters.year) return false;

    // Impact level filter (multi-select)
    if (
      filters.impactLevels.length > 0 &&
      record.impact_level &&
      !filters.impactLevels.includes(record.impact_level)
    ) {
      return false;
    }

    // Population category filter (multi-select)
    if (
      filters.populationCategories.length > 0 &&
      record.population_category &&
      !filters.populationCategories.includes(record.population_category)
    ) {
      return false;
    }

    // Region filter
    if (filters.region && record.region !== filters.region) {
      return false;
    }

    return true;
  });
};

export const getAccessDataBySource = (
  data: DashboardData,
  filters: AccessFilters,
  source: 'historical' | 'forecast'
): AccessRecord[] => {
  const sourceData = source === 'forecast' ? data.accessForecast : data.access;
  return sourceData.filter((record) => {
    // Global country filter
    if (filters.country && record.country_code !== filters.country) return false;
    if (record.year !== filters.year) return false;
    if (
      filters.impactLevels.length > 0 &&
      record.impact_level &&
      !filters.impactLevels.includes(record.impact_level)
    ) {
      return false;
    }
    if (
      filters.populationCategories.length > 0 &&
      record.population_category &&
      !filters.populationCategories.includes(record.population_category)
    ) {
      return false;
    }
    if (filters.region && record.region !== filters.region) {
      return false;
    }
    return true;
  });
};

export const getAccessKPIs = (filteredData: AccessRecord[]) => {
  const totalAtRisk = filteredData.reduce(
    (sum, r) => sum + (r.population_without_cooling || 0),
    0
  );
  const highImpactCountries = new Set(
    filteredData.filter((r) => r.impact_level === 'High').map((r) => r.country_code)
  ).size;
  const countriesCovered = new Set(filteredData.map((r) => r.country_code)).size;
  const regions = new Set(filteredData.map((r) => r.region).filter(Boolean)).size;

  return { totalAtRisk, highImpactCountries, countriesCovered, regions };
};
