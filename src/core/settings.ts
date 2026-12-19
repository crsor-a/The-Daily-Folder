import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from './storage';

export type HighlightName = 'Blue' | 'Graphite' | 'Silver' | 'Gold' | 'Red' | 'Orange' | 'Green' | 'Purple' | 'Other';
export const HIGHLIGHTS: Record<Exclude<HighlightName, 'Other'>, string> = {
  Blue: '#b5d5ff', Graphite: '#c7d0db', Silver: '#d9d9d9', Gold: '#fbe285', Red: '#ffb5b5', Orange: '#ffd4a5', Green: '#c3f6a1', Purple: '#ebc3f9',
};
export const ALERT_SOUNDS = ['Meow', 'Seed', 'Rind', 'Pit', 'Peel', 'Zest'] as const;
export type AlertSound = typeof ALERT_SOUNDS[number];
export const RECENT_COUNTS = [0, 5, 10, 15, 20, 30, 50];
export type FontSmoothing = 'auto' | 'standard' | 'light' | 'medium' | 'strong';
export type FillMode = 'fill' | 'fit' | 'stretch' | 'center' | 'tile';
export type DockPosition = 'left' | 'bottom' | 'right';
export type ViewMode = 'icon' | 'list' | 'column';
export type ArrangeBy = 'none' | 'grid' | 'name' | 'kind' | 'modified' | 'created' | 'size' | 'label';

export interface IconViewOptions {
  iconSize: number; gridSpacing: number; textSize: number; labelPos: 'bottom' | 'right';
  showInfo: boolean; showPreview: boolean; arrange: ArrangeBy;
}
export interface ListViewOptions {
  textSize: number; iconSize: 'small' | 'large'; relativeDates: boolean; calcSizes: boolean;
  cols: { modified: boolean; created: boolean; size: boolean; kind: boolean; label: boolean; comments: boolean };
}

export interface Settings {
  // user
  username: string; fullName: string; picture: number; password: string; passwordHint: string;
  autoLogin: boolean; showHints: boolean; showPowerButtons: boolean;
  // appearance
  appearance: 'Blue' | 'Graphite'; highlight: HighlightName; highlightOther: string;
  scrollArrows: 'together' | 'ends'; scrollClick: 'page' | 'here'; smoothScroll: boolean;
  dblClickMinimize: boolean; recentApps: number; recentDocs: number; fontSmoothing: FontSmoothing;
  uiSounds: boolean; alertSound: AlertSound; alertVolume: number; authenticRes: boolean;
  // wallpaper
  wallpaper: string; fillMode: FillMode; useTodaysWallpaper: boolean;
  // dock
  dockSize: number; dockMagnify: boolean; dockMagSize: number; dockPosition: DockPosition; dockAutohide: boolean;
  minimizeEffect: 'genie' | 'scale'; animateOpening: boolean; minimizeIntoAppIcon: boolean;
  // clock
  clockAnalog: boolean; clockSeconds: boolean;
  // seeker
  showHardDisksOnDesktop: boolean; newWindowTarget: 'home' | 'root' | 'documents' | 'desktop';
  openFoldersInNewWindow: boolean; labelNames: string[];
  sidebar: Record<string, boolean>; sidebarOrder: string[];
  showAllExtensions: boolean; warnExtensionChange: boolean; warnEmptyTrash: boolean;
  seekerShowPathBar: boolean; seekerShowStatusBar: boolean;
  toolbarItems: string[]; toolbarDisplay: 'iconText' | 'icon' | 'text';
  iconView: IconViewOptions; listView: ListViewOptions; desktopView: IconViewOptions;
  savedSearches: { id: string; name: string; query: string; scope: string }[];
  // intext
  intextRich: boolean; intextWrapToPage: boolean; intextWidth: number; intextHeight: number;
  intextPlainFont: string; intextPlainSize: number; intextRichFont: string; intextRichSize: number;
  intextIgnoreRtf: boolean; intextAddTxt: boolean; intextEncoding: 'utf8' | 'macroman' | 'latin1';
  intextShowRuler: boolean; spellWhileTyping: boolean; grammarWithSpelling: boolean; autoCorrect: boolean;
  smartQuotes: boolean; smartDashes: boolean; textReplacement: boolean; learnedWords: string[];
  // sahara
  saharaHistoryLimit: 'day' | 'week' | 'month' | 'manual'; saharaLinksFromApps: 'window' | 'tab';
  saharaStandardFont: string; saharaFixedFont: string; saharaTabsInsteadOfWindows: boolean; saharaCmdClickTab: boolean;
  saharaShowBookmarksBar: boolean; saharaShowStatusBar: boolean; saharaShowTabBar: boolean;
  // system configuration
  sysprefsAlpha: boolean; sysprefsHidden: string[];
  // session
  fullscreenOnBoot: boolean;
}

