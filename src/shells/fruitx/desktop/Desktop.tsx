import { useEffect, useMemo, useRef, useState } from 'react';
import { useFS, childrenOf, type FsNode } from '../../../core/fs';
import { useSettings, type ArrangeBy } from '../../../core/settings';
import { useUI } from '../../../ui/ui';
import { useWM, MENU_BAR_HEIGHT } from '../../../wm/wm';
import { useSession } from '../session/session';
import { Wallpaper } from './Wallpaper';
import { FileIcon, NodeIcon } from './FileIcon';
import { layoutIcons, cellSize, cleanUp, rectsIntersect, type Pt } from '../system/iconLayout';
import { beginDrag, registerPlacer } from '../system/drag';
import { toScreen } from '../screen';
import { dockReserve } from '../dock/geometry';
import { openItems, itemContextMenu, getInfo, quickLook, setSelection, seekerTarget, pasteEnabled, pasteLabel } from '../apps/seeker/commands';
import * as ops from '../system/fileops';
import type { MenuItem } from '../../../menus/types';
import { cmdDown } from '../../../menus/shortcuts';

const ARRANGE_LABELS: [ArrangeBy, string][] = [['name', 'Name'], ['kind', 'Kind'], ['modified', 'Date Modified'], ['size', 'Size']];

export function desktopArea() {
  const { w, h } = useWM.getState().screen; const d = dockReserve();
  return { w: w - d.left - d.right, h: h - MENU_BAR_HEIGHT - d.bottom, left: d.left };
}

