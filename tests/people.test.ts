// The Character Engine (docs/character-engine.md): plain words in, a person out, the same one every time, and nobody at a party who could be mistaken for somebody else.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { alike, ALIKE, mark, party, read, sift, style, Unknown, vocabulary } from '../src/people';
import { sculpt, type Person } from '../src/people/sculpt';
import { CUTS } from '../src/people/hair';
import { FABRICS, PATTERNS } from '../src/people/fabrics';
import { COLOURS } from '../src/people/words';
import { STAFF, staff, tonight } from '../src/games/crawford/people';
import type { CrawfordPuzzle } from '../src/games/crawford/data';

const crowd = Array.from({ length: 400 }, (_, i) => style(`crowd-${i}`));
const cloths = (p: Person) => Object.values(p.outfit).filter((v): v is { fabric: string; pattern?: string } => !!v && typeof v === 'object' && 'fabric' in v);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

describe('describing somebody', () => {
  it('understands every word it says it knows', () => {
    const all = vocabulary(); expect(all.length).toBeGreaterThan(300);
    for (const { word, kinds } of all) if (kinds.includes('person')) expect(() => read(word), word).not.toThrow();
  });
  it('gives them what was asked for', () => {
    const p = style('a', 'woman, 70s, tiny, plump, silver beehive, huge round glasses, saffron geometric kaftan, long pearls, gold slippers');
    expect(p.shape.age).toBeGreaterThanOrEqual(70); expect(p.shape.age).toBeLessThan(80); expect(p.shape.height).toBeLessThan(1.58); expect(p.shape.weight).toBeGreaterThan(0.2); expect(p.hair.cut).toBe('beehive');
    expect(p.outfit.dress).toMatchObject({ pattern: 'geometric', colour: COLOURS.saffron }); expect(p.outfit.shoes).toMatchObject({ kind: 'slippers', colour: COLOURS.gold }); expect(p.outfit.specs).toBeTruthy(); expect(p.outfit.jewels?.some((j) => j.kind === 'long pearls')).toBe(true);
    const q = style('b', 'man, 50s, very tall, gaunt, bald, long black leather coat, no glasses, no jewellery, no hat'); expect(q.shape.height).toBeGreaterThan(1.88); expect(q.hair.cut).toBe('none'); expect(q.outfit.coat?.fabric).toBe('leather'); expect(q.outfit.specs).toBeUndefined(); expect(q.outfit.jewels ?? []).toHaveLength(0); expect(q.outfit.hat).toBeUndefined();
  });
  it('says so when it does not understand, and names the word', () => { expect(() => read('man, tall, wearing a blorp')).toThrow(Unknown); expect(() => read('man, tall, wearing a blorp')).toThrow(/blorp/); });
  it('keeps what it can of a description with a mistake in it', () => { const s = sift('man, very tall, wearing a blorp, red tie'); expect(s.good).toBe('man, very tall, red tie'); expect(s.bad).toHaveLength(1); });
  it('only makes adults', () => { expect(() => read('woman, 16')).toThrow(Unknown); for (const p of crowd) expect(p.shape.age).toBeGreaterThanOrEqual(21); });
});

describe('four hundred strangers', () => {
  it('are the same people every time, and different from each other', () => { for (let i = 0; i < 40; i++) expect(same(style(`crowd-${i}`), crowd[i])).toBe(true); expect(new Set(crowd.map((p) => JSON.stringify(p))).size).toBe(crowd.length); });
  it('come in every size and age', () => {
    const of = (f: (p: Person) => number) => { const v = crowd.map(f).sort((a, b) => a - b); return { lo: v[0], hi: v[v.length - 1], low: v[Math.floor(v.length * 0.1)], high: v[Math.floor(v.length * 0.9)] }; };
    const h = of((p) => p.shape.height), w = of((p) => p.shape.weight), a = of((p) => p.shape.age), s = of((p) => p.shape.shoulders ?? 0);
    expect(h.lo).toBeGreaterThan(1.4); expect(h.hi).toBeLessThan(2.12); expect(h.high - h.low).toBeGreaterThan(0.2); expect(w.high - w.low).toBeGreaterThan(0.6); expect(a.high - a.low).toBeGreaterThan(30); expect(s.hi - s.lo).toBeGreaterThan(0.5);
  });
  it('are always properly dressed, in cloth that exists', () => {
    for (const p of crowd) { const o = p.outfit; expect(!!(o.dress || ((o.shirt || o.jumper) && (o.trousers || o.skirt))), JSON.stringify(Object.keys(o))).toBe(true); expect(o.shoes).toBeTruthy(); expect(p.hair.cut === 'none' || p.hair.cut in CUTS, p.hair.cut).toBe(true); for (const c of cloths(p)) { expect(c.fabric in FABRICS, c.fabric).toBe(true); if (c.pattern) expect(c.pattern in PATTERNS, c.pattern).toBe(true); } }
  });
  it('wear a real variety of things', () => { const kinds = new Set(crowd.map((p) => Object.keys(p.outfit).sort().join('+'))), fabrics = new Set(crowd.flatMap((p) => cloths(p).map((c) => c.fabric))), hair = new Set(crowd.map((p) => p.hair.cut)); expect(kinds.size).toBeGreaterThan(60); expect(fabrics.size).toBeGreaterThan(18); expect(hair.size).toBeGreaterThan(24); });
});

