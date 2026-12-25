// Somebody else holding a rod: the same rod as yours, in the hands of a person in the scene.
import * as THREE from 'three';
import type { Person } from '../voxel/walkers';
import type { Angler } from './rod';
export function bodily(who: Person<any>): Angler { void who; return { rodAt: () => null, takes: () => {}, swing: async (_r, go) => go(), strain: () => {}, catchAt: (o: THREE.Vector3) => o }; }
