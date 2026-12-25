// Opens every place made with the Fine Voxel Engine in a real browser, stands at every camera, and says what's wrong with the pictures.
//   npm run voxel                     everything: the showroom's places and every game's
//   npm run voxel -- crawford/dining flat     only these
// Pictures land in dist-voxel/. It runs its own server, so nothing needs to be started first. A graphics card isn't needed either, which is also why it can't tell you the frame rate.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url), { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'dist-voxel'), asked = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const MAX = { room: 120, open: 250, triangles: 500000 };   // draws and triangles an ordinary laptop manages, shadows and reflections included: docs/graphical-style.md
// Halls are looked at once. Finished places are looked at by day, in the rain at night, and with low sun, because each of those is different code.
const DAY = [['day', 'hour=12:30&weather=fair'], ['rain', 'hour=21:30&weather=rain'], ['low-sun', 'hour=15:30&facing=180&weather=clear']];
const conditions = (place) => (['materials', 'furniture', 'small'].includes(place) || place.startsWith('crawford/') ? [['', '']] : DAY);

const rooms = fs.readdirSync(path.join(root, 'src/games')).flatMap((g) => { const f = path.join(root, 'src/games', g, 'scene/show.ts'); if (!fs.existsSync(f)) return []; const dir = path.join(root, 'public', g); return fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith('.bin') && x !== 'land.bin').map((x) => `${g}/${x.slice(0, -4)}`) : []; });
const halls = fs.readdirSync(path.join(root, 'tools/voxel/showroom/baked')).filter((f) => f.endsWith('.bin') && f !== 'case.bin').map((f) => f.slice(0, -4)), known = [...halls, ...rooms];
for (const a of asked) if (!known.includes(a)) { console.error(`There is no baked place called ${a}. There are: ${known.join(', ')}`); process.exit(2); }
const jobs = (asked.length ? asked : known).flatMap((place) => conditions(place).map(([tag, query]) => ({ place, tag, query })));

fs.mkdirSync(out, { recursive: true });
const server = await createServer({ root, server: { port: 5290, strictPort: false, watch: null }, logLevel: 'error' }); await server.listen(); const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let broken = 0, odd = 0;

async function look({ place, tag, query }) {
  const label = tag ? `${place} (${tag})` : place, page = await browser.newPage({ viewport: { width: 960, height: 600 } }), errors = new Set(), lines = []; page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => errors.add(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.add((m.text().match(/ERROR: .*/g) ?? [m.text().slice(0, 300)]).join(' | ')); });
  try {
    await page.goto(`${base}voxel.html?place=${place}&still&plain&quality=low&${query}`); await page.waitForFunction(() => window.__ready); await page.addStyleTag({ content: '#p{display:none!important}' });
    // A place whose cameras live in its game's code (Crawford) is looked at from its middle, all four ways
    const shots = await page.evaluate(() => { const p = window.__place; window.__shots = Object.keys(p.shots).length ? p.shots : Object.fromEntries(['north', 'west', 'south', 'east'].map((n, i) => [n, { at: p.eye.toArray(), turn: [i * 90, -6], fov: 55, wide: 80 }])); return Object.keys(window.__shots); });
    for (const shot of shots) {
      const r = await page.evaluate((name) => {
        const w = window.__world; window.__stand(window.__shots[name]); w.settle(4); const c = document.createElement('canvas'); c.width = 160; c.height = 100; const g = c.getContext('2d'); g.drawImage(w.canvas, 0, 0, 160, 100); const d = g.getImageData(0, 0, 160, 100).data; let black = 0, white = 0, sum = 0;
        for (let i = 0; i < d.length; i += 4) { const y = d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722; sum += y; if (y < 3) black++; if (Math.min(d[i], d[i + 1], d[i + 2]) > 250) white++; }
        const n = d.length / 4, i = w.gl.info.render; return { most: window.__place.kind, calls: i.calls, triangles: i.triangles, black: black / n, white: white / n, mean: sum / n / 255 };
      }, shot);
      await page.screenshot({ path: path.join(out, `${place.replace('/', '-')}${tag ? `-${tag}` : ''}-${shot}.png`) });
      const bad = []; if (r.calls > MAX[r.most]) bad.push(`${r.calls} separate draws (aim for under ${MAX[r.most]})`); if (r.triangles > MAX.triangles) bad.push(`${Math.round(r.triangles / 1000)}k triangles (aim for under ${MAX.triangles / 1000}k)`);
      if (r.black > 0.3) bad.push(`${Math.round(r.black * 100)}% of the picture is pure black`); if (r.white > 0.2) bad.push(`${Math.round(r.white * 100)}% of the picture is burnt out to white`); if (r.mean < 0.03) bad.push('too dark to see'); 
      odd += bad.length; lines.push(`  ${bad.length ? 'LOOK AT' : 'ok     '} ${shot.padEnd(14)} ${String(r.calls).padStart(3)} draws ${String(Math.round(r.triangles / 1000)).padStart(4)}k triangles  brightness ${r.mean.toFixed(2)}${bad.length ? `: ${bad.join('; ')}` : ''}`);
    }
  } catch (e) { errors.add(String(e.message ?? e).split('\n')[0]); }
  await page.close(); for (const e of errors) lines.push(`  BROKEN  ${e}`); broken += errors.size; console.log([label, ...lines].join('\n'));
}
await Promise.all(Array.from({ length: 2 }, async () => { for (let j; (j = jobs.shift()); ) await look(j); }));   // two at a time: more only fight over the processor
await browser.close(); await server.close(); console.log(`\n${broken ? `${broken} broken` : 'Nothing broken'}, ${odd} to look at. Pictures are in dist-voxel/.`); process.exit(broken ? 1 : 0);
