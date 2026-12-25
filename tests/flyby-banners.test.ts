// Flyby's trivia: the data, the day's order, what counts as an answer, the marks, the places, the text format and the days written so far.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { accepted, matches } from '../src/games/flyby/answers';
import { faults, repeats, validateFlyby } from '../src/games/flyby/check';
import { BANNERS, KIND_IDS, LEVELS, LINE_MAX, order, type Banner, type FlybyDay } from '../src/games/flyby/data';
import { drawPlace } from '../src/games/flyby/places/draw';
import { canDraw } from '../src/games/flyby/places/have';
import { PLACES } from '../src/games/flyby/places/list';
import { scoreFlyby, worth } from '../src/games/flyby/score';
import { run } from '../tools/flyby/banners/command';
import { parseDay } from '../tools/flyby/banners/parse';

const root = path.resolve(__dirname, '..'), folder = path.join(root, 'banners');
const names = fs.readdirSync(folder).filter((f) => f.endsWith('.flyby')).map((f) => f.slice(0, -6)).sort();
const days = names.map((name) => ({ name, p: parseDay(fs.readFileSync(path.join(folder, `${name}.flyby`), 'utf8')) }));
const day = (): FlybyDay => structuredClone(days.find((d) => d.name === 'slipper')!.p.d);
const word = (...answers: string[]): Banner => ({ kind: 'definition', lines: ['X'], answers });
const who = (...answers: string[]): Banner => ({ kind: 'sender', lines: ['X'], answers });
const where = (code: string): Banner => ({ kind: 'place', place: { code, as: 'flag' }, answers: [PLACES.find((p) => p.code === code)!.name] });

describe('what counts as an answer', () => {
  it('forgives how it’s typed', () => {
    for (const t of ['Cinderella', 'cinderella', ' CINDERELLA! ', 'cindarella', 'the cinderella']) expect(matches(who('Cinderella'), t), t).toBe(true);
    for (const t of ['igloo', 'an igloo', 'Igloos', 'iglooo', 'AN IGLOO.']) expect(matches(word('igloo'), t), t).toBe(true);
    for (const t of ['chicken', 'chickens', 'chikens']) expect(matches(word('chickens'), t), t).toBe(true);
    for (const t of ['teeth', 'tooth']) expect(matches(word('teeth'), t), t).toBe(true);
    expect(matches(who('Schrödinger'), 'schrodinger')).toBe(true);
    expect(matches(who('Richard III', 'Richard the Third'), 'king richard iii')).toBe(true);
    expect(matches(who('Lot’s wife'), 'lots wife')).toBe(true);
  });
  it('never takes a blank or a different word', () => {
    for (const t of ['', '   ', '!!', 'the', 'house']) expect(matches(word('igloo'), t), t).toBe(false);
    for (const [a, t] of [['eye', 'dye'], ['mice', 'rice'], ['moss', 'boss'], ['horses', 'houses'], ['mouse', 'moose'], ['two', 'too'], ['nail', 'tail']]) expect(matches(word(a), t), `${a} / ${t}`).toBe(false);
  });
  it('never turns one name into another', () => {
    for (const [a, b] of [['Monet', 'Manet'], ['Plato', 'Pluto'], ['Hansel', 'Handel'], ['Macbeth', 'Lady Macbeth'], ['Richard III', 'Richard II'], ['Henry VIII', 'Henry VII']]) { expect(matches(who(a), b), `${a} / ${b}`).toBe(false); expect(matches(who(b), a), `${b} / ${a}`).toBe(false); }
  });
  it('never turns one country into another', () => {
    // Every country against every other one's own name, whichever way round
    const wrong: string[] = [];
    for (const p of PLACES) for (const q of PLACES) if (p !== q && matches(where(p.code), q.name)) wrong.push(`${p.name} takes ${q.name}`);
    expect(wrong).toEqual([]);
  });
  it('still forgives a slip in a country', () => {
    for (const [code, t] of [['ch', 'switzerlend'], ['br', 'Brasil'], ['gb', 'UK'], ['us', 'America'], ['ph', 'Philipines'], ['ar', 'argentna'], ['za', 'south africa']]) expect(matches(where(code), t), t).toBe(true);
    expect(matches(where('gb'), 'England')).toBe(false);
  });
});

