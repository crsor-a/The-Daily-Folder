// Packs the Yale Bright Star Catalogue (public domain) into src/world/stars.data.ts: position, brightness and
// temperature of every star down to magnitude 6, six bytes each.
// Usage: node scripts/make-stars.mjs bsc5-short.json   (from github.com/brettonw/YaleBrightStarCatalog, MIT)
import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const rows = [];
for (const s of src) {
  const v = Number(s.V), ra = /(\d+)h\s*(\d+)m\s*([\d.]+)s/.exec(s.RA ?? ''), de = /([+-])(\d+)°\s*(\d+)′\s*([\d.]+)″/.exec(s.Dec ?? '');
  if (!ra || !de || !(v <= 6)) continue;
  const r = (Number(ra[1]) + ra[2] / 60 + ra[3] / 3600) / 24, d = (de[1] === '-' ? -1 : 1) * (Number(de[2]) + de[3] / 60 + de[4] / 3600) / 90;
  rows.push([v, Math.round(r * 65535) & 65535, Math.round(d * 32767), Math.round((v + 2) * 30), Math.min(255, Math.round((Number(s.K) || 6500) / 120))]);
}
rows.sort((a, b) => a[0] - b[0]);
const b = Buffer.alloc(rows.length * 6);
rows.forEach(([, r, d, m, k], i) => { b.writeUInt16LE(r, i * 6); b.writeInt16LE(d, i * 6 + 2); b[i * 6 + 4] = m; b[i * 6 + 5] = k; });
fs.writeFileSync('src/world/stars.data.ts', `// Made by scripts/make-stars.mjs from the Yale Bright Star Catalogue (public domain). ${rows.length} stars, brightest first.\nexport const STARS = '${b.toString('base64')}';\n`);
console.log(rows.length, 'stars,', b.length, 'bytes');
