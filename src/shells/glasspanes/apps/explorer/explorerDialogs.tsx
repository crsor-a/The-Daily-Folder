import { useState } from 'react';
import { useFS, childrenOf, canModifyFolder } from '../../../../core/fs';
import { useGpUI } from '../../gpUI';
import { GpIcon } from '../../icons/GpIcon';
import { gpName, gpIcon } from '../../gpNames';
import { gpNewFolder } from '../../system/gpFileOps';
import { gpInfo } from '../../system/gpActions';

/** "Browse For Folder": a tree rooted at the Desktop, used by Move/Copy To Folder. */
export function browseForFolder(title: string, done: (dest: string) => void) {
  useGpUI.getState().modal({ title, width: 320, render: (close) => <BrowseBody title={title} close={close} done={done} /> });
}
function BrowseBody({ title, close, done }: { title: string; close: () => void; done: (d: string) => void }) {
  const nodes = useFS((s) => s.nodes);
  const [sel, setSel] = useState<string>('documents');
  const [open, setOpen] = useState<Record<string, boolean>>({ desktop: true, root: true, mc: true });
  const kids = (id: string) => childrenOf(nodes, id).filter((n) => n.kind === 'folder' || n.kind === 'volume').filter((n) => !n.hidden).sort((a, b) => gpName(a).localeCompare(gpName(b)));
  const row = (id: string, label: string, icon: string, depth: number, children: { id: string; label: string; icon: string }[] | null, key = id): React.ReactNode => (
    <div key={key}>
      <div className={`gp-tree-row ${sel === id ? 'sel' : ''}`} style={{ paddingLeft: 4 + depth * 16 }} onClick={() => setSel(id)} onDoubleClick={() => setOpen({ ...open, [key]: !open[key] })}>
        <span className="gp-tree-pm" onClick={(e) => { e.stopPropagation(); setOpen({ ...open, [key]: !open[key] }); }}>{children?.length ? (open[key] ? '−' : '+') : ''}</span>
        <GpIcon name={icon} size={16} /><span>{label}</span>
      </div>
      {open[key] && children?.map((c) => row(c.id, c.label, c.icon, depth + 1, kids(c.id).map((k) => ({ id: k.id, label: gpName(k), icon: gpIcon(k, nodes) })), c.id))}
    </div>
  );
  const verb = /move/i.test(title) ? 'Move' : 'Copy';
  const ok = () => {
    if (!canModifyFolder(nodes, sel)) { void gpInfo(title, `Cannot ${verb.toLowerCase()} to ${gpName(nodes[sel])}: Access is denied.\n\nThe folder is read-only.`, 'error'); return; }
    close(); done(sel);
  };
  return (
    <div>
      <p style={{ margin: '0 0 8px' }}>Select the place where you want to {verb.toLowerCase()} the items. Then click the {verb} button.</p>
      <div className="gp-tree-box gp-scroll">
        {row('desktop', 'Desktop', 'folder-desktop', 0, [{ id: 'documents', label: 'My Documents', icon: 'folder-docs' }])}
        <div>
          <div className="gp-tree-row" style={{ paddingLeft: 20 }} onClick={() => setOpen({ ...open, mc: !open.mc })}><span className="gp-tree-pm">{open.mc ? '−' : '+'}</span><GpIcon name="mycomputer" size={16} /><span>My Computer</span></div>
          {open.mc && row('root', 'Local Disk (C:)', 'drive', 2, kids('root').map((k) => ({ id: k.id, label: gpName(k), icon: gpIcon(k, nodes) })))}
        </div>
      </div>
      <div className="gp-btnrow" style={{ justifyContent: 'space-between' }}>
        <button className="gp-btn" onClick={async () => { if (!canModifyFolder(nodes, sel)) return; const id = await gpNewFolder(sel); if (id) { setOpen({ ...open, [sel]: true }); setSel(id); } }}>Make New Folder</button>
        <span style={{ display: 'flex', gap: 6 }}><button className="gp-btn default" onClick={ok}>{verb}</button><button className="gp-btn" onClick={close}>Cancel</button></span>
      </div>
    </div>
  );
}

/** "Choose Details": GlassPanes only tracks a few columns; the dialog lets players see (and keep) them. */
export function chooseDetails() {
  useGpUI.getState().modal({ title: 'Choose Details', width: 340, render: (close) => <ChooseBody close={close} /> });
}
function ChooseBody({ close }: { close: () => void }) {
  const cols = ['Name', 'Size', 'Type', 'Date Modified'];
  const extra = ['Date Created', 'Attributes', 'Owner', 'Author', 'Title', 'Comments'];
  return (
    <div>
      <p style={{ margin: '0 0 8px' }}>Select the details you want to display for the files in this folder.</p>
      <div className="gp-checklist gp-scroll">
        {cols.map((c) => <label key={c}><input type="checkbox" checked disabled /> {c}</label>)}
        {extra.map((c) => <label key={c} className="disabled"><input type="checkbox" disabled /> {c}</label>)}
      </div>
      <p className="gp-note">This version of Pane Explorer shows the four standard details. The others are available in Properties.</p>
      <div className="gp-btnrow"><button className="gp-btn default" onClick={close}>OK</button><button className="gp-btn" onClick={close}>Cancel</button></div>
    </div>
  );
}
