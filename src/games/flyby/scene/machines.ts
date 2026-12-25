// The machines' own test page (/machines.html, development only): the banners, the aeroplanes, the swarm and the cars, over a plain lake, in any weather at any hour.
//   ?show=banner&n=3&text=FOR LAKE WILLOW|A SECOND LINE&weather=fog&hour=23:00&quality=low&plain      show: banner, planes, swarm, back, car (all five, or kind=boxy&extras=rack,tubes for one), road. design=float, torn, art, calm
// Scripts use window.stage: `to(age)` runs a banner on to that age, `run(seconds)` runs everything, and `look(x, y, z, tx, ty, tz, fov)` points the camera.
import * as THREE from 'three';
import { WEATHER_IDS, World } from '../../../world';
import { Reel } from '../../../voxel/film';
import { DESIGNS } from './banner';
import { Auto, AUTO_KINDS, autoLook } from '../../../voxel/auto';
import type { Place } from '../../../voxel/place';
import { DOCK, EYE, FACING, line, LOT, PARK, ROAD, ROAD_WIDE } from './layout';
import { Airfield, type BannerJob, type Towed } from './planes';

const q = new URLSearchParams(location.search), $ = (id: string) => document.getElementById(id)!, show = q.get('show') ?? 'banner', still = q.has('still'), calm = q.has('calm'), day = q.get('day') ?? '2026-06-20', seed = `flyby:${day}`;
const world = new World($('v'), { weather: q.get('weather') ?? 'fair', seed: day, hour: q.get('hour') ?? '12:30', facing: FACING, quality: (q.get('quality') as any) ?? undefined, gentle: calm }); await world.build();
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), cam = world.camera, eye = V(-0.62, DOCK.deck + EYE, 0.1); cam.fov = Number(q.get('fov') ?? 46); cam.position.copy(eye); cam.updateProjectionMatrix();

// ————— somewhere to fly: water, shores, trees and mountains, all as plain as can be —————
const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })(), stuff = new THREE.Group(), flat = (c: string, rough = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });
const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), flat('#12303a', 0.12)); water.receiveShadow = true; stuff.add(water);
const shore = (x: number, z: number, r: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 12, 0, 7, 0, 0.6), flat('#4a5a33')); m.scale.y = 0.12; m.position.set(x, -r * 0.113, z); m.receiveShadow = true; stuff.add(m); };
shore(330, 60, 260); shore(-420, 40, 330); shore(0, 420, 480);
const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(3.1, 17, 7).translate(0, 8, 0), flat('#22402c'), 900), M4 = new THREE.Matrix4(); for (let i = 0; i < 900; i++) { const s = i % 3, a = rnd() * 6.28, k = Math.sqrt(rnd()); const [cx, cz, r] = s ? (s === 1 ? [330, 60, 170] : [-420, 40, 215]) : [0, 420, 330]; const t = 0.7 + rnd() * 0.7; trees.setMatrixAt(i, M4.makeScale(t, t, t).setPosition(cx + Math.cos(a) * r * k, 0, cz + Math.sin(a) * r * k)); } trees.castShadow = true; stuff.add(trees);
const hills = new THREE.PlaneGeometry(9000, 3600, 220, 70).rotateX(-Math.PI / 2), hp = hills.attributes.position; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i), d = (1800 - z) / 3600; let h = 0; for (let k = 0, f = 0.0009, a = 1; k < 5; k++, f *= 2.1, a *= 0.5) h += a * (1 - Math.abs(Math.sin(x * f + k * 3.1 + Math.sin(z * f * 1.3 + k)) )); hp.setY(i, Math.max(0, h - 0.55) * 900 * Math.min(1, d * 1.7) - 8); } hills.computeVertexNormals();
const range = new THREE.Mesh(hills, flat('#5b6558')); range.position.set(0, 0, -2700); stuff.add(range);
const dock = new THREE.Mesh(new THREE.BoxGeometry(DOCK.wide, 0.14, DOCK.shore), flat('#8a7355')); dock.position.set(0, DOCK.deck - 0.07, DOCK.shore / 2); dock.castShadow = dock.receiveShadow = true; stuff.add(dock); world.add(stuff); world.focus(0, 0, 30, 0);

