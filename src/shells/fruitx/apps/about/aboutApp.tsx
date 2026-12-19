import { useEffect, useState } from 'react';
import { useWM, APP_NAMES, type Win } from '../../../../wm/wm';
import { useSettings, computerName } from '../../../../core/settings';
import { useDay } from '../../../../core/day';
import { useHistory, computeStats } from '../../../../core/history';
import { useSession } from '../../session/session';
import { store } from '../../../../core/storage';
import { VERSION, OS_NAME } from '../../../../core/version';
import { longDate, longDateTime } from '../../../../core/time';
import { registerWindowType } from '../../windows/registry';
import { Icon } from '../../icons/Icon';
import { BUILT_IN } from '../../desktop/wallpapers';
import type { AppId } from '../../../../core/fs';

export function openAboutApp(app: AppId) {
  useWM.getState().open({ type: 'about-app', app, title: '', w: 300, h: 250, resizable: false, noMinimize: true, center: true, singleton: `about-${app}`, props: { app }, remember: false });
}
function AboutApp({ win }: { win: Win }) {
  const app = win.props.app as AppId;
  return (
    <div className="win-content about-app">
      <Icon name={app === 'sysprefs' ? 'sysprefs' : app} size={64} />
      <div className="about-app-name">{APP_NAMES[app]}</div>
      <div className="small-text">Version {VERSION.label} ({VERSION.build})</div>
      <div className="mini-text dim" style={{ marginTop: 10 }}>Part of {OS_NAME}. Made for The Daily Folder.</div>
      <div className="mini-text dim">TM &amp; © 2026 The Daily Folder. All Rights Reserved.</div>
    </div>
  );
}

function serial() {
  let s = store.get<string>('serial', '');
  if (!s) { s = 'TBY' + Array.from({ length: 8 }).map(() => 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 34)]).join(''); store.set('serial', s); }
  return s;
}

export function openAboutFruit() {
  useWM.getState().open({ type: 'about-fruit', app: 'system', title: '', w: 280, h: 400, resizable: false, noMinimize: false, noZoom: true, center: true, singleton: 'about-fruit', remember: false });
}
function AboutFruit() {
  const [mode, setMode] = useState(0);
  const egg = useDay((d) => d.content?.aboutEgg);
  const days = useHistory((h) => h.days);
  const stats = computeStats(days);
  const versionLine = [`Version ${VERSION.label}`, `Build ${VERSION.build}`, `Serial Number ${serial()}`][mode];
  return (
    <div className="win-content about-fruit">
      <Icon name="cornucopia" size={96} />
      <div className="af-name">Fruit X <b>Tabby</b></div>
      <div className="af-version" onClick={() => setMode((m) => (m + 1) % 3)} title="Click for more">{versionLine}</div>
      <button className="btn small" onClick={() => openSoftwareUpdate()}>Software Update…</button>
      <table className="af-table"><tbody>
        <tr><td>Processor</td><td>1 Tabby Core @ 2.0 GHz</td></tr>
        <tr><td>Memory</td><td>2 GB 667 MHz</td></tr>
        <tr><td>Startup Disk</td><td>Fruit HD</td></tr>
        <tr><td>Today</td><td>{longDate(new Date())}</td></tr>
        <tr><td>Your streak</td><td>{stats.current === 1 ? '1 day' : `${stats.current} days`}</td></tr>
      </tbody></table>
      {egg && <div className="af-egg">{egg}</div>}
      <button className="btn" onClick={() => openMoreInfo()}>More Info…</button>
      <div className="af-footer">TM &amp; © 2026 The Daily Folder.<br />All Rights Reserved.</div>
    </div>
  );
}

export function openSoftwareUpdate() {
  useWM.getState().open({ type: 'software-update', app: 'system', title: 'Software Update', w: 460, h: 300, resizable: false, center: true, singleton: 'swupdate', remember: false });
}
export const PATCH_NOTES: { version: string; date: string; notes: string[] }[] = [
  { version: `${VERSION.label}`, date: 'Alpha', notes: [
    'First alpha of Fruit X Tabby: boot, setup, login, desktop, menu bar, Dock and windows.',
    'Seeker, InText, Sahara and System Configuration are here, with every menu item working.',
    'submitfolder.org accepts your folder. Puzzle modes arrive in a future update.',
    'Spotlight, Force Quit, Quick Look, sticky notes and the boot chime.',
  ] },
];
function SoftwareUpdate({ win }: { win: Win }) {
  const [checking, setChecking] = useState(true);
  const update = useDay((d) => d.content?.update);
  useEffect(() => { const t = window.setTimeout(() => setChecking(false), 1600); return () => window.clearTimeout(t); }, []);
  return (
    <div className="win-content sw-update">
      <div className="row" style={{ alignItems: 'flex-start', gap: 16 }}>
        <Icon name="cornucopia" size={64} />
        {checking ? (
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 'bold', marginBottom: 10 }}>Checking for new software…</div>
            <div className="progress indeterminate"><div style={{ width: '100%' }} /></div>
          </div>
        ) : (
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 'bold' }}>Your software is up to date.</div>
            <div className="small-text" style={{ margin: '4px 0 10px' }}>{OS_NAME} {VERSION.label} ({VERSION.build}) is the latest version.</div>
            <div className="sw-notes aqua-scroll">
              {update && <><div className="small-text"><b>{update.title}</b></div><ul>{update.notes.map((n) => <li key={n}>{n}</li>)}</ul></>}
              <div className="small-text"><b>What’s in {VERSION.label}</b></div>
              <ul>{PATCH_NOTES[0].notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          </div>
        )}
      </div>
      <div className="btn-row" style={{ marginTop: 'auto' }}>
        <button className="btn" disabled={checking} onClick={() => { setChecking(true); window.setTimeout(() => setChecking(false), 1400); }}>Check Again</button>
        <button className="btn default" onClick={() => useWM.getState().destroy(win.id)}>Quit</button>
      </div>
    </div>
  );
}

