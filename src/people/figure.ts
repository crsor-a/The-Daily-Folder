// A finished person, ready to stand in a room: their skin and trimmings as meshes, and the numbers the shader needs.
import * as THREE from 'three';
import type { RoomUniforms } from '../voxel/material';
import type { Hull } from './build';
import type { Sculpt } from './sculpt';
import { faceUniforms, shadowMaterial, skinMaterial, skinUniforms, trimMaterial, type SkinUniforms } from './skin';
import type { Extra } from './trimmings';

const hold = (n: number) => { const a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a[i * 4] = 255; return a; };
function skinned(h: Hull): THREE.BufferGeometry { const g = new THREE.BufferGeometry(), n = h.at.length / 3; g.setAttribute('position', new THREE.BufferAttribute(h.at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(n * 3), 3, true)); g.setAttribute('bone', new THREE.BufferAttribute(h.bone, 4)); g.setAttribute('hold', new THREE.BufferAttribute(h.hold, 4, true)); g.setAttribute('region', new THREE.BufferAttribute(h.region, 1)); g.setAttribute('nearest', new THREE.BufferAttribute(Float32Array.from(h.near), 1)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(h.index) : h.index, 1)); return g; }
function trims(list: Extra[]): THREE.BufferGeometry | null {
  if (!list.length) return null; const at: number[] = [], nm: number[] = [], bn: number[] = [], pt: number[] = [], ix: number[] = []; for (const e of list) { const o = at.length / 3, n = e.at.length / 3; for (const v of e.at) at.push(v); for (const v of e.normal) nm.push(v); for (let i = 0; i < n; i++) { bn.push(e.bone, 0, 0, 0); pt.push(e.paint); } for (const i of e.index) ix.push(i + o); }
  const g = new THREE.BufferGeometry(), n = at.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3)); g.setAttribute('bone', new THREE.BufferAttribute(Uint8Array.from(bn), 4)); g.setAttribute('hold', new THREE.BufferAttribute(hold(n), 4, true)); g.setAttribute('region', new THREE.BufferAttribute(new Uint8Array(n), 1)); g.setAttribute('nearest', new THREE.BufferAttribute(Float32Array.from(pt), 1)); g.setIndex(ix); return g;
}
/** How far away someone is before the lighter skin takes over, in metres. */
export const FAR_AWAY = 4.4;
export class Figure {
  readonly object = new THREE.Group(); readonly U: SkinUniforms; readonly s: Sculpt; triangles = 0; /** What moves when they change rooms. */ readonly materials: THREE.Material[] = []; private made: { dispose(): void }[] = [];
  constructor(s: Sculpt, R: RoomUniforms, o: { weather?: boolean; sunny?: boolean; far?: boolean } = {}) {
    this.s = s; const U = this.U = skinUniforms(s.built, s.paints), T = s.tone; faceUniforms(U, s.live, { white: T.white, iris: T.iris, lash: T.lash, brow: T.brow, lip: T.lip, inside: [0.2, 0.075, 0.07] }, s.made);
    const skin = skinMaterial(R, U, o), shadow = o.weather || o.sunny ? shadowMaterial(U) : null, lod = new THREE.LOD(), sphere = new THREE.Sphere(new THREE.Vector3(0, s.height / 2, 0), s.height * 0.72), mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { g.boundingSphere = sphere; const q = new THREE.Mesh(g, m); if (shadow) { q.castShadow = true; q.customDepthMaterial = shadow; } this.made.push(g); return q; };
    this.materials.push(skin); const [near, far] = s.built.hulls.map((h) => mesh(skinned(h), skin)); this.triangles = s.built.hulls[0].index.length / 3; if (o.far) lod.addLevel(far, 0); else { lod.addLevel(near, 0); lod.addLevel(far, FAR_AWAY); } this.object.add(lod); this.made.push(skin, U.uIndex.value, U.uBrick.value, U.uBlock.value); if (shadow) this.made.push(shadow);
    const solid = trims(s.extras.filter((e) => !e.glass)), glass = trims(s.extras.filter((e) => e.glass)); if (solid) { const m = trimMaterial(R, U, o); this.made.push(m); this.materials.push(m); this.object.add(mesh(solid, m)); this.triangles += solid.index!.count / 3; } if (glass) { const m = trimMaterial(R, U, { ...o, glass: true }); this.made.push(m); this.materials.push(m); const q = mesh(glass, m); q.castShadow = false; q.renderOrder = 3; this.object.add(q); }
  }
  dispose() { this.object.removeFromParent(); this.made.forEach((m) => m.dispose()); }
}
