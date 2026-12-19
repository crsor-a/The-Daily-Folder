// Every GlassPanes setting must be changeable by some control (a Command Panel page or a menu) and must be
// read by something other than the page that sets it, so no control is a dead switch.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { useGP, GP_DEFAULTS, type GpSettings } from '../src/shells/glasspanes/gpSettings';
import { gpName, gpTitle } from '../src/shells/glasspanes/gpNames';
import { useFS } from '../src/core/fs';
import { toAnsi, timeDate } from '../src/shells/glasspanes/apps/scratchpad/scratchpadApp';

const SRC = path.resolve(__dirname, '../src');
function allSources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? allSources(path.join(dir, e.name)) : /\.(tsx?)$/.test(e.name) ? [path.join(dir, e.name)] : []));
}
const files = allSources(path.join(SRC, 'shells/glasspanes')).filter((f) => !f.endsWith('gpSettings.ts'));
const text = Object.fromEntries(files.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const PAGES = path.join(SRC, 'shells/glasspanes/apps/cmdpanel/pages.tsx');
// Settings that only change with the window layout (no control of their own by design).
const LAYOUT_ONLY = new Set<keyof GpSettings>(['tbRows']);

function writers(key: string) {
  const w = new RegExp(`(set\\('${key}'|set[A-Z]?\\(\\{[^}]*\\b${key}:|patch\\(\\{[^}]*\\b${key}:|setState\\(\\{[^}]*\\b${key}:|toggle\\('${key}'\\))`);
  return files.filter((f) => w.test(text[f]));
}
function readers(key: string, exclude: string[]) {
  const r = new RegExp(`\\b${key}\\b`);
  return files.filter((f) => !exclude.includes(f) && r.test(text[f]));
}

describe('GlassPanes settings', () => {
  for (const key of Object.keys(GP_DEFAULTS) as (keyof GpSettings)[]) {
    it(`“${key}” has a control and an effect`, () => {
      const before = useGP.getState()[key];
      const next = typeof before === 'boolean' ? !before : typeof before === 'number' ? before + 1 : `${before}-x`;
      useGP.getState().set(key, next as never);
      expect(useGP.getState()[key]).toEqual(next);
      useGP.getState().set(key, before as never);
      if (!LAYOUT_ONLY.has(key)) expect(writers(key).length, `${key} has no control that sets it`).toBeGreaterThan(0);
      expect(readers(key, [PAGES]).length, `${key} is never read outside Command Panel`).toBeGreaterThan(0);
    });
  }
  it('Hide extensions for known file types changes names', () => {
    const n = { id: 'x', name: 'notes.txt', kind: 'file', parent: 'documents', created: 0, modified: 0 } as const;
    useGP.getState().set('foHideExt', true); expect(gpName(n as any)).toBe('notes');
    useGP.getState().set('foHideExt', false); expect(gpName(n as any)).toBe('notes.txt');
    useGP.getState().set('foHideExt', true);
  });
  it('Display the full path changes the title', () => {
    useFS.getState().reset('robin');
    useGP.getState().set('foFullPath', true); expect(gpTitle('tasks')).toBe('C:\\Tasks');
    useGP.getState().set('foFullPath', false); expect(gpTitle('tasks')).toBe('Tasks');
    useGP.getState().set('foFullPath', true);
  });
  it('Scratchpad: ANSI turns what it cannot hold into ?, Time/Date uses the era format', () => {
    expect(toAnsi('café ☃ 漢')).toBe('café ? ?');
    expect(timeDate(new Date(2026, 11, 17, 16, 12))).toBe('4:12 PM 12/17/2026');
  });
});
