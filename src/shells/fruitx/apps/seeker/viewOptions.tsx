import { useSettings, type IconViewOptions, type ArrangeBy } from '../../../../core/settings';
import { useWM, type Win } from '../../../../wm/wm';
import { registerWindowType } from '../../windows/registry';

export function openViewOptions(kind: 'icon' | 'list' | 'column' | 'desktop') {
  const wm = useWM.getState();
  const existing = wm.wins.find((w) => w.type === 'view-options');
  const title = kind === 'desktop' ? 'Desktop' : kind === 'list' ? 'List View' : kind === 'column' ? 'Column View' : 'Icon View';
  if (existing) { wm.setProps(existing.id, { kind }); wm.update(existing.id, { title }); wm.focus(existing.id); return; }
  wm.open({ type: 'view-options', app: 'seeker', title, w: 250, h: kind === 'list' ? 400 : 430, panel: true, resizable: false, props: { kind }, x: wm.screen.w - 300, y: 80 });
}

function IconOptions({ k }: { k: 'iconView' | 'desktopView' }) {
  const s = useSettings();
  const o: IconViewOptions = s[k];
  const set = (p: Partial<IconViewOptions>) => s.set(k, { ...o, ...p });
  return (
    <div className="col" style={{ gap: 10 }}>
      <div>
        <div className="small-text">Icon size: {o.iconSize} × {o.iconSize}</div>
        <input type="range" className="slider" style={{ width: '100%' }} min={16} max={128} step={4} value={o.iconSize} onChange={(e) => set({ iconSize: +e.target.value })} />
      </div>
      <div>
        <div className="small-text">Grid spacing:</div>
        <input type="range" className="slider" style={{ width: '100%' }} min={0} max={100} value={o.gridSpacing} onChange={(e) => set({ gridSpacing: +e.target.value })} />
      </div>
      <div className="hr" />
      <div className="row small-text">Text size:
        <span className="popup small"><span>{o.textSize} pt</span><select value={o.textSize} onChange={(e) => set({ textSize: +e.target.value })}>{[10, 11, 12, 13, 14, 15, 16].map((v) => <option key={v} value={v}>{v} pt</option>)}</select></span>
      </div>
      <div className="small-text">Label position:</div>
      <div className="row"><label className="radio small-text"><input type="radio" checked={o.labelPos === 'bottom'} onChange={() => set({ labelPos: 'bottom' })} />Bottom</label><label className="radio small-text"><input type="radio" checked={o.labelPos === 'right'} onChange={() => set({ labelPos: 'right' })} />Right</label></div>
      <label className="check small-text"><input type="checkbox" checked={o.showInfo} onChange={(e) => set({ showInfo: e.target.checked })} />Show item info</label>
      <label className="check small-text"><input type="checkbox" checked={o.showPreview} onChange={(e) => set({ showPreview: e.target.checked })} />Show icon preview</label>
      <div className="row small-text">Arrange by:
        <span className="popup small"><span>{ARR[o.arrange]}</span><select value={o.arrange} onChange={(e) => set({ arrange: e.target.value as ArrangeBy })}>{Object.entries(ARR).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></span>
      </div>
    </div>
  );
}
const ARR: Record<ArrangeBy, string> = { none: 'None', grid: 'Snap to Grid', name: 'Name', kind: 'Kind', modified: 'Date Modified', created: 'Date Created', size: 'Size', label: 'Label' };

function ListOptions() {
  const s = useSettings(); const o = s.listView;
  const set = (p: Partial<typeof o>) => s.set('listView', { ...o, ...p });
  return (
    <div className="col" style={{ gap: 8 }}>
      <div className="row small-text">Text size:
        <span className="popup small"><span>{o.textSize} pt</span><select value={o.textSize} onChange={(e) => set({ textSize: +e.target.value })}>{[10, 11, 12, 13, 14, 15, 16].map((v) => <option key={v} value={v}>{v} pt</option>)}</select></span>
      </div>
      <div className="small-text">Icon size:</div>
      <div className="row"><label className="radio small-text"><input type="radio" checked={o.iconSize === 'small'} onChange={() => set({ iconSize: 'small' })} />Small</label><label className="radio small-text"><input type="radio" checked={o.iconSize === 'large'} onChange={() => set({ iconSize: 'large' })} />Large</label></div>
      <div className="hr" />
      <div className="small-text">Show Columns:</div>
      {(['modified', 'created', 'size', 'kind', 'label', 'comments'] as const).map((c) => (
        <label key={c} className="check small-text"><input type="checkbox" checked={o.cols[c]} onChange={(e) => set({ cols: { ...o.cols, [c]: e.target.checked } })} />{{ modified: 'Date Modified', created: 'Date Created', size: 'Size', kind: 'Kind', label: 'Label', comments: 'Comments' }[c]}</label>
      ))}
      <div className="hr" />
      <label className="check small-text"><input type="checkbox" checked={o.relativeDates} onChange={(e) => set({ relativeDates: e.target.checked })} />Use relative dates</label>
      <label className="check small-text"><input type="checkbox" checked={o.calcSizes} onChange={(e) => set({ calcSizes: e.target.checked })} />Calculate all sizes</label>
    </div>
  );
}
function ColumnOptions() {
  const s = useSettings(); const o = s.listView;
  return (
    <div className="col" style={{ gap: 8 }}>
      <div className="row small-text">Text size:
        <span className="popup small"><span>{o.textSize} pt</span><select value={o.textSize} onChange={(e) => s.set('listView', { ...o, textSize: +e.target.value })}>{[10, 11, 12, 13, 14].map((v) => <option key={v} value={v}>{v} pt</option>)}</select></span>
      </div>
      <label className="check small-text"><input type="checkbox" checked={s.iconView.showPreview} onChange={(e) => s.set('iconView', { ...s.iconView, showPreview: e.target.checked })} />Show preview column</label>
    </div>
  );
}

function ViewOptions({ win }: { win: Win }) {
  const kind = win.props.kind as string;
  return (
    <div className="win-content view-options">
      {kind === 'desktop' && <IconOptions k="desktopView" />}
      {kind === 'icon' && <IconOptions k="iconView" />}
      {kind === 'list' && <ListOptions />}
      {kind === 'column' && <ColumnOptions />}
    </div>
  );
}
registerWindowType('view-options', { component: ViewOptions, chrome: 'panel' });
