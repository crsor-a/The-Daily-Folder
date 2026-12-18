import { useEffect } from 'react';
import { useFS, fileTypeOf, isTextNode, kindLabel, nodeSize, childrenOf, type FsNode } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { formatSize, plural } from '../../../../core/format';
import { longDateTime } from '../../../../core/time';
import { registerWindowType } from '../../windows/registry';
import { NodeIcon, displayName } from '../../desktop/FileIcon';
import { parseRtf } from '../intext/rtf';
import { openItems, seekerTarget } from './commands';

/** Keeps the Quick Look HUD window in sync with ui.quickLook and the current Seeker selection. */
export function QuickLookController() {
  const ql = useUI((s) => s.quickLook);
  const desktopSel = useUI((s) => s.desktopSel);
  const wins = useWM((s) => s.wins);
  useEffect(() => {
    const wm = useWM.getState();
    const existing = wm.wins.find((w) => w.type === 'quicklook');
    if (ql && !existing) {
      const { w, h } = wm.screen;
      wm.open({ type: 'quicklook', app: 'system', title: '', w: 560, h: 520, x: Math.round(w / 2 - 280), y: Math.round(h / 2 - 280), hud: true, minW: 260, minH: 200, remember: 'quicklook' });
      // keep keyboard focus where it was (Seeker keeps arrows/space)
      const prev = existing; void prev;
    }
    if (!ql && existing) wm.destroy(existing.id);
  }, [ql]);
  // follow the selection while open
  useEffect(() => {
    if (!ql) return;
    const t = seekerTarget();
    if (t.selection.length && t.selection.join() !== ql.ids.join() && ql.ids.length <= 1) useUI.getState().set({ quickLook: { ids: t.selection, index: 0 } });
  }, [desktopSel, wins]);
  // a closed HUD window clears the state
  useEffect(() => { if (ql && !wins.some((w) => w.type === 'quicklook')) { const t = window.setTimeout(() => { if (!useWM.getState().wins.some((w) => w.type === 'quicklook')) useUI.getState().set({ quickLook: null }); }, 50); return () => window.clearTimeout(t); } }, [wins]);
  return null;
}

function QuickLook({ win }: { win: Win }) {
  const ql = useUI((s) => s.quickLook);
  const nodes = useFS((s) => s.nodes);
  const ids = (ql?.ids ?? []).filter((i) => nodes[i]);
  const idx = Math.min(ql?.index ?? 0, Math.max(0, ids.length - 1));
  const n = nodes[ids[idx]];
  useEffect(() => { useWM.getState().update(win.id, { title: n ? displayName(n) + (ids.length > 1 ? `  (${idx + 1} of ${ids.length})` : '') : '' }); }, [n?.id, idx, ids.length, n?.name]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!useUI.getState().quickLook) return;
      const tag = (document.activeElement as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement as HTMLElement)?.isContentEditable) return;
      if (e.key === 'Escape') { e.preventDefault(); useUI.getState().set({ quickLook: null }); }
      if (ids.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault(); e.stopPropagation();
        const ni = (idx + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length;
        useUI.getState().set({ quickLook: { ids, index: ni } });
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [ids.join(), idx]);
  if (!n) return <div className="win-content ql-body" />;
  return (
    <div className="win-content ql-body">
      <div className="ql-content aqua-scroll">{renderPreview(n, nodes)}</div>
      <div className="ql-bar">
        {ids.length > 1 && <button className="ql-btn" onClick={() => useUI.getState().set({ quickLook: { ids, index: (idx - 1 + ids.length) % ids.length } })}>◀</button>}
        {ids.length > 1 && <button className="ql-btn" onClick={() => useUI.getState().set({ quickLook: { ids, index: (idx + 1) % ids.length } })}>▶</button>}
        <button className="ql-btn" onClick={() => { useUI.getState().set({ quickLook: null }); openItems([n.id], null); }}>Open</button>
      </div>
    </div>
  );
}

function renderPreview(n: FsNode, nodes: Record<string, FsNode>) {
  if (n.kind === 'file' && fileTypeOf(n) === 'image' && n.content?.startsWith('data:image')) return <img className="ql-image" src={n.content} alt="" />;
  if (isTextNode(n) && fileTypeOf(n) === 'txt') return <pre className="ql-text">{n.content || ''}</pre>;
  if (isTextNode(n) && fileTypeOf(n) === 'rtf') return <div className="ql-rich" dangerouslySetInnerHTML={{ __html: parseRtf(n.content ?? '').html }} />;
  const kids = n.kind === 'folder' || n.kind === 'volume' ? childrenOf(nodes, n.id).length : null;
  return (
    <div className="ql-generic">
      <NodeIcon node={n} size={256} />
      <div className="ql-meta">
        <div className="ql-name">{displayName(n)}</div>
        <div>{kindLabel(n)}</div>
        {kids != null ? <div>{n.noPermission ? 'No access' : plural(kids, 'item')}</div> : <div>{formatSize(nodeSize(nodes, n.id))}</div>}
        <div>Modified {longDateTime(n.modified)}</div>
      </div>
    </div>
  );
}
registerWindowType('quicklook', { component: QuickLook, chrome: 'hud', onClose: () => { useUI.getState().set({ quickLook: null }); return true; } });
