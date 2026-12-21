import { useState } from 'react';
import { useFS, extOf, gameForExt, GAME_FILE_TYPES } from '../../../core/fs';
import { useGpUI } from '../gpUI';
import { GpIcon } from '../icons/GpIcon';
import { gpOpenFile } from '../system/gpActions';
import { gpName } from '../gpNames';
import type { GpAppId } from '../../../wm/wm';

/** "GlassPanes cannot open this file" → choose a program from the list. */
export function openWithDialog(id: string) {
  const n = useFS.getState().nodes[id]; if (!n) return;
  useGpUI.getState().modal({ title: 'Open With', width: 400, render: (close) => <Body id={id} close={close} /> });
}
function Body({ id, close }: { id: string; close: () => void }) {
  const n = useFS((s) => s.nodes[id]);
  const [sel, setSel] = useState<GpAppId>(() => gameForExt(extOf(useFS.getState().nodes[id]?.name ?? '')) ?? 'scratchpad');
  if (!n) return null;
  const game = gameForExt(extOf(n.name));
  const progs: [GpAppId, string][] = [...(game ? [[game, GAME_FILE_TYPES[game].name] as [GpAppId, string]] : []), ['scratchpad', 'Scratchpad'], ['ruminator', 'Internet Ruminator']];
  return (
    <div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><GpIcon name="question" size={32} /><div>Choose the program you want to use to open this file:<br /><b>File:</b> {gpName(n, true)}</div></div>
      <div className="gp-list" style={{ height: 120, marginTop: 10 }}>{progs.map(([p, l]) => <div key={p} className={`gp-list-row ${sel === p ? 'sel' : ''}`} onClick={() => setSel(p)} onDoubleClick={() => { close(); gpOpenFile(n, p); }}><GpIcon name={p} size={16} />{l}</div>)}</div>
      <div className="gp-btnrow"><button className="gp-btn default" onClick={() => { close(); gpOpenFile(n, sel); }}>OK</button><button className="gp-btn" onClick={close}>Cancel</button></div>
    </div>
  );
}
