// The lettering on Flyby's banners: one alphabet made of plain strokes, like an aeroplane's tail number, drawn with different pens so no two banners look alike.
// It is ours, so every computer draws the same letters at the same widths. Nothing here knows about three.js.
//
// A letter is a few lines on a grid 10 high, y up. A point is [x, y] or [x, y, r]: r rounds that corner off, and the pen decides whether that means a curve or a straight cut.

type Point = [x: number, y: number, r?: number]; type Glyph = { w: number; s: Point[][]; /** Filled dots: [x, y]. */ d?: [number, number][] };
export interface Pen {
  /** How thick the strokes are, on the same grid as the letters. 2 is bold. */ thick: number;
  /** Corners: cut straight across like a stencil, rounded like a road sign, or left square. */ corner: 'cut' | 'round' | 'square';
  /** Leans over, as a share of its height. */ lean?: number;
  /** Little feet on the uprights, like a circus poster. */ feet?: boolean;
  /** Wider or narrower than drawn. */ wide?: number;
}
const c = 2.4;
const box: Point[] = [[0, 10, c], [6, 10, c], [6, 0, c], [0, 0, c], [0, 10, c]];   // an O; its last point is its first
export const GLYPHS: Record<string, Glyph> = {
  A: { w: 6.6, s: [[[0, 0], [2.7, 10], [3.9, 10], [6.6, 0]], [[1.0, 3], [5.6, 3]]] },
  B: { w: 6, s: [[[0, 5.3], [0, 10], [5.4, 10, 1.7], [5.4, 5.3, 1.7], [0, 5.3], [6, 5.3, 1.9], [6, 0, 1.9], [0, 0], [0, 5.3]]] },
  C: { w: 6, s: [[[6, 7.3], [6, 10, c], [0, 10, c], [0, 0, c], [6, 0, c], [6, 2.7]]] },
  D: { w: 6, s: [[[0, 5], [0, 10], [6, 10, 2.9], [6, 0, 2.9], [0, 0], [0, 5]]] },
  E: { w: 5.4, s: [[[5.4, 10], [0, 10], [0, 0], [5.4, 0]], [[0, 5.1], [4.6, 5.1]]] },
  F: { w: 5.2, s: [[[5.2, 10], [0, 10], [0, 0]], [[0, 5], [4.4, 5]]] },
  G: { w: 6.2, s: [[[6.2, 7.5], [6.2, 10, c], [0, 10, c], [0, 0, c], [6.2, 0, c], [6.2, 4.7], [3.5, 4.7]]] },
  H: { w: 6, s: [[[0, 0], [0, 10]], [[6, 0], [6, 10]], [[0, 5], [6, 5]]] },
  I: { w: 0, s: [[[0, 0], [0, 10]]] },
  J: { w: 5.2, s: [[[5.2, 10], [5.2, 0, c], [0, 0, c], [0, 3]]] },
  K: { w: 6, s: [[[0, 0], [0, 10]], [[6, 10], [0.2, 4.2]], [[2, 6], [6, 0]]] },
  L: { w: 5, s: [[[0, 10], [0, 0], [5, 0]]] },
  M: { w: 7.6, s: [[[0, 0], [0, 10], [3.8, 3.4], [7.6, 10], [7.6, 0]]] },
  N: { w: 6.2, s: [[[0, 0], [0, 10], [6.2, 0], [6.2, 10]]] },
  O: { w: 6, s: [box] },
  P: { w: 5.8, s: [[[0, 0], [0, 10], [5.8, 10, 2.1], [5.8, 4.4, 2.1], [0, 4.4]]] },
  Q: { w: 6, s: [box, [[3.4, 3], [6.6, -0.8]]] },
  R: { w: 6, s: [[[0, 0], [0, 10], [5.8, 10, 2], [5.8, 4.7, 2], [0, 4.7]], [[2.8, 4.7], [6, 0]]] },
  S: { w: 5.8, s: [[[5.8, 7.6], [5.8, 10, c], [0, 10, c], [0, 5.1, 2], [5.8, 5.1, 2], [5.8, 0, c], [0, 0, c], [0, 2.4]]] },
  T: { w: 6.2, s: [[[0, 10], [6.2, 10]], [[3.1, 10], [3.1, 0]]] },
  U: { w: 6, s: [[[0, 10], [0, 0, 2.6], [6, 0, 2.6], [6, 10]]] },
  V: { w: 6.6, s: [[[0, 10], [2.7, 0], [3.9, 0], [6.6, 10]]] },
  W: { w: 9.2, s: [[[0, 10], [2, 0], [2.7, 0], [4.6, 8], [6.5, 0], [7.2, 0], [9.2, 10]]] },
  X: { w: 6.4, s: [[[0, 10], [6.4, 0]], [[6.4, 10], [0, 0]]] },
  Y: { w: 6.4, s: [[[0, 10], [3.2, 4.9], [6.4, 10]], [[3.2, 4.9], [3.2, 0]]] },
  Z: { w: 5.8, s: [[[0, 10], [5.8, 10], [0, 0], [5.8, 0]]] },
  0: { w: 5.4, s: [box.map(([x, y, r]) => [x * 0.9, y, r] as Point)] },
  1: { w: 3.4, s: [[[0, 7.7], [1.9, 10], [1.9, 0]], [[0.1, 0], [3.7, 0]]] },
  2: { w: 5.6, s: [[[0, 7.6], [0, 10, c], [5.6, 10, c], [5.6, 5.4, 1.6], [0, 0.4], [0, 0], [5.6, 0]]] },
  3: { w: 5.6, s: [[[0, 7.8], [0, 10, c], [5.4, 10, 2], [5.4, 5.3, 1.8], [2, 5.3]], [[4, 5.3], [5.6, 5.3, 1.6], [5.6, 0, c], [0, 0, c], [0, 2.3]]] },
  4: { w: 6, s: [[[4.4, 0], [4.4, 10], [0, 3.2], [0, 2.7], [6.2, 2.7]]] },
  5: { w: 5.6, s: [[[5.4, 10], [0.2, 10], [0, 5.7], [5.6, 5.7, c], [5.6, 0, c], [0, 0, c], [0, 2]]] },
  6: { w: 5.6, s: [[[5.4, 8], [5.4, 10, c], [0, 10, c], [0, 0, c], [5.6, 0, c], [5.6, 5.6, c], [0, 5.6]]] },
  7: { w: 5.6, s: [[[0, 10], [5.6, 10], [5.6, 9], [1.8, 0]]] },
  8: { w: 5.6, s: [[[2.8, 5.3], [0.3, 5.3, 1.8], [0.3, 10, 2], [5.3, 10, 2], [5.3, 5.3, 1.8], [2.8, 5.3]], [[2.8, 5.3], [0, 5.3, 2], [0, 0, c], [5.6, 0, c], [5.6, 5.3, 2], [2.8, 5.3]]] },
  9: { w: 5.6, s: [[[0.2, 2], [0.2, 0, c], [5.6, 0, c], [5.6, 10, c], [0, 10, c], [0, 4.4, c], [5.6, 4.4]]] },
  '.': { w: 0, s: [], d: [[0, 0.1]] }, '…': { w: 6.4, s: [], d: [[0, 0.1], [3.2, 0.1], [6.4, 0.1]] }, ':': { w: 0, s: [], d: [[0, 1.4], [0, 6.6]] },
  ',': { w: 0.6, s: [[[0.6, 0.6], [0, -2]]] }, ';': { w: 0.6, s: [[[0.6, 0.6], [0, -2]]], d: [[0.5, 6.6]] },
  '!': { w: 0, s: [[[0, 10], [0, 4]]], d: [[0, 0.1]] }, '?': { w: 5.4, s: [[[0, 7.6], [0, 10, c], [5.4, 10, c], [5.4, 5.2, c], [2.7, 5.2, 1], [2.7, 3.7]]], d: [[2.7, 0.1]] },
  "'": { w: 0, s: [[[0, 10], [0, 7.4]]] }, '"': { w: 2.6, s: [[[0, 10], [0, 7.4]], [[2.6, 10], [2.6, 7.4]]] },
  '-': { w: 3.2, s: [[[0, 4.8], [3.2, 4.8]]] }, '–': { w: 5.4, s: [[[0, 4.8], [5.4, 4.8]]] }, '+': { w: 5, s: [[[0, 4.8], [5, 4.8]], [[2.5, 2.3], [2.5, 7.3]]] }, '=': { w: 4.8, s: [[[0, 6.4], [4.8, 6.4]], [[0, 3], [4.8, 3]]] },
  '/': { w: 4.4, s: [[[0, -0.6], [4.4, 10.6]]] }, '(': { w: 1.8, s: [[[1.8, 11], [0, 8], [0, 2], [1.8, -1]]] }, ')': { w: 1.8, s: [[[0, 11], [1.8, 8], [1.8, 2], [0, -1]]] },
  '&': { w: 7, s: [[[7, 0], [1.4, 7.2], [1.4, 10, 1.4], [4.8, 10, 1.4], [4.8, 7], [0, 3.6, 1], [0, 0, 2], [4.6, 0, 1.6], [6.8, 4]]] },
  '%': { w: 7.4, s: [[[0.4, 0], [7, 10]], [[0, 10, 0.9], [2.4, 10, 0.9], [2.4, 6.8, 0.9], [0, 6.8, 0.9], [0, 10, 0.9]], [[5, 3.2, 0.9], [7.4, 3.2, 0.9], [7.4, 0, 0.9], [5, 0, 0.9], [5, 3.2, 0.9]]] },
  $: { w: 5.8, s: [[[5.8, 7.4], [5.8, 9.3, 2], [0, 9.3, 2], [0, 5, 1.8], [5.8, 5, 1.8], [5.8, 0.7, 2], [0, 0.7, 2], [0, 2.6]], [[2.9, 11.2], [2.9, -1.2]]] },
  '£': { w: 5.8, s: [[[5.6, 7.8], [5.6, 10, 2.2], [1.6, 10, 2.2], [1.6, 0], [0, 0]], [[0, 5], [4.4, 5]], [[0, 0], [5.8, 0]]] },
  '#': { w: 6.4, s: [[[2, 0], [2.6, 10]], [[4.6, 0], [5.2, 10]], [[0, 6.6], [6.6, 6.6]], [[0, 3.2], [6.4, 3.2]]] },
  '*': { w: 4, s: [[[2, 10], [2, 5.4]], [[0, 8.9], [4, 6.5]], [[4, 8.9], [0, 6.5]]] }, '°': { w: 2.4, s: [[[0, 10, 0.9], [2.4, 10, 0.9], [2.4, 7.4, 0.9], [0, 7.4, 0.9], [0, 10, 0.9]]] },
};
const ACCENTS: Record<string, Point[][]> = { '\u0301': [[[-0.8, 12.6], [1, 14.6]]], '\u0300': [[[0.8, 12.6], [-1, 14.6]]], '\u0302': [[[-1.7, 12.6], [0, 14.4], [1.7, 12.6]]], '\u0308': [[[-1.6, 13.4], [-1.55, 13.4]], [[1.6, 13.4], [1.65, 13.4]]], '\u0303': [[[-2, 12.8], [-0.7, 13.8], [0.7, 12.9], [2, 13.9]]], '\u030a': [[[-0.9, 14.6], [0.9, 14.6], [0.9, 12.8], [-0.9, 12.8], [-0.9, 14.6]]], '\u0327': [[[0, -1], [0.6, -2.6], [-0.8, -3]]] };
const SAME: Record<string, string> = { '’': "'", '‘': "'", '“': '"', '”': '"', '—': '–', Ø: 'O', Ł: 'L' };

