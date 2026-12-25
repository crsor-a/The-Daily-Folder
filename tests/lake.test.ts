// The rules behind the lake, the mountains' shadows and the ground that remembers. How they look can only be judged by looking: docs/environment-engine.md.
import { describe, expect, it } from 'vitest';
import { FROZEN, frozen } from '../src/world/lake.glsl';
import { parseWeather } from '../src/world/forecast';
import { Memory, usual, type Ground } from '../src/world/memory';
import { shadeOver } from '../src/world/terrain';
import { LAPPING, RING_LIFE, Waves, lapping, ringAt } from '../src/world/waves';

/** Turns one small shader function into JavaScript, so both copies of a sum can be checked against each other. */
function fromShader(glsl: string, name: string): (...a: any[]) => number {
  const m = new RegExp(`float ${name}\\(([^)]*)\\) \\{([\\s\\S]*?)\\n?\\}\\s*$`).exec(glsl.trim())!, args = m[1].split(',').map((a) => a.trim().split(' ')[1]);
  const body = m[2].replace(/\bfloat /g, 'let ').replace(/\b(exp|sin|max|sqrt)\(/g, 'Math.$1(').replace(/\bp\.y\b/g, 'p.z'); return new Function(...args, body) as any;
}
const day = (date: string, ...line: string[]) => new Memory(parseWeather(line)!, date), KEYS = ['deep', 'settled', 'ice', 'wet', 'puddles', 'frost'] as const;

describe('the lake', () => {
  it('works out the ice and the lapping the same on both processors', () => {
    const f = fromShader(FROZEN, 'frozen'), l = fromShader(LAPPING, 'lapping');
    for (let i = 0; i < 300; i++) { const x = Math.sin(i * 7.1) * 900, z = Math.cos(i * 3.3) * 900, d = (i % 40) * 0.4 - 1; expect(f({ x, z }, d, (i % 11) / 10)).toBeCloseTo(frozen(x, z, d, (i % 11) / 10), 9); expect(l({ x, z }, d, i * 0.7, 0.01)).toBeCloseTo(lapping(x, z, d, i * 0.7, 0.01), 9); }
  });
  it('freezes from the shore outwards, all the way across, and not at all without cold', () => {
    for (let i = 0; i < 60; i++) { const x = i * 31, z = i * -17; expect(frozen(x, z, 1, 0)).toBeLessThanOrEqual(0); expect(frozen(x, z, 60, 1)).toBeGreaterThan(0); for (const ice of [0.2, 0.5, 0.8]) expect(frozen(x, z, 0.3, ice)).toBeGreaterThan(frozen(x, z, 12, ice)); }
  });
  it('is rougher in more wind, and never higher than a small lake could be', () => {
    const high = (wind: number) => { const w = new Waves(); w.blow(wind, 1, 0); let most = 0; for (let i = 0; i < 400; i++) { w.at(i * 0.37); most = Math.max(most, Math.abs(w.height(i * 1.7, i * -2.3))); } return most; };
    const [a, b, c] = [1, 5, 14].map(high); expect(a).toBeLessThan(b); expect(b).toBeLessThan(c); expect(a).toBeLessThan(0.06); expect(c).toBeLessThan(1);
  });
  it('moves without jumping', () => { const w = new Waves(); w.blow(4, 1, 0); w.at(0); let was = w.height(3, 4); for (let t = 1 / 60; t < 10; t += 1 / 60) { w.at(t); const h = w.height(3, 4); expect(Math.abs(h - was)).toBeLessThan(0.02); was = h; } });
  it('sends a ring outwards that dies away', () => {
    const peak = (age: number) => { let at = 0, most = 0; for (let r = 0; r < 6; r += 0.01) { const h = Math.abs(ringAt(r, age, 1)); if (h > most) { most = h; at = r; } } return { at, most }; };
    expect(peak(1).at).toBeLessThan(peak(4).at); expect(peak(1).most).toBeGreaterThan(peak(4).most); expect(ringAt(1, RING_LIFE + 0.1, 3)).toBe(0); expect(ringAt(0.2, 0, 3)).toBe(0);
  });
});

describe('the mountains’ shadows', () => {
  it('reach as high as the sun says', () => {
    const wall = (x: number) => (Math.abs(x - 2000) < 60 ? 1000 : 0), sun = (deg: number) => ({ x: Math.cos((deg * Math.PI) / 180), y: Math.sin((deg * Math.PI) / 180), z: 0 });
    for (const deg of [5, 15, 40]) { const s = shadeOver(wall, 0, 0, sun(deg), 20, 6000), want = 1000 - 1940 * Math.tan((deg * Math.PI) / 180); if (want > 0) { expect(Math.abs(s.height - want)).toBeLessThan(40); expect(s.away).toBeGreaterThan(1900); } else expect(s.height).toBeLessThan(0); }
    expect(shadeOver(wall, 0, 0, { x: -0.9, y: 0.3, z: 0 }, 20, 6000).height).toBeLessThan(0);
  });
});

describe('ground that remembers', () => {
  it('gives the same answer whether you ask once or step through the day', () => {
    const line = ['fair', '10:00 snow', '16:00 rain', '21:00 frost'], walked = day('2026-12-25', ...line); let last: Ground | null = null; for (let h = 7; h <= 23.7 + 1e-9; h += 0.01) last = walked.at(h);
    const asked = day('2026-12-25', ...line).at(23.7); for (const k of KEYS) expect(last![k]).toBeCloseTo(asked[k], 1); expect(walked.at(23.7)).toEqual(asked);
  });
  it('never jumps, even with a whole night going by in seconds', () => {
    const m = day('2026-01-10', 'fair', '10:00 blizzard', '18:00 rain'); let was = m.at(0); for (let h = 0.02; h < 34; h += 0.02) { const g = m.at(h); for (const k of KEYS) expect(Math.abs(g[k] - was[k])).toBeLessThan(k === 'deep' ? 0.3 : 0.06); was = g; }
  });
  it('keeps everything between nothing and all of it', () => {
    for (const d of ['2026-01-20', '2026-04-10', '2026-07-04', '2026-11-02']) for (const w of ['blizzard', 'downpour', 'heatwave', 'frost', 'hail']) { const m = day(d, w, '14:00 fair'); for (let h = 0; h < 48; h += 0.5) for (const k of KEYS) { const v = m.at(h)[k]; expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); if (k !== 'deep') expect(v).toBeLessThanOrEqual(1); } }
  });
  it('piles snow up while it snows, and the rain takes it away', () => {
    const m = day('2026-12-25', 'fair', '10:00 snow', '16:00 rain'); expect(m.at(15).deep).toBeGreaterThan(m.at(10).deep + 8); expect(m.at(23).deep).toBeLessThan(m.at(16).deep - 5); expect(m.at(20).wet).toBeGreaterThan(0.9);
  });
  it('leaves snow lying after the snow has stopped', () => { expect(day('2026-01-10', 'snow', '11:00 clear').at(18).settled).toBeGreaterThan(0.8); });
  it('fills puddles in the rain, and dries them in the sun', () => { const m = day('2026-07-04', 'fair', '08:00 rain', '12:00 clear'); expect(m.at(7).puddles).toBe(0); expect(m.at(11.5).puddles).toBeGreaterThan(0.4); expect(m.at(20).puddles).toBeLessThan(0.05); expect(m.at(20).wet).toBeLessThan(0.05); });
  it('freezes the lake in a hard frost, and never in July', () => { expect(day('2026-02-02', 'frost').at(9).ice).toBeGreaterThan(0.9); for (const w of ['clear', 'frost', 'rain']) expect(day('2026-07-04', w).at(5).ice).toBeLessThan(0.2); const m = day('2026-01-08', 'rain', '12:00 frost'); expect(m.at(23.6).ice).toBeGreaterThan(m.at(15.5).ice + 0.2); });
  it('knows winter from summer', () => { expect(usual('2026-01-27')).toBeLessThan(-5); expect(usual('2026-07-28')).toBeGreaterThan(16); });
});
