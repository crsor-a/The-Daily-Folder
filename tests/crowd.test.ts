// A room full of people (docs/character-engine.md ▸ A crowd): light enough, and it does the three things a courtroom needs.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { party, style } from '../src/people';
import { sculpt, type Sculpt } from '../src/people/sculpt';
import type { Place } from '../src/voxel/place';
import { roomUniforms } from '../src/voxel/material';
import { Crowd, type Spot } from '../src/people/crowd';

vi.mock('../src/people/studio', () => { let one: Sculpt | null = null; return { openStudio: () => () => {}, commission: async () => (one ??= sculpt(style('everyman', 'man, 40s, navy wool suit, no bag'), 'crowd')) }; });
interface Inside { who: { spot: Spot; pose: { gait: string; gaze: THREE.Vector3 | null; doing?: string | null; talk: number }; at: THREE.Vector3; box: THREE.Object3D }[] }
async function room(n = 40) {
  const spots: Spot[] = Array.from({ length: n }, (_, i) => ({ at: [(i % 2 ? 1 : -1) * (1.3 + 0.7 * (Math.floor(i / 2) % 5)), 0, -12.6 - 1.8 * Math.floor(i / 10), 0], sits: true, side: i % 2 ? 'defence' : 'state' })), place = { kind: 'room', group: new THREE.Group(), room: { U: roomUniforms(), head: { groups: [] }, lightAt() {} } } as unknown as Place, c = new Crowd(null, { id: 'test', spots, people: [style('everyman')] }); c.into(place); await c.ready; const who = (c as unknown as Inside).who, run = (s: number, each: () => void = () => {}) => { for (let t = 0; t < s; t += 1 / 60) { c.tick(1 / 60); each(); } }; return { c, who, run };
}
const side = (w: Inside['who'], s: string) => w.filter((o) => o.spot.side === s);

describe('a crowd', () => {
  it('fits forty-five different people into its budget', () => { const some = party(Array.from({ length: 5 }, (_, i) => ({ id: `budget-${i}`, words: 'no cane' }))).map((p) => sculpt(p, 'crowd').built), mean = (f: (b: (typeof some)[0]) => number) => some.reduce((a, b) => a + f(b), 0) / some.length; expect(mean((b) => b.hulls[0].index.length / 3) * 45).toBeLessThan(130000); expect((mean((b) => b.blocks.byteLength + b.bricks.byteLength + b.index.byteLength * 2 + b.hulls[0].near.length * 31 + b.hulls[0].index.length * 4) * 45) / 1e6).toBeLessThan(30); }, 40000);
  it('is drawn a few neighbours at a time, and roughly for shadows and reflections', async () => {
    const { c } = await room(20), all = c.mesh.children as THREE.Mesh[]; expect(c.stats.people).toBe(20); expect(all.length).toBeLessThanOrEqual(4); expect(all.every((m) => (m.material as THREE.Material).visible)).toBe(true); const drawn = () => all.reduce((n, m) => n + m.geometry.drawRange.count / 3, 0), cam = new THREE.PerspectiveCamera(), aim = () => all.forEach((m) => m.onBeforeRender(null!, null!, cam, m.geometry, null!, null!));
    aim(); expect(drawn()).toBe(c.stats.triangles); cam.name = 'mirror'; aim(); expect(drawn()).toBeLessThan(c.stats.triangles * 0.62); expect(drawn()).toBeGreaterThan(c.stats.triangles * 0.2);
  }, 20000);
  it('turns every head towards the doors, one after another', async () => {
    const { c, who, run } = await room(); run(0.5); const when = new Map<unknown, number>(); let t = 0; c.look(new THREE.Vector3(0, 1.7, -26.5)); run(2.2, () => { t += 1 / 60; for (const o of who) if (o.pose.gaze && !when.has(o)) when.set(o, t); }); expect(when.size).toBe(who.length); const v = [...when.values()].sort((a, b) => a - b); expect(v[v.length - 1] - v[0]).toBeGreaterThan(0.45); expect(v[v.length - 1]).toBeLessThan(1.7); expect(new Set(v.map((x) => x.toFixed(2))).size).toBeGreaterThan(12);
  }, 20000);
  it('lets two sides feel opposite things at the same strength', async () => {
    const { c, who, run } = await room(); run(0.5); c.mood('state', 'cheer'); c.mood('defence', 'dismay'); run(0.2); expect(who.filter((o) => o.pose.gait === 'stand').length, 'it spreads, it doesn’t snap').toBeLessThan(who.length * 0.35); run(3); const up = (s: string) => side(who, s).filter((o) => o.pose.gait === 'stand').length, busy = (s: string) => side(who, s).filter((o) => o.pose.doing || o.pose.talk).length; expect(up('state')).toBe(up('defence')); expect(up('state')).toBeGreaterThan(5); expect(Math.abs(busy('state') - busy('defence'))).toBeLessThanOrEqual(2);
  }, 20000);
  it('stands up together, over its own feet, and sits down again when it is quiet', async () => { const { c, who, run } = await room(); run(0.5); c.mood('state', 'stand'); c.mood('defence', 'stand'); run(1.7); expect(who.every((o) => o.pose.gait === 'stand')).toBe(true); run(1); for (const o of who) expect(o.box.position.z - o.at.z).toBeCloseTo(0.3, 2); c.mood('state', 'hush'); c.mood('defence', 'hush'); run(2.4); expect(who.every((o) => o.pose.gait === 'sit')).toBe(true); }, 20000);
});
