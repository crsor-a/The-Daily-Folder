// Shapes as formulas. Each one answers "how far is this point from my surface?" (less than zero is inside), so shapes can be melted together, cut and dressed.
// Metres, y up, facing +z. A person's own left is +x.
export type P3 = [number, number, number];
export type F = (x: number, y: number, z: number) => number;
/** One step in making a layer: add a shape, cut one away, or keep only what is inside one. `chain` says which limb it hangs from, for the bones. */
export interface Op { f: F; lo: P3; hi: P3; k: number; /** k where it changes from place to place: never more than k. */ soft?: F; how: 'add' | 'cut' | 'keep'; chain: Chain }
export type Chain = 'torso' | 'armL' | 'armR' | 'legL' | 'legR' | 'head' | 'skirt' | 'handL' | 'handR' | 'footL' | 'footR' | 'hair' | 'jaw' | 'cape' | 'bag' | Fingers;
/** The palms and fingers of the hands that act (fingers.ts): 1 is the index finger, 5 the thumb. */
export type Fingers = `${'palm' | 'f1' | 'f2' | 'f3' | 'f4' | 'f5'}${'L' | 'R'}`;
const { abs, max, min, sqrt, sin, cos, floor, PI } = Math, hypot = (a: number, b: number, c = 0) => Math.sqrt(a * a + b * b + c * c);   // several times faster than Math.hypot

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The two joined, with the crease between them filled over about k metres. */
export const melt = (a: number, b: number, k: number) => { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const carve = (a: number, b: number, k: number) => -melt(-a, b, k);
export const add3 = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const lerp3 = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const len3 = (a: P3) => hypot(a[0], a[1], a[2]);
export const flip = (a: P3): P3 => [-a[0], a[1], a[2]];

// ————— noise —————
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const LOT = new Float32Array(4096), MIX = new Uint16Array(8192); for (let i = 0; i < 4096; i++) { LOT[i] = hash(i, 71, 9) * 2 - 1; MIX[i] = MIX[i + 4096] = hash(i, 5, 133) * 4096; }
/** Smooth noise, −1 to 1, about one bump per unit. */
export function noise(x: number, y: number, z: number): number {
  const i = floor(x), j = floor(y), k = floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w), i0 = i & 4095, j0 = j & 4095, j1 = (j + 1) & 4095;
  const p = MIX[k & 4095], q = MIX[(k + 1) & 4095], p0 = MIX[p + j0] + i0, p1 = MIX[p + j1] + i0, q0 = MIX[q + j0] + i0, q1 = MIX[q + j1] + i0, A = LOT[p0 & 4095], B = LOT[p1 & 4095], C = LOT[q0 & 4095], D = LOT[q1 & 4095];
  const e = A + (LOT[(p0 + 1) & 4095] - A) * a, f = B + (LOT[(p1 + 1) & 4095] - B) * a, g = C + (LOT[(q0 + 1) & 4095] - C) * a, h = D + (LOT[(q1 + 1) & 4095] - D) * a, l = e + (f - e) * b; return l + (g + (h - g) * b - l) * c;
}
/** Which side of a coin a single block landed on, 0 to 1. */
export const speck = hash;

// ————— tables along a line —————
/** Values given at a few heights, turned into a smooth curve that never overshoots. Rows are [t, value, value, …]. */
export class Curve {
  readonly t0: number; readonly t1: number; private n: number; private w: number; private d: Float64Array;
  constructor(rows: number[][], n = 72) {
    const R = [...rows].sort((a, b) => a[0] - b[0]), w = this.w = R[0].length - 1; this.t0 = R[0][0]; this.t1 = R[R.length - 1][0]; this.n = n; this.d = new Float64Array((n + 1) * w);
    for (let c = 1; c <= w; c++) {
      const m = R.length, s: number[] = [], g: number[] = []; for (let i = 0; i < m - 1; i++) s.push((R[i + 1][c] - R[i][c]) / Math.max(1e-9, R[i + 1][0] - R[i][0]));
      for (let i = 0; i < m; i++) g.push(i === 0 ? s[0] ?? 0 : i === m - 1 ? s[m - 2] ?? 0 : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]));
      let j = 0; for (let i = 0; i <= n; i++) { const t = mix(this.t0, this.t1, i / n); while (j < m - 2 && t > R[j + 1][0]) j++; const h = Math.max(1e-9, R[j + 1]?.[0] - R[j][0] || 1), u = clamp((t - R[j][0]) / h), a = R[j][c], b = R[j + 1]?.[c] ?? a, u2 = u * u, u3 = u2 * u; this.d[i * w + c - 1] = a * (2 * u3 - 3 * u2 + 1) + g[j] * h * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + (g[j + 1] ?? 0) * h * (u3 - u2); }
    }
  }
  at(t: number, c = 0): number { const q = clamp((t - this.t0) / (this.t1 - this.t0)) * this.n, i = min(this.n - 1, floor(q)), k = i * this.w + c; return this.d[k] + (this.d[k + this.w] - this.d[k]) * (q - i); }
  max(c = 0) { let m = -1e9; for (let i = 0; i <= this.n; i++) m = max(m, this.d[i * this.w + c]); return m; }
}

