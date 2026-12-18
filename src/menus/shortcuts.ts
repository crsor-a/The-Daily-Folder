import type { MenuItem, MenuDef } from './types';

export const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export interface Combo { meta: boolean; shift: boolean; alt: boolean; ctrl: boolean; key: string }

const GLYPH_KEYS: Record<string, string> = {
  '⌫': 'Backspace', '⌦': 'Delete', '⎋': 'Escape', '↩': 'Enter', '⇥': 'Tab', '↑': 'ArrowUp', '↓': 'ArrowDown',
  '←': 'ArrowLeft', '→': 'ArrowRight', '−': '-', '␣': ' ',
};

export function parseShortcut(s: string): Combo {
  const c: Combo = { meta: false, shift: false, alt: false, ctrl: false, key: '' };
  let rest = s;
  for (;;) {
    const ch = rest[0];
    if (ch === '⌘') c.meta = true; else if (ch === '⇧') c.shift = true; else if (ch === '⌥') c.alt = true; else if (ch === '⌃') c.ctrl = true; else break;
    rest = rest.slice(1);
  }
  if (rest === 'Space') rest = ' ';
  c.key = (GLYPH_KEYS[rest] ?? rest).toLowerCase();
  if (c.key === ':') { c.key = ';'; c.shift = true; }
  if (c.key === '?') { c.key = '/'; c.shift = true; }
  return c;
}

const CODE_KEYS: Record<string, string> = {
  Comma: ',', Period: '.', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Slash: '/', Backquote: '`', Equal: '=',
  Minus: '-', Quote: "'", Backslash: '\\', Space: ' ', IntlBackslash: '`',
};
export function eventKey(e: KeyboardEvent): string {
  if (/^Key[A-Z]$/.test(e.code)) return e.code.slice(3).toLowerCase();
  if (/^Digit\d$/.test(e.code)) return e.code.slice(5);
  if (CODE_KEYS[e.code]) return CODE_KEYS[e.code];
  if (e.code === 'NumpadAdd') return '=';
  if (e.code === 'NumpadSubtract') return '-';
  return (e.key || '').toLowerCase();
}
/** ⌘ is Command on a Mac; on other systems Control plays its part. */
export function cmdDown(e: { metaKey: boolean; ctrlKey: boolean }) { return IS_MAC ? e.metaKey : e.ctrlKey || e.metaKey; }

export function matches(e: KeyboardEvent, combo: Combo): boolean {
  const k = eventKey(e);
  let key = combo.key;
  if (key === '+') key = '=';
  const meta = cmdDown(e);
  const ctrl = IS_MAC ? e.ctrlKey : false;
  if (meta !== combo.meta || e.altKey !== combo.alt || ctrl !== combo.ctrl) return false;
  // ⌘+ is typed with or without shift
  if (combo.key === '+') return k === '=';
  if (e.shiftKey !== combo.shift) return false;
  return k === key;
}

export function flatten(items: MenuItem[], path: string[] = [], out: { item: MenuItem; path: string[] }[] = []) {
  for (const it of items) {
    if (it.separator || it.header || it.info || it.custom) continue;
    const label = it.label ?? '';
    if (it.submenu) {
      const sub = typeof it.submenu === 'function' ? it.submenu() : it.submenu;
      flatten(sub, [...path, label], out);
    } else out.push({ item: it, path: [...path, label] });
    if (it.alternate) out.push({ item: it.alternate, path: [...path, it.alternate.label ?? ''] });
  }
  return out;
}

export function findShortcut(defs: MenuDef[], e: KeyboardEvent): { def: MenuDef; item: MenuItem } | null {
  for (const def of defs) {
    for (const { item } of flatten(def.items())) {
      if (!item.shortcut || !item.action) continue;
      if (matches(e, parseShortcut(item.shortcut))) return { def, item };
    }
  }
  return null;
}

export function isEnabled(it: MenuItem) {
  try { return it.enabled ? it.enabled() : true; } catch { return false; }
}
