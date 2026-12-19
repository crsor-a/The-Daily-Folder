import { useEffect, useLayoutEffect, useState } from 'react';
import { useGpUI } from './gpUI';
import { useGP } from './gpSettings';
import { useWM, setBaseApp } from '../../wm/wm';
import { useOS } from '../../core/os';
import { geom } from '../fruitx/screen';
import { GpPower, GpBoot, GpSetup, GpWelcome, GpLoggingOn, GpStatus, GpSafe, GpStandby, GpEndDialog } from './session/GpScreens';
import { gpPowerOn } from './session/gpSession';
import { GpDesktop } from './desktop/GpDesktop';
import { GpWindowLayer } from './windows/GpWindow';
import { Taskbar } from './taskbar/Taskbar';
import { StartMenu } from './startmenu/StartMenu';
import { GpAlertHost, GpModalHost, GpBalloonHost, GpContextMenuHost, GpTooltip } from './system/hosts';
import { DragGhost } from '../fruitx/system/hosts';
import { Stickies } from '../fruitx/desktop/Stickies';
import { installGpKeyboard } from './system/gpKeyboard';
import { installGpCursors } from './theme/gpCursors';
import { GpSwitcher, GpProgress } from './system/extras';
import { GpIcon } from './icons/GpIcon';
import './theme/gp.css';
import './theme/gpApps.css';
import './register';

export function GlassPanes() {
  const phase = useGpUI((s) => s.phase);
  const g = useGP();
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    setBaseApp('explorer'); installGpKeyboard(); installGpCursors();
    if (useOS.getState().consumeBoot()) gpPowerOn();
    const r = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', r); return () => window.removeEventListener('resize', r);
  }, []);
  let sw = vp.w, sh = vp.h, scale = 1;
  if (g.authenticRes) { sw = 1024; sh = 768; const fit = Math.min(vp.w / sw, vp.h / sh); scale = fit >= 1 ? Math.floor(fit) || 1 : fit; }
  const left = Math.round((vp.w - sw * scale) / 2), top = Math.round((vp.h - sh * scale) / 2);
  useLayoutEffect(() => { geom.scale = scale; geom.left = left; geom.top = top; useWM.getState().setScreen(sw, sh); }, [scale, left, top, sw, sh]);
  const cls = ['gp', `scheme-${g.scheme}`, g.fontSize !== 'normal' ? `font-${g.fontSize}` : '', g.smoothing === 'cleartype' ? 'cleartype' : '', g.colorQuality === 16 ? 'color16' : '', g.menuFade ? 'menu-fade' : '', g.menuShadows ? 'menu-shadows' : ''].join(' ');
  if (vp.w < 1024 || vp.h < 700) {
    return (
      <div className={cls} style={{ background: '#3a6ea5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="gp-window chrome-dialog gp-active" style={{ position: 'relative', width: 380 }}>
          <div className="gp-titlebar"><span className="gp-title">GlassPanes RT</span></div>
          <div className="gp-body gp-msgbody"><div className="gp-msgrow"><GpIcon name="warning" size={32} /><div className="gp-msgtext">GlassPanes RT requires a display of at least 1024 × 700.{'\n\n'}Your display is {vp.w} × {vp.h}. Try a laptop or desktop computer, or make this window bigger.</div></div></div>
        </div>
      </div>
    );
  }
  return (
    <div className={cls}>
      <div id="fx-screen" className="fx-screen" style={{ width: sw, height: sh, left, top, transform: scale !== 1 ? `scale(${scale})` : undefined }}>
        {phase === 'power' && <GpPower />}
        {phase === 'boot' && <GpBoot />}
        {phase === 'off' && <div className="gp-black" />}
        {phase === 'setup' && <GpSetup />}
        {phase === 'welcome' && <GpWelcome />}
        {phase === 'loggingon' && <GpLoggingOn />}
        {phase === 'loggingoff' && <GpStatus text="Saving your settings..." />}
        {phase === 'shuttingdown' && <GpStatus text="GlassPanes is shutting down..." />}
        {phase === 'safe' && <GpSafe />}
        {(phase === 'desktop' || phase === 'standby') && (
          <div className="desktop-session">
            <GpDesktop />
            <Stickies />
            <GpWindowLayer />
            <Taskbar />
            <StartMenu />
            <GpSwitcher />
            <GpProgress />
            <GpBalloonHost />
            <GpModalHost />
            <GpAlertHost />
            <GpContextMenuHost />
            <GpTooltip />
            <DragGhost />
            <GpEndDialog />
          </div>
        )}
        {phase === 'standby' && <GpStandby />}
        <div className="gp-screen-filter" />
      </div>
    </div>
  );
}
