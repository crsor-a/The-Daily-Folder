// The manila folder: real type on real paper. Every page the judge ever reads is here. It's laid over the folder on the desk (scene/stage.ts), and multiplied into it, so the ink takes the paper's own light.
// Always 1180 × 730 of its own pixels, so its layout never depends on the window. Words only: there are no pictures in a case.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ACTIONS, actionId, JUDGE, person, type Action, type GavelCase, type Line } from './data';
import { sections, type Sheet } from './pages';
import { complete, tick, type GavelRecord } from './logic';
import { total, type Ruling } from './score';

export type Leaf = 'cover' | 'info' | 'queue' | 'extra' | 'ruling';
export interface FolderProps {
  c: GavelCase; r: Partial<GavelRecord>; leaf: Leaf; clock: string; live: boolean;
  /** The page open on the right. */ page: string; onPage: (id: string) => void; onTurn: () => void; onClose: () => void; onAsk: (id: string) => void; onSend: () => void; onDone: () => void;
  extra?: Extract<Action, { kind: 'evidence' }> | null; draft: Partial<Ruling>; onDraft: (r: Partial<Ruling>) => void; onSign: () => void; portrait?: string | null;
}
const letter = (c: GavelCase, id: string) => String.fromCharCode(65 + c.evidence.findIndex((x) => x.id === id)), low = (s: string) => s.replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase());
const shown = (y: number | 'life') => (y === 'life' ? 'Life' : `${y} ${y === 1 ? 'year' : 'years'}`);
const Script = ({ c, lines }: { c: GavelCase; lines: Line[] }) => <dl className="gv-script">{lines.map((l, i) => <div key={i}><dt>{l.who === JUDGE ? 'You' : (person(c, l.who)?.name ?? l.who).split(' ').slice(-1)[0]}</dt><dd>{l.text}{l.then?.map((t) => ` ${t.text}`).join('')}</dd></div>)}</dl>;
const Text = ({ text }: { text: string[] }) => <>{text.map((t, i) => <p key={i}>{t}</p>)}</>;

function Page({ c, s }: { c: GavelCase; s: Sheet }) {
  return (
    <article className={`gv-sheet is-${s.kind}`} key={s.id}>
      <header>
        {s.kind === 'evidence' && <b className="gv-exhibit">Exhibit {s.letter}</b>}{s.kind === 'scene' && <span className="gv-stamp">Verified</span>}
        <h2>{s.kind === 'talk' ? s.who?.name : s.kind === 'report' || s.kind === 'appeal' ? s.by?.name : s.title}</h2>
        <h3>{s.kind === 'talk' ? s.who?.job : s.kind === 'evidence' ? <>Described by {s.by?.name}, {s.by?.job}</> : s.kind === 'scene' ? 'Verified summary' : s.kind === 'left' ? <>From {s.by?.name}{s.by?.role !== 'official' || s.by?.id !== 'lovelace' ? `, ${s.by?.job.toLowerCase()}` : ''}</> : s.kind === 'appeal' ? <>{s.title}. {s.by?.job}</> : s.by?.job}</h3>
      </header>
      {s.lines ? <Script c={c} lines={s.lines} /> : <Text text={s.text ?? []} />}
      {s.kind === 'talk' && <footer>Asked by {s.by?.name}, {s.by?.job}. Typed as spoken.</footer>}
      {(s.kind === 'report' || s.kind === 'appeal') && <footer className="gv-signed">{s.by?.name}</footer>}
    </article>
  );
}

