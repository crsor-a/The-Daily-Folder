// How clothes are put together: seams, plackets, pockets, cuffs, ribbing, zips, piping, reflective tape, lettering, and the wear of years.
// Everything here is drawn on a garment's own blocks or raised a little from them, so it bends with the cloth and costs no extra triangles.
// Only people dressed from a named set (sets.ts), or in a garment that asks for a detail, go through here. Everyone else is cut as they always were.
import type { Body } from './body';
import { FABRICS, tint, type RGB } from './fabrics';
import { both, clamp, Curve, limb, mix, noise, smooth, type F, type Layer, type P3 } from './sdf';
import type { Paint } from './skin';
import type { Cloth, Garment } from './wardrobe';

export type Pocket = 'chest' | 'chest pair' | 'flap' | 'patch' | 'slash' | 'kangaroo' | 'cargo' | 'low pair' | 'none';
export interface Detail {
  /** Done up with a zip: all the way, or only at the neck. */ zip?: 'full' | 'half'; pockets?: Pocket[];
  /** Knitted bands at the hem and wrists. */ ribbed?: boolean | RGB;
  epaulettes?: RGB; /** Reflective tape. */ tape?: { colour: RGB; edge?: RGB; on: ('body' | 'braces' | 'sleeves' | 'legs')[] };
  /** A stripe down the outside of the sleeves and legs. */ stripe?: RGB; /** Rings round the cuffs, as on a captain's or a sergeant's sleeve. */ braid?: { colour: RGB; rings: number };
  /** Words in blocks: across the shoulders, and small on the chest. */ back?: string; chest?: string; /** Big, across the front of a tee. */ print?: string; ink?: RGB;
  /** Patches: on the elbows, and high on the sleeves. */ elbows?: RGB; crest?: [RGB, RGB]; /** A band down both edges of the front. */ facing?: RGB; /** The shoulders in another colour. */ yoke?: RGB; /** A thin line along the edges. */ piping?: RGB;
  /** Sleeves turned back, or shoved up the arm. */ rolled?: boolean; pushed?: boolean;
  /** Topstitching that shows, as on denim. */ stitch?: RGB; placket?: 'full' | 'tab' | 'hidden' | 'frogs'; /** Gathers falling from the shoulders. */ gathers?: number; /** Embroidery round the neck and down the front. */ stitched?: RGB; /** A different cloth along the hem and wrists. */ border?: RGB; /** Open at the sides from the hem to this height above it. */ sides?: number;
  /** 0 fresh from the press, 1 slept in. */ crumpled?: number; /** 0 new, 1 washed for years. */ faded?: number; toggles?: RGB; /** Wide bands round the body, as on an old jail shirt. */ hoops?: RGB; /** How much a sleeve opens out towards the wrist, in metres. */ bell?: number; /** Pleats tucked in at the front of the waist, falling to the floor. */ front?: number; /** A row of this many buttons. */ buttons?: number; /** A long ribbon tied at the breast, its two ends hanging down the front. */ ribbon?: RGB;
}
export interface Bench {
  b: Body; paint: (p: Paint) => number; plain: (c: RGB, r?: number, metal?: number) => number; env: (y: number) => [number, number, number]; hemAt: (long: number) => number;
  /** Metres down the arm from the shoulder, or null anywhere else. */ arm: (x: number, y: number, z: number) => number | null;
  /** Where a sleeve this long ends, in the same metres. */ sleeve: (s: number) => number; seed: number;
}
type Rule = (x: number, y: number, z: number, ax: number, arm: number | null) => [number, number] | null;
const lum = (c: RGB) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
/** The colour a seam or a shadow line takes on this cloth: darker, or lighter on something nearly black. */
export const seamOf = (c: RGB): RGB => (lum(c) < 0.13 ? tint(c, 0.13) : tint(c, lum(c) > 0.7 ? -0.26 : -0.4));
const line = (d: number, w = 0.0027) => Math.abs(d) < w;

// ————— lettering, one block to a dot —————
const FONT: Record<string, string> = { A: '757 55', B: '656 56', C: '744 47', D: '655 56', E: '746 47', F: '746 44', G: '745 57', H: '557 55', I: '722 27', J: '111 57', K: '556 55', L: '444 47', M: '577 55', N: '655 55', O: '755 57', P: '757 44', Q: '755 71', R: '656 55', S: '747 17', T: '722 22', U: '555 57', V: '555 52', W: '557 75', X: '552 55', Y: '557 22', Z: '712 47', 0: '755 57', 1: '262 27', 2: '717 47', 3: '717 17', 4: '557 11', 5: '747 17', 6: '747 57', 7: '711 11', 8: '757 57', 9: '757 17', '-': '007 00' };
/** Is this dot of a word inked? u to the right and v up from its middle, in metres; dot is the size of one. */
export function inked(word: string, u: number, v: number, dot: number): boolean {
  const n = word.length * 4 - 1, i = Math.floor(u / dot + n / 2), j = Math.floor(2.5 - v / dot); if (i < 0 || i >= n || j < 0 || j > 4 || i % 4 === 3) return false;
  const g = FONT[word[i >> 2]]?.replace(' ', ''); return !!g && !!((Number(g[j]) >> (2 - (i % 4))) & 1);
}

