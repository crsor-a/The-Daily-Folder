import { useEffect, useRef, useState } from 'react';
import { useWM, type Win } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useGP } from '../gpSettings';
import { useGpUI } from '../gpUI';
import { useDay } from '../../../core/day';
import { GpIcon } from '../icons/GpIcon';
import { gpWindowType } from '../windows/gpRegistry';
import { taskbarClick, cascade, tile, snapshotFrames, gpRestore, gpMinimize } from '../windows/gpWindows';
import { toScreen, rectOf } from '../../fruitx/screen';
import { longDate } from '../../../core/time';
import type { MenuItem } from '../../../menus/types';
import { gpOpenNode } from '../system/gpActions';

export function showDesktop() {
  const g = useGpUI.getState(); const wm = useWM.getState();
  if (g.minimizedAll) { g.minimizedAll.forEach((id) => wm.minimize(id, false)); g.set({ minimizedAll: null }); return; }
  const ids = wm.wins.filter((w) => !w.minimized && w.app !== 'system').map((w) => w.id);
  ids.forEach((id) => wm.minimize(id, true)); g.set({ minimizedAll: ids });
}

export function taskbarMenu(): MenuItem[] {
  const g = useGP.getState(); const ui = useGpUI.getState();
  return [
    { label: '&Cascade Windows', action: () => { ui.set({ undoArrange: snapshotFrames() }); cascade(); }, enabled: () => useWM.getState().wins.some((w) => !w.minimized) },
    { label: 'Tile Windows &Horizontally', action: () => { ui.set({ undoArrange: snapshotFrames() }); tile('h'); }, enabled: () => useWM.getState().wins.some((w) => !w.minimized) },
    { label: 'Tile Windows V&ertically', action: () => { ui.set({ undoArrange: snapshotFrames() }); tile('v'); }, enabled: () => useWM.getState().wins.some((w) => !w.minimized) },
    ...(ui.undoArrange ? [{ label: '&Undo Cascade/Tile', action: () => { ui.undoArrange!.forEach((r) => useWM.getState().update(r.id, { x: r.x, y: r.y, w: r.w, h: r.h })); ui.set({ undoArrange: null }); } } as MenuItem] : []),
    { label: ui.minimizedAll ? 'Show &Open Windows' : '&Show the Desktop', action: showDesktop },
    { separator: true },
    { label: 'Tas&k Manager', action: () => import('../apps/taskmgr/taskmgr').then((m) => m.openTaskManager()) },
    { separator: true },
    { label: '&Lock the Taskbar', checked: () => useGP.getState().tbLocked, action: () => g.set('tbLocked', !useGP.getState().tbLocked) },
    { label: 'P&roperties', action: () => import('../apps/cmdpanel/pages').then((m) => m.openTaskbarProps()) },
  ];
}

