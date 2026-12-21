// Item and background menus shared by the desktop and Pane Explorer.
import { useFS, isTextNode, canModifyFolder, extOf, gameForExt, GAME_FILE_TYPES, type FsNode } from '../../../core/fs';
import type { MenuItem } from '../../../menus/types';
import { useGpUI } from '../gpUI';
import { useGP } from '../gpSettings';
import { GpIcon } from '../icons/GpIcon';
import { gpOpenNode, gpOpenFile } from './gpActions';
import * as ops from './gpFileOps';

const N = () => useFS.getState().nodes;
export interface SelCtx { folder: string; ids: string[]; scope: string; winId: string | null; select?: (ids: string[]) => void }

export function openWithMenu(n: FsNode): MenuItem[] {
  const game = gameForExt(extOf(n.name));
  return [
    ...(game ? [{ label: GAME_FILE_TYPES[game].name, icon: <GpIcon name={game} size={16} />, action: () => gpOpenFile(n, game) } as MenuItem] : []),
    { label: 'Scratchpad', icon: <GpIcon name="scratchpad" size={16} />, action: () => gpOpenFile(n, 'scratchpad') },
    { label: 'Internet Ruminator', icon: <GpIcon name="ruminator" size={16} />, action: () => gpOpenFile(n, 'ruminator') },
    { separator: true },
    { label: '&Choose Program...', action: () => import('../dialogs/openWith').then((m) => m.openWithDialog(n.id)) },
  ];
}
export function sendToMenu(ids: string[]): MenuItem[] {
  return [
    { label: 'Desktop (create shortcut)', icon: <GpIcon name="folder-desktop" size={16} />, action: () => void ops.gpMakeShortcuts(ids, 'desktop') },
    { label: 'My Documents', icon: <GpIcon name="folder-docs" size={16} />, action: () => void ops.gpTransfer(ids, 'documents', true) },
  ];
}
export function startRename(id: string, scope: string) { useGpUI.getState().set({ renaming: { id, scope } }); }

export function itemMenu(c: SelCtx): MenuItem[] {
  const nodes = N(); const n = nodes[c.ids[0]]; if (!n) return [];
  const inBin = c.ids.every((id) => nodes[id]?.parent === 'trash');
  if (inBin) return [
    { label: 'R&estore', action: () => ops.gpRestore(c.ids) },
    { separator: true },
    { label: 'Cu&t', action: () => ops.gpCut(c.ids) },
    { separator: true },
    { label: '&Delete', action: () => void ops.gpDelete(c.ids, true) },
    { separator: true },
    { label: 'P&roperties', action: () => openProps(c.ids[0]) },
  ];
  const isFolder = n.kind === 'folder' || n.kind === 'volume';
  const sys = !!n.special || n.kind === 'volume';
  const items: MenuItem[] = [{ label: '&Open', action: () => c.ids.forEach((id) => gpOpenNode(id, { fromWin: c.winId ?? undefined })) }];
  if (isFolder) items.push({ label: '&Explore', action: () => import('../apps/explorer/explorerApp').then((m) => m.openExplorer(n.id, { newWindow: true, folders: true })) }, { label: 'S&earch...', action: () => import('../apps/explorer/explorerApp').then((m) => m.openSearch(n.id)) });
  if (n.kind === 'file' && isTextNode(n)) items.push({ label: '&Edit', action: () => gpOpenFile(n, 'scratchpad') });
  if (n.kind === 'file' && c.ids.length === 1) items.push({ label: 'Open Wit&h', submenu: () => openWithMenu(n) });
  items.push({ separator: true }, { label: 'Se&nd To', submenu: () => sendToMenu(c.ids), enabled: () => n.kind !== 'volume' });
  items.push({ separator: true },
    { label: 'Cu&t', action: () => ops.gpCut(c.ids), enabled: () => !sys && !!n.parent && canModifyFolder(nodes, n.parent) },
    { label: '&Copy', action: () => ops.gpCopy(c.ids), enabled: () => n.kind !== 'volume' });
  if (isFolder && c.ids.length === 1) items.push({ label: '&Paste', action: () => void ops.gpPaste(n.id), enabled: () => ops.gpCanPaste() && canModifyFolder(N(), n.id) });
  items.push({ separator: true },
    { label: 'Create &Shortcut', action: () => void ops.gpMakeShortcuts(c.ids, c.folder === 'mycomputer' ? 'desktop' : undefined) },
    { label: '&Delete', action: () => void ops.gpDelete(c.ids), enabled: () => !sys },
    { label: 'Rena&me', action: () => startRename(n.id, c.scope), enabled: () => c.ids.length === 1 && !sys && !!n.parent && canModifyFolder(nodes, n.parent) },
    { separator: true },
    { label: 'P&roperties', action: () => openProps(n.id) });
  return items;
}

