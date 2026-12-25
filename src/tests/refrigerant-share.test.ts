import { describe, it, expect } from 'vitest';
import { shareFactors, type ShareRow } from '$lib/services/refrigerant-share';

const countries = [{ country_code: 'SAU', region: 'Asia' }, { country_code: 'FRA', region: 'Europe' }, { country_code: 'DEU', region: 'Europe' }];
const row = (country_code: string, stock: number, energy_twh: number, indirect_mt: number, direct_bau_mt: number): ShareRow => ({
  country_code, country_name: country_code, stock, energy_twh, energy_low_twh: energy_twh / 2, energy_high_twh: energy_twh * 2,
  indirect_mt, direct_bau_mt, direct_bau_low_mt: direct_bau_mt / 2, direct_bau_high_mt: direct_bau_mt * 2,
});
const rows = [row('SAU', 1e6, 3, 2.1, 0.2), row('FRA', 1e6, 0.4, 0.02, 0.12), row('DEU', 1e6, 0.4, 0.14, 0.14)];

describe('refrigerant share', () => {
  it('counts the EU once and splits each unit into electricity and refrigerant', () => {
    const { places, world } = shareFactors(rows, countries, 'country')!;
    expect([...places.keys()]).toEqual(['SAU', 'EU']);
    expect(places.get('SAU')).toMatchObject({ kwh: 3000, electricity: 2100, refrigerant: 200 });
    expect(places.get('SAU')!.share).toBeCloseTo(100 * 0.2 / 2.3);
    expect(places.get('EU')!.share).toBeCloseTo(100 * 0.26 / 0.42);
    expect(world.reasons).toEqual([]);
  });
  it('keeps the range around the share and names the largest cause first', () => {
    const sau = shareFactors(rows, countries, 'country')!.places.get('SAU')!;
    // a factor of 2 on both sides, combined: 2 to the power of the square root of 2
    expect(sau.high).toBeCloseTo(100 * (0.2 / 2.1 * 2 ** Math.SQRT2) / (1 + 0.2 / 2.1 * 2 ** Math.SQRT2));
    expect(sau.low).toBeLessThan(sau.share);
    expect(sau.reasons[0]).toBe('more electricity used per unit');
  });
  it('shows nothing when a country cannot be placed', () => {
    expect(shareFactors([row('XXX', 1, 1, 1, 1)], countries, 'region')).toBeNull();
    expect(shareFactors([], countries, 'region')).toBeNull();
  });
});
