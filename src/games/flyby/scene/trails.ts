// Smoke and contrails. NOT BUILT YET: an empty stand-in so planes.ts has something to call. The plan is in docs/flyby-handoff-machines.md.
import * as THREE from 'three';
import type { World } from '../../../world';
export class Trails { readonly group = new THREE.Group(); constructor(_w: World, _n: number, _calm: boolean) {} tick(_t: number, _dt: number) {} dispose() {} }
