import { useState } from 'react';
import { useFS, childrenOf, canModifyFolder, findChild, ancestry, extOf, type FsNode } from '../../../core/fs';
import { useRecents } from '../../../core/recents';
import { store } from '../../../core/storage';
import { useGpUI } from '../gpUI';
import { GpIcon } from '../icons/GpIcon';
import { gpName, gpIcon, gpKind, GP_ILLEGAL, GP_ILLEGAL_MSG } from '../gpNames';
import { gpAsk, gpInfo } from '../system/gpActions';
import { gpNewFolder } from '../system/gpFileOps';
import { formatSize } from '../../../core/format';
import { finderDate } from '../../../core/time';
import { nodeSize } from '../../../core/fs';

export interface FileDialogOpts {
  mode: 'open' | 'save';
  title: string;
  name?: string;
  folder?: string;
  types: [string, string][]; // [label, extension or '*']
  encoding?: string;
  onDone: (id: string, info: { name: string; folder: string; type: number; encoding: string; replace?: string }) => void;
}
export function fileDialog(o: FileDialogOpts) {
  useGpUI.getState().modal({ title: o.title, width: 560, help: true, render: (close) => <FileDialog o={o} close={close} /> });
}

const PLACES = [{ id: 'recent', label: 'My Recent Documents', icon: 'folder' }, { id: 'desktop', label: 'Desktop', icon: 'folder-desktop' }, { id: 'documents', label: 'My Documents', icon: 'folder-docs' }, { id: 'mycomputer', label: 'My Computer', icon: 'mycomputer' }];

