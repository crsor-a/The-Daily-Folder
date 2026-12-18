// Minimize to the Dock with a genie mesh warp (or a plain scale effect). A snapshot of the window is
// sliced into thin strips and each strip is drawn along a funnel that ends in the Dock slot.
import { toCanvas } from 'html-to-image';
import { useWM, type Rect } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useSettings } from '../../../core/settings';
import { geom, rectOf } from '../screen';

const animating = new Set<string>();
const snaps = new Map<string, HTMLCanvasElement>();
export function forgetSnapshot(id: string) { snaps.delete(id); }

async function snapshot(id: string): Promise<HTMLCanvasElement | null> {
  const el = document.querySelector(`[data-win-id="${id}"]`) as HTMLElement | null;
  if (!el) return null;
  try {
    return await toCanvas(el, {
      pixelRatio: Math.min(2, window.devicePixelRatio || 1) * geom.scale, cacheBust: false, skipFonts: true,
      filter: (n) => !(n instanceof HTMLElement && (n.classList.contains('rz') || n.classList.contains('grip'))),
      style: { transform: 'none', left: '0', top: '0', boxShadow: 'none' },
    });
  } catch {
    return null;
  }
}

function makeThumb(c: HTMLCanvasElement): string {
  const t = document.createElement('canvas'); const s = 160 / Math.max(c.width, c.height);
  t.width = Math.max(1, Math.round(c.width * s)); t.height = Math.max(1, Math.round(c.height * s));
  t.getContext('2d')!.drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL('image/png');
}

function overlayCanvas(): { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; done: () => void } {
  const host = document.getElementById('fx-screen')!;
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = host.clientWidth * dpr; cv.height = host.clientHeight * dpr;
  Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', zIndex: '9000', pointerEvents: 'none' });
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!; ctx.scale(dpr, dpr);
  return { cv, ctx, done: () => cv.remove() };
}

function dockSlotRect(id: string): Rect | null {
  const el = document.querySelector(`[data-dock-win="${id}"] .dock-icon-img`) ?? document.querySelector(`[data-dock-win="${id}"]`);
  return el ? rectOf(el) : null;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

type Mat = [number, number, number, number, number, number]; // virtual -> screen: sx = a*vx + c*vy + e, sy = b*vx + d*vy + f
function matFor(side: 'bottom' | 'left' | 'right'): Mat {
  if (side === 'left') return [0, 1, -1, 0, 0, 0];
  if (side === 'right') return [0, -1, 1, 0, 0, 0];
  return [1, 0, 0, 1, 0, 0];
}
function invPoint(m: Mat, sx: number, sy: number) {
  const [a, b, c, d, e, f] = m; const det = a * d - b * c;
  const x = sx - e, y = sy - f;
  return { x: (d * x - c * y) / det, y: (-b * x + a * y) / det };
}
function toVirtual(m: Mat, r: Rect): Rect {
  const pts = [invPoint(m, r.x, r.y), invPoint(m, r.x + r.w, r.y), invPoint(m, r.x, r.y + r.h), invPoint(m, r.x + r.w, r.y + r.h)];
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}
/** Rotate the snapshot so that, drawn through the matrix, it appears upright. */
function orient(src: HTMLCanvasElement, side: 'bottom' | 'left' | 'right'): HTMLCanvasElement {
  if (side === 'bottom') return src;
  const c = document.createElement('canvas'); c.width = src.height; c.height = src.width;
  const x = c.getContext('2d')!;
  if (side === 'left') { x.translate(0, c.height); x.rotate(-Math.PI / 2); }
  else { x.translate(c.width, 0); x.rotate(Math.PI / 2); }
  x.drawImage(src, 0, 0);
  return c;
}

function drawGenie(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, W: Rect, T: Rect, p: number, m: Mat) {
  const N = 56;
  const span = Math.max(1, T.y - W.y);
  const squeeze = smooth(p / 0.45);
  ctx.save();
  ctx.setTransform(ctx.getTransform().multiply(new DOMMatrix(m)));
  let prev: { y: number; l: number; r: number } | null = null;
  for (let i = 0; i <= N; i++) {
    const v = i / N;
    const slide = smooth((p - 0.25) / 0.75 * 1.35 - (1 - v) * 0.35);
    const y = W.y + v * W.h + ((T.y + v * T.h) - (W.y + v * W.h)) * slide;
    const f = smooth((y - W.y) / span);
    const l = W.x + (T.x - W.x) * f * squeeze;
    const r = (W.x + W.w) + ((T.x + T.w) - (W.x + W.w)) * f * squeeze;
    if (prev) {
      const sy = ((i - 1) / N) * img.height, sh = img.height / N;
      const dh = Math.max(0.6, y - prev.y + 0.6);
      const dl = (prev.l + l) / 2, dr = (prev.r + r) / 2;
      ctx.drawImage(img, 0, sy, img.width, sh, dl, prev.y, Math.max(0.5, dr - dl), dh);
    }
    prev = { y, l, r };
  }
  ctx.restore();
}

function run(dur: number, frame: (p: number) => void): Promise<void> {
  return new Promise((res) => {
    const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / dur); frame(p); if (p < 1) requestAnimationFrame(tick); else res(); };
    requestAnimationFrame(tick);
  });
}

