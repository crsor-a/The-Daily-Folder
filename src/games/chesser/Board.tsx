// The Chesser board: click or drag a piece, see its legal squares, move once. Minimal on purpose.
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { Chess, type Square } from 'chess.js';
import { Piece, type PieceType } from './pieces';

const FILES = 'abcdefgh';
export const squaresFor = (orient: 'w' | 'b') => {
  const out: Square[] = [];
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) out.push(`${FILES[orient === 'w' ? f : 7 - f]}${orient === 'w' ? 8 - r : r + 1}` as Square);
  return out;
};
const xy = (sq: string, orient: 'w' | 'b') => {
  const f = FILES.indexOf(sq[0]); const r = Number(sq[1]) - 1;
  return orient === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
};
const isLight = (sq: string) => (FILES.indexOf(sq[0]) + Number(sq[1])) % 2 === 1;

/** Position after an optional move. */
export function afterMove(fen: string, uci?: string | null) {
  const c = new Chess(fen);
  if (uci) { try { c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { /* keep the start position */ } }
  return c;
}

interface Props {
  fen: string;
  /** The move played on this board (still undoable), if any. */
  played?: string | null;
  locked?: boolean;
  size?: number;
  onMove(uci: string, how: 'click' | 'drag'): void;
  onPick?(): void;
}

export function ChessBoard({ fen, played, locked, size = 416, onMove, onPick }: Props) {
  const base = useMemo(() => new Chess(fen), [fen]);
  const orient = base.turn();
  const shown = useMemo(() => afterMove(fen, played), [fen, played]);
  const sq = size / 8;
  const [sel, setSel] = useState<Square | null>(null);
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number; moved: boolean } | null>(null);
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null);
  const viaDrag = useRef(false);
  /** The move just made by clicking here (slides into place); moves restored on open don't animate. */
  const [fresh, setFresh] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const canPlay = !played && !locked;
  const targets = useMemo(() => (sel && canPlay ? base.moves({ square: sel, verbose: true }) : []), [sel, base, canPlay]);

  const at = (e: { clientX: number; clientY: number }): Square | null => {
    const r = boardRef.current!.getBoundingClientRect();
    const scale = r.width / size;
    const x = Math.floor((e.clientX - r.left) / scale / sq); const y = Math.floor((e.clientY - r.top) / scale / sq);
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    return squaresFor(orient)[y * 8 + x];
  };
  const local = (e: { clientX: number; clientY: number }) => {
    const r = boardRef.current!.getBoundingClientRect(); const scale = r.width / size;
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  const tryMove = (from: Square, to: Square, how: 'click' | 'drag') => {
    const ms = base.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (!ms.length) return false;
    setSel(null);
    if (ms.some((m) => m.promotion)) { setPromo({ from, to }); viaDrag.current = how === 'drag'; return true; }
    viaDrag.current = how === 'drag';
    setFresh(how === 'click' ? `${from}${to}` : null);
    onMove(`${from}${to}`, how);
    return true;
  };
  const own = (s: Square | null) => { const p = s ? base.get(s) : undefined; return !!p && p.color === base.turn(); };

  const down = (e: React.PointerEvent) => {
    if (!canPlay || promo || e.button !== 0) return;
    const s = at(e); if (!s) return;
    if (sel && s !== sel && targets.some((m) => m.to === s)) { tryMove(sel, s, 'click'); return; }
    if (own(s)) {
      if (sel !== s) onPick?.();
      setSel(s);
      const p = local(e); setDrag({ from: s, x: p.x, y: p.y, moved: false });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } else setSel(null);
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = local(e);
    setDrag({ ...drag, x: p.x, y: p.y, moved: drag.moved || Math.hypot(p.x - (xy(drag.from, orient).x + 0.5) * sq, p.y - (xy(drag.from, orient).y + 0.5) * sq) > 6 });
  };
  const up = (e: React.PointerEvent) => {
    if (!drag) return;
    const d = drag; setDrag(null);
    if (!d.moved) return;
    const s = at(e);
    if (s && s !== d.from) tryMove(d.from, s, 'drag');
  };

  const lastFrom = played?.slice(0, 2); const lastTo = played?.slice(2, 4);
  const checkSq = shown.inCheck() ? shown.board().flat().find((p) => p && p.type === 'k' && p.color === shown.turn())?.square : undefined;
  const slide = played && played === fresh ? (() => { const a = xy(played.slice(0, 2), orient); const b = xy(played.slice(2, 4), orient); return { x: (a.x - b.x) * sq, y: (a.y - b.y) * sq }; })() : null;

  return (
    <div className={`cz-board ${canPlay ? 'is-live' : ''}`} ref={boardRef} style={{ width: size, height: size, '--sq': `${sq}px` } as CSSProperties}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}>
      {squaresFor(orient).map((s, i) => {
        const p = shown.get(s);
        const tgt = targets.find((m) => m.to === s);
        const hidden = drag?.moved && drag.from === s;
        const isTo = s === lastTo;
        return (
          <div key={s} className={`cz-sq ${isLight(s) ? 'is-light' : 'is-dark'} ${s === sel ? 'is-sel' : ''} ${s === lastFrom ? 'is-from' : ''} ${isTo ? 'is-to' : ''} ${s === checkSq ? 'is-check' : ''}`} data-sq={s}>
            {i % 8 === 0 && <span className="cz-coord cz-rank">{s[1]}</span>}
            {i >= 56 && <span className="cz-coord cz-file">{s[0]}</span>}
            {p && !hidden && (
              <span key={isTo ? `${played}` : s} className={`cz-pc ${isTo && slide ? 'is-sliding' : ''}`} style={isTo && slide ? ({ '--dx': `${slide.x}px`, '--dy': `${slide.y}px` } as CSSProperties) : undefined}>
                <Piece type={p.type as PieceType} color={p.color} size={sq * 0.92} />
              </span>
            )}
            {tgt && <span className={tgt.captured ? 'cz-hint is-capture' : 'cz-hint'} />}
          </div>
        );
      })}
      {drag?.moved && (() => { const p = base.get(drag.from); return p ? <span className="cz-ghost" style={{ left: drag.x - sq * 0.55, top: drag.y - sq * 0.62, width: sq * 1.1 }}><Piece type={p.type as PieceType} color={p.color} size={sq * 1.1} /></span> : null; })()}
      {promo && (
        <div className="cz-promo" onPointerDown={(e) => e.stopPropagation()}>
          <div className="cz-promo-card">
            <div className="cz-promo-title">Promote to</div>
            <div className="cz-promo-row">
              {(['q', 'r', 'b', 'n'] as const).map((t) => (
                <button key={t} className="cz-promo-btn" onClick={() => { const m = `${promo.from}${promo.to}${t}`; setPromo(null); setFresh(viaDrag.current ? null : m); onMove(m, viaDrag.current ? 'drag' : 'click'); }}>
                  <Piece type={t} color={base.turn()} size={48} />
                </button>
              ))}
            </div>
            <button className="cz-link" onClick={() => setPromo(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** A small still board with the chosen move drawn as an arrow. */
export function MiniBoard({ fen, uci, size = 96, arrow = true }: { fen: string; uci?: string | null; size?: number; arrow?: boolean }) {
  const base = useMemo(() => new Chess(fen), [fen]);
  const orient = base.turn();
  const shown = useMemo(() => afterMove(fen, uci), [fen, uci]);
  const sq = size / 8;
  const a = uci ? xy(uci.slice(0, 2), orient) : null; const b = uci ? xy(uci.slice(2, 4), orient) : null;
  return (
    <div className="cz-mini" style={{ width: size, height: size }}>
      {squaresFor(orient).map((s) => {
        const p = shown.get(s);
        return <div key={s} className={`cz-msq ${isLight(s) ? 'is-light' : 'is-dark'} ${uci && (s === uci.slice(0, 2) || s === uci.slice(2, 4)) ? 'is-move' : ''}`}>{p && <Piece type={p.type as PieceType} color={p.color} size={sq * 0.95} shadow={false} />}</div>;
      })}
      {arrow && a && b && (
        <svg className="cz-arrow" viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden>
          <defs><marker id={`cz-ah-${size}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#ffb547" /></marker></defs>
          <line x1={(a.x + 0.5) * sq} y1={(a.y + 0.5) * sq} x2={(b.x + 0.5) * sq} y2={(b.y + 0.5) * sq} stroke="#ffb547" strokeWidth={Math.max(2.5, sq * 0.18)} strokeLinecap="round" markerEnd={`url(#cz-ah-${size})`} opacity=".92" />
        </svg>
      )}
    </div>
  );
}
