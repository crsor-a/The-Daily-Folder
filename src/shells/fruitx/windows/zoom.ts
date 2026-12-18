import { useWM, MENU_BAR_HEIGHT, type Rect } from '../../../wm/wm';
import { windowType } from './registry';
import { dockReserve } from '../dock/geometry';

export function workArea(): Rect {
  const { w, h } = useWM.getState().screen;
  const d = dockReserve();
  return { x: d.left + 4, y: MENU_BAR_HEIGHT + 2, w: w - d.left - d.right - 8, h: h - MENU_BAR_HEIGHT - d.bottom - 6 };
}

/** Zoom toggles between the user's size and a "best fit" size — never full screen. */
export function toggleZoom(id: string) {
  const st = useWM.getState(); const win = st.wins.find((w) => w.id === id); if (!win || !win.resizable) return;
  if (win.zoomed) {
    animateTo(id, win.zoomed, null);
    return;
  }
  const area = workArea();
  const def = windowType(win.type);
  let fit = def?.bestFit ? def.bestFit(win, st.screen) : { x: area.x, y: area.y, w: area.w, h: area.h };
  fit = {
    w: Math.min(fit.w, area.w), h: Math.min(fit.h, area.h),
    x: Math.max(area.x, Math.min(fit.x, area.x + area.w - fit.w)), y: Math.max(area.y, Math.min(fit.y, area.y + area.h - fit.h)),
  };
  if (Math.abs(fit.w - win.w) < 4 && Math.abs(fit.h - win.h) < 4 && Math.abs(fit.x - win.x) < 4 && Math.abs(fit.y - win.y) < 4) return;
  animateTo(id, fit, { x: win.x, y: win.y, w: win.w, h: win.h });
}

function animateTo(id: string, to: Rect, zoomed: Rect | null) {
  const st = useWM.getState(); const win = st.wins.find((w) => w.id === id); if (!win) return;
  const from = { x: win.x, y: win.y, w: win.w, h: win.h };
  const t0 = performance.now(); const dur = 220;
  const step = (t: number) => {
    const p = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - p, 3);
    useWM.getState().update(id, {
      x: Math.round(from.x + (to.x - from.x) * e), y: Math.round(from.y + (to.y - from.y) * e),
      w: Math.round(from.w + (to.w - from.w) * e), h: Math.round(from.h + (to.h - from.h) * e),
      ...(p >= 1 ? { zoomed } : {}),
    });
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
