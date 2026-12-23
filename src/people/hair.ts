// Hair as sculpture: a cap on the skull with a proper hairline, and whatever hangs, stands or is pinned to it. Written in the head's own units (see head.ts).
import { ball, both, clamp, egg, limb, melt, mix, noise, shape, smooth, stack, Curve, type F, type Layer, type Op, type P3 } from './sdf';
import type { Head } from './head';
import type { Body } from './body';

/** The parts a hairstyle is made of. All lengths are for a head 23 cm tall. */
export interface Cut {
  /** Thickness on top, at the sides and behind. */ cap?: [top: number, side: number, back: number];
  /** The hairline: ordinary, softer and lower, receding, or only a ring round the back. */ line?: 'crisp' | 'soft' | 'receding' | 'ring';
  /** Which way strands run. */ flow?: 'down' | 'back' | 'side';
  /** A mass above the forehead: [height, forward, sideways]. */ quiff?: [number, number, number];
  /** Hair over the forehead, down to here (0 is the eyes). side: swept to one side. */ fringe?: { to: number; side?: number; thick?: number };
  /** Falls round the face to this height. open: half width of the gap for the face. wide, flick: how full it is, and how it turns at the ends. */ curtain?: { to: number; open: number; wide?: number; flick?: number; shoulder?: boolean; back?: boolean };
  /** Longer locks that lie over the front of the shoulders. */ locks?: number;
  /** Pinned up: balls of hair at these places. */ buns?: [P3, P3][];
  /** Tied: starts here, hangs this long. */ tail?: { at: P3; long: number; thick: number; plait?: boolean };
  /** A flat-topped block standing this tall. */ block?: number;
  /** 0 straight, 0.5 waves, 1 tight curls, 2 an afro's edge. */ curl?: number; part?: number; /** Two side heights shaved close. */ shaved?: 'sides' | 'left';
}
export const CUTS: Record<string, Cut> = {
  buzz: { cap: [0.0062, 0.0052, 0.0052], line: 'crisp', flow: 'down' }, crop: { cap: [0.014, 0.005, 0.006], line: 'crisp', flow: 'side', quiff: [0.008, 0.004, 0.006] }, 'french crop': { cap: [0.013, 0.004, 0.005], line: 'crisp', flow: 'side', fringe: { to: 0.05, thick: 0.009 } },
  'side part': { cap: [0.017, 0.0065, 0.008], line: 'crisp', flow: 'side', quiff: [0.012, 0.006, 0.014], part: 0.032 }, 'slicked back': { cap: [0.0125, 0.0065, 0.011], line: 'crisp', flow: 'back', quiff: [0.007, 0, 0] }, quiff: { cap: [0.018, 0.0045, 0.007], line: 'crisp', flow: 'back', quiff: [0.03, 0.013, 0.004] }, pompadour: { cap: [0.022, 0.007, 0.01], line: 'crisp', flow: 'back', quiff: [0.043, 0.012, 0] },
  receding: { cap: [0.007, 0.0065, 0.008], line: 'receding', flow: 'back' }, ring: { cap: [0.003, 0.01, 0.011], line: 'ring', flow: 'down' }, 'long back': { cap: [0.013, 0.012, 0.016], line: 'crisp', flow: 'back', quiff: [0.008, 0, 0], curtain: { to: -0.115, open: 0.085, wide: -0.006, back: true } },
  curls: { cap: [0.025, 0.014, 0.018], line: 'soft', curl: 1, quiff: [0.012, 0.006, 0] }, afro: { cap: [0.062, 0.052, 0.055], line: 'soft', curl: 2 }, 'high top': { cap: [0.007, 0.004, 0.005], line: 'crisp', curl: 2, block: 0.052 }, 'grey mane': { cap: [0.026, 0.021, 0.026], line: 'soft', flow: 'back', quiff: [0.018, 0.002, 0], curl: 0.35 },
  pixie: { cap: [0.017, 0.0075, 0.009], line: 'soft', flow: 'side', fringe: { to: 0.04, side: 0.6, thick: 0.01 } }, bob: { cap: [0.014, 0.013, 0.016], line: 'soft', curtain: { to: -0.082, open: 0.058, wide: 0.004 } }, 'sharp bob': { cap: [0.012, 0.012, 0.014], line: 'soft', fringe: { to: 0.026, thick: 0.009 }, curtain: { to: -0.07, open: 0.056, wide: 0.005 } }, 'long bob': { cap: [0.014, 0.012, 0.015], line: 'soft', curtain: { to: -0.15, open: 0.061, wide: 0.004 }, part: 0.02 },
  waves: { cap: [0.018, 0.016, 0.018], line: 'soft', curl: 0.5, curtain: { to: -0.2, open: 0.06, wide: 0.012, shoulder: true }, locks: 0.2, part: 0.026 }, long: { cap: [0.013, 0.011, 0.014], line: 'soft', curtain: { to: -0.26, open: 0.062, wide: 0.002, shoulder: true }, locks: 0.26 }, 'long behind': { cap: [0.012, 0.009, 0.014], line: 'soft', flow: 'back', curtain: { to: -0.3, open: 0.085, wide: 0, shoulder: true, back: true } }, blowout: { cap: [0.034, 0.03, 0.034], line: 'soft', curl: 0.4, curtain: { to: -0.17, open: 0.064, wide: 0.028, flick: 0.02, shoulder: true }, part: 0.03, quiff: [0.016, 0.004, 0.01] }, 'big curls': { cap: [0.042, 0.04, 0.042], line: 'soft', curl: 1, curtain: { to: -0.15, open: 0.068, wide: 0.035, shoulder: true } },
  'low bun': { cap: [0.0085, 0.007, 0.01], line: 'soft', flow: 'back', buns: [[[0, -0.012, -0.121], [0.034, 0.03, 0.026]]] }, 'top knot': { cap: [0.009, 0.0065, 0.008], line: 'soft', flow: 'back', buns: [[[0, 0.139, -0.03], [0.029, 0.026, 0.029]]] }, chignon: { cap: [0.012, 0.011, 0.013], line: 'soft', flow: 'back', part: 0.024, buns: [[[0, -0.03, -0.112], [0.046, 0.028, 0.026]]] }, beehive: { cap: [0.03, 0.012, 0.02], line: 'soft', flow: 'back', buns: [[[0, 0.115, -0.028], [0.066, 0.062, 0.068]]] }, 'french twist': { cap: [0.014, 0.01, 0.012], line: 'soft', flow: 'back', quiff: [0.012, 0.002, 0], buns: [[[0.004, 0.035, -0.112], [0.022, 0.06, 0.02]]] },
  ponytail: { cap: [0.009, 0.0065, 0.009], line: 'soft', flow: 'back', tail: { at: [0, 0.058, -0.105], long: 0.28, thick: 0.026 } }, plait: { cap: [0.01, 0.008, 0.011], line: 'soft', flow: 'back', tail: { at: [0, -0.02, -0.112], long: 0.3, thick: 0.021, plait: true } }, 'side shave': { cap: [0.024, 0.012, 0.013], line: 'soft', flow: 'side', shaved: 'left', fringe: { to: 0.035, side: -0.8, thick: 0.013 } }, mohawk: { cap: [0.004, 0.0025, 0.0025], line: 'crisp', flow: 'back', buns: [[[0, 0.105, 0.012], [0.02, 0.034, 0.062]], [[0, 0.075, -0.055], [0.019, 0.05, 0.05]]] },
};
/** How low the hair starts, going round the head: 0 at the front, 180 at the back. */
const LINES: Record<NonNullable<Cut['line']>, number[][]> = {
  crisp: [[0, 0.0735], [18, 0.0745], [32, 0.0745], [44, 0.056], [54, 0.035], [64, 0.0], [70, -0.014], [84, -0.014], [92, 0.031], [104, 0.028], [118, -0.022], [140, -0.05], [180, -0.055]], soft: [[0, 0.0755], [20, 0.0735], [38, 0.061], [52, 0.041], [64, 0.014], [80, 0.008], [92, 0.028], [104, 0.02], [118, -0.03], [140, -0.058], [180, -0.062]],
  receding: [[0, 0.077], [14, 0.082], [30, 0.096], [44, 0.082], [56, 0.04], [68, -0.01], [84, -0.012], [92, 0.02], [104, 0.018], [118, -0.022], [140, -0.05], [180, -0.055]], ring: [[0, 0.2], [58, 0.2], [66, 0.03], [72, -0.008], [84, -0.012], [92, 0.02], [104, 0.018], [118, -0.022], [140, -0.05], [180, -0.055]],
};
export interface HairLook { cut: string; volume?: number; /** Material numbers. */ mat: number; grey?: number; seed: number; /** A hat is pressing it flat from this height up, tipped back this far. */ hat?: [y: number, tip: number] }

