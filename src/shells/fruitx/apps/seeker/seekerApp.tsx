import { useFS, childrenOf, inTrash, canModifyFolder, resolvePath, type FsNode } from '../../../../core/fs';
import { useWM, keyWindow, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useSettings, type ViewMode } from '../../../../core/settings';
import { useRecents } from '../../../../core/recents';
import { useClipboard } from '../../../../core/clipboard';
import { registerApp } from '../lifecycle';
import { registerMenus, appMenu, windowMenu, helpMenu } from '../../../../menus/registry';
import { registerWindowType } from '../../windows/registry';
import type { MenuItem, MenuDef } from '../../../../menus/types';
import { SeekerWindow } from './SeekerWindow';
import { seekerTarget, setSelection, openItems, getInfo, quickLook, showOriginal, revealInSeeker, labelSwatches, canTrash, openWithItems, pasteEnabled, pasteLabel, selectionNames } from './commands';
import * as ops from '../../system/fileops';
import { desktopCleanUp } from '../../desktop/Desktop';
import { workArea } from '../../windows/zoom';
import { openPane } from '../sysprefs/sysprefsApp';
import { openAboutApp } from '../about/aboutApp';
import { store } from '../../../../core/storage';
import { Icon } from '../../icons/Icon';
import { iconForNode } from '../../icons/nodeIcon';
import { showAlert } from '../../system/alerts';
import { playAlert } from '../../../../core/sound';

export const SEARCH_FOLDERS: Record<string, string> = { 'search:today': 'Today', 'search:yesterday': 'Yesterday', 'search:pastweek': 'Past Week', 'search:alldocs': 'All Documents' };

export function folderTitle(folder: string): string {
  if (SEARCH_FOLDERS[folder]) return SEARCH_FOLDERS[folder];
  if (folder.startsWith('search:saved:')) return useSettings.getState().savedSearches.find((s) => 'search:saved:' + s.id === folder)?.name ?? 'Smart Folder';
  if (folder === 'search:new') return 'New Smart Folder';
  if (folder === 'computer') return computerTitle();
  return useFS.getState().nodes[folder]?.name ?? 'Untitled';
}
function computerTitle() { const s = useSettings.getState(); return `${s.fullName || s.username || 'User'}’s Fruit`; }

const viewMemory = () => store.get<Record<string, ViewMode>>('seeker:views', {});
export function rememberView(folder: string, v: ViewMode) { store.set('seeker:views', { ...viewMemory(), [folder]: v }); }
export function viewFor(folder: string): ViewMode { return viewMemory()[folder] ?? (folder.startsWith('search:') ? 'list' : 'icon'); }

function newWindowFolder() {
  const t = useSettings.getState().newWindowTarget;
  return t === 'root' ? 'root' : t === 'documents' ? 'documents' : t === 'desktop' ? 'desktop' : 'home';
}

export function openFolder(folder: string, opts: { fromWin?: string; newWindow?: boolean; select?: string[]; query?: string } = {}): string {
  const wm = useWM.getState();
  const s = useSettings.getState();
  const nodes = useFS.getState().nodes;
  const from = opts.fromWin ? wm.wins.find((w) => w.id === opts.fromWin && w.type === 'seeker') : undefined;
  if (from && !opts.newWindow && !s.openFoldersInNewWindow && from.props.toolbar !== false) {
    navigate(from.id, folder);
    if (opts.select) wm.setProps(from.id, { selection: opts.select });
    return from.id;
  }
  // reuse an existing window already showing this folder
  const existing = wm.wins.find((w) => w.type === 'seeker' && w.props.folder === folder && !w.props.query);
  if (existing && !opts.query) {
    if (existing.minimized) import('../../windows/minimize').then((m) => m.restoreWindow(existing.id));
    wm.focus(existing.id);
    if (opts.select) wm.setProps(existing.id, { selection: opts.select });
    return existing.id;
  }
  const id = wm.open({
    type: 'seeker', app: 'seeker', title: folderTitle(folder), w: 770, h: 440, minW: 360, minH: 220,
    props: { folder, back: [], forward: [], view: viewFor(folder), selection: opts.select ?? [], query: opts.query ?? '', scope: 'mac', toolbar: true, sidebar: true, sortKey: 'name', sortDir: 1, expanded: [] },
    remember: 'seeker',
  });
  void nodes;
  return id;
}

