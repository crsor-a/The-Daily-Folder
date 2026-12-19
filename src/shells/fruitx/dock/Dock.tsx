import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '../../../core/storage';
import { useSettings } from '../../../core/settings';
import { useWM, APP_NAMES } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useFS, childrenOf, type AppId } from '../../../core/fs';
import { useDay } from '../../../core/day';
import { Icon } from '../icons/Icon';
import { NodeIcon, displayName } from '../desktop/FileIcon';
import { launchApp, quitApp, relaunchSeeker, openNode } from '../system/actions';
import { restoreWindow } from '../windows/minimize';
import { emptyTrash, trashCount } from '../system/fileops';
import { openAtLogin, setOpenAtLogin } from '../session/session';
import { toScreen, rectOf } from '../screen';
import type { MenuItem } from '../../../menus/types';
import { sortNodes } from '../system/iconLayout';

export const DEFAULT_DOCK: AppId[] = ['seeker', 'sahara', 'intext', 'sysprefs'];
interface DockStore { apps: AppId[]; stackSort: 'name' | 'modified' | 'kind'; set(p: Partial<DockStore>): void }
export const useDockStore = create<DockStore>()(persist((set) => ({ apps: [...DEFAULT_DOCK], stackSort: 'modified', set: (p) => set(p) }), { name: 'dock', storage: persistStorage }));

type Item = { kind: 'app'; app: AppId } | { kind: 'sep' } | { kind: 'win'; id: string } | { kind: 'stack' } | { kind: 'trash' };

