// Lets the showroom (/voxel.html) open Gavel's places.
import type { World } from '../../../world';
import { loadPlace } from '../../../voxel/place';
import own from './materials.json';

export const ROOMS: string[] = ['hall', 'wing', 'cell'];
export const show = (world: World, name: string) => loadPlace(world, { base: '/gavel/', own, name });
