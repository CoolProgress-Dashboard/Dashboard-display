import { describe, expect, it } from 'vitest';
import { sumCountryPledge } from '$lib/services/dashboard-data';

const power = [
  { year: 2022, bau_co2_mt: 30.2, bat_co2_mt: 30.2, bat_co2_nzg_mt: 28.7 },
  { year: 2050, bau_co2_mt: 32.4, bat_co2_mt: 11.3, bat_co2_nzg_mt: 0 },
];
const leaks = [
  { year: 2022, scenario_name: 'BAU', direct_emission_mt: 12.83 },
  { year: 2050, scenario_name: 'BAU', direct_emission_mt: 12.36 },
  { year: 2050, scenario_name: 'KIP_PLUS', direct_emission_mt: 0.37 },
];

describe('sumCountryPledge', () => {
  it('adds electricity and refrigerant leaks (Brazil)', () => {
    const d = sumCountryPledge(power, leaks)!;
    expect(d.start).toBeCloseTo(43.03);
    expect(d.bau).toBeCloseTo(44.76);
    expect(d.best).toBeCloseTo(11.67);
    expect(d.clean).toBeCloseTo(0.37);
  });
  it('returns null when a part is missing', () => {
    expect(sumCountryPledge(power, leaks.slice(0, 2))).toBeNull();
    expect(sumCountryPledge([], leaks)).toBeNull();
  });
});
