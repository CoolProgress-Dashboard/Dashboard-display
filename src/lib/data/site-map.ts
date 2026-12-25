// site-map.ts - the landing section at the top of each page (17 Dec 2026)
// Every page opens with its own landing: what the page answers and three key figures.
// The sections are listed only in the sticky "On this page" bar (built from data-topic).
// Figures are taken from the text already on each page, with the same sources.

// from is optional: with them the landing shows the move from the start value to today's value.
// bar = [start, today] as percent of the bar width.
// trend = arrow next to the figure: which way it moves, and whether that is good. Leave it out for plain counts.
export interface LandingFact { value: string; label: string; source: string; icon?: string; kicker?: string; from?: string; fromYear?: string | number; toYear?: string | number; color?: string; trend?: { up: boolean; good: boolean } }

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
    eyebrow: 'The CoolProgress Dashboard',
    title: 'Track progress across five pillars',
    intro: 'Cooling protects health and food, but it also causes about 7% of global greenhouse gas emissions (HEAT calculation with UNEP values for 2022). CoolProgress tracks the shift to efficient, climate-friendly cooling for everyone, with a focus on air conditioners, refrigerators and fans.',
    facts: [], // the page shows only the five pillar cards
  },
  {
    view: 'overview', label: 'Strategic Summary', icon: 'fa-compass', color: '#0369a1',
    eyebrow: 'Strategic Summary',
    title: 'Cooling emissions could rise by three quarters by 2050, or almost disappear.',
    intro: 'Five steps decide which way it goes. In our assessment, grants for better building rules are the most urgent way to cut emissions. This page shows what is missing, who can act and how funding helps.',
    facts: [], // the opening chart carries the figures
  },
  {
    view: 'emissions', label: '1. Emissions', icon: 'fa-smog', color: '#dc2626',
    eyebrow: 'Pillar 1 · Emissions',
    title: 'How much does cooling add to climate change, and where is it heading?',
    intro: 'Cooling warms the planet twice: through the electricity that runs the equipment and through the refrigerants that leak from it. This page follows air conditioners, refrigerators and fans in homes from today to 2050, and in the ranking to 2070.',
    facts: [], // live figures, see EmissionsPillar
  },
  {
    view: 'meps', label: '2. Product Efficiency', icon: 'fa-bolt', color: '#d97706',
    eyebrow: 'Pillar 2 · Product Efficiency',
    title: 'Which countries set efficiency standards, and how strict are they?',
    intro: 'Minimum Energy Performance Standards (MEPS) set the floor for air conditioners and refrigerators in the countries that have them, and energy labels push buyers above it. More than 80 countries have a standard in force, but many limits are still below the level that the UN initiative United for Efficiency (U4E) recommended in 2019 for small units in hot and humid climates. Singapore, Japan and, for units that only cool, China already reach it.',
    facts: [
      { value: '120+', label: 'countries have an efficiency standard for cooling equipment in force, adopted or in preparation', source: 'CLASP Policy Resource Center, 2026' },
      { value: 'About twice', label: 'as much electricity: what the average new air conditioner uses for the same cooling, compared with the best models available', source: 'IEA, 2025' },
      { value: '45%', label: 'of India’s peak demand could come from air conditioning in all buildings by 2050, up from about 10% in 2016', source: 'IEA, 2018', trend: { up: true, good: false } },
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
    intro: 'Cooling protects health, food and livelihoods as heat rises. This page shows who is most at risk, how the groups differ, and what helps.',
    facts: [
      { value: '1.09 billion', label: 'people are at high risk of lacking the cooling they need (2025, 77 countries)', source: 'SEforALL Global Cooling Access Dashboard, 2026' },
      { value: '550 million', label: 'of them are women', source: 'SEforALL Global Cooling Access Dashboard, 2026' },
      { value: '+61 million', label: 'more people at high risk in 2030 than in 2025 (projection)', source: 'SEforALL Global Cooling Access Dashboard, 2026', trend: { up: true, good: false } },
    ],
  },
  {
    view: 'policy', label: '5. National Plans & Commitments', icon: 'fa-scale-balanced', color: '#7c3aed',
    eyebrow: 'Pillar 5 · National Plans & Commitments',
    title: 'Which countries put cooling in their plans and pledges?',
    intro: 'This page shows what countries have promised on cooling and which rules they have, from the Global Cooling Pledge and National Cooling Action Plans to national laws, and lets you look up any country.',
    facts: [], // live figures, see PolicyPillar
  },
  {
    view: 'news', label: 'Cool News', icon: 'fa-newspaper', color: '#15803d',
    eyebrow: 'Cool News',
    title: 'What is new in the world of cooling?',
    intro: 'Interesting stories from around the world of cooling, newest first.',
    facts: [],
  },
  {
    view: 'feedback', label: 'Give Feedback', icon: 'fa-comment-dots', color: '#15803d',
    eyebrow: 'Feedback',
    title: 'Share your feedback',
    intro: 'Help us improve CoolProgress. Your input shapes what gets built next.',
    facts: [],
  },
  {
    view: 'sources', label: 'Source Book', icon: 'fa-book', color: '#15803d',
    eyebrow: 'Source Book',
    title: 'Which sources stand behind the figures, and how good are they?',
    intro: 'Public sources by category, with a rating, the date of the last check and the date of the next one. New sources that we do not use yet have their own part.',
    facts: [], // counted from the data, see SourceBook
  },
  {
    view: 'data', label: 'Key Data Tables', icon: 'fa-table', color: '#15803d',
    eyebrow: 'Key Data Tables',
    title: 'The main figures behind the pages, as tables',
    intro: 'The tables show the same numbers as the charts. Each one names its source and years and can be downloaded as a csv file for a spreadsheet.',
    facts: [],
  },
  {
    view: 'mindmap', label: 'Mind Map', icon: 'fa-diagram-project', color: '#15803d',
    eyebrow: 'Mind Map',
    title: 'The emission results at a glance',
    intro: 'Without new policies, emissions from cooling in homes would more than double by 2050. The mind map shows what causes them, what could lower them and how certain the figures are. Each branch links to the page with the details.',
    facts: [],
  },
];

export const sitePage = (view: string) => SITE_PAGES.find(p => p.view === view);
