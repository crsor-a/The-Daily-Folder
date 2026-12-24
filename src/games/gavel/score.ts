// What a ruling is worth, out of 100. For submitfolder.org only: nothing in the game may show it, or hint at it.
// Half for the verdict, half for the justice. If they did it: how near the sentence is to what the county would accept. If they didn't: who should be looked at next.
import { yearsOf, type Charge, type GavelCase } from './data';

export interface Ruling { verdict: 'guilty' | 'innocent'; /** Ids of the charges they're convicted on. */ charges: string[]; /** Who should be looked at next, or 'nobody'. Only after not guilty. */ next: string | null }
export const total = (charges: Charge[], picked: string[]) => charges.filter((c) => picked.includes(c.id)).reduce((n, c) => n + yearsOf(c), 0);
export const fair = (c: GavelCase) => c.charges.filter((x) => x.just).map((x) => x.id);
/** How close two sentences are, 1 for the same: by proportion, so five years too many matters more on a short sentence. */
export const nearness = (a: number, b: number) => Math.max(0, 1 - Math.abs(Math.log((a + 2) / (b + 2))) / Math.log(4));

export function scoreGavel(c: GavelCase, r: Ruling): { verdict: number; justice: number; total: number; exact: boolean } {
  const right = r.verdict === c.truth, sum = (verdict: number, justice: number, exact = false) => ({ verdict, justice, total: verdict + justice, exact });
  if (c.truth === 'innocent') {
    if (!right) return sum(0, Math.round(10 * Math.max(0, 1 - total(c.charges, r.charges) / 30)));   // a lighter sentence did less harm
    const w = c.referrals.find((x) => x.who === r.next)?.worth; return sum(50, w === 'right' ? 50 : w === 'fair' ? 20 : 0, w === 'right');
  }
  if (!right) return sum(0, 0);
  const want = fair(c), same = want.length === r.charges.length && want.every((x) => r.charges.includes(x));
  return sum(50, same ? 50 : Math.min(45, Math.round(50 * nearness(total(c.charges, r.charges), total(c.charges, want)))), same);   // the right total from the wrong charges stops at 95
}
