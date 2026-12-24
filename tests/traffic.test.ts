// How traffic moves (src/voxel/drive.ts) and what the packed cars promise it. Nothing drawn.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { seeded } from '../src/games/tickets';
import { busy, Lane, onFoot, Path, type Point } from '../src/voxel/drive';

const LONG = [4.6, 5.1, 5.7], pick = (r: () => number) => ({ kind: 'saloon', paint: '#ffffff', long: LONG[Math.floor(r() * 3)] });
const lane = (seed: string, stops: number[] = []) => new Lane(120, 10, stops, pick, seeded(seed));
const gaps = (l: Lane) => l.cars.slice(1).map((c, i) => l.cars[i].s - l.cars[i].long / 2 - c.s - c.long / 2);

describe('driving', () => {
  it('never runs one car into another, quiet or busy, at an ordinary pace or with the clock racing', () => {
    for (const thick of [0.05, 0.5, 1, 3]) for (const dt of [1 / 60, 1 / 12, 0.4]) { const l = lane(`a${thick}`); l.fill(thick); for (let i = 0; i < 300 / dt; i++) { l.step(dt, thick, Math.floor(i * dt / 25) % 3 === 1); for (const g of gaps(l)) expect(g).toBeGreaterThan(0.5); } }
  });
  it('keeps to about the speed of the road, and its distance', () => {
    const l = lane('b'); l.fill(1); let n = 0, v = 0; for (let i = 0; i < 6000; i++) { l.step(1 / 30, 1, false); for (const c of l.cars) { v += c.v; n++; expect(c.v).toBeLessThan(11.2); } } expect(v / n).toBeGreaterThan(7); expect(n / 6000).toBeGreaterThan(1.5); expect(n / 6000).toBeLessThan(9);
  });
  it('waits at the line when held, with its brake lights on, and sets off again', () => {
    const l = lane('c', [80]); l.fill(1); for (let i = 0; i < 900; i++) l.step(1 / 30, 1, true);
    const queue = l.cars.filter((c) => c.s < 80); expect(queue.length).toBeGreaterThan(1); expect(l.cars.every((c) => c.s < 80)).toBe(true); const first = queue[0]; expect(first.v).toBeLessThan(0.1); expect(first.brake).toBeGreaterThan(0.9); expect(80 - first.s - first.long / 2).toBeGreaterThan(-0.4); expect(80 - first.s - first.long / 2).toBeLessThan(2.5);
    for (let i = 0; i < 300; i++) l.step(1 / 30, 1, false); expect(first.s).toBeGreaterThan(100); expect(first.brake).toBeLessThan(0.1);
  });
  it('is the same for everyone on the same day', () => { const run = () => { const l = lane('d'); l.fill(1); for (let i = 0; i < 600; i++) l.step(1 / 30, 1, false); return l.cars.map((c) => [c.s, c.long]); }; expect(run()).toEqual(run()); });
  it('is busiest at eight and half past five, and all but empty at three in the morning', () => { expect(busy(8)).toBe(1); expect(busy(17.5)).toBe(1); expect(busy(3)).toBeLessThan(0.1); expect(onFoot(3)).toBeLessThan(0.05); for (let h = 0; h < 24; h += 0.1) { expect(Math.abs(busy(h) - busy(h + 0.1))).toBeLessThan(0.07); expect(onFoot(h)).toBeGreaterThan(0); } expect(busy(24)).toBeCloseTo(busy(0)); });
});

describe('roads', () => {
  const at: Point = [0, 0, 0], d: Point = [0, 0, 0];
  it('measures a straight road exactly', () => { const p = new Path([[-60, 0, 2], [60, 0, 2]]); expect(p.long).toBeCloseTo(120); p.look(30, at, d); expect(at).toEqual([-30, 0, 2]); expect(d).toEqual([1, 0, 0]); p.look(125, at, d); expect(at[0]).toBeCloseTo(65); });
  it('goes through every point of a bend without a jolt', () => {
    const pts: Point[] = [[0, 0, 0], [20, 0, 0], [34, 0, 6], [40, 0, 20], [40, 0, 40]], p = new Path(pts); let before: Point | null = null; for (let s = 0; s <= p.long; s += 0.25) { p.look(s, at, d); expect(Math.hypot(...d)).toBeCloseTo(1, 3); if (before) expect(before[0] * d[0] + before[2] * d[2]).toBeGreaterThan(0.97); before = [...d]; }
    for (const q of pts) { let near = 9; for (let s = 0; s <= p.long; s += 0.05) { p.look(s, at, d); near = Math.min(near, Math.hypot(at[0] - q[0], at[2] - q[2])); } expect(near).toBeLessThan(0.1); }
  });
});

describe('the packed cars', () => {
  const b = zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../public/gavel/cars.bin'))), head = JSON.parse(b.toString('utf8', 8, 8 + b.readUInt32LE(4))) as { mats: string[]; cars: Record<string, { long: number; wide: number; tall: number; axles: number[]; head: Point; tail: Point }>; wheel: number; vols: { part: string }[] };
  it('has five shapes and a wheel, with their lamps at the right ends', () => {
    expect(Object.keys(head.cars).sort()).toEqual(['estate', 'official', 'saloon', 'taxi', 'van']); const parts = new Set(head.vols.map((v) => v.part)); expect(parts.has('wheel')).toBe(true);
    for (const [n, c] of Object.entries(head.cars)) { expect(parts.has(n)).toBe(true); expect(c.head[2]).toBeGreaterThan(c.long / 2 - 0.4); expect(c.tail[2]).toBeLessThan(-c.long / 2 + 0.4); expect(c.axles[0]).toBeGreaterThan(c.axles[1]); expect(c.long).toBeLessThan(6); }
  });
  it('uses only shared materials, so any game can have traffic', () => { const own = Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '../src/games/gavel/scene/materials.json'), 'utf8'))); expect(head.mats).toContain('carPaint'); expect(head.mats.filter((m) => own.includes(m))).toEqual([]); });
});
