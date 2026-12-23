// A body from measurements, not from one master figure: every length and thickness is worked out for this person, and clothes are then cut around it.
import type { Bones } from './bones';
import { add3, both, brick, Curve, egg, flip, lerp3, limb, mix, smooth, stack, type Op, type P3 } from './sdf';

/** Everything about a build. Most run −1 to 1, with 0 ordinary. */
export interface Shape {
  /** Metres, barefoot. */ height: number;
  /** 0 is a woman's frame, 1 a man's, and anything between is fine. */ frame: number;
  /** −1 gaunt, 0 ordinary, 1 heavy, 1.6 enormous. */ weight: number;
  /** Where weight goes first. */ belly: number; muscle: number; bust: number; shoulders: number; hips: number; legs: number; neck: number; head: number;
  /** Years. Softens, thins and settles things. */ age: number; /** Heel height in metres: lifts everything. */ heel: number;
}
export interface Body {
  shape: Shape; bones: Bones; /** Head height in metres, and one head unit: 1 for a head 23 cm tall. */ head: number; unit: number;
  /** The trunk's outline: [y, half width, front, back, middle z]. Clothes start from this. */ trunk: Curve; rows: number[][];
  arm: Curve; fore: Curve; thigh: Curve; shin: Curve; /** Heights of the landmarks. */ y: { crotch: number; hip: number; waist: number; chest: number; armpit: number; shoulder: number; neck: number; knee: number; ankle: number };
  lift: number;
}
export function makeBody(s: Shape): Body {
  const H = s.height, f = s.frame, W = s.weight, fat = Math.max(0, W), thin = Math.max(0, -W), old = smooth(55, 85, s.age), m = (a: number, b: number) => mix(a, b, f), lift = s.heel;
  const head = (0.222 + 0.05 * (H - 1.7) * 0.4 + 0.006 * f) * (1 + 0.045 * s.head), leg = 0.512 + 0.018 * s.legs, up = (v: number) => (v < leg ? v : v) * H + lift;
  const neckY = H - head - H * (0.03 + 0.008 * s.neck) + 0.004, hipY = leg * H, k = (v: number) => hipY + (neckY - hipY) * v;   // 0 at the hip joint, 1 where the neck starts
  const y = { crotch: hipY - 0.036 * H + lift, hip: hipY + lift, waist: k(0.34) + lift, chest: k(0.69) + lift, armpit: k(0.8) + lift, shoulder: k(0.93) + lift, neck: neckY + lift, knee: 0.5 * hipY + 0.018 * H + lift, ankle: 0.043 * H + lift };
  // Half widths and depths, as parts of the height
  const hips = 1 + 0.075 * s.hips, sh = 1 + 0.085 * s.shoulders, mus = s.muscle, b = s.belly, w = (a: number, c: number, more: number) => (m(a, c) + more) * H, soft = fat * 0.011;
  const rows: number[][] = [
    [y.crotch - 0.012, w(0.074, 0.074, 0.02 * fat - 0.007 * thin) * hips, w(0.036, 0.04, 0.02 * fat), w(0.05, 0.046, 0.018 * fat), -0.004],
    [y.crotch + 0.012, w(0.088, 0.086, 0.023 * fat - 0.007 * thin) * hips, w(0.046, 0.05, 0.026 * fat * (0.6 + b)), w(0.062, 0.056, 0.02 * fat - 0.006 * thin), -0.006],
    [y.hip + 0.012, w(0.1, 0.094, 0.026 * fat - 0.007 * thin) * hips, w(0.05, 0.054, 0.036 * fat * (0.5 + b) + 0.006 * b), w(0.064, 0.058, 0.02 * fat - 0.008 * thin), -0.006],
    [k(0.17) + lift, w(0.092, 0.09, 0.034 * fat - 0.007 * thin) * mix(1, hips, 0.7), w(0.05, 0.057, 0.05 * fat * (0.5 + b) + 0.012 * b), w(0.052, 0.05, 0.016 * fat - 0.006 * thin), -0.003],
    [y.waist, w(0.071, 0.084, 0.041 * fat - 0.006 * thin), w(0.045, 0.057, 0.056 * fat * (0.45 + b) + 0.013 * b), w(0.042, 0.047, 0.016 * fat - 0.004 * thin), 0],
    [k(0.52) + lift, w(0.076, 0.09, 0.031 * fat - 0.005 * thin), w(0.05, 0.061, 0.032 * fat * (0.6 + b * 0.8)), w(0.048, 0.054, 0.016 * fat - 0.004 * thin), 0],
    [y.chest, w(0.08, 0.095, 0.018 * fat + 0.007 * mus - 0.005 * thin) * mix(1, sh, 0.6), w(0.054, 0.066, 0.014 * fat + 0.006 * mus), w(0.055, 0.06, 0.014 * fat + 0.004 * mus - 0.004 * thin), -0.002, 2.25],
    [y.armpit, w(0.077, 0.093, 0.013 * fat + 0.008 * mus - 0.004 * thin) * sh, w(0.046, 0.058, 0.01 * fat + 0.004 * mus), w(0.054, 0.059, 0.012 * fat), -0.005, 2.3],
    [y.shoulder - 0.012, w(0.066, 0.077, 0.007 * fat) * sh, w(0.03, 0.036, 0.004 * fat), w(0.043, 0.047, 0.01 * fat), -0.01, 2.1],
    [k(0.985) + lift, w(0.04, 0.047, 0.006 * fat), w(0.024, 0.029, 0.003 * fat), w(0.034, 0.038, 0.007 * fat), -0.012],
    [y.neck + 0.03, w(0.017, 0.021, 0.003 * fat), w(0.014, 0.018, 0.002 * fat), w(0.018, 0.021, 0.002 * fat), -0.018],
  ];
  const X = w(0.087, 0.098, 0.006 * fat) * sh, S: P3 = [X, y.shoulder - 0.021 * H * m(0.9, 1), -0.012], out = (36 * Math.PI) / 180, uL = 0.17 * H, fL = 0.142 * H * m(0.97, 1.01), hL = 0.1 * H * m(0.97, 1.03), dir: P3 = [Math.sin(out), -Math.cos(out), 0.02], E = add3(S, dir, uL), d2: P3 = [Math.sin(out * 0.93), -Math.cos(out * 0.93) * 0.985, 0.17], K = add3(E, d2, fL), T = add3(K, d2, hL), N = add3(K, d2, hL * 0.46);
  const tx = w(0.049, 0.05, 0.007 * fat) * mix(1, hips, 0.5), ankle = tx * 0.92 + 0.008, an: P3 = [ankle + 0.055, y.ankle, -0.012], kn: P3 = [tx * 0.98 + 0.03, y.knee, 0.004], th: P3 = [tx, y.hip, 0], toe: P3 = [an[0] + 0.012, 0.018 + lift * 0.12, an[2] + 0.085 * H * 0.78], tip: P3 = [an[0] + 0.02, 0.014, an[2] + 0.115 * H];
  const hd: P3 = [0, y.neck + (H + lift - head - y.neck) + head * 0.27, -0.004 + 0.004 * 1];
  const at = { hips: [0, y.hip + 0.03 * H, -0.004], belly: [0, k(0.27) + lift, -0.006], chest: [0, k(0.55) + lift, -0.01], neck: [0, y.neck - 0.01, -0.016], head: hd, jaw: [0, hd[1] + 0.012, 0.01], clavL: [0.02, y.shoulder - 0.012, 0.004], armL: S, foreL: E, handL: K, fingL: N, clavR: [-0.02, y.shoulder - 0.012, 0.004], armR: flip(S), foreR: flip(E), handR: flip(K), fingR: flip(N), thighL: th, shinL: kn, footL: an, toesL: toe, thighR: flip(th), shinR: flip(kn), footR: flip(an), toesR: flip(toe), bag: [-0.7, 0.5 * H + lift, 0] } as Bones['at'];
  const r = (a: number, c: number, more = 0) => (m(a, c) + more) * H, g = 0.0045 * mus, q = 0.007 * fat - 0.0025 * thin - 0.002 * old;
  return {
    shape: s, head, unit: head / 0.23, lift, y, rows, trunk: new Curve(rows.map((v) => v.slice(0, 5)), 96), bones: { at, tip: { handL: T, handR: flip(T), crown: [0, H + lift, 0], toeL: tip, toeR: flip(tip) }, mouth: [0, 0, 0], height: H, ankle },
    arm: new Curve([[0, r(0.0248, 0.0305, g + q)], [0.25, r(0.023, 0.0285, g * 1.2 + q * 1.2)], [0.55, r(0.0212, 0.0255, g * 1.3 + q * 1.1)], [0.88, r(0.0176, 0.0212, q * 0.7)], [1, r(0.0173, 0.0208, q * 0.6)]]),
    fore: new Curve([[0, r(0.0173, 0.0208, q * 0.6)], [0.22, r(0.0185, 0.0228, g + q * 0.7)], [0.6, r(0.0155, 0.019, q * 0.5)], [1, r(0.0125, 0.0152, q * 0.25)]]),
    thigh: new Curve([[0, r(0.052, 0.0505, g + q * 1.7)], [0.3, r(0.0485, 0.047, g + q * 1.6)], [0.7, r(0.036, 0.0365, g * 0.7 + q)], [1, r(0.029, 0.031, q * 0.7)]]),
    shin: new Curve([[0, r(0.029, 0.031, q * 0.7)], [0.12, r(0.0285, 0.0305, q * 0.7)], [0.3, r(0.031, 0.033, g + q * 0.8)], [0.62, r(0.0235, 0.0255, q * 0.5)], [0.92, r(0.0175, 0.0195, q * 0.3)], [1, r(0.0185, 0.0205, q * 0.3)]]),
  };
}

