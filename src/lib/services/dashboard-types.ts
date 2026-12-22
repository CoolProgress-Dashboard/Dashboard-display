export type Country = {
  country_code: string;
  country_name: string;
  region?: string | null;
};

export type Pledge = {
  country_code: string;
  country_name?: string | null;
  signatory: number;
};

export type Kigali = {
  country_code: string;
  country_name?: string | null;
  kigali_party: number;
  montreal_protocol_party: number;
  group_type?: string | null;
  [key: string]: unknown; // allow extra columns from select=*
};

export type KigaliGroupSchedule = {
  group_type: string;
  group_display_name: string;
  baseline_description?: string | null;
  freeze_year?: number | null;
  step1_year?: number | null; step1_pct?: number | null;
  step2_year?: number | null; step2_pct?: number | null;
  step3_year?: number | null; step3_pct?: number | null;
  step4_year?: number | null; step4_pct?: number | null;
  step5_year?: number | null; step5_pct?: number | null;
};

export type KigaliCountryOverride = {
  country_code: string;
  group_type: string;
  freeze_year?: number | null;
  step1_year?: number | null; step1_pct?: number | null;
  step2_year?: number | null; step2_pct?: number | null;
  step3_year?: number | null; step3_pct?: number | null;
  step4_year?: number | null; step4_pct?: number | null;
  step5_year?: number | null; step5_pct?: number | null;
  notes?: string | null;
};

export type Meps = {
  country_code: string;
  country_name?: string | null;
  policy_name?: string | null;
  equipment_type?: string | null;
  requirement_type?: string | null;
  policy_instrument?: string | null;
  status?: string | null;
  year_adopted?: number | null;
  year_revised?: number | null;
  region?: string | null;
  notes?: string | null;
};

export type AccessRecord = {
  id?: number;
  country_code: string;
  country_name?: string | null;
  region?: string | null;
  impact_category?: string | null;
  population_category?: string | null;
  impact_level?: string | null;
  gender_type?: string | null;
  year: number;
  population_without_cooling: number;
};

export type AccessFilters = {
  year: number;
  impactLevels: string[];
  populationCategories: string[];
  region: string;
  country: string;
};

export type EmissionsRecord = {
  country_code: string;
  country_name?: string | null;
  region?: string | null;
  year: number;
  scenario_code: string;
  appliance_category: string;
  total_emissions?: number | null;
  direct_emissions?: number | null;
  indirect_emissions?: number | null;
};

export type NdcTrackerRecord = {
  country_code: string;
  country_name?: string | null;
  continent?: string | null;
  subregion?: string | null;
  annex_status?: string | null;
  ndc_type: string;
  category: string;
  mention_status?: string | null;
  mention_value?: number | null;
};

export type NcapRecord = {
  id: number;
  country_code: string;
  country_name: string;
  year?: number | null;
  long_term_goal?: number | null;
  sectoral_targets?: number | null;
  energy_consumed_twh?: number | null;
  ghg_emissions_mtco2e?: number | null;
  cooling_access_vulnerability?: number | null;
  energy_efficiency_demand_reduction?: number | null;
  refrigerant_management?: number | null;
  remarks?: string | null;
  policy_available_pdf?: string | null;
  // PO-26/27/28: proposed columns (sql/ncap_links_equivalents.sql). Optional so
  // the UI keeps working on today's table, where they do not exist yet.
  plan_type?: string | null; // 'ncap' | 'equivalent'
  plan_name?: string | null;
  plan_status?: string | null; // 'adopted' | 'in_development' | 'integrated' | 'none'
  document_url?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  verified_on?: string | null;
};

