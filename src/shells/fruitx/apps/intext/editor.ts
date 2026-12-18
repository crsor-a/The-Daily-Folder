// Editor registry and formatting commands for InText documents (contentEditable).
import { useWM, mainWindow } from '../../../../wm/wm';
import { useSettings } from '../../../../core/settings';
import { fontStack, familyFromCss } from './rtf';

export interface EditorRef { winId: string; el: HTMLDivElement; savedRange: Range | null }
const editors = new Map<string, EditorRef>();
export function registerEditor(r: EditorRef) { editors.set(r.winId, r); return () => { editors.delete(r.winId); }; }
export function editorFor(winId: string) { return editors.get(winId); }
/** The frontmost InText document window's editor. */
function topDoc() {
  let best: ReturnType<typeof mainWindow> = null;
  for (const w of useWM.getState().wins) if (w.type === 'intext' && !w.minimized && (!best || w.z > best.z)) best = w;
  return best;
}
export function frontEditor(): EditorRef | null {
  const w = topDoc();
  return w ? editors.get(w.id) ?? null : null;
}
export function frontDoc() { return topDoc(); }
export function isRich(winId: string) { return !!useWM.getState().wins.find((w) => w.id === winId)?.props.rich; }

/** Panels steal focus: restore the document's selection before running a command. */
export function withEditor(fn: (e: EditorRef) => void) {
  const e = frontEditor(); if (!e) return;
  const sel = window.getSelection();
  if (!e.el.contains(document.activeElement)) {
    e.el.focus({ preventScroll: true });
    if (e.savedRange && sel) { sel.removeAllRanges(); sel.addRange(e.savedRange); }
  }
  fn(e);
  saveRange(e);
}
export function saveRange(e: EditorRef) {
  const sel = window.getSelection();
  if (sel && sel.rangeCount && e.el.contains(sel.anchorNode)) e.savedRange = sel.getRangeAt(0).cloneRange();
}
export function hasSelection(): boolean {
  const e = frontEditor(); if (!e) return false;
  const r = e.savedRange; const sel = window.getSelection();
  if (sel && sel.rangeCount && e.el.contains(sel.anchorNode)) return !sel.isCollapsed;
  return !!r && !r.collapsed;
}
export function markDirty(winId: string) {
  const w = useWM.getState().wins.find((x) => x.id === winId);
  if (w && !w.dirty) useWM.getState().update(winId, { dirty: true });
}

function exec(cmd: string, value?: string) {
  document.execCommand('styleWithCSS', false, 'true');
  document.execCommand(cmd, false, value);
}
export function cmd(c: 'bold' | 'italic' | 'underline' | 'undo' | 'redo' | 'delete' | 'selectAll') {
  withEditor((e) => { exec(c); if (c !== 'selectAll') markDirty(e.winId); });
}
export function align(a: 'left' | 'center' | 'right' | 'justify') {
  withEditor((e) => { exec({ left: 'justifyLeft', center: 'justifyCenter', right: 'justifyRight', justify: 'justifyFull' }[a]); markDirty(e.winId); });
}
export function setColor(c: string) { withEditor((e) => { if (!isRich(e.winId)) return; exec('foreColor', c); markDirty(e.winId); }); }
export function setDirection(d: 'ltr' | 'rtl' | 'auto') {
  withEditor((e) => {
    const sel = window.getSelection(); let n: Node | null = sel?.anchorNode ?? null;
    while (n && n.parentNode !== e.el) n = n.parentNode;
    const block = (n as HTMLElement) ?? e.el;
    if (block instanceof HTMLElement) { if (d === 'auto') block.removeAttribute('dir'); else block.dir = d; }
    markDirty(e.winId);
  });
}

