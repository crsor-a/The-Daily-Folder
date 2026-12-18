import type { AppId, FsNode } from '../../../core/fs';

export interface AppDef {
  id: AppId;
  /** Opens the app's first window on launch. */
  launch(): void;
  /** Dock click on a running app with no windows. */
  reopen(): void;
  /** Resolves false if the user cancelled (unsaved documents). */
  quit?(): Promise<boolean>;
  canOpen?(n: FsNode): boolean;
  openFile?(n: FsNode): void;
}
const apps: Partial<Record<AppId, AppDef>> = {};
export function registerApp(def: AppDef) { apps[def.id] = def; }
export function appDef(id: AppId) { return apps[id]; }
export function allApps() { return Object.values(apps) as AppDef[]; }
