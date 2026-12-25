// The way in: a car comes through the forest, two people carry their things down to the water, you find yourself behind one of them's eyes, and then the sky fills with aeroplanes.
import * as THREE from 'three';
import { getOut } from '../../../people';
import { Trip } from '../../../voxel/auto';
import { DOCK, EYE, line, LOT, PARK, ROAD, SIT, type P3 } from './layout';
import type { Lids } from './lids';
import { FAR, WAY, type LakeSet, type Walker } from './set';

const V = (p: P3) => new THREE.Vector3(...p), RAD = Math.PI / 180;
/** The road as the car drives it in: from away in the forest, off the end, and round into its place. */
const IN: [number, number][] = [...line(ROAD, 5).reverse().map(([x, , z]) => [x, z] as [number, number]).filter(([, z]) => z < 312), [44, 101.2], [36, 100], [30.6, 97.4], [28.3, 94.6], [PARK.x, PARK.z]];
/** And out again: backwards isn't something anybody wants to watch, so it swings round the end of the car park. It ends just past the bottom of the last picture. */
export const OUT: [number, number][] = [[PARK.x, PARK.z], [28.4, 90.2], [31, 88.2], [35.4, 88.6], [39.5, 92], [43.4, 97.4], [48, 101], ...line(ROAD, 5).slice(1).map(([x, , z]) => [x, z] as [number, number]).filter(([, z]) => z < 322)];

/** The first scene: from far above, and slowly down after the car. */
export async function arrive(s: LakeSet) {
  const car = s.car, C = () => car.at; car.put(...IN[0], Math.atan2(IN[1][0] - IN[0][0], IN[1][1] - IN[0][1])); s.driving = true; for (const p of [s.you, s.friend]) p.into(null); s.lake.water.hole = null; s.gather();
  const T = new Trip(IN, [1.3, -1.3], { speed: 23, from: 9, stop: true }).time; car.lamps = 'auto'; car.group.visible = true;
  void s.fly([{ at: 0, from: FAR.from, to: FAR.to, fov: FAR.fov }, { at: T * 0.3, from: [70, 142, 390], to: () => V(FAR.to).lerp(C(), 0.6), fov: 46 }, { at: T * 0.62, from: [84, 78, 236], to: C, fov: 42 }, { at: T * 0.86, from: [68, 40, 162], to: C, fov: 40 }, { at: T + 1, from: [54, 25, 124], to: [PARK.x, LOT.y + 0.8, PARK.z], fov: 36 }]);
  await car.drive(s.reel, IN, { speed: 23, from: 9, stop: true }); await s.reel.wait(0.3); s.driving = false;
}
/** Out they get, and round to the boot. */
export async function unload(s: LakeSet) {
  const car = s.car, R = s.reel, P = s.lake.place, [a, b] = [s.friend, s.you], play = (n: 'door' | 'latch' | 'boot' | 'set') => { if (!R.rushing) s.sound.play(n, 0.7); }; void s.fly([{ at: 0, from: [36.8, 8.5, 98.4], to: [28.2, 7.35, 91.8], fov: 40 }, { at: 6.6, from: [34.2, 8.2, 100.2], to: [27.6, 7.2, 93], fov: 38 }, { at: 12, from: [31, 8.35, 99.4], to: [26.8, 7.1, 88], fov: 42 }]); s.cut();
  const out = async (p: Walker, side: 'driver' | 'passenger', wait: number) => { p.into(P); p.hold(null); p.also(null); const seat = car.seat(side), by = car.beside(side); p.put(seat[0], seat[1], seat[2], seat[3] * RAD); await R.wait(wait); play('latch'); void car.door(R, side, true); await R.wait(0.35); await getOut(R, p, seat, by); void car.door(R, side, false).then(() => play('door')); };
  await Promise.all([out(a, 'driver', 0.2), out(b, 'passenger', 0.65)]); const back = car.beside('boot'), g = LOT.y + 0.03;
  await Promise.all([a.walk(R, [[back[0] + 1.75, g, back[2] - 1.4], [back[0] + 0.42, g, back[2]]], { to: Math.PI, pace: 1.9 }), b.walk(R, [[back[0] - 1.75, g, back[2] - 1.4], [back[0] - 0.42, g, back[2]]], { to: Math.PI, pace: 1.9 })]);
  play('latch'); await car.door(R, 'boot', true); await Promise.all([a.do(R, 'lean-in', { seconds: 1 }), b.do(R, 'lean-in', { seconds: 1.15 })]); a.hold('rods'); a.also('bucket'); b.hold('tackle box'); b.also('cool box'); play('set'); await R.wait(0.25); void car.door(R, 'boot', false).then(() => play('boot'));
  await Promise.all([a.walk(R, [[23.9, g, back[2] - 1.2], [24.2, g, 88.4], [26.2, LOT.y, 85.6]], { pace: 1.7 }), R.wait(0.4).then(() => b.walk(R, [[back[0] - 1.9, g, back[2] + 0.1], [23.2, g, 90.6], [24.6, g, 87.6]], { pace: 1.7 })), R.wait(3)]);
}
/** Both of them along the way between two places, one behind the other. from and to are metres from the end of the dock. */
export function file(s: LakeSet, [a, b]: Walker[], from: number, to: number, o: { gap?: number; pace?: number } = {}) { const way = Math.sign(to - from), gap = o.gap ?? 1.9, P = s.lake.place, go = (p: Walker, off: number, side: number) => { p.into(P); p.stand(); p.put(...WAY.at(from - way * off, side * way), WAY.yaw(from - way * off, way)); return p.walk(s.reel, WAY.part(from - way * off, to - way * off, side), { pace: o.pace }); }; return Promise.all([go(a, 0, 0.24), go(b, gap, -0.26)]); }

