// Turns a person's layers into blocks, and wraps them in a light skin that can bend.
// The blocks are never drawn one by one: the skin is a few thousand triangles, and the shader (skin.ts) looks up which block each pixel lands on.
// Only blocks on the surface are kept, so a whole person is about two megabytes.
import { clamp, close, FAR, field, layerAt, prune, smooth, top, type Chain, type F, type Layer, type Near, type P3 } from './sdf';
import { weigh, type Bones } from './bones';

/** One region at one block size: the head is finer than a coat. hull: how many blocks across one patch of skin is, close to and far away. */
export interface Region { layers: Layer[]; lo: P3; hi: P3; size: number; hull: [near: number, far: number, low?: number]; /** Has things in it thinner than a patch, like a hat's brim. */ thin?: boolean; /** Light is blocked from above by things outside this region too: a hat, a hood. */ over?: Layer[]; /** Which feature of the face a block belongs to, if any. */ feature?: (x: number, y: number, z: number) => number; /** The layer whose light should fall softly, as on a face: which way a block faces is read over a wider patch. */ gentle?: number }
export interface Hull { at: Float32Array; bone: Uint8Array; hold: Uint8Array; region: Uint8Array; near: Uint32Array; index: Uint32Array; /** How loosely each corner hangs, 0 to 15: the hem of a coat flies, a sleeve doesn't. */ loose: Uint8Array; /** Where each region's triangles begin. */ starts: number[]; /** Cloth across the gaps that open under an arm. Only somebody who acts lifts one that far. */ patch: Uint32Array; /** The same between a hem and the legs under it. Only a crowd needs it: its blocks are big enough for those gaps to show. */ hems: Uint32Array }
export interface Built { index: Uint16Array; bricks: Uint32Array; blocks: Uint16Array; regions: { lo: P3; size: number; n: P3; at: number }[]; hulls: [near: Hull, far: Hull, /** Far off, in a floor's reflection, and for shadows. */ low: Hull]; count: number; box: [P3, P3] }

const { abs, ceil, floor, max, min, round, sqrt } = Math, hypot = (a: number, b: number, c: number) => Math.sqrt(a * a + b * b + c * c);
const oct = (x: number, y: number, z: number) => { const s = abs(x) + abs(y) + abs(z) || 1; let a = x / s, b = y / s; if (z < 0) { const t = a; a = (1 - abs(b)) * (t < 0 ? -1 : 1); b = (1 - abs(t)) * (b < 0 ? -1 : 1); } return (round((a * 0.5 + 0.5) * 255) << 8) | round((b * 0.5 + 0.5) * 255); };

