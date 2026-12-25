// The title: a cloth banner on two ropes, towed by something just out of the picture. Pressing start opens its throttle.
import { useEffect, useRef } from 'react';
import { calm } from '../../voxel/useScreens';
import { lay, write, type Pen } from './scene/lettering';

const HIGH = 158, ROPE = 112, PEN: Pen = { thick: 2.5, corner: 'cut', lean: 0.2 }, RED = '#cf2c1c', CREAM = '#fbf3df', GREEN = '#143c33';
/** The cloth lying flat. */
function cloth(text: string, k: number) {
  const line = lay(text, PEN), cap = 84, u = cap / (10 + PEN.thick), pad = 52, tail = 78, wide = Math.ceil(line.wide * u + pad * 2 + tail), e = document.createElement('canvas'); e.width = wide * k; e.height = HIGH * k; const c = e.getContext('2d')!; c.scale(k, k);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(wide, 0); c.lineTo(wide - tail * 0.62, HIGH / 2); c.lineTo(wide, HIGH); c.lineTo(0, HIGH); c.closePath(); c.save(); c.clip(); c.fillStyle = RED; c.fillRect(0, 0, wide, HIGH); c.fillStyle = CREAM; c.fillRect(0, 9, wide, 5); c.fillRect(0, HIGH - 14, wide, 5); c.fillStyle = GREEN; c.fillRect(0, 0, 11, HIGH); c.fillStyle = CREAM; for (const y of [12, HIGH - 12]) { c.beginPath(); c.arc(5.5, y, 2, 0, 7); c.fill(); } c.restore();
  c.strokeStyle = c.fillStyle = 'rgb(90 12 4 / .5)'; write(c, line, PEN, pad + 4, HIGH / 2 + cap / 2 + 4, cap); c.strokeStyle = c.fillStyle = CREAM; write(c, line, PEN, pad, HIGH / 2 + cap / 2, cap); return { e, wide };
}
export function Ribbon({ text, away }: { text: string; /** It's on its way out. */ away: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), going = useRef(away); going.current = away;
  useEffect(() => {
    const e = ref.current, c = e?.getContext?.('2d'); if (!e || !c) return; const k = Math.min(2, Math.max(1, devicePixelRatio || 1)), flat = cloth(text, k), W = ROPE + flat.wide + 8, H = HIGH + 84, still = calm(); let id = 0, t = 0, fast = 0, last = performance.now();
    e.width = W * k; e.height = H * k; e.style.width = `${W}px`; e.style.height = `${H}px`;
    const draw = () => {
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); const mid = H / 2, STEP = 2, flap = 1 + fast * 0.8, wave = (x: number) => { const s = x / flat.wide; return (Math.sin(x * 0.0165 - t * 3.1) * 13 + Math.sin(x * 0.031 - t * 4.7 + 1) * 4.5) * (0.12 + s * 0.95) * flap; }, slope = (x: number) => (wave(x + 2) - wave(x - 2)) / 4;
      const tow = -26 + Math.sin(t * 0.9) * 5; c.strokeStyle = 'rgb(20 30 28 / .85)'; c.lineWidth = 1.6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-4, mid + tow); c.quadraticCurveTo(ROPE * 0.55, mid + tow * 0.4 + s * HIGH * 0.12 + 5, ROPE, mid + s * HIGH * 0.5 + wave(0)); c.stroke(); }
      for (let x = 0; x < flat.wide; x += STEP) { const y = wave(x), s = slope(x), w = Math.min(STEP, flat.wide - x); c.drawImage(flat.e, x * k, 0, w * k, HIGH * k, ROPE + x, mid - HIGH / 2 + y, w + 1, HIGH); }
      c.globalCompositeOperation = 'source-atop'; for (let x = 0; x < flat.wide; x += STEP) { const s = slope(x); c.fillStyle = s > 0 ? `rgb(38 4 8 / ${Math.min(0.42, s * 0.85)})` : `rgb(255 240 214 / ${Math.min(0.24, -s * 0.5)})`; c.fillRect(ROPE + x, 0, STEP, H); } c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#e9c46a'; c.fillRect(ROPE - 3, mid - HIGH / 2 - 5 + wave(0), 5, HIGH + 10);
    };
    const frame = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; fast += ((going.current ? 1 : 0) - fast) * dt * 5; t += dt * (1 + fast * 1.6); draw(); id = requestAnimationFrame(frame); };
    if (still) draw(); else id = requestAnimationFrame(frame); return () => cancelAnimationFrame(id);
  }, [text]);
  return <h1 className={`fb-ribbon${away ? ' is-off' : ''}`} aria-label={text}><canvas ref={ref} aria-hidden /></h1>;
}
