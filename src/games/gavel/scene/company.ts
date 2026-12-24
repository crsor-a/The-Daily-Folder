// Being in a room with people who are talking. Everybody looks at whoever has the floor, a beat late and not all at once; whoever has it looks mostly at you;
// and your own head goes to the voice too. The scenes say who is here and when it's over. Nothing in this file takes any time.
import * as THREE from 'three';
import type { FilmSet, Walker, Where } from './set';

/** Something somebody can look at: you, another person, or a spot in the room. */
export type Sight = 'you' | Walker | THREE.Vector3;
interface Eyes { p: Walker; at: Sight; gaze: THREE.Vector3; /** What they'll look at next, and when. */ next: Sight | null; due: number; /** Told where to look by the scene, until then. */ told: number }
export interface Manners { /** Whether your own head follows the talk. A scene with its own camera leaves it off to begin with. */ mine?: boolean; /** How far above a face you look: below 0 leaves room for words under it. */ up?: number; /** How closely you look at whoever talks. */ lean?: number }
const running = new WeakMap<FilmSet, Company>(), pick = <T,>(a: T[]): T | undefined => a[Math.floor(Math.random() * a.length)], some = (a: number, b: number) => a + (b - a) * Math.random();

export class Company {
  private eyes: Eyes[]; private t = 0; private floor: Walker | null = null; private quiet = 0; private seen: Walker | null = null; private turn: { to: Walker; due: number } | null = null; private place: Where | null; private stop: () => void; private aim = new THREE.Vector3(); mine: boolean; private up: number; private lean: number;
  constructor(private s: FilmSet, /** Whoever you came to see. */ private guest: Walker, others: Walker[], o: Manners = {}) {
    this.mine = o.mine ?? true; this.up = o.up ?? -0.09; this.lean = o.lean ?? 35; this.place = s.where; this.eyes = [guest, ...others].map((p, i) => ({ p, at: i ? guest : 'you', gaze: new THREE.Vector3(), next: null, due: some(1.5, 4), told: 0 }));
    running.get(s)?.end(); running.set(s, this); this.stop = s.every((dt) => this.tick(dt));
  }
  /** They look at something for a while, whoever is talking. */
  tell(p: Walker | null | undefined, at: Sight, seconds = 1.5) { const e = this.eyes.find((x) => x.p === p); if (e) { e.at = at; e.next = null; e.told = this.t + seconds; } return this; }
  /** From here on your own head follows the talk. */
  listen(o: Pick<Manners, 'up' | 'lean'> = {}) { this.mine = true; this.up = o.up ?? this.up; this.lean = o.lean ?? this.lean; this.seen = null; return this; }
  end() { this.stop(); if (running.get(this.s) === this) running.delete(this.s); for (const e of this.eyes) if (e.p.pose.gaze === e.gaze) e.p.look(null); }

