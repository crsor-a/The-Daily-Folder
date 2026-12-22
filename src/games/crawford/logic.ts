// Crawford: how a night goes, the one-minute rule, saving. No pictures here, and nothing that knows which OS is running.
// The game never says whether a chair was a good choice. `score` is for the submission stage.
import { useFS, inTrash, GAME_FILE_TYPES, type FsNode, type Nodes } from '../../core/fs';
import { useGameState, gameRecord } from '../state';
import { seeded, ticketContent, parseTicket, readSaveData, withSaveData } from '../tickets';
import type { TicketBadge } from '../types';
import { GUESTS, type CrawfordPuzzle } from './data';
import { pleases, SEATS, type Seated } from './seats';
import { packPhoto, unpackPhoto } from './photo';

/** One guest's part of the night, in order. `photo` and `done` come after all ten. */
export type Step = 'arrive' | 'name' | 'wish' | 'seat' | 'send' | 'photo' | 'done';
export interface Placed { seat: number; /** The minute ran out and the chair was picked for them. */ late: boolean; /** Seconds taken. */ secs: number; /** Wrong names picked first. */ wrong: number }
export interface CrawfordRecord {
  begun?: boolean; step?: Step;
  /** One per guest seated so far, in arrival order. Its length is the guest being looked after. */
  placed?: Placed[];
  /** Wrong names picked for the guest at the desk. */
  wrong?: number;
  /** Milliseconds left on the minute. */
  left?: number;
  /** The chair picked at the table but not submitted. */
  held?: number | null;
  /** The picture, until it is saved into the file. Packed: see photo.ts. */
  photo?: string;
  savedAt?: number; file?: string;
}
export interface CrawfordSave { v: 1; day: string; placed: Placed[] }

export const MINUTE = 60_000;
export const record = (day: string) => gameRecord<CrawfordRecord>('crawford', day);
const patch = (day: string, p: Partial<CrawfordRecord>) => useGameState.getState().patch('crawford', day, p as Record<string, unknown>);

export const begin = (day: string) => { if (!record(day).begun) patch(day, { begun: true, step: 'arrive', placed: [], wrong: 0, held: null, left: MINUTE }); };
/** Which guest is being looked after (0–9), or 10 when everyone is in. */
export const turn = (r: Partial<CrawfordRecord>) => r.placed?.length ?? 0;
export function seated(p: CrawfordPuzzle, r: Partial<CrawfordRecord>): Seated { return Object.fromEntries((r.placed ?? []).map((x, i) => [p.guests[i].id, x.seat])); }
export const taken = (r: Partial<CrawfordRecord>) => new Set((r.placed ?? []).map((x) => x.seat));

