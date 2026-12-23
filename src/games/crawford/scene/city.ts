// The river and Manhattan, 90 metres below and a mile away. The skyline is one wide picture (tools/crawford/city.py drew it, block by block);
// everything that moves is added here: the water, windows going on and off, mast lights, ferries, a helicopter, planes coming in.
import * as THREE from 'three';
import { picture } from '../../../voxel/room';
import type { World } from '../../../world';

interface CityFile { span: number; low: number; high: number; eye: number; top: number; mu: number; river: [number, number, number]; masts: [number, number, number, string, number][]; windows: [number, number, number][] }

/** Everything outside the glass, as shader code: see world/glass.ts. */
export const OUTSIDE = /* glsl */`
uniform sampler2D uTown, uRiver; uniform vec4 uTownAt; uniform vec3 uTownCurve; uniform float uTownK, uEye; uniform vec3 uFlash; uniform float uNoGlint;
vec3 unlog(vec3 e) { return (exp(e * log(1. + uTownCurve.y)) - 1.) / uTownCurve.y * uTownCurve.x; }
vec4 outside(vec3 eye, vec3 d, float blur) {
  float b = atan(d.x, -d.z), e = asin(clamp(d.y, -1., 1.)); vec2 uv = vec2(clamp(b / uTownAt.x * .5 + .5, .002, .998), (e - uTownAt.y) / (uTownAt.z - uTownAt.y)); vec4 c = vec4(0.);
  vec2 sz = vec2(textureSize(uTown, 0)); vec2 px = vec2(length(vec2(dFdx(b), dFdy(b))) / (2. * uTownAt.x) * sz.x, length(vec2(dFdx(e), dFdy(e))) / (uTownAt.z - uTownAt.y) * sz.y); float lod = clamp(log2(max(max(px.x, px.y), 1.)) - .35 + blur, 0., 7.);
  if (uv.y > .001 && uv.y < .999) { c = textureLod(uTown, vec2(uv.x, 1. - uv.y), lod); float far = textureLod(uTown, vec2(uv.x, 1. - uv.y), 0.).a, on = smoothstep(.08, .2, c.a); float dist = 900. * exp(clamp((max(far, .22) * 255. - 55.) / 200., 0., 1.) * 2.1848); vec3 k = unlog(c.rgb) * uTownK; k += uFlash.x * vec3(.05, .056, .07) * on; c = vec4(throughAir(k, eye, eye + d * dist), on); }
  if (d.y < -.03) {
    float t = uEye / -d.y; vec3 p = eye + d * t; float dep = -e, v = (dep - uTownCurve.z) / (uTownAt.w - uTownCurve.z); vec3 r = textureLod(uRiver, vec2(uv.x, clamp(v, 0., 1.)), 0.).rgb; r = unlog(r) / 8. * uTownK;
    // Ripples break each streak into dashes, wider than they are deep, that drift with the wind
    float glint = 1.; if (uNoGlint < .5) { vec2 q = vec2(p.x, p.z) + uWindV.xy * uTime * 1.6; float ft = length(vec2(dFdx(p.x), dFdx(p.z))); float a = vn(q * vec2(.16, .035) + vec2(0., uTime * .22)), g = vn(q * vec2(.42, .085) - vec2(uTime * .31, 0.)), s = vn(q * vec2(1.3, .21) + uTime * .5); float k = a * .45 + g * .35 + s * .2; glint = mix(1., .18 + 3.4 * pow(sat(k * 1.25), 3.4), smoothstep(9., 2., ft) * .4 + .6); }
    vec3 up = normalize(vec3(d.x, max(-d.y, .05) + .12, d.z)), sk = mix(skyLight(up), shRadiance(up), smoothstep(.5, .95, uGrey)) + uCity.rgb * .7; float fr = .02 + .98 * pow(1. - sat(-d.y + .07), 5.); vec3 w = r * glint + sk * fr * (.5 + .35 * glint) * .8 + vec3(.0007, .0012, .0018); w += uFlash.x * vec3(.02, .023, .03); w *= mix(1., 1.35, uRain) ;
    w = throughAir(w, eye, p); float shore = smoothstep(.0, .12, c.a); c = vec4(mix(w, c.rgb, shore), 1.);
  }
  return c;
}`;

