// Everything heard in Gavel, made live and all original: paper, doors, gates, a crowd, cameras, and the gavel itself. No voices: a crowd here is breath and room, never words.
// Rain, wind and thunder belong to the Environment Engine.
import { audio } from '../../../core/sound';
import { burst, noiseBuffer, thump, tone } from '../../audio';
import type { Where } from './set';

export type Noise = 'page' | 'drop' | 'folder' | 'barge' | 'door' | 'doorShut' | 'great' | 'rush' | 'gate' | 'gateShut' | 'buzz' | 'keys' | 'cuffs' | 'chair' | 'flash' | 'gavel' | 'gasp' | 'cheer' | 'dismay' | 'rise' | 'stamp' | 'bell' | 'say' | 'lift' | 'tap';
export type Ground = 'stone' | 'wood' | 'hard';

/** What a place sounds like while nothing happens. air: the size of its hum. city: traffic through the walls. people: a room full of them. */
const ROOMS: Record<Where, { air: number; pitch: number; city: number; people: number; fire: number; clock: number; tube: number; echo: number }> = {
  street: { air: 0, pitch: 200, city: 0.075, people: 0.012, fire: 0, clock: 0, tube: 0, echo: 0.12 }, office: { air: 0.014, pitch: 150, city: 0.012, people: 0, fire: 0.12, clock: 0.05, tube: 0, echo: 0.1 }, glass: { air: 0.026, pitch: 260, city: 0.03, people: 0, fire: 0, clock: 0, tube: 0, echo: 0.16 },
  wing: { air: 0.03, pitch: 110, city: 0, people: 0.004, fire: 0, clock: 0, tube: 0.011, echo: 0.55 }, cell: { air: 0.05, pitch: 95, city: 0, people: 0, fire: 0, clock: 0, tube: 0.008, echo: 0.3 }, hall: { air: 0.016, pitch: 140, city: 0.008, people: 0.032, fire: 0, clock: 0, tube: 0, echo: 0.8 }, court: { air: 0.014, pitch: 130, city: 0.004, people: 0.02, fire: 0, clock: 0, tube: 0, echo: 0.42 },
};
/** How loud each sound is against the way it's written below. Nobody tuned these by ear: they were measured, in every room and every weather (npm run loud; docs/testing-graphical-games.md). The gavel comes first and nothing gets near it. */
const LEVEL: Partial<Record<Noise, number>> = { page: 1.3, folder: 1.7, door: 1.4, great: 0.7, gateShut: 0.8, stamp: 0.8, gavel: 0.75, cuffs: 2.2, chair: 8, flash: 3.5, gasp: 2.6, cheer: 6, dismay: 8, rise: 2.4, rush: 3, tap: 5 };

