// GlassPanes RT sounds: all original. Startup is a rendered file with a synthesized fallback.
import { audio } from '../../core/sound';
import { useGP } from './gpSettings';

export type GpSoundName = 'startup' | 'logon' | 'logoff' | 'shutdown' | 'ding' | 'exclamation' | 'critical' | 'notify' | 'recycle' | 'click';
let startupBuf: AudioBuffer | null = null;

export function preloadGpStartup() {
  const c = audio(); if (!c || startupBuf) return;
  fetch(`${import.meta.env.BASE_URL}sounds/gp-startup.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => c.decodeAudioData(b)).then((b) => { startupBuf = b; }).catch(() => {});
}
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
function note(c: AudioContext, out: AudioNode, midi: number, t: number, len: number, peak: number, type: OscillatorType = 'sine') {
  const o = c.createOscillator(); o.type = type; o.frequency.value = hz(midi);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
}
function noise(c: AudioContext, out: AudioNode, t: number, len: number, peak: number, freq: number, q = 1) {
  const n = Math.floor(c.sampleRate * len); const b = c.createBuffer(1, n, c.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len + 0.05);
}

export function gpSound(name: GpSoundName) {
  if (!useGP.getState().sounds) return;
  const c = audio(); if (!c) return;
  const out = c.createGain(); out.gain.value = 0.55; out.connect(c.destination);
  const t = c.currentTime + 0.01;
  switch (name) {
    case 'startup':
      if (startupBuf) { const s = c.createBufferSource(); s.buffer = startupBuf; s.connect(out); out.gain.value = 0.9; s.start(); return; }
      [67, 72, 76, 81, 84].forEach((m, i) => note(c, out, m, t + i * 0.22, 1.6, 0.25, 'triangle'));
      [48, 60, 64, 69].forEach((m) => note(c, out, m, t + 0.3, 3.2, 0.05));
      preloadGpStartup();
      return;
    case 'logon': [64, 69, 71, 76].forEach((m, i) => note(c, out, m, t + i * 0.09, 1.2, 0.18, 'triangle')); return;
    case 'logoff': [76, 71, 69, 64].forEach((m, i) => note(c, out, m, t + i * 0.1, 1.2, 0.18, 'triangle')); return;
    case 'shutdown': [79, 76, 72, 67, 60].forEach((m, i) => note(c, out, m, t + i * 0.18, 1.6, 0.2, 'triangle')); return;
    case 'ding': note(c, out, 88, t, 0.7, 0.3); note(c, out, 100, t, 0.3, 0.08); return;
    case 'exclamation': note(c, out, 79, t, 0.35, 0.28, 'triangle'); note(c, out, 84, t + 0.12, 0.5, 0.25, 'triangle'); return;
    case 'critical': note(c, out, 55, t, 0.45, 0.35, 'square'); note(c, out, 49, t + 0.12, 0.5, 0.25, 'square'); return;
    case 'notify': note(c, out, 81, t, 0.3, 0.22); note(c, out, 88, t + 0.08, 0.5, 0.18); return;
    case 'recycle': for (let i = 0; i < 10; i++) noise(c, out, t + i * 0.04 + Math.random() * 0.02, 0.06, 0.35, 1800 + Math.random() * 3000, 1.5); return;
    case 'click': noise(c, out, t, 0.018, 0.5, 2600, 4); noise(c, out, t + 0.045, 0.012, 0.25, 3400, 5); return;
  }
}