/** A hole where a word was torn out of the cloth. */
export const TEAR = '▒';
export interface Laid { /** How wide the whole line is, on the letters' grid: from the outside of the first stroke to the outside of the last. */ wide: number; glyphs: { x: number; g: Glyph; marks: Point[][] }[]; /** Torn words, from and to. */ tears: [number, number][] }
const GAP = 2.05, SPACE = 4.7, TORN = 21, rows = (t: string) => { const s = SAME[t] ?? t, n = s.normalize('NFD'), g = GLYPHS[n[0]] ?? GLYPHS['?']; return { g, marks: [...n.slice(1)].flatMap((a) => ACCENTS[a] ?? []) }; };
const STRAIGHT = /[BDEFHIKLMNPR]/;
/** How much closer two letters sit than plain spacing would put them. */
const tuck = (a: string, b: string) => (/[AL]/.test(a) && /[TVWY]/.test(b)) || (/[TVWYF]/.test(a) && /[A.,]/.test(b)) || (/P/.test(a) && /[A.,]/.test(b)) ? 1.5 : /[.,'!:;]/.test(b) || a === "'" ? 0.35 : STRAIGHT.test(a) && STRAIGHT.test(b) ? -0.1 : 0;

/** Sets one line of a banner: capitals, with torn words as one gap however many marks were typed. */
export function lay(line: string, pen: Pen): Laid {
  const text = line.toUpperCase().replace(new RegExp(`${TEAR}+`, 'g'), TEAR).trim(), out: Laid = { wide: 0, glyphs: [], tears: [] }, k = pen.wide ?? 1, feet = pen.feet ? 0.75 : 0; let x = 0, was = '';
  for (const ch of text) {
    if (ch === ' ') { x += SPACE * k; was = ''; continue; }
    if (ch === TEAR) { x += was ? GAP : 0; out.tears.push([x, x + TORN * k]); x += TORN * k + GAP; was = ''; continue; }
    const { g, marks } = rows(ch); if (was) x += GAP + feet - tuck(was, ch) * k; out.glyphs.push({ x: x + pen.thick / 2, g, marks }); x += g.w * k + pen.thick; was = ch;
  }
  out.wide = x; return out;
}

type Brush = Pick<CanvasRenderingContext2D, 'moveTo' | 'lineTo' | 'arcTo' | 'closePath'>;
/** One line of a letter as a path, corners cut or rounded as the pen likes. */
function trace(b: Brush, p: Point[], pen: Pen, X: (x: number, y: number) => number, Y: (y: number) => number, k: number) {
  const shut = p.length > 3 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1], q = shut ? p.slice(0, -1) : p, n = q.length, at = (i: number) => q[((i % n) + n) % n];
  const near = (a: Point, z: Point, r: number): [number, number] => { const dx = (z[0] - a[0]), dy = z[1] - a[1], l = Math.hypot(dx, dy), t = Math.min(r, l * 0.5) / l; return [a[0] + dx * t, a[1] + dy * t]; };
  // A shut shape starts in the middle of its first side, so no corner is left with two loose ends
  const start: [number, number] = shut ? [(at(-1)[0] + at(0)[0]) / 2, (at(-1)[1] + at(0)[1]) / 2] : [q[0][0], q[0][1]]; b.moveTo(X(start[0], start[1]), Y(start[1]));
  for (let i = shut ? 0 : 1; i < n; i++) {
    const a = at(i), r = (a[2] ?? 0) * (pen.corner === 'square' ? 0.35 : pen.corner === 'cut' ? 0.92 : 1.05), end = !shut && i === n - 1;
    if (!r || end) { b.lineTo(X(a[0], a[1]), Y(a[1])); continue; }
    const [x0, y0] = near(a, at(i - 1), r), [x1, y1] = near(a, at(i + 1), r); b.lineTo(X(x0, y0), Y(y0)); if (pen.corner === 'cut') b.lineTo(X(x1, y1), Y(y1)); else b.arcTo(X(a[0], a[1]), Y(a[1]), X(x1, y1), Y(y1), r * k);
  }
  if (shut) b.closePath();
}

