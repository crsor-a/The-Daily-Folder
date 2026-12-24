// Writes two things: a new case to fill in, and a finished case into a day's file.
import { REGULARS, type Regular } from '../../src/games/gavel/cast';
import type { GavelCase, Role } from '../../src/games/gavel/data';
import { slug } from './parse';

/** The file a case with this title goes in: the defendant's surname. */
export const idFor = (title: string) => slug(title.replace(/^.*\bv(s|ersus)?\.?\s+/i, '').trim().split(/\s+/).pop() ?? '');

/** A whole case with blanks (___) where the words go. seen: how many cases each regular is already in, so the ones who've been away longest come back first. */
export function blank(title: string, truth: GavelCase['truth'] = 'guilty', seen: Record<string, number> = {}): string {
  const name = title.replace(/^.*\bv(s|ersus)?\.?\s+/i, '').trim(), id = idFor(title), me = slug(name.split(/\s+/)[0]) || 'accused', ME = me.toUpperCase(), rested = (role: Role, among?: string[]) => REGULARS.filter((r) => (among ? among.includes(r.id) : r.role === role)).sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0));
  const [one, two] = rested('investigator'), state = rested('state')[0], defence = rested('defence')[0], [in1, in2] = rested('official', ['teddy', 'lovelace', 'mags']), U = (r: Regular) => r.id.toUpperCase(), ask = (who: string, n: number) => Array.from({ length: n }, () => `JUDGE: ___\n${who}: ___`).join('\n'), chat = (by: Regular, who: string, n: number) => Array.from({ length: n }, () => `${U(by)}: ___\n${who}: ___`).join('\n');
  const guilty = truth === 'guilty';
  return `# The Continental States v. ${name}
place: ___
truth: ${truth}

// Replace every ___ with words. Lines starting with // are notes to you: the game never sees them, so delete them as you go.
// Write the end first ("What happened"), then the facts, then everything else. The guide: docs/writing-a-case.md
// To see what's missing at any moment: npm run case check ${id}
// The names in small letters (${me}, victim, witness1 …) are only labels. Change them everywhere at once if you like.

## Summary
// One page, read before the clock starts. At most 170 words. Who, what, where, when, and what each side says. Nothing here may lean.

___

___

___

## People
// label, part: Name, age, who they are | what they look like
// Say woman, man or androgynous first, then four to eight things with commas between them (docs/character-engine.md).

${me}, defendant: ${name}, 40, ___ | ___, ___
victim, victim, dead: ___, 50, ___
family, family: ___, 50, ___ | ___, ___
witness1, witness: ___, 40, ___ | ___, ___
witness2, witness: ___, 30, ___ | ___, ___
witness3, witness, for the defence: ___, 60, ___ | ___, ___
// The regulars need only their name. These have been away longest.
${one.id}
${two.id}
${state.id}
${defence.id}
${in1.id}
${in2.id}

## Facts
// Three to five things a careful judge must work out. Never shown. Give each a short name, and rename these four.
// Put [name] on the heading of every part that gives a fact away. Each needs at least two places.

first: ___
second: ___
third: ___
fourth: ___

## Scene
// Always true. Two or three pages, about 80 words each.

### ___ [first]
___

### ___
___

### ___
___

## Evidence
// Four or five things, described in words by an investigator. About 80 words each. Accurate about the thing, but it may lean.

### item1: ___, by ${one.id} [second]
___

### item2: ___, by ${two.id}
___

### item3: ___, by ${one.id} [third]
___

### item4: ___, by ${two.id}
___

### item5: ___, by ${one.id}
___

// The interviews in the folder. Eight to twelve lines each. The judge wasn't there.

## Witness: witness1, asked by ${one.id}
${chat(one, 'WITNESS1', 5)}

## Witness: witness2, asked by ${two.id} [first]
${chat(two, 'WITNESS2', 5)}

## Witness: witness3, asked by ${one.id}
${chat(one, 'WITNESS3', 5)}

## Defendant, asked by ${two.id} [second]
${chat(two, ME, 6)}

## Victim: family, asked by ${one.id}
${chat(one, 'FAMILY', 5)}

// Two or three reports, at least one each way. About 150 words each. Everybody has their reasons.

## Report: ${two.id}, guilty
___

___

## Report: ${one.id}, innocent
___

___

// One appeal from each side. About 100 words each.

## Appeal: ${state.id}
___

## Appeal: ${defence.id} [fourth]
___

// One to three interruptions, between 4:30 and 1:05 left, at least 40 seconds apart. Four to eight lines.

## Interruption 3:30: ${in1.id} [third]
${U(in1)}: ___
JUDGE: ___
${U(in1)}: ___
JUDGE: ___
${U(in1)}: ___
leaves: ___
> ___

## Interruption 1:45: ${in2.id}
${U(in2)}: ___
JUDGE: ___
${U(in2)}: ___
JUDGE: ___

// One Action for everybody who can be questioned and every piece of evidence. Mark each revealing (about 3), useful (5) or thin (4).
// Interviews are 6 to 12 lines. Evidence is a paragraph or two.

## Action, revealing: ${me}, with ${defence.id} [first, second]
${ask(ME, 3)}
${U(defence)}: ___
JUDGE: ___
${ME}: ___

## Action, useful: family
${ask('FAMILY', 3)}

## Action, revealing: witness1 [fourth]
${ask('WITNESS1', 4)}

## Action, useful: witness2
${ask('WITNESS2', 3)}

## Action, thin: witness3
${ask('WITNESS3', 3)}

## Action, useful: ${one.id}
${ask(U(one), 3)}

## Action, thin: ${two.id}
${ask(U(two), 3)}

## Action, useful: item1
___

## Action, thin: item2
___

## Action, revealing: item3 [third]
___

## Action, thin: item4
___

## Action, useful: item5
___

## Hearing
// Always in this order. Twelve to twenty-six lines in all.

### Charges: ${state.id}
${U(state)}: ___

### Witness: witness1
${U(state)}: ___
WITNESS1: ___
${U(defence)}: ___
WITNESS1: ___

### Witness: ${one.id}
${U(state)}: ___
${U(one)}: ___
${U(defence)}: ___
${U(one)}: ___

### Argument: ${state.id}
${U(state)}: ___

### Argument: ${defence.id}
${U(defence)}: ___

### Last word: ${me}
${ME}: ___

## Charges
// Five to eight: the years, the name, a colon, what it means. "or" replaces the one above it.
${guilty ? '// * marks what the county would convict on. Move the * to where they belong, and mix them in.' : '// The defendant is innocent, so none has a *. Make them as tempting as on any other day.'}

25 ___: ___
or ${guilty ? '9*' : '9'} ___: ___
5 ___: ___
${guilty ? '4*' : '4'} ___: ___
2 ___: ___
1 ___: ___

## If not guilty
// Who should be looked at next? Everybody else who could be, and nobody, is offered too.

right: witness1
fair: nobody

## What happened
// Shown only after it's over. The truth, minute by minute.

___ | ___
___ | ___
___ | ___

## What the county said
// ${guilty ? 'What people would accept, and why, if they knew everything.' : 'What people thought of it all, and of whoever really did it.'}

___
`;
}

