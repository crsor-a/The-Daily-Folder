// People who act (docs/character-engine.md ▸ Directing people): everything they can be asked for works, feet never slide, faces stay believable, and nobody who hasn't been asked moves any differently than they used to.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import * as THREE from 'three';
import { DOINGS, FEELINGS, feltAs, GESTURES, momentOf, naturally, THINGS } from '../src/people/acting';
import { COUNT } from '../src/people/bones';
import { joints } from '../src/people/fingers';
import { makeBody } from '../src/people/body';
import { skinUniforms } from '../src/people/skin';
import { Puppet } from '../src/people/puppet';
import { Reel } from '../src/voxel/film';
import { Cast, type Body, type Person, type Pose } from '../src/voxel/walkers';
import type { Place } from '../src/voxel/place';
import { playScene, type Sitter } from './fixtures/still-life';

const saved = JSON.parse(fs.readFileSync('tests/fixtures/still-life.json', 'utf8')) as { s: Sitter; was: number[] }[], sitters = saved.map(({ s }) => { const b = makeBody(s.shape); return { ...s, bones: { ...s.bones, fingers: joints(b) } }; });
const uniforms = () => ({ uBones: { value: Array.from({ length: COUNT * 3 }, () => new THREE.Vector4()) }, uFace: { value: Array.from({ length: 11 }, () => new THREE.Vector4()) }, uSway: { value: new THREE.Vector4() } });
/** A body with bones and no blocks, on a bare floor. */
class Bones implements Body { object = new THREE.Group(); U = uniforms(); pup: Puppet; step: number; pace: number; size: { tall: number; front: number; back: number }; constructor(s: Sitter) { this.pup = new Puppet(s.bones, s.shape, s.manner, s.build, s.seed); this.step = this.pup.step; this.pace = s.manner.pace; this.size = { tall: s.shape.height, front: s.build.front, back: s.build.back }; } update(p: Pose, _l: unknown, dt: number) { this.object.updateMatrixWorld(); this.pup.update(p, this.object, dt, this.U as never); } where(b: string) { return this.object.localToWorld(this.pup.joint(b as 'footL')); } heldAt() { return new THREE.Matrix4().multiplyMatrices(this.object.matrixWorld, this.pup.held); } dispose() {} }
async function stage(n = 1, lively = true) {
  const place = { kind: 'room', group: new THREE.Group(), room: { lightAt() {} } } as unknown as Place, cast = new Cast<{ id: string; n: number }>(null as never, async (w) => new Bones(sitters[w.n]) as unknown as Body); cast.lively = lively; (cast as unknown as { shades: unknown }).shades = { make: () => new THREE.Object3D(), dispose() {} }; const reel = new Reel(), who = Array.from({ length: n }, (_, i) => cast.person({ id: `${i}`, n: i }, place)); await Promise.all(who.map((p) => p.dressed));
  const run = async (s: number, each: () => void = () => {}) => { for (let t = 0; t < s; t += 1 / 60) { reel.tick(1 / 60); for (let i = 0; i < 4; i++) await Promise.resolve(); cast.tick(1 / 60); each(); } }; return { cast, reel, who, run, bones: (p: Person<{ id: string; n: number }>) => p.body as unknown as Bones };
}
const finite = (b: Bones) => b.U.uBones.value.every((v) => [v.x, v.y, v.z, v.w].every((n) => Number.isFinite(n) && Math.abs(n) < 60)) && b.U.uFace.value.every((v) => [v.x, v.y, v.z, v.w].every(Number.isFinite));

