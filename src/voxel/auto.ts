// One car, close to: the one somebody arrives in. Hollow, with clear glass, seats and a wheel; its front wheels steer, its doors and boot open, and its headlights really light what's in front of them.
// For a street full of cars seen from the pavement use traffic.ts instead. Written up in docs/fine-voxel-engine.md ▸ A car somebody arrives in.
//
//   const car = new Auto(world, place, { base: `${import.meta.env.BASE_URL}flyby/`, look: autoLook(`flyby:${day}:car`), ground: (x, z) => lake.height(x, z) }); await car.ready;
//   await car.drive(reel, road, { speed: 12 });        // stops on the last point
//   await car.door(reel, 'driver', true);              // then car.seat('driver') and car.beside('driver') say where somebody gets out
//   every frame: car.tick(t, dt)
//
// Make it while the game loads: its headlight is a real lamp, and the first time a lamp joins a scene every material has to be made again. It's a handful of draws however much of it is open.
import * as THREE from 'three';
import type { World } from '../world';
import { seeded } from '../games/tickets';
import { Path } from './drive';
import { ease, type Reel } from './film';
import { smoothGeometry } from './load';
import { blockMaterial } from './material';
import { library } from './palette';
import type { Place } from './place';
import { loadRoom, type Room } from './room';

type V3 = [number, number, number];
interface Hinge { at: V3; axis: V3; swing: number }
interface Model { long: number; wide: number; tall: number; axles: [number, number]; track: number; wheel: number; belt: number; floor: number; hinges: Record<'L' | 'R' | 'boot', Hinge>; seat: V3; helm: V3; door: [number, number]; roof?: [number, number]; slung?: V3; spare?: V3; head: V3; tail: V3 }
/** Which car it is today. kind: hatch, estate, boxy, pickup or camper. paint: a colour. extras: what's on it, from rack, tubes, canoe, box and bags. */
export interface AutoLook { kind: string; paint: string; extras: string[] }

