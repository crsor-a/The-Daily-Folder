import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useFS, fileTypeOf, extOf, type FsNode } from '../../../../core/fs';
import { useSahara, normalizeUrl, isSite, HOME, hostOf } from '../../../../sites/submitfolder/browserStore';
import { SitePage } from '../../../../sites/submitfolder/site';
import { registerGpWindow } from '../../windows/gpRegistry';
import { registerGpProgram, gpAsk, gpInfo } from '../../system/gpActions';
import { gpOpen, gpClose } from '../../windows/gpWindows';
import { useGP } from '../../gpSettings';
import { useGpUI } from '../../gpUI';
import { GpIcon } from '../../icons/GpIcon';
import { gpName, gpPath, resolveGpPath } from '../../gpNames';
import { gpSound } from '../../gpSound';
import { toScreen, rectOf } from '../../../fruitx/screen';
import type { MenuDef, MenuItem } from '../../../../menus/types';

// Internal address for viewing a file from Local Disk (C:).
const FILE = 'file:///';
const fileUrl = (id: string) => `${FILE}${id}`;
const fileId = (url: string) => (url.startsWith(FILE) ? url.slice(FILE.length) : null);
const shownUrl = (url: string) => { const id = fileId(url); return id ? gpPath(id) : url; };
const TEXT_SIZES = ['Largest', 'Larger', 'Medium', 'Smaller', 'Smallest'];
const ZOOM = [1.5, 1.25, 1, 0.9, 0.8];
const ENCODINGS: [string, string][] = [['utf8', 'Unicode (UTF-8)'], ['latin1', 'Western European (Windows)'], ['sjis', 'Japanese (Shift-JIS)']];

const timers = new Map<string, number>();
const decoded = new WeakSet<Text>();
const pages: Record<string, HTMLDivElement | null> = {};
const W = (id: string) => useWM.getState().wins.find((w) => w.id === id);

export function openRuminator(url: string = HOME, newWindow = false): string {
  const ex = useWM.getState().wins.filter((w) => w.type === 'gp-ruminator').sort((a, b) => b.z - a.z)[0];
  if (ex && !newWindow && url === HOME && arguments.length === 0) { useWM.getState().focus(ex.id); return ex.id; }
  const id = gpOpen({
    type: 'gp-ruminator', app: 'ruminator', title: 'Internet Ruminator', w: 820, h: 580, minW: 360, minH: 240,
    props: { url: '', pending: null, progress: 0, back: [], forward: [], title: '', bar: null, encoding: 'utf8', full: false, find: false }, remember: 'gp-ruminator',
  });
  go(id, url);
  return id;
}
function resolve(raw: string): string {
  const s = raw.trim();
  if (s.startsWith(FILE)) return s;
  if (/^[a-z]:\\|^%|^\\/i.test(s)) { const id = resolveGpPath(s); if (id) return fileUrl(id); }
  return normalizeUrl(s);
}
export function go(winId: string, raw: string, push = true) {
  const w = W(winId); if (!w) return;
  const url = resolve(raw);
  const local = fileId(url);
  if (local) { const n = useFS.getState().nodes[local]; if (n && (n.kind === 'folder' || n.kind === 'volume')) { import('../explorer/explorerApp').then((m) => m.openExplorer(local)); return; } }
  useWM.getState().setProps(winId, { pending: url, progress: 0.05, ...(push && w.props.url && w.props.url !== url ? { back: [...w.props.back, w.props.url], forward: [] } : {}) });
  if (timers.has(winId)) window.clearInterval(timers.get(winId));
  gpSound('click');
  const dur = local ? 120 : isSite(url) ? 350 + Math.random() * 450 : 1400 + Math.random() * 800;
  const t0 = performance.now();
  timers.set(winId, window.setInterval(() => {
    const p = Math.min(1, (performance.now() - t0) / dur);
    if (!W(winId)) { window.clearInterval(timers.get(winId)); timers.delete(winId); return; }
    useWM.getState().setProps(winId, { progress: 0.05 + p * 0.95 });
    if (p >= 1) {
      window.clearInterval(timers.get(winId)); timers.delete(winId);
      useWM.getState().setProps(winId, { url, pending: null, progress: 0 });
      if (!local) window.setTimeout(() => {
        const ww = W(winId); useSahara.getState().addHistory({ url, title: ww?.props.title || url, time: Date.now() });
        const cap = useGP.getState().irCacheMB * 1_048_576; // Temporary Internet files never grow past the size set in Internet Options
        if (useSahara.getState().cacheBytes > cap) useSahara.getState().set({ cacheBytes: cap });
      }, 60);
    }
  }, 40));
}
export function stop(winId: string) { if (timers.has(winId)) { window.clearInterval(timers.get(winId)); timers.delete(winId); } useWM.getState().setProps(winId, { pending: null, progress: 0 }); }
export function refresh(winId: string) { const w = W(winId); if (w?.props.url) go(winId, w.props.url, false); }
export function back(winId: string, steps = 1) {
  const w = W(winId); if (!w || !w.props.back.length) return;
  const b = [...w.props.back]; const fwd = [...w.props.forward]; let cur = w.props.url;
  for (let i = 0; i < steps && b.length; i++) { fwd.unshift(cur); cur = b.pop(); }
  useWM.getState().setProps(winId, { back: b, forward: fwd }); go(winId, cur, false);
}
export function forward(winId: string, steps = 1) {
  const w = W(winId); if (!w || !w.props.forward.length) return;
  const b = [...w.props.back]; const fwd = [...w.props.forward]; let cur = w.props.url;
  for (let i = 0; i < steps && fwd.length; i++) { b.push(cur); cur = fwd.shift(); }
  useWM.getState().setProps(winId, { back: b, forward: fwd }); go(winId, cur, false);
}