export function Desktop() {
  const nodes = useFS((s) => s.nodes);
  const opts = useSettings((s) => s.desktopView);
  const showHD = useSettings((s) => s.showHardDisksOnDesktop);
  useSettings((s) => s.dockPosition + s.dockSize + String(s.dockAutohide));
  const screen = useWM((s) => s.screen);
  const sel = useUI((s) => s.desktopSel);
  const drag = useUI((s) => s.drag);
  const arrivedAt = useSession((s) => s.arrivedAt);
  const [band, setBand] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const lastClick = useRef<{ id: string; t: number } | null>(null);

  const list: FsNode[] = useMemo(() => [...(showHD ? [nodes.root] : []), ...childrenOf(nodes, 'desktop')].filter(Boolean), [nodes, showHD]);
  const area = desktopArea();
  const pos = useMemo(() => layoutIcons(list, opts, area, nodes, true), [list, opts, area.w, area.h, screen]);
  const cell = cellSize(opts);

  useEffect(() => registerPlacer('desktop', (_dest, ids, at, offsets) => {
    const out: Record<string, Pt> = {};
    ids.forEach((id, i) => { out[id] = { x: at.x + (offsets[i]?.dx ?? 0) - area.left - (cell.w - opts.iconSize) / 2 + 4, y: at.y + (offsets[i]?.dy ?? 0) - MENU_BAR_HEIGHT - 2 }; });
    return out;
  }), [area.left, cell.w, opts.iconSize]);

  const focusDesktop = () => {
    const wm = useWM.getState();
    wm.activate('seeker');
    useWM.setState({ keyWin: null });
    ref.current?.focus({ preventScroll: true });
  };

  const onIconDown = (n: FsNode) => (e: React.PointerEvent) => {
    if (e.button === 2) return;
    e.stopPropagation();
    focusDesktop();
    let next = sel;
    if (cmdDown(e)) next = sel.includes(n.id) ? sel.filter((x) => x !== n.id) : [...sel, n.id];
    else if (e.shiftKey) next = sel.includes(n.id) ? sel : [...sel, n.id];
    else if (!sel.includes(n.id)) next = [n.id];
    useUI.getState().set({ desktopSel: next });
    if (!next.includes(n.id)) return;
    const origins: Record<string, Pt> = {};
    next.forEach((id) => { const p = pos[id]; if (p) origins[id] = { x: p.x + area.left, y: p.y + MENU_BAR_HEIGHT }; });
    beginDrag(e, {
      ids: next, source: 'desktop', sourceFolder: 'desktop', origins,
      icon: (id) => <NodeIcon node={useFS.getState().nodes[id]} size={opts.iconSize} />,
      onDropSame: (d) => {
        if (opts.arrange !== 'none' && opts.arrange !== 'grid') return;
        const upd: Record<string, Pt> = {};
        next.forEach((id) => { const p = pos[id]; if (p) upd[id] = { x: Math.max(0, p.x + d.dx), y: Math.max(0, p.y + d.dy) }; });
        useFS.getState().setPositions(upd);
      },
    });
  };

  const onBgDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    focusDesktop();
    if (!cmdDown(e) && !e.shiftKey) useUI.getState().set({ desktopSel: [] });
    const base = cmdDown(e) || e.shiftKey ? sel : [];
    const p0 = toScreen(e.clientX, e.clientY);
    const move = (ev: PointerEvent) => {
      const p = toScreen(ev.clientX, ev.clientY);
      const b = { x0: p0.x, y0: p0.y, x1: p.x, y1: p.y };
      setBand(b);
      const r = { x: Math.min(b.x0, b.x1) - area.left, y: Math.min(b.y0, b.y1) - MENU_BAR_HEIGHT, w: Math.abs(b.x1 - b.x0), h: Math.abs(b.y1 - b.y0) };
      const hit = list.filter((n) => { const q = pos[n.id]; return q && rectsIntersect(r, { x: q.x + (cell.w - opts.iconSize) / 2, y: q.y, w: opts.iconSize, h: cell.h - 10 }); }).map((n) => n.id);
      useUI.getState().set({ desktopSel: [...new Set([...base, ...hit])] });
    };
    const up = () => { setBand(null); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };

  const bgMenu = (e: React.MouseEvent) => {
    e.preventDefault(); focusDesktop();
    useUI.getState().set({ desktopSel: [] });
    const p = toScreen(e.clientX, e.clientY);
    const at = { x: p.x - area.left - opts.iconSize / 2, y: p.y - MENU_BAR_HEIGHT - opts.iconSize / 2 };
    const items = desktopBackgroundMenu(at);
    useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items } });
  };

  const iconMenu = (n: FsNode) => (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation(); focusDesktop();
    const cur = useUI.getState().desktopSel;
    const ids = cur.includes(n.id) ? cur : [n.id];
    useUI.getState().set({ desktopSel: ids });
    const p = toScreen(e.clientX, e.clientY);
    useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items: itemContextMenu({ winId: null, folder: 'desktop', selection: ids, scope: 'desktop' }) } });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (useUI.getState().renaming) return;
    const t = seekerTarget(); if (t.winId) return;
    handleIconKeys(e, list, pos, sel, (ids) => useUI.getState().set({ desktopSel: ids }), 'desktop', null);
  };

  const dropKey = 'view:desktop|desktop';
  const isDropTarget = drag?.target === dropKey;
  void isDropTarget;
  return (
    <div className="desktop" data-drop={dropKey} ref={ref} tabIndex={-1} onPointerDown={onBgDown} onContextMenu={bgMenu} onKeyDown={onKey}>
      <Wallpaper />
      <div className={`desktop-icons ${Date.now() - arrivedAt < 1500 ? 'arriving' : ''}`} style={{ left: area.left, top: MENU_BAR_HEIGHT, width: area.w, height: area.h }}>
        {list.map((n) => {
          const p = pos[n.id]; if (!p) return null;
          const isFolder = n.kind === 'folder' || n.kind === 'volume';
          const key = isFolder ? `folder:${n.id}` : undefined;
          return (
            <FileIcon key={n.id} node={n} size={opts.iconSize} textSize={opts.textSize} labelPos={opts.labelPos} variant="desktop" scope="desktop"
              selected={sel.includes(n.id)} showInfo={opts.showInfo} showPreview={opts.showPreview}
              style={{ left: p.x, top: p.y, width: opts.labelPos === 'right' ? undefined : cell.w }}
              dropKey={key} dropActive={!!key && drag?.target === key}
              onPointerDown={onIconDown(n)}
              onDoubleClick={() => openItems(useUI.getState().desktopSel.length ? useUI.getState().desktopSel : [n.id], null)}
              onContextMenu={iconMenu(n)}
              onLabelClick={(e) => {
                const now = Date.now(); const lc = lastClick.current;
                if (sel.length === 1 && sel[0] === n.id && lc && lc.id === n.id && now - lc.t > 600 && now - lc.t < 3000 && !e.detail.toString().match(/[2-9]/)) {
                  window.setTimeout(() => { if (useUI.getState().desktopSel[0] === n.id) useUI.getState().set({ renaming: { id: n.id, scope: 'desktop' } }); }, 400);
                }
                lastClick.current = { id: n.id, t: now };
              }} />
          );
        })}
      </div>
      {band && <div className="rubber-band" style={{ left: Math.min(band.x0, band.x1), top: Math.min(band.y0, band.y1), width: Math.abs(band.x1 - band.x0), height: Math.abs(band.y1 - band.y0) }} />}
    </div>
  );
}

