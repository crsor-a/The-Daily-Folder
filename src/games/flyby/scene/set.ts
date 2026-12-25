// The film set: Lake Willow, two people, their car, their rods, tonight's aeroplanes, and one camera. The scenes (opening.ts, ending.ts, stage.ts) are plain async functions that ask this for things.
// It knows how to show the lake and point a camera; it doesn't know the story.
import * as THREE from 'three';
import { parseDayKey } from '../../../core/time';
import { embody, Fish, FirstPerson, fishLook, Laid, openStudio, party, Rod, rodLook, type Person as Look, type Thing } from '../../../people';
import { Auto, autoLook } from '../../../voxel/auto';
import { ease, Reel, type Shot } from '../../../voxel/film';
import { Cast, type Person } from '../../../voxel/walkers';
import { downhill, Slide, type World } from '../../../world';
import { seeded } from '../../tickets';
import { Eyes } from './eyes';
import { Flight, type Key } from './flight';
import { LakeWillow } from './lake';
import { DOCK, EYE, FLOAT, line, LOT, onLot, PARK, SIT, TRAIL, type P3 } from './layout';
import { Airfield, type Towed } from './planes';
import { Sound, type Ground } from './sound';

export type Walker = Person<{ id: string }>; export type Side = 'left' | 'right';
export interface SetOptions { base: string; calm: boolean; sounds: () => boolean; day: string }
/** The view from far above: the first thing anybody sees, and the last. */
export const FAR = { from: [58, 176, 486] as P3, to: [22, 26, -40] as P3, fov: 50 };
/** A drilled hole, for days when the lake is frozen. Both lines go down it. */
const HOLE = { x: 0, z: -3.1, r: 0.2 };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The whole way from the end of the dock to the car park, and how far along it things are. */
export class Way {
  private p: P3[]; private s = [0];
  constructor(points: P3[]) { this.p = line(points, 0.5); for (let i = 1; i < this.p.length; i++) this.s.push(this.s[i - 1] + Math.hypot(...this.p[i].map((v, k) => v - this.p[i - 1][k]))); }
  get long() { return this.s[this.s.length - 1]; }
  /** s metres along, and side metres to the right of it. */
  at(s: number, side = 0): P3 { const S = this.s, P = this.p; let i = 1; while (i < S.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz) || 1; return [a[0] + dx * k - (dz / d) * side, a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, k)), a[2] + dz * k + (dx / d) * side]; }
  /** From one distance to another, either way round, as points to walk. */
  part(from: number, to: number, side = 0): P3[] { const n = Math.max(1, Math.round(Math.abs(to - from) / 2.2)), way = Math.sign(to - from) || 1; return Array.from({ length: n + 1 }, (_, i) => this.at(from + ((to - from) * i) / n, side * way)); }
  yaw(s: number, way = 1) { const a = this.at(s - 0.3), b = this.at(s + 0.3); return Math.atan2((b[0] - a[0]) * way, (b[2] - a[2]) * way); }
}
export const WAY = new Way([[0, DOCK.deck, 1.2], [0, DOCK.deck, 6], [0, DOCK.deck, 10.5], ...TRAIL]);

export class LakeSet {
  readonly reel = new Reel(); /** A reel that is always at its end, for putting things where they finish up. */ readonly at_once = new Reel(); readonly eyes: Eyes; readonly sound: Sound; readonly cast: Cast<{ id: string }>; readonly side: Side; /** Who has the last fish. */ readonly luck: 'you' | 'friend'; private looks: Look[] = []; private studio = openStudio();
  lake!: LakeWillow; field!: Airfield; car!: Auto; arms!: FirstPerson; fish!: Fish; /** Yours, and your friend's. */ rods!: [Rod, Rod]; you!: Walker; friend!: Walker; hour = 9; day = 0; gone = false;
  /** The lake can be looked at once this settles. */ readonly first: Promise<void>; /** Everybody and everything is here once this does. */ readonly ready: Promise<void>;
  private view: 'eyes' | (() => Shot) = 'eyes'; private take = 0; private stops: (() => void)[] = []; private each = new Set<(dt: number, t: number) => void>(); private laid: Laid[] = []; private lantern!: THREE.PointLight; /** Whoever has the lantern. */ bearer: Walker | null = null; private roar = 0; private calls = 0; towed: Towed | null = null; private leaving = new Set<Towed>(); private wall = 0; private flame = new THREE.Vector3(); private inside = false;

