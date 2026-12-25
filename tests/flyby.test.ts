// Flyby: how a trip goes, what a banner costs you if you look away, what time it is on the lake, and the answers inside the file.
import { beforeEach, describe, expect, it } from 'vitest';
import { useFS } from '../src/core/fs';
import { BANNERS } from '../src/games/flyby/data';
import * as fb from '../src/games/flyby/logic';
import { hourFor, hourOf, MIDNIGHT } from '../src/games/flyby/when';
import { useGameState } from '../src/games/state';
import { parseTicket, readSaveData, ticketContent } from '../src/games/tickets';

const DAY = '2026-12-19', N = () => useFS.getState().nodes;
const fly = (n: number, text = 'moss', ms = 2000) => { for (let i = 0; i < n; i++) { fb.appear(DAY); fb.hand(DAY, text, ms); } };
beforeEach(() => { useGameState.setState({ records: {} }); });

describe('a trip', () => {
  it('goes from the opening, through fifteen banners, to the ending, and home', () => {
    const step = () => fb.stepOf(fb.record(DAY)); expect(step()).toBe('opening'); fb.begin(DAY); expect(step()).toBe('banners'); fly(14); expect(step()).toBe('banners'); fly(1); expect(step()).toBe('ending'); expect(fb.finished(DAY)).toBe(true); fb.goHome(DAY); expect(step()).toBe('home');
  });
  it('is five banners to a catch', () => { expect([0, 4, 5, 9, 10, 14, 15].map(fb.catchOf)).toEqual([0, 0, 1, 1, 2, 2, 2]); expect(fb.levelOf(7)).toBe('medium'); });
  it('takes an answer once, only while a banner is up, and tidies it', () => {
    fb.begin(DAY); fb.hand(DAY, 'early', 10); expect(fb.record(DAY).given).toEqual([]); fb.appear(DAY); fb.hand(DAY, '  ice   cream ', 1234.6); fb.hand(DAY, 'again', 1300); expect(fb.record(DAY).given).toEqual([{ text: 'ice cream', ms: 1235 }]);
    fb.appear(DAY); fb.hand(DAY, 'x'.repeat(200), 99999); expect(fb.record(DAY).given![1]).toEqual({ text: 'x'.repeat(fb.TEXT_MAX), ms: fb.TIME });
  });
  it('loses the banner that was up when you look away or close the window, and nothing else', () => {
    fb.begin(DAY); expect(fb.lose(DAY)).toBe(false); expect(fb.record(DAY).given).toEqual([]); fb.appear(DAY); expect(fb.lose(DAY)).toBe(true); expect(fb.lose(DAY)).toBe(false); expect(fb.record(DAY).given).toEqual([{ text: '', ms: fb.TIME }]);
  });
  it('never takes a sixteenth, and begins only once', () => { fb.begin(DAY); fly(20); expect(fb.record(DAY).given).toHaveLength(BANNERS); fb.begin(DAY); expect(fb.record(DAY).given).toHaveLength(BANNERS); });
  it('can’t go home before the last banner', () => { fb.begin(DAY); fly(3); fb.goHome(DAY); expect(fb.record(DAY).home).toBeUndefined(); });
});
describe('the time on the lake', () => {
  it('is morning, afternoon and midnight, on any day of the year, with the sun up for the first two', () => { for (const d of ['2026-01-01', '2026-06-21', '2026-12-21', '2027-03-20']) { expect(hourOf(d, 0)).toBeGreaterThan(8); expect(hourOf(d, 0)).toBeLessThan(9.6); expect(hourOf(d, 1)).toBeGreaterThan(13.8); expect(hourOf(d, 1)).toBeLessThan(16.6); expect(hourOf(d, 2)).toBe(MIDNIGHT); } });
  it('only ever moves forwards, and never past midnight while they fish', () => { let was = 0; for (let n = 0; n <= 15; n++) { const h = hourFor(DAY, n); expect(h).toBeGreaterThan(was); was = h; } expect(was).toBeLessThan(24); });
});
describe('the file', () => {
  it('holds the answers, once there are fifteen', () => {
    const made = useFS.getState().createFile('tasks', 'Flyby.flby', ticketContent('flyby', DAY)), id = made.ok ? made.ids![0] : ''; expect(fb.flybyBadge(N()[id], DAY, N()).kind).toBe('none'); fb.begin(DAY); fly(6); expect(fb.canSave(DAY)).toBe(false); expect(fb.saveFlyby(DAY, id)).toBeNull(); expect(fb.flybyBadge(N()[id], DAY, N())).toEqual({ kind: 'progress', value: 0.4 });
    fly(9, 'horses', 4100); expect(fb.saveFlyby(DAY, id)).toBe(id); const t = N()[id].content!; expect(parseTicket(t)).toEqual({ game: 'flyby', day: DAY }); const s = readSaveData<fb.FlybySave>(t)!; expect(s.day).toBe(DAY); expect(s.given).toHaveLength(BANNERS); expect(s.given[14]).toEqual({ text: 'horses', ms: 4100 }); expect(fb.flybyBadge(N()[id], DAY, N()).kind).toBe('done');
  });
  it('makes a new file in Finished when the first one is gone', () => { fb.begin(DAY); fly(15); const id = fb.saveFlyby(DAY, 'nothing')!; expect(N()[id].parent).toBe('finished'); expect(N()[id].name).toBe('Flyby.flby'); });
});