export function Dock() {
  const s = useSettings();
  const pinned = useDockStore((d) => d.apps);
  const running = useWM((w) => w.running);
  const launching = useWM((w) => w.launching);
  const hidden = useWM((w) => w.hidden);
  const wins = useWM((w) => w.wins);
  const thumbs = useUI((u) => u.thumbs);
  const drag = useUI((u) => u.drag);
  const stackOpen = useUI((u) => u.stackOpen);
  const bouncing = useUI((u) => u.bouncing);
  const hat = useDay((d) => d.content?.seasonal?.seekerHat);
  const [mouse, setMouse] = useState<number | null>(null);
  const [hover, setHover] = useState<number>(-1);
  const [shown, setShown] = useState(!s.dockAutohide);
  const hideTimer = useRef<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const vertical = s.dockPosition !== 'bottom';

  useEffect(() => { setShown(!s.dockAutohide); }, [s.dockAutohide]);
  useEffect(() => {
    if (!s.dockAutohide) return;
    const onMove = (e: MouseEvent) => {
      const p = toScreen(e.clientX, e.clientY); const { w, h } = useWM.getState().screen;
      const near = s.dockPosition === 'bottom' ? p.y > h - 4 : s.dockPosition === 'left' ? p.x < 4 : p.x > w - 4;
      if (near) { if (hideTimer.current) window.clearTimeout(hideTimer.current); setShown(true); }
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [s.dockAutohide, s.dockPosition]);

  const items: Item[] = [
    ...pinned.map((a) => ({ kind: 'app', app: a }) as Item),
    ...(running as AppId[]).filter((a) => !pinned.includes(a)).map((a) => ({ kind: 'app', app: a }) as Item),
    { kind: 'sep' },
    ...wins.filter((w) => w.minimized).sort((a, b) => a.createdAt - b.createdAt).map((w) => ({ kind: 'win', id: w.id }) as Item),
    { kind: 'stack' }, { kind: 'trash' },
  ];

  const base = s.dockSize; const mag = s.dockMagnify ? Math.max(s.dockMagSize, base) : base;
  const sizes: number[] = [];
  // magnification: positions are computed from un-magnified centres so the falloff is stable
  let acc = 8; const centres: number[] = [];
  items.forEach((it) => { const w = it.kind === 'sep' ? 14 : base + 4; centres.push(acc + w / 2); acc += w; });
  items.forEach((it, i) => {
    if (it.kind === 'sep') { sizes.push(base); return; }
    if (mouse == null || !s.dockMagnify) { sizes.push(base); return; }
    const d = Math.abs(mouse - centres[i]); const range = base * 2.6;
    const f = d < range ? Math.cos((d / range) * (Math.PI / 2)) : 0;
    sizes.push(base + (mag - base) * f * f);
  });

  const onMove = (e: React.MouseEvent) => {
    const r = ref.current!.getBoundingClientRect(); const p = toScreen(e.clientX, e.clientY); const o = toScreen(r.left, r.top);
    const total = acc + 8; const actual = vertical ? r.height : r.width;
    const scale = actual / Math.max(1, (vertical ? ref.current!.offsetHeight : ref.current!.offsetWidth));
    const along = vertical ? (p.y - o.y) : (p.x - o.x);
    // map pointer back into un-magnified space
    const offset = ((vertical ? ref.current!.offsetHeight : ref.current!.offsetWidth) - total) / 2;
    setMouse(along / (scale || 1) - offset);
  };
  const onLeave = () => {
    setMouse(null); setHover(-1);
    if (s.dockAutohide && !useUI.getState().contextMenu) { if (hideTimer.current) window.clearTimeout(hideTimer.current); hideTimer.current = window.setTimeout(() => setShown(false), 500); }
  };

  const menuAt = (e: React.MouseEvent, items: MenuItem[]) => {
    e.preventDefault(); e.stopPropagation();
    const el = (e.currentTarget as HTMLElement).querySelector('.dock-icon-img') ?? e.currentTarget;
    const r = rectOf(el);
    const x = s.dockPosition === 'bottom' ? r.x + r.w / 2 - 80 : s.dockPosition === 'left' ? r.x + r.w + 10 : r.x - 200;
    const y = s.dockPosition === 'bottom' ? r.y - 10 - menuHeight(items) : r.y;
    useUI.getState().set({ contextMenu: { x, y: Math.max(26, y), items }, menuOpen: null });
  };

  const trashFull = useFS((f) => Object.values(f.nodes).some((n) => n.parent === 'trash'));
  return (
    <>
    <div className={`dock dock-${s.dockPosition} ${shown ? '' : 'dock-hidden'}`}>
      <div className={`dock-shelf ${vertical ? 'vertical' : ''}`} ref={ref} onMouseMove={onMove} onMouseLeave={onLeave}
        style={vertical ? { height: acc + 8, width: base + 16 } : { width: acc + 8, height: base + 16 }}>
        <div className="dock-glass" />
        <div className="dock-items">
          {items.map((it, i) => {
            const sz = sizes[i];
            if (it.kind === 'sep') return <div key="sep" className="dock-sep" style={vertical ? { height: 14, width: base } : { width: 14, height: base }} />;
            const k = it.kind === 'app' ? it.app : it.kind === 'win' ? it.id : it.kind;
            const common = { i, sz, hover: hover === i, onEnter: () => setHover(i) };
            if (it.kind === 'app') {
              const app = it.app; const isRunning = running.includes(app);
              const appWins = wins.filter((w) => w.app === app && !w.panel);
              return (
                <DockTile key={k} {...common} label={APP_NAMES[app]} running={isRunning} bouncing={launching.includes(app) || bouncing.includes(app)} drop={app === 'intext' ? 'app:intext' : undefined} dropOn={drag?.target === 'app:intext' && app === 'intext'}
                  onClick={(e) => {
                    if (isRunning && appWins.length && appWins.every((w) => w.minimized)) { const last = [...appWins].sort((a, b) => b.createdAt - a.createdAt)[0]; restoreWindow(last.id, e.shiftKey); useWM.getState().activate(app); return; }
                    launchApp(app);
                  }}
                  onMenu={(e) => menuAt(e, dockAppMenu(app, isRunning, hidden.includes(app)))}>
                  <Icon name={app === 'sysprefs' ? 'sysprefs' : app} size={Math.round(sz)} />
                  {app === 'seeker' && hat && <span className="seasonal-hat" />}
                </DockTile>
              );
            }
            if (it.kind === 'win') {
              const w = wins.find((x) => x.id === it.id)!;
              return (
                <DockTile key={k} {...common} label={w.title} dataWin={w.id} onClick={(e) => restoreWindow(w.id, e.shiftKey)} onMenu={(e) => e.preventDefault()}>
                  <div className="dock-thumb" style={{ width: sz, height: sz }}>
                    {thumbs[w.id] ? <img src={thumbs[w.id]} alt="" /> : <div className="dock-thumb-blank" />}
                    <span className="dock-thumb-badge"><Icon name={w.app === 'system' ? 'cornucopia' : w.app === 'sysprefs' ? 'sysprefs' : w.app} size={Math.round(sz * 0.4)} /></span>
                  </div>
                </DockTile>
              );
            }
            if (it.kind === 'stack') {
              return (
                <DockTile key={k} {...common} label="Downloads" drop="folder:downloads" dropOn={drag?.target === 'folder:downloads'}
                  onClick={() => useUI.getState().set({ stackOpen: !stackOpen, contextMenu: null })}
                  onMenu={(e) => menuAt(e, stackMenu())}>
                  <StackIcon size={sz} />
                </DockTile>
              );
            }
            return (
              <DockTile key={k} {...common} label="Trash" drop="trash" dropOn={drag?.target === 'trash'}
                onClick={() => openNode('trash', { newWindow: true })}
                onMenu={(e) => menuAt(e, trashMenu())}>
                <Icon name={trashFull ? 'trash-full' : 'trash-empty'} size={Math.round(sz)} />
              </DockTile>
            );
          })}
        </div>
      </div>
    </div>
    {stackOpen && <StackFan />}
    </>
  );
}

function menuHeight(items: MenuItem[]) { return items.reduce((a, i) => a + (i.separator ? 12 : 19), 10); }

function DockTile(p: { i: number; sz: number; hover: boolean; label: string; running?: boolean; bouncing?: boolean; dataWin?: string; drop?: string; dropOn?: boolean; onEnter: () => void; onClick: (e: React.MouseEvent) => void; onMenu: (e: React.MouseEvent) => void; children: React.ReactNode }) {
  const pos = useSettings((s) => s.dockPosition);
  const holdTimer = useRef<number | null>(null);
  return (
    <div className={`dock-item ${p.bouncing ? 'bouncing' : ''} ${p.dropOn ? 'drop-on' : ''}`} data-drop={p.drop} data-dock-win={p.dataWin}
      style={pos === 'bottom' ? { width: p.sz + 4 } : { height: p.sz + 4 }}
      onMouseEnter={p.onEnter}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        const ev = { ...e, preventDefault: () => {}, stopPropagation: () => {}, currentTarget: e.currentTarget } as unknown as React.MouseEvent;
        holdTimer.current = window.setTimeout(() => { holdTimer.current = -1; p.onMenu(ev); }, 650);
      }}
      onMouseUp={() => { if (holdTimer.current && holdTimer.current > 0) window.clearTimeout(holdTimer.current); }}
      onClick={(e) => { if (holdTimer.current === -1) { holdTimer.current = null; return; } p.onClick(e); }}
      onContextMenu={p.onMenu}>
      {p.hover && !useUI.getState().stackOpen && <div className={`dock-label dock-label-${pos}`}>{p.label}</div>}
      <div className="dock-icon-img" style={{ width: p.sz, height: p.sz }}>{p.children}</div>
      {p.running && <span className="dock-dot" />}
    </div>
  );
}

