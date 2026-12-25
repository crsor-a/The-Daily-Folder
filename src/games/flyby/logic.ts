// Flyby: how far the trip has got, what was handed in for each banner, saving and the badge. No UI here, and nothing that knows which OS is running.
// Marks are never shown in the game. The submission stage works them out from what's saved (score.ts).
import { useFS, inTrash, GAME_FILE_TYPES, type FsNode, type Nodes } from '../../core/fs';
import { useGameState, gameRecord } from '../state';
import { parseTicket, readSaveData, ticketContent, withSaveData } from '../tickets';
import type { TicketBadge } from '../types';
import { BANNERS, KIND_IDS, LEVELS, type Level } from './data';

/** What was typed, and how long after the banner came into view. */
export interface Given { text: string; ms: number }
export interface FlybyRecord {
  /** The opening is over: the line is in the water. */
  begun?: boolean;
  /** What was handed in for each banner, in the order they flew. Its length is the banner being played. */
  given?: Given[];
  /** A banner is in view and nothing has been handed in for it yet. If the game starts and finds this, somebody closed the window on it. */
  up?: boolean;
  /** They have driven home. */
  home?: boolean;
  savedAt?: number;
  /** The file holding the save, in case it isn't the one the window was opened from. */
  file?: string;
}
export interface FlybySave { v: 1; day: string; given: Given[] }

/** How long a banner can be answered for. */
export const TIME = 15_000;
export const TEXT_MAX = 40, EACH = KIND_IDS.length;
export type Step = 'opening' | 'banners' | 'ending' | 'home';

export const record = (day: string) => gameRecord<FlybyRecord>('flyby', day);
const patch = (day: string, p: Partial<FlybyRecord>) => useGameState.getState().patch('flyby', day, p as Record<string, unknown>);
const count = (r: Partial<FlybyRecord>) => r.given?.length ?? 0;

export const stepOf = (r: Partial<FlybyRecord>): Step => (!r.begun ? 'opening' : count(r) < BANNERS ? 'banners' : r.home ? 'home' : 'ending');
/** The banner being played, 0 to 14, or 15 when there are none left. */
export const banner = (r: Partial<FlybyRecord>) => count(r);
/** Which of the three catches banner n belongs to: 0, 1 or 2. After the last banner it stays at the last one. */
export const catchOf = (n: number) => Math.min(LEVELS.length - 1, Math.floor(n / EACH));
export const levelOf = (n: number): Level => LEVELS[catchOf(n)];

export const begin = (day: string) => { if (!record(day).begun) patch(day, { begun: true, given: [] }); };
/** The next banner has come into view. */
export const appear = (day: string) => { const r = record(day); if (stepOf(r) === 'banners' && !r.up) patch(day, { up: true }); };
/** Hands in whatever was typed. It can't be changed. */
export function hand(day: string, text: string, ms: number) {
  const r = record(day); if (stepOf(r) !== 'banners' || !r.up) return;
  patch(day, { up: false, given: [...(r.given ?? []), { text: text.trim().replace(/\s+/g, ' ').slice(0, TEXT_MAX), ms: Math.round(Math.min(TIME, Math.max(0, ms))) }] });
}
/** The player looked away from a banner, or closed the window on it: it flies past unanswered. Returns whether there was one. */
export function lose(day: string): boolean { const r = record(day); if (stepOf(r) !== 'banners' || !r.up) return false; hand(day, '', TIME); return true; }
export const goHome = (day: string) => { if (stepOf(record(day)) === 'ending') patch(day, { home: true }); };
export const finished = (day: string) => record(day).begun === true && count(record(day)) >= BANNERS;
export const canSave = (day: string) => finished(day);

// ---------- the file ----------
/** Writes the fifteen answers into the Flyby file itself (no new file unless the original is gone). */
export function saveFlyby(day: string, fileId: string | undefined): string | null {
  const r = record(day); if (!finished(day)) return null;
  const data: FlybySave = { v: 1, day, given: r.given! }, { nodes } = useFS.getState(), usable = (id?: string) => { const f = id ? nodes[id] : undefined; return f && !inTrash(nodes, f.id) && parseTicket(f.content)?.day === day ? f : undefined; };
  let file: FsNode | undefined = usable(fileId) ?? usable(r.file);
  if (!file) { const t = GAME_FILE_TYPES.flyby, made = useFS.getState().createFile('finished', `${t.name}.${t.ext}`, ticketContent('flyby', day)); if (!made.ok) return null; file = useFS.getState().nodes[made.ids![0]]; }
  useFS.getState().writeFile(file.id, withSaveData(file.content ?? ticketContent('flyby', day), data)); patch(day, { savedAt: Date.now(), file: file.id }); return file.id;
}
/** Fifteen steps, one to a banner. The check belongs to the file that holds the save. */
export function flybyBadge(file: FsNode, day: string, _nodes: Nodes): TicketBadge {
  const saved = readSaveData<FlybySave>(file.content); if (saved?.day === day && saved.given?.length === BANNERS) return { kind: 'done' };
  const r = record(day); return r.begun ? { kind: 'progress', value: count(r) / BANNERS } : { kind: 'none' };
}
