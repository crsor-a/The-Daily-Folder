// Somebody else holding a rod: the same rod as yours, in the hands of a person in the scene. Their right hand has it, their left goes to the crank, and what the rod feels, they feel.
import * as THREE from 'three';
import type { Reel } from '../voxel/film';
import type { Person } from '../voxel/walkers';
import type { Angler, Rod } from './rod';

const made = new WeakMap<Person<any>, Angler>();
/** One person as somebody who can fish. The same person always gives the same answer. */
export function bodily(who: Person<any>): Angler {
  const had = made.get(who); if (had) return had; const P = who.pose;
  const a: Angler = {
    rodAt: (out) => (P.rod && who.shown ? who.body?.rodAt?.(out) ?? null : null),
    takes: (rod: Rod | null) => { P.rod = rod ? { pull: 0, winding: false, knob: (o) => rod.knob(o), line: (o) => o.copy(rod.float) } : null; },
    // The line is let go exactly when the rod whips past the top
    swing: async (reel: Reel, letGo) => { await who.do(reel, 'cast', { moment: letGo }); },
    strain: (pull, winding) => { if (P.rod) { P.rod.pull = pull; P.rod.winding = winding; } },
    // Out in front of them, where the other hand can take hold of the line
    catchAt: (out) => { const c = who.body?.where?.('chest') ?? out.set(who.at.x, who.at.y + 0.4, who.at.z), s = Math.sin(who.yaw), k = Math.cos(who.yaw); return out.set(c.x + s * 0.52 + k * 0.1, c.y + 0.1, c.z + k * 0.52 - s * 0.1); },
  }; made.set(who, a); return a;
}