  constructor(readonly world: World, readonly o: SetOptions) {
    const r = seeded(`flyby:${o.day}:people`); this.at_once.skip(); this.side = r() < 0.5 ? 'left' : 'right'; this.luck = r() < 0.5 ? 'you' : 'friend'; this.eyes = new Eyes(o.calm); this.sound = new Sound(o.sounds); this.eyes.at.set(SIT[this.side][0], SIT[this.side][1] + EYE, SIT[this.side][2]);
    this.cast = new Cast(world, (who, _w, place) => embody(this.looks[who.id === 'you' ? 0 : 1], place)); this.cast.lively = true; this.cast.onStep = (p) => { if (!this.reel.rushing) this.sound.step(this.ground(p), Math.max(0, 0.9 - world.camera.position.distanceTo(p) / 60)); };
    this.first = this.open(); this.ready = this.first.then(() => this.fill()).catch((e) => {
      // Closed while people were still being made: nobody is left to tell, and nothing may carry on
      if (this.gone) return new Promise<void>(() => {}); throw e;
    }); this.ready.catch((e) => console.error('[flyby]', e));
  }
  get calm() { return this.o.calm; }
  private async open() {
    const w = this.world, L = this.lake = await LakeWillow.load(w, { base: this.o.base, day: this.o.day, calm: this.calm }); if (this.gone) { L.dispose(); return; }
    const far = L.land.far; let top = 0; for (const h of far.h) if (h > top) top = h; w.terrain({ height: L.land.tall, at: [far.x, far.z, far.half], top }); w.thunder = 0.8; w.peaks = true;
    w.starlight = 12; this.lantern = w.lamp(new THREE.Vector3(0, -400, 0), 46, 0xffa552, false); this.stops.push(w.onFrame((t, dt) => this.tick(t, dt)));
  }
  private async fill() {
    if (this.gone) return; const { day, base, calm } = this.o, P = this.lake.place, w = this.world, d = parseDayKey(day), m = d.getMonth() + d.getDate() / 31, k = w.now?.conditions, cold = this.cold = 0.5 + 0.5 * Math.cos(((m - 0.9) / 12) * Math.PI * 2);
    this.looks = party([{ id: `flyby:${day}:one` }, { id: `flyby:${day}:two` }], { set: 'lake', cold: Math.min(1, cold + (k?.snow || k?.settled ? 0.25 : 0)), wet: k?.rain ?? 0 }); const rods = [rodLook(`flyby:${day}:rod:one`), rodLook(`flyby:${day}:rod:two`)], kit = this.kit = { seed: `flyby:${day}`, rods: rods.map((r) => ({ blank: r.blank, gripColour: r.gripColour, wrap: r.wrap, reel: r.reel })) };
    this.you = this.cast.person({ id: 'you' }, P); this.friend = this.cast.person({ id: 'friend' }, P); for (const p of [this.you, this.friend]) { p.into(null); p.kit(kit); }
    this.arms = new FirstPerson(w, P, this.looks[0], { calm }); this.arms.sit(...SIT[this.side], 180); this.arms.show(false); this.lake.unseen = (show) => this.arms.skip(!show); this.rods = rods.map((r) => new Rod(w, P, r, { calm })) as [Rod, Rod];
    this.fish = new Fish(w, P, fishLook(`flyby:${day}:catch`), { calm }); this.fish.hide(); this.car = new Auto(w, P, { base, look: autoLook(`flyby:${day}`), ground: (x, z) => (onLot(x, z) < 0.6 ? LOT.y + 0.03 : this.lake.height(x, z) + 0.04) }); this.car.put(PARK.x, PARK.z, PARK.yaw); this.field = new Airfield(w, { base, seed: `flyby:${day}`, calm });
    await Promise.all([this.field.ready, this.car.ready, this.arms.ready, ...this.rods.map((r) => r.ready), this.fish.ready, this.dressed(this.you), this.dressed(this.friend)]);
  }
  private kit: import('../../../people/held').Kit = {}; /** 0 at the height of summer, 1 in the middle of winter. */ private cold = 0;
  /** Waits for somebody's body to be made. */
  private async dressed(p: Walker) { p.dress(); while (!p.body && !this.gone) await new Promise((f) => setTimeout(f, 60)); }