/** They have reached the desk. */
export const arrived = (day: string) => { if (record(day).step === 'arrive') patch(day, { step: 'name', wrong: 0 }); };
/** Picks a name on the tablet. True when it's theirs. A wrong one is corrected and noted, nothing more. */
export function name(day: string, p: CrawfordPuzzle, id: string): boolean {
  const r = record(day); if (r.step !== 'name') return false;
  if (p.guests[turn(r)]?.id === id) { patch(day, { step: 'wish' }); return true; }
  patch(day, { wrong: (r.wrong ?? 0) + 1 }); return false;
}
/** The wish has been heard. The minute starts. */
export const heard = (day: string) => { if (record(day).step === 'wish') patch(day, { step: 'seat', left: MINUTE, held: null }); };
/** Picks up a chair at the table. It isn't final. */
export function hold(day: string, n: number | null) { const r = record(day); if (r.step === 'seat' && (n === null || (SEATS[n - 1] && !taken(r).has(n)))) patch(day, { held: n }); }
const place = (day: string, seat: number, late: boolean, left: number) => { const r = record(day); patch(day, { step: 'send', held: null, left: 0, placed: [...(r.placed ?? []), { seat, late, secs: Math.round((MINUTE - Math.max(0, left)) / 1000), wrong: r.wrong ?? 0 }] }); };
/** Sends the chair in. It can't be changed. */
export function submit(day: string): boolean { const r = record(day); if (r.step !== 'seat' || !r.held || taken(r).has(r.held)) return false; place(day, r.held, false, r.left ?? 0); return true; }
/** Runs the minute down by this many milliseconds. When it is gone, any free chair is taken: the same one if you try it again. */
export function spend(day: string, ms: number): boolean {
  const r = record(day); if (r.step !== 'seat') return false; const left = (r.left ?? MINUTE) - ms;
  if (left > 0) { patch(day, { left }); return false; }
  const t = taken(r), free = SEATS.map((s) => s.n).filter((n) => !t.has(n)), pick = free[Math.floor(seeded(`crawford:${day}:late:${turn(r)}`)() * free.length)]; place(day, pick, true, 0); return true;
}
/** They have been taken through. The next guest is on the way up, or it's time for the photograph. */
export const gone = (day: string) => { const r = record(day); if (r.step === 'send') patch(day, turn(r) >= GUESTS ? { step: 'photo' } : { step: 'arrive', wrong: 0, left: MINUTE, held: null }); };
/** The shutter. `jpeg` is a data URL, or empty if the picture couldn't be made. */
export const shoot = (day: string, jpeg: string) => { if (record(day).step === 'photo') patch(day, { step: 'done', photo: jpeg ? packPhoto(jpeg) : '' }); };

export const finished = (day: string) => record(day).step === 'done';
export const canSave = finished;

/** How many guests got what they asked for, judged as each one sat down. For the submission stage; never shown in the game. */
export function scoreCrawford(p: CrawfordPuzzle, placed: Placed[]) {
  const s: Seated = {}, each = placed.map((x, i) => { const ok = pleases(p.guests[i].wants, x.seat, s); s[p.guests[i].id] = x.seat; return ok; }); return { each, pleased: each.filter(Boolean).length };
}

// ---------- the file ----------
/** The photo travels in the file as one long line of its own, after the save. */
const PHOTO = /\u0005([^\u0006]*)\u0006/;
export const photoIn = (content: string | undefined): string | null => { const m = content ? PHOTO.exec(content) : null; return m?.[1] ? unpackPhoto(m[1]) : null; };
export function saveCrawford(day: string, fileId: string | undefined): string | null {
  const r = record(day); if (r.step !== 'done') return null; const { nodes } = useFS.getState();
  const usable = (id?: string) => { const f = id ? nodes[id] : undefined; return f && !inTrash(nodes, f.id) && parseTicket(f.content)?.day === day ? f : undefined; };
  let file: FsNode | undefined = usable(fileId) ?? usable(r.file);
  if (!file) { const t = GAME_FILE_TYPES.crawford, made = useFS.getState().createFile('finished', `${t.name}.${t.ext}`, ticketContent('crawford', day)); if (!made.ok) return null; file = useFS.getState().nodes[made.ids![0]]; }
  const base = (file.content ?? ticketContent('crawford', day)), old = PHOTO.exec(base)?.[1], photo = r.photo ?? old ?? '', data: CrawfordSave = { v: 1, day, placed: r.placed ?? [] };
  useFS.getState().writeFile(file.id, `${withSaveData(base.replace(PHOTO, ''), data)}${photo ? `\u0005${photo}\u0006` : ''}`);
  patch(day, { savedAt: Date.now(), file: file.id, photo: undefined });   // one copy is enough: the picture now lives in the file
  return file.id;
}
export function crawfordBadge(file: FsNode, day: string, _nodes: Nodes): TicketBadge {
  const s = readSaveData<CrawfordSave>(file.content); if (s?.day === day && s.placed?.length === GUESTS) return { kind: 'done' };
  const r = record(day); return r.begun ? { kind: 'progress', value: (turn(r) + (r.step === 'done' ? 1 : 0)) / (GUESTS + 1) } : { kind: 'none' };
}
