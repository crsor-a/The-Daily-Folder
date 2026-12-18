import { useEffect, useMemo, useRef, useState } from 'react';
import { useFS, childrenOf, kindLabel, nodeSize, fileTypeOf, isTextNode, canModifyFolder, ancestry, type FsNode } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useSettings, LABEL_COLORS } from '../../../../core/settings';
import { formatSize } from '../../../../core/format';
import { finderDate, longDateTime } from '../../../../core/time';
import { FileIcon, NodeIcon, RenameField, displayName } from '../../desktop/FileIcon';
import { layoutIcons, cellSize, cleanUp, rectsIntersect, sortNodes, type Pt } from '../../system/iconLayout';
import { beginDrag, registerPlacer, useDropClass } from '../../system/drag';
import { toScreen } from '../../screen';
import { openItems } from './commands';
import { handleIconKeys } from '../../desktop/Desktop';
import { cmdDown } from '../../../../menus/shortcuts';
import { navigate } from './seekerApp';

export interface ViewProps {
  win: Win;
  items: FsNode[];
  sel: string[];
  setSel: (ids: string[]) => void;
  onItemMenu: (n: FsNode, e: React.MouseEvent) => void;
  onBgMenu: (e: React.MouseEvent) => void;
  searching: boolean;
}

function selectClick(e: React.PointerEvent | React.MouseEvent, id: string, sel: string[], ordered: string[]): string[] {
  if (cmdDown(e.nativeEvent as MouseEvent)) return sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
  if (e.shiftKey && sel.length) {
    const a = ordered.indexOf(sel[sel.length - 1]), b = ordered.indexOf(id);
    if (a >= 0 && b >= 0) return [...new Set([...sel, ...ordered.slice(Math.min(a, b), Math.max(a, b) + 1)])];
  }
  return sel.includes(id) ? sel : [id];
}

function startItemDrag(e: React.PointerEvent, p: ViewProps, ids: string[], size: number, origins?: Record<string, Pt>, onDropSame?: (d: { dx: number; dy: number }) => void) {
  beginDrag(e, {
    ids, source: p.win.id, sourceFolder: p.searching ? '__search' : p.win.props.folder, origins,
    icon: (id) => <NodeIcon node={useFS.getState().nodes[id]} size={size} />,
    onDropSame,
  });
}

