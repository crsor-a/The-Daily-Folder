// Puts one person together: body, head, hair and clothes, each as a layer, then turns the lot into blocks.
import { makeBody, hand, skin, type Body, type Shape } from './body';
import { build, type Built, type Region } from './build';
import type { Bones } from './bones';
import { beard, hair, type Beard } from './hair';
import { makeHead, type Face, type Head, type Live } from './head';
import { close, field, noise, smooth, type Layer, type P3 } from './sdf';
import { PAINTS, type Paint } from './skin';
import type { Build, Manner } from './puppet';
import { bagTall, type Extra } from './trimmings';
import { dress, hemOf, hides, PRESS, type Outfit } from './wardrobe';

export type RGB = [number, number, number];
/** Everything needed to make someone, in numbers. The stylist writes these from a description. */
export interface Person { seed: number; shape: Shape; face: Face; tone: { skin: RGB; flush: RGB; lip: RGB; iris: RGB; white: RGB; hair: RGB; hair2: RGB; brow: RGB; lash: RGB }; hair: { cut: string; volume: number; grey: number }; beard?: Beard; stubble: number; freckles: number; outfit: Outfit; manner: Manner }
export interface Sculpt { built: Built; paints: Paint[]; bones: Bones; live: Live; tone: Person['tone']; height: number; extras: Extra[]; shape: Shape; manner: Manner; build: Build }
export const BLOCK = { body: 0.0052, head: 0.0026, hand: 0.0029, fine: 0.0027, bag: 0.0042 };

