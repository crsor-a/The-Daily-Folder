// All the cases together. One case can't lean; twenty can. Counts who is guilty, so nobody learns the wrong lesson from playing every day.
import { regular } from '../../src/games/gavel/cast';
import { JUDGE, person, type GavelCase } from '../../src/games/gavel/data';
import { sift, read } from '../../src/people/words';

export const LEAN = { /** From this many cases on, the share of guilty is held to. */ from: 8, share: [0.45, 0.75], /** This many alike with the same answer is a pattern. */ group: 4 } as const;
export interface Accused { id: string; name: string; truth: GavelCase['truth']; age?: number; who: string; skin: string; job: string; next: string }
export function accused(c: GavelCase): Accused {
  const p = c.people.find((x) => x.role === 'defendant'), look = p?.look ?? '', f = read(sift(look).good).shape.frame, right = c.referrals.find((r) => r.worth === 'right')?.who ?? ''; return { id: c.id, name: p?.name ?? '?', truth: c.truth, age: p?.age, who: f === undefined ? '?' : f < 0.4 ? 'woman' : f > 0.6 ? 'man' : 'androgynous', skin: look.split(',').map((v) => v.trim()).find((v) => /\bskin$/.test(v))?.replace(/ skin$/, '') ?? '?', job: p?.job ?? '', next: right === 'nobody' ? 'nobody' : person(c, right)?.name ?? '?' };
}
const band = (a?: number) => (a === undefined ? 'age unknown' : a < 35 ? 'under 35' : a < 55 ? '35 to 54' : '55 and over');
export interface Lean { rows: Accused[]; groups: { what: string; guilty: number; innocent: number }[]; regulars: { name: string; cases: string[] }[]; faults: string[]; advice: string[] }
export function across(cases: GavelCase[]): Lean {
  const rows = cases.map(accused), n = rows.length, guilty = rows.filter((r) => r.truth === 'guilty').length, faults: string[] = [], advice: string[] = [], keys = new Map<string, { guilty: number; innocent: number }>();
  for (const r of rows) for (const k of [r.who, band(r.age), `${r.skin} skin`]) { const g = keys.get(k) ?? { guilty: 0, innocent: 0 }; g[r.truth === 'guilty' ? 'guilty' : 'innocent']++; keys.set(k, g); } const groups = [...keys].map(([what, g]) => ({ what, ...g }));
  if (n >= LEAN.from) { const s = guilty / n; if (s < LEAN.share[0] || s > LEAN.share[1]) faults.push(`${guilty} of ${n} defendants are guilty (${Math.round(s * 100)}%). Keep it between ${LEAN.share[0] * 100}% and ${LEAN.share[1] * 100}%, or a player can win by always giving the same answer. Make the next few ${s > LEAN.share[1] ? 'innocent' : 'guilty'}.`); }
  for (const g of groups) if (g.guilty + g.innocent >= LEAN.group && !(g.guilty && g.innocent) && !/unknown|\?/.test(g.what)) advice.push(`All ${g.guilty + g.innocent} defendants who are “${g.what}” are ${g.guilty ? 'guilty' : 'innocent'}. Guilt never follows a type, so make the next one ${g.guilty ? 'innocent' : 'guilty'}.`);
  const seen = new Map<string, string>(); for (const c of cases) for (const p of c.people) if (!regular(p.id)) { const k = p.name.toLowerCase(), old = seen.get(k); if (old && old !== c.id) faults.push(`${p.name} is in both ${old} and ${c.id}. Only the regulars ever come back.`); seen.set(k, c.id); const last = `*${k.split(' ').pop()}`, was = seen.get(last); if (was && was !== c.id && !old) advice.push(`Somebody called ${p.name.split(' ').pop()} is in both ${was} and ${c.id}. Players will look for a link.`); seen.set(last, c.id); }
  const by = new Map<string, string[]>(); for (const c of cases) for (const p of c.people) if (regular(p.id) && p.id !== JUDGE) by.set(p.name, [...(by.get(p.name) ?? []), c.id]); return { rows, groups, regulars: [...by].map(([name, v]) => ({ name, cases: v })).sort((a, b) => b.cases.length - a.cases.length), faults, advice };
}
