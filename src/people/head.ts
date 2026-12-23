// The head: a sculpture made of clean planes, not a copy of a real face. The eyes, brows and mouth are painted on its blocks by the shader (skin.ts), so they can move without anything stretching.
// Written for a head 23 cm tall, with the eyes at y = 0, then scaled to the person.
import type { Body } from './body';
import { clamp, ball, both, egg, limb, mix, noise, smooth, stack, type Op, type P3 } from './sdf';

/** Everything about a face, −1 to 1, with 0 ordinary. */
export interface Face {
  width: number; long: number; jaw: number; square: number; chin: number; cheek: number; hollow: number; brow: number; forehead: number;
  nose: number; noseWide: number; bridge: number; tip: number;
  eye: number; apart: number; tilt: number; lid: number; lips: number; mouth: number; corners: number; ears: number; browThick: number; browArch: number; browHigh: number;
}
/** Where the live parts of the face are, in the person's own space, for the shader. */
export interface Live { eye: P3; eyeW: number; eyeH: number; tilt: number; lid: number; mouth: P3; mouthW: number; lipU: number; lipL: number; corners: number; brow: P3; browW: number; browT: number; browArch: number; unit: number }
export interface Head { ops: Op[]; at: P3; /** The left ear lobe, in the drawing's units. */ lobe: P3; unit: number; live: Live; /** From the person's space into the drawing's: millimetres-ish units with the eyes at 0. */ to(x: number, y: number, z: number): P3; from(p: P3): P3; wide: number; lo: P3; hi: P3 }

