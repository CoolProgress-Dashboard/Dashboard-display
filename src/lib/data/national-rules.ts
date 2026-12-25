// national-rules.ts - laws, standards, labels and plans for cooling in each country, for the map on the policy page.
// The rows come from the project's rules table (checked 25 December 2026). Rules of the EU count for all 27 members.
import data from './national-rules.json';
import { NO_DATA, STATUS } from '$lib/components/shared/colors';

export type NationalRule = {
  by: string; area: string; product: string; name: string; status: string; date?: string;
  /** refrigerant laws: 'gwp' = limits the global warming potential of new air conditioners, 'r22' = bans only R-22 and similar gases */
  limit?: string; what?: string; next?: string; url: string; due: string; check: string;
};
export const RULES = data.rules as NationalRule[];
export const RULES_DATE = data.date;
export const EU = new Set(data.eu);
/** Countries with at least one rule, with their names, in alphabetical order */
export const RULE_COUNTRIES = (Object.entries(data.names) as [string, string][]).sort((a, b) => a[1].localeCompare(b[1]));

export const RULE_TOPICS = [
  { key: 'refrigerant', label: 'Refrigerant limits', areas: ['refrigerant', 'pfas'] },
  { key: 'efficiency', label: 'Efficiency standards and labels', areas: ['efficiency standard', 'energy label'] },
  { key: 'power', label: 'Power sector and energy laws', areas: ['power sector', 'energy law'] },
] as const;
export type RuleTopic = (typeof RULE_TOPICS)[number]['key'];

/** Strongest first: a country takes the colour of its strongest rule */
export const RULE_LEVELS = [
  { status: 'in force', label: 'Law in force', color: STATUS.ADVANCED },
  { status: 'adopted, applies later', label: 'Adopted, applies later', color: STATUS.GOOD },
  { status: 'proposed or under review', label: 'Proposed or under review', color: STATUS.DEVELOPING },
  { status: 'plan or strategy', label: 'Plan or strategy', color: STATUS.MINIMAL },
] as const;
/** For refrigerants the map shows what the law limits in new air conditioners, because almost every country has some law on refrigerants */
export const REFRIGERANT_LEVELS = [
  { test: (r: NationalRule) => r.limit === 'gwp' && r.status === 'in force', label: 'Law in force limits the global warming potential (GWP)', color: STATUS.ADVANCED },
  { test: (r: NationalRule) => r.limit === 'gwp' && r.status === 'adopted, applies later', label: 'GWP limit adopted, applies later', color: STATUS.GOOD },
  { test: (r: NationalRule) => r.limit === 'r22', label: 'Law bans only R-22 and similar gases', color: STATUS.DEVELOPING },
  { test: (r: NationalRule) => r.limit === 'gwp', label: 'GWP limit planned, not yet law', color: STATUS.MINIMAL },
  { test: () => true, label: 'Refrigerant law without a limit for the common refrigerants in new air conditioners', color: '#b8c0cc' },
];
export const levelsOf = (topic: RuleTopic): readonly { label: string; color: string }[] => (topic === 'refrigerant' ? REFRIGERANT_LEVELS : RULE_LEVELS);
export const NOT_CHECKED = { label: 'Not checked yet, or no rule found', color: NO_DATA };

/** Long texts: the first sentence stays visible, the rest goes into a fold-out */
export const splitText = (text: string): [string, string] => {
  const at = text.split(/\s+/).length > 40 ? text.search(/(?<=[a-z0-9)%°]\.)\s+(?=[A-Z])/) : -1;
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at).trim()];
};
/** 'In force' is said once when the date already says it */
export const statusLine = (r: NationalRule) => {
  const status = r.status[0].toUpperCase() + r.status.slice(1);
  return [r.date?.startsWith('In force') && r.status === 'in force' ? r.date : [status, r.date].filter(Boolean).join(' · '), r.by === 'EU' ? 'Rule of the EU' : ''].filter(Boolean).join(' · ');
};

export const rulesOf = (code: string, topic?: RuleTopic): NationalRule[] => {
  const areas: readonly string[] | undefined = RULE_TOPICS.find((t) => t.key === topic)?.areas;
  return RULES.filter((r) => (r.by === code || (r.by === 'EU' && EU.has(code))) && (!areas || areas.includes(r.area)))
    .sort((a, b) => rank(a) - rank(b));
};
const rank = (r: NationalRule) => RULE_LEVELS.findIndex((l) => l.status === r.status);
export const ruleLevel = (code: string, topic: RuleTopic) => {
  const rules = rulesOf(code, topic);
  if (!rules.length) return NOT_CHECKED;
  return topic === 'refrigerant' ? REFRIGERANT_LEVELS.find((l) => rules.some(l.test))! : RULE_LEVELS[rank(rules[0])];
};
