// Downloads the built-in wallpapers (NASA, public domain; Bliss hill, CC0) from Wikimedia Commons into public/wallpapers.
// Until they are downloaded, both OSes draw their gradient fallbacks.
// Credits live in public/wallpapers/CREDITS.md. Run: node scripts/fetch-wallpapers.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const FILES = [
  { name: 'ISS-44_Purple_Aurora_australis.jpg', out: 'aurora.jpg', crop: null },
  { name: "ISS-45_Aurora_and_Stars_From_the_Space_Station's_JEM_Window.jpg", out: 'aurora-and-stars.jpg', crop: process.env.STARS_CROP ?? null },
  { name: 'Bliss_hill_July_2017.jpg', out: 'bliss.jpg', crop: null }, // GlassPanes default: a different, freely licensed photo of the same hill
];
const url = (name) => { const h = crypto.createHash('md5').update(name).digest('hex'); return `https://upload.wikimedia.org/wikipedia/commons/${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(name)}`; };
fs.mkdirSync('public/wallpapers', { recursive: true });
for (const f of FILES) {
  const raw = `/tmp/${f.out}.orig.jpg`;
  // curl honours HTTPS_PROXY (Node's fetch does not)
  try { execFileSync('curl', ['-sSfL', '-A', 'WallpaperFetch/1.0 (one-off download of three freely licensed images; curl)', '-o', raw, url(f.name)]); }
  catch (e) { console.error(`failed ${f.name}`); process.exitCode = 1; continue; }
  const args = [raw, '-auto-orient'];
  if (f.crop) args.push('-crop', f.crop, '+repage');
  args.push('-resize', '2560x1600>', '-strip', '-quality', '84', `public/wallpapers/${f.out}`);
  execFileSync('convert', args);
  console.log(`saved public/wallpapers/${f.out}`, execFileSync('identify', ['-format', '%wx%h', `public/wallpapers/${f.out}`]).toString());
}
