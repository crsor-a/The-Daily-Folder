// How people moved before they could act: a few of them, standing, walking, sitting, looking and talking, as the numbers the shader gets.
// tests/acting.test.ts plays the same scene again and compares. `make` writes the recording; it should never need making again.
import * as THREE from 'three';
import type { Pose } from '../../src/voxel/walkers';
import type { Bones } from '../../src/people/bones';
import type { Shape } from '../../src/people/body';
import type { Build, Manner } from '../../src/people/puppet';

export interface Sitter { bones: Bones; shape: Shape; manner: Manner; build: Build; seed: number }
type Moves = { update(p: Pose, o: THREE.Object3D, dt: number, U: never): void };
/** Every bone (the first 25) and every number on the face, at sixteen moments of one short scene. */
export function playScene(make: (s: Sitter) => Moves, s: Sitter): number[] {
  const p = make(s), U = { uBones: { value: Array.from({ length: 200 }, () => new THREE.Vector4()) }, uFace: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) } }, o = new THREE.Object3D(), out: number[] = [], pose: Pose = { gait: 'stand', stride: 0, speed: 0, gaze: null, talk: 0, smile: 0 };
  o.position.set(1, 0, -2); o.rotation.y = 0.4; o.updateMatrixWorld();
  for (let i = 0; i < 160; i++) {
    const t = i / 20; pose.gait = t < 2 ? 'stand' : t < 4 ? 'walk' : t < 5 ? 'stand' : 'sit'; pose.stride = pose.gait === 'walk' ? (t * 0.9) % 1 : pose.stride; pose.talk = t > 1 && t < 2 || t > 6 ? 1 : 0; pose.smile = t > 4.5 && t < 6 ? 1 : 0; pose.gaze = t > 1 && t < 3 ? new THREE.Vector3(3, 1.5, 0) : t > 6.5 ? new THREE.Vector3(-1, 1.2, -5) : null; pose.still = t > 7.5;
    p.update(pose, o, 0.05, U as never); if (i % 10 === 9) { for (const v of U.uBones.value.slice(0, 75)) out.push(v.x, v.y, v.z, v.w); for (const v of U.uFace.value) out.push(v.x, v.y, v.z, v.w); }
  }
  return out.map((v) => Math.round(v * 1e5) / 1e5);
}
