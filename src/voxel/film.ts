// A film reel and a camera. A cutscene is just a list of awaited moves; skipping makes every move left finish at once, so nothing is ever left half open.
import * as THREE from 'three';
import type { World } from '../world';
import type { PackedShot } from './load';

export const ease = { io: (x: number) => x * x * (3 - 2 * x), out: (x: number) => 1 - (1 - x) ** 3, in: (x: number) => x * x * x, line: (x: number) => x, soft: (x: number) => x * x * x * (x * (6 * x - 15) + 10) };
export type Ease = (x: number) => number;
interface Move { at: number; len: number; f: (k: number) => void; e: Ease; done: () => void }

export class Reel {
  private moves = new Set<Move>(); private t = 0; private rushed = false; private dead = false;
  /** True while a skipped scene is running out: hold sounds back. */
  get rushing() { return this.rushed; }
  tick(dt: number) { this.t += dt; for (const m of [...this.moves]) { const k = m.len > 0 ? Math.min(1, Math.max(0, (this.t - m.at) / m.len)) : 1; m.f(m.e(k)); if (k >= 1) { this.moves.delete(m); m.done(); } } }
  /** Calls f with 0 → 1 over some seconds. */
  move(seconds: number, f: (k: number) => void = () => {}, e: Ease = ease.io): Promise<void> {
    if (this.dead) return new Promise(() => {});   // a closed game never carries on
    if (this.rushed || seconds <= 0) { f(1); return Promise.resolve(); }
    return new Promise((done) => { f(e(0)); this.moves.add({ at: this.t, len: seconds, f, e, done }); });
  }
  wait(seconds: number) { return this.move(seconds); }
  /** Runs one scene to its end. Skipping it finishes all its moves. */
  async play(scene: () => Promise<void>) { this.rushed = false; await scene(); this.rushed = false; }
  skip() { this.rushed = true; for (const m of [...this.moves]) { m.f(1); this.moves.delete(m); m.done(); } }
  close() { this.dead = true; this.moves.clear(); }
}

/** Cuts between views through black. Only the newest one counts: a second click must never leave an old change waiting to happen. */
export class Curtain {
  private n = 0;
  /** Darkens, makes the change, then lightens again. `live` says whether this game is still the one on screen. */
  async draw(change: () => void, dark: (on: boolean) => void, ms: number, live: () => boolean = () => true) {
    const mine = ++this.n, ok = () => mine === this.n && live(), rest = (t: number) => new Promise<void>((f) => setTimeout(f, t));
    dark(true); await rest(ms); if (!ok()) return; change(); await rest(90); if (ok()) dark(false);
  }
  /** Forgets whatever was about to happen. */
  drop() { this.n++; }
}

export interface Shot { p: THREE.Vector3; q: THREE.Quaternion; fov: number; /** Never narrower than this from side to side, in degrees: for wide, short windows. */ wide: number; /** How much the camera breathes: 1, or 0 to hold still over something being read. */ sway?: number; /** Keeps this point in the middle of the picture, wherever it goes. */ aim?: () => THREE.Vector3 }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), R = Math.PI / 180;
/** A camera at one point looking at another. */
export function shot(from: [number, number, number], to: [number, number, number], fov = 42, wide = 0, up = V(0, 1, 0)): Shot { const p = V(...from), m = new THREE.Matrix4().lookAt(p, V(...to), up); return { p, q: new THREE.Quaternion().setFromRotationMatrix(m), fov, wide }; }
/** A camera at one point that keeps somebody in the picture while they move. up: how far above their feet to look. */
export function follow(from: [number, number, number], who: { at: THREE.Vector3 }, up = 1.2, fov = 42, wide = 0): Shot { const aim = () => who.at.clone().setY(who.at.y + up), a = aim(); return { ...shot(from, [a.x, a.y, a.z], fov, wide), aim }; }
/** A camera at one point turned by yaw (left is +) and pitch (up is +), in degrees. */
export const heading = (p: [number, number, number], yaw: number, pitch: number, fov: number, wide = 0): Shot => ({ p: V(...p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * R, yaw * R, 0, 'YXZ')), fov, wide });

/** Holds the camera. `calm`: the player asked for less movement, so long glides become cuts and it never sways. */
export class Rig {
  view: Shot = heading([0, 1.6, 0], 0, 0, 45); private take = 0; private t = 0; private aimed = V(0, 0, 0); private fresh = true; private turned = new THREE.Matrix4();   // a new shot always wins over a move still running from the last one
  constructor(private world: World, private reel: Reel, readonly calm: boolean) {}
  /** Points the real camera. Call every frame, with `view` or a shot of your own. */
  frame(s: Shot = this.view, t = this.t) {
    const dt = Math.min(0.1, Math.max(0, t - this.t)); this.t = t; const c = this.world.camera, k = this.calm ? 0 : (s.sway ?? 1) * 0.0022; c.position.copy(s.p); c.quaternion.copy(s.q); if (k) { c.position.x += Math.sin(t * 0.47) * k; c.position.y += Math.sin(t * 0.61 + 2) * k; }
    if (s.aim) { const to = s.aim(); if (this.fresh) this.aimed.copy(to); else this.aimed.lerp(to, 1 - Math.exp(-dt * 6)); this.fresh = false; c.quaternion.setFromRotationMatrix(this.turned.lookAt(c.position, this.aimed, c.up)); }
    const fov = Math.max(s.fov, s.wide ? (2 * Math.atan(Math.tan((s.wide * R) / 2) / c.aspect)) / R : 0); if (Math.abs(c.fov - fov) > 1e-4) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  cut(s: Shot) { this.take++; this.fresh = true; this.view = s; this.world.cut(); this.frame(s); }
  /** Glides from wherever the camera is. */
  async glide(s: Shot, seconds: number, e: Ease = ease.soft) { const a = this.view, mine = ++this.take, b: Required<Omit<Shot, 'aim'>> = { p: V(0, 0, 0), q: new THREE.Quaternion(), fov: 0, wide: 0, sway: 1 }; await this.reel.move(this.calm ? Math.min(seconds, 0.4) : seconds, (k) => { if (mine !== this.take) return; b.p.lerpVectors(a.p, s.p, k); b.q.slerpQuaternions(a.q, s.q, k); b.fov = a.fov + (s.fov - a.fov) * k; b.wide = a.wide + (s.wide - a.wide) * k; b.sway = (a.sway ?? 1) + ((s.sway ?? 1) - (a.sway ?? 1)) * k; this.view = k >= 1 ? s : { ...b, p: b.p.clone(), q: b.q.clone(), aim: s.aim }; }, e); }
  /** Cuts to one shot and creeps to another: most of a cutscene is this. Held still when calm. */
  drift(a: Shot, b: Shot, seconds: number) { this.cut(a); return this.glide(b, this.calm ? 0 : seconds, ease.line).then(() => (this.calm ? this.reel.wait(seconds * 0.7) : undefined)); }
}

/** A camera written in a room's script (s.shot in tools/voxel) as one the rig can use. */
export const placed = (s: PackedShot): Shot => { const at = s.at as [number, number, number]; return s.to ? shot(at, s.to as [number, number, number], s.fov, s.wide) : heading(at, s.turn?.[0] ?? 0, s.turn?.[1] ?? 0, s.fov, s.wide); };