describe('a party', () => {
  it('never holds two people you could mix up', () => { for (let n = 0; n < 30; n++) { const m = party(Array.from({ length: 10 }, (_, i) => ({ id: `p${n}-${i}` }))).map(mark); m.forEach((a, i) => m.slice(0, i).forEach((b) => expect(alike(a, b)).toBeLessThan(ALIKE))); } });
  it('steers clear of people from other days', () => { const old = party(Array.from({ length: 60 }, (_, i) => ({ id: `old-${i}` }))).map(mark); for (const p of party(Array.from({ length: 10 }, (_, i) => ({ id: `new-${i}` })), old)) for (const o of old) expect(alike(mark(p), o)).toBeLessThan(ALIKE); });
  it('knows a double when it sees one', () => { expect(alike(mark(crowd[0]), mark(crowd[0]))).toBeGreaterThan(0.95); });
});

describe('sculpting', () => {
  // The hardest people to make: the biggest, the thinnest, the fluffiest and the most covered
  for (const [name, words] of Object.entries({ large: 'man, very tall, very fat, long fur coat, full beard, huge hat', thin: 'woman, tiny, very thin, strapless black mini dress, high heels, pixie cut', covered: 'woman, long quilted coat, big curls, wrap, long gloves, handbag, huge round glasses' }))
    it(`stays within limits: ${name}`, () => { const p = style(name, words), s = sculpt(p), b = s.built; expect(b.count).toBeGreaterThan(40000); expect(b.count).toBeLessThan(320000); expect(b.hulls[0].index.length / 3).toBeLessThan(110000); expect(b.hulls[1].index.length / 3).toBeLessThan(34000); expect(b.box[0][1]).toBeGreaterThan(-0.03); expect(b.box[1][1]).toBeGreaterThan(p.shape.height - 0.03); expect([...b.hulls[0].at.slice(0, 3000)].every(Number.isFinite)).toBe(true); }, 40000);
});

describe('Crawford', () => {
  const days = fs.readdirSync('public/days').filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => [f, JSON.parse(fs.readFileSync(`public/days/${f}`, 'utf8')).games?.crawford] as const).filter((d): d is readonly [string, CrawfordPuzzle] => !!d[1]);
  it('can dress everybody in every day file, and nobody looks like anybody else', () => { expect(days.length).toBeGreaterThan(0); for (const [f, p] of days) { const n = tonight(p), m = [...n.guests, ...n.others].map(mark); expect(n.guests).toHaveLength(p.guests.length); m.forEach((a, i) => m.slice(0, i).forEach((b, j) => expect(alike(a, b), `${f}: ${i} and ${j}`).toBeLessThan(ALIKE))); } });
  it('never brings somebody back on another day', () => { const all = days.flatMap(([f, p]) => tonight(p).guests.map((g) => [f, mark(g)] as const)); all.forEach(([f, a], i) => all.slice(0, i).forEach(([e, b]) => { if (e !== f) expect(alike(a, b), `${e} and ${f}`).toBeLessThan(ALIKE); })); });
  it('has staff in uniform who never change', () => { for (const n of [...Object.keys(STAFF), 'Somebody New']) { const p = staff(n); expect(p.outfit.apron, n).toBeTruthy(); expect(p.outfit.jacket?.collar, n).toBe('stand'); expect(same(p, staff(n))).toBe(true); } });
});