export function hair(h: Head, _b: Body, L: HairLook): Layer | null {
  const c = CUTS[L.cut]; if (!c) return null; const v = L.volume ?? 1, U = h.unit, w = h.wide, curl = c.curl ?? 0, flow = c.flow ?? 'down', o: Op[] = [], line = new Curve(LINES[c.line ?? 'soft'], 90), [tT, tS, tB] = (c.cap ?? [0.01, 0.01, 0.01]).map((q) => q * (q > 0.006 ? v : 1)), H = { chain: 'hair' as const };
  const skull = egg([0, 0.03, -0.0125], [0.0735 * w, 0.0855, 0.0945]).f, brow = egg([0, 0.045, 0.012], [0.066 * w, 0.052, 0.0705]).f, around = (x: number, z: number) => (Math.atan2(Math.abs(x), z + 0.005) * 180) / Math.PI, R = Math.max(tT, tS, tB) + 0.02;
  const part = c.part ?? null, thick = (x: number, y: number, z: number) => { const up = smooth(0.03, 0.095, y), a = around(x, z), bk = smooth(100, 150, a); let t = mix(mix(tS, tB, bk), tT, up); if (c.shaved === 'sides' || (c.shaved === 'left' && x > 0)) t = mix(0.0025, t, smooth(0.045, 0.075, y)); return c.fringe || curl > 0.6 ? t : Math.max(t * mix(0.22, 1, smooth(-0.002, 0.03, y - line.at(a))), Math.min(t, 0.0056)); };   // thin where it starts, full behind
  /** The head itself, forehead and temples too, so the scalp never pokes through short hair. */ const upY = h.at[1], upZ = h.at[2], [bone, mask] = h.ops, scalp: F = (x, y, z) => { const a = x * U, b = y * U + upY, c = z * U + upZ; const d = melt(skull(x, y, z), brow(x, y, z), 0.01); return R > 0.045 ? d : Math.min(d, melt(bone.f(a, b, c), mask.f(a, b, c), mask.k) / U); };
  const cap: F = (x, y, z) => { let d = scalp(x, y, z) - thick(x, y, z); if (part !== null && y > 0.05 && z > -0.05) d += 0.005 * Math.exp(-(((x - part) / 0.003) ** 2)) * smooth(0.004, 0.022, y - line.at(around(x, z))); return d; };
  // The hairline: straight up the skull, so it reads as an edge and not a stain
  const edge: F = (x, y, z) => (line.at(around(x, z)) - y) * 0.75 + (curl > 0.6 ? 0.004 * noise(x * 90, y * 90, z * 90) : 0);
  const lo: P3 = [-0.1 - R, -0.075, -0.13 - R], hi: P3 = [0.1 + R, 0.14 + R, 0.11 + R]; o.push(shape(lo, hi, (x, y, z) => -melt(-cap(x, y, z), -edge(x, y, z), 0.003), H));
  if (c.block) { const t = c.block * v; o.push(stack([[0.066, 0.066 * w, 0.067, 0.08, -0.008, 2.4], [0.09, 0.0685 * w, 0.071, 0.085, -0.009, 2.5], [0.1 + t * 0.6, 0.07 * w, 0.071, 0.084, -0.011, 2.7], [0.1 + t, 0.066 * w, 0.066, 0.079, -0.012, 2.7]], { ...H, k: 0.006, round: 0.006 })); }
  if (c.quiff) { const [a, f, s] = c.quiff, q = v; o.push(egg([s, 0.088 + a * 0.45 * q, 0.034 + f], [0.05 * w, 0.017 + a * 0.62 * q, 0.043 + f * 0.6], { ...H, k: 0.018, turn: [-14 - a * 260, 0, s * -500] })); }
  if (c.fringe) { const f = c.fringe, t = (f.thick ?? 0.008) * v; o.push(shape([-0.09, f.to - 0.03, -0.01], [0.09, 0.11, 0.12], (x, y, z) => { const lean = (f.side ?? 0) * x * 0.45, foot = f.to + lean + 0.0016 * noise(x * 70, 0, 3), d = scalp(x, y, z) - t - 0.004 * smooth(0.075, 0.035, y); return Math.max(d, foot - y, (0.012 - z) * 0.8, y - 0.1); }, { ...H, k: 0.006 })); }
  if (c.curtain) {
    const q = c.curtain, wd = (q.wide ?? 0) * v, fl = q.flick ?? 0, low = q.to, sh = q.shoulder, prof = new Curve([[low, 0.079 + wd * 0.8 + fl, 0.074 + wd + fl, sh ? -0.034 : -0.008], [mix(low, -0.02, 0.45), 0.081 + wd, 0.085 + wd, sh ? -0.026 : -0.008], [-0.02, 0.083 + tS * 0.6 + wd * 0.8, 0.09 + tB * 0.7 + wd * 0.6, -0.01], [0.045, 0.079 + tS * 0.8 + wd * 0.4, 0.09 + tB * 0.8 + wd * 0.3, -0.012], [0.075, 0.062 + tS, 0.075 + tB, -0.012]], 60), m = 0.1 + Math.abs(wd) + fl + tB;
    o.push(shape([-m - 0.02, low - 0.01, -m - 0.05], [m + 0.02, 0.085, 0.09], (x, y, z) => {
      const Y = clamp(y, low, 0.075), cz = prof.at(Y, 2), rx = prof.at(Y, 0) * w, rz = prof.at(Y, 1), b = z - cz, r = Math.hypot(x / rx, b / rz), l = Math.hypot(x, b), s = l * (1 - 1 / Math.max(r, 0.05)), T = 0.021 + wd * 0.5 + 0.01 * smooth(0, -0.12, y); let d = Math.max(s, -(s + T));
      const front = q.back ? z + 0.012 + 0.02 * smooth(0, -0.1, y) : Math.min(z - mix(0.062, 0.032, smooth(0.02, -0.1, y)), 9), gap = q.back ? front : Math.max(front, -9); d = Math.max(d, gap * 0.9);   // it stops beside the face
      if (!q.back) d = Math.max(d, (q.open * w - 0.004 - Math.abs(x)) * (z > 0.004 ? 1 : 0) + (z > 0.004 ? 0 : -1)); return Math.max(d, y - 0.08, low + 0.006 * noise(x * 70, 1, z * 70) - y);
    }, { ...H, k: 0.012 }));
  }
  if (c.locks) for (const s of [1, -1]) { const n = c.locks * v; o.push(limb([0.073 * w * s, -0.03, 0.012], [0.082 * s, -0.05 - n, 0.075], new Curve([[0, 0.014], [0.35, 0.022], [0.75, 0.021], [1, 0.007]]), { ...H, k: 0.018, flat: 0.62, across: [0, 0, 1], bow: [0.02 * s, 0, 0.006] })); }
  c.buns?.forEach(([p, r]) => o.push(egg(p, r.map((q) => q * mix(1, v, 0.6)) as P3, { ...H, k: 0.008 })));
  if (c.tail) { const t = c.tail, end: P3 = [t.at[0], t.at[1] - t.long, t.at[2] - 0.05]; o.push(ball([t.at[0], t.at[1], t.at[2] - 0.004], t.thick * 0.72, { ...H, k: 0.006 }), limb([t.at[0], t.at[1], t.at[2] - 0.012], end, new Curve([[0, t.thick * 0.62], [0.2, t.thick], [0.7, t.thick * 0.86], [1, t.thick * 0.2]]), { ...H, k: 0.004, bow: [0, 0.02, -0.034] })); }

  if (L.hat) { const [y0, a] = L.hat, c0 = Math.cos(a), s0 = Math.sin(a); o.push(shape([-0.5, -0.12, -0.5], [0.5, 0.5, 0.5], (x, y, z) => y0 - 0.06 - (y - 0.06) * c0 - z * s0 - 0.7 * Math.max(0, Math.hypot(x, z + 0.01) - 0.1), { ...H, how: 'cut', k: 0.01 })); }

  // Strands: grooves you can see, running the way the hair was combed
  const f1 = (x: number, y: number, z: number) => (flow === 'back' && y > -0.04 ? x * 240 + noise(x * 30, y * 12, z * 12) * 1.2 : flow === 'side' && y > 0.04 ? (z + x * 0.35) * 230 + noise(x * 14, y * 14, z * 30) * 1.4 : Math.atan2(x, -(z + 0.012)) * 22 + noise(x * 14, y * 7, z * 14) * 1.6);
  const plait = c.tail?.plait, most = curl >= 2 ? 0.006 : curl >= 1 ? 0.0085 : plait ? 0.006 : curl > 0.2 ? 0.0055 : 0.0021;
  const bump: F = (x, y, z) => { if (curl >= 2) return 0.0058 * noise(x * 150, y * 150, z * 150); if (curl >= 1) return 0.0052 * noise(x * 62, y * 62, z * 62) + 0.0032 * noise(x * 140, y * 140, z * 140); const s = f1(x, y, z); let b = 0.0019 * noise(s * 0.62, y * 7 + z * 5, 2) + 0.0013 * noise(s * 1.5, y * 11, 7);   // locks of different widths, never a comb's even teeth
    if (curl > 0.2) b += 0.0032 * curl * 2 * Math.sin(y * 105 + Math.sin(x * 40) * 1.5 + noise(x * 20, y * 9, z * 20) * 2) * smooth(0.05, -0.02, y); if (plait && z < -0.1 && y < c.tail!.at[1]) b += 0.0042 * Math.abs(Math.sin(y * 110 + Math.abs(x) * 90)) - 0.002; return b; };
  const k = 1 / U, oy = h.at[1], oz = h.at[2], ops = o.map((q): Op => ({ ...q, k: q.k * U, f: (x, y, z) => q.f(x * k, (y - oy) * k, (z - oz) * k) * U, lo: h.from(q.lo), hi: h.from(q.hi) }));
  return { name: 'hair', ops, most: most * U, bump: (x, y, z) => bump(x * k, (y - oy) * k, (z - oz) * k) * U, mat: (x, y, z) => { const p = h.to(x, y, z), s = f1(p[0], p[1], p[2]), n = curl >= 1 ? noise(p[0] * 120, p[1] * 120, p[2] * 120 + L.seed) : noise(s * 0.62, p[1] * 7 + p[2] * 5, 2) * 0.75 + noise(s * 2.1, p[1] * 13, L.seed) * 0.7; return [L.mat, clamp(0.42 + 0.34 * n + (L.grey ?? 0) * smooth(0.06, -0.04, p[1]) * 0.5)]; } };
}

