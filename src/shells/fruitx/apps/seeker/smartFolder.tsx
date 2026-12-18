import { useState } from 'react';
import { useUI } from '../../../../ui/ui';
import { useSettings } from '../../../../core/settings';
import { useWM } from '../../../../wm/wm';
import { uid } from '../../../../core/format';
import { navigate } from './seekerApp';

function Sheet({ winId, query, scope, close }: { winId: string; query: string; scope: string; close: () => void }) {
  const [name, setName] = useState(query.slice(0, 40));
  const [sidebar, setSidebar] = useState(true);
  const save = () => {
    const s = useSettings.getState(); const id = uid('ss');
    s.set('savedSearches', [...s.savedSearches, { id, name: name.trim() || 'Smart Folder', query, scope }]);
    if (!sidebar) s.set('sidebar', { ...s.sidebar, ['saved:' + id]: false });
    close();
    useWM.getState().setProps(winId, { query: '' });
    navigate(winId, 'search:saved:' + id);
  };
  return (
    <div style={{ width: 360 }}>
      <div className="row"><span style={{ width: 70 }} className="lbl-r">Save As:</span><input className="field" autoFocus style={{ flex: 1 }} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') save(); if (e.key === 'Escape') close(); }} /></div>
      <div className="row" style={{ marginTop: 8, marginLeft: 78 }}><label className="check"><input type="checkbox" checked={sidebar} onChange={(e) => setSidebar(e.target.checked)} />Add To Sidebar</label></div>
      <div className="btn-row" style={{ marginTop: 14 }}><button className="btn" onClick={close}>Cancel</button><button className="btn default" onClick={save}>Save</button></div>
    </div>
  );
}
export function saveSearch(winId: string, query: string, scope: string) {
  useUI.getState().sheet(winId, { render: (close) => <Sheet winId={winId} query={query} scope={scope} close={close} /> });
}
