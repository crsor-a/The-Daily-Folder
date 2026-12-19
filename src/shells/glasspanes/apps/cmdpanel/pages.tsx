import { useDay } from '../../../../core/day';
import { useEffect, useState } from 'react';
import { useGP, GP_DEFAULTS, type GpSettings } from '../../gpSettings';
import { useGpUI } from '../../gpUI';
import { useSettings } from '../../../../core/settings';
import { useHistory, computeStats, type DayRecord } from '../../../../core/history';
import { useFS, nodeSize, diskUsed, DISK_TOTAL } from '../../../../core/fs';
import { useOS, otherAvailable } from '../../../../core/os';
import { useSahara } from '../../../../sites/submitfolder/browserStore';
import { GP_VERSION } from '../../../../core/version';
import { formatSize, plural } from '../../../../core/format';
import { longDate, parseDayKey, msUntilMidnight, countdownText, dayKey } from '../../../../core/time';
import { store } from '../../../../core/storage';
import { GpIcon } from '../../icons/GpIcon';
import { Icon, USER_PICTURES } from '../../../fruitx/icons/Icon';
import { gpAllWallpapers, gpWallpaperStyle } from '../../desktop/gpWallpapers';
import { gpAsk, gpInfo } from '../../system/gpActions';
import { Tabs } from '../explorer/props';
import { gpTurnOff } from '../../session/gpSession';

type Draft = Partial<GpSettings>;
/** A property sheet: tabs, a draft of GlassPanes settings, and OK / Cancel / Apply. */
function Sheet({ tabs, initial, close, children, extraApply }: { tabs: string[]; initial?: string; close: () => void; children: (tab: string, d: GpSettings, set: (p: Draft) => void) => React.ReactNode; extraApply?: () => void }) {
  const g = useGP();
  const [tab, setTab] = useState(initial && tabs.includes(initial) ? initial : tabs[0]);
  const [draft, setDraft] = useState<Draft>({});
  const d = { ...pick(g), ...draft } as GpSettings;
  const dirty = Object.keys(draft).length > 0;
  const apply = () => { if (dirty) g.patch(draft); setDraft({}); extraApply?.(); };
  return (
    <div className="gp-props" onKeyDown={(e) => e.stopPropagation()}>
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="gp-tabpage">{children(tab, d, (p) => setDraft({ ...draft, ...p }))}</div>
      <div className="gp-btnrow">
        <button className="gp-btn default" onClick={() => { apply(); close(); }}>OK</button>
        <button className="gp-btn" onClick={close}>Cancel</button>
        <button className="gp-btn" disabled={!dirty} onClick={apply}>Apply</button>
      </div>
    </div>
  );
}
function pick(g: GpSettings): GpSettings { const o: any = {}; for (const k of Object.keys(GP_DEFAULTS)) o[k] = (g as any)[k]; return o; }
const Check = ({ v, on, label, disabled }: { v: boolean; on: (v: boolean) => void; label: React.ReactNode; disabled?: boolean }) => (
  <label className={`gp-check ${disabled ? 'disabled' : ''}`}><input type="checkbox" checked={v} disabled={disabled} onChange={(e) => on(e.target.checked)} /> {label}</label>
);
const Radio = ({ v, on, label }: { v: boolean; on: () => void; label: React.ReactNode }) => <label className="gp-check"><input type="radio" checked={v} onChange={on} /> {label}</label>;
const modal = (title: string, width: number, render: (close: () => void) => React.ReactNode) => useGpUI.getState().modal({ title, width, help: true, render });

// ---------- preview monitor ----------
function Monitor({ wallpaper, pos, color, scheme }: { wallpaper: string; pos: 'center' | 'tile' | 'stretch'; color: string; scheme?: string }) {
  return (
    <div className="gp-monitor">
      <div className="gp-monitor-screen" style={gpWallpaperStyle(wallpaper, pos, color)}>
        {scheme && <div className={`gp-mini-win scheme-${scheme}`}><div className="t">Active Window</div><div className="b">Window Text<button>OK</button></div></div>}
      </div>
      <div className="gp-monitor-stand" />
    </div>
  );
}

