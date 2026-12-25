import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from './storage';
import { uid } from './format';
import { HELD_BACK } from '../games/release';

/** Games are real programs on both computers (Sorts.app in Applications, Sorts.exe in C:\\Games). */
export type GameId = 'sorts' | 'chesser' | 'autocomplete' | 'pretenses' | 'crawford' | 'gavel' | 'flyby';
export const GAME_IDS: GameId[] = (['sorts', 'chesser', 'autocomplete', 'pretenses', 'crawford', 'gavel', 'flyby'] as GameId[]).filter((id) => !HELD_BACK.has(id));
/** The file type each game owns. Double-clicking one opens the game; text editors see it as binary. */
export const GAME_FILE_TYPES: Record<GameId, { name: string; ext: string; kind: string }> = {
  sorts: { name: 'Sorts', ext: 'sort', kind: 'Sorts Puzzle' },
  chesser: { name: 'Chesser', ext: 'chsr', kind: 'Chesser Game' },
  autocomplete: { name: 'Autocomplete', ext: 'acmp', kind: 'Autocomplete Chats' },
  pretenses: { name: 'Pretenses', ext: 'prtn', kind: 'Pretenses Opening' },
  crawford: { name: 'Crawford', ext: 'crfd', kind: 'Crawford Reservation' },
  gavel: { name: 'Gavel', ext: 'gvl', kind: 'Gavel Case File' },
  flyby: { name: 'Flyby', ext: 'flby', kind: 'Flyby Fishing Trip' },
};
export function gameForExt(ext: string): GameId | null {
  const e = ext.toLowerCase();
  for (const id of GAME_IDS) if (GAME_FILE_TYPES[id].ext === e) return id;
  return null;
}
export type AppId = 'seeker' | 'intext' | 'sahara' | 'sysprefs' | GameId;
export type NodeKind = 'folder' | 'file' | 'alias' | 'app' | 'volume';
export type Special =
  | 'root' | 'applications' | 'system' | 'users' | 'home' | 'desktop' | 'documents'
  | 'downloads' | 'tasks' | 'finished' | 'trash' | 'library' | 'games';
export type NodeOS = 'fruitx' | 'glasspanes';
/** A game's hidden mark on a file it made. Copies never inherit it (cloneTree drops it), so only originals count. */
export interface NodeTag { game: GameId; day: string; role: string; key?: string; gen?: number }

export interface FsNode {
  id: string;
  name: string;
  kind: NodeKind;
  parent: string | null;
  created: number;
  modified: number;
  content?: string;
  locked?: boolean;
  label?: number;
  comment?: string;
  hideExt?: boolean;
  target?: string;
  trashedFrom?: string;
  app?: AppId;
  meta?: { author?: string; title?: string; comments?: string; subject?: string };
  /** GlassPanes "Hidden" attribute: hidden in Pane Explorer unless hidden files are shown. */
  hidden?: boolean;
  special?: Special;
  readonly?: boolean;
  noPermission?: boolean;
  pos?: { x: number; y: number };
  fakeSize?: number;
  /** Shown only on this computer (each OS has its own copy of a game's program file). */
  os?: NodeOS;
  /** Custom icon set by a program (era-true: pasted folder icons, desktop.ini). Each shell draws its own version. */
  icon?: string;
  tag?: NodeTag;
}

export type Nodes = Record<string, FsNode>;
export type FsResult = { ok: true; ids?: string[] } | { ok: false; error: string; info?: string; code?: string; ids?: string[] };

export const DISK_TOTAL = 160_000_000_000;
export const SYSTEM_USED = 23_412_000_000;
// Names must be valid on both computers, so the shared file system uses the stricter (GlassPanes) rule.
export const ILLEGAL_NAME = /[\\/:*?"<>|]/;

export function extOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(i + 1).toLowerCase() : '';
}
export function baseOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(0, i) : name;
}
export type FileType = 'txt' | 'rtf' | 'image' | 'zip' | 'doc';
export function fileTypeOf(n: FsNode): FileType {
  const e = extOf(n.name);
  if (e === 'txt' || e === 'text' || e === 'md' || e === 'log' || e === 'csv') return 'txt';
  if (e === 'rtf') return 'rtf';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico', 'bmp'].includes(e)) return 'image';
  if (e === 'zip') return 'zip';
  return 'doc';
}
export function isTextNode(n: FsNode) { return n.kind === 'file' && (fileTypeOf(n) === 'txt' || fileTypeOf(n) === 'rtf'); }