describe('the day’s order', () => {
  it('is the same for everybody, and a different day is different', () => {
    const d = day(), a = order('2027-01-14', d), b = order('2027-01-14', d); expect(a).toEqual(b); expect(a).toHaveLength(BANNERS);
    expect(new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(order(`2027-01-${i + 10}`, d)))).size).toBeGreaterThan(8);
  });
  it('goes easy, medium, hard, with every kind once in each and never two of a kind running', () => {
    for (let i = 0; i < 200; i++) {
      const o = order(`day ${i}`, day()); expect(o.map((x) => x.level)).toEqual(LEVELS.flatMap((l) => Array(5).fill(l)));
      LEVELS.forEach((_, n) => expect(o.slice(n * 5, n * 5 + 5).map((x) => x.banner.kind).sort()).toEqual([...KIND_IDS].sort()));
      for (let n = 1; n < o.length; n++) expect(o[n].banner.kind).not.toBe(o[n - 1].banner.kind);
    }
  });
});

describe('the marks', () => {
  const all = (ms: number) => scoreFlyby(day(), 'd', order('d', day()).map((x) => ({ text: x.banner.answers[0], ms })));
  it('make exactly 100 for a perfect day, and 70 for a perfect slow one', () => { expect(all(0).total).toBe(100); expect(all(3000).total).toBe(100); expect(all(15000).total).toBe(70); expect(all(0).each).toEqual([4, 4, 4, 4, 4, 6, 6, 6, 6, 6, 10, 10, 10, 10, 10]); });
  it('slide evenly in between', () => { expect(worth(9000)).toBeCloseTo(0.85, 6); expect(worth(99999)).toBeCloseTo(0.7, 6); expect(worth(-5)).toBe(1); });
  it('give nothing for wrong, blank or missing', () => { expect(scoreFlyby(day(), 'd', []).total).toBe(0); expect(scoreFlyby(day(), 'd', order('d', day()).map(() => ({ text: 'zebra crossing', ms: 100 }))).total).toBe(0); });
});

describe('validateFlyby', () => {
  it('passes a good day and never throws on a bad one', () => { expect(validateFlyby(day())).toEqual([]); for (const x of [null, 3, 'x', [], {}, { v: 1 }, { v: 1, easy: [null], medium: 4, hard: {} }]) expect(validateFlyby(x).length, JSON.stringify(x)).toBeGreaterThan(0); });
  const bad: [string, (d: FlybyDay) => void][] = [
    ['a level with four', (d) => void d.easy.pop()], ['two of a kind', (d) => void (d.easy[1] = { ...d.easy[0] })], ['three lines', (d) => void (d.easy[0].lines = ['A', 'B', 'C'])],
    ['a long line', (d) => void (d.easy[0].lines = ['A'.repeat(LINE_MAX + 1)])], ['no answers', (d) => void (d.easy[0].answers = [])], ['the answer on the banner', (d) => void (d.easy[0].lines = ['AN IGLOO, IS WHAT'])],
    ['a torn banner with no tear', (d) => void (d.easy.find((b) => b.kind === 'torn')!.lines = ['NOTHING MISSING'])], ['two things in common', (d) => void (d.easy.find((b) => b.kind === 'common')!.lines = ['TREES, CARS'])],
    ['no such country', (d) => void (d.easy.find((b) => b.kind === 'place')!.place = { code: 'zz', as: 'flag' })], ['a flag with a twin', (d) => { const b = d.easy.find((x) => x.kind === 'place')!; b.place = { code: 'td', as: 'flag' }; b.answers = ['Chad']; }],
  ];
  it.each(bad)('catches %s', (_, spoil) => { const d = day(); spoil(d); expect(validateFlyby(d).length).toBeGreaterThan(0); });
});

