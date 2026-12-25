// Dashboard configuration and constants extracted from monolithic +page.svelte
import type { DashboardData } from '$lib/services/dashboard-types';

// ── Dataset version metadata ─────────────────────────────────────────────────
// Update these two constants each time CLASP Mepsy data is refreshed in Supabase.
// CLASP_DATASET_VERSION: version string from the Mepsy export (e.g. "2.3.1").
// CLASP_LOADED_AT: ISO date the populate script was last run (YYYY-MM-DD).
// Left empty while the version is not recorded. Consumers must hide the label
// when these are empty: never show "unknown" to users (EM-30).
export const CLASP_DATASET_VERSION = '';
export const CLASP_LOADED_AT = '';
// ─────────────────────────────────────────────────────────────────────────────

export type Indicator = 'pledge' | 'kigali' | 'meps';

export type ViewMeta = {
  headline: string;
  subhead: string;
  insight: string;
  methodology?: string;
  sources: { name: string; url: string; logo?: string; logos?: string[]; logoLarge?: boolean }[];
};

// Figures follow presentation/numbers-audit-2026-10-26.md, section 3 (canonical facts).
export const VIEW_META: Record<string, ViewMeta> = {
  overview: {
    headline: 'Cooling drives about 7% of global greenhouse gas emissions. Without action that reaches 7.2 billion tonnes CO₂e a year by 2050.',
    subhead: 'The CoolProgress Dashboard tracks whether the world is on the sustainable cooling pathway.',
    insight:
      'Cooling and refrigeration emitted about 4.1 Gt CO₂e in 2022 (UNEP Global Cooling Watch 2025). On current trends this rises by about three quarters to 7.2 Gt a year by 2050. A sustainable cooling pathway (passive cooling, efficient appliances and the Kigali phase-down) brings 2050 emissions 64% below business as usual, or 97% below with rapid power-sector decarbonisation.',
    sources: [
      { name: 'HEAT GmbH', url: 'https://www.heat-international.de/', logo: '/images/heat-logo.png' },
      { name: 'CLASP', url: 'https://www.clasp.ngo/', logo: '/images/clasp-logo.png' },
      { name: 'IEA', url: 'https://www.iea.org/reports/the-future-of-cooling', logo: '/images/iea-logo.png' }
    ]
  },
  emissions: {
    headline: 'Cooling emissions rise by three quarters by 2050 unless we act now',
    subhead: 'From 4.1 Gt CO₂e in 2022 to 7.2 Gt a year by 2050 under business as usual. A sustainable pathway is 64% below that.',
    insight:
      'The whole cooling sector emitted about 4.1 Gt CO₂e in 2022, about two thirds of it from electricity and one third from refrigerants. Under business as usual this reaches 7.2 Gt a year by 2050. Efficient appliances, low-GWP refrigerants and passive cooling bring 2050 emissions 64% below business as usual, or 97% below with rapid power-sector decarbonisation (UNEP Global Cooling Watch 2025). The charts on this page cover air conditioners, refrigerators and fans in homes only.',
    methodology: 'HEAT calculation with one method for all countries: units, electricity use, losses in the grid, emissions per kWh, refrigerant losses and laws in force. Savings from better appliances: CLASP. Cleaner electricity: IEA. See /methodology/emissions-map.',
    sources: [
      { name: 'HEAT GmbH', url: 'https://www.heat-international.de/', logo: '/images/heat-logo.png' },
      { name: 'Mepsy by CLASP', url: 'https://www.clasp.ngo/tools/mepsy/', logo: '/images/clasp-logo.png' },
      { name: 'IEA World Energy Outlook 2025', url: 'https://www.iea.org/reports/world-energy-outlook-2025' }
    ]
  },
  meps: {
    headline: 'The efficiency gap is one of the cheapest climate solutions we are ignoring',
    subhead: 'The best ACs on sale are up to 5 times more efficient than the worst. Strong MEPS could save about 1,300 TWh a year by 2050.',
    insight:
      'If emerging and developing economies adopted MEPS at the U4E Model Regulation level for lighting, air conditioners, refrigerators, motors and transformers, they would save about 1,300 TWh of electricity a year by 2050, roughly two thirds of India’s annual electricity output (UN SDSN CEET, Energy Rating Labels brief 2024, based on U4E Country Savings Assessments). More than 120 countries and economies have cooling MEPS in force, adopted or in preparation.',
    methodology: 'MEPS & Labels data: CLASP Policy Resource Center (CPRC). Efficiency metrics: CSPF, EER, AEC. Coverage: AC, Refrigerators, Fans in more than 120 countries and economies.',
    sources: [
      { name: 'CLASP Policy Resource Center', url: 'https://cprc-clasp.ngo/', logo: '/images/clasp-logo.png' },
      { name: 'HEAT GmbH (integration)', url: 'https://www.heat-international.de/', logo: '/images/heat-logo.png' }
    ]
  },
  kigali: {
    headline: '176 parties have ratified Kigali. But ratification is not implementation.',
    subhead: 'Full implementation of the Kigali Amendment avoids up to 0.5°C of warming by 2100 (0.3 to 0.5°C), if commitments become refrigerant transitions on the ground.',
    insight:
      'Per kilogram, HFCs warm the planet hundreds to over 10,000 times more than CO₂ over 100 years (IPCC AR4, the Kigali basis). 176 parties (175 countries plus the EU) have ratified the Kigali Amendment, but the real test is on the factory floor: converting production lines, training technicians and building refrigerant recovery infrastructure.',
    methodology: 'Kigali ratification and implementation data: UNEP Ozone Secretariat. HFC baselines and allowable emissions: KIP database. GWP values: IPCC AR4 (100-year), as used in Kigali Annex F.',
    sources: [
      { name: 'UNEP Ozone Secretariat', url: 'https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed', logo: '/images/unep.png', logoLarge: true },
      { name: 'HEAT GmbH (integration)', url: 'https://www.heat-international.de/', logo: '/images/heat-logo.png' }
    ]
  },
  access: {
    headline: 'More than 1 billion people face dangerous heat without cooling',
    subhead: 'Cooling is health infrastructure. The access gap is a matter of climate equity.',
    insight:
      'About 1.09 billion people in 77 countries are at high risk from a lack of cooling (SEforALL, 2025 data): 339 million rural poor and 746 million urban poor. Those most exposed to rising heat are the least able to afford protection. Closing this gap is a defining equity challenge of the climate crisis.',
    methodology: 'Cooling access data: SEforALL Global Cooling Access Dashboard, 2026. Risk levels by income group, region, and infrastructure. Dashboard integration: HEAT GmbH.',
    sources: [
      { name: 'SEforALL Global Cooling Access Dashboard, 2026', url: 'https://www.seforall.org/global-cooling-access', logo: '/images/seforall-logo.jpg', logoLarge: true },
      { name: 'HEAT GmbH (integration)', url: 'https://www.heat-international.de/', logo: '/images/heat-logo.png' }
    ]
  },
  policy: {
    headline: '76 countries have signed the Global Cooling Pledge. Turning pledges into policy is the challenge.',
    subhead: 'The gap between political commitment and policy implementation is the central challenge of cooling governance.',
    insight:
      'More than 60 countries signed the Global Cooling Pledge at COP28; 76 countries and 291 cities have now joined (Cool Coalition, Oct 2026). 134 countries reference cooling in their national climate or energy plans, and 39% of NDC 3.0s mention air conditioners, up from 20% of previous NDCs. 29 countries have a National Cooling Action Plan.',
    methodology: 'GCP signatories: Cool Coalition. NDC analysis: CLASP NDC Toolkit. NCAPs: Climate Policy Radar. Dashboard integration: HEAT GmbH.',
    sources: [
      { name: 'Cool Coalition Pledge', url: 'https://www.coolcoalition.org/global-cooling-pledge/', logo: '/images/unep.png', logoLarge: true },
      { name: 'CLASP NDC Toolkit', url: 'https://www.clasp.ngo/tools/ndc-appliance-efficiency-toolkit/', logo: '/images/clasp-logo.png' },
      { name: 'Climate Policy Radar', url: 'https://www.climatepolicyradar.org/', logo: '/images/cpr-logo-dark.png' }
    ]
  }
};

