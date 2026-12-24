// Outside: the picture behind the title, the dash across the road, the night going by, and everybody coming down the steps at the end.
import * as THREE from 'three';
import { party } from '../../../people';
import { ease, shot, type Shot } from '../../../voxel/film';
import { Traffic } from '../../../voxel/traffic';
import { overnight } from '../../../world';
import type { GavelCase } from '../data';
import { spot, type P3 } from './eye';
import { RAD, type FilmSet, type Walker } from './set';

/** How high the ground is, from the square to the doors. */
export function ground(s: FilmSet) { const g = s.extra<[number, number][]>('ground') ?? [[60, 0.1], [-60, 0.1]]; return (_x: number, z: number) => { for (let i = 1; i < g.length; i++) if (z >= g[i][0]) { const [a, ya] = g[i - 1], [b, yb] = g[i], k = a === b ? 1 : (z - a) / (b - a); return ya + (yb - ya) * k; } return g[g.length - 1][1]; }; }
/** Creeps to and fro for as long as anybody cares to look. */
const breathe = (s: FilmSet, base: Shot, wide: number, slow = 46) => { let t = 0; const p = base.p.clone(), side = new THREE.Vector3(1, 0, 0).applyQuaternion(base.q); s.watch((dt) => { t += dt; const k = s.calm ? 0 : Math.sin((t / slow) * Math.PI * 2) * wide; return { ...base, p: p.clone().addScaledVector(side, k) }; }); };

/** Cars on the road outside. They're there as long as the street is. */
const roads = new WeakMap<FilmSet, Traffic>();
function cars(s: FilmSet): Traffic | null {
  const have = roads.get(s); if (have || !s.here || s.where !== 'street') return have ?? null;
  const t = new Traffic(s.world, s.here, { base: s.o.base, seed: s.o.c.id, density: s.calm ? 0.5 : 1, lanes: [{ points: [[-60, 0, 2.75], [60, 0, 2.75]], stops: [51] }, { points: [[-60, 0, -2.75], [60, 0, -2.75]], way: -1, stops: [51] }], walks: [{ points: [[-46, 0.125, -8.5], [46, 0.125, -8.5]] }, { points: [[-46, 0.125, 7.6], [46, 0.125, 7.6]], crowd: 0.5 }] });
  roads.set(s, t); t.ready.catch((e) => console.error('Gavel: no cars', e)); s.every((dt) => { if (s.where === 'street') t.tick(dt); }); s.onEnd(() => t.dispose()); return t;
}

export async function title(s: FilmSet, day: number, hour: number) { await s.cutTo('street', day, hour, () => breathe(s, s.shot('front'), 0.55), true); const road = cars(s); if (road) road.hold = false; passers(s).open(day === 0 && hour < 10 ? 'morning' : 'day'); }

/** Off the bench, over the road between two cars, up nineteen steps and in through the doors. Nobody has ever been this keen to get to work. */
export async function dash(s: FilmSet) {
  if (s.where !== 'street') return; const road = cars(s); if (road) road.hold = true; s.sound.room('street'); s.sound.play('bell', 0.5); if (s.calm) { await s.black(true); return; }
  const e = s.see(), G = ground(s), from = e.at.clone();
  // You look before you cross, like anybody. If something's coming, you let it go by
  for (let i = 0; road && i < 5 && !road.clear() && !s.reel.rushing; i++) { e.look(spot(i % 2 ? [15, 1.4, -1] : [-13, 1.4, 1]), 1.25); await s.reel.wait(0.55); }
  e.look(spot([0, 5.2, -29]), 0.95).lean(66); s.sound.play('rush'); const went = e.walk([[from.x * 1.2, 0, 12], [2.2, 0, 2], [3.1, 0, -9], [3.0, 0, -16], [1.5, 0, -23.5], [0, 0, -30.4]], 0, { ground: G, tall: 1.62, run: 1, seconds: 4.7, ends: (x) => (x < 0.18 ? (x * x) / (0.36 * 0.91) : (x - 0.09) / 0.91) });
  await s.reel.wait(4.25); void s.black(true); await went; if (!s.reel.rushing) s.sound.play('great', 0.8);
}

