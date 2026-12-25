// What the weather sounds like, all made live: rain on the ground, wind that rises with the gusts you can see, hail,
// night insects, thunder, and cars going by if a game has any. Quiet until the page has had a click, like every sound in a browser.
import { audio } from '../core/sound';
import { noiseBuffer } from '../games/audio';
import type { Conditions } from './conditions';

export class Ambience {
  private c: AudioContext | null = null; private out!: GainNode; private lines: Record<string, { gain: GainNode; filter: BiquadFilterNode }> = {}; private stop: AudioScheduledSourceNode[] = []; private next = 0; volume = 0.5; /** How much of close thunder gets through: 1 is all of it. Below 1, walls muffle it too. */ storm = 1; /** Cars going by (Traffic sets it): how loud, 0 to 1, how far to the right, -1 to 1, and how much higher or lower than usual they sound as they come and go. */ readonly road = { loud: 0, side: 0, pitch: 1 }; private pan: StereoPannerNode | null = null; /** Behind glass: the wind and rain are there, but muffled. */ inside = false;
  constructor(private allowed: () => boolean) {}
  private start() {
    const c = audio(); if (!c || c.state !== 'running') return false; this.c = c;
    this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination); const buf = noiseBuffer(c, 4);
    const line = (name: string, type: BiquadFilterType, f: number, q: number, rate = 1) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const filter = c.createBiquadFilter(); filter.type = type; filter.frequency.value = f; filter.Q.value = q; const gain = c.createGain(); gain.gain.value = 0; s.connect(filter).connect(gain).connect(this.out); s.start(0, Math.random() * 3); this.stop.push(s); this.lines[name] = { gain, filter }; };
    line('hiss', 'bandpass', 3000, 0.4); line('body', 'bandpass', 900, 0.5, 0.7); line('low', 'lowpass', 170, 0.6, 0.5); line('whistle', 'bandpass', 520, 7, 0.8); line('air', 'bandpass', 380, 0.7, 0.6);
    return true;
  }
  /** `night` is how dark it is, 0–1, and only on nights warm enough for insects. */
  tick(w: Conditions, gust: number, night: number, dt: number) {
    if (!this.allowed()) { if (this.c) this.out.gain.setTargetAtTime(0, this.c.currentTime, 0.1); return; }
    if (!this.c && !this.start()) return; const c = this.c!, t = c.currentTime, to = (k: string, v: number, f?: number) => { this.lines[k].gain.gain.setTargetAtTime(v, t, 0.4); if (f) this.lines[k].filter.frequency.setTargetAtTime(f, t, 0.5); };
    this.out.gain.setTargetAtTime(this.volume, t, 0.6); const calm = this.inside ? 0.3 : 1; const blow = calm * Math.min(1, (w.wind * (0.6 + gust * 0.8)) / 16);
    to('hiss', (w.rain ** 0.8 * 0.2 + w.hail * 0.09 + w.dust * 0.03) * calm * calm); to('body', w.rain ** 1.3 * 0.2 * (this.inside ? 0.6 : 1)); to('low', blow ** 1.4 * 0.75 + w.rain * 0.12); to('air', blow * 0.16, 260 + blow * 420); to('whistle', Math.max(0, blow - 0.35) ** 1.5 * 0.13, 380 + gust * 420);
    // Cars: an engine and tyres, and a long wet hiss on a soaked road
    const r = this.road, near = Math.min(1, r.loud); if (near > 0.001 && !this.pan) this.drive(c);
    if (this.pan) { const k = this.inside ? 0.12 : 1, go = (n: string, v: number, f: number) => { this.lines[n].gain.gain.setTargetAtTime(v * k, t, 0.12); this.lines[n].filter.frequency.setTargetAtTime(f, t, 0.12); }; this.pan.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, r.side)), t, 0.12); go('motor', near * 0.5, 130 * r.pitch); go('tyres', near ** 1.3 * 0.13, 620 * r.pitch); go('splash', near ** 1.3 * w.wet * 0.12, 2600 * r.pitch); }
    this.next -= dt; if (this.next > 0) return; this.next = 0.09;
    if (w.hail > 0.05) for (let i = 0; i < 3; i++) if (Math.random() < w.hail) this.tick1(t + Math.random() * 0.09, 2200 + Math.random() * 3600, 0.012, 0.05);
    if (w.rain > 0.08 && Math.random() < 0.5) this.tick1(t + Math.random() * 0.09, 700 + Math.random() * 1500, 0.03, 0.012 + 0.012 * w.rain);
    const warm = (this.inside ? 0 : 1) * night * (1 - w.rain * 3) * (1 - w.settled * 4) * (1 - w.frost * 4) * (1 - blow * 1.5); if (warm > 0.1 && Math.random() < 0.13) { const f = 4100 + Math.random() * 350; for (let i = 0; i < 3; i++) this.tick1(t + i * 0.045, f, 0.028, 0.028 * warm); }
  }
  private drive(c: AudioContext) {
    this.pan = c.createStereoPanner(); this.pan.connect(this.out); const buf = noiseBuffer(c, 4);
    for (const [name, type, f, q, rate] of [['motor', 'lowpass', 130, 0.9, 0.5], ['tyres', 'bandpass', 620, 0.6, 0.8], ['splash', 'bandpass', 2600, 0.5, 1]] as [string, BiquadFilterType, number, number, number][]) { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const filter = c.createBiquadFilter(); filter.type = type; filter.frequency.value = f; filter.Q.value = q; const gain = c.createGain(); gain.gain.value = 0; s.connect(filter).connect(gain).connect(this.pan); s.start(0, Math.random() * 3); this.stop.push(s); this.lines[name] = { gain, filter }; }
  }
  private tick1(t: number, f: number, len: number, peak: number) { const c = this.c!, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + len); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(this.out); o.start(t); o.stop(t + len + 0.02); }
  /** Goes quiet at once: paused, minimized or another tab. */
  hush() { if (this.c) this.out.gain.setTargetAtTime(0, this.c.currentTime, 0.12); }
  /** Close thunder cracks; far thunder only rolls. */
  thunder(km: number) {
    if (!this.c || !this.allowed()) return; const c = this.c, t = c.currentTime, near = Math.max(0, 1 - km / 4), len = 3.5 + Math.random() * 3 + km * 0.4, s = c.createBufferSource(); s.buffer = noiseBuffer(c, len + 0.1);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(140 + near * (this.inside && this.storm < 1 ? 500 : 2600), t); f.frequency.exponentialRampToValueAtTime(75, t + len * 0.55); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 + near * 1.1, t + 0.03 + (1 - near) * 0.6);
    for (let x = 0.4; x < len * 0.8; x += 0.22 + Math.random() * 0.4) g.gain.linearRampToValueAtTime((0.35 + Math.random() * 0.9) * Math.exp(-x * 0.55) * (0.5 + near * 0.5), t + 0.7 + x); g.gain.linearRampToValueAtTime(0.0001, t + len); const k = c.createGain(); k.gain.value = this.storm; s.connect(f).connect(g).connect(k).connect(this.out); s.start(t); s.stop(t + len);
  }
  /** Snow coming down a mountain a long way off: it swells, rolls and dies away, all of it low, because only the low notes carry. */
  rumble(km: number, seconds: number, side = 0) {
    if (!this.c || !this.allowed()) return; const c = this.c, t = c.currentTime, len = Math.max(4, seconds), loud = Math.min(1, 1.5 / (0.6 + km)) * (this.inside ? 0.35 : 1), pan = c.createStereoPanner(), g = c.createGain(); pan.pan.value = Math.max(-0.7, Math.min(0.7, side * 0.8)); g.gain.setValueAtTime(0.0001, t); g.connect(pan).connect(this.out);
    for (let x = 0.5; x < len; x += 0.35 + Math.random() * 0.5) { const u = x / len, swell = Math.sin(Math.PI * Math.min(1, u ** 0.75)) ** 1.3; g.gain.linearRampToValueAtTime(Math.max(0.0001, loud * swell * (0.65 + Math.random() * 0.5)), t + x); } g.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
    for (const [f, k, rate] of [[70, 1.8, 0.45], [Math.max(150, 460 - km * 60), 1.1, 0.8]]) { const s = c.createBufferSource(), l = c.createBiquadFilter(), v = c.createGain(); s.buffer = noiseBuffer(c, 5); s.loop = true; s.playbackRate.value = rate; l.type = 'lowpass'; l.frequency.value = f; v.gain.value = k; s.connect(l).connect(v).connect(g); s.start(t); s.stop(t + len + 0.7); if (k > 1) s.onended = () => pan.disconnect(); }
  }
  dispose() { for (const s of this.stop) try { s.stop(); } catch { /* already stopped */ } if (this.c) this.out.disconnect(); }
}
