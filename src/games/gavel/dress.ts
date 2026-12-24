// Everybody in a case, as people. The game, the check and the lineup page all ask here, so whoever you saw while writing is who walks in.
import type { Person } from '../../people/sculpt';
import { party, style } from '../../people/stylist';
import { sift } from '../../people/words';
import { regular } from './cast';
import type { GavelCase, GavelPerson } from './data';

/** People who belong to this case alone and can be seen: not the regulars, not the dead. */
export const own = (c: GavelCase): GavelPerson[] => c.people.filter((p) => !p.dead && !regular(p.id));
/** One of the regulars. The same person every day, whoever else is there. */
export const dressRegular = (id: string): Person => style(`gavel-${id}`, sift(regular(id)?.look ?? '').good, { set: 'court' });
/** Everybody alive in a case, by id. Nobody new can be mistaken for anybody else new. Whether one looks like a regular is for the check to say (tools/case/looks.ts), so the lineup page can show exactly these people. */
export function dress(c: GavelCase): Map<string, Person> {
  const mine = own(c), made = party(mine.map((p, i) => ({ id: seedOf(c) + i, words: sift(p.look ?? '').good })), { set: 'court' });
  return new Map([...c.people.filter((p) => !p.dead && regular(p.id)).map((p) => [p.id, dressRegular(p.id)] as const), ...mine.map((p, i) => [p.id, made[i]] as const)]);
}
/** What everybody's chance is rolled from. The lineup page takes the same word (?seed=), so it shows the same faces. */
export const seedOf = (c: GavelCase) => `gavel-${c.id}-`;
