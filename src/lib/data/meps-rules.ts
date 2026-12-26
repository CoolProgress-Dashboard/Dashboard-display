// meps-rules.ts - the CLASP policy records (`meps` table), corrected for the standards map and the country lookup.
import { EU, RULES, RULE_COUNTRIES } from './national-rules';
import type { Meps } from '$lib/services/dashboard-types';

export const isMepsRecord = (r: Meps) => !!(r.policy_instrument?.includes('MEPS') || r.policy_instrument?.includes('Minimum Performance Standard'));
export const isLabelRecord = (r: Meps) => !!r.policy_instrument?.includes('Label');

/** Drafts, voluntary schemes, replaced rules and standards that are only adopted (for example by a region) do not bind buyers and sellers */
export const isBinding = (r: Meps) => r.requirement_type !== 'Voluntary' && !/development|superseded/i.test(r.status ?? '') && (!/adopted/i.test(r.status ?? '') || /force/i.test(r.status ?? ''));

/** Level of a country on the standards map: only rules in force count as a standard or label */
export function mepsLevel(records: Meps[]): { level: string; label: string } {
  if (!records.length) return { level: 'critical', label: 'No policy on record' };
  const hasMeps = records.some(r => isMepsRecord(r) && isBinding(r));
  const hasLabel = records.some(r => isLabelRecord(r) && isBinding(r));
  if (hasMeps && hasLabel) return { level: 'both', label: 'Standard and label' };
  if (hasMeps) return { level: 'meps', label: 'Standard only' };
  if (hasLabel) return { level: 'labels', label: 'Label only' };
  return { level: 'limited', label: NOT_BINDING };
}
export const NOT_BINDING = 'Draft, voluntary or not in force';

/** EU rules count in all 27 member countries, next to their own records */
export const ruleCodes = (code: string): string[] => (EU.has(code) ? [code, 'EUN'] : [code]);

const APPLIANCES: [string, RegExp][] = [['Air Conditioning', /air condition/i], ['Domestic Refrigeration', /refrigerat/i]];
const INSTRUMENTS = [['efficiency standard', 'MEPS', isMepsRecord], ['energy label', 'Label', isLabelRecord]] as const;

/** Records that name a wrong or outdated act, checked against the legal texts on 25 December 2026: one corrected record replaces all records of that country and appliance.
 *  ponytail: kept here until the `meps` table itself is corrected, then this list can go */
