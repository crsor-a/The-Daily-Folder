// The afternoon's interviews. People who are free come up to the Glass Room. Whoever is in custody is downstairs, and you go to them.
import { sift, style } from '../../../people';
import { ease } from '../../../voxel/film';
import type { Action, GavelCase } from '../data';
import { person } from '../data';
import { company, corridor, gather } from './company';
import { spot, type P3 } from './eye';
import { RAD, type FilmSet } from './set';

type Interview = Extract<Action, { kind: 'interview' }>;
/** Held without bail: the only people who aren't brought up to you. */
export const held = (c: GavelCase, id: string) => { const p = person(c, id); return p?.role === 'defendant' && !p.bail; };

/** The two officers on the holding wing. They're nobody in the case, and they're only made when somebody is being held. */
const GUARDS = { guard1: 'man, 48, stocky, fair skin, brown buzz cut, brown moustache, custody officer uniform, no glasses, no bag, weary', guard2: 'woman, 39, tall, athletic, dark brown skin, black low bun, custody officer uniform, no glasses, no bag, upright, hands clasped, stern' };
export function guards(s: FilmSet, c: GavelCase) { if (!c.actions.some((a) => a.kind === 'interview' && held(c, a.of))) return; for (const [id, words] of Object.entries(GUARDS)) if (!s.looks.has(id)) s.looks.set(id, style(`gavel-${id}`, sift(words).good, { set: 'court' })); s.early('guard1', 'guard2'); }

export async function meet(s: FilmSet, c: GavelCase, a: Interview, nth: number, hour: number, when: string) { guards(s, c); corridor(s); return held(c, a.of) ? below(s, c, a, hour, when) : above(s, a, nth, hour, when); }

/** How far the table's edge is from whoever sits at it. */
const REACH = 0.6;
async function above(s: FilmSet, a: Interview, nth: number, hour: number, when: string) {
  const with_ = a.with.filter((id) => s.looks.has(id)), seats = ['counsel', 'other'] as const, walks = nth % 2 === 0 && !s.calm; s.early(a.of, ...with_);
  const ok = await s.cutTo('glass', 0, hour, () => {
    with_.slice(0, 2).forEach((id, i) => { const p = s.person(id, seats[i], true); p?.table(0.75, REACH); }); const g = s.person(a.of, walks ? 'door' : 'guest', !walks); if (g && !walks) g.table(0.75, REACH); s.cut('wide');
  }); if (!ok) return; s.title('The Glass Room', when); const g = s.person(a.of, walks ? 'door' : 'guest', !walks); if (!g) return;
  const others = with_.map((id) => s.cast.everyone.get(id)), first = others[0], here = gather(s, g, others, { mine: false });
  if (walks) {
    here.tell(g, first ?? 'you', 1.7).tell(first, g, 6); const seat = s.mark('guest'), side = with_.length > 1 ? 0 : -0.75; void s.swing('door', 88, 0.9, ease.io); s.sound.play('door'); const walk = g.walk(s.reel, [[side * 0.5, 0, seat[2] - 2.2], [side, 0, seat[2] - 0.95], [side * 0.8, 0, seat[2] - 0.2], [seat[0], 0, seat[2] + 0.12]], { haste: 0.05, to: seat[3] * RAD }); void s.reel.wait(1.7).then(() => s.swing('door', 0, 1.3, ease.io)); void s.reel.wait(1.1).then(() => { here.tell(g, spot([seat[0], 0.5, seat[2]]), 1.5); if (first) void first.do(s.reel, 'nod'); });
    await Promise.race([walk, s.glide({ ...s.shot('wide'), fov: 50 }, 2.6, ease.line)]); s.sit('seat').look(() => s.face(g, -0.05), 0.8); s.eye.lean(40); await walk; g.sit(); g.put(seat[0], seat[1], seat[2], seat[3] * RAD); g.sit(); g.table(0.75, REACH); s.sound.play('chair'); await s.reel.wait(0.7);
  } else { if (first && !s.calm) { first.keep('whisper', g); here.tell(g, spot([0.5, 0.75, -1.2]), 1.9).tell(first, g, 1.9); void s.reel.wait(1.75).then(() => { first.keep(null); if (s.where === 'glass') here.tell(first, 'you', 1.4); }); } await s.drift('wide', { ...s.shot('wide'), fov: 52 }, 2.4); }
  s.sit('seat').look(() => s.face(g, -0.09), 0.7); s.eye.lean(35); here.tell(g, 'you', 1.5).listen(); await s.reel.wait(0.5);
}

