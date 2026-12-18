// User-level file operations: they talk to the file system, then turn every refusal into a real alert.
import { useFS, extOf, childrenOf, type FsResult, type FsNode } from '../../../core/fs';
import { useSettings } from '../../../core/settings';
import { useClipboard } from '../../../core/clipboard';
import { useUI } from '../../../ui/ui';
import { playAlert, playSound } from '../../../core/sound';
import { showAlert, ask } from './alerts';
import { busy } from '../theme/cursors';

const fs = () => useFS.getState();
const names = (ids: string[]) => ids.map((i) => fs().nodes[i]?.name).filter(Boolean) as string[];
function q(n: string[]) { return n.length === 1 ? `“${n[0]}”` : `${n.length} items`; }

function fail(r: FsResult, app: 'seeker' | 'intext' = 'seeker') {
  if (r.ok) return;
  playAlert();
  showAlert({ app, icon: 'caution', message: r.error, info: r.info, buttons: [{ label: 'OK', kind: 'default' }] });
}

export async function moveItems(ids: string[], dest: string, opts: { copy?: boolean; positions?: Record<string, { x: number; y: number }> } = {}): Promise<string[]> {
  if (!ids.length) return [];
  if (dest === 'trash') { await trashItems(ids); return []; }
  const label = opts.copy ? `Copy of ${q(names(ids))}` : `Move of ${q(names(ids))}`;
  const before = fs().nodes;
  let r = opts.copy ? fs().copy(ids, dest, opts) : fs().move(ids, dest, opts);
  if (!r.ok && r.code === 'exists') {
    const choice = await ask({ app: 'seeker', icon: 'caution', message: r.error, info: 'Replacing it will overwrite its current contents.', buttons: [{ label: 'Stop', kind: 'cancel' }, { label: 'Replace', kind: 'default' }] });
    if (choice !== 'Replace') return [];
    r = opts.copy ? fs().copy(ids, dest, { ...opts, replace: true }) : fs().move(ids, dest, { ...opts, replace: true });
  }
  if (!r.ok) { fail(r); return []; }
  if (opts.copy && ids.length > 2) { busy(true); window.setTimeout(() => busy(false), 350); }
  pushUndo(label, before);
  return r.ids ?? [];
}

/** Snapshot-based undo: record the state *before* an operation. */
export function pushUndo(label: string, before: Record<string, FsNode>) {
  const st = useFS.getState();
  useFS.setState({ undo: [...st.undo.slice(-49), { label, nodes: before }], redo: [] });
}

export async function trashItems(ids: string[]): Promise<boolean> {
  ids = ids.filter((id) => fs().nodes[id] && fs().nodes[id].parent !== 'trash');
  if (!ids.length) return false;
  const before = fs().nodes;
  let r = fs().trash(ids);
  if (!r.ok && r.code === 'locked') {
    const n = fs().nodes[r.ids![0]];
    const choice = await ask({ app: 'seeker', icon: 'caution', message: `The item “${n.name}” is locked. Do you want to move it to the Trash anyway?`, buttons: [{ label: 'Stop', kind: 'cancel' }, { label: 'Continue', kind: 'default' }] });
    if (choice !== 'Continue') return false;
    r = fs().trash(ids, true);
  }
  if (!r.ok) { fail(r); return false; }
  playSound('trash');
  pushUndo(`Move of ${q(names(ids))}`, before);
  return true;
}

export function trashCount() { return childrenOf(fs().nodes, 'trash').length; }

export async function emptyTrash(secure = false) {
  const n = trashCount();
  if (!n) return;
  if (useSettings.getState().warnEmptyTrash || secure) {
    const choice = await ask({
      app: 'seeker', icon: secure ? 'caution' : 'trash-full',
      message: secure ? 'Are you sure you want to permanently erase the items in the Trash using Secure Empty Trash?' : 'Are you sure you want to permanently erase the items in the Trash?',
      info: secure ? 'If you choose Secure Empty Trash, you can’t recover the items. Securely erasing items may take some time.' : 'You can’t undo this action.',
      buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: secure ? 'Secure Empty Trash' : 'Empty Trash', kind: 'default' }],
    });
    if (choice === 'Cancel') return;
  }
  if (secure) { busy(true); await new Promise((r) => setTimeout(r, 1400)); busy(false); }
  fs().emptyTrash();
  playSound('crumple');
}

export function putBack(ids: string[]) {
  const before = fs().nodes;
  const r = fs().putBack(ids);
  if (!r.ok) fail(r); else pushUndo(`Put Back of ${q(names(ids))}`, before);
}

export function newFolder(parent: string, pos?: { x: number; y: number }, scope = 'desktop'): string | null {
  const before = fs().nodes;
  const r = fs().createFolder(parent, 'untitled folder', pos);
  if (!r.ok) { fail(r); return null; }
  pushUndo('New Folder', before);
  const id = r.ids![0];
  window.setTimeout(() => useUI.getState().set({ renaming: { id, scope } }), 30);
  return id;
}

export function duplicateItems(ids: string[]): string[] {
  const before = fs().nodes;
  const r = fs().duplicate(ids);
  if (!r.ok) { fail(r); return []; }
  pushUndo(`Duplicate of ${q(names(ids))}`, before);
  return r.ids ?? [];
}
export function makeAliases(ids: string[]): string[] {
  const before = fs().nodes;
  const r = fs().makeAlias(ids);
  if (!r.ok) { fail(r); return []; }
  pushUndo(`Make Alias of ${q(names(ids))}`, before);
  return r.ids ?? [];
}

export async function renameItem(id: string, name: string): Promise<boolean> {
  const n = fs().nodes[id]; if (!n) return false;
  name = name.trim();
  if (name === n.name) return true;
  if (n.kind === 'file' && useSettings.getState().warnExtensionChange) {
    const oldExt = extOf(n.name), newExt = extOf(name);
    if (oldExt !== newExt && (oldExt || newExt)) {
      const choice = await ask({
        app: 'seeker', icon: 'caution',
        message: newExt ? `Are you sure you want to change the extension from “.${oldExt || ''}” to “.${newExt}”?` : `Are you sure you want to remove the extension “.${oldExt}”?`,
        info: 'If you make this change, your document may open in a different application.',
        buttons: [{ label: `Keep .${oldExt || 'none'}`, kind: 'cancel' }, { label: newExt ? `Use .${newExt}` : 'Remove', kind: 'default' }],
      });
      if (choice.startsWith('Keep')) return false;
    }
  }
  const before = fs().nodes;
  const r = fs().rename(id, name);
  if (!r.ok) { fail(r); return false; }
  pushUndo(`Rename of “${n.name}”`, before);
  return true;
}

export function copyToClipboard(ids: string[]) {
  if (!ids.length) return;
  useClipboard.getState().setFiles(ids, names(ids));
}
export async function pasteInto(dest: string) {
  const c = useClipboard.getState().clip;
  if (!c || c.type !== 'files') return;
  const ids = c.ids.filter((i) => fs().nodes[i]);
  if (!ids.length) { playAlert(); return; }
  await moveItems(ids, dest, { copy: true });
}
export function setLabel(ids: string[], label: number) {
  const before = fs().nodes;
  ids.forEach((id) => fs().setProps(id, { label: label || undefined }));
  pushUndo('Label', before);
}
export function undo() { fs().doUndo(); }
export function redo() { fs().doRedo(); }
export function undoLabel() { const u = fs().undo; return u.length ? u[u.length - 1].label : ''; }
export function redoLabel() { const u = fs().redo; return u.length ? u[u.length - 1].label : ''; }
