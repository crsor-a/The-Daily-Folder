// The Crawford as a film set: two rooms, a city, the camera, and every scene of the night. The window (CrawfordView) decides what happens;
// this decides how it looks. Nobody is drawn yet, but everyone walks their real path, so doors, elevators, chairs and the camera already answer to them.
import * as THREE from 'three';
import type { World } from '../../../world';
import type { CrawfordPuzzle } from '../data';
import { playCrawford, type CrawfordSound } from '../sound';
import { buildCity, type City } from './city';
import { Cast, type Person } from './cast';
import { buildPlace, type Place } from './place';
import { ease, Reel, type Ease } from './reel';
import { Table } from './table';
import { Life } from './life';

export interface Shot { p: THREE.Vector3; q: THREE.Quaternion; fov: number; /** Never narrower than this from side to side, in degrees. */ wide: number; /** How much the camera breathes: 1, or 0 to hold still over something being read. */ sway?: number }
const F = -0.45, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), R = Math.PI / 180;
export function shot(from: [number, number, number], to: [number, number, number], fov = 42, wide = 0, up = UP): Shot { const p = V(...from), m = new THREE.Matrix4().lookAt(p, V(...to), up); return { p, q: new THREE.Quaternion().setFromRotationMatrix(m), fov, wide }; }
const heading = (p: [number, number, number], yaw: number, pitch: number, fov: number, wide = 0): Shot => ({ p: V(...p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * R, yaw * R, 0, 'YXZ')), fov, wide });

