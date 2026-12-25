import { describe, expect, it } from 'vitest';
import { heavens } from '../src/world/almanac';
import { WEATHER } from '../src/world/conditions';
import { rising } from '../src/world/mist';

const at = (day: string, hour: number, w: keyof typeof WEATHER = 'clear', more = {}, ice = 0) => { const t = new Date(`${day}T00:00:00`); t.setMinutes(hour * 60); return rising(t, heavens(t).sunAlt, { ...WEATHER[w], wind: 1, ...more }, ice); };
describe('mist off the lake', () => {
  it('comes on cold, still autumn mornings and has gone by lunch', () => { expect(at('2026-10-10', 6.5)).toBeGreaterThan(0.6); expect(at('2026-10-10', 12)).toBe(0); expect(at('2026-10-10', 20)).toBe(0); expect(at('2026-10-10', 1)).toBe(0); });
  it('keeps away in wind and rain and over ice', () => { expect(at('2026-10-10', 6.5, 'clear', { wind: 7 })).toBe(0); expect(at('2026-10-10', 6.5, 'rain')).toBe(0); expect(at('2026-10-10', 6.5, 'clear', {}, 1)).toBe(0); });
  it('never jumps as the morning goes by', () => { let was = at('2026-10-10', 0); for (let h = 0.05; h < 14; h += 0.05) { const now = at('2026-10-10', h); expect(Math.abs(now - was)).toBeLessThan(0.06); was = now; } });
  it('is less in spring, when the water is as cold as the air', () => { expect(at('2026-05-05', 5.5)).toBeLessThan(at('2026-10-10', 6.5) * 0.6); });
});
