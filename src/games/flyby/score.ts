// What a day of Flyby is worth. Never shown in the game: the submission stage uses it.
import { matches } from './answers';
import { order, type FlybyDay, type Level } from './data';

/** One banner, right at once. Five of each make exactly 100. */
export const POINTS: Record<Level, number> = { easy: 4, medium: 6, hard: 10 };
/** Right within FULL milliseconds is worth all of it. From there it slides evenly down to LEAST of it when the time runs out. */
export const FULL = 3000, OUT = 15000, LEAST = 0.7;
export const worth = (ms: number) => { const t = Number.isFinite(ms) ? Math.min(OUT, Math.max(FULL, ms)) : OUT; return 1 - ((1 - LEAST) * (t - FULL)) / (OUT - FULL); };

/**
 * given: what was handed in for each banner, in the order they flew (order()), and how long after the banner came into view.
 * each: points for each banner in that same order, to one decimal. total: a whole number from 0 to 100. A banner that was missed can be left out or blank.
 */
export function scoreFlyby(d: FlybyDay, day: string, given: { text: string; ms: number }[]): { each: number[]; total: number } {
  const each = order(day, d).map(({ level, banner }, i) => { const g = given[i]; return g && matches(banner, g.text) ? Math.round(POINTS[level] * worth(g.ms) * 10) / 10 : 0; });
  return { each, total: Math.round(each.reduce((a, b) => a + b, 0)) };
}
