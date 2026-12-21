// Chesser: state and saving. No UI here, and nothing that knows which OS is running.
// The player picks one move on each of five boards. Undo works until Continue; Continue locks the
// board in. When all five are played, File ▸ Save writes the moves into the Chesser file itself.
import { Chess } from 'chess.js';
import { useFS, inTrash, GAME_FILE_TYPES, type FsNode, type Nodes } from '../../core/fs';
import { useGameState, gameRecord } from '../state';
import { ticketContent, parseTicket, readSaveData, withSaveData } from '../tickets';
import type { TicketBadge } from '../types';
import { BOARDS, type ChesserBoard } from './data';

export interface ChesserRecord {
  started?: boolean;
  /** One move per board (UCI). The move on the current board can still be undone. */
  moves?: (string | null)[];
  /** The board being played; equals BOARDS once all are locked in. */
  current?: number;
  savedAt?: number;
}
export interface ChesserSave { v: 1; day: string; moves: string[] }

export const record = (day: string) => gameRecord<ChesserRecord>('chesser', day);
const patch = (day: string, p: Partial<ChesserRecord>) => useGameState.getState().patch('chesser', day, p as Record<string, unknown>);

export function begin(day: string) { if (!record(day).started) patch(day, { started: true, current: 0, moves: [] }); }
export function play(day: string, uci: string) {
  const r = record(day); const i = r.current ?? 0; if (i >= BOARDS) return;
  const moves = [...(r.moves ?? [])]; moves[i] = uci;
  patch(day, { moves, savedAt: undefined });
}
export function undo(day: string) {
  const r = record(day); const i = r.current ?? 0;
  const moves = [...(r.moves ?? [])]; moves[i] = null;
  patch(day, { moves });
}
/** Locks the current board in. There's no way back. */
export function continueOn(day: string) {
  const r = record(day); const i = r.current ?? 0;
  if (i >= BOARDS || !r.moves?.[i]) return;
  patch(day, { current: i + 1 });
}
export const finished = (day: string) => (record(day).current ?? 0) >= BOARDS;

/** The move's notation for showing back to the player. Checkmate is written as plain check: "#" would say it was right. */
export function san(board: ChesserBoard, uci: string): string {
  try { const c = new Chess(board.fen); return c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san.replace('#', '+'); } catch { return uci; }
}

/** Writes the five moves into the Chesser file. Saving never makes another file unless the original is gone. */
export function saveChesser(day: string, fileId: string | undefined): string | null {
  const r = record(day);
  if (!finished(day)) return null;
  const data: ChesserSave = { v: 1, day, moves: (r.moves ?? []).slice(0, BOARDS) as string[] };
  const fs = useFS.getState(); const nodes = fs.nodes;
  let file: FsNode | undefined = fileId ? nodes[fileId] : undefined;
  if (file && (inTrash(nodes, file.id) || parseTicket(file.content)?.day !== day)) file = undefined;
  if (!file) {
    const t = GAME_FILE_TYPES.chesser;
    const made = fs.createFile('finished', `${t.name}.${t.ext}`, ticketContent('chesser', day));
    if (!made.ok) return null;
    file = useFS.getState().nodes[made.ids![0]];
  }
  useFS.getState().writeFile(file.id, withSaveData(file.content ?? ticketContent('chesser', day), data));
  patch(day, { savedAt: Date.now() });
  return file.id;
}
/** Save is available once every board is locked in (saving again just rewrites the file). */
export const canSave = (day: string) => finished(day);

/** The badge belongs to the file: a check only once this file holds the saved moves. */
export function chesserBadge(file: FsNode, day: string, _nodes: Nodes): TicketBadge {
  const saved = readSaveData<ChesserSave>(file.content);
  if (saved?.day === day && saved.moves?.length === BOARDS) return { kind: 'done' };
  const r = record(day);
  if (!r.started) return { kind: 'none' };
  return { kind: 'progress', value: Math.min(1, (r.current ?? 0) / BOARDS) };
}