export class Sound {
  private c: AudioContext | null = null; private out: GainNode | null = null; private dry: GainNode | null = null; private wet: GainNode | null = null; private beds: Partial<Record<'air' | 'city' | 'people' | 'fire' | 'tube', GainNode>> = {}; private filter: BiquadFilterNode | null = null; private nodes: AudioScheduledSourceNode[] = []; private timer = 0; private now: (typeof ROOMS)[Where] | null = null; private hush = 1; private beat = 0;
  constructor(private on: () => boolean) {}
  private start() {
    if (this.c) return this.c; const c = audio(); if (!c) return null; this.c = c; const o = this.out = c.createGain(); o.gain.value = 0.55; o.connect(c.destination); const d = this.dry = c.createGain(); d.connect(o);
    const len = c.sampleRate * 2.8, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let low = 0; for (let i = 0; i < len; i++) { low += ((Math.random() * 2 - 1) - low) * (0.5 - 0.34 * (i / len)); x[i] = low * (1 - i / len) ** 2.6 * (i < 900 ? i / 900 : 1); } } const v = c.createConvolver(); v.buffer = ir; const w = this.wet = c.createGain(); w.gain.value = 0.1; d.connect(v).connect(w).connect(o);
    const bed = (key: 'air' | 'city' | 'people' | 'fire' | 'tube', source: AudioNode & { start: () => void }, ...chain: AudioNode[]) => { const g = c.createGain(); g.gain.value = 0; let n: AudioNode = source; for (const x of chain) { n.connect(x); n = x; } n.connect(g); g.connect(o); source.start(); this.nodes.push(source as unknown as AudioScheduledSourceNode); this.beds[key] = g; return g; };
    const hiss = (seconds: number) => { const s = c.createBufferSource(); s.buffer = noiseBuffer(c, seconds); s.loop = true; return s; }, pass = (type: BiquadFilterType, f: number, q = 0.5) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
    this.filter = pass('lowpass', 150, 0.4); bed('air', hiss(5), this.filter); bed('city', hiss(7), pass('lowpass', 210, 0.3), pass('highpass', 38)); const tube = c.createOscillator(); tube.type = 'sawtooth'; tube.frequency.value = 100; bed('tube', tube, pass('bandpass', 420, 1.6));
    // A crowd: a dozen mouthfuls of noise, each opening and closing at the speed of talking, none of it a word
    const n = c.sampleRate * 9, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = b.getChannelData(ch); for (let k = 0; k < 11; k++) { let y1 = 0, y2 = 0, at = 0, gate = 0, to = 0, f = 300 + Math.random() * 700, F = f; for (let i = 0; i < n; i++) { if (i >= at) { at = i + c.sampleRate * (0.07 + Math.random() * 0.17); to = Math.random() < 0.28 ? 0 : 0.3 + Math.random() * 0.7; F = 260 + Math.random() ** 1.6 * 1300; } gate += (to - gate) * 0.0006; f += (F - f) * 0.0004; const w0 = (2 * Math.PI * f) / c.sampleRate, r = 0.972, y = (Math.random() * 2 - 1) * 0.06 + 2 * r * Math.cos(w0) * y1 - r * r * y2; y2 = y1; y1 = y; x[i] += y * gate * 0.35; } } const e = c.sampleRate * 0.4; for (let i = 0; i < e; i++) { const k = (i / e) * Math.PI / 2; x[i] = x[i] * Math.sin(k) + x[n - e + i] * Math.cos(k); } }
    const crowd = c.createBufferSource(); crowd.buffer = b; crowd.loop = true; crowd.loopEnd = 8.6; bed('people', crowd, pass('lowpass', 1500, 0.4));
    const fb = c.createBuffer(1, c.sampleRate * 6, c.sampleRate), fd = fb.getChannelData(0); for (let k = 0; k < 90; k++) { const at = Math.floor(Math.random() * (fd.length - 900)), v = Math.random() ** 3; for (let i = 0; i < 60 + 500 * v; i++) fd[at + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / (20 + 90 * v)); } const fire = c.createBufferSource(); fire.buffer = fb; fire.loop = true; bed('fire', fire);
    this.timer = window.setInterval(() => this.keep(), 500); return c;
  }
  /** Once every half second: silence when sound is off or the window is hidden, and the clock on the wall. */
  private keep() { const c = this.c, o = this.out; if (!c || !o) return; const on = this.on() && !document.hidden; o.gain.setTargetAtTime(on ? 0.55 : 0, c.currentTime, 0.15); if (on && this.now?.clock && ++this.beat % 2 === 0) { const t = c.currentTime + 0.02; burst(c, this.dry!, t, 0.016, this.beat % 4 ? 1900 : 1500, 2.6, this.now.clock); thump(c, this.dry!, t, 210, 120, 0.03, this.now.clock * 0.7); } }
  /** Moves to another place's quiet. */
  room(name: Where) { this.now = ROOMS[name]; this.hush = 1; const c = this.on() ? this.start() : this.c; if (!c) return; this.level(0.7); }
  private level(seconds: number) { const r = this.now, c = this.c; if (!r || !c) return; const go = (g: GainNode | undefined | null, v: number) => g?.gain.setTargetAtTime(v, c.currentTime, seconds / 2); (['air', 'city', 'fire', 'tube'] as const).forEach((k) => go(this.beds[k], r[k])); go(this.beds.people, r.people * this.hush); go(this.wet, r.echo); this.filter?.frequency.setTargetAtTime(r.pitch, c.currentTime, 0.2); }
  /** How loud the people are, over what the place says: 0 is a held breath, 3 is uproar. */
  people(much: number, seconds = 0.8) { this.hush = much; this.level(seconds); }
  step(ground: Ground, much: number) { const c = this.ok(); if (!c || much < 0.03) return; const o = this.dry!, t = c.currentTime + 0.005, r = 0.92 + Math.random() * 0.16; if (ground === 'wood') { thump(c, o, t, 118 * r, 58, 0.07, 0.2 * much); burst(c, o, t, 0.02, 900 * r, 1.2, 0.05 * much); } else if (ground === 'hard') { thump(c, o, t, 170 * r, 70, 0.05, 0.17 * much); burst(c, o, t, 0.022, 2300 * r, 1.3, 0.07 * much); } else { thump(c, o, t, 190 * r, 80, 0.045, 0.15 * much); burst(c, o, t, 0.016, 2900 * r, 1.6, 0.06 * much); } }
  private ok() { return this.on() ? this.start() : null; }

  play(name: Noise, much = 1) {
    const c = this.ok(); if (!c) return; const o = c.createGain(); o.gain.value = much * (LEVEL[name] ?? 1); o.connect(this.dry!); const t = c.currentTime + 0.01, r = 0.94 + Math.random() * 0.12, clank = (f: number, at: number, len: number, v: number) => { for (const k of [1, 1.51, 2.37, 3.93]) tone(c, o, t + at, f * k * r, len / k ** 0.6, v / k); };
    switch (name) {
      case 'page': burst(c, o, t, 0.34, 1900 * r, 0.7, 0.12, 3800); burst(c, o, t + 0.24, 0.13, 1100, 0.8, 0.09); return;
      case 'drop': burst(c, o, t, 0.1, 1300 * r, 0.8, 0.22, 500); thump(c, o, t, 150, 70, 0.09, 0.32); burst(c, o, t + 0.08, 0.16, 2400, 0.8, 0.05); return;
      case 'folder': burst(c, o, t, 0.2, 900, 0.7, 0.12, 1700); thump(c, o, t + 0.17, 130, 62, 0.08, 0.2); return;
      case 'barge': thump(c, o, t, 95, 44, 0.24, 0.7); burst(c, o, t, 0.09, 700, 0.9, 0.3); burst(c, o, t + 0.05, 0.5, 340, 1.4, 0.05, 520); thump(c, o, t + 0.3, 140, 60, 0.12, 0.35); return;
      case 'door': thump(c, o, t, 210, 95, 0.05, 0.22); burst(c, o, t + 0.05, 0.8, 280, 1.2, 0.05, 430); return;
      case 'doorShut': burst(c, o, t, 0.7, 400, 1.1, 0.035, 210); thump(c, o, t + 0.72, 88, 42, 0.26, 0.45); burst(c, o, t + 0.73, 0.04, 1400, 1.2, 0.09); return;
      case 'great': thump(c, o, t, 62, 31, 0.9, 0.9); thump(c, o, t + 0.02, 120, 50, 0.3, 0.4); burst(c, o, t, 0.7, 210, 0.8, 0.16, 110); burst(c, o, t + 0.1, 1.6, 120, 0.9, 0.07, 70); return;
      case 'rush': burst(c, o, t, 4.2, 260, 0.6, 0.1, 1100); return;
      case 'lift': burst(c, o, t, 0.9, 500, 0.6, 0.05, 260); return;
      case 'gate': clank(230, 0, 0.5, 0.05); burst(c, o, t + 0.05, 1.5, 620, 2.2, 0.06, 760); for (let i = 0; i < 12; i++) thump(c, o, t + 0.1 + i * 0.115, 300, 160, 0.03, 0.07); return;
      case 'gateShut': clank(196, 0, 1.4, 0.12); thump(c, o, t, 110, 46, 0.3, 0.6); burst(c, o, t, 0.06, 1800, 1.1, 0.2); clank(310, 0.12, 0.6, 0.04); return;
      case 'buzz': tone(c, o, t, 118, 0.85, 0.07, 'square'); tone(c, o, t, 119.4, 0.85, 0.05, 'sawtooth'); thump(c, o, t + 0.86, 240, 110, 0.05, 0.3); return;
      case 'keys': for (let i = 0; i < 6; i++) clank(1500 + Math.random() * 1400, i * 0.05 + Math.random() * 0.03, 0.12, 0.018); thump(c, o, t + 0.42, 260, 120, 0.05, 0.25); return;
      case 'cuffs': for (let i = 0; i < 5; i++) clank(900 + Math.random() * 900, i * 0.06 + Math.random() * 0.04, 0.16, 0.022); return;
      case 'chair': burst(c, o, t, 0.42, 230, 1.1, 0.1, 160); burst(c, o, t + 0.07, 0.28, 640, 2.2, 0.03, 430); return;
      case 'flash': burst(c, o, t, 0.02, 3400 * r, 1.2, 0.2); burst(c, o, t + 0.02, 0.5, 6200, 5, 0.012, 9000); return;
      case 'gavel': thump(c, o, t, 410, 210, 0.06, 0.9); thump(c, o, t, 172, 70, 0.2, 1.1); burst(c, o, t, 0.028, 1500, 0.8, 0.9); tone(c, o, t, 688, 0.16, 0.16, 'triangle'); tone(c, o, t, 1130, 0.08, 0.1, 'triangle'); thump(c, o, t + 0.03, 58, 34, 0.5, 0.4); return;
      case 'gasp': burst(c, o, t, 0.34, 1500, 0.8, 0.1, 2600); burst(c, o, t + 0.12, 0.4, 1100, 0.8, 0.07, 2100); return;
      case 'cheer': case 'dismay': { const up = name === 'cheer'; for (let i = 0; i < 9; i++) burst(c, o, t + i * 0.05 + Math.random() * 0.3, 1.1 + Math.random() * 1.6, (up ? 760 : 380) * (0.7 + Math.random() * 0.7), 2.4, 0.055, up ? 1100 : 250); if (up) for (let i = 0; i < 90; i++) burst(c, o, t + 0.35 + Math.random() * 3.4, 0.014, 1300 + Math.random() * 1500, 1.1, 0.05 + Math.random() * 0.05); return; }
      case 'rise': for (let i = 0; i < 16; i++) { const a = Math.random() * 0.9; burst(c, o, t + a, 0.26, 260 + Math.random() * 240, 1, 0.035, 200); thump(c, o, t + a + 0.1, 120, 66, 0.06, 0.06); } return;
      case 'stamp': thump(c, o, t, 180, 74, 0.09, 0.6); burst(c, o, t, 0.04, 1100, 0.9, 0.24); return;
      case 'bell': for (const [f, v] of [[220, 0.12], [441, 0.09], [523, 0.05], [659, 0.05], [1108, 0.02]] as const) tone(c, o, t, f, 4.2, v); return;
      case 'say': thump(c, o, t, 345 * r, 240 * r, 0.085, 0.62); tone(c, o, t, 690 * r, 0.06, 0.16, 'triangle'); return;
      case 'tap': burst(c, o, t, 0.02, 2400, 1.5, 0.09); return;
    }
  }
  dispose() { window.clearInterval(this.timer); const c = this.c, o = this.out; if (c && o) { o.gain.setTargetAtTime(0, c.currentTime, 0.1); const all = this.nodes; window.setTimeout(() => { all.forEach((n) => { try { n.stop(); } catch { /* never started */ } }); o.disconnect(); }, 600); } this.c = this.out = null; this.nodes = []; }
}
