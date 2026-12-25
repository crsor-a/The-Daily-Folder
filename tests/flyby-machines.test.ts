// Flyby's machines, with nothing drawn: every banner can be read, all of it is in view for the full fifteen seconds, and no two on the same day look alike.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { contrast, DESIGNS, designs, holes, layout, PENS, type BannerJob } from '../src/games/flyby/scene/banner';
import { DOCK, EYE, line, PARK, ROAD, ROAD_WIDE } from '../src/games/flyby/scene/layout';
import { AUTO_KINDS, autoLook, Trip } from '../src/voxel/auto';
import { BACK, BANNERS, fleet, FLEET, flights, KINDS, NEAR, Pass, ROPE } from '../src/games/flyby/scene/planes';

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
  }, 30_000);
  it('never come nearer than 80 m, and clear off when told to', () => { const eye = eyes[0], p = new Pass(eye, 87, ROPE + 7.5), q = new THREE.Vector3(); while (p.age < 5) { p.tick(1 / 30); if (p.age > 0) for (const s of [0, 40, 87]) { p.line(s, q); expect(q.distanceTo(eye)).toBeGreaterThan(80); expect(q.z).toBeLessThan(45); } } expect(Math.abs(p.middle.distanceTo(eye) - NEAR)).toBeLessThan(25); p.leave(); let t = 0; while (!p.gone && t < 40) { p.tick(1 / 30); t += 1 / 30; } expect(t).toBeLessThan(25); expect(p.middle.y).toBeGreaterThan(40); });
  it('give a day fifteen different designs, and everybody the same ones', () => { for (const day of ['2026-01-01', '2026-06-20', '2027-02-28']) { const a = designs(`flyby:${day}`); expect(new Set(a).size).toBe(15); expect(designs(`flyby:${day}`)).toEqual(a); } expect(designs('flyby:a')).not.toEqual(designs('flyby:b')); });
});
describe('Flyby aeroplanes', () => {
  it('are all painted differently, use every kind, and never fly the same kind twice running', () => { for (const day of ['a', 'b', 'c']) { const f = fleet(`flyby:${day}`); expect(f).toHaveLength(FLEET); expect(new Set(f.map((x) => JSON.stringify(x.livery))).size).toBe(FLEET); expect(new Set(f.map((x) => x.kind)).size).toBe(KINDS.length); expect(new Set(f.slice(0, BANNERS).map((x) => x.kind)).size).toBeGreaterThanOrEqual(8); f.slice(1).forEach((x, i) => expect(x.kind).not.toBe(f[i].kind)); } });
});

