// Visual regression: screenshots of every major Fruit X and GlassPanes RT surface, compared with tests/visual/baseline.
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
// ONLY=fruitx or ONLY=glasspanes runs one computer, so the two halves can run side by side.
const ONLY = process.env.ONLY;
const BASE = 'tests/visual/baseline', DIFF = 'tests/visual/__diff__';
fs.mkdirSync(BASE, { recursive: true }); fs.mkdirSync(DIFF, { recursive: true });

const FIXED = new Date(2026, 11, 18, 16, 12, 0).getTime();
const browser = await chromium.launch();
let page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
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
// Crawford's picture is live 3D and never the same twice, so only what's laid over it is compared.
// Gavel's picture is live 3D too, so only its pages and words are compared. The paper under them is part of the picture, so they get a plain sheet instead
const openGavel = async (open) => {
  await page.evaluate(async () => { const { useWM } = await import('/src/wm/wm.ts'), st = useWM.getState(); st.wins.filter((w) => /game-crawford$/.test(w.type)).forEach((w) => st.destroy(w.id)); });
  const was = page.url(); await page.evaluate(() => { const u = new window.URL(location.href); u.searchParams.set('quality', 'low'); history.replaceState(null, '', u); });
  await page.addStyleTag({ content: '.gv .world canvas{visibility:hidden!important}.gv .gv-paper{mix-blend-mode:normal!important;background:var(--paper)!important}' });
  await open(); await page.waitForSelector('.gv-title .gv-press', { timeout: 180000 }); await page.waitForTimeout(600); await page.evaluate((u) => history.replaceState(null, '', u), was);
};
const gavelTo = (ui) => page.waitForFunction((k) => { if (document.querySelector(`.gv-on-${k}`)) return true; window.__stage?.skip(); return false; }, ui, { timeout: 180000, polling: 400 });
// The hidden picture still draws, and can keep a slow computer too busy to take a screenshot. Hold it still first
const holdGavel = () => page.evaluate(() => { window.__world?.pause(); });
// Flyby's lake is live 3D as well: only its bars, its plate and its pages are compared, over plain green
const openFlyby = async (open) => {
  await page.evaluate(async () => { const { useWM } = await import('/src/wm/wm.ts'), st = useWM.getState(); st.wins.filter((w) => /game-gavel$/.test(w.type)).forEach((w) => st.destroy(w.id)); });
  const was = page.url(); await page.evaluate(() => { const u = new window.URL(location.href); u.searchParams.set('quality', 'low'); history.replaceState(null, '', u); });
  await page.addStyleTag({ content: '.fb .world-picture canvas{visibility:hidden!important}.fb .fb-lids{display:none!important}' });
  await open(); await page.waitForSelector('.fb-title .fb-press', { timeout: 180000 }); await page.waitForTimeout(1200); await page.evaluate((u) => history.replaceState(null, '', u), was);
};
const openCrawford = async (open) => {
  const was = page.url(); await page.evaluate(() => { const u = new window.URL(location.href); u.searchParams.set('quality', 'low'); history.replaceState(null, '', u); });
  await open(); await page.waitForSelector('.cf-title', { timeout: 180000 }); await page.evaluate((u) => history.replaceState(null, '', u), was);
  await page.addStyleTag({ content: '.cf .world canvas{visibility:hidden!important}' });
};
const menu = async (title, ...items) => {
  await page.click(`.menubar-title:text-is("${title}")`);
  for (const it of items) { await page.hover(`.menu .menu-item:has(.menu-label:text-is("${it}"))`); await page.waitForTimeout(250); }
  await page.click(`.menu .menu-item:has(.menu-label:text-is("${items[items.length - 1]}"))`);
  await page.waitForTimeout(400);
};

