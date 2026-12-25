// Paint for Flyby's aeroplanes. Every one of tonight's forty-five has its own: a scheme, three colours and a number, painted on a flat sheet that planes.ts wraps round it block by block.
// A sheet is three views on one page, a dot to a block: from above, then from the left side and the right side (so numbers read properly on both).
import { seeded } from '../../tickets';

export const TILE = { w: 192, top: 136, side: 72, /** How far back, and how far down, the page starts, in dots from the middle. */ z: 73, y: 40 }, TILE_H = TILE.top + TILE.side * 2, ACROSS = 10;
export interface Livery { scheme: string; colours: [base: string, second: string, third: string]; number: string }
/** Base, second and third. The first is most of the aeroplane. */
const COLOURS: [string, string, string][] = [
  ['#d9301f', '#fff3da', '#1b1d24'], ['#f4b51e', '#1c2a4a', '#fdf6e3'], ['#f3ead6', '#b3261e', '#20324f'], ['#1f4e8c', '#f6d04a', '#f7f3ea'], ['#f7f4ec', '#e8641b', '#2b2b30'], ['#0f6b5c', '#f3e3b8', '#d8482b'], ['#8fd0c6', '#6d2233', '#fff7e6'], ['#e96a24', '#fbf1dc', '#26343c'],
  ['#2a2d33', '#f2c230', '#e9e4d8'], ['#7b1e2b', '#f2d9a0', '#f7f2e6'], ['#f0c7a0', '#20433b', '#b5422c'], ['#5fa8d8', '#fdf7ea', '#c8322a'], ['#f7efe0', '#2f7d4f', '#e0a526'], ['#3d2a5c', '#f29f58', '#f6ead9'], ['#c9d3d8', '#c23127', '#1f3a5c'], ['#fbe36a', '#d23c2a', '#23303a'], ['#1d3b2a', '#e8dcb4', '#d99a2b'], ['#e8748a', '#fdf3e4', '#5a1f33'],
];
export const SCHEMES = ['arrow', 'checks', 'sunburst', 'shark', 'bands', 'cheat', 'scallops', 'flames', 'stars', 'candy', 'doped', 'halves'];
/** Paint for n aeroplanes: schemes and colours each go round before any comes again, and no two share both. */
export function liveries(seed: string, n: number): Livery[] {
  const r = seeded(`${seed}:paint`), deal = <T,>(a: T[]) => { let left: T[] = []; return () => { if (!left.length) left = [...a].sort(() => 0).map((v) => [r(), v] as [number, T]).sort((p, q) => p[0] - q[0]).map((p) => p[1]); return left.pop()!; }; }, s = deal(SCHEMES), c = deal(COLOURS), seen = new Set<string>();
  return Array.from({ length: n }, () => { let scheme = s(), colours = c(); for (let i = 0; i < 6 && seen.has(scheme + colours[0]); i++) colours = c(); seen.add(scheme + colours[0]); const l = 'WQKXVYZ'[Math.floor(r() * 7)], d = 100 + Math.floor(r() * 899); return { scheme, colours, number: r() < 0.5 ? `${l}-${d}` : `${d}·${l}` }; });
}

