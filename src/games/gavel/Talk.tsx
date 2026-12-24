// People talking. Whoever is speaking has their name and job beside what they say, every time, so nobody has to remember who somebody is. What you say is a button: you say it by pressing it.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { JUDGE, person, type GavelCase, type Line } from './data';
import type { Breath } from './director';

const RATE = 46, PAUSE = 420;   // letters a second, and the breath between two halves of a line
/** A line as one or more breaths. */
export const breaths = (l: Line): Breath[] => [{ who: l.who, text: l.text, feel: l.feel, act: l.act }, ...(l.then ?? []).map((t) => ({ who: l.who, ...t }))];

export function Talk({ c, lines, live, quick, say, tap, onDone }: { c: GavelCase; lines: Line[]; live: boolean; /** No typing out: the player asked for less movement. */ quick: boolean; say: (b: Breath | null) => void; tap: (mine: boolean) => void; onDone: () => void }) {
  const [at, setAt] = useState(0), l = lines[at], parts = useMemo(() => (l ? breaths(l) : []), [l]), whole = parts.map((p) => p.text).join(' '), mine = l?.who === JUDGE, who = l ? person(c, l.who) : undefined;
  const [shown, setShown] = useState(0), next = lines[at + 1], answer = !mine && next?.who === JUDGE ? next : null, out = shown >= whole.length, done = useRef(false), speak = useRef(say); speak.current = say;

  // What they say arrives at the speed of talking. The second half of a line waits for its breath, and brings its own feeling
  useEffect(() => {
    if (!l || mine) return; speak.current(parts[0]); if (quick) { parts.slice(1).forEach((p) => speak.current(p)); setShown(whole.length); return; }
    setShown(0); let n = 0, k = 0, end = parts[0].text.length, rest = 0, last = performance.now(), id = 0;
    const step = (now: number) => {
      const dt = Math.min(120, now - last); last = now;
      if (rest > 0) { rest -= dt; if (rest <= 0) { k++; end += 1 + parts[k].text.length; speak.current(parts[k]); } }
      else { n = Math.min(end, n + (dt / 1000) * RATE); setShown(Math.floor(n)); if (n >= end) { if (k + 1 >= parts.length) { speak.current(null); return; } rest = PAUSE; } }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [at, l, mine, parts, quick, whole.length]);
  useEffect(() => () => speak.current(null), []);

  const go = (k: number) => { if (k < lines.length) { setShown(0); setAt(k); } else if (!done.current) { done.current = true; speak.current(null); onDone(); } };
  /** The first press finishes the sentence; the next one moves on. Anything you'd say is on its own button, so it's never said by accident. */
  const press = () => { if (!live || done.current || !l) return; if (!mine && !out) { parts.slice(1).forEach((p) => speak.current(p)); speak.current(null); setShown(1e6); return; } if (answer || mine) return; tap(false); go(at + 1); };
  const reply = () => { if (!live || done.current) return; tap(true); go(mine ? at + 1 : at + 2); };
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null); useLayoutEffect(() => { const f = document.activeElement; if (!f || f === document.body || box.current?.closest('.gv')?.contains(f)) (button.current ?? box.current)?.focus({ preventScroll: true }); }, [at, out]);
  if (!l) return null; const mineLine = mine ? l : answer;
  return (
    <div className="gv-talk" ref={box} tabIndex={-1} onClick={press} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); press(); } }}>
      {!mine && <div className="gv-said"><h2>{who?.name ?? l.who}<span>{who?.job}</span></h2><p><span className="gv-hear" aria-live="polite">{whole}</span><span aria-hidden>{whole.slice(0, shown)}<i>{whole.slice(shown)}</i></span></p></div>}
      <div className="gv-reply">{mineLine && (mine || out) ? <button ref={button} disabled={!live} onClick={(e) => { e.stopPropagation(); reply(); }}>{breaths(mineLine).map((b) => b.text).join(' ')}</button>
        : out && <button ref={button} className="is-on" disabled={!live} onClick={(e) => { e.stopPropagation(); press(); }}>{next ? 'Go on' : 'Continue'}</button>}</div>
    </div>
  );
}
