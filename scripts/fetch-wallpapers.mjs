// Downloads the built-in wallpapers (NASA, public domain) from Wikimedia Commons into public/wallpapers.
// Credits live in public/wallpapers/CREDITS.md. Run: node scripts/fetch-wallpapers.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const FILES = [
  { name: 'ISS-44_Purple_Aurora_australis.jpg', out: 'aurora.jpg', crop: null },
  { name: "ISS-45_Aurora_and_Stars_From_the_Space_Station's_JEM_Window.jpg", out: 'aurora-and-stars.jpg', crop: process.env.STARS_CROP ?? null },
];
const url = (name) => { const h = crypto.createHash('md5').update(name).digest('hex'); return `https://upload.wikimedia.org/wikipedia/commons/${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(name)}`; };
fs.mkdirSync('public/wallpapers', { recursive: true });
for (const f of FILES) {
  const res = await fetch(url(f.name), { headers: { 'User-Agent': 'TheDailyFolder-build/1.0' } });
  if (!res.ok) { console.error(`failed ${f.name}: ${res.status}`); process.exitCode = 1; continue; }
  const raw = `/tmp/${f.out}.orig.jpg`;
  fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
  const args = [raw, '-auto-orient'];
  if (f.crop) args.push('-crop', f.crop, '+repage');
  args.push('-resize', '2560x1600>', '-strip', '-quality', '84', `public/wallpapers/${f.out}`);
  execFileSync('convert', args);
  console.log(`saved public/wallpapers/${f.out}`, execFileSync('identify', ['-format', '%wx%h', `public/wallpapers/${f.out}`]).toString());
}
