import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '../../core/storage';

export type Scheme = 'blue' | 'olive' | 'silver';
export type GpView = 'thumbnails' | 'tiles' | 'icons' | 'list' | 'details';

export interface GpSettings {
  // Display
  scheme: Scheme; fontSize: 'normal' | 'large' | 'xlarge';
  menuFade: boolean; tooltips: boolean; smoothing: 'standard' | 'cleartype'; menuShadows: boolean; dragContents: boolean;
  hideUnderlines: boolean; sounds: boolean;
  wallpaper: string; wallpaperPos: 'center' | 'tile' | 'stretch'; bgColor: string; wallpaperPickedDay: string;
  showMyDocs: boolean; showMyComputer: boolean;
  authenticRes: boolean; colorQuality: 32 | 16;
  // Desktop arrangement
  deskSort: 'none' | 'name' | 'size' | 'type' | 'modified'; deskAutoArrange: boolean; deskAlignGrid: boolean; deskShowIcons: boolean;
  // Taskbar and Start menu
  tbLocked: boolean; tbAutohide: boolean; tbOnTop: boolean; tbGroup: boolean; tbClock: boolean; tbHideInactive: boolean;
  tbPosition: 'bottom' | 'top' | 'left' | 'right'; tbRows: 1 | 2;
  startPrograms: number; startShowRuminator: boolean; startRecentDocs: boolean;
  // Folder Options
  foShowTasks: boolean; foSameWindow: boolean; foSingleClick: boolean; foFullPath: boolean; foHideExt: boolean;
  foShowHidden: boolean; foRememberViews: boolean; foTips: boolean;
  // Log on
  welcomeScreen: boolean;
  // Scratchpad
  spFont: string; spSize: number; spBold: boolean; spItalic: boolean; spWrap: boolean; spStatus: boolean; spEncoding: 'ansi' | 'unicode' | 'unicodebe' | 'utf8';
  // Internet Ruminator
  irHistoryDays: number; irCacheMB: number; irShowLinks: boolean; irShowStatus: boolean; irTextSize: number; irShowStandard: boolean; irShowAddress: boolean;
  // Recycle Bin
  rbConfirm: boolean; rbMaxPercent: number;
  // Pane Explorer
  exShowStatus: boolean; exShowStandard: boolean; exShowAddress: boolean; exLockToolbars: boolean;
}

export const GP_DEFAULTS: GpSettings = {
  scheme: 'blue', fontSize: 'normal', menuFade: true, tooltips: true, smoothing: 'standard', menuShadows: true, dragContents: true,
  hideUnderlines: true, sounds: true,
  wallpaper: 'bliss', wallpaperPos: 'stretch', bgColor: '#3a6ea5', wallpaperPickedDay: '',
  showMyDocs: true, showMyComputer: true, authenticRes: false, colorQuality: 32,
  deskSort: 'none', deskAutoArrange: false, deskAlignGrid: true, deskShowIcons: true,
  tbLocked: true, tbAutohide: false, tbOnTop: true, tbGroup: true, tbClock: true, tbHideInactive: true, tbPosition: 'bottom', tbRows: 1,
  startPrograms: 6, startShowRuminator: true, startRecentDocs: true,
  foShowTasks: true, foSameWindow: true, foSingleClick: false, foFullPath: true, foHideExt: true, foShowHidden: false, foRememberViews: true, foTips: true,
  welcomeScreen: true,
  spFont: 'Lucida Console', spSize: 10, spBold: false, spItalic: false, spWrap: false, spStatus: false, spEncoding: 'ansi',
  irHistoryDays: 20, irCacheMB: 250, irShowLinks: true, irShowStatus: true, irTextSize: 2, irShowStandard: true, irShowAddress: true,
  rbConfirm: true, rbMaxPercent: 10,
  exShowStatus: true, exShowStandard: true, exShowAddress: true, exLockToolbars: true,
};

interface GpState extends GpSettings {
  set<K extends keyof GpSettings>(k: K, v: GpSettings[K]): void;
  patch(p: Partial<GpSettings>): void;
  usage: Record<string, number>;
  bump(prog: string): void;
  clearUsage(): void;
  folderViews: Record<string, GpView>;
  setFolderView(folder: string, v: GpView): void;
  deskPos: Record<string, { x: number; y: number }>;
  setDeskPos(p: Record<string, { x: number; y: number }>): void;
}
export const useGP = create<GpState>()(persist((set, get) => ({
  ...GP_DEFAULTS,
  set: (k, v) => set({ [k]: v } as any),
  patch: (p) => set(p as any),
  usage: {},
  bump: (prog) => set({ usage: { ...get().usage, [prog]: (get().usage[prog] ?? 0) + 1 } }),
  clearUsage: () => set({ usage: {} }),
  folderViews: {},
  setFolderView: (folder, v) => set({ folderViews: { ...get().folderViews, [folder]: v } }),
  deskPos: {},
  setDeskPos: (p) => set({ deskPos: { ...get().deskPos, ...p } }),
}), { name: 'gp-settings', storage: persistStorage, merge: (p, c) => ({ ...c, ...(p as object) }) }));
export const GP = () => useGP.getState();
