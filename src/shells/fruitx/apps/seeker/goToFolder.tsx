import { useState } from 'react';
import { useUI } from '../../../../ui/ui';
import { useFS, resolvePath } from '../../../../core/fs';
import { store } from '../../../../core/storage';
import { navigate } from './seekerApp';
import { playAlert } from '../../../../core/sound';

function GoSheet({ winId, close }: { winId: string; close: () => void }) {
  const [v, setV] = useState(store.get<string>('seeker:lastGo', '~/'));
  const [err, setErr] = useState(false);
  const go = () => {
    const id = resolvePath(useFS.getState().nodes, v);
    const n = id ? useFS.getState().nodes[id] : null;
    if (!n || (n.kind !== 'folder' && n.kind !== 'volume')) { playAlert(); setErr(true); return; }
    store.set('seeker:lastGo', v);
    close(); navigate(winId, id!);
  };
  return (
    <div style={{ width: 380 }}>
      <div style={{ marginBottom: 8 }}>Go to the folder:</div>
      <input className="field" autoFocus style={{ width: '100%' }} value={v} onChange={(e) => { setV(e.target.value); setErr(false); }}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') close(); }} />
      <div className="mini-text" style={{ color: err ? '#b00' : '#777', marginTop: 4, minHeight: 14 }}>{err ? 'The folder can’t be found.' : 'Examples: ~/Documents, /Tasks, /Users'}</div>
      <div className="btn-row" style={{ marginTop: 12 }}><button className="btn" onClick={close}>Cancel</button><button className="btn default" onClick={go}>Go</button></div>
    </div>
  );
}
export function showGoToFolder(winId: string) {
  useUI.getState().sheet(winId, { render: (close) => <GoSheet winId={winId} close={close} /> });
}
