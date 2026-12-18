import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSession } from './session/session';
import { PowerScreen, BootScreen, SetupAssistant, LoginWindow, SleepScreen, OffScreen } from './session/Screens';
import { useSettings, highlightColor } from '../../core/settings';
import { useWM } from '../../wm/wm';
import { geom } from './screen';
import { installCursors } from './theme/cursors';
import { Desktop } from './desktop/Desktop';
import { MenuBar } from './menubar/MenuBar';
import { WindowLayer } from './windows/Window';
import { Dock } from './dock/Dock';
import { AlertHost, ContextMenuHost, NotificationHost, DragGhost } from './system/hosts';
import { Spotlight } from './menubar/Spotlight';
import { Stickies } from './desktop/Stickies';
import { AppSwitcher } from './system/AppSwitcher';
import { installKeyboard } from './system/keyboard';
import { installScrollClick } from './system/scrollClick';
import { Icon } from './icons/Icon';
import './register';

const MIN_W = 1024, MIN_H = 700;

function useApplySettings() {
  const s = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('graphite', s.appearance === 'Graphite');
    root.classList.toggle('arrows-together', s.scrollArrows === 'together');
    root.classList.toggle('arrows-ends', s.scrollArrows === 'ends');
    root.classList.toggle('smooth-scroll', s.smoothScroll);
    root.style.setProperty('--highlight', highlightColor(s));
    const sm = { auto: ['subpixel-antialiased', '0'], standard: ['antialiased', '0'], light: ['antialiased', '0'], medium: ['subpixel-antialiased', '0.15px'], strong: ['subpixel-antialiased', '0.3px'] }[s.fontSmoothing];
    root.style.setProperty('--smoothing', sm[0]);
    root.style.setProperty('--text-stroke', sm[1]);
    root.classList.toggle('font-light', s.fontSmoothing === 'light');
  }, [s.appearance, s.scrollArrows, s.smoothScroll, s.highlight, s.highlightOther, s.fontSmoothing]);
}

export function FruitX() {
  const phase = useSession((s) => s.phase);
  const authentic = useSettings((s) => s.authenticRes);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const screenRef = useRef<HTMLDivElement>(null);
  useApplySettings();
  useEffect(() => { installCursors(); installKeyboard(); installScrollClick(); }, []);
  useEffect(() => {
    const r = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', r); return () => window.removeEventListener('resize', r);
  }, []);

  // Authentic resolution: draw the desktop at 1280×800 and scale it up (integer scaling when possible).
  let sw = vp.w, sh = vp.h, scale = 1;
  if (authentic) {
    sw = 1280; sh = 800;
    const fit = Math.min(vp.w / sw, vp.h / sh);
    scale = fit >= 1 ? Math.floor(fit) || 1 : fit;
    if (fit >= 1 && fit - Math.floor(fit) > 0.35 && Math.floor(fit) === 1) scale = fit; // avoid tiny letterboxing on 1.x screens
  }
  const left = Math.round((vp.w - sw * scale) / 2), top = Math.round((vp.h - sh * scale) / 2);
  useLayoutEffect(() => {
    geom.scale = scale; geom.left = left; geom.top = top;
    useWM.getState().setScreen(sw, sh);
  }, [scale, left, top, sw, sh]);

  if (vp.w < MIN_W || vp.h < MIN_H) return <TooSmall w={vp.w} h={vp.h} />;

  return (
    <div className="fx-viewport">
      <div id="fx-screen" ref={screenRef} className={`fx-screen phase-${phase}`}
        style={{ width: sw, height: sh, left, top, transform: scale !== 1 ? `scale(${scale})` : undefined, imageRendering: authentic && Number.isInteger(scale) ? 'pixelated' : undefined }}>
        {phase === 'power' && <PowerScreen />}
        {phase === 'boot' && <BootScreen />}
        {phase === 'setup' && <SetupAssistant />}
        {phase === 'login' && <LoginWindow />}
        {phase === 'off' && <OffScreen />}
        {(phase === 'desktop' || (phase === 'sleep' && useSession.getState().beforeSleep === 'desktop')) && (
          <div className="desktop-session">
            <Desktop />
            <Stickies />
            <WindowLayer />
            <Dock />
            <MenuBar />
            <Spotlight />
            <NotificationHost />
            <AppSwitcher />
            <AlertHost />
            <ContextMenuHost />
            <DragGhost />
          </div>
        )}
        {phase === 'sleep' && useSession.getState().beforeSleep === 'login' && <LoginWindow />}
        {phase === 'sleep' && <SleepScreen />}
      </div>
    </div>
  );
}

function TooSmall({ w, h }: { w: number; h: number }) {
  return (
    <div className="too-small">
      <div className="too-small-panel">
        <Icon name="cornucopia" size={64} />
        <h2>Fruit X Tabby requires a larger display</h2>
        <p>Your display is {w} × {h}. Fruit X Tabby needs at least {MIN_W} × {MIN_H} pixels.</p>
        <p className="dim">Try a laptop or desktop computer, or make this window bigger. Phone editions may arrive in a future update.</p>
      </div>
    </div>
  );
}
