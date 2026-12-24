// A case as a player meets it, in plain text: read it through once before anybody else does. The answers come last, after a line you can stop at.
import { clock, closeness, count, folder, justice, LIMITS, nameOf, rulings, titleOf, told, total } from '../../src/games/gavel/check';
import { JUDGE, type GavelCase, type Line } from '../../src/games/gavel/data';

const WIDE = 92, time = (words: number) => clock((words / LIMITS.pace) * 60);
const wrap = (s: string, pad = '  ', hang = pad) => { const out: string[] = []; let row = pad; for (const w of s.split(' ')) { if (row.trim() && row.length + w.length + 1 > WIDE) { out.push(row); row = hang; } row += (row.trim() ? ' ' : '') + w; } return [...out, row].join('\n'); };
const how = (m: { feel?: string; act?: string }) => [m.feel, m.act].filter(Boolean).join(', ');
const speak = (c: GavelCase, l: Line) => wrap(`${(l.who === JUDGE ? 'YOU' : nameOf(c, l.who).toUpperCase())}${how(l) ? ` (${how(l)})` : ''}: ${[l.text, ...(l.then ?? []).map((m) => `${how(m) ? `(${how(m)}) ` : ''}${m.text}`)].join(' ')}`, '  ', '      ');
const words = (n: number) => n.toLocaleString('en-US'), big = (s: string, note = '') => `\n${'═'.repeat(WIDE)}\n${s.toUpperCase()}${note ? `   ${note}` : ''}\n${'═'.repeat(WIDE)}\n`, small = (s: string, note = '') => `\n── ${s}${note ? `  (${note})` : ''} ${'─'.repeat(Math.max(3, WIDE - s.length - note.length - 8))}\n`;

