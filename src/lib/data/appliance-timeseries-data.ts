// appliance-timeseries-data.ts - labels, milestones and short texts for ApplianceGrowthChart
// The figures come from the database (buildApplianceTimeseries in dashboard-data.ts). None are kept here.

export type ApplianceType = 'AC' | 'DomRef' | 'Fans';
export type ScenarioType = 'BAU' | 'DECARB';

export interface ApplianceTimeseriesPoint {
  year: number;
  appliance: ApplianceType;
  stockMillions: number;
  energyTwh: number;
  indirectEmissionMt: number;
  directEmissionMt: number;
  totalEmissionMt: number;
  scenario: ScenarioType;
  isProjected: boolean;
  source: string;
  sourceUrl: string;
}

export interface ApplianceMilestone {
  year: number;
  label: string;
  description: string;
  appliance?: ApplianceType | 'All';
}

export const applianceMilestones: ApplianceMilestone[] = [
  { year: 1987, label: 'Montreal Protocol', description: 'International treaty to phase out ozone-depleting substances (CFCs, HCFCs) used as refrigerants.', appliance: 'All' },
  { year: 2016, label: 'Kigali Amendment', description: 'Amendment to phase down HFCs by 80 to 85% by 2047. Could avoid 0.3 to 0.5\u00B0C of warming by 2100 (WMO/UNEP 2022).', appliance: 'All' },
  { year: 2018, label: 'IEA Future of Cooling', description: 'IEA report with a projection of about 5.4 billion air conditioners in all buildings by 2050.', appliance: 'AC' },
  { year: 2023, label: 'COP28 Global Cooling Pledge', description: '63 countries joined at the launch on 5 December 2023, committing to cut cooling emissions at least 68% below 2022 levels by 2050 and raise the efficiency of new ACs 50% by 2030.', appliance: 'All' },
  { year: 2025, label: 'About 2.4 billion ACs in all buildings', description: 'The IEA estimates about 2.4 billion air conditioners in all buildings in 2025 and expects about 5.4 billion by 2050. This chart covers homes only, all types, about 4.0 billion in 2050.', appliance: 'AC' },
];

// Appliance display metadata
export const APPLIANCE_META: Record<ApplianceType, { label: string; icon: string; color: string; colorRgba: string }> = {
  AC: { label: 'Air conditioners', icon: 'fa-solid fa-snowflake', color: '#2D7D5A', colorRgba: 'rgba(45, 125, 90,' },
  DomRef: { label: 'Refrigerators', icon: 'fa-solid fa-temperature-low', color: '#5A8FC2', colorRgba: 'rgba(90, 143, 194,' },
  Fans: { label: 'Fans', icon: 'fa-solid fa-fan', color: '#D4A843', colorRgba: 'rgba(212, 168, 67,' },
};

export type MetricKey = 'stock' | 'energy' | 'emissions';

export const METRIC_META: Record<MetricKey, { label: string; unit: string; yAxisLabel: string; field: keyof ApplianceTimeseriesPoint }> = {
  stock: { label: 'Stock (Units)', unit: 'M', yAxisLabel: 'Units in use', field: 'stockMillions' },
  energy: { label: 'Electricity (TWh)', unit: 'TWh', yAxisLabel: 'TWh', field: 'energyTwh' },
  emissions: { label: 'Emissions (Mt CO\u2082e)', unit: 'Mt', yAxisLabel: 'Mt CO\u2082e', field: 'totalEmissionMt' },
};

// Short text next to the subtitle
export const applianceSummaries: Record<ApplianceType, Record<MetricKey, { highlight: string; highlightIcon: string }>> = {
  AC: {
    stock: { highlight: 'In all buildings, 10 new ACs would be sold every second on average until 2050 (IEA, 2018)', highlightIcon: 'fa-solid fa-arrow-trend-up' },
    energy: { highlight: 'The number of units in homes would more than double by 2050 (HEAT estimate)', highlightIcon: 'fa-solid fa-bolt' },
    emissions: { highlight: 'Largest source of emissions from cooling at home', highlightIcon: 'fa-solid fa-smog' },
  },
  DomRef: {
    stock: { highlight: 'Found in most homes worldwide', highlightIcon: 'fa-solid fa-house' },
    energy: { highlight: 'Standards at the recommended global benchmark would save about a quarter of the electricity in 2050 (HEAT calculation with CLASP data)', highlightIcon: 'fa-solid fa-leaf' },
    emissions: { highlight: 'Almost all emissions come from electricity, because most refrigerants used here warm the planet little', highlightIcon: 'fa-solid fa-droplet' },
  },
  Fans: {
    stock: { highlight: 'Most units globally', highlightIcon: 'fa-solid fa-arrow-trend-up' },
    energy: { highlight: 'Fans cause electricity emissions only, because they contain no refrigerant', highlightIcon: 'fa-solid fa-check-circle' },
    emissions: { highlight: 'Emissions come only from electricity', highlightIcon: 'fa-solid fa-plug' },
  },
};
