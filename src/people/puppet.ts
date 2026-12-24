// How people move. Nothing is recorded: every step, turn and breath is worked out from where the body is going.
// Feet are put on the floor first and the legs bend to reach them, so nobody ever slides.
import * as THREE from 'three';
import type { Pose } from '../voxel/walkers';
import { MOODS, type Mood } from './mood';
import { B, BONES, PARENT, type Bone, type Bones } from './bones';
import type { Shape } from './body';
import { clamp, mix, noise, smooth, type P3 } from './sdf';
import type { SkinUniforms } from './skin';
import { Acting, still, type Limb, type Rest, type Thing } from './acting';
import { SHAPES } from './fingers';
import { fingerBone } from './bones';
import { GRIP, type Grip } from './held';

export const HANDS = ['sides', 'pockets', 'clasped', 'behind', 'folded', 'hip', 'lapel'] as const;
export type Hands = (typeof HANDS)[number];
type Hold = Hands | 'lap' | 'cane' | 'clutch';
/** How someone carries themselves. Most run 0 to 1. */
export interface Manner { /** Bent forward from the top of the back. */ stoop: number; /** Chest out and chin up; below 0 is slouched. */ proud: number; /** Hips from side to side. */ sway: number; /** Arms swinging: 1 is ordinary. */ swing: number; bounce: number; /** Length of a step, and speed: 1 is ordinary. */ stride: number; pace: number; /** Feet barely leave the floor. */ shuffle: number; /** Feet apart. */ wide: number; hands: Hands; /** Which leg takes the weight: −1 right, 1 left. */ lean: number; /** How much they fidget. */ nerves: number; /** What their face does at rest. */ mood: Mood }
export const EASY: Manner = { stoop: 0, proud: 0, sway: 0.25, swing: 1, bounce: 0.3, stride: 1, pace: 1, shuffle: 0, wide: 0, hands: 'sides', lean: 0.4, nerves: 0.3, mood: 'composed' };

