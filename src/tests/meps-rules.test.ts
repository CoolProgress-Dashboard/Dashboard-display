import { describe, expect, it } from 'vitest';
import { completeMeps, isLabelRecord, isMepsRecord, ruleCodes } from '$lib/data/meps-rules';

const row = (country_code: string, equipment_type: string, policy_instrument: string, policy_name = 'x') => ({ country_code, equipment_type, policy_instrument, policy_name });
const rows = completeMeps([
  row('EUN', 'Air Conditioning', 'MEPS and Label'), row('SWE', 'Air Conditioning', 'Label'),
  row('UKR', 'Air Conditioning', 'Label'), row('COL', 'Air Conditioning', 'Label'), row('COL', 'Domestic Refrigeration', 'Label'), row('PER', 'Air Conditioning', 'Label'),
  row('EUN', 'Fans', 'MEPS', '(EU) 2024/1834 (industrial fans only, 125W-500kW) - NO ceiling fan MEPS'), row('EGY', 'Domestic Refrigeration', 'MEPS')
]);
const of = (code: string, equipment: string) => rows.filter(r => ruleCodes(code).includes(r.country_code) && r.equipment_type === equipment);

describe('standards map and lookup', () => {
  it('counts EU standards in Sweden', () => expect(of('SWE', 'Air Conditioning').some(isMepsRecord)).toBe(true));
  it('does not count standards for industrial fans', () => expect(of('SWE', 'Fans')).toEqual([]));
  it('counts the standards in Ukraine and Colombia, and only a label in Peru', () => {
    expect(of('UKR', 'Air Conditioning').some(isMepsRecord)).toBe(true);
    for (const e of ['Air Conditioning', 'Domestic Refrigeration']) {
      expect(of('COL', e).some(isMepsRecord)).toBe(true);
      expect(of('PER', e).some(isMepsRecord)).toBe(false);
    }
  });
  it('adds confirmed laws that CLASP does not list', () => {
    for (const e of ['Air Conditioning', 'Domestic Refrigeration']) expect(of('NOR', e).some(isMepsRecord) && of('NOR', e).some(isLabelRecord)).toBe(true);
    expect(of('EGY', 'Domestic Refrigeration').filter(isLabelRecord)).toHaveLength(1);
    expect(of('EGY', 'Domestic Refrigeration').filter(isMepsRecord)).toHaveLength(1);
  });
});