/** Bare skin below the neck. Clothes always cover most of it; this is what shows at a neckline, a sleeve or a hem. */
export function skin(b: Body): Op[] {
  const A = b.bones.at, H = b.shape.height, o: Op[] = [stack(b.rows)]; const s = b.shape;
  const trap = both(limb([0.012, b.y.neck + 0.012, -0.02], add3(A.armL, [-0.012, 0.012 * H, -0.006]), [0.018 * H, 0.013 * H], { k: 0.05 })); o.push(...trap);
  o.push(...both({ ...limb(A.armL, A.foreL, b.arm, { k: 0.045, chain: 'armL' }) }), ...both(limb(A.foreL, A.handL, b.fore, { k: 0.015, chain: 'armL', flat: 0.86, across: [0, 0, 1] })));
  if (s.bust > 0) o.push(...both(egg(bust(b), bustSize(b), { k: 0.03 + 0.01 * s.bust, turn: [8, 14, 0] })));
  if (s.muscle > 0.25) o.push(...both(egg([0.048 * H * (0.9 + 0.1 * s.frame), b.y.chest + 0.012 * H, 0.043 * H], [0.045 * H, 0.03 * H, 0.02 * H], { k: 0.04 })));
  o.push(...legs(b), ...foot(b)); return o;
}
export const bust = (b: Body): P3 => { const H = b.shape.height, t = b.trunk.at(b.y.chest, 1); return [0.041 * H * (1 + 0.1 * Math.max(0, b.shape.weight)), b.y.chest - 0.004 * H - 0.014 * H * smooth(50, 80, b.shape.age), t - 0.017 * H + 0.006 * H * b.shape.bust]; };
export const bustSize = (b: Body): P3 => { const H = b.shape.height, v = 0.55 + 0.45 * b.shape.bust; return [0.037 * H * v, 0.036 * H * v, 0.03 * H * v]; };
export function legs(b: Body, more: (t: number) => number = () => 0, chainOnly?: 'L'): Op[] {
  const A = b.bones.at, grow = (c: Curve, a: number, z: number) => new Curve(Array.from({ length: 13 }, (_, i) => [i / 12, c.at(i / 12) + more(a + (z - a) * (i / 12))]));
  const one = [limb(A.thighL, A.shinL, grow(b.thigh, 0, 0.5), { k: 0.02, chain: 'legL', bow: [0.003, 0, 0.006] }), limb(A.shinL, A.footL, grow(b.shin, 0.5, 1), { k: 0.012, chain: 'legL', bow: [0, 0, -0.012] })];
  return chainOnly ? one : one.flatMap((o) => apart(o, b.y.crotch));
}
/** Both legs, which join the hips but never each other. */
export const apart = (o: Op, crotch: number): Op[] => both({ ...o, f: (x, y, z) => { const d = o.f(x, y, z); return y < crotch - 0.01 ? Math.max(d, Math.min(0.0042, (crotch - 0.01 - y) * 0.4) - x) : d; }, soft: (x, y, z) => { void z; return o.k * Math.max(smooth(crotch - 0.07, crotch + 0.01, y), smooth(0.02, 0.045, x)); } });
/** A bare foot: what shows inside a low shoe. */
export function foot(b: Body, more = 0): Op[] { const A = b.bones.at, a = A.footL, t = A.toesL, w = 0.0225 * b.shape.height * mix(0.86, 1.02, b.shape.frame) * 0.8 + more; return both(limb([a[0], a[1] - 0.012, a[2] - 0.012], [t[0], t[1] + w * 0.35, t[2]], [w * 0.98, w * 0.86], { k: 0.012, chain: 'footL', bow: [0, 0.006, 0] })).concat(both(limb([a[0], a[1] + 0.03, a[2]], [a[0], a[1] - 0.012, a[2] - 0.022], [b.shin.at(1) + more, w * 0.9], { k: 0.014, chain: 'footL' }))); }

