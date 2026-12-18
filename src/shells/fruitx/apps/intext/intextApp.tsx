import { useFS, fileTypeOf, isTextNode, extOf, baseOf, type FsNode } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { useSettings } from '../../../../core/settings';
import { useRecents } from '../../../../core/recents';
import { registerApp } from '../lifecycle';
import { registerWindowType } from '../../windows/registry';
import { InTextWindow } from './InTextWindow';
import { editorFor } from './editor';
import { parseRtf, htmlToRtf, plainFromHtml, htmlFromPlain } from './rtf';
import { showSaveSheet } from '../../dialogs/fileDialogs';
import { ask } from '../../system/alerts';
import { workArea } from '../../windows/zoom';
import { pushUndo } from '../../system/fileops';
import { Icon } from '../../icons/Icon';
import './intextMenus';

let untitled = 0;
function nextUntitled() {
  const names = new Set(useWM.getState().wins.filter((w) => w.type === 'intext').map((w) => w.title));
  for (let i = 1; ; i++) { const n = i === 1 ? 'Untitled' : `Untitled ${i}`; if (!names.has(n)) { untitled = i; return n; } }
}
function docSize() {
  const s = useSettings.getState();
  return { w: Math.round(s.intextWidth * 7.4 + 48), h: Math.round(s.intextHeight * 15.5 + 80) };
}

export function newDocument(opts: { rich?: boolean } = {}) {
  const s = useSettings.getState();
  const rich = opts.rich ?? s.intextRich;
  const { w, h } = docSize();
  return useWM.getState().open({
    type: 'intext', app: 'intext', title: nextUntitled(), w, h, minW: 300, minH: 160,
    props: { docId: null, rich, html: '', text: '', meta: {}, deftab: 560, wrapToPage: s.intextWrapToPage, showRuler: s.intextShowRuler, contentVersion: 0 },
    remember: 'intext',
  });
}

export function displayTitle(n: FsNode) {
  const showAll = useSettings.getState().showAllExtensions;
  return !showAll && n.hideExt ? baseOf(n.name) : n.name;
}

export function openDocument(n: FsNode) {
  const wm = useWM.getState();
  const ex = wm.wins.find((w) => w.type === 'intext' && w.docId === n.id);
  if (ex) { if (ex.minimized) import('../../windows/minimize').then((m) => m.restoreWindow(ex.id)); wm.focus(ex.id); return ex.id; }
  const s = useSettings.getState();
  const type = fileTypeOf(n);
  let rich = false; let html = ''; let text = n.content ?? ''; let meta = n.meta ?? {}; let deftab = 560;
  if (type === 'rtf' && !s.intextIgnoreRtf) {
    const d = parseRtf(n.content ?? ''); rich = true; html = d.html; meta = { ...meta, ...d.meta }; deftab = d.deftab;
  }
  // reuse a pristine, empty Untitled window (real behaviour)
  const blank = wm.wins.find((w) => w.type === 'intext' && !w.docId && !w.dirty && isBlank(w));
  const { w, h } = docSize();
  if (blank) wm.destroy(blank.id);
  useRecents.getState().addDoc(n.id);
  return wm.open({
    type: 'intext', app: 'intext', title: displayTitle(n), w, h, minW: 300, minH: 160, docId: n.id,
    x: blank?.x, y: blank?.y,
    props: { docId: n.id, rich, html, text, meta, deftab, wrapToPage: s.intextWrapToPage, showRuler: s.intextShowRuler, contentVersion: 0, ignoredRtf: type === 'rtf' && s.intextIgnoreRtf },
    remember: 'intext',
  });
}
function isBlank(w: Win) { const e = editorFor(w.id); return !e || !e.el.innerText.trim(); }

/** Serialise a document window's contents into file text. */
function serialise(win: Win, asRich: boolean): string {
  const e = editorFor(win.id); if (!e) return '';
  if (asRich && win.props.rich) return htmlToRtf(e.el, win.props.meta ?? {}, win.props.deftab ?? 560);
  let t = win.props.rich ? plainFromHtml(e.el) : (e.el.innerText ?? '').replace(/\n$/, '');
  const enc = useSettings.getState().intextEncoding;
  if (enc === 'latin1') t = t.replace(/[^\x00-\xff]/g, '?');
  if (enc === 'macroman') t = t.replace(/[^\x00-\x7f\u00a0-\u00ff\u2018\u2019\u201c\u201d\u2013\u2014\u2026\u2022\u2122\u20ac]/g, '?');
  return t;
}

