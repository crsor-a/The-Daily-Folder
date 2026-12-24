// What people look like: does the wardrobe know every word, and could two of them be mixed up? And what the lineup page needs to show them.
import type { Fault } from '../../src/games/gavel/check';
import { regular } from '../../src/games/gavel/cast';
import type { GavelCase, GavelPerson } from '../../src/games/gavel/data';
import { dress, own, seedOf } from '../../src/games/gavel/dress';
import { alike, ALIKE, mark } from '../../src/people/stylist';
import { read, sift, vocabulary } from '../../src/people/words';
import { nearest } from './parse';

const ask = (p: GavelPerson) => read(sift(p.look ?? '').good);
const meant = (word?: string) => { const n = word && nearest(word, vocabulary().map((v) => v.word)); return n ? ` Did you mean “${n}”?` : ''; };

/** What has to be fixed about how people look, and what's worth knowing. */
export function looks(c: GavelCase): { faults: Fault[]; advice: Fault[] } {
  const out = { faults: [] as Fault[], advice: [] as Fault[] };
  for (const p of own(c)) {
    const at = `people.${p.id}`; for (const b of sift(p.look ?? '').bad) out.faults.push({ at, say: `What ${p.name} looks like: ${b.replace(/"([^"]*)"/g, '“$1”').replace(/I don't/g, 'I don’t').replace(/doesn't/g, 'doesn’t').replace(/\.$/, '')}.${/^I don't know what/.test(b) ? ' Put it right beside the thing it describes, with no comma between: “oversized grey suit”.' : meant(b.match(/word "([^"]+)"/)?.[1])} The words it knows are in docs/character-engine.md.` });
    const a = ask(p); if (a.shape.frame === undefined) out.faults.push({ at, say: `Say whether ${p.name} is a woman, a man or androgynous, first thing after the |. Otherwise it’s left to chance, and the words may not match who walks in.` }); else if (!p.look || p.look.split(',').length < 4) out.advice.push({ at, say: `Little is said about how ${p.name} looks, so chance will do the rest. Four to eight things make somebody people remember.` });
    if (/\bblack tie\b/.test(p.look ?? '')) out.advice.push({ at, say: `“Black tie” puts ${p.name} in a dinner suit and a bow tie. For an ordinary tie, write “black silk tie”.` });
    if (p.age && a.shape.age && Math.abs(a.shape.age - p.age) > 6) out.advice.push({ at, say: `${p.name} is ${p.age}, but looks ${Math.round(a.shape.age)}. The age only needs saying once, before the |.` });
  }
  const made = [...dress(c)].map(([id, p]) => ({ id, m: mark(p) })); made.forEach((a, i) => made.slice(0, i).forEach((b) => { if (regular(a.id) && regular(b.id)) return; const k = alike(a.m, b.m); if (k > ALIKE) { const [one, two] = regular(a.id) ? [b.id, a.id] : [a.id, b.id], name = (id: string) => c.people.find((p) => p.id === id)!.name; out.faults.push({ at: `people.${one}`, say: `${name(one)} could be mistaken for ${name(two)}. Change ${name(one)}’s height, build, hair or coat, in that order.` }); } }));
  return out;
}

/** The lineup page's address with everybody in it. The case's own people come first, exactly as the game makes them. */
export function lineup(c: GavelCase): string {
  const all = [...own(c), ...c.people.filter((p) => !p.dead && regular(p.id))]; return `/people.html?set=court&seed=${encodeURIComponent(seedOf(c))}&n=${all.length}&w=${encodeURIComponent(all.map((p) => sift(p.look ?? '').good || 'woman').join('|')).replace(/%20/g, '+').replace(/%2C/g, ',')}`;
}
