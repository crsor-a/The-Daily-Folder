// Autocomplete sound effects: message pops, a send swoosh, the last-seconds tick (all original).
import { audio } from '../../core/sound';
import { burst, tone } from '../audio';

export type AcSound = 'receive' | 'send' | 'auto' | 'tick' | 'start' | 'end' | 'save' | 'move';
const note = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export function playAc(name: AcSound, on: boolean) {
  if (!on) return;
  const c = audio(); if (!c) return;
  const out = c.createGain(); out.gain.value = 0.4; out.connect(c.destination);
  const t = c.currentTime + 0.01;
  switch (name) {
    case 'receive': tone(c, out, t, note(84), 0.09, 0.09); tone(c, out, t + 0.05, note(91), 0.14, 0.07); return;
    case 'send': burst(c, out, t, 0.16, 900, 1.6, 0.12, 4200); tone(c, out, t + 0.08, note(88), 0.12, 0.05); return;
    case 'auto': tone(c, out, t, note(79), 0.16, 0.08, 'triangle'); tone(c, out, t + 0.1, note(78), 0.22, 0.08, 'triangle'); return;
    case 'tick': tone(c, out, t, note(96), 0.04, 0.05, 'square'); return;
    case 'move': tone(c, out, t, note(100), 0.03, 0.03); return;
    case 'start': [72, 79, 84].forEach((m, i) => tone(c, out, t + i * 0.06, note(m), 0.5, 0.06, 'triangle')); return;
    case 'end': tone(c, out, t, note(81), 0.4, 0.05, 'sine'); tone(c, out, t + 0.12, note(76), 0.6, 0.04, 'sine'); return;
    case 'save': [76, 83, 88].forEach((m, i) => tone(c, out, t + i * 0.07, note(m), 0.6, 0.05, 'triangle')); return;
  }
}
