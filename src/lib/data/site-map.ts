// site-map.ts - the landing section at the top of each page (Manuel, 17 Dec 2026)
// Every page opens with its own landing: what the page answers and three key figures.
// The sections are listed only in the sticky "On this page" bar (built from data-topic).
// Figures are taken from the text already on each page, with the same sources.

// from/delta/bar are optional: with them the landing shows the move from the start value to today's value.
// bar = [start, today] as percent of the bar width.
// trend = arrow next to the figure: which way it moves, and whether that is good. Leave it out for plain counts.
export interface LandingFact { value: string; label: string; source: string; icon?: string; kicker?: string; from?: string; fromYear?: string | number; toYear?: string | number; delta?: string; bar?: [number, number]; color?: string; trend?: { up: boolean; good: boolean } }

export interface SitePage {
  view: string;
  label: string;      // as in the sidebar
  icon: string;
  color: string;
  eyebrow: string;
  title: string;
  intro: string;
  facts: LandingFact[];
}

export const topicSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const SITE_PAGES: SitePage[] = [
  {
    view: 'progress', label: 'Progress', icon: 'fa-gauge-high', color: '#15803d',
    eyebrow: 'Progress',
    title: 'Is the cooling market moving?',
    intro: 'Progress is tracked on what is actually sold, not on modelled scenarios. This page follows two signals in new household air conditioners: how many are efficient inverter units, and how much the refrigerant inside them warms the planet. Each signal starts with the global picture, then each region on its own.',
    facts: [], // the page shows only the five pillar cards
  },
  {
    view: 'overview', label: 'Strategic Summary', icon: 'fa-compass', color: '#0369a1',
    eyebrow: 'Strategic Summary',
    title: 'Cooling emissions could almost double by 2050, or almost disappear.',
    intro: 'What happens depends on three things: the equipment we buy, the refrigerant inside it and the electricity that runs it. This page explains the choice, and the five pillars track how the world is doing.',
    facts: [], // the opening chart (CoolingChoiceChart) carries the key figures
  },
  {
    view: 'emissions', label: '1. Emissions', icon: 'fa-smog', color: '#dc2626',
    eyebrow: 'Pillar 1 · Emissions',
    title: 'How much does cooling add to climate change, and where is it heading?',
    intro: 'Cooling warms the planet twice: through the electricity that runs the equipment and through the refrigerants that leak from it. This page follows household air conditioners, refrigerators and fans from today to 2050.',
    facts: [
      { value: '2.0 Gt', label: 'CO₂e a year today (2025), about four fifths from electricity and one fifth from refrigerants', source: 'CLASP Mepsy, GCI/HEAT', bar: [53, 53], delta: 'Today' },
      { value: '3.8 Gt', label: 'a year by 2050 without new policies', source: 'CLASP Mepsy, GCI/HEAT', trend: { up: true, good: false }, bar: [53, 100], delta: 'Almost twice today' },
      { value: '1.4 Gt', label: 'a year by 2050 with the best technology and the Kigali phase-down', source: 'CLASP Mepsy, GCI/HEAT', trend: { up: false, good: true }, bar: [53, 37], delta: 'About 30% below today', color: '#15803d' },
    ],
  },
  {
    view: 'meps', label: '2. Product Efficiency', icon: 'fa-bolt', color: '#d97706',
    eyebrow: 'Pillar 2 · Product Efficiency',
    title: 'Which countries set efficiency standards, and how strict are they?',
    intro: 'Minimum Energy Performance Standards (MEPS) set the floor for every air conditioner and fridge sold, and energy labels push buyers above it. This page starts with what is being sold, then shows which countries set standards and how strict they are.',
    facts: [
      { value: '120+', label: 'countries have an efficiency standard for cooling equipment in force, adopted or in preparation', source: 'CLASP Policy Resource Center' },
      { value: '2 to 3 times', label: 'more electricity used by the weakest units still allowed than by the best on the market', source: 'IEA, U4E' },
      { value: '45%', label: 'of India’s peak demand could come from cooling by 2050, up from about 10% in 2016', source: 'IEA', trend: { up: true, good: false } },
    ],
  },
  {
    view: 'kigali', label: '3. Refrigerant Transition', icon: 'fa-flask', color: '#0891b2',
    eyebrow: 'Pillar 3 · Refrigerant Transition',
    title: 'How is the world moving away from climate-warming refrigerants?',
    intro: 'Most cooling equipment runs on HFC refrigerants that trap hundreds to thousands of times more heat than CO₂ when they leak. The Kigali Amendment sets a binding schedule to phase them down. This page starts with the refrigerants in new air conditioners, then explains the treaty, who has ratified it and the alternatives.',
    facts: [], // live figures, see KigaliPillar
  },
  {
    view: 'access', label: '4. Access & Vulnerability', icon: 'fa-people-roof', color: '#2D7D5A',
    eyebrow: 'Pillar 4 · Access & Vulnerability',
    title: 'Who lacks the cooling they need to stay safe?',
    intro: 'Cooling protects health, food and livelihoods as heat rises. This page shows who is most at risk, why the solutions differ from group to group, and how fast access can grow without locking in high emissions.',
    facts: [
      { value: '1 billion', label: 'people are at high risk because they lack cooling (2024, 77 countries)', source: 'SEforALL Chilling Prospects 2025' },
      { value: '512 million', label: 'of them are women', source: 'SEforALL Chilling Prospects 2025' },
      { value: '+50 million', label: 'more people at high risk by 2030, because the population grows faster than access', source: 'SEforALL Chilling Prospects 2025', trend: { up: true, good: false } },
    ],
  },
  {
    view: 'policy', label: '5. National Plans & Commitments', icon: 'fa-scale-balanced', color: '#7c3aed',
    eyebrow: 'Pillar 5 · National Plans & Commitments',
    title: 'Which countries put cooling in their plans and pledges?',
    intro: 'Cooling used to be invisible in climate policy. This page tracks the commitments that changed that, from the Global Cooling Pledge to National Cooling Action Plans, and lets you look up any country.',
    facts: [], // live figures, see PolicyPillar
  },
];

export const sitePage = (view: string) => SITE_PAGES.find(p => p.view === view);
