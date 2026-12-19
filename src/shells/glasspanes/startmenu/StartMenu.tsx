import { toScreenLayer } from '../windows/GpWindow';
import { useEffect, useRef, useState } from 'react';
import { useGpUI } from '../gpUI';
import { useGP } from '../gpSettings';
import { useSettings } from '../../../core/settings';
import { useRecents } from '../../../core/recents';
import { useFS, inTrash, GAME_FILE_TYPES } from '../../../core/fs';
import { useUI } from '../../../ui/ui';
import { GpIcon } from '../icons/GpIcon';
import { Icon } from '../../fruitx/icons/Icon';
import { MenuList } from '../../../menus/MenuList';
import type { MenuItem } from '../../../menus/types';
import { gpLaunch, gpOpenNode, gpProgram, gpInfo } from '../system/gpActions';
import { gpName, gpIcon } from '../gpNames';
import { rectOf, toScreen } from '../../fruitx/screen';
import type { GpAppId } from '../../../wm/wm';
import { GP_VERSION } from '../../../core/version';
import { allGames } from '../../../games/registry';

const close = () => useGpUI.getState().set({ startOpen: false });
const PINNED: GpAppId[] = ['ruminator', 'scratchpad'];
const PROG_NAMES: Record<string, string> = { explorer: 'Pane Explorer', scratchpad: 'Scratchpad', ruminator: 'Internet Ruminator', cmdpanel: 'Command Panel', taskmgr: 'Task Manager', ...Object.fromEntries(Object.entries(GAME_FILE_TYPES).map(([id, t]) => [id, t.name])) };
const isGame = (id: string) => id in GAME_FILE_TYPES;

export function allProgramsMenu(): MenuItem[] {
  const run = (id: GpAppId) => () => { close(); gpLaunch(id); };
  return [
    { label: '&Accessories', icon: <GpIcon name="folder-programs" size={16} />, submenu: () => [
      { label: '&Scratchpad', icon: <GpIcon name="scratchpad" size={16} />, action: run('scratchpad') },
      { label: 'Pane &Explorer', icon: <GpIcon name="explorer" size={16} />, action: () => { close(); gpOpenNode('mycomputer', { newWindow: true }); } },
    ] },
    { label: '&Games', icon: <GpIcon name="folder-games" size={16} />, submenu: () => allGames().map((g) => ({ label: g.name, icon: <GpIcon name={g.id} size={16} />, action: run(g.id) })) },
    { label: '&Startup', icon: <GpIcon name="folder-programs" size={16} />, submenu: () => [{ label: '(Empty)', info: true }] },
    { separator: true },
    { label: '&Internet Ruminator', icon: <GpIcon name="ruminator" size={16} />, action: run('ruminator') },
    { label: '&Command Panel', icon: <GpIcon name="cmdpanel" size={16} />, action: run('cmdpanel') },
  ];
}
export function recentDocsMenu(): MenuItem[] {
  const nodes = useFS.getState().nodes;
  const docs = useRecents.getState().docs.filter((id) => nodes[id] && !inTrash(nodes, id)).slice(0, 15);
  if (!docs.length) return [{ label: '(Empty)', info: true }];
  return docs.map((id) => ({ label: gpName(nodes[id]), icon: <GpIcon name={gpIcon(nodes[id])} size={16} />, action: () => { close(); gpOpenNode(id); } }));
}
export function startItemMenu(id: GpAppId, pinned: boolean): MenuItem[] {
  return [
    { label: '&Open', action: () => { close(); gpLaunch(id); } },
    { separator: true },
    pinned ? { label: 'Remo&ve from This List', action: () => { if (id === 'ruminator') useGP.getState().set('startShowRuminator', false); else useGP.setState({ usage: { ...useGP.getState().usage, [id]: 0 } }); } }
      : { label: 'Remo&ve from This List', action: () => useGP.getState().set('usage' as any, { ...useGP.getState().usage, [id]: 0 } as any) },
    { separator: true },
    { label: 'P&roperties', action: () => { close(); void gpInfo(`${PROG_NAMES[id]} Properties`, isGame(id) ? `${PROG_NAMES[id]}\n\nA game from The Daily Folder.\nIt opens only its own files; today’s are in Tasks.` : `${PROG_NAMES[id]}\n\nGlassPanes RT ${GP_VERSION.label}\nPart of GlassPanes RT. Made for The Daily Folder.`, 'info'); } },
  ];
}

