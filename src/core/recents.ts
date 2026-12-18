import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from './storage';
import type { AppId } from './fs';

interface RecentState {
  apps: AppId[];
  docs: string[];      // node ids
  folders: string[];   // node ids (Seeker Go > Recent Folders)
  addApp(a: AppId): void; addDoc(id: string): void; addFolder(id: string): void;
  clear(): void; clearFolders(): void;
}
export const useRecents = create<RecentState>()(
  persist(
    (set, get) => ({
      apps: [], docs: [], folders: [],
      addApp: (a) => set({ apps: [a, ...get().apps.filter((x) => x !== a)].slice(0, 50) }),
      addDoc: (id) => set({ docs: [id, ...get().docs.filter((x) => x !== id)].slice(0, 50) }),
      addFolder: (id) => set({ folders: [id, ...get().folders.filter((x) => x !== id)].slice(0, 10) }),
      clear: () => set({ apps: [], docs: [] }),
      clearFolders: () => set({ folders: [] }),
    }),
    { name: 'recents', storage: persistStorage },
  ),
);