/** Where a hand is, for anything that goes on or in it: pt(down the hand, towards the thumb, out of the palm). */
export function palm(b: Body) {
  const A = b.bones.at, T = b.bones.tip.handL, d = add3(T, A.handL, -1), L = Math.hypot(...d), u = d.map((v) => v / L) as P3, w = b.shape.height * mix(0.0225, 0.0262, b.shape.frame) * (1 + 0.1 * Math.max(0, b.shape.weight)), fwd: P3 = [0.05, 0.16, 1], fl = Math.hypot(...fwd), v0 = fwd.map((v) => v / fl) as P3, dot = v0[0] * u[0] + v0[1] * u[1] + v0[2] * u[2], v = v0.map((q, i) => q - u[i] * dot) as P3, vl = Math.hypot(...v), a = v.map((q) => q / vl) as P3, inn: P3 = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]];   // u down the hand, a towards the thumb, inn into the palm
  const pt = (along: number, across: number, deep: number): P3 => [0, 1, 2].map((i) => A.handL[i] + u[i] * along * L + a[i] * across * w + inn[i] * deep * w) as P3, side = inn[0] < 0 ? 1 : -1; return { pt, u, a, inn, w, L, side };
}
/** A hand, slightly curled, thumb forward. more makes gloves. */
export function hand(b: Body, more = 0): Op[] {
  const A = b.bones.at, { pt, u, inn, w, side } = palm(b), o: Op[] = [], R = w * 0.31 + more;
  for (const [x, l, r] of [[0.78, 0.94, 1], [0.27, 1, 1.03], [-0.25, 0.96, 1], [-0.72, 0.83, 0.88]] as const) { const k = pt(0.47, x * 0.92, 0), m = pt(mix(0.47, l, 0.5), x * 0.98, side * 0.09), t = pt(l, x * 0.94, side * 0.34); o.push(limb(pt(0.08, x * 0.52, 0), k, [w * 0.33 + more, R * 1.02], { k: 0.012, chain: 'handL' }), limb(k, m, [R, R * 0.92 * r], { k: 0.003, chain: 'handL' }), limb(m, t, [R * 0.92 * r, R * 0.76 * r], { k: 0.002, chain: 'handL' })); }
  const t0 = pt(0.12, 0.62, side * 0.18), t1 = pt(0.36, 1.32, side * 0.42), t2 = pt(0.6, 1.42, side * 0.62); o.push(limb(t0, t1, [w * 0.42 + more, w * 0.34 + more], { k: 0.012, chain: 'handL' }), limb(t1, t2, [w * 0.33 + more, w * 0.27 + more], { k: 0.003, chain: 'handL' }), limb(add3(A.handL, u, -0.05), pt(0.1, 0, 0), [b.fore.at(0.72) * 0.96 + more, w * 0.62 + more], { k: 0.015, chain: 'handL', flat: 0.8, across: inn }));
  return o.flatMap(both);
}
export { add3, brick, lerp3 };