export function kindLabel(n: FsNode): string {
  switch (n.kind) {
    case 'folder': return 'Folder';
    case 'app': return 'Application';
    case 'alias': return 'Alias';
    case 'volume': return 'Volume';
  }
  const e = extOf(n.name);
  switch (e) {
    case 'txt': case 'text': return 'Plain Text';
    case 'rtf': return 'Rich Text Format (RTF)';
    case 'md': return 'Markdown Document';
    case 'csv': return 'Comma-Separated Values';
    case 'log': return 'Log File';
    case 'png': return 'Portable Network Graphics image';
    case 'jpg': case 'jpeg': return 'JPEG image';
    case 'gif': return 'Graphics Interchange Format image';
    case 'svg': return 'SVG document';
    case 'ico': return 'Windows icon image';
    case 'zip': return 'ZIP archive';
    default: { const g = gameForExt(e); return g ? GAME_FILE_TYPES[g].kind : 'Document'; }
  }
}

export function byteLength(s: string | undefined): number {
  if (!s) return 0;
  if (s.startsWith('data:')) return Math.floor((s.length - s.indexOf(',') - 1) * 0.75);
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1; else if (c < 0x800) n += 2; else if (c >= 0xd800 && c < 0xdc00) { n += 4; i++; } else n += 3;
  }
  return n;
}

const APPS: { id: string; name: string; app: AppId }[] = [
  { id: 'app-sahara', name: 'Sahara', app: 'sahara' },
  { id: 'app-intext', name: 'InText', app: 'intext' },
  { id: 'app-sysprefs', name: 'System Configuration', app: 'sysprefs' },
];
export const APP_NODE: Record<AppId, string> = { seeker: '', sahara: 'app-sahara', intext: 'app-intext', sysprefs: 'app-sysprefs', sorts: 'app-sorts', chesser: 'app-chesser', autocomplete: 'app-autocomplete', pretenses: 'app-pretenses', crawford: 'app-crawford', gavel: 'app-gavel', flyby: 'app-flyby' };
/** Game programs: Fruit X sees “Sorts” in /Applications, GlassPanes sees “Sorts.exe” in C:\\Games. */
const GAME_PROGRAMS: { id: GameId; name: string; size: number }[] = [{ id: 'sorts', name: 'Sorts', size: 3_840_000 }, { id: 'chesser', name: 'Chesser', size: 5_260_000 }, { id: 'autocomplete', name: 'Autocomplete', size: 4_480_000 }, { id: 'pretenses', name: 'Pretenses', size: 4_120_000 }, { id: 'crawford', name: 'Crawford', size: 38_400_000 }, { id: 'gavel', name: 'Gavel', size: 61_700_000 }, { id: 'flyby', name: 'Flyby', size: 54_300_000 }];
export function gameProgramNodes(installed: number): FsNode[] {
  const out: FsNode[] = [
    { id: 'games', name: 'Games', kind: 'folder', parent: 'root', special: 'games', readonly: true, os: 'glasspanes', created: installed, modified: installed },
  ];
  for (const g of GAME_PROGRAMS) {
    if (HELD_BACK.has(g.id)) continue;
    out.push({ id: `app-${g.id}`, name: g.name, kind: 'app', parent: 'applications', app: g.id, os: 'fruitx', fakeSize: g.size, created: installed, modified: installed });
    out.push({ id: `exe-${g.id}`, name: `${g.name}.exe`, kind: 'app', parent: 'games', app: g.id, os: 'glasspanes', fakeSize: g.size, created: installed, modified: installed });
  }
  return out;
}
/** Adds program files that a save from an older version doesn't have yet. */
export function withSystemNodes(nodes: Nodes): Nodes {
  const missing = gameProgramNodes(new Date(2009, 7, 28, 9, 41).getTime()).filter((n) => !nodes[n.id]);
  if (!missing.length) return nodes;
  const next = { ...nodes };
  for (const n of missing) next[n.id] = n;
  return next;
}