// ————— the machines —————
const reel = new Reel(), base = `${import.meta.env.BASE_URL}flyby/`, air = new Airfield(world, { base, seed, calm }); await air.ready; let towed: Towed | null = null, follow = true;
const art: BannerJob['art'] = (c, w, h) => { c.fillStyle = '#1f5f8f'; c.fillRect(0, 0, w, h * 0.5); c.fillStyle = '#e9c13c'; c.fillRect(0, h * 0.5, w, h * 0.5); c.fillStyle = '#c4312a'; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.26, 0, 7); c.fill(); }, outline: BannerJob['art'] = (c, w, h) => { c.beginPath(); for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283, r = h * (0.36 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7)); const x = w / 2 + Math.cos(a) * r * (w / h), y = h / 2 + Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.fill(); };
const job = (): BannerJob => ({ lines: (q.get('text') ?? (q.has('art') ? '' : 'WHERE THE RIVER BENDS TWICE')).split('|'), torn: q.has('torn'), ...(q.has('art') ? { art: q.get('art') === 'outline' ? outline : art, shape: Number(q.get('shape') ?? 1.5) } : {}) });
const fly = (n = Number(q.get('n') ?? 0), j = job(), design = q.get('design')) => { towed?.dispose(); if (design) (air as any).plan[n] = design; towed = air.tow(n, j, eye); return towed; };
const aim = V(0, 0, 0), look = (x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 46) => { follow = false; cam.position.set(x, y, z); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(tx, ty, tz); };
/** All nine side by side, close enough to touch. */
const parade = () => { for (let i = 0; i < 9; i++) { const c = air.craft(Number(q.get('from') ?? 0) + i); c.shown = true; c.at.set(((i % 3) - 1) * 14, 9 - Math.floor(i / 3) * 5.4, -30 - Math.floor(i / 3) * 2); c.turn.setFromEuler(new THREE.Euler(0.2, Number(q.get('yaw') ?? 0.7), 0.12)); c.roll = 0.5; } };
if (show === 'banner') fly(); if (show === 'planes') parade();
if (show === 'swarm') void air.swarm(reel, Number(q.get('for') ?? 14)); if (show === 'back') void air.turnBack(reel, 12);

// ————— the cars —————
const track = line(ROAD, 2), autos: Auto[] = [];
/** The hill the road climbs: level across the road, falling away gently beside it. */
const land = (x: number, z: number) => { let d2 = 1e9, y = LOT.y; for (const p of track) { const q = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (q < d2) { d2 = q; y = p[1]; } } let w = 0, h = 0; for (const p of track) { const q = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (q > d2 + 60) continue; const k = Math.exp(-(q - d2) / 9); w += k; h += p[1] * k; } y = w ? h / w : y; const d = Math.sqrt(d2), on = x > LOT.x[0] - 2 && x < LOT.x[1] + 2 && z > LOT.z[0] - 2 && z < LOT.z[1] + 2; return on ? LOT.y : y + Math.max(0, d - ROAD_WIDE / 2 - 1) * 0.05 * Math.sin(x * 0.05 + z * 0.031); };
const stand = { group: new THREE.Group(), kind: 'open', room: { head: {} } } as unknown as Place, forest = () => {
  const g = new THREE.PlaneGeometry(360, 460, 180, 230).rotateX(-Math.PI / 2).translate(40, 0, 300), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i)) - 0.03); g.computeVertexNormals(); const m = new THREE.Mesh(g, flat('#4b5534')); m.receiveShadow = true;
  const P: number[] = [], I: number[] = []; track.forEach((q, i) => { const n = track[Math.min(i + 1, track.length - 1)], b = track[Math.max(0, i - 1)], dx = n[0] - b[0], dz = n[2] - b[2], l = Math.hypot(dx, dz); for (const e of [-1, 1]) P.push(q[0] + (e * dz * ROAD_WIDE) / 2 / l, q[1] + 0.02, q[2] - (e * dx * ROAD_WIDE) / 2 / l); if (i) { const j = i * 2; I.push(j - 2, j - 1, j, j - 1, j + 1, j); } }); const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setIndex(I); r.computeVertexNormals(); const way = new THREE.Mesh(r, flat('#5d5a54', 0.9)); (way.material as THREE.Material).side = THREE.DoubleSide; way.receiveShadow = true;
  const lot = new THREE.Mesh(new THREE.BoxGeometry(LOT.x[1] - LOT.x[0], 0.1, LOT.z[1] - LOT.z[0]), flat('#7b7467')); lot.position.set((LOT.x[0] + LOT.x[1]) / 2, LOT.y - 0.045, (LOT.z[0] + LOT.z[1]) / 2); lot.receiveShadow = true;
  const t = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 14, 7).translate(0, 8, 0), flat('#24452e'), 1500); let n = 0; for (let i = 0; i < 6000 && n < 1500; i++) { const x = -130 + rnd() * 340, z = 74 + rnd() * 450; if (track.some((q) => Math.hypot(q[0] - x, q[2] - z) < 7) || (x > 12 && x < 56 && z > 80 && z < 114)) continue; const k = 0.7 + rnd() * 0.7; t.setMatrixAt(n++, M4.makeScale(k, k, k).setPosition(x, land(x, z), z)); } t.count = n; t.castShadow = true; world.add(m, way, lot, t); };
