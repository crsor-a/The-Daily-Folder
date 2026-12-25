import * as THREE from 'three';
import type { Place } from '../voxel/place';
import type { World } from '../world';
export type FishKind = 'trout';
export const fishLook = (seed: string, kind?: FishKind) => ({ seed, kind });
export class Fish { readonly object: THREE.Object3D = new THREE.Group(); weight = 0.8; ready = Promise.resolve(); constructor(_w: World, _p: Place, _l: unknown) {} into(_p: Place | null) {} leap(_k: number) {} hang(at: THREE.Vector3, _down: THREE.Vector3, _dt: number) { this.object.position.copy(at); } dispose() {} }
