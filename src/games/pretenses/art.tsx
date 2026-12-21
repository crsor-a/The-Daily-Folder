// Pretenses artwork: three guests in black, white and grey, and the draped piece on its pedestal.
// Each guest is an original flat figure with a separate head and gesture arm, so they can nod and
// emphasize. The cloth is the only colour in the room.
import type { ReactElement } from 'react';
import type { GuestId } from './data';

/** Shared gradients. Drawn once per window. */
export function Defs() {
  const g = (id: string, a: string, b: string, x2 = 0, y2 = 1) => <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>;
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        {g('pt-black', '#2c2c2f', '#0e0e10', 1, 1)}{g('pt-char', '#5b5b60', '#333337', 1, 1)}{g('pt-pale', '#dddcda', '#aeadab', 1, 1)}
        {g('pt-skin1', '#e9e2da', '#c7bdb2', 1, 1)}{g('pt-skin2', '#8f8379', '#61574f', 1, 1)}{g('pt-skin3', '#d3c6b8', '#a99a8a', 1, 1)}
        {g('pt-ped', '#ffffff', '#dcdbd8', 1, 0)}{g('pt-brass', '#e2c078', '#8f6b27', 1, 1)}
        {g('pt-red', '#d8213a', '#7c0a1c')}
        <linearGradient id="pt-foldA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#4e0512" stopOpacity=".9" /><stop offset=".45" stopColor="#f0506a" stopOpacity=".75" /><stop offset="1" stopColor="#5d0716" stopOpacity=".85" /></linearGradient>
        <linearGradient id="pt-foldB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ff8494" stopOpacity=".55" /><stop offset="1" stopColor="#6b0818" stopOpacity=".8" /></linearGradient>
        <radialGradient id="pt-sheen" cx=".38" cy=".18" r=".6"><stop offset="0" stopColor="#ffb3bd" stopOpacity=".85" /><stop offset=".5" stopColor="#ff5a72" stopOpacity=".25" /><stop offset="1" stopColor="#ff5a72" stopOpacity="0" /></radialGradient>
        <filter id="pt-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
    </svg>
  );
}

/** Ines collects. Tall, severe, architectural collar, enormous glasses, a flute she never drinks from. */
const Ines = () => (
  <>
    <path d="M62 214 L60 226 H50 Q49 222 60 219 Z M92 214 L93 226 H104 Q105 222 94 219 Z" fill="#111" />
    <path d="M56 84 Q76 74 97 84 L104 150 L116 216 Q78 224 36 216 L50 150 Z" fill="url(#pt-black)" />
    <path d="M77 92 L70 218 M88 120 L98 217" stroke="#45454a" strokeWidth="1" fill="none" opacity=".7" />
    <path d="M57 88 Q40 116 47 148 L58 146 Q55 118 66 100 Z" fill="#1a1a1c" />
    <path d="M47 146 L58 145 L60 153 Q53 159 48 153 Z" fill="url(#pt-skin1)" />
    <g className="pt-head">
      <rect x="70" y="58" width="12" height="24" fill="url(#pt-skin1)" />
      <path d="M52 50 Q50 17 78 17 Q103 18 101 52 L98 70 L89 68 L90 40 L62 40 L62 69 L53 70 Z" fill="#c9c8c6" />
      <path d="M61 40 Q61 27 76 27 Q92 27 92 42 L90 58 Q85 70 76 70 Q66 70 62 57 Z" fill="url(#pt-skin1)" />
      <path d="M52 47 Q53 17 78 17 Q101 18 101 45 Q90 35 77 35 Q63 35 52 47 Z" fill="#e6e5e3" />
      <circle cx="68" cy="47" r="9.5" fill="#151517" /><circle cx="87" cy="47" r="9.5" fill="#151517" />
      <path d="M63 43 q4 -4 8 -1 M82 43 q4 -4 8 -1" stroke="#7d7d84" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M71 62 h10" stroke="#5e2f35" strokeWidth="2.2" strokeLinecap="round" />
    </g>
    <path d="M46 88 Q58 64 77 78 Q98 62 110 86 Q94 82 77 92 Q62 82 46 88 Z" fill="#f7f6f4" stroke="#c9c8c5" strokeWidth=".8" />
    <g className="pt-arm" style={{ transformOrigin: '96px 96px' }}>
      <path d="M90 90 Q104 92 112 112 L128 104 L133 113 L111 128 Q98 118 88 104 Z" fill="#1f1f22" />
      <path d="M127 103 L136 98 Q141 102 137 107 L132 113 Z" fill="url(#pt-skin1)" />
      <path d="M133 70 L143 70 Q143 90 138.500 92 L138.500 112 L143 115 H133 L137 112 L137 92 Q133 90 133 70 Z" fill="rgba(255,255,255,.75)" stroke="#a9a9a6" strokeWidth=".8" />
      <path d="M133.600 78 H142.400 Q142 89 138 91 Q134 89 133.600 78 Z" fill="#dcd6c4" />
    </g>
  </>
);

