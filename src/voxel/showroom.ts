// The showroom (/voxel.html, development only): every shared material and prop, two finished places, and any game's rooms, in any weather at any hour.
//   ?place=street&shot=front&weather=rain&hour=21:30&show=2&lamps=shops:0&hide=ceiling&still&quality=high&beams=1&traffic=1     or at=0,1.6,3&look=0,-8&fov=45 instead of a shot
import * as THREE from 'three';
import { WEATHER_IDS, World } from '../world';
import { buildBeams } from './beams';
import { placed } from './film';
import type { PackedShot } from './load';
import { loadLoose, type Loose } from './loose';
import { rooftops } from './outlook';
import { loadPlace, type Place } from './place';
import { FAMILIES } from './palette';
import { floatOver } from './screens';
import { Traffic, type TrafficOptions } from './traffic';

const HALLS: Record<string, string> = { materials: 'Materials', furniture: 'Furniture and lamps', small: 'Small things and plants', flat: 'A finished flat', street: 'A finished street' }, NIGHT = ['materials', 'furniture', 'small'];
/** Roads worth trying the traffic on: ?traffic=1 is an ordinary day, 2 twice as busy. */
const ROADS: Record<string, Omit<TrafficOptions, 'density'>> = { 'gavel/street': { lanes: [{ points: [[-60, 0, 2.75], [60, 0, 2.75]], stops: [36] }, { points: [[-60, 0, -2.75], [60, 0, -2.75]], way: -1, stops: [76] }], walks: [{ points: [[-46, 0.125, -7.4], [46, 0.125, -7.4]] }, { points: [[-46, 0.125, 7.4], [46, 0.125, 7.4]], crowd: 0.7 }] } };
const games = import.meta.glob<{ ROOMS: string[]; show: (w: World, name: string) => Promise<Place> }>('../games/*/scene/show.ts', { eager: true });
const q = new URLSearchParams(location.search), $ = (id: string) => document.getElementById(id)!, nums = (k: string) => q.get(k)?.split(',').map(Number), name = q.get('place') ?? 'flat', [game, room] = name.split('/');
const go = (o: Record<string, string | null>) => { for (const [k, v] of Object.entries(o)) if (v === null) q.delete(k); else q.set(k, v); location.search = q.toString(); };

const world = new World($('v'), { weather: q.get('weather') ?? 'fair', seed: 'showroom', hour: q.get('hour') ?? (NIGHT.includes(name) || room ? '21:30' : '15:30'), facing: Number(q.get('facing') ?? 0), quality: (q.get('quality') as any) ?? undefined, gentle: matchMedia('(prefers-reduced-motion: reduce)').matches }); await world.build();
const place = room ? await games[`../games/${game}/scene/show.ts`].show(world, room) : await loadPlace(world, { base: '/showroom/', name, outside: rooftops(world, name === 'street' ? { up: 0, near: 60 } : { up: 9 }) });
const cam = world.camera; let look = [0, 0]; cam.rotation.order = 'YXZ';
const stand = (s: PackedShot) => { const v = placed(s); cam.position.copy(v.p); cam.quaternion.copy(v.q); cam.fov = Math.max(v.fov, v.wide ? (2 * Math.atan(Math.tan((v.wide * Math.PI) / 360) / cam.aspect) * 180) / Math.PI : 0); cam.updateProjectionMatrix(); const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); look = [e.y, e.x]; world.cut(); };
const shots = place.shots, first = q.get('shot') ?? Object.keys(shots)[0]; stand(nums('at') ? { at: nums('at')!, turn: (nums('look') ?? [0, 0]) as [number, number], fov: Number(q.get('fov') ?? 45), wide: 0 } : shots[first] ?? { at: [0, 1.6, 0], turn: [0, 0], fov: 50, wide: 0 });
if (q.has('exposure')) place.exposure = Number(q.get('exposure')); const lamps = Object.fromEntries((q.get('lamps') ?? '').split(',').filter(Boolean).map((s) => { const [k, v] = s.split(':'); return [k, Number(v)]; })); place.level(lamps); place.enter(); place.room.U.uShow.value = Number(q.get('show') ?? 0);
for (const n of (q.get('hide') ?? '').split(',').filter(Boolean)) if (place.parts[n]) place.parts[n].visible = false;

// Something loose to carry about: the same object lit by whichever place it is in
let loose: Loose | null = null; const spots = place.room.head.loose as number[][] | undefined;
if (spots) { loose = await loadLoose(world, { base: '/showroom/', name: 'case', where: place.kind === 'open' ? 'outdoors' : place.room.head.groups.includes('day') ? 'sunny' : 'room' }); loose.into(place).put(spots[0][0], spots[0][1], spots[0][2], spots[0][3]); }

const beams = place.kind === 'room' && place.room.head.windows?.length ? buildBeams(world, place, { strength: Number(q.get('beams') ?? 0) }) : null;
const busy = Number(q.get('traffic') ?? 0), traffic = busy && ROADS[name] ? new Traffic(world, place, { ...ROADS[name], density: busy, seed: q.get('seed') ?? 'showroom' }) : null; await traffic?.ready;
world.onFrame((t, dt) => { place.tick(t, dt); beams?.tick(t); traffic?.tick(dt); loose?.tick(); if (place.dirty) { place.dirty = false; queueMicrotask(() => place.shine()); } });
world.settle(2); place.shine();

