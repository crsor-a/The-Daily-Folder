import { useEffect, useRef, useState } from 'react';
import { useGpUI } from '../gpUI';
import { useGP } from '../gpSettings';
import { useSettings } from '../../../core/settings';
import { useDay } from '../../../core/day';
import { useFS } from '../../../core/fs';
import { GpIcon } from '../icons/GpIcon';
import { Icon, USER_PICTURES } from '../../fruitx/icons/Icon';
import { gpPowerOn, gpLogOn, gpLogOff, gpTurnOff, gpStandBy, gpWake } from './gpSession';
import { gpSound } from '../gpSound';

export function GpPower() {
  const fs = useSettings((s) => s.fullscreenOnBoot);
  const [pressed, setPressed] = useState(false);
  const press = () => { if (!pressed) { setPressed(true); gpPowerOn(); } };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  return (
    <div className="power-screen">
      <button className={`power-button ${pressed ? 'pressed' : ''}`} onClick={press} aria-label="Power">
        <svg viewBox="0 0 64 64" width="56" height="56"><path d="M32 10 V30" strokeWidth="5" strokeLinecap="round" /><path d="M20 17 A20 20 0 1 0 44 17" strokeWidth="5" fill="none" strokeLinecap="round" /></svg>
      </button>
      <label className="power-fullscreen"><input type="checkbox" checked={fs} onChange={(e) => useSettings.getState().set('fullscreenOnBoot', e.target.checked)} /> Use GlassPanes in full screen</label>
      <div className="power-caption">The Daily Folder</div>
    </div>
  );
}

export function GpBoot() {
  return (
    <div className="gp-boot">
      <GpIcon name="logo" size={96} />
      <div className="gp-boot-word">GlassPanes<sup>RT</sup></div>
      <div className="gp-boot-track"><div className="gp-boot-blocks"><span /><span /><span /></div></div>
      <div className="gp-boot-foot">GlassPanes RT · a parody operating system</div>
    </div>
  );
}

