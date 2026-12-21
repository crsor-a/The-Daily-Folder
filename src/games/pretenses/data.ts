// Pretenses puzzle data, as it appears in a day file under `games.pretenses`.
// One word a day. Three guests know it and say something oblique about it in each of three rounds;
// the player answers with one of five lines, then names the word. The guests are the same every day.

export type GuestId = 'ines' | 'theo' | 'bo';
export const GUESTS: { id: GuestId; name: string; who: string }[] = [
  { id: 'ines', name: 'Ines', who: 'collects' },
  { id: 'theo', name: 'Theo', who: 'reviews' },
  { id: 'bo', name: 'Bo', who: 'came for the food' },
];
/** Every round has exactly one line worth each of these: perfect, very close, loose, barely, wrong word. */
export const LINE_SCORES = [100, 60, 30, 10, 0] as const;
export const ROUNDS = 3;
export const WORDS_MIN = 60;
export const WORDS_MAX = 150;
export const TEXT_MAX = 72;

export interface PretensesLine { text: string; score: number }
export interface PretensesRound { clues: Record<GuestId, string>; lines: PretensesLine[] }
export interface PretensesPuzzle {
  /** The word, singular and correctly spelled. */
  word: string;
  /** True synonyms: worth the same as the word. */
  same?: string[];
  rounds: PretensesRound[];
  /** About a hundred other words, closest first. The first is worth 70, the last 1. */
  words: string[];
}

/** One spelling for comparing words: no case, accents, spaces, hyphens or leading article. */
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/^(an?|the)\s+/, '').replace(/[^a-z0-9]/g, '');

/** Problems with a puzzle, as plain sentences (empty when it's fine). */
export function validatePretenses(p: unknown): string[] {
  const q = p as PretensesPuzzle;
  if (!q || typeof q.word !== 'string' || !plain(q.word)) return ['Pretenses needs a "word".'];
  const out: string[] = [];
  const answers = [q.word, ...(q.same ?? [])].map(plain);
  if (!Array.isArray(q.rounds) || q.rounds.length !== ROUNDS) return [`Pretenses needs exactly ${ROUNDS} rounds.`];
  const said = new Set<string>();
  const text = (t: unknown, where: string) => {
    if (typeof t !== 'string' || !t.trim()) { out.push(`${where} is empty.`); return; }
    if (t.length > TEXT_MAX) out.push(`${where} is too long (${t.length} characters, at most ${TEXT_MAX}).`);
    if (said.has(plain(t))) out.push(`${where} repeats something already said.`);
    said.add(plain(t));
    const words = t.split(/[^\p{L}\p{N}'’-]+/u).map(plain);
    if (answers.some((a) => words.some((w) => w === a || w === `${a}s` || w === `${a}es`))) out.push(`${where} says the word.`);
  };
  q.rounds.forEach((r, i) => {
    const at = `Round ${i + 1}`;
    for (const g of GUESTS) text(r?.clues?.[g.id], `${at}, ${g.name}’s clue`);
    if (!Array.isArray(r?.lines) || r.lines.length !== LINE_SCORES.length) { out.push(`${at} needs exactly ${LINE_SCORES.length} lines.`); return; }
    r.lines.forEach((l, k) => text(l?.text, `${at}, line ${k + 1}`));
    if ([...r.lines.map((l) => l.score)].sort((a, b) => b - a).join() !== LINE_SCORES.join()) out.push(`${at} needs one line worth each of ${LINE_SCORES.join(', ')}.`);
  });
  if (!Array.isArray(q.words) || q.words.length < WORDS_MIN || q.words.length > WORDS_MAX) out.push(`Pretenses needs ${WORDS_MIN} to ${WORDS_MAX} other words (found ${q.words?.length ?? 0}).`);
  const seen = new Set(answers);
  if (seen.size !== answers.length) out.push('The word and its synonyms repeat.');
  for (const w of q.words ?? []) { const k = plain(String(w)); if (!k) out.push('The word list has an empty entry.'); else if (seen.has(k)) out.push(`“${w}” is in the word list twice.`); seen.add(k); }
  return out;
}
