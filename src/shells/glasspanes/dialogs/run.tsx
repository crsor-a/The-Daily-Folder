import { useState } from 'react';
import { useGpUI } from '../gpUI';
import { store } from '../../../core/storage';
import { GpIcon } from '../icons/GpIcon';
import { gpLaunch, gpOpenNode, gpInfo } from '../system/gpActions';
import { resolveGpPath, gpPath } from '../gpNames';

const COMMANDS: Record<string, () => void> = {
  scratchpad: () => gpLaunch('scratchpad'), notepad: () => gpLaunch('scratchpad'),
  ruminator: () => gpLaunch('ruminator'), iexplore: () => gpLaunch('ruminator'),
  explorer: () => gpOpenNode('mycomputer', { newWindow: true }),
  control: () => gpLaunch('cmdpanel'), cmdpanel: () => gpLaunch('cmdpanel'),
  taskmgr: () => import('../apps/taskmgr/taskmgr').then((m) => m.openTaskManager()),
  winver: () => import('../apps/help/gpHelp').then((m) => m.openAboutGP()),
  'desk.cpl': () => import('../apps/cmdpanel/pages').then((m) => m.openDisplayProps()),
  'sysdm.cpl': () => import('../apps/cmdpanel/pages').then((m) => m.openSystemProps()),
};
export function runCommand(raw: string): boolean {
  const v = raw.trim(); const k = v.toLowerCase().replace(/\.exe$/, '');
  if (!v) return false;
  if (COMMANDS[k]) { COMMANDS[k](); return true; }
  if (/^(https?:\/\/|www\.)|\.(org|com|net)(\/|$)/i.test(v)) { import('../apps/ruminator/ruminatorApp').then((m) => m.openRuminator(v)); return true; }
  const id = resolveGpPath(v);
  if (id) { gpOpenNode(id, { newWindow: true }); return true; }
  return false;
}
export function openRun() {
  useGpUI.getState().modal({ title: 'Run', width: 360, render: (close) => <RunBody close={close} /> });
}
function RunBody({ close }: { close: () => void }) {
  const recent = store.get<string[]>('gp-run', []);
  const [v, setV] = useState(recent[0] ?? '');
  const ok = () => {
    if (runCommand(v)) { store.set('gp-run', [v, ...recent.filter((r) => r !== v)].slice(0, 10)); close(); }
    else void gpInfo(v, `GlassPanes cannot find '${v}'. Make sure you typed the name correctly, and then try again.`, 'error');
  };
  return (
    <div>
      <div style={{ display: 'flex', gap: 12 }}><GpIcon name="run" size={32} /><div>Type the name of a program, folder, document, or Internet resource, and GlassPanes will open it for you.</div></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
        <span><u>O</u>pen:</span>
        <input className="gp-field" list="gp-run-list" autoFocus value={v} style={{ flex: 1 }} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); if (e.key === 'Escape') close(); }} onFocus={(e) => e.target.select()} />
        <datalist id="gp-run-list">{recent.map((r) => <option key={r} value={r} />)}</datalist>
      </div>
      <div className="gp-btnrow"><button className="gp-btn default" disabled={!v.trim()} onClick={ok}>OK</button><button className="gp-btn" onClick={close}>Cancel</button>
        <button className="gp-btn" onClick={() => import('./fileDialog').then((m) => m.fileDialog({ mode: 'open', title: 'Browse', types: [['All Files (*.*)', '*']], onDone: (id) => setV(gpPath(id)) }))}>Browse...</button></div>
    </div>
  );
}