export function StartMenu() {
  const open = useGpUI((s) => s.startOpen);
  const s = useSettings();
  const g = useGP();
  const ref = useRef<HTMLDivElement>(null);
  const [sub, setSub] = useState<{ kind: 'all' | 'recent'; x: number; y: number } | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => {
    if (!open) { setSub(null); return; }
    const c = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.gp-startmenu, .gp-start, .menu')) close(); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !sub) { e.preventDefault(); close(); } };
    window.addEventListener('mousedown', c); window.addEventListener('keydown', k);
    return () => { window.removeEventListener('mousedown', c); window.removeEventListener('keydown', k); };
  }, [open, sub]);
  if (!open) return null;
  const pinned = PINNED.filter((p) => p !== 'ruminator' || g.startShowRuminator);
  const mfu = (Object.entries(g.usage) as [GpAppId, number][]).filter(([id, n]) => n > 0 && !pinned.includes(id) && gpProgram(id)).sort((a, b) => b[1] - a[1]).slice(0, g.startPrograms).map(([id]) => id);
  const run = (id: GpAppId) => { close(); gpLaunch(id); };
  const hoverSub = (kind: 'all' | 'recent') => (e: React.MouseEvent) => {
    const r = rectOf(e.currentTarget);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSub({ kind, x: r.x + r.w - 2, y: kind === 'all' ? r.y - 120 : r.y }), 300);
  };
  const leave = () => { if (timer.current) window.clearTimeout(timer.current); };
  const ctx = (id: GpAppId, isPinned: boolean) => (e: React.MouseEvent) => { e.preventDefault(); const p = toScreen(e.clientX, e.clientY); useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items: startItemMenu(id, isPinned) } }); };
  const pos = g.tbPosition;
  const style: React.CSSProperties = pos === 'top' ? { top: 30, bottom: 'auto' } : pos === 'left' ? { left: 120, bottom: 0 } : pos === 'right' ? { left: 'auto', right: 120, bottom: 0 } : { bottom: 30 * g.tbRows };
  return (
    <div className="gp-startmenu" ref={ref} style={style} onMouseDown={(e) => e.stopPropagation()}>
      <div className="gp-sm-head"><Icon name={`user-${s.picture}`} size={44} /><span>{s.fullName || s.username}</span></div>
      <div className="gp-sm-line" />
      <div className="gp-sm-cols">
        <div className="gp-sm-left">
          {pinned.map((id) => (
            <div key={id} className="gp-sm-item" onClick={() => run(id)} onContextMenu={ctx(id, true)} onMouseEnter={() => { leave(); setSub(null); }}>
              <GpIcon name={id} size={32} />
              {id === 'ruminator' ? <div><b>Internet</b><span className="sub">Internet Ruminator</span></div> : <b>{PROG_NAMES[id]}</b>}
            </div>
          ))}
          <div className="gp-sm-sep" />
          {mfu.map((id) => (
            <div key={id} className="gp-sm-item" onClick={() => run(id)} onContextMenu={ctx(id, false)} onMouseEnter={() => { leave(); setSub(null); }}><GpIcon name={id} size={32} /><span>{PROG_NAMES[id]}</span></div>
          ))}
          <div className="gp-sm-sep" />
          <div className={`gp-sm-item gp-sm-allprog ${sub?.kind === 'all' ? 'on' : ''}`} onMouseEnter={hoverSub('all')} onMouseLeave={leave} onClick={(e) => { const r = rectOf(e.currentTarget); setSub({ kind: 'all', x: r.x + r.w - 2, y: r.y - 120 }); }}>All Programs <span className="gp-sm-arrow">▶</span></div>
        </div>
        <div className="gp-sm-right">
          <div className="gp-sm-item" onClick={() => { close(); gpOpenNode('documents', { newWindow: true }); }} onMouseEnter={() => { leave(); setSub(null); }}><GpIcon name="folder-docs" size={24} /><b>My Documents</b></div>
          {g.startRecentDocs && <div className={`gp-sm-item ${sub?.kind === 'recent' ? 'on' : ''}`} onMouseEnter={hoverSub('recent')} onMouseLeave={leave}><GpIcon name="folder" size={24} /><b>My Recent Documents</b><span style={{ marginLeft: 'auto' }}>▶</span></div>}
          <div className="gp-sm-item" onClick={() => { close(); gpOpenNode('mycomputer', { newWindow: true }); }} onMouseEnter={() => { leave(); setSub(null); }}><GpIcon name="mycomputer" size={24} /><b>My Computer</b></div>
          <div className="gp-sm-sep" />
          <div className="gp-sm-item" onClick={() => run('cmdpanel')} onMouseEnter={() => { leave(); setSub(null); }}><GpIcon name="cmdpanel" size={24} /><span>Command Panel</span></div>
          <div className="gp-sm-sep" />
          <div className="gp-sm-item" onClick={() => { close(); import('../apps/help/gpHelp').then((m) => m.openGpHelp()); }} onMouseEnter={() => { leave(); setSub(null); }}><GpIcon name="help" size={24} /><span>Help and Support</span></div>
          <div className="gp-sm-item" onClick={() => { close(); import('../apps/explorer/explorerApp').then((m) => m.openSearch()); }} onMouseEnter={() => { leave(); setSub(null); }}><GpIcon name="search" size={24} /><span>Search</span></div>
          <div className="gp-sm-item" onClick={() => { close(); import('../dialogs/run').then((m) => m.openRun()); }} onMouseEnter={() => { leave(); setSub(null); }}><GpIcon name="run" size={24} /><span>Run...</span></div>
        </div>
      </div>
      <div className="gp-sm-foot">
        <button onClick={() => { close(); useGpUI.getState().set({ fade: 'logoff' }); }}><GpIcon name="key" size={24} />Log Off</button>
        <button onClick={() => { close(); useGpUI.getState().set({ fade: 'turnoff' }); }}><GpIcon name="power" size={24} />Turn Off Computer</button>
      </div>
      {sub && toScreenLayer(
        <div className="gp-menu-host">
          <MenuList key={sub.kind} items={sub.kind === 'all' ? allProgramsMenu() : recentDocsMenu()} x={sub.x} y={sub.y} variant="context" onClose={(r) => { setSub(null); if (r === 'action') close(); }} />
        </div>,
      )}
    </div>
  );
}
