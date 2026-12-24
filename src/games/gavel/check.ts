// Is a case any good? Two lists come out: what must be fixed (a case with any of these never reaches a player), and what's worth a second look.
// The game runs the first list too, in the browser, so nothing in here may need Node or draw anything. What people look like is checked in tools/case/looks.ts: a typo there costs a hat, never the day.
import { FEELINGS, GESTURES, THINGS } from '../../people/directions';
import { regular } from './cast';
import { actionId, JUDGE, LIFE, person, said, yearsOf, type Action, type GavelCase, type Line, type Moment, type Talk } from './data';

/** Every number a case is held to. docs/writing-a-case.md says the same in words. */
export const LIMITS = {
  summary: 170, /** Everything there are five minutes for: scene, evidence, interviews, reports, appeals. The first page isn't in it, nor the charges printed there. */ folder: [1700, 2300],
  line: 170, paragraph: 420, facts: [3, 5], charges: [5, 8], referrals: 3, regulars: 8,
  interruptions: [1, 3], /** Seconds left on the clock. */ door: [65, 270], apart: 40, barge: [4, 8],
  actions: [9, 14], revealing: 2, thin: 3, interview: [6, 12], hearing: [12, 26], stand: [2, 3],
  /** Words a minute, reading with attention. */ pace: 220,
} as const;

/** at: where in the case, such as "witnesses.1.lines.3". The command turns it into a line of the file. */
export interface Fault { at: string; say: string }

