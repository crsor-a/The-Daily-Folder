// Mountains that get in the way of the sun. NOT CONNECTED YET, and never drawn: docs/flyby-handoff-weather.md has the edits that connect it.
//
// From a picture of how high the land is, this works out the height the shade reaches above every spot in the valley: a thing is in the shade
// when it's lower than that, whether it's a rock, a treetop or a plane. One picture covers the whole valley, and reading it costs one look,
// so everything can have the mountains' shadow on it at its own height.
//
// The picture is made by walking towards the sun in steps that double: one step away, then two, four, eight. Nine passes reach right
// across the map, which should be quick enough to do on every frame while hours are going by in seconds.
import * as THREE from 'three';
import type { Level } from './quality';
import { Pass, picture, type Uniforms } from './pass';

export interface TerrainOptions {
  /** R: metres above the scene's own zero. Linear filtering. The first row of the picture is the −z edge, the first column the −x edge. */
  height: THREE.Texture;
  /** The square of ground it covers: its middle, and half its width, in metres. Up to 12 km across. */
  at: [x: number, z: number, half: number];
  /** The highest it goes. */
  top: number;
}
/** Half the width of the sun, as a slope: how fast the edge of a shadow softens with distance. */
const SOFT = 0.0047, N = 256;

/** Whether the sun (or moon) reaches a point. 1 in the sun, 0 in the shade; `soft` widens the edge, for air. */
export const RIDGE = /* glsl */`
uniform sampler2D uPeakShade; uniform vec4 uPeakAt; uniform float uPeakOn, uKeyOver; uniform int uPeakRays;   // height the shade reaches, and how far off whatever casts it is
float ridgeLit(vec3 p, float soft) {
  vec2 q = (p.xz - uPeakAt.xy) / uPeakAt.z; vec2 s = textureLod(uPeakShade, q * .5 + .5, 0.).rg; float w = s.g * ${SOFT} + uPeakAt.w * .22 + soft;
  return mix(1., smoothstep(s.r - w * 2., s.r, p.y), uPeakOn * smoothstep(1., .94, max(abs(q.x), abs(q.y))));
}
/** How much of the air between two points has the sun on it. */
float ridgeAir(vec3 o, vec3 v, float t) { float n = float(uPeakRays), s = 0., far = min(t, 9000.) / t; for (int i = 0; i < uPeakRays; i++) { float k = (float(i) + .5) / n; s += ridgeLit(o + v * (k * k * far), 60. + 40. * k); } return n > 0. ? s / n : 1.; }
`;

/** Height the shade reaches over a point: the same sum as the picture, for one place. `h` gives the height of the land. */
export function shadeOver(h: (x: number, z: number) => number, x: number, z: number, dir: { x: number; y: number; z: number }, step: number, reach: number): { height: number; away: number } {
  const flat = Math.hypot(dir.x, dir.z) || 1e-6, dx = dir.x / flat, dz = dir.z / flat, tan = dir.y / flat; let height = -1e4, away = 0;
  for (let t = step; t <= reach; t += Math.max(step, t * 0.02)) { const s = h(x + dx * t, z + dz * t) - t * tan; if (s > height) { height = s; away = t; } } return { height, away };
}

