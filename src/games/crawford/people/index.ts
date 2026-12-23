// Who is at the Crawford tonight. Guests come from the day file, dressed as it says; the staff are always the same people; other diners are strangers, different every day.
// Everyone is made by the Character Engine (src/people). Nothing here is modelled by hand.
import { embody, mark, party, sift, style, type Person } from '../../../people';
import type { CrawfordPuzzle } from '../data';
import type { MakeBody, Who } from '../scene/cast';

const UNIFORM = 'black wool mandarin jacket, black turtleneck, slim black trousers, long ivory linen apron, black oxfords, no hat, no jewellery, no glasses, no bag, no tie';
/** The house staff. A name that isn't here still gets the uniform, and is always the same person. */
export const STAFF: Record<string, string> = {
  Julian: 'man, 30s, slim, light brown skin, side part, clean shaven, upright, hands behind back', Odessa: 'woman, late 40s, tall, dark brown skin, low bun, upright, hands clasped, glides', Marcel: 'man, late 50s, stout, fair skin, bald, black handlebar moustache, upright, hands clasped',
  'the house': 'woman, 20s, medium skin, black ponytail, brisk',
};
export const staff = (name: string): Person => style(`crawford-staff-${name}`, `${STAFF[name] ? `${STAFF[name]}, ` : ''}${UNIFORM}`);
/** Everybody for one night, worked out once. */
export function tonight(p: CrawfordPuzzle) {
  const guests = party(p.guests.map((g) => ({ id: `crawford-${g.id}-${g.last}`, words: sift(g.look ?? '').good }))), marks = guests.map(mark), night = `${p.party}-${p.guests.map((g) => g.id).join('')}`, others = party(['0', '1', '2', 'lift'].map((id) => ({ id: `${night}-${id}`, words: 'no cane' })), marks);
  const who = (w: Who): Person => (w.role === 'waiter' ? staff(w.id.startsWith('waiter:') ? w.id.slice(7) : 'the house') : w.role === 'guest' ? guests[p.guests.findIndex((g) => g.id === w.guest!.id)] : others[['0', '1', '2', 'lift'].indexOf(w.id.slice(6))]);
  return { guests, others, who };
}
export const makeBody = (p: CrawfordPuzzle): MakeBody => { const n = tonight(p); return (who, _world, place) => embody(n.who(who), place); };
