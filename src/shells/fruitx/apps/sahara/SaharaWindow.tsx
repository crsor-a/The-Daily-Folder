import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useSettings } from '../../../../core/settings';
import { useSahara, normalizeUrl, isSite, HOME, hostOf } from '../../../../sites/submitfolder/browserStore';
import { SitePage, ErrorPage } from '../../../../sites/submitfolder/site';
import { fontStack } from '../intext/rtf';
import { toScreen } from '../../screen';
import type { MenuItem } from '../../../../menus/types';
import { uid } from '../../../../core/format';
import { cmdDown } from '../../../../menus/shortcuts';

export interface Tab { id: string; url: string; pending: string | null; back: string[]; forward: string[]; title: string; progress: number }
export function newTabState(url = HOME): Tab { return { id: uid('t'), url: '', pending: url, back: [], forward: [], title: 'Loading…', progress: 0 }; }

const timers = new Map<string, number>();
const decoded = new WeakSet<Text>();
const win = (id: string) => useWM.getState().wins.find((w) => w.id === id);
function setTabs(winId: string, fn: (tabs: Tab[]) => Tab[]) { const w = win(winId); if (!w) return; useWM.getState().setProps(winId, { tabs: fn(w.props.tabs) }); }
export function activeTab(w: Win): Tab { return w.props.tabs[w.props.active] ?? w.props.tabs[0]; }

export function go(winId: string, raw: string, opts: { push?: boolean; tabId?: string } = {}) {
  const w = win(winId); if (!w) return;
  const tab = opts.tabId ? w.props.tabs.find((t: Tab) => t.id === opts.tabId) : activeTab(w);
  if (!tab) return;
  const url = normalizeUrl(raw);
  const push = opts.push !== false;
  setTabs(winId, (tabs) => tabs.map((t) => (t.id === tab.id ? { ...t, pending: url, progress: 0.1, ...(push && t.url && t.url !== url ? { back: [...t.back, t.url], forward: [] } : {}) } : t)));
  startLoad(winId, tab.id, url);
}
function startLoad(winId: string, tabId: string, url: string) {
  const key = winId + tabId;
  if (timers.has(key)) window.clearInterval(timers.get(key));
  const dur = isSite(url) || url.startsWith('sahara:') ? 300 + Math.random() * 400 : 900 + Math.random() * 600;
  const t0 = performance.now();
  timers.set(key, window.setInterval(() => {
    const p = Math.min(1, (performance.now() - t0) / dur);
    setTabs(winId, (tabs) => tabs.map((t) => (t.id === tabId && t.pending ? { ...t, progress: 0.1 + p * 0.9 } : t)));
    if (p >= 1) {
      window.clearInterval(timers.get(key)); timers.delete(key);
      setTabs(winId, (tabs) => tabs.map((t) => (t.id === tabId ? { ...t, url, pending: null, progress: 0, title: isSite(url) ? t.title : url.startsWith('sahara:') ? t.title : 'Failed to open page' } : t)));
      if (!url.startsWith('sahara:')) window.setTimeout(() => {
        const ww = win(winId); const tt = ww?.props.tabs.find((x: Tab) => x.id === tabId);
        useSahara.getState().addHistory({ url, title: tt?.title || url, time: Date.now() });
      }, 50);
    }
  }, 40));
}
export function stop(winId: string) {
  const w = win(winId); if (!w) return; const t = activeTab(w);
  const key = winId + t.id; if (timers.has(key)) { window.clearInterval(timers.get(key)); timers.delete(key); }
  setTabs(winId, (tabs) => tabs.map((x) => (x.id === t.id ? { ...x, pending: null, progress: 0, back: x.url ? x.back : x.back } : x)));
}
export function reload(winId: string) { const w = win(winId); if (!w) return; const t = activeTab(w); if (t.url) go(winId, t.url, { push: false }); }
export function back(winId: string) {
  const w = win(winId); if (!w) return; const t = activeTab(w); if (!t.back.length) return;
  const prev = t.back[t.back.length - 1];
  setTabs(winId, (tabs) => tabs.map((x) => (x.id === t.id ? { ...x, back: x.back.slice(0, -1), forward: [x.url, ...x.forward] } : x)));
  go(winId, prev, { push: false });
}
export function forward(winId: string) {
  const w = win(winId); if (!w) return; const t = activeTab(w); if (!t.forward.length) return;
  const next = t.forward[0];
  setTabs(winId, (tabs) => tabs.map((x) => (x.id === t.id ? { ...x, forward: x.forward.slice(1), back: [...x.back, x.url] } : x)));
  go(winId, next, { push: false });
}
export function newTab(winId: string, url = HOME, focus = true) {
  const w = win(winId); if (!w) return;
  const t = newTabState(url);
  useWM.getState().setProps(winId, { tabs: [...w.props.tabs, t], ...(focus ? { active: w.props.tabs.length } : {}) });
  startLoad(winId, t.id, normalizeUrl(url));
}
export function closeTab(winId: string, idx?: number) {
  const w = win(winId); if (!w) return;
  const i = idx ?? w.props.active;
  if (w.props.tabs.length <= 1) { import('../../windows/close').then((m) => m.requestClose(winId)); return; }
  const tabs = w.props.tabs.filter((_: Tab, j: number) => j !== i);
  useWM.getState().setProps(winId, { tabs, active: Math.min(tabs.length - 1, i <= w.props.active ? Math.max(0, w.props.active - 1) : w.props.active) });
}
export function switchTab(winId: string, d: number) {
  const w = win(winId); if (!w || w.props.tabs.length < 2) return;
  useWM.getState().setProps(winId, { active: (w.props.active + d + w.props.tabs.length) % w.props.tabs.length });
}

