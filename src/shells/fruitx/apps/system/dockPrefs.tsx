import { useSettings } from '../../../../core/settings';
import { useWM } from '../../../../wm/wm';
import { registerWindowType } from '../../windows/registry';

export function openDockPrefs() {
  useWM.getState().open({ type: 'dock-prefs', app: 'system', title: 'Dock', w: 440, h: 330, resizable: false, center: true, singleton: 'dock-prefs', remember: false });
}
function DockPrefs() {
  const s = useSettings();
  return (
    <div className="win-content dock-prefs">
      <div className="pane-row"><span className="pane-label" style={{ width: 120 }}>Size:</span><div className="col" style={{ flex: 1 }}>
        <input type="range" className="slider" min={24} max={96} value={s.dockSize} onChange={(e) => s.set('dockSize', +e.target.value)} />
        <div className="slider-labels"><span>Small</span><span>Large</span></div></div></div>
      <div className="pane-row"><span className="pane-label" style={{ width: 120 }}><label className="check"><input type="checkbox" checked={s.dockMagnify} onChange={(e) => s.set('dockMagnify', e.target.checked)} />Magnification:</label></span><div className="col" style={{ flex: 1 }}>
        <input type="range" className="slider" min={32} max={128} value={s.dockMagSize} disabled={!s.dockMagnify} onChange={(e) => s.set('dockMagSize', +e.target.value)} />
        <div className="slider-labels"><span>Min</span><span>Max</span></div></div></div>
      <div className="pane-row"><span className="pane-label" style={{ width: 120 }}>Position on screen:</span><div className="row">
        {(['left', 'bottom', 'right'] as const).map((p) => <label key={p} className="radio"><input type="radio" checked={s.dockPosition === p} onChange={() => s.set('dockPosition', p)} />{p[0].toUpperCase() + p.slice(1)}</label>)}</div></div>
      <div className="pane-row"><span className="pane-label" style={{ width: 120 }}>Minimize using:</span>
        <span className="popup" style={{ minWidth: 130 }}><span>{s.minimizeEffect === 'genie' ? 'Genie Effect' : 'Scale Effect'}</span>
          <select value={s.minimizeEffect} onChange={(e) => s.set('minimizeEffect', e.target.value as any)}><option value="genie">Genie Effect</option><option value="scale">Scale Effect</option></select></span></div>
      <div className="pane-row"><span className="pane-label" style={{ width: 120 }} /><div className="col">
        <label className="check"><input type="checkbox" checked={s.animateOpening} onChange={(e) => s.set('animateOpening', e.target.checked)} />Animate opening applications</label>
        <label className="check"><input type="checkbox" checked={s.dockAutohide} onChange={(e) => s.set('dockAutohide', e.target.checked)} />Automatically hide and show the Dock</label>
      </div></div>
    </div>
  );
}
registerWindowType('dock-prefs', { component: DockPrefs, chrome: 'titled' });
