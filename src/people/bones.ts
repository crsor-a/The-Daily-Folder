// The skeleton: where every joint is, and which bones each bit of skin or cloth follows.
import { clamp, smooth, type Chain, type P3 } from './sdf';

export const BONES = ['hips', 'belly', 'chest', 'neck', 'head', 'jaw', 'clavL', 'armL', 'foreL', 'handL', 'fingL', 'clavR', 'armR', 'foreR', 'handR', 'fingR', 'thighL', 'shinL', 'footL', 'toesL', 'thighR', 'shinR', 'footR', 'toesR', 'bag'] as const;
export type Bone = (typeof BONES)[number];
/** Bones only somebody who is acting uses: two for each finger, then whatever is held in each hand. */
export const MORE = [...['L', 'R'].flatMap((s) => [1, 2, 3, 4, 5].flatMap((n) => [`f${n}a${s}`, `f${n}b${s}`])), 'held', 'held2'];
export const COUNT = BONES.length + MORE.length;
export const B = Object.fromEntries([...BONES, ...MORE].map((b, i) => [b, i])) as Record<Bone | 'held' | 'held2', number>;
/** The first of the two bones of a finger: 0 is the index, 4 the thumb. */
export const fingerBone = (left: boolean, n: number) => BONES.length + (left ? 0 : 10) + n * 2;
export const PARENT: Record<Bone, Bone | null> = { hips: null, belly: 'hips', chest: 'belly', neck: 'chest', head: 'neck', jaw: 'head', clavL: 'chest', armL: 'clavL', foreL: 'armL', handL: 'foreL', fingL: 'handL', clavR: 'chest', armR: 'clavR', foreR: 'armR', handR: 'foreR', fingR: 'handR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', toesL: 'footL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', toesR: 'footR', bag: null };
/** Joints in metres, standing with the arms a little out: the pose everyone is sculpted in. */
export interface Bones { at: Record<Bone, P3>; /** Where the fingertips, the crown and the toes end. */ tip: { handL: P3; handR: P3; crown: P3; toeL: P3; toeR: P3 }; mouth: P3; height: number; /** The joints of the hands that act. */ fingers?: { L: [P3, P3, P3][]; R: [P3, P3, P3][] }; /** How far apart the ankles are when they simply stand. They are sculpted with the legs further apart, so wide trousers never fuse. */ ankle: number }

