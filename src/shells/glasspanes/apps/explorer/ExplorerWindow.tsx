import { useEffect, useMemo, useRef, useState } from 'react';
import { useFS, childrenOf, nodeSize, isVisibleNode, isAncestor, isTextNode, diskUsed, diskAvailable, DISK_TOTAL, canModifyFolder, fileTypeOf, inTrash, type FsNode } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useGP, type GpView } from '../../gpSettings';
import { useGpUI } from '../../gpUI';
import { GpIcon } from '../../icons/GpIcon';
import { ticketBadge } from '../../../../games/registry';
import { gpName, gpIcon, gpKind, gpPath, gpTitle, resolveGpPath, VIRTUAL } from '../../gpNames';
import { formatSize, plural } from '../../../../core/format';
import { finderDate } from '../../../../core/time';
import { navigate, goBack, goForward, goUp, setView, listing, explorerTitle } from './explorerApp';
import { gpOpenNode, gpInfo } from '../../system/gpActions';
import { gpBeginDrag } from '../../system/gpDrag';
import { itemMenu, newMenu, arrangeMenu, openProps, startRename } from '../../system/gpCommands';
import * as ops from '../../system/gpFileOps';
import { GpRename } from '../../desktop/GpDesktop';
import { toScreen, rectOf } from '../../../fruitx/screen';
import type { MenuItem } from '../../../../menus/types';

const sortBy = (list: FsNode[], key: string, dir: number, nodes: Record<string, FsNode>) => {
  const folderFirst = (a: FsNode, b: FsNode) => Number(b.kind === 'folder' || b.kind === 'volume') - Number(a.kind === 'folder' || a.kind === 'volume');
  const cmp = (a: FsNode, b: FsNode) => key === 'size' ? nodeSize(nodes, a.id) - nodeSize(nodes, b.id) : key === 'type' ? gpKind(a).localeCompare(gpKind(b)) : key === 'modified' ? a.modified - b.modified : gpName(a).localeCompare(gpName(b), undefined, { numeric: true, sensitivity: 'base' });
  return [...list].sort((a, b) => folderFirst(a, b) || cmp(a, b) * dir);
};

