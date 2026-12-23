// The Crawford as a film set: two rooms, a city, the camera, and every scene of the night. The window (CrawfordView) decides what happens;
// this decides how it looks. Everyone walks their real path at their own pace, and doors, elevators, chairs and the camera answer to them.
import * as THREE from 'three';
import type { World } from '../../../world';
import type { CrawfordPuzzle } from '../data';
import { playCrawford, type CrawfordSound } from '../sound';
import { buildCity, type City } from './city';
import { ease, follow, heading, Reel, Rig, shot, type Ease, type Shot } from '../../../voxel/film';
import type { Place } from '../../../voxel/place';
import { layOver, readShot } from '../../../voxel/screens';
import { Cast, type Person } from './cast';
import { buildPlace } from './place';
import { openStudio } from '../../../people';
import { Table } from './table';
import { Life } from './life';

const F = -0.45, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const DESK = heading([0, 1.55, 0], 0, -6.5, 40, 58);
const DOORS = heading([0.25, 1.6, -0.3], -24, -7, 40, 62);
/** Where everyone goes. Floor height included. */
const PATH = {
  lift: { A: [-5.35, F, -11.5], B: [-6.75, F, -11.5] } as Record<'A' | 'B', [number, number, number]>,
  out: { A: [-5.2, F, -9.75], B: [-6.5, F, -9.75] } as Record<'A' | 'B', [number, number, number]>,
  lounge: [[-3.6, F, -9.85], [-1.0, F, -9.6], [0, F, -8.0]] as [number, number, number][], up: [[0, F, -4.85], [0, 0, -3.95], [0, 0, -1.95]] as [number, number, number][],
  across: [[0.35, 0, -3.8], [0.6, F, -4.95], [2.4, F, -5.25], [5.2, F, -5.6], [6.35, F, -7.8]] as [number, number, number][], doors: [[6.45, F, -10.2], [6.45, F, -12.1]] as [number, number, number][],
};
export interface StageOptions { base: string; calm: boolean; sounds: () => boolean }

export class Stage {
  readonly reel = new Reel(); cast!: Cast; readonly rig: Rig; city!: City; hall!: Place; room!: Place; table!: Table; private life!: Life; private stops: (() => void)[] = []; private t = 0; private look = { yaw: 0, pitch: -14, to: 0, tp: -14 };
  /** Which room the camera is in, and how it is held. */
  mode: 'free' | 'look' | 'above' = 'free';
  /** The tablet's page, laid over its glass every frame. */
  tablet: HTMLElement | null = null;
  constructor(readonly world: World, private o: StageOptions) { this.rig = new Rig(world, this.reel, o.calm); this.rig.view = DESK; }
  private studio = openStudio();
  sound = (n: CrawfordSound) => { if (!this.reel.rushing) playCrawford(n, this.o.sounds()); };

  async load(p: CrawfordPuzzle) {
    const w = this.world, b = this.o.base; this.cast = new Cast(w, p); this.city = await buildCity(w, b); w.add(this.city.group); [this.hall, this.room] = await Promise.all([buildPlace(w, b, 'reception', this.city, this.o.calm), buildPlace(w, b, 'dining', this.city, this.o.calm)]);
    this.table = new Table(w, this.room, p, this.reel, this.sound); this.life = new Life(this); this.cast.onStep = () => this.sound('step'); this.cut(DESK);
    // The people take a moment to make, so everyone is asked for now: first whoever is on screen, then the guests in the order they arrive
    const here = [...this.cast.everyone.values()].map((x) => x.dressed), staff = this.cast.person({ id: `waiter:${p.waiters[0]}`, role: 'waiter' }, this.hall); staff.into(null); for (const [i, g] of p.guests.entries()) { this.cast.person({ id: g.id, role: 'guest', guest: g }, this.hall).into(null); const n = p.waiters[i % p.waiters.length]; if (i < p.waiters.length) this.cast.person({ id: `waiter:${n}`, role: 'waiter' }, this.hall).into(null); }
    await Promise.race([Promise.all(here), new Promise((r) => setTimeout(r, 5000))]);
    // Each room is photographed once for its reflections, with everything in it lit
    for (const r of [this.room, this.hall]) { [this.hall, this.room].forEach((x) => (x === r ? x.enter() : x.leave())); w.step(0); r.shine(); }
    this.stops.push(w.onFrame((t, dt) => this.tick(t, dt)));
  }
  private tick(t: number, dt: number) {
    this.t = t; this.reel.tick(dt); this.life.tick(dt); this.cast.tick(dt); this.hall.tick(t, dt); this.room.tick(t, dt); this.table.tick(dt);
    if (this.mode === 'look') { const l = this.look, k = Math.min(1, dt * 9); l.yaw += (l.to - l.yaw) * k; l.pitch += (l.tp - l.pitch) * k; this.rig.frame(heading([0, 1.7, 2.4], l.yaw, l.pitch, 54, 74), t); }
    else this.rig.frame(this.rig.view, t);
    if (this.tablet) layOver(this.tablet, this.hall.screens.tablet, this.world.camera, this.world.canvas, this.hall.group.visible, 0.007, 0.0034);
  }

