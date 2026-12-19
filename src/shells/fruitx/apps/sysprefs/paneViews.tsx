import { useEffect, useState } from 'react';
import { useSettings, HIGHLIGHTS, ALERT_SOUNDS, RECENT_COUNTS, DEFAULT_LABEL_NAMES, DEFAULT_SIDEBAR_ORDER, LABEL_COLORS, highlightColor, type Settings } from '../../../../core/settings';
import { useFS, diskUsed, DISK_TOTAL, nodeSize, childrenOf } from '../../../../core/fs';
import { useHistory, computeStats, type DayRecord } from '../../../../core/history';
import { useDay } from '../../../../core/day';
import { useUI } from '../../../../ui/ui';
import { VERSION } from '../../../../core/version';
import { useOS, otherAvailable } from '../../../../core/os';
import { formatSize, plural } from '../../../../core/format';
import { longDate, parseDayKey, msUntilMidnight, countdownText } from '../../../../core/time';
import { previewAlert } from '../../../../core/sound';
import { Icon, USER_PICTURES } from '../../icons/Icon';
import { BUILT_IN, SOLIDS, dailyWallpapers, wallpaperUrl, findWallpaper, effectiveWallpaperId, type WallpaperDef } from '../../desktop/wallpapers';
import { FONT_FAMILIES } from '../intext/rtf';
import { useSahara, HOME } from '../../../../sites/submitfolder/browserStore';
import { ask } from '../../system/alerts';
import { confirmEnd, eraseEverything } from '../../session/session';
import { HIGHLIGHT_ORDER } from './constants';

