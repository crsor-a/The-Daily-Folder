import { useEffect, useRef, useState } from 'react';
import { useWM, APP_NAMES, type Win, type ProgId } from '../../../../wm/wm';
import { registerGpWindow, gpWindowType } from '../../windows/gpRegistry';
import { registerGpProgram, gpInfo, gpAsk } from '../../system/gpActions';
import { gpOpen, gpClose, gpRestore } from '../../windows/gpWindows';
import { GpIcon } from '../../icons/GpIcon';
import type { MenuDef } from '../../../../menus/types';
import { Tabs } from '../explorer/props';
import { openRun } from '../../dialogs/run';
import { gpTurnOff, gpLogOff, gpStandBy } from '../../session/gpSession';

// "Activity": pointer movement and page loads nudge the CPU graph so it moves with real use.
let activity = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', () => { activity = Math.min(60, activity + 0.6); }, { passive: true });
  window.addEventListener('keydown', () => { activity = Math.min(60, activity + 2); }, { passive: true });
}
const SYSTEM_PROCS: [string, string, number][] = [['System Idle Process', 'SYSTEM', 16], ['glass.sys', 'SYSTEM', 212], ['tabbyd.exe', 'SYSTEM', 1840], ['csrss.exe', 'SYSTEM', 3080], ['winlogon.exe', 'SYSTEM', 2512]];
const PROC_EXE: Record<string, string> = { explorer: 'explorer.exe', scratchpad: 'scratchpad.exe', ruminator: 'ruminator.exe', cmdpanel: 'cmdpanel.exe', taskmgr: 'taskmgr.exe' };
const PROC_MEM: Record<string, number> = { explorer: 21340, scratchpad: 2860, ruminator: 18920, cmdpanel: 4120, taskmgr: 3480 };

export function openTaskManager(tab?: string) {
  const ex = useWM.getState().wins.find((w) => w.type === 'gp-taskmgr');
  if (ex) { if (ex.minimized) void gpRestore(ex.id); useWM.getState().focus(ex.id); if (tab) useWM.getState().setProps(ex.id, { tab }); return ex.id; }
  return gpOpen({ type: 'gp-taskmgr', app: 'taskmgr', title: 'GlassPanes Task Manager', w: 400, h: 440, minW: 340, minH: 340, props: { tab: tab ?? 'Applications', sel: null }, remember: 'gp-taskmgr' });
}
const appWins = () => useWM.getState().wins.filter((w) => w.app !== 'system' && w.type !== 'gp-taskmgr' && gpWindowType(w.type)?.chrome === 'main');

/** End Task: closes immediately. Unsaved work is lost, true to life. */
export function endTask(id: string) {
  const w = useWM.getState().wins.find((x) => x.id === id); if (!w) return;
  useWM.getState().destroy(id);
  if (!useWM.getState().wins.some((x) => x.app === w.app)) useWM.getState().quit(w.app as ProgId);
}

