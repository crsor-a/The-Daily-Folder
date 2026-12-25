// Your own legs, for when you look down: the lap, knees and feet of whoever you are today, hanging over the edge you sit on and swinging a little.
// It's the same sculpture the rest of the game walks about in, without its head, arms and hands, so it costs nothing extra to make if that person is in the scene too.
import * as THREE from 'three';
import type { Place } from '../voxel/place';
import { B, BONES, type Bone } from './bones';
import type { Hull } from './build';
import { Carved } from './carved';
import type { Person, Sculpt } from './sculpt';
import { commission } from './studio';

const KEEP = new Set((['hips', 'belly', 'chest', 'thighL', 'shinL', 'footL', 'toesL', 'thighR', 'shinR', 'footR', 'toesR'] as Bone[]).map((b) => B[b])), UP: Bone[] = ['neck', 'clavL', 'armL', 'clavR', 'armR'], X = new THREE.Vector3(1, 0, 0), ONE = new THREE.Vector3(1, 1, 1);
/** Every triangle that belongs to a lap or a leg, and none above the ribs. */
function below(h: Hull, high: number): Uint32Array {
  const out: number[] = [], fits = (i: number) => { if ((h.region[i] & 15) === 1 || h.at[i * 3 + 1] > high) return false; for (let k = 0; k < 4; k++) if (h.hold[i * 4 + k] > 128 && !KEEP.has(h.bone[i * 4 + k])) return false; return true; };
  for (let i = 0; i < h.index.length; i += 3) { const [a, b, c] = [h.index[i], h.index[i + 1], h.index[i + 2]]; if (fits(a) && fits(b) && fits(c)) out.push(a, b, c); } return Uint32Array.from(out);
}
export class Knees {
  readonly ready: Promise<void>; private legs: Carved | null = null; private s: Sculpt | null = null; private gone = false; private m = new THREE.Matrix4(); private rest = new Map<Bone, THREE.Vector3>(); private kick = 0;
  constructor(place: Place, who: Person, private calm: boolean) {
    this.ready = commission(who).then((s) => { if (this.gone) return; this.s = s; const high = s.bones.at.neck[1] - 0.02 * s.height; this.legs = new Carved(s, 'your own legs', (h) => below(h, high)).into(place); this.legs.object.visible = false; for (const b of BONES) this.rest.set(b, new THREE.Vector3(...s.bones.at[b])); });
  }
  get triangles() { return this.legs?.triangles ?? [0, 0]; }
  /** Something startled you: the feet jerk up. */
  start(strength: number) { this.kick = Math.max(this.kick, strength); }
  /** at: the point sat on. yaw: which way you face, in radians, 0 to +z. */
  tick(t: number, dt: number, at: THREE.Vector3, yaw: number, on: boolean) {
    const L = this.legs, s = this.s; if (!L || !s) return; L.object.visible = on; this.kick *= Math.exp(-dt * 2.6); if (!on) return;
    const R = (b: Bone) => this.rest.get(b)!, seat = new THREE.Matrix4().makeRotationY(yaw).setPosition(at), hold = (b: Bone, p: THREE.Vector3, q: THREE.Quaternion) => { L.bone(B[b], this.m.compose(p.clone().sub(R(b).clone().applyQuaternion(q)), q, ONE).premultiply(seat)); }, tilt = (a: number, side = 0, twist = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(a, twist, side, 'YXZ'));
    const thick = 0.052 * s.height + 0.012 * Math.max(0, s.shape.weight), hip = new THREE.Vector3(0, thick + R('hips').y - R('thighL').y, -0.1), qh = tilt(-0.1), next = (b: Bone, from: Bone, p: THREE.Vector3, q: THREE.Quaternion) => R(b).clone().sub(R(from)).applyQuaternion(q).add(p); hold('hips', hip, qh);
    const belly = next('belly', 'hips', hip, qh), qb = tilt(-0.02), chest = next('chest', 'belly', belly, qb), qc = tilt(0.05); hold('belly', belly, qb); hold('chest', chest, qc); for (const b of UP) hold(b, next(b, 'chest', chest, qc), qc);
    for (const [side, thigh, shin, foot, toes] of [[1, 'thighL', 'shinL', 'footL', 'toesL'], [-1, 'thighR', 'shinR', 'footR', 'toesR']] as const) {
      // Legs that hang are never quite still, and never quite together
      const a = this.calm ? 0.25 : 1, swing = a * (0.075 * Math.sin(t * 1.05 + side * 1.1) * (0.6 + 0.4 * Math.sin(t * 0.21 + side)) + 0.02 * Math.sin(t * 2.3 + side * 2)), jerk = this.kick * (this.calm ? 0.15 : 0.5) * (0.8 + 0.2 * side), wide = 0.13 + 0.07 * s.manner.wide;
      const legs = R(shin).clone().sub(R(thigh)).normalize(), way = new THREE.Vector3(side * wide, -0.045 + jerk * 0.12, 1).normalize(), at0 = R(thigh).clone().sub(R('hips')).applyQuaternion(qh).add(hip), qt = new THREE.Quaternion().setFromUnitVectors(legs, way);
      const turned = new THREE.Vector3(0, 0, 1).applyQuaternion(qt), want = new THREE.Vector3(0, 1, 0); { const u = turned.addScaledVector(way, -turned.dot(way)).normalize(), v = want.addScaledVector(way, -want.dot(way)).normalize(); qt.premultiply(new THREE.Quaternion().setFromUnitVectors(u, v)); }   // kneecaps up
      hold(thigh, at0, qt); const knee = next(shin, thigh, at0, qt), qs = tilt(-0.1 - swing - jerk, 0, side * 0.12), low = R(foot).clone().sub(R(shin)).normalize(), down = new THREE.Vector3(side * 0.02, -1, 0).normalize(); qs.multiply(new THREE.Quaternion().setFromUnitVectors(low, down)); hold(shin, knee, qs);
      const ankle = next(foot, shin, knee, qs), qf = tilt(0.24 - swing * 0.6 - jerk * 0.7, 0, side * 0.2); hold(foot, ankle, qf); hold(toes, next(toes, foot, ankle, qf), qf.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, 0.06)));
    }
    L.light(new THREE.Vector3(0, 0.2, 0.3).applyMatrix4(seat));
  }
  dispose() { this.gone = true; this.legs?.dispose(); }
}
