import { useEffect, useRef, useState } from 'react';
import { useUI, type AlertSpec } from '../../../ui/ui';
import { useGP } from '../gpSettings';
import { useGpUI, type GpModal, type GpBalloon } from '../gpUI';
import { GpIcon } from '../icons/GpIcon';
import { gpSound } from '../gpSound';
import { toScreen, rectOf } from '../../fruitx/screen';
import { MenuList } from '../../../menus/MenuList';
import { useWM } from '../../../wm/wm';

/** Message boxes (shared alert queue, GlassPanes look). */
export function GpAlertHost() {
  const alerts = useUI((s) => s.alerts);
  const a = alerts[alerts.length - 1];
  if (!a) return null;
  return <div className="gp-modal-overlay"><MessageBox key={a.id} a={a} /></div>;
}
function MessageBox({ a }: { a: AlertSpec }) {
  const [left, setLeft] = useState(a.countdown?.seconds ?? 0);
  const [input, setInput] = useState(a.input?.value ?? '');
  const [check, setCheck] = useState(a.checkbox?.value ?? false);
  const pos = useDraggable();
  const close = (i: number) => { const b = a.buttons[i]; useUI.getState().dismissAlert(a.id); window.setTimeout(() => b?.action?.(), 0); };
  useEffect(() => { gpSound(a.kind === 'error' ? 'critical' : a.kind === 'warning' || a.kind === 'question' ? 'exclamation' : 'ding'); }, []);
  useEffect(() => {
    if (!a.countdown) return;
    const t = window.setInterval(() => setLeft((s) => { if (s <= 1) { window.clearInterval(t); useUI.getState().dismissAlert(a.id); window.setTimeout(a.countdown!.onExpire, 0); return 0; } return s - 1; }), 1000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const def = a.buttons.findIndex((b) => b.kind === 'default'); const cancel = a.buttons.findIndex((b) => b.kind === 'cancel');
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(def >= 0 ? def : 0); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (cancel >= 0) close(cancel); else if (a.buttons.length === 1) close(0); }
      else if (!a.input && e.key.length === 1) {
        const i = a.buttons.findIndex((b) => b.label.replace('&', '')[0]?.toLowerCase() === e.key.toLowerCase() && /^(Yes|No|Yes to All)/.test(b.label));
        if (i >= 0) { e.preventDefault(); close(i); }
      }
    };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [a]);
  const icon = a.kind ?? 'info';
  return (
    <div className="gp-window chrome-dialog gp-active gp-msgbox" style={pos.style}>
      <div className="gp-titlebar" onPointerDown={pos.onDown}><span className="gp-title">{a.title ?? 'GlassPanes'}</span>
        <div className="gp-caption-btns"><button className="gp-cb close" onClick={() => { const c = a.buttons.findIndex((b) => b.kind === 'cancel'); close(c >= 0 ? c : a.buttons.length - 1); }}><svg viewBox="0 0 10 10"><path d="M1.5 1.5 L8.5 8.5 M8.5 1.5 L1.5 8.5" strokeWidth="1.8" /></svg></button></div>
      </div>
      <div className="gp-body gp-msgbody">
        <div className="gp-msgrow">
          <GpIcon name={icon} size={32} />
          <div className="gp-msgtext">
            <div>{a.message}</div>
            {(a.info || a.countdown) && <div className="gp-msginfo">{a.countdown ? a.countdown.text(left) : a.info}</div>}
            {a.input && <input className="gp-field" autoFocus type={a.input.secure ? 'password' : 'text'} value={input} onChange={(e) => { setInput(e.target.value); a.input!.onChange(e.target.value); }} style={{ width: '100%', marginTop: 8 }} />}
            {a.checkbox && <label className="gp-check"><input type="checkbox" checked={check} onChange={(e) => { setCheck(e.target.checked); a.checkbox!.onChange(e.target.checked); }} />{a.checkbox.label}</label>}
          </div>
        </div>
        <div className="gp-btnrow center">
          {a.buttons.map((b, i) => <button key={i} autoFocus={b.kind === 'default'} className={`gp-btn ${b.kind === 'default' ? 'default' : ''}`} onClick={() => close(i)}>{b.label}</button>)}
        </div>
      </div>
    </div>
  );
}

