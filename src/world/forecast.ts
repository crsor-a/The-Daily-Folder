// The day's weather, written as one line in the day file:
//
//   "weather": "thunderstorm"
//   "weather": ["fog", "10:00 fair", "17:00 thunderstorm"]     changes as the player's own clock passes each time
//   "weather": "rain wind=12 fog=6"                            any amount from conditions.ts, adjusted
//
// No line at all is fine: the date picks believable weather for the season, the same for everyone.
// No three.js in here, so the day loader and tests can use it.
import { CONDITION_KEYS, WEATHER, isWeather, mixConditions, type Conditions, type WeatherId } from './conditions';
import { dayKey, parseDayKey } from '../core/time';
import { seeded } from '../games/tickets';

export type WeatherLine = string | string[];
export interface Spell { from: number; id: WeatherId; conditions: Conditions } // from = minutes after local midnight

/** Weather takes this long to turn into the next, in minutes. */
const CHANGEOVER = 40;

function parseSpell(text: string): Spell | null {
  const words = text.trim().split(/\s+/);
  let from = 0;
  const at = /^(\d{1,2}):(\d\d)$/.exec(words[0] ?? '');
  if (at) {
    from = Number(at[1]) * 60 + Number(at[2]);
    if (Number(at[1]) > 23 || Number(at[2]) > 59) return null;
    words.shift();
  }
  const id = (words.shift() ?? '').toLowerCase();
  if (!isWeather(id)) return null;
  const conditions: Conditions = { ...WEATHER[id] };
  for (const w of words) {
    const m = /^([a-zA-Z]+)=(-?\d*\.?\d+)$/.exec(w);
    if (!m || !CONDITION_KEYS.includes(m[1] as keyof Conditions)) return null;
    conditions[m[1] as keyof Conditions] = Math.max(0, Number(m[2]));
  }
  return { from, id, conditions };
}

/** Reads a weather line. Null when any part of it is wrong, so a typo is caught instead of half-working. */
export function parseWeather(line: unknown): Spell[] | null {
  const parts = typeof line === 'string' ? [line] : Array.isArray(line) ? line : null;
  if (!parts || !parts.length || !parts.every((p) => typeof p === 'string')) return null;
  const spells = parts.map(parseSpell);
  if (spells.some((s) => !s)) return null;
  for (let i = 1; i < spells.length; i++) if (spells[i]!.from <= spells[i - 1]!.from) return null;
  return spells as Spell[];
}

// Rough odds for a mild northern climate. Never the player's own location.
type Odds = Partial<Record<WeatherId, number>>;
const WINTER: Odds = { clear: 8, fair: 8, cloudy: 12, overcast: 14, mist: 5, fog: 7, drizzle: 8, rain: 8, sleet: 5, flurries: 9, snow: 10, blizzard: 2, frost: 9, windy: 5 };
const SPRING: Odds = { clear: 12, fair: 20, cloudy: 14, overcast: 9, mist: 6, fog: 3, drizzle: 7, rain: 9, sunshower: 8, clearing: 7, hail: 2, windy: 8, thunderstorm: 2, frost: 2 };
const SUMMER: Odds = { clear: 20, fair: 24, cloudy: 11, overcast: 5, mist: 4, rain: 5, downpour: 4, sunshower: 6, clearing: 5, thunderstorm: 9, heatwave: 7, hail: 1, duststorm: 1, windy: 3 };
const AUTUMN: Odds = { clear: 9, fair: 13, cloudy: 14, overcast: 12, mist: 10, fog: 9, drizzle: 8, rain: 11, downpour: 4, clearing: 5, windy: 10, thunderstorm: 2, frost: 3 };

/** The weather for a date with no line in its day file. */
export function seasonalWeather(day: string): WeatherId {
  const m = parseDayKey(day).getMonth();
  const odds = m <= 1 || m === 11 ? WINTER : m <= 4 ? SPRING : m <= 7 ? SUMMER : AUTUMN;
  const list = Object.entries(odds) as [WeatherId, number][];
  let r = seeded(`weather:${day}`)() * list.reduce((n, [, x]) => n + x, 0);
  for (const [id, x] of list) if ((r -= x) < 0) return id;
  return 'fair';
}

/** Everything there is to know about the weather at one moment. */
export function weatherAt(line: unknown, now: Date): { id: WeatherId; conditions: Conditions } {
  return weatherOn(parseWeather(line) ?? parseWeather(seasonalWeather(dayKey(now)))!, now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + now.getMilliseconds() / 60000);
}
/** The same, for spells already read and minutes after midnight. again: the day before had these spells too, so just after midnight its last one is still giving way to the first. */
export function weatherOn(spells: Spell[], min: number, again = false): { id: WeatherId; conditions: Conditions } {
  let i = 0;
  while (i + 1 < spells.length && min >= spells[i + 1].from) i++;
  const cur = spells[i], n = spells.length;
  const at = (k: number): Conditions => {
    const from = k ? spells[k].from : 0, prev = k ? () => at(k - 1) : again && n > 1 ? () => spells[n - 1].conditions : null, t = Math.min(1, (min - from) / CHANGEOVER);
    return !prev || t >= 1 ? { ...spells[k].conditions } : mixConditions(prev(), spells[k].conditions, t * t * (3 - 2 * t));
  };
  return { id: cur.id, conditions: at(i) };
}