export function navigate(winId: string, folder: string, push = true) {
  const wm = useWM.getState(); const w = wm.wins.find((x) => x.id === winId); if (!w) return;
  const n = useFS.getState().nodes[folder];
  if (n?.noPermission) {
    playAlert();
    showAlert({ app: 'seeker', icon: 'caution', message: `The folder “${n.name}” can’t be opened because you don’t have permission to see its contents.`, buttons: [{ label: 'OK', kind: 'default' }] });
    return;
  }
  if (w.props.folder === folder && !w.props.query) return;
  wm.update(winId, { title: folderTitle(folder) });
  wm.setProps(winId, {
    folder, selection: [], query: '', view: w.props.view === 'column' ? 'column' : viewFor(folder), expanded: [],
    ...(push ? { back: [...w.props.back, w.props.folder], forward: [] } : {}),
  });
  if (!folder.startsWith('search:') && folder !== 'computer') useRecents.getState().addFolder(folder);
}
export function goBack(winId: string) {
  const w = useWM.getState().wins.find((x) => x.id === winId); if (!w || !w.props.back.length) return;
  const prev = w.props.back[w.props.back.length - 1];
  useWM.getState().setProps(winId, { back: w.props.back.slice(0, -1), forward: [w.props.folder, ...w.props.forward] });
  navigate(winId, prev, false);
}
export function goForward(winId: string) {
  const w = useWM.getState().wins.find((x) => x.id === winId); if (!w || !w.props.forward.length) return;
  const next = w.props.forward[0];
  useWM.getState().setProps(winId, { forward: w.props.forward.slice(1), back: [...w.props.back, w.props.folder] });
  navigate(winId, next, false);
}

export function openSearch(query: string) {
  const id = openFolder(newWindowFolder(), { newWindow: true, query });
  useWM.getState().setProps(id, { query, scope: 'mac', view: 'list' });
  useWM.getState().update(id, { title: `Searching “This Mac”` });
}

/** Go to a folder in the key Seeker window, or a new one. */
function go(folder: string) {
  const k = keyWindow();
  if (k?.type === 'seeker' && useWM.getState().active === 'seeker') navigate(k.id, folder);
  else openFolder(folder, { newWindow: true });
}
function frontSeeker(): Win | null { const k = keyWindow(); return k && k.type === 'seeker' && useWM.getState().active === 'seeker' ? k : null; }

function textFocus(): HTMLInputElement | HTMLTextAreaElement | null {
  const a = document.activeElement as HTMLInputElement | null;
  return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.closest('.window, .desktop') ? a : null;
}

export function currentFolderWritable() { const t = seekerTarget(); return !t.folder.startsWith('search:') && t.folder !== 'computer' && canModifyFolder(useFS.getState().nodes, t.folder); }

