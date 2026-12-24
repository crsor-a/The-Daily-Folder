// Opens a packed room (made by tools/voxel) and lays its rectangles out as ordinary triangles.
import * as THREE from 'three';

export interface PackedVol { vx: number; L: number; lo: number[]; n: number[]; turn: number; at: number[]; part: string }
/** What the baking tools say about a place besides its shape. Written by tools/voxel/scene.py; see the methods of the same names there. */
export interface Look { exposure?: number | 'auto'; /** Brighter (+) or darker (−) than the eye would settle on by itself, in stops. */ stops?: number; box?: [number[], number[]]; eye?: number[]; mirror?: number; roof?: { x: [number, number]; z: [number, number]; y: number }; above?: number; view?: number; city?: [number, number, number]; focus?: [number, number, number]; pictures?: number }
export interface Glass { w: number; h: number; at: number[]; turn: number; bay?: number; first?: number; mirror?: number; spill?: boolean; /** Degrees it leans back from upright, for a glass roof. */ lean?: number }
export type Like = 'steady' | 'candle' | 'fire' | 'flash' | 'day' | 'dusk' | 'broken';
export interface How { like: Like; colour: [number, number, number]; level: number; phase: number }
export interface Screen { at: number[]; turn: number; tilt: number; size: [number, number] }
export interface PackedShot { at: number[]; to?: number[]; turn?: [number, number]; fov: number; wide: number }
export interface Packed {
  kind: 'room' | 'open' | 'prop'; draft?: boolean; /** The materials' names; a block's number is its place in this list, from 1. */ mats: string[]; place?: Look; windows?: Glass[]; panes?: Glass[]; how?: Record<string, How>; fires?: { a: number[]; b: number[]; h: number }[]; screens?: Record<string, Screen>; shots?: Record<string, PackedShot>;
  shades?: [number[], number[]][]; grown?: { kind: string; tall: number; at: number[][] }[]; beacons?: { at: number[]; cd: number; colour: number[]; group: string }[];
  name: string; atlas: [number, number]; light: [number, number]; mu: number; top: number[]; groups: string[]; vols: PackedVol[]; meshes: [number, string, number, number, number, number][]; probes?: { lo: number[]; step: number[]; n: number[] }; [extra: string]: unknown }
export interface Raw { head: Packed; rects: Int16Array; count: number; get<T>(name: string): T | null }

/** Fields of one rectangle: volume, direction, layer, u, v, w, h, material, convex sides, its corner in the colour picture, and its corner in the light picture. */
export const FIELDS = 13;
const TYPES: Record<string, any> = { int16: Int16Array, uint8: Uint8Array, int8: Int8Array, uint32: Uint32Array, float32: Float32Array };

