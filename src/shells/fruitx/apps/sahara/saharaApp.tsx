import { useState } from 'react';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useSettings } from '../../../../core/settings';
import { registerApp } from '../lifecycle';
import { registerMenus, appMenu, windowMenu, helpMenu } from '../../../../menus/registry';
import { registerWindowType } from '../../windows/registry';
import type { MenuItem } from '../../../../menus/types';
import { SaharaWindow, newTabState, go, back, forward, reload, stop, newTab, closeTab, switchTab, activeTab, type Tab } from './SaharaWindow';
import { useSahara, HOME, pruneHistory, normalizeUrl } from '../../../../sites/submitfolder/browserStore';
import { openPane } from '../sysprefs/sysprefsApp';
import { openAboutApp } from '../about/aboutApp';
import { ask } from '../../system/alerts';
import { workArea } from '../../windows/zoom';
import { formatSize } from '../../../../core/format';
import { quitApp } from '../../system/actions';

export function newWindow(url = HOME) {
  pruneHistory();
  const t = newTabState(url);
  const id = useWM.getState().open({ type: 'sahara', app: 'sahara', title: 'Loading…', w: 900, h: 620, minW: 420, minH: 260, props: { tabs: [t], active: 0, zoom: 1, encoding: 'utf8', find: false }, remember: 'sahara' });
  window.setTimeout(() => go(id, url, { push: false, tabId: t.id }), 0);
  return id;
}
function front(): Win | null {
  let best: Win | null = null;
  for (const w of useWM.getState().wins) if (w.type === 'sahara' && !w.minimized && (!best || w.z > best.z)) best = w;
  return best;
}

/** Links from other apps (Help, About) follow the "Open links from applications" preference. */
export function openLinkFromApp(url: string) {
  const s = useSettings.getState();
  const launch = () => {
    const w = front();
    if (w && (s.saharaLinksFromApps === 'tab' || s.saharaTabsInsteadOfWindows)) { newTab(w.id, url); useWM.getState().focus(w.id); }
    else newWindow(url);
  };
  import('../../system/actions').then((m) => m.launchApp('sahara', launch));
}

export function addBookmarkSheet(winId: string) {
  const w = useWM.getState().wins.find((x) => x.id === winId); if (!w) return;
  const t = activeTab(w);
  useUI.getState().sheet(winId, { render: (close) => <AddBookmark close={close} title={t.title} url={t.url || HOME} /> });
}
function AddBookmark({ close, title, url }: { close: () => void; title: string; url: string }) {
  const [name, setName] = useState(title); const [where, setWhere] = useState<'bar' | 'menu'>('bar');
  const add = () => { useSahara.getState().addBookmark(where, name.trim() || url, url); close(); };
  return (
    <div style={{ width: 380 }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') add(); if (e.key === 'Escape') close(); }}>
      <div style={{ fontWeight: 'bold', marginBottom: 10 }}>Type a name for the bookmark, and choose where to keep it.</div>
      <input className="field" autoFocus style={{ width: '100%' }} value={name} onChange={(e) => setName(e.target.value)} />
      <div className="row" style={{ marginTop: 8 }}>
        <span className="popup"><span>{where === 'bar' ? 'Bookmarks Bar' : 'Bookmarks Menu'}</span>
          <select value={where} onChange={(e) => setWhere(e.target.value as any)}><option value="bar">Bookmarks Bar</option><option value="menu">Bookmarks Menu</option></select></span>
      </div>
      <div className="btn-row" style={{ marginTop: 12 }}><button className="btn" onClick={close}>Cancel</button><button className="btn default" onClick={add}>Add</button></div>
    </div>
  );
}
export function renameBookmarkSheet(winId: string, id: string, title: string) {
  useUI.getState().sheet(winId, { render: (close) => <Rename close={close} id={id} title={title} /> });
}
function Rename({ close, id, title }: { close: () => void; id: string; title: string }) {
  const [v, setV] = useState(title);
  const ok = () => { useSahara.getState().renameBookmark(id, v.trim() || title); close(); };
  return (
    <div style={{ width: 340 }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); if (e.key === 'Escape') close(); }}>
      <div style={{ marginBottom: 8 }}>Name:</div><input className="field" autoFocus style={{ width: '100%' }} value={v} onChange={(e) => setV(e.target.value)} />
      <div className="btn-row" style={{ marginTop: 12 }}><button className="btn" onClick={close}>Cancel</button><button className="btn default" onClick={ok}>OK</button></div>
    </div>
  );
}

