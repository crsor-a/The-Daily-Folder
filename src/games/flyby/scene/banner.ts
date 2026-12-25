// A banner towed behind an aeroplane: a hundred metres of real cloth with the message on it. This file paints it, hangs it from its tow line, and makes it ripple, tear and light up. planes.ts flies it.
//
//   const cloth = new Banner(world, { job: { lines: ['FOR LAKE WILLOW'] }, design: 'float', seed: 'flyby:2026-12-25:3', calm: false });
//   cloth.hang(line, hook);  cloth.tick(t, dt);       // line: where the cloth runs, as points a set distance apart (see POINTS); hook: the aeroplane's tail
//
// What makes it readable at any hour and in any weather:
//  · every design's ink stands out from its cloth at least 5 to 1, and no edging ever comes near the letters;
//  · ripples are long and shallow, so a letter is never squeezed by more than a fifth, and full sun is held just under white so the folds still show;
//  · it carries its own lamps along both hems. They work out how dark it is and make up exactly what's missing, so it looks about the same at midnight as at noon;
//  · fog can only take so much of it. The cloth fades with the weather until about a third is gone, then its lamps hold it there.
//
// A row of ▒ in a line is a torn word: a ragged hole in the cloth, with loose threads and rags blowing in it.
import * as THREE from 'three';
import type { World } from '../../../world';
import { seeded } from '../../tickets';
import { lay, TEAR, write, type Laid, type Pen } from './lettering';
import own from './machines.json';

export interface BannerJob {
  /** One or two lines of up to 30 characters. A row of ▒ is a torn word. */ lines: string[];
  /** Draws a flag or an outline on a tall panel of its own, w × h, starting at 0, 0. The cloth under it is pale, and the brush starts loaded with dark ink. */ art?: (c: CanvasRenderingContext2D, w: number, h: number) => void;
  /** The art's width ÷ its height. */ shape?: number;
  /** A banner that has been through something: ragged tail, bites out of its hems, loose threads. */ torn?: boolean;
}
export interface Design { cloth: string[]; ink: string; trim: string[]; edge: string; pen: string; tail: string; bunting?: boolean; bulbs: string[] }
export const DESIGNS = own.banners as Record<string, Design>, PENS = own.pens as Record<string, Pen>;
/** What art is painted on, and with, unless it says otherwise. */
export const ART_CLOTH = '#f5f0e2', ART_INK = '#17191d';

// ————— how big —————
const CAP = 3.55, MOST = 87, EDGE = 0.86, CLEAR = 0.66, LEAD = 1.15, NOSE = 1.7, ART = 14, HEM = 0.6;
export interface Layout { /** Metres, from the pole to the tail. */ long: number; high: number; /** How tall a capital is. */ cap: number; lines: { laid: Laid; pen: Pen; /** Left end and foot, in metres from the top left corner. */ x: number; y: number }[]; art: { x: number; y: number; w: number; h: number } | null; edge: number }
/** Works out the size of a banner in metres: letters about 3.5 m tall, a little bigger when the message is short, and narrowed rather than shrunk when it's long. */
export function layout(job: BannerJob, design: Design): Layout {
  const pen = PENS[design.pen], unit = (p: Pen, cap: number) => cap / (10 + p.thick), lines = job.lines.map((l) => l.trim()).filter(Boolean).slice(0, 2), wide = (p: Pen, cap: number) => Math.max(0, ...lines.map((l) => lay(l, p).wide * unit(p, cap)));
  const art = job.art ? { w: ART * Math.min(2.6, Math.max(0.35, job.shape ?? 1.5)), h: ART } : null, room = art ? 60 : MOST;
  let cap = lines.length > 1 ? CAP : Math.min(4.1, Math.max(CAP, (CAP * 58) / Math.max(1, wide(pen, CAP)))), p = pen; const w0 = wide(pen, cap);
  if (w0 > room) { let k = room / w0; for (let i = 0; i < 6; i++) { p = { ...pen, wide: (pen.wide ?? 1) * Math.max(0.78, k) }; const w = wide(p, cap); if (w <= room || k < 0.78) break; k *= room / w; } }
  const text = wide(p, cap), rows = lines.length, tall = rows ? rows * cap + (rows - 1) * LEAD * (cap / CAP) + 2 * (EDGE + CLEAR) : 0, high = art ? Math.max(art.h + 2 * HEM, tall) : tall || 7, long = (art ? NOSE * 0.5 + art.w + HEM : 0) + (rows ? NOSE + text + NOSE * 0.8 : art ? 0 : 12);
  const from = (art ? NOSE * 0.5 + art.w + HEM * 0.4 : 0) + NOSE, first = (high - (rows * cap + (rows - 1) * LEAD * (cap / CAP))) / 2 + cap;
  return { long, high, cap, edge: EDGE, art: art && { x: NOSE * 0.5, y: (high - art.h) / 2, w: art.w, h: art.h }, lines: lines.map((l, i) => { const laid = lay(l, p); return { laid, pen: p, x: from + (text - laid.wide * unit(p, cap)) / 2, y: first + i * (cap + LEAD * (cap / CAP)) }; }) };
}
/** Holes, in metres from the top left corner: x from and to, y from and to. */
export const holes = (l: Layout): [number, number, number, number][] => l.lines.flatMap(({ laid, pen, x, y }) => { const u = l.cap / (10 + pen.thick); return laid.tears.map(([a, b]) => [x + a * u, x + b * u, y - l.cap - 0.42, y + 0.42] as [number, number, number, number]); });

