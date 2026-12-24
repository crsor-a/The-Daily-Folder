// npm run case …: the whole kit for writing a day of Gavel. scripts/case.mjs starts it; docs/writing-a-case.md explains it.
import fs from 'node:fs';
import path from 'node:path';
import { advice, clock, count, faults, folder, isCase, nameOf, type Fault } from '../../src/games/gavel/check';
import { regular } from '../../src/games/gavel/cast';
import type { GavelCase } from '../../src/games/gavel/data';
import { STEPS } from '../../src/games/gavel/logic';
import { across } from './across';
import { lineup, looks } from './looks';
import { nearest, parseCase, type Parsed } from './parse';
import { answer, factMap, readThrough, time, words, wrap } from './read';
import { blank, idFor, putGame } from './write';

const HELP = `Writing a day of Gavel. The guide is docs/writing-a-case.md.

  npm run case new "The Continental States v. Nadia Voss"     a new file to fill in (add: innocent)
  npm run case check voss          what's wrong with it, and what could be better
  npm run case check               the same for every case, and whether they lean
  npm run case read voss           the whole case as a player meets it, with the answers last
  npm run case look voss           an address that shows everybody in it, side by side
  npm run case play voss           an address that plays it (add a moment: info, hearing…)
  npm run case build voss 2027-01-14     puts it in that day's file (or: default)`;
const HOST = 'http://localhost:5173', SERVER = '(Needs the dev server: npm run dev)';

/** Everything known about one case: what must be fixed, what could be better, and where. */
export interface Checked { p: Parsed; must: { line?: number; say: string }[]; could: { line?: number; say: string }[] }
export function check(source: string, id: string): Checked {
  const p = parseCase(source, id), at = (f: Fault) => ({ line: p.lineOf(f.at), say: f.say }), tidy = (v: { line?: number; say: string }[]) => v.filter((x, i) => v.findIndex((y) => y.line === x.line && y.say === x.say) === i).sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
  if (p.blanks.length) return { p, must: tidy([...p.problems, { line: p.blanks[0], say: `${p.blanks.length === 1 ? 'There’s 1 line' : `There are ${p.blanks.length} lines`} with a blank (___) still to fill in. This is the first. The other checks wait until they’re gone.` }]), could: [] };
  // Something that couldn't be read often breaks a rule as well, and a name nobody knows ("?") echoes through the rest. Saying it once is enough
  const named = new Set(p.problems.map((x) => x.line)), whole = isCase(p.c), seen = whole ? looks(p.c) : { faults: [], advice: [] };
  const must = tidy([...p.problems, ...[...faults(p.c), ...seen.faults].map(at).filter((x) => (!x.line || !named.has(x.line)) && !x.say.includes('“?”'))]), copied = new Set(must.filter((x) => x.say.includes('word for word')).map((x) => x.line));
  return { p, must, could: whole ? tidy([...advice(p.c), ...seen.advice].map(at)).filter((x) => !(copied.has(x.line) && x.say.includes('hidden part'))) : [] };
}

