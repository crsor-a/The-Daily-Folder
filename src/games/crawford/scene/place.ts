// One of the restaurant's two rooms, finished: blocks, glass, candle flames, the fire, reflections. The city outside is shared between them.
import * as THREE from 'three';
import { pane, type World } from '../../../world';
import { clearMaterial, roomReads } from '../../../voxel/clear';
import { ROOM_READ } from '../../../voxel/material';
import { Mirror } from '../../../voxel/mirror';
import { loadRoom, picture, Room } from '../../../voxel/room';
import type { Blocks } from '../../../voxel/palette';
import { OUTSIDE, type City } from './city';
import { buildFire } from './fire';
import materials from './materials.json';

export type PlaceName = 'reception' | 'dining';
const box = (a: [number, number, number], b: [number, number, number]) => new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b));
const SPEC = {
  reception: { box: box([-7.6, -0.45, -14.6], [7.6, 4.15, 1.5]), probe: new THREE.Vector3(0, 1.3, -7.4), glass: { w: 15.2, h: 4.6, y: 1.85, z: -14.64, bay: 3, first: -7.5 }, floor: -0.45, exposure: 0.36, roof: { x: [-8, 8], z: [-14.7, 3], y: 5 } },
  dining: { box: box([-4.5, 0, -3.2], [4.5, 3.4, 3.2]), probe: new THREE.Vector3(0, 1.45, 0.1), glass: { w: 9, h: 3.4, y: 1.7, z: -3.24, bay: 1.8, first: -4.5 }, floor: null, exposure: 0.4, roof: { x: [-5, 5], z: [-3.3, 3.4], y: 4 } },
} as const;
const FLAME = new THREE.Color(9, 4.3, 1.25), CANDLE: [number, number, number] = [1, 0.5, 0.16];