export const DEFAULT_SIDEBAR_ORDER = ['root', 'desktop', 'home', 'applications', 'documents', 'downloads', 'tasks', 'finished'];
export const DEFAULT_TOOLBAR = ['back', 'view', 'action', 'flex', 'search'];
export const LABEL_COLORS = ['', '#fc605c', '#fcaa4a', '#fbd95a', '#9cd66c', '#64b4f7', '#bf8ee0', '#a5a5a5'];
export const DEFAULT_LABEL_NAMES = ['None', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Gray'];

export const DEFAULT_SETTINGS: Settings = {
  username: '', fullName: '', picture: 0, password: '', passwordHint: '',
  autoLogin: false, showHints: true, showPowerButtons: true,
  appearance: 'Blue', highlight: 'Blue', highlightOther: '#b5d5ff',
  scrollArrows: 'together', scrollClick: 'page', smoothScroll: true,
  dblClickMinimize: true, recentApps: 10, recentDocs: 10, fontSmoothing: 'auto',
  uiSounds: true, alertSound: 'Meow', alertVolume: 0.7, authenticRes: false,
  wallpaper: 'aurora', fillMode: 'fill', useTodaysWallpaper: true,
  dockSize: 48, dockMagnify: true, dockMagSize: 96, dockPosition: 'bottom', dockAutohide: false,
  minimizeEffect: 'genie', animateOpening: true, minimizeIntoAppIcon: false,
  clockAnalog: false, clockSeconds: false,
  showHardDisksOnDesktop: true, newWindowTarget: 'home', openFoldersInNewWindow: false,
  labelNames: [...DEFAULT_LABEL_NAMES],
  sidebar: Object.fromEntries([...DEFAULT_SIDEBAR_ORDER, 'today', 'yesterday', 'pastweek', 'alldocs'].map((k) => [k, true])),
  sidebarOrder: [...DEFAULT_SIDEBAR_ORDER],
  showAllExtensions: false, warnExtensionChange: true, warnEmptyTrash: true,
  seekerShowPathBar: false, seekerShowStatusBar: true,
  toolbarItems: [...DEFAULT_TOOLBAR], toolbarDisplay: 'icon',
  iconView: { iconSize: 64, gridSpacing: 50, textSize: 12, labelPos: 'bottom', showInfo: false, showPreview: true, arrange: 'none' },
  listView: { textSize: 12, iconSize: 'small', relativeDates: true, calcSizes: false, cols: { modified: true, created: false, size: true, kind: true, label: false, comments: false } },
  desktopView: { iconSize: 64, gridSpacing: 50, textSize: 12, labelPos: 'bottom', showInfo: false, showPreview: true, arrange: 'none' },
  savedSearches: [],
  intextRich: true, intextWrapToPage: false, intextWidth: 75, intextHeight: 30,
  intextPlainFont: 'Monaco', intextPlainSize: 10, intextRichFont: 'Helvetica', intextRichSize: 12,
  intextIgnoreRtf: false, intextAddTxt: true, intextEncoding: 'utf8', intextShowRuler: true,
  spellWhileTyping: true, grammarWithSpelling: false, autoCorrect: false,
  smartQuotes: false, smartDashes: false, textReplacement: true, learnedWords: [],
  saharaHistoryLimit: 'month', saharaLinksFromApps: 'window',
  saharaStandardFont: 'Times', saharaFixedFont: 'Courier', saharaTabsInsteadOfWindows: false, saharaCmdClickTab: true,
  saharaShowBookmarksBar: true, saharaShowStatusBar: false, saharaShowTabBar: false,
  sysprefsAlpha: false, sysprefsHidden: [],
  fullscreenOnBoot: false,
};

interface SettingsState extends Settings {
  set<K extends keyof Settings>(key: K, value: Settings[K]): void;
  patch(p: Partial<Settings>): void;
  resetAll(): void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (key, value) => set({ [key]: value } as any),
      patch: (p) => set(p as any),
      resetAll: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'settings', storage: persistStorage, version: 1,
      merge: (persisted, current) => ({ ...current, ...(persisted as object) }),
    },
  ),
);
export const S = () => useSettings.getState();

export function highlightColor(s: Pick<Settings, 'highlight' | 'highlightOther'>): string {
  return s.highlight === 'Other' ? s.highlightOther : HIGHLIGHTS[s.highlight];
}
export function computerName(s: Pick<Settings, 'fullName' | 'username'>) {
  const n = s.fullName || s.username || 'User';
  return `${n}’s Fruit`;
}
