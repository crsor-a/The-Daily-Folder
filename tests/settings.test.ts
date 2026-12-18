// Every control in System Configuration (and Dock Preferences) must change stored state that something
// else in Fruit X actually reads. The test finds every settings key a pane writes and checks that
// (1) writing it changes stored state, and (2) the key is consumed outside the preference panes,
// and runs a behavioural check where one is cheap to observe.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { useSettings, DEFAULT_SETTINGS, type Settings } from '../src/core/settings';
import { applySettingsToDom } from '../src/shells/fruitx/theme/applySettings';
import { displayName } from '../src/shells/fruitx/desktop/FileIcon';
import { dockReserve } from '../src/shells/fruitx/dock/geometry';

const SRC = path.resolve(__dirname, '../src');
const PANE_FILES = ['shells/fruitx/apps/sysprefs/paneViews.tsx', 'shells/fruitx/apps/system/dockPrefs.tsx'].map((f) => path.join(SRC, f));
function allSources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? allSources(path.join(dir, e.name)) : /\.(tsx?|css)$/.test(e.name) ? [path.join(dir, e.name)] : []));
}
const paneSrc = PANE_FILES.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const keys = new Set<string>();
for (const m of paneSrc.matchAll(/\bset\('(\w+)'/g)) keys.add(m[1]);
for (const m of paneSrc.matchAll(/patch\(\{([^}]*)\}/g)) for (const k of m[1].matchAll(/(\w+):/g)) if (k[1] in DEFAULT_SETTINGS) keys.add(k[1]);
const consumers = allSources(SRC).filter((f) => !PANE_FILES.includes(f) && !f.endsWith('core/settings.ts'));
const consumerSrc = consumers.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

const BEHAVIOUR: Partial<Record<keyof Settings, () => void>> = {
  appearance: () => { const r = document.createElement('div'); applySettingsToDom({ ...DEFAULT_SETTINGS, appearance: 'Graphite' }, r); expect(r.classList.contains('graphite')).toBe(true); },
  highlight: () => { const r = document.createElement('div'); applySettingsToDom({ ...DEFAULT_SETTINGS, highlight: 'Gold' }, r); expect(r.style.getPropertyValue('--highlight')).toBe('#fbe285'); },
  scrollArrows: () => { const r = document.createElement('div'); applySettingsToDom({ ...DEFAULT_SETTINGS, scrollArrows: 'ends' }, r); expect(r.classList.contains('arrows-ends')).toBe(true); },
  smoothScroll: () => { const r = document.createElement('div'); applySettingsToDom({ ...DEFAULT_SETTINGS, smoothScroll: false }, r); expect(r.classList.contains('smooth-scroll')).toBe(false); },
  fontSmoothing: () => { const r = document.createElement('div'); applySettingsToDom({ ...DEFAULT_SETTINGS, fontSmoothing: 'strong' }, r); expect(r.style.getPropertyValue('--text-stroke')).toBe('0.3px'); },
  showAllExtensions: () => {
    const n = { id: 'x', name: 'a.txt', kind: 'file', parent: 'desktop', created: 0, modified: 0, hideExt: true } as const;
    expect(displayName(n as any, false)).toBe('a'); expect(displayName(n as any, true)).toBe('a.txt');
  },
  dockAutohide: () => { useSettings.getState().patch({ dockAutohide: false, dockPosition: 'bottom' }); const a = dockReserve().bottom; useSettings.getState().set('dockAutohide', true); expect(dockReserve().bottom).toBeLessThan(a); },
  dockPosition: () => { useSettings.getState().patch({ dockAutohide: false, dockPosition: 'left' }); expect(dockReserve().left).toBeGreaterThan(0); },
};

describe('System Configuration controls', () => {
  it('finds the pane controls', () => { expect(keys.size).toBeGreaterThan(40); });
  for (const key of [...keys].sort()) {
    it(`“${key}” is stored and has an effect`, () => {
      expect(key in DEFAULT_SETTINGS).toBe(true);
      const before = useSettings.getState()[key as keyof Settings];
      const next = typeof before === 'boolean' ? !before : typeof before === 'number' ? (before as number) + 1 : Array.isArray(before) ? [...before, 'x'] : typeof before === 'string' ? `${before}-x` : { ...(before as object), __t: 1 };
      useSettings.getState().set(key as keyof Settings, next as never);
      expect(useSettings.getState()[key as keyof Settings]).toEqual(next);
      useSettings.getState().set(key as keyof Settings, before as never);
      const used = new RegExp(`\\b${key}\\b`).test(consumerSrc);
      expect(used, `${key} is set by a pane but never read anywhere else`).toBe(true);
      BEHAVIOUR[key as keyof Settings]?.();
    });
  }
});
