import { describe, it, expect } from 'vitest';
import { gwpBandAr6 } from '$lib/components/shared/colors';

describe('gwpBandAr6', () => {
  it('matches the GWP ladder, with R-32 (771 in AR6) kept in the medium band', () => {
    const names = [2500, 2256, 1960, 1142, 772, 771, 150, 149, 10, 3].map(v => gwpBandAr6(v).name);
    expect(names).toEqual(['Very high', 'High', 'High', 'High', 'High', 'Medium', 'Medium', 'Low', 'Low', 'Ultra-low']);
  });
});
