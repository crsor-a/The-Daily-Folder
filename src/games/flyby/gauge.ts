// The clock: a strip of water in a brass-ended gauge, with a red and white float on a fishing line riding along it. Five stretches to a catch, fifteen marks to a stretch, one mark a second.
// The water is a row of springs, so the float really rocks it: it plops in, drags a wake when it's reeled, and gets nibbled at when time is nearly up. Drawn on a canvas; no React here.
const DOT = 3.5, TAU = Math.PI * 2, /** How far the float's antenna stands up. */ TIP = 17;
export interface Ride { /** Where the float should be, in stretches: 0 to 5. */ at: number; /** Whether the clock is running. */ live: boolean; /** Seconds left, when it is. */ left: number }
/** What the water looks like in the morning, the afternoon and at midnight: its top, its bottom, and the light lying on it. */
const WATER = [['#2f7378', '#12444c', '#bfe6df'], ['#2b6a72', '#143d49', '#ffdca3'], ['#1d3a55', '#0b1b2e', '#c9d8ff']];

export class Gauge {
  private n = 2; private y = new Float32Array(2); private v = new Float32Array(2); private x = -1; private vx = 0; private lift = 0; private vl = 0; private lean = 0; private vlean = 0; private pull = 0; private t = 0; private nib = 0; private drops: { x: number; y: number; vx: number; vy: number }[] = []; private level = -1; private air = 0;
  constructor(readonly calm: boolean) {}
  /** The float is thrown in afresh: a new catch, or coming back. */
  cast() { this.x = -1; }
  /** Something was handed in: the line snaps tight for a moment. */
  tug() { this.pull = 1; if (!this.calm) { this.vl -= 90; this.vlean += 5; } }
  private poke(x: number, w: number, much: number) { const i0 = Math.max(1, Math.floor((x - w) / DOT)), i1 = Math.min(this.n - 2, Math.ceil((x + w) / DOT)); for (let i = i0; i <= i1; i++) this.v[i] += much * Math.cos(((i * DOT - x) / w) * 1.5); }
  private splash(x: number, much: number) { if (this.calm) return; this.poke(x, 9, much * 60); for (let i = 0; i < 9 * much; i++) this.drops.push({ x: x + (Math.random() - 0.5) * 8, y: 0, vx: (Math.random() - 0.5) * 70, vy: -40 - Math.random() * 90 * much }); }