export function ExplorerWindow({ win }: { win: Win }) {
  const nodes = useFS((s) => s.nodes);
  const g = useGP();
  const cut = useGpUI((s) => s.cut);
  const renaming = useGpUI((s) => s.renaming);
  const drag = useUI((s) => s.drag);
  const folder = win.props.folder as string;
  const view = win.props.view as GpView;
  const search = win.props.search as null | { name: string; text: string; scope: string; results: string[] | null };
  const inSearch = !!search?.results;
  const sel = (win.props.sel as string[]).filter((id) => nodes[id] || id === 'mycomputer');
  const setSel = (ids: string[]) => useWM.getState().setProps(win.id, { sel: ids });
  const winPanelsOpen = win.props.pane;
  const [revealSystem, setRevealSystem] = useState(false);

  useEffect(() => { if (folder !== VIRTUAL.myComputer && !nodes[folder]) navigate(win.id, 'root', false); }, [nodes, folder]);
  useEffect(() => { const t = inSearch ? 'Search Results' : explorerTitle(folder); if (win.title !== t) useWM.getState().update(win.id, { title: t }); }, [folder, inSearch, nodes, g.foHideExt]);

  const items = useMemo(() => {
    const list = inSearch ? search!.results!.map((id) => nodes[id]).filter(Boolean) : listing(folder, nodes);
    return sortBy(list, win.props.sortKey ?? 'name', win.props.sortDir ?? 1, nodes);
  }, [nodes, folder, inSearch, search?.results, win.props.sortKey, win.props.sortDir, g.foShowHidden]);
  const blockedSystem = folder === 'system' && !revealSystem;
  const writable = !inSearch && folder !== VIRTUAL.myComputer && folder !== 'trash' && canModifyFolder(nodes, folder);
  const selBytes = sel.reduce((a, id) => a + (nodes[id] ? nodeSize(nodes, id) : 0), 0);

  const openItem = (n: FsNode) => {
    if (n.id === 'system' || (n.noPermission && n.kind === 'folder')) { navigate(win.id, n.id); return; }
    if (n.kind === 'folder' || n.kind === 'volume') { if (g.foSameWindow) navigate(win.id, n.id); else gpOpenNode(n.id, { newWindow: true }); return; }
    if (n.kind === 'alias' && n.target && (nodes[n.target]?.kind === 'folder' || nodes[n.target]?.kind === 'volume') && g.foSameWindow) { navigate(win.id, n.target); return; }
    if (n.parent === 'trash') { openProps(n.id); return; }
    gpOpenNode(n.id, { fromWin: win.id });
  };
  const ctxFor = (ids: string[]) => ({ folder: inSearch ? (nodes[ids[0]]?.parent ?? folder) : folder, ids, scope: win.id, winId: win.id, select: setSel });
  const itemContext = (n: FsNode) => (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const ids = sel.includes(n.id) ? sel : [n.id]; setSel(ids);
    const p = toScreen(e.clientX, e.clientY);
    useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items: n.id === 'root' ? [
      { label: '&Open', action: () => navigate(win.id, 'root') }, { label: '&Explore', action: () => useWM.getState().setProps(win.id, { pane: 'folders' }) }, { label: 'S&earch...', action: () => import('./explorerApp').then((m) => m.openSearch('root')) },
      { separator: true }, { label: 'Create &Shortcut', action: () => void ops.gpMakeShortcuts(['root'], 'desktop') }, { separator: true }, { label: 'P&roperties', action: () => openProps('root') },
    ] : itemMenu(ctxFor(ids)) } });
  };
  const bgContext = (e: React.MouseEvent) => {
    e.preventDefault(); const p = toScreen(e.clientX, e.clientY); setSel([]);
    const viewsSub: MenuItem[] = (['thumbnails', 'tiles', 'icons', 'list', 'details'] as GpView[]).map((v) => ({ label: { thumbnails: 'T&humbnails', tiles: 'Tile&s', icons: 'Ico&ns', list: '&List', details: '&Details' }[v], checked: () => (win.props.view === v ? 'diamond' : false) as any, action: () => setView(win.id, v) }));
    const items: MenuItem[] = [
      { label: '&View', submenu: () => viewsSub },
      { label: 'Arrange &Icons By', submenu: () => arrangeMenu(() => win.props.sortKey, (k) => useWM.getState().setProps(win.id, { sortKey: k, sortDir: 1 })) },
      { label: 'R&efresh', action: () => useFS.setState({ version: useFS.getState().version + 1 }) },
      { separator: true },
      { label: '&Paste', action: () => void ops.gpPaste(folder), enabled: () => writable && ops.gpCanPaste() },
      { label: 'Paste &Shortcut', action: () => void ops.gpPaste(folder, true), enabled: () => writable && ops.gpCanPaste() },
      { label: '&Undo', shortcut: 'Ctrl+Z', action: ops.gpUndo, enabled: ops.gpCanUndo },
      ...(writable ? [{ separator: true } as MenuItem, { label: 'Ne&w', submenu: () => newMenu(folder, win.id, setSel) } as MenuItem] : []),
      ...(folder === 'trash' ? [{ separator: true } as MenuItem, { label: 'Empty Recycle &Bin', action: () => void ops.gpEmptyBin(), enabled: () => childrenOf(useFS.getState().nodes, 'trash').length > 0 } as MenuItem] : []),
      { separator: true },
      { label: 'P&roperties', action: () => (folder === VIRTUAL.myComputer ? import('../cmdpanel/pages').then((m) => m.openSystemProps()) : openProps(folder)) },
    ];
    useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items } });
  };
  const onItemDown = (n: FsNode, ordered: string[]) => (e: React.PointerEvent) => {
    e.stopPropagation();
    let next = sel;
    if (e.ctrlKey) next = sel.includes(n.id) ? sel.filter((x) => x !== n.id) : [...sel, n.id];
    else if (e.shiftKey && sel.length) { const a = ordered.indexOf(sel[0]), b = ordered.indexOf(n.id); next = ordered.slice(Math.min(a, b), Math.max(a, b) + 1); }
    else if (!sel.includes(n.id)) next = [n.id];
    setSel(next);
    if (g.foSingleClick && e.button === 0 && !e.ctrlKey && !e.shiftKey) { window.setTimeout(() => openItem(n), 0); return; }
    if (!next.includes(n.id) || folder === VIRTUAL.myComputer) return;
    gpBeginDrag(e, { ids: next, source: win.id, sourceFolder: inSearch ? '__search' : folder, icon: (id) => <GpIcon name={gpIcon(useFS.getState().nodes[id])} size={32} /> });
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (renaming || (e.target as HTMLElement).closest('input, textarea')) return;
    const ordered = items.map((n) => n.id); const i = ordered.indexOf(sel[sel.length - 1]);
    if (e.key === 'Enter' && sel.length) { e.preventDefault(); sel.forEach((id) => nodes[id] && openItem(nodes[id])); }
    else if (e.key === 'Backspace') { e.preventDefault(); goUp(win.id); }
    else if (e.key === 'Delete' && sel.length) { e.preventDefault(); void ops.gpDelete(sel, e.shiftKey); }
    else if (e.key === 'F2' && sel.length === 1) { e.preventDefault(); startRename(sel[0], win.id); }
    else if (e.altKey && e.key === 'Enter' && sel.length) { e.preventDefault(); openProps(sel[0]); }
    else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); goBack(win.id); }
    else if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); goForward(win.id); }
    else if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault(); const step = view === 'details' || view === 'list' ? 1 : (e.key === 'ArrowDown' || e.key === 'ArrowUp') ? 4 : 1;
      const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? step : -step;
      const n = ordered[Math.max(0, Math.min(ordered.length - 1, (i < 0 ? 0 : i + d)))]; if (n) setSel([n]);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey) {
      const n = items.find((x) => gpName(x).toLowerCase().startsWith(e.key.toLowerCase()) && x.id !== sel[0]) ?? items.find((x) => gpName(x).toLowerCase().startsWith(e.key.toLowerCase()));
      if (n) setSel([n.id]);
    }
  };
  const dropKey = !inSearch && folder !== VIRTUAL.myComputer ? `view:${folder}|${win.id}` : undefined;
  const status = sel.length ? `${plural(sel.length, 'object')} selected` : inSearch ? `${plural(items.length, 'file')} found` : folder === VIRTUAL.myComputer ? `${plural(items.length, 'object')}` : `${plural(items.length, 'object')}${folder === 'root' ? ` (Disk free space: ${formatSize(diskAvailable(nodes))})` : ''}`;
  return (
    <div className="gp-explorer">
      <div className={`gp-ex-bars ${g.exLockToolbars ? 'locked' : 'unlocked'}`}>
        {g.exShowStandard && <Toolbar win={win} />}
        {g.exShowAddress && <AddressBar win={win} />}
      </div>
      <div className="gp-ex-main">
        {winPanelsOpen === 'search' ? <SearchPane win={win} /> : winPanelsOpen === 'folders' ? <FoldersTree win={win} /> : g.foShowTasks ? <TaskPane win={win} items={items} /> : null}
        <div className={`gp-ex-view gp-scroll view-${view} ${dropKey && drag?.target === dropKey ? 'drop' : ''}`} data-drop={dropKey} tabIndex={-1} data-autofocus
          onPointerDown={(e) => { if (e.target === e.currentTarget) setSel([]); }} onContextMenu={bgContext} onKeyDown={onKey}>
          {blockedSystem ? (
            <div className="gp-hidden-files"><GpIcon name="warning" size={32} /><div><b>These files are hidden.</b><p>This folder contains files that keep your system working properly. You should not modify its contents.</p><a className="gp-link" onClick={() => { setRevealSystem(true); void gpInfo('C:\\WINDOWS', 'C:\\WINDOWS is not accessible.\n\nAccess is denied.', 'error'); }}>Show the contents of this folder</a></div></div>
          ) : folder === VIRTUAL.myComputer && view === 'tiles' ? (
            <MyComputerTiles sel={sel} onDown={(n) => onItemDown(n, items.map((x) => x.id))} onOpen={openItem} onMenu={itemContext} />
          ) : view === 'details' ? (
            <DetailsView win={win} items={items} folder={folder} sel={sel} cut={cut} renaming={renaming} onDown={onItemDown} onOpen={openItem} onMenu={itemContext} inSearch={inSearch} drag={drag?.target ?? null} />
          ) : (
            <div className="gp-ex-grid">
              {items.map((n) => {
                const isFolder = n.kind === 'folder' || n.kind === 'volume';
                const k = isFolder ? `folder:${n.id}` : undefined;
                return (
                  <div key={n.id} className={`gp-ex-item ${sel.includes(n.id) ? 'sel' : ''} ${cut.includes(n.id) ? 'cut' : ''} ${k && drag?.target === k ? 'drop' : ''}`} data-drop={k}
                    onPointerDown={onItemDown(n, items.map((x) => x.id))} onDoubleClick={() => openItem(n)} onContextMenu={itemContext(n)}
                    onMouseEnter={(e) => { if (g.foTips && n.kind === 'file') { const p = toScreen(e.clientX, e.clientY); useGpUI.getState().set({ tooltip: { x: p.x + 12, y: p.y + 16, text: `Type: ${gpKind(n)}\nSize: ${formatSize(nodeSize(nodes, n.id))}` } }); } }}
                    onMouseLeave={() => useGpUI.getState().set({ tooltip: null })}>
                    <span className="gp-ex-img">{view === 'thumbnails' ? <Thumb n={n} /> : <GpIcon name={gpIcon(n, nodes)} size={view === 'list' ? 16 : view === 'icons' ? 32 : 48} badge={n.kind === 'alias' ? 'shortcut' : undefined} status={ticketBadge(n, nodes)} />}</span>
                    <span className="gp-ex-text">
                      {renaming?.id === n.id && renaming.scope === win.id ? <GpRename id={n.id} scope={win.id} /> : <span className="gp-ex-name">{gpName(n)}</span>}
                      {view === 'tiles' && <span className="gp-ex-sub">{gpKind(n)}</span>}
                      {view === 'tiles' && n.kind === 'file' && <span className="gp-ex-sub">{formatSize(nodeSize(nodes, n.id))}</span>}
                    </span>
                  </div>
                );
              })}
              {!items.length && <div className="gp-ex-empty">{inSearch ? 'Search is complete. There are no results to display.' : ''}</div>}
            </div>
          )}
        </div>
      </div>
      {g.exShowStatus && (
        <div className="gp-statusbar">
          <div>{status}</div>
          <div style={{ width: 90 }}>{sel.length ? formatSize(selBytes) : folder !== VIRTUAL.myComputer && !inSearch ? formatSize(nodeSize(nodes, folder)) : ''}</div>
          <div style={{ width: 120, display: 'flex', alignItems: 'center', gap: 4 }}><GpIcon name="mycomputer" size={14} />My Computer</div>
          <div className="gp-grip" />
        </div>
      )}
    </div>
  );
}

