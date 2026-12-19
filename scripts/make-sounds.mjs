// Renders Fruit X's original boot chime to public/sounds/boot-chime.mp3.
// One warm, sustained E-flat major (add 9) chord with a soft attack and a long bloom.
// It's an original composition (different key, voicing and timbre from any real startup sound).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const SR = 44100;
const DUR = 6.0;
const N = Math.floor(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
// Eb2 Bb2 Eb3 G3 Bb3 F4 G4 Bb4 Eb5
const notes = [39, 46, 51, 55, 58, 65, 67, 70, 75];
const partials = [[1, 1], [2, 0.42], [3, 0.2], [4, 0.11], [5, 0.05], [6, 0.03]];
notes.forEach((m, ni) => {
  const f0 = hz(m);
  const pan = (ni / (notes.length - 1)) * 1.2 - 0.6;
  const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  const amp = 0.16 * (m < 50 ? 1.15 : m > 70 ? 0.6 : 0.9);
  const delay = ni * 0.006; // slight strum
  for (const det of [-2.5, 2.5]) {
    const ratio = Math.pow(2, det / 1200);
    partials.forEach(([p, a], pi) => {
      const f = f0 * p * ratio;
      if (f > 9000) return;
      const decay = 3.8 / (1 + pi * 0.9);
      let phase = Math.random() * Math.PI * 2;
      const w = 2 * Math.PI * f / SR;
      for (let i = Math.floor(delay * SR); i < N; i++) {
        const t = i / SR - delay;
        const attack = 1 - Math.exp(-t / 0.07);
        const bloom = 1 + 0.35 * Math.sin(Math.min(t / 0.9, 1) * Math.PI / 2);
        const env = attack * bloom * Math.exp(-t / decay);
        const s = Math.sin(phase) * a * amp * env * 0.5;
        phase += w * (1 + 0.0008 * Math.sin(2 * Math.PI * 4.8 * t));
        L[i] += s * gl; R[i] += s * gr;
      }
    });
  }
});
// Schroeder reverb
function reverb(x, seed) {
  const combs = [1557, 1617, 1491, 1422].map((d) => d + seed);
  const out = new Float32Array(x.length);
  for (const d of combs) {
    const buf = new Float32Array(d); let idx = 0, lp = 0;
    for (let i = 0; i < x.length; i++) {
      const y = buf[idx]; lp = y * 0.8 + lp * 0.2; buf[idx] = x[i] + lp * 0.84; idx = (idx + 1) % d; out[i] += y * 0.25;
    }
  }
  for (const d of [225, 556, 441]) {
    const buf = new Float32Array(d); let idx = 0;
    for (let i = 0; i < out.length; i++) {
      const b = buf[idx]; const y = -out[i] + b; buf[idx] = out[i] + b * 0.5; out[i] = y; idx = (idx + 1) % d;
    }
  }
  return out;
}
const wl = reverb(L, 0), wr = reverb(R, 23);
let peak = 0;
for (let i = 0; i < N; i++) { L[i] = L[i] * 0.78 + wl[i] * 0.32; R[i] = R[i] * 0.78 + wr[i] * 0.32; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const fadeStart = N - SR * 0.8;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const f = i > fadeStart ? 1 - (i - fadeStart) / (N - fadeStart) : 1;
  buf.writeInt16LE(Math.round((L[i] / peak) * 0.89 * f * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round((R[i] / peak) * 0.89 * f * 32767), 46 + i * 4);
}
fs.mkdirSync('public/sounds', { recursive: true });
const wav = '/tmp/fruitx-boot-chime.wav';
fs.writeFileSync(wav, buf);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '192k', 'public/sounds/boot-chime.mp3']);
console.log('wrote public/sounds/boot-chime.mp3', fs.statSync('public/sounds/boot-chime.mp3').size);
