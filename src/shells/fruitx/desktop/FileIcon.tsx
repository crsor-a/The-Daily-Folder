import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useFS, childrenOf, fileTypeOf, nodeSize, baseOf, type FsNode } from '../../../core/fs';
import { useSettings, LABEL_COLORS } from '../../../core/settings';
import { formatSize, plural } from '../../../core/format';
import { Icon } from '../icons/Icon';
import { iconForNode } from '../icons/nodeIcon';
import { ticketBadge } from '../../../games/registry';
import { useGameState } from '../../../games/state';
import { renameItem } from '../system/fileops';
import { useUI } from '../../../ui/ui';

export function displayName(n: FsNode, showAll = useSettings.getState().showAllExtensions): string {
  if (n.kind !== 'file' && n.kind !== 'alias') return n.name;
  if (showAll) return n.name;
  return n.hideExt ? baseOf(n.name) : n.name;
}

export function NodeIcon({ node, size, preview = true }: { node: FsNode; size: number; preview?: boolean }) {
  const nodes = useFS((s) => s.nodes);
  const trashFull = useFS((s) => node.special === 'trash' && Object.values(s.nodes).some((x) => x.parent === 'trash'));
  useGameState((s) => s.records);
  const badge = node.kind === 'file' ? ticketBadge(node, nodes) : null;
  if (node.kind === 'alias') {
    const t = node.target ? nodes[node.target] : undefined;
    return <Icon name={t ? iconForNode(t) : 'doc-generic'} size={size} badge="alias" />;
  }
  if (preview && node.kind === 'file' && fileTypeOf(node) === 'image' && node.content?.startsWith('data:image') && size >= 32) {
    return (
      <span className="img-preview" style={{ width: size, height: size }}>
        <img src={node.content} alt="" style={{ maxWidth: size - 6, maxHeight: size - 6 }} />
      </span>
    );
  }
  return <Icon name={iconForNode(node, { full: trashFull })} size={size} status={badge} />;
}

export function itemInfo(n: FsNode, nodes: Record<string, FsNode>): string | null {
  if (n.kind === 'folder' || n.kind === 'volume') {
    if (n.noPermission) return null;
    const c = childrenOf(nodes, n.id).length; return plural(c, 'item');
  }
  if (n.kind === 'file') return formatSize(nodeSize(nodes, n.id));
  return null;
}

export interface FileIconProps {
  node: FsNode;
  size: number;
  textSize?: number;
  labelPos?: 'bottom' | 'right';
  selected: boolean;
  variant: 'desktop' | 'in-window';
  showInfo?: boolean;
  showPreview?: boolean;
  scope: string;
  style?: CSSProperties;
  dropKey?: string;
  dropActive?: boolean;
  onPointerDown?: (e: React.PointerEvent) => void;
  onDoubleClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onLabelClick?: (e: React.MouseEvent) => void;
  extra?: ReactNode;
}

export function FileIcon(p: FileIconProps) {
  const showAll = useSettings((s) => s.showAllExtensions);
  const nodes = useFS((s) => s.nodes);
  const renaming = useUI((s) => s.renaming && s.renaming.id === p.node.id && s.renaming.scope === p.scope);
  const label = p.node.label ? LABEL_COLORS[p.node.label] : '';
  const right = p.labelPos === 'right';
  return (
    <div className={`file-icon ${p.variant} ${p.selected ? 'selected' : ''} ${right ? 'label-right' : ''} ${p.dropActive ? 'drop-target' : ''}`}
      style={p.style} data-node={p.node.id} data-drop={p.dropKey}
      onPointerDown={p.onPointerDown} onDoubleClick={p.onDoubleClick} onContextMenu={p.onContextMenu}>
      <div className="file-icon-img" style={{ width: p.size + 8, height: p.size + 8 }}>
        <NodeIcon node={p.node} size={p.size} preview={p.showPreview !== false} />
      </div>
      <div className="file-icon-text" style={{ fontSize: p.textSize ?? 12, maxWidth: right ? 160 : Math.max(p.size + 40, 92) }}>
        {renaming ? (
          <RenameField node={p.node} scope={p.scope} fontSize={p.textSize ?? 12} />
        ) : (
          <span className="file-icon-label" style={label ? ({ '--label': label } as CSSProperties) : undefined}
            onClick={p.onLabelClick}>
            {displayName(p.node, showAll)}
          </span>
        )}
        {p.showInfo && !renaming && itemInfo(p.node, nodes) && <span className="file-icon-info">{itemInfo(p.node, nodes)}</span>}
      </div>
      {p.extra}
    </div>
  );
}

export function RenameField({ node, scope, fontSize, inline }: { node: FsNode; scope: string; fontSize: number; inline?: boolean }) {
  const showAll = useSettings.getState().showAllExtensions;
  const initial = node.kind === 'file' && !showAll && node.hideExt ? baseOf(node.name) : node.name;
  const [v, setV] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  const done = useRef(false);
  useLayoutEffect(() => {
    const t = ref.current; if (!t) return;
    t.focus();
    const dot = node.kind === 'file' ? initial.lastIndexOf('.') : -1;
    t.setSelectionRange(0, dot > 0 ? dot : initial.length);
  }, []);
  useEffect(() => { const t = ref.current; if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }, [v]);
  const finish = async (commit: boolean) => {
    if (done.current) return; done.current = true;
    useUI.getState().set({ renaming: null });
    if (!commit) return;
    let name = v.replace(/\n/g, ' ');
    if (node.kind === 'file' && !showAll && node.hideExt && !name.includes('.')) {
      const ext = node.name.slice(baseOf(node.name).length);
      name = name + ext;
    }
    await renameItem(node.id, name);
  };
  return (
    <textarea ref={ref} className={`rename-field ${inline ? 'inline' : ''}`} value={v} rows={1} spellCheck={false} style={{ fontSize }}
      onChange={(e) => setV(e.target.value)} onBlur={() => finish(true)} onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); finish(true); }
        if (e.key === 'Escape') { e.preventDefault(); finish(false); }
        if (e.key === 'Tab') { e.preventDefault(); finish(true); }
      }} />
  );
}
