import { useEffect, useLayoutEffect, useRef } from 'react';
import { useWM, type Win } from '../../../../wm/wm';
import { useSettings } from '../../../../core/settings';
import { useUI } from '../../../../ui/ui';
import { registerEditor, saveRange, markDirty, substitute, align, editorFor, currentStyle } from './editor';
import { loadDictionary, underline, clearUnderline, suggest, isKnown, ignoreWord, learnWord } from './spelling';
import { fontStack } from './rtf';
import { toScreen } from '../../screen';
import type { MenuItem } from '../../../../menus/types';
import { editMenuItems, fontSubmenu, spellingSubmenu, substitutionsSubmenu, transformationsSubmenu } from './intextMenus';

export function InTextWindow({ win }: { win: Win }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useSettings();
  const rich = !!win.props.rich;
  const page = !!win.props.wrapToPage;
  const showRuler = rich && win.props.showRuler !== false;
  const spellTimer = useRef<number | null>(null);

  // load initial content once (and whenever a revert/convert bumps contentVersion)
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    if (rich) el.innerHTML = win.props.html || '<div><br></div>';
    else el.textContent = win.props.text ?? '';
    el.dataset.v = String(win.props.contentVersion ?? 0);
  }, [win.props.contentVersion]);

  useEffect(() => {
    const el = ref.current!;
    const unreg = registerEditor({ winId: win.id, el, savedRange: null });
    try { document.execCommand('defaultParagraphSeparator', false, 'div'); } catch { /* ignore */ }
    loadDictionary().then(() => underline(win.id, el));
    const onSel = () => { const e = editorFor(win.id); if (e) saveRange(e); };
    document.addEventListener('selectionchange', onSel);
    return () => { unreg(); clearUnderline(win.id); document.removeEventListener('selectionchange', onSel); };
  }, []);
  useEffect(() => { underline(win.id, ref.current); }, [s.spellWhileTyping, s.grammarWithSpelling, s.learnedWords]);

  const onInput = (e: React.FormEvent<HTMLDivElement>) => {
    markDirty(win.id);
    const ne = e.nativeEvent as InputEvent;
    if (ne.inputType === 'insertText') {
      const ed = editorFor(win.id); if (ed) substitute(ed, ne.data);
      if (useSettings.getState().autoCorrect && ne.data && /[\s.,!?]/.test(ne.data)) autoCorrect();
    }
    if (spellTimer.current) window.clearTimeout(spellTimer.current);
    spellTimer.current = window.setTimeout(() => underline(win.id, ref.current), 400);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); document.execCommand('insertText', false, '\t'); }
  };

  const onPaste = (e: React.ClipboardEvent) => {
    if (rich) return;
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  };

  const onContext = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const p = toScreen(e.clientX, e.clientY);
    const word = wordAt(e.clientX, e.clientY, ref.current!);
    const items: MenuItem[] = [];
    if (word && !isKnown(word.text)) {
      const sug = suggest(word.text);
      if (sug.length) sug.forEach((w) => items.push({ label: w, action: () => { const sel = window.getSelection()!; sel.removeAllRanges(); sel.addRange(word.range); document.execCommand('insertText', false, w); markDirty(win.id); underline(win.id, ref.current); } }));
      else items.push({ label: 'No Guesses Found', info: true });
      items.push({ separator: true },
        { label: 'Ignore Spelling', action: () => { ignoreWord(word.text); underline(win.id, ref.current); } },
        { label: 'Learn Spelling', action: () => { learnWord(word.text); underline(win.id, ref.current); } },
        { separator: true });
    }
    items.push(...editMenuItems().filter((i) => ['Cut', 'Copy', 'Paste'].includes(i.label ?? '')));
    items.push({ separator: true });
    if (rich) items.push({ label: 'Font', submenu: fontSubmenu });
    items.push({ label: 'Spelling and Grammar', submenu: spellingSubmenu }, { label: 'Substitutions', submenu: substitutionsSubmenu }, { label: 'Transformations', submenu: transformationsSubmenu });
    useUI.getState().set({ contextMenu: { x: p.x, y: p.y, items } });
  };

  const fontCss: React.CSSProperties = rich
    ? { fontFamily: fontStack(s.intextRichFont), fontSize: `${s.intextRichSize * (4 / 3)}px` }
    : { fontFamily: win.props.plainFont ? fontStack(win.props.plainFont) : fontStack(s.intextPlainFont), fontSize: `${(win.props.plainSize ?? s.intextPlainSize) * (4 / 3)}px` };
  const tab = (win.props.deftab ?? 560) / 20 * (4 / 3);
  return (
    <div className={`intext ${page ? 'page-mode' : ''}`}>
      {showRuler && <Ruler win={win} />}
      <div className={`intext-scroll aqua-scroll ${page ? 'page-bg' : ''}`}>
        <div className="intext-page">
          <div ref={ref} className={`intext-editor win-content ${rich ? 'rich' : 'plain'}`} data-autofocus data-own-edit-keys
            contentEditable={rich ? true : ('plaintext-only' as any)} suppressContentEditableWarning spellCheck={false}
            style={{ ...fontCss, tabSize: tab } as React.CSSProperties}
            onInput={onInput} onKeyDown={onKeyDown} onPaste={onPaste} onContextMenu={onContext} />
        </div>
      </div>
    </div>
  );

  function autoCorrect() {
    const sel = window.getSelection(); if (!sel || !sel.anchorNode || sel.anchorNode.nodeType !== 3) return;
    const node = sel.anchorNode as Text; const off = sel.anchorOffset; const before = node.data.slice(0, off - 1);
    const m = /([A-Za-z]+)$/.exec(before); if (!m || isKnown(m[1])) return;
    const sug = suggest(m[1], 2); if (sug.length !== 1) return;
    const r = document.createRange(); r.setStart(node, off - 1 - m[1].length); r.setEnd(node, off - 1);
    sel.removeAllRanges(); sel.addRange(r); document.execCommand('insertText', false, sug[0]);
    const after = document.createRange(); const n2 = window.getSelection()!.anchorNode!; const o2 = window.getSelection()!.anchorOffset;
    after.setStart(n2, Math.min(o2 + 1, (n2 as Text).length ?? o2)); after.collapse(true); window.getSelection()!.removeAllRanges(); window.getSelection()!.addRange(after);
  }
}