type S = Settings & { set: <K extends keyof Settings>(k: K, v: Settings[K]) => void; patch: (p: Partial<Settings>) => void };
function Pop<T extends string | number>({ value, options, onChange, width, disabled }: { value: T; options: [T, string][]; onChange: (v: T) => void; width?: number; disabled?: boolean }) {
  const label = options.find(([v]) => v === value)?.[1] ?? String(value);
  return (
    <span className={`popup ${disabled ? 'disabled' : ''}`} style={{ minWidth: width }}>
      <span>{label}</span>
      <select disabled={disabled} value={String(value)} onChange={(e) => { const o = options.find(([v]) => String(v) === e.target.value); if (o) onChange(o[0]); }}>
        {options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
      </select>
    </span>
  );
}
const Check = ({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <label className={`check ${disabled ? 'disabled' : ''}`}><input type="checkbox" disabled={disabled} checked={value} onChange={(e) => onChange(e.target.checked)} />{label}</label>
);
const Row = ({ label, children, w = 210 }: { label: string; children: React.ReactNode; w?: number }) => (
  <div className="pane-row"><span className="pane-label" style={{ width: w }}>{label}</span><div className="pane-ctl">{children}</div></div>
);

export function PaneBody({ pane, winId }: { pane: string; winId: string }) {
  switch (pane) {
    case 'appearance': return <Appearance />;
    case 'wallpaper': return <WallpaperPane />;
    case 'accounts': return <Accounts winId={winId} />;
    case 'startup': return <StartupDisk />;
    case 'about': return <AboutSystem winId={winId} />;
    case 'seeker': return <SeekerPane />;
    case 'intext': return <InTextPane />;
    case 'sahara': return <SaharaPane />;
  }
  return null;
}

// ---------- Appearance ----------
function Appearance() {
  const s = useSettings() as S;
  return (
    <div className="pane appearance-pane">
      <Row label="Appearance:"><Pop value={s.appearance} options={[['Blue', 'Blue'], ['Graphite', 'Graphite']]} onChange={(v) => s.set('appearance', v)} width={150} /><span className="mini-text dim"> For the overall look of buttons, menus and windows</span></Row>
      <Row label="Highlight Color:">
        <span className="popup" style={{ minWidth: 150 }}><span className="hl-swatch" style={{ background: highlightColor(s) }} /><span>{s.highlight === 'Other' ? 'Other' : s.highlight}</span>
          <select value={s.highlight} onChange={(e) => { const v = e.target.value as any; if (v === 'Other') import('../intext/panels').then((m) => m.openColors('highlight')); s.set('highlight', v); }}>
            {HIGHLIGHT_ORDER.map((h) => <option key={h} value={h}>{h === 'Other' ? 'Other…' : h}</option>)}
          </select></span>
        <span className="mini-text dim"> For selected text</span>
      </Row>
      <div className="hr" />
      <Row label="Place scroll arrows:">
        <div className="col"><label className="radio"><input type="radio" checked={s.scrollArrows === 'together'} onChange={() => s.set('scrollArrows', 'together')} />Together</label>
          <label className="radio"><input type="radio" checked={s.scrollArrows === 'ends'} onChange={() => s.set('scrollArrows', 'ends')} />At top and bottom</label></div>
      </Row>
      <Row label="Click in the scroll bar to:">
        <div className="col"><label className="radio"><input type="radio" checked={s.scrollClick === 'page'} onChange={() => s.set('scrollClick', 'page')} />Jump to the next page</label>
          <label className="radio"><input type="radio" checked={s.scrollClick === 'here'} onChange={() => s.set('scrollClick', 'here')} />Jump to here</label>
          <Check label="Use smooth scrolling" value={s.smoothScroll} onChange={(v) => s.set('smoothScroll', v)} />
          <Check label="Double-click a window’s title bar to minimize" value={s.dblClickMinimize} onChange={(v) => s.set('dblClickMinimize', v)} /></div>
      </Row>
      <div className="hr" />
      <Row label="Number of Recent Items:">
        <div className="col">
          <div className="row"><Pop value={s.recentApps} options={RECENT_COUNTS.map((n) => [n, n === 0 ? 'None' : String(n)] as [number, string])} onChange={(v) => s.set('recentApps', v)} width={70} /> Applications</div>
          <div className="row"><Pop value={s.recentDocs} options={RECENT_COUNTS.map((n) => [n, n === 0 ? 'None' : String(n)] as [number, string])} onChange={(v) => s.set('recentDocs', v)} width={70} /> Documents</div>
        </div>
      </Row>
      <Row label="Font smoothing style:"><Pop value={s.fontSmoothing} options={[['auto', 'Automatic – best for main display'], ['standard', 'Standard – best for CRT'], ['light', 'Light'], ['medium', 'Medium – best for Flat Panel'], ['strong', 'Strong']]} onChange={(v) => s.set('fontSmoothing', v)} width={260} /></Row>
      <div className="hr" />
      <Row label="Sound:">
        <div className="col">
          <Check label="Play user interface sound effects" value={s.uiSounds} onChange={(v) => s.set('uiSounds', v)} />
          <div className="row">Alert sound: <Pop value={s.alertSound} options={ALERT_SOUNDS.map((a) => [a, a] as [string, string])} onChange={(v) => { s.set('alertSound', v as any); previewAlert(v as any); }} width={110} disabled={!s.uiSounds} />
            <input type="range" className="slider small" min={0} max={1} step={0.05} value={s.alertVolume} disabled={!s.uiSounds} onChange={(e) => s.set('alertVolume', +e.target.value)} onMouseUp={() => previewAlert(s.alertSound)} style={{ width: 90 }} /></div>
        </div>
      </Row>
      <Row label="Display:"><Check label="Authentic resolution (draw the desktop at 1280 × 800)" value={s.authenticRes} onChange={(v) => s.set('authenticRes', v)} /></Row>
    </div>
  );
}

// ---------- Wallpaper ----------
function WallpaperPane() {
  const s = useSettings() as S;
  const unlocked = useDay((d) => d.unlockedWallpapers);
  const todays = useDay((d) => d.content?.wallpaper);
  const [src, setSrc] = useState<'built' | 'daily' | 'solid'>(s.wallpaper.startsWith('solid:') ? 'solid' : s.wallpaper.startsWith('daily:') ? 'daily' : 'built');
  const list: WallpaperDef[] = src === 'built' ? BUILT_IN : src === 'daily' ? dailyWallpapers() : SOLIDS;
  const current = effectiveWallpaperId(s.useTodaysWallpaper, s.wallpaper, todays);
  const cur = findWallpaper(current);
  const thumb = (w: WallpaperDef) => (w.color ? { background: w.color } : { backgroundColor: '#1d1d2b', backgroundImage: [wallpaperUrl(w) ? `url("${wallpaperUrl(w)}")` : '', w.fallback.includes('gradient') ? w.fallback : ''].filter(Boolean).join(', '), backgroundSize: 'cover', backgroundPosition: 'center' });
  void unlocked;
  return (
    <div className="pane wallpaper-pane">
      <div className="wp-top">
        <div className="wp-preview" style={thumb(cur)} />
        <div className="col" style={{ gap: 8 }}>
          <div style={{ fontWeight: 'bold' }}>{cur.name}</div>
          {cur.credit && <div className="mini-text dim">{cur.credit}</div>}
          <div className="row">
            <Pop value={s.fillMode} options={[['fill', 'Fill Screen'], ['fit', 'Fit to Screen'], ['stretch', 'Stretch to Fill Screen'], ['center', 'Center'], ['tile', 'Tile']]} onChange={(v) => s.set('fillMode', v)} width={190} disabled={!!cur.color} />
          </div>
          <Check label="Always use today’s wallpaper" value={s.useTodaysWallpaper} onChange={(v) => s.set('useTodaysWallpaper', v)} />
          {s.useTodaysWallpaper && !todays && <div className="mini-text dim">Today has no daily wallpaper, so your choice below is shown.</div>}
        </div>
      </div>
      <div className="wp-main">
        <div className="wp-sources aqua-scroll">
          <div className="sidebar-header">FRUIT X</div>
          {([['built', 'Built-in Wallpapers', 'folder'], ['daily', 'Daily Wallpapers', 'folder-smart'], ['solid', 'Solid Colors', 'folder']] as const).map(([k, l, ic]) => (
            <div key={k} className={`sidebar-item ${src === k ? 'active' : ''}`} onClick={() => setSrc(k)}><Icon name={ic} size={16} /><span>{l}</span></div>
          ))}
        </div>
        <div className="wp-grid aqua-scroll">
          {list.map((w) => (
            <div key={w.id} className={`wp-thumb ${s.wallpaper === w.id ? 'sel' : ''}`} title={w.name} style={thumb(w)} onClick={() => { s.set('wallpaper', w.id); if (s.useTodaysWallpaper && todays && w.id !== `daily:${todays.id}`) s.set('useTodaysWallpaper', false); }} />
          ))}
          {src === 'solid' && (
            <label className="wp-thumb custom" title="Other color…">+<input type="color" onChange={(e) => s.set('wallpaper', `solid:${e.target.value}`)} /></label>
          )}
          {src === 'daily' && !list.length && <div className="dim small-text" style={{ padding: 10 }}>Daily wallpapers you’ve seen are collected here. None yet.</div>}
        </div>
      </div>
    </div>
  );
}

// ---------- User Accounts ----------
function Accounts({ winId }: { winId: string }) {
  const s = useSettings() as S;
  const [locked, setLocked] = useState(true);
  const [picking, setPicking] = useState(false);
  const [full, setFull] = useState(s.fullName);
  const [user, setUser] = useState(s.username);
  const unlock = async () => {
    if (!locked) { setLocked(true); return; }
    if (!s.password) { setLocked(false); return; }
    let typed = '';
    const r = await ask({ app: 'sysprefs', icon: 'lock-closed', message: 'System Configuration wants to make changes. Type your password to allow this.', info: `Name: ${s.fullName || s.username}`, buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'OK', kind: 'default' }], input: { value: '', secure: true, placeholder: 'Password', onChange: (v: string) => { typed = v; } } } as any);
    if (r === 'OK') { if (typed === s.password) setLocked(false); else { const { playAlert } = await import('../../../../core/sound'); playAlert(); } }
  };
  const commitUser = () => {
    const v = user.trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,30}$/.test(v)) { setUser(s.username); return; }
    s.set('username', v);
    useFS.getState().renameHome(v.toLowerCase().replace(/[^a-z0-9._-]+/g, '') || 'user');
  };
  return (
    <div className="pane accounts-pane">
      <div className="acct-cols">
        <div className="acct-list">
          <div className="sidebar-header" style={{ paddingLeft: 8 }}>MY ACCOUNT</div>
          <div className="acct-user sel"><Icon name={`user-${s.picture}`} size={28} /><div><div><b>{s.fullName || s.username}</b></div><div className="mini-text">Admin</div></div></div>
          <div className="sidebar-header" style={{ paddingLeft: 8, marginTop: 10 }}>LOGIN OPTIONS</div>
        </div>
        <div className="acct-main">
          <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
            <div className="pic-well-wrap">
              <button className="pic-well" disabled={locked} onClick={() => setPicking(!picking)}><Icon name={`user-${s.picture}`} size={64} /></button>
              {picking && !locked && (
                <div className="pic-popover">{USER_PICTURES.map((p, i) => <button key={p.name} className={`pic ${s.picture === i ? 'on' : ''}`} title={p.name} onClick={() => { s.set('picture', i); setPicking(false); }}><Icon name={`user-${i}`} size={40} /></button>)}</div>
              )}
            </div>
            <div className="col" style={{ flex: 1 }}>
              <Row label="Full Name:" w={110}><input className="field" disabled={locked} value={full} onChange={(e) => setFull(e.target.value)} onBlur={() => s.set('fullName', full.trim() || s.username)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} style={{ width: 220 }} /></Row>
              <Row label="Username:" w={110}><input className="field" disabled={locked} value={user} onChange={(e) => setUser(e.target.value)} onBlur={commitUser} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} style={{ width: 220 }} /></Row>
              <div className="mini-text dim" style={{ marginLeft: 118 }}>Shown in the menu bar, on the login window and on submitfolder.org.</div>
              <div className="row" style={{ marginLeft: 118, marginTop: 8 }}><button className="btn" disabled={locked} onClick={() => changePassword(winId)}>{s.password ? 'Change Password…' : 'Set Password…'}</button></div>
            </div>
          </div>
          <div className="hr" />
          <div className="col" style={{ gap: 6 }}>
            <div style={{ fontWeight: 'bold' }}>Login Options</div>
            <Row label="Automatic login:" w={170}><Pop disabled={locked || !!s.password} value={s.autoLogin && !s.password ? 'on' : 'off'} options={[['off', 'Off'], ['on', s.fullName || s.username]]} onChange={(v) => s.set('autoLogin', v === 'on')} width={160} /></Row>
            {s.password && <div className="mini-text dim" style={{ marginLeft: 178 }}>Automatic login is off while a password is set.</div>}
            <Row label="" w={170}><Check disabled={locked} label="Show password hints" value={s.showHints} onChange={(v) => s.set('showHints', v)} /></Row>
            <Row label="" w={170}><Check disabled={locked} label="Show the Sleep, Restart and Shut Down buttons" value={s.showPowerButtons} onChange={(v) => s.set('showPowerButtons', v)} /></Row>
            <Row label="Password hint:" w={170}><span className="small-text">{s.passwordHint || <span className="dim">none</span>}</span></Row>
          </div>
        </div>
      </div>
      <div className="lock-row" onClick={unlock}><Icon name={locked ? 'lock-closed' : 'lock-open'} size={28} /><span className="small-text">{locked ? 'Click the lock to make changes.' : 'Click the lock to prevent further changes.'}</span></div>
    </div>
  );
}
function changePassword(winId: string) {
  useUI.getState().sheet(winId, { render: (close) => <PasswordSheet close={close} /> });
}
function PasswordSheet({ close }: { close: () => void }) {
  const s = useSettings() as S;
  const [old, setOld] = useState(''); const [nw, setNw] = useState(''); const [ver, setVer] = useState(''); const [hint, setHint] = useState(s.passwordHint); const [err, setErr] = useState('');
  const ok = () => {
    if (s.password && old !== s.password) { setErr('The old password is incorrect.'); return; }
    if (nw !== ver) { setErr('The passwords don’t match.'); return; }
    if (hint && nw && hint.includes(nw)) { setErr('The hint can’t contain the password.'); return; }
    s.set('password', nw); s.set('passwordHint', nw ? hint : ''); if (nw) s.set('autoLogin', false); close();
  };
  return (
    <div style={{ width: 400 }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); if (e.key === 'Escape') close(); }}>
      <div className="small-text" style={{ marginBottom: 10 }}>This password lives only on this computer and is only used inside Fruit X. Leave the new password empty to remove it.</div>
      {s.password && <Row label="Old Password:" w={120}><input type="password" className="field" autoFocus value={old} onChange={(e) => setOld(e.target.value)} style={{ width: 220 }} /></Row>}
      <Row label="New Password:" w={120}><input type="password" className="field" autoFocus={!s.password} value={nw} onChange={(e) => setNw(e.target.value)} style={{ width: 220 }} /></Row>
      <Row label="Verify:" w={120}><input type="password" className="field" value={ver} onChange={(e) => setVer(e.target.value)} style={{ width: 220 }} /></Row>
      <Row label="Password Hint:" w={120}><input className="field" value={hint} onChange={(e) => setHint(e.target.value)} style={{ width: 220 }} placeholder="(Recommended)" /></Row>
      {err && <div className="small-text" style={{ color: '#b00', marginLeft: 128 }}>{err}</div>}
      <div className="btn-row" style={{ marginTop: 12 }}><button className="btn" onClick={close}>Cancel</button><button className="btn default" onClick={ok}>{s.password ? 'Change Password' : 'Set Password'}</button></div>
    </div>
  );
}