/** only: just some regions, for looking at a face quickly. */
export function sculpt(p: Person, only?: 'head'): Sculpt {
  const body = makeBody(p.shape), head = makeHead(body, p.face), paints: Paint[] = [], add = (x: Paint) => paints.push(x) - 1, T = p.tone;
  const SKIN = add({ a: T.skin, b: T.flush, r: 0.52, grain: 0.022, relief: 0.05, soft: 1 }), HAIR = add({ a: T.hair, b: T.hair2, r: 0.46, grain: 0.09, relief: 0.1, rim: 0.35 }), STUB = add({ a: T.skin.map((v, i) => v * 0.62 + T.hair[i] * 0.3) as RGB, b: T.skin, r: 0.62, grain: 0.05, soft: 0.7 }), BEARD = add({ a: T.brow, b: T.hair2, r: 0.55, grain: 0.1, relief: 0.12, rim: 0.3 });
  const l = head.live, U = head.unit, mo = head.to(...l.mouth), flush = (x: number, y: number, z: number): [number, number] => {
    const q = head.to(x, y, z), a = Math.abs(q[0]); let s = 0.1 + 0.05 * noise(q[0] * 40, q[1] * 40, q[2] * 40); s += 0.42 * Math.exp(-(((a - 0.043) / 0.02) ** 2) - ((q[1] + 0.024) / 0.017) ** 2) * (q[2] > 0.02 ? 1 : 0) + 0.35 * Math.exp(-((a / 0.012) ** 2) - ((q[1] + 0.037) / 0.01) ** 2) * (q[2] > 0.08 ? 1 : 0); if (a > 0.066 && q[2] < 0.02 && q[1] > -0.04) s += 0.35;
    if (p.freckles > 0 && noise(q[0] * 230, q[1] * 230, 5) > 0.62 - 0.2 * p.freckles && a < 0.055 && q[1] < 0.012 && q[1] > -0.05) s += 0.5;
    if (p.stubble > 0 && q[2] > -0.02) { const lipX = a / (l.mouthW / U), near = q[1] < mo[1] + 0.022 - 0.02 * Math.max(0, lipX - 1.2) + (a > 0.058 ? 0.03 : 0) && q[1] > -0.125, lips = lipX < 1.05 && q[1] < mo[1] + l.lipU / U && q[1] > mo[1] - l.lipL / U; if (near && !lips && noise(q[0] * 300, q[1] * 300, q[2] * 300) < p.stubble * 1.7 - 0.55) return [STUB, 0.2]; }
    return [SKIN, Math.min(1, s)];
  };
  const face: Layer = { name: 'head', ops: head.ops, mat: flush }, hands: Layer = { name: 'hands', ops: hand(body), mat: (x, y, z) => [SKIN, 0.16 + 0.1 * noise(x * 60, y * 60, z * 60)] };
  const hairs = hair(head, body, { cut: hides(p.outfit) ? 'none' : p.hair.cut, volume: p.hair.volume, mat: HAIR, grey: p.hair.grey, seed: p.seed % 97, hat: p.outfit.hat && PRESS[p.outfit.hat.kind] }), chin = p.beard ? beard(head, head.ops, p.beard, BEARD) : null, clothes = dress(p.outfit, body, head, add, p.seed, hairs ? [hairs] : []);
  const A = body.bones.at, tip = body.bones.tip, H = body.shape.height, up: Layer[] = [face, ...(hairs ? [hairs] : []), ...(chin ? [chin] : []), ...clothes.head];
  const feature = (x: number, y: number, z: number) => { const q = head.to(x, y, z); if (q[2] < 0.045) return 0; const a = Math.abs(q[0]), ex = l.eye[0] / U; if (Math.abs(a - ex) < (l.eyeW / U) * 1.2 && Math.abs(q[1]) < 0.0125) return q[0] > 0 ? 1 : 2; if (a < (l.mouthW / U) * 1.25 && Math.abs(q[1] - mo[1]) < 0.02) return 3; const b = head.to(...l.brow); if (Math.abs(a - b[0]) < l.browW / U && Math.abs(q[1] - b[1]) < 0.012) return q[0] > 0 ? 4 : 5; return 0; };
  const span = (ls: Layer[], lo: P3, hi: P3): [P3, P3] => { const a: P3 = [9, 9, 9], b: P3 = [-9, -9, -9]; for (const x of ls) for (const o of x.ops) if (o.how === 'add') for (let i = 0; i < 3; i++) { const m = (x.most ?? 0) + 0.02; a[i] = Math.min(a[i], o.lo[i] - m); b[i] = Math.max(b[i], o.hi[i] + m); } return [a.map((v, i) => Math.max(v, lo[i])) as P3, b.map((v, i) => Math.min(v, hi[i])) as P3]; };
  /** How far their clothes stick out at a height, arms not counted. */
  const out = (d: P3, y: number) => { const ls = bodyLayers.map((l) => ({ ...l, ops: l.ops.filter((o) => !o.chain.startsWith('arm') && o.chain !== 'cape') })); let r = 0.6; for (let i = 0; i < 60 && r > 0.05; i++) { const n = close(ls, d[0] * r, y, d[2] * r, 0.08), e = n.length ? field(n, d[0] * r, y, d[2] * r) : 0.08; if (e < 0.001) break; r -= Math.max(0.002, e * 0.8); } return r; };
  /** Under a shirt or a jacket the body gives way a little, so it never shows through. */
  const covered = !!(p.outfit.shirt || p.outfit.jumper || p.outfit.dress), under = p.outfit.dress ?? p.outfit.skirt, down = under ? Math.min(body.y.crotch - 0.02, hemOf(body, under.long) + 0.05) : body.y.crotch - 0.02, upTo = p.outfit.dress?.neck === 'strapless' ? body.y.chest + 0.06 : body.y.neck - 0.02;
  const bodyLayers: Layer[] = [{ name: 'skin', ops: skin(body), mat: (x, y, z) => [SKIN, 0.1 + 0.05 * noise(x * 40, y * 40, z * 40)], ...(covered ? { bump: (x: number, y: number) => (p.outfit.dress ? -0.01 - (p.outfit.dress.sleeve ? 0 : 0.014 * smooth(0.035, 0.07, Math.abs(x)) * smooth(body.y.armpit + 0.03, body.y.armpit, y)) : -0.004) * smooth(upTo, upTo - 0.045, y) * smooth(down, down + 0.06, y) * smooth(A.armL[0] + 0.05, A.armL[0] + 0.01, Math.abs(x)), most: 0 } : {}) }, ...clothes.body], [bl, bh] = span(bodyLayers, [-1.2, -0.02, -0.9], [1.2, H + 0.5, 0.9]), [hl, hh] = span(up, [-0.45, A.neck[1] - 0.52, -0.45], [0.45, H + 0.6, 0.45]);
  const regions: Region[] = [{ layers: bodyLayers, lo: bl, hi: bh, size: BLOCK.body, hull: [3, 5] }, { layers: up, lo: [hl[0], Math.max(hl[1], hairs && hairs.ops.some((o) => o.lo[1] < A.neck[1] - 0.05) ? hl[1] : A.neck[1] - 0.035), hl[2]], hi: hh, size: BLOCK.head, hull: [3, 6], thin: !!p.outfit.hat, feature, over: clothes.over }];
  const wrist = clothes.gloved ? null : hands, handL = [wrist, ...clothes.hands].filter((x): x is Layer => !!x);
  if (handL.length) for (const s of [1, -1]) { const c = [A.handL, tip.handL], lo = [0, 1, 2].map((i) => Math.min(...c.map((v) => v[i] * (i === 0 ? s : 1))) - 0.06) as P3, hi = [0, 1, 2].map((i) => Math.max(...c.map((v) => v[i] * (i === 0 ? s : 1))) + 0.06) as P3; regions.push({ layers: handL, lo, hi: [hi[0], Math.min(hi[1], A.handL[1] + 0.035), hi[2]], size: BLOCK.hand, hull: [3, 6] }); }
  { const [lo, hi] = span(clothes.fine, [-0.4, 0, -0.4], [0.4, H + 0.4, 0.6]); regions.push(clothes.fine.length ? { layers: clothes.fine, lo, hi, size: BLOCK.fine, hull: [2, 6], over: bodyLayers } : { layers: [], lo: [0, 0, 0], hi: [0.01, 0.01, 0.01], size: BLOCK.fine, hull: [2, 6] }); }
  if (clothes.bag.length) { const [lo, hi] = span(clothes.bag, [-2, -1, -1], [2, 2, 1]); regions.push({ layers: clothes.bag, lo, hi, size: BLOCK.bag, hull: [4, 8] }); }
  if (paints.length > PAINTS) throw new Error(`Too many materials on one person: ${paints.length}`);
  return { built: build(only ? [regions[1]] : regions, body.bones), paints, bones: body.bones, live: l, tone: T, height: H, extras: clothes.extras, shape: p.shape, manner: p.manner, build: { girth: Math.max(...[-0.05, 0, 0.045].map((d) => out([1, 0, 0], A.hips[1] + d * H))), front: out([0, 0, 1], (A.belly[1] + A.hips[1]) / 2), back: out([0, 0, -1], (A.belly[1] + A.hips[1]) / 2), tight: [p.outfit.dress, p.outfit.skirt].some((g) => g && g.long > 0.45 && (g.flare ?? 0) < 0.3), bag: p.outfit.bag?.kind, bagTall: bagTall(p.outfit.bag?.kind ?? ''), cape: !!p.outfit.cape } };
}
export type { Body, Head };