/** Draws a line of letters. x, y: the left end of the line and its foot, in the canvas's own units. high: how tall a capital is, outside to outside. extra: how much fatter to draw it, for an outline or a shadow. */
export function write(c2: CanvasRenderingContext2D, line: Laid, pen: Pen, x: number, y: number, high: number, extra = 0) {
  const u = high / (10 + pen.thick), k = pen.wide ?? 1, lean = pen.lean ?? 0, h = pen.thick / 2; c2.lineJoin = extra ? 'round' : pen.corner === 'round' ? 'round' : 'miter'; c2.miterLimit = 6; c2.lineCap = extra ? 'round' : pen.corner === 'round' ? 'round' : 'butt'; c2.lineWidth = (pen.thick + extra * 2) * u;
  const Y = (v: number) => y - (v + h) * u;
  for (const { x: gx, g, marks } of line.glyphs) {
    const X = (px: number, py: number) => x + (gx + px * k + (py + h) * lean * 0.5) * u;
    c2.save();
    // Sharp points are cut off level with the other letters, the way a sign painter would
    if (pen.corner !== 'round' && !extra) { c2.beginPath(); const far = 40, lo = -h, hi = 10 + h; const clean = g.s.every((s) => s.every((p) => p[1] >= -0.05 && p[1] <= 10.05)); if (clean) { c2.moveTo(X(-far, lo), Y(lo)); c2.lineTo(X(g.w + far, lo), Y(lo)); c2.lineTo(X(g.w + far, hi), Y(hi)); c2.lineTo(X(-far, hi), Y(hi)); if (!marks.length) c2.clip(); } }
    c2.beginPath();
    for (const s of g.s) trace(c2, stretch(s, pen, h), pen, X, Y, u);
    const mid = g.w / 2; for (const s of marks) trace(c2, s.map(([a, b2]) => [mid + a, b2] as Point), pen, X, Y, u);
    if (pen.feet) for (const s of g.s) { const n = s.length - 1; if (n > 0 && !(s[0][0] === s[n][0] && s[0][1] === s[n][1])) for (const [p, q] of [[s[0], s[1]], [s[n], s[n - 1]]]) if (Math.abs(p[1] - q[1]) > Math.abs(p[0] - q[0]) * 1.4 && (Math.abs(p[1]) < 0.05 || Math.abs(p[1] - 10) < 0.05)) feet.push([p[0], p[1]]); }
    c2.stroke();
    if (feet.length) { const w = c2.lineWidth; c2.lineWidth = (1.25 + extra * 2) * u; c2.lineCap = extra ? 'round' : 'butt'; c2.beginPath(); for (const [fx, fy] of feet) { const v = fy < 5 ? -h + 0.62 : 10 + h - 0.62; c2.moveTo(X(fx - (h + 0.95) / k, v), Y(v)); c2.lineTo(X(fx + (h + 0.95) / k, v), Y(v)); } c2.stroke(); c2.lineWidth = w; feet.length = 0; }
    for (const [dx, dy] of g.d ?? []) { const r = pen.thick * 0.56 + extra, cx = X(dx, dy), cy = Y(dy); c2.beginPath(); if (pen.corner === 'round' || extra) c2.arc(cx, cy, r * u, 0, Math.PI * 2); else c2.rect(cx - r * u, cy - r * u, r * 2 * u, r * 2 * u); c2.fill(); }
    c2.restore();
  }
}
const feet: [number, number][] = [];
/** Butt ends stop at the grid's edge; letters with open ends at the top or foot reach right out to the line the others touch. */
function stretch(s: Point[], pen: Pen, h: number): Point[] {
  if (pen.corner === 'round' || s.length < 2) return s; const n = s.length - 1; if (s[0][0] === s[n][0] && s[0][1] === s[n][1]) return s;
  const out = s.map((p) => [...p] as Point), push = (a: Point, b: Point) => { const dy = a[1] - b[1], dx = a[0] - b[0]; if (Math.abs(dy) < 1e-6) { a[0] += Math.sign(dx) * h; return; } if (a[1] < 0.05 || a[1] > 9.95) { const t = (h + 0.02) / Math.abs(dy); a[1] += dy * t; a[0] += dx * t; } };
  push(out[0], out[1]); push(out[n], out[n - 1]); return out;
}
