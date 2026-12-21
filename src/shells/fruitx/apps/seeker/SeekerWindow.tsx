import { useEffect, useMemo, useRef, useState } from 'react';
import { useFS, childrenOf, inTrash, isVisibleNode, isAncestor, isTextNode, diskAvailable, ancestry, canModifyFolder, type FsNode, type Nodes } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useSettings, DEFAULT_SIDEBAR_ORDER } from '../../../../core/settings';
import { formatSize, plural, uid } from '../../../../core/format';
import { dayKey, addDays, parseDayKey } from '../../../../core/time';
import { Icon } from '../../icons/Icon';
import { iconForNode } from '../../icons/nodeIcon';
import { navigate, goBack, goForward, folderTitle, setView, rememberView, SEARCH_FOLDERS } from './seekerApp';
import { IconView, ListView, ColumnView } from './views';
import { useDropClass } from '../../system/drag';
import * as ops from '../../system/fileops';
import { emptyTrash, trashCount } from '../../system/fileops';
import { getInfo, quickLook, openItems, itemContextMenu, seekerTarget } from './commands';
import type { MenuItem } from '../../../../menus/types';
import { toScreen, rectOf } from '../../screen';
import { displayName } from '../../desktop/FileIcon';

export function searchNodes(nodes: Nodes, q: string, scope: 'mac' | string): FsNode[] {
  const s = q.trim().toLowerCase(); if (!s) return [];
  const out: FsNode[] = [];
  for (const k in nodes) {
    const n = nodes[k];
    if (!n.parent || n.kind === 'volume' || !isVisibleNode(n) || inTrash(nodes, k) || isAncestor(nodes, 'system', k)) continue;
    if (scope !== 'mac' && !isAncestor(nodes, scope, k)) continue;
    if (k === scope) continue;
    if (n.name.toLowerCase().includes(s) || (isTextNode(n) && n.content?.toLowerCase().includes(s))) out.push(n);
  }
  return out;
}
function dateSearch(nodes: Nodes, which: string): FsNode[] {
  const today = dayKey(); const out: FsNode[] = [];
  const start = (k: string) => parseDayKey(k).getTime();
  for (const k in nodes) {
    const n = nodes[k];
    if (!n.parent || n.kind === 'volume' || n.kind === 'app' || inTrash(nodes, k) || isAncestor(nodes, 'system', k) || n.special) continue;
    const m = n.modified;
    if (which === 'search:today' && m >= start(today)) out.push(n);
    else if (which === 'search:yesterday' && m >= start(addDays(today, -1)) && m < start(today)) out.push(n);
    else if (which === 'search:pastweek' && m >= start(addDays(today, -6))) out.push(n);
    else if (which === 'search:alldocs' && n.kind === 'file') out.push(n);
  }
  return out;
}

export function folderContents(win: Win, nodes: Nodes): FsNode[] {
  const f = win.props.folder as string; const q = (win.props.query as string) ?? '';
  if (q.trim()) return searchNodes(nodes, q, win.props.scope === 'folder' && !f.startsWith('search:') ? f : 'mac');
  if (f === 'computer') return [nodes.root];
  if (SEARCH_FOLDERS[f]) return dateSearch(nodes, f);
  if (f.startsWith('search:saved:')) {
    const s = useSettings.getState().savedSearches.find((x) => 'search:saved:' + x.id === f);
    return s ? searchNodes(nodes, s.query, s.scope === 'mac' || !nodes[s.scope] ? 'mac' : s.scope) : [];
  }
  if (f === 'search:new') return [];
  return childrenOf(nodes, f);
}

