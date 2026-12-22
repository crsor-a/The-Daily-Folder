// Small repeating textures made in code: a colour, a bump turned into a normal map, and a roughness.
import * as THREE from 'three';

const hash = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
/** Repeating smooth noise: u, v in 0–1, f whole cells across. */
export function tile(u: number, v: number, f: number, s = 0, g = f): number {
  const x = u * f, y = v * g, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), m = (n: number, k: number) => ((n % k) + k) % k;
  const A = hash(m(i, f), m(j, g), s), B = hash(m(i + 1, f), m(j, g), s), C = hash(m(i, f), m(j + 1, g), s), D = hash(m(i + 1, f), m(j + 1, g), s); return (A + (B - A) * p) * (1 - q) + (C + (D - C) * p) * q;
}
export const fbm = (u: number, v: number, f: number, s = 0, n = 4) => { let r = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { r += a * tile(u, v, f, s + i * 7); t += a; a *= 0.5; f *= 2; } return r / t; };
/** Repeating cells: distance to the nearest scattered point, and that point's own number. */
export function cells(u: number, v: number, f: number, s = 0): [number, number] {
  const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y); let d = 9, id = 0; const m = (n: number) => ((n % f) + f) % f;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = hash(m(i + a), m(j + b), s), q = hash(m(i + a), m(j + b), s + 1), dx = i + a + p - x, dy = j + b + q - y, e = dx * dx + dy * dy; if (e < d) { d = e; id = p; } } return [Math.sqrt(d), id];
}

export interface Look { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture }
export function look(size: number, bump: number, fn: (u: number, v: number) => { c: [number, number, number]; h: number; r: number }): Look {
  const col = new Uint8Array(size * size * 4), nor = new Uint8Array(size * size * 4), rou = new Uint8Array(size * size * 4), H = new Float32Array(size * size), srgb = (x: number) => 255 * Math.pow(Math.min(1, Math.max(0, x)), 1 / 2.2);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const { c, h, r } = fn(x / size, y / size), i = y * size + x; H[i] = h; col.set([srgb(c[0]), srgb(c[1]), srgb(c[2]), 255], i * 4); rou.set([255, 255 * r, 0, 255], i * 4); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const g = (a: number, b: number) => H[((b + size) % size) * size + ((a + size) % size)], dx = (g(x - 1, y) - g(x + 1, y)) * bump, dy = (g(x, y - 1) - g(x, y + 1)) * bump, l = Math.hypot(dx, dy, 1); nor.set([127.5 + (127.5 * dx) / l, 127.5 + (127.5 * dy) / l, 127.5 + 127.5 / l, 255], (y * size + x) * 4); }
  const t = (d: Uint8Array, s = false) => { const q = new THREE.DataTexture(d, size, size); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.magFilter = THREE.LinearFilter; q.minFilter = THREE.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = 8; if (s) q.colorSpace = THREE.SRGBColorSpace; q.needsUpdate = true; return q; };
  return { map: t(col, true), normalMap: t(nor), roughnessMap: t(rou) };
}