export const AUTO_KINDS = ['hatch', 'estate', 'boxy', 'pickup', 'camper'];
const PAINTS: Record<string, string[]> = {
  hatch: ['#b8382b', '#d9a92f', '#3f7f8c', '#d8d3c4', '#7f9f62', '#c8642c', '#5a4a78', '#8fb5bd'], estate: ['#d9ccaa', '#2f5644', '#6e2a28', '#33506e', '#a9793f', '#8d9a86'],
  boxy: ['#5b6b45', '#c2a56b', '#2f4d5e', '#a5452c', '#ccc6b4', '#6f7f86', '#3b3f3a'], pickup: ['#3a6a8a', '#a33a2a', '#4d6b4c', '#c78a2c', '#77838a', '#6a4a33', '#7fa6a0'], camper: ['#cf6a32', '#4f8f8a', '#c9a227', '#5d7f4e', '#a8443a', '#5b87ad', '#c98f86'],
};
/** The same seed gives the same car. */
export function autoLook(seed: string): AutoLook {
  const r = seeded(`${seed}:auto`), kind = AUTO_KINDS[Math.floor(r() * AUTO_KINDS.length)], paint = PAINTS[kind][Math.floor(r() * PAINTS[kind].length)], extras: string[] = [], load = r();
  if (kind === 'pickup') { if (load < 0.7) extras.push('tubes'); } else if (load < 0.86) { extras.push('rack'); if (r() < 0.62) extras.push('tubes'); const on = r(); if (on < 0.3 && kind !== 'hatch') extras.push('canoe'); else if (on < 0.55) extras.push('box'); else if (on < 0.85) extras.push('bags'); if (extras.includes('canoe')) extras.splice(1, extras.length, 'canoe'); }
  return { kind, paint, extras };
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, luma = (v: THREE.Vector3) => v.x * 0.2126 + v.y * 0.7152 + v.z * 0.0722, turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A drive worked out beforehand, a point every quarter of a metre: front wheels on the line, back wheels following, slowing in good time for every bend. No graphics, so a test can drive it. */
export class Trip {
  readonly long: number; readonly time: number; private rows: number[][] = [];
  constructor(points: [number, number][], axles: [number, number], o: { speed?: number; from?: number; stop?: boolean; /** Where it is now, if it's to pull away from there. */ start?: { x: number; z: number; yaw: number; v: number } } = {}) {
    const path = new Path(points.map(([x, z]) => [x, 0, z])), from = clamp(o.from ?? 0, 0, path.long - 0.5), [F, R] = axles, D = 0.25, n = Math.max(2, Math.ceil((path.long - from) / D)), d = (path.long - from) / n, a: V3 = [0, 0, 0], w: V3 = [0, 0, 0], top = Math.max(0.5, o.speed ?? 11), rows = this.rows;
    const s0 = o.start, yaw0 = s0?.yaw; path.look(from + F, a, w); let ox = 0, oz = 0, rx: number, rz: number; if (s0 && yaw0 !== undefined) { ox = s0.x + Math.sin(yaw0) * F - a[0]; oz = s0.z + Math.cos(yaw0) * F - a[2]; rx = s0.x + Math.sin(yaw0) * R; rz = s0.z + Math.cos(yaw0) * R; } else { path.look(from + R, a, w); rx = a[0]; rz = a[2]; }
    for (let i = 0; i <= n; i++) {
      path.look(from + i * d + F, a, w); const k = 1 - smooth(0, 9, i * d), fx = a[0] + ox * k, fz = a[2] + oz * k, dx = fx - rx, dz = fz - rz, l = Math.hypot(dx, dz) || 1, hx = dx / l, hz = dz / l; rx = fx - hx * (F - R); rz = fz - hz * (F - R);
      const yaw = Math.atan2(hx, hz); rows.push([rx - hx * R, rz - hz * R, yaw, 0, 0, 0]);
    }
    // It ends exactly where it was told to
    const [ex, ez] = points[points.length - 1], last = rows[n], mx = ex - last[0], mz = ez - last[1]; rows.forEach((q, i) => { const k = smooth(-14, 0, (i - n) * d); q[0] += mx * k; q[1] += mz * k; });
    const bend = rows.map((_, i) => { const p = rows[Math.max(0, i - 4)], q = rows[Math.min(n, i + 4)]; return turn(q[2] - p[2]) / Math.max(d, (Math.min(n, i + 4) - Math.max(0, i - 4)) * d); });
    rows.forEach((q, i) => { q[3] = Math.atan(bend[i] * (F - R)); q[4] = Math.min(top, Math.sqrt(2.7 / Math.max(Math.abs(bend[i]), 1e-5))); });   // [x, z, yaw, steer, speed, time]
    if (s0) rows[0][4] = Math.min(rows[0][4], Math.max(0, s0.v)); if (o.stop !== false) rows[n][4] = 0; for (let i = 1; i <= n; i++) rows[i][4] = Math.min(rows[i][4], Math.sqrt(rows[i - 1][4] ** 2 + 2 * 2.0 * d)); for (let i = n - 1; i >= 0; i--) rows[i][4] = Math.min(rows[i][4], Math.sqrt(rows[i + 1][4] ** 2 + 2 * 2.3 * d));
    for (let i = 1; i <= n; i++) rows[i][5] = rows[i - 1][5] + (2 * d) / Math.max(0.05, rows[i][4] + rows[i - 1][4]); this.time = rows[n][5]; this.long = path.long - from; this.d = d;
  }
  private d: number;
  /** Where it is t seconds in. push: metres a second it is gaining (+) or losing (−), each second. far: metres driven. */
  at(t: number) {
    const R = this.rows; let lo = 0, hi = R.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R[m][5] <= t) lo = m; else hi = m; } const a = R[lo], b = R[hi], T = b[5] - a[5] || 1, u = clamp(t - a[5], 0, T), push = (b[4] - a[4]) / T, k = clamp((a[4] * u + 0.5 * push * u * u) / this.d);
    return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: a[2] + turn(b[2] - a[2]) * k, steer: a[3] + (b[3] - a[3]) * k, v: a[4] + push * u, push: t >= this.time ? 0 : push, far: (lo + k) * this.d };
  }
}

