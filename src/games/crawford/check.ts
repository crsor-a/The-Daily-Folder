// Is tonight fair? Tries every way of seating ten people and measures what a careful player gets against a guesser.
// Slower than the plain validator, so it runs in the tests and while writing a night, never in front of a player.
import type { CrawfordPuzzle, Want } from './data';
import { pleases, SEATS, type Seated } from './seats';
import { seeded } from '../tickets';
import { sift } from '../../people/words';

export interface Fairness { /** The most guests anyone could please. */ best: number; /** Average for someone thinking ahead a little. */ careful: number; /** Average for someone clicking anything. */ guessing: number; /** One seating that reaches the best, in arrival order. */ seating: number[] }
export const LIMITS = { best: 7, lead: 2 };

const NS = SEATS.map((s) => s.n);
function best(p: CrawfordPuzzle): { best: number; seating: number[] } {
  const G = p.guests, n = G.length, seated: Seated = {}, used = new Set<number>(), line: number[] = []; let top = -1, found: number[] = [];
  const go = (i: number, score: number) => {
    if (score + n - i <= top) return;
    if (i === n) { top = score; found = [...line]; return; }
    const free = NS.filter((s) => !used.has(s)).map((s) => ({ s, ok: pleases(G[i].wants, s, seated) })).sort((a, b) => Number(b.ok) - Number(a.ok));
    for (const { s, ok } of free) { used.add(s); seated[G[i].id] = s; line.push(s); go(i + 1, score + Number(ok)); line.pop(); used.delete(s); delete seated[G[i].id]; if (top === n) return; }
  };
  go(0, 0); return { best: top, seating: found };
}
/** How many kinds of wish a chair could satisfy: what a sensible person would save it for. */
const KINDS: Want[] = [{ faces: 'window' }, { faces: 'window' }, { near: 'fire' }, { near: 'fire' }, { head: true }, { head: true }, { faces: 'bull' }, { not: { near: 'door' } }, { not: { near: 'vent' } }, { not: { faces: 'window' } }];
const worth = NS.map((s) => KINDS.filter((k) => pleases(k, s, {})).length);
function play(p: CrawfordPuzzle, rnd: () => number, careful: boolean): number {
  const seated: Seated = {}, free = [...NS]; let score = 0;
  for (const g of p.guests) {
    let pool = free; if (careful) { const good = free.filter((s) => pleases(g.wants, s, seated)); pool = good.length ? good : free; const least = Math.min(...pool.map((s) => worth[s - 1])); pool = pool.filter((s) => worth[s - 1] === least); }
    const s = pool[Math.floor(rnd() * pool.length)]; if (pleases(g.wants, s, seated)) score++; seated[g.id] = s; free.splice(free.indexOf(s), 1);
  }
  return score;
}
export function fairness(p: CrawfordPuzzle, games = 3000): Fairness {
  const rnd = seeded(`crawford:check:${p.party}`), mean = (c: boolean) => { let t = 0; for (let i = 0; i < games; i++) t += play(p, rnd, c); return t / games; };
  return { ...best(p), careful: mean(true), guessing: mean(false) };
}
/** Problems a night has as a puzzle, as plain sentences (empty when it's fair). */
export function checkCrawford(p: CrawfordPuzzle): string[] {
  const f = fairness(p), out: string[] = [], n = p.guests.length, seen: Seated = {};
  p.guests.forEach((g) => { const any = 'beside' in g.wants || 'opposite' in g.wants || NS.some((s) => pleases(g.wants, s, seen)); if (!any) out.push(`No chair could ever please ${g.first}.`); });
  for (const g of p.guests) for (const b of sift(g.look ?? '').bad) out.push(`${g.first}’s look: ${b}.`);
  if (f.best >= n) out.push(`Everyone can be pleased at once (${f.seating.join(', ')}). A perfect night has to be impossible.`);
  if (f.best < LIMITS.best) out.push(`At most ${f.best} guests can be pleased, which only feels unfair. It should be at least ${LIMITS.best}.`);
  if (f.careful - f.guessing < LIMITS.lead) out.push(`Thinking barely helps: careful play pleases ${f.careful.toFixed(1)} on average, guessing ${f.guessing.toFixed(1)}. The gap should be at least ${LIMITS.lead}.`);
  return out;
}