export function newMenu(folder: string, scope: string, select?: (ids: string[]) => void): MenuItem[] {
  const after = (id: string | null) => { if (id) { select?.([id]); startRename(id, scope); } };
  return [
    { label: '&Folder', icon: <GpIcon name="folder" size={16} />, action: () => void ops.gpNewFolder(folder).then(after) },
    { label: '&Shortcut', icon: <GpIcon name="shortcut" size={16} />, action: () => import('../dialogs/createShortcut').then((m) => m.createShortcutWizard(folder)) },
    { separator: true },
    { label: 'Text Document', icon: <GpIcon name="doc-txt" size={16} />, action: () => void ops.gpNewFile(folder, 'txt').then(after) },
    { label: 'Rich Text Document', icon: <GpIcon name="doc-rtf" size={16} />, action: () => void ops.gpNewFile(folder, 'rtf').then(after) },
  ];
}

export function arrangeMenu(get: () => string, setBy: (v: any) => void, extra: MenuItem[] = []): MenuItem[] {
  return [
    ...(['name', 'size', 'type', 'modified'] as const).map((k) => ({ label: { name: '&Name', size: '&Size', type: '&Type', modified: '&Modified' }[k], checked: () => (get() === k ? 'diamond' : false) as 'diamond' | false, action: () => setBy(k) })),
    ...(extra.length ? [{ separator: true } as MenuItem, ...extra] : []),
  ];
}

export function desktopMenu(select: (ids: string[]) => void): MenuItem[] {
  const g = useGP.getState();
  return [
    { label: 'Arrange &Icons By', submenu: () => arrangeMenu(() => useGP.getState().deskSort, (k) => { useGP.getState().patch({ deskSort: k }); }, [
      { label: '&Auto Arrange', checked: () => useGP.getState().deskAutoArrange, action: () => g.set('deskAutoArrange', !useGP.getState().deskAutoArrange) },
      { label: 'A&lign to Grid', checked: () => useGP.getState().deskAlignGrid, action: () => g.set('deskAlignGrid', !useGP.getState().deskAlignGrid) },
      { separator: true },
      { label: 'Show &Desktop Icons', checked: () => useGP.getState().deskShowIcons, action: () => g.set('deskShowIcons', !useGP.getState().deskShowIcons) },
    ]) },
    { label: 'R&efresh', action: () => { useFS.setState({ version: useFS.getState().version + 1 }); } },
    { separator: true },
    { label: '&Paste', action: () => void ops.gpPaste('desktop'), enabled: ops.gpCanPaste },
    { label: 'Paste &Shortcut', action: () => void ops.gpPaste('desktop', true), enabled: ops.gpCanPaste },
    { label: '&Undo', shortcut: 'Ctrl+Z', action: ops.gpUndo, enabled: ops.gpCanUndo },
    { separator: true },
    { label: 'Ne&w', submenu: () => newMenu('desktop', 'desktop', select) },
    { separator: true },
    { label: 'P&roperties', action: () => import('../apps/cmdpanel/pages').then((m) => m.openDisplayProps('desktop')) },
  ];
}

export function openProps(id: string) { import('../apps/explorer/props').then((m) => m.openProperties(id)); }
