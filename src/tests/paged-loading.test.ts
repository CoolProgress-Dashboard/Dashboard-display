import { afterEach, expect, it, vi } from 'vitest';
import { loadEmissionsHeavyData } from '$lib/services/dashboard-data';

afterEach(() => vi.unstubAllGlobals());

it('asks for every page of a large table in a fixed order', async () => {
  const urls: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    urls.push(url);
    return new Response(JSON.stringify(Array(1000).fill({})), { headers: { 'Content-Range': '0-999/3000' } });
  });
  await loadEmissionsHeavyData('https://db.test', 'key');
  expect(urls).toHaveLength(3);
  expect(urls.every((u) => u.includes('&order=id&'))).toBe(true);
});
