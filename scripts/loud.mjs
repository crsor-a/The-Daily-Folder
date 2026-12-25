// Listens to a game's sounds for somebody who can't: renders each one as fast as the computer can and says how loud it is.
//   npm run loud                 every sound in Gavel and Flyby, their places, and the weather around them
//   npm run loud -- gavel rain   only those with these words in their name ("lake" is all of Flyby)
// Loudness is in LUFS, the scale broadcasters use: 10 higher sounds about twice as loud. Fails if anything clips, or if anything in Gavel is as loud as the gavel. It doesn't say whether a sound is any good.
import path from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url), { chromium } = require('playwright'), root = path.resolve(import.meta.dirname, '..'), asked = process.argv.slice(2).filter((a) => !a.startsWith('-'));
/** Each sound where the game plays it, as loud as it's played there. */
const SOUNDS = [['page', 'office'], ['drop', 'office'], ['folder', 'office', 0.6], ['barge', 'office'], ['door', 'office'], ['doorShut', 'office', 0.7], ['great', 'street', 0.8], ['great', 'hall', 0.6], ['rush', 'street'], ['lift', 'wing'], ['gate', 'wing'], ['gateShut', 'wing'], ['buzz', 'wing'], ['keys', 'cell'], ['cuffs', 'cell', 0.7], ['chair', 'court', 0.5], ['flash', 'court', 0.7], ['gavel', 'court'], ['gasp', 'court'], ['cheer', 'court'], ['dismay', 'court', 0.8], ['rise', 'court', 0.7], ['stamp', 'wing'], ['bell', 'street', 0.5], ['say', 'court', 0.5], ['tap', 'glass']];
const jobs = [
  ...SOUNDS.map(([sound, room, much = 1]) => ({ name: `${sound} (${room})`, secs: 6, sound, room, much })),
  ...['street', 'office', 'glass', 'wing', 'cell', 'hall', 'court'].map((room) => ({ name: `room: ${room}`, secs: 12, room, from: 3 })),
  ...['overcast', 'rain', 'downpour', 'thunderstorm', 'blizzard', 'windy'].flatMap((weather) => [false, true].map((inside) => ({ name: `${weather}, ${inside ? 'indoors' : 'outdoors'}`, secs: 10, weather, inside, from: 2 }))),
  ...[false, true].map((inside) => ({ name: `thunder overhead, ${inside ? 'indoors' : 'outdoors'}`, secs: 10, weather: 'thunderstorm', thunder: true, inside, from: 2 })),
  ...['key', 'lock', 'tick', 'press', 'cast', 'plop', 'splash', 'bite', 'latch', 'door', 'boot', 'set', 'creak', 'gasp'].map((fly) => ({ name: `${fly} (lake)`, secs: 6, fly })),
  ...['wood', 'gravel', 'snow', 'earth'].map((step) => ({ name: `steps on ${step} (lake)`, secs: 6, step })),
  ...[['morning', { night: 0, warm: 0.8, hour: 8 }], ['midnight', { night: 1, warm: 0.8, hour: 0 }], ['winter', { night: 0, warm: 0.1, hour: 9, ice: 1 }]].map(([name, air]) => ({ name: `quiet, ${name} (lake)`, secs: 20, air, from: 3 })),
  { name: 'a banner going by (lake)', secs: 20, planes: 1, from: 1 }, { name: 'the swarm (lake)', secs: 20, planes: 40, from: 1 }, { name: 'the car (lake)', secs: 12, drive: true, from: 1 },
  { name: 'the ruling, in a storm', secs: 9, room: 'court', weather: 'thunderstorm', inside: true, ruling: true, from: 2 },
].filter((j) => !asked.length || j.name === 'gavel (court)' || asked.some((a) => j.name.includes(a)));

