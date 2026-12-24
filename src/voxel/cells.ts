// Draws a big place in pieces, so the graphics card isn't handed what nobody can see: what is out of the picture, and the sides of
// blocks that face away. The picture is the same to the pixel. Turned on with `split: true` when loading a place; pieces that move stay whole.
import * as THREE from 'three';

const SIZE = 4200, FEW = 1500, SLACK = 0.06;   // triangles in a piece; fewer blocks than this at one angle aren't worth pieces of their own; metres of doubt about where a face is
/** The six ways a block's side can face, −x +x −y +y −z +z, in an order where any three that can be seen at once stand side by side. So one stretch of the list always does, and a piece is still one draw. */
const ORDER = [0, 3, 4, 1, 3, 5, 0, 2, 4, 1, 2, 5];

/** Splits things into groups that sit close together. */
function clumps(ids: Uint32Array, at: Float32Array, most: number, out: Uint32Array[] = []): Uint32Array[] {
  if (ids.length <= most) { if (ids.length) out.push(ids); return out; }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of ids) for (let a = 0; a < 3; a++) { const v = at[i * 3 + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
  const d = hi.map((v, a) => v - lo[a]), a = d[0] >= d[1] && d[0] >= d[2] ? 0 : d[2] >= d[1] ? 2 : 1; if (d[a] < 0.01) { out.push(ids); return out; }
  const s = ids.slice().sort((p, q) => at[p * 3 + a] - at[q * 3 + a] || p - q), m = s.length >> 1; clumps(s.subarray(0, m).sort(), at, most, out); return clumps(s.subarray(m).sort(), at, most, out);
}
/** The same points, a different list of triangles. */
function share(g: THREE.BufferGeometry, idx: Uint32Array): THREE.BufferGeometry {
  const o = new THREE.BufferGeometry(), p = g.attributes.position.array, b = new THREE.Box3(), v = new THREE.Vector3(); for (const [n, a] of Object.entries(g.attributes)) o.setAttribute(n, a); o.setIndex(new THREE.BufferAttribute(idx, 1));
  for (const i of idx) b.expandByPoint(v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); o.boundingBox = b; o.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); o.boundingSphere.radius += SLACK; return o;
}
const eye = new THREE.Vector3(), way = new THREE.Vector3(), inv = new THREE.Matrix4();

