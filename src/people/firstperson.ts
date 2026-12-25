// You, as you see yourself: two arms in your own sleeves holding a rod. The arms belong to your body, not to the camera, so they follow the head late and only part of the way,
// sway as you breathe, and jump when something startles you. Look down and there are your knees, and your feet over the water.
//
//   const you = new FirstPerson(world, place, look);  you.sit(0.62, 0.62, 0.1, 180);  rod.hold(you);
//   you.tick(t, dt);  rod.tick(t, dt);                                                    // every frame, after the camera has moved
import * as THREE from 'three';
import type { Reel } from '../voxel/film';
import type { Place } from '../voxel/place';
import type { World } from '../world';
import { Carved } from './carved';
import { armsOf, LIMB, restOf, type Arms } from './grip';
import type { Angler, Rod } from './rod';
import type { Person } from './sculpt';
import type { P3 } from './sdf';
import { Knees } from './knees';
import { carve } from './studio';

const V = (p: P3 = [0, 0, 0]) => new THREE.Vector3(...p), clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), R = Math.PI / 180, STEP = 1 / 240;
/** One number that catches up like a weight on a spring. */
class Lag { x = 0; v = 0; constructor(private w: number, private z: number) {} to(goal: number, dt: number) { for (let s = dt; s > 1e-6; s -= STEP) { const h = Math.min(STEP, s); this.v += (goal - this.x) * this.w * this.w * h; this.v *= Math.exp(-2 * this.z * this.w * h); this.x += this.v * h; } return this.x; } set(x: number) { this.x = x; this.v = 0; } }
class Lag3 { readonly at = V(); readonly v = V(); private g = V(); constructor(private w: number, private z: number) {} to(goal: THREE.Vector3, dt: number) { for (let s = dt; s > 1e-6; s -= STEP) { const h = Math.min(STEP, s); this.v.addScaledVector(this.g.copy(goal).sub(this.at), this.w * this.w * h).multiplyScalar(Math.exp(-2 * this.z * this.w * h)); this.at.addScaledVector(this.v, h); } return this.at; } set(p: THREE.Vector3) { this.at.copy(p); this.v.set(0, 0, 0); } }
interface Rest { wrist: THREE.Vector3; elbow: THREE.Vector3; shoulder: THREE.Vector3; back: THREE.Vector3; up: THREE.Vector3 }
/** Reaching for the line, that shoulder comes forward, so the elbow stays about as bent as it was carved and the sleeve never tears. */
const REACH = V([-0.16, -0.02, -0.33]), CATCH = V([-0.2, 0.03, -0.68]), ZERO = V(), ONE = new THREE.Vector3(1, 1, 1);