function FileDialog({ o, close }: { o: FileDialogOpts; close: () => void }) {
  const nodes = useFS((s) => s.nodes);
  const [folder, setFolder] = useState(o.folder ?? store.get<string>('gp-lastdir', 'documents'));
  const [name, setName] = useState(o.name ?? '');
  const [type, setType] = useState(0);
  const [enc, setEnc] = useState(o.encoding ?? 'ANSI');
  const [view, setView] = useState<'list' | 'details'>('list');
  const [sel, setSel] = useState<string | null>(null);
  const f = folder === 'recent' || folder === 'mycomputer' || nodes[folder] ? folder : 'documents';
  const ext = o.types[type][1];
  let items: FsNode[] = [];
  if (f === 'recent') items = useRecents.getState().docs.map((id) => nodes[id]).filter(Boolean);
  else if (f === 'mycomputer') items = [nodes.root, nodes.documents];
  else items = childrenOf(nodes, f).filter((n) => n.kind !== 'file' || ext === '*' || extOf(n.name) === ext);
  items.sort((a, b) => (Number(b.kind === 'folder' || b.kind === 'volume') - Number(a.kind === 'folder' || a.kind === 'volume')) || gpName(a).localeCompare(gpName(b)));
  const chain = f === 'recent' || f === 'mycomputer' ? [] : ancestry(nodes, f);
  const up = () => { const p = nodes[f]?.parent; if (f === 'root') setFolder('mycomputer'); else if (p) setFolder(p); };
  const enter = (n: FsNode) => {
    if (n.kind === 'folder' || n.kind === 'volume') { if (n.noPermission) { void gpInfo(o.title, `${gpName(n)} is not accessible.\n\nAccess is denied.`, 'error'); return; } setFolder(n.id); setSel(null); return; }
    if (n.kind === 'alias' && n.target && nodes[n.target]) { enter(nodes[n.target]); return; }
    if (o.mode === 'open') { finish(n.id, n.parent ?? f, gpName(n, true)); return; }
    setName(gpName(n, true));
  };
  const finish = (id: string, dir: string, nm: string, replace?: string) => {
    store.set('gp-lastdir', dir); close();
    o.onDone(id, { name: nm, folder: dir, type, encoding: enc, replace });
  };
  const go = async () => {
    const typed = name.trim();
    if (o.mode === 'open') {
      const n = items.find((x) => gpName(x, true).toLowerCase() === typed.toLowerCase() || gpName(x).toLowerCase() === typed.toLowerCase()) ?? (sel ? nodes[sel] : undefined);
      if (!n) { await gpInfo(o.title, `${typed}\nFile not found.\nPlease verify the correct file name was given.`, 'warning'); return; }
      enter(n); return;
    }
    if (!typed) return;
    if (GP_ILLEGAL.test(typed)) { await gpInfo(o.title, `${typed}\nThe file name is not valid.\n\n${GP_ILLEGAL_MSG}`, 'warning'); return; }
    if (f === 'recent' || f === 'mycomputer' || !canModifyFolder(nodes, f)) { await gpInfo(o.title, `Cannot save to ${f === 'recent' ? 'My Recent Documents' : gpName(nodes[f])}.\n\nAccess is denied.`, 'error'); return; }
    const nm = ext !== '*' && !extOf(typed) ? `${typed}.${ext}` : typed;
    const clash = findChild(nodes, f, nm);
    if (clash) {
      if (clash.kind === 'folder') { setFolder(clash.id); setName(''); return; }
      const r = await gpAsk({ title: `Confirm ${o.title}`, kind: 'warning', message: `${nm} already exists.\nDo you want to replace it?`, buttons: ['Yes', 'No'], defaultIndex: 1, cancelIndex: 1 });
      if (r !== 'Yes') return;
      finish(clash.id, f, nm, clash.id); return;
    }
    finish('', f, nm);
  };
  return (
    <div className="gp-filedlg" onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); void go(); } }}>
      <div className="gp-filedlg-top">
        <span>{o.mode === 'save' ? 'Save in:' : 'Look in:'}</span>
        <select className="gp-select" style={{ flex: 1 }} value={f} onChange={(e) => setFolder(e.target.value)}>
          <option value="desktop">Desktop</option><option value="documents">My Documents</option><option value="mycomputer">My Computer</option>
          {[...chain].map((n, i) => <option key={n.id} value={n.id}>{'\u00a0'.repeat(i * 3 + 3)}{gpName(n)}</option>)}
        </select>
        <button className="gp-iconbtn" title="Up One Level" onClick={up}><GpIcon name="up" size={20} /></button>
        <button className="gp-iconbtn" title="Create New Folder" disabled={f === 'recent' || f === 'mycomputer'} onClick={async () => { const id = await gpNewFolder(f); if (id) setSel(id); }}><GpIcon name="folder" size={20} /></button>
        <select className="gp-select" title="View Menu" value={view} onChange={(e) => setView(e.target.value as any)}><option value="list">List</option><option value="details">Details</option></select>
      </div>
      <div className="gp-filedlg-main">
        <div className="gp-places">{PLACES.map((p) => <div key={p.id} className={`gp-place ${f === p.id ? 'on' : ''}`} onClick={() => setFolder(p.id)}><GpIcon name={p.icon} size={32} /><span>{p.label}</span></div>)}</div>
        <div className={`gp-filelist gp-scroll ${view}`}>
          {view === 'details' && <div className="gp-fl-head"><span>Name</span><span>Size</span><span>Type</span><span>Date Modified</span></div>}
          {items.map((n) => (
            <div key={n.id} className={`gp-fl-row ${sel === n.id ? 'sel' : ''}`} onClick={() => { setSel(n.id); if (n.kind === 'file') setName(gpName(n, true)); }} onDoubleClick={() => enter(n)}>
              <span className="gp-fl-name"><GpIcon name={gpIcon(n, nodes)} size={16} />{gpName(n)}</span>
              {view === 'details' && <><span>{n.kind === 'file' ? formatSize(nodeSize(nodes, n.id)) : ''}</span><span>{gpKind(n)}</span><span>{finderDate(n.modified, false)}</span></>}
            </div>
          ))}
        </div>
      </div>
      <div className="gp-filedlg-bottom">
        <span>File <u>n</u>ame:</span><input className="gp-field" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <button className="gp-btn default" onClick={() => void go()}>{o.mode === 'save' ? 'Save' : 'Open'}</button>
        <span>{o.mode === 'save' ? 'Save as type:' : 'Files of type:'}</span>
        <select className="gp-select" value={type} onChange={(e) => setType(+e.target.value)}>{o.types.map((t, i) => <option key={i} value={i}>{t[0]}</option>)}</select>
        <button className="gp-btn" onClick={close}>Cancel</button>
        {o.encoding != null && <><span>Encoding:</span><select className="gp-select" value={enc} onChange={(e) => setEnc(e.target.value)}>{['ANSI', 'Unicode', 'Unicode big endian', 'UTF-8'].map((x) => <option key={x}>{x}</option>)}</select><span /></>}
      </div>
    </div>
  );
}
