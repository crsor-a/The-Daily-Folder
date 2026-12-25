// Water that moves like water. Eighty-four waves in three sizes, each going its own way at the speed a real wave that long would.
// The same eighty-four are added up twice: on the graphics card into three small pictures that repeat (every pixel of a lake reads those,
// so it costs the same however far you can see), and here, for anything that has to float on it.
//
// No three.js in the sums, so tests can check that a wave does what a wave should.
import { seeded } from '../games/tickets';

/** One wave in a repeating square: whole waves across it each way, how steep it is, how fast it goes by, and where it started. */
export interface Wave { m: number; n: number; slope: number; omega: number; from: number; phase: number }
/** The three sizes. `size`: metres the picture covers before it repeats. Together they hold every wave from 12 metres long down to 7 centimetres. */
export const TILES = [{ size: 37, low: 3, high: 17 }, { size: 6.7, low: 3, high: 18 }, { size: 1.31, low: 3.4, high: 18.5 }] as const;
export const COUNT = 28;
const TAU = Math.PI * 2, G = 9.81, SKIN = 7.4e-5;   // SKIN: surface tension over density, which is what drives the smallest ripples

/** How long the longest waves on a lake a couple of kilometres across get to be in this wind, in metres. */
export const longest = (wind: number) => { const u = Math.max(0.6, wind), t = 0.286 * Math.cbrt((G * 2000) / (u * u)) * (u / G); return (G * t * t) / TAU; };
/** How steep the water is on average, for each size of wave and for the ones too small to draw. A sheltered lake is glass until the wind gets hold of it. */
export function steepness(wind: number): [number, number, number, number] {
  const u = Math.max(0, wind), grip = Math.max(0, u - 1.1);
  return [0.0045 + 0.0062 * Math.pow(u, 0.95), 0.0042 + 0.0078 * Math.pow(u, 0.92), 0.0018 + 0.0165 * Math.pow(grip, 0.72), 0.002 + 0.019 * Math.pow(grip, 0.62)];
}

export class Waves {
  readonly sets: Wave[][];
  /** Average steepness of each size right now, and of what's too small to draw. */
  readonly gain: [number, number, number, number] = [0, 0, 0, 0];
  private felt = { x: 1, z: 0, wind: -1 };
  constructor(seed = 'waves') {
    const rnd = seeded(seed);
    this.sets = TILES.map(({ size, low, high }) => {
      const set: Wave[] = [], used = new Set<string>();
      // Spread evenly over the lengths and all round the compass, so no wind direction is missing its waves
      for (let i = 0; set.length < COUNT; i++) {
        const k = low * Math.pow(high / low, (set.length + rnd()) / COUNT), a = (i * 2.399963 + rnd() * 0.7) % TAU, m = Math.round(Math.cos(a) * k), n = Math.round(Math.sin(a) * k), l = Math.hypot(m, n), key = `${m},${n}`;
        if (l < low - 0.7 || l > high + 0.8 || used.has(key)) continue;
        used.add(key); const w = (TAU * l) / size; set.push({ m, n, slope: 0, omega: Math.sqrt(G * w + SKIN * w ** 3), from: rnd() * TAU, phase: 0 });
      }
      return set;
    });
  }
  /** The wind the waves feel. They take a while to notice it change: give `dt` 0 to have them already used to it. */
  blow(wind: number, x: number, z: number, dt = 0) {
    const f = this.felt, k = dt > 0 && f.wind >= 0 ? 1 - Math.exp(-dt / 7) : 1; f.wind += (wind - f.wind) * k; f.x += (x - f.x) * k; f.z += (z - f.z) * k; const l = Math.hypot(f.x, f.z) || 1, dx = f.x / l, dz = f.z / l;
    steepness(f.wind).forEach((s, i) => { this.gain[i] = s; }); const top = longest(f.wind);
    this.sets.forEach((set, s) => {
      let all = 0;
      for (const w of set) {
        const l2 = Math.hypot(w.m, w.n), long = TILES[s].size / l2, along = (w.m * dx + w.n * dz) / l2, spread = s === 2 ? 0.42 : 0.16;   // ripples go every way; bigger waves run before the wind
        w.slope = Math.exp(-0.62 * (long / top) ** 2) * Math.pow(l2, s === 0 ? -0.35 : -0.1) * (spread + (1 - spread) * Math.max(0, 0.5 + 0.5 * along) ** 2.6); all += w.slope * w.slope;
      }
      const even = Math.sqrt(2 / Math.max(all, 1e-12)); for (const w of set) w.slope *= even;   // so the average steepness of the picture is always 1, and the gains say the rest
    });
  }
  /** Where every wave has got to at this moment. */
  at(t: number) { for (const set of this.sets) for (const w of set) w.phase = (w.from - w.omega * t) % TAU; }
  /** The water's height here, from the two bigger sizes: what a float or a boat feels. */
  height(x: number, z: number, shoal = 1): number {
    let h = 0; for (let s = 0; s < 2; s++) { const { size } = TILES[s], g = this.gain[s] * (s ? Math.sqrt(shoal) : shoal); for (const w of this.sets[s]) { const l = Math.hypot(w.m, w.n); h += ((w.slope * size) / (TAU * l)) * g * Math.sin((TAU * (w.m * x + w.n * z)) / size + w.phase); } } return h;
  }
}