  // ————— the camera —————
  cut(s: Shot) { this.rig.cut(s); }
  glide(s: Shot, seconds: number, e?: Ease) { return this.rig.glide(s, seconds, e); }
  private drift(a: Shot, b: Shot, seconds: number) { return this.rig.drift(a, b, seconds); }
  /** Looks straight down at the tablet, close enough to read. */
  get tabletShot(): Shot { return readShot(this.hall.screens.tablet, this.world.camera.aspect); }
  enter(which: 'hall' | 'room') { const [a, b] = which === 'hall' ? [this.hall, this.room] : [this.room, this.hall]; b.leave(); a.enter(); this.world.cut(); }

  // ————— things that move —————
  private slide(lift: 'A' | 'B', k: number) { const x = (this.hall.room.head.lifts as unknown as Record<string, [number, number, number]>)[lift][0], p = this.hall.room.parts; p[`lift${lift}0`].position.x = x - 0.55 - 0.52 * k; p[`lift${lift}1`].position.x = x + 0.52 * k; if (lift === 'A') p.liftA1.scale.x = Math.min(1, (0.92 - 0.52 * k) / 0.55);   // the outer leaf folds up on itself: there isn't room for all of it behind the wall
    if (lift === 'A') this.hall.level({ lift: k }); this.hall.stale = true; }
  private needle(lift: 'A' | 'B', k: number) { const n = (this.hall.room.head.needles as unknown as Record<string, [number, number, number]>)[lift]; this.hall.room.parts[`needle${lift}`].position.x = n[0] - 0.42 + 0.84 * k; this.hall.stale = true; }
  /** The car comes up: the light above the doors slides to the top, then a chime. */
  async callLift(lift: 'A' | 'B', seconds: number, reel = this.reel, quiet = false) { await reel.move(seconds, (k) => this.needle(lift, k), ease.soft); if (!quiet) this.sound('chime'); }
  async liftDoors(lift: 'A' | 'B', open: boolean, reel = this.reel, quiet = false) { if (!quiet) this.sound(open ? 'liftOpen' : 'liftShut'); await reel.move(1.15, (k) => this.slide(lift, open ? k : 1 - k), ease.soft); if (!open) void reel.move(7, (k) => this.needle(lift, 1 - k), ease.soft); }
  private swing(k: number) { const d = this.hall.room.head.doors as unknown as { L: [number, number, number]; R: [number, number, number] }, p = this.hall.room.parts, a = 1.42 * k; p.doorL.rotation.y = a; p.doorR.rotation.y = -a; p.doorR.position.set(d.R[0] - 0.8 * Math.cos(a), d.R[1], d.R[2] - 0.8 * Math.sin(a)); this.hall.level({ door: k }); this.hall.stale = true; }
  async bigDoors(open: boolean) { this.sound(open ? 'doorOpen' : 'doorShut'); await this.reel.move(open ? 1.2 : 1.5, (k) => this.swing(open ? k : 1 - k), ease.soft); }
  private passing = (_k: number, p: Person) => { for (const [x, z] of [[-3.05, -7.3], [3.1, -7.05]]) if (Math.hypot(p.at.x - x, p.at.z - z) < 2.6) this.hall.stir = Math.min(1, this.hall.stir + 0.05); };