export function Taskbar() {
  const hat = useDay((d) => d.content?.seasonal?.seekerHat);
  const g = useGP();
  const wins = useWM((s) => s.wins);
  const keyWin = useWM((s) => s.keyWin);
  const startOpen = useGpUI((s) => s.startOpen);
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(!g.tbAutohide);
  const [width, setWidth] = useState(800);
  useEffect(() => setShown(!g.tbAutohide), [g.tbAutohide]);
  useEffect(() => {
    if (!g.tbAutohide) return;
    const mv = (e: MouseEvent) => {
      const p = toScreen(e.clientX, e.clientY); const { w, h } = useWM.getState().screen;
      const near = g.tbPosition === 'bottom' ? p.y > h - 4 : g.tbPosition === 'top' ? p.y < 4 : g.tbPosition === 'left' ? p.x < 4 : p.x > w - 4;
      if (near) setShown(true);
    };
    window.addEventListener('mousemove', mv); return () => window.removeEventListener('mousemove', mv);
  }, [g.tbAutohide, g.tbPosition]);
  useEffect(() => { const el = ref.current?.querySelector('.gp-tb-buttons'); if (!el) return; const ro = new ResizeObserver(() => setWidth((el as HTMLElement).clientWidth)); ro.observe(el); return () => ro.disconnect(); }, []);

  const list = wins.filter((w) => w.app !== 'system' || w.type === 'gp-taskmgr').sort((a, b) => a.createdAt - b.createdAt);
  const capacity = Math.max(1, Math.floor(width / 64) * g.tbRows);
  const grouped = g.tbGroup && list.length > capacity;
  const groups: { key: string; wins: Win[] }[] = [];
  for (const w of list) {
    const key = grouped ? String(w.app) : w.id;
    const gr = groups.find((x) => x.key === key); if (gr) gr.wins.push(w); else groups.push({ key, wins: [w] });
  }
  const onBgDown = (e: React.PointerEvent) => {
    if (g.tbLocked || e.button !== 0 || (e.target as HTMLElement).closest('.gp-tb-btn, .gp-start, .gp-tray')) return;
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointerup', up);
      const p = toScreen(ev.clientX, ev.clientY); const { w, h } = useWM.getState().screen;
      const d = { top: p.y, bottom: h - p.y, left: p.x, right: w - p.x };
      const pos = (Object.entries(d).sort((a, b) => a[1] - b[1])[0][0]) as 'top' | 'bottom' | 'left' | 'right';
      useGP.getState().set('tbPosition', pos);
    };
    window.addEventListener('pointerup', up);
  };
  return (
    <div ref={ref} className={`gp-taskbar pos-${g.tbPosition} rows-${g.tbRows} ${shown ? '' : 'hidden'} ${g.tbLocked ? '' : 'unlocked'}`}
      style={{ zIndex: g.tbOnTop ? 24000 : 5 }}
      onMouseLeave={() => { if (g.tbAutohide && !useGpUI.getState().startOpen) window.setTimeout(() => setShown(false), 500); }}
      onPointerDown={onBgDown}
      onContextMenu={(e) => { e.preventDefault(); if ((e.target as HTMLElement).closest('.gp-tb-btn')) return; const p = toScreen(e.clientX, e.clientY); useUI.getState().set({ contextMenu: { x: p.x, y: p.y - 200, items: taskbarMenu() } }); }}>
      <button className={`gp-start ${startOpen ? 'open' : ''}`} onMouseDown={(e) => { e.stopPropagation(); useGpUI.getState().set({ startOpen: !startOpen }); }}>
        <span className="gp-start-logo"><GpIcon name="logo" size={20} />{hat && <span className="gp-start-hat" />}</span><span className="gp-start-label">start</span>
      </button>
      <div className="gp-tb-buttons">
        {groups.map((gr) => {
          const w = gr.wins[0]; const def = gpWindowType(w.type);
          const active = gr.wins.some((x) => x.id === keyWin && !x.minimized);
          const many = gr.wins.length > 1;
          return (
            <div key={gr.key} data-tb-win={many ? undefined : w.id} className={`gp-tb-btn ${active ? 'active' : ''}`} style={{ flexBasis: 160 / g.tbRows }}
              onClick={(e) => {
                if (!many) { taskbarClick(w.id); return; }
                const r = rectOf(e.currentTarget);
                useUI.getState().set({ contextMenu: { x: r.x, y: r.y - gr.wins.length * 20 - 8, items: gr.wins.map((x) => ({ label: x.title, action: () => taskbarClick(x.id) })) } });
              }}
              onContextMenu={(e) => {
                e.preventDefault(); e.stopPropagation(); const p = toScreen(e.clientX, e.clientY);
                if (!many) {
                  useWM.getState().focus(w.id);
                  import('../windows/GpWindow').then((m) => useUI.getState().set({ contextMenu: { x: p.x, y: p.y - 150, items: m.systemMenu(w) } }));
                  return;
                }
                const items: MenuItem[] = [
                  { label: '&Restore All', action: () => gr.wins.forEach((x) => void gpRestore(x.id)) },
                  { label: 'Mi&nimize All', action: () => gr.wins.forEach((x) => void gpMinimize(x.id)) },
                  { separator: true },
                  { label: '&Close Group', action: () => import('../windows/gpWindows').then((m) => gr.wins.forEach((x) => void m.gpClose(x.id))) },
                ];
                useUI.getState().set({ contextMenu: { x: p.x, y: p.y - 100, items } });
              }}>
              <GpIcon name={def?.icon(w) ?? 'doc-generic'} size={16} />
              <span>{many ? (def ? (w.app === 'explorer' ? 'Pane Explorer' : w.title.split(' - ').pop()) : w.title) : w.title}</span>
              {many && <span className="gp-tb-count">{gr.wins.length}</span>}
            </div>
          );
        })}
      </div>
      <Tray />
    </div>
  );
}

function Tray() {
  const g = useGP();
  const seen = useDay((d) => d.lastSeenDay === d.today);
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = window.setInterval(() => setNow(new Date()), 15000); return () => window.clearInterval(t); }, []);
  const hideDay = g.tbHideInactive && seen && !expanded;
  let h = now.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  const tip = (text: string) => (e: React.MouseEvent) => { const p = toScreen(e.clientX, e.clientY); useGpUI.getState().set({ tooltip: { x: p.x - 60, y: p.y - 30, text } }); };
  const untip = () => useGpUI.getState().set({ tooltip: null });
  return (
    <div className="gp-tray">
      {g.tbHideInactive && seen && <span className="gp-tray-chevron" onClick={() => setExpanded(!expanded)} onMouseEnter={tip(expanded ? 'Hide' : 'Show hidden icons')} onMouseLeave={untip}>{expanded ? '›' : '‹'}</span>}
      {!hideDay && <span className="gp-tray-dayicon" onMouseEnter={tip('This day’s files')} onMouseLeave={untip} onClick={() => { untip(); useGpUI.getState().balloon({ title: useDay.getState().content?.notification ?? 'This day’s files are here.', text: 'Click here to open Local Disk (C:).', icon: 'info', anchor: 'tray', onClick: () => gpOpenNode('root', { newWindow: true }) }); }}><GpIcon name="tray" size={16} /></span>}
      {g.tbClock && <span className="gp-clock" onMouseEnter={tip(longDate(now))} onMouseLeave={untip}>{h}:{String(now.getMinutes()).padStart(2, '0')} {ap}</span>}
    </div>
  );
}
