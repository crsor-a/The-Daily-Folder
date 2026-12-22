// Everybody in the restaurant, as movement without bodies (src/voxel/walkers.ts). What they look like comes from ../people, which is empty for now. See its README.
import type { World } from '../../../world';
import * as walkers from '../../../voxel/walkers';
import type { CrawfordGuest } from '../data';

export type { Body, Pose } from '../../../voxel/walkers';
export interface Who { id: string; role: 'guest' | 'waiter' | 'extra'; guest?: CrawfordGuest }
export type MakeBody = walkers.MakeBody<Who>;
export type Person = walkers.Person<Who>;

const found = import.meta.glob<{ makeBody: MakeBody }>('../people/index.ts');
/** Whether anyone has a body yet. */
export const PEOPLE = Object.keys(found).length > 0;
const maker = PEOPLE ? Object.values(found)[0]().then((m) => m.makeBody) : null;
export class Cast extends walkers.Cast<Who> { constructor(world: World) { super(world, maker); } }
