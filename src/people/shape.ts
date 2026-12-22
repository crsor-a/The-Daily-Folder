// Turns a description into a body: which shapes to mix, where every point ends up, and how clothes sit on it. Plain sums, no 3D library.
import type { Bin } from './kit';
import { BUILDS, type PersonSpec } from './spec';
/** The build's numbers, with anything the description says itself on top. */
export const buildOf = (p: PersonSpec) => { const b = BUILDS[p.build ?? 'average']; return { ...b, weight: p.weight ?? b.weight, muscle: p.muscle ?? b.muscle, chest: p.chest ?? b.chest }; };
export type Pts = Float32Array;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Small, steady differences between one side of a face and the other: nobody is a mirror. */
export function dice(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

/** Every named shape this person is made of, and how much of it. */
export function recipe(p: PersonSpec, seed = ''): Map<string, number> {
  const b = buildOf(p), m = new Map<string, number>(), add = (k: string, w: number) => { if (Math.abs(w) > 0.004) m.set(k, (m.get(k) ?? 0) + w); };
  const g = p.sex === 'f' ? 'female' : 'male', old = clamp((p.age - 25) / 65) ** 0.9, ages: [string, number][] = [['young', 1 - old], ['old', old]], r = { african: 0, asian: 0, european: 0, ...(p.roots ?? { european: 1 }) }, sum = r.african + r.asian + r.european || 1;
  for (const [a, w] of ages) { add(`macrodetails/african-${g}-${a}`, w * r.african / sum); add(`macrodetails/asian-${g}-${a}`, w * r.asian / sum); add(`macrodetails/caucasian-${g}-${a}`, w * r.european / sum); }
  const three = (v: number, n: string): [string, number][] => [[`min${n}`, clamp(1 - 2 * v)], [`average${n}`, 1 - Math.abs(2 * v - 1)], [`max${n}`, clamp(2 * v - 1)]];
  const muscle = three(clamp(b.muscle * (p.sex === 'm' ? 1 : 0.8)), 'muscle'), weight = three(clamp(0.04 + b.weight * 0.92), 'weight');
  for (const [a, wa] of ages) for (const [mu, wm] of muscle) for (const [we, ww] of weight) if (!(mu === 'averagemuscle' && we === 'averageweight')) add(`macrodetails/universal-${g}-${a}-${mu}-${we}`, wa * wm * ww);
  for (const [a, wa] of ages) add(`macrodetails/proportions/${g}-${a}-averagemuscle-averageweight-idealproportions`, wa * 0.55 * (1 - old * 0.6));
  // Everyone starts slighter than the source's athletic default, and spreads out from there
  const slim = Math.max(0, 0.45 - b.chest * 0.75), broad = Math.max(0, b.chest - 0.3); add('torso/torso-scale-depth-decr', slim * 0.55); add('torso/torso-scale-horiz-decr', slim * (p.sex === 'm' ? 0.42 : 0.3)); add('torso/torso-muscle-pectoral-decr', slim * 0.9); add('torso/torso-muscle-dorsi-decr', slim * 0.7); add('torso/torso-scale-horiz-incr', broad * 0.7);
  const two = (v: number, low: string, high: string, k: number) => add(v < 0 ? low : high, Math.abs(v) * k); two(b.hips, 'hip/hip-scale-horiz-decr', 'hip/hip-scale-horiz-incr', 0.75); two(b.hips, 'hip/hip-scale-depth-decr', 'hip/hip-scale-depth-incr', 0.6); two(b.taper, 'torso/torso-vshape-decr', 'torso/torso-vshape-incr', 0.7); two(b.belly, 'stomach/stomach-tone-incr', 'stomach/stomach-tone-decr', 0.6); if (b.belly > 0.25) add('stomach/stomach-pregnant-incr', (b.belly - 0.25) * (p.sex === 'm' ? 0.62 : 0.4)); two(b.legs, 'torso/torso-scale-vert-incr', 'torso/torso-scale-vert-decr', 0.5); two(b.weight - 0.45, 'head/head-fat-decr', 'head/head-fat-incr', 0.9);
  if (p.sex === 'f') for (const [a, wa] of ages) add(`breast/female-${a}-averagemuscle-averageweight-mincup-averagefirmness`, wa * slim * 0.95);
  const f = p.face ?? {}, d = dice(seed), pair = (v: number | undefined, low: string, high: string, k = 1, both = false) => {
    const go = (side: string, x: number) => add((x < 0 ? low : high).replace('*', side), Math.abs(x) * k); if (both) { const lean = (d() - 0.5) * 0.12; go('l', (v ?? 0) + lean); go('r', (v ?? 0) - lean); } else if (v) go('', v); };
  pair(f.nose, 'nose/nose-scale-vert-decr', 'nose/nose-scale-vert-incr', 0.7); pair(f.nose, 'nose/nose-scale-depth-decr', 'nose/nose-scale-depth-incr', 0.7); pair(f.noseWidth, 'nose/nose-scale-horiz-decr', 'nose/nose-scale-horiz-incr', 0.8); pair(f.hump, 'nose/nose-curve-concave', 'nose/nose-hump-incr', 0.9); pair(f.noseTip, 'nose/nose-point-down', 'nose/nose-point-up', 0.8);
  pair(f.cheekbones, 'cheek/*-cheek-bones-decr', 'cheek/*-cheek-bones-incr', 0.9, true); pair(f.cheeks, 'cheek/*-cheek-volume-decr', 'cheek/*-cheek-volume-incr', 0.9, true); pair(f.jaw, 'chin/chin-bones-decr', 'chin/chin-bones-incr', 0.9); pair(f.chin, 'chin/chin-prominent-decr', 'chin/chin-prominent-incr', 0.9); pair(f.chinWidth, 'chin/chin-width-decr', 'chin/chin-width-incr', 0.8);
  pair(f.lips, 'mouth/mouth-upperlip-volume-decr', 'mouth/mouth-upperlip-volume-incr', 0.8); pair(f.lips, 'mouth/mouth-lowerlip-volume-decr', 'mouth/mouth-lowerlip-volume-incr', 0.8); pair(f.lips, 'mouth/mouth-scale-vert-decr', 'mouth/mouth-scale-vert-incr', 0.35); pair(f.mouthWidth, 'mouth/mouth-scale-horiz-decr', 'mouth/mouth-scale-horiz-incr', 0.7);
  pair(f.eyes, 'eyes/*-eye-scale-decr', 'eyes/*-eye-scale-incr', 0.6, true); pair(f.eyeTilt, 'eyes/*-eye-corner1-down', 'eyes/*-eye-corner1-up', 0.7, true); pair((f.eyeBags ?? 0) + old * 0.35, 'eyes/*-eye-bag-decr', 'eyes/*-eye-bag-incr', 0.8, true); pair(f.brow, 'eyebrows/eyebrows-trans-down', 'eyebrows/eyebrows-trans-up', 0.7); pair(f.brow, 'eyebrows/eyebrows-angle-down', 'eyebrows/eyebrows-angle-up', 0.4);
  pair(f.forehead, 'forehead/forehead-scale-vert-decr', 'forehead/forehead-scale-vert-incr', 0.6); pair(f.headWidth, 'head/head-scale-horiz-decr', 'head/head-scale-horiz-incr', 0.5); pair(f.headLength, 'head/head-scale-vert-decr', 'head/head-scale-vert-incr', 0.5); pair(f.ears, 'ears/*-ear-scale-decr', 'ears/*-ear-scale-incr', 0.6, true); pair(f.neck, 'neck/neck-scale-vert-decr', 'neck/neck-scale-vert-incr', 0.6);
  if (f.doubleChin) pair(Math.max(0, f.doubleChin), 'neck/neck-double-decr', 'neck/neck-double-incr', 1); if (f.lines) pair(f.lines, 'head/head-age-decr', 'head/head-age-incr', 0.6); if (f.pulled) { const v = Math.max(0, f.pulled); add('head/head-age-decr', v * 0.7); for (const s of ['l', 'r']) { add(`eyes/${s}-eye-corner1-up`, v * 0.8); add(`cheek/${s}-cheek-trans-up`, v * 0.25); add(`cheek/${s}-cheek-bones-incr`, v * 0.4); } add('mouth/mouth-scale-horiz-incr', v * 0.45); add('mouth/mouth-upperlip-volume-incr', v * 0.6); add('mouth/mouth-lowerlip-volume-incr', v * 0.6); }
  add('mouth/mouth-angles-up', 0.35); add('eyebrows/eyebrows-angle-up', 0.25); add('forehead/forehead-scale-vert-decr', 0.25);   // the plain face looks glum and tall without these
  if (p.head) add(`head/head-${p.head}`, 0.7);
  return m;
}
/** Undoes the packing: the whole file is one long list of differences. */
let open: { idx: Uint16Array; x: Int16Array; y: Int16Array; z: Int16Array; from: Bin } | null = null;
function unpack(b: Bin) {
  if (open?.from === b) return open; const sum = (lo: Uint8Array, hi: Uint8Array) => { const o = new Uint16Array(lo.length); let s = 0; for (let i = 0; i < o.length; i++) o[i] = s = (s + (lo[i] | (hi[i] << 8))) & 65535; return o; };
  const s = (k: string) => new Int16Array(sum(b[`${k}lo`], b[`${k}hi`]).buffer); return (open = { idx: sum(b.ilo, b.ihi), x: s('x'), y: s('y'), z: s('z'), from: b });
}
export function addShape(to: Pts, shapes: Bin, name: string, w: number) {
  const at = shapes.meta.at[name]; if (!at) { if (import.meta.env?.DEV) console.warn('people: no shape called', name); return; } const u = unpack(shapes), k = w / 20000;
  for (let i = at[0], e = at[0] + at[1]; i < e; i++) { const v = u.idx[i] * 3; to[v] += u.x[i] * k; to[v + 1] += u.y[i] * k; to[v + 2] += u.z[i] * k; }
}
/** All the points of one body, in metres, not yet standing on the floor. */
export function shapeBody(body: Bin, shapes: Bin, p: PersonSpec, seed: string): Pts {
  const pos = Float32Array.from(body.pos as Int16Array, (v) => v / 20000); for (const [k, w] of recipe(p, seed)) addShape(pos, shapes, k, w);
  const g = p.sex === 'f' ? 'female' : 'male', tall = () => { let a = 9, b = -9; for (let i = 1; i < 13378 * 3; i += 3) { if (pos[i] < a) a = pos[i]; if (pos[i] > b) b = pos[i]; } return b - a; };
  const now = tall(), want = (p.sex === 'f' ? 1.655 : 1.775) + (p.height ?? 0) * 0.115 - Math.max(0, p.age - 60) * 0.0012, name = (w: string) => `macrodetails/height/${g}-${p.age > 62 ? 'old' : 'young'}-averagemuscle-averageweight-${w}height`;
  const which = name(want > now ? 'max' : 'min'), before = pos.slice(); addShape(pos, shapes, which, 0.2); const gain = (tall() - now) / 0.2; pos.set(before); if (Math.abs(gain) > 0.01) addShape(pos, shapes, which, clamp((want - now) / gain, 0, 0.9));
  return pos;
}
/** Where a garment's points go on this body. */
export function fit(w: Bin, pos: Pts, puff = 0): Pts {
  const n = w.meta.count as number, o = new Float32Array(n * 3), refs = w.refs as Uint16Array, ww = w.w as Int16Array | Float32Array, unit = ww instanceof Float32Array ? 1 : 1 / 8192, off = w.off as Int16Array;
  const s = (w.meta.scale as ([number, number, number] | null)[]).map((q, k) => (q ? Math.abs(pos[q[0] * 3 + k] - pos[q[1] * 3 + k]) * 10 / q[2] : 1) * (1 + puff) / 20000);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { let v = off[i * 3 + k] * s[k]; for (let j = 0; j < 3; j++) v += (pos[refs[i * 3 + j] * 3 + k] * ww[i * 3 + j]) * unit; o[i * 3 + k] = v; }
  return o;
}
/** Smooth directions for light to bounce off, shared across texture seams. */
export function normals(pos: Pts, vi: ArrayLike<number>, tri: ArrayLike<number>): Pts {
  const sum = new Float32Array(pos.length), out = new Float32Array(vi.length * 3);
  for (let t = 0; t < tri.length; t += 3) {
    const a = vi[tri[t]] * 3, b = vi[tri[t + 1]] * 3, c = vi[tri[t + 2]] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) { sum[q] += x; sum[q + 1] += y; sum[q + 2] += z; }
  }
  for (let i = 0; i < vi.length; i++) { const q = vi[i] * 3, l = Math.hypot(sum[q], sum[q + 1], sum[q + 2]) || 1; out[i * 3] = sum[q] / l; out[i * 3 + 1] = sum[q + 1] / l; out[i * 3 + 2] = sum[q + 2] / l; }
  return out;
}
/** What a face can do. Each is a mix of small muscle movements, and teeth, brows and lashes follow because they're fitted to the face. */
export const MOVES = ['smile', 'grin', 'talk', 'round', 'blink', 'raise', 'frown'] as const; export type Move = (typeof MOVES)[number];
const MIX: Record<Move, [string, number][]> = {
  smile: [['mouth-corner-puller', 0.6], ['mouth-elevation', 0.12], ['eye-left-slit', 0.16], ['eye-right-slit', 0.16]],
  grin: [['mouth-corner-puller', 0.5], ['mouth-parling', 0.55], ['mouth-upward-retraction', 0.18], ['eye-left-slit', 0.22], ['eye-right-slit', 0.22]],
  talk: [['mouth-open', 0.42], ['mouth-parling', 0.3]], round: [['mouth-pursing', 0.4], ['mouth-open', 0.12]], blink: [['eye-left-closure', 1], ['eye-right-closure', 1]],
  raise: [['eyebrows-left-up', 0.7], ['eyebrows-right-up', 0.7], ['eye-left-opened-up', 0.25], ['eye-right-opened-up', 0.25]], frown: [['eyebrows-left-down', 0.7], ['eyebrows-right-down', 0.7], ['mouth-depression', 0.25]],
};
export function faceMoves(shapes: Bin, p: PersonSpec, count: number): Record<Move, Pts> {
  const r = { african: 0, asian: 0, european: 0, ...(p.roots ?? { european: 1 }) }, kin = r.african >= r.asian && r.african >= r.european ? 'african' : r.asian > r.european ? 'asian' : 'caucasian';
  return Object.fromEntries(MOVES.map((m) => { const d = new Float32Array(count * 3); for (const [k, w] of MIX[m]) addShape(d, shapes, `expression/units/${kin}/${k}`, w); return [m, d]; })) as Record<Move, Pts>;
}