describe('the car', () => {
  const days = Array.from({ length: 400 }, (_, i) => autoLook(`flyby:day ${i}`)), axles: [number, number] = [1.4, -1.38], d2 = (x: number, z: number, p: number[]) => Math.hypot(p[0] - x, p[p.length - 1] - z);
  it('is the same all day, and different most days', () => {
    expect(autoLook('flyby:x')).toEqual(autoLook('flyby:x')); expect(new Set(days.map((d) => d.kind))).toEqual(new Set(AUTO_KINDS)); expect(new Set(days.map((d) => `${d.kind} ${d.paint} ${d.extras}`)).size).toBeGreaterThan(110);
    for (const k of AUTO_KINDS) expect(days.filter((d) => d.kind === k).length, k).toBeGreaterThan(40); for (const d of days) { expect(d.paint).toMatch(/^#[0-9a-f]{6}$/); if (d.extras.length && d.kind !== 'pickup') expect(d.extras[0]).toBe('rack'); if (d.extras.includes('canoe')) expect(d.extras).toEqual(['rack', 'canoe']); }
  });
  const road = line(ROAD, 6).slice(0, 60).map((p) => [p[0], p[2]] as [number, number]).reverse(), way: [number, number][] = [...road, [PARK.x + 13, PARK.z + 10], [PARK.x + 4, PARK.z + 9.5], [PARK.x, PARK.z + 5], [PARK.x, PARK.z]];
  it('keeps to the road, slows for its bends, and stops exactly where it should', () => {
    const t = new Trip(way, axles, { speed: 13 }), mid = line(ROAD, 1); let was = t.at(0), top = 0, slow = 99; expect(was.v).toBeGreaterThan(5); expect(t.time).toBeGreaterThan(20);
    for (let s = 0.05; s < t.time; s += 0.05) {
      const q = t.at(s); top = Math.max(top, q.v); if (s > 3 && s < t.time - 8) slow = Math.min(slow, q.v); expect(Math.hypot(q.x - was.x, q.z - was.z), `at ${s.toFixed(2)}`).toBeLessThan(13.5 * 0.05); expect(Math.abs(Math.atan2(Math.sin(q.yaw - was.yaw), Math.cos(q.yaw - was.yaw)))).toBeLessThan(0.08); expect(Math.abs(q.steer)).toBeLessThan(0.75);
      if (q.z > 118) expect(Math.min(...mid.map((p) => d2(q.x, q.z, p))), `at ${s.toFixed(2)}`).toBeLessThan(ROAD_WIDE / 2 - 0.9); was = q;
    }
    expect(top).toBeLessThanOrEqual(13.001); expect(slow).toBeLessThan(top); const e = t.at(t.time); expect(e.x).toBeCloseTo(PARK.x, 3); expect(e.z).toBeCloseTo(PARK.z, 3); expect(e.v).toBeCloseTo(0, 2); expect(Math.cos(e.yaw - PARK.yaw)).toBeGreaterThan(0.99);
  });
  it('pulls away from where it stands, and can be cut away from while it is still moving', () => {
    const t = new Trip([[0, 0], [0, 60]], axles, { start: { x: 0.6, z: -0.4, yaw: 0.1, v: 0 }, stop: false }); expect(t.at(0)).toMatchObject({ v: 0 }); expect(t.at(0).x).toBeCloseTo(0.6, 1); expect(t.at(1).v).toBeGreaterThan(1); expect(t.at(t.time).v).toBeGreaterThan(9); expect(new Trip([[0, 0], [0, 60]], axles, { from: 40 }).long).toBeCloseTo(20);
  });
});

describe('Flyby swarm', () => {
  const p = new THREE.Vector3(), q = new THREE.Vector3(), days = Array.from({ length: 40 }, (_, i) => `flyby:2027-01-${i}`);
  it('has forty-five aeroplanes, the banner fifteen among them, and thirty slower ones under reduced motion', () => { for (const d of days) { const a = flights(d, 14), b = flights(d, 14, true); expect(new Set(a.map((f) => f.n)).size).toBe(FLEET); expect(new Set(b.map((f) => f.n)).size).toBe(30); for (const l of [a, b]) for (let n = 0; n < BANNERS; n++) expect(l.some((f) => f.n === n)).toBe(true); } });
  it('goes over the dock from behind, clear of you, the hill behind and the water, and is all but gone by the end', () => {
    for (const d of days) for (const calm of [false, true]) for (const f of flights(d, 14, calm)) {
      expect(f.over).toBeGreaterThan(0.5); expect(f.over).toBeLessThan(14 * 0.8); f.at(f.over, p); expect(Math.abs(p.z)).toBeLessThan(1); let back = -Infinity, near = Infinity, spare = Infinity, fast = 0, was = Infinity;
      for (let t = f.over - 10; t < 25; t += 0.1) { f.at(t, p); back = Math.max(back, p.z - was); near = Math.min(near, p.distanceTo(eyes[0])); spare = Math.min(spare, p.y - (p.z > 300 ? 100 : p.z > 100 ? 30 : 9)); if (was < Infinity) fast = Math.max(fast, p.distanceTo(q) * 10); was = p.z; q.copy(p); }
      expect(back, 'always going away').toBeLessThan(0); expect(near, 'metres from your head').toBeGreaterThan(9); expect(spare, 'metres to spare over the ground').toBeGreaterThan(0); expect(fast, 'metres a second').toBeLessThan(260);
      f.at(25, p); expect(p.distanceTo(eyes[0])).toBeGreaterThan(calm ? 600 : 1100);
    }
  });
  it('is the same for everybody on a day, and different the next', () => { const at = (d: string) => flights(d, 14).map((f) => [f.n, ...f.at(9, p).toArray()].join()).join(); expect(at(days[0])).toBe(at(days[0])); expect(at(days[0])).not.toBe(at(days[1])); });
  it('sends one back that starts and ends well away, and stays above the trees', () => { const c = new THREE.CatmullRomCurve3(BACK.map((x) => new THREE.Vector3(...x)), false, 'centripetal'); expect(c.getPointAt(0).z).toBeLessThan(-200); expect(c.getPointAt(1).x).toBeGreaterThan(250); for (let k = 0; k <= 1; k += 0.01) { c.getPointAt(k, p); expect(p.y).toBeGreaterThan(45); expect(p.distanceTo(eyes[0])).toBeGreaterThan(70); } });
});
