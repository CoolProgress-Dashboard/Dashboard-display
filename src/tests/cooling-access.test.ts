import { expect, it } from 'vitest';
import { ACCESS_TOTAL_YEARS, accessTotals } from '../lib/data/cooling-access';

it('SEforALL world totals match the published figures', () => {
  const at = (level: string, year: number) => Math.round(accessTotals[level][ACCESS_TOTAL_YEARS.indexOf(year)]);
  expect([at('High', 2025), at('Medium', 2025), at('Low', 2025), at('High', 2030)]).toEqual([1085, 2428, 1327, 1147]);
  expect(Object.values(accessTotals).every(v => v.length === ACCESS_TOTAL_YEARS.length)).toBe(true);
});