/** Small waves running up the shore: how far they lift the water here. depth in metres; `reach` is how high they are. The shaders have the same sum. */
export function lapping(x: number, z: number, depth: number, t: number, reach: number): number {
  const d = Math.max(depth, 0), wander = Math.sin(x * 0.31 + 1.7) * Math.sin(z * 0.27 + 0.4) + 0.5 * Math.sin(x * 0.73 - z * 0.61), a = 9.5 * Math.sqrt(d + 0.015) + t * 1.45 + wander * 2.2;
  return reach * Math.exp(-d * 2.4) * (Math.sin(a) + 0.35 * Math.sin(a * 2 + 0.8)) * (0.72 + 0.28 * Math.sin(t * 0.37 + wander * 3));
}
export const LAPPING = /* glsl */`
float lapping(vec2 p, float depth, float t, float reach) {
  float d = max(depth, 0.), w = sin(p.x * .31 + 1.7) * sin(p.y * .27 + .4) + .5 * sin(p.x * .73 - p.y * .61), a = 9.5 * sqrt(d + .015) + t * 1.45 + w * 2.2;
  return reach * exp(-d * 2.4) * (sin(a) + .35 * sin(a * 2. + .8)) * (.72 + .28 * sin(t * .37 + w * 3.));
}
`;

/** A ring spreading from something that touched the water. */
export interface Ring { x: number; z: number; at: number; strength: number }
const SPEED = 0.42, LONG = 0.17;   // metres a second, and from crest to crest
/** How long a ring can still be seen, in seconds. */
export const RING_LIFE = 9;
/** The height a ring adds at a distance from its middle, some seconds after it began. */
export function ringAt(r: number, age: number, strength: number): number {
  if (age <= 0 || age > RING_LIFE) return 0; const front = SPEED * age, wide = 0.1 + 0.14 * Math.sqrt(age) + 0.05 * age, u = (r - front * 0.82) / wide; if (Math.abs(u) > 3) return 0;
  return 0.016 * strength * Math.exp(-u * u) * Math.cos(((r - front) * TAU) / LONG) * Math.exp(-age * 0.42) / Math.sqrt(1 + r * 5) * (1 - age / RING_LIFE);
}
/** The same as a slope, for the shader: rings[i] = x, z, seconds since, strength. */
export const RINGS = /* glsl */`
uniform vec4 uRings[RING_MAX]; uniform int uRingN;
vec2 ringSlope(vec2 p) {
  vec2 s = vec2(0.);
  for (int i = 0; i < uRingN; i++) { vec4 q = uRings[i]; vec2 c = p - q.xy; float r = length(c), f = ${SPEED} * q.z, w = .1 + .14 * sqrt(q.z) + .05 * q.z, u = (r - f * .82) / w; if (abs(u) > 3.) continue;
    s -= c / max(r, .015) * ${(0.016 * TAU / LONG).toFixed(5)} * q.w * exp(-u * u) * sin((r - f) * ${(TAU / LONG).toFixed(4)}) * exp(-q.z * .42) / sqrt(1. + r * 5.) * (1. - q.z / ${RING_LIFE}.); }
  return s;
}
`;

/** Adds one size of wave up into its picture: slope each way, height (for an average steepness of 1), and slope squared, so that far away it can tell rough water from flat. */
export const TILE = /* glsl */`
uniform vec4 uWave[${COUNT}]; uniform float uTile;
void main() {
  vec2 s = vec2(0.); float h = 0.;
  for (int i = 0; i < ${COUNT}; i++) { vec4 w = uWave[i]; float l = length(w.xy), a = 6.2831853 * dot(w.xy, vUv) + w.w; s += w.xy / l * (w.z * cos(a)); h += w.z * uTile / (6.2831853 * l) * sin(a); }
  outColor = vec4(s, h, dot(s, s));
}`;
/** What the waves do to sunlight on the bottom: bright where they gather it, dim where they spread it. From how sharply the same waves curve. Also their slope, which bends what you see down there. */
export const CAUSTIC = /* glsl */`
uniform vec4 uWave[${COUNT}];
void main() {
  vec2 s = vec2(0.); float xx = 0., zz = 0., xz = 0.;
  for (int i = 0; i < ${COUNT}; i++) { vec4 w = uWave[i]; float l = length(w.xy), a = 6.2831853 * dot(w.xy, vUv) + w.w; vec2 d = w.xy / l; s += d * (w.z * cos(a)); float k = -w.z * l * sin(a) * .098; xx += k * d.x * d.x; zz += k * d.y * d.y; xz += k * d.x * d.y; }
  float gather = 1. / max(abs((1. + xx) * (1. + zz) - xz * xz), .16);
  outColor = vec4(min(gather, 6.) * .74, s, 1.);
}`;
