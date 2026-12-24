// The shared weather: the one line in a day file, how it changes through the day, the sky's timetable, and the frame-rate keeper.
import { describe, it, expect, vi } from 'vitest';
import { parseWeather, seasonalWeather, weatherAt } from '../src/world/forecast';
import { CONDITION_KEYS, WEATHER, WEATHER_IDS, mixConditions } from '../src/world/conditions';
import { heavens } from '../src/world/almanac';
import { Governor, LEVELS } from '../src/world/quality';
import { addDays } from '../src/core/time';
import { fixed } from '../src/world/world';

const at = (day: string, time: string) => new Date(`${day}T${time}:00`);

import { CUT, OwnClock, overnight, pace, rushAt, skyGlow, type Moment } from '../src/world/passage';
import { weatherOn } from '../src/world/forecast';
describe('the weather line', () => {
  it('takes any kind of weather by name', () => { for (const id of WEATHER_IDS) expect(parseWeather(id)?.[0].id).toBe(id); });
  it('takes several, each starting at a time', () => {
    expect(parseWeather(['fog', '10:00 fair', '17:30 thunderstorm'])!.map((s) => [s.from, s.id])).toEqual([[0, 'fog'], [600, 'fair'], [1050, 'thunderstorm']]);
  });
  it('takes adjustments', () => { const [s] = parseWeather('rain wind=12 fog=6.5')!; expect(s.conditions).toEqual({ ...WEATHER.rain, wind: 12, fog: 6.5 }); });
  it('never touches the presets it starts from', () => { const was = WEATHER.rain.wind; parseWeather('rain wind=99'); expect(WEATHER.rain.wind).toBe(was); });
  it.each([['a kind that doesn’t exist', 'thunderstrom'], ['an amount that doesn’t exist', 'rain windy=12'], ['a number that isn’t one', 'rain wind=lots'], ['an impossible time', ['fog', '25:00 rain']], ['times out of order', ['fog', '17:00 rain', '10:00 fair']], ['nothing', ''], ['an empty list', []], ['a number', 7], ['no line', undefined], ['a built-in word', 'constructor']])('refuses %s', (_why, line) => expect(parseWeather(line)).toBeNull());
});

describe('through the day', () => {
  const line = ['fog', '10:00 fair', '17:00 thunderstorm'];
  it('changes when the player’s own clock gets there', () => {
    expect(weatherAt(line, at('2026-06-21', '09:59')).id).toBe('fog'); expect(weatherAt(line, at('2026-06-21', '10:00')).id).toBe('fair'); expect(weatherAt(line, at('2026-06-21', '23:59')).id).toBe('thunderstorm');
  });
  it('rolls in over forty minutes instead of snapping', () => {
    const rain = (t: string) => weatherAt(line, at('2026-06-21', t)).conditions.rain;
    expect(rain('17:00')).toBe(0); expect(rain('17:20')).toBeGreaterThan(0); expect(rain('17:20')).toBeLessThan(WEATHER.thunderstorm.rain); expect(rain('17:40')).toBe(WEATHER.thunderstorm.rain);
  });
  it('falls back to the season when a line can’t be read', () => expect(weatherAt('thunderstrom', at('2026-06-21', '12:00')).id).toBe(seasonalWeather('2026-06-21')));
});

describe('days with no line', () => {
  const year = Array.from({ length: 365 }, (_, i) => addDays('2026-01-01', i));
  it('are the same for everyone', () => { for (const d of year.slice(0, 30)) expect(seasonalWeather(d)).toBe(seasonalWeather(d)); });
  it('suit the season', () => {
    const cold = ['snow', 'blizzard', 'flurries', 'sleet', 'frost'], hot = ['heatwave', 'duststorm'];
    for (const d of year) { const m = Number(d.slice(5, 7)), w = seasonalWeather(d); if (m >= 6 && m <= 8) expect(cold).not.toContain(w); if (m === 12 || m <= 2) expect(hot).not.toContain(w); }
  });
  it('vary: a year sees nearly everything, and no kind takes over', () => {
    const n = new Map<string, number>(); for (const d of year) n.set(seasonalWeather(d), (n.get(seasonalWeather(d)) ?? 0) + 1);
    expect(n.size).toBeGreaterThanOrEqual(WEATHER_IDS.length - 3); expect(Math.max(...n.values())).toBeLessThan(80);
  });
});

