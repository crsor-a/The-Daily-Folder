// Outside: the picture behind the title, the dash across the road, the night going by, and everybody coming down the steps at the end.
import * as THREE from 'three';
import { party } from '../../../people';
import { ease, type Shot } from '../../../voxel/film';
import { overnight } from '../../../world';
import type { GavelCase } from '../data';
import { spot, type P3 } from './eye';
import { RAD, type FilmSet, type Walker } from './set';

/** How high the ground is, from the square to the doors. */
export function ground(s: FilmSet) { const g = s.extra<[number, number][]>('ground') ?? [[60, 0.1], [-60, 0.1]]; return (_x: number, z: number) => { for (let i = 1; i < g.length; i++) if (z >= g[i][0]) { const [a, ya] = g[i - 1], [b, yb] = g[i], k = a === b ? 1 : (z - a) / (b - a); return ya + (yb - ya) * k; } return g[g.length - 1][1]; }; }
/** Creeps to and fro for as long as anybody cares to look. */
const breathe = (s: FilmSet, base: Shot, wide: number, slow = 46) => { let t = 0; const p = base.p.clone(), side = new THREE.Vector3(1, 0, 0).applyQuaternion(base.q); s.watch((dt) => { t += dt; const k = s.calm ? 0 : Math.sin((t / slow) * Math.PI * 2) * wide; return { ...base, p: p.clone().addScaledVector(side, k) }; }); };

export async function title(s: FilmSet, day: number, hour: number) { await s.cutTo('street', day, hour, () => breathe(s, s.shot('front'), 0.55), true); passers(s).open(day === 0 && hour < 10 ? 'morning' : 'day'); }

/** Off the bench, over the road between two cars, up nineteen steps and in through the doors. Nobody has ever been this keen to get to work. */
export async function dash(s: FilmSet) {
  if (s.where !== 'street') return; s.sound.room('street'); s.sound.play('bell', 0.5); if (s.calm) { await s.black(true); return; }
  const e = s.see(), G = ground(s), from = e.at.clone(); e.look(spot([0, 5.2, -29]), 0.8).lean(66); s.sound.play('rush'); const went = e.walk([[from.x * 1.2, 0, 12], [2.2, 0, 2], [3.1, 0, -9], [3.0, 0, -16], [1.5, 0, -23.5], [0, 0, -30.4]], 0, { ground: G, tall: 1.62, run: 1, seconds: 4.7, ends: (x) => (x < 0.18 ? (x * x) / (0.36 * 0.91) : (x - 0.09) / 0.91) });
  await s.reel.wait(4.25); void s.black(true); await went; if (!s.reel.rushing) s.sound.play('great', 0.8);
}

/** The sun goes behind the tower, the windows come on, the city carries on without you, and it's tomorrow. */
export async function night(s: FilmSet, day: string) {
  const ok = await s.cutTo('street', 0, 16.5, () => { const a = s.shot('front'); s.cut({ ...a, p: a.p.clone().add(new THREE.Vector3(-3.2, 0.1, 4.2)), fov: 58, wide: 84 }); }); if (!ok) return; passers(s).open('rush'); s.title('That night', 'Nobody in the building is asleep');
  const long = s.calm ? 5 : 12, go = overnight({ day: 0, hour: 16.5 }, { day: 1, hour: 8.67 }, day); void s.glide({ ...s.shot('front'), fov: 58, wide: 84 }, long, ease.io); await s.reel.move(long, (u) => { const n = go(u); s.day = n.day; s.hour = n.hour; s.world.at(n.day, n.hour); }, ease.line); passers(s).open('morning'); await s.reel.wait(0.6);
}

