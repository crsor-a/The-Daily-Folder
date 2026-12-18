import type { ReactNode } from 'react';

export interface Swatch { color: string; label: string; action: () => void; checked?: boolean }
export interface MenuItem {
  id?: string;
  label?: string;
  shortcut?: string;
  action?: () => void;
  submenu?: MenuItem[] | (() => MenuItem[]);
  /** Declared rule for when this item is enabled. Items without it are always enabled. */
  enabled?: () => boolean;
  checked?: () => boolean | 'diamond' | 'dash';
  separator?: boolean;
  /** Non-interactive section header (e.g. "Applications" in Recent Items). */
  header?: boolean;
  /** Non-interactive informational line (e.g. the date at the top of the clock menu). */
  info?: boolean;
  icon?: ReactNode;
  swatches?: Swatch[];
  /** Variant shown while ⌥ is held (e.g. Relaunch). */
  alternate?: MenuItem;
  indent?: number;
  /** Rendered component (e.g. Help search field). */
  custom?: 'help-search';
  /** Shown only while ⌥ is held. */
  optionOnly?: boolean;
  /** Only shortcut, never shown (keyboard alias). */
  hidden?: boolean;
}
export interface MenuDef {
  id: string;
  title: string;
  bold?: boolean;
  icon?: ReactNode;
  items: () => MenuItem[];
}
export const sep = (): MenuItem => ({ separator: true });
