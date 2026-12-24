// Plays Gavel by itself, from the start page to "Court is adjourned", and takes pictures on the way. It clicks what a player would click.
//   npm run play -- <case> guilty|innocent [step] [out folder]
//   step: where to start (info, acts, night, hearing, ruling…); leave it out, or write "start", for the very beginning
// Needs `npm run dev` running. In the environment: BASE (http://localhost:5173), W and H (window size, 1280×720), D (picture sharpness),
// QUALITY (low), EVERY (seconds of film between pictures, 4), READ (pages to read, 3), ASK (which three Actions, "0,1,2"), LIMIT (seconds before it gives up, 900).
// The film runs in even steps, so a slow machine shows the same thing as a fast one, only later. The clock you read by is the real one.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const [id = 'voss', ruling = 'guilty', step = 'start', out = 'play-shots'] = process.argv.slice(2), env = (k, d) => +(process.env[k] ?? d);
const BASE = process.env.BASE ?? 'http://localhost:5173', EVERY = env('EVERY', 4), READ = env('READ', 3), LIMIT = env('LIMIT', 900) * 1000, T0 = Date.now(), since = () => `${((Date.now() - T0) / 1000).toFixed(0)}s`;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: env('W', 1280), height: env('H', 720) }, deviceScaleFactor: env('D', 1) }); page.setDefaultTimeout(120_000);
const errors = [], bad = (what) => { errors.push(what); console.log('ERROR', what); };
page.on('pageerror', (e) => bad(String(e.stack ?? e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') bad(m.text().slice(0, 300)); });
await page.goto(`${BASE}/gavel.html?quality=${process.env.QUALITY ?? 'low'}&case=${id}&${step === 'start' ? 'again' : `at=${step}&n=0${ruling === 'innocent' ? '&innocent' : ''}`}`);
await page.waitForFunction(() => window.__stage && window.__world);
await page.evaluate(async () => {
  const w = window.__world; w.pause(); w.start = () => w; window.__film = 0;
  void (async () => { for (;;) { if (!window.__hold) { w.t += 0.05; w.frames.forEach((f) => { try { f(w.t, 0.05); } catch (e) { console.error(`frame ${e.stack ?? e}`); } }); if (document.querySelector('.gv-on-film')) window.__film += 0.05; } await new Promise((f) => setTimeout(f, window.__hold ? 20 : 3)); } })();
});

const look = () => page.evaluate(() => {
  const q = (s) => document.querySelector(s), r = window.__record();
  return { ui: /gv-on-(\w+)/.exec(q('.gv')?.className ?? '')?.[1], step: r.step ?? 'file', beat: `${r.cut}/${r.acted}/${r.heard}`, dark: !!q('.gv-dark.is-on'), away: !!q('.gv-away'), film: +window.__film.toFixed(1) };
});
let shots = 0;
const snap = async (name) => {
  await page.evaluate(() => { window.__hold = true; for (let i = 0; i < 2; i++) window.__world.step(0.02); });
  const file = `${String(shots++).padStart(2, '0')}-${name}.png`;
  for (let k = 0; k < 3; k++) try { await page.screenshot({ path: `${out}/${file}`, timeout: 90_000 }); break; } catch { console.log(`trying ${file} again`); }
  await page.evaluate(() => { window.__hold = false; }); console.log(since(), file);
};
const click = (what, timeout = 8000) => (typeof what === 'string' ? page.locator(what).first() : what).click({ timeout }).then(() => true, (e) => { console.log('could not click', String(e).split('\n')[0]); return false; });
const rest = (ms) => page.waitForTimeout(ms);

/** What a player does with each page of the folder. */
const folder = {
  async file() { await snap('cover'); await click('.gv-btn'); },
  async info() {
    const tabs = page.locator('.gv-paper button:not(.gv-btn):not(.gv-shut)');
    if (read < READ) { await click(tabs.nth((read * 5 + 1) % (await tabs.count())), 4000); await rest(200); await snap(`page-${read++}`); } else { await click('.gv-shut'); await click('.gv-shut'); }
  },
  async queue() { for (const i of (process.env.ASK ?? '0,1,2').split(',')) await click(page.locator('[aria-pressed]').nth(+i), 4000); await snap('queue'); await click('.gv-btn'); },
  async acts() { await snap('evidence'); await click('.gv-btn'); },
  async ruling() {
    await snap('order'); await click(`[role=radio]:has-text("${ruling === 'guilty' ? 'Guilty' : 'Not guilty'}")`); await rest(300);
    await click(ruling === 'guilty' ? '[role=checkbox]' : page.locator('[role=radio]').nth(3), 4000); await rest(300); await snap('order-marked'); await click('.is-sign'); await click('.is-sign');
  },
};
let was = '', last = -99, lines = 0, read = 0, turns = 0, done = false;
while (!done && Date.now() - T0 < LIMIT) {
  const s = await look(), now = `${s.step}/${s.ui}/${s.beat}`; if (now !== was) { console.log(since(), `film ${s.film}`, now); was = now; last = -99; lines = 0; }
  if (s.away) { await page.locator('.gv-away .gv-press').click({ timeout: 1500 }).catch(() => {}); await rest(300); }
  else if (s.dark) await rest(150);
  else if (s.ui === 'film') { if (s.film - last >= EVERY) { last = s.film; await snap(`${s.step}-film`); } await rest(80); }
  else if (s.ui === 'title') { await rest(300); await snap('title'); await click('.gv-title .gv-press'); await rest(400); }
  else if (s.ui === 'talk') {
    if (lines === 0 || lines === 4) { await rest(900); await snap(`${s.step}-talk`); } lines++;
    await page.locator('.gv-reply button').first().click({ timeout: 1200 }).catch(() => page.locator('.gv-talk').click({ timeout: 1500 }).catch(() => {})); await rest(60);
  } else if (s.ui === 'strike') { await rest(500); await snap('strike'); await click('.gv-strike'); }
  else if (s.ui === 'end') { await snap('end'); await click('.gv-end .gv-press'); await rest(500); await snap('saved'); done = true; }
  else if (s.ui === 'folder' && folder[s.step]) { await rest(500); await folder[s.step](); await rest(400); if (++turns > 60) { await snap('stuck'); break; } }
  else await rest(200);
}
console.log(done ? 'Played to the end' : 'DID NOT FINISH', `in ${since()}, ${shots} pictures in ${out}, ${errors.length} errors`); await browser.close(); process.exit(done && !errors.length ? 0 : 1);
