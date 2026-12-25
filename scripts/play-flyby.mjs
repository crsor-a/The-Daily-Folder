// Plays Flyby by itself, from the start page to "Save", and takes pictures on the way. It clicks and types what a player would.
//   npm run play:flyby -- [out folder] [address, such as "weather=snow&n=10"]
//   n: which banner to start at (5 is Medium Catch, 10 is Hard Catch, 15 is the way home); leave it out for the very beginning
// Needs `npm run dev` running. In the environment: BASE (http://localhost:5173), W and H (window size, 1280×720), D (picture sharpness), QUALITY (low),
// EVERY (seconds of film between pictures, 4; 0 for none), SKIP (skips each film after this many seconds), LOOK (which banners to photograph, "0,5,10"), TO (stops after this banner), LIMIT (seconds before it gives up, 900).
// The film runs in even steps, so a slow machine shows the same thing as a fast one, only later. While a picture is being taken the clock waits.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const [out = 'play-shots', address = ''] = process.argv.slice(2), env = (k, d) => +(process.env[k] ?? d), EVERY = env('EVERY', 4), SKIP = env('SKIP', 0), LOOK = (process.env.LOOK ?? '0,1,2,3,4,7,10,14').split(',').map(Number), TO = env('TO', 99), LIMIT = env('LIMIT', 900) * 1000, T0 = Date.now(), since = () => `${((Date.now() - T0) / 1000).toFixed(0)}s`;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: env('W', 1280), height: env('H', 720) }, deviceScaleFactor: env('D', 1), reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' }); page.setDefaultTimeout(240_000);
const errors = [], bad = (what) => { errors.push(what); console.log('ERROR', what); };
page.on('pageerror', (e) => bad(String(e.stack ?? e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') bad(m.text().slice(0, 400)); });
await page.addInitScript(() => { const real = performance.now.bind(performance); let lost = 0, since = 0; performance.now = () => (since || real()) - lost; window.__wait = (on) => { if (on && !since) since = real(); else if (!on && since) { lost += real() - since; since = 0; } }; });
await page.goto(`${process.env.BASE ?? 'http://localhost:5173'}/flyby.html?quality=${process.env.QUALITY ?? 'low'}&again&${address}`);
await page.waitForFunction(() => window.__stage && window.__world); console.log(since(), 'open');
await page.evaluate(async () => {
  const w = window.__world; w.pause(); w.start = () => w; window.__film = 0; let was = performance.now();
  // A film runs as fast as it can. A banner is up for fifteen real seconds, so it flies at its real speed
  void (async () => { for (;;) { const now = performance.now(), up = !!document.querySelector('.fb-on-banner'), dt = up ? Math.min(0.1, (now - was) / 1000) : 0.05; if (!window.__hold && dt > 0.001) { was = now; w.t += dt; w.frames.forEach((f) => { try { f(w.t, dt); } catch (e) { console.error(`frame ${e.stack ?? e}`); } }); if (document.querySelector('.fb-on-film')) window.__film += dt; } else if (window.__hold) was = now; await new Promise((f) => setTimeout(f, window.__hold || up ? 20 : 2)); } })();
});
const look = () => page.evaluate(() => { const r = window.__record(); return { ui: /fb-on-(\w+)/.exec(document.querySelector('.fb')?.className ?? '')?.[1], n: r.given?.length ?? -1, up: !!r.up, home: !!r.home, away: !!document.querySelector('.fb-away'), film: +window.__film.toFixed(1), given: r.given }; });
let shots = 0;
const snap = async (name) => {
  await page.evaluate(() => { window.__hold = true; window.__wait(true); for (let i = 0; i < 2; i++) window.__world.step(0.01); }); const file = `${String(shots++).padStart(3, '0')}-${name}.png`;
  for (let k = 0; k < 3; k++) try { await page.screenshot({ path: `${out}/${file}`, timeout: 90_000 }); break; } catch { console.log(`trying ${file} again`); }
  await page.evaluate(() => { window.__hold = false; window.__wait(false); }); console.log(since(), file);
};
const rest = (ms) => page.waitForTimeout(ms), answers = await page.evaluate(async () => { const { useDay } = await import('/src/core/day.ts'), { order } = await import('/src/games/flyby/data.ts'), { accepted } = await import('/src/games/flyby/answers.ts'), s = useDay.getState(); return order(s.today, s.content.games.flyby).map((f) => accepted(f.banner)[0]); });
let was = '', begun = 0, last = -99, done = false;
while (!done && Date.now() - T0 < LIMIT) {
  const s = await look(), now = `${s.ui}/${s.n}${s.away ? '/away' : ''}`; if (now !== was) { console.log(since(), `film ${s.film}`, now); was = now; begun = s.film; last = -99; }
  if (s.n > TO) { done = true; break; }
  if (s.away) { await snap('away'); await page.click('.fb-away .fb-press'); await rest(200); }
  else if (s.ui === 'title') { await rest(300); await snap('title'); await page.click('.fb-title .fb-press'); await rest(1100); }
  else if (s.ui === 'film') { if (SKIP && s.film - begun > SKIP) { await page.click('.fb-skip'); await rest(400); } else if (EVERY && s.film - last >= EVERY) { last = s.film; await snap(`film-${String(Math.round(s.film)).padStart(3, '0')}`); } await rest(60); }
  else if (s.ui === 'banner') {
    // Every fifth one is let go by the button, and every seventh is left until the time runs out
    const seen = LOOK.includes(s.n); if (seen) { await rest(3200); await snap(`banner-${s.n}`); } const how = s.n % 7 === 6 ? 'time' : s.n % 5 === 4 ? 'button' : 'type';
    if (how === 'type') { await page.keyboard.type(answers[s.n] ?? '?', { delay: 15 }); if (seen) await snap(`typed-${s.n}`); await page.keyboard.press('Enter'); } else if (how === 'button') await page.click('.fb-plate .fb-press'); else await page.keyboard.type(answers[s.n] ?? '?', { delay: 15 });
    await page.waitForFunction((n) => (window.__record().given?.length ?? 0) > n, s.n, { polling: 100, timeout: 60_000 }); if (seen) { await rest(500); await snap(`after-${s.n}`); }
  } else if (s.ui === 'end') { await rest(900); await snap('end'); await page.click('.fb-end .fb-press'); await rest(500); await snap('saved'); console.log('handed in:', s.given.map((g) => `${g.text || '—'} ${(g.ms / 1000).toFixed(1)}`).join(' · ')); done = true; }
  else await rest(100);
}
console.log(done ? 'Played to the end' : 'DID NOT FINISH', `in ${since()}, ${shots} pictures in ${out}, ${errors.length} errors`); await browser.close(); process.exit(done && !errors.length ? 0 : 1);
