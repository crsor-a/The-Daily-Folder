import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { Puppet } from '../src/people/puppet';
import { playScene, type Sitter } from './fixtures/still-life';

describe('people nobody has asked to act', () => {
  it('move exactly as they did before anybody could', () => {
    for (const { s, was } of JSON.parse(fs.readFileSync('tests/fixtures/still-life.json', 'utf8')) as { s: Sitter; was: number[] }[]) { const now = playScene((q) => new Puppet(q.bones, q.shape, q.manner, q.build, q.seed) as never, s); let worst = 0, at = -1; now.forEach((v, i) => { const d = Math.abs(v - was[i]); if (d > worst) { worst = d; at = i; } }); expect(worst, `number ${at % 340} at moment ${Math.floor(at / 340)}`).toBeLessThan(2e-5); }
  });
});
