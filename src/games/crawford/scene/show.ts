// Lets the showroom (/voxel.html) open Crawford's rooms with their own city outside.
import type { World } from '../../../world';
import { buildCity } from './city';
import { buildPlace } from './place';

export const ROOMS = ['reception', 'dining'];
export async function show(world: World, name: string) { const base = '/crawford/', city = await buildCity(world, base); world.add(city.group); return buildPlace(world, base, name as 'reception' | 'dining', city); }
