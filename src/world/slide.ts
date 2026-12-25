// Snow coming off a mountain: a powder avalanche seen from far away. It breaks loose, runs down a gully faster than a car on a motorway,
// throws up a cloud that rolls on after it, and hangs in the air until the wind has it. The sound arrives late, because it has to walk.
//
//   const slide = new Slide(world, downhill((x, z) => land.height(x, z), 900, -3100));
//   await slide.run();      // settles once the dust has gone
//
// Everything about a puff follows from when it was thrown up, so any moment can be worked out on its own and a fast clock skips nothing.
import * as THREE from 'three';
import { seeded } from '../games/tickets';
import type { World } from './world';

export interface SlideOptions { /** Metres across, about. The cloud grows with it. Left out, 55 to 170, by how far it has to run. */ width?: number }
interface Puff { born: number; s: number; v: number; off: number; up: number; r0: number; r1: number; life: number; slow: number; seed: number; low: boolean }
const LOW = 150, HIGH = 330, ALL = LOW + HIGH, REACH = 1.25;

/** How far down the front has got, 0 to 1, when `u` of its time has gone: it gathers speed, then runs out on the flat. */
export const front = (u: number) => { const k = Math.min(1, Math.max(0, u)); return 0.78 * k * k * (3 - 2 * k) + 0.22 * k ** 1.6; };
/** The way snow would go from here: always down the steepest slope, but with some weight behind it, so it runs straight over small bumps. Stops where the ground flattens out or the water begins. */
export function downhill(height: (x: number, z: number) => number, x: number, z: number, most = 2600, step = 25): THREE.Vector3[] {
  const out = [new THREE.Vector3(x, height(x, z), z)]; let dx = 0, dz = 0, flat = 0;
  for (let gone = 0; gone < most; gone += step) {
    const e = 20, gx = (height(x - e, z) - height(x + e, z)) / (2 * e), gz = (height(x, z - e) - height(x, z + e)) / (2 * e), steep = Math.hypot(gx, gz), k = dx || dz ? 0.6 : 0, a = dx * k + (gx / (steep || 1)) * (1 - k), b = dz * k + (gz / (steep || 1)) * (1 - k), l = Math.hypot(a, b); if (l < 1e-6) break;
    dx = a / l; dz = b / l; const nx = x + dx * step, nz = z + dz * step, y = height(nx, nz), was = out[out.length - 1].y; if (y < 1 || y > was + 6) break; flat = was - y < step * 0.16 ? flat + 1 : 0; if (flat > 5) break; x = nx; z = nz; out.push(new THREE.Vector3(x, y, z));
  }
  return out;
}

const VERTEX = /* glsl */`
in vec4 at, how;   // where and how big; how solid, how old, which one it is, how high in the cloud
out vec2 vQ; out vec3 vP, vC; out vec4 vHow; out float vR;
void main() {
  vec4 v = viewMatrix * vec4(at.xyz, 1.); float r = at.w, dist = max(length(v.xyz), 1.);
  vC = at.xyz; vR = r; vHow = how; vQ = position.xy; vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vP = at.xyz + (right * vQ.x + up * vQ.y) * r;
  v.xy += vQ * r; v.xyz *= max(.05, 1. - r * 1.1 / dist);   // the same place on screen, but nearer, so the slope behind doesn't cut it in half
  gl_Position = how.x > .003 ? projectionMatrix * v : vec4(2., 2., 2., 1.);
}`;
const FRAGMENT = /* glsl */`
in vec2 vQ; in vec3 vP, vC; in vec4 vHow; in float vR; uniform highp sampler3D uNoise;
float lump(vec3 q) { vec4 a = textureLod(uNoise, q, 0.), b = textureLod(uNoise, q * 2.9 + .4, 0.); return a.r * .62 + b.g * .38; }
void main() {
  float rr = dot(vQ, vQ); if (rr > 1.) discard; vec3 toEye = normalize(cameraPosition - vC), right = normalize(cross(vec3(0., 1., 0.), toEye)), up = cross(toEye, right), n = normalize(right * vQ.x + up * vQ.y + toEye * sqrt(1. - rr));
  vec3 q = (vC * .35 + n * vR) / (vR * 2.6) + vec3(vHow.z * 3.7, -vHow.y * .012, vHow.z * 1.9); float a = lump(q), b = lump(q + uKeyDir * .07);
  float body = smoothstep(.02, .55, (1. - rr) * 1.25 - (1. - a) * .85), alpha = body * vHow.x; if (alpha < .004) discard;
  float sun = uKeyVis;
  #ifdef WX_TERRAIN
  sun = uKeyOver * ridgeLit(vP, 25.);
  #endif
  float wrap = pow(sat(dot(n, uKeyDir) * .62 + .38), 1.3), relief = clamp(1. + (a - b) * 5.5, .25, 1.35), deep = mix(.42, 1., vHow.w) * mix(.6, 1., sat(vQ.y * .5 + .6)), thin = 1. - body;
  vec3 col = .88 / WPI * (shIrradiance(normalize(n + vec3(0., .6, 0.))) * mix(.5, 1., deep) + uKeyE * sun * (wrap * relief * deep + thin * hg(dot(-toEye, uKeyDir), .55) * 2.));
  outColor = vec4(min(throughAir(col, cameraPosition, vP), vec3(30000.)), alpha);
}`;