/** Wrap the selection in a span carrying the given style (used for font family and size). */
function styleSelection(e: EditorRef, apply: (span: HTMLElement) => void) {
  const marker = '__fx_mark__';
  exec('fontName', marker);
  e.el.querySelectorAll<HTMLElement>(`[style*="${marker}"], font[face="${marker}"]`).forEach((el) => {
    let span: HTMLElement = el;
    if (el.tagName === 'FONT') { span = document.createElement('span'); span.innerHTML = el.innerHTML; el.replaceWith(span); }
    span.style.fontFamily = '';
    apply(span);
    if (!span.getAttribute('style')) span.removeAttribute('style');
  });
}
export function setFontFamily(family: string) {
  withEditor((e) => { if (!isRich(e.winId)) { setPlainFont(e, family); return; } styleSelection(e, (s) => { s.style.fontFamily = fontStack(family); }); markDirty(e.winId); });
}
export function setFontSize(px: number) {
  withEditor((e) => {
    if (!isRich(e.winId)) { e.el.style.fontSize = `${px}px`; return; }
    styleSelection(e, (s) => { s.style.fontSize = `${px}px`; s.querySelectorAll<HTMLElement>('[style*="font-size"]').forEach((c) => { c.style.fontSize = ''; }); });
    markDirty(e.winId);
  });
}
function setPlainFont(e: EditorRef, family: string) { e.el.style.fontFamily = fontStack(family); }
export function currentStyle(): { family: string; size: number; bold: boolean; italic: boolean; underline: boolean; color: string } {
  const e = frontEditor();
  const sel = window.getSelection();
  let node: Node | null = sel && sel.rangeCount && e?.el.contains(sel.anchorNode) ? sel.anchorNode : e?.savedRange?.startContainer ?? e?.el ?? null;
  if (node && node.nodeType === 3) node = node.parentNode;
  const el = (node as HTMLElement) ?? document.body;
  const cs = getComputedStyle(el);
  return {
    family: familyFromCss(cs.fontFamily), size: Math.round(parseFloat(cs.fontSize) * 0.75),
    bold: parseInt(cs.fontWeight, 10) >= 600, italic: cs.fontStyle === 'italic', underline: !!el.closest?.('u') || /underline/.test(cs.textDecorationLine), color: cs.color,
  };
}
export function bigger(d: number) {
  const cur = currentStyle().size;
  setFontSize(Math.max(6, Math.round((cur + d) / 0.75)));
}
export function insertText(t: string) { withEditor((e) => { exec('insertText', t); markDirty(e.winId); }); }
export function transform(kind: 'upper' | 'lower' | 'cap') {
  withEditor((e) => {
    const s = window.getSelection()?.toString() ?? ''; if (!s) return;
    const out = kind === 'upper' ? s.toUpperCase() : kind === 'lower' ? s.toLowerCase() : s.toLowerCase().replace(/(^|[\s(“"'-])(\p{L})/gu, (_m, a, b) => a + b.toUpperCase());
    exec('insertText', out); markDirty(e.winId);
  });
}
export function pasteMatchStyle(text: string) { withEditor((e) => { exec('insertText', text); markDirty(e.winId); }); }

// ---------- substitutions while typing ----------
const REPLACEMENTS: [string, string][] = [['(c)', '©'], ['(r)', '®'], ['(tm)', '™'], ['...', '…'], ['->', '→'], ['<-', '←'], ['1/2', '½'], ['omw', 'On my way!']];
export function substitute(e: EditorRef, data: string | null) {
  const s = useSettings.getState();
  const sel = window.getSelection(); if (!sel || !sel.isCollapsed || !sel.anchorNode || sel.anchorNode.nodeType !== 3) return;
  const node = sel.anchorNode as Text; const off = sel.anchorOffset; const before = node.data.slice(0, off);
  const replaceBack = (len: number, rep: string) => {
    const r = document.createRange(); r.setStart(node, off - len); r.setEnd(node, off);
    sel.removeAllRanges(); sel.addRange(r); document.execCommand('insertText', false, rep);
  };
  if (s.smartQuotes && (data === '"' || data === "'")) {
    const prev = before.slice(-2, -1);
    const open = !prev || /[\s(\[{“‘—–-]/.test(prev);
    replaceBack(1, data === '"' ? (open ? '“' : '”') : (open ? '‘' : '’'));
    return;
  }
  if (s.smartDashes && data === '-' && before.endsWith('--')) { replaceBack(2, '—'); return; }
  if (s.textReplacement && data && /[\s.,!?]/.test(data)) {
    const word = before.slice(0, -1);
    for (const [from, to] of REPLACEMENTS) {
      if (word.endsWith(from) && (word.length === from.length || /\s/.test(word[word.length - from.length - 1] ?? ' '))) {
        replaceBack(from.length + 1, to + data); return;
      }
    }
  }
  void e;
}

// ---------- find ----------
export interface FindOpts { ignoreCase: boolean; wrap: boolean; mode: 'contains' | 'starts' | 'word' }
function textNodes(root: HTMLElement): Text[] { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const out: Text[] = []; let n; while ((n = w.nextNode())) out.push(n as Text); return out; }
function flat(root: HTMLElement) {
  const nodes = textNodes(root); let text = ''; const map: { node: Text; start: number }[] = [];
  for (const n of nodes) { map.push({ node: n, start: text.length }); text += n.data; }
  return { text, map };
}
function rangeAt(map: { node: Text; start: number }[], a: number, b: number): Range {
  const r = document.createRange();
  const loc = (pos: number, end: boolean) => { for (let i = map.length - 1; i >= 0; i--) { if (map[i].start < pos || (map[i].start === pos && !end) || i === 0) return { node: map[i].node, off: pos - map[i].start }; } return { node: map[0].node, off: 0 }; };
  const s = loc(a, false), e = loc(b, true); r.setStart(s.node, Math.min(s.off, s.node.length)); r.setEnd(e.node, Math.min(e.off, e.node.length)); return r;
}
function caretOffset(root: HTMLElement, map: { node: Text; start: number }[], useEnd: boolean): number {
  const sel = window.getSelection(); const ed = frontEditor();
  const r = sel && sel.rangeCount && root.contains(sel.anchorNode) ? sel.getRangeAt(0) : ed?.savedRange;
  if (!r) return 0;
  const n = useEnd ? r.endContainer : r.startContainer; const o = useEnd ? r.endOffset : r.startOffset;
  const m = map.find((x) => x.node === n); return m ? m.start + o : 0;
}
function matchAll(text: string, q: string, o: FindOpts): [number, number][] {
  if (!q) return [];
  const flags = o.ignoreCase ? 'gi' : 'g';
  const escq = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const src = o.mode === 'word' ? `\\b${escq}\\b` : o.mode === 'starts' ? `\\b${escq}` : escq;
  const re = new RegExp(src, flags); const out: [number, number][] = []; let m;
  while ((m = re.exec(text))) { out.push([m.index, m.index + m[0].length]); if (m[0].length === 0) re.lastIndex++; }
  return out;
}
export function find(q: string, o: FindOpts, backwards = false): boolean {
  const e = frontEditor(); if (!e || !q) return false;
  const { text, map } = flat(e.el); if (!map.length) return false;
  const all = matchAll(text, q, o); if (!all.length) return false;
  const pos = caretOffset(e.el, map, !backwards);
  let hit = backwards ? [...all].reverse().find(([a, b]) => b <= caretOffset(e.el, map, false) && a < pos) : all.find(([a]) => a >= pos);
  if (!hit && o.wrap) hit = backwards ? all[all.length - 1] : all[0];
  if (!hit) return false;
  const r = rangeAt(map, hit[0], hit[1]);
  e.el.focus({ preventScroll: true });
  const sel = window.getSelection()!; sel.removeAllRanges(); sel.addRange(r); e.savedRange = r.cloneRange();
  (r.startContainer.parentElement as HTMLElement)?.scrollIntoView({ block: 'nearest' });
  return true;
}
export function replaceSelection(q: string, rep: string, o: FindOpts): boolean {
  const e = frontEditor(); if (!e) return false;
  const sel = window.getSelection(); const r = sel && sel.rangeCount && e.el.contains(sel.anchorNode) ? sel.getRangeAt(0) : e.savedRange;
  if (!r) return false;
  const s = r.toString();
  if (!(o.ignoreCase ? s.toLowerCase() === q.toLowerCase() : s === q)) return false;
  withEditor(() => { exec('insertText', rep); });
  markDirty(e.winId);
  return true;
}
export function replaceAll(q: string, rep: string, o: FindOpts, inSelection: boolean): number {
  const e = frontEditor(); if (!e || !q) return 0;
  let count = 0;
  const { text, map } = flat(e.el);
  let all = matchAll(text, q, o);
  if (inSelection && e.savedRange) { const a = caretOffset(e.el, map, false), b = caretOffset(e.el, map, true); all = all.filter(([x, y]) => x >= a && y <= b); }
  for (const [a, b] of [...all].reverse()) {
    const r = rangeAt(map, a, b); const sel = window.getSelection()!; e.el.focus({ preventScroll: true }); sel.removeAllRanges(); sel.addRange(r);
    exec('insertText', rep); count++;
  }
  if (count) markDirty(e.winId);
  return count;
}
export function useSelectionForFind(): string { const s = window.getSelection()?.toString() ?? ''; return s; }
export function jumpToSelection() {
  const e = frontEditor(); if (!e) return;
  const r = e.savedRange ?? (window.getSelection()?.rangeCount ? window.getSelection()!.getRangeAt(0) : null);
  (r?.startContainer.parentElement as HTMLElement | undefined)?.scrollIntoView({ block: 'center' });
}
