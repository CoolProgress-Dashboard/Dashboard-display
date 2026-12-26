import { describe, expect, it } from 'vitest';
import { completeMeps, isLabelRecord, isMepsRecord, mepsLevel, ruleCodes } from '$lib/data/meps-rules';

const row = (country_code: string, equipment_type: string, policy_instrument: string, policy_name = 'x') => ({ country_code, equipment_type, policy_instrument, policy_name });
const rows = completeMeps([
  row('EUN', 'Air Conditioning', 'MEPS and Label'), row('SWE', 'Air Conditioning', 'Label'),
  row('UKR', 'Air Conditioning', 'Label'), row('COL', 'Air Conditioning', 'Label'), row('COL', 'Domestic Refrigeration', 'Label'), row('PER', 'Air Conditioning', 'Label'),
  { ...row('HND', 'Domestic Refrigeration', 'MEPS', 'draft'), status: 'Under development' },
  row('IDN', 'Air Conditioning', 'MEPS and Label', 'old act'), row('IDN', 'Air Conditioning', 'MEPS and Label', 'draft'),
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
  it('replaces wrong records by one corrected record', () => {
    expect(of('IDN', 'Air Conditioning')).toHaveLength(1);
    expect(of('IDN', 'Air Conditioning')[0].policy_name).toContain('134.K');
  });
  it('shows binding laws where CLASP only lists drafts', () => {
    expect(of('HND', 'Domestic Refrigeration').filter(isMepsRecord).map(r => r.status)).toEqual(['In force']);
  });
  it('marks standards that apply later as adopted', () => {
    expect(of('KAZ', 'Air Conditioning').filter(isMepsRecord).map(r => r.status)).toEqual(['Adopted']);
    expect(of('BLZ', 'Air Conditioning').some(isMepsRecord)).toBe(false);
  });
  it('adds confirmed laws that CLASP does not list', () => {
    for (const e of ['Air Conditioning', 'Domestic Refrigeration']) expect(of('NOR', e).some(isMepsRecord) && of('NOR', e).some(isLabelRecord)).toBe(true);
    expect(of('EGY', 'Domestic Refrigeration').filter(isLabelRecord)).toHaveLength(1);
    expect(of('EGY', 'Domestic Refrigeration').filter(isMepsRecord)).toHaveLength(1);
  });
});

describe('map level', () => {
  const rec = (requirement_type: string, status: string, policy_instrument = 'MEPS and Label') => ({ ...row('XXX', 'Fans', policy_instrument), requirement_type, status });
  it('counts only binding rules in force', () => {
    expect(mepsLevel([rec('Mandatory', 'Entered into force, Adopted, Revised')]).level).toBe('both');
    expect(mepsLevel([rec('MEPS', 'mandatory')]).level).toBe('both');
    for (const r of [rec('Mandatory', 'Adopted'), rec('Mandatory', 'Under development'), rec('Voluntary', 'Entered into force, New'), rec('Mandatory', 'Entered into force, Revised, Superseded')]) expect(mepsLevel([r]).level).toBe('limited');
    expect(mepsLevel([]).level).toBe('critical');
  });
  it('keeps a mandatory label next to a voluntary standard', () => {
    expect(mepsLevel([rec('Voluntary', 'In force', 'MEPS'), rec('Mandatory', 'In force', 'Label')]).label).toBe('Label only');
  });
});
