import { create } from 'zustand';
import type { ReactNode } from 'react';
import type { MenuItem } from '../menus/types';
import { uid } from '../core/format';
import type { OwnerApp } from '../wm/wm';

export interface AlertButton { label: string; kind?: 'default' | 'cancel' | 'normal'; action?: () => void; left?: boolean; destructive?: boolean }
export interface AlertSpec {
  id: string;
  app: OwnerApp | 'none';
  icon?: ReactNode;
  message: string;
  info?: string;
  buttons: AlertButton[];
  countdown?: { seconds: number; text: (s: number) => string; onExpire: () => void };
  checkbox?: { label: string; value: boolean; onChange: (v: boolean) => void };
  input?: { value: string; secure?: boolean; placeholder?: string; onChange: (v: string) => void };
  shake?: number;
  sound?: boolean;
  /** GlassPanes message boxes: caption and icon kind. */
  title?: string;
  kind?: 'info' | 'warning' | 'error' | 'question';
}
export interface SheetSpec { id: string; render: (close: () => void) => ReactNode; width?: number }
export interface NotificationSpec { id: string; title: string; text: string; onClick?: () => void }
export interface ContextMenuState { x: number; y: number; items: MenuItem[]; onClose?: () => void }
export interface DragItem { id: string; name: string; icon: ReactNode }
export interface DragState {
  items: DragItem[]; x: number; y: number; copy: boolean; source: string;
  offsets: { dx: number; dy: number }[];
  target: string | null; // drop target key
}

interface UIState {
  alerts: AlertSpec[];
  sheets: Record<string, SheetSpec | null>;
  notifications: NotificationSpec[];
  contextMenu: ContextMenuState | null;
  spotlight: boolean;
  quickLook: { ids: string[]; index: number; from?: string } | null;
  drag: DragState | null;
  thumbs: Record<string, string>;
  optionKey: boolean;
  helpTarget: { menuId: string; path: string[] } | null;
  menuOpen: string | null;
  menuFlash: string | null;
  bouncing: string[];
  renaming: { id: string; scope: string } | null;
  desktopSel: string[];
  appSwitcher: { index: number } | null;
  stackOpen: boolean;
  alert(a: Omit<AlertSpec, 'id'>): string;
  dismissAlert(id: string): void;
  sheet(winId: string, s: Omit<SheetSpec, 'id'> | null): void;
  notify(n: Omit<NotificationSpec, 'id'>): void;
  dismissNotification(id: string): void;
  set(p: Partial<UIState>): void;
}

export const useUI = create<UIState>()((set, get) => ({
  alerts: [], sheets: {}, notifications: [], contextMenu: null, spotlight: false, quickLook: null,
  drag: null, thumbs: {}, optionKey: false, helpTarget: null, menuOpen: null, menuFlash: null, bouncing: [],
  renaming: null, desktopSel: [], appSwitcher: null, stackOpen: false,
  alert(a) { const id = uid('a'); set({ alerts: [...get().alerts, { ...a, id }] }); return id; },
  dismissAlert(id) { set({ alerts: get().alerts.filter((a) => a.id !== id) }); },
  sheet(winId, s) { set({ sheets: { ...get().sheets, [winId]: s ? { ...s, id: uid('s') } : null } }); },
  notify(n) { set({ notifications: [...get().notifications, { ...n, id: uid('nt') }] }); },
  dismissNotification(id) { set({ notifications: get().notifications.filter((n) => n.id !== id) }); },
  set(p) { set(p as any); },
}));
export const ui = () => useUI.getState();
