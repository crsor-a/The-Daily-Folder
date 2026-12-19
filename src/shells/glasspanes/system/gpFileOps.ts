// File operations with GlassPanes wording: Recycle Bin, Confirm File Replace, Cut/Copy/Paste, shortcuts.
import { useFS, childrenOf, canModifyFolder, findChild, extOf, inTrash, nodeSize, DISK_TOTAL, type FsNode, SPECIAL_UNDELETABLE } from '../../../core/fs';
import { useClipboard } from '../../../core/clipboard';
import { pushUndo } from '../../fruitx/system/fileops';
import { useGP } from '../gpSettings';
import { useGpUI } from '../gpUI';
import { gpAsk, gpInfo } from './gpActions';
import { gpName, GP_ILLEGAL, GP_ILLEGAL_MSG } from '../gpNames';
import { gpSound } from '../gpSound';

const fs = () => useFS.getState();
const N = () => useFS.getState().nodes;
const q = (n?: FsNode) => `'${n ? gpName(n, true) : ''}'`;

export function gpUniqueName(parent: string, base: string, ext = ''): string {
  const taken = new Set(childrenOf(N(), parent).map((c) => c.name.toLowerCase()));
  let name = `${base}${ext}`; let i = 2;
  while (taken.has(name.toLowerCase())) name = `${base} (${i++})${ext}`;
  return name;
}
function denied(verb: string, n: FsNode | undefined) {
  gpSound('critical');
  return gpInfo(`Error ${verb === 'delete' ? 'Deleting' : verb === 'rename' ? 'Renaming' : 'Copying'} File or Folder`, `Cannot ${verb} ${gpName(n, true)}: Access is denied.`, 'error', 'Make sure the disk is not full or write-protected and that the file is not currently in use.');
}

export async function gpNewFolder(parent: string): Promise<string | null> {
  if (!canModifyFolder(N(), parent)) { await denied('create a new folder in', N()[parent]); return null; }
  const before = N();
  const r = fs().createFolder(parent, gpUniqueName(parent, 'New Folder'));
  if (!r.ok) { await gpInfo('Error', r.error, 'error'); return null; }
  pushUndo('New Folder', before);
  return r.ids![0];
}
export async function gpNewFile(parent: string, kind: 'txt' | 'rtf'): Promise<string | null> {
  if (!canModifyFolder(N(), parent)) { await denied('create a new file in', N()[parent]); return null; }
  const before = N();
  const name = kind === 'txt' ? gpUniqueName(parent, 'New Text Document', '.txt') : gpUniqueName(parent, 'New Rich Text Document', '.rtf');
  const r = fs().createFile(parent, name, kind === 'rtf' ? '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}}\\f0\\fs20 \\par}' : '');
  if (!r.ok) return null;
  pushUndo('New', before);
  return r.ids![0];
}

export async function gpRename(id: string, name: string): Promise<boolean> {
  const n = N()[id]; if (!n) return false;
  name = name.trim();
  const shown = gpName(n);
  if (name === shown || name === n.name) return true;
  if (!name) { gpSound('critical'); await gpInfo('Rename', 'You must type a file name.', 'error'); return false; }
  if (GP_ILLEGAL.test(name)) { gpSound('critical'); useGpUI.getState().set({ tooltip: null }); await gpInfo('Rename', GP_ILLEGAL_MSG, 'error'); return false; }
  // hidden known extension: keep it
  if (n.kind === 'file' && shown !== n.name && !name.includes('.')) name = name + n.name.slice(shown.length);
  if (n.kind === 'file' && extOf(name) !== extOf(n.name) && extOf(n.name)) {
    const r = await gpAsk({ title: 'Rename', kind: 'warning', message: 'If you change a file name extension, the file may become unusable.', info: 'Are you sure you want to change it?', buttons: ['Yes', 'No'], defaultIndex: 1, cancelIndex: 1 });
    if (r !== 'Yes') return false;
  }
  const before = N();
  const r = fs().rename(id, name);
  if (!r.ok) {
    gpSound('critical');
    if (r.code === 'taken') await gpInfo('Error Renaming File or Folder', `Cannot rename ${gpName(n, true)}: A file with the name you specified already exists. Specify a different file name.`, 'error');
    else if (r.code === 'locked' || r.code === 'readonly' || r.code === 'system') await denied('rename', n);
    else await gpInfo('Rename', r.error, 'error');
    return false;
  }
  pushUndo('Rename', before);
  return true;
}