/** A crease: sharp along its ridge, soft in the valley, running where the noise takes it. Never a ripple. */
const crease = (u: number, v: number, w: number) => Math.max(-0.35, 1.25 - 2.5 * Math.abs(noise(u, v, w)) ** 0.8);
/** Lays rules and bumps over a layer that already exists. */
function sew(l: Layer, rules: Rule[], lift: F | null, most: number, C: Bench) {
  const mat = l.mat, bump = l.bump, from = typeof mat === 'number' ? () => [mat, 0] as [number, number] : mat;
  l.mat = (x, y, z, d) => { const ax = Math.abs(x), a = C.arm(x, y, z); for (const r of rules) { const v = r(x, y, z, ax, a); if (v) return v; } return from(x, y, z, d); };
  if (lift) { l.bump = bump ? (x, y, z) => bump(x, y, z) + lift(x, y, z) : lift; l.most = (l.most ?? 0) + most; }
}

/** Finishes anything worn on the top half, and dresses, robes and coats. */
export function tailor(l: Layer, g: Garment, what: string, C: Bench) {
  const D = g.detail ?? {}, { b, plain } = C, Y = b.y, A = b.bones.at, k = b.shape.height / 1.7, F_ = FABRICS[g.fabric] ?? FABRICS.wool, fluffy = !!F_.bump && g.fabric !== 'knit', knit = g.fabric === 'knit' || g.fabric === 'jersey' || g.fabric === 'fleece' || g.fabric === 'cashmere' || what === 'jumper';
  const rules: Rule[] = [], lifts: F[] = []; let most = 0; const raise = (m: number, f: F) => { lifts.push(f); most += Math.max(0, m); };
  const S = C.paint({ a: seamOf(g.colour), b: g.colour, r: F_.r, grain: 0.03 }), cut = (t: number): [number, number] => [S, clamp(t)], hem = C.hemAt(g.long), end = C.sleeve(g.sleeve ?? 1), sleeved = (g.sleeve ?? 1) > 0, wide = (y: number) => C.env(y)[0];
  const stitch = D.stitch ? plain(D.stitch, 0.7) : -1, thread = (t: number): [number, number] => (stitch >= 0 ? [stitch, 0] : cut(t)), coat = what === 'coat' || what === 'jacket', bodice = what === 'dress';

  // Loud things first: they lie over the seams
  if (D.back) { const ink = plain(D.ink ?? [0.92, 0.92, 0.9], 0.6), dot = Math.min(0.0104, (wide(Y.chest) * 1.5) / (D.back.length * 4)); rules.push((x, y, z) => (z < 0 && inked(D.back!, -x, y - Y.chest - 0.055 * k, dot) ? [ink, 0] : null)); }
  if (D.chest) { const ink = plain(D.ink ?? [0.92, 0.92, 0.9], 0.6); rules.push((x, y, z, _ax, a) => (z > 0 && a === null && inked(D.chest!, x - 0.075 * k, y - Y.chest - 0.03 * k, 0.0054) ? [ink, 0] : null)); }
  if (D.print) { const ink = plain(D.ink ?? [0.92, 0.92, 0.9], 0.85), y0 = Y.chest - 0.012 * k; rules.push((x, y, z, _ax, a) => { if (z < 0 || a !== null) return null; const v = y - y0, r = Math.hypot(x, v - 0.035); return inked(D.print!, x, v + 0.032, Math.min(0.0104, 0.0062 * k * (8 / D.print!.length))) || (r < 0.034 && r > 0.026) || (r < 0.02 && Math.abs(x) > 0.004 && v > 0.03 - Math.abs(x) * 0.6) ? [ink, 0.1] : null; }); }
  if (D.crest) { const P = plain(D.crest[0], 0.7), Q = plain(D.crest[1], 0.6), m0 = 0.07 * k; rules.push((_x, y, z, ax, a) => { if (a === null || ax < A.armL[0]) return null; const m = a - m0, w = z - A.armL[2] - 0.004, out = y > A.armL[1] - (ax - A.armL[0]) * 1.376 ? 1 : 0; if (!out) return null; const r = Math.max(Math.abs(w) - 0.026, Math.abs(m) - 0.03, Math.abs(w) + m - 0.042); return r > 0 ? null : r > -0.0055 || Math.hypot(w, m) < 0.0095 ? [Q, 0] : [P, 0]; }); }
  if (D.tape) { const T = C.paint({ a: D.tape.colour, b: tint(D.tape.colour, 0.3), r: 0.28, metal: 0.35, grain: 0.05 }), E = D.tape.edge ? plain(D.tape.edge, 0.6) : -1, on = D.tape.on, w = 0.024 * k, rows = what === 'coat' && g.long > 0.3 ? [Y.waist - 0.01, Y.waist - 0.13 * k] : [Y.waist + 0.035 * k], rings = [0.13 * k, 0.13 * k + 0.23 * k];
    const band = (d: number): [number, number] | null => (Math.abs(d) < w ? [T, 0.2] : E >= 0 && Math.abs(d) < w + 0.011 ? [E, 0] : null);
    rules.push((_x, y, _z, ax, a) => { if (a !== null) { if (on.includes('sleeves')) for (const m of rings) if (m < end - 0.03) { const v = band(a - m); if (v) return v; } return null; } if (on.includes('body')) for (const r of rows) { const v = band(y - r); if (v) return v; } if (on.includes('braces') && y > rows[0]) return band(ax - 0.078 * k); return null; }); }
  if (D.epaulettes) { const P = plain(D.epaulettes, 0.7), Q = plain([0.78, 0.66, 0.4], 0.3, 0.9), x0 = 0.062 * k, x1 = A.armL[0] + 0.004; const on = (ax: number, y: number, z: number) => y > A.armL[1] && ax > x0 && ax < x1 && Math.abs(z - A.armL[2] - 0.004) < 0.021 * k; rules.push((_x, y, z, ax) => (on(ax, y, z) ? (Math.hypot(ax - x0 - 0.012, z - A.armL[2] - 0.004) < 0.0055 ? [Q, 0] : [P, 0]) : null)); raise(0.0045, (x, y, z) => (on(Math.abs(x), y, z) ? 0.0045 : 0)); }
  if (D.braid && sleeved) { const P = C.paint({ a: D.braid.colour, r: 0.35, metal: 0.6, grain: 0.06 }), n = D.braid.rings; rules.push((_x, _y, _z, _ax, a) => { if (a === null) return null; const m = end - 0.05 * k - a; return m > -0.004 && m < n * 0.0165 - 0.0065 && ((m + 0.004) % 0.0165) < 0.0092 ? [P, 0] : null; }); }
  if (D.stripe && sleeved) { const P = plain(D.stripe, 0.75); rules.push((_x, y, z, ax, a) => ((a !== null || (y > A.armL[1] + 0.004 && ax > 0.07 * k)) && y > A.armL[1] - (ax - A.armL[0]) * 1.376 && (Math.abs(z - A.armL[2] - 0.006 - 0.17 * Math.max(0, (a ?? 0) - 0.29 * k)) - 0.0115 < 0) && Math.abs(z - A.armL[2] - 0.006 - 0.17 * Math.max(0, (a ?? 0) - 0.29 * k)) > 0.0028 ? [P, 0] : null)); }
  if (D.elbows && sleeved) { const P = C.paint({ a: D.elbows, b: tint(D.elbows, -0.2), r: 0.95, grain: 0.05, rim: 0.4 }), m0 = 0.17 * k; const on = (z: number, a: number | null) => a !== null && z < A.foreL[2] && Math.abs(a - m0) < 0.052 * k; rules.push((_x, _y, z, _ax, a) => (on(z, a) ? [P, 0.3 + 0.3 * noise(z * 90, a! * 90, 3)] : null)); }
  if (D.yoke) { const P = plain(D.yoke, 0.85); rules.push((_x, y, _z, _ax, a) => (a === null && y > Y.armpit + 0.032 * k ? [P, 0] : null)); }
  if (D.border) { const P = plain(D.border, 0.55); rules.push((_x, y, _z, _ax, a) => ((a === null || !sleeved ? y < hem + 0.026 * k : a > end - 0.022 * k) ? [P, 0] : null)); }
  if (D.stitched) { const P = C.paint({ a: D.stitched, b: tint(D.stitched, -0.3), r: 0.45, metal: 0.25, grain: 0.06 }), y0 = Y.neck - 0.005; rules.push((x, y, z, ax, a) => { if (z < 0 || a !== null || y > y0 + 0.03) return null; const r = Math.hypot(ax * 0.9, Math.max(0, y0 - y) * 0.62), v = Math.max(0, y0 - y), swirl = Math.sin(ax * 230 + Math.sin(v * 95) * 1.7) * Math.cos(v * 150 + ax * 60); void x; return (line(r - 0.098 * k, 0.004) && v < 0.2 * k) || (r < 0.092 * k && v < 0.17 * k && swirl > 0.22) || (ax < 0.017 && v < 0.27 * k && (ax > 0.0115 || Math.sin(v * 210) > 0.2)) ? [P, 0.2] : null; }); }
  if (D.hoops) { const P = plain(D.hoops, 0.85); rules.push((_x, y, _z, _ax, a) => (((a ?? y) / (0.052 * k)) % 1 < 0.5 ? [P, 0.1] : null)); }

  // Edges down the front
  if (D.facing) { const P = plain(D.facing, 0.6), w = 0.05 * k; rules.push((_x, y, z, ax, a) => (z > 0 && a === null && y > hem && ax < w + (g.open ? 0.045 : 0.012) ? (line(ax - w - (g.open ? 0.045 : 0.012), 0.003) ? cut(0) : [P, 0]) : null)); }
  if (D.piping) { const P = plain(D.piping, 0.5); rules.push((x, y, z, ax, a) => ((a !== null ? line(a - end + 0.036 * k) : (what !== 'dress' && z > 0 && line(x - 0.019, 0.003)) || (y > A.armL[1] - 0.05 && line(ax - A.armL[0] + 0.012, 0.003) && coat)) ? [P, 0] : null)); }
  if (D.ribbon) { const P = plain(D.ribbon, 0.45), y0 = Y.armpit - 0.055 * k; rules.push((x, y, z, _ax, a) => { if (z < 0 || a !== null) return null; const v = y0 - y, u = x + 0.022 * k; return (v > 0 && ((v < 0.3 * k && Math.abs(u - 0.013 - v * 0.05) < 0.0095) || (v < 0.36 * k && Math.abs(u + 0.012 + v * 0.03) < 0.0095))) || Math.hypot(u, v) < 0.0125 || (Math.abs(v + (u - 0.03) * 0.25) < 0.0105 && u > 0 && u < 0.058 * k) ? [P, 0] : null; }); }
  if (D.toggles) { const P = plain(D.toggles, 0.5); rules.push((_x, y, z, ax) => { if (z < 0 || ax > 0.058) return null; const t = (Y.chest + 0.05 * k - y) / (0.105 * k), f = t - Math.round(t); return t > -0.3 && t < 3.3 && Math.abs(f) * 0.105 * k < (ax < 0.022 ? 0.0062 : 0.0036) ? [P, 0] : null; }); }
  if (D.zip) { const P = C.paint({ a: [0.62, 0.62, 0.6], b: [0.3, 0.3, 0.31], r: 0.3, metal: 0.8, grain: 0.1 }), low = D.zip === 'half' ? Y.chest + 0.005 * k : hem; rules.push((x, y, z, ax, a) => (z > 0 && a === null && y > low && ax < 0.0118 ? (ax < 0.0031 ? [P, (Math.floor(y / 0.0052) & 1) * 0.7] : line(Math.abs(x) - 0.0104, 0.0021) ? cut(0.1) : null) : null)); }
  else if (D.placket === 'frogs') { const P = plain(D.piping ?? seamOf(g.colour), 0.45); rules.push((x, y, z) => { if (z < 0) return null; const t = Y.neck - 0.012 - y; return t > 0 && t < 0.13 * k && line(x + t * 0.78, 0.0032) ? [P, 0] : null; }); }
  else if (!coat && D.placket !== 'hidden' && (what === 'shirt' || D.placket) && g.buttons !== null) { const low = D.placket === 'tab' ? Y.chest + 0.015 * k : -1, w = 0.0152; rules.push((_x, y, z, ax, a) => (z > 0 && a === null && y > low && (line(ax - w, 0.0024) || (low > 0 && ax < w && line(y - low - 0.003, 0.003))) ? cut(0.35) : null)); raise(0.0016, (x, y, z) => (z > 0 && Math.abs(x) < w && y > low ? 0.0016 : 0)); }

  if (D.buttons && !coat) { const B = plain(g.buttons ?? tint(g.colour, lum(g.colour) < 0.2 ? 0.3 : -0.4), 0.3), n = D.buttons, y1 = Y.neck - 0.035, y0 = Math.max(hem + 0.05, n > 9 ? hem : Y.waist - 0.12 * k); rules.push((x, y, z) => { const t = ((y1 - y) / (y1 - y0)) * (n - 1), f = (t - Math.round(t)) * ((y1 - y0) / (n - 1)); return z > 0 && t > -0.4 && t < n - 0.6 && Math.hypot(x, f) < 0.0064 ? [B, 0] : null; }); }

  // Pockets. Raised by a hair, and drawn round
  const box = (cx: number, cy: number, w: number, h: number, flap = 0, pairs = true, high = 0.0024) => {
    const at = (x: number, y: number) => { const u = (pairs ? Math.abs(x) : x) - cx, v = y - cy; return [u, v] as const; };
    rules.push((x, y, z, _ax, a) => { if (z < 0 || a !== null) return null; const [u, v] = at(x, y), e = Math.max(Math.abs(u) - w, Math.abs(v) - h, flap ? -9 : (Math.abs(u) + -v - w - h + 0.012) * 0.7); if (e > 0) return null; if (e > -0.0052) return thread(0.15); if (stitch >= 0 && e > -0.0156 && e < -0.0104) return null; return flap && line(v - h + flap - Math.max(0, 0.014 - Math.abs(u) * 0.4) * 0.6 + 0.004, 0.0032) ? thread(0) : null; });
    raise(high, (x, y, z) => { if (z < 0) return 0; const [u, v] = at(x, y); if (Math.abs(u) > w || Math.abs(v) > h) return 0; return flap && v > h - flap ? high : high * 0.6; });
  };
  const hip = Math.min(0.086 * k, wide(Y.hip + 0.05) * 0.6), P = D.pockets ?? (coat ? (g.long > 0.32 || !!F_.bump ? ['slash'] : what === 'jacket' && !D.zip && !knit ? ['flap'] : []) : []);
  if (!fluffy) for (const p of P) {
    if (p === 'chest') box(0.074 * k, Y.chest - 0.008 * k, 0.031 * k, 0.034 * k, 0, false); else if (p === 'chest pair') { const l = ['notch', 'peak', 'huge'].includes(g.collar ?? ''); box((l ? 0.099 : 0.074) * k, Y.chest - 0.004 * k, (l ? 0.03 : 0.034) * k, 0.037 * k, 0.026 * k); }
    else if (p === 'flap') { const y0 = Y.waist - 0.078 * k; if (y0 - 0.03 * k > hem) box(hip + 0.006, y0, 0.042 * k, 0.0165 * k, 0, true, 0.0036); rules.push((x, y, z) => { const u = x - 0.075 * k; return what === 'jacket' && z > 0 && Math.abs(u) < 0.03 * k && line(y - Y.chest - 0.026 * k - u * 0.14, 0.0046) ? cut(y > Y.chest + 0.026 * k + u * 0.14 ? 0 : 0.6) : null; }); }
    else if (p === 'patch') box(hip + 0.004, Math.max(hem + 0.07 * k, Y.waist - 0.12 * k), 0.046 * k, 0.05 * k, 0, true, 0.0042); else if (p === 'low pair') box(hip + 0.004, Math.max(hem + 0.09 * k, Y.waist - 0.13 * k), 0.052 * k, 0.062 * k, 0.03 * k, true, 0.0062);
    else if (p === 'slash') rules.push((_x, y, z, ax, a) => { const t = (Y.waist - 0.03 * k - y) / (0.12 * k), x0 = hip + 0.004 + 0.03 * k * t; return z > 0 && a === null && t > 0 && t < 1 && y > hem + 0.02 ? (line(ax - x0, 0.003) ? cut(0) : line(ax - x0 + 0.011, 0.0025) ? cut(0.55) : null) : null; });
    else if (p === 'kangaroo') { const y1 = Y.waist - 0.0 * k, y0 = Math.max(hem + 0.05 * k, y1 - 0.15 * k), w = 0.105 * k, side = (y: number) => w - Math.max(0, (y - y0 - 0.045 * k) / (y1 - y0 - 0.045 * k)) * 0.042 * k; rules.push((_x, y, z, ax, a) => (z > 0 && a === null && y > y0 - 0.003 && y < y1 + 0.003 && ax < side(y) + 0.003 && (line(ax - side(y), 0.0036) || line(y - y1, 0.003) || line(y - y0, 0.003)) ? cut(0.05) : null)); raise(0.0045, (x, y, z) => (z > 0 && y > y0 && y < y1 && Math.abs(x) < side(y) ? 0.0045 : 0)); }
  }

  // Where one piece of cloth meets another
  if (sleeved && !fluffy) { const drop = g.room > 1.5 ? 0.028 * k * Math.min(1.6, g.room - 0.9) : 0; rules.push((_x, y, _z, ax, a) => { void a; const x0 = A.armL[0] - 0.006 + drop - 0.3 * Math.max(0, A.armL[1] - 0.02 - y); return y > Y.armpit - 0.012 && line(ax - x0, 0.0027) ? cut(knit ? 0.45 : 0.25) : null; }); }
  if (!fluffy && what !== 'jumper') {
    if (coat) rules.push((x, y, z, ax, a) => (a !== null || knit ? null : z < 0 ? (line(x) && y < Y.neck - 0.02 ? cut(y < Y.waist - 0.07 * k ? 0 : 0.42) : null) : line(ax - 0.082 * k - (y - Y.waist) * 0.03, 0.0023) && y < Y.chest - 0.055 * k && y > Y.waist - 0.05 * k && what === 'jacket' ? cut(0.62) : null));
    if (what === 'shirt') rules.push((_x, y, z, _ax, a) => (z < 0 && a === null && line(y - Y.armpit - 0.03 * k) ? cut(0.4) : null));
    if (bodice && (g.fit ?? 0.5) > 0.6) rules.push((x, y, z, ax, a) => (a !== null ? null : line(y - Y.waist, 0.0024) && !g.belt ? cut(0.35) : z < 0 && line(x) && y > Y.hip ? cut(0.35) : z > 0 && y < Y.chest - 0.02 && y > Y.waist && line(ax - 0.068 * k, 0.0022) ? cut(0.6) : null));
    if (coat && !D.braid && sleeved && end > 0.29 * k) { const B = plain(g.buttons ?? tint(g.colour, -0.4), 0.35); rules.push((_x, _y, z, _ax, a) => (a !== null && z < A.handL[2] - 0.022 && z > A.handL[2] - 0.04 && a > end - 0.06 * k && a < end - 0.012 && ((end - a) / 0.0155) % 1 < 0.42 && what === 'jacket' && !knit ? [B, 0] : null)); }
  }
  // Hems and cuffs
  const ribs = D.ribbed ?? (what === 'jumper' && !fluffy), ribC = Array.isArray(ribs) ? ribs : null; if (ribs) { const h = 0.048 * k, R = C.paint({ a: ribC ?? tint(g.colour, lum(g.colour) < 0.13 ? 0.05 : -0.08), b: ribC ? tint(ribC, -0.25) : seamOf(g.colour), r: 0.95, grain: 0.04 }); rules.push((x, y, z, _ax, a) => { const on = a === null ? y < hem + h : a > end - h; if (!on) return null; const u = a === null ? Math.atan2(x, z) * 0.16 : Math.atan2(z - A.handL[2], y - A.handL[1]) * 0.045; return [R, Math.floor(u / 0.0105) & 1 ? 0.7 : 0.1]; }); }
  else if (sleeved && !coat && !D.rolled && !fluffy && end > 0.29 * k && ['shirt', 'dress'].includes(what)) { rules.push((_x, _y, _z, _ax, a) => (a !== null && line(a - end + 0.052 * k) ? cut(0.2) : null)); raise(0.0024, (x, y, z) => { const a = C.arm(x, y, z); return a !== null && a > end - 0.052 * k ? 0.0024 : 0; }); }
  else if (sleeved && !fluffy) rules.push((_x, _y, _z, _ax, a) => (a !== null && line(a - end + 0.021 * k) ? cut(0.5) : null));
  if (!ribs && !fluffy && !D.border && g.long > 0.22) rules.push((_x, y, _z, _ax, a) => (a === null && line(y - hem - 0.021 * k) ? thread(0.55) : null));

  // Sleeves pushed or turned back
  if (sleeved && (D.rolled || D.pushed)) { const m = end; raise(D.rolled ? 0.007 : 0.006, (x, y, z) => { const a = C.arm(x, y, z); if (a === null) return 0; return D.rolled ? 0.0065 * smooth(m - 0.056 * k, m - 0.05 * k, a) : 0.006 * smooth(m - 0.12 * k, m - 0.02, a) * (0.4 + 0.6 * Math.abs(Math.sin((a - m) * 125 + noise(x * 40, y * 40, z * 40)))); }); if (D.rolled) rules.push((_x, _y, _z, _ax, a) => (a !== null && (line(a - m + 0.054 * k) || line(a - m + 0.027 * k, 0.0022)) ? cut(0.1) : null)); }
  if (D.front) { const n = D.front, w = 0.05 * k, c = -0.012; raise(0.007, (x, y, z) => (z < 0 || y > Y.waist + 0.01 ? 0 : 0.007 * smooth(w * (1 + 0.7 * smooth(Y.waist, hem, y)), w * 0.6, Math.abs(x - c)) * smooth(Y.waist + 0.01, Y.waist - 0.05, y) * (1.2 * Math.abs((((x - c) * n) / (2 * w) / (1 + 0.7 * smooth(Y.waist, hem, y)) + 20) % 1 - 0.5) * 2 - 0.35))); rules.push((x, y, z) => { if (z < 0 || y > Y.waist) return null; const s = 1 + 0.7 * smooth(Y.waist, hem, y), u = (((x - c) * n) / (2 * w) / s + 20) % 1; return Math.abs(x - c) < w * s && Math.abs(u - 0.5) < 0.09 ? cut(0.35) : null; }); }
  if (D.gathers) { const n = D.gathers; raise(0.007 * n, (x, y, z) => { const a = C.arm(x, y, z); if (a !== null) return 0; return 0.007 * n * smooth(Y.armpit + 0.045, Y.chest - 0.05, y) * Math.sin(Math.atan2(x, z) * 19 + 0.8 * noise(x * 6, y * 2.4, z * 6)); }); }

  // What life does to them. Every cloth breaks at the elbow, under the arm and across the waist; a slept-in one breaks everywhere
  const wrinkle = D.crumpled ?? 0, stiff = fluffy ? 0 : (F_.folds ?? 0.6) * (coat ? 0.7 : 1), el = 0.17 * k, dw = 1 + 2.2 * wrinkle; if (stiff) raise(0.0034 * dw, (x, y, z) => {
    const a = C.arm(x, y, z); let v = 0; if (a !== null) { const e = Math.exp(-(((a - el) / (0.05 * k)) ** 2)); if (e > 0.05 || wrinkle) v = (e + wrinkle * 0.5) * crease(x * 9 + 7, a * 34 + z * 9, z * 9) * (z > A.foreL[2] - 0.02 ? 1 : 0.35); }
    else { const w = Math.exp(-(((y - Y.waist - 0.012) / (0.055 * k)) ** 2)) * (what === 'skirt' ? 0 : 1), u = Math.exp(-(((y - Y.armpit + 0.03) / 0.04) ** 2) - ((Math.abs(x) - wide(Y.armpit)) / 0.045) ** 2); v = (0.42 * w + 0.7 * u + wrinkle * 0.55) * crease(x * 8 + C.seed, (y + (u > 0.25 ? Math.abs(x) * 0.8 : x * 0.42 * Math.sin(C.seed) + z * 0.25)) * 25, z * 8) * (coat && z > 0 && y > Y.waist - 0.02 ? smooth(0.06, 0.115, Math.abs(x)) : 1); }
    return 0.0021 * stiff * dw * v;
  });
  if (D.faded) { const W = C.paint({ a: g.colour, b: tint(g.colour, 0.34), r: F_.r, grain: 0.07, relief: F_.relief }), f = D.faded; rules.push((x, y, z, _ax, a) => { const n = noise(x * 11 + C.seed, y * 8, z * 11), e = a !== null ? Math.exp(-(((a - el) / 0.05) ** 2)) : smooth(0.06, 0.0, Math.abs(y - Y.chest)); return g.pattern ? null : [W, clamp(f * (0.35 + 0.35 * n + 0.45 * e))]; }); }
  sew(l, rules, lifts.length ? (x, y, z) => { let v = 0; for (const f of lifts) v += f(x, y, z); return v; } : null, most, C);
}

