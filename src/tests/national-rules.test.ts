import { describe, expect, it } from 'vitest';
import { RULES, RULE_LEVELS, RULE_TOPICS, NOT_CHECKED, ruleLevel, rulesOf } from '$lib/data/national-rules';

describe('national rules', () => {
  it('gives every rule a known status, a web link and a topic or a cooling plan', () => {
    const areas = [...RULE_TOPICS.flatMap((t) => [...t.areas] as string[]), 'cooling plan'];
    for (const r of RULES) {
      expect(RULE_LEVELS.map((l) => l.status)).toContain(r.status);
      expect(r.url).toMatch(/^https?:\/\//);
      expect(areas).toContain(r.area);
    }
  });
  it('counts rules of the EU for members only', () => {
    expect(rulesOf('DEU', 'refrigerant').some((r) => r.by === 'EU')).toBe(true);
    expect(rulesOf('GBR').some((r) => r.by === 'EU')).toBe(false);
  });
  it('shows the strongest status, and says so when nothing was checked', () => {
    expect(ruleLevel('DEU', 'refrigerant').label).toMatch(/^Law in force limits/);
    expect(ruleLevel('KOR', 'refrigerant').label).toMatch(/applies later/);
    expect(ruleLevel('CHN', 'refrigerant').label).toMatch(/planned/);
    expect(ruleLevel('IND', 'refrigerant').label).toMatch(/R-22/);
    expect(ruleLevel('CAN', 'refrigerant').label).toMatch(/without a limit/);
    expect(ruleLevel('CHN', 'power').label).toBe('Law in force');
    expect(ruleLevel('XXX', 'power')).toBe(NOT_CHECKED);
  });
});
