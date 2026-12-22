import { expect, it, vi } from 'vitest';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('$lib/supabase/client', () => ({ supabaseBrowser: { from } }));
import { loadJraiaRegionalData } from '$lib/services/dashboard-data';

it('reads the JRAIA table through the signed-in client and never with the public key', async () => {
  const publicFetch = vi.fn();
  vi.stubGlobal('fetch', publicFetch);
  from.mockReturnValue({ select: () => ({ eq: async () => ({ data: [{ id: 1 }], error: null }) }) });
  expect(await loadJraiaRegionalData()).toEqual([{ id: 1 }]);
  expect(from).toHaveBeenCalledWith('jraia_inverter_refrigerant_regional');
  expect(publicFetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});
