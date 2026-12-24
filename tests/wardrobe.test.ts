// The court wardrobe (docs/character-engine.md, "Named sets"): every new word works, every way of dressing can be made, nobody in a crowd repeats, and Crawford's people never move.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { alike, ALIKE, mark, party, read, sift, style } from '../src/people';
import { WORN } from '../src/people/attire';
import { makeBody } from '../src/people/body';
import { FABRICS, PATTERNS } from '../src/people/fabrics';
import { CUTS } from '../src/people/hair';
import { makeHead } from '../src/people/head';
import { HEADWEAR } from '../src/people/headwear';
import { sculpt, type Person } from '../src/people/sculpt';
import { COURTLY, everyWord, SETS } from '../src/people/sets';
import { layerAt, type Layer } from '../src/people/sdf';
import { inked } from '../src/people/tailoring';
import { dress } from '../src/people/wardrobe';
import { COLOURS, vocabulary } from '../src/people/words';
import { REGULARS } from '../src/games/gavel/cast';
import { STAFF, staff, tonight } from '../src/games/crawford/people';

/** Puts somebody's clothes on without cutting them into blocks: quick, and everything that could go wrong with a pattern does so here. */
const fitting = (p: Person) => { const b = makeBody(p.shape), h = makeHead(b, p.face); let n = 5; const d = dress(p.outfit, b, h, () => n++, p.seed); for (const l of [...d.body, ...d.head, ...d.fine]) for (const o of l.ops) expect(o.lo.concat(o.hi).every(Number.isFinite), l.name).toBe(true); return { ...d, paints: n }; };
const strangers = Object.fromEntries(SETS.map((set) => [set, Array.from({ length: 300 }, (_, i) => style(`${set}-${i}`, '', { set }))]));
const digest = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 24);

describe('the new words', () => {
  const things = vocabulary().filter((v) => v.kinds.some((k) => ['outfit', 'worn', 'hat', 'shoes', 'shirt', 'jumper', 'jacket', 'coat', 'dress', 'skirt', 'trousers'].includes(k)));
  it('are all things somebody can actually put on', () => { expect(things.length).toBeGreaterThan(330); for (const { word } of things) { const p = style('try', `woman, 40, ${word}`, { set: 'court' }); expect(() => fitting(p), word).not.toThrow(); } });
  it('reach every new piece, hat and haircut', () => { const made = things.map(({ word }) => read(word).outfit), kinds = new Set(made.flatMap((o) => o.worn?.map((w) => w.kind) ?? [])), hats = new Set(made.map((o) => o.hat?.kind)); for (const k of WORN) if (!k.endsWith(' fall')) expect(kinds.has(k), k).toBe(true); for (const h of HEADWEAR) expect(hats.has(h), h).toBe(true); expect(Object.keys(CUTS).length).toBeGreaterThanOrEqual(50); });
  it('do what they say', () => {
    const p = style('a', 'man, 30, borrowed grey suit, white shirt with rolled sleeves, badly tied navy tie', { set: 'court' }); expect(p.outfit.jacket!.room).toBeGreaterThan(1.5); expect(p.outfit.shirt!.detail?.rolled).toBe(true); expect(p.outfit.tie).toMatchObject({ slack: true, hangs: 'short' });
    const q = style('b', 'woman, 50, green cream patrol uniform, hijab'); expect(q.outfit.tailored).toBe(true); expect(q.outfit.shirt!.colour).toEqual(COLOURS.green); expect(q.outfit.hat!.kind).toBe('hijab'); expect((q.outfit.jewels ?? []).some((j) => ['studs', 'hoops', 'drops'].includes(j.kind))).toBe(false);
  });
  it('let what was said win over a uniform', () => { expect(read('patrol uniform, red shirt').outfit.shirt!.colour).toEqual(COLOURS.red); expect(read('red shirt, patrol uniform').outfit.shirt!.colour).toEqual(COLOURS.red); });
  it('can be written in blocks', () => { expect(inked('I', 0, 0, 0.01)).toBe(true); expect(inked('COUNTY', 0.5, 0, 0.01)).toBe(false); });
});

