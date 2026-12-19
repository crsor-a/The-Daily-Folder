// Renders GlassPanes RT's original startup sound to public/sounds/gp-startup.mp3:
// a bright four-note rising motif (G4 C5 E5 A5) over a warm C-major-add-6 pad. Original composition.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const SR = 44100, DUR = 4.2, N = Math.floor(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function voice(midi, start, len, amp, pan, bright) {
  const f = hz(midi), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = Math.floor(start * SR); i < Math.min(N, Math.floor((start + len) * SR)); i++) {
    const t = i / SR - start;
    const env = (1 - Math.exp(-t / 0.012)) * Math.exp(-t / (len * 0.45));
    let s = 0;
    [[1, 1], [2, 0.35 * bright], [3, 0.15 * bright], [4, 0.08 * bright]].forEach(([p, a]) => { s += Math.sin(2 * Math.PI * f * p * t) * a; });
    s *= amp * env; L[i] += s * gl; R[i] += s * gr;
  }
}
function pad(midis, start, len, amp) {
  for (const m of midis) for (const det of [-4, 4]) {
    const f = hz(m) * Math.pow(2, det / 1200);
    for (let i = Math.floor(start * SR); i < N; i++) {
      const t = i / SR - start; if (t > len) break;
      const env = Math.min(1, t / 0.6) * Math.exp(-Math.max(0, t - 0.8) / 1.4);
      const s = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * amp * env;
      L[i] += s * (det < 0 ? 0.8 : 0.5); R[i] += s * (det < 0 ? 0.5 : 0.8);
    }
  }
}
[67, 72, 76, 81].forEach((m, i) => voice(m, 0.05 + i * 0.22, 1.6, 0.32, -0.4 + i * 0.27, 1));
voice(84, 0.05 + 4 * 0.22, 2.2, 0.18, 0.2, 0.6);
pad([48, 55, 60, 64, 69], 0.3, 3.8, 0.06);
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const fadeStart = N - SR * 0.5;
for (let i = 0; i < N; i++) { const f = i > fadeStart ? 1 - (i - fadeStart) / (N - fadeStart) : 1; buf.writeInt16LE(Math.round(L[i] / peak * 0.88 * f * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] / peak * 0.88 * f * 32767), 46 + i * 4); }
fs.writeFileSync('/tmp/gp-startup.wav', buf);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', '/tmp/gp-startup.wav', '-codec:a', 'libmp3lame', '-b:a', '192k', 'public/sounds/gp-startup.mp3']);
console.log('wrote public/sounds/gp-startup.mp3');
