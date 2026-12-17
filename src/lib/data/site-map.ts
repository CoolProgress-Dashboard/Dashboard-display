// site-map.ts - what the landing page offers (Noah/CCC, 9 Nov 2026: OV-24)
// Each page lists the topics a visitor can jump to. A topic label MUST match the
// data-topic attribute on that page's section title, otherwise the deep link
// (/dashboard/<view>#topic=<slug>) opens the page at the top instead of the section.

export interface SitePage {
  view: string;
  label: string;
  icon: string;
  color: string;
  question: string;   // the question this page answers, in plain words
  topics: string[];
}

export const topicSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const topicHref = (view: string, topic: string) => `/dashboard/${view}#topic=${topicSlug(topic)}`;

export const SUMMARY_PAGE: SitePage = {
  view: 'overview',
  label: 'Strategic Summary',
  icon: 'fa-compass',
  color: '#0369a1',
  question: 'Why cooling matters for climate and people, and where the biggest opportunities are.',
  topics: ['Emission sources', 'The opportunity', 'Five pillars'],
};

export const PROGRESS_PAGE: SitePage = {
  view: 'progress',
  label: 'Progress',
  icon: 'fa-gauge-high',
  color: '#15803d',
  question: 'Is the market moving? Inverter share and refrigerant GWP in new household air conditioners.',
  topics: ['Inverter share', 'Refrigerant GWP', 'About the data'],
};

export const PILLAR_PAGES: SitePage[] = [
  {
    view: 'emissions', label: 'Emissions', icon: 'fa-smog', color: '#dc2626',
    question: 'How much cooling adds to climate change, country by country, and where it is heading.',
    topics: ['Why it matters', 'Country emissions', 'Scenario pathways', 'Appliance growth'],
  },
  {
    view: 'meps', label: 'Product Efficiency', icon: 'fa-bolt', color: '#d97706',
    question: 'Which countries set energy efficiency standards for ACs and fridges, and how strict they are.',
    topics: ['Standards map', 'Global progress', 'Recent updates', 'Hot climates', 'Efficient fans'],
  },
  {
    view: 'kigali', label: 'Refrigerant Transition', icon: 'fa-flask', color: '#0891b2',
    question: 'How the world is moving away from climate-warming refrigerants under the Kigali Amendment.',
    topics: ['What low GWP means', 'Who has ratified', 'Safe alternatives', 'Managing the transition'],
  },
  {
    view: 'access', label: 'Access & Vulnerability', icon: 'fa-people-roof', color: '#2D7D5A',
    question: 'Who lacks the cooling they need to stay safe, and how fast that can change.',
    topics: ['Why it matters', 'Groups at risk', 'Cooling for all'],
  },
  {
    view: 'policy', label: 'National Plans & Commitments', icon: 'fa-scale-balanced', color: '#7c3aed',
    question: 'Which countries put cooling in their climate plans, pledges and National Cooling Action Plans.',
    topics: ['Plans map', 'NCAP lookup', 'All plans', 'Policy instruments'],
  },
];