export function initialNodes(username = 'user', now = Date.now()): Nodes {
  const t = now;
  const installed = new Date(2009, 7, 28, 9, 41).getTime();
  const nodes: Nodes = {};
  const add = (n: Partial<FsNode> & { id: string; name: string; kind: NodeKind; parent: string | null }) => {
    nodes[n.id] = { created: installed, modified: installed, ...n } as FsNode;
  };
  add({ id: 'root', name: 'Fruit HD', kind: 'volume', parent: null, special: 'root' });
  add({ id: 'trash', name: 'Trash', kind: 'folder', parent: null, special: 'trash' });
  add({ id: 'applications', name: 'Applications', kind: 'folder', parent: 'root', special: 'applications', readonly: true });
  add({ id: 'tasks', name: 'Tasks', kind: 'folder', parent: 'root', special: 'tasks', created: t, modified: t });
  add({ id: 'finished', name: 'Finished', kind: 'folder', parent: 'root', special: 'finished', created: t, modified: t });
  add({ id: 'system', name: 'System', kind: 'folder', parent: 'root', special: 'system', readonly: true, noPermission: true, fakeSize: 4_870_000_000 });
  add({ id: 'users', name: 'Users', kind: 'folder', parent: 'root', special: 'users', readonly: true });
  add({ id: 'home', name: username, kind: 'folder', parent: 'users', special: 'home', created: t, modified: t });
  add({ id: 'desktop', name: 'Desktop', kind: 'folder', parent: 'home', special: 'desktop', created: t, modified: t });
  add({ id: 'documents', name: 'Documents', kind: 'folder', parent: 'home', special: 'documents', created: t, modified: t });
  add({ id: 'downloads', name: 'Downloads', kind: 'folder', parent: 'home', special: 'downloads', created: t, modified: t });
  for (const a of APPS) add({ id: a.id, name: a.name, kind: 'app', parent: 'applications', app: a.app, locked: false, fakeSize: a.app === 'sahara' ? 118_400_000 : a.app === 'intext' ? 9_300_000 : 6_100_000 });
  for (const n of gameProgramNodes(installed)) nodes[n.id] = n;
  return nodes;
}

export const SPECIAL_UNDELETABLE = new Set(['root', 'trash', 'applications', 'tasks', 'finished', 'system', 'users', 'home', 'desktop', 'documents', 'downloads', 'games']);

// ---------- which computer is looking ----------
let viewingOs: NodeOS | null = null;
/** Each shell calls this at start-up so nodes that belong to the other computer stay out of sight. */
export function setViewingOs(os: NodeOS | null) { viewingOs = os; }
export function isVisibleNode(n: FsNode | undefined): boolean { return !!n && (!n.os || !viewingOs || n.os === viewingOs); }

// ---------- pure helpers ----------
export function childrenOf(nodes: Nodes, id: string): FsNode[] {
  const out: FsNode[] = [];
  for (const k in nodes) if (nodes[k].parent === id && isVisibleNode(nodes[k])) out.push(nodes[k]);
  return out;
}
/** Every child, whichever computer it belongs to (for name clashes). */
export function allChildrenOf(nodes: Nodes, id: string): FsNode[] {
  const out: FsNode[] = [];
  for (const k in nodes) if (nodes[k].parent === id) out.push(nodes[k]);
  return out;
}
export function isAncestor(nodes: Nodes, ancestor: string, id: string): boolean {
  let cur: string | null = id;
  while (cur) { if (cur === ancestor) return true; cur = nodes[cur]?.parent ?? null; }
  return false;
}
export function inTrash(nodes: Nodes, id: string) { return isAncestor(nodes, 'trash', id); }
export function nodeSize(nodes: Nodes, id: string): number {
  const n = nodes[id]; if (!n) return 0;
  if (n.fakeSize) return n.fakeSize;
  if (n.kind === 'folder' || n.kind === 'volume') return childrenOf(nodes, id).reduce((a, c) => a + nodeSize(nodes, c.id), 0);
  if (n.kind === 'alias') return 412;
  return byteLength(n.content);
}
export function countDescendants(nodes: Nodes, id: string): number {
  return childrenOf(nodes, id).reduce((a, c) => a + 1 + (c.kind === 'folder' ? countDescendants(nodes, c.id) : 0), 0);
}
export function diskUsed(nodes: Nodes): number {
  let files = 0;
  for (const k in nodes) {
    const n = nodes[k];
    if (n.kind === 'file' || n.kind === 'alias') files += nodeSize(nodes, k);
  }
  return SYSTEM_USED + files;
}
export function diskAvailable(nodes: Nodes) { return DISK_TOTAL - diskUsed(nodes); }