// ---------- Startup Disk ----------
function StartupDisk() {
  const [ms, setMs] = useState(msUntilMidnight());
  const pending = useOS((o) => o.pending);
  useEffect(() => { const t = window.setInterval(() => setMs(msUntilMidnight()), 1000); return () => window.clearInterval(t); }, []);
  // GlassPanes RT can start only on its own day (e.g. after midnight with Fruit X still open).
  const glassAvailable = otherAvailable('fruitx');
  const sel = pending === 'glasspanes' && glassAvailable ? 'glasspanes' : 'fruitx';
  return (
    <div className="pane startup-pane">
      <div className="small-text" style={{ marginBottom: 12 }}>Select the system you want to use to start up your computer</div>
      <div className="startup-disks">
        <div className={`startup-disk ${sel === 'fruitx' ? 'sel' : ''}`} onClick={() => useOS.getState().setPending(null)}><Icon name="fruithd" size={64} /><div className="sd-name">Fruit X Tabby<br />on Fruit HD</div></div>
        <div className={`startup-disk ${glassAvailable ? '' : 'disabled'} ${sel === 'glasspanes' ? 'sel' : ''}`} onClick={() => glassAvailable && useOS.getState().setPending('glasspanes')}>
          <Icon name="glasspanes" size={64} />
          <div className="sd-name">GlassPanes RT<br />on Local Disk (C:)</div>
          {!glassAvailable && <div className="sd-caption">Available tomorrow<br /><span className="sd-count">{countdownText(ms)}</span></div>}
        </div>
      </div>
      <div className="hr" />
      <div className="row"><span className="small-text" style={{ flex: 1 }}>{sel === 'glasspanes' ? 'You have selected GlassPanes RT on the volume “Local Disk (C:).”' : 'You have selected Fruit X Tabby on the volume “Fruit HD.”'}</span><button className="btn" onClick={() => confirmEnd('restart')}>Restart…</button></div>
    </div>
  );
}

