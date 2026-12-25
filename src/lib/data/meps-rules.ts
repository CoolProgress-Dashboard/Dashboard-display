// meps-rules.ts - the CLASP policy records (`meps` table), corrected for the standards map and the country lookup.
import { EU, RULES, RULE_COUNTRIES } from './national-rules';
import type { Meps } from '$lib/services/dashboard-types';

export const isMepsRecord = (r: Meps) => !!(r.policy_instrument?.includes('MEPS') || r.policy_instrument?.includes('Minimum Performance Standard'));
export const isLabelRecord = (r: Meps) => !!r.policy_instrument?.includes('Label');

/** EU rules count in all 27 member countries, next to their own records */
export const ruleCodes = (code: string): string[] => (EU.has(code) ? [code, 'EUN'] : [code]);

const APPLIANCES: [string, RegExp][] = [['Air Conditioning', /air condition/i], ['Domestic Refrigeration', /refrigerat/i]];
const INSTRUMENTS = [['efficiency standard', 'MEPS', isMepsRecord], ['energy label', 'Label', isLabelRecord]] as const;

/** Leaves out standards for industrial fans, which do not cover household fans, and adds confirmed national laws in force where CLASP has no record */
export function completeMeps(clasp: Meps[]): Meps[] {
  if (!clasp.length) return clasp;
  const rows = clasp.filter(m => !/industrial fans only/i.test(m.policy_name ?? ''));
  const names = new Map(RULE_COUNTRIES);
  const laws = RULES.filter(r => r.by !== 'EU' && r.status === 'in force' && r.check === 'confirmed');
  const missing = APPLIANCES.flatMap(([equipment_type, product]) => INSTRUMENTS.flatMap(([area, policy_instrument, has]) => laws
    .filter(r => r.area === area && product.test(r.product) && !rows.some(m => m.country_code === r.by && m.equipment_type === equipment_type && has(m)))
    .map((r): Meps => ({ country_code: r.by, country_name: names.get(r.by), policy_name: r.name, equipment_type, policy_instrument, requirement_type: 'Mandatory', status: 'In force' }))));
  return [...rows, ...missing];
}