function useTicker(ms: number) { const [, setN] = useState(0); useEffect(() => { const t = window.setInterval(() => setN((n) => n + 1), ms); return () => window.clearInterval(t); }, [ms]); }
const history: number[] = Array(60).fill(2); const pfHistory: number[] = Array(60).fill(120);
let lastSample = 0;
function sample() {
  const now = Date.now(); if (now - lastSample < 900) return; lastSample = now;
  const cpu = Math.max(1, Math.min(100, Math.round(2 + activity + Math.random() * 4)));
  activity *= 0.55;
  history.push(cpu); history.shift();
  const pf = 110 + useWM.getState().wins.length * 9 + Math.round(Math.random() * 3);
  pfHistory.push(pf); pfHistory.shift();
}
function Graph({ data, max, color = '#00ff00' }: { data: number[]; max: number; color?: string }) {
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 200},${80 - (v / max) * 78}`).join(' ');
  return (
    <svg className="gp-graph" viewBox="0 0 200 80" preserveAspectRatio="none">
      {Array.from({ length: 8 }, (_, i) => <line key={'v' + i} x1={i * 25} y1="0" x2={i * 25} y2="80" stroke="#008040" strokeWidth=".5" />)}
      {Array.from({ length: 6 }, (_, i) => <line key={'h' + i} x1="0" y1={i * 16} x2="200" y2={i * 16} stroke="#008040" strokeWidth=".5" />)}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}
function Meter({ v, max, label }: { v: number; max: number; label: string }) {
  const n = Math.round((v / max) * 20);
  return <div className="gp-meter"><div className="bars">{Array.from({ length: 20 }, (_, i) => <i key={i} className={19 - i < n ? 'on' : ''} />)}</div><div className="lbl">{label}</div></div>;
}

function TaskMgrWindow({ win }: { win: Win }) {
  useTicker(1000); sample();
  const wins = useWM((s) => s.wins);
  const running = useWM((s) => s.running);
  const tab: string = win.props.tab;
  const sel: string | null = win.props.sel;
  const setSel = (s: string | null) => useWM.getState().setProps(win.id, { sel: s });
  const apps = appWins();
  const cpu = history[history.length - 1];
  const procs = [...SYSTEM_PROCS.map(([n, u, pid]) => ({ name: n, user: u, pid, cpu: n === 'System Idle Process' ? 100 - cpu : Math.random() < 0.15 ? 1 : 0, mem: n === 'System Idle Process' ? 16 : 1200 + pid % 900, prog: null as string | null, note: n === 'tabbyd.exe' ? 'Fruit X Tabby helper, sleeping' : '' })),
    ...running.filter((r) => PROC_EXE[r]).map((r, i) => ({ name: PROC_EXE[r], user: 'User', pid: 400 + i * 116, cpu: r === 'taskmgr' ? Math.min(cpu, 2) : Math.random() < 0.3 ? Math.round(Math.random() * Math.max(1, cpu / 3)) : 0, mem: PROC_MEM[r] + wins.filter((w) => w.app === r).length * 1400, prog: r, note: '' }))];
  void wins;
  return (
    <div className="gp-taskmgr">
      <Tabs tabs={['Applications', 'Processes', 'Performance']} active={tab} onChange={(t) => useWM.getState().setProps(win.id, { tab: t, sel: null })} />
      <div className="gp-tabpage">
        {tab === 'Applications' && <>
          <div className="gp-list gp-scroll gp-tm-list">
            <table className="gp-details small"><thead><tr><th style={{ width: '70%' }}>Task</th><th>Status</th></tr></thead>
              <tbody>{apps.map((w) => <tr key={w.id} className={sel === w.id ? 'sel' : ''} onClick={() => setSel(w.id)} onDoubleClick={() => { useWM.getState().focus(w.id); }}><td><span className="gp-dname"><GpIcon name={gpWindowType(w.type)?.icon(w) ?? 'doc-generic'} size={16} />{w.title}</span></td><td>Running</td></tr>)}</tbody>
            </table>
          </div>
          <div className="gp-btnrow">
            <button className="gp-btn" disabled={!sel || !apps.some((w) => w.id === sel)} onClick={() => { if (sel) { endTask(sel); setSel(null); } }}><u>E</u>nd Task</button>
            <button className="gp-btn" disabled={!sel || !apps.some((w) => w.id === sel)} onClick={() => { const w = apps.find((x) => x.id === sel); if (w) { if (w.minimized) void gpRestore(w.id); useWM.getState().focus(w.id); } }}><u>S</u>witch To</button>
            <button className="gp-btn" onClick={openRun}><u>N</u>ew Task...</button>
          </div>
        </>}
        {tab === 'Processes' && <>
          <div className="gp-list gp-scroll gp-tm-list">
            <table className="gp-details small"><thead><tr><th>Image Name</th><th>User Name</th><th>CPU</th><th>Mem Usage</th></tr></thead>
              <tbody>{procs.map((p) => <tr key={p.name} className={sel === p.name ? 'sel' : ''} title={p.note} onClick={() => setSel(p.name)}><td>{p.name}</td><td>{p.user}</td><td>{String(p.cpu).padStart(2, '0')}</td><td>{p.mem.toLocaleString()} K</td></tr>)}</tbody>
            </table>
          </div>
          <div className="gp-btnrow">
            <button className="gp-btn" disabled={!sel} onClick={async () => {
              const p = procs.find((x) => x.name === sel); if (!p) return;
              if (!p.prog) { await gpInfo('Unable to Terminate Process', 'The operation could not be completed.\n\nThis is a critical system process. Task Manager cannot end this process.', 'error'); return; }
              const r = await gpAsk({ title: 'Task Manager Warning', kind: 'warning', message: 'WARNING: Terminating a process can cause undesired results including loss of data and system instability. The process will not be given the chance to save its state or data before it is terminated. Are you sure you want to terminate the process?', buttons: ['Yes', 'No'], defaultIndex: 1, cancelIndex: 1 });
              if (r !== 'Yes') return;
              if (p.prog === 'explorer') { useWM.getState().wins.filter((w) => w.app === 'explorer').forEach((w) => endTask(w.id)); return; }
              useWM.getState().wins.filter((w) => w.app === p.prog).forEach((w) => endTask(w.id));
              setSel(null);
            }}><u>E</u>nd Process</button>
          </div>
        </>}
        {tab === 'Performance' && <div className="gp-tm-perf">
          <div className="gp-tm-row"><fieldset className="gp-group"><legend>CPU Usage</legend><Meter v={cpu} max={100} label={`${cpu} %`} /></fieldset><fieldset className="gp-group grow"><legend>CPU Usage History</legend><Graph data={history} max={100} /></fieldset></div>
          <div className="gp-tm-row"><fieldset className="gp-group"><legend>PF Usage</legend><Meter v={pfHistory[59]} max={400} label={`${pfHistory[59]} MB`} /></fieldset><fieldset className="gp-group grow"><legend>Page File Usage History</legend><Graph data={pfHistory} max={400} color="#ffff00" /></fieldset></div>
          <div className="gp-tm-totals">
            <fieldset className="gp-group"><legend>Totals</legend>Handles {(3200 + procs.length * 211).toLocaleString()}<br />Threads {procs.length * 14}<br />Processes {procs.length}</fieldset>
            <fieldset className="gp-group"><legend>Physical Memory (K)</legend>Total 262,144<br />Available {(262144 - pfHistory[59] * 900).toLocaleString()}<br />System Cache 61,220</fieldset>
          </div>
        </div>}
      </div>
      <div className="gp-statusbar"><div>Processes: {procs.length}</div><div>CPU Usage: {cpu}%</div><div>Commit Charge: {pfHistory[59]}M / 633M</div></div>
    </div>
  );
}

function menus(win: Win): MenuDef[] {
  return [
    { id: 'file', title: '&File', items: () => [
      { label: '&New Task (Run...)', action: openRun },
      { separator: true },
      { label: 'E&xit Task Manager', action: () => void gpClose(win.id) },
    ] },
    { id: 'options', title: '&Options', items: () => [
      { label: '&Always On Top', checked: () => !!win.props.onTop, action: () => useWM.getState().setProps(win.id, { onTop: !win.props.onTop }) },
    ] },
    { id: 'view', title: '&View', items: () => [
      { label: '&Refresh Now', shortcut: 'F5', action: () => { lastSample = 0; useWM.getState().setProps(win.id, { tick: Date.now() }); } },
    ] },
    { id: 'windows', title: '&Windows', items: () => [
      { label: '&Cascade', action: () => import('../../windows/gpWindows').then((m) => m.cascade()) },
      { label: 'Tile &Horizontally', action: () => import('../../windows/gpWindows').then((m) => m.tile('h')) },
      { label: 'Tile &Vertically', action: () => import('../../windows/gpWindows').then((m) => m.tile('v')) },
    ] },
    { id: 'shutdown', title: 'Sh&ut Down', items: () => [
      { label: '&Stand By', action: () => gpStandBy() },
      { label: 'T&urn Off', action: () => void gpTurnOff(false) },
      { label: '&Restart', action: () => void gpTurnOff(true) },
      { label: '&Log Off', action: () => void gpLogOff() },
    ] },
    { id: 'help', title: '&Help', items: () => [
      { label: 'Task Manager &Help Topics', action: () => import('../help/gpHelp').then((m) => m.openGpHelp('taskmgr')) },
      { separator: true },
      { label: '&About Task Manager', action: () => import('../help/gpHelp').then((m) => m.openAboutGP('Task Manager')) },
    ] },
  ];
}

registerGpWindow('gp-taskmgr', { component: TaskMgrWindow, chrome: 'main', icon: () => 'taskmgr', menus });
registerGpProgram({ id: 'taskmgr', name: 'Task Manager', icon: 'taskmgr', launch: () => openTaskManager() });
export { APP_NAMES };