const LIGHTS_V = /* glsl */`in vec4 look; in vec3 tint; out vec3 vC; out vec2 vU; out vec3 vAt; uniform float uTime, uTownK; uniform vec2 uRes;
void main() {
  float kind = look.y, ph = look.z, on = 1.; if (kind > .5 && kind < 1.5) { float s = .5 + .5 * sin(uTime * 3.0 + ph * .8); on = .15 + .85 * smoothstep(.25, .9, s); } else if (kind > 1.5 && kind < 2.5) { float s = fract(uTime * .8 + ph); on = exp(-s * 26.) * 3. + exp(-max(s - .14, 0.) * 30.) * step(.14, s) * 2.; } else if (kind > 2.5 && kind < 3.5) { float s = fract(uTime * (.0021 + .004 * fract(ph * 7.7)) + ph); on = step(.42, s) * step(s, .42 + .5 * fract(ph * 3.3)); } else if (kind > 3.5) { float s = fract(uTime * .55 + ph); on = smoothstep(.5, .55, s) * smoothstep(1., .95, s); }
  vAt = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; vec4 c = projectionMatrix * viewMatrix * vec4(vAt, 1.); float r = max(look.x * projectionMatrix[1][1] * uRes.y * .5 / c.w, 1.1), full = look.x * projectionMatrix[1][1] * uRes.y * .5 / c.w; float k = min(1., full * full / (r * r) * 2.5); vU = position.xy * 2.; c.xy += position.xy * r * 2. * 2.2 / uRes * c.w; gl_Position = c; vC = tint * on * k * uTownK; if (on * k < .002) gl_Position = vec4(2., 2., 2., 1.);
}`;
const LIGHTS_F = /* glsl */`in vec3 vC; in vec2 vU; in vec3 vAt; void main() { float r2 = dot(vU, vU); vec3 c = vC * (exp(-r2 * 9.) * 1.2 + .05 * exp(-r2 * 2.2)) * smoothstep(1., .6, r2); vec3 far = throughAir(vec3(1.), cameraPosition, vAt) - throughAir(vec3(0.), cameraPosition, vAt); outColor = vec4(c * max(far, 0.), 1.); }`;

