// Pretenses: progress, saving, and how an answer is worth points. No UI here, and nothing that
// knows which OS is running. Scores are never shown in the game; the submission stage uses them.
import { useFS, inTrash, GAME_FILE_TYPES, type FsNode, type Nodes } from '../../core/fs';
import { useGameState, gameRecord } from '../state';
import { seeded, ticketContent, parseTicket, readSaveData, withSaveData } from '../tickets';
import type { TicketBadge } from '../types';
import { ROUNDS, plain, type PretensesPuzzle, type PretensesRound } from './data';

export interface PretensesRecord {
  begun?: boolean;
  /** The line said in each round, as its place in the day file. Its length is the round being played. */
  picks?: number[];
  /** The card held but not said yet. */
  choice?: number | null;
  /** What's typed on the plaque but not engraved yet. */
  draft?: string;
  /** The engraved answer. There's no changing it. */
  guess?: string;
  savedAt?: number;
  /** The file holding the save, in case it isn't the one the window was opened from. */
  file?: string;
}
export interface PretensesSave { v: 1; day: string; picks: number[]; guess: string }

export const GUESS_MAX = 24;
export const record = (day: string) => gameRecord<PretensesRecord>('pretenses', day);
const patch = (day: string, p: Partial<PretensesRecord>) => useGameState.getState().patch('pretenses', day, p as Record<string, unknown>);

export const begin = (day: string) => { if (!record(day).begun) patch(day, { begun: true, picks: [], choice: null }); };
export const hold = (day: string, choice: number | null) => patch(day, { choice });
/** Says the held line. It can't be taken back. */
export function say(day: string) {
  const r = record(day); const picks = r.picks ?? [];
  if (r.choice == null || picks.length >= ROUNDS) return;
  patch(day, { picks: [...picks, r.choice], choice: null });
}
export const draft = (day: string, text: string) => { if (!record(day).guess) patch(day, { draft: text.slice(0, GUESS_MAX) }); };
/** Engraves the answer. It can't be changed. */
export function engrave(day: string) {
  const r = record(day); const g = (r.draft ?? '').trim().replace(/\s+/g, ' ');
  if (r.guess || (r.picks?.length ?? 0) < ROUNDS || !plain(g)) return;
  patch(day, { guess: g });
}
export const finished = (day: string) => !!record(day).guess;
export const canSave = (day: string) => finished(day);

/** The order the five cards lie in. The same for everyone on a day, and no hint to what they're worth. */
export function cardOrder(day: string, round: number, r: PretensesRound): number[] {
  const order = r.lines.map((_, i) => i); const rnd = seeded(`pretenses:${day}:${round}`);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}

// ---------- what an answer is worth ----------
const singulars = (w: string) => [w, ...(w.endsWith('ies') ? [`${w.slice(0, -3)}y`] : []), ...(w.endsWith('ves') ? [`${w.slice(0, -3)}f`, `${w.slice(0, -3)}fe`] : []), ...(w.endsWith('es') ? [w.slice(0, -2)] : []), ...(w.endsWith('s') && !w.endsWith('ss') ? [w.slice(0, -1)] : [])];
/** One missing, extra, wrong or swapped letter. */
function oneSlip(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
/** Which word a typed answer counts as: exactly, then as a plural, then with one slip in a word of five letters or more. */
export function scoreWord(p: PretensesPuzzle, typed: string): { word: string | null; score: number } {
  const g = plain(typed); if (!g) return { word: null, score: 0 };
  const n = p.words.length;
  const all = [...[p.word, ...(p.same ?? [])].map((word) => ({ word, score: 100 })), ...p.words.map((word, i) => ({ word, score: n > 1 ? Math.round(70 - (69 * i) / (n - 1)) : 70 }))].map((x) => ({ ...x, key: plain(x.word) }));
  const forms = singulars(g);
  const hit = all.find((x) => x.key === g) ?? all.find((x) => forms.includes(x.key)) ?? (g.length >= 5 ? all.find((x) => x.key.length >= 5 && forms.some((f) => oneSlip(f, x.key))) : undefined);
  return hit ? { word: hit.word, score: hit.score } : { word: null, score: 0 };
}
/** Half for the three lines (averaged), half for the word. */
export function scorePretenses(p: PretensesPuzzle, picks: number[], guess: string) {
  const lines = p.rounds.map((r, i) => r.lines[picks[i]]?.score ?? 0);
  const word = scoreWord(p, guess);
  return { lines, word, total: Math.round((lines.reduce((a, b) => a + b, 0) / ROUNDS + word.score) / 2) };
}

// ---------- the file ----------
/** Writes the three lines and the answer into the Pretenses file itself (no new file unless the original is gone). */
export function savePretenses(day: string, fileId: string | undefined): string | null {
  const r = record(day); if (!r.guess) return null;
  const data: PretensesSave = { v: 1, day, picks: r.picks ?? [], guess: r.guess };
  const { nodes } = useFS.getState();
  const usable = (id?: string) => { const f = id ? nodes[id] : undefined; return f && !inTrash(nodes, f.id) && parseTicket(f.content)?.day === day ? f : undefined; };
  let file: FsNode | undefined = usable(fileId) ?? usable(r.file);
  if (!file) {
    const t = GAME_FILE_TYPES.pretenses;
    const made = useFS.getState().createFile('finished', `${t.name}.${t.ext}`, ticketContent('pretenses', day));
    if (!made.ok) return null;
    file = useFS.getState().nodes[made.ids![0]];
  }
  useFS.getState().writeFile(file.id, withSaveData(file.content ?? ticketContent('pretenses', day), data));
  patch(day, { savedAt: Date.now(), file: file.id });
  return file.id;
}
/** Four steps: three rounds and the plaque. The check belongs to the file that holds the save. */
export function pretensesBadge(file: FsNode, day: string, _nodes: Nodes): TicketBadge {
  const saved = readSaveData<PretensesSave>(file.content);
  if (saved?.day === day && saved.guess) return { kind: 'done' };
  const r = record(day); if (!r.begun) return { kind: 'none' };
  return { kind: 'progress', value: ((r.picks?.length ?? 0) + (r.guess ? 1 : 0)) / (ROUNDS + 1) };
}
