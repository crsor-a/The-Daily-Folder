import { useFS, childrenOf, inTrash, isTextNode, canModifyFolder, type FsNode, type Nodes } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { useRecents } from '../../../../core/recents';
import { registerGpWindow } from '../../windows/gpRegistry';
import { registerGpProgram, gpOpenNode } from '../../system/gpActions';
import { gpOpen, gpClose } from '../../windows/gpWindows';
import { useGP, type GpView } from '../../gpSettings';
import { useGpUI } from '../../gpUI';
import type { MenuDef, MenuItem } from '../../../../menus/types';
import { gpName, gpIcon, gpTitle, VIRTUAL } from '../../gpNames';
import * as ops from '../../system/gpFileOps';
import { itemMenu, newMenu, arrangeMenu, openProps, sendToMenu, startRename } from '../../system/gpCommands';
import { ExplorerWindow } from './ExplorerWindow';
import { GpIcon } from '../../icons/GpIcon';
import { useSahara } from '../../../../sites/submitfolder/browserStore';

export function defaultView(folder: string): GpView {
  const g = useGP.getState();
  if (g.foRememberViews && g.folderViews[folder]) return g.folderViews[folder];
  if (folder === 'trash') return 'details';
  if (folder === VIRTUAL.myComputer) return 'tiles';
  return 'tiles';
}
export function explorerTitle(folder: string, search?: boolean) {
  if (search) return 'Search Results';
  if (folder === VIRTUAL.myComputer) return 'My Computer';
  return gpName(useFS.getState().nodes[folder]) || 'Pane Explorer';
}
export function folderIconName(folder: string) {
  if (folder === VIRTUAL.myComputer) return 'mycomputer';
  return gpIcon(useFS.getState().nodes[folder]);
}

export function openExplorer(folder: string, opts: { fromWin?: string; newWindow?: boolean; folders?: boolean; select?: string[] } = {}): string {
  const wm = useWM.getState(); const g = useGP.getState();
  const from = opts.fromWin ? wm.wins.find((w) => w.id === opts.fromWin && w.type === 'gp-explorer') : undefined;
  if (from && !opts.newWindow && g.foSameWindow) { navigate(from.id, folder); if (opts.select) wm.setProps(from.id, { sel: opts.select }); return from.id; }
  const ex = wm.wins.find((w) => w.type === 'gp-explorer' && w.props.folder === folder && w.props.pane !== 'search');
  if (ex && !opts.folders) { if (ex.minimized) wm.minimize(ex.id, false); wm.focus(ex.id); return ex.id; }
  return gpOpen({
    type: 'gp-explorer', app: 'explorer', title: explorerTitle(folder), w: 720, h: 470, minW: 360, minH: 240,
    props: { folder, back: [], forward: [], view: defaultView(folder), sel: opts.select ?? [], pane: opts.folders ? 'folders' : 'tasks', sortKey: 'name', sortDir: 1, search: null },
    remember: 'gp-explorer',
  });
}
export function openSearch(scope = 'root') {
  const id = openExplorer(scope, { newWindow: true });
  useWM.getState().setProps(id, { pane: 'search', search: { name: '', text: '', scope, results: null } });
}
export function navigate(winId: string, folder: string, push = true) {
  const w = useWM.getState().wins.find((x) => x.id === winId); if (!w) return;
  if (w.props.folder === folder && !w.props.search?.results) return;
  useWM.getState().setProps(winId, {
    folder, sel: [], view: defaultView(folder), search: w.props.pane === 'search' ? { ...(w.props.search ?? {}), results: null } : null,
    ...(push ? { back: [...w.props.back, w.props.folder], forward: [] } : {}),
  });
  useWM.getState().update(winId, { title: explorerTitle(folder) });
  if (folder !== VIRTUAL.myComputer) useRecents.getState().addFolder(folder);
}
export function goBack(winId: string) { const w = useWM.getState().wins.find((x) => x.id === winId); if (!w?.props.back.length) return; const p = w.props.back[w.props.back.length - 1]; useWM.getState().setProps(winId, { back: w.props.back.slice(0, -1), forward: [w.props.folder, ...w.props.forward] }); navigate(winId, p, false); }
export function goForward(winId: string) { const w = useWM.getState().wins.find((x) => x.id === winId); if (!w?.props.forward.length) return; const n = w.props.forward[0]; useWM.getState().setProps(winId, { forward: w.props.forward.slice(1), back: [...w.props.back, w.props.folder] }); navigate(winId, n, false); }
export function goUp(winId: string) {
  const w = useWM.getState().wins.find((x) => x.id === winId); if (!w) return;
  const f = w.props.folder as string;
  if (f === 'root' || f === 'documents' || f === 'trash' || f === 'desktop') { navigate(winId, f === 'root' ? VIRTUAL.myComputer : f === 'documents' || f === 'trash' ? 'desktop' : VIRTUAL.myComputer); return; }
  const p = useFS.getState().nodes[f]?.parent; if (p) navigate(winId, p);
}
export function setView(winId: string, v: GpView) {
  const w = useWM.getState().wins.find((x) => x.id === winId); if (!w) return;
  useWM.getState().setProps(winId, { view: v });
  useGP.getState().setFolderView(w.props.folder, v);
}