const park = (kind: string, x: number, z: number, yaw: number, extras?: string[], paint?: string) => { const l = autoLook(`${seed}:${kind}`); for (let i = 0; l.kind !== kind && i < 200; i++) Object.assign(l, autoLook(`${seed}:${kind}:${i}`)); const a = new Auto(world, stand, { base, look: { kind, paint: paint ?? l.paint, extras: extras ?? l.extras }, ground: land }); a.put(x, z, yaw); autos.push(a); return a; };
/** The way in, from s metres short of the car park, ending on the parking spot. */
const wayIn = (s: number): [number, number][] => { const p = line(ROAD, 6), out: [number, number][] = [[PARK.x, PARK.z], [PARK.x, PARK.z + 5], [PARK.x + 4, PARK.z + 9.5], [PARK.x + 13, PARK.z + 10]]; let d = 0; for (let i = 1; i < p.length && d < s; i++) { d += Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]); out.push([p[i][0], p[i][2]]); } return out.reverse(); };
if (show === 'car' || show === 'road') { stuff.visible = false; world.add(stand.group); forest(); const one = q.get('kind'), extras = q.get('extras')?.split(',').filter(Boolean); follow = false; world.focus(32, LOT.y, 98, 0);
  if (show === 'car' && !one) AUTO_KINDS.forEach((k, i) => park(k, 22 + i * 5.2, 96, Math.PI * 1.0 + Number(q.get('yaw') ?? 0.55), extras)); else park(one ?? autoLook(seed).kind, PARK.x, PARK.z, PARK.yaw, extras, q.get('paint') ? `#${q.get('paint')}` : undefined);
  await Promise.all(autos.map((a) => a.ready)); if (show === 'car') look(32, LOT.y + 3.2, 82, 32, LOT.y + 0.7, 96, 52); else void autos[0].drive(reel, wayIn(Number(q.get('far') ?? 260))); }

const step = (t: number, dt: number) => { reel.tick(dt); towed?.tick(t, dt); air.tick(t, dt); for (const a of autos) a.tick(t, dt); if (show === 'road' && !still) { const a = autos[0].at; look(a.x + 26, a.y + 24, a.z - 30, a.x, a.y, a.z, 40); } if (follow && (show === 'swarm' || show === 'back')) { cam.position.copy(eye); aim.copy(air.gaze); cam.lookAt(aim); } if (follow && towed) { aim.copy(towed.gaze); cam.position.copy(eye); cam.lookAt(aim.x, eye.y + (aim.y - eye.y) * 0.55, aim.z); } };
world.onFrame(step);
Object.assign(window, { stage: { world, air, reel, cam, THREE, fly, look, autos, park, wayIn, land, track, eye, art, outline, get towed() { return towed; }, follow: (on: boolean) => { follow = on; },
  /** Runs without drawing, then draws a few frames. */ run(s: number, frames = 3) { let t = 100; for (let i = 0; i < s * 30; i++) step(t += 1 / 30, 1 / 30); world.settle(frames, 1 / 60); }, to(age: number, frames = 3) { let t = 100; while (towed && towed.age < age) step(t += 1 / 30, 1 / 30); world.settle(frames, 1 / 60); } }, ready: true });

// ————— the panel —————
if (!q.has('plain')) {
  const go = (o: Record<string, string>) => { for (const [k, v] of Object.entries(o)) q.set(k, v); location.search = q.toString(); }, pick = (label: string, all: string[], now: string, f: (v: string) => void) => { const l = document.createElement('label'), s = document.createElement('select'); for (const v of all) s.add(new Option(v, v, false, v === now)); s.onchange = () => f(s.value); l.append(label, s); $('p').append(l); };
  pick('Show', ['banner', 'planes', 'swarm', 'back', 'car', 'road'], show, (v) => go({ show: v })); pick('Weather', [...WEATHER_IDS], q.get('weather') ?? 'fair', (v) => { q.set('weather', v); world.setWeather(v, 3); });
  const slide = document.createElement('input'), h0 = (q.get('hour') ?? '12:30').split(':'); Object.assign(slide, { type: 'range', min: '0', max: '23.75', step: '0.25', value: String(+h0[0] + +h0[1] / 60) }); slide.oninput = () => { const v = +slide.value, d = new Date(); d.setHours(Math.floor(v), (v % 1) * 60, 0, 0); world.setClock(() => d); }; const l = document.createElement('label'); l.append('Hour', slide); $('p').append(l);
  if (show === 'banner') { pick('Design', Object.keys(DESIGNS), air.design(Number(q.get('n') ?? 0)), (v) => { q.set('design', v); fly(); }); const x = document.createElement('input'); x.type = 'text'; x.value = job().lines.join('|'); x.onchange = () => { q.set('text', x.value); fly(); }; $('p').append(x); }
  const again = document.createElement('button'); again.textContent = 'Again'; again.onclick = () => { if (show === 'banner') fly(); else if (show === 'swarm') void air.swarm(reel, 14); else if (show === 'back') void air.turnBack(reel, 12); }; $('p').append(again);
  const stats = document.createElement('span'); $('p').append(stats); world.onFrame(() => { const i = world.gl.info.render; if (world.now) stats.textContent = `${i.calls} draws, ${Math.round(i.triangles / 1000)}k triangles, ${Math.round(world.now.fps)} fps`; });
} else $('p').hidden = true;
if (!still) world.start();