/** The sun goes behind the tower, the windows come on, the city carries on without you, and it's tomorrow. */
export async function night(s: FilmSet, day: string) {
  const ok = await s.cutTo('street', 0, 16.5, () => { const a = s.shot('front'); s.cut({ ...a, p: a.p.clone().add(new THREE.Vector3(2.8, 0.1, 3.4)), fov: 58, wide: 84 }); }); if (!ok) return; const road = cars(s); if (road) road.hold = false; passers(s).open('rush'); s.title('That night', 'Nobody in the building is asleep');
  const long = s.calm ? 5 : 12, go = overnight({ day: 0, hour: 16.5 }, { day: 1, hour: 8.67 }, day); void s.glide({ ...s.shot('front'), fov: 58, wide: 84 }, long, ease.io); await s.reel.move(long, (u) => { const n = go(u); s.day = n.day; s.hour = n.hour; s.world.at(n.day, n.hour); }, ease.line); passers(s).open('morning'); await s.reel.wait(0.6);
}

/** It's over. Whoever it went well for holds on to somebody at the foot of the steps, whoever it didn't stands a little way off, and you see less and less of them and more and more of the building. */
export async function home(s: FilmSet, c: GavelCase, guilty: boolean, at_once = false) {
  const end: Shot = { ...shot([3.6, 6.4, 7.5], [0.2, 9.4, -26], 50, 78) }, far = 1.35;
  const ok = await s.cutTo('street', 1, LEAVING, () => {
    s.cut(at_once ? end : shot([0.7, 1.72, -7.9], [-1.5, 1.42, -12.2], 34, 52)); passers(s).open('leaving'); s.world.exposure = DUSK; s.here!.level({ lamps: 1, flood: 1, shops: 1 });
    const G = ground(s), put = (id: string | undefined, x: number, z: number, yaw: number) => { const p = id ? s.person(id, [x, G(x, z), z, yaw]) : null; if (p) { p.table(null); p.bind(false); p.hold(null); p.keep(null); p.look(null); } return p; }, find = (...roles: string[]) => c.people.filter((p) => roles.includes(p.role) && !p.dead && s.looks.has(p.id)).map((p) => p.id);
    // The people it was about, and whoever stood beside them. Exactly as much of the one as of the other
    const [won, lost] = guilty ? [[...find('family'), ...find('state')], [...find('defence')]] : [[...find('defendant'), ...find('defence')], [...find('family'), ...find('state')]];
    const apart = at_once ? 0.29 : 0.95, A = put(won[0], -1.67 - apart / 2, -12.2, at_once ? 90 : 80), B = put(won[1], -1.67 + apart / 2, at_once ? -12.2 : -12.25, at_once ? -90 : -95); if (A && B) { A.feel('relief', 1); B.feel('relief', 0.7); if (at_once) { A.keep('embrace', B); B.keep('embrace', A); } else void s.life.wait(0.9).then(() => A.embrace(s.life, B)); }
    const C = put(lost[0], 2.5, -12.5, 25), D = put(lost[1], 2.5 + far * 0.5, -12.2, -50); if (C) { C.feel(guilty ? 'weary' : 'grief', 0.9); if (!guilty) C.keep('slump'); } if (C && D) { D.feel('weary', 0.7); D.keep('comfort', C); }
  }, at_once); if (!ok) return; const road = cars(s); if (road) road.hold = false; s.sound.people(1.6); if (at_once) { breathe(s, end, 0.4, 60); return; }
  s.title('Rumour County Courthouse', 'Nearly half past four'); await s.glide(shot([0.95, 1.8, -7.2], [-1.35, 1.45, -12.2], 34, 52), 3, ease.soft); await s.glide(end, s.calm ? 2 : 6.5, ease.io); breathe(s, end, 0.4, 60);
}
/** Early enough that a summer sun is still up, late enough that in winter the lamps are coming on. */
export const LEAVING = 16.45; /** The picture is taken brighter than the evening is: there are faces to see. In stops. */ const DUSK = 1.35;

