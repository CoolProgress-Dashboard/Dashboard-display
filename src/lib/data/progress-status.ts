import { GWP_BAND } from '$lib/components/shared/colors';

/**
 * Colours of the five key figures on the Progress page (Dietram, 23 Dec 2026). Two questions, one rule for all:
 *   arrow and word: does it go the right way, and by at least 1% a year?
 *   number:         how close is it to the goal? Red whenever the arrow is red.
 * The thresholds (1% a year, three quarters of the goal) are a HEAT choice, stated under the cards.
 */
export const GOOD = '#15803d';
export const BAD = '#b91c1c';
export const ON_THE_WAY = GWP_BAND.HIGH.color;

export function progressStatus(s: { from: number; to: number; years: number; upIsGood: boolean; goalShare?: number }) {
  const rightWay = s.to !== s.from && s.to > s.from === s.upIsGood;
  const moving = (Math.abs(s.to / s.from - 1) * 100) / s.years >= 1;
  const word = !rightWay ? (s.to === s.from ? 'No change' : 'Wrong direction') : moving ? 'Progress' : 'Too slow';
  const good = rightWay && moving;
  return { word, tone: good ? GOOD : BAD, number: !good ? BAD : (s.goalShare ?? 0) >= 0.75 ? GOOD : ON_THE_WAY };
}
