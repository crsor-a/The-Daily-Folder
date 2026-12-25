import * as THREE from 'three';
import type { Place } from '../voxel/place';
export interface Fish { object: THREE.Object3D; weight: number; into(p: Place | null): void; leap(k: number): void; hang(at: THREE.Vector3, down: THREE.Vector3, dt: number): void }