  // ————— where things are —————
  private ground(p: THREE.Vector3): Ground { const snow = (this.world.now?.conditions.settled ?? 0) > 0.35; return p.z < DOCK.shore + 0.4 ? (snow ? 'snow' : 'wood') : snow ? 'snow' : onLot(p.x, p.z) < 0 ? 'gravel' : 'earth'; }
  /** Whether you could walk on the lake in front of the dock. */
  get frozen() { return this.lake.water.iceAt(HOLE.x, HOLE.z - 1.2) > 0.5; }
  /** Where a line goes in. */
  spot(side: Side): P3 { return this.lake.water.hole ? [HOLE.x + (side === 'left' ? -0.07 : 0.07), 0, HOLE.z] : FLOAT[side]; }
  readonly water = { hole: false, height: (x: number, z: number) => this.lake.water.height(x, z), ring: (x: number, z: number, k = 1) => { this.lake.water.ring(x, z, k); if (!this.reel.rushing && k > 0.6) this.sound.play(k > 1.3 ? 'splash' : 'plop', Math.min(1, k)); } };
  get other(): Side { return this.side === 'left' ? 'right' : 'left'; }
  /** Somebody at a spot: x, y, z, and which way they face in radians. */
  stand(p: Walker, at: P3, yaw: number) { p.into(this.lake.place); p.stand(); p.put(...at, yaw); return p; }
  /** Somebody on the end of the dock, with their legs over the side. */
  seat(p: Walker, side: Side) { p.into(this.lake.place); p.hold(null); p.also(null); p.put(...SIT[side], Math.PI); p.ledge(); return p; }

  // ————— the time —————
  time(hour: number, day = 0) { this.hour = hour; this.day = day; this.world.at(day + Math.floor(hour / 24), hour % 24); }

  // ————— the camera —————
  /** Whatever camera a scene likes, until something else is asked for. */
  watch(shot: () => Shot) { this.view = shot; return ++this.take; }
  still(from: P3, to: P3, fov = 46) { const f = new Flight([{ at: 0, from, to, fov }]); this.watch(() => f.at(0)); this.cut(); }
  /** Flies along these keys in one piece. Whatever it's following when it arrives, it goes on following. */
  async fly(keys: Key[]) { const f = new Flight(keys, this.calm); let t = 0, was = 0; const mine = this.watch(() => f.at(t)); await this.reel.move(f.long, (k) => { if (mine !== this.take) return; t = k * f.long; if (this.calm && f.step(t) !== was) { was = f.step(t); this.cut(); } }, ease.line); }
  see() { this.take++; this.view = 'eyes'; }
  /** Straight to another view, with no in between. */
  cut() { this.calls++; }

  // ————— things —————
  /** Puts something down where it can stay: a box on the boards. */
  leave(what: Thing, at: P3, yaw: number) { const l = new Laid(what, this.lake.place, new THREE.Matrix4().makeTranslation(...at), this.kit); void l.fall(this.at_once, at, yaw); this.laid.push(l); return l; }
  /** Takes everything that was put down away again. */
  gather() { this.laid.forEach((l) => l.dispose()); this.laid = []; this.lamp = this.box = null; }
  drop(l: Laid) { l.dispose(); this.laid = this.laid.filter((x) => x !== l); }
  every(f: (dt: number, t: number) => void) { this.each.add(f); return () => { this.each.delete(f); }; }