export async function open(url: string): Promise<Raw> {
  const res = await fetch(url); if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`);
  let buf = await res.arrayBuffer();
  // Some hosts unpack .gz contents on the way; look before unpacking again
  if (new Uint8Array(buf, 0, 1)[0] === 0x1f) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(buf, 4, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))) as Packed & { arrays: Record<string, [string, number, number]> }, base = 8 + n;
  const get = (k: string) => { const a = head.arrays[k]; return a ? new TYPES[a[0]](buf, base + a[1], a[2]) : null; };
  const packed = get('rects') as Int16Array, F = FIELDS, count = packed.length / F, rects = new Int16Array(packed.length);
  for (let f = 0; f < F; f++) { let v = 0; for (let i = 0; i < count; i++) { v = (v + packed[f * count + i]) << 16 >> 16; rects[i * F + f] = v; } }
  return { head, rects, count, get: get as Raw['get'] };
}

const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Triangles for every rectangle of the given part. Fixed blocks come out in room space, moving ones round their own origin. */
export function blockGeometry(raw: Raw, part: string): THREE.BufferGeometry | null {
  const { head, rects, count } = raw, mine: number[] = []; for (let i = 0; i < count; i++) if (head.vols[rects[i * FIELDS]].part === part) mine.push(i);
  if (!mine.length) return null;
  const N = mine.length * 4, pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), grow = new Int8Array(N * 4), slope = new Int8Array(N * 4), bend = raw.get<Int8Array>('bend'), cu = new Float32Array(N * 2), lu = new Float32Array(N * 2), rect = new Int16Array(N * 4), info = new Uint8Array(N * 4), idx = new Uint32Array(mine.length * 6), p = [0, 0, 0], g = [0, 0, 0], q = [0, 0, 0];
  const from = part ? head.vols.find((v) => v.part === part)!.at : [0, 0, 0];   // a piece is measured from where its first volume stands
  const turn = head.vols.map((v) => { const t = v.turn * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return (x: number[], at: boolean, o: number[]) => { const k = at ? 1 : 0; o[0] = x[0] * c + x[2] * s + (v.at[0] - from[0]) * k; o[1] = x[1] + (v.at[1] - from[1]) * k; o[2] = -x[0] * s + x[2] * c + (v.at[2] - from[2]) * k; }; });
  mine.forEach((r, i) => {
    const o = r * FIELDS, vi = rects[o], v = head.vols[vi], dir = rects[o + 1], a = dir >> 1, s = dir & 1, b = (a + 1) % 3, c = (a + 2) % 3, k = rects[o + 2], u = rects[o + 3], w0 = rects[o + 4], w = rects[o + 5], h = rects[o + 6], lu0 = Math.floor((u + v.lo[b]) / v.L), lv0 = Math.floor((w0 + v.lo[c]) / v.L);
    for (let e = 0; e < 4; e++) {
      const [du, dv] = CORNERS[s ? e : 3 - e], j = i * 4 + e; p[a] = (k + s + v.lo[a]) * v.vx; p[b] = (u + du * w + v.lo[b]) * v.vx; p[c] = (w0 + dv * h + v.lo[c]) * v.vx; turn[vi](p, true, q); pos.set(q, j * 3);
      g[a] = s ? 127 : -127; g[b] = g[c] = 0; turn[vi](g, false, q); nor.set([q[0], q[1], q[2], 0], j * 4); const x = bend ? bend[r] : 0, y = bend ? bend[count + r] : 0, z = bend ? bend[2 * count + r] : 0; if (x || y || z) turn[vi]([x, y, z], false, q); slope.set([q[0], q[1], q[2], 0], j * 4); g[a] = 0; g[b] = du ? 90 : -90; g[c] = dv ? 90 : -90; turn[vi](g, false, q); grow.set([q[0], q[1], q[2], 0], j * 4);
      cu[j * 2] = (rects[o + 9] + 1 + du * w) / head.atlas[0]; cu[j * 2 + 1] = (rects[o + 10] + 1 + dv * h) / head.atlas[1]; lu[j * 2] = (rects[o + 11] + 1 + (u + v.lo[b] + du * w) / v.L - lu0) / head.light[0]; lu[j * 2 + 1] = (rects[o + 12] + 1 + (w0 + v.lo[c] + dv * h) / v.L - lv0) / head.light[1]; rect.set([du * w, dv * h, w, h], j * 4); info.set([rects[o + 7], rects[o + 8], dir, 0], j * 4);
    }
    const j = i * 4; idx.set([j, j + 1, j + 2, j, j + 2, j + 3], i * 6);
  });
  const G = new THREE.BufferGeometry(), at = (n: string, d: any, k: number, norm = false) => G.setAttribute(n, new THREE.BufferAttribute(d, k, norm));
  at('position', pos, 3); at('normal', nor, 4, true); at('grow', grow, 4, true); at('slope', slope, 4, true); at('cu', cu, 2); at('lu', lu, 2); at('rect', rect, 4); at('info', info, 4); G.setIndex(new THREE.BufferAttribute(idx, 1)); return G;
}
/** The smooth things: one mesh per part, with the light it was baked with at every point. */
export function smoothGeometry(raw: Raw, want: (material: number, part: string) => boolean): THREE.BufferGeometry | null {
  const { head } = raw, pos = raw.get<Float32Array>('pos'), nrm = raw.get<Int8Array>('nrm'), idx = raw.get<Uint32Array>('idx'), vl = raw.get<Uint8Array>('vlight'); if (!pos || !nrm || !idx || !vl) return null;
  const K = 3 + head.groups.length, mine = head.meshes.filter(([m, p]) => want(m, p)); if (!mine.length) return null;
  const n = mine.reduce((a, m) => a + m[3], 0), t = mine.reduce((a, m) => a + m[5], 0), P = new Float32Array(n * 3), No = new Int8Array(n * 4), A = new Uint8Array(n * 4), B = new Uint8Array(n * 4), I = new Uint8Array(n * 4), X = new Uint32Array(t); let o = 0, x = 0;
  for (const [m, , v0, vn, i0, inn] of mine) {
    P.set(pos.subarray(v0 * 3, (v0 + vn) * 3), o * 3); for (let i = 0; i < vn; i++) { for (let k = 0; k < 3; k++) No[(o + i) * 4 + k] = nrm[(v0 + i) * 3 + k]; for (let k = 0; k < K; k++) (k < 3 ? A : B)[(o + i) * 4 + (k < 3 ? k : k - 3)] = vl[(v0 + i) * K + k]; I[(o + i) * 4] = m; }
    for (let i = 0; i < inn; i++) X[x + i] = idx[i0 + i] + o; o += vn; x += inn;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(No, 4, true)); G.setAttribute('la', new THREE.BufferAttribute(A, 4, true)); G.setAttribute('lb', new THREE.BufferAttribute(B, 4, true)); G.setAttribute('info', new THREE.BufferAttribute(I, 4)); G.setIndex(new THREE.BufferAttribute(X, 1)); return G;
}