/** Where the hands and the rod are, seen from the eyes: up in view when you look ahead or up, and down where hands really are when you look down. Degrees. */
export const POSE = { VIEW: { at: V([0.205, -0.158, -0.525]), pitch: 3.2, yaw: 22.5, roll: -13 }, LAP: { at: V([0.16, -0.37, -0.46]), pitch: 22, yaw: 11, roll: -10 } };
const { VIEW, LAP } = POSE, LINE_HOLD = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, -0.3, 0.15, 'YXZ'));
export class FirstPerson implements Angler {
  readonly arms: Arms; /** Settles once the arms and the legs have been carved. */ readonly ready: Promise<void>;
  private limbs: Carved | null = null; readonly knees: Knees; private gone = false; private rod: Rod | null = null; private shown = true;
  private rest: { R: Rest; L: Rest }; private yaw = new Lag(15, 0.82); private pitch = new Lag(17, 0.85); private fresh = true; private rodM = new THREE.Matrix4(); private rig = new THREE.Matrix4(); private hands = { R: new THREE.Matrix4(), L: new THREE.Matrix4() }; private elbow = { R: new Lag3(24, 0.62), L: new Lag3(24, 0.62) }; private hem = { R: new Lag3(20, 0.25), L: new Lag3(20, 0.25) }; private wristWas = { R: V(), L: V() }; private pace = { R: V(), L: V() };
  private seat: { at: THREE.Vector3; yaw: number } | null = null; private jolt = { at: new Lag3(17, 0.3), pitch: new Lag(15, 0.24) }; private knock = 0;
  // what a cast, a bite and a fish do to the hands
  private swingAt = V(); private swingPitch = 0; private swingYaw = 0; private off = new Lag(9, 0.9); private leaves = 0; private pull = 0; private thud = 0; private landing = 0; private landed = new Lag(9, 0.95); private strainAt = new Lag(8, 0.7);
  constructor(readonly world: World, readonly place: Place, readonly look: Person, readonly o: { /** The player asked for less movement: gentle swaying, small starts. */ calm?: boolean } = {}) {
    this.arms = armsOf(look); const of = (left: boolean): Rest => { const r = restOf(this.arms, left); return { wrist: V(r.wrist), elbow: V(r.elbow), shoulder: V(r.shoulder), back: V(r.back), up: V(r.up) }; }; this.rest = { R: of(false), L: of(true) };
    this.knees = new Knees(place, look, !!o.calm); const arms = carve({ what: 'arms', with: this.arms }).then((s) => { if (this.gone) return; this.limbs = new Carved(s, 'your own arms').into(place); this.fresh = true; }); this.ready = Promise.all([arms, this.knees.ready]).then(() => {});
  }
  /** Where you are sitting: the point you sit on, and which way you face, in degrees (180 looks to −z). */
  sit(x: number, y: number, z: number, yaw = 180) { this.seat = { at: V([x, y, z]), yaw: yaw * R + Math.PI }; this.fresh = true; return this; }
  /** Shows or hides all of it, for a cutscene. */
  /** Leaves your arms out of whatever is drawn next, such as a lake's reflection, where nobody would ever see them. */
  skip(on: boolean) { const l = this.limbs?.object.layers; if (on) l?.disable(0); else l?.enable(0); }
  show(on: boolean) { this.shown = on; this.fresh = true; }
  /** Something startles you: a jolt through the arms and the rod. 0.2 is a bump, 1 a jet going over. */
  start(strength = 1) { const s = clamp(strength, 0, 1.5) * (this.o.calm ? 0.25 : 1); this.jolt.at.v.add(V([-0.25, 0.95, 0.75]).multiplyScalar(s)); this.jolt.pitch.v += 3.1 * s; this.knock = Math.max(this.knock, s); this.knees.start(s); }

  // ————— holding a rod —————
  takes(rod: Rod | null) { this.rod = rod; }
  rodAt(out: THREE.Matrix4) { return this.shown ? out.copy(this.rodM) : null; }
  strain(pull: number) { this.pull = pull; }
  /** To the left of what you're looking at, as high as your chin, with your other hand on the line. */
  catchAt(out: THREE.Vector3) { return out.set(CATCH.x, CATCH.y - 0.012 * this.thud, CATCH.z).applyMatrix4(this.rig); }
  lands(k: number) { this.landing = k; }
  /** Back over the shoulder, and through. */
  async swing(reel: Reel, letGo: () => void) {
    const at = this.swingAt, go = async (s: number, to: P3, pitch: number, yaw: number, e: (x: number) => number, hit?: [number, () => void]) => { const a = at.clone(), b = V(to), p = this.swingPitch, y = this.swingYaw; let told = false; await reel.move(s, (k) => { at.lerpVectors(a, b, k); this.swingPitch = mix(p, pitch, k); this.swingYaw = mix(y, yaw, k); if (hit && !told && k >= hit[0]) { told = true; hit[1](); } }, e); };
    const soft = (x: number) => x * x * (3 - 2 * x), k = this.o.calm ? 0.55 : 1;
    await reel.move(0.22, (k) => { this.leaves = k; }); await go(0.16, [0, 0, -0.02], 3, -4, soft); await go(0.5, [0.05 * k, 0.12 * k, 0.15 * k], 92 * k, -6, soft); await go(0.09, [0.05 * k, 0.125 * k, 0.155 * k], 98 * k, -6, (x) => x);
    await go(0.24, [-0.02, 0.075, -0.1], 24, -9, (x) => x ** 2.2, [0.72, letGo]); await go(0.22, [-0.02, 0.045, -0.11], 8, -9, (x) => 1 - (1 - x) ** 2); await reel.move(0.45); void go(0.8, [0, 0, 0], 0, 0, soft); await reel.move(0.35, (k) => { this.leaves = 1 - k; });
  }