describe('the places', () => {
  const usable = PLACES.flatMap((p) => (['flag', 'outline'] as const).filter((as) => p[as]).map((as) => ({ code: p.code, as })));
  it('are at least ninety countries, all with a picture', () => { expect(PLACES.filter((p) => p.flag || p.outline).length).toBeGreaterThanOrEqual(90); expect(usable.filter((p) => !canDraw(p))).toEqual([]); });
  it('fit in 200 KB', () => { const at = (f: string) => fs.statSync(path.join(root, 'src/games/flyby/places', f)).size; expect(at('flags.json') + at('outlines.json')).toBeLessThan(200 * 1024); });
  it('all draw, and stay inside their cloth', () => {
    for (const p of usable) {
      let n = 0, bad = 0; const ok = (...v: number[]) => { n++; for (const x of v) if (!Number.isFinite(x)) bad++; };
      const pen = new Proxy({} as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : (...v: unknown[]) => ok(...v.filter((x): x is number => typeof x === 'number'))), set: (t, k, v) => { t[k as string] = v; return true; } });
      const d = drawPlace(p); expect(d.shape, `${p.code} ${p.as}`).toBeGreaterThan(0.1); d.draw(pen as unknown as CanvasRenderingContext2D, 300 * d.shape, 300); expect(n, `${p.code} ${p.as}`).toBeGreaterThan(3); expect(bad, `${p.code} ${p.as}`).toBe(0);
    }
  });
});

describe('the days written so far', () => {
  it('are at least fourteen', () => expect(days.length).toBeGreaterThanOrEqual(14));
  it.each(days)('$name is ready to fly', ({ p }) => { expect(p.problems).toEqual([]); expect(p.blanks).toEqual([]); expect(faults(p.d)).toEqual([]); expect(validateFlyby(p.d)).toEqual([]); });
  it('never use a banner or an answer twice', () => expect(repeats(days.map(({ name, p }) => ({ name, d: p.d })))).toEqual([]));
  it('take every answer they list, and nobody else’s', () => {
    const all = days.flatMap(({ name, p }) => LEVELS.flatMap((l) => p.d[l].map((b) => ({ name, b }))));
    for (const { name, b } of all) for (const a of accepted(b)) expect(matches(b, a), `${name}: ${a}`).toBe(true);
    for (const x of all) for (const y of all) if (x !== y && x.b.kind === y.b.kind) expect(matches(x.b, y.b.answers[0]), `${x.b.answers[0]} takes ${y.b.answers[0]}`).toBe(false);
  });
});

describe('npm run flyby', () => {
  it('starts, checks and puts a day', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flyby-')), said: string[] = [], go = (...a: string[]) => run(a, { root: tmp, out: (s) => void said.push(s) });
    try {
      fs.mkdirSync(path.join(tmp, 'public/days'), { recursive: true }); fs.copyFileSync(path.join(root, 'public/days/default.json'), path.join(tmp, 'public/days/default.json')); fs.copyFileSync(path.join(root, 'public/days/index.json'), path.join(tmp, 'public/days/index.json'));
      expect(await go('new', 'lake')).toBe(0); expect(await go('new', 'lake')).toBe(1); expect(await go('check', 'lake')).toBe(1); expect(await go('put', 'lake', 'default')).toBe(1); expect(said.join('\n')).toContain('???');
      fs.copyFileSync(path.join(folder, 'slipper.flyby'), path.join(tmp, 'banners/slipper.flyby')); expect(await go('check', 'slipper')).toBe(0); expect(await go('cold', 'slipper')).toBe(0); expect(await go('places')).toBe(0);
      expect(await go('put', 'slipper', 'default')).toBe(0); expect(validateFlyby(JSON.parse(fs.readFileSync(path.join(tmp, 'public/days/default.json'), 'utf8')).games.flyby)).toEqual([]);
      expect(await go('check', 'nosuchday')).toBe(1); expect(await go('dance')).toBe(1);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  });
});