function seekerMenus(): MenuDef[] {
  const t = seekerTarget();
  const nodes = useFS.getState().nodes;
  const sel = t.selection.filter((id) => nodes[id]);
  const first: FsNode | undefined = nodes[sel[0]];
  const inTrashSel = sel.length > 0 && sel.every((id) => nodes[id]?.parent === 'trash');
  const fw = frontSeeker();
  const view: ViewMode | null = fw ? fw.props.view : null;
  return [
    appMenu({
      app: 'seeker', about: () => openAboutApp('seeker'), prefs: () => openPane('seeker'),
      extra: [
        { label: 'Empty Trash…', shortcut: '⇧⌘⌫', action: () => void ops.emptyTrash(), enabled: () => ops.trashCount() > 0 },
        { label: 'Secure Empty Trash…', action: () => void ops.emptyTrash(true), enabled: () => ops.trashCount() > 0 },
      ],
    }),
    {
      id: 'file', title: 'File', items: () => [
        { label: 'New Seeker Window', shortcut: '⌘N', action: () => openFolder(newWindowFolder(), { newWindow: true }) },
        { label: 'New Folder', shortcut: '⇧⌘N', action: () => { const tt = seekerTarget(); const id = ops.newFolder(tt.folder, undefined, tt.scope); if (id) setSelection(tt, [id]); }, enabled: currentFolderWritable },
        { label: 'New Smart Folder', shortcut: '⌥⌘N', action: () => { const id = openFolder('search:new', { newWindow: true }); useWM.getState().setProps(id, { view: 'list' }); } },
        { separator: true },
        { label: 'Open', shortcut: '⌘O', action: () => openItems(sel, t.winId), enabled: () => sel.length > 0 },
        { label: 'Open With', submenu: () => (first ? openWithItems(first) : []), enabled: () => sel.length === 1 && first?.kind === 'file' },
        { label: 'Open (hidden)', shortcut: '⌘↓', hidden: true, action: () => openItems(sel, t.winId), enabled: () => sel.length > 0 },
        { label: 'Close Window', shortcut: '⌘W', action: () => { const w = frontSeeker() ?? keyWindow(); if (w) import('../../windows/close').then((m) => m.requestClose(w.id)); }, enabled: () => !!(frontSeeker() ?? (keyWindow() && useWM.getState().active === 'seeker')) },
        { separator: true },
        { label: 'Get Info', shortcut: '⌘I', action: () => getInfo(sel.length ? sel : [t.folder.startsWith('search:') ? 'root' : t.folder]) },
        { separator: true },
        { label: 'Duplicate', shortcut: '⌘D', action: () => { const n = ops.duplicateItems(sel); if (n.length) setSelection(t, n); }, enabled: () => sel.length > 0 && !inTrashSel && first?.kind !== 'volume' },
        { label: 'Make Alias', shortcut: '⌘L', action: () => { const n = ops.makeAliases(sel); if (n.length) setSelection(t, n); }, enabled: () => sel.length > 0 && !inTrashSel },
        { label: `Quick Look${sel.length ? ' ' + selectionNames(sel) : ''}`, shortcut: '⌘Y', action: () => quickLook(sel), enabled: () => sel.length > 0 || !!useUI.getState().quickLook },
        { label: 'Show Original', shortcut: '⌘R', action: () => first && showOriginal(first.id), enabled: () => sel.length === 1 && first?.kind === 'alias' },
        { separator: true },
        inTrashSel
          ? { label: 'Put Back', shortcut: '⌘⌫', action: () => ops.putBack(sel) }
          : { label: 'Move to Trash', shortcut: '⌘⌫', action: () => void ops.trashItems(sel), enabled: () => canTrash(sel) },
        { separator: true },
        { label: 'Find', shortcut: '⌘F', action: () => focusSearch() },
        { separator: true },
        labelSwatches(sel),
      ],
    },
    {
      id: 'edit', title: 'Edit', items: () => [
        { label: textFocus() ? 'Undo' : ops.undoLabel() ? `Undo ${ops.undoLabel()}` : 'Undo', shortcut: '⌘Z', action: () => (textFocus() ? document.execCommand('undo') : ops.undo()), enabled: () => !!textFocus() || useFS.getState().undo.length > 0 },
        { label: textFocus() ? 'Redo' : ops.redoLabel() ? `Redo ${ops.redoLabel()}` : 'Redo', shortcut: '⇧⌘Z', action: () => (textFocus() ? document.execCommand('redo') : ops.redo()), enabled: () => !!textFocus() || useFS.getState().redo.length > 0 },
        { separator: true },
        { label: 'Cut', shortcut: '⌘X', action: () => document.execCommand('cut'), enabled: () => { const f = textFocus(); return !!f && f.selectionStart !== f.selectionEnd; } },
        { label: textFocus() || !sel.length ? 'Copy' : `Copy ${selectionNames(sel)}`, shortcut: '⌘C', action: () => (textFocus() ? document.execCommand('copy') : ops.copyToClipboard(sel)), enabled: () => (textFocus() ? textFocus()!.selectionStart !== textFocus()!.selectionEnd : sel.length > 0 && first?.kind !== 'volume') },
        { label: textFocus() ? 'Paste' : pasteLabel(), shortcut: '⌘V', action: () => { const f = textFocus(); const c = useClipboard.getState().clip; if (f) { if (c?.type === 'text') document.execCommand('insertText', false, c.text); } else void ops.pasteInto(seekerTarget().folder); }, enabled: () => (textFocus() ? useClipboard.getState().clip?.type === 'text' : pasteEnabled() && currentFolderWritable()) },
        { label: 'Select All', shortcut: '⌘A', action: () => { const f = textFocus(); if (f) f.select(); else selectAll(); } },
        { separator: true },
        { label: 'Show Clipboard', action: () => import('../clipboard/clipboardWindow').then((m) => m.openClipboard()) },
      ],
    },
    {
      id: 'view', title: 'View', items: () => {
        const viewItem = (label: string, v: ViewMode, sc: string): MenuItem => ({ label, shortcut: sc, checked: () => view === v, action: () => setView(v), enabled: () => !!fw });
        return [
          viewItem('as Icons', 'icon', '⌘1'), viewItem('as List', 'list', '⌘2'), viewItem('as Columns', 'column', '⌘3'),
          { separator: true },
          { label: 'Clean Up', action: () => cleanUpFront(), enabled: () => (fw ? view === 'icon' && iconArrangeMovable() : desktopMovable()) },
          { label: 'Clean Up By', enabled: () => (fw ? view === 'icon' : true), submenu: () => (['name', 'kind', 'modified', 'size'] as const).map((k) => ({ label: { name: 'Name', kind: 'Kind', modified: 'Date Modified', size: 'Size' }[k], action: () => cleanUpFront(k) })) },
          { label: 'Arrange By', enabled: () => (fw ? view === 'icon' : true), submenu: () => arrangeItems(!!fw) },
          { separator: true },
          { label: useSettings.getState().seekerShowPathBar ? 'Hide Path Bar' : 'Show Path Bar', action: () => useSettings.getState().set('seekerShowPathBar', !useSettings.getState().seekerShowPathBar), enabled: () => !!fw },
          { label: useSettings.getState().seekerShowStatusBar ? 'Hide Status Bar' : 'Show Status Bar', action: () => useSettings.getState().set('seekerShowStatusBar', !useSettings.getState().seekerShowStatusBar), enabled: () => !!fw && fw.props.toolbar !== false },
          { separator: true },
          { label: fw?.props.toolbar === false ? 'Show Toolbar' : 'Hide Toolbar', shortcut: '⌥⌘T', action: () => fw && toggleToolbar(fw), enabled: () => !!fw },
          { label: fw?.props.sidebar === false ? 'Show Sidebar' : 'Hide Sidebar', action: () => fw && useWM.getState().setProps(fw.id, { sidebar: fw.props.sidebar === false }), enabled: () => !!fw && fw.props.toolbar !== false },
          { label: 'Customize Toolbar…', action: () => fw && import('./customizeToolbar').then((m) => m.customizeToolbar(fw.id)), enabled: () => !!fw && fw.props.toolbar !== false },
          { separator: true },
          { label: 'Show View Options', shortcut: '⌘J', action: () => import('./viewOptions').then((m) => m.openViewOptions(fw ? fw.props.view : 'desktop')) },
        ];
      },
    },
    {
      id: 'go', title: 'Go', items: () => [
        { label: 'Back', shortcut: '⌘[', action: () => fw && goBack(fw.id), enabled: () => !!fw && fw.props.back.length > 0 },
        { label: 'Forward', shortcut: '⌘]', action: () => fw && goForward(fw.id), enabled: () => !!fw && fw.props.forward.length > 0 },
        { label: 'Enclosing Folder', shortcut: '⌘↑', action: () => { if (fw) { const p = useFS.getState().nodes[fw.props.folder]?.parent; navigate(fw.id, p ?? 'computer'); } else go('home'); }, enabled: () => !fw || (fw.props.folder !== 'computer' && !fw.props.folder.startsWith('search:')) },
        { separator: true },
        { label: 'Computer', shortcut: '⇧⌘C', icon: <Icon name="computer" size={16} />, action: () => go('computer') },
        { label: 'Home', shortcut: '⇧⌘H', icon: <Icon name="folder-home" size={16} />, action: () => go('home') },
        { label: 'Desktop', shortcut: '⇧⌘D', icon: <Icon name="folder-desktop" size={16} />, action: () => go('desktop') },
        { label: 'Applications', shortcut: '⇧⌘A', icon: <Icon name="folder-applications" size={16} />, action: () => go('applications') },
        { label: 'Documents', icon: <Icon name="folder-documents" size={16} />, action: () => go('documents') },
        { label: 'Downloads', shortcut: '⌥⌘L', icon: <Icon name="folder-downloads" size={16} />, action: () => go('downloads') },
        { label: 'Tasks', icon: <Icon name="folder-tasks" size={16} />, action: () => go('tasks') },
        { label: 'Finished', icon: <Icon name="folder-finished" size={16} />, action: () => go('finished') },
        { separator: true },
        {
          label: 'Recent Folders', submenu: () => {
            const ids = useRecents.getState().folders.filter((id) => useFS.getState().nodes[id] && !inTrash(useFS.getState().nodes, id)).slice(0, 10);
            return [
              ...ids.map((id) => ({ label: useFS.getState().nodes[id].name, icon: <Icon name={iconForNode(useFS.getState().nodes[id])} size={16} />, action: () => go(id) } as MenuItem)),
              ...(ids.length ? [{ separator: true } as MenuItem] : []),
              { label: 'Clear Menu', action: () => useRecents.getState().clearFolders(), enabled: () => ids.length > 0 },
            ];
          },
        },
        { separator: true },
        { label: 'Go to Folder…', shortcut: '⇧⌘G', action: () => goToFolder() },
      ],
    },
    windowMenu('seeker'),
    helpMenu('seeker'),
  ];
}

