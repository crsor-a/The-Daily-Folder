// Something carved out of blocks that isn't a whole person: your own arms, a rod's handle, a fish. It hangs in a place, is lit by it, and moves by a handful of bones.
// The mesh sits at the place's own origin, and each bone is simply where that part is in the place.
import * as THREE from 'three';
import { moveBody } from '../voxel/material';
import type { Place } from '../voxel/place';
import type { ArmSculpt } from './arm';
import { skinned } from './figure';
import type { World } from '../world';
import { COUNT } from './bones';
import type { Hull } from './build';
import { paints, shadowMaterial, skinMaterial, skinUniforms, trimMaterial, type Paint, type SkinUniforms } from './skin';

const UP = [0.12, 0.12, 0, 0.52, 0.12, 0.12], BRIGHT = 1.35;
/** Light where something is, into the uniforms every body reads: lamps from six sides, and outdoors how much of the sky is over it. */
export class Lit {
  private six = Array.from({ length: 6 }, () => new THREE.Vector3());
  private to = new THREE.Vector3();
  /** A place outdoors baked without a grid of light (`s.grid` in its builder) can't say what its lamps give here, so it's worked out from the lamps themselves. Nothing gets in their way. */
  private near(p: Place, at: THREE.Vector3) {
    const S = this.six, t = this.to, R = p.room; S.forEach((v) => v.set(0, 0, 0)); for (const b of R.head.beacons ?? []) { const level = R.lamps[b.group]?.level ?? 0; if (level <= 0) continue; t.set(b.at[0], b.at[1], b.at[2]).sub(at); const d2 = Math.max(0.09, t.lengthSq()); if (d2 > 1600) continue; const e = (0.7 * b.cd * level * R.U.uLampK.value) / (Math.PI * d2), c = b.colour as [number, number, number]; t.normalize(); S.forEach((v, i) => { const a = i < 2 ? t.x : i < 4 ? t.y : t.z, k = e * (Math.max(0, i & 1 ? a : -a) + 0.07); v.x += c[0] * k; v.y += c[1] * k; v.z += c[2] * k; }); }
  }
  read(p: Place, at: THREE.Vector3, air: THREE.Vector3[], here?: THREE.Vector3) {
    if (p.kind === 'open' && !p.room.head.probes) this.near(p, at); else if (p.kind === 'open') p.room.lightAt(at, this.six, 'lamps', p.room.U.uLampK.value); else p.room.lightAt(at, this.six);
    air.forEach((v, i) => { const l = this.six[i % 6], b = l.x * 0.3 + l.y * 0.6 + l.z * 0.1; v.copy(l).multiplyScalar(b > BRIGHT ? (BRIGHT + (b - BRIGHT) * 0.28) / b : 1); });
    if (here) { here.set(1, 1, 1); if (p.kind === 'open' && p.room.head.probes) { p.room.lightAt(at, this.six, 'base', 1); here.set(0, 0, 0); this.six.forEach((v, i) => here.addScaledVector(v, UP[i])); } }
  }
}
export class Carved {
  readonly object: THREE.Mesh; readonly U: SkinUniforms; private shapes: THREE.BufferGeometry[]; private skin: THREE.MeshStandardMaterial | null = null; private shadow: THREE.Material | null = null; private key = ''; private lit = new Lit(); private cast: THREE.Mesh | null = null; place: Place | null = null;
  /** only: the triangles to draw, if not all of them. */
  constructor(readonly s: ArmSculpt, name: string, only?: (h: Hull) => Uint32Array) {
    this.U = skinUniforms(s.built, s.paints); this.shapes = s.built.hulls.slice(0, 2).filter((h) => h.index.length).map((h) => { const g = skinned(h, [-1, -1]); if (only) g.setIndex(new THREE.BufferAttribute(only(h), 1)); return g; }); this.object = new THREE.Mesh(this.shapes[0]); this.object.name = name; this.object.frustumCulled = false; this.object.visible = false;
  }
  /** How many triangles its lighter shape has, and its full one. */
  get triangles() { return this.shapes.map((g) => g.index!.count / 3); }
  /** Uses the lighter shape, for something far away. */
  far(on: boolean) { const g = this.shapes[on ? this.shapes.length - 1 : 0]; if (this.object.geometry !== g) this.object.geometry = g; }
  into(p: Place | null) {
    this.object.removeFromParent(); this.object.visible = !!p; this.place = p; if (!p) return this;
    const o = { weather: p.kind === 'open', sunny: p.kind === 'room' && p.room.head.groups.includes('day') }, key = JSON.stringify(o);
    if (this.skin && key === this.key) moveBody(this.skin, p.room.U); else { this.skin?.dispose(); this.shadow?.dispose(); this.key = key; this.object.material = this.skin = skinMaterial(p.room.U, this.U, o); this.shadow = o.weather || o.sunny ? shadowMaterial(this.U) : null; this.object.receiveShadow = !!this.shadow; this.cast?.removeFromParent(); this.cast = null; if (this.shadow) { const m = this.cast = new THREE.Mesh(this.shapes[this.shapes.length - 1], this.skin); m.castShadow = true; m.frustumCulled = false; m.customDepthMaterial = this.shadow as THREE.MeshDepthMaterial; m.layers.disableAll(); m.name = 'shadow'; this.object.add(m); } }   // the lighter shape is plenty for a shadow, and no camera is on its layer
    p.group.add(this.object); return this;
  }
  bone(n: number, m: THREE.Matrix4) { const e = m.elements, B = this.U.uBones.value; for (let r = 0; r < 3; r++) B[n * 3 + r].set(e[r], e[r + 4], e[r + 8], e[r + 12]); }
  light(at: THREE.Vector3) { if (this.place) this.lit.read(this.place, at, this.U.uAir.value, this.U.uHere.value); }
  dispose() { this.into(null); this.shapes.forEach((g) => g.dispose()); this.skin?.dispose(); this.shadow?.dispose(); for (const k of ['uIndex', 'uBrick', 'uBlock'] as const) this.U[k].value.dispose(); }
}
/** The uniforms of something smooth: no blocks, one bone, just paints and light. For trimMaterial. */
export function smoothUniforms(list: Paint[]): SkinUniforms {
  const four = () => Array.from({ length: 8 }, () => new THREE.Vector4()), none = () => ({ value: new THREE.Texture() });
  return { uIndex: none(), uBrick: none(), uBlock: none(), uAt: { value: four() }, uDim: { value: four() }, uPaints: { value: paints(list) }, uBones: { value: Array.from({ length: COUNT * 3 }, (_, i) => new THREE.Vector4(i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0, 0)) }, uAir: { value: Array.from({ length: 18 }, () => new THREE.Vector3()) }, uAirY: { value: new THREE.Vector3(-1, 0, 1) }, uHere: { value: new THREE.Vector3(1, 1, 1) }, uFace: { value: Array.from({ length: 11 }, () => new THREE.Vector4()) }, uTints: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uSway: { value: new THREE.Vector4(0, 0, 0, 0) } };
}
/** One smooth mesh whose corners are moved every frame: a rod that bends, the line on it, the float at the end. */
export class Supple {
  readonly mesh: THREE.Mesh; readonly U: SkinUniforms; private g = new THREE.BufferGeometry(); private at: Float32Array; private nm: Float32Array; private pt: Float32Array; private ix: number[] = []; private n = 0; private i = 0; private lit = new Lit();
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private t = new THREE.Vector3(); private u = new THREE.Vector3(); private w = new THREE.Vector3(); private o = new THREE.Vector3(); private material: THREE.MeshStandardMaterial | null = null; private place: Place | null = null; private first = true;
  constructor(room: number, list: Paint[], name: string) { this.U = smoothUniforms(list); this.at = new Float32Array(room * 3); this.nm = new Float32Array(room * 3); this.pt = new Float32Array(room); this.mesh = new THREE.Mesh(this.g); this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.visible = false; }
  into(p: Place | null) { this.mesh.removeFromParent(); this.mesh.visible = !!p; this.place = p; if (!p) return this; const sky = { weather: p.kind === 'open', sunny: p.kind === 'room' && p.room.head.groups.includes('day') }; this.material?.dispose(); this.mesh.material = this.material = trimMaterial(p.room.U, this.U, sky); this.mesh.receiveShadow = true; p.group.add(this.mesh); return this; }
  light(at: THREE.Vector3) { if (this.place) this.lit.read(this.place, at, this.U.uAir.value, this.U.uHere.value); }
  /** Starts the frame's drawing over. Every frame must draw the same shapes in the same order. */
  begin() { this.n = 0; }
  private corner(p: THREE.Vector3, n: THREE.Vector3, paint: number) { const i = this.n++; if (i >= this.pt.length) throw new Error('Supple: not enough room'); this.at[i * 3] = p.x; this.at[i * 3 + 1] = p.y; this.at[i * 3 + 2] = p.z; this.nm[i * 3] = n.x; this.nm[i * 3 + 1] = n.y; this.nm[i * 3 + 2] = n.z; this.pt[i] = paint; }
  /** A tube along points. r and paint may change along the way. up: any direction it doesn't run along, so it never twists. */
  tube(p: THREE.Vector3[], count: number, r: (i: number) => number, paint: number | ((i: number) => number), sides = 6, closed = false) {
    const { a, b, t, u, w, o } = this, start = this.n; let had = false;
    for (let i = 0; i < count; i++) {
      a.copy(p[closed ? (i + count - 1) % count : Math.max(0, i - 1)]); b.copy(p[closed ? (i + 1) % count : Math.min(count - 1, i + 1)]); t.copy(b).sub(a); if (t.lengthSq() < 1e-12) t.set(0, 1, 0); t.normalize();
      if (!had) { u.set(0, 1, 0); if (Math.abs(t.y) > 0.9) u.set(1, 0, 0); had = true; } u.addScaledVector(t, -u.dot(t)); if (u.lengthSq() < 1e-6) { u.set(0, 1, 0); if (Math.abs(t.y) > 0.9) u.set(1, 0, 0); u.addScaledVector(t, -u.dot(t)); } u.normalize(); w.crossVectors(t, u); const R = r(i), q = typeof paint === 'number' ? paint : paint(i);
      for (let k = 0; k < sides; k++) { const g = (k / sides) * Math.PI * 2; o.copy(u).multiplyScalar(Math.cos(g)).addScaledVector(w, Math.sin(g)); b.copy(p[i]).addScaledVector(o, R); this.corner(b, o, q); }
    }
    if (this.first) for (let i = 0; i < (closed ? count : count - 1); i++) for (let k = 0; k < sides; k++) { const j = (i + 1) % count, A = start + i * sides + k, B = start + i * sides + ((k + 1) % sides), C = start + j * sides + k, D = start + j * sides + ((k + 1) % sides); this.ix.push(A, B, D, A, D, C); }
  }
  /** Something turned on a lathe, standing at a place: rows of [height, thickness, paint]. m takes it there. */
  lathe(rows: readonly (readonly [number, number, number])[], m: THREE.Matrix4, sides = 9, fat = 0) {
    const start = this.n, { b, o } = this; rows.forEach(([y, r, q], i) => { const up = rows[Math.min(rows.length - 1, i + 1)], dn = rows[Math.max(0, i - 1)], slope = Math.atan2(dn[1] - up[1], Math.max(1e-5, up[0] - dn[0])); for (let k = 0; k < sides; k++) { const g = (k / sides) * Math.PI * 2, c = Math.cos(g), s = Math.sin(g), R = Math.max(r, fat); b.set(c * R, y, s * R).applyMatrix4(m); o.set(c * Math.cos(slope), Math.sin(slope), s * Math.cos(slope)).transformDirection(m); this.corner(b, o, q); } });
    if (this.first) for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sides; k++) { const A = start + i * sides + k, B = start + i * sides + ((k + 1) % sides), C = A + sides, D = B + sides; this.ix.push(A, D, B, A, C, D); }
  }
  end() {
    const g = this.g; if (this.first) { this.first = false; const n = this.n; g.setAttribute('position', new THREE.BufferAttribute(this.at.slice(0, n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nm.slice(0, n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('nearest', new THREE.BufferAttribute(this.pt.slice(0, n), 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('bone', new THREE.BufferAttribute(new Uint8Array(n * 4), 4)); const h = new Uint8Array(n * 4); for (let i = 0; i < n; i++) h[i * 4] = 255; g.setAttribute('hold', new THREE.BufferAttribute(h, 4, true)); g.setAttribute('region', new THREE.BufferAttribute(new Uint8Array(n), 1)); g.setIndex(this.ix); this.i = n; return; }
    if (this.n !== this.i) throw new Error(`Supple drew ${this.n} corners, not ${this.i}`); for (const [k, from] of [['position', this.at], ['normal', this.nm], ['nearest', this.pt]] as const) { const a = g.getAttribute(k) as THREE.BufferAttribute; (a.array as Float32Array).set(from.subarray(0, a.array.length)); a.needsUpdate = true; }
  }
  get corners() { return this.i; }
  dispose() { this.into(null); this.g.dispose(); this.material?.dispose(); }
}
/** How wide one dot of the picture is a metre away: nothing thin may be drawn thinner than about this, or it breaks up into dashes. */
export const dot = (w: World) => (2 * Math.tan((w.camera.fov * Math.PI) / 360)) / Math.max(200, w.gl.domElement.height);