/** Finishes a pair of trousers, or the legs of anything in one piece. */
export function tailorLegs(l: Layer, t: Cloth & { cut: string; detail?: Detail }, C: Bench, end: number, plainWaist = false) {
  const D = t.detail ?? {}, { b, plain } = C, Y = b.y, A = b.bones.at, k = b.shape.height / 1.7, rules: Rule[] = [], F_ = FABRICS[t.fabric] ?? FABRICS.wool, S = C.paint({ a: seamOf(t.colour), b: t.colour, r: F_.r, grain: 0.03 }), cut = (v: number): [number, number] => [S, v], den = t.fabric === 'denim', st = D.stitch ?? (den ? ([0.66, 0.47, 0.25] as RGB) : null), ST = st ? plain(st, 0.8) : -1, thread = (v: number): [number, number] => (ST >= 0 ? [ST, 0] : cut(v)), soft = ['joggers', 'salwar'].includes(t.cut);
  const axis = (y: number) => (y > A.shinL[1] ? mix(A.shinL[0], A.thighL[0], clamp((y - A.shinL[1]) / (A.thighL[1] - A.shinL[1]))) : mix(A.footL[0], A.shinL[0], clamp((y - A.footL[1]) / (A.shinL[1] - A.footL[1])))), zc = (y: number) => (y < A.shinL[1] ? mix(A.footL[2], A.shinL[2], clamp((y - A.footL[1]) / (A.shinL[1] - A.footL[1]))) - 0.008 : 0.0);
  if (D.stripe) { const P = plain(D.stripe, 0.75); rules.push((_x, y, z, ax) => (ax > axis(y) && y < Y.waist - 0.01 && Math.abs(z - zc(y)) < 0.0115 * k && Math.abs(z - zc(y)) > (soft ? 0.0028 : -1) ? [P, 0] : null)); }
  if (D.tape?.on.includes('legs')) { const T = C.paint({ a: D.tape.colour, b: tint(D.tape.colour, 0.3), r: 0.28, metal: 0.35, grain: 0.05 }), E = D.tape.edge ? plain(D.tape.edge, 0.6) : -1; rules.push((_x, y) => { for (const q of [Y.knee - 0.09 * k, Y.knee - 0.18 * k]) { const d = Math.abs(y - q); if (d < 0.0225 * k) return [T, 0.2]; if (E >= 0 && d < 0.0225 * k + 0.01) return [E, 0]; } return null; }); }
  if (D.hoops) { const P = plain(D.hoops, 0.85); rules.push((_x, y) => ((y / (0.052 * k)) % 1 < 0.5 ? [P, 0.1] : null)); }
  if (D.border) { const P = plain(D.border, 0.6); rules.push((_x, y) => (y < end + 0.03 * k ? [P, 0] : null)); }
  const cargo = D.pockets?.includes('cargo'), cy = Y.knee + 0.13 * k; if (cargo) rules.push((_x, y, z, ax) => { if (ax < axis(y) + 0.02) return null; const e = Math.max(Math.abs(z - zc(y)) - 0.05 * k, Math.abs(y - cy) - 0.062 * k); return e > 0 ? null : e > -0.0052 || line(y - cy - 0.03 * k, 0.003) ? cut(0) : null; });
  if (!plainWaist) {
    if (soft) { rules.push((x, y, z, ax) => (y > Y.waist - 0.022 && Math.floor((Math.atan2(x, z) * 0.15) / 0.0105) & 1 ? cut(0.5) : z > 0 && ax > 0.006 && ax < 0.0118 && y < Y.waist - 0.018 && y > Y.waist - (x > 0 ? 0.1 : 0.12) * k && t.cut === 'joggers' ? [plain([0.86, 0.85, 0.82], 0.8), 0] : null)); }
    else rules.push((x, y, z) => { const v = Y.waist - y; if (v < 0) return null; if (line(v - 0.019 * k, 0.0024)) return thread(0.2); if (z > 0) { if (line(x, 0.0024) && v < 0.19 * k && v > 0.019 * k) return cut(0.2); const j = 0.024 * k * Math.sqrt(clamp((0.14 * k - v) / (0.05 * k))); return v > 0.02 * k && v < 0.14 * k && line(x - j, 0.0024) ? thread(0.45) : null; } return line(x, 0.0024) ? thread(0.3) : null; });
    rules.push((_x, y, z, ax) => { const v = Y.waist - y, wd = C.env(Math.max(y, Y.crotch))[0]; if (z > 0) { const u = (v - 0.022 * k) / ((den ? 0.075 : 0.135) * k); if (u < 0 || u > 1) return null; const x0 = den ? wd * mix(0.58, 1.02, u ** 0.6) : wd * mix(0.72, 0.98, u); return line(ax - x0, 0.0031) ? thread(0) : null; }
      if (den) { const e = Math.max(Math.abs(ax - 0.074 * k) - 0.041 * k, Math.abs(v - 0.13 * k) - 0.045 * k, (Math.abs(ax - 0.074 * k) + v - 0.13 * k - 0.063 * k) * 0.7); return e > 0 || e < -0.0052 ? null : thread(0); } return Math.abs(ax - 0.072 * k) < 0.038 * k && line(v - 0.115 * k, 0.003) && !soft ? cut(0) : null; });
  }
  rules.push((_x, y, z, ax) => (ax > axis(y) + 0.012 && y < Y.waist - 0.02 && line(z - zc(y), 0.0023) ? cut(0.45) : !soft && line(y - end - 0.022 * k, 0.0024) && (den || !!D.stitch) ? thread(0.4) : null));
  const cr = D.crumpled ?? 0, stiff = F_.folds ?? 0.6, lift: F = (x, y, z) => { const s = Math.exp(-(((y - A.shinL[1]) / (0.05 * k)) ** 2)) * (z < 0 ? 1 : 0.45), h = Math.exp(-(((y - Y.crotch - 0.01) / (0.045 * k)) ** 2)) * (z > 0 ? 0.9 : 0.4), ank = smooth(end + 0.16 * k, end + 0.02, y) * (['straight', 'wide', 'cropped'].includes(t.cut) ? 0.55 : 0.9); let v = 0.0022 * stiff * (s + h + ank + 0.8 * cr) * (1 + 1.3 * cr) * crease(x * 8 + C.seed, (y + (h > 0.3 ? Math.abs(x) * 0.9 : (x > 0 ? 1 : -1) * z * 0.35)) * 25, z * 8); if (cargo && Math.abs(x) > axis(y) + 0.02 && Math.abs(z - zc(y)) < 0.05 * k && Math.abs(y - cy) < 0.062 * k) v += 0.008; return v; };
  const wear = D.faded ?? (den ? 0.55 : 0); if (wear) { const W = C.paint({ a: t.colour, b: tint(t.colour, 0.36), r: F_.r, grain: 0.09, relief: F_.relief }); rules.push((x, y, z, ax) => { const u = Math.exp(-(((ax - axis(y)) / 0.045) ** 2)) * (z > 0 ? 1 : 0.45), v = Math.max(smooth(Y.crotch - 0.02, Y.crotch - 0.1, y) * smooth(Y.knee - 0.05, Y.knee + 0.08, y), Math.exp(-(((y - Y.knee) / 0.05) ** 2))); return t.pattern ? null : [W, clamp(wear * (0.2 + 0.85 * u * v + 0.32 * noise(x * 30, y * 9, z * 30)))]; }); }
  sew(l, rules, lift, 0.0058 * stiff * (1 + 2 * cr) + (cargo ? 0.008 : 0), C);
}
/** A cuff's worth of extra cloth round the arm, for anything worn on the wrist or forearm. */
export const sleeveBand = (b: Body, from: number, to: number, r: number): Layer['ops'] => { const A = b.bones.at, p = (t: number) => [0, 1, 2].map((i) => mix(A.foreL[i], A.handL[i], t)) as P3; return both(limb(p(from), p(to), new Curve([[0, b.fore.at(from) + r], [1, b.fore.at(to) + r]]), { chain: 'armL', k: 0.004 })); };
