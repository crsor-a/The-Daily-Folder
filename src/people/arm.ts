// The judge's right arm: a hand already closed round a handle, a white cuff, and the wide sleeve of a black robe. Seen from half a metre, it is the finest thing the
// Character Engine makes, so it isn't posed like everyone else's hands. It is sculpted holding on, and the only joint that shows, the wrist, bends inside the cuff.
// Metres. The origin is the middle of the grip, the handle runs to −z, and +y is up: the gavel's own space (tools/gavel/gavel.py), lying level.
// Nothing here says whose arm it is: no ring, no polish, no age, one ordinary skin tone.
import { build, type Built, type Region } from './build';
import type { Bones } from './bones';
import { add3, ball, clamp, len3, lerp3, limb, mix, noise, shape, smooth, type F, type Layer, type Op, type P3 } from './sdf';
import type { Paint } from './skin';

export interface ArmSculpt { built: Built; paints: Paint[] }
/** The things that move by themselves: the hand with what it holds, the forearm, the mouth of the sleeve, and the shoulder it all hangs from. */
export const PART = { hand: 0, fore: 1, hem: 2, body: 3 } as const;
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: P3): P3 => { const l = len3(a); return [a[0] / l, a[1] / l, a[2] / l]; };
/** Where the wrist bends, and which way the elbow is from there with the gavel at rest. */
export const WRIST: P3 = [-0.031, 0.046, 0.056], BACK: P3 = unit([-0.4, 0.3, 0.86]);
const SIDE = unit(cross([0, 1, 0], BACK)), UP = cross(BACK, SIDE);
/** A spot in the arm's own terms: how far up the arm, across it, and above it. */
const along = (x: number, y: number, z: number): P3 => { const q: P3 = [x - WRIST[0], y - WRIST[1], z - WRIST[2]]; return [dot(q, BACK), dot(q, SIDE), dot(q, UP)]; };
/** How far beyond the wrist the sleeve begins: a little further down at the bottom, where the cloth hangs forward. */
const MOUTH = 0.04, mouth = (b: number) => MOUTH + 0.22 * b;
/** How much a corner of the sleeve swings by itself: the hanging part of its mouth does, the part lying on the arm doesn't. */
export const swings = (x: number, y: number, z: number) => { const [s, , b] = along(x, y, z); return smooth(0.24, 0.05, s) * (0.12 + 0.88 * smooth(0.03, -0.06, b)); };

/** How much a corner of the sleeve stays with the shoulder: nothing by the wrist, all of it at the top. */
export const stays = (x: number, y: number, z: number) => smooth(0.2, 0.5, along(x, y, z)[0]);
/** Where the arm meets the body, as far as anybody can tell from outside a robe. */
export const SHOULDER: P3 = add3(WRIST, BACK, 0.56);

