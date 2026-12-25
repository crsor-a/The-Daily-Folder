// Original Fruit X Tabby icon set, drawn as SVG on a 128×128 grid. Nothing here is copied from any real OS.
import { useId, type ReactElement } from 'react';
import type { TicketBadge } from '../../../games/types';

type G = (name: string) => string;
type Draw = (g: G, u: (name: string) => string) => ReactElement;

const lin = (id: string, stops: [number, string][], x1 = 0, y1 = 0, x2 = 0, y2 = 1) => (
  <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}
  </linearGradient>
);
const rad = (id: string, stops: [number, string][], cx = 0.5, cy = 0.5, r = 0.5, fx?: number, fy?: number) => (
  <radialGradient id={id} cx={cx} cy={cy} r={r} fx={fx ?? cx} fy={fy ?? cy}>
    {stops.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}
  </radialGradient>
);

// ---------- folder ----------
const GLYPHS: Record<string, string> = {
  applications: 'M50 56 h10 v10 h-10z M68 56 h10 v10 h-10z M50 74 h10 v10 h-10z M68 74 h10 v10 h-10z',
  documents: 'M52 52 h18 l8 8 v28 h-26z M54 62 h16 M54 68 h20 M54 74 h20 M54 80 h14',
  downloads: 'M58 50 h12 v18 h10 l-16 18 l-16 -18 h10z',
  desktop: 'M46 54 h36 v24 h-36z M58 78 h12 l2 6 h-16z',
  home: 'M64 48 l20 18 h-6 v20 h-10 v-12 h-8 v12 h-10 v-20 h-6z',
  tasks: 'M48 54 h6 v6 h-6z M60 55 h22 M48 66 h6 v6 h-6z M60 67 h22 M48 78 h6 v6 h-6z M60 79 h22',
  finished: 'M46 68 l10 10 l26 -26 l5 5 l-31 31 l-15 -15z',
  system: 'M64 48 a18 18 0 1 0 0.1 0z M64 58 a8 8 0 1 1 -0.1 0z',
  users: 'M54 62 a7 7 0 1 0 0.1 0z M74 62 a7 7 0 1 0 0.1 0z M42 86 q12 -20 24 0z M62 86 q12 -20 24 0z',
  trash: '',
};
const strokeGlyph = new Set(['documents', 'tasks']);
function folder(glyph?: string): Draw {
  return (g) => (
    <>
      <defs>
        {lin(g('back'), [[0, '#7fb6e6'], [1, '#4e8fd0']])}
        {lin(g('front'), [[0, '#c4e2fb'], [0.08, '#a9d3f6'], [1, '#6aa9e3']])}
        {lin(g('paper'), [[0, '#ffffff'], [1, '#e9eef3']])}
      </defs>
      <path d="M10 30 q0-7 7-7 h30 q4 0 6 3 l4 5 h54 q7 0 7 7 v64 q0 7-7 7 H17 q-7 0-7-7z" fill={`url(#${g('back')})`} stroke="#3f7cbd" strokeWidth="1.2" />
      <rect x="16" y="34" width="96" height="40" rx="3" fill={`url(#${g('paper')})`} opacity=".95" />
      <path d="M8 44 q0-5 5-5 h102 q5 0 5 5 l-3 58 q0 7-7 7 H18 q-7 0-7-7z" fill={`url(#${g('front')})`} stroke="#4f8cc9" strokeWidth="1.2" />
      <path d="M12 45 q0-3 3-3 h98 q3 0 3 3" fill="none" stroke="#e6f3fe" strokeWidth="1.5" opacity=".9" />
      {glyph && GLYPHS[glyph] && (
        <g transform="translate(0 2)">
          <path d={GLYPHS[glyph]} transform="translate(0 1)" fill={strokeGlyph.has(glyph) ? 'none' : '#d8ecfc'} stroke={strokeGlyph.has(glyph) ? '#d8ecfc' : 'none'} strokeWidth="3" fillRule="evenodd" />
          <path d={GLYPHS[glyph]} fill={strokeGlyph.has(glyph) ? 'none' : '#4a86c3'} stroke={strokeGlyph.has(glyph) ? '#4a86c3' : 'none'} strokeWidth="3" fillRule="evenodd" opacity=".85" />
        </g>
      )}
    </>
  );
}

// ---------- documents ----------
function doc(kind: 'txt' | 'rtf' | 'generic' | 'image' | 'zip'): Draw {
  return (g) => (
    <>
      <defs>
        {lin(g('pg'), [[0, '#ffffff'], [1, '#eef0f3']])}
        {lin(g('fold'), [[0, '#ffffff'], [1, '#d5d9de']], 0, 0, 1, 1)}
        {lin(g('img'), [[0, '#8fd0ff'], [0.62, '#d8f0ff'], [0.63, '#7cc26a'], [1, '#4a9a3e']])}
        {lin(g('zip'), [[0, '#d9d9d9'], [1, '#a9a9a9']])}
      </defs>
      <path d="M26 8 h52 l26 26 v86 H26z" fill={`url(#${g('pg')})`} stroke="#9aa1a9" strokeWidth="1.5" />
      <path d="M78 8 v26 h26" fill={`url(#${g('fold')})`} stroke="#9aa1a9" strokeWidth="1.5" strokeLinejoin="round" />
      {kind === 'txt' && [44, 52, 60, 68, 76, 84, 92, 100].map((y, i) => <path key={y} d={`M36 ${y} h${i % 3 === 2 ? 40 : 58}`} stroke="#8b939c" strokeWidth="2.2" />)}
      {kind === 'rtf' && (
        <>
          <path d="M36 44 h40" stroke="#2c5aa0" strokeWidth="4" />
          {[56, 64, 72].map((y, i) => <path key={y} d={`M36 ${y} h${i === 2 ? 36 : 58}`} stroke="#8b939c" strokeWidth="2.2" />)}
          <path d="M36 84 h26" stroke="#c0392b" strokeWidth="2.6" />
          {[92, 100].map((y) => <path key={y} d={`M36 ${y} h58`} stroke="#8b939c" strokeWidth="2.2" />)}
          <text x="66" y="112" fontSize="13" fontFamily="Georgia, serif" fontStyle="italic" fill="#6b7480">rtf</text>
        </>
      )}
      {kind === 'image' && (
        <>
          <rect x="34" y="44" width="62" height="48" fill={`url(#${g('img')})`} stroke="#7a8590" />
          <circle cx="80" cy="56" r="6" fill="#fff6b0" />
        </>
      )}
      {kind === 'zip' && (
        <>
          <rect x="56" y="8" width="12" height="70" fill={`url(#${g('zip')})`} />
          {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={i % 2 ? 62 : 56} y={10 + i * 8} width="6" height="5" fill="#777" />)}
          <rect x="54" y="76" width="16" height="18" rx="3" fill="#888" />
        </>
      )}
      {kind === 'generic' && <path d="M44 60 h40 M44 70 h40 M44 80 h28" stroke="#b8bec5" strokeWidth="3" />}
    </>
  );
}


