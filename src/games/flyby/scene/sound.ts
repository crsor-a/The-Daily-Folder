// Everything heard on Lake Willow, made live and all original: engines, water, birds, footsteps, a reel, a car on gravel. Rain, wind and thunder belong to the Environment Engine.
// Aeroplanes are heard from where they really are: how far off, which side, and whether they're coming or going.
import * as THREE from 'three';
import { audio } from '../../../core/sound';
import { burst, noiseBuffer, thump, tone } from '../../audio';

export type Noise = 'key' | 'lock' | 'tick' | 'cast' | 'plop' | 'splash' | 'bite' | 'latch' | 'door' | 'boot' | 'set' | 'creak' | 'press' | 'gasp';
export type Ground = 'wood' | 'gravel' | 'snow' | 'earth';
/** Something with an engine: where it is, how hard it's working (0 to 1), and a number of its own, so no two sound alike. */
export interface Motor { at: THREE.Vector3; power: number; own: number; shown: boolean }
/** How loud each sound is against the way it's written below. */
const LEVEL: Partial<Record<Noise, number>> = { key: 2.6, lock: 1.5, tick: 1.6, press: 2.4, cast: 2.6, splash: 1.8, creak: 4, gasp: 4, door: 1.1, boot: 1.1 };
const VOICES = 7, V = () => new THREE.Vector3(), clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

