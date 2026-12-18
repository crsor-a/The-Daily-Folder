import { useEffect, useRef, useState } from 'react';
import { MenuList } from '../../../menus/MenuList';
import { activeMenuDefs } from '../../../menus/registry';
import type { MenuDef, MenuItem } from '../../../menus/types';
import { useUI } from '../../../ui/ui';
import { useWM } from '../../../wm/wm';
import { useSettings } from '../../../core/settings';
import { clockText, longDate } from '../../../core/time';
import { Icon } from '../icons/Icon';
import { rectOf } from '../screen';

export function MenuBar() {
  const active = useWM((s) => s.active);
  useWM((s) => s.wins); // re-render on window changes (menus depend on state)
  const open = useUI((s) => s.menuOpen);
  const flash = useUI((s) => s.menuFlash);
  const helpTarget = useUI((s) => s.helpTarget);
  const spotlight = useUI((s) => s.spotlight);
  const [kbd, setKbd] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const defs = activeMenuDefs();
  void active;

  const setOpen = (id: string | null) => useUI.getState().set({ menuOpen: id, ...(id ? { contextMenu: null } : {}) });

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('.menubar-title')) return;
      setOpen(null);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);

  const titleRect = (id: string) => {
    const el = barRef.current?.querySelector(`[data-menu="${id}"]`);
    return el ? rectOf(el) : { x: 0, y: 0, w: 0, h: 22 };
  };
  const navigate = (dir: -1 | 1) => {
    const ids = [...defs.map((d) => d.id), 'clock'];
    const i = ids.indexOf(open ?? '');
    setKbd(true);
    setOpen(ids[(i + dir + ids.length) % ids.length]);
  };

  const openDef = defs.find((d) => d.id === open);
  const helpDef = helpTarget && open === 'help' ? defs.find((d) => d.id === helpTarget.menuId) : null;
  return (
    <div className="menubar" ref={barRef} onMouseDown={(e) => e.preventDefault()}>
      <div className="menubar-left">
        {defs.map((d) => (
          <MenuTitle key={d.id} def={d} open={open === d.id || (helpDef?.id === d.id)} flash={flash === d.id}
            onDown={() => { setKbd(false); setOpen(open === d.id ? null : d.id); }}
            onEnter={() => { if (open && open !== d.id) { setKbd(false); setOpen(d.id); } }} />
        ))}
      </div>
      <div className="menubar-right">
        <Clock open={open === 'clock'} onDown={() => setOpen(open === 'clock' ? null : 'clock')} onEnter={() => { if (open && open !== 'clock') setOpen('clock'); }} />
        <div className={`menubar-spotlight ${spotlight ? 'open' : ''}`} data-menu="spotlight"
          onMouseDown={() => { setOpen(null); useUI.getState().set({ spotlight: !useUI.getState().spotlight }); }}>
          <svg viewBox="0 0 16 16" width="14" height="14"><circle cx="6.5" cy="6.5" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.9" /><path d="M9.9 9.9 L14 14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </div>
      </div>
      {openDef && (
        <MenuList key={openDef.id} items={openDef.items()} x={titleRect(openDef.id).x} y={22} keyboard={kbd}
          onNavigateBar={navigate} onClose={() => setOpen(null)} />
      )}
      {helpDef && helpTarget && (
        <div style={{ pointerEvents: 'none' }}>
          <MenuList items={helpDef.items()} x={titleRect(helpDef.id).x} y={22} arrowAt={helpTarget.path.slice(0, 1)} onClose={() => {}} />
        </div>
      )}
      {open === 'clock' && <ClockMenu x={titleRect('clock').x} onNavigate={navigate} kbd={kbd} />}
    </div>
  );
}

function MenuTitle({ def, open, flash, onDown, onEnter }: { def: MenuDef; open: boolean; flash: boolean; onDown: () => void; onEnter: () => void }) {
  return (
    <div className={`menubar-title ${open || flash ? 'open' : ''} ${def.bold ? 'bold' : ''} ${def.id === 'fruit' ? 'fruit' : ''}`} data-menu={def.id}
      onMouseDown={(e) => { e.stopPropagation(); onDown(); }} onMouseEnter={onEnter}>
      {def.icon ?? def.title}
    </div>
  );
}

function useNow(seconds: boolean) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    let t: number;
    const tick = () => { setNow(new Date()); t = window.setTimeout(tick, seconds ? 1000 - (Date.now() % 1000) : 60000 - (Date.now() % 60000)); };
    t = window.setTimeout(tick, seconds ? 1000 - (Date.now() % 1000) : 60000 - (Date.now() % 60000));
    return () => window.clearTimeout(t);
  }, [seconds]);
  return now;
}

function Clock({ open, onDown, onEnter }: { open: boolean; onDown: () => void; onEnter: () => void }) {
  const analog = useSettings((s) => s.clockAnalog);
  const seconds = useSettings((s) => s.clockSeconds);
  const now = useNow(seconds || analog);
  return (
    <div className={`menubar-title clock ${open ? 'open' : ''}`} data-menu="clock" onMouseDown={(e) => { e.stopPropagation(); onDown(); }} onMouseEnter={onEnter}>
      {analog ? <AnalogClock d={now} seconds={seconds} /> : clockText(now, seconds)}
    </div>
  );
}
function AnalogClock({ d, seconds }: { d: Date; seconds: boolean }) {
  const h = ((d.getHours() % 12) + d.getMinutes() / 60) * 30, m = d.getMinutes() * 6, s = d.getSeconds() * 6;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" style={{ marginTop: 3 }}>
      <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 8 V4.4" stroke="currentColor" strokeWidth="1.5" transform={`rotate(${h} 8 8)`} />
      <path d="M8 8 V2.6" stroke="currentColor" strokeWidth="1.1" transform={`rotate(${m} 8 8)`} />
      {seconds && <path d="M8 8 V2.2" stroke="#d33" strokeWidth=".7" transform={`rotate(${s} 8 8)`} />}
    </svg>
  );
}

function ClockMenu({ x, onNavigate, kbd }: { x: number; onNavigate: (d: -1 | 1) => void; kbd: boolean }) {
  const items: MenuItem[] = [
    { label: longDate(new Date()), info: true },
    { separator: true },
    { label: 'View as Analog', checked: () => useSettings.getState().clockAnalog, action: () => useSettings.getState().set('clockAnalog', true) },
    { label: 'View as Digital', checked: () => !useSettings.getState().clockAnalog, action: () => useSettings.getState().set('clockAnalog', false) },
    { separator: true },
    { label: 'Show Seconds', checked: () => useSettings.getState().clockSeconds, action: () => useSettings.getState().set('clockSeconds', !useSettings.getState().clockSeconds) },
  ];
  return <MenuList items={items} x={x} y={22} keyboard={kbd} onNavigateBar={onNavigate} onClose={() => useUI.getState().set({ menuOpen: null })} />;
}

export function FruitLogo() {
  return <span className="fruit-logo"><Icon name="cornucopia-mono" size={17} /></span>;
}
export const CLOCK_MENU_ITEMS = (): MenuItem[] => [
  { label: 'View as Analog', action: () => useSettings.getState().set('clockAnalog', true) },
  { label: 'View as Digital', action: () => useSettings.getState().set('clockAnalog', false) },
  { label: 'Show Seconds', action: () => useSettings.getState().set('clockSeconds', !useSettings.getState().clockSeconds) },
];