// ---------- games ----------
const RIBBON_COLORS: [string, string, string][] = [['#e2775c', '#c8452c', '#8f2b18'], ['#93a75a', '#6b7f35', '#46561f'], ['#52648f', '#2c3a5c', '#18223a'], ['#dcb45a', '#b98a2e', '#7f5c16']];
/** Sorts: a kraft cardboard bin with a paper scroll leaning out of it, tied with a cinnabar ribbon. */
const sorts: Draw = (g) => (
  <>
    <defs>
      {lin(g('sfront'), [[0, '#e6b676'], [1, '#b37d42']])}
      {lin(g('sside'), [[0, '#a8743c'], [1, '#7f5427']])}
      {lin(g('sin'), [[0, '#7a5127'], [1, '#3b240e']])}
      {lin(g('sflap'), [[0, '#d9a868'], [1, '#c08a4c']])}
      {lin(g('sbflap'), [[0, '#d7a666'], [1, '#b9844a']])}
      {lin(g('sroll'), [[0, '#cdb98d'], [0.3, '#fffaf0'], [0.62, '#f2e5c8'], [1, '#b9a273']], 0, 0, 1, 0)}
      {lin(g('srib'), [[0, '#8f2b18'], [0.45, '#d4553a'], [1, '#e98a70']], 0, 0, 1, 0)}
      {lin(g('stail'), [[0, '#e2775c'], [1, '#a2321c']])}
      {rad(g('sshadow'), [[0, 'rgba(0,0,0,.38)'], [1, 'rgba(0,0,0,0)']])}
      {lin(g('sgloss'), [[0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']])}
    </defs>
    <ellipse cx="64" cy="114" rx="54" ry="8" fill={`url(#${g('sshadow')})`} />
    <path d="M42 50 L114 56 L117 32 Q117 29 114 29 L46 24 Q43 24 43 27 Z" fill={`url(#${g('sbflap')})`} stroke="#8a5a28" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M18 60 L42 50 L114 56 L92 66 Z" fill={`url(#${g('sin')})`} />
    <path d="M18 60 L42 50 L31 34 Q29 32 27 34 L6 45 Q4 47 6 48 Z" fill={`url(#${g('sflap')})`} stroke="#8a5a28" strokeWidth="1.2" strokeLinejoin="round" />
    <g transform="translate(66 42) rotate(23)">
      <rect x="-12" y="-38" width="24" height="70" rx="5" fill={`url(#${g('sroll')})`} stroke="#9c8659" strokeWidth="1.2" />
      <ellipse cx="0" cy="-38" rx="12" ry="4.2" fill="#f7eed9" stroke="#9c8659" strokeWidth="1.2" />
      <ellipse cx="0" cy="-38" rx="7.5" ry="2.6" fill="none" stroke="#c4ad7c" strokeWidth="1.1" />
      <ellipse cx="0" cy="-38" rx="3.4" ry="1.2" fill="#c4ad7c" />
      <rect x="-12.6" y="-8" width="25.2" height="9" fill={`url(#${g('srib')})`} stroke="#7a2412" strokeWidth=".8" />
      <path d="M-11 -7 h22" stroke="#f3a48f" strokeWidth="1" opacity=".8" />
      <path d="M12 -5 C20 -14 28 -10 25 -3 C23 2 16 0 12 -2 Z M12 -2 C20 4 24 12 18 13 C13 14 12 6 12 1 Z" fill="#c8452c" stroke="#7a2412" strokeWidth=".9" />
      <rect x="9.5" y="-6.5" width="6" height="6" rx="1.6" fill="#d4553a" stroke="#7a2412" strokeWidth=".8" />
    </g>
    <path d="M92 66 L114 56 L111 102 L90 113 Z" fill={`url(#${g('sside')})`} stroke="#6f4820" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M18 60 L92 66 L90 113 L20 108 Z" fill={`url(#${g('sfront')})`} stroke="#7d5124" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M18 60 L92 66 L94 80 Q94 82 92 82 L18 76 Q16 76 16 74 Z" fill={`url(#${g('sflap')})`} stroke="#8a5a28" strokeWidth="1.2" strokeLinejoin="round" />
    <path d={`M17 75 ${Array.from({ length: 19 }, (_, i) => `q2 ${i % 2 ? 1.6 : -1.6} 4 .33`).join(' ')}`} fill="none" stroke="#9c6a32" strokeWidth=".9" />
    <path d="M20 62 L90 68" stroke="#f5d3a0" strokeWidth="1.4" opacity=".85" />
    <g transform="translate(55 95) skewY(4.6)" opacity=".78">
      <rect x="-21" y="-8" width="42" height="15" rx="2.2" fill="none" stroke="#3a2614" strokeWidth="1.6" />
      <text x="0" y="3.6" textAnchor="middle" fontSize="9" fontWeight="800" fontFamily="Georgia, serif" fill="#3a2614" letterSpacing="1.6">SORTS</text>
    </g>
    <path d="M77 50 C80 62 84 70 80 84 C77 95 82 100 84 108 L79 104 L75 111 C74 101 71 94 73 84 C76 72 71 62 70 52 Z" fill={`url(#${g('stail')})`} stroke="#7a2412" strokeWidth=".9" />
    <path d="M18 60 L92 66 L90 80 L18 74 Z" fill={`url(#${g('sgloss')})`} opacity=".35" />
  </>
);

/** Chesser: a glassy black-and-white board in perspective, a dark metallic knight, a glossy "!". */
function perspectiveBoard(back: [number, number, number], front: [number, number, number], n = 4) {
  // back/front: [y, xLeft, xRight]; rows spaced a little wider toward the viewer
  const row = (t: number) => { const k = Math.pow(t, 0.85); return { y: back[0] + (front[0] - back[0]) * k, l: back[1] + (front[1] - back[1]) * k, r: back[2] + (front[2] - back[2]) * k }; };
  const cells: { d: string; dark: boolean }[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const a = row(i / n), b = row((i + 1) / n);
    const x = (rw: { l: number; r: number }, u: number) => rw.l + (rw.r - rw.l) * u;
    cells.push({ dark: (i + j) % 2 === 1, d: `M${x(a, j / n)} ${a.y} L${x(a, (j + 1) / n)} ${a.y} L${x(b, (j + 1) / n)} ${b.y} L${x(b, j / n)} ${b.y} Z` });
  }
  return cells;
}
const CHESS_CELLS = perspectiveBoard([70, 26, 102], [104, 6, 122]);
const chesser: Draw = (g) => (
  <>
    <defs>
      {lin(g('cl'), [[0, '#ffffff'], [1, '#c9ccd2']], 0, 0, 1, 1)}
      {lin(g('cd'), [[0, '#4a515b'], [1, '#0d0f12']], 0, 0, 1, 1)}
      {lin(g('ce'), [[0, '#2b3036'], [1, '#08090b']])}
      {lin(g('kn'), [[0, '#9aa3ae'], [0.35, '#3a4048'], [1, '#08090b']], 0, 0, 1, 1)}
      {lin(g('kr'), [[0, 'rgba(255,255,255,.7)'], [0.3, 'rgba(255,255,255,.05)'], [0.5, 'rgba(255,255,255,0)']], 0, 0, 1, 0)}
      {lin(g('bang'), [[0, '#ffe3a8'], [0.4, '#ffbb4f'], [1, '#d97c0c']], 0, 0, 1, 1)}
      {lin(g('gl'), [[0, 'rgba(255,255,255,.55)'], [0.4, 'rgba(255,255,255,.08)'], [0.5, 'rgba(255,255,255,0)']], 0, 0, 1, 1)}
      {rad(g('csh'), [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']])}
      <clipPath id={g('cb')}><path d="M26 70 L102 70 L122 104 L6 104 Z" /></clipPath>
    </defs>
    <ellipse cx="64" cy="114" rx="60" ry="7" fill={`url(#${g('csh')})`} />
    <path d="M6 104 L122 104 L122 111 Q122 113 120 113 H8 Q6 113 6 111 Z" fill={`url(#${g('ce')})`} />
    <g clipPath={`url(#${g('cb')})`}>
      {CHESS_CELLS.map((c, i) => <path key={i} d={c.d} fill={c.dark ? `url(#${g('cd')})` : `url(#${g('cl')})`} />)}
      <path d="M26 70 L102 70 L122 104 L6 104 Z" fill={`url(#${g('gl')})`} />
    </g>
    <path d="M26 70 L102 70 L122 104 L6 104 Z" fill="none" stroke="#1a1d22" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M7 104.6 H121" stroke="rgba(255,255,255,.55)" strokeWidth="1" />
    <ellipse cx="62" cy="94" rx="26" ry="5" fill="rgba(0,0,0,.45)" />
    <g transform="translate(20 18) scale(.8)">
      <path d="M33 75 C33 63 39 55 46 49 C39 51 31 55 26 53 C21 51 20 45 24 42 L39 29 C41 22 46 16 52 14 L54 7 L59 14 C70 17 76 29 76 43 C76 57 69 67 67 75 Z" fill={`url(#${g('kn')})`} stroke="#030405" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M33 75 C33 63 39 55 46 49 C39 51 31 55 26 53 C21 51 20 45 24 42 L39 29 C41 22 46 16 52 14 L54 7 L59 14 C70 17 76 29 76 43 C76 57 69 67 67 75 Z" fill={`url(#${g('kr')})`} />
      <path d="M21 89 Q21 82 28 81 H72 Q79 82 79 89 V91 H21 Z M29 81 Q29 76 35 75 H65 Q71 76 71 81 Z" fill={`url(#${g('kn')})`} stroke="#030405" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M58 17 C67 23 71 35 70 50" stroke="#a7b0bb" strokeWidth="2" fill="none" opacity=".7" strokeLinecap="round" />
      <circle cx="46" cy="27" r="2.8" fill="#d4dbe3" />
    </g>
    <g transform="rotate(12 100 28)">
      <rect x="93.5" y="4" width="14" height="30" rx="7" fill={`url(#${g('bang')})`} stroke="#8a4a00" strokeWidth="1.2" />
      <circle cx="100.5" cy="42" r="7" fill={`url(#${g('bang')})`} stroke="#8a4a00" strokeWidth="1.2" />
      <rect x="96.5" y="7" width="3.4" height="17" rx="1.7" fill="rgba(255,255,255,.75)" />
      <circle cx="98" cy="39.5" r="2" fill="rgba(255,255,255,.75)" />
    </g>
  </>
);

/** Autocomplete: a black glass tile, a blue chat bubble with a text cursor and the ghost of the rest of the word. */
const autocomplete: Draw = (g) => (
  <>
    <defs>
      {lin(g('at'), [[0, '#2e3036'], [0.5, '#111216'], [1, '#030304']])}
      {lin(g('ab'), [[0, '#6fb0ff'], [0.55, '#2f7bff'], [1, '#1846d8']], 0, 0, 1, 1)}
      {lin(g('ag'), [[0, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']])}
      {rad(g('ash'), [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']])}
    </defs>
    <ellipse cx="64" cy="118" rx="50" ry="6" fill={`url(#${g('ash')})`} />
    <rect x="10" y="8" width="108" height="108" rx="26" fill={`url(#${g('at')})`} stroke="#000" strokeWidth="1.5" />
    <rect x="12" y="10" width="104" height="104" rx="24" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="1.2" />
    <rect x="62" y="24" width="40" height="12" rx="6" fill="#26282e" stroke="rgba(255,255,255,.1)" />
    <rect x="68" y="28.5" width="22" height="3" rx="1.5" fill="#6d7079" />
    <path d="M30 42 H98 Q108 42 108 52 V80 Q108 90 98 90 H56 L38 104 L40 90 H30 Q20 90 20 80 V52 Q20 42 30 42 Z" fill={`url(#${g('ab')})`} stroke="#0f2f9a" strokeWidth="1.2" />
    <path d="M30 44 H98 Q106 44 106 52 V58 Q64 66 22 58 V52 Q22 44 30 44 Z" fill={`url(#${g('ag')})`} />
    <rect x="31" y="58" width="24" height="7" rx="3.5" fill="#fff" />
    <rect x="62" y="58" width="30" height="7" rx="3.5" fill="#fff" opacity=".38" />
    <rect x="57" y="53" width="3.2" height="18" rx="1.6" fill="#fff" />
    <rect x="31" y="72" width="38" height="7" rx="3.5" fill="#fff" opacity=".38" />
  </>
);

/** Pretenses: a red cloth draped over something on a white pedestal, with a brass plaque. */
const pretenses: Draw = (g) => (
  <>
    <defs>
      {lin(g('pr'), [[0, '#ee3a52'], [0.5, '#c4142e'], [1, '#6f0818']])}{lin(g('pp'), [[0, '#ffffff'], [0.7, '#eceae7'], [1, '#bdbbb7']], 0, 0, 1, 0)}{lin(g('pb'), [[0, '#f5dc9d'], [0.5, '#c79a45'], [1, '#8d6824']], 0, 0, 1, 1)}
      {lin(g('pf'), [[0, 'rgba(70,3,14,.85)'], [0.5, 'rgba(255,120,140,.7)'], [1, 'rgba(80,4,18,.8)']], 0, 0, 1, 0)}{rad(g('ps'), [[0, 'rgba(255,215,222,.9)'], [1, 'rgba(255,120,140,0)']], 0.36, 0.2, 0.5)}{rad(g('pq'), [[0, 'rgba(0,0,0,.42)'], [1, 'rgba(0,0,0,0)']])}
    </defs>
    <ellipse cx="64" cy="118" rx="50" ry="8" fill={`url(#${g('pq')})`} />
    <path d="M36 68 H92 L95 116 H33 Z" fill={`url(#${g('pp')})`} stroke="#a5a39f" strokeWidth="1" />
    <rect x="46" y="93" width="36" height="13" rx="1.500" fill={`url(#${g('pb')})`} stroke="#6e5019" strokeWidth="1" /><path d="M52 98 h24 M56 101.500 h16" stroke="#6e5019" strokeWidth="1.400" />
    <g transform="translate(-4 -3) scale(.62 .52)">
      <path d="M99 14 C117 7 131 20 137 38 C148 45 160 54 163 76 C169 104 180 128 189 166 C184 174 178 166 171 171 C164 181 157 168 149 172 C142 184 133 170 125 174 C116 187 107 171 99 175 C90 185 82 170 73 173 C64 182 57 168 49 171 C42 176 34 169 29 168 C38 130 47 112 53 88 C57 66 68 58 76 50 C80 34 85 20 99 14 Z" fill={`url(#${g('pr')})`} stroke="#5a0613" strokeWidth="2" />
      <path d="M94 38 C84 78 68 122 52 166 L68 168 C80 122 94 84 101 42 Z M116 34 C116 84 102 128 98 170 L116 170 C120 128 128 82 123 38 Z M138 46 C146 84 150 126 156 166 L170 166 C164 126 158 84 146 50 Z" fill={`url(#${g('pf')})`} />
      <path d="M99 14 C117 7 131 20 137 38 C148 45 160 54 163 76 C169 104 180 128 189 166 C184 174 178 166 171 171 C164 181 157 168 149 172 C142 184 133 170 125 174 C116 187 107 171 99 175 C90 185 82 170 73 173 C64 182 57 168 49 171 C42 176 34 169 29 168 C38 130 47 112 53 88 C57 66 68 58 76 50 C80 34 85 20 99 14 Z" fill={`url(#${g('ps')})`} />
      <path d="M88 32 C96 18 114 18 124 36" stroke="#ffd5db" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
    </g>
  </>
);
/** Crawford: a glass of red wine in front of a snapshot of the city at night, with the flash going off on its rim. */
const crawford: Draw = (g) => (
  <>
    <defs>
      {lin(g('cs'), [[0, '#0c1630'], [0.7, '#2b3a66'], [1, '#7a5a5c']])}{lin(g('cp'), [[0, '#ffffff'], [1, '#e2ddd3']])}{lin(g('cw'), [[0, '#a3122c'], [0.55, '#6d0719'], [1, '#33030b']])}{lin(g('cg'), [[0, 'rgba(255,255,255,.75)'], [0.25, 'rgba(255,255,255,.12)'], [0.75, 'rgba(255,255,255,.08)'], [1, 'rgba(255,255,255,.55)']], 0, 0, 1, 0)}
      {rad(g('cf'), [[0, '#ffffff'], [0.25, 'rgba(255,246,220,.95)'], [1, 'rgba(255,214,140,0)']])}{rad(g('cq'), [[0, 'rgba(0,0,0,.42)'], [1, 'rgba(0,0,0,0)']])}
    </defs>
    <ellipse cx="66" cy="119" rx="50" ry="7" fill={`url(#${g('cq')})`} />
    <g transform="rotate(-9 58 60)">
      <rect x="16" y="14" width="86" height="92" rx="2.500" fill={`url(#${g('cp')})`} stroke="#a7a196" strokeWidth="1" />
      <rect x="23" y="21" width="72" height="66" fill={`url(#${g('cs')})`} />
      <path d="M23 87 V60 h8 v-6 h8 v-6 h3 v-4 h6 v14 h1 V36 h3 l1.500 -8 l1.500 8 h3 v-5 h9 v26 h3 v-14 h9 v12 h4 v-8 h9 v6 h3 V87 Z" fill="#0a0f1e" />
      <path d="M38 52h2v2.200h-2z M43 47h2v2.200h-2z M43 56h2v2.200h-2z M50 40h2v2.200h-2z M50 47h2v2.200h-2z M54 44h2v2.200h-2z M54 55h2v2.200h-2z M60 34h2v2.200h-2z M60 42h2v2.200h-2z M64 38h2v2.200h-2z M64 50h2v2.200h-2z M71 48h2v2.200h-2z M75 52h2v2.200h-2z M75 44h2v2.200h-2z M82 54h2v2.200h-2z M87 50h2v2.200h-2z" fill="#ffcf7d" />
    </g>
    <path d="M59 58 C56 82 62 95 77 97 L77 113 C68 114 61 116 60 119 H100 C99 116 92 114 83 113 L83 97 C98 95 104 82 101 58 Z" fill="rgba(235,242,250,.28)" stroke="rgba(255,255,255,.9)" strokeWidth="1.600" />
    <path d="M59.500 73 C60 87 66 94.500 80 95 C94 94.500 100 87 100.500 73 Z" fill={`url(#${g('cw')})`} />
    <ellipse cx="80" cy="73" rx="20.500" ry="3.600" fill="#b8213c" /><ellipse cx="80" cy="58" rx="21" ry="3.600" fill="rgba(255,255,255,.2)" stroke="rgba(255,255,255,.95)" strokeWidth="1.300" />
    <path d="M59 58 C56 82 62 95 77 97 H83 C98 95 104 82 101 58 Z" fill={`url(#${g('cg')})`} opacity=".55" />
    <path d="M64 64 C63 78 66 86 71 90" stroke="#fff" strokeWidth="2.400" fill="none" strokeLinecap="round" opacity=".75" />
    <circle cx="99" cy="56" r="25" fill={`url(#${g('cf')})`} />
    <path d="M99 26 L101.500 53.500 L127 56 L101.500 58.500 L99 86 L96.500 58.500 L71 56 L96.500 53.500 Z" fill="#fff" />
  </>
);
/** Gavel: the instant after it lands. A walnut gavel with a brass band on its block, and the crack going out from under it. */
const gavel: Draw = (g) => (
  <>
    <defs>
      {lin(g('gw'), [[0, '#8a5a38'], [0.22, '#c08a5c'], [0.5, '#6d3f24'], [0.8, '#3d2013'], [1, '#5a3420']], 0, 0, 1, 0)}{lin(g('gh'), [[0, '#b07a4c'], [0.45, '#7a4a2b'], [1, '#3a1e11']])}{lin(g('gb'), [[0, '#8a6222'], [0.25, '#ffe9a8'], [0.5, '#d9a441'], [0.8, '#7d5517'], [1, '#c79440']], 0, 0, 1, 0)}
      {lin(g('gt'), [[0, '#7b4b2d'], [1, '#c4936a']])}{lin(g('gk'), [[0, '#6b3f26'], [0.5, '#8f5c3a'], [1, '#34190d']], 0, 0, 1, 0)}{rad(g('gq'), [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']])}{rad(g('gf'), [[0, 'rgba(255,250,235,.95)'], [0.4, 'rgba(255,226,160,.5)'], [1, 'rgba(255,200,110,0)']])}
    </defs>
    <ellipse cx="76" cy="117" rx="48" ry="8" fill={`url(#${g('gq')})`} />
    <path d="M40 100 V110 C40 116 56 121 76 121 C96 121 112 116 112 110 V100 Z" fill={`url(#${g('gk')})`} stroke="#2a130a" strokeWidth="1" />
    <ellipse cx="76" cy="100" rx="36" ry="10.500" fill="#9a6844" stroke="#2a130a" strokeWidth="1" /><ellipse cx="76" cy="99.500" rx="29" ry="7.600" fill="#7c4e30" /><path d="M41 106 C47 113 60 116.500 76 116.500" stroke="rgba(255,230,200,.45)" strokeWidth="1.600" fill="none" strokeLinecap="round" />
    <ellipse cx="74" cy="97" rx="40" ry="15" fill={`url(#${g('gf')})`} />
    <g transform="rotate(17 76 60)">
      <path d="M58 48 L8 41 C3 40.500 2 52 7 52.500 L58 60 Z" fill={`url(#${g('gh')})`} stroke="#2a130a" strokeWidth="1" /><path d="M56 50.500 L12 44" stroke="rgba(255,232,205,.7)" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M56 22 C56 17 96 17 96 22 L94 34 V74 L97 88 C97 95 55 95 55 88 L58 74 V34 Z" fill={`url(#${g('gw')})`} stroke="#2a130a" strokeWidth="1" />
      <ellipse cx="76" cy="21.500" rx="20" ry="5.200" fill={`url(#${g('gt')})`} stroke="#2a130a" strokeWidth=".8" />
      <path d="M58 44 C64 47.500 88 47.500 94 44 V64 C88 67.500 64 67.500 58 64 Z" fill={`url(#${g('gb')})`} stroke="#5d3f10" strokeWidth=".8" /><path d="M58 34 C64 37 88 37 94 34 M58 74 C64 77 88 77 94 74" stroke="rgba(30,12,4,.55)" strokeWidth="1.400" fill="none" />
      <path d="M63.500 26 V88" stroke="rgba(255,240,222,.5)" strokeWidth="3.400" strokeLinecap="round" />
    </g>
    <path d="M31 90 L16 84 M34 103 L19 107 M115 88 L125 79 M119 101 L127 103" stroke="#fff6df" strokeWidth="6.500" strokeLinecap="round" /><path d="M31 90 L16 84 M34 103 L19 107 M115 88 L125 79 M119 101 L127 103" stroke="#6b48b8" strokeWidth="3.600" strokeLinecap="round" />
    <path d="M36 80 l-5 -8 l7 3 z M112 76 l3 -9 l3 8 z M24 96 l-6 -1 l4 -4 z" fill="#a8744a" stroke="#3a1e11" strokeWidth=".7" />
  </>
);
/** Flyby: a fishing float with wings, coming straight at you with its hook out. */
const flyby: Draw = (g) => (
  <>
    <defs>
      {rad(g('fr'), [[0, '#ff9a86'], [0.4, '#e23a26'], [0.82, '#b31d10'], [1, '#7a0f07']], 0.5, 0.5, 0.62, 0.34, 0.26)}{rad(g('fc'), [[0, '#ffffff'], [0.55, '#fbf1dc'], [1, '#c3b08a']], 0.5, 0.2, 0.9, 0.36, 0.1)}{lin(g('fw'), [[0, '#fffaf0'], [0.5, '#f0e2c2'], [1, '#c5b083']])}{lin(g('fs'), [[0, '#f0503b'], [1, '#a81a0e']])}
      {lin(g('fb'), [[0, '#8a6222'], [0.3, '#ffeeb4'], [0.6, '#d3a03e'], [1, '#7d5517']], 0, 0, 1, 0)}{rad(g('fq'), [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']])}{lin(g('fl'), [[0, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']])}{lin(g('fn'), [[0, '#0f3a30'], [0.4, '#2f7a66'], [1, '#0f3a30']], 0, 0, 1, 0)}{lin(g('fd'), [[0, '#5b3a22'], [0.5, '#a87449'], [1, '#4a2c18']])}
    </defs>
    <ellipse cx="66" cy="120" rx="40" ry="5.500" fill={`url(#${g('fq')})`} />
    <path d="M69 92 C70 101 60 103 60 109" stroke="#33413d" strokeWidth="1.800" fill="none" /><path d="M60 107 V113 C60 122 74 122 74 112 M74 112 L70.500 115.500" stroke="#2f3b42" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M60 107 V113 C60 122 74 122 74 112 M74 112 L70.500 115.500" stroke="#c9d4da" strokeWidth="2" fill="none" strokeLinecap="round" />
    <g transform="rotate(-11 64 60)">
      <path d="M46 47 L9 41 C2 40 1 55 8 56.500 L46 68 Z M82 47 L119 41 C126 40 127 55 120 56.500 L82 68 Z" fill={`url(#${g('fw')})`} stroke="#6d5a35" strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M25 43.600 L9 41 C2 40 1 55 8 56.500 L25 61.600 Z M103 43.600 L119 41 C126 40 127 55 120 56.500 L103 61.600 Z" fill={`url(#${g('fs')})`} stroke="#6d1208" strokeWidth="1" strokeLinejoin="round" /><path d="M9 44 L44 49.600 M119 44 L84 49.600" stroke="#fff" strokeOpacity=".75" strokeWidth="2" strokeLinecap="round" />
      <rect x="61.500" y="9" width="5" height="22" rx="1.500" fill={`url(#${g('fb')})`} stroke="#5d3f10" strokeWidth=".7" /><circle cx="64" cy="9" r="5.800" fill={`url(#${g('fr')})`} stroke="#6d1208" strokeWidth=".9" /><rect x="61.500" y="91" width="5" height="6" rx="1.500" fill={`url(#${g('fb')})`} stroke="#5d3f10" strokeWidth=".7" />
      <path d="M64 25 C84 25 91 44 91 60 C91 78 80 93 64 93 C48 93 37 78 37 60 C37 44 44 25 64 25 Z" fill={`url(#${g('fc')})`} stroke="#5f4d2c" strokeWidth="1.200" />
      <path d="M39 47 C43 32 51 25 64 25 C77 25 85 32 89 47 C80 51.500 48 51.500 39 47 Z" fill={`url(#${g('fr')})`} stroke="#6d1208" strokeWidth="1" /><path d="M39 47 C48 51.500 80 51.500 89 47 L90.200 52.500 C80 57.500 48 57.500 37.800 52.500 Z" fill={`url(#${g('fn')})`} />
      <path d="M44 42 C47 32 54 28 64 28 C74 28 80 32 83.500 41 C74 36 54 36 44 42 Z" fill={`url(#${g('fl')})`} opacity=".7" /><path d="M41 66 C43 78 49 86 57 89" stroke="#fff" strokeWidth="2.600" fill="none" strokeLinecap="round" opacity=".8" />
      <circle cx="64" cy="61" r="33" fill="rgba(255,255,255,.13)" stroke="rgba(255,255,255,.4)" strokeWidth="1" />
      <g transform="rotate(32 64 61)"><path d="M61 58 C57 44 58 31 63 28 C69 31 70 45 67 58 Z M67 64 C71 78 70 91 65 94 C59 91 58 77 61 64 Z" fill={`url(#${g('fd')})`} stroke="#2a150a" strokeWidth="1" /><path d="M59.800 40 C60.200 33 61.500 30 63 28 C66.500 30 68 35 68.500 40 Z M68.200 82 C67.800 89 66.500 92 65 94 C61.500 92 60 87 59.500 82 Z" fill="#f4c542" stroke="#2a150a" strokeWidth=".7" /></g>
      <circle cx="64" cy="61" r="7" fill={`url(#${g('fb')})`} stroke="#5d3f10" strokeWidth="1" /><circle cx="62" cy="58.800" r="2.200" fill="#fff" opacity=".85" />
    </g>
  </>
);
/** A Fruit X document owned by an app: a dog-eared page with the app's icon on it. */
function docWithApp(app: Draw): Draw {
  return (g, u) => (
    <>
      <defs>
        {lin(g('pg'), [[0, '#ffffff'], [1, '#eef0f3']])}
        {lin(g('fold'), [[0, '#ffffff'], [1, '#d5d9de']], 0, 0, 1, 1)}
      </defs>
      <path d="M26 8 h52 l26 26 v86 H26z" fill={`url(#${g('pg')})`} stroke="#9aa1a9" strokeWidth="1.5" />
      <path d="M78 8 v26 h26" fill={`url(#${g('fold')})`} stroke="#9aa1a9" strokeWidth="1.5" strokeLinejoin="round" />
      <g transform="translate(28 42) scale(.58)">{app(g, u)}</g>
    </>
  );
}
/** A folder a program decorated: a ribbon tied around it, or the program's emblem on the front. */
function ribbonFolder(i: number): Draw {
  const [light, mid, dark] = RIBBON_COLORS[i];
  return (g, u) => (
    <>
      {folder()(g, u)}
      <defs>{lin(g('rb'), [[0, dark], [0.35, mid], [0.7, light], [1, mid]], 0, 0, 1, 0)}</defs>
      <rect x="57" y="40" width="14" height="69" fill={`url(#${g('rb')})`} stroke={dark} strokeWidth=".8" />
      <g transform="translate(64 44) scale(1.35)">
        <path d="M-2 2 L-8 14 L-5.5 12.5 L-4 16 Z M2 2 L8 14 L5.5 12.5 L4 16 Z" fill={dark} />
        <path d="M-2 -1 C-10 -12 -21 -10 -18 -1 C-16 5 -8 3 -2 1 Z M2 -1 C10 -12 21 -10 18 -1 C16 5 8 3 2 1 Z" fill={mid} stroke={dark} strokeWidth=".8" />
        <path d="M-14 -4 C-11 -8 -7 -6 -4 -2" stroke={light} strokeWidth="1.1" fill="none" />
        <rect x="-3.5" y="-3.5" width="7" height="7" rx="2" fill={mid} stroke={dark} strokeWidth=".8" />
      </g>
    </>
  );
}
const sortsFolder: Draw = (g, u) => (<>{folder()(g, u)}<g transform="translate(37 44) scale(.42)">{sorts(g, u)}</g></>);

// ---------- app icons ----------
const catFace = (g: G) => (
  <>
    <defs>
      {rad(g('fur'), [[0, '#ffc47a'], [0.7, '#f39a3a'], [1, '#d97a1e']], 0.5, 0.42, 0.6)}
    </defs>
    <path d="M30 48 L36 20 L56 40z" fill="#e8862a" stroke="#b86214" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M98 48 L92 20 L72 40z" fill="#e8862a" stroke="#b86214" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M36 27 L40 42 L50 40z M92 27 L88 42 L78 40z" fill="#ffb3a7" />
    <ellipse cx="64" cy="70" rx="40" ry="36" fill={`url(#${g('fur')})`} stroke="#b86214" strokeWidth="1.5" />
    <path d="M64 36 v12 M54 38 l3 11 M74 38 l-3 11" stroke="#b5600f" strokeWidth="4" strokeLinecap="round" />
    <path d="M26 66 l12 2 M26 76 l12 -1 M102 66 l-12 2 M102 76 l-12 -1" stroke="#b5600f" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="48" cy="66" rx="10" ry="12" fill="#fff" />
    <ellipse cx="80" cy="66" rx="10" ry="12" fill="#fff" />
    <ellipse cx="51" cy="67" rx="5.5" ry="8.5" fill="#2a8f3c" />
    <ellipse cx="83" cy="67" rx="5.5" ry="8.5" fill="#2a8f3c" />
    <ellipse cx="52" cy="67" rx="2.2" ry="7" fill="#111" />
    <ellipse cx="84" cy="67" rx="2.2" ry="7" fill="#111" />
    <circle cx="49" cy="62" r="2.2" fill="#fff" /><circle cx="81" cy="62" r="2.2" fill="#fff" />
    <path d="M58 82 h12 l-6 7z" fill="#f47c8e" stroke="#b44a5a" strokeWidth="1" strokeLinejoin="round" />
    <path d="M64 89 q-4 7 -11 5 M64 89 q4 7 11 5" fill="none" stroke="#7a3a0c" strokeWidth="2" strokeLinecap="round" />
    <path d="M14 88 l30 -6 M14 96 l30 -10 M114 88 l-30 -6 M114 96 l-30 -10" stroke="#fff" strokeWidth="1.4" opacity=".85" />
  </>
);
const seeker: Draw = (g) => (
  <>
    <defs>
      {lin(g('tile'), [[0, '#8fd3ff'], [1, '#1f6fd1']])}
      {lin(g('shine'), [[0, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']])}
    </defs>
    <rect x="8" y="8" width="112" height="112" rx="22" fill={`url(#${g('tile')})`} stroke="#195eb5" strokeWidth="1.5" />
    {catFace(g)}
    <path d="M10 30 q0-20 22-20 h64 q22 0 22 20 v8 q-54 14 -108 0z" fill={`url(#${g('shine')})`} opacity=".45" />
  </>
);

const sahara: Draw = (g) => (
  <>
    <defs>
      {lin(g('sky'), [[0, '#6fc0ff'], [0.55, '#bfe6ff'], [1, '#ffe9b8']])}
      {lin(g('dune1'), [[0, '#f7c66a'], [1, '#d98b30']])}
      {lin(g('dune2'), [[0, '#ffd98c'], [1, '#e8a040']])}
      {lin(g('ring'), [[0, '#f4f6f8'], [0.5, '#9ea7b0'], [1, '#e6e9ec']], 0, 0, 1, 1)}
      {lin(g('gloss'), [[0, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']])}
      <clipPath id={g('clip')}><circle cx="64" cy="64" r="48" /></clipPath>
    </defs>
    <circle cx="64" cy="64" r="56" fill={`url(#${g('ring')})`} stroke="#6b737b" strokeWidth="1.5" />
    <g clipPath={`url(#${g('clip')})`}>
      <rect x="0" y="0" width="128" height="128" fill={`url(#${g('sky')})`} />
      <circle cx="86" cy="50" r="11" fill="#fff4c2" />
      <circle cx="86" cy="50" r="7" fill="#ffd84a" />
      <path d="M0 86 Q30 62 64 80 T128 74 V128 H0z" fill={`url(#${g('dune1')})`} />
      <path d="M0 100 Q40 80 76 98 T128 94 V128 H0z" fill={`url(#${g('dune2')})`} />
    </g>
    {Array.from({ length: 16 }).map((_, i) => {
      const a = (i / 16) * Math.PI * 2; const r1 = 49, r2 = i % 4 === 0 ? 43 : 46;
      return <path key={i} d={`M${64 + Math.sin(a) * r1} ${64 - Math.cos(a) * r1} L${64 + Math.sin(a) * r2} ${64 - Math.cos(a) * r2}`} stroke="#2b3138" strokeWidth={i % 4 === 0 ? 2.4 : 1.3} />;
    })}
    <g transform="rotate(35 64 64)">
      <path d="M64 22 L71 64 L57 64z" fill="#e0342c" stroke="#8e1a15" strokeWidth="1" />
      <path d="M64 106 L71 64 L57 64z" fill="#f4f4f4" stroke="#7a7a7a" strokeWidth="1" />
    </g>
    <circle cx="64" cy="64" r="4.5" fill="#d0d5da" stroke="#4d555d" strokeWidth="1.2" />
    <path d="M22 50 Q28 18 64 16 Q100 18 106 50 Q64 38 22 50z" fill={`url(#${g('gloss')})`} opacity=".55" />
  </>
);

const intext: Draw = (g) => (
  <>
    <defs>
      {lin(g('pad'), [[0, '#fffbe2'], [1, '#f6eba8']])}
      {lin(g('wood'), [[0, '#ffd54a'], [0.5, '#f7b928'], [1, '#d99410']], 0, 0, 1, 0)}
      {lin(g('tip'), [[0, '#f5d9b0'], [1, '#d7aa72']])}
    </defs>
    <g transform="rotate(-6 64 64)">
      <rect x="22" y="14" width="78" height="102" rx="3" fill="#000" opacity=".12" transform="translate(3 3)" />
      <rect x="22" y="14" width="78" height="102" rx="3" fill={`url(#${g('pad')})`} stroke="#b8a65a" strokeWidth="1.5" />
      <rect x="22" y="14" width="78" height="14" rx="3" fill="#c0392b" />
      {[40, 50, 60, 70, 80, 90, 100].map((y) => <path key={y} d={`M28 ${y} h66`} stroke="#8fb6d9" strokeWidth="1.3" />)}
      <path d="M36 28 v86" stroke="#e8a0a0" strokeWidth="1.3" />
      <path d="M40 46 q8 -6 14 0 t14 0 t12 -2 M40 56 q10 -5 18 0 t16 -1" fill="none" stroke="#2d4a7a" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="rotate(38 80 70)">
      <rect x="74" y="18" width="13" height="76" fill={`url(#${g('wood')})`} stroke="#a06d0c" strokeWidth="1" />
      <rect x="74" y="10" width="13" height="10" rx="2" fill="#f19aa6" stroke="#b25563" strokeWidth="1" />
      <rect x="74" y="18" width="13" height="5" fill="#c9c9c9" stroke="#7d7d7d" strokeWidth=".8" />
      <path d="M74 94 L80.5 114 L87 94z" fill={`url(#${g('tip')})`} stroke="#a07a45" strokeWidth="1" />
      <path d="M78.3 107 L80.5 114 L82.7 107z" fill="#333" />
    </g>
  </>
);

const sysprefs: Draw = (g) => (
  <>
    <defs>
      {lin(g('plate'), [[0, '#e9ecef'], [0.5, '#b9c0c7'], [1, '#8d959d']])}
      {lin(g('knob'), [[0, '#ffffff'], [1, '#aeb6be']])}
      {lin(g('track'), [[0, '#3a4148'], [1, '#5d666e']], 0, 0, 1, 0)}
    </defs>
    <rect x="10" y="10" width="108" height="108" rx="20" fill={`url(#${g('plate')})`} stroke="#5f676f" strokeWidth="1.5" />
    <rect x="16" y="16" width="96" height="96" rx="15" fill="none" stroke="#fff" strokeOpacity=".6" />
    {[[34, 70], [56, 44], [78, 84], [100, 58]].map(([x, k], i) => (
      <g key={i}>
        <rect x={x - 3} y="26" width="6" height="76" rx="3" fill={`url(#${g('track')})`} />
        <rect x={x - 3} y={k} width="6" height={102 - k} rx="3" fill={['#4aa3f0', '#5fcf6a', '#f2b33b', '#ef6a5a'][i]} />
        <rect x={x - 9} y={k - 6} width="18" height="12" rx="3" fill={`url(#${g('knob')})`} stroke="#606870" strokeWidth="1.2" />
        <path d={`M${x - 5} ${k} h10`} stroke="#7b838b" strokeWidth="1.2" />
      </g>
    ))}
  </>
);

const fruithd: Draw = (g) => (
  <>
    <defs>
      {lin(g('top'), [[0, '#f8f9fa'], [1, '#cfd4d9']])}
      {lin(g('front'), [[0, '#d9dde1'], [0.5, '#b2b9c0'], [1, '#9aa2aa']])}
      {lin(g('label'), [[0, '#30353a'], [1, '#14171a']])}
    </defs>
    <path d="M14 46 L30 30 H98 L114 46z" fill={`url(#${g('top')})`} stroke="#80888f" strokeWidth="1.4" strokeLinejoin="round" />
    <rect x="14" y="46" width="100" height="50" rx="4" fill={`url(#${g('front')})`} stroke="#6f777e" strokeWidth="1.4" />
    <rect x="18" y="50" width="92" height="3" fill="#fff" opacity=".6" />
    <rect x="26" y="62" width="50" height="20" rx="2" fill={`url(#${g('label')})`} />
    <text x="31" y="76" fontSize="10" fontFamily="DejaVu Sans, sans-serif" fill="#e9ecef" fontWeight="bold">Fruit HD</text>
    <circle cx="96" cy="72" r="4" fill="#9ae68a" stroke="#4f8a43" />
    <circle cx="22" cy="90" r="2" fill="#7b838b" /><circle cx="106" cy="90" r="2" fill="#7b838b" />
  </>
);

function trash(full: boolean): Draw {
  return (g) => (
    <>
      <defs>
        {lin(g('glass'), [[0, 'rgba(225,235,242,.95)'], [0.5, 'rgba(190,205,216,.85)'], [1, 'rgba(160,176,188,.95)']], 0, 0, 1, 0)}
        {lin(g('rim'), [[0, '#f5f7f9'], [1, '#9aa6b1']])}
      </defs>
      <path d="M26 30 L36 118 H92 L102 30z" fill={`url(#${g('glass')})`} stroke="#6d7a86" strokeWidth="1.5" />
      {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M${33 + i * 7.8} 34 L${40 + i * 6.2} 116`} stroke="#7f8d99" strokeWidth="1" opacity=".55" />)}
      {Array.from({ length: 8 }).map((_, i) => <path key={'h' + i} d={`M${27 + i * 1.1} ${44 + i * 10} H${101 - i * 1.1}`} stroke="#7f8d99" strokeWidth="1" opacity=".4" />)}
      {full && (
        <g>
          <path d="M34 34 q10 -22 26 -10 q14 -16 30 -4 q10 4 6 14z" fill="#fbfbf6" stroke="#9a9a90" strokeWidth="1.2" />
          <path d="M44 28 l10 6 M62 22 l4 10 M78 24 l-6 9" stroke="#b6b6aa" strokeWidth="1.2" />
          <path d="M40 60 q20 -8 46 0 v20 q-24 8 -46 0z" fill="#efefe6" opacity=".55" />
        </g>
      )}
      <ellipse cx="64" cy="30" rx="39" ry="7" fill="none" stroke={`url(#${g('rim')})`} strokeWidth="5" />
      <ellipse cx="64" cy="30" rx="39" ry="7" fill="none" stroke="#5f6b76" strokeWidth="1" />
    </>
  );
}

const alias: Draw = () => (
  <g>
    <rect x="8" y="88" width="32" height="32" rx="4" fill="#fff" stroke="#555" strokeWidth="1.5" />
    <path d="M16 112 q0 -16 16 -16 v-5 l8 9 l-8 9 v-5 q-10 0 -16 8z" fill="#222" />
  </g>
);

// ---------- cornucopia ----------
const HORN = 'M96 40 C74 36 54 46 44 56 C36 64 26 64 22 54 C18 44 24 32 34 30 C40 29 42 36 37 39 C32 42 30 36 33 34 C26 38 27 50 34 50 C42 50 46 40 58 34 C70 28 86 28 96 32z';
const HORN_BODY = 'M98 36 C80 32 60 40 46 52 C38 59 30 60 26 52 C22 44 27 34 35 33 C41 32 42 39 37 41 C33 43 31 38 33 36 C27 40 29 50 36 50 L40 49 C34 64 44 80 62 86 C78 92 94 92 104 90z';
export const cornucopia: Draw = (g) => (
  <>
    <defs>
      {lin(g('horn'), [[0, '#f3c46e'], [0.5, '#d48d2c'], [1, '#9a5a14']], 0, 0, 0.6, 1)}
      {rad(g('mouth'), [[0, '#4a2608'], [1, '#8a4e12']])}
      {rad(g('orange'), [[0, '#ffd27a'], [0.6, '#ff9a1f'], [1, '#d8640a']], 0.38, 0.35, 0.65)}
      {rad(g('grape'), [[0, '#c9a6ff'], [0.6, '#7b3fc4'], [1, '#4b1f86']], 0.35, 0.3, 0.7)}
      {rad(g('pear'), [[0, '#e8ff9c'], [0.6, '#9ccc3a'], [1, '#5f8f1a']], 0.38, 0.35, 0.7)}
      {rad(g('cherry'), [[0, '#ff9a9a'], [0.6, '#e0262b'], [1, '#8f0f14']], 0.35, 0.3, 0.7)}
      {lin(g('gloss'), [[0, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']])}
    </defs>
    <path d={HORN_BODY} fill={`url(#${g('horn')})`} stroke="#7a440e" strokeWidth="1.8" strokeLinejoin="round" />
    {[0, 1, 2, 3, 4].map((i) => (
      <path key={i} d={`M${52 + i * 10} ${46 - i * 2.4} C${50 + i * 10} ${60} ${56 + i * 10} ${76} ${64 + i * 9} ${86 + i * 0.8}`} fill="none" stroke="#9a5a14" strokeWidth="1.6" opacity=".55" />
    ))}
    <path d="M44 56 C56 64 76 66 96 62" fill="none" stroke="#fbe2a6" strokeWidth="1.4" opacity=".7" />
    <ellipse cx="100" cy="63" rx="12" ry="28" fill={`url(#${g('mouth')})`} stroke="#7a440e" strokeWidth="1.8" transform="rotate(-8 100 63)" />
    <circle cx="98" cy="96" r="13" fill={`url(#${g('orange')})`} stroke="#a74a06" strokeWidth="1.2" />
    <path d="M96 84 q2 -4 6 -4" stroke="#3d7a1a" strokeWidth="2" fill="none" />
    <g>
      {[[104, 48], [112, 52], [108, 58], [116, 60], [112, 66], [104, 62]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="6" fill={`url(#${g('grape')})`} stroke="#3b1470" strokeWidth=".8" />
      ))}
      <path d="M106 42 q4 -6 10 -4" stroke="#5a3a12" strokeWidth="2" fill="none" />
    </g>
    <path d="M110 74 C102 74 100 82 102 88 C104 96 116 98 120 90 C123 84 120 78 116 76 C116 70 112 68 110 74z" fill={`url(#${g('pear')})`} stroke="#4b6f12" strokeWidth="1" />
    <path d="M112 70 q-1 -6 3 -8" stroke="#5a3a12" strokeWidth="1.8" fill="none" />
    <circle cx="80" cy="104" r="6.5" fill={`url(#${g('cherry')})`} stroke="#6a0a0e" strokeWidth=".8" />
    <circle cx="70" cy="108" r="6.5" fill={`url(#${g('cherry')})`} stroke="#6a0a0e" strokeWidth=".8" />
    <path d="M80 98 q-2 -10 6 -14 M70 102 q4 -12 16 -18" stroke="#3d6a14" strokeWidth="1.4" fill="none" />
    <path d="M32 36 C50 30 76 28 94 32" fill="none" stroke={`url(#${g('gloss')})`} strokeWidth="3" opacity=".6" />
  </>
);
export const cornucopiaMono: Draw = () => (
  <g fill="currentColor">
    <path d={HORN_BODY} />
    <ellipse cx="100" cy="63" rx="12" ry="28" transform="rotate(-8 100 63)" />
    <circle cx="100" cy="98" r="15" />
    <circle cx="112" cy="56" r="11" />
    <circle cx="76" cy="106" r="9" />
  </g>
);
void HORN;

// ---------- pane icons ----------
const accounts: Draw = (g) => (
  <>
    <defs>
      {rad(g('head'), [[0, '#d9e9ff'], [1, '#6f9fd6']], 0.4, 0.35, 0.7)}
      {rad(g('head2'), [[0, '#e4e8ec'], [1, '#8b96a2']], 0.4, 0.35, 0.7)}
    </defs>
    <circle cx="84" cy="44" r="18" fill={`url(#${g('head2')})`} stroke="#59636e" strokeWidth="1.2" />
    <path d="M52 104 q4 -40 32 -40 q28 0 32 40z" fill={`url(#${g('head2')})`} stroke="#59636e" strokeWidth="1.2" />
    <circle cx="50" cy="52" r="20" fill={`url(#${g('head')})`} stroke="#2f5f99" strokeWidth="1.2" />
    <path d="M14 114 q4 -44 36 -44 q32 0 36 44z" fill={`url(#${g('head')})`} stroke="#2f5f99" strokeWidth="1.2" />
  </>
);
const appearance: Draw = (g) => (
  <>
    <defs>{lin(g('sw'), [[0, '#fff'], [1, '#ddd']])}</defs>
    {['#e94b3c', '#f39c12', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6'].map((c, i) => (
      <g key={c} transform={`rotate(${-50 + i * 20} 40 104)`}>
        <rect x="32" y="18" width="20" height="90" rx="5" fill={`url(#${g('sw')})`} stroke="#888" strokeWidth="1" />
        <rect x="34" y="20" width="16" height="44" rx="3" fill={c} />
      </g>
    ))}
    <circle cx="40" cy="104" r="5" fill="#666" stroke="#333" />
  </>
);
const wallpaperIcon: Draw = (g) => (
  <>
    <defs>
      {lin(g('frame'), [[0, '#f2f2f2'], [1, '#a9a9a9']])}
      {lin(g('sky'), [[0, '#2b1255'], [0.5, '#5a2c9a'], [1, '#2fb67c']])}
    </defs>
    <rect x="12" y="20" width="104" height="80" rx="4" fill={`url(#${g('frame')})`} stroke="#666" />
    <rect x="20" y="28" width="88" height="64" fill={`url(#${g('sky')})`} />
    <path d="M20 70 q20 -26 44 -14 t44 -10" stroke="#8effc4" strokeWidth="4" fill="none" opacity=".8" />
    <path d="M20 92 q30 -18 50 -8 t38 -6 V92z" fill="#0d1a2a" />
    {[[30, 36], [56, 34], [88, 40], [98, 32], [72, 44]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.3" fill="#fff" />)}
    <rect x="52" y="100" width="24" height="10" fill="#8a8a8a" /><rect x="40" y="108" width="48" height="5" rx="2" fill="#6f6f6f" />
  </>
);
const startupDisk: Draw = (g) => (
  <>
    {fruithd(g, (x) => x)}
    <circle cx="94" cy="96" r="18" fill="#fff" stroke="#555" strokeWidth="1.5" />
    <path d="M94 84 v10 M86 89 a10 10 0 1 0 16 0" stroke="#2a7de1" strokeWidth="3.5" fill="none" strokeLinecap="round" />
  </>
);
const aboutSystem: Draw = (g) => (
  <>
    <defs>{lin(g('chip'), [[0, '#5a646e'], [1, '#262c32']])}</defs>
    {Array.from({ length: 6 }).map((_, i) => (
      <g key={i}>
        <rect x={28 + i * 13} y="12" width="5" height="14" fill="#c9a84a" />
        <rect x={28 + i * 13} y="102" width="5" height="14" fill="#c9a84a" />
        <rect x="12" y={28 + i * 13} width="14" height="5" fill="#c9a84a" />
        <rect x="102" y={28 + i * 13} width="14" height="5" fill="#c9a84a" />
      </g>
    ))}
    <rect x="24" y="24" width="80" height="80" rx="8" fill={`url(#${g('chip')})`} stroke="#14181c" strokeWidth="1.5" />
    <circle cx="64" cy="64" r="24" fill="#2a7de1" stroke="#cfe3ff" strokeWidth="2" />
    <circle cx="64" cy="52" r="4" fill="#fff" />
    <rect x="60" y="60" width="8" height="18" rx="2" fill="#fff" />
  </>
);
const downloadsStack: Draw = (g, u) => folder('downloads')(g, u);
const computer: Draw = (g) => (
  <>
    <defs>
      {lin(g('bez'), [[0, '#f4f5f6'], [1, '#c3c8cd']])}
      {lin(g('scr'), [[0, '#3b2a74'], [1, '#1d8a6a']])}
    </defs>
    <rect x="12" y="16" width="104" height="72" rx="6" fill={`url(#${g('bez')})`} stroke="#777" />
    <rect x="18" y="22" width="92" height="56" fill={`url(#${g('scr')})`} />
    <path d="M52 88 L48 108 H80 L76 88z" fill="#bfc4c9" stroke="#777" />
    <rect x="38" y="106" width="52" height="6" rx="3" fill="#a9aeb3" stroke="#777" />
  </>
);
const lockClosed: Draw = (g) => (
  <>
    <defs>{lin(g('b'), [[0, '#f3d27a'], [1, '#b98a1e']])}</defs>
    <path d="M40 58 v-14 a24 24 0 0 1 48 0 v14" fill="none" stroke="#9aa1a8" strokeWidth="10" />
    <rect x="28" y="56" width="72" height="58" rx="8" fill={`url(#${g('b')})`} stroke="#8a6512" strokeWidth="1.5" />
    <circle cx="64" cy="80" r="7" fill="#5b430c" /><rect x="61" y="82" width="6" height="16" fill="#5b430c" />
  </>
);
const lockOpen: Draw = (g) => (
  <>
    <defs>{lin(g('b'), [[0, '#f3d27a'], [1, '#b98a1e']])}</defs>
    <path d="M70 58 v-16 a24 24 0 0 1 48 0 v6" fill="none" stroke="#9aa1a8" strokeWidth="10" />
    <rect x="18" y="56" width="72" height="58" rx="8" fill={`url(#${g('b')})`} stroke="#8a6512" strokeWidth="1.5" />
    <circle cx="54" cy="80" r="7" fill="#5b430c" /><rect x="51" y="82" width="6" height="16" fill="#5b430c" />
  </>
);
const caution: Draw = (g) => (
  <>
    <defs>{lin(g('t'), [[0, '#ffe46b'], [1, '#f3b311']])}</defs>
    <path d="M64 12 L120 112 H8z" fill={`url(#${g('t')})`} stroke="#9a6a05" strokeWidth="3" strokeLinejoin="round" />
    <rect x="58" y="44" width="12" height="40" rx="5" fill="#222" /><circle cx="64" cy="96" r="7" fill="#222" />
  </>
);
const glasspanes: Draw = (g) => (
  <>
    <defs>
      {lin(g('d'), [[0, '#9aa3ab'], [1, '#5d656c']])}
      {lin(g('w'), [[0, '#6fb3ff'], [1, '#1f5fbf']])}
    </defs>
    <path d="M14 46 L30 30 H98 L114 46z" fill="#c6cbd0" stroke="#777" />
    <rect x="14" y="46" width="100" height="50" rx="4" fill={`url(#${g('d')})`} stroke="#555" />
    <g transform="translate(44 52)">
      <rect x="0" y="0" width="18" height="18" fill={`url(#${g('w')})`} /><rect x="21" y="0" width="18" height="18" fill={`url(#${g('w')})`} />
      <rect x="0" y="21" width="18" height="18" fill={`url(#${g('w')})`} /><rect x="21" y="21" width="18" height="18" fill={`url(#${g('w')})`} />
    </g>
  </>
);
const generic: Draw = (g) => (
  <>
    <defs>{lin(g('a'), [[0, '#d7dbe0'], [1, '#8c949c']])}</defs>
    <rect x="14" y="14" width="100" height="100" rx="20" fill={`url(#${g('a')})`} stroke="#5e666e" />
    <path d="M44 84 L64 40 L84 84 M52 68 h24" stroke="#fff" strokeWidth="8" fill="none" strokeLinejoin="round" />
  </>
);
const smartFolder: Draw = (g, u) => (
  <>
    {folder()(g, u)}
    <circle cx="60" cy="72" r="14" fill="none" stroke="#4a86c3" strokeWidth="5" />
    <path d="M70 82 l12 12" stroke="#4a86c3" strokeWidth="7" strokeLinecap="round" />
  </>
);

// ---------- user pictures (12 originals) ----------
function pic(bg: [string, string], body: (g: G) => ReactElement): Draw {
  return (g) => (
    <>
      <defs>{lin(g('bg'), [[0, bg[0]], [1, bg[1]]])}</defs>
      <rect x="0" y="0" width="128" height="128" rx="10" fill={`url(#${g('bg')})`} />
      {body(g)}
    </>
  );
}
export const USER_PICTURES: { name: string; draw: Draw }[] = [
  { name: 'Tabby', draw: pic(['#bfe3ff', '#7ab8ea'], (g) => <g transform="translate(0 8)">{catFace(g)}</g>) },
  { name: 'Fruit Bowl', draw: pic(['#fff1d6', '#f3c98b'], () => (<>
    <circle cx="48" cy="58" r="16" fill="#ff9a1f" /><circle cx="76" cy="54" r="15" fill="#e0262b" /><circle cx="62" cy="44" r="13" fill="#9ccc3a" />
    {[[86, 66], [94, 62], [90, 72]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#7b3fc4" />)}
    <path d="M22 66 h84 q-6 36 -42 36 q-36 0 -42 -36z" fill="#2f7fd8" stroke="#1c5aa3" strokeWidth="2" />
    <path d="M30 74 h68" stroke="#9cc7f5" strokeWidth="3" /></>)) },
  { name: 'Floppy', draw: pic(['#e9e9ef', '#b9b9c8'], () => (<>
    <rect x="22" y="22" width="84" height="84" rx="4" fill="#2b2f3a" />
    <rect x="40" y="22" width="48" height="28" fill="#c9ccd2" /><rect x="70" y="26" width="10" height="20" fill="#2b2f3a" />
    <rect x="34" y="62" width="60" height="40" rx="2" fill="#f4f4f4" />
    {[72, 80, 88].map((y) => <path key={y} d={`M40 ${y} h48`} stroke="#c33" strokeWidth="1.5" />)}</>)) },
  { name: 'Saturn', draw: pic(['#141a3a', '#3a2a6a'], () => (<>
    {[[20, 20], [100, 30], [30, 100], [110, 96], [70, 14], [14, 70]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#fff" />)}
    <circle cx="64" cy="64" r="26" fill="#f1c27a" /><path d="M42 56 h44 M40 66 h48 M44 76 h40" stroke="#d29a4a" strokeWidth="4" />
    <ellipse cx="64" cy="66" rx="50" ry="12" fill="none" stroke="#e8d7b0" strokeWidth="5" transform="rotate(-18 64 66)" /></>)) },
  { name: 'Sunflower', draw: pic(['#9fd7ff', '#5fb0f0'], () => (<>
    <path d="M64 70 v58" stroke="#3a8a2a" strokeWidth="6" /><path d="M64 100 q-20 -4 -26 -18 q18 0 26 18z" fill="#4aa63a" />
    {Array.from({ length: 14 }).map((_, i) => <ellipse key={i} cx="64" cy="30" rx="8" ry="18" fill="#ffcc1a" transform={`rotate(${i * (360 / 14)} 64 52)`} />)}
    <circle cx="64" cy="52" r="16" fill="#6b3a12" /></>)) },
  { name: 'Guitar', draw: pic(['#ffe0c7', '#f2a477'], () => (<>
    <g transform="rotate(30 64 64)"><rect x="60" y="8" width="8" height="60" fill="#5a3311" /><rect x="56" y="4" width="16" height="12" rx="2" fill="#3a200a" />
    <path d="M64 58 c-26 0 -30 18 -22 30 c-10 14 2 34 22 34 c20 0 32 -20 22 -34 c8 -12 4 -30 -22 -30z" fill="#c8641c" stroke="#6b310a" strokeWidth="2" />
    <circle cx="64" cy="88" r="7" fill="#2a1406" /><rect x="56" y="104" width="16" height="4" fill="#2a1406" /></g></>)) },
  { name: 'Paper Plane', draw: pic(['#d4f1ff', '#8fd0f5'], () => (<>
    <path d="M16 70 L112 28 L70 112 L58 80z" fill="#fff" stroke="#6a8aa5" strokeWidth="2" strokeLinejoin="round" />
    <path d="M58 80 L112 28 L64 92z" fill="#dfe9f2" stroke="#6a8aa5" strokeWidth="2" strokeLinejoin="round" />
    <path d="M16 96 q20 -6 30 4" stroke="#fff" strokeWidth="3" fill="none" strokeDasharray="4 5" /></>)) },
  { name: 'Cactus', draw: pic(['#ffe9c2', '#f4b67a'], () => (<>
    <rect x="54" y="26" width="20" height="74" rx="10" fill="#3f9a4a" /><path d="M54 66 h-14 a8 8 0 0 1 -8 -8 v-14" stroke="#3f9a4a" strokeWidth="14" fill="none" strokeLinecap="round" />
    <path d="M74 56 h12 a8 8 0 0 0 8 -8 v-10" stroke="#3f9a4a" strokeWidth="14" fill="none" strokeLinecap="round" />
    <path d="M38 98 h52 l-6 22 h-40z" fill="#c8642c" /><circle cx="64" cy="24" r="6" fill="#ff6fa0" /></>)) },
  { name: 'Sailboat', draw: pic(['#bfe7ff', '#2f8fd8'], () => (<>
    <path d="M64 18 v70" stroke="#5a3311" strokeWidth="3" /><path d="M66 20 L98 82 H66z" fill="#fff" /><path d="M62 30 L36 82 H62z" fill="#ffd34a" />
    <path d="M28 88 h74 l-10 14 H38z" fill="#c33" /><path d="M0 108 q16 -8 32 0 t32 0 t32 0 t32 0 V128 H0z" fill="#1a5fa8" /></>)) },
  { name: 'Knight', draw: pic(['#f2f2f2', '#bdbdbd'], () => (<>
    <path d="M44 108 h44 l-4 -12 h-36z M48 96 c0 -20 4 -30 0 -40 c-2 -6 6 -24 20 -28 c4 -4 8 -4 8 0 c14 6 18 22 16 40 l-12 -6 l-8 6 l8 28z" fill="#2b2b2b" />
    <circle cx="66" cy="44" r="3" fill="#fff" /><rect x="38" y="106" width="56" height="8" rx="2" fill="#2b2b2b" /></>)) },
  { name: 'Coffee', draw: pic(['#f6e3cf', '#d9b38c'], () => (<>
    <path d="M30 50 h60 v40 a22 22 0 0 1 -22 22 h-16 a22 22 0 0 1 -22 -22z" fill="#fff" stroke="#8a6a4a" strokeWidth="2" />
    <path d="M90 60 h8 a12 12 0 0 1 0 24 h-8" fill="none" stroke="#8a6a4a" strokeWidth="5" /><ellipse cx="60" cy="52" rx="28" ry="5" fill="#6b3a12" />
    <path d="M50 40 q-6 -8 0 -16 M62 40 q-6 -8 0 -16 M74 40 q-6 -8 0 -16" stroke="#a88" strokeWidth="3" fill="none" /></>)) },
  { name: 'Snowflake', draw: pic(['#cfe9ff', '#6aa7e8'], () => (<g stroke="#fff" strokeWidth="6" strokeLinecap="round">
    {[0, 60, 120].map((a) => <path key={a} d="M64 18 v92" transform={`rotate(${a} 64 64)`} />)}
    {[0, 60, 120, 180, 240, 300].map((a) => <path key={'b' + a} d="M64 34 l-10 -10 M64 34 l10 -10" transform={`rotate(${a} 64 64)`} />)}</g>)) },
];

const DRAWS: Record<string, Draw> = {
  folder: folder(), 'folder-applications': folder('applications'), 'folder-documents': folder('documents'),
  'folder-downloads': folder('downloads'), 'folder-desktop': folder('desktop'), 'folder-home': folder('home'),
  'folder-tasks': folder('tasks'), 'folder-finished': folder('finished'), 'folder-system': folder('system'),
  'folder-users': folder('users'), 'folder-smart': smartFolder,
  'doc-txt': doc('txt'), 'doc-rtf': doc('rtf'), 'doc-generic': doc('generic'), 'doc-image': doc('image'), 'doc-zip': doc('zip'),
  seeker, sahara, intext, sysprefs, fruithd, computer, generic,
  'trash-empty': trash(false), 'trash-full': trash(true), alias,
  cornucopia, 'cornucopia-mono': cornucopiaMono,
  accounts, appearance, wallpaper: wallpaperIcon, startupdisk: startupDisk, aboutsystem: aboutSystem,
  'downloads-stack': downloadsStack, 'lock-closed': lockClosed, 'lock-open': lockOpen, caution, glasspanes,
  sorts, 'doc-sorts': docWithApp(sorts), 'sorts-folder': sortsFolder, chesser, 'doc-chesser': docWithApp(chesser), autocomplete, 'doc-autocomplete': docWithApp(autocomplete), pretenses, 'doc-pretenses': docWithApp(pretenses), crawford, 'doc-crawford': docWithApp(crawford), gavel, 'doc-gavel': docWithApp(gavel), flyby, 'doc-flyby': docWithApp(flyby),
  'sorts-group-1': ribbonFolder(0), 'sorts-group-2': ribbonFolder(1), 'sorts-group-3': ribbonFolder(2), 'sorts-group-4': ribbonFolder(3),
};
USER_PICTURES.forEach((p, i) => { DRAWS[`user-${i}`] = p.draw; });

export type IconName = keyof typeof DRAWS | string;

/** A game file's corner badge: nothing, a grey progress ring (how far, not how well), or a green check. */
function statusBadge(g: G, st: TicketBadge) {
  if (st.kind === 'none') return null;
  if (st.kind === 'done') return (
    <g>
      <defs>{lin(g('ok'), [[0, '#8be07f'], [0.5, '#3fb23a'], [1, '#23861f']])}</defs>
      <circle cx="100" cy="100" r="23" fill="rgba(0,0,0,.25)" transform="translate(0 2)" />
      <circle cx="100" cy="100" r="22" fill={`url(#${g('ok')})`} stroke="#fff" strokeWidth="3.5" />
      <path d="M89 100 l8 8 l14 -16" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M84 92 q16 -14 32 0" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
  const C = 2 * Math.PI * 13;
  return (
    <g>
      <circle cx="100" cy="100" r="23" fill="rgba(0,0,0,.22)" transform="translate(0 2)" />
      <circle cx="100" cy="100" r="22" fill="#f6f6f6" stroke="#fff" strokeWidth="3.5" />
      <circle cx="100" cy="100" r="13" fill="none" stroke="#d3d3d3" strokeWidth="6" />
      <circle cx="100" cy="100" r="13" fill="none" stroke="#7b7f86" strokeWidth="6" strokeDasharray={`${Math.max(0.001, st.value) * C} ${C}`} transform="rotate(-90 100 100)" />
    </g>
  );
}

export function Icon({ name, size = 32, className, style, badge, title, status }: { name: IconName; size?: number; className?: string; style?: React.CSSProperties; badge?: 'alias'; title?: string; status?: TicketBadge | null }) {
  const id = useId().replace(/:/g, '');
  const g: G = (n) => `${id}-${n}`;
  const draw = DRAWS[name] ?? DRAWS.generic;
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" className={className} style={style} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      {draw(g, g)}
      {badge === 'alias' && alias(g, g)}
      {status && statusBadge(g, status)}
    </svg>
  );
}
export const ICON_NAMES = Object.keys(DRAWS);
