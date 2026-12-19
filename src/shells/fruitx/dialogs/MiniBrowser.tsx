import { useState } from 'react';
import { useFS, childrenOf, canModifyFolder, ancestry, type FsNode } from '../../../core/fs';
import { store } from '../../../core/storage';
import { Icon } from '../icons/Icon';
import { iconForNode } from '../icons/nodeIcon';
import { NodeIcon, displayName } from '../desktop/FileIcon';
import { sortNodes } from '../system/iconLayout';
import { finderDate } from '../../../core/time';

export const PLACES: { id: string; label?: string }[] = [
  { id: 'root' }, { id: 'desktop' }, { id: 'home' }, { id: 'documents' }, { id: 'downloads' }, { id: 'tasks' }, { id: 'finished' }, { id: 'applications' },
];
export function recentPlaces(): string[] { return store.get<string[]>('recentPlaces', []).filter((id) => useFS.getState().nodes[id]); }
export function addRecentPlace(id: string) { store.set('recentPlaces', [id, ...recentPlaces().filter((x) => x !== id)].slice(0, 5)); }

export function MiniBrowser({ folder, setFolder, selected, setSelected, canChoose, onChoose, height = 230 }: {
  folder: string; setFolder: (id: string) => void; selected: string | null; setSelected: (id: string | null) => void;
  canChoose: (n: FsNode) => boolean; onChoose: (n: FsNode) => void; height?: number;
}) {
  const nodes = useFS((s) => s.nodes);
  const [back, setBack] = useState<string[]>([]);
  const [fwd, setFwd] = useState<string[]>([]);
  const go = (id: string) => { if (id === folder) return; setBack([...back, folder]); setFwd([]); setFolder(id); setSelected(null); };
  const items = sortNodes(childrenOf(nodes, folder), 'name', nodes);
  const chain = ancestry(nodes, folder);
  return (
    <div className="mini-browser">
      <div className="mini-nav">
        <div className="seg">
          <button className="tbtn" disabled={!back.length} onClick={() => { const p = back[back.length - 1]; setBack(back.slice(0, -1)); setFwd([folder, ...fwd]); setFolder(p); setSelected(null); }}>◀</button>
          <button className="tbtn" disabled={!fwd.length} onClick={() => { const n = fwd[0]; setFwd(fwd.slice(1)); setBack([...back, folder]); setFolder(n); setSelected(null); }}>▶</button>
        </div>
        <span className="popup small" style={{ minWidth: 180 }}>
          <Icon name={iconForNode(nodes[folder])} size={14} /><span style={{ marginLeft: 4 }}>{nodes[folder]?.name}</span>
          <select value={folder} onChange={(e) => go(e.target.value)}>{[...chain].reverse().map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
        </span>
      </div>
      <div className="mini-body" style={{ height }}>
        <div className="sidebar mini-sidebar aqua-scroll">
          <div className="sidebar-header">DEVICES</div>
          <MiniPlace id="root" active={folder === 'root'} onClick={() => go('root')} />
          <div className="sidebar-header">PLACES</div>
          {PLACES.slice(1).map((p) => <MiniPlace key={p.id} id={p.id} active={folder === p.id} onClick={() => go(p.id)} />)}
        </div>
        <div className="mini-list aqua-scroll">
          <table className="table">
            <thead><tr><th>Name</th><th style={{ width: 140 }}>Date Modified</th></tr></thead>
            <tbody>
              {items.map((n) => {
                const isFolder = n.kind === 'folder' || n.kind === 'volume';
                const ok = isFolder ? !n.noPermission : canChoose(n);
                return (
                  <tr key={n.id} className={`${selected === n.id ? 'sel' : ''} ${ok ? '' : 'disabled-row'}`}
                    onClick={() => ok && setSelected(n.id)} onDoubleClick={() => { if (!ok) return; if (isFolder) go(n.id); else onChoose(n); }}>
                    <td><span className="list-name"><NodeIcon node={n} size={16} preview={false} /><span>{displayName(n)}</span></span></td>
                    <td className="dim-cell">{finderDate(n.modified)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {void canModifyFolder}
    </div>
  );
}
function MiniPlace({ id, active, onClick }: { id: string; active: boolean; onClick: () => void }) {
  const n = useFS((s) => s.nodes[id]); if (!n) return null;
  return <div className={`sidebar-item ${active ? 'active' : ''}`} onClick={onClick}><Icon name={iconForNode(n)} size={16} /><span>{id === 'root' ? 'Fruit HD' : n.name}</span></div>;
}
