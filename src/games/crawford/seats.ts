// The ten chairs, as facts. Everything a player can see for themselves in the dining room, and nothing else.
// Numbered round the table: 1 at the fireplace end, 2–5 along the glass, 6 at the door end, 7–10 along the wall.
import type { Want } from './data';

export interface Seat { n: number; faces: 'window' | 'bull' | 'along'; near: ('fire' | 'door' | 'vent')[]; head: boolean; opposite: number }
const S = (n: number, faces: Seat['faces'], near: Seat['near'], opposite: number, head = false): Seat => ({ n, faces, near, head, opposite });
export const SEATS: Seat[] = [
  S(1, 'along', ['fire'], 6, true),
  S(2, 'bull', ['fire'], 10), S(3, 'bull', [], 9), S(4, 'bull', [], 8), S(5, 'bull', ['door', 'vent'], 7),
  S(6, 'along', ['door'], 1, true),
  S(7, 'window', ['door'], 5), S(8, 'window', [], 4), S(9, 'window', [], 3), S(10, 'window', ['fire'], 2),
];
export const seat = (n: number) => SEATS[n - 1];
export const beside = (n: number): [number, number] => [n === 1 ? 10 : n - 1, n === 10 ? 1 : n + 1];

/** What a chair is like, in a few words. Facts, never advice. */
export function describe(n: number): string {
  const s = seat(n), bits = [s.head ? 'Head of the table' : '', s.faces === 'window' ? 'faces the window' : s.faces === 'bull' ? 'back to the window, faces the painting' : 'side-on to the window', s.near.includes('fire') ? 'near the fire' : '', s.near.includes('door') ? 'near the doors' : '', s.near.includes('vent') ? 'under the air vent' : ''].filter(Boolean).join(', ');
  return bits[0].toUpperCase() + bits.slice(1);
}

/** Who sits where so far: guest id → chair number. */
export type Seated = Record<string, number>;
/** Whether chair n gives a guest what they want, judged at the moment they sit down. */
export function pleases(w: Want, n: number, seated: Seated): boolean {
  if ('not' in w) return !pleases(w.not, n, seated);
  if ('any' in w) return true;
  const s = seat(n);
  if ('faces' in w) return s.faces === w.faces;
  if ('near' in w) return s.near.includes(w.near);
  if ('head' in w) return s.head;
  if ('beside' in w) return beside(n).includes(seated[w.beside]);
  if ('opposite' in w) return seated[w.opposite] === s.opposite;
  const taken = Object.values(seated); return beside(n).some((b) => !taken.includes(b));
}
