// Flyby's machines, with nothing drawn: every banner can be read, all of it is in view for the full fifteen seconds, and no two on the same day look alike.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { contrast, DESIGNS, designs, holes, layout, PENS, type BannerJob } from '../src/games/flyby/scene/banner';
import { DOCK, EYE } from '../src/games/flyby/scene/layout';
import { BANNERS, fleet, FLEET, KINDS, NEAR, Pass, ROPE } from '../src/games/flyby/scene/planes';

const art = () => {}, W30 = 'WHOM DO MAMMOTHS WARM WOMBATS?', jobs: Record<string, BannerJob> = {
  'one word': { lines: ['IGLOO'] }, 'one line': { lines: ['WHERE THE RIVER BENDS TWICE'] }, 'the widest line there could be': { lines: [W30, W30] }, 'thirty narrow letters': { lines: ["IT'S ILL IF I FILL IT, I'LL SIT"] },
  'two uneven lines': { lines: ['THE LAST FERRY LEAVES', 'AT ▒▒▒▒ PAST MIDNIGHT'] }, 'a flag': { lines: [], art, shape: 1.5 }, 'the widest flag': { lines: [], art, shape: 2.6 }, 'a tall outline': { lines: [], art, shape: 0.4 }, 'a flag and words': { lines: ['WHERE IS THIS, PLEASE?'], art, shape: 2 },
};
const names = Object.keys(DESIGNS), eyes = [-0.62, 0.62].map((x) => new THREE.Vector3(x, DOCK.deck + EYE, 0.1));
/** What a camera sees that sits on the dock and looks where the banner says to: x and y from −1 to 1. */
const camera = (p: Pass, eye: THREE.Vector3, w: number, h: number) => { const c = new THREE.PerspectiveCamera(46, w / h, 0.15, 9000); c.position.copy(eye); c.lookAt(p.gaze); c.updateMatrixWorld(); return c; };

describe('Flyby banners', () => {
  it('have letters that stand out from their cloth at least 5 to 1', () => { expect(names.length).toBeGreaterThanOrEqual(15); for (const n of names) expect(contrast(DESIGNS[n]), n).toBeGreaterThan(5); });
  it('use pens that exist, with letters about 3.5 m tall and never past the cloth or into its edging', () => {
    for (const n of names) for (const [what, job] of Object.entries(jobs)) {
      const l = layout(job, DESIGNS[n]); expect(PENS[DESIGNS[n].pen], n).toBeTruthy(); if (job.lines.length) { expect(l.cap, what).toBeGreaterThan(3.4); expect(l.cap, what).toBeLessThan(4.2); } if (l.art) expect(l.art.h).toBe(14);
      for (const { laid, pen, x, y } of l.lines) { const wide = laid.wide * (l.cap / (10 + pen.thick)); expect(x, `${n}, ${what}: left`).toBeGreaterThan(l.edge); expect(x + wide, `${n}, ${what}: right`).toBeLessThan(l.long - l.edge); expect(y - l.cap, `${n}, ${what}: top`).toBeGreaterThan(l.edge + 0.4); expect(y, `${n}, ${what}: foot`).toBeLessThan(l.high - l.edge - 0.4); }
    }
  });
  it('tear one hole for each missing word, however many ▒ it was written with', () => { const l = (s: string) => holes(layout({ lines: [s] }, DESIGNS[names[0]])); expect(l('NO WORD MISSING')).toHaveLength(0); const a = l('GATHERS NO ▒▒▒'), b = l('GATHERS NO ▒▒▒▒▒▒▒▒'); expect(a).toHaveLength(1); expect(b).toHaveLength(1); expect(b[0][1] - b[0][0]).toBeCloseTo(a[0][1] - a[0][0], 1); });
  for (const [w, h] of [[1000, 565], [1024, 700], [1920, 1080]]) it(`show the whole message from the first second to the sixteenth, at ${w} × ${h}`, () => {
    const q = new THREE.Vector3(); let fastest = 0;
    for (const eye of eyes) for (const design of names) for (const [what, job] of Object.entries(jobs)) {
      const l = layout(job, DESIGNS[design]), p = new Pass(eye, l.long, ROPE + 7.5, 3); let first = NaN, turn = 0, was = Math.atan2(p.gaze.x - eye.x, eye.z - p.gaze.z);
      while (p.age < 16) {
        p.tick(1 / 20); const now = Math.atan2(p.gaze.x - eye.x, eye.z - p.gaze.z); turn = Math.max(turn, Math.abs(now - was) * 20 * 57.3); was = now; const c = camera(p, eye, w, h), from = l.lines.length ? Math.min(...l.lines.map((a) => a.x), l.art ? l.art.x : 1e9) : l.art!.x, on = p.line(from, q) && q.project(c) && Math.abs(q.x) < 1 && q.z < 1; if (on && Number.isNaN(first)) first = p.age;
        if (p.age < 1 || p.age > 16) continue; for (const s of [0, l.long]) for (const v of [-1, 1]) { p.line(s, q); q.y += v * (l.high / 2 + 0.6); q.project(c); expect(Math.max(Math.abs(q.x), Math.abs(q.y)), `${design}, ${what}, at ${p.age.toFixed(1)} s`).toBeLessThan(0.985); }
      }
      fastest = Math.max(fastest, turn); expect(Math.abs(first), `${design}, ${what}: the first letter comes in at ${first.toFixed(2)} s`).toBeLessThan(w / h > 1.7 ? 0.15 : 0.7);
    }
    expect(fastest, 'how fast you have to look round, in degrees a second').toBeLessThan(85);
  });
  it('never come nearer than 80 m, and clear off when told to', () => { const eye = eyes[0], p = new Pass(eye, 87, ROPE + 7.5), q = new THREE.Vector3(); while (p.age < 5) { p.tick(1 / 30); if (p.age > 0) for (const s of [0, 40, 87]) { p.line(s, q); expect(q.distanceTo(eye)).toBeGreaterThan(80); expect(q.z).toBeLessThan(45); } } expect(Math.abs(p.middle.distanceTo(eye) - NEAR)).toBeLessThan(25); p.leave(); let t = 0; while (!p.gone && t < 40) { p.tick(1 / 30); t += 1 / 30; } expect(t).toBeLessThan(25); expect(p.middle.y).toBeGreaterThan(40); });
  it('give a day fifteen different designs, and everybody the same ones', () => { for (const day of ['2026-01-01', '2026-06-20', '2027-02-28']) { const a = designs(`flyby:${day}`); expect(new Set(a).size).toBe(15); expect(designs(`flyby:${day}`)).toEqual(a); } expect(designs('flyby:a')).not.toEqual(designs('flyby:b')); });
});
describe('Flyby aeroplanes', () => {
  it('are all painted differently, use every kind, and never fly the same kind twice running', () => { for (const day of ['a', 'b', 'c']) { const f = fleet(`flyby:${day}`); expect(f).toHaveLength(FLEET); expect(new Set(f.map((x) => JSON.stringify(x.livery))).size).toBe(FLEET); expect(new Set(f.map((x) => x.kind)).size).toBe(KINDS.length); expect(new Set(f.slice(0, BANNERS).map((x) => x.kind)).size).toBeGreaterThanOrEqual(8); f.slice(1).forEach((x, i) => expect(x.kind).not.toBe(f[i].kind)); } });
});
