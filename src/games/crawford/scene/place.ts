// The restaurant's two rooms, on the Fine Voxel Engine. Their shape, windows, lamps and flames come from tools/crawford; the city outside is shared between them.
import type { World } from '../../../world';
import { loadPlace, type Place } from '../../../voxel/place';
import { OUTSIDE, type City } from './city';
import own from './materials.json';

export const buildPlace = (world: World, base: string, name: 'reception' | 'dining', city: City, calm = false): Promise<Place> => loadPlace(world, { base, name, own, pictures: 'pictures.webp', pics: 2, outside: { code: OUTSIDE, uniforms: city.uniforms }, calm });