export function desktopBackgroundMenu(at: { x: number; y: number }): MenuItem[] {
  const opts = useSettings.getState().desktopView;
  return [
      { label: 'New Folder', action: () => { const id = ops.newFolder('desktop', opts.arrange === 'none' || opts.arrange === 'grid' ? at : undefined, 'desktop'); if (id) useUI.getState().set({ desktopSel: [id] }); } },
      { label: 'Get Info', action: () => getInfo(['desktop']) },
      ...(pasteEnabled() ? [{ label: pasteLabel(), action: () => void ops.pasteInto('desktop') } as MenuItem] : []),
      { separator: true },
      { label: 'Change Desktop Background…', action: () => import('../apps/sysprefs/sysprefsApp').then((m) => m.openPane('wallpaper')) },
      { separator: true },
      { label: 'Clean Up', action: () => desktopCleanUp(), enabled: () => desktopIconsMovable() },
      { label: 'Clean Up By', enabled: () => desktopIconsMovable(), submenu: () => ARRANGE_LABELS.map(([k, l]) => ({ label: l, action: () => desktopCleanUp(k) })) },
      {
        label: 'Sort By', submenu: () => [
          { label: 'None', checked: () => useSettings.getState().desktopView.arrange === 'none', action: () => setArrange('none') },
          { separator: true },
          { label: 'Snap to Grid', checked: () => useSettings.getState().desktopView.arrange === 'grid', action: () => setArrange('grid') },
          { separator: true },
          ...ARRANGE_LABELS.map(([k, l]) => ({ label: l, checked: () => useSettings.getState().desktopView.arrange === k, action: () => setArrange(k) })),
        ],
      },
      { label: 'Show View Options', action: () => import('../apps/seeker/viewOptions').then((m) => m.openViewOptions('desktop')) },
  ];
}

function setArrange(a: ArrangeBy) {
  const s = useSettings.getState(); s.set('desktopView', { ...s.desktopView, arrange: a });
  if (a === 'grid') desktopCleanUp();
}
function desktopIconsMovable() { const a = useSettings.getState().desktopView.arrange; return a === 'none' || a === 'grid'; }
export function desktopCleanUp(by?: ArrangeBy) {
  const nodes = useFS.getState().nodes; const s = useSettings.getState();
  const list = [...(s.showHardDisksOnDesktop ? [nodes.root] : []), ...childrenOf(nodes, 'desktop')];
  const area = desktopArea();
  useFS.getState().setPositions(cleanUp(list, s.desktopView, area, nodes, true, by));
}

/** Arrow keys, Return (rename), ⌘O, Space (Quick Look) and type-to-select for icon views. */
export function handleIconKeys(e: React.KeyboardEvent, list: FsNode[], pos: Record<string, Pt>, sel: string[], setSel: (ids: string[]) => void, scope: string, winId: string | null) {
  const cmd = cmdDown(e.nativeEvent);
  if (e.key === 'Enter' && !cmd) {
    if (sel.length === 1) { e.preventDefault(); useUI.getState().set({ renaming: { id: sel[0], scope } }); }
    return;
  }
  if (e.key === ' ' && !cmd) { e.preventDefault(); quickLook(sel); return; }
  if (cmd && (e.key === 'ArrowDown' || e.key === 'o' || e.key === 'O')) { e.preventDefault(); if (sel.length) openItems(sel, winId); return; }
  if (e.key.startsWith('Arrow') && !cmd) {
    e.preventDefault();
    if (!list.length) return;
    const cur = sel.length ? pos[sel[sel.length - 1]] : null;
    if (!cur) { setSel([list[0].id]); return; }
    const dir = e.key;
    let best: FsNode | null = null; let bestD = Infinity;
    for (const n of list) {
      const p = pos[n.id]; if (!p || sel.includes(n.id) && sel.length === 1 && n.id === sel[0]) continue;
      const dx = p.x - cur.x, dy = p.y - cur.y;
      const ok = dir === 'ArrowRight' ? dx > 5 && Math.abs(dy) < 30 : dir === 'ArrowLeft' ? dx < -5 && Math.abs(dy) < 30 : dir === 'ArrowDown' ? dy > 5 && Math.abs(dx) < 40 : dy < -5 && Math.abs(dx) < 40;
      if (!ok) continue;
      const d = dx * dx + dy * dy; if (d < bestD) { bestD = d; best = n; }
    }
    if (best) setSel(e.shiftKey ? [...new Set([...sel, best.id])] : [best.id]);
    return;
  }
  if (e.key.length === 1 && !cmd && !e.altKey) {
    const w = window as any; const now = Date.now();
    w.__typeSel = now - (w.__typeSelT ?? 0) > 900 ? e.key.toLowerCase() : (w.__typeSel ?? '') + e.key.toLowerCase();
    w.__typeSelT = now;
    const hit = [...list].sort((a, b) => a.name.localeCompare(b.name)).find((n) => n.name.toLowerCase().startsWith(w.__typeSel));
    if (hit) setSel([hit.id]);
  }
}
void setSelection;