/** Send to the Recycle Bin (or delete permanently with Shift / from the Recycle Bin). */
export async function gpDelete(ids: string[], permanent = false): Promise<boolean> {
  ids = ids.filter((id) => N()[id]);
  if (!ids.length) return false;
  const nodes = N();
  const fromBin = ids.every((id) => nodes[id].parent === 'trash' || inTrash(nodes, id));
  const blocked = ids.find((id) => nodes[id].kind === 'volume' || (nodes[id].special && SPECIAL_UNDELETABLE.has(nodes[id].special!)) || (nodes[id].parent && !canModifyFolder(nodes, nodes[id].parent!) && nodes[id].parent !== 'trash'));
  if (blocked) { await denied('delete', nodes[blocked]); return false; }
  // Recycle Bin Properties: items bigger than the bin's maximum size are deleted permanently (with their own warning).
  const binMax = (DISK_TOTAL * useGP.getState().rbMaxPercent) / 100;
  const tooBig = !permanent && !fromBin && ids.reduce((a, id) => a + nodeSize(nodes, id), 0) > binMax;
  if (tooBig) {
    const r = await gpAsk({ title: 'Confirm File Delete', kind: 'warning', message: `${ids.length > 1 ? 'These items are' : q(nodes[ids[0]]) + ' is'} too big for the Recycle Bin.`, info: 'Do you want to permanently delete it?', buttons: ['Yes', 'No'], cancelIndex: 1 });
    if (r !== 'Yes') return false;
    permanent = true;
  }
  const perm = permanent || fromBin;
  if (!tooBig && (useGP.getState().rbConfirm || perm)) {
    const many = ids.length > 1;
    const msg = perm
      ? (many ? `Are you sure you want to delete these ${ids.length} items?` : `Are you sure you want to delete ${q(nodes[ids[0]])}?`)
      : (many ? `Are you sure you want to send these ${ids.length} items to the Recycle Bin?` : `Are you sure you want to send ${q(nodes[ids[0]])} to the Recycle Bin?`);
    const r = await gpAsk({ title: many ? 'Confirm Multiple File Delete' : 'Confirm File Delete', kind: 'warning', message: msg, buttons: ['Yes', 'No'], cancelIndex: 1 });
    if (r !== 'Yes') return false;
  }
  const before = N();
  if (perm) {
    if (fromBin) { const keep = { ...N() }; for (const k of Object.keys(keep)) if (ids.some((id) => k === id || isUnder(keep, id, k))) delete keep[k]; useFS.setState({ nodes: keep, version: fs().version + 1 }); gpSound('recycle'); return true; }
    const keep = { ...N() }; for (const k of Object.keys(keep)) if (ids.some((id) => k === id || isUnder(keep, id, k))) delete keep[k];
    useFS.setState({ nodes: keep, version: fs().version + 1 });
    return true;
  }
  const r = fs().trash(ids, true);
  if (!r.ok) { await denied('delete', nodes[ids[0]]); return false; }
  pushUndo('Delete', before);
  return true;
}
function isUnder(nodes: Record<string, FsNode>, anc: string, id: string) { let c: string | null = nodes[id]?.parent ?? null; while (c) { if (c === anc) return true; c = nodes[c]?.parent ?? null; } return false; }

export async function gpEmptyBin(): Promise<void> {
  const kids = childrenOf(N(), 'trash'); if (!kids.length) return;
  const r = await gpAsk({ title: kids.length > 1 ? 'Confirm Multiple File Delete' : 'Confirm File Delete', kind: 'warning', message: kids.length > 1 ? `Are you sure you want to delete these ${kids.length} items?` : `Are you sure you want to delete ${q(kids[0])}?`, buttons: ['Yes', 'No'], cancelIndex: 1 });
  if (r !== 'Yes') return;
  fs().emptyTrash(); gpSound('recycle');
}
export function gpRestore(ids: string[]) { const before = N(); fs().putBack(ids); pushUndo('Restore', before); }

