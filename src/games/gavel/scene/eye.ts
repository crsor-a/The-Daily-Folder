// Your own head. In Gavel you see everything through the judge's eyes, so the camera is a head on a neck, not a tripod: it turns with some weight,
// gets there a touch late, settles, leans into a turn, and bobs with your steps. Nothing here knows about scenes: they say where to stand and what to look at.
import * as THREE from 'three';
import type { Reel, Shot } from '../../../voxel/film';
import { ease, type Ease } from '../../../voxel/film';

export type P3 = [number, number, number];
/** Something to look at: a spot, or something that moves. */
export type Seen = THREE.Vector3 | (() => THREE.Vector3);
const R = Math.PI / 180, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const spot = (p: P3) => new THREE.Vector3(...p);

/** A number with weight: it hurries towards where it should be, and settles. quick: turns a second. bounce: 1 never overshoots, less does a little. */
class Weighted {
  v = 0; constructor(public x: number) {}
  tick(to: number, dt: number, quick: number, bounce: number) { const w = quick * Math.PI * 2; for (let left = dt; left > 1e-6; left -= 1 / 120) { const h = Math.min(left, 1 / 120); this.v += (w * w * (to - this.x) - 2 * bounce * w * this.v) * h; this.x += this.v * h; } return this.x; }
  set(x: number) { this.x = x; this.v = 0; }
}

export class Eye {
  readonly at = new THREE.Vector3(0, 1.6, 0); fov = 50; wide = 74; /** The lens `wide` was chosen for. Looking closer narrows both. */ private whole = 50;
  /** How fast the head turns, in turns a second. About 0.9 is a person; 0.4 is somebody taking it all in; 1.6 is a start. */
  quick = 0.9;
  private yaw = new Weighted(0); private pitch = new Weighted(0); private lens = new Weighted(50); private tilt = 0; private seen: Seen | null = null; private aim = { yaw: 0, pitch: 0 }; private snap = true; private stride = 0; private gait = 0; private heavy = 0;
  /** calm: the player asked for less movement: no bob, no lean, and turns are gentle. */
  constructor(private reel: Reel, readonly calm: boolean) {}
  /** Every step you take. */ onStep: (hard: number) => void = () => {};

  /** Puts your head somewhere at once, looking at something. */
  put(p: P3 | THREE.Vector3, to?: Seen, fov = this.fov, wide = this.wide) { if (p instanceof THREE.Vector3) this.at.copy(p); else this.at.set(...p); this.fov = this.whole = fov; this.wide = wide; this.gait = 0; if (to) this.look(to); this.snap = true; return this; }
  /** Starts from wherever another camera was, so a glide can turn into a head without a jump. */
  from(s: Shot) { this.at.copy(s.p); const e = new THREE.Euler().setFromQuaternion(s.q, 'YXZ'); this.yaw.set(e.y); this.pitch.set(e.x); this.aim = { yaw: e.y, pitch: e.x }; this.seen = null; this.fov = this.whole = s.fov; this.lens.set(s.fov); this.wide = s.wide; this.snap = false; return this; }
  /** Turns your head to something, and keeps it there if it moves. */
  look(to: Seen, quick = 0.9) { this.seen = to; this.quick = quick; return this; }
  /** Looks some way round and up, in degrees: left and up are +. */
  gaze(yaw: number, pitch: number, quick = 0.9) { this.seen = null; this.aim = { yaw: yaw * R, pitch: pitch * R }; this.quick = quick; return this; }
  /** Leans in or sits back: how much you see. */
  lean(fov: number) { this.fov = fov; return this; }

  /**
   * Walks along some points at a pace in metres a second. The ends are eased, so you set off and arrive. ground: how high the floor is there; your eyes stay `tall` above it.
   * run: 0 is walking, 1 is a dash.
   */
  async walk(points: P3[], pace: number, o: { ground?: (x: number, z: number) => number; tall?: number; run?: number; ends?: Ease; seconds?: number } = {}) {
    const path = [this.at.clone(), ...points.map(spot)], long = [0]; for (let i = 1; i < path.length; i++) long.push(long[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z, o.ground ? 0 : path[i].y - path[i - 1].y)); const all = long[long.length - 1]; if (all < 0.01) return;
    const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal'), tall = o.tall ?? 1.62, run = o.run ?? 0, was = this.at.clone(), step = 0.72 + run * 0.75; let last = 0;
    await this.reel.move(o.seconds ?? all / pace, (k) => {
      const p = curve.getPointAt(clamp(k, 0, 1)), went = Math.hypot(p.x - was.x, p.z - was.z); if (o.ground) p.y = o.ground(p.x, p.z) + tall; this.at.copy(p); was.copy(p);
      this.stride += went / step; this.gait = Math.min(1, this.gait + went * 2.5); this.heavy = run; const n = Math.floor(this.stride); if (n !== last) { last = n; if (!this.reel.rushing && k < 0.995) this.onStep(0.5 + run * 0.5); }
    }, o.ends ?? ease.soft);
  }
  /** Moves your head without steps: leaning over the desk, sitting down, getting up. */
  async shift(to: P3, seconds: number, e: Ease = ease.soft) { const a = this.at.clone(), b = spot(to); await this.reel.move(this.calm ? Math.min(seconds, 0.35) : seconds, (k) => { this.at.lerpVectors(a, b, k); }, e); }

  /** Call every frame, then hand it to the rig. */
  tick(dt: number, aspect: number): Shot {
    if (this.seen) { const p = typeof this.seen === 'function' ? this.seen() : this.seen, x = p.x - this.at.x, y = p.y - this.at.y, z = p.z - this.at.z; this.aim.yaw = Math.atan2(-x, -z); this.aim.pitch = Math.atan2(y, Math.hypot(x, z)); }
    const to = this.yaw.x + wrap(this.aim.yaw - this.yaw.x), rush = this.reel.rushing;
    if (this.snap || rush) { this.yaw.set(to); this.pitch.set(this.aim.pitch); this.lens.set(this.fov); this.tilt = 0; this.snap = false; }
    else { const q = this.quick * (this.calm ? 0.7 : 1); this.yaw.tick(to, dt, q, this.calm ? 1 : 0.86); this.pitch.tick(this.aim.pitch, dt, q * 0.92, this.calm ? 1 : 0.9); this.lens.tick(this.fov, dt, 0.42, 1); }
    // Steps: the head drops twice for every pair of them and sways once, and leans a little into a turn, like anybody's
    this.gait *= Math.exp(-dt * 3.2); const g = this.calm ? 0 : this.gait, s = this.stride * Math.PI, h = 1 + this.heavy * 0.9, right = new THREE.Vector3(Math.cos(this.yaw.x), 0, -Math.sin(this.yaw.x)); this.tilt += (clamp(-this.yaw.v * 0.02, -0.03, 0.03) * (this.calm ? 0 : 1) - this.tilt) * Math.min(1, dt * 7);
    const p = this.at.clone().addScaledVector(right, Math.sin(s) * 0.014 * g * h); p.y += (Math.abs(Math.cos(s)) - 0.64) * 0.026 * g * h;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch.x - Math.abs(Math.sin(s)) * 0.0032 * g * h, this.yaw.x + Math.sin(s) * 0.0028 * g * h, this.tilt + Math.sin(s) * 0.0042 * g * h, 'YXZ')); void aspect;
    return { p, q, fov: this.lens.x, wide: this.wide * (this.lens.x / Math.max(1, this.whole)), sway: 1 };
  }
}
