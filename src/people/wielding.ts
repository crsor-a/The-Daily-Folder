// The judge's hand on the gavel. The hand goes wherever the thing it holds goes, however that is moved; the forearm, the elbow and the sleeve follow, each a little late.
//
//   const arm = await wield(place, gavel.group, { home: [0.56, 1.9475, -0.645] });      // home: where the middle of the grip is when the gavel lies on its block
//   arm.tick(dt);                                                                        // every frame, after the gavel has been moved
//   arm.into(null);                                                                      // nobody is holding it
import * as THREE from 'three';
import { moveBody } from '../voxel/material';
import type { Place } from '../voxel/place';
import { BACK, PART, WRIST, type ArmSculpt } from './arm';
import { skinned } from './figure';
import type { P3 } from './sdf';
import { shadowMaterial, skinMaterial, skinUniforms, type SkinUniforms } from './skin';
import { armOfTheLaw } from './studio';

const V = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]), FORE = 0.27, STEP = 1 / 240, BRIGHT = 1.35;
/** The elbow hangs from the shoulder, so it goes only part of the way the wrist does. */
const GOES = new THREE.Vector3(0.6, 0.42, 0.6);
/** Something that catches up like a weight on a spring: how eager it is, and how soon it settles. */
class Drag { readonly at = new THREE.Vector3(); readonly v = new THREE.Vector3(); constructor(private w: number, private z: number) {} to(goal: THREE.Vector3, dt: number) { for (let t = dt; t > 1e-6; t -= STEP) { const h = Math.min(STEP, t); this.v.addScaledVector(goal.clone().sub(this.at), this.w * this.w * h).multiplyScalar(Math.exp(-2 * this.z * this.w * h)); this.at.addScaledVector(this.v, h); } } set(p: THREE.Vector3) { this.at.copy(p); this.v.set(0, 0, 0); } }
export class Wielding {
  readonly object: THREE.Mesh; readonly triangles: number; private U: SkinUniforms; private geometry: THREE.BufferGeometry; private skin: THREE.MeshStandardMaterial | null = null; private shadow: THREE.Material | null = null; private place: Place | null = null; private sunny = '';
  private elbow = new Drag(26, 0.42); private hem = new Drag(19, 0.24); private was = new THREE.Vector3(); private pace = new THREE.Vector3(); private seen = false; private six = Array.from({ length: 6 }, () => new THREE.Vector3()); private home: THREE.Vector3;
  constructor(s: ArmSculpt, readonly holds: THREE.Object3D, home: P3) {
    this.home = V(home); this.U = skinUniforms(s.built, s.paints); this.geometry = skinned(s.built.hulls[0], [-1, -1]); this.triangles = s.built.hulls[0].index.length / 3; this.object = new THREE.Mesh(this.geometry); this.object.name = 'the judge’s arm'; this.object.frustumCulled = false; this.object.visible = false;
  }
  /** Takes hold of it in this place, or lets go and is gone. */
  into(p: Place | null) {
    this.object.removeFromParent(); this.object.visible = !!p; this.seen = false; this.place = p; if (!p) return this; const o = { weather: p.kind === 'open', sunny: p.kind === 'room' && p.room.head.groups.includes('day') }, key = JSON.stringify(o);
    if (this.skin && key === this.sunny) moveBody(this.skin, p.room.U); else { this.skin?.dispose(); this.shadow?.dispose(); this.sunny = key; this.object.material = this.skin = skinMaterial(p.room.U, this.U, o); this.shadow = o.weather || o.sunny ? shadowMaterial(this.U) : null; this.object.castShadow = !!this.shadow; if (this.shadow) this.object.customDepthMaterial = this.shadow as THREE.MeshDepthMaterial; }
    p.group.add(this.object); this.tick(0); return this;
  }
  private bone(n: number, m: THREE.Matrix4) { const e = m.elements, B = this.U.uBones.value; for (let r = 0; r < 3; r++) B[n * 3 + r].set(e[r], e[r + 4], e[r + 8], e[r + 12]); }
  /** Every frame, after whatever they hold has been moved. */
  tick(dt: number) {
    const p = this.place; if (!p) return; const g = this.holds; g.updateMatrix(); const M = g.matrix, yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.order === 'YXZ' ? g.rotation.y : 0), back = V(BACK).applyQuaternion(yaw), wrist = V(WRIST).applyMatrix4(M);
    // The elbow follows the wrist, late: when the gavel stops dead, the arm behind it hasn't yet
    const rest = V(WRIST).applyQuaternion(yaw).add(this.home), goal = rest.clone().addScaledVector(back, FORE).add(wrist.clone().sub(rest).multiply(GOES)), still = !this.seen || wrist.distanceTo(this.was) > 0.3; if (still) this.elbow.set(goal); else this.elbow.to(goal, dt);
    const turn = new THREE.Quaternion().setFromUnitVectors(back, this.elbow.at.clone().sub(wrist).normalize()).multiply(yaw), fore = new THREE.Matrix4().makeRotationFromQuaternion(turn).setPosition(wrist.clone().sub(V(WRIST).applyQuaternion(turn)));
    // The sleeve is heavy cloth: it stays behind when the arm goes, and carries on when it stops
    if (still) { this.hem.set(new THREE.Vector3()); this.pace.set(0, 0, 0); } else if (dt > 0) { const pace = wrist.clone().sub(this.was).divideScalar(dt); this.hem.v.addScaledVector(pace.clone().sub(this.pace), -0.4).clampLength(0, 1.1); this.pace.copy(pace); this.hem.to(new THREE.Vector3(), dt); this.hem.at.clampLength(0, 0.04); this.hem.at.y = Math.max(this.hem.at.y, -0.022); } this.was.copy(wrist); this.seen = true;
    // The shoulder gives a little with the swing, and that's all
    const body = new THREE.Matrix4().makeRotationFromQuaternion(yaw).setPosition(this.home.clone().add(wrist.clone().sub(rest).multiplyScalar(0.12)));
    this.bone(PART.body, body); this.bone(PART.hand, M); this.bone(PART.fore, fore); this.bone(PART.hem, fore.clone().premultiply(new THREE.Matrix4().makeTranslation(this.hem.at.x, this.hem.at.y, this.hem.at.z)));
    if (p.kind === 'open') p.room.lightAt(wrist, this.six, 'lamps', p.room.U.uLampK.value); else p.room.lightAt(wrist, this.six); this.U.uAir.value.forEach((v, i) => { const l = this.six[i % 6], b = l.x * 0.3 + l.y * 0.6 + l.z * 0.1; v.copy(l).multiplyScalar(b > BRIGHT ? (BRIGHT + (b - BRIGHT) * 0.28) / b : 1); }); if (dt > 0) p.stale = true;
  }
  dispose() { this.into(null); this.geometry.dispose(); this.skin?.dispose(); this.shadow?.dispose(); for (const k of ['uIndex', 'uBrick', 'uBlock'] as const) this.U[k].value.dispose(); }
}
/** The judge's arm, holding something. Sculpted once, in the background: ask for it early. home: where the middle of the grip is with the thing at rest; left out, wherever it is now. */
export async function wield(place: Place | null, holds: THREE.Object3D, o: { home?: P3 } = {}): Promise<Wielding> { const home = o.home ?? (holds.position.toArray() as P3), a = new Wielding(await armOfTheLaw(), holds, home); if (place) a.into(place); return a; }
