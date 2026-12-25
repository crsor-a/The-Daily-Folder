// People who fish (docs/character-engine.md ▸ Fishing): sitting on an edge, holding a rod, and carrying things there and back.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import * as THREE from 'three';
import { alike, ALIKE, mark, party, style } from '../src/people';
import { LAKE } from '../src/people/outdoors';
import { bodily } from '../src/people/angler';
import { DOOR, getIn, getOut, ride, type Seat } from '../src/people/car';
import { COUNT } from '../src/people/bones';
import { joints } from '../src/people/fingers';
import { makeBody } from '../src/people/body';
import { SPAN } from '../src/people/ledge';
import { Puppet } from '../src/people/puppet';
import type { Rod } from '../src/people/rod';
import { Reel } from '../src/voxel/film';
import { Cast, type Body, type Person, type Pose } from '../src/voxel/walkers';
import type { Place } from '../src/voxel/place';
import type { Sitter } from './fixtures/still-life';

const sitters = (JSON.parse(fs.readFileSync('tests/fixtures/still-life.json', 'utf8')) as { s: Sitter }[]).map(({ s }) => ({ ...s, bones: { ...s.bones, fingers: joints(makeBody(s.shape)) } }));
type Who = { id: string; n: number };
class Bones implements Body {
  object = new THREE.Group(); U = { uBones: { value: Array.from({ length: COUNT * 3 }, () => new THREE.Vector4()) }, uFace: { value: Array.from({ length: 11 }, () => new THREE.Vector4()) }, uSway: { value: new THREE.Vector4() } }; pup: Puppet; step: number; pace: number; size: { tall: number; front: number; back: number };
  constructor(readonly s: Sitter) { this.pup = new Puppet(s.bones, s.shape, s.manner, s.build, s.seed); this.step = this.pup.step; this.pace = s.manner.pace; this.size = { tall: s.shape.height, front: s.build.front, back: s.build.back }; }
  update(p: Pose, _l: unknown, dt: number) { this.object.updateMatrixWorld(); this.pup.update(p, this.object, dt, this.U as never); }
  where(b: string) { return this.object.localToWorld(this.pup.joint(b as 'footL')); }
  heldAt() { return new THREE.Matrix4().multiplyMatrices(this.object.matrixWorld, this.pup.held); }
  rodAt(out: THREE.Matrix4) { return this.pup.rodSeen ? out.multiplyMatrices(this.object.matrixWorld, this.pup.rod) : null; }
  dispose() {}
}
async function stage(n: number) {
  const place = { kind: 'room', group: new THREE.Group(), room: { lightAt() {} } } as unknown as Place, cast = new Cast<Who>(null as never, async (w) => new Bones(sitters[w.n]) as unknown as Body); cast.lively = true; (cast as unknown as { shades: unknown }).shades = { make: () => new THREE.Object3D(), dispose() {} };
  const reel = new Reel(), who = Array.from({ length: n }, (_, i) => cast.person({ id: `${i}`, n: i }, place)); await Promise.all(who.map((p) => p.dressed));
  const run = async (s: number, each: () => void = () => {}) => { for (let t = 0; t < s; t += 1 / 60) { reel.tick(1 / 60); for (let i = 0; i < 4; i++) await Promise.resolve(); cast.tick(1 / 60); each(); } }; return { cast, reel, who, run, body: (p: Person<Who>) => p.body as unknown as Bones };
}
const local = (p: Person<Who>, v: THREE.Vector3) => v.sub(p.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), -p.yaw);
const fine = (b: Bones) => b.U.uBones.value.every((v) => [v.x, v.y, v.z, v.w].every((n) => Number.isFinite(n) && Math.abs(n) < 60));
/** A stand-in for a rod: only what a holder asks of it. */
const stick = (turn = { a: 0 }) => ({ float: new THREE.Vector3(), knob: (o: THREE.Vector3) => o.set(-0.056, -0.08 - 0.041 * Math.cos(turn.a), 0.012 + 0.041 * Math.sin(turn.a)) }) as unknown as Rod;