export class Place {
  readonly group = new THREE.Group(); readonly spec; private stops: (() => void)[] = []; private mirror: Mirror | null = null; private cam = new THREE.Matrix4(); private cups = { value: 1 };
  /** Set when something in the room moved, so the floor's reflection is drawn again. */
  stale = true;
  /** Air stirred by someone passing: makes the candles lean for a moment. */
  stir = 0; private stirred = 0;
  constructor(readonly world: World, readonly name: PlaceName, readonly room: Room, clear: [THREE.BufferGeometry | null, THREE.BufferGeometry | null], city: City) {
    const s = this.spec = SPEC[name], U = room.U, g = this.group; g.name = name; g.add(room.group); g.visible = false;
    const w = pane(world, { width: s.glass.w, height: s.glass.h, bay: s.glass.bay, first: s.glass.first, outside: OUTSIDE, inside: `${ROOM_READ}\nvec3 inside(vec3 p, vec3 r) { return roomSeen(p, r, .04); }`, uniforms: { ...city.uniforms, ...roomReads(U) }, mirror: name === 'dining' ? 0.85 : 0.8 }); w.position.set(0, s.glass.y, s.glass.z); g.add(w);
    // Nothing behind the walls: without this, the sky shows through the gap under a door
    const lo = s.box.min, hi = s.box.max, shell = new THREE.BoxGeometry(hi.x - lo.x + 0.7, hi.y - lo.y + 0.7, hi.z - s.glass.z + 0.35); shell.translate((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (hi.z + 0.35 + s.glass.z) / 2); shell.setIndex(Array.from(shell.index!.array).slice(0, 30));   // five sides: the last one is the glass
    const dark = new THREE.Mesh(shell, new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, fog: false })); dark.userData.weather = false; g.add(dark);
    clear.forEach((geo, i) => { if (!geo) return; const m = new THREE.Mesh(geo, clearMaterial(world, U, i ? { tint: 0xffd9a8, body: 0.05, glow: this.cups } : { body: 0.012 })); m.renderOrder = 955 + i; m.userData.weather = { shelter: false }; g.add(m); });
    for (const [k, l] of Object.entries(room.lamps)) if (k.startsWith('candle')) l.colour.setRGB(...CANDLE); else if (k === 'fire') l.colour.setRGB(1, 1, 1); else if (k === 'lift' || k === 'door') l.colour.setRGB(0.82, 0.55, 0.3);
    for (const f of Object.values(room.flames)) (f.material as THREE.MeshBasicMaterial).color.copy(FLAME);
    if (room.head.fire) { const f = buildFire(world, room.head.fire as unknown as Parameters<typeof buildFire>[1]); g.add(f.group); this.stops.push(f.dispose); }
    if (s.floor !== null) { this.mirror = new Mirror(world.gl, new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, s.floor, 0), 0.5, ['weather']); U.uMirrorAt.value.set(0, s.floor, 0, 1); }
    this.level({ lift: 0, door: 0, flash: 0, candle: 1, candleA: 1, candleB: 1, fire: 1 });
  }
  level(l: Record<string, number>) { for (const [k, v] of Object.entries(l)) if (this.room.lamps[k]) this.room.lamps[k].level = v; }
  /** Makes this the room the camera is in. */
  enter() { const s = this.spec; this.group.visible = true; this.world.indoors({ roof: { x: [...s.roof.x], z: [...s.roof.z], y: s.roof.y }, above: 90, view: -1.6, city: [0.012, 0.0085, 0.0058], spill: [-0.3, 0, 0.3].map((k) => ({ at: [k * s.glass.w, s.glass.y, s.glass.z - 1.6], colour: [3.4, 2.5, 1.5] })) }); this.stale = true; }
  leave() { this.group.visible = false; }
  /** Photographs the room so shiny things have something to reflect. Call once it is on screen and lit. */
  shine(size = 256) { this.room.capture(this.world.scene, this.spec.probe, this.spec.box, true, size); this.stale = true; }
  tick(t: number, calm: boolean, dt = 1 / 60) {
    const r = this.room; if (!this.group.visible) return; this.stirred += (this.stir - this.stirred) * Math.min(1, dt * 6); this.stir *= Math.exp(-dt * 2.5); const s = this.stirred;
    // Candles breathe slowly and never together. A steady flame when the player has asked for less movement
    const w = (a: number) => (calm ? 1 : 1 - 0.18 * s + 0.24 * s * Math.sin(t * 19 + a * 3) + 0.05 * Math.sin(t * 1.7 + a) + 0.035 * Math.sin(t * 4.3 + a * 2.7) + 0.02 * Math.sin(t * 9.1 + a * 5.1)); const c = w(0);
    for (const [k, a] of [['candle', 0], ['candleA', 1.3], ['candleB', 4.1]] as const) if (r.lamps[k]) r.lamps[k].level = w(a); for (const [k, f] of Object.entries(r.flames)) (f.material as THREE.MeshBasicMaterial).color.copy(FLAME).multiplyScalar(w(k === 'candleB' ? 4.1 : 1.3)); this.cups.value = c;
    if (r.lamps.fire) r.lamps.fire.level = calm ? 1 : 0.92 + 0.13 * Math.sin(t * 2.3) * Math.sin(t * 1.1 + 1) + 0.07 * Math.sin(t * 6.7 + 2);
    if (r.lamps.flash) r.lamps.flash.level = this.world.flash.level; r.tick();
    if (this.mirror) { const e = this.world.camera; e.updateMatrixWorld(); const moved = !this.cam.equals(e.matrixWorld); if (moved || this.stale) { this.mirror.draw(this.world.scene, e, r.U.uMirror); r.U.uMirrorM.value.copy(this.mirror.matrix); this.cam.copy(e.matrixWorld); this.stale = false; } }
  }
  dispose() { this.stops.forEach((f) => f()); this.mirror?.dispose(); this.room.dispose(); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); } }); }
}
let pictures: Promise<THREE.Texture | undefined> | null = null;
export async function buildPlace(world: World, base: string, name: PlaceName, city: City): Promise<Place> {
  const blocks = materials as unknown as Blocks, pics = await (pictures ??= picture(`${base}pictures.webp`, true)); const { room, raw } = await loadRoom(world.gl, { base, name, blocks, pictures: pics, pics: 2, exposure: SPEC[name].exposure });
  const p = new Place(world, name, room, [Room.clear(raw, blocks, 'glass'), Room.clear(raw, blocks, 'votive')], city); world.add(p.group); return p;
}
