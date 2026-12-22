// What every Graphical game's scene has in common: its places, one camera, a film reel, and pages laid on screens, all ticked in the right order.
// A game makes one of these and writes its scenes as plain async functions. Crawford's stage.ts is the longest example; tools/voxel/new.py writes a short one.
//
//   const studio = await new Studio(world, { base: `${import.meta.env.BASE_URL}mygame/`, places: ['kitchen', 'street'], calm: calm() }).load();
//   await studio.reel.play(async () => { studio.cut('wide'); await studio.glide('table', 4); await studio.reel.wait(1); });
//   studio.enter('street', 'door');
import type { World } from '../world';
import { placed, Reel, Rig, type Ease, type Shot } from './film';
import { loadPlace, type Place, type PlaceOptions } from './place';
import { layOver, readShot } from './screens';

export interface StudioOptions extends Omit<PlaceOptions, 'name'> { /** The files made by the game's room scripts. The first is where it opens. */ places: string[] }
interface Page { el: HTMLElement; screen: string; place: Place; inset: number; lift: number }

export class Studio {
  readonly reel = new Reel(); readonly rig: Rig; readonly places: Record<string, Place> = {};
  /** The place the camera is in. */
  here!: Place;
  private pages: Page[] = []; private each = new Set<(t: number, dt: number) => void>(); private stop: () => void = () => {}; private gone = false;
  constructor(readonly world: World, readonly o: StudioOptions) { this.rig = new Rig(world, this.reel, !!o.calm); }

  async load(): Promise<this> {
    const { places, ...rest } = this.o, got = await Promise.all(places.map((name) => loadPlace(this.world, { ...rest, name }))); if (this.gone) { got.forEach((p) => p.dispose()); return this; }
    places.forEach((n, i) => { this.places[n] = got[i]; });
    for (const p of [...got].reverse()) { this.show(p); this.world.step(0); p.shine(); }   // each is photographed once, lit, for its own reflections; the first ends up on screen
    this.stop = this.world.onFrame((t, dt) => this.tick(t, dt)); const first = Object.keys(this.here.shots)[0]; if (first) this.cut(first); return this;
  }
  private show(p: Place) { for (const q of Object.values(this.places)) if (q !== p) q.leave(); this.here = p; p.enter(); }
  private tick(t: number, dt: number) {
    this.reel.tick(dt); this.each.forEach((f) => f(t, dt)); this.here.tick(t, dt); this.rig.frame(this.rig.view, t);
    for (const g of this.pages) layOver(g.el, g.place.screens[g.screen], this.world.camera, this.world.canvas, g.place === this.here, g.inset, g.lift);
    if (this.here.dirty) { const p = this.here; p.dirty = false; queueMicrotask(() => { if (!this.gone && p === this.here) p.shine(); }); }   // the light moved on, so the reflections are taken again
  }
  /** Runs something every frame, before the picture is drawn: walkers, loose things, anything of the game's own. Returns a function that stops it. */
  every(f: (t: number, dt: number) => void) { this.each.add(f); return () => { this.each.delete(f); }; }
  /** A camera by the name it has in the room's script, or one of your own. */
  shot(s: string | Shot): Shot { if (typeof s !== 'string') return s; const p = this.here.shots[s]; if (!p) throw new Error(`no camera called "${s}" in this place. There are: ${Object.keys(this.here.shots).join(', ')}`); return placed(p); }
  cut(s: string | Shot) { this.rig.cut(this.shot(s)); }
  glide(s: string | Shot, seconds: number, e?: Ease) { return this.rig.glide(this.shot(s), seconds, e); }
  drift(a: string | Shot, b: string | Shot, seconds: number) { return this.rig.drift(this.shot(a), this.shot(b), seconds); }
  /** Goes to another place, looking from one of its cameras. */
  enter(name: string, s?: string | Shot) { this.show(this.places[name]); this.cut(s ?? Object.keys(this.here.shots)[0]); }
  /** Lays an element on a screen for as long as the studio lives. Give it a fixed size in CSS. Returns a function that takes it off. */
  lay(el: HTMLElement, screen: string, place = this.here, inset = 0, lift = 0.001) { const g: Page = { el, screen, place, inset, lift }; if (!place.screens[screen]) throw new Error(`no screen called "${screen}"`); this.pages.push(g); return () => { this.pages = this.pages.filter((x) => x !== g); }; }
  /** A camera square on to a screen, close enough to read. */
  read(screen: string): Shot { return readShot(this.here.screens[screen], this.world.camera.aspect); }
  dispose() { this.gone = true; this.stop(); this.reel.close(); Object.values(this.places).forEach((p) => p.dispose()); }
}