function focusSearch() {
  let w = frontSeeker();
  if (!w) { const id = openFolder(newWindowFolder(), { newWindow: true }); w = useWM.getState().wins.find((x) => x.id === id) ?? null; }
  if (!w) return;
  if (w.props.toolbar === false) useWM.getState().setProps(w.id, { toolbar: true });
  window.setTimeout(() => (document.querySelector(`[data-win-id="${w!.id}"] .seeker-search input`) as HTMLInputElement | null)?.focus(), 30);
}
function selectAll() {
  const t = seekerTarget();
  if (t.winId) { const ids = (window as any).__seekerVisible?.[t.winId] as string[] | undefined; setSelection(t, ids ?? childrenOf(useFS.getState().nodes, t.folder).map((n) => n.id)); }
  else { const s = useSettings.getState(); setSelection(t, [...(s.showHardDisksOnDesktop ? ['root'] : []), ...childrenOf(useFS.getState().nodes, 'desktop').map((n) => n.id)]); }
}
export function setView(v: ViewMode) {
  const w = frontSeeker(); if (!w) return;
  useWM.getState().setProps(w.id, { view: v });
  rememberView(w.props.folder, v);
}
function toggleToolbar(w: Win) {
  const on = w.props.toolbar === false;
  useWM.getState().setProps(w.id, { toolbar: on, sidebar: on });
}
function iconArrangeMovable() { const a = useSettings.getState().iconView.arrange; return a === 'none' || a === 'grid'; }
function desktopMovable() { const a = useSettings.getState().desktopView.arrange; return a === 'none' || a === 'grid'; }
function cleanUpFront(by?: 'name' | 'kind' | 'modified' | 'size') {
  const w = frontSeeker();
  if (!w) { desktopCleanUp(by); return; }
  (window as any).__seekerCleanUp?.[w.id]?.(by);
}
function arrangeItems(win: boolean): MenuItem[] {
  const key = win ? 'iconView' : 'desktopView';
  const cur = () => useSettings.getState()[key].arrange;
  const set = (a: any) => { const s = useSettings.getState(); s.set(key, { ...s[key], arrange: a }); };
  return [
    { label: 'None', checked: () => cur() === 'none', action: () => set('none') },
    { label: 'Snap to Grid', checked: () => cur() === 'grid', action: () => set('grid') },
    { separator: true },
    ...([['name', 'Name', '^⌘1'], ['modified', 'Date Modified', ''], ['created', 'Date Created', ''], ['size', 'Size', ''], ['kind', 'Kind', ''], ['label', 'Label', '']] as const).map(([k, l]) => ({ label: l, checked: () => cur() === k, action: () => set(k) })),
  ];
}

