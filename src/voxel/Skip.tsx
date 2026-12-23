// The button that skips a cutscene. It waits a moment before appearing, so the click that started the scene can't also skip it.
// Without a className it sits in the top right corner in a plain dark pill; give it one to dress it to suit the game.
import { useEffect, useState, type CSSProperties } from 'react';

const PLAIN: CSSProperties = { position: 'absolute', right: 26, top: 20, padding: '8px 14px', border: 0, borderRadius: 18, background: 'rgb(13 12 11 / .5)', color: '#f1ece4', fontFamily: 'inherit', fontSize: 14, fontWeight: 500, cursor: 'pointer' };
export function Skip({ onSkip, className, label = 'Skip', after = 1200 }: { onSkip: () => void; className?: string; label?: string; after?: number }) {
  const [on, setOn] = useState(false); useEffect(() => { const t = window.setTimeout(() => setOn(true), after); return () => window.clearTimeout(t); }, [after]);
  return on ? <button type="button" className={className} style={className ? undefined : PLAIN} onClick={onSkip}>{label}</button> : null;
}