export function dockAppMenu(app: AppId, isRunning: boolean, isHidden: boolean): MenuItem[] {
  const wm = useWM.getState();
  const wins = wm.wins.filter((w) => w.app === app && !w.panel);
  const opts: MenuItem = {
    label: 'Options', submenu: () => [
      { label: 'Keep in Dock', checked: () => useDockStore.getState().apps.includes(app), action: () => toggleKeep(app), enabled: () => app !== 'seeker' },
      { label: 'Open at Login', checked: () => openAtLogin().includes(app), action: () => setOpenAtLogin(app, !openAtLogin().includes(app)), enabled: () => app !== 'seeker' },
      { label: 'Show in Seeker', action: () => import('../apps/seeker/commands').then((m) => app === 'seeker' ? openNode('root', { newWindow: true }) : m.revealInSeeker({ sahara: 'app-sahara', intext: 'app-intext', sysprefs: 'app-sysprefs' }[app as 'sahara']!)) },
    ],
  };
  const items: MenuItem[] = [];
  if (wins.length) {
    for (const w of wins) items.push({ label: w.title || 'Untitled', checked: () => (w.minimized ? 'diamond' : wm.keyWin === w.id), action: () => { if (w.minimized) restoreWindow(w.id); else useWM.getState().focus(w.id); } });
    items.push({ separator: true });
  }
  items.push(opts, { separator: true });
  if (isRunning) {
    items.push({ label: 'Show All Windows', action: () => { wins.filter((w) => w.minimized).forEach((w) => restoreWindow(w.id)); useWM.getState().activate(app); }, enabled: () => wins.length > 0 });
    items.push(isHidden ? { label: 'Show', action: () => { useWM.getState().unhide(app); useWM.getState().activate(app); } } : { label: 'Hide', action: () => useWM.getState().hide(app) });
    if (app === 'seeker') items.push({ label: 'Relaunch', optionOnly: true, action: relaunchSeeker });
    else items.push({ label: 'Quit', action: () => void quitApp(app), alternate: { label: 'Force Quit', action: () => useWM.getState().quit(app) } });
  } else {
    items.push({ label: 'Open', action: () => launchApp(app) });
  }
  return items;
}