const server = await createServer({ root, server: { port: 5291, strictPort: false, watch: null }, logLevel: 'error' }); await server.listen(); const base = server.resolvedUrls.local[0], browser = await chromium.launch(), heard = new Map();
const listen = async (job) => {
  const page = await browser.newPage(); await page.route('**/quiet.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await page.goto(`${base}quiet.html`);
  const got = await page.evaluate(async (j) => {
    // The same luck every time
    let n = 4; Math.random = () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const rate = 48000, c = new OfflineAudioContext(2, rate * j.secs, rate), go = c.resume.bind(c), clocks = [], due = []; Object.defineProperty(c, 'state', { get: () => 'running' }); c.resume = () => Promise.resolve(); window.AudioContext = function () { return c; }; window.setInterval = (f, ms) => { clocks.push([f, ms / 1000]); return 1; };
    const { Sound } = await import('/src/games/gavel/scene/sound.ts'), { Ambience } = await import('/src/world/ambience.ts'), { WEATHER } = await import('/src/world/conditions.ts'), at = (t, f) => due.push([t, f]);
    if (j.room) { const s = new Sound(() => true); s.room(j.room); if (j.sound) at(1, () => s.play(j.sound, j.much)); if (j.ruling) { s.people(0.05); at(3, () => { s.play('gavel'); s.play('flash', 0.7); }); at(3.75, () => { s.play('gasp'); s.people(4, 0.5); }); at(4.1, () => { s.play('cheer'); s.play('dismay', 0.8); }); } }
    if (j.fly || j.step || j.air || j.planes || j.drive) {
      const { Sound: Lake } = await import('/src/games/flyby/scene/sound.ts'), T = await import('/node_modules/.vite/deps/three.js'), s = new Lake(() => true), eye = new T.PerspectiveCamera(); eye.position.set(0.6, 1.4, 0.1); eye.updateMatrixWorld(); if (j.air) s.air = { rough: 0, ice: 0, ...j.air }; else s.near = 0; s.play('key', 0);
      if (j.fly) at(1, () => s.play(j.fly)); if (j.step) for (let k = 0; k < 8; k++) at(1 + k * 0.5, () => s.step(j.step, 1));
      // One flies past as the banners do, 90 metres off. The swarm goes over everybody's heads
      if (j.planes) { const all = Array.from({ length: j.planes }, (_, i) => ({ at: new T.Vector3(), power: 0.8, own: (i * 0.618) % 1, shown: true, wait: j.planes > 1 ? 1 + 12 * Math.random() : 0, x: Math.random() * 240 - 120, y: 35 + Math.random() * 90 })); for (let t = 0; t < j.secs; t += 0.05) at(t, () => { for (const m of all) if (j.planes > 1) { m.at.set(m.x, m.y, 500 - 85 * (t - m.wait)); m.shown = Math.abs(m.at.z) < 900; } else m.at.set(150 - 15 * t, 26, -90); s.engines(all, eye, 0.05, j.planes > 1 ? Math.max(0, 1 - Math.abs(t - 8) / 6) : 0); }); }
      if (j.drive) { const P = new T.Vector3(); for (let t = 0; t < j.secs; t += 0.05) at(t, () => s.car(P.set(-60 + 10 * t, 0, -18), 10, true, eye)); }
    }
    if (j.weather) { const a = new Ambience(() => true); a.inside = j.inside; a.storm = 0.5; for (let t = 0; t < j.secs; t += 0.1) at(t, () => a.tick(WEATHER[j.weather], 0.6 + 0.4 * Math.sin(t), 0, 0.1)); if (j.thunder) at(3, () => a.thunder(0.2)); }
    const run = (t) => { for (const e of due) if (!e[2] && e[0] <= t + 1e-6) { e[2] = 1; e[1](); } }; run(0); for (let k = 1; k * 0.05 < j.secs - 0.05; k++) { const t = k * 0.05; c.suspend(t).then(() => { run(t); for (const [f, s] of clocks) if (Math.abs(t / s - Math.round(t / s)) < 1e-6) f(); void go(); }); }
    const all = await c.startRendering(), from = Math.floor((j.from ?? 0.9) * rate); let peak = 0; const sum = new Float64Array(all.length - from + 1);
    // How an ear weighs it: ITU-R BS.1770, whose numbers are for 48,000 samples a second
    for (let ch = 0; ch < 2; ch++) { let x = all.getChannelData(ch); for (const [b, a] of [[[1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]], [[1, -2, 1], [-1.99004745483398, 0.99007225036621]]]) { const y = new Float64Array(x.length); for (let i = 0; i < x.length; i++) y[i] = b[0] * x[i] + b[1] * (x[i - 1] ?? 0) + b[2] * (x[i - 2] ?? 0) - a[0] * (y[i - 1] ?? 0) - a[1] * (y[i - 2] ?? 0); x = y; } const raw = all.getChannelData(ch); for (let i = from; i < raw.length; i++) { peak = Math.max(peak, Math.abs(raw[i])); sum[i - from + 1] += x[i] * x[i]; } }
    for (let i = 1; i < sum.length; i++) sum[i] += sum[i - 1]; const loudest = (s) => { const n = Math.floor(s * rate); let m = 0; for (let i = n; i < sum.length; i += 48) m = Math.max(m, sum[i] - sum[i - n]); return -0.691 + 10 * Math.log10(m / n + 1e-12); };
    return { peak: 20 * Math.log10(peak + 1e-9), blow: loudest(0.05), long: loudest(0.4) };
  }, job); await page.close(); heard.set(job.name, got);
};
const queue = jobs.slice(); await Promise.all([0, 1, 2].map(async () => { for (let j; (j = queue.shift()); ) await listen(j); })); await browser.close(); await server.close();
console.log(`${''.padEnd(30)}${'peak'.padStart(8)}${'a blow'.padStart(8)}${'steady'.padStart(8)}`); let bad = 0; const top = heard.get('gavel (court)').blow;
for (const j of jobs) { const h = heard.get(j.name), wrong = [h.peak > -1 && 'clips, or nearly', j.name !== 'gavel (court)' && !j.ruling && !j.name.endsWith('(lake)') && h.blow > top - 2 && 'as loud as the gavel'].filter(Boolean); bad += wrong.length ? 1 : 0; console.log(`${j.name.padEnd(30)}${h.peak.toFixed(1).padStart(8)}${h.blow.toFixed(1).padStart(8)}${h.long.toFixed(1).padStart(8)}${wrong.length ? `   ${wrong.join(', ').toUpperCase()}` : ''}`); }
if (bad) { console.error(`\n${bad} to look at.`); process.exit(1); }
