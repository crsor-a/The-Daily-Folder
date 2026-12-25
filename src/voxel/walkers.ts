// Everyone in a scene, as movement without bodies. Each person has a place, a direction, a walk, something to look at and a mood,
// and all of it is real: paths take as long as walking takes. What they look like comes from the `makeBody` a game passes in, or nobody is drawn at all.
import * as THREE from 'three';
import type { World } from '../world';
import type { Reel } from './film';
import { Shades } from './fx';
import type { Place } from './place';
import { momentOf, naturally, type Doing, type Feeling, type Gesture, type Partner, type Thing } from '../people/acting';
import type { Kit } from '../people/held';
import { SPAN } from '../people/ledge';
import type { Riding } from '../people/car';

export interface Pose { gait: 'stand' | 'walk' | 'sit' | /** On an edge, with their legs over it: `at` is the point they sit on. */ 'ledge' | /** In a car, or getting in or out of one (people/car.ts). */ 'car'; stride: number; speed: number; gaze: THREE.Vector3 | null; talk: number; smile: number; /** Posing for a picture: nobody blinks. */ still?: boolean;
  /** What they feel right now, and how strongly, 0 to 1. */ feel?: { what: Feeling; much: number };
  /** Something being done once: how far through it is, 0 to 1. */ act?: { what: Gesture; k: number; hand?: 'left' | 'right' } | null;
  /** Something being done until told to stop. */ doing?: Doing | null;
  /** In their right hand. */ holds?: Thing | null;
  /** In their left hand as well: something that hangs from it. */ also?: Thing | null;
  /** What their fishing things look like. */ kit?: Kit;
  /** A rod in both hands (people/angler.ts): how hard it pulls, whether they're winding, where the crank's knob is in the rod's own space, and where the end of the line is in the scene. */ rod?: { pull: number; winding: boolean; knob(out: THREE.Vector3): THREE.Vector3; line(out: THREE.Vector3): THREE.Vector3 } | null;
  /** The car they're in. */ car?: Riding | null;
  /** This gait has been going on all along: nobody sees them get into it. */ cut?: boolean;
  /** In handcuffs: the wrists stay together in front. */ bound?: boolean;
  /** Hurrying: leaning into it, with longer steps. 0 to 1. */ haste?: number;
  /** Shifts their weight, talks with their hands and plants their feet, even before they have been asked to feel or do anything. Any of the words above does the same. */ lively?: boolean;
  /** Metres to a pair of steps on this walk, so it ends with both feet under them. */ step?: number;
  /** How high the table, desk, bench or rail before them is, if there is one. */ table?: number;
  /** How far away its near edge is, in metres from their feet (from under them, sitting). Left out, it's right in front of them. */ edge?: number;
  /** Whoever they are holding or comforting. */ mate?: Partner | null }
export interface Body {
  /** Standing at the origin with its feet at y = 0, facing +z. */
  object: THREE.Object3D;
  /** Every frame. light: what arrives from six sides (−x +x −y +y −z +z) at each of HEIGHTS above their feet. sky: outdoors, how much of the sky reaches them. */
  update(pose: Pose, light: THREE.Vector3[], dt: number, sky: THREE.Vector3): void;
  /** They have moved to another room, which has its own light and reflections. */
  enter?(place: Place): void;
  /** Metres to a pair of their steps, and how fast they walk (1 is ordinary). Paths are walked at their own pace, so feet never slide. */
  step?: number; pace?: number;
  /** Where one of their joints is, where the thing in their hand is, and how big they are. */
  where?(bone: 'head' | 'chest' | 'hips' | 'armL' | 'armR' | 'handL' | 'handR'): THREE.Vector3; heldAt?(): THREE.Matrix4; /** Where the rod they hold is, and the flame of the lantern they carry. */ rodAt?(out: THREE.Matrix4): THREE.Matrix4 | null; flameAt?(out: THREE.Vector3): THREE.Vector3 | null; size?: { tall: number; front: number; back: number };
  dispose(): void;
}
/** Makes someone's body. `who` is whatever the game says about them, and `place` is where they are first seen. */
export type MakeBody<W> = (who: W, world: World, place: Place) => Promise<Body>;
/** Where light is measured on a person: at the feet, the waist and the head. */
export const HEIGHTS = [0.05, 0.9, 1.6] as const;
type At = [number, number, number];

