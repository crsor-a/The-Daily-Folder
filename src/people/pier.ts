// The pier (/tackle.html, development only): your own hands, a rod and a fish, tried out on the real dock at Lake Willow.
//   ?at=8.5&weather=fair&day=2026-07-04&quality=low      when, and in what weather
//   ?seed=anna  ?set=lake  ?w=woman, 40s, red jumper     whose arms they are
//   ?kind=fly|spinning|cane|telescopic  ?rod=seed        which rod
//   ?bare                                                no land or trees, which loads much sooner
// Drag to look. C casts, B is a bite, N a nibble, L lands a fish, S is a start. Scripts add `still`, then use window.__pier.
import * as THREE from 'three';
import materials from '../games/flyby/scene/materials.json';
import { EYE, FACING, FLOAT, FLYBY, SIT } from '../games/flyby/scene/layout';
import { Reel } from '../voxel/film';
import { loadPlace } from '../voxel/place';
import { createWorld, Lake } from '../world';
import { Fish, fishLook, type FishKind } from './fish';
import { FirstPerson } from './firstperson';
import { Rod, rodLook, type RodKind } from './rod';
import type { SetName } from './sets';
import { openStudio } from './studio';
import { style } from './stylist';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d), day = q.get('day') ?? '2026-07-04', base = `${import.meta.env.BASE_URL}flyby/`, clock = (h: number) => () => { const d = new Date(`${day}T00:00:00`); d.setSeconds(h * 3600); return d; };
openStudio(); const host = document.getElementById('v')!, world = await createWorld(host, { seed: day, weather: q.get('weather') ?? 'fair', facing: FACING, quality: (q.get('quality') as 'low' | null) ?? 'low', clock: clock(num('at', 8.5)) }), calm = q.has('calm');
const place = await loadPlace(world, { base, name: 'lake', own: materials, calm }); place.enter(); world.focus(0, -4, 16, 0); world.onFrame((t, dt) => place.tick(t, dt));
let land: import('../games/flyby/scene/lake').LakeWillow | null = null; if (!q.has('bare')) { const { LakeWillow } = await import('../games/flyby/scene/lake'); land = await LakeWillow.load(world, { base, day, calm }); land.group.getObjectByName('water')!.visible = false; world.onFrame((t, dt) => land!.tick(t, dt)); }
const N = 256, half = 400, at: [number, number, number] = [0, -300, half], depth = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = at[0] + ((i + 0.5) / N * 2 - 1) * half, z = at[1] + ((j + 0.5) / N * 2 - 1) * half; depth[j * N + i] = land ? -land.height(x, z) : z < 12 ? Math.min(9, (12 - z) * 0.25) : -1; }
const map = new THREE.DataTexture(depth, N, N, THREE.RedFormat, THREE.FloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true; const water = new Lake(world, { at, depth: map });
const side = (q.get('sit') ?? 'right') as 'left' | 'right', S = SIT[side], reel = new Reel(), cam = world.camera, look = { yaw: num('yaw', 0), pitch: num('pitch', 6), fov: num('fov', 46), free: false };
cam.near = 0.05; const aim = () => { if (look.free) return; cam.position.set(S[0], S[1] + EYE, S[2]); cam.quaternion.setFromEuler(new THREE.Euler((look.pitch * Math.PI) / 180, (look.yaw * Math.PI) / 180, 0, 'YXZ')); if (cam.fov !== look.fov) cam.fov = look.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
aim(); let you!: FirstPerson, rod!: Rod, fish: Fish | null = null; const person = (seed: string, words = '', set?: string) => style(seed, words, set ? { set: set as SetName } : {});
/** Changes whose hands they are, or which rod they hold. */
async function hold(o: { seed?: string; words?: string; set?: string; kind?: RodKind; rod?: string } = {}) { rod?.dispose(); you?.dispose(); you = new FirstPerson(world, place, person(o.seed ?? 'me', o.words, o.set), { calm }); you.sit(...S, 180); rod = new Rod(world, place, rodLook(o.rod ?? day, o.kind), { calm }); rod.hold(you); await Promise.all([you.ready, rod.ready]); }
async function catchOne(kind?: FishKind, seed = day) { fish?.dispose(); fish = new Fish(world, place, fishLook(seed, kind)); await fish.ready; return fish; }
const to = FLOAT[side], act: Record<string, () => unknown> = { c: () => rod.cast(reel, to, water), b: () => rod.bite(!rod.pull || rod.pull < 0.3), n: () => rod.nibble(), l: async () => rod.land(reel, await catchOne(undefined, `${Math.random()}`)), s: () => you.start(1), f: () => rod.free() };
await hold({ seed: q.get('seed') ?? undefined, words: q.get('w') ?? undefined, set: q.get('set') ?? undefined, kind: (q.get('kind') as RodKind) ?? undefined, rod: q.get('rod') ?? undefined });
/** While looked at from elsewhere, the arms stay as they were. */ let held: THREE.Matrix4 | null = null, T = 0; const live = (dt: number) => { T += dt; water.tick(T, dt); reel.tick(dt); aim(); if (!held) you.tick(T, dt); rod.tick(T, dt); }; world.onFrame((_t, dt) => live(dt));
addEventListener('keydown', (e) => act[e.key]?.()); let drag: [number, number] | null = null; host.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { drag = null; }); addEventListener('pointermove', (e) => { if (!drag) return; look.yaw += (e.clientX - drag[0]) * 0.1; look.pitch = Math.max(-80, Math.min(80, look.pitch + (e.clientY - drag[1]) * 0.1)); drag = [e.clientX, e.clientY]; });
/** Where a banner's cloth would be: up to 90 m of it, 8 m tall, as far off as they fly. */ const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xf2e2b8, side: THREE.DoubleSide, fog: false })); cloth.visible = false; world.add(cloth);
const banner = (x: number, long = 88) => { cloth.visible = long > 0; cloth.position.set(x, FLYBY.y, FLYBY.z); cloth.scale.set(long, 8.5, 1); look.yaw = (Math.atan2(S[0] - x, S[2] - FLYBY.z) * 180) / Math.PI; look.pitch = (Math.atan2(FLYBY.y - S[1] - EYE, Math.hypot(S[0] - x, S[2] - FLYBY.z)) * 180) / Math.PI; };
Object.assign(window, { __pier: { banner, world, place, land, water, reel, look, THREE, act, hold, catchOne, to, get you() { return you; }, get rod() { return rod; }, get fish() { return fish; }, hour: (h: number) => world.setClock(clock(h)), /** Runs this many seconds without drawing them. Anything awaited moves on in between. */ async skip(seconds: number, dt = 1 / 60) { for (let t = 0; t < seconds; t += dt) { live(dt); await null; await null; await null; } }, draw(n = 2) { for (let i = 0; i < n; i++) world.step(1 / 60); },
  /** Looks at the hands from somewhere else: a point in the rod's own space, and what to look at there. */ near(from: [number, number, number], at_: [number, number, number], fov = 30) { look.free = true; const m = you.rodAt(new THREE.Matrix4())!; cam.position.set(...from).applyMatrix4(m); cam.fov = fov; cam.lookAt(new THREE.Vector3(...at_).applyMatrix4(m)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); held = m; }, back() { look.free = false; held = null; } }, __ready: true });
if (!q.has('still')) world.start();
