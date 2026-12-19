import { useEffect, useRef, useState } from 'react';
import { useSession, powerOn, logIn, sleep, confirmEnd, wake } from './session';
import { useSettings, computerName } from '../../../core/settings';
import { useDay } from '../../../core/day';
import { useFS } from '../../../core/fs';
import { Icon, USER_PICTURES } from '../icons/Icon';
import { playAlert } from '../../../core/sound';
import { Wallpaper } from '../desktop/Wallpaper';
import { OS_NAME } from '../../../core/version';

export function PowerScreen() {
  const fs = useSettings((s) => s.fullscreenOnBoot);
  const [pressed, setPressed] = useState(false);
  const press = () => { if (pressed) return; setPressed(true); powerOn(); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="power-screen">
      <button className={`power-button ${pressed ? 'pressed' : ''}`} onClick={press} aria-label="Power">
        <svg viewBox="0 0 64 64" width="56" height="56"><path d="M32 10 V30" strokeWidth="5" strokeLinecap="round" /><path d="M20 17 A20 20 0 1 0 44 17" strokeWidth="5" fill="none" strokeLinecap="round" /></svg>
      </button>
      <label className="power-fullscreen" onClick={(e) => e.stopPropagation()}>
        <input type="checkbox" checked={fs} onChange={(e) => useSettings.getState().set('fullscreenOnBoot', e.target.checked)} /> Use Fruit X in full screen
      </label>
      <div className="power-caption">The Daily Folder</div>
    </div>
  );
}

export function BootScreen() {
  const snow = useDay((s) => s.content?.seasonal?.snowOnLogo);
  return (
    <div className="boot-screen">
      <div className="boot-logo"><Icon name="cornucopia" size={120} />{snow && <span className="snowcap" />}</div>
      <svg className="boot-spinner" viewBox="0 0 32 32" width="28" height="28">
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x="14.6" y="2" width="2.8" height="8" rx="1.4" fill="#4b4b4b" opacity={0.15 + (i / 12) * 0.85} transform={`rotate(${i * 30} 16 16)`} />)}
      </svg>
      <div className="boot-parody">Fruit X Tabby · a parody operating system</div>
    </div>
  );
}

