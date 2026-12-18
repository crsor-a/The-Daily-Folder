import { useEffect, useRef, useState } from 'react';
import { useWM, type Win } from '../../../../wm/wm';
import { useSettings } from '../../../../core/settings';
import { registerApp } from '../lifecycle';
import { registerMenus, appMenu, windowMenu, helpMenu } from '../../../../menus/registry';
import { registerWindowType } from '../../windows/registry';
import type { MenuItem } from '../../../../menus/types';
import { Icon } from '../../icons/Icon';
import { PANES, paneById } from './panes';
import { PaneBody } from './paneViews';
import { openAboutApp } from '../about/aboutApp';
import { quitApp, launchApp } from '../../system/actions';

const GRID_W = 668;
function front(): Win | null {
  let best: Win | null = null;
  for (const w of useWM.getState().wins) if (w.type === 'sysprefs' && !w.minimized && (!best || w.z > best.z)) best = w;
  return best;
}

export function openPane(pane: string | null) {
  const go = () => {
    const w = useWM.getState().wins.find((x) => x.type === 'sysprefs');
    if (w) { showPane(w.id, pane); useWM.getState().focus(w.id); if (w.minimized) import('../../windows/minimize').then((m) => m.restoreWindow(w.id)); return; }
    const id = useWM.getState().open({
      type: 'sysprefs', app: 'sysprefs', title: pane ? paneById(pane)?.name ?? 'System Configuration' : 'System Configuration', w: GRID_W, h: pane ? (paneById(pane)?.height ?? 400) + 60 : gridHeight() + 60,
      resizable: false, noZoom: false, props: { pane, back: [], forward: [], q: '' }, remember: 'sysprefs',
    });
    void id;
  };
  launchApp('sysprefs', go);
}
function visiblePanes() { const hidden = useSettings.getState().sysprefsHidden; return PANES.filter((p) => !hidden.includes(p.id)); }
function gridHeight() {
  const s = useSettings.getState();
  if (s.sysprefsAlpha) return 40 + Math.ceil(visiblePanes().length / 8) * 96 + 20;
  const rows = ['Personal', 'System', 'Applications'].filter((r) => visiblePanes().some((p) => p.row === r));
  return rows.length * 118 + 30;
}
export function showPane(winId: string, pane: string | null, push = true) {
  const w = useWM.getState().wins.find((x) => x.id === winId); if (!w) return;
  if (w.props.pane === pane) return;
  const h = (pane ? paneById(pane)?.height ?? 400 : gridHeight()) + 60;
  useWM.getState().setProps(winId, { pane, q: '', customize: false, ...(push ? { back: [...w.props.back, w.props.pane], forward: [] } : {}) });
  animateHeight(winId, h);
  useWM.getState().update(winId, { title: pane ? paneById(pane)?.name ?? '' : 'System Configuration' });
}
function animateHeight(winId: string, to: number) {
  const w = useWM.getState().wins.find((x) => x.id === winId); if (!w) return;
  const from = w.h; const t0 = performance.now();
  const step = (t: number) => { const p = Math.min(1, (t - t0) / 220); const e = 1 - Math.pow(1 - p, 3); useWM.getState().update(winId, { h: Math.round(from + (to - from) * e) }); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

function SysPrefs({ win }: { win: Win }) {
  const s = useSettings();
  const pane = win.props.pane as string | null;
  const q = (win.props.q as string) ?? '';
  const [query, setQuery] = useState(q);
  const [hit, setHit] = useState(-1);
  useEffect(() => setQuery(q), [q]);
  const matches = query.trim() ? PANES.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()) || p.keywords.some((k) => k.includes(query.toLowerCase()))) : [];
  const suggestions = query.trim() ? PANES.flatMap((p) => [p.name, ...p.keywords].filter((k) => k.toLowerCase().includes(query.toLowerCase())).slice(0, 2).map((k) => ({ p, k }))).slice(0, 8) : [];
  const back = () => { const b = win.props.back as (string | null)[]; if (!b.length) return; useWM.getState().setProps(win.id, { back: b.slice(0, -1), forward: [pane, ...win.props.forward] }); showPane(win.id, b[b.length - 1], false); };
  const fwd = () => { const f = win.props.forward as (string | null)[]; if (!f.length) return; useWM.getState().setProps(win.id, { forward: f.slice(1), back: [...win.props.back, pane] }); showPane(win.id, f[0], false); };
  const customizing = !!win.props.customize;
  return (
    <div className="sysprefs">
      <div className="unified-toolbar sysprefs-toolbar" data-drag-region>
        <div className="seg"><button className="tbtn" disabled={!win.props.back.length} onClick={back}>◀</button><button className="tbtn" disabled={!win.props.forward.length} onClick={fwd}>▶</button></div>
        <button className="tbtn" onClick={() => showPane(win.id, null)}>Show All</button>
        <div className="tb-flex" data-drag-region />
        <div className="sp-search-wrap">
          <div className="search sp-search">
            <svg className="mag" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="#000" strokeWidth="1.8" /><path d="M10 10 L14 14" stroke="#000" strokeWidth="2" /></svg>
            <input value={query} onChange={(e) => { setQuery(e.target.value); setHit(-1); if (pane && e.target.value) showPane(win.id, null); }}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape') setQuery('');
                if (e.key === 'ArrowDown') { e.preventDefault(); setHit((h) => Math.min(suggestions.length - 1, h + 1)); }
                if (e.key === 'ArrowUp') { e.preventDefault(); setHit((h) => Math.max(-1, h - 1)); }
                if (e.key === 'Enter') { const t = suggestions[hit]?.p ?? matches[0]; if (t) { setQuery(''); showPane(win.id, t.id); } }
              }} />
            {query && <button className="clear" onClick={() => setQuery('')}>×</button>}
          </div>
          {suggestions.length > 0 && (
            <div className="sp-suggest">{suggestions.map((sg, i) => (
              <div key={i} className={`sp-suggest-row ${hit === i ? 'on' : ''}`} onMouseEnter={() => setHit(i)} onMouseDown={(e) => { e.preventDefault(); setQuery(''); showPane(win.id, sg.p.id); }}>{sg.k}</div>
            ))}</div>
          )}
        </div>
      </div>
      <div className="sysprefs-body win-content" tabIndex={-1}>
        {pane ? <PaneBody pane={pane} winId={win.id} /> : (
          <Grid winId={win.id} alpha={s.sysprefsAlpha} matches={matches.map((m) => m.id)} dim={!!query.trim()} customizing={customizing} hidden={s.sysprefsHidden} />
        )}
      </div>
    </div>
  );
}

