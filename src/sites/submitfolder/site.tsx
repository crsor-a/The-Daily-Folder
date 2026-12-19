// submitfolder.org — the only real destination on the Fruit X network.
import { useEffect, useState } from 'react';
import { useFS, childrenOf, type FsNode } from '../../core/fs';
import { useHistory, computeStats, type DayRecord } from '../../core/history';
import { useSettings } from '../../core/settings';
import { useDay } from '../../core/day';
import { scoreSubmission } from '../../core/scoring';
import { dayKey, longDate, parseDayKey, msUntilMidnight, countdownText, MONTHS } from '../../core/time';
import { formatSize, plural } from '../../core/format';
import { useClipboard } from '../../core/clipboard';
import { VERSION } from '../../core/version';
import { useSahara } from './browserStore';
import { useOS, OS_LABEL, OS_FULL } from '../../core/os';

export interface PageProps { url: URL; nav: (href: string, e?: React.MouseEvent) => void; setTitle: (t: string) => void }

export function SitePage({ url, nav, setTitle }: PageProps) {
  const path = url.pathname.replace(/\/+$/, '') || '/';
  let page: React.ReactNode; let title = 'submitfolder.org';
  if (path === '/' || path === '/index.html') { page = <Home nav={nav} />; title = 'submitfolder.org — Submit your folder'; }
  else if (path === '/archive') { page = <Archive nav={nav} />; title = 'Archive — submitfolder.org'; }
  else if (path.startsWith('/day/')) { const d = path.slice(5); page = <DayPage date={d} nav={nav} />; title = `${d} — submitfolder.org`; }
  else if (path === '/how-to-play') { page = <HowTo nav={nav} />; title = 'How to Play — submitfolder.org'; }
  else if (path === '/about') { page = <About />; title = 'About — submitfolder.org'; }
  else if (path === '/search') { const q = url.searchParams.get('q') ?? ''; page = <Search q={q} nav={nav} />; title = `Search: ${q} — submitfolder.org`; }
  else { page = <NotFound path={path} nav={nav} />; title = '404 Not Found'; }
  useEffect(() => setTitle(title), [title]);
  return (
    <div className="sf-site">
      <header className="sf-header">
        <a className="sf-logo" data-href="/" onClick={(e) => nav("/", e)}><span className="sf-folder" /><span>submit<b>folder</b>.org</span></a>
        <nav className="sf-nav">
          <a data-href="/" onClick={(e) => nav('/', e)} className={path === '/' ? 'on' : ''}>Today</a>
          <a data-href="/archive" onClick={(e) => nav('/archive', e)} className={path === '/archive' || path.startsWith('/day/') ? 'on' : ''}>Archive</a>
          <a data-href="/how-to-play" onClick={(e) => nav('/how-to-play', e)} className={path === '/how-to-play' ? 'on' : ''}>How to Play</a>
          <a data-href="/about" onClick={(e) => nav('/about', e)} className={path === '/about' ? 'on' : ''}>About</a>
        </nav>
      </header>
      <main className="sf-main">{page}</main>
      <footer className="sf-footer">submitfolder.org · The Daily Folder · {VERSION.stage} · Your results are stored only on this computer.</footer>
    </div>
  );
}

function filesIn(nodes: Record<string, FsNode>, id: string): FsNode[] {
  const out: FsNode[] = [];
  const rec = (p: string) => { for (const c of childrenOf(nodes, p)) { if (c.kind === 'folder') rec(c.id); else out.push(c); } };
  rec(id); return out;
}
function shareText(r: DayRecord) {
  const d = parseDayKey(r.date);
  const lines = [`The Daily Folder · ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()} · ${r.os}`, r.grid];
  if (r.results.length) lines.push(r.results.map((x) => `${x.label} ${x.score}/${x.max}`).join(' · '));
  else lines.push(`${plural(r.files.length, 'file')} submitted`);
  lines.push('submitfolder.org');
  return lines.join('\n');
}

