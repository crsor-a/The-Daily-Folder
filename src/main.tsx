import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/arimo/400.css';
import '@fontsource/arimo/700.css';
import '@fontsource/tinos/400.css';
import '@fontsource/cousine/400.css';
import './shells/fruitx/theme/theme.css';
import './shells/fruitx/windows/windows.css';
import './shells/fruitx/menubar/menus.css';
import './shells/fruitx/theme/shell.css';
import './shells/fruitx/theme/apps.css';
import { App } from './App';
import { installOverlay } from './dev/overlay';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
if (import.meta.env.DEV) installOverlay();
// Dev-only handle for automated QA scripts (menu smoke tests).
if (import.meta.env.DEV) {
  Promise.all([import('./menus/registry'), import('./menus/shortcuts'), import('./wm/wm'), import('./ui/ui'), import('./shells/fruitx/system/actions')])
    .then(([registry, shortcuts, wm, ui, actions]) => { (window as any).__fx = { registry, shortcuts, wm, ui, actions }; });
}
if (import.meta.env.DEV) {
  Promise.all([import('./shells/glasspanes/windows/gpRegistry'), import('./shells/glasspanes/gpUI'), import('./wm/wm'), import('./ui/ui'), import('./menus/shortcuts')])
    .then(([registry, gpui, wm, ui, shortcuts]) => { (window as any).__gp = { registry, gpui, wm, ui, shortcuts }; });
}
