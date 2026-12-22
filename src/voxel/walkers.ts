// Everyone in a scene, as movement without bodies. Each person has a place, a direction, a walk, something to look at and a mood,
// and all of it is real: paths take as long as walking takes. What they look like comes from the `makeBody` a game passes in, or nobody is drawn at all.
import * as THREE from 'three';
import type { World } from '../world';
import type { Reel } from './film';
import { Shades } from './fx';
import type { Place } from './place';

export interface Pose { gait: 'stand' | 'walk' | 'sit'; stride: number; speed: number; gaze: THREE.Vector3 | null; talk: number; smile: number }
export interface Body { object: THREE.Object3D; update(pose: Pose, light: THREE.Vector3[], dt: number): void; dispose(): void }
/** Makes someone's body. `who` is whatever the game says about them. */
export type MakeBody<W> = (who: W, world: World) => Promise<Body>;
type At = [number, number, number];

const PACE = 1.25, STEP = 1.45;   // metres a second, and metres to a pair of steps
export class Person<W extends { id: string }> {
  readonly at = new THREE.Vector3(); yaw = 0; readonly pose: Pose = { gait: 'stand', stride: 0, speed: 0, gaze: null, talk: 0, smile: 0 }; body: Body | null = null; private light = Array.from({ length: 6 }, () => new THREE.Vector3()); private shade: THREE.Mesh | null = null;
  constructor(readonly who: W, private cast: Cast<W>, public place: Place) {}
  async dress() { const make = this.cast.makeBody; if (!make || this.body) return; const b = this.body = await (await make)(this.who, this.cast.world); this.place.group.add(b.object); this.shade = this.cast.shades.make(); this.place.group.add(this.shade); }
  private going = 0;   // the newest order wins: a walk still running from the last shot lets go
  /** Stands them somewhere, whatever they were doing. */
  put(x: number, y: number, z: number, yaw = this.yaw) { this.going++; if (this.pose.gait === 'walk') { this.pose.gait = 'stand'; this.pose.speed = 0; } this.at.set(x, y, z); this.yaw = yaw; return this; }
  /** Moves them to another place, or out of sight. */
  into(p: Place | null) { this.body?.object.removeFromParent(); this.shade?.removeFromParent(); if (p) { this.place = p; if (this.body) p.group.add(this.body.object); if (this.shade) p.group.add(this.shade); } }
  /** Walks along these points. Takes as long as it takes, with an easy start and stop. */
  async walk(reel: Reel, points: At[], o: { pace?: number; each?: (k: number, p: Person<W>) => void } = {}) {
    const c = new THREE.CatmullRomCurve3([this.at.clone(), ...points.map((p) => new THREE.Vector3(...p))], false, 'centripetal'), len = c.getLength(), v = new THREE.Vector3(), was = this.at.clone(), from = this.pose.stride; this.pose.gait = 'walk'; this.pose.speed = o.pace ?? PACE; let foot = 0; const mine = ++this.going;
    await reel.move(len / (o.pace ?? PACE), (k) => { if (mine !== this.going) return; c.getPointAt(Math.min(1, k), v); const t = c.getTangentAt(Math.min(1, k)); this.at.copy(v); if (this.at.distanceToSquared(was) > 1e-8) this.yaw = Math.atan2(t.x, t.z); was.copy(v); const s = from + (len * k) / STEP; this.pose.stride = s % 1; if (this.body && !reel.rushing && Math.floor(s * 2) !== foot) { foot = Math.floor(s * 2); this.cast.onStep(this.at); } o.each?.(k, this); }, (x) => { const a = 0.12; return x < a ? (x * x) / (2 * a * (1 - a)) : x > 1 - a ? 1 - ((1 - x) ** 2) / (2 * a * (1 - a)) : (x - a / 2) / (1 - a); });
    if (mine === this.going) { this.pose.gait = 'stand'; this.pose.speed = 0; }
  }
  async face(reel: Reel, yaw: number, seconds = 0.5) { const a = this.yaw, d = Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a)); await reel.move(seconds, (k) => { this.yaw = a + d * k; }); }
  look(p: THREE.Vector3 | null) { this.pose.gaze = p; }
  sit() { this.pose.gait = 'sit'; } stand() { this.pose.gait = 'stand'; }
  tick(dt: number) { const b = this.body; if (!b) return; b.object.position.copy(this.at); b.object.rotation.y = this.yaw; this.place.room.lightAt(this.at.clone().setY(this.at.y + 1.2), this.light); b.update(this.pose, this.light, dt); if (this.shade) this.shade.position.set(this.at.x, this.at.y + 0.024, this.at.z); this.place.stale = true; }
  dispose() { this.into(null); this.body?.dispose(); this.body = null; }
}
export class Cast<W extends { id: string }> {
  readonly everyone = new Map<string, Person<W>>(); readonly shades = new Shades(); onStep: (at: THREE.Vector3) => void = () => {};
  constructor(readonly world: World, readonly makeBody: Promise<MakeBody<W>> | MakeBody<W> | null = null) {}
  person(who: W, place: Place): Person<W> { let p = this.everyone.get(who.id); if (!p) { p = new Person(who, this, place); this.everyone.set(who.id, p); void p.dress(); } return p; }
  tick(dt: number) { for (const p of this.everyone.values()) p.tick(dt); }
  dispose() { for (const p of this.everyone.values()) p.dispose(); this.everyone.clear(); this.shades.dispose(); }
}
