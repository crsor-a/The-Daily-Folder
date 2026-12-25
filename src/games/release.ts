// Games that are built but not in the released lineup yet. They work while developing, in tests, and on their own page.
// Crawford waited here for its people. They exist now (src/games/crawford/people/index.ts), so nothing is held back. Gavel waited here until 2026-12-24, and Flyby until 2026-12-25.
import type { GameId } from '../core/fs';

const crawfordHasPeople = Object.keys(import.meta.glob('./crawford/people/index.ts')).length > 0;
const gavelIsFinished = true;
const flybyIsFinished = true;
export const HELD_BACK: ReadonlySet<GameId> = new Set<GameId>(import.meta.env.PROD ? [...(crawfordHasPeople ? [] : ['crawford' as const]), ...(gavelIsFinished ? [] : ['gavel' as const]), ...(flybyIsFinished ? [] : ['flyby' as const])] : []);
