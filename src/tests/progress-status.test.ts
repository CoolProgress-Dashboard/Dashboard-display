import { describe, expect, it } from 'vitest';
import { BAD, GOOD, ON_THE_WAY, progressStatus } from '$lib/data/progress-status';

describe('colours of the key figures on the Progress page', () => {
  it('emissions rise: red', () => {
    expect(progressStatus({ from: 4.1, to: 6.1, years: 28, upIsGood: false })).toEqual({ word: 'Wrong direction', tone: BAD, number: BAD });
  });
  it('inverter share rises and is above three quarters of the goal: green', () => {
    expect(progressStatus({ from: 66, to: 82, years: 8, upIsGood: true, goalShare: 0.82 })).toEqual({ word: 'Progress', tone: GOOD, number: GOOD });
  });
  it('people at high risk fall by less than 1% a year: red, too slow', () => {
    expect(progressStatus({ from: 1137, to: 1085, years: 8, upIsGood: false })).toEqual({ word: 'Too slow', tone: BAD, number: BAD });
  });
  it('pledge grows, but most countries are still missing: orange', () => {
    expect(progressStatus({ from: 63, to: 76, years: 3, upIsGood: true, goalShare: 76 / 195 })).toEqual({ word: 'Progress', tone: GOOD, number: ON_THE_WAY });
  });
});