// ---------- favorites ----------
export function addFavoriteDialog(url: string, title: string) {
  useGpUI.getState().modal({ title: 'Add Favorite', width: 380, render: (close) => <AddFav url={url} title={title} close={close} /> });
}
function AddFav({ url, title, close }: { url: string; title: string; close: () => void }) {
  const [name, setName] = useState(title || url); const [where, setWhere] = useState<'menu' | 'bar'>('menu');
  return (
    <div onKeyDown={(e) => e.stopPropagation()}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}><GpIcon name="favorites" size={32} /><span>Internet Ruminator will add this page to your Favorites list.</span></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 6, alignItems: 'center', marginTop: 10 }}>
        <label><u>N</u>ame:</label><input className="gp-field" autoFocus value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} />
        <label>Create <u>i</u>n:</label>
        <select className="gp-select" value={where} onChange={(e) => setWhere(e.target.value as 'menu' | 'bar')}><option value="menu">Favorites</option><option value="bar">Links</option></select>
      </div>
      <div className="gp-btnrow"><button className="gp-btn default" disabled={!name.trim()} onClick={() => { useSahara.getState().addBookmark(where, name.trim(), url); close(); }}>OK</button><button className="gp-btn" onClick={close}>Cancel</button></div>
    </div>
  );
}
export function organizeFavorites() {
  useGpUI.getState().modal({ title: 'Organize Favorites', width: 460, render: (close) => <Organize close={close} /> });
}
function Organize({ close }: { close: () => void }) {
  const bar = useSahara((s) => s.bar); const menu = useSahara((s) => s.menu);
  const all = [...menu.map((b) => ({ ...b, where: 'Favorites' })), ...bar.map((b) => ({ ...b, where: 'Links' }))];
  const [sel, setSel] = useState<string | null>(all[0]?.id ?? null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const cur = all.find((b) => b.id === sel);
  return (
    <div style={{ display: 'flex', gap: 12 }} onKeyDown={(e) => e.stopPropagation()}>
      <div style={{ width: 160 }}>
        <p style={{ marginTop: 0 }}>To rename or delete an item, select the item and click Rename or Delete.</p>
        <div className="gp-org-btns">
          <button className="gp-btn" disabled={!cur} onClick={() => setRenaming(sel)}>Rename</button>
          <button className="gp-btn" disabled={!cur} onClick={async () => { if (!cur) return; if ((await gpAsk({ title: 'Confirm File Delete', kind: 'question', message: `Are you sure you want to send '${cur.title}' to the Recycle Bin?`, buttons: ['Yes', 'No'], defaultIndex: 0, cancelIndex: 1 })) === 'Yes') useSahara.getState().removeBookmark(cur.id); }}>Delete</button>
        </div>
        {cur && <div className="gp-fav-info"><b>{cur.title}</b><br />{cur.where}<br /><span className="gp-ellip" style={{ display: 'block' }}>{cur.url}</span></div>}
      </div>
      <div className="gp-list gp-scroll" style={{ flex: 1, height: 220 }}>
        {all.length === 0 && <div className="gp-list-row disabled">(Empty)</div>}
        {all.map((b) => (
          <div key={b.id} className={`gp-list-row ${sel === b.id ? 'sel' : ''}`} onClick={() => setSel(b.id)}>
            <GpIcon name={b.where === 'Links' ? 'folder' : 'doc-html'} size={16} />
            {renaming === b.id ? <input className="gp-field" autoFocus defaultValue={b.title} onBlur={(e) => { if (e.target.value.trim()) useSahara.getState().renameBookmark(b.id, e.target.value.trim()); setRenaming(null); }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setRenaming(null); }} /> : <span>{b.title}{b.where === 'Links' ? '  (Links)' : ''}</span>}
          </div>
        ))}
        <div className="gp-btnrow" style={{ position: 'sticky', bottom: 0 }} />
      </div>
      <div style={{ position: 'absolute', right: 12, bottom: 10 }}><button className="gp-btn default" onClick={close}>Close</button></div>
    </div>
  );
}
function favoritesItems(open: (url: string) => void): MenuItem[] {
  const s = useSahara.getState();
  return [
    { label: '&Links', submenu: () => (s.bar.length ? s.bar.map((b) => ({ label: b.title, icon: <GpIcon name="doc-html" size={16} />, action: () => open(b.url) })) : [{ label: '(Empty)', info: true } as MenuItem]) },
    ...s.menu.map((b) => ({ label: b.title, icon: <GpIcon name="doc-html" size={16} />, action: () => open(b.url) } as MenuItem)),
  ];
}

