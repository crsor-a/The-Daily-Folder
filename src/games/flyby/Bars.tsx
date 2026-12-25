// The three bars at the top: Easy, Medium and Hard Catch. The one being played opens out into a gauge of water in five stretches, with the float on it for a clock (gauge.ts).
// They count how far you are. They never say how you're doing.
import { useEffect, useRef } from 'react';
import { calm } from '../../voxel/useScreens';
import { Gauge } from './gauge';
import { Letters } from './Letters';
import { catchOf, EACH, TIME } from './logic';

export const CATCHES = ['Easy Catch', 'Medium Catch', 'Hard Catch'];
export interface Clock { /** The banner being played, 0 to 15. */ n: number; /** When it came into view (performance.now), or null while nothing is in view. */ from: number | null }
/** clock is read every frame. now: which catch is open; it runs ahead of the banner while the sky changes. */
export function Bars({ n, now, clock, still }: { n: number; now: number; clock: () => Clock; /** Frozen, because the player is away. */ still: boolean }) {
  return <div className="fb-bars" role="group" aria-label={`${CATCHES[now]}, banner ${Math.min(EACH, n - now * EACH + 1)} of ${EACH}`}>
    {CATCHES.map((name, i) => { const open = i === now, done = i < now ? EACH : i === now ? n - now * EACH : 0; return <div key={name} className={`fb-bar${open ? ' is-open' : i < now ? ' is-done' : ''}`}>
      <div className="fb-name"><Letters text={name} high={open ? 13 : 11} color="#143c33" silent />{!open && <span className="fb-knots" aria-hidden>{Array.from({ length: EACH }, (_, k) => <i key={k} className={k < done ? 'is-on' : ''} />)}</span>}</div>
      {open && <Water clock={clock} level={i} still={still} />}</div>; })}
  </div>;
}
function Water({ clock, level, still }: { clock: () => Clock; level: number; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), held = useRef(still), read = useRef(clock); held.current = still; read.current = clock;
  useEffect(() => {
    const e = ref.current, c = e?.getContext?.('2d'); if (!e || !c) return; const g = new Gauge(calm()); let id = 0, last = performance.now(), was = read.current().n;
    const frame = () => {
      id = requestAnimationFrame(frame); const now = performance.now(), dt = (now - last) / 1000; last = now; if (held.current || document.hidden) return; const w = e.clientWidth, h = e.clientHeight, k = Math.min(3, Math.max(1, devicePixelRatio || 1)); if (w < 60) return;   // still opening out
      if (e.width !== Math.round(w * k) || e.height !== Math.round(h * k)) { e.width = Math.round(w * k); e.height = Math.round(h * k); }
      const s = read.current(), spent = s.from === null ? 0 : Math.min(TIME, now - s.from); if (s.n !== was) { if (catchOf(s.n) === level && s.n > was) g.tug(); was = s.n; }
      c.setTransform(k, 0, 0, k, 0, 0); g.draw(c, w, h, h - 11, dt, level, { at: Math.max(0, Math.min(EACH, s.n - level * EACH + spent / TIME)), live: s.from !== null, left: (TIME - spent) / 1000 });
    };
    id = requestAnimationFrame(frame); return () => cancelAnimationFrame(id);
  }, [level]);
  return <canvas ref={ref} className="fb-water" aria-hidden />;
}
