// Everybody in the restaurant. How they move is src/voxel/walkers.ts, what they look like is ../people.
import type { World } from '../../../world';
import * as walkers from '../../../voxel/walkers';
import type { CrawfordGuest, CrawfordPuzzle } from '../data';
import { makeBody } from '../people';

export type { Body, Pose } from '../../../voxel/walkers';
export interface Who { id: string; role: 'guest' | 'waiter' | 'extra'; guest?: CrawfordGuest }
export type MakeBody = walkers.MakeBody<Who>;
export type Person = walkers.Person<Who>;
export class Cast extends walkers.Cast<Who> { constructor(world: World, p: CrawfordPuzzle) { super(world, makeBody(p)); } }