/** Beards and moustaches. */
export const BEARDS = ['stubble', 'moustache', 'handlebar', 'goatee', 'short beard', 'full beard', 'long beard', 'circle beard'] as const;
export type Beard = (typeof BEARDS)[number];
export function beard(h: Head, faceOps: Op[], kind: Beard, mat: number): Layer | null {
  if (kind === 'stubble') return null; const l = h.live, U = h.unit, m = h.to(...l.mouth), W = l.mouthW / U, up = l.lipU / U, dn = l.lipL / U, o: Op[] = [], H = { chain: 'jaw' as const }, t = kind === 'full beard' ? 0.015 : kind === 'long beard' ? 0.018 : 0.0062;
  const tache = kind !== 'goatee'; if (tache) { const hb = kind === 'handlebar'; for (const s of [1, -1]) o.push(limb([0.004 * s, m[1] + up + 0.004, 0.0862], [(W + (hb ? 0.012 : 0.004)) * s, m[1] + (hb ? 0.003 : -0.002), 0.0775], new Curve([[0, 0.0046], [0.5, 0.0052], [1, hb ? 0.0022 : 0.003]]), { chain: 'head', k: 0.003, bow: [0, 0.0022, 0.0035] })); if (hb) for (const s of [1, -1]) o.push(limb([(W + 0.011) * s, m[1] + 0.003, 0.0775], [(W + 0.019) * s, m[1] + 0.013, 0.076], [0.0024, 0.0012], { chain: 'head', k: 0.003 })); }
  if (kind !== 'moustache' && kind !== 'handlebar') {
    const small = kind === 'goatee' || kind === 'circle beard', face = faceOps.slice(0, h.forms);
    const d0 = (x: number, y: number, z: number) => { const a = x * U, b = y * U + h.at[1], c = z * U + h.at[2]; let d = 9; for (const q of face) d = d === 9 ? q.f(a, b, c) : melt(d, q.f(a, b, c), q.k); return d / U; };
    o.push(shape([-0.09, -0.2, -0.03], [0.09, 0.0, 0.12], (x, y, z) => {
      const a = Math.abs(x), off = Math.hypot(a / (W * 1.05), (y - m[1] + 0.001) / (y > m[1] ? up * 1.6 : dn * 1.7)), d = d0(x, y, z) - t * smooth(0.02, -0.03, y - m[1] * 0.4) * (z > 0.03 ? mix(t > 0.01 ? 0.4 : 0.8, 1, smooth(0.9, 2.6, off)) : 1), top = small ? m[1] - 0.004 : mix(m[1] + 0.012, -0.012, smooth(W * 0.9, 0.066, a)), lip = (off - 1) * 0.008, side = small ? (a - W * 0.98) * 0.9 : (-0.004 - z) * 0.9, under = small ? -0.106 - y : (-0.1 + (0.02 - z) * 0.18 - y);
      return Math.max(d, y - top, z > 0.05 ? -lip : -9, side, under);
    }, { ...H, k: 0.002 }));
    if (kind === 'full beard' || kind === 'long beard') { const n = kind === 'long beard' ? 0.09 : 0.026; o.push(limb([0, -0.08, 0.056], [0, -0.096 - n, 0.054], new Curve([[0, 0.038], [0.5, 0.033], [1, 0.013]]), { ...H, k: 0.018, flat: 0.72, across: [0, 0, 1] })); }
  }
  const k = 1 / U, oy = h.at[1], oz = h.at[2], ops = o.map((q): Op => ({ ...q, k: q.k * U, f: (x, y, z) => q.f(x * k, (y - oy) * k, (z - oz) * k) * U, lo: h.from(q.lo), hi: h.from(q.hi) }));
  return { name: 'beard', ops, most: 0.0022 * U, bump: (x, y, z) => { const p = h.to(x, y, z); return (0.0009 * Math.sin(p[0] * 700 + noise(p[0] * 60, p[1] * 60, 1) * 3) + 0.0011 * noise(p[0] * 220, p[1] * 90, p[2] * 220)) * U; }, mat: (x, y, z) => { const p = h.to(x, y, z); return [mat, clamp(0.4 + 0.5 * noise(p[0] * 260, p[1] * 60, p[2] * 200))]; } };
}
export { both };