export function SaharaWindow({ win: w }: { win: Win }) {
  const s = useSettings();
  const privateMode = useSahara((x) => x.privateMode);
  const bar = useSahara((x) => x.bar);
  const tab = activeTab(w);
  const [addr, setAddr] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [hover, setHover] = useState<string | null>(null);
  const [title, setTitleState] = useState('');
  const pageRef = useRef<HTMLDivElement>(null);
  const showTabs = s.saharaShowTabBar || w.props.tabs.length > 1;
  const zoom = w.props.zoom ?? 1;
  const enc = w.props.encoding ?? 'utf8';

  useEffect(() => { setAddr(null); }, [tab.id, tab.url, tab.pending]);
  const committedTitle = !tab.url ? 'Untitled' : tab.url.startsWith('sahara://history') ? 'History' : tab.url.startsWith('sahara://bookmarks') ? 'Bookmarks' : isSite(tab.url) ? title || 'submitfolder.org' : 'Failed to open page';
  useEffect(() => {
    if (tab.title !== committedTitle && !tab.pending) setTabs(w.id, (tabs) => tabs.map((t) => (t.id === tab.id ? { ...t, title: committedTitle } : t)));
    const wt = tab.pending && !tab.url ? 'Loading…' : committedTitle;
    if (w.title !== wt) useWM.getState().update(w.id, { title: wt });
  }, [committedTitle, tab.pending, tab.id]);

  // Text Encoding: decode the page's UTF-8 text with the chosen encoding (mojibake, like the real thing).
  useLayoutEffect(() => {
    const el = pageRef.current; if (!el || enc === 'utf8') return;
    const dec = new TextDecoder(enc === 'latin1' ? 'windows-1252' : 'shift_jis');
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n: Node | null;
    while ((n = walker.nextNode())) { const t = n as Text; if (decoded.has(t)) continue; if (/[^\x00-\x7f]/.test(t.data)) { t.data = dec.decode(new TextEncoder().encode(t.data)); decoded.add(t); } }
  });

  const nav = (href: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    const url = href.startsWith('/') ? 'http://submitfolder.org' + href : href;
    if (e && cmdDown(e.nativeEvent) && s.saharaCmdClickTab) { newTab(w.id, url, e.shiftKey); return; }
    go(w.id, url);
  };
  const onLinkHover = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a[data-href]') as HTMLElement | null;
    const h = a?.dataset.href ?? null; const full = h ? (h.startsWith('/') ? 'http://submitfolder.org' + h : h) : null;
    if (full !== hover) setHover(full);
  };
  const shownUrl = addr ?? (tab.pending ?? tab.url).replace(/^sahara:\/\//, 'sahara://');
  return (
    <div className="sahara" style={{ '--sahara-std': fontStack(s.saharaStandardFont), '--sahara-fixed': fontStack(s.saharaFixedFont) } as React.CSSProperties}>
      <div className="unified-toolbar sahara-toolbar" data-drag-region>
        <div className="seg">
          <button className="tbtn" disabled={!tab.back.length} onClick={() => back(w.id)}>◀</button>
          <button className="tbtn" disabled={!tab.forward.length} onClick={() => forward(w.id)}>▶</button>
        </div>
        <button className="tbtn" title="Add Bookmark" onClick={() => import('./saharaApp').then((m) => m.addBookmarkSheet(w.id))}>+</button>
        <div className="address">
          <div className="address-progress" style={{ width: tab.pending ? `${tab.progress * 100}%` : 0, opacity: tab.pending ? 1 : 0 }} />
          <span className="address-favicon">{isSite(tab.pending ?? tab.url) ? <span className="sf-folder small" /> : '◌'}</span>
          <input value={shownUrl} spellCheck={false} onChange={(e) => setAddr(e.target.value)} onFocus={(e) => e.target.select()}
            onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') { go(w.id, (e.target as HTMLInputElement).value); (e.target as HTMLInputElement).blur(); } if (e.key === 'Escape') { setAddr(null); (e.target as HTMLInputElement).blur(); } }} />
          <button className="address-reload" title={tab.pending ? 'Stop' : 'Reload'} onClick={() => (tab.pending ? stop(w.id) : reload(w.id))}>{tab.pending ? '×' : '↻'}</button>
        </div>
        {privateMode && <span className="private-badge">PRIVATE</span>}
        <div className="search sahara-search">
          <svg className="mag" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="#000" strokeWidth="1.8" /><path d="M10 10 L14 14" stroke="#000" strokeWidth="2" /></svg>
          <input placeholder="submitfolder.org" value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && q.trim()) go(w.id, `http://submitfolder.org/search?q=${encodeURIComponent(q.trim())}`); }} />
        </div>
      </div>
      {s.saharaShowBookmarksBar && (
        <div className="bookmarks-bar">
          {bar.map((b) => (
            <button key={b.id} className="bookmark" onClick={(e) => (cmdDown(e.nativeEvent) ? newTab(w.id, b.url) : go(w.id, b.url))}
              onContextMenu={(e) => { e.preventDefault(); const p = toScreen(e.clientX, e.clientY); bookmarkMenu(w.id, b.id, b.url, b.title, p.x, p.y); }}>{b.title}</button>
          ))}
        </div>
      )}
      {showTabs && (
        <div className="tab-bar">
          {w.props.tabs.map((t: Tab, i: number) => (
            <div key={t.id} className={`tab ${i === w.props.active ? 'on' : ''}`} onClick={() => useWM.getState().setProps(w.id, { active: i })}>
              <button className="tab-close" onClick={(e) => { e.stopPropagation(); closeTab(w.id, i); }}>×</button>
              <span className="tab-title">{t.pending && !t.url ? 'Loading…' : t.title || 'Untitled'}</span>
            </div>
          ))}
          <button className="tab-new" title="New Tab" onClick={() => newTab(w.id)}>+</button>
        </div>
      )}
      <div className="sahara-page aqua-scroll win-content" tabIndex={-1} onMouseOver={onLinkHover} onMouseLeave={() => setHover(null)}>
        <div ref={pageRef} key={tab.url + enc} className="sahara-page-inner" style={{ zoom } as React.CSSProperties}>
          {!tab.url ? null : tab.url.startsWith('sahara://history') ? <HistoryPage winId={w.id} /> : tab.url.startsWith('sahara://bookmarks') ? <BookmarksPage winId={w.id} /> : isSite(tab.url) ? (
            <SitePage url={new URL(tab.url)} nav={nav} setTitle={(t) => setTitleState(t)} />
          ) : <ErrorPage url={tab.url} />}
        </div>
        <FindBanner winId={w.id} pageRef={pageRef} />
      </div>
      {s.saharaShowStatusBar && <div className="bottom-bar sahara-status">{tab.pending ? `Contacting “${hostOf(tab.pending)}”…` : hover ? `Go to “${hover}”` : ''}</div>}
    </div>
  );
}