/** It's over. Late sun, everyone on the steps, and half of them are crying for the right reason. */
export async function home(s: FilmSet, c: GavelCase, guilty: boolean, at_once = false) {
  const ok = await s.cutTo('street', 1, 15.6, () => {
    const a = s.shot('steps'); s.cut({ ...a, p: a.p.clone().add(new THREE.Vector3(0.6, -0.9, 4.6)), fov: 44, wide: 68 }); passers(s).open('leaving');
    const G = ground(s), put = (id: string | undefined, x: number, z: number, yaw: number) => { const p = id ? s.person(id, [x, G(x, z), z, yaw]) : null; if (p) { p.table(null); p.bind(false); p.hold(null); p.keep(null); p.look(null); } return p; }, find = (r: string) => c.people.filter((p) => p.role === r && !p.dead && s.looks.has(p.id)).map((p) => p.id), [happy, sad] = guilty ? ['family', 'defence'] : ['defendant', 'family'];
    const h = find(happy), d = find('defence'), f = find(sad), lawyer = find(guilty ? 'state' : 'defence')[0]; void d;
    const A = put(h[0], -1.7, -14.9, 60), B = put(h[1] ?? lawyer, -0.95, -14.7, -110); if (A && B) { A.feel('relief', 0.9); B.feel('relief', 0.7); void s.life.wait(1.5).then(() => A.embrace(s.life, B)); }
    const C = put(f[0], 2.7, -16.4, 20); if (C) { C.feel(guilty ? 'weary' : 'grief', 0.9); C.keep('slump'); } const D = put(f[1], 3.35, -16.2, -60); if (C && D) { D.feel('grief', 0.6); D.keep('comfort', C); }
  }, at_once); if (!ok) return; s.sound.people(1.6); const a = s.shot('steps'); if (at_once) { breathe(s, a, 0.4, 60); return; } s.title('Rumour County Courthouse', '3:36 in the afternoon'); await s.glide({ ...a, p: a.p.clone().add(new THREE.Vector3(0, -0.2, 1.6)) }, 5.5, ease.soft); breathe(s, s.last, 0.4, 60);
}

type Hour = 'morning' | 'day' | 'rush' | 'leaving';
interface Crowded { open(what: Hour): void }
const made = new WeakMap<FilmSet, Crowded>();
/** People with somewhere to be. A dozen of them, round and round, never two alike in the picture at once. They have a reel of their own, so skipping a scene doesn't hurry them along. */
export function passers(s: FilmSet): Crowded {
  const have = made.get(s); if (have) return have; const N = s.calm ? 6 : 11, who = party(Array.from({ length: N }, (_, i) => ({ id: `gavel-street-${s.o.c.id}-${i}`, words: i % 3 === 0 ? 'coat' : '' })), { set: 'street' }), ids = who.map((p, i) => { s.looks.set(`passer${i}`, p); return `passer${i}`; }); let mode: Hour = 'day', turn = 0; const r = (a: number, b: number) => a + Math.random() * (b - a);
  const walk = async (id: string, i: number) => {
    const mine = turn; await s.life.wait(r(0, 2.5) + i * 0.5); let first = true;
    while (mine === turn) {
      if (s.where !== 'street') return; const G = ground(s), side = Math.random() < 0.5 ? 1 : -1, up = mode === 'morning' ? Math.random() < 0.45 : mode === 'leaving' ? Math.random() < 0.6 : false, p = s.person(id) as Walker | null; if (!p) return; await p.dressed; if (mine !== turn || s.where !== 'street') return; const y = (x: number, z: number): P3 => [x, G(x, z), z], haste = mode === 'rush' ? r(0.2, 0.6) : r(0, 0.35);
      if (up) { const x = r(-6, 6), doors = [y(x * 0.15, -29.5), y(x * 0.4, -22.5), y(x, -14.6)], far = [y(x + side * 9, -10.8), y(side * 30, r(-11, -8.5))], path = mode === 'leaving' ? [...doors, ...far] : [...far.reverse(), ...doors.reverse()]; p.put(...path[0], Math.atan2(path[1][0] - path[0][0], path[1][2] - path[0][2])); await p.walk(s.life, path.slice(1), { haste }); p.into(null); }
      else { const near = Math.random() < 0.35, z = near ? r(6.6, 8.4) : r(-11.6, -7.4), x0 = first ? r(-20, 20) : -side * r(27, 33); p.put(...y(x0, z), side > 0 ? 90 * RAD : -90 * RAD); await p.walk(s.life, [y(side * 32, z + r(-0.6, 0.6))], { haste }); p.into(null); }
      first = false; await s.life.wait(r(0.5, 5));
    }
  };
  const out: Crowded = { open(what) { mode = what; turn++; ids.forEach((id, i) => void walk(id, i)); } }; made.set(s, out); return out;
}