/** Generic draggable-dialog position helper (centered first). */
export function useDraggable(width?: number) {
  const [p, setP] = useState<{ x: number; y: number } | null>(null);
  const ref = useRef({ x: 0, y: 0 });
  const style: React.CSSProperties = p ? { position: 'absolute', left: p.x, top: p.y, width } : { position: 'absolute', left: '50%', top: '32%', transform: 'translate(-50%, -50%)', width };
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const box = (e.currentTarget.parentElement as HTMLElement); const r = rectOf(box); const p0 = toScreen(e.clientX, e.clientY);
    ref.current = { x: r.x, y: r.y };
    const mv = (ev: PointerEvent) => { const q = toScreen(ev.clientX, ev.clientY); setP({ x: ref.current.x + q.x - p0.x, y: Math.max(0, ref.current.y + q.y - p0.y) }); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  return { style, onDown };
}

/** Modal dialogs (Save As, Open, Font, Run…): block the rest until closed. */
export function GpModalHost() {
  const modals = useGpUI((s) => s.modals);
  if (!modals.length) return null;
  return <>{modals.map((m, i) => <div key={m.id} className="gp-modal-overlay" style={{ zIndex: 21000 + i }} onMouseDown={(e) => { if (e.target === e.currentTarget) gpSound('ding'); }}><ModalDialog m={m} /></div>)}</>;
}
function ModalDialog({ m }: { m: GpModal }) {
  const pos = useDraggable(m.width);
  const close = () => useGpUI.getState().closeModal(m.id);
  return (
    <div className="gp-window chrome-dialog gp-active gp-dialog" style={pos.style} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
      <div className="gp-titlebar" onPointerDown={pos.onDown}>
        {m.icon && <span className="gp-sysicon"><GpIcon name={m.icon} size={16} /></span>}
        <span className="gp-title">{m.title}</span>
        <div className="gp-caption-btns">
          {m.help && <button className="gp-cb help" onClick={() => document.documentElement.classList.toggle('gp-whatsthis')}>?</button>}
          <button className="gp-cb close" onClick={close}><svg viewBox="0 0 10 10"><path d="M1.5 1.5 L8.5 8.5 M8.5 1.5 L1.5 8.5" strokeWidth="1.8" /></svg></button>
        </div>
      </div>
      <div className="gp-body gp-dialog-body">{m.render(close)}</div>
    </div>
  );
}

export function GpBalloonHost() {
  const bs = useGpUI((s) => s.balloons);
  return <>{bs.map((b) => <Balloon key={b.id} b={b} />)}</>;
}
function Balloon({ b }: { b: GpBalloon }) {
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(typeof b.anchor === 'string' ? null : b.anchor);
  useEffect(() => {
    if (typeof b.anchor === 'string') { const el = document.querySelector('.gp-tray-dayicon') ?? document.querySelector('.gp-tray'); if (el) { const r = rectOf(el); setAnchor({ x: r.x + r.w / 2, y: r.y }); } }
    const t = window.setTimeout(() => useGpUI.getState().dismissBalloon(b.id), b.timeout ?? 10000);
    return () => window.clearTimeout(t);
  }, []);
  if (!anchor) return null;
  const screenW = useWM.getState().screen.w;
  const left = Math.max(8, Math.min(anchor.x - 260, screenW - 320));
  return (
    <div className="gp-balloon" style={{ left, top: anchor.y - 8, transform: 'translateY(-100%)' }} onClick={() => { b.onClick?.(); useGpUI.getState().dismissBalloon(b.id); }}>
      <button className="gp-balloon-x" onClick={(e) => { e.stopPropagation(); useGpUI.getState().dismissBalloon(b.id); }}>×</button>
      <div className="gp-balloon-title">{b.icon && <GpIcon name={b.icon} size={16} />}<b>{b.title}</b></div>
      <div className="gp-balloon-text">{b.text}</div>
      <span className="gp-balloon-tail" style={{ left: anchor.x - left - 8 }} />
    </div>
  );
}

export function GpContextMenuHost() {
  const cm = useUI((s) => s.contextMenu);
  const show = useGpUI((s) => s.showAccess);
  useEffect(() => {
    if (!cm) return;
    const close = () => { cm.onClose?.(); useUI.getState().set({ contextMenu: null }); };
    const t = window.setTimeout(() => window.addEventListener('mousedown', close), 0);
    return () => { window.clearTimeout(t); window.removeEventListener('mousedown', close); };
  }, [cm]);
  if (!cm) return null;
  return <div className={`gp-menu-host ${show ? 'show-ak' : ''}`}><MenuList items={cm.items} x={cm.x} y={cm.y} variant="context" keyboard onClose={() => { cm.onClose?.(); useUI.getState().set({ contextMenu: null }); }} /></div>;
}

export function GpTooltip() {
  const t = useGpUI((s) => s.tooltip);
  const on = useGP((s) => s.tooltips);
  if (!t || !on) return null;
  return <div className="gp-tooltip" style={{ left: t.x, top: t.y }}>{t.text}</div>;
}