export const DESK = heading([0, 1.55, 0], 0, -8, 45, 70);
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
  readonly reel = new Reel(); readonly cast: Cast; city!: City; hall!: Place; room!: Place; table!: Table; private life!: Life; private stops: (() => void)[] = []; private t = 0; private view: Shot = DESK; private look = { yaw: 0, pitch: -14, to: 0, tp: -14 };
  /** Which room the camera is in, and how it is held. */
  mode: 'free' | 'look' | 'above' = 'free';
  /** The tablet's page, laid over its glass every frame. */
  tablet: HTMLElement | null = null;
  constructor(readonly world: World, private o: StageOptions) { this.cast = new Cast(world); }
  sound = (n: CrawfordSound) => { if (!this.reel.rushing) playCrawford(n, this.o.sounds()); };

  async load(p: CrawfordPuzzle) {
    const w = this.world, b = this.o.base; this.city = await buildCity(w, b); w.add(this.city.group); [this.hall, this.room] = await Promise.all([buildPlace(w, b, 'reception', this.city), buildPlace(w, b, 'dining', this.city)]);
    this.table = new Table(w, this.room, p, this.reel, this.sound); this.life = new Life(this); this.cast.onStep = () => this.sound('step'); this.cut(DESK);
    // Each room is photographed once for its reflections, with everything in it lit
    for (const r of [this.room, this.hall]) { [this.hall, this.room].forEach((x) => (x === r ? x.enter() : x.leave())); w.step(0); r.shine(); }
    this.stops.push(w.onFrame((t, dt) => this.tick(t, dt)));
  }
  private tick(t: number, dt: number) {
    this.t = t; this.reel.tick(dt); this.life.tick(dt); this.cast.tick(dt); this.hall.tick(t, this.o.calm, dt); this.room.tick(t, this.o.calm, dt); this.table.tick(dt);
    if (this.mode === 'look') { const l = this.look, k = Math.min(1, dt * 9); l.yaw += (l.to - l.yaw) * k; l.pitch += (l.tp - l.pitch) * k; this.frame(heading([0, 1.7, 2.4], l.yaw, l.pitch, 54, 74)); }
    else this.frame(this.view);
    this.lay();
  }

  // ————— the camera —————
  private frame(s: Shot) {
    const c = this.world.camera, k = this.o.calm ? 0 : (s.sway ?? 1) * 0.0022; c.position.copy(s.p); c.quaternion.copy(s.q); if (k) { c.position.x += Math.sin(this.t * 0.47) * k; c.position.y += Math.sin(this.t * 0.61 + 2) * k; }
    const fov = Math.max(s.fov, s.wide ? (2 * Math.atan(Math.tan((s.wide * R) / 2) / c.aspect)) / R : 0); if (Math.abs(c.fov - fov) > 1e-4) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  private take = 0;   // a new shot always wins over a move still running from the last one
  cut(s: Shot) { this.take++; this.view = s; this.world.cut(); this.frame(s); }
  /** Glides from wherever the camera is. */
  async glide(s: Shot, seconds: number, e: Ease = ease.soft) { const a = this.view, mine = ++this.take, b: Required<Shot> = { p: V(0, 0, 0), q: new THREE.Quaternion(), fov: 0, wide: 0, sway: 1 }; await this.reel.move(this.o.calm ? Math.min(seconds, 0.4) : seconds, (k) => { if (mine !== this.take) return; b.p.lerpVectors(a.p, s.p, k); b.q.slerpQuaternions(a.q, s.q, k); b.fov = a.fov + (s.fov - a.fov) * k; b.wide = a.wide + (s.wide - a.wide) * k; b.sway = (a.sway ?? 1) + ((s.sway ?? 1) - (a.sway ?? 1)) * k; this.view = k >= 1 ? s : { ...b, p: b.p.clone(), q: b.q.clone() }; }, e); }
  private drift(a: Shot, b: Shot, seconds: number) { this.cut(a); return this.glide(b, this.o.calm ? 0 : seconds, ease.line).then(() => (this.o.calm ? this.reel.wait(seconds * 0.7) : undefined)); }
  /** Looks straight down at the tablet, close enough to read. */
  get tabletShot(): Shot { const T = this.hall.room.head.tablet as unknown as { at: [number, number, number]; tilt: number; size: [number, number] }, a = T.tilt * R, n = V(0, Math.cos(a), Math.sin(a)), c = V(...T.at), asp = this.world.camera.aspect, need = Math.max(T.size[1] / 0.9, T.size[0] / 0.94 / asp), d = need / 2 / Math.tan(20 * R); return { ...shot(c.clone().addScaledVector(n, d).toArray(), T.at, 40, 0, V(0, Math.sin(a), -Math.cos(a))), sway: 0 }; }
  /** Lays the tablet's page exactly over its screen, whatever the camera is doing. */
  private lay() {
    const el = this.tablet; if (!el) return; const show = this.hall.group.visible; el.style.visibility = show ? 'visible' : 'hidden'; if (!show) return;
    const T = this.hall.room.head.tablet as unknown as { at: [number, number, number]; tilt: number; size: [number, number] }, a = T.tilt * R, W = el.offsetWidth, H = el.offsetHeight, cw = this.world.canvas.clientWidth, ch = this.world.canvas.clientHeight, x = T.size[0] / 2 - 0.007, y = T.size[1] / 2 - 0.007, up = V(0, Math.sin(a), -Math.cos(a)), n = V(0, Math.cos(a), Math.sin(a)); if (!W || !cw) return; const pts: [number, number][] = [];
    for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const p = V(...T.at).add(V(u * x, 0, 0)).addScaledVector(up, v * y).addScaledVector(n, 0.0034).project(this.world.camera); if (p.z > 1) { el.style.visibility = 'hidden'; return; } pts.push([(p.x * 0.5 + 0.5) * cw, (0.5 - p.y * 0.5) * ch]); }
    // The flat-to-perspective transform that takes the page's corners to those four points
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = pts, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, h = (dx1 * dy3 - dx3 * dy1) / det;
    const m = [(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + h * x3) / H, (y3 - y0 + h * y3) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1]; el.style.transform = `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
  }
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
  restore(p: CrawfordPuzzle, placed: { seat: number }[]) { this.table.empty(); placed.forEach((x, i) => { const g = p.guests[i]; this.cast.person({ id: g.id, role: 'guest', guest: g }, this.room).into(this.room); this.table.seated(x.seat, g); }); this.table.gather(this.cast, false); }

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
      const near = [shot([-2.3, 0.75, -9.0], [-5.5, 0.72, -10.7], 36, 50), shot([-3.5, 0.0, -9.45], [-5.45, 0.55, -11.1], 40, 54), shot([-1.6, 1.5, -8.6], [-5.6, 0.6, -10.6], 34, 48)][side], after = [shot([-2.1, 0.8, -8.8], [-5.0, 0.72, -10.5], 36, 50), shot([-3.2, 0.05, -9.35], [-5.2, 0.55, -10.9], 40, 54), shot([-1.5, 1.35, -8.4], [-5.1, 0.62, -10.4], 34, 48)][side];
      this.cut(near); ready(); const push = this.glide(after, 5.2, ease.line); await this.callLift(lift, 1.7); await this.reel.wait(0.25); const doors = this.liftDoors(lift, true); await this.reel.wait(0.55); const walk = guest.walk(this.reel, [PATH.out[lift], PATH.lounge[0]], { each: this.passing }); await Promise.all([doors, push, walk]); void this.liftDoors(lift, false, this.reel, true);
      // The walk across: the camera keeps pace, low, with the city behind them
      const track = [[shot([1.6, 0.35, -5.3], [-2.6, 0.95, -10.2], 36, 54), shot([1.1, 0.4, -4.9], [0.1, 0.95, -9], 36, 54)], [shot([-0.4, 1.25, -4.9], [-3.2, 0.9, -10], 40, 58), shot([0.7, 1.2, -4.4], [0, 0.95, -9], 40, 58)], [shot([3.4, 1.9, -10.6], [-2.8, 0.7, -9.2], 36, 54), shot([3.0, 1.7, -10.2], [0, 0.75, -7.2], 36, 54)]][side];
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
  fromAbove() { this.enter('room'); this.table.showRoof(false); this.mode = 'above'; this.take++; this.view = { ...shot([0, 9.4, -0.05], [0, 0, -0.0501], 41, 58, V(0, 0, -1)), sway: 0 }; this.world.cut(); }
  turn(dx: number, dy: number) { const l = this.look; l.to = Math.max(-110, Math.min(110, l.to + dx)); l.tp = Math.max(-35, Math.min(15, l.tp + dy)); }
  /** Turns to face a chair, so stepping through them from the keyboard brings each into view. */
  turnTo(seat: number) { const c = this.table.chair(seat), a = -Math.atan2(c.x, 2.4 - c.z) / R; if (Math.abs(a - this.look.to) > 24) this.look.to = Math.max(-110, Math.min(110, a)); }
  backToDesk() { this.enter('hall'); this.table.showRoof(true); this.mode = 'free'; this.cut(this.tabletShot); }

  // ————— the photograph —————
  photoShot: Shot = shot([0, 1.62, 3.0], [0, 0.98, -0.6], 38, 58);
  called(p: CrawfordPuzzle) {
    return this.reel.play(async () => { this.enter('hall'); this.mode = 'free'; const w = this.cast.person({ id: `waiter:${p.waiters[0]}`, role: 'waiter' }, this.hall); w.into(this.hall); w.put(2.2, F, -5.2); this.cut(DESK); await this.reel.wait(0.6); await w.walk(this.reel, [[0.8, F, -4.9], [0.1, 0, -3.9], [0, 0, -1.95]]); w.look(DESK.p); });
  }
  throughTheDoors() {
    return this.reel.play(async () => { await this.glide(DOORS, 1.6); this.cut(shot([5.6, 1.1, -7.4], [6.45, 0.95, -11], 42, 54)); const go = this.glide(shot([6.4, 1.1, -9.9], [6.45, 0.95, -13], 46, 58), 2.6, ease.in); await this.bigDoors(true); await go; this.swing(0); this.enter('room'); this.table.showRoof(true); this.cut({ ...this.photoShot, p: this.photoShot.p.clone().add(V(0.5, 0.05, 0.1)) }); this.table.gather(this.cast); await this.glide(this.photoShot, 2.2, ease.out); });
  }
  atPhoto() { this.enter('room'); this.mode = 'free'; this.table.showRoof(true); this.table.gather(this.cast); this.cut(this.photoShot); }
  /** Click. Lights the room from the camera, keeps the picture, and returns it. */
  snap(w = 1080, h = 720): string {
    const u = this.room.room.U; u.uBurst.value = 2.6; this.frame({ ...this.view, sway: 0 }); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); let out = '';
    if (g) this.world.picture(w, h, (src) => { const k = Math.min(src.width / w, src.height / h), sw = w * k, sh = h * k; g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h); out = c.toDataURL('image/jpeg', 0.84); });
    void this.reel.move(0.5, (k) => { u.uBurst.value = 2.6 * (1 - k) ** 2; }, ease.line); this.sound('shutter'); return out;
  }
  /** Lights down. */
  async dim() { const u = this.room.room.U, k0 = u.uRoomK.value; await this.reel.move(this.o.calm ? 0 : 2.4, (k) => { u.uRoomK.value = k0 * (1 - 0.86 * k); this.city.level.value = 1 - 0.5 * k; }); }
  pick(x: number, y: number): number | null { return this.table.pick(x, y); }
  dispose() { this.reel.close(); this.stops.forEach((f) => f()); this.life?.close(); this.cast.dispose(); this.table?.dispose(); this.hall?.dispose(); this.room?.dispose(); this.city?.dispose(); }
}