function Thumb({ n }: { n: FsNode }) {
  const nodes = useFS.getState().nodes;
  if (n.kind === 'file' && fileTypeOf(n) === 'image' && n.content?.startsWith('data:image')) return <span className="gp-thumb"><img src={n.content} alt="" /></span>;
  if (n.kind === 'file' && isTextNode(n)) return <span className="gp-thumb text">{(n.content ?? '').slice(0, 220)}</span>;
  if (n.kind === 'folder') { const kids = childrenOf(nodes, n.id).filter((k) => fileTypeOf(k) === 'image').slice(0, 4); return <span className="gp-thumb"><GpIcon name="folder" size={72} />{kids.length > 0 && <span className="gp-thumb-mini">{kids.map((k) => <img key={k.id} src={k.content} alt="" />)}</span>}</span>; }
  return <span className="gp-thumb"><GpIcon name={gpIcon(n, nodes)} size={48} status={ticketBadge(n, nodes)} /></span>;
}

function MyComputerTiles({ sel, onDown, onOpen, onMenu }: { sel: string[]; onDown: (n: FsNode) => (e: React.PointerEvent) => void; onOpen: (n: FsNode) => void; onMenu: (n: FsNode) => (e: React.MouseEvent) => void }) {
  const nodes = useFS((s) => s.nodes);
  const used = diskUsed(nodes);
  const sect = (title: string, list: FsNode[]) => (
    <div className="gp-mc-section"><div className="gp-mc-head">{title}</div>
      <div className="gp-ex-grid">{list.map((n) => (
        <div key={n.id} className={`gp-ex-item ${sel.includes(n.id) ? 'sel' : ''}`} onPointerDown={onDown(n)} onDoubleClick={() => onOpen(n)} onContextMenu={onMenu(n)} data-drop={`folder:${n.id}`}>
          <span className="gp-ex-img"><GpIcon name={gpIcon(n, nodes)} size={48} /></span>
          <span className="gp-ex-text"><span className="gp-ex-name">{gpName(n)}</span>
            {n.id === 'root' ? <><span className="gp-capbar"><span style={{ width: `${(used / DISK_TOTAL) * 100}%` }} /></span><span className="gp-ex-sub">{formatSize(DISK_TOTAL - used)} free of {formatSize(DISK_TOTAL)}</span></> : <span className="gp-ex-sub">File Folder</span>}
          </span>
        </div>
      ))}</div>
    </div>
  );
  return <div>{sect('Files Stored on This Computer', [nodes.documents])}{sect('Hard Disk Drives', [nodes.root])}</div>;
}