describe('every kind of weather', () => {
  it('sets every amount to a sensible number', () => { for (const id of WEATHER_IDS) for (const k of CONDITION_KEYS) { expect(Number.isFinite(WEATHER[id][k]), `${id}.${k}`).toBe(true); expect(WEATHER[id][k], `${id}.${k}`).toBeGreaterThanOrEqual(0); } });
  it('is different from every other', () => { const seen = new Set(WEATHER_IDS.map((id) => JSON.stringify(WEATHER[id]))); expect(seen.size).toBe(WEATHER_IDS.length); });
  it('mixes cleanly from one end to the other', () => { const a = WEATHER.clear, b = WEATHER.blizzard; expect(mixConditions(a, b, 0)).toEqual(a); expect(mixConditions(a, b, 1)).toEqual(b); for (const t of [0.1, 0.5, 0.9]) for (const k of CONDITION_KEYS) { const v = mixConditions(a, b, t)[k]; expect(v).toBeGreaterThanOrEqual(Math.min(a[k], b[k]) - 1e-9); expect(v).toBeLessThanOrEqual(Math.max(a[k], b[k]) + 1e-9); } });
});

describe('the sky’s timetable', () => {
  const peak = (day: string) => Math.max(...Array.from({ length: 96 }, (_, i) => heavens(new Date(+at(day, '00:00') + i * 9e5)).sunAlt));
  it('puts the sun highest around noon, and higher in June than December', () => {
    expect(peak('2026-06-21')).toBeCloseTo(69.4, 0); expect(peak('2026-12-21')).toBeCloseTo(22.6, 0);
    expect(heavens(at('2026-12-21', '12:00')).sunAlt).toBeGreaterThan(21); expect(heavens(at('2026-12-21', '00:00')).sunAlt).toBeLessThan(-60);
  });
  it('rises in the east and sets in the west', () => { expect(heavens(at('2026-03-20', '08:00')).sun.x).toBeGreaterThan(0.3); expect(heavens(at('2026-03-20', '17:00')).sun.x).toBeLessThan(-0.3); });
  it('knows the real moon', () => { expect(heavens(new Date('2024-04-08T18:21:00Z')).moonLit).toBeLessThan(0.01); expect(heavens(new Date('2025-01-13T22:27:00Z')).moonLit).toBeGreaterThan(0.99); });
});

describe('keeping it smooth', () => {
  const make = (level: 'low' | 'standard' | 'rich' | 'high', fixed = false) => { const changed = vi.fn(); return { g: new Governor({ getExtension: () => null } as any, level, fixed, changed), changed }; };
  /** Plays for a while on a computer whose frame time depends on how many pixels are drawn. */
  const play = (g: Governor, cost: (pixels: number) => number, frames = 4000) => { for (let i = 0; i < frames; i++) g.frame(cost(LEVELS[g.level].pixels * g.scale ** 2)); };
  const vsync = (ms: number, hz = 60) => Math.max(1, Math.ceil((ms * hz) / 1000 - 1e-6)) / hz;
  it('leaves a computer that keeps up alone', () => { const { g } = make('standard'); play(g, () => 1 / 60); expect([g.level, g.scale]).toEqual(['standard', 1]); });
  it('draws less until a slow computer keeps up', () => { const { g } = make('standard'); play(g, (p) => vsync(p / 30000)); expect(LEVELS[g.level].pixels * g.scale ** 2 / 30000).toBeLessThan(17); expect(g.fps).toBeGreaterThan(55); });
  it('puts the picture back when a battery saver holds everything at 30', () => { const { g } = make('standard'); play(g, () => 1 / 30, 8000); expect([g.level, g.scale]).toEqual(['standard', 1]); });
  it('helps a computer that can barely draw at all', () => { const { g } = make('standard'); play(g, (p) => p / 1.7e6, 60); expect(g.level).toBe('low'); expect(g.fps).toBeLessThan(10); });
  it('does nothing when told exactly how to draw', () => { const { g, changed } = make('high', true); play(g, () => 1 / 12); expect(changed).not.toHaveBeenCalled(); });
  it('ignores the gap after coming back from another tab', () => { const { g } = make('standard'); for (let i = 0; i < 400; i++) g.frame(i % 10 ? 1 / 60 : 4); expect(g.level).toBe('standard'); });
});

describe('a game with its own hour', () => {
  it('keeps today’s date and never moves', () => {
    vi.useFakeTimers(); vi.setSystemTime(at('2026-12-22', '09:15'));
    const clock = fixed('21:30')!; expect(clock().getTime()).toBe(at('2026-12-22', '21:30').getTime());
    vi.setSystemTime(at('2026-12-22', '13:00')); expect(clock().getTime()).toBe(at('2026-12-22', '21:30').getTime()); vi.useRealTimers();
  });
  it('uses the player’s own clock when it has none, or can’t be read', () => { expect(fixed()).toBeUndefined(); expect(fixed('half nine')).toBeUndefined(); });
});

