// news-lens.js: who a news item matters to, and which part of the dashboard it can change (Dietram, 23 Dec 2026).
// Plain JavaScript, because the weekly scan (scripts/check_cooling_news.mjs) and the pages use the same rules.
//
// Published names only, from these sources:
//   Partners: K-CEP Year Three Report, grants list (cleancoolingcollaborative.org/year-three-report), and the
//             Collaborative's page on super-efficient ACs (RMI).
//   Donors:   same report, list of funders; press releases of 15 Oct 2026 (Clean Cooling Collaborative) and 17 Nov 2026 (UNEP).
//   Focus countries: the regions with a spotlight on the Strategic Summary (country-spotlights.ts).
// ponytail: matches names in the text, so an item that names nobody gets no group; the reviewer can add the name to the summary.

/** @typedef {'partners' | 'donors' | 'countries' | 'stakeholders' | 'site'} Audience */

/** @type {{ key: Audience, label: string, names: string[] }[]} */
export const AUDIENCES = [
  { key: 'partners', label: 'Partners', names: [
    'CLASP', 'NRDC', 'Natural Resources Defense Council', 'Environmental Investigation Agency', 'Basel Agency for Sustainable Energy',
    'SEforALL', 'Sustainable Energy for All', 'LBNL', 'Lawrence Berkeley National Laboratory', 'RMI', 'Instituto Clima e Sociedade',
    'Climate Group', 'UNDP', 'UNIDO', 'GIZ', 'Energy Foundation China', 'E3G', 'CDP', 'Ashden', 'Health Care Without Harm',
    'Global Cool Cities Alliance', 'Climate Policy Initiative', 'Iniciativa Climática de México', 'Clean Cooling Collaborative',
  ] },
  { key: 'donors', label: 'Donors', names: [
    'ClimateWorks', 'Sequoia Climate Foundation', 'Children’s Investment Fund Foundation', "Children's Investment Fund Foundation", 'CIFF',
    'Hewlett Foundation', 'IKEA Foundation', 'Oak Foundation', 'Packard Foundation', 'MacArthur Foundation', 'Heising-Simons Foundation',
    'Grantham Environmental Trust', 'Spitzer Charitable Trust', 'Climate philanthropies', 'Multilateral Fund', 'Green Climate Fund',
    'Global Environment Facility', 'Climate and Clean Air Coalition', 'World Bank', 'Swiss Agency for Development',
  ] },
  { key: 'countries', label: 'Focus countries', names: [
    'China', 'Chinese', 'India', 'Indian', 'Southeast Asia', 'ASEAN', 'Indonesia', 'Viet Nam', 'Vietnam', 'Thailand', 'Thai', 'Philippines',
    'Malaysia', 'Cambodia', 'Lao PDR', 'Myanmar', 'Singapore', 'Africa', 'African', 'Nigeria', 'Kenya', 'Ghana', 'Egypt', 'Morocco', 'Tunisia',
    'Algeria', 'South Africa', 'South Sudan', 'Rwanda', 'Senegal', 'Ethiopia', 'Uganda', 'Tanzania', 'Somalia', 'Djibouti', 'Burkina Faso',
    'Côte d’Ivoire', 'Cameroon', 'Zambia', 'Zimbabwe', 'Mozambique', 'Madagascar', 'Latin America', 'Brazil', 'Brazilian', 'Mexico',
    'Colombia', 'Chile', 'Argentina', 'Peru', 'Ecuador', 'Costa Rica', 'Panama',
  ] },
  { key: 'stakeholders', label: 'Key stakeholders', names: [
    'UNEP', 'UN Environment', 'Cool Coalition', 'OzonAction', 'Ozone Secretariat', 'Montreal Protocol', 'Kigali Amendment', 'Global Cooling Pledge',
    'United for Efficiency', 'U4E', 'IEA', 'International Energy Agency', 'COP31', 'COP32', 'Gree', 'Midea', 'Haier', 'Daikin', 'Carrier', 'Trane',
  ] },
  { key: 'site', label: 'Changes this dashboard', names: [] }, // set by the item (site_update), not by a name
];

