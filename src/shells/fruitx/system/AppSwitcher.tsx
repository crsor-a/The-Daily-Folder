import { useUI } from '../../../ui/ui';
import { useWM, APP_NAMES } from '../../../wm/wm';
import { Icon } from '../icons/Icon';

export function AppSwitcher() {
  const sw = useUI((s) => s.appSwitcher);
  const running = useWM((s) => s.running);
  if (!sw) return null;
  return (
    <div className="app-switcher">
      {running.map((a, i) => (
        <div key={a} className={`app-switcher-item ${i === sw.index ? 'on' : ''}`}>
          <Icon name={a === 'sysprefs' ? 'sysprefs' : a} size={96} />
          {i === sw.index && <div className="app-switcher-name">{APP_NAMES[a]}</div>}
        </div>
      ))}
    </div>
  );
}
