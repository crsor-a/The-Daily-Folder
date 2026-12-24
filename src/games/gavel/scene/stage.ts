// The film set's director: what GavelView asks for, one call to a scene. The scenes are in street.ts, office.ts, interviews.ts and court.ts; what they're made with is in set.ts.
import type { World } from '../../../world';
import type { Action, GavelCase } from '../data';
import type { Breath, Director } from '../director';
import type { GavelRecord, Step } from '../logic';
import { Court } from './court';
import * as interviews from './interviews';
import * as office from './office';
import { FilmSet, type Where } from './set';
import * as street from './street';

export interface StageOptions { c: GavelCase; base: string; calm: boolean; sounds: () => boolean; page: () => HTMLElement | null; /** How far the case has got, at this moment. */ record: () => Partial<GavelRecord>; /** The day being played, as YYYY-MM-DD. */ day: string }
/** When each step happens, for the picture behind the title. */
export const WHEN: Record<Step, { day: number; hour: number }> = { file: { day: 0, hour: 8.67 }, info: { day: 0, hour: 10 }, queue: { day: 0, hour: 12.2 }, acts: { day: 0, hour: 13 }, night: { day: 0, hour: 16.5 }, hearing: { day: 1, hour: 9 }, ruling: { day: 1, hour: 14.4 }, gavel: { day: 1, hour: 14.7 }, done: { day: 1, hour: street.LEAVING } };
type Interview = Extract<Action, { kind: 'interview' }>; type Closer = Extract<Action, { kind: 'evidence' }>;

export class Stage implements Director {
  onPlace: Director['onPlace'] = () => {}; onDark: Director['onDark'] = () => {}; readonly s: FilmSet; readonly court: Court; private gone = false; private stopClock: () => void;
  constructor(readonly world: World, readonly o: StageOptions) {
    const s = this.s = new FilmSet(world, { c: o.c, base: o.base, calm: o.calm, sounds: o.sounds, page: o.page, dark: (on) => this.onDark(on), place: (a, b) => this.onPlace(a, b) }); this.court = new Court(s, o.c);
    // The office clock is the player's. It never jumps: closing the folder early only makes noon come a little quicker
    this.stopClock = s.every((dt) => { if (s.where !== 'office') return; const r = o.record(); if (r.step !== 'info' && r.step !== 'queue' && r.step !== 'file') return; const to = this.hour(); if (Math.abs(to - s.hour) < 1e-5) return; s.hour += Math.sign(to - s.hour) * Math.min(Math.abs(to - s.hour), dt * 0.05); s.world.at(0, s.hour); });
  }
  private hour() { const r = this.o.record(); return r.step === 'info' ? office.hourAt(r.left ?? 3e5) : r.step === 'queue' ? 12 + 0.4 * (1 - (r.left ?? 0) / 3e4) : 9; }
  private slot() { const n = this.o.record().acted ?? 0; return { n, hour: [13.1, 14.2, 15.4][n] ?? 15.8, when: ['1:00 in the afternoon', '2:15 in the afternoon', '3:30 in the afternoon'][n] ?? 'Late in the afternoon' }; }

  /** Only what the title needs. The rest arrives while the player is busy reading. */
  async load(r: Partial<GavelRecord>) { await this.s.want('street'); const step = r.step ?? 'file'; void this.later(step); }
  private async later(step: Step) {
    const s = this.s, first: Where[] = step === 'hearing' || step === 'ruling' || step === 'gavel' ? ['court'] : step === 'night' ? ['hall', 'court'] : step === 'done' ? [] : ['office']; const props = s.props(); for (const n of first) await s.want(n); await props; if (this.gone || step === 'done') return;
    const c = this.o.c, order = [...c.interruptions.map((i) => i.who), 'teddy', ...c.actions.filter((a): a is Interview => a.kind === 'interview').map((a) => a.of)]; if (first[0] === 'office') { s.early(...new Set(order)); const down = c.actions.some((a) => a.kind === 'interview' && interviews.held(c, a.of)); if (down) interviews.guards(s, c); for (const n of (down ? ['glass', 'wing', 'cell'] : ['glass']) as Where[]) { await s.want(n); if (this.gone) return; } } else s.early('mags', 'moreau', ...c.people.filter((p) => !p.dead).map((p) => p.id));
    await this.court.ready();
  }
  skip() { this.s.reel.skip(); }
  title(step: Step) { const w = WHEN[step]; void this.s.play(() => street.title(this.s, w.day, w.hour)); }
  dash() { return this.s.play(async () => { await street.dash(this.s); await office.settle(this.s, 9); }); }
  desk() { return this.s.play(() => office.desk(this.s, this.hour())); }
  turn() { this.s.sound.play('page'); }
  visit(i: number) { return this.s.play(() => office.visit(this.s, this.o.c.interruptions[i], this.hour())); }
  leave(i: number) { return this.s.play(() => office.leave(this.s, this.o.c.interruptions[i], i)); }
  meet(a: Interview) { const t = this.slot(); return this.s.play(() => interviews.meet(this.s, this.o.c, a, t.n, t.hour, t.when)); }
  part(a: Interview) { return this.s.play(() => interviews.part(this.s, a)); }
  bring(_a: Closer) { const t = this.slot(); return this.s.play(() => office.bring(this.s, t.hour, t.when)); }
  night() { return this.s.play(async () => { await street.night(this.s, this.o.day); this.s.drop('office', 'glass', 'wing', 'cell'); }); }
  hall() { return this.s.play(() => this.court.hall()); }
  bench() { return this.s.play(() => this.court.bench(this.o.record().heard ?? 0)); }
  beat(i: number) { return this.s.play(() => this.court.beat(this.o.c.hearing[i], i)); }
  rest(i: number) { return this.s.play(() => this.court.rest(this.o.c.hearing[i])); }
  order() { return this.s.play(() => this.court.order()); }
  rise() { return this.s.play(() => this.court.rise()); }
  block() { return this.s.play(() => this.court.block()); }
  strike(guilty: boolean) { return this.s.play(() => this.court.strike(guilty)); }
  home() { return this.s.play(() => street.home(this.s, this.o.c, this.o.record().ruling?.verdict === 'guilty')); }
  after() { void this.s.play(() => street.home(this.s, this.o.c, this.o.record().ruling?.verdict === 'guilty', true)); }
  say(b: Breath | null) { if (b) this.s.sound.play('say', 0.5); if (this.s.where === 'court') this.court.speaks(b); else this.s.speak(b); }
  portrait() { return this.court.face(); }
  dispose() { this.gone = true; this.stopClock(); this.court.dispose(); this.s.dispose(); }
}
