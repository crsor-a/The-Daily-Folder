// Your office: the first look round it, whoever barges in, and Teddy with what you asked for. The folder is always on the desk in front of you.
import { ease } from '../../../voxel/film';
import type { Interruption } from '../data';
import { CLOCK } from '../data';
import { company, corridor, gather } from './company';
import { spot, type P3 } from './eye';
import { guards } from './interviews';
import { RAD, at, type FilmSet, type Mark, type Walker } from './set';

export const SEAT: P3 = [0, 1.22, 0]; const FOLDER: P3 = [-0.02, 0.765, -0.66], OPEN = -98;
/** The office clock follows the player's own: nine in the morning when the folder opens, noon when the time is up. */
export const hourAt = (left: number) => 9 + 3 * (1 - Math.min(1, Math.max(0, left / (CLOCK * 1000))));
const down = (s: FilmSet) => s.lay(...FOLDER);

/** In your chair, the folder open and readable. */
export async function desk(s: FilmSet, hour: number) { if (s.where === 'office' && s.atPage) return; const cut = s.where !== 'office' || !s.atPage; if (cut) await s.cutTo('office', 0, hour, () => { down(s); void s.read(0); }); guards(s, s.o.c); }

/** Into your chair for the first time. You look at the light, the fire, and the door, and then there's nothing else left to look at. */
export async function settle(s: FilmSet, hour: number) {
  const ok = await s.cutTo('office', 0, hour, () => { down(s); s.sit({ ...s.shot('windows'), fov: 54 }).gaze(62, 6); }); if (!ok) return; guards(s, s.o.c); s.title('Your office', '9:00 in the morning');
  if (s.calm) { await s.reel.wait(1.6); await s.read(0.3); return; }
  const e = s.eye; e.lean(47).gaze(47, 4, 0.22); await s.reel.wait(2.1); e.gaze(-50, 3, 0.34); await s.reel.wait(2.3); e.gaze(-11, 1, 0.42); await s.reel.wait(1.25); e.look(spot(FOLDER), 0.4).lean(40); await s.reel.wait(1.0); s.sound.play('folder', 0.6); await s.read(1.35);
}

const crossing = (s: FilmSet, out = false): P3[] => { const door = at(s.mark('visitor.door')), mid = at(s.mark('visitor.mid')), here = at(s.mark('visitor.desk')); return out ? [mid, door, [door[0] + 0.1, 0, door[2] - 1.9]] : [door, mid, here]; };
/** Somebody comes in at the door and up to the desk, and your eyes come with them. haste: 1 is barging in. */
async function comeIn(s: FilmSet, p: Walker, haste: number) {
  const door = s.mark('visitor.door'), start: Mark = [door[0] + 0.1, 0, door[2] - 1.9, door[3]]; p.put(start[0], start[1], start[2], start[3] * RAD); p.table(0.76);
  void s.swing('door', OPEN, haste > 0.6 ? 0.34 : 0.8, haste > 0.6 ? ease.out : ease.io); await p.walk(s.reel, crossing(s), { haste, to: s.mark('visitor.desk')[3] * RAD, each: (k) => { if (k > (haste > 0.6 ? 0.12 : 0.42) || s.reel.rushing) p.look((p.pose.gaze ?? spot([0, 0, 0])).copy(s.last.p)); } });
}
const HURRY: Partial<Record<string, number>> = { angry: 1, fear: 1, shock: 1, tense: 0.85, pleading: 0.8, grief: 0.55, triumph: 0.8, calm: 0.35, smug: 0.3, amused: 0.35, weary: 0.15 };

