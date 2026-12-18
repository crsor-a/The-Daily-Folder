import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { useWM, MENU_BAR_HEIGHT, rememberFrame, type Win } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useSettings } from '../../../core/settings';
import { windowType } from './registry';
import { toScreen } from '../screen';
import { minimizeWindow } from './minimize';
import { toggleZoom } from './zoom';
import { requestClose } from './close';
import { Icon } from '../icons/Icon';
import { iconForNode } from '../icons/nodeIcon';
import { useFS } from '../../../core/fs';

export function WindowFrame({ win }: { win: Win }) {
  const def = windowType(win.type);
  const keyWin = useWM((s) => s.keyWin);
  const active = useWM((s) => s.active);
  const hidden = useWM((s) => s.hidden);
  const sheet = useUI((s) => s.sheets[win.id]);
  const dblMin = useSettings((s) => s.dblClickMinimize);
  const ref = useRef<HTMLDivElement>(null);
  const [hoverLights, setHoverLights] = useState(false);
  const docNode = useFS((s) => (win.docId ? s.nodes[win.docId] : undefined));

  const isKey = keyWin === win.id;
  const appActive = win.app === 'system' || win.app === active;
  const isActive = win.panel ? appActive : isKey || (appActive && isMainOfApp(win));
  const isHidden = win.minimized || (win.app !== 'system' && hidden.includes(win.app as any)) || (win.panel && !appActive);
  const chrome = def?.chrome ?? 'titled';

  // give keyboard focus to the key window
  useEffect(() => {
    if (!isKey || isHidden) return;
    const el = ref.current; if (!el) return;
    if (!el.contains(document.activeElement)) {
      const target = el.querySelector<HTMLElement>('[data-autofocus]') ?? el.querySelector<HTMLElement>('.win-content');
      target?.focus({ preventScroll: true });
    }
  }, [isKey, isHidden]);

  if (!def) return null;
  const Comp = def.component;

  const onDragStart = (e: RPE) => {
    if (e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (t.closest('button, input, select, textarea, .no-drag, .traffic, .tbtn, .search, .popup')) return;
    if (!t.closest('[data-drag-region]')) return;
    const start = toScreen(e.clientX, e.clientY); const ox = win.x, oy = win.y;
    let moved = false;
    const move = (ev: PointerEvent) => {
      const p = toScreen(ev.clientX, ev.clientY);
      const dx = p.x - start.x, dy = p.y - start.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 2) return;
      moved = true;
      useWM.getState().update(win.id, { x: Math.round(ox + dx), y: Math.round(Math.max(MENU_BAR_HEIGHT, oy + dy)) });
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      const w = useWM.getState().wins.find((x) => x.id === win.id);
      if (moved && w?.props.rememberKey) rememberFrame(w.props.rememberKey, { x: w.x, y: w.y, w: w.w, h: w.h });
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };

  const onResizeStart = (edge: string) => (e: RPE) => {
    if (e.button !== 0 || !win.resizable) return;
    e.stopPropagation(); e.preventDefault();
    const start = toScreen(e.clientX, e.clientY);
    const o = { x: win.x, y: win.y, w: win.w, h: win.h };
    const move = (ev: PointerEvent) => {
      const p = toScreen(ev.clientX, ev.clientY); const dx = p.x - start.x, dy = p.y - start.y;
      let { x, y, w, h } = o;
      if (edge.includes('e')) w = Math.max(win.minW, o.w + dx);
      if (edge.includes('s')) h = Math.max(win.minH, o.h + dy);
      if (edge.includes('w')) { w = Math.max(win.minW, o.w - dx); x = o.x + (o.w - w); }
      if (edge.includes('n')) { const ny = Math.max(MENU_BAR_HEIGHT, o.y + dy); h = Math.max(win.minH, o.h - (ny - o.y)); y = o.y + (o.h - h); }
      useWM.getState().update(win.id, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), zoomed: null });
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      const w = useWM.getState().wins.find((x) => x.id === win.id);
      if (w?.props.rememberKey) rememberFrame(w.props.rememberKey, { x: w.x, y: w.y, w: w.w, h: w.h });
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };

  const z = win.panel ? 5000 + win.z : win.z;
  const small = chrome === 'panel' || chrome === 'hud';
  return (
    <div ref={ref} data-win-id={win.id}
      className={`window chrome-${chrome} ${isActive ? 'active-window' : 'inactive-window'} ${def.className ?? ''} type-${win.type}`}
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: z, display: isHidden ? 'none' : undefined }}
      onPointerDownCapture={() => { if (useWM.getState().keyWin !== win.id || !appActive) useWM.getState().focus(win.id); }}
      onPointerDown={onDragStart}>
      {chrome !== 'plain' && (
        <div className="titlebar" data-drag-region
          onDoubleClick={(e) => { if ((e.target as HTMLElement).closest('.traffic, button')) return; if (dblMin && !win.noMinimize && !small) minimizeWindow(win.id, e.shiftKey); }}>
          <div className={`traffic ${small ? 'small' : ''} ${hoverLights ? 'hover' : ''}`} onMouseEnter={() => setHoverLights(true)} onMouseLeave={() => setHoverLights(false)}>
            <button className={`tl close ${win.dirty ? 'dirty' : ''}`} title="" onClick={(e) => { e.stopPropagation(); requestClose(win.id, e.altKey); }}>
              <svg viewBox="0 0 12 12"><path d="M3.5 3.5 L8.5 8.5 M8.5 3.5 L3.5 8.5" /></svg>
            </button>
            {!small && (
              <>
                <button className="tl min" disabled={win.noMinimize} onClick={(e) => { e.stopPropagation(); minimizeWindow(win.id, e.shiftKey); }}>
                  <svg viewBox="0 0 12 12"><path d="M2.8 6 H9.2" /></svg>
                </button>
                <button className="tl zoom" disabled={win.noZoom || !win.resizable} onClick={(e) => { e.stopPropagation(); toggleZoom(win.id); }}>
                  <svg viewBox="0 0 12 12"><path d="M6 2.8 V9.2 M2.8 6 H9.2" /></svg>
                </button>
              </>
            )}
          </div>
          <div className="title" data-drag-region>
            {docNode && <span className="proxy-icon"><Icon name={iconForNode(docNode)} size={16} /></span>}
            {def.titleIcon?.(win)}
            <span className="title-text">{win.title}</span>
          </div>
          {def.toolbarPill && <button className="toolbar-pill" onClick={(e) => { e.stopPropagation(); def.toolbarPill!(win); }} />}
        </div>
      )}
      <div className="win-body">
        <Comp win={win} />
        {sheet && (
          <div className="sheet-host" style={{ top: 0 }}>
            <div className="sheet-blocker" />
            <div className="sheet" style={{ width: sheet.width }}>{sheet.render(() => useUI.getState().sheet(win.id, null))}</div>
          </div>
        )}
      </div>
      {win.resizable && !win.minimized && (
        <>
          {['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((edge) => (
            <div key={edge} className={`rz rz-${edge}`} onPointerDown={onResizeStart(edge)} />
          ))}
          {!def.bottomBar && chrome !== 'hud' && <div className="grip" onPointerDown={onResizeStart('se')} />}
        </>
      )}
    </div>
  );
}

function isMainOfApp(win: Win) {
  const st = useWM.getState();
  let best: Win | null = null;
  for (const w of st.wins) if (w.app === win.app && !w.panel && !w.minimized && (!best || w.z > best.z)) best = w;
  return best?.id === win.id && !st.wins.some((w) => w.id === st.keyWin && w.app === win.app && !w.panel && w.id !== win.id);
}

export function WindowLayer() {
  const wins = useWM((s) => s.wins);
  return <>{wins.map((w) => <WindowFrame key={w.id} win={w} />)}</>;
}
