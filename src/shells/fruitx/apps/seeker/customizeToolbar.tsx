import { useState } from 'react';
import { useUI } from '../../../../ui/ui';
import { useSettings, DEFAULT_TOOLBAR } from '../../../../core/settings';

const ALL: { k: string; label: string }[] = [
  { k: 'back', label: 'Back' }, { k: 'path', label: 'Path' }, { k: 'view', label: 'View' }, { k: 'action', label: 'Action' },
  { k: 'quicklook', label: 'Quick Look' }, { k: 'getinfo', label: 'Get Info' }, { k: 'newfolder', label: 'New Folder' }, { k: 'delete', label: 'Delete' },
  { k: 'flex', label: 'Flexible Space' }, { k: 'search', label: 'Search' },
];
function Sheet({ close }: { close: () => void }) {
  const s = useSettings();
  const [items, setItems] = useState<string[]>(s.toolbarItems);
  const [display, setDisplay] = useState(s.toolbarDisplay);
  const toggle = (k: string) => setItems((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : ALL.map((a) => a.k).filter((x) => x === k || cur.includes(x))));
  const move = (k: string, d: -1 | 1) => setItems((cur) => { const i = cur.indexOf(k); const j = i + d; if (i < 0 || j < 0 || j >= cur.length) return cur; const n = [...cur]; [n[i], n[j]] = [n[j], n[i]]; return n; });
  return (
    <div style={{ width: 460 }}>
      <div style={{ fontWeight: 'bold', marginBottom: 10 }}>Choose the items for the toolbar and their order.</div>
      <div className="customize-list">
        {ALL.map((a) => (
          <div key={a.k} className="row customize-row">
            <label className="check" style={{ flex: 1 }}><input type="checkbox" checked={items.includes(a.k)} onChange={() => toggle(a.k)} />{a.label}</label>
            <button className="btn small square" disabled={!items.includes(a.k) || items.indexOf(a.k) === 0} onClick={() => move(a.k, -1)}>▲</button>
            <button className="btn small square" disabled={!items.includes(a.k) || items.indexOf(a.k) === items.length - 1} onClick={() => move(a.k, 1)}>▼</button>
          </div>
        ))}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        Show:
        <span className="popup"><span>{{ iconText: 'Icon & Text', icon: 'Icon Only', text: 'Text Only' }[display]}</span>
          <select value={display} onChange={(e) => setDisplay(e.target.value as any)}><option value="iconText">Icon & Text</option><option value="icon">Icon Only</option><option value="text">Text Only</option></select></span>
        <span style={{ flex: 1 }} />
        <button className="btn" onClick={() => { setItems([...DEFAULT_TOOLBAR]); setDisplay('icon'); }}>Use Default Set</button>
        <button className="btn default" onClick={() => { s.patch({ toolbarItems: items, toolbarDisplay: display }); close(); }}>Done</button>
      </div>
    </div>
  );
}
export function customizeToolbar(winId: string) { useUI.getState().sheet(winId, { render: (close) => <Sheet close={close} /> }); }
