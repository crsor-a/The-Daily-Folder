import { useState } from 'react';
import { useFS, isTextNode } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { registerWindowType } from '../../windows/registry';
import { Icon } from '../../icons/Icon';
import { openFile } from '../../system/actions';
import { showAlert } from '../../system/alerts';

/** "Choose Application…": pick an app from /Applications to open a document. */
export function chooseApplication(nodeId: string) {
  const n = useFS.getState().nodes[nodeId]; if (!n) return;
  useWM.getState().open({ type: 'open-with', app: 'seeker', title: 'Choose Application', w: 420, h: 330, resizable: false, center: true, props: { node: nodeId }, remember: false });
}
const APPS = [{ id: 'sahara', name: 'Sahara' }, { id: 'intext', name: 'InText' }, { id: 'sysprefs', name: 'System Configuration' }] as const;
function Chooser({ win }: { win: Win }) {
  const n = useFS((s) => s.nodes[win.props.node]);
  const [sel, setSel] = useState<string>('intext');
  const [all, setAll] = useState(false);
  const canOpen = (app: string) => app === 'intext' && !!n && isTextNode(n);
  const choose = () => {
    if (!n) return;
    useWM.getState().destroy(win.id);
    if (!canOpen(sel)) {
      showAlert({ app: 'seeker', icon: 'caution', message: `The document “${n.name}” could not be opened. ${APPS.find((a) => a.id === sel)!.name} cannot open files of this type.`, buttons: [{ label: 'OK', kind: 'default' }] });
      return;
    }
    openFile(n, 'intext');
  };
  return (
    <div className="win-content" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="small-text">Choose an application to open the document “{n?.name}”.</div>
      <div className="chooser-list aqua-scroll">
        {APPS.map((a) => {
          const ok = canOpen(a.id) || all;
          return (
            <div key={a.id} className={`chooser-row ${sel === a.id ? 'sel' : ''} ${ok ? '' : 'disabled'}`} onClick={() => ok && setSel(a.id)} onDoubleClick={() => { if (ok) { setSel(a.id); window.setTimeout(choose, 0); } }}>
              <Icon name={a.id} size={16} /> {a.name}
            </div>
          );
        })}
      </div>
      <div className="row small-text">Enable:
        <span className="popup small"><span>{all ? 'All Applications' : 'Recommended Applications'}</span>
          <select value={all ? 'all' : 'rec'} onChange={(e) => setAll(e.target.value === 'all')}><option value="rec">Recommended Applications</option><option value="all">All Applications</option></select></span>
      </div>
      <div className="btn-row"><button className="btn" onClick={() => useWM.getState().destroy(win.id)}>Cancel</button><button className="btn default" disabled={!canOpen(sel) && !all} onClick={choose}>Open</button></div>
    </div>
  );
}
registerWindowType('open-with', { component: Chooser, chrome: 'titled' });
