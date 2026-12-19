// Original GlassPanes cursors: white arrow with a black outline, hand, I-beam and the hourglass.
const svg = (w: number, h: number, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;
const CUR: Record<string, string> = {
  arrow: `${svg(20, 24, `<path d='M1 1 L1 18 L5.5 13.8 L8.6 20.8 L11.4 19.6 L8.4 12.8 L14.4 12.8Z' fill='#fff' stroke='#000' stroke-width='1.1' stroke-linejoin='round'/>`)} 1 1, default`,
  hand: `${svg(20, 24, `<path d='M6 1.5c-.9 0-1.5.6-1.5 1.5v9l-1.4-1.4c-.7-.7-1.7-.7-2.3 0-.5.6-.5 1.5 0 2.1l4.4 5.4c.8 1 2 1.6 3.3 1.6h3.4c2.2 0 3.9-1.8 3.9-4V10c0-.8-.6-1.4-1.4-1.4s-1.3.6-1.3 1.3V9.4c0-.8-.6-1.4-1.4-1.4s-1.4.6-1.4 1.4v-.5c0-.8-.6-1.3-1.3-1.3-.8 0-1.4.6-1.4 1.3V3c0-.9-.6-1.5-1.5-1.5z' fill='#fff' stroke='#000' stroke-width='1'/>`)} 6 1, pointer`,
  ibeam: `${svg(12, 22, `<path d='M2 2 h3 l1 1 l1 -1 h3 M6 3 v16 M2 20 h3 l1 -1 l1 1 h3' fill='none' stroke='#000' stroke-width='1.3'/>`)} 6 11, text`,
  wait: `${svg(20, 26, `<path d='M2 1 h16 v2 h-2 c0 6 -5 7 -5 10 c0 3 5 4 5 10 h2 v2 h-16 v-2 h2 c0 -6 5 -7 5 -10 c0 -3 -5 -4 -5 -10 h-2z' fill='#fff' stroke='#000' stroke-width='1'/><path d='M6 4 h8 c0 3 -4 5 -4 6 c0 -1 -4 -3 -4 -6z M5 22 c1 -4 5 -6 5 -7 c0 1 4 3 5 7z' fill='#d9b24a'/>`)} 10 13, wait`,
};
export function installGpCursors() {
  const root = document.documentElement.style;
  root.setProperty('--gp-cur-arrow', CUR.arrow); root.setProperty('--gp-cur-hand', CUR.hand); root.setProperty('--gp-cur-ibeam', CUR.ibeam);
  root.setProperty('--cur-wait', CUR.wait);
}