export async function clearHistory() {
  const c = await ask({ app: 'sahara', icon: 'sahara', message: 'Are you sure you want to clear history?', info: 'This removes every page from Sahara’s History menu and the History list.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Clear', kind: 'default' }] });
  if (c === 'Clear') useSahara.getState().set({ history: [] });
}
async function togglePrivate() {
  const st = useSahara.getState();
  if (st.privateMode) { st.set({ privateMode: false }); return; }
  const c = await ask({ app: 'sahara', icon: 'sahara', message: 'Are you sure you want to turn on private browsing?', info: 'When private browsing is turned on, webpages are not added to the history, and the address bar shows PRIVATE. You can still use the Back and Forward buttons to return to webpages you have opened.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'OK', kind: 'default' }] });
  if (c === 'OK') st.set({ privateMode: true });
}
async function emptyCache() {
  const c = await ask({ app: 'sahara', icon: 'sahara', message: 'Are you sure you want to empty the cache?', info: `Sahara saves the contents of webpages you open in a cache, so it’s faster to visit them again. The cache is using ${formatSize(useSahara.getState().cacheBytes)}.`, buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Empty', kind: 'default' }] });
  if (c === 'Empty') useSahara.getState().set({ cacheBytes: 0 });
}
function resetSahara() {
  const w = front();
  const run = (o: { history: boolean; cache: boolean; data: boolean; windows: boolean }) => {
    const st = useSahara.getState();
    if (o.history) st.set({ history: [] });
    if (o.cache) st.set({ cacheBytes: 0 });
    if (o.data) st.set({ siteData: {} });
    if (o.windows) useWM.getState().wins.filter((x) => x.type === 'sahara').forEach((x) => useWM.getState().destroy(x.id));
  };
  if (!w) { void ask({ app: 'sahara', icon: 'sahara', message: 'Are you sure you want to reset Sahara?', info: 'History, the cache and website data will be removed.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Reset', kind: 'default' }] }).then((c) => { if (c === 'Reset') run({ history: true, cache: true, data: true, windows: false }); }); return; }
  useUI.getState().sheet(w.id, { render: (close) => <ResetSheet close={close} run={run} /> });
}
function ResetSheet({ close, run }: { close: () => void; run: (o: { history: boolean; cache: boolean; data: boolean; windows: boolean }) => void }) {
  const [o, setO] = useState({ history: true, cache: true, data: true, windows: false });
  const cb = (k: keyof typeof o, l: string) => <label className="check"><input type="checkbox" checked={o[k]} onChange={(e) => setO({ ...o, [k]: e.target.checked })} />{l}</label>;
  return (
    <div style={{ width: 400 }}>
      <div style={{ fontWeight: 'bold', marginBottom: 6 }}>Are you sure you want to reset Sahara?</div>
      <div className="small-text" style={{ marginBottom: 10 }}>Select the items you want to reset, and then click Reset. You can’t undo this operation.</div>
      <div className="col">{cb('history', 'Clear history')}{cb('cache', 'Empty the cache')}{cb('data', 'Remove all website data')}{cb('windows', 'Close all Sahara windows')}</div>
      <div className="btn-row" style={{ marginTop: 12 }}><button className="btn" onClick={close}>Cancel</button><button className="btn default" onClick={() => { close(); run(o); }}>Reset</button></div>
    </div>
  );
}

function withFront(fn: (w: Win) => void) { const w = front(); if (w) fn(w); }
function textField(): HTMLInputElement | null { const a = document.activeElement as HTMLInputElement | null; return a && a.tagName === 'INPUT' ? a : null; }

function saharaMenus() {
  const w = front();
  const tab: Tab | null = w ? activeTab(w) : null;
  const s = useSettings.getState();
  const hist = useSahara.getState().history;
  return [
    appMenu({
      app: 'sahara', about: () => openAboutApp('sahara'), prefs: () => openPane('sahara'), quit: () => void quitApp('sahara'),
      extra: [
        { label: 'Private Browsing', checked: () => useSahara.getState().privateMode, action: () => void togglePrivate() },
        { label: 'Reset Sahara…', action: resetSahara },
        { label: 'Empty Cache…', shortcut: '⌥⌘E', action: () => void emptyCache() },
      ],
    }),
    {
      id: 'file', title: 'File', items: (): MenuItem[] => [
        { label: 'New Window', shortcut: '⌘N', action: () => newWindow() },
        { label: 'New Tab', shortcut: '⌘T', action: () => (front() ? newTab(front()!.id) : newWindow()) },
        { label: 'Open Location…', shortcut: '⌘L', action: () => { let ww = front(); if (!ww) { newWindow(); return; } useWM.getState().focus(ww.id); window.setTimeout(() => (document.querySelector(`[data-win-id="${ww!.id}"] .address input`) as HTMLInputElement | null)?.select(), 20); } },
        { separator: true },
        { label: 'Close Window', shortcut: '⇧⌘W', action: () => withFront((x) => import('../../windows/close').then((m) => m.requestClose(x.id))), enabled: () => !!front() },
        { label: 'Close Tab', shortcut: '⌘W', action: () => withFront((x) => closeTab(x.id)), enabled: () => !!front() },
      ],
    },
    {
      id: 'edit', title: 'Edit', items: (): MenuItem[] => [
        { label: 'Undo', shortcut: '⌘Z', action: () => document.execCommand('undo'), enabled: () => !!textField() },
        { label: 'Redo', shortcut: '⇧⌘Z', action: () => document.execCommand('redo'), enabled: () => !!textField() },
        { separator: true },
        { label: 'Cut', shortcut: '⌘X', action: () => document.execCommand('cut'), enabled: () => { const f = textField(); return !!f && f.selectionStart !== f.selectionEnd; } },
        { label: 'Copy', shortcut: '⌘C', action: () => document.execCommand('copy'), enabled: () => { const f = textField(); return f ? f.selectionStart !== f.selectionEnd : !!window.getSelection()?.toString(); } },
        { label: 'Paste', shortcut: '⌘V', action: () => { const c = (window as any).__fxClip; void c; import('../../../../core/clipboard').then((m) => { const clip = m.useClipboard.getState().clip; if (clip?.type === 'text') document.execCommand('insertText', false, clip.text); }); }, enabled: () => !!textField() },
        { label: 'Delete', action: () => document.execCommand('delete'), enabled: () => { const f = textField(); return !!f && f.selectionStart !== f.selectionEnd; } },
        { label: 'Select All', shortcut: '⌘A', action: () => { const f = textField(); if (f) f.select(); else withFront((x) => { const el = document.querySelector(`[data-win-id="${x.id}"] .sahara-page-inner`); if (el) { const r = document.createRange(); r.selectNodeContents(el); const sel = window.getSelection()!; sel.removeAllRanges(); sel.addRange(r); } }); } },
        { separator: true },
        { label: 'Find', submenu: () => [{ label: 'Find…', shortcut: '⌘F', action: () => withFront((x) => useWM.getState().setProps(x.id, { find: true })), enabled: () => !!front() }] },
      ],
    },
    {
      id: 'view', title: 'View', items: (): MenuItem[] => [
        { label: s.saharaShowBookmarksBar ? 'Hide Bookmarks Bar' : 'Show Bookmarks Bar', shortcut: '⇧⌘B', action: () => s.set('saharaShowBookmarksBar', !s.saharaShowBookmarksBar) },
        { label: s.saharaShowStatusBar ? 'Hide Status Bar' : 'Show Status Bar', shortcut: '⌘/', action: () => s.set('saharaShowStatusBar', !s.saharaShowStatusBar) },
        { label: s.saharaShowTabBar ? 'Hide Tab Bar' : 'Show Tab Bar', shortcut: '⇧⌘T', action: () => s.set('saharaShowTabBar', !s.saharaShowTabBar), enabled: () => !w || w.props.tabs.length <= 1 },
        { separator: true },
        { label: 'Stop', shortcut: '⌘.', action: () => withFront((x) => stop(x.id)), enabled: () => !!tab?.pending },
        { label: 'Reload Page', shortcut: '⌘R', action: () => withFront((x) => reload(x.id)), enabled: () => !!tab?.url && !tab.pending },
        { separator: true },
        { label: 'Actual Size', shortcut: '⌘0', action: () => withFront((x) => useWM.getState().setProps(x.id, { zoom: 1 })), enabled: () => !!w && w.props.zoom !== 1 },
        { label: 'Zoom In', shortcut: '⌘+', action: () => withFront((x) => useWM.getState().setProps(x.id, { zoom: Math.min(3, +(x.props.zoom * 1.2).toFixed(2)) })), enabled: () => !!w && w.props.zoom < 3 },
        { label: 'Zoom Out', shortcut: '⌘−', action: () => withFront((x) => useWM.getState().setProps(x.id, { zoom: Math.max(0.5, +(x.props.zoom / 1.2).toFixed(2)) })), enabled: () => !!w && w.props.zoom > 0.5 },
        { separator: true },
        {
          label: 'Text Encoding', enabled: () => !!w, submenu: () => ([['utf8', 'Default (Unicode UTF-8)'], ['latin1', 'Western (ISO Latin 1)'], ['sjis', 'Japanese (Shift JIS)']] as const).map(([k, l]) => ({ label: l, checked: () => (front()?.props.encoding ?? 'utf8') === k, action: () => withFront((x) => useWM.getState().setProps(x.id, { encoding: k })) })),
        },
      ],
    },
    {
      id: 'history', title: 'History', items: (): MenuItem[] => [
        { label: 'Back', shortcut: '⌘[', action: () => withFront((x) => back(x.id)), enabled: () => !!tab?.back.length },
        { label: 'Forward', shortcut: '⌘]', action: () => withFront((x) => forward(x.id)), enabled: () => !!tab?.forward.length },
        { label: 'Home', shortcut: '⇧⌘H', action: () => (front() ? go(front()!.id, HOME) : newWindow()) },
        { separator: true },
        ...(hist.length ? hist.slice(0, 12).map((h) => ({ label: h.title.length > 50 ? h.title.slice(0, 48) + '…' : h.title, action: () => (front() ? go(front()!.id, h.url) : newWindow(h.url)) } as MenuItem)) : [{ label: 'No History', info: true } as MenuItem]),
        { separator: true },
        { label: 'Show All History', shortcut: '⌥⌘2', action: () => (front() ? go(front()!.id, 'sahara://history') : newWindow('sahara://history')) },
        { label: 'Clear History…', action: () => void clearHistory(), enabled: () => useSahara.getState().history.length > 0 },
      ],
    },
    {
      id: 'bookmarks', title: 'Bookmarks', items: (): MenuItem[] => {
        const st = useSahara.getState();
        return [
          { label: 'Show All Bookmarks', shortcut: '⌥⌘B', action: () => (front() ? go(front()!.id, 'sahara://bookmarks') : newWindow('sahara://bookmarks')) },
          { label: 'Add Bookmark…', shortcut: '⌘D', action: () => withFront((x) => addBookmarkSheet(x.id)), enabled: () => !!tab?.url && !tab.url.startsWith('sahara:') },
          { separator: true },
          { label: 'Bookmarks Bar', submenu: () => (useSahara.getState().bar.length ? useSahara.getState().bar.map((b) => ({ label: b.title, action: () => (front() ? go(front()!.id, b.url) : newWindow(b.url)) } as MenuItem)) : [{ label: 'Empty', info: true } as MenuItem]) },
          ...(st.menu.length ? [{ separator: true } as MenuItem, ...st.menu.map((b) => ({ label: b.title, action: () => (front() ? go(front()!.id, b.url) : newWindow(b.url)) } as MenuItem))] : []),
        ];
      },
    },
    windowMenu('sahara', [
      { separator: true },
      { label: 'Select Previous Tab', shortcut: '⇧⌘[', action: () => withFront((x) => switchTab(x.id, -1)), enabled: () => !!w && w.props.tabs.length > 1 },
      { label: 'Select Next Tab', shortcut: '⇧⌘]', action: () => withFront((x) => switchTab(x.id, 1)), enabled: () => !!w && w.props.tabs.length > 1 },
    ]),
    helpMenu('sahara'),
  ];
}

registerApp({ id: 'sahara', launch: () => newWindow(), reopen: () => newWindow() });
registerMenus('sahara', saharaMenus);
registerWindowType('sahara', {
  component: SaharaWindow, chrome: 'unified',
  toolbarPill: () => { const s = useSettings.getState(); s.set('saharaShowBookmarksBar', !s.saharaShowBookmarksBar); },
  bestFit: (w) => { const a = workArea(); return { x: w.x, y: a.y, w: Math.min(a.w, 1000), h: a.h }; },
});
export { normalizeUrl };