function Grid({ winId, alpha, matches, dim, customizing, hidden }: { winId: string; alpha: boolean; matches: string[]; dim: boolean; customizing: boolean; hidden: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<{ x: number; y: number }[]>([]);
  const list = PANES.filter((p) => customizing || !hidden.includes(p.id));
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const base = el.getBoundingClientRect(); const sc = base.width / el.offsetWidth || 1;
    setRects(matches.map((id) => { const t = el.querySelector(`[data-pane="${id}"] .sp-icon`); if (!t) return { x: -999, y: -999 }; const r = t.getBoundingClientRect(); return { x: (r.left - base.left) / sc + r.width / sc / 2, y: (r.top - base.top) / sc + r.height / sc / 2 }; }));
  }, [matches.join(), alpha]);
  const item = (p: typeof PANES[0]) => (
    <div key={p.id} data-pane={p.id} className={`sp-item ${dim && matches.includes(p.id) ? 'match' : ''}`} onClick={() => !customizing && showPane(winId, p.id)}>
      <span className="sp-icon"><Icon name={p.icon} size={32} /></span>
      <span className="sp-name">{p.name}</span>
      {customizing && <input type="checkbox" checked={!hidden.includes(p.id)} onChange={(e) => { const s = useSettings.getState(); s.set('sysprefsHidden', e.target.checked ? s.sysprefsHidden.filter((x) => x !== p.id) : [...s.sysprefsHidden, p.id]); }} />}
    </div>
  );
  return (
    <div className="sp-grid" ref={ref}>
      {alpha ? <div className="sp-row alpha">{[...list].sort((a, b) => a.name.localeCompare(b.name)).map(item)}</div> : (
        (['Personal', 'System', 'Applications'] as const).map((row) => {
          const ps = list.filter((p) => p.row === row); if (!ps.length) return null;
          return <div key={row} className="sp-section"><div className="sp-row-label">{row}</div><div className="sp-row">{ps.map(item)}</div></div>;
        })
      )}
      {customizing && <div className="btn-row" style={{ padding: '0 16px 10px' }}><button className="btn default" onClick={() => useWM.getState().setProps(winId, { customize: false })}>Done</button></div>}
      {dim && (
        <svg className="sp-spotlight" width="100%" height="100%">
          <defs>
            <radialGradient id="sp-glow"><stop offset="0" stopColor="#000" /><stop offset="0.6" stopColor="#000" /><stop offset="1" stopColor="#fff" /></radialGradient>
            <mask id="sp-mask"><rect width="100%" height="100%" fill="#fff" />{rects.map((r, i) => <circle key={i} cx={r.x} cy={r.y + 6} r="46" fill="url(#sp-glow)" />)}</mask>
          </defs>
          <rect width="100%" height="100%" fill="rgba(0,0,0,.55)" mask="url(#sp-mask)" />
        </svg>
      )}
    </div>
  );
}