/** Where a visitor's papers land, and the hand-over that put them there, if they've already let go. */
const landing = (s: FilmSet, nth: number): P3 => { const to = s.extra<P3>('drop') ?? [0.62, 0.765, -0.7]; return [to[0] + nth * 0.012, to[1] + nth * 0.006, to[2] + nth * 0.03]; }, given = new WeakMap<Interruption, Promise<void>>();
/** A case can have them hand it over in the middle of a line. Then it really lands on your desk, there and then, and you look at it. */
function mayGive(s: FilmSet, p: Walker, i: Interruption, nth: number) {
  given.delete(i); if (!i.leaves || !i.carries) return; const thing = i.carries, stop = s.every(() => {
    if (!p.shown || s.where !== 'office' || given.has(i)) return stop(); if (p.pose.act?.what !== 'hand-over' || p.pose.holds !== thing) return; stop();
    const here = company(s); here?.listen({ up: -0.4, lean: 42 }).tell(p, spot(landing(s, nth)), 1.2); given.set(i, s.give(p, thing, landing(s, nth), (nth * 23 - 14) * RAD).then(() => { if (company(s) === here) here?.listen({ up: -0.17, lean: 36 }); }));
  });
}
export async function visit(s: FilmSet, i: Interruption, hour: number, nth = Math.max(0, s.o.c.interruptions.indexOf(i))) {
  corridor(s);   if (s.where !== 'office') { await s.cutTo('office', 0, hour, () => { down(s); s.sit('desk'); }); }
  const p = s.person(i.who); if (!p) return; const first = i.lines.find((l) => l.who === i.who), haste = HURRY[first?.feel ?? 'tense'] ?? 0.6; if (i.carries) p.hold(i.carries); else p.hold(null); if (first?.feel) p.feel(first.feel, 0.7);
  await p.dressed; s.sound.play(haste > 0.6 ? 'barge' : 'door'); const e = s.see(), way = at(s.mark('visitor.door')); s.reading = false; void e.shift(SEAT, 0.5); e.look(spot([way[0], 1.5, way[2]]), 1.25).lean(46); if (haste <= 0.6) p.look(spot([-3.4, 2.4, -4.5])); const coming = comeIn(s, p, haste); await s.reel.wait(0.45); e.look(() => s.face(p, -0.04), 0.9);
  await s.reel.wait(1.1); e.lean(38); await coming; e.lean(36).look(() => s.face(p, -0.17), 0.7); gather(s, p, [], { up: -0.17, lean: 36 }); mayGive(s, p, i, nth); await s.reel.wait(0.2);
}
export async function leave(s: FilmSet, i: Interruption, nth: number) {
  const p = s.person(i.who); if (!p) return desk(s, s.hour); const to = landing(s, nth), gave = given.get(i); if (gave) await gave; const e = s.see();
  if (i.leaves && !gave) { e.look(() => s.face(p, -0.42), 0.8).lean(42); await s.give(p, i.carries === 'folder' ? 'folder' : 'papers', to, (nth * 23 - 14) * RAD); }
  company(s)?.end(); p.look(null); p.table(null); const going = p.walk(s.reel, crossing(s, true), { haste: 0.3 }).then(async () => { p.into(null); s.sound.play('doorShut', 0.7); await s.swing('door', 0, 0.8, ease.io); }); e.look(() => s.face(p, -0.1), 0.6).lean(44); await s.reel.wait(1.15);
  if (i.leaves) { e.look(spot(to), 0.7); await s.reel.wait(0.8); } void going; await s.read(1.0);
}

/** What you asked for is carried in and laid in front of you. */
export async function bring(s: FilmSet, hour: number, when: string) {
  let p: Walker | null = null; const ok = await s.cutTo('office', 0, hour, () => { down(s); s.sit('desk').look(spot([1.4, 1.35, -6]), 0.6); s.eye.lean(42); p = s.person('teddy', 'visitor.mid'); p?.hold('folder'); p?.table(0.76); }); const t = p as Walker | null; if (!ok || !t) return desk(s, hour);
  s.title('Your office', when); s.eye.look(() => s.face(t, -0.12), 0.8); await t.walk(s.reel, [at(s.mark('visitor.desk'))], { haste: 0.35, to: s.mark('visitor.desk')[3] * RAD, each: () => t.look((t.pose.gaze ?? spot([0, 0, 0])).copy(s.last.p)) }); t.look(spot([0.36, 0.785, -0.98])); s.eye.look(() => s.face(t, -0.42), 0.7);
  await s.give(t, 'folder', [0.36, 0.785, -0.98], 0.1); t.look(null); void t.do(s.reel, 'nod'); void t.walk(s.reel, crossing(s, true), { haste: 0.25 }); s.eye.look(spot(FOLDER), 0.6); await s.reel.wait(0.35); await s.read(1.1);
}
