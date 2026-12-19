// Sorts artwork: the kraft cardboard bin, the four-strand ribbon braid, the hanging ribbon tail,
// paper slips and the bow. All drawn here as SVG; nothing is copied from anywhere.
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { RIBBONS } from './logic';

const useUid = () => useId().replace(/:/g, '');

/** Kraft grain and a rough "printed ink" look, shared by the bin's layers. */
function Filters({ id }: { id: string }) {
  return (
    <>
      <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="1.4 0.045" numOctaves="2" seed="7" result="n" />
        <feColorMatrix in="n" values="0 0 0 0 0.32  0 0 0 0 0.2  0 0 0 0 0.07  0 0 0 0.55 -0.12" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <filter id={`${id}-ink`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="t" />
        <feDisplacementMap in="SourceGraphic" in2="t" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="1" seed="9" result="s" />
        <feColorMatrix in="s" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.25" result="m" />
        <feComposite in="d" in2="m" operator="in" />
      </filter>
    </>
  );
}

const FRONT = 'M40 70 H360 L355 178 H45 Z';
const RIM = 'M40 70 L58 50 H342 L360 70 Z';

/** Behind the scroll: the box's inside, its back flap and side flaps. */
export function BinBack({ open = true }: { open?: boolean }) {
  const id = useUid();
  return (
    <svg className={`sx-bin sx-bin-back ${open ? 'is-open' : 'is-closed'}`} viewBox="0 0 400 180" width="400" height="180" aria-hidden>
      <defs>
        <Filters id={id} />
        <linearGradient id={`${id}-in`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5d2e" /><stop offset="0.55" stopColor="#5d3c1a" /><stop offset="1" stopColor="#3e2710" /></linearGradient>
        <linearGradient id={`${id}-bf`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#a8743c" /><stop offset="1" stopColor="#c99659" /></linearGradient>
        <linearGradient id={`${id}-sf`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c28c4e" /><stop offset="1" stopColor="#a7733b" /></linearGradient>
      </defs>
      <g className="sx-flap sx-flap-back">
        <path d="M62 50 H338 L346 10 Q347 7 344 7 H56 Q53 7 54 10 Z" fill={`url(#${id}-bf)`} stroke="#8c5f2c" strokeWidth="1" />
        <path d="M62 50 H338 L346 10 Q347 7 344 7 H56 Q53 7 54 10 Z" filter={`url(#${id}-grain)`} />
        <path d="M56 11 H344" stroke="#e2bb84" strokeWidth="1.2" opacity=".7" />
      </g>
      <g className="sx-flap sx-flap-left">
        <path d="M40 70 L58 50 L30 24 Q27 22 25 25 L6 52 Q5 55 8 56 Z" fill={`url(#${id}-sf)`} stroke="#8c5f2c" strokeWidth="1" />
        <path d="M40 70 L58 50 L30 24 Q27 22 25 25 L6 52 Q5 55 8 56 Z" filter={`url(#${id}-grain)`} />
      </g>
      <g className="sx-flap sx-flap-right">
        <path d="M360 70 L342 50 L370 24 Q373 22 375 25 L394 52 Q395 55 392 56 Z" fill={`url(#${id}-sf)`} stroke="#8c5f2c" strokeWidth="1" />
        <path d="M360 70 L342 50 L370 24 Q373 22 375 25 L394 52 Q395 55 392 56 Z" filter={`url(#${id}-grain)`} />
      </g>
      <path d={RIM} fill={`url(#${id}-in)`} />
      <path d="M58 50 H342" stroke="#3a240e" strokeWidth="1.5" opacity=".6" />
    </svg>
  );
}

/** In front of the scroll: the front flap and the printed front of the box. */
export function BinFront({ stamp, sub, open = true, mark }: { stamp: string; sub: string; open?: boolean; mark?: 'unpacked' | 'expired' }) {
  const id = useUid();
  return (
    <svg className={`sx-bin sx-bin-front ${open ? 'is-open' : 'is-closed'}`} viewBox="0 0 400 180" width="400" height="180" aria-hidden>
      <defs>
        <Filters id={id} />
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dcab6a" /><stop offset="1" stopColor="#b47f45" /></linearGradient>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="rgba(80,45,10,.28)" /><stop offset="0.08" stopColor="rgba(80,45,10,0)" /><stop offset="0.92" stopColor="rgba(80,45,10,0)" /><stop offset="1" stopColor="rgba(80,45,10,.34)" /></linearGradient>
        <linearGradient id={`${id}-ff`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6bb80" /><stop offset="1" stopColor="#d2a062" /></linearGradient>
        <linearGradient id={`${id}-lid`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cf9c5c" /><stop offset="1" stopColor="#e2b77c" /></linearGradient>
        <linearGradient id={`${id}-tape`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(246,232,196,.92)" /><stop offset="1" stopColor="rgba(226,205,156,.92)" /></linearGradient>
        <radialGradient id={`${id}-sh`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgba(60,40,15,.35)" /><stop offset="1" stopColor="rgba(60,40,15,0)" /></radialGradient>
      </defs>
      <ellipse cx="200" cy="176" rx="176" ry="6" fill={`url(#${id}-sh)`} />
      {/* front face */}
      <path d={FRONT} fill={`url(#${id}-f)`} stroke="#8c5f2c" strokeWidth="1" />
      <path d={FRONT} filter={`url(#${id}-grain)`} />
      <path d={FRONT} fill={`url(#${id}-edge)`} />
      {/* printed label: barcode, the stamp, this-side-up */}
      <g filter={`url(#${id}-ink)`} opacity=".82">
        <rect x="62" y="122" width="44" height="34" rx="2" fill="#f3e6c8" />
        {[0, 3, 5, 9, 11, 14, 18, 20, 23, 26, 28, 31, 34, 36].map((x, i) => <rect key={x} x={66 + x} y="126" width={i % 3 === 0 ? 2 : 1.2} height="20" fill="#2a1d10" />)}
        <text x="84" y="153" textAnchor="middle" fontSize="5" fontFamily="'Inter Variable', sans-serif" fill="#2a1d10" letterSpacing=".5">0016 4X4</text>
        <rect x="128" y="116" width="144" height="46" rx="6" fill="none" stroke="#2a1d10" strokeWidth="2.2" />
        <rect x="132" y="120" width="136" height="38" rx="4" fill="none" stroke="#2a1d10" strokeWidth=".9" />
        <text x="200" y="142" textAnchor="middle" fontSize="20" fontWeight="700" fontFamily="'Fraunces Variable', Georgia, serif" fill="#2a1d10" letterSpacing="5">{stamp}</text>
        <text x="200" y="153" textAnchor="middle" fontSize="6.4" fontWeight="700" fontFamily="'Inter Variable', sans-serif" fill="#2a1d10" letterSpacing="1.6">{sub}</text>
        <g transform="translate(300 122)" fill="#2a1d10">
          <path d="M6 22 V8 H2 L9 0 L16 8 H12 V22 Z M22 22 V8 H18 L25 0 L32 8 H28 V22 Z" />
          <rect x="1" y="25" width="32" height="2.4" />
          <text x="17" y="35" textAnchor="middle" fontSize="5" fontWeight="700" fontFamily="'Inter Variable', sans-serif" letterSpacing=".6">THIS SIDE UP</text>
        </g>
      </g>
      {/* open: the front flap folded down over the front */}
      <g className="sx-flap sx-flap-front">
        <path d="M40 70 H360 L366 100 Q367 103 364 103 H36 Q33 103 34 100 Z" fill={`url(#${id}-ff)`} stroke="#8c5f2c" strokeWidth="1" />
        <path d="M40 70 H360 L366 100 Q367 103 364 103 H36 Q33 103 34 100 Z" filter={`url(#${id}-grain)`} />
        <path d={`M36 102 ${Array.from({ length: 41 }, (_, i) => `q4 ${i % 2 ? 2.4 : -2.4} 8 0`).join(' ')}`} transform="translate(0 -1) scale(1 1)" fill="none" stroke="#a46f35" strokeWidth="1" opacity=".75" />
        <path d="M42 72 H358" stroke="#f1cf9a" strokeWidth="1.2" opacity=".8" />
      </g>
      {/* closed: the lid, with tape along the seam and down the front */}
      <g className="sx-lid">
        <path d={RIM} fill={`url(#${id}-lid)`} stroke="#8c5f2c" strokeWidth="1" />
        <path d={RIM} filter={`url(#${id}-grain)`} />
        <path d="M49 60 H351" stroke="#8c5f2c" strokeWidth="1.2" opacity=".7" />
        <g className="sx-tape">
          <path d="M46 56 H354 L355 64 H45 Z M186 64 H214 V96 L211 99 L207 96 L203 99 L199 96 L195 99 L191 96 L188 99 L186 96 Z" fill={`url(#${id}-tape)`} />
          <path d="M46 56 H354" stroke="rgba(255,255,255,.7)" strokeWidth="1" />
        </g>
      </g>
      {mark && (
        <g className="sx-mark" transform="rotate(-9 200 135)">
          <g filter={`url(#${id}-ink)`}>
            <rect x="118" y="113" width="164" height="44" rx="5" fill="rgba(243,230,200,.55)" stroke="#b23a22" strokeWidth="3" />
            <rect x="123" y="118" width="154" height="34" rx="3" fill="none" stroke="#b23a22" strokeWidth="1.2" />
            <text x="200" y="143" textAnchor="middle" fontSize="21" fontWeight="800" fontFamily="'Inter Variable', sans-serif" fill="#b23a22" letterSpacing="4">{mark === 'unpacked' ? 'UNPACKED' : 'EXPIRED'}</text>
          </g>
        </g>
      )}
    </svg>
  );
}

/** Four ribbons braided together, gently swaying. Strands pass over and under one another. */
export function Braid({ width = 300, height = 30, still = false, tied = false }: { width?: number; height?: number; still?: boolean; tied?: boolean }) {
  const [t, setT] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (still) return;
    let last = performance.now();
    const step = (now: number) => {
      if (!document.hidden) setT((v) => v + (now - last) / 1000);
      last = now; raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [still]);
  const mid = height / 2; const amp = height * 0.27; const k = (Math.PI * 2) / 92;
  const back: ReactElement[] = []; const front: ReactElement[] = [];
  const bid = useUid();
  RIBBONS.forEach((r, i) => {
    const ph = (i * Math.PI) / 2;
    const pts: [number, number, number][] = [];
    for (let x = 8; x <= width - 8; x += 3) {
      const a = k * x + ph - t * 0.7;
      const taper = Math.min(1, (x - 8) / 40, (width - 8 - x) / 40);
      pts.push([x, mid + Math.sin(a) * amp * (0.35 + 0.65 * taper), Math.cos(a)]);
    }
    let seg: [number, number][] = []; let depth = pts[0][2] >= 0;
    const flush = (key: string) => {
      if (seg.length < 2) return;
      const d = 'M' + seg.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(2)}`).join(' L');
      const el = (
        <g key={key}>
          <path d={d} stroke={depth ? r.color : r.dark} strokeWidth="4.2" strokeLinecap="round" fill="none" />
          {depth && <path d={d} stroke={r.light} strokeWidth="1.1" strokeLinecap="round" fill="none" opacity=".75" transform="translate(0 -1)" />}
        </g>
      );
      (depth ? front : back).push(el);
    };
    pts.forEach(([x, y, c], j) => {
      const now = c >= 0;
      if (now !== depth) { seg.push([x, y]); flush(`${i}-${j}`); seg = [[x, y]]; depth = now; } else seg.push([x, y]);
    });
    flush(`${i}-end`);
  });
  return (
    <svg className={`sx-braid ${tied ? 'is-tied' : ''}`} viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden>
      <defs>
        <linearGradient id={`${bid}-fade`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.1" stopColor="#fff" stopOpacity="1" /><stop offset="0.9" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id={`${bid}-mask`}><rect width={width} height={height} fill={`url(#${bid}-fade)`} /></mask>
      </defs>
      <g mask={`url(#${bid}-mask)`}>{back}{front}</g>
      {tied && <g transform={`translate(${width / 2} ${mid})`}><Bow /></g>}
    </svg>
  );
}

/** A small bow: two loops, a knot and two forked tails. Drawn around (0,0). */
export function Bow({ color = RIBBONS[0].color, dark = RIBBONS[0].dark, light = RIBBONS[0].light, scale = 1 }: { color?: string; dark?: string; light?: string; scale?: number }) {
  return (
    <g className="sx-bow" transform={`scale(${scale})`}>
      <path d="M-2 2 L-9 17 L-6 15 L-4 19 Z M2 2 L9 17 L6 15 L4 19 Z" fill={dark} />
      <path d="M-2 -1 C-10 -12 -22 -10 -19 -1 C-17 6 -8 4 -2 1 Z" fill={color} stroke={dark} strokeWidth=".8" />
      <path d="M2 -1 C10 -12 22 -10 19 -1 C17 6 8 4 2 1 Z" fill={color} stroke={dark} strokeWidth=".8" />
      <path d="M-15 -4 C-12 -8 -7 -6 -4 -2" stroke={light} strokeWidth="1.2" fill="none" />
      <rect x="-3.5" y="-3.5" width="7" height="7" rx="2" fill={color} stroke={dark} strokeWidth=".8" />
    </g>
  );
}

/** The ribbon tail that hangs from the scroll's roll down over the front of the box. */
export function RibbonTail() {
  const r = RIBBONS[0];
  return (
    <svg className="sx-tail" viewBox="0 0 40 170" width="40" height="170" aria-hidden>
      <defs>
        <linearGradient id="sx-tail-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={r.dark} /><stop offset="0.45" stopColor={r.color} /><stop offset="1" stopColor={r.light} /></linearGradient>
      </defs>
      <path d="M14 0 H25 C27 40 33 60 28 95 C24 125 30 140 31 160 L25 152 L19 166 C18 140 12 122 15 95 C18 64 12 40 14 0 Z" fill="url(#sx-tail-g)" />
      <path d="M22 2 C24 40 29 62 25 95" stroke={r.light} strokeWidth="1" fill="none" opacity=".7" />
      <path d="M15 96 C18 104 26 104 28 96" stroke={r.dark} strokeWidth="1" fill="none" opacity=".5" />
    </svg>
  );
}