export function readThrough(c: GavelCase): string {
  const out: string[] = [], put = (...s: string[]) => { out.push(...s); }, paras = (t: string[]) => put(t.map((x) => wrap(x)).join('\n\n')), talk = (ls: Line[]) => put(ls.map((l) => speak(c, l)).join('\n')), tabs = folder(c), all = tabs.reduce((t, x) => t + x.words, 0), n = (tab: string) => { const w = tabs.find((x) => x.tab === tab)!.words; return `${words(w)} words, ${time(w)}`; }, len = (t: string[]) => t.reduce((k, x) => k + count(x), 0);
  put(big(c.title), `  ${c.place}`, small('The first page', `${words(len(c.summary))} words, ${time(len(c.summary))}, no clock yet`)); paras(c.summary);
  put(small('Who’s who'), c.people.map((p) => `  ${p.name.padEnd(22)} ${p.job}${p.dead ? ' (dead)' : ''}`).join('\n'));
  put(big('The folder', `5:00 on the clock. ${words(all)} words, ${time(all)} to read them all`));
  put(small('Scene', n('Scene'))); c.scene.forEach((s, i) => { put(`${i ? '\n' : ''}  ${s.title.toUpperCase()}`); paras(s.text); });
  put(small('Evidence', n('Evidence'))); c.evidence.forEach((e, i) => { put(`${i ? '\n' : ''}  ${e.title.toUpperCase()}, described by ${nameOf(c, e.by)}`); paras(e.text); });
  put(small('Witnesses', n('Witnesses'))); c.witnesses.forEach((w, i) => { put(`${i ? '\n' : ''}  ${nameOf(c, w.who).toUpperCase()}, asked by ${nameOf(c, w.asks)}`); talk(w.lines); });
  put(small('Defendant', n('Defendant'))); talk(c.defendant.lines); put(small('Victim', n('Victim')), `  ${nameOf(c, c.victim.who).toUpperCase()}, asked by ${nameOf(c, c.victim.asks)}`); talk(c.victim.lines);
  put(small('Investigators', n('Investigators'))); c.reports.forEach((r, i) => { put(`${i ? '\n' : ''}  ${nameOf(c, r.by).toUpperCase()}`); paras(r.text); });
  put(small('Counsel', n('Counsel'))); c.appeals.forEach((r, i) => { put(`${i ? '\n' : ''}  ${nameOf(c, r.by).toUpperCase()}, for the ${r.side}`); paras(r.text); });
  put(big('Interruptions', 'the clock stops for these')); [...c.interruptions].sort((a, b) => b.at - a.at).forEach((x) => { put(small(`${clock(x.at)} left: ${nameOf(c, x.who)} comes in${x.carries ? `, carrying ${/s$/.test(x.carries) ? '' : 'a '}${x.carries}` : ''}`)); talk(x.lines); if (x.leaves) { put(`\n  On the desk: ${x.leaves.title.toUpperCase()}`); paras(x.leaves.text); } });
  put(big('Three Actions', `choose 3 of these ${c.actions.length}`)); c.actions.forEach((a) => { put(small(titleOf(c, a), a.kind === 'evidence' ? `a closer look, by ${nameOf(c, a.by)}` : a.with.length ? `with ${a.with.map((w) => nameOf(c, w)).join(' and ')}` : '')); if (a.kind === 'evidence') paras(a.text); else talk(a.lines); });
  const NAMES = { charges: 'The charges', witness: 'On the stand', argument: 'The argument', last: 'The last word' }; put(big('The hearing')); c.hearing.forEach((b) => { put(small(`${NAMES[b.kind]}: ${nameOf(c, b.who)}`)); talk(b.lines); });
  put(big('The ruling', 'no clock'), c.charges.map((h, i) => wrap(`${`${i && h.group && c.charges[i - 1].group === h.group ? 'or ' : ''}${h.years === 'life' ? 'life' : `${h.years} year${h.years === 1 ? '' : 's'}`}`.padEnd(13)} ${h.name}: ${h.text}`, '  ', ' '.repeat(16))).join('\n'), `\n${wrap(`Not guilty? Who’s next: ${c.referrals.map((r) => (r.who === 'nobody' ? 'or nobody' : nameOf(c, r.who))).join(', ')}`)}`);
  put(`\n\n\n  Stop here if you want to rule on it yourself.\n\n${'·'.repeat(WIDE)}\n\n\n`);
  put(big('What happened', c.truth)); put(c.story.map((s) => wrap(`${s.when.padEnd(8)} ${s.text}`, '  ', '           ')).join('\n'), small('What the county said')); paras(c.county); put(small('The answers'), answer(c), ...(['right', 'fair'] as const).flatMap((w) => { const v = c.referrals.filter((r) => r.worth === w).map((r) => (r.who === 'nobody' ? 'nobody' : nameOf(c, r.who))); return v.length ? [`  ${w === 'right' ? 'If they walk free, the county should look at' : 'Half right:'} ${v.join(', ')}`] : []; }), '', `  Facts, and everywhere they’re given away:`, factMap(c), '', c.actions.map((a) => `  ${a.worth.padEnd(10)} ${titleOf(c, a)}`).join('\n'));
  return `${out.join('\n')}\n`;
}
/** The perfect ruling, and what happens to somebody who ticks everything. */
export function answer(c: GavelCase): string { const next = c.referrals.find((r) => r.worth === 'right')?.who ?? '', most = c.charges.length ? Math.max(...rulings(c).map((r) => r.years)) : 0, just = justice(c), sum = total(just); return c.truth === 'innocent' ? `  Not guilty, then ${nameOf(c, next)}` : `  ${just.map((h) => h.name).join(' + ') || 'nothing marked yet'}: ${sum} years. Ticking everything: ${most} years, about ${Math.round(50 + closeness(most, sum))} points`; }
export function factMap(c: GavelCase): string { const t = told(c), wide = Math.max(0, ...Object.keys(t).map((k) => k.length)); return Object.entries(t).map(([k, v]) => wrap(`${k.padEnd(wide)}  ${v.map((x) => x.where).join(' · ') || 'nowhere yet'}`, '    ', ' '.repeat(wide + 6))).join('\n'); }
export { time, words, wrap };
