// npm run flyby -- …: the whole kit for writing a day of Flyby. scripts/flyby.mjs starts it; docs/writing-a-flyby.md explains it.
import fs from 'node:fs';
import path from 'node:path';
import { accepted, matches, oneSlip, plain } from '../../../src/games/flyby/answers';
import { advice, faults, LEVEL_NAMES, repeats, saying } from '../../../src/games/flyby/check';
import { BANNERS, KINDS, LEVELS, order, type Banner, type FlybyDay, type Level } from '../../../src/games/flyby/data';
import { PLACES } from '../../../src/games/flyby/places/list';
import { putGame } from '../../case/write';
import { blank, parseDay, type Parsed } from './parse';
import { placeSvg } from './svg';

const HELP = `Writing a day of Flyby. The guide is docs/writing-a-flyby.md.

  npm run flyby -- new slipper                a new file to fill in
  npm run flyby -- check slipper              what's wrong with it, and what could be better
  npm run flyby -- check                      the same for every day, and anything used twice
  npm run flyby -- cold slipper               only what the banners say, for somebody else to answer
  npm run flyby -- cold slipper answers.txt   compares what they wrote with the answers
  npm run flyby -- places                     every flag and outline, how hard it is, and where it was used
  npm run flyby -- put slipper 2027-01-14     puts it in that day's file (or: default)`;
const VERBS = ['new', 'check', 'cold', 'places', 'put'];

type Said = { line?: number; say: string };
export interface Checked { p: Parsed; must: Said[]; could: Said[] }
/** Everything known about one day by itself. */
export function check(source: string): Checked {
  const p = parseDay(source), at = (f: { at: string; say: string }): Said => ({ line: p.lineOf(f.at), say: f.say }), tidy = (v: Said[]) => v.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
  if (p.blanks.length) return { p, must: tidy([...p.problems, { line: p.blanks[0], say: `${p.blanks.length === 1 ? 'There’s 1 line' : `There are ${p.blanks.length} lines`} with ??? still to fill in. This is the first. The other checks wait until they’re gone.` }]), could: [] };
  // A line that couldn't be read leaves a hole in its level. Saying it once is enough
  const holes = new Set(p.problems.length ? LEVELS : []), must = tidy([...p.problems, ...faults(p.d).filter((f) => !(holes.has(f.at as Level) && f.say.includes(' has no '))).map(at)]);
  return { p, must, could: must.length ? [] : tidy(advice(p.d).map(at)) };
}