export function goToFolder() {
  let w = frontSeeker();
  if (!w) { const id = openFolder(newWindowFolder(), { newWindow: true }); w = useWM.getState().wins.find((x) => x.id === id) ?? null; }
  if (!w) return;
  const winId = w.id;
  import('./goToFolder').then((m) => m.showGoToFolder(winId));
}

export function seekerBestFit(win: Win) {
  const a = workArea();
  const n = (window as any).__seekerVisible?.[win.id]?.length ?? 8;
  const w = Math.min(a.w, Math.max(620, 200 + Math.ceil(Math.sqrt(n)) * 100));
  const h = Math.min(a.h, Math.max(380, 140 + Math.ceil(n / 5) * 100));
  return { x: win.x, y: win.y, w, h };
}

registerApp({
  id: 'seeker',
  launch: () => openFolder(newWindowFolder(), { newWindow: true }),
  reopen: () => openFolder(newWindowFolder(), { newWindow: true }),
});
registerMenus('seeker', seekerMenus);
registerWindowType('seeker', {
  component: SeekerWindow, chrome: 'unified', bottomBar: true,
  toolbarPill: (w) => toggleToolbar(w),
  bestFit: (w) => seekerBestFit(w),
  titleIcon: (w) => {
    const f = w.props.folder as string; const n = useFS.getState().nodes[f];
    const name = f.startsWith('search:') ? 'folder-smart' : f === 'computer' ? 'computer' : n ? iconForNode(n) : 'folder';
    return <span className="proxy-icon"><Icon name={name} size={16} /></span>;
  },
});

export { revealInSeeker, resolvePath };
