// How traffic moves, with nothing drawn: roads as lines, cars that keep their distance, slow down and stop, and how busy a street is at each hour. No three.js, so tests can drive it.

export type Point = [number, number, number];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** A line through points, measured in metres along it. Bends are rounded off. */
export class Path {
  readonly long: number; private p: Point[] = []; private at: number[] = [0];
  constructor(points: Point[]) {
    if (points.length < 2) throw new Error('A lane needs at least two points.');
    const g = (i: number) => points[clamp(i, 0, points.length - 1)], n = points.length > 2 ? 12 : 1;
    for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; this.p.push(n === 1 ? b : [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as Point); }
    this.p.push(points[points.length - 1]); for (let i = 1; i < this.p.length; i++) this.at.push(this.at[i - 1] + Math.hypot(...[0, 1, 2].map((j) => this.p[i][j] - this.p[i - 1][j]))); this.long = this.at[this.at.length - 1];
  }
  /** Where s metres along is, and which way the road runs there. Goes straight on past either end. */
  look(s: number, at: Point, way: Point) {
    let lo = 0, hi = this.at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.at[m] <= s) lo = m; else hi = m; }
    const a = this.p[lo], b = this.p[hi], l = this.at[hi] - this.at[lo] || 1, t = (s - this.at[lo]) / l; for (let j = 0; j < 3; j++) { at[j] = a[j] + (b[j] - a[j]) * t; way[j] = (b[j] - a[j]) / l; }
  }
}

const HOURS = [0, 2, 4, 5.5, 7, 8, 9, 11, 13, 16, 17.5, 19, 21, 23, 24], CARS = [0.16, 0.06, 0.05, 0.2, 0.75, 1, 0.8, 0.6, 0.65, 0.85, 1, 0.75, 0.42, 0.25, 0.16], FEET = [0.05, 0.01, 0.01, 0.08, 0.45, 1, 0.8, 0.55, 1, 0.7, 1, 0.6, 0.3, 0.12, 0.05];
const by = (row: number[], h: number) => { h = ((h % 24) + 24) % 24; let i = 0; while (i < HOURS.length - 2 && h > HOURS[i + 1]) i++; return row[i] + (row[i + 1] - row[i]) * clamp((h - HOURS[i]) / (HOURS[i + 1] - HOURS[i])); };
/** How much traffic a town street has at this hour, 0 to 1, and how many people are out on foot. */
export const busy = (hour: number) => by(CARS, hour), onFoot = (hour: number) => by(FEET, hour);

export interface Car { kind: string; paint: string; long: number; /** Metres along the lane to its middle. */ s: number; v: number; wants: number; /** Metres driven, for its wheels. */ rolled: number; /** 0 to 1: how hard it is braking. */ brake: number; /** Its own small differences, 0 to 1. */ own: number }
export type Showroom = (rand: () => number) => { kind: string; paint: string; long: number };

const PULL = 1.7, EASE = 2.1, GAP = 2.4, HEADWAY = 1.25, HARDEST = 7;

/** One lane, driven one way. Cars follow the one in front the way people do: close up as they slow, never through each other. */
export class Lane {
  readonly cars: Car[] = [];   // the one furthest along first
  private wait = 0;
  constructor(readonly long: number, readonly speed: number, /** Metres along to each line where cars wait when held. */ readonly stops: number[], private pick: Showroom, private rand: () => number) {}
  private make(s: number): Car { const c = this.pick(this.rand), own = this.rand(); return { ...c, s, v: this.speed, wants: this.speed * (0.9 + 0.2 * own), rolled: this.rand() * 9, brake: 0, own }; }
  /** Metres of clear road before the next car, when it's this busy. */
  private room(thick: number) { return GAP + this.speed * HEADWAY + (-Math.log(1 - this.rand() * 0.94) * 16) / Math.max(0.04, thick); }
  /** Starts again with cars already on their way. */
  fill(thick: number) { this.cars.length = 0; let s = this.long - this.rand() * 14; while (s > 4) { const c = this.make(s); this.cars.push(c); s -= c.long + this.room(thick); } this.wait = Math.max(0, -s); }
  step(dt: number, thick: number, held: boolean) {
    for (let left = dt; left > 1e-6; left -= 0.05) this.go(Math.min(0.05, left), held);
    while (this.cars.length && this.cars[0].s - this.cars[0].long > this.long) this.cars.shift();
    const last = this.cars[this.cars.length - 1], clear = last ? last.s - last.long / 2 : 1e3;
    if (clear > this.wait) { const c = this.make(0); c.s = -c.long / 2; if (last) c.v = Math.min(c.v, Math.max(last.v, 2)); if (clear > c.long / 2 + GAP + 2) { this.cars.push(c); this.wait = this.room(thick); } }
  }
  /** Whether somebody could cross just past the first line now: nothing is there, and nothing is coming too fast to stop. past: metres beyond the line that have to be free. */
  clear(past: number) { const at = this.stops[0]; return at === undefined || this.cars.every((c) => { const nose = c.s + c.long / 2, d = at - nose; return d > -0.4 ? c.v * c.v < 2 * HARDEST * 0.75 * Math.max(d, 0.05) + 0.5 : c.s - c.long / 2 > at + past; }); }
  private go(dt: number, held: boolean) {
    this.cars.forEach((c, i) => {
      let gap = 1e3, closing = 0; const f = this.cars[i - 1]; if (f) { gap = f.s - f.long / 2 - c.s - c.long / 2; closing = c.v - f.v; }
      // A line to wait at, unless it's too close to stop for
      if (held) for (const at of this.stops) { const d = at - c.s - c.long / 2; if (d > -0.4 && d + GAP - 0.6 < gap && c.v * c.v < 2 * HARDEST * 0.75 * Math.max(d, 0.05) + 0.5) { gap = d + GAP - 0.6; closing = c.v; } }
      const want = GAP + Math.max(0, c.v * HEADWAY + (c.v * closing) / (2 * Math.sqrt(PULL * EASE))), a = Math.max(-HARDEST, PULL * (1 - (c.v / c.wants) ** 4 - (want / Math.max(gap, 0.1)) ** 2)), was = c.v;
      c.v = Math.max(0, c.v + a * dt); const d = ((was + c.v) / 2) * dt; c.s += d; c.rolled += d; const on = a < -0.7 || (c.v < 0.3 && gap < 6) ? 1 : 0; c.brake += (on - c.brake) * Math.min(1, dt * 9);
    });
  }
}