/** Move or copy with the era's Confirm File Replace (Yes / Yes to All / No / Cancel). */
export async function gpTransfer(ids: string[], dest: string, copy: boolean, positions?: Record<string, { x: number; y: number }>): Promise<string[]> {
  if (dest === 'trash') { await gpDelete(ids); return []; }
  if (!canModifyFolder(N(), dest)) { await denied(copy ? 'copy' : 'move', N()[ids[0]]); return []; }
  const before = N();
  let yesAll = false; const out: string[] = [];
  const big = ids.length > 3;
  if (big) showProgress(copy ? 'Copying...' : 'Moving...', ids.map((i) => N()[i]?.name ?? ''));
  for (const id of ids) {
    const n = N()[id]; if (!n) continue;
    if (!copy && n.parent === dest) { if (positions?.[id]) fs().setPositions({ [id]: positions[id] }); out.push(id); continue; }
    const clash = findChild(N(), dest, n.name);
    let replace = false;
    if (clash && clash.id !== id && !(copy && n.parent === dest)) {
      if (!yesAll) {
        const folder = clash.kind === 'folder';
        const r = await gpAsk({ title: folder ? 'Confirm Folder Replace' : 'Confirm File Replace', kind: 'question', message: folder ? `This folder already contains a folder named ${q(clash)}.` : `This folder already contains a file named ${q(clash)}.`, info: 'Would you like to replace the existing file with this one?', buttons: ['Yes', 'Yes to All', 'No', 'Cancel'], cancelIndex: 3 });
        if (r === 'Cancel') break; if (r === 'No') continue; if (r === 'Yes to All') yesAll = true;
      }
      replace = true;
    }
    const pos = positions?.[id] ? { [id]: positions[id] } : undefined;
    let r = copy ? fs().copy([id], dest, { replace, positions: pos }) : fs().move([id], dest, { replace, positions: pos });
    if (!r.ok && copy && n.parent === dest) {
      const cp = fs().copy([id], dest); r = cp;
      if (cp.ok) { const nid = cp.ids![0]; const nn = N()[nid]; const ext = extOf(n.name); fs().rename(nid, gpUniqueName(dest, `Copy of ${ext ? n.name.slice(0, -ext.length - 1) : n.name}`, ext ? `.${ext}` : '')); void nn; }
    }
    if (!r.ok) { await (r.code === 'self' ? gpInfo('Error Moving File or Folder', `Cannot move ${gpName(n, true)}: The destination folder is a subfolder of the source folder.`, 'error') : denied(copy ? 'copy' : 'move', n)); continue; }
    out.push(...(r.ids ?? []));
  }
  if (big) window.setTimeout(hideProgress, 600);
  if (out.length) pushUndo(copy ? 'Copy' : 'Move', before);
  return out;
}

export function gpCut(ids: string[]) { if (!ids.length) return; useGpUI.getState().set({ cut: ids }); useClipboard.getState().setFiles(ids, ids.map((i) => N()[i]?.name ?? '')); }
export function gpCopy(ids: string[]) { if (!ids.length) return; useGpUI.getState().set({ cut: [] }); useClipboard.getState().setFiles(ids, ids.map((i) => N()[i]?.name ?? '')); }
export function gpCanPaste() { const c = useClipboard.getState().clip; return !!c && c.type === 'files' && c.ids.some((i) => N()[i]); }
export async function gpPaste(dest: string, asShortcut = false): Promise<string[]> {
  const c = useClipboard.getState().clip; if (!c || c.type !== 'files') return [];
  const ids = c.ids.filter((i) => N()[i]);
  if (asShortcut) return gpMakeShortcuts(ids, dest);
  const cut = useGpUI.getState().cut;
  const moving = ids.length > 0 && ids.every((i) => cut.includes(i));
  const out = await gpTransfer(ids, dest, !moving);
  if (moving) { useGpUI.getState().set({ cut: [] }); useClipboard.getState().setText(''); }
  return out;
}
export async function gpMakeShortcuts(ids: string[], dest?: string): Promise<string[]> {
  const out: string[] = []; const before = N();
  for (const id of ids) {
    const n = N()[id]; if (!n) continue;
    let where = dest ?? n.parent ?? 'desktop';
    if (!canModifyFolder(N(), where)) {
      const r = await gpAsk({ title: 'Shortcut', kind: 'question', message: 'GlassPanes cannot create a shortcut here.', info: 'Do you want the shortcut to be placed on the desktop instead?', buttons: ['Yes', 'No'], cancelIndex: 1 });
      if (r !== 'Yes') continue; where = 'desktop';
    }
    const r = fs().makeAlias([id]); if (!r.ok) continue;
    const aid = r.ids![0];
    if (N()[aid].parent !== where) fs().move([aid], where);
    fs().rename(aid, gpUniqueName(where, `Shortcut to ${gpName(n)}`));
    out.push(aid);
  }
  if (out.length) pushUndo('Create Shortcut', before);
  return out;
}

function showProgress(title: string, names: string[]) {
  useGpUI.getState().set({ progress: { title, names } } as any);
}
function hideProgress() { useGpUI.getState().set({ progress: null } as any); }
export const gpUndo = () => fs().doUndo();
export const gpCanUndo = () => fs().undo.length > 0;
