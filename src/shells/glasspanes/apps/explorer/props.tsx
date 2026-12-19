import { useState } from 'react';
import { useFS, nodeSize, countDescendants, childrenOf, diskUsed, DISK_TOTAL, SPECIAL_UNDELETABLE, fileTypeOf, extOf, gameForExt, GAME_FILE_TYPES } from '../../../../core/fs';
import { useGpUI } from '../../gpUI';
import { useGP } from '../../gpSettings';
import { GpIcon } from '../../icons/GpIcon';
import { gpName, gpKind, gpIcon, gpPath, GP_ILLEGAL, GP_ILLEGAL_MSG } from '../../gpNames';
import { formatSize, formatBytesLong } from '../../../../core/format';
import { longDateTime } from '../../../../core/time';
import { gpRename } from '../../system/gpFileOps';
import { gpInfo, gpOpenNode } from '../../system/gpActions';
import { openWithDialog } from '../../dialogs/openWith';
import { VIRTUAL } from '../../gpNames';
import { ticketBadge } from '../../../../games/registry';

export function Tabs({ tabs, active, onChange }: { tabs: string[]; active: string; onChange: (t: string) => void }) {
  return <div className="gp-tabs">{tabs.map((t) => <button key={t} className={`gp-tab ${t === active ? 'on' : ''}`} onClick={() => onChange(t)}>{t}</button>)}</div>;
}

export function openProperties(id: string) {
  if (id === VIRTUAL.myComputer) { import('../cmdpanel/pages').then((m) => m.openSystemProps()); return; }
  if (id === 'trash') { openRecycleProps(); return; }
  const n = useFS.getState().nodes[id]; if (!n) return;
  const title = id === 'root' ? 'Local Disk (C:) Properties' : `${gpName(n)} Properties`;
  useGpUI.getState().modal({ title, width: 370, help: true, render: (close) => <PropsBody id={id} close={close} /> });
}

function Pie({ used, total }: { used: number; total: number }) {
  const a = (used / total) * Math.PI * 2;
  const x = 60 + 56 * Math.sin(a), y = 30 - 26 * Math.cos(a);
  return (
    <svg width="120" height="80" viewBox="0 0 120 80" className="gp-pie">
      <ellipse cx="60" cy="44" rx="56" ry="26" fill="#a5007e" />
      <rect x="4" y="30" width="112" height="14" fill="#a5007e" />
      <ellipse cx="60" cy="30" rx="56" ry="26" fill="#ff00ff" stroke="#000" strokeWidth=".5" />
      <path d={`M60 30 L60 4 A56 26 0 ${a > Math.PI ? 1 : 0} 1 ${x} ${y} Z`} fill="#0000ff" stroke="#000" strokeWidth=".5" />
      <path d="M4 30 v14 M116 30 v14" stroke="#000" strokeWidth=".5" />
    </svg>
  );
}