  // ————— the dock, from your own eyes —————
  /** Everybody where they are for most of the game: sitting on the end of the dock with a line in. `wet`: whether the lines are already in the water. */
  settle(wet = true) {
    const you = this.you, pal = this.friend; this.bearer = null; you.into(null); you.pose.rod = null; for (const p of [you, pal]) { p.look(null); p.pose.act = null; p.keep(null); } this.seat(pal, this.other); this.gather(); this.pack(); this.lake.water.hole = this.lake.water.iceAt(HOLE.x, HOLE.z - 1.2) > 0.5 ? { ...HOLE } : null; this.water.hole = !!this.lake.water.hole;
    this.rods.forEach((r) => { r.free(); r.bite(false); }); this.fish.hide(); this.rods[0].hold(this.arms); this.rods[1].hold(pal); this.car.put(PARK.x, PARK.z, PARK.yaw); this.car.lamps = 0; this.car.group.visible = true; this.driving = false; this.arms.show(true); this.eyes.set([0, 5]); this.see(); this.cut(); this.inside = true;
    if (wet) { const was = this.sound.play; this.sound.play = () => {}; void this.rods[0].cast(this.at_once, this.spot(this.side), this.water); void this.rods[1].cast(this.at_once, this.spot(this.other), this.water); this.sound.play = was; }
  }
  /** What they brought, behind them on the boards. */
  private pack() { const y = DOCK.deck; this.lamp = this.leave('lantern', [0, y, 0.13], 0.6); this.box = this.leave('cool box', [this.luckAt * 1.32, y, 0.62], this.luckAt < 0 ? 0.2 : -0.3); this.leave('tackle box', [0.1, y, 1.5], 0.5); this.leave('bucket', [-this.luckAt * 1.45, y, 0.95], 0); }
  /** The cool box, beside whoever has the luck. */ box: Laid | null = null; /** The hand lantern, standing between them. */ lamp: Laid | null = null; private get luckAt() { return (this.luck === 'you' ? this.side : this.other) === 'left' ? -1 : 1; }
  /** Outside again: your own body where your eyes were. */
  outside() { this.inside = false; this.arms.show(false); this.seat(this.you, this.side); this.rods[0].hold(this.you); }

  // ————— aeroplanes —————
  /** Sends one off, and turns to it. */
  send(t: Towed) { this.towed = t; const wait = this.leaving.size ? 1.3 : 0; let left = wait; const stop = this.every((dt) => { if (this.towed !== t) { stop(); return; } left -= dt; if (left > 0) return; stop(); this.eyes.look(() => t.gaze, 2.1); }); this.friend.look(t.middle); }
  /** Whatever is up opens its throttle and goes. at once: it's simply gone, for a cut. */
  shoo(atOnce = false) { const t = this.towed; this.towed = null; this.friend?.look(null); if (t) { if (atOnce || t.age < 0) t.dispose(); else { t.leave(); this.leaving.add(t); } } if (atOnce) { this.leaving.forEach((x) => x.dispose()); this.leaving.clear(); } }

  // ————— the mountain —————
  private slide: Slide | null = null;
  /** Whether there's enough snow up there for any of it to come down. */
  get laden() { return this.cold > 0.42 || (this.world.now?.conditions.settled ?? 0) > 0.4; }
  /** Snow breaks loose somewhere you can see from the dock, and goes all the way down. `which` picks the gully. */
  avalanche(which = 0) {
    if (this.reel.rushing) return; const H = (x: number, z: number) => this.lake.height(x, z), r = seeded(`flyby:${this.o.day}:slide:${which}`), snow = this.lake.land.U.uLandLine.value as number, eye = this.eyes.at; let best: THREE.Vector3[] | null = null, most = 0;
    // A few dozen places to start from; the winner is the longest fall that's in plain sight
    const seen = (p: THREE.Vector3) => { for (let k = 0.06; k < 0.97; k += 0.03) if (H(eye.x + (p.x - eye.x) * k, eye.z + (p.z - eye.z) * k) > eye.y + (p.y + 12 - eye.y) * k) return false; return true; };
    for (let i = 0; i < 90; i++) { const a = -0.42 + r() * 0.62, d = 2300 + r() * 2300, x = Math.sin(a) * d, z = -Math.cos(a) * d; if (H(x, z) < snow + 120) continue; const way = downhill(H, x, z, 1350); if (way.length < 16) continue; let k = 0; for (let j = 0; j < way.length; j += 4) if (seen(way[j])) k++; const score = ((k / Math.ceil(way.length / 4)) ** 2 * (way[0].y - way[way.length - 1].y) * 3000) / d; if (score > most) { most = score; best = way; } }
    const way = (p: THREE.Vector3[]) => p.reduce((n, q, i) => (i ? n + q.distanceTo(p[i - 1]) : 0), 0); if (!best || most < 160) return; this.slide?.dispose(); const s = this.slide = new Slide(this.world, best, { width: Math.min(420, Math.max(260, way(best) / 5)) }); void s.run(Math.max(12, way(best) / 85)); return s;
  }

  /** Nothing in the sky at all. */
  empty() { this.shoo(true); this.field?.settle(); }

