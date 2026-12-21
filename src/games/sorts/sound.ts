// Sorts sound effects: paper, cardboard and tape, synthesized live (all original).
import { audio } from '../../core/sound';
import { burst, thump } from '../audio';

export type SortsSound = 'rustle' | 'flutter' | 'flaps' | 'tape' | 'stamp' | 'tick';
export function playSorts(name: SortsSound, on: boolean) {
  if (!on) return;
  const c = audio(); if (!c) return;
  const out = c.createGain(); out.gain.value = 0.5; out.connect(c.destination);
  const t = c.currentTime + 0.01;
  switch (name) {
    case 'rustle': // a scroll rolling up
      for (let i = 0; i < 7; i++) burst(c, out, t + i * 0.055 + Math.random() * 0.02, 0.06 + Math.random() * 0.05, 2600 + Math.random() * 2400, 1.4, 0.25);
      return;
    case 'flutter': // sixteen slips leaving the box
      for (let i = 0; i < 16; i++) burst(c, out, t + i * 0.045 + Math.random() * 0.03, 0.04 + Math.random() * 0.04, 3200 + Math.random() * 3000, 2.2, 0.16);
      return;
    case 'flaps': // cardboard flaps folding shut
      burst(c, out, t, 0.09, 900, 0.9, 0.35); thump(c, out, t + 0.02, 140, 70, 0.14, 0.5);
      burst(c, out, t + 0.16, 0.08, 1100, 0.9, 0.3); thump(c, out, t + 0.17, 120, 60, 0.13, 0.45);
      return;
    case 'tape': // tape pulled off the roll
      burst(c, out, t, 0.34, 700, 3, 0.22, 3400);
      burst(c, out, t + 0.05, 0.3, 1800, 6, 0.12, 5200);
      return;
    case 'stamp': // a rubber stamp
      burst(c, out, t, 0.03, 2400, 1, 0.3); thump(c, out, t, 180, 55, 0.2, 0.7);
      return;
    case 'tick':
      burst(c, out, t, 0.035, 4200, 3, 0.12);
      return;
  }
}
