import { useEffect, useRef, useState } from 'react';
import { useFS, canModifyFolder, type FsNode } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { useRecents } from '../../../../core/recents';
import { useClipboard } from '../../../../core/clipboard';
import { registerGpWindow } from '../../windows/gpRegistry';
import { registerGpProgram, gpAsk, gpInfo } from '../../system/gpActions';
import { gpOpen, gpClose } from '../../windows/gpWindows';
import { useGP } from '../../gpSettings';
import { useGpUI } from '../../gpUI';
import { gpName } from '../../gpNames';
import { gpSound } from '../../gpSound';
import { fileDialog } from '../../dialogs/fileDialog';
import type { MenuDef } from '../../../../menus/types';

// ---------- helpers ----------
const editors: Record<string, HTMLTextAreaElement | null> = {};
const lastFind: { text: string; down: boolean; matchCase: boolean } = { text: '', down: true, matchCase: false };
export const ENCODINGS: [string, string][] = [['ANSI', 'ansi'], ['Unicode', 'unicode'], ['Unicode big endian', 'unicodebe'], ['UTF-8', 'utf8']];
const encLabel = (k: string) => ENCODINGS.find((e) => e[1] === k)?.[0] ?? 'ANSI';
const encKey = (l: string) => ENCODINGS.find((e) => e[0] === l)?.[1] ?? 'ansi';

