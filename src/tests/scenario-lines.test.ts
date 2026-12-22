import { describe, it, expect } from 'vitest';
import { endNote, type ScenarioLine } from '$lib/components/charts/scenario-lines';

const l = (name: string, ...data: [number, number][]): ScenarioLine => ({ name, color: '#000000', data });

describe('scenario line end notes', () => {
  const lines = [l('BAU', [2023, 90], [2025, 100], [2050, 210]), l('Best', [2025, 100], [2050, 84]), l('Worse', [2025, 100], [2050, 231])];
  it('compares the first line with its start year', () => expect(endNote(lines, 0, 2025)).toBe('2.1 times 2025'));
  it('compares the other lines with the first in the last year', () => {
    expect(endNote(lines, 1, 2025)).toBe('60% below');
    expect(endNote(lines, 2, 2025)).toBe('10% above');
  });
  it('stays empty without a start value', () => expect(endNote([l('BAU', [2050, 210])], 0, 2025)).toBe(''));
});
