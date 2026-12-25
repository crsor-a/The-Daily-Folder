// The way home: something takes the line, somebody lands it, and one camera follows them from the water to the road without ever blinking.
import * as THREE from 'three';
import { getIn } from '../../../people';
import { DOCK, LOT, PARK, SIT, type P3 } from './layout';
import { file, OUT } from './opening';
import { FAR, WAY, type LakeSet } from './set';

/** From over the car park as they come out of the trees, and closer in by the time they've gone. */
const LOOK: P3 = [47, 29, 123], NEAR: P3 = [39.5, 17.5, 111], SPOT: P3 = [PARK.x + 1, LOT.y, PARK.z];
/** The two of them, from out over the water, with the lantern between them. k: which side the fish is on. */
const pair = (k: number) => ({ CLOSE: [k * 1.5, 1.5, -3.9] as P3, PAIR: [k * 0.12, 1.17, -0.1] as P3 });
/** The line goes tight. From your own eyes, whoever's line it is. */
export async function bite(s: LakeSet) {
  const R = s.reel, mine = s.luck === 'you', rod = s.rods[mine ? 0 : 1], E = s.eyes, side = mine ? s.side : s.other; E.look([mine ? 0 : side === 'left' ? 9 : -9, -5], 1.6); await R.wait(1.4); rod.nibble(0.7); await R.wait(0.9); rod.nibble(1); E.look(() => rod.float, 3, 40); await R.wait(0.8);
  if (!R.rushing) { s.sound.play('bite'); if (mine) { s.arms.start(0.5); E.bump(0.4); } } rod.bite(true); s.friend.feel(mine ? 'shock' : 'tense', 0.7); if (!mine) void s.friend.do(R, 'reel in'); await R.wait(2.1);
}
/** Out over the water, beside the dock, for the landing of it. */
export async function land(s: LakeSet) {
  const R = s.reel, mine = s.luck === 'you', who = mine ? s.you : s.friend, pal = mine ? s.friend : s.you, rod = s.rods[mine ? 0 : 1], idle = s.rods[mine ? 1 : 0], x = SIT[mine ? s.side : s.other][0], k = Math.sign(x), { CLOSE, PAIR } = pair(k); s.outside();
  void s.fly([{ at: 0, from: [k * 5.6, 2.1, -5.2], to: [k * 0.3, 0.95, -0.7], fov: 36 }, { at: 8.5, from: CLOSE, to: PAIR, fov: 33 }]); s.cut(); who.feel('tense', 0.8); pal.feel('tense', 0.5); pal.look(rod.float); if (!R.rushing) s.sound.play('splash', 0.7);
  const f = s.fish; await rod.land(R, f, 'hand'); who.feel('triumph', 1); pal.feel('amused', 1); pal.look(f.object.position); void pal.keep('applaud', who); if (!R.rushing) f.leap(0.8); await who.do(R, 'lift the catch'); pal.keep(null); await R.wait(0.5);
  await who.do(R, 'stow', { moment: () => { rod.free(); f.hide(); if (!R.rushing) s.sound.play('set', 0.8); } }); void idle.windIn(R, 0.7); await rod.windIn(R, 0.7); pal.look(null);
}
/** Up they get, and off home, in one shot from the edge of the water to far above the road. */
export async function home(s: LakeSet) {
  const R = s.reel, a = s.friend, b = s.you, w = [a, b], C = () => s.car.at, mid = () => a.at.clone().add(b.at).multiplyScalar(0.5), g = LOT.y + 0.03, car = s.car, k = Math.sign(SIT[s.luck === 'you' ? s.side : s.other][0]), { CLOSE, PAIR } = pair(k); car.put(PARK.x, PARK.z, PARK.yaw); car.lamps = 0; car.group.visible = true;
  const t = { up: 3.2, on: 13, trees: 20, lot: 31 }, up = s.fly([{ at: 0, from: CLOSE, to: PAIR, fov: 33 }, { at: t.up, from: [k * 6.2, 3.4, -6.4], to: () => mid().setY(1.4), fov: 38 }, { at: t.up + 6, from: [k * 6 + 2, 13, -9], to: mid, fov: 42 }, { at: t.on, from: () => mid().add(new THREE.Vector3(9, 34, 6)), to: mid, fov: 42 }, { at: t.trees, from: () => mid().add(new THREE.Vector3(12, 40, 16)), to: mid, fov: 42 }, { at: t.lot, from: LOOK, to: SPOT, fov: 38 }, { at: t.lot + 21, from: NEAR, to: SPOT, fov: 38 }]);
  // Rods away, boxes up, and the lantern off its hook
  const rise = async (p: typeof a, wait: number) => { await R.wait(wait); await p.rise(R); }; s.rods.forEach((r) => r.hold(null)); await Promise.all([rise(a, 0.2), rise(b, 0.5)]); s.gather(); a.hold('rods'); a.also('lantern'); s.bearer = a; b.hold('tackle box'); b.also('cool box'); if (!R.rushing) s.sound.play('set', 0.6); for (const p of w) p.feel('amused', 0.4);
  await file(s, w, 1.9, WAY.long * 0.4, { pace: 2, gap: 1.6 }); await R.wait(0.05); await file(s, w, WAY.long * 0.7, WAY.long - 1, { pace: 2, gap: 1.6 });
  const inside = async (p: typeof a, side: 'driver' | 'passenger') => { const by = car.beside(side), seat = car.seat(side); p.hold(null); p.also(null); await p.walk(R, [[(p.at.x + by[0]) / 2, g, (p.at.z + by[2]) / 2 + 0.2], [by[0], g, by[2]]], { pace: 2 }); if (!R.rushing) s.sound.play('latch', 0.6); await car.door(R, side, true); await getIn(R, p, seat, by); await car.door(R, side, false); if (!R.rushing) s.sound.play('door', 0.6); p.into(null); };
  const back = car.beside('boot'); await Promise.all(w.map((p, i) => p.walk(R, [[25.4, g, 88.4], [25.3, g, 92.4], [back[0] + (i ? -0.42 : 0.42), g, back[2]]], { pace: 2, to: Math.PI }))); await car.door(R, 'boot', true); await R.wait(0.35); s.bearer = null; for (const p of w) { p.hold(null); p.also(null); } await car.door(R, 'boot', false); if (!R.rushing) s.sound.play('boot', 0.7);
  await Promise.all([inside(a, 'driver'), inside(b, 'passenger')]); s.driving = true; await R.wait(0.6); car.lamps = 1; await R.wait(0.7); await up; const far = s.fly([{ at: 0, from: NEAR, to: SPOT, fov: 38 }, { at: 6, from: [62, 70, 214], to: C, fov: 43 }, { at: 14, from: FAR.from, to: FAR.to, fov: FAR.fov }]); const drive = car.drive(R, OUT, { speed: 15, stop: false }); await Promise.all([far, drive]); s.driving = false; car.group.visible = false; await R.wait(1.2);
}
export async function ending(s: LakeSet) { await bite(s); await land(s); await home(s); }
