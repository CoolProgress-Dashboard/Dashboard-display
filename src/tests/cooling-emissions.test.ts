import { expect, it } from 'vitest';
import { coolingToClasp, coolingToSubcool, sumCountryPledge } from '$lib/services/dashboard-data';

const row = (year: number, extra = {}) => ({
  country_code: 'AAA', country_name: 'A', appliance: 'AC' as const, year, stock: 10, energy_twh: 100, indirect_mt: 50, indirect_nz_mt: 0, indirect_iea_mt: 30, indirect_national_mt: 15,
  share_gb: 0.7, share_bat: 0.4, direct_bau_mt: 20, direct_kip_mt: 8, direct_kip_plus_mt: 2, grid_zero_year: 2045, national_target_year: 2060, ...extra,
});

it('net zero is Kigali+ refrigerants with emission-free electricity', () => {
  const total = Object.fromEntries(coolingToSubcool([row(2050)]).map((r) => [r.scenario_name, r.direct_emission_mt! + r.indirect_emission_mt!]));
  expect(total).toEqual({ BAU: 70, KIP: 58, KIP_PLUS: 52, IEA: 50, NATIONAL: 17, NET_ZERO: 2 });
});

it('the pledge chart adds up from the same rows', () => {
  const rows = [row(2022), row(2050)];
  const d = sumCountryPledge(coolingToClasp(rows) as any, coolingToSubcool(rows) as any);
  expect(d).toEqual({ start: 70, bau: 70, best: 22, clean: 2 });
});