// ————— what's in a case —————
export const count = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const and = (v: string[], last = 'and') => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} ${last} ${v[v.length - 1]}`);
const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f’‘']/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const nameOf = (c: GavelCase, id: string) => (id === JUDGE ? 'the judge' : id === 'nobody' ? 'nobody' : person(c, id)?.name || id);
const surname = (name: string) => name.trim().split(/\s+/).pop() ?? '';
export const titleOf = (c: GavelCase, a: Action) => (a.kind === 'interview' ? nameOf(c, a.of) : c.evidence.find((e) => e.id === a.of)?.title || a.of);

/** Everything the player ever sees. page: the game itself is speaking, so it's always true. paper: somebody wrote it. speech: somebody said it. */
export interface Shown { at: string; text: string; voice: 'page' | 'paper' | 'speech'; who?: string }
export function onScreen(c: GavelCase): Shown[] {
  const out: Shown[] = [], page = (at: string, text: string) => out.push({ at, text, voice: 'page' }), paper = (at: string, text: string[], who?: string) => text.forEach((t, i) => out.push({ at: `${at}.text.${i}`, text: t, voice: 'paper', who })), talk = (at: string, lines: Line[]) => lines.forEach((l, i) => out.push({ at: `${at}.lines.${i}`, text: said(l), voice: 'speech', who: l.who }));
  page('title', c.title); page('place', c.place); c.summary.forEach((t, i) => page(`summary.${i}`, t)); c.people.forEach((p) => page(`people.${p.id}`, `${p.name}, ${p.job}`));
  c.scene.forEach((s, i) => { page(`scene.${i}`, s.title); s.text.forEach((t, k) => page(`scene.${i}.text.${k}`, t)); });
  c.evidence.forEach((e, i) => { page(`evidence.${i}`, e.title); paper(`evidence.${i}`, e.text, e.by); });
  c.witnesses.forEach((w, i) => talk(`witnesses.${i}`, w.lines)); talk('defendant', c.defendant.lines); talk('victim', c.victim.lines);
  c.reports.forEach((r, i) => paper(`reports.${i}`, r.text, r.by)); c.appeals.forEach((r, i) => paper(`appeals.${i}`, r.text, r.by));
  c.interruptions.forEach((n, i) => { talk(`interruptions.${i}`, n.lines); if (n.leaves) { page(`interruptions.${i}.leaves`, n.leaves.title); paper(`interruptions.${i}.leaves`, n.leaves.text); } });
  c.actions.forEach((a, i) => (a.kind === 'interview' ? talk(`actions.${i}`, a.lines) : paper(`actions.${i}`, a.text, a.by)));
  c.hearing.forEach((b, i) => talk(`hearing.${i}`, b.lines)); c.charges.forEach((h, i) => page(`charges.${i}`, `${h.name}: ${h.text}`));
  return out;
}
/** Words in each part of the folder there are five minutes for. */
export function folder(c: GavelCase): { tab: string; words: number }[] {
  const of = (at: RegExp) => onScreen(c).filter((s) => at.test(s.at)).reduce((t, s) => t + count(s.text), 0);
  return [['Scene', /^scene/], ['Evidence', /^evidence/], ['Witnesses', /^witnesses/], ['Defendant', /^defendant/], ['Victim', /^victim/], ['Investigators', /^reports/], ['Counsel', /^appeals/]].map(([tab, at]) => ({ tab: tab as string, words: of(at as RegExp) }));
}

/** Everywhere a fact is given away. action: only players who choose it get there. */
export interface Told { at: string; where: string; action?: true }
export function told(c: GavelCase): Record<string, Told[]> {
  const out: Record<string, Told[]> = Object.fromEntries(Object.keys(c.facts).map((f) => [f, []])), put = (at: string, where: string, proves?: string[], action?: true) => { for (const f of new Set(proves ?? [])) (out[f] ??= []).push({ at, where, ...(action ? { action } : {}) }); };
  c.scene.forEach((s, i) => put(`scene.${i}`, `Scene: ${s.title}`, s.proves)); c.evidence.forEach((e, i) => put(`evidence.${i}`, `Evidence: ${e.title}`, e.proves)); c.witnesses.forEach((w, i) => put(`witnesses.${i}`, `Interview: ${nameOf(c, w.who)}`, w.proves));
  put('defendant', `Interview: ${nameOf(c, c.defendant.who)}`, c.defendant.proves); put('victim', `Interview: ${nameOf(c, c.victim.who)}`, c.victim.proves);
  c.reports.forEach((r, i) => put(`reports.${i}`, `Report: ${nameOf(c, r.by)}`, r.proves)); c.appeals.forEach((r, i) => put(`appeals.${i}`, `Appeal: ${nameOf(c, r.by)}`, r.proves));
  c.interruptions.forEach((n, i) => put(`interruptions.${i}`, `Interruption: ${nameOf(c, n.who)}`, [...(n.proves ?? []), ...(n.leaves?.proves ?? [])]));   // what they say and what they leave behind is one place: nobody gets one without the other
  c.actions.forEach((a, i) => put(`actions.${i}`, `Action: ${titleOf(c, a)}`, a.proves, true)); c.hearing.forEach((b, i) => put(`hearing.${i}`, `Hearing: ${nameOf(c, b.who)}`, b.proves));
  return out;
}

/** Every set of charges somebody could tick, and what it comes to. */
export function rulings(c: GavelCase): { ids: string[]; years: number }[] {
  let all: { ids: string[]; years: number; groups: string[] }[] = [{ ids: [], years: 0, groups: [] }];
  for (const h of c.charges) all = all.flatMap((r) => (h.group && r.groups.includes(h.group) ? [r] : [r, { ids: [...r.ids, h.id], years: r.years + yearsOf(h), groups: h.group ? [...r.groups, h.group] : r.groups }]));
  return all.slice(1).map(({ ids, years }) => ({ ids, years }));
}
/** The smallest change to the sentences after which only the right charges come to the right total: one charge, or failing that two. */
function sentences(c: GavelCase): string {
  const sets = rulings(c).map((r) => new Set(r.ids)), just = new Set(justice(c).map((h) => h.id)), able = c.charges.flatMap((h) => (h.years === 'life' ? [] : [{ id: h.id, years: h.years }])), steps = [1, -1, 2, -2, 3, -3, 4, -4];
  const tried = (...to: [string, number][]): string | null => {
    const at = new Map(to), years = (h: GavelCase['charges'][number]) => at.get(h.id) ?? yearsOf(h), sum = (ids: Set<string>) => c.charges.reduce((n, h) => n + (ids.has(h.id) ? years(h) : 0), 0), want = sum(just); if (to.some(([, n]) => n < 1)) return null;
    if (c.charges.some((h, i) => h.group && c.charges[i - 1]?.group === h.group && years(h) >= years(c.charges[i - 1])) || sets.some((x) => sum(x) === want && !(x.size === just.size && [...x].every((i) => just.has(i))))) return null;
    return ` This would do it: ${to.map(([id, n]) => `${c.charges.find((h) => h.id === id)!.name} ${n}`).join(' and ')}.`;
  };
  for (const d of steps) for (const h of able) { const s = tried([h.id, h.years + d]); if (s) return s; }
  for (const d of steps) for (const e of steps) for (const [i, h] of able.entries()) for (const k of able.slice(i + 1)) { const s = tried([h.id, h.years + d], [k.id, k.years + e]); if (s) return s; }
  return '';
}
export const justice = (c: GavelCase) => c.charges.filter((h) => h.just);
export const total = (hs: { years: number | 'life' }[]) => hs.reduce((t, h) => t + (h.years === 'life' ? LIFE : h.years), 0);
/** Points for the sentence, out of 50, on a guilty day: docs/gavel-plan.md ▸ Scoring. */
export const closeness = (yours: number, theirs: number) => 50 * Math.max(0, 1 - Math.abs(Math.log((yours + 2) / (theirs + 2))) / Math.log(4));

// ————— must be fixed —————
/** Is it a case at all? Anything odd here stops the other checks, which trust the shape. */
function shape(p: unknown): Fault[] {
  const out: Fault[] = [], q = p as GavelCase, bad = (at: string, say: string) => { out.push({ at, say }); }, str = (v: unknown): v is string => typeof v === 'string' && !!v.trim(), obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  if (!obj(p)) return [{ at: '', say: 'There’s no case here. Make one with: npm run case new "The Continental States v. …"' }];
  if (q.v !== 1) bad('', 'This case was made for another version of the game. Build it again with: npm run case build');
  if (!str(q.id) || !/^[a-z][a-z0-9-]*$/.test(q.id)) bad('', 'The case needs an id in small letters. It comes from the name of its file.');
  if (!str(q.title)) bad('title', 'The case has no title. Start the file with a line like “# The Continental States v. Nadia Voss”.');
  if (!str(q.place)) bad('place', 'Say where it happened, near the top: “place: Halcyon Tower, Vantage”.');
  if (q.truth !== 'guilty' && q.truth !== 'innocent') bad('truth', 'Say what really happened, near the top: “truth: guilty” or “truth: innocent”.');
  const texts = (at: string, v: unknown, what: string) => { if (!Array.isArray(v) || !v.length) bad(at, `${what} is empty. Write at least one paragraph.`); else v.forEach((t, i) => { if (!str(t)) bad(`${at}.${i}`, `${what} has an empty paragraph.`); }); };
  const proves = (at: string, v: unknown, what: string) => { if (v !== undefined && (!Array.isArray(v) || !v.every(str))) bad(at, `${what} has a broken list of facts.`); };
  const lines = (at: string, v: unknown, what: string) => { if (!Array.isArray(v) || !v.length) return bad(at, `${what} has nobody speaking. Write lines like “JUDGE: Tell me about the stairs.”`);
    v.forEach((l: Line, i) => { const here = `${at}.lines.${i}`; if (!obj(l) || !str(l.who)) return bad(here, `${what} has a line with no speaker.`); if (l.then !== undefined && !Array.isArray(l.then)) return bad(here, `${what} has a broken line.`);
      for (const m of [l, ...(l.then ?? [])] as Moment[]) { if (!str(m?.text)) bad(here, `${what}: somebody’s line has no words in it.`); if (m?.feel !== undefined && !FEELINGS.includes(m.feel)) bad(here, `“${m.feel}” isn’t a feeling anybody can show. Choose from: ${FEELINGS.join(', ')}.`); if (m?.act !== undefined && !GESTURES.includes(m.act)) bad(here, `“${m.act}” isn’t something anybody can do. Choose from: ${GESTURES.join(', ')}.`); } }); };
  const list = (key: 'people' | 'scene' | 'evidence' | 'witnesses' | 'reports' | 'appeals' | 'interruptions' | 'actions' | 'hearing' | 'charges' | 'referrals' | 'story', what: string, how: string, each: (v: Record<string, never>, at: string, i: number) => void) => { const v = q[key] as unknown; if (!Array.isArray(v) || !v.length) return bad(key, `The case has no ${what}. ${how}`); v.forEach((x, i) => (obj(x) ? each(x as Record<string, never>, `${key}.${i}`, i) : bad(`${key}.${i}`, `The ${what} are broken.`))); };
  texts('summary', q.summary, 'The summary');
  list('people', 'people', 'Add a part that starts with “## People”.', (v, at, i) => { if (!str(v.id)) bad(at, `Person ${i + 1} has no id.`); else if (!str(v.name)) bad(`people.${v.id}`, `${v.id} has no name. Write “${v.id}, witness: Their Name, 40, their job | what they look like”.`); else if (!str(v.job)) bad(`people.${v.id}`, `${v.name} needs a few words saying who they are. They’re always shown beside the name.`);
    if (!['defendant', 'victim', 'family', 'witness', 'investigator', 'state', 'defence', 'official'].includes(v.role)) bad(`people.${v.id}`, `${v.id} has no part in the case. Say defendant, victim, family, witness, investigator, state, defence or official.`); if (!['state', 'defence'].includes(v.side)) bad(`people.${v.id}`, `${v.id} sits on neither side. Say “for the state” or “for the defence”.`); });
  if (!obj(q.facts) || !Object.keys(q.facts).length || !Object.values(q.facts).every(str)) bad('facts', 'The case has no facts. Add a part that starts with “## Facts”, with a line for each thing a careful judge needs to know.');
  list('scene', 'scene', 'Add “## Scene”, then a heading for each page: “### The stairwell”.', (v, at) => { if (!str(v.title)) bad(at, 'A page of the scene has no heading.'); texts(`${at}.text`, v.text, `Scene, “${v.title}”`); proves(at, v.proves, `Scene, “${v.title}”`); });
  list('evidence', 'evidence', 'Add “## Evidence”, then a heading for each piece: “### glass: The champagne glass, by farro”.', (v, at) => { if (!str(v.id) || !str(v.title)) bad(at, 'A piece of evidence has no name.'); if (!str(v.by)) bad(at, `Say who wrote up “${v.title}”: put “, by farro” after its name.`); texts(`${at}.text`, v.text, `“${v.title}”`); proves(at, v.proves, `“${v.title}”`); });
  const talk = (t: Talk, at: string, what: string) => { if (!obj(t) || !str(t.who)) return bad(at, `There’s no interview with ${what}. Add one: ${what === 'the defendant' ? '“## Defendant, asked by farro”' : '“## Victim: ilse, asked by calloway”, with the victim or somebody from their family'}.`); if (!str(t.asks)) bad(at, 'Say who asks the questions: put “, asked by farro” in the heading.'); lines(at, t.lines, at === 'defendant' ? 'The defendant’s interview' : at === 'victim' ? 'The victim’s interview' : `The interview with ${t.who}`); proves(at, t.proves, 'An interview'); };
  list('witnesses', 'witness interviews', 'Add “## Witness: pell, asked by farro” for each one.', (v, at) => talk(v as unknown as Talk, at, 'a witness')); talk(q.defendant, 'defendant', 'the defendant'); talk(q.victim, 'victim', 'the victim’s side');
  list('reports', 'investigators’ reports', 'Add “## Report: farro, guilty” and “## Report: calloway, innocent”.', (v, at) => { if (!str(v.by)) bad(at, 'A report has nobody’s name on it.'); if (!['guilty', 'innocent', 'unsure'].includes(v.leans)) bad(at, 'Say which way the report leans: guilty, innocent or unsure.'); texts(`${at}.text`, v.text, `The report by ${v.by}`); proves(at, v.proves, `The report by ${v.by}`); });
  list('appeals', 'appeals', 'Add “## Appeal: vail” and “## Appeal: roque”.', (v, at) => { if (!str(v.by) || !str(v.side)) bad(at, 'An appeal has nobody’s name on it.'); texts(`${at}.text`, v.text, `The appeal by ${v.by}`); proves(at, v.proves, `The appeal by ${v.by}`); });
  list('interruptions', 'interruptions', 'Add “## Interruption 3:40: lovelace”. Every case has one to three.', (v, at) => { if (typeof v.at !== 'number') bad(at, 'Say when the door opens, as time left on the clock: “## Interruption 3:40: lovelace”.'); if (!str(v.who)) bad(at, 'Say who comes in: “## Interruption 3:40: lovelace”.'); lines(at, v.lines, 'The interruption'); proves(at, v.proves, 'The interruption'); if (v.carries !== undefined && !(THINGS as readonly string[]).includes(v.carries)) bad(at, `Nobody can carry “${v.carries}”. Choose from: ${THINGS.join(', ')}.`); const l = v.leaves as Record<string, unknown> | undefined; if (l !== undefined) { if (!obj(l) || !str(l.title)) bad(`${at}.leaves`, 'What they leave on the desk needs a name: “leaves: A page of the ledger”.'); else { texts(`${at}.leaves.text`, l.text, `“${l.title}”`); proves(`${at}.leaves`, l.proves, `“${l.title}”`); } } });
  list('actions', 'Actions', 'Add “## Action, revealing: nadia” for everybody who can be questioned and every piece of evidence.', (v, at) => { if (!str(v.of) || !['interview', 'evidence'].includes(v.kind)) return bad(at, 'An Action doesn’t say who or what it’s about.'); if (!['revealing', 'useful', 'thin'].includes(v.worth)) bad(at, 'Say what the Action is worth: revealing, useful or thin.'); if (v.kind === 'interview') { lines(at, v.lines, `The Action on ${v.of}`); if (!Array.isArray(v.with)) bad(at, `The Action on ${v.of} has a broken list of who’s in the room.`); } else { if (!str(v.by)) bad(at, `Say who looks at ${v.of} again: put “, by reyes” in the heading.`); texts(`${at}.text`, v.text, `The Action on ${v.of}`); } proves(at, v.proves, `The Action on ${v.of}`); });
  list('hearing', 'hearing', 'Add “## Hearing”, then “### Charges: vail”, “### Witness: pell” and so on.', (v, at) => { if (!['charges', 'witness', 'argument', 'last'].includes(v.kind) || !str(v.who)) return bad(at, 'A part of the hearing doesn’t say what it is. Use Charges, Witness, Argument or Last word, then a name.'); lines(at, v.lines, 'A part of the hearing'); proves(at, v.proves, 'A part of the hearing'); });
  list('charges', 'charges', 'Add “## Charges”, with a line for each: “30 Murder: She meant to kill him.”', (v, at) => { if (!str(v.id) || !str(v.name)) bad(at, 'A charge has no name.'); else if (!str(v.text)) bad(at, `Say what ${v.name} means in one plain sentence: “30 Murder: She meant to kill him.”`); if (v.years !== 'life' && !(Number.isInteger(v.years) && Number(v.years) > 0)) bad(at, `${v.name || 'A charge'} needs a sentence in whole years, or life: “9 Manslaughter”.`); });
  list('referrals', 'referrals', 'Add “## If not guilty”, with “right:” and a name.', (v, at) => { if (!str(v.who) || !['right', 'fair', 'wrong'].includes(v.worth)) bad(at, 'A referral is broken. Write “right: pell”.'); });
  list('story', 'account of what happened', 'Add “## What happened”, with lines like “21:52 | She opened the door.”', (v, at) => { if (!str(v.when) || !str(v.text)) bad(at, 'Each line of what happened needs a time and a sentence: “21:52 | She opened the door.”'); });
  texts('county', q.county, 'What the county said');
  return out;
}

/** Whether every part is there, good or bad, so the rest can be worked out. */
export const isCase = (p: unknown): p is GavelCase => !shape(p).length;
/** Everything that must be fixed, with where it is. */
export function faults(p: unknown): Fault[] {
  const broken = shape(p); if (broken.length) return broken;
  const c = p as GavelCase, out: Fault[] = [], bad = (at: string, say: string) => { out.push({ at, say }); }, name = (id: string) => nameOf(c, id), within = (n: number, [lo, hi]: readonly [number, number] | readonly number[]) => n >= lo && n <= hi;
  const accused = c.people.filter((x) => x.role === 'defendant'), alive = (id: string) => { const x = person(c, id); return !!x && !x.dead; };

  // People
  const ids = new Set<string>(), names = new Set<string>(); for (const x of c.people) {
    const at = `people.${x.id}`; if (!/^[a-z][a-z0-9-]*$/.test(x.id) || x.id === JUDGE || x.id === 'nobody') bad(at, `“${x.id}” can’t be used as an id. Use small letters, and not “judge” or “nobody”.`); if (ids.has(x.id)) bad(at, `Two people have the id “${x.id}”. Change one.`); ids.add(x.id); if (names.has(flat(x.name))) bad(at, `Two people are called ${x.name}. Change one.`); names.add(flat(x.name));
    if (x.age !== undefined && !(x.age >= 21 && x.age <= 110)) bad(at, `${x.name} is ${x.age}. Everybody in a case is 21 or older, and victims are never children.`); if (x.dead && x.role === 'defendant') bad(at, `${x.name} is dead, and the defendant has to be alive.`); if (x.dead && regular(x.id)) bad(at, `${x.name} is one of the regulars, who come back on other days. They can’t be dead.`); if (x.bail && x.role !== 'defendant') bad(at, `Only the defendant can be on bail, not ${x.name}.`);
  }
  if (accused.length !== 1) bad(accused[1] ? `people.${accused[1].id}` : 'people', accused.length ? `There are ${accused.length} defendants (${and(accused.map((x) => x.name))}). A case has exactly one.` : 'Nobody is on trial. Mark one person: “nadia, defendant: Nadia Voss, 34, risk analyst”.');
  else { if (c.defendant.who !== accused[0].id) bad('defendant', `The defendant’s interview has to be with ${accused[0].name}.`); if (!flat(c.title).endsWith(flat(accused[0].name))) bad('title', `The title has to end with the defendant’s name: “The Continental States v. ${accused[0].name}”.`); }
  if (!/^The Continental States v\. ./.test(c.title)) bad('title', 'The title has to read “The Continental States v. ” and then the defendant’s name.');
  const exists = (id: string, at: string) => { if (id === JUDGE || person(c, id)) return true; bad(at, regular(id) ? `${regular(id)!.name} isn’t in the list of people. Add a line saying just “${id}”.` : `Nobody called “${id}” is in the list of people. Add them, or fix the spelling.`); return false; };

  // Who says what, in every scene
  const living = (id: string, at: string, does: string) => { if (!exists(id, at)) return false; if (id !== JUDGE && !alive(id)) { bad(at, `${name(id)} is dead, and can’t ${does}. Use somebody who knew them.`); return false; } return true; };
  const speakers = (lines: Line[], at: string, room: string[] | null, must: string[]) => {
    lines.forEach((l, i) => { const here = `${at}.lines.${i}`; if (living(l.who, here, 'say anything') && room && !room.includes(l.who)) bad(here, l.who === JUDGE ? 'You weren’t there. This interview was done by the investigators before the folder reached you, so the judge can’t speak in it.' : `${name(l.who)} speaks, but isn’t in the room. Put them in the heading, or give the line to somebody else.`); });
    for (const id of must) if (person(c, id) && !lines.some((l) => l.who === id)) bad(at, `${name(id)} is there but never says anything. Give them a line, or take them out of the heading.`);
  };
  const lawyers = c.people.filter((x) => (x.role === 'defence' || x.role === 'state') && !x.dead).map((x) => x.id), asked = (t: Talk, at: string) => { const ok = living(t.who, at, 'give an interview'); if (exists(t.asks, at) && person(c, t.asks)?.role !== 'investigator') bad(at, `${name(t.asks)} isn’t an investigator, and only investigators do the interviews in the folder.`); if (ok) speakers(t.lines, at, [t.who, t.asks, ...lawyers], [t.who, t.asks]); };
  c.witnesses.forEach((w, i) => { asked(w, `witnesses.${i}`); const r = person(c, w.who)?.role; if (r && r !== 'witness' && r !== 'family') bad(`witnesses.${i}`, `${name(w.who)} isn’t a witness. ${r === 'defendant' ? 'Their interview goes under “## Defendant”.' : r === 'victim' ? 'Their interview goes under “## Victim”.' : 'Change what they are in the list of people.'}`); if (c.witnesses.findIndex((x) => x.who === w.who) < i) bad(`witnesses.${i}`, `${name(w.who)} is interviewed twice in the folder. Join the two together.`); });
  if (c.witnesses.length < 2) bad('witnesses', 'There’s only one witness. A case needs at least two, so they can disagree.'); asked(c.defendant, 'defendant'); asked(c.victim, 'victim'); { const r = person(c, c.victim.who); if (r && !r.dead && r.role !== 'victim' && r.role !== 'family') bad('victim', `${r.name} is neither the victim nor their family. Mark them “family” in the list of people, or use somebody who is.`); }
  if (!c.people.some((x) => x.role === 'victim')) bad('people', 'Nobody is marked as the victim. Even a crime against a company hurt somebody: choose one person and mark them “victim”.');

  // Paper, and who signed it
  const seen = new Set<string>(); c.evidence.forEach((e, i) => { const at = `evidence.${i}`; if (seen.has(e.id)) bad(at, `Two pieces of evidence are called “${e.id}”. Change one.`); seen.add(e.id); if (person(c, e.id)) bad(at, `“${e.id}” is both a person and a piece of evidence. Change one, or nobody can tell which an Action means.`); if (living(e.by, at, 'write anything') && person(c, e.by)?.role !== 'investigator') bad(at, `${name(e.by)} isn’t an investigator, so they can’t have written up “${e.title}”.`); });
  c.reports.forEach((r, i) => { const at = `reports.${i}`; if (living(r.by, at, 'write a report') && person(c, r.by)?.role !== 'investigator') bad(at, `${name(r.by)} isn’t an investigator, so they can’t file a report.`); if (c.reports.findIndex((x) => x.by === r.by) < i) bad(at, `${name(r.by)} has two reports. Join them together.`); });
  for (const [lean, who] of [['guilty', 'farro'], ['innocent', 'calloway']] as const) if (!c.reports.some((r) => r.leans === lean)) bad('reports', `No investigator thinks ${accused[0]?.name ?? 'the defendant'} is ${lean}. The folder has to argue with itself: add “## Report: ${who}, ${lean}”.`);
  c.appeals.forEach((a, i) => { const at = `appeals.${i}`, r = person(c, a.by); if (living(a.by, at, 'make an appeal') && r!.role !== 'state' && r!.role !== 'defence') bad(at, `${r!.name} isn’t a lawyer. Appeals come from the lawyers.`); });
  for (const [side, who, says] of [['state', 'vail', 'state'], ['defence', 'roque', 'defence']] as const) { const n = c.appeals.filter((a) => a.side === side).length; if (n !== 1) bad('appeals', n ? `The ${says} has ${n} appeals. Each side gets one.` : `The ${says} has no appeal. Add “## Appeal: ${who}”.`); }

  // Interruptions
  if (!within(c.interruptions.length, LIMITS.interruptions)) bad('interruptions', `There are ${c.interruptions.length} interruptions. Have one, two or three.`);
  c.interruptions.forEach((n, i) => { const at = `interruptions.${i}`, who = name(n.who); living(n.who, at, 'walk in'); speakers(n.lines, at, null, [n.who]);
    if (n.at > LIMITS.door[1]) bad(at, `${who} comes in with ${clock(n.at)} left, before anybody has settled down to read. Make it ${clock(LIMITS.door[1])} or later.`); if (n.at < LIMITS.door[0]) bad(at, `${who} comes in with ${clock(n.at)} left. The last minute belongs to the player: make it ${clock(LIMITS.door[0])} or earlier.`);
    if (!within(n.lines.length, LIMITS.barge)) bad(at, `${who}’s interruption has ${many(n.lines.length, 'line')}. Keep it to about three turns each: ${LIMITS.barge[0]} to ${LIMITS.barge[1]} lines.`); if (n.lines.filter((l) => l.who === JUDGE).length < 2) bad(at, `The judge says too little when ${who} comes in. Give them at least two lines, or it’s an announcement.`); });
  [...c.interruptions].map((n, i) => ({ ...n, i })).sort((a, b) => b.at - a.at).forEach((n, k, v) => { if (k && v[k - 1].at - n.at < LIMITS.apart) bad(`interruptions.${n.i}`, `${name(v[k - 1].who)} and ${name(n.who)} come in ${v[k - 1].at - n.at} seconds apart. Leave at least ${LIMITS.apart} between interruptions.`); });

  // Actions: one for everybody who can be questioned, one for every piece of evidence
  const open = c.people.filter((x) => !x.dead && ['defendant', 'victim', 'family', 'witness', 'investigator'].includes(x.role)), need = [...open.map((x) => `interview:${x.id}`), ...c.evidence.map((e) => `evidence:${e.id}`)], have = c.actions.map(actionId);
  c.actions.forEach((a, i) => { const at = `actions.${i}`, what = titleOf(c, a); if (have.indexOf(have[i]) < i) return bad(at, `There are two Actions for ${what}. Keep one.`);
    if (a.kind === 'evidence') { if (!c.evidence.some((e) => e.id === a.of)) return bad(at, `There’s an Action for “${a.of}”, but no such person or evidence.`); if (living(a.by, at, 'look at anything') && person(c, a.by)?.role !== 'investigator') bad(at, `${name(a.by)} isn’t an investigator, so they can’t take a closer look at “${what}”.`); return; }
    if (!living(a.of, at, 'give an interview')) return; if (!need.includes(have[i])) bad(at, `${what} can’t be questioned: Actions are for the defendant, the victim’s side, witnesses and investigators.`); a.with.forEach((w) => living(w, at, 'be in the room'));
    speakers(a.lines, at, [JUDGE, a.of, ...a.with], [a.of, ...a.with]); if (!a.lines.some((l) => l.who === JUDGE)) bad(at, `Nobody questions ${what}. This is the player’s own interview, so the judge has to ask something.`); if (!within(a.lines.length, LIMITS.interview)) bad(at, `The Action on ${what} has ${many(a.lines.length, 'line')}. Make it ${LIMITS.interview[0]} to ${LIMITS.interview[1]}.`); });
  for (const n of need) if (!have.includes(n)) { const id = n.slice(n.indexOf(':') + 1), e = c.evidence.findIndex((x) => x.id === id); bad(n.startsWith('evidence') ? `evidence.${e}` : `people.${id}`, `${n.startsWith('evidence') ? `“${c.evidence[e].title}”` : name(id)} has no Action. Add “## Action, thin: ${id}”: the player can choose anybody who can be questioned, and any evidence.`); }
  if (!within(need.length, LIMITS.actions)) bad('actions', `There are ${need.length} Actions to choose from. Aim for ${LIMITS.actions[0]} to ${LIMITS.actions[1]} by ${need.length > LIMITS.actions[1] ? 'dropping a witness or a piece of evidence' : 'adding a witness or a piece of evidence'}.`);
  const worth = (w: string) => c.actions.filter((a) => a.worth === w).length; for (const w of ['revealing', 'thin'] as const) if (worth(w) < LIMITS[w]) bad('actions', `${worth(w) ? `Only ${many(worth(w), 'Action')} ${worth(w) === 1 ? 'is' : 'are'}` : 'No Action is'} ${w}. There have to be at least ${LIMITS[w]}${w === 'thin' ? ', or choosing well means nothing' : ''}.`);

  // The hearing
  const said0 = c.hearing.reduce((t, b) => t + b.lines.length, 0), kinds = c.hearing.map((b) => b.kind), order = ['charges', 'witness', 'argument', 'last'], called = kinds.filter((k) => k === 'witness').length, argued = c.hearing.filter((b) => b.kind === 'argument');
  if (!within(said0, LIMITS.hearing)) bad('hearing', `The hearing has ${many(said0, 'line')}. Make it ${LIMITS.hearing[0]} to ${LIMITS.hearing[1]}.`);
  if (kinds.some((k, i) => i && order.indexOf(k) < order.indexOf(kinds[i - 1])) || kinds.filter((k) => k === 'charges').length !== 1 || kinds.filter((k) => k === 'last').length !== 1) bad('hearing', 'The hearing always goes in the same order: Charges once, then the witnesses, then an argument from each side, then the Last word.');
  if (!within(called, LIMITS.stand)) bad('hearing', `${called ? `${called} witnesses are` : 'Nobody is'} called at the hearing. Call two or three.`);
  for (const side of ['state', 'defence'] as const) { const n = argued.filter((b) => person(c, b.who)?.side === side).length; if (n !== 1) bad('hearing', `The ${side} argues ${n ? `${n} times` : 'nothing'} at the hearing. Each side argues once.`); }
  c.hearing.forEach((b, i) => { const at = `hearing.${i}`, r = person(c, b.who); if (!living(b.who, at, 'come to court')) return; speakers(b.lines, at, null, [b.who]); if ((b.kind === 'charges' || b.kind === 'argument') && r!.role !== 'state' && r!.role !== 'defence') bad(at, `${r!.name} isn’t a lawyer, so they can’t ${b.kind === 'charges' ? 'read the charges' : 'argue the case'}.`); if (b.kind === 'last' && r!.role !== 'defendant') bad(at, 'The last word always belongs to the defendant.'); if (b.kind === 'witness' && ['defendant', 'state', 'defence'].includes(r!.role)) bad(at, `${r!.name} can’t be called as a witness.`); });

  // The ruling
  const just = justice(c), right = total(just); if (!within(c.charges.length, LIMITS.charges)) bad('charges', `There ${c.charges.length === 1 ? 'is 1 charge' : `are ${c.charges.length} charges`}. Have ${LIMITS.charges[0]} to ${LIMITS.charges[1]}.`);
  c.charges.forEach((h, i) => { if (c.charges.findIndex((x) => flat(x.name) === flat(h.name) || x.id === h.id) < i) bad(`charges.${i}`, `${h.name} is there twice. Change one.`); if (h.group && c.charges.filter((x) => x.group === h.group).length < 2) bad(`charges.${i}`, `${h.name} is an either-or with nothing. Start the next charge with “or”.`); });
  if (c.truth === 'innocent' && just.length) bad(`charges.${c.charges.indexOf(just[0])}`, `${accused[0]?.name ?? 'The defendant'} is innocent, so the county wouldn’t convict on ${and(just.map((h) => h.name))}. Take the * off.`);
  if (c.truth === 'guilty') {
    if (!just.length) bad('charges', 'Nobody can score 100: no charge is marked as right. Put a * after the years on every charge the county would convict on, as in “9* Manslaughter”.');
    const clash = just.find((h) => h.group && just.some((x) => x !== h && x.group === h.group)); if (clash) bad(`charges.${c.charges.indexOf(clash)}`, `Nobody can score 100: ${and(just.filter((h) => h.group === clash.group).map((h) => h.name))} are both marked as right, but only one can be ticked. Take a * off.`);
    else if (just.length) { const mine = new Set(just.map((h) => h.id)), same = rulings(c).filter((r) => r.years === right && !(r.ids.length === mine.size && r.ids.every((x) => mine.has(x)))); const fix = same.length ? sentences(c) : ''; for (const r of same.slice(0, 2)) bad('charges', `${and(r.ids.map((x) => c.charges.find((h) => h.id === x)!.name))} also ${r.ids.length === 1 ? 'comes' : 'come'} to ${right} years, the same as the right answer (${and(just.map((h) => h.name))}). Change a sentence so nobody gets there by accident.${fix}`); }
  }
  const sent = c.referrals.map((r) => r.who), best = c.referrals.filter((r) => r.worth === 'right'); if (best.length !== 1) bad('referrals', best.length ? `There are ${best.length} right answers to “who next?”. Keep one as right, and make the others fair.` : 'Say who should be looked at next if the defendant is cleared: “right: pell”, or “right: nobody”. Every case needs it, because any player might say not guilty.');
  if (!sent.includes('nobody')) bad('referrals', '“Nobody” has to be one of the choices.'); if (new Set(sent).size < LIMITS.referrals) bad('referrals', `There are only ${new Set(sent).size} choices for who’s next. There have to be at least ${LIMITS.referrals}, counting nobody.`); if (new Set(sent).size < sent.length) bad('referrals', 'Somebody is in the list of referrals twice.');
  c.referrals.forEach((r) => { if (r.who === 'nobody') return; if (r.who === JUDGE) bad('referrals', 'You can’t refer yourself. Nobody has ever checked.'); else if (living(r.who, 'referrals', 'be investigated') && person(c, r.who)!.role === 'defendant') bad('referrals', `${name(r.who)} has just been cleared, so they can’t be who’s next.`); });

  // Facts
  const facts = Object.keys(c.facts), where = told(c); if (!within(facts.length, LIMITS.facts)) bad('facts', `There ${facts.length === 1 ? 'is 1 fact' : `are ${facts.length} facts`}. Have ${LIMITS.facts[0]} to ${LIMITS.facts[1]}: nobody can remember more, and fewer isn’t a mystery.`);
  for (const [f, places] of Object.entries(where)) if (!(f in c.facts)) places.forEach((x) => bad(x.at, `${x.where} gives away “${f}”, which isn’t one of the facts. The facts are: ${facts.join(', ')}.`)); else if (places.length < 2) bad(`facts.${f}`, places.length ? `“${f}” can only be found in one place (${places[0].where}). Somebody who misses it never had a chance. Give it away somewhere else too, and put [${f}] on that heading.` : `“${f}” can’t be found anywhere. Put [${f}] on the heading of every part that gives it away, at least two.`);

  // Too much, too little, too long
  const sum = c.summary.reduce((t, s) => t + count(s), 0), words = folder(c).reduce((t, x) => t + x.words, 0); if (sum > LIMITS.summary) bad('summary', `The summary is ${sum} words. Keep it under ${LIMITS.summary}: it’s one page.`);
  if (words < LIMITS.folder[0]) bad('scene', `The folder has ${words} words to read in five minutes. It needs ${LIMITS.folder[0] - words} more, so there’s more than anybody can finish (${LIMITS.folder[0]} to ${LIMITS.folder[1]}).`); if (words > LIMITS.folder[1]) bad('scene', `The folder has ${words} words to read in five minutes. Cut ${words - LIMITS.folder[1]} of them (${LIMITS.folder[0]} to ${LIMITS.folder[1]}).`);
  const shown = onScreen(c), hidden = [...c.story.map((s, i) => ({ at: `story.${i}`, text: s.text })), ...c.county.map((text, i) => ({ at: `county.${i}`, text }))];
  for (const s of [...shown, ...hidden]) { const n = s.text.length, speech = 'voice' in s && s.voice === 'speech', max = speech ? LIMITS.line : LIMITS.paragraph; if (n > max) bad(s.at, speech ? `${name((s as Shown).who!)}’s line is ${n} letters long, and nobody talks that long in one go. Keep it under ${max}: cut it, or let somebody interrupt.` : `This paragraph is ${n} letters long. Keep it under ${max}, or split it in two.`); }

  // Nothing on screen may say how it ends, or show how the file is written
  const secret = new Map<string, string>(); for (const t of [...Object.values(c.facts), ...hidden.map((h) => h.text)]) for (const s of t.split(/(?<=[.!?…])\s+/)) if (count(s) >= 6) secret.set(flat(s), s);
  for (const s of shown) { const marks = s.text.match(/\[[^\]]*\]|\*+|_{2,}|^#+|^>/); if (marks) bad(s.at, marks[0].startsWith('_') ? 'There’s still a blank (___) to fill in here.' : `The player would see “${marks[0]}”. Marks like that only work in headings, so take it out of the text.`);
    for (const t of s.text.split(/(?<=[.!?…])\s+/)) if (secret.has(flat(t))) bad(s.at, `“${t}” is word for word from the hidden part of the file (the facts, what happened, or what the county said). Let the player work it out: show it another way.`);
    const slip = s.voice === 'page' && s.text.match(/\b((real|actual|true) (killer|murderer|culprit|thief|poisoner|kidnapper)|(guilty|innocent) (party|man|woman|person))\b/i); if (slip) bad(s.at, `“${slip[0]}” is said by the game itself here, so it gives the answer away. Only people may have opinions.`); }

  // Regulars, and anybody with nothing to do
  const talks = new Set(shown.filter((s) => s.voice === 'speech').map((s) => s.who!)), busy = c.people.filter((x) => regular(x.id) && talks.has(x.id)); if (busy.length > LIMITS.regulars) bad('people', `${busy.length} regulars have lines (${and(busy.map((x) => x.name))}). At most ${LIMITS.regulars} on one day, so there’s time to get to know them.`);
  const signed = new Set([...c.evidence.map((e) => e.by), ...c.reports.map((r) => r.by), ...c.appeals.map((a) => a.by), ...c.actions.flatMap((a) => (a.kind === 'evidence' ? [a.by] : a.with))]), text = ` ${flat(shown.filter((s) => !s.at.startsWith('people') && s.at !== 'title').map((s) => s.text).join(' '))} `;
  for (const x of c.people) if (!talks.has(x.id) && !signed.has(x.id) && !(x.dead && text.includes(` ${flat(surname(x.name))} `)) && !need.includes(`interview:${x.id}`)) bad(`people.${x.id}`, `${x.name} is in the list of people but does nothing. Give them a part, or take them out.`);
  return out;
}

