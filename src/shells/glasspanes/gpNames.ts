// How GlassPanes presents the shared file system: same files, Windows-era names and paths.
import { useFS, extOf, baseOf, fileTypeOf, childrenOf, gameForExt, GAME_FILE_TYPES, type FsNode, type Nodes } from '../../core/fs';
import { GP_ICON_NAMES } from './icons/GpIcon';
import { useGP } from './gpSettings';

export const VIRTUAL = { myComputer: 'mycomputer' } as const;
const SPECIAL_NAMES: Record<string, string> = {
  root: 'Local Disk (C:)', applications: 'Program Files', system: 'WINDOWS', users: 'Documents and Settings',
  documents: 'My Documents', trash: 'Recycle Bin',
};
const APP_NAMES: Record<string, string> = { sahara: 'Internet Ruminator', intext: 'Scratchpad', sysprefs: 'Command Panel' };
const KNOWN = new Set(['txt', 'rtf', 'png', 'jpg', 'jpeg', 'gif', 'bmp', 'html', 'htm', 'ico', 'zip', 'log', 'csv', 'md', 'exe', ...Object.values(GAME_FILE_TYPES).map((t) => t.ext)]);

export function gpName(n: FsNode | undefined, forceExt?: boolean): string {
  if (!n) return '';
  if (SPECIAL_NAMES[n.id]) return SPECIAL_NAMES[n.id];
  if (n.kind === 'app' && n.app && APP_NAMES[n.app]) return APP_NAMES[n.app];
  if ((n.kind === 'file' || n.kind === 'app') && !forceExt && useGP.getState().foHideExt && KNOWN.has(extOf(n.name))) return baseOf(n.name);
  return n.name;
}
export function gpKind(n: FsNode): string {
  if (n.id === 'root') return 'Local Disk';
  if (n.id === 'trash') return 'Recycle Bin';
  if (n.kind === 'folder') return 'File Folder';
  if (n.kind === 'app') return 'Application';
  if (n.kind === 'alias') return 'Shortcut';
  switch (extOf(n.name)) {
    case 'txt': case 'log': return 'Text Document';
    case 'rtf': return 'Rich Text Document';
    case 'png': return 'PNG Image'; case 'jpg': case 'jpeg': return 'JPEG Image'; case 'gif': return 'GIF Image'; case 'bmp': return 'Bitmap Image';
    case 'html': case 'htm': return 'HTML Document';
    case 'zip': return 'Compressed (zipped) Folder';
    case '': return 'File';
    case 'exe': return 'Application';
    default: { const g = gameForExt(extOf(n.name)); return g ? GAME_FILE_TYPES[g].kind : `${extOf(n.name).toUpperCase()} File`; }
  }
}
export function gpIcon(n: FsNode | undefined, nodes: Nodes = useFS.getState().nodes): string {
  if (!n) return 'doc-generic';
  if (n.kind === 'alias') return gpIcon(n.target ? nodes[n.target] : undefined, nodes);
  if (n.icon && GP_ICON_NAMES.includes(n.icon)) return n.icon;
  switch (n.id) {
    case 'root': return 'drive';
    case 'trash': return childrenOf(nodes, 'trash').length ? 'bin-full' : 'bin-empty';
    case 'applications': return 'folder-programs';
    case 'system': return 'folder-windows';
    case 'users': return 'folder-users';
    case 'home': return 'folder-user';
    case 'documents': return 'folder-docs';
    case 'downloads': return 'folder-downloads';
    case 'desktop': return 'folder-desktop';
    case 'tasks': return 'folder-tasks';
    case 'finished': return 'folder-finished';
    case 'games': return 'folder-games';
  }
  if (n.kind === 'folder' || n.kind === 'volume') return 'folder';
  if (n.kind === 'app') return n.app === 'sahara' ? 'ruminator' : n.app === 'intext' ? 'scratchpad' : n.app === 'sysprefs' ? 'cmdpanel' : n.app && GP_ICON_NAMES.includes(n.app) ? n.app : 'run';
  const game = gameForExt(extOf(n.name));
  if (game) return `doc-${game}`;
  const t = fileTypeOf(n);
  if (t === 'txt') return 'doc-txt';
  if (t === 'rtf') return 'doc-rtf';
  if (t === 'image') return 'doc-image';
  if (/html?$/.test(extOf(n.name))) return 'doc-html';
  return 'doc-generic';
}

export function gpPath(id: string, nodes: Nodes = useFS.getState().nodes): string {
  if (id === VIRTUAL.myComputer) return 'My Computer';
  if (id === 'trash') return 'Recycle Bin';
  if (id === 'root') return 'C:\\';
  const parts: string[] = [];
  let cur: string | null = id;
  while (cur && cur !== 'root') {
    const n: FsNode | undefined = nodes[cur];
    if (!n) break;
    if (cur === 'trash') return `Recycle Bin\\${parts.join('\\')}`;
    parts.unshift(SPECIAL_NAMES[n.id] ?? n.name);
    cur = n.parent;
  }
  return 'C:\\' + parts.join('\\');
}
/** Title-bar / address-bar name: full path or just the folder name (Folder Options). */
export function gpTitle(id: string): string {
  if (id === VIRTUAL.myComputer) return 'My Computer';
  const nodes = useFS.getState().nodes;
  if (useGP.getState().foFullPath && id !== 'trash' && id !== 'documents' && id !== 'desktop') return gpPath(id, nodes);
  return gpName(nodes[id]);
}

export function resolveGpPath(raw: string, from = 'root'): string | null {
  const nodes = useFS.getState().nodes;
  let p = raw.trim().replace(/\//g, '\\').replace(/^"|"$/g, '');
  if (!p) return null;
  const lower = p.toLowerCase();
  if (lower === 'my computer') return VIRTUAL.myComputer;
  if (lower === 'my documents') return 'documents';
  if (lower === 'recycle bin') return 'trash';
  if (lower === 'desktop') return 'desktop';
  p = p.replace(/%userprofile%/i, 'C:\\Documents and Settings\\' + (nodes.home?.name ?? ''));
  let cur = from;
  if (/^[a-z]:\\?/i.test(p)) { if (!/^c:/i.test(p)) return null; cur = 'root'; p = p.replace(/^c:\\?/i, ''); }
  else if (p.startsWith('\\')) { cur = 'root'; p = p.slice(1); }
  for (const seg of p.split('\\').filter(Boolean)) {
    if (seg === '.') continue;
    if (seg === '..') { cur = nodes[cur]?.parent ?? cur; continue; }
    const kids = childrenOf(nodes, cur);
    const c = kids.find((k) => k.name.toLowerCase() === seg.toLowerCase() || gpName(k).toLowerCase() === seg.toLowerCase());
    if (!c) return null;
    cur = c.kind === 'alias' && c.target && nodes[c.target] ? c.target : c.id;
  }
  return cur;
}
export const GP_ILLEGAL = /[\\/:*?"<>|]/;
export const GP_ILLEGAL_MSG = 'A file name cannot contain any of the following characters:\n\\ / : * ? " < > |';
