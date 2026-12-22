// Games that are built but not in the released lineup yet. They work while developing, in tests, and on their own page.
// Crawford waits for its people: it joins by itself once src/games/crawford/people/index.ts exists.
import type { GameId } from '../core/fs';

const crawfordHasPeople = Object.keys(import.meta.glob('./crawford/people/index.ts')).length > 0;
export const HELD_BACK: ReadonlySet<GameId> = new Set<GameId>(import.meta.env.PROD && !crawfordHasPeople ? ['crawford'] : []);