/** Up to four bones and how strongly each holds this point, adding up to 255. */
export function weigh(b: Bones, p: P3, chain: Chain): { bone: number[]; hold: number[] } {
  const w = new Map<number, number>(), put = (n: Bone, v: number) => { if (v > 0.003) w.set(B[n], (w.get(B[n]) ?? 0) + v); }, A = b.at, [x, y, z] = p;
  const torso = (k: number) => { const u = smooth(A.belly[1] - 0.07, A.belly[1] + 0.07, y), c = smooth(A.chest[1] - 0.08, A.chest[1] + 0.07, y), n = smooth(A.neck[1] - 0.012, A.neck[1] + 0.045, y) * smooth(0.11, 0.06, Math.abs(x)), s = smooth(A.armL[0] * 0.42, A.armL[0] * 0.98, Math.abs(x)) * smooth(A.chest[1] + 0.02, A.armL[1] - 0.03, y) * 0.8; put('hips', k * (1 - u)); put('belly', k * u * (1 - c)); put('chest', k * c * (1 - n) * (1 - s)); put('neck', k * c * n); put(x > 0 ? 'clavL' : 'clavR', k * c * (1 - n) * s * 0.55); put(x > 0 ? 'armL' : 'armR', k * c * (1 - n) * s * 0.45); };
  const along = (a: P3, c: P3) => { const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d); return ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l; };
  const arm = (s: 'L' | 'R') => { const a = along(A[`arm${s}`], A[`fore${s}`]), e = along(A[`fore${s}`], A[`hand${s}`]), h = along(A[`hand${s}`], b.tip[`hand${s}`]), up = smooth(-0.05, 0.05, a), f = smooth(-0.04, 0.04, e), n = smooth(-0.022, 0.018, h); torso((1 - up) * 0.55); put(`clav${s}`, (1 - up) * 0.45); put(`arm${s}`, up * (1 - f)); put(`fore${s}`, f * (1 - n)); put(`hand${s}`, n); };
  const leg = (s: 'L' | 'R') => { const T = A[`thigh${s}`], up = smooth(T[1] + 0.09, T[1] - 0.065, y), k = smooth(A[`shin${s}`][1] + 0.05, A[`shin${s}`][1] - 0.05, y), a = smooth(A[`foot${s}`][1] + 0.05, A[`foot${s}`][1] - 0.005, y); put('hips', 1 - up); put(`thigh${s}`, up * (1 - k)); put(`shin${s}`, up * k * (1 - a)); put(`foot${s}`, up * k * a); };
  if (/^(palm|f\d)[LR]$/.test(chain)) {
    const s = chain.endsWith('L') ? 'L' : 'R', n = smooth(-0.022, 0.012, along(A[`hand${s}`], b.tip[`hand${s}`])), k = chain[0] === 'f' ? Number(chain[1]) - 1 : -1, J = k < 0 ? null : b.fingers![s][k], T = k === 4 ? 0.016 : 0.009, up = J ? smooth(-T, T, along(J[0], J[1])) : 0, g = J ? smooth(-0.007, 0.007, along(J[1], J[2])) : 0;
    put(`fore${s}`, 1 - n); put(`hand${s}`, n * (1 - up)); if (J) { const at = fingerBone(s === 'L', k); w.set(at, n * up * (1 - g)); w.set(at + 1, n * up * g); }
  } else if (chain === 'bag') put('bag', 1);
  else if (chain === 'torso' || chain === 'skirt') {
    const T = A.thighL, down = chain === 'skirt' ? smooth(T[1] + 0.09, T[1] - 0.09, y) : smooth(T[1] + 0.06, T[1] - 0.09, y) * 0.9; torso(1 - down);
    if (down > 0) { const s = smooth(-0.075, 0.075, x), k = smooth(A.shinL[1] + 0.09, A.shinL[1] - 0.09, y) * 0.85; put('thighL', down * s * (1 - k)); put('shinL', down * s * k); put('thighR', down * (1 - s) * (1 - k)); put('shinR', down * (1 - s) * k); }
  } else if (chain === 'cape') { const s = smooth(0.04, 0.2, Math.abs(x)) * 0.42 * smooth(A.hips[1] - 0.25, A.chest[1], y), h = smooth(A.chest[1] - 0.1, A.hips[1] - 0.2, y); put(x > 0 ? 'armL' : 'armR', s); put('chest', (1 - s) * (1 - h)); put('hips', (1 - s) * h); }
  else if (chain === 'armL' || chain === 'armR') arm(chain === 'armL' ? 'L' : 'R');
  else if (chain === 'handL' || chain === 'handR') { const s = chain === 'handL' ? 'L' : 'R', f = smooth(-0.012, 0.014, along(A[`fing${s}`], b.tip[`hand${s}`])), n = smooth(-0.022, 0.012, along(A[`hand${s}`], b.tip[`hand${s}`])); put(`fore${s}`, 1 - n); put(`fing${s}`, n * f); put(`hand${s}`, n * (1 - f)); }
  else if (chain === 'legL' || chain === 'legR') leg(chain === 'legL' ? 'L' : 'R');
  else if (chain === 'footL' || chain === 'footR') { const s = chain === 'footL' ? 'L' : 'R', a = smooth(A[`foot${s}`][1] + 0.06, A[`foot${s}`][1] + 0.01, y), t = smooth(-0.015, 0.02, z - A[`toes${s}`][2]); put(`shin${s}`, 1 - a); put(`toes${s}`, a * t); put(`foot${s}`, a * (1 - t)); }
  else if (chain === 'hair') { const f = smooth(b.mouth[1] - 0.05, A.neck[1] - 0.06, y); put('head', 1 - f); put('chest', f); }
  // The whole face turns with the skull, down to the edge of the jaw: only the neck underneath it twists
  else { const U = (b.mouth[2] - A.head[2]) / 0.095, u = (y - A.head[1]) / U - 0.045, v = (z - A.head[2]) / U - 0.012, edge = u + 0.063 + 0.039 * smooth(0.005, 0.074, v), n = Math.max(smooth(A.head[1] - 0.045, A.head[1] + 0.02, y) * smooth(0.02, -0.01, v), smooth(-0.022, -0.002, edge) * smooth(-0.02, 0.012, v)), c = smooth(A.neck[1] + 0.03, A.neck[1] - 0.03, y), j = smooth(b.mouth[1] + 0.002, b.mouth[1] - 0.012, y) * smooth(b.mouth[2] - 0.085, b.mouth[2] - 0.045, z) * smooth(A.head[1] - 0.08, A.head[1] - 0.045, y); put('jaw', j); put('head', n * (1 - j)); put('neck', (1 - n) * (1 - c) * (1 - j)); put('chest', (1 - n) * c * (1 - j)); }
  const e = [...w.entries()].sort((a, c) => c[1] - a[1]).slice(0, 4), t = e.reduce((a, c) => a + c[1], 0) || 1, bone = [0, 0, 0, 0], hold = [0, 0, 0, 0]; let left = 255; e.forEach(([i, v], k) => { bone[k] = i; hold[k] = Math.min(left, Math.round((v / t) * 255)); left -= hold[k]; }); hold[0] += left; if (!e.length) { bone[0] = 0; hold[0] = 255; } return { bone, hold };
}
export { clamp };