function sysprefsMenus() {
  const w = front();
  const s = useSettings.getState();
  return [
    appMenu({ app: 'sysprefs', about: () => openAboutApp('sysprefs'), prefs: () => openPane(null), quit: () => void quitApp('sysprefs') }),
    {
      id: 'edit', title: 'Edit', items: (): MenuItem[] => {
        const f = document.activeElement as HTMLInputElement | null; const tf = f && (f.tagName === 'INPUT' || f.tagName === 'TEXTAREA') ? f : null;
        return [
          { label: 'Undo', shortcut: '⌘Z', action: () => document.execCommand('undo'), enabled: () => !!tf },
          { label: 'Redo', shortcut: '⇧⌘Z', action: () => document.execCommand('redo'), enabled: () => !!tf },
          { separator: true },
          { label: 'Cut', shortcut: '⌘X', action: () => document.execCommand('cut'), enabled: () => !!tf && tf.selectionStart !== tf.selectionEnd },
          { label: 'Copy', shortcut: '⌘C', action: () => document.execCommand('copy'), enabled: () => !!tf && tf.selectionStart !== tf.selectionEnd },
          { label: 'Paste', shortcut: '⌘V', action: () => import('../../../../core/clipboard').then((m) => { const c = m.useClipboard.getState().clip; if (c?.type === 'text') document.execCommand('insertText', false, c.text); }), enabled: () => !!tf },
          { label: 'Select All', shortcut: '⌘A', action: () => tf?.select(), enabled: () => !!tf },
          { separator: true },
          { label: 'Find', shortcut: '⌘F', action: () => { if (w) { showPane(w.id, null); window.setTimeout(() => (document.querySelector(`[data-win-id="${w.id}"] .sp-search input`) as HTMLInputElement | null)?.focus(), 240); } }, enabled: () => !!w },
        ];
      },
    },
    {
      id: 'view', title: 'View', items: (): MenuItem[] => [
        { label: 'Show All Preferences', shortcut: '⌘L', action: () => (w ? showPane(w.id, null) : openPane(null)) },
        { separator: true },
        { label: 'Organize by Categories', checked: () => !useSettings.getState().sysprefsAlpha, action: () => { s.set('sysprefsAlpha', false); if (w && !w.props.pane) animateHeight(w.id, gridHeight() + 60); } },
        { label: 'Organize Alphabetically', checked: () => useSettings.getState().sysprefsAlpha, action: () => { s.set('sysprefsAlpha', true); if (w && !w.props.pane) animateHeight(w.id, gridHeight() + 60); } },
        { separator: true },
        ...[...PANES].sort((a, b) => a.name.localeCompare(b.name)).map((p) => ({ label: p.name, icon: <Icon name={p.icon} size={16} />, action: () => (w ? showPane(w.id, p.id) : openPane(p.id)) } as MenuItem)),
        { separator: true },
        { label: 'Customize…', action: () => { if (w) { showPane(w.id, null); useWM.getState().setProps(w.id, { customize: true }); } else openPane(null); } },
      ],
    },
    windowMenu('sysprefs'),
    helpMenu('sysprefs'),
  ];
}

registerApp({ id: 'sysprefs', launch: () => openPane(null), reopen: () => openPane(null) });
registerMenus('sysprefs', sysprefsMenus);
registerWindowType('sysprefs', { component: SysPrefs, chrome: 'unified', toolbarPill: (w) => showPane(w.id, null), bestFit: (w) => ({ x: w.x, y: w.y, w: w.w, h: w.h }) });
