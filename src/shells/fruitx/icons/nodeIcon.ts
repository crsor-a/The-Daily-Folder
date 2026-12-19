import { fileTypeOf, type FsNode } from '../../../core/fs';

export function iconForNode(n: FsNode, opts: { full?: boolean } = {}): string {
  if (n.kind === 'volume') return 'fruithd';
  if (n.kind === 'app') return n.app === 'sysprefs' ? 'sysprefs' : n.app ?? 'generic';
  if (n.special === 'trash') return opts.full ? 'trash-full' : 'trash-empty';
  if (n.kind === 'folder') {
    switch (n.special) {
      case 'applications': return 'folder-applications';
      case 'documents': return 'folder-documents';
      case 'downloads': return 'folder-downloads';
      case 'desktop': return 'folder-desktop';
      case 'home': return 'folder-home';
      case 'tasks': return 'folder-tasks';
      case 'finished': return 'folder-finished';
      case 'system': return 'folder-system';
      case 'users': return 'folder-users';
    }
    return 'folder';
  }
  if (n.kind === 'alias') return 'doc-generic';
  switch (fileTypeOf(n)) {
    case 'txt': return 'doc-txt';
    case 'rtf': return 'doc-rtf';
    case 'image': return 'doc-image';
    case 'zip': return 'doc-zip';
  }
  return 'doc-generic';
}