describe('people nobody has asked to act', () => {
  it('move exactly as they did before anybody could', () => {
    for (const { s, was } of saved) { const now = playScene((q) => new Puppet(q.bones, q.shape, q.manner, q.build, q.seed) as never, s); let worst = 0, at = -1; now.forEach((v, i) => { const d = Math.abs(v - was[i]); if (d > worst) { worst = d; at = i; } }); expect(worst, `number ${at % 340} at moment ${Math.floor(at / 340)}`).toBeLessThan(2e-5); }
  });
});
describe('a body fresh from the studio', () => {
  it('hangs straight until it is told to move: no hem flies, no cheek flushes', () => { const U = skinUniforms({ index: new Uint16Array(1), bricks: new Uint32Array(4), blocks: new Uint16Array(4), regions: [] } as never, []); expect(U.uSway.value.toArray()).toEqual([0, 0, 0, 0]); expect(U.uFace.value[10].x + U.uFace.value[10].y).toBe(0); });
});
describe('directing people', () => {
  it('knows every gesture, how long it takes and when it lands', () => { for (const g of GESTURES) { expect(naturally(g), g).toBeGreaterThan(0.8); expect(naturally(g), g).toBeLessThan(5); expect(momentOf(g), g).toBeGreaterThan(0.1); expect(momentOf(g), g).toBeLessThan(0.7); } });
  it('can do everything standing, sitting, carrying and handcuffed, without a joint out of place', async () => {
    const { who, reel, run, bones } = await stage(6); for (const [i, p] of who.entries()) { p.put(i * 3, 0, 0); if (i % 2) p.sit(); if (i % 3 === 1) p.table(0.76); }
    let n = 0; for (const g of GESTURES) { for (const [i, p] of who.entries()) { p.hold(i === 4 ? THINGS[n % THINGS.length] : null); p.bind(i === 5); p.keep(i === 3 ? DOINGS[n % DOINGS.length] : null, who[2]); p.feel(FEELINGS[(n + i) % FEELINGS.length]); p.pose.talk = n % 2; void p.do(reel, g, { seconds: 0.5 }); } n++; await run(0.6, () => who.forEach((p) => { if (!finite(bones(p))) throw new Error(`${g}: ${p.who.id}`); })); }
  }, 30000);
  it('leans in to a table that is further off, as far as an arm allows', async () => {
    const { who: [near, far], run, bones } = await stage(2); [near, far].forEach((p, i) => { p.put(i * 3, 0, 0); p.sit(); p.bind(); }); near.table(0.75); far.table(0.75, 0.55); await run(3);
    const hand = (p: Person<{ id: string; n: number }>) => (bones(p).pup as unknown as { p: { handL: THREE.Vector3 } }).p.handL; expect(hand(near).z).toBeLessThan(0.45); expect(hand(far).z + 0.08, 'the palm is past the edge').toBeGreaterThan(0.55); expect(hand(far).z).toBeLessThan(0.85); for (const p of [near, far]) expect(Math.abs(hand(p).y - 0.79)).toBeLessThan(0.1);
  });
  it('keeps hanging hands outside a full skirt, and only for people who are being directed', async () => {
    const plain = sitters[0], full = { ...plain, manner: { ...plain.manner, hands: 'sides' as const }, build: { ...plain.build, bag: undefined, cape: false } }, wide: [number, number, number] = [0.3, 0.33, 0.36], away = async (skirt: [number, number, number] | undefined, lively: boolean) => { sitters[0] = { ...full, build: { ...full.build, skirt } }; try { const { who: [p], run, bones } = await stage(1, lively); p.put(0, 0, 0); await run(2); return Math.abs((bones(p).pup as unknown as { p: { handL: THREE.Vector3 } }).p.handL.x); } finally { sitters[0] = plain; } };
    const out = await away(wide, true); expect(out, 'the wrist is outside the cloth').toBeGreaterThan(wide[0]); expect(out).toBeGreaterThan((await away(undefined, true)) + 0.03); expect(await away(wide, false)).toBeCloseTo(await away(undefined, false), 9);
  });
  it('lands the palm on the desk and lets the paper go once', async () => {
    const { who, reel, run, bones } = await stage(6); for (const p of who) { p.table(0.76); let hit = 9; void p.do(reel, 'slam', { moment: () => { hit = 0; } }); await run(naturally('slam') * 0.5, () => { if (!hit) hit = Math.min(...(['handL', 'handR'] as const).map((h) => bones(p).where(h as never).y)); }); if (p.who.n !== 0 && p.who.n !== 1) expect(Math.abs(hit - 0.774), `person ${p.who.id}`).toBeLessThan(0.05); await run(1); }
    const p = who[4]; p.hold('folder'); await run(1); let told = 0, m: THREE.Matrix4 | null = null; void p.do(reel, 'hand-over', { moment: (x) => { told++; m = x; expect(p.pose.holds).toBe(null); } }); await run(2.2); expect(told).toBe(1); expect(new THREE.Vector3().setFromMatrixPosition(m!).y).toBeGreaterThan(0.7); expect(p.pose.act).toBe(null);
  });
  it('plants feet: whoever stands doesn’t slide, turning included', async () => {
    const { who, reel, run, bones } = await stage(6); for (const p of who) p.feel('tense'); await run(2); void Promise.all(who.map((p) => p.face(reel, 1.8, 0.7))); const last = who.map((p) => (['footL', 'footR'] as const).map((f) => bones(p).where(f as never)));
    await run(4, () => who.forEach((p, i) => (['footL', 'footR'] as const).forEach((f, j) => { const now = bones(p).where(f as never), was = last[i][j], low = Math.min(now.y, was.y) - sitters[i].bones.at.footL[1]; const slid = Math.hypot(now.x - was.x, now.z - was.z); if (low < 0.0005) expect(slid, `${i} ${f}`).toBeLessThan(0.012); last[i][j] = now; })));
  });
  it('hurries in, and stops where it was told, facing the way it was told', async () => {
    const { who, reel, run } = await stage(1), p = who[0]; p.put(0, 0, -5, 0); let done = false; void p.walk(reel, [[0, 0, -2], [1, 0, 0]], { haste: 1, to: 1 }).then(() => (done = true)); await run(4.5); expect(done).toBe(true); expect(p.at.distanceTo(new THREE.Vector3(1, 0, 0))).toBeLessThan(0.01); expect(Math.abs(p.yaw - 1)).toBeLessThan(0.05); expect(p.pose.gait).toBe('stand');
  });
  it('can be skipped at any moment', async () => { const { who, reel, run } = await stage(2), [a, b] = who; a.put(0, 0, -5, 0); b.hold('papers'); let moved = 0; void a.walk(reel, [[0, 0, 0]], { haste: 1, to: 0.5 }); void b.do(reel, 'hand-over', { moment: () => moved++ }); await run(0.3); reel.skip(); await run(0.2); expect(a.at.length()).toBeLessThan(0.01); expect(Math.abs(a.yaw - 0.5)).toBeLessThan(0.05); expect(moved).toBe(1); expect(b.pose.holds).toBe(null); });
});
describe('people left alone', () => {
  it('are never quite still, talking or listening, and never in step with each other', async () => {
    const { who, run, bones } = await stage(6); for (const [i, p] of who.entries()) { p.put(i * 3, 0, 0); p.sit(); if (i % 2) p.table(0.75, 0.6); if (i === 5) p.bind(); p.look(new THREE.Vector3(i * 3, 1.2, 2.2)); }
    await run(3); const parts = ['head', 'handL', 'handR'] as const, was = who.map((p) => parts.map((b) => bones(p).where(b as never))), gone = who.map(() => [0, 0, 0]), breath: number[][] = who.map(() => []);
    await run(12, () => who.forEach((p, i) => { breath[i].push((bones(p).pup as unknown as { air: number }).air); parts.forEach((b, j) => { const now = bones(p).where(b as never); gone[i][j] += now.distanceTo(was[i][j]); was[i][j].copy(now); }); }));
    gone.forEach((g, i) => { expect(g[0], `${i}: head`).toBeGreaterThan(0.06); expect(g[1] + g[2], `${i}: hands`).toBeGreaterThan(0.04); expect(g[0], `${i}: but calm`).toBeLessThan(2.5); });
    for (let i = 1; i < 6; i++) expect(Math.max(...breath[i].map((v, k) => Math.abs(v - breath[0][k]))), `${i} breathes in time with 0`).toBeGreaterThan(0.25);
    const still = gone.map((g) => g[0]); gone.forEach((g) => g.fill(0)); for (const p of who) p.pose.talk = 1; await run(12, () => who.forEach((p, i) => { const now = bones(p).where('head' as never); gone[i][0] += now.distanceTo(was[i][0]); was[i][0].copy(now); })); expect(gone.reduce((n, g) => n + g[0], 0), 'talking moves the body more than listening').toBeGreaterThan(1.3 * still.reduce((n, g) => n + g, 0));
  }, 30000);
  it('rest their hands on a table or in their lap, never in the wood', async () => {
    const { who, run, bones } = await stage(6); for (const [i, p] of who.entries()) { p.put(0, 0, 0, 0); p.sit(); p.table(0.75, 0.6); p.pose.talk = i % 2; } await run(3); let deep = 0; await run(40, () => { for (const p of who) for (const b of ['handL', 'handR'] as const) { const h = bones(p).where(b as never); if (h.z > 0.6 && h.y < 0.75) deep = Math.max(deep, 0.75 - h.y); } }); expect(deep).toBeLessThan(0.005);
  }, 30000);
  it('let go once when one hand-over takes the place of another', async () => {
    const { who: [p], reel, run } = await stage(1); p.hold('papers'); await run(1); void p.do(reel, 'hand-over'); await run(0.1); let m: THREE.Matrix4 | null = null; void p.do(reel, 'hand-over', { moment: (x) => { m = x; } }); await run(2.5); expect(m, 'the paper was still in the hand').not.toBeNull(); expect(p.pose.holds).toBe(null);
  });
});
describe('feelings', () => {
  it('are fourteen different things to look at', () => { const seen = FEELINGS.map((f) => JSON.stringify(feltAs(f))); expect(new Set(seen).size).toBe(FEELINGS.length); });
  it('arrive, pass, and never stare', async () => {
    for (const f of FEELINGS) { const { who, run, bones } = await stage(3); who.forEach((p) => { p.pose.still = true; p.feel(f); }); await run(3); for (const p of who) { const F = bones(p).U.uFace.value; expect(F[6].z, `${f}: lids`).toBeLessThanOrEqual(1.12); expect(F[6].z, `${f}: not asleep`).toBeGreaterThan(0.45); expect(Math.abs(F[7].y), f).toBeLessThanOrEqual(1.05); expect(F[7].x, `${f}: mouth`).toBeLessThan(0.95); expect(Math.abs(F[9].y), `${f}: one-sided`).toBeLessThan(0.75); p.feel('calm'); } await run(8); for (const p of who) { const F = bones(p).U.uFace.value; expect(F[10].x, `${f}: flush gone`).toBeLessThan(0.02); expect(F[5].z, `${f}: lips let go`).toBeLessThan(0.01); } }
  });
});
