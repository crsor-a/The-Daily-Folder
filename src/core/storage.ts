import { createJSONStorage } from 'zustand/middleware';

/** Everything saved starts with this. A game's own page (crawford.html) adds a word, so trying it there never touches the real computers' files. */
export const PREFIX = `fruitx:v1:${(globalThis as { __apart?: string }).__apart ?? ''}`;

const memory = new Map<string, string>();
function backend(): Storage | null {
  try { if (typeof localStorage !== 'undefined') return localStorage; } catch { /* blocked */ }
  return null;
}

export const store = {
  get<T>(key: string, fallback: T): T {
    const b = backend();
    const raw = b ? b.getItem(PREFIX + key) : memory.get(PREFIX + key) ?? null;
    if (raw == null) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  },
  set(key: string, value: unknown) {
    const raw = JSON.stringify(value);
    const b = backend();
    try { b ? b.setItem(PREFIX + key, raw) : memory.set(PREFIX + key, raw); } catch { /* quota */ }
  },
  remove(key: string) { const b = backend(); b ? b.removeItem(PREFIX + key) : memory.delete(PREFIX + key); },
  eraseAll() {
    const b = backend();
    if (b) { Object.keys(b).filter((k) => k.startsWith(PREFIX)).forEach((k) => b.removeItem(k)); }
    [...memory.keys()].forEach((k) => k.startsWith(PREFIX) && memory.delete(k));
  },
};

export const persistStorage = createJSONStorage(() => ({
  getItem: (name: string) => { const b = backend(); return b ? b.getItem(PREFIX + name) : memory.get(PREFIX + name) ?? null; },
  setItem: (name: string, value: string) => { const b = backend(); try { b ? b.setItem(PREFIX + name, value) : memory.set(PREFIX + name, value); } catch { /* quota */ } },
  removeItem: (name: string) => { const b = backend(); b ? b.removeItem(PREFIX + name) : memory.delete(PREFIX + name); },
}));