/** Theo reviews. All neck and folded limbs, a scarf in July, permanently mid-whisper. */
const Theo = () => (
  <>
    <path d="M55 132 L50 220 H68 L77 150 L88 220 H107 L98 132 Z" fill="url(#pt-char)" />
    <path d="M49 219 H69 V226 H44 Q44 221 49 219 Z M88 219 H108 Q116 221 116 226 H88 Z" fill="#111" />
    <path d="M50 92 Q75 80 101 92 L103 140 H50 Z" fill="#8e8e93" />
    <path d="M52 92 Q42 116 52 134 L92 130 L92 121 L63 122 L66 96 Z" fill="#79797f" />
    <path d="M90 121 L101 119 Q105 124 100 130 L90 130 Z" fill="url(#pt-skin2)" />
    <g className="pt-head">
      <path d="M68 60 H84 V90 H68 Z" fill="url(#pt-skin2)" />
      <path d="M58 40 Q58 16 77 16 Q96 16 96 40 Q96 70 78 74 Q60 70 58 40 Z" fill="url(#pt-skin2)" />
      <path d="M57 36 Q55 13 78 12 Q99 13 97 35 Q90 25 77 25 Q64 25 57 36 Z" fill="#1c1a19" />
      <path d="M61 55 Q64 78 78 79 Q92 78 95 54 Q90 62 84 61 Q78 58 72 61 Q65 62 61 55 Z" fill="#242120" />
      <path d="M73 65.500 q5 3 10 0" stroke="#b99a8c" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M64 40 q5 -4 9 0 M83 40 q5 -4 9 0" stroke="#141212" strokeWidth="2.200" fill="none" strokeLinecap="round" />
      <path d="M63 33 q6 -4 11 -1 M82 32 q6 -3 11 1" stroke="#1c1a19" strokeWidth="2.600" fill="none" strokeLinecap="round" />
    </g>
    <path d="M56 86 Q77 74 99 86 Q103 98 92 101 Q77 106 60 101 Q50 97 56 86 Z" fill="#f1f0ee" /><path d="M58 92 Q77 84 98 92 M60 98 Q77 92 94 98" stroke="#c9c8c5" fill="none" />
    <path d="M62 98 L58 152 L73 153 L76 101 Z" fill="#e6e5e2" /><path d="M59 144 h14 M59 148 h14" stroke="#555" strokeWidth="1.400" />
    <g className="pt-arm" style={{ transformOrigin: '98px 98px' }}>
      <path d="M94 92 Q112 98 113 120 L103 136 L94 128 L99 116 Z" fill="#85858b" />
      <path d="M104 134 L95 128 L88 84 L97 82 Z" fill="#9a9aa0" />
      <path d="M88 85 Q84 76 88 71 L91 77 L93 69 L96 77 L99 73 L98 84 Z" fill="url(#pt-skin2)" />
    </g>
  </>
);