  // ————— every frame —————
  tick(t: number, dt: number) {
    const c = this.world.camera, on = this.shown && !!this.limbs; if (this.limbs) this.limbs.object.visible = on; c.updateMatrixWorld(); const look = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ');
    if (this.seat) this.knees.tick(t, Math.min(dt, 0.05), this.seat.at, this.seat.yaw - Math.PI, this.shown && look.x < 0.62 - (c.fov * R) / 2 - 0.4); if (!this.shown) return;
    const home = this.seat?.yaw ?? look.y, h = Math.min(dt, 0.05), turn = 0.8 * clamp(wrap(look.y - home), -1.9, 1.9), up = look.x;
    // The body turns a good part of the way with the head, and the arms are lifted into view until you look down
    const aim = up > 0 ? up * 0.86 : up * 0.3; if (this.fresh) { this.yaw.set(turn); this.pitch.set(aim); } else { this.yaw.to(turn, h); this.pitch.to(aim, h); }
    const down = smooth(-0.1, -0.62, look.x), breath = Math.sin(t * 1.55), drift = Math.sin(t * 0.43) * 0.6 + Math.sin(t * 0.97 + 1) * 0.4, tired = Math.sin(t * 0.71 + 2) * 0.55 + Math.sin(t * 1.93) * 0.2;
    if (this.fresh) { this.jolt.at.set(V()); this.jolt.pitch.set(0); } else { this.jolt.at.to(ZERO, h); this.jolt.pitch.to(0, h); } this.knock *= Math.exp(-h * 1.6); const shake = this.knock * 0.0035;
    const strain = this.strainAt.to(this.pull, h), thud = strain * (0.35 + 0.65 * Math.abs(Math.sin(t * 13) * Math.sin(t * 4.7)));
    this.thud = thud; const got = this.landed.to(this.landing, h);
    this.rig.compose(c.position, new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch.x, home + this.yaw.x, 0, 'YXZ')), ONE);
    const at = VIEW.at.clone().lerp(LAP.at, down); at.add(this.swingAt); at.x += 0.0022 * drift; at.y += 0.0042 * breath + 0.0016 * tired; at.z += 0.0016 * breath; at.add(this.jolt.at.at); at.add(new THREE.Vector3(Math.sin(t * 61) * shake, Math.sin(t * 73 + 1) * shake, Math.sin(t * 67 + 2) * shake * 0.6)); at.addScaledVector(new THREE.Vector3(-0.02, 0.035, 0.05), strain); at.y -= 0.02 * thud; at.z -= 0.022 * thud; at.x += 0.05 * got; at.y -= 0.02 * got; at.z += 0.05 * got;
    const pitch = mix(VIEW.pitch, LAP.pitch, down) + this.swingPitch + 0.55 * breath + 0.5 * tired + 24 * strain * (1 - got) - 9 * thud * (1 - got) + 52 * got + (this.jolt.pitch.x / R) * 0.42, yaw = mix(VIEW.yaw, LAP.yaw, down) + this.swingYaw + 0.5 * drift, roll = mix(VIEW.roll, LAP.roll, down) - this.swingPitch * 0.1 + 0.4 * tired;
    this.rodM.compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * R, -yaw * R, roll * R, 'YXZ')), ONE).premultiply(this.rig);
    if (this.limbs) this.pose(h, down); this.fresh = false; if (dt > 0) this.place.stale = true;
  }
  private pose(h: number, down: number) {
    const L = this.limbs!, rig = this.rig, lift = mix(0.075, 0.0, down) + this.swingAt.y * 0.5, turnOf = (m: THREE.Matrix4) => new THREE.Quaternion().setFromRotationMatrix(m), rigQ = turnOf(rig);
    this.hands.R.copy(this.rodM);
    // The left hand: finger and thumb on the crank, or down out of the way
    const off = this.off.to(this.rod ? Math.max(this.leaves, clamp(this.knock * 1.5 - 0.5)) : 1, h), rodQ = turnOf(this.rodM), knob = (this.rod ? this.rod.knob(V()) : V([-0.056, -0.12, 0.012])).applyMatrix4(this.rodM), swing = this.rod ? Math.sin(this.rod.turn) * 0.1 : 0, lapAt = V([-0.135, mix(-0.4, -0.52, down), -0.42]).applyMatrix4(rig), lapQ = rigQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, -0.5, 0.25, 'YXZ'))), handQ = rodQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12 + swing, 0.06, 0.1, 'YXZ'))).slerp(lapQ, off);
    // or on the line, just over a fish that has come to hand
    const got = clamp(this.landed.x); if (got > 0.001) { const k = smooth(0.35, 1, got); knob.lerp(this.catchAt(V()), k); handQ.slerp(rigQ.clone().multiply(LINE_HOLD), k); }
    this.hands.L.compose(knob.lerp(lapAt, off), handQ, ONE);
    for (const s of ['R', 'L'] as const) {
      const sg = s === 'R' ? 1 : -1, rest = this.rest[s], hand = this.hands[s], hq = turnOf(hand), wrist = rest.wrist.clone().applyMatrix4(hand), shoulder = new THREE.Vector3(sg * 0.185, -0.285 + lift, mix(0.045, 0.13, down)).add(s === 'L' ? REACH.clone().multiplyScalar(smooth(0.35, 1, got)) : ZERO).applyMatrix4(rig), F = this.arms.fore, U = this.arms.upper, d = shoulder.clone().sub(wrist), max = (F + U) * 0.985; let l = d.length(); if (l > max) { shoulder.copy(wrist).addScaledVector(d, max / l); d.copy(shoulder).sub(wrist); l = max; }
      const x = (F * F - U * U + l * l) / (2 * l), y = Math.sqrt(Math.max(0, F * F - x * x)), dir = d.divideScalar(l), pole = new THREE.Vector3(sg * (s === 'R' ? 0.5 : 0.62), -0.8, 0.1).applyQuaternion(rigQ); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); const goal = wrist.clone().addScaledVector(dir, x).addScaledVector(pole, y), E = this.elbow[s]; if (this.fresh || E.at.distanceTo(goal) > 0.5) E.set(goal); else E.to(goal, h);
      const fd = E.at.clone().sub(wrist).normalize(), elbow = wrist.clone().addScaledVector(fd, F), fq = new THREE.Quaternion().setFromUnitVectors(rest.back.clone().applyQuaternion(hq), fd).multiply(hq), fore = new THREE.Matrix4().compose(wrist.clone().sub(rest.wrist.clone().applyQuaternion(fq)), fq, ONE), ud = shoulder.clone().sub(elbow).normalize(), uq = new THREE.Quaternion().setFromUnitVectors(rest.up.clone().applyQuaternion(fq), ud).multiply(fq), upper = new THREE.Matrix4().compose(elbow.clone().sub(rest.elbow.clone().applyQuaternion(uq)), uq, ONE);
      // Loose cloth stays behind when the arm goes, and carries on when it stops
      const hem = this.hem[s], was = this.wristWas[s], pace = this.pace[s]; if (this.fresh) { hem.set(V()); pace.set(0, 0, 0); } else if (h > 0) { const v = wrist.clone().sub(was).divideScalar(h); hem.v.addScaledVector(v.clone().sub(pace), -0.35).clampLength(0, 1); pace.copy(v); hem.to(ZERO, h); hem.at.clampLength(0, 0.02); } was.copy(wrist);
      const n = s === 'R' ? 0 : 4; L.bone(n + LIMB.handR, hand); L.bone(n + LIMB.foreR, fore); L.bone(n + LIMB.upperR, upper); L.bone(n + LIMB.hemR, fore.clone().premultiply(new THREE.Matrix4().makeTranslation(hem.at.x, hem.at.y, hem.at.z)));
    }
    L.light(V().setFromMatrixPosition(this.rodM));
  }
  dispose() { this.gone = true; this.rod?.hold(null); this.limbs?.dispose(); this.knees.dispose(); }
}
