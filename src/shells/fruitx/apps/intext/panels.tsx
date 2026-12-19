import { useEffect, useRef, useState } from 'react';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useSettings } from '../../../../core/settings';
import { registerWindowType } from '../../windows/registry';
import { FONT_FAMILIES, fontStack } from './rtf';
import { setFontFamily, setFontSize, cmd, currentStyle, setColor, find, replaceSelection, replaceAll, frontEditor, frontDoc, insertText, markDirty, type FindOpts } from './editor';
import { misspellings, suggest, ignoreWord, learnWord, underline, loadDictionary } from './spelling';
import { playAlert } from '../../../../core/sound';

// ---------- Fonts ----------
export function openFonts() { useWM.getState().open({ type: 'fonts', app: 'intext', title: 'Fonts', w: 420, h: 300, panel: true, singleton: 'fonts', minW: 320, minH: 200 }); }
const SIZES = [9, 10, 11, 12, 13, 14, 18, 24, 36, 48, 64, 72, 96, 144];
const FACES = ['Regular', 'Italic', 'Bold', 'Bold Italic'];
function FontsPanel() {
  const [, tick] = useState(0);
  useEffect(() => { const h = () => tick((x) => x + 1); document.addEventListener('selectionchange', h); return () => document.removeEventListener('selectionchange', h); }, []);
  const cur = currentStyle();
  const face = cur.bold && cur.italic ? 'Bold Italic' : cur.bold ? 'Bold' : cur.italic ? 'Italic' : 'Regular';
  const [size, setSize] = useState(String(cur.size));
  useEffect(() => setSize(String(cur.size)), [cur.size]);
  const applyFace = (f: string) => {
    const wantB = f.includes('Bold'), wantI = f.includes('Italic');
    if (wantB !== cur.bold) cmd('bold'); if (wantI !== cur.italic) cmd('italic');
  };
  return (
    <div className="win-content fonts-panel">
      <div className="fonts-cols">
        <div className="fonts-col"><div className="fonts-head">Family</div><div className="fonts-list aqua-scroll">
          {FONT_FAMILIES.map((f) => <div key={f} className={`fonts-row ${cur.family === f ? 'sel' : ''}`} style={{ fontFamily: fontStack(f) }} onClick={() => setFontFamily(f)}>{f}</div>)}
        </div></div>
        <div className="fonts-col narrow"><div className="fonts-head">Typeface</div><div className="fonts-list aqua-scroll">
          {FACES.map((f) => <div key={f} className={`fonts-row ${face === f ? 'sel' : ''}`} onClick={() => applyFace(f)}>{f}</div>)}
        </div></div>
        <div className="fonts-col narrow"><div className="fonts-head">Size</div>
          <input className="field" style={{ width: '100%', height: 20 }} value={size} onChange={(e) => setSize(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') { const n = parseFloat(size); if (n > 0 && n < 1000) setFontSize(Math.round(n / 0.75)); } }} />
          <div className="fonts-list aqua-scroll">{SIZES.map((s) => <div key={s} className={`fonts-row ${cur.size === s ? 'sel' : ''}`} onClick={() => setFontSize(Math.round(s / 0.75))}>{s}</div>)}</div>
          <input type="range" className="slider small" min={6} max={144} value={cur.size} onChange={(e) => setFontSize(Math.round(+e.target.value / 0.75))} />
        </div>
      </div>
      <div className="fonts-preview" style={{ fontFamily: fontStack(cur.family), fontWeight: cur.bold ? 'bold' : undefined, fontStyle: cur.italic ? 'italic' : undefined }}>{cur.family} {face} – {cur.size} pt</div>
    </div>
  );
}

// ---------- Colors ----------
export function openColors(target: 'text' | 'highlight') {
  const wm = useWM.getState(); const ex = wm.wins.find((w) => w.type === 'colors');
  if (ex) { wm.setProps(ex.id, { target }); wm.focus(ex.id); return; }
  wm.open({ type: 'colors', app: target === 'text' ? 'intext' : 'sysprefs', title: 'Colors', w: 236, h: 330, panel: true, resizable: false, props: { target } });
}
function hsv2rgb(h: number, s: number, v: number) {
  const f = (n: number) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5), f(3), f(1)].map((x) => Math.round(x * 255));
}
const toHex = (rgb: number[]) => '#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join('');
const CRAYONS = ['#000000', '#404040', '#808080', '#c0c0c0', '#ffffff', '#800000', '#ff0000', '#ff8000', '#ffff00', '#80ff00', '#008000', '#00ff80', '#00ffff', '#0080ff', '#0000ff', '#8000ff', '#ff00ff', '#ff0080', '#804000', '#ffcc99'];
function ColorsPanel({ win }: { win: Win }) {
  const [v, setV] = useState(1);
  const [cur, setCur] = useState('#000000');
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const x = c.getContext('2d')!; const r = c.width / 2;
    const img = x.createImageData(c.width, c.height);
    for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) {
      const dx = xx - r, dy = yy - r; const d = Math.sqrt(dx * dx + dy * dy); const i = (yy * c.width + xx) * 4;
      if (d > r) { img.data[i + 3] = 0; continue; }
      const h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; const [R, G, B] = hsv2rgb(h, d / r, v);
      img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  }, [v]);
  const apply = (hex: string) => {
    setCur(hex);
    if (win.props.target === 'highlight') useSettings.getState().patch({ highlight: 'Other', highlightOther: hex });
    else setColor(hex);
  };
  const pick = (e: React.MouseEvent) => {
    const c = ref.current!; const rect = c.getBoundingClientRect(); const sc = c.width / rect.width;
    const dx = (e.clientX - rect.left) * sc - c.width / 2, dy = (e.clientY - rect.top) * sc - c.height / 2;
    const d = Math.min(1, Math.sqrt(dx * dx + dy * dy) / (c.width / 2)); const h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    apply(toHex(hsv2rgb(h, d, v)));
  };
  return (
    <div className="win-content colors-panel">
      <div className="color-well" style={{ background: cur }} />
      <canvas ref={ref} width={180} height={180} className="color-wheel" onMouseDown={pick} />
      <input type="range" className="slider" min={0} max={100} value={Math.round(v * 100)} onChange={(e) => setV(+e.target.value / 100)} style={{ width: 180 }} />
      <div className="crayons">{CRAYONS.map((c) => <span key={c} className="crayon" style={{ background: c }} onClick={() => apply(c)} />)}</div>
      <div className="mini-text dim">{win.props.target === 'highlight' ? 'Sets the highlight color' : 'Sets the color of the selected text'}</div>
    </div>
  );
}