export function SetupAssistant() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [pic, setPic] = useState(0);
  const valid = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,30}$/.test(name.trim());
  const finish = () => {
    const username = name.trim();
    useSettings.getState().patch({ username, fullName: username, picture: pic });
    useFS.getState().renameHome(username.toLowerCase().replace(/[^a-z0-9._-]+/g, '') || 'user');
    logIn();
  };
  return (
    <div className="setup-screen">
      <Wallpaper blur />
      <div className="setup-panel">
        <div className="setup-side">
          <Icon name="cornucopia" size={96} />
          <ol className="setup-steps">
            {['Welcome', 'Your Account', 'Your Picture', 'Thank You'].map((s, i) => <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''}>{s}</li>)}
          </ol>
        </div>
        <div className="setup-main">
          {step === 0 && (
            <div className="setup-page welcome">
              <h1>Welcome</h1>
              <p>Thanks for setting up {OS_NAME}. This only takes a moment: choose a username and a picture, and your computer is ready.</p>
              <p className="dim small-text">{OS_NAME} is part of The Daily Folder. Everything here is saved only in this browser.</p>
            </div>
          )}
          {step === 1 && (
            <div className="setup-page">
              <h2>Create Your Account</h2>
              <p>Type the name you want to use on this computer. It appears on the login window, in the menu bar and on submitfolder.org.</p>
              <div className="row" style={{ marginTop: 18 }}>
                <span className="lbl-r" style={{ width: 90 }}>Username:</span>
                <input className="field" style={{ width: 240 }} autoFocus value={name} maxLength={31}
                  onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && valid) setStep(2); }} />
              </div>
              {!valid && name.length > 0 && <p className="small-text" style={{ color: '#b00', marginLeft: 98 }}>Use letters, numbers, spaces, periods, dashes or underscores.</p>}
            </div>
          )}
          {step === 2 && (
            <div className="setup-page">
              <h2>Choose a Picture</h2>
              <p>This picture appears next to your name on the login window.</p>
              <div className="pic-grid">
                {USER_PICTURES.map((p, i) => (
                  <button key={p.name} className={`pic ${pic === i ? 'on' : ''}`} onClick={() => setPic(i)} onDoubleClick={() => setStep(3)} title={p.name}>
                    <Icon name={`user-${i}`} size={56} />
                  </button>
                ))}
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="setup-page welcome">
              <h1>Thank You</h1>
              <div className="row" style={{ gap: 14, margin: '10px 0 16px' }}>
                <Icon name={`user-${pic}`} size={64} className="user-pic-frame" />
                <div><div style={{ fontWeight: 'bold', fontSize: 15 }}>{name.trim()}</div><div className="dim small-text">{computerName({ fullName: name.trim(), username: name.trim() })}</div></div>
              </div>
              <p>Your computer is ready. Click Go to start using {OS_NAME}.</p>
            </div>
          )}
          <div className="btn-row setup-buttons">
            {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Go Back</button>}
            {step < 3 && <button className="btn default" disabled={step === 1 && !valid} onClick={() => setStep(step + 1)}>Continue</button>}
            {step === 3 && <button className="btn default" onClick={finish}>Go</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginWindow() {
  const s = useSettings();
  const msg = useDay((d) => d.content?.loginMessage);
  const load = useDay((d) => d.load);
  const [picked, setPicked] = useState(false);
  const [pw, setPw] = useState('');
  const [shaking, setShaking] = useState(false);
  const [fails, setFails] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { load(); }, []);
  useEffect(() => { if (picked) input.current?.focus(); }, [picked]);
  const choose = () => { if (!s.password) { logIn(); return; } setPicked(true); };
  const submit = () => {
    if (pw === s.password) { logIn(); return; }
    playAlert(); setShaking(true); window.setTimeout(() => setShaking(false), 420); setPw(''); setFails((f) => f + 1); input.current?.focus();
  };
  return (
    <div className="login-screen">
      <Wallpaper blur dim />
      <div className={`login-panel ${shaking ? 'shake' : ''}`}>
        <div className="login-wordmark"><Icon name="cornucopia" size={44} /><span>Fruit X <b>Tabby</b></span></div>
        <div className="login-users">
          <button className={`user-tile ${picked ? 'picked' : ''}`} onClick={choose}>
            <Icon name={`user-${s.picture}`} size={72} className="user-pic-frame" />
            <span className="user-name">{s.fullName || s.username}</span>
          </button>
        </div>
        {msg && !picked && <div className="login-message">{msg}</div>}
        {picked && (
          <div className="login-pw">
            <input ref={input} type="password" className="field" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') { setPicked(false); setPw(''); } }} />
            {s.showHints && fails >= 3 && s.passwordHint && <div className="login-hint">Password Hint: {s.passwordHint}</div>}
            <div className="btn-row" style={{ justifyContent: 'center', marginTop: 10 }}>
              <button className="btn" onClick={() => { setPicked(false); setPw(''); }}>Back</button>
              <button className="btn default" onClick={submit}>Log In</button>
            </div>
          </div>
        )}
      </div>
      {s.showPowerButtons && (
        <div className="login-power">
          <button onClick={() => sleep()}><span className="lp-icon">☾</span>Sleep</button>
          <button onClick={() => confirmEnd('restart', true)}><span className="lp-icon">↻</span>Restart</button>
          <button onClick={() => confirmEnd('shutdown', true)}><span className="lp-icon">⏻</span>Shut Down</button>
        </div>
      )}
    </div>
  );
}

export function SleepScreen() {
  useEffect(() => {
    let armed = false; const t = window.setTimeout(() => { armed = true; }, 600);
    const w = () => { if (armed) wake(); };
    window.addEventListener('keydown', w); window.addEventListener('mousedown', w);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', w); window.removeEventListener('mousedown', w); };
  }, []);
  return <div className="sleep-screen" />;
}

export function OffScreen() {
  const restarting = useSession((s) => s.restarting);
  useEffect(() => {
    let armed = false; const t = window.setTimeout(() => { armed = true; }, 1200);
    const on = () => { if (armed && !useSession.getState().restarting) { armed = false; powerOn(); } };
    window.addEventListener('keydown', on); window.addEventListener('mousedown', on);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', on); window.removeEventListener('mousedown', on); };
  }, []);
  return <div className="off-screen">{!restarting && <div className="off-hint">Press any key to start up</div>}</div>;
}