export function GpSetup() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [pic, setPic] = useState(0);
  const valid = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,30}$/.test(name.trim());
  const finish = () => {
    const u = name.trim();
    useSettings.getState().patch({ username: u, fullName: u, picture: pic });
    useFS.getState().renameHome(u.toLowerCase().replace(/[^a-z0-9._-]+/g, '') || 'user');
    useGpUI.getState().set({ phase: 'welcome' });
  };
  return (
    <div className="gp-welcome" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div className="gp-welcome-top" /><div className="gp-welcome-bottom" />
      <div className="gp-window chrome-dialog gp-active" style={{ position: 'relative', width: 560, height: 400, zIndex: 2 }}>
        <div className="gp-titlebar"><span className="gp-sysicon"><GpIcon name="logo" size={16} /></span><span className="gp-title">Welcome to GlassPanes</span></div>
        <div className="gp-body" style={{ background: '#fff' }}>
          <div style={{ height: 60, background: 'linear-gradient(90deg,#0a3fb0,#3a8ae6)', color: '#fff', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px' }}>
            <GpIcon name="logo" size={40} /><div><div style={{ fontSize: 16, fontWeight: 'bold' }}>{['Welcome to GlassPanes', 'Who will use this computer?', 'Pick a picture', 'Thank you!'][step]}</div><div style={{ fontSize: 11 }}>Step {step + 1} of 4</div></div>
          </div>
          <div style={{ flex: 1, padding: 20, lineHeight: 1.5 }}>
            {step === 0 && <p>Thanks for setting up GlassPanes RT. Choose a user name and a picture and your computer is ready. Everything is saved only in this browser.</p>}
            {step === 1 && <><p>Type your name. It appears on the Welcome screen, in the Start menu and on submitfolder.org.</p><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>Your name: <input className="gp-field" autoFocus value={name} maxLength={31} style={{ width: 220 }} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && valid) setStep(2); }} /></div></>}
            {step === 2 && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 56px)', gap: 8 }}>{USER_PICTURES.map((p, i) => <button key={p.name} title={p.name} onClick={() => setPic(i)} onDoubleClick={() => setStep(3)} style={{ padding: 2, border: pic === i ? '2px solid #316ac5' : '2px solid transparent', background: 'none' }}><Icon name={`user-${i}`} size={48} /></button>)}</div>}
            {step === 3 && <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Icon name={`user-${pic}`} size={56} /><div><b style={{ fontSize: 14 }}>{name.trim()}</b><p>Click Finish to start using GlassPanes RT.</p></div></div>}
          </div>
          <div className="gp-btnrow" style={{ padding: 10, borderTop: '1px solid #d0d0bf', background: 'var(--gp-face)', margin: 0 }}>
            <button className="gp-btn" disabled={step === 0} onClick={() => setStep(step - 1)}>&lt; Back</button>
            {step < 3 ? <button className="gp-btn default" disabled={step === 1 && !valid} onClick={() => setStep(step + 1)}>Next &gt;</button> : <button className="gp-btn default" onClick={finish}>Finish</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function GpWelcome() {
  const s = useSettings();
  const welcome = useGP((g) => g.welcomeScreen);
  const msg = useDay((d) => d.content?.loginMessage);
  const load = useDay((d) => d.load);
  const [picked, setPicked] = useState(false);
  const [pw, setPw] = useState('');
  const [hint, setHint] = useState(false);
  const [bad, setBad] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { void load(); }, []);
  useEffect(() => { if (picked) input.current?.focus(); }, [picked]);
  const go = () => { if (pw === s.password) gpLogOn(); else { gpSound('critical'); setBad(true); setPw(''); input.current?.focus(); } };
  const choose = () => { if (!s.password) gpLogOn(); else setPicked(true); };
  if (!welcome) return <ClassicLogon />;
  return (
    <div className="gp-welcome">
      <div className="gp-welcome-top" />
      <div className="gp-welcome-left">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><GpIcon name="logo" size={64} /><span className="gp-boot-word" style={{ fontSize: 34 }}>GlassPanes<sup>RT</sup></span></div>
        <div style={{ fontSize: 16 }}>To begin, click your user name</div>
      </div>
      <div className="gp-welcome-mid" />
      <div className="gp-welcome-right">
        <div className={`gp-user-tile ${picked ? 'on' : ''}`} onClick={choose}>
          <span className="pic"><Icon name={`user-${s.picture}`} size={56} /></span>
          <div>
            <div className="gp-user-name">{s.fullName || s.username}</div>
            {picked && (
              <div onClick={(e) => e.stopPropagation()}>
                <div style={{ fontSize: 11, marginTop: 4 }}>Type your password</div>
                <div className="gp-pw-row">
                  <input ref={input} type="password" value={pw} onChange={(e) => { setPw(e.target.value); setBad(false); }} onKeyDown={(e) => { if (e.key === 'Enter') go(); if (e.key === 'Escape') { setPicked(false); setPw(''); } }} />
                  <button className="gp-go" onClick={go} title="Log On">→</button>
                  {s.passwordHint && s.showHints && <button className="gp-go" style={{ background: 'radial-gradient(#6fa8ff,#2e5fd6)' }} onClick={() => setHint(!hint)} title="Password hint">?</button>}
                </div>
                {bad && <div className="gp-balloon" style={{ position: 'relative', width: 280, marginTop: 10, color: '#000' }}><b>Did you forget your password?</b><br />Please type your password again. Be sure to use the correct uppercase and lowercase letters.</div>}
                {hint && <div style={{ fontSize: 11, marginTop: 6 }}>Password hint: {s.passwordHint}</div>}
              </div>
            )}
          </div>
        </div>
        {msg && <div style={{ fontSize: 12, fontStyle: 'italic', marginLeft: 8 }}>{msg}</div>}
      </div>
      <div className="gp-welcome-bottom">
        {s.showPowerButtons ? <button className="gp-turnoff-btn" onClick={() => useGpUI.getState().set({ fade: 'turnoff' })}><GpIcon name="power" size={24} />Turn off computer</button> : <span />}
        <div className="gp-welcome-help">After you log on, you can add or change accounts. Just go to Command Panel and click User Accounts.</div>
      </div>
      <GpEndDialog />
    </div>
  );
}

