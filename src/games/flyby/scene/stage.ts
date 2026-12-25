// The director at the lake: what FlybyView asks for, one call to a scene. The scenes are in opening.ts and ending.ts; what they're made with is in set.ts.
import type { World } from '../../../world';
import type { Banner } from '../data';
import type { Director, Note } from '../director';
import { hourFor, hourOf, MIDNIGHT } from '../when';
import { ending } from './ending';
import { Lids } from './lids';
import { opening } from './opening';
import type { BannerJob } from './planes';
import { FAR, LakeSet, type SetOptions } from './set';

export class Stage implements Director {
  readonly s: LakeSet; private lids: Lids; private scene = 0; private n = 0; private coming: ((seen: boolean) => void) | null = null; private stop: () => void; private to: number;
  constructor(readonly world: World, readonly o: SetOptions) {
    const s = this.s = new LakeSet(world, o); this.lids = new Lids(world.canvas.parentElement!); this.to = hourOf(o.day, 0);
    this.stop = s.every((dt) => { const t = s.towed; if (t && t.age >= 0 && this.coming) { const f = this.coming; this.coming = null; f(true); } if (this.creeping && Math.abs(this.to - s.hour) > 1e-5) s.time(s.hour + Math.sign(this.to - s.hour) * Math.min(Math.abs(this.to - s.hour), dt * 0.012)); });
  }
  private creeping = false;
  /** Only what the title needs. People, rods, the car and the aeroplanes arrive while the player is reading it. */
  async load() { await this.s.first; }
  /** One scene at a time. A new one finishes whatever was playing. */
  private async play(f: () => Promise<void>) { const me = ++this.scene, s = this.s; s.reel.skip(); await Promise.resolve(); this.creeping = false; await s.ready; if (me !== this.scene || s.gone) return new Promise<void>(() => {}); await s.reel.play(f); if (me !== this.scene || s.gone) return new Promise<void>(() => {}); }
  skip() { this.s.reel.skip(); }

  title(n: number) { const s = this.s; this.n = n; s.time(hourFor(this.o.day, n)); s.still(FAR.from, FAR.to, FAR.fov); }
  opening() { const s = this.s; return this.play(async () => { s.time(hourOf(this.o.day, 0)); await opening(s, this.lids); if (s.reel.rushing) { this.lids.clear(); s.empty(); s.settle(); } this.creeping = true; }); }
  dock(n: number) { const s = this.s; this.n = n; void s.ready.then(() => { if (s.gone || n !== this.n) return; s.shoo(true); this.lids.clear(); this.to = hourFor(this.o.day, n); s.time(this.to); s.settle(); this.creeping = true; }); }
  async fly(n: number, b: Banner): Promise<boolean> {
    const s = this.s, me = ++this.scene; this.coming?.(false); this.coming = null; await s.ready; const job = await this.job(b); if (me !== this.scene || s.gone) return false; this.n = n; this.to = hourFor(this.o.day, n); this.creeping = true; s.shoo(); s.send(s.field.tow(n, job, s.eyes.at)); return new Promise<boolean>((f) => { this.coming = f; });
  }
  private async job(b: Banner): Promise<BannerJob> { if (b.place) { const { drawPlace } = await import('../places/draw'), p = drawPlace(b.place); return { lines: b.lines ?? [], art: p.draw, shape: p.shape }; } return { lines: b.lines ?? [], torn: b.kind === 'torn' }; }
  clear() { this.scene++; const f = this.coming; this.coming = null; f?.(false); this.s.shoo(); this.s.eyes.look([0, 7], 1.1); if (this.n % 5 === 2 && this.s.laden) this.s.avalanche(1 + this.n); }
  /** The day runs on. Look up: it's worth it. */
  hours(level: number) {
    const s = this.s, day = this.o.day, from = s.hour, to = hourOf(day, level); return this.play(async () => {
      const R = s.reel, long = level === 1 ? 7.5 : 9.5; s.shoo(); await R.wait(1.1); s.eyes.look([level === 1 ? 14 : 26, level === 1 ? 17 : 13], 1.2, 58); const back = R.wait(long - 2.2).then(() => { s.eyes.look([0, 5], 1.1, 46); }); await R.move(long, (k) => s.time(from + (to - from) * k), (x) => x * x * x * (x * (6 * x - 15) + 10)); await back; this.to = to; this.creeping = true; await R.wait(0.5);
    });
  }
  ending() { const s = this.s; return this.play(async () => { s.time(MIDNIGHT + 0.2); if (!s.indoors) s.settle(); s.shoo(true); await ending(s); if (s.reel.rushing) this.empty(); }); }
  /** The lake, far below, with nobody there. */
  private empty() { const s = this.s; s.time(MIDNIGHT + 0.6); s.gather(); s.still(FAR.from, FAR.to, FAR.fov); void s.ready.then(() => { if (s.gone) return; s.shoo(true); s.arms.show(false); for (const r of s.rods) r.hold(null); for (const p of [s.you, s.friend]) p.into(null); s.bearer = null; s.driving = false; s.car.group.visible = false; }); }
  after() { this.scene++; this.s.reel.skip(); this.empty(); }
  note(n: Note) { const S = this.s.sound; if (n === 'key') S.play('key'); else if (n === 'lock') S.play('lock'); else if (n === 'tick') S.play('tick'); else if (n === 'reel') S.play('press'); else S.play('cast'); }
  dispose() { this.scene++; this.stop(); this.coming = null; this.lids.dispose(); this.s.dispose(); }
}