  /** Everyone who was already in when the window was opened. */
  restore(p: CrawfordPuzzle, placed: { seat: number }[]) { this.table.empty(); placed.forEach((x, i) => { const g = p.guests[i]; this.cast.person({ id: g.id, role: 'guest', guest: g }, this.room).into(this.room); this.table.seated(x.seat, g); }); this.table.gather(this.cast); }

  // ————— scenes —————
  /** Holds still for a moment, long enough to read a line. Can be skipped like anything else. */
  beat(seconds: number) { return this.reel.play(() => this.reel.wait(seconds)); }
  /** Behind the title: a slow look across the lounge. */
  title() { this.enter('hall'); this.mode = 'free'; void this.drift(shot([2.6, 1.15, -4.3], [-0.6, -0.2, -14], 38, 58), shot([-1.5, 1.2, -4.6], [0.3, -0.2, -14], 38, 58), 70); }
  /** Thirty seconds to take it all in. */
  opening(say: (line: number) => void) {
    return this.reel.play(async () => {
      this.enter('hall'); this.mode = 'free'; say(0);
      await this.drift(shot([1.7, 0.75, -11.2], [-1.0, 1.15, -40], 34, 52), shot([-0.5, 0.95, -10.2], [0.4, 1.15, -40], 34, 52), 7.5); say(1);
      await this.drift(shot([-1.0, 0.1, -9.5], [-3.0, 0.42, -12.4], 32, 44), shot([-1.9, 0.3, -9.3], [-3.15, 0.42, -12.4], 32, 44), 6.5); say(2);
      await this.drift(shot([2.6, 0.9, -7.0], [5.2, 1.0, -10.4], 38, 54), shot([3.3, 1.0, -6.7], [6.2, 1.0, -10.4], 38, 54), 6); say(3);
      this.cut(shot([0, 1.75, -3.4], [0, 0.9, -13], 45, 70)); await this.glide(DESK, 5.5); await this.reel.wait(0.8); await this.glide(this.tabletShot, 2.0); say(4); this.sound('wake'); await this.reel.wait(3.2);
    });
  }
  /** Guest i comes up, steps out and crosses the lounge to the desk. */
  arrive(g: CrawfordPuzzle['guests'][number], i: number, ready: () => void = () => {}) {
    const lift: 'A' | 'B' = 'A', guest = this.cast.person({ id: g.id, role: 'guest', guest: g }, this.hall);
    return this.reel.play(async () => {
      this.enter('hall'); this.mode = 'free'; guest.into(this.hall); guest.put(...PATH.lift[lift], 0).stand(); guest.look(null); const side = i % 3;
      const see = (from: [number, number, number], up: number, fov: number, wide: number) => follow(from, { get at() { return guest.at.clone().setZ(Math.max(guest.at.z, -10.25)); } }, up, fov, wide);   // the camera stays on them, and on the elevator's doorway until they step out
      const near = [see([-1.2, 1.3, -9.35], 1.15, 36, 50), see([-2.0, 0.25, -9.5], 1.1, 40, 56), see([-0.6, 1.6, -9.2], 1.12, 32, 42)][side], after = [see([-1.05, 1.1, -10.0], 1.2, 36, 50), see([-1.2, 0.2, -10.2], 1.1, 40, 54), see([-0.3, 1.45, -9.4], 1.15, 32, 42)][side];
      this.cut(near); ready(); const push = this.glide(after, 5.2, ease.line); await this.callLift(lift, 1.7); await guest.dressed; await this.reel.wait(0.25); const doors = this.liftDoors(lift, true); await this.reel.wait(0.55); const walk = guest.walk(this.reel, [PATH.out[lift], PATH.lounge[0]], { each: this.passing }); await Promise.all([doors, push, walk]); void this.liftDoors(lift, false, this.reel, true);
      // The walk across: the camera keeps pace, low, with the city behind them
      const track = [[see([1.6, 0.35, -5.3], 1.25, 34, 48), see([1.1, 0.4, -4.9], 1.25, 34, 48)], [see([-0.4, 1.25, -4.9], 1.15, 36, 50), see([0.7, 1.2, -4.4], 1.15, 36, 50)], [see([3.4, 1.5, -10.6], 1.15, 34, 48), see([3.0, 1.4, -10.2], 1.15, 34, 48)]][side];
      this.cut(track[0]); await Promise.all([this.glide(track[1], 3.4, ease.io), guest.walk(this.reel, [PATH.lounge[1], PATH.lounge[2]], { each: this.passing })]);
      // Back to where you stand, before they reach you: you never see yourself
      this.cut({ ...DESK, p: DESK.p.clone().add(V(0, 0.02, -0.25)) }); guest.put(0, F, -6.6); guest.look(DESK.p); await Promise.all([this.glide(DESK, 2.6, ease.out), guest.walk(this.reel, PATH.up, { each: this.passing })]); await guest.face(this.reel, 0, 0.3);
    });
  }
  /** They are at the desk and the line is on screen. */
  talking(id: string, on: boolean) { const p = this.cast.everyone.get(id); if (p) p.pose.talk = on ? 1 : 0; }
  /** Puts someone at the desk without the walk: for coming back to a night half done. */
  atDesk(g: CrawfordPuzzle['guests'][number]) { this.enter('hall'); this.mode = 'free'; const p = this.cast.person({ id: g.id, role: 'guest', guest: g }, this.hall); p.into(this.hall); p.put(0, 0, -1.95, 0).stand(); p.look(DESK.p); }
  toDesk(seconds = 1.1) { return this.glide(DESK, seconds); }
  toTablet(seconds = 1.1) { return this.glide(this.tabletShot, seconds); }
  /** Their waiter takes them through the doors; then, in the dining room, a chair moves and a glass is filled. */
  leave(g: CrawfordPuzzle['guests'][number], waiterName: string, seat: number) {
    const guest = this.cast.person({ id: g.id, role: 'guest', guest: g }, this.hall), waiter = this.cast.person({ id: `waiter:${waiterName}`, role: 'waiter' }, this.hall);
    return this.reel.play(async () => {
      waiter.into(this.hall); waiter.put(1.15, 0, -2.6, -0.5); guest.look(null); waiter.look(guest.at.clone().setY(1.55)); await Promise.all([guest.face(this.reel, 2.5, 0.6), this.reel.wait(0.5)]);
      const w = waiter.walk(this.reel, PATH.across.slice(1)), k = (async () => { await this.reel.wait(0.5); await guest.walk(this.reel, PATH.across.slice(0, 4), { each: this.passing }); })(); await this.glide(DOORS, 3.4, ease.io); void w; void k;
      this.cut(shot([4.7, 0.95, -6.0], [6.4, 0.95, -10.6], 40, 52)); waiter.put(6.2, F, -9.4); guest.put(6.1, F, -7.6); const in_ = this.glide(shot([5.1, 0.95, -6.6], [6.45, 0.95, -10.8], 38, 50), 4.0, ease.line); await this.bigDoors(true); void waiter.walk(this.reel, PATH.doors); await guest.walk(this.reel, PATH.doors, { each: this.passing }); await this.bigDoors(false); await in_; waiter.into(null);
      this.enter('room'); const c = this.table.chair(seat), a = c.yaw + (c.x > 0 ? 0.75 : -0.75), eye: [number, number, number] = [c.x + Math.sin(a) * 1.75, 1.42, c.z + Math.cos(a) * 1.75], to: [number, number, number] = [c.x * 0.92, 0.78, c.z * 0.92]; guest.into(this.room);
      this.cut(shot(eye, to, 40, 54)); void this.glide(shot([eye[0] * 0.93, 1.36, eye[2] * 0.93], to, 38, 52), 3.6, ease.line); await this.table.seat(seat, g, guest); await this.reel.wait(0.7);
    }).then(() => { this.enter('hall'); this.cut(DESK); });
  }

