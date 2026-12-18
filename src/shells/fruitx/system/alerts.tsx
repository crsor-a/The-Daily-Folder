import type { ReactNode } from 'react';
import { useUI, type AlertSpec } from '../../../ui/ui';
import { useWM } from '../../../wm/wm';
import { Icon } from '../icons/Icon';

export type AlertOpts = Omit<AlertSpec, 'id' | 'icon'> & { icon?: string | ReactNode };
const APP_ICON: Record<string, string> = { seeker: 'seeker', intext: 'intext', sahara: 'sahara', sysprefs: 'sysprefs', system: 'cornucopia', none: 'cornucopia' };

export function iconFor(app: string, icon?: string | ReactNode): ReactNode {
  if (icon && typeof icon !== 'string') return icon;
  if (icon === 'caution') return (
    <span style={{ position: 'relative', display: 'inline-block', width: 64, height: 64 }}>
      <Icon name="caution" size={64} />
      <span className="badge"><Icon name={APP_ICON[app] ?? 'cornucopia'} size={30} /></span>
    </span>
  );
  return <Icon name={(icon as string) ?? APP_ICON[app] ?? 'cornucopia'} size={64} />;
}

export function showAlert(o: AlertOpts): string {
  return useUI.getState().alert({ ...o, icon: iconFor(o.app, o.icon) });
}

/** Promise-based confirm: resolves with the label of the button pressed. */
export function ask(o: Omit<AlertOpts, 'buttons'> & { buttons: { label: string; kind?: 'default' | 'cancel' | 'normal'; left?: boolean }[] }): Promise<string> {
  return new Promise((res) => {
    showAlert({ ...o, buttons: o.buttons.map((b) => ({ ...b, action: () => res(b.label) })) });
  });
}
export function frontApp() { return useWM.getState().active; }
