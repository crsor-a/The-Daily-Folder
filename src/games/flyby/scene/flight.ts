// One long camera move through any number of places without a stop: what a drone would do. Each key says when, from where, and what to look at; the camera passes through all of them on one smooth curve.
import * as THREE from 'three';
import type { Shot } from '../../../voxel/film';
import type { P3 } from './layout';

/** A spot, or something that moves. */
export type Spot = P3 | THREE.Vector3 | (() => THREE.Vector3);
export interface Key { at: number; from: Spot; to: Spot; fov?: number }
const place = (s: Spot, out: THREE.Vector3) => (typeof s === 'function' ? out.copy(s()) : Array.isArray(s) ? out.set(...s) : out.copy(s));
const UP = new THREE.Vector3(0, 1, 0);

export class Flight {
  private p: THREE.Vector3[]; private l: THREE.Vector3[]; private m = new THREE.Matrix4(); private shot: Shot = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 46, wide: 0 }; private look = new THREE.Vector3(); readonly long: number;
  /** calm: the player asked for less movement, so it stands at each key in turn instead of gliding. */
  constructor(readonly keys: Key[], private calm = false) { this.p = keys.map(() => new THREE.Vector3()); this.l = keys.map(() => new THREE.Vector3()); this.long = keys[keys.length - 1].at; }
  /** Which key a calm camera is standing at. */
  step(t: number) { const K = this.keys; let i = 0; while (i < K.length - 1 && t >= (K[i].at + K[i + 1].at) / 2) i++; return i; }
  at(t: number): Shot {
    const K = this.keys, n = K.length, S = this.shot; K.forEach((k, i) => { place(k.from, this.p[i]); place(k.to, this.l[i]); });
    if (this.calm || n === 1) { const i = this.step(t); S.p.copy(this.p[i]); this.look.copy(this.l[i]); S.fov = K[i].fov ?? 46; }
    else {
      let i = 0; while (i < n - 2 && t > K[i + 1].at) i++; const h = K[i + 1].at - K[i].at || 1, u = Math.min(1, Math.max(0, (t - K[i].at) / h)), u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = 3 * u2 - 2 * u3, d = u3 - u2;
      // It sets off from rest and comes to rest; in between, its speed at each key is what the keys on either side call for
      const slope = (P: THREE.Vector3[], j: number, x: 'x' | 'y' | 'z') => { if (j === 0 || j === n - 1) return 0; const s0 = (P[j][x] - P[j - 1][x]) / (K[j].at - K[j - 1].at), s1 = (P[j + 1][x] - P[j][x]) / (K[j + 1].at - K[j].at); return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1); }, on = (P: THREE.Vector3[], out: THREE.Vector3) => { for (const x of ['x', 'y', 'z'] as const) out[x] = P[i][x] * a + slope(P, i, x) * h * b + P[i + 1][x] * c + slope(P, i + 1, x) * h * d; return out; };
      on(this.p, S.p); on(this.l, this.look); const s = u2 * (3 - 2 * u); S.fov = (K[i].fov ?? 46) * (1 - s) + (K[i + 1].fov ?? 46) * s;
    }
    S.q.setFromRotationMatrix(this.m.lookAt(S.p, this.look, UP)); return S;
  }
}
