// A fishing rod that behaves like one. The rod bends by whatever pulls on its tip and whips when it's swung; the line is a real cord with weight, blown by the wind and lying on the water;
// and the float rides the water it's given, dips when something nibbles, and goes under when it's taken.
//
//   const rod = new Rod(world, place, rodLook(`flyby:${day}:mine`));  rod.hold(you);            // you: a FirstPerson, or a Person sitting on the dock
//   await rod.cast(reel, FLOAT.right, water);  rod.bite(true);  await rod.land(reel, fish, 'hand');
//   rod.tick(t, dt);                                                                            // every frame, after whoever holds it
import * as THREE from 'three';
import type { Reel } from '../voxel/film';
import type { Place } from '../voxel/place';
import type { Person } from '../voxel/walkers';
import type { World } from '../world';
import { bodily } from './angler';
import { Carved, dot, Supple } from './carved';
import type { Fish } from './fish';
import type { FirstPerson } from './firstperson';
import { carve } from './studio';
import { tint } from './fabrics';
import { blankAt, PIECE, reelOf, ringsOf, STIFF, type Reeling, type RodLook } from './tackle';

export { rodLook, type RodKind, type RodLook } from './tackle';
/** The water a line lies on: how high it is somewhere, and a ripple to start there. */
export interface Water { height(x: number, z: number): number; ring(x: number, z: number, strength?: number): void; /** The line goes down a hole in the ice, so whatever is on it has to come straight up. */ hole?: object | boolean | null }
/** Anyone who can hold a rod: you, or somebody else (angler.ts). */
export interface Angler {
  /** Where the rod is in the place: its grip at the middle, running to −z, its reel to −y. Null while it can't be seen. */ rodAt(out: THREE.Matrix4): THREE.Matrix4 | null;
  takes(rod: Rod | null): void;
  /** Swings a cast. letGo is called at the moment the line is let go. */ swing(reel: Reel, letGo: () => void): Promise<void>;
  /** How they stand up to a fish: how hard it pulls, 0 to 1, and whether they are winding. */ strain(pull: number, winding: boolean): void;
  /** Where a landed fish ends up hanging. */ catchAt(out: THREE.Vector3): THREE.Vector3;
  /** 0 to 1: how far the fish has come to hand, so that they can raise the rod and take the line. 0 again once it's free. */ lands?(k: number): void;
}
const V = () => new THREE.Vector3(), G = 9.8, NODES = 30, BEND = 34, STEP = 1 / 240, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, wave = (t: number) => Math.sin(t) * 0.6 + Math.sin(t * 2.31 + 1.7) * 0.3 + Math.sin(t * 5.17 + 4) * 0.1;
const P = { blank: 0, blank2: 1, wrap: 2, wrap2: 3, metal: 4, line: 5, body: 6, tip: 7, band: 8, dark: 9 };
/** Floats, from the bottom up: height above the water when it rides at rest, thickness, paint. */
const FLOATS: Record<RodLook['float']['kind'], [number, number, number][]> = {
  waggler: [[-0.17, 0.0015, P.dark], [-0.165, 0.0042, P.dark], [-0.15, 0.0125, P.body], [-0.115, 0.0135, P.body], [-0.075, 0.0062, P.body], [0.012, 0.0048, P.body], [0.0125, 0.0052, P.band], [0.042, 0.0052, P.band], [0.0425, 0.0056, P.tip], [0.125, 0.0056, P.tip], [0.13, 0.001, P.tip]],
  bobber: [[-0.075, 0.0015, P.dark], [-0.03, 0.0032, P.dark], [-0.024, 0.0125, P.body], [-0.013, 0.0225, P.body], [-0.0005, 0.0265, P.body], [0, 0.0267, P.band], [0.0045, 0.0267, P.band], [0.005, 0.0263, P.tip], [0.017, 0.0225, P.tip], [0.028, 0.0125, P.tip], [0.033, 0.0042, P.dark], [0.066, 0.0038, P.tip], [0.07, 0.001, P.tip]],
  pike: [[-0.095, 0.0018, P.dark], [-0.07, 0.0055, P.body], [-0.045, 0.0185, P.body], [-0.012, 0.0272, P.body], [0.0085, 0.0268, P.body], [0.009, 0.0268, P.band], [0.0165, 0.0232, P.band], [0.017, 0.0232, P.tip], [0.036, 0.0098, P.tip], [0.045, 0.0048, P.tip], [0.115, 0.0042, P.tip], [0.12, 0.001, P.tip]],
  quill: [[-0.12, 0.0015, P.dark], [-0.1, 0.0046, P.body], [-0.03, 0.0078, P.body], [0.005, 0.0074, P.body], [0.0055, 0.0076, P.band], [0.02, 0.0074, P.band], [0.0205, 0.0074, P.body], [0.035, 0.0068, P.body], [0.0355, 0.0068, P.band], [0.05, 0.0064, P.band], [0.0505, 0.0064, P.tip], [0.13, 0.0042, P.tip], [0.135, 0.001, P.tip]],
};
export class Rod {
  /** Where the very end of the rod is, and the float. */
  readonly tip = V(); readonly float = V();
  /** How far the crank has been turned, in radians. Whoever holds it follows it round. */ turn = 0;
  readonly reeling: Reeling; /** Settles once its handle has been carved. Until then nothing of it is drawn. */ readonly ready: Promise<void>;
  /** 0 to 1: how hard it's being pulled right now. */ get pull() { return clamp(this.load / 9); }
  private by: Angler | null = null; private handle: Carved | null = null; private soft: Supple; private gone = false; private six = V(); private at = new THREE.Matrix4(); private inv = new THREE.Matrix4(); private seen = false; private stick: THREE.Mesh | null = null;
  // the rod
  private rings: [number, number][]; private spine = Array.from({ length: BEND }, V); private through: THREE.Vector3[]; private rigid = V(); private p = V(); private v = V(); private was = V(); private whip = V(); private whipV = V(); private axis = V(); private pace = V(); private load = 0; private force = V();
  // the line
  private cord = Array.from({ length: NODES }, V); private old = Array.from({ length: NODES }, V); private out = 0.75; private water: Water | null = null; private how: 'hang' | 'air' | 'ride' | 'under' | 'fish' = 'hang';
  // the float
  private ride = V(); private rideV = V(); private home = V(); private lean = V(); private leanV = V(); private taken = false; private since = 0; private run = V(); private nib = 0; private fish: Fish | null = null; private flight: { from: THREE.Vector3; v: THREE.Vector3; t: number; T: number } | null = null; private t = 0; private winding = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = [V(), V(), V(), V()];
  constructor(readonly world: World, readonly place: Place, readonly look: RodLook, readonly o: { calm?: boolean } = {}) {
    this.reeling = reelOf(look.kind); this.rings = ringsOf(look); this.through = Array.from({ length: this.rings.length + 1 }, V); const g = (a: [number, number, number], r: number, metal = 0) => ({ a, b: tint(a, -0.3), r, metal }), F = look.float;
    this.soft = new Supple(1500, [g(look.blank, 0.24), g(look.blank2, 0.24), g(look.wrap, 0.4), g(look.wrap2, 0.35), g(look.metal, 0.25, 0.9), g(look.line, 0.55), g(F.body, 0.32), g(F.tip, 0.36), g(F.band, 0.32), g([0.16, 0.15, 0.14], 0.5)], 'rod');
    this.ready = carve({ what: 'tackle', with: look }).then((s) => { if (this.gone) return; this.handle = new Carved(s, 'the rod’s handle').into(place); this.soft.into(place); this.seen = false; });
    // At night the end of the float is a little stick that glows, as night fishing has it
    const c = new THREE.Color().setRGB(...F.tip, THREE.SRGBColorSpace), m = world.glow(new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.6), emissive: c.lerp(new THREE.Color(0xffb060), 0.2), roughness: 0.5 }), 9); this.stick = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.04, 3, 8), m); this.stick.frustumCulled = false; this.stick.visible = false; place.group.add(this.stick);
  }
  /** Puts it in somebody's hands. Null: nobody has it, and it's out of sight. */
  hold(by: Person<any> | FirstPerson | null) { this.by?.takes(null); this.by = by ? ('rodAt' in by ? (by as unknown as Angler) : bodily(by as Person<any>)) : null; this.by?.takes(this); this.seen = false; }
  /** Where the crank's knob is, in the rod's own space. */
  knob(out: THREE.Vector3) { const E = this.reeling, c = Math.cos(this.turn), s = Math.sin(this.turn); return out.set(E.knob, E.at[1] - E.arm * c, E.at[2] + E.arm * s); }
  /** Turns the crank this many times, smoothly, bringing the line in or not. */
  wind(reel: Reel, turns: number, seconds = turns * 0.55): Promise<void> { const a = this.turn; return reel.move(seconds, (k) => { this.turn = a + turns * Math.PI * 2 * k; this.winding = k < 1 ? 1 : 0; }); }

  // ————— things that happen —————
  /** Swings the float out so that it lands on `to`, and takes up the slack. */
  async cast(reel: Reel, to: [number, number, number], water: Water): Promise<void> {
    this.water = water; this.taken = false; this.fish = null; const by = this.by;
    if (this.out > 1.6) await this.windIn(reel, 0.75);
    this.how = 'hang'; let away: Promise<void> | null = null;
    const go = () => { const end = new THREE.Vector3(to[0], water.height(to[0], to[2]), to[2]), from = this.cord[NODES - 1].clone(), far = Math.hypot(end.x - from.x, end.z - from.z), T = 0.62 + far * 0.052, v = end.clone().sub(from).divideScalar(T); v.y += (G * T) / 2; this.home.copy(end); this.flight = { from, v, t: 0, T }; this.how = 'air'; away = reel.move(T, (k) => { if (this.flight) this.flight.t = k * T; }, (x) => x).then(() => { this.flight = null; this.how = 'ride'; this.ride.copy(this.home); this.rideV.set(v.x * 0.05, -1.5, v.z * 0.05); this.leanV.set(v.x * 0.5, 0, v.z * 0.5); water.ring(this.home.x, this.home.z, 1); this.out = this.tip.distanceTo(this.home) * 1.02 + 0.55; }); };
    if (by) await by.swing(reel, () => { if (!away) go(); }); if (!away) go(); await away;
    const out = this.out, want = this.tip.distanceTo(this.home) + 0.3; await Promise.all([this.wind(reel, 2, 1.3), reel.move(1.3, (k) => { this.out = out + (want - out) * k; })]);
  }
  /** Winds the float back until this much line is out. */
  async windIn(reel: Reel, left = 0.75, seconds = Math.min(3.2, 0.5 + (this.out - left) * 0.24)) { const a = this.out, was = this.how; await Promise.all([this.wind(reel, Math.max(2, (a - left) * 1.15), seconds), reel.move(seconds, (k) => { this.out = a + (left - a) * k; if (was === 'ride' || was === 'under') { const d = this.e[0].copy(this.tip).setY(0), h = this.e[1].copy(this.ride).setY(0); const far = h.distanceTo(d), most = Math.max(0.2, this.out * 0.98); if (far > most) { h.sub(d).multiplyScalar(most / far).add(d); this.ride.x = this.home.x = h.x; this.ride.z = this.home.z = h.z; } if (this.how !== 'hang' && this.tip.y - this.ride.y + 0.1 > this.out) this.how = 'hang'; } })]); if (this.how !== 'fish') this.how = 'hang'; this.out = left; }
  /** Something has it, or has let it go: the float goes under, the line draws tight, and the tip dips and jerks. */
  bite(on: boolean) { if (on === this.taken) return; this.taken = on; this.since = 0; const w = this.water; if (on) { this.how = 'under'; w?.ring(this.ride.x, this.ride.z, 0.8); } else if (this.how === 'under') { this.how = 'ride'; this.rideV.set(0, 1.1, 0); w?.ring(this.ride.x, this.ride.z, 0.5); } }
  /** One small tug that isn't a bite: the float dips and comes back up. */
  nibble(much = 1) { if (this.how !== 'ride') return; this.nib = Math.max(this.nib, much); this.water?.ring(this.ride.x, this.ride.z, 0.25 * much); }
  /** Fights a fish in, lifts it out of the water, and swings it to the hand, where it hangs and flaps until something else happens. */
  async land(reel: Reel, fish: Fish, to: 'hand' = 'hand'): Promise<void> {
    void to; const w = this.water; if (!this.taken) this.bite(true); this.fish = fish; fish.into(this.place); fish.hide(); const quiet = this.o.calm ? 0.35 : 1; const a = this.out, tip = V().copy(this.tip), way = V().copy(this.ride).sub(tip).setY(0), far = way.length(), hole = !!w?.hole, near = hole ? far : 1.5, seconds = 2.6 + far * 0.14; way.normalize(); const side = new THREE.Vector3(-way.z, 0, way.x), from = this.ride.clone(); let splash = 0;
    await Promise.all([this.wind(reel, 9 + far, seconds), reel.move(seconds, (k) => {
      const d = far + (near - far) * k, s = quiet * Math.sin(k * 11) * 0.8 * (1 - k) * smooth(0, 0.12, k) + Math.sin(k * 27) * 0.16 * (1 - k), side_ = hole ? s * 0.06 : s; this.run.copy(this.tip).setY(0).addScaledVector(way, d).addScaledVector(side, side_); if (hole) this.run.copy(this.home).setY(0).addScaledVector(side, side_); else this.run.lerp(this.e[0].copy(from).setY(0), 1 - smooth(0, 0.16, k)); this.out = a + (Math.hypot(near, this.tip.y) - a) * k;
      if (w && k > 0.45 + splash * 0.14 && !reel.rushing) { splash++; w.ring(this.ride.x, this.ride.z, 1.1); }
    }, (x) => x)]);
    // Out of the water, up, and in
    w?.ring(this.ride.x, this.ride.z, 1.6); this.how = 'fish'; fish.surface(this.ride); const b = this.out, by = this.by, c = V(); this.cord[NODES - 1].copy(this.ride); this.old[NODES - 1].copy(this.ride);
    await Promise.all([this.wind(reel, 2, 1), reel.move(this.o.calm ? 2.6 : 1.9, (k) => { by?.lands?.(k); const short = by ? this.tip.distanceTo(by.catchAt(c)) * 1.01 : 0.62; this.out = b + (short - b) * k; this.lifted = smooth(0.15, 1, k); })]);
  }
  /** Lets go of whatever is on the line. */
  free() { this.by?.lands?.(0); this.fish = null; this.taken = false; this.lifted = 0; if (this.how === 'fish') this.how = 'hang'; this.out = Math.min(this.out, 0.75); }
  private lifted = 0; private mouth = V(); private leader = [V(), V()];

  // ————— every frame —————
  tick(t: number, dt: number) {
    this.t = t; const M = this.by?.rodAt(this.at) ?? null, on = !!M && !!this.handle, away = on ? this.world.camera.position.distanceToSquared(this.e[0].setFromMatrixPosition(this.at)) : 0; this.soft.mesh.visible = on; if (this.handle) { this.handle.object.visible = on && away < 1600; this.handle.far(away > 12); } if (!on) { this.seen = false; if (this.stick) this.stick.visible = false; return; }
    const L = this.look.length, h = Math.min(dt, 0.05); this.axis.set(0, 0, -1).transformDirection(this.at); this.rigid.set(0, 0, -L).applyMatrix4(this.at);
    if (!this.seen) { this.was.copy(this.rigid); this.p.copy(this.rigid); this.v.set(0, 0, 0); this.whip.set(0, 0, 0); this.whipV.set(0, 0, 0); this.bend(0); this.lay(); this.seen = true; for (let i = 0; i < 90; i++) { this.sway(1 / 60); this.slack(1 / 60); } }
    if (h > 0) { this.since += h; this.sway(h); this.slack(h); }
    if (this.how !== 'under' && !this.fish) this.load *= Math.exp(-h * 6); this.by?.strain(this.pull, this.winding > 0); this.draw(); if (h > 0) this.place.stale = true;
  }
  /** The rod as a weight on a spring: it lags behind the hand, bends to what pulls on it, and shivers when it's let go. */
  private sway(dt: number) {
    const L = this.look.length, soft = this.look.soft, w = 15.5 / Math.sqrt(soft), z = 0.13 + 0.05 * this.pull, C = 0.105 * soft, pull = this.pulling(dt), goal = this.e[0], F = this.force; this.pace.copy(this.rigid).sub(this.was).divideScalar(Math.max(dt, 1e-4)).clampLength(0, 30); let past = 0;
    // What pulls across the rod bends it. What pulls along it doesn't
    goal.copy(pull); goal.addScaledVector(this.lean_(), -goal.dot(this.lean_())); goal.multiplyScalar(C / (1 + (C * goal.length()) / (L * 0.72))); goal.y -= 0.035 * soft;
    for (let s = dt; s > 1e-6; s -= STEP) { const h = Math.min(STEP, s); past += h; const e = this.e[1].copy(this.was).addScaledVector(this.pace, past), a = this.e[2].copy(e).add(goal).sub(this.p).multiplyScalar(w * w); this.v.addScaledVector(a, h); const rel = this.e[3].copy(this.v).addScaledVector(this.pace, -0.82); this.v.addScaledVector(rel, -Math.min(1, 2 * z * w * h)); this.p.addScaledVector(this.v, h); this.whipV.addScaledVector(this.whip, -(w * w * 9) * h).addScaledVector(a, -0.0065 * h * 9).multiplyScalar(Math.exp(-5 * h)); this.whip.addScaledVector(this.whipV, h); }
    this.whip.clampLength(0, 0.12); this.was.copy(this.rigid); void F; this.bend(dt);
  }
  private tipway = V().set(0, 0, -1); private lean_() { return this.tipway; }
  /** How hard, and which way, the line pulls on the tip: a newton is about a small apple. */
  private pulling(dt: number): THREE.Vector3 {
    const F = this.force, to = this.e[3].copy(this.cord[1]).sub(this.cord[0]); if (to.lengthSq() < 1e-8) to.set(0, -1, 0); to.normalize(); let want = 0.22; const t = this.since;
    if (this.how === 'under') { const thump = Math.max(0, wave(t * 7.3)) ** 2 + 0.7 * Math.max(0, wave(t * 3.1 + 2)); want = 3.2 + (this.o.calm ? 2 : 6.4) * thump + (t < 0.5 ? 7 * (1 - t * 2) : 0) + (this.fish ? 1.6 : 0); } else if (this.how === 'fish') want = (this.fish?.weight ?? 0.8) * G * (0.75 + 0.35 * wave(t * 9)) * 0.9 * (1 - 0.8 * this.lifted); else if (this.how === 'hang') want = 0.35; else if (this.how === 'air') want = 0.12;
    this.load += (want - this.load) * Math.min(1, dt * (want > this.load ? 22 : 9)); return F.copy(to).multiplyScalar(this.load);
  }
  /** Shapes the rod so its tip is where the weight is, bending more the thinner it gets. */
  private bend(dt: number) {
    void dt; const L = this.look.length, A = this.axis, q = this.e[0].copy(this.p).sub(this.rigid); q.addScaledVector(A, -q.dot(A)); const far = q.length(), most = 2.2, ang = most * Math.tanh((far * 2.15) / L / most), n = far > 1e-6 ? q.divideScalar(far) : q.set(0, -1, 0), W = this.e[1].copy(this.whip); W.addScaledVector(A, -W.dot(A)); const S = this.spine, d = this.e[2]; S[0].set(0, 0, -STIFF).applyMatrix4(this.at);
    const ds = (L - STIFF) / (BEND - 1); for (let i = 1; i < BEND; i++) { const u = (i - 0.5) / (BEND - 1), a = ang * u ** 1.55; d.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(n, Math.sin(a)).addScaledVector(W, Math.sin(u * 5.6) * u * 6).normalize(); S[i].copy(S[i - 1]).addScaledVector(d, ds); }
    this.tip.copy(S[BEND - 1]); this.tipway.copy(d);
  }
  /** Lays the line out afresh, from the tip to wherever its end is. */
  private lay() { const end = this.e[0]; if (this.how === 'hang' || this.how === 'fish') end.copy(this.tip).y -= this.out; else end.copy(this.how === 'ride' || this.how === 'under' ? this.ride : this.cord[NODES - 1]); for (let i = 0; i < NODES; i++) { const k = i / (NODES - 1); this.cord[i].lerpVectors(this.tip, end, k); this.cord[i].y -= Math.sin(k * Math.PI) * 0.15 * (this.how === 'hang' ? 0 : 1); this.old[i].copy(this.cord[i]); } }
  private slack(dt: number) {
    const w = this.water, C = this.cord, O = this.old, end = C[NODES - 1], wind = this.world.now?.conditions?.wind ?? 0, gust = this.breeze(wind), light = this.how === 'hang' ? 0 : 1, steps = Math.max(1, Math.round(dt * 120)), h = dt / steps;
    for (let s = 0; s < steps; s++) {
      if (this.flight) { const f = this.flight, t = f.t; end.copy(f.from).addScaledVector(f.v, t); end.y -= (G * t * t) / 2; O[NODES - 1].copy(end); this.out = this.tip.distanceTo(end) * 1.05 + 0.12; } else if (this.how === 'ride') this.bob(h); else if (this.how === 'under') this.tow(h);
      const heavy = this.how === 'hang' || this.how === 'fish', free = heavy ? NODES : NODES - 1;
      for (let i = 1; i < free; i++) { const c = C[i], o = O[i], last = i === NODES - 1, keep = Math.exp(-(last ? (this.how === 'fish' ? 1.1 : this.winding ? 9 : 0.9) : 4.2) * h), vx = (c.x - o.x) * keep, vy = (c.y - o.y) * keep, vz = (c.z - o.z) * keep; o.copy(c); c.x += vx + gust.x * h * h * (last ? 0.2 : 1.6); c.y += vy - G * (last ? 1 : 0.62) * h * h; c.z += vz + gust.z * h * h * (last ? 0.2 : 1.6); const y = w && light ? w.height(c.x, c.z) + 0.002 : -1e9; if (c.y < y) { c.y = y; const k = Math.exp(-14 * h); o.x = c.x - (c.x - o.x) * k; o.z = c.z - (c.z - o.z) * k; o.y = y; } }
      if (this.how === 'under') end.copy(this.ride); if (this.how === 'ride') end.copy(this.ride).addScaledVector(this.lean, 0.02); if (!heavy) O[NODES - 1].copy(end);   // or it would leave the water with whatever speed it last had in the air
      const rest = this.out / (NODES - 1); for (let k = 0; k < 18; k++) { C[0].copy(this.tip); for (let i = 0; i < NODES - 1; i++) { const a = C[i], b = C[i + 1], d = this.e[0].copy(b).sub(a), l = d.length(); if (l <= rest) continue; const over = (l - rest) / l, fa = i === 0 ? 0 : i === NODES - 2 && heavy ? 0.97 : i === NODES - 2 ? 1 : 0.5, fb = i === 0 ? 1 : i === NODES - 2 ? (heavy ? 0.03 : 0) : 0.5; a.addScaledVector(d, over * fa); b.addScaledVector(d, -over * fb); } }
      if (this.how === 'hang' && this.winding) { const o = O[NODES - 1], v = this.e[0].copy(end).sub(o), most = 1.1 * h, l = v.length(); if (l > most) o.copy(end).addScaledVector(v, -most / l); }   // wound in quickly, it would fly over the rod
      if (heavy) { const d = this.e[0].copy(end).sub(this.tip), l = d.length(); if (l > this.out) end.copy(this.tip).addScaledVector(d, this.out / l); if (this.how === 'fish' && this.lifted > 0 && this.by) { const c = this.by.catchAt(this.e[1]); end.lerp(c, this.lifted ** 2 * 0.35); if (this.lifted > 0.99) this.out = this.tip.distanceTo(c) * 1.01; } }
    }
    this.float.copy(end); if (this.fish) { if (this.how === 'fish') { const way = this.e[0].copy(end).sub(C[NODES - 3]).normalize().lerp(DOWNW, this.lifted).normalize(); this.mouth.copy(end).addScaledVector(way, 0.1 * this.lifted); this.fish.hang(this.mouth, way, dt); } else this.fish.object.position.copy(this.ride); }
  }
  private blow = V(); private breeze(wind: number) { return this.blow.set(0.7, 0, 0.35).multiplyScalar((wind / (1 + wind * 0.09)) * 0.5 * (1 + 0.6 * wave(this.t * 0.9))); }
  /** The float on the water: it rides up and down, leans with the waves and the line, drifts a little, and is pulled back by its weight. */
  private bob(h: number) {
    const w = this.water; if (!w) return; const r = this.ride, v = this.rideV, y = w.height(r.x, r.z), e = 0.12, sx = (w.height(r.x + e, r.z) - w.height(r.x - e, r.z)) / (2 * e), sz = (w.height(r.x, r.z + e) - w.height(r.x, r.z - e)) / (2 * e); let pull = 0; if (this.nib > 0) { this.nib = Math.max(0, this.nib - h * 2.4); pull = this.nib * (0.55 + 0.45 * Math.sin(this.t * 34)) * 9; }
    v.y += ((y - r.y) * 130 - pull) * h; v.y *= Math.exp(-6.5 * h); const g = this.blow; v.x += ((this.home.x - r.x) * 1.1 - sx * 2.2 + g.x * 0.03) * h; v.z += ((this.home.z - r.z) * 1.1 - sz * 2.2 + g.z * 0.03) * h; const drag = Math.exp(-1.6 * h); v.x *= drag; v.z *= drag; r.addScaledVector(v, h);
    this.leanV.x += (-this.lean.x * 60 - sx * 38 + v.x * 5 - pull * 0.6) * h; this.leanV.z += (-this.lean.z * 60 - sz * 38 + v.z * 5) * h; this.leanV.multiplyScalar(Math.exp(-3.2 * h)); this.lean.addScaledVector(this.leanV, h).clampLength(0, 0.8);
  }
  /** Something below has it: it runs one way, then the other, and the float goes with it. */
  private tow(h: number) {
    const w = this.water, r = this.ride, t = this.since, y = w?.height(r.x, r.z) ?? 0, goal = this.e[0], room = w?.hole ? 0.05 : 1;   // down a hole in the ice there's nowhere to run to
    if (this.fish) goal.copy(this.run); else goal.copy(this.home).setY(0).add(this.e[1].set((Math.sin(t * 1.35) * 0.9 + Math.sin(t * 3.9) * 0.22) * room, 0, (Math.cos(t * 1.05) * 0.5 - 0.35) * room)); goal.y = y - 0.34 - 0.16 * wave(t * 2.2) - (t < 0.25 ? 0.1 : 0);
    if (this.fish) goal.y = y - 0.12 - 0.1 * wave(t * 5); r.lerp(goal, 1 - Math.exp(-(this.fish ? 7 : 5.5) * h)); if (!this.fish) { const d = r.distanceTo(this.tip); this.out += (d * 1.002 - this.out) * Math.min(1, h * 9); } else this.out = Math.max(this.out, 0.6); if (this.fish) { const d = r.distanceTo(this.tip); this.out = d * 1.001; }
  }

  // ————— drawing —————
  private draw() {
    const H = this.handle!, L = this.look, S = this.soft, thin = dot(this.world) * 0.5, eye = this.world.camera.position, local = this.e[0], g = this.place.group; void g; H.bone(PIECE.handle, this.at); const E = this.reeling, part = (n: number, c: readonly number[], axis: 'x' | 'z', a: number, dz = 0) => H.bone(n, this.m.makeTranslation(c[0], c[1], c[2] + dz).multiply(axis === 'x' ? ROT.makeRotationX(a) : ROT.makeRotationZ(a)).multiply(BACK.makeTranslation(-c[0], -c[1], -c[2])).premultiply(this.at));
    part(PIECE.crank, [0, E.at[1], E.at[2]], 'x', -this.turn); if (E.rotor) { part(PIECE.rotor, E.rotor, 'z', this.turn * 5.2); part(PIECE.spool, E.rotor, 'z', 0, 0.0035 * Math.sin(this.turn * 0.9)); }
    H.light(this.six.setFromMatrixPosition(this.at)); S.light(this.six); const wide = (p: THREE.Vector3, r: number, k = 1) => Math.max(r, p.distanceTo(eye) * thin * k); const up = this.e[1].set(0, -1, 0).transformDirection(this.at);
    S.begin(); const seg = (L.length - STIFF) / (BEND - 1), s0 = (i: number) => STIFF + i * seg, near = (s: number) => this.rings.some(([q]) => Math.abs(q - s) < seg * 0.55), tele = L.kind === 'telescopic';
    S.tube(this.spine, BEND, (i) => wide(this.spine[i], blankAt(L, s0(i)) + (near(s0(i)) ? 0.0005 : 0), 0.9), (i) => (near(s0(i)) ? P.wrap : tele && Math.floor((s0(i) / L.length) * 5) !== Math.floor(((s0(i) - seg) / L.length) * 5) ? P.metal : L.kind === 'cane' && i % 4 === 2 ? P.wrap : i > BEND * 0.55 ? P.blank2 : P.blank), 7);
    // The rings, on the side the reel hangs from, and the line through them
    const loop = LOOP; this.rings.forEach(([s, r], i) => { const f = clamp((s - STIFF) / seg, 0, BEND - 1.001), k = Math.floor(f), a = this.spine[k], b = this.spine[k + 1], d = this.e[2].copy(b).sub(a).normalize(), c = this.through[i + 1].lerpVectors(a, b, f - k), o = this.e[3].copy(up).addScaledVector(d, -up.dot(d)).normalize(), x = CROSS.crossVectors(d, o), base = blankAt(L, s); c.addScaledVector(o, base + r * 1.15); if (i === this.rings.length - 1) c.copy(this.tip).addScaledVector(d, 0.002); for (let j = 0; j < 8; j++) { const q = (j / 8) * Math.PI * 2; loop[j].copy(c).addScaledVector(o, Math.cos(q) * r).addScaledVector(x, Math.sin(q) * r); } const R = wide(c, 0.0009, 0.55); S.tube(loop, 8, () => R, P.metal, 3, true); });
    this.through[0].copy(local.set(...E.line).applyMatrix4(this.at)); const T = this.through; S.tube(T, T.length, (i) => wide(T[i], 0.0003, 0.42), P.line, 3); S.tube(this.cord, NODES, (i) => wide(this.cord[i], 0.0003, 0.72), P.line, 3);
    // From the fingers that hold it to the fish
    const D = this.leader; D[0].copy(this.cord[NODES - 1]); D[1].copy(this.how === 'fish' ? this.mouth : D[0]); D[1].y -= 1e-4; S.tube(D, 2, (i) => wide(D[i], 0.0003, 0.72), P.line, 3);
    // The float
    const m = this.m, dir = this.e[2]; if (this.how === 'hang' || this.how === 'fish') dir.copy(this.cord[NODES - 4]).sub(this.cord[NODES - 1]).normalize(); else if (this.how === 'air') { const f = this.flight; dir.set(-(f?.v.x ?? 0), 6, -(f?.v.z ?? 0)).normalize(); } else if (this.how === 'under') dir.copy(this.cord[NODES - 4]).sub(this.ride).normalize().lerp(UPW, 0.35).normalize(); else dir.set(this.lean.x, 1, this.lean.z).normalize();
    this.q.setFromUnitVectors(UPW, dir); const at = this.e[0].copy(this.cord[NODES - 1]); if (this.how === 'hang') at.addScaledVector(dir, -0.11); if (this.how === 'fish') at.addScaledVector(dir, 0.3 - 0.08 * this.lifted); const big = 1 + 2 * smooth(1.6, 9, at.distanceTo(eye)); m.compose(at, this.q, BIG.setScalar(big)); const rows = FLOATS[L.float.kind]; S.lathe(rows, m, 8, (at.distanceTo(eye) * thin * 1.05) / big); S.end();
    const st = this.stick!; st.visible = this.world.evening > 0.04; if (st.visible) { st.position.set(0, rows[rows.length - 1][0] - 0.016, 0).applyMatrix4(m); st.quaternion.copy(this.q); st.scale.setScalar(Math.max(1, (at.distanceTo(eye) * thin * 1.5) / 0.0068)); }
  }
  dispose() { this.gone = true; this.by?.takes(null); this.by = null; this.handle?.dispose(); this.soft.dispose(); if (this.stick) { this.stick.removeFromParent(); this.stick.geometry.dispose(); (this.stick.material as THREE.Material).dispose(); } }
}
const ROT = new THREE.Matrix4(), BACK = new THREE.Matrix4(), CROSS = V(), UPW = new THREE.Vector3(0, 1, 0), DOWNW = new THREE.Vector3(0, -1, 0), BIG = V(), LOOP = Array.from({ length: 8 }, V);
