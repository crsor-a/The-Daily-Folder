// The banners' own lettering, for the few big words in the window: an aeroplane's tail number.
import { useEffect, useRef } from 'react';
import { lay, write, type Pen } from './scene/lettering';

export const TAIL: Pen = { thick: 2, corner: 'cut' };
/** Words in the tail-number lettering. high: how tall a capital is, in CSS pixels. */
export function Letters({ text, high, color, pen = TAIL, className, silent = false }: { text: string; high: number; color: string; pen?: Pen; className?: string; /** Said by something else already. */ silent?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), line = lay(text, pen), u = high / (10 + pen.thick), wide = Math.ceil(line.wide * u + (pen.lean ?? 0) * high * 0.5) + 2, tall = Math.ceil(high * 1.24) + 2;
  useEffect(() => {
    const e = ref.current, c = e?.getContext?.('2d'); if (!e || !c) return; const k = Math.min(3, Math.max(1, devicePixelRatio || 1)); e.width = wide * k; e.height = tall * k; c.scale(k, k); c.clearRect(0, 0, wide, tall); c.strokeStyle = c.fillStyle = color; write(c, lay(text, pen), pen, 1, high + 1, high);
  }, [text, high, color, pen, wide, tall]);
  return <canvas ref={ref} className={className} style={{ width: wide, height: tall, display: 'block', marginBottom: high - tall + 1 }} role={silent ? undefined : 'img'} aria-label={silent ? undefined : text} aria-hidden={silent || undefined} />;
}