export interface World { root: string; out: (s: string) => void; env?: Record<string, string | undefined> }
export function run(args: string[], { root, out, env = {} }: World): number {
  const dir = path.join(root, 'cases'), days = path.join(root, 'public/days'), ids = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.case')).map((f) => f.slice(0, -5)).sort() : []), [verb, ...rest] = args.filter((a) => a !== '--all' && a !== 'all'), everything = args.length > args.filter((a) => a !== '--all' && a !== 'all').length || env.npm_config_all === 'true';
  /** A case by its id, or by the path of any .case file. */
  const open = (name?: string): { id: string; file: string; source: string } | null => {
    if (!name) { out(`Which case? ${ids().length ? `There are: ${ids().join(', ')}.` : 'There are none yet. Start one with: npm run case new "The Continental States v. …"'}`); return null; }
    const id = path.basename(name).replace(/\.case$/, ''), file = [path.join(dir, `${id}.case`), path.resolve(root, name)].find((f) => f.endsWith('.case') && fs.existsSync(f)); if (file) return { id, file, source: fs.readFileSync(file, 'utf8') };
    const near = nearest(id, ids()); out(`There’s no case called “${name}”.${near ? ` Did you mean “${near}”?` : ''} ${ids().length ? `There are: ${ids().join(', ')}.` : 'There are none yet.'}`); return null;
  };
  const list = (title: string, v: { line?: number; say: string }[]) => { if (!v.length) return; out(`\n  ${title}`); for (const x of v) out(wrap(`${(x.line ? `line ${x.line}` : '').padEnd(9)} ${x.say}`, '  ', ' '.repeat(12))); };
  const report = (id: string, k: Checked) => {
    out(`\n${k.p.c.title || id}  (${id}.case)`); list('MUST FIX', k.must); list('WORTH A LOOK', k.could); if (k.must.length) { if (!k.p.blanks.length) glance(k.p.c); out(`\n  ${k.must.length} to fix.`); } else { glance(k.p.c); out(`\n  Nothing to fix.${k.could.length ? ` ${k.could.length} worth a look.` : ''}`); }
  };
  const glance = (c: GavelCase) => { if (!isCase(c)) return; const f = folder(c), all = f.reduce((t, x) => t + x.words, 0), w = (k: string) => c.actions.filter((a) => a.worth === k).length; out(['\n  AT A GLANCE', `  Folder       ${words(all)} words, ${time(all)} to read them all, and the player has 5:00`, `               ${f.map((x) => `${x.tab} ${x.words}`).join(' · ')}`, `  First page   ${c.summary.reduce((t, x) => t + count(x), 0)} words`, `  Interrupted  ${c.interruptions.map((n) => `${clock(n.at)} ${nameOf(c, n.who)}`).join(' · ')}`, `  Actions      ${c.actions.length}: ${w('revealing')} revealing, ${w('useful')} useful, ${w('thin')} thin`, `  The answer   ${answer(c).trim()}`, '  Facts', factMap(c)].join('\n')); };

  switch (verb) {
    case 'new': {
      const truth = rest.length > 1 && /^(guilty|innocent)$/i.test(rest[rest.length - 1]) ? (rest.pop()!.toLowerCase() as GavelCase['truth']) : 'guilty', said = rest.join(' ').trim(), title = /\sv(s|ersus)?\.?\s/i.test(said) ? said.replace(/\s+v(s|ersus)?\.?\s+/i, ' v. ') : `The Continental States v. ${said}`; if (!said || !idFor(title)) { out('Who’s on trial? npm run case new "The Continental States v. Nadia Voss"'); return 1; }
      let id = idFor(title); if (fs.existsSync(path.join(dir, `${id}.case`))) id = title.replace(/^.*\bv\.\s+/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'); const file = path.join(dir, `${id}.case`); if (fs.existsSync(file)) { out(`There’s already a file called cases/${id}.case. Nothing was changed.`); return 1; }
      const seen: Record<string, number> = {}; for (const x of ids()) for (const p of parseCase(fs.readFileSync(path.join(dir, `${x}.case`), 'utf8'), x).c.people) if (regular(p.id)) seen[p.id] = (seen[p.id] ?? 0) + 1;
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, blank(title, truth, seen).replaceAll(`check ${idFor(title)}`, `check ${id}`)); out(`Wrote cases/${id}.case. Fill in every ___, starting with “What happened”.\nThen: npm run case check ${id}`); return 0;
    }
    case 'check': {
      const some = rest.length && !everything ? rest.map((r) => open(r)) : ids().map((i) => open(i)); if (!some.length) { open(); return 1; } if (some.some((s) => !s)) return 1; const done = some.map((s) => ({ id: s!.id, k: check(s!.source, s!.id) })); for (const d of done) report(d.id, d.k); let bad = done.some((d) => d.k.must.length);
      if (!rest.length || everything) { const whole = done.map((d) => d.k.p).filter((p) => !p.blanks.length && isCase(p.c)).map((p) => p.c); if (whole.length) { const a = across(whole), n = (g: { guilty: number; innocent: number }) => `${g.guilty} guilty, ${g.innocent} innocent`; out('\nALL THE CASES TOGETHER'); for (const r of a.rows) out(`  ${r.id.padEnd(14)} ${r.truth.padEnd(9)} ${r.name}, ${r.age ?? '?'}, ${r.who}, ${r.skin} skin, ${r.job}. Next: ${r.next}`); out(`\n  ${a.rows.filter((r) => r.truth === 'guilty').length} of ${a.rows.length} are guilty. Aim for about 60%${a.rows.length < 8 ? ' (counted from eight cases on)' : ''}.`); for (const g of a.groups) out(`    ${g.what.padEnd(24)} ${n(g)}`); out('\n  The regulars, and the cases they’re in'); for (const r of a.regulars) out(`    ${r.name.padEnd(20)} ${r.cases.join(', ')}`); list('MUST FIX', a.faults.map((say) => ({ say }))); list('WORTH A LOOK', a.advice.map((say) => ({ say }))); bad ||= a.faults.length > 0; } }
      return bad ? 1 : 0;
    }
    case 'read': { const s = open(rest[0]); if (!s) return 1; const k = check(s.source, s.id); if (k.p.blanks.length || k.p.problems.length || !isCase(k.p.c)) { out(`This one isn’t finished enough to read. Run: npm run case check ${s.id}`); return 1; } out(readThrough(k.p.c)); return 0; }
    case 'look': { const s = open(rest[0]); if (!s) return 1; const c = parseCase(s.source, s.id).c; if (!c.people.length) { out('There’s nobody in this case yet.'); return 1; } const f = looks(c); out(`${HOST}${lineup(c)}\n\n${SERVER}\nAdd &face to the end for faces only. The case’s own people come first, exactly as in the game. The regulars come after, dressed right, but their faces are only settled in the game. The page stays empty until everybody is made, which can take a minute.`); for (const x of f.faults) out(`  ${x.say}`); return f.faults.length ? 1 : 0; }
    case 'play': { const s = open(rest[0]); if (!s) return 1; const at = rest[1]?.replace(/^at=/, '').toLowerCase(), all = STEPS.map(String); if (at && !all.includes(at)) { const n = nearest(at, all); out(`There’s no moment called “${rest[1]}”.${n ? ` Did you mean “${n}”?` : ''} There are: ${all.join(', ')}.`); return 1; } out(`${HOST}/gavel.html?case=${s.id}${at ? `&at=${at}` : ''}\n\n${SERVER}`); return 0; }
    case 'build': {
      const s = open(rest[0]); if (!s) return 1; const day = (rest[1] ?? 'default').replace(/\.json$/, ''), real = /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().startsWith(day); if (day !== 'default' && !real) { out(`“${day}” isn’t a day. Write it as 2027-01-14, or say default.`); return 1; }
      const k = check(s.source, s.id); if (k.must.length) { report(s.id, k); out(`\nNot built. Fix the list above first.`); return 1; }
      const file = path.join(days, `${day}.json`), fresh = !fs.existsSync(file), base = fresh ? starter(fs.readFileSync(path.join(days, 'default.json'), 'utf8')) : fs.readFileSync(file, 'utf8'), next = putGame(base, 'gavel', k.p.c), games = JSON.parse(next).games as Record<string, unknown>; fs.writeFileSync(file, next); out(`${fresh ? 'Made' : 'Updated'} public/days/${day}.json with ${k.p.c.title}.`); if (fresh) out('It’s a new day, so everything else in it is copied from default.json. Crawford is left out: the two never share a day.');
      const index = path.join(days, 'index.json'); if (day !== 'default') { const had = JSON.parse(fs.readFileSync(index, 'utf8')) as string[]; if (!had.includes(day)) { fs.writeFileSync(index, `${JSON.stringify([...had, day].sort(), null, fs.readFileSync(index, 'utf8').trim().includes('\n') ? 2 : undefined)}\n`); out(`Added ${day} to index.json.`); } }
      if (games.crawford) out(`Note: Crawford is in ${day}.json too. Gavel and Crawford never share a day, so take one out before this ships.`); if (k.could.length) out(`${k.could.length} things are worth a look: npm run case check ${s.id}`); return 0;
    }
    default: out(verb && verb !== 'help' ? `There’s no command called “${verb}”.${nearest(verb, ['new', 'check', 'read', 'look', 'play', 'build']) ? ` Did you mean “${nearest(verb, ['new', 'check', 'read', 'look', 'play', 'build'])}”?` : ''}\n\n${HELP}` : HELP); return verb && verb !== 'help' ? 1 : 0;
  }
}
/** What a brand new day starts as: the default day, without the one game Gavel never shares with. */
const starter = (text: string) => { const d = JSON.parse(text) as { games?: Record<string, unknown> }; delete d.games?.crawford; delete d.games?.gavel; return `${JSON.stringify(d, null, 2)}\n`; };
