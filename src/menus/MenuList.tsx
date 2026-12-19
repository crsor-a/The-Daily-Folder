import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { MenuItem } from './types';
import { isEnabled, flatten } from './shortcuts';
import { useUI } from '../ui/ui';
import { activeMenuDefs } from './registry';
import { useWM } from '../wm/wm';

export interface MenuListProps {
  items: MenuItem[];
  x: number; y: number;
  onClose: (reason: 'action' | 'escape' | 'outside') => void;
  level?: number;
  variant?: 'drop' | 'context';
  onNavigateBar?: (dir: -1 | 1) => void;
  minWidth?: number;
  keyboard?: boolean;
  /** When set, item with this label shows the Help arrow */
  arrowAt?: string[] | null;
  alignRight?: boolean;
  flipFrom?: number; // x of the parent menu's left edge (for flipping submenus)
  maxY?: number;
}

function visibleItems(items: MenuItem[], option: boolean) {
  return items.filter((i) => !i.hidden && (!i.optionOnly || option)).map((i) => (option && i.alternate ? i.alternate : i));
}
function selectable(it: MenuItem) { return !it.separator && !it.header && !it.info && !it.custom && !it.swatches && isEnabled(it); }

export function MenuList(props: MenuListProps) {
  const { onClose, level = 0, variant = 'drop' } = props;
  const option = useUI((s) => s.optionKey);
  const items = visibleItems(props.items, option);
  const [hover, setHover] = useState<number>(-1);
  const [sub, setSub] = useState<{ index: number; x: number; y: number; flip: number } | null>(null);
  const [blink, setBlink] = useState<number>(-1);
  const [pos, setPos] = useState({ x: props.x, y: props.y });
  const ref = useRef<HTMLDivElement>(null);
  const subTimer = useRef<number | null>(null);
  const kbd = useRef(!!props.keyboard);
  const typed = useRef({ s: '', t: 0 });

  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const scale = el.offsetWidth ? r.width / el.offsetWidth : 1;
    const sw = (document.getElementById('fx-screen')?.clientWidth ?? window.innerWidth);
    const sh = (document.getElementById('fx-screen')?.clientHeight ?? window.innerHeight);
    const w = r.width / scale, h = r.height / scale;
    let x = props.x, y = props.y;
    if (props.alignRight) x = props.x - w;
    if (x + w > sw - 2) x = level > 0 && props.flipFrom != null ? props.flipFrom - w + 3 : sw - w - 2;
    if (x < 0) x = 0;
    if (y + h > sh - 4) y = Math.max(22, sh - h - 4);
    setPos({ x, y });
  }, [props.x, props.y, items.length]);

  const openSub = (i: number, immediate = false) => {
    if (subTimer.current) window.clearTimeout(subTimer.current);
    const go = () => {
      const el = ref.current?.querySelector(`[data-idx="${i}"]`) as HTMLElement | null;
      if (!el || !ref.current) return;
      const root = ref.current;
      setSub({ index: i, x: pos.x + root.offsetWidth - 3, y: pos.y + el.offsetTop - 4, flip: pos.x });
    };
    if (immediate) go(); else subTimer.current = window.setTimeout(go, 160);
  };

  const activate = (i: number) => {
    const it = items[i];
    if (!it || !selectable(it)) return;
    if (it.submenu) { openSub(i, true); return; }
    setBlink(i);
    window.setTimeout(() => { onClose('action'); window.setTimeout(() => it.action?.(), 0); }, 110);
  };

  useEffect(() => {
    if (level > 0 && !props.keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      if (sub) return; // the submenu has the keyboard
      const target = e.target as HTMLElement;
      if (target && target.closest?.('.menu-help-search') && !['ArrowDown', 'ArrowUp', 'Escape', 'Enter'].includes(e.key)) return;
      const sel = items.map((it, i) => (selectable(it) ? i : -1)).filter((i) => i >= 0);
      if (e.key === 'ArrowDown') { e.preventDefault(); kbd.current = true; const n = sel.find((i) => i > hover) ?? sel[0]; setHover(n ?? -1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); kbd.current = true; const n = [...sel].reverse().find((i) => i < hover) ?? sel[sel.length - 1]; setHover(n ?? -1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); const it = items[hover]; if (it?.submenu && selectable(it)) openSub(hover, true); else props.onNavigateBar?.(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (level > 0) onClose('escape'); else props.onNavigateBar?.(-1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (hover >= 0) activate(hover); else onClose('escape'); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose('escape'); }
      else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
        // access keys ("&File") activate their item directly, like the era's menus
        const ak = items.findIndex((it) => selectable(it) && accessKey(it.label) === e.key.toLowerCase());
        if (ak >= 0) { e.preventDefault(); activate(ak); return; }
        const now = Date.now(); typed.current.s = (now - typed.current.t > 800 ? '' : typed.current.s) + e.key.toLowerCase(); typed.current.t = now;
        const n = sel.find((i) => stripAccess(items[i].label ?? '').toLowerCase().startsWith(typed.current.s));
        if (n != null) setHover(n);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [items, hover, sub, level, props.keyboard]);

  useEffect(() => () => { if (subTimer.current) window.clearTimeout(subTimer.current); }, []);

  const style: CSSProperties = { left: pos.x, top: pos.y, minWidth: props.minWidth };
  const hasChecks = items.some((i) => i.checked || i.icon);
  return (
    <>
      <div ref={ref} className={`menu ${variant} ${level > 0 ? 'submenu' : ''}`} style={style}
        onMouseDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}
        onMouseLeave={() => { if (!sub) setHover(-1); }}>
        {items.map((it, i) => {
          if (it.separator) return <div key={i} className="menu-sep" />;
          if (it.custom === 'help-search') return <HelpSearch key={i} onClose={() => onClose('action')} />;
          if (it.header) return <div key={i} className="menu-header">{it.label}</div>;
          if (it.swatches) return <Swatches key={i} item={it} onDone={() => onClose('action')} />;
          const enabled = isEnabled(it);
          const checked = it.checked?.();
          const active = (hover === i || sub?.index === i) && enabled && !it.info;
          const arrow = props.arrowAt && props.arrowAt[props.arrowAt.length - 1] === it.label && props.arrowAt.length === level + 1;
          return (
            <div key={i} data-idx={i}
              className={`menu-item ${enabled && !it.info ? '' : 'disabled'} ${active ? 'hover' : ''} ${blink === i ? 'blink' : ''} ${it.info ? 'info' : ''}`}
              style={it.indent ? { paddingLeft: 20 + it.indent * 14 } : undefined}
              onMouseEnter={() => {
                kbd.current = false; setHover(i);
                if (it.submenu && enabled) openSub(i); else { if (subTimer.current) window.clearTimeout(subTimer.current); subTimer.current = window.setTimeout(() => setSub(null), 120); }
              }}
              onMouseUp={(e) => { e.stopPropagation(); if (enabled && !it.info) activate(i); }}>
              <span className="menu-check">{checked === true ? '✓' : checked === 'diamond' ? '◆' : checked === 'dash' ? '–' : ''}</span>
              {it.icon && <span className="menu-icon">{it.icon}</span>}
              <span className="menu-label" style={hasChecks ? undefined : undefined}>{renderAccess(it.label ?? '')}</span>
              {it.shortcut && <span className="menu-shortcut">{prettyShortcut(it.shortcut)}</span>}
              {it.submenu && <span className="menu-arrow">▶</span>}
              {arrow && <span className="help-arrow" />}
            </div>
          );
        })}
      </div>
      {sub && items[sub.index]?.submenu && (
        <MenuList items={(() => { const s = items[sub.index].submenu!; return typeof s === 'function' ? s() : s; })()}
          x={sub.x} y={sub.y} level={level + 1} variant={variant} flipFrom={sub.flip} keyboard={kbd.current} arrowAt={props.arrowAt}
          onClose={(r) => { if (r === 'escape') { setSub(null); } else onClose(r); }} />
      )}
    </>
  );
}

export function prettyShortcut(s: string) {
  // ⌘ glyph order on screen: ⌃⌥⇧⌘ then key
  const mods = ['⌃', '⌥', '⇧', '⌘'].filter((m) => s.includes(m)).join('');
  let key = s.replace(/[⌃⌥⇧⌘]/g, '');
  if (key.length === 1) key = key.toUpperCase();
  return mods + key;
}

function Swatches({ item, onDone }: { item: MenuItem; onDone: () => void }) {
  const [hover, setHover] = useState<number>(-1);
  return (
    <div className="menu-swatches" onMouseLeave={() => setHover(-1)}>
      <div className="menu-swatches-label">{item.label}</div>
      <div className="menu-swatches-row">
        {item.swatches!.map((s, i) => (
          <span key={i} className={`swatch ${s.checked ? 'checked' : ''} ${i === 0 ? 'none' : ''}`} style={{ background: s.color || undefined }}
            onMouseEnter={() => setHover(i)} onMouseUp={(e) => { e.stopPropagation(); onDone(); window.setTimeout(s.action, 0); }}>
            {i === 0 ? '×' : ''}
          </span>
        ))}
      </div>
      <div className="menu-swatches-name">{hover >= 0 ? `“${item.swatches![hover].label}”` : '\u00a0'}</div>
    </div>
  );
}

function HelpSearch({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const app = useWM((s) => s.active);
  useEffect(() => { const t = window.setTimeout(() => input.current?.focus(), 30); return () => window.clearTimeout(t); }, []);
  const defs = activeMenuDefs().filter((d) => d.id !== 'help');
  const results = q.trim().length < 1 ? [] : defs.flatMap((d) => flatten(d.items()).filter(({ item }) => (item.label ?? '').toLowerCase().includes(q.toLowerCase()) && item.action).map((r) => ({ ...r, def: d }))).slice(0, 12);
  const topics = q.trim() ? HELP_TOPICS[app as string]?.filter((t) => t.toLowerCase().includes(q.toLowerCase())).slice(0, 4) ?? [] : [];
  useEffect(() => {
    const r = results[sel];
    useUI.getState().set({ helpTarget: r ? { menuId: r.def.id, path: r.path } : null });
  }, [sel, q]);
  useEffect(() => () => useUI.getState().set({ helpTarget: null }), []);
  const run = (i: number) => { const r = results[i]; if (!r || !isEnabled(r.item)) return; onClose(); window.setTimeout(() => r.item.action?.(), 0); };
  return (
    <div className="menu-help-search" onMouseUp={(e) => e.stopPropagation()}>
      <div className="row" style={{ padding: '2px 12px 4px' }}>
        <span style={{ fontSize: 14 }}>Search</span>
        <div className="search" style={{ flex: 1, width: 160 }}>
          <svg className="mag" viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="#000" strokeWidth="1.8" /><path d="M10 10 L14 14" stroke="#000" strokeWidth="2" /></svg>
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(-1); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); setSel((s) => Math.min(results.length - 1, s + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); setSel((s) => Math.max(-1, s - 1)); }
              if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); run(sel >= 0 ? sel : 0); }
            }} />
        </div>
      </div>
      {q.trim() && (
        <div className="help-results">
          <div className="menu-header">Menu Items</div>
          {results.length === 0 && <div className="menu-item info"><span className="menu-check" /><span className="menu-label">No menu items match</span></div>}
          {results.map((r, i) => (
            <div key={i} className={`menu-item ${isEnabled(r.item) ? '' : 'disabled'} ${sel === i ? 'hover' : ''}`}
              onMouseEnter={() => setSel(i)} onMouseUp={() => run(i)}>
              <span className="menu-check" /><span className="menu-label">{r.path.join(' ▸ ')}</span>
            </div>
          ))}
          {topics.length > 0 && <><div className="menu-header">Help Topics</div>{topics.map((t) => (
            <div key={t} className="menu-item" onMouseUp={() => { onClose(); window.setTimeout(() => import('../shells/fruitx/apps/help/help').then((m) => m.openHelp(app as any, t)), 0); }}>
              <span className="menu-check" /><span className="menu-label">{t}</span>
            </div>
          ))}</>}
        </div>
      )}
    </div>
  );
}