// ---------- Icon view ----------
export function IconView(p: ViewProps) {
  const opts = useSettings((s) => s.iconView);
  const nodes = useFS((s) => s.nodes);
  const drag = useUI((s) => s.drag);
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [band, setBand] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const folder = p.win.props.folder as string;
  const free = !p.searching && folder !== 'computer';
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el); setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const o = free ? opts : { ...opts, arrange: 'name' as const };
  const pos = useMemo(() => layoutIcons(p.items, o, { w: width, h: 100000 }, nodes, false), [p.items, o, width, nodes]);
  const cell = cellSize(opts);
  const height = Math.max(0, ...Object.values(pos).map((q) => q.y + cell.h)) + 10;
  const viewKey = `view:${folder}|${p.win.id}`;
  const dropCls = useDropClass(viewKey);

  useEffect(() => registerPlacer(p.win.id, (_d, ids, at, offsets) => {
    const el = ref.current; if (!el || !free) return undefined;
    const r = el.getBoundingClientRect(); const o0 = toScreen(r.left, r.top);
    const out: Record<string, Pt> = {};
    ids.forEach((id, i) => { out[id] = { x: Math.max(0, at.x - o0.x + el.scrollLeft + (offsets[i]?.dx ?? -32) - (cell.w - opts.iconSize) / 2 + 4), y: Math.max(0, at.y - o0.y + el.scrollTop + (offsets[i]?.dy ?? -32)) }; });
    return out;
  }), [free, cell.w, opts.iconSize]);
  useEffect(() => {
    (window as any).__seekerCleanUp = { ...(window as any).__seekerCleanUp, [p.win.id]: (by?: any) => useFS.getState().setPositions(cleanUp(p.items, opts, { w: width, h: 100000 }, useFS.getState().nodes, false, by)) };
  }, [p.items, opts, width]);

  const ordered = useMemo(() => [...p.items].sort((a, b) => (pos[a.id]?.y ?? 0) - (pos[b.id]?.y ?? 0) || (pos[a.id]?.x ?? 0) - (pos[b.id]?.x ?? 0)).map((n) => n.id), [pos]);
  const originOf = (id: string): Pt | undefined => {
    const el = ref.current; const q = pos[id]; if (!el || !q) return undefined;
    const r = el.getBoundingClientRect(); const o0 = toScreen(r.left, r.top);
    return { x: o0.x + q.x - el.scrollLeft + (cell.w - opts.iconSize) / 2 - 4, y: o0.y + q.y - el.scrollTop };
  };

  const bgDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || e.target !== e.currentTarget && !(e.target as HTMLElement).classList.contains('icon-canvas')) return;
    const add = cmdDown(e.nativeEvent) || e.shiftKey; const base = add ? p.sel : [];
    if (!add) p.setSel([]);
    const el = ref.current!; const r = el.getBoundingClientRect(); const o0 = toScreen(r.left, r.top);
    const s0 = toScreen(e.clientX, e.clientY);
    const start = { x: s0.x - o0.x + el.scrollLeft, y: s0.y - o0.y + el.scrollTop };
    const mv = (ev: PointerEvent) => {
      const s1 = toScreen(ev.clientX, ev.clientY);
      const cur = { x: s1.x - o0.x + el.scrollLeft, y: s1.y - o0.y + el.scrollTop };
      setBand({ x0: start.x, y0: start.y, x1: cur.x, y1: cur.y });
      const rr = { x: Math.min(start.x, cur.x), y: Math.min(start.y, cur.y), w: Math.abs(cur.x - start.x), h: Math.abs(cur.y - start.y) };
      p.setSel([...new Set([...base, ...p.items.filter((n) => { const q = pos[n.id]; return q && rectsIntersect(rr, { x: q.x + (cell.w - opts.iconSize) / 2, y: q.y, w: opts.iconSize, h: cell.h - 12 }); }).map((n) => n.id)])]);
    };
    const up = () => { setBand(null); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };

  return (
    <div ref={ref} className={`icon-view aqua-scroll ${dropCls}`} data-drop={p.searching ? undefined : viewKey} onPointerDown={bgDown} onContextMenu={p.onBgMenu}
      onKeyDown={(e) => { if (!useUI.getState().renaming) handleIconKeys(e, p.items, pos, p.sel, p.setSel, p.win.id, p.win.id); }} tabIndex={-1}>
      <div className="icon-canvas" style={{ height, position: 'relative' }}>
        {p.items.map((n) => {
          const q = pos[n.id]; if (!q) return null;
          const isFolder = n.kind === 'folder' || n.kind === 'volume';
          const key = isFolder ? `folder:${n.id}` : undefined;
          return (
            <FileIcon key={n.id} node={n} size={opts.iconSize} textSize={opts.textSize} labelPos={opts.labelPos} variant="in-window" scope={p.win.id}
              selected={p.sel.includes(n.id)} showInfo={opts.showInfo} showPreview={opts.showPreview}
              style={{ left: q.x, top: q.y, width: opts.labelPos === 'right' ? undefined : cell.w }}
              dropKey={key} dropActive={!!key && drag?.target === key}
              onPointerDown={(e) => {
                if (e.button !== 0) return; e.stopPropagation();
                const next = selectClick(e, n.id, p.sel, ordered); p.setSel(next);
                if (!next.includes(n.id)) return;
                const origins: Record<string, Pt> = {}; next.forEach((id) => { const oo = originOf(id); if (oo) origins[id] = oo; });
                startItemDrag(e, p, next, opts.iconSize, origins, free && (opts.arrange === 'none' || opts.arrange === 'grid') ? (d) => {
                  const upd: Record<string, Pt> = {}; next.forEach((id) => { const qq = pos[id]; if (qq) upd[id] = { x: Math.max(0, qq.x + d.dx), y: Math.max(0, qq.y + d.dy) }; });
                  useFS.getState().setPositions(upd);
                } : undefined);
              }}
              onDoubleClick={(e) => openItems(p.sel.includes(n.id) ? p.sel : [n.id], (e.altKey || cmdDown(e.nativeEvent)) ? null : p.win.id)}
              onContextMenu={(e) => p.onItemMenu(n, e)}
              onLabelClick={() => labelClickRename(n.id, p)} />
          );
        })}
        {band && <div className="rubber-band local" style={{ left: Math.min(band.x0, band.x1), top: Math.min(band.y0, band.y1), width: Math.abs(band.x1 - band.x0), height: Math.abs(band.y1 - band.y0) }} />}
        {!p.items.length && !p.searching && p.win.props.folder !== 'search:new' && <div className="empty-folder" />}
      </div>
    </div>
  );
}

