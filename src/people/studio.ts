// Where people get sculpted: a few workers behind a queue. Ask for someone early and they are ready when the door opens.
import type { ArmSculpt } from './arm';
import type { Order } from './makers';
import type { Person, Sculpt } from './sculpt';

interface Job { n: number; person: Person | null; only?: 'head' | 'crowd'; order?: Order; yes: (s: Sculpt) => void; no: (e: Error) => void }
let crew: { w: Worker; job: Job | null }[] | null = null, count = 0; const queue: Job[] = [], ready = new Map<string, Promise<Sculpt>>();
/** Half the machine at most, so the game itself keeps running smoothly. */
const hands = () => Math.max(1, Math.min(3, Math.floor((navigator.hardwareConcurrency || 4) / 2)));
function next() {
  crew ??= Array.from({ length: hands() }, () => { const c = { w: new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), job: null as Job | null }; const done = (f: (j: Job) => void) => { const j = c.job; c.job = null; if (j) f(j); next(); }; c.w.onmessage = (e) => done((j) => (e.data.error ? j.no(new Error(e.data.error)) : j.yes(e.data.s))); c.w.onerror = (e) => done((j) => j.no(new Error(e.message || 'The sculptor stopped'))); return c; });
  for (const c of crew) if (!c.job && queue.length) { c.job = queue.shift()!; c.w.postMessage({ n: c.job.n, person: c.job.person, only: c.job.only, order: c.job.order }); }
}
/** Sculpts someone. The same person asked for twice is only made once. first: jump the queue. */
export function commission(person: Person, o: { only?: 'head' | 'crowd'; first?: boolean } = {}): Promise<Sculpt> {
  const key = `${o.only ?? ''}${JSON.stringify(person)}`, had = ready.get(key); if (had) { if (o.first) { const i = queue.findIndex((j) => j.person === person); if (i > 0) queue.unshift(...queue.splice(i, 1)); } return had; }
  const made = new Promise<Sculpt>((yes, no) => { const j = { n: ++count, person, only: o.only, yes, no }; if (o.first) queue.unshift(j); else queue.push(j); next(); }); made.catch(() => ready.delete(key)); ready.set(key, made); return made;
}
/** The judge's arm (arm.ts). There is only one, so nobody has to be described. */
let arm: Promise<ArmSculpt> | null = null;
export function armOfTheLaw(): Promise<ArmSculpt> { return (arm ??= new Promise<ArmSculpt>((yes, no) => { queue.push({ n: ++count, person: null, yes: yes as unknown as Job['yes'], no: (e) => { arm = null; no(e); } }); next(); })); }
/** Anything else that is carved rather than dressed: your own arms, a rod's handle, a fish (makers.ts). The same order twice is only made once. */
const carved = new Map<string, Promise<ArmSculpt>>();
export function carve(order: Order, first = true): Promise<ArmSculpt> { const key = JSON.stringify(order), had = carved.get(key); if (had) return had; const made = new Promise<ArmSculpt>((yes, no) => { const j: Job = { n: ++count, person: null, order, yes: yes as unknown as Job['yes'], no }; if (first) queue.unshift(j); else queue.push(j); next(); }); made.catch(() => carved.delete(key)); carved.set(key, made); return made; }
let users = 0;
/** Call it before the first commission, and call what it returns when the game closes. The workers and the finished sculptures go once nobody needs them, so closing a game never takes the people out of one that has just opened. */
export function openStudio(): () => void { users++; let open = true; return () => { if (!open) return; open = false; if (--users === 0) closeStudio(); }; }
function closeStudio() { const old = crew ?? [], left = [...old.flatMap((c) => c.job ?? []), ...queue.splice(0)]; crew = null; arm = null; ready.clear(); carved.clear(); for (const c of old) { c.job = null; c.w.terminate(); } for (const j of left) j.no(new Error('The studio closed')); }
