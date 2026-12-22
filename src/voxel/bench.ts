// The kit's test page (/voxel.html, development only): walk round any packed room and see its colour, light and shine apart.
//   ?room=crawford/reception&at=0,1.55,0&look=0,-8&fov=45&show=2&exposure=1&weather=rain&hour=21:30&lamps=candle:1,lift:0&hide=ceiling,pendant
import * as THREE from 'three';
import { World } from '../world';

const q = new URLSearchParams(location.search), nums = (k: string, d: number[]) => (q.get(k)?.split(',').map(Number) ?? d), [game, name] = (q.get('room') ?? 'crawford/reception').split('/');
const world = new World(document.getElementById('v')!, { weather: q.get('weather') ?? 'clear', seed: 'bench', hour: q.get('hour') ?? '21:30', quality: (q.get('quality') as any) ?? undefined }); await world.build();
const at = nums('at', [0, 1.55, 0]), look = nums('look', [0, -8]), cam = world.camera; cam.fov = Number(q.get('fov') ?? 45); cam.position.set(at[0], at[1], at[2]); cam.updateProjectionMatrix();
const { buildCity } = await import('../games/crawford/scene/city'), { buildPlace } = await import('../games/crawford/scene/place'), city = await buildCity(world, `/${game}/`), place = await buildPlace(world, `/${game}/`, name as 'reception', city), room = place.room; world.add(city.group); city.level.value = Number(q.get('city') ?? 1); if (q.has('exposure')) room.U.uRoomK.value = Number(q.get('exposure')); place.enter();
for (const n of (q.get('hide') ?? '').split(',').filter(Boolean)) if (room.parts[n]) room.parts[n].visible = false;
const lamps = Object.fromEntries((q.get('lamps') ?? '').split(',').filter(Boolean).map((s) => s.split(':'))); for (const [k, l] of Object.entries(room.lamps)) { if (k in lamps) l.level = Number(lamps[k]); }
room.U.uShow.value = Number(q.get('show') ?? 0);
const aim = () => { cam.rotation.set((look[1] * Math.PI) / 180, (-look[0] * Math.PI) / 180, 0, 'YXZ'); }; aim();
world.onFrame((s) => { place.tick(s, false); for (const k in lamps) if (room.lamps[k]) room.lamps[k].level = Number(lamps[k]); room.tick(); });
world.settle(2); place.shine();
let drag: [number, number] | null = null; const c = world.canvas; c.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }; c.onpointerup = () => { drag = null; }; c.onpointermove = (e) => { if (!drag) return; look[0] -= (e.clientX - drag[0]) * 0.15; look[1] += (e.clientY - drag[1]) * 0.15; drag = [e.clientX, e.clientY]; aim(); };
addEventListener('keydown', (e) => { const d = new THREE.Vector3(({ a: -1, d: 1 } as any)[e.key] ?? 0, ({ q: -1, e: 1 } as any)[e.key] ?? 0, ({ w: -1, s: 1 } as any)[e.key] ?? 0).multiplyScalar(0.25); cam.position.add(d.applyQuaternion(cam.quaternion)); });
const panel = document.getElementById('p')!; ['Finished', 'Colour', 'Light', 'Roughness', 'Reflection'].forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { room.U.uShow.value = i; }; panel.append(b); });
for (const [k, l] of Object.entries(room.lamps)) { const w = document.createElement('label'), r = document.createElement('input'); r.type = 'range'; r.min = '0'; r.max = '2'; r.step = '0.05'; r.value = String(l.level); r.oninput = () => { l.level = Number(r.value); }; w.append(k, r); panel.append(w); }
Object.assign(window, { __world: world, __room: room, __place: place, __ready: true }); if (q.has('still')) world.settle(4); else world.start();