/** From straight above, down through the trees, and out over the water. */
export async function trail(s: LakeSet) {
  const a = s.friend, b = s.you, w = [a, b], mid = () => a.at.clone().add(b.at).multiplyScalar(0.5), M = new THREE.Vector3(), last = V([0, 0.6, 4]), follow = () => M.copy(mid());
  const down = file(s, w, 72, 62, { pace: 1.6 }), over = s.fly([{ at: 0, from: () => mid().add(new THREE.Vector3(5, 19, 9)), to: follow, fov: 40 }, { at: 4.4, from: () => mid().add(new THREE.Vector3(8, 27, 14)), to: follow, fov: 42 }, { at: 8.2, from: [22, 66, 62], to: [4, 0, 6], fov: 48 }, { at: 11.8, from: [11, 26, 30], to: last, fov: 46 }]); s.cut(); await down;
  // While the camera is looking at the lake they come out of the trees
  await s.reel.wait(0.2); const on = file(s, w, 11, 2.6, { pace: 1.55, gap: 1.5 }); await Promise.all([over, on]);
}
/** They sit, and the camera comes down round them, closer and closer, until it's looking out of one of them. */
export async function into(s: LakeSet, lids: Lids) {
  const { you, friend: pal } = s, at = SIT[s.side], R = s.reel, eye = V([at[0], at[1] + EYE - 0.02, at[2]]), head = () => { const h = you.body?.where?.('head'); return h ? eye.copy(h).add(new THREE.Vector3(0, 0.03, 0)) : eye; }, k = s.side === 'left' ? -1 : 1;
  const sit = async (p: Walker, side: 'left' | 'right', wait: number) => { await R.wait(wait); const to = SIT[side]; await p.walk(R, [[to[0], DOCK.deck, 1.1], [to[0], DOCK.deck, to[2]]], { to: Math.PI }); p.hold(null); p.also(null); await p.settle(R, 'ledge'); };
  const down = s.fly([{ at: 0, from: [11, 26, 30], to: [0, 0.6, 4], fov: 46 }, { at: 2.6, from: [20, 11, 4], to: [0, 0.9, 1], fov: 44 }, { at: 5.2, from: [9, 3.4, -11.5], to: [0, 1.1, 0.4], fov: 40 }, { at: 7.6, from: () => head().clone().add(new THREE.Vector3(k * -1.1, 0.12, -3.1)), to: head, fov: 36 }, { at: 9.8, from: () => head().clone().add(new THREE.Vector3(k * 0.03, 0.015, -0.42)), to: head, fov: 30 }]);
  await Promise.all([sit(you, s.side, 0), sit(pal, s.other, 0.5), down]); s.gather(); you.look(null); await lids.close(R, 0.26);
  s.settle(false); s.eyes.set([0, -10]); await R.wait(0.2); await lids.open(R, 0.75);
}
/** Two casts, and a little while of nothing at all. */
export async function cast(s: LakeSet) {
  const R = s.reel; s.eyes.look([s.side === 'left' ? -4 : 4, 6], 2.4); if (!R.rushing) s.sound.play('cast'); const one = s.rods[0].cast(R, s.spot(s.side), s.water); await R.wait(1.5); if (!R.rushing) s.sound.play('cast', 0.4); const two = s.rods[1].cast(R, s.spot(s.other), s.water); await one; s.eyes.look([0, -2], 1.6); await two; await R.wait(0.9); s.rods[1].nibble(0.6); await R.wait(1.1);
}
/** What goes over. Nobody will ever explain it. */
export async function sky(s: LakeSet) {
  const R = s.reel, pal = s.friend, E = s.eyes, side = s.side === 'left' ? -1 : 1, up = V([0, 60, -120]), jump = (k: number) => { if (R.rushing) return; E.bump(k); s.arms.start(k); for (const x of [-1, 1]) s.lake.water.ring(x * (1 + k), -5 - 4 * k, 0.8 * k); };
  const F = s.field, gaze = () => F.gaze;
  // Something low, felt in the boards before it's heard
  E.rumble(0.12); jump(0.25); await R.wait(1.1); E.rumble(0.35); jump(0.5); s.rods[0].nibble(1); await R.wait(0.5); const swarm = F.swarm(R, 17); await R.wait(0.7); jump(1); E.rumble(0.9); pal.look(up); void pal.do(R, 'look up'); pal.feel('shock', 0.8); E.look([0, 30], 1.6, 62); await R.wait(1.5); E.look(gaze, 1.5, 60); if (s.laden) void R.wait(2.5).then(() => s.avalanche()); await R.wait(4.6);
  // The two of you
  E.rumble(0.5); E.look(() => { const h = pal.body?.where?.('head'); return h ? up.copy(h) : up.set(pal.at.x, pal.at.y + EYE, pal.at.z); }, 3.4, 46); pal.look(E.at); void pal.do(R, 'glance', { at: s.you }); if (!R.rushing) s.sound.play('gasp', 0.7); await R.wait(2); pal.look(V([0, 70, -260])); void pal.do(R, 'look up'); E.look(gaze, 2.2, 56); await R.wait(4.4); E.rumble(0.25); E.look([side * -2, 15], 0.9, 54); await swarm; E.rumble(0); pal.feel('tense', 0.4);
  // And one comes back
  const back = F.turnBack(R, 8.5); await R.wait(0.4); E.look(gaze, 1.5, 44); await R.wait(6.8); pal.look(null); E.look([6, 6], 1.3, 46); await back; E.look([0, 6], 1.4);
}
export async function opening(s: LakeSet, lids: Lids) { await arrive(s); await unload(s); await trail(s); await into(s, lids); await cast(s); await sky(s); }