class Voice {
  who: Motor | null = null; private far = 0; private g: GainNode; private pan: StereoPannerNode; private lp: BiquadFilterNode; private osc: OscillatorNode[]; private beat: OscillatorNode; private hiss: GainNode; private src: AudioBufferSourceNode;
  constructor(c: AudioContext, out: AudioNode, noise: AudioBuffer) {
    this.g = c.createGain(); this.g.gain.value = 0; this.pan = c.createStereoPanner(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 0.5; this.lp.connect(this.pan).connect(this.g).connect(out);
    const chop = c.createGain(); chop.gain.value = 0.62; chop.connect(this.lp); this.beat = c.createOscillator(); this.beat.type = 'sine'; const depth = c.createGain(); depth.gain.value = 0.38; this.beat.connect(depth).connect(chop.gain); this.beat.start();
    this.osc = (['sawtooth', 'square', 'triangle'] as const).map((type, i) => { const o = c.createOscillator(), v = c.createGain(); o.type = type; v.gain.value = [0.34, 0.12, 0.5][i]; o.connect(v).connect(chop); o.start(); return o; });
    this.src = c.createBufferSource(); this.src.buffer = noise; this.src.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620; bp.Q.value = 0.5; this.hiss = c.createGain(); this.hiss.gain.value = 0.5; this.src.connect(bp).connect(this.hiss).connect(chop); this.src.start();
  }
  hear(c: AudioContext, m: Motor | null, ear: THREE.Vector3, right: THREE.Vector3, dt: number, level: number) {
    const now = c.currentTime, go = (p: AudioParam, v: number, s = 0.08) => p.setTargetAtTime(v, now, s); if (!m) { go(this.g.gain, 0, 0.15); this.who = null; return; }
    const d = Math.max(4, m.at.distanceTo(ear)), fresh = this.who !== m, away = fresh || dt <= 0 ? 0 : clamp((d - this.far) / dt, -90, 90); this.who = m; this.far = d; const doppler = 343 / (343 + away), f = (52 + 34 * ((m.own * 7.31) % 1)) * (0.72 + 0.5 * m.power) * doppler;
    const v = 0.2 * level * (0.45 + 0.75 * m.power) * Math.min(1.5, (62 / d) ** 1.15) * Math.exp(-d / 1500), s = V().copy(m.at).sub(ear).normalize().dot(right);
    if (fresh) { this.g.gain.cancelScheduledValues(now); this.g.gain.setTargetAtTime(v, now, 0.3); } else go(this.g.gain, v); this.osc[0].frequency.setTargetAtTime(f, now, 0.06); this.osc[1].frequency.setTargetAtTime(f * 2.01, now, 0.06); this.osc[2].frequency.setTargetAtTime(f * 0.5, now, 0.06); go(this.beat.frequency, f * 0.5); go(this.pan.pan, clamp(s * 0.85, -0.9, 0.9)); go(this.lp.frequency, 240 + 2300 * Math.exp(-d / 260)); go(this.hiss.gain, 0.25 + 0.6 * m.power);
  }
  stop() { this.osc.forEach((o) => o.stop()); this.beat.stop(); this.src.stop(); }
}

/** What the air is like: how dark (0 to 1), how warm (0 to 1), how bad the weather is (0 to 1), and which hour. */
export interface Air { night: number; warm: number; rough: number; hour: number; ice: number }
export class Sound {
  private c: AudioContext | null = null; private out: GainNode | null = null; private dry: GainNode | null = null; private wet: GainNode | null = null; private beds: Record<string, GainNode> = {}; private nodes: AudioScheduledSourceNode[] = []; private voices: Voice[] = []; private noise: AudioBuffer | null = null; private timer = 0; private due = 3; private turned = new Map<object, number>(); private right = V(); private held = false; private road: { g: GainNode; tyres: GainNode; o: OscillatorNode[]; pan: StereoPannerNode; f: BiquadFilterNode } | null = null;
  /** How much of the lake's own quiet there is: 1 on the dock, less from high up. */ near = 1; air: Air = { night: 0, warm: 0.6, rough: 0, hour: 9, ice: 0 };
  constructor(private on: () => boolean) {}
  private start() {
    if (this.c) return this.c; const c = audio(); if (!c) return null; this.c = c; const o = this.out = c.createGain(); o.gain.value = 0.55; const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.25; o.connect(lim).connect(c.destination); const d = this.dry = c.createGain(); d.connect(o);
    // The valley: nothing for a moment, then the far side answers, two or three times, each duller than the last
    const len = Math.floor(c.sampleRate * 3.6), ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let low = 0; for (let i = 0; i < len; i++) { const t = i / c.sampleRate, e = 0.05 * Math.exp(-t * 2.2) + [0.42, 0.95, 1.7, 2.5].reduce((s, at, k) => s + (t > at ? Math.exp(-(t - at) * (5.2 - k)) * 0.62 ** k * Math.min(1, (t - at) * 40) : 0), 0) * 0.22; low += ((Math.random() * 2 - 1) - low) * (0.42 - 0.3 * (t / 3.6)); x[i] = low * e; } } const v = c.createConvolver(); v.buffer = ir; const w = this.wet = c.createGain(); w.gain.value = 0.5; d.connect(v).connect(w).connect(o);
    const noise = this.noise = noiseBuffer(c, 4), hiss = (rate = 1) => { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * 3); this.nodes.push(s); return s; }, pass = (type: BiquadFilterType, f: number, q = 0.5) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; }, slow = (to: AudioParam, hz: number, much: number) => { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = hz; g.gain.value = much; l.connect(g).connect(to); l.start(); this.nodes.push(l); };
    const bed = (key: string, src: AudioNode, ...chain: AudioNode[]) => { const g = c.createGain(); g.gain.value = 0; let n = src; for (const x of chain) { n.connect(x); n = x; } n.connect(g).connect(o); this.beds[key] = g; };
    // Small waves under the boards: noise that comes and goes at three speeds that never agree
    const lap = c.createGain(); lap.gain.value = 0.5; slow(lap.gain, 0.43, 0.26); slow(lap.gain, 0.71, 0.18); bed('water', hiss(0.8), pass('bandpass', 420, 0.7), lap); const gurgle = c.createGain(); gurgle.gain.value = 0.3; slow(gurgle.gain, 0.93, 0.22); slow(gurgle.gain, 1.37, 0.2); bed('gurgle', hiss(0.55), pass('bandpass', 900, 5), gurgle);
    // The whole sky at once, when there are too many to hear apart
    bed('roar', hiss(0.6), pass('lowpass', 190, 0.6)); this.voices = Array.from({ length: VOICES }, () => new Voice(c, d, noise));
    const cg = c.createGain(), cp = c.createStereoPanner(), cf = pass('lowpass', 420, 0.7), tyres = c.createGain(), cs = [1, 0.5, 1.5].map((k, i) => { const a = c.createOscillator(), g = c.createGain(); a.type = i === 1 ? 'triangle' : 'sawtooth'; a.frequency.value = 40 * k; g.gain.value = [0.4, 0.6, 0.12][i]; a.connect(g).connect(cf); a.start(); this.nodes.push(a); return a; }); cg.gain.value = 0; tyres.gain.value = 0; cf.connect(cg).connect(cp); hiss(1).connect(pass('bandpass', 1500, 0.6)).connect(tyres).connect(cp); cp.connect(d); this.road = { g: cg, tyres, o: cs, pan: cp, f: cf };
    this.timer = window.setInterval(() => this.keep(), 500); return c;
  }
  private ok() { return this.on() ? this.start() : null; }
  /** Twice a second: silence when sound is off or nobody can see the window, and whatever lives round a lake. */
  private keep() {
    const c = this.c, o = this.out; if (!c || !o) return; const on = this.on() && !document.hidden && !this.held; o.gain.setTargetAtTime(on ? 0.55 : 0, c.currentTime, 0.15); if (!on) return; const A = this.air, go = (k: string, v: number) => this.beds[k].gain.setTargetAtTime(v, c.currentTime, 0.8), open = 1 - A.ice;
    go('water', 0.13 * this.near * open * (1 + A.rough)); go('gurgle', 0.05 * this.near * open); this.due -= 0.5; if (this.due > 0 || this.near < 0.2) return; this.due = 2.5 + Math.random() * 6; this.wild(c, A);
  }
  private wild(c: AudioContext, A: Air) {
    const out = c.createGain(), p = c.createStereoPanner(), t = c.currentTime + 0.05; p.pan.value = Math.random() * 1.5 - 0.75; out.gain.value = (0.4 + Math.random() * 0.6) * this.near; out.connect(p).connect(this.dry!); if (A.rough > 0.6) return;
    const sing = (at: number, notes: [f: number, len: number][], peak: number) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; g.gain.setValueAtTime(0.0001, at); let x = at; notes.forEach(([f, len], i) => { if (i) o.frequency.exponentialRampToValueAtTime(f, x); else o.frequency.setValueAtTime(f, x); g.gain.exponentialRampToValueAtTime(peak, x + Math.min(0.05, len / 3)); x += len; }); g.gain.exponentialRampToValueAtTime(0.0001, x + 0.12); o.connect(g).connect(out); o.start(at); o.stop(x + 0.2); };
    // Ice sings as it tightens: one long falling note that runs from shore to shore, and sometimes another answers
    if (A.ice > 0.6 && Math.random() < 0.6) { const f = 1500 + Math.random() * 900; for (let i = 0; i < (Math.random() < 0.4 ? 2 : 1); i++) { sing(t + i * 1.3, [[f, 0.02], [f * 0.42, 0.16], [f * 0.17, 0.5], [f * 0.11, 0.7]], 0.085 / (i + 1)); thump(c, out, t + i * 1.3 + 0.1, 92, 44, 0.7, 0.16 / (i + 1)); } return; }
    if (A.night > 0.5) {
      if (A.warm > 0.55 && Math.random() < 0.6) { const f = 3900 + Math.random() * 700; for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) tone(c, out, t + i * 0.62 + k * 0.045, f, 0.035, 0.012); return; }   // a cricket
      if (A.warm > 0.3 && Math.random() < 0.5) { sing(t, [[620, 0.25], [900, 0.5], [880, 0.7], [640, 0.4]], 0.05); sing(t + 2.1, [[620, 0.2], [1180, 0.45], [900, 0.6], [640, 0.4]], 0.035); return; }   // a loon, somewhere out there
      for (const at of [0, 0.75, 1.05, 1.9]) sing(t + at, [[370, 0.12], [345, 0.22]], 0.045); return;   // an owl
    }
    if (A.warm < 0.22) { if (Math.random() < 0.4) for (let i = 0; i < 3; i++) burst(c, out, t + i * 0.34, 0.16, 1050, 2.2, 0.06, 820); return; }   // a raven, in winter
    const f = 2600 + Math.random() * 1900, kind = Math.random(); if (kind < 0.45) for (let i = 0; i < 4 + Math.random() * 5; i++) sing(t + i * 0.13, [[f, 0.03], [f * (1.1 + Math.random() * 0.25), 0.04]], 0.028); else if (kind < 0.8) { sing(t, [[f, 0.28], [f * 0.98, 0.1]], 0.03); sing(t + 0.46, [[f * 0.79, 0.2], [f * 0.78, 0.5]], 0.03); } else for (let i = 0; i < 12; i++) sing(t + i * 0.055, [[f * (1 + 0.12 * (i % 2)), 0.03]], 0.02);
  }
  /** Every frame. Which engines there are, how hard the air is shaking (0 to 1), and the car if there is one. */
  engines(all: Motor[], camera: THREE.Camera, dt: number, roar: number) {
    if (!this.c || !this.on()) return; const c = this.c, ear = camera.position, up = all.filter((m) => m.shown).sort((a, b) => a.at.distanceToSquared(ear) - b.at.distanceToSquared(ear)).slice(0, VOICES); this.right.set(1, 0, 0).applyQuaternion(camera.quaternion); const level = up.length > 3 ? 0.72 : 2.3;   // one on its own is what everybody is listening to
    const free = this.voices.filter((v) => !v.who || !up.includes(v.who)), fresh = up.filter((m) => !this.voices.some((v) => v.who === m)); for (const v of this.voices) if (v.who && up.includes(v.who)) v.hear(c, v.who, ear, this.right, dt, level); for (const v of free) v.hear(c, fresh.shift() ?? null, ear, this.right, dt, level); this.beds.roar.gain.setTargetAtTime(roar * 1.5, c.currentTime, 0.25);
  }
  /** The car: where it is, metres a second, and whether its engine is running. */
  car(at: THREE.Vector3, speed: number, running: boolean, camera: THREE.Camera) {
    const r = this.road, c = this.c; if (!r || !c) return; const d = Math.max(5, at.distanceTo(camera.position)), k = Math.min(1, (26 / d) ** 0.95), now = c.currentTime, go = (p: AudioParam, v: number) => p.setTargetAtTime(v, now, 0.12), gear = 1 + ((speed % 6.5) / 6.5) * 0.7, f = 27 * (speed < 0.4 ? 1 : gear * 1.25); r.o.forEach((o, i) => go(o.frequency, f * [1, 0.5, 1.5][i] * 1.5)); go(r.g.gain, running ? k * (0.16 + 0.012 * speed) : 0); go(r.tyres.gain, k * Math.min(0.16, speed * 0.016)); go(r.f.frequency, 260 + 60 * speed); go(r.pan.pan, clamp(V().copy(at).sub(camera.position).normalize().dot(this.right.set(1, 0, 0).applyQuaternion(camera.quaternion)) * 0.8, -0.8, 0.8));
  }
  /** Any reel, by how far its crank has been turned: it clicks as it goes round. */
  reel(who: object, turn: number, d: number) { const was = this.turned.get(who) ?? turn, n = Math.floor(turn * 2.6), m = Math.floor(was * 2.6); this.turned.set(who, turn); if (n === m || Math.abs(n - m) > 6) return; const c = this.ok(); if (!c) return; const k = Math.min(1, 1.6 / Math.max(1, d)); burst(c, this.dry!, c.currentTime + 0.003, 0.012, 3300 + (n % 3) * 160, 2.2, 0.13 * k); thump(c, this.dry!, c.currentTime + 0.003, 520, 300, 0.012, 0.05 * k); }
  step(ground: Ground, much: number) {
    const c = this.ok(); if (!c || much < 0.03) return; const o = this.dry!, t = c.currentTime + 0.005, r = 0.92 + Math.random() * 0.16; if (ground === 'wood') { thump(c, o, t, 128 * r, 62, 0.09, 0.26 * much); burst(c, o, t, 0.02, 700 * r, 1.4, 0.05 * much); if (Math.random() < 0.18) this.play('creak', much * 0.7); }
    else if (ground === 'snow') { burst(c, o, t, 0.13, 1700 * r, 0.9, 0.11 * much, 900); burst(c, o, t + 0.05, 0.09, 2900 * r, 1.4, 0.05 * much); } else if (ground === 'gravel') { for (let i = 0; i < 5; i++) burst(c, o, t + i * 0.018 * r, 0.03, (1500 + Math.random() * 2400) * r, 1.4, 0.07 * much); thump(c, o, t, 110 * r, 60, 0.05, 0.1 * much); } else { thump(c, o, t, 96 * r, 48, 0.07, 0.16 * much); burst(c, o, t, 0.07, 1100 * r, 0.8, 0.04 * much); }
  }
  play(name: Noise, much = 1) {
    const c = this.ok(); if (!c) return; const o = c.createGain(); o.gain.value = much * (LEVEL[name] ?? 1); o.connect(this.dry!); const t = c.currentTime + 0.008, r = 0.94 + Math.random() * 0.12;
    switch (name) {
      case 'key': burst(c, o, t, 0.014, 2300 * r, 1.6, 0.07); thump(c, o, t, 330 * r, 210, 0.018, 0.05); return;
      case 'lock': burst(c, o, t, 0.02, 2600, 1.8, 0.16); thump(c, o, t, 420, 190, 0.05, 0.22); tone(c, o, t + 0.05, 1240, 0.16, 0.035); tone(c, o, t + 0.05, 1870, 0.1, 0.02); return;
      case 'tick': thump(c, o, t, 880, 620, 0.03, 0.13); burst(c, o, t, 0.012, 2100, 3, 0.06); return;
      case 'press': for (let i = 0; i < 9; i++) burst(c, o, t + i * 0.035, 0.012, 3200 + (i % 3) * 200, 2.2, 0.11); return;
      case 'cast': burst(c, o, t, 0.34, 700, 0.8, 0.12, 2900); burst(c, o, t + 0.2, 0.9, 4200, 1.2, 0.035, 2600); return;
      case 'plop': thump(c, o, t, 260 * r, 620, 0.07, 0.28); burst(c, o, t, 0.12, 1300 * r, 1, 0.1, 700); return;
      case 'splash': burst(c, o, t, 0.5, 900 * r, 0.6, 0.3, 380); burst(c, o, t + 0.03, 0.8, 3000, 0.6, 0.09, 1500); for (let i = 0; i < 7; i++) thump(c, o, t + 0.2 + Math.random() * 0.6, 500 + Math.random() * 700, 1100, 0.03, 0.05); return;
      case 'bite': burst(c, o, t, 0.3, 380, 2.5, 0.14, 1500); thump(c, o, t, 170, 80, 0.12, 0.3); return;
      case 'latch': burst(c, o, t, 0.018, 1900 * r, 2, 0.2); thump(c, o, t + 0.01, 300, 170, 0.04, 0.16); return;
      case 'door': thump(c, o, t, 118 * r, 52, 0.17, 0.62); burst(c, o, t, 0.05, 950, 1, 0.2); burst(c, o, t + 0.03, 0.05, 2300, 2, 0.05); return;
      case 'boot': thump(c, o, t, 92 * r, 42, 0.24, 0.7); burst(c, o, t, 0.08, 620, 0.9, 0.24); return;
      case 'set': thump(c, o, t, 150 * r, 80, 0.08, 0.3); burst(c, o, t, 0.03, 900, 1.2, 0.08); return;
      case 'creak': burst(c, o, t, 0.24, 330 * r, 9, 0.12, 410 * r); return;
      case 'gasp': burst(c, o, t, 0.34, 1500 * r, 1.4, 0.05, 2600); return;
    }
  }
  /** Quiet while the window waits. */
  hold(on: boolean) { this.held = on; this.keep(); }
  dispose() { window.clearInterval(this.timer); const c = this.c, o = this.out; if (!c || !o) return; o.gain.setTargetAtTime(0, c.currentTime, 0.05); window.setTimeout(() => { this.voices.forEach((v) => v.stop()); this.nodes.forEach((n) => n.stop()); o.disconnect(); }, 400); this.c = null; }
}
