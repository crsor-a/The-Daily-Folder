import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from './storage';
import { dayKey } from './time';
import type { DayGames } from '../games/types';

export interface Sticky { id: string; text: string; os?: 'fruitx' | 'glasspanes'; color?: 'yellow' | 'blue' | 'green' | 'pink' | 'purple' | 'gray'; x?: number; y?: number; w?: number; h?: number }
export interface DayWallpaper { id: string; name: string; src: string; credit?: string; thumb?: string }
export interface DayContent {
  date: string;
  notification?: string;
  wallpaper?: DayWallpaper;
  stickies?: Sticky[];
  update?: { title: string; notes: string[] };
  aboutEgg?: string;
  loginMessage?: string;
  seasonal?: { seekerHat?: boolean; snowOnLogo?: boolean };
  tasks?: { name: string; content: string; hideExt?: boolean }[];
  /** The weather in every Graphical and 3D game, e.g. "thunderstorm" or ["fog", "10:00 fair"]. Left out, the date picks it. See src/world/forecast.ts. */
  weather?: string | string[];
  /** The day's number once the game has a start date (shown as “Day 132”). Until then games use the date. */
  number?: number;
  /** Puzzle data for each game in today's lineup. Each game seeds its own file into Tasks. */
  games?: DayGames;
}

interface StickyState { x: number; y: number; collapsed: boolean; closed: boolean }
interface DayState {
  today: string;
  content: DayContent | null;
  loaded: boolean;
  lastSeenDay: string | null;   // last day the "files are here" notification was shown
  seededDays: string[];         // days whose tasks were already dropped into /Tasks
  unlockedWallpapers: DayWallpaper[];
  stickies: Record<string, Record<string, StickyState>>; // day -> sticky id -> state
  load(): Promise<DayContent>;
  markSeen(day: string): void;
  markSeeded(day: string): void;
  setSticky(id: string, s: Partial<StickyState>): void;
  setToday(day: string): void;
}

export const DEFAULT_NOTIFICATION = 'This day’s files are here.';

export const useDay = create<DayState>()(
  persist(
    (set, get) => ({
      today: dayKey(),
      content: null,
      loaded: false,
      lastSeenDay: null,
      seededDays: [],
      unlockedWallpapers: [],
      stickies: {},
      setToday: (today) => set({ today, content: null, loaded: false }),
      async load() {
        const day = get().today;
        const base = import.meta.env?.BASE_URL ?? '/';
        let content: DayContent | null = null;
        let available: string[] = [];
        try { const r = await fetch(`${base}days/index.json`, { cache: 'no-cache' }); if (r.ok) available = await r.json(); } catch { /* offline */ }
        for (const file of [...(available.includes(day) ? [`${day}.json`] : []), 'default.json']) {
          try {
            const r = await fetch(`${base}days/${file}`, { cache: 'no-cache' });
            if (r.ok && (r.headers.get('content-type') || '').includes('json')) { content = await r.json(); break; }
          } catch { /* offline */ }
        }
        content = { ...(content ?? {}), date: day } as DayContent;
        const wp = content.wallpaper;
        const unlocked = get().unlockedWallpapers;
        set({
          content, loaded: true,
          unlockedWallpapers: wp && !unlocked.some((w) => w.id === wp.id) ? [...unlocked, wp] : unlocked,
        });
        return content;
      },
      markSeen: (day) => set({ lastSeenDay: day }),
      markSeeded: (day) => set({ seededDays: [...get().seededDays.filter((d) => d !== day), day].slice(-60) }),
      setSticky(id, s) {
        const day = get().today; const all = get().stickies; const cur = all[day] ?? {};
        const prev = cur[id] ?? { x: 0, y: 0, collapsed: false, closed: false };
        // keep only the last 14 days of sticky positions
        const keep = Object.fromEntries(Object.entries(all).filter(([d]) => d >= day.slice(0, 7) || d === day).slice(-14));
        set({ stickies: { ...keep, [day]: { ...cur, [id]: { ...prev, ...s } } } });
      },
    }),
    { name: 'day', storage: persistStorage, partialize: (s) => ({ lastSeenDay: s.lastSeenDay, seededDays: s.seededDays, unlockedWallpapers: s.unlockedWallpapers, stickies: s.stickies }) as any },
  ),
);
