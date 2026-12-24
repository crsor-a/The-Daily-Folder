// Lets the showroom (/voxel.html) open Gavel's places.
import type { World } from '../../../world';
import { loadPlace } from '../../../voxel/place';
import own from './materials.json';
import { vantage } from './vantage';

export const ROOMS = ['street', 'wing', 'cell', 'office', 'glass', 'hall', 'court', 'folder', 'shut', 'gavel', 'block', 'cars'];
export const show = (world: World, name: string) => loadPlace(world, { base: '/gavel/', own, name, outside: outlook(world, name), split: !new URLSearchParams(location.search).has('whole') });
/** What each place sees of the city. */
export const outlook = (world: World, name: string) => vantage(world, name === 'street' ? { up: 0, dip: 1, near: 210 } : { up: name === 'court' || name === 'hall' ? 8 : 22 });