// ---------- Find ----------
let findText = ''; let replaceText = '';
let opts: FindOpts = { ignoreCase: true, wrap: true, mode: 'contains' };
export function setFindText(t: string) { findText = t; (window as any).__fxFindText = t; useWM.getState().wins.filter((w) => w.type === 'find').forEach((w) => useWM.getState().setProps(w.id, { v: Date.now() })); }
export function openFind() { useWM.getState().open({ type: 'find', app: 'intext', title: 'Find', w: 440, h: 230, panel: true, singleton: 'find', resizable: false }); }
export function findAgain(back: boolean) { if (!find(findText, opts, back)) playAlert(); }
function FindPanel() {
  const [f, setF] = useState(findText); const [r, setR] = useState(replaceText);
  const [o, setO] = useState(opts); const [scope, setScope] = useState<'all' | 'sel'>('all'); const [msg, setMsg] = useState('');
  useEffect(() => { findText = f; (window as any).__fxFindText = f; }, [f]);
  useEffect(() => { replaceText = r; }, [r]);
  useEffect(() => { opts = o; }, [o]);
  const next = (back = false) => { const ok = find(f, o, back); setMsg(ok ? '' : 'Not found'); if (!ok) playAlert(); };
  return (
    <div className="win-content find-panel" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') next(); }}>
      <div className="row"><span className="lbl-r" style={{ width: 60 }}>Find:</span><input className="field" autoFocus data-autofocus style={{ flex: 1 }} value={f} onChange={(e) => setF(e.target.value)} /></div>
      <div className="row" style={{ marginTop: 6 }}><span className="lbl-r" style={{ width: 60 }}>Replace with:</span><input className="field" style={{ flex: 1 }} value={r} onChange={(e) => setR(e.target.value)} /></div>
      <div className="row small-text" style={{ marginTop: 10, alignItems: 'flex-start', gap: 20 }}>
        <div className="col"><span className="dim">Replace All Scope:</span>
          <label className="radio small-text"><input type="radio" checked={scope === 'all'} onChange={() => setScope('all')} />Entire File</label>
          <label className="radio small-text"><input type="radio" checked={scope === 'sel'} onChange={() => setScope('sel')} />Selection</label></div>
        <div className="col"><span className="dim">Find Options:</span>
          <label className="check small-text"><input type="checkbox" checked={o.ignoreCase} onChange={(e) => setO({ ...o, ignoreCase: e.target.checked })} />Ignore Case</label>
          <label className="check small-text"><input type="checkbox" checked={o.wrap} onChange={(e) => setO({ ...o, wrap: e.target.checked })} />Wrap Around</label>
          <span className="popup small"><span>{{ contains: 'Contains', starts: 'Starts with', word: 'Full word' }[o.mode]}</span>
            <select value={o.mode} onChange={(e) => setO({ ...o, mode: e.target.value as any })}><option value="contains">Contains</option><option value="starts">Starts with</option><option value="word">Full word</option></select></span></div>
      </div>
      <div className="btn-row small-buttons" style={{ marginTop: 12 }}>
        <span className="mini-text dim" style={{ marginRight: 'auto' }}>{msg}</span>
        <button className="btn small" onClick={() => { const n = replaceAll(f, r, o, scope === 'sel'); setMsg(n ? `${n} replaced` : 'Not found'); if (!n) playAlert(); }}>Replace All</button>
        <button className="btn small" onClick={() => { if (!replaceSelection(f, r, o)) playAlert(); }}>Replace</button>
        <button className="btn small" onClick={() => { replaceSelection(f, r, o); next(); }}>Replace & Find</button>
        <button className="btn small" onClick={() => next(true)}>Previous</button>
        <button className="btn small default still" onClick={() => next()}>Next</button>
      </div>
    </div>
  );
}