  // ————— every frame —————
  /** While testing: aeroplanes keep the picture's time instead of the clock's. */ manual = false;
  private tick(t: number, dt: number) {
    if (this.gone || !this.lake) return; const w = this.world, now = performance.now(), real = this.wall && !this.manual ? Math.min(2.5, (now - this.wall) / 1000) : dt; this.wall = now; this.reel.tick(dt); this.each.forEach((f) => f(dt, t));
    // A banner is on the clock's time, not the picture's: on a slow computer it still has to be where it would be
    for (const T of [this.towed, ...this.leaving]) if (T) { for (let left = real; left > 1e-4; left -= 0.1) T.tick(t, Math.min(0.1, left)); if (T.gone && T !== this.towed) { T.dispose(); this.leaving.delete(T); } }
    const eyes = this.eyes.tick(t, dt), s = this.view === 'eyes' ? eyes : this.view(), c = w.camera; c.position.copy(s.p); c.quaternion.copy(s.q); if (Math.abs(c.fov - s.fov) > 1e-3) { c.fov = s.fov; c.updateProjectionMatrix(); } c.near = this.view === 'eyes' ? 0.05 : 0.1; c.updateMatrixWorld(); if (this.calls) { this.calls = 0; w.cut(); } this.focus(c);
    if (this.arms) { this.arms.tick(t, dt); this.rods.forEach((r) => r.tick(t, dt)); this.fish.tick(t, dt); this.cast.tick(dt); this.car.tick(t, dt); this.field.tick(t, dt); }
    if (w.now) w.exposure = 0.65 * w.evening * smooth(0.5, 0.95, w.now.conditions.cover); const lit = this.bearer?.shown ? this.bearer.body?.flameAt?.(this.flame) : null; const down = this.lamp?.object; if (lit) this.lantern.position.copy(lit); else if (down && w.evening > 0.4) this.lantern.position.copy(down.position).setY(down.position.y + 0.13); else this.lantern.position.y = -400; this.lake.tick(t, dt); this.hear(c, dt);
  }
  /** Sharp shadows go where the camera is looking: a small patch from the dock, a big one from the air. It moves in steps, so they don't crawl. */
  private focus(c: THREE.PerspectiveCamera) {
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), p = c.position, high = p.y > 60 ? 2 : p.y > 14 ? 1 : 0, r = [30, 62, 130][high], g = [4, 10, 24][high], y0 = high ? Math.max(0, this.lake.height(p.x, p.z)) : 0, reach = Math.min([13, 60, 260][high], d.y < -0.02 ? Math.max(4, (p.y - y0) / -d.y) : 13), x = Math.round((p.x + d.x * reach) / g) * g, z = Math.round((p.z + d.z * reach) / g) * g; this.world.focus(x, z, r, Math.max(0, Math.round(this.lake.height(x, z))));
  }
  private hear(c: THREE.PerspectiveCamera, dt: number) {
    const w = this.world, S = this.sound, k = w.now?.conditions, h = Math.max(1, c.position.y); S.near = smooth(110, 6, h); if (k) S.air = { night: w.evening, warm: (1 - this.cold) * (1 - 0.8 * k.settled), rough: Math.min(1, k.rain * 0.8 + k.snow * 0.6 + smooth(7, 16, w.wind.speed) * 0.6), hour: this.hour, ice: this.lake.water.level }; if (!this.arms) return;
    const all = Array.from({ length: 45 }, (_, i) => this.field.craft(i)).filter(Boolean); let near = 0; for (const m of all) if (m.shown) near += 900 / (900 + m.at.distanceToSquared(c.position)); const roar = Math.min(1, Math.max(0, near - 0.6) / 6); this.roar += (roar - this.roar) * (1 - Math.exp(-dt * 1.5)); S.engines(all, c, dt, this.roar);
    for (const r of this.rods) S.reel(r, r.turn, r.tip.distanceTo(c.position)); S.car(this.car.at, this.car.speed, this.driving, c);
  }
  /** Whether the car's engine is running. */ driving = false; /** How hard the air is shaking, 0 to 1. */ get shaking() { return this.roar; }
  get indoors() { return this.inside; }
  dispose() {
    this.gone = true; this.reel.close(); this.stops.forEach((f) => f()); this.each.clear(); this.shoo(true); this.sound.dispose(); this.gather(); this.rods?.forEach((r) => r.dispose()); this.arms?.dispose(); this.fish?.dispose(); this.cast.dispose(); this.car?.dispose(); this.field?.dispose(); this.slide?.dispose(); this.lake?.dispose(); this.studio();
  }
}
