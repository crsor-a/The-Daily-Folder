// Games that are built but not in the released lineup yet. They work while developing, in tests, and on their own page.
// Flyby waits here until everything in it is finished.
// Crawford waited here for its people. They exist now (src/games/crawford/people/index.ts), so nothing is held back. Gavel waited here too, until 2026-12-24.
import type { GameId } from '../core/fs';

const crawfordHasPeople = Object.keys(import.meta.glob('./crawford/people/index.ts')).length > 0;
const gavelIsFinished = true;
const flybyIsFinished = false;
export const HELD_BACK: ReadonlySet<GameId> = new Set<GameId>(import.meta.env.PROD ? [...(crawfordHasPeople ? [] : ['crawford' as const]), ...(gavelIsFinished ? [] : ['gavel' as const]), ...(flybyIsFinished ? [] : ['flyby' as const])] : []);
