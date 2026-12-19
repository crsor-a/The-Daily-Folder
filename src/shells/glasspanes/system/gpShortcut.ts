// "Ctrl+Shift+S", "F5", "Alt+Enter", "Del" style shortcuts for GlassPanes menus.
import { IS_MAC } from '../../../menus/shortcuts';
export interface GpCombo { ctrl: boolean; shift: boolean; alt: boolean; key: string }
const NAMES: Record<string, string> = { del: 'delete', esc: 'escape', enter: 'enter', space: ' ', tab: 'tab', backspace: 'backspace', up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', '←': 'arrowleft', '→': 'arrowright', '↑': 'arrowup', ins: 'insert', home: 'home', end: 'end', plus: '=' };
export function parseGp(s: string): GpCombo {
  const parts = s.split('+'); const c: GpCombo = { ctrl: false, shift: false, alt: false, key: '' };
  // "Ctrl++" style isn't used; a trailing empty part means the key was "+"
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].trim().toLowerCase();
    if (i < parts.length - 1 && p === 'ctrl') c.ctrl = true;
    else if (i < parts.length - 1 && p === 'shift') c.shift = true;
    else if (i < parts.length - 1 && p === 'alt') c.alt = true;
    else c.key = NAMES[p] ?? p;
  }
  return c;
}
function keyOf(e: KeyboardEvent): string {
  if (/^Key[A-Z]$/.test(e.code)) return e.code.slice(3).toLowerCase();
  if (/^Digit\d$/.test(e.code)) return e.code.slice(5);
  if (/^F\d+$/.test(e.key)) return e.key.toLowerCase();
  const k = (e.key || '').toLowerCase();
  return k === 'del' ? 'delete' : k;
}
export function gpMatches(e: KeyboardEvent, s: string): boolean {
  const c = parseGp(s);
  const ctrl = e.ctrlKey || (IS_MAC && e.metaKey);
  if (ctrl !== c.ctrl || e.altKey !== c.alt || e.shiftKey !== c.shift) return false;
  return keyOf(e) === c.key;
}
export function isGpShortcut(s?: string) { return !!s && !/[⌘⌥⇧⌃]/.test(s); }