function DetailsView({ win, items, folder, sel, cut, renaming, onDown, onOpen, onMenu, inSearch, drag }: { win: Win; items: FsNode[]; folder: string; sel: string[]; cut: string[]; renaming: { id: string; scope: string } | null; onDown: (n: FsNode, o: string[]) => (e: React.PointerEvent) => void; onOpen: (n: FsNode) => void; onMenu: (n: FsNode) => (e: React.MouseEvent) => void; inSearch: boolean; drag: string | null }) {
  const nodes = useFS((s) => s.nodes);
  const bin = folder === 'trash';
  const cols: [string, string, number][] = bin ? [['name', 'Name', 200], ['orig', 'Original Location', 180], ['modified', 'Date Deleted', 140], ['size', 'Size', 70], ['type', 'Type', 120]]
    : inSearch ? [['name', 'Name', 200], ['infolder', 'In Folder', 200], ['size', 'Size', 70], ['type', 'Type', 120], ['modified', 'Date Modified', 140]]
    : [['name', 'Name', 220], ['size', 'Size', 80], ['type', 'Type', 140], ['modified', 'Date Modified', 150]];
  const sortKey = win.props.sortKey ?? 'name'; const dir = win.props.sortDir ?? 1;
  const ordered = items.map((n) => n.id);
  return (
    <table className="gp-details">
      <thead><tr>{cols.map(([k, l, w]) => <th key={k} style={{ width: w }} className={sortKey === k ? 'sorted' : ''} onClick={() => useWM.getState().setProps(win.id, sortKey === k ? { sortDir: -dir } : { sortKey: k, sortDir: 1 })}>{l}{sortKey === k && <span className="gp-sort">{dir > 0 ? '▲' : '▼'}</span>}</th>)}<th /></tr></thead>
      <tbody>{items.map((n) => {
        const k = n.kind === 'folder' ? `folder:${n.id}` : undefined;
        return (
          <tr key={n.id} className={`${sel.includes(n.id) ? 'sel' : ''} ${cut.includes(n.id) ? 'cut' : ''} ${k && drag === k ? 'drop' : ''}`} data-drop={k} onPointerDown={onDown(n, ordered)} onDoubleClick={() => onOpen(n)} onContextMenu={onMenu(n)}>
            {cols.map(([c]) => <td key={c}>{c === 'name' ? <span className="gp-dname"><GpIcon name={gpIcon(n, nodes)} size={16} badge={n.kind === 'alias' ? 'shortcut' : undefined} status={ticketBadge(n, nodes)} />{renaming?.id === n.id && renaming.scope === win.id ? <GpRename id={n.id} scope={win.id} /> : gpName(n)}</span>
              : c === 'size' ? (n.kind === 'file' ? formatSize(nodeSize(nodes, n.id)) : '') : c === 'type' ? gpKind(n) : c === 'modified' ? finderDate(n.modified, false)
              : c === 'orig' ? gpPath(n.trashedFrom ?? 'desktop', nodes) : c === 'infolder' ? gpPath(n.parent ?? 'root', nodes) : ''}</td>)}
            <td />
          </tr>
        );
      })}</tbody>
    </table>
  );
}