function bookmarkMenu(winId: string, id: string, url: string, title: string, x: number, y: number) {
  const items: MenuItem[] = [
    { label: 'Open', action: () => go(winId, url) },
    { label: 'Open in New Tab', action: () => newTab(winId, url) },
    { separator: true },
    { label: 'Edit Name…', action: () => import('./saharaApp').then((m) => m.renameBookmarkSheet(winId, id, title)) },
    { label: 'Delete', action: () => useSahara.getState().removeBookmark(id) },
  ];
  useUI.getState().set({ contextMenu: { x, y, items } });
}

function HistoryPage({ winId }: { winId: string }) {
  const h = useSahara((s) => s.history);
  const [q, setQ] = useState('');
  const list = h.filter((e) => !q || e.title.toLowerCase().includes(q.toLowerCase()) || e.url.includes(q));
  const byDay: Record<string, typeof list> = {};
  list.forEach((e) => { const k = new Date(e.time).toDateString(); (byDay[k] ??= []).push(e); });
  return (
    <div className="sahara-internal">
      <div className="row" style={{ justifyContent: 'space-between' }}><h1>History</h1>
        <div className="search" style={{ width: 200 }}><input placeholder="Search History" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.stopPropagation()} /></div></div>
      {!list.length && <p className="dim">{h.length ? 'No matches.' : 'History is empty.'}</p>}
      {Object.entries(byDay).map(([d, es]) => (
        <div key={d}><h3>{d}</h3><table className="table"><tbody>{es.map((e, i) => <tr key={i} onDoubleClick={() => go(winId, e.url)}><td><a onClick={() => go(winId, e.url)}>{e.title}</a></td><td className="dim-cell">{e.url}</td><td className="dim-cell">{new Date(e.time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</td></tr>)}</tbody></table></div>
      ))}
      <div className="btn-row" style={{ marginTop: 16 }}><button className="btn" disabled={!h.length} onClick={() => import('./saharaApp').then((m) => m.clearHistory())}>Clear History…</button></div>
    </div>
  );
}
function BookmarksPage({ winId }: { winId: string }) {
  const bar = useSahara((s) => s.bar); const menu = useSahara((s) => s.menu);
  const section = (title: string, list: typeof bar) => (
    <div><h3>{title}</h3>
      {!list.length && <p className="dim small-text">No bookmarks.</p>}
      <table className="table"><tbody>{list.map((b) => (
        <tr key={b.id}><td><a onClick={() => go(winId, b.url)}>{b.title}</a></td><td className="dim-cell">{b.url}</td>
          <td style={{ width: 150 }}><button className="btn small" onClick={() => import('./saharaApp').then((m) => m.renameBookmarkSheet(winId, b.id, b.title))}>Rename</button> <button className="btn small" onClick={() => useSahara.getState().removeBookmark(b.id)}>Delete</button></td></tr>
      ))}</tbody></table></div>
  );
  return <div className="sahara-internal"><h1>Bookmarks</h1>{section('Bookmarks Bar', bar)}{section('Bookmarks Menu', menu)}</div>;
}

function FindBanner({ winId, pageRef }: { winId: string; pageRef: React.RefObject<HTMLDivElement> }) {
  const w = useWM((s) => s.wins.find((x) => x.id === winId));
  const open = !!w?.props.find;
  const [q, setQ] = useState(''); const [count, setCount] = useState(0); const [idx, setIdx] = useState(0);
  const ranges = useRef<Range[]>([]);
  useEffect(() => {
    const H = (window as any).Highlight; const reg = (CSS as any).highlights;
    if (!open || !q || !pageRef.current) { reg?.delete('fx-find'); reg?.delete('fx-find-cur'); setCount(0); return; }
    const out: Range[] = []; const walker = document.createTreeWalker(pageRef.current, NodeFilter.SHOW_TEXT); let n: Node | null;
    while ((n = walker.nextNode())) { const t = (n as Text).data.toLowerCase(); let i = t.indexOf(q.toLowerCase()); while (i >= 0) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + q.length); out.push(r); i = t.indexOf(q.toLowerCase(), i + q.length); } }
    ranges.current = out; setCount(out.length); setIdx(0);
    if (H && reg) { reg.set('fx-find', new H(...out)); if (out[0]) reg.set('fx-find-cur', new H(out[0])); }
  }, [q, open]);
  const jump = (d: number) => {
    if (!ranges.current.length) return; const ni = (idx + d + ranges.current.length) % ranges.current.length; setIdx(ni);
    const H = (window as any).Highlight; const reg = (CSS as any).highlights; if (H && reg) reg.set('fx-find-cur', new H(ranges.current[ni]));
    (ranges.current[ni].startContainer.parentElement as HTMLElement)?.scrollIntoView({ block: 'center' });
  };
  if (!open) return null;
  return (
    <div className="find-banner">
      <span className="small-text">{q ? `${count} match${count === 1 ? '' : 'es'}` : ''}</span>
      <div className="seg"><button className="tbtn" onClick={() => jump(-1)} disabled={!count}>◀</button><button className="tbtn" onClick={() => jump(1)} disabled={!count}>▶</button></div>
      <div className="search" style={{ width: 200 }}><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') jump(e.shiftKey ? -1 : 1); if (e.key === 'Escape') useWM.getState().setProps(winId, { find: false }); }} /></div>
      <button className="btn small" onClick={() => useWM.getState().setProps(winId, { find: false })}>Done</button>
    </div>
  );
}