export function Folder(o: FolderProps) {
  const { c, r, leaf, clock, live, page } = o, all = useMemo(() => sections(c, r.cut ?? 0), [c, r.cut]), sheet = all.flatMap((s) => s.sheets).find((s) => s.id === page), right = useRef<HTMLDivElement>(null), left = useRef<HTMLDivElement>(null), defendant = c.people.find((p) => p.role === 'defendant')!;
  // A long page is typed a little smaller, so that nobody has to scroll with the clock running
  useLayoutEffect(() => {
    const e = right.current; if (!e) return; const fit = () => { e.classList.remove('is-tight', 'is-tighter'); for (const k of ['is-tight', 'is-tighter']) if (e.scrollHeight > e.clientHeight + 1) e.classList.add(k); };
    e.scrollTo({ top: 0 }); fit(); let on = true; void document.fonts.ready.then(() => on && fit()); return () => { on = false; };
  }, [page, leaf, sheet]);
  // And so is the list of pages, once enough people have walked in and left something
  useLayoutEffect(() => {
    const e = left.current, list = e?.querySelector('.gv-index > div'); if (!e || !list) return; const fit = () => { e.classList.remove('is-tight', 'is-tighter'); for (const k of ['is-tight', 'is-tighter']) if (list.scrollWidth > list.clientWidth + 1 || list.scrollHeight > list.clientHeight + 1) e.classList.add(k); };
    fit(); let on = true; void document.fonts.ready.then(() => on && fit()); return () => { on = false; };
  }, [leaf, all]);
  const Clock = ({ of }: { of: string }) => <div className={`gv-clock${parseInt(clock) === 0 ? ' is-short' : ''}`} role="timer" aria-label={`${clock} left`}><b>{clock}</b><span>{of}</span></div>;
  let L: ReactNode = null, R: ReactNode = null;

  if (leaf === 'cover') {
    L = <div className="gv-cover"><p className="gv-court">Rumour County Courthouse<br />Office of the Presiding Judge</p><h1>{c.title}</h1><p className="gv-place">{c.place}</p><span className="gv-stamp is-big">For ruling tomorrow</span><p className="gv-small">Everything in this folder is the property of the county. So, for the next two days, are you.</p></div>;
    R = <article className="gv-sheet is-summary"><header><h2>What we know</h2><h3>Read this first. There’s no hurry.</h3></header><Text text={c.summary} /><div className="gv-turn"><p>When you turn the page, you have five minutes with the evidence. Then it’s taken away, and you have thirty seconds to ask for three things.</p><button className="gv-btn" disabled={!live} onClick={o.onTurn}>Turn the page</button></div></article>;
  } else if (leaf === 'info') {
    L = <nav className="gv-index" aria-label="What’s in the folder"><header><h1>{c.title}</h1><Clock of="until noon" /></header>
      <div>{all.map((s) => <section key={s.id} className={s.sheets.length > 3 ? 'is-long' : ''}><h2>{s.label}</h2><ul>{s.sheets.map((x) => <li key={x.id}><button disabled={!live} className={`${x.id === page ? 'is-open' : ''}${r.read?.includes(x.id) ? ' is-read' : x.kind === 'left' ? ' is-new' : ''}`} aria-current={x.id === page ? 'page' : undefined} onClick={() => o.onPage(x.id)}><b>{x.label}</b>{x.note && <span>{x.note}</span>}</button></li>)}</ul></section>)}</div>
      <Shut key={page} live={live} onClose={o.onClose} /></nav>;
    R = sheet ? <Page c={c} s={sheet} /> : <div className="gv-empty"><p>Pick a page.</p><p>There’s more here than anyone can read before noon.</p></div>;
  } else if (leaf === 'queue') {
    const q = r.asked ?? [], of = (a: Action) => (a.kind === 'interview' ? person(c, a.of)?.name : c.evidence.find((e) => e.id === a.of)?.title) ?? a.of, full = q.length >= ACTIONS, item = (a: Action) => { const id = actionId(a), on = q.includes(id); return <li key={id}><button disabled={!live || (full && !on)} aria-pressed={on} className={on ? 'is-asked' : ''} onClick={() => o.onAsk(id)}><b>{of(a)}</b><span>{a.kind === 'interview' ? person(c, a.of)?.job : `Exhibit ${letter(c, a.of)}`}</span></button></li>; };
    L = <nav className="gv-index is-queue" aria-label="What you can ask for"><header><h1>Who, and what?</h1></header><div><section><h2>Talk to</h2><ul>{c.actions.filter((a) => a.kind === 'interview').map(item)}</ul></section><section><h2>Look closer at</h2><ul>{c.actions.filter((a) => a.kind === 'evidence').map(item)}</ul></section></div></nav>;
    R = <article className="gv-sheet is-slip"><header><Clock of="to decide" /><h2>Requests for the afternoon</h2><h3>Three, and no more. The office closes at five.</h3></header>
      <ol>{Array.from({ length: ACTIONS }, (_, i) => { const a = q[i] ? c.actions.find((x) => actionId(x) === q[i]) : undefined; return <li key={i}>{a ? <button disabled={!live} onClick={() => o.onAsk(q[i])} title="Take it off the list"><b>{of(a)}</b><span>{a.kind === 'interview' ? 'Interview' : 'Closer look'}</span></button> : <i>Nothing yet</i>}</li>; })}</ol>
      <p className="gv-small">A line left empty stays empty.</p><button className="gv-btn" disabled={!live || !q.length} onClick={o.onSend}>Send it down</button></article>;
  } else if (leaf === 'extra' && o.extra) {
    const e = c.evidence.find((x) => x.id === o.extra!.of), by = person(c, o.extra.by);
    L = <div className="gv-cover is-extra"><p className="gv-court">Requested by the Presiding Judge</p><h1>{e?.title}</h1><p className="gv-place">Exhibit {letter(c, o.extra.of)}</p><span className="gv-stamp is-big">Second look</span></div>;
    R = <article className="gv-sheet is-evidence"><header><h2>What else it says</h2><h3>{by?.name}, {by?.job}</h3></header><Text text={o.extra.text} /><footer className="gv-signed">{by?.name}</footer><button className="gv-btn" disabled={!live} onClick={o.onDone}>I’ve read it</button></article>;
  } else if (leaf === 'ruling') {
    const d = o.draft, picked = d.charges ?? [], years = total(c.charges, picked), life = c.charges.some((x) => x.years === 'life' && picked.includes(x.id)), set = (verdict: Ruling['verdict']) => o.onDraft({ ...d, verdict });
    L = <div className="gv-verdict"><p className="gv-court">In the matter of</p><h1>{c.title}</h1><div className="gv-portrait" aria-hidden>{o.portrait && <img src={o.portrait} alt="" />}</div><h2>{defendant.name}</h2><h3>{defendant.age ? `${defendant.age}, ${low(defendant.job)}` : defendant.job}</h3>
      <div className="gv-choose" role="radiogroup" aria-label="Your verdict"><button role="radio" aria-checked={d.verdict === 'guilty'} disabled={!live} className={d.verdict === 'guilty' ? 'is-on' : ''} onClick={() => set('guilty')}>Guilty</button><button role="radio" aria-checked={d.verdict === 'innocent'} disabled={!live} className={d.verdict === 'innocent' ? 'is-on' : ''} onClick={() => set('innocent')}>Not guilty</button></div></div>;
    R = !d.verdict ? <div className="gv-empty"><p>Your ruling goes here.</p><p>Take as long as you need. Nobody is allowed to go home.</p></div>
      : d.verdict === 'guilty' ? <article className="gv-sheet is-charges"><header><h2>Guilty of what?</h2><h3>Sentences add up.</h3></header><ul>{c.charges.map((x) => { const on = picked.includes(x.id), other = x.group ? c.charges.filter((y) => y.group === x.group && y.id !== x.id).map((y) => y.name.toLowerCase()) : []; return <li key={x.id}><button role="checkbox" aria-checked={on} disabled={!live} className={on ? 'is-on' : ''} onClick={() => o.onDraft({ ...d, charges: tick(c, picked, x.id) })}><i /><span><b>{x.name}</b>{x.text}{other.length > 0 && <em> Either this or {other.join(' or ')}.</em>}</span><strong>{shown(x.years)}</strong></button></li>; })}</ul>
        <footer className="gv-sum"><span>To serve</span><b>{life ? 'Life' : picked.length ? shown(years) : 'Nothing yet'}</b></footer><Sign key={`${d.next}${picked}`} live={live} ready={complete(c, d)} onSign={o.onSign} /></article>
      : <article className="gv-sheet is-next"><header><h2>Then who?</h2><h3>{defendant.name} walks free today. Who should the county look at next?</h3></header><ul>{c.referrals.map((x) => { const p = person(c, x.who), on = d.next === x.who; return <li key={x.who}><button role="radio" aria-checked={on} disabled={!live} className={on ? 'is-on' : ''} onClick={() => o.onDraft({ ...d, next: x.who })}><i /><span><b>{p?.name ?? 'Nobody'}</b>{p?.job ?? 'There’s no one left to look for'}</span></button></li>; })}</ul><Sign key={`${d.next}${picked}`} live={live} ready={complete(c, d)} onSign={o.onSign} /></article>;
  }
  return <div className={`gv-folder is-${leaf}`}><div className="gv-page is-left" ref={left}>{L}</div><div className="gv-page is-right" ref={right}>{R}</div></div>;
}
/** Closing the folder early takes two presses: it doesn't open again. The question stands until another page is opened. */
function Shut({ live, onClose }: { live: boolean; onClose: () => void }) {
  const [sure, setSure] = useState(false); useEffect(() => { if (!live) setSure(false); }, [live]);   // somebody walking in takes the question away with the folder
  return <button className="gv-shut" disabled={!live} onClick={() => (sure ? onClose() : setSure(true))}>{sure ? 'It won’t open again. Close it?' : 'I’ve seen enough'}</button>;
}
/** So does signing. That question stands until something in the order changes. */
function Sign({ live, ready, onSign }: { live: boolean; ready: boolean; onSign: () => void }) {
  const [sure, setSure] = useState(false); useEffect(() => { if (!ready || !live) setSure(false); }, [ready, live]);
  return <button className="gv-btn is-sign" disabled={!live || !ready} onClick={() => (sure ? onSign() : setSure(true))}>{sure ? 'Final. Sign it?' : 'Sign the order'}</button>;
}
