// The Sorts window. Its job is the opening ceremony: a short, physical unpacking that turns today's
// puzzle into a folder of paper slips in Tasks. After that it's a quiet live view of the folder.
// It shows how far you've got (slips in each group), never whether you're right.
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/inter';
import './sorts.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useFS } from '../../core/fs';
import { useDay } from '../../core/day';
import { parseDayKey, MONTHS, DAYS_LONG } from '../../core/time';
import { useGameState } from '../state';
import type { GameViewProps } from '../types';
import { scanSorts, unpackSorts, dayLabel, RIBBONS, type SortsScan } from './logic';
import { SLIPS, PER_GROUP } from './data';
import { BinBack, BinFront, Braid, Bow, RibbonTail } from './art';
import { playSorts } from './sound';

type Phase = 'idle' | 'roll' | 'burst' | 'close' | 'seal' | 'settle';
const TIMELINE: [Phase, number][] = [['roll', 0], ['burst', 620], ['close', 1650], ['seal', 2050], ['settle', 2500]];
const DONE_AT = 3050;

const longDay = (day: string) => { const d = parseDayKey(day); return `${DAYS_LONG[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`; };
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function SortsView({ ticket, host }: GameViewProps) {
  const today = useDay((s) => s.today);
  const loaded = useDay((s) => s.loaded);
  const content = useDay((s) => s.content);
  const nodes = useFS((s) => s.nodes);
  useGameState((s) => s.records);
  const day = ticket.day;
  const puzzle = day === today ? content?.games?.sorts : undefined;
  const number = day === today ? content?.number : undefined;
  const scan = useMemo(() => scanSorts(day, nodes), [day, nodes]);

  const [phase, setPhase] = useState<Phase>('idle');
  const [skipIntro, setSkipIntro] = useState(reducedMotion());
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const unpack = () => {
    if (!puzzle || phase !== 'idle') return;
    if (!unpackSorts(day, puzzle, number)) return;
    const quick = reducedMotion();
    const sounds = host.sounds();
    setPhase('roll');
    playSorts('rustle', sounds);
    if (quick) { timers.current.push(window.setTimeout(() => setPhase('idle'), 250)); return; }
    for (const [p, at] of TIMELINE.slice(1)) timers.current.push(window.setTimeout(() => setPhase(p), at));
    timers.current.push(window.setTimeout(() => playSorts('flutter', sounds), 640));
    timers.current.push(window.setTimeout(() => playSorts('flaps', sounds), 1660));
    timers.current.push(window.setTimeout(() => playSorts('tape', sounds), 2060));
    timers.current.push(window.setTimeout(() => playSorts('stamp', sounds), 2520));
    timers.current.push(window.setTimeout(() => setPhase('idle'), DONE_AT));
  };

  // which screen
  let screen: 'loading' | 'expired' | 'early' | 'absent' | 'intro' | 'unpacking' | 'ready' | 'trashed' | 'missing';
  if (day < today) screen = 'expired';
  else if (day > today) screen = 'early';
  else if (!loaded) screen = 'loading';
  else if (phase !== 'idle') screen = 'unpacking';
  else if (!scan.unpacked) screen = puzzle ? 'intro' : 'absent';
  else screen = scan.state === 'intro' ? 'intro' : scan.state;
  if (screen === 'missing' && !puzzle) screen = 'absent';

  const meta = number ? `DAY ${number}` : `${SLIPS} SLIPS · 4 GROUPS`;
  return (
    <div className={`sx sx-screen-${screen} sx-phase-${phase} ${skipIntro ? 'sx-no-intro' : ''}`} onPointerDown={() => { if (screen === 'intro' && !skipIntro) window.setTimeout(() => setSkipIntro(true), 0); }}>
      <div className="sx-paper" />
      <header className="sx-head">
        <div className="sx-meta"><span>{longDay(day).toUpperCase()}</span><span>{meta}</span></div>
        <h1 className="sx-wordmark" aria-label="Sorts">{'Sorts'.split('').map((c, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{c}</span>)}</h1>
        <div className="sx-braid-wrap"><Braid width={312} height={30} still={reducedMotion()} tied={screen === 'ready' && scan.complete} /></div>
      </header>
      {screen === 'loading' && <div className="sx-body" />}
      {(screen === 'intro' || screen === 'unpacking') && <Intro day={day} number={number} phase={phase} onUnpack={unpack} />}
      {screen === 'ready' && <Ready scan={scan} host={host} />}
      {screen === 'trashed' && (
        <Notice bin="open" title={`Your Sorts folder is in the ${host.trashName}.`} text="Put it back to keep sorting where you left off."
          action={scan.root ? { label: 'Put Back', run: () => host.putBack(scan.root!.id) } : undefined} />
      )}
      {screen === 'missing' && (
        <Notice bin="open" title="Your Sorts folder is gone." text={`Unpack again for a fresh folder with all ${SLIPS} slips, unsorted.`}
          action={{ label: 'Unpack Again', run: unpack }} />
      )}
      {screen === 'expired' && (
        <Notice bin="expired" title="These Sorts expired at midnight." text={`Sorts for ${dayLabel(day)} can’t be played anymore. New Sorts arrive with each day’s files.`}
          action={{ label: 'Open Tasks', run: () => host.openFolder('tasks') }} />
      )}
      {screen === 'early' && <Notice bin="closed" title="These Sorts aren’t ready yet." text={`They’re for ${longDay(day)}. Come back then.`} />}
      {screen === 'absent' && <Notice bin="closed" title="No Sorts today." text="Today’s files don’t include Sorts. Check Tasks for what’s in today’s lineup." action={{ label: 'Open Tasks', run: () => host.openFolder('tasks') }} />}
    </div>
  );
}

// ---------- intro: the scroll rises out of the open bin ----------
function Intro({ day, number, phase, onUnpack }: { day: string; number?: number; phase: Phase; onUnpack: () => void }) {
  const busy = phase !== 'idle';
  const slips = useMemo(() => Array.from({ length: SLIPS }, (_, i) => {
    const side = i % 2 ? 1 : -1; const spread = 60 + ((i * 37) % 200);
    return { '--x': `${side * spread}px`, '--y': `${-250 - ((i * 53) % 150)}px`, '--mx': `${side * spread * 0.5}px`, '--my': `${-175 - ((i * 29) % 80)}px`, '--r': `${side * (120 + ((i * 47) % 300))}deg`, '--d': `${i * 38}ms` } as CSSProperties;
  }), []);
  return (
    <>
      <div className="sx-stage">
        <BinBack open={phase === 'idle' || phase === 'roll' || phase === 'burst'} />
        <div className="sx-scroll-clip">
          <div className="sx-scroll">
            <div className="sx-scroll-paper">
              <div className="sx-kicker">Today’s Sorts</div>
              <div className="sx-headline">{SLIPS} slips. 4 hidden groups.</div>
              <ol className="sx-steps">
                <li><b style={{ background: RIBBONS[0].color }}>1</b><span>Open each slip in <em>Tasks</em> to see what’s written on it.</span></li>
                <li><b style={{ background: RIBBONS[1].color }}>2</b><span>Drag it into the group folder where you think it belongs.</span></li>
                <li><b style={{ background: RIBBONS[2].color }}>3</b><span>When every group holds four, you’re done. No saving needed.</span></li>
              </ol>
            </div>
            <div className="sx-roll-track"><div className="sx-roll" /><div className="sx-tail-wrap"><RibbonTail /></div></div>
          </div>
        </div>
        <div className="sx-burst" aria-hidden>{slips.map((st, i) => <span key={i} className="sx-flyslip" style={st}><i /><i /><i /></span>)}</div>
        <BinFront stamp="SORTS" sub={`${dayLabel(day, number).toUpperCase()} · ${SLIPS} SLIPS`} open={phase === 'idle' || phase === 'roll' || phase === 'burst'} mark={phase === 'settle' ? 'unpacked' : undefined} />
      </div>
      <div className="sx-actions">
        <button className="sx-btn" data-autofocus autoFocus disabled={busy} onClick={onUnpack}>
          <span>{busy ? 'Unpacking…' : 'Unpack today’s Sorts'}</span>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M3 8 H12 M8.5 4.5 L12 8 L8.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="sx-foot">No hints. No Save. Just sorting.</div>
      </div>
    </>
  );
}

// ---------- ready: a live view of the folder ----------
function Ready({ scan, host }: { scan: SortsScan; host: GameViewProps['host'] }) {
  const prev = useRef(scan.placed);
  useEffect(() => { if (scan.placed > prev.current) playSorts('tick', host.sounds()); prev.current = scan.placed; }, [scan.placed]);
  const where = scan.root?.parent ? useFS.getState().nodes[scan.root.parent] : undefined;
  return (
    <div className="sx-ready">
      <div className="sx-stage sx-stage-small">
        <BinBack open={false} />
        <BinFront stamp="SORTS" sub={`${SLIPS} SLIPS · 4 GROUPS`} open={false} mark="unpacked" />
      </div>
      <div className="sx-status">
        <h2>{scan.complete ? 'Every group holds four.' : `Your Sorts are in ${where ? host.displayName(where) : 'Tasks'}.`}</h2>
        <p>{scan.complete ? 'That’s today’s Sorts. Submit your folder whenever you’re ready.' : `${scan.placed} of ${SLIPS} slips sorted${scan.root ? ` · “${host.displayName(scan.root)}”` : ''}`}</p>
      </div>
      <div className="sx-card" role="list">
        {scan.groups.map((g, i) => {
          const r = RIBBONS[i];
          const full = g.slips.length === PER_GROUP;
          return (
            <div key={i} role="listitem" className={`sx-row ${g.node && !g.trashed ? '' : 'is-gone'} ${full ? 'is-full' : ''}`} aria-label={`${g.node ? host.displayName(g.node) : `Group ${i + 1}`}: ${g.slips.length} slips`}>
              <span className="sx-swatch" style={{ '--c': r.color, '--d': r.dark } as CSSProperties} />
              <button className="sx-rowname" disabled={!g.node || g.trashed} onClick={() => g.node && host.openFolder(g.node.id)}>{g.node ? host.displayName(g.node) : `Group ${i + 1}`}</button>
              <span className="sx-slots">
                {Array.from({ length: Math.max(PER_GROUP, g.slips.length) }, (_, k) => {
                  const s = g.slips[k];
                  return s
                    ? <button key={s.id} className={`sx-chip ${k >= PER_GROUP ? 'is-extra' : ''}`} title={host.displayName(s)} style={{ '--c': r.color, '--rot': `${[-5, 3, -2, 4, -3][k % 5]}deg` } as CSSProperties} onClick={() => host.reveal(s.id)}><i /><i /></button>
                    : <span key={`e${k}`} className="sx-slot" />;
                })}
              </span>
              <span className="sx-rowend">{g.trashed ? `In ${host.trashName}` : !g.node ? 'Missing' : full ? <svg viewBox="-22 -14 44 36" width="30" height="24" aria-label="Holds four"><Bow color={r.color} dark={r.dark} light={r.light} /></svg> : `${g.slips.length}/${PER_GROUP}`}</span>
            </div>
          );
        })}
        <div className={`sx-row sx-loose ${scan.loose.length ? '' : 'is-empty'}`}>
          <span className="sx-swatch is-plain" />
          <span className="sx-rowname is-static">Loose slips</span>
          <span className="sx-loose-chips">{scan.loose.map((s, k) => <button key={s.id} className="sx-chip is-mini" title={host.displayName(s)} style={{ '--rot': `${[-6, 4, -3, 5, -1, 2][k % 6]}deg` } as CSSProperties} onClick={() => host.reveal(s.id)}><i /></button>)}</span>
          <span className="sx-rowend">{scan.loose.length ? `${scan.loose.length} left` : 'None'}</span>
        </div>
      </div>
      <div className="sx-actions sx-actions-ready">
        <button className="sx-btn" data-autofocus disabled={!scan.root} onClick={() => scan.root && host.openFolder(scan.root.id)}>
          <span>Show in {host.fileBrowser}</span>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M3 8 H12 M8.5 4.5 L12 8 L8.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
    </div>
  );
}

// ---------- notices: trashed, gone, expired, not yet ----------
function Notice({ bin, title, text, action }: { bin: 'open' | 'closed' | 'expired'; title: string; text: string; action?: { label: string; run: () => void } }) {
  return (
    <div className="sx-notice">
      <div className="sx-stage sx-stage-small">
        <BinBack open={bin === 'open'} />
        <BinFront stamp="SORTS" sub={`${SLIPS} SLIPS · 4 GROUPS`} open={bin === 'open'} mark={bin === 'expired' ? 'expired' : undefined} />
      </div>
      <div className="sx-status">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {action && (
        <div className="sx-actions">
          <button className="sx-btn" data-autofocus autoFocus onClick={action.run}><span>{action.label}</span></button>
        </div>
      )}
    </div>
  );
}