export function pathOf(nodes: Nodes, id: string): string {
  if (id === 'root') return '/';
  if (id === 'trash') return '~/.Trash';
  const parts: string[] = [];
  let cur: string | null = id;
  while (cur && cur !== 'root') {
    const n: FsNode | undefined = nodes[cur];
    if (!n) break;
    if (cur === 'trash') return '~/.Trash/' + parts.join('/');
    parts.unshift(n.name);
    cur = n.parent;
  }
  return '/' + parts.join('/');
}
export function ancestry(nodes: Nodes, id: string): FsNode[] {
  const out: FsNode[] = [];
  let cur: string | null = id;
  while (cur) { const n: FsNode | undefined = nodes[cur]; if (!n) break; out.unshift(n); cur = n.parent; }
  return out;
}
export function findChild(nodes: Nodes, parent: string, name: string): FsNode | undefined {
  const lower = name.toLowerCase();
  for (const k in nodes) if (nodes[k].parent === parent && nodes[k].name.toLowerCase() === lower && isVisibleNode(nodes[k])) return nodes[k];
  return undefined;
}
export function resolvePath(nodes: Nodes, raw: string, from = 'root'): string | null {
  let p = raw.trim();
  if (!p) return null;
  let cur = from;
  if (p.startsWith('~')) { cur = 'home'; p = p.slice(1); }
  else if (p.startsWith('/')) cur = 'root';
  if (/^\/?volumes\/fruit hd/i.test(p)) { cur = 'root'; p = p.replace(/^\/?volumes\/fruit hd/i, ''); }
  for (const seg of p.split('/').filter(Boolean)) {
    if (seg === '.') continue;
    if (seg === '..') { cur = nodes[cur]?.parent ?? cur; continue; }
    if (cur === 'home' && seg.toLowerCase() === '.trash') { cur = 'trash'; continue; }
    const c = findChild(nodes, cur, seg);
    if (!c) return null;
    cur = c.kind === 'alias' && c.target && nodes[c.target] ? c.target : c.id;
  }
  return cur;
}
export function uniqueName(nodes: Nodes, parent: string, desired: string, style: 'number' | 'copy' = 'number', ignoreId?: string): string {
  const taken = new Set(allChildrenOf(nodes, parent).filter((n) => n.id !== ignoreId).map((n) => n.name.toLowerCase()));
  if (!taken.has(desired.toLowerCase())) return desired;
  const ext = extOf(desired); const base = ext ? desired.slice(0, -(ext.length + 1)) : desired; const dot = ext ? '.' + ext : '';
  if (style === 'copy') {
    let cand = `${base} copy${dot}`; let i = 2;
    while (taken.has(cand.toLowerCase())) cand = `${base} copy ${i++}${dot}`;
    return cand;
  }
  let i = 2; let cand = `${base} ${i}${dot}`;
  while (taken.has(cand.toLowerCase())) cand = `${base} ${++i}${dot}`;
  return cand;
}
export function canModifyFolder(nodes: Nodes, folderId: string): boolean {
  const f = nodes[folderId];
  if (!f) return false;
  if (f.readonly) return false;
  return f.kind === 'folder' || f.kind === 'volume';
}
export function resolveAlias(nodes: Nodes, id: string): FsNode | undefined {
  const n = nodes[id];
  if (n?.kind === 'alias') return n.target ? nodes[n.target] : undefined;
  return n;
}