export function makeHead(b: Body, f: Face): Head {
  const s = b.shape, U = b.unit, man = s.frame, old = smooth(48, 84, s.age), fat = Math.max(0, s.weight), thin = Math.max(0, -s.weight), O: P3 = [0, b.bones.tip.crown[1] - 0.115 * U, 0.012];
  const wide = 0.965 + 0.06 * f.width + 0.035 * fat, tall = 1 + 0.045 * f.long, jw = 0.95 + 0.085 * f.jaw + 0.13 * (man - 0.5) + 0.06 * fat - 0.03 * thin, sq = f.square * 0.5 + (man - 0.5) * 0.7, X = (x: number) => x * wide, Y = (y: number) => (y < 0 ? y * tall : y);
  const chinF = 0.005 * f.chin + 0.003 * (man - 0.5), ch = 0.0045 * f.cheek + 0.002 * (1 - man), br = 0.0035 * f.brow + 0.0035 * (man - 0.4), o: Op[] = [];
  // The big forms: skull, the mask of the face, the corners of the jaw
  o.push(egg([0, 0.03, -0.013], [X(0.0735), 0.0855, 0.0935], { chain: 'head' }));
  o.push(stack([
    [Y(-0.114 + 0.004 * (1 - man)), X(0.019) * jw * (1 + 0.25 * sq), 0.071 + chinF, 0.012, 0, 2.3], [Y(-0.103), X(0.0325) * jw * (1 + 0.16 * sq), 0.0795 + chinF, 0.02, 0, 2.5], [Y(-0.083), X(0.0455) * jw, 0.0785 + chinF * 0.4, 0.03, 0, 2.6], [Y(-0.062), X(0.0535) * jw, 0.0795, 0.042, 0, 2.6],
    [Y(-0.036), X(0.059) * mix(1, jw, 0.45) - 0.0035 * f.hollow, 0.078, 0.05, 0, 2.55], [Y(-0.012), X(0.0645) + ch * 0.5, 0.0785, 0.06, 0, 2.45], [0.014, X(0.0665), 0.0805, 0.06, 0, 2.4], [0.044, X(0.068), 0.082 + 0.002 * f.forehead, 0.06, 0, 2.3], [0.072, X(0.0635), 0.0735 + 0.003 * f.forehead, 0.055, 0, 2.2], [0.096, X(0.045), 0.051 + 0.002 * f.forehead, 0.045, 0, 2.05],
  ], { k: 0.022, chain: 'head', round: 0.006 }));
  o.push(...both(egg([X(0.046) * jw, Y(-0.067), 0.012], [0.0135, 0.02 + 0.003 * sq, 0.026], { k: 0.024, turn: [28, 0, 0], chain: 'head' })));
  // Cheekbones, the brow, and the hollows the eyes sit in
  o.push(...both(egg([X(0.0395), Y(-0.0175), 0.0525 + ch], [0.0165 + ch * 0.5, 0.0115 + 0.003 * fat, 0.0165], { k: 0.03, turn: [0, 0, 10], chain: 'head' })));
  if (fat > 0.1) o.push(...both(egg([X(0.036), Y(-0.045), 0.052], [0.02 + 0.008 * fat, 0.022 + 0.006 * fat, 0.022 + 0.005 * fat], { k: 0.025, chain: 'head' })));
  o.push(...both(limb([0.009, 0.0205, 0.0785 + br], [X(0.047), 0.0245 + 0.002 * f.browArch, 0.0585 + br * 0.6], [0.0088, 0.0082], { k: 0.014, chain: 'head' })));
  const ex = 0.0315 * wide + 0.0022 * f.apart, eW = 0.0178 * (1 + 0.09 * f.eye), eH = (0.0088 - 0.0009 * man) * (1 + 0.17 * f.eye) * (1 - 0.14 * old), ez = 0.0655;
  o.push(...both(egg([ex, 0.0005, 0.0945], [0.0205, 0.0138, 0.0185 + br * 0.5], { how: 'cut', k: 0.013, chain: 'head' })));
  o.push(...both(egg([ex, -0.0004, ez - 0.0005], [0.0182, 0.0148, 0.0148], { k: 0.004, chain: 'head' })));
  if (old > 0.05) o.push(...both(egg([ex, -0.0135, 0.0705], [0.0125, 0.0042, 0.0055 + 0.002 * old], { k: 0.005, chain: 'head', turn: [0, 14, 0] })));
  // The nose: one clean wedge
  const nl = Y(-0.0345) - 0.0036 * f.nose - 0.0015 * man, np = 0.096 + 0.0042 * f.nose + 0.003 * man, nw = 0.94 + 0.17 * f.noseWide + 0.14 * (man - 0.5), hump = 0.0035 * f.bridge, tipY = 0.0035 * f.tip;
  o.push(limb([0, 0.0135, 0.0785 + br * 0.4], [0, nl + tipY * 0.6, np - 0.004], [0.0062 * nw, 0.0088 * nw], { k: 0.01, bow: [0, 0, 0.0008 + hump], chain: 'head' }), ball([0, nl - 0.0015 + tipY, np - 0.0012], 0.0088 * mix(1, nw, 0.6), { k: 0.007, chain: 'head' }));
  o.push(...both(limb([0.006, -0.002, 0.0735], [0.0108 * nw, nl - 0.003, 0.0805], [0.006, 0.0085], { k: 0.012, chain: 'head' })), ...both(egg([0.0118 * nw, nl - 0.0052, np - 0.0128], [0.0066 * nw, 0.0068, 0.0098], { k: 0.0055, chain: 'head' })));
  o.push(...both(ball([0.0056 * nw, nl - 0.0112 + tipY * 0.5, np - 0.0085], 0.0037, { how: 'cut', k: 0.003, chain: 'head' })));
  // Mouth and chin
  const my = Y(-0.0665) - 0.0005, mw = 0.0225 * (1 + 0.14 * f.mouth) * (1 + 0.05 * (man - 0.5)), full = 1.06 + 0.36 * f.lips - 0.32 * old - 0.3 * (man - 0.5), lu = 0.0048 * full, ll = 0.0062 * full;
  o.push(egg([0, my + 0.001, 0.058], [0.03, 0.0205, 0.0245], { k: 0.016, chain: 'head' }));
  o.push(limb([-mw * 0.62, my + lu * 0.35, 0.0762], [mw * 0.62, my + lu * 0.35, 0.0762], [lu * 0.72, lu * 0.72], { k: 0.005, bow: [0, 0.0007, 0.0072], chain: 'head' }), limb([-mw * 0.52, my - ll * 0.5, 0.0752], [mw * 0.52, my - ll * 0.5, 0.0752], [ll * 0.72, ll * 0.72], { k: 0.005, bow: [0, -0.0007, 0.0072], chain: 'jaw' }));
  o.push(egg([0, my - ll - 0.0052, 0.0885], [0.016, 0.0042, 0.006], { how: 'cut', k: 0.008, chain: 'head' }));
  o.push(egg([0, Y(-0.1005), 0.0655 + chinF], [0.0185 * (1 + 0.22 * sq), 0.0135, 0.0165], { k: 0.015, chain: 'jaw' }));
  if (fat > 0.25) o.push(egg([0, Y(-0.108), 0.032], [0.036 * wide, 0.012 + 0.012 * fat, 0.034], { k: 0.025, chain: 'head' }));
  // Years
  if (old > 0.05) { o.push(...both(limb([0.0165, nl - 0.002, 0.0865], [mw + 0.006, my - 0.003, 0.0735], [0.0008 + 0.0009 * old, 0.0006], { how: 'cut', k: 0.009, chain: 'head' }))); o.push(...both(egg([X(0.0365), Y(-0.09), 0.043], [0.011, 0.011 + 0.003 * old, 0.016], { k: 0.016, chain: 'head' }))); }
  const gone = clamp(Math.max(f.hollow, thin) * 0.8); if (gone > 0.1) o.push(...both(egg([X(0.0595), Y(-0.043), 0.0575], [0.004 + 0.0045 * gone, 0.015, 0.015], { how: 'cut', k: 0.014 + 0.008 * gone, chain: 'head' })));
  // Ears
  const er = 1 + 0.16 * f.ears + 0.1 * old; o.push(...both(egg([X(0.0705), -0.006, -0.0075], [0.0062, 0.0285 * er, 0.0165 * er], { k: 0.005, turn: [-12, 24, -5], chain: 'head' })), ...both(egg([X(0.0775), -0.003, -0.0035], [0.0052, 0.0185 * er, 0.0095 * er], { how: 'cut', k: 0.003, turn: [-12, 24, -5], chain: 'head' })), ...both(ball([X(0.069), -0.0305 * er, 0.0005], 0.0055, { k: 0.006, chain: 'head' })));

  // Into the person's own space
  const inv = 1 / U, to = (x: number, y: number, z: number): P3 => [x * inv, (y - O[1]) * inv, (z - O[2]) * inv], from = (p: P3): P3 => [p[0] * U, p[1] * U + O[1], p[2] * U + O[2]], ops = o.map((q): Op => ({ ...q, k: q.k * U, f: (x, y, z) => q.f(x * inv, (y - O[1]) * inv, (z - O[2]) * inv) * U, lo: from(q.lo), hi: from(q.hi) }));
  // The neck belongs to the body: it runs from the collarbones up under the jaw
  const H = s.height, nr = mix(0.0228, 0.0278, man) * H * (1 + 0.16 * fat - 0.05 * thin), base = b.y.neck, top = O[1] - 0.05 * U, A = b.bones.at;
  ops.push(limb([0, base - 0.03, -0.026], [0, top, -0.012], [nr * 1.12, nr], { k: 0.022, chain: 'head', flat: 0.96, across: [0, 0, 1] }), ...both(limb([0.05 * U * wide, O[1] - 0.045 * U, -0.014], [0.009, base + 0.002, nr * 0.62 - 0.018], [0.008, 0.006], { k: 0.018, chain: 'head' })));
  if (man > 0.6) ops.push(egg([0, mix(base, top, 0.52), nr - 0.021], [0.007, 0.011, 0.0065], { k: 0.012, chain: 'head' }));
  ops.push({ ...stack(b.rows.slice(-4), { k: 0.03 }), chain: 'head' });
  const m = from([0, my, 0.083]); b.bones.mouth = m; A.jaw = from([0, -0.02, 0.0]); A.head = from([0, -0.045, -0.012]);
  const eye = from([ex, 0, ez + 0.013]), brow = from([0.0335 * wide, 0.0225 + 0.0032 * f.browHigh + 0.001 * f.browArch, 0.085]);
  return { ops, at: O, lobe: [X(0.0735), -0.032 * er, 0.001], unit: U, to, from, wide, lo: from([-0.1, -0.115, -0.12]), hi: from([0.1, 0.125, 0.115]), live: { eye, eyeW: eW * U, eyeH: eH * U, tilt: 0.11 * f.tilt + 0.05, lid: 0.18 * f.lid + 0.16 * old, mouth: m, mouthW: mw * U, lipU: lu * U, lipL: ll * U, corners: 0.0016 * f.corners * U - 0.0009 * old * U, brow, browW: 0.0205 * U, browT: 0.0026 * U * (1 + 0.42 * f.browThick + 0.25 * (man - 0.5)), browArch: 0.0032 * (1 + 0.8 * f.browArch) * U, unit: U } };
}
export { noise };
