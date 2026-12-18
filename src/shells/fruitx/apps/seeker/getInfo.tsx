import { useState } from 'react';
import { useFS, kindLabel, nodeSize, pathOf, countDescendants, diskUsed, DISK_TOTAL, fileTypeOf, isTextNode, baseOf, extOf, type FsNode } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { useSettings, LABEL_COLORS } from '../../../../core/settings';
import { formatSize, formatBytesLong, plural } from '../../../../core/format';
import { longDateTime } from '../../../../core/time';
import { registerWindowType } from '../../windows/registry';
import { NodeIcon, displayName } from '../../desktop/FileIcon';
import { renameItem, setLabel, pushUndo } from '../../system/fileops';
import { VERSION } from '../../../../core/version';

export function openGetInfo(id: string) {
  const n = useFS.getState().nodes[id]; if (!n) return;
  const count = useWM.getState().wins.filter((w) => w.type === 'get-info').length;
  useWM.getState().open({
    type: 'get-info', app: 'seeker', title: `${n.name} Info`, w: 300, h: 560, panel: false, resizable: false,
    x: 60 + count * 20, y: 60 + count * 20, props: { node: id, open: { general: true, more: false, name: true, preview: true, comments: true, perm: false } }, singleton: `info:${id}`, remember: false,
  });
}

function Section({ win, k, title, children }: { win: Win; k: string; title: string; children: React.ReactNode }) {
  const open = win.props.open[k];
  return (
    <div className="info-section">
      <div className="info-head" onClick={() => useWM.getState().setProps(win.id, { open: { ...win.props.open, [k]: !open } })}>
        <span className={`disclosure ${open ? 'open' : ''}`} />{title}
      </div>
      {open && <div className="info-body">{children}</div>}
    </div>
  );
}

