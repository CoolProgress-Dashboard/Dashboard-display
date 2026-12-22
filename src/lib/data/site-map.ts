// site-map.ts - the landing section at the top of each page (Manuel, 17 Dec 2026)
// Every page opens with its own landing: what the page answers, three key figures and
// a short guide to each section. A section `topic` MUST match the data-topic attribute
// on that page's section title, otherwise the link cannot find the section.
// Figures are taken from the text already on each page, with the same sources.

// from/delta/bar are optional: with them the landing shows the move from the start value to today's value.
// bar = [start, today] as percent of the bar width.
export interface LandingFact { value: string; label: string; source: string; icon?: string; kicker?: string; from?: string; fromYear?: string | number; toYear?: string | number; delta?: string; bar?: [number, number]; color?: string }
export interface LandingSection { topic: string; title: string; text: string }

export interface SitePage {
  view: string;
  label: string;      // as in the sidebar
  icon: string;
  color: string;
  eyebrow: string;
  title: string;
  intro: string;
  facts: LandingFact[];
  sections: LandingSection[];
}

export const topicSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const SITE_PAGES: SitePage[] = [
  {
    view: 'progress', label: 'Progress', icon: 'fa-gauge-high', color: '#15803d',
    eyebrow: 'Progress',
    title: 'Is the cooling market moving?',
    intro: 'Progress is tracked on what is actually sold, not on modelled scenarios. This page follows two signals in new household air conditioners: how many are efficient inverter units, and how much the refrigerant inside them warms the planet. Each signal starts with the global picture, then each region on its own.',
    facts: [], // live figures, passed in by ProgressPillar
    sections: [
      { topic: 'Inverter share', title: 'Inverter share', text: 'Share of new household split ACs that are inverter units, globally and for each JRAIA region, with a cross-check for China.' },
      { topic: 'Refrigerant GWP', title: 'Refrigerant GWP', text: 'Average global warming potential of the refrigerant in new units, and the mix of refrigerant classes behind it.' },
      { topic: 'About the data', title: 'About the data', text: 'Where the JRAIA figures come from, how the global average is weighted, and which regions and years are missing.' },
    ],
  },
  {
    view: 'overview', label: 'Strategic Summary', icon: 'fa-compass', color: '#0369a1',
    eyebrow: 'Strategic Summary',
    title: 'Why cooling matters, and where the biggest opportunities are.',
    intro: 'Start here for the big picture: where cooling emissions come from, how much of them can be avoided, and how the five pillars of this dashboard fit together.',
    facts: [
      { value: '100 Gt', label: 'CO₂e that super-efficient room air conditioners could avoid, cumulative to 2050', source: 'RMI, Solving the Global Cooling Challenge' },
      { value: '~70%', label: 'of cooling emissions come from electricity, ~30% from refrigerant leaks', source: 'UNEP Ozone Secretariat, GCI' },
      { value: '68%', label: 'Global Cooling Pledge target: cooling emissions at least 68% below 2022 levels by 2050', source: 'Cool Coalition' },
    ],
    sections: [
      { topic: 'Emission sources', title: 'Where emissions come from', text: 'The two sources of cooling emissions, electricity and refrigerant leaks, and the two-pronged approach needed to cut both.' },
      { topic: 'The opportunity', title: 'The opportunity', text: 'What efficient equipment and climate-friendly refrigerants could save in emissions, energy and money by 2050.' },
      { topic: 'Five pillars', title: 'The five pillars', text: 'A short introduction to each pillar page, with a link to go deeper.' },
    ],
  },
  {
    view: 'emissions', label: '1. Emissions', icon: 'fa-smog', color: '#dc2626',
    eyebrow: 'Pillar 1 · Emissions',
    title: 'How much does cooling add to climate change, and where is it heading?',
    intro: 'Cooling warms the planet twice: through the electricity that runs the equipment and through the refrigerants that leak from it. This page shows both, country by country, and how different policy pathways bend the curve to 2050.',
    facts: [
      { value: '~70 / 30', label: 'split between indirect (electricity) and direct (refrigerant) emissions', source: 'UNEP Ozone Secretariat, GCI' },
      { value: '3 billion', label: 'more room air conditioners by 2050, from about 2.4 billion in use today to 5.6 billion', source: 'IEA' },
      { value: '210 to 460 Gt', label: 'CO₂e avoidable by 2060 with efficient, climate-friendly cooling, 4 to 8 years of global emissions', source: 'UNEP and IEA (2020)' },
    ],
    sections: [
      { topic: 'Why it matters', title: 'Why it matters', text: 'The vicious cycle of heat, demand and emissions, with the headline numbers for today and 2050.' },
      { topic: 'Country emissions', title: 'Country emissions', text: 'A map of direct and indirect cooling emissions. Click a country for its breakdown by appliance and source.' },
      { topic: 'Breaking the cycle', title: 'Breaking the cycle', text: 'The three moves that bend the curve: low-GWP refrigerants, efficient equipment and clean electricity.' },
      { topic: 'Scenario pathways', title: 'Scenario pathways', text: 'Business as usual against best standards and best technology, 2025 to 2050.' },
      { topic: 'Appliance growth', title: 'Appliance growth', text: 'How many ACs, fridges and fans will be in use, and the energy and emissions that come with them.' },
      { topic: 'Resources', title: 'Resources', text: 'Reports and tools on cooling and climate for further reading.' },
    ],
  },
  {
    view: 'meps', label: '2. Product Efficiency', icon: 'fa-bolt', color: '#d97706',
    eyebrow: 'Pillar 2 · Product Efficiency',
    title: 'Which countries set efficiency standards, and how strict are they?',
    intro: 'Minimum Energy Performance Standards (MEPS) set the floor for every air conditioner and fridge sold, and energy labels push buyers above it. This page shows who has them, how they compare, and where weak rules let inefficient products in.',
    facts: [
      { value: '50%+', label: 'of peak electricity demand comes from cooling in Middle East countries with year-round heat', source: 'IEA, The Future of Cooling' },
      { value: '45%', label: 'of India’s peak demand could come from cooling by 2050, up from about 10% today', source: 'IEA' },
      { value: '35°C', label: 'outdoor test temperature behind most AC ratings, while many markets run far hotter', source: 'CSE India lab tests' },
    ],
    sections: [
      { topic: 'Why it matters', title: 'Why it matters', text: 'Why cheap, inefficient equipment strains grids, and how standards and labels work together.' },
      { topic: 'Global progress', title: 'Global progress', text: 'How standards compare across regions, from inverter-class rules to no rules at all.' },
      { topic: 'Standards map', title: 'Standards map', text: 'Look up the MEPS and labels in force in your country and region.' },
      { topic: 'Recent updates', title: 'Recent updates', text: 'The latest changes in major markets, from the UK to Nigeria and ASEAN.' },
      { topic: 'Hot climates', title: 'Hot climates', text: 'Why efficiency ratings fade exactly when cooling is needed most.' },
      { topic: 'Efficient fans', title: 'Efficient fans', text: 'The world’s most widely owned cooling appliance, and how much better it can get.' },
      { topic: 'Environmental dumping', title: 'Environmental dumping', text: 'How weak standards turn markets into outlets for inefficient models.' },
      { topic: 'Closing the gap', title: 'Closing the gap', text: 'How countries can leapfrog from lock-in to best practice.' },
      { topic: 'Resources', title: 'Resources', text: 'Model regulations and guidance for developing and emerging economies.' },
    ],
  },
  {
    view: 'kigali', label: '3. Refrigerant Transition', icon: 'fa-flask', color: '#0891b2',
    eyebrow: 'Pillar 3 · Refrigerant Transition',
    title: 'How is the world moving away from climate-warming refrigerants?',
    intro: 'Most cooling equipment runs on HFC refrigerants that trap thousands of times more heat than CO₂ when they leak. The Kigali Amendment sets a binding schedule to phase them down. This page explains the treaty, who has signed up, and the safe alternatives already on the market.',
    facts: [
      { value: '1987', label: 'Montreal Protocol, which eliminated nearly 99% of ozone-depleting substances', source: 'UNEP Ozone Secretariat' },
      { value: '2016', label: 'Kigali Amendment adopted, adding HFCs to the treaty; in force since 2019', source: 'UNEP Ozone Secretariat' },
      { value: 'USD 965M', label: 'Multilateral Fund for 2024 to 2026, the first to fund Kigali plans', source: 'Multilateral Fund' },
    ],
    sections: [
      { topic: 'Leak risk', title: 'Leak risk', text: 'Why refrigerant leaks are a large, invisible climate risk.' },
      { topic: 'What low GWP means', title: 'What low GWP means', text: 'A plain guide to global warming potential and the thresholds used in law.' },
      { topic: 'Montreal to Kigali', title: 'Montreal to Kigali', text: 'The treaty machinery behind the phase-down, and how it is funded.' },
      { topic: 'Ratification', title: 'Ratification', text: 'How many parties have ratified, and why that is only the first step.' },
      { topic: 'Safe alternatives', title: 'Safe alternatives', text: 'Proven low-GWP refrigerants already in use, and where.' },
      { topic: 'Who has ratified', title: 'Who has ratified', text: 'A map of ratifications and each country’s phase-down commitments.' },
      { topic: 'Refrigerant bank', title: 'Refrigerant bank', text: 'What is circulating in equipment today, and how the mix will change.' },
      { topic: 'Managing the transition', title: 'Managing the transition', text: 'Flammability, pressure and servicing: the technical points and how they are handled.' },
      { topic: 'Resources', title: 'Resources', text: 'Regulations, technical guidance and country data on the HFC phase-down.' },
    ],
  },
  {
    view: 'access', label: '4. Access & Vulnerability', icon: 'fa-people-roof', color: '#2D7D5A',
    eyebrow: 'Pillar 4 · Access & Vulnerability',
    title: 'Who lacks the cooling they need to stay safe?',
    intro: 'Cooling protects health, food and livelihoods as heat rises. This page shows who is most at risk, why the solutions differ from group to group, and how fast access can grow without locking in high emissions.',
    facts: [
      { value: '77', label: 'countries analysed for cooling access risk', source: 'SEforALL Chilling Prospects 2025' },
      { value: '3', label: 'risk groups, each facing a different cooling challenge', source: 'SEforALL Chilling Prospects 2025' },
      { value: '+50M', label: 'more people at high risk by 2030 than in 2024 under business as usual', source: 'SEforALL Chilling Prospects 2025' },
    ],
    sections: [
      { topic: 'Why it matters', title: 'Why it matters', text: 'Cooling for food, health and work, and the headline numbers on people at risk.' },
      { topic: 'Groups at risk', title: 'Groups at risk', text: 'The three risk groups, where they live and what each one needs.' },
      { topic: 'Cooling for all', title: 'Cooling for all', text: 'The solutions that can close the access gap fast enough to matter.' },
      { topic: 'Resources', title: 'Resources', text: 'Reports and data on cooling access and heat vulnerability.' },
    ],
  },
  {
    view: 'policy', label: '5. National Plans & Commitments', icon: 'fa-scale-balanced', color: '#7c3aed',
    eyebrow: 'Pillar 5 · National Plans & Commitments',
    title: 'Which countries put cooling in their plans and pledges?',
    intro: 'Cooling used to be invisible in climate policy. This page tracks the commitments that changed that, from the Global Cooling Pledge to National Cooling Action Plans, and lets you look up any country.',
    facts: [
      { value: '68%', label: 'Global Cooling Pledge target: cooling emissions at least 68% below 2022 levels by 2050', source: 'Cool Coalition' },
      { value: '134', label: 'countries reference cooling in their national climate or energy plans', source: 'UNEP Global Cooling Watch 2025' },
      { value: 'COP28', label: 'where the Global Cooling Pledge was launched, Dubai 2023', source: 'Cool Coalition' },
    ],
    sections: [
      { topic: 'Why it matters', title: 'Why it matters', text: 'How cooling moved from a blind spot to a climate policy priority.' },
      { topic: 'Policy instruments', title: 'Policy instruments', text: 'The pledge, NDCs, NCAPs and Kigali plans: what each one is and does.' },
      { topic: 'Where things stand', title: 'Where things stand', text: 'From pledges to implementation, with the latest counts.' },
      { topic: 'Plans map', title: 'Plans map', text: 'Pledge and NCAP status for every country on one map.' },
      { topic: 'NCAP lookup', title: 'NCAP lookup', text: 'Check whether a country has a national cooling plan, and open it.' },
      { topic: 'All plans', title: 'All plans', text: 'Every national cooling plan we track, sortable by status and year.' },
      { topic: 'Way forward', title: 'Way forward', text: 'What effective cooling policy looks like from here.' },
      { topic: 'Resources', title: 'Resources', text: 'Guides and reports on cooling policy.' },
    ],
  },
];

export const sitePage = (view: string) => SITE_PAGES.find(p => p.view === view);