  /** c is scaled to CSS pixels. w, h: the whole canvas. The water fills it down to `foot`; the marks are under that. */
  draw(c: CanvasRenderingContext2D, w: number, h: number, foot: number, dt: number, level: number, r: Ride) {
    dt = Math.min(0.05, dt); this.t += dt; const n = Math.max(8, Math.ceil(w / DOT) + 1); if (n !== this.n) { this.n = n; this.y = new Float32Array(n); this.v = new Float32Array(n); }
    if (level !== this.level) { this.level = level; this.x = -1; } const rest = foot * 0.52, each = w / 5, inset = 16, to = Math.min(w - 13, inset + (r.at / 5) * (w - inset * 2 + 4));
    // The float: thrown in from above, then always pulled towards where the clock is
    if (this.x < 0) { this.x = to; this.vx = 0; this.lift = this.calm ? 0 : -46; this.vl = 0; this.lean = 0.5; this.air = 1; }
    const far = to - this.x, was = this.x; if (this.calm) this.x = to; else { const reel = Math.abs(far) > 5; this.vx += (far * (reel ? 26 : 60) - this.vx * (reel ? 9 : 16)) * dt; this.x += this.vx * dt; if (Math.abs(this.vx) > 26) { this.poke(this.x - Math.sign(this.vx) * 5, 7, -Math.abs(this.vx) * 0.32); this.pull = Math.max(this.pull, Math.min(1, Math.abs(this.vx) / 130)); } }
    if (this.air) { this.vl += 520 * dt; this.lift += this.vl * dt; if (this.lift >= 0) { this.air = 0; this.lift = 0; this.splash(this.x, Math.min(1.2, this.vl / 170)); this.vl *= 0.25; } }
    else if (!this.calm) { const s = this.y[Math.min(n - 1, Math.max(0, Math.round(this.x / DOT)))]; this.vl += ((s - this.lift) * 210 - this.vl * 9) * dt; this.lift += this.vl * dt; }
    if (r.live && r.left < 4 && !this.calm) { this.nib -= dt; if (this.nib <= 0) { this.nib = r.left < 2 ? 0.36 : 0.62; this.vl += 105; this.vlean += (Math.random() - 0.5) * 7; this.poke(this.x, 8, 34); } } else this.nib = 0.1;
    this.vlean += (-this.lean * 70 - this.vlean * 6 + (this.x - was) * 4) * dt * (this.calm ? 0 : 1); this.lean += this.vlean * dt; this.pull = Math.max(0, this.pull - dt * 1.3);
    // The water
    if (!this.calm) for (let k = 0; k < 2; k++) { const d = dt / 2; for (let i = 0; i < n; i++) { const a = this.y[Math.max(0, i - 1)], b = this.y[Math.min(n - 1, i + 1)]; this.v[i] += ((a + b - 2 * this.y[i]) * 820 - this.y[i] * 26 - this.v[i] * 1.5) * d; } for (let i = 0; i < n; i++) this.y[i] = Math.max(-7, Math.min(7, this.y[i] + this.v[i] * d)); }
    const calm = this.calm, t = this.t, top = (x: number) => { const i = Math.min(n - 1.001, Math.max(0, x / DOT)), a = Math.floor(i), f = i - a; return rest + this.y[a] * (1 - f) + this.y[a + 1] * f + (calm ? 0 : Math.sin(x * 0.052 + t * 1.9) * 0.8 + Math.sin(x * 0.021 - t * 1.1) * 0.9); };
    const [hi, lo, shine] = WATER[Math.max(0, Math.min(2, level))]; c.clearRect(0, 0, w, h); c.save(); c.beginPath(); c.roundRect(0, 0, w, foot, 5); c.clip();
    const back = c.createLinearGradient(0, 0, 0, foot); back.addColorStop(0, '#0d1c1d'); back.addColorStop(1, '#1d3231'); c.fillStyle = back; c.fillRect(0, 0, w, foot);
    const edge = () => { c.beginPath(); c.moveTo(0, top(0)); for (let x = DOT; x <= w + DOT; x += DOT) c.lineTo(x, top(x)); }; edge(); c.lineTo(w, foot); c.lineTo(0, foot); c.closePath(); const g = c.createLinearGradient(0, rest - 4, 0, foot); g.addColorStop(0, hi); g.addColorStop(1, lo); c.fillStyle = g; c.fill();
    edge(); c.strokeStyle = shine; c.globalAlpha = 0.75; c.lineWidth = 1.1; c.stroke(); c.globalAlpha = 1;
    // Where one stretch ends and the next begins
    c.fillStyle = 'rgb(255 244 214 / .38)'; for (let i = 1; i < 5; i++) c.fillRect(Math.round(i * each) - 0.5, 0, 1, foot);
    // The line, from the ring at the left end. Slack, it lies on the water; pulled, it's straight
    const fx = this.x, fy = top(fx) + this.lift - (this.air ? 0 : this.y[Math.min(n - 1, Math.max(0, Math.round(fx / DOT)))]), ex = fx + Math.sin(this.lean) * TIP, ey = fy - Math.cos(this.lean) * TIP, tight = this.air ? 0.7 : this.pull; c.beginPath(); c.moveTo(0, 3);
    for (let i = 1; i <= 26; i++) { const k = i / 26, x = ex * k, taut = 3 + (ey - 3) * k, drop = 3 + (1 - Math.exp(-k * 9)) * (top(x) - 4), end = Math.max(0, (k - 0.86) / 0.14), slack = drop * (1 - end) + ey * end; c.lineTo(x, slack + (taut - slack) * tight + (tight > 0.1 && !calm ? Math.sin(k * Math.PI) * Math.sin(t * 60) * tight : 0)); }
    c.strokeStyle = 'rgb(6 20 20 / .55)'; c.lineWidth = 2.2; c.stroke(); c.strokeStyle = '#fbf3df'; c.lineWidth = 1; c.stroke();
    // The float
    c.save(); c.translate(fx, fy); c.rotate(this.lean * 0.5); const ball = 7.6; c.strokeStyle = '#e9c46a'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -TIP); c.lineTo(0, 13); c.stroke(); c.beginPath(); c.arc(0, 0, ball, 0, TAU); c.fillStyle = '#fbf6ea'; c.fill(); c.beginPath(); c.arc(0, 0, ball, Math.PI, TAU); c.closePath(); c.fillStyle = '#df2f1f'; c.fill(); c.fillStyle = '#2a1512'; c.fillRect(-ball, -0.6, ball * 2, 1.2); c.beginPath(); c.arc(-2.6, -3, 1.8, 0, TAU); c.fillStyle = 'rgb(255 255 255 / .8)'; c.fill(); c.beginPath(); c.arc(0, -TIP, 1.9, 0, TAU); c.fillStyle = '#df2f1f'; c.fill(); c.restore();
    // Water in front of its foot, so it sits in the water and not on it
    c.save(); c.beginPath(); c.moveTo(fx - 14, top(fx - 14) + 3); for (let x = fx - 14; x <= fx + 14; x += 3.5) c.lineTo(x, top(x) + 3); c.lineTo(fx + 14, foot); c.lineTo(fx - 14, foot); c.closePath(); c.globalAlpha = 0.62; c.fillStyle = g; c.fill(); c.restore();
    c.fillStyle = shine; for (const p of this.drops) { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.beginPath(); c.arc(p.x, rest + p.y, 1.1, 0, TAU); c.fill(); } this.drops = this.drops.filter((p) => p.y < 6);
    // Glass over it all
    const glass = c.createLinearGradient(0, 0, 0, foot); glass.addColorStop(0, 'rgb(255 255 255 / .3)'); glass.addColorStop(0.16, 'rgb(255 255 255 / .05)'); glass.addColorStop(0.8, 'rgb(0 0 0 / 0)'); glass.addColorStop(1, 'rgb(0 0 0 / .3)'); c.fillStyle = glass; c.fillRect(0, 0, w, foot); c.restore();
    // One mark a second, cut into the enamel under it
    c.fillStyle = '#1d4a40'; for (let i = 0; i <= 75; i++) { const x = Math.min(w - 1, Math.round((i / 75) * w)), big = i % 15 === 0, mid = i % 5 === 0; c.globalAlpha = big ? 1 : mid ? 0.75 : 0.42; c.fillRect(x - (big ? 0.5 : 0), foot + 3, big ? 1.6 : 1, big ? h - foot - 3 : mid ? (h - foot) * 0.55 : (h - foot) * 0.34); } c.globalAlpha = 1;
  }
}