/** Bo came for the food. Borrowed suit, tremendous hair, a plate stacked past reason. */
const Bo = () => (
  <>
    <path d="M44 150 L40 218 H70 L77 168 L84 218 H114 L111 150 Z" fill="#c3c2bf" />
    <path d="M39 216 H71 V226 H32 Q33 219 39 216 Z M83 216 H115 Q122 219 122 226 H83 Z" fill="#f7f7f5" stroke="#bdbcb9" strokeWidth=".8" />
    <path d="M36 100 Q76 74 118 100 L124 168 Q78 178 30 168 Z" fill="url(#pt-pale)" />
    <path d="M65 88 L77 132 L90 88 Q77 82 65 88 Z" fill="#fbfbfa" />
    <path d="M74 96 L80 96 L82 126 L77 134 L72 126 Z" fill="#26262a" />
    <path d="M64 87 L58 120 L77 142 L97 120 L91 87 L104 92 L100 126 L78 150 L53 126 L50 93 Z" fill="#c9c8c5" />
    <circle cx="78" cy="156" r="2" fill="#77767a" />
    <g className="pt-head">
      <rect x="69" y="70" width="17" height="18" fill="url(#pt-skin3)" />
      <path d="M43 45 Q38 32 49 26 Q51 12 65 15 Q74 4 87 12 Q102 9 105 23 Q117 30 111 44 Q115 57 105 60 L49 60 Q40 56 43 45 Z" fill="#3b3836" />
      <path d="M52 44 Q53 29 77 29 Q101 29 102 45 Q105 62 96 71 Q88 79 77 79 Q66 79 58 71 Q49 62 52 44 Z" fill="url(#pt-skin3)" />
      <path d="M51 45 Q55 24 72 27 Q84 20 91 29 Q102 30 103 45 Q94 37 85 38 Q74 33 66 39 Q57 38 51 45 Z" fill="#3b3836" />
      <g className="pt-chew"><ellipse cx="94" cy="62" rx="10.500" ry="9" fill="#c4b5a5" /><path d="M88 56 q8 -3 13 3" stroke="#e6dacd" strokeWidth="1.800" fill="none" strokeLinecap="round" /><path d="M71 66 q6 3 12 -1" stroke="#7b5148" strokeWidth="2.400" fill="none" strokeLinecap="round" /></g>
      <circle cx="67" cy="50" r="2.700" fill="#201d1b" /><circle cx="87" cy="50" r="2.700" fill="#201d1b" />
      <path d="M61 43 q6 -4 10 -1 M83 42 q6 -3 10 1" stroke="#3b3836" strokeWidth="2.600" fill="none" strokeLinecap="round" />
    </g>
    <path d="M112 100 Q128 122 118 150 L104 148 Q110 126 101 112 Z" fill="#b9b8b5" /><path d="M104 146 L119 149 Q119 159 110 159 Q102 156 104 146 Z" fill="url(#pt-skin3)" />
    <g className="pt-arm" style={{ transformOrigin: '42px 108px' }}>
      <path d="M41 98 Q24 116 27 138 L44 140 L56 132 L50 124 L42 124 Z" fill="#cfceca" />
      <ellipse cx="29" cy="128" rx="27" ry="5" fill="#fff" stroke="#bbb" strokeWidth=".9" />
      {[[10, 121], [22, 121], [34, 121], [46, 121], [16, 112], [28, 112], [40, 112], [22, 103], [34, 103], [28, 94]].map(([x, y]) => <g key={`${x}${y}`}><rect x={x - 5} y={y} width="11" height="6" rx="1.500" fill="#d6d0c2" stroke="#a39d90" strokeWidth=".6" /><circle cx={x} cy={y - 1.500} r="3" fill="#6d6a66" /></g>)}
      <path d="M27 132 Q38 130 46 135 L42 141 L28 139 Z" fill="url(#pt-skin3)" />
    </g>
  </>
);
const FIGURES: Record<GuestId, () => ReactElement> = { ines: Ines, theo: Theo, bo: Bo };
export function Guest({ id, height = 236 }: { id: GuestId; height?: number }) {
  const F = FIGURES[id];
  return <svg className={`pt-figure pt-${id}`} viewBox="-6 0 162 232" height={height} width={height * 162 / 232} aria-hidden><F /></svg>;
}