describe('the named sets', () => {
  it('hold more than forty ways of dressing, every one in words that work', () => { const all = SETS.flatMap((s) => COURTLY[s]); expect(all.length).toBeGreaterThanOrEqual(40); for (const s of SETS) { expect(new Set(COURTLY[s].map((l) => l.name)).size).toBe(COURTLY[s].length); for (const l of COURTLY[s]) for (const w of everyWord(l.say)) expect(sift(w).bad, `${s}: ${l.name}`).toEqual([]); } });
  for (const set of SETS) it(`dress three hundred strangers: ${set}`, () => {
    const all = strangers[set]; for (const p of all) { const o = p.outfit; expect(!!(o.dress || ((o.shirt || o.jumper) && (o.trousers || o.skirt))), JSON.stringify(Object.keys(o))).toBe(true); expect(o.tailored).toBe(true); expect(o.jewels?.some((j) => ['tiara', 'chandeliers'].includes(j.kind)) ?? false).toBe(false); for (const c of [...Object.values(o), ...(o.worn ?? [])]) if (c && typeof c === 'object' && 'fabric' in c) { const { fabric, pattern } = c as { fabric: string; pattern?: string }; expect(fabric in FABRICS, fabric).toBe(true); if (pattern) expect(pattern in PATTERNS, pattern).toBe(true); } expect(fitting(p).paints).toBeLessThanOrEqual(40); }
    expect(new Set(all.map((p) => JSON.stringify(p))).size).toBe(300); expect(JSON.stringify(style(`${set}-7`, '', { set }))).toBe(JSON.stringify(all[7]));
  }, 60000);
  it('keep every layer inside the one over it', () => {
    const kilts = ['tweed jacket, kilt', 'navy jumper, long pleated skirt', 'wool jacket, long pleated skirt'].flatMap((w) => ['man, fat', 'woman, slim', 'man, burly'].map((who) => style('k', `${who}, ${w}`, { set: 'court' })));
    for (const [set, those] of [['skirts', kilts], ...SETS.map((s) => [s, strangers[s].slice(0, 60)])] as [string, Person[]][]) for (const p of those) {
      const o = p.outfit, top = o.coat ? 'coat' : o.jacket ? 'jacket' : o.jumper ? 'jumper' : null; if (!top) continue;
      const g = o[top]!, b = makeBody(p.shape), Y = b.y, d = fitting(p).body, outer = d.find((l) => l.name === top)!, inner = d.filter((l) => l !== outer && ['shirt', 'jumper', 'jacket', 'dress', 'trousers', 'skirt', 'waistcoat'].includes(l.name)), hem = Y.waist + (Y.crotch - Y.waist) * Math.min(1, g.long / 0.25);
      for (const s of [1, -1]) for (const x of [-0.1, -0.06, 0.06, 0.1]) for (let y = hem + 0.02; y < Y.armpit; y += 0.04) {
        if (s > 0 && (g.open || (top !== 'jumper' && (y < Y.waist + 0.03 || (Math.abs(x) < 0.08 && y > Y.waist + 0.1))))) continue;   // where a jacket is open at the front, the shirt is meant to show
        const reach = (l: Layer) => { for (let z = 0.4; z > 0; z -= 0.005) if (layerAt({ layer: l, ops: l.ops }, x, y, s * z) < 0) return z; return 0; }, out = reach(outer);
        for (const l of inner) expect(reach(l), `${set} ${p.seed}: ${l.name} through ${top}`).toBeLessThanOrEqual(out + 0.001);
      }
    }
  }, 60_000);
  it('leave violet to the stamp ink', () => {
    const violet = (c: readonly number[]) => c[2] > c[1] * 1.12 && c[0] > c[1] * 1.12 && c[2] > c[0] * 1.02 && Math.max(...c) > 0.09;   // blue and red both well above green, and more blue than red
    for (const n of ['violet', 'purple', 'lilac']) expect(violet(COLOURS[n]), n).toBe(true); for (const n of ['navy', 'burgundy', 'royal blue', 'wine', 'pink']) expect(violet(COLOURS[n]), n).toBe(false);
    for (const set of SETS) for (let i = 0; i < 300; i++) { const o = style(`v${i}`, '', { set }).outfit; for (const j of o.jewels ?? []) if (j.gem) expect(violet(j.gem), `${set} ${i} gem`).toBe(false); for (const [k, v] of Object.entries(o)) for (const g of (Array.isArray(v) ? v : [v]) as { colour?: number[]; second?: number[] }[]) for (const c of [g?.colour, g?.second]) if (c) expect(violet(c), `${set} ${i} ${k} ${c}`).toBe(false); }
  });
  it('never put two people you could mix up in one crowd', () => { for (const set of SETS) for (let n = 0; n < 3; n++) { const m = party(Array.from({ length: 45 }, (_, i) => ({ id: `c${n}-${i}` })), { set }).map(mark); let worst = 0; m.forEach((a, i) => m.slice(0, i).forEach((b) => (worst = Math.max(worst, alike(a, b))))); expect(worst, set).toBeLessThan(ALIKE); } }, 60000);
  for (const [name, set, words] of [['robe', 'court', "man, very fat, very tall, judge's robe"], ['sari', 'court', 'woman, tiny, 80s, sari'], ['uniform', 'police', 'man, burly, patrol uniform, stab vest, patrol cap'], ['photographer', 'press', 'woman, parka, long lens, press pass, box braids']] as const) it(`stay inside the limits for one person: ${name}`, () => { const s = sculpt(style(name, words, { set })); expect(s.built.count).toBeLessThan(320000); expect(s.built.hulls[0].index.length / 3).toBeLessThan(110000); expect(s.paints.length).toBeLessThanOrEqual(40); }, 40000);
});

describe('the regulars', () => {
  it('are understood word for word, and nobody is mistaken for anybody', () => { for (const r of REGULARS) expect(sift(r.look).bad, r.id).toEqual([]); const m = party(REGULARS.map((r) => ({ id: `gavel-${r.id}`, words: r.look })), { set: 'court' }).map(mark); m.forEach((a, i) => m.slice(0, i).forEach((b, j) => expect(alike(a, b), `${REGULARS[i].id} and ${REGULARS[j].id}`).toBeLessThan(ALIKE))); });
});

describe('Crawford', () => {
  // Worked out before any of this existed. If one of these changes, everybody at the Crawford has changed clothes.
  it('has not moved', () => { const p = JSON.parse(fs.readFileSync('public/days/default.json', 'utf8')).games.crawford, n = tonight(p), all = [...n.guests, ...n.others, ...[...Object.keys(STAFF), 'Somebody New'].map(staff)]; expect([digest(all), digest(all.map(mark)), digest(Array.from({ length: 100 }, (_, i) => style(`crowd-${i}`)))]).toEqual(['1ed30d2e353c332ea6f48393', 'f70e93d6081de4020399875e', 'e569c702874412f903bad0e6']); });
});
