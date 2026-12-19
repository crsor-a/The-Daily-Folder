// All Fruit X sounds are original. The boot chime is a rendered file with a Web Audio fallback;
// everything else is synthesized live.
import { useSettings, type AlertSound } from './settings';

let ctx: AudioContext | null = null;
let chimeBuffer: AudioBuffer | null = null;
let chimeLoading: Promise<void> | null = null;

export function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx!.state === 'suspended') ctx!.resume().catch(() => {});
  return ctx;
}

export function preloadChime() {
  const c = audio(); if (!c || chimeLoading) return chimeLoading;
  chimeLoading = fetch(`${import.meta.env.BASE_URL}sounds/boot-chime.mp3`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => c.decodeAudioData(b))
    .then((buf) => { chimeBuffer = buf; })
    .catch(() => { chimeBuffer = null; });
  return chimeLoading;
}

function muted() { return false; }

/** The boot chime is never skipped; only global mute (UI sounds off) silences it. */
export function playBootChime() {
  const s = useSettings.getState();
  if (!s.uiSounds) return;
  const c = audio(); if (!c) return;
  if (chimeBuffer) {
    const src = c.createBufferSource(); src.buffer = chimeBuffer;
    const g = c.createGain(); g.gain.value = 0.9;
    src.connect(g).connect(c.destination); src.start();
    return;
  }
  synthChime(c);
  preloadChime();
}

function synthChime(c: AudioContext) {
  const now = c.currentTime + 0.02;
  const master = c.createGain(); master.gain.value = 0.22; master.connect(c.destination);
  const notes = [39, 46, 51, 55, 58, 65, 67, 70, 75];
  notes.forEach((m, i) => {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    for (const det of [-3, 3]) {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det;
      const g = c.createGain(); g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.08 + i * 0.006);
      g.gain.linearRampToValueAtTime(0.14, now + 0.7);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 5.2);
      o.connect(g).connect(master); o.start(now + i * 0.006); o.stop(now + 5.4);
    }
  });
}

function env(c: AudioContext, g: GainNode, t: number, a: number, peak: number, d: number) {
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(c: AudioContext, out: AudioNode, type: OscillatorType, f: number, t: number, a: number, peak: number, d: number, slideTo?: number) {
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + a + d);
  const g = c.createGain(); env(c, g, t, a, peak, d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + 0.05);
}
function noise(c: AudioContext, out: AudioNode, t: number, dur: number, peak: number, filterFreq: number, q = 1, type: BiquadFilterType = 'bandpass') {
  const len = Math.floor(c.sampleRate * dur); const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq; f.Q.value = q;
  const g = c.createGain(); env(c, g, t, 0.005, peak, dur);
  src.connect(f).connect(g).connect(out); src.start(t); src.stop(t + dur + 0.05);
}

const ALERTS: Record<AlertSound, (c: AudioContext, o: AudioNode, t: number) => void> = {
  // little two-note mew
  Meow: (c, o, t) => { tone(c, o, 'sine', 880, t, 0.01, 0.5, 0.12, 1180); tone(c, o, 'sine', 1180, t + 0.1, 0.01, 0.35, 0.22, 760); },
  // short wooden tap
  Seed: (c, o, t) => { tone(c, o, 'triangle', 640, t, 0.002, 0.7, 0.09, 420); noise(c, o, t, 0.03, 0.2, 2400, 4); },
  // low rubbery bonk
  Rind: (c, o, t) => { tone(c, o, 'sine', 180, t, 0.005, 0.8, 0.25, 120); tone(c, o, 'square', 90, t, 0.005, 0.08, 0.15); },
  // glassy ping
  Pit: (c, o, t) => { tone(c, o, 'sine', 1568, t, 0.002, 0.45, 0.6); tone(c, o, 'sine', 3136, t, 0.002, 0.12, 0.3); },
  // soft rising swoop
  Peel: (c, o, t) => { tone(c, o, 'sine', 420, t, 0.03, 0.4, 0.22, 980); },
  // bright double chirp
  Zest: (c, o, t) => { tone(c, o, 'square', 1320, t, 0.002, 0.12, 0.05); tone(c, o, 'square', 1760, t + 0.07, 0.002, 0.12, 0.07); },
};

function out(c: AudioContext, vol = 1): GainNode { const g = c.createGain(); g.gain.value = vol; g.connect(c.destination); return g; }

export function playAlert(name?: AlertSound) {
  const s = useSettings.getState(); if (!s.uiSounds || muted()) return;
  const c = audio(); if (!c) return;
  (ALERTS[name ?? s.alertSound] ?? ALERTS.Meow)(c, out(c, s.alertVolume), c.currentTime + 0.01);
}
/** Preview an alert sound from the Appearance pane (always audible unless muted). */
export function previewAlert(name: AlertSound) { playAlert(name); }

export function playSound(kind: 'crumple' | 'trash' | 'pop' | 'poof' | 'click') {
  const s = useSettings.getState(); if (!s.uiSounds) return;
  const c = audio(); if (!c) return;
  const t = c.currentTime + 0.01; const o = out(c, 0.6);
  switch (kind) {
    case 'crumple':
      for (let i = 0; i < 14; i++) noise(c, o, t + i * 0.035 + Math.random() * 0.02, 0.04 + Math.random() * 0.05, 0.25 + Math.random() * 0.3, 1500 + Math.random() * 3500, 2);
      break;
    case 'trash':
      noise(c, o, t, 0.18, 0.35, 900, 0.8, 'lowpass'); tone(c, o, 'sine', 300, t, 0.005, 0.25, 0.12, 140);
      break;
    case 'pop':
      tone(c, o, 'sine', 620, t, 0.004, 0.45, 0.1, 990); tone(c, o, 'sine', 990, t + 0.06, 0.004, 0.25, 0.18);
      break;
    case 'poof':
      noise(c, o, t, 0.35, 0.4, 700, 0.5, 'lowpass');
      break;
    case 'click':
      noise(c, o, t, 0.012, 0.3, 3000, 3);
      break;
  }
}
