// Whether what somebody typed counts. Fifteen seconds is no time for spelling, so this is kind: capitals, accents, punctuation, "the", plurals and one slip in a long word are all forgiven.
// What it never does is turn one thing into another: a slip that spells some other country, somebody else, or another everyday word is an answer, and it's wrong.
import type { Banner } from './data';
import { ELSEWHERE, PLACES, placeInfo } from './places/list';
import REAL from './real-words.json';

const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
/** The words of an answer, in one plain spelling. "The Seven Dwarfs!" → seven dwarfs */
export function plainWords(s: string): string[] {
  const w = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ı/g, 'i')
    .replace(/&/g, ' and ').replace(/['’‘`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).map((x) => (x === 'st' ? 'saint' : /^\d+$/.test(x) ? NUMBERS[Number(x)] ?? x : x));
  const bare = w.filter((x, i) => x !== 'the' && !(i === 0 && /^an?$/.test(x))); return bare.length ? bare : w;
}
/** The same, run together, so "ice cream", "ice-cream" and "icecream" are one thing. */
export const plain = (s: string) => plainWords(s).join('');

// ---------- one and many ----------
const ODD: Record<string, string> = { feet: 'foot', teeth: 'tooth', geese: 'goose', mice: 'mouse', lice: 'louse', men: 'man', women: 'woman', children: 'child', people: 'person', dice: 'die', oxen: 'ox', cacti: 'cactus', pence: 'penny' };
const singulars = (w: string): string[] => [w, ...(ODD[w] ? [ODD[w]] : []), ...(w.endsWith('ies') ? [`${w.slice(0, -3)}y`] : []), ...(w.endsWith('ves') ? [`${w.slice(0, -3)}f`, `${w.slice(0, -3)}fe`] : []), ...(w.endsWith('es') ? [w.slice(0, -2)] : []), ...(w.endsWith('s') && !w.endsWith('ss') ? [w.slice(0, -1)] : []), ...(/[a-z](men|women)$/.test(w) ? [`${w.slice(0, -2)}an`] : [])];
/** The same word, or one of it and many of it. */
export const sameWord = (a: string, b: string) => { if (a === b) return true; const x = singulars(a); return singulars(b).some((w) => x.includes(w)); };

// ---------- one slip ----------
/** One missing, extra, wrong or swapped letter. */
export function oneSlip(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
export const LONG = 5;
/** Names that are only a letter or so from somebody else's. Typing one of these is naming them. */
const NAMES = new Set(('achilles adonis ajax aladdin alice apollo ariel artemis athena atlas attila austen bach bacchus bambi banquo barnum bartok beethoven belle bizet blake boleyn borgia bronte brutus buddha byron caesar cain camus caravaggio carroll cassandra cassius castor cerberus chaplin chaucer chopin cicero circe cleopatra columbus copernicus cronos crusoe cupid curie cyclops dahl dali dante danton darwin david degas delilah demeter dickens dido dionysus doyle dracula echo edison einstein electra elgar eliot emma eros euclid europa faraday faust fermat freud frodo gaia galileo gandhi ganesh garbo gauguin genghis goethe goliath goya grendel gretel grieg grimm hades hamlet handel hansel haydn hector helen helios hera hercules hermes hermia hermione hestia hitchcock hobbes holbein holmes homer horace houdini hugo icarus iago ibsen isis isolde jacob janus jason jekyll joan jonah joseph joyce judas judith juliet juno jupiter kafka kahlo keats kepler kipling kubla lancelot lazarus lear leda lenin leonardo lincoln liszt loki lucifer luther macbeth magellan mahler manet marlowe mars marie marx matisse medea medusa mercury merlin midas milton minerva minos minotaur mona monet moses mozart munch napoleon narcissus nelson neptune nero newton nietzsche noah nobel oberon odin odysseus oedipus ophelia orion orpheus orwell osiris othello ovid pandora paris pascal pasteur penelope perseus persephone picasso pilate pinocchio pinter plato pluto pollock pollux polo portia poseidon potter priam prometheus proteus proust psyche puck puccini pygmalion pythagoras quixote rapunzel rembrandt remus renoir rodin romeo romulus rossini rousseau rubens samson satan saturn schubert schumann seurat shelley sherlock sisyphus socrates solomon solon spartacus strauss swift tarzan tchaikovsky tennyson tesla theseus thor thoreau titan titania titian tolkien tolstoy triton tristan troilus turner twain ulysses uranus venus verdi vermeer verne victoria virgil vivaldi voltaire vulcan wagner warhol watson watt wilde wells wolsey wright yeats zeus').split(' '));
/** Everyday words that are one slip from some other word: mouse, which is nearly moose. Made by tools/flyby/banners/make-words.mjs. */
const WORDS = new Set((REAL as string).split(' '));
const COUNTRIES = new Set([...PLACES.flatMap((p) => [p.name, ...p.also]), ...ELSEWHERE].map(plain));

/** What a slip mustn't spell: 'word' any other everyday word or known name, 'name' somebody else's name, 'place' another country. */
type Guard = 'word' | 'name' | 'place';
const another = (typed: string, g: Guard) => singulars(typed).some((t) => (g !== 'place' && NAMES.has(t)) || (g === 'word' && WORDS.has(t)));
/** A slip of the finger, and not something else. */
const slipped = (typed: string, meant: string, g: Guard) => meant.length >= LONG && !another(typed, g) && singulars(typed).some((t) => singulars(meant).some((m) => m.length >= LONG - 1 && oneSlip(t, m)));
function counts(typed: string[], answer: string[], g: Guard): boolean {
  const t = typed.join(''), a = answer.join(''); if (t === a) return true;
  const last = answer.length - 1; if (typed.length === answer.length && answer.every((w, i) => (i === last ? sameWord(typed[i], w) : typed[i] === w))) return true;
  if (sameWord(t, a)) return true;
  if (COUNTRIES.has(t)) return false;   // a real place, and not this one
  if (typed.length === answer.length) return answer.every((w, i) => typed[i] === w || (i === last && sameWord(typed[i], w)) || slipped(typed[i], w, g));
  return answer.some((w) => w.length >= LONG) && !another(t, g) && oneSlip(t, a);   // a space too many or too few, and a slip as well
}

/** What may be left off the front of somebody's name: "Midas" is King Midas. Never one that could be somebody else, as Lady Macbeth is. */
const TITLE = /^(king|queen|sir|captain|capt|saint|emperor|doctor|dr|professor)$/;
const untitled = (w: string[]) => (w.length > 1 && TITLE.test(w[0]) ? [w, w.slice(1)] : [w]);

/** Everything that counts for a banner. A country also answers to every name in places/list.ts. */
export function accepted(b: Banner): string[] { const p = b.place && placeInfo(b.place.code); return [...new Set([...b.answers, ...(p ? [p.name, ...p.also] : [])])]; }
export function matches(b: Banner, typed: string): boolean {
  const t = plainWords(typed); if (!t.length || t.join('').length > 60) return false;
  const ways = b.kind === 'sender' ? untitled(t) : [t];
  // Answers are written the way they'd be printed, so a capital means a name: "Moses" forgives "noses", and "moose" doesn't forgive "mouse"
  return accepted(b).some((a) => { const w = plainWords(a), g: Guard = b.kind === 'place' ? 'place' : /^\p{Lu}/u.test(a) ? 'name' : 'word'; return (b.kind === 'sender' ? untitled(w) : [w]).some((x) => ways.some((y) => counts(y, x, g))); });
}
