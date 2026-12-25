// The Fine Voxel Engine: the shared materials, what a packed place promises the browser, screens, and the film tools. Runs without Python or a graphics card.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { Curtain, heading, placed, Reel, shot } from '../src/voxel/film';
import { buildBeams } from '../src/voxel/beams';
import type { Packed } from '../src/voxel/load';
import { FAMILIES, KINDS, library, type Blocks } from '../src/voxel/palette';
import { readShot } from '../src/voxel/screens';
import { Person } from '../src/voxel/walkers';

const ROOT = path.join(__dirname, '..');
/** Every packed place in the repository: the games' and the showroom's. A land.bin is a map of heights, not blocks. */
const packed = [...fs.readdirSync(path.join(ROOT, 'public'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(ROOT, 'public', d.name)), path.join(ROOT, 'tools/voxel/showroom/baked')].filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith('.bin') && f !== 'land.bin').map((f) => path.join(d, f)));
function read(f: string): Packed & { arrays: Record<string, [string, number, number]> } { const b = zlib.gunzipSync(fs.readFileSync(f)); expect(b.toString('latin1', 0, 4)).toBe('VOX1'); return JSON.parse(b.toString('utf8', 8, 8 + b.readUInt32LE(4))); }
const ownOf = (game: string): Blocks | undefined => { const f = path.join(ROOT, 'src/games', game, 'scene/materials.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : undefined; };

describe('the material library', () => {
  const all = library();
  it('gives every material colours, a finish and a pattern the painter knows', () => {
    for (const [n, m] of Object.entries(all)) { expect(m.c.length, n).toBeGreaterThan(0); m.c.forEach((c) => expect(c, n).toMatch(/^#[0-9a-f]{6}$/i)); expect(m.r, n).toBeGreaterThan(0); expect(m.r, n).toBeLessThanOrEqual(1); expect(KINDS, n).toHaveProperty(m.kind); }
  });
  it('names each one once, across all families', () => { const names = Object.values(FAMILIES).flatMap((f) => Object.keys(f)); expect(new Set(names).size).toBe(names.length); });
  it('lets a game add its own, but never change a shared one', () => { expect(library({ beef: all.oak }).beef).toBe(all.oak); expect(() => library({ oak: all.walnut })).toThrow(/oak/); });
  it('gives every wood a second version with its grain level', () => { for (const [n, m] of Object.entries(all)) if (m.kind === 'wood') expect(all[`${n}Across`]?.kind, n).toBe('woodH'); expect(library({ yew: all.oak }).yewAcross.kind).toBe('woodH'); });
  it('keeps colours where light can work: nothing blacker than coal or whiter than fresh snow', () => {
    for (const [n, m] of Object.entries(all)) { if (m.glow || m.glass || m.kind === 'picture') continue; for (const c of m.c) { const l = new THREE.Color(c); const y = l.r * 0.2126 + l.g * 0.7152 + l.b * 0.0722; expect(y, `${n} ${c}`).toBeGreaterThan(0.001); expect(y, `${n} ${c}`).toBeLessThan(0.92); } }
  });
});

describe('packed places', () => {
  it('finds some', () => expect(packed.length).toBeGreaterThan(1));
  it.each(packed.map((f) => [path.relative(ROOT, f), f]))('%s holds together', (_, f) => {
    const h = read(f), all = library(ownOf(path.basename(path.dirname(f)))); h.mats.forEach((m) => expect(all, m).toHaveProperty(m)); expect(h.draft, 'a draft bake is for looking at, not for keeping').toBeFalsy();
    expect(['room', 'open', 'prop']).toContain(h.kind); expect(h.groups.length).toBeLessThanOrEqual(4); expect(h.top.length).toBe(1 + h.groups.length); h.groups.forEach((g) => expect(h.how, g).toHaveProperty(g));
    expect(Math.max(...h.atlas, ...h.light)).toBeLessThanOrEqual(8192); const rects = h.arrays.rects[2] / 13, triangles = rects * 2 + h.meshes.reduce((n, m) => n + m[5] / 3, 0); expect(triangles).toBeLessThan(320000);
    const need = ['.bin', '-light.webp', ...(h.groups.length ? ['-lamps.webp'] : [])]; for (const e of need) expect(fs.existsSync(f.replace(/\.bin$/, e)), e).toBe(true);
  });
});

describe('games in the showroom', () => {
  // Each game's scene/show.ts lists its places, so /voxel.html and `npm run voxel` can open them. Read as text: loading one would load the 3D code.
  const games = fs.readdirSync(path.join(ROOT, 'src/games'), { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(ROOT, 'src/games', d.name, 'scene/show.ts'))).map((d) => d.name);
  it.each(games)('%s lists every place it has baked', (g) => {
    const text = ['show.ts', 'scene.ts'].map((f) => path.join(ROOT, 'src/games', g, 'scene', f)).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n'), said = [...(/(?:ROOMS|PLACES) = \[([^\]]*)\]/.exec(text)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
const baked = fs.readdirSync(path.join(ROOT, 'public', g)).filter((f) => f.endsWith('.bin') && f !== 'land.bin'), places = baked.filter((f) => read(path.join(ROOT, 'public', g, f)).kind !== 'prop').map((f) => f.slice(0, -4));
    expect(baked.map((f) => f.slice(0, -4)), 'listed but never baked').toEqual(expect.arrayContaining(said)); expect(said, 'baked but not listed').toEqual(expect.arrayContaining(places));   // loose things may be listed too, or not: Gavel's cars are only ever seen on the road
  });
});

describe('screens', () => {
  it('stands the camera square on, close enough that the whole page fits', () => {
    const s = { at: [1, 0.8, -2] as [number, number, number], turn: 30, tilt: 34, size: [0.3, 0.2] as [number, number] };
    for (const aspect of [0.8, 1.5, 2.4]) { const v = readShot(s, aspect), c = new THREE.PerspectiveCamera(v.fov, aspect, 0.01, 10); c.position.copy(v.p); c.quaternion.copy(v.q); c.updateMatrixWorld(); const m = new THREE.Vector3(...s.at).project(c); expect(Math.hypot(m.x, m.y)).toBeLessThan(1e-6); const t = (30 * Math.PI) / 180, edge = new THREE.Vector3(...s.at).add(new THREE.Vector3(Math.cos(t), 0, -Math.sin(t)).multiplyScalar(0.15)).project(c); expect(edge.x).toBeGreaterThan(0); expect(edge.x).toBeLessThanOrEqual(0.95); expect(Math.abs(edge.y)).toBeLessThan(1e-6); }
  });
  it('reads cameras from a room script either way they can be written', () => { const a = placed({ at: [1, 2, 3], to: [1, 2, -5], fov: 40, wide: 0 } as any), b = placed({ at: [1, 2, 3], turn: [0, 0], fov: 40, wide: 0 } as any); expect(a.q.angleTo(b.q)).toBeLessThan(1e-6); expect(a.p.toArray()).toEqual([1, 2, 3]); });
  it('aims shots the way it says', () => { const a = shot([0, 1, 0], [0, 1, -5]), b = heading([0, 1, 0], 0, 0, 42); expect(a.q.angleTo(b.q)).toBeLessThan(1e-6); });
});

describe('walking without a body', () => {
  const someone = () => new Person({ id: 'x', role: 'guest' } as any, {} as any, {} as any).put(0, 0, 0);
  it('walks where it is told, and stops there', async () => {
    const r = new Reel(), p = someone(), done = p.walk(r, [[0, 0, 5]]); expect(p.pose.gait).toBe('walk'); r.tick(2); expect(p.at.z).toBeGreaterThan(0.5); expect(p.at.z).toBeLessThan(5);
    r.tick(9); await done; expect(p.at.z).toBeCloseTo(5); expect(p.pose.gait).toBe('stand');
  });
  it('is never dragged off its mark by a walk from the last shot', async () => {
    const r = new Reel(), p = someone(), old = p.walk(r, [[0, 0, 5]]); r.tick(1); p.put(3, 0, 3); p.sit(); r.tick(9); await old; expect(p.at.toArray()).toEqual([3, 0, 3]); expect(p.pose.gait).toBe('sit');
  });
  it('ends up in the same place when the scene is skipped', async () => {
    const r = new Reel(), p = someone(), scene = r.play(async () => { await p.walk(r, [[0, 0, 5]]); await r.wait(3); await p.walk(r, [[2, 0, 5]]); p.sit(); }); r.tick(0.5); r.skip(); await scene; expect(p.at.x).toBeCloseTo(2); expect(p.pose.gait).toBe('sit');
  });
});

describe('cutting between views', () => {
  it('only makes the newest change, however fast you click', async () => {
    const c = new Curtain(), done: string[] = []; let dark = false; const set = (on: boolean) => { dark = on; }, go = (k: string, ms: number) => c.draw(() => done.push(k), set, ms);
    await Promise.all([go('above', 30), go('above again', 40), go('desk', 5)]); expect(done).toEqual(['desk']); expect(dark).toBe(false);
  });
  it('forgets a change that was waiting when the seat is submitted', async () => {
    const c = new Curtain(), done: string[] = [], w = c.draw(() => done.push('table'), () => {}, 10); c.drop(); await w; expect(done).toEqual([]);
  });
});

describe('sunbeams', () => {
  const W = { w: 2, h: 3, at: [-3, 2, 0], turn: 90 }, tiny = { w: 0.02, h: 0.02, at: [0, 1, -3], turn: 0 };
  const make = (sun: THREE.Vector3, lux: number, flash = 0) => {
    const w = { sunward: sun.normalize(), rush: 0, flash: { level: flash, bearing: 0 }, daylight: () => ({ sky: new THREE.Vector3(), sun: new THREE.Vector3(lux, lux, lux) }), shader: () => new THREE.ShaderMaterial(), air: () => () => {} }, group = new THREE.Group();
    const b = buildBeams(w as never, { box: new THREE.Box3(new THREE.Vector3(-3, 0, -3), new THREE.Vector3(3, 4, 3)), group, room: { head: { windows: [W, tiny] } } } as never); b.tick(1); return { b, group };
  };
  it('are there when the sun is on the glass, and only then', () => {
    expect(make(new THREE.Vector3(-1, 0.6, 0), 50000).b.level).toBeGreaterThan(0.9);
    expect(make(new THREE.Vector3(1, 0.6, 0), 50000).b.level, 'sun behind the house').toBe(0);
    expect(make(new THREE.Vector3(-1, 0.6, 0), 20).b.level, 'grey day').toBe(0);
    expect(make(new THREE.Vector3(-1, 0.6, 0), 50000, 0.8).b.level, 'lightning').toBe(0);
  });
  it('leave nothing behind', () => { const { b, group } = make(new THREE.Vector3(-1, 0.6, 0), 50000); expect(group.children.length).toBe(1); b.dispose(); expect(group.children.length).toBe(0); });
});
