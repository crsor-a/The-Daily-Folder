// The film set: seven places, one camera, everybody in the case, the folder and the clock on the wall. Scenes (office.ts, interviews.ts, court.ts, street.ts) are
// plain async functions that ask this for things. It knows how to show a place and point a camera; it doesn't know the story.
import * as THREE from 'three';
import { embody, Laid, openStudio, type Person as Look, type Thing } from '../../../people';
import { ease, heading, placed, Reel, Rig, type Ease, type Shot } from '../../../voxel/film';
import type { Screen } from '../../../voxel/load';
import { loadLoose, type Loose } from '../../../voxel/loose';
import { loadPlace, type Place } from '../../../voxel/place';
import { buildBeams, type Beams } from '../../../voxel/beams';
import { layOver, readShot } from '../../../voxel/screens';
import { Cast, type Person } from '../../../voxel/walkers';
import type { World } from '../../../world';
import type { GavelCase } from '../data';
import type { Breath } from '../director';
import { dress, dressRegular } from '../dress';
import { Eye, type P3 } from './eye';
import own from './materials.json';
import { outlook } from './show';
import { Sound } from './sound';

export type Where = 'street' | 'office' | 'glass' | 'wing' | 'cell' | 'hall' | 'court';
export type Who = { id: string }; export type Walker = Person<Who>;
/** Where somebody stands or sits: x, y, z, and which way they face in degrees. */
export type Mark = [number, number, number, number];
export interface SetOptions { c: GavelCase; base: string; calm: boolean; sounds: () => boolean; page: () => HTMLElement | null; dark: (on: boolean) => void; place: (where: string, when: string) => void }
export const RAD = Math.PI / 180, turn = (m: Mark) => m[3] * RAD, at = (m: Mark | P3): P3 => [m[0], m[1], m[2]];
/** How far the reading camera leans back from straight above the folder, in degrees: enough to feel like a desk, not enough to make a line hard to read. */
const LEAN = 9;
/** How thick the air is where the sun comes in. */
const HAZE: Partial<Record<Where, number>> = { office: 0.9, hall: 1.1, court: 0.65, glass: 0.45 };
/** How much brighter the picture is taken under a grey sky, in stops: there are faces to see. A storm gets half as much again. */
const GREY: Partial<Record<Where, number>> = { street: 0.3, office: 0.45, hall: 0.3, court: 0.45 };
const part = (a: number, b: number, x: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

export class FilmSet {
  readonly reel = new Reel(); /** Everything that carries on whether or not a scene is skipped: people in the street, cars. */ readonly life = new Reel(); readonly rig: Rig; readonly eye: Eye; readonly cast: Cast<Who>; readonly sound: Sound; readonly looks: Map<string, Look>;
  /** Where the camera is. */ here: Place | null = null; where: Where | null = null; day = 0; hour = 8.67; last: Shot = heading([0, 1.6, 0], 0, 0, 45);
  folder: Loose | null = null; shut: Loose | null = null; /** Whether the folder's words are on it. */ reading = false;
  private asked = new Map<Where, Promise<Place | null>>(); private places = new Map<Where, Place>(); private view: 'rig' | 'eye' | ((dt: number) => Shot) = 'rig'; private stops: (() => void)[] = []; private each = new Set<(dt: number, t: number) => void>(); private loose = new Set<Loose>(); private laid: Laid[] = []; private gone = false; private paper: Screen | null = null; private studio = openStudio(); private dimmed = false;

  constructor(readonly world: World, readonly o: SetOptions) {
    this.rig = new Rig(world, this.reel, o.calm); this.eye = new Eye(this.reel, o.calm); this.sound = new Sound(o.sounds); this.looks = dress(o.c); for (const id of ['teddy', 'mags', 'moreau']) if (!this.looks.has(id)) this.looks.set(id, dressRegular(id));
    this.cast = new Cast<Who>(world, (who, _w, place) => embody(this.looks.get(who.id)!, place)); this.cast.lively = true; this.cast.onStep = (p) => { if (!this.reel.rushing) this.sound.step(this.ground, Math.max(0.05, 1 - this.last.p.distanceTo(p) / 14)); }; this.eye.onStep = (hard) => this.sound.step(this.ground, hard * 0.8);
    world.thunder = 0.5; this.stops.push(world.onFrame((t, dt) => this.tick(t, dt)));
  }
  private get ground(): 'stone' | 'wood' | 'hard' { return this.where === 'office' || this.where === 'court' ? 'wood' : this.where === 'wing' || this.where === 'cell' ? 'hard' : 'stone'; }
  get calm() { return this.o.calm; }

  private air = new Map<Where, Beams>();
  // ————— places —————
  /** Fetches a place, once. Ask early. A place that can't be had is null, and its scenes are left out: a missing room must never stop a case. */
  want(name: Where): Promise<Place | null> {
    let p = this.asked.get(name); if (!p) { p = loadPlace(this.world, { base: this.o.base, own, name, outside: outlook(this.world, name), calm: this.o.calm, split: true }).then((x) => { if (this.gone || this.asked.get(name) !== p) { x.group.removeFromParent(); x.dispose(); return null; } this.places.set(name, x); const thick = HAZE[name]; if (thick) this.air.set(name, buildBeams(this.world, x, { strength: thick, calm: this.o.calm })); return x; }, (e) => { if (!this.gone) console.error(`Gavel: no ${name}`, e); return null; }); this.asked.set(name, p); } return p;
  }
  /** Done with a place: everything it took is given back. One still on its way is let go when it lands; asked for again, it's fetched again. */
  drop(...names: Where[]) { for (const n of names) { const p = this.places.get(n); if (p && p === this.here) continue; this.asked.delete(n); if (!p) continue; this.air.get(n)?.dispose(); this.air.delete(n); for (const w of this.cast.everyone.values()) if (w.place === p) w.into(null); this.laid = this.laid.filter((l) => { if (l.object.parent !== p.group) return true; l.dispose(); return false; }); if (this.folder?.group.parent === p.group) this.folder.into(null); if (this.shut?.group.parent === p.group) this.shut.into(null); this.places.delete(n); p.group.removeFromParent(); p.dispose(); } }
  async props() { const get = (name: string) => loadLoose(this.world, { base: this.o.base, name, own, where: 'sunny' }).then((l) => { if (this.gone) { l.dispose(); return null; } this.loose.add(l); return l; }, (e) => { console.error(`Gavel: no ${name}`, e); return null; }); [this.folder, this.shut] = await Promise.all([get('folder'), get('shut')]); return get; }
  /**
   * Cuts to a place through the dark. `ready` puts the camera and the people where they start; nobody sees it happen. False if the place can't be had.
   * fast: straight there, for a cut the eye expects. until: something this scene is nothing without, waited for in the dark for up to half a minute.
   */
  async cutTo(name: Where, day: number, hour: number, ready: (p: Place) => void, fast = false, until?: () => Promise<unknown>): Promise<boolean> {
    if (!fast) await this.black(true); const p = await this.want(name); if (!p || this.gone) { await this.black(false); return false; }
    this.reading = false; for (const w of this.cast.everyone.values()) w.into(null); if (this.here !== p) { this.here?.leave(); this.here = p; this.where = name; p.enter(); } this.hour = hour; this.day = day; this.world.exposure = 0; this.world.at(day, hour); this.view = 'rig'; ready(p);
    // People turn up a moment late the first time. Give them a breath in the dark, but never hold the film up for them
    const wait = [...this.cast.everyone.values()].filter((w) => w.shown && !w.body).map((w) => w.dressed); if (wait.length && !this.reel.rushing) await Promise.race([Promise.all(wait), new Promise((f) => setTimeout(f, until ? 30000 : 4000))]); if (until) await Promise.race([until().catch(() => {}), new Promise((f) => setTimeout(f, 30000))]); if (this.gone) return false;
    this.world.cut(); this.world.step(0); this.world.exposure += this.grey(name); p.snap(); this.world.step(0); p.shine(); this.world.cut(); if (!fast) { this.world.step(0); await this.drawn(); if (this.gone) return false; } this.sound.room(name); if (!fast) await this.black(false); return true;
  }
  /** Resolves when the graphics card has finished everything it was given, so a slow first picture is waited for in the dark. Never longer than three seconds. */
  private async drawn() {
    if (this.reel.rushing) return; const c = this.world.gl.getContext() as WebGL2RenderingContext, f = c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0), end = performance.now() + 3000; if (!f) return; c.flush();
    while (!this.gone && !c.isContextLost() && performance.now() < end) { const s = c.clientWaitSync(f, 0, 0); if (s !== c.TIMEOUT_EXPIRED) break; await new Promise((r) => setTimeout(r, 8)); } c.deleteSync(f);
  }
  /** Extra brightness for a grey sky. Snow lights a street by itself, and so do lamps at night, unless the scene has asked for faces to be seen. */
  private grey(name: Where) { const w = this.world, c = w.now.conditions; return (GREY[name] ?? 0) * part(0.6, 0.95, c.cover) * (1 + 0.5 * part(0.8, 3, c.deep * c.thick)) * (name === 'street' ? (1 - c.settled) * (w.exposure > 0 ? 1.4 : 1 - w.evening) : 1); }
  /** Fades to black, or back. */
  async black(on: boolean) { if (on === this.dimmed) return; this.dimmed = on; this.o.dark(on); if (on && !this.reel.rushing) await new Promise((f) => setTimeout(f, this.calm ? 80 : 270)); }
  /** Says where and when, at the foot of the picture. */
  title(where: string, when: string) { if (!this.reel.rushing) this.o.place(where, when); }
  mark(name: string): Mark { const m = this.here?.room.head.marks as unknown as Record<string, Mark> | undefined; return m?.[name] ?? [0, 0, -3, 0]; }
  marks(of?: Where): Record<string, Mark> { return ((of ? this.places.get(of) : this.here)?.room.head.marks ?? {}) as unknown as Record<string, Mark>; }
  extra<T>(name: string): T | undefined { return (this.here?.room.head as unknown as Record<string, T>)?.[name]; }
  shot(name: string): Shot { const s = this.here?.shots[name]; return s ? placed(s) : this.last; }
  /** Swings a door: how far open, in degrees. */
  swing(part: string, deg: number, seconds: number, e: Ease = ease.out) { const g = this.here?.parts[part], p = this.here; if (!g || !p) return Promise.resolve(); const a = g.rotation.y, b = deg * RAD; return this.reel.move(seconds, (k) => { g.rotation.y = a + (b - a) * k; p.stale = true; }, e); }

  // ————— the camera —————
  cut(s: string | Shot) { this.view = 'rig'; this.rig.cut(typeof s === 'string' ? this.shot(s) : s); }
  glide(s: string | Shot, seconds: number, e?: Ease) { if (this.view !== 'rig') { this.rig.view = this.last; this.view = 'rig'; } return this.rig.glide(typeof s === 'string' ? this.shot(s) : s, seconds, e); }
  drift(a: string | Shot, b: string | Shot, seconds: number) { this.view = 'rig'; return this.rig.drift(typeof a === 'string' ? this.shot(a) : a, typeof b === 'string' ? this.shot(b) : b, seconds); }
  /** From here on, you see through the judge's own eyes. Carries on from wherever the camera was. */
  see() { if (this.view !== 'eye') { this.eye.from(this.last); this.view = 'eye'; } return this.eye; }
  /** Sits you somewhere at once, looking at something. */
  sit(s: string | Shot) { const x = typeof s === 'string' ? this.shot(s) : s; this.eye.from(x); this.view = 'eye'; return this.eye; }
  /** A camera worked out every frame. */
  watch(f: (dt: number) => Shot) { this.view = f; }

  // ————— the folder —————
  /** Puts the open folder somewhere: the middle of its back. */
  lay(x: number, y: number, z: number, open = true) { const [a, b] = open ? [this.folder, this.shut] : [this.shut, this.folder]; b?.into(null); if (!a || !this.here) return; a.into(this.here).put(x, y, z); const h = a.room.head as unknown as { lies: number; page?: [number, number] }; if (open) this.paper = { at: [x, y + h.lies, z], turn: 0, tilt: 0, size: h.page ?? [0.78, 0.4826] } as unknown as Screen; }
  private pageShot(): Shot { const s = this.paper!, w = readShot(s, this.world.camera.aspect, 40, [0.96, 0.93]), a = this.calm ? 0 : LEAN * RAD, d = w.p.y - s.at[1], c = new THREE.Vector3(...(s.at as P3)), p = c.clone().add(new THREE.Vector3(0, Math.cos(a), Math.sin(a)).multiplyScalar(d * (1 + a * 0.12))); return { p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, c, new THREE.Vector3(0, 0, -1))), fov: 40, wide: 0, sway: 0 }; }
  /** Leans over the folder until it can be read, and holds still there. */
  async read(seconds = 1.1) { if (!this.paper) return; if (seconds > 0) { this.reading = seconds < 1.6; await this.glide(this.pageShot(), seconds); } this.reading = true; this.view = () => this.pageShot(); }
  get atPage() { return this.reading && typeof this.view === 'function'; }

  // ————— people —————
  /** Somebody in the case, standing on a mark in the place you're in. */
  person(id: string, m?: Mark | string, sits = false): Walker | null {
    if (!this.looks.has(id) || !this.here) return null; const p = this.cast.person({ id }, this.here); p.into(this.here); if (m) { const k = typeof m === 'string' ? this.mark(m) : m; p.put(k[0], k[1], k[2], turn(k)); } if (sits) p.sit(); else p.stand(); return p;
  }
  /** Makes somebody before they're needed. */
  early(...ids: string[]) { for (const id of ids) if (this.looks.has(id) && !this.cast.everyone.has(id)) { const p = this.here ?? [...this.places.values()][0]; if (p) this.cast.person({ id }, p).into(null); } }
  /** The middle of somebody's face, wherever they are. */
  face(p: Walker, up = 0): THREE.Vector3 { const h = p.body?.where?.('head'); return h ? h.setY(h.y + 0.06 + up) : new THREE.Vector3(p.at.x, p.at.y + (p.pose.gait === 'sit' ? 1.2 : 1.6) + up, p.at.z); }
  /** They look at you. */
  meetEyes(p: Walker) { p.look(this.last.p.clone()); }
  /** Somebody lets go of what they're holding over a table, and it stays there. */
  async give(p: Walker, thing: Thing, to: P3, yaw = 0) { p.hold(thing); const place = this.here!; await p.do(this.reel, 'hand-over', { moment: (held) => { p.hold(null); if (!held) return; const l = new Laid(thing, place, held); this.laid.push(l); void l.fall(this.reel, to, yaw).then(() => undefined); window.setTimeout(() => this.sound.play('drop'), 180); } }); }
  /** One breath of a line: their mouth, face and hands. */
  speak(b: Breath | null) {
    for (const w of this.cast.everyone.values()) if (w.pose.talk && w.who.id !== b?.who) w.pose.talk = 0; if (!b) return null; const p = this.cast.everyone.get(b.who); if (!p || !p.shown) return null; p.pose.talk = 1; if (b.feel) p.feel(b.feel, 0.8); if (b.act) void p.do(this.reel, b.act); return p;
  }

  // ————— every frame —————
  every(f: (dt: number, t: number) => void) { this.each.add(f); return () => { this.each.delete(f); }; }
  add(l: Loose) { this.loose.add(l); return l; }
  private tick(t: number, dt: number) {
    if (this.gone || !this.here) return; this.reel.tick(dt); this.life.tick(dt); this.each.forEach((f) => f(dt, t)); this.cast.tick(dt); this.loose.forEach((l) => l.tick()); this.here.tick(t, dt); if (this.where) this.air.get(this.where)?.tick(t);
    const s = this.view === 'rig' ? this.rig.view : this.view === 'eye' ? this.eye.tick(dt, this.world.camera.aspect) : this.view(dt); if (this.view !== 'rig') this.rig.view = s; this.last = s; this.rig.frame(s, t);
    const el = this.o.page(); if (el && this.paper) layOver(el, this.paper, this.world.camera, this.world.canvas, this.reading, 0, 0.0004);
    if (this.here.dirty) { const p = this.here; p.dirty = false; queueMicrotask(() => { if (!this.gone && p === this.here) p.shine(256, 1); }); }
  }
  /** Runs a scene. Whatever goes wrong inside one, the case goes on. */
  async play(scene: () => Promise<unknown>) { try { await this.reel.play(async () => { await scene(); }); } catch (e) { console.error('Gavel: a scene was cut short', e); } if (!this.gone) await this.black(false); }
  /** Something to let go of when the game closes. */
  onEnd(f: () => void) { this.stops.push(f); }
  dispose() { this.gone = true; this.stops.forEach((f) => f()); this.reel.close(); this.life.close(); this.sound.dispose(); this.cast.dispose(); this.laid.forEach((l) => l.dispose()); this.loose.forEach((l) => l.dispose()); this.air.forEach((a) => a.dispose()); this.places.forEach((p) => p.dispose()); this.studio(); }
}