export interface World { root: string; out: (s: string) => void; /** Asks a person one thing and waits. Left out when nobody's there. */ ask?: (q: string) => Promise<string> }
export async function run(args: string[], { root, out, ask }: World): Promise<number> {
  const dir = path.join(root, 'banners'), days = path.join(root, 'public/days'), names = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.flyby')).map((f) => f.slice(0, -6)).sort() : []), [verb, ...rest] = args;
  const read = (name: string) => fs.readFileSync(path.join(dir, `${name}.flyby`), 'utf8'), nearest = (w: string, among: string[]) => among.find((a) => a.startsWith(w) || oneSlip(a, w)), have = () => (names().length ? `There are: ${names().join(', ')}.` : 'There are none yet. Start one with: npm run flyby -- new slipper');
  const open = (name?: string): string | null => { const id = name && path.basename(name).replace(/\.flyby$/, ''); if (id && names().includes(id)) return id; out(id ? `There’s no day called “${id}”.${nearest(id, names()) ? ` Did you mean “${nearest(id, names())}”?` : ''} ${have()}` : `Which day? ${have()}`); return null; };
  const whole = () => names().map((name) => ({ name, k: check(read(name)) })).filter((x) => !x.k.p.blanks.length && !x.k.p.problems.length).map((x) => ({ name: x.name, d: x.k.p.d }));
  const used = () => { const m = new Map<string, string>(); for (const { name, d } of whole()) for (const l of LEVELS) for (const b of d[l]) if (b.place) m.set(b.place.code, name); return m; };
  const list = (title: string, v: Said[]) => { if (!v.length) return; out(`\n  ${title}`); for (const x of v) out(`  ${(x.line ? `line ${x.line}` : '').padEnd(8)} ${x.say}`); };

  switch (verb) {
    case 'new': {
      const name = (rest.join('-') || '').toLowerCase().replace(/\.flyby$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (!name) { out('Give it a name, usually a word from its best banner: npm run flyby -- new slipper'); return 1; } const file = path.join(dir, `${name}.flyby`); if (fs.existsSync(file)) { out(`There’s already a banners/${name}.flyby. Nothing was changed.`); return 1; }
      const had = used(), ideas = Object.fromEntries(LEVELS.map((l) => [l, PLACES.filter((p) => !had.has(p.code) && (p.flag === l || p.outline === l)).sort((a, b) => plain(name + a.code).localeCompare(plain(name + b.code))).slice(0, 8).map((p) => `${p.name} (${[p.flag === l && 'flag', p.outline === l && 'outline'].filter(Boolean).join(' or ')})`)])) as Record<Level, string[]>;
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, blank(name, ideas)); out(`Wrote banners/${name}.flyby. Fill in every ???.\nThen: npm run flyby -- check ${name}`); return 0;
    }
    case 'check': {
      const some = rest.length ? rest.map(open) : names(); if (!some.length) { open(); return 1; } if (some.some((s) => !s)) return 1; let bad = 0; const again = repeats(whole());
      for (const name of some as string[]) {
        const k = check(read(name)), twice = again.filter((r) => r.name === name).map((r) => ({ line: k.p.lineOf(r.at), say: r.say })), must = [...k.must, ...twice]; bad += must.length;
        if (rest.length || must.length || k.could.length) { out(`\n${name}  (banners/${name}.flyby)`); list('MUST FIX', must); list('WORTH A LOOK', k.could); }
        if (rest.length) { if (!k.p.blanks.length && !k.p.problems.length) for (const l of LEVELS) { out(`\n  ${LEVEL_NAMES[l].toUpperCase()}`); for (const b of k.p.d[l]) out(`    ${KINDS[b.kind].name.padEnd(20)} ${(b.place ? saying(b) : b.lines!.join(' / ')).padEnd(62)} ${accepted(b).join(', ')}`); } out(must.length ? `\n  ${must.length} to fix.` : `\n  Nothing to fix.${k.could.length ? ` ${k.could.length} worth a look.` : ''} Now give it to somebody who hasn’t seen it: npm run flyby -- cold ${name}`); }
      }
      if (!rest.length) out(`\n${names().length} days, ${names().length * BANNERS} banners. ${bad ? `${bad} things to fix.` : 'Nothing to fix, and nothing used twice.'}`); return bad ? 1 : 0;
    }
    case 'cold': {
      const name = open(rest[0]); if (!name) return 1; const k = check(read(name)); if (k.must.length) { out(`This one isn’t finished. Run: npm run flyby -- check ${name}`); return 1; }
      const all = order(`cold:${name}`, k.p.d), pictures = all.map((x, i) => ({ ...x, n: i + 1 })).filter((x) => x.banner.place), sheet = path.join(root, 'play-shots', `flyby-cold-${name}.html`);
      const shown = (b: Banner, n: number) => (b.place ? `(${b.place.as === 'flag' ? 'a flag' : 'a country’s shape'}: picture ${n})` : b.lines!.join(' / '));
      const compare = (said: string[]) => { let right = 0; out(''); all.forEach(({ banner: b }, i) => { const t = (said[i] ?? '').trim(), ok = matches(b, t); if (ok) right++; out(`  ${String(i + 1).padStart(2)}  ${ok ? 'yes' : 'NO '}  ${(t || '(nothing)').padEnd(24)} ${ok && plain(t) === plain(b.answers[0]) ? '' : `the day says: ${accepted(b).join(', ')}   ${b.place ? '' : `[${b.lines!.join(' / ')}]`}`}`); }); out(`\n  ${right} of ${all.length}. Look hard at every NO. If what they wrote is fair, accept it as well or rewrite the banner.`); };
      if (rest[1]) { const file = [path.resolve(root, rest[1]), rest[1]].find((f) => fs.existsSync(f)); if (!file) { out(`There’s no file called “${rest[1]}”.`); return 1; } compare(fs.readFileSync(file, 'utf8').replace(/\n+$/, '').split(/\r?\n/).map((l) => l.replace(/^\s*\d+[.):]?(\s+|$)/, ''))); return 0; }
      fs.mkdirSync(path.dirname(sheet), { recursive: true }); fs.writeFileSync(sheet, `<!doctype html><meta charset="utf-8"><title>Pictures</title><body style="font:16px system-ui;background:#ece6d8;margin:32px">${pictures.map((x) => `<p>${x.n}</p>${placeSvg(x.banner.place!, 240)}`).join('')}`);
      out(`Fifteen banners. Read each one once and write down the first thing you think of. No looking anything up.\nThe pictures are in ${path.relative(root, sheet)}. Open it in a browser.`);
      if (ask) { const said: string[] = []; let was = ''; for (const [i, { level, banner }] of all.entries()) { if (level !== was) out(`\n${LEVEL_NAMES[(was = level) as Level].toUpperCase()}`); const t0 = Date.now(); said.push(await ask(`\n  ${i + 1}. ${shown(banner, i + 1)}\n     ${KINDS[banner.kind].ask} `)); if (Date.now() - t0 > 15000) out(`     (That took ${Math.round((Date.now() - t0) / 1000)} seconds. The banner would be gone.)`); } compare(said); return 0; }
      let was = ''; all.forEach(({ level, banner }, i) => { if (level !== was) out(`\n${LEVEL_NAMES[(was = level) as Level].toUpperCase()}`); out(`  ${String(i + 1).padStart(2)}  ${shown(banner, i + 1).padEnd(64)} ${KINDS[banner.kind].ask}`); }); out(`\nWrite the answers in a file, one to a line, then: npm run flyby -- cold ${name} answers.txt`); return 0;
    }
    case 'places': {
      const had = used(); for (const l of LEVELS) { out(`\n${LEVEL_NAMES[l].toUpperCase()}`); for (const as of ['flag', 'outline'] as const) out(`  ${as === 'flag' ? 'Flags   ' : 'Outlines'}  ${PLACES.filter((p) => p[as] === l).map((p) => (had.has(p.code) ? `${p.name} (used in ${had.get(p.code)})` : p.name)).join(', ')}`); }
      out(`\nCAN’T BE USED\n${PLACES.filter((p) => !p.flag && !p.outline).map((p) => `  ${p.name}: ${p.why}`).join('\n')}\n\nA country is only ever used once, whichever way it’s shown. To see them all: npm run dev, then http://localhost:5173/tools/flyby/banners/sheet.html`); return 0;
    }
    case 'put': {
      const name = open(rest[0]); if (!name) return 1; const day = (rest[1] ?? '').replace(/\.json$/, ''), real = /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().startsWith(day); if (day !== 'default' && !real) { out(day ? `“${day}” isn’t a day. Write it as 2027-01-14, or say default.` : `Which day? npm run flyby -- put ${name} 2027-01-14 (or: default)`); return 1; }
      const k = check(read(name)), twice = repeats(whole()).filter((r) => r.name === name); if (k.must.length || twice.length) { list('MUST FIX', [...k.must, ...twice.map((r) => ({ line: k.p.lineOf(r.at), say: r.say }))]); out('\nNot put anywhere. Fix the list above first.'); return 1; }
      const elsewhere = fs.readdirSync(days).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f !== `${day}.json`).find((f) => { const d = (JSON.parse(fs.readFileSync(path.join(days, f), 'utf8')) as { games?: { flyby?: FlybyDay } }).games?.flyby; return d && repeats([{ name: 'then', d }, { name, d: k.p.d }]).length; }); if (elsewhere) { out(`Some of ${name} has already flown, on ${elsewhere.slice(0, 10)}. Nothing in Flyby is ever used twice, so nothing was changed.`); return 1; }
      const file = path.join(days, `${day}.json`), fresh = !fs.existsSync(file), next = putGame(fs.readFileSync(fresh ? path.join(days, 'default.json') : file, 'utf8'), 'flyby', k.p.d), games = JSON.parse(next).games as Record<string, unknown>; fs.writeFileSync(file, next); out(`${fresh ? 'Made' : 'Updated'} public/days/${day}.json with ${name}.${fresh ? ' It’s a new day, so everything else in it is copied from default.json.' : ''}`);
      const index = path.join(days, 'index.json'); if (day !== 'default') { const old = fs.readFileSync(index, 'utf8'), had = JSON.parse(old) as string[]; if (!had.includes(day)) { fs.writeFileSync(index, `${JSON.stringify([...had, day].sort(), null, old.trim().includes('\n') ? 2 : undefined)}\n`); out(`Added ${day} to index.json.`); } }
      const long = ['crawford', 'gavel'].filter((g) => games[g]); if (long.length) out(`Note: ${long.map((g) => g[0].toUpperCase() + g.slice(1)).join(' and ')} ${long.length > 1 ? 'are' : 'is'} in ${day}.json too. A day has two Graphical games at most.`); return 0;
    }
    default: out(verb && verb !== 'help' ? `There’s no command called “${verb}”.${nearest(verb, VERBS) ? ` Did you mean “${nearest(verb, VERBS)}”?` : ''}\n\n${HELP}` : HELP); return verb && verb !== 'help' ? 1 : 0;
  }
}