function toggleKeep(app: AppId) {
  const d = useDockStore.getState();
  d.set({ apps: d.apps.includes(app) ? d.apps.filter((a) => a !== app) : [...d.apps, app] });
}

export function trashMenu(): MenuItem[] {
  return [
    { label: 'Open', action: () => openNode('trash', { newWindow: true }) },
    { separator: true },
    { label: 'Empty Trash', action: () => void emptyTrash(), enabled: () => trashCount() > 0 },
  ];
}
export function stackMenu(): MenuItem[] {
  const d = useDockStore.getState();
  return [
    { label: 'Sort by', submenu: () => [
      { label: 'Name', checked: () => useDockStore.getState().stackSort === 'name', action: () => d.set({ stackSort: 'name' }) },
      { label: 'Date Modified', checked: () => useDockStore.getState().stackSort === 'modified', action: () => d.set({ stackSort: 'modified' }) },
      { label: 'Kind', checked: () => useDockStore.getState().stackSort === 'kind', action: () => d.set({ stackSort: 'kind' }) },
    ] },
    { separator: true },
    { label: 'Open “Downloads”', action: () => openNode('downloads', { newWindow: true }) },
  ];
}

function StackIcon({ size }: { size: number }) {
  const nodes = useFS((f) => f.nodes);
  const sort = useDockStore((d) => d.stackSort);
  const kids = sortNodes(childrenOf(nodes, 'downloads'), sort, nodes).slice(0, 3);
  if (!kids.length) return <Icon name="folder-downloads" size={Math.round(size)} />;
  return (
    <div className="stack-icon" style={{ width: size, height: size }}>
      {kids.reverse().map((k, i) => <span key={k.id} style={{ transform: `rotate(${(i - 1) * 6}deg) translateY(${-i * 3}px)` }}><NodeIcon node={k} size={Math.round(size * 0.9)} /></span>)}
    </div>
  );
}

function StackFan() {
  const nodes = useFS((f) => f.nodes);
  const sort = useDockStore((d) => d.stackSort);
  const pos = useSettings((s) => s.dockPosition);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const el = document.querySelector('[data-drop="folder:downloads"] .dock-icon-img');
    if (el) { const r = rectOf(el); setAnchor({ x: r.x + r.w / 2, y: pos === 'bottom' ? r.y : r.y + r.h / 2 }); }
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.stack-fan, [data-drop="folder:downloads"]')) useUI.getState().set({ stackOpen: false }); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);
  const kids = sortNodes(childrenOf(nodes, 'downloads'), sort, nodes).slice(0, 12);
  if (!anchor) return null;
  const close = () => useUI.getState().set({ stackOpen: false });
  const vertical = pos !== 'bottom';
  const entries = [...kids.map((k) => ({ id: k.id, label: displayName(k), node: k })), { id: '__open', label: 'Open in Seeker', node: null }];
  return (
    <div className="stack-fan" style={vertical ? { left: pos === 'left' ? anchor.x + 40 : anchor.x - 240, top: anchor.y - entries.length * 26 } : { left: anchor.x - 40, top: anchor.y - 12 }}>
      {entries.map((e, i) => {
        const n = entries.length - 1 - i;
        const curve = vertical ? 0 : Math.pow(n, 1.6) * 2.2;
        const rot = vertical ? 0 : -n * 2.2;
        return (
          <div key={e.id} className="stack-fan-item" style={{ transform: vertical ? `translateY(${i * 52}px)` : `translate(${curve}px, ${-(n + 1) * 52}px) rotate(${rot}deg)`, animationDelay: `${n * 18}ms` }}
            onClick={() => { close(); if (e.node) openNode(e.node.id); else openNode('downloads', { newWindow: true }); }}>
            {!vertical && <span className="stack-fan-label">{e.label}</span>}
            {e.node ? <NodeIcon node={e.node} size={46} /> : <span className="stack-open-arrow">➜</span>}
            {vertical && <span className="stack-fan-label">{e.label}</span>}
          </div>
        );
      })}
    </div>
  );
}
