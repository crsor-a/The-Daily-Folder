// Ground that remembers what the day has done to it. Snow builds up while it snows and goes in warmth, sun and rain; ice creeps over a lake in
// the cold and draws back; puddles fill and dry; frost comes in the night and is gone by mid-morning.
//
// It's worked out from the weather line, the date and the clock and nothing else: the whole day at once, in steps of ten minutes, from the day before.
// Asking for a moment only looks it up. So somebody who opens a game at midnight finds exactly the ground of somebody who has played since breakfast.
//
// No three.js in here, so tests can hold it to that.
import { heavens } from './almanac';
import type { Conditions } from './conditions';
import { weatherOn, type Spell } from './forecast';
import { parseDayKey } from '../core/time';

const sat = (x: number) => Math.min(1, Math.max(0, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export interface Ground {
  /** Degrees Celsius, down by the lake. */ air: number;
  /** Centimetres of snow on open ground. */ deep: number;
  /** The same as `settled` in the weather, 0 to 1: how much of the ground the snow hides. */ settled: number;
  /** How far ice has got across a lake, 0 to 1. */ ice: number;
  wet: number; puddles: number; frost: number;
}
const KEYS = ['air', 'deep', 'settled', 'ice', 'wet', 'puddles', 'frost'] as const;

/** Hours before midnight the first weather of the day is taken to have been going on. */
const BEFORE = 18, STEP = 1 / 6, HOURS = 54, N = Math.round((BEFORE + HOURS) / STEP);

/** The average for the time of year, by a mountain lake at 44° north: about -6 in late January, 17 in late July. */
export const usual = (day: string) => { const d = parseDayKey(day), n = (d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 864e5; return 5.5 - 11.5 * Math.cos(((n - 27) / 365.25) * Math.PI * 2); };

/** How cold it is: the season, the hour, and what the weather itself says. If it's snowing, it's cold enough to. */
export function warmth(mean: number, hour: number, c: Conditions): number {
  const day = Math.cos(((hour - 15) / 24) * Math.PI * 2) * 4.5 * (1 - 0.65 * c.cover), snowy = sat(c.snow * 5); let t = mean + day + 8 * c.heat;
  t = mix(t, Math.max(t, 2.5), sat(c.rain * 7) * (1 - snowy)); t = mix(t, Math.min(t, -1 - 5 * c.snow + day * 0.4), snowy); return mix(t, Math.min(t, -8 + day * 0.4), soft(0.45, 1, c.frost));
}

export class Memory {
  private table = new Float32Array((N + 1) * KEYS.length);
  /** The weather line, already read, and the day it belongs to. */
  constructor(readonly spells: Spell[], readonly day: string) {
    const mean = usual(day), noon = parseDayKey(day), base = new Date(noon.getFullYear(), noon.getMonth(), noon.getDate(), 12).getTime();
    // What the season has left lying about before any of today's weather. A lake is slow: it's still cold in spring and still warm in autumn
    const late = usual(new Date(base - 25 * 864e5).toISOString().slice(0, 10)), water = Math.max(0, late), g: Ground = { air: mean, deep: 7 * soft(0, -5, mean), settled: 0, ice: 0.9 * sat((-late - 1) / 6), wet: 0, puddles: 0, frost: 0 };
    for (let i = 0; i <= N; i++) {
      const h = i * STEP - BEFORE, c = h < 0 ? spells[0].conditions : weatherOn(spells, (h % 24) * 60, h >= 24).conditions; this.step(g, c, mean, water, h, heavens(new Date(base + (h - 12) * 36e5)).sunAlt); KEYS.forEach((k, n) => { this.table[i * KEYS.length + n] = g[k]; });
    }
  }
  private step(g: Ground, c: Conditions, mean: number, water: number, h: number, alt: number) {
    const d = STEP, t = g.air = warmth(mean, h, c), sun = soft(2, 40, alt) * (1 - 0.85 * soft(0.3, 0.95, c.cover)), blow = c.wind / 10, to = (v: number, goal: number, hours: number) => goal + (v - goal) * Math.exp(-d / hours);
    // Snow: five centimetres an hour in a whiteout. Rain is what really shifts it
    const melt = Math.min(g.deep, d * (0.3 * Math.max(0, t) + sun * 1.6 * soft(-4, 2, t) + 4.5 * c.rain * soft(-1, 2, t))); g.deep = Math.min(45, g.deep - melt + d * 5 * c.snow * soft(2, 0, t) + d * 0.6 * c.hail); g.settled = 1 - Math.exp(-g.deep / 6);
    // Ice: how far it would get if this went on, and a slow walk towards that. Warm water has to cool first, and wind keeps breaking it up
    const goal = sat((-t - 1) / 6) / (1 + water * 0.3) * (1 - 0.25 * soft(6, 16, c.wind)); g.ice = to(g.ice, goal, goal > g.ice ? 7.5 : mix(45, 9, soft(-2.5, 1.5, t)) / (1 + Math.max(0, t) * 0.12 + 2 * c.rain + sun));
    // Wet: soaked within minutes, and dry again by how much sun and wind there is. Snow on its way out leaves everything dripping
    const dew = c.wet * soft(2, 8, c.fog) * soft(0.1, 0, c.rain), soak = Math.max(dew, soft(0.01, 0.12, c.rain), sat(melt / d / 1.2) * 0.8); g.wet = soak > g.wet ? to(g.wet, soak, 0.25) : Math.max(soak, g.wet - d * (0.1 + 0.55 * sun + 0.12 * blow + 0.012 * Math.max(0, t)));
    const full = Math.max(0.8 * c.rain ** 0.7, 0.45 * sat(melt / d / 2)); g.puddles = full > g.puddles ? to(g.puddles, full, 1.2) : Math.max(full, g.puddles - d * (0.035 + 0.12 * sun + 0.03 * blow));
    // Frost: clear, still, freezing nights
    const nip = Math.max(c.frost * soft(3, 0, t), 0.85 * sat((-t - 0.5) / 4) * (1 - 0.8 * c.cover) * soft(4, -4, alt) * soft(6, 2, c.wind)); g.frost = to(g.frost, nip, nip > g.frost ? 2 : 0.8);
  }
  /** The ground at this many hours after the day's first midnight: 25.5 is half past one the next morning. */
  at(hours: number): Ground { const x = Math.min(N - 1e-6, Math.max(0, (hours + BEFORE) / STEP)), i = Math.floor(x), f = x - i, K = KEYS.length, t = this.table, out = {} as Ground; KEYS.forEach((k, n) => { out[k] = mix(t[i * K + n], t[(i + 1) * K + n], f); }); return out; }
}