export class Terrain {
  readonly uniforms: Uniforms; readonly cell: number;
  private maps: THREE.WebGLRenderTarget[]; private first: Pass; private double: Pass; private land = new Float32Array(N * N); private drawn = new THREE.Vector3(); private count = 0;
  constructor(gl: THREE.WebGLRenderer, readonly o: TerrainOptions, level: Level) {
    const n = level === 'high' ? 1024 : level === 'low' ? 384 : 512; this.cell = (o.at[2] * 2) / n;
    this.maps = [0, 1].map(() => picture(n, n, { format: THREE.RGFormat }));
    const read = 'float inside(vec2 p) { return step(max(abs(p.x - .5), abs(p.y - .5)), .5); }';
    this.first = new Pass(gl, `uniform sampler2D uLand; uniform vec2 uStep; uniform float uFall, uLong; ${read} void main() { vec2 p = vUv + uStep; outColor = vec4(mix(-9000., textureLod(uLand, p, 0.).r - uFall, inside(p)), uLong, 0., 1.); }`, { uLand: { value: o.height }, uStep: { value: new THREE.Vector2() }, uFall: { value: 0 }, uLong: { value: 0 } }, { name: 'peaks-first' });
    this.double = new Pass(gl, `uniform sampler2D uWas; uniform vec2 uStep; uniform float uFall, uLong; ${read} void main() { vec2 p = vUv + uStep, a = textureLod(uWas, vUv, 0.).rg, b = textureLod(uWas, p, 0.).rg; b = vec2(mix(-9000., b.r - uFall, inside(p)), b.g + uLong); outColor = vec4(b.r > a.r ? b : a, 0., 1.); }`, { uWas: { value: null }, uStep: { value: new THREE.Vector2() }, uFall: { value: 0 }, uLong: { value: 0 } }, { name: 'peaks-double' });
    this.uniforms = { uPeakShade: { value: this.maps[0].texture }, uPeakAt: { value: new THREE.Vector4(o.at[0], o.at[1], o.at[2], this.cell) }, uPeakOn: { value: 1 }, uKeyOver: { value: 1 }, uPeakRays: { value: 2 } };
    const t = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), p = new Pass(gl, 'uniform sampler2D uFrom; void main() { outColor = vec4(textureLod(uFrom, vUv, 0.).r, 0., 0., 1.); }', { uFrom: { value: o.height } }), all = new Float32Array(N * N * 4), was = gl.getRenderTarget();
    p.run(t); gl.readRenderTargetPixels(t, 0, 0, N, N, all); gl.setRenderTarget(was); for (let i = 0; i < N * N; i++) this.land[i] = all[i * 4]; p.dispose(); t.dispose();
  }
  /** Height of the land, from the map. Far below everything outside it. */
  height = (x: number, z: number): number => {
    const [cx, cz, half] = this.o.at, u = ((x - cx) / half * 0.5 + 0.5) * N - 0.5, v = ((z - cz) / half * 0.5 + 0.5) * N - 0.5; if (u < -0.5 || v < -0.5 || u > N - 0.5 || v > N - 0.5) return -9000;
    const a = Math.min(N - 1.001, Math.max(0, u)), b = Math.min(N - 1.001, Math.max(0, v)), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, m = this.land, k = j * N + i; return (m[k] * (1 - f) + m[k + 1] * f) * (1 - g) + (m[k + N] * (1 - f) + m[k + N + 1] * f) * g;
  };
  /** Whether the sun reaches one point, on the processor. */
  lit(x: number, y: number, z: number, dir: THREE.Vector3): number {
    if (dir.y < -0.02) return 0; const low = Math.max(dir.y, 0.002), wide = this.o.at[2] * 2, s = shadeOver(this.height, x, z, { x: dir.x, y: low, z: dir.z }, wide / N, Math.min(wide * 1.45, ((this.o.top + 50) * Math.hypot(dir.x, dir.z)) / low)), w = s.away * SOFT + this.cell * 0.22, t = Math.min(1, Math.max(0, (y - s.height + w * 2) / (w * 2))); return t * t * (3 - 2 * t);
  }
  /** The mountains' outline from one place, as the sine of how high they stand, all the way round. */
  outline(x: number, y: number, z: number, out: Float32Array) {
    const n = out.length, far = this.o.at[2] * 2.9; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n - 0.5) * Math.PI * 2, dx = Math.sin(a), dz = -Math.cos(a); let best = 0; for (let t = 30; t < far; t *= 1.03) { const h = this.height(x + dx * t, z + dz * t); if (h > -8000) best = Math.max(best, (h - y) / t); } out[i] = best / Math.hypot(1, best); }
  }
  /** Once a frame. Draws the shade again when the sun has moved enough to matter. */
  draw(dir: THREE.Vector3, rush: number, fresh: boolean) {
    this.count++; if (!fresh && !rush && this.drawn.angleTo(dir) < 0.02 && this.count % 20) return; this.drawn.copy(dir);
    const flat = Math.hypot(dir.x, dir.z) || 1e-6, tan = Math.max(dir.y, 0.002) / flat, dx = dir.x / flat, dz = dir.z / flat, wide = this.o.at[2] * 2, reach = Math.min(wide * 1.42, (this.o.top + 60) / tan), f = this.first.uniforms, d = this.double.uniforms; let s = this.cell, pic = 0;
    f.uStep.value.set((dx * s) / wide, (dz * s) / wide); f.uFall.value = s * tan; f.uLong.value = s; this.first.run(this.maps[0]);
    for (let have = s; have < reach; have += s, s *= 2) { d.uWas.value = this.maps[pic].texture; d.uStep.value.set((dx * s) / wide, (dz * s) / wide); d.uFall.value = s * tan; d.uLong.value = s; pic = 1 - pic; this.double.run(this.maps[pic]); }
    this.uniforms.uPeakShade.value = this.maps[pic].texture;
  }
  dispose() { this.first.dispose(); this.double.dispose(); for (const m of this.maps) m.dispose(); }
}