/** Anybody in the scene, whoever they are. */
export interface Somebody { readonly at: THREE.Vector3; yaw: number; readonly pose: Pose; readonly body: Body | null; keep(what: Doing | null, mate?: Somebody | null): void }
const PACE = 1.25, STEP = 1.45;   // metres a second, and metres to a pair of steps, for someone ordinary
const UP = [0.12, 0.12, 0, 0.52, 0.12, 0.12];   // how much each side counts towards “how open is the sky here”
export class Person<W extends { id: string }> {
  readonly at = new THREE.Vector3(); yaw = 0; readonly pose: Pose = { gait: 'stand', stride: 0, speed: 0, gaze: null, talk: 0, smile: 0 }; body: Body | null = null; private light = Array.from({ length: 18 }, () => new THREE.Vector3()); private six = Array.from({ length: 6 }, () => new THREE.Vector3()); private sky = new THREE.Vector3(1, 1, 1); private n = 0; private lit = new THREE.Vector3(1e9, 0, 0); private gone = false; private shade: THREE.Mesh | null = null;
  constructor(readonly who: W, private cast: Cast<W>, public place: Place) {}
  /** Settles once they have a body (or never will). Making one can take a second, so ask for people before they are needed. */
  dressed: Promise<void> = Promise.resolve(); private out = false;
  dress() { const make = this.cast.makeBody; if (make && !this.body) this.dressed = (async () => { const b = await (await make)(this.who, this.cast.world, this.place); if (this.gone) return b.dispose(); this.body = b; this.shade = this.cast.shades.make(); if (!this.out) { b.enter?.(this.place); this.place.group.add(b.object, this.shade); } this.n = 0; this.tick(0); })().catch((e) => { if (!this.gone) console.error('Nobody to show for', this.who.id, e); }); return this.dressed; }
  /** Whether they're in a place at all, body or not. */
  get shown() { return !this.out; }
  private going = 0;   // the newest order wins: a walk still running from the last shot lets go
  /** Stands them somewhere, whatever they were doing. */
  put(x: number, y: number, z: number, yaw = this.yaw) { this.going++; if (this.pose.gait === 'walk') { this.pose.gait = 'stand'; this.pose.speed = 0; } this.at.set(x, y, z); this.yaw = yaw; return this; }
  /** Moves them to another place, or out of sight. */
  into(p: Place | null) { this.out = !p; this.body?.object.removeFromParent(); this.shade?.removeFromParent(); if (p) { const moved = p !== this.place; this.place = p; this.n = 0; if (this.body) { if (moved) this.body.enter?.(p); p.group.add(this.body.object); } if (this.shade) p.group.add(this.shade); } }
  /** Walks along these points. Takes as long as it takes, with an easy start and stop. */
  async walk(reel: Reel, points: At[], o: { pace?: number; /** In a hurry, 0 to 1. */ haste?: number; /** Which way they turn as they arrive, in radians. */ to?: number; each?: (k: number, p: Person<W>) => void } = {}) {
    if (this.lively || o.haste || o.to !== undefined) return this.stride(reel, points, o);
    const c = new THREE.CatmullRomCurve3([this.at.clone(), ...points.map((p) => new THREE.Vector3(...p))], false, 'centripetal'), len = c.getLength(), v = new THREE.Vector3(), was = this.at.clone(), from = this.pose.stride, haste = o.haste ?? 0, pace = o.pace ?? PACE * (this.body?.pace ?? 1) * (1 + 0.75 * haste), step = this.body?.step ?? STEP; this.pose.gait = 'walk'; this.pose.speed = pace; this.pose.haste = haste; let foot = 0; const mine = ++this.going;
    await reel.move(len / pace, (k) => { if (mine !== this.going) return; c.getPointAt(Math.min(1, k), v); const t = c.getTangentAt(Math.min(1, k)); this.at.copy(v); if (this.at.distanceToSquared(was) > 1e-8) this.yaw = Math.atan2(t.x, t.z); was.copy(v); const s = from + (len * k) / step; this.pose.stride = s % 1; if (this.body && !reel.rushing && Math.floor(s * 2) !== foot) { foot = Math.floor(s * 2); this.cast.onStep(this.at); } o.each?.(k, this); }, (x) => { const a = 0.12; return x < a ? (x * x) / (2 * a * (1 - a)) : x > 1 - a ? 1 - ((1 - x) ** 2) / (2 * a * (1 - a)) : (x - a / 2) / (1 - a); });
    if (mine === this.going) { this.pose.gait = 'stand'; this.pose.speed = 0; this.pose.haste = 0; }
  }
  /** Whether they have been asked to act yet. */
  private get lively() { const p = this.pose; return !!(p.lively || p.feel || p.act || p.doing || p.holds || p.bound); }
  /** The way someone who is acting walks: they turn to go, push off, lean into it, and stop on their own two feet. */
  private async stride(reel: Reel, points: At[], o: { pace?: number; haste?: number; to?: number; each?: (k: number, p: Person<W>) => void }) {
    const c = new THREE.CatmullRomCurve3([this.at.clone(), ...points.map((p) => new THREE.Vector3(...p))], false, 'centripetal'), len = c.getLength(), haste = o.haste ?? 0, P = this.pose, mine = ++this.going, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), v = new THREE.Vector3(), t = new THREE.Vector3(), way = (k: number) => { c.getTangentAt(Math.min(1, Math.max(0, k)), t); return Math.atan2(t.x, t.z); };
    if (len < 0.02) { if (o.to !== undefined) await this.face(reel, o.to); return; }
    const first = way(0.02), off = Math.abs(wrap(first - this.yaw)), wait = Math.max(0, off - 0.6) * 0.17 * (1 - 0.4 * haste), up = 0.42 - 0.14 * haste, down = 0.5 - 0.12 * haste, pace = Math.min(o.pace ?? PACE * (this.body?.pace ?? 1) * (1 + 0.75 * haste), len / ((up + down) / 2 + 0.12)), cruise = len / pace - (up + down) / 2, total = wait + up + cruise + down;
    // From one foot under the body to the other: whole half-steps, each a touch longer or shorter than usual
    const step = (this.body?.step ?? STEP) * (1 + 0.22 * haste) * Math.min(1, 0.55 + 0.45 * (pace / (PACE * 0.9))), f0 = P.stride % 1 < 0.5 ? 0.2 : 0.7, halves = Math.max(1, Math.round((len / step) * 2)); P.step = (len / halves) * 2;
    const gone = (x: number) => { const s = x - wait; return s <= 0 ? 0 : s < up ? (pace * s * s) / (2 * up) : s < up + cruise ? pace * (s - up / 2) : len - (pace * Math.max(0, total - x) ** 2) / (2 * down); }; let foot = Math.floor((f0 + 0.3) * 2), was = 0; P.speed = pace; P.haste = haste; if (wait <= 0) P.gait = 'walk'; const turnIn = 0.55 - 0.15 * haste;
    await reel.move(total, (k) => {
      if (mine !== this.going) return; const x = k * total, d = gone(x), u = d / len, dt = Math.max(0, x - was); was = x; c.getPointAt(Math.min(1, u), v); this.at.copy(v); if (x >= wait) P.gait = 'walk';
      let yaw = way(Math.min(1, u + 0.12 / len)); if (o.to !== undefined) { const e = Math.min(1, Math.max(0, (x - (total - turnIn)) / turnIn)); yaw += wrap(o.to - yaw) * e * e * (3 - 2 * e); } const turn = wrap(yaw - this.yaw), most = (4.2 + 3 * haste) * dt; this.yaw += k >= 1 ? (reel.rushing ? turn : Math.max(-most, Math.min(most, turn))) : Math.max(-most, Math.min(most, turn * (1 - Math.exp(-dt * 9))));
      const s = f0 + d / P.step!; P.stride = s % 1; if (this.body && !reel.rushing && Math.floor((s + 0.3) * 2) !== foot) { foot = Math.floor((s + 0.3) * 2); this.cast.onStep(this.at); } o.each?.(k, this);
    }, (x) => x);
    if (mine === this.going) { P.gait = 'stand'; P.speed = 0; P.haste = 0; if (o.to !== undefined && Math.abs(wrap(o.to - this.yaw)) > 0.02) await this.face(reel, o.to, 0.3); }
  }
  async face(reel: Reel, yaw: number, seconds = 0.5) { const a = this.yaw, d = Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a)); await reel.move(seconds, (k) => { this.yaw = a + d * k; }); }
  look(p: THREE.Vector3 | null) { this.pose.gaze = p; }
  /** On the edge they're at, facing out, legs over the side: at once, as when a scene opens on them. `settle(reel, 'ledge')` shows them sitting down. */
  ledge() { this.pose.gait = 'ledge'; this.pose.cut = true; }
  sit() { this.pose.gait = 'sit'; } stand() { this.pose.gait = 'stand'; }
  /** Gets up from a seat or sits back down, moving over their own feet, so nobody passes through the chair. */
  async rise(reel: Reel) { if (this.pose.gait === 'ledge') { this.stand(); await reel.move(SPAN); } else if (this.pose.gait === 'sit') { this.stand(); await this.over(reel, 0.3); } }
  async settle(reel: Reel, on: 'seat' | 'ledge' = 'seat') { if (on === 'ledge') { if (this.pose.gait !== 'ledge') { this.pose.gait = 'ledge'; await reel.move(SPAN); } } else if (this.pose.gait !== 'sit') { this.sit(); await this.over(reel, -0.3); } }
  private async over(reel: Reel, by: number) { const a = this.at.clone(), mine = ++this.going, x = Math.sin(this.yaw) * by, z = Math.cos(this.yaw) * by; await reel.move(0.95, (k) => { if (mine === this.going) this.at.set(a.x + x * k, a.y, a.z + z * k); }); }
  /** Shows a feeling until told otherwise. The face and shoulders take a moment to get there. */
  feel(what: Feeling, much = 1) { this.pose.feel = { what, much }; }
  /** Does something once, and settles when it's over. Skipping the scene ends it. seconds: instead of its own natural length. moment: called once, exactly when it happens (the palm lands, the paper is let go), with where whatever they hold is then. Handing something over empties the hand, unless a later hand-over has taken its place. */
  async do(reel: Reel, what: Gesture, o: { seconds?: number; hand?: 'left' | 'right'; /** Who a glance is for. Left out, whoever is nearest. */ at?: Somebody; moment?: (held: THREE.Matrix4 | null) => void } = {}) {
    const mine: NonNullable<Pose['act']> = { what, k: 0, hand: o.hand }; let told = false; this.pose.act = mine; const at = momentOf(what), near = what === 'glance' && !this.with ? o.at ?? this.cast.nearest(this) : null; if (near) this.with = near;
    await reel.move(o.seconds ?? naturally(what), (k) => { mine.k = k; if (!told && k >= at) { told = true; const m = this.pose.holds ? this.body?.heldAt?.() ?? null : null; const newer = this.pose.act; if (what === 'hand-over' && (newer === mine || newer?.what !== 'hand-over')) this.pose.holds = null; if (what === 'stow') { if (this.pose.also && o.hand !== 'right') this.pose.also = null; else this.pose.holds = null; } o.moment?.(m); } }, (x) => x); if (this.pose.act === mine) this.pose.act = null; if (near && this.with === near) this.with = null;
  }
  /** Starts something that goes on, or stops it with null. mate: whoever is being comforted, embraced or whispered to. */
  keep(what: Doing | null, mate?: Somebody | null) { this.pose.doing = what; if (mate !== undefined || !what) this.with = what ? mate ?? null : this.with; }
  private with: Somebody | null = null; private mate: Partner = { at: this.at, yaw: 0, tall: 1.7, front: 0.13, back: 0.13 };
  /** Two people hold each other. They step together first, so stand them about a metre apart, or closer. `keep(null)` on both lets go. */
  async embrace(reel: Reel, other: Somebody) {
    const a = this.at.clone(), b = other.at.clone(), d = b.clone().sub(a).setY(0), far = d.length() || 1, size = (p: Somebody) => p.body?.size?.front ?? 0.13, near = 0.75 * (size(this) + size(other)) + 0.09, yaw = Math.atan2(d.x, d.z), mid = a.clone().add(b).multiplyScalar(0.5); d.divideScalar(far); const x = new THREE.Vector3(d.z, 0, -d.x).multiplyScalar(0.035), ta = mid.clone().addScaledVector(d, -near / 2).add(x).setY(a.y), tb = mid.clone().addScaledVector(d, near / 2).sub(x).setY(b.y), ya = this.yaw, yb = other.yaw, turn = (p: number, q: number) => Math.atan2(Math.sin(q - p), Math.cos(q - p));
    this.pose.lively = other.pose.lively = true; await reel.move(0.5 + far * 0.55, (k) => { if (k > 0.35 && this.pose.doing !== 'embrace') { this.keep('embrace', other); other.keep('embrace', this); } this.at.lerpVectors(a, ta, k); other.at.lerpVectors(b, tb, k); this.yaw = ya + turn(ya, yaw) * Math.min(1, k * 1.6); other.yaw = yb + turn(yb, yaw + Math.PI) * Math.min(1, k * 1.6); });
  }
  hold(what: Thing | null) { this.pose.holds = what; }
  /** Puts something that hangs in their left hand as well, or takes it away. */
  also(what: Thing | null) { this.pose.also = what; }
  /** What their rods, boxes, bucket and lantern look like. */
  kit(k: Kit) { this.pose.kit = k; }
  /** A light, made with `world.lamp`, that goes wherever they carry a lantern. */ lamp: THREE.Object3D | null = null;
  bind(on = true) { this.pose.bound = on; }
  /** There's a table, desk or rail in front of them, this high, its near edge this far from where they stand or sit: they lean in to reach a far one. Slamming, writing, leaning and handcuffed hands all use it. */
  table(high: number | null, edge?: number) { this.pose.table = high ?? undefined; this.pose.edge = high === null ? undefined : edge; }
  /** Reads the stored light where they are: one height a frame while they move, all three when they have just appeared. */
  private sense() {
    const p = this.place, jump = !this.n || this.lit.distanceToSquared(this.at) > 0.25; for (let i = 0; i < 3; i++) if (jump || i === this.n % 3) { const a = this.at.clone().setY(this.at.y + HEIGHTS[i]), out = this.light.slice(i * 6, i * 6 + 6); if (p.kind === 'open') p.room.lightAt(a, out, 'lamps', p.room.U.uLampK.value); else p.room.lightAt(a, out); }
    if (p.kind === 'open' && (jump || this.n % 3 === 1)) { this.sky.set(1, 1, 1); if (p.room.head.probes) { p.room.lightAt(this.at.clone().setY(this.at.y + 1.2), this.six, 'base', 1); this.sky.set(0, 0, 0); this.six.forEach((v, i) => this.sky.addScaledVector(v, UP[i])); } } this.n++; this.lit.copy(this.at);
  }
  tick(dt: number) { const b = this.body; if (!b || this.out) return; b.object.position.copy(this.at); b.object.rotation.y = this.yaw; this.sense(); if (this.cast.lively) this.pose.lively = true; const m = this.with; if (m) { Object.assign(this.mate, m.body?.size, { at: m.at, yaw: m.yaw, sits: m.pose.gait === 'sit' }); this.pose.mate = this.mate; } else if (this.pose.mate === this.mate) this.pose.mate = null; b.update(this.pose, this.light, dt, this.sky); this.pose.cut = false; if (this.lamp && b.flameAt) b.flameAt(this.lamp.position); const back = this.pose.gait === 'ledge' ? 0.29 : 0; if (this.shade) this.shade.position.set(this.at.x - Math.sin(this.yaw) * back, this.at.y + 0.024, this.at.z - Math.cos(this.yaw) * back); this.place.stale = true; }
  dispose() { this.gone = true; this.into(null); this.body?.dispose(); this.body = null; }
}
export class Cast<W extends { id: string }> {
  readonly everyone = new Map<string, Person<W>>(); readonly shades = new Shades(); onStep: (at: THREE.Vector3) => void = () => {}; /** Everybody here acts: they shift their weight, talk with their hands and plant their feet. Crawford leaves it off. */ lively = false;
  constructor(readonly world: World, readonly makeBody: Promise<MakeBody<W>> | MakeBody<W> | null = null) {}
  person(who: W, place: Place): Person<W> { let p = this.everyone.get(who.id); if (!p) { p = new Person(who, this, place); this.everyone.set(who.id, p); void p.dress(); } return p; }
  /** Whoever is closest to somebody, within a few steps. */
  nearest(to: Person<W>): Person<W> | null { let best: Person<W> | null = null, d = 3; for (const p of this.everyone.values()) if (p !== to && p.shown && p.place === to.place && p.at.distanceTo(to.at) < d) { d = p.at.distanceTo(to.at); best = p; } return best; }
  tick(dt: number) { for (const p of this.everyone.values()) p.tick(dt); }
  dispose() { for (const p of this.everyone.values()) p.dispose(); this.everyone.clear(); this.shades.dispose(); }
}
