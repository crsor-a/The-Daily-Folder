// Chesser sound effects: weighted pieces on a felt-backed board, and a few quiet chimes (all original).
import { audio } from '../../core/sound';
import { burst, thump, tone } from '../audio';

export type ChesserSound = 'pick' | 'place' | 'capture' | 'undo' | 'lock' | 'begin' | 'finish' | 'save';
const note = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export function playChesser(name: ChesserSound, on: boolean) {
  if (!on) return;
  const c = audio(); if (!c) return;
  const out = c.createGain(); out.gain.value = 0.45; out.connect(c.destination);
  const t = c.currentTime + 0.01;
  switch (name) {
    case 'pick': burst(c, out, t, 0.03, 3800, 4, 0.08); return;
    case 'place': thump(c, out, t, 210, 120, 0.09, 0.55); burst(c, out, t, 0.035, 2200, 2.5, 0.18); return;
    case 'capture':
      thump(c, out, t, 230, 120, 0.08, 0.5); burst(c, out, t, 0.03, 2400, 2.5, 0.16);
      thump(c, out, t + 0.07, 190, 100, 0.1, 0.45); burst(c, out, t + 0.07, 0.035, 1900, 2.5, 0.14);
      return;
    case 'undo': burst(c, out, t, 0.12, 1400, 1.2, 0.08, 600); return;
    case 'lock': tone(c, out, t, note(76), 0.25, 0.08, 'triangle'); tone(c, out, t + 0.06, note(83), 0.35, 0.06, 'triangle'); return;
    case 'begin': [57, 64, 69, 76].forEach((m, i) => tone(c, out, t + i * 0.07, note(m), 1.1, 0.07, 'triangle')); return;
    case 'finish': [64, 69, 71, 76, 81].forEach((m, i) => tone(c, out, t + i * 0.09, note(m), 1.3, 0.07, 'triangle')); return;
    case 'save': thump(c, out, t, 160, 70, 0.16, 0.5); tone(c, out, t + 0.05, note(88), 0.5, 0.05, 'sine'); return;
  }
}
