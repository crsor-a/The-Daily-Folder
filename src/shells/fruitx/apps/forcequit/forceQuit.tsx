import { useState } from 'react';
import { useWM, APP_NAMES } from '../../../../wm/wm';
import { registerWindowType } from '../../windows/registry';
import { Icon } from '../../icons/Icon';
import { ask } from '../../system/alerts';
import { forceQuitApp } from '../../system/actions';
import type { AppId } from '../../../../core/fs';

export function openForceQuit() {
  useWM.getState().open({ type: 'force-quit', app: 'system', title: 'Force Quit Applications', w: 340, h: 360, resizable: false, noMinimize: true, center: true, singleton: 'force-quit', remember: false });
}
function ForceQuit() {
  const running = useWM((s) => s.running) as AppId[];
  const active = useWM((s) => s.active) as AppId;
  const [sel, setSel] = useState<AppId>(active);
  const pick = running.includes(sel) ? sel : running[0];
  const go = async () => {
    if (pick === 'seeker') {
      const c = await ask({ app: 'none', icon: 'seeker', message: 'Do you want to relaunch Seeker?', info: 'Seeker windows will close and reopen when needed.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Relaunch', kind: 'default' }] });
      if (c === 'Relaunch') forceQuitApp('seeker');
      return;
    }
    const c = await ask({ app: 'none', icon: pick === 'sysprefs' ? 'sysprefs' : pick, message: `Do you want to force “${APP_NAMES[pick]}” to quit?`, info: 'You will lose any unsaved changes.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Force Quit', kind: 'default' }] });
    if (c === 'Force Quit') forceQuitApp(pick);
  };
  return (
    <div className="win-content force-quit">
      <div className="small-text">If an application doesn’t respond for a while, select its name and click Force Quit.</div>
      <div className="fq-list aqua-scroll">
        {running.map((a) => (
          <div key={a} className={`fq-row ${pick === a ? 'sel' : ''}`} onClick={() => setSel(a)} onDoubleClick={() => { setSel(a); void go(); }}>
            <Icon name={a === 'sysprefs' ? 'sysprefs' : a} size={20} /><span>{APP_NAMES[a]}</span>
          </div>
        ))}
      </div>
      <div className="mini-text dim">You can open this window by pressing Option-Command-Escape.</div>
      <div className="btn-row"><button className="btn default still" onClick={() => void go()}>{pick === 'seeker' ? 'Relaunch' : 'Force Quit'}</button></div>
    </div>
  );
}
registerWindowType('force-quit', { component: ForceQuit, chrome: 'titled' });
