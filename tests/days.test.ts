// Daily content check (runs in CI before deploy): a broken day file can't go live.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { GAME_IDS } from '../src/core/fs';
import { VALIDATE as VALIDATORS } from '../src/games/seed';
import { parseWeather } from '../src/world/forecast';

const DIR = path.resolve(__dirname, '../public/days');
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'index.json');
const COLORS = ['yellow', 'blue', 'green', 'pink', 'purple', 'gray'];

describe('daily content files', () => {
  it('index.json lists exactly the dated day files', () => {
    const index: string[] = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
    const dated = files.filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map((f) => f.slice(0, 10)).sort();
    expect([...index].sort()).toEqual(dated);
  });
  for (const f of files) {
    it(`${f} is valid`, () => {
      expect(f === 'default.json' || /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).toBe(true);
      const d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
      const allowed = ['notification', 'wallpaper', 'stickies', 'update', 'aboutEgg', 'loginMessage', 'seasonal', 'tasks', 'weather', 'number', 'games'];
      for (const k of Object.keys(d)) expect(allowed, `unknown field “${k}”`).toContain(k);
      if (d.notification != null) expect(typeof d.notification).toBe('string');
      if (d.wallpaper) { expect(typeof d.wallpaper.id).toBe('string'); expect(typeof d.wallpaper.src).toBe('string'); expect(typeof d.wallpaper.credit, 'daily wallpapers must carry a credit').toBe('string'); }
      for (const s of d.stickies ?? []) { expect(typeof s.id).toBe('string'); expect(typeof s.text).toBe('string'); if (s.color) expect(COLORS).toContain(s.color); }
      for (const t of d.tasks ?? []) { expect(t.name).toMatch(/^[^:/]+$/); expect(typeof t.content).toBe('string'); }
      if (d.update) { expect(typeof d.update.title).toBe('string'); expect(Array.isArray(d.update.notes)).toBe(true); }
      if (d.number != null) expect(Number.isInteger(d.number) && d.number > 0, '“number” is a positive whole number').toBe(true);
      if (d.weather != null) expect(parseWeather(d.weather), `“weather” isn’t understood: ${JSON.stringify(d.weather)}`).not.toBeNull();
      for (const [id, data] of Object.entries(d.games ?? {})) {
        expect(GAME_IDS, `unknown game “${id}”`).toContain(id);
        expect(VALIDATORS[id](data), `${id} puzzle data`).toEqual([]);
      }
    });
  }
});