// ————— hands —————
const held = new Set<string>(), c = world.canvas; let drag: [number, number] | null = null; c.style.touchAction = 'none';
c.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }; c.onpointerup = () => { drag = null; }; c.onpointermove = (e) => { if (!drag) return; const k = (cam.fov * Math.PI) / 180 / c.clientHeight; look[0] += (e.clientX - drag[0]) * k; look[1] = Math.max(-1.45, Math.min(1.45, look[1] + (e.clientY - drag[1]) * k)); drag = [e.clientX, e.clientY]; cam.rotation.set(look[1], look[0], 0); };
addEventListener('keydown', (e) => { if (!(e.target as HTMLElement).closest('input,select')) held.add(e.code); }); addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => held.clear());
world.onFrame((_t, dt) => { const on = (a: string) => (held.has(a) ? 1 : 0), d = new THREE.Vector3(on('KeyD') - on('KeyA'), on('KeyE') - on('KeyQ'), on('KeyS') - on('KeyW')); if (d.lengthSq()) cam.position.add(d.normalize().multiplyScalar((held.has('ShiftLeft') ? 4 : 1.5) * dt).applyQuaternion(cam.quaternion)); });

// ————— the panel —————
const pick = (label: string, options: [string, string][], now: string, f: (v: string) => void) => { const l = document.createElement('label'), s = document.createElement('select'); for (const [v, t] of options) s.add(new Option(t, v, false, v === now)); s.onchange = () => f(s.value); l.append(label, s); $('p').append(l); return s; };
const all: [string, string][] = [...Object.entries(HALLS), ...Object.entries(games).flatMap(([g, m]) => { const n = g.split('/')[2]; return m.ROOMS.map((r) => [`${n}/${r}`, `${n[0].toUpperCase()}${n.slice(1)}: ${r}`] as [string, string]); })];
pick('Place', all, name, (v) => go({ place: v, shot: null, at: null, look: null, hour: null })); if (Object.keys(shots).length) pick('Shot', Object.keys(shots).map((k) => [k, k]), first, (v) => stand(shots[v]));
pick('Show', [['0', 'Finished'], ['1', 'Colour only'], ['2', 'Light only'], ['3', 'Roughness'], ['4', 'Reflections']], q.get('show') ?? '0', (v) => { place.room.U.uShow.value = Number(v); }); pick('Weather', WEATHER_IDS.map((w) => [w, w]), q.get('weather') ?? 'fair', (v) => { q.set('weather', v); world.setWeather(v, 3); });
const slide = (label: string, max: number, step: number, now: number, f: (v: number) => void) => { const l = document.createElement('label'), r = document.createElement('input'); Object.assign(r, { type: 'range', min: '0', max: String(max), step: String(step) }); r.value = String(now); r.oninput = () => f(Number(r.value)); l.append(label, r); $('p').append(l); };
const h0 = (q.get('hour') ?? '15:30').split(':'); slide('Hour', 23.75, 0.25, Number(h0[0]) + Number(h0[1]) / 60, (v) => { const d = new Date(); d.setHours(Math.floor(v), (v % 1) * 60, 0, 0); world.setClock(() => d); }); for (const g of place.room.head.groups) slide(g, 2, 0.05, lamps[g] ?? place.room.head.how?.[g]?.level ?? 1, (v) => place.level({ [g]: v }));

if (beams) slide('Sunbeams', 3, 0.05, beams.strength, (v) => { beams.strength = v; });

if (traffic) { slide('Traffic', 3, 0.05, traffic.density, (v) => { traffic.density = v; }); const l = document.createElement('label'), b = document.createElement('input'); b.type = 'checkbox'; b.onchange = () => { traffic.hold = b.checked; }; l.append(b, 'Cars wait'); $('p').append(l); }

// Labels: what each thing is called in the kit
const tags = ((place.room.head.labels as [string, number[]][] | undefined) ?? []).map(([t, at]) => { const e = document.createElement('div'); e.className = 'tag'; e.textContent = t; $('tags').append(e); return { e, at: new THREE.Vector3(...(at as [number, number, number])) }; });
let labels = !q.has('plain'); if (tags.length) { const l = document.createElement('label'), b = document.createElement('input'); b.type = 'checkbox'; b.checked = labels; b.onchange = () => { labels = b.checked; $('tags').hidden = !labels; }; l.append(b, 'Labels'); $('p').append(l); } $('tags').hidden = !labels;
const stats = document.createElement('span'); $('p').append(stats); world.onFrame(() => { if (labels) for (const { e, at } of tags) floatOver(e, at, cam, world.canvas); const i = world.gl.info.render; if (world.now) stats.textContent = `${i.calls} draws, ${Math.round(i.triangles / 1000)}k triangles, ${Math.round(world.now.fps)} fps`; });
Object.assign(window, { __world: world, __place: place, __loose: loose, __beams: beams, __traffic: traffic, __stand: stand, __families: FAMILIES, __ready: true }); if (q.has('still')) world.settle(4); else world.start();
