// A loose object: something baked on its own (kind='prop') that can stand, be carried or be handed over anywhere, and takes its light from wherever it is.
// Indoors it reads the room's stored light at its middle; outdoors it gets the sun, sky, rain and snow like anything else. This is also how people will be lit.
import * as THREE from 'three';
import type { World } from '../world';
import { clearMaterial } from './clear';
import { Shades } from './fx';
import type { Place } from './place';
import { loadRoom, Room } from './room';
import type { Raw } from './load';
import type { Blocks } from './palette';

const Y = new THREE.Vector3(0, 1, 0), q2 = new THREE.Quaternion();
const SHARED = ['uProbe', 'uProbeLod', 'uOpenSide', 'uShine', 'uBurst', 'uLampK', 'uRoomK', 'uGlowK'] as const, UP = [0.12, 0.12, 0, 0.52, 0.12, 0.12];
export class Loose {
  readonly group = new THREE.Group(); private shade: THREE.Mesh; private shades = new Shades(); private middle = new THREE.Vector3(); private size: number; private six = Array.from({ length: 6 }, () => new THREE.Vector3()); private place: Place | null = null; private casts: THREE.Object3D[] | null = null; private lit = true; private in = new THREE.Vector3(); private inv = new THREE.Matrix4(); private up = 0; private back = new THREE.Quaternion(); private turn = new THREE.Euler();
  constructor(readonly world: World, readonly room: Room, raw: Raw, own?: Blocks) {
    this.group.add(room.group); room.group.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(room.group); b.getCenter(this.middle); const s = b.getSize(new THREE.Vector3()); this.size = Math.max(s.x, s.z);
    Room.clear(raw, own).forEach(({ block: m, geometry }) => { const c = new THREE.Mesh(geometry, clearMaterial(world, room.U, { tint: m.tint, body: m.body })); c.renderOrder = 958; c.userData.weather = { shelter: false }; this.group.add(c); });
    this.shade = this.shades.make(this.size * 1.7 + 0.04, 0.7); this.shade.position.y = 0.003; this.group.add(this.shade); this.group.visible = false;
  }
  get parts() { return this.room.parts; }
  /** Hands it to a place, or takes it out of the picture. Load it with the same `outdoors` as the place it goes to. */
  into(p: Place | null) { this.place = p; this.group.removeFromParent(); this.group.visible = !!p; if (p) p.group.add(this.group); return this; }
  put(x: number, y: number, z: number, yaw = 0) { this.group.position.set(x, y, z); this.group.rotation.y = yaw; if (this.place) this.place.stale = true; return this; }
  /** How far off the floor it is: its shadow spreads and fades as it is lifted. */
  lift(m: number) { this.up = m; const k = 1 + m * 1.5; this.shade.scale.set(k, 1, k); this.shade.visible = m < 0.5; }
  tick() {
    const p = this.place; if (!p) return; const U = this.room.U, R = p.room.U; for (const k of SHARED) { const a = U[k], b = R[k]; if (a.value instanceof THREE.Vector4) a.value.copy(b.value as THREE.Vector4); else (a as { value: unknown }).value = b.value; } U.uProbeAt.value.copy(R.uProbeAt.value); U.uBoxLo.value.copy(R.uBoxLo.value); U.uBoxHi.value.copy(R.uBoxHi.value);
    this.group.updateWorldMatrix(true, false); this.in.copy(this.middle).applyMatrix4(this.group.matrixWorld).applyMatrix4(this.inv.copy(p.group.matrixWorld).invert());
    if (p.kind === 'open') { p.room.lightAt(this.in, U.uCube.value, 'lamps', R.uLampK.value); p.room.lightAt(this.in, this.six, 'base', 1); U.uHere.value.set(0, 0, 0); if (p.room.head.probes) this.six.forEach((v, i) => U.uHere.value.addScaledVector(v, UP[i])); else U.uHere.value.set(1, 1, 1); }
    else p.room.lightAt(this.in, U.uCube.value, 'all', R.uRoomK.value);
    this.room.tick(); if (p.split) this.shadow(p.sunlit(this.in, this.size * 0.75 + 0.1));
    // The shadow lies flat under the middle of it, however it's tilted
    const q = this.group.quaternion, yaw = this.turn.setFromQuaternion(q, 'YXZ').y, s = this.shade; this.back.copy(q).invert(); s.position.copy(this.middle).applyQuaternion(q); s.position.y = 0.003 - this.up; s.position.applyQuaternion(this.back); s.quaternion.copy(this.back).multiply(q2.setFromAxisAngle(Y, yaw));
  }
  /** Whether it throws a sun shadow. */
  private shadow(on: boolean) { if (on === this.lit) return; this.lit = on; if (!this.casts) { this.casts = []; this.group.traverse((o) => { if (o.castShadow) this.casts!.push(o); }); } this.casts.forEach((o) => { o.castShadow = on; }); }
  dispose() { this.into(null); this.shades.dispose(); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.room.dispose(); }
}
/** where: 'room', 'sunny' (a room with daylight in it), or 'outdoors'. */
export async function loadLoose(world: World, o: { base: string; name: string; own?: unknown; where: 'room' | 'sunny' | 'outdoors' }): Promise<Loose> {
  const own = o.own as Blocks | undefined, { room, raw } = await loadRoom(world.gl, { base: o.base, name: o.name, own, look: { loose: true, weather: o.where === 'outdoors', sunny: o.where === 'sunny' } }); return new Loose(world, room, raw, own);
}