// ---------- About System ----------
function AboutSystem({ winId }: { winId: string }) {
  const nodes = useFS((s) => s.nodes);
  const days = useHistory((s) => s.days);
  const installed = useSettings((s) => s.username);
  const st = computeStats(days);
  const tasks = nodeSize(nodes, 'tasks'), finished = nodeSize(nodes, 'finished'), docs = nodeSize(nodes, 'documents');
  const used = diskUsed(nodes); const other = used - tasks - finished - docs;
  const pct = (v: number) => `${Math.max(0.4, (v / DISK_TOTAL) * 100)}%`;
  return (
    <div className="pane about-pane aqua-scroll">
      <div className="row" style={{ gap: 16 }}>
        <Icon name="cornucopia" size={64} />
        <div><div style={{ fontSize: 18 }}>Fruit X <b>Tabby</b></div><div className="small-text">Version {VERSION.label} · Build {VERSION.build}</div><div className="mini-text dim">No inception date yet: day numbering starts at launch.</div></div>
      </div>
      <div className="hr" />
      <div style={{ fontWeight: 'bold', marginBottom: 6 }}>Storage</div>
      <div className="storage-bar">
        <span style={{ width: pct(tasks), background: '#f39c12' }} /><span style={{ width: pct(finished), background: '#27ae60' }} /><span style={{ width: pct(docs), background: '#2f80ed' }} /><span style={{ width: pct(other), background: '#9b59b6' }} />
      </div>
      <div className="storage-legend mini-text">
        <span><i style={{ background: '#f39c12' }} />Tasks {formatSize(tasks)}</span><span><i style={{ background: '#27ae60' }} />Finished {formatSize(finished)}</span>
        <span><i style={{ background: '#2f80ed' }} />Documents {formatSize(docs)}</span><span><i style={{ background: '#9b59b6' }} />Other {formatSize(other)}</span>
        <span className="dim">{formatSize(DISK_TOTAL - used)} available of {formatSize(DISK_TOTAL)}</span>
      </div>
      <div className="hr" />
      <div style={{ fontWeight: 'bold', marginBottom: 6 }}>Your Stats</div>
      <div className="stats-grid">
        <div><b>{st.played}</b><span>days played</span></div><div><b>{st.current}</b><span>current streak</span></div><div><b>{st.longest}</b><span>longest streak</span></div>
        <div><b>{st.best ? st.best.score : '—'}</b><span>best day{st.best ? ` (${st.best.date})` : ''}</span></div>
      </div>
      <div className="mini-text dim" style={{ margin: '4px 0 6px' }}>Average score per mode: {st.perMode.length ? st.perMode.map((m) => `${m.label} ${m.avg}%`).join(' · ') : 'no scored modes yet'}</div>
      <div style={{ fontWeight: 'bold', margin: '10px 0 6px' }}>History</div>
      <div className="history-list aqua-scroll">
        <table className="table"><thead><tr><th>Date</th><th>OS</th><th>Score</th><th>Grid</th></tr></thead><tbody>
          {[...days].reverse().map((d) => <tr key={d.date} onDoubleClick={() => showResult(winId, d)} onClick={() => showResult(winId, d)}><td>{longDate(parseDayKey(d.date))}</td><td>{d.os}</td><td>{d.score ?? '—'}</td><td>{d.grid}</td></tr>)}
          {!days.length && <tr><td colSpan={4} className="dim">No days yet. Submit your folder on submitfolder.org to start your history.</td></tr>}
        </tbody></table>
      </div>
      <div className="btn-row" style={{ marginTop: 12 }}>
        <span className="mini-text dim" style={{ marginRight: 'auto' }}>Signed in as {installed}</span>
        <button className="btn" onClick={() => void reset()}>Reset…</button>
      </div>
    </div>
  );
}
function showResult(winId: string, d: DayRecord) {
  useUI.getState().sheet(winId, { render: (close) => (
    <div style={{ width: 380 }}>
      <div style={{ fontWeight: 'bold', fontSize: 14 }}>{longDate(parseDayKey(d.date))}</div>
      <div className="small-text dim">{d.os} · submitted {new Date(d.submittedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</div>
      <div style={{ fontSize: 28, margin: '10px 0' }}>{d.grid}</div>
      {d.results.length ? <table className="table"><tbody>{d.results.map((r) => <tr key={r.mode}><td>{r.label}</td><td>{r.score} / {r.max}</td></tr>)}</tbody></table> : <div className="small-text">No scored modes on this day.</div>}
      <div className="small-text" style={{ marginTop: 8 }}>{plural(d.files.length, 'file')}: {d.files.map((f) => f.name).join(', ') || '—'}</div>
      <div className="btn-row" style={{ marginTop: 12 }}><button className="btn default" onClick={close}>Done</button></div>
    </div>
  ) });
}
async function reset() {
  const c = await ask({ app: 'sysprefs', icon: 'caution', message: 'Are you sure you want to erase all data on this computer?', info: 'Your files, settings, stats and history will be permanently erased, and Fruit X Tabby will start over with the setup assistant. You can’t undo this.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Erase', kind: 'default' }] });
  if (c !== 'Erase') return;
  const c2 = await ask({ app: 'sysprefs', icon: 'caution', message: 'Really erase everything?', info: 'This is your last chance to keep your streak.', buttons: [{ label: 'Keep My Data', kind: 'cancel' }, { label: 'Erase Everything', kind: 'default' }] });
  if (c2 === 'Erase Everything') eraseEverything();
}

