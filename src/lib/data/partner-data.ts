// partner-data.ts - Partner Ecosystem for CoolProgress Dashboard
// Sources compiled from official partner websites and publications

export interface PartnerResource {
  label: string;
  url: string;
  icon: string; // FontAwesome class
  description?: string;
}

export interface Partner {
  id: string;
  name: string;
  fullName: string;
  tagline: string;
  website: string;
  coolingUrl: string;
  logoPath: string;
  logoPlaceholder: string; // CSS class or icon name
  description: string;
  keyContribution: string;
  keyReport?: string;
  keyReportUrl?: string;
  category: 'data' | 'policy' | 'implementation' | 'funding' | 'research';
  resources?: PartnerResource[];
}

export const partners: Partner[] = [
  {
    id: 'clasp',
    name: 'Collaborative Labeling and Appliance Standards Program - CLASP',
    fullName: 'Collaborative Labeling and Appliance Standards Program',
    tagline: 'Improving the energy and environmental performance of appliances worldwide',
    website: 'https://www.clasp.ngo',
    coolingUrl: 'https://www.clasp.ngo/tools/worlds-best-meps/',
    logoPath: '/images/clasp-logo.png',
    logoPlaceholder: 'clasp',
    description:
      'CLASP works to improve the energy and environmental performance of appliances, equipment, and lighting globally through policy and market transformation.',
    keyContribution:
      'Tracks and benchmarks Minimum Energy Performance Standards (MEPS) for ACs across all major economies via the World\'s Best MEPS tool.',
    keyReport: 'World\'s Best MEPS',
    keyReportUrl: 'https://www.clasp.ngo/tools/worlds-best-meps/',
    category: 'data',
    resources: [
      { label: 'World\'s Best MEPS', url: 'https://www.clasp.ngo/tools/worlds-best-meps/', icon: 'fa-bolt', description: 'Compare AC efficiency standards across countries' },
      { label: 'Policy Resource Center (CPRC)', url: 'https://cprc-clasp.ngo/', icon: 'fa-database', description: 'Comprehensive policy database for cooling appliances' },
      { label: 'Mepsy Impact Model', url: 'https://www.clasp.ngo/tools/mepsy/', icon: 'fa-calculator', description: 'Model energy and emissions savings from MEPS adoption' },
      { label: 'NDC Appliance Toolkit', url: 'https://www.clasp.ngo/tools/ndc-appliance-efficiency-toolkit/', icon: 'fa-file-contract', description: 'Link appliance efficiency to NDC targets' },
    ],
  },
  {
    id: 'cool-coalition',
    name: 'UNEP Cool Coalition',
    fullName: 'UNEP Cool Coalition',
    tagline: 'A unified front for clean and efficient cooling',
    website: 'https://coolcoalition.org',
    coolingUrl: 'https://coolcoalition.org/global-cooling-pledge/',
    logoPath: '/images/cool-coalition.png',
    logoPlaceholder: 'cool-coalition',
    description:
      'UNEP-hosted platform uniting 100+ governments, cities, businesses, and civil society to accelerate the transition to clean, efficient, and accessible cooling.',
    keyContribution:
      'Manages the Global Cooling Pledge (76 countries, Oct 2026), which aims to cut cooling-related emissions at least 68% below 2022 levels by 2050 and raise the average efficiency of new ACs 50% by 2030.',
    keyReport: 'Global Cooling Pledge Progress Dashboard',
    keyReportUrl:
      'https://coolcoalition.org/knowledge-hub/gcp-progress-dashboard',
    category: 'policy',
    resources: [
      { label: 'Global Cooling Pledge', url: 'https://coolcoalition.org/global-cooling-pledge/', icon: 'fa-earth-americas', description: '76 countries and 291 cities committed (Oct 2026)' },
      { label: 'GCP Progress Dashboard', url: 'https://coolcoalition.org/knowledge-hub/gcp-progress-dashboard', icon: 'fa-chart-line', description: 'Live tracking of pledge implementation' },
      { label: 'Cool Coalition Resources', url: 'https://coolcoalition.org/knowledge-hub/', icon: 'fa-folder-open', description: 'Policy briefs, case studies, and guidance documents' },
    ],
  },
  {
    id: 'u4e',
    name: 'United for Efficiency - U4E',
    fullName: 'United for Efficiency',
    tagline: 'Accelerating the global market transformation to energy-efficient products',
    website: 'https://united4efficiency.org',
    coolingUrl:
      'https://united4efficiency.org/wp-content/uploads/2021/11/U4E_AC_Model-Regulation_EN_2021-11-08.pdf',
    logoPath: '/images/u4e-logo.png',
    logoPlaceholder: 'u4e',
    description:
      'A UNEP-led initiative supporting developing countries and emerging economies in transitioning to energy-efficient lighting, appliances, and equipment.',
    keyContribution:
      'Developed Model Regulation Guidelines for ACs with recommended performance metrics (seasonal 5.1 Wh/Wh or greater) adopted in multiple countries.',
    keyReport: 'Model Regulation Guidelines for Air Conditioners',
    keyReportUrl:
      'https://united4efficiency.org/wp-content/uploads/2021/11/U4E_AC_Model-Regulation_EN_2021-11-08.pdf',
    category: 'policy',
    resources: [
      { label: 'Country Assessments', url: 'https://united4efficiency.org/countries/', icon: 'fa-map', description: 'Country-level efficiency transition assessments' },
      { label: 'Model Regulation Guidelines', url: 'https://united4efficiency.org/resources/model-regulation-guidelines/', icon: 'fa-scale-balanced', description: 'Template MEPS regulations for developing countries' },
      { label: 'Policy Guides & Tools', url: 'https://united4efficiency.org/resources/', icon: 'fa-toolbox', description: 'Full resource library for policy makers' },
    ],
  },
  {
    id: 'iea',
    name: 'International Energy Agency - IEA',
    fullName: 'International Energy Agency',
    tagline: 'Shaping a secure and sustainable energy future',
    website: 'https://www.iea.org',
    coolingUrl: 'https://www.iea.org/reports/the-future-of-cooling',
    logoPath: '/images/iea-logo.png',
    logoPlaceholder: 'iea',
    description:
      'The IEA provides authoritative analysis, data, and policy recommendations on the global energy sector, including comprehensive cooling demand projections.',
    keyContribution:
      'Published The Future of Cooling (2018), which projects that air conditioners in all buildings grow from 1.6 billion in 2016 to about 5.4 billion by 2050 and that their energy demand triples in the IEA baseline.',
    keyReport: 'The Future of Cooling',
    keyReportUrl: 'https://www.iea.org/reports/the-future-of-cooling',
    category: 'research',
    resources: [
      { label: 'The Future of Cooling', url: 'https://www.iea.org/reports/the-future-of-cooling', icon: 'fa-chart-line', description: 'Definitive 2018 study on global cooling demand growth' },
      { label: 'World Energy Outlook 2025', url: 'https://www.iea.org/reports/world-energy-outlook-2025', icon: 'fa-book-open', description: 'Electricity by region in the Current Policies Scenario, used for our scenario of the same name' },
      { label: 'Electricity 2025', url: 'https://www.iea.org/reports/electricity-2025', icon: 'fa-bolt', description: 'Grid emission intensity trends and projections' },
    ],
  },
  {
    id: 'giz',
    name: 'Deutsche Gesellschaft für Internationale Zusammenarbeit - GIZ Proklima',
    fullName: 'Deutsche Gesellschaft fuer Internationale Zusammenarbeit - Proklima',
    tagline: 'Promoting eco-friendly and sustainable cooling technologies worldwide',
    website: 'https://www.green-cooling-initiative.org/about-us',
    coolingUrl: 'https://www.green-cooling-initiative.org/',
    logoPath: '/images/giz-logo.png',
    logoPlaceholder: 'giz',
    description:
      'GIZ Proklima has been at the forefront of ozone and climate protection for 30 years, implementing over 340 projects in 60+ countries through the Green Cooling Initiative.',
    keyContribution:
      'Trained 600,000+ RAC technicians in natural refrigerants. Achieved 120M+ tonnes CO2e savings across 60+ countries through policy advice, capacity building, and technology transfer.',
    keyReport: 'Green Cooling Initiative',
    keyReportUrl: 'https://www.green-cooling-initiative.org/',
    category: 'data',
    resources: [
      { label: 'Green Cooling Initiative', url: 'https://www.green-cooling-initiative.org/', icon: 'fa-leaf', description: 'Country data, policy tracker, and technology guidance' },
      { label: 'RAC Technician Training', url: 'https://www.green-cooling-initiative.org/cool-training', icon: 'fa-graduation-cap', description: '600,000+ technicians trained in natural refrigerants' },
    ],
  },
  {
    id: 'se4all',
    name: 'Sustainable Energy for All - SEforALL',
    fullName: 'Sustainable Energy for All',
    tagline: 'Action towards affordable, reliable, sustainable and modern energy for all',
    website: 'https://www.seforall.org',
    coolingUrl:
      'https://www.seforall.org/data-stories/chilling-prospects-2025',
    logoPath: '/images/seforall-logo.jpg',
    logoPlaceholder: 'se4all',
    description:
      'International organization working to achieve SDG7 (universal energy access) by 2030. Tracks global cooling access gaps through the Chilling Prospects series.',
    keyContribution:
      'Publishes the annual Chilling Prospects report tracking more than 1 billion people at high risk from lack of cooling access, with granular data on rural and urban gaps.',
    keyReport: 'Chilling Prospects 2025',
    keyReportUrl:
      'https://www.seforall.org/data-stories/chilling-prospects-2025',
    category: 'data',
    resources: [
      { label: 'Chilling Prospects 2025', url: 'https://www.seforall.org/data-stories/chilling-prospects-2025', icon: 'fa-temperature-high', description: 'More than 1 billion people at risk from lack of cooling' },
      { label: 'Cooling for All', url: 'https://www.seforall.org/cooling-for-all', icon: 'fa-people-group', description: 'Solutions for sustainable cooling access' },
      { label: 'Data Portal', url: 'https://www.seforall.org/data-and-evidence', icon: 'fa-database', description: 'Energy access and cooling data downloads' },
    ],
  },
  {
    id: 'ccc',
    name: 'Clean Cooling Collaborative - CCC',
    fullName: 'Clean Cooling Collaborative',
    tagline: 'Transforming the cooling sector for people and the planet',
    website: 'https://www.cleancoolingcollaborative.org',
    coolingUrl: 'https://www.cleancoolingcollaborative.org/the-challenge/',
    logoPath: '/images/ccc-logo.png',
    logoPlaceholder: 'ccc',
    description:
      'A philanthropic initiative coordinating funding and action across the cooling sector. Aims to reduce cumulative CO2 emissions by 100 Gt and expand access to clean cooling by 2050.',
    keyContribution:
      'Coordinated the Global Cooling Watch, helped mobilise more than 60 national governments for the Global Cooling Pledge at COP28 (76 countries by Oct 2026), and has already exceeded 5 of its 20 indicator targets by mid-2024.',
    keyReport: 'Global Cooling Watch 2023',
    keyReportUrl:
      'https://www.cleancoolingcollaborative.org/report/global-cooling-watch-2023/',
    category: 'funding',
    resources: [
      { label: 'Global Cooling Watch', url: 'https://www.cleancoolingcollaborative.org/report/global-cooling-watch-2023/', icon: 'fa-chart-pie', description: 'Sector-wide progress tracker with 20 indicators' },
      { label: 'The Challenge', url: 'https://www.cleancoolingcollaborative.org/the-challenge/', icon: 'fa-exclamation-circle', description: 'Why cooling matters for climate and equity' },
    ],
  },
  {
    id: 'unep-ozone',
    name: 'UNEP Ozone Secretariat',
    fullName: 'UNEP Ozone Secretariat',
    tagline: 'Protecting the ozone layer and phasing down climate-warming HFCs',
    website: 'https://ozone.unep.org',
    coolingUrl: 'https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed',
    logoPath: '/images/unep.png',
    logoPlaceholder: 'unep-ozone',
    description:
      'The UNEP Ozone Secretariat administers the Montreal Protocol and its Kigali Amendment, tracking ratification, compliance, and HFC phase-down progress for 198 parties.',
    keyContribution:
      'Maintains the definitive database on Kigali Amendment ratification, HFC baselines, and Article 7 consumption data for all parties.',
    keyReport: 'Kigali Amendment Status',
    keyReportUrl: 'https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed',
    category: 'policy',
    resources: [
      { label: 'Kigali Amendment', url: 'https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed', icon: 'fa-file-contract', description: 'Official amendment text and ratification status' },
      { label: 'OzonAction', url: 'https://www.unep.org/ozonaction/', icon: 'fa-leaf', description: 'Compliance assistance for developing countries' },
      { label: 'Country Profiles', url: 'https://ozone.unep.org/countries', icon: 'fa-earth-americas', description: 'Per-country ODS and HFC consumption data' },
    ],
  },
  {
    id: 'climate-policy-radar',
    name: 'Climate Policy Radar',
    fullName: 'Climate Policy Radar',
    tagline: 'Open data and AI to map the world\'s climate laws and policies',
    website: 'https://www.climatepolicyradar.org',
    coolingUrl: 'https://app.climatepolicyradar.org/search',
    logoPath: '/images/cpr-logo-dark.png',
    logoPlaceholder: 'climate-policy-radar',
    description:
      'A nonprofit building open databases and AI-powered research tools covering 30,000+ national climate laws, policies, and UNFCCC submissions, enabling data-driven policy analysis.',
    keyContribution:
      'Tracks national cooling action plans (NCAPs) and climate policy instruments relevant to cooling, refrigerants, and energy efficiency via natural language search across all national governments.',
    keyReport: 'Climate Law and Policy Search',
    keyReportUrl: 'https://app.climatepolicyradar.org/search',
    category: 'research',
    resources: [
      { label: 'Climate Law Search', url: 'https://app.climatepolicyradar.org/search', icon: 'fa-magnifying-glass', description: 'AI-powered search across 30,000+ climate laws' },
      { label: 'NCAP Finder', url: 'https://app.climatepolicyradar.org/search?q=national+cooling+action+plan', icon: 'fa-file-circle-check', description: 'Find National Cooling Action Plans by country' },
    ],
  },
  {
    id: 'lbnl',
    name: 'Lawrence Berkeley National Laboratory - LBNL',
    fullName: 'Lawrence Berkeley National Laboratory, Energy Technologies Area',
    tagline: 'Science-based technical foundations for global appliance efficiency policy',
    website: 'https://eta.lbl.gov',
    coolingUrl: 'https://cooling.lbl.gov',
    logoPath: '/images/lbnl-logo.svg',
    logoPlaceholder: 'lbnl',
    description:
      'The U.S. Department of Energy\'s Lawrence Berkeley National Laboratory (LBNL) Energy Technologies Area conducts the technical analyses that underpin appliance efficiency standards in the U.S. and globally. Its Appliance & Equipment Standards group has supported MEPS development in 50+ countries and co-developed key tools used by CLASP and UNEP U4E.',
    keyContribution:
      'Co-developed the BUENAS model and U4E Model Regulation Guidelines for ACs and refrigerators. Estimated 389 TWh/yr electricity savings and 219 Mt CO₂/yr reductions achievable through MEPS in 12 major economies.',
    keyReport: 'Global Cooling Efficiency Program',
    keyReportUrl: 'https://cooling.lbl.gov',
    category: 'research',
    resources: [
      {
        label: 'Global Cooling Efficiency Program',
        url: 'https://cooling.lbl.gov',
        icon: 'fa-temperature-low',
        description: 'Research on highly efficient, low-GWP cooling technologies',
      },
      {
        label: 'ETA Publications Database',
        url: 'https://eta-publications.lbl.gov',
        icon: 'fa-book-open',
        description: 'Peer-reviewed research on appliance efficiency standards',
      },
      {
        label: 'BUENAS Methodology',
        url: 'https://www.clasp.ngo/wp-content/uploads/2021/01/BottomUp-Energy-Analysis-System-BUENAS-Methodology-and-Results.pdf',
        icon: 'fa-chart-bar',
        description: 'Bottom-Up Energy Analysis System: global MEPS savings model',
      },
      {
        label: 'International Energy Studies',
        url: 'https://eta-publications.lbl.gov/organization/energy-efficiency-studies-department',
        icon: 'fa-earth-americas',
        description: 'Appliance efficiency research for international policy',
      },
    ],
  },
  {
    id: 'heat',
    name: 'HEAT GmbH',
    fullName: 'HEAT GmbH - Climate Intelligence & Green Cooling',
    tagline: 'Developer of the CoolProgress Dashboard',
    website: 'https://www.heat-international.de/',
    coolingUrl: 'https://www.green-cooling-initiative.org/',
    logoPath: '/images/heat-logo.png',
    logoPlaceholder: 'heat',
    description:
      'HEAT GmbH develops climate intelligence tools and models for the global cooling transition. As the developer of CoolProgress, HEAT integrates data from all partners into a unified tracking platform.',
    keyContribution:
      'Built and maintains the CoolProgress Dashboard, integrating data from all partners into a unified global cooling transition tracking platform.',
    keyReport: 'CoolProgress Methodology',
    keyReportUrl: '/methodology',
    category: 'data',
    resources: [
      { label: 'CoolProgress Methodology', url: '/methodology', icon: 'fa-book', description: 'How the figures on this dashboard are calculated' },
      { label: 'Green Cooling Initiative', url: 'https://www.green-cooling-initiative.org/', icon: 'fa-leaf', description: 'Global cooling sector data and policy tracker' },
    ],
  },
];

