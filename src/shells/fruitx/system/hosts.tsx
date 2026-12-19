import { useEffect, useState } from 'react';
import { useUI, type AlertSpec } from '../../../ui/ui';
import { useWM } from '../../../wm/wm';
import { MenuList } from '../../../menus/MenuList';
import { playAlert } from '../../../core/sound';

export function AlertHost() {
  const alerts = useUI((s) => s.alerts);
  const active = useWM((s) => s.active);
  if (!alerts.length) return null;
  // Show the newest alert that belongs to the active app or the system.
  const visible = [...alerts].reverse().find((a) => a.app === 'none' || a.app === 'system' || a.app === active) ?? null;
  if (!visible) return null;
  return (
    <div className="alert-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) playAlert(); }}>
      <Alert key={visible.id} a={visible} />
    </div>
  );
}

function Alert({ a }: { a: AlertSpec }) {
  const [left, setLeft] = useState(a.countdown?.seconds ?? 0);
  const [check, setCheck] = useState(a.checkbox?.value ?? false);
  const [input, setInput] = useState(a.input?.value ?? '');
  const close = (i: number) => {
    const b = a.buttons[i];
    useUI.getState().dismissAlert(a.id);
    window.setTimeout(() => b?.action?.(), 0);
  };
  useEffect(() => { if (a.sound) playAlert(); }, []);
  useEffect(() => {
    if (!a.countdown) return;
    const t = window.setInterval(() => setLeft((s) => {
      if (s <= 1) { window.clearInterval(t); useUI.getState().dismissAlert(a.id); window.setTimeout(a.countdown!.onExpire, 0); return 0; }
      return s - 1;
    }), 1000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('.menu')) return;
      const def = a.buttons.findIndex((b) => b.kind === 'default');
      const cancel = a.buttons.findIndex((b) => b.kind === 'cancel');
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (def >= 0) close(def); }
      else if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key === '.')) { e.preventDefault(); e.stopPropagation(); if (cancel >= 0) close(cancel); }
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        const dont = a.buttons.findIndex((b) => /^Don’t/.test(b.label)); if (dont >= 0) { e.preventDefault(); e.stopPropagation(); close(dont); }
      } else if (!a.input && !(e.target as HTMLElement).closest('input')) { e.stopPropagation(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [a]);
  const leftBtns = a.buttons.map((b, i) => ({ b, i })).filter(({ b }) => b.left);
  const rightBtns = a.buttons.map((b, i) => ({ b, i })).filter(({ b }) => !b.left);
  return (
    <div className={`alert ${a.shake ? 'shake' : ''}`} role="alertdialog">
      <div className="alert-icon">{a.icon}</div>
      <div className="alert-msg">{a.message}</div>
      {(a.info || a.countdown) && <div className="alert-info">{a.countdown ? a.countdown.text(left) : a.info}</div>}
      {a.input && (
        <input className="field" autoFocus type={a.input.secure ? 'password' : 'text'} placeholder={a.input.placeholder} style={{ width: '100%', marginBottom: 10 }}
          value={input} onChange={(e) => { setInput(e.target.value); a.input!.onChange(e.target.value); }} />
      )}
      {a.checkbox && (
        <label className="check" style={{ marginBottom: 8 }}><input type="checkbox" checked={check} onChange={(e) => { setCheck(e.target.checked); a.checkbox!.onChange(e.target.checked); }} />{a.checkbox.label}</label>
      )}
      <div className="btn-row">
        {leftBtns.map(({ b, i }) => <button key={i} className="btn" onClick={() => close(i)}>{b.label}</button>)}
        {leftBtns.length > 0 && <span className="spacer" />}
        {rightBtns.map(({ b, i }) => <button key={i} className={`btn ${b.kind === 'default' ? 'default' : ''}`} onClick={() => close(i)}>{b.label}</button>)}
      </div>
    </div>
  );
}

export function ContextMenuHost() {
  const cm = useUI((s) => s.contextMenu);
  useEffect(() => {
    if (!cm) return;
    const close = () => { cm.onClose?.(); useUI.getState().set({ contextMenu: null }); };
    const t = window.setTimeout(() => window.addEventListener('mousedown', close), 0);
    return () => { window.clearTimeout(t); window.removeEventListener('mousedown', close); };
  }, [cm]);
  if (!cm) return null;
  return <MenuList items={cm.items} x={cm.x} y={cm.y} variant="context" keyboard onClose={() => { cm.onClose?.(); useUI.getState().set({ contextMenu: null }); }} />;
}

export function NotificationHost() {
  const ns = useUI((s) => s.notifications);
  return (
    <div className="notifications">
      {ns.map((n) => <Notification key={n.id} id={n.id} title={n.title} text={n.text} onClick={n.onClick} />)}
    </div>
  );
}
function Notification({ id, title, text, onClick }: { id: string; title: string; text: string; onClick?: () => void }) {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setLeaving(true), 9000);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => useUI.getState().dismissNotification(id), 450);
    return () => window.clearTimeout(t);
  }, [leaving]);
  return (
    <div className={`notification ${leaving ? 'leaving' : ''}`} onClick={() => { onClick?.(); setLeaving(true); }}>
      <button className="notification-close" onClick={(e) => { e.stopPropagation(); setLeaving(true); }}>×</button>
      <div className="notification-icon"><img alt="" src={`${import.meta.env.BASE_URL}favicon.svg`} width="36" height="36" /></div>
      <div><div className="notification-title">{title}</div><div className="notification-text">{text}</div></div>
    </div>
  );
}

export function DragGhost() {
  const drag = useUI((s) => s.drag);
  if (!drag) return null;
  return (
    <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
      {drag.items.slice(0, 6).map((it, i) => (
        <div key={it.id} className="drag-ghost-item" style={{ left: drag.offsets[i]?.dx ?? i * 8, top: drag.offsets[i]?.dy ?? i * 8 }}>
          {it.icon}
          <span className="drag-ghost-label">{it.name}</span>
        </div>
      ))}
      {drag.items.length > 1 && <span className="drag-count">{drag.items.length}</span>}
      {drag.copy && <span className="drag-copy">+</span>}
    </div>
  );
}