// ---------- Seeker ----------
function Tabs({ tabs, children }: { tabs: string[]; children: (t: string) => React.ReactNode }) {
  const [t, setT] = useState(tabs[0]);
  return <div className="tabview"><div className="tabs">{tabs.map((x) => <button key={x} className={t === x ? 'on' : ''} onClick={() => setT(x)}>{x}</button>)}</div>{children(t)}</div>;
}
function SeekerPane() {
  const s = useSettings() as S;
  const nodes = useFS((f) => f.nodes);
  return (
    <div className="pane">
      <Tabs tabs={['General', 'Labels', 'Sidebar', 'Advanced']}>{(t) => (
        <>
          {t === 'General' && (
            <div className="col" style={{ gap: 10 }}>
              <div>Show these items on the desktop:</div>
              <div style={{ marginLeft: 18 }}><Check label="Hard disks" value={s.showHardDisksOnDesktop} onChange={(v) => s.set('showHardDisksOnDesktop', v)} /></div>
              <div className="hr" />
              <div className="row">New Seeker windows show: <Pop value={s.newWindowTarget} options={[['home', nodes.home?.name ?? 'Home'], ['root', 'Fruit HD'], ['documents', 'Documents'], ['desktop', 'Desktop']]} onChange={(v) => s.set('newWindowTarget', v)} width={150} /></div>
              <Check label="Always open folders in a new window" value={s.openFoldersInNewWindow} onChange={(v) => s.set('openFoldersInNewWindow', v)} />
            </div>
          )}
          {t === 'Labels' && (
            <div className="col" style={{ gap: 6 }}>
              <div>Use these label names:</div>
              {LABEL_COLORS.slice(1).map((c, i) => (
                <div key={i} className="row"><span className="swatch" style={{ background: c }} /><input className="field" style={{ width: 200 }} value={s.labelNames[i + 1]} onChange={(e) => { const n = [...s.labelNames]; n[i + 1] = e.target.value; s.set('labelNames', n); }} /></div>
              ))}
              <div><button className="btn" onClick={() => s.set('labelNames', [...DEFAULT_LABEL_NAMES])}>Restore Defaults</button></div>
            </div>
          )}
          {t === 'Sidebar' && (
            <div className="col" style={{ gap: 4 }}>
              <div>Show these items in the sidebar:</div>
              <div className="sidebar-header">DEVICES</div>
              <Check label="Fruit HD" value={s.sidebar.root !== false} onChange={(v) => s.set('sidebar', { ...s.sidebar, root: v })} />
              <div className="sidebar-header">PLACES</div>
              {(['desktop', 'home', 'applications', 'documents', 'downloads', 'tasks', 'finished'] as const).map((k) => <Check key={k} label={k === 'home' ? nodes.home?.name ?? 'Home' : nodes[k]?.name ?? k} value={s.sidebar[k] !== false} onChange={(v) => s.set('sidebar', { ...s.sidebar, [k]: v })} />)}
              <div className="sidebar-header">SEARCH FOR</div>
              {([['today', 'Today'], ['yesterday', 'Yesterday'], ['pastweek', 'Past Week'], ['alldocs', 'All Documents']] as const).map(([k, l]) => <Check key={k} label={l} value={s.sidebar[k] !== false} onChange={(v) => s.set('sidebar', { ...s.sidebar, [k]: v })} />)}
              <div style={{ marginTop: 6 }}><button className="btn" onClick={() => s.patch({ sidebar: Object.fromEntries([...DEFAULT_SIDEBAR_ORDER, 'today', 'yesterday', 'pastweek', 'alldocs'].map((k) => [k, true])), sidebarOrder: [...DEFAULT_SIDEBAR_ORDER] })}>Restore Defaults</button></div>
            </div>
          )}
          {t === 'Advanced' && (
            <div className="col" style={{ gap: 8 }}>
              <Check label="Show all filename extensions" value={s.showAllExtensions} onChange={(v) => s.set('showAllExtensions', v)} />
              <Check label="Show warning before changing an extension" value={s.warnExtensionChange} onChange={(v) => s.set('warnExtensionChange', v)} />
              <Check label="Show warning before emptying the Trash" value={s.warnEmptyTrash} onChange={(v) => s.set('warnEmptyTrash', v)} />
            </div>
          )}
        </>
      )}</Tabs>
      {void childrenOf}
    </div>
  );
}

