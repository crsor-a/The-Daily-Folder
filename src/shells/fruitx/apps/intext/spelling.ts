// InText's spelling checker: a small built-in dictionary, red underlines via the CSS Custom Highlight API,
// and edit-distance suggestions.
import { useSettings } from '../../../../core/settings';

let dict: Set<string> | null = null;
let loading: Promise<Set<string>> | null = null;
const ignored = new Set<string>();

export function loadDictionary(): Promise<Set<string>> {
  if (dict) return Promise.resolve(dict);
  if (!loading) {
    loading = fetch(`${import.meta.env.BASE_URL}dict/en.txt`).then((r) => (r.ok ? r.text() : '')).then((t) => { dict = new Set(t.split('\n')); return dict; }).catch(() => (dict = new Set()));
  }
  return loading;
}
export function dictionaryReady() { return !!dict && dict.size > 0; }

export function isKnown(word: string): boolean {
  if (!dict || !dict.size) return true;
  const w = word.toLowerCase().replace(/[’']/g, "'");
  if (w.length < 2 || /\d/.test(w)) return true;
  if (ignored.has(w) || useSettings.getState().learnedWords.includes(w)) return true;
  if (dict.has(w)) return true;
  const stripped = w.replace(/'s$/, '').replace(/^'+|'+$/g, '');
  if (dict.has(stripped)) return true;
  // simple inflections
  for (const [suf, rep] of [['s', ''], ['es', ''], ['ed', ''], ['ed', 'e'], ['ing', ''], ['ing', 'e'], ['ly', ''], ['ies', 'y'], ['ied', 'y'], ['er', ''], ['est', ''], ['ness', '']] as const) {
    if (stripped.endsWith(suf) && dict.has(stripped.slice(0, -suf.length) + rep)) return true;
  }
  // ALL CAPS acronyms are left alone
  return /^[A-Z]{2,}$/.test(word);
}
export function ignoreWord(w: string) { ignored.add(w.toLowerCase()); }
export function learnWord(w: string) { const s = useSettings.getState(); s.set('learnedWords', [...new Set([...s.learnedWords, w.toLowerCase()])]); }

const ALPHA = "abcdefghijklmnopqrstuvwxyz'";
function edits1(w: string): string[] {
  const out: string[] = [];
  for (let i = 0; i <= w.length; i++) {
    const a = w.slice(0, i), b = w.slice(i);
    if (b) out.push(a + b.slice(1));
    if (b.length > 1) out.push(a + b[1] + b[0] + b.slice(2));
    for (const c of ALPHA) { if (b) out.push(a + c + b.slice(1)); out.push(a + c + b); }
  }
  return out;
}
export function suggest(word: string, max = 6): string[] {
  if (!dict) return [];
  const w = word.toLowerCase();
  const e1 = [...new Set(edits1(w))].filter((x) => dict!.has(x));
  let res = e1;
  if (res.length < max && w.length < 12) {
    const e2 = new Set<string>();
    for (const x of edits1(w).slice(0, 1600)) for (const y of edits1(x)) if (dict.has(y)) e2.add(y);
    res = [...new Set([...e1, ...[...e2].sort((a, b) => Math.abs(a.length - w.length) - Math.abs(b.length - w.length))])];
  }
  const cap = word[0] === word[0].toUpperCase();
  return res.slice(0, max).map((s) => (cap ? s[0].toUpperCase() + s.slice(1) : s));
}

const WORD_RE = /[A-Za-z][A-Za-z’']*/g;
export interface WordHit { node: Text; start: number; end: number; word: string }
export function misspellings(root: HTMLElement): WordHit[] {
  const out: WordHit[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const t = n as Text; const s = t.data; WORD_RE.lastIndex = 0; let m: RegExpExecArray | null;
    while ((m = WORD_RE.exec(s))) { const word = m[0].replace(/[’']+$/, ''); if (!isKnown(word)) out.push({ node: t, start: m.index, end: m.index + word.length, word }); }
  }
  return out;
}
/** Doubled words ("the the") and sentences starting in lower case, for "Check Grammar With Spelling". */
export function grammarIssues(root: HTMLElement): WordHit[] {
  const out: WordHit[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const t = n as Text; const s = t.data;
    const re = /\b(\w+)\s+\1\b/gi; let m: RegExpExecArray | null;
    while ((m = re.exec(s))) out.push({ node: t, start: m.index, end: m.index + m[0].length, word: m[0] });
    const re2 = /(?:^|[.!?]\s+)([a-z]\w*)/g;
    while ((m = re2.exec(s))) { const st = m.index + m[0].length - m[1].length; out.push({ node: t, start: st, end: st + m[1].length, word: m[1] }); }
  }
  return out;
}

const spellRanges = new Map<string, Range[]>();
const grammarRanges = new Map<string, Range[]>();
function apply() {
  const H = (window as any).Highlight; const reg = (CSS as any).highlights;
  if (!H || !reg) return;
  reg.set('fx-misspelled', new H(...[...spellRanges.values()].flat()));
  reg.set('fx-grammar', new H(...[...grammarRanges.values()].flat()));
}
export function underline(editorId: string, root: HTMLElement | null) {
  const s = useSettings.getState();
  if (!root || !s.spellWhileTyping) { spellRanges.delete(editorId); grammarRanges.delete(editorId); apply(); return; }
  const mk = (h: WordHit) => { const r = document.createRange(); r.setStart(h.node, h.start); r.setEnd(h.node, h.end); return r; };
  spellRanges.set(editorId, misspellings(root).map(mk));
  grammarRanges.set(editorId, s.grammarWithSpelling ? grammarIssues(root).map(mk) : []);
  apply();
}
export function clearUnderline(editorId: string) { spellRanges.delete(editorId); grammarRanges.delete(editorId); apply(); }
