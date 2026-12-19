import { useGpUI } from '../gpUI';
import { gpWindowType } from '../windows/gpRegistry';
import { GpIcon } from '../icons/GpIcon';
import { visibleWins } from './gpKeyboard';

export function GpSwitcher() {
  const sw = useGpUI((s) => s.switcher);
  if (!sw) return null;
  const wins = visibleWins();
  const cur = wins[sw.index];
  return (
    <div className="gp-switcher">
      <div className="gp-switcher-row">{wins.slice(0, 14).map((w, i) => <div key={w.id} className={`gp-switcher-item ${i === sw.index ? 'on' : ''}`}><GpIcon name={gpWindowType(w.type)?.icon(w) ?? 'doc-generic'} size={32} /></div>)}</div>
      <div className="gp-switcher-name">{cur?.title}</div>
    </div>
  );
}

export function GpProgress() {
  const p = useGpUI((s) => s.progress);
  if (!p) return null;
  return (
    <div className="gp-modal-overlay" style={{ zIndex: 22000 }}>
      <div className="gp-window chrome-dialog gp-active" style={{ position: 'absolute', left: '50%', top: '35%', transform: 'translate(-50%,-50%)', width: 380 }}>
        <div className="gp-titlebar"><span className="gp-title">{p.title.replace('...', '')}</span></div>
        <div className="gp-body gp-dialog-body">
          <div className="gp-flying"><GpIcon name="folder" size={32} /><span className="gp-paper" /><span className="gp-paper d2" /><span className="gp-paper d3" /><GpIcon name="folder-open" size={32} /></div>
          <div style={{ margin: '8px 0 4px' }}>{p.names[p.names.length - 1]}</div>
          <div className="gp-progress"><div style={{ width: '80%' }} /></div>
          <div style={{ marginTop: 4 }}>{p.names.length} items remaining</div>
        </div>
      </div>
    </div>
  );
}
