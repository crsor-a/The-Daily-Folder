// Gavel: how a case goes, its clocks, and saving. No pictures here, and nothing that knows which OS is running.
// Every choice is final the moment it's made, and saved at once, so leaving never buys a second try.
import { useFS, inTrash, GAME_FILE_TYPES, type FsNode, type Nodes } from '../../core/fs';
import { useGameState, gameRecord } from '../state';
import { ticketContent, parseTicket, readSaveData, withSaveData } from '../tickets';
import type { TicketBadge } from '../types';
import { ACTIONS, actionId, CLOCK, QUEUE, type Action, type GavelCase } from './data';
import type { Ruling } from './score';

/** The two days, in order. file: the first page, no clock. info: the five minutes. queue: thirty seconds to ask for three things. acts: those things. ruling: no clock. */
export type Step = 'file' | 'info' | 'queue' | 'acts' | 'night' | 'hearing' | 'ruling' | 'gavel' | 'done';
export const STEPS: Step[] = ['file', 'info', 'queue', 'acts', 'night', 'hearing', 'ruling', 'gavel', 'done'];
export interface GavelRecord {
  begun?: boolean; step?: Step;
  /** Milliseconds left on the clock that's running: the five minutes, then the thirty seconds. */
  left?: number;
  /** How many interruptions are over. */
  cut?: number;
  /** The folder was closed before the time was up, and stays closed: whoever was still coming comes, one after another. */
  shut?: boolean;
  /** What was asked for, in order (see actionId). Final once the step is past `queue`. */
  asked?: string[];
  /** How many of those have been done, and how much of the hearing has been heard. */
  acted?: number; heard?: number;
  /** Pages opened during the five minutes. Kept for later: it costs nothing and says how people read. */
  read?: string[];
  ruling?: Ruling; savedAt?: number; file?: string;
}
export interface GavelSave { v: 1; day: string; case: string; asked: string[]; ruling: Ruling }

export const record = (day: string) => gameRecord<GavelRecord>('gavel', day);
const patch = (day: string, p: Partial<GavelRecord>) => useGameState.getState().patch('gavel', day, p as Record<string, unknown>);
const at = (day: string, step: Step) => record(day).step === step;

export const begin = (day: string) => { if (!record(day).begun) patch(day, { begun: true, step: 'file', left: CLOCK * 1000, cut: 0, asked: [], acted: 0, heard: 0, read: ['summary'] }); };
/** The page is turned and the clock starts. */
export const openInfo = (day: string) => { if (at(day, 'file')) patch(day, { step: 'info', left: CLOCK * 1000 }); };
export const opened = (day: string, page: string) => { const r = record(day); if (r.step === 'info' && !r.read?.includes(page)) patch(day, { read: [...(r.read ?? []), page] }); };
/** The interruption that should be happening now, or null. The clock waits while it does. */
export function due(c: GavelCase, r: Partial<GavelRecord>): number | null { const n = r.cut ?? 0, i = c.interruptions[n]; return r.step === 'info' && i && (r.left ?? 0) <= i.at * 1000 ? n : null; }
export const interrupted = (day: string) => { const r = record(day); if (r.step === 'info') patch(day, { cut: (r.cut ?? 0) + 1 }); };
/** Runs a clock down. Never past an interruption that hasn't happened. True when the time is up, and the next step has begun. */
export function spend(day: string, c: GavelCase, ms: number): boolean {
  const r = record(day); if ((r.step !== 'info' && r.step !== 'queue') || due(c, r) !== null) return false; let left = (r.left ?? 0) - ms;
  if (r.step === 'info') { const next = c.interruptions[r.cut ?? 0]; if (next) left = Math.max(left, next.at * 1000); if (left > 0) { patch(day, { left }); return false; } patch(day, { step: 'queue', left: QUEUE * 1000 }); return true; }
  if (left > 0) { patch(day, { left }); return false; } send(day); return true;
}
/** Finished reading before the clock is, for good. Anybody who was still going to walk in does so now: the clock runs on to them instead, and then to the next. */
export const closeInfo = (day: string, c: GavelCase) => { const r = record(day); if (r.step !== 'info' || due(c, r) !== null) return; const next = c.interruptions[r.cut ?? 0]; patch(day, next ? { shut: true, left: next.at * 1000 } : { shut: true, step: 'queue', left: QUEUE * 1000 }); };

