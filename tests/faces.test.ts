// Faces (docs/character-engine.md ▸ Faces): believable at rest, different from each other, and in one piece when the head turns.
import { describe, expect, it } from 'vitest';
import { read, style } from '../src/people';
import { makeBody } from '../src/people/body';
import { weigh, B } from '../src/people/bones';
import { makeHead } from '../src/people/head';
import { MOODS } from '../src/people/mood';

const crowd = Array.from({ length: 300 }, (_, i) => style(`face-${i}`));

describe('faces', () => {
  it('turn in one piece: the chin follows the skull, never the neck', () => {
    for (const p of crowd.slice(0, 60)) { const b = makeBody(p.shape), h = makeHead(b, p.face); for (const at of [[0, -0.094, 0.07], [0.03, -0.08, 0.055], [-0.045, -0.055, 0.03], [0.04, -0.03, 0.06]] as const) { const w = weigh(b.bones, h.from([...at]), 'head'), face = w.bone.reduce((a, n, i) => a + (n === B.head || n === B.jaw ? w.hold[i] : 0), 0); expect(face / 255, `${at}`).toBeGreaterThan(0.97); } }
  });
  it('keep believable proportions, whoever they are', () => {
    for (const p of crowd) { const h = makeHead(makeBody(p.shape), p.face), l = h.live, m = h.to(...l.mouth), e = h.to(...l.eye), U = h.unit; expect(m[1]).toBeLessThan(-0.05); expect(m[1]).toBeGreaterThan(-0.066); expect(e[0] - l.eyeW / U).toBeGreaterThan(0.009); expect((l.eyeH * (1 - l.lid * 0.62)) / l.iris, 'the upper lid rests on the iris, so nobody stares').toBeLessThan(0.95); expect(l.eyeL / l.iris).toBeLessThan(0.95); }
  });
  it('rest in different ways, and never theatrically', () => {
    for (const [n, r] of Object.entries(MOODS)) for (const [k, v] of Object.entries(r)) expect(Math.abs(v as number), `${n} ${k}`).toBeLessThanOrEqual(0.75); const count = new Map<string, number>(); for (const p of crowd) count.set(p.manner.mood, (count.get(p.manner.mood) ?? 0) + 1); expect(count.size).toBeGreaterThanOrEqual(8); expect(Math.max(...count.values())).toBeLessThan(crowd.length * 0.4);
  });
  it('take an expression from the description', () => { expect(read('woman, 50s, stern').manner.mood).toBe('stern'); expect(style('a', 'man, 40s, amused').manner.mood).toBe('amused'); expect(style('b', 'woman, 30s, friendly').manner.mood).toBe('warm'); });
});