// ---------- InText ----------
function InTextPane() {
  const s = useSettings() as S;
  const fam = FONT_FAMILIES.map((f) => [f, f] as [string, string]);
  const sizes = [9, 10, 11, 12, 13, 14, 16, 18, 24].map((n) => [n, `${n} pt`] as [number, string]);
  return (
    <div className="pane">
      <Tabs tabs={['New Document', 'Open and Save']}>{(t) => t === 'New Document' ? (
        <div className="col" style={{ gap: 8 }}>
          <div style={{ fontWeight: 'bold' }}>Format</div>
          <div className="col" style={{ marginLeft: 16 }}>
            <label className="radio"><input type="radio" checked={s.intextRich} onChange={() => s.set('intextRich', true)} />Rich text</label>
            <label className="radio"><input type="radio" checked={!s.intextRich} onChange={() => s.set('intextRich', false)} />Plain text</label>
            <Check label="Wrap to page" value={s.intextWrapToPage} onChange={(v) => s.set('intextWrapToPage', v)} />
            <Check label="Show ruler" value={s.intextShowRuler} onChange={(v) => s.set('intextShowRuler', v)} />
          </div>
          <div style={{ fontWeight: 'bold' }}>Window Size</div>
          <div className="row" style={{ marginLeft: 16 }}>Width: <input className="field" style={{ width: 50 }} type="number" min={20} max={200} value={s.intextWidth} onChange={(e) => s.set('intextWidth', Math.max(20, Math.min(200, +e.target.value || 75)))} /> characters
            &nbsp; Height: <input className="field" style={{ width: 50 }} type="number" min={5} max={100} value={s.intextHeight} onChange={(e) => s.set('intextHeight', Math.max(5, Math.min(100, +e.target.value || 30)))} /> lines</div>
          <div style={{ fontWeight: 'bold' }}>Font</div>
          <Row label="Plain text font:" w={130}><Pop value={s.intextPlainFont} options={fam} onChange={(v) => s.set('intextPlainFont', v)} width={150} /><Pop value={s.intextPlainSize} options={sizes} onChange={(v) => s.set('intextPlainSize', v)} width={70} /></Row>
          <Row label="Rich text font:" w={130}><Pop value={s.intextRichFont} options={fam} onChange={(v) => s.set('intextRichFont', v)} width={150} /><Pop value={s.intextRichSize} options={sizes} onChange={(v) => s.set('intextRichSize', v)} width={70} /></Row>
          <div className="mini-text dim">Files Fruit X drops into Tasks are plain text (.txt) so puzzles can read them.</div>
          <div><button className="btn" onClick={() => s.patch({ intextRich: true, intextWrapToPage: false, intextWidth: 75, intextHeight: 30, intextPlainFont: 'Monaco', intextPlainSize: 10, intextRichFont: 'Helvetica', intextRichSize: 12, intextShowRuler: true, intextIgnoreRtf: false, intextAddTxt: true, intextEncoding: 'utf8' })}>Restore All Defaults</button></div>
        </div>
      ) : (
        <div className="col" style={{ gap: 8 }}>
          <div style={{ fontWeight: 'bold' }}>When Opening a File:</div>
          <div style={{ marginLeft: 16 }}><Check label="Ignore rich text commands (show RTF files as their raw text)" value={s.intextIgnoreRtf} onChange={(v) => s.set('intextIgnoreRtf', v)} /></div>
          <div style={{ fontWeight: 'bold' }}>When Saving a File:</div>
          <div style={{ marginLeft: 16 }}><Check label="Add “.txt” extension to plain text files" value={s.intextAddTxt} onChange={(v) => s.set('intextAddTxt', v)} /></div>
          <div style={{ fontWeight: 'bold' }}>Plain Text File Encoding</div>
          <Row label="Saving files:" w={130}><Pop value={s.intextEncoding} options={[['utf8', 'Unicode (UTF-8)'], ['macroman', 'Western (Mac OS Roman)'], ['latin1', 'Western (ISO Latin 1)']]} onChange={(v) => s.set('intextEncoding', v)} width={200} /></Row>
          <div className="mini-text dim" style={{ marginLeft: 138 }}>Characters the encoding can’t hold are saved as “?”.</div>
        </div>
      )}</Tabs>
    </div>
  );
}

