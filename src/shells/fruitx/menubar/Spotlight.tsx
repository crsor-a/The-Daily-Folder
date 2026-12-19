import { useEffect, useMemo, useRef, useState } from 'react';
import { useUI } from '../../../ui/ui';
import { useFS, isTextNode, inTrash, isVisibleNode, type FsNode, type AppId } from '../../../core/fs';
import { Icon } from '../icons/Icon';
import { NodeIcon, displayName } from '../desktop/FileIcon';
import { launchApp, openNode } from '../system/actions';
import { PANES } from '../apps/sysprefs/panes';

interface Result { id: string; group: string; label: string; icon: React.ReactNode; run: () => void; score: number }
const APPS: { app: AppId; name: string; icon: string }[] = [
  { app: 'seeker', name: 'Seeker', icon: 'seeker' }, { app: 'sahara', name: 'Sahara', icon: 'sahara' },
  { app: 'intext', name: 'InText', icon: 'intext' }, { app: 'sysprefs', name: 'System Configuration', icon: 'sysprefs' },
];

export function searchEverything(q: string, nodes: Record<string, FsNode>): Result[] {
  const s = q.trim().toLowerCase(); if (!s) return [];
  const score = (name: string) => { const n = name.toLowerCase(); return n === s ? 100 : n.startsWith(s) ? 80 : n.split(/[\s._-]/).some((w) => w.startsWith(s)) ? 60 : n.includes(s) ? 40 : 0; };
  const out: Result[] = [];
  for (const a of APPS) { const sc = score(a.name); if (sc) out.push({ id: 'app-' + a.app, group: 'Applications', label: a.name, icon: <Icon name={a.icon} size={16} />, run: () => launchApp(a.app), score: sc + 5 }); }
  for (const p of PANES) {
    const sc = Math.max(score(p.name), ...p.keywords.map((k) => score(k) * 0.8));
    if (sc) out.push({ id: 'pane-' + p.id, group: 'System Configuration', label: p.name, icon: <Icon name={p.icon} size={16} />, run: () => import('../apps/sysprefs/sysprefsApp').then((m) => m.openPane(p.id)), score: sc });
  }
  for (const k in nodes) {
    const n = nodes[k];
    if (!n.parent || !isVisibleNode(n) || inTrash(nodes, k) || n.noPermission || n.kind === 'app') continue;
    if (nodes[n.parent]?.noPermission) continue;
    let sc = score(n.name);
    if (!sc && isTextNode(n) && n.content && n.content.toLowerCase().includes(s)) sc = 20;
    if (!sc) continue;
    const group = n.kind === 'folder' ? 'Folders' : 'Documents';
    out.push({ id: k, group, label: displayName(n), icon: <NodeIcon node={n} size={16} preview={false} />, run: () => openNode(k), score: sc });
  }
  return out.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
}

export function Spotlight() {
  const open = useUI((s) => s.spotlight);
  const nodes = useFS((s) => s.nodes);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setQ(''); setSel(0); window.setTimeout(() => input.current?.focus(), 20); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.spotlight, .menubar-spotlight')) useUI.getState().set({ spotlight: false }); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);
  const results = useMemo(() => searchEverything(q, nodes), [q, nodes]);
  if (!open) return null;
  const top = results[0];
  const groups = ['Applications', 'System Configuration', 'Documents', 'Folders'];
  const flat: Result[] = top ? [top, ...groups.flatMap((g) => results.filter((r) => r.group === g && r !== top).slice(0, 5))] : [];
  const close = () => useUI.getState().set({ spotlight: false });
  const run = (r?: Result) => { if (!r) return; close(); r.run(); };
  const showAll = () => { close(); import('../apps/seeker/seekerApp').then((m) => m.openSearch(q)); };
  return (
    <div className="spotlight">
      <div className="spotlight-bar">
        <span className="spotlight-title">Spotlight</span>
        <div className="search spotlight-field">
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') { e.preventDefault(); if (q) setQ(''); else close(); }
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(flat.length, s + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              if (e.key === 'Enter') { e.preventDefault(); if (sel === flat.length && q) showAll(); else run(flat[sel] ?? top); }
            }} />
          {q && <button className="clear" onMouseDown={(e) => { e.preventDefault(); setQ(''); }}>×</button>}
        </div>
      </div>
      {q.trim() && (
        <div className="spotlight-results">
          <Row label="Show All in Seeker…" group="" active={sel === flat.length} onClick={showAll} onHover={() => setSel(flat.length)} />
          {top && <Row label={top.label} icon={top.icon} group="Top Hit" active={sel === 0} onClick={() => run(top)} onHover={() => setSel(0)} />}
          {groups.map((g) => {
            const rs = results.filter((r) => r.group === g && r !== top).slice(0, 5);
            return rs.map((r, i) => {
              const idx = flat.indexOf(r);
              return <Row key={r.id} label={r.label} icon={r.icon} group={i === 0 ? g : ''} active={sel === idx} onClick={() => run(r)} onHover={() => setSel(idx)} />;
            });
          })}
          {!results.length && <div className="spotlight-none">No results</div>}
        </div>
      )}
    </div>
  );
}
function Row({ label, icon, group, active, onClick, onHover }: { label: string; icon?: React.ReactNode; group: string; active: boolean; onClick: () => void; onHover: () => void }) {
  return (
    <div className={`spotlight-row ${active ? 'active' : ''}`} onMouseEnter={onHover} onMouseDown={(e) => { e.preventDefault(); onClick(); }}>
      <span className="spotlight-group">{group}</span>
      <span className="spotlight-item">{icon}<span>{label}</span></span>
    </div>
  );
}