describe('sitting on an edge', () => {
  it('rests on the wood with both legs over the side, swinging, and never through it', async () => {
    const { who, run, body } = await stage(6); who.forEach((p, i) => { p.put(i * 3, 0.62, 0.1, Math.PI); p.ledge(); }); await run(1); const low = who.map(() => [9, 9]), high = who.map(() => [-9, -9]);
    await run(25, () => who.forEach((p, i) => { const b = body(p), hip = local(p, b.where('thighL')); expect(hip.y).toBeGreaterThan(0.06); expect(hip.y).toBeLessThan(0.15); (['footL', 'footR'] as const).forEach((f, j) => { const a = local(p, b.where(f)); expect(a.y, 'hangs').toBeLessThan(-0.2); expect(a.y - b.s.bones.at.footL[1], 'the sole is above the water').toBeGreaterThan(-0.62); expect(a.z, 'clear of the edge').toBeGreaterThan(0.1); low[i][j] = Math.min(low[i][j], a.z); high[i][j] = Math.max(high[i][j], a.z); }); }));
    low.forEach((l, i) => l.forEach((v, j) => { const swing = high[i][j] - v; expect(swing, `${i}`).toBeGreaterThan(0.03); expect(swing, `${i}`).toBeLessThan(0.36); }));
  }, 30000);
  it('sits down and gets up without a foot in the deck or a jump', async () => {
    const { who, run, reel, body } = await stage(6); who.forEach((p, i) => p.put(i * 3, 0, 0, 0)); await run(1); const was = who.map((p) => ['hips', 'footL', 'footR', 'handL', 'handR'].map((b) => body(p).where(b))), check = () => who.forEach((p, i) => { ['hips', 'footL', 'footR', 'handL', 'handR'].forEach((b, j) => { const v = body(p).where(b); expect(v.distanceTo(was[i][j]), `${i} ${b}`).toBeLessThan(0.1); was[i][j].copy(v); if (b.startsWith('foot') && local(p, v.clone()).z < 0.06) expect(v.y, `${i}: ${b} is on the wood or above it`).toBeGreaterThan(sitters[i].bones.at.footL[1] - 0.012); }); });
    let down = false, up = false; void Promise.all(who.map((p) => p.settle(reel, 'ledge'))).then(() => (down = true)); await run(SPAN + 0.3, check); expect(down).toBe(true); void Promise.all(who.map((p) => p.rise(reel))).then(() => (up = true)); await run(SPAN + 0.6, check); expect(up).toBe(true); who.forEach((p, i) => { expect(p.pose.gait).toBe('stand'); expect(body(p).where('footL').y).toBeCloseTo(sitters[i].bones.at.footL[1], 1); });
  }, 30000);
});
describe('a rod in somebody’s hands', () => {
  it('stays in the right hand, points out over the water, and is wound with the left', async () => {
    const { who, run, reel, body } = await stage(6), turn = { a: 0 }, rod = stick(turn), m = new THREE.Matrix4(), v = new THREE.Vector3(); who.forEach((p, i) => { p.put(i * 3, 0, 0, 0); p.ledge(); const a = bodily(p); expect(bodily(p)).toBe(a); expect(a.rodAt(m)).toBeNull(); a.takes(rod); }); await run(1.5);
    who.forEach((p) => bodily(p).strain(0.2, true)); let off = 0; await run(4, () => { turn.a += 0.12; }); await run(2, () => { turn.a += 0.12; who.forEach((p) => { const b = body(p), M = bodily(p).rodAt(m)!; expect(M).not.toBeNull(); expect(v.setFromMatrixPosition(M).distanceTo(b.where('handR'))).toBeLessThan(0.16); expect(v.set(0, 0, -1).transformDirection(M).z, 'ahead').toBeGreaterThan(0.4); expect(Math.abs(new THREE.Vector3(...M.elements.slice(0, 3)).length() - 1)).toBeLessThan(1e-6); if (!b.s.build.cape) off = Math.max(off, rod.knob(v).applyMatrix4(M).distanceTo(b.where('handL'))); }); }); expect(off, 'a hand’s length from the knob').toBeLessThan(0.21);
    for (const g of ['cast', 'reel in', 'look up', 'glance', 'lift the catch', 'stow'] as const) { who.forEach((p) => void p.do(reel, g)); await run(4, () => who.forEach((p) => { if (!fine(body(p))) throw new Error(g); })); }
    who.forEach((p) => bodily(p).takes(null)); await run(0.1); who.forEach((p) => expect(bodily(p).rodAt(m)).toBeNull());
  }, 30000);
  it('goes back over the shoulder and lets go once, on the way forward', async () => {
    const { who, run, reel } = await stage(3), m = new THREE.Matrix4(), d = new THREE.Vector3(); for (const p of who) { p.put(Number(p.who.id) * 3, 0, 0, 0); p.ledge(); bodily(p).takes(stick()); } await run(1); const told = [0, 0, 0], back = [1, 1, 1]; let done = 0; who.forEach((p, i) => void bodily(p).swing(reel, () => { told[i]++; }).then(() => done++));
    await run(2.2, () => who.forEach((p, i) => { bodily(p).rodAt(m); d.set(0, 0, -1).transformDirection(m); if (!told[i]) back[i] = Math.min(back[i], d.z); })); expect(told).toEqual([1, 1, 1]); expect(done).toBe(3); back.forEach((z) => expect(z).toBeLessThan(-0.4));
  });
  it('can be skipped, and still lets go', async () => { const { who: [p], run, reel } = await stage(1); p.ledge(); bodily(p).takes(stick()); await run(0.5); let n = 0; void bodily(p).swing(reel, () => n++); await run(0.1); reel.skip(); await run(0.1); expect(n).toBe(1); });
});
describe('two people side by side', () => {
  it('glance at each other, whichever side they are on', async () => {
    const { who: [a, b], run, reel, body } = await stage(2); a.put(-0.62, 0, 0, 0); b.put(0.62, 0, 0, 0); a.ledge(); b.ledge(); await run(1); void a.do(reel, 'glance'); void b.do(reel, 'glance'); await run(1.3); const turned = (p: Person<Who>) => { const q = (body(p).pup as unknown as { q: { head: THREE.Quaternion } }).q.head; return new THREE.Vector3(0, 0, 1).applyQuaternion(q).x; }; expect(turned(a)).toBeGreaterThan(0.5); expect(turned(b)).toBeLessThan(-0.5); await run(2.5); expect(a.pose.act).toBe(null); expect(Math.abs(turned(a))).toBeLessThan(0.5);
  });
  it('put away what they hold: the hand is empty once it’s in the box', async () => { const { who: [p], run, reel } = await stage(1); p.ledge(); p.hold('coffee'); await run(1); let at: THREE.Matrix4 | null = null; void p.do(reel, 'stow', { moment: (m) => { at = m; } }); await run(1); expect(p.pose.holds).toBe('coffee'); await run(1); expect(p.pose.holds).toBe(null); expect(at).not.toBeNull(); expect(Math.abs(local(p, new THREE.Vector3().setFromMatrixPosition(at!)).x)).toBeGreaterThan(0.25); });
});
describe('a car', () => {
  const seat: Seat = [4, 0.55, -7, 30], turn = (30 * Math.PI) / 180, beside = (door: number): Seat => [4 + Math.cos(turn) * 0.95 * door, 0, -7 - Math.sin(turn) * 0.95 * door, 30];
  /** Across the car from the middle of the seat, towards the door; and up. */
  const across = (v: THREE.Vector3, door: number) => ((v.x - 4) * Math.cos(turn) - (v.z + 7) * Math.sin(turn)) * door;
  const crown = (b: Bones) => { const q = (b.pup as unknown as { q: { head: THREE.Quaternion } }).q.head, up = b.s.shape.height - b.s.bones.at.head[1]; return b.object.localToWorld(b.pup.joint('head').add(new THREE.Vector3(0, up, 0.03).applyQuaternion(q))); };
  for (const door of [1, -1]) it(`out and back in on ${door > 0 ? 'their left' : 'their right'}: under the roof, over the sill, and no jumps`, async () => {
    const { who, run, reel, body } = await stage(6); who.forEach((p) => ride(p, seat)); await run(0.5); const names = ['hips', 'footL', 'footR', 'handL', 'handR', 'head'], was = who.map((p) => names.map((b) => body(p).where(b)));
    let worst = 0, least = 9; const check = () => who.forEach((p, i) => { const b = body(p); if (!fine(b)) throw new Error('lost'); names.forEach((n, j) => { const v = b.where(n), d = v.distanceTo(was[i][j]); if (d > 0.12) throw new Error(`${i} ${n} jumps ${d.toFixed(3)} at ${p.pose.car?.k ?? p.pose.gait}`); was[i][j].copy(v); if (n.startsWith('foot')) { const s = v.y - b.s.bones.at.footL[1], x = across(v, door); least = Math.min(least, s); if (Math.abs(x - 0.43) < 0.03 && p.pose.car) expect(s, `${i}: ${n} over the sill`).toBeGreaterThan(0.36); } }); const c = crown(b); if (across(c, door) < 0.38 && p.pose.car) worst = Math.max(worst, c.y); });
    let out = 0; who.forEach((p) => void getOut(reel, p, seat, beside(door)).then(() => out++)); await run(DOOR + 2.6, check); expect(out).toBe(6); expect(worst, 'under the roof').toBeLessThan(1.45); expect(least, 'above the ground').toBeGreaterThan(-0.02);
    who.forEach((p) => { expect(p.pose.gait).toBe('stand'); expect(p.at.distanceTo(new THREE.Vector3(...(beside(door).slice(0, 3) as [number, number, number])))).toBeLessThan(0.03); expect(Math.abs(Math.atan2(Math.sin(p.yaw - turn), Math.cos(p.yaw - turn)))).toBeLessThan(0.05); });
    let inside = 0; who.forEach((p) => void getIn(reel, p, seat, beside(door)).then(() => inside++)); await run(DOOR + 2.8, check); expect(inside).toBe(6); expect(worst).toBeLessThan(1.45); who.forEach((p) => { expect(p.pose.car!.k).toBe(0); expect(p.at.distanceTo(new THREE.Vector3(4, 0, -7))).toBeLessThan(0.001); });
  }, 40000);
  it('can be skipped, and carries them along', async () => { const { who: [p], run, reel, body } = await stage(1); ride(p, seat, { wheel: true }); await run(0.6); expect(body(p).where('handL').y).toBeGreaterThan(0.75); ride(p, [9, 1.55, 3, 90], { wheel: true }); await run(0.05); expect(body(p).where('hips').distanceTo(new THREE.Vector3(9, 1.6, 3))).toBeLessThan(0.25); void getOut(reel, p, seat, beside(1)); await run(0.3); reel.skip(); await run(0.4); expect(p.pose.gait).toBe('stand'); expect(p.pose.car).toBe(null); });
});

