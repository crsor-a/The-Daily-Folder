// The people range: a page for judging guests on their own, away from any game. Not part of the site: `npm run dev`, then /people.html.
// ?who=Cosima shows one person; ?still=1 draws nothing until asked, for screenshots. Drag to turn them, scroll to come closer, keys 1–4 stand, walk, sit, talk.
import * as THREE from 'three';
import { createWorld } from '../../world/world';
import type { Level } from '../../world/quality';
import { Cast, type Person } from '../person';
import { SAMPLER } from './sampler';
const q = new URLSearchParams(location.search);
/** A dim room with a few warm lamps, as something for skin and jewels to reflect. */
export function lamplight(gl: THREE.WebGLRenderer, k = 1) {
  const s = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.034, 0.024).multiplyScalar(k), side: THREE.BackSide })); s.add(box); const lamp = (x: number, y: number, z: number, w: number, h: number, c: [number, number, number]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  lamp(-3, 1.2, 3.5, 0.9, 0.9, [6, 3.4, 1.7]); lamp(3.6, 1, 2.6, 0.7, 0.7, [5, 2.9, 1.5]); lamp(0, 2.4, 0.5, 2.6, 0.05, [2.4, 1.7, 1.1]); lamp(-4.5, 0.4, -3, 0.6, 1.2, [4, 2.2, 1]); lamp(0, 0.8, 5.9, 7, 1.6, [0.05, 0.08, 0.16]);
  const p = new THREE.PMREMGenerator(gl), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}
async function go() {
  const host = document.getElementById('root')!, world = await createWorld(host, { weather: 'clear', seed: 'people', facing: 0, clock: () => new Date('2026-12-22T21:30'), quality: (q.get('q') as Level) ?? undefined });
  world.indoors({ exposure: 1e5 }); const cast = new Cast(lamplight(world.gl)), wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: '#4b2f22', roughness: 0.7, envMap: cast.env })), floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: '#241a16', roughness: 0.55, envMap: cast.env }));
  for (const m of [wall, floor]) { m.material.userData.weather = { indoors: true }; m.receiveShadow = true; } wall.position.set(0, 3, -2.6); floor.rotation.x = -Math.PI / 2; world.add(wall, floor);
  const spot = (x: number, y: number, z: number, c: string, i: number, ang: number) => { const l = new THREE.SpotLight(c, i, 0, ang, 0.7, 2); l.position.set(x, y, z); l.target.position.set(0, 1.3, 0); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; l.shadow.radius = 1.4; l.shadow.camera.near = 0.4; l.shadow.camera.far = 9; world.add(l, l.target); return l; };
  spot(-1.5, 2.7, 2.3, '#ffe3c4', 22, 0.6); spot(2.2, 2.3, 1.2, '#ffd3a4', 9, 0.7); spot(1.2, 2.8, -2.0, '#ffe6cc', 16, 0.7);
  let yaw = 0, dist = 1.5, high = 1.55, people: Person[] = []; const cam = world.camera; cam.fov = 32; cam.near = 0.05;
  const aim = () => { cam.position.set(Math.sin(yaw) * dist, high + dist * 0.03, Math.cos(yaw) * dist); cam.lookAt(0, high, 0); cam.updateProjectionMatrix(); world.cut(); };
  const show = async (names: string[], gap = 0.75) => { for (const p of people) p.dispose(); people = []; const t0 = performance.now(); for (const [i, n] of names.entries()) { const p = await cast.make(SAMPLER[n], n); p.root.position.x = (i - (names.length - 1) / 2) * gap; world.add(p.root); p.look = cam.position; people.push(p); } console.log('made', names.length, Math.round(performance.now() - t0), 'ms'); return people; };
  Object.assign(window, { world, cast, show, THREE, view(y: number, d: number, h: number) { yaw = y; dist = d; high = h; aim(); }, people: () => people, SAMPLER, ready: true }); aim();
  if (q.get('still')) return;
  world.onFrame((_t, dt) => { for (const p of people) { if (p.doing === 'walk') p.step(p.pace * dt); p.update(dt); } }); await show(q.get('who') ? q.get('who')!.split(',') : Object.keys(SAMPLER).slice(0, 4)); if (people.length > 2) { dist = 4.2; high = 1.05; aim(); }
  const el = world.canvas; let drag = false; el.addEventListener('pointerdown', () => (drag = true)); addEventListener('pointerup', () => (drag = false)); addEventListener('pointermove', (e) => { if (drag) { yaw -= e.movementX * 0.008; high = THREE.MathUtils.clamp(high + e.movementY * 0.002, 0.2, 1.9); aim(); } }); el.addEventListener('wheel', (e) => { dist = THREE.MathUtils.clamp(dist * Math.exp(e.deltaY * 0.001), 0.4, 6); aim(); });
  addEventListener('keydown', (e) => { for (const p of people) { if (e.key === '1') p.do('stand'); if (e.key === '2') p.do('walk'); if (e.key === '3') p.do('sit'); if (e.key === '4') p.talking = !p.talking; if (e.key === '5') p.mood.smile = p.mood.smile ? 0 : 1; if (e.key === '6') p.mood.grin = p.mood.grin ? 0 : 1; } });
}
void go();