/** What a folder shows: real children (hidden ones only when "Show hidden files" is on) or the virtual My Computer. */
export function listing(folder: string, nodes: Nodes): FsNode[] {
  if (folder === VIRTUAL.myComputer) return [nodes.documents, nodes.root].filter(Boolean);
  const show = useGP.getState().foShowHidden;
  return childrenOf(nodes, folder).filter((n) => show || !n.hidden);
}

function textField() { const a = document.activeElement as HTMLInputElement | null; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') ? a : null; }

function explorerMenus(win: Win): MenuDef[] {
  const nodes = useFS.getState().nodes;
  const folder = win.props.folder as string;
  const sel = (win.props.sel as string[]).filter((id) => nodes[id]);
  const first = nodes[sel[0]];
  const ctx = { folder, ids: sel, scope: win.id, winId: win.id, select: (ids: string[]) => useWM.getState().setProps(win.id, { sel: ids }) };
  const writable = folder !== VIRTUAL.myComputer && folder !== 'trash' && canModifyFolder(nodes, folder);
  const inBin = folder === 'trash';
  const recentFolders = useRecents.getState().folders.filter((id) => nodes[id] && !inTrash(nodes, id)).slice(0, 6);
  const viewItem = (v: GpView, label: string): MenuItem => ({ label, checked: () => (win.props.view === v ? 'diamond' : false) as any, action: () => setView(win.id, v) });
  const bookmarks = useSahara.getState();
  return [
    { id: 'file', title: '&File', items: () => [
      ...(sel.length ? itemMenu(ctx).filter((i) => !['Se&nd To'].includes(i.label ?? '')) : [
        { label: 'Ne&w', submenu: () => newMenu(folder, win.id, ctx.select), enabled: () => writable } as MenuItem,
        { separator: true } as MenuItem,
        { label: 'Create &Shortcut', action: () => {}, enabled: () => false } as MenuItem,
        { label: '&Delete', action: () => {}, enabled: () => false } as MenuItem,
        { label: 'Rena&me', action: () => {}, enabled: () => false } as MenuItem,
        { label: 'P&roperties', action: () => (folder === VIRTUAL.myComputer ? import('../cmdpanel/pages').then((m) => m.openSystemProps()) : openProps(folder)) } as MenuItem,
      ]),
      { separator: true },
      ...recentFolders.map((id, i) => ({ label: `&${i + 1} ${gpTitle(id)}`, action: () => navigate(win.id, id) } as MenuItem)),
      ...(recentFolders.length ? [{ separator: true } as MenuItem] : []),
      ...(inBin ? [{ label: 'Empty Recycle &Bin', action: () => void ops.gpEmptyBin(), enabled: () => childrenOf(useFS.getState().nodes, 'trash').length > 0 } as MenuItem] : []),
      { label: '&Close', action: () => void gpClose(win.id) },
    ] },
    { id: 'edit', title: '&Edit', items: () => [
      { label: textField() ? '&Undo' : '&Undo', shortcut: 'Ctrl+Z', action: () => (textField() ? document.execCommand('undo') : ops.gpUndo()), enabled: () => !!textField() || ops.gpCanUndo() },
      { separator: true },
      { label: 'Cu&t', shortcut: 'Ctrl+X', action: () => (textField() ? document.execCommand('cut') : ops.gpCut(sel)), enabled: () => (textField() ? true : sel.length > 0 && !!first && !first.special && writable || inBin && sel.length > 0) },
      { label: '&Copy', shortcut: 'Ctrl+C', action: () => (textField() ? document.execCommand('copy') : ops.gpCopy(sel)), enabled: () => (textField() ? true : sel.length > 0 && first?.kind !== 'volume') },
      { label: '&Paste', shortcut: 'Ctrl+V', action: () => void ops.gpPaste(folder), enabled: () => writable && ops.gpCanPaste() },
      { label: 'Paste &Shortcut', action: () => void ops.gpPaste(folder, true), enabled: () => writable && ops.gpCanPaste() },
      { separator: true },
      { label: 'Cop&y To Folder...', action: () => pickFolder('Copy Items', (d) => void ops.gpTransfer(sel, d, true)), enabled: () => sel.length > 0 && first?.kind !== 'volume' },
      { label: 'Mo&ve To Folder...', action: () => pickFolder('Move Items', (d) => void ops.gpTransfer(sel, d, false)), enabled: () => sel.length > 0 && writable },
      { separator: true },
      { label: 'Select &All', shortcut: 'Ctrl+A', action: () => useWM.getState().setProps(win.id, { sel: listing(folder, useFS.getState().nodes).map((n) => n.id) }) },
      { label: '&Invert Selection', action: () => useWM.getState().setProps(win.id, { sel: listing(folder, useFS.getState().nodes).map((n) => n.id).filter((id) => !sel.includes(id)) }) },
    ] },
    { id: 'view', title: '&View', items: () => {
      const g = useGP.getState();
      return [
        { label: 'Tool&bars', submenu: () => [
          { label: '&Standard Buttons', checked: () => useGP.getState().exShowStandard, action: () => g.set('exShowStandard', !useGP.getState().exShowStandard) },
          { label: '&Address Bar', checked: () => useGP.getState().exShowAddress, action: () => g.set('exShowAddress', !useGP.getState().exShowAddress) },
          { separator: true },
          { label: 'Lock the Tool&bars', checked: () => useGP.getState().exLockToolbars, action: () => g.set('exLockToolbars', !useGP.getState().exLockToolbars) },
        ] },
        { label: 'Status Ba&r', checked: () => useGP.getState().exShowStatus, action: () => g.set('exShowStatus', !useGP.getState().exShowStatus) },
        { label: 'E&xplorer Bar', submenu: () => [
          { label: '&Search', shortcut: 'Ctrl+E', checked: () => win.props.pane === 'search', action: () => useWM.getState().setProps(win.id, win.props.pane === 'search' ? { pane: 'tasks', search: null } : { pane: 'search', search: { name: '', text: '', scope: folder === VIRTUAL.myComputer ? 'root' : folder, results: null } }) },
          { label: '&Folders', checked: () => win.props.pane === 'folders', action: () => useWM.getState().setProps(win.id, { pane: win.props.pane === 'folders' ? 'tasks' : 'folders' }) },
        ] },
        { separator: true },
        viewItem('thumbnails', 'T&humbnails'), viewItem('tiles', 'Tile&s'), viewItem('icons', 'Ico&ns'), viewItem('list', '&List'), viewItem('details', '&Details'),
        { separator: true },
        { label: 'Arran&ge Icons by', submenu: () => arrangeMenu(() => win.props.sortKey, (k) => useWM.getState().setProps(win.id, { sortKey: k, sortDir: 1 })) },
        { separator: true },
        { label: 'Choose De&tails...', action: () => import('./explorerDialogs').then((m) => m.chooseDetails()), enabled: () => win.props.view === 'details' },
        { label: '&Go To', submenu: () => [
          { label: '&Back', shortcut: 'Alt+Left', action: () => goBack(win.id), enabled: () => win.props.back.length > 0 },
          { label: '&Forward', shortcut: 'Alt+Right', action: () => goForward(win.id), enabled: () => win.props.forward.length > 0 },
          { label: '&Up One Level', shortcut: 'Backspace', action: () => goUp(win.id), enabled: () => folder !== VIRTUAL.myComputer },
          { separator: true },
          { label: '&Home Page', action: () => import('../ruminator/ruminatorApp').then((m) => m.openRuminator()) },
          { separator: true },
          { label: 'My &Computer', action: () => navigate(win.id, VIRTUAL.myComputer) },
          { label: 'My &Documents', action: () => navigate(win.id, 'documents') },
          { label: '&Desktop', action: () => navigate(win.id, 'desktop') },
        ] },
        { label: '&Refresh', shortcut: 'F5', action: () => useFS.setState({ version: useFS.getState().version + 1 }) },
      ];
    } },
    { id: 'favorites', title: 'F&avorites', items: () => [
      { label: '&Add to Favorites...', action: () => import('../ruminator/ruminatorApp').then((m) => m.addFavoriteDialog(`file:///${gpTitle(folder)}`, explorerTitle(folder))) },
      { label: '&Organize Favorites...', action: () => import('../ruminator/ruminatorApp').then((m) => m.organizeFavorites()) },
      { separator: true },
      ...[...bookmarks.bar, ...bookmarks.menu].map((b) => ({ label: b.title, icon: <GpIcon name="doc-html" size={16} />, action: () => import('../ruminator/ruminatorApp').then((m) => m.openRuminator(b.url)) } as MenuItem)),
    ] },
    { id: 'tools', title: '&Tools', items: () => [
      { label: 'Folder &Options...', action: () => import('../cmdpanel/pages').then((m) => m.openFolderOptions()) },
    ] },
    { id: 'help', title: '&Help', items: () => [
      { label: 'Help and Support &Center', action: () => import('../help/gpHelp').then((m) => m.openGpHelp('explorer')) },
      { separator: true },
      { label: '&About GlassPanes', action: () => import('../help/gpHelp').then((m) => m.openAboutGP()) },
    ] },
  ];
}
function pickFolder(title: string, done: (dest: string) => void) { import('./explorerDialogs').then((m) => m.browseForFolder(title, done)); }

registerGpWindow('gp-explorer', { component: ExplorerWindow, chrome: 'main', icon: (w) => folderIconName(w.props.folder), menus: explorerMenus });
registerGpProgram({ id: 'explorer', name: 'Pane Explorer', icon: 'explorer', launch: () => openExplorer(VIRTUAL.myComputer, { newWindow: true }) });
export { gpOpenNode, itemMenu, sendToMenu, startRename, isTextNode, useGpUI };
