// What makes a day of Flyby playable and fair. faults: must be fixed. advice: worth a look. repeats: the same thing used on two days. All in plain sentences.
// A day file with any faults is refused, so nothing here needs a person to notice it.
import { accepted, oneSlip, plain, plainWords, sameWord } from './answers';
import { BANNERS, KIND_IDS, KINDS, LEVELS, LINE_MAX, LINES_MAX, TEAR, type Banner, type FlybyDay, type Level } from './data';
import { canDraw } from './places/have';
import { placeInfo } from './places/list';

/** at: which banner, as easy.0. */
export interface Fault { at: string; say: string }
export const ANSWER_MAX = 24, TYPE_MAX = 16;
/** What every banner's lettering can show. */
const LETTERS = /^[A-ZÀÂÇÉÈÊËÎÏÑÔÖÙÛÜ0-9 .,:;!?'’"“”&()\-–—…/$£€%#+*°▒]+$/;
const SMALL = new Set('the a an of and or in on to is for at by it its as be no not with from my your his her'.split(' '));
export const LEVEL_NAMES: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/** What a banner says, on one line. A place says what it shows. */
export const saying = (b: Banner) => (b.place ? `${b.place.as === 'flag' ? 'Flag' : 'Outline'} of ${placeInfo(b.place.code)?.name ?? b.place.code}` : (b.lines ?? []).join(' '));
const words = (b: Banner) => plainWords((b.lines ?? []).join(' ').replaceAll(TEAR, ' '));

function shape(b: Banner, at: string, bad: (at: string, say: string) => void): boolean {
  if (!b || typeof b !== 'object' || !KIND_IDS.includes(b.kind)) { bad(at, `Every banner needs a kind: ${KIND_IDS.join(', ')}.`); return false; }
  if (!Array.isArray(b.answers) || !b.answers.length || b.answers.some((a) => typeof a !== 'string' || !plain(a))) { bad(at, 'It needs at least one answer, in letters or numbers.'); return false; }
  if (b.kind === 'place') { if (!b.place || typeof b.place.code !== 'string' || !['flag', 'outline'].includes(b.place.as)) { bad(at, 'It needs a country, and whether to show its flag or its outline.'); return false; } if (b.lines) bad(at, 'A flag or an outline has no words on it.'); return true; }
  if (b.place) bad(at, `Only “${KINDS.place.name}” shows a country.`);
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.some((l) => typeof l !== 'string' || !l.trim())) { bad(at, 'It doesn’t say anything.'); return false; }
  return true;
}

export function faults(d: FlybyDay): Fault[] {
  const out: Fault[] = [], bad = (at: string, say: string) => { out.push({ at, say }); };
  if (!d || typeof d !== 'object' || d.v !== 1) return [{ at: '', say: 'This isn’t a day of Flyby ("v": 1).' }];
  const given = new Map<string, string>(), said = new Map<string, string>();
  for (const level of LEVELS) {
    const list = d[level], name = LEVEL_NAMES[level]; if (!Array.isArray(list)) { bad(level, `There’s no ${name} level.`); continue; }
    for (const k of KIND_IDS) { const n = list.filter((b) => b?.kind === k).length; if (n !== 1) bad(level, `${name} has ${n || 'no'} “${KINDS[k].name}” banner${n === 1 ? '' : 's'}. Every level has exactly one.`); }
    list.forEach((b, i) => {
      const at = `${level}.${i}`; if (!shape(b, at, bad)) return;
      const first = b.answers[0];
      if (b.kind === 'place') {
        const p = placeInfo(b.place!.code), as = b.place!.as; if (!p) { bad(at, `There’s no country with the code “${b.place!.code}”.`); return; }
        if (!p[as]) bad(at, `${p.name}’s ${as} can’t be used: ${as === 'outline' && p.flag === null && p.outline === null ? 'it hasn’t been checked' : p.why}.${p[as === 'flag' ? 'outline' : 'flag'] ? ` Its ${as === 'flag' ? 'outline' : 'flag'} can.` : ''}`);
        else if (!canDraw(b.place!)) bad(at, `${p.name}’s ${as} hasn’t been drawn yet. See “Adding a country” in docs/writing-a-flyby.md.`);
        if (plain(first) !== plain(p.name)) bad(at, `The first answer has to be the country’s own name, ${p.name}.`);
      } else {
        const lines = b.lines!, all = lines.join(' ');
        if (lines.length > LINES_MAX) bad(at, `It has ${lines.length} lines. ${LINES_MAX} is the most.`);
        for (const l of lines) { if (l.length > LINE_MAX) bad(at, `“${l}” is ${l.length} letters long. ${LINE_MAX} is the most on one line.`); if (l !== l.trim() || /\s\s/.test(l)) bad(at, `“${l}” has a space too many.`); if (!LETTERS.test(l)) bad(at, `“${l}” has something a banner can’t show: ${[...new Set([...l].filter((c) => !LETTERS.test(c)))].join(' ')}`); }
        const tears = all.split(TEAR).length - 1; if (b.kind === 'torn' ? tears !== 1 : tears > 0) bad(at, b.kind === 'torn' ? 'A torn banner has exactly one word missing.' : `Only “${KINDS.torn.name}” banners have a word missing.`); if (all.replaceAll(TEAR, '').includes('▒')) bad(at, 'A tear is always the same size: three blocks.');
        if (b.kind === 'common' && all.split(',').filter((x) => x.trim()).length !== 3) bad(at, 'It needs exactly three things, with commas between them.');
        // Given away: any word of any answer that's already up there
        const shown = words(b), leaks = new Set<string>(); for (const a of b.answers) { for (const w of plainWords(a)) if (w.length > 1 && !SMALL.has(w) && shown.some((s) => sameWord(s, w))) leaks.add(w); if (plain(a).length > 3 && shown.join('').includes(plain(a))) leaks.add(plain(a)); }
        if (leaks.size) bad(at, `The banner gives away “${[...leaks].join('”, “')}”, which is in the answer.`);
        const key = plain(all); if (said.has(key)) bad(at, `It says the same as another banner today.`); said.set(key, at);
      }
      const short = Math.min(...accepted(b).map((a) => a.length)); if (first.length > ANSWER_MAX) bad(at, `“${first}” is ${first.length} letters. ${ANSWER_MAX} is the most.`); if (short > TYPE_MAX) bad(at, `The shortest answer that counts, “${b.answers.find((a) => a.length === short) ?? first}”, is ${short} letters. Nobody can read, think and type that in fifteen seconds. Accept something of ${TYPE_MAX} or fewer.`);
      const seen = new Set<string>(); for (const a of b.answers) { const k = plain(a); if (seen.has(k)) bad(at, `“${a}” is in its answers twice.`); seen.add(k); }
      for (const a of b.answers) { const k = plain(a), had = given.get(k); if (had && had !== at) bad(at, `“${a}” is also an answer to another banner today.`); given.set(k, at); }
    });
  }
  return out;
}