function wordAt(x: number, y: number, root: HTMLElement): { text: string; range: Range } | null {
  const d = document as any;
  let node: Node | null = null; let off = 0;
  if (d.caretRangeFromPoint) { const r = d.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; off = r.startOffset; } }
  else if (d.caretPositionFromPoint) { const p = d.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset; } }
  if (!node || node.nodeType !== 3 || !root.contains(node)) return null;
  const t = (node as Text).data;
  let a = off, b = off;
  while (a > 0 && /[A-Za-z’']/.test(t[a - 1])) a--;
  while (b < t.length && /[A-Za-z’']/.test(t[b])) b++;
  if (a === b) return null;
  const range = document.createRange(); range.setStart(node, a); range.setEnd(node, b);
  return { text: t.slice(a, b).replace(/[’']+$/, ''), range };
}

function Ruler({ win }: { win: Win }) {
  const deftab = (win.props.deftab ?? 560) as number; // twips
  const pxPerTwip = (4 / 3) / 20;
  const tabPx = deftab * pxPerTwip;
  const [, force] = [0, () => {}];
  void force;
  const st = currentStyle();
  const setTab = (px: number) => {
    const tw = Math.max(120, Math.round(px / pxPerTwip / 20) * 20);
    useWM.getState().setProps(win.id, { deftab: tw }); markDirty(win.id);
  };
  const onMarker = (e: React.PointerEvent) => {
    e.preventDefault();
    const x0 = toScreen(e.clientX, 0).x; const start = tabPx;
    const mv = (ev: PointerEvent) => setTab(start + toScreen(ev.clientX, 0).x - x0);
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const ticks = Array.from({ length: 60 });
  return (
    <div className="ruler">
      <div className="ruler-controls">
        <span className="popup small ruler-styles"><span>Styles</span>
          <select value="" onChange={(e) => { const v = e.target.value; import('./editor').then((m) => { if (v === 'b') m.cmd('bold'); if (v === 'i') m.cmd('italic'); if (v === 'u') m.cmd('underline'); }); }}>
            <option value="" disabled>Styles</option><option value="b">Bold</option><option value="i">Italic</option><option value="u">Underline</option>
          </select></span>
        <div className="seg ruler-align">
          {(['left', 'center', 'justify', 'right'] as const).map((a) => (
            <button key={a} className="tbtn small-tbtn" onMouseDown={(e) => { e.preventDefault(); align(a); }} title={`Align ${a}`}><AlignGlyph a={a} /></button>
          ))}
        </div>
        <span className="ruler-info small-text dim">{st.family} {st.size} pt</span>
      </div>
      <div className="ruler-scale" onDoubleClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setTab(toScreen(e.clientX, 0).x - toScreen(r.left, 0).x - 10); }}>
        {ticks.map((_, i) => <span key={i} className={`tick ${i % 8 === 0 ? 'major' : i % 4 === 0 ? 'mid' : ''}`} style={{ left: 10 + i * 12 }}>{i % 8 === 0 && i > 0 ? i / 8 : ''}</span>)}
        {Array.from({ length: 24 }).map((_, i) => (
          <span key={'t' + i} className={`tab-stop ${i === 0 ? 'lead' : ''}`} style={{ left: 10 + tabPx * (i + 1) - 4 }} onPointerDown={i === 0 ? onMarker : undefined} title={i === 0 ? 'Drag to change tab stops' : undefined} />
        ))}
      </div>
    </div>
  );
}
function AlignGlyph({ a }: { a: string }) {
  const lines = a === 'left' ? [[1, 12], [1, 8], [1, 11], [1, 6]] : a === 'right' ? [[1, 12], [5, 12], [2, 12], [7, 12]] : a === 'center' ? [[1, 12], [3, 10], [2, 11], [4, 9]] : [[1, 12], [1, 12], [1, 12], [1, 8]];
  return <svg width="13" height="11" viewBox="0 0 13 11">{lines.map(([x1, x2], i) => <rect key={i} x={x1} y={1 + i * 2.6} width={x2 - x1} height="1.4" fill="#333" />)}</svg>;
}