export function build(regions: Region[], bones: Bones): Built {
  const index: number[][] = [], heads: Built['regions'] = []; let bricksN = 1, base = 0; const BR: number[] = [0, 0, 0, 0], VX: number[] = []; const hulls: Part[][] = [[], [], []]; const box: [P3, P3] = [[9, 9, 9], [-9, -9, -9]];
  regions.forEach((R, ri) => {
    const s = R.size, B = 4 * s, lo = R.lo.map((v) => floor(v / B) * B) as P3, n = R.hi.map((v, i) => ceil((v - lo[i]) / B)) as P3, N = n[0] * n[1] * n[2], half = (B * sqrt(3)) / 2, mid = new Float32Array(N).fill(FAR), id = new Int32Array(N).fill(-1), val: Float32Array[] = [], who: Uint8Array[] = [], order = new Map(R.layers.map((l, i) => [l, i]));
    const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
    // First big cells, then small ones, then single blocks: only near the surface, and only with the steps that matter there
    const C = 4, out_ = half * 1.5 + s, in_ = half * 1.15 + s, nears = new Map<number, Near[]>();
    for (let K = 0; K < n[2]; K += C) for (let J = 0; J < n[1]; J += C) for (let I = 0; I < n[0]; I += C) {
      const h = (C * B) / 2, x = lo[0] + I * B + h, y = lo[1] + J * B + h, z = lo[2] + K * B + h, H = h * sqrt(3); let big = close(R.layers, x, y, z, H * 1.6 + out_); if (!big.length) continue; big = prune(big, x, y, z, H); const D = field(big, x, y, z), skip = D > H * 1.5 + out_ || D < -H * 1.5 - in_;
      for (let k = K; k < min(n[2], K + C); k++) for (let j = J; j < min(n[1], J + C); j++) for (let i = I; i < min(n[0], I + C); i++) {
        const a = at(i, j, k); if (skip) { mid[a] = D; continue; } const cx = lo[0] + (i + 0.5) * B, cy = lo[1] + (j + 0.5) * B, cz = lo[2] + (k + 0.5) * B, d = field(big, cx, cy, cz); mid[a] = d; if (d > out_ || d < -in_) continue; const nr = prune(big, cx, cy, cz, half); nears.set(a, nr);
        const v = new Float32Array(64), w = new Uint8Array(64); for (let q = 0; q < 64; q++) { v[q] = field(nr, lo[0] + (i * 4 + (q & 3) + 0.5) * s, lo[1] + (j * 4 + ((q >> 2) & 3) + 0.5) * s, lo[2] + (k * 4 + (q >> 4) + 0.5) * s); w[q] = top < 0 ? 0 : order.get(nr[top].layer)!; }
        id[a] = val.length; val.push(v); who.push(w);
      }
    }
    const V0 = n[0] * 4, V1 = n[1] * 4, V2 = n[2] * 4, V = [V0, V1, V2], n0 = n[0], n01 = n[0] * n[1], get = (x: number, y: number, z: number): number => { if (x < 0 || y < 0 || z < 0 || x >= V0 || y >= V1 || z >= V2) return FAR; const a = (x >> 2) + n0 * (y >> 2) + n01 * (z >> 2), b = id[a]; return b < 0 ? mid[a] : val[b][(x & 3) + 4 * (y & 3) + 16 * (z & 3)]; };
    /** Distance anywhere, from the middles of the small cells: rough, but good for how much light gets in. */
    const cap = new Float32Array(N); for (let a = 0; a < N; a++) cap[a] = min(mid[a], 0.3);
    const rough = (x: number, y: number, z: number) => { const p = (x - lo[0]) / B - 0.5, q = (y - lo[1]) / B - 0.5, r = (z - lo[2]) / B - 0.5, i = floor(p), j = floor(q), k = floor(r); if (i < 0 || j < 0 || k < 0 || i >= n[0] - 1 || j >= n[1] - 1 || k >= n[2] - 1) return 0.3; const u = p - i, v = q - j, w = r - k, a = i + n0 * j + n01 * k, b = a + n0, c = a + n01, d = b + n01; return ((cap[a] * (1 - u) + cap[a + 1] * u) * (1 - v) + (cap[b] * (1 - u) + cap[b + 1] * u) * v) * (1 - w) + ((cap[c] * (1 - u) + cap[c + 1] * u) * (1 - v) + (cap[d] * (1 - u) + cap[d + 1] * u) * v) * w; };
    const fine = (x: number, y: number, z: number) => { const p = (x - lo[0]) / s - 0.5, q = (y - lo[1]) / s - 0.5, r = (z - lo[2]) / s - 0.5, i = floor(p), j = floor(q), k = floor(r), u = p - i, v = q - j, w = r - k, m = (a: number) => (a > 0.05 ? 0.05 : a); return ((m(get(i, j, k)) * (1 - u) + m(get(i + 1, j, k)) * u) * (1 - v) + (m(get(i, j + 1, k)) * (1 - u) + m(get(i + 1, j + 1, k)) * u) * v) * (1 - w) + ((m(get(i, j, k + 1)) * (1 - u) + m(get(i + 1, j, k + 1)) * u) * (1 - v) + (m(get(i, j + 1, k + 1)) * (1 - u) + m(get(i + 1, j + 1, k + 1)) * u) * v) * w; };
    const near1 = (x: number, y: number, z: number) => min(0.05, get(floor((x - lo[0]) / s), floor((y - lo[1]) / s), floor((z - lo[2]) / s)));
    const over = R.over ?? [], shade = (x: number, y: number, z: number) => { let d = rough(x, y, z); if (over.length) { const c = close(over, x, y, z, 0.12); if (c.length) d = min(d, field(c, x, y, z)); } return d; };

    const idx: number[] = new Array(N).fill(0); let first = VX.length / 4;
    const rec = new Map<number, number>();
    for (let a = 0; a < N; a++) {
      const b = id[a]; if (b < 0) continue; const v = val[b], bi = a % n[0], bj = floor(a / n[0]) % n[1], bk = floor(a / (n[0] * n[1])); let m0 = 0, m1 = 0; const start = VX.length / 4;
      for (let q = 0; q < 64; q++) {
        if (v[q] >= 0) continue; const x = bi * 4 + (q & 3), y = bj * 4 + ((q >> 2) & 3), z = bk * 4 + (q >> 4), px = get(x + 1, y, z), nx = get(x - 1, y, z), py = get(x, y + 1, z), ny = get(x, y - 1, z), pz = get(x, y, z + 1), nz = get(x, y, z - 1); if (px < 0 && nx < 0 && py < 0 && ny < 0 && pz < 0 && nz < 0) continue;
        if (q < 32) m0 |= 1 << q; else m1 |= 1 << (q - 32); const X = lo[0] + (x + 0.5) * s, Y = lo[1] + (y + 0.5) * s, Z = lo[2] + (z + 0.5) * s, c = (p: number) => min(p, 3 * s); let gx = c(px) - c(nx), gy = c(py) - c(ny), gz = c(pz) - c(nz); if (who[b][q] === R.gentle) { const w = 2.6 * s; gx = fine(X + w, Y, Z) - fine(X - w, Y, Z); gy = fine(X, Y + w, Z) - fine(X, Y - w, Z); gz = fine(X, Y, Z + w) - fine(X, Y, Z - w); } const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
        // How much light gets in here from all round, and how much from above: the sculpture's own shadows
        let o = 0; const e = s * 2.2; for (const [h, w] of [[1, 0.34], [2.4, 0.26]] as const) o += w * max(0, 1 - (fine(X + gx * h * e, Y + gy * h * e, Z + gz * h * e)) / (h * e * 0.8)); for (const [h, w] of [[0.035, 0.3], [0.08, 0.26]] as const) o += w * max(0, 1 - shade(X + gx * h, Y + gy * h, Z + gz * h) / (h * 0.75));
        let u = 1; const ux = gx * 0.5, uy = 1, uz = gz * 0.5 + 0.12; for (const h of [2.5 * s, 5 * s, 0.03, 0.055, 0.09, 0.14]) { const d = h < 0.03 ? near1(X + ux * h + gx * s, Y + uy * h + gy * s, Z + uz * h + gz * s) : shade(X + ux * h, Y + uy * h, Z + uz * h); u = min(u, max(0, (d / h) * 1.7 + 0.22)); }
        const L = R.layers[who[b][q]], [mt, sh] = typeof L.mat === 'number' ? [L.mat, 0] : L.mat(X, Y, Z, v[q]);
        rec.set(x + V[0] * (y + V[1] * z), VX.length / 4 - first); VX.push((mt << 8) | round(min(1, max(0, sh)) * 255), oct(gx, gy, gz), (round(max(0, 1 - o) * 255) << 8) | round(u * 255), R.feature ? R.feature(X, Y, Z) : 0);
        box[0] = [min(box[0][0], X), min(box[0][1], Y), min(box[0][2], Z)]; box[1] = [max(box[1][0], X), max(box[1][1], Y), max(box[1][2], Z)];
      }
      if (m0 || m1) { idx[a] = bricksN++; BR.push(m0 >>> 0, m1 >>> 0, start, 0); }
    }
    heads.push({ lo, size: s, n, at: base }); base += N; index.push(idx);
    const nearest = (p: P3, g: P3) => { for (let h = -2; h < 5; h += 0.5) { const x = floor((p[0] - g[0] * h * s - lo[0]) / s), y = floor((p[1] - g[1] * h * s - lo[1]) / s), z = floor((p[2] - g[2] * h * s - lo[2]) / s), r = rec.get(x + V[0] * (y + V[1] * z)); if (r !== undefined) return first + r; } for (let r = 1; r < 4; r++) for (let q = 0; q < (2 * r + 1) ** 3; q++) { const w = 2 * r + 1, x = floor((p[0] - lo[0]) / s) + (q % w) - r, y = floor((p[1] - lo[1]) / s) + (floor(q / w) % w) - r, z = floor((p[2] - lo[2]) / s) + floor(q / w / w) - r, k = rec.get(x + V[0] * (y + V[1] * z)); if (k !== undefined) return first + k; } return first; };
    R.hull.forEach((h, i) => { if (h) hulls[i].push(wrap({ lo, V, s, fine, get: R.thin ? (x, y, z) => get(x, y, z) - 0.3 * h * s : get, ops: (p) => { const a = at(...(p.map((v, q) => min(n[q] - 1, max(0, floor((v - lo[q]) / B)))) as P3)); return nears.get(a) ?? close(R.layers, p[0], p[1], p[2], 0.03); } }, ri, h, bones, nearest)); });
  });
  if (bricksN > 65535) throw new Error(`Too many blocks for one person: ${bricksN} groups`);
  return { index: Uint16Array.from(index.flat()), bricks: Uint32Array.from(BR), blocks: Uint16Array.from(VX), regions: heads, hulls: [join(hulls[0]), join(hulls[1]), join(hulls[2])], count: VX.length / 4, box };
}

