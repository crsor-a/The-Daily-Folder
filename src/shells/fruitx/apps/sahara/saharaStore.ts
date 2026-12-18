import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '../../../../core/storage';
import { uid } from '../../../../core/format';
import { useSettings } from '../../../../core/settings';

export const HOME = 'http://submitfolder.org/';
export interface Bookmark { id: string; title: string; url: string }
export interface HistoryEntry { url: string; title: string; time: number }
interface SaharaState {
  bar: Bookmark[];
  menu: Bookmark[];
  history: HistoryEntry[];
  privateMode: boolean;
  siteData: Record<string, string>;
  cacheBytes: number;
  set(p: Partial<SaharaState>): void;
  addHistory(e: HistoryEntry): void;
  addBookmark(where: 'bar' | 'menu', title: string, url: string): void;
  removeBookmark(id: string): void;
  renameBookmark(id: string, title: string): void;
}
export const useSahara = create<SaharaState>()(persist((set, get) => ({
  bar: [{ id: 'bm-home', title: 'submitfolder.org', url: HOME }],
  menu: [],
  history: [],
  privateMode: false,
  siteData: {},
  cacheBytes: 0,
  set: (p) => set(p),
  addHistory: (e) => { if (get().privateMode) return; set({ history: [e, ...get().history.filter((h) => !(h.url === e.url && e.time - h.time < 60000))].slice(0, 500), cacheBytes: get().cacheBytes + 18000 + Math.floor(Math.random() * 40000) }); },
  addBookmark: (where, title, url) => { const b = { id: uid('bm'), title, url }; set(where === 'bar' ? { bar: [...get().bar, b] } : { menu: [...get().menu, b] }); },
  removeBookmark: (id) => set({ bar: get().bar.filter((b) => b.id !== id), menu: get().menu.filter((b) => b.id !== id) }),
  renameBookmark: (id, title) => set({ bar: get().bar.map((b) => (b.id === id ? { ...b, title } : b)), menu: get().menu.map((b) => (b.id === id ? { ...b, title } : b)) }),
}), { name: 'sahara', storage: persistStorage, partialize: (s) => ({ bar: s.bar, menu: s.menu, history: s.history, siteData: s.siteData, cacheBytes: s.cacheBytes }) as any }));

/** "Remove history items" preference. */
export function pruneHistory() {
  const lim = useSettings.getState().saharaHistoryLimit;
  if (lim === 'manual') return;
  const age = { day: 864e5, week: 7 * 864e5, month: 30 * 864e5 }[lim];
  const cut = Date.now() - age;
  const h = useSahara.getState().history;
  const next = h.filter((e) => e.time >= cut);
  if (next.length !== h.length) useSahara.getState().set({ history: next });
}

export function normalizeUrl(raw: string): string {
  let s = raw.trim();
  if (!s) return HOME;
  if (/^sahara:/.test(s)) return s;
  if (!/^[a-z]+:\/\//i.test(s)) {
    if (!/[./]/.test(s) || /\s/.test(s)) s = `www.${s.replace(/\s+/g, '')}.com`;
    s = 'http://' + s;
  }
  try { const u = new URL(s); return u.href; } catch { return 'http://' + encodeURIComponent(s) + '/'; }
}
export function hostOf(url: string) { try { return new URL(url).hostname.toLowerCase(); } catch { return url; } }
export function isSite(url: string) { const h = hostOf(url); return h === 'submitfolder.org' || h === 'www.submitfolder.org'; }