// ---------- Display ----------
export function openDisplayProps(tab?: string) { modal('Display Properties', 410, (close) => <DisplayBody close={close} tab={tab} />); }
function DisplayBody({ close, tab }: { close: () => void; tab?: string }) {
  const wps = gpAllWallpapers();
  return (
    <Sheet tabs={['Themes', 'Desktop', 'Appearance', 'Settings']} initial={tab} close={close} extraApply={() => useGP.getState().set('wallpaperPickedDay', dayKey())}>
      {(t, d, set) => <>
        {t === 'Themes' && <div>
          <p>A theme is a background plus a set of colors and sounds to help you personalize your computer with one click.</p>
          <label>Theme:</label>
          <select className="gp-select" style={{ width: '100%' }} value={d.scheme} onChange={(e) => set({ scheme: e.target.value as GpSettings['scheme'], wallpaper: 'bliss', wallpaperPos: 'stretch' })}>
            <option value="blue">GlassPanes RT</option><option value="olive">GlassPanes RT (Olive Green)</option><option value="silver">GlassPanes RT (Silver)</option>
          </select>
          <Monitor wallpaper={d.wallpaper} pos={d.wallpaperPos} color={d.bgColor} scheme={d.scheme} />
        </div>}
        {t === 'Desktop' && <div>
          <Monitor wallpaper={d.wallpaper} pos={d.wallpaperPos} color={d.bgColor} />
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}><label><u>B</u>ackground:</label>
              <div className="gp-list gp-scroll" style={{ height: 110 }}>
                <div className={`gp-list-row ${d.wallpaper === 'none' ? 'sel' : ''}`} onClick={() => set({ wallpaper: 'none' })}><GpIcon name="doc-generic" size={16} />(None)</div>
                {wps.map((w) => <div key={w.id} className={`gp-list-row ${d.wallpaper === w.id ? 'sel' : ''}`} onClick={() => set({ wallpaper: w.id })}><GpIcon name="doc-image" size={16} />{w.name}{w.id.startsWith('daily:') ? ' (today)' : ''}</div>)}
              </div>
            </div>
            <div style={{ width: 110, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label>Pos<u>i</u>tion:</label>
              <select className="gp-select" value={d.wallpaperPos} onChange={(e) => set({ wallpaperPos: e.target.value as any })}><option value="center">Center</option><option value="tile">Tile</option><option value="stretch">Stretch</option></select>
              <label><u>C</u>olor:</label>
              <input type="color" className="gp-color" value={d.bgColor} onChange={(e) => set({ bgColor: e.target.value })} />
            </div>
          </div>
          <div className="gp-btnrow" style={{ justifyContent: 'flex-start' }}><button className="gp-btn" onClick={() => customizeDesktop()}>Customize <u>D</u>esktop...</button></div>
        </div>}
        {t === 'Appearance' && <div>
          <Monitor wallpaper={d.wallpaper} pos={d.wallpaperPos} color={d.bgColor} scheme={d.scheme} />
          <div className="gp-form">
            <label>Windows and buttons:</label><select className="gp-select" value="gp" onChange={() => {}}><option value="gp">GlassPanes RT style</option></select>
            <label>Color scheme:</label><select className="gp-select" value={d.scheme} onChange={(e) => set({ scheme: e.target.value as any })}><option value="blue">Default (blue)</option><option value="olive">Olive Green</option><option value="silver">Silver</option></select>
            <label>Font size:</label><select className="gp-select" value={d.fontSize} onChange={(e) => set({ fontSize: e.target.value as any })}><option value="normal">Normal</option><option value="large">Large Fonts</option><option value="xlarge">Extra Large Fonts</option></select>
          </div>
          <div className="gp-btnrow" style={{ justifyContent: 'flex-end' }}><button className="gp-btn" onClick={() => effectsDialog(d, set)}><u>E</u>ffects...</button></div>
        </div>}
        {t === 'Settings' && <div>
          <Monitor wallpaper={d.wallpaper} pos={d.wallpaperPos} color={d.bgColor} />
          <p style={{ margin: '4px 0' }}>Display: <b>Plug and Play Monitor on GlassPanes Virtual Display</b></p>
          <div style={{ display: 'flex', gap: 12 }}>
            <fieldset className="gp-group" style={{ flex: 1 }}><legend>Screen resolution</legend>
              <input type="range" min={0} max={1} step={1} value={d.authenticRes ? 0 : 1} onChange={(e) => set({ authenticRes: e.target.value === '0' })} style={{ width: '100%' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}><span>Less</span><span>More</span></div>
              <div style={{ textAlign: 'center' }}>{d.authenticRes ? '1024 by 768 pixels' : 'Fit to window'}</div>
              <Check v={d.authenticRes} on={(v) => set({ authenticRes: v })} label="Authentic resolution 1024 × 768" />
            </fieldset>
            <fieldset className="gp-group" style={{ flex: 1 }}><legend>Color quality</legend>
              <select className="gp-select" style={{ width: '100%' }} value={d.colorQuality} onChange={(e) => set({ colorQuality: Number(e.target.value) as 32 | 16 })}><option value={32}>Highest (32 bit)</option><option value={16}>Medium (16 bit)</option></select>
              <div className={`gp-colorbar ${d.colorQuality === 16 ? 'q16' : ''}`} />
            </fieldset>
          </div>
        </div>}
      </>}
    </Sheet>
  );
}
function customizeDesktop() { modal('Desktop Items', 330, (close) => <CustomizeBody close={close} />); }
function CustomizeBody({ close }: { close: () => void }) {
  const g = useGP();
  const [docs, setDocs] = useState(g.showMyDocs); const [mc, setMc] = useState(g.showMyComputer);
  return (
    <div className="gp-props"><Tabs tabs={['General']} active="General" onChange={() => {}} />
      <div className="gp-tabpage">
        <fieldset className="gp-group"><legend>Desktop icons</legend>
          <Check v={docs} on={setDocs} label={<><u>M</u>y Documents</>} /><br />
          <Check v={mc} on={setMc} label={<>My <u>C</u>omputer</>} />
          <div style={{ display: 'flex', gap: 16, margin: '10px 0' }}><span style={{ textAlign: 'center' }}><GpIcon name="folder-docs" size={32} /><br />My Documents</span><span style={{ textAlign: 'center' }}><GpIcon name="mycomputer" size={32} /><br />My Computer</span><span style={{ textAlign: 'center' }}><GpIcon name="bin-empty" size={32} /><br />Recycle Bin</span></div>
        </fieldset>
      </div>
      <div className="gp-btnrow"><button className="gp-btn default" onClick={() => { g.patch({ showMyDocs: docs, showMyComputer: mc }); close(); }}>OK</button><button className="gp-btn" onClick={close}>Cancel</button></div>
    </div>
  );
}
function effectsDialog(d: GpSettings, set: (p: Draft) => void) { modal('Effects', 400, (close) => <EffectsBody d={d} set={set} close={close} />); }
function EffectsBody({ d, set, close }: { d: GpSettings; set: (p: Draft) => void; close: () => void }) {
  const [x, setX] = useState<Draft>({ menuFade: d.menuFade, tooltips: d.tooltips, smoothing: d.smoothing, menuShadows: d.menuShadows, dragContents: d.dragContents, hideUnderlines: d.hideUnderlines, sounds: d.sounds });
  const v = { ...d, ...x };
  return (
    <div>
      <Check v={v.menuFade} on={(b) => setX({ ...x, menuFade: b })} label="Use the following transition effect for menus and tooltips: Fade Effect" /><br />
      <Check v={v.tooltips} on={(b) => setX({ ...x, tooltips: b })} label="Show pop-up descriptions (tooltips)" /><br />
      <Check v={v.smoothing === 'cleartype'} on={(b) => setX({ ...x, smoothing: b ? 'cleartype' : 'standard' })} label="Use ClearType to smooth edges of screen fonts" /><br />
      <Check v={v.menuShadows} on={(b) => setX({ ...x, menuShadows: b })} label="Show shadows under menus" /><br />
      <Check v={v.dragContents} on={(b) => setX({ ...x, dragContents: b })} label="Show window contents while dragging" /><br />
      <Check v={v.hideUnderlines} on={(b) => setX({ ...x, hideUnderlines: b })} label="Hide underlined letters for keyboard navigation until I press the Alt key" /><br />
      <Check v={v.sounds} on={(b) => setX({ ...x, sounds: b })} label="Play GlassPanes sounds" />
      <div className="gp-btnrow"><button className="gp-btn default" onClick={() => { set(x); close(); }}>OK</button><button className="gp-btn" onClick={close}>Cancel</button></div>
    </div>
  );
}

// ---------- Taskbar and Start Menu ----------
export function openTaskbarProps(tab?: string) { modal('Taskbar and Start Menu Properties', 400, (close) => <TaskbarBody close={close} tab={tab} />); }
function TaskbarBody({ close, tab }: { close: () => void; tab?: string }) {
  return (
    <Sheet tabs={['Taskbar', 'Start Menu']} initial={tab} close={close}>
      {(t, d, set) => <>
        {t === 'Taskbar' && <div>
          <div className={`gp-tb-preview ${d.tbGroup ? 'grouped' : ''}`}><span className="s">start</span><span className="b" /><span className="b" />{d.tbClock && <span className="c">4:12 PM</span>}</div>
          <fieldset className="gp-group"><legend>Taskbar appearance</legend>
            <Check v={d.tbLocked} on={(v) => set({ tbLocked: v })} label={<><u>L</u>ock the taskbar</>} /><br />
            <Check v={d.tbAutohide} on={(v) => set({ tbAutohide: v })} label={<>A<u>u</u>to-hide the taskbar</>} /><br />
            <Check v={d.tbOnTop} on={(v) => set({ tbOnTop: v })} label={<>Keep the taskbar on top of other <u>w</u>indows</>} /><br />
            <Check v={d.tbGroup} on={(v) => set({ tbGroup: v })} label={<><u>G</u>roup similar taskbar buttons</>} /><br />
            <div className="gp-form" style={{ marginTop: 6 }}><label>Position:</label>
              <select className="gp-select" value={d.tbPosition} onChange={(e) => set({ tbPosition: e.target.value as any })}><option value="bottom">Bottom</option><option value="top">Top</option><option value="left">Left</option><option value="right">Right</option></select></div>
          </fieldset>
          <fieldset className="gp-group"><legend>Notification area</legend>
            <Check v={d.tbClock} on={(v) => set({ tbClock: v })} label={<>Show the cloc<u>k</u></>} /><br />
            <Check v={d.tbHideInactive} on={(v) => set({ tbHideInactive: v })} label={<><u>H</u>ide inactive icons</>} />
          </fieldset>
        </div>}
        {t === 'Start Menu' && <div>
          <label className="gp-check"><input type="radio" checked readOnly /> <u>S</u>tart menu</label>
          <p className="gp-note" style={{ marginLeft: 20 }}>Select this menu style for easy access to the Internet, Scratchpad, and your favorite programs.</p>
          <fieldset className="gp-group"><legend>Programs</legend>
            <div className="gp-form"><label>Number of programs on Start menu:</label><input className="gp-field" type="number" min={0} max={30} value={d.startPrograms} style={{ width: 50 }} onChange={(e) => set({ startPrograms: Math.max(0, Math.min(30, Number(e.target.value) || 0)) })} /></div>
            <button className="gp-btn" onClick={() => { useGP.getState().clearUsage(); void gpInfo('Start Menu', 'The list of frequently used programs was cleared.'); }}>Clear List</button>
          </fieldset>
          <fieldset className="gp-group"><legend>Show on Start menu</legend>
            <Check v={d.startShowRuminator} on={(v) => set({ startShowRuminator: v })} label={<><u>I</u>nternet: Internet Ruminator</>} /><br />
            <Check v={d.startRecentDocs} on={(v) => set({ startRecentDocs: v })} label="List my most recently opened documents" />
          </fieldset>
        </div>}
      </>}
    </Sheet>
  );
}

// ---------- Folder Options ----------
export function openFolderOptions(tab?: string) { modal('Folder Options', 380, (close) => <FolderBody close={close} tab={tab} />); }
function FolderBody({ close, tab }: { close: () => void; tab?: string }) {
  return (
    <Sheet tabs={['General', 'View']} initial={tab} close={close}>
      {(t, d, set) => <>
        {t === 'General' && <div>
          <fieldset className="gp-group"><legend>Tasks</legend><Radio v={d.foShowTasks} on={() => set({ foShowTasks: true })} label="Show common tasks in folders" /><br /><Radio v={!d.foShowTasks} on={() => set({ foShowTasks: false })} label="Use GlassPanes classic folders" /></fieldset>
          <fieldset className="gp-group"><legend>Browse folders</legend><Radio v={d.foSameWindow} on={() => set({ foSameWindow: true })} label="Open each folder in the same window" /><br /><Radio v={!d.foSameWindow} on={() => set({ foSameWindow: false })} label="Open each folder in its own window" /></fieldset>
          <fieldset className="gp-group"><legend>Click items as follows</legend><Radio v={d.foSingleClick} on={() => set({ foSingleClick: true })} label="Single-click to open an item (point to select)" /><br /><Radio v={!d.foSingleClick} on={() => set({ foSingleClick: false })} label="Double-click to open an item (single-click to select)" /></fieldset>
          <div className="gp-btnrow" style={{ justifyContent: 'flex-end' }}><button className="gp-btn" onClick={() => set({ foShowTasks: true, foSameWindow: true, foSingleClick: false })}>Restore Defaults</button></div>
        </div>}
        {t === 'View' && <div>
          <fieldset className="gp-group"><legend>Folder views</legend>
            <p style={{ margin: 0 }}>You can apply the view (such as Details or Tiles) that you are using for this folder to all folders.</p>
            <div className="gp-btnrow" style={{ justifyContent: 'flex-start' }}>
              <button className="gp-btn" onClick={async () => { const views = useGP.getState().folderViews; const last = Object.values(views).pop(); if (!last) return; if ((await gpAsk({ title: 'Folder Views', kind: 'question', message: 'Do you want all folders to match the current folder’s view settings?', buttons: ['Yes', 'No'], defaultIndex: 0, cancelIndex: 1 })) === 'Yes') { const all: Record<string, any> = {}; Object.keys(useFS.getState().nodes).forEach((k) => { if (useFS.getState().nodes[k].kind === 'folder') all[k] = last; }); useGP.setState({ folderViews: all }); } }}>Apply to All Folders</button>
              <button className="gp-btn" onClick={async () => { if ((await gpAsk({ title: 'Folder Views', kind: 'question', message: 'Do you want to reset all folders to their default view settings?', buttons: ['Yes', 'No'], defaultIndex: 0, cancelIndex: 1 })) === 'Yes') useGP.setState({ folderViews: {} }); }}>Reset All Folders</button>
            </div>
          </fieldset>
          <label>Advanced settings:</label>
          <div className="gp-checklist gp-scroll">
            <Check v={d.foFullPath} on={(v) => set({ foFullPath: v })} label="Display the full path in the address bar" />
            <Check v={d.foHideExt} on={(v) => set({ foHideExt: v })} label="Hide extensions for known file types" />
            <Check v={d.foShowHidden} on={(v) => set({ foShowHidden: v })} label="Show hidden files and folders" />
            <Check v={d.foRememberViews} on={(v) => set({ foRememberViews: v })} label="Remember each folder's view settings" />
            <Check v={d.foTips} on={(v) => set({ foTips: v })} label="Show pop-up description for folder and desktop items" />
          </div>
          <div className="gp-btnrow" style={{ justifyContent: 'flex-end' }}><button className="gp-btn" onClick={() => set({ foFullPath: true, foHideExt: true, foShowHidden: false, foRememberViews: true, foTips: true })}>Restore Defaults</button></div>
        </div>}
      </>}
    </Sheet>
  );
}

// ---------- System ----------
export function openSystemProps(tab?: string) { modal('System Properties', 440, (close) => <SystemBody close={close} tab={tab} />); }
function SystemBody({ close, tab }: { close: () => void; tab?: string }) {
  const s = useSettings();
  const days = useHistory((h) => h.days);
  const nodes = useFS((f) => f.nodes);
  const [t, setT] = useState(tab ?? 'General');
  const [shown, setShown] = useState<DayRecord | null>(null);
  const egg = useDay((d) => d.content?.aboutEgg);
  const upd = useDay((d) => d.content?.update);
  const st = computeStats(days);
  const tasks = nodeSize(nodes, 'tasks'), finished = nodeSize(nodes, 'finished'), docs = nodeSize(nodes, 'documents');
  const used = diskUsed(nodes); const other = Math.max(0, used - tasks - finished - docs);
  const slices: [string, number, string][] = [['Tasks', tasks, '#f39c12'], ['Finished', finished, '#27ae60'], ['My Documents', docs, '#2f6fdc'], ['Other', other, '#a5007e'], ['Free space', DISK_TOTAL - used, '#ff00ff']];
  return (
    <div className="gp-props" onKeyDown={(e) => e.stopPropagation()}>
      <Tabs tabs={['General', 'Stats', 'History', 'Storage', 'Advanced']} active={t} onChange={setT} />
      <div className="gp-tabpage" style={{ minHeight: 300 }}>
        {t === 'General' && <div className="gp-sys-general">
          <div className="gp-sys-logo"><GpIcon name="logo" size={110} /></div>
          <div>
            <p><b>System:</b><br />&nbsp;&nbsp;&nbsp;GlassPanes RT<br />&nbsp;&nbsp;&nbsp;{GP_VERSION.label}<br />&nbsp;&nbsp;&nbsp;Build {GP_VERSION.build}</p>
            <p><b>Registered to:</b><br />&nbsp;&nbsp;&nbsp;{s.fullName || s.username || 'User'}<br />&nbsp;&nbsp;&nbsp;The Daily Folder</p>
            <p><b>Computer:</b><br />&nbsp;&nbsp;&nbsp;Glass Core<br />&nbsp;&nbsp;&nbsp;1.0 GHz, 256 MB of RAM{egg && <><br />&nbsp;&nbsp;&nbsp;<i>{egg}</i></>}</p>
            {upd && <p className="gp-note">Installed update: {upd.title}{upd.notes[0] ? ` · ${upd.notes[0]}` : ''}</p>}
          </div>
        </div>}
        {t === 'Stats' && <div>
          <div className="gp-stats">
            <div><b>{st.played}</b>days played</div><div><b>{st.current}</b>current streak</div><div><b>{st.longest}</b>longest streak</div><div><b>{st.best ? st.best.score : '—'}</b>best day{st.best ? ` (${st.best.date})` : ''}</div>
          </div>
          <fieldset className="gp-group"><legend>Average score per mode</legend>{st.perMode.length ? st.perMode.map((m) => <div key={m.mode}>{m.label}: {m.avg}% ({plural(m.count, 'day')})</div>) : 'No scored modes yet.'}</fieldset>
          <p className="gp-note">Stats are shared with Fruit X Tabby.</p>
        </div>}
        {t === 'History' && <div>
          {shown ? <div>
            <b>{longDate(parseDayKey(shown.date))}</b><div className="gp-dim">{shown.os} · submitted {new Date(shown.submittedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</div>
            <div style={{ fontSize: 26, margin: '8px 0' }}>{shown.grid}</div>
            {shown.results.length ? shown.results.map((r) => <div key={r.mode}>{r.label}: {r.score} / {r.max}</div>) : <div>No scored modes on this day.</div>}
            <div style={{ marginTop: 6 }}>{plural(shown.files.length, 'file')}: {shown.files.map((f) => f.name).join(', ') || '—'}</div>
            <div className="gp-btnrow" style={{ justifyContent: 'flex-start' }}><button className="gp-btn" onClick={() => setShown(null)}>&lt; Back</button></div>
          </div> : <div className="gp-list gp-scroll" style={{ height: 260 }}>
            <table className="gp-details small"><thead><tr><th>Date</th><th>OS</th><th>Score</th><th>Grid</th></tr></thead><tbody>
              {[...days].reverse().map((d) => <tr key={d.date} onDoubleClick={() => setShown(d)}><td>{longDate(parseDayKey(d.date))}</td><td>{d.os}</td><td>{d.score ?? '—'}</td><td>{d.grid}</td></tr>)}
              {!days.length && <tr><td colSpan={4}>No days yet. Submit your folder on submitfolder.org to start your history.</td></tr>}
            </tbody></table>
          </div>}
        </div>}
        {t === 'Storage' && <div>
          <p>Local Disk (C:) · {formatSize(DISK_TOTAL)}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <PieChart slices={slices.map(([, v, c]) => [v, c])} />
            <div>{slices.map(([l, v, c]) => <div key={l} className="gp-legend"><i style={{ background: c }} />{l}: {formatSize(v)}</div>)}</div>
          </div>
        </div>}
        {t === 'Advanced' && <div>
          <fieldset className="gp-group"><legend>Reset</legend>
            <p>Erase all files, settings, stats and history stored on this computer. Both GlassPanes RT and Fruit X Tabby start over.</p>
            <button className="gp-btn" onClick={() => void resetAll()}>Reset...</button>
          </fieldset>
        </div>}
      </div>
      <div className="gp-btnrow"><button className="gp-btn default" onClick={close}>OK</button><button className="gp-btn" onClick={close}>Cancel</button><button className="gp-btn" disabled>Apply</button></div>
    </div>
  );
}
function PieChart({ slices }: { slices: [number, string][] }) {
  const total = slices.reduce((a, [v]) => a + v, 0) || 1; let a0 = 0;
  return (
    <svg width="140" height="100" viewBox="0 0 140 100">
      <ellipse cx="70" cy="56" rx="64" ry="34" fill="#555" />
      {slices.map(([v, c], i) => {
        const a1 = a0 + Math.max((v / total) * Math.PI * 2, 0.02);
        const p = (a: number) => `${70 + 64 * Math.sin(a)} ${44 - 34 * Math.cos(a)}`;
        const d = `M70 44 L${p(a0)} A64 34 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z`; a0 = a1;
        return <path key={i} d={d} fill={c} stroke="#000" strokeWidth=".4" />;
      })}
    </svg>
  );
}
async function resetAll() {
  const r = await gpAsk({ title: 'Reset', kind: 'warning', message: 'Are you sure you want to erase all data on this computer?', info: 'Your files, settings, stats and history will be permanently erased, and GlassPanes RT will start over with setup. You cannot undo this.', buttons: ['Yes', 'No'], defaultIndex: 1, cancelIndex: 1 });
  if (r !== 'Yes') return;
  const r2 = await gpAsk({ title: 'Reset', kind: 'warning', message: 'Really erase everything?', info: 'This is your last chance to keep your streak.', buttons: ['Erase Everything', 'Keep My Data'], defaultIndex: 1, cancelIndex: 1 });
  if (r2 === 'Erase Everything') { store.eraseAll(); window.location.reload(); }
}

// ---------- User Accounts ----------
export function openUserAccounts() { modal('User Accounts', 460, (close) => <AccountsBody close={close} />); }
function AccountsBody({ close }: { close: () => void }) {
  const s = useSettings(); const g = useGP();
  const [mode, setMode] = useState<null | 'name' | 'picture' | 'password'>(null);
  const [v, setV] = useState(''); const [v2, setV2] = useState(''); const [hint, setHint] = useState(''); const [cur, setCur] = useState('');
  const set = (p: Partial<typeof s>) => useSettings.getState().patch(p as any);
  const back = () => { setMode(null); setV(''); setV2(''); setHint(''); setCur(''); };
  return (
    <div className="gp-accounts" onKeyDown={(e) => e.stopPropagation()}>
      <div className="gp-acc-head"><Icon name={`user-${s.picture}`} size={48} /><div><b>{s.fullName || s.username}</b><div>Computer administrator{s.password ? ' · Password protected' : ''}</div></div></div>
      {!mode && <div className="gp-acc-tasks">
        <h3>What do you want to change about your account?</h3>
        <a className="gp-link" onClick={() => { setMode('name'); setV(s.fullName || s.username); }}>▸ Change my name</a>
        <a className="gp-link" onClick={() => setMode('picture')}>▸ Change my picture</a>
        <a className="gp-link" onClick={() => setMode('password')}>▸ {s.password ? 'Change my password' : 'Create a password'}</a>
        {s.password && <a className="gp-link" onClick={() => { setMode('password'); setV('__remove__'); }}>▸ Remove my password</a>}
        <hr />
        <h3>Select logon options</h3>
        <Check v={g.welcomeScreen} on={(b) => g.set('welcomeScreen', b)} label={<>Use the <u>W</u>elcome screen</>} />
        <p className="gp-note">Turning off the Welcome screen uses the classic logon box, where you type your user name.</p>
      </div>}
      {mode === 'name' && <div>
        <h3>Provide a new name for your account</h3>
        <input className="gp-field" autoFocus value={v} onChange={(e) => setV(e.target.value)} style={{ width: '100%' }} />
        <p className="gp-note">This name will appear on the Welcome screen and on the Start menu.</p>
        <div className="gp-btnrow"><button className="gp-btn default" disabled={!v.trim()} onClick={() => { set({ fullName: v.trim() }); back(); }}>Change Name</button><button className="gp-btn" onClick={back}>Cancel</button></div>
      </div>}
      {mode === 'picture' && <div>
        <h3>Pick a new picture for your account</h3>
        <div className="gp-pics">{USER_PICTURES.map((p, i) => <button key={p.name} title={p.name} className={s.picture === i ? 'on' : ''} onClick={() => set({ picture: i })}><Icon name={`user-${i}`} size={44} /></button>)}</div>
        <div className="gp-btnrow"><button className="gp-btn default" onClick={back}>Done</button></div>
      </div>}
      {mode === 'password' && v === '__remove__' && <div>
        <h3>Are you sure you want to remove your password?</h3>
        <label>To verify your identity, type your current password:</label><input className="gp-field" type="password" autoFocus value={cur} onChange={(e) => setCur(e.target.value)} style={{ width: '100%' }} />
        <div className="gp-btnrow"><button className="gp-btn default" onClick={() => { if (cur !== s.password) { void gpInfo('User Accounts', 'The password you typed is incorrect. Please retype your current password.', 'error'); return; } set({ password: '', passwordHint: '' }); back(); }}>Remove Password</button><button className="gp-btn" onClick={back}>Cancel</button></div>
      </div>}
      {mode === 'password' && v !== '__remove__' && <div className="gp-form wide">
        <h3 style={{ gridColumn: '1 / -1' }}>{s.password ? 'Change your password' : 'Create a password for your account'}</h3>
        {s.password && <><label>Current password:</label><input className="gp-field" type="password" value={cur} onChange={(e) => setCur(e.target.value)} /></>}
        <label>New password:</label><input className="gp-field" type="password" autoFocus value={v} onChange={(e) => setV(e.target.value)} />
        <label>Type it again:</label><input className="gp-field" type="password" value={v2} onChange={(e) => setV2(e.target.value)} />
        <label>Password hint:</label><input className="gp-field" value={hint} onChange={(e) => setHint(e.target.value)} />
        <p className="gp-note" style={{ gridColumn: '1 / -1' }}>The password hint will be visible to everyone who uses this computer.</p>
        <div className="gp-btnrow" style={{ gridColumn: '1 / -1' }}>
          <button className="gp-btn default" onClick={() => {
            if (s.password && cur !== s.password) { void gpInfo('User Accounts', 'The password you typed is incorrect. Please retype your current password.', 'error'); return; }
            if (v !== v2) { void gpInfo('User Accounts', 'The passwords you typed do not match. Please retype the new password in both boxes.', 'error'); return; }
            if (hint && v && hint.toLowerCase().includes(v.toLowerCase())) { void gpInfo('User Accounts', 'The password hint cannot contain the password.', 'error'); return; }
            set({ password: v, passwordHint: hint }); back();
          }}>{s.password ? 'Change Password' : 'Create Password'}</button>
          <button className="gp-btn" onClick={back}>Cancel</button>
        </div>
      </div>}
      {!mode && <div className="gp-btnrow"><button className="gp-btn default" onClick={close}>Close</button></div>}
    </div>
  );
}

// ---------- Startup (the OS switch) ----------
export function openStartup() { modal('Startup and Recovery', 400, (close) => <StartupBody close={close} />); }
function StartupBody({ close }: { close: () => void }) {
  const [ms, setMs] = useState(msUntilMidnight());
  const pending = useOS((o) => o.pending);
  useEffect(() => { const t = window.setInterval(() => setMs(msUntilMidnight()), 1000); return () => window.clearInterval(t); }, []);
  const fxAvailable = otherAvailable('glasspanes');
  const sel = pending === 'fruitx' && fxAvailable ? 'fruitx' : 'glasspanes';
  return (
    <div onKeyDown={(e) => e.stopPropagation()}>
      <fieldset className="gp-group"><legend>System startup</legend>
        <label>Default operating system:</label>
        <select className="gp-select" style={{ width: '100%', margin: '4px 0' }} value={sel} onChange={(e) => useOS.getState().setPending(e.target.value === 'fruitx' ? 'fruitx' : null)}>
          <option value="glasspanes">GlassPanes RT on Local Disk (C:)</option>
          <option value="fruitx" disabled={!fxAvailable}>Fruit X Tabby on Fruit HD{fxAvailable ? '' : ' (available tomorrow)'}</option>
        </select>
        {!fxAvailable && <p className="gp-note">Fruit X Tabby is available tomorrow. Starts in {countdownText(ms)}.</p>}
        <p>{sel === 'fruitx' ? 'The computer will start Fruit X Tabby the next time it restarts.' : 'The computer will start GlassPanes RT the next time it restarts.'}</p>
      </fieldset>
      <div className="gp-btnrow">
        <button className="gp-btn" onClick={() => { close(); void gpTurnOff(true); }}>Restart</button>
        <button className="gp-btn default" onClick={close}>OK</button>
        <button className="gp-btn" onClick={() => { useOS.getState().setPending(null); close(); }}>Cancel</button>
      </div>
    </div>
  );
}

// ---------- Scratchpad settings ----------
export function openScratchpadSettings() { modal('Scratchpad Settings', 360, (close) => <ScratchBody close={close} />); }
function ScratchBody({ close }: { close: () => void }) {
  return (
    <Sheet tabs={['General']} close={close}>
      {(_t, d, set) => <div>
        <fieldset className="gp-group"><legend>Default font</legend>
          <div style={{ fontFamily: `"${d.spFont}", monospace`, fontSize: d.spSize * 1.333, fontWeight: d.spBold ? 'bold' : 'normal', fontStyle: d.spItalic ? 'italic' : 'normal', border: '1px solid #7f9db9', background: '#fff', padding: 6, marginBottom: 6 }}>{d.spFont}, {d.spSize} pt</div>
          <button className="gp-btn" onClick={() => import('../scratchpad/scratchpadApp').then((m) => m.fontDialog())}>Font...</button>
        </fieldset>
        <fieldset className="gp-group"><legend>New windows</legend>
          <Check v={d.spWrap} on={(v) => set({ spWrap: v })} label="Word Wrap" /><br />
          <Check v={d.spStatus} on={(v) => set({ spStatus: v })} label="Status Bar" />
        </fieldset>
        <div className="gp-form"><label>Default encoding:</label>
          <select className="gp-select" value={d.spEncoding} onChange={(e) => set({ spEncoding: e.target.value as any })}><option value="ansi">ANSI</option><option value="unicode">Unicode</option><option value="unicodebe">Unicode big endian</option><option value="utf8">UTF-8</option></select></div>
      </div>}
    </Sheet>
  );
}

// ---------- Internet Options ----------
export function openInternetOptions() { modal('Internet Options', 400, (close) => <InternetBody close={close} />); }
function InternetBody({ close }: { close: () => void }) {
  const cache = useSahara((s) => s.cacheBytes);
  const hist = useSahara((s) => s.history);
  return (
    <Sheet tabs={['General']} close={close}>
      {(_t, d, set) => <div>
        <fieldset className="gp-group"><legend>Home page</legend>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><GpIcon name="home" size={32} /><div style={{ flex: 1 }}>You can change which page to use for your home page.<div className="gp-form"><label>Address:</label><input className="gp-field" value="http://submitfolder.org/" readOnly /></div></div></div>
          <div className="gp-btnrow"><button className="gp-btn" disabled title="GlassPanes is only connected to submitfolder.org.">Use Current</button><button className="gp-btn">Use Default</button><button className="gp-btn" disabled title="GlassPanes is only connected to submitfolder.org.">Use Blank</button></div>
          <p className="gp-note">The home page is submitfolder.org: GlassPanes is only connected to submitfolder.org.</p>
        </fieldset>
        <fieldset className="gp-group"><legend>Temporary Internet files</legend>
          <p style={{ margin: 0 }}>Pages you view on the Internet are stored in a special folder for quick viewing later. ({formatSize(cache)} used)</p>
          <div className="gp-btnrow">
            <button className="gp-btn" onClick={async () => { if ((await gpAsk({ title: 'Delete Cookies', kind: 'question', message: 'Delete all cookies in the Temporary Internet Files folder?', buttons: ['OK', 'Cancel'], defaultIndex: 0, cancelIndex: 1 })) === 'OK') useSahara.getState().set({ siteData: {} }); }}>Delete Cookies...</button>
            <button className="gp-btn" onClick={async () => { if ((await gpAsk({ title: 'Delete Files', kind: 'question', message: 'Delete all files in the Temporary Internet Files folder?', buttons: ['OK', 'Cancel'], defaultIndex: 0, cancelIndex: 1 })) === 'OK') useSahara.getState().set({ cacheBytes: 0 }); }}>Delete Files...</button>
            <button className="gp-btn" onClick={() => cacheSettings(d.irCacheMB, (v) => set({ irCacheMB: v }))}>Settings...</button>
          </div>
        </fieldset>
        <fieldset className="gp-group"><legend>History</legend>
          <p style={{ margin: 0 }}>The History folder contains links to pages you've visited, for quick access to recently viewed pages.</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
            <span>Days to keep pages in history:</span><input className="gp-field" type="number" min={0} max={999} style={{ width: 54 }} value={d.irHistoryDays} onChange={(e) => set({ irHistoryDays: Math.max(0, Math.min(999, Number(e.target.value) || 0)) })} />
            <button className="gp-btn" style={{ marginLeft: 'auto' }} disabled={!hist.length} onClick={async () => { if ((await gpAsk({ title: 'Internet Options', kind: 'question', message: 'Are you sure you want Internet Ruminator to delete your history of visited Web sites?', buttons: ['Yes', 'No'], defaultIndex: 0, cancelIndex: 1 })) === 'Yes') useSahara.getState().set({ history: [] }); }}>Clear History</button>
          </div>
        </fieldset>
      </div>}
    </Sheet>
  );
}
function cacheSettings(v: number, done: (v: number) => void) { modal('Settings', 330, (close) => <CacheBody v={v} done={done} close={close} />); }
function CacheBody({ v, done, close }: { v: number; done: (v: number) => void; close: () => void }) {
  const [x, setX] = useState(v);
  return (
    <div onKeyDown={(e) => e.stopPropagation()}>
      <p>Check for newer versions of stored pages:</p>
      <label className="gp-check"><input type="radio" checked readOnly /> Automatically</label>
      <fieldset className="gp-group"><legend>Temporary Internet files folder</legend>
        <div>Current location: C:\Documents and Settings\{useSettings.getState().username}\Local Settings\Temporary Internet Files\</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>Amount of disk space to use: <input type="range" min={1} max={1024} value={x} onChange={(e) => setX(Number(e.target.value))} /><span>{x} MB</span></div>
      </fieldset>
      <div className="gp-btnrow"><button className="gp-btn default" onClick={() => { done(x); close(); }}>OK</button><button className="gp-btn" onClick={close}>Cancel</button></div>
    </div>
  );
}