describe('time running fast', () => {
  const winter = '2026-12-23', hours = (m: Moment) => m.day * 24 + m.hour;
  it('leaves an ordinary pace completely alone', () => { for (const s of [0, 1]) { expect(rushAt(s)).toBe(0); expect(pace(s, 0.01, 1.3)).toBe(1); } });
  it('hurries the clouds, but never past what an eye can follow', () => {
    let was = 1; for (const s of [1, 5, 36, 300, 5000, 10000, 1e6]) { const k = pace(s, 0.0105, 1.3); expect(k).toBeGreaterThanOrEqual(was); expect(k * 0.0105).toBeLessThan(1.3); was = k; }
  });
  it('knows how bright the sky will be, with no steps on the way down', () => {
    for (const solid of [0, 0.5, 1]) { let was = Infinity; for (let a = 40; a >= -20; a -= 0.05) { const g = skyGlow(a, solid, 0); expect(g).toBeLessThanOrEqual(was); if (was < Infinity) expect(was / g).toBeLessThan(1.1); was = g; } }
  });
  it('watches a night through: exact ends, always forwards, a soft start and stop, and longest at dusk and dawn', () => {
    for (const day of [winter, '2026-06-21', '2026-03-28', '2026-10-24']) {
      const f = overnight({ day: 0, hour: 16.5 }, { day: 1, hour: 8.67 }, day), at = (u: number) => hours(f(u)); expect(f(0)).toEqual({ day: 0, hour: 16.5 }); expect(at(1)).toBeCloseTo(32.67, 6); expect(f(1).day).toBe(1);
      let was = 16.5, most = 0; for (let i = 1; i <= 720; i++) { const h = at(i / 720); expect(h).toBeGreaterThanOrEqual(was); most = Math.max(most, h - was); was = h; } expect(most * 60).toBeLessThan(CUT / 60 / 4);
      expect(at(0.01) - 16.5).toBeLessThan(0.01); expect(32.67 - at(0.99)).toBeLessThan(0.01);
    }
    const f = overnight({ day: 0, hour: 16.5 }, { day: 1, hour: 8.67 }, winter), long = (a: number, b: number) => { let n = 0; for (let i = 0; i < 2000; i++) { const h = hours(f(i / 2000)); if (h >= a && h < b) n++; } return n / (b - a); }; expect(long(30.8, 32.2)).toBeGreaterThan(2 * long(22, 26));
  });
  it('keeps the day it opened on, and never jumps at midnight, even when the clocks change', () => {
    for (const day of [winter, '2026-03-29', '2026-10-25', '2026-03-08', '2026-11-01']) {
      const c = new OwnClock(day); expect(c.time({ day: 0, hour: 24 })).toBe(c.time({ day: 1, hour: 0 })); const noon = new Date(c.time({ day: 1, hour: 12 })); expect(noon.getHours()).toBe(12);
      let was = c.time({ day: 0, hour: 9 }); for (let h = 9.1; h < 36; h += 0.1) { const t = c.time({ day: 0, hour: h }); expect(t - was).toBeGreaterThan(5e5 / 2); expect(t - was).toBeLessThan(4.5e5); was = t; }
    }
    expect(OwnClock.of(winter, new Date(2027, 0, 1)).day).toBe(winter); expect(OwnClock.of('showroom', new Date(2027, 0, 1)).day).toBe('2027-01-01');
  });
  it('carries the weather across midnight without a step', () => {
    const line = parseWeather(['fog', '10:00 fair', '17:00 thunderstorm'])!, get = (h: number) => weatherOn(line, (h % 24) * 60, h >= 24).conditions; let was = get(16);
    for (let h = 16; h < 34; h += 0.01) { const c = get(h); for (const k of CONDITION_KEYS) expect(Math.abs(c[k] - was[k])).toBeLessThan(0.06 * Math.max(1, Math.abs(WEATHER.thunderstorm[k] - WEATHER.fog[k]), Math.abs(WEATHER.fair[k] - WEATHER.thunderstorm[k]))); was = c; }
    expect(get(23.99).rain).toBeGreaterThan(0.5); expect(get(30).fog).toBe(WEATHER.fog.fog);
  });
  it('gives a single kind of weather all night', () => { const s = parseWeather('snow')!; expect(weatherOn(s, 5, true).conditions).toEqual(weatherOn(s, 1200).conditions); });
});
