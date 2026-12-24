// Reads a case written as plain text (docs/writing-a-case.md) and turns it into what the game plays.
// Forgiving about how it's typed: blank lines, capitals, straight or curly quotes, the order of the parts. Never about what it means: anything it doesn't understand is a sentence with a line number.
// Nothing in here needs Node, so a page can read a .case file by itself.
import { FEELINGS, GESTURES, THINGS, type Feeling, type Gesture, type Thing } from '../../src/people/directions';
import { REGULARS } from '../../src/games/gavel/cast';
import { JUDGE, type Action, type Beat, type Charge, type Evidence, type GavelCase, type GavelPerson, type Line, type Moment, type Paper, type Referral, type Role, type Side, type Talk, type Worth } from '../../src/games/gavel/data';

export interface Problem { line?: number; say: string }
export interface Parsed {
  /** As much of the case as could be read. Only finished when `problems` is empty and the checks pass. */
  c: GavelCase; problems: Problem[];
  /** Lines that still have a blank (___) to fill in. */
  blanks: number[];
  /** The line of the file something came from: lineOf('witnesses.1.lines.3'). */
  lineOf: (at: string) => number | undefined;
}
interface L { n: number; t: string }
interface Part { key: Key; n: number; rest: string; body: L[] }
type Key = 'summary' | 'people' | 'facts' | 'scene' | 'evidence' | 'witness' | 'defendant' | 'victim' | 'report' | 'appeal' | 'interruption' | 'action' | 'hearing' | 'charges' | 'referral' | 'story' | 'county';