export const action = (c: GavelCase, id: string): Action | undefined => c.actions.find((a) => actionId(a) === id);
/** Writes a request in, or takes it out again. */
export function ask(day: string, c: GavelCase, id: string) { const r = record(day), q = r.asked ?? []; if (r.step !== 'queue' || !action(c, id)) return; if (q.includes(id)) patch(day, { asked: q.filter((x) => x !== id) }); else if (q.length < ACTIONS) patch(day, { asked: [...q, id] }); }
/** The requests go out. A line left empty stays empty. */
export const send = (day: string) => { const r = record(day); if (r.step === 'queue') patch(day, (r.asked ?? []).length ? { step: 'acts', acted: 0, left: 0 } : { step: 'night', left: 0 }); };
export const acted = (day: string) => { const r = record(day); if (r.step !== 'acts') return; const n = (r.acted ?? 0) + 1; patch(day, n >= (r.asked ?? []).length ? { acted: n, step: 'night' } : { acted: n }); };
export const morning = (day: string) => { if (at(day, 'night')) patch(day, { step: 'hearing', heard: 0 }); };
export const heard = (day: string, c: GavelCase) => { const r = record(day); if (r.step !== 'hearing') return; const n = (r.heard ?? 0) + 1; patch(day, n >= c.hearing.length ? { heard: n, step: 'ruling' } : { heard: n }); };

/** Whether an order can be signed: guilty of something, or not guilty and a name (or nobody) to look at next. */
export function complete(c: GavelCase, r: Partial<Ruling>): r is Ruling {
  if (r.verdict === 'guilty') { const picked = c.charges.filter((x) => r.charges?.includes(x.id)); const groups = picked.map((x) => x.group).filter(Boolean); return picked.length > 0 && new Set(groups).size === groups.length; }
  return r.verdict === 'innocent' && c.referrals.some((x) => x.who === r.next);
}
/** Ticks a charge. One that rules another out takes its place. */
export function tick(c: GavelCase, charges: string[], id: string): string[] { if (charges.includes(id)) return charges.filter((x) => x !== id); const g = c.charges.find((x) => x.id === id)?.group; return [...charges.filter((x) => !g || c.charges.find((y) => y.id === x)?.group !== g), id]; }
export function rule(day: string, c: GavelCase, r: Partial<Ruling>): boolean { if (!at(day, 'ruling') || !complete(c, r)) return false; patch(day, { step: 'gavel', ruling: r.verdict === 'guilty' ? { verdict: 'guilty', charges: c.charges.filter((x) => r.charges.includes(x.id)).map((x) => x.id), next: null } : { verdict: 'innocent', charges: [], next: r.next } }); return true; }
export const adjourn = (day: string) => { if (at(day, 'gavel')) patch(day, { step: 'done' }); };

export const finished = (day: string) => at(day, 'done');
export const canSave = finished;

// ---------- the file ----------
export function saveGavel(day: string, fileId: string | undefined, id = 'case'): string | null {
  const r = record(day); if (r.step !== 'done' || !r.ruling) return null; const { nodes } = useFS.getState();
  const usable = (x?: string) => { const f = x ? nodes[x] : undefined; return f && !inTrash(nodes, f.id) && parseTicket(f.content)?.day === day ? f : undefined; };
  let file: FsNode | undefined = usable(fileId) ?? usable(r.file);
  if (!file) { const t = GAME_FILE_TYPES.gavel, made = useFS.getState().createFile('finished', `${t.name}.${t.ext}`, ticketContent('gavel', day)); if (!made.ok) return null; file = useFS.getState().nodes[made.ids![0]]; }
  const data: GavelSave = { v: 1, day, case: id, asked: r.asked ?? [], ruling: r.ruling }; useFS.getState().writeFile(file.id, withSaveData(file.content ?? ticketContent('gavel', day), data)); patch(day, { savedAt: Date.now(), file: file.id }); return file.id;
}
/** How far through the two days, 0 to 1. Never how well. */
export function progress(r: Partial<GavelRecord>): number {
  if (!r.begun) return 0; const k: Record<Step, number> = { file: 0.03, info: 0.06 + 0.34 * (1 - (r.left ?? 0) / (CLOCK * 1000)), queue: 0.42, acts: 0.45 + 0.2 * ((r.acted ?? 0) / Math.max(1, (r.asked ?? []).length)), night: 0.67, hearing: 0.7 + 0.03 * Math.min(6, r.heard ?? 0), ruling: 0.9, gavel: 0.97, done: 0.99 }; return k[r.step ?? 'file'];
}
export function gavelBadge(file: FsNode, day: string, _nodes: Nodes): TicketBadge {
  const s = readSaveData<GavelSave>(file.content); if (s?.day === day && s.ruling) return { kind: 'done' }; const r = record(day); return r.begun ? { kind: 'progress', value: progress(r) } : { kind: 'none' };
}