// Titles match the sidebar labels (Sidebar.svelte navLinks).
export const PILLAR_INFO: Record<string, { title: string; subtitle: string; body: string }> = {
  progress: {
    title: 'Progress',
    subtitle: 'Observed market progress: inverter share and refrigerant GWP of new household split ACs',
    body: `<p>The Progress page shows how the household split air conditioner market is actually moving, using JRAIA’s <em>Estimates of World Air Conditioner Demand</em> (RAC split-type). It tracks two indicators: the share of new units that are inverter (variable-speed) models, and the average 100-year global warming potential (GWP100, IPCC AR6) of the refrigerants they use.</p>
<p>The global view combines the same JRAIA regions every year, weighted by JRAIA's demand for single split units, so years are compared like for like. Each region is also shown on its own. Where the page lists them, they follow the emissions of home air conditioners in use in 2025, largest first. This order does not rank their progress. Gaps in the data are not zeros.</p>
<p class="pillar-modal-insight"><strong>Coverage note:</strong> JRAIA does not publish every region (for example Africa and much of Latin America), so the global figures are not world coverage. The page states the share of JRAIA's world demand for split units that the regions cover. Mapping refrigerant classes to an average GWP is approximate, and the latest JRAIA year (an estimate) is held back until actual values are published.</p>`
  },
  overview: {
    title: 'Strategic Summary',
    subtitle: 'Where the cooling transition stands across emissions, efficiency, refrigerants, access and policy',
    body: `<p>The Strategic Summary brings together the five pillars of the dashboard: Emissions, Product Efficiency, Refrigerant Transition, Access & Vulnerability, and National Plans & Commitments. Each figure names its source. The figures for all cooling come from UNEP, and those for cooling in homes from the pillar pages.</p>`
  },
  emissions: {
    title: 'Emissions',
    subtitle: 'Electricity and refrigerant emissions of cooling in homes, by country',
    body: `<p>This page shows the emissions of air conditioners, refrigerators and fans in homes for each country. Electricity emissions come from the power plants that supply the equipment. Refrigerant emissions come from leaks and disposal. All countries are calculated with the same method, laws in force are counted by one rule for all, and results are marked as uncertain when one of our five checks finds a problem.</p>
<p class="pillar-modal-insight"><strong>All cooling, not only in homes:</strong> In UNEP’s business as usual, emissions rise by about three quarters, from 4.1 Gt CO₂e (2022) to 7.2 Gt a year by 2050. The sustainable cooling pathway brings 2050 emissions 64% below business as usual, or 97% below with rapid power-sector decarbonisation (UNEP Global Cooling Watch 2025).</p>`
  },
  meps: {
    title: 'Product Efficiency',
    subtitle: 'Shielding global energy grids by ensuring every unit sold is a high-efficiency model',
    body: `<p>As the global cooling stock expands, this pillar tracks the implementation of Minimum Energy Performance Standards (MEPS) and Energy Labels that act as the primary defense against runaway energy demand. By mandating that only high-efficiency units enter the market, MEPS eliminate the “environmental dumping” of obsolete technology and shield energy grids from overwhelming peak loads. This pillar monitors national progress in improving the average efficiency of air conditioners and refrigerators, a critical step toward the Net Zero 2050 pathway.</p>
<p class="pillar-modal-insight"><strong>Strategic Insight:</strong> Uneven MEPS adoption in fast-growing markets allows for the ‘environmental dumping’ of obsolete technology. Harmonizing these standards is critical to stabilizing markets, protecting energy grids, and ensuring equitable access to high-efficiency cooling.</p>`
  },
  kigali: {
    title: 'Refrigerant Transition',
    subtitle: 'Defusing the “invisible climate bomb” by phasing out high-GWP refrigerants',
    body: `<p>This pillar monitors global progress in defusing the “invisible climate bomb” by tracking the phase-down of high-GWP refrigerants. It focuses on the transition toward natural and low-GWP alternatives in alignment with the Kigali Amendment, providing critical data on refrigerant pathways for cooling appliances. Full implementation of the Kigali Amendment is estimated to avoid up to 0.5°C of global warming by 2100 (0.3 to 0.5°C, WMO/UNEP Scientific Assessment 2022).</p>
<p>In addition to phasing down high-GWP refrigerants as quickly as possible, comprehensive climate strategies increasingly emphasize the role of Lifecycle Refrigerant Management (LRM) as a powerful driver for both environmental protection and industrial growth.</p>
<p class="pillar-modal-insight"><strong>Strategic Insight:</strong> Accelerating the transition to low-GWP refrigerants minimizes lifetime climate impact and prevents the long-term locking-in of potent greenhouse gas emissions.</p>
<p class="pillar-modal-links"><strong>For more information:</strong><br/>Lifecycle Refrigerant Management: <a href="https://www.ccacoalition.org/resources/guidance-sustainable-cooling-approaches-enhanced-ndcs" target="_blank" rel="noopener noreferrer">CCAC Guidance on Sustainable Cooling</a><br/>The Kigali Amendment: <a href="https://kigalisim.org/" target="_blank" rel="noopener noreferrer">kigalisim.org</a></p>`
  },
  access: {
    title: 'Access & Vulnerability',
    subtitle: 'Ensuring cooling for all as a fundamental human right and a life-saving necessity',
    body: `<p>This pillar provides a data-driven inventory of the “cooling gap” based on the Sustainable Energy for All (SEforALL) Chilling Prospects publication. It tracks national and sub-national data for people globally at high risk due to a lack of basic cooling infrastructure for thermal safety, food security, and medical cold chains. By disaggregating populations into rural and urban poor and high/medium/low-risk groups, the dashboard identifies where heat exposure intersects with poverty and energy access gaps.</p>
<p class="pillar-modal-insight"><strong>Strategic Insight:</strong> Cooling is a life-saving necessity, yet a more-than-1-billion-person ‘access gap’ persists, representing a critical threat to health and food security. Closing this gap is a matter of climate equity, requiring integrated solutions to protect the health and livelihoods of the most vulnerable.</p>`
  },
  policy: {
    title: 'National Plans & Commitments',
    subtitle: 'Tracking the legal and political commitments that turn promises into law',
    body: `<p>This pillar tracks the evolution of global cooling governance by monitoring the adoption and stringency of national and international commitments. It provides an inventory of the Global Cooling Pledge signatories and assesses the integration of cooling-specific targets into Nationally Determined Contributions (NDCs) and National Cooling Action Plans (NCAPs). This data identifies the transition of voluntary climate promises into binding domestic regulations and enforceable management standards.</p>`
  }
};