function GetInfo({ win }: { win: Win }) {
  const nodes = useFS((s) => s.nodes);
  const s = useSettings();
  const n = nodes[win.props.node] as FsNode | undefined;
  const [comment, setComment] = useState(n?.comment ?? '');
  const [name, setName] = useState<string | null>(null);
  if (!n) return <div className="win-content info-window"><p style={{ padding: 20 }}>This item no longer exists.</p></div>;
  const isVol = n.kind === 'volume';
  const size = nodeSize(nodes, n.id);
  const target = n.kind === 'alias' && n.target ? nodes[n.target] : null;
  const shownName = name ?? displayName(n, true);
  if (win.title !== `${n.name} Info`) window.setTimeout(() => useWM.getState().update(win.id, { title: `${n.name} Info` }), 0);
  const fixed = !!n.special || isVol || n.kind === 'app';
  return (
    <div className="win-content info-window aqua-scroll">
      <div className="info-top">
        <NodeIcon node={n} size={32} />
        <div className="info-top-text">
          <div className="info-name">{displayName(n)}</div>
          <div className="info-mod">Modified: {longDateTime(n.modified)}</div>
        </div>
        <div className="info-size">{n.kind === 'folder' || isVol ? '' : formatSize(size)}</div>
      </div>
      <Section win={win} k="general" title="General:">
        <table className="info-table"><tbody>
          <tr><td>Kind:</td><td>{kindLabel(n)}</td></tr>
          {isVol ? (
            <>
              <tr><td>Capacity:</td><td>{formatSize(DISK_TOTAL)}</td></tr>
              <tr><td>Available:</td><td>{formatSize(DISK_TOTAL - diskUsed(nodes))}</td></tr>
              <tr><td>Used:</td><td>{formatBytesLong(diskUsed(nodes))}</td></tr>
              <tr><td>Format:</td><td>Fruit Extended (Journaled)</td></tr>
            </>
          ) : (
            <>
              <tr><td>Size:</td><td>{n.kind === 'folder' ? (n.noPermission ? 'Zero bytes' : `${formatBytesLong(size)} for ${plural(countDescendants(nodes, n.id), 'item')}`) : formatBytesLong(size)}</td></tr>
              <tr><td>Where:</td><td className="wrap">{pathOf(nodes, n.parent ?? 'root')}</td></tr>
            </>
          )}
          <tr><td>Created:</td><td>{longDateTime(n.created)}</td></tr>
          <tr><td>Modified:</td><td>{longDateTime(n.modified)}</td></tr>
          {n.kind === 'app' && <tr><td>Version:</td><td>{VERSION.label}</td></tr>}
          {target && <tr><td>Original:</td><td className="wrap">{pathOf(nodes, target.id)}</td></tr>}
          {n.kind === 'alias' && !target && <tr><td>Original:</td><td>can’t be found</td></tr>}
          <tr><td>Label:</td><td>
            <span className="info-labels">{LABEL_COLORS.map((c, i) => (
              <span key={i} title={s.labelNames[i]} className={`swatch ${i === 0 ? 'none' : ''} ${(n.label ?? 0) === i ? 'checked' : ''}`} style={{ background: c || undefined }} onClick={() => setLabel([n.id], i)}>{i === 0 ? '×' : ''}</span>
            ))}</span>
          </td></tr>
        </tbody></table>
        {!isVol && (
          <div className="info-checks">
            <label className={`check ${fixed ? 'disabled' : ''}`}><input type="checkbox" disabled={fixed} checked={!!n.locked} onChange={(e) => { const before = useFS.getState().nodes; useFS.getState().setProps(n.id, { locked: e.target.checked }); pushUndo('Lock', before); }} />Locked</label>
          </div>
        )}
      </Section>
      <Section win={win} k="more" title="More Info:">
        <table className="info-table"><tbody>
          <tr><td>Last opened:</td><td>{longDateTime(n.modified)}</td></tr>
          {isTextNode(n) && <tr><td>Characters:</td><td>{(n.content ?? '').length.toLocaleString()}</td></tr>}
          {isTextNode(n) && fileTypeOf(n) === 'txt' && <tr><td>Lines:</td><td>{(n.content ?? '').split('\n').length.toLocaleString()}</td></tr>}
          {n.meta?.author && <tr><td>Author:</td><td>{n.meta.author}</td></tr>}
          {n.meta?.title && <tr><td>Title:</td><td>{n.meta.title}</td></tr>}
          {n.kind === 'folder' && <tr><td>Contents:</td><td>{plural(Object.values(nodes).filter((x) => x.parent === n.id).length, 'item')}</td></tr>}
        </tbody></table>
      </Section>
      <Section win={win} k="name" title="Name & Extension:">
        <input className="field" style={{ width: '100%' }} value={shownName} disabled={fixed}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
          onBlur={async () => { if (name != null && name !== n.name) { const ok = await renameItem(n.id, name); if (!ok) setName(null); else setName(null); } }} />
        {n.kind === 'file' && (
          <label className={`check ${s.showAllExtensions ? 'disabled' : ''}`} style={{ marginTop: 6 }}>
            <input type="checkbox" checked={!!n.hideExt} disabled={!extOf(n.name)} onChange={(e) => useFS.getState().setProps(n.id, { hideExt: e.target.checked })} />Hide extension
          </label>
        )}
        {n.kind === 'file' && s.showAllExtensions && <div className="mini-text dim" style={{ marginTop: 4 }}>Extensions are always shown because “Show all filename extensions” is on in Seeker preferences.</div>}
        {void baseOf}
      </Section>
      <Section win={win} k="preview" title="Preview:">
        <div className="info-preview">
          {isTextNode(n) && fileTypeOf(n) === 'txt' ? <div className="text-thumb big">{(n.content ?? '').slice(0, 800)}</div> : <NodeIcon node={n} size={128} />}
        </div>
      </Section>
      <Section win={win} k="comments" title="Spotlight Comments:">
        <textarea className="field" rows={3} style={{ width: '100%' }} value={comment} disabled={isVol && false}
          onChange={(e) => setComment(e.target.value)} onBlur={() => { if ((n.comment ?? '') !== comment) useFS.getState().setProps(n.id, { comment: comment || undefined }); }} />
      </Section>
      <Section win={win} k="perm" title="Sharing & Permissions:">
        <div className="small-text" style={{ marginBottom: 6 }}>You can {n.readonly || n.noPermission ? (n.noPermission ? 'not access this item' : 'only read') : 'read and write'}.</div>
        <table className="table perm-table"><thead><tr><th>Name</th><th>Privilege</th></tr></thead><tbody>
          <tr><td>{s.username || 'you'} (Me)</td><td>{n.noPermission ? 'No Access' : n.readonly ? 'Read only' : 'Read & Write'}</td></tr>
          <tr><td>system</td><td>Read & Write</td></tr>
          <tr><td>everyone</td><td>{n.noPermission ? 'No Access' : 'Read only'}</td></tr>
        </tbody></table>
      </Section>
    </div>
  );
}

registerWindowType('get-info', { component: GetInfo, chrome: 'titled', className: 'getinfo-win' });
