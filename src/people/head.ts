// The head: a sculpture made of clean planes, not a copy of a real face. The eyes, brows and mouth are painted on its blocks by the shader (skin.ts), so they can move without anything stretching.
// Written for a head 23 cm tall, with the eyes at y = 0, then scaled to the person.
import type { Body } from './body';
import { Curve, clamp, ball, both, egg, limb, mix, noise, smooth, stack, type Op, type P3 } from './sdf';

/** Everything about a face, −1 to 1, with 0 ordinary. */
export interface Face {
  width: number; long: number; jaw: number; square: number; chin: number; cheek: number; hollow: number; brow: number; forehead: number;
  nose: number; noseWide: number; bridge: number; tip: number;
  eye: number; apart: number; tilt: number; lid: number; lips: number; mouth: number; corners: number; ears: number; browThick: number; browArch: number; browHigh: number;
}
/** Where the live parts of the face are, in the person's own space, for the shader. */
export interface Live { eye: P3; eyeW: number; /** How far the lids open above and below the middle of the eye. */ eyeH: number; eyeL: number; iris: number; /** From the open lid up to its fold. */ fold: number; tilt: number; lid: number; mouth: P3; mouthW: number; lipU: number; lipL: number; corners: number; brow: P3; browW: number; browT: number; browArch: number; unit: number }
export interface Head { /** The middle of the left nostril, in the drawing's units, and how wide it is. */ nostril: [P3, number]; ops: Op[]; at: P3; /** The left ear lobe, in the drawing's units. */ lobe: P3; /** How many of the ops are the big forms, for a beard to grow from. */ forms: number; unit: number; live: Live; /** From the person's space into the drawing's: millimetres-ish units with the eyes at 0. */ to(x: number, y: number, z: number): P3; from(p: P3): P3; wide: number; lo: P3; hi: P3 }

