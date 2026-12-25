import { describe, expect, it } from 'vitest';
import { downhill, front } from '../src/world/slide';

describe('snow sliding off a mountain', () => {
  it('gathers speed, never goes back up, and gets to the bottom', () => {
    expect(front(0)).toBe(0); expect(front(1)).toBeCloseTo(1, 6); expect(front(2)).toBeCloseTo(1, 6);
    for (let u = 0.02; u <= 1; u += 0.02) expect(front(u)).toBeGreaterThan(front(u - 0.02));
    expect(front(0.1)).toBeLessThan(0.05); expect(front(0.55) - front(0.45)).toBeGreaterThan(front(0.1) * 2);
  });
  it('finds the gully and keeps to it', () => {
    // A valley running down towards +z, bent, with its floor along x = 60 sin(z / 300)
    const height = (x: number, z: number) => 1500 - z * 0.6 + Math.abs(x - 60 * Math.sin(z / 300)) * 0.5, path = downhill(height, 90, 0, 1500);
    expect(path.length).toBeGreaterThan(40); for (const p of path) expect(p.y).toBeCloseTo(height(p.x, p.z), 6);
    for (const p of path.slice(15)) expect(Math.abs(p.x - 60 * Math.sin(p.z / 300))).toBeLessThan(35);
    expect(path.at(-1)!.y).toBeLessThan(path[0].y - 600);
  });
  it('stops at the water and on the flat', () => {
    for (const p of downhill((_x, z) => 100 - z * 0.7, 0, 0, 4000)) expect(p.y).toBeGreaterThanOrEqual(1);
    expect(downhill(() => 50, 0, 0).length).toBe(1);
  });
});
