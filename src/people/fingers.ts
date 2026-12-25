// Hands that can do things. Everyone is sculpted with a second pair, its fingers apart and every one of them jointed. It takes over the moment somebody acts,
// starting from the same easy curl as the resting hand, so nobody sees it happen.
import { palm, type Body } from './body';
import type { Bones } from './bones';
import { add3, flip, limb, mirror, mix, type Chain, type Op, type P3 } from './sdf';

/** Along the hand: how far across the knuckle is, how long the finger, how thick, and how far it's splayed (radians). Index first. */
const FINGERS = [[0.74, 0.95, 1, 0.16], [0.26, 1.02, 1.03, 0.045], [-0.23, 0.97, 0.99, -0.065], [-0.69, 0.84, 0.87, -0.19]] as const;
const KNUCKLE = 0.47;
/** Where each finger bends: knuckle, middle joint and tip. Index, middle, ring, little, thumb. */
export type Joints = [P3, P3, P3][];
function lefts(b: Body): Joints {
  const { pt, side } = palm(b), w = b.shape.height * mix(0.0225, 0.0262, b.shape.frame) * (1 + 0.1 * Math.max(0, b.shape.weight)), L = Math.hypot(...add3(b.bones.tip.handL, b.bones.at.handL, -1));
  const four = FINGERS.map(([x, l, , a]): [P3, P3, P3] => { const out = (t: number) => x * 0.95 + (Math.tan(a) * (t - KNUCKLE) * L) / w; return [pt(KNUCKLE, x * 0.95, side * 0.02), pt(mix(KNUCKLE, l, 0.52), out(mix(KNUCKLE, l, 0.52)), side * 0.05), pt(l, out(l), side * 0.16)]; });
  return [...four, [pt(0.13, 0.6, side * 0.2), pt(0.37, 1.32, side * 0.42), pt(0.62, 1.5, side * 0.55)]];
}
export function joints(b: Body): NonNullable<Bones['fingers']> { const L = lefts(b); return { L, R: L.map((f) => f.map(flip) as [P3, P3, P3]) }; }
/** The hand itself, left or right. more makes gloves. */
export function livingHand(b: Body, right: boolean, more = 0): Op[] {
  const A = b.bones.at, { pt, u, inn, w, side } = palm(b), R = w * 0.262 + more, J = lefts(b), o: Op[] = [], c = (n: number) => `f${n + 1}L` as Chain;
  FINGERS.forEach(([x, , r], i) => { const [k, m, t] = J[i]; o.push(limb(pt(0.08, x * 0.52, 0), k, [w * 0.33 + more, R * 1.12], { k: 0.012, chain: 'palmL' }), limb(k, m, [R * 1.07, R * 0.97 * r], { k: 0.0025, chain: c(i) }), limb(m, t, [R * 0.97 * r, R * 0.8 * r], { k: 0.0015, chain: c(i) })); });
  const [t0, t1, t2] = J[4]; o.push(limb(t0, t1, [w * 0.42 + more, w * 0.32 + more], { k: 0.012, chain: c(4) }), limb(t1, t2, [w * 0.31 + more, w * 0.25 + more], { k: 0.003, chain: c(4) }), limb(add3(A.handL, u, -0.05), pt(0.1, 0, 0), [b.fore.at(0.72) * 0.96 + more, w * 0.62 + more], { k: 0.015, chain: 'palmL', flat: 0.8, across: inn })); void side;
  return right ? o.map(mirror) : o;
}

/** What a hand is doing: how far index, middle, ring and little finger are curled (0 straight, 1 a fist), how far they're spread (0 together, 1 wide), how far the thumb lies across the palm, and how bent it is. */
export type Shape7 = readonly [number, number, number, number, number, number, number];
export const SHAPES = {
  easy: [0.17, 0.22, 0.27, 0.32, 0.2, 0.12, 0.12], flat: [0.0, 0.0, 0.0, 0.02, 0.05, 0.1, 0], open: [0.04, 0.08, 0.13, 0.2, 0.85, -0.1, 0], soft: [0.12, 0.2, 0.3, 0.38, 0.45, 0.05, 0.05], fist: [0.98, 1, 1, 1, 0, 0.95, 0.75], point: [0.0, 0.9, 1, 1, 0, 0.9, 0.7], two: [0, 0, 1, 1, 0.8, 0.95, 0.8], three: [0, 0, 0.03, 1, 0.7, 1, 0.85],
  pinch: [0.6, 0.6, 0.62, 0.66, 0.15, 0.72, 0.3], pen: [0.5, 0.55, 0.7, 0.8, 0.1, 0.62, 0.3], hook: [0.72, 0.74, 0.76, 0.78, 0.05, 0.35, 0.35], grip: [0.66, 0.7, 0.74, 0.78, 0.05, 0.75, 0.4], cup: [0.44, 0.46, 0.48, 0.5, 0.15, 0.5, 0.12], plate: [0.02, 0.01, 0.02, 0.04, 0.15, 0.6, 0.05], under: [0.3, 0.32, 0.34, 0.36, 0.2, 0.3, 0.1],
  rod: [0.74, 0.82, 0.86, 0.9, 0.05, 0.5, 0.3],
} satisfies Record<string, Shape7>;
export type HandShape = keyof typeof SHAPES;
