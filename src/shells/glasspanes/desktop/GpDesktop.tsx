import { useEffect, useMemo, useRef, useState } from 'react';
import { useFS, childrenOf, nodeSize, type FsNode } from '../../../core/fs';
import { useWM } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useDay } from '../../../core/day';
import { useGP } from '../gpSettings';
import { useGpUI } from '../gpUI';
import { GpIcon } from '../icons/GpIcon';
import { gpName, gpIcon, gpKind } from '../gpNames';
import { gpOpenNode } from '../system/gpActions';
import { ticketBadge } from '../../../games/registry';
import { gpBeginDrag, registerGpPlacer } from '../system/gpDrag';
import { itemMenu, desktopMenu, startRename } from '../system/gpCommands';
import * as ops from '../system/gpFileOps';
import { gpGlobal } from '../system/gpKeyboard';
import { toScreen } from '../../fruitx/screen';
import { workArea } from '../windows/gpWindows';
import { gpWallpaperStyle } from './gpWallpapers';

const CELL = { w: 76, h: 76 };
interface DeskItem { id: string; name: string; icon: string; node?: FsNode; fixed?: 'mycomputer' | 'documents' | 'trash' }

export function GpRename({ id, scope, className }: { id: string; scope: string; className?: string }) {
  const n = useFS.getState().nodes[id];
  const [v, setV] = useState(gpName(n));
  const done = useRef(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  const finish = async (commit: boolean) => {
    if (done.current) return; done.current = true;
    useGpUI.getState().set({ renaming: null });
    if (commit) await ops.gpRename(id, v);
  };
  void scope;
  return <textarea ref={ref} className={`gp-rename ${className ?? ''}`} rows={1} value={v} spellCheck={false} onChange={(e) => setV(e.target.value.replace(/\n/g, ''))} onBlur={() => void finish(true)}
    onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); void finish(true); } if (e.key === 'Escape') { e.preventDefault(); void finish(false); } }} />;
}

