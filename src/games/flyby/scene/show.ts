// Lets the showroom (/voxel.html) open Lake Willow, with all of its land, and the things baked for it.
import type { World } from '../../../world';
import { loadPlace } from '../../../voxel/place';
import { LakeWillow } from './lake';
import own from './materials.json';

export const ROOMS = ['lake'];
export async function show(world: World, name: string) {
  const base = '/flyby/'; if (name !== 'lake') return loadPlace(world, { base, own, name });
  const lake = await LakeWillow.load(world, { base, day: '2026-07-04', calm: false }); world.onFrame((t, dt) => lake.tick(t, dt)); return lake.place;
}
