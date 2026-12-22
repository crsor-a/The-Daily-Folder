// Clear things: wine glasses, candle cups. Not real refraction; what makes glass read as glass is a bright rim and a reflection, so that's what is drawn.
import * as THREE from 'three';
import { ROOM_READ, type RoomUniforms } from './material';
import type { World } from '../world';

const READS = ['uProbe', 'uProbeAt', 'uBoxLo', 'uBoxHi', 'uOpenSide', 'uRoomK', 'uProbeLod'] as const;
/** The uniforms ROOM_READ needs, shared with the room so they stay in step. */
export const roomReads = (U: RoomUniforms) => Object.fromEntries(READS.map((k) => [k, U[k]])) as Record<string, { value: unknown }>;

export function clearMaterial(world: World, U: RoomUniforms, o: { tint?: THREE.ColorRepresentation; body?: number; /** Light the liquid or glass itself sends back. */ fill?: THREE.Color; glow?: { value: number } } = {}): THREE.ShaderMaterial {
  return world.shader({
    name: 'clear', uniforms: { ...roomReads(U), uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uBody: { value: o.body ?? 0.02 }, uWarm: o.glow ?? { value: 0 }, uFill: { value: o.fill ?? new THREE.Color(0, 0, 0) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true,
    vertex: 'out vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragment: `in vec3 vP, vN; uniform vec3 uTint, uFill; uniform float uBody, uWarm; ${ROOM_READ}
      void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float c = clamp(dot(N, V), 0., 1.), f = .045 + .955 * pow(1. - c, 5.), rim = pow(1. - c, 2.4);
        vec3 r = roomSeen(vP, reflect(-V, N), .04), t = roomSeen(vP, refract(-V, N, .82), .12); vec3 k = r * f * 1.5 + t * rim * .42 * uTint; k += uFill * (.6 + .4 * c) + vec3(1., .5, .16) * uWarm * (.03 + .1 * rim); float a = clamp(uBody + f * .5 + rim * .34, 0., .92); outColor = vec4(k, a); }`,
  });
}
