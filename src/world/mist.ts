// Mist coming off a lake on a cold, still morning. The water has kept some of last week's warmth, the air over it hasn't, and what rises off it
// smokes: low, torn into wisps, creeping the way the air goes, lit through when the sun gets over the ridge, and burnt off by mid-morning.
// A lake makes its own; nobody has to ask. It's light added over the finished picture at half its size (World.air).
import * as THREE from 'three';
import type { Conditions } from './conditions';
import { usual, warmth } from './memory';
import type { World } from './world';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, DAY = 864e5;
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** How much mist a lake is making, 0 to 1. It wants cold air over warmer water, hardly any wind, no rain, no ice, and the end of a night. `sunAlt` in degrees. */
export function rising(time: Date, sunAlt: number, c: Conditions, ice = 0): number {
  const hour = time.getHours() + time.getMinutes() / 60; if (hour > 13) return 0;
  const air = warmth(usual(key(time)), hour, c), water = Math.max(3, usual(key(new Date(time.getTime() - 25 * DAY))) + 1.5), clear = 1 - 0.55 * c.cover;
  return smooth(1.5, 6.5, water - air + 1.5 * clear) * smooth(1.5, 4.5, hour) * smooth(19, 6, sunAlt) * smooth(4.8, 1.8, c.wind) * smooth(0.12, 0.02, c.rain + c.snow) * smooth(0.6, 0.15, ice) * (1 - smooth(6, 18, c.fog) * 0.6);
}

const FRAGMENT = /* glsl */`
in vec3 vP; uniform sampler2D uDepth, uLakeMap; uniform vec4 uLakeAt; uniform vec2 uNearFar; uniform mat4 uViewM; uniform float uRise, uT; uniform vec2 uCreep; uniform int uSteps;
float bayer(vec2 p) { ivec2 i = ivec2(p) & 3; int x = i.x ^ i.y, y = i.y; return (float(((x & 1) << 3) | ((y & 1) << 2) | (x & 2) | ((y & 2) >> 1)) + .5) / 16.; }
float smoke(vec3 p, float t) {
  float y = p.y - uLakeAt.w; vec2 q = p.xz - uCreep; float bank = textureLod(uMap, q / 610., 0.).a, some = smoothstep(.6 - .3 * uRise, .9 - .3 * uRise, bank + (textureLod(uMap, q / 173. + .3, 0.).r - .5) * .5); if (some <= 0.) return 0.;
  // Wisps lean over as they climb, and the taller ones stand where the bank is thickest
  vec2 w = q + uCreep * y * .02 + vec2(y * .5, 0.); float a = textureLod(uMap, w / 47. + vec2(0., uT * .0009), 0.).a, b = textureLod(uMap, w / 15. - vec2(uT * .002, y * .021), 0.).r, tall = .7 + 13. * some * a * a * a + 1.8 * b * b;
  float shore = smoothstep(.1, 2.5, textureLod(uLakeMap, clamp((p.xz - uLakeAt.xy) / uLakeAt.z * .5 + .5, .001, .999), 0.).r); return some * shore * exp(-y / tall) * mix(1., smoothstep(.2, .75, a * .6 + b * .55) * 1.7, exp(-t / 1500.));
}
void main() {
  vec3 d = vP - cameraPosition; float end = length(d); d /= end; float z = texelFetch(uDepth, ivec2(gl_FragCoord.xy) * 2, 0).r; z = uNearFar.x * uNearFar.y / (uNearFar.y - z * (uNearFar.y - uNearFar.x));
  float t1 = min(z / max(-(mat3(uViewM) * d).z, 1e-3), 2600.), t0 = 0., low = uLakeAt.w + .02, top = uLakeAt.w + 18., o = cameraPosition.y;
  if (d.y < 0.) { t1 = min(t1, (low - o) / d.y); if (o > top) t0 = (top - o) / d.y; } else { if (o > top) discard; t1 = min(t1, (top - o) / max(d.y, 1e-5)); } if (t1 <= t0) discard;
  // Steps close together near you, further apart away from you. Seen from high up the way through is short, so they're even
  float n = float(uSteps), j = bayer(gl_FragCoord.xy), sum = 0., lit = 0., was = 0., k = o > top ? 1. : 2.2; for (int i = 0; i < uSteps; i++) {
    float e = (float(i) + 1.) / n, t = t0 + (t1 - t0) * pow((float(i) + j) / n, k), len = (t1 - t0) * pow(e, k) - was; was += len; vec3 p = cameraPosition + d * t; float s = smoke(p, t) * len * .021 * uRise; if (s <= 0.) continue; float gone = exp(-sum), sun = uKeyVis;
    #ifdef WX_TERRAIN
    sun = uKeyOver * ridgeLit(p, 12.);
    #endif
    s = 1. - exp(-s); lit += gone * s * sun; sum += s;
  }
  float all = 1. - exp(-sum), c = dot(d, uKeyDir); outColor = vec4((shIrradiance(vec3(0., 1., 0.)) / WPI * .42 * all + uKeyE * lit * (.55 * hg(c, .74) + .45 * .0796) * .9) * exp(-uHazeB * min(t1, 900.)), 1.);
}`;

export class Mist {
  /** 0 to 1. Follows the weather and the clock unless you set it. */
  amount: number | null = null;
  /** How much there is now. */
  level = 0;
  private scene = new THREE.Scene(); private mat: THREE.ShaderMaterial; private geo = new THREE.BoxGeometry(2, 2, 2); private off: () => void; private box: THREE.Mesh; private creep = new THREE.Vector2(); private t = 0;
  constructor(private world: World, at: THREE.Vector4, depth: THREE.Texture) {
    const u = { uDepth: { value: null as THREE.Texture | null }, uLakeMap: { value: depth }, uLakeAt: { value: at }, uRise: { value: 0 }, uT: { value: 0 }, uCreep: { value: this.creep }, uSteps: { value: 6 } };
    this.mat = world.shader({ name: 'lake mist', uniforms: u, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertex: 'out vec3 vP; void main() { vP = cameraPosition + position; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragment: FRAGMENT });
    this.box = new THREE.Mesh(this.geo, this.mat); this.box.frustumCulled = false; this.scene.add(this.box);
    this.off = world.air((a) => { if (this.level < 0.01) return false; u.uDepth.value = a.depth; u.uRise.value = this.level; u.uT.value = this.t % 7200; u.uSteps.value = [6, 8, 12, 16][['low', 'standard', 'rich', 'high'].indexOf(world.parts.level)] ?? 8; const auto = a.gl.autoClear; a.gl.autoClear = false; a.gl.render(this.scene, world.camera); a.gl.autoClear = auto; return true; });
  }
  /** Called by the lake, once a frame. */
  tick(time: Date, sunAlt: number, c: Conditions, ice: number, dt: number, afresh: boolean) {
    const { world } = this, to = this.amount ?? rising(time, sunAlt, c, ice), k = afresh || world.rush > 0 ? 1 : 1 - Math.exp(-dt / 4); this.level += (to - this.level) * k;
    const d = dt * (1 + 25 * world.rush), v = 0.18 + 0.1 * c.wind; this.t += d; this.creep.x += world.wind.x * v * d; this.creep.y += world.wind.z * v * d;
  }
  dispose() { this.off(); this.geo.dispose(); this.mat.dispose(); }
}
