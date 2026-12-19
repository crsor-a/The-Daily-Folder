import { useDay, type Sticky } from '../../../core/day';
import { useWM } from '../../../wm/wm';
import { toScreen } from '../screen';
import { useOS } from '../../../core/os';

const EMPTY: Record<string, { x: number; y: number; collapsed: boolean; closed: boolean }> = {};
export function Stickies() {
  const content = useDay((s) => s.content);
  const today = useDay((s) => s.today);
  const stateRaw = useDay((s) => s.stickies[today]);
  const state = stateRaw ?? EMPTY;
  const screen = useWM((s) => s.screen);
  const os = useOS((o) => o.running);
  const list = (content?.stickies ?? []).filter((st) => !st.os || st.os === os);
  return (
    <div className="stickies">
      {list.map((st, i) => {
        const cur = state[st.id];
        if (cur?.closed) return null;
        const x = cur?.x ?? st.x ?? screen.w - 420 - i * 30;
        const y = cur?.y ?? st.y ?? 70 + i * 40;
        return <StickyNote key={st.id} st={st} x={x} y={y} collapsed={!!cur?.collapsed} z={i} />;
      })}
    </div>
  );
}

function StickyNote({ st, x, y, collapsed }: { st: Sticky; x: number; y: number; collapsed: boolean; z: number }) {
  const set = useDay((s) => s.setSticky);
  const down = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const p0 = toScreen(e.clientX, e.clientY); const ox = x, oy = y;
    const move = (ev: PointerEvent) => { const p = toScreen(ev.clientX, ev.clientY); set(st.id, { x: Math.round(ox + p.x - p0.x), y: Math.round(Math.max(22, oy + p.y - p0.y)), collapsed }); };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  return (
    <div className={`sticky sticky-${st.color ?? 'yellow'} ${collapsed ? 'collapsed' : ''}`} style={{ left: x, top: y, width: st.w ?? 220, height: collapsed ? undefined : st.h }}
      onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}>
      <div className="sticky-strip" onPointerDown={down} onDoubleClick={() => set(st.id, { x, y, collapsed: !collapsed })}>
        <button className="sticky-close" title="Close" onClick={() => set(st.id, { x, y, closed: true })}>×</button>
        {collapsed && <span className="sticky-peek">{st.text.split('\n')[0]}</span>}
      </div>
      {!collapsed && <div className="sticky-text">{st.text}</div>}
    </div>
  );
}