// ---------- store ----------
interface Snapshot { label: string; nodes: Nodes }
interface FsState {
  nodes: Nodes;
  undo: Snapshot[];
  redo: Snapshot[];
  version: number;
  reset(username: string): void;
  checkpoint(label: string): void;
  doUndo(): void;
  doRedo(): void;
  createFolder(parent: string, name?: string, pos?: { x: number; y: number }): FsResult;
  createFile(parent: string, name: string, content: string, extra?: Partial<FsNode>): FsResult;
  writeFile(id: string, content: string, extra?: Partial<FsNode>): void;
  rename(id: string, name: string): FsResult;
  move(ids: string[], dest: string, opts?: { replace?: boolean; positions?: Record<string, { x: number; y: number }> }): FsResult;
  copy(ids: string[], dest: string, opts?: { replace?: boolean; positions?: Record<string, { x: number; y: number }> }): FsResult;
  trash(ids: string[], force?: boolean): FsResult;
  putBack(ids: string[]): FsResult;
  emptyTrash(): void;
  duplicate(ids: string[]): FsResult;
  makeAlias(ids: string[]): FsResult;
  setProps(id: string, props: Partial<FsNode>): void;
  setPositions(pos: Record<string, { x: number; y: number } | undefined>): void;
  removeChildren(parent: string): void;
  renameHome(username: string): void;
}

function cloneTree(nodes: Nodes, id: string, newParent: string, out: Nodes, now: number, newName?: string): string {
  const src = nodes[id];
  const nid = uid('n');
  out[nid] = { ...src, id: nid, parent: newParent, name: newName ?? src.name, created: now, modified: src.modified, special: undefined, trashedFrom: undefined, pos: undefined, readonly: false, noPermission: false, locked: false, tag: undefined, os: undefined };
  if (src.kind === 'folder' || src.kind === 'volume') {
    out[nid].kind = 'folder';
    for (const c of childrenOf(nodes, id)) cloneTree(nodes, c.id, nid, out, now);
  }
  return nid;
}

function trashStampName(nodes: Nodes, name: string) {
  if (!findChild(nodes, 'trash', name)) return name;
  const d = new Date();
  let h = d.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  const stamp = `${h}.${String(d.getMinutes()).padStart(2, '0')}.${String(d.getSeconds()).padStart(2, '0')} ${ap}`;
  const ext = extOf(name); const base = ext ? name.slice(0, -(ext.length + 1)) : name;
  return uniqueName(nodes, 'trash', `${base} ${stamp}${ext ? '.' + ext : ''}`);
}