export class Slide {
  readonly mesh: THREE.Mesh;
  private curve: THREE.CatmullRomCurve3; private long: number; private puffs: Puff[] = []; private t = -1; private takes = 1; private times = 0; private end = 0; private heard = true; private done: (() => void) | null = null; private off: () => void;
  private at = new THREE.InstancedBufferAttribute(new Float32Array(ALL * 4), 4); private how = new THREE.InstancedBufferAttribute(new Float32Array(ALL * 4), 4); private mat: THREE.ShaderMaterial; private geo = new THREE.InstancedBufferGeometry(); private width: number;
  /** path: points on the ground, from where it breaks loose to where it stops. A few hundred metres to a few kilometres. */
  constructor(private world: World, path: THREE.Vector3Like[], o: SlideOptions = {}) {
    if (path.length < 2) throw new Error('A slide needs at least two points to run between.');
    this.curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p.x, p.y, p.z)), false, 'centripetal'); this.curve.arcLengthDivisions = Math.max(200, path.length * 8); this.long = this.curve.getLength(); this.width = o.width ?? Math.min(170, Math.max(55, this.long / 21));
    const g = this.geo; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const a of [this.at, this.how]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', this.at); g.setAttribute('how', this.how); g.instanceCount = ALL;
    this.mat = world.shader({ name: 'slide', vertex: VERTEX, fragment: FRAGMENT, transparent: true, depthWrite: false });
    // After the sky, so what stands up over a ridge isn't painted out
    const m = this.mesh = new THREE.Mesh(g, this.mat); m.name = 'slide'; m.frustumCulled = false; m.renderOrder = 930; m.visible = false; m.userData.weather = { shelter: false }; world.add(m); this.off = world.onFrame((_t, dt) => this.tick(dt));
  }
  /** Whether any of it is still moving or hanging in the air. */
  get running() { return this.t >= 0; }
  /** Where the front is now, for a camera or somebody pointing. */
  get head(): THREE.Vector3 { return this.curve.getPointAt(front(Math.max(0, this.t) / this.takes)); }
  /** Sends it down. `seconds` is how long the front takes to reach the bottom: left out, about 42 metres a second on average and half as fast again in the middle. Settles when the last of the dust has gone. Asking again starts it over. */
  run(seconds = Math.max(9, this.long / 42)): Promise<void> {
    this.done?.(); this.takes = Math.max(1, seconds); this.t = 0; this.heard = false; const r = seeded(`slide:${this.world.parts.seed}:${this.times++}`), pace = this.long / this.takes, W = this.width;
    this.puffs = Array.from({ length: ALL }, (_, i) => {
      // Thrown up at the front all the way down, thickest where it goes fastest. The low ones are the snow itself, the high ones its cloud
      const low = i < LOW, u = ((low ? i / LOW : (i - LOW) / HIGH) * 0.985 + r() * 0.015) ** 0.8, v = ((front(u + 0.01) - front(u - 0.01)) / (Math.min(1, u + 0.01) - Math.max(0, u - 0.01))) * pace, hard = Math.min(1, v / 45), grow = 0.35 + 0.65 * hard, off = (r() + r() - 1) * W * (low ? 0.35 : 0.62) * (0.5 + 0.5 * Math.min(1, u * 3));
      return low ? { born: u * this.takes, s: front(u) * this.long, v: v * (0.86 + r() * 0.12), off, up: 0, r0: W * 0.08, r1: W * (0.16 + r() * 0.12), life: 7 + r() * 6, slow: 5 + r() * 4, seed: r(), low }
        : { born: u * this.takes + r() * 0.5, s: front(u) * this.long, v: v * (0.72 + r() * 0.26), off, up: r() ** 1.4 * W * 0.95 * grow, r0: W * 0.1, r1: W * (0.34 + r() * 0.42) * grow, life: 13 + r() * 22, slow: 3.5 + r() * 5, seed: r(), low };
    });
    this.end = this.puffs.reduce((e, p) => Math.max(e, p.born + p.life * 2.2), 0); return new Promise((ok) => { this.done = ok; });
  }
  private tick(dt: number) {
    if (this.t < 0) return; const { world } = this; this.t += dt * Math.min(60, Math.max(1, world.speed)); const eye = new THREE.Vector3().setFromMatrixPosition(world.camera.matrixWorld), start = this.curve.points[0];
    if (!this.heard && this.t > eye.distanceTo(start) / 343) { this.heard = true; const mid = this.curve.getPointAt(0.6), way = mid.clone().sub(eye), right = new THREE.Vector3(1, 0, 0).transformDirection(world.camera.matrixWorld); if (world.rush < 0.1) world.parts.ambience.rumble(way.length() / 1000, this.takes * 1.1 + 7, way.normalize().dot(right)); }
    if (this.t > this.end) { this.t = -1; this.mesh.visible = false; const f = this.done; this.done = null; f?.(); return; }
    this.mesh.visible = true; const wind = world.wind, W = this.width, L = this.long, last = this.curve.getTangentAt(1), stop = this.curve.getPointAt(1), p = new THREE.Vector3(), tan = new THREE.Vector3(), list: [number, number[]][] = [];
    for (const f of this.puffs) {
      const a = this.t - f.born; if (a < 0 || a > f.life * 2.2) continue; const e = 1 - Math.exp(-a / f.slow), s = Math.min(L * REACH, f.s + f.v * f.slow * e); if (s < L) { this.curve.getPointAt(s / L, p); this.curve.getTangentAt(s / L, tan); } else { p.copy(stop).addScaledVector(last, s - L); p.y = stop.y + last.y * (s - L) * 0.3; tan.copy(last); }
      const l = Math.hypot(tan.x, tan.z) || 1, spread = f.off * (1 + (f.low ? 0.4 : 1.1) * e), size = f.r0 + (f.r1 - f.r0) * (1 - Math.exp(-a / 5)) + (f.low ? 0 : a * W * 0.006), air = f.low ? 0 : a * 0.5 * (1 - Math.exp(-a / 9));
      p.x += (-tan.z / l) * spread + wind.x * air; p.z += (tan.x / l) * spread + wind.z * air; const high = f.up * (1 - Math.exp(-a / 6)); p.y += size * 0.35 + high;
      const solid = Math.min(1, a / 0.7) * Math.exp(-((a / f.life) ** 2)) * (f.low ? 0.95 : 0.8); list.push([p.distanceToSquared(eye), [p.x, p.y, p.z, size, solid, a, f.seed, f.low ? 0.45 : Math.min(1, 0.4 + high / (W * 0.6))]]);
    }
    list.sort((a, b) => b[0] - a[0]); list.forEach(([, v], i) => { this.at.array.set(v.slice(0, 4), i * 4); this.how.array.set(v.slice(4), i * 4); }); this.geo.instanceCount = list.length; this.at.needsUpdate = this.how.needsUpdate = true;
  }
  dispose() { this.off(); this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.t = -1; this.done?.(); this.done = null; }
}