// Scenario names: the only place where they are written. BAU has the same name in both views.
// CLASP scenarios and appliances
export const CLASP_SCENARIOS = ['BAU', 'GB', 'NZH', 'BAT'];
export const CLASP_SCENARIO_NAMES: Record<string, string> = {
  BAU: 'No new policies',
  GB: 'Global Benchmark',
  NZH: 'Net Zero Homes',
  BAT: 'Best Available Tech'
};
export const CLASP_APPLIANCES = ['Air Conditioning', 'Ceiling and Portable Fans', 'Refrigerator-Freezers'];
export const CLASP_APPLIANCE_SHORT: Record<string, string> = {
  'Air Conditioning': 'Air conditioners',
  'Ceiling and Portable Fans': 'Fans',
  'Refrigerator-Freezers': 'Refrigerators'
};

// HEAT modelling scenarios and subsectors (in collaboration with GIZ)
export const HEAT_SCENARIOS = ['BAU', 'KIP', 'KIP_PLUS', 'IEA', 'NATIONAL', 'NET_ZERO'];
export const HEAT_SCENARIO_NAMES: Record<string, string> = {
  BAU: 'No new policies',
  KIP: 'Agreed Kigali steps',
  KIP_PLUS: 'Kigali+',
  IEA: 'Current policies (IEA)',
  NATIONAL: 'Net zero (national targets)',
  NET_ZERO: 'Net zero (IEA pathway)'
};
/** The one definition of "No new policies", used on every page */
export const BAU_MEANING = 'The number of units rises. Emissions per kWh of electricity stay at the last measured level, and new units change refrigerant only as seen in sales so far. Laws in force are counted, for example the EU rules for refrigerants and power plants.';
export const HEAT_SUBSECTORS = ['Split residential air conditioners', 'Domestic refrigeration'];
export const HEAT_SUBSECTOR_SHORT: Record<string, string> = {
  'Split residential air conditioners': 'Air conditioners',
  'Domestic refrigeration': 'Refrigerators',
  'Ceiling and portable fans': 'Fans'
};