// ---------- the window ----------
function LocalFile({ n }: { n: FsNode }) {
  if (fileTypeOf(n) === 'image' && n.content?.startsWith('data:image')) return <div className="gp-ir-image"><img src={n.content} alt={n.name} /></div>;
  if (/^html?$/.test(extOf(n.name))) return <iframe className="gp-ir-frame" sandbox="" srcDoc={n.content ?? ''} title={n.name} />;
  return <pre className="gp-ir-pre">{n.content ?? ''}</pre>;
}
function GpErrorPage({ url }: { url: string }) {
  return (
    <div className="gp-ir-error">
      <div className="gp-ir-error-head"><GpIcon name="info" size={32} /><h1>The page cannot be displayed</h1></div>
      <p>The page you are looking for is currently unavailable. The Web site might be experiencing technical difficulties, or you may need to adjust your browser settings.</p>
      <hr />
      <p>Please try the following:</p>
      <ul>
        <li>Click the <a className="gp-link" onClick={() => document.dispatchEvent(new CustomEvent('gp-ir-refresh'))}>Refresh</a> button, or try again later.</li>
        <li>If you typed the page address in the Address bar, make sure that it is spelled correctly.</li>
        <li>To check your connection settings, click the <b>Tools</b> menu, and then click <b>Internet Options</b>.</li>
        <li>GlassPanes is only connected to <a className="gp-link" data-href="http://submitfolder.org/">submitfolder.org</a>.</li>
      </ul>
      <h2>Cannot find server or DNS Error<br />Internet Ruminator</h2>
      <p className="gp-dim">{hostOf(url)}</p>
    </div>
  );
}

