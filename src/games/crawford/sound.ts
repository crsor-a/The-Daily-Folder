// Everything heard at the Crawford, made live and all original: a felt piano that never quite repeats itself, room tone, elevators, chairs, wine, a shutter.
// Rain and thunder belong to the Environment Engine. No voices and no chatter.
import { audio } from '../../core/sound';
import { burst, noiseBuffer, thump, tone } from '../audio';

export type CrawfordSound = 'chime' | 'liftOpen' | 'liftShut' | 'doorOpen' | 'doorShut' | 'chair' | 'pour' | 'tap' | 'wrong' | 'right' | 'wake' | 'submit' | 'tick' | 'late' | 'line' | 'pick' | 'shutter' | 'paper' | 'save' | 'step';
export function playCrawford(name: CrawfordSound, on: boolean) {
  if (!on) return; const c = audio(); if (!c) return; const out = c.createGain(); out.gain.value = 0.42; out.connect(c.destination); const t = c.currentTime + 0.01, bell = (f: number, at: number, len: number, v: number) => { tone(c, out, t + at, f, len, v); tone(c, out, t + at, f * 2.76, len * 0.5, v * 0.28); tone(c, out, t + at, f * 5.4, len * 0.22, v * 0.1); };
  switch (name) {
    case 'chime': bell(784, 0, 1.9, 0.1); bell(988, 0.02, 1.6, 0.045); return;
    case 'liftOpen': burst(c, out, t, 1.1, 420, 0.7, 0.06, 900); thump(c, out, t, 70, 48, 0.22, 0.2); thump(c, out, t + 1.08, 90, 50, 0.12, 0.16); return;
    case 'liftShut': burst(c, out, t, 1.1, 800, 0.7, 0.05, 380); thump(c, out, t + 1.1, 80, 44, 0.2, 0.28); return;
    case 'doorOpen': thump(c, out, t, 190, 90, 0.05, 0.22); burst(c, out, t + 0.04, 0.9, 260, 0.9, 0.05, 420); return;
    case 'doorShut': burst(c, out, t, 1.2, 420, 0.9, 0.04, 200); thump(c, out, t + 1.42, 85, 40, 0.32, 0.55); burst(c, out, t + 1.43, 0.05, 1200, 1.2, 0.1); return;
    case 'chair': burst(c, out, t, 0.5, 210, 1.1, 0.1, 150); burst(c, out, t + 0.08, 0.35, 620, 2.4, 0.03, 420); return;
    case 'pour': for (let i = 0; i < 22; i++) { const f = 480 + i * 34 + Math.random() * 160; tone(c, out, t + i * 0.055 + Math.random() * 0.02, f, 0.07, 0.022); } burst(c, out, t, 1.25, 1500, 0.8, 0.018, 2400); return;
    case 'tap': burst(c, out, t, 0.02, 2600, 1.6, 0.12); thump(c, out, t, 260, 150, 0.03, 0.12); return;
    case 'pick': thump(c, out, t, 320, 200, 0.05, 0.16); tone(c, out, t, 1180, 0.16, 0.022); return;
    case 'wrong': tone(c, out, t, 311, 0.24, 0.06, 'triangle'); tone(c, out, t + 0.11, 277, 0.34, 0.06, 'triangle'); return;
    case 'right': tone(c, out, t, 659, 0.35, 0.05); tone(c, out, t + 0.09, 988, 0.6, 0.045); return;
    case 'wake': tone(c, out, t, 523, 0.5, 0.035); tone(c, out, t + 0.07, 784, 0.7, 0.03); return;
    case 'submit': tone(c, out, t, 587, 0.3, 0.05); tone(c, out, t + 0.08, 880, 0.5, 0.045); burst(c, out, t, 0.12, 1800, 0.8, 0.04, 3600); return;
    case 'tick': burst(c, out, t, 0.014, 3100, 3, 0.07); return;
    case 'late': tone(c, out, t, 440, 0.4, 0.05); tone(c, out, t + 0.14, 440, 0.6, 0.05); return;
    case 'line': tone(c, out, t, 196, 0.12, 0.028, 'triangle'); return;
    case 'step': thump(c, out, t, 150, 62, 0.06, 0.16); burst(c, out, t, 0.02, 2100, 1.4, 0.035); return;
    case 'shutter': burst(c, out, t, 0.018, 3600, 1.2, 0.4); thump(c, out, t, 240, 90, 0.05, 0.4); burst(c, out, t + 0.085, 0.022, 2700, 1.4, 0.3); burst(c, out, t + 0.12, 0.8, 5200, 4, 0.012, 7400); return;
    case 'paper': burst(c, out, t, 0.28, 2400, 0.7, 0.09, 1200); burst(c, out, t + 0.2, 0.12, 900, 0.9, 0.07); return;
    case 'save': bell(1047, 0, 0.9, 0.05); bell(1568, 0.1, 1.2, 0.04); return;
  }
}

