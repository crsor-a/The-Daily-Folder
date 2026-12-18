import { useSettings } from '../../../core/settings';
export function dockThickness() {
  const s = useSettings.getState();
  return s.dockSize + (s.dockPosition === 'bottom' ? 16 : 14);
}
export function dockReserve() {
  const s = useSettings.getState();
  const t = s.dockAutohide ? 4 : dockThickness();
  return { left: s.dockPosition === 'left' ? t : 0, right: s.dockPosition === 'right' ? t : 0, bottom: s.dockPosition === 'bottom' ? t : 0 };
}