if (ONLY !== 'glasspanes') {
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
// Sorts (reduced motion keeps the braid still and skips the intro, so the picture is stable)
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.evaluate(async () => { const m = await import('/src/shells/fruitx/system/actions.ts'); m.openNode('tasks', { newWindow: true }); });
await page.waitForTimeout(600);
await page.dblclick('.type-seeker .file-icon:has-text("Sorts.sort")'); await page.waitForTimeout(1500); await snap('16-sorts');
await page.click('.sx-btn'); await page.waitForTimeout(900); await snap('17-sorts-ready');
await page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Chesser.chsr');
  (await import('/src/shells/fruitx/system/actions.ts')).openNode(t.id);
});
await page.waitForTimeout(1500); await snap('18-chesser-start');
await page.click('.cz-btn-primary'); await page.waitForTimeout(700);
await page.click('.cz-sq[data-sq="a8"]'); await page.waitForTimeout(300); await snap('19-chesser-board');
await page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Autocomplete.acmp');
  (await import('/src/shells/fruitx/system/actions.ts')).openNode(t.id);
});
await page.waitForTimeout(1500); await snap('20-autocomplete-start');
await page.click('.ac-btn-primary'); await page.waitForTimeout(600); await snap('21-autocomplete-warmup');
await page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Pretenses.prtn');
  (await import('/src/shells/fruitx/system/actions.ts')).openNode(t.id);
});
await page.waitForTimeout(1500); await snap('22-pretenses-lobby');
await page.click('.pt-card-label .pt-btn'); await page.waitForTimeout(500); await page.click('.pt-line:nth-child(3)'); await page.waitForTimeout(200); await snap('23-pretenses-round');
await openCrawford(() => page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Crawford.crfd');
  (await import('/src/shells/fruitx/system/actions.ts')).openNode(t.id);
}));
await snap('24-crawford-title');
await page.click('.cf-title .cf-btn'); const skipTo = (ui) => page.waitForFunction((k) => { if (document.querySelector(`.cf-is-${k}`)) return true; window.__stage?.reel.skip(); return false; }, ui, { timeout: 180000, polling: 400 });
await skipTo('desk'); await snap('25-crawford-desk'); await page.click('.cf-reply'); await page.click('.cf-reply'); await skipTo('tablet'); await page.waitForTimeout(1500); await snap('26-crawford-tablet');
await openGavel(() => page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Gavel.gvl');
  (await import('/src/shells/fruitx/system/actions.ts')).openNode(t.id);
}));
await snap('27-gavel-title');
await page.click('.gv-title .gv-press'); await gavelTo('folder'); await holdGavel(); await snap('28-gavel-cover');
await page.click('.gv-paper .gv-btn'); await page.waitForTimeout(150); await page.evaluate(() => { document.querySelectorAll('.gv-clock').forEach((e) => { e.style.visibility = 'hidden'; }); }); await snap('29-gavel-folder');
await openFlyby(() => page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Flyby.flby');
  (await import('/src/shells/fruitx/system/actions.ts')).openNode(t.id);
}));
await snap('30-flyby-title');
await page.click('.fb-title .fb-press'); await page.waitForFunction(() => { if (document.querySelector('.fb-on-wait')) return true; window.__stage?.skip(); return false; }, undefined, { timeout: 180000, polling: 400 }); await page.evaluate(() => { window.__world?.pause(); }); await page.waitForTimeout(900); await snap('31-flyby-dock');
await page.emulateMedia({ reducedMotion: 'no-preference' });

}

