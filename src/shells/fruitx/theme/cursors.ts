// Original cursors, drawn as SVG and installed as CSS custom properties.
const svg = (w: number, h: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;

const shadow = `<filter id='s' x='-50%' y='-50%' width='200%' height='200%'><feDropShadow dx='0' dy='1' stdDeviation='.8' flood-opacity='.45'/></filter>`;
export const CURSORS: Record<string, string> = {
  arrow: `${svg(24, 24, `<defs>${shadow}</defs><path filter='url(#s)' d='M5 2.5 L5 19 L9 15.2 L11.8 21.4 L14.4 20.2 L11.7 14.2 L17 14.2Z' fill='#000' stroke='#fff' stroke-width='1.3' stroke-linejoin='round'/>`)} 5 2.5, default`,
  hand: `${svg(24, 24, `<defs>${shadow}</defs><path filter='url(#s)' d='M9 2.8c-.9 0-1.6.7-1.6 1.6v8.4l-1.5-1.5c-.7-.7-1.8-.7-2.4 0-.6.6-.6 1.6 0 2.3l4.6 5.3c.9 1 2.2 1.6 3.6 1.6h3.1c2.4 0 4.2-1.9 4.2-4.2V11c0-.8-.7-1.5-1.5-1.5s-1.4.6-1.4 1.4v-.6c0-.8-.7-1.5-1.5-1.5s-1.5.7-1.5 1.5v-.6c0-.8-.6-1.4-1.4-1.4-.8 0-1.4.6-1.4 1.4V4.4C10.6 3.5 9.9 2.8 9 2.8z' fill='#fff' stroke='#000' stroke-width='1.1' stroke-linejoin='round'/>`)} 8 3, pointer`,
  ibeam: `${svg(16, 24, `<path d='M4 3 h3 l1 1 l1-1 h3 M8 4 v16 M4 21 h3 l1-1 l1 1 h3 M6 12 h4' fill='none' stroke='#fff' stroke-width='3'/><path d='M4 3 h3 l1 1 l1-1 h3 M8 4 v16 M4 21 h3 l1-1 l1 1 h3 M6 12 h4' fill='none' stroke='#000' stroke-width='1.2'/>`)} 8 12, text`,
  ew: `${svg(24, 24, `<path d='M2 12 L7 7 V10 H17 V7 L22 12 L17 17 V14 H7 V17Z' fill='#000' stroke='#fff' stroke-width='1.2' stroke-linejoin='round'/>`)} 12 12, ew-resize`,
  ns: `${svg(24, 24, `<path d='M12 2 L17 7 H14 V17 H17 L12 22 L7 17 H10 V7 H7Z' fill='#000' stroke='#fff' stroke-width='1.2' stroke-linejoin='round'/>`)} 12 12, ns-resize`,
  nwse: `${svg(24, 24, `<path d='M4 4 H11 L8.8 6.2 L17.8 15.2 L20 13 V20 H13 L15.2 17.8 L6.2 8.8 L4 11Z' fill='#000' stroke='#fff' stroke-width='1.2' stroke-linejoin='round'/>`)} 12 12, nwse-resize`,
  nesw: `${svg(24, 24, `<path d='M20 4 H13 L15.2 6.2 L6.2 15.2 L4 13 V20 H11 L8.8 17.8 L17.8 8.8 L20 11Z' fill='#000' stroke='#fff' stroke-width='1.2' stroke-linejoin='round'/>`)} 12 12, nesw-resize`,
  copy: `${svg(28, 28, `<defs>${shadow}</defs><path filter='url(#s)' d='M5 2.5 L5 19 L9 15.2 L11.8 21.4 L14.4 20.2 L11.7 14.2 L17 14.2Z' fill='#000' stroke='#fff' stroke-width='1.3' stroke-linejoin='round'/><circle cx='20' cy='20' r='6.5' fill='#3cba3c' stroke='#fff' stroke-width='1.2'/><path d='M20 16.5 v7 M16.5 20 h7' stroke='#fff' stroke-width='2'/>`)} 5 2.5, copy`,
  notallowed: `${svg(28, 28, `<defs>${shadow}</defs><path filter='url(#s)' d='M5 2.5 L5 19 L9 15.2 L11.8 21.4 L14.4 20.2 L11.7 14.2 L17 14.2Z' fill='#000' stroke='#fff' stroke-width='1.3' stroke-linejoin='round'/><circle cx='20' cy='20' r='6' fill='#fff' stroke='#d22' stroke-width='2'/><path d='M16 24 L24 16' stroke='#d22' stroke-width='2'/>`)} 5 2.5, not-allowed`,
  poof: `${svg(28, 28, `<defs>${shadow}</defs><path filter='url(#s)' d='M5 2.5 L5 19 L9 15.2 L11.8 21.4 L14.4 20.2 L11.7 14.2 L17 14.2Z' fill='#000' stroke='#fff' stroke-width='1.3' stroke-linejoin='round'/><circle cx='18' cy='21' r='3.5' fill='#eee' stroke='#888'/><circle cx='23' cy='19' r='3' fill='#eee' stroke='#888'/><circle cx='22' cy='24' r='3' fill='#eee' stroke='#888'/>`)} 5 2.5, default`,
};
// Spinning wait indicator frames (original colours: warm sunset ring).
const WAIT_COLORS = ['#ff6b5a', '#ff9f43', '#ffd166', '#06d6a0', '#3ab0ff', '#8e7dff'];
export const WAIT_FRAMES = Array.from({ length: 8 }).map((_, f) => {
  const segs = WAIT_COLORS.map((c, i) => {
    const a0 = ((i / 6) * 360 + f * 45) * (Math.PI / 180), a1 = (((i + 1) / 6) * 360 + f * 45) * (Math.PI / 180);
    const p = (a: number, r: number) => `${12 + Math.cos(a) * r} ${12 + Math.sin(a) * r}`;
    return `<path d='M12 12 L${p(a0, 9.5)} A9.5 9.5 0 0 1 ${p(a1, 9.5)} Z' fill='${c}'/>`;
  }).join('');
  return `${svg(24, 24, `<circle cx='12' cy='12' r='10.5' fill='#222'/>${segs}<circle cx='12' cy='12' r='10' fill='none' stroke='#fff' stroke-opacity='.5'/><ellipse cx='12' cy='8' rx='7' ry='4' fill='#fff' opacity='.35'/>`)} 12 12, wait`;
});

export function installCursors() {
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(CURSORS)) root.setProperty(`--cur-${k}`, v);
}
let waitTimer: number | null = null; let waitDepth = 0;
export function busy(on: boolean) {
  waitDepth = Math.max(0, waitDepth + (on ? 1 : -1));
  const root = document.documentElement;
  if (waitDepth > 0 && document.querySelector('.gp')) { root.classList.add('busy'); return; } // GlassPanes: static hourglass
  if (waitDepth === 0 && waitTimer == null) { root.classList.remove('busy'); return; }
  if (waitDepth > 0 && waitTimer == null) {
    let f = 0; root.classList.add('busy');
    waitTimer = window.setInterval(() => { root.style.setProperty('--cur-wait', WAIT_FRAMES[f++ % WAIT_FRAMES.length]); }, 90);
  } else if (waitDepth === 0 && waitTimer != null) {
    clearInterval(waitTimer); waitTimer = null; root.classList.remove('busy');
  }
}
