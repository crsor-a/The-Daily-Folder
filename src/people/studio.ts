// Where people get sculpted: a few workers behind a queue. Ask for someone early and they are ready when the door opens.
import type { Person, Sculpt } from './sculpt';

interface Job { n: number; person: Person; only?: 'head'; yes: (s: Sculpt) => void; no: (e: Error) => void }
let crew: { w: Worker; job: Job | null }[] | null = null, count = 0; const queue: Job[] = [], ready = new Map<string, Promise<Sculpt>>();
/** Half the machine at most, so the game itself keeps running smoothly. */
const hands = () => Math.max(1, Math.min(3, Math.floor((navigator.hardwareConcurrency || 4) / 2)));
function next() {
  crew ??= Array.from({ length: hands() }, () => { const c = { w: new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), job: null as Job | null }; const done = (f: (j: Job) => void) => { const j = c.job; c.job = null; if (j) f(j); next(); }; c.w.onmessage = (e) => done((j) => (e.data.error ? j.no(new Error(e.data.error)) : j.yes(e.data.s))); c.w.onerror = (e) => done((j) => j.no(new Error(e.message || 'The sculptor stopped'))); return c; });
  for (const c of crew) if (!c.job && queue.length) { c.job = queue.shift()!; c.w.postMessage({ n: c.job.n, person: c.job.person, only: c.job.only }); }
}
/** Sculpts someone. The same person asked for twice is only made once, until `forget`. first: jump the queue. */
export function commission(person: Person, o: { only?: 'head'; first?: boolean } = {}): Promise<Sculpt> {
  const key = `${o.only ?? ''}${JSON.stringify(person)}`, had = ready.get(key); if (had) { if (o.first) { const i = queue.findIndex((j) => j.person === person); if (i > 0) queue.unshift(...queue.splice(i, 1)); } return had; }
  const made = new Promise<Sculpt>((yes, no) => { const j = { n: ++count, person, only: o.only, yes, no }; if (o.first) queue.unshift(j); else queue.push(j); next(); }); made.catch(() => ready.delete(key)); ready.set(key, made); return made;
}
/** Lets the finished sculptures and the workers go, when the game closes. */
export function closeStudio() { crew?.forEach((c) => c.w.terminate()); crew = null; for (const j of queue.splice(0)) j.no(new Error('closed')); ready.clear(); }