function Toolbar({ win }: { win: Win }) {
  const menuFor = (list: string[], go: (i: number) => void) => (e: React.MouseEvent) => {
    const r = rectOf(e.currentTarget);
    useUI.getState().set({ contextMenu: { x: r.x, y: r.y + r.h, items: list.map((f, i) => ({ label: explorerTitle(f), action: () => go(i) })) } });
  };
  const back = win.props.back as string[]; const fwd = win.props.forward as string[];
  return (
    <div className="gp-toolbar">
      <button className="gp-tbtn big" disabled={!back.length} onClick={() => goBack(win.id)}><GpIcon name="back" size={24} />Back</button>
      <button className="gp-tbtn drop" disabled={!back.length} onClick={menuFor([...back].reverse(), (i) => { for (let k = 0; k <= i; k++) goBack(win.id); })}>▾</button>
      <button className="gp-tbtn" disabled={!fwd.length} onClick={() => goForward(win.id)}><GpIcon name="forward" size={24} /></button>
      <button className="gp-tbtn drop" disabled={!fwd.length} onClick={menuFor(fwd, (i) => { for (let k = 0; k <= i; k++) goForward(win.id); })}>▾</button>
      <button className="gp-tbtn" disabled={win.props.folder === VIRTUAL.myComputer} onClick={() => goUp(win.id)} title="Up"><GpIcon name="up" size={24} /></button>
      <span className="gp-tsep" />
      <button className={`gp-tbtn big ${win.props.pane === 'search' ? 'on' : ''}`} onClick={() => useWM.getState().setProps(win.id, win.props.pane === 'search' ? { pane: 'tasks', search: null } : { pane: 'search', search: { name: '', text: '', scope: win.props.folder === VIRTUAL.myComputer ? 'root' : win.props.folder, results: null } })}><GpIcon name="search" size={24} />Search</button>
      <button className={`gp-tbtn big ${win.props.pane === 'folders' ? 'on' : ''}`} onClick={() => useWM.getState().setProps(win.id, { pane: win.props.pane === 'folders' ? 'tasks' : 'folders' })}><GpIcon name="folders" size={24} />Folders</button>
      <span className="gp-tsep" />
      <button className="gp-tbtn" title="Views" onClick={(e) => {
        const r = rectOf(e.currentTarget);
        useUI.getState().set({ contextMenu: { x: r.x, y: r.y + r.h, items: (['thumbnails', 'tiles', 'icons', 'list', 'details'] as GpView[]).map((v) => ({ label: { thumbnails: 'T&humbnails', tiles: 'Tile&s', icons: 'Ico&ns', list: '&List', details: '&Details' }[v], checked: () => (win.props.view === v ? 'diamond' : false) as any, action: () => setView(win.id, v) })) } });
      }}><GpIcon name="views" size={24} />▾</button>
    </div>
  );
}

