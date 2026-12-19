// Which operating system runs today. Fruit X Tabby and GlassPanes RT take turns by local day.
import { create } from 'zustand';
import { OS_ALTERNATION_ENABLED } from './version';
import { dayKey, parseDayKey } from './time';

export type OSName = 'fruitx' | 'glasspanes';
/** Fixed reference date (a Fruit X day). Changeable later, e.g. to the launch date. */
export const OS_REFERENCE_DAY = '2026-12-14';
export const OS_LABEL: Record<OSName, string> = { fruitx: 'Fruit X', glasspanes: 'GlassPanes' };
export const OS_FULL: Record<OSName, string> = { fruitx: 'Fruit X Tabby', glasspanes: 'GlassPanes RT' };

export function osForDay(day = dayKey()): OSName {
  if (!OS_ALTERNATION_ENABLED) return 'fruitx';
  const diff = Math.round((parseDayKey(day).getTime() - parseDayKey(OS_REFERENCE_DAY).getTime()) / 864e5);
  return ((diff % 2) + 2) % 2 === 0 ? 'fruitx' : 'glasspanes';
}
/** `?os=glasspanes` or `?os=fruitx` forces a shell (for testing and previews). */
export function osOverride(): OSName | null {
  if (typeof location === 'undefined') return null;
  const q = new URLSearchParams(location.search).get('os');
  return q === 'glasspanes' || q === 'fruitx' ? q : null;
}
/** The other OS can be started only on its own day (e.g. after midnight with the tab still open). */
export function otherAvailable(running: OSName): boolean {
  return osOverride() != null || osForDay() !== running;
}

interface OSState {
  running: OSName;
  /** Chosen in Startup Disk / Startup: the next restart comes up in this OS. */
  pending: OSName | null;
  setPending(os: OSName | null): void;
  /** Set when a restart should come up in the other OS; the new shell boots straight away. */
  bootNow: boolean;
  switchTo(os: OSName): void;
  consumeBoot(): boolean;
}
export const useOS = create<OSState>()((set, get) => ({
  running: osOverride() ?? osForDay(),
  pending: null,
  setPending: (pending) => set({ pending }),
  bootNow: false,
  switchTo: (os) => set({ running: os, bootNow: true, pending: null }),
  consumeBoot: () => { const b = get().bootNow; if (b) set({ bootNow: false }); return b; },
}));