function Countdown() {
  const [ms, setMs] = useState(msUntilMidnight());
  useEffect(() => { const t = window.setInterval(() => setMs(msUntilMidnight()), 1000); return () => window.clearInterval(t); }, []);
  return <span className="sf-countdown">{countdownText(ms)}</span>;
}

function Home({ nav }: { nav: PageProps['nav'] }) {
  const nodes = useFS((s) => s.nodes);
  const days = useHistory((s) => s.days);
  const username = useSettings((s) => s.username);
  const today = dayKey();
  const done = days.find((d) => d.date === today);
  const tasks = filesIn(nodes, 'tasks'); const finished = filesIn(nodes, 'finished');
  const [stage, setStage] = useState<'idle' | 'confirm' | 'scoring'>('idle');
  const [copied, setCopied] = useState(false);
  const stats = computeStats(days);
  const submit = () => {
    setStage('scoring');
    window.setTimeout(() => {
      const rec = scoreSubmission(useFS.getState().nodes, today, useOS.getState().running === 'glasspanes' ? 'GlassPanes' : 'Fruit X');
      useHistory.getState().record(rec);
      // the folders empty themselves after submitting
      useFS.getState().removeChildren('tasks'); useFS.getState().removeChildren('finished');
      setStage('idle');
    }, 1400);
  };
  const copy = (r: DayRecord) => {
    const t = shareText(r);
    useClipboard.getState().setText(t);
    navigator.clipboard?.writeText(t).catch(() => {});
    setCopied(true); window.setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="sf-home">
      <div className="sf-hero">
        <div>
          <div className="sf-date">{longDate(new Date())}</div>
          <h1>{done ? `Nice work, ${username}.` : `Hi, ${username}. Today’s folder is waiting.`}</h1>
          <p className="sf-sub">{done ? 'Your folder for today is in. New files arrive at midnight.' : 'Work through the files in Tasks, put your answers in Finished, then submit your folder here.'}</p>
        </div>
        <div className="sf-streak"><div className="sf-streak-n">{stats.current}</div><div>day streak</div></div>
      </div>

      {!done && (
        <section className="sf-card">
          <h2>Your folder</h2>
          <div className="sf-cols">
            <FolderList title="Tasks" files={tasks} nodes={nodes} />
            <FolderList title="Finished" files={finished} nodes={nodes} />
          </div>
          {stage === 'idle' && <button className="sf-btn" onClick={() => setStage('confirm')}>Submit Folder</button>}
          {stage === 'confirm' && (
            <div className="sf-confirm">
              <p><b>Ready to submit?</b> submitfolder.org will read Tasks and Finished, score them, save today to your history, and then empty both folders. You can only submit once a day.</p>
              <button className="sf-btn" onClick={submit}>Submit</button> <button className="sf-btn ghost" onClick={() => setStage('idle')}>Not yet</button>
            </div>
          )}
          {stage === 'scoring' && <div className="sf-scoring"><span className="sf-spinner" />Reading your folder…</div>}
        </section>
      )}

      {done && (
        <section className="sf-card sf-results">
          <h2>Today’s results</h2>
          <div className="sf-grid">{done.grid}</div>
          {done.results.length ? (
            <table className="sf-table"><tbody>{done.results.map((r) => <tr key={r.mode}><td>{r.label}</td><td>{r.score} / {r.max}</td></tr>)}</tbody></table>
          ) : (
            <p className="sf-note">No scored puzzles today. The Daily Folder is in {VERSION.stage.toLowerCase()}: puzzle modes arrive in a future update. Your submission still counts toward your streak.</p>
          )}
          <p>{plural(done.files.length, 'file')} submitted at {new Date(done.submittedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.</p>
          <div className="sf-share">
            <pre>{shareText(done)}</pre>
            <button className="sf-btn" onClick={() => copy(done)}>{copied ? 'Copied!' : 'Copy Results'}</button>
          </div>
          <p className="sf-next">Next folder in <Countdown /></p>
        </section>
      )}

      <section className="sf-card sf-small">
        <h2>Your stats</h2>
        <div className="sf-stats">
          <div><b>{stats.played}</b><span>played</span></div>
          <div><b>{stats.current}</b><span>current streak</span></div>
          <div><b>{stats.longest}</b><span>longest streak</span></div>
        </div>
        <p><a data-href="/archive" onClick={(e) => nav('/archive', e)}>See all your days →</a></p>
      </section>
    </div>
  );
}

function FolderList({ title, files, nodes }: { title: string; files: FsNode[]; nodes: Record<string, FsNode> }) {
  void nodes;
  return (
    <div className="sf-folder-list">
      <h3>{title} <span>({plural(files.length, 'file')})</span></h3>
      {files.length ? <ul>{files.map((f) => <li key={f.id}>{f.name} <span>{formatSize(new Blob([f.content ?? '']).size)}</span></li>)}</ul> : <p className="sf-empty">Empty</p>}
    </div>
  );
}

function Archive({ nav }: { nav: PageProps['nav'] }) {
  const days = useHistory((s) => s.days);
  return (
    <div>
      <h1>Archive</h1>
      <p className="sf-sub">Every day you’ve submitted from this computer.</p>
      {!days.length && <p className="sf-empty">Nothing here yet. Submit today’s folder to start your archive.</p>}
      <table className="sf-table wide"><tbody>
        {[...days].reverse().map((d) => (
          <tr key={d.date}><td><a data-href={`/day/${d.date}`} onClick={(e) => nav(`/day/${d.date}`, e)}>{longDate(parseDayKey(d.date))}</a></td><td>{d.os}</td><td>{d.score ?? '—'}</td><td className="sf-grid-cell">{d.grid}</td></tr>
        ))}
      </tbody></table>
    </div>
  );
}
function DayPage({ date, nav }: { date: string; nav: PageProps['nav'] }) {
  const d = useHistory((s) => s.days.find((x) => x.date === date));
  if (!d) return <div><h1>{date}</h1><p className="sf-empty">You didn’t submit a folder on this day.</p><p><a data-href="/archive" onClick={(e) => nav('/archive', e)}>← Archive</a></p></div>;
  return (
    <div>
      <p><a data-href="/archive" onClick={(e) => nav('/archive', e)}>← Archive</a></p>
      <h1>{longDate(parseDayKey(d.date))}</h1>
      <div className="sf-grid big">{d.grid}</div>
      <p>{d.os} · {plural(d.files.length, 'file')} · score {d.score ?? '—'}</p>
      {d.results.length > 0 && <table className="sf-table"><tbody>{d.results.map((r) => <tr key={r.mode}><td>{r.label}</td><td>{r.score} / {r.max}</td></tr>)}</tbody></table>}
      <h3>Files</h3>
      <ul className="sf-files">{d.files.map((f) => <li key={f.path}>{f.path} <span>{formatSize(f.size)}</span></li>)}</ul>
      <pre className="sf-share-text">{shareText(d)}</pre>
    </div>
  );
}
function HowTo({ nav }: { nav: PageProps['nav'] }) {
  return (
    <div className="sf-prose">
      <h1>How to Play</h1>
      <ol>
        <li>Every day at midnight, new files land in <b>Fruit HD ▸ Tasks</b>. A notification says <i>“This day’s files are here.”</i></li>
        <li>Open them, solve them, and put what you make in <b>Fruit HD ▸ Finished</b>. Your answer is your folder: rename files, move them, edit them.</li>
        <li>Come back here and press <b>Submit Folder</b>. We read the folders, score them, and save the day to your history.</li>
        <li>The folders empty themselves. Your stats live in System Configuration ▸ About System.</li>
      </ol>
      <p>Fruit X Tabby and GlassPanes RT take turns as the computer you play on. Today you’re on {OS_LABEL[useOS.getState().running]}.</p>
      <p><a data-href="/" onClick={(e) => nav('/', e)}>Go to today’s folder →</a></p>
    </div>
  );
}
function About() {
  const wp = useDay((s) => s.content?.wallpaper);
  return (
    <div className="sf-prose">
      <h1>About submitfolder.org</h1>
      <p>submitfolder.org is the scoring desk for The Daily Folder, a daily puzzle game that happens inside a parody computer. It’s the only site {OS_FULL[useOS.getState().running]} can reach.</p>
      <p>Everything — your files, your streak, your history — is stored in this browser. Nothing is sent anywhere.</p>
      <p className="sf-note">Version {VERSION.label}. Wallpaper credits are listed in About My Fruit ▸ More Info ▸ Credits.{wp ? ` Today’s wallpaper: ${wp.name}.` : ''}</p>
    </div>
  );
}
const STATIC_PAGES = [
  { path: '/', title: 'Today', text: 'Submit your folder. Tasks Finished streak stats today results' },
  { path: '/how-to-play', title: 'How to Play', text: 'files tasks finished submit folder notification midnight rename move edit score history GlassPanes Fruit X' },
  { path: '/about', title: 'About submitfolder.org', text: 'about scoring desk daily puzzle game parody computer browser stored' },
  { path: '/archive', title: 'Archive', text: 'archive every day submitted history' },
];
function Search({ q, nav }: { q: string; nav: PageProps['nav'] }) {
  const days = useHistory((s) => s.days);
  const s = q.toLowerCase().trim();
  const hits = [
    ...STATIC_PAGES.filter((p) => s && (p.title.toLowerCase().includes(s) || p.text.toLowerCase().includes(s))).map((p) => ({ path: p.path, title: p.title, snippet: p.text.slice(0, 90) })),
    ...days.filter((d) => s && (d.date.includes(s) || longDate(parseDayKey(d.date)).toLowerCase().includes(s) || d.files.some((f) => f.name.toLowerCase().includes(s)) || d.os.toLowerCase().includes(s)))
      .map((d) => ({ path: `/day/${d.date}`, title: longDate(parseDayKey(d.date)), snippet: `${d.os} · ${d.files.map((f) => f.name).join(', ').slice(0, 80)}` })),
  ];
  return (
    <div>
      <h1>Search results for “{q}”</h1>
      {!hits.length && <p className="sf-empty">No pages on submitfolder.org match your search.</p>}
      <ul className="sf-search">{hits.map((h) => <li key={h.path}><a data-href={h.path} onClick={(e) => nav(h.path, e)}>{h.title}</a><div>submitfolder.org{h.path}</div><p>{h.snippet}</p></li>)}</ul>
    </div>
  );
}
function NotFound({ path, nav }: { path: string; nav: PageProps['nav'] }) {
  return <div><h1>Not Found</h1><p>The page <code>{path}</code> doesn’t exist on submitfolder.org.</p><p><a data-href="/" onClick={(e) => nav('/', e)}>Go home</a></p></div>;
}

export function ErrorPage({ url }: { url: string }) {
  let host = url; try { host = new URL(url).hostname; } catch { /* ignore */ }
  return (
    <div className="sahara-error">
      <div className="sahara-error-icon"><svg viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="28" fill="#d9d9d9" stroke="#9a9a9a" strokeWidth="2" /><path d="M20 22 L44 46 M44 22 L20 46" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></svg></div>
      <h1>Sahara can’t open the page.</h1>
      <p>Sahara can’t open the page “{url}” because Sahara can’t find the server “{host}”.</p>
      <p className="dim">{useOS.getState().running === 'glasspanes' ? 'GlassPanes' : 'Fruit X'} is only connected to submitfolder.org.</p>
    </div>
  );
}
export { useSahara };
