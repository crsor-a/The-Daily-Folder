// Reads a day of Flyby written as plain text (docs/writing-a-flyby.md) and turns it into what the game plays.
// Forgiving about how it's typed: capitals, straight or curly quotes, blank lines, the order of things. Never about what it means: anything it doesn't understand is a sentence with a line number.
import { KINDS, LEVELS, LINE_MAX, TEAR, type Banner, type FlybyDay, type Kind, type Level } from '../../../src/games/flyby/data';
import { PLACES } from '../../../src/games/flyby/places/list';
import { oneSlip, plain } from '../../../src/games/flyby/answers';

export interface Problem { line?: number; say: string }
export interface Parsed {
  /** As much of the day as could be read. Only finished when `problems` is empty and the checks pass. */
  d: FlybyDay; problems: Problem[];
  /** Lines that still have a ??? to fill in. */
  blanks: number[];
  /** The line of the file a banner came from: lineOf('easy.0'). */
  lineOf: (at: string) => number | undefined;
}
/** What each kind may be called. The first is the one the guide uses. */
export const SAID: Record<Kind, string[]> = {
  definition: ['Definition', 'Define', 'Word'], sender: ['Who paid', 'Who paid for this', 'Sender', 'Who'], torn: ['Torn', 'Missing', 'Missing word'], common: ['In common', 'Common'], place: ['Where', 'Where’s this', 'Wheres this', 'Place', 'Country'],
};
const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
/** Curly quotes, one kind of dots. Straight ones are fine to type. */
export const tidy = (s: string) => s.replace(/\s+/g, ' ').trim().replace(/\.\.\./g, '…').replace(/(^|[\s([“])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s([“])'(?!(\d|tis|twas|em|til|cause)\b)/gi, '$1‘').replace(/'/g, '’');

/** One line if it fits, or two that are as even as they can be. A comma or a full stop is the best place to break. */
export function fold(text: string): string[] {
  if (text.length <= LINE_MAX) return [text]; const w = text.split(' '); let best: { cost: number; lines: string[] } | null = null;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), cost = Math.abs(a.length - b.length) - (/[.,:;!?…]$/.test(a) ? 9 : 0) + (/^(a|an|the|of|to|in|my|for)$/i.test(w[i - 1]) ? 4 : 0); if (a.length <= LINE_MAX && b.length <= LINE_MAX && (!best || cost < best.cost)) best = { cost, lines: [a, b] }; }
  return best?.lines ?? [text];
}
const place = (name: string) => { const k = plain(name); return PLACES.find((p) => p.code === name.toLowerCase() || [p.name, ...p.also].some((x) => plain(x) === k)); };

export function parseDay(source: string): Parsed {
  const d: FlybyDay = { v: 1, easy: [], medium: [], hard: [] }, problems: Problem[] = [], blanks: number[] = [], lines = new Map<string, number>(), bad = (line: number, say: string) => { problems.push({ line, say }); }; let level: Level | null = null, lost = false;
  source.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, i) => {
    const t = raw.trim(), n = i + 1; if (!t || t.startsWith('//')) return;
    const h = t.match(/^(#+)\s*(.*)$/); if (h) { const l = LEVELS.find((x) => key(h[2]).startsWith(x)); if (l) { level = l; lost = false; if (d[l].length) bad(n, `There are two parts called “${h[2]}”. Join them together.`); else lines.set(l, n); } else if (h[1].length > 1) { bad(n, `“${h[2]}” isn’t a level. They are: Easy, Medium, Hard.`); level = null; lost = true; } return; }
    if (t.includes('???')) { blanks.push(n); if (level) d[level].push(null as unknown as Banner); return; }
    if (lost) return; if (!level) { bad(n, 'This is above the first level. Put it under “## Easy”, “## Medium” or “## Hard”.'); return; }
    const m = t.match(/^([^:=]{1,24}?)\s*:\s*(.+)$/), kind = m && (Object.keys(SAID) as Kind[]).find((k) => SAID[k].some((x) => key(x) === key(m[1])));
    if (!m || !kind) { const near = m && (Object.keys(SAID) as Kind[]).find((k) => SAID[k].some((x) => oneSlip(key(x), key(m[1])))); bad(n, `Start with the kind of banner and a colon.${near ? ` Did you mean “${SAID[near][0]}:”?` : ''} They are: ${Object.values(SAID).map((v) => `${v[0]}:`).join('  ')}`); return; }
    const at = `${level}.${d[level].length}`; lines.set(at, n);
    if (kind === 'place') {
      const p = m[2].replace(/=.*$/, '').trim().match(/^(flag|outline|shape|map)\s+(?:of\s+)?(?:the\s+)?(.+)$/i); if (!p) { bad(n, `Write “Where: flag of Canada” or “Where: outline of Italy”.`); return; }
      const c = place(p[2]); if (!c) { const k = plain(p[2]), near = PLACES.find((x) => [x.name, ...x.also].some((y) => oneSlip(plain(y), k))); bad(n, `There’s no country called “${p[2]}” on the list.${near ? ` Did you mean ${near.name}?` : ' To see them all: npm run flyby -- places'}`); return; }
      const extra = m[2].includes('=') ? m[2].slice(m[2].indexOf('=') + 1).split(',').map(tidy).filter((x) => x && plain(x) !== plain(c.name)) : []; d[level].push({ kind, place: { code: c.code, as: /^flag$/i.test(p[1]) ? 'flag' : 'outline' }, answers: [c.name, ...extra] }); return;
    }
    const cut = m[2].lastIndexOf('='); if (cut < 0) { bad(n, 'There’s no answer. After the banner put = and what counts: “A HOUSE MADE OF SNOW = igloo”.'); return; }
    const text = tidy(m[2].slice(0, cut)).toUpperCase().replace(/_{3,}|▒+/g, TEAR), answers = m[2].slice(cut + 1).split(',').map(tidy).filter(Boolean); if (!text) { bad(n, 'There’s nothing on this banner.'); return; } if (!answers.length) { bad(n, 'There’s no answer after the =.'); return; }
    d[level].push({ kind, lines: / \/ /.test(text) ? text.split(' / ').map((x) => x.trim()) : fold(text), answers });
  });
  for (const l of LEVELS) if (!lines.has(l)) problems.push({ say: `There’s no “## ${l[0].toUpperCase()}${l.slice(1)}” part.` });
  return { d, problems, blanks, lineOf: (at) => lines.get(at) ?? lines.get(at.split('.')[0]) };
}

/** A day with nothing in it yet. ideas: countries nobody has used, by level. */
export function blank(name: string, ideas: Record<Level, string[]>): string {
  const part = (l: Level, first: string) => `## ${first}\n${l === 'easy' ? '// Nearly everybody gets these, in about five seconds.\n' : l === 'medium' ? '// About half of people get these.\n' : '// A real “oh, of course”. Never obscure for the sake of it.\n'}Definition: ??? = ???\nWho paid: ??? = ???\nTorn: ??? = ???\nIn common: ???, ???, ??? = ???\nWhere: flag of ???\n// Not used yet: ${ideas[l].join(', ') || 'none left at this level'}`;
  return `# ${name}\n// How to write one: docs/writing-a-flyby.md. Lines starting with // are notes, and the game never sees them.\n// The banner, then =, then every answer that counts, the best one first. A / starts the second line. Three underscores are the torn word.\n// When there are no ??? left:  npm run flyby -- check ${name}\n\n${part('easy', 'Easy')}\n\n${part('medium', 'Medium')}\n\n${part('hard', 'Hard')}\n`;
}
export const kindName = (k: Kind) => KINDS[k].name;