// ---------- Sahara ----------
function SaharaPane() {
  const s = useSettings() as S;
  const data = useSahara((x) => x.siteData);
  const fam = FONT_FAMILIES.map((f) => [f, f] as [string, string]);
  return (
    <div className="pane">
      <Tabs tabs={['General', 'Appearance', 'Privacy', 'Tabs']}>{(t) => (
        <>
          {t === 'General' && (
            <div className="col" style={{ gap: 8 }}>
              <Row label="Default web browser:" w={170}><Pop value="sahara" options={[['sahara', 'Sahara']]} onChange={() => {}} width={160} /></Row>
              <Row label="Home page:" w={170}><input className="field" value={HOME} disabled style={{ width: 240 }} /></Row>
              <Row label="" w={170}><button className="btn" disabled title="submitfolder.org is the only site there is">Set to Current Page</button></Row>
              <div className="mini-text dim" style={{ marginLeft: 178 }}>Fruit X is only connected to submitfolder.org, so the home page can’t change.</div>
              <Row label="Remove history items:" w={170}><Pop value={s.saharaHistoryLimit} options={[['day', 'After one day'], ['week', 'After one week'], ['month', 'After one month'], ['manual', 'Manually']]} onChange={(v) => { s.set('saharaHistoryLimit', v); import('../../../../sites/submitfolder/browserStore').then((m) => m.pruneHistory()); }} width={160} /></Row>
              <Row label="Open links from applications:" w={170}>
                <div className="col"><label className="radio"><input type="radio" checked={s.saharaLinksFromApps === 'window'} onChange={() => s.set('saharaLinksFromApps', 'window')} />in a new window</label>
                  <label className="radio"><input type="radio" checked={s.saharaLinksFromApps === 'tab'} onChange={() => s.set('saharaLinksFromApps', 'tab')} />in a new tab in the current window</label></div>
              </Row>
            </div>
          )}
          {t === 'Appearance' && (
            <div className="col" style={{ gap: 8 }}>
              <Row label="Standard font:" w={150}><Pop value={s.saharaStandardFont} options={fam} onChange={(v) => s.set('saharaStandardFont', v)} width={180} /></Row>
              <Row label="Fixed-width font:" w={150}><Pop value={s.saharaFixedFont} options={fam} onChange={(v) => s.set('saharaFixedFont', v)} width={180} /></Row>
            </div>
          )}
          {t === 'Privacy' && (
            <div className="col" style={{ gap: 10 }}>
              <div className="small-text">Websites can store data on this computer. submitfolder.org currently stores {Object.keys(data).length ? plural(Object.keys(data).length, 'item') : 'nothing'} (Sahara cache: {formatSize(useSahara.getState().cacheBytes)}).</div>
              <div><button className="btn" onClick={async () => { const c = await ask({ app: 'sysprefs', icon: 'sahara', message: 'Are you sure you want to remove all data stored by websites on your computer?', info: 'You can’t undo this action.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Remove Now', kind: 'default' }] }); if (c === 'Remove Now') useSahara.getState().set({ siteData: {}, cacheBytes: 0 }); }}>Remove All Website Data…</button></div>
            </div>
          )}
          {t === 'Tabs' && (
            <div className="col" style={{ gap: 8 }}>
              <Check label="Open pages in tabs instead of windows" value={s.saharaTabsInsteadOfWindows} onChange={(v) => s.set('saharaTabsInsteadOfWindows', v)} />
              <Check label="⌘-click opens a link in a new tab" value={s.saharaCmdClickTab} onChange={(v) => s.set('saharaCmdClickTab', v)} />
              <Check label="Always show tab bar" value={s.saharaShowTabBar} onChange={(v) => s.set('saharaShowTabBar', v)} />
            </div>
          )}
        </>
      )}</Tabs>
    </div>
  );
}
void HIGHLIGHTS;
