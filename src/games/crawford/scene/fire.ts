// A gas fire in a long slot: three thin sheets of flame, one behind another, and everything they do comes from noise climbing upwards.
import * as THREE from 'three';
import type { World } from '../../../world';

export interface Fire { group: THREE.Group; level: { value: number }; dispose(): void }
export function buildFire(world: World, at: { x: number; y: number; z: [number, number]; h: number }): Fire {
  const level = { value: 1 }, long = at.z[1] - at.z[0], group = new THREE.Group(); group.name = 'fire';
  [[-0.05, 3.1, 0.7], [0, 0, 1], [0.05, 7.7, 0.75]].forEach(([dx, seed, k]) => {
    const m = world.shader({ name: 'fire', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uSeed: { value: seed }, uK: { value: k }, uLevel: level, uSize: { value: new THREE.Vector2(long, at.h) } },
      vertex: 'out vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragment: `in vec2 vU; uniform float uSeed, uK, uLevel, uTime; uniform vec2 uSize;
        void main() { vec2 p = vU * uSize; float y = vU.y, t = uTime; vec2 q = p * vec2(8.5, 5.) + vec2(uSeed * 7., -t * 1.55); q.x += (fbm2(q * .7 + uSeed) - .5) * 2.4 * y; float n = fbm2(q), lick = vn(vec2(p.x * 5.2 + uSeed * 3., t * .55 + uSeed)), tall = .24 + .5 * lick * lick + .14 * vn(vec2(p.x * 13. - uSeed, t * 1.3));
          float f = smoothstep(.0, .42, tall * (1. - .05) - y + (n - .5) * .62 * smoothstep(0., .35, y + .12)); f *= smoothstep(0., .02, vU.x) * smoothstep(1., .98, vU.x); float hot = f * f;
          vec3 c = mix(vec3(1.4, .22, .02), vec3(3.4, 1.5, .34), smoothstep(.15, .8, hot)); c = mix(c, vec3(.18, .30, .9), smoothstep(.10, .0, y) * .55 * f); outColor = vec4(c * hot * uK * uLevel * 1.15, 1.); }` });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(long, at.h), m); s.rotation.y = Math.PI / 2; s.position.set(at.x + dx, at.y + at.h / 2, (at.z[0] + at.z[1]) / 2); s.renderOrder = 960; s.userData.weather = { shelter: false }; group.add(s);
  });
  return { group, level, dispose: () => group.children.forEach((c) => { (c as THREE.Mesh).geometry.dispose(); ((c as THREE.Mesh).material as THREE.Material).dispose(); }) };
}
