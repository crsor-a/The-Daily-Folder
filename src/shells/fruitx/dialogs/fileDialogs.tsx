import { useState } from 'react';
import { useFS, canModifyFolder, findChild, type FsNode, type AppId } from '../../../core/fs';
import { useUI } from '../../../ui/ui';
import { useWM, type Win } from '../../../wm/wm';
import { store } from '../../../core/storage';
import { Icon } from '../icons/Icon';
import { iconForNode } from '../icons/nodeIcon';
import { MiniBrowser, PLACES, recentPlaces, addRecentPlace } from './MiniBrowser';
import { ask } from '../system/alerts';
import { playAlert } from '../../../core/sound';
import { registerWindowType } from '../windows/registry';
import { newFolder } from '../system/fileops';

export interface SaveFormat { id: string; label: string; ext: string }
export interface SaveOpts {
  winId: string;
  app: 'intext';
  name: string;
  folder?: string;
  formats: SaveFormat[];
  format: string;
  hideExt?: boolean;
  extraControls?: (fmt: string) => React.ReactNode;
  addExt: (fmt: string) => boolean;
  onSave: (folder: string, name: string, fmt: string, hideExt: boolean, replaceId?: string) => void;
  onCancel?: () => void;
}

function SaveSheet({ o, close }: { o: SaveOpts; close: () => void }) {
  const [expanded, setExpanded] = useState(store.get<boolean>('saveExpanded', false));
  const [folder, setFolder] = useState(o.folder ?? store.get<string>('lastSaveFolder', 'documents'));
  const [name, setName] = useState(o.name);
  const [fmt, setFmt] = useState(o.format);
  const [hide, setHide] = useState(!!o.hideExt);
  const [selected, setSelected] = useState<string | null>(null);
  const nodes = useFS((s) => s.nodes);
  const where = nodes[folder] ? folder : 'documents';
  const formatObj = o.formats.find((f) => f.id === fmt) ?? o.formats[0];
  const finalName = () => {
    let n = name.trim();
    const ext = formatObj.ext;
    if (ext && o.addExt(fmt) && !n.toLowerCase().endsWith('.' + ext)) n = `${n}.${ext}`;
    return n;
  };
  const save = async () => {
    const n = finalName(); if (!n) return;
    if (/[:/]/.test(n)) { playAlert(); await ask({ app: o.app, icon: 'caution', message: `The name “${n}” can’t be used.`, info: 'Try using a name with fewer characters, or with no punctuation marks.', buttons: [{ label: 'OK', kind: 'default' }] }); return; }
    if (!canModifyFolder(useFS.getState().nodes, where)) {
      playAlert();
      await ask({ app: o.app, icon: 'caution', message: `You don’t have permission to save files in the folder “${nodes[where]?.name}”.`, info: 'Choose another location, such as Documents.', buttons: [{ label: 'OK', kind: 'default' }] });
      return;
    }
    const clash = findChild(useFS.getState().nodes, where, n);
    let replaceId: string | undefined;
    if (clash) {
      if (clash.kind === 'folder' || clash.locked) { playAlert(); await ask({ app: o.app, icon: 'caution', message: `“${n}” can’t be replaced.`, info: clash.locked ? 'The item is locked.' : 'A folder with the same name already exists.', buttons: [{ label: 'OK', kind: 'default' }] }); return; }
      const c = await ask({ app: o.app, icon: 'caution', message: `“${n}” already exists. Do you want to replace it?`, info: `A file with the same name already exists in “${nodes[where]?.name}”. Replacing it will overwrite its current contents.`, buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Replace', kind: 'default' }] });
      if (c !== 'Replace') return;
      replaceId = clash.id;
    }
    store.set('lastSaveFolder', where); store.set('saveExpanded', expanded); addRecentPlace(where);
    close();
    o.onSave(where, n, fmt, hide, replaceId);
  };
  const recents = recentPlaces().filter((r) => !PLACES.some((p) => p.id === r));
  return (
    <div className="save-sheet" style={{ width: expanded ? 560 : 420 }}>
      <div className="row"><span className="lbl-r" style={{ width: 70 }}>Save As:</span>
        <input className="field" autoFocus style={{ flex: 1 }} value={name} onChange={(e) => setName(e.target.value)}
          onFocus={(e) => { const v = e.target.value; const dot = v.lastIndexOf('.'); e.target.setSelectionRange(0, dot > 0 ? dot : v.length); }}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') void save(); if (e.key === 'Escape') { close(); o.onCancel?.(); } }} />
        <button className={`disclosure-square ${expanded ? 'open' : ''}`} title={expanded ? 'Collapse' : 'Expand'} onClick={() => setExpanded(!expanded)}>▾</button>
      </div>
      {!expanded && (
        <div className="row" style={{ marginTop: 8 }}><span className="lbl-r" style={{ width: 70 }}>Where:</span>
          <span className="popup" style={{ minWidth: 220 }}>
            <Icon name={iconForNode(nodes[where])} size={16} /><span style={{ marginLeft: 4 }}>{where === 'root' ? 'Fruit HD' : nodes[where]?.name}</span>
            <select value={where} onChange={(e) => setFolder(e.target.value)}>
              {PLACES.map((p) => <option key={p.id} value={p.id}>{p.id === 'root' ? 'Fruit HD' : nodes[p.id]?.name}</option>)}
              {recents.length > 0 && <option disabled>──────────</option>}
              {recents.map((id) => <option key={id} value={id}>{nodes[id]?.name}</option>)}
            </select>
          </span>
        </div>
      )}
      {expanded && (
        <div style={{ marginTop: 10 }}>
          <MiniBrowser folder={where} setFolder={setFolder} selected={selected} setSelected={(id) => { setSelected(id); const n = id ? nodes[id] : null; if (n && n.kind === 'file') setName(n.name); }}
            canChoose={() => true} onChoose={(n: FsNode) => setName(n.name)} />
        </div>
      )}
      <div className="hr" />
      <div className="row"><span className="lbl-r" style={{ width: 90 }}>File Format:</span>
        <span className="popup" style={{ minWidth: 200 }}><span>{formatObj.label}</span>
          <select value={fmt} onChange={(e) => setFmt(e.target.value)}>{o.formats.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></span>
      </div>
      {o.extraControls?.(fmt)}
      <div className="btn-row" style={{ marginTop: 14 }}>
        <label className="check" style={{ marginRight: 'auto' }}><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />Hide extension</label>
        {expanded && <button className="btn" onClick={() => { const id = newFolder(where, undefined, 'save'); if (id) { useUI.getState().set({ renaming: null }); setFolder(id); } }} disabled={!canModifyFolder(nodes, where)}>New Folder</button>}
        <button className="btn" onClick={() => { close(); o.onCancel?.(); }}>Cancel</button>
        <button className="btn default" disabled={!name.trim()} onClick={() => void save()}>Save</button>
      </div>
    </div>
  );
}
export function showSaveSheet(o: SaveOpts) {
  useUI.getState().sheet(o.winId, { render: (close) => <SaveSheet o={o} close={close} /> });
}

/** Window-style Open dialog (app-modal panel). */
export interface OpenOpts { app: AppId; title?: string; folder?: string; canChoose: (n: FsNode) => boolean; onOpen: (n: FsNode) => void }
const pending = new Map<string, OpenOpts>();
export function showOpenDialog(o: OpenOpts) {
  const wm = useWM.getState();
  const ex = wm.wins.find((w) => w.type === 'open-dialog');
  if (ex) { wm.focus(ex.id); return; }
  const id = wm.open({ type: 'open-dialog', app: o.app, title: o.title ?? 'Open', w: 600, h: 400, center: true, minW: 480, minH: 320, remember: 'open-dialog', noMinimize: true });
  pending.set(id, o);
}
function OpenDialog({ win }: { win: Win }) {
  const o = pending.get(win.id);
  const [folder, setFolder] = useState(o?.folder ?? store.get<string>('lastOpenFolder', 'documents'));
  const [sel, setSel] = useState<string | null>(null);
  const nodes = useFS((s) => s.nodes);
  if (!o) return null;
  const f = nodes[folder] ? folder : 'documents';
  const open = (n?: FsNode) => {
    const node = n ?? (sel ? nodes[sel] : null); if (!node) return;
    if (node.kind === 'folder' || node.kind === 'volume') { setFolder(node.id); setSel(null); return; }
    if (!o.canChoose(node)) return;
    store.set('lastOpenFolder', f);
    useWM.getState().destroy(win.id); pending.delete(win.id);
    o.onOpen(node);
  };
  return (
    <div className="win-content open-dialog" onKeyDown={(e) => { if (e.key === 'Enter') open(); if (e.key === 'Escape') { useWM.getState().destroy(win.id); } }} tabIndex={-1}>
      <MiniBrowser folder={f} setFolder={setFolder} selected={sel} setSelected={setSel} canChoose={o.canChoose} onChoose={(n) => open(n)} height={Math.max(160, win.h - 110)} />
      <div className="btn-row" style={{ padding: '10px 14px' }}>
        <button className="btn" onClick={() => { useWM.getState().destroy(win.id); pending.delete(win.id); }}>Cancel</button>
        <button className="btn default" disabled={!sel || (nodes[sel]?.kind === 'file' && !o.canChoose(nodes[sel]))} onClick={() => open()}>Open</button>
      </div>
    </div>
  );
}
registerWindowType('open-dialog', { component: OpenDialog, chrome: 'titled' });