export type DashboardData = {
  countries: Country[];
  pledge: Pledge[];
  kigali: Kigali[];
  kigaliGroupSchedules: KigaliGroupSchedule[];
  kigaliCountryOverrides: KigaliCountryOverride[];
  meps: Meps[];
  access: AccessRecord[];
  accessForecast: AccessForecastRecord[];
  ndc: unknown[];
  emissions: EmissionsRecord[];
  ndcTracker: NdcTrackerRecord[];
  ncap: NcapRecord[];
  claspEnergy: ClaspEnergyRecord[];
  subcool: SubcoolRecord[];
  regions: RegionRecord[];
  refrigerants: RefrigerantRecord[];
  acInverterShare: AcInverterRecord[];
  acGrowthData: AcGrowthRecord[];
  coolingMilestones: CoolingMilestoneRecord[];
  applianceTimeseries: ApplianceTimeseriesRecord[];
  peakLoadData: PeakLoadRecord[];
  countrySpotlights: CountrySpotlightRecord[];
  mepsTimeline: MepsTimelineRecord[];
  mepsLevels: MepsLevelRecord[];
  accessCountryPct: AccessCountryPct[];
};

export type EmissionsFilters = {
  scenario: string;
  year: number;
  appliance: string;
};

export type NdcFilters = {
  type: string;
  category: string;
};

// CLASP Energy Consumption data (for Fans, AC, Refrigerators)
export type ClaspEnergyRecord = {
  id: number;
  country_code: string;
  country_name: string;
  year: number;
  appliance: string; // "Air Conditioning", "Ceiling and Portable Fans", "Refrigerator-Freezers"
  // BAU scenario
  bau_final_energy_twh?: number | null;
  bau_primary_energy_twh?: number | null;
  bau_co2_mt?: number | null;
  // Green Buildings scenario
  gb_final_energy_twh?: number | null;
  gb_co2_mt?: number | null;
  gb_annual_co2_red_mt?: number | null;
  gb_cumul_co2_red_mt?: number | null;
  // Net Zero Homes scenario
  nzh_final_energy_twh?: number | null;
  nzh_co2_mt?: number | null;
  nzh_annual_co2_red_mt?: number | null;
  nzh_cumul_co2_red_mt?: number | null;
  // Best Available Technology scenario
  bat_final_energy_twh?: number | null;
  bat_co2_mt?: number | null;
  bat_annual_co2_red_mt?: number | null;
  bat_cumul_co2_red_mt?: number | null;
  // Net-zero grid variants (true grid decarbonization)
  bat_co2_nzg_mt?: number | null;
  bat_cumul_co2_red_nzg_mt?: number | null;
  // Stock info
  appliance_units_in_use?: number | null;
  appliance_ownership_rate?: number | null;
};

// Global Model Subcool data (for AC and Refrigeration with direct/indirect emissions)
export type SubcoolRecord = {
  id: number;
  scenario_id: number;
  scenario_name: string; // "BAU", "KIP"
  country_code: string;
  country_name: string;
  subsector_id: number;
  subsector: string; // "Split residential air conditioners", "Domestic refrigeration"
  year: number;
  indirect_emission_mt?: number | null;
  direct_emission_mt?: number | null;
  stock?: number | null;
  unit_sales?: number | null;
  sales_value?: number | null;
  ec_gwh?: number | null;
};

// Region mapping
export type RegionRecord = {
  id: number;
  country_code: string;
  region?: string | null;
  subregion?: string | null;
  continent?: string | null;
};

// Extended filters for new emissions view
export type EmissionsViewFilters = {
  year: number;
  scenario: string;
  dataSource: 'clasp' | 'subcool';
  appliances: string[];
  emissionType: 'total' | 'direct' | 'indirect';
  region: string;
};

// Access to Cooling Forecast data (2025-2030)
export type AccessForecastRecord = {
  id?: number;
  country_code: string;
  country_name?: string | null;
  region?: string | null;
  impact_category?: string | null;
  population_category?: string | null;
  impact_level?: string | null;
  gender_type?: string | null;
  year: number;
  population_without_cooling: number;
};

// Refrigerant data with GWP values
export type RefrigerantRecord = {
  id: number;
  refrigerant_code: string;
  gwp_100_ar6: number;
  gwp_source?: string | null;
  ref_type: string; // "HFC", "HCFC", "HFO", "NR"
  natural_refrigerant: boolean;
};

export type AcGrowthRecord = {
  id: number;
  year: number;
  stock_millions: number;
  is_projected: boolean;
  source?: string | null;
};

export type CoolingMilestoneRecord = {
  id: number;
  year: number;
  label: string;
  description?: string | null;
  appliance_type?: string | null;
};

