import { useState } from 'react';
import { useFS } from '../../../core/fs';
import { useGpUI } from '../gpUI';
import { GpIcon } from '../icons/GpIcon';
import { resolveGpPath, gpName, gpPath } from '../gpNames';
import { gpInfo } from '../system/gpActions';
import { gpMakeShortcuts, gpUniqueName } from '../system/gpFileOps';

/** New ▸ Shortcut: the two-step Create Shortcut wizard. */
export function createShortcutWizard(folder: string) {
  useGpUI.getState().modal({ title: 'Create Shortcut', width: 460, render: (close) => <Wizard folder={folder} close={close} /> });
}
function Wizard({ folder, close }: { folder: string; close: () => void }) {
  const [step, setStep] = useState(0); const [loc, setLoc] = useState(''); const [target, setTarget] = useState<string | null>(null); const [name, setName] = useState('');
  const next = async () => {
    const id = resolveGpPath(loc);
    if (!id || id === 'mycomputer') { await gpInfo('Create Shortcut', `The file ${loc} cannot be found.`, 'warning'); return; }
    setTarget(id); setName(gpName(useFS.getState().nodes[id])); setStep(1);
  };
  const finish = async () => {
    if (!target) return;
    const ids = await gpMakeShortcuts([target], folder);
    if (ids[0]) useFS.getState().rename(ids[0], gpUniqueName(folder, name.trim() || 'Shortcut'));
    close();
  };
  return (
    <div style={{ display: 'flex', gap: 14 }}>
      <div style={{ width: 90, background: 'linear-gradient(#3a6ea5,#6f9fe0)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 20 }}><GpIcon name="shortcut" size={48} /></div>
      <div style={{ flex: 1 }}>
        {step === 0 ? <>
          <p>This wizard helps you to create shortcuts to local files and folders.</p>
          <div>Type the location of the item:</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><input className="gp-field" autoFocus style={{ flex: 1 }} value={loc} onChange={(e) => setLoc(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') void next(); }} />
            <button className="gp-btn" onClick={() => import('./fileDialog').then((m) => m.fileDialog({ mode: 'open', title: 'Browse', types: [['All Files', '*']], onDone: (id) => setLoc(gpPath(id)) }))}>Browse...</button></div>
          <p style={{ color: '#555' }}>Click Next to continue.</p>
        </> : <>
          <p>Type a name for this shortcut:</p>
          <input className="gp-field" autoFocus style={{ width: '100%' }} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') void finish(); }} />
          <p style={{ color: '#555' }}>Click Finish to create the shortcut.</p>
        </>}
        <div className="gp-btnrow">
          <button className="gp-btn" disabled={step === 0} onClick={() => setStep(0)}>&lt; Back</button>
          {step === 0 ? <button className="gp-btn default" disabled={!loc.trim()} onClick={() => void next()}>Next &gt;</button> : <button className="gp-btn default" onClick={() => void finish()}>Finish</button>}
          <button className="gp-btn" onClick={close}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