  private tick(dt: number) {
    const s = this.s; this.t += dt; if (s.where !== this.place || !this.guest.shown || s.atPage) return this.end();
    const floor = this.eyes.find((e) => e.p.pose.talk > 0)?.p ?? null; this.quiet = floor ? 0 : this.quiet + dt;
    if (floor && floor !== this.floor) { this.floor = floor; for (const e of this.eyes) { e.next = e.p === floor ? 'you' : floor; e.due = this.t + (e.p === floor ? 0 : some(0.12, 0.5)); } } else if (!floor && this.quiet > 0.9 && this.floor) { this.floor = null; for (const e of this.eyes) { e.next = e.p === this.guest ? 'you' : Math.random() < 0.6 ? 'you' : this.guest; e.due = this.t + some(0, 0.7); } }
    for (const e of this.eyes) {
      if (this.t >= e.told && this.t >= e.due) { if (e.next) { e.at = e.next; e.next = null; e.due = this.t + some(1.8, 4.5); } else this.wander(e); }
      if (e.at === 'you') e.gaze.copy(s.last.p); else if (e.at instanceof THREE.Vector3) e.gaze.copy(e.at); else e.gaze.copy(s.face(e.at)); e.p.look(e.gaze);
    }
    if (this.mine) this.watch();
  }
  /** Nobody stares. They look off, or at somebody else, and come back. */
  private wander(e: Eyes) {
    const others = this.eyes.filter((x) => x !== e && x.p.shown).map((x) => x.p), home: Sight = e.p === this.floor || !this.floor ? 'you' : this.floor, r = Math.random(); if (e.at !== home) { e.at = home; e.due = this.t + some(2, 5); return; }
    if (r < 0.45 && (others.length || home !== 'you')) { e.at = home !== 'you' && r < 0.25 ? 'you' : pick(others) ?? 'you'; e.due = this.t + some(0.7, 1.5); }
    else { const f = this.s.face(e.p), a = e.p.yaw + some(0.2, 0.6) * (Math.random() < 0.5 ? -1 : 1), far = 1.6; e.at = new THREE.Vector3(f.x + Math.sin(a) * far, f.y - some(-0.1, 0.8), f.z + Math.cos(a) * far); e.due = this.t + some(0.5, 1.1); }
  }
  /** Your head goes to a new voice once it's clear somebody is talking, and comes back when they've finished. */
  private watch() {
    const s = this.s, to = this.floor ?? this.guest; if (to !== this.seen && this.turn?.to !== to) this.turn = { to, due: this.t + (this.seen ? 0.22 : 0) }; else if (to === this.seen) this.turn = null;
    if (this.turn && this.t >= this.turn.due) { const p = this.turn.to; this.seen = p; this.turn = null; s.see().look(() => this.frame(p), 0.62).lean(p === this.guest ? this.lean : this.lean + 2); }
  }
  /** Where to look to see a face well: not nailed to it, and a little towards whoever they're with. */
  private frame(p: Walker) {
    const s = this.s, t = this.t, f = this.aim.copy(s.face(p, this.up)), m = s.calm ? 0 : 1; if (p !== this.guest) f.lerp(s.face(this.guest, this.up), 0.12);
    f.x += m * (0.018 * Math.sin(t * 0.61) + 0.011 * Math.sin(t * 1.37 + 1)); f.y += m * (0.01 * Math.sin(t * 0.47 + 2) + 0.006 * Math.sin(t * 1.13)); return f;
  }
}
/** Starts people attending to each other and to you. The one before, if any, is over. */
export const gather = (s: FilmSet, guest: Walker, others: (Walker | null | undefined)[] = [], o?: Manners) => new Company(s, guest, others.filter((p): p is Walker => !!p && p !== guest), o);
/** Whoever is talking now, if anybody has been brought together. */
export const company = (s: FilmSet) => running.get(s);

const lit = new WeakSet<FilmSet>();
/** How bright the corridor looks in the picture. The Glass Room's stands next to a wall of daylight, so it needs more. */
const GLOW = { office: 0.1, glass: 0.22 };
/** The corridor's light comes in as far as the door is open, in the office and the Glass Room, whoever swings it and however fast.
 *  The camera is set for daylight, where an honest corridor lamp comes out black, so the lamp is turned up by as much as the picture is turned down. */
export function corridor(s: FilmSet) {
  if (lit.has(s)) return; lit.add(s); let was = -1;
  s.every(() => {
    const p = s.where === 'office' || s.where === 'glass' ? s.here : null, d = p?.parts.door; if (!p || !d) { was = -1; return; }
    const open = Math.sin(Math.min(Math.PI / 2, Math.abs(d.rotation.y))), k = p.room.U.uRoomK.value / Math.max(p.dim, 0.01), level = open < 0.001 ? 0 : open * Math.min(400, Math.max(1, GLOW[s.where as 'office' | 'glass'] / Math.max(k, 1e-6)));
    if (Math.abs(level - was) <= was * 0.01) return; was = level; p.level({ door: level }); p.stale = true;
  });
}