// ---------- Spelling ----------
export function openSpelling() { useWM.getState().open({ type: 'spelling', app: 'intext', title: 'Spelling and Grammar', w: 400, h: 300, panel: true, singleton: 'spelling', resizable: false }); window.setTimeout(() => checkNow(), 50); }
export async function checkNow() {
  await loadDictionary();
  const e = frontEditor(); if (!e) return;
  const sel = window.getSelection();
  const hits = misspellings(e.el);
  if (!hits.length) { playAlert(); (window as any).__fxSpellWord = ''; refreshSpelling(); return; }
  const cur = e.savedRange; let h = hits[0];
  if (cur) { const after = hits.find((x) => cur.comparePoint(x.node, x.start) > 0); if (after) h = after; }
  const r = document.createRange(); r.setStart(h.node, h.start); r.setEnd(h.node, h.end);
  e.el.focus({ preventScroll: true }); sel?.removeAllRanges(); sel?.addRange(r); e.savedRange = r.cloneRange();
  (h.node.parentElement)?.scrollIntoView({ block: 'nearest' });
  (window as any).__fxSpellWord = h.word; refreshSpelling();
}
function refreshSpelling() { useWM.getState().wins.filter((w) => w.type === 'spelling').forEach((w) => useWM.getState().setProps(w.id, { v: Date.now() })); }
function SpellingPanel() {
  const word: string = (window as any).__fxSpellWord ?? '';
  const [rep, setRep] = useState(word);
  const [sel, setSel] = useState(0);
  useEffect(() => { setRep(word); setSel(0); }, [word]);
  const sugg = word ? suggest(word, 8) : [];
  const change = (to: string) => { const e = frontEditor(); if (!e || !word) return; insertText(to); markDirty(e.winId); underline(e.winId, e.el); void checkNow(); };
  return (
    <div className="win-content spelling-panel">
      <div className="small-text" style={{ marginBottom: 4 }}>{word ? 'Spelling:' : 'No misspellings found.'}</div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="col" style={{ flex: 1 }}>
          <input className="field" value={rep} onChange={(e) => setRep(e.target.value)} />
          <div className="sugg-list aqua-scroll">{sugg.map((s, i) => <div key={s} className={`fonts-row ${sel === i ? 'sel' : ''}`} onClick={() => { setSel(i); setRep(s); }} onDoubleClick={() => change(s)}>{s}</div>)}{word && !sugg.length && <div className="dim small-text" style={{ padding: 4 }}>No guesses found</div>}</div>
        </div>
        <div className="col" style={{ width: 110 }}>
          <button className="btn small" disabled={!word} onClick={() => change(rep)}>Change</button>
          <button className="btn small" onClick={() => void checkNow()}>Find Next</button>
          <div style={{ height: 8 }} />
          <button className="btn small" disabled={!word} onClick={() => { ignoreWord(word); const e = frontEditor(); if (e) underline(e.winId, e.el); void checkNow(); }}>Ignore</button>
          <button className="btn small" disabled={!word} onClick={() => { learnWord(word); const e = frontEditor(); if (e) underline(e.winId, e.el); void checkNow(); }}>Learn</button>
        </div>
      </div>
      <div className="row small-text" style={{ marginTop: 8 }}>Dictionary: <span className="popup small"><span>English (built-in)</span><select><option>English (built-in)</option></select></span></div>
    </div>
  );
}

