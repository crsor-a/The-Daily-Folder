import { create } from 'zustand';

export type Clip =
  | { type: 'files'; ids: string[]; names: string[] }
  | { type: 'text'; text: string; html?: string }
  | null;

interface ClipState { clip: Clip; setFiles(ids: string[], names: string[]): void; setText(text: string, html?: string): void; }
export const useClipboard = create<ClipState>()((set) => ({
  clip: null,
  setFiles: (ids, names) => set({ clip: { type: 'files', ids, names } }),
  setText: (text, html) => set({ clip: text || html ? { type: 'text', text, html } : null }),
}));

// Keep an internal mirror of text copied inside Fruit X, so Edit ▸ Paste knows when it has something to paste.
if (typeof document !== 'undefined') {
  const grab = () => {
    const sel = document.getSelection();
    const a = document.activeElement as HTMLInputElement | HTMLTextAreaElement | null;
    let text = '';
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.selectionStart != null) text = a.value.slice(a.selectionStart, a.selectionEnd ?? a.selectionStart);
    else if (sel && sel.rangeCount) text = sel.toString();
    let html: string | undefined;
    if (sel && sel.rangeCount && !(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'))) {
      const div = document.createElement('div'); div.appendChild(sel.getRangeAt(0).cloneContents()); html = div.innerHTML;
    }
    if (text) useClipboard.getState().setText(text, html);
  };
  document.addEventListener('copy', grab, true);
  document.addEventListener('cut', grab, true);
}
