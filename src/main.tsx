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
import { FruitX } from './shells/fruitx/FruitX';
import { installOverlay } from './dev/overlay';

createRoot(document.getElementById('root')!).render(<React.StrictMode><FruitX /></React.StrictMode>);
if (import.meta.env.DEV) installOverlay();