const DOTS: Record<string, string> = { 0: '0e11315191110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c', W: '1111111515150a', Q: '0e11111115120d', K: '11121418141211', X: '11110a040a1111', V: '111111110a0a04', Y: '1111110a040404', Z: '1f01020408101f', '-': '0000000e000000', '·': '00000004000000' };
type C2 = CanvasRenderingContext2D;
/** Paints one aeroplane's page at x, y on the canvas. */
export function paintLivery(c: C2, ox: number, oy: number, l: Livery, seed: string) {
  const r = seeded(`${seed}:livery`), [a, b, d] = l.colours, W = TILE.w, mid = W / 2;
  // ——— from above: across is x, down is towards the tail ———
  const page = (x: number, y: number, w: number, h: number, f: () => void) => { c.save(); c.beginPath(); c.rect(ox + x, oy + y, w, h); c.clip(); c.translate(ox + x, oy + y); c.fillStyle = a; c.fillRect(0, 0, w, h); f(); c.restore(); }, rect = (k: string, x: number, y: number, w: number, h: number) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, poly = (k: string, p: number[][]) => { c.fillStyle = k; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  const both = (f: (s: number) => void) => { f(1); f(-1); }, wingZ = TILE.z - 28;   // where the front of most wings is
  page(0, 0, W, TILE.top, () => {
    switch (l.scheme) {
      case 'arrow': both((s) => { poly(b, [[mid + s * 18, wingZ - 6], [mid + s * 96, wingZ + 6], [mid + s * 96, wingZ + 14], [mid + s * 18, wingZ + 4]]); poly(d, [[mid + s * 18, wingZ + 6], [mid + s * 96, wingZ + 16], [mid + s * 96, wingZ + 18], [mid + s * 18, wingZ + 8]]); }); rect(b, mid - 3, 0, 6, TILE.top); break;
      case 'checks': both((s) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) rect((i + j) % 2 ? b : d, mid + s * (62 + i * 5) - (s < 0 ? 5 : 0), wingZ - 8 + j * 5, 5, 5); }); break;
      case 'sunburst': { const cx = mid, cy = wingZ + 34; for (let i = -9; i <= 9; i++) if (i % 2) { const t0 = (i - 0.5) * 0.165, t1 = (i + 0.5) * 0.165; poly(b, [[cx, cy], [cx + Math.sin(t0) * 160, cy - Math.cos(t0) * 160], [cx + Math.sin(t1) * 160, cy - Math.cos(t1) * 160]]); } for (let i = -5; i <= 5; i++) if (i % 2) poly(b, [[cx, 132], [cx + (i - 0.5) * 8, 100], [cx + (i + 0.5) * 8, 100]]); break; }
      case 'shark': both((s) => { rect(d, mid + s * 74 - (s < 0 ? 5 : 0), wingZ - 10, 5, 60); rect(b, mid + s * 80 - (s < 0 ? 16 : 0), wingZ - 10, 16, 60); }); break;
      case 'bands': both((s) => { [[30, b], [38, d], [46, b]].forEach(([x, k]) => rect(k as string, mid + s * (x as number) - (s < 0 ? 7 : 0), wingZ - 10, 7, 64)); }); break;
      case 'cheat': both((s) => { rect(b, mid + s * 66 - (s < 0 ? 30 : 0), wingZ - 10, 30, 64); rect(d, mid + s * 62 - (s < 0 ? 3 : 0), wingZ - 10, 3, 64); }); rect(b, mid - 34, 104, 68, 32); break;
      case 'scallops': both((s) => { for (let i = 0; i < 6; i++) { const x = mid + s * (16 + i * 15); poly(d, [[x - 9, wingZ - 8], [x, wingZ + 23], [x + 9, wingZ - 8]]); poly(b, [[x - 8, wingZ - 8], [x, wingZ + 20], [x + 8, wingZ - 8]]); } }); for (let i = -2; i <= 2; i++) poly(b, [[mid + i * 12 - 6, 96], [mid + i * 12, 122], [mid + i * 12 + 6, 96]]); break;
      case 'flames': both((s) => { for (let i = 0; i < 9; i++) { const x = mid + s * (12 + i * 10), n = 14 + r() * 16; poly(b, [[x - 6, wingZ - 8], [x - 2, wingZ + n * 0.6], [x + s * 3, wingZ + n], [x + 6, wingZ - 8]]); poly(d, [[x - 3, wingZ - 8], [x, wingZ + n * 0.45], [x + 3, wingZ - 8]]); } }); break;
      case 'stars': for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * TILE.top, n = r() < 0.2 ? 3 : r() < 0.5 ? 2 : 1; rect(r() < 0.75 ? b : d, Math.round(x), Math.round(y), n, n); if (n === 3) { rect(b, Math.round(x) - 1, Math.round(y) + 1, 5, 1); rect(b, Math.round(x) + 1, Math.round(y) - 1, 1, 5); } } break;
      case 'candy': for (let i = -20; i < 30; i++) if (i % 2) both((s) => poly(i % 4 === 1 ? b : d, [[mid + s * i * 8, 0], [mid + s * (i * 8 + 8), 0], [mid + s * (i * 8 + 8 + 50), TILE.top], [mid + s * (i * 8 + 50), TILE.top]])); break;
      case 'doped': c.globalAlpha = 0.16; for (let x = 0; x < W; x += 6) rect('#000', x, 0, 1, TILE.top); c.globalAlpha = 1; both((s) => rect(b, mid + s * 84 - (s < 0 ? 12 : 0), 0, 12, TILE.top)); break;
      default: rect(b, 0, 0, mid, TILE.top); for (let i = 0; i < 28; i++) if (i % 2) rect(d, mid - 2, i * 5, 4, 5);
    }
    // The number, right across one wing, when there's room for it
    if (['checks', 'cheat', 'doped', 'shark'].includes(l.scheme)) dots(c, l.number, mid + 38, wingZ + 6, l.scheme === 'checks' ? b : d === a ? b : d, 2, 24);
  });
  // ——— the two sides: nose left, then nose right ———
  for (const s of [0, 1]) page(0, TILE.top + s * TILE.side, W, TILE.side, () => {
    const Z = (dot: number) => (s ? W - (28 + dot) : 28 + dot), Y = (up: number) => TILE.y - up, band = (k: string, z0: number, z1: number, y0: number, y1: number) => rect(k, Math.min(Z(z0), Z(z1)), Y(Math.max(y0, y1)), Math.abs(z1 - z0), Math.abs(y1 - y0)), shape = (k: string, p: number[][]) => poly(k, p.map(([z, y]) => [Z(z), Y(y)]));   // z: dots back from the page's front; the middle of the aeroplane is at TILE.z. y: dots up
    const nose = TILE.z - 44, tail = TILE.z + 44;
    switch (l.scheme) {
      case 'arrow': shape(b, [[nose - 20, 5], [tail + 20, 2], [tail + 20, -1], [nose - 20, -4]]); shape(d, [[nose - 20, -5], [tail + 20, -2], [tail + 20, -3], [nose - 20, -7]]); shape(b, [[tail - 2, 10], [tail + 30, 30], [tail + 30, 22], [tail + 6, 10]]); break;
      case 'checks': for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) band((i + j) % 2 ? b : d, tail - 2 + i * 3, tail + 1 + i * 3, 4 + j * 3, 7 + j * 3); for (let i = 0; i < 3; i++) for (let j = -5; j < 5; j++) band((i + j) & 1 ? b : d, nose - 2 + i * 3, nose + 1 + i * 3, j * 3, j * 3 + 3); break;
      case 'sunburst': for (let i = 0; i < 7; i++) if (i % 2) { const t0 = i * 0.27 - 0.3, t1 = t0 + 0.27; shape(b, [[tail + 14, 2], [tail + 14 - Math.cos(t0) * 80, 2 + Math.sin(t0) * 80], [tail + 14 - Math.cos(t1) * 80, 2 + Math.sin(t1) * 80]]); } band(b, nose - 24, nose + 4, -30, 30); break;
      case 'shark': band(d, nose - 26, nose - 2, 4, 30); shape('#7d1410', [[nose - 24, -1], [nose + 14, 1], [nose + 16, -2], [nose + 10, -5], [nose - 24, -8]]); for (let i = 0; i < 6; i++) { shape('#fbf6ea', [[nose - 14 + i * 5, 0.5], [nose - 9 + i * 5, 1], [nose - 11.5 + i * 5, -3.4]]); shape('#fbf6ea', [[nose - 14 + i * 5, -7], [nose - 9 + i * 5, -6], [nose - 11.5 + i * 5, -3.2]]); } band('#fbf6ea', nose + 3, nose + 9, 4, 8); band('#15161a', nose + 4, nose + 7, 4, 7); band(b, tail, tail + 40, 8, 40); break;
      case 'bands': [[8, b], [14, d], [20, b]].forEach(([z, k]) => band(k as string, TILE.z + (z as number), TILE.z + (z as number) + 6, -30, 30)); band(b, nose - 26, nose, -30, 30); band(b, tail + 2, tail + 30, 16, 40); break;
      case 'cheat': shape(b, [[nose - 26, 1], [nose + 10, 3], [tail + 26, 6], [tail + 26, 2], [nose + 10, -2], [nose - 26, -4]]); shape(d, [[nose + 4, -3], [tail + 26, 0.8], [tail + 26, -0.4], [nose + 4, -4.4]]); band(b, tail + 4, tail + 40, 12, 40); break;
      case 'scallops': for (let j = -2; j < 3; j++) { shape(d, [[nose - 24, j * 7 + 3.5], [nose + 24, j * 7], [nose - 24, j * 7 - 3.5]]); shape(b, [[nose - 24, j * 7 + 2.8], [nose + 20, j * 7], [nose - 24, j * 7 - 2.8]]); } shape(b, [[tail - 4, 8], [tail + 30, 26], [tail + 30, 8]]); break;
      case 'flames': for (let j = -3; j < 4; j++) { const n = 26 + r() * 26; shape(b, [[nose - 24, j * 4 + 4], [nose + n * 0.5, j * 4 + 2.4], [nose + n, j * 4 + r() * 3], [nose + n * 0.4, j * 4 - 1], [nose - 24, j * 4 - 3]]); } for (let j = -2; j < 3; j++) shape(d, [[nose - 24, j * 5 + 2], [nose + 8 + r() * 10, j * 5], [nose - 24, j * 5 - 2]]); break;
      case 'stars': for (let i = 0; i < 40; i++) { const n = r() < 0.4 ? 2 : 1; rect(r() < 0.7 ? b : d, Math.round(r() * W), Math.round(r() * TILE.side), n, n); } break;
      case 'candy': for (let i = -6; i < 30; i++) if (i % 2) shape(i % 4 === 1 ? b : d, [[i * 7, 40], [i * 7 + 7, 40], [i * 7 - 33, -40], [i * 7 - 40, -40]]); break;
      case 'doped': c.globalAlpha = 0.16; for (let z = 0; z < W; z += 7) rect('#000', z, 0, 1, TILE.side); c.globalAlpha = 1; band(b, nose - 26, nose + 6, -30, 30); break;
      default: if (s) rect(b, 0, 0, W, TILE.side); band(d, tail + 2, tail + 34, 10, 40);
    }
    // The number on its side: bold, and on its own plate where the paint is busy
    const n = l.number.length * 6 - 1, x = Math.round(Z(TILE.z + 21) - n / 2), y = Y(5), busy = ['candy', 'stars', 'sunburst', 'bands', 'halves'].includes(l.scheme); if (busy) rect(a, x - 2, y - 2, n + 4, 11); dots(c, l.number, x, y, l.scheme === 'halves' && s && !busy ? a : busy && l.scheme !== 'sunburst' ? (d === a ? b : d) : ['arrow', 'cheat'].includes(l.scheme) ? '#17181c' : d, 1);
  });
}
/** Numbers and letters, five dots by seven. */
function dots(c: C2, text: string, x: number, y: number, k: string, size = 1, max = 99) { c.fillStyle = k; let at = 0; for (const ch of text) { const g = DOTS[ch] ?? DOTS['-']; if ((at + 5) * size > max * 5) break; for (let j = 0; j < 7; j++) { const row = parseInt(g.slice(j * 2, j * 2 + 2), 16); for (let i = 0; i < 5; i++) if (row & (16 >> i)) c.fillRect(x + (at + i) * size, y + j * size, size, size); } at += 6; } }