function PropsBody({ id, close }: { id: string; close: () => void }) {
  const nodes = useFS((s) => s.nodes);
  const n = nodes[id];
  const hideExt = useGP((s) => s.foHideExt);
  const [tab, setTab] = useState('General');
  const [name, setName] = useState(gpName(n));
  const [ro, setRo] = useState(!!n?.locked);
  const [hid, setHid] = useState(!!n?.hidden);
  const [meta, setMeta] = useState({ title: n?.meta?.title ?? '', subject: n?.meta?.subject ?? '', author: n?.meta?.author ?? '', comments: n?.meta?.comments ?? n?.comment ?? '' });
  const [dirty, setDirty] = useState(false);
  if (!n) return null;
  const isFile = n.kind === 'file';
  const isDrive = id === 'root';
  const special = SPECIAL_UNDELETABLE.has(id) || !!n.special;
  const apply = async () => {
    if (name !== gpName(n) && !special) {
      if (GP_ILLEGAL.test(name)) { await gpInfo('Rename', GP_ILLEGAL_MSG, 'error'); return false; }
      const ok = await gpRename(id, name); if (!ok) return false;
    }
    useFS.getState().setProps(id, { locked: ro, hidden: hid, ...(isFile ? { meta: { ...n.meta, ...meta }, comment: meta.comments } : {}) });
    setDirty(false); return true;
  };
  const mark = <T,>(f: (v: T) => void) => (v: T) => { f(v); setDirty(true); };
  const used = diskUsed(nodes);
  const contains = n.kind === 'folder' ? (() => { const all = countDescendants(nodes, id); const folders = Object.values(nodes).filter((x) => x.kind === 'folder' && x.id !== id && isUnder(nodes, id, x.id)).length; return `${all - folders} Files, ${folders} Folders`; })() : '';
  const tabs = isDrive ? ['General', 'Tools', 'Hardware'] : isFile && (fileTypeOf(n) === 'txt' || fileTypeOf(n) === 'rtf') ? ['General', 'Summary'] : ['General'];
  return (
    <div className="gp-props">
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="gp-tabpage">
        {tab === 'General' && isDrive && (
          <div>
            <div className="gp-prop-head"><GpIcon name="drive" size={32} /><input className="gp-field" value="" placeholder="" readOnly style={{ flex: 1 }} /></div>
            <hr />
            <div className="gp-prop-grid"><span>Type:</span><span>Local Disk</span><span>File system:</span><span>NTFS</span></div>
            <hr />
            <div className="gp-prop-grid cap">
              <span><i className="sw used" />Used space:</span><span>{formatBytesLong(used)}</span><span>{formatSize(used)}</span>
              <span><i className="sw free" />Free space:</span><span>{formatBytesLong(DISK_TOTAL - used)}</span><span>{formatSize(DISK_TOTAL - used)}</span>
            </div>
            <hr />
            <div className="gp-prop-grid cap"><span>Capacity:</span><span>{formatBytesLong(DISK_TOTAL)}</span><span>{formatSize(DISK_TOTAL)}</span></div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, margin: '8px 0' }}><Pie used={used} total={DISK_TOTAL} /><span>Drive C:</span></div>
            <button className="gp-btn" style={{ float: 'right' }} onClick={() => void gpInfo('Disk Cleanup', 'Disk Cleanup is calculating how much space you will be able to free on Local Disk (C:)...\n\nThere is nothing to clean up. Your files are where they belong.')}>Disk Cleanup</button>
          </div>
        )}
        {tab === 'General' && !isDrive && (
          <div>
            <div className="gp-prop-head"><GpIcon name={gpIcon(n, nodes)} size={32} badge={n.kind === 'alias' ? 'shortcut' : undefined} status={ticketBadge(n, nodes)} /><input className="gp-field" value={name} disabled={special} onChange={(e) => mark(setName)(e.target.value)} onKeyDown={(e) => e.stopPropagation()} style={{ flex: 1 }} /></div>
            <hr />
            <div className="gp-prop-grid">
              <span>Type of file:</span><span>{gpKind(n)}{isFile && !hideExt ? '' : ''}</span>
              {isFile && <><span>Opens with:</span><span className="gp-opens">{gameForExt(extOf(n.name)) ? <><GpIcon name={gameForExt(extOf(n.name))!} size={16} />{GAME_FILE_TYPES[gameForExt(extOf(n.name))!].name}</> : fileTypeOf(n) === 'txt' || fileTypeOf(n) === 'rtf' ? <><GpIcon name="scratchpad" size={16} />Scratchpad</> : fileTypeOf(n) === 'image' ? <><GpIcon name="ruminator" size={16} />Internet Ruminator</> : 'Unknown application'}<button className="gp-btn small" onClick={() => openWithDialog(id)}>Change...</button></span></>}
              {n.kind === 'alias' && <><span>Target:</span><span>{n.target && nodes[n.target] ? gpPath(n.target, nodes) : '(missing)'}</span></>}
            </div>
            <hr />
            <div className="gp-prop-grid">
              <span>Location:</span><span className="gp-ellip">{gpPath(n.parent ?? 'root', nodes)}</span>
              <span>Size:</span><span>{formatSize(nodeSize(nodes, id))} ({nodeSize(nodes, id).toLocaleString()} bytes)</span>
              {n.kind === 'folder' && <><span>Contains:</span><span>{contains}</span></>}
            </div>
            <hr />
            <div className="gp-prop-grid">
              <span>Created:</span><span>{longDateTime(n.created)}</span>
              <span>Modified:</span><span>{longDateTime(n.modified)}</span>
              {n.trashedFrom && <><span>Deleted from:</span><span>{gpPath(n.trashedFrom, nodes)}</span></>}
            </div>
            <hr />
            <div className="gp-prop-grid"><span>Attributes:</span><span>
              <label><input type="checkbox" checked={ro} disabled={special} onChange={(e) => mark(setRo)(e.target.checked)} /> <u>R</u>ead-only</label>
              <label style={{ marginLeft: 12 }}><input type="checkbox" checked={hid} disabled={special} onChange={(e) => mark(setHid)(e.target.checked)} /> <u>H</u>idden</label>
            </span></div>
            {n.kind === 'alias' && <div className="gp-btnrow" style={{ justifyContent: 'flex-start' }}><button className="gp-btn" disabled={!n.target || !nodes[n.target]} onClick={() => { close(); if (n.target) gpOpenNode(nodes[n.target]?.parent ?? 'root', { newWindow: true }); }}>Find Target...</button></div>}
          </div>
        )}
        {tab === 'Summary' && (
          <div className="gp-prop-grid wide">
            {(['title', 'subject', 'author'] as const).map((k) => <><span key={k + 'l'} style={{ textTransform: 'capitalize' }}>{k}:</span><input key={k} className="gp-field" value={meta[k]} onKeyDown={(e) => e.stopPropagation()} onChange={(e) => mark(setMeta)({ ...meta, [k]: e.target.value })} /></>)}
            <span>Comments:</span><textarea className="gp-field" rows={4} value={meta.comments} onKeyDown={(e) => e.stopPropagation()} onChange={(e) => mark(setMeta)({ ...meta, comments: e.target.value })} />
          </div>
        )}
        {tab === 'Tools' && (
          <div className="gp-tools-tab">
            {[['Error-checking', 'This option will check the volume for errors.', 'Check Now...', 'Checking Disk Local Disk (C:)\n\nDisk check complete. No problems were found.'],
              ['Defragmentation', 'This option will defragment files on the volume.', 'Defragment Now...', 'Disk Defragmenter\n\nLocal Disk (C:) does not need defragmenting. Every file is already in one piece.'],
              ['Backup', 'This option will back up files on the volume.', 'Backup Now...', 'Backup\n\nYour files are saved in this browser. Back them up by not clearing your browser data.']].map(([h, t, b, m]) => (
              <fieldset key={h} className="gp-group"><legend>{h}</legend><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><GpIcon name="drive" size={32} /><span style={{ flex: 1 }}>{t}</span><button className="gp-btn" onClick={() => { const [ti, ...rest] = m.split('\n\n'); void gpInfo(ti, rest.join('\n\n')); }}>{b}</button></div></fieldset>
            ))}
          </div>
        )}
        {tab === 'Hardware' && (
          <div>
            <p>All disk drives:</p>
            <table className="gp-details small"><thead><tr><th>Name</th><th>Type</th></tr></thead><tbody><tr className="sel"><td>GlassPanes Virtual Disk</td><td>Disk drives</td></tr></tbody></table>
            <fieldset className="gp-group"><legend>Device Properties</legend>Manufacturer: (Standard disk drives)<br />Location: In your browser<br />Device status: This device is working properly.</fieldset>
          </div>
        )}
      </div>
      <div className="gp-btnrow">
        <button className="gp-btn default" onClick={async () => { if (await apply()) close(); }}>OK</button>
        <button className="gp-btn" onClick={close}>Cancel</button>
        <button className="gp-btn" disabled={!dirty} onClick={() => void apply()}>Apply</button>
      </div>
    </div>
  );
}
function isUnder(nodes: ReturnType<typeof useFS.getState>['nodes'], anc: string, id: string) { let p = nodes[id]?.parent; while (p) { if (p === anc) return true; p = nodes[p]?.parent ?? null; } return false; }

