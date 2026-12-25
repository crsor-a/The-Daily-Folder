// @vitest-environment node
// Your own hands, the rod and the fish: made up by seed, inside the engine's limits, and shaped the way the game counts on.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PAINTS } from '../src/people/skin';
import { armsOf, restOf, sculptArms } from '../src/people/grip';
import { fishLook, JOINTS, KINDS, sculptFish, weightOf, type FishKind } from '../src/people/fishes';
import { blankAt, reelOf, ringsOf, rodLook, sculptTackle, type RodKind } from '../src/people/tackle';
import { style } from '../src/people/stylist';
import type { ArmSculpt } from '../src/people/arm';

const RODS: RodKind[] = ['fly', 'spinning', 'cane', 'telescopic'], FISH = Object.keys(KINDS) as FishKind[], days = Array.from({ length: 60 }, (_, i) => `2026-07-${i}`);
/** Everything a carving must be, whatever it is of. */
function sound(s: ArmSculpt, most: number, bones: number) {
  expect(s.paints.length).toBeLessThanOrEqual(PAINTS); expect(s.built.regions.length).toBeLessThanOrEqual(8); const near = s.built.hulls[0], far = s.built.hulls[1]; expect(near.index.length / 3).toBeGreaterThan(1000); expect(near.index.length / 3).toBeLessThan(most); expect(far.index.length).toBeLessThan(near.index.length);
  for (const p of s.paints) for (const c of [...p.a, ...(p.b ?? [])]) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(1); }
  let lost = 0; for (const h of [near, far]) { expect(h.at.every(Number.isFinite)).toBe(true); for (let i = 0; i < h.hold.length; i += 4) { if (Math.abs(h.hold[i] + h.hold[i + 1] + h.hold[i + 2] + h.hold[i + 3] - 255) > 2) lost++; if (h.bone[i] >= bones || h.bone[i + 1] >= bones) lost++; } } expect(lost).toBe(0);
}
describe('fish', () => {
  it('are the same for the same day, and different from day to day', () => { for (const d of days) expect(fishLook(d)).toEqual(fishLook(d)); expect(new Set(days.map((d) => fishLook(d).kind)).size).toBeGreaterThanOrEqual(8); expect(new Set(days.map((d) => fishLook(d).long)).size).toBeGreaterThan(30); expect(fishLook('x', 'pike').kind).toBe('pike'); });
  it('are the size and weight of real ones', () => { expect(FISH.length).toBeGreaterThanOrEqual(8); for (const k of FISH) for (const d of days.slice(0, 12)) { const l = fishLook(d, k), [a, b] = KINDS[k].size; expect(l.long).toBeGreaterThanOrEqual(a); expect(l.long).toBeLessThanOrEqual(b); expect(weightOf(l)).toBeGreaterThan(0.08); expect(weightOf(l)).toBeLessThan(5.5); } });
  it.each(FISH)('%s: carved, light enough, and hanging from its mouth', (k) => {
    const l = fishLook('a', k), s = sculptFish(l); sound(s, 14000, JOINTS.length + 1); const at = s.built.hulls[0].at; let lo = 9, hi = -9, wide = 0, left = 0, right = 0; for (let i = 0; i < at.length; i += 3) { lo = Math.min(lo, at[i + 2]); hi = Math.max(hi, at[i + 2]); wide = Math.max(wide, Math.abs(at[i])); if (at[i] < 0) left++; else right++; }
    expect(lo).toBeGreaterThan(-0.02); expect(lo).toBeLessThan(0.01); expect(hi).toBeGreaterThan(l.long); expect(hi).toBeLessThan(l.long * 1.35); expect(wide).toBeLessThan(l.long * 0.35); expect(left / right).toBeGreaterThan(0.8); expect(left / right).toBeLessThan(1.25);
  });
});
describe('rods', () => {
  it('are the same for the same day, and all four kinds turn up', () => { for (const d of days) expect(rodLook(d)).toEqual(rodLook(d)); expect(new Set(days.map((d) => rodLook(d).kind)).size).toBe(4); });
  it.each(RODS)('%s: carved, thinner towards the tip, its rings in order and its knob within reach', (k) => {
    const l = rodLook('a', k); expect(l.kind).toBe(k); sound(sculptTackle(l), 40000, 8); expect(blankAt(l, l.length)).toBeLessThan(blankAt(l, 0.5)); const r = ringsOf(l).map(([s]) => s); expect([...r].sort((a, b) => a - b)).toEqual(r); expect(r[r.length - 1]).toBeLessThanOrEqual(l.length + 1e-6); expect(reelOf(k).knob).toBeLessThan(0);
  });
  it('always have some red and some white or cream on the float', () => { for (const d of days) { const f = rodLook(d).float, red = (c: readonly number[]) => c[0] > 0.55 && c[1] < 0.42 && c[2] < 0.42, pale = (c: readonly number[]) => Math.min(...c) > 0.6; const all = [f.body, f.tip, f.band]; expect(all.some(red), d).toBe(true); expect(all.some(pale), d).toBe(true); } });
});
describe('your own hands', () => {
  it.each([['bare arms', 'woman, 30, t-shirt'], ['a raincoat', 'man, 60, raincoat'], ['a jumper', 'man, 25, red jumper']])('%s: carved, and jointed like an arm', (_n, words) => {
    const a = armsOf(style('hands', words)); sound(sculptArms(a), 160000, 8); for (const left of [true, false]) { const r = restOf(a, left), d = (p: readonly number[], q: readonly number[]) => new THREE.Vector3(...(p as [number, number, number])).distanceTo(new THREE.Vector3(...(q as [number, number, number]))); expect(d(r.wrist, r.elbow)).toBeCloseTo(a.fore, 3); expect(d(r.elbow, r.shoulder)).toBeCloseTo(a.upper, 3); }
  }, 30_000);
});