/** Down to the holding wing: two gates, a guard at each, one tube that has been failing since the spring, and the last door. */
async function below(s: FilmSet, c: GavelCase, a: Interview, hour: number, when: string) {
  const with_ = a.with.filter((id) => s.looks.has(id)); s.early(a.of, ...with_); void s.want('cell');
  const ok = await s.cutTo('wing', 0, hour, (p) => {
    const w = s.extra<P3[]>('walk')!; s.person('guard1', 'guard1'); s.person('guard2', 'guard2'); s.sit('start').look(spot([0.1, 1.45, -10]), 0.7); s.eye.lean(50); s.eye.at.set(...w[0]); p.parts.gate1?.position.setX(0); clocks(s, hour);
  });
  if (ok) {
    s.title('The holding wing', when); const w = s.extra<P3[]>('walk')!, slide = s.extra<Record<string, P3>>('slide') ?? {}, open = (g: string, much: number, sec: number) => { const p = s.here?.parts[g], by = slide[g]; if (!p || !by) return Promise.resolve(); const from = p.userData.home ??= p.position.clone(); const was = p.position.x; return s.reel.move(sec, (k) => { p.position.x = was + (from.x + by[0] * much - was) * k; s.here!.stale = true; }, ease.io); }, g1 = s.person('guard1', 'guard1'), g2 = s.person('guard2', 'guard2');
    const stop = s.every(() => { for (const p of [g1, g2]) if (p) { const d = p.at.distanceTo(s.last.p); p.look(d < 7.5 && s.last.p.z > p.at.z - 2.5 ? (p.pose.gaze ?? spot([0, 0, 0])).copy(s.last.p) : null); } if (s.where !== 'wing') stop(); });
    const hush = (n: 'buzz' | 'gate' | 'gateShut' | 'keys', m = 1) => { if (!s.reel.rushing) s.sound.play(n, m); };
    if (s.calm) { await open('gate1', 1, 0.3); await s.reel.wait(1.2); }
    else {
      hush('buzz'); void s.reel.wait(0.5).then(() => { hush('gate'); return open('gate1', 1, 1.5); }); if (g1) { s.eye.look(() => s.face(g1), 0.6); void g1.do(s.reel, 'nod'); } await s.eye.walk([w[1]], 2.0, { ends: ease.io }); s.eye.look(spot([0.05, 1.4, -14]), 0.6); await s.eye.walk([w[2], w[3]], 1.95, { ends: ease.line }); hush('gateShut', 0.5); void open('gate1', 0, 1.3);
      hush('buzz', 0.8); void s.reel.wait(0.3).then(() => { hush('gate', 0.9); return open('gate2', 1, 1.3); }); await s.eye.walk([w[4]], 1.7, { ends: ease.line }); s.eye.look(spot([0.7, 1.45, -22]), 0.5); await s.eye.walk([w[5], w[6]], 2.05, { ends: ease.line }); if (g2) { void g2.do(s.reel, 'nod'); s.eye.look(() => s.face(g2), 0.8); } hush('keys'); if (g2) { g2.table(1.12); void g2.face(s.reel, 20 * RAD, 0.45); void g2.do(s.reel, 'hand-over', { hand: 'left', seconds: 1.3 }); } void s.reel.wait(0.3).then(() => s.swing('cellDoor', 82, 1.0, ease.io)); await s.eye.walk([w[7]], 1.2, { ends: ease.out }); s.eye.look(spot([2.2, 1.4, -22]), 0.8); await s.reel.wait(0.5);
    }
  }
  const seated = await s.cutTo('cell', 0, hour, () => { const g = s.person(a.of, 'guest', true); g?.table(0.75, 0.55); g?.bind(); if (g && !g.pose.feel) g.feel('tense', 0.4); with_.slice(0, 1).forEach((id) => s.person(id, 'counsel', true)?.table(null)); s.person('guard2', 'guard')?.table(null); s.cut('hands'); const lawyer = s.cast.everyone.get(with_[0]), officer = s.cast.everyone.get('guard2'); if (g) gather(s, g, [lawyer, officer], { mine: false, up: -0.08, lean: 38 }).tell(g, spot([0, 0.8, -1.2]), 2.2).tell(lawyer, g, 1.6); }); if (!seated) return; const g = s.person(a.of, 'guest', true); if (!g) return; g.table(0.75, 0.55);
  s.sound.play('cuffs', 0.7); await s.drift('hands', { ...s.shot('hands'), fov: 35 }, 1.9); s.sit('seat').look(() => s.face(g, -0.08), 0.7); s.eye.lean(38); (company(s) ?? gather(s, g)).tell(g, 'you', 1.5).listen(); await s.reel.wait(0.7);
}
function clocks(s: FilmSet, hour: number) { const k = s.extra<{ hour: string; minute: string; late: number }>('clock'), p = s.here?.parts; if (!k || !p) return; const h = hour + k.late / 60; if (p[k.hour]) p[k.hour].rotation.z = -(h / 12) * Math.PI * 2; if (p[k.minute]) p[k.minute].rotation.z = -(h % 1) * Math.PI * 2; }

/** It's over. They aren't watching you any more. */
export async function part(s: FilmSet, a: Interview) {
  const g = s.cast.everyone.get(a.of); if (!g || !g.shown || (s.where !== 'glass' && s.where !== 'cell')) return; const with_ = a.with.map((id) => s.cast.everyone.get(id)).filter((p) => !!p?.shown), first = with_[0], here = gather(s, g, with_, { mine: false }); g.look(null); void g.do(s.reel, 'look-down'); if (first) { here.tell(first, g, 4).tell(g, first, 4); void s.reel.wait(0.5).then(() => first.do(s.reel, 'nod')); } else here.tell(g, spot([g.at.x + 0.5, 0.6, g.at.z + 1.4]), 4);
  if (s.where === 'cell') { const k = s.shot('wide'); s.sound.play('chair', 0.6); await s.drift(k, { ...k, fov: k.fov - 3 }, 2.2); s.sound.play('gateShut', 0.35); }
  else { const k = s.shot('side'); await s.drift(k, { ...k, fov: k.fov - 2 }, 2.0); }
}