  // ————— at the table —————
  lookRound() { this.enter('room'); this.table.showRoof(true); this.mode = 'look'; this.look = { yaw: 0, pitch: -14, to: 0, tp: -14 }; this.world.cut(); }
  fromAbove() { this.enter('room'); this.table.showRoof(false); this.mode = 'above'; this.rig.cut({ ...shot([0, 9.4, -0.05], [0, 0, -0.0501], 41, 58, V(0, 0, -1)), sway: 0 }); }
  turn(dx: number, dy: number) { const l = this.look; l.to = Math.max(-110, Math.min(110, l.to + dx)); l.tp = Math.max(-35, Math.min(15, l.tp + dy)); }
  /** Turns to face a chair, so stepping through them from the keyboard brings each into view. */
  turnTo(seat: number) { const c = this.table.chair(seat), a = -Math.atan2(c.x, 2.4 - c.z) * (180 / Math.PI); if (Math.abs(a - this.look.to) > 24) this.look.to = Math.max(-110, Math.min(110, a)); }
  backToDesk() { this.enter('hall'); this.table.showRoof(true); this.mode = 'free'; this.cut(this.tabletShot); }

  // ————— the photograph —————
  photoShot: Shot = shot([0, 2.1, 3.12], [0, 1.4, -0.3], 38, 80);
  called(p: CrawfordPuzzle) {
    return this.reel.play(async () => { this.enter('hall'); this.mode = 'free'; const w = this.cast.person({ id: `waiter:${p.waiters[0]}`, role: 'waiter' }, this.hall); w.into(this.hall); w.put(2.2, F, -5.2); this.cut(DESK); await this.reel.wait(0.6); await w.walk(this.reel, [[0.8, F, -4.9], [0.1, 0, -3.9], [0, 0, -1.95]]); w.look(DESK.p); });
  }
  throughTheDoors() {
    return this.reel.play(async () => { await this.glide(DOORS, 1.6); this.cut(shot([5.6, 1.1, -7.4], [6.45, 0.95, -11], 42, 54)); const go = this.glide(shot([6.4, 1.1, -9.9], [6.45, 0.95, -13], 46, 58), 2.6, ease.in); await this.bigDoors(true); await go; this.swing(0); this.enter('room'); this.table.showRoof(true); this.cut({ ...this.photoShot, p: this.photoShot.p.clone().add(V(0.5, 0.05, 0.1)) }); this.table.gather(this.cast, this.photoShot.p); await this.glide(this.photoShot, 2.2, ease.out); });
  }
  atPhoto() { this.enter('room'); this.mode = 'free'; this.table.showRoof(true); this.table.gather(this.cast, this.photoShot.p); this.cut(this.photoShot); }
  /** Click. Lights the room from the camera, keeps the picture, and returns it. */
  snap(w = 1080, h = 720): string {
    const u = this.room.room.U; u.uBurst.value = 2.6; this.rig.frame({ ...this.rig.view, sway: 0 }); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); let out = '';
    if (g) this.world.picture(w, h, (src) => { const k = Math.min(src.width / w, src.height / h), sw = w * k, sh = h * k; g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h); out = c.toDataURL('image/jpeg', 0.84); });
    void this.reel.move(0.5, (k) => { u.uBurst.value = 2.6 * (1 - k) ** 2; }, ease.line); this.sound('shutter'); return out;
  }
  /** Lights down. */
  async dim() { await this.reel.move(this.o.calm ? 0 : 2.4, (k) => { this.room.dim = 1 - 0.86 * k; this.city.level.value = 1 - 0.5 * k; }); }
  pick(x: number, y: number): number | null { return this.table.pick(x, y); }
  dispose() { this.reel.close(); this.stops.forEach((f) => f()); this.life?.close(); this.cast?.dispose(); this.studio(); this.table?.dispose(); this.hall?.dispose(); this.room?.dispose(); this.city?.dispose(); }
}
