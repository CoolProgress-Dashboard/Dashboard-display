import { expect, it, vi } from 'vitest';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('$lib/supabase/client', () => ({ supabaseBrowser: { from } }));
import { loadJraiaRegionalData } from '$lib/services/dashboard-data';

it('reads the JRAIA table through the signed-in client and never with the public key', async () => {
  const publicFetch = vi.fn();
  vi.stubGlobal('fetch', publicFetch);
  const rows = [
    { id: 1, split_demand_thousand_units: 5, region_ac_demand_thousand_units: 8 },
    { id: 2, split_demand_thousand_units: null, region_ac_demand_thousand_units: 9 }
  ];
  from.mockReturnValue({ select: () => ({ eq: async () => ({ data: rows, error: null }) }) });
  expect((await loadJraiaRegionalData()).map((r) => r.split_demand_thousand_units)).toEqual([5, 9]); // 2025 has no split figure
  expect(from).toHaveBeenCalledWith('jraia_inverter_refrigerant_regional');
  expect(publicFetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});