// ————— drawing it —————
const PIECES = 9, [BODY, LEFT, RIGHT, BOOT, WHEELS, , , , HELM] = [0, 1, 2, 3, 4, 5, 6, 7, 8], WHITE = [1, 0.91, 0.74], RED = [1, 0.075, 0.03], UP = [0.12, 0.12, 0, 0.52, 0.12, 0.12];
/** One geometry from several; the spare number beside each corner's material says which piece it belongs to. */
function join(list: [THREE.BufferGeometry, number, (V3 | undefined)?][]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(), total = list.reduce((a, [g]) => a + g.attributes.position.count, 0); for (const k of Object.keys(list[0][0].attributes)) { const a0 = list[0][0].attributes[k] as THREE.BufferAttribute, T = a0.array.constructor as any, d = new T(total * a0.itemSize); let o = 0; for (const [g, n, by] of list) { d.set(g.attributes[k].array, o); const c = g.attributes[k].count; if (k === 'info') for (let j = 0; j < c; j++) d[o + j * 4 + 3] = n; if (k === 'position' && by) for (let j = 0; j < c * 3; j++) d[o + j] += by[j % 3]; o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(d, a0.itemSize, a0.normalized)); }
  const idx: number[] = []; let base = 0; for (const [g] of list) { const I = g.index!.array; for (let i = 0; i < I.length; i++) idx.push(I[i] + base); base += g.attributes.position.count; } out.setIndex(idx); return out;
}
const PIECE = `uniform mat4 uPiece[${PIECES}];`;
/** Teaches the block material that this thing comes in pieces. */
function pieces(m: THREE.MeshStandardMaterial, own: Record<string, { value: unknown }>): THREE.MeshStandardMaterial {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => {
    was.call(m, s, r); Object.assign(s.uniforms, own); const put = (from: string, to: string, must = true) => { if (!s.vertexShader.includes(from)) { if (must) throw new Error(`The block material has changed: auto.ts can't find "${from}".`); return; } s.vertexShader = s.vertexShader.replace(from, to); };
    put('attribute vec4 info;', `attribute vec4 info; ${PIECE} vec3 aP, aN;`); put('#include <beginnormal_vertex>', 'mat4 piece = uPiece[int(info.w + .5)]; aP = (piece * vec4(position, 1.)).xyz; aN = normalize(mat3(piece) * normal); vec3 objectNormal = aN;');
    put('#include <begin_vertex>', 'vec3 transformed = aP;'); put('(VX_AT * vec4(position, 1.)).xyz', '(VX_AT * vec4(aP, 1.)).xyz'); put('mat3(VX_AT) * normal)', 'mat3(VX_AT) * aN)'); put('mat3(VX_AT) * slope)', 'mat3(VX_AT) * mat3(piece) * slope)', false); put('transformed += grow *', 'transformed += mat3(piece) * grow *', false);
    // The little lamp in the roof that comes on with a door: it only reaches what faces it, so it stays inside
    const from = 'diffuseColor.rgb = vxC.rgb;'; if (!s.fragmentShader.includes(from)) throw new Error(`The block material has changed: auto.ts can't find "${from}".`);
    s.fragmentShader = s.fragmentShader.replace('void main()', 'uniform vec4 uDome;\nvoid main()').replace(from, `${from}\n  if (uDome.w > 0.) { vec3 l = uDome.xyz - vWP; float d2 = dot(l, l); vxBaked += vec3(1., .82, .58) * uLampTone * uDome.w * max(dot(normalize(vWN), l / sqrt(d2)) * .85 + .15, 0.) * smoothstep(3.2, .4, d2) / (d2 + .25); }`);
  }; m.customProgramCacheKey = () => `${key}|auto`; return m;
}