export async function minimizeWindow(id: string, slow = false) {
  const st = useWM.getState(); const win = st.wins.find((w) => w.id === id);
  if (!win || win.minimized || win.noMinimize || animating.has(id)) return;
  animating.add(id);
  const snap = await snapshot(id);
  const W: Rect = { x: win.x, y: win.y, w: win.w, h: win.h };
  if (snap) snaps.set(id, snap);
  if (snap) useUI.getState().set({ thumbs: { ...useUI.getState().thumbs, [id]: makeThumb(snap) } });
  useWM.getState().minimize(id, true);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const T = dockSlotRect(id);
  const s = useSettings.getState();
  if (snap && T) {
    const { ctx, done } = overlayCanvas();
    const dur = (s.minimizeEffect === 'genie' ? 520 : 300) * (slow ? 8 : 1);
    const side = s.dockPosition;
    if (s.minimizeEffect === 'genie') {
      const m = matFor(side); const img = orient(snap, side);
      const VW = toVirtual(m, W), VT = toVirtual(m, T);
      await run(dur, (p) => { ctx.clearRect(0, 0, 99999, 99999); drawGenie(ctx, img, VW, VT, ease(p), m); });
    } else {
      await run(dur, (p) => {
        const e = ease(p); ctx.clearRect(0, 0, 99999, 99999);
        const x = W.x + (T.x - W.x) * e, y = W.y + (T.y - W.y) * e, w = W.w + (T.w - W.w) * e, h = W.h + (T.h - W.h) * e;
        ctx.drawImage(snap, x, y, w, h);
      });
    }
    done();
  }
  animating.delete(id);
}

export async function restoreWindow(id: string, slow = false) {
  const st = useWM.getState(); const win = st.wins.find((w) => w.id === id);
  if (!win || !win.minimized || animating.has(id)) return;
  animating.add(id);
  const T = dockSlotRect(id);
  const thumb = useUI.getState().thumbs[id];
  const s = useSettings.getState();
  const W: Rect = { x: win.x, y: win.y, w: win.w, h: win.h };
  if (T && (thumb || snaps.has(id))) {
    let c = snaps.get(id);
    if (!c) {
      const img = await loadImage(thumb);
      c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W.w)); c.height = Math.max(1, Math.round(W.h));
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    }
    const cv = c;
    const { ctx, done } = overlayCanvas();
    const dur = (s.minimizeEffect === 'genie' ? 460 : 260) * (slow ? 8 : 1);
    if (s.minimizeEffect === 'genie') {
      const m = matFor(s.dockPosition); const o = orient(cv, s.dockPosition);
      const VW = toVirtual(m, W), VT = toVirtual(m, T);
      await run(dur, (p) => { ctx.clearRect(0, 0, 99999, 99999); drawGenie(ctx, o, VW, VT, ease(1 - p), m); });
    } else {
      await run(dur, (p) => {
        const e = ease(1 - p); ctx.clearRect(0, 0, 99999, 99999);
        ctx.drawImage(cv, W.x + (T.x - W.x) * e, W.y + (T.y - W.y) * e, W.w + (T.w - W.w) * e, W.h + (T.h - W.h) * e);
      });
    }
    useWM.getState().minimize(id, false);
    snaps.delete(id);
    requestAnimationFrame(done);
  } else {
    useWM.getState().minimize(id, false);
  }
  animating.delete(id);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
