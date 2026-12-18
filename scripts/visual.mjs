// Visual regression: screenshots of every major Fruit X surface, compared with tests/visual/baseline.
// Usage: start the dev server (npm run dev), then `npm run visual` (compare) or `npm run visual:update`.
// Uses the Playwright that ships with your environment (`npx playwright install chromium` elsewhere).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const URL = process.env.FRUITX_URL ?? 'http://localhost:5173/';
const UPDATE = process.argv.includes('--update');
const BASE = 'tests/visual/baseline', DIFF = 'tests/visual/__diff__';
fs.mkdirSync(BASE, { recursive: true }); fs.mkdirSync(DIFF, { recursive: true });

const FIXED = new Date(2026, 11, 18, 16, 12, 0).getTime();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
await page.addInitScript((t) => {
  const D = Date; const off = t - D.now();
  // eslint-disable-next-line no-global-assign
  Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])); } static now() { return D.now() + off; } };
}, FIXED);
page.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')));
const css = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';

const results = [];
async function snap(name) {
  await page.addStyleTag({ content: css });
  await page.waitForTimeout(250);
  const buf = await page.screenshot();
  const file = path.join(BASE, `${name}.png`);
  if (UPDATE || !fs.existsSync(file)) { fs.writeFileSync(file, buf); results.push([name, 'written']); return; }
  const a = PNG.sync.read(fs.readFileSync(file)), b = PNG.sync.read(buf);
  const diff = new PNG({ width: a.width, height: a.height });
  const n = a.width === b.width && a.height === b.height ? pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 }) : -1;
  const ratio = n < 0 ? 1 : n / (a.width * a.height);
  if (ratio > 0.002) { fs.writeFileSync(path.join(DIFF, `${name}.png`), n < 0 ? buf : PNG.sync.write(diff)); results.push([name, `CHANGED ${(ratio * 100).toFixed(2)}%`]); }
  else results.push([name, 'ok']);
}
const menu = async (title, ...items) => {
  await page.click(`.menubar-title:text-is("${title}")`);
  for (const it of items) { await page.hover(`.menu .menu-item:has(.menu-label:text-is("${it}"))`); await page.waitForTimeout(250); }
  await page.click(`.menu .menu-item:has(.menu-label:text-is("${items[items.length - 1]}"))`);
  await page.waitForTimeout(400);
};

await page.goto(URL);
await page.evaluate(() => localStorage.clear());
await page.reload();
await snap('01-power');
await page.click('.power-button'); await page.waitForTimeout(500); await snap('02-boot');
await page.waitForTimeout(2200); await snap('03-setup-welcome');
await page.click('.btn.default'); await page.fill('.setup-page input', 'Tabby'); await snap('04-setup-account');
await page.click('.btn.default'); await page.click('.btn.default'); await page.click('.btn.default');
await page.waitForTimeout(2500);
await page.addStyleTag({ content: '.notifications{display:none!important}' });
await snap('05-desktop');
await page.click('.menubar-title.fruit'); await snap('06-fruit-menu'); await page.keyboard.press('Escape');
await page.dblclick('.desktop-icons .file-icon'); await page.waitForTimeout(500); await snap('07-seeker-icons');
await menu('View', 'as List'); await snap('08-seeker-list');
await menu('View', 'as Columns'); await snap('09-seeker-columns');
await page.click('.type-seeker .tl.close');
await page.click('.dock-item:nth-child(3)'); await page.waitForTimeout(1200); await snap('10-intext');
await menu('InText', 'Quit InText'); await page.waitForTimeout(300);
await page.click('.dock-item:nth-child(2)'); await page.waitForTimeout(1800); await snap('11-sahara');
await menu('Sahara', 'Quit Sahara'); await page.waitForTimeout(300);
await page.click('.dock-item:nth-child(4)'); await page.waitForTimeout(1200); await snap('12-sysprefs');
for (const pane of ['appearance', 'wallpaper', 'accounts', 'startup', 'about', 'seeker', 'intext', 'sahara']) {
  await page.click('.tbtn:has-text("Show All")'); await page.waitForTimeout(350);
  await page.click(`[data-pane="${pane}"]`); await page.waitForTimeout(450); await snap(`13-pane-${pane}`);
}
await menu('System Configuration', 'Quit System Configuration');
await page.click('.menubar-title.fruit'); await page.click('.menu-item:has-text("About My Fruit")'); await page.waitForTimeout(400); await snap('14-about-my-fruit');
await page.click('.type-about-fruit .tl.close');
await page.keyboard.press('Alt+Space'); await page.keyboard.type('read'); await page.waitForTimeout(300); await snap('15-spotlight');
await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
await browser.close();

let failed = 0;
for (const [n, r] of results) { console.log(`${r.padEnd(16)} ${n}`); if (r.startsWith('CHANGED')) failed++; }
if (failed) { console.log(`\n${failed} screenshot(s) changed — see ${DIFF}. Run npm run visual:update to accept.`); process.exit(1); }
