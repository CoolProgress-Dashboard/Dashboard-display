import { describe, it, expect } from 'vitest';
import { mt } from '$lib/components/shared/config';

describe('megaton values', () => {
  it('always have one decimal', () => {
    expect([2141.904, 132, 0.05, 0].map(mt)).toEqual(['2,141.9', '132.0', '0.1', '0.0']);
  });
  it('never show a small value as 0.0', () => expect(mt(0.049)).toBe('below 0.1'));
});