const CORRECTED: Record<string, Partial<Meps>> = {
  'BRB Air Conditioning': { requirement_type: 'Voluntary' },
  'BRB Domestic Refrigeration': { requirement_type: 'Voluntary' },
  'BRB Fans': { requirement_type: 'Voluntary' },
  'BRA Air Conditioning': { policy_name: 'CGIEE Resolution No. 1/2022, stage 2, with Inmetro energy label', year_adopted: 2022, year_revised: undefined },
  'BRA Domestic Refrigeration': { policy_name: 'CGIEE Resolution No. 2/2023, stage 2, with Inmetro energy label', year_adopted: 2023, year_revised: undefined },
  'BRA Fans': { policy_name: 'Interministerial Ordinance No. 2/2017. The minimum covers ceiling fans only, while the Inmetro label also covers table, wall and pedestal fans' },
  'CHN Air Conditioning': { policy_name: 'GB 21455-2019, with China Energy Label', year_adopted: 2019, year_revised: undefined },
  'CHN Domestic Refrigeration': { policy_name: 'GB 12021.2-2025, with China Energy Label', year_adopted: 2025, year_revised: undefined },
  'CHN Fans': { policy_name: 'GB 12021.9-2021, with China Energy Label', year_adopted: 2021, year_revised: undefined },
  'EUN Air Conditioning': { policy_name: 'Regulation (EU) No 206/2012 (ecodesign) and Delegated Regulation (EU) No 626/2011 (energy label)', year_adopted: 2012, year_revised: undefined },
  'GHA Air Conditioning': { policy_name: 'L.I. 2458, Energy Efficiency Standards and Labelling (Air Conditioners) Regulations, 2022', year_adopted: 2022, year_revised: undefined },
  'GHA Domestic Refrigeration': { policy_name: 'L.I. 2441, Energy Efficiency Standards and Labelling (Refrigerating Appliances) Regulations, 2022', policy_instrument: 'MEPS and Label', year_adopted: 2022 },
  'GHA Fans': { policy_name: 'L.I. 2460, Energy Efficiency Standards and Labelling (Comfort Fans) Regulations, 2022', year_revised: undefined },
  'IDN Air Conditioning': { policy_name: 'Energy ministry decree 134.K/EK.07/DJE/2023, CSPF of at least 3.40', requirement_type: 'Mandatory', status: 'In force', year_adopted: 2021, year_revised: 2023 },
  'IND Air Conditioning': { policy_name: 'BEE star label (ISEER). The label is mandatory, and 1 star is the lowest class, so it works as a minimum in practice', year_adopted: 2024, year_revised: 2025 },
  'IND Domestic Refrigeration': { policy_name: 'BEE star label. The label is mandatory for models with one or two doors, and 1 star is the lowest class, so it works as a minimum in practice' },
  'IND Fans': { policy_name: 'BEE star label for ceiling fans. The label is mandatory, and 1 star is the lowest class, so it works as a minimum in practice', year_adopted: 2022, year_revised: 2024 },
  'JPN Air Conditioning': { policy_name: 'Top Runner Program (APF). The target is an average for each manufacturer, not a limit for each model' },
  'JPN Domestic Refrigeration': { policy_name: 'Top Runner Program (kWh a year). The target is an average for each manufacturer, not a limit for each model' },
  'KEN Air Conditioning': { policy_name: 'Energy (Appliances’ Energy Performance and Labelling) Regulations, 2016, with standard KS 2463:2019', year_revised: 2019 },
  'KEN Domestic Refrigeration': { policy_name: 'Energy (Appliances’ Energy Performance and Labelling) Regulations, 2016, with standard KS 2464-2:2020', year_revised: 2020 },
  'MYS Air Conditioning': { policy_name: 'Energy Efficiency and Conservation Regulations 2024, 2 stars: CSPF of at least 4.10 below 4.5 kW and 4.00 up to 7.1 kW', status: 'In force', year_adopted: 2024, year_revised: 2026 },
  'MYS Fans': { policy_name: 'Energy Efficiency and Conservation Regulations 2024, 2 stars: at least 2.58 m³/min per watt for ceiling fans', status: 'In force', year_adopted: 2024, year_revised: undefined },
  'NGA Air Conditioning': { policy_name: 'NIS 943:2024. Enforcement was announced for December 2026 or January 2027, and publication in the Federal Gazette is not confirmed. The mandatory label is still a draft', requirement_type: undefined, status: 'Adopted', year_revised: 2024 },
  'NGA Domestic Refrigeration': { policy_name: 'Energy label of the standards organisation SON, still a draft', policy_instrument: 'Label', requirement_type: undefined, status: 'Under development', year_adopted: undefined, year_revised: undefined, notes: undefined },
  'PHL Air Conditioning': { policy_name: 'Circular DC2020-06-0016 (minimum efficiency) and label guidelines for air conditioners of 2024', year_adopted: 2020, year_revised: 2024 },
  'PHL Fans': { policy_name: 'Label guidelines for electric fans of 2023. The rule is in force, but its enforcement on the market is planned only from 1 January 2027', policy_instrument: 'MEPS and Label', requirement_type: 'Mandatory', status: 'In force', year_adopted: 2023 },
  'TUR Air Conditioning': { policy_name: 'Ecodesign communiqué for air conditioners and fans, parallel to EU 206/2012, and energy label communiqué SGM/2013-11', requirement_type: 'Mandatory' },
  'TUR Domestic Refrigeration': { policy_name: 'Ecodesign communiqué SGM:2021/7 and energy label communiqué SGM:2021/8', policy_instrument: 'MEPS and Label', requirement_type: 'Mandatory' },
  'USA Domestic Refrigeration': { policy_name: 'DOE federal standards of 2014. Stricter limits were adopted in January 2024 and apply from 2029 or 2030, depending on the type' },
  'USA Fans': { policy_name: 'DOE standard for ceiling fans (airflow per watt)' },
  'VNM Air Conditioning': { policy_name: 'Decision 14/2023/QD-TTg with standard TCVN 7830:2021', requirement_type: 'Mandatory' }
};

/** Countries where CLASP only lists drafts or voluntary labels, although binding laws are in force: our confirmed laws replace its records */
const OWN_LAWS = new Set(['COL', 'GTM', 'HND', 'UKR']);

/** Leaves out standards for industrial fans, which do not cover household fans, corrects wrong records and adds confirmed national laws that are in force or adopted where CLASP has no record */
export function completeMeps(clasp: Meps[]): Meps[] {
  if (!clasp.length) return clasp;
  const seen = new Set<string>();
  const rows = clasp.filter(m => !/industrial fans only/i.test(m.policy_name ?? '') && !(OWN_LAWS.has(m.country_code) && APPLIANCES.some(([type]) => type === m.equipment_type))).flatMap(m => {
    const key = `${m.country_code} ${m.equipment_type}`;
    if (!CORRECTED[key]) return [m];
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ ...m, ...CORRECTED[key], notes: undefined }];
  });
  const names = new Map(RULE_COUNTRIES);
  const laws = RULES.filter(r => r.by !== 'EU' && (r.status === 'in force' || r.status === 'adopted, applies later') && r.check === 'confirmed');
  const missing = APPLIANCES.flatMap(([equipment_type, product]) => INSTRUMENTS.flatMap(([area, policy_instrument, has]) => laws
    .filter(r => r.area === area && product.test(r.product) && !rows.some(m => m.country_code === r.by && m.equipment_type === equipment_type && has(m)))
    .map((r): Meps => ({ country_code: r.by, country_name: names.get(r.by), policy_name: r.status === 'in force' ? r.name : `${r.name}. ${r.date}`, equipment_type, policy_instrument, requirement_type: 'Mandatory', status: r.status === 'in force' ? 'In force' : 'Adopted' }))));
  return [...rows, ...missing];
}
