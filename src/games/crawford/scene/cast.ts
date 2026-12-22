// Everybody in the restaurant, as movement without bodies. Each person has a place, a direction, a walk, something to look at and a mood,
// and all of it is real: paths take as long as walking takes. What they look like comes from ../people, which is empty for now. See its README.
import * as THREE from 'three';
import type { World } from '../../../world';
import type { CrawfordGuest } from '../data';
import type { Place } from './place';
import type { Reel } from './reel';

export interface Pose { gait: 'stand' | 'walk' | 'sit'; stride: number; speed: number; gaze: THREE.Vector3 | null; talk: number; smile: number }
export interface Who { id: string; role: 'guest' | 'waiter' | 'extra'; guest?: CrawfordGuest }
export interface Body { object: THREE.Object3D; update(pose: Pose, light: THREE.Vector3[], dt: number): void; dispose(): void }
export type MakeBody = (who: Who, world: World) => Promise<Body>;

const found = import.meta.glob<{ makeBody: MakeBody }>('../people/index.ts');
/** Whether anyone has a body yet. */
export const PEOPLE = Object.keys(found).length > 0;
const maker = PEOPLE ? Object.values(found)[0]() : null;

const PACE = 1.25, STEP = 1.45;   // metres a second, and metres to a pair of steps
export class Person {
  readonly at = new THREE.Vector3(); yaw = 0; readonly pose: Pose = { gait: 'stand', stride: 0, speed: 0, gaze: null, talk: 0, smile: 0 }; body: Body | null = null; private light = Array.from({ length: 6 }, () => new THREE.Vector3()); private shade: THREE.Mesh | null = null;
  constructor(readonly who: Who, private cast: Cast, public place: Place) {}
  async dress() { if (!maker || this.body) return; const b = this.body = await (await maker).makeBody(this.who, this.cast.world); this.place.group.add(b.object); this.shade = this.cast.shadow(); this.place.group.add(this.shade); }
  private going = 0;   // the newest order wins: a walk still running from the last shot lets go
  /** Stands them somewhere, whatever they were doing. */
  put(x: number, y: number, z: number, yaw = this.yaw) { this.going++; if (this.pose.gait === 'walk') { this.pose.gait = 'stand'; this.pose.speed = 0; } this.at.set(x, y, z); this.yaw = yaw; return this; }
  /** Moves them to another room, or out of sight. */
  into(p: Place | null) { this.body?.object.removeFromParent(); this.shade?.removeFromParent(); if (p) { this.place = p; if (this.body) p.group.add(this.body.object); if (this.shade) p.group.add(this.shade); } }
  /** Walks along these points. Takes as long as it takes, with an easy start and stop. */
  async walk(reel: Reel, points: [number, number, number][], o: { pace?: number; each?: (k: number, p: Person) => void } = {}) {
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
export class Cast {
  readonly everyone = new Map<string, Person>(); onStep: (at: THREE.Vector3) => void = () => {}; private dark: THREE.MeshBasicMaterial | null = null;
  constructor(readonly world: World) {}
  person(who: Who, place: Place): Person { let p = this.everyone.get(who.id); if (!p) { p = new Person(who, this, place); this.everyone.set(who.id, p); void p.dress(); } return p; }
  /** The soft dark patch where feet meet the floor. */
  shadow(): THREE.Mesh {
    if (!this.dark) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.dark = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75).rotateX(-Math.PI / 2), this.dark); m.renderOrder = 905; m.userData.weather = { shelter: false }; return m;
  }
  tick(dt: number) { for (const p of this.everyone.values()) p.tick(dt); }
  dispose() { for (const p of this.everyone.values()) p.dispose(); this.everyone.clear(); this.dark?.map?.dispose(); this.dark?.dispose(); }
}