// ————— shapes —————
type Opt = { k?: number; how?: Op['how']; chain?: Chain };
const op = (f: F, lo: P3, hi: P3, o: Opt = {}): Op => ({ f, lo, hi, k: o.k ?? 0, how: o.how ?? 'add', chain: o.chain ?? 'torso' });
/** Any formula, with the box it lives in. */
export const shape = (lo: P3, hi: P3, f: F, o: Opt = {}) => op(f, lo, hi, o);
export const ball = (c: P3, r: number, o: Opt = {}) => op((x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r, add3(c, [r, r, r], -1), add3(c, [r, r, r]), o);
/** A ball squashed to three sizes, and turned (degrees: tip forward about x, spin about y, lean about z). */
export function egg(c: P3, r: P3, o: Opt & { turn?: P3 } = {}): Op {
  const m = spin(o.turn), R = o.turn ? max(...r) : 0, b: P3 = o.turn ? [R, R, R] : r;
  return op((x, y, z) => { let a = x - c[0], q = y - c[1], d = z - c[2]; if (m) { const t = a, u = q, v = d; a = m[0] * t + m[3] * u + m[6] * v; q = m[1] * t + m[4] * u + m[7] * v; d = m[2] * t + m[5] * u + m[8] * v; } const k0 = hypot(a / r[0], q / r[1], d / r[2]), k1 = hypot(a / (r[0] * r[0]), q / (r[1] * r[1]), d / (r[2] * r[2])); return k1 < 1e-9 ? -min(...r) : (k0 * (k0 - 1)) / k1; }, add3(c, b, -1), add3(c, b), o);
}
/** The turning part of a matrix, in columns. */
export function spin(t?: P3): number[] | null { if (!t) return null; const [a, b, c] = t.map((v) => (v * PI) / 180), sa = sin(a), ca = cos(a), sb = sin(b), cb = cos(b), sc = sin(c), cc = cos(c); return [cb * cc + sb * sa * sc, ca * sc, -sb * cc + cb * sa * sc, -cb * sc + sb * sa * cc, ca * cc, sb * sc + cb * sa * cc, sb * ca, -sa, cb * ca]; }
/** A rounded stick from a to b. The thickness can change along the way: give two radii, or a curve over 0…1. flat squashes it along `across`. */
export function limb(a: P3, b: P3, r: Curve | [number, number], o: Opt & { flat?: number; across?: P3; bow?: P3 } = {}): Op {
  const d = add3(b, a, -1), L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, R = r instanceof Curve ? r.max() : max(...r), at = r instanceof Curve ? (t: number) => r.at(t) : (t: number) => mix(r[0], r[1], t), bow = o.bow, fl = o.flat ?? 1, ax = o.across, e = R + (bow ? len3(bow) : 0);
  const n = ax ? (() => { const l = sqrt(L2), k = (ax[0] * d[0] + ax[1] * d[1] + ax[2] * d[2]) / l, v: P3 = [ax[0] - (d[0] / l) * k, ax[1] - (d[1] / l) * k, ax[2] - (d[2] / l) * k], q = len3(v); return [v[0] / q, v[1] / q, v[2] / q]; })() : null;
  return op((x, y, z) => {
    let px = x - a[0], py = y - a[1], pz = z - a[2]; const t = clamp((px * d[0] + py * d[1] + pz * d[2]) / L2); px -= d[0] * t; py -= d[1] * t; pz -= d[2] * t; if (bow) { const s = sin(PI * t); px -= bow[0] * s; py -= bow[1] * s; pz -= bow[2] * s; }
    if (n) { const q = px * n[0] + py * n[1] + pz * n[2], g = q / fl - q; const l = hypot(px + n[0] * g, py + n[1] * g, pz + n[2] * g); return (l - at(t)) * (fl < 1 ? mix(1, fl, clamp(abs(q) / (abs(q) + hypot(px - n[0] * q, py - n[1] * q, pz - n[2] * q) + 1e-6))) : 1); }
    return hypot(px, py, pz) - at(t);
  }, [min(a[0], b[0]) - e, min(a[1], b[1]) - e, min(a[2], b[2]) - e], [max(a[0], b[0]) + e, max(a[1], b[1]) + e, max(a[2], b[2]) + e], o);
}
/** A body of slices stacked up the y axis. Rows: [y, half width, depth in front, depth behind, middle z = 0, squareness = 2, middle x = 0]. */
export function stack(rows: number[][], o: Opt & { round?: number } = {}): Op {
  const R = rows.map((r) => [r[0], r[1], r[2], r[3], r[4] ?? 0, r[5] ?? 2, r[6] ?? 0]), c = new Curve(R, 96), y0 = c.t0, y1 = c.t1, X = c.max(0), Zf = c.max(1), Zb = c.max(2), cz = R.map((r) => r[4]), cx = R.map((r) => r[6]), round = o.round ?? 0;
  const e = (y1 - y0) / 96, T = new Float64Array(98 * 7);   // one row per height, so a point needs a single lookup
  for (let i = 0; i < 98; i++) { const y = y0 + e * min(i, 96), g = (k: number) => abs(c.at(min(y1, y + e), k) - c.at(max(y0, y - e), k)) / (2 * e); for (let k = 0; k < 6; k++) T[i * 7 + k] = c.at(y, k); T[i * 7 + 6] = 1 / sqrt(1 + max(g(0), g(1), g(2)) ** 2 * 0.8); }
  const plain = R.every((r) => abs(r[5] - 2) < 0.02), inv = 1 / e;
  const f: F = (x, y, z) => {
    const q = (y < y0 ? 0 : y > y1 ? y1 - y0 : y - y0) * inv, i = floor(q), u = q - i, o = i * 7, o2 = o + 7, a = x - (T[o + 5] + (T[o2 + 5] - T[o + 5]) * u), b = z - (T[o + 3] + (T[o2 + 3] - T[o + 3]) * u), rx = T[o] + (T[o2] - T[o]) * u, w = b > 0 ? 1 : 2, rz = T[o + w] + (T[o2 + w] - T[o + w]) * u;
    const p = abs(a) / rx, v = abs(b) / rz; let k: number; if (plain) k = sqrt(p * p + v * v); else { const n = T[o + 4] + (T[o2 + 4] - T[o + 4]) * u; k = n < 2.02 && n > 1.98 ? sqrt(p * p + v * v) : (p ** n + v ** n) ** (1 / n); }
    const l = sqrt(a * a + b * b), s = (k < 1e-3 ? -min(rx, rz) : l * (1 - 1 / k)) * T[o + 6], d = (y > y1 ? y - y1 : y < y0 ? y0 - y : max(y - y1, y0 - y)) + round;
    return d <= 0 ? max(s, d - round) : (s + round > 0 ? sqrt((s + round) * (s + round) + d * d) : d) - round;
  };
  return op(f, [min(...cx) - X, y0, min(...cz) - Zb], [max(...cx) + X, y1, max(...cz) + Zf], o);
}
/** A box with soft corners. h: half sizes. */
export function brick(c: P3, h: P3, r = 0.004, o: Opt & { turn?: P3 } = {}): Op {
  const m = spin(o.turn), R = o.turn ? len3(h) : 0, b: P3 = o.turn ? [R, R, R] : h;
  return op((x, y, z) => { let a = x - c[0], q = y - c[1], d = z - c[2]; if (m) { const t = a, u = q, v = d; a = m[0] * t + m[3] * u + m[6] * v; q = m[1] * t + m[4] * u + m[7] * v; d = m[2] * t + m[5] * u + m[8] * v; } const i = abs(a) - h[0] + r, j = abs(q) - h[1] + r, k = abs(d) - h[2] + r; return hypot(max(i, 0), max(j, 0), max(k, 0)) + min(max(i, j, k), 0) - r; }, add3(c, b, -1), add3(c, b), o);
}
/** A ring lying flat: half width, half depth, and how thick. dip: how much lower (or higher) its front sits than its back. */
export function hoop(c: P3, rx: number, rz: number, r: number, o: Opt & { dip?: number; tall?: number } = {}): Op {
  const dip = o.dip ?? 0, tall = o.tall ?? 1, m = min(rx, rz);
  return op((x, y, z) => { const a = x - c[0], b = z - c[2], q = hypot(a / rx, b / rz), l = hypot(a, b), s = q < 1e-4 ? -m : l * (1 - 1 / q), h = (y - c[1] - dip * (b / rz)) / tall; return (hypot(s, h) - r) * (tall < 1 ? tall : 1); }, [c[0] - rx - r, c[1] - r * tall - abs(dip), c[2] - rz - r], [c[0] + rx + r, c[1] + r * tall + abs(dip), c[2] + rz + r], o);
}
/** The same shape on the other side. */
export const mirror = (o: Op): Op => ({ ...o, f: (x, y, z) => o.f(-x, y, z), ...(o.soft ? { soft: (x: number, y: number, z: number) => o.soft!(-x, y, z) } : {}), lo: [-o.hi[0], o.lo[1], o.lo[2]], hi: [-o.lo[0], o.hi[1], o.hi[2]], chain: OTHER[o.chain] ?? o.chain });
const OTHER: Partial<Record<Chain, Chain>> = { armL: 'armR', legL: 'legR', handL: 'handR', footL: 'footR', armR: 'armL', legR: 'legL', handR: 'handL', footR: 'footL', ...Object.fromEntries(['palm', 'f1', 'f2', 'f3', 'f4', 'f5'].flatMap((n) => [[`${n}L`, `${n}R`], [`${n}R`, `${n}L`]])) };
export const both = (o: Op): Op[] => [o, mirror(o)];

// ————— layers —————
/** One material's worth of a person: skin, a shirt, a coat. Later layers lie over earlier ones. */
export interface Layer {
  name: string; ops: Op[];
  /** Which material a block is, and how far towards its second colour (0…1). */
  mat: number | ((x: number, y: number, z: number, d: number) => [mat: number, shade: number]);
  /** Folds, fur, quilting: moves the surface out by this much, never more than `most`. */
  bump?: F; most?: number;
  /** Hollow, with walls this thick: for things you can see into. */
  shell?: number;
}
export interface Near { layer: Layer; ops: Op[] }
const away = (o: Op, x: number, y: number, z: number) => { const a = max(o.lo[0] - x, x - o.hi[0], 0), b = max(o.lo[1] - y, y - o.hi[1], 0), c = max(o.lo[2] - z, z - o.hi[2], 0); return hypot(a, b, c); };
/** Only the steps that matter within r of a point: most of a person is nowhere near any one spot. */
export function close(layers: Layer[], x: number, y: number, z: number, r: number): Near[] {
  const out: Near[] = []; for (const l of layers) { const m = (l.most ?? 0) + (l.shell ?? 0), ops = l.ops.filter((o) => o.how === 'keep' || away(o, x, y, z) < r + o.k + m); if (ops.some((o) => o.how === 'add')) out.push({ layer: l, ops }); } return out;
}
export const FAR = 9;
export function layerAt(n: Near, x: number, y: number, z: number): number {
  let d = FAR; for (const o of n.ops) if (o.how === 'add') { const e = o.f(x, y, z); d = d === FAR ? e : melt(d, e, o.soft ? o.soft(x, y, z) : o.k); }
  const l = n.layer; if (l.bump) { const m = (l.most ?? 0) * 1.6; if (d < m + 0.012 && d > -m - 0.018) d -= l.bump(x, y, z); } if (l.shell) d = max(d, -(d + l.shell));
  for (const o of n.ops) { if (o.how === 'cut') d = carve(d, o.f(x, y, z), o.k); else if (o.how === 'keep') d = -melt(-d, -o.f(x, y, z), o.k); }
  return d;
}
/** The whole person at a point, and which layer is on top there. */
export let top = -1;
/** From the outside in: once a point is inside something, nothing underneath matters. */
export function field(near: Near[], x: number, y: number, z: number): number { let d = FAR, t = -1; for (let i = near.length - 1; i >= 0; i--) { const e = layerAt(near[i], x, y, z); if (e < 0) { top = i; return e; } if (e < d) { d = e; t = i; } } top = t; return d; }
/** Leaves out every step and layer that can't change anything within h of this point. */
export function prune(near: Near[], x: number, y: number, z: number, h: number): Near[] {
  const reach = 2.6 * h, ds: number[] = []; let least = FAR; const kept = near.map((n): Near => {
    let m = FAR; const v = n.ops.map((o) => { const e = o.f(x, y, z); if (o.how === 'add' && e < m) m = e; return e; }), firstK = n.ops.reduce((a, o) => (o.how === 'add' && o.k > a ? o.k : a), 0); let first = true;
    const ops = n.ops.filter((o, i) => { if (o.how === 'add') { const k = first ? firstK : o.k, on = v[i] - m < k + reach; if (on) first = false; return on; } return (o.how === 'cut' ? -v[i] : v[i]) > m - (n.layer.most ?? 0) - firstK * 0.5 - o.k - reach; }), out = { layer: n.layer, ops }, d = layerAt(out, x, y, z); ds.push(d); if (d < least) least = d; return out;
  });
  let from = 0; for (let i = kept.length - 1; i >= 0; i--) if (ds[i] < -1.35 * h && !kept[i].layer.shell) { from = i; break; }   // buried by this one
  return kept.filter((_, i) => i >= from && ds[i] - Math.max(least, 0) < reach + (kept[i].layer.most ?? 0));
}