export function GpDesktop() {
  const nodes = useFS((s) => s.nodes);
  const g = useGP();
  const screen = useWM((s) => s.screen);
  const sel = useGpUI((s) => s.desktopSel);
  const cut = useGpUI((s) => s.cut);
  const renaming = useGpUI((s) => s.renaming);
  const drag = useUI((s) => s.drag);
  const todays = useDay((s) => s.content?.wallpaper);
  const [band, setBand] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const area = workArea();
  const setSel = (ids: string[]) => useGpUI.getState().set({ desktopSel: ids });

  const items: DeskItem[] = useMemo(() => {
    const out: DeskItem[] = [];
    if (g.showMyDocs) out.push({ id: 'documents', name: 'My Documents', icon: 'folder-docs', node: nodes.documents, fixed: 'documents' });
    if (g.showMyComputer) out.push({ id: 'mycomputer', name: 'My Computer', icon: 'mycomputer', fixed: 'mycomputer' });
    out.push({ id: 'trash', name: 'Recycle Bin', icon: gpIcon(nodes.trash, nodes), node: nodes.trash, fixed: 'trash' });
    let files = childrenOf(nodes, 'desktop');
    if (g.deskSort !== 'none') files = [...files].sort((a, b) => g.deskSort === 'size' ? nodeSize(nodes, b.id) - nodeSize(nodes, a.id) : g.deskSort === 'type' ? gpKind(a).localeCompare(gpKind(b)) : g.deskSort === 'modified' ? b.modified - a.modified : a.name.localeCompare(b.name, undefined, { numeric: true }));
    for (const n of files) out.push({ id: n.id, name: gpName(n), icon: gpIcon(n, nodes), node: n });
    return out;
  }, [nodes, g.showMyDocs, g.showMyComputer, g.deskSort, g.foHideExt]);

  // Layout: columns down the left edge; the Recycle Bin sits bottom-right unless auto-arranged.
  const pos = useMemo(() => {
    const rows = Math.max(1, Math.floor((area.h - 8) / CELL.h));
    const out: Record<string, { x: number; y: number }> = {}; const taken = new Set<string>();
    const slot = (i: number) => ({ x: area.x + 6 + Math.floor(i / rows) * CELL.w, y: area.y + 6 + (i % rows) * CELL.h });
    const key = (p: { x: number; y: number }) => `${Math.round((p.x - area.x) / CELL.w)}:${Math.round((p.y - area.y) / CELL.h)}`;
    const snap = (p: { x: number; y: number }) => ({ x: area.x + 6 + Math.max(0, Math.round((p.x - area.x - 6) / CELL.w)) * CELL.w, y: area.y + 6 + Math.max(0, Math.round((p.y - area.y - 6) / CELL.h)) * CELL.h });
    const free = g.deskSort === 'none' && !g.deskAutoArrange;
    if (free) {
      for (const it of items) {
        let p = g.deskPos[it.id] ?? (it.fixed === 'trash' ? { x: area.x + area.w - CELL.w - 8, y: area.y + area.h - CELL.h - 6 } : null);
        if (!p) continue;
        if (g.deskAlignGrid && it.fixed !== 'trash') p = snap(p);
        p = { x: Math.min(Math.max(area.x, p.x), area.x + area.w - CELL.w), y: Math.min(Math.max(area.y, p.y), area.y + area.h - CELL.h) };
        out[it.id] = p; taken.add(key(p));
      }
    }
    let i = 0;
    for (const it of items) { if (out[it.id]) continue; let p = slot(i++); while (taken.has(key(p)) && i < 999) p = slot(i++); out[it.id] = p; taken.add(key(p)); }
    return out;
  }, [items, g.deskPos, g.deskSort, g.deskAutoArrange, g.deskAlignGrid, area.x, area.y, area.w, area.h, screen]);

  useEffect(() => registerGpPlacer('gp-desktop', (_d, ids, at, offsets) => {
    const upd: Record<string, { x: number; y: number }> = {};
    ids.forEach((id, i) => { upd[id] = { x: at.x + (offsets[i]?.dx ?? 0), y: at.y + (offsets[i]?.dy ?? 0) }; });
    // remember the drop spot for the moved items once they've landed (their ids stay the same for moves)
    window.setTimeout(() => useGP.getState().setDeskPos(upd), 0);
    return undefined;
  }), []);

  useEffect(() => {
    gpGlobal.onDesktopKey = (e) => {
      if (useGpUI.getState().renaming) return false;
      const s = useGpUI.getState().desktopSel; const ctrl = e.ctrlKey || e.metaKey;
      if (e.key === 'F2' && s.length === 1 && useFS.getState().nodes[s[0]]?.parent === 'desktop') { startRename(s[0], 'desktop'); return true; }
      if (e.key === 'Enter' && s.length) { s.forEach((id) => gpOpenNode(id)); return true; }
      if (e.key === 'Delete' && s.length) { void ops.gpDelete(s.filter((id) => useFS.getState().nodes[id]?.parent === 'desktop'), e.shiftKey); return true; }
      if (ctrl && e.key.toLowerCase() === 'a') { setSel(items.map((i) => i.id)); return true; }
      if (ctrl && e.key.toLowerCase() === 'c') { ops.gpCopy(s.filter((id) => useFS.getState().nodes[id])); return true; }
      if (ctrl && e.key.toLowerCase() === 'x') { ops.gpCut(s.filter((id) => useFS.getState().nodes[id]?.parent === 'desktop')); return true; }
      if (ctrl && e.key.toLowerCase() === 'v') { void ops.gpPaste('desktop'); return true; }
      if (ctrl && e.key.toLowerCase() === 'z') { ops.gpUndo(); return true; }
      if (e.key === 'F5') { useFS.setState({ version: useFS.getState().version + 1 }); return true; }
      if (e.key === 'F3') { import('../apps/explorer/explorerApp').then((m) => m.openSearch()); return true; }
      if (e.key.startsWith('Arrow')) {
        const cur = pos[s[s.length - 1]]; if (!cur) { if (items[0]) setSel([items[0].id]); return true; }
        let best: string | null = null; let bd = Infinity;
        for (const it of items) { const p = pos[it.id]; const dx = p.x - cur.x, dy = p.y - cur.y; const ok = e.key === 'ArrowDown' ? dy > 5 && Math.abs(dx) < 30 : e.key === 'ArrowUp' ? dy < -5 && Math.abs(dx) < 30 : e.key === 'ArrowRight' ? dx > 5 && Math.abs(dy) < 30 : dx < -5 && Math.abs(dy) < 30; if (ok && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = it.id; } }
        if (best) setSel([best]); return true;
      }
      return false;
    };
    return () => { gpGlobal.onDesktopKey = undefined; };
  }, [items, pos]);

  const focusDesk = () => { useWM.setState({ keyWin: null }); (document.activeElement as HTMLElement)?.blur?.(); };
  const onIconDown = (it: DeskItem) => (e: React.PointerEvent) => {
    e.stopPropagation(); focusDesk();
    let next = sel;
    if (e.ctrlKey) next = sel.includes(it.id) ? sel.filter((x) => x !== it.id) : [...sel, it.id];
    else if (!sel.includes(it.id)) next = [it.id];
    setSel(next);
    if (!next.includes(it.id) || it.fixed === 'mycomputer') return;
    const draggable = next.filter((id) => id !== 'mycomputer');
    const origins: Record<string, { x: number; y: number }> = {}; draggable.forEach((id) => { if (pos[id]) origins[id] = pos[id]; });
    gpBeginDrag(e, {
      ids: draggable, source: 'gp-desktop', sourceFolder: 'desktop', origins,
      icon: (id) => <GpIcon name={gpIcon(useFS.getState().nodes[id])} size={32} />,
      onDropSame: (d) => { const upd: Record<string, { x: number; y: number }> = {}; draggable.forEach((id) => { const p = pos[id]; if (p) upd[id] = { x: p.x + d.dx, y: p.y + d.dy }; }); useGP.getState().setDeskPos(upd); if (g.deskAutoArrange) useGP.getState().set('deskAutoArrange', false); },
    });
  };
  const onBgDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    focusDesk(); if (!e.ctrlKey) setSel([]);
    const base = e.ctrlKey ? sel : []; const p0 = toScreen(e.clientX, e.clientY);
    const mv = (ev: PointerEvent) => {
      const p = toScreen(ev.clientX, ev.clientY); setBand({ x0: p0.x, y0: p0.y, x1: p.x, y1: p.y });
      const r = { x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) };
      setSel([...new Set([...base, ...items.filter((it) => { const q = pos[it.id]; return q && q.x + 20 < r.x + r.w && q.x + 56 > r.x && q.y < r.y + r.h && q.y + 50 > r.y; }).map((it) => it.id)])]);
    };
    const up = () => { setBand(null); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const onMenu = (it?: DeskItem) => (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation(); focusDesk();
    const p = toScreen(e.clientX, e.clientY);
    if (!it) { setSel([]); useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items: desktopMenu(setSel) } }); return; }
    const ids = sel.includes(it.id) ? sel : [it.id]; setSel(ids);
    let items2;
    if (it.fixed === 'trash') items2 = [
      { label: '&Open', action: () => gpOpenNode('trash', { newWindow: true }) },
      { label: '&Explore', action: () => import('../apps/explorer/explorerApp').then((m) => m.openExplorer('trash', { newWindow: true, folders: true })) },
      { separator: true },
      { label: 'Empty Recycle &Bin', action: () => void ops.gpEmptyBin(), enabled: () => childrenOf(useFS.getState().nodes, 'trash').length > 0 },
      { separator: true },
      { label: 'P&roperties', action: () => import('../apps/explorer/props').then((m) => m.openRecycleProps()) },
    ];
    else if (it.fixed === 'mycomputer') items2 = [
      { label: '&Open', action: () => gpOpenNode('mycomputer', { newWindow: true }) },
      { label: '&Explore', action: () => import('../apps/explorer/explorerApp').then((m) => m.openExplorer('mycomputer', { newWindow: true, folders: true })) },
      { label: 'S&earch...', action: () => import('../apps/explorer/explorerApp').then((m) => m.openSearch('root')) },
      { separator: true },
      { label: 'Create &Shortcut', action: () => void ops.gpMakeShortcuts(['root'], 'desktop') },
      { separator: true },
      { label: 'P&roperties', action: () => import('../apps/cmdpanel/pages').then((m) => m.openSystemProps()) },
    ];
    else items2 = itemMenu({ folder: 'desktop', ids: ids.filter((x) => x !== 'mycomputer'), scope: 'desktop', winId: null, select: setSel });
    useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items: items2 } });
  };
  const today = useDay((s) => s.today);
  // Today's daily wallpaper shows unless the player picked a wallpaper today.
  const wid = todays && g.wallpaperPickedDay !== today ? `daily:${todays.id}` : g.wallpaper;
  return (
    <div className="gp-desktop" data-drop="view:desktop|gp-desktop" onPointerDown={onBgDown} onContextMenu={onMenu()}>
      <div className="gp-wallpaper" style={gpWallpaperStyle(wid, g.wallpaperPos, g.bgColor)} />
      {wid === 'bliss' && new Date().getMonth() === 11 && <div className="gp-snow" aria-hidden />}
      {g.deskShowIcons && items.map((it) => {
        const p = pos[it.id]; if (!p) return null;
        const folderish = it.fixed === 'documents' || it.fixed === 'trash' || it.node?.kind === 'folder';
        const dropKey = it.fixed === 'trash' ? 'trash' : folderish ? `folder:${it.id}` : undefined;
        return (
          <div key={it.id} className={`gp-icon ${sel.includes(it.id) ? 'sel' : ''} ${cut.includes(it.id) ? 'cut' : ''} ${dropKey && drag?.target === dropKey ? 'drop' : ''}`} style={{ left: p.x, top: p.y }} data-drop={dropKey}
            onPointerDown={onIconDown(it)} onDoubleClick={() => gpOpenNode(it.id, { newWindow: true })} onContextMenu={onMenu(it)}>
            <div className="gp-icon-img"><GpIcon name={it.icon} size={32} badge={it.node?.kind === 'alias' ? 'shortcut' : undefined} status={ticketBadge(it.node, nodes)} /></div>
            {renaming?.id === it.id && renaming.scope === 'desktop' ? <GpRename id={it.id} scope="desktop" /> : <div className="gp-icon-label">{it.name}</div>}
          </div>
        );
      })}
      {band && <div className="gp-band" style={{ left: Math.min(band.x0, band.x1), top: Math.min(band.y0, band.y1), width: Math.abs(band.x1 - band.x0), height: Math.abs(band.y1 - band.y0) }} />}
    </div>
  );
}