function ClassicLogon() {
  const s = useSettings();
  const [user, setUser] = useState(s.username); const [pw, setPw] = useState(''); const [err, setErr] = useState('');
  const ok = () => {
    if (user.trim().toLowerCase() !== s.username.toLowerCase()) { gpSound('critical'); setErr('The system could not log you on. Make sure your User name is correct.'); return; }
    if (pw !== s.password) { gpSound('critical'); setErr('The system could not log you on. Make sure your password is correct, then type your password again. Letters in passwords must be typed using the correct case.'); setPw(''); return; }
    gpLogOn();
  };
  return (
    <div className="gp-welcome" style={{ background: '#3a6ea5' }}>
      <div className="gp-window chrome-dialog gp-active gp-classic-logon">
        <div className="gp-titlebar"><span className="gp-title">Log On to GlassPanes</span></div>
        <div className="gp-body">
          <div style={{ height: 70, background: 'linear-gradient(90deg,#0a3fb0,#3a8ae6)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', color: '#fff' }}><GpIcon name="logo" size={44} /><span className="gp-boot-word" style={{ fontSize: 26 }}>GlassPanes<sup>RT</sup></span></div>
          <div style={{ padding: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: 8, alignItems: 'center' }}>
              <span>User name:</span><input className="gp-field" value={user} onChange={(e) => setUser(e.target.value)} />
              <span>Password:</span><input className="gp-field" type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ok()} />
            </div>
            {err && <div style={{ color: '#b00', marginTop: 8 }}>{err}</div>}
            <div className="gp-btnrow"><button className="gp-btn default" onClick={ok}>OK</button><button className="gp-btn" onClick={() => { setPw(''); setErr(''); }}>Cancel</button><button className="gp-btn" onClick={() => useGpUI.getState().set({ fade: 'turnoff' })}>Shut Down...</button></div>
          </div>
        </div>
      </div>
      <GpEndDialog />
    </div>
  );
}

/** Log Off / Turn Off dialogs, with the color draining out of the screen behind them. */
export function GpEndDialog() {
  const fade = useGpUI((s) => s.fade);
  const phase = useGpUI((s) => s.phase);
  useEffect(() => {
    if (!fade) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); useGpUI.getState().set({ fade: null }); } };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [fade]);
  if (!fade) return null;
  const cancel = () => useGpUI.getState().set({ fade: null });
  return (
    <>
      <div className="gp-grayscale" onMouseDown={(e) => e.preventDefault()} />
      <div className="gp-endbox">
        <div className="gp-endbox-head"><span>{fade === 'logoff' ? 'Log Off GlassPanes' : 'Turn off computer'}</span><GpIcon name="logo" size={28} /></div>
        <div className="gp-endbox-body">
          {fade === 'logoff' ? (
            <button onClick={() => void gpLogOff()} autoFocus><GpIcon name="key" size={36} />Log Off</button>
          ) : (
            <>
              <button onClick={() => { if (phase === 'desktop') gpStandBy(); else gpStandBy(); }}><GpIcon name="standby" size={36} />Stand By</button>
              <button onClick={() => void gpTurnOff(false)} autoFocus><GpIcon name="turnoff" size={36} />Turn Off</button>
              <button onClick={() => void gpTurnOff(true)}><GpIcon name="restart" size={36} />Restart</button>
            </>
          )}
        </div>
        <div className="gp-endbox-foot"><button className="gp-btn" onClick={cancel}>Cancel</button></div>
      </div>
    </>
  );
}

export function GpLoggingOn() {
  return <div className="gp-welcome" style={{ alignItems: 'center', justifyContent: 'center' }}><div className="gp-welcome-top" /><div className="gp-welcome-big">welcome</div><div className="gp-welcome-bottom" /></div>;
}
export function GpStatus({ text }: { text: string }) {
  return <div className="gp-welcome" style={{ alignItems: 'center', justifyContent: 'center' }}><div className="gp-welcome-top" /><div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 18 }}><GpIcon name="logo" size={48} />{text}</div><div className="gp-welcome-bottom" /></div>;
}
export function GpSafe() {
  useEffect(() => {
    let armed = false; const t = window.setTimeout(() => { armed = true; }, 1200);
    const on = () => { if (armed) { armed = false; gpPowerOn(); } };
    window.addEventListener('keydown', on); window.addEventListener('mousedown', on);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', on); window.removeEventListener('mousedown', on); };
  }, []);
  return <div className="gp-safe">It’s now safe to turn off your computer.<small>Press any key to start up</small></div>;
}
export function GpStandby() {
  useEffect(() => {
    let armed = false; const t = window.setTimeout(() => { armed = true; }, 600);
    const w = () => { if (armed) gpWake(); };
    window.addEventListener('keydown', w); window.addEventListener('mousedown', w);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', w); window.removeEventListener('mousedown', w); };
  }, []);
  return <div className="gp-standby" />;
}
