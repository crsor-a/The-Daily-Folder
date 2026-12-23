// Crawford's night, as it appears in a day file under `games.crawford`.
// Ten guests arrive one at a time. Each says one wish about where to sit; every wish is a rule about chairs.
// Whether a night is any good (never perfect, never hopeless) is measured in check.ts.
import { SEATS } from './seats';

/** What a guest wants. One rule each, or its opposite with `not`. */
export type Want =
  | { faces: 'window' | 'bull' } | { near: 'fire' | 'door' | 'vent' } | { head: true } | { empty: 'beside' }
  | { beside: string } | { opposite: string } | { any: true } | { not: Want };
export interface GuestLines {
  /** Said on reaching the desk. */
  greeting: string;
  /** Said when you ask their name. It has to contain the name you must find. */
  name: string;
  /** Said if you pick the wrong name. Optional. */
  wrong?: string;
  /** Said last, about the chair. The only line that matters. */
  wish: string;
  /** Said on the way in, wherever you put them. */
  parting: string;
}
export interface CrawfordGuest { id: string; first: string; last: string; says: GuestLines; wants: Want; /** What they look like, wear and walk like, in plain words with commas between them (docs/character-engine.md). Whatever isn't said is made up. */ look?: string }
export interface CrawfordGroup { name: string; size: number; state: 'seated' | 'expected' | 'late' }
export interface CrawfordPuzzle { party: string; notes: string[]; groups: CrawfordGroup[]; guests: CrawfordGuest[]; /** Tonight's waiters' first names. */ waiters: string[] }

export const GUESTS = SEATS.length;
export const LINE_MAX = 150;
export const fullName = (g: CrawfordGuest) => `${g.first} ${g.last}`;
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** The guest a wish is about, if it's about one. */
export function about(w: Want): string | null { return 'not' in w ? about(w.not) : 'beside' in w ? w.beside : 'opposite' in w ? w.opposite : null; }

const one = (w: unknown, depth = 0): string | null => {
  if (!w || typeof w !== 'object' || Object.keys(w).length !== 1) return 'needs exactly one rule';
  const [k, v] = Object.entries(w)[0];
  if (k === 'not') return depth ? 'has “not” inside “not”' : one(v, 1);
  if (k === 'faces') return v === 'window' || v === 'bull' ? null : 'can only face “window” or “bull”';
  if (k === 'near') return v === 'fire' || v === 'door' || v === 'vent' ? null : 'can only be near “fire”, “door” or “vent”';
  if (k === 'empty') return depth ? 'can’t ask for no empty chair' : v === 'beside' ? null : 'can only want “beside” empty';
  if (k === 'beside' || k === 'opposite') return typeof v === 'string' && v ? null : 'needs another guest’s id';
  if (k === 'head') return v === true ? null : 'needs head: true';
  if (k === 'any') return depth ? 'can’t ask for “not any”' : v === true ? null : 'needs any: true';
  return `has a rule we don’t know (“${k}”)`;
};

/** Problems with a night, as plain sentences (empty when it's fine). */
export function validateCrawford(p: unknown): string[] {
  const q = p as CrawfordPuzzle, out: string[] = [];
  if (!q || typeof q.party !== 'string' || !q.party.trim()) return ['Crawford needs a "party" name.'];
  if (!Array.isArray(q.guests) || q.guests.length !== GUESTS) return [`Crawford needs exactly ${GUESTS} guests (found ${q.guests?.length ?? 0}).`];
  const line = (t: unknown, where: string) => { if (typeof t !== 'string' || !t.trim()) out.push(`${where} is empty.`); else if (t.length > LINE_MAX) out.push(`${where} is too long (${t.length} characters, at most ${LINE_MAX}).`); };
  const ids: string[] = [], firsts = new Set<string>(), lasts = new Set<string>(), said = new Set<string>();
  q.guests.forEach((g, i) => {
    const at = g?.first ? g.first : `Guest ${i + 1}`;
    if (!g?.id || !/^[a-z][a-z0-9-]*$/.test(g.id)) out.push(`${at} needs an id in small letters.`); else if (ids.includes(g.id)) out.push(`Two guests share the id “${g.id}”.`);
    for (const [k, seen, what] of [[g?.first, firsts, 'first'], [g?.last, lasts, 'last']] as const) { if (typeof k !== 'string' || !k.trim()) out.push(`${at} needs a ${what} name.`); else if (seen.has(plain(k))) out.push(`Two guests share the ${what} name “${k}”.`); else seen.add(plain(k)); }
    for (const k of ['greeting', 'name', 'wish', 'parting'] as const) { line(g?.says?.[k], `${at}’s ${k} line`); const t = g?.says?.[k]; if (typeof t === 'string') { if (said.has(plain(t))) out.push(`${at}’s ${k} line repeats something already said.`); said.add(plain(t)); } }
    if (g?.says?.wrong !== undefined) line(g.says.wrong, `${at}’s wrong-name line`);
    if (typeof g?.says?.name === 'string' && !(plain(g.says.name).includes(plain(g.first ?? '')) && plain(g.says.name).includes(plain(g.last ?? '')))) out.push(`${at}’s name line has to say their first and last name.`);
    if (g?.look !== undefined && typeof g.look !== 'string') out.push(`${at}’s look has to be a plain sentence.`);
    const bad = one(g?.wants); if (bad) out.push(`${at}’s wish ${bad}.`);
    else { const who = about(g.wants); if (who && !ids.includes(who)) out.push(`${at}’s wish names “${who}”, who isn’t seated by then.`); else if (who) { const f = q.guests.find((x) => x.id === who)!; if (typeof g.says?.wish === 'string' && !plain(g.says.wish).includes(plain(f.first)) && !plain(g.says.wish).includes(plain(f.last))) out.push(`${at}’s wish is about ${f.first}, but the line never says so.`); } }
    if (g?.id) ids.push(g.id);
  });
  if (!Array.isArray(q.notes) || !q.notes.length || q.notes.length > 4) out.push('Crawford needs 1 to 4 booking notes.'); else q.notes.forEach((n, i) => line(n, `Note ${i + 1}`));
  if (!Array.isArray(q.groups) || q.groups.length > 6) out.push('Crawford needs a list of up to 6 other groups.'); else q.groups.forEach((g) => { if (!g?.name || !(g.size > 0) || !['seated', 'expected', 'late'].includes(g.state)) out.push('Every group needs a name, a size and a state (seated, expected or late).'); });
  if (!Array.isArray(q.waiters) || !q.waiters.length || q.waiters.some((w) => typeof w !== 'string' || !w.trim())) out.push('Crawford needs at least one waiter’s name.');
  return out;
}