export function SeekerWindow({ win }: { win: Win }) {
  const nodes = useFS((s) => s.nodes);
  const s = useSettings();
  const folder = win.props.folder as string;
  const view = win.props.view as 'icon' | 'list' | 'column';
  const query = (win.props.query as string) ?? '';
  const searching = !!query.trim() || folder.startsWith('search:');
  const items = useMemo(() => folderContents(win, nodes), [win.props.folder, win.props.query, win.props.scope, nodes, s.savedSearches]);
  const sel = (win.props.selection as string[]).filter((id) => nodes[id]);
  const showToolbar = win.props.toolbar !== false;
  const showSidebar = showToolbar && win.props.sidebar !== false;
  const [sidebarW, setSidebarW] = useState<number>(win.props.sidebarW ?? 168);

  useEffect(() => {
    // folder deleted underneath us → go to its nearest surviving ancestor
    if (!folder.startsWith('search:') && folder !== 'computer' && !nodes[folder]) navigate(win.id, 'home', false);
  }, [nodes, folder]);
  useEffect(() => { (window as any).__seekerVisible = { ...(window as any).__seekerVisible, [win.id]: items.map((n) => n.id) }; }, [items]);
  useEffect(() => { const t = folderTitle(folder); if (!query && win.title !== t) useWM.getState().update(win.id, { title: t }); }, [nodes, folder, query]);

  const setSel = (ids: string[]) => useWM.getState().setProps(win.id, { selection: ids });
  const selInfo = sel.length ? `${sel.length} of ${plural(items.length, 'item')} selected` : plural(items.length, 'item');
  const writable = !searching && folder !== 'computer' && canModifyFolder(nodes, folder);

  const bgMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    const p = toScreen(e.clientX, e.clientY);
    const items: MenuItem[] = [
      { label: 'New Folder', action: () => { const id = ops.newFolder(folder, undefined, win.id); if (id) setSel([id]); }, enabled: () => writable },
      { label: 'Get Info', action: () => getInfo([folder.startsWith('search:') || folder === 'computer' ? 'root' : folder]) },
      ...(writable && useUI.getState() && (window as any) ? [] : []),
      { separator: true },
      ...(folder === 'trash' ? [{ label: 'Empty Trash', action: () => void emptyTrash(), enabled: () => trashCount() > 0 } as MenuItem, { separator: true } as MenuItem] : []),
      {
        label: 'View', submenu: () => [
          { label: 'as Icons', checked: () => view === 'icon', action: () => { useWM.getState().setProps(win.id, { view: 'icon' }); rememberView(folder, 'icon'); } },
          { label: 'as List', checked: () => view === 'list', action: () => { useWM.getState().setProps(win.id, { view: 'list' }); rememberView(folder, 'list'); } },
          { label: 'as Columns', checked: () => view === 'column', action: () => { useWM.getState().setProps(win.id, { view: 'column' }); rememberView(folder, 'column'); } },
        ],
      },
      { label: 'Show View Options', action: () => import('./viewOptions').then((m) => m.openViewOptions(view)) },
    ];
    import('./commands').then((m) => {
      const paste = m.pasteEnabled() && writable ? [{ label: m.pasteLabel(), action: () => void ops.pasteInto(folder) } as MenuItem] : [];
      useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items: [...items.slice(0, 2), ...paste, ...items.slice(2)] } });
    });
  };
  const itemMenu = (n: FsNode, e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const ids = sel.includes(n.id) ? sel : [n.id];
    setSel(ids);
    const p = toScreen(e.clientX, e.clientY);
    useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items: itemContextMenu({ winId: win.id, folder, selection: ids, scope: win.id }) } });
  };

  const viewProps = { win, items, sel, setSel, onItemMenu: itemMenu, onBgMenu: bgMenu, searching };
  return (
    <div className="seeker">
      {showToolbar && <SeekerToolbar win={win} searching={searching} />}
      {showToolbar && (searching || folder === 'search:new') && <ScopeBar win={win} />}
      {folder === 'trash' && !searching && (
        <div className="trash-bar"><span>Trash</span><button className="btn small" disabled={!items.length} onClick={() => void emptyTrash()}>Empty</button></div>
      )}
      <div className="seeker-main">
        {showSidebar && (
          <>
            <Sidebar win={win} width={sidebarW} />
            <div className="split-handle" onPointerDown={(e) => {
              const x0 = toScreen(e.clientX, 0).x; const w0 = sidebarW;
              const mv = (ev: PointerEvent) => setSidebarW(Math.max(120, Math.min(320, w0 + toScreen(ev.clientX, 0).x - x0)));
              const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); useWM.getState().setProps(win.id, { sidebarW }); };
              window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
            }} />
          </>
        )}
        <div className="seeker-content win-content" tabIndex={-1} data-autofocus>
          {view === 'icon' && <IconView {...viewProps} />}
          {view === 'list' && <ListView {...viewProps} />}
          {view === 'column' && <ColumnView {...viewProps} />}
          {folder === 'search:new' && !query.trim() && <div className="empty-hint">Type in the search field to find items, then click Save to keep this search in the sidebar.</div>}
        </div>
      </div>
      {s.seekerShowPathBar && showToolbar && <PathBar win={win} />}
      {(s.seekerShowStatusBar || !showToolbar) && (
        <div className="bottom-bar seeker-status">
          {!writable && folder !== 'computer' && !searching && <span className="readonly-badge" title="You can only read">✎̸</span>}
          <span>{selInfo}, {formatSize(diskAvailable(nodes))} available</span>
          {view === 'icon' && showToolbar && (
            <input type="range" className="slider small icon-size-slider" min={16} max={128} step={4} value={s.iconView.iconSize}
              onChange={(e) => s.set('iconView', { ...s.iconView, iconSize: Number(e.target.value) })} />
          )}
        </div>
      )}
    </div>
  );
}