/** What each part may be called. The first name is the one the guide uses. */
const PARTS: Record<Key, string[]> = {
  summary: ['Summary', 'The summary'], people: ['People', 'Cast'], facts: ['Facts', 'The facts'], scene: ['Scene', 'The scene'], evidence: ['Evidence'], witness: ['Witness', 'Witnesses'], defendant: ['Defendant', 'The defendant'], victim: ['Victim', 'The victim'], report: ['Report', 'Reports'], appeal: ['Appeal', 'Appeals'], interruption: ['Interruption'], action: ['Action'],
  hearing: ['Hearing', 'The hearing'], charges: ['Charges'], referral: ['If not guilty', 'Referral', 'Referrals', 'Who next'], story: ['What happened', 'What really happened'], county: ['What the county said', 'What the county thought', 'County'],
};
const ONCE: Key[] = ['summary', 'people', 'facts', 'scene', 'evidence', 'defendant', 'victim', 'hearing', 'charges', 'referral', 'story', 'county'];
/** Other ways of saying a direction, so a writer needn't look the word up. */
const MEANS: Record<string, Feeling | Gesture> = { sad: 'grief', grieving: 'grief', scared: 'fear', afraid: 'fear', frightened: 'fear', nervous: 'tense', worried: 'tense', shocked: 'shock', relieved: 'relief', tired: 'weary', ashamed: 'shame', proud: 'smug', furious: 'angry', disgusted: 'contempt', triumphant: 'triumph', begging: 'pleading', 'shakes-head': 'shake', 'shake-head': 'shake', 'look-at-watch': 'check-watch', 'arms-folded': 'fold-arms', 'clears-throat': 'cough', 'clear-throat': 'cough', 'hand-on-heart': 'hand-to-chest', 'hand-on-chest': 'hand-to-chest', 'open-arms': 'open-hands', 'raise-hand': 'raise-finger', 'hands-over': 'hand-over', 'leans-in': 'lean-in' };

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘']/g, "'").trim();
export const slug = (s: string) => plain(s).replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/^(?=\d)/, 'n');
/** Curly quotes, one kind of dash, one kind of dots. Straight ones are fine to type. */
export const tidy = (s: string) => s.replace(/\s+/g, ' ').trim().replace(/\.\.\./g, '…').replace(/\s*--+\s*/g, ' — ').replace(/(^|[\s([—“])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s([—“])'(?!\d|tis\b|em\b|til\b|cause\b)/gi, '$1‘').replace(/'/g, '’');
/** How many letters have to change to turn one word into another. */
function apart(a: string, b: string): number { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; }
/** The one that was probably meant, or null. */
export const nearest = (word: string, among: readonly string[]) => { const w = plain(word), best = among.map((a) => [apart(w, plain(a)), a] as const).sort((x, y) => x[0] - y[0])[0]; return best && best[0] <= Math.max(1, Math.floor(w.length / 3)) ? best[1] : null; };
const maybe = (word: string, among: readonly string[], show = (s: string) => s) => { const n = nearest(word, among); return n ? ` Did you mean “${show(n)}”?` : ''; };
const BLANK = /_{3,}/;

export function parseCase(source: string, id: string): Parsed {
  const problems: Problem[] = [], lines = new Map<string, number>(), blanks: number[] = [], bad = (line: number | undefined, say: string) => { problems.push({ line, say }); }, mark = (at: string, n: number) => { if (!lines.has(at)) lines.set(at, n); };
  const lineOf = (at: string) => { for (let k = at; k; k = k.includes('.') ? k.slice(0, k.lastIndexOf('.')) : '') if (lines.has(k)) return lines.get(k); return undefined; };
  const c = { v: 1, id: slug(id), title: '', place: '', summary: [], truth: '', people: [], scene: [], evidence: [], witnesses: [], defendant: undefined, victim: undefined, reports: [], appeals: [], interruptions: [], actions: [], hearing: [], charges: [], referrals: [], facts: {}, story: [], county: [] } as unknown as GavelCase;

  // ————— into parts —————
  const parts: Part[] = []; let now: Part | null = null;
  source.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, i) => {
    const t = raw.trim(), n = i + 1; if (t.startsWith('//')) return; if (BLANK.test(t)) blanks.push(n);
    const h = t.match(/^(#{1,2})(?!#)\s*(.*)$/); if (!h) { if (now) now.body.push({ n, t }); else if (t) top(n, t); return; }
    const name = h[2].trim(); if (h[1] === '#') { const part = !c.title && /\bv(s|ersus)?\.?\s/i.test(name) ? null : keyOf(name); if (!part) { if (c.title) bad(n, 'There are two titles. A file holds one case.'); c.title = tidy(name).replace(/\s+v(s|ersus)?\.?\s+/i, ' v. '); mark('title', n); return; } }
    const part = keyOf(name); if (!part) { bad(n, `There’s no part called “${name}”.${maybe(name.split(/[:,]/)[0], Object.values(PARTS).flat())} The parts are: ${Object.values(PARTS).map((v) => v[0]).join(', ')}.`); now = { key: 'summary', n: -1, rest: '', body: [] }; return; }   // read past it, so one wrong heading is one problem
    if (ONCE.includes(part.key) && parts.some((x) => x.key === part.key)) bad(n, `There are two parts called “${PARTS[part.key][0]}”. Join them together.`); now = { ...part, n, body: [] }; parts.push(now);
  });
  function keyOf(name: string): { key: Key; rest: string } | null { const w = plain(name); let best: { key: Key; rest: string; long: number } | null = null; for (const [key, names] of Object.entries(PARTS) as [Key, string[]][]) for (const x of names) if (w.startsWith(plain(x)) && !/^[a-z]/.test(w.slice(x.length)) && x.length > (best?.long ?? 0)) best = { key, rest: name.slice(x.length).trim(), long: x.length }; return best; }
  function top(n: number, t: string) {
    const m = t.match(/^([\p{L} ]+?)\s*:\s*(.*)$/u), k = m ? plain(m[1]) : ''; if (k === 'place') { c.place = tidy(m![2]); mark('place', n); return; }
    if (k === 'truth') { mark('truth', n); const v = plain(m![2]); if (v === 'guilty') c.truth = 'guilty'; else if (v === 'innocent' || v === 'not guilty') c.truth = 'innocent'; else if (!BLANK.test(t)) bad(n, `“truth” is either guilty or innocent, not “${m![2]}”.`); return; }
    bad(n, m ? `Only “place:” and “truth:” go at the top, not “${m[1]}:”.${maybe(k, ['place', 'truth'])}` : `“${t.slice(0, 40)}${t.length > 40 ? '…' : ''}” isn’t in any part. Put it under a heading, such as “## Summary”.`);
  }
  const all = (key: Key) => parts.filter((x) => x.key === key), one = (key: Key) => all(key)[0] as Part | undefined, text = (x?: Part) => (x?.body ?? []).filter((l) => l.t);
  for (const key of Object.keys(PARTS) as Key[]) { const x = one(key); if (x) mark(({ witness: 'witnesses', report: 'reports', appeal: 'appeals', interruption: 'interruptions', action: 'actions', referral: 'referrals' } as Partial<Record<Key, string>>)[key] ?? key, x.n); }

  // ————— people and facts, which everything else refers to —————
  const ROLES: Record<string, Role> = { defendant: 'defendant', accused: 'defendant', victim: 'victim', family: 'family', 'victim\'s family': 'family', witness: 'witness', investigator: 'investigator', detective: 'investigator', state: 'state', prosecutor: 'state', defence: 'defence', defense: 'defence', 'defence lawyer': 'defence', 'defense lawyer': 'defence', lawyer: 'defence', official: 'official' };
  const guess = (r: Role): Side => (r === 'defendant' || r === 'defence' ? 'defence' : 'state');
  for (const { n, t } of text(one('people'))) {
    const cut = t.replace(/^[-•]\s+/, '').split('|'), colon = cut[0].indexOf(':'), front = (colon < 0 ? cut[0] : cut[0].slice(0, colon)).split(',').map((v) => v.trim()).filter(Boolean), about = colon < 0 ? '' : tidy(cut[0].slice(colon + 1)), pid = slug(front[0] ?? ''), known = REGULARS.find((r) => r.id === pid); if (!pid) { bad(n, 'This line has no id. Write “pell, witness: Conrad Pell, 51, finance chief”.'); continue; } mark(`people.${pid}`, n);
    if (cut.length > 2) bad(n, `${pid}’s line has more than one |. Use one, between who they are and what they look like.`);
    let role: Role | undefined, side: Side | undefined, dead = false, bail = false; for (const w of front.slice(1).map((v) => plain(v))) { if (w === 'dead') dead = true; else if (/^(on |out on )?bail$/.test(w)) bail = true; else if (/^for the (defen[cs]e|state)$|^(defen[cs]e|state) side$/.test(w)) side = /state/.test(w) ? 'state' : 'defence'; else if (ROLES[w]) role = ROLES[w]; else bad(n, `“${w}” isn’t something a person can be here.${maybe(w, Object.keys(ROLES))} After the id you can say: defendant, victim, family, witness, investigator, state, defence, official, dead, on bail, for the defence.`); }
    if (known && !about) { c.people.push({ id: pid, role: role ?? known.role, name: known.name, job: known.job, side: side ?? (role ? guess(role) : known.side), look: known.look }); continue; } if (known) { bad(n, `“${pid}” is one of the regulars (${known.name}), who bring their own name, job and look. Write just “${pid}”, or use another id.`); continue; }
    if (!about) { bad(n, `“${front[0]}” isn’t one of the regulars, so say who they are: “${pid}, witness: Their Name, 40, their job | what they look like”.${maybe(pid, REGULARS.map((r) => r.id))}`); continue; }
    const bits = about.split(',').map((v) => v.trim()).filter(Boolean), at = bits.findIndex((v) => /^\d{1,3}$/.test(v)), name = (at > 0 ? bits.slice(0, at) : bits.slice(0, 1)).join(', '), job = (at > 0 ? bits.slice(at + 1) : bits.slice(1)).join(', '), age = at > 0 ? Number(bits[at]) : undefined; role ??= 'witness'; const post = job.charAt(0).toUpperCase() + job.slice(1); let look = cut[1] ? cut[1].replace(/\s+/g, ' ').trim() : '';
    // Their age needn't be said twice
    if (look && age && !/(^|,)\s*(((early|mid|late) )?\d0s|(aged )?\d\d( years old)?|(very )?old|young|middle[ -]aged|elderly|ancient)\s*(,|$)/i.test(look)) look = look.replace(/^([^,]+)(,|$)/, `$1, ${age}$2`).replace(/^(?!(woman|man|lady|gentleman)\b)(.*)$/i, '$2');
    c.people.push({ id: pid, role, name, job: post, ...(age ? { age } : {}), side: side ?? guess(role), ...(look && !dead ? { look } : {}), ...(dead ? { dead: true as const } : {}), ...(bail ? { bail: true as const } : {}) } satisfies GavelPerson);
  }
  for (const { n, t } of text(one('facts'))) { const m = t.replace(/^[-•]\s+/, '').match(/^([^:]{1,40}?)\s*:\s*(.+)$/); if (!m) { bad(n, 'Each fact is a short name, a colon and a sentence: “alive: Renner was alive when she left him.”'); continue; } const k = slug(m[1]); if (c.facts[k]) bad(n, `There are two facts called “${k}”. Change one.`); c.facts[k] = tidy(m[2]); mark(`facts.${k}`, n); }

  // ————— names —————
  const TITLE = /^(mr|mrs|ms|miss|dr|doctor|lt|lieutenant|det|detective|insp|inspector|agent|officer|senator)\.?\s+/;
  /** Finds somebody by id, first name, surname or whole name. A regular who wasn't listed is added. */
  function find(raw: string): string | null {
    const w = plain(raw).replace(TITLE, '').replace(/\.$/, ''), s = slug(w); if (!w) return null; if (['judge', 'you', 'your honour', 'your honor'].includes(plain(raw))) return JUDGE;
    const by = <T extends { id: string; name: string }>(from: T[]) => { const same = from.filter((x) => x.id === s); if (same.length) return same[0]; const m = from.filter((x) => { const full = plain(x.name).replace(TITLE, ''); return full === w || full.split(' ')[0] === w || full.split(' ').pop() === w; }); return m.length === 1 ? m[0] : null; };
    const here = by(c.people); if (here) return here.id; const r = by(REGULARS); if (!r) return null; c.people.push({ id: r.id, role: r.role, name: r.name, job: r.job, side: r.side, look: r.look }); return r.id;
  }
  const everyone = () => [...c.people.map((x) => x.id), ...REGULARS.map((r) => r.id)];
  /** Nobody we know is "?", so the rest of the case can still be checked. */
  const who = (raw: string | undefined, n: number): string => { if (!raw) return '?'; const f = find(raw); if (f) return f; if (BLANK.test(raw)) return '?'; bad(n, `Nobody called “${raw}” is in the list of people.${maybe(raw, everyone())} Add them under “## People”, or fix the spelling.`); return '?'; };

  // ————— headings —————
  /** [alive, wrist] anywhere in a heading: the facts this part gives away. */
  const gives = (t: string, n: number): { rest: string; proves?: string[] } => { const ids: string[] = []; const rest = t.replace(/\[([^\]]*)\]/g, (_, v: string) => { for (const x of v.replace(/^\s*(proves|gives away|facts?)\s*:/i, '').split(',').map((y) => y.trim()).filter(Boolean)) { const k = slug(x); if (c.facts[k]) ids.push(k); else if (!BLANK.test(x)) bad(n, `“${x}” isn’t one of the facts.${maybe(x, Object.keys(c.facts))} The facts are: ${Object.keys(c.facts).join(', ') || 'none yet (add a “## Facts” part)'}.`); } return ' '; }).replace(/\s+/g, ' ').trim(); return { rest, ...(ids.length ? { proves: [...new Set(ids)] } : {}) }; };
  interface Head { subject?: string; asks?: string; by?: string; with: string[]; worth?: Worth; leans?: string; at?: number; carries?: Thing; proves?: string[] }
  /** Reads "revealing: nadia, with roque, by reyes" in any order. */
  function head(raw: string, n: number): Head {
    const { rest, proves } = gives(raw, n), h: Head = { with: [], ...(proves ? { proves } : {}) }; let s = rest.replace(/(\d{1,2}):(\d\d)(\s*(left|to go))?/, (_, a, b) => { h.at = Number(a) * 60 + Number(b); return ','; });
    s = s.replace(/:/g, ',').replace(/(?:^|[\s,]+)(asked|questioned|interviewed) by\s+/gi, ',@asks ').replace(/(?:^|[\s,]+)with\s+/gi, ',@with ').replace(/(?:^|[\s,]+)by\s+/gi, ',@by ').replace(/(?:^|[\s,]+)(carrying|holding)\s+/gi, ',@has '); let last = '';
    for (const w of s.split(',').map((v) => v.trim()).filter(Boolean)) { const m = w.match(/^@(\w+)\s+(.*)$/), k = m?.[1] ?? '', v = m?.[2] ?? w, low = plain(v).replace(/^(a|an|the|some|his|her|their)\s+/, '');
      if (k === 'asks') h.asks = v; else if (k === 'by') h.by = v; else if (k === 'with' || (!k && last === 'with' && h.subject)) { h.with.push(...v.split(/\s+and\s+|\s*&\s*/i)); last = 'with'; continue; } else if (k === 'has') { const t = THINGS.find((x) => x === low || `${x}s` === low || x === `${low}s`); if (t) h.carries = t; else bad(n, `Nobody can carry “${v}”.${maybe(low, THINGS)} Choose from: ${THINGS.join(', ')}.`); }
      else if (['revealing', 'useful', 'thin'].includes(low)) h.worth = low as Worth; else if (['guilty', 'innocent', 'unsure', 'not guilty', 'not sure', 'undecided'].includes(low)) h.leans = low === 'not guilty' ? 'innocent' : low === 'guilty' || low === 'innocent' ? low : 'unsure'; else if (!h.subject) h.subject = v; else bad(n, `I don’t know what “${v}” means in this heading.`); last = k; }
    return h;
  }

  // ————— text —————
  /** Lines joined into paragraphs, with a blank line between them. Quoted lines (> …) are a paragraph each. */
  function paragraphs(body: L[], at: string): string[] { const out: string[] = []; let open = false; for (const { n, t } of body) { if (!t) { open = false; continue; } const q = t.startsWith('>'), v = q ? t.replace(/^>\s*/, '') : t; if (!v) { open = false; continue; } if (open && !q) out[out.length - 1] += ` ${v}`; else { mark(`${at}.${out.length}`, n); out.push(v); } open = !q; } return out.map(tidy); }
  /** (smug, adjust-tie): a feeling, something done, or both. */
  function direction(raw: string, n: number): Pick<Moment, 'feel' | 'act'> { const out: Pick<Moment, 'feel' | 'act'> = {}; for (const w of raw.split(/,|\band\b/).map((v) => v.trim()).filter(Boolean)) { if (BLANK.test(w)) continue; const k = plain(w).replace(/['.]/g, '').replace(/\s+/g, '-'), bare = k.replace(/-(his|her|their)-/g, '-').replace(/(?<=[a-z]{2})s(?=-|$)/g, ''), hit = [k, bare].map((v) => (FEELINGS as readonly string[]).includes(v) || (GESTURES as readonly string[]).includes(v) ? v : MEANS[v]).find(Boolean) as string | undefined;
    if (!hit) bad(n, `“(${w})” isn’t a feeling or a gesture anybody knows, and in speech that’s all round brackets are for.${maybe(k, [...FEELINGS, ...GESTURES])} Feelings: ${FEELINGS.join(', ')}. Gestures: ${GESTURES.join(', ')}.`); else if ((FEELINGS as readonly string[]).includes(hit)) { if (out.feel) bad(n, `One feeling at a time: “${raw}” has two.`); out.feel = hit as Feeling; } else { if (out.act) bad(n, `One gesture at a time: “${raw}” has two.`); out.act = hit as Gesture; } } return out; }
  /** "NAME (feeling, gesture): words", with more directions wherever something changes. */
  function script(body: L[], at: string): Line[] {
    const raw: { n: number; who: string; dir?: string; t: string }[] = []; for (const { n, t } of body) { if (!t) continue; const m = t.match(/^(\p{L}[\p{L}\p{N}.'’ -]{0,30}?)\s*(?:\(([^()]*)\))?\s*:\s*(.*)$/u);
      if (m && m[1].split(' ').length <= 3) { const f = find(m[1]); if (!f && !BLANK.test(m[1])) bad(n, `Nobody called “${m[1]}” is in the list of people.${maybe(m[1], everyone(), (s) => s.toUpperCase())} ${raw.length ? 'If nobody new is speaking, join this to the line above.' : 'Add them under “## People”, or fix the spelling.'}`); raw.push({ n, who: f ?? '?', dir: m[2], t: m[3] }); } else if (raw.length) raw[raw.length - 1].t += ` ${t}`; else bad(n, `Who says this? Start the line with a name and a colon: “JUDGE: ${t.slice(0, 30)}…”`); }
    return raw.map((r, i): Line => { mark(`${at}.lines.${i}`, r.n); const beats: Moment[] = [], open = r.dir !== undefined ? direction(r.dir, r.n) : {}; let rest = r.t, dir = open;
      for (let m; (m = rest.match(/\(([^()]*)\)/)); rest = rest.slice(m.index! + m[0].length)) { const before = tidy(rest.slice(0, m.index)), next = direction(m[1], r.n); if (before) beats.push({ text: before, ...dir }); dir = before ? next : { ...dir, ...next }; } const end = tidy(rest); if (end) beats.push({ text: end, ...dir }); else if (beats.length && (dir.feel || dir.act) && dir !== open) bad(r.n, 'A direction at the end of a line has nothing after it. Put it in front of the words it belongs to.');
      if (!beats.length) { bad(r.n, `${r.who === JUDGE ? 'The judge' : r.who} has no words here. Put what they say after the colon.`); beats.push({ text: '…' }); } const [first, ...then] = beats; return { who: r.who, ...first, ...(then.length ? { then } : {}) }; });
  }
  /** Splits a part at its ### headings. */
  const pages = (x: Part | undefined, how: string): Part[] => { const out: Part[] = []; for (const l of x?.body ?? []) { const m = l.t.match(/^###+\s*(.*)$/); if (m) out.push({ key: x!.key, n: l.n, rest: m[1], body: [] }); else if (out.length) out[out.length - 1].body.push(l); else if (l.t) bad(l.n, `This needs a heading above it. ${how}`); } return out; };
  for (const key of ['summary', 'witness', 'defendant', 'victim', 'report', 'appeal', 'interruption', 'action', 'county'] as Key[]) for (const x of all(key)) x.body = x.body.filter((l) => { if (!/^###/.test(l.t)) return true; bad(l.n, `A heading with ### only works under Scene, Evidence and Hearing. Did you mean ##?`); return false; });

  // ————— the folder —————
  c.summary = paragraphs(one('summary')?.body ?? [], 'summary');
  c.scene = pages(one('scene'), 'Write “### The stairwell” first.').map((x, i): Paper => { const at = `scene.${i}`, { rest, proves } = gives(x.rest, x.n); mark(at, x.n); return { title: tidy(rest), text: paragraphs(x.body, `${at}.text`), ...(proves ? { proves } : {}) }; });
  c.evidence = pages(one('evidence'), 'Write “### glass: The champagne glass, by farro” first.').map((x, i): Evidence => { const at = `evidence.${i}`, { rest, proves } = gives(x.rest, x.n); mark(at, x.n); const m = rest.match(/^(?:([a-z][a-z0-9-]*)\s*:\s*)?(.*?)(?:,?\s+(?:written up |described )?by\s+([^,]+))?$/)!, title = tidy(m[2]).replace(/,$/, ''); if (!m[3]) bad(x.n, `Say who wrote this up: “### ${rest}, by farro”.`); return { id: m[1] ?? (slug(title.replace(/^(the|a|an|his|her|their)\s+/i, '')) || `e${i + 1}`), title, by: who(m[3], x.n), text: paragraphs(x.body, `${at}.text`), ...(proves ? { proves } : {}) }; });
  const talk = (x: Part, at: string, stand?: string): Talk => { const h = head(x.rest, x.n); lines.set(at, x.n); if (!h.asks) bad(x.n, `Say who asks the questions: “## ${PARTS[x.key][0]}${h.subject ? `: ${h.subject}` : ''}, asked by farro”.`); const w = h.subject ? who(h.subject, x.n) : stand ?? '?'; if (w === '?' && !h.subject) bad(x.n, `Say who’s being interviewed: “## ${PARTS[x.key][0]}: pell, asked by farro”.`); return { who: w, asks: who(h.asks, x.n), lines: script(x.body, at), ...(h.proves ? { proves: h.proves } : {}) }; };
  const of = (...roles: Role[]) => c.people.filter((x) => !x.dead && roles.includes(x.role)); all('witness').forEach((x, i) => c.witnesses.push(talk(x, `witnesses.${i}`)));
  { const d = one('defendant'), v = one('victim'), kin = of('victim')[0] ?? (of('family').length === 1 ? of('family')[0] : undefined); if (d) c.defendant = talk(d, 'defendant', of('defendant')[0]?.id); if (v) c.victim = talk(v, 'victim', kin?.id); }
  all('report').forEach((x, i) => { const at = `reports.${i}`, h = head(x.rest, x.n); lines.set(at, x.n); if (!h.leans) bad(x.n, `Say which way ${h.subject ?? 'the report'} leans: “## Report: ${h.subject ?? 'farro'}, guilty” (or innocent, or unsure).`); if (!h.subject && !h.by) bad(x.n, 'Say whose report it is: “## Report: farro, guilty”.'); c.reports.push({ by: who(h.subject ?? h.by, x.n), leans: (h.leans ?? 'unsure') as 'unsure', text: paragraphs(x.body, `${at}.text`), ...(h.proves ? { proves: h.proves } : {}) }); });
  all('appeal').forEach((x, i) => { const at = `appeals.${i}`, h = head(x.rest, x.n); lines.set(at, x.n); if (!h.subject && !h.by) bad(x.n, 'Say whose appeal it is: “## Appeal: vail”.'); const by = who(h.subject ?? h.by, x.n); c.appeals.push({ by, side: c.people.find((p) => p.id === by)?.side ?? 'state', text: paragraphs(x.body, `${at}.text`), ...(h.proves ? { proves: h.proves } : {}) }); });
  all('interruption').forEach((x, i) => { const at = `interruptions.${i}`, h = head(x.rest, x.n); lines.set(at, x.n); if (h.at === undefined) bad(x.n, `Say when the door opens, as time left on the clock: “## Interruption 3:40: ${h.subject ?? 'lovelace'}”.`); if (!h.subject) bad(x.n, 'Say who comes in: “## Interruption 3:40: lovelace”.');
    const k = x.body.findIndex((l) => /^leaves?\s*:/i.test(l.t)), before = k < 0 ? x.body : x.body.slice(0, k), after = k < 0 ? [] : x.body.slice(k + 1); let leaves: Paper | undefined; if (k >= 0) { const l = x.body[k], g = gives(l.t.replace(/^leaves?\s*:\s*/i, ''), l.n); mark(`${at}.leaves`, l.n); leaves = { title: tidy(g.rest), text: paragraphs(after, `${at}.leaves.text`), ...(g.proves ? { proves: g.proves } : {}) }; if (!leaves.text.length) bad(l.n, 'Write what’s on the page they leave, on the lines after this one: “> One page, photocopied.”'); } else { const q = x.body.find((l) => l.t.startsWith('>')); if (q) { bad(q.n, 'This is on a page, but nobody left one. Put “leaves: A page of the ledger” above it.'); before.splice(0, before.length, ...before.filter((l) => !l.t.startsWith('>'))); } }
    c.interruptions.push({ at: h.at ?? 0, who: who(h.subject, x.n), ...(h.carries ?? (leaves && 'papers') ? { carries: h.carries ?? 'papers' } : {}), lines: script(before, at), ...(leaves ? { leaves } : {}), ...(h.proves ? { proves: h.proves } : {}) }); });

  // ————— the Actions, always listed people first and in the order of the lists, so the order says nothing about which are any good —————
  const thing = (raw: string): string | null => { const s = slug(raw), hit = c.evidence.filter((e) => e.id === s || slug(e.title) === s); if (hit.length) return hit[0].id; const part = c.evidence.filter((e) => e.id.split('-').includes(s) || slug(e.title).split('-').includes(s)); return part.length === 1 ? part[0].id : null; };
  const doing = all('action').map((x) => { const h = head(x.rest, x.n), s = h.subject ?? ''; if (!s) bad(x.n, 'Say who or what this Action is about: “## Action, revealing: nadia”.'); const exact = c.evidence.some((e) => e.id === slug(s)), p = exact ? null : find(s), e = p ? null : thing(s); if (s && !p && !e && !BLANK.test(s)) bad(x.n, `“${s}” is neither a person nor a piece of evidence.${maybe(s, [...everyone(), ...c.evidence.map((v) => v.id)])}`); return { x, h, p, e }; });
  const place = (d: (typeof doing)[number]) => (d.p ? c.people.findIndex((v) => v.id === d.p) : d.e ? 1000 + c.evidence.findIndex((v) => v.id === d.e) : 9999); doing.sort((a, b) => place(a) - place(b)).forEach(({ x, h, p, e }) => {
    if (!p && !e) return; const i = c.actions.length, at = `actions.${i}`; lines.set(at, x.n); const worth = h.worth ?? 'useful', extra = h.proves ? { proves: h.proves } : {}; let a: Action;
    if (p) { if (h.by) bad(x.n, `An interview is always yours, so it needs no “by ${h.by}”. For somebody else in the room, write “with ${h.by}”.`); a = { kind: 'interview', of: p, worth, with: h.with.map((w) => who(w, x.n)).filter((w) => w !== '?'), lines: script(x.body, at), ...extra }; } else a = { kind: 'evidence', of: e!, worth, by: h.by ? who(h.by, x.n) : c.evidence.find((v) => v.id === e)!.by, text: paragraphs(x.body, `${at}.text`), ...extra }; c.actions.push(a); });

  // ————— the hearing and the ruling —————
  pages(one('hearing'), 'Write “### Charges: vail” first.').forEach((x) => { const at = `hearing.${c.hearing.length}`, m = plain(x.rest).match(/^(charges|witness|argument|last words?)(?![a-z])/); if (!m) { bad(x.n, `“${x.rest}” isn’t part of a hearing.${maybe(x.rest.split(/[:,]/)[0], ['Charges', 'Witness', 'Argument', 'Last word'])} Use Charges, Witness, Argument or Last word, then a name: “### Witness: pell”.`); return; }
    const kind = (m[1].startsWith('last') ? 'last' : m[1]) as Beat['kind'], h = head(x.rest.slice(m[1].length), x.n); mark(at, x.n); const w = h.subject ? who(h.subject, x.n) : kind === 'last' ? of('defendant')[0]?.id : kind === 'charges' ? of('state')[0]?.id : undefined; if (!w && !h.subject) bad(x.n, `Say who: “### ${x.rest.replace(/:$/, '')}: ${kind === 'witness' ? 'pell' : 'roque'}”.`); c.hearing.push({ kind, who: w ?? '?', lines: script(x.body, at), ...(h.proves ? { proves: h.proves } : {}) }); });
  for (const { n, t } of text(one('charges'))) {
    const m = t.replace(/^[-•]\s+/, '').match(/^(or\s+)?(\*?)\s*(\d+(?:\.\d+)?|life)\s*(?:years?\b)?\s*(\*?)\s*([^:]*?)\s*(\*?)\s*(?::\s*(.*))?$/i); if (!m || !m[5]) { bad(n, 'Each charge is the years, then its name, a colon and what it means: “30 Murder: She meant to kill him.” Put “or” in front if it replaces the one above, and * after the years if the county would convict.'); continue; }
    const name = tidy(m[5]), i = c.charges.length, prev = c.charges[i - 1], h: Charge = { id: slug(name) || `charge-${i + 1}`, name, years: m[3].toLowerCase() === 'life' ? 'life' : Number(m[3]), text: tidy(m[7] ?? ''), ...(m[2] || m[4] || m[6] ? { just: true as const } : {}) }; mark(`charges.${i}`, n); if (m[1]) { if (!prev) bad(n, 'The first charge can’t start with “or”: there’s nothing above it to replace.'); else h.group = prev.group ??= prev.id; } c.charges.push(h);
  }
  const picked = new Map<string, Referral['worth']>(); for (const { n, t } of text(one('referral'))) { const m = t.replace(/^[-•]\s+/, '').match(/^(right|fair|wrong)\s*:\s*(.*)$/i); if (!m) { bad(n, 'Write “right: pell”, “fair: nobody” or “wrong: ilse”.'); continue; } for (const w of m[2].split(/,|\s+and\s+/).map((v) => v.trim()).filter(Boolean)) { const p = ['nobody', 'no one', 'noone'].includes(plain(w)) ? 'nobody' : who(w, n); if (p === '?') continue; if (picked.has(p)) bad(n, `“${w}” is there twice under “If not guilty”.`); picked.set(p, m[1].toLowerCase() as Referral['worth']); } }
  // Everybody it could sensibly be is offered, in the order of the list of people, so the right one never stands out
  if (one('referral')) { for (const p of of('victim', 'family', 'witness')) if (!picked.has(p.id)) picked.set(p.id, 'wrong'); if (!picked.has('nobody')) picked.set('nobody', 'wrong'); const row = (x: string) => (x === 'nobody' ? 9999 : c.people.findIndex((p) => p.id === x)); c.referrals = [...picked].sort((a, b) => row(a[0]) - row(b[0])).map(([w, worth]) => ({ who: w, worth })); }

  // ————— after it's over —————
  for (const { n, t } of text(one('story'))) { const v = t.replace(/^[-•]\s+/, ''), m = v.match(/^([^|]+?)\s*\|\s*(.+)$/) ?? v.match(/^(\d{1,2}:\d\d)\s*[:,–—-]?\s+(.+)$/); if (!m) { bad(n, 'Write the time, then |, then what happened: “21:52 | She opened the stairwell door.”'); continue; } mark(`story.${c.story.length}`, n); c.story.push({ when: tidy(m[1]), text: tidy(m[2]) }); }
  c.county = paragraphs(one('county')?.body ?? [], 'county');
  return { c, problems: problems.sort((a, b) => (a.line ?? 0) - (b.line ?? 0)), blanks, lineOf };
}
