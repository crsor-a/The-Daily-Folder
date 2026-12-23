// Everyone in a scene, as movement without bodies. Each person has a place, a direction, a walk, something to look at and a mood,
// and all of it is real: paths take as long as walking takes. What they look like comes from the `makeBody` a game passes in, or nobody is drawn at all.
import * as THREE from 'three';
import type { World } from '../world';
import type { Reel } from './film';
import { Shades } from './fx';
import type { Place } from './place';
import type { Doing, Feeling, Gesture, Thing } from '../people/acting';

export interface Pose { gait: 'stand' | 'walk' | 'sit'; stride: number; speed: number; gaze: THREE.Vector3 | null; talk: number; smile: number; /** Posing for a picture: nobody blinks. */ still?: boolean;
  /** What they feel right now, and how strongly, 0 to 1. */ feel?: { what: Feeling; much: number };
  /** Something being done once: how far through it is, 0 to 1. */ act?: { what: Gesture; k: number; hand?: 'left' | 'right' } | null;
  /** Something being done until told to stop. */ doing?: Doing | null;
  /** In their right hand. */ holds?: Thing | null;
  /** In handcuffs: the wrists stay together in front. */ bound?: boolean;
  /** Hurrying: leaning into it, with longer steps. 0 to 1. */ haste?: number }
export interface Body {
  /** Standing at the origin with its feet at y = 0, facing +z. */
  object: THREE.Object3D;
  /** Every frame. light: what arrives from six sides (−x +x −y +y −z +z) at each of HEIGHTS above their feet. sky: outdoors, how much of the sky reaches them. */
  update(pose: Pose, light: THREE.Vector3[], dt: number, sky: THREE.Vector3): void;
  /** They have moved to another room, which has its own light and reflections. */
  enter?(place: Place): void;
  /** Metres to a pair of their steps, and how fast they walk (1 is ordinary). Paths are walked at their own pace, so feet never slide. */
  step?: number; pace?: number;
  dispose(): void;
}
/** Makes someone's body. `who` is whatever the game says about them, and `place` is where they are first seen. */
export type MakeBody<W> = (who: W, world: World, place: Place) => Promise<Body>;
/** Where light is measured on a person: at the feet, the waist and the head. */
export const HEIGHTS = [0.05, 0.9, 1.6] as const;
type At = [number, number, number];