describe('dressed for the lake', () => {
  const folk = (cold: number, wet = 0, n = 40, day = 'd') => party(Array.from({ length: n }, (_, i) => ({ id: `${day}${i}` })), { set: 'lake', cold, wet });
  const share = (all: ReturnType<typeof folk>, f: (o: ReturnType<typeof folk>[number]['outfit']) => unknown) => all.filter((p) => f(p.outfit)).length / all.length, bare = (o: ReturnType<typeof folk>[number]['outfit']) => o.trousers?.cut === 'shorts' || (!o.trousers && !o.tights);
  it('has at least 25 looks, all with their weather, and something for every degree of it, wet or dry', () => {
    expect(LAKE.length).toBeGreaterThanOrEqual(25); for (const l of LAKE) { expect(l.cold, l.name).toBeDefined(); expect(l.cold![0]).toBeLessThan(l.cold![1]); }
    for (let c = 0; c <= 1.001; c += 0.05) for (const side of [0, 1]) expect(LAKE.filter((l) => l.cold![0] <= c + 1e-6 && l.cold![1] >= c - 1e-6 && l.w[side] > 0).length, `${c}`).toBeGreaterThan(2);
  });
  it('is a T-shirt in July and a parka and mittens in January', () => {
    const july = folk(0), jan = folk(1), autumn = folk(0.5);
    expect(share(july, (o) => o.coat || o.gloves || o.scarf?.kind === 'wrap')).toBe(0); expect(share(july, bare)).toBeGreaterThan(0.1);
    expect(share(jan, (o) => o.coat)).toBe(1); expect(share(jan, (o) => o.gloves)).toBe(1); expect(share(jan, (o) => o.gloves?.mitt)).toBeGreaterThan(0.4); expect(share(jan, (o) => o.hat)).toBe(1); expect(share(jan, bare)).toBe(0); expect(share(autumn, (o) => o.gloves)).toBeLessThan(0.1); expect(share(autumn, bare)).toBe(0);
    for (const all of [july, jan, autumn]) expect(share(all, (o) => ['heels', 'platforms', 'court shoes'].includes(o.shoes.kind) || o.bag)).toBe(0);
  });
  it('is made for rain when it rains', () => { const rain = (o: ReturnType<typeof folk>[number]['outfit']) => o.coat?.fabric === 'nylon' || o.worn?.some((w) => w.kind === 'waders' || (w.kind === 'bib' && w.fabric === 'nylon')) || (o.coat?.fabric === 'canvas'); expect(share(folk(0.5, 1), rain)).toBeGreaterThan(0.75); expect(share(folk(0.5, 1), rain)).toBeGreaterThan(share(folk(0.5, 0), rain) + 0.25); });
  it('dresses somebody described for the cold too, and leaves what was asked for', () => { const p = style('x', 'woman, 30, red dress, straw hat', { set: 'lake', cold: 1 }), q = style('x', 'man, no gloves, no hat, blue jeans', { set: 'lake', cold: 1 }); expect(p.outfit.dress).toBeDefined(); expect(p.outfit.hat?.kind).toBe('straw hat'); expect(p.outfit.coat).toBeDefined(); expect(p.outfit.tights).toBeDefined(); expect(q.outfit.gloves).toBeUndefined(); expect(q.outfit.hat).toBeUndefined(); });
  it('is never the same pair twice in a year', () => { const seen = new Set<string>(); for (let i = 0; i < 365; i++) { const pair = folk(0.5 - 0.5 * Math.cos((i / 365) * Math.PI * 2), i % 4 ? 0 : 1, 2, `2026-${i}-`), k = JSON.stringify(pair.map((p) => p.outfit)); expect(seen.has(k)).toBe(false); seen.add(k); expect(alike(mark(pair[0]), mark(pair[1]))).toBeLessThan(ALIKE); } }, 60000);
  it('is the same people whenever it is asked again', () => expect(JSON.stringify(folk(0.4, 0, 2))).toBe(JSON.stringify(folk(0.4, 0, 2))));
});