function SeekerToolbar({ win, searching }: { win: Win; searching: boolean }) {
  const items = useSettings((s) => s.toolbarItems);
  const display = useSettings((s) => s.toolbarDisplay);
  const view = win.props.view;
  const sel = win.props.selection as string[];
  const [q, setQ] = useState<string>(win.props.query ?? '');
  useEffect(() => { setQ(win.props.query ?? ''); }, [win.props.query]);
  const lbl = (t: string) => (display !== 'icon' ? <span className="tb-label">{t}</span> : null);
  const runSearch = (v: string) => {
    setQ(v);
    useWM.getState().setProps(win.id, { query: v, selection: [], view: v.trim() ? 'list' : win.props.view === 'list' && !win.props.query ? 'list' : (win.props.preSearchView ?? win.props.view), ...(v.trim() && !win.props.query ? { preSearchView: win.props.view } : {}) });
    useWM.getState().update(win.id, { title: v.trim() ? `Searching “${win.props.scope === 'folder' ? folderTitle(win.props.folder) : 'This Mac'}”` : folderTitle(win.props.folder) });
  };
  const actionMenu = (e: React.MouseEvent) => {
    const r = rectOf(e.currentTarget);
    const t = { winId: win.id, folder: win.props.folder, selection: sel, scope: win.id };
    const base: MenuItem[] = sel.length ? itemContextMenu(t) : [
      { label: 'New Folder', action: () => { const id = ops.newFolder(win.props.folder, undefined, win.id); if (id) useWM.getState().setProps(win.id, { selection: [id] }); }, enabled: () => !searching && canModifyFolder(useFS.getState().nodes, win.props.folder) },
      { label: 'Get Info', action: () => getInfo([win.props.folder.startsWith('search:') ? 'root' : win.props.folder]) },
      { separator: true },
      { label: 'Show View Options', action: () => import('./viewOptions').then((m) => m.openViewOptions(view)) },
    ];
    useUI.getState().set({ contextMenu: { x: r.x, y: r.y + r.h + 2, items: base } });
  };
  const render = (k: string) => {
    switch (k) {
      case 'back': return (
        <div key={k} className="tb-group"><div className="seg">
          <button className="tbtn" disabled={!win.props.back.length} onClick={() => goBack(win.id)} title="Back"><Chevron dir="left" /></button>
          <button className="tbtn" disabled={!win.props.forward.length} onClick={() => goForward(win.id)} title="Forward"><Chevron dir="right" /></button>
        </div>{lbl('Back')}</div>
      );
      case 'view': return (
        <div key={k} className="tb-group"><div className="seg">
          {(['icon', 'list', 'column'] as const).map((v) => (
            <button key={v} className={`tbtn ${view === v ? 'on' : ''}`} onClick={() => { useWM.getState().focus(win.id); setView(v); }} title={v}>
              <ViewGlyph v={v} />
            </button>
          ))}
        </div>{lbl('View')}</div>
      );
      case 'action': return <div key={k} className="tb-group"><button className="tbtn action-btn" onMouseDown={actionMenu} title="Action"><Gear /><span className="tri">▾</span></button>{lbl('Action')}</div>;
      case 'path': return <div key={k} className="tb-group"><button className="tbtn" title="Path" onMouseDown={(e) => pathMenu(e, win)}><Icon name="folder" size={16} /><span className="tri">▾</span></button>{lbl('Path')}</div>;
      case 'quicklook': return <div key={k} className="tb-group"><button className="tbtn" disabled={!sel.length} onClick={() => quickLook(sel)} title="Quick Look"><EyeGlyph /></button>{lbl('Quick Look')}</div>;
      case 'getinfo': return <div key={k} className="tb-group"><button className="tbtn" onClick={() => getInfo(sel.length ? sel : [win.props.folder])} title="Get Info">ⓘ</button>{lbl('Get Info')}</div>;
      case 'newfolder': return <div key={k} className="tb-group"><button className="tbtn" disabled={searching || !canModifyFolder(useFS.getState().nodes, win.props.folder)} onClick={() => { const id = ops.newFolder(win.props.folder, undefined, win.id); if (id) useWM.getState().setProps(win.id, { selection: [id] }); }} title="New Folder"><Icon name="folder" size={16} /></button>{lbl('New Folder')}</div>;
      case 'delete': return <div key={k} className="tb-group"><button className="tbtn" disabled={!sel.length} onClick={() => void ops.trashItems(sel)} title="Delete"><Icon name="trash-empty" size={16} /></button>{lbl('Delete')}</div>;
      case 'flex': return <div key={k + Math.random()} className="tb-flex" data-drag-region />;
      case 'search': return (
        <div key={k} className="tb-group">
          <div className="search seeker-search">
            <svg className="mag" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="#000" strokeWidth="1.8" /><path d="M10 10 L14 14" stroke="#000" strokeWidth="2" /></svg>
            <input value={q} placeholder="" onChange={(e) => runSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') runSearch(''); e.stopPropagation(); }} />
            {q && <button className="clear" onClick={() => runSearch('')}>×</button>}
          </div>{lbl('Search')}
        </div>
      );
    }
    return null;
  };
  return <div className={`unified-toolbar seeker-toolbar display-${display}`} data-drag-region>{items.map(render)}</div>;
}

function pathMenu(e: React.MouseEvent, win: Win) {
  const r = rectOf(e.currentTarget);
  const nodes = useFS.getState().nodes;
  const chain = win.props.folder.startsWith('search:') ? [] : ancestry(nodes, win.props.folder).reverse();
  const items: MenuItem[] = [...chain.map((n) => ({ label: n.name, icon: <Icon name={iconForNode(n)} size={16} />, action: () => navigate(win.id, n.id) })),
    { label: folderTitleComputer(), icon: <Icon name="computer" size={16} />, action: () => navigate(win.id, 'computer') }];
  useUI.getState().set({ contextMenu: { x: r.x, y: r.y + r.h + 2, items } });
}
function folderTitleComputer() { return folderTitle('computer'); }

function ScopeBar({ win }: { win: Win }) {
  const scope = win.props.scope as string;
  const folder = win.props.folder as string;
  const canScope = !folder.startsWith('search:') && folder !== 'computer';
  const save = () => {
    const q = win.props.query as string; if (!q?.trim()) return;
    import('./smartFolder').then((m) => m.saveSearch(win.id, q, scope === 'folder' && canScope ? folder : 'mac'));
  };
  return (
    <div className="scope-bar">
      <span className="dim">Search:</span>
      <button className={`scope-btn ${scope !== 'folder' || !canScope ? 'on' : ''}`} onClick={() => useWM.getState().setProps(win.id, { scope: 'mac' })}>This Mac</button>
      {canScope && <button className={`scope-btn ${scope === 'folder' ? 'on' : ''}`} onClick={() => useWM.getState().setProps(win.id, { scope: 'folder' })}>“{folderTitle(folder)}”</button>}
      <span className="dim scope-sep">|</span>
      <span className="dim">Contents and File Name</span>
      <span style={{ flex: 1 }} />
      <button className="btn small" disabled={!String(win.props.query ?? '').trim()} onClick={save}>Save</button>
    </div>
  );
}

const SIDEBAR_LABEL: Record<string, string> = { root: 'Fruit HD', desktop: 'Desktop', applications: 'Applications', documents: 'Documents', downloads: 'Downloads', tasks: 'Tasks', finished: 'Finished' };
function Sidebar({ win, width }: { win: Win; width: number }) {
  const s = useSettings();
  const nodes = useFS((f) => f.nodes);
  const folder = win.props.folder;
  const order = s.sidebarOrder.filter((k) => k !== 'root');
  const [dragKey, setDragKey] = useState<string | null>(null);
  const item = (key: string, label: string, icon: string, target: string, removable = true) => {
    if (s.sidebar[key] === false) return null;
    return <SidebarItem key={key} k={key} label={label} icon={icon} target={target} active={folder === target} win={win} removable={removable}
      onReorderStart={(e) => {
        if (key === 'root' || key.startsWith('search')) return;
        const y0 = e.clientY; let moved = false;
        const mv = (ev: PointerEvent) => { if (Math.abs(ev.clientY - y0) > 6) { moved = true; setDragKey(key); } };
        const up = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); setDragKey(null);
          if (!moved) return;
          const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-sidebar-key]') as HTMLElement | null;
          const over = el?.dataset.sidebarKey; if (!over || over === key || !order.includes(over)) return;
          const next = order.filter((k) => k !== key); next.splice(next.indexOf(over), 0, key);
          s.set('sidebarOrder', ['root', ...next]);
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      }} dragging={dragKey === key} />;
  };
  return (
    <div className="sidebar aqua-scroll" style={{ width }}>
      <div className="sidebar-header">DEVICES</div>
      {item('root', 'Fruit HD', 'fruithd', 'root', false)}
      <div className="sidebar-header">PLACES</div>
      {order.map((k) => k === 'home' ? item('home', nodes.home?.name ?? 'Home', 'folder-home', 'home') : SIDEBAR_LABEL[k] ? item(k, SIDEBAR_LABEL[k], iconForNode(nodes[k] ?? { kind: 'folder' } as FsNode), k) : null)}
      <div className="sidebar-header">SEARCH FOR</div>
      {item('today', 'Today', 'folder-smart', 'search:today')}
      {item('yesterday', 'Yesterday', 'folder-smart', 'search:yesterday')}
      {item('pastweek', 'Past Week', 'folder-smart', 'search:pastweek')}
      {item('alldocs', 'All Documents', 'folder-smart', 'search:alldocs')}
      {s.savedSearches.map((ss) => item('saved:' + ss.id, ss.name, 'folder-smart', 'search:saved:' + ss.id))}
    </div>
  );
}
function SidebarItem({ k, label, icon, target, active, win, removable, onReorderStart, dragging }: { k: string; label: string; icon: string; target: string; active: boolean; win: Win; removable: boolean; onReorderStart: (e: React.PointerEvent) => void; dragging: boolean }) {
  const isFolder = !target.startsWith('search:');
  const dropKey = isFolder ? `folder:${target}` : undefined;
  const dc = useDropClass(dropKey ?? '__none');
  return (
    <div className={`sidebar-item ${active ? 'active' : ''} ${dc} ${dragging ? 'reordering' : ''}`} data-drop={dropKey} data-sidebar-key={k}
      onPointerDown={(e) => { if (e.button === 0) onReorderStart(e); }}
      onClick={() => navigate(win.id, target)}
      onContextMenu={(e) => {
        e.preventDefault(); e.stopPropagation();
        const p = toScreen(e.clientX, e.clientY);
        const items: MenuItem[] = [
          { label: 'Open in New Window', action: () => import('./seekerApp').then((m) => m.openFolder(target, { newWindow: true })) },
          ...(isFolder ? [{ label: 'Get Info', action: () => getInfo([target]) } as MenuItem] : []),
          ...(removable ? [{ separator: true } as MenuItem, { label: 'Remove from Sidebar', action: () => {
            const s = useSettings.getState();
            if (k.startsWith('saved:')) s.set('savedSearches', s.savedSearches.filter((x) => 'saved:' + x.id !== k));
            else s.set('sidebar', { ...s.sidebar, [k]: false });
          } } as MenuItem] : []),
        ];
        useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items } });
      }}>
      <Icon name={icon} size={16} /><span>{label}</span>
    </div>
  );
}

