// Every game's saved state, one record per game per day. The state lives here, not in the game's
// file, so copies of a file all open the same game and leaving never loses progress.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '../core/storage';
import type { GameId } from '../core/fs';

interface GameStateStore {
  records: Record<string, Record<string, unknown>>;
  patch(game: GameId, day: string, p: Record<string, unknown>): void;
  clear(game: GameId, day: string): void;
}
const key = (game: GameId, day: string) => `${day}:${game}`;
const KEEP_DAYS = 40;

export const useGameState = create<GameStateStore>()(
  persist(
    (set, get) => ({
      records: {},
      patch(game, day, p) {
        const k = key(game, day);
        const all = { ...get().records, [k]: { ...(get().records[k] ?? {}), ...p } };
        const days = [...new Set(Object.keys(all).map((x) => x.slice(0, 10)))].sort();
        const cutoff = days.length > KEEP_DAYS ? days[days.length - KEEP_DAYS] : '';
        set({ records: Object.fromEntries(Object.entries(all).filter(([x]) => x.slice(0, 10) >= cutoff)) });
      },
      clear(game, day) {
        const next = { ...get().records }; delete next[key(game, day)];
        set({ records: next });
      },
    }),
    { name: 'games', storage: persistStorage, partialize: (s) => ({ records: s.records }) as any },
  ),
);

export function gameRecord<T>(game: GameId, day: string): Partial<T> {
  return (useGameState.getState().records[key(game, day)] ?? {}) as Partial<T>;
}