const lastLabelClick: { id?: string; t: number } = { t: 0 };
function labelClickRename(id: string, p: ViewProps) {
  const now = Date.now();
  if (p.sel.length === 1 && p.sel[0] === id && lastLabelClick.id === id && now - lastLabelClick.t > 500 && now - lastLabelClick.t < 3000) {
    window.setTimeout(() => {
      const w = useWM.getState().wins.find((x) => x.id === p.win.id);
      if (w && (w.props.selection as string[])[0] === id) useUI.getState().set({ renaming: { id, scope: p.win.id } });
    }, 450);
  }
  lastLabelClick.id = id; lastLabelClick.t = now;
}

// ---------- List view ----------
type ColKey = 'name' | 'modified' | 'created' | 'size' | 'kind' | 'label' | 'comments';
const COL_LABEL: Record<ColKey, string> = { name: 'Name', modified: 'Date Modified', created: 'Date Created', size: 'Size', kind: 'Kind', label: 'Label', comments: 'Comments' };
const COL_W: Record<ColKey, number> = { name: 260, modified: 170, created: 170, size: 80, kind: 150, label: 80, comments: 160 };

export function ListView(p: ViewProps) {
  const lv = useSettings((s) => s.listView);
  const labelNames = useSettings((s) => s.labelNames);
  const nodes = useFS((s) => s.nodes);
  const drag = useUI((s) => s.drag);
  const renamingState = useUI((s) => s.renaming);
  const sortKey = (p.win.props.sortKey as ColKey) ?? 'name';
  const sortDir = (p.win.props.sortDir as number) ?? 1;
  const expanded = new Set<string>(p.win.props.expanded ?? []);
  const cols = (['name', 'modified', 'created', 'size', 'kind', 'label', 'comments'] as ColKey[]).filter((c) => c === 'name' || lv.cols[c as keyof typeof lv.cols]);
  const folder = p.win.props.folder as string;
  const viewKey = `view:${folder}|${p.win.id}`;
  const dropCls = useDropClass(viewKey);

  const sorter = (list: FsNode[]) => {
    const by: any = sortKey === 'name' ? 'name' : sortKey === 'comments' ? 'name' : sortKey;
    let out = sortNodes(list, by, nodes);
    if (sortKey === 'comments') out = [...list].sort((a, b) => (a.comment ?? '').localeCompare(b.comment ?? ''));
    if (sortKey === 'size' || sortKey === 'modified' || sortKey === 'created') out = out; // already descending
    return sortDir === 1 ? out : [...out].reverse();
  };
  const rows: { n: FsNode; depth: number }[] = [];
  const walk = (list: FsNode[], depth: number) => {
    for (const n of sorter(list)) {
      rows.push({ n, depth });
      if ((n.kind === 'folder' || n.kind === 'volume') && expanded.has(n.id) && !n.noPermission) walk(childrenOf(nodes, n.id), depth + 1);
    }
  };
  walk(p.items, 0);
  const ordered = rows.map((r) => r.n.id);
  useEffect(() => { (window as any).__seekerVisible = { ...(window as any).__seekerVisible, [p.win.id]: ordered }; });

  const toggle = (id: string, alt: boolean) => {
    const next = new Set(expanded);
    const rec = (fid: string, on: boolean) => { if (on) next.add(fid); else next.delete(fid); if (alt) childrenOf(nodes, fid).filter((c) => c.kind === 'folder').forEach((c) => rec(c.id, on)); };
    rec(id, !expanded.has(id));
    useWM.getState().setProps(p.win.id, { expanded: [...next] });
  };
  const sortBy = (c: ColKey) => useWM.getState().setProps(p.win.id, sortKey === c ? { sortDir: -sortDir } : { sortKey: c, sortDir: 1 });
  const fs = lv.textSize; const icon = lv.iconSize === 'large' ? 32 : 16;
  const cell = (n: FsNode, c: ColKey) => {
    switch (c) {
      case 'modified': return finderDate(n.modified, lv.relativeDates);
      case 'created': return finderDate(n.created, lv.relativeDates);
      case 'size': return n.kind === 'folder' || n.kind === 'volume' ? (lv.calcSizes ? formatSize(nodeSize(nodes, n.id)) : '--') : formatSize(nodeSize(nodes, n.id));
      case 'kind': return kindLabel(n);
      case 'label': return n.label ? labelNames[n.label] : '';
      case 'comments': return n.comment ?? '';
    }
    return '';
  };

  return (
    <div className={`list-view aqua-scroll ${dropCls}`} data-drop={p.searching ? undefined : viewKey} tabIndex={-1} onContextMenu={p.onBgMenu}
      onPointerDown={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('list-filler')) p.setSel([]); }}
      onKeyDown={(e) => {
        if (useUI.getState().renaming) return;
        const i = ordered.indexOf(p.sel[p.sel.length - 1]);
        if (e.key === 'ArrowDown' && !cmdDown(e.nativeEvent)) { e.preventDefault(); const n = ordered[Math.min(ordered.length - 1, i + 1)]; if (n) p.setSel(e.shiftKey ? [...new Set([...p.sel, n])] : [n]); }
        else if (e.key === 'ArrowUp' && !cmdDown(e.nativeEvent)) { e.preventDefault(); const n = ordered[Math.max(0, i - 1)]; if (n) p.setSel(e.shiftKey ? [...new Set([...p.sel, n])] : [n]); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); p.sel.forEach((id) => { if (!expanded.has(id) && nodes[id]?.kind === 'folder') toggle(id, e.altKey); }); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); p.sel.forEach((id) => { if (expanded.has(id)) toggle(id, e.altKey); }); }
        else handleIconKeys(e, [], {}, p.sel, p.setSel, p.win.id, p.win.id);
      }}>
      <table className="table list-table" style={{ fontSize: fs }}>
        <thead><tr>
          {cols.map((c) => <th key={c} style={{ width: COL_W[c] }} className={sortKey === c ? 'sorted' : ''} onClick={() => sortBy(c)}>{COL_LABEL[c]}{sortKey === c && <span className="sort-tri">{sortDir === 1 ? (c === 'name' || c === 'kind' ? '▲' : '▼') : (c === 'name' || c === 'kind' ? '▼' : '▲')}</span>}</th>)}
          <th className="filler-th" />
        </tr></thead>
        <tbody>
          {rows.map(({ n, depth }) => {
            const isFolder = n.kind === 'folder' || n.kind === 'volume';
            const key = isFolder ? `folder:${n.id}` : undefined;
            const renaming = renamingState?.id === n.id && renamingState?.scope === p.win.id;
            return (
              <tr key={n.id} data-node={n.id} data-drop={key} className={`${p.sel.includes(n.id) ? 'sel' : ''} ${key && drag?.target === key ? 'drop-target' : ''}`}
                onPointerDown={(e) => {
                  if (e.button !== 0) return; e.stopPropagation();
                  const next = selectClick(e, n.id, p.sel, ordered); p.setSel(next);
                  if (next.includes(n.id)) startItemDrag(e, p, next, 32);
                }}
                onDoubleClick={() => openItems(p.sel.includes(n.id) ? p.sel : [n.id], p.win.id)}
                onContextMenu={(e) => p.onItemMenu(n, e)}>
                {cols.map((c) => c === 'name' ? (
                  <td key={c} style={{ paddingLeft: 4 + depth * 16 }}>
                    <span className="list-name">
                      <span className={`disclosure-btn ${isFolder && !n.noPermission ? '' : 'none'}`} onPointerDown={(e) => { e.stopPropagation(); if (isFolder) toggle(n.id, e.altKey); }}>
                        {isFolder && !n.noPermission && <span className={`disclosure ${expanded.has(n.id) ? 'open' : ''}`} />}
                      </span>
                      <NodeIcon node={n} size={icon} preview={icon > 16} />
                      {renaming ? <RenameField node={n} scope={p.win.id} fontSize={fs} inline /> : (
                        <span className="list-label" onClick={() => labelClickRename(n.id, p)}>{displayName(n)}</span>
                      )}
                      {n.label ? <span className="label-dot" style={{ background: LABEL_COLORS[n.label] }} /> : null}
                    </span>
                  </td>
                ) : <td key={c} className="dim-cell">{cell(n, c)}</td>)}
                <td />
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="list-filler" />
    </div>
  );
}

// ---------- Column view ----------
export function ColumnView(p: ViewProps) {
  const nodes = useFS((s) => s.nodes);
  const drag = useUI((s) => s.drag);
  const ref = useRef<HTMLDivElement>(null);
  const folder = p.win.props.folder as string;
  // columns: ancestry from Fruit HD to the current folder, plus the selected item's folder
  const base = p.searching || folder === 'computer' ? [] : ancestry(nodes, folder).filter((n) => n.id !== 'trash' || folder === 'trash');
  const selected = p.sel.length === 1 ? nodes[p.sel[0]] : undefined;
  const columns: { parent: string; items: FsNode[]; active?: string }[] = [];
  if (p.searching || folder === 'computer') columns.push({ parent: folder, items: p.items, active: selected?.id });
  else {
    base.forEach((n, i) => {
      const next = base[i + 1];
      columns.push({ parent: n.id, items: n.noPermission ? [] : sortNodes(childrenOf(nodes, n.id), 'name', nodes), active: next?.id ?? selected?.id });
    });
    if (selected && (selected.kind === 'folder' || selected.kind === 'volume') && selected.parent === folder) {
      columns.push({ parent: selected.id, items: selected.noPermission ? [] : sortNodes(childrenOf(nodes, selected.id), 'name', nodes) });
    }
  }
  useEffect(() => { const el = ref.current; if (el) el.scrollLeft = el.scrollWidth; }, [columns.length, folder]);
  const showPreview = useSettings((s) => s.iconView.showPreview);
  const preview = showPreview && selected && selected.kind !== 'folder' && selected.kind !== 'volume' ? selected : null;

  return (
    <div className="column-view aqua-scroll" ref={ref} tabIndex={-1} onContextMenu={p.onBgMenu}
      onKeyDown={(e) => {
        if (useUI.getState().renaming) return;
        const col = columns.find((c) => c.items.some((n) => n.id === p.sel[0])) ?? columns[columns.length - 1];
        if (!col) return;
        const i = col.items.findIndex((n) => n.id === p.sel[0]);
        if (e.key === 'ArrowDown') { e.preventDefault(); const n = col.items[Math.min(col.items.length - 1, i + 1)]; if (n) clickItem(n, col.parent); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); const n = col.items[Math.max(0, i - 1)]; if (n) clickItem(n, col.parent); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); const s = nodes[p.sel[0]]; if (s && (s.kind === 'folder' || s.kind === 'volume')) { const first = sortNodes(childrenOf(nodes, s.id), 'name', nodes)[0]; navigate(p.win.id, s.id); if (first) p.setSel([first.id]); } }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); const cur = nodes[folder]; if (cur?.parent) { navigate(p.win.id, cur.parent); p.setSel([folder]); window.setTimeout(() => useWM.getState().setProps(p.win.id, { selection: [cur.id] }), 0); } }
        else handleIconKeys(e, [], {}, p.sel, p.setSel, p.win.id, p.win.id);
      }}>
      {columns.map((c, ci) => (
        <ColumnPane key={c.parent + ci} c={c} p={p} drag={drag?.target ?? null} onClick={clickItem} />
      ))}
      {preview && <PreviewColumn n={preview} />}
    </div>
  );

  function clickItem(n: FsNode, parent: string) {
    if (parent !== folder && !p.searching && folder !== 'computer') {
      useWM.getState().setProps(p.win.id, { folder: parent, selection: [n.id] });
      useWM.getState().update(p.win.id, { title: nodes[parent]?.name ?? '' });
      return;
    }
    p.setSel([n.id]);
  }
}
function ColumnPane({ c, p, drag, onClick }: { c: { parent: string; items: FsNode[]; active?: string }; p: ViewProps; drag: string | null; onClick: (n: FsNode, parent: string) => void }) {
  const renamingState = useUI((s) => s.renaming);
  const key = c.parent.startsWith('search') || c.parent === 'computer' ? undefined : `view:${c.parent}|col-${p.win.id}`;
  return (
    <div className={`column-pane aqua-scroll ${key && drag === key ? 'drop-target' : ''}`} data-drop={key}>
      {c.items.map((n) => {
        const isFolder = n.kind === 'folder' || n.kind === 'volume';
        const active = c.active === n.id;
        const selected = p.sel.includes(n.id);
        const fkey = isFolder ? `folder:${n.id}` : undefined;
        const renaming = renamingState?.id === n.id && renamingState?.scope === p.win.id;
        return (
          <div key={n.id} data-drop={fkey} className={`column-row ${selected ? 'sel' : active ? 'path' : ''} ${fkey && drag === fkey ? 'drop-target' : ''}`}
            onPointerDown={(e) => {
              if (e.button !== 0) return; e.stopPropagation(); onClick(n, c.parent);
              beginDrag(e, { ids: [n.id], source: p.win.id, sourceFolder: c.parent, icon: (id) => <NodeIcon node={useFS.getState().nodes[id]} size={32} /> });
            }}
            onDoubleClick={() => openItems([n.id], isFolder ? p.win.id : null)}
            onContextMenu={(e) => p.onItemMenu(n, e)}>
            <NodeIcon node={n} size={16} preview={false} />
            {renaming ? <RenameField node={n} scope={p.win.id} fontSize={12} inline /> : <span className="column-name">{displayName(n)}</span>}
            {isFolder && <span className="column-arrow">▶</span>}
          </div>
        );
      })}
    </div>
  );
}
function PreviewColumn({ n }: { n: FsNode }) {
  const nodes = useFS((s) => s.nodes);
  const text = isTextNode(n) && fileTypeOf(n) === 'txt' ? (n.content ?? '').slice(0, 600) : null;
  return (
    <div className="column-preview">
      <div className="column-preview-img">
        {text != null ? <div className="text-thumb">{text || ' '}</div> : <NodeIcon node={n} size={128} />}
      </div>
      <table className="column-preview-info">
        <tbody>
          <tr><td>Name</td><td><b>{displayName(n)}</b></td></tr>
          <tr><td>Kind</td><td>{kindLabel(n)}</td></tr>
          <tr><td>Size</td><td>{formatSize(nodeSize(nodes, n.id))}</td></tr>
          <tr><td>Created</td><td>{longDateTime(n.created)}</td></tr>
          <tr><td>Modified</td><td>{longDateTime(n.modified)}</td></tr>
        </tbody>
      </table>
      <button className="btn small" onClick={() => import('./getInfo').then((m) => m.openGetInfo(n.id))}>More Info…</button>
    </div>
  );
}
void canModifyFolder;