function PathBar({ win }: { win: Win }) {
  const nodes = useFS((s) => s.nodes);
  const f = win.props.folder as string;
  const sel = (win.props.selection as string[])[0];
  const chain = f.startsWith('search:') || f === 'computer' ? [] : ancestry(nodes, sel && nodes[sel] ? sel : f);
  return (
    <div className="path-bar">
      {chain.map((n, i) => (
        <PathSeg key={n.id} n={n} last={i === chain.length - 1} win={win} />
      ))}
    </div>
  );
}
function PathSeg({ n, last, win }: { n: FsNode; last: boolean; win: Win }) {
  const isFolder = n.kind === 'folder' || n.kind === 'volume';
  const dc = useDropClass(isFolder ? `folder:${n.id}` : '__none');
  return (
    <span className={`path-seg ${dc}`} data-drop={isFolder ? `folder:${n.id}` : undefined} onDoubleClick={() => (isFolder ? navigate(win.id, n.id) : openItems([n.id], win.id))}>
      <Icon name={iconForNode(n)} size={16} /><span>{displayName(n)}</span>{!last && <span className="path-arrow">▸</span>}
    </span>
  );
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return <svg width="10" height="12" viewBox="0 0 10 12"><path d={dir === 'left' ? 'M7 1 L2 6 L7 11' : 'M3 1 L8 6 L3 11'} stroke="#333" strokeWidth="2.2" fill="none" /></svg>;
}
function ViewGlyph({ v }: { v: 'icon' | 'list' | 'column' }) {
  if (v === 'icon') return <svg width="16" height="12" viewBox="0 0 16 12"><rect x="1" y="1" width="4" height="4" fill="#333" /><rect x="6" y="1" width="4" height="4" fill="#333" /><rect x="11" y="1" width="4" height="4" fill="#333" /><rect x="1" y="7" width="4" height="4" fill="#333" /><rect x="6" y="7" width="4" height="4" fill="#333" /><rect x="11" y="7" width="4" height="4" fill="#333" /></svg>;
  if (v === 'list') return <svg width="16" height="12" viewBox="0 0 16 12">{[1, 4.5, 8, 11.5].map((y) => <g key={y}><rect x="1" y={y - 0.8} width="2" height="1.8" fill="#333" /><rect x="4.5" y={y - 0.8} width="10.5" height="1.8" fill="#333" /></g>)}</svg>;
  return <svg width="16" height="12" viewBox="0 0 16 12"><rect x="0.5" y="0.5" width="15" height="11" fill="none" stroke="#333" /><path d="M5.5 0.5 V11.5 M10.5 0.5 V11.5" stroke="#333" /></svg>;
}
function Gear() {
  return <svg width="15" height="15" viewBox="0 0 16 16"><path fill="#333" d="M8 0.8l1.1 1.9 2.1-.6.4 2.1 2.1.4-.6 2.1 1.9 1.1-1.9 1.1.6 2.1-2.1.4-.4 2.1-2.1-.6L8 15.2l-1.1-1.9-2.1.6-.4-2.1-2.1-.4.6-2.1L.8 8l1.9-1.1-.6-2.1 2.1-.4.4-2.1 2.1.6z" /><circle cx="8" cy="8" r="2.6" fill="#e6e6e6" /></svg>;
}
function EyeGlyph() {
  return <svg width="18" height="12" viewBox="0 0 18 12"><path d="M1 6 Q9 -3 17 6 Q9 15 1 6z" fill="none" stroke="#333" strokeWidth="1.5" /><circle cx="9" cy="6" r="2.6" fill="#333" /></svg>;
}
export { DEFAULT_SIDEBAR_ORDER, uid, seekerTarget };