/** Slow felt piano over the hum of an expensive building. Quieter while someone speaks; `level` 0 stops it. */
export class Evening {
  private c: AudioContext | null = null; private out: GainNode | null = null; private wet: ConvolverNode | null = null; private hum: AudioBufferSourceNode | null = null; private crackle: AudioBufferSourceNode | null = null; private fire: GainNode | null = null; private timer = 0; private next = 0; private bar = 0; private going = false; private target = 0.5;
  constructor(private on: () => boolean) {}
  // Eight bars of late-night harmony: low note, then the colours above it (semitones from A2)
  private static BARS = [[-4, 12, 15, 19, 22], [1, 11, 15, 17, 20], [-6, 13, 17, 20, 24], [-1, 10, 15, 18, 22], [-8, 11, 14, 19, 23], [-3, 12, 16, 19, 21], [-10, 14, 17, 21, 24], [-5, 9, 14, 17, 23]];
  start() {
    if (this.going) return; this.going = true; const c = this.c = audio() ?? null; if (!c) return; const o = this.out = c.createGain(); o.gain.value = 0; o.connect(c.destination);
    const len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; } const w = this.wet = c.createConvolver(); w.buffer = ir; const wg = c.createGain(); wg.gain.value = 0.34; w.connect(wg).connect(o);
    const loop = (seconds: number, freq: number, q: number, v: number) => { const s = c.createBufferSource(); s.buffer = noiseBuffer(c, seconds); s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = v; s.connect(f).connect(g).connect(o); s.start(); return [s, g] as const; }; [this.hum] = loop(5, 150, 0.4, 0.05);
    const b = c.createBuffer(1, c.sampleRate * 6, c.sampleRate), d = b.getChannelData(0); for (let k = 0; k < 90; k++) { const at = Math.floor(Math.random() * (d.length - 900)), v = Math.random() ** 3; for (let i = 0; i < 60 + 500 * v; i++) d[at + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / (20 + 90 * v)); } const s = c.createBufferSource(); s.buffer = b; s.loop = true; const g = this.fire = c.createGain(); g.gain.value = 0; s.connect(g).connect(o); s.start(); this.crackle = s;
    this.next = c.currentTime + 0.6; this.timer = window.setInterval(() => this.write(), 220); this.level(this.target);
  }
  private note(f: number, at: number, v: number) {
    const c = this.c!, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900 + v * 5200, at); lp.frequency.exponentialRampToValueAtTime(420, at + 1.6); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.014); g.gain.exponentialRampToValueAtTime(v * 0.32, at + 0.55); g.gain.exponentialRampToValueAtTime(0.0001, at + 4.2);
    [[1, 1], [2.002, 0.34], [3.006, 0.12], [4.02, 0.05]].forEach(([k, a]) => { const o = c.createOscillator(), m = c.createGain(); o.frequency.value = f * k; o.detune.value = (Math.random() - 0.5) * 5; m.gain.value = a; o.connect(m).connect(g); o.start(at); o.stop(at + 4.3); }); g.connect(lp); lp.connect(this.out!); lp.connect(this.wet!);
  }
  private write() {
    const c = this.c; if (!c || !this.out) return; const on = this.on() && this.going && !document.hidden; this.out.gain.setTargetAtTime(on ? this.target : 0, c.currentTime, 0.4); if (!on) { this.next = Math.max(this.next, c.currentTime + 0.4); return; } if (c.currentTime + 0.5 < this.next) return;
    const B = Evening.BARS[this.bar++ % 8], len = 3.7, t = Math.max(this.next, c.currentTime + 0.05), hz = (n: number) => 110 * 2 ** (n / 12), r = Math.random; this.note(hz(B[0]), t, 0.1); if (r() < 0.6) this.note(hz(B[0] + 12), t + len * 0.5 + r() * 0.03, 0.04);
    B.slice(1).forEach((n, i) => { if (r() < 0.86) this.note(hz(n), t + 0.06 + i * (0.035 + r() * 0.02) + (r() < 0.25 ? len * 0.5 : 0), 0.045 + r() * 0.012); });
    if (this.bar % 2 === 0 || r() < 0.4) { let k = B[2 + Math.floor(r() * 3)] + 12, at = t + len * (0.25 + 0.125 * Math.floor(r() * 3)); for (let i = 0; i < 2 + Math.floor(r() * 4); i++) { this.note(hz(k), at, 0.05 + r() * 0.025); k += [-2, -3, 2, 3, 5, -5][Math.floor(r() * 6)]; at += len * [0.125, 0.125, 0.25, 0.1875][Math.floor(r() * 4)]; } } this.next = t + len + (r() - 0.5) * 0.12;
  }
  level(v: number) { this.target = v; if (this.c && this.out) this.out.gain.setTargetAtTime(this.on() ? v : 0, this.c.currentTime, 0.5); }
  /** Whether the fire can be heard: only in the dining room. */
  hearth(on: boolean) { if (this.c && this.fire) this.fire.gain.setTargetAtTime(on ? 0.16 : 0, this.c.currentTime, 0.4); }
  stop() { this.going = false; window.clearInterval(this.timer); const o = this.out, c = this.c; if (o && c) { o.gain.setTargetAtTime(0, c.currentTime, 0.12); const h = this.hum, k = this.crackle; window.setTimeout(() => { h?.stop(); k?.stop(); o.disconnect(); }, 700); } this.out = null; }
}