// ---------- Special characters ----------
const CHARS: Record<string, string> = {
  Arrows: '←↑→↓↔↕↖↗↘↙⇐⇑⇒⇓⇔➔➜➤↩↪↺↻',
  'Stars & Bullets': '•◦‣∙★☆✦✧✩✪✫✬❖◆◇■□▪▫●○◎◉',
  Currency: '$¢£¤¥€₩₹₽₺₿ƒ',
  'Latin': 'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝßàáâãäåæçèéêëìíîïñòóôõöøùúûüýÿ',
  'Math': '±×÷≠≈≤≥∞√∑∏∫∂∆∇∈∉∩∪⊂⊃°′″‰½⅓¼¾',
  Punctuation: '“”‘’«»‹›—–…¡¿§¶†‡©®™℠',
  Symbols: '♠♣♥♦♩♪♫☀☁☂☃☎✂✈✉✎✓✔✕✖⌘⌥⇧⌃⎋⏏',
};
export function openSpecialChars() { useWM.getState().open({ type: 'special-chars', app: 'intext', title: 'Characters', w: 380, h: 280, panel: true, singleton: 'chars', minW: 300, minH: 200 }); }
function SpecialChars() {
  const [cat, setCat] = useState('Arrows'); const [sel, setSel] = useState('');
  return (
    <div className="win-content chars-panel">
      <div className="chars-cats aqua-scroll">{Object.keys(CHARS).map((c) => <div key={c} className={`fonts-row ${cat === c ? 'sel' : ''}`} onClick={() => setCat(c)}>{c}</div>)}</div>
      <div className="chars-main">
        <div className="chars-grid aqua-scroll">{[...CHARS[cat]].map((ch) => <span key={ch} className={`char-cell ${sel === ch ? 'sel' : ''}`} onClick={() => setSel(ch)} onDoubleClick={() => { setSel(ch); if (frontDoc()) insertText(ch); else playAlert(); }}>{ch}</span>)}</div>
        <div className="row" style={{ padding: 6 }}><span className="char-big">{sel}</span><span className="mini-text dim">{sel ? `U+${sel.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}` : 'Double-click a character to insert it'}</span>
          <span style={{ flex: 1 }} /><button className="btn small" disabled={!sel || !frontDoc()} onClick={() => insertText(sel)}>Insert</button></div>
      </div>
    </div>
  );
}

// ---------- Properties ----------
export function showProperties(winId: string) {
  useUI.getState().sheet(winId, { render: (close) => <Props winId={winId} close={close} /> });
}
function Props({ winId, close }: { winId: string; close: () => void }) {
  const w = useWM.getState().wins.find((x) => x.id === winId)!;
  const m = w.props.meta ?? {};
  const [author, setA] = useState(m.author ?? useSettings.getState().fullName ?? '');
  const [title, setT] = useState(m.title ?? '');
  const [comments, setC] = useState(m.comments ?? '');
  const ok = () => { useWM.getState().setProps(winId, { meta: { author, title, comments } }); useWM.getState().update(winId, { dirty: true }); close(); };
  return (
    <div style={{ width: 380 }} onKeyDown={(e) => e.stopPropagation()}>
      <div style={{ fontWeight: 'bold', marginBottom: 10 }}>Document Properties</div>
      {[['Author:', author, setA], ['Title:', title, setT]].map(([l, v, s]: any) => (
        <div key={l} className="row" style={{ marginBottom: 6 }}><span className="lbl-r" style={{ width: 80 }}>{l}</span><input className="field" style={{ flex: 1 }} value={v} onChange={(e) => s(e.target.value)} /></div>
      ))}
      <div className="row" style={{ alignItems: 'flex-start' }}><span className="lbl-r" style={{ width: 80 }}>Comments:</span><textarea className="field" rows={3} style={{ flex: 1 }} value={comments} onChange={(e) => setC(e.target.value)} /></div>
      <div className="mini-text dim" style={{ margin: '6px 0 0 88px' }}>{w.props.rich ? 'Saved inside the RTF file.' : 'Saved with the file’s information.'}</div>
      <div className="btn-row" style={{ marginTop: 12 }}><button className="btn" onClick={close}>Cancel</button><button className="btn default" onClick={ok}>OK</button></div>
    </div>
  );
}

registerWindowType('fonts', { component: FontsPanel, chrome: 'panel' });
registerWindowType('colors', { component: ColorsPanel, chrome: 'panel' });
registerWindowType('find', { component: FindPanel, chrome: 'panel' });
registerWindowType('spelling', { component: SpellingPanel, chrome: 'panel' });
registerWindowType('special-chars', { component: SpecialChars, chrome: 'panel' });