type Hour = 'morning' | 'day' | 'rush' | 'leaving';
interface Crowded { open(what: Hour): void }
const made = new WeakMap<FilmSet, Crowded>();
/** People with somewhere to be. A dozen of them, round and round, never two alike in the picture at once. They have a reel of their own, so skipping a scene doesn't hurry them along. */
export function passers(s: FilmSet): Crowded {
  const have = made.get(s); if (have) return have; const N = s.calm ? 6 : 11, who = party(Array.from({ length: N }, (_, i) => ({ id: `gavel-street-${s.o.c.id}-${i}`, words: i % 3 === 0 ? 'coat' : '' })), { set: 'street' }), ids = who.map((p, i) => { s.looks.set(`passer${i}`, p); return `passer${i}`; }); let mode: Hour = 'day', turn = 0; const r = (a: number, b: number) => a + Math.random() * (b - a);
  /** The same way, with a corner wherever the ground changes slope, so nobody walks through the steps. */
  const overSteps = (path: P3[]): P3[] => { const G = ground(s), knots = (s.extra<[number, number][]>('ground') ?? []).map((k) => k[0]), out: P3[] = [path[0]]; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; knots.filter((z) => (z - a[2]) * (z - b[2]) < -1e-6).sort((p, q) => Math.abs(p - a[2]) - Math.abs(q - a[2])).forEach((z) => { const x = a[0] + ((b[0] - a[0]) * (z - a[2])) / (b[2] - a[2]); out.push([x, G(x, z), z]); }); out.push(b); } return out; };
  /** What's left of a way after a share of it has been walked. */
  const rest = (path: P3[], share: number): P3[] => { const len = path.map((p, i) => (i ? Math.hypot(p[0] - path[i - 1][0], p[2] - path[i - 1][2]) : 0)); let go = len.reduce((a, b) => a + b, 0) * share; for (let i = 1; i < path.length; i++) { if (go < len[i]) { const k = go / len[i], a = path[i - 1], b = path[i]; return [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], ...path.slice(i)]; } go -= len[i]; } return path.slice(-2); };
  // At the end, the foot of the steps belongs to the people it was about. Everybody else leaves by the sides or passes over the road
  const walk = async (id: string, i: number) => {
    const mine = turn; let first = true;
    while (mine === turn) {
      if (s.where !== 'street') return; const G = ground(s), side = Math.random() < 0.5 ? 1 : -1, up = mode === 'morning' ? Math.random() < 0.45 : mode === 'leaving' ? Math.random() < 0.85 : false, p = s.person(id) as Walker | null; if (!p) return; await p.dressed; if (mine !== turn || s.where !== 'street') return; const y = (x: number, z: number): P3 => [x, G(x, z), z], haste = mode === 'rush' ? r(0.2, 0.6) : r(0, 0.35);
      if (up) { const x = mode === 'leaving' ? side * r(4.6, 6.2) : r(-6, 6), doors = [y(x * 0.15, -29.5), y(x * 0.4, -22.5), y(x, -14.6)], far = [y(x + side * 9, -10.8), y(side * 30, r(-10.9, -9.7))], way = overSteps(mode === 'leaving' ? [...doors, ...far] : [...far.reverse(), ...doors.reverse()]), path = first ? rest(way, r(0.02, 0.75)) : way; p.put(...path[0], Math.atan2(path[1][0] - path[0][0], path[1][2] - path[0][2])); await p.walk(s.life, path.slice(1), { haste }); p.into(null); }
      else { const near = mode === 'leaving' || Math.random() < 0.35, z = near ? r(6.6, 8.4) : r(-11.6, -7.4), x0 = first ? r(-20, 20) : -side * r(27, 33); p.put(...y(x0, z), side > 0 ? 90 * RAD : -90 * RAD); await p.walk(s.life, [y(side * 32, z + r(-0.6, 0.6))], { haste }); p.into(null); }
      first = false; await s.life.wait(r(0.5, 5));
    }
  };
  const out: Crowded = { open(what) { mode = what; turn++; ids.forEach((id, i) => void walk(id, i)); } }; made.set(s, out); return out;
}
