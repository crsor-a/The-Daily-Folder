// Seeker commands shared by the desktop, Seeker windows, menus and context menus.
import { useFS, childrenOf, inTrash, extOf, gameForExt, GAME_FILE_TYPES, type FsNode } from '../../../../core/fs';
import { useWM, keyWindow } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useSettings, LABEL_COLORS } from '../../../../core/settings';
import { useClipboard } from '../../../../core/clipboard';
import { openNode } from '../../system/actions';
import * as ops from '../../system/fileops';
import type { MenuItem } from '../../../../menus/types';
import { displayName } from '../../desktop/FileIcon';

export interface SeekerTarget { winId: string | null; folder: string; selection: string[]; scope: string }

/** What Seeker menus act on: the key Seeker window, or the desktop. */
export function seekerTarget(): SeekerTarget {
  const k = keyWindow();
  const st = useWM.getState();
  if (k && k.type === 'seeker' && st.active === 'seeker') {
    return { winId: k.id, folder: k.props.folder, selection: (k.props.selection as string[]) ?? [], scope: k.id };
  }
  return { winId: null, folder: 'desktop', selection: useUI.getState().desktopSel, scope: 'desktop' };
}
export function setSelection(t: SeekerTarget, ids: string[]) {
  if (t.winId) useWM.getState().setProps(t.winId, { selection: ids });
  else useUI.getState().set({ desktopSel: ids });
}
const N = () => useFS.getState().nodes;

export function openItems(ids: string[], fromWin: string | null) {
  ids.forEach((id) => openNode(id, { fromWin: fromWin ?? undefined }));
}
export function getInfo(ids: string[]) {
  import('./getInfo').then((m) => (ids.length ? ids : ['desktop']).forEach((id) => m.openGetInfo(id)));
}
export function quickLook(ids: string[]) {
  const cur = useUI.getState().quickLook;
  if (cur) { useUI.getState().set({ quickLook: null }); return; }
  if (!ids.length) return;
  useUI.getState().set({ quickLook: { ids, index: 0 } });
}
export function revealInSeeker(id: string) {
  const n = N()[id]; if (!n) return;
  const parent = n.parent ?? 'root';
  import('./seekerApp').then((m) => m.openFolder(parent, { newWindow: true, select: [id] }));
}
export function showOriginal(id: string) {
  const n = N()[id]; if (!n || n.kind !== 'alias') return;
  if (!n.target || !N()[n.target]) {
    import('../../system/alerts').then((m) => m.showAlert({ app: 'seeker', icon: 'caution', message: `The original item for “${n.name}” can’t be found.`, buttons: [{ label: 'OK', kind: 'default' }] }));
    return;
  }
  revealInSeeker(n.target);
}
export function selectionNames(ids: string[]) {
  const nodes = N();
  return ids.length === 1 ? `“${displayName(nodes[ids[0]])}”` : `${ids.length} Items`;
}

export function labelSwatches(ids: string[]): MenuItem {
  const names = useSettings.getState().labelNames;
  const cur = ids.length ? N()[ids[0]]?.label ?? 0 : 0;
  return {
    label: 'Label:',
    swatches: LABEL_COLORS.map((c, i) => ({ color: c, label: names[i], checked: ids.length > 0 && i === cur && i > 0, action: () => ops.setLabel(ids, i) })),
  };
}

export function canTrash(ids: string[]) {
  const nodes = N();
  return ids.length > 0 && ids.every((id) => nodes[id] && nodes[id].kind !== 'volume' && !inTrash(nodes, id) && nodes[id].parent !== 'trash');
}

/** Right-click menu for selected items. */
export function itemContextMenu(t: SeekerTarget): MenuItem[] {
  const ids = t.selection; const nodes = N();
  const first = nodes[ids[0]];
  if (!first) return [];
  const isTrash = ids.every((id) => nodes[id]?.parent === 'trash');
  const vol = first.kind === 'volume';
  const items: MenuItem[] = [
    { label: 'Open', action: () => openItems(ids, t.winId) },
  ];
  if (first.kind === 'file' && ids.length === 1) items.push({ label: 'Open With', submenu: () => openWithItems(first) });
  if (isTrash) items.push({ label: 'Put Back', action: () => ops.putBack(ids) });
  else if (!vol) items.push({ label: 'Move to Trash', action: () => void ops.trashItems(ids), enabled: () => canTrash(ids) });
  items.push({ separator: true }, { label: 'Get Info', action: () => getInfo(ids) });
  if (!vol && !isTrash) {
    items.push(
      { label: 'Duplicate', action: () => { const n = ops.duplicateItems(ids); if (n.length) setSelection(t, n); } },
      { label: 'Make Alias', action: () => { const n = ops.makeAliases(ids); if (n.length) setSelection(t, n); } },
    );
  }
  if (first.kind === 'alias' && ids.length === 1) items.push({ label: 'Show Original', action: () => showOriginal(first.id) });
  items.push({ label: `Quick Look ${selectionNames(ids)}`, action: () => { useUI.getState().set({ quickLook: { ids, index: 0 } }); } });
  if (!vol) items.push({ separator: true }, { label: `Copy ${selectionNames(ids)}`, action: () => ops.copyToClipboard(ids) });
  items.push({ separator: true }, labelSwatches(ids));
  return items;
}

export function openWithItems(n: FsNode): MenuItem[] { return openWithList(n); }
function openWithList(n: FsNode): MenuItem[] {
  const text = /\.(txt|text|rtf|md|log|csv)$/i.test(n.name);
  const out: MenuItem[] = [];
  if (text) out.push({ label: 'InText (default)', icon: undefined, action: () => import('../../system/actions').then((m) => m.openFile(n, 'intext')) });
  const game = gameForExt(extOf(n.name));
  if (game) out.push({ label: `${GAME_FILE_TYPES[game].name} (default)`, icon: undefined, action: () => import('../../system/actions').then((m) => m.openFile(n, game)) });
  if (out.length) out.push({ separator: true });
  out.push({ label: 'Other…', action: () => import('./openWith').then((m) => m.chooseApplication(n.id)) });
  return out;
}

export function pasteEnabled() {
  const c = useClipboard.getState().clip;
  return !!c && c.type === 'files' && c.ids.some((i) => N()[i]);
}
export function pasteLabel() {
  const c = useClipboard.getState().clip;
  if (c && c.type === 'files') return c.ids.length === 1 ? `Paste Item` : `Paste ${c.ids.length} Items`;
  return 'Paste';
}
export function itemsIn(folder: string): FsNode[] { return childrenOf(N(), folder); }
