// Games that are built but not in the released lineup yet. They work while developing, in tests, and on their own page.
// Crawford waited here for its people. They exist now (src/games/crawford/people/index.ts), so nothing is held back.
import type { GameId } from '../core/fs';

const crawfordHasPeople = Object.keys(import.meta.glob('./crawford/people/index.ts')).length > 0;
/** Gavel is still being built (docs/gavel-plan.md). */
const gavelIsFinished = false;
export const HELD_BACK: ReadonlySet<GameId> = new Set<GameId>(import.meta.env.PROD ? [...(crawfordHasPeople ? [] : ['crawford' as const]), ...(gavelIsFinished ? [] : ['gavel' as const])] : []);
