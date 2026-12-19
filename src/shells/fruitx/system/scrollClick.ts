// Appearance ▸ "Click in the scroll bar to: Jump to here" — native scrollbars always page, so we handle it.
import { useSettings } from '../../../core/settings';

export function installScrollClick() {
  window.addEventListener('mousedown', (e) => {
    if (useSettings.getState().scrollClick !== 'here' || e.button !== 0) return;
    const el = (e.target as HTMLElement)?.closest?.('.aqua-scroll') as HTMLElement | null;
    if (!el || e.target !== el) return;
    const r = el.getBoundingClientRect();
    const scale = r.width / el.offsetWidth || 1;
    const x = (e.clientX - r.left) / scale, y = (e.clientY - r.top) / scale;
    if (el.scrollHeight > el.clientHeight && x > el.clientWidth) {
      const track = el.clientHeight; const thumb = Math.max(30, (el.clientHeight / el.scrollHeight) * track);
      const top = (el.scrollTop / (el.scrollHeight - el.clientHeight)) * (track - thumb);
      if (y >= top && y <= top + thumb) return;
      e.preventDefault();
      el.scrollTop = ((y - thumb / 2) / (track - thumb)) * (el.scrollHeight - el.clientHeight);
    } else if (el.scrollWidth > el.clientWidth && y > el.clientHeight) {
      const track = el.clientWidth; const thumb = Math.max(30, (el.clientWidth / el.scrollWidth) * track);
      const left = (el.scrollLeft / (el.scrollWidth - el.clientWidth)) * (track - thumb);
      if (x >= left && x <= left + thumb) return;
      e.preventDefault();
      el.scrollLeft = ((x - thumb / 2) / (track - thumb)) * (el.scrollWidth - el.clientWidth);
    }
  }, true);
}
