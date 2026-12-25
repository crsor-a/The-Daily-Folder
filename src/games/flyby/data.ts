// A day of Flyby, as it appears in a day file under `games.flyby`: fifteen banners, five to a level, one of each kind in every level.
// Nobody writes this by hand. A day is a plain text file in banners/ (docs/writing-a-flyby.md), and `npm run flyby -- put` turns it into this.
import { seeded } from '../tickets';

export type Level = 'easy' | 'medium' | 'hard';
export type Kind = 'definition' | 'sender' | 'torn' | 'common' | 'place';
export interface Banner {
  kind: Kind;
  /** One or two lines of at most 30. A torn word is ▒▒▒. Left out for a place. */
  lines?: string[];
  place?: { code: string; as: 'flag' | 'outline' };
  /** The one the reveal shows comes first; the rest also count. */
  answers: string[];
}
export interface FlybyDay { v: 1; easy: Banner[]; medium: Banner[]; hard: Banner[] }

export const LEVELS: Level[] = ['easy', 'medium', 'hard'];
/** name: what the kind is called. ask: what the answer box says over it. */
export const KINDS: Record<Kind, { name: string; ask: string }> = {
  definition: { name: 'Definition', ask: 'What’s the word?' },
  sender: { name: 'Who Paid for This?', ask: 'Name the sender.' },
  torn: { name: 'Torn', ask: 'What’s the missing word?' },
  common: { name: 'In Common', ask: 'One word links all three.' },
  place: { name: 'Where’s This?', ask: 'Name the country.' },
};
export const KIND_IDS = Object.keys(KINDS) as Kind[];

export const LINE_MAX = 30, LINES_MAX = 2;
/** The hole in a torn banner. */
export const TEAR = '▒▒▒';
/** Fifteen banners: five in each of three levels. */
export const BANNERS = LEVELS.length * KIND_IDS.length;

const shuffle = <T,>(list: T[], rnd: () => number): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/**
 * The day's fifteen, in the order they fly: easy, then medium, then hard. The date decides the order inside each level, the same for everybody.
 * Two of a kind never follow each other, not even where one level meets the next.
 */
export function order(day: string, d: FlybyDay): { level: Level; banner: Banner }[] {
  const out: { level: Level; banner: Banner }[] = [];
  for (const level of LEVELS) {
    const rnd = seeded(`flyby:${day}:order:${level}`), last = out[out.length - 1]?.banner.kind; let five = shuffle(d[level], rnd);
    for (let i = 0; i < 20 && last && five[0]?.kind === last; i++) five = shuffle(d[level], rnd);
    out.push(...five.map((banner) => ({ level, banner })));
  }
  return out;
}
