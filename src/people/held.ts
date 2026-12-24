// Things in people's hands: small, smooth, and made once for whoever picks one up. Each knows how it sits in a palm.
// Modelled round the middle of the grip: x through the palm, y towards the thumb, z along the fingers. Anything that has to stay upright or point somewhere says so.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { RoomUniforms } from '../voxel/material';
import type { Thing } from './acting';
import type { Reel } from '../voxel/film';
import type { Place } from '../voxel/place';
import { B, COUNT, type Bones } from './bones';
import { mix, type P3 } from './sdf';
import { paints, shadowMaterial, trimMaterial, type Paint, type SkinUniforms } from './skin';

/** How something sits in a hand. at: out of the palm, towards the thumb (metres), and down the hand (1 is the fingertips). turn: radians. as: what it lines up with; left out, the hand itself. */
export interface Grip { at: P3; turn: P3; as?: 'up' | 'eyes' }
/** For the hand that has it, then the other one. */
export const GRIP: Record<Thing | 'pen', [Grip, Grip?]> = {
  pen: [{ at: [0.026, 0.026, 0.72], turn: [-0.95, -0.25, 0] }],
  folder: [{ at: [0.0225, -0.01, 1.0], turn: [0, 0, 0] }], papers: [{ at: [0.0195, -0.005, 1.16], turn: [0, 0, 0] }], notebook: [{ at: [0.026, 0.026, 0.72], turn: [-0.95, -0.25, 0] }, { at: [0.021, 0.0, 0.66], turn: [0, 0, 0] }],
  microphone: [{ at: [0.027, 0.0, 0.53], turn: [0, 0, 0] }], camera: [{ at: [0.0, 0.0, 0.5], turn: [0, 0, 0], as: 'eyes' }], phone: [{ at: [0.024, 0, 0.62], turn: [0, 0, 0] }], coffee: [{ at: [0.044, 0, 0.5], turn: [0, 0, 0], as: 'up' }],
  briefcase: [{ at: [0.024, 0, 0.54], turn: [0, 0, 0], as: 'up' }], recorder: [{ at: [0.026, 0.01, 0.53], turn: [0, 0, 0] }], tissue: [{ at: [0.03, 0.016, 0.82], turn: [0.3, 0.4, 0] }],
};
const WHITE = 0, MANILA = 1, MANILA2 = 2, INK = 3, BLACK = 4, STEEL = 5, GLASS = 6, LEATHER = 7, BRASS = 8, CARD = 9, SLEEVE = 10, MESH = 11, VIOLET = 12, SCREEN = 13, BLUE = 14;
const p = (r: number, g: number, b: number, rough: number, metal = 0): Paint => ({ a: [r, g, b], r: rough, metal, grain: 0 });
export const PAINT: Paint[] = [p(0.93, 0.92, 0.89, 0.85), p(0.83, 0.7, 0.47, 0.75), p(0.75, 0.61, 0.39, 0.78), p(0.36, 0.37, 0.4, 0.8), p(0.075, 0.078, 0.085, 0.42), p(0.74, 0.75, 0.77, 0.24, 1), p(0.03, 0.035, 0.055, 0.06, 0.3), p(0.24, 0.135, 0.085, 0.42), p(0.78, 0.62, 0.36, 0.26, 1), p(0.95, 0.94, 0.92, 0.55), p(0.56, 0.41, 0.28, 0.85), p(0.33, 0.34, 0.36, 0.5, 0.8), p(0.42, 0.33, 0.64, 0.5), p(0.05, 0.06, 0.09, 0.08), p(0.12, 0.2, 0.42, 0.5)];