/** @param {string} text @param {string} name */
const mentions = (text, name) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(text);

/** Groups a news item matters to. @param {string} text @param {boolean} [changesSite] @returns {Audience[]} */
export const audiencesOf = (text, changesSite = false) =>
  AUDIENCES.filter((a) => (a.key === 'site' ? changesSite : a.names.some((n) => mentions(text, n)))).map((a) => a.key);

/** Headline of a decision, law, plan, money or market change. Heat records, studies, invitations and opinion pieces do not count. @param {string} headline */
export const isDecision = (headline) =>
  !/\b(join us|to host|webinar|pavilion)\b/i.test(headline) &&
  /\b(launch(es|ed)|adopt(s|ed)|approv(es|ed)|ratif(y|ies|ied)|joins?|signs?|agrees?|commits?|funding|fund|million|replenish\w*|bans?|mandatory|regulations?|standards?|guidelines?|MEPS|NCAPs?|action plan|partner to|advances)\b/i.test(headline);

/** Changes in the world that make a figure, map or table on the dashboard out of date. */
export const UPDATE_TRIGGERS = [
  { key: 'ncap', test: /national cooling (action )?plan|\bNCAPs?\b/i, page: 'National Plans & Commitments',
    where: 'Supabase table `ncap` (year, plan_status, document_url, source_url, verified_on). It feeds the plan map, the plan search and the number of plans.' },
  { key: 'kigali', test: /ratif\w+.*kigali|kigali.*ratif/i, page: 'Refrigerant Transition',
    where: 'Supabase table `kip` (kigali_party). It feeds the map and the count. The number of parties is also written in config.ts, pillar-content.ts, view-meta-v2.ts and KigaliPillar.svelte.' },
  { key: 'pledge', test: /join\w* the global cooling pledge|pledge signator/i, page: 'National Plans & Commitments and Progress',
    where: 'Supabase table `global_cooling_pledge` (signatory) and `globalCoolingPledge` in partner-data.ts.' },
  { key: 'meps', test: /minimum energy performance|\bMEPS\b|efficiency (standard|label)/i, page: 'Product Efficiency',
    where: 'The minimum standards behind the map, the country search and the chart "Minimum efficiency for new air conditioners is rising".' },
  { key: 'hfc', test: /\bHFC\b.*(quota|ban|licen[cs]|limit)|F-gas/i, page: 'Refrigerant Transition',
    where: 'The national HFC rules shown on the page and the phase-down steps in the Kigali tables.' },
];

/** First trigger that fits, or null. @param {string} text */
export const triggerFor = (text) => UPDATE_TRIGGERS.find((t) => t.test.test(text)) ?? null;

/**
 * Ready-to-paste instruction for the coding assistant that makes the change in the dashboard repository.
 * @param {{ category?: string, headline: string, summary?: string | null, site_update: string | null, source_label: string, source_url: string }} i
 * @param {string} [date]
 */
export function sitePrompt(i, date = '') {
  const t = UPDATE_TRIGGERS.find((x) => x.key === i.category) ?? triggerFor(`${i.headline} ${i.summary ?? ''}`);
  return `In the Cool Progress dashboard repository (CoolProgress-Dashboard/Dashboard-display), make this change: ${i.site_update}\n` +
    `Reason: "${i.headline}"${date ? ` (${date})` : ''}. Source: ${i.source_label}, ${i.source_url}\n` +
    (t ? `Page: ${t.page}. Where: ${t.where}\n` : '') +
    `First open the source and confirm the fact. Then update the data, and every count, map and table that depends on it. ` +
    `Database changes: write the SQL for a person to run, do not run it. Run the build, open a pull request, and list what you changed and what you could not verify.`;
}