export function openMoreInfo(section = 'hardware') {
  const id = useWM.getState().open({ type: 'more-info', app: 'system', title: `${computerName(useSettings.getState())}`, w: 680, h: 440, minW: 520, minH: 300, singleton: 'more-info', props: { section } });
  useWM.getState().setProps(id, { section });
}
function MoreInfo({ win }: { win: Win }) {
  const s = useSettings();
  const booted = useSession((x) => x.bootedAt);
  const update = useDay((d) => d.content?.update);
  const todays = useDay((d) => d.content?.wallpaper);
  const section = win.props.section as string;
  const SECTIONS: [string, string][] = [['hardware', 'Hardware Overview'], ['software', 'Software'], ['patch', 'Patch Notes'], ['credits', 'Credits']];
  return (
    <div className="win-content more-info">
      <div className="mi-side aqua-scroll">
        <div className="sidebar-header">CONTENTS</div>
        {SECTIONS.map(([k, l]) => <div key={k} className={`sidebar-item ${section === k ? 'active' : ''}`} onClick={() => useWM.getState().setProps(win.id, { section: k })}><span>{l}</span></div>)}
      </div>
      <div className="mi-main aqua-scroll">
        {section === 'hardware' && <><h3>Hardware Overview:</h3><table className="mi-table"><tbody>
          <tr><td>Model Name:</td><td>Fruit X Workstation</td></tr><tr><td>Model Identifier:</td><td>Tabby1,1</td></tr>
          <tr><td>Processor Name:</td><td>Tabby Core</td></tr><tr><td>Processor Speed:</td><td>2.0 GHz</td></tr><tr><td>Number of Processors:</td><td>1</td></tr>
          <tr><td>Total Number of Cores:</td><td>1 (one very focused core)</td></tr><tr><td>L2 Cache:</td><td>3 MB of crunchy kibble</td></tr><tr><td>Memory:</td><td>2 GB 667 MHz</td></tr>
          <tr><td>Bus Speed:</td><td>Fast enough</td></tr><tr><td>Boot ROM Version:</td><td>FX.0001.B00</td></tr><tr><td>Serial Number:</td><td>{serial()}</td></tr>
        </tbody></table></>}
        {section === 'software' && <><h3>System Software Overview:</h3><table className="mi-table"><tbody>
          <tr><td>System Version:</td><td>{OS_NAME} {VERSION.label} ({VERSION.build})</td></tr><tr><td>Days since inception:</td><td>Not started yet (alpha)</td></tr>
          <tr><td>Boot Volume:</td><td>Fruit HD</td></tr><tr><td>Computer Name:</td><td>{computerName(s)}</td></tr><tr><td>User Name:</td><td>{s.fullName} ({s.username})</td></tr>
          <tr><td>Time since boot:</td><td>{booted ? longDateTime(booted) : '—'}</td></tr>
        </tbody></table></>}
        {section === 'patch' && <><h3>Patch Notes</h3>
          {update && <><h4>{update.title}</h4><ul>{update.notes.map((n) => <li key={n}>{n}</li>)}</ul></>}
          {PATCH_NOTES.map((p) => <div key={p.version}><h4>{OS_NAME} {p.version}</h4><ul>{p.notes.map((n) => <li key={n}>{n}</li>)}</ul></div>)}</>}
        {section === 'credits' && <><h3>Credits</h3>
          <p><b>The Daily Folder</b> — created by you and your friends, built with Claude.</p>
          <h4>Wallpapers</h4><ul>
            {BUILT_IN.map((w) => <li key={w.id}><b>{w.name}</b>: {w.credit}</li>)}
            {todays?.credit && <li><b>{todays.name}</b>: {todays.credit}</li>}
          </ul>
          <h4>Type and words</h4><ul><li>Fallback interface font: DejaVu Sans (Bitstream Vera license).</li><li>Spelling dictionary: SCOWL word lists by Kevin Atkinson.</li></ul>
          <h4>Everything else</h4><p>Every icon, sound and word of copy in Fruit X Tabby is original. Fruit X Tabby is a parody and isn’t affiliated with any real computer company.</p></>}
      </div>
    </div>
  );
}

registerWindowType('about-app', { component: AboutApp, chrome: 'titled' });
registerWindowType('about-fruit', { component: AboutFruit, chrome: 'titled' });
registerWindowType('software-update', { component: SoftwareUpdate, chrome: 'titled' });
registerWindowType('more-info', { component: MoreInfo, chrome: 'titled' });
