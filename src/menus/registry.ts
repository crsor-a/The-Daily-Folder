import type { MenuDef, MenuItem } from './types';
import type { AppId } from '../core/fs';
import { useWM, mainWindow, keyWindow, APP_NAMES, type Win } from '../wm/wm';

type MenusFn = () => MenuDef[];
const registry: Partial<Record<AppId, MenusFn>> = {};
let fruitMenu: (() => MenuDef) | null = null;

export function registerMenus(app: AppId, fn: MenusFn) { registry[app] = fn; }
export function registerFruitMenu(fn: () => MenuDef) { fruitMenu = fn; }
export function menusFor(app: AppId): MenuDef[] { return registry[app]?.() ?? []; }
export function fruitMenuDef(): MenuDef | null { return fruitMenu?.() ?? null; }
export function activeMenuDefs(): MenuDef[] {
  const app = useWM.getState().active;
  const f = fruitMenuDef();
  return [...(f ? [f] : []), ...menusFor(app as AppId)];
}
export function allRegisteredApps(): AppId[] { return Object.keys(registry) as AppId[]; }

// ---------- shared builders ----------
export interface AppMenuOpts {
  app: AppId;
  about: () => void;
  /** Omitted for apps with no preferences (the item is left out, never shown dead). */
  prefs?: () => void;
  extra?: MenuItem[];
  quit?: () => void;  // omitted for Seeker
}
export function appMenu(o: AppMenuOpts): MenuDef {
  const name = APP_NAMES[o.app];
  return {
    id: 'app', title: name, bold: true,
    items: () => [
      { label: `About ${name}`, action: o.about },
      ...(o.prefs ? [{ separator: true } as MenuItem, { label: 'Preferences…', shortcut: '⌘,', action: o.prefs } as MenuItem] : []),
      ...(o.extra?.length ? [{ separator: true } as MenuItem, ...o.extra] : []),
      { separator: true },
      { label: `Hide ${name}`, shortcut: '⌘H', action: () => useWM.getState().hide(o.app) },
      { label: 'Hide Others', shortcut: '⌥⌘H', action: () => useWM.getState().hideOthers(o.app), enabled: () => useWM.getState().running.some((a) => a !== o.app && !useWM.getState().hidden.includes(a)) },
      { label: 'Show All', action: () => useWM.getState().showAll(), enabled: () => useWM.getState().hidden.length > 0 },
      ...(o.quit ? [{ separator: true } as MenuItem, { label: `Quit ${name}`, shortcut: '⌘Q', action: o.quit }] : []),
    ],
  };
}

export function windowList(app: AppId): MenuItem[] {
  const st = useWM.getState();
  const wins = st.wins.filter((w) => w.app === app && !w.panel).sort((a, b) => a.createdAt - b.createdAt);
  return wins.map((w) => ({
    label: w.title || 'Untitled',
    checked: () => (w.minimized ? 'diamond' : st.keyWin === w.id || mainWindow(app)?.id === w.id ? true : false),
    action: () => { const s = useWM.getState(); if (w.minimized) import('../shells/fruitx/windows/minimize').then((m) => m.restoreWindow(w.id)); else s.focus(w.id); },
  }));
}

export function cycleWindows(app: AppId) {
  const st = useWM.getState();
  const wins = st.wins.filter((w) => w.app === app && !w.panel && !w.minimized).sort((a, b) => a.z - b.z);
  if (wins.length > 1) st.focus(wins[0].id);
}

export function windowMenu(app: AppId, extra: MenuItem[] = []): MenuDef {
  const front = () => mainWindow(app);
  return {
    id: 'window', title: 'Window',
    items: () => [
      { label: 'Minimize', shortcut: '⌘M', action: () => { const w = front(); if (w) import('../shells/fruitx/windows/minimize').then((m) => m.minimizeWindow(w.id)); }, enabled: () => !!front() && !front()!.noMinimize },
      { label: 'Zoom', action: () => { const w = front(); if (w) import('../shells/fruitx/windows/zoom').then((m) => m.toggleZoom(w.id)); }, enabled: () => !!front() && !front()!.noZoom && front()!.resizable },
      ...extra,
      { label: 'Cycle Through Windows', shortcut: '⌘`', action: () => cycleWindows(app), enabled: () => useWM.getState().wins.filter((w) => w.app === app && !w.panel && !w.minimized).length > 1 },
      { separator: true },
      { label: 'Bring All to Front', action: () => useWM.getState().activate(app), enabled: () => useWM.getState().wins.some((w) => w.app === app && !w.minimized) },
      ...(useWM.getState().wins.some((w) => w.app === app && !w.panel) ? [{ separator: true } as MenuItem, ...windowList(app)] : []),
    ],
  };
}

export function helpMenu(app: AppId): MenuDef {
  return {
    id: 'help', title: 'Help',
    items: () => [
      { custom: 'help-search' },
      { separator: true },
      { label: `${APP_NAMES[app]} Help`, shortcut: app === 'seeker' ? undefined : '⌘?', action: () => import('../shells/fruitx/apps/help/help').then((m) => m.openHelp(app)) },
    ],
  };
}

export function frontWin(): Win | null { return keyWindow(); }