function ExplorerBar({ w }: { w: Win }) {
  const hist = useSahara((s) => s.history);
  const bar = useSahara((s) => s.bar); const menu = useSahara((s) => s.menu);
  const [q, setQ] = useState('');
  const close = () => useWM.getState().setProps(w.id, { bar: null });
  const title = w.props.bar === 'search' ? 'Search' : w.props.bar === 'favorites' ? 'Favorites' : 'History';
  const groups: [string, typeof hist][] = [];
  if (w.props.bar === 'history') {
    const now = Date.now(); const start = new Date(); start.setHours(0, 0, 0, 0); const t0 = start.getTime();
    const days = useGP.getState().irHistoryDays * 864e5;
    const buckets: Record<string, typeof hist> = { Today: [], Yesterday: [], 'Last Week': [], Older: [] };
    hist.filter((e) => now - e.time < days).forEach((e) => { const k = e.time >= t0 ? 'Today' : e.time >= t0 - 864e5 ? 'Yesterday' : e.time >= t0 - 7 * 864e5 ? 'Last Week' : 'Older'; buckets[k].push(e); });
    Object.entries(buckets).forEach(([k, v]) => { if (v.length) groups.push([k, v]); });
  }
  return (
    <div className="gp-ir-bar gp-scroll">
      <div className="gp-folders-head">{title}<button onClick={close}>×</button></div>
      {w.props.bar === 'search' && (
        <div className="gp-ir-bar-body" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && q.trim()) go(w.id, `http://submitfolder.org/search?q=${encodeURIComponent(q.trim())}`); }}>
          <p>Find a day in the submitfolder.org archive:</p>
          <input className="gp-field" autoFocus value={q} onChange={(e) => setQ(e.target.value)} style={{ width: '100%' }} />
          <div className="gp-btnrow"><button className="gp-btn default" disabled={!q.trim()} onClick={() => go(w.id, `http://submitfolder.org/search?q=${encodeURIComponent(q.trim())}`)}>Search</button></div>
        </div>
      )}
      {w.props.bar === 'favorites' && (
        <div className="gp-ir-bar-body">
          <div className="gp-btnrow" style={{ justifyContent: 'flex-start', marginTop: 0 }}>
            <button className="gp-btn small" onClick={() => addFavoriteDialog(w.props.url, w.props.title)}>Add...</button>
            <button className="gp-btn small" onClick={organizeFavorites}>Organize...</button>
          </div>
          <div className="gp-tree-row" style={{ fontWeight: 'bold' }}><GpIcon name="folder" size={16} />Links</div>
          {bar.map((b) => <a key={b.id} className="gp-tree-row gp-link" style={{ paddingLeft: 20 }} onClick={() => go(w.id, b.url)}><GpIcon name="doc-html" size={16} />{b.title}</a>)}
          {menu.map((b) => <a key={b.id} className="gp-tree-row gp-link" onClick={() => go(w.id, b.url)}><GpIcon name="doc-html" size={16} />{b.title}</a>)}
        </div>
      )}
      {w.props.bar === 'history' && (
        <div className="gp-ir-bar-body">
          {!groups.length && <p className="gp-dim">No pages in your history.</p>}
          {groups.map(([k, es]) => (
            <div key={k}><div className="gp-tree-row" style={{ fontWeight: 'bold' }}><GpIcon name="history" size={16} />{k}</div>
              {es.slice(0, 40).map((e, i) => <a key={i} className="gp-tree-row gp-link" style={{ paddingLeft: 20 }} title={e.url} onClick={() => go(w.id, e.url)}><GpIcon name="doc-html" size={16} />{e.title}</a>)}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export function RuminatorWindow({ win: w }: { win: Win }) {
  const g = useGP();
  const bar = useSahara((s) => s.bar);
  const nodes = useFS((s) => s.nodes);
  const [addr, setAddr] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const pageRef = useRef<HTMLDivElement>(null);
  const url: string = w.props.url; const pending: string | null = w.props.pending;
  const local = fileId(url); const localNode = local ? nodes[local] : undefined;
  const enc = w.props.encoding ?? 'utf8';
  useEffect(() => { pages[w.id] = pageRef.current; return () => { delete pages[w.id]; }; });
  useEffect(() => setAddr(null), [url, pending]);
  useEffect(() => { const h = () => refresh(w.id); document.addEventListener('gp-ir-refresh', h); return () => document.removeEventListener('gp-ir-refresh', h); }, [w.id]);
  const pageTitle = !url ? '' : localNode ? gpName(localNode, true) : local ? 'Cannot find file' : isSite(url) ? title || 'submitfolder.org' : 'Cannot find server';
  useEffect(() => {
    const t = pending && !url ? 'Internet Ruminator' : `${pageTitle ? pageTitle + ' - ' : ''}Internet Ruminator`;
    if (w.title !== t) useWM.getState().update(w.id, { title: t });
    if (w.props.title !== pageTitle) useWM.getState().setProps(w.id, { title: pageTitle });
  }, [pageTitle, pending, url]);
  useLayoutEffect(() => {
    const el = pageRef.current; if (!el || enc === 'utf8') return;
    const dec = new TextDecoder(enc === 'latin1' ? 'windows-1252' : 'shift_jis');
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n: Node | null;
    while ((n = walker.nextNode())) { const t = n as Text; if (decoded.has(t)) continue; if (/[^\x00-\x7f]/.test(t.data)) { t.data = dec.decode(new TextEncoder().encode(t.data)); decoded.add(t); } }
  });
  const nav = (href: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    const full = href.startsWith('/') ? 'http://submitfolder.org' + href : href;
    if (e && e.shiftKey) { openRuminator(full, true); return; }
    go(w.id, full);
  };
  const onClickPage = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest('.gp-ir-error a[data-href]') as HTMLElement | null;
    if (a?.dataset.href) { e.preventDefault(); go(w.id, a.dataset.href); }
  };
  const onHover = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a[data-href]') as HTMLElement | null;
    const h = a?.dataset.href ?? null; const full = h ? (h.startsWith('/') ? 'http://submitfolder.org' + h : h) : null;
    if (full !== hover) setHover(full);
  };
  const histMenu = (list: string[], fn: (i: number) => void) => (e: React.MouseEvent) => {
    const r = rectOf(e.currentTarget);
    useUI.getState().set({ contextMenu: { x: r.x, y: r.y + r.h, items: list.map((u, i) => ({ label: shownUrl(u), action: () => fn(i + 1) })) } });
  };
  const full = !!w.props.full;
  const zoom = ZOOM[g.irTextSize] ?? 1;
  const segs = pending ? Math.ceil(w.props.progress * 12) : 0;
  return (
    <div className={`gp-ruminator ${full ? 'full' : ''}`}>
      {g.irShowStandard && !full && (
        <div className="gp-toolbar">
          <button className="gp-tbtn big" disabled={!w.props.back.length} onClick={() => back(w.id)}><GpIcon name="back" size={24} />Back</button>
          <button className="gp-tbtn drop" disabled={!w.props.back.length} onClick={histMenu([...w.props.back].reverse(), (n) => back(w.id, n))}>▾</button>
          <button className="gp-tbtn" disabled={!w.props.forward.length} onClick={() => forward(w.id)}><GpIcon name="forward" size={24} /></button>
          <button className="gp-tbtn drop" disabled={!w.props.forward.length} onClick={histMenu(w.props.forward, (n) => forward(w.id, n))}>▾</button>
          <button className="gp-tbtn" title="Stop" disabled={!pending} onClick={() => stop(w.id)}><GpIcon name="stop" size={24} /></button>
          <button className="gp-tbtn" title="Refresh" onClick={() => refresh(w.id)}><GpIcon name="refresh" size={24} /></button>
          <button className="gp-tbtn" title="Home" onClick={() => go(w.id, HOME)}><GpIcon name="home" size={24} /></button>
          <span className="gp-tsep" />
          <button className={`gp-tbtn big ${w.props.bar === 'search' ? 'on' : ''}`} onClick={() => useWM.getState().setProps(w.id, { bar: w.props.bar === 'search' ? null : 'search' })}><GpIcon name="search" size={24} />Search</button>
          <button className={`gp-tbtn big ${w.props.bar === 'favorites' ? 'on' : ''}`} onClick={() => useWM.getState().setProps(w.id, { bar: w.props.bar === 'favorites' ? null : 'favorites' })}><GpIcon name="favorites" size={24} />Favorites</button>
          <button className={`gp-tbtn ${w.props.bar === 'history' ? 'on' : ''}`} title="History" onClick={() => useWM.getState().setProps(w.id, { bar: w.props.bar === 'history' ? null : 'history' })}><GpIcon name="history" size={24} /></button>
          <span style={{ flex: 1 }} />
          <span className={`gp-throbber ${pending ? 'spin' : ''}`}><GpIcon name="logo" size={26} /></span>
        </div>
      )}
      {g.irShowAddress && !full && (
        <div className="gp-addressbar">
          <span className="gp-addr-label">A<u>d</u>dress</span>
          <div className="gp-addr-field"><GpIcon name={local ? 'doc-image' : 'doc-html'} size={16} />
            <input value={addr ?? shownUrl(pending ?? url)} spellCheck={false} onChange={(e) => setAddr(e.target.value)} onFocus={(e) => e.target.select()}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') { go(w.id, (e.target as HTMLInputElement).value); (e.target as HTMLInputElement).blur(); } if (e.key === 'Escape') setAddr(null); }} />
          </div>
          <button className="gp-go-btn" onClick={() => go(w.id, addr ?? url)}><span className="gp-go-arrow">➜</span> Go</button>
          {g.irShowLinks && <span className="gp-links">Links {bar.map((b) => <a key={b.id} className="gp-link-btn" onClick={() => go(w.id, b.url)}><GpIcon name="doc-html" size={14} />{b.title}</a>)}</span>}
        </div>
      )}
      {full && <div className="gp-ir-fullbar"><button className="gp-tbtn" disabled={!w.props.back.length} onClick={() => back(w.id)}><GpIcon name="back" size={16} /></button><button className="gp-tbtn" onClick={() => refresh(w.id)}><GpIcon name="refresh" size={16} /></button><span style={{ flex: 1 }} /><button className="gp-tbtn" onClick={() => useWM.getState().setProps(w.id, { full: false })}>Restore</button></div>}
      <div className="gp-ir-main">
        {w.props.bar && !full && <ExplorerBar w={w} />}
        <div className="gp-ir-page gp-scroll" tabIndex={-1} onMouseOver={onHover} onMouseLeave={() => setHover(null)} onClick={onClickPage}>
          <div ref={pageRef} key={url + enc} className="gp-ir-inner" style={{ zoom } as React.CSSProperties}>
            {!url ? null : local ? (localNode ? <LocalFile n={localNode} /> : <GpErrorPage url={url} />) : isSite(url) ? <SitePage url={new URL(url)} nav={nav} setTitle={setTitle} /> : <GpErrorPage url={url} />}
          </div>
          {w.props.find && <FindBar w={w} />}
        </div>
      </div>
      {g.irShowStatus && !full && (
        <div className="gp-statusbar">
          <div className="gp-ellip">{pending ? `Opening page ${shownUrl(pending)}...` : hover ? hover : url ? 'Done' : ''}</div>
          <div style={{ width: 110 }}>{pending && <span className="gp-progress-segs">{Array.from({ length: 12 }, (_, i) => <i key={i} className={i < segs ? 'on' : ''} />)}</span>}</div>
          <div style={{ width: 130, display: 'flex', alignItems: 'center', gap: 4 }}>{local ? <><GpIcon name="mycomputer" size={14} />My Computer</> : <><GpIcon name="network" size={14} />Internet</>}</div>
          <div className="gp-grip" />
        </div>
      )}
    </div>
  );
}

function FindBar({ w }: { w: Win }) {
  const [q, setQ] = useState('');
  const find = (back = false) => {
    const page = pages[w.id]; if (!page || !q) return;
    const ok = (window as any).find?.(q, false, back, true, false, false, false);
    if (!ok) void gpInfo('Find', `Finished searching the document.`, 'info');
    void page;
  };
  return (
    <div className="gp-ir-find" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') find(e.shiftKey); if (e.key === 'Escape') useWM.getState().setProps(w.id, { find: false }); }}>
      <span>Fi<u>n</u>d what:</span><input className="gp-field" autoFocus value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="gp-btn small" disabled={!q} onClick={() => find(false)}>Find Next</button>
      <button className="gp-btn small" onClick={() => useWM.getState().setProps(w.id, { find: false })}>Cancel</button>
    </div>
  );
}

function viewSource(w: Win) {
  const el = pages[w.id];
  const html = el ? el.innerHTML.replace(/></g, '>\n<') : '';
  const name = w.props.title ? `${w.props.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 30)}[1]` : 'source[1]';
  import('../scratchpad/scratchpadApp').then((m) => m.openScratchpadText(name, `<html>\n<head><title>${w.props.title}</title></head>\n<body>\n${html}\n</body>\n</html>\n`));
}
function openLocal(w: Win) {
  import('../../dialogs/fileDialog').then((m) => m.fileDialog({ mode: 'open', title: 'Open', types: [['All Files (*.*)', '*'], ['HTML Documents', 'html']], onDone: (id) => go(w.id, fileUrl(id)) }));
}

function menus(w: Win): MenuDef[] {
  const toggle = (k: 'irShowStandard' | 'irShowAddress' | 'irShowLinks' | 'irShowStatus') => () => useGP.getState().set(k, !useGP.getState()[k]);
  const sel = () => !!document.getSelection()?.toString();
  return [
    { id: 'file', title: '&File', items: () => [
      { label: '&New', submenu: () => [{ label: '&Window', shortcut: 'Ctrl+N', action: () => openRuminator(w.props.url || HOME, true) }] },
      { label: '&Open...', shortcut: 'Ctrl+O', action: () => openLocal(w) },
      { separator: true },
      { label: 'Propert&ies', action: () => void gpInfo('Properties', `${w.props.title || 'Untitled'}\n\nProtocol: ${fileId(w.props.url) ? 'File Protocol' : 'HyperText Transfer Protocol'}\nType: HTML Document\nZone: ${fileId(w.props.url) ? 'My Computer' : 'Internet'}\nAddress (URL): ${shownUrl(w.props.url)}`) },
      { label: '&Close', action: () => void gpClose(w.id) },
    ] },
    { id: 'edit', title: '&Edit', items: () => [
      { label: 'Cu&t', shortcut: 'Ctrl+X', action: () => document.execCommand('cut'), enabled: () => false },
      { label: '&Copy', shortcut: 'Ctrl+C', action: () => document.execCommand('copy'), enabled: sel },
      { label: '&Paste', shortcut: 'Ctrl+V', action: () => {}, enabled: () => false },
      { separator: true },
      { label: 'Select &All', shortcut: 'Ctrl+A', action: () => { const el = pages[w.id]; if (el) { const r = document.createRange(); r.selectNodeContents(el); const s = document.getSelection(); s?.removeAllRanges(); s?.addRange(r); } } },
      { separator: true },
      { label: '&Find (on This Page)...', shortcut: 'Ctrl+F', action: () => useWM.getState().setProps(w.id, { find: true }) },
    ] },
    { id: 'view', title: '&View', items: () => {
      const g = useGP.getState();
      return [
        { label: '&Toolbars', submenu: () => [
          { label: '&Standard Buttons', checked: () => useGP.getState().irShowStandard, action: toggle('irShowStandard') },
          { label: '&Address Bar', checked: () => useGP.getState().irShowAddress, action: toggle('irShowAddress') },
          { label: '&Links', checked: () => useGP.getState().irShowLinks, action: toggle('irShowLinks') },
        ] },
        { label: 'Status Ba&r', checked: () => useGP.getState().irShowStatus, action: toggle('irShowStatus') },
        { label: '&Explorer Bar', submenu: () => (['search', 'favorites', 'history'] as const).map((b) => ({ label: { search: '&Search', favorites: '&Favorites', history: '&History' }[b], shortcut: { search: 'Ctrl+E', favorites: 'Ctrl+I', history: 'Ctrl+H' }[b], checked: () => w.props.bar === b, action: () => useWM.getState().setProps(w.id, { bar: w.props.bar === b ? null : b }) })) },
        { separator: true },
        { label: '&Go To', submenu: () => [
          { label: '&Back', shortcut: 'Alt+Left', action: () => back(w.id), enabled: () => w.props.back.length > 0 },
          { label: '&Forward', shortcut: 'Alt+Right', action: () => forward(w.id), enabled: () => w.props.forward.length > 0 },
          { separator: true },
          { label: '&Home Page', shortcut: 'Alt+Home', action: () => go(w.id, HOME) },
        ] },
        { label: '&Stop', shortcut: 'Esc', action: () => stop(w.id), enabled: () => !!w.props.pending },
        { label: '&Refresh', shortcut: 'F5', action: () => refresh(w.id) },
        { separator: true },
        { label: 'Te&xt Size', submenu: () => TEXT_SIZES.map((t, i) => ({ label: t, checked: () => (useGP.getState().irTextSize === i ? 'diamond' : false) as any, action: () => g.set('irTextSize', i) })) },
        { label: 'Enco&ding', submenu: () => ENCODINGS.map(([k, l]) => ({ label: l, checked: () => ((w.props.encoding ?? 'utf8') === k ? 'diamond' : false) as any, action: () => useWM.getState().setProps(w.id, { encoding: k }) })) },
        { separator: true },
        { label: 'S&ource', action: () => viewSource(w), enabled: () => !!w.props.url },
        { label: 'F&ull Screen', shortcut: 'F11', checked: () => !!w.props.full, action: () => useWM.getState().setProps(w.id, { full: !w.props.full }) },
      ];
    } },
    { id: 'favorites', title: 'F&avorites', items: () => [
      { label: '&Add to Favorites...', action: () => addFavoriteDialog(w.props.url || HOME, w.props.title) },
      { label: '&Organize Favorites...', action: organizeFavorites },
      { separator: true },
      ...favoritesItems((u) => go(w.id, u)),
    ] },
    { id: 'tools', title: '&Tools', items: () => [
      { label: 'Internet &Options...', action: () => import('../cmdpanel/pages').then((m) => m.openInternetOptions()) },
    ] },
    { id: 'help', title: '&Help', items: () => [
      { label: '&Contents and Index', action: () => import('../help/gpHelp').then((m) => m.openGpHelp('ruminator')) },
      { separator: true },
      { label: '&About Internet Ruminator', action: () => import('../help/gpHelp').then((m) => m.openAboutGP('Internet Ruminator')) },
    ] },
  ];
}

registerGpWindow('gp-ruminator', { component: RuminatorWindow, chrome: 'main', icon: () => 'ruminator', menus });
registerGpProgram({
  id: 'ruminator', name: 'Internet Ruminator', icon: 'ruminator',
  launch: () => openRuminator(HOME, true),
  open: (n) => openRuminator(fileUrl(n.id), true),
});
export { toScreen };