// ————— the skin —————
interface Part { /** Corners that only the cloth under an arm uses. */ sewn: Set<number>; patch: number[]; hems: number[]; loose: number[]; limb: string[]; at: number[]; bone: number[]; hold: number[]; region: number; near: number[]; index: number[] }
function join(ps: Part[]): Hull { let o = 0; const index: number[] = [], starts: number[] = [], patch: number[] = [], hems: number[] = []; for (const p of ps) { starts.push(index.length); for (const i of p.index) index.push(i + o); for (const i of p.patch) patch.push(i + o); for (const i of p.hems) hems.push(i + o); o += p.near.length; } return { at: Float32Array.from(ps.flatMap((p) => p.at)), bone: Uint8Array.from(ps.flatMap((p) => p.bone)), hold: Uint8Array.from(ps.flatMap((p) => p.hold)), region: Uint8Array.from(ps.flatMap((p) => p.near.map((_, i) => p.region + (p.sewn.has(i) ? 8 : 0)))), near: Uint32Array.from(ps.flatMap((p) => p.near)), loose: Uint8Array.from(ps.flatMap((p) => p.loose)), index: Uint32Array.from(index), patch: Uint32Array.from(patch), hems: Uint32Array.from(hems), starts }; }
interface Grid { lo: P3; V: number[]; s: number; get: (x: number, y: number, z: number) => number; fine: F; ops: (p: P3) => Near[] }
/** A smooth surface through the blocks, in patches h blocks wide ("surface nets"), pulled exactly onto them, with each corner tied to the bones it follows. */
function wrap(G: Grid, region: number, h: number, bones: Bones, nearest: (p: P3, g: P3) => number): Part {
  const { s, fine } = G, c = h * s, lo = G.lo.map((v) => v - 2 * c + s / 2) as P3, n = G.V.map((v) => ceil(v / h) + 4) as P3, val = new Float32Array(n[0] * n[1] * n[2]), at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k), out: Part = { sewn: new Set(), patch: [], hems: [], loose: [], limb: [], at: [], bone: [], hold: [], region, near: [], index: [] };
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) val[at(i, j, k)] = G.get((i - 2) * h, (j - 2) * h, (k - 2) * h);
  const vid = new Map<number, number>(), bare: Rim[] = [], legs: Tear[] = [];
  const vertex = (i: number, j: number, k: number): number => {
    const key = at(i, j, k), old = vid.get(key); if (old !== undefined) return old; let x = 0, y = 0, z = 0, m = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const e = a | b, da = val[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))], db = val[at(i + (e & 1), j + ((e >> 1) & 1), k + (e >> 2))]; if (da < 0 === db < 0) continue; const t = clamp(da / (da - db)); x += i + (a & 1) + (b === 1 ? t : 0); y += j + ((a >> 1) & 1) + (b === 2 ? t : 0); z += k + (a >> 2) + (b === 4 ? t : 0); m++; }
    let p: P3 = [lo[0] + (x / m) * c, lo[1] + (y / m) * c, lo[2] + (z / m) * c], g: P3 = [0, 1, 0]; const from = p, e = s;
    for (let q = 0; q < 3; q++) { const d = fine(p[0], p[1], p[2]), a = fine(p[0] + e, p[1], p[2]) - fine(p[0] - e, p[1], p[2]), b = fine(p[0], p[1] + e, p[2]) - fine(p[0], p[1] - e, p[2]), f = fine(p[0], p[1], p[2] + e) - fine(p[0], p[1], p[2] - e), l = hypot(a, b, f) || 1; g = [a / l, b / l, f / l]; const go = q === 2 ? -0.35 * s : max(-c * 0.35, min(c * 0.35, d * 0.8)); p = [p[0] - g[0] * go, p[1] - g[1] * go, p[2] - g[2] * go]; if (hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]) > c * 0.8) { p = from; break; } }
    const nr = G.ops(p); let w = { bone: [0, 0, 0, 0], hold: [255, 0, 0, 0] }, limb: Chain = 'torso'; if (nr.length) { field(nr, p[0] - g[0] * s, p[1] - g[1] * s, p[2] - g[2] * s); limb = chain(nr[max(0, top)], p); w = weigh(bones, p, limb); } const v = out.near.length; out.at.push(...p); out.bone.push(...w.bone); out.hold.push(...w.hold); out.near.push(nearest(p, g)); out.limb.push(limb); out.loose.push(limb === 'skirt' || limb === 'cape' ? Math.round(15 * smooth(bones.at.hips[1] - 0.02, bones.at.hips[1] - 0.42 * bones.height * 0.8, p[1])) : 0); vid.set(key, v); return v;
  };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const d = val[at(i, j, k)] < 0; for (let a = 0; a < 3; a++) { const e = val[at(i + (a === 0 ? 1 : 0), j + (a === 1 ? 1 : 0), k + (a === 2 ? 1 : 0))] < 0; if (d === e) continue; const q = a === 0 ? [[0, 0, 0], [0, -1, 0], [0, -1, -1], [0, 0, -1]] : a === 1 ? [[0, 0, 0], [0, 0, -1], [-1, 0, -1], [-1, 0, 0]] : [[0, 0, 0], [-1, 0, 0], [-1, -1, 0], [0, -1, 0]], v = q.map(([x, y, z]) => vertex(i + x, j + y, k + z)); if (torn(out, v, bones)) { rims(out, v, bare); tears(out, v, legs); continue; } if (d) out.index.push(v[0], v[1], v[2], v[0], v[2], v[3]); else out.index.push(v[0], v[2], v[1], v[0], v[3], v[2]); }
  }
  underarms(out, bare, bones); mend(out, legs, bones);
  return out;
}
/** Where two limbs merely touch as they are sculpted, the skin is left open, so they can part. */
function torn(o: Part, v: number[], b: Bones): boolean {
  const kind = (c: string) => (c === 'legL' || c === 'footL' ? 1 : c === 'legR' || c === 'footR' ? 2 : c === 'armL' || c === 'handL' || c === 'palmL' ? 4 : c === 'armR' || c === 'handR' || c === 'palmR' ? 8 : /^f\d/.test(c) ? 16 << Number(c[1]) : 16); let k = 0, y = -9; for (const i of v) { k |= kind(o.limb[i]); y = max(y, o.at[i * 3 + 1]); }
  const f = k >> 5; if (f && !(f & (f - 1))) return false; if (f) return v.some((i) => { const c = o.limb[i], J = c[0] === 'f' ? b.fingers![c.endsWith('L') ? 'L' : 'R'][Number(c[1]) - 1] : null; return !!J && hypot(o.at[i * 3] - J[0][0], o.at[i * 3 + 1] - J[0][1], o.at[i * 3 + 2] - J[0][2]) > 0.027; });   // fingers part from a little way past the knuckle
  if ((k & 3) === 3) return y < b.at.thighL[1] - 0.036 * b.height - 0.013; if (k & 3 && k & 28) return y < b.at.thighL[1] - 0.16; return !!(k & 12) && !!(k & 16) && y < b.at.armL[1] - 0.13;
}
/** An edge that's left bare where a sleeve parts from the side it was sculpted against. */
interface Rim { side: 'armL' | 'armR'; sleeve: boolean; a: number; b: number }
function rims(o: Part, v: number[], list: Rim[]) { const isArm = (i: number) => o.limb[i] === 'armL' || o.limb[i] === 'armR', arm = v.find(isArm); if (arm === undefined || !v.some((i) => o.limb[i] === 'torso' || o.limb[i] === 'skirt')) return; for (let i = 0; i < 4; i++) { const a = v[i], b = v[(i + 1) % 4]; if (a !== b && isArm(a) === isArm(b)) list.push({ side: o.limb[arm] as Rim['side'], sleeve: isArm(a), a, b }); } }
/** Where a sleeve and a side touched there was never any cloth. This lays some: across each bare rim, front to back, a sleeve's worth on the sleeve and a side's worth on the side. */
function underarms(o: Part, list: Rim[], b: Bones) {
  for (const side of ['armL', 'armR'] as const) for (const sleeve of [true, false]) {
    const edges = list.filter((r) => r.side === side && r.sleeve === sleeve); if (edges.length < 4) continue; const H = 0.022, bin = (i: number) => floor(o.at[i * 3 + 1] / H), sum = new Map<number, number[]>(), mid = new Map<number, number>(), out = (side === 'armL' ? 1 : -1) * (sleeve ? -1 : 1);
    for (const e of edges) for (const i of [e.a, e.b]) { const k = bin(i), t = sum.get(k) ?? [0, 0, 0, 0]; for (let j = 0; j < 3; j++) t[j] += o.at[i * 3 + j]; t[3]++; sum.set(k, t); }
    const spine = (k: number, like: number) => { const had = mid.get(k); if (had !== undefined) return had; const t = sum.get(k)!, p = [t[0] / t[3], t[1] / t[3], t[2] / t[3]] as P3, w = weigh(b, p, sleeve ? side : 'torso'), n = o.near.length; o.at.push(...p); o.bone.push(...w.bone); o.hold.push(...w.hold); o.near.push(o.near[like]); o.loose.push(0); o.limb.push(o.limb[like]); o.sewn.add(n); mid.set(k, n); return n; };
    const tri = (x: number, y: number, z: number) => { if (x === y || y === z || x === z) return; const P = [x, y, z].map((i) => o.at.slice(i * 3, i * 3 + 3)), nx = (P[1][1] - P[0][1]) * (P[2][2] - P[0][2]) - (P[1][2] - P[0][2]) * (P[2][1] - P[0][1]); if (nx * out > 0) o.patch.push(x, y, z); else o.patch.push(y, x, z); };   // the sewn corner goes last: that's the one the shader asks
    for (const e of edges) { const p = spine(bin(e.a), e.a), q = spine(bin(e.b), e.b); tri(e.a, e.b, q); tri(e.a, q, p); }
  }
}
/** The same for legs, against whatever hangs round them. own: whose edge it is. */
interface Tear { hole: string; own: Chain; a: number; b: number }
const lower = (c: string) => (c === 'legL' || c === 'footL' ? 'L' : c === 'legR' || c === 'footR' ? 'R' : c === 'skirt' || c === 'torso' ? 'cloth' : '');
function tears(o: Part, v: number[], list: Tear[]) { const k = v.map((i) => lower(o.limb[i])), leg = k.find((c) => c === 'L' || c === 'R'); if (!leg || k.includes('') || !k.includes('cloth')) return; for (let i = 0; i < 4; i++) { const a = v[i], b = v[(i + 1) % 4]; if (a !== b && k[i] === k[(i + 1) % 4]) list.push({ hole: k[i] === 'cloth' ? `cloth${leg}` : k[i], own: o.limb[a] as Chain, a, b }); } }
function mend(o: Part, list: Tear[], b: Bones) {
  for (const hole of new Set(list.map((t) => t.hole))) {
    const edges = list.filter((t) => t.hole === hole), H = 0.05, bin = (i: number) => floor(o.at[i * 3 + 1] / H), sum = new Map<number, number[]>(), mid = new Map<number, number>(); if (edges.length < 4) continue;
    for (const e of edges) for (const i of [e.a, e.b]) { const k = bin(i), t = sum.get(k) ?? [0, 0, 0, 0]; for (let j = 0; j < 3; j++) t[j] += o.at[i * 3 + j]; t[3]++; sum.set(k, t); }
    const middle = (i: number, own: Chain) => { const k = bin(i), had = mid.get(k); if (had !== undefined) return had; const t = sum.get(k)!, p = [t[0] / t[3], t[1] / t[3], t[2] / t[3]] as P3, w = weigh(b, p, own), n = o.near.length; o.at.push(...p); o.bone.push(...w.bone); o.hold.push(...w.hold); o.near.push(o.near[i]); o.loose.push(0); o.limb.push(own); o.sewn.add(n); mid.set(k, n); return n; };
    for (const e of edges) { const p = middle(e.a, e.own), q = middle(e.b, e.own); o.hems.push(e.a, e.b, q); if (p !== q) o.hems.push(e.a, q, p); }
  }
}
/** Which limb this spot of a layer belongs to: the nearest thing it was made from. */
function chain(n: Near, p: P3): Chain { let best = 9, c: Chain = 'torso'; for (const o of n.ops) if (o.how === 'add') { const d = o.f(p[0], p[1], p[2]); if (d < best) { best = d; c = o.chain; } } return c; }
export { layerAt };
