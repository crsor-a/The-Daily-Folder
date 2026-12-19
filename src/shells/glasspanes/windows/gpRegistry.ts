import type { ComponentType } from 'react';
import type { Win } from '../../../wm/wm';
import type { MenuDef } from '../../../menus/types';

export type GpChrome = 'main' | 'dialog' | 'tool';
export interface GpWinType {
  component: ComponentType<{ win: Win }>;
  chrome: GpChrome;
  icon: (win: Win) => string;
  menus?: (win: Win) => MenuDef[];
  /** Return false to keep the window open (unsaved changes). */
  onClose?: (win: Win) => boolean | Promise<boolean>;
  help?: boolean;
  statusBar?: boolean;
  maximizable?: boolean;
}
const types: Record<string, GpWinType> = {};
export function registerGpWindow(type: string, def: GpWinType) { types[type] = def; }
export function gpWindowType(type: string) { return types[type]; }
export function allGpWindowTypes() { return Object.entries(types); }
