// Autocomplete: the clock, the picks and saving. No UI here, and nothing that knows which OS is running.
//
// Time is wall-clock: every phase has a start time, and the clock keeps running while you're away.
// When a phase runs out it causes exactly one thing (an expired warmup starts the chat, an expired
// turn lets autocomplete send the highlighted middle reply), and if you're away, everything then
// waits for you to come back. Only your picks are stored; the transcript is replayed from them.
import { useFS, inTrash, GAME_FILE_TYPES, type FsNode, type Nodes } from '../../core/fs';
import { useGameState, gameRecord } from '../state';
import { ticketContent, parseTicket, readSaveData, withSaveData } from '../tickets';
import type { TicketBadge } from '../types';
import { CHATS, WARMUP_MS, TURN_MS, BURST_END_MS, type AcChat, type AcMsg, type AcOption, type AutocompletePuzzle } from './data';

export type Phase = 'warmup' | 'turn' | 'sent' | 'ending' | 'done';
export interface AcPick { turn: string; pick: number; auto?: boolean }
export interface AcRecord {
  begun?: boolean;
  chat?: number;
  phase?: Phase;
  /** When the current phase started (ms since epoch). */
  at?: number;
  turn?: string | null;
  /** Picks so far, per chat. */
  picks?: AcPick[][];
  /** Something ran out while you were away: the next clock starts when you're back. */
  waiting?: boolean;
  savedAt?: number;
}
export interface AcSave { v: 1; day: string; picks: AcPick[][] }

export const SENT_MS = 900;
export const ENDING_MS = 4600;
/** Autocomplete's own pick when the clock runs out: the highlighted middle suggestion. */
export const AUTO_PICK = 1;
const DURATION: Record<Exclude<Phase, 'done'>, number> = { warmup: WARMUP_MS, turn: TURN_MS, sent: SENT_MS, ending: ENDING_MS };

export const record = (day: string) => gameRecord<AcRecord>('autocomplete', day);
const patch = (day: string, p: Partial<AcRecord>) => useGameState.getState().patch('autocomplete', day, p as Record<string, unknown>);

export function begin(day: string, now = Date.now()) {
  if (!record(day).begun) patch(day, { begun: true, chat: 0, phase: 'warmup', at: now, turn: null, picks: [[], [], []], waiting: false });
}

/** You picked a reply (or autocomplete did). */
export function pick(day: string, puzzle: AutocompletePuzzle, index: number, opts: { auto?: boolean; now?: number; away?: boolean } = {}) {
  const r = record(day);
  if (r.phase !== 'turn' || !r.turn || r.chat == null) return;
  const picks = (r.picks ?? [[], [], []]).map((x) => [...x]);
  picks[r.chat].push({ turn: r.turn, pick: index, ...(opts.auto ? { auto: true } : {}) });
  void puzzle;
  patch(day, { picks, phase: 'sent', at: opts.now ?? Date.now(), waiting: !!opts.away, savedAt: undefined });
}

/** Moves the game on when the current phase has run out. One step per call; returns true if something changed. */
export function advance(day: string, puzzle: AutocompletePuzzle, now: number, away: boolean): boolean {
  const r = record(day);
  if (!r.begun || r.phase === 'done' || r.phase == null || r.chat == null) return false;
  if (r.waiting) { if (away) return false; patch(day, { waiting: false, at: now }); return true; }
  if (now - (r.at ?? now) < DURATION[r.phase]) return false;
  const chat = puzzle.chats[r.chat];
  switch (r.phase) {
    case 'warmup': patch(day, { phase: 'turn', turn: chat.start, at: now, waiting: away }); return true;
    case 'turn': pick(day, puzzle, AUTO_PICK, { auto: true, now, away }); return true;
    case 'sent': {
      const last = (r.picks?.[r.chat] ?? []).at(-1);
      const opt = last ? chat.turns[last.turn]?.options[last.pick] : undefined;
      if (opt?.next) patch(day, { phase: 'turn', turn: opt.next, at: now });
      else patch(day, { phase: 'ending', turn: null, at: now });
      return true;
    }
    case 'ending':
      if (r.chat + 1 < CHATS) patch(day, { chat: r.chat + 1, phase: 'warmup', turn: null, at: now });
      else patch(day, { phase: 'done', turn: null, at: now });
      return true;
  }
  return false;
}

/** When each message of a burst arrives, in ms from the start of the turn. The last lands at about 10 s. */
export function arrivals(n: number): number[] {
  if (n <= 0) return [];
  if (n === 1) return [500];
  return Array.from({ length: n }, (_, i) => Math.round(500 + (i * (BURST_END_MS - 500)) / (n - 1)));
}

export interface Line extends AcMsg { auto?: boolean; turn?: string; history?: boolean; day?: string }
/** A burst as it plays: the reaction to your last pick, then the turn's burst (cool if the mood has dropped). */
export function burstFor(chat: AcChat, turn: string, prev: AcOption | null, mood: number): AcMsg[] {
  const t = chat.turns[turn]; if (!t) return [];
  return [...(prev?.reply ?? []), ...(mood < 0 && t.cool ? t.cool : t.burst)];
}
/**
 * Rebuilds a chat from the picks: history, each burst and each reply you sent.
 * `live` is the burst of the turn being played now (shown message by message), if any.
 */
export function replay(chat: AcChat, picks: AcPick[], current?: string | null) {
  const lines: Line[] = chat.history.map((m) => ({ ...m, history: true }));
  let mood = 0; let prev: AcOption | null = null;
  for (const p of picks) {
    lines.push(...burstFor(chat, p.turn, prev, mood).map((m) => ({ ...m, turn: p.turn })));
    const opt = chat.turns[p.turn]?.options[p.pick];
    if (!opt) break;
    lines.push({ from: 'me', text: opt.text, auto: p.auto, turn: p.turn });
    mood += opt.mood ?? 0; prev = opt;
  }
  const live = current ? burstFor(chat, current, prev, mood) : [];
  return { lines, live, mood };
}

export const finished = (day: string) => record(day).phase === 'done';
export const canSave = (day: string) => finished(day);

/** Writes every pick into the Autocomplete file itself (no new file unless the original is gone). */
export function saveAutocomplete(day: string, fileId: string | undefined): string | null {
  const r = record(day);
  if (!finished(day)) return null;
  const data: AcSave = { v: 1, day, picks: r.picks ?? [] };
  const fs = useFS.getState(); const nodes = fs.nodes;
  let file: FsNode | undefined = fileId ? nodes[fileId] : undefined;
  if (file && (inTrash(nodes, file.id) || parseTicket(file.content)?.day !== day)) file = undefined;
  if (!file) {
    const t = GAME_FILE_TYPES.autocomplete;
    const made = fs.createFile('finished', `${t.name}.${t.ext}`, ticketContent('autocomplete', day));
    if (!made.ok) return null;
    file = useFS.getState().nodes[made.ids![0]];
  }
  useFS.getState().writeFile(file.id, withSaveData(file.content ?? ticketContent('autocomplete', day), data));
  patch(day, { savedAt: Date.now() });
  return file.id;
}

/** The check belongs to the file that holds the save; otherwise the ring fills chat by chat. */
export function autocompleteBadge(file: FsNode, day: string, _nodes: Nodes): TicketBadge {
  const saved = readSaveData<AcSave>(file.content);
  if (saved?.day === day && saved.picks?.length === CHATS) return { kind: 'done' };
  const r = record(day);
  if (!r.begun) return { kind: 'none' };
  const done = r.phase === 'done' ? CHATS : (r.chat ?? 0);
  return { kind: 'progress', value: Math.min(1, done / CHATS) };
}