/** Everything soft about it, in one draw: the shadow under it, its lamps' glare and their smear on wet ground, the beam in fog, and spray. */
const FLARES = 24;
class Flares {
  readonly mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private n = 0; private a: THREE.InstancedBufferAttribute[]; private u = { uTall: { value: 700 } };
  constructor(private world: World) {
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); this.a = [['fAt', 4], ['fX', 3], ['fY', 3], ['fC', 4]].map(([k, s]) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(FLARES * (s as number)), s as number).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; this.g.setAttribute(k as string, x); return x; });
    this.mesh = new THREE.Mesh(this.g, world.shader({
      name: 'one car’s lamps', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true, uniforms: this.u,
      vertex: /* glsl */`in vec4 fAt, fC; in vec3 fX, fY; uniform float uTall; out vec2 vU; out vec3 vP; flat out vec4 vC; flat out int vK; flat out float vPx;
        void main() { vU = position.xy; vC = fC; vK = int(fAt.w + .5); vec3 p = fAt.xyz, X = fX, Y = fY; vPx = 0.;
          if (vK == 1) { vec3 to = cameraPosition - p; float t = length(to), px = 2. * t / (projectionMatrix[1][1] * uTall), r = max(fX.x, px * 7.); to /= t; X = normalize(cross(vec3(0., 1., 0.), to)) * r; Y = cross(to, X); p += to * min(.3, t * .2); vPx = px / r; }
          vP = p + X * position.x + Y * position.y; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragment: /* glsl */`in vec2 vU; in vec3 vP; flat in vec4 vC; flat in int vK; flat in float vPx;
        uniform float uTime;
        void main() { vec3 v = vP - cameraPosition; float t = length(v), clear = exp(-fogDepth(cameraPosition, v / t, t)), k = 0.; vec2 u = vU; float r = length(u);
          if (vK == 0) { vec2 q = max(abs(u) - vec2(.5, .74), 0.) / vec2(.5, .26); outColor = vec4(0., 0., 0., vC.a * clear * (1. - smoothstep(0., 1., length(q)))); return; }
          else if (vK == 1) { float core = max(.0022, vPx * vPx * 1.6); k = (exp(-r * r / core) * 1.3 + exp(-r * r * 60.) * .3 + .12 * exp(-r * 7.) + .016 * exp(-r * 2.6)) * smoothstep(1., .55, r); }
          else if (vK == 3) { float y = u.y; float rip = .55 + .75 * vn(vec2(vP.x * 5., vP.z * 1.5 + uTime * .4)); k = exp(-u.x * u.x * 9.) * exp(-y * y * 3.2) * smoothstep(1., .7, abs(y)) * smoothstep(1., .7, abs(u.x)) * rip; }
          else if (vK == 4) { float y = u.y * .5 + .5, w = mix(.06, 1., y); k = exp(-pow(u.x / w, 2.) * 3.) / (.12 + y * 1.4) * exp(-y * 2.2) * smoothstep(1., .6, y) * smoothstep(0., .02, y) * .12 * smoothstep(1., .75, abs(u.x)); }
          else { float n = vn(vP.xy * 3.1 + vec2(vP.z, uTime * -1.3)) * .6 + vn(vP.xy * 8.3 + vec2(uTime * 2.1, vP.z)) * .4, a = vC.a * smoothstep(1., .1, r) * smoothstep(.15, .8, n); vec3 c = shIrradiance(vec3(0., 1., 0.)) * .28 + vC.rgb; outColor = vec4(throughAir(c, cameraPosition, vP) * a, a); return; }
          outColor = vec4(vC.rgb * uLampTone * k * clear, 0.); }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 952; this.mesh.userData.weather = { shelter: false }; this.mesh.name = 'one car’s lamps';
  }
  start() { this.n = 0; this.u.uTall.value = this.world.canvas.height || 700; }
  put(kind: number, at: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, c: number[], k: number, a = 0) { if (this.n >= FLARES) return; const i = this.n++; this.a[0].setXYZW(i, at.x, at.y, at.z, kind); this.a[1].setXYZ(i, x.x, x.y, x.z); this.a[2].setXYZ(i, y.x, y.y, y.z); this.a[3].setXYZW(i, c[0] * k, c[1] * k, c[2] * k, a); }
  done() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.a.forEach((x) => { x.needsUpdate = true; }); }
  dispose() { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

export class Auto {
  readonly ready: Promise<void>; readonly group = new THREE.Group();
  /** The middle of it, on the ground. */ readonly at = new THREE.Vector3(); /** Radians; 0 is facing +z. */ yaw = 0; /** Metres a second. */ speed = 0;
  /** Its headlights, 0 to 1, or 'auto': on at dusk and in rain, fog and snow, as anybody would. */ lamps: number | 'auto' = 'auto';
  readonly look: AutoLook;
  private car = new THREE.Group(); private model: Model | null = null; private room: Room | null = null; private meshes: THREE.InstancedMesh[] = []; private junk: { dispose(): void }[] = []; private flares: Flares; private beam: THREE.SpotLight; private aim = new THREE.Object3D(); private gone = false; private stay = { put: null as [number, number, number] | null };
  private piece = Array.from({ length: PIECES }, () => new THREE.Matrix4()); private open = { driver: 0, passenger: 0, boot: 0 }; private hands = { driver: 0, passenger: 0, boot: 0 }; private trip = 0; private steer = 0; private rolled = 0; private push = 0; private side = 0;
  private lean = { nod: 0, nodV: 0, roll: 0, rollV: 0, sink: 0, sinkV: 0 }; private on = -1; private brake = 0; private m = new THREE.Matrix4(); private q = new THREE.Matrix4(); private six = Array.from({ length: 6 }, () => new THREE.Vector3()); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private e = new THREE.Vector3(); private beat = 0; private dome = { value: new THREE.Vector4() };

  constructor(readonly world: World, readonly place: Place, private o: { base: string; look: AutoLook; ground: (x: number, z: number) => number }) {
    this.look = AUTO_KINDS.includes(o.look.kind) ? o.look : { ...o.look, kind: AUTO_KINDS[0] }; this.group.name = 'the car'; this.flares = new Flares(world); this.group.add(this.car, this.flares.mesh);
    // Always there, and dark by day: a lamp that came and went would have every material in the scene made again
    this.beam = new THREE.SpotLight(0xffffff, 0, 85, 0.46, 1, 1); this.beam.target = this.aim; this.car.add(this.beam, this.aim); place.group.add(this.group); this.ready = this.load(o.base);
  }

  private async load(base: string) {
    const { room, raw } = await loadRoom(this.world.gl, { base, name: 'autos', look: { loose: true, weather: true } }), free = () => { room.group.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); };
    if (this.gone) { free(); room.dispose(); return; } this.room = room; const h = room.head as unknown as { autos: Record<string, Model>; mats: string[] }, k = this.look.kind, M = this.model = h.autos[k], id = h.mats.indexOf('carPaint') + 1, all = library();
    const of = (part: string, round: boolean) => ((room.parts[part]?.children ?? []) as THREE.Mesh[]).find((x) => !!x.geometry.getAttribute('la') === round)?.geometry, solid: [THREE.BufferGeometry, number, V3?][] = [], round: typeof solid = [], clear: typeof solid = [], from = (part: string) => room.head.vols.find((v) => v.part === part)?.at as V3 ?? [0, 0, 0];
    for (const [part, n] of [[k, BODY], [`${k}_L`, LEFT], [`${k}_R`, RIGHT], [`${k}_boot`, BOOT]] as [string, number][]) { const b = of(part, false), s = of(part, true), g = smoothGeometry(raw, (m, p) => p === part && !!all[h.mats[m - 1]].glass), at = from(part); if (b) solid.push([b, n]); if (s) round.push([s, n]); if (g) clear.push([g.translate(-at[0], -at[1], -at[2]), n]); }
    for (const x of this.look.extras) { const g = of(x, false), g2 = of(x, true), at: V3 | undefined = M.slung ? (x === 'tubes' ? M.slung : undefined) : M.roof && [0, M.roof[0] + 0.05, M.roof[1]]; if (g && at) solid.push([g, BODY, at]); if (g2 && at) round.push([g2, BODY, at]); }
    const tyre = k === 'boxy' || k === 'pickup' ? 'mud' : 'road', wheel = of(tyre, true)!, helm = of('helm', true); for (let i = 0; i < 4; i++) round.push([wheel, WHEELS + i]); if (helm) round.push([helm, HELM]); const hub = of('helm', false); if (hub) solid.push([hub, HELM]);
    if (M.spare) { const g = wheel.clone(), r = M.wheel / 0.34; g.rotateY(Math.PI / 2).scale(r, r, r).translate(...M.spare); round.push([g, BOOT]); this.junk.push(g); }
    const own = { uPiece: { value: this.piece }, uDome: this.dome }, make = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const x = new THREE.InstancedMesh(g, m, 1); x.setMatrixAt(0, this.m.identity()); x.frustumCulled = false; x.userData.weather = { shelter: false }; for (const n of ['iPaint', 'iState', 'iLamp']) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(4), 4).setUsage(THREE.DynamicDrawUsage)); this.car.add(x); this.meshes.push(x); this.junk.push(g, m, x); return x; };
    const dressed = (smooth: boolean) => { const m = pieces(blockMaterial(room.U, { weather: true, loose: true, smooth, many: id }), own); m.userData.weather = { known: true, puddles: 0, soak: 0.1, snow: 0.8 }; return m; };
    const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); shade.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 info; ${PIECE}`).replace('#include <begin_vertex>', 'vec3 transformed = (uPiece[int(info.w + .5)] * vec4(position, 1.)).xyz;'); }; shade.customProgramCacheKey = () => 'auto shade'; this.junk.push(shade);
    for (const x of [make(join(solid), dressed(false)), make(join(round), dressed(true))]) { x.castShadow = x.receiveShadow = true; x.customDepthMaterial = shade; }
    const glass = this.glass(own), pane = join(clear); clear.forEach(([g]) => g.dispose()); const x = new THREE.Mesh(pane, glass); x.frustumCulled = false; x.renderOrder = 951; x.userData.weather = { shelter: false }; x.name = 'car windows'; this.car.add(x); this.junk.push(pane, glass); free(); this.swing(); this.pose();
  }
  /** Car windows: hardly there face on, a mirror of the sky from the side. */
  private glass(own: Record<string, { value: unknown }>) {
    return this.world.shader({ name: 'car windows', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true, uniforms: own,
      vertex: `in vec4 info; ${PIECE} out vec3 vP, vN; void main() { mat4 m = modelMatrix * uPiece[int(info.w + .5)]; vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragment: /* glsl */`in vec3 vP, vN; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float c = clamp(dot(N, V), 0., 1.), f = .06 + .94 * pow(1. - c, 5.); vec3 R = reflect(-V, N);
        vec3 seen = mix(shRadiance(vec3(R.x, -abs(R.y), R.z)) * .7, airGlow(normalize(vec3(R.x, max(R.y, .02), R.z))), smoothstep(-.12, .22, R.y)); seen += uKeyE * uKeyVis * (pow(max(dot(R, uKeyDir), 0.), 1400.) * 60. + pow(max(dot(R, uKeyDir), 0.), 60.) * .12);
        float a = .14 + .5 * f; vec3 k = seen * f * 1.15 + shIrradiance(N) * vec3(.012, .016, .015); k = throughAir(k / a, cameraPosition, vP) * a; outColor = vec4(k, a); }` });
  }

  /** Stands it somewhere, still. */
  put(x: number, z: number, yaw: number) { this.trip++; this.at.set(x, 0, z); this.yaw = yaw; this.speed = this.steer = this.push = this.side = 0; Object.assign(this.lean, { nod: 0, nodV: 0, roll: 0, rollV: 0, sink: 0, sinkV: 0 }); this.stay.put = [x, z, yaw]; this.pose(); }
  /** Drives a line of points: front wheels steer, back wheels follow, it slows for bends, leans, and dips when braking. It pulls away from where it stands if that's where the line starts, and otherwise is already moving.
      speed: metres a second on the straight. from: start this many metres along. stop: false to keep going past the last point, for a cut. */
  async drive(reel: Reel, points: [number, number][], o: { speed?: number; from?: number; stop?: boolean } = {}): Promise<void> {
    if (points.length < 2) return; await this.ready; if (this.gone) return; const mine = ++this.trip, M = this.model!, near = !(o.from! > 0) && !!this.stay.put && Math.hypot(this.at.x - points[0][0], this.at.z - points[0][1]) < 2.5 && Math.cos(this.yaw - Math.atan2(points[1][0] - points[0][0], points[1][1] - points[0][1])) > 0.5;
    const t = new Trip(points, [Math.max(...M.axles), Math.min(...M.axles)], { ...o, start: near ? { x: this.at.x, z: this.at.z, yaw: this.yaw, v: this.speed } : undefined }), was = this.rolled;
    await reel.move(t.time, (k) => { if (mine !== this.trip || this.gone) return; const q = t.at(k * t.time); this.at.x = q.x; this.at.z = q.z; this.yaw = q.yaw; this.steer = q.steer; this.speed = q.v; this.push = q.push; this.side = (q.v * q.v * Math.tan(q.steer)) / (M.axles[0] - M.axles[1]); this.rolled = was + q.far; this.stay.put = [q.x, q.z, q.yaw]; this.pose(); }, ease.line);
    if (mine === this.trip && !this.gone) { this.push = this.side = 0; if (o.stop !== false) this.speed = 0; }
  }
  async door(reel: Reel, which: 'driver' | 'passenger' | 'boot', open: boolean): Promise<void> {
    await this.ready; const mine = ++this.hands[which], from = this.open[which], to = open ? 1 : 0; if (from === to) return; const long = (which === 'boot' ? 1.15 : 0.85) * Math.abs(to - from) * (open ? 1 : 0.8);
    await reel.move(long, (k) => { if (mine !== this.hands[which] || this.gone) return; this.open[which] = from + (to - from) * k; this.swing(); }, open ? (x) => ease.out(ease.io(x)) * 0.5 + ease.io(x) * 0.5 : (x) => x * x * (1.6 - 0.6 * x));
    if (!open && !reel.rushing && mine === this.hands[which]) { this.lean.rollV += which === 'boot' ? 0 : which === 'driver' ? -0.05 : 0.05; if (which === 'boot') this.lean.nodV += 0.05; }   // it rocks when one shuts
  }
  /** In the world: the point on the cushion somebody sits on, and which way they face in degrees. */
  seat(which: 'driver' | 'passenger'): [number, number, number, number] { const s = this.model?.seat ?? [0.4, 0.6, 0]; return this.spot((which === 'driver' ? 1 : -1) * s[0], s[1], s[2], 0); }
  /** In the world: where to stand beside the open door, facing away from the car, or behind the open boot, facing it. */
  beside(which: 'driver' | 'passenger' | 'boot'): [number, number, number, number] {
    const M = this.model, W = M?.wide ?? 1.8, L = M?.long ?? 4.5, g = which === 'driver' ? 1 : -1; const p = which === 'boot' ? this.spot(0, 0, -L / 2 - (this.look.kind === 'pickup' ? 0.85 : 0.6), 0) : this.spot(g * (W / 2 + 0.5), 0, (M?.door[1] ?? -0.3) + 0.12, g * 90); p[1] = this.o.ground(p[0], p[2]); return p;
  }
  private spot(x: number, y: number, z: number, more: number): [number, number, number, number] { this.pose(); this.a.set(x, y, z).applyMatrix4(this.car.matrix); return [this.a.x, this.a.y, this.a.z, (this.yaw * 180) / Math.PI + more]; }

  /** Sets it on the ground, wheel by wheel. */
  private pose() {
    const M = this.model, G = this.o.ground, s = Math.sin(this.yaw), c = Math.cos(this.yaw), f = M?.axles[0] ?? 1.4, r = M?.axles[1] ?? -1.4, w = M?.track ?? 0.8, h = (x: number, z: number) => G(this.at.x + c * x + s * z, this.at.z - s * x + c * z), a = h(w, f), b = h(-w, f), d = h(w, r), e = h(-w, r), nose = Math.atan2(a + b - d - e, 2 * (f - r)), tilt = Math.atan2(a + d - b - e, 4 * w);
    this.at.y = (a + b + d + e) / 4 - ((f + r) / 2) * Math.tan(nose); this.car.position.copy(this.at); this.car.rotation.set(-nose, this.yaw, tilt, 'YXZ'); this.car.updateMatrix();
  }
  /** Moves the pieces: doors on their hinges, wheels on their axles, and the body on its springs. */
  private swing() {
    const M = this.model; if (!M) return; const L = this.lean, P = this.piece, m = this.m, q = this.q, body = P[BODY].makeRotationFromEuler(new THREE.Euler(L.nod, 0, L.roll)); body.setPosition(0.5 * L.roll, L.sink, -0.5 * L.nod);
    const hinge = (n: number, h: Hinge, k: number) => { const a = this.a.fromArray(h.at); P[n].copy(body).multiply(m.makeTranslation(a.x, a.y, a.z)).multiply(q.makeRotationAxis(this.b.fromArray(h.axis).normalize(), (h.swing * k * Math.PI) / 180)).multiply(m.makeTranslation(-a.x, -a.y, -a.z)); }; hinge(LEFT, M.hinges.L, this.open.driver); hinge(RIGHT, M.hinges.R, this.open.passenger); hinge(BOOT, M.hinges.boot, this.open.boot);
    const k = M.wheel / 0.34, spin = this.rolled / M.wheel; [[0, 1], [0, -1], [1, 1], [1, -1]].forEach(([ax, e], i) => { const p = P[WHEELS + i].makeTranslation(e * M.track, M.wheel, M.axles[ax]); p.multiply(m.makeRotationY((ax ? 0 : this.steer) + (e < 0 ? Math.PI : 0))).multiply(q.makeRotationX(e * spin)).scale(this.a.set(k, k, k)); });
    P[HELM].copy(body).multiply(m.makeTranslation(...M.helm)).multiply(q.makeRotationX(this.look.kind === 'camper' ? 0.75 : 0.42)).multiply(m.makeRotationZ(-this.steer * 6));
  }

  tick(_t: number, dt: number) {
    const w = this.world, now = w.now, M = this.model; if (!M || !now || this.gone) return; const c = now.conditions, L = this.lean, step = Math.min(dt, 0.1);
    for (let left = step; left > 1e-6; left -= 0.02) { const h = Math.min(0.02, left); const go = (x: number, v: number, to: number, k: number, d: number) => { v += (k * (to - x) - d * v) * h; return [x + v * h, v]; }; [L.nod, L.nodV] = go(L.nod, L.nodV, clamp(-this.push * 0.0095, -0.035, 0.035), 58, 6.5); [L.roll, L.rollV] = go(L.roll, L.rollV, clamp(this.side * 0.013, -0.05, 0.05), 48, 6); const rough = Math.min(1, this.speed / 9) * 0.0045; [L.sink, L.sinkV] = go(L.sink, L.sinkV, rough * (Math.sin(this.rolled * 1.7) + Math.sin(this.rolled * 0.63 + 1)), 90, 8); }
    this.pose(); this.swing(); this.car.updateMatrixWorld(true);
    const need = Math.max(w.evening, smooth(0.12, 0.45, c.rain), smooth(3, 12, c.fog), smooth(0.2, 0.6, c.snow), smooth(0.3, 0.7, c.dust)), want = this.lamps === 'auto' ? need : clamp(this.lamps); this.on = this.on < 0 || w.rush > 0 ? want : this.on + (want - this.on) * Math.min(1, dt * 6); this.brake += ((this.push < -0.4 ? 1 : 0) - this.brake) * Math.min(1, dt * 12);
    const dark = w.evening, head = this.on * (0.4 + 0.6 * dark), tail = Math.min(1.5, this.on * (0.3 + 0.35 * dark) + this.brake * 0.85); this.draw(head, tail, dark, c.rain, c.fog, c.wet);
  }
  private draw(head: number, tail: number, dark: number, rain: number, fog: number, wet: number) {
    const w = this.world, M = this.model!, R = this.place.room, mid = this.a.copy(this.at).setY(this.at.y + 0.8); this.beat = (this.beat + 5.588238) % 64; let lamp = [0, 0, 0, 0.8], sky = 1;
    if (R?.head?.probes) { R.lightAt(mid, this.six, 'lamps', R.U.uLampK.value); const top = this.six[3], round = (luma(this.six[0]) + luma(this.six[1]) + luma(this.six[4]) + luma(this.six[5])) / 4; lamp = [top.x, top.y, top.z, Math.min(3, round / Math.max(luma(top), 1e-6))]; R.lightAt(mid, this.six, 'base', 1); sky = Math.min(1, this.six.reduce((a, v, k) => a + luma(v) * UP[k], 0)); }
    const p = this.colour; for (const x of this.meshes) { const A = x.geometry.attributes as Record<string, THREE.InstancedBufferAttribute>; A.iPaint.setXYZW(0, p[0], p[1], p[2], 1); A.iState.setXYZW(0, head, tail, sky, this.beat); A.iLamp.setXYZW(0, lamp[0], lamp[1], lamp[2], lamp[3]); A.iPaint.needsUpdate = A.iState.needsUpdate = A.iLamp.needsUpdate = true; }
    // The real light: both lamps as one, dipped. It fades with distance rather than its square, because a headlamp throws most of its light far ahead
    const B = this.beam, tone = w.lampTone, y = M.head[1]; B.position.set(0, y + 0.1, M.long / 2 - 0.1); this.aim.position.set(0, y - 1.0, M.long / 2 + 15); { const ajar = Math.min(1, 3 * Math.max(this.open.driver, this.open.passenger, this.open.boot * 0.8)); this.e.set(0, M.tall - 0.16, M.seat[2] + 0.12).applyMatrix4(this.car.matrixWorld); this.dome.value.set(this.e.x, this.e.y, this.e.z, 6 * w.perLux * dark * ajar); }
    B.intensity = 1000 * w.perLux * head * dark; B.color.setRGB(WHITE[0] * tone.x, WHITE[1] * tone.y, WHITE[2] * tone.z);
    const F = this.flares, X = this.b.setFromMatrixColumn(this.car.matrixWorld, 0).clone(), Y = this.b.setFromMatrixColumn(this.car.matrixWorld, 1).clone(), Z = this.b.setFromMatrixColumn(this.car.matrixWorld, 2).clone(), cam = this.c.setFromMatrixPosition(w.camera.matrixWorld), put = (x: number, y: number, z: number) => this.e.copy(this.car.position).addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z), O = new THREE.Vector3(); F.start();
    F.put(0, put(0, 0.04, 0), X.clone().multiplyScalar(M.wide * 0.66), Z.clone().multiplyScalar(M.long * 0.55), [0, 0, 0], 0, 0.6);
    for (const [P, c, k, way] of [[M.head, WHITE, head, 1], [M.tail, RED, tail, -1]] as [V3, number[], number, number][]) if (k > 0.01) for (const e of [1, -1]) {
      put(P[0] * e, P[1], P[2]); if (way < 0 && this.open.boot > 0.3 && this.look.kind === 'pickup') { /* still on the body */ } const at = this.e.clone(), to = cam.clone().sub(at).normalize(), see = to.dot(Z) * way, face = smooth(-0.12, 0.35, see) * (0.25 + 0.75 * smooth(0.1, 0.95, see)); if (face <= 0.002) continue; const g = (way > 0 ? 2.4 : 1.1) * k * face, size = (way > 0 ? 1.15 : 0.7) * (1 + Math.min(1.4, fog * 0.12));
      F.put(1, at, O.set(size, 0, 0), O, c, g * (1 + Math.min(2, fog * 0.2))); if (wet > 0.15) { const t = P[1] / (P[1] + Math.max(0.3, cam.y - this.at.y)), q = put(P[0] * e, 0.03, P[2]).clone(); q.lerp(new THREE.Vector3(cam.x, q.y, cam.z), t); const out = new THREE.Vector3(cam.x - q.x, 0, cam.z - q.z).normalize(); if (t > 0.05) F.put(3, q, new THREE.Vector3(out.z, 0, -out.x).multiplyScalar(0.34), out.multiplyScalar(1.5 + 1.2 * t), c, g * 0.55 * wet * smooth(0.05, 0.2, t)); }
    }
    if (head > 0.02 && dark > 0.02 && (fog > 0.8 || rain > 0.3)) { const thick = Math.min(1, fog / 14 + rain * 0.18), q = put(0, M.head[1] - 0.06, M.long / 2 + 5).clone(), flat = new THREE.Vector3().crossVectors(Z, cam.clone().sub(q)).normalize(); F.put(4, q, flat.multiplyScalar(1.5), Z.clone().multiplyScalar(5), WHITE, thick * head * 1.5); }
    const mist = Math.min(1, rain * 1.5 + Math.max(0, wet - 0.5) * 0.3) * smooth(3, 10, this.speed); if (mist > 0.03) for (const [z, a, b] of [[-M.long / 2 - 0.5, 0.75, 0.42], [-M.long / 2 - 1.7, 1.15, 0.24], [M.axles[1] - 0.55, 0.55, 0.3]]) { const q = put(0, a * 0.55, z).clone(); F.put(5, q, new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), cam.clone().sub(q)).normalize().multiplyScalar(a * 1.35), new THREE.Vector3(0, a * 0.62, 0), RED, tail * 0.05, mist * b); }
    F.done();
  }
  private get colour(): number[] { if (!this.paint) { const c = new THREE.Color(this.look.paint); this.paint = [c.r / 0.69, c.g / 0.69, c.b / 0.69]; } return this.paint; }
  private paint: number[] | null = null;
  dispose() { this.gone = true; this.trip++; this.group.removeFromParent(); this.junk.forEach((j) => j.dispose()); this.flares.dispose(); this.beam.dispose(); this.room?.dispose(); this.room = null; }
}
