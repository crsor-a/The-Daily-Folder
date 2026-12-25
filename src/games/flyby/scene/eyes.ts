// Your own head, sitting on the end of a dock: where it's looking, how it gets there, and what shakes it.
import * as THREE from 'three';
import type { Shot } from '../../../voxel/film';

const DEG = 180 / Math.PI, wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
/** Where to look: a point in the scene, or degrees left (+) and up (+) from straight out over the water. */
export type Aim = (() => THREE.Vector3) | [yaw: number, pitch: number];

export class Eyes {
  readonly at = new THREE.Vector3(); private aim: Aim = [0, 5]; private yaw = 0; private pitch = 5; private off = [0, 0]; private vel = [0, 0]; private w = 3; private fov = 46; private wide = 46; private jolt = 0; private rumbling = 0; private rumble_ = 0; private goal = [0, 5]; private e = new THREE.Euler(0, 0, 0, 'YXZ');
  readonly shot: Shot = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 46, wide: 0 };
  constructor(private calm: boolean) {}
  private read() { if (Array.isArray(this.aim)) { this.goal[0] = this.aim[0]; this.goal[1] = this.aim[1]; } else { const p = this.aim(), a = this.at, x = p.x - a.x, y = p.y - a.y, z = p.z - a.z; this.goal[0] = Math.atan2(-x, -z) * DEG; this.goal[1] = Math.atan2(y, Math.hypot(x, z)) * DEG; } return this.goal; }
  /** Turns to look at something and stays on it, wherever it goes. quick: about 2 is lazy, 4 a glance, 7 a snap. fov: how wide open the eyes are. */
  look(aim: Aim, quick = 3, fov = 46) { const was = this.read(), y = was[0], p = was[1]; this.aim = aim; const to = this.read(); this.off[0] = wrap(y + this.off[0] - to[0]); this.off[1] += p - to[1]; this.w = quick; this.wide = fov; }
  /** Already looking there, for a cut. */
  set(aim: Aim, fov = 46) { this.aim = aim; this.off[0] = this.off[1] = this.vel[0] = this.vel[1] = 0; this.fov = this.wide = fov; this.jolt = this.rumbling = this.rumble_ = 0; }
  /** One bump, from below. */
  bump(k: number) { this.jolt = Math.max(this.jolt, k * (this.calm ? 0.15 : 1)); }
  /** The air itself shaking, for as long as it's kept up. */
  rumble(k: number) { this.rumbling = k * (this.calm ? 0.12 : 1); }
  tick(t: number, dt: number): Shot {
    const g = this.read(), w = this.w; for (let s = Math.min(dt, 0.25); s > 1e-6; s -= 0.01) { const h = Math.min(0.01, s); for (const i of [0, 1]) { this.vel[i] += (-w * w * this.off[i] - 2 * w * this.vel[i]) * h; this.off[i] += this.vel[i] * h; } }
    this.fov += (this.wide - this.fov) * (1 - Math.exp(-dt * 1.8)); this.jolt *= Math.exp(-dt * 2.6); this.rumble_ += (this.rumbling - this.rumble_) * (1 - Math.exp(-dt * 1.6));
    const live = this.calm ? 0.25 : 1, j = Math.min(1.3, this.jolt + this.rumble_ * (0.75 + 0.25 * Math.sin(t * 2.3))), n = (f: number, p: number) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 1.83 + p * 2.1) * 0.4, breath = Math.sin(t * 1.55);
    this.yaw = g[0] + this.off[0] + live * (0.32 * Math.sin(t * 0.31) + 0.18 * Math.sin(t * 0.83 + 1)) + j * 0.42 * n(47, 0); this.pitch = g[1] + this.off[1] + live * (0.2 * breath + 0.14 * Math.sin(t * 0.57 + 2)) + j * 0.55 * n(53, 2);
    // A head turns about the neck, not the eyes
    const y = this.yaw / DEG, p = this.pitch / DEG, S = this.shot, reach = 0.085; S.p.set(this.at.x - Math.sin(y) * reach, this.at.y + Math.sin(p) * 0.07 + live * 0.0035 * breath + j * 0.011 * n(59, 1), this.at.z + (1 - Math.cos(y)) * reach); S.p.x += j * 0.007 * n(51, 4);
    S.q.setFromEuler(this.e.set(p, y, (j * 0.35 * n(43, 3)) / DEG)); S.fov = this.fov; return S;
  }
  /** Which way they're turned now, in degrees. */
  get turned() { return [this.yaw, this.pitch]; }
}