// ---------- GlassPanes RT ----------
if (ONLY !== 'fruitx') {
const gpUrl = URL + (URL.includes('?') ? '&' : '?') + 'os=glasspanes';
await page.goto(gpUrl);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('.power-button');
await snap('gp-01-power');
await page.click('.power-button'); await page.waitForTimeout(600); await snap('gp-02-boot');
await page.waitForTimeout(3000); await snap('gp-03-setup');
await page.click('.gp-btn.default'); await page.fill('.gp-window input.gp-field', 'Robin');
await page.click('.gp-btn.default'); await page.click('.gp-btn.default'); await page.click('.gp-btn:text-is("Finish")');
await page.waitForTimeout(2500);
if (await page.$('.gp-user-tile')) { await page.click('.gp-user-tile'); }
await page.waitForSelector('.gp-taskbar'); await page.waitForTimeout(1500);
await page.addStyleTag({ content: '.gp-balloon{display:none!important}' });
await snap('gp-04-desktop');
await page.click('.gp-start'); await page.waitForTimeout(300); await snap('gp-05-start-menu');
await page.hover('.gp-sm-allprog'); await page.waitForTimeout(900); await snap('gp-06-all-programs');
await page.keyboard.press('Escape'); await page.click('.gp-desktop', { position: { x: 640, y: 500 } });
await page.dblclick('.gp-icon:has-text("My Computer")'); await page.waitForTimeout(700); await snap('gp-07-my-computer');
await page.dblclick('.gp-ex-item:has-text("Local Disk")'); await page.waitForTimeout(400);
await page.dblclick('.gp-ex-item:has-text("Tasks")'); await page.waitForTimeout(400);
await page.click('.gp-menubar-title:has-text("View")'); await page.click('.menu .menu-item:has-text("Details")'); await page.waitForTimeout(300); await snap('gp-08-explorer-details');
await page.click('.gp-menubar-title:has-text("File")'); await page.waitForTimeout(250); await snap('gp-09-explorer-file-menu'); await page.keyboard.press('Escape');
await page.dblclick('.gp-details tbody tr:has-text("Read Me")'); await page.waitForTimeout(900); await snap('gp-10-scratchpad');
await page.keyboard.press('Control+f'); await page.waitForTimeout(300); await snap('gp-11-find'); await page.click('.gp-btn:has-text("Cancel")');
await page.click('.gp-start'); await page.click('.gp-sm-item:has-text("Internet")'); await page.waitForTimeout(2200); await snap('gp-12-ruminator');
await page.click('.gp-start'); await page.click('.gp-sm-item:has-text("Command Panel")'); await page.waitForTimeout(900); await snap('gp-13-command-panel');
await page.click('.gp-cp-catlink:has-text("Appearance")'); await page.click('.gp-cp-icon:has-text("Display")'); await page.waitForTimeout(400);
await page.click('.gp-tab:has-text("Appearance")'); await page.waitForTimeout(200); await snap('gp-14-display-properties'); await page.click('.gp-btn:has-text("Cancel")');
await page.click('.gp-tp-link:has-text("Classic View")'); await page.dblclick('.gp-cp-classic .gp-ex-item:has-text("System")'); await page.waitForTimeout(300); await snap('gp-15-system-properties'); await page.click('.gp-btn:has-text("Cancel")');
await page.keyboard.press('Control+Shift+Escape'); await page.waitForTimeout(700); await snap('gp-16-task-manager');
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.evaluate(async () => { const m = await import('/src/shells/glasspanes/system/gpActions.ts'); m.gpOpenNode('games', { newWindow: true }); });
await page.waitForTimeout(600);
await page.dblclick('.gp-ex-item:has-text("Sorts")'); await page.waitForTimeout(900);
await page.dblclick('.gp-fl-name:has-text("Sorts")'); await page.waitForTimeout(1500); await snap('gp-16b-sorts');
await page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Chesser.chsr');
  (await import('/src/shells/glasspanes/system/gpActions.ts')).gpOpenNode(t.id);
});
await page.waitForTimeout(1500); await snap('gp-16c-chesser');
await page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Autocomplete.acmp');
  (await import('/src/shells/glasspanes/system/gpActions.ts')).gpOpenNode(t.id);
});
await page.waitForTimeout(1500); await snap('gp-16d-autocomplete');
await page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Pretenses.prtn');
  (await import('/src/shells/glasspanes/system/gpActions.ts')).gpOpenNode(t.id);
});
await page.waitForTimeout(1500); await snap('gp-16e-pretenses');
await openCrawford(() => page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Crawford.crfd');
  (await import('/src/shells/glasspanes/system/gpActions.ts')).gpOpenNode(t.id);
}));
await snap('gp-16f-crawford');
await openGavel(() => page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Gavel.gvl');
  (await import('/src/shells/glasspanes/system/gpActions.ts')).gpOpenNode(t.id);
}));
await holdGavel(); await snap('gp-16g-gavel');
await openFlyby(() => page.evaluate(async () => {
  const { useFS, childrenOf } = await import('/src/core/fs.ts');
  const t = childrenOf(useFS.getState().nodes, 'tasks').find((n) => n.name === 'Flyby.flby');
  (await import('/src/shells/glasspanes/system/gpActions.ts')).gpOpenNode(t.id);
}));
await page.evaluate(() => { window.__world?.pause(); }); await snap('gp-16h-flyby');
await page.evaluate(async () => { const { useWM } = await import('/src/wm/wm.ts'); const st = useWM.getState(); st.wins.filter((w) => w.type === 'gp-game-sorts' || w.type === 'gp-game-chesser' || w.type === 'gp-game-autocomplete' || w.type === 'gp-game-pretenses' || w.type === 'gp-game-crawford' || w.type === 'gp-game-gavel' || w.type === 'gp-game-flyby' || (w.type === 'gp-explorer' && w.props.folder === 'games')).forEach((w) => st.destroy(w.id)); const tm = useWM.getState().wins.find((w) => w.type === 'gp-taskmgr'); if (tm) useWM.getState().focus(tm.id); });
await page.emulateMedia({ reducedMotion: 'no-preference' });
await page.waitForTimeout(300);
await page.click('.gp-start'); await page.click('.gp-sm-foot button:has-text("Turn Off")'); await page.waitForTimeout(1600); await snap('gp-17-turn-off');
await page.click('.gp-endbox-foot .gp-btn'); await page.waitForTimeout(300);
await page.click('.gp-start'); await page.click('.gp-sm-foot button:has-text("Log Off")'); await page.waitForTimeout(1200);
await page.click('.gp-endbox-body button'); await page.waitForTimeout(2600); await snap('gp-18-welcome');
}
await browser.close();

let failed = 0;
for (const [n, r] of results) { console.log(`${r.padEnd(16)} ${n}`); if (r.startsWith('CHANGED')) failed++; }
if (failed) { console.log(`\n${failed} screenshot(s) changed — see ${DIFF}. Run npm run visual:update to accept.`); process.exit(1); }