export function timeDate(d = new Date()) {
  let h = d.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${ap} ${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}
/** ANSI holds Latin-1 only: anything else becomes "?" when saved that way. */
export function toAnsi(s: string) { return s.replace(/[^\u0000-\u00ff]/g, '?'); }

const docName = (w: Win) => { const n = w.docId ? useFS.getState().nodes[w.docId] : undefined; return n ? gpName(n) : w.props.tempName ?? 'Untitled'; };
const setTitle = (w: Win) => useWM.getState().update(w.id, { title: `${docName(w)} - Scratchpad` });
const ed = (id: string) => editors[id] ?? null;

export function openScratchpad(node?: FsNode) {
  if (node) {
    const ex = useWM.getState().wins.find((w) => w.type === 'gp-scratchpad' && w.docId === node.id);
    if (ex) { useWM.getState().focus(ex.id); return ex.id; }
  }
  const g = useGP.getState();
  let text = node?.content ?? '';
  let dirty = false;
  if (node && text.startsWith('.LOG')) { text = `${text.replace(/\s+$/, '')}\r\n${timeDate()}\r\n`; dirty = true; } // the era's .LOG trick
  const id = gpOpen({
    type: 'gp-scratchpad', app: 'scratchpad', title: `${node ? gpName(node) : 'Untitled'} - Scratchpad`, w: 560, h: 400, minW: 220, minH: 140,
    docId: node?.id, props: { text, saved: dirty ? null : text, wrap: g.spWrap, status: g.spStatus, encoding: g.spEncoding, caret: dirty ? text.length : 0 }, remember: 'gp-scratchpad',
  });
  if (dirty) useWM.getState().update(id, { dirty: true });
  if (node) useRecents.getState().addDoc(node.id);
  return id;
}

/** An unsaved document with given text (View ▸ Source in Internet Ruminator). */
export function openScratchpadText(name: string, text: string) {
  const g = useGP.getState();
  return gpOpen({ type: 'gp-scratchpad', app: 'scratchpad', title: `${name} - Scratchpad`, w: 620, h: 440, minW: 220, minH: 140,
    props: { text, saved: text, wrap: g.spWrap, status: g.spStatus, encoding: g.spEncoding, caret: 0, tempName: name }, remember: 'gp-scratchpad' });
}

/** Writes the window's text to its file. Resolves false if the save didn't happen. */
async function save(w: Win, as = false): Promise<boolean> {
  const nodes = useFS.getState().nodes;
  const n = w.docId ? nodes[w.docId] : undefined;
  if (!n || as || !nodes[n.parent ?? '']) return saveAs(w);
  if (n.locked || !canModifyFolder(nodes, n.parent!)) { await gpInfo('Scratchpad', `Cannot create the ${gpName(n, true)} file.\n\nMake sure that the path and file name are correct.\n\nAccess is denied.`, 'error'); return saveAs(w); }
  const live = useWM.getState().wins.find((x) => x.id === w.id) ?? w;
  const text = live.props.encoding === 'ansi' ? toAnsi(live.props.text) : live.props.text;
  useFS.getState().writeFile(n.id, text);
  useWM.getState().setProps(w.id, { text, saved: text });
  useWM.getState().update(w.id, { dirty: false });
  return true;
}
function saveAs(w: Win): Promise<boolean> {
  return new Promise((resolve) => {
    const n = w.docId ? useFS.getState().nodes[w.docId] : undefined;
    let settled = false;
    fileDialog({
      mode: 'save', title: 'Save As', name: n ? gpName(n, true) : '*.txt', folder: n?.parent ?? undefined,
      types: [['Text Documents (*.txt)', 'txt'], ['All Files', '*']], encoding: encLabel(w.props.encoding),
      onDone: (_id, info) => {
        settled = true;
        const live = useWM.getState().wins.find((x) => x.id === w.id); if (!live) { resolve(false); return; }
        const enc = encKey(info.encoding);
        const text = enc === 'ansi' ? toAnsi(live.props.text) : live.props.text;
        let id = info.replace;
        if (id) useFS.getState().writeFile(id, text);
        else { const r = useFS.getState().createFile(info.folder, info.name, text); if (!r.ok) { void gpInfo('Scratchpad', r.error, 'error'); resolve(false); return; } id = r.ids?.[0]; }
        useWM.getState().update(w.id, { docId: id, dirty: false });
        useWM.getState().setProps(w.id, { text, saved: text, encoding: enc });
        if (id) useRecents.getState().addDoc(id);
        setTitle({ ...live, docId: id });
        resolve(true);
      },
    });
    // The dialog is modal; if it closes without onDone, treat it as Cancel.
    const unsub = useGpUI.subscribe((s) => { if (!s.modals.some((m) => m.title === 'Save As')) { unsub(); window.setTimeout(() => { if (!settled) resolve(false); }, 0); } });
  });
}
/** "The text in the x file has changed." Resolves true when it's fine to discard or it was saved. */
async function confirmDiscard(w: Win): Promise<boolean> {
  const live = useWM.getState().wins.find((x) => x.id === w.id) ?? w;
  if (!live.dirty) return true;
  useWM.getState().focus(w.id);
  const r = await gpAsk({ title: 'Scratchpad', kind: 'warning', message: `The text in the ${docName(live)} file has changed.\n\nDo you want to save the changes?`, buttons: ['Yes', 'No', 'Cancel'], defaultIndex: 0, cancelIndex: 2 });
  if (r === 'Cancel') return false;
  if (r === 'Yes') return save(live);
  return true;
}

function openInto(w: Win) {
  void confirmDiscard(w).then((ok) => {
    if (!ok) return;
    fileDialog({ mode: 'open', title: 'Open', folder: undefined, types: [['Text Documents (*.txt)', 'txt'], ['All Files', '*']], encoding: encLabel(w.props.encoding), onDone: (id, info) => {
      const n = useFS.getState().nodes[id]; if (!n) return;
      let text = n.content ?? ''; let dirty = false;
      if (text.startsWith('.LOG')) { text = `${text.replace(/\s+$/, '')}\r\n${timeDate()}\r\n`; dirty = true; }
      useWM.getState().update(w.id, { docId: id, dirty });
      useWM.getState().setProps(w.id, { text, saved: dirty ? null : text, encoding: encKey(info.encoding), caret: dirty ? text.length : 0, tempName: undefined });
      useRecents.getState().addDoc(id);
      setTitle({ ...w, docId: id });
    } });
  });
}
function newDoc(w: Win) {
  void confirmDiscard(w).then((ok) => {
    if (!ok) return;
    useWM.getState().update(w.id, { docId: undefined, dirty: false });
    useWM.getState().setProps(w.id, { text: '', saved: '', caret: 0, tempName: undefined });
    setTitle({ ...w, docId: undefined });
  });
}

function insertText(winId: string, s: string) {
  const t = ed(winId); if (!t) return;
  t.focus();
  if (!document.execCommand('insertText', false, s)) {
    const a = t.selectionStart, b = t.selectionEnd; t.setRangeText(s, a, b, 'end'); t.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
export function findNext(winId: string, text = lastFind.text, down = lastFind.down, matchCase = lastFind.matchCase): boolean {
  const t = ed(winId); if (!t || !text) return false;
  const hay = matchCase ? t.value : t.value.toLowerCase(); const needle = matchCase ? text : text.toLowerCase();
  const i = down ? hay.indexOf(needle, t.selectionEnd) : hay.lastIndexOf(needle, Math.max(0, t.selectionStart - 1));
  if (i < 0 || (!down && i >= t.selectionStart)) { void gpInfo('Scratchpad', `Cannot find "${text}"`, 'info'); return false; }
  t.focus(); t.setSelectionRange(i, i + text.length);
  const line = t.value.slice(0, i).split('\n').length; t.scrollTop = Math.max(0, (line - 4) * 15);
  return true;
}

// ---------- dialogs ----------
function findDialog(winId: string, replace: boolean) {
  const t = ed(winId); const seed = t && t.selectionEnd > t.selectionStart ? t.value.slice(t.selectionStart, t.selectionEnd) : lastFind.text;
  useGpUI.getState().modal({ title: replace ? 'Replace' : 'Find', width: replace ? 380 : 360, render: (close) => <FindBody winId={winId} replace={replace} seed={seed} close={close} /> });
}
function FindBody({ winId, replace, seed, close }: { winId: string; replace: boolean; seed: string; close: () => void }) {
  const [what, setWhat] = useState(seed); const [withV, setWith] = useState('');
  const [mc, setMc] = useState(lastFind.matchCase); const [down, setDown] = useState(lastFind.down);
  const remember = () => { lastFind.text = what; lastFind.matchCase = mc; lastFind.down = down; };
  const doReplace = () => {
    remember(); const t = ed(winId); if (!t) return;
    const selected = t.value.slice(t.selectionStart, t.selectionEnd);
    if (selected && (mc ? selected === what : selected.toLowerCase() === what.toLowerCase())) insertText(winId, withV);
    findNext(winId, what, true, mc);
  };
  const replaceAll = () => {
    remember(); const t = ed(winId); if (!t || !what) return;
    const re = new RegExp(what.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), mc ? 'g' : 'gi');
    t.focus(); t.select(); insertText(winId, t.value.replace(re, withV));
  };
  return (
    <div className="gp-find" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); remember(); findNext(winId, what, down, mc); } }}>
      <div className="gp-find-fields">
        <label>Fi<u>n</u>d what:</label><input className="gp-field" autoFocus value={what} onChange={(e) => setWhat(e.target.value)} onFocus={(e) => e.target.select()} />
        {replace && <><label>Re<u>p</u>lace with:</label><input className="gp-field" value={withV} onChange={(e) => setWith(e.target.value)} /></>}
      </div>
      <div className="gp-find-btns">
        <button className="gp-btn default" disabled={!what} onClick={() => { remember(); findNext(winId, what, replace ? true : down, mc); }}><u>F</u>ind Next</button>
        {replace && <button className="gp-btn" disabled={!what} onClick={doReplace}><u>R</u>eplace</button>}
        {replace && <button className="gp-btn" disabled={!what} onClick={replaceAll}>Replace <u>A</u>ll</button>}
        <button className="gp-btn" onClick={() => { remember(); close(); }}>Cancel</button>
      </div>
      <div className="gp-find-opts">
        <label><input type="checkbox" checked={mc} onChange={(e) => setMc(e.target.checked)} /> Match <u>c</u>ase</label>
        {!replace && <fieldset className="gp-group"><legend>Direction</legend><label><input type="radio" checked={!down} onChange={() => setDown(false)} /> <u>U</u>p</label> <label><input type="radio" checked={down} onChange={() => setDown(true)} /> <u>D</u>own</label></fieldset>}
      </div>
    </div>
  );
}
function goToDialog(winId: string) {
  const t = ed(winId); const cur = t ? t.value.slice(0, t.selectionStart).split('\n').length : 1;
  useGpUI.getState().modal({ title: 'Goto line', width: 260, render: (close) => <GoToBody winId={winId} cur={cur} close={close} /> });
}
function GoToBody({ winId, cur, close }: { winId: string; cur: number; close: () => void }) {
  const [v, setV] = useState(String(cur));
  const go = () => {
    const t = ed(winId); if (!t) { close(); return; }
    const lines = t.value.split('\n'); const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > lines.length) { void gpInfo('Scratchpad - Goto Line', 'The line number is beyond the total number of lines', 'info'); return; }
    const pos = lines.slice(0, n - 1).reduce((a, l) => a + l.length + 1, 0);
    close(); window.setTimeout(() => { t.focus(); t.setSelectionRange(pos, pos); t.scrollTop = Math.max(0, (n - 4) * 15); }, 0);
  };
  return (
    <div onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') go(); }}>
      <label><u>L</u>ine number:</label>
      <input className="gp-field" style={{ width: '100%', marginTop: 4 }} autoFocus value={v} onFocus={(e) => e.target.select()} onChange={(e) => setV(e.target.value.replace(/\D/g, ''))} />
      <div className="gp-btnrow"><button className="gp-btn default" onClick={go}>OK</button><button className="gp-btn" onClick={close}>Cancel</button></div>
    </div>
  );
}
export const FONTS = ['Lucida Console', 'Courier New', 'Tahoma', 'Verdana', 'Arial', 'Times New Roman', 'Trebuchet MS', 'Georgia'];
export const fontStack = (f: string) => `"${f}", ${/Console|Courier/.test(f) ? '"DejaVu Sans Mono", monospace' : /Times|Georgia/.test(f) ? '"DejaVu Serif", serif' : '"DejaVu Sans", sans-serif'}`;
export function fontDialog(onDone?: () => void) {
  useGpUI.getState().modal({ title: 'Font', width: 430, render: (close) => <FontBody close={() => { close(); onDone?.(); }} /> });
}
function FontBody({ close }: { close: () => void }) {
  const g = useGP();
  const [font, setFont] = useState(g.spFont); const [size, setSize] = useState(g.spSize);
  const style0 = g.spBold && g.spItalic ? 'Bold Italic' : g.spBold ? 'Bold' : g.spItalic ? 'Italic' : 'Regular';
  const [style, setStyle] = useState(style0);
  const list = (items: (string | number)[], v: string | number, set: (x: any) => void, w: number) => (
    <div className="gp-list gp-scroll" style={{ width: w, height: 110 }}>{items.map((i) => <div key={i} className={`gp-list-row ${i === v ? 'sel' : ''}`} onClick={() => set(i)}>{i}</div>)}</div>
  );
  return (
    <div onKeyDown={(e) => e.stopPropagation()}>
      <div style={{ display: 'flex', gap: 10 }}>
        <div><label><u>F</u>ont:</label><input className="gp-field" style={{ width: 160, display: 'block' }} value={font} readOnly />{list(FONTS, font, setFont, 160)}</div>
        <div><label>Font st<u>y</u>le:</label><input className="gp-field" style={{ width: 110, display: 'block' }} value={style} readOnly />{list(['Regular', 'Italic', 'Bold', 'Bold Italic'], style, setStyle, 110)}</div>
        <div><label><u>S</u>ize:</label><input className="gp-field" style={{ width: 60, display: 'block' }} value={size} readOnly />{list([8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72], size, setSize, 60)}</div>
      </div>
      <fieldset className="gp-group" style={{ marginTop: 10 }}><legend>Sample</legend>
        <div style={{ height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', fontFamily: fontStack(font), fontSize: Math.min(size, 28) * 1.333, fontWeight: style.includes('Bold') ? 'bold' : 'normal', fontStyle: style.includes('Italic') ? 'italic' : 'normal' }}>AaBbYyZz</div>
      </fieldset>
      <div className="gp-btnrow">
        <button className="gp-btn default" onClick={() => { g.patch({ spFont: font, spSize: size, spBold: style.includes('Bold'), spItalic: style.includes('Italic') }); close(); }}>OK</button>
        <button className="gp-btn" onClick={close}>Cancel</button>
      </div>
    </div>
  );
}
export function aboutScratchpad() { import('../help/gpHelp').then((m) => m.openAboutGP('Scratchpad')); }

// ---------- window ----------
export function ScratchpadWindow({ win }: { win: Win }) {
  const g = useGP();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [pos, setPos] = useState({ ln: 1, col: 1 });
  useEffect(() => { editors[win.id] = ref.current; return () => { delete editors[win.id]; }; }, [win.id]);
  useEffect(() => { const t = ref.current; if (!t) return; const c = win.props.caret ?? 0; t.setSelectionRange(c, c); t.focus(); if (c) t.scrollTop = t.scrollHeight; }, [win.docId]);
  const update = () => { const t = ref.current; if (!t) return; const before = t.value.slice(0, t.selectionStart); const lines = before.split('\n'); setPos({ ln: lines.length, col: lines[lines.length - 1].length + 1 }); };
  return (
    <div className="gp-scratchpad">
      <textarea ref={ref} className="gp-sp-text gp-scroll" spellCheck={false} wrap={win.props.wrap ? 'soft' : 'off'} data-autofocus
        style={{ fontFamily: fontStack(g.spFont), fontSize: g.spSize * 1.333, fontWeight: g.spBold ? 'bold' : 'normal', fontStyle: g.spItalic ? 'italic' : 'normal', whiteSpace: win.props.wrap ? 'pre-wrap' : 'pre', overflowWrap: win.props.wrap ? 'break-word' : 'normal' }}
        value={win.props.text}
        onChange={(e) => { useWM.getState().setProps(win.id, { text: e.target.value }); const dirty = e.target.value !== win.props.saved; if (dirty !== !!win.dirty) useWM.getState().update(win.id, { dirty }); update(); }}
        onKeyUp={update} onClick={update} onSelect={update}
        onKeyDown={(e) => { if (e.key === 'Tab') { e.preventDefault(); insertText(win.id, '\t'); } }}
        onContextMenu={(e) => { e.stopPropagation(); }}
      />
      {win.props.status && !win.props.wrap && <div className="gp-statusbar"><div /><div style={{ width: 150 }}>Ln {pos.ln}, Col {pos.col}</div><div className="gp-grip" /></div>}
    </div>
  );
}

function menus(win: Win): MenuDef[] {
  const t = () => ed(win.id);
  const hasSel = () => { const x = t(); return !!x && x.selectionEnd > x.selectionStart; };
  const exec = (cmd: string) => () => { const x = t(); if (!x) return; x.focus(); document.execCommand(cmd); };
  return [
    { id: 'file', title: '&File', items: () => [
      { label: '&New', shortcut: 'Ctrl+N', action: () => newDoc(win) },
      { label: '&Open...', shortcut: 'Ctrl+O', action: () => openInto(win) },
      { label: '&Save', shortcut: 'Ctrl+S', action: () => void save(win) },
      { label: 'Save &As...', action: () => void save(win, true) },
      { separator: true },
      { label: 'E&xit', action: () => void gpClose(win.id) },
    ] },
    { id: 'edit', title: '&Edit', items: () => [
      { label: '&Undo', shortcut: 'Ctrl+Z', action: exec('undo') },
      { separator: true },
      { label: 'Cu&t', shortcut: 'Ctrl+X', action: exec('cut'), enabled: hasSel },
      { label: '&Copy', shortcut: 'Ctrl+C', action: exec('copy'), enabled: hasSel },
      { label: '&Paste', shortcut: 'Ctrl+V', action: () => {
        const c = useClipboard.getState().clip;
        const fallback = () => { if (c?.type === 'text') insertText(win.id, c.text); };
        if (navigator.clipboard?.readText) navigator.clipboard.readText().then((s) => (s ? insertText(win.id, s) : fallback()), fallback); else fallback();
      }, enabled: () => true },
      { label: 'De&lete', shortcut: 'Del', action: () => { if (hasSel()) insertText(win.id, ''); else { const x = t(); if (x) { x.focus(); x.setSelectionRange(x.selectionStart, x.selectionStart + 1); insertText(win.id, ''); } } } },
      { separator: true },
      { label: '&Find...', shortcut: 'Ctrl+F', action: () => findDialog(win.id, false), enabled: () => (win.props.text ?? '').length > 0 },
      { label: 'Find &Next', shortcut: 'F3', action: () => { if (lastFind.text) findNext(win.id); else findDialog(win.id, false); }, enabled: () => !!lastFind.text && (win.props.text ?? '').length > 0 },
      { label: '&Replace...', shortcut: 'Ctrl+H', action: () => findDialog(win.id, true) },
      { label: '&Go To...', shortcut: 'Ctrl+G', action: () => goToDialog(win.id), enabled: () => !win.props.wrap },
      { separator: true },
      { label: 'Select &All', shortcut: 'Ctrl+A', action: () => { const x = t(); if (x) { x.focus(); x.select(); } } },
      { label: 'Time/&Date', shortcut: 'F5', action: () => insertText(win.id, timeDate()) },
    ] },
    { id: 'format', title: 'F&ormat', items: () => [
      { label: '&Word Wrap', checked: () => !!win.props.wrap, action: () => useWM.getState().setProps(win.id, { wrap: !win.props.wrap }) },
      { label: '&Font...', action: () => fontDialog() },
    ] },
    { id: 'view', title: '&View', items: () => [
      { label: '&Status Bar', checked: () => !!win.props.status && !win.props.wrap, enabled: () => !win.props.wrap, action: () => useWM.getState().setProps(win.id, { status: !win.props.status }) },
    ] },
    { id: 'help', title: '&Help', items: () => [
      { label: '&Help Topics', action: () => import('../help/gpHelp').then((m) => m.openGpHelp('scratchpad')) },
      { separator: true },
      { label: '&About Scratchpad', action: aboutScratchpad },
    ] },
  ];
}

registerGpWindow('gp-scratchpad', { component: ScratchpadWindow, chrome: 'main', icon: () => 'scratchpad', menus, onClose: (w) => confirmDiscard(w) });
registerGpProgram({ id: 'scratchpad', name: 'Scratchpad', icon: 'scratchpad', launch: () => openScratchpad(), open: (n) => openScratchpad(n) });
export { gpSound };