export function saveDocument(winId: string, saveAs = false): Promise<boolean> {
  return new Promise((resolve) => {
    const win = useWM.getState().wins.find((w) => w.id === winId); if (!win) return resolve(false);
    const node = win.docId ? useFS.getState().nodes[win.docId] : undefined;
    if (node && !saveAs && !node.locked && node.parent && !useFS.getState().nodes[node.parent]?.readonly) {
      const asRich = fileTypeOf(node) === 'rtf' && !win.props.ignoredRtf;
      const before = useFS.getState().nodes;
      useFS.getState().writeFile(node.id, serialise(win, asRich), { meta: win.props.meta });
      pushUndo('Save', before);
      useWM.getState().update(winId, { dirty: false });
      return resolve(true);
    }
    if (node?.locked && !saveAs) {
      void ask({ app: 'intext', icon: 'caution', message: `The document “${node.name}” could not be saved. The file is locked.`, info: 'Choose Save As to save a copy somewhere else.', buttons: [{ label: 'OK', kind: 'default' }] }).then(() => resolve(false));
      return;
    }
    const s = useSettings.getState();
    const rich = !!win.props.rich;
    const formats = rich ? [{ id: 'rtf', label: 'Rich Text Format (RTF)', ext: 'rtf' }, { id: 'txt', label: 'Plain Text', ext: 'txt' }] : [{ id: 'txt', label: 'Plain Text', ext: 'txt' }];
    const baseName = node ? node.name : win.title;
    showSaveSheet({
      winId, app: 'intext', name: rich ? baseName.replace(/\.(txt|rtf)$/i, '') + (node ? '' : '') : baseName,
      folder: node?.parent ?? undefined, formats, format: rich ? 'rtf' : 'txt', hideExt: node?.hideExt,
      addExt: (f) => f === 'rtf' || s.intextAddTxt,
      extraControls: (f) => f === 'txt' ? (
        <div className="row" style={{ marginTop: 8 }}><span className="lbl-r" style={{ width: 90 }}>Encoding:</span>
          <span className="popup small" style={{ minWidth: 200 }}><span>{{ utf8: 'Unicode (UTF-8)', macroman: 'Western (Mac OS Roman)', latin1: 'Western (ISO Latin 1)' }[useSettings.getState().intextEncoding]}</span>
            <select value={useSettings.getState().intextEncoding} onChange={(e) => useSettings.getState().set('intextEncoding', e.target.value as any)}>
              <option value="utf8">Unicode (UTF-8)</option><option value="macroman">Western (Mac OS Roman)</option><option value="latin1">Western (ISO Latin 1)</option>
            </select></span>
        </div>
      ) : null,
      onCancel: () => resolve(false),
      onSave: (folder, name, fmt, hideExt, replaceId) => {
        const w2 = useWM.getState().wins.find((w) => w.id === winId); if (!w2) return resolve(false);
        const content = serialise(w2, fmt === 'rtf');
        const before = useFS.getState().nodes;
        let id: string;
        if (replaceId) { useFS.getState().writeFile(replaceId, content, { hideExt, meta: w2.props.meta }); id = replaceId; }
        else {
          const r = useFS.getState().createFile(folder, name, content, { hideExt, meta: w2.props.meta });
          if (!r.ok) { void ask({ app: 'intext', icon: 'caution', message: r.error, info: r.info, buttons: [{ label: 'OK', kind: 'default' }] }); return resolve(false); }
          id = r.ids![0];
        }
        pushUndo('Save', before);
        const n = useFS.getState().nodes[id];
        const becamePlain = fmt === 'txt' && w2.props.rich;
        if (becamePlain) {
          const e = editorFor(winId);
          useWM.getState().setProps(winId, { rich: false, text: e ? plainFromHtml(e.el) : '', contentVersion: (w2.props.contentVersion ?? 0) + 1 });
        }
        useWM.getState().update(winId, { docId: id, title: displayTitle(n), dirty: false });
        useWM.getState().setProps(winId, { docId: id });
        useRecents.getState().addDoc(id);
        resolve(true);
      },
    });
  });
}

