// Original GlassPanes RT icon set (48×48 grid): bright, rounded, soft shadow. Nothing here is copied.
import { useId, type ReactElement } from 'react';
import type { TicketBadge } from '../../../games/types';

type G = (n: string) => string;
type Draw = (g: G) => ReactElement;
const lin = (id: string, stops: [number, string][], x2 = 0, y2 = 1) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>{stops.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}</linearGradient>
);
const rad = (id: string, stops: [number, string][], cx = 0.4, cy = 0.35) => (
  <radialGradient id={id} cx={cx} cy={cy} r="0.75">{stops.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}</radialGradient>
);
const shadow = (g: G) => (
  <filter id={g('sh')} x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="1" dy="1.5" stdDeviation="1" floodOpacity=".35" /></filter>
);

// ---------- logo: a real sash window with four see-through panes ----------
export const logo: Draw = (g) => (
  <>
    <defs>
      {lin(g('fr'), [[0, '#ffffff'], [1, '#cdd6e2']])}
      {lin(g('pane'), [[0, 'rgba(235,248,255,.55)'], [0.5, 'rgba(190,230,255,.12)'], [1, 'rgba(220,244,255,.45)']], 1, 1)}
      {lin(g('gl'), [[0, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']], 1, 1)}
    </defs>
    <path fillRule="evenodd" d="M7 4 h34 a3 3 0 0 1 3 3 v35 a3 3 0 0 1 -3 3 h-34 a3 3 0 0 1 -3 -3 v-35 a3 3 0 0 1 3 -3z M8 8 v33 h32 v-33z" fill={`url(#${g('fr')})`} stroke="#7d8a9c" strokeWidth=".8" />
    <rect x="8" y="8" width="15" height="15.5" fill={`url(#${g('pane')})`} stroke="#6fd4c9" strokeOpacity=".9" strokeWidth=".6" />
    <rect x="25" y="8" width="15" height="15.5" fill={`url(#${g('pane')})`} stroke="#ffcc66" strokeOpacity=".9" strokeWidth=".6" />
    <rect x="8" y="25.5" width="15" height="15.5" fill={`url(#${g('pane')})`} stroke="#c3a0ff" strokeOpacity=".9" strokeWidth=".6" />
    <rect x="25" y="25.5" width="15" height="15.5" fill={`url(#${g('pane')})`} stroke="#90c8ff" strokeOpacity=".9" strokeWidth=".6" />
    <rect x="23" y="8" width="2" height="33" fill={`url(#${g('fr')})`} stroke="#8995a6" strokeWidth=".4" />
    <rect x="8" y="23.5" width="32" height="2" fill={`url(#${g('fr')})`} stroke="#8995a6" strokeWidth=".4" />
    <path d="M9.5 9.5 h6 l-6 6z M26.5 9.5 h5 l-5 5z M9.5 27 h4 l-4 4z" fill={`url(#${g('gl')})`} />
    <circle cx="24" cy="24.5" r="1.2" fill="#d9a441" stroke="#8a6512" strokeWidth=".3" />
    <rect x="21.5" y="42.6" width="5" height="1.6" rx=".8" fill="#9aa6b6" />
  </>
);
export const logoMono: Draw = () => (
  <g fill="none" stroke="currentColor" strokeWidth="3.2"><rect x="6" y="6" width="36" height="36" rx="3" /><path d="M24 6 V42 M6 24 H42" /></g>
);

// ---------- folders ----------
function folder(glyph?: ReactElement, color: [string, string, string] = ['#ffe9a0', '#f6c94c', '#d9a222']): Draw {
  return (g) => (
    <>
      <defs>{lin(g('b'), [[0, color[1]], [1, color[2]]])}{lin(g('f'), [[0, color[0]], [1, color[1]]])}{shadow(g)}</defs>
      <g filter={`url(#${g('sh')})`}>
        <path d="M4 12 q0-3 3-3 h11 l3 3 h20 q3 0 3 3 v24 q0 3-3 3 h-34 q-3 0-3-3z" fill={`url(#${g('b')})`} />
        <rect x="7" y="14" width="34" height="16" fill="#fff" />
        <path d="M3 19 q0-2 2-2 h38 q2 0 2 2 l-2 21 q0 2-3 2 h-32 q-3 0-3-2z" fill={`url(#${g('f')})`} stroke="#c8961e" strokeWidth=".6" />
        {glyph}
      </g>
    </>
  );
}
const docGlyph = <g><rect x="18" y="23" width="12" height="15" fill="#fff" stroke="#6b7c94" strokeWidth=".7" /><path d="M20 27 h8 M20 30 h8 M20 33 h6" stroke="#7d8da4" strokeWidth="1" /></g>;
const tasksGlyph = <g stroke="#7a5310" strokeWidth="1.6" fill="none"><path d="M16 26 l2 2 3-3 M16 32 l2 2 3-3" /><path d="M24 27 h10 M24 33 h10" /></g>;
const doneGlyph = <path d="M16 30 l5 5 l11 -11" stroke="#2f8a2f" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />;
const lockGlyph = <g><rect x="19" y="28" width="10" height="9" rx="1" fill="#6f7c8d" /><path d="M21 28 v-3 a3 3 0 0 1 6 0 v3" stroke="#6f7c8d" strokeWidth="1.6" fill="none" /></g>;
const appsGlyph = <g><rect x="17" y="24" width="6" height="6" fill="#4a7bd8" /><rect x="25" y="24" width="6" height="6" fill="#e0533b" /><rect x="17" y="32" width="6" height="6" fill="#3ea64a" /><rect x="25" y="32" width="6" height="6" fill="#f1b31c" /></g>;
const userGlyph = <g fill="#4a7bd8"><circle cx="24" cy="27" r="3.5" /><path d="M17 38 q7 -10 14 0z" /></g>;
const dlGlyph = <path d="M21 23 h6 v7 h4 l-7 7 l-7 -7 h4z" fill="#2f7fd8" />;
const deskGlyph = <g><rect x="16" y="24" width="16" height="10" fill="#3a7bd5" stroke="#284f8a" strokeWidth=".6" /><rect x="22" y="34" width="4" height="3" fill="#7d8da4" /></g>;

// ---------- documents ----------
function doc(kind: 'txt' | 'rtf' | 'image' | 'generic' | 'html'): Draw {
  return (g) => (
    <>
      <defs>{lin(g('p'), [[0, '#ffffff'], [1, '#e6eaf0']])}{shadow(g)}</defs>
      <g filter={`url(#${g('sh')})`}>
        <path d="M10 4 h20 l9 9 v31 h-29z" fill={`url(#${g('p')})`} stroke="#8a96a8" strokeWidth=".8" />
        <path d="M30 4 v9 h9" fill="#dfe5ee" stroke="#8a96a8" strokeWidth=".8" />
        {kind === 'txt' && [17, 21, 25, 29, 33, 37].map((y, i) => <path key={y} d={`M14 ${y} h${i % 3 === 2 ? 14 : 20}`} stroke="#8a96a8" strokeWidth="1.2" />)}
        {kind === 'rtf' && <><path d="M14 17 h14" stroke="#2c5aa0" strokeWidth="2.4" />{[22, 26, 30, 34].map((y) => <path key={y} d={`M14 ${y} h20`} stroke="#8a96a8" strokeWidth="1.2" />)}<path d="M14 38 h10" stroke="#c0392b" strokeWidth="1.6" /></>}
        {kind === 'image' && <><rect x="13" y="16" width="22" height="18" fill="#9fd3ff" /><path d="M13 34 l7 -8 5 5 4 -3 6 6z" fill="#3e9a3a" /><circle cx="30" cy="21" r="2.5" fill="#ffe680" /></>}
        {kind === 'html' && <><circle cx="24" cy="27" r="9" fill="#3a8fe8" /><path d="M15 27 h18 M24 18 q-5 9 0 18 q5 -9 0 -18" stroke="#fff" strokeWidth="1" fill="none" /></>}
        {kind === 'generic' && <path d="M15 22 h16 M15 27 h16 M15 32 h10" stroke="#b6bec9" strokeWidth="1.6" />}
      </g>
    </>
  );
}


// ---------- games: chunkier, outlined, warmer than Fruit X's versions of the same pictures ----------
const RIBBONS: [string, string, string][] = [['#ff8f6e', '#d9472a', '#8a2210'], ['#a9c25e', '#6f8a2c', '#3f5214'], ['#6f86c4', '#2f4787', '#17224a'], ['#ffd36a', '#d39b1c', '#7d5506']];
const sorts: Draw = (g) => (
  <>
    <defs>
      {lin(g('fr'), [[0, '#f2be78'], [1, '#c4853c']])}{lin(g('sd'), [[0, '#b0702c'], [1, '#86501a']])}
      {lin(g('in'), [[0, '#6e4517'], [1, '#3a2208']])}{lin(g('fl'), [[0, '#ffd08c'], [1, '#d99a50']])}
      {lin(g('ro'), [[0, '#d6c08c'], [0.35, '#fffbee'], [1, '#c2a76c']], 1, 0)}{lin(g('rb'), [[0, '#ff8f6e'], [1, '#b8361c']])}{shadow(g)}
    </defs>
    <g filter={`url(#${g('sh')})`}>
      <path d="M16 20 L43 22 L44 13 L17 11 Z" fill={`url(#${g('fl')})`} stroke="#5a3510" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M5 25 L16 20 L43 22 L34 27 Z" fill={`url(#${g('in')})`} stroke="#3a2208" strokeWidth=".6" />
      <g transform="translate(25 16) rotate(22)">
        <rect x="-5" y="-13" width="10" height="25" rx="2" fill={`url(#${g('ro')})`} stroke="#5e4a20" strokeWidth=".9" />
        <ellipse cx="0" cy="-13" rx="5" ry="1.8" fill="#fff6dc" stroke="#5e4a20" strokeWidth=".8" />
        <ellipse cx="0" cy="-13" rx="2.2" ry=".8" fill="#b39a62" />
        <rect x="-5.4" y="-3" width="10.8" height="4" fill={`url(#${g('rb')})`} stroke="#6e1a08" strokeWidth=".7" />
      </g>
      <path d="M34 27 L43 22 L42 37 L33 43 Z" fill={`url(#${g('sd')})`} stroke="#4a2a08" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M5 25 L34 27 L33 43 L6 41 Z" fill={`url(#${g('fr')})`} stroke="#4a2a08" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M5 25 L34 27 L34.5 32 L4.5 30 Z" fill={`url(#${g('fl')})`} stroke="#5a3510" strokeWidth=".8" strokeLinejoin="round" />
      <rect x="11" y="34" width="15" height="5" rx="1" fill="none" stroke="#4a2a08" strokeWidth=".9" transform="skewY(4)" opacity=".8" />
      <path d="M28 19 C30 25 31 29 29.5 34 C28.5 38 30 40 31 43 L28.6 41.6 L27 44.5 C26.5 40 25.5 37 26.6 33 C27.6 29 26 25 25.5 20 Z" fill="#d9472a" stroke="#6e1a08" strokeWidth=".7" />
    </g>
  </>
);

const GP_CHESS = (() => {
  const row = (t: number) => { const k = Math.pow(t, 0.85); return { y: 29 + 13 * k, l: 10 - 8 * k, r: 38 + 8 * k }; };
  const out: { d: string; dark: boolean }[] = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const a = row(i / 4), b = row((i + 1) / 4); const x = (rw: { l: number; r: number }, u: number) => rw.l + (rw.r - rw.l) * u;
    out.push({ dark: (i + j) % 2 === 1, d: `M${x(a, j / 4)} ${a.y} L${x(a, (j + 1) / 4)} ${a.y} L${x(b, (j + 1) / 4)} ${b.y} L${x(b, j / 4)} ${b.y} Z` });
  }
  return out;
})();
const chesser: Draw = (g) => (
  <>
    <defs>
      {lin(g('kn'), [[0, '#a3acb7'], [0.4, '#3a4048'], [1, '#0a0b0d']], 1, 1)}{lin(g('bg'), [[0, '#ffe08a'], [1, '#e8860c']], 1, 1)}{shadow(g)}
    </defs>
    <g filter={`url(#${g('sh')})`}>
      <path d="M2 42 L46 42 L46 45 L2 45 Z" fill="#1c1f24" stroke="#000" strokeWidth=".7" />
      {GP_CHESS.map((c, i) => <path key={i} d={c.d} fill={c.dark ? '#22262c' : '#f4f4f2'} />)}
      <path d="M10 29 L38 29 L46 42 L2 42 Z" fill="none" stroke="#111" strokeWidth="1" strokeLinejoin="round" />
      <path d="M10 29 L24 29 L14 42 L2 42 Z" fill="rgba(255,255,255,.22)" />
      <g transform="translate(7.5 5) scale(.31)">
        <path d="M33 75 C33 63 39 55 46 49 C39 51 31 55 26 53 C21 51 20 45 24 42 L39 29 C41 22 46 16 52 14 L54 7 L59 14 C70 17 76 29 76 43 C76 57 69 67 67 75 Z" fill={`url(#${g('kn')})`} stroke="#000" strokeWidth="5" strokeLinejoin="round" />
        <path d="M21 89 Q21 82 28 81 H72 Q79 82 79 89 V91 H21 Z M29 81 Q29 76 35 75 H65 Q71 76 71 81 Z" fill={`url(#${g('kn')})`} stroke="#000" strokeWidth="5" strokeLinejoin="round" />
        <circle cx="46" cy="27" r="4" fill="#e6ecf2" />
      </g>
      <g transform="rotate(12 39 10)">
        <rect x="36" y="1.5" width="6" height="12" rx="3" fill={`url(#${g('bg')})`} stroke="#7a3d00" strokeWidth=".9" />
        <circle cx="39" cy="17" r="2.9" fill={`url(#${g('bg')})`} stroke="#7a3d00" strokeWidth=".9" />
        <rect x="37.4" y="3" width="1.4" height="7" rx=".7" fill="rgba(255,255,255,.8)" />
      </g>
    </g>
  </>
);

const autocomplete: Draw = (g) => (
  <>
    <defs>{lin(g('at'), [[0, '#34363d'], [1, '#050506']])}{lin(g('ab'), [[0, '#7ab8ff'], [1, '#1d4fe0']], 1, 1)}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <rect x="4" y="4" width="40" height="40" rx="10" fill={`url(#${g('at')})`} stroke="#000" strokeWidth="1" />
      <path d="M12 14 H36 Q40 14 40 18 V28 Q40 32 36 32 H21 L14 38 L15 32 H12 Q8 32 8 28 V18 Q8 14 12 14 Z" fill={`url(#${g('ab')})`} stroke="#0b2a8a" strokeWidth=".9" />
      <rect x="12" y="20" width="9" height="3" rx="1.5" fill="#fff" />
      <rect x="23.5" y="20" width="11" height="3" rx="1.5" fill="#fff" opacity=".45" />
      <rect x="21.4" y="17.5" width="1.6" height="8" rx=".8" fill="#fff" />
      <rect x="12" y="25.5" width="14" height="3" rx="1.5" fill="#fff" opacity=".45" />
    </g>
  </>
);

const pretenses: Draw = (g) => (
  <>
    <defs>{lin(g('pr'), [[0, '#ff5a6e'], [0.5, '#d81a35'], [1, '#8a0a1e']])}{lin(g('pp'), [[0, '#ffffff'], [1, '#c9ced8']], 1, 0)}{lin(g('pb'), [[0, '#ffe08a'], [1, '#c98a1c']], 1, 1)}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <path d="M13 26 H35 L36 45 H12 Z" fill={`url(#${g('pp')})`} stroke="#4d5563" strokeWidth="1" />
      <rect x="17" y="35" width="14" height="6" fill={`url(#${g('pb')})`} stroke="#6e4a08" strokeWidth=".9" />
      <g transform="translate(-1.500 0) scale(.234 .185)"><path d="M99 14 C117 7 131 20 137 38 C148 45 160 54 163 76 C169 104 180 128 189 166 C184 174 178 166 171 171 C164 181 157 168 149 172 C142 184 133 170 125 174 C116 187 107 171 99 175 C90 185 82 170 73 173 C64 182 57 168 49 171 C42 176 34 169 29 168 C38 130 47 112 53 88 C57 66 68 58 76 50 C80 34 85 20 99 14 Z" fill={`url(#${g('pr')})`} stroke="#4d0410" strokeWidth="5" strokeLinejoin="round" /></g>
      <path d="M19 10 C17 18 14 25 11 30 M24.500 8 C25 17 23 25 22.500 31 M29 11 C31 18 33 25 35 30" stroke="#6d0717" strokeWidth="1.300" fill="none" strokeLinecap="round" />
      <path d="M20 6.500 C22 3.500 25 3.500 27 6.500" stroke="#ffd0d6" strokeWidth="1.300" fill="none" strokeLinecap="round" />
    </g>
  </>
);
const crawford: Draw = (g) => (
  <>
    <defs>{lin(g('cs'), [[0, '#10245c'], [1, '#6f7fc4']])}{lin(g('cw'), [[0, '#d81a35'], [1, '#5c0413']])}{lin(g('cp'), [[0, '#ffffff'], [1, '#d5dae4']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <g transform="rotate(-8 20 22)">
        <rect x="4" y="5" width="32" height="34" rx="1" fill={`url(#${g('cp')})`} stroke="#6d7789" strokeWidth=".9" /><rect x="7" y="8" width="26" height="23" fill={`url(#${g('cs')})`} />
        <path d="M7 31 V23 h4 v-3 h4 v-6 h2 v-3 h2 v3 h2 v8 h3 v-5 h4 v6 h5 v8 Z" fill="#0a1330" /><path d="M9 25h1.500v1.500h-1.500z M12 22h1.500v1.500h-1.500z M16 17h1.500v1.500h-1.500z M18.500 20h1.500v1.500h-1.500z M16 23h1.500v1.500h-1.500z M25 20h1.500v1.500h-1.500z M30 25h1.500v1.500h-1.500z" fill="#ffe08a" />
      </g>
      <path d="M23 20 C22 32 25 36.500 30 37 V43 C26.500 43.300 24.500 44 24 45.500 H40 C39.500 44 37.500 43.300 34 43 V37 C39 36.500 42 32 41 20 Z" fill="#eaf2ff" fillOpacity=".55" stroke="#4d5563" strokeWidth="1" />
      <path d="M23.200 26 C23.500 33 26 36 32 36.200 C38 36 40.500 33 40.800 26 Z" fill={`url(#${g('cw')})`} /><path d="M25.500 22.500 C25.200 28 26 32 28 34" stroke="#fff" strokeWidth="1.400" fill="none" strokeLinecap="round" opacity=".85" />
      <path d="M38.600 6 L40.200 17.200 L46.400 18.800 L40.200 20.400 L38.600 31.600 L37 20.400 L30 18.800 L37 17.200 Z" fill="#fffbe0" stroke="#e0a21c" strokeWidth=".6" />
    </g>
  </>
);
const gavel: Draw = (g) => (
  <>
    <defs>{lin(g('gw'), [[0, '#c98a52'], [1, '#4f2811']])}{lin(g('gh'), [[0, '#d79a62'], [1, '#6f3c1c']])}{lin(g('gb'), [[0, '#ffe58a'], [1, '#c78a1a']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <path d="M15 37 V41 C15 43.500 21 45.500 28.500 45.500 C36 45.500 42 43.500 42 41 V37 Z" fill={`url(#${g('gw')})`} stroke="#3a1c0c" strokeWidth="1" /><ellipse cx="28.500" cy="37" rx="13.500" ry="4" fill="#b87a48" stroke="#3a1c0c" strokeWidth="1" />
      <g transform="rotate(17 28 22)">
        <path d="M21 17.500 L3.500 15 C1.200 14.800 1 19.600 3.200 19.900 L21 22.500 Z" fill={`url(#${g('gh')})`} stroke="#3a1c0c" strokeWidth="1" strokeLinejoin="round" />
        <path d="M20.500 7 C20.500 4.800 36.500 4.800 36.500 7 L35.600 12 V27 L36.800 33 C36.800 36 20.200 36 20.200 33 L21.400 27 V12 Z" fill={`url(#${g('gw')})`} stroke="#3a1c0c" strokeWidth="1.100" strokeLinejoin="round" />
        <path d="M21.400 15.500 C24 17 33 17 35.600 15.500 V23.500 C33 25 24 25 21.400 23.500 Z" fill={`url(#${g('gb')})`} stroke="#7a5210" strokeWidth=".9" /><path d="M24 9 V32" stroke="#fff" strokeOpacity=".55" strokeWidth="1.700" strokeLinecap="round" />
      </g>
      <path d="M11 33.500 L5 31 M12.500 39 L6.500 40.800 M43 32 L46.500 28.500 M44.200 38 L47.200 38.800" stroke="#fff" strokeWidth="3.400" strokeLinecap="round" /><path d="M11 33.500 L5 31 M12.500 39 L6.500 40.800 M43 32 L46.500 28.500 M44.200 38 L47.200 38.800" stroke="#6a3fc4" strokeWidth="1.900" strokeLinecap="round" />
    </g>
  </>
);
const flyby: Draw = (g) => (
  <>
    <defs>{lin(g('fr'), [[0, '#ff6a4d'], [1, '#c01808']])}{lin(g('fc'), [[0, '#ffffff'], [1, '#ffe0a6']])}{lin(g('fw'), [[0, '#fffdf2'], [1, '#f2cf86']])}{lin(g('fb'), [[0, '#ffe58a'], [1, '#c78a1a']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <path d="M26 34 C26.500 38 22.500 38 22.500 41 V42.500 C22.500 46 28 46 28 42 L26.300 43.600" stroke="#2b3a52" strokeWidth="1.500" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(-11 24 23)">
        <path d="M17 17.500 L3 15.200 C.4 14.900 .2 20.800 2.800 21.400 L17 26 Z M31 17.500 L45 15.200 C47.600 14.900 47.800 20.800 45.200 21.400 L31 26 Z" fill={`url(#${g('fw')})`} stroke="#7a5210" strokeWidth="1" strokeLinejoin="round" /><path d="M9 16.200 L3 15.200 C.4 14.900 .2 20.800 2.800 21.400 L9 23.400 Z M39 16.200 L45 15.200 C47.600 14.900 47.800 20.800 45.200 21.400 L39 23.400 Z" fill={`url(#${g('fr')})`} stroke="#7a1206" strokeWidth="1" strokeLinejoin="round" />
        <path d="M24 4 V9 M24 35 V37" stroke="#a87414" strokeWidth="2.200" strokeLinecap="round" /><circle cx="24" cy="3.600" r="2.500" fill={`url(#${g('fr')})`} stroke="#7a1206" strokeWidth=".9" />
        <path d="M24 9.500 C31.500 9.500 34.300 16.500 34.300 22.800 C34.300 29.800 30 35.400 24 35.400 C18 35.400 13.700 29.800 13.700 22.800 C13.700 16.500 16.500 9.500 24 9.500 Z" fill={`url(#${g('fc')})`} stroke="#6b4a14" strokeWidth="1.100" /><path d="M14.500 18 C16 12.500 19 9.500 24 9.500 C29 9.500 32 12.500 33.500 18 C30 19.700 18 19.700 14.500 18 Z" fill={`url(#${g('fr')})`} stroke="#7a1206" strokeWidth="1" /><path d="M14.500 18 C18 19.700 30 19.700 33.500 18 L34 20.300 C30 22 18 22 14 20.300 Z" fill="#1c7a5f" /><path d="M17.300 15.300 C18.600 12.600 20.700 11.500 23.600 11.500" stroke="#fff" strokeWidth="1.600" fill="none" strokeLinecap="round" opacity=".85" />
        <g transform="rotate(34 24 23.400)"><path d="M22.800 22 C21.300 16.500 21.700 11.800 23.800 10.600 C26.200 11.800 26.700 17 25.200 22 Z M25.200 24.800 C26.700 30.300 26.300 35 24.200 36.200 C21.800 35 21.300 29.800 22.800 24.800 Z" fill="#8a5528" stroke="#33180a" strokeWidth=".9" /><path d="M22.200 14.500 C22.500 12.500 23 11.200 23.800 10.600 C25 11.300 25.700 12.800 26 14.500 Z M25.800 32.300 C25.500 34.300 25 35.600 24.200 36.200 C23 35.500 22.300 34 22 32.300 Z" fill="#ffd23e" stroke="#33180a" strokeWidth=".6" /></g>
        <circle cx="24" cy="23.400" r="3" fill={`url(#${g('fb')})`} stroke="#6b4a14" strokeWidth=".9" /><circle cx="23.200" cy="22.500" r=".9" fill="#fff" />
      </g>
    </g>
  </>
);
function docWithApp(app: Draw): Draw {
  return (g) => (
    <>
      <defs>{lin(g('dp'), [[0, '#ffffff'], [1, '#e6eaf0']])}{shadow(g)}</defs>
      <g filter={`url(#${g('sh')})`}>
        <path d="M10 4 h20 l9 9 v31 h-29z" fill={`url(#${g('dp')})`} stroke="#8a96a8" strokeWidth=".8" />
        <path d="M30 4 v9 h9" fill="#dfe5ee" stroke="#8a96a8" strokeWidth=".8" />
      </g>
      <g transform="translate(12 16) scale(.56)">{app(g)}</g>
    </>
  );
}
function ribbonFolder(i: number): Draw {
  const [light, mid, dark] = RIBBONS[i];
  return (g) => (
    <>
      {folder()(g)}
      <rect x="21" y="17" width="6" height="25" fill={mid} stroke={dark} strokeWidth=".7" />
      <path d="M22.3 18 v23" stroke={light} strokeWidth=".9" />
      <g transform="translate(24 18)">
        <path d="M-1 1 L-4 7 L-2.6 6.2 L-1.8 8 Z M1 1 L4 7 L2.6 6.2 L1.8 8 Z" fill={dark} />
        <path d="M-1 -.5 C-5 -6 -10.5 -5 -9 -.5 C-8 2.5 -4 1.5 -1 .5 Z M1 -.5 C5 -6 10.5 -5 9 -.5 C8 2.5 4 1.5 1 .5 Z" fill={mid} stroke={dark} strokeWidth=".7" />
        <rect x="-1.8" y="-1.8" width="3.6" height="3.6" rx="1" fill={mid} stroke={dark} strokeWidth=".6" />
      </g>
    </>
  );
}
const sortsFolder: Draw = (g) => (<>{folder()(g)}<g transform="translate(13 17) scale(.5)">{sorts(g)}</g></>);
const gamesGlyph = <g><rect x="15" y="24" width="18" height="12" rx="6" fill="#4a5568" stroke="#2a303b" strokeWidth=".7" /><path d="M19 28 v4 M17 30 h4" stroke="#fff" strokeWidth="1.4" /><circle cx="28" cy="29" r="1.2" fill="#ff6b5a" /><circle cx="30" cy="31.5" r="1.2" fill="#ffd34d" /></g>;

// ---------- programs and places ----------
const explorer: Draw = (g) => (
  <>
    {folder(undefined)(g)}
    <circle cx="30" cy="30" r="7" fill="rgba(200,230,255,.6)" stroke="#2c4f8a" strokeWidth="2.2" />
    <path d="M35 35 l7 7" stroke="#2c4f8a" strokeWidth="3.4" strokeLinecap="round" />
  </>
);
const scratchpad: Draw = (g) => (
  <>
    <defs>{lin(g('p'), [[0, '#fffbe0'], [1, '#f2e8a8']])}{lin(g('pen'), [[0, '#ffd54a'], [1, '#d99410']], 1, 0)}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <rect x="9" y="7" width="27" height="36" rx="1.5" fill={`url(#${g('p')})`} stroke="#9c8f4f" strokeWidth=".8" />
      {[13, 18, 23, 28, 33, 38].map((y) => <path key={y} d={`M12 ${y} h21`} stroke="#8fb6d9" strokeWidth=".8" />)}
      {[12, 17, 22, 27, 32].map((x) => <circle key={x} cx={x} cy="7" r="1.6" fill="none" stroke="#666" strokeWidth="1" />)}
      <g transform="rotate(35 34 26)"><rect x="31" y="8" width="6" height="28" fill={`url(#${g('pen')})`} stroke="#a06d0c" strokeWidth=".5" /><path d="M31 36 l3 7 l3 -7z" fill="#f0d0a0" stroke="#a07a45" strokeWidth=".5" /><rect x="31" y="6" width="6" height="3" fill="#f19aa6" /></g>
    </g>
  </>
);
const ruminator: Draw = (g) => (
  <>
    <defs>{rad(g('s'), [[0, '#bfe6ff'], [0.55, '#3a8fe8'], [1, '#1a4fa8']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <circle cx="24" cy="24" r="17" fill={`url(#${g('s')})`} />
      <path d="M10 22 q8 -6 14 -2 t14 -3" stroke="#bde9ff" strokeWidth="1.2" fill="none" opacity=".8" />
      <path d="M12 30 q10 4 22 -2" stroke="#bde9ff" strokeWidth="1.2" fill="none" opacity=".8" />
      <path d="M5 28 q6 -16 22 -18 q14 -1 17 8 q-5 -5 -15 -3 q-14 3 -20 16 q-3 0 -4 -3z" fill="#f3b72a" stroke="#b07a10" strokeWidth=".6" />
      <path d="M34 16 q3 -1 5 2 q-2 1 -4 1z" fill="#f7d27a" />
    </g>
  </>
);
const cmdpanel: Draw = (g) => (
  <>
    <defs>{lin(g('b'), [[0, '#eef2f7'], [1, '#b8c3d1']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <rect x="5" y="9" width="38" height="30" rx="3" fill={`url(#${g('b')})`} stroke="#6f7d90" strokeWidth=".8" />
      <circle cx="15" cy="20" r="5" fill="#fff" stroke="#6f7d90" /><path d="M15 20 l3 -3" stroke="#d33" strokeWidth="1.5" />
      <rect x="25" y="15" width="13" height="4" rx="2" fill="#3ea64a" /><circle cx="35" cy="17" r="2.6" fill="#fff" stroke="#6f7d90" />
      <rect x="25" y="23" width="13" height="4" rx="2" fill="#9aa6b6" /><circle cx="28" cy="25" r="2.6" fill="#fff" stroke="#6f7d90" />
      <rect x="10" y="30" width="28" height="4" rx="2" fill="#3a7bd5" />
    </g>
  </>
);
const taskmgr: Draw = (g) => (
  <>
    <defs>{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <rect x="6" y="8" width="36" height="30" rx="2" fill="#0b1a0b" stroke="#5f6b7a" strokeWidth="1.2" />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M6 ${14 + i * 5} h36 M${12 + i * 6} 8 v30`} stroke="#0f4a0f" strokeWidth=".5" />)}
      <path d="M8 32 l6 -6 l5 3 l6 -12 l5 8 l5 -4 l5 2" stroke="#3cff3c" strokeWidth="1.6" fill="none" />
      <rect x="18" y="38" width="12" height="3" fill="#9aa6b6" />
    </g>
  </>
);
const run: Draw = (g) => (
  <>
    <defs>{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}><rect x="7" y="12" width="34" height="24" rx="2" fill="#fff" stroke="#6f7d90" /><rect x="7" y="12" width="34" height="5" fill="#3a7bd5" /><path d="M16 24 h12 l-4 -4 M28 24 l-4 4" stroke="#2f8a2f" strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
  </>
);
const search: Draw = (g) => (
  <>
    {doc('generic')(g)}
    <circle cx="27" cy="27" r="7" fill="rgba(255,255,255,.7)" stroke="#2c4f8a" strokeWidth="2.2" />
    <path d="M32 32 l7 7" stroke="#2c4f8a" strokeWidth="3.4" strokeLinecap="round" />
  </>
);
const help: Draw = (g) => (
  <>
    <defs>{rad(g('h'), [[0, '#d8ecff'], [0.6, '#3a7bd5'], [1, '#1b4c9a']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}><circle cx="24" cy="24" r="17" fill={`url(#${g('h')})`} /><text x="24" y="32" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#fff" fontFamily="Tahoma, sans-serif">?</text></g>
  </>
);
const mycomputer: Draw = (g) => (
  <>
    <defs>{lin(g('t'), [[0, '#f2efe2'], [1, '#cfc9b3']])}{lin(g('s'), [[0, '#3b7dd8'], [1, '#79c84a']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <rect x="30" y="10" width="13" height="30" rx="1.5" fill={`url(#${g('t')})`} stroke="#8c866f" />
      <rect x="32" y="14" width="9" height="2" fill="#8c866f" /><circle cx="36.5" cy="34" r="1.2" fill="#3ea64a" />
      <rect x="4" y="9" width="26" height="22" rx="2" fill={`url(#${g('t')})`} stroke="#8c866f" />
      <rect x="7" y="12" width="20" height="15" fill={`url(#${g('s')})`} />
      <rect x="12" y="31" width="10" height="4" fill="#cfc9b3" stroke="#8c866f" />
      <rect x="6" y="35" width="22" height="4" rx="1" fill={`url(#${g('t')})`} stroke="#8c866f" />
    </g>
  </>
);
const drive: Draw = (g) => (
  <>
    <defs>{lin(g('d'), [[0, '#e9edf1'], [1, '#a9b2bc']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>
      <path d="M6 22 l5 -8 h26 l5 8z" fill="#f4f6f8" stroke="#7d8794" strokeWidth=".8" />
      <rect x="6" y="22" width="36" height="14" rx="2" fill={`url(#${g('d')})`} stroke="#7d8794" strokeWidth=".8" />
      <circle cx="36" cy="29" r="1.6" fill="#3ea64a" />
      <g transform="translate(10 24) scale(0.21)">{logo(g)}</g>
    </g>
  </>
);
function bin(full: boolean): Draw {
  return (g) => (
    <>
      <defs>{lin(g('b'), [[0, '#dfe8f2'], [1, '#9aacbf']], 1, 0)}{shadow(g)}</defs>
      <g filter={`url(#${g('sh')})`}>
        {full && <><path d="M12 14 q4 -8 10 -3 q5 -6 12 0 q4 3 0 6z" fill="#fff" stroke="#a6a69a" /><rect x="20" y="9" width="8" height="8" fill="#f6e48a" stroke="#b8a64a" transform="rotate(-15 24 13)" /></>}
        <path d="M11 15 h26 l-3 28 h-20z" fill={`url(#${g('b')})`} stroke="#5d6e82" strokeWidth=".9" />
        <ellipse cx="24" cy="15" rx="13" ry="2.5" fill="#eef3f8" stroke="#5d6e82" strokeWidth=".9" />
        <path d="M20 26 l4 -5 l4 5 M28 26 l-2 6 h-5" stroke="#2f8a4a" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M17 36 h8" stroke="#2f8a4a" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </>
  );
}

// ---------- message box icons ----------
const info: Draw = (g) => (
  <><defs>{rad(g('i'), [[0, '#e8f3ff'], [0.7, '#4a8de0'], [1, '#2059b0']])}</defs>
    <path d="M24 4 a19 17 0 1 1 -10 31 l-8 7 l3 -10 a19 17 0 0 1 15 -28z" fill={`url(#${g('i')})`} stroke="#1c4f9c" />
    <circle cx="24" cy="13" r="2.6" fill="#fff" /><rect x="21.5" y="18" width="5" height="14" rx="1.5" fill="#fff" /></>
);
const warning: Draw = (g) => (
  <><defs>{lin(g('w'), [[0, '#ffe680'], [1, '#f0b400']])}</defs>
    <path d="M24 4 L45 42 H3z" fill={`url(#${g('w')})`} stroke="#8a6500" strokeWidth="1.4" strokeLinejoin="round" />
    <rect x="21.5" y="16" width="5" height="15" rx="2" fill="#222" /><circle cx="24" cy="36" r="2.8" fill="#222" /></>
);
const error: Draw = (g) => (
  <><defs>{rad(g('e'), [[0, '#ff9a8a'], [0.7, '#e0301e'], [1, '#9c160a']])}</defs>
    <circle cx="24" cy="24" r="19" fill={`url(#${g('e')})`} stroke="#7a1006" />
    <path d="M16 16 L32 32 M32 16 L16 32" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" /></>
);
const question: Draw = (g) => (
  <><defs>{rad(g('q'), [[0, '#e8f3ff'], [0.7, '#4a8de0'], [1, '#2059b0']])}</defs>
    <path d="M24 4 a19 17 0 1 1 -10 31 l-8 7 l3 -10 a19 17 0 0 1 15 -28z" fill={`url(#${g('q')})`} stroke="#1c4f9c" />
    <text x="24" y="31" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#fff" fontFamily="Tahoma, sans-serif">?</text></>
);

// ---------- Command Panel categories / pages ----------
const display: Draw = (g) => (
  <><defs>{lin(g('s'), [[0, '#5fa8ff'], [0.6, '#9fd3ff'], [0.61, '#56b348'], [1, '#2f7d2a']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}><rect x="5" y="7" width="38" height="28" rx="2" fill="#e8e5d8" stroke="#8c866f" /><rect x="8" y="10" width="32" height="21" fill={`url(#${g('s')})`} /><rect x="18" y="35" width="12" height="4" fill="#cfc9b3" /><rect x="12" y="39" width="24" height="3" rx="1" fill="#cfc9b3" stroke="#8c866f" /></g></>
);
const accounts: Draw = (g) => (
  <><defs>{rad(g('a'), [[0, '#ffe7c6'], [1, '#e8a55a']])}{rad(g('b'), [[0, '#c8e0ff'], [1, '#3a7bd5']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}><circle cx="30" cy="16" r="6" fill={`url(#${g('a')})`} /><path d="M19 38 q11 -18 22 0z" fill={`url(#${g('b')})`} /><circle cx="17" cy="19" r="7" fill={`url(#${g('a')})`} /><path d="M5 42 q12 -20 24 0z" fill="#3ea64a" /></g></>
);
const startup: Draw = (g) => (
  <><defs>{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}>{drive(g)}<circle cx="34" cy="34" r="9" fill="#fff" stroke="#555" /><path d="M34 28 v6 M30 30.5 a6 6 0 1 0 8 0" stroke="#2f8a2f" strokeWidth="2.2" fill="none" strokeLinecap="round" /></g></>
);
const system: Draw = (g) => (
  <><defs>{shadow(g)}</defs><g filter={`url(#${g('sh')})`}>{mycomputer(g)}<circle cx="36" cy="36" r="8" fill="#fff" stroke="#3a7bd5" strokeWidth="1.5" /><rect x="35" y="34" width="2.4" height="6" fill="#3a7bd5" /><circle cx="36.2" cy="31.6" r="1.3" fill="#3a7bd5" /></g></>
);
const taskbarIcon: Draw = (g) => (
  <><defs>{lin(g('t'), [[0, '#3f8cf3'], [1, '#245edb']])}{shadow(g)}</defs>
    <g filter={`url(#${g('sh')})`}><rect x="4" y="10" width="40" height="28" fill="#fff" stroke="#8c866f" /><rect x="4" y="32" width="40" height="6" fill={`url(#${g('t')})`} /><rect x="4" y="32" width="10" height="6" rx="2" fill="#3c9a3c" /><rect x="6" y="14" width="14" height="16" fill="#d3e5fa" stroke="#3a7bd5" /></g></>
);
const folderOptions: Draw = (g) => (
  <>{folder(<g><rect x="16" y="24" width="16" height="12" rx="1" fill="#fff" stroke="#6f7c8d" /><path d="M18 28 h12 M18 31 h8" stroke="#3a7bd5" /></g>)(g)}</>
);
const internetOptions: Draw = (g) => (<>{ruminator(g)}<g transform="translate(26 26) scale(.45)"><circle cx="20" cy="20" r="14" fill="#fff" stroke="#555" strokeWidth="3" /><path d="M20 10 v10 l7 5" stroke="#555" strokeWidth="3" fill="none" /></g></>);
const appearance: Draw = (g) => (
  <><defs>{shadow(g)}</defs><g filter={`url(#${g('sh')})`}>{['#e0533b', '#f1b31c', '#3ea64a', '#3a7bd5', '#8a5bd8'].map((c, i) => <rect key={c} x={8 + i * 2} y="6" width="10" height="34" rx="2" fill={c} stroke="#555" strokeWidth=".5" transform={`rotate(${-30 + i * 15} 14 40)`} />)}</g></>
);
const performance: Draw = (g) => (<><defs>{shadow(g)}</defs><g filter={`url(#${g('sh')})`}><rect x="6" y="8" width="36" height="32" rx="3" fill="#fff" stroke="#6f7d90" /><rect x="12" y="26" width="6" height="10" fill="#3a7bd5" /><rect x="21" y="18" width="6" height="18" fill="#3ea64a" /><rect x="30" y="12" width="6" height="24" fill="#f1b31c" /></g></>);
const network: Draw = (g) => (<><defs>{shadow(g)}</defs><g filter={`url(#${g('sh')})`}>{ruminator(g)}<path d="M8 40 h32" stroke="#555" strokeWidth="2" /></g></>);
const programs: Draw = (g) => (<><defs>{shadow(g)}</defs><g filter={`url(#${g('sh')})`}><rect x="6" y="10" width="36" height="28" rx="2" fill="#fff" stroke="#6f7d90" /><rect x="6" y="10" width="36" height="6" fill="#3a7bd5" />{appsGlyph}</g></>);
const tray: Draw = (g) => (<>{folder(<circle cx="31" cy="34" r="7" fill="#fff" stroke="#2c4f8a" strokeWidth="1.6" />)(g)}<path d="M31 30 v4 l3 2" stroke="#2c4f8a" strokeWidth="1.6" fill="none" /></>);
const key: Draw = (g) => (<><defs>{lin(g('k'), [[0, '#ffe680'], [1, '#d99c10']])}</defs><circle cx="15" cy="24" r="9" fill={`url(#${g('k')})`} stroke="#8a6500" /><circle cx="13" cy="24" r="3" fill="#fff" /><path d="M23 22 h20 v5 h-3 v4 h-4 v-4 h-3 v4 h-4 v-4 h-6z" fill={`url(#${g('k')})`} stroke="#8a6500" /></>);
const power: Draw = (g) => (<><defs>{rad(g('p'), [[0, '#ff9a7a'], [0.7, '#e2401e'], [1, '#9c1e0a']])}</defs><rect x="5" y="5" width="38" height="38" rx="6" fill={`url(#${g('p')})`} stroke="#7a1006" /><path d="M24 12 v12 M16 17 a11 11 0 1 0 16 0" stroke="#fff" strokeWidth="3.6" fill="none" strokeLinecap="round" /></>);
const standby: Draw = (g) => (<><defs>{rad(g('p'), [[0, '#fff1a0'], [0.7, '#f1b31c'], [1, '#a87400']])}</defs><circle cx="24" cy="24" r="19" fill={`url(#${g('p')})`} stroke="#7a5600" /><path d="M28 13 a12 12 0 1 0 6 18 a10 10 0 0 1 -6 -18z" fill="#fff" /></>);
const restart: Draw = (g) => (<><defs>{rad(g('p'), [[0, '#b6f7a0'], [0.7, '#3ea64a'], [1, '#1d6a24']])}</defs><circle cx="24" cy="24" r="19" fill={`url(#${g('p')})`} stroke="#145018" /><path d="M32 17 a11 11 0 1 0 2 10" stroke="#fff" strokeWidth="3.6" fill="none" strokeLinecap="round" /><path d="M33 9 v9 h-9z" fill="#fff" /></>);
const turnoff: Draw = (g) => (<><defs>{rad(g('p'), [[0, '#ff9a7a'], [0.7, '#e2401e'], [1, '#9c1e0a']])}</defs><circle cx="24" cy="24" r="19" fill={`url(#${g('p')})`} stroke="#7a1006" /><path d="M24 12 v12 M16 17 a11 11 0 1 0 16 0" stroke="#fff" strokeWidth="3.6" fill="none" strokeLinecap="round" /></>);
const shortcut: Draw = () => (<g><rect x="2" y="31" width="15" height="15" fill="#fff" stroke="#555" /><path d="M5 43 q0 -8 7 -8 v-2.5 l4 4 l-4 4 v-2.5 q-4 0 -7 5z" fill="#2c6fd6" /></g>);
const favorites: Draw = (g) => (<><defs>{lin(g('s'), [[0, '#fff1a0'], [1, '#f1b31c']])}</defs><path d="M24 5 l5.6 12 13 1.5 -9.7 8.8 2.8 12.9 -11.7 -6.7 -11.7 6.7 2.8 -12.9 -9.7 -8.8 13 -1.5z" fill={`url(#${g('s')})`} stroke="#a87400" /></>);
const history: Draw = (g) => (<><defs>{rad(g('h'), [[0, '#fff'], [1, '#cfd8e2']])}</defs><circle cx="24" cy="24" r="18" fill={`url(#${g('h')})`} stroke="#3a7bd5" strokeWidth="2" /><path d="M24 12 v12 l8 5" stroke="#2c4f8a" strokeWidth="3" fill="none" strokeLinecap="round" /></>);
const home: Draw = (g) => (<><defs>{shadow(g)}</defs><g filter={`url(#${g('sh')})`}><path d="M24 6 L42 22 H37 V40 H11 V22 H6z" fill="#f6d27a" stroke="#a87400" /><rect x="20" y="28" width="8" height="12" fill="#a8571c" /><path d="M4 23 L24 5 L44 23" stroke="#c0392b" strokeWidth="3" fill="none" /></g></>);
const refresh: Draw = () => (<><path d="M36 16 a14 14 0 1 0 3 12" stroke="#2f8a2f" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M38 6 v12 h-12z" fill="#2f8a2f" /></>);
const stop: Draw = (g) => (<><defs>{rad(g('s'), [[0, '#ff9a8a'], [1, '#c0200e']])}</defs><path d="M16 4 h16 l12 12 v16 l-12 12 h-16 l-12 -12 v-16z" fill={`url(#${g('s')})`} stroke="#7a1006" /><path d="M17 17 L31 31 M31 17 L17 31" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>);
const back: Draw = (g) => (<><defs>{rad(g('b'), [[0, '#c8f7b0'], [0.7, '#3ea64a'], [1, '#1d6a24']])}</defs><circle cx="24" cy="24" r="19" fill={`url(#${g('b')})`} stroke="#145018" /><path d="M28 13 L17 24 L28 35" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>);
const forward: Draw = (g) => (<><defs>{rad(g('b'), [[0, '#c8f7b0'], [0.7, '#3ea64a'], [1, '#1d6a24']])}</defs><circle cx="24" cy="24" r="19" fill={`url(#${g('b')})`} stroke="#145018" /><path d="M20 13 L31 24 L20 35" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>);
const up: Draw = (g) => (<>{folder(<path d="M24 23 l-7 7 h4 v7 h6 v-7 h4z" fill="#2f8a2f" />)(g)}</>);
const views: Draw = () => (<g fill="#3a7bd5">{[8, 20, 32].map((x) => [8, 20, 32].map((y) => <rect key={`${x}${y}`} x={x} y={y} width="8" height="8" rx="1" />))}</g>);
const folders: Draw = (g) => (<>{folder(<path d="M14 24 v12 h8 M14 30 h8" stroke="#7a5310" strokeWidth="1.6" fill="none" />)(g)}</>);
const users: Draw = (g) => folder(userGlyph)(g);

const PICTURES: [string, string, ReactElement][] = [];
void PICTURES;

const DRAWS: Record<string, Draw> = {
  logo, 'logo-mono': logoMono,
  folder: folder(), 'folder-docs': folder(docGlyph), 'folder-tasks': folder(tasksGlyph), 'folder-finished': folder(doneGlyph),
  'folder-windows': folder(lockGlyph), 'folder-programs': folder(appsGlyph), 'folder-users': users, 'folder-downloads': folder(dlGlyph),
  'folder-desktop': folder(deskGlyph), 'folder-user': folder(userGlyph), 'folder-open': explorer,
  'doc-txt': doc('txt'), 'doc-rtf': doc('rtf'), 'doc-image': doc('image'), 'doc-generic': doc('generic'), 'doc-html': doc('html'),
  explorer, scratchpad, ruminator, cmdpanel, taskmgr, run, search, help, mycomputer, drive, 'bin-empty': bin(false), 'bin-full': bin(true),
  info, warning, error, question, display, accounts, startup, system, taskbar: taskbarIcon, 'folder-options': folderOptions,
  'internet-options': internetOptions, appearance, performance, network, programs, tray, key, power, standby, restart, turnoff,
  shortcut, favorites, history, home, refresh, stop, back, forward, up, views, folders,
  sorts, 'doc-sorts': docWithApp(sorts), 'sorts-folder': sortsFolder, 'folder-games': folder(gamesGlyph), chesser, 'doc-chesser': docWithApp(chesser), autocomplete, 'doc-autocomplete': docWithApp(autocomplete), pretenses, 'doc-pretenses': docWithApp(pretenses), crawford, 'doc-crawford': docWithApp(crawford), gavel, 'doc-gavel': docWithApp(gavel), flyby, 'doc-flyby': docWithApp(flyby),
  'sorts-group-1': ribbonFolder(0), 'sorts-group-2': ribbonFolder(1), 'sorts-group-3': ribbonFolder(2), 'sorts-group-4': ribbonFolder(3),
};

/** A game file's corner badge: nothing, a grey progress ring (how far, not how well), or a green check. */
function statusBadge(g: G, st: TicketBadge) {
  if (st.kind === 'none') return null;
  if (st.kind === 'done') return (
    <g>
      <defs>{rad(g('ok'), [[0, '#b6f7a0'], [0.6, '#3ea64a'], [1, '#1d6a24']])}</defs>
      <circle cx="38" cy="38" r="8.6" fill={`url(#${g('ok')})`} stroke="#0f3d14" strokeWidth="1" />
      <path d="M34 38 l3 3 l5 -6" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  const C = 2 * Math.PI * 4.6;
  return (
    <g>
      <circle cx="38" cy="38" r="8.6" fill="#f1f1ee" stroke="#4d4d4d" strokeWidth="1" />
      <circle cx="38" cy="38" r="4.6" fill="none" stroke="#cfcfcf" strokeWidth="2.6" />
      <circle cx="38" cy="38" r="4.6" fill="none" stroke="#6b6b6b" strokeWidth="2.6" strokeDasharray={`${Math.max(0.001, st.value) * C} ${C}`} transform="rotate(-90 38 38)" />
    </g>
  );
}

export function GpIcon({ name, size = 32, badge, className, style, status }: { name: string; size?: number; badge?: 'shortcut'; className?: string; style?: React.CSSProperties; status?: TicketBadge | null }) {
  const id = useId().replace(/:/g, '');
  const g: G = (n) => `${id}-${n}`;
  const d = DRAWS[name] ?? DRAWS['doc-generic'];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} style={style} aria-hidden>
      {d(g)}
      {badge === 'shortcut' && shortcut(g)}
      {status && statusBadge(g, status)}
    </svg>
  );
}
export const GP_ICON_NAMES = Object.keys(DRAWS);