type Lamp = { at: THREE.Vector3; size: number; kind: 0 | 1 | 2 | 3 | 4; colour: [number, number, number]; phase?: number };
/** Small lights a long way off: 0 steady, 1 slow red mast, 2 strobe, 3 a window that is on some of the time, 4 a buoy. */
class Lights {
  readonly mesh: THREE.InstancedMesh; private m = new THREE.Matrix4();
  constructor(world: World, u: Record<string, { value: unknown }>, list: Lamp[]) {
    const g = new THREE.PlaneGeometry(1, 1), look = new Float32Array(list.length * 4), tint = new Float32Array(list.length * 3); list.forEach((l, i) => { look.set([l.size, l.kind, l.phase ?? Math.random(), 0], i * 4); tint.set(l.colour, i * 3); }); g.setAttribute('look', new THREE.InstancedBufferAttribute(look, 4)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
    const mat = world.shader({ name: 'far-lights', uniforms: u, vertex: LIGHTS_V, fragment: LIGHTS_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); this.mesh = new THREE.InstancedMesh(g, mat, list.length); this.mesh.frustumCulled = false; this.mesh.renderOrder = 947; this.mesh.userData.weather = { shelter: false }; list.forEach((l, i) => this.put(i, l.at));
  }
  put(i: number, at: THREE.Vector3) { this.mesh.setMatrixAt(i, this.m.makeTranslation(at)); this.mesh.instanceMatrix.needsUpdate = true; }
}

/** A thing made of boxes that carries its own light: x, y, z, width, height, depth in metres, then colour. */
function blocks(world: World, u: Record<string, { value: unknown }>, parts: number[][]) {
  const g = new THREE.BoxGeometry(1, 1, 1), n = parts.length, tint = new Float32Array(n * 3); parts.forEach((p, i) => tint.set(p.slice(6, 9), i * 3)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
  const m = world.shader({ name: 'far-blocks', uniforms: u, vertex: 'in vec3 tint; out vec3 vC, vAt, vN; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vAt = w.xyz; vC = tint; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }', fragment: 'in vec3 vC, vAt, vN; uniform float uTownK; void main() { outColor = vec4(throughAir(vC * uTownK * (.75 + .25 * abs(vN.z)), cameraPosition, vAt), 1.); }' });
  const mesh = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(); parts.forEach((p, i) => mesh.setMatrixAt(i, M.makeScale(p[3], p[4], p[5]).setPosition(p[0], p[1], p[2]))); mesh.frustumCulled = false; mesh.renderOrder = 946; mesh.userData.weather = { shelter: false }; return mesh;
}
const HULL = [0.05, 0.055, 0.065], CABIN = [0.9, 0.66, 0.38], WHITE = [0.13, 0.13, 0.14], DECK = [0.3, 0.23, 0.15];
function ferry(world: World, u: Record<string, { value: unknown }>) {
  const p: number[][] = [[0, 1.6, 0, 34, 3.2, 10, ...HULL], [0, 3.3, 0, 36, 0.4, 10.5, ...WHITE], [-1, 5, 0, 26, 0.7, 9, ...WHITE], [0, 7.6, 0, 27, 0.5, 9.4, ...WHITE], [9, 9, 0, 6, 2.4, 6, ...WHITE], [9.5, 9.3, 0, 5.2, 0.9, 6.2, 0.16, 0.13, 0.1], [-6, 9, 0, 3, 3, 3, ...HULL]];
  for (let i = 0; i < 12; i++) for (const y of [4.2, 6.4]) p.push([-12.6 + i * 2.1, y, 0, 1.5, 1.1, 9.2, ...CABIN.map((c) => c * (0.75 + 0.5 * ((i * 7 + y * 3) % 5) / 5))]);
  for (let i = 0; i < 5; i++) p.push([-14 + i * 6.5, 7.9, 0, 0.8, 0.2, 9.6, ...DECK]); return blocks(world, u, p);
}

export interface City { uniforms: Record<string, { value: unknown }>; group: THREE.Group; /** How bright the city is: 1 is as drawn. */ level: { value: number }; dispose(): void }
export async function buildCity(world: World, base: string): Promise<City> {
  const [town, river, f] = await Promise.all([picture(`${base}city.webp`, true), picture(`${base}river.webp`), fetch(`${base}city.json`).then((r) => r.json() as Promise<CityFile>)]); town.wrapS = river.wrapS = THREE.ClampToEdgeWrapping; town.anisotropy = 4;
  const R = Math.PI / 180, uniforms = { uTown: { value: town }, uRiver: { value: river }, uTownAt: { value: new THREE.Vector4(f.span * R, f.low * R, f.high * R, f.river[1] * R) }, uTownCurve: { value: new THREE.Vector3(f.top, f.mu, f.river[0] * R) }, uTownK: { value: 1 }, uEye: { value: f.eye }, uNoGlint: { value: 0 } }, group = new THREE.Group(); group.name = 'outside';
  const place = (b: number, e: number, d: number) => new THREE.Vector3(Math.sin(b * R) * d, 1.5 + Math.tan(e * R) * d, -Math.cos(b * R) * d), list: Lamp[] = [];
  for (const [b, e, d, k, s] of f.masts) list.push({ at: place(b, e, d), size: 3.4 * s, kind: 1, colour: k === 'red' ? [2.6, 0.16, 0.08] : [1.6, 1.6, 1.5], phase: b });
  for (const [b, e, d] of f.windows) list.push({ at: place(b, e, d - 4), size: 1.5 * Math.max(1, d / 2600), kind: 3, colour: [1.3, 0.86, 0.46] });
  for (const [x, z] of [[-260, -760], [330, -900], [40, -640]]) list.push({ at: new THREE.Vector3(x, -88, z), size: 1.1, kind: 4, colour: x > 0 ? [0.1, 1.2, 0.5] : [1.4, 0.12, 0.06] });
  const still = new Lights(world, uniforms, list); group.add(still.mesh);
  // Ferries: each crosses in about a hundred seconds, waits, and comes back. Streaks below them stand in for their reflection.
  const lamp = (colour: [number, number, number], size = 1.2, kind: Lamp['kind'] = 0): Lamp => ({ at: new THREE.Vector3(0, -500, 0), size, kind, colour }), boats = [{ b: ferry(world, uniforms), from: [-330, -1130], to: [150, -560], t: 104, off: 0.12 }, { b: ferry(world, uniforms), from: [430, -1180], to: [-60, -700], t: 118, off: 0.62 }, { b: ferry(world, uniforms), from: [-900, -980], to: [900, -820], t: 260, off: 0.4 }];
  const streak = boats.map(() => { const m = world.shader({ name: 'boat-streak', uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertex: 'out vec2 vU; out vec3 vAt; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragment: 'in vec2 vU; in vec3 vAt; uniform float uTownK, uTime; void main() { float g = vn(vAt.xz * vec2(.5, .09) + uTime * .6), a = smoothstep(0., .1, vU.x) * smoothstep(1., .9, vU.x) * exp(-(1. - vU.y) * 4.5); vec3 c = vec3(.55, .38, .2) * a * (.1 + 1.5 * g * g * g) * uTownK; vec3 far = throughAir(vec3(1.), cameraPosition, vAt) - throughAir(vec3(0.), cameraPosition, vAt); outColor = vec4(c * max(far, 0.), 1.); }' }), q = new THREE.Mesh(new THREE.PlaneGeometry(30, 150).rotateX(-Math.PI / 2).translate(0, 0, 75), m); q.renderOrder = 946; q.frustumCulled = false; q.userData.weather = { shelter: false }; group.add(q); return q; });
  boats.forEach((b) => group.add(b.b)); const move = new Lights(world, uniforms, [...boats.flatMap(() => [lamp([1.8, 0.1, 0.06]), lamp([0.08, 1.5, 0.5]), lamp([1.6, 1.5, 1.3], 1.4)]), lamp([2.2, 0.12, 0.08], 1.3), lamp([0.1, 1.6, 0.6], 1.3), lamp([3, 3, 3.2], 2, 2), lamp([2.4, 2.2, 1.9], 3), lamp([2.4, 2.2, 1.9], 3), lamp([2.4, 2.2, 1.9], 3), lamp([3, 3, 3.2], 3, 2), lamp([3, 3, 3.2], 3, 2), lamp([3, 3, 3.2], 3, 2)]); group.add(move.mesh);
  const heli = blocks(world, uniforms, [[0, 0, 0, 7, 2.4, 2.2, 0.03, 0.03, 0.035], [-6, 0.6, 0, 6, 0.7, 0.7, 0.03, 0.03, 0.035], [2.6, 0.1, 0, 2, 1.2, 2.3, 0.1, 0.11, 0.12]]); group.add(heli);
  const at = new THREE.Vector3(), ease = (x: number) => x * x * (3 - 2 * x), stop = world.onFrame((t) => {
    boats.forEach(({ b, from, to, t: T, off }, i) => {
      const s = (t / T + off) % 2.4, back = s >= 1.2, u = Math.min(1, (back ? s - 1.2 : s)), k = ease(u), a = back ? to : from, z = back ? from : to, x = a[0] + (z[0] - a[0]) * k, y = a[1] + (z[1] - a[1]) * k, turn = Math.atan2(-(z[1] - a[1]), z[0] - a[0]), bob = Math.sin(t * 0.9 + i * 2) * 0.15;
      b.position.set(x, -90 + bob, y); b.rotation.set(0, turn, Math.sin(t * 0.7 + i) * 0.006); b.updateMatrixWorld(); streak[i].position.set(x, -90, y); streak[i].rotation.y = Math.atan2(-x, -y); streak[i].scale.x = Math.max(0.35, Math.abs(Math.cos(turn - streak[i].rotation.y)));
      move.put(i * 3, at.set(12, 8, -5.4).applyMatrix4(b.matrixWorld)); move.put(i * 3 + 1, at.set(12, 8, 5.4).applyMatrix4(b.matrixWorld)); move.put(i * 3 + 2, at.set(-6, 12, 0).applyMatrix4(b.matrixWorld));
    });
    const n = boats.length * 3, c = ((t + 40) % 210) / 95, gone = c > 1; heli.visible = !gone; if (!gone) { const x = -1500 + 3300 * c, y = 60 + Math.sin(c * 5) * 25, z = -1150 - Math.sin(c * 3.1) * 260; heli.position.set(x, y, z); heli.rotation.set(0, -0.12, -0.08); heli.updateMatrixWorld(); [[-1, -1, 2], [-1, -1, -2], [-9, 1, 0]].forEach((p, i) => move.put(n + i, at.set(p[0], p[1], p[2]).applyMatrix4(heli.matrixWorld))); } else for (let i = 0; i < 3; i++) move.put(n + i, at.set(0, -900, 0));
    for (let i = 0; i < 3; i++) { const s = ((t + i * 95) % 285) / 285, x = 6200 - s * 15000, y = 1750 - s * 1050, z = -9500 - i * 160; move.put(n + 3 + i, at.set(x, y, z)); move.put(n + 6 + i, at.set(x + 12, y + 2, z)); }   // one behind another, down towards the airport
  });
  return { uniforms, group, level: uniforms.uTownK, dispose: () => { stop(); town.dispose(); river.dispose(); } };
}