export const getPartnerById = (id: string): Partner | undefined =>
  partners.find((p) => p.id === id);

export const getPartnersByCategory = (category: Partner['category']): Partner[] =>
  partners.filter((p) => p.category === category);

// Global Cooling Pledge summary
export const globalCoolingPledge = {
  name: 'Global Cooling Pledge',
  launchedAt: 'COP28 Dubai, December 2023',
  signatoryCountriesAtLaunch: 63, // 5 Dec 2023, eia-international.org/news/global-cooling-pledge-is-launched-at-cop28-with-63-countries-committing-to-cut-emissions
  signatoryCountries: 76, // coolcoalition.org, 26 Oct 2026 (291 cities)
  nonStateActors: 60,
  targetEmissionReduction: 'at least 68% below 2022 levels by 2050',
  targetEfficiencyIncrease: '+50% efficiency of new ACs by 2030',
  // Progress indicators: GCP Progress Report, Nov 2025 (base: 72 signatories reporting)
  progressBase: 72,
  countriesIncludingCoolingInNDCs: 50,
  countriesWithMEPS: 53, // room-AC MEPS
  countriesWithBuildingCodes: 30, // building codes supporting passive cooling
  countriesWithNCAP: 25,
  progressReportUrl:
    'https://coolcoalition.org/download/file/0edaf9a8-4d39-4043-8a7d-58104a25bfdf%3Ffilename%3DGlobal%20Cooling%20Pledge%20Progress%20Report%202025_0.pdf',
  source: 'Cool Coalition Global Cooling Pledge Progress Report, November 2025',
};
