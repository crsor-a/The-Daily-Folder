import type { ComponentType, ReactNode } from 'react';
import type { Win, Rect } from '../../../wm/wm';

export type Chrome = 'unified' | 'titled' | 'panel' | 'hud' | 'plain';
export interface WinTypeDef {
  component: ComponentType<{ win: Win }>;
  chrome: Chrome;
  /** Return false (or resolve false) to keep the window open. */
  onClose?: (win: Win) => boolean | Promise<boolean>;
  toolbarPill?: (win: Win) => void;
  bestFit?: (win: Win, screen: { w: number; h: number }) => Rect;
  className?: string;
  titleIcon?: (win: Win) => ReactNode;
  /** Height of the unified toolbar region (for drag + gradient), px. */
  toolbarHeight?: (win: Win) => number;
  bottomBar?: boolean;
}
const defs: Record<string, WinTypeDef> = {};
export function registerWindowType(type: string, def: WinTypeDef) { defs[type] = def; }
export function windowType(type: string): WinTypeDef | undefined { return defs[type]; }
