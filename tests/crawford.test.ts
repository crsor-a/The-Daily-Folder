// Crawford: the ten chairs, the day's rules, how a night goes, and the photograph inside the file.
import { beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { childrenOf, useFS } from '../src/core/fs';
import { checkCrawford } from '../src/games/crawford/check';
import { GUESTS, validateCrawford, type CrawfordPuzzle } from '../src/games/crawford/data';
import * as cf from '../src/games/crawford/logic';
import { packPhoto, unpackPhoto } from '../src/games/crawford/photo';
import { Person } from '../src/games/crawford/scene/cast';
import { Curtain, Reel } from '../src/games/crawford/scene/reel';
import { beside, describe as about, pleases, SEATS } from '../src/games/crawford/seats';
import { useGameState } from '../src/games/state';
import { parseTicket, readSaveData, ticketContent } from '../src/games/tickets';

const DAY = '2026-12-19', files = path.resolve(__dirname, '../public/days');
const P: CrawfordPuzzle = JSON.parse(fs.readFileSync(path.join(files, 'default.json'), 'utf8')).games.crawford;
const broken = (f: (p: CrawfordPuzzle) => void) => { const p = structuredClone(P); f(p); return validateCrawford(p).join(' '); };
const N = () => useFS.getState().nodes;
const PIC = `data:image/jpeg;base64,${btoa(Array.from({ length: 90_001 }, (_, i) => String.fromCharCode((i * 7919 + (i >> 3)) & 255)).join(''))}`;
beforeEach(() => { useFS.getState().reset('tabby'); useGameState.setState({ records: {} }); });
/** Plays the night, taking these chairs in order. */
const night = (chairs: number[]) => { cf.begin(DAY); chairs.forEach((c, i) => { cf.arrived(DAY); cf.name(DAY, P, P.guests[i].id); cf.heard(DAY); cf.hold(DAY, c); cf.submit(DAY); cf.gone(DAY); }); };
const ORDER = [9, 1, 2, 6, 7, 10, 4, 3, 8, 5];

describe('the ten chairs', () => {
  it('sit opposite each other in pairs, with a neighbour on each side', () => {
    for (const s of SEATS) { expect(SEATS[s.opposite - 1].opposite).toBe(s.n); for (const b of beside(s.n)) expect(beside(b)).toContain(s.n); expect(about(s.n)).toMatch(/^[A-Z].{8,}$/); }
    expect(SEATS.filter((s) => s.head).map((s) => s.n)).toEqual([1, 6]);
  });
  it('judge a wish by who is sitting down at that moment', () => {
    expect(pleases({ faces: 'window' }, 8, {})).toBe(true); expect(pleases({ faces: 'window' }, 3, {})).toBe(false);
    expect(pleases({ beside: 'a' }, 10, { a: 1 })).toBe(true); expect(pleases({ opposite: 'a' }, 4, { a: 8 })).toBe(true); expect(pleases({ beside: 'a' }, 4, {})).toBe(false);
    expect(pleases({ empty: 'beside' }, 1, { a: 10, b: 2 })).toBe(false); expect(pleases({ empty: 'beside' }, 1, { a: 10 })).toBe(true); expect(pleases({ not: { near: 'vent' } }, 5, {})).toBe(false); expect(pleases({ any: true }, 5, {})).toBe(true);
  });
});

describe('a night in the day file', () => {
  it('is well written, and hard but fair', () => { expect(validateCrawford(P)).toEqual([]); expect(checkCrawford(P)).toEqual([]); });
  it('is refused when something is off', () => {
    expect(broken((p) => { p.guests.pop(); })).toMatch(/exactly 10/);
    expect(broken((p) => { p.guests[1].last = p.guests[0].last; })).toMatch(/last name/);
    expect(broken((p) => { p.guests[2].says.name = 'You know who I am.'; })).toMatch(/first and last name/);
    expect(broken((p) => { p.guests[3].says.wish = 'x'.repeat(151); })).toMatch(/too long/);
    expect(broken((p) => { p.guests[0].wants = { beside: p.guests[9].id }; })).toMatch(/isn’t seated by then/);
    expect(broken((p) => { p.guests[9].wants = { beside: p.guests[0].id }; p.guests[9].says.wish = 'Next to you know who.'; })).toMatch(/never says so/);
    expect(broken((p) => { p.guests[0].wants = { near: 'bar' } as never; })).toMatch(/can only be near/);
    expect(broken((p) => { p.waiters = []; })).toMatch(/waiter/);
  });
  it('is refused when it’s too easy or can’t be thought about', () => {
    const easy = structuredClone(P); easy.guests.forEach((g) => { g.wants = { any: true }; }); expect(checkCrawford(easy).join(' ')).not.toBe('');
  });
});

describe('the night', () => {
  it('goes name, wish, chair, and only forwards', () => {
    cf.begin(DAY); expect(cf.record(DAY).step).toBe('arrive'); cf.heard(DAY); cf.hold(DAY, 3); expect(cf.submit(DAY)).toBe(false);
    cf.arrived(DAY); expect(cf.name(DAY, P, P.guests[4].id)).toBe(false); expect(cf.record(DAY)).toMatchObject({ step: 'name', wrong: 1 }); expect(cf.name(DAY, P, P.guests[0].id)).toBe(true);
    cf.heard(DAY); expect(cf.submit(DAY)).toBe(false); cf.hold(DAY, 3); cf.hold(DAY, 9); expect(cf.submit(DAY)).toBe(true); expect(cf.submit(DAY)).toBe(false);
    expect(cf.record(DAY).placed).toEqual([{ seat: 9, late: false, secs: 0, wrong: 1 }]); cf.gone(DAY); cf.arrived(DAY); cf.name(DAY, P, P.guests[1].id); cf.heard(DAY); cf.hold(DAY, 9); expect(cf.record(DAY).held).toBeNull();   // taken
  });
  it('picks a free chair when the minute is gone, and the same one every time', () => {
    const late = () => { useGameState.setState({ records: {} }); night(ORDER.slice(0, 4)); cf.arrived(DAY); cf.name(DAY, P, P.guests[4].id); cf.heard(DAY); let n = 0; while (!cf.spend(DAY, 1000)) n++; expect(n).toBe(59); return cf.record(DAY).placed![4]; };
    const a = late(); expect(a).toMatchObject({ late: true, secs: 60 }); expect(ORDER.slice(0, 4)).not.toContain(a.seat); expect(late()).toEqual(a);
  });
  it('ends with the photograph, saved once, inside its own file', () => {
    const made = useFS.getState().createFile('tasks', 'Crawford.crfd', ticketContent('crawford', DAY)), id = made.ok ? made.ids![0] : '';
    night(ORDER.slice(0, 3)); expect(cf.crawfordBadge(N()[id], DAY, N())).toEqual({ kind: 'progress', value: 3 / 11 }); expect(cf.saveCrawford(DAY, id)).toBeNull();
    useGameState.setState({ records: {} }); night(ORDER); expect(cf.record(DAY).step).toBe('photo'); expect(cf.canSave(DAY)).toBe(false); cf.shoot(DAY, PIC); expect(cf.canSave(DAY)).toBe(true);
    expect(cf.saveCrawford(DAY, id)).toBe(id); const c = N()[id].content!; expect(cf.photoIn(c)).toBe(PIC); expect(parseTicket(c)).toEqual({ game: 'crawford', day: DAY }); expect(readSaveData<cf.CrawfordSave>(c)!.placed).toHaveLength(GUESTS);
    expect(cf.record(DAY).photo).toBeUndefined(); expect(c).not.toContain('Hale'); expect(cf.crawfordBadge(N()[id], DAY, N())).toEqual({ kind: 'done' });
    expect(cf.saveCrawford(DAY, id)).toBe(id); expect(cf.photoIn(N()[id].content)).toBe(PIC);   // saving twice keeps the picture
    useFS.getState().trash([id]); const other = cf.saveCrawford(DAY, id)!; expect(other).not.toBe(id); expect(childrenOf(N(), 'finished')).toHaveLength(1);
  });
  it('counts who got their wish, for the submission stage', () => { const s = cf.scoreCrawford(P, ORDER.map((seat) => ({ seat, late: false, secs: 1, wrong: 0 }))); expect(s.each).toHaveLength(GUESTS); expect(s.pleased).toBeGreaterThan(4); expect(s.pleased).toBeLessThan(GUESTS); });
});

describe('the photograph', () => {
  it('packs smaller than a data URL and comes back exactly', () => { for (const n of [1, 2, 3, 14, 15, 16, 5000]) { const u = `data:image/jpeg;base64,${btoa(Array.from({ length: n }, (_, i) => String.fromCharCode((i * 31) & 255)).join(''))}`; expect(unpackPhoto(packPhoto(u))).toBe(u); } expect(packPhoto(PIC).length).toBeLessThan(PIC.length * 0.42); });
  it('is nothing, not a crash, when it’s damaged', () => { expect(unpackPhoto('')).toBeNull(); expect(unpackPhoto(packPhoto(PIC).slice(0, 500))).toBeNull(); });
});

describe('the invisible cast', () => {
  const someone = () => new Person({ id: 'x', role: 'guest' } as any, {} as any, {} as any).put(0, 0, 0);
  it('walks where it is told, and stops there', async () => {
    const r = new Reel(), p = someone(), done = p.walk(r, [[0, 0, 5]]); expect(p.pose.gait).toBe('walk'); r.tick(2); expect(p.at.z).toBeGreaterThan(0.5); expect(p.at.z).toBeLessThan(5);
    r.tick(9); await done; expect(p.at.z).toBeCloseTo(5); expect(p.pose.gait).toBe('stand');
  });
  it('is never dragged off its mark by a walk from the last shot', async () => {
    const r = new Reel(), p = someone(), old = p.walk(r, [[0, 0, 5]]); r.tick(1); p.put(3, 0, 3); p.sit(); r.tick(9); await old; expect(p.at.toArray()).toEqual([3, 0, 3]); expect(p.pose.gait).toBe('sit');
  });
  it('ends up in the same place when the scene is skipped', async () => {
    const r = new Reel(), p = someone(), scene = r.play(async () => { await p.walk(r, [[0, 0, 5]]); await r.wait(3); await p.walk(r, [[2, 0, 5]]); p.sit(); }); r.tick(0.5); r.skip(); await scene; expect(p.at.x).toBeCloseTo(2); expect(p.pose.gait).toBe('sit');
  });
});

describe('cutting between views', () => {
  it('only makes the newest change, however fast you click', async () => {
    const c = new Curtain(), done: string[] = []; let dark = false; const set = (on: boolean) => { dark = on; }, go = (k: string, ms: number) => c.draw(() => done.push(k), set, ms);
    await Promise.all([go('above', 30), go('above again', 40), go('desk', 5)]); expect(done).toEqual(['desk']); expect(dark).toBe(false);
  });
  it('forgets a change that was waiting when the seat is submitted', async () => {
    const c = new Curtain(), done: string[] = [], w = c.draw(() => done.push('table'), () => {}, 10); c.drop(); await w; expect(done).toEqual([]);
  });
});
