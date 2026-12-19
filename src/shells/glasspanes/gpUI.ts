import { create } from 'zustand';
import type { ReactNode } from 'react';
import { uid } from '../../core/format';

export type GpPhase = 'power' | 'boot' | 'setup' | 'welcome' | 'loggingon' | 'desktop' | 'loggingoff' | 'shuttingdown' | 'standby' | 'safe' | 'off';
export interface GpModal { id: string; title: string; icon?: string; width?: number; render: (close: () => void) => ReactNode; help?: boolean }
export interface GpBalloon { id: string; title: string; text: string; icon?: 'info' | 'warning' | 'error'; anchor: 'tray' | { x: number; y: number }; onClick?: () => void; timeout?: number }

interface GpUIState {
  phase: GpPhase;
  bootedAt: number;
  startOpen: boolean;
  modals: GpModal[];
  balloons: GpBalloon[];
  cut: string[];
  showAccess: boolean;
  switcher: { index: number } | null;
  fade: 'logoff' | 'turnoff' | null;
  desktopSel: string[];
  renaming: { id: string; scope: string } | null;
  tooltip: { x: number; y: number; text: string } | null;
  minimizedAll: string[] | null;
  undoArrange: { id: string; x: number; y: number; w: number; h: number }[] | null;
  progress: { title: string; names: string[] } | null;
  set(p: Partial<GpUIState>): void;
  modal(m: Omit<GpModal, 'id'>): string;
  closeModal(id: string): void;
  balloon(b: Omit<GpBalloon, 'id'>): void;
  dismissBalloon(id: string): void;
}
export const useGpUI = create<GpUIState>()((set, get) => ({
  phase: 'power', bootedAt: 0, startOpen: false, modals: [], balloons: [], cut: [], showAccess: false, switcher: null, fade: null,
  desktopSel: [], renaming: null, tooltip: null, minimizedAll: null, undoArrange: null, progress: null,
  set: (p) => set(p as any),
  modal: (m) => { const id = uid('md'); set({ modals: [...get().modals, { ...m, id }] }); return id; },
  closeModal: (id) => set({ modals: get().modals.filter((m) => m.id !== id) }),
  balloon: (b) => set({ balloons: [...get().balloons.filter((x) => x.anchor !== b.anchor || typeof b.anchor !== 'string'), { ...b, id: uid('bl') }] }),
  dismissBalloon: (id) => set({ balloons: get().balloons.filter((b) => b.id !== id) }),
}));
export const gpui = () => useGpUI.getState();