export const useFS = create<FsState>()(
  persist(
    (set, get) => ({
      nodes: initialNodes(),
      undo: [],
      redo: [],
      version: 0,
      reset(username) { set({ nodes: initialNodes(username), undo: [], redo: [], version: get().version + 1 }); },
      checkpoint(label) {
        const { nodes, undo } = get();
        set({ undo: [...undo.slice(-49), { label, nodes }], redo: [] });
      },
      doUndo() {
        const { undo, redo, nodes } = get();
        const last = undo[undo.length - 1]; if (!last) return;
        set({ nodes: last.nodes, undo: undo.slice(0, -1), redo: [...redo, { label: last.label, nodes }], version: get().version + 1 });
      },
      doRedo() {
        const { undo, redo, nodes } = get();
        const last = redo[redo.length - 1]; if (!last) return;
        set({ nodes: last.nodes, redo: redo.slice(0, -1), undo: [...undo, { label: last.label, nodes }], version: get().version + 1 });
      },
      createFolder(parent, name = 'untitled folder', pos) {
        const { nodes } = get();
        if (!canModifyFolder(nodes, parent)) return { ok: false, error: `The folder “${nodes[parent]?.name}” can’t be modified.`, info: 'You don’t have permission to make changes in this location.', code: 'readonly' };
        const id = uid('n'); const now = Date.now();
        const n: FsNode = { id, name: uniqueName(nodes, parent, name), kind: 'folder', parent, created: now, modified: now, pos };
        set({ nodes: { ...nodes, [id]: n, [parent]: { ...nodes[parent], modified: now } }, version: get().version + 1 });
        return { ok: true, ids: [id] };
      },
      createFile(parent, name, content, extra = {}) {
        const { nodes } = get();
        if (!canModifyFolder(nodes, parent)) return { ok: false, error: `The folder “${nodes[parent]?.name}” can’t be modified.`, info: 'You don’t have permission to save files in this location.', code: 'readonly' };
        const id = uid('n'); const now = Date.now();
        const n: FsNode = { id, name: uniqueName(nodes, parent, name), kind: 'file', parent, created: now, modified: now, content, ...extra };
        set({ nodes: { ...nodes, [id]: n, [parent]: { ...nodes[parent], modified: now } }, version: get().version + 1 });
        return { ok: true, ids: [id] };
      },
      writeFile(id, content, extra = {}) {
        const { nodes } = get(); const n = nodes[id]; if (!n) return;
        set({ nodes: { ...nodes, [id]: { ...n, content, modified: Date.now(), ...extra } }, version: get().version + 1 });
      },
      rename(id, name) {
        const { nodes } = get(); const n = nodes[id];
        if (!n) return { ok: false, error: 'The item can’t be found.' };
        name = name.trim();
        if (name === n.name) return { ok: true, ids: [id] };
        if (!name) return { ok: false, error: 'You must type a name.', code: 'empty' };
        if (ILLEGAL_NAME.test(name)) return { ok: false, error: `The name “${name}” can’t be used.`, info: 'Names can’t contain any of these characters: \\ / : * ? " < > |', code: 'illegal' };
        if (name.startsWith('.')) return { ok: false, error: 'You can’t use a name that begins with a dot “.”, because these names are reserved for the system.', info: 'Please choose another name.', code: 'dot' };
        if (n.locked) return { ok: false, error: `The item “${n.name}” is locked.`, info: 'Unlock it in the Get Info window to rename it.', code: 'locked' };
        if (n.special && SPECIAL_UNDELETABLE.has(n.special) && n.special !== 'home') return { ok: false, error: `The name of “${n.name}” can’t be changed.`, info: 'This item is used by Fruit X Tabby.', code: 'system' };
        if (n.parent && !canModifyFolder(nodes, n.parent) && n.kind !== 'volume') return { ok: false, error: `The item “${n.name}” can’t be renamed.`, info: `You don’t have permission to modify “${nodes[n.parent]?.name}”.`, code: 'readonly' };
        if (n.kind === 'volume') return { ok: false, error: `The name of “${n.name}” can’t be changed.`, info: 'It’s the startup disk.', code: 'system' };
        if (n.parent && childrenOf(nodes, n.parent).some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase()))
          return { ok: false, error: `The name “${name}” is already taken. Please choose a different name.`, code: 'taken' };
        set({ nodes: { ...nodes, [id]: { ...n, name } }, version: get().version + 1 });
        return { ok: true, ids: [id] };
      },
      move(ids, dest, opts = {}) {
        const { nodes } = get();
        const d = nodes[dest];
        if (dest === 'trash') return get().trash(ids);
        if (!d) return { ok: false, error: 'The destination can’t be found.' };
        if (!canModifyFolder(nodes, dest)) return { ok: false, error: `The items can’t be moved because “${d.name}” can’t be modified.`, info: 'You don’t have permission to make changes in this location.', code: 'readonly' };
        const next = { ...nodes }; const now = Date.now(); const moved: string[] = [];
        for (const id of ids) {
          const n = next[id]; if (!n) continue;
          if (n.parent === dest) { if (opts.positions?.[id]) next[id] = { ...n, pos: opts.positions[id] }; moved.push(id); continue; }
          if (isAncestor(next, id, dest)) return { ok: false, error: `You can’t move “${n.name}” into itself.`, code: 'self' };
          if (n.special && SPECIAL_UNDELETABLE.has(n.special)) return { ok: false, error: `The item “${n.name}” can’t be moved because it’s required by Fruit X Tabby.`, code: 'system' };
          if (n.locked) return { ok: false, error: `The item “${n.name}” can’t be moved because it is locked.`, code: 'locked' };
          if (n.parent && !canModifyFolder(next, n.parent) && n.parent !== 'trash') return { ok: false, error: `The item “${n.name}” can’t be moved because “${next[n.parent]?.name}” can’t be modified.`, code: 'readonly' };
          const clash = childrenOf(next, dest).find((c) => c.name.toLowerCase() === n.name.toLowerCase() && c.id !== id);
          if (clash) {
            if (!opts.replace) return { ok: false, error: `An item named “${n.name}” already exists in this location. Do you want to replace it with the one you’re moving?`, code: 'exists', ids: [clash.id] };
            if (clash.locked) return { ok: false, error: `The item “${clash.name}” can’t be replaced because it is locked.`, code: 'locked' };
            for (const k of Object.keys(next)) if (isAncestor(next, clash.id, k)) delete next[k];
          }
          next[id] = { ...n, parent: dest, pos: opts.positions?.[id], trashedFrom: undefined };
          if (n.parent && next[n.parent]) next[n.parent] = { ...next[n.parent], modified: now };
          moved.push(id);
        }
        next[dest] = { ...next[dest], modified: now };
        set({ nodes: next, version: get().version + 1 });
        return { ok: true, ids: moved };
      },
      copy(ids, dest, opts = {}) {
        const { nodes } = get(); const d = nodes[dest];
        if (!d) return { ok: false, error: 'The destination can’t be found.' };
        if (!canModifyFolder(nodes, dest)) return { ok: false, error: `The items can’t be copied because “${d.name}” can’t be modified.`, info: 'You don’t have permission to make changes in this location.', code: 'readonly' };
        const next = { ...nodes }; const now = Date.now(); const out: string[] = [];
        for (const id of ids) {
          const n = nodes[id]; if (!n) continue;
          if (n.noPermission) return { ok: false, error: `The item “${n.name}” can’t be copied because you don’t have permission to read it.`, code: 'perm' };
          if (n.kind === 'volume') return { ok: false, error: `“${n.name}” can’t be copied because it is the startup disk.`, code: 'system' };
          if (isAncestor(nodes, id, dest)) return { ok: false, error: `You can’t copy “${n.name}” into itself.`, code: 'self' };
          let name = n.name;
          const clash = childrenOf(next, dest).find((c) => c.name.toLowerCase() === n.name.toLowerCase());
          if (clash) {
            if (n.parent === dest) name = uniqueName(next, dest, n.name, 'copy');
            else if (!opts.replace) return { ok: false, error: `An item named “${n.name}” already exists in this location. Do you want to replace it with the one you’re copying?`, code: 'exists', ids: [clash.id] };
            else { for (const k of Object.keys(next)) if (isAncestor(next, clash.id, k)) delete next[k]; }
          }
          const nid = cloneTree(nodes, id, dest, next, now, name);
          if (opts.positions?.[id]) next[nid] = { ...next[nid], pos: opts.positions[id] };
          out.push(nid);
        }
        next[dest] = { ...next[dest], modified: now };
        set({ nodes: next, version: get().version + 1 });
        return { ok: true, ids: out };
      },
      trash(ids, force = false) {
        const { nodes } = get(); const next = { ...nodes }; const out: string[] = [];
        for (const id of ids) {
          const n = next[id]; if (!n) continue;
          if (n.parent === 'trash') continue;
          if (n.kind === 'volume') return { ok: false, error: `The item “${n.name}” can’t be moved to the Trash because it can’t be deleted.`, code: 'system' };
          if (n.special && SPECIAL_UNDELETABLE.has(n.special)) return { ok: false, error: `The item “${n.name}” can’t be moved to the Trash because it can’t be deleted.`, info: 'It’s required by Fruit X Tabby.', code: 'system' };
          if (n.parent && !canModifyFolder(next, n.parent)) return { ok: false, error: `The item “${n.name}” can’t be moved to the Trash because it can’t be deleted.`, info: `You don’t have permission to modify “${next[n.parent]?.name}”.`, code: 'readonly' };
          if (n.locked && !force) return { ok: false, error: `The item “${n.name}” is locked. Do you want to move it to the Trash anyway?`, code: 'locked', ids: [id] };
          next[id] = { ...n, parent: 'trash', trashedFrom: n.parent ?? 'root', name: trashStampName(next, n.name), pos: undefined, locked: false };
          if (n.parent && next[n.parent]) next[n.parent] = { ...next[n.parent], modified: Date.now() };
          out.push(id);
        }
        set({ nodes: next, version: get().version + 1 });
        return { ok: true, ids: out };
      },
      putBack(ids) {
        const { nodes } = get(); const next = { ...nodes }; const out: string[] = [];
        for (const id of ids) {
          const n = next[id]; if (!n || n.parent !== 'trash') continue;
          let dest = n.trashedFrom && next[n.trashedFrom] && !inTrash(next, n.trashedFrom) ? n.trashedFrom : 'desktop';
          if (!canModifyFolder(next, dest)) dest = 'desktop';
          next[id] = { ...n, parent: dest, trashedFrom: undefined, name: uniqueName(next, dest, n.name, 'number', id) };
          out.push(id);
        }
        set({ nodes: next, version: get().version + 1 });
        return { ok: true, ids: out };
      },
      emptyTrash() {
        const { nodes } = get(); const next: Nodes = {};
        for (const k in nodes) if (!(k !== 'trash' && inTrash(nodes, k))) next[k] = nodes[k];
        // undo history may reference trashed nodes; emptying the Trash can't be undone.
        set({ nodes: next, undo: [], redo: [], version: get().version + 1 });
      },
      duplicate(ids) {
        const { nodes } = get(); const next = { ...nodes }; const out: string[] = []; const now = Date.now();
        for (const id of ids) {
          const n = nodes[id]; if (!n || !n.parent) continue;
          if (n.kind === 'volume' || (n.special && SPECIAL_UNDELETABLE.has(n.special))) return { ok: false, error: `“${n.name}” can’t be duplicated.`, code: 'system' };
          if (!canModifyFolder(next, n.parent)) return { ok: false, error: `“${n.name}” can’t be duplicated because “${next[n.parent].name}” can’t be modified.`, code: 'readonly' };
          const pos = n.pos ? { x: n.pos.x + 16, y: n.pos.y + 16 } : undefined;
          const nid = cloneTree(nodes, id, n.parent, next, now, uniqueName(next, n.parent, n.name, 'copy'));
          if (pos) next[nid] = { ...next[nid], pos };
          out.push(nid);
        }
        set({ nodes: next, version: get().version + 1 });
        return { ok: true, ids: out };
      },
      makeAlias(ids) {
        const { nodes } = get(); const next = { ...nodes }; const out: string[] = []; const now = Date.now();
        for (const id of ids) {
          const n = nodes[id]; if (!n) continue;
          let parent = n.parent ?? 'desktop';
          if (!canModifyFolder(next, parent) || n.kind === 'volume') parent = 'desktop';
          const nid = uid('n');
          const target = n.kind === 'alias' && n.target ? n.target : id;
          next[nid] = { id: nid, name: uniqueName(next, parent, `${n.name} alias`), kind: 'alias', parent, target, created: now, modified: now, pos: n.pos && parent === n.parent ? { x: n.pos.x + 16, y: n.pos.y + 16 } : undefined };
          out.push(nid);
        }
        set({ nodes: next, version: get().version + 1 });
        return { ok: true, ids: out };
      },
      setProps(id, props) {
        const { nodes } = get(); if (!nodes[id]) return;
        set({ nodes: { ...nodes, [id]: { ...nodes[id], ...props } }, version: get().version + 1 });
      },
      setPositions(pos) {
        const { nodes } = get(); const next = { ...nodes };
        for (const id in pos) if (next[id]) next[id] = { ...next[id], pos: pos[id] };
        set({ nodes: next, version: get().version + 1 });
      },
      removeChildren(parent) {
        const { nodes } = get(); const next: Nodes = {};
        for (const k in nodes) if (k === parent || !isAncestor(nodes, parent, k)) next[k] = nodes[k];
        set({ nodes: next, version: get().version + 1 });
      },
      renameHome(username) {
        const { nodes } = get(); if (!nodes.home) return;
        set({ nodes: { ...nodes, home: { ...nodes.home, name: username } }, version: get().version + 1 });
      },
    }),
    {
      name: 'fs', storage: persistStorage, partialize: (s) => ({ nodes: s.nodes }) as any,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<FsState>;
        return { ...current, ...p, nodes: withSystemNodes(p.nodes ?? current.nodes) };
      },
    },
  ),
);

export const fsGet = () => useFS.getState().nodes;