export class Pile {
  /** lite: for a crowd, with no soft corners and nothing too small to see from six metres. */
  constructor(private lite = false) {}
  at: number[] = []; normal: number[] = []; bone: number[] = []; paint: number[] = []; index: number[] = [];
  add(g: THREE.BufferGeometry, paint: number, o: { p?: P3; r?: P3; bone?: number; bend?: (v: THREE.Vector3) => void } = {}): this {
    if (this.lite && (paint === INK || g.type === 'TorusGeometry')) return this; const n = this.at.length / 3, m = new THREE.Matrix4().compose(new THREE.Vector3(...(o.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); if (o.bend) { const a = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); o.bend(v); a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    const a = g.getAttribute('position'), q = g.getAttribute('normal'); for (let i = 0; i < a.count; i++) { this.at.push(a.getX(i), a.getY(i), a.getZ(i)); this.normal.push(q.getX(i), q.getY(i), q.getZ(i)); this.bone.push(o.bone ?? B.held, 0, 0, 0); this.paint.push(paint); }
    const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) this.index.push(ix.getX(i) + n); else for (let i = 0; i < a.count; i++) this.index.push(i + n); g.dispose(); return this;
  }
  box(w: P3, paint: number, at: P3 = [0, 0, 0], r = 0.002, o: { r?: P3; bone?: number } = {}) { return this.add(this.lite ? new THREE.BoxGeometry(...w) : new RoundedBoxGeometry(...w, 2, Math.min(r, ...w.map((v) => v * 0.49))), paint, { p: at, ...o }); }
  /** Turned on a lathe round the y axis: [radius, height] from bottom to top. */
  turned(rows: [number, number][], paint: number, at: P3 = [0, 0, 0], o: { r?: P3; bone?: number; n?: number } = {}) { return this.add(new THREE.LatheGeometry(rows.map(([a, b]) => new THREE.Vector2(a, b)), this.lite ? 8 : o.n ?? 20), paint, { p: at, ...o }); }
  tube(v: P3[], r: number, paint: number, o: { bone?: number; closed?: boolean } = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v.map((q) => new THREE.Vector3(...q)), o.closed), this.lite ? 6 : o.closed ? 28 : 18, r, this.lite ? 4 : 7, o.closed), paint, { bone: o.bone }); }
  done(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(), n = this.paint.length, hold = new Uint8Array(n * 4); for (let i = 0; i < n; i++) hold[i * 4] = 255; g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3)); g.setAttribute('bone', new THREE.BufferAttribute(Uint8Array.from(this.bone), 4)); g.setAttribute('hold', new THREE.BufferAttribute(hold, 4, true)); g.setAttribute('region', new THREE.BufferAttribute(new Uint8Array(n), 1)); g.setAttribute('nearest', new THREE.Float32BufferAttribute(this.paint, 1)); g.setIndex(this.index); return g; }
}
/** A sheet of paper: x is through it. It sags a little away from the hand. */
const sheet = (k: Pile, w: number, h: number, paint: number, x: number, y: number, z: number, turn: number, sag: number, lines = false) => {
  const bend = (v: THREE.Vector3) => { const q = Math.max(0, v.z + h * 0.18) / h; v.x += sag * q * q; }; k.add(new THREE.BoxGeometry(0.0007, w, h, 1, 1, 9), paint, { p: [x, y, z], r: [turn, 0, 0], bend }); if (lines) for (const s of [1, -1]) for (let i = 0; i < 13; i++) k.add(new THREE.BoxGeometry(0.0003, w * (i % 5 === 4 ? 0.42 : 0.72), 0.0024), INK, { p: [x + s * 0.0006, y + (i % 5 === 4 ? -w * 0.15 : 0), z - h * 0.36 + i * h * 0.057], r: [turn, 0, 0], bend });
};
const pen = (k: Pile) => { k.turned([[0, -0.07], [0.0008, -0.0695], [0.0034, -0.058], [0.0042, -0.045], [0.0042, 0.066], [0.0032, 0.07], [0, 0.0705]], BLACK, [0, 0, 0], { r: [-Math.PI / 2, 0, 0], n: 12 }).turned([[0.0045, -0.044], [0.0045, -0.04]], BRASS, [0, 0, 0], { r: [-Math.PI / 2, 0, 0], n: 12 }); };
export const MAKE: Record<Thing | 'pen', (k: Pile) => void> = {
  pen,
  folder: (k) => { for (const [s, c] of [[1, MANILA], [-1, MANILA2]] as const) k.box([0.0014, 0.31, 0.226], c, [s * 0.0042, 0, 0], 0.0007, { r: [0, s * 0.012, 0] }); k.box([0.0014, 0.085, 0.014], MANILA, [-0.0042, 0.09, -0.118], 0.0007); k.box([0.0016, 0.05, 0.006], WHITE, [-0.0046, 0.09, -0.119], 0.0006); for (let i = 0; i < 4; i++) sheet(k, 0.292, 0.212, WHITE, -0.0024 + i * 0.0016, (i % 2 ? 1 : -1) * 0.003, 0.004 + i * 0.0022, 0.004 * (i - 1.5), 0.001); k.add(new THREE.CylinderGeometry(0.0033, 0.0033, 0.31, 8), MANILA2, { p: [0, 0, 0.113] }); },
  papers: (k) => { [[-0.002, 0.004, 0, -0.05], [-0.0007, -0.004, 0.006, 0.02], [0.0008, 0.003, -0.003, 0.055], [0.002, 0, 0.002, -0.012]].forEach(([x, y, z, t], i) => sheet(k, 0.21, 0.292, WHITE, x, y, z, t, 0.022 + 0.006 * i, i === 3 || i === 0)); k.tube([[0.0035, 0.07, -0.128], [0.0035, 0.07, -0.108], [0.0036, 0.076, -0.108], [0.0036, 0.076, -0.132], [0.0036, 0.066, -0.132], [0.0036, 0.066, -0.112]], 0.0006, STEEL); },
  notebook: (k) => { const o = { bone: B.held2 }; k.box([0.0095, 0.102, 0.148], BLUE, [0, 0, 0], 0.002, o); k.box([0.0075, 0.098, 0.144], WHITE, [0.0022, 0, 0], 0.001, o); k.box([0.0075, 0.098, 0.144], WHITE, [-0.0022, 0, 0], 0.001, o); for (let i = 0; i < 11; i++) k.add(new THREE.TorusGeometry(0.0072, 0.0008, 5, 12), STEEL, { p: [0, -0.043 + i * 0.0086, 0.073], r: [0, 0, 0], ...o }); for (const s of [1, -1]) for (let i = 0; i < 9; i++) k.box([0.0004, 0.07 - (i % 4) * 0.012, 0.0018], INK, [s * 0.0061, -0.004 - (i % 4) * 0.004, -0.055 + i * 0.012], 0.0002, o); pen(k); },
  microphone: (k) => { k.turned([[0, -0.1], [0.011, -0.099], [0.0125, -0.094], [0.0145, 0.045], [0.017, 0.07], [0.0195, 0.077], [0, 0.078]], BLACK).turned([[0.0205, 0.077], [0.0212, 0.081], [0.0205, 0.085]], STEEL).turned([[0.019, 0.084], [0.0245, 0.096], [0.0262, 0.109], [0.024, 0.122], [0.0165, 0.133], [0.007, 0.138], [0, 0.139]], MESH); k.box([0.05, 0.036, 0.05], VIOLET, [0, 0.058, 0], 0.005); for (const s of [1, -1]) { k.box([0.0008, 0.0055, 0.03], WHITE, [s * 0.0252, 0.062, 0], 0.0003); k.box([0.03, 0.0055, 0.0008], WHITE, [0, 0.062, s * 0.0252], 0.0003); } },
  // Its own right hand holds the grip; +z is where it points
  camera: (k) => { k.box([0.138, 0.092, 0.058], BLACK, [0.064, 0.008, 0.004], 0.01); k.box([0.034, 0.096, 0.076], BLACK, [0.006, 0.006, 0.012], 0.013); k.box([0.058, 0.03, 0.05], BLACK, [0.074, 0.064, 0.004], 0.008); k.box([0.05, 0.034, 0.046], BLACK, [0.074, 0.098, 0], 0.006); k.box([0.046, 0.03, 0.002], WHITE, [0.074, 0.098, 0.0235], 0.001); const o = { r: [Math.PI / 2, 0, 0] as P3, n: 28 }; k.turned([[0.033, 0], [0.036, 0.008], [0.036, 0.05], [0.034, 0.052], [0.034, 0.06], [0.0375, 0.063], [0.0375, 0.115], [0.04, 0.12], [0.04, 0.15], [0.036, 0.151], [0.034, 0.138]], BLACK, [0.074, 0.006, 0.03], o); k.turned([[0.0365, 0.054], [0.0365, 0.058]], BRASS, [0.074, 0.006, 0.03], o); k.turned([[0.035, 0.139], [0.02, 0.143], [0, 0.144]], GLASS, [0.074, 0.006, 0.03], o); k.turned([[0.0065, 0], [0.0065, 0.006], [0, 0.0065]], STEEL, [0.006, 0.053, 0.028], { n: 12 }); k.box([0.06, 0.044, 0.002], SCREEN, [0.076, 0.004, -0.0255], 0.001); },
  phone: (k) => { k.box([0.0082, 0.073, 0.15], BLACK, [0, 0, 0], 0.0038); k.box([0.0006, 0.069, 0.146], SCREEN, [0.0041, 0, 0], 0.0003); k.box([0.0006, 0.069, 0.146], SCREEN, [-0.0041, 0, 0], 0.0003); },
  coffee: (k) => { k.turned([[0, -0.058], [0.0275, -0.058], [0.0285, -0.055], [0.0385, 0.052], [0.0395, 0.054]], CARD, [0, 0, 0], { n: 28 }).turned([[0.0322, -0.03], [0.0334, -0.03], [0.0378, 0.024], [0.0366, 0.024]], SLEEVE, [0, 0, 0], { n: 28 }).turned([[0.0405, 0.05], [0.0412, 0.053], [0.0405, 0.06], [0.037, 0.0625], [0.0345, 0.066], [0, 0.0655]], BLACK, [0, 0, 0], { n: 28 }); },
  briefcase: (k) => { k.box([0.092, 0.285, 0.41], LEATHER, [0, -0.2, 0], 0.013); k.box([0.0955, 0.012, 0.413], BLACK, [0, -0.135, 0], 0.005); k.tube([[0, -0.058, -0.066], [0, -0.03, -0.064], [0, -0.004, -0.052], [0, 0, -0.03], [0, 0, 0.03], [0, -0.004, 0.052], [0, -0.03, 0.064], [0, -0.058, 0.066]], 0.0095, LEATHER); for (const s of [1, -1]) { k.box([0.016, 0.018, 0.016], BRASS, [0, -0.052, s * 0.066], 0.003); k.box([0.006, 0.03, 0.026], BRASS, [0.047, -0.13, s * 0.12], 0.002); k.box([0.006, 0.03, 0.026], BRASS, [-0.047, -0.13, s * 0.12], 0.002); } },
  recorder: (k) => { k.box([0.0165, 0.112, 0.043], BLACK, [0, 0.02, 0], 0.005); for (const s of [1, -1]) { k.box([0.0008, 0.032, 0.031], SCREEN, [s * 0.0083, 0.048, 0], 0.0003); k.box([0.001, 0.01, 0.01], STEEL, [s * 0.0083, 0.018, 0], 0.0004); } for (const s of [1, -1]) k.turned([[0.0058, 0], [0.0066, 0.006], [0.0062, 0.016], [0, 0.018]], MESH, [0, 0.074, s * 0.012], { n: 12, r: [s * 0.35, 0, 0] }); },
  tissue: (k) => { const g = new THREE.IcosahedronGeometry(0.03, 3), a = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const n = Math.sin(v.x * 190 + v.y * 90) * Math.sin(v.y * 150 - v.z * 170) * Math.sin(v.z * 130 + 1), s = 1 + 0.42 * n; a.setXYZ(i, v.x * s * 0.62, v.y * s * 1.05, v.z * s * 1.25 + 0.012); } g.computeVertexNormals(); k.add(g, WHITE); },
};