export function openRecycleProps() {
  useGpUI.getState().modal({ title: 'Recycle Bin Properties', width: 350, help: true, render: (close) => <RecycleBody close={close} /> });
}
function RecycleBody({ close }: { close: () => void }) {
  const g = useGP();
  const [pct, setPct] = useState(g.rbMaxPercent);
  const [confirm, setConfirm] = useState(g.rbConfirm);
  const nodes = useFS((s) => s.nodes);
  const items = childrenOf(nodes, 'trash');
  const apply = () => g.patch({ rbMaxPercent: pct, rbConfirm: confirm });
  return (
    <div className="gp-props">
      <Tabs tabs={['Global', 'Local Disk (C:)']} active="Global" onChange={() => {}} />
      <div className="gp-tabpage">
        <label><input type="radio" checked readOnly /> Configure drives independently</label><br />
        <label><input type="radio" checked readOnly /> Use one setting for all drives</label>
        <hr />
        <label className="disabled"><input type="checkbox" disabled /> Do not move files to the Recycle Bin. Remove files immediately when deleted</label>
        <div style={{ margin: '12px 0' }}>
          <input type="range" min={0} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} style={{ width: '100%' }} />
          <div style={{ textAlign: 'center' }}>{pct}%</div>
          <div>Maximum size of Recycle Bin (percent of each drive)</div>
        </div>
        <label><input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} /> Display delete confirmation dialog</label>
        <p className="gp-note">The Recycle Bin holds {items.length} {items.length === 1 ? 'item' : 'items'} ({formatSize(items.reduce((a, n) => a + nodeSize(nodes, n.id), 0))}).</p>
      </div>
      <div className="gp-btnrow">
        <button className="gp-btn default" onClick={() => { apply(); close(); }}>OK</button>
        <button className="gp-btn" onClick={close}>Cancel</button>
        <button className="gp-btn" onClick={apply}>Apply</button>
      </div>
    </div>
  );
}
