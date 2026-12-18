import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from './storage';
import { addDays, dayKey } from './time';

export interface ModeResult { mode: string; label: string; score: number; max: number; emoji: string }
export interface DayRecord {
  date: string;
  os: 'Fruit X' | 'GlassPanes';
  submittedAt: number;
  files: { path: string; name: string; size: number }[];
  results: ModeResult[];
  score: number | null;
  grid: string;
}
interface HistoryState {
  days: DayRecord[];
  record(r: DayRecord): void;
  clear(): void;
}
export const useHistory = create<HistoryState>()(
  persist(
    (set, get) => ({
      days: [],
      record: (r) => set({ days: [...get().days.filter((d) => d.date !== r.date), r].sort((a, b) => a.date.localeCompare(b.date)) }),
      clear: () => set({ days: [] }),
    }),
    { name: 'history', storage: persistStorage },
  ),
);

export interface Stats { played: number; current: number; longest: number; perMode: { mode: string; label: string; avg: number; count: number }[]; best: DayRecord | null }
export function computeStats(days: DayRecord[], today = dayKey()): Stats {
  const set = new Set(days.map((d) => d.date));
  let current = 0; let k = set.has(today) ? today : addDays(today, -1);
  while (set.has(k)) { current++; k = addDays(k, -1); }
  let longest = 0; let run = 0; let prev: string | null = null;
  for (const d of [...set].sort()) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; longest = Math.max(longest, run); prev = d; }
  const modes = new Map<string, { label: string; total: number; count: number }>();
  for (const d of days) for (const r of d.results) {
    const m = modes.get(r.mode) ?? { label: r.label, total: 0, count: 0 };
    m.total += r.max ? (r.score / r.max) * 100 : 0; m.count++; modes.set(r.mode, m);
  }
  const scored = days.filter((d) => d.score != null);
  const best = scored.length ? scored.reduce((a, b) => ((b.score ?? 0) > (a.score ?? 0) ? b : a)) : null;
  return {
    played: days.length, current, longest,
    perMode: [...modes.entries()].map(([mode, m]) => ({ mode, label: m.label, avg: Math.round(m.total / m.count), count: m.count })),
    best,
  };
}