export type ApplianceTimeseriesRecord = {
  id: number;
  year: number;
  appliance_type: string;
  scenario: string;
  stock_millions: number;
  energy_twh: number;
  indirect_emission_mt: number;
  direct_emission_mt: number;
  total_emission_mt: number;
  is_projected: boolean;
  source?: string | null;
  source_url?: string | null;
};

export type PeakLoadRecord = {
  id: number;
  country: string;
  country_code?: string | null;
  baseline_year?: number | null;
  baseline_percent: number;
  projected_year?: number | null;
  projected_percent?: number | null;
  source?: string | null;
  is_global_avg: boolean;
};

export type RefrigerantBankRecord = {
  id: number;
  year: number;
  refrigerant: string;
  region: 'A5' | 'NA5';
  bank_tonnes: number;
};

// JRAIA World AC Demand: inverter rate and refrigerant class shares by region (RAC split-type).
// avg_gwp_ar6 is derived (A2L as R-32, HFC excl. A2L as R-410A, HCFC as R-22).
export type JraiaRegionalRecord = {
  id: number;
  year: number;
  region_code: string;
  region_name: string;
  equipment_group: string;
  inverter_pct: number | null;
  a2l_pct: number | null;
  hfc_pct: number | null;
  hcfc_pct: number | null;
  others_pct: number | null;
  avg_gwp_ar6: number | null;
  region_ac_demand_thousand_units: number | null;
  // Single split units only, the weight for global values (added on load, not a database column)
  split_demand_thousand_units?: number | null;
  units_value_kind: string | null;
  is_published: boolean;
  source_edition: string | null;
  source_url: string | null;
  notes: string | null;
};

export type CountrySpotlightRecord = {
  id: number;
  spotlight_id: string;
  name: string;
  region?: string | null;
  flag_emoji?: string | null;
  narrative?: string | null;
  meps_status?: string | null;
  dominant_refrigerant?: string | null;
  key_challenge?: string | null;
  source?: string | null;
  stats?: any;
};

// MEPS stringency timeline (one row per country/appliance/year)
export type MepsTimelineRecord = {
  id: number;
  country_code: string;
  country_name: string;
  appliance_type: string;
  year: number;
  meps_level_national?: number | null;
  metric_name?: string | null;
  meps_level_cspf_equiv?: number | null;
  standard_version?: string | null;
  is_projected: boolean;
  source?: string | null;
  // v2 fields (meps_level_timeline_v2 / meps_timeline_v2.json, July 2026 review)
  status?: string | null;
  conversion?: string | null;
  conversion_source?: string | null;
  source_url?: string | null;
  notes?: string | null;
};

// MEPS current levels by country/appliance
export type MepsLevelRecord = {
  id: number;
  country_code: string;
  country_name: string;
  appliance_type: string;
  metric_name: string;
  metric_value?: number | null;
  cspf_equivalent?: number | null;
  eei_equivalent?: number | null;
  year_adopted?: number | null;
  year_revised?: number | null;
  is_mandatory?: boolean | null;
  standard_name?: string | null;
  notes?: string | null;
};

// SEforALL country-level population at risk (2024 summary)
export type AccessCountryPct = {
  country_code: string;
  country_name: string;
  national_pop?: number | null;    // col P: total national population
  total_at_risk?: number | null;   // D+E+F+G: all 4 risk groups combined
  pct_at_risk?: number | null;     // (D+E) / national_pop = high risk % (col Q)
  female_at_risk?: number | null;  // H+I+J+K: all 4 risk groups, female
  male_at_risk?: number | null;    // L+M+N+O: all 4 risk groups, male
  year?: number | null;
};

// AC inverter technology share data
export type AcInverterRecord = {
  id: number;
  region?: string | null;
  country_code: string;
  country_name: string;
  year_label?: string | null;
  year_start?: number | null;
  year_end?: number | null;
  inverter_pct?: number | null;
  non_inverter_pct?: number | null;
  confidence?: string | null;
  is_estimate?: boolean | null;
  scope_notes?: string | null;
  source_name?: string | null;
  source_url?: string | null;
};