const PACE = 1.25, STEP = 1.45;   // metres a second, and metres to a pair of steps, for someone ordinary
const UP = [0.12, 0.12, 0, 0.52, 0.12, 0.12];   // how much each side counts towards “how open is the sky here”
export class Person<W extends { id: string }> {
  readonly at = new THREE.Vector3(); yaw = 0; readonly pose: Pose = { gait: 'stand', stride: 0, speed: 0, gaze: null, talk: 0, smile: 0 }; body: Body | null = null; private light = Array.from({ length: 18 }, () => new THREE.Vector3()); private six = Array.from({ length: 6 }, () => new THREE.Vector3()); private sky = new THREE.Vector3(1, 1, 1); private n = 0; private lit = new THREE.Vector3(1e9, 0, 0); private gone = false; private shade: THREE.Mesh | null = null;
  constructor(readonly who: W, private cast: Cast<W>, public place: Place) {}
  /** Settles once they have a body (or never will). Making one can take a second, so ask for people before they are needed. */
  dressed: Promise<void> = Promise.resolve(); private out = false;
  dress() { const make = this.cast.makeBody; if (make && !this.body) this.dressed = (async () => { const b = await (await make)(this.who, this.cast.world, this.place); if (this.gone) return b.dispose(); this.body = b; this.shade = this.cast.shades.make(); if (!this.out) { b.enter?.(this.place); this.place.group.add(b.object, this.shade); } this.n = 0; this.tick(0); })().catch((e) => { if (!this.gone) console.error('Nobody to show for', this.who.id, e); }); return this.dressed; }
  private going = 0;   // the newest order wins: a walk still running from the last shot lets go
  /** Stands them somewhere, whatever they were doing. */
  put(x: number, y: number, z: number, yaw = this.yaw) { this.going++; if (this.pose.gait === 'walk') { this.pose.gait = 'stand'; this.pose.speed = 0; } this.at.set(x, y, z); this.yaw = yaw; return this; }
  /** Moves them to another place, or out of sight. */
  into(p: Place | null) { this.out = !p; this.body?.object.removeFromParent(); this.shade?.removeFromParent(); if (p) { const moved = p !== this.place; this.place = p; this.n = 0; if (this.body) { if (moved) this.body.enter?.(p); p.group.add(this.body.object); } if (this.shade) p.group.add(this.shade); } }
  /** Walks along these points. Takes as long as it takes, with an easy start and stop. */
  async walk(reel: Reel, points: At[], o: { pace?: number; /** In a hurry, 0 to 1. */ haste?: number; each?: (k: number, p: Person<W>) => void } = {}) {
    const c = new THREE.CatmullRomCurve3([this.at.clone(), ...points.map((p) => new THREE.Vector3(...p))], false, 'centripetal'), len = c.getLength(), v = new THREE.Vector3(), was = this.at.clone(), from = this.pose.stride, haste = o.haste ?? 0, pace = o.pace ?? PACE * (this.body?.pace ?? 1) * (1 + 0.75 * haste), step = this.body?.step ?? STEP; this.pose.gait = 'walk'; this.pose.speed = pace; this.pose.haste = haste; let foot = 0; const mine = ++this.going;
    await reel.move(len / pace, (k) => { if (mine !== this.going) return; c.getPointAt(Math.min(1, k), v); const t = c.getTangentAt(Math.min(1, k)); this.at.copy(v); if (this.at.distanceToSquared(was) > 1e-8) this.yaw = Math.atan2(t.x, t.z); was.copy(v); const s = from + (len * k) / step; this.pose.stride = s % 1; if (this.body && !reel.rushing && Math.floor(s * 2) !== foot) { foot = Math.floor(s * 2); this.cast.onStep(this.at); } o.each?.(k, this); }, (x) => { const a = 0.12; return x < a ? (x * x) / (2 * a * (1 - a)) : x > 1 - a ? 1 - ((1 - x) ** 2) / (2 * a * (1 - a)) : (x - a / 2) / (1 - a); });
    if (mine === this.going) { this.pose.gait = 'stand'; this.pose.speed = 0; this.pose.haste = 0; }
  }
  async face(reel: Reel, yaw: number, seconds = 0.5) { const a = this.yaw, d = Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a)); await reel.move(seconds, (k) => { this.yaw = a + d * k; }); }
  look(p: THREE.Vector3 | null) { this.pose.gaze = p; }
  sit() { this.pose.gait = 'sit'; } stand() { this.pose.gait = 'stand'; }
  /** Shows a feeling until told otherwise. The face and shoulders take a moment to get there. */
  feel(what: Feeling, much = 1) { this.pose.feel = { what, much }; }
  /** Does something once, and settles when it's over. Skipping the scene ends it. seconds: how long it takes, instead of its own natural length. */
  async do(reel: Reel, what: Gesture, o: { seconds?: number; hand?: 'left' | 'right' } = {}) { const mine: NonNullable<Pose['act']> = { what, k: 0, hand: o.hand }; this.pose.act = mine; await reel.move(o.seconds ?? 1.4, (k) => { mine.k = k; }, (x) => x); if (this.pose.act === mine) this.pose.act = null; }
  /** Starts something that goes on, or stops it with null. */
  keep(what: Doing | null) { this.pose.doing = what; }
  hold(what: Thing | null) { this.pose.holds = what; }
  bind(on = true) { this.pose.bound = on; }
  /** Reads the stored light where they are: one height a frame while they move, all three when they have just appeared. */
  private sense() {
    const p = this.place, jump = !this.n || this.lit.distanceToSquared(this.at) > 0.25; for (let i = 0; i < 3; i++) if (jump || i === this.n % 3) { const a = this.at.clone().setY(this.at.y + HEIGHTS[i]), out = this.light.slice(i * 6, i * 6 + 6); if (p.kind === 'open') p.room.lightAt(a, out, 'lamps', p.room.U.uLampK.value); else p.room.lightAt(a, out); }
    if (p.kind === 'open' && (jump || this.n % 3 === 1)) { this.sky.set(1, 1, 1); if (p.room.head.probes) { p.room.lightAt(this.at.clone().setY(this.at.y + 1.2), this.six, 'base', 1); this.sky.set(0, 0, 0); this.six.forEach((v, i) => this.sky.addScaledVector(v, UP[i])); } } this.n++; this.lit.copy(this.at);
  }
  tick(dt: number) { const b = this.body; if (!b || this.out) return; b.object.position.copy(this.at); b.object.rotation.y = this.yaw; this.sense(); b.update(this.pose, this.light, dt, this.sky); if (this.shade) this.shade.position.set(this.at.x, this.at.y + 0.024, this.at.z); this.place.stale = true; }
  dispose() { this.gone = true; this.into(null); this.body?.dispose(); this.body = null; }
}
export class Cast<W extends { id: string }> {
  readonly everyone = new Map<string, Person<W>>(); readonly shades = new Shades(); onStep: (at: THREE.Vector3) => void = () => {};
  constructor(readonly world: World, readonly makeBody: Promise<MakeBody<W>> | MakeBody<W> | null = null) {}
  person(who: W, place: Place): Person<W> { let p = this.everyone.get(who.id); if (!p) { p = new Person(who, this, place); this.everyone.set(who.id, p); void p.dress(); } return p; }
  tick(dt: number) { for (const p of this.everyone.values()) p.tick(dt); }
  dispose() { for (const p of this.everyone.values()) p.dispose(); this.everyone.clear(); this.shades.dispose(); }
}
