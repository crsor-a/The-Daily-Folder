// One person in a scene: their sculpture, the way they move, and the light of the room they are in. This is what walks about.
import * as THREE from 'three';
import { moveBody } from '../voxel/material';
import type { Place } from '../voxel/place';
import type { Body, Pose } from '../voxel/walkers';
import type { Bone } from './bones';
import { Figure } from './figure';
import { Puppet } from './puppet';
import type { Person, Sculpt } from './sculpt';
import { commission } from './studio';

type Sky = { weather: boolean; sunny: boolean; lean: boolean };
const skyOf = (p: Place): Sky => ({ weather: p.kind === 'open', sunny: p.kind === 'room' && p.room.head.groups.includes('day'), lean: !!p.split });
/** Above this, light on people climbs slowly: right under a lamp a pale face would lose its features. */
const BRIGHT = 1.35, chest = new THREE.Vector3();
export class Actor implements Body {
  readonly object = new THREE.Group(); readonly step: number; readonly pace: number; figure: Figure; private puppet: Puppet; private sky: Sky;
  private had = ''; private room: Place;
  constructor(readonly s: Sculpt, place: Place, seed = 0) { this.room = place; this.sky = skyOf(place); this.figure = new Figure(s, place.room.U, this.sky); this.object.add(this.figure.object); this.puppet = new Puppet(s.bones, s.shape, s.manner, s.build, seed); this.step = this.puppet.step; this.pace = s.manner.pace; }
  enter(place: Place) {
    this.room = place; const sky = skyOf(place); if (sky.weather === this.sky.weather && sky.sunny === this.sky.sunny && sky.lean === this.sky.lean) { this.figure.materials.forEach((m) => moveBody(m, place.room.U)); return; }
    this.sky = sky; this.figure.dispose(); this.figure = new Figure(this.s, place.room.U, sky); this.object.add(this.figure.object); this.had = '';
  }
  /** Where a joint is in the scene right now: a shoulder to lay a hand on, a head to look at. */
  where(bone: Bone, out = new THREE.Vector3()) { return this.object.localToWorld(this.puppet.joint(bone, out)); }
  /** Where whatever they are holding is in the scene, and which way it's turned. */
  heldAt(out = new THREE.Matrix4()) { return out.multiplyMatrices(this.object.matrixWorld, this.puppet.held); }
  /** The rod in their hands: grip at the middle, running to −z, reel to −y. Null while they have none. */
  rodAt(out: THREE.Matrix4) { return this.puppet.rodSeen ? out.multiplyMatrices(this.object.matrixWorld, this.puppet.rod) : null; }
  /** Where the flame of the lantern they carry is. Null without one. */
  flameAt(out: THREE.Vector3) { return this.lit ? out.set(0, -0.215, 0).applyMatrix4(this.lit).applyMatrix4(this.object.matrixWorld) : null; }
  private lit: THREE.Matrix4 | null = null;
  /** How big they are, for anybody who holds them. */
  get size() { const b = this.s.build; return { tall: this.s.height, front: b.front, back: b.back }; }
  update(pose: Pose, light: THREE.Vector3[], dt: number, sky: THREE.Vector3) { const U = this.figure.U; U.uAir.value.forEach((v, i) => { const l = light[i], b = l.x * 0.3 + l.y * 0.6 + l.z * 0.1; v.copy(l).multiplyScalar(b > BRIGHT ? (BRIGHT + (b - BRIGHT) * 0.28) / b : 1); }); U.uHere.value.copy(sky); this.object.updateMatrixWorld(); if (this.sky.lean && this.sky.sunny) this.figure.sunlit(this.room.sunlit(chest.setFromMatrixPosition(this.object.matrixWorld).setY(chest.y + 0.9), 1.15)); this.puppet.update(pose, this.object, dt, U); if (this.puppet.lively) { this.figure.acting(true); const thing = this.puppet.has(pose), has = `${thing ?? ''}${pose.bound ? '+' : ''}${pose.also ? `|${pose.also}` : ''}`; if (has !== this.had) { this.had = has; this.figure.carry(this.room.room.U, thing, !!pose.bound, pose.also ?? null); } if (pose.kit) this.figure.things?.dress(pose.kit); this.lit = thing === 'lantern' ? this.puppet.held : pose.also === 'lantern' ? this.puppet.held2 : null; this.figure.things?.shine(this.lit, this.room.room.U.uGlowK.value, dt); } }
  dispose() { this.object.removeFromParent(); this.figure.dispose(); }
}
/** Someone ready to walk into a place. */
export async function embody(p: Person, place: Place): Promise<Actor> { return new Actor(await commission(p), place, p.seed); }
