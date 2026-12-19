import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { create } from 'zustand';
import { createPortal } from 'react-dom';
import { useWM, rememberFrame, type Win } from '../../../wm/wm';
import { MenuList, renderAccess } from '../../../menus/MenuList';
import type { MenuDef, MenuItem } from '../../../menus/types';
import { gpWindowType } from './gpRegistry';
import { toggleMaximize, gpMinimize, gpClose, frameOf, workArea } from './gpWindows';
import { GpIcon } from '../icons/GpIcon';
import { toScreen, rectOf } from '../../fruitx/screen';
import { useGpUI } from '../gpUI';
import { useGP } from '../gpSettings';

/** Menus render on the screen layer, not inside the (positioned) window. */
export function toScreenLayer(node: React.ReactNode) { const el = document.getElementById('fx-screen'); return el ? createPortal(node, el) : node; }

/** Which window's in-window menu is open (GlassPanes menus live inside windows). */
export const useGpMenu = create<{ open: { winId: string; menuId: string; kbd: boolean } | null; set: (o: { winId: string; menuId: string; kbd: boolean } | null) => void }>()((set) => ({ open: null, set: (open) => set({ open }) }));

export function systemMenu(win: Win): MenuItem[] {
  const max = !!win.props.maximized;
  return [
    { label: '&Restore', action: () => toggleMaximize(win.id), enabled: () => max || win.minimized },
    { label: '&Move', action: () => keyboardMove(win.id, 'move'), enabled: () => !max },
    { label: '&Size', action: () => keyboardMove(win.id, 'size'), enabled: () => !max && win.resizable },
    { label: 'Mi&nimize', action: () => void gpMinimize(win.id), enabled: () => !win.noMinimize },
    { label: 'Ma&ximize', action: () => toggleMaximize(win.id), enabled: () => !max && win.resizable && !win.noZoom },
    { separator: true },
    { label: '&Close', shortcut: 'Alt+F4', action: () => void gpClose(win.id) },
  ];
}
/** Window menu ▸ Move / Size: arrow keys move or size the window, Enter or Esc finishes. */
function keyboardMove(id: string, mode: 'move' | 'size') {
  const start = useWM.getState().wins.find((w) => w.id === id); if (!start) return;
  document.documentElement.classList.add(mode === 'move' ? 'gp-moving' : 'gp-sizing');
  const onKey = (e: KeyboardEvent) => {
    const w = useWM.getState().wins.find((x) => x.id === id); if (!w) return finish();
    e.preventDefault(); e.stopPropagation();
    const d = 10; const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0; const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
    if (mode === 'move') useWM.getState().update(id, { x: w.x + dx, y: Math.max(0, w.y + dy) });
    else useWM.getState().update(id, { w: Math.max(w.minW, w.w + dx), h: Math.max(w.minH, w.h + dy) });
    if (e.key === 'Escape') { useWM.getState().update(id, { x: start.x, y: start.y, w: start.w, h: start.h }); finish(); }
    if (e.key === 'Enter') finish();
  };
  const finish = () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('mousedown', finish, true); document.documentElement.classList.remove('gp-moving', 'gp-sizing'); };
  window.addEventListener('keydown', onKey, true); window.setTimeout(() => window.addEventListener('mousedown', finish, true), 0);
}