/** Things a person should decide about. words: the real words a typing slip could turn into, so the writer can choose to accept one. */
export function advice(d: FlybyDay): Fault[] {
  const out: Fault[] = [], say = (at: string, s: string) => { out.push({ at, say: s }); };
  for (const level of LEVELS) d[level].forEach((b, i) => {
    const at = `${level}.${i}`, first = b.answers[0];
    if (b.kind === 'place') { const p = placeInfo(b.place!.code), l = p?.[b.place!.as]; if (l && l !== level) say(at, `${p!.name}’s ${b.place!.as} is marked ${l}, and this is under ${LEVEL_NAMES[level]}.`); return; }
    const shown = words(b);
    for (const w of plainWords(first)) if (w.length > 3 && !SMALL.has(w)) { const s = shown.find((x) => x.length > 3 && !sameWord(x, w) && (x.includes(w) || w.includes(x) || (w.length > 4 && x.slice(0, 5) === w.slice(0, 5)))); if (s) say(at, `“${s.toUpperCase()}” on the banner is very close to the answer, “${w}”.`); }
    if (b.kind === 'sender' && plainWords(first).length > 1 && b.answers.length === 1) say(at, `Only the whole of “${first}” counts. Is there a shorter name people would type?`);
    if (b.kind !== 'sender' && plainWords(first).length > 2) say(at, `“${first}” is a lot of words for “${KINDS[b.kind].ask}”`);
    if (b.kind === 'definition' && b.lines!.join(' ').length > 44) say(at, 'It’s long for a definition. The shorter it is, the better it lands.');
    if (first.length > 18) say(at, `“${first}” is a lot to type in what’s left of fifteen seconds.`);
  });
  return out;
}

/** Problems with a day, as plain sentences (empty when it's fine). */
export function validateFlyby(x: unknown): string[] {
  const d = x as FlybyDay, n = LEVELS.reduce((t, l) => t + (Array.isArray(d?.[l]) ? d[l].length : 0), 0), found = faults(d).map(({ at, say }) => { const [level, i] = at.split('.') as [Level, string?]; return i == null ? say : `${LEVEL_NAMES[level]}, ${d[level][Number(i)]?.lines?.join(' ') ?? `banner ${Number(i) + 1}`}: ${say}`; });
  return d?.v === 1 && n !== BANNERS ? [`A day has ${BANNERS} banners, not ${n}.`, ...found] : found;
}

/** Anything used on more than one day: a banner, an answer, or a country. Nothing in Flyby is ever used twice. */
export function repeats(days: { name: string; d: FlybyDay }[]): { name: string; at: string; say: string }[] {
  const out: { name: string; at: string; say: string }[] = [], said = new Map<string, string>(), given = new Map<string, string>();
  for (const { name, d } of days) for (const level of LEVELS) (d[level] ?? []).forEach((b, i) => {
    const at = `${level}.${i}`, s = plain(saying(b)), had = said.get(s); if (had) out.push({ name, at, say: `“${saying(b)}” was already used in ${had}.` }); else said.set(s, name);
    const a = b.answers[0], same = [...given].find(([k]) => sameWord(k, plain(a))); if (same && same[1] !== name && !had) out.push({ name, at, say: `The answer “${a}” was already used in ${same[1]}.` }); if (!same) given.set(plain(a), name);
  });
  return out;
}
