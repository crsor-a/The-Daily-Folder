// Lets the showroom (/voxel.html) open Gavel's places.
import type { World } from '../../../world';
import { rooftops } from '../../../voxel/outlook';
import { loadPlace } from '../../../voxel/place';
import own from './materials.json';

export const ROOMS: string[] = ['office', 'glass'];
export const show = (world: World, name: string) => loadPlace(world, { base: '/gavel/', own, name, outside: rooftops(world, { up: 11 }) });
