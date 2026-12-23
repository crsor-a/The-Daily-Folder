// Time running fast: how quickly things may move while it does, what the light is about to be, and a night worth watching.
// All plain sums, no three.js, so tests can hold it to its promises.
//
//   const night = overnight({ day: 0, hour: 16.5 }, { day: 1, hour: 8.67 });
//   await reel.move(12, (u) => { const n = night(u); world.at(n.day, n.hour); });      // u goes 0 to 1 at an even pace: the easing is already in it
import { heavens } from './almanac';
import { seasonalWeather } from './forecast';
import { dayKey, parseDayKey } from '../core/time';

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const soft = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** A moment on a game's own clock: day 0 is the day being played, 1 the day after. */
export interface Moment { day: number; hour: number }

/** A step bigger than this in one frame, or any step backwards, is a cut to another time rather than time passing. */
export const CUT = 25 * 60;

/** How much of the fast look to use at a speed (× real time): nothing at an ordinary pace, all of it when a night goes by in seconds. */
export const rushAt = (speed: number) => soft(Math.log2(60), Math.log2(1500), Math.log2(Math.max(1, speed)));

/** How many times faster than usual the clouds drift and change. They hurry, but far less than the clock does, or there'd be nothing to look at but noise. */
export function pace(speed: number, normal: number, most: number): number {
  if (speed <= 1) return 1; const k = speed ** 0.57; return k / (1 + ((k - 1) * normal) / most);
}

// Light from the whole sky on flat ground, by the sun's height in degrees, measured from this engine: clear, and under solid cloud.
const ALT = [-12, -10.3, -7.8, -6.2, -4.6, -3, -1.8, -0.6, 0.6, 1.8, 3, 4.4, 7.1, 10.9, 17.1, 22.6, 60];
const CLEAR = [1e-7, 1.1e-6, 1.7e-5, 7e-5, 4.2e-4, 1.56e-3, 4.37e-3, 9.95e-3, 1.68e-2, 2.37e-2, 3.01e-2, 3.72e-2, 4.8e-2, 5.86e-2, 6.95e-2, 7.78e-2, 0.11];
const SOLID = [1e-7, 3e-7, 3e-6, 1.6e-5, 8e-5, 3.33e-4, 1.6e-3, 5.5e-3, 2e-2, 4.7e-2, 7.6e-2, 0.108, 0.155, 0.2, 0.26, 0.3, 0.7];
const look = (row: number[], alt: number) => { const a = clamp(alt, ALT[0], ALT[ALT.length - 1]); let i = 0; while (i < ALT.length - 2 && a > ALT[i + 1]) i++; const t = (a - ALT[i]) / (ALT[i + 1] - ALT[i]); return Math.exp(Math.log(row[i]) * (1 - t) + Math.log(row[i + 1]) * t); };
/** About how bright the sky ought to be. The real figure is measured from the picture, which takes a few frames; at dusk in a hurry the light halves
 *  in less than that. Measurements are divided by this and multiplied back by it a moment later, so they're never behind. solid: 0 clear, 1 overcast. moon: its light on the scene. */
export const skyGlow = (sunAlt: number, solid: number, moon: number) => Math.exp(Math.log(look(CLEAR, sunAlt)) * (1 - solid) + Math.log(look(SOLID, sunAlt)) * solid) + 1.2e-6 + moon * 0.1;

/** A game's own clock: real moments for day and hour, with the day pinned when the game opens, so playing past midnight changes nothing. */
export class OwnClock {
  private noon: number[]; readonly weather: string;
  constructor(readonly day: string) {
    const d = parseDayKey(day); this.noon = [-1, 0, 1, 2].map((k) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12).getTime()); this.weather = seasonalWeather(day);
  }
  /** Counted from noon to noon, so on the two nights a year the clocks change, the odd hour is spread thinly over the night instead of being a jump. */
  time({ day, hour }: Moment): number { const x = day + (hour - 12) / 24, i = clamp(Math.floor(x), -1, 1); return this.noon[i + 1] + (x - i) * (this.noon[i + 2] - this.noon[i + 1]); }
  static of(seed: string | undefined, now: Date) { return new OwnClock(seed && /^\d{4}-\d\d-\d\d$/.test(seed) ? seed : dayKey(now)); }
}

/** A night to be watched. Returns the moment for each share (0 to 1) of the time it's given. It eases away, lingers while the colours change at dusk and dawn, hurries through the dark, and settles gently. */
export function overnight(from: Moment, to: Moment, day = dayKey(new Date()), linger = 3): (u: number) => Moment {
  const clock = OwnClock.of(day, new Date()), a = from.day * 24 + from.hour, b = to.day * 24 + to.hour, N = 400, cost = [0];
  // How much of the time each slice of the night gets: more while the sun is near the horizon
  for (let i = 0; i < N; i++) { const h = a + ((i + 0.5) / N) * (b - a), alt = heavens(new Date(clock.time({ day: 0, hour: h }))).sunAlt; cost.push(cost[i] + 1 + linger * Math.exp(-(((alt + 2) / 7) ** 2))); }
  const all = cost[N];
  return (u: number) => {
    // Eased at both ends, and even in between
    const E = 0.17, v = clamp(u), ramp = (x: number) => { const t = clamp(x / E); return E * (t ** 4 * (2.5 - 3 * t + t * t)); }, s = v < E ? ramp(v) : v > 1 - E ? 1 - E - ramp(1 - v) : v - E / 2, at = (s / (1 - E)) * all;
    let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cost[m] <= at) lo = m; else hi = m; }
    const h = v <= 0 ? a : v >= 1 ? b : a + ((lo + clamp((at - cost[lo]) / (cost[hi] - cost[lo]))) / N) * (b - a), d = Math.min(to.day, Math.floor(h / 24)); return { day: d, hour: h - d * 24 };
  };
}