// ————— into a day's file —————
const flat = (v: unknown): string => (Array.isArray(v) ? `[${v.map(flat).join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${flat(x)}`).join(', ')} }` : JSON.stringify(v));
/** JSON a person can read: a line said is a line of the file, and long things are opened up. */
export function pretty(v: unknown, pad = ''): string {
  if (!v || typeof v !== 'object') return JSON.stringify(v); const one = flat(v), simple = !Array.isArray(v) && Object.values(v).every((x) => !x || typeof x !== 'object'); if (simple || one.length <= 100) return one;
  const into = `${pad}  `, list = Array.isArray(v), items = list ? v.map((x) => into + pretty(x, into)) : Object.entries(v).map(([k, x]) => `${into}${JSON.stringify(k)}: ${pretty(x, into)}`); return `${list ? '[' : '{'}\n${items.join(',\n')}\n${pad}${list ? ']' : '}'}`;
}

interface Inside { /** Where each value starts and stops. */ keys: Map<string, [number, number]>; /** Just after the last value, or just after the {. */ last: number }
/** Finds its way round one object in the text of a JSON file, without changing any of it. from: where its { is. */
function inside(t: string, from: number): Inside {
  const gap = (i: number) => { while (/\s/.test(t[i])) i++; return i; }, word = (i: number) => { for (i++; t[i] !== '"'; i++) if (t[i] === '\\') i++; return i + 1; };
  const over = (i: number): number => { if (t[i] === '"') return word(i); if (t[i] !== '{' && t[i] !== '[') { while (!/[,\]}\s]/.test(t[i])) i++; return i; } for (let deep = 0; ; ) { if (t[i] === '"') { i = word(i); continue; } if (t[i] === '{' || t[i] === '[') deep++; else if ((t[i] === '}' || t[i] === ']') && !--deep) return i + 1; i++; } };
  const keys: Inside['keys'] = new Map(); let last = from + 1; for (let i = gap(last); t[i] === '"'; ) { const k = word(i), v = gap(gap(k) + 1); last = over(v); keys.set(JSON.parse(t.slice(i, k)) as string, [v, last]); i = gap(last); if (t[i] === ',') i = gap(i + 1); } return { keys, last };
}
/** Puts one game's data into the text of a day file. Every other letter of the file stays exactly as it was. */
export function putGame(file: string, game: string, data: unknown): string {
  JSON.parse(file);   // never touch a file that's already broken
  const top = inside(file, file.indexOf('{')), games = top.keys.get('games'), one = `${JSON.stringify(game)}: ${pretty(data, '    ')}`;
  const add = (o: Inside, pad: string, text: string) => (o.keys.size ? `${file.slice(0, o.last)},\n${pad}${text}${file.slice(o.last)}` : `${file.slice(0, o.last)}\n${pad}${text}\n${pad.slice(2)}${file.slice(o.last).trimStart()}`);
  if (!games) return add(top, '  ', `"games": {\n    ${one}\n  }`); const g = inside(file, games[0]), old = g.keys.get(game); return old ? file.slice(0, old[0]) + pretty(data, '    ') + file.slice(old[1]) : add(g, '    ', one);
}