/** The piece. A cloth over something that stays vague on purpose: the same shape every day. */
export function Piece({ height = 250, plaque }: { height?: number; plaque?: string }) {
  const CLOTH = 'M99 14 C117 7 131 20 137 38 C148 45 160 54 163 76 C169 104 180 128 189 166 C184 174 178 166 171 171 C164 181 157 168 149 172 C142 184 133 170 125 174 C116 187 107 171 99 175 C90 185 82 170 73 173 C64 182 57 168 49 171 C42 176 34 169 29 168 C38 130 47 112 53 88 C57 66 68 58 76 50 C80 34 85 20 99 14 Z';
  return (
    <svg className="pt-piece" viewBox="0 0 220 300" height={height} width={height * 220 / 300} aria-hidden>
      <path d="M48 166 H172 L176 292 H44 Z" fill="url(#pt-ped)" /><path d="M172 166 L176 292 H163 L161 166 Z" fill="#c4c3c0" opacity=".6" />
      <path d="M44 292 H176 V296 H44 Z" fill="#b5b4b1" />
      <g className="pt-plaque"><rect x="74" y="214" width="72" height="25" rx="1.500" fill="url(#pt-brass)" stroke="#72541c" strokeWidth=".8" /><circle cx="78" cy="218" r="1.100" fill="#6b4e18" /><circle cx="142" cy="218" r="1.100" fill="#6b4e18" />
        {plaque && <text x="110" y="230.500" textAnchor="middle" fontSize={plaque.length > 14 ? 6.4 : 9} fontFamily="'Newsreader Variable', Georgia, serif" fontWeight="600" fill="#3d2b08" textLength={plaque.length > 18 ? 62 : undefined} lengthAdjust="spacingAndGlyphs">{plaque}</text>}</g>
      <g className="pt-cloth">
        <path d={CLOTH} fill="#3a030c" opacity=".35" transform="translate(4 5)" filter="url(#pt-soft)" />
        <path d={CLOTH} fill="url(#pt-red)" />
        <g filter="url(#pt-soft)">
          <path d="M92 40 C84 78 66 122 50 168 L66 170 C78 122 92 84 99 44 Z" fill="url(#pt-foldA)" />
          <path d="M112 36 C112 84 98 128 94 172 L112 172 C116 128 124 82 119 40 Z" fill="url(#pt-foldA)" />
          <path d="M134 46 C142 84 146 126 152 168 L166 168 C160 126 154 84 142 50 Z" fill="url(#pt-foldB)" />
          <path d="M78 58 C66 88 54 128 36 166 L44 168 C62 132 74 92 84 60 Z" fill="url(#pt-foldB)" />
          <path d="M126 66 C130 104 124 140 126 172 L134 170 C134 138 140 104 132 68 Z" fill="#4e0512" opacity=".55" />
          <path d="M150 60 C162 96 170 130 182 164 L174 166 C164 132 156 98 146 62 Z" fill="#4e0512" opacity=".5" />
        </g>
        <path d={CLOTH} fill="url(#pt-sheen)" />
        <path d="M88 30 C96 16 114 16 124 34 M76 56 C84 47 90 45 97 50 M138 42 C146 48 154 58 157 70" stroke="#ffc0c9" strokeWidth="1.600" fill="none" opacity=".55" strokeLinecap="round" />
      </g>
    </svg>
  );
}
