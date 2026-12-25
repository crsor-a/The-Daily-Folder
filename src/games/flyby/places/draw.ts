// Flags and countries' shapes, drawn on a canvas. The pictures themselves are flags.json and outlines.json, made by tools/flyby/banners/make-places.py.
//
// Where they come from, with thanks. Both are in the public domain:
//   Flags: the svg-country-flags package by Hampus Nilsson (github.com/hjnilsson/country-flags), collected from Wikimedia Commons.
//   Shapes: Natural Earth (naturalearthdata.com), 1:10m, through Mike Bostock's world-atlas package (ISC).
import FLAGS from './flags.json';
import OUTLINES from './outlines.json';

/** How wide it is in thousandths of its height, then a colour and its shapes, again and again, in the order they're painted. */
type Flag = [number, ...string[]];
/** Width, height, shapes. The longer side is 1000. */
type Outline = [number, number, string];
type Ring = { circle: [x: number, y: number, r: number] } | { points: number[] };

const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%&()*+,-./:;=?[]^_`{|}~', HALF = Math.floor(ABC.length / 2);
/** Shapes are rings with a space between them. Each is a run of numbers, every point a step from the one before. A ring starting with ! is a circle: x, y, radius. */
function rings(packed: string): Ring[] {
  return packed.split(' ').map((s) => {
    const circle = s[0] === '!', n: number[] = []; let value = 0, unit = 1;
    for (let i = circle ? 1 : 0; i < s.length; i++) { const d = ABC.indexOf(s[i]); if (d >= HALF) { value += (d - HALF) * unit; unit *= HALF; } else { value += d * unit; n.push(value % 2 ? -(value + 1) / 2 : value / 2); value = 0; unit = 1; } }
    if (circle) return { circle: [n[0], n[1], n[2]] };
    for (let i = 2; i < n.length; i++) n[i] += n[i - 2];
    return { points: n };
  });
}
const read = new Map<string, Ring[]>();
const ringsOf = (packed: string) => { let r = read.get(packed); if (!r) read.set(packed, (r = rings(packed))); return r; };

type Pen = Pick<CanvasRenderingContext2D, 'save' | 'restore' | 'beginPath' | 'moveTo' | 'lineTo' | 'arc' | 'closePath' | 'fill' | 'scale' | 'translate' | 'fillStyle'>;
function paint(c: Pen, packed: string) {
  c.beginPath();
  for (const r of ringsOf(packed)) { if ('circle' in r) { const [x, y, rad] = r.circle; c.moveTo(x + rad, y); c.arc(x, y, rad, 0, Math.PI * 2); } else { const p = r.points; c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); } c.closePath(); }
  c.fill('evenodd');
}

/**
 * shape: width ÷ height. draw fills a box of w by h, from the corner at 0, 0.
 * - A flag covers all of it, in its own colours. (Nepal's isn't a rectangle, so the cloth shows beside it.)
 * - An outline is painted in whatever `fillStyle` already is, on nothing, so it takes the banner's own ink. It touches all four sides: leave your own margin.
 */
export function drawPlace(p: { code: string; as: 'flag' | 'outline' }): { shape: number; draw(c: CanvasRenderingContext2D, w: number, h: number): void } {
  if (p.as === 'flag') {
    const f = (FLAGS as unknown as Record<string, Flag>)[p.code]; if (!f) throw new Error(`Flyby has no flag for “${p.code}”.`);
    const wide = f[0] / 1000;
    return { shape: wide, draw(c, w, h) { c.save(); c.scale(w / f[0], h / 1000); for (let i = 1; i < f.length; i += 2) { c.fillStyle = `#${f[i]}`; paint(c, f[i + 1] as string); } c.restore(); } };
  }
  const o = (OUTLINES as unknown as Record<string, Outline>)[p.code]; if (!o) throw new Error(`Flyby has no outline for “${p.code}”.`);
  return { shape: o[0] / o[1], draw(c, w, h) { c.save(); c.scale(w / o[0], h / o[1]); paint(c, o[2]); c.restore(); } };
}