export function makeHead(b: Body, f: Face): Head {
  const s = b.shape, U = b.unit, man = s.frame, old = smooth(44, 80, s.age), fat = Math.max(0, s.weight), thin = Math.max(0, -s.weight), O: P3 = [0, b.bones.tip.crown[1] - 0.115 * U, 0.012];
  // How far each trait can go. Every one shows, and none can turn into a caricature.
  const lean = clamp(Math.max(f.hollow, thin)), wide = 0.955 + 0.05 * f.width + 0.03 * fat - 0.022 * thin, tall = 0.985 + 0.045 * f.long, jw = 0.93 + 0.075 * f.jaw + 0.1 * (man - 0.5) + 0.07 * fat - 0.06 * lean, sq = f.square * 0.42 + (man - 0.5) * 0.5, X = (x: number) => x * wide, Y = (y: number) => (y < 0 ? y * tall : y);
  const chinF = 0.0028 * f.chin + 0.0018 * (man - 0.5), ch = 0.0026 * f.cheek + 0.001 * Math.max(0, f.hollow) + 0.001 * (1 - man), br = 0.0014 * f.brow + 0.0016 * (man - 0.4), o: Op[] = [];
  // The big forms: skull, then one mask from the forehead to the chin, so the chin is the end of the jaw and never a lump on it. Beards are grown from everything up to `forms`
  o.push(egg([0, 0.03, -0.013], [X(0.0735), 0.0855, 0.0935], { chain: 'head' }));
  o.push(stack([
    [Y(-0.102), X(0.0175) * (1 + 0.3 * sq), 0.0645 + chinF, 0.012, 0, 2.1], [Y(-0.092), X(0.0282) * jw * (1 + 0.16 * sq), 0.0738 + chinF, 0.02, 0, 2.1], [Y(-0.075), X(0.0398) * jw * (1 + 0.05 * sq), 0.0757 + chinF * 0.5, 0.03, 0, 2.15], [Y(-0.055), X(0.0492) * jw, 0.0772, 0.042, 0, 2.2],
    [Y(-0.034), X(0.058) * mix(1, jw, 0.45), 0.0778, 0.05, 0, 2.2], [Y(-0.012), X(0.0637) + ch * 0.5, 0.0785, 0.06, 0, 2.2], [0.014, X(0.0662), 0.0798, 0.06, 0, 2.2], [0.044, X(0.068), 0.0812 + 0.002 * f.forehead, 0.06, 0, 2.2], [0.072, X(0.0635), 0.0735 + 0.003 * f.forehead, 0.055, 0, 2.15], [0.096, X(0.045), 0.051 + 0.002 * f.forehead, 0.045, 0, 2.05],
  ], { k: 0.024, chain: 'head', round: 0.011 }));
  o.push(...both(egg([X(0.0405) * jw, Y(-0.057), 0.014], [0.0125, 0.0195 + 0.002 * sq, 0.028], { k: 0.042, turn: [28, 0, 0], chain: 'head' })));
  // Cheeks: full and soft from the cheekbone down to beside the mouth. Thin people get a narrower face, never a hollow one
  o.push(...both(egg([X(0.0365), Y(-0.0185), 0.0515 + ch], [0.0175 + ch * 0.4, 0.013 + 0.003 * fat, 0.0172], { k: 0.03, turn: [0, 0, 12], chain: 'head' })));
  o.push(...both(egg([X(0.0315), Y(-0.042), 0.0478 + 0.003 * fat - 0.002 * lean], [0.0175 + 0.005 * fat, 0.0205 + 0.005 * fat, 0.0188 + 0.006 * fat], { k: 0.03 + 0.008 * fat, chain: 'head' })));
  // The mouth sits on a gentle swell, and the colour of the lips does the rest
  const my = Y(-0.0575) - 0.0012 * man, mw = 0.0218 * (1 + 0.1 * f.mouth) * (1 + 0.07 * (man - 0.5)), full = 1.04 + 0.26 * f.lips - 0.14 * old - 0.2 * (man - 0.5), lu = 0.0048 * full, ll = 0.0063 * full;
  o.push(egg([0, my + 0.001, 0.0568], [0.0275, 0.0195, 0.0228], { k: 0.03, chain: 'head' }));
  const forms = o.length;
  // The brow is a soft roll, and the eyes sit just under it, not in a pit
  o.push(...both(limb([0.011, 0.0215, 0.0755 + br], [X(0.045), 0.0245 + 0.0015 * f.browArch, 0.058 + br * 0.5], [0.007, 0.007], { k: 0.026, chain: 'head' })));
  const big = 1 + 0.07 * f.eye, eW = 0.0193 * big, ex = Math.max(0.0325 * wide + 0.0014 * f.apart, eW + 0.0098), ez = 0.0628, front = ez + 0.0146;
  o.push(...both(egg([ex - 0.001, 0.001, 0.0935], [0.0205, 0.0125, 0.0125 + br * 0.4], { how: 'cut', k: 0.022, chain: 'head' })));
  o.push(...both(egg([ex, 0, ez], [0.0212, 0.0156, 0.0146], { k: 0.011, chain: 'head' })));
  if (old > 0.05) o.push(...both(egg([ex - 0.001, -0.0142, 0.066], [0.0125, 0.0042, 0.0064 + 0.0016 * old], { k: 0.01, chain: 'head', turn: [0, 14, 0] })));
  // The nose: small and simple. A low bridge that rises into a rounded tip
  const nl = Y(-0.034) - 0.0028 * f.nose - 0.0024 * man, np = 0.0925 + 0.001 * old + 0.0032 * f.nose + 0.0028 * man, nw = 0.9 + 0.13 * f.noseWide + 0.16 * (man - 0.5), hump = 0.002 * f.bridge, tipY = 0.0024 * f.tip;
  o.push(limb([0, 0.009, 0.0725 + br * 0.4], [0, nl + 0.003 + tipY * 0.6, np - 0.0066], [0.0054 * nw, 0.0074 * nw], { k: 0.016, bow: [0, 0, hump - 0.0006], chain: 'head' }), ball([0, nl + tipY, np - 0.0048], 0.0086 * mix(1, nw, 0.7), { k: 0.012, chain: 'head' }));
  o.push(...both(egg([0.0094 * nw, nl - 0.0014, np - 0.0138], [0.0062 * nw, 0.0056, 0.0078], { k: 0.0105, chain: 'head' })));
  // The lips
  o.push(limb([-mw * 0.6, my + lu * 0.3, 0.0738], [mw * 0.6, my + lu * 0.3, 0.0738], [lu * 0.66, lu * 0.66], { k: 0.009, bow: [0, 0.0006, 0.0058], chain: 'head' }), limb([-mw * 0.5, my - ll * 0.5, 0.0732], [mw * 0.5, my - ll * 0.5, 0.0732], [ll * 0.68, ll * 0.68], { k: 0.009, bow: [0, -0.0006, 0.006], chain: 'jaw' }));
  if (fat > 0.25) o.push(egg([0, Y(-0.094), 0.032], [0.036 * wide, 0.011 + 0.011 * fat, 0.034], { k: 0.03, chain: 'head' }));
  // Years: the jaw softens. No lines are carved into anybody
  if (old > 0.05) { o.push(...both(egg([X(0.033), Y(-0.0745), 0.0435], [0.012, 0.0125 + 0.0035 * old, 0.0165 + 0.002 * old], { k: 0.022, chain: 'head' }))); }
  // Ears
  const er = 1 + 0.16 * f.ears + 0.1 * old; o.push(...both(egg([X(0.0705), -0.006, -0.0075], [0.0062, 0.0285 * er, 0.0165 * er], { k: 0.005, turn: [-12, 24, -5], chain: 'head' })), ...both(egg([X(0.0775), -0.003, -0.0035], [0.0052, 0.0185 * er, 0.0095 * er], { how: 'cut', k: 0.003, turn: [-12, 24, -5], chain: 'head' })), ...both(ball([X(0.069), -0.0305 * er, 0.0005], 0.0055, { k: 0.006, chain: 'head' })));

  // Into the person's own space
  const inv = 1 / U, to = (x: number, y: number, z: number): P3 => [x * inv, (y - O[1]) * inv, (z - O[2]) * inv], from = (p: P3): P3 => [p[0] * U, p[1] * U + O[1], p[2] * U + O[2]], ops = o.map((q): Op => ({ ...q, k: q.k * U, f: (x, y, z) => q.f(x * inv, (y - O[1]) * inv, (z - O[2]) * inv) * U, lo: from(q.lo), hi: from(q.hi) }));
  // The neck belongs to the body: it runs from the collarbones up under the jaw
  const H = s.height, nr = mix(0.0228, 0.0278, man) * H * (1 + 0.16 * fat - 0.05 * thin), base = b.y.neck, top = O[1] - 0.05 * U, A = b.bones.at;
  ops.push(limb([0, base - 0.03, -0.026], [0, top, -0.012], new Curve([[0, nr * 1.12], [0.35, nr * 1.05], [0.65, nr], [1, nr]]), { k: 0.026, chain: 'head', flat: 0.96, across: [0, 0, 1] }), ...both(limb([0.05 * U * wide, O[1] - 0.045 * U, -0.014], [0.009, base + 0.006, nr * 0.62 - 0.023], [0.008, 0.0055], { k: 0.018, chain: 'head' })));
  if (man > 0.6) ops.push(egg([0, mix(base, top, 0.52), nr - 0.021], [0.007, 0.011, 0.0065], { k: 0.012, chain: 'head' }));
  ops.push({ ...stack(b.rows.slice(-4), { k: 0.03 }), chain: 'head' });
  const m = from([0, my, 0.083]); b.bones.mouth = m; A.jaw = from([0, -0.02, 0.0]); A.head = from([0, -0.045, -0.012]);
  const eye = from([ex, 0, front]), brow = from([0.0322 * wide, 0.0236 - 0.001 * old + 0.0022 * f.browHigh + 0.0008 * f.browArch, 0.083]);
  return { ops, at: O, forms, nostril: [[0.0052 * nw, nl - 0.0072 + tipY * 0.5, np - 0.011], 0.0026 * nw], lobe: [X(0.0735), -0.032 * er, 0.001], unit: U, to, from, wide, lo: from([-0.1, -0.115, -0.12]), hi: from([0.1, 0.125, 0.115]), live: {
    eye, eyeW: eW * U, eyeH: 0.0074 * big * (1 - 0.06 * man) * U, eyeL: 0.0069 * big * U, iris: 0.0089 * (1 + 0.03 * f.eye) * U, fold: (0.0037 - 0.0011 * clamp(f.lid) - 0.0008 * man) * U, tilt: 0.07 * f.tilt + 0.045 - 0.03 * old, lid: 0.16 * f.lid + 0.3 * old,
    mouth: m, mouthW: mw * U, lipU: lu * U, lipL: ll * U, corners: (0.0007 * f.corners - 0.0002 * old) * U, brow, browW: 0.0198 * U, browT: 0.0033 * U * (1 + 0.32 * f.browThick + 0.25 * (man - 0.5)), browArch: 0.0026 * (1 + 0.6 * f.browArch) * U, unit: U } };
}
export { noise };
