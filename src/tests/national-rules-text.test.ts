import { describe, expect, it } from 'vitest';
import { RULES, splitText, statusLine } from '$lib/data/national-rules';

describe('texts of the national rules', () => {
  it('splits long texts after a full sentence and loses nothing', () => {
    for (const r of RULES) {
      const text = [r.what, r.next].filter(Boolean).join(' ');
      const [first, rest] = splitText(text);
      expect([first, rest].filter(Boolean).join(' ')).toBe(text);
      if (rest) expect(first.split(' ').length, first).toBeGreaterThan(4);
      expect(first, first).not.toMatch(/\b(No|Art|Arts|approx|incl|e\.g|i\.e)\.$/);
    }
  });
  it('keeps short texts whole and does not say "in force" twice', () => {
    expect(splitText('One rule. Two rules.')).toEqual(['One rule. Two rules.', '']);
    for (const r of RULES) expect(statusLine(r)).not.toMatch(/In force · In force/);
  });
  it('holds no working notes and writes CO₂', () => {
    for (const r of RULES) expect(JSON.stringify(r)).not.toMatch(/not (included|detailed) here|CO2/);
  });
});
