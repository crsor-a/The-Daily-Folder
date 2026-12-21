// Chesser puzzle data, as it appears in a day file under `games.chesser`.
// Five positions; each has one best move (UCI, like "e4f2" or "e7e8q"), never shown to the player.
import { Chess, validateFen } from 'chess.js';

export interface ChesserBoard { fen: string; best: string }
export interface ChesserPuzzle { boards: ChesserBoard[] }

export const BOARDS = 5;

/** Problems with a puzzle, as plain sentences (empty when it's fine). */
export function validateChesser(p: unknown): string[] {
  const q = p as ChesserPuzzle;
  if (!q || !Array.isArray(q.boards)) return ['Chesser needs a "boards" list.'];
  const out: string[] = [];
  if (q.boards.length !== BOARDS) out.push(`Chesser needs exactly ${BOARDS} boards (found ${q.boards.length}).`);
  q.boards.forEach((b, i) => {
    const v = validateFen(b?.fen ?? '');
    if (!v.ok) { out.push(`Board ${i + 1}: the position isn’t valid (${v.error}).`); return; }
    const c = new Chess(b.fen);
    if (c.isGameOver()) { out.push(`Board ${i + 1}: the game is already over in this position.`); return; }
    const legal = c.moves({ verbose: true }).some((m) => m.lan === b.best);
    if (!legal) out.push(`Board ${i + 1}: the best move “${b.best}” isn’t a legal move.`);
  });
  return out;
}
