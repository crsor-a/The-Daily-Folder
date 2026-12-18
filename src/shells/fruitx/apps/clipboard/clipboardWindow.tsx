import { useClipboard } from '../../../../core/clipboard';
import { useWM } from '../../../../wm/wm';
import { registerWindowType } from '../../windows/registry';

export function openClipboard() {
  useWM.getState().open({ type: 'clipboard', app: 'seeker', title: 'Clipboard', w: 420, h: 300, singleton: 'clipboard', minW: 240, minH: 120 });
}
function ClipboardWindow() {
  const c = useClipboard((s) => s.clip);
  return (
    <div className="win-content clipboard-window aqua-scroll">
      {!c && <div className="clip-empty">Clipboard contents: empty</div>}
      {c?.type === 'text' && (c.html ? <div className="clip-text" dangerouslySetInnerHTML={{ __html: c.html }} /> : <pre className="clip-text">{c.text}</pre>)}
      {c?.type === 'files' && <div className="clip-text">{c.names.map((n) => <div key={n}>{n}</div>)}</div>}
      <div className="bottom-bar">Clipboard contents: {!c ? 'empty' : c.type === 'files' ? (c.names.length === 1 ? 'file name' : `${c.names.length} file names`) : c.html ? 'styled text' : 'text'}</div>
    </div>
  );
}
registerWindowType('clipboard', { component: ClipboardWindow, chrome: 'titled', bottomBar: true });
