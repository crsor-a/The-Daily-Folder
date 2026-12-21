// Pretenses sound effects: gallery lights, a clinking glass, agreeable murmurs, an engraver (all original).
import { audio } from '../../core/sound';
import { burst, thump, tone } from '../audio';

export type PretensesSound = 'light' | 'clue' | 'card' | 'say' | 'engrave' | 'dim' | 'save';
export function playPretenses(name: PretensesSound, on: boolean) {
  if (!on) return;
  const c = audio(); if (!c) return;
  const out = c.createGain(); out.gain.value = 0.4; out.connect(c.destination);
  const t = c.currentTime + 0.01;
  switch (name) {
    case 'light': thump(c, out, t, 120, 55, 0.18, 0.5); burst(c, out, t, 0.03, 2600, 2, 0.2); tone(c, out, t + 0.03, 118, 0.5, 0.02, 'sawtooth'); return;
    case 'clue': tone(c, out, t, 2350, 0.5, 0.035); tone(c, out, t, 3710, 0.35, 0.02); return;
    case 'card': burst(c, out, t, 0.05, 3000, 1.5, 0.12); return;
    case 'say': [[132, 0], [104, 0.12], [168, 0.22]].forEach(([f, d]) => { tone(c, out, t + 0.45 + d, f, 0.32, 0.12, 'triangle'); tone(c, out, t + 0.62 + d, f * 0.86, 0.36, 0.12, 'triangle'); }); return;
    case 'engrave': for (let i = 0; i < 14; i++) burst(c, out, t + i * 0.075 + Math.random() * 0.02, 0.05, 4200 + Math.random() * 1500, 5, 0.09); return;
    case 'dim': thump(c, out, t, 90, 40, 0.5, 0.45); burst(c, out, t + 0.1, 0.5, 700, 0.8, 0.05, 200); return;
    case 'save': tone(c, out, t, 1568, 0.6, 0.05); tone(c, out, t + 0.09, 2093, 0.8, 0.04); return;
  }
}