/** Unsaved-changes sheet: resolves true if the window may close. */
export function confirmClose(win: Win): Promise<boolean> {
  if (!win.dirty) return Promise.resolve(true);
  useWM.getState().focus(win.id);
  return new Promise((resolve) => {
    useUI.getState().sheet(win.id, {
      render: (close) => (
        <div className="alert-like">
          <Icon name="intext" size={64} />
          <div>
            <div className="alert-msg">Do you want to save the changes made to the document “{win.title}”?</div>
            <div className="alert-info">Your changes will be lost if you don’t save them.</div>
            <div className="btn-row">
              <button className="btn" style={{ marginRight: 'auto' }} onClick={() => { close(); resolve(true); }}>Don’t Save</button>
              <button className="btn" onClick={() => { close(); resolve(false); }}>Cancel</button>
              <button className="btn default" autoFocus onClick={() => { close(); saveDocument(win.id).then((ok) => resolve(ok)); }}>Save</button>
            </div>
          </div>
        </div>
      ),
    });
  });
}

export async function quitInText(): Promise<boolean> {
  const dirty = useWM.getState().wins.filter((w) => w.type === 'intext' && w.dirty);
  if (dirty.length > 1) {
    const c = await ask({
      app: 'intext', icon: 'intext',
      message: `You have ${dirty.length} InText documents with unsaved changes. Do you want to review these changes before quitting?`,
      info: 'If you don’t review your documents, all your changes will be lost.',
      buttons: [{ label: 'Discard Changes', left: true }, { label: 'Cancel', kind: 'cancel' }, { label: 'Review Changes…', kind: 'default' }],
    });
    if (c === 'Cancel') return false;
    if (c === 'Discard Changes') return true;
  }
  for (const w of dirty) {
    const cur = useWM.getState().wins.find((x) => x.id === w.id); if (!cur) continue;
    if (!(await confirmClose(cur))) return false;
  }
  return true;
}

export async function revertDocument(winId: string) {
  const win = useWM.getState().wins.find((w) => w.id === winId); if (!win?.docId) return;
  const c = await ask({ app: 'intext', icon: 'intext', message: `Do you want to revert to the most recently saved version of the document “${win.title}”?`, info: 'Your current changes will be lost.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'Revert', kind: 'default' }] });
  if (c !== 'Revert') return;
  const n = useFS.getState().nodes[win.docId]; if (!n) return;
  const rich = fileTypeOf(n) === 'rtf' && !useSettings.getState().intextIgnoreRtf;
  const d = rich ? parseRtf(n.content ?? '') : null;
  useWM.getState().setProps(winId, { rich, html: d?.html ?? '', text: n.content ?? '', meta: d ? { ...n.meta, ...d.meta } : n.meta ?? {}, contentVersion: (win.props.contentVersion ?? 0) + 1 });
  useWM.getState().update(winId, { dirty: false });
}

export async function toggleRichPlain(winId: string) {
  const win = useWM.getState().wins.find((w) => w.id === winId); if (!win) return;
  const e = editorFor(winId); if (!e) return;
  if (win.props.rich) {
    const c = await ask({ app: 'intext', icon: 'intext', message: 'Convert this document to plain text?', info: 'Making a rich text document plain will lose all text styles (such as fonts and colors) and other formatting.', buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: 'OK', kind: 'default' }] });
    if (c !== 'OK') return;
    useWM.getState().setProps(winId, { rich: false, text: plainFromHtml(e.el), contentVersion: (win.props.contentVersion ?? 0) + 1 });
  } else {
    useWM.getState().setProps(winId, { rich: true, html: htmlFromPlain(e.el.innerText.replace(/\n$/, '')), contentVersion: (win.props.contentVersion ?? 0) + 1 });
  }
  useWM.getState().update(winId, { dirty: true });
}

registerApp({
  id: 'intext',
  launch: () => newDocument(),
  reopen: () => newDocument(),
  quit: quitInText,
  canOpen: (n) => isTextNode(n) || ['txt', 'rtf', 'md', 'log', 'csv', 'text'].includes(extOf(n.name)),
  openFile: (n) => { openDocument(n); },
});

registerWindowType('intext', {
  component: InTextWindow, chrome: 'titled',
  onClose: (w) => confirmClose(w),
  bestFit: (w) => { const a = workArea(); return { x: w.x, y: a.y, w: Math.min(a.w, w.props.wrapToPage ? 900 : 760), h: a.h }; },
});
void untitled;