export const HELP_TOPICS: Record<string, string[]> = {
  seeker: ['Getting around with Seeker', 'Moving and copying files', 'Using Quick Look', 'Renaming items', 'The Trash', 'Labels and comments'],
  intext: ['Writing a document', 'Plain text and rich text', 'Saving documents', 'Finding and replacing text', 'Checking spelling'],
  sahara: ['Visiting submitfolder.org', 'Using tabs', 'Bookmarks', 'Private Browsing'],
  sysprefs: ['Changing your picture or name', 'Choosing a wallpaper', 'Startup Disk', 'Your stats and history'],
};

/** "&File" → File with an underlined F (shown when the shell asks for access keys). */
export function renderAccess(label: string) {
  const i = label.indexOf('&');
  if (i < 0 || label[i + 1] === '&' || i === label.length - 1) return label.replace('&&', '&');
  return <>{label.slice(0, i)}<span className="ak">{label[i + 1]}</span>{label.slice(i + 2)}</>;
}
export function stripAccess(label: string) { return label.replace(/&(?!&)/, '').replace('&&', '&'); }
export function accessKey(label?: string): string | null {
  if (!label) return null; const i = label.indexOf('&');
  return i >= 0 && label[i + 1] && label[i + 1] !== '&' ? label[i + 1].toLowerCase() : null;
}