// ————— colours that can be told apart —————
export const linear = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [16, 8, 0].map((s) => { const v = ((n >> s) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as [number, number, number]; };
const light = (hex: string) => { const [r, g, b] = linear(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** How well a design's letters stand out from the worst of its cloth: 1 is invisible, 21 is black on white. */
export const contrast = (d: Pick<Design, 'cloth' | 'ink'>) => Math.min(...d.cloth.map((c) => { const a = light(c), b = light(d.ink); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }));

/** Tonight's order of designs: no two of the fifteen are the same. */
export function designs(seed: string, n = 15): string[] { const r = seeded(`${seed}:banners`), a = Object.keys(DESIGNS); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return Array.from({ length: n }, (_, i) => a[i % a.length]); }

// ————— painting —————
type C2 = CanvasRenderingContext2D;
const poly = (c: C2, p: [number, number][]) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
/** The edging. Everything it draws stays within `e` of the hems. All sizes in metres. */
function edging(c: C2, d: Design, L: number, H: number, e: number, r: () => number) {
  const [a, b = d.ink, z = a] = d.trim, both = (f: (y: (v: number) => number) => void) => { f((v) => v); f((v) => H - v); }, bar = (y: (v: number) => number, v0: number, v1: number, x0 = 0, x1 = L) => c.fillRect(x0, Math.min(y(v0), y(v1)), x1 - x0, Math.abs(y(v1) - y(v0)));
  const ends = (w: number) => { c.fillRect(0, 0, w, H); c.fillRect(L - w, 0, w, H); };
  switch (d.edge) {
    case 'airmail': both((y) => { for (let x = -1, i = 0; x < L + 1; x += 1.15, i++) { if (i % 2) continue; c.fillStyle = i % 4 ? b : a; poly(c, [[x, y(0)], [x + 1.15, y(0)], [x + 1.15 + 0.5, y(e * 0.72)], [x + 0.5, y(e * 0.72)]]); } }); break;
    case 'band': both((y) => { d.trim.forEach((t, i) => { c.fillStyle = t; const w = (e * 0.8) / d.trim.length; bar(y, i * w, (i + 1) * w); }); }); c.fillStyle = a; ends(0.4); break;
    case 'double': c.fillStyle = a; both((y) => { bar(y, 0.14, 0.42); bar(y, 0.56, 0.66); }); c.fillRect(0.14, 0.14, 0.28, H - 0.28); c.fillRect(L - 0.42, 0.14, 0.28, H - 0.28); break;
    case 'hazard': both((y) => { c.fillStyle = a; for (let x = -1; x < L + 1; x += 1.7) poly(c, [[x, y(0)], [x + 0.85, y(0)], [x + 0.85 + 0.8, y(e * 0.8)], [x + 0.8, y(e * 0.8)]]); }); break;
    case 'gingham': both((y) => { const s = e / 3; for (let i = 0; i * s < L; i++) for (let j = 0; j < 3; j++) { const k = (i % 2) + (j % 2); if (!k) continue; c.globalAlpha = k === 2 ? 1 : 0.5; c.fillStyle = a; bar(y, j * s, (j + 1) * s, i * s, (i + 1) * s); } c.globalAlpha = 1; }); break;
    case 'scallop': both((y) => { for (let x = 0, i = 0; x < L; x += 1.5, i++) { c.fillStyle = i % 2 ? a : b; c.beginPath(); c.ellipse(x + 0.75, y(0), 0.75, e * 0.92, 0, 0, Math.PI * 2); c.fill(); } }); break;
    case 'dots': c.fillStyle = a; both((y) => { bar(y, 0, 0.16); for (let x = 0.7; x < L; x += 1.05) { c.beginPath(); c.arc(x, y(0.5), 0.22, 0, 7); c.fill(); } }); break;
    case 'chequers': c.fillStyle = a; both((y) => { const s = 0.4; for (let i = 0; i * s < L; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) bar(y, j * s, (j + 1) * s, i * s, (i + 1) * s); }); { const s = H / Math.round(H / 0.4); for (let i = 0; i < 3; i++) for (let j = 0; j * s < H - 0.01; j++) if ((i + j) % 2) c.fillRect(L - (i + 1) * 0.4, j * s, 0.4, s); } break;
    case 'ruler': c.fillStyle = a; both((y) => { bar(y, 0, 0.1); for (let x = 0.5, i = 0; x < L; x += 0.5, i++) bar(y, 0, i % 4 === 0 ? e * 0.86 : 0.45, x, x + 0.12); }); c.fillStyle = b; c.fillRect(0, 0, 0.5, H); break;
    case 'scales': both((y) => { for (let k = 1; k >= 0; k--) for (let x = -0.6 + k * 0.55, i = 0; x < L; x += 1.1, i++) { c.fillStyle = k ? a : b; c.beginPath(); c.ellipse(x + 0.55, y(0), 0.56, k ? e * 0.9 : e * 0.55, 0, 0, 7); c.fill(); } }); void z; break;
    case 'stitch': c.strokeStyle = a; c.lineWidth = 0.13; c.setLineDash([0.55, 0.32]); both((y) => { c.beginPath(); c.moveTo(0.3, y(0.4)); c.lineTo(L - 0.3, y(0.4)); c.stroke(); }); c.setLineDash([]); break;
    default: c.fillStyle = a; both((y) => bar(y, 0.24, 0.36)); void r;
  }
}
/** Paints the whole banner. The canvas is in metres when it starts: the caller has scaled it. */
export function paint(c: C2, job: BannerJob, d: Design, l: Layout, seed: string) {
  const r = seeded(`${seed}:paint`), { long: L, high: H } = l, plain = job.art && !l.lines.length; c.fillStyle = plain ? ART_CLOTH : d.cloth[0]; c.fillRect(0, 0, L, H);
  // Cloth is joined from widths of sheet, and no two came off quite the same roll
  const sheets: number[] = [0]; while (sheets[sheets.length - 1] < L) sheets.push(sheets[sheets.length - 1] + (d.cloth.length > 1 ? 2.2 + r() * 2.8 : 5.4));
  if (!plain) for (let i = 0; i < sheets.length - 1; i++) { const w = sheets[i + 1] - sheets[i], rows = d.cloth.length > 2 && d.edge === 'stitch' ? 3 : 1; for (let j = 0; j < rows; j++) { c.fillStyle = d.cloth[Math.floor(r() * d.cloth.length)]; c.fillRect(sheets[i], (j * H) / rows, w + 0.02, H / rows + 0.02); } }
  if (d.edge === 'stitch' && !plain) { c.strokeStyle = d.trim[0]; c.globalAlpha = 0.55; c.lineWidth = 0.07; c.setLineDash([0.3, 0.22]); c.beginPath(); for (const x of sheets.slice(1, -1)) { c.moveTo(x, 0.4); c.lineTo(x, H - 0.4); } c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  else { c.globalAlpha = 0.1; c.fillStyle = '#000'; for (const x of sheets.slice(1, -1)) c.fillRect(x - 0.035, 0, 0.07, H); c.globalAlpha = 1; }
  if (plain) { c.fillStyle = d.ink; for (const y of [0, H - 0.22]) c.fillRect(0, y, L, 0.22); } else edging(c, d, L, H, l.edge, r);
  if (l.art && job.art) { const a = l.art; if (!plain) { c.fillStyle = ART_CLOTH; c.fillRect(a.x, a.y, a.w, a.h); } c.save(); c.beginPath(); c.rect(a.x, a.y, a.w, a.h); c.clip(); c.translate(a.x, a.y); c.scale(a.h / 700, a.h / 700); c.fillStyle = c.strokeStyle = ART_INK; c.lineWidth = 14; c.lineJoin = c.lineCap = 'round'; job.art(c, (a.w / a.h) * 700, 700); c.restore(); }
  // The sleeve the pole goes through, and brass eyes down the hems
  c.fillStyle = '#000'; c.globalAlpha = 0.16; c.fillRect(0, 0, 0.32, H); c.globalAlpha = 1;
  c.fillStyle = c.strokeStyle = d.ink; for (const { laid, pen, x, y } of l.lines) { c.save(); write(c, laid, pen, x, y, l.cap); c.restore(); }
  c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; const rag = (n: number, f: (k: number) => [number, number], rough: number): [number, number][] => { let w = 0; return Array.from({ length: n }, (_, i) => { const [px, py] = f(i / (n - 1)); w = w * 0.6 + (r() - 0.5) * rough; return [px + w + (r() - 0.5) * rough * 0.7, py + (r() - 0.5) * rough * 0.5]; }); };
  for (const [x0, x1, y0, y1] of holes(l)) {
    const w = x1 - x0, h = y1 - y0, top = rag(Math.round(w * 4), (k) => [x0 + k * w, y0 + 0.35 * Math.sin(k * 9 + r()) * r()], 0.7), right = rag(Math.round(h * 5), (k) => [x1 + 0.1, y0 + k * h], 0.55), foot = rag(Math.round(w * 4), (k) => [x1 - k * w, y1 - 0.35 * r()], 0.7), left = rag(Math.round(h * 5), (k) => [x0 - 0.1, y1 - k * h], 0.55); poly(c, [...top, ...right, ...foot, ...left]);
    // Splits running off from the corners, along the weave
    for (let i = 0; i < 7; i++) { const side = r() < 0.5 ? x0 : x1, out = side === x0 ? -1 : 1, y = y0 + r() * h, len = 0.25 + r() * 0.5; poly(c, [[side - out * 0.3, y - 0.13], [side + out * len, y + (r() - 0.5) * 0.1], [side - out * 0.3, y + 0.13]]); }
  }
  if (job.torn) { for (const top of [true, false]) for (let i = 0; i < 5; i++) { const x = 3 + r() * (L - 5), w = 0.5 + r() * 1.3, dep = 0.25 + r() * (l.edge * 0.75); poly(c, [[x - w / 2, top ? -0.1 : H + 0.1], ...rag(7, (k) => [x - w / 2 + k * w, top ? dep * Math.sin(k * 3.1) : H - dep * Math.sin(k * 3.1)], 0.2), [x + w / 2, top ? -0.1 : H + 0.1]]); } poly(c, [[L + 1, -1], ...rag(Math.round(H * 5), (k) => [L - 0.3 - 0.5 * r(), k * H], 0.8), [L + 1, H + 1]]); }
  c.restore();
  // Frayed ends left standing round the holes
  c.strokeStyle = d.cloth[0]; c.lineWidth = 0.05; c.lineCap = 'round'; for (const [x0, x1, y0, y1] of holes(l)) for (let i = 0; i < 46; i++) { const q = r(), a = r() < 0.35 ? [x0 + r() * (x1 - x0), y0, 0, 1] : r() < 0.5 ? [x0 + r() * (x1 - x0), y1, 0, -1] : [q < 0.5 ? x0 : x1, y0 + r() * (y1 - y0), q < 0.5 ? 1 : -1, 0], n = 0.2 + r() * 0.5; c.beginPath(); c.moveTo(a[0] - a[2] * 0.25, a[1] - a[3] * 0.25); c.quadraticCurveTo(a[0] + a[2] * n * 0.5 + 0.1, a[1] + a[3] * n * 0.5, a[0] + a[2] * n + r() * 0.35, a[1] + a[3] * n + (r() - 0.5) * 0.2); c.stroke(); }
}

// ————— the cloth —————
/** How many points carry the banner's line, how far ahead of the cloth they start, and how much further than its tail they go. */
export const POINTS = 44, AHEAD = 6, PAST = 5;
const MOVE = /* glsl */`
  uniform float uClock, uLong, uHigh, uCalm, uSnap;
  // How far the cloth stands off its line (x) and how far it has risen or sagged (y), s metres back from the pole and v above the middle. Every wave runs from the pole to the tail and grows on the way.
  vec2 blown(float s, float v) {
    float grow = 1. - exp(-max(s, 0.) / 20.), t = uClock, k = mix(1., .45, uCalm), late = smoothstep(uLong - 9., uLong, s);
    float a = .50 * grow * sin(.42 * s - 3.4 * t + .05 * v), b = .15 * (.25 + grow) * sin(1.13 * s - 9.4 * t + 1.7 + .17 * v), c = .040 * (.4 + grow) * sin(2.9 * s - 22. * t + .55 * v + .8 * sin(.31 * s + 1.7 * t));
    float d = .10 * late * sin(2.2 * s - 19. * t - .5 * v), e = s - uSnap, snap = .32 * exp(-e * e * .11) * sin(e * 1.05 + .2 * v) * smoothstep(0., 14., uSnap) * step(0., uSnap);
    float lean = .035 * v * grow * sin(.23 * s - 1.9 * t);
    return k * vec2(a + b + c + d + snap + lean, .22 * grow * sin(.19 * s - 1.35 * t) + .05 * late * v * sin(1.3 * s - 11. * t)) - vec2(0., .9 * grow * s / uLong);
  }`;
const VERTEX = /* glsl */`
  in vec4 aA, aB; in vec4 aC; uniform vec4 uLine[${POINTS}]; uniform float uStep, uTall; uniform vec3 uHook; uniform vec4 uTex;
  out vec3 vP, vT, vUp, vN; out vec4 vA; out vec4 vC; out vec2 vS; flat out int vK;
  ${MOVE}
  vec3 along(float s, out vec3 T) {
    float f = clamp((s + ${AHEAD.toFixed(1)}) / uStep, 0., ${(POINTS - 1.001).toFixed(3)}); int i = int(f); f -= float(i); vec3 b = uLine[i].xyz, c = uLine[i + 1].xyz, a = i > 0 ? uLine[i - 1].xyz : b * 2. - c, d = i < ${POINTS - 2} ? uLine[i + 2].xyz : c * 2. - b;
    vec3 p1 = c - a, p2 = 2. * a - 5. * b + 4. * c - d, p3 = 3. * b - a - 3. * c + d; T = normalize(p1 + 2. * p2 * f + 3. * p3 * f * f); return b + .5 * (p1 * f + p2 * f * f + p3 * f * f * f);
  }
  vec3 cloth(float s, float v, out vec3 T, out vec3 U, out vec3 N) { vec3 p = along(s, T); U = normalize(vec3(0., 1., 0.) - T * T.y); N = cross(T, U); vec2 w = blown(s, v); return p + U * (v + w.y) + N * w.x; }
  vec3 wide(vec3 p, vec3 dir, float half_, float side) { vec3 to = cameraPosition - p; float px = 1.35 * length(to) / (projectionMatrix[1][1] * uTall); vec3 e = normalize(cross(dir, to)); return p + e * side * max(half_, px); }
  void main() {
    vec3 T, U, N, p; vK = int(aA.x + .5); vC = aC; vS = vec2(0.);
    if (vK == 0) { p = cloth(aA.y, aA.z, T, U, N); vA = vec4(aA.y, aA.z, aA.y / uLong, aA.z / uHigh + .5); }
    else if (vK == 1) {   // a strip held at one end: thread, rag, streamer, pennant, bunting. aA: s, v, how far down it. aB: side × half width, length, how much it hangs, its own number
      vec3 root = cloth(aA.y, aA.z, T, U, N); float u = aA.w, L = aB.y, t = uClock * mix(1., .6, uCalm), n = aB.w; vec3 D = normalize(T * (1. - aB.z * .8) - U * aB.z), W = normalize(cross(N, D));
      float q = 5.5 * u * max(1., L * .45) - t * 15. + n, amp = u * min(.32 * L, .55) * mix(1., .5, uCalm); vec3 at = root + D * L * u + N * amp * sin(q) + U * amp * .45 * sin(q * .73 + n * 2.) - U * u * u * L * .12, dir = normalize(D + (N * cos(q) * .5 + U * .3 * cos(q * .73 + n * 2.)) * min(1., amp * 3.));
      p = abs(aB.x) < .09 ? wide(at, dir, abs(aB.x), sign(aB.x)) : at + W * aB.x; vA = vec4(aA.y, aA.z, u, n); vS = vec2(aB.x, L); N = normalize(N - D * cos(q) * .55); T = D; U = W; }
    else {   // rope and pole. aA.y: which. aB.x: side, aB.y: half thickness
      int w = int(aA.y + .5); float u = aA.w, h = uHigh * .5; vec3 a, b, t1, t2, t3, apex = along(-4.6, T); float drop = 0.;
      if (w == 0) { a = uHook; b = apex; drop = .55; } else if (w == 1) { a = apex; b = cloth(0., h, t1, t2, t3); } else if (w == 2) { a = apex; b = cloth(0., -h, t1, t2, t3); } else if (w == 3) { a = apex; b = cloth(0., 0., t1, t2, t3); } else { a = cloth(0., -h - .25, t1, t2, t3); b = cloth(0., h + .25, t1, t2, t3); }
      vec3 dir = normalize(b - a); p = mix(a, b, u); p.y -= drop * sin(3.1416 * u); p += w == 0 ? vec3(0., 1., 0.) * .1 * sin(u * 9. - uClock * 21.) * sin(3.1416 * u) : vec3(0.); p = wide(p, dir, aB.y, aB.x); U = vec3(0., 1., 0.); T = dir; N = normalize(cameraPosition - p); vA = vec4(0.); }
    vP = p; vT = T; vUp = U; vN = N; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const FRAGMENT = /* glsl */`
  in vec3 vP, vT, vUp, vN; in vec4 vA; in vec4 vC; in vec2 vS; flat in int vK; uniform sampler2D uCloth; uniform vec3 uBulb[3]; uniform float uBulbs, uLamps, uGap, uWet, uShow;
  ${MOVE}
  void main() {
    vec3 v = vP - cameraPosition; float t = length(v); vec3 d = v / t, n = normalize(vN), alb = vC.rgb; float a = 1., thin = .34, px = max(fwidth(vA.x), fwidth(vA.y)), row = 9.;
    if (vK == 0) {
      vec4 q = texture(uCloth, vA.zw); a = q.a; if (a < .02) discard; alb = q.rgb / a; float e = .06, s = vA.x, y = vA.y; vec2 w0 = blown(s, y);
      float ds = (blown(s + e, y).x - w0.x) / e, dv = (blown(s, y + e).x - w0.x) / e;
      // Pulls and puckers: tight creases fanning from the pole's corners, a gathered line at each seam, the weave close to
      float corner = exp(-s * .55), fan = sin((abs(y) + s * .35) * 6.5) * corner * .22, near = smoothstep(.05, .012, px), seam = (fract(s / 1.8) - .5) * exp(-abs(fract(s / 1.8) - .5) * 14.) * .5;
      dv += fan + (vn(vec2(s * .9, y * 1.6)) - .5) * .12; ds += seam + (vn(vec2(s * 2.1 + 9., y * .7)) - .5) * .10;
      n = normalize(vN - vT * ds - vUp * dv); alb *= 1. + near * .10 * (sin(s * 150.) * sin(y * 150.)); alb *= .96 + .08 * vn(vec2(s * .33, y * .5 + 3.)); thin = mix(.10, .36, smoothstep(.02, .5, lum(alb))); row = .5 * uHigh - .3 - abs(y);
    } else if (vK == 2) thin = 0.;
    vec3 flat_ = normalize(cross(vT, vUp)); if (dot(n, d) > 0.) n = -n; if (dot(flat_, n) < 0.) flat_ = -flat_; alb *= .86 - .19 * uWet;
    vec3 key = uKeyE * uKeyVis, front = shIrradiance(n) + key * max(dot(n, uKeyDir), 0.), back = shIrradiance(-n) + key * max(-dot(n, uKeyDir), 0.), own = (front + back * thin * mix(vec3(1.), alb * 1.3, .6)) * .3183;
    // A camera can't hold white cloth in full sun and the folds in it as well. So the light is measured against what a flat sheet would get: the sheet is held just under white, and its folds are drawn a little deeper
    float had = lum(own) * .9, level = max(lum((shIrradiance(flat_) + key * (max(dot(flat_, uKeyDir), 0.) + thin * max(-dot(flat_, uKeyDir), 0.))) * .3183), 1e-5), fold = clamp(lum(own) / level, .2, 1.8), held = level / pow(1. + pow(level / .98, 3.), .3333); own *= held / level * (1. + .36 * tanh((fold - 1.) * 5.2)) / max(fold, .2);
    // Its own lamps, down both hems, make up whatever the sky isn't giving
    vec3 bare = throughAir(vec3(0.), cameraPosition, vP), full = throughAir(vec3(1.), cameraPosition, vP); float clear = clamp(lum(full - bare), 0., 1.), have = had, need = clamp(uLamps * max(1. - smoothstep(.22, .66, have), .8 * smoothstep(.72, .3, clear)), 0., 1.);
    float hem = exp(-max(row, 0.) * .5), h2 = (vA.y > 0. ? 1. : 0.), x = vA.x / uGap + .5 * h2, id = floor(x), off = (fract(x) - .5) * uGap; vec3 tint = uBulb[int(mod(id + h2, uBulbs))];
    float flood = max(.80 - have * .8, 0.) * (.82 + .38 * hem) * (vK == 0 ? 1. : .8); vec3 warm = mix(vec3(1., .95, .87), tint, .35) * uLampTone; vec3 col = alb * (own + warm * flood * need);
    if (vK == 0) { float r2 = off * off + row * row, r = max(.13, px * .75), spot = exp(-r2 / (r * r)) * (.13 * .13) / (r * r); col += tint * uLampTone * need * (alb * .55 * exp(-sqrt(r2) * 2.1) + spot * 16.); }
    // The air takes its share, but never more than the lamps can give back
    vec3 air = throughAir(col, cameraPosition, vP); float hold = .92 * smoothstep(1., .5, clear) * uLamps; col = mix(air, col, hold);
    outColor = vec4(col * a, a);
  }`;
// The glow round it when the air is thick: a soft band a little bigger than the cloth
const HALO_V = /* glsl */`in vec4 aA; uniform vec4 uLine[${POINTS}]; uniform float uStep, uLong, uHigh; out vec3 vP; out vec2 vQ;
  void main() { float f = (aA.y + ${AHEAD.toFixed(1)}) / uStep; int i = int(clamp(f, 0., ${(POINTS - 1.001).toFixed(3)})); vP = mix(uLine[i].xyz, uLine[i + 1].xyz, f - float(i)); vP.y += aA.z; vP += normalize(vP - cameraPosition) * 1.2; vQ = aA.yz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const HALO_F = /* glsl */`in vec3 vP; in vec2 vQ; uniform float uLong, uHigh, uLamps; uniform vec3 uBulb[3];
  void main() { vec3 v = vP - cameraPosition; float t = length(v), fd = fogDepth(cameraPosition, v / t, t), thick = 1. - exp(-fd); vec2 q = vec2(max(max(-vQ.x, vQ.x - uLong), 0.), max(abs(vQ.y) - uHigh * .5, 0.)); float r = length(q); vec3 nat = shIrradiance(vec3(0., 0., 1.)) * .3183; float night = 1. - smoothstep(.15, .7, lum(nat));
    outColor = vec4(uBulb[0] * uLampTone * uLamps * (thick * mix(.07, .26, night) * (exp(-r * .8) + .35 * exp(-r * .3)) + night * .03 * exp(-r * .8)) * smoothstep(15., 3., r), 0.); }`;

export class Banner {
  readonly group = new THREE.Group(); readonly size: Layout; readonly design: Design; readonly triangles: number;
  /** 0 to 1: its lamps. They come up by themselves when it's dark or thick out; 0 turns them off altogether. */ lamps = 1;
  private u: Record<string, { value: any }>; private line: THREE.Vector4[]; private junk: { dispose(): void }[] = []; private halo: THREE.Mesh; private rand: () => number; private wait = 3; private clock: number;
  constructor(private world: World, private o: { job: BannerJob; design: string; seed: string; calm: boolean }) {
    const d = this.design = DESIGNS[o.design] ?? Object.values(DESIGNS)[0], l = this.size = layout(o.job, d); this.rand = seeded(`${o.seed}:cloth`); this.clock = this.rand() * 90; this.line = Array.from({ length: POINTS }, (_, i) => new THREE.Vector4(-i, 0, 0, 0));
    const limit = Math.min(world.gl.capabilities.maxTextureSize, 4096), k = Math.min(limit / l.long, 56), canvas = document.createElement('canvas'); canvas.width = Math.round(l.long * k); canvas.height = Math.round(l.high * k); const c = canvas.getContext('2d')!; c.scale(canvas.width / l.long, canvas.height / l.high); paint(c, o.job, d, l, o.seed);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = world.gl.capabilities.getMaxAnisotropy(); map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.premultiplyAlpha = true; this.junk.push(map);
    const bulbs = d.bulbs.map((b) => new THREE.Vector3(...linear(b))); this.u = { uCloth: { value: map }, uLine: { value: this.line }, uStep: { value: (l.long + AHEAD + PAST) / (POINTS - 1) }, uHook: { value: new THREE.Vector3() }, uClock: { value: 0 }, uLong: { value: l.long }, uHigh: { value: l.high }, uCalm: { value: o.calm ? 1 : 0 }, uSnap: { value: -1 }, uTall: { value: 700 }, uLamps: { value: 1 }, uGap: { value: 1.12 }, uBulbs: { value: bulbs.length }, uBulb: { value: [0, 1, 2].map((i) => bulbs[i % bulbs.length]) } };
    const g = this.shape(); this.triangles = g.index!.count / 3; this.junk.push(g); const skin = world.shader({ name: 'banner', uniforms: this.u, vertex: VERTEX, fragment: FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
    const mesh = new THREE.Mesh(g, skin); mesh.name = 'banner'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.weather = { shelter: false };
    const hg = this.glow(); this.junk.push(hg); this.halo = new THREE.Mesh(hg, world.shader({ name: 'banner glow', uniforms: this.u, vertex: HALO_V, fragment: HALO_F, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation })); this.halo.name = 'banner glow'; this.halo.frustumCulled = false; this.halo.renderOrder = 3; this.halo.userData.weather = { shelter: false };
    this.junk.push(skin, this.halo.material as THREE.Material); this.group.add(mesh, this.halo); this.group.name = 'banner';
  }
  private glow() { const A: number[] = [], I: number[] = [], { long: L, high: H } = this.size, n = 24; for (let i = 0; i <= n; i++) for (const e of [-1, 1]) A.push(3, -15 + ((L + 30) * i) / n, e * (H / 2 + 15), 0); for (let i = 0; i < n; i++) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(((n + 1) * 2) * 3), 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); return g; }
  private shape() {
    const A: number[] = [], B: number[] = [], C: number[] = [], I: number[] = [], { long: L, high: H } = this.size, d = this.design, r = this.rand, put = (a: number[], b: number[], c: number[]) => { A.push(...a); B.push(...b); C.push(...c, 1); return A.length / 4 - 1; };
    const nx = Math.max(8, Math.round(L * 1.5)), ny = Math.max(6, Math.round(H * 0.9)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const p = put([0, (L * i) / nx, H * (j / ny - 0.5), 0], [0, 0, 0, 0], [1, 1, 1]); if (i < nx && j < ny) { const u = p + ny + 1; I.push(p, u, p + 1, p + 1, u, u + 1); } }
    /** A strip held at (s, v): widths from root to tip, how long, how much it hangs. */
    const strip = (s: number, v: number, w0: number, w1: number, long: number, hang: number, colour: number[], cuts = 5) => { const id = r() * 40; for (let i = 0; i <= cuts; i++) { const u = i / cuts, w = w0 + (w1 - w0) * u; const p = put([1, s, v, u], [-Math.max(w, 0.012) / 2, long, hang, id], colour); put([1, s, v, u], [Math.max(w, 0.012) / 2, long, hang, id], colour); if (i < cuts) I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } };
    const cloth = linear(d.cloth[0]), trims = d.trim.map(linear), up = (y: number) => H / 2 - y;
    for (const [x0, x1, y0, y1] of holes(this.size)) { const w = x1 - x0, h = y1 - y0; for (let i = 0; i < 24; i++) strip(x0 - 0.1 + (r() < 0.6 ? 0 : r() * w * 0.75), up(y0 + r() * h), 0.05, 0.02, 0.7 + r() * 2.2, 0.1 + r() * 0.4, cloth, 5); for (let i = 0; i < 9; i++) strip(x0 + r() * w * 0.75, up(y0 + 0.1), 0.05, 0.02, 0.5 + r() * 1.5, 0.75 + r() * 0.2, cloth, 5); for (let i = 0; i < 5; i++) strip(x0 - 0.15, up(y0 + (0.12 + i * 0.19 + r() * 0.08) * h), 0.3 + r() * 0.4, 0.03, 0.8 + r() * 1.6, r() * 0.22, cloth, 5); for (let i = 0; i < 3; i++) strip(x0 + (0.15 + i * 0.27 + r() * 0.1) * w, up(y0 + 0.05), 0.35 + r() * 0.35, 0.03, 0.6 + r() * 0.9, 0.7, cloth, 4); }
    const tail = this.o.job.torn ? 'rags' : d.tail, s = L - 0.06;
    if (tail === 'streamers') for (let i = 0; i < 5; i++) strip(s, H * (0.4 - i * 0.2), 0.34, 0.2, 5.5 + r() * 3, 0.06, trims[i % trims.length], 12);
    if (tail === 'pennant') strip(s, 0, H * 0.92, 0.1, H * 0.95, 0, cloth, 9);
    if (tail === 'signals') for (let i = 0; i < 3; i++) strip(s, H * (0.33 - i * 0.33), H * 0.24, i === 1 ? H * 0.24 : 0.05, H * 0.55, 0.03, trims[i % trims.length], 6);
    if (tail === 'rags') for (let i = 0; i < 11; i++) strip(s - 0.4 * r(), H * (0.46 - i * 0.092 + (r() - 0.5) * 0.05), 0.3 + r() * 0.5, 0.05, 0.8 + r() * 2.4, r() * 0.25, linear(d.cloth[i % d.cloth.length]), 5);
    if (d.bunting && !this.o.job.torn) for (let x = 0.9, i = 0; x < L - 0.5; x += 1.45, i++) strip(x, -H / 2 + 0.04, 0.95, 0.05, 1.05, 0.93, trims[i % trims.length], 3);
    const rope = (which: number, cuts: number, half: number, colour: number[]) => { for (let i = 0; i <= cuts; i++) { const p = put([2, which, 0, i / cuts], [-1, half, 0, 0], colour); put([2, which, 0, i / cuts], [1, half, 0, 0], colour); if (i < cuts) I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } };
    rope(0, 16, 0.018, [0.12, 0.11, 0.1]); for (const w of [1, 2, 3]) rope(w, 2, 0.014, [0.12, 0.11, 0.1]); rope(4, 1, 0.055, [0.5, 0.36, 0.2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((A.length / 4) * 3), 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
  }
  /** Where the cloth runs. at(m): the point m metres back from the pole, on the line its middle follows; m starts at −AHEAD. */
  hang(at: (m: number, to: THREE.Vector4) => void, hook: THREE.Vector3) { const step = this.u.uStep.value as number; for (let i = 0; i < POINTS; i++) at(i * step - AHEAD, this.line[i]); this.u.uHook.value.copy(hook); }
  tick(_t: number, dt: number) {
    const u = this.u; this.clock += Math.min(dt, 0.1) * (this.o.calm ? 0.55 : 1); u.uClock.value = this.clock; u.uLamps.value = this.lamps; const h = this.world.canvas.height; if (h) u.uTall.value = h;
    // Every so often a gust runs down it from the pole and cracks off the tail
    if (u.uSnap.value >= 0) { u.uSnap.value += dt * 21; if (u.uSnap.value > this.size.long + 8) { u.uSnap.value = -1; this.wait = 2.5 + this.rand() * 5; } } else if (!this.o.calm && (this.wait -= dt) < 0) u.uSnap.value = 0;
  }
  dispose() { this.group.removeFromParent(); this.junk.forEach((x) => x.dispose()); }
}
export { TEAR };