// ————— the hand —————
/** Round the handle: degrees from its right-hand side, over the top; how far from its middle; how far along it. */
const round = (deg: number, r: number, z: number): P3 => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r, z];
/** Index, middle, ring, little: knuckle, middle joint, end joint, tip; and how thick. */
const FINGERS: { j: [P3, P3, P3, P3]; r: number }[] = ([[-0.033, 1, 0, 0], [-0.0125, 1.04, 2, -5], [0.0085, 1, 0, -4], [0.028, 0.88, -5, 6]] as const).map(([z, r, up, end]) => ({ r, j: [round(40 + up, 0.0325, z + 0.002), round(-40, 0.0315 * (0.5 + 0.5 * r), z - 0.0015), round(-118, 0.0232, z - 0.002), round(-178 + end, 0.0208, z - 0.001)] }));
const THUMB: P3[] = [add3(WRIST, [-0.001, -0.012, -0.02]), round(146, 0.0325, -0.001), round(138, 0.0217, -0.035), round(128, 0.0186, -0.0595)];
interface Nail { at: P3; out: P3; on: P3; wide: number; long: number }
const nail = (a: P3, b: P3, r: number, wide: number, long: number, t: number): Nail => { const on = unit(add3(b, a, -1)), c = lerp3(a, b, t), o = unit([c[0], c[1], 0]), k = dot(o, on), out = unit(add3(o, on, -k)); return { at: add3(c, out, r), out, on, wide, long }; };
const NAILS: Nail[] = [...FINGERS.map(({ j, r }) => nail(j[2], j[3], 0.0071 * r, 0.0051 * r, 0.0058 * r, 0.92)), nail(THUMB[2], THUMB[3], 0.0088, 0.0066, 0.0074, 0.9)];
const R0 = 0.0092;
function hand(): Op[] {
  const o: Op[] = [], put = (a: P3, b: P3, r: [number, number], k: number, more = {}) => o.push(limb(a, b, r, { k, chain: 'bag', ...more })), M = FINGERS.map((f) => f.j[0]), mid = lerp3(M[1], M[2], 0.5), way = unit(add3(mid, WRIST, -1)), over = unit(add3(add3(M[3], M[0], -1), way, -dot(add3(M[3], M[0], -1), way))), top = unit(cross(over, way));
  // The palm: a bone to each knuckle, filled between, and the two soft pads that press on the wood
  M.forEach((m, i) => put(add3(WRIST, over, (i - 1.4) * 0.0088), m, [0.0125, 0.0118 * (0.4 + 0.6 * FINGERS[i].r)], 0.011));
  put(add3(add3(WRIST, over, 0.014), top, 0), add3(M[3], top, -0.006), [0.0135, 0.0105], 0.012);
  FINGERS.forEach(({ j: [k, p, d, t], r }) => {
    o.push(ball(add3(k, unit([k[0], k[1], 0]), 0.0026), 0.0112 * r, { k: 0.008, chain: 'bag' })); put(k, p, [R0 * 1.12 * r, R0 * r], 0.005); o.push(ball(p, R0 * 1.05 * r, { k: 0.003, chain: 'bag' })); put(p, d, [R0 * 0.97 * r, R0 * 0.88 * r], 0.0016); put(d, t, [R0 * 0.88 * r, R0 * 0.76 * r], 0.0014);
  });
  // The thumb lies along the handle, in front of the fist
  const [c, m, p, t] = THUMB; put(c, m, [0.0165, 0.0128], 0.013); put(m, p, [0.0118, 0.0102], 0.006); o.push(ball(p, 0.0106, { k: 0.003, chain: 'bag' })); put(p, t, [0.0102, 0.0084], 0.003); put(lerp3(c, m, 0.75), lerp3(M[0], WRIST, 0.12), [0.0105, 0.0095], 0.014);
  put(add3(WRIST, BACK, 0.03), add3(WRIST, way, 0.012), [0.0245, 0.0245], 0.014, { flat: 0.74, across: top }); return o;
}