function AddressBar({ win }: { win: Win }) {
  const g = useGP();
  const nodes = useFS((s) => s.nodes);
  const folder = win.props.folder as string;
  const shown = folder === VIRTUAL.myComputer ? 'My Computer' : g.foFullPath ? gpPath(folder, nodes) : gpName(nodes[folder]);
  const [v, setV] = useState(shown);
  useEffect(() => setV(shown), [shown]);
  const go = () => {
    const id = resolveGpPath(v);
    if (id) { const n = nodes[id]; if (!n || n.kind === 'folder' || n.kind === 'volume' || id === VIRTUAL.myComputer) navigate(win.id, id); else gpOpenNode(id); return; }
    if (/^(https?:\/\/|www\.)|\.(org|com|net)(\/|$)/i.test(v)) { import('../ruminator/ruminatorApp').then((m) => m.openRuminator(v)); return; }
    void gpInfo(shown, `GlassPanes cannot find '${v}'. Check the spelling and try again.`, 'error');
  };
  return (
    <div className="gp-addressbar">
      <span className="gp-addr-label">Address</span>
      <div className="gp-addr-field"><GpIcon name={folder === VIRTUAL.myComputer ? 'mycomputer' : gpIcon(nodes[folder])} size={16} />
        <input value={v} onChange={(e) => setV(e.target.value)} onFocus={(e) => e.target.select()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') setV(shown); }} />
        <select className="gp-addr-drop" value="" onChange={(e) => navigate(win.id, e.target.value)}>
          <option value="" disabled />
          <option value="desktop">Desktop</option><option value="documents">My Documents</option><option value={VIRTUAL.myComputer}>My Computer</option><option value="root">Local Disk (C:)</option><option value="trash">Recycle Bin</option>
        </select>
      </div>
      <button className="gp-go-btn" onClick={go}><span className="gp-go-arrow">➜</span> Go</button>
    </div>
  );
}

function TaskPane({ win, items }: { win: Win; items: FsNode[] }) {
  const nodes = useFS((s) => s.nodes);
  const [open, setOpen] = useState<Record<string, boolean>>({ tasks: true, places: true, details: true, system: true });
  const folder = win.props.folder as string;
  const sel = (win.props.sel as string[]).filter((id) => nodes[id]);
  const n = nodes[sel[0]];
  const writable = folder !== VIRTUAL.myComputer && folder !== 'trash' && canModifyFolder(nodes, folder);
  const box = (k: string, title: string, body: React.ReactNode) => (
    <div className="gp-tp-box"><div className="gp-tp-head" onClick={() => setOpen({ ...open, [k]: !open[k] })}><span>{title}</span><span className={`gp-tp-chev ${open[k] ? '' : 'closed'}`}>︽</span></div>{open[k] && <div className="gp-tp-body">{body}</div>}</div>
  );
  const link = (icon: string, label: string, act: () => void) => <a className="gp-tp-link gp-link" onClick={act}><GpIcon name={icon} size={16} />{label}</a>;
  const label = (id: string) => (id === VIRTUAL.myComputer ? 'My Computer' : gpName(nodes[id]));
  const placeIds = folder === VIRTUAL.myComputer ? ['desktop', 'documents'] : folder === 'root' ? [VIRTUAL.myComputer, 'documents'] : folder === 'documents' ? ['desktop', VIRTUAL.myComputer]
    : folder === 'trash' ? ['desktop', 'documents', VIRTUAL.myComputer] : folder === 'desktop' ? [VIRTUAL.myComputer, 'documents', 'trash'] : [nodes[folder]?.parent ?? VIRTUAL.myComputer, 'documents', VIRTUAL.myComputer];
  const others: [string, string][] = [...new Set(placeIds)].filter((id) => id !== folder && (id === VIRTUAL.myComputer || nodes[id])).map((id) => [id, label(id)]);
  const kind = n?.kind === 'folder' ? 'folder' : 'file';
  return (
    <div className="gp-taskpane gp-scroll">
      {folder === VIRTUAL.myComputer && box('system', 'System Tasks', <>{link('system', 'View system information', () => import('../cmdpanel/pages').then((m) => m.openSystemProps()))}{link('cmdpanel', 'Change a setting', () => import('../../system/gpActions').then((m) => m.gpLaunch('cmdpanel')))}</>)}
      {folder === 'trash' ? box('tasks', 'Recycle Bin Tasks', <>
        {link('bin-empty', 'Empty the Recycle Bin', () => void ops.gpEmptyBin())}
        {sel.length ? link('back', sel.length > 1 ? 'Restore the selected items' : 'Restore this item', () => ops.gpRestore(sel)) : items.length ? link('back', 'Restore all items', () => ops.gpRestore(items.map((i) => i.id))) : null}
      </>) : folder !== VIRTUAL.myComputer && box('tasks', 'File and Folder Tasks', sel.length === 1 && n ? <>
        {link('doc-generic', `Rename this ${kind}`, () => startRename(n.id, win.id))}
        {link('folder', `Move this ${kind}`, () => import('./explorerDialogs').then((m) => m.browseForFolder('Move Items', (d) => void ops.gpTransfer([n.id], d, false))))}
        {link('folder', `Copy this ${kind}`, () => import('./explorerDialogs').then((m) => m.browseForFolder('Copy Items', (d) => void ops.gpTransfer([n.id], d, true))))}
        {link('bin-empty', `Delete this ${kind}`, () => void ops.gpDelete([n.id]))}
      </> : sel.length > 1 ? <>
        {link('folder', 'Move the selected items', () => import('./explorerDialogs').then((m) => m.browseForFolder('Move Items', (d) => void ops.gpTransfer(sel, d, false))))}
        {link('folder', 'Copy the selected items', () => import('./explorerDialogs').then((m) => m.browseForFolder('Copy Items', (d) => void ops.gpTransfer(sel, d, true))))}
        {link('bin-empty', 'Delete the selected items', () => void ops.gpDelete(sel))}
      </> : writable ? link('folder', 'Make a new folder', async () => { const id = await ops.gpNewFolder(folder); if (id) { useWM.getState().setProps(win.id, { sel: [id] }); startRename(id, win.id); } }) : <span className="gp-tp-note">This folder is read-only.</span>)}
      {box('places', 'Other Places', <>{others.map(([id, l]) => <a key={id} className="gp-tp-link gp-link" onClick={() => navigate(win.id, id)}><GpIcon name={id === VIRTUAL.myComputer ? 'mycomputer' : gpIcon(nodes[id])} size={16} />{l}</a>)}</>)}
      {box('details', 'Details', n ? <div className="gp-tp-details"><b>{gpName(n)}</b><div>{gpKind(n)}</div>{n.kind === 'file' && <div>Size: {formatSize(nodeSize(nodes, n.id))}</div>}<div>Date Modified: {finderDate(n.modified, false)}</div>{n.comment && <div>Comments: {n.comment}</div>}</div>
        : <div className="gp-tp-details"><b>{folder === VIRTUAL.myComputer ? 'My Computer' : gpName(nodes[folder])}</b><div>{folder === VIRTUAL.myComputer ? 'System Folder' : folder === 'root' ? `Local Disk · Free Space: ${formatSize(diskAvailable(nodes))}` : 'File Folder'}</div></div>)}
    </div>
  );
}

function FoldersTree({ win }: { win: Win }) {
  const nodes = useFS((s) => s.nodes);
  const [open, setOpen] = useState<Record<string, boolean>>({ desktop: true, [VIRTUAL.myComputer]: true, root: true });
  const folder = win.props.folder as string;
  const drag = useUI((s) => s.drag);
  const row = (id: string, label: string, icon: string, depth: number, kids: string[] | null) => {
    const has = (kids?.length ?? 0) > 0; const isOpen = open[id];
    const k = id !== VIRTUAL.myComputer ? (id === 'trash' ? 'trash' : `folder:${id}`) : undefined;
    return (
      <div key={id + depth}>
        <div className={`gp-tree-row ${folder === id ? 'sel' : ''} ${k && drag?.target === k ? 'drop' : ''}`} style={{ paddingLeft: 4 + depth * 16 }} data-drop={k} onClick={() => navigate(win.id, id)}>
          <span className="gp-tree-pm" onClick={(e) => { e.stopPropagation(); if (has) setOpen({ ...open, [id]: !isOpen }); }}>{has ? (isOpen ? '−' : '+') : ''}</span>
          <GpIcon name={icon} size={16} /><span>{label}</span>
        </div>
        {isOpen && id !== 'desktop' && id !== VIRTUAL.myComputer && kids?.map((c) => { const n = nodes[c]; return n ? row(c, gpName(n), gpIcon(n, nodes), depth + 1, folderKids(c)) : null; })}
      </div>
    );
  };
  const folderKids = (id: string) => childrenOf(nodes, id).filter((n) => (n.kind === 'folder' || n.kind === 'volume') && (useGP.getState().foShowHidden || !n.hidden)).sort((a, b) => gpName(a).localeCompare(gpName(b))).map((n) => n.id);
  return (
    <div className="gp-folders gp-scroll">
      <div className="gp-folders-head">Folders <button onClick={() => useWM.getState().setProps(win.id, { pane: 'tasks' })}>×</button></div>
      {row('desktop', 'Desktop', 'folder-desktop', 0, ['documents'])}
      {open.desktop && <>
        {row('documents', 'My Documents', 'folder-docs', 1, folderKids('documents'))}
        {row(VIRTUAL.myComputer, 'My Computer', 'mycomputer', 1, ['root'])}
        {open[VIRTUAL.myComputer] && row('root', 'Local Disk (C:)', 'drive', 2, folderKids('root'))}
        {row('trash', 'Recycle Bin', gpIcon(nodes.trash, nodes), 1, [])}
      </>}
    </div>
  );
}

function SearchPane({ win }: { win: Win }) {
  const s = win.props.search ?? { name: '', text: '', scope: 'root', results: null };
  const [name, setName] = useState<string>(s.name); const [text, setText] = useState<string>(s.text); const [scope, setScope] = useState<string>(s.scope);
  const nodes = useFS((st) => st.nodes);
  const run = () => {
    const nl = name.trim().toLowerCase(); const tl = text.trim().toLowerCase();
    const res = Object.values(nodes).filter((n) => n.parent && n.kind !== 'volume' && isVisibleNode(n) && !inTrash(nodes, n.id) && !isAncestor(nodes, 'system', n.id) && (scope === 'root' || isAncestor(nodes, scope, n.id)) && n.id !== scope
      && (!nl || n.name.toLowerCase().includes(nl) || gpName(n).toLowerCase().includes(nl))
      && (!tl || (isTextNode(n) && (n.content ?? '').toLowerCase().includes(tl)))).map((n) => n.id);
    useWM.getState().setProps(win.id, { search: { name, text, scope, results: res }, view: 'details', sel: [] });
    useWM.getState().update(win.id, { title: 'Search Results' });
  };
  return (
    <div className="gp-taskpane gp-searchpane gp-scroll">
      <div className="gp-tp-box"><div className="gp-tp-head"><span>Search Companion</span></div>
        <div className="gp-tp-body" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') run(); }}>
          <p>Search by any or all of the criteria below.</p>
          <label>All or part of the file name:</label><input className="gp-field" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <label>A word or phrase in the file:</label><input className="gp-field" value={text} onChange={(e) => setText(e.target.value)} />
          <label>Look in:</label>
          <select className="gp-select" value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="root">Local Disk (C:)</option><option value="documents">My Documents</option><option value="desktop">Desktop</option><option value="tasks">Tasks</option><option value="finished">Finished</option>
            {!['root', 'documents', 'desktop', 'tasks', 'finished'].includes(scope) && nodes[scope] && <option value={scope}>{gpTitle(scope)}</option>}
          </select>
          <div className="gp-btnrow"><button className="gp-btn" onClick={() => { useWM.getState().setProps(win.id, { pane: 'tasks', search: null, view: 'tiles' }); useWM.getState().update(win.id, { title: explorerTitle(win.props.folder) }); }}>Back</button><button className="gp-btn default" onClick={run}>Search</button></div>
        </div>
      </div>
    </div>
  );
}
export { gpTitle };
