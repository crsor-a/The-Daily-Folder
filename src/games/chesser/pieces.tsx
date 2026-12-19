// Chesser's piece set: original, modern, geometric. Ivory and gunmetal, lit from the upper left.
// One shared <defs> sprite (PieceDefs) holds the gradients; pieces reference them by id.
import type { ReactElement } from 'react';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PieceColor = 'w' | 'b';

const BASE = 'M21 89 Q21 82 28 81 H72 Q79 82 79 89 V91 H21 Z';
const COLLAR = 'M29 81 Q29 76 35 75 H65 Q71 76 71 81 Z';
const SHAPES: Record<PieceType, string[]> = {
  p: [BASE, COLLAR, 'M38 75 Q43 63 44 54 H56 Q57 63 62 75 Z', 'M37 54 Q37 49 42 48 H58 Q63 49 63 54 Z', 'M50 22 A14 14 0 1 1 49.9 22 Z'],
  r: [BASE, COLLAR, 'M34 75 L37 41 H63 L66 75 Z', 'M31 41 V21 H39 V28 H46 V21 H54 V28 H61 V21 H69 V41 Z'],
  b: [BASE, COLLAR, 'M37 75 Q41 65 43 58 H57 Q59 65 63 75 Z', 'M36 58 Q36 53 41 52 H59 Q64 53 64 58 Z', 'M50 13 C65 23 68 40 59 52 H41 C32 40 35 23 50 13 Z', 'M50 4 A4.5 4.5 0 1 1 49.9 4 Z'],
  q: [BASE, COLLAR, 'M35 75 Q40 61 41 51 H59 Q60 61 65 75 Z', 'M35 51 Q35 46 40 45 H60 Q65 46 65 51 Z', 'M38 45 L30 22 L43 33 L50 15 L57 33 L70 22 L62 45 Z', 'M30 16 A4 4 0 1 1 29.9 16 Z', 'M50 8 A4 4 0 1 1 49.9 8 Z', 'M70 16 A4 4 0 1 1 69.9 16 Z'],
  k: [BASE, COLLAR, 'M35 75 Q40 61 41 49 H59 Q60 61 65 75 Z', 'M35 49 Q35 44 40 43 H60 Q65 44 65 49 Z', 'M38 43 Q34 29 50 27 Q66 29 62 43 Z', 'M47 27 V19 H42 V14 H47 V7 H53 V14 H58 V19 H53 V27 Z'],
  n: [BASE, COLLAR, 'M33 75 C33 63 39 55 46 49 C39 51 31 55 26 53 C21 51 20 45 24 42 L39 29 C41 22 46 16 52 14 L54 7 L59 14 C70 17 76 29 76 43 C76 57 69 67 67 75 Z'],
};
const DETAIL: Partial<Record<PieceType, string>> = {
  b: 'M55 25 L45 38', n: 'M58 17 C67 23 71 35 70 50', k: 'M40 43 H60', q: 'M40 45 H60', r: 'M36 45 H64',
};
const EYE: Partial<Record<PieceType, [number, number]>> = { n: [46, 27] };

export function PieceDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <linearGradient id="cz-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#eceae4" /><stop offset="1" stopColor="#b9b8b2" /></linearGradient>
        <linearGradient id="cz-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6b737e" /><stop offset="0.4" stopColor="#2c3138" /><stop offset="1" stopColor="#0c0e11" /></linearGradient>
        <linearGradient id="cz-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="rgba(255,255,255,.55)" /><stop offset="0.28" stopColor="rgba(255,255,255,.08)" /><stop offset="0.5" stopColor="rgba(255,255,255,0)" /></linearGradient>
        <filter id="cz-shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#000" floodOpacity=".45" /></filter>
      </defs>
    </svg>
  );
}

export function Piece({ type, color, size = 52, shadow = true }: { type: PieceType; color: PieceColor; size?: number; shadow?: boolean }): ReactElement {
  const fill = color === 'w' ? 'url(#cz-w)' : 'url(#cz-b)';
  const stroke = color === 'w' ? '#25282e' : '#030405';
  const line = color === 'w' ? '#5a5e66' : '#8d96a1';
  const eye = EYE[type];
  return (
    <svg className={`cz-piece cz-piece-${color}${type}`} viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <g filter={shadow ? 'url(#cz-shadow)' : undefined}>
        {SHAPES[type].map((d, i) => <path key={i} d={d} fill={fill} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />)}
      </g>
      {SHAPES[type].map((d, i) => <path key={`s${i}`} d={d} fill="url(#cz-sheen)" />)}
      {DETAIL[type] && <path d={DETAIL[type]} stroke={line} strokeWidth="2.2" strokeLinecap="round" fill="none" opacity=".85" />}
      {eye && <circle cx={eye[0]} cy={eye[1]} r="2.6" fill={color === 'w' ? '#25282e' : '#c9d1da'} />}
      {color === 'b' && <path d={SHAPES[type][SHAPES[type].length - 1]} fill="none" stroke="rgba(190,200,212,.35)" strokeWidth="1" transform="translate(-.6 -.6)" />}
    </svg>
  );
}