// ————— worth a second look —————
const WRITTEN = /\b(I am|I have not|I had not|do not|did not|does not|cannot|could not|would not|should not|is not|was not|were not|it is|that is|he is|she is|they are|you are|we are|I will|will not|there is)\b/i;
const OURS: [RegExp, string][] = [[/\b(United States|America|Americans?|New York|Washington|California|Los Angeles|Chicago|Texas|London|Hollywood|Wall Street|Supreme Court|F\.?B\.?I|C\.?I\.?A|N\.?Y\.?P\.?D)\b/, 'is from our world. This is the Continental States, and nothing real exists in it'], [/\b(jury|juries|jurors?)\b/i, 'can’t be here: there are no juries in Rumour County. One judge decides'], [/\b(death penalty|death row|electric chair|lethal injection)\b/i, 'can’t be here: life is the most anybody can get'], [/\b(honor|color|defense|gray|neighbor|favorite|apologize|realize|theater|license plate)\b/i, 'isn’t how it’s spelled here. The county writes honour, colour, defence, grey']];

/** Advice, with where it is. None of it stops a case. */
export function advice(c: GavelCase): Fault[] {
  const out: Fault[] = [], say = (at: string, s: string) => { out.push({ at, say: s }); }, name = (id: string) => nameOf(c, id), shown = onScreen(c), where = told(c), ours = c.people.filter((x) => !regular(x.id));

  // Facts: can they be found, and can they be remembered?
  for (const [f, places] of Object.entries(where)) { const free = places.filter((x) => !x.action), early = free.filter((x) => !x.at.startsWith('hearing')); if (!free.length) say(`facts.${f}`, `“${f}” is only in Actions (${and(places.map((x) => x.where))}). Two different ones reach it, so it’s allowed, but a quiet hint in the folder would be kinder.`); else if (!early.length) say(`facts.${f}`, `Without an Action, “${f}” first comes up at the hearing. Hide a hint in the folder, so a careful reader sees it coming.`); if (free.length > 4) say(`facts.${f}`, `Everybody is told “${f}” ${free.length} times, without choosing anything. Past three or four, it stops being something they found.`);
    if (/\d/.test(c.facts[f] ?? '')) say(`facts.${f}`, `“${f}” has a number in it. Nobody will remember a number: make it “before the cake” or “twice as much”, not a time or a sum.`); }
  for (const a of c.actions) { const at = `actions.${c.actions.indexOf(a)}`; if (a.worth === 'revealing' && !a.proves?.length) say(at, `The Action on ${titleOf(c, a)} is revealing, but doesn’t give away any fact. Put the fact in square brackets on its heading, or call it useful.`); if (a.worth === 'thin' && a.proves?.length) say(at, `The Action on ${titleOf(c, a)} is thin, but gives away ${and(a.proves.map((x) => `“${x}”`))}. Then it’s at least useful.`); }

  // The ruling: does thinking pay?
  const just = justice(c); if (c.truth === 'guilty' && just.length) { const most = Math.max(...rulings(c).map((r) => r.years)), all = Math.round(50 + closeness(most, total(just))); if (all > 80) say('charges', `Ticking everything comes to ${most} years and scores ${all} out of 100. Add a tempting charge that’s wrong, or make one heavier, so piling on costs more.`); const k = c.charges.map((h) => !!h.just), run = k.lastIndexOf(true) - k.indexOf(true) + 1; if (run === just.length && just.length > 1 && just.length < c.charges.length && (k[0] || k[k.length - 1])) say('charges', 'All the right charges are together at one end of the list. Mix them in with the others.'); }
  if (!c.charges.some((h) => h.group)) say('charges', 'No two charges rule each other out. An either-or, such as murder or manslaughter, makes the player decide what really happened.'); c.charges.forEach((h, i) => { if (h.text.length > 110) say(`charges.${i}`, `What ${h.name} means takes ${h.text.length} letters. One short sentence is easier to remember.`); });
  { const right = c.referrals.find((r) => r.worth === 'right'), p = right && person(c, right.who), same = c.referrals.filter((r) => r.who !== 'nobody' && person(c, r.who)?.role === p?.role); if (p && same.length < 2) say('referrals', `${p.name} is the only ${p.role === 'state' || p.role === 'defence' ? 'lawyer' : p.role} you can send on, which points straight at them. Add another with “wrong:”.`); if (right?.who === 'nobody' && c.truth === 'innocent') say('referrals', 'The right answer is nobody. That’s fine now and then (it really was an accident), but not two days in a month.'); }

  // Remembering who’s who
  if (ours.length > 7) say('people', `${ours.length} people belong to this case alone. Past six or seven, names start to run together.`); ours.forEach((a, i) => ours.slice(0, i).forEach((b) => { const x = flat(surname(a.name)), y = flat(surname(b.name)); if (x !== y && x[0] === y[0]) say(`people.${a.id}`, `${b.name} and ${a.name} have surnames starting with the same letter. In a hurry they’re the same person: change one.`); })); for (const p of c.people) if (count(p.job) > 9) say(`people.${p.id}`, `${p.name}’s job is ${count(p.job)} words. It sits beside the name all day, so keep it to five or six.`);

  // Talk that sounds like talk
  const stiff = new Map<string, Shown[]>(); for (const s of shown) if (s.voice === 'speech' && WRITTEN.test(s.text) && !['haddad', 'lovelace', 'baek'].includes(s.who!)) stiff.set(s.who!, [...(stiff.get(s.who!) ?? []), s]); for (const [who, v] of stiff) if (v.length >= 3) say(v[0].at, `${name(who) === 'the judge' ? 'The judge' : name(who)} says things like “${v[0].text.match(WRITTEN)![0]}” ${v.length} times. People say “didn’t”, “it’s”, “can’t”. Read it aloud.`);
  const scenes: [string, Line[]][] = [...c.witnesses.map((w, i): [string, Line[]] => [`witnesses.${i}`, w.lines]), ['defendant', c.defendant.lines], ['victim', c.victim.lines], ...c.interruptions.map((n, i): [string, Line[]] => [`interruptions.${i}`, n.lines]), ...c.actions.flatMap((a, i): [string, Line[]][] => (a.kind === 'interview' ? [[`actions.${i}`, a.lines]] : [])), ...c.hearing.map((b, i): [string, Line[]] => [`hearing.${i}`, b.lines])];
  for (const [at, lines] of scenes) { lines.forEach((l, i) => { if (i > 1 && lines[i - 1].who === l.who && lines[i - 2].who === l.who) say(`${at}.lines.${i}`, `${name(l.who)} speaks three times in a row. Let somebody else get a word in.`); if (l.who === JUDGE && said(l).length > 110) say(`${at}.lines.${i}`, 'The judge says a lot here. Short questions suit you: you have all the power already.'); if (/;/.test(said(l))) say(`${at}.lines.${i}`, 'Nobody speaks in semicolons. Make it two sentences.'); });
    const seen = /^(interruptions|actions)/.test(at); if (seen && !lines.some((l) => [l, ...(l.then ?? [])].some((m) => m.feel || m.act))) say(at, 'Nobody shows a feeling here, so everybody stands still. Add one or two after a name, as in “PELL (smug): …”.'); if (seen) lines.forEach((l, i) => { if (l.who !== JUDGE && /\b(sir|ma[’']?am|madam|my lord|my lady)\b/i.test(said(l))) say(`${at}.lines.${i}`, `If “${said(l).match(/\b(sir|ma[’']?am|madam|my lord|my lady)\b/i)![0]}” means the judge, change it: you’re only ever “Your Honour” or “Judge”.`); }); }
  const once = new Map<string, string>(); for (const s of shown) if (s.voice === 'speech' && count(s.text) >= 5) { const k = flat(s.text); if (once.has(k)) say(s.at, `“${s.text}” is said twice. If it isn’t on purpose, change one.`); once.set(k, s.at); }

  // The world and its rules
  for (const s of shown) { for (const [r, why] of OURS) { const m = s.text.match(r); if (m) say(s.at, `“${m[0]}” ${why}.`); } if (/\b(rap(?:e|ed|ist)|molest\w*|sexual(?:ly)? (?:assault|abuse)\w*)\b/i.test(s.text)) say(s.at, 'Sexual violence is never in a case. Change what happened.'); if (/\b(photo(?:graph)?|picture|drawing|diagram) (attached|enclosed|below|above|overleaf)\b/i.test(s.text)) say(s.at, 'There are no pictures in the folder. Describe it in words.'); }
  for (const s of shown) if (s.voice === 'page' && /\b(is|was) (innocent|guilty)\b/i.test(s.text)) say(s.at, 'The game itself is speaking here, and it’s always right. Make sure this doesn’t say how the case ends.');
  const known = new Set(c.people.flatMap((x) => flat(x.name).split(' '))); for (const s of shown) for (const m of s.text.matchAll(/\b(?:(?:Mr|Mrs|Ms|Dr|Lt)\.?|Miss|Lieutenant|Detective|Inspector|Agent|Officer|Senator|Doctor) ([A-Z][\p{L}’'-]+)/gu)) { const n = flat(m[1].replace(/[’']s$/, '')); if (!known.has(n)) { known.add(n); say(s.at, `${m[0]} is mentioned, but isn’t in the list of people. Is that on purpose?`); } }
  const runs = new Set<string>(); for (const t of [...c.story.map((s) => s.text), ...c.county, ...Object.values(c.facts)]) { const w = flat(t).split(' '); for (let i = 0; i + 8 <= w.length; i++) runs.add(w.slice(i, i + 8).join(' ')); } for (const s of shown) { const w = flat(s.text).split(' '); for (let i = 0; i + 8 <= w.length; i++) if (runs.has(w.slice(i, i + 8).join(' '))) { say(s.at, `“${w.slice(i, i + 8).join(' ')}” is also in the hidden part of the file. Check it doesn’t give the ending away.`); break; } }
  c.interruptions.forEach((n, i) => { const r = person(c, n.who)?.role; if (r === 'witness' || r === 'family' || r === 'victim') say(`interruptions.${i}`, `${name(n.who)} walks in on the judge. A witness doing that is a once-a-month event. Is today the day?`); });
  const long = [...c.scene.map((s, i) => [`scene.${i}`, s.title, s.text.join(' ')]), ...c.evidence.map((e, i) => [`evidence.${i}`, e.title, e.text.join(' ')]), ...c.reports.map((r, i) => [`reports.${i}`, `The report by ${name(r.by)}`, r.text.join(' ')]), ...c.appeals.map((r, i) => [`appeals.${i}`, `The appeal by ${name(r.by)}`, r.text.join(' ')])]; for (const [at, what, t] of long) if (count(t) > 190) say(at, `${what} is ${count(t)} words, most of a minute. Under 150 leaves time for something else.`);
  return out;
}

/** What must be fixed, as plain sentences (empty when the case is fine). */
export const validateGavel = (p: unknown): string[] => faults(p).map((f) => f.say);
/** What's worth a second look, as plain sentences. None of it stops a case. */
export const reviewGavel = (c: GavelCase): string[] => advice(c).map((f) => f.say);