/** What one person can be seen holding. Everything is made the first time it's needed. */
export class Held {
  readonly object = new THREE.Group(); readonly material: THREE.MeshStandardMaterial; private made = new Map<string, THREE.Mesh>(); private depth: THREE.Material | null = null;
  constructor(R: RoomUniforms, U: SkinUniforms, private b: Bones, private wrist: number, o: { weather?: boolean; sunny?: boolean }) { this.material = trimMaterial(R, { ...U, uPaints: { value: paints(PAINT) } }, o); if (o.weather || o.sunny) this.depth = shadowMaterial(U); }
  private get(name: string, make: (k: Pile) => void): THREE.Mesh { let m = this.made.get(name); if (!m) { const k = new Pile(); make(k); m = new THREE.Mesh(k.done(), this.material); m.frustumCulled = false; if (this.depth) { m.castShadow = m.receiveShadow = true; m.customDepthMaterial = this.depth; } this.made.set(name, m); this.object.add(m); } return m; }
  show(thing: Thing | 'pen' | null, bound: boolean) { if (thing) this.get(thing, MAKE[thing]); if (bound) this.get('cuffs', (k) => this.cuffs(k)); for (const [n, m] of this.made) m.visible = n === thing || (n === 'cuffs' && bound); }
  /** A steel ring on each wrist, and three links between them. */
  private cuffs(k: Pile) {
    for (const s of ['L', 'R'] as const) { const a = new THREE.Vector3(...this.b.at[`hand${s}`]), d = a.clone().sub(new THREE.Vector3(...this.b.at[`fore${s}`])).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d), e = new THREE.Euler().setFromQuaternion(q), bone = B[`fore${s}`]; for (const t of [-0.004, 0.0045]) { const c = a.clone().addScaledVector(d, t); k.add(new THREE.TorusGeometry(this.wrist + 0.0035, 0.0036, 8, 28), STEEL, { p: c.toArray() as P3, r: [e.x, e.y, e.z], bone }); } }
    for (let i = 0; i < 5; i++) { const x = mix(-0.32, 0.32, i / 4), r = 0.0075; k.tube(Array.from({ length: 9 }, (_, j) => { const t = (j / 9) * Math.PI * 2, y = Math.sin(t) * r; return [x + Math.cos(t) * 0.12, (i % 2 ? y : 0) - 0.012 * (1 - (i - 2) ** 2 / 4), i % 2 ? 0 : y] as P3; }), 0.0021, STEEL, { bone: B.held2, closed: true }); }
  }
  dispose() { this.object.removeFromParent(); this.made.forEach((m) => m.geometry.dispose()); this.material.dispose(); this.depth?.dispose(); }
}
/** How something rests on a table: from its middle down to what it stands on, and whether it stands up or lies down. */
const RESTS: Record<Thing, [under: number, stands?: boolean]> = { folder: [0.0055], papers: [0.003], notebook: [0.0052], microphone: [0.026], camera: [0.04, true], phone: [0.0044], coffee: [0.058, true], briefcase: [0.343, true], recorder: [0.0085], tissue: [0.018] };
/** Something somebody has let go of. It belongs to the scene from then on: lit by the room, moved by whoever wants to. */
export class Laid {
  readonly object = new THREE.Group(); private material: THREE.MeshStandardMaterial; private mesh: THREE.Mesh; private U: SkinUniforms;
  /** from: where it was in the hand, as `person.do(…, { moment })` hands it over. */
  constructor(readonly what: Thing, private place: Place, from: THREE.Matrix4) {
    const four = () => Array.from({ length: 8 }, () => new THREE.Vector4()), sky = { weather: place.kind === 'open', sunny: place.kind === 'room' && place.room.head.groups.includes('day') };
    this.U = { uIndex: { value: new THREE.Texture() }, uBrick: { value: new THREE.Texture() }, uBlock: { value: new THREE.Texture() }, uAt: { value: four() }, uDim: { value: four() }, uPaints: { value: paints(PAINT) }, uBones: { value: Array.from({ length: COUNT * 3 }, (_, i) => new THREE.Vector4(i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0, 0)) }, uAir: { value: Array.from({ length: 18 }, () => new THREE.Vector3()) }, uAirY: { value: new THREE.Vector3(-1, 0, 1) }, uHere: { value: new THREE.Vector3(1, 1, 1) }, uFace: { value: Array.from({ length: 11 }, () => new THREE.Vector4()) }, uTints: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uSway: { value: new THREE.Vector4(0, 0, 0, 0) } };
    this.material = trimMaterial(place.room.U, this.U, sky); const k = new Pile(); MAKE[what](k); this.mesh = new THREE.Mesh(k.done(), this.material); this.mesh.receiveShadow = true; this.object.add(this.mesh); from.decompose(this.object.position, this.object.quaternion, this.object.scale); this.object.scale.setScalar(1); place.group.add(this.object); this.light();
  }
  /** Reads the room's light where it is. Call it if it's carried somewhere else. */
  light() { const six = this.U.uAir.value.slice(0, 6), p = this.place, at = this.object.position.clone(); at.y += 0.05; if (p.kind === 'open') p.room.lightAt(at, six, 'lamps', p.room.U.uLampK.value); else p.room.lightAt(at, six); for (let i = 6; i < 18; i++) this.U.uAir.value[i].copy(six[i % 6]); }
  /** Drops onto something flat: to is a spot on its surface, yaw which way it ends up pointing. It slaps down and slides a little. */
  async fall(reel: Reel, to: P3, yaw = 0, seconds = 0.3) {
    const o = this.object, [under, stands] = RESTS[this.what], a = o.position.clone(), b = new THREE.Vector3(to[0], to[1] + under, to[2]), q = o.quaternion.clone(), z = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(up, z), end = new THREE.Quaternion().setFromRotationMatrix(stands ? new THREE.Matrix4().makeBasis(side, up, z) : new THREE.Matrix4().makeBasis(up, side.negate(), z)), way = b.clone().sub(a).setY(0), slip = way.length() ? way.normalize().multiplyScalar(stands ? 0 : 0.035) : way;
    await reel.move(seconds, (k) => { o.position.lerpVectors(a, b, k).addScaledVector(slip, -k); o.position.y = a.y + (b.y - a.y) * k * k; o.quaternion.slerpQuaternions(q, end, Math.min(1, k * 1.15)); }, (x) => x);
    await reel.move(0.22, (k) => { o.position.copy(b).addScaledVector(slip, k - 1); }, (x) => 1 - (1 - x) ** 3); this.light();
  }
  dispose() { this.object.removeFromParent(); this.mesh.geometry.dispose(); this.material.dispose(); }
}