/** One piece made of blocks that all stand at one angle: knows which of its sides a camera can see. */
class Piece {
  private from = new Uint32Array(ORDER.length + 1); private near = new Float32Array(6).fill(1e9); private far = new Float32Array(6).fill(-1e9); private best = new Map<number, [number, number]>(); readonly geometry: THREE.BufferGeometry;
  constructor(g: THREE.BufferGeometry, quads: Uint32Array, private turn: number, facing: Uint8Array) {
    const all = g.index!.array, p = g.attributes.position.array, by: number[][] = [[], [], [], [], [], []], c = Math.cos(turn), s = Math.sin(turn);
    for (const q of quads) { const f = facing[q], a = f >> 1, x = p[q * 12], z = p[q * 12 + 2], k = a === 0 ? x * c - z * s : a === 1 ? p[q * 12 + 1] : x * s + z * c; by[f].push(q); if (k < this.near[f]) this.near[f] = k; if (k > this.far[f]) this.far[f] = k; }
    const idx = new Uint32Array(ORDER.reduce((n, f) => n + by[f].length * 6, 0)); let o = 0; ORDER.forEach((f, i) => { this.from[i] = o; for (const q of by[f]) for (let k = 0; k < 6; k++) idx[o++] = all[q * 6 + k]; }); this.from[ORDER.length] = o; this.geometry = share(g, idx);
  }
  /** Points the draw at the sides this camera sees. */
  aim(m: THREE.Object3D, cam: THREE.Camera, side: THREE.Side) {
    inv.copy(m.matrixWorld).invert(); const flat = (cam as THREE.OrthographicCamera).isOrthographicCamera, c = Math.cos(this.turn), s = Math.sin(this.turn), v = flat ? way.setFromMatrixColumn(cam.matrixWorld, 2).transformDirection(inv) : eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv), e = [v.x * c - v.z * s, v.y, v.x * s + v.z * c]; let want = 0;
    for (let f = 0; f < 6; f++) {
      const a = f >> 1, up = !!(f & 1), k = e[a]; let on: boolean;
      if (side === THREE.DoubleSide) on = !flat || (Math.abs(k) > 1e-3 && k > 0 === up);   // looking along the grid at closed shapes: the near side hides the far one
      else { const out = up === (side === THREE.FrontSide); on = flat ? (out ? k > -1e-3 : k < 1e-3) : out ? k > this.near[f] - SLACK : k < this.far[f] + SLACK; }
      if (on && this.near[f] < 1e8) want |= 1 << f;
    }
    const [from, n] = this.stretch(want); this.geometry.setDrawRange(from, n);
  }
  private stretch(want: number): [number, number] {
    const had = this.best.get(want); if (had) return had; let best: [number, number] = [0, want ? this.from[ORDER.length] : 0];
    if (want) for (let i = 0; i < ORDER.length; i++) for (let j = i, have = 0; j < ORDER.length; j++) { have |= 1 << ORDER[j]; if ((have & want) === want) { const n = this.from[j + 1] - this.from[i]; if (n < best[1]) best = [this.from[i], n]; break; } }
    this.best.set(want, best); return best;
  }
}
/** Blocks, in pieces. */
export function splitBlocks(g: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh[] {
  const p = g.attributes.position.array, n = g.attributes.normal.array, N = g.index!.count / 6, mid = new Float32Array(N * 3), angle = new Int16Array(N), facing = new Uint8Array(N), at = new Map<number, number[]>();
  for (let q = 0; q < N; q++) {
    for (let a = 0; a < 3; a++) mid[q * 3 + a] = (p[q * 12 + a] + p[q * 12 + 6 + a]) / 2; const x = n[q * 16], y = n[q * 16 + 1], z = n[q * 16 + 2];
    if (Math.abs(y) > 90) { facing[q] = y > 0 ? 3 : 2; angle[q] = -1; } else { const e = q * 12, l = [p[e + 3] - p[e], p[e + 5] - p[e + 2]], r = [p[e + 6] - p[e + 3], p[e + 8] - p[e + 5]], f = Math.hypot(...l) > Math.hypot(...r) ? l : r, t = Math.atan2(-f[1], f[0]) * 180 / Math.PI, k = ((Math.round(t * 10) % 900) + 900) % 900, c = Math.cos(k * Math.PI / 1800), s = Math.sin(k * Math.PI / 1800), X = x * c - z * s, Z = x * s + z * c; angle[q] = k; facing[q] = Math.abs(X) > Math.abs(Z) ? (X > 0 ? 1 : 0) : Z > 0 ? 5 : 4; }
  }
  for (let q = 0; q < N; q++) { const k = angle[q] < 0 ? 0 : angle[q]; const l = at.get(k); if (l) l.push(q); else at.set(k, [q]); }   // tops and undersides are the same at any angle
  const out: THREE.Mesh[] = [], odd: number[] = [];
  for (const [k, qs] of at) { if (k && qs.length * 2 < FEW) { odd.push(...qs); continue; } for (const c of clumps(new Uint32Array(qs), mid, SIZE / 2)) { const piece = new Piece(g, c, (k * Math.PI) / 1800, facing), m = new THREE.Mesh(piece.geometry, material); m.onBeforeRender = (_r, _s, cam, _g, mat) => piece.aim(m, cam, mat.side); m.onBeforeShadow = (_r, _o, _c, cam, _g, mat) => piece.aim(m, cam, mat.side); out.push(m); } }
  if (odd.length) { const all = g.index!.array; for (const c of clumps(new Uint32Array(odd), mid, SIZE / 2)) { const idx = new Uint32Array(c.length * 6); c.forEach((q, i) => idx.set(all.subarray(q * 6, q * 6 + 6), i * 6)); out.push(new THREE.Mesh(share(g, idx), material)); } }
  return out;
}
/** Smooth things, in pieces. */
export function splitSmooth(g: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh[] {
  const p = g.attributes.position.array, all = g.index!.array, N = all.length / 3, mid = new Float32Array(N * 3); for (let t = 0; t < N; t++) for (let a = 0; a < 3; a++) mid[t * 3 + a] = (p[all[t * 3] * 3 + a] + p[all[t * 3 + 1] * 3 + a] + p[all[t * 3 + 2] * 3 + a]) / 3;
  return clumps(Uint32Array.from({ length: N }, (_, i) => i), mid, SIZE).map((c) => { const idx = new Uint32Array(c.length * 3); c.forEach((t, i) => { idx[i * 3] = all[t * 3]; idx[i * 3 + 1] = all[t * 3 + 1]; idx[i * 3 + 2] = all[t * 3 + 2]; }); return new THREE.Mesh(share(g, idx), material); });
}
