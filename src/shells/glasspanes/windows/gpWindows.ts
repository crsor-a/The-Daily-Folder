// GlassPanes window behaviour: maximize/restore, minimize to the taskbar, close (quitting the program with its last window).
import { useWM, type Win, type Rect, type ProgId, getBaseApp } from '../../../wm/wm';
import { useGP } from '../gpSettings';
import { gpWindowType } from './gpRegistry';
import { rectOf } from '../../fruitx/screen';

export function taskbarThickness() { const s = useGP.getState(); return s.tbAutohide ? 3 : 30 * s.tbRows; }
export function workArea(): Rect {
  const { w, h } = useWM.getState().screen; const s = useGP.getState(); const t = taskbarThickness();
  switch (s.tbPosition) {
    case 'top': return { x: 0, y: t, w, h: h - t };
    case 'left': return { x: t + 60, y: 0, w: w - t - 60, h };
    case 'right': return { x: 0, y: 0, w: w - t - 60, h };
    default: return { x: 0, y: 0, w, h: h - t };
  }
}

export function gpOpen(spec: Parameters<ReturnType<typeof useWM.getState>['open']>[0]): string {
  // GlassPanes windows can sit at the very top of the screen (no menu bar there).
  const id = useWM.getState().open(spec);
  const w = useWM.getState().wins.find((x) => x.id === id);
  if (w && spec.y == null && !spec.center) {
    const a = workArea();
    const n = useWM.getState().wins.filter((x) => x.type === spec.type).length;
    if (!w.props.rememberKey || n > 1) useWM.getState().update(id, { y: Math.max(a.y, Math.min(w.y - 30, a.y + a.h - w.h)) });
  }
  return id;
}

export function isMaximized(w: Win) { return !!w.props.maximized; }
export function toggleMaximize(id: string) {
  const w = useWM.getState().wins.find((x) => x.id === id); if (!w || !w.resizable) return;
  if (w.props.maximized) {
    const r = w.props.restoreRect as Rect;
    useWM.getState().setProps(id, { maximized: false });
    if (r) useWM.getState().update(id, { ...r });
  } else {
    useWM.getState().setProps(id, { maximized: true, restoreRect: { x: w.x, y: w.y, w: w.w, h: w.h } });
  }
}
export function frameOf(w: Win): Rect {
  if (w.props.maximized) { const a = workArea(); return { x: a.x, y: a.y, w: a.w, h: a.h }; }
  return { x: w.x, y: w.y, w: w.w, h: w.h };
}

/** The era's caption-rectangle zoom between a window and its taskbar button. */
function zoomRect(from: Rect, to: Rect, dur = 220): Promise<void> {
  return new Promise((res) => {
    const host = document.getElementById('fx-screen'); if (!host) { res(); return; }
    const el = document.createElement('div');
    el.className = 'gp-zoomrect'; host.appendChild(el);
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const x = from.x + (to.x - from.x) * p, y = from.y + (to.y - from.y) * p, w = from.w + (to.w - from.w) * p, h = from.h + (to.h - from.h) * p;
      Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
      if (p < 1) requestAnimationFrame(step); else { el.remove(); res(); }
    };
    requestAnimationFrame(step);
  });
}
function buttonRect(id: string): Rect {
  const el = document.querySelector(`[data-tb-win="${id}"]`) ?? document.querySelector('.gp-taskbar');
  return el ? rectOf(el) : { x: 0, y: useWM.getState().screen.h - 30, w: 160, h: 26 };
}
export async function gpMinimize(id: string) {
  const w = useWM.getState().wins.find((x) => x.id === id); if (!w || w.minimized || w.noMinimize) return;
  const from = frameOf(w);
  useWM.getState().minimize(id, true);
  await zoomRect(from, buttonRect(id));
}
export async function gpRestore(id: string) {
  const w = useWM.getState().wins.find((x) => x.id === id); if (!w) return;
  if (!w.minimized) { useWM.getState().focus(id); return; }
  await zoomRect(buttonRect(id), frameOf(w));
  useWM.getState().minimize(id, false);
}
/** Taskbar button click: activate, or minimize if it's already the active window. */
export function taskbarClick(id: string) {
  const st = useWM.getState(); const w = st.wins.find((x) => x.id === id); if (!w) return;
  if (w.minimized) { void gpRestore(id); return; }
  if (st.keyWin === id) { void gpMinimize(id); return; }
  st.focus(id);
}

export async function gpClose(id: string): Promise<boolean> {
  const st = useWM.getState(); const w = st.wins.find((x) => x.id === id); if (!w) return true;
  const def = gpWindowType(w.type);
  if (def?.onClose) { const ok = await def.onClose(w); if (!ok) return false; }
  const app = w.app;
  useWM.getState().destroy(id);
  // Closing a program's last window quits the program (the era's app model).
  if (app !== 'system' && app !== getBaseApp() && !useWM.getState().wins.some((x) => x.app === app && !x.panel)) {
    useWM.getState().quit(app as ProgId);
  }
  return true;
}
/** Quit a program by closing each of its windows in turn (save prompts included). */
export async function gpQuit(app: ProgId): Promise<boolean> {
  for (const w of useWM.getState().wins.filter((x) => x.app === app)) if (!(await gpClose(w.id))) return false;
  if (app !== getBaseApp()) useWM.getState().quit(app);
  return true;
}
export function cascade() {
  const st = useWM.getState(); const a = workArea();
  const ws = st.wins.filter((w) => !w.minimized && w.app !== 'system').sort((x, y) => x.z - y.z);
  useWM.setState({ });
  ws.forEach((w, i) => { useWM.getState().setProps(w.id, { maximized: false }); useWM.getState().update(w.id, { x: a.x + 20 + i * 26, y: a.y + 20 + i * 26, w: Math.min(w.w, a.w - 120), h: Math.min(w.h, a.h - 120) }); });
}
export function tile(dir: 'h' | 'v') {
  const st = useWM.getState(); const a = workArea();
  const ws = st.wins.filter((w) => !w.minimized && w.app !== 'system' && w.resizable);
  ws.forEach((w, i) => {
    useWM.getState().setProps(w.id, { maximized: false });
    if (dir === 'h') useWM.getState().update(w.id, { x: a.x, y: a.y + Math.floor((a.h / ws.length) * i), w: a.w, h: Math.floor(a.h / ws.length) });
    else useWM.getState().update(w.id, { x: a.x + Math.floor((a.w / ws.length) * i), y: a.y, w: Math.floor(a.w / ws.length), h: a.h });
  });
}
export function snapshotFrames() { return useWM.getState().wins.map((w) => ({ id: w.id, x: w.x, y: w.y, w: w.w, h: w.h })); }