export const EMISSIONS_YEARS = Array.from({ length: 2050 - 2020 + 1 }, (_, i) => 2020 + i);

export const ACCESS_HISTORICAL_YEARS = Array.from({ length: 2024 - 2020 + 1 }, (_, i) => 2020 + i);
export const ACCESS_FORECAST_YEARS = Array.from({ length: 2050 - 2025 + 1 }, (_, i) => 2025 + i);
export const ACCESS_YEARS = Array.from({ length: 2024 - 2020 + 1 }, (_, i) => 2020 + i);
export const IMPACT_LEVELS = ['High', 'Medium', 'Low'];
export const POPULATION_CATEGORIES = ['Rural Poor', 'Urban Poor', 'Lower-Middle Income', 'Middle-Income'];

export const SCOPE_TO_APPLIANCE: Record<string, string> = {
  ac: 'SplitAC',
  fridge: 'DomRef',
  fan: 'all'
};

export const APPLIANCE_TO_SCOPE: Record<string, string> = {
  SplitAC: 'ac',
  DomRef: 'fridge',
  all: 'fan'
};

/** Megaton values always have one decimal, on every page: 2,141.9. Small values never show as 0.0. */
export const mt = (v: number): string =>
  v > 0 && v < 0.05 ? 'below 0.1' : v.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Supabase configuration: values come from .env (PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY)
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';
export const SUPABASE_URL = PUBLIC_SUPABASE_URL;
export const SUPABASE_KEY = PUBLIC_SUPABASE_ANON_KEY;

/** Left edge of the information box of a map (at most 250px wide), so that it stays inside the window on a phone */
export const tooltipLeft = (pageX: number) => `${Math.max(8, Math.min(pageX + 10, document.documentElement.clientWidth - 266))}px`;