export function GpMenuBar({ win, defs }: { win: Win; defs: MenuDef[] }) {
  const open = useGpMenu((s) => s.open);
  const showAk = useGpUI((s) => s.showAccess);
  const hide = useGP((s) => s.hideUnderlines);
  const ref = useRef<HTMLDivElement>(null);
  const mine = open?.winId === win.id ? open : null;
  useEffect(() => {
    if (!mine) return;
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.gp-menubar-title, .menu')) useGpMenu.getState().set(null); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [mine?.menuId]);
  const def = mine ? defs.find((d) => d.id === mine.menuId) : null;
  const rect = (id: string) => { const el = ref.current?.querySelector(`[data-gpmenu="${id}"]`); return el ? rectOf(el) : { x: 0, y: 0, w: 0, h: 0 }; };
  const nav = (dir: -1 | 1) => { const i = defs.findIndex((d) => d.id === mine?.menuId); const n = defs[(i + dir + defs.length) % defs.length]; useGpMenu.getState().set({ winId: win.id, menuId: n.id, kbd: true }); };
  return (
    <div className={`gp-menubar ${showAk || !hide || mine?.kbd ? 'show-ak' : ''}`} ref={ref} onMouseDown={(e) => e.preventDefault()}>
      {defs.map((d) => (
        <div key={d.id} data-gpmenu={d.id} className={`gp-menubar-title ${mine?.menuId === d.id ? 'open' : ''}`}
          onMouseDown={(e) => { e.stopPropagation(); useWM.getState().focus(win.id); useGpMenu.getState().set(mine?.menuId === d.id ? null : { winId: win.id, menuId: d.id, kbd: false }); }}
          onMouseEnter={() => { if (mine && mine.menuId !== d.id) useGpMenu.getState().set({ winId: win.id, menuId: d.id, kbd: false }); }}>
          {renderAccess(d.title)}
        </div>
      ))}
      {def && toScreenLayer(
        <div className={`gp-menu-host ${showAk || !hide || mine?.kbd ? 'show-ak' : ''}`} onMouseDown={(e) => e.preventDefault()}>
          <MenuList key={def.id} items={def.items()} x={rect(def.id).x} y={rect(def.id).y + rect(def.id).h} keyboard={mine!.kbd} onNavigateBar={nav} onClose={() => useGpMenu.getState().set(null)} />
        </div>,
      )}
    </div>
  );
}

export function GpWindowFrame({ win }: { win: Win }) {
  const def = gpWindowType(win.type);
  const keyWin = useWM((s) => s.keyWin);
  const hidden = useWM((s) => s.hidden);
  useGP((s) => s.tbPosition + s.tbRows + String(s.tbAutohide));
  const ref = useRef<HTMLDivElement>(null);
  const [sysMenu, setSysMenu] = useState<{ x: number; y: number } | null>(null);
  const isKey = keyWin === win.id;
  const isHidden = win.minimized || (win.app !== 'system' && hidden.includes(win.app as any));
  useEffect(() => {
    if (!isKey || isHidden) return;
    const el = ref.current; if (!el) return;
    if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>('[data-autofocus]') ?? el.querySelector<HTMLElement>('.gp-content'))?.focus({ preventScroll: true });
  }, [isKey, isHidden]);
  useEffect(() => {
    const h = () => { if (useWM.getState().keyWin === win.id) { const r = ref.current?.querySelector('.gp-titlebar'); if (r) { const rr = rectOf(r); setSysMenu({ x: rr.x + 4, y: rr.y + rr.h }); } } };
    window.addEventListener('gp-sysmenu', h); return () => window.removeEventListener('gp-sysmenu', h);
  }, []);
  if (!def) return null;
  const Comp = def.component;
  const f = frameOf(win);
  const max = !!win.props.maximized;
  const chrome = def.chrome;

  const onDrag = (e: RPE) => {
    if (e.button !== 0 || max) return;
    if ((e.target as HTMLElement).closest('button, .gp-sysicon')) return;
    const p0 = toScreen(e.clientX, e.clientY); const ox = win.x, oy = win.y; let moved = false;
    const outline = !useGP.getState().dragContents;
    let ghost: HTMLDivElement | null = null;
    const mv = (ev: PointerEvent) => {
      const p = toScreen(ev.clientX, ev.clientY); const x = Math.round(ox + p.x - p0.x), y = Math.round(Math.max(0, oy + p.y - p0.y));
      if (!moved && Math.abs(p.x - p0.x) + Math.abs(p.y - p0.y) < 2) return; moved = true;
      if (outline) {
        if (!ghost) { ghost = document.createElement('div'); ghost.className = 'gp-zoomrect'; document.getElementById('fx-screen')!.appendChild(ghost); }
        Object.assign(ghost.style, { left: `${x}px`, top: `${y}px`, width: `${win.w}px`, height: `${win.h}px` });
      } else useWM.getState().update(win.id, { x, y });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      if (ghost) { const p = toScreen(ev.clientX, ev.clientY); ghost.remove(); useWM.getState().update(win.id, { x: Math.round(ox + p.x - p0.x), y: Math.round(Math.max(0, oy + p.y - p0.y)) }); }
      const w = useWM.getState().wins.find((x) => x.id === win.id);
      if (moved && w?.props.rememberKey) rememberFrame(w.props.rememberKey, { x: w.x, y: w.y, w: w.w, h: w.h });
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const onResize = (edge: string) => (e: RPE) => {
    if (e.button !== 0 || !win.resizable || max) return;
    e.stopPropagation(); e.preventDefault();
    const p0 = toScreen(e.clientX, e.clientY); const o = { x: win.x, y: win.y, w: win.w, h: win.h };
    const mv = (ev: PointerEvent) => {
      const p = toScreen(ev.clientX, ev.clientY); const dx = p.x - p0.x, dy = p.y - p0.y; let { x, y, w, h } = o;
      if (edge.includes('e')) w = Math.max(win.minW, o.w + dx); if (edge.includes('s')) h = Math.max(win.minH, o.h + dy);
      if (edge.includes('w')) { w = Math.max(win.minW, o.w - dx); x = o.x + o.w - w; }
      if (edge.includes('n')) { h = Math.max(win.minH, o.h - dy); y = o.y + o.h - h; }
      useWM.getState().update(win.id, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
    };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); const w = useWM.getState().wins.find((x) => x.id === win.id); if (w?.props.rememberKey) rememberFrame(w.props.rememberKey, { x: w.x, y: w.y, w: w.w, h: w.h }); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const menus = def.menus?.(win) ?? [];
  void workArea;
  return (
    <div ref={ref} data-win-id={win.id} className={`gp-window chrome-${chrome} ${isKey ? 'gp-active' : 'gp-inactive'} ${max ? 'gp-max' : ''} gptype-${win.type}`}
      style={{ left: f.x, top: f.y, width: f.w, height: f.h, zIndex: win.z, display: isHidden ? 'none' : undefined }}
      onPointerDownCapture={() => { if (useWM.getState().keyWin !== win.id) useWM.getState().focus(win.id); }}>
      <div className="gp-titlebar" onPointerDown={onDrag} onDoubleClick={(e) => { if (!(e.target as HTMLElement).closest('button') && win.resizable && def.maximizable !== false && chrome === 'main') toggleMaximize(win.id); }}>
        <span className="gp-sysicon" onMouseDown={(e) => { e.stopPropagation(); const r = rectOf(e.currentTarget); setSysMenu(sysMenu ? null : { x: r.x, y: r.y + r.h + 4 }); }} onDoubleClick={() => void gpClose(win.id)}>
          <GpIcon name={def.icon(win)} size={16} />
        </span>
        <span className="gp-title">{win.title}</span>
        <div className="gp-caption-btns">
          {chrome === 'main' && <button className="gp-cb min" disabled={win.noMinimize} onClick={() => void gpMinimize(win.id)} title="Minimize"><svg viewBox="0 0 10 10"><rect x="1" y="7" width="6" height="2" /></svg></button>}
          {chrome === 'main' && <button className="gp-cb max" disabled={!win.resizable || def.maximizable === false} onClick={() => toggleMaximize(win.id)} title={max ? 'Restore Down' : 'Maximize'}>
            {max ? <svg viewBox="0 0 10 10"><rect x="3" y="1" width="6" height="5" fill="none" strokeWidth="1.4" /><rect x="1" y="4" width="6" height="5" fill="none" strokeWidth="1.4" /></svg> : <svg viewBox="0 0 10 10"><rect x="1" y="1" width="8" height="8" fill="none" strokeWidth="1.6" /><rect x="1" y="1" width="8" height="2" /></svg>}
          </button>}
          {def.help && <button className="gp-cb help" title="Help" onClick={() => document.documentElement.classList.toggle('gp-whatsthis')}>?</button>}
          <button className="gp-cb close" onClick={() => void gpClose(win.id)} title="Close"><svg viewBox="0 0 10 10"><path d="M1.5 1.5 L8.5 8.5 M8.5 1.5 L1.5 8.5" strokeWidth="1.8" /></svg></button>
        </div>
      </div>
      <div className="gp-body">
        {menus.length > 0 && <GpMenuBar win={win} defs={menus} />}
        <Comp win={win} />
      </div>
      {win.resizable && !max && ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((edge) => <div key={edge} className={`gp-rz gp-rz-${edge}`} onPointerDown={onResize(edge)} />)}
      {sysMenu && toScreenLayer(
        <div className="gp-menu-host show-ak" onMouseDown={(e) => e.stopPropagation()}>
          <SysMenuCloser onClose={() => setSysMenu(null)} />
          <MenuList items={systemMenu(win)} x={sysMenu.x} y={sysMenu.y} variant="context" keyboard onClose={() => setSysMenu(null)} />
        </div>,
      )}
    </div>
  );
}
function SysMenuCloser({ onClose }: { onClose: () => void }) {
  useEffect(() => { const t = window.setTimeout(() => window.addEventListener('mousedown', onClose), 0); return () => { window.clearTimeout(t); window.removeEventListener('mousedown', onClose); }; }, []);
  return null;
}

export function GpWindowLayer() {
  const wins = useWM((s) => s.wins);
  return <>{wins.map((w) => <GpWindowFrame key={w.id} win={w} />)}</>;
}
