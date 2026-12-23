// Grass and small growing things: thin blades, a few thousand at a time, that move in the Environment Engine's wind and wear its snow.
import * as THREE from 'three';
import { seeded } from '../games/tickets';

export interface Grown { kind: string; tall: number; at: number[][] }
const TINT: Record<string, [string, string, number]> = { grass: ['#2f4a1c', '#7d9a45', 9], dry: ['#6b5a2c', '#c2a864', 8], reed: ['#41502a', '#8f8f55', 6], flowers: ['#33501f', '#86a34a', 7] };
/** One tuft: blades built from little stacked blocks, narrowing towards the tip. */
function tuft(tall: number, kind: string): THREE.BufferGeometry {
  const rand = seeded(`tuft:${kind}`), [lo, hi, n] = TINT[kind] ?? TINT.grass, a = new THREE.Color(lo), b = new THREE.Color(hi), pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const t = rand() * 6.28, r = 0.012 + rand() * 0.05, x = Math.cos(t) * r, z = Math.sin(t) * r, h = tall * (0.55 + 0.6 * rand()), lean = 0.1 + rand() * 0.35, w = 0.0042 + rand() * 0.002, turn = rand() * 3.14, cx = Math.cos(turn), cz = Math.sin(turn), steps = 3;
    for (let k = 0; k < steps; k++) {
      const y0 = (h * k) / steps, y1 = (h * (k + 1)) / steps, m = (k + 0.5) / steps, bend = lean * m * m * h, ox = x + Math.cos(t) * bend, oz = z + Math.sin(t) * bend, u = w * (1 - 0.28 * k), j = pos.length / 3; c.copy(a).lerp(b, Math.min(1, m * 1.15 + rand() * 0.12)); if (kind === 'flowers' && k === steps - 1 && i % 3 === 0) c.set(['#e8dfc8', '#d8b64a', '#c9788c'][i % 9 / 3 | 0]);
      for (const [s, y] of [[-1, y0], [1, y0], [1, y1], [-1, y1]]) { pos.push(ox + cx * u * s, y, oz + cz * u * s); nor.push(-cz * 0.5, 0.85, cx * 0.5); col.push(c.r, c.g, c.b); } idx.push(j, j + 1, j + 2, j, j + 2, j + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
export function grow(o: Grown): THREE.InstancedMesh {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62 }); m.userData.weather = { sway: 0.55 * o.tall, leaf: true, soak: 0.3, puddles: 0, snow: 0.9 };
  const mesh = new THREE.InstancedMesh(tuft(o.tall, o.kind), m, o.at.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), rand = seeded(`grown:${o.kind}`), p = new THREE.Vector3(), s = new THREE.Vector3();
  o.at.forEach((a, i) => { const k = 0.75 + 0.5 * rand(); mesh.setMatrixAt(i, M.compose(p.set(a[0], a[1], a[2]), q.setFromAxisAngle(Y, rand() * 6.28), s.set(k, k, k))); }); mesh.receiveShadow = true; mesh.userData.weather = { thin: true, shelter: false }; mesh.computeBoundingSphere(); return mesh;
}