// ————— all of it —————
const SKIN = 0, DEEP = 1, NAIL = 2, LINEN = 3, ROBE = 4, LINING = 5, BUTTON = 6;
/** One medium skin tone, the same for every player. Colours are 0…1, as you'd pick them on screen. */
export const TONE: P3 = [0.67, 0.475, 0.36];
const times = (c: P3, k: P3): P3 => [c[0] * k[0], c[1] * k[1], c[2] * k[2]];
export function sculptArm(): ArmSculpt {
  const paints: Paint[] = []; paints[SKIN] = { a: TONE, b: times(TONE, [0.99, 0.82, 0.78]), r: 0.66, grain: 0.018, relief: 0.03, soft: 1 }; paints[DEEP] = { a: TONE, b: times(TONE, [0.62, 0.52, 0.48]), r: 0.74, soft: 1 }; paints[NAIL] = { a: times(TONE, [1.2, 1.2, 1.22]), b: times(TONE, [1.02, 0.92, 0.9]), r: 0.42, grain: 0.008, soft: 0.8 };
  paints[LINEN] = { a: [0.9, 0.895, 0.88], b: [0.7, 0.7, 0.7], r: 0.86, grain: 0.02, relief: 0.08 }; paints[ROBE] = { a: [0.15, 0.147, 0.157], b: [0.07, 0.068, 0.076], r: 0.72, grain: 0.09, relief: 0.13, rim: 0.7 }; paints[LINING] = { a: [0.07, 0.068, 0.076], r: 0.7, grain: 0.06, relief: 0.05 }; paints[BUTTON] = { a: [0.93, 0.92, 0.9], b: [0.75, 0.74, 0.72], r: 0.3 };
  const joints = [...FINGERS.flatMap(({ j }) => [[j[0], j[1], j[2]], [j[1], j[2], j[3]]]), [THUMB[1], THUMB[2], THUMB[3]]] as P3[][], bends = joints.map(([a, b, c]) => ({ at: b, on: unit(add3(c, a, -1)), out: unit([b[0], b[1], 0]) }));
  const skin = (x: number, y: number, z: number): [number, number] => {
    for (const n of NAILS) { const q: P3 = [x - n.at[0], y - n.at[1], z - n.at[2]], h = dot(q, n.out); if (h < -0.0045 || h > 0.004) continue; const l = dot(q, n.on), w = dot(q, cross(n.out, n.on)), e = (Math.abs(l) / n.long) ** 3 + (Math.abs(w) / n.wide) ** 3; if (e < 1) return [NAIL, l > n.long * 0.62 ? 0 : 0.45 + 0.3 * smooth(-0.2, -0.9, l / n.long)]; if (e < 1.75) return [DEEP, 0.3]; }
    // Across the back of each joint, two or three soft creases; and a little more blood there
    let red = 0.16 + 0.14 * noise(x * 90, y * 90, z * 90), fold = 0; for (const b of bends) { const q: P3 = [x - b.at[0], y - b.at[1], z - b.at[2]]; if (len3(q) > 0.016 || dot(q, b.out) < 0.003) continue; const l = dot(q, b.on), k = smooth(0.015, 0.009, len3(q)); red += 0.34 * k * Math.exp(-((l / 0.006) ** 2)); for (const [o, s] of [[0, 1], [-0.0028, 0.7], [0.0029, 0.6]]) fold = Math.max(fold, k * s * Math.exp(-(((l - o) / 0.0007) ** 2))); }
    return fold > 0.25 ? [DEEP, 0.42 * fold] : [SKIN, clamp(red)];
  };
  const far: P3 = add3(WRIST, BACK, 0.6), box = (r: number): [P3, P3] => [[0, 1, 2].map((i) => Math.min(WRIST[i], far[i]) - r) as P3, [0, 1, 2].map((i) => Math.max(WRIST[i], far[i]) + r) as P3], tube = (r: number, f: F) => shape(...box(r), f, { chain: 'bag' }), cut = (r: number, f: F) => shape(...box(r), f, { how: 'cut', chain: 'bag' });
  /** Inside or outside of a squashed ring: a across, b up. */
  const ring = (a: number, b: number, w: number, h: number) => { const k = Math.hypot(a / w, b / h), l = Math.hypot(a, b); return k < 1e-3 ? -Math.min(w, h) : l * (1 - 1 / k); };
  // The cuff: stiff, a finger's room round the wrist, one edge lapped over the other with a plain button
  const EDGE = 0.004, lap = (a: number, b: number) => Math.atan2(b, a), WAY = 2.5, wrap: Layer = { name: 'cuff', shell: 0.0042, most: 0.0016, bump: (x, y, z) => { const [s, a, b] = along(x, y, z), t = lap(a, b); return (t > WAY - 1.1 && t < WAY ? 0.0013 : 0) + 0.0006 * noise(s * 60, t * 2, 4); }, ops: [tube(0.06, (x, y, z) => { const [s, a, b] = along(x, y, z); return ring(a, b, 0.0345 + 0.03 * Math.max(0, 0.02 - s), 0.0305 + 0.03 * Math.max(0, 0.02 - s)); }), cut(0.06, (x, y, z) => along(x, y, z)[0] - EDGE), cut(0.06, (x, y, z) => 0.12 - along(x, y, z)[0])], mat: (x, y, z) => { const [s, a, b] = along(x, y, z), t = lap(a, b), stitch = Math.abs(s - EDGE - 0.0065) < 0.0009 || (Math.abs(t - WAY + 0.13) < 0.026 && s > EDGE + 0.006) ? 0.42 : 0; return [LINEN, Math.max(stitch, 0.12 + 0.1 * noise(x * 50, y * 50, z * 50))]; } };
  const bt = WAY - 0.32, bp = add3(add3(add3(WRIST, BACK, EDGE + 0.02), SIDE, Math.cos(bt) * 0.0362), UP, Math.sin(bt) * 0.0322), button: Layer = { name: 'button', ops: [ball(bp, 0.0046, { chain: 'bag' })], mat: BUTTON }, fore: Layer = { name: 'forearm', ops: [limb(add3(WRIST, BACK, 0.03), add3(WRIST, BACK, 0.14), [0.0215, 0.028], { chain: 'bag' })], mat: () => [SKIN, 0.2] };
  // The sleeve: lies along the top of the arm, and everything it has to spare hangs under it in folds that open towards the mouth
  const folds = (s: number, a: number, b: number) => { const t = Math.atan2(a, -b), l = Math.hypot(a, b) || 1, u = a / l, v = b / l, loose = smooth(0.34, 0.03, s) * smooth(1.95, 0.75, Math.abs(t)); return loose * (0.0085 * Math.sin(t * 5.2 + 0.7 + 1.3 * Math.sin(s * 9)) + 0.004 * Math.sin(t * 9.5 + 2 - s * 14)) + smooth(MOUTH, MOUTH + 0.05, s) * (0.004 * noise(s * 13, u * 1.6, v * 1.6 + 7) + (1 - loose) * 0.0045 * noise(s * 34 + a * 20, u * 1.2, v * 1.2 + 2)); };
  const cloth: Layer = { name: 'sleeve', shell: 0.0068, most: 0.0165, bump: (x, y, z) => { const [s, a, b] = along(x, y, z); return folds(s, a, b) + 0.0014 * smooth(0.0145, 0.013, s - mouth(b)); }, ops: [tube(0.15, (x, y, z) => { const [s, a, b] = along(x, y, z), t = smooth(0, 0.34, s), up = smooth(0.28, 0.56, s), w = mix(0.064, 0.066, t) + 0.016 * up, h = (b > 0 ? mix(0.047, 0.062, t) : mix(0.084, 0.072, t)) + 0.022 * up; return ring(a, b, w, h) * 0.9; }), cut(0.15, (x, y, z) => { const [s, , b] = along(x, y, z); return (s - mouth(b)) * 0.97; })], mat: (x, y, z, d) => { const [s, a, b] = along(x, y, z); void d; const stitch = Math.abs(s - mouth(b) - 0.0135) < 0.0012; return ring(a, b, 0.05, 0.05) < -0.02 ? [LINING, 0] : [ROBE, stitch ? 0.9 : 0.25 + 0.2 * noise(x * 26, y * 26, z * 26)]; } };
  // The shoulder of the robe, gathered into a yoke, and the front of it going down behind the bench. A wide window sees this far, and an arm has to come from somewhere
  const S = SHOULDER, mid: P3 = [S[0] - 0.2, S[1] - 0.05, S[2] + 0.05], pleats = (x: number, y: number, z: number) => 0.006 * Math.sin((x * 0.9 + z * 0.35) * 150) * smooth(S[1] + 0.02, S[1] - 0.16, y) + 0.005 * noise(x * 14, y * 5, z * 14), trunk: Layer = { name: 'shoulder', most: 0.012, bump: pleats, mat: (x, y, z) => [ROBE, 0.25 + 0.2 * noise(x * 26, y * 26, z * 26)], ops: [ball(S, 0.088, { chain: 'bag' }), limb(S, mid, [0.088, 0.118], { k: 0.05, chain: 'bag' }), limb(mid, add3(mid, [-0.02, -0.42, 0.03]), [0.15, 0.19], { k: 0.08, chain: 'bag' }), limb(add3(S, [-0.02, -0.06, 0.01]), add3(S, [-0.05, -0.42, 0.02]), [0.075, 0.12], { k: 0.07, chain: 'bag' })] };
  const lo = (p: P3, r: number) => p.map((v) => v - r) as P3, hi = (p: P3, r: number) => p.map((v) => v + r) as P3, of = (a: P3, b: P3, r: number): [P3, P3] => [lo([0, 1, 2].map((i) => Math.min(a[i], b[i])) as P3, r), hi([0, 1, 2].map((i) => Math.max(a[i], b[i])) as P3, r)];
  const [h0, h1] = of([0, 0, -0.065], add3(WRIST, BACK, 0.03), 0.045), [c0, c1] = of(WRIST, add3(WRIST, BACK, 0.12), 0.045), [s0, s1] = of(add3(WRIST, BACK, 0.02), add3(WRIST, BACK, 0.56), 0.115), [t0, t1] = of(S, add3(mid, [-0.02, -0.42, 0.03]), 0.215);
  const regions: Region[] = [{ layers: [{ name: 'hand', ops: hand(), mat: skin }], lo: h0, hi: h1, size: 0.0015, hull: [3, 0], gentle: 0 }, { layers: [fore, wrap, button], lo: c0, hi: c1, size: 0.0017, hull: [2, 0], thin: true }, { layers: [cloth], lo: s0, hi: s1, size: 0.0031, hull: [2, 0], thin: true }, { layers: [trunk], lo: t0, hi: t1, size: 0.0076, hull: [2, 0] }];
  const built = build(regions, {} as Bones), g = built.hulls[0];   // every shape is tied to nothing in particular ('bag'), so the build never asks where a joint is
  for (let i = 0; i < g.region.length; i++) {
    const r = g.region[i] & 7, x = g.at[i * 3], y = g.at[i * 3 + 1], z = g.at[i * 3 + 2], hem = r === 2 ? Math.round(255 * swings(x, y, z)) : 0, up = r === 2 ? Math.round((255 - hem) * stays(x, y, z)) : 0;
    g.bone.set([r === 0 ? PART.hand : r === 3 ? PART.body : PART.fore, PART.hem, PART.body, 0], i * 4); g.hold.set([255 - hem - up, hem, up, 0], i * 4);
  }
  return { built, paints };
}
