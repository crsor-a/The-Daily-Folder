// Things made of light rather than blocks: a fire, a candle's flame, the soft shadow under something loose.
import * as THREE from 'three';
import type { World } from '../world';

/** A candle flame's colour. Bright enough to bloom. */
export const FLAME = new THREE.Color(9, 4.3, 1.25);
/** How a candle breathes: slowly, and never two together. stirred: how much the air is moving, 0 to 1. */
export const breath = (t: number, phase: number, stirred = 0) => 1 - 0.18 * stirred + 0.24 * stirred * Math.sin(t * 19 + phase * 3) + 0.05 * Math.sin(t * 1.7 + phase) + 0.035 * Math.sin(t * 4.3 + phase * 2.7) + 0.02 * Math.sin(t * 9.1 + phase * 5.1);
/** How a fire's light moves. */
export const flicker = (t: number) => 0.92 + 0.13 * Math.sin(t * 2.3) * Math.sin(t * 1.1 + 1) + 0.07 * Math.sin(t * 6.7 + 2);
/** A bad tube: mostly on, then a stutter. */
export const stutter = (t: number, phase: number) => { const n = Math.floor(t * 0.31 + phase), h = Math.abs(Math.sin(n * 91.7 + phase * 7)) % 1, u = (t * 0.31 + phase) % 1; return h > 0.45 && u < 0.22 ? (Math.sin(t * 57 + phase) * Math.sin(t * 23) > -0.1 ? 0.95 : 0.06) : 0.97 + 0.03 * Math.sin(t * 40); };

export interface Fire { group: THREE.Group; level: { value: number }; dispose(): void }
/** A fire along a line from a to b, h metres tall: three thin sheets of flame, one behind another, and everything they do comes from noise climbing upwards. */
export function buildFire(world: World, a: THREE.Vector3, b: THREE.Vector3, h: number): Fire {
  const level = { value: 1 }, d = b.clone().sub(a), long = Math.hypot(d.x, d.z), group = new THREE.Group(); group.name = 'fire'; group.position.set((a.x + b.x) / 2, a.y + h / 2, (a.z + b.z) / 2); group.rotation.y = Math.atan2(d.z, -d.x);
  [[-0.05, 3.1, 0.7], [0, 0, 1], [0.05, 7.7, 0.75]].forEach(([z, seed, k]) => {
    const m = world.shader({ name: 'fire', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uSeed: { value: seed }, uK: { value: k }, uLevel: level, uSize: { value: new THREE.Vector2(long, h) } },
      vertex: 'out vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragment: `in vec2 vU; uniform float uSeed, uK, uLevel, uTime; uniform vec2 uSize;
        void main() { vec2 p = vU * uSize; float y = vU.y, t = uTime; vec2 q = p * vec2(8.5, 5.) + vec2(uSeed * 7., -t * 1.55); q.x += (fbm2(q * .7 + uSeed) - .5) * 2.4 * y; float n = fbm2(q), lick = vn(vec2(p.x * 5.2 + uSeed * 3., t * .55 + uSeed)), tall = .24 + .5 * lick * lick + .14 * vn(vec2(p.x * 13. - uSeed, t * 1.3));
          float f = smoothstep(.0, .42, tall * (1. - .05) - y + (n - .5) * .62 * smoothstep(0., .35, y + .12)); f *= smoothstep(0., .02, vU.x) * smoothstep(1., .98, vU.x); float hot = f * f;
          vec3 c = mix(vec3(1.4, .22, .02), vec3(3.4, 1.5, .34), smoothstep(.15, .8, hot)); c = mix(c, vec3(.18, .30, .9), smoothstep(.10, .0, y) * .55 * f); outColor = vec4(c * hot * uK * uLevel * 1.15, 1.); }` });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(long, h), m); s.position.z = z; s.renderOrder = 960; s.userData.weather = { shelter: false }; group.add(s);
  });
  return { group, level, dispose: () => group.children.forEach((c) => { (c as THREE.Mesh).geometry.dispose(); ((c as THREE.Mesh).material as THREE.Material).dispose(); }) };
}

/** The soft dark patch where something loose meets the floor. One material, however many patches. */
export class Shades {
  private dark: THREE.MeshBasicMaterial | null = null;
  make(size = 0.75, deep = 0.62): THREE.Mesh {
    if (!this.dark) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, `rgba(0,0,0,${deep})`); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.dark = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), this.dark); m.renderOrder = 905; m.userData.weather = { shelter: false }; return m;
  }
  dispose() { this.dark?.map?.dispose(); this.dark?.dispose(); }
}