const V = (a: P3) => new THREE.Vector3(...a), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const chase = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** The turn that takes one direction (and which way its bend points) to another. */
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3();
function basis(m: THREE.Matrix4, d: THREE.Vector3, hint: THREE.Vector3) { const z = va.copy(d).normalize(), x = vb.crossVectors(hint, z).normalize(), y = z.clone().cross(x); return m.makeBasis(x.clone(), y, z.clone()); }
const turn = (out: THREE.Quaternion, d0: THREE.Vector3, h0: THREE.Vector3, d1: THREE.Vector3, h1: THREE.Vector3) => { basis(m1, d1, h1); basis(m2, d0, h0).transpose(); return out.setFromRotationMatrix(m1.multiply(m2)); };
/** Two bones reaching for a point: gives the middle joint. */
function reach(a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 { const d = c.clone().sub(a), L = clamp(d.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995); d.normalize(); c.copy(a).addScaledVector(d, L); const k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return out.copy(a).addScaledVector(d, k).addScaledVector(p, h); }

export interface Build { /** Half the width of everything they wear at the hips, for the arms to clear. */ girth: number; /** The same beside a hanging wrist, knuckles and fingertips. */ skirt?: [number, number, number]; /** How far their front and back stick out at the waist. */ front: number; back: number; /** What they carry in their right hand. */ /** A long narrow skirt: small steps. */ tight?: boolean; bag?: string; /** From its handle to its base. */ bagTall?: number; /** Their arms are under a cape. */ cape?: boolean}
const GROUND = 0.61, HEEL = 0.075;
const NONE = still(), v7 = (s: keyof typeof SHAPES): number[] => [...SHAPES[s]];
interface Foot { an: THREE.Vector3; az: number; tip: number; on: boolean; free: number; yaw: number }
interface Planted { at: THREE.Vector3; from: THREE.Vector3; last: THREE.Vector3; yaw: number; yaw0: number; t: number; long: number; high: number; known: boolean }
interface Ground { at: THREE.Vector3; yaw: number; seen: boolean; was: boolean; vel: THREE.Vector3; spin: number; pitch: number; bank: number; shift: number; drop: number; shiver: number; sway: THREE.Vector3; blown: THREE.Vector3; feet: Planted[] }
/** How much further away the table is than the poses were made for. */
const beyond = (pose: Pose) => Math.max(0, (pose.edge ?? 0) - 0.32);
export class Puppet {
  readonly step: number; private small: number; private q = Object.fromEntries(BONES.map((b) => [b, new THREE.Quaternion()])) as Record<Bone, THREE.Quaternion>; private p = Object.fromEntries(BONES.map((b) => [b, new THREE.Vector3()])) as Record<Bone, THREE.Vector3>; private rest: Record<Bone, THREE.Vector3>;
  private t: number; private walk = 0; private sit = 0; private smile = 0; private talk = 0; private open = 0; private yaw = 0; private pitch = 0; private ex = 0; private ey = 0; private blink = 0; private nextBlink: number; private glance = { x: 0, y: 0, until: 0 }; private stride = 0; private out: number; private busy = 0; private first = true;
  constructor(private b: Bones, private s: Shape, private m: Manner, private o: Build, private seed = 0) { this.rest = Object.fromEntries(BONES.map((n) => [n, V(b.at[n])])) as Record<Bone, THREE.Vector3>; this.t = (seed % 97) * 1.7; this.out = Math.atan2(b.at.foreL[0] - b.at.armL[0], b.at.armL[1] - b.at.foreL[1]); this.nextBlink = this.t + 1 + (seed % 5); const leg = b.at.thighL[1] - b.at.footL[1]; const free = o.tight ? 0.7 : 1; this.small = Math.min(1.2, (m.stride * free) ** 2); this.step = 1.6 * leg * m.stride * free * (s.heel > 0.05 ? 0.9 : 1) * (s.age > 70 ? 0.88 : 1) * (o.bag === 'cane' ? 0.85 : 1); }

  /** One foot, f of the way through its own step: where the ankle is, and how the foot tips (above 0 is heel up). */
  private foot(f: number, up: number, S = this.step, STANCE = GROUND): { z: number; y: number; tip: number; on: boolean } {
    const z0 = S * 0.25, z1 = S * (0.25 - STANCE), sh = 1 - this.m.shuffle * 0.7;
    if (f < STANCE) { const u = f / STANCE; return { z: z0 - S * f, y: 0, tip: u < 0.14 ? -0.3 * sh * (1 - smooth(0, 0.14, u)) : 0.85 * sh * smooth(0.62, 1, u) ** 1.4, on: true }; }
    const u = (f - STANCE) / (1 - STANCE), e = u * u * (3 - 2 * u) * 0.75 + u * 0.25; return { z: mix(z1, z0, e), y: (0.052 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.3 + 0.018 * Math.sin(Math.PI * u)) * sh * up, tip: mix(0.85 * sh, -0.3 * sh, smooth(0.05, 0.92, u)), on: false };
  }
  /** Where both ankles go, before anything else is decided. */
  private steps(pose: Pose, where: THREE.Object3D, dt: number, w: number, sit: number, idle: number, ph: number): Foot[] {
    const { m, b, rest: r } = this, H = this.s.height, A = this.acting, lean = A ? this.weight : m.lean, S = A ? this.long : this.step, D = mix(GROUND, 0.53, A ? this.haste : 0);
    const out = ([[1, 'footL', 'toesL'], [-1, 'footR', 'toesR']] as const).map(([side, foot, toes]): Foot => {
      const f = this.foot((ph + (side > 0 ? 0 : 0.5)) % 1, 1 + 0.5 * this.haste, S, D), free = side * lean < 0 ? 1 : 0, ax = side * b.ankle * (1 - 0.18 * w * (1 - m.wide)) + side * (0.02 * m.wide * H + 0.018 * free * idle), az = r[foot].z + 0.045 * H * free * idle * Math.abs(lean), an = new THREE.Vector3(ax, r[foot].y + f.y * w, mix(az, r[foot].z + f.z, w)), tip = f.tip * w * (this.s.heel > 0.05 ? 0.55 : 1);
      // rolling over the ball of the foot, or back onto the heel
      if (tip > 0) { const d = r[toes].clone().sub(r[foot]), c = Math.cos(tip), n = Math.sin(tip); an.z += d.z - (d.z * c - -d.y * n); an.y += d.y - (d.y * c - d.z * n) - (f.on ? 0 : 0); } else if (tip < 0) { an.y += HEEL * 0.55 * Math.sin(-tip); }
      return { an, az, tip, on: f.on, free, yaw: 0 };
    });
    if (A) this.plant(out, pose, where, dt, sit, idle); return out;
  }
  /** Standing feet stay exactly where they were put down. When the body turns, stops or shifts too far from them, they take a step: one at a time, and never a slide. */
  private plant(feet: Foot[], pose: Pose, where: THREE.Object3D, dt: number, sit: number, idle: number) {
    const G = this.ground, M = where.matrixWorld, yaw0 = Math.atan2(M.elements[8], M.elements[10]), walking = pose.gait === 'walk', local = (v: THREE.Vector3) => where.worldToLocal(v.clone()), { m, b, rest: r } = this, H = this.s.height, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    this.away = walking ? Math.min(1, this.away + dt / 0.3) : 0; G.drop = G.shift = 0; const moving = G.feet.some((f) => f.t < 1);
    // where they'd like to stand
    const want = [1, -1].map((side) => { const free = side * this.weight < 0 ? 1 : 0; return new THREE.Vector3(side * b.ankle + side * (0.02 * m.wide * H + 0.018 * free), r.footL.y, r.footL.z + 0.045 * H * free * Math.abs(this.weight)); });
    feet.forEach((f, i) => {
      const g = G.feet[i], to = where.localToWorld(want[i].clone()), side = i ? -1 : 1;
      if (!g.known || sit > 0.02 || g.at.distanceTo(to) > 1.1) { g.at.copy(to); g.yaw = yaw0; g.t = 1; g.known = true; if (sit > 0.02) return; }
      if (walking) { const k = smooth(0, 1, this.away); if (k < 1) { const p = local(g.at); p.y = Math.max(p.y, f.an.y); f.an.lerp(p, 1 - k); f.yaw = wrap(g.yaw - yaw0) * (1 - k); f.tip *= k; } g.last.copy(where.localToWorld(f.an.clone())); G.was = true; return; }
      if (G.was) { g.at.copy(g.last); g.yaw = yaw0; const up = g.at.y - to.y > 0.012; g.t = 1; if (up || g.at.distanceTo(to) > 0.09) this.lift(g, 0.3); }
      if (g.t < 1) { g.t = Math.min(1, g.t + dt / g.long); const e = smooth(0, 1, g.t); g.at.lerpVectors(g.from, to, e); g.at.y = mix(g.from.y, to.y, e) + g.high * Math.sin(Math.PI * e); g.yaw = g.yaw0 + wrap(yaw0 - g.yaw0) * e; f.tip = 0.45 * Math.sin(Math.PI * Math.min(1, g.t * 1.3)) * (g.t < 0.77 ? 1 : 0); f.on = false; G.shift -= side * 0.022 * Math.sin(Math.PI * g.t); G.drop += 0.006 * Math.sin(Math.PI * g.t); }
      const p = local(g.at); f.an.copy(p); f.az = p.z; f.yaw = wrap(g.yaw - yaw0); if (g.t >= 1) f.tip = 0;
    });
    if (!walking && G.was) { G.was = false; if (G.feet.every((f) => f.t < 1)) { const far = G.feet.map((g, i) => g.at.distanceTo(where.localToWorld(want[i].clone()))), hold = far[0] > far[1] ? 1 : 0; if (G.feet[hold].from.y - r.footL.y < 0.03) { G.feet[hold].t = 1; G.feet[hold].at.copy(G.feet[hold].from).setY(where.localToWorld(want[hold].clone()).y); } } }
    if (!walking && !moving && sit < 0.02 && G.feet.every((f) => f.t >= 1)) { const off = G.feet.map((g, i) => g.at.distanceTo(where.localToWorld(want[i].clone())) / 0.075 + Math.abs(wrap(yaw0 - g.yaw)) / 0.38), i = off[0] > off[1] ? 0 : 1; if (off[i] > 1) this.lift(G.feet[i], clamp(0.24 + 0.05 * off[i], 0.26, 0.42)); } void idle;
  }
  private lift(g: Planted, long: number) { g.from.copy(g.at); g.yaw0 = g.yaw; g.t = 0; g.long = long; g.high = 0.034 * (1 - 0.6 * this.m.shuffle); }
  /** How high the hips can be with the legs that carry them nearly straight, and still reaching the floor. */
  private within(feet: Foot[], hip: THREE.Vector3, straight: number, w: number): number { const r = this.rest, L = (r.shinL.distanceTo(r.thighL) + r.footL.distanceTo(r.shinL)) * straight; let top = 9; const some = feet.some((f) => f.on && !(w < 0.5 && f.free)); feet.forEach((f, i) => { if (some && (!f.on || (w < 0.5 && f.free))) return; const z = f.an.z - hip.z, x = f.an.x - hip.x - (i ? -1 : 1) * r.thighL.x; top = Math.min(top, f.an.y + Math.sqrt(Math.max(0.2, L * L - z * z - x * x)) + r.hips.y - r.thighL.y); }); return top; }

  /** Everything that only happens once somebody has been asked to act. Until then this answers null, and they move as they always did. */
  private act(pose: Pose, dt: number, where: THREE.Object3D, w: number, sit: number): Acting | null {
    if (!this.acting) { if (!(pose.lively || pose.feel || pose.act || pose.doing || pose.holds || pose.bound || pose.haste)) return null; this.acting = new Acting(this.seed, this.m); this.weight = this.m.lean; this.breathes = this.acting.r(70) * 20; this.airs = 0.88 + 0.26 * this.acting.r(71); }
    const A = this.acting, T = this.t, G = this.ground, at = va.setFromMatrixPosition(where.matrixWorld).clone(), yaw = Math.atan2(where.matrixWorld.elements[8], where.matrixWorld.elements[10]), c = Math.cos(yaw), s = Math.sin(yaw), m = pose.mate, d = m && { x: (m.at.x - at.x) * c - (m.at.z - at.z) * s, z: (m.at.x - at.x) * s + (m.at.z - at.z) * c };
    A.update({ feel: pose.feel, act: pose.act, doing: pose.doing, holds: ((h) => (h === 'pen' ? null : h))(this.has(pose)), bound: pose.bound, talk: this.talk, sit, walk: w, laden: !!this.o.bag, tied: this.o.bag === 'cane' && sit < 0.5 || this.o.bag === 'briefcase' && sit < 0.5, mate: d, table: pose.table !== undefined, hears: !!pose.gaze }, dt); this.haste = chase(this.haste, pose.haste ?? 0, 5, dt); this.long = pose.step ?? this.step * (1 + 0.22 * this.haste);
    this.breathes += dt * 1.35 * this.airs * Math.max(0.3, 1 + A.now.rate); this.air = Math.sin(this.breathes) * 0.8 + 0.2 * Math.sin(this.breathes * 2 - 0.6); const sob = smooth(0.15, 0.6, noise(T * 0.55, 61, 0)) * Math.sin(T * 13); G.shiver = A.now.shake * (0.03 * sob + 0.012 * noise(T * 9, 63, 0)); this.beat = Math.max(A.stroke, this.beat * Math.exp(-dt * 6));
    // Weight goes from one leg to the other now and then, and more often on nerves
    if (T > this.swap) { this.weight = -Math.sign(this.weight || 1) * (0.35 + 0.6 * A.r(T)); this.swap = T + (4 + 6 * A.r(T + 1)) / (0.7 + 0.8 * this.m.nerves); }
    // How the body is really travelling: it leans into speed, back out of a stop, and into a turn
    if (dt > 0) { const F = G.vel; if (!G.seen || at.distanceTo(G.at) > 0.8) { G.at.copy(at); G.yaw = yaw; G.seen = true; } const vx = (at.x - G.at.x) / dt, vz = (at.z - G.at.z) / dt, x = vx * c - vz * s, z = vx * s + vz * c, spin = Math.atan2(Math.sin(yaw - G.yaw), Math.cos(yaw - G.yaw)) / dt, k = 1 - Math.exp(-dt * 12), az = ((z - F.z) * k) / dt; F.x += (x - F.x) * k; F.z += (z - F.z) * k; G.spin += (spin - G.spin) * k; G.at.copy(at); G.yaw = yaw; G.pitch = chase(G.pitch, clamp(az * 0.022, -0.13, 0.13) + this.haste * 0.42 * w, 9, dt); G.bank = chase(G.bank, clamp(G.spin * F.z * 0.035, -0.12, 0.12), 8, dt);
      // Loose cloth is left behind, then swings through
      const n = Math.max(1, Math.ceil(dt / 0.02)), e = dt / n, a = this.stride * Math.PI * 4; for (let i = 0; i < n; i++) { const tx = -F.x * 0.05, tz = -F.z * 0.05 * (1 + 0.35 * this.haste) + Math.sin(a) * 0.012 * w; G.blown.x += (55 * (tx - G.sway.x) - 5.2 * G.blown.x) * e; G.blown.z += (55 * (tz - G.sway.z) - 5.2 * G.blown.z) * e; G.sway.addScaledVector(G.blown, e); } }
    return A;
  }
  /** What's really in their hands: filming or writing with nothing to do it with brings its own. */
  has(pose: Pose): Thing | 'pen' | null { return pose.holds ?? (pose.doing === 'film' ? 'phone' : pose.doing === 'write' ? (pose.table === undefined ? 'notebook' : 'pen') : null); }
  get lively() { return !!this.acting; }
  /** Where a bone is, in the space they stand in. */
  joint(n: Bone, out = new THREE.Vector3()) { return out.copy(this.p[n]); }
  /** Where whatever they hold is, in the space they stand in. */
  readonly held = new THREE.Matrix4();
  private acting: Acting | null = null; private haste = 0; private long = 0; private weight = 0; private swap = 5; private breathes = 0; private airs = 1; private over = 0; private perch = 0; private dart = { x: 0, y: 0, until: 0 }; private air = 0; private beat = 0; private away = 1; private tall = 0; private crook = 0;
  private ground: Ground = { at: new THREE.Vector3(), yaw: 0, seen: false, was: false, vel: new THREE.Vector3(), spin: 0, pitch: 0, bank: 0, shift: 0, drop: 0, shiver: 0, sway: new THREE.Vector3(), blown: new THREE.Vector3(), feet: [0, 1].map(() => ({ at: new THREE.Vector3(), from: new THREE.Vector3(), last: new THREE.Vector3(), yaw: 0, yaw0: 0, t: 1, long: 0.3, high: 0.03, known: false })) };

  update(pose: Pose, where: THREE.Object3D, dt: number, U: SkinUniforms) {
    dt = Math.min(dt, 0.1); const { q, p, rest: r, m, s, b, o } = this, T = (this.t += dt), H = s.height, L = s.heel, snap = this.first; this.first = false; const go = (a: number, c: number, k: number) => (snap ? c : chase(a, c, k, dt));
    this.walk = go(this.walk, pose.gait === 'walk' ? 1 : 0, pose.gait === 'walk' ? 7 : 6); this.sit = snap ? (pose.gait === 'sit' ? 1 : 0) : clamp(this.sit + (pose.gait === 'sit' ? dt : -dt) / 0.95); this.smile = go(this.smile, pose.smile, 5); this.talk = go(this.talk, pose.talk, 9); if (pose.gait === 'walk') this.stride = pose.stride;
    const w = this.walk * (1 - this.sit), sit = this.sit * this.sit * (3 - 2 * this.sit), idle = (1 - w) * (1 - sit), ph = this.stride, a = ph * Math.PI * 2, sw = m.sway, sl = Math.sin(a);
    const A = this.act(pose, dt, where, w, sit), D = A ? A.now : NONE, breath = A ? this.air : Math.sin(T * 1.35), h = this.haste, G = this.ground, feet = this.steps(pose, where, dt, w, sit, idle, ph);

    // Hips: they drop, roll and turn with each step
    const lean = (A ? this.weight : m.lean) * idle, drift = noise(T * 0.22, 3, 1) * (0.4 + m.nerves), hip = p.hips.copy(r.hips), legL = r.thighL.y - r.footL.y; hip.x += lean * 0.026 * H * 0.6 + drift * 0.006 * idle + Math.cos(a) * -(0.008 + 0.012 * sw) * w; hip.y += w * (-0.027 * this.small + (0.017 + 0.006 * m.bounce) * this.small * -Math.cos(a * 2 - 0.69)) - Math.abs(lean) * 0.007 * H - m.stoop * 0.012 * H * (1 - sit);
    // To reach a table they bend as far as their own arms need, which is further for the tall
    if (A && sit < 0.5) { let w2 = 0; for (const a of A.arms) for (const l of a) if (l.s === 'table') w2 = Math.max(w2, l.w * smooth(0.25, 0.05, l.v[1])); if (w2 > 0) { const high = (pose.table ?? 0.76) + 0.02 + 0.86 * (r.foreL.distanceTo(r.armL) + r.handL.distanceTo(r.foreL)), body = r.armL.y - r.hips.y, need = Math.acos(clamp((high - r.hips.y + 0.03) / body, 0.4, 1)) * 1.05; D.bend = Math.max(D.bend, mix(D.bend, need, w2)); } }
    // Sitting back from it, they lean in instead
    if (A && sit >= 0.5 && beyond(pose) > 0) { let more = 0, on = 0; for (const a of A.arms) for (const l of a) if (l.s === 'table') on = Math.max(on, l.w); this.perch = chase(this.perch, Math.min(0.14, beyond(pose) * 0.55) * on, 4, dt);   // first they come forward on the seat
      const R = r.foreL.distanceTo(r.armL) + r.handL.distanceTo(r.foreL), body = r.armL.y - r.hips.y, dy = 0.46 + 0.05 * H + body - (pose.table ?? 0.76), far = Math.sqrt(Math.max(0.04, (0.95 * R) ** 2 - dy * dy)); for (const a of A.arms) for (const l of a) if (l.s === 'table') more = Math.max(more, l.w * Math.asin(clamp((l.v[2] + beyond(pose) - this.perch - far) / body, 0, 0.7))); const was = D.bend; D.bend = clamp(D.bend + more, 0, Math.max(D.bend, 0.62)); this.over = D.bend - was; } else { this.over = 0; this.perch = chase(this.perch, 0, 4, dt); }
    if (A) { hip.x += D.shift + G.shift; hip.z -= Math.sin(D.bend) * 0.13 * H * (1 - sit) - h * 0.02 * w; const down = D.sink * H * (1 - sit) + G.drop; { const high = this.within(feet, hip, 0.998, 0); this.tall = this.tall && w < 0.9 ? chase(this.tall, high, 14, dt) : high; } if (sit < 1) hip.y = mix(mix(this.tall, Math.min(hip.y, this.within(feet, hip, 0.992, 1)), smooth(0, 0.6, w)), hip.y, sit) - down; }
    const seat = 0.46 + 0.05 * H + 0.012 * Math.max(0, s.weight), hy = seat + (r.hips.y - r.thighL.y); hip.y = mix(hip.y, hy, sit); hip.z = mix(hip.z - 0.02 * m.stoop, -0.075 + this.perch, sit) - Math.sin(Math.PI * this.sit) * 0.06;
    const e = new THREE.Euler(), roll = (sl * (0.035 + 0.055 * sw) * w + lean * 0.05 * (0.6 + sw)) * 1, hipTurn = Math.cos(a) * (0.08 + 0.05 * sw) * w; q.hips.setFromEuler(e.set(-0.06 * sit + D.bend * 0.42 + G.pitch * 0.5, hipTurn * (1 + 0.5 * h), -roll - D.list * 0.2 * (1 - sit) - G.bank));
    // The back: a curve for the old, a lift for the proud, and a bow as they sit down
    const bow = Math.sin(Math.PI * this.sit) * 0.42, up = 1 - 0.9 * Math.min(1, Math.abs(this.twist) / 0.6), st = m.stoop * up, pr = m.proud * up, k = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(e.set(x, y, z));
    // Where they are looking
    let gy = 0, gp = 0; const eye = V([0, b.at.head[1] + 0.045 * (H / 1.7), 0.08]), look = pose.gaze ? where.worldToLocal(pose.gaze.clone()) : null; if (look) { eye.y += hip.y - r.hips.y; const dx = look.x - eye.x, dz = look.z - eye.z + 0.08; gy = Math.atan2(dx, dz); gp = Math.atan2(look.y - eye.y, Math.hypot(dx, dz)); if (A) gy = clamp(gy, -2.25, 2.25); else if (Math.abs(gy) > (sit > 0.5 ? 2.1 : 1.9)) { gy = Math.sign(gy) * 0.5; gp = 0; } }
    else { if (A && sit < 0.5 && pose.act?.what === 'nod') { /* a nod to nobody still faces forward */ } if (T > this.glance.until) { const n = (v: number) => noise(T * 3.1, v, 7); this.glance = { x: n(1) * (0.35 + 0.3 * m.nerves), y: n(5) * 0.1 - 0.03, until: T + 1.6 + 3 * Math.abs(n(9)) }; } gy = this.glance.x * (1 - 0.7 * w); gp = this.glance.y; }
    if (A && D.avert) { const k = clamp(D.avert); gy = mix(gy, D.lookX, k); gp = mix(gp, D.lookY, k); }
    if (A && look) gp += this.over * 0.95;   // leaning over a table, they still look up at you
    // Looking at one thing for a while: the head drifts, and the eyes go from one part of it to another
    if (A && look && !pose.still) { gy += 0.035 * noise(T * 0.45, 71, 0); gp += 0.022 * noise(T * 0.4, 73, 0); if (T > this.dart.until) this.dart = { x: 0.16 * noise(T * 5.3, 75, 0), y: 0.13 * noise(T * 5.9, 77, 0), until: T + 0.35 + 1.7 * Math.abs(noise(T * 6.7, 79, 0)) }; } else if (A) this.dart.x = this.dart.y = 0;
    const far = (A ? Math.max(sit, 0.8) : sit) * clamp(Math.abs(gy) - 1.1, 0, 0.9) * Math.sign(gy); this.twist = go(this.twist, far, 4); gy = clamp(gy - far, -1.25, 1.25);   // sitting down, they turn from the waist to look behind them, and sit up to do it: a stoop turned sideways looks like falling over
    gp = clamp(gp, -0.55, 0.45); this.yaw = go(this.yaw, clamp(gy * 0.86, -1.1, 1.1), 5); this.pitch = go(this.pitch, gp * 0.8, 5); this.ex = go(this.ex, clamp((gy - this.yaw) / 0.45 + this.dart.x, -1, 1), 22); this.ey = go(this.ey, clamp((gp - this.pitch) / 0.35 + this.dart.y, -1, 1), 22);
    const M0 = MOODS[m.mood], nod = this.talk * (noise(T * 2.3, 11, 0) * 0.055) - M0.chin + D.head * 0.62 + G.shiver * 0.6 + this.beat * 0.05, tilt = M0.tilt * (1 - w) + noise(T * 0.35, 21, 0) * 0.026 + this.talk * noise(T * 1.7, 31, 0) * 0.05 - D.tilt, yw = this.yaw + D.turn, pt = this.pitch;
    const bend: Partial<Record<Bone, THREE.Quaternion>> = {
      belly: k(0.05 * st + 0.03 * w - 0.03 * pr + bow * 0.5 + 0.04 * sit + D.bend * 0.33 + D.curve * 0.3 + G.pitch * 0.3, yw * 0.07 + (this.twist + D.twist) * 0.45 - hipTurn * 0.9, roll * 0.75 * up - D.list * 0.45), chest: k(0.3 * st - 0.07 * pr + bow * 0.5 + (A ? -0.013 * (1 + D.breath) : 0.006) * breath + (s.age > 60 ? 0.03 : 0) + D.bend * 0.25 + D.curve * 0.7 + G.shiver, yw * 0.11 + (this.twist + D.twist) * 0.55 - hipTurn * 0.8 * m.swing * (1 + 0.6 * h), (roll * 0.45 - lean * 0.012) * up - D.list * 0.55), neck: k(0.24 * st + 0.02 - 0.02 * pr - bow * 0.3 - pt * 0.3 + D.neck * 1.3 + D.head * 0.38 - G.pitch * 0.35, yw * 0.34, tilt * 0.4), head: k(-0.5 * st - bow * 0.35 + 0.02 * pr * -1 - pt * 0.7 + nod - D.neck * 1.3 - G.pitch * 0.35, yw * 0.48, tilt - roll * 0.25),
      jaw: k(this.open * 0.09, 0, 0),
    };
    const put = (n: Bone, l?: THREE.Quaternion) => { const f = PARENT[n]!; q[n].copy(q[f]); if (l) q[n].multiply(l); p[n].copy(r[n]).sub(r[f]).applyQuaternion(q[f]).add(p[f]); };
    for (const n of ['belly', 'chest', 'neck', 'head', 'jaw'] as const) put(n, bend[n]); for (const n of ['clavL', 'clavR'] as const) put(n, k(0, (n === 'clavL' ? -1 : 1) * D.fwd * 2, (n === 'clavL' ? 1 : -1) * ((A ? 0.03 * (1 + D.breath) : 0.012) * breath - 0.02 * pr + 0.05 * st + D.up * 1.15)));

    // Legs
    const hh = new THREE.Quaternion(); for (const [side, thigh, shin, foot, toes] of [[1, 'thighL', 'shinL', 'footL', 'toesL'], [-1, 'thighR', 'shinR', 'footR', 'toesR']] as const) {
      put(thigh); const { an, az, tip, on, free, yaw } = feet[side > 0 ? 0 : 1];
      const kneeZ = -0.075 + (r.thighL.y - r.shinL.y) * 0.98, sx = side * (0.075 * H * 0.6 + 0.03 + 0.03 * m.wide + 0.02 * Math.max(0, s.weight)), sf = new THREE.Vector3(sx * (s.frame > 0.5 ? 1.15 : 0.7), r[foot].y, kneeZ + 0.03 + (free ? 0.07 : -0.02)); an.lerp(sf, sit); if (sit > 0 && sit < 1) an.z = mix(az, sf.z, smooth(0, 0.5, sit));
      const hipAt = p[thigh], pole = new THREE.Vector3(side * (0.1 + 0.16 * m.wide + (s.frame > 0.5 ? 0.06 : 0)) * (1 - 0.6 * w), 0.25 * sit, 1), l1 = r[shin].distanceTo(r[thigh]), l2 = r[foot].distanceTo(r[shin]); reach(hipAt, an, l1, l2, pole, p[shin]); p[foot].copy(an);
      const d0 = r[shin].clone().sub(r[thigh]), d1 = r[foot].clone().sub(r[shin]); turn(q[thigh], d0, Z, p[shin].clone().sub(hipAt), pole); turn(q[shin], d1, Z, an.clone().sub(p[shin]), pole); q[foot].setFromAxisAngle(X, tip).premultiply(hh.setFromAxisAngle(Y, side * (0.1 + 0.1 * m.wide) * (1 - 0.6 * w) + yaw * (1 - sit))); q[toes].copy(q[foot]); if (tip > 0) q[toes].multiply(hh.setFromAxisAngle(X, -tip * (on ? 1 : 0.4))); p[toes].copy(r[toes]).sub(r[foot]).applyQuaternion(q[foot]).add(p[foot]);
    }
    void legL;

    // Arms: swinging, or resting somewhere
    const uL = r.foreL.distanceTo(r.armL), fL = r.handL.distanceTo(r.foreL), cq = q.chest, chestAt = (v: THREE.Vector3) => v.sub(r.chest).applyQuaternion(cq).add(p.chest), carry = o.bag && o.bag !== 'cane' && o.bag !== 'clutch';
    for (const [side, arm, fore, hand, fing, clav] of [[1, 'armL', 'foreL', 'handL', 'fingL', 'clavL'], [-1, 'armR', 'foreR', 'handR', 'fingR', 'clavR']] as const) {
      put(arm); const S = r[arm].x * side, hips = Math.asin(clamp((o.girth + 0.03 - S) / (uL + fL * 0.9), 0.05, 0.5)), out = A && o.skirt ? Math.max(hips, ...o.skirt.map((x, i) => Math.asin(clamp((x + 0.022 - S) / (uL + fL + i * 0.05 * this.s.height), 0.05, 0.5)))) : hips, right = side < 0, sv = Math.cos(a + (right ? Math.PI : 0) + 0.25), amp = m.swing * (right && carry ? 0.35 : 1) * (o.cape ? 0.3 : 1) * (1 + 0.55 * h);
      const pitch = (0.3 * -sv * amp - 0.05) * -1 * w + 0.03 * idle, el = 0.16 + 0.05 * st + w * (0.08 + 0.2 * amp * Math.max(0, -sv)) + 0.05 * noise(T * 0.3, side, 4) * m.nerves + 0.75 * h * w, base = q[clav].clone().slerp(q.hips, 0.35 * (1 - sit)); q[arm].copy(base).multiply(k(pitch, 0, 0)).multiply(hh.setFromAxisAngle(Z, -side * (this.out - out))); q[fore].copy(q[arm]).multiply(k(-el, side * -0.1, side * -0.04)); q[hand].copy(q[fore]).multiply(hh.setFromAxisAngle(this.along(side), side * 0.55)).multiply(k(0.02, 0, side * -0.03));
      let how: Hold = m.hands, amt = 1 - smooth(0.05, 0.5, w) * (m.hands === 'pockets' || m.hands === 'behind' || m.hands === 'lapel' ? 0 : 1), grip = 0.25; if (right && (carry || o.bag === 'clutch')) { how = o.bag === 'clutch' ? 'clutch' : 'sides'; amt = o.bag === 'clutch' ? 1 : 0; grip = o.bag === 'clutch' ? 0.45 : 1.25; } if (right && o.bag === 'cane') { how = 'cane'; amt = 1; grip = 1.1; } if (!right && (o.bag && (how === 'clasped' || how === 'folded' || how === 'behind'))) { how = 'sides'; } if (o.cape && how !== 'cane') how = 'sides'; if (how === 'hip' && right) how = 'sides';
      let next: Hold | null = null, over = 0; if (A && how !== 'cane' && how !== 'clutch' && !(right && carry)) { const R = A.rest, own = how, as = (x: Rest): Hold => { const y: Hold = x === 'own' ? own : x === 'folded' || x === 'fists' || x === 'hug' || x === 'wring' ? 'sides' : x; return (!right && o.bag && (y === 'clasped' || y === 'folded' || y === 'behind')) || o.cape || (y === 'hip' && right) ? 'sides' : y; }; how = as(R.from); next = as(R.to); over = smooth(0, 1, R.k); if (how === 'sides' && next === 'sides') next = null; amt = 1 - smooth(0.05, 0.5, w) * (how === 'pockets' || next === 'pockets' || how === 'behind' ? h : 1); }
      const go2 = (kind: Hold, amount: number) => {
        if (kind === 'sides' || amount < 0.003) return; const B0 = b.at, waist = (B0.belly[1] + B0.hips[1]) / 2, c = (x: number, y: number, z: number) => chestAt(new THREE.Vector3(x * side, y, z)); let to: THREE.Vector3, pole = new THREE.Vector3(side * 0.7, -0.25, -1), palm: THREE.Quaternion | null = null, curl = grip;
        if (kind === 'clasped') { to = c(0.055, B0.hips[1] + 0.015 * H, o.front + 0.055); pole.set(side * 1, -0.2, -0.75); curl = 0.35; } else if (kind === 'behind') { to = c(0.045, B0.hips[1] + 0.02 * H, -o.back - 0.045); pole.set(side * 0.75, -0.1, -1); curl = 0.3; } else if (kind === 'folded') { to = c(-0.085 + (right ? 0.02 : 0), B0.chest[1] + (right ? 0.012 : -0.022) * H, o.front + (right ? 0.085 : 0.045)); pole.set(side * 1, -0.75, 0.1); curl = 0.25; } else if (kind === 'hip') { to = c(o.girth + 0.012, waist + 0.012 * H, 0.0); pole.set(side * 1, 0.1, -0.45); curl = 0.5; } else if (kind === 'pockets') { to = c(o.girth - 0.03, B0.hips[1] - 0.02 * H, 0.02); pole.set(side * 0.8, -0.1, -1); curl = 0.5; } else if (kind === 'lapel') { to = right ? c(o.girth, B0.hips[1], 0.04) : c(0.075, B0.chest[1] - 0.01 * H, o.front + 0.05); pole.set(side * 1, -0.5, -0.3); curl = 0.7; if (right) return; } else if (kind === 'clutch') { to = c(0.12, waist + 0.03 * H, o.front + 0.085); pole.set(side * 0.9, -0.3, -0.8); } else if (kind === 'cane') { const f = this.foot(ph, 0.8), z = mix(0.13, r.footL.z + f.z * 0.92 + 0.1, w), y = f.y * w * 0.8; to = new THREE.Vector3(-(o.girth + 0.075), b.at.bag[1] + y + 0.012, 0.12 + z * 0.22); this.cane.set(to.x - 0.01, y, z); pole.set(side * 0.5, 0, -1); } else { to = new THREE.Vector3(side * 0.085, p.thighL.y + 0.05 * H + 0.03, p.hips.z + 0.27); pole.set(side * 0.8, -0.4, -0.7); curl = 0.3; }
        if (kind === 'lap' && A) { to.x += 0.02 * noise(T * 0.2, 81, 0); to.z += 0.03 * noise(T * 0.17, 83, side); }
        if (kind === 'lap' && this.twist) { to.sub(p.hips).applyAxisAngle(Y, this.twist * 0.8).add(p.hips); to.y += 0.02 * Math.abs(this.twist); }   // hands stay in front of the chest
        pole.applyQuaternion(cq); const at = p[arm], el2 = new THREE.Vector3(); reach(at, to, uL, fL, pole, el2); const bent = new THREE.Vector3(0, 0, -1), qa = turn(new THREE.Quaternion(), r[fore].clone().sub(r[arm]), bent, el2.clone().sub(at), pole), qf = turn(new THREE.Quaternion(), r[hand].clone().sub(r[fore]), bent, to.clone().sub(el2), pole); q[arm].slerp(qa, amount); q[fore].slerp(qf, amount); const qh = q[fore].clone(); if (kind === 'clasped' || kind === 'lap') qh.multiply(k(-0.15, 0, side * 0.25)); else if (kind === 'hip') qh.multiply(k(0.2, 0, side * -0.7)); else if (kind === 'cane') qh.multiply(k(-0.35, 0, 0)); q[hand].slerp(palm ?? qh, amount); grip = mix(grip, curl, amount);
      };
      go2(how, amt * (1 - sit) * (next === 'sides' ? 1 - over : 1)); if (next) go2(next, amt * (1 - sit) * over); go2('lap', sit); const fingers = A ? this.curl(Math.max(grip, 0.25 + 0.4 * w * (0.6 + 0.6 * h))) : null; if (A) for (const l of A.arms[right ? 1 : 0]) this.place(l, side, arm, fore, hand, clav, uL, fL, pose, where, fingers!); const near = (n: Bone, f: Bone) => p[n].copy(r[n]).sub(r[f]).applyQuaternion(q[f]).add(p[f]); near(fore, arm); near(hand, fore); near(fing, hand); if (right && this.talk > 0.05) grip *= 1 - 0.3 * this.talk; q[fing].copy(q[hand]).multiply(hh.setFromAxisAngle(this.bendAxis(side), grip * (1 + 0.15 * noise(T * 0.4, side, 9) * m.nerves))); if (fingers) this.knuckles(side, fingers, T, U);
    }

    // Whatever they carry hangs from the hand, or waits on the floor
    if (o.bag) {
      const g = this.gripAt.set(0, 0, 0).copy(r.fingR).lerp(V(b.tip.handR), 0.2).sub(r.fingR).applyQuaternion(q.fingR).add(p.fingR), bagP = p.bag.copy(g); q.bag.identity(); if (o.bag === 'cane') { const d = g.clone().sub(this.cane); q.bag.setFromUnitVectors(Y, d.normalize()); if (sit > 0.5) p.bag.y = -50; } else if (o.bag === 'clutch') { q.bag.copy(q.chest).multiply(k(0, Math.PI / 2 - 0.25, 0)); bagP.y += 0.04; bagP.addScaledVector(Z.clone().applyQuaternion(q.chest), 0.012); } else q.bag.setFromEuler(e.set(0.12 * Math.sin(a - 0.6) * w, -0.12, 0)); if (o.bag === 'clutch' && sit > 0.5) p.bag.y = -50; else if (A && ['notebook', 'camera'].includes(this.has(pose) ?? '')) p.bag.y = -50; else if (sit > 0 && o.bag !== 'cane') bagP.lerp(new THREE.Vector3(-0.36, (o.bagTall ?? 0.3) + 0.004, 0.02), sit);
    }
    if (A) this.carrying(pose, A, U);
    // A bag slides up into the crook of an arm that's needed for something else
    if (A && o.bag && ['handbag', 'tote', 'clutch'].includes(o.bag) && sit < 0.5) { let busy = 0; for (const l of A.arms[1]) busy = Math.max(busy, l.w * (l.v[1] > -0.75 || l.s !== 'chest' ? 1 : 0)); this.crook = chase(this.crook, busy, 7, dt); if (this.crook > 0.01) { if (o.bag === 'clutch') { if (this.crook > 0.5) p.bag.y = -50; } else { const c = p.foreR.clone().lerp(p.handR, 0.2); c.y -= 0.035; p.bag.lerp(c, smooth(0, 1, this.crook)); } } }
    // Into the shader: three rows for each bone
    const R = U.uBones.value, M = m1; for (const n of BONES) { const i = B[n] * 3, c = r[n], w2 = p[n]; M.makeRotationFromQuaternion(q[n]); const E = M.elements; for (let j = 0; j < 3; j++) R[i + j].set(E[j], E[4 + j], E[8 + j], w2.getComponent(j) - E[j] * c.x - E[4 + j] * c.y - E[8 + j] * c.z); }

    // The face
    if (T > this.nextBlink) { this.blink = 1; this.nextBlink = T + 1.8 + 4 * Math.abs(noise(T * 7, 2, 2)); } if (pose.still) this.blink = 0; this.blink = Math.max(0, this.blink - dt / 0.17); const shut = Math.sin(Math.PI * Math.min(1, this.blink)) ** 0.6 * (this.blink > 0 ? 1 : 0), F = U.uFace.value, lid = clamp(1 - shut) * clamp(1 - 0.3 * M0.lids - 0.05 * this.smile, 0, 1.12) * (A ? 1 : 1);
    const beat = Math.max(0, noise(T * 7.5, 41, 0) * 0.9 + 0.35) * smooth(-0.5, 0.1, noise(T * 1.6, 43, 0)); this.open = go(this.open, this.talk * beat, 24); this.busy = go(this.busy, this.talk * noise(T * 1.1, 51, 0), 6); F[6].set(this.ex, this.ey, lid, lid); F[7].set(this.open, M0.mouth * (1 - this.smile) + this.smile, M0.brow * (1 - 0.6 * this.smile), M0.lift + 0.18 * this.smile + 0.4 * this.busy); F[9].x = M0.under * (1 - this.smile) + 0.55 * this.smile; F[9].y = M0.side * (1 - 0.5 * this.smile); F[9].z = M0.quirk;
    if (A) this.feel(D, M0, clamp(1 - shut), F, U);
  }
  private twist = 0; private cane = new THREE.Vector3(); private gripAt = new THREE.Vector3(); private axes: Partial<Record<number, THREE.Vector3>> = {};
  private limbs: Partial<Record<number, THREE.Vector3>> = {}; private along(side: number) { return (this.limbs[side] ??= (side > 0 ? this.rest.handL.clone().sub(this.rest.foreL) : this.rest.handR.clone().sub(this.rest.foreR)).normalize()); }
  /** Fingers fold towards the palm. */
  private bendAxis(side: number): THREE.Vector3 { return (this.axes[side] ??= (() => { const d = V(side > 0 ? this.b.tip.handL : this.b.tip.handR).sub(side > 0 ? this.rest.handL : this.rest.handR).normalize(), palm = new THREE.Vector3(-side, 0, 0); return d.clone().cross(palm.addScaledVector(d, -palm.dot(d)).normalize()).normalize(); })()); }

  // ————— acting —————
  /** A feeling lies over the resting face, which gives way to it. */
  private feel(D: ReturnType<typeof still>, M0: (typeof MOODS)[Mood], up: number, F: THREE.Vector4[], U: SkinUniforms) {
    const much = clamp(Math.max(Math.abs(D.brow), Math.abs(D.mouth), Math.abs(D.lift), Math.abs(D.lids), D.press)), own = (1 - 0.92 * much) * (1 - this.smile), s = this.smile, lids = M0.lids * (1 - 0.75 * much) + D.lids, lid = up * clamp(1 - 0.36 * lids - 0.05 * s - 0.64 * smooth(0.72, 1, D.lids), 0, 1.12); F[6].z = F[6].w = lid;
    const loud = 1 + 0.35 * clamp(D.press * Math.max(0, D.brow)) + 0.25 * Math.max(0, D.mouth); F[7].set(Math.min(1.25, this.open * loud + D.part), clamp(M0.mouth * own + s + D.mouth * (1 - 0.5 * s), -0.8, 1.05), clamp(M0.brow * own + D.brow * (1 - 0.4 * s), -1.45, 1.35), M0.lift * (0.3 + 0.7 * own) + D.lift + 0.18 * s + 0.4 * this.busy);
    F[9].x = clamp(M0.under * own + D.under + 0.55 * s, 0, 0.8); F[9].y = M0.side * own + D.side; F[9].z = M0.quirk * own + D.quirk; F[5].z = D.press * (1 - clamp(this.open * 2.5)) * (1 - 0.6 * s); F[5].w = D.wide * (1 - s); F[10]?.set(D.flush, D.wet, 0, 0); U.uSway?.value.set(this.ground.sway.x, 0, this.ground.sway.z, Math.min(0.03, Math.abs(this.ground.spin) * 0.008)).multiplyScalar(1 - this.sit);
  }
  /** The old single measure of how closed a hand is, as seven. */
  private curl(grip: number): number[] { const a = v7('easy'), z = v7('hook'), k = clamp((grip - 0.25) / 0.95); return a.map((n, i) => mix(n, z[i], k)); }
  /** Brings a hand to where it's wanted: the shoulder and elbow bend to reach it, the wrist turns as far as a wrist can, and the forearm rolls with it. */
  private place(l: Limb, side: number, arm: Bone, fore: Bone, hand: Bone, clav: Bone, uL: number, fL: number, pose: Pose, where: THREE.Object3D, fingers: number[]) {
    if (l.w < 0.002) return; const { q, p, rest: r, b, o } = this, v = l.v, H = this.s.height, R = uL + fL, at = new THREE.Vector3(), palm = new THREE.Vector3(v[3] * side, v[4], v[5]), pole = new THREE.Vector3(v[7] * side, v[8], v[9]), along = new THREE.Vector3(v[17] * side, v[18], v[19]), cq = q.chest;
    if (l.s === 'chest') { let z = v[2] * R; const wide = o.girth + 0.02, x = v[0] * R, y = v[1] * R; if (x < wide && y < -0.02) { const f = o.front + (v[2] <= 0.07 ? 0.022 + v[2] * 0.4 : 0.05); z = Math.max(z, mix(z, f, smooth(wide, wide - 0.05, x))); } at.set(x * side, r.armL.y + y - r.chest.y, z - r.chest.z).applyQuaternion(cq).add(p.chest); palm.applyQuaternion(cq); along.applyQuaternion(cq); pole.applyQuaternion(cq); }
    else if (l.s === 'face') { const U = (b.tip.crown[1] - b.mouth[1]) / 0.1725, eye = b.tip.crown[1] - 0.115 * U; at.set(v[0] * side * U, eye + v[1] * U - r.head.y, 0.012 + v[2] * U - r.head.z).applyQuaternion(q.head).add(p.head); palm.applyQuaternion(q.head); along.applyQuaternion(q.head); pole.applyQuaternion(cq); }
    else if (l.s === 'table') at.set(v[0] * side, (pose.table ?? 0.76) + v[1], v[2] + beyond(pose));
    else if (l.s === 'aim') { const d = pose.gaze ? where.worldToLocal(pose.gaze.clone()).sub(p[arm]) : new THREE.Vector3(-side * 0.05, -0.04, 1); d.z = Math.max(d.z, 0.35 * Math.hypot(d.x, d.y)); d.normalize(); const x = new THREE.Vector3().crossVectors(Y, d).normalize(), y = new THREE.Vector3().crossVectors(d, x), to = (n: THREE.Vector3) => n.set(n.x * x.x + n.y * y.x + n.z * d.x, n.x * x.y + n.y * y.y + n.z * d.y, n.x * x.z + n.y * y.z + n.z * d.z); at.set(v[0] * side, v[1], v[2]).multiplyScalar(R); to(at).add(p[arm]); to(palm); }
    else { const m = pose.mate; if (!m) return; const yaw = m.yaw, c = Math.cos(yaw), s = Math.sin(yaw), me = va.setFromMatrixPosition(where.matrixWorld), dx = me.x - m.at.x, dz = me.z - m.at.z, lx = dx * c - dz * s, near = Math.abs(lx) > 0.16 ? Math.sign(lx) : -side, spin = (n: THREE.Vector3) => { const { x, z } = n; n.x = x * c + z * s; n.z = -x * s + z * c; return n; }, low = m.sits ? 0.53 * m.tall - (0.46 + 0.08 * m.tall) : 0; at.set(v[0] * m.tall * near, v[1] * m.tall - low, v[2] < 0 ? v[2] * m.back - 0.012 : v[2] * m.front); spin(at).add(new THREE.Vector3(m.at.x, m.at.y, m.at.z)); where.worldToLocal(at); palm.set(v[3] * near, v[4], v[5]); const back = new THREE.Matrix4().copy(where.matrixWorld).invert(); spin(palm).transformDirection(back); if (along.lengthSq() > 0) { along.set(v[17] * near, v[18], v[19]); spin(along).transformDirection(back); } pole.applyQuaternion(cq); }
    // The shoulder goes along with a long reach
    if (l.s === 'table') { const S0 = p[arm], dy = at.y - S0.y, far = Math.sqrt(Math.max(0.01, (R * 1.02) ** 2 - dy * dy)), dx = at.x - S0.x, dz = at.z - S0.z, f = Math.hypot(dx, dz); if (f > far) { at.x = S0.x + (dx * far) / f; at.z = S0.z + (dz * far) / f; } }   // no further across the table than an arm goes
    const S = p[arm], d = at.distanceTo(S), more = clamp((d - 0.9 * R) / (0.25 * R)) * 0.05 * H * 0.6 * l.w; if (more > 0) S.addScaledVector(at.clone().sub(S).normalize(), more); void clav;
    const el = new THREE.Vector3(); reach(S, at, uL, fL, pole, el); const bent = new THREE.Vector3(0, 0, -1), qa = turn(new THREE.Quaternion(), r[fore].clone().sub(r[arm]), bent, el.clone().sub(S), pole), qf = turn(new THREE.Quaternion(), r[hand].clone().sub(r[fore]), bent, at.clone().sub(el), pole);
    const wish = palm.clone(), F = at.clone().sub(el).normalize(), N = palm.addScaledVector(F, -palm.dot(F)); if (N.lengthSq() < 0.01) N.set(-side, 0, 0).addScaledVector(F, side * F.x); N.normalize(); const [u0, n0] = this.palms(side), was = n0.clone().applyQuaternion(qf); was.addScaledVector(F, -was.dot(F)).normalize(); const roll = Math.atan2(vb.crossVectors(was, N).dot(F), was.dot(N)); qf.premultiply(new THREE.Quaternion().setFromAxisAngle(F, clamp(roll, -2.6, 2.6) * 0.55));
    const c = Math.cos(v[6]), s = Math.sin(v[6]), f2 = F.clone().multiplyScalar(c).addScaledVector(N, s), n2 = N.clone().multiplyScalar(c).addScaledVector(F, -s); if (along.lengthSq() > 0.05) { along.normalize(); const bend = f2.angleTo(along), k = Math.min(1, 1.15 / Math.max(0.01, bend)); f2.multiplyScalar(1 - k).addScaledVector(along, k).normalize(); n2.addScaledVector(f2, -n2.dot(f2)).normalize(); const p2 = wish.addScaledVector(f2, -wish.dot(f2)); if (p2.lengthSq() > 0.02) n2.copy(p2.normalize()); } const qh = turn(new THREE.Quaternion(), u0, n0, f2, n2); q[arm].slerp(qa, l.w); q[fore].slerp(qf, l.w); q[hand].slerp(qh, l.w); for (let i = 0; i < 7; i++) fingers[i] = mix(fingers[i], v[10 + i], l.w);
  }
  private sides: Partial<Record<number, [THREE.Vector3, THREE.Vector3, THREE.Vector3]>> = {};
  /** In the pose everyone is sculpted in: along the hand, out of the palm, and towards the thumb. */
  private palms(side: number) { return (this.sides[side] ??= (() => { const u = V(side > 0 ? this.b.tip.handL : this.b.tip.handR).sub(side > 0 ? this.rest.handL : this.rest.handR).normalize(), a = new THREE.Vector3(0.05 * side, 0.16, 1); a.addScaledVector(u, -a.dot(u)).normalize(); const n = new THREE.Vector3().crossVectors(u, a); if (n.x * side > 0) n.negate(); return [u, n.normalize(), a] as [THREE.Vector3, THREE.Vector3, THREE.Vector3]; })()); }
  /** Every finger, bent at both joints. */
  private knuckles(side: number, f: number[], T: number, U: SkinUniforms) {
    const J = this.b.fingers?.[side > 0 ? 'L' : 'R']; if (!J) return; const { q, p, rest: r } = this, hand = side > 0 ? 'handL' as const : 'handR' as const, [u, n, a] = this.palms(side), R = U.uBones.value, fold = new THREE.Vector3().crossVectors(u, n).normalize(), splay = [0.16, 0.045, -0.065, -0.19], qh = q[hand], ph = p[hand], live = 1 + 0;
    const write = (at: number, k: THREE.Quaternion, from: THREE.Vector3, to: THREE.Vector3) => { const E = m1.makeRotationFromQuaternion(k).elements; for (let j = 0; j < 3; j++) R[at * 3 + j].set(E[j], E[4 + j], E[8 + j], to.getComponent(j) - E[j] * from.x - E[4 + j] * from.y - E[8 + j] * from.z); };
    J.forEach((v, i) => { const [k, m] = [V(v[0]), V(v[1])], idle = 0.025 * noise(T * 0.5, i * 3, side) * live, qa = qh.clone(), at = k.clone().sub(r[hand]).applyQuaternion(qh).add(ph);
      if (i < 4) { const c = f[i] + idle, close = -splay[i] * (1 - f[4]) * side; qa.multiply(new THREE.Quaternion().setFromAxisAngle(n, close * (n.dot(vb.crossVectors(u, a)) * side > 0 ? 1 : -1))).multiply(new THREE.Quaternion().setFromAxisAngle(fold, c * 1.42)); const qb = qa.clone().multiply(new THREE.Quaternion().setFromAxisAngle(fold, c * 1.86)), mid = m.clone().sub(k).applyQuaternion(qa).add(at); write(fingerBone(side > 0, i), qa, k, at); write(fingerBone(side > 0, i) + 1, qb, m, mid); if (i === 2) { q[side > 0 ? 'fingL' : 'fingR'].copy(qa); p[side > 0 ? 'fingL' : 'fingR'].copy(r[side > 0 ? 'fingL' : 'fingR']).sub(k).applyQuaternion(qa).add(at); } }
      else { const over = new THREE.Quaternion().setFromAxisAngle(vb.crossVectors(a, n).normalize(), (f[5] + idle) * 1.0), bend = new THREE.Vector3().crossVectors(m.clone().sub(k).normalize(), n).normalize(); qa.multiply(over).multiply(new THREE.Quaternion().setFromAxisAngle(bend, f[6] * 0.35)); const qb = qa.clone().multiply(new THREE.Quaternion().setFromAxisAngle(bend, f[6] * 1.1)), mid = m.clone().sub(k).applyQuaternion(qa).add(at); write(fingerBone(side > 0, i), qa, k, at); write(fingerBone(side > 0, i) + 1, qb, m, mid); } });
  }
  /** Puts whatever they hold into the hand that holds it, turned the way that hand is. */
  private carrying(pose: Pose, A: Acting, U: SkinUniforms) {
    const R = U.uBones.value, len = V(this.b.tip.handL).distanceTo(this.rest.handL);
    const put = (bone: number, side: number, g: Grip | undefined, into?: THREE.Matrix4) => {
      if (!g) return; const hand = side > 0 ? 'handL' as const : 'handR' as const, q = this.q[hand], [u, n, a] = this.palms(side).map((v) => v.clone().applyQuaternion(q)), o = this.p[hand].clone().addScaledVector(n, g.at[0]).addScaledVector(a, g.at[1]).addScaledVector(u, g.at[2] * len); let y = a, z = u, m = -side;
      if (g.as) { y = new THREE.Vector3(0, 1, 0); z = new THREE.Vector3(0, 0, 1).applyQuaternion(g.as === 'eyes' ? this.q.head : this.q.hips); if (g.as === 'eyes') y.applyQuaternion(this.q.head); else z.setY(0).normalize(); m = 1; }
      const x = new THREE.Vector3().crossVectors(y, z), M = new THREE.Matrix4().makeBasis(x, y, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(g.turn[0], g.turn[1] * m, g.turn[2] * m, 'YXZ'))).setPosition(o), E = M.elements; into?.copy(M); for (let j = 0; j < 3; j++) R[bone * 3 + j].set(E[j], E[4 + j], E[8 + j], E[12 + j]);
    };
    const has = this.has(pose), h = has && GRIP[has]; if (h) { put(B.held, A.side, h[0], this.held); put(B.held2, -A.side, h[1]); }
    if (pose.bound) { const w = (n: 'handL' | 'handR', f: 'foreL' | 'foreR') => this.p[n].clone().lerp(this.p[f], 0.1), l = w('handL', 'foreL'), r = w('handR', 'foreR'), x = l.clone().sub(r), long = x.length() || 1; x.divideScalar(long); const y = new THREE.Vector3(0, 1, 0).addScaledVector(x, -x.y).normalize(), z = new THREE.Vector3().crossVectors(x, y), o = l.add(r).multiplyScalar(0.5); for (let j = 0; j < 3; j++) R[B.held2 * 3 + j].set(x.getComponent(j) * long, y.getComponent(j), z.getComponent(j), o.getComponent(j)); }
  }
}
