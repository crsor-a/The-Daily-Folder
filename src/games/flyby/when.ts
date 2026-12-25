// What time it is on Lake Willow. The third game with a clock of its own: morning for the Easy Catch, afternoon for the Medium, midnight for the Hard, whatever the time is where you are.
// The first two move with the season, so there is always a sun to see them by.
import { parseDayKey } from '../../core/time';
import { catchOf } from './logic';

export const MIDNIGHT = 23 + 40 / 60;
/** How far into summer a day is: 1 at midsummer, −1 at midwinter. */
const summer = (day: string) => { const d = parseDayKey(day), year = new Date(d.getFullYear(), 0, 0).getTime(); return Math.cos((((d.getTime() - year) / 864e5 - 172) / 365.25) * Math.PI * 2); };
/** The hour a catch starts at: 0, 1 or 2. */
export function hourOf(day: string, level: number): number { const s = summer(day); return level === 0 ? 8.75 - s * 0.6 : level === 1 ? 15.15 + s * 1.15 : MIDNIGHT; }
/** The hour banner n flies. Time creeps on a little while you sit there. */
export const hourFor = (day: string, n: number) => (n >= 15 ? MIDNIGHT + 0.2 : hourOf(day, catchOf(n)) + (n % 5) * (catchOf(n) === 2 ? 0.035 : 0.07));
export const startsAt = (day: string, n: number) => ({ day: 0, hour: hourFor(day, n) });
