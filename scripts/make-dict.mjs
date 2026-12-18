// Builds InText's small built-in spelling dictionary from the wordlist-english package (common words only).
import fs from 'node:fs';
const dir = 'node_modules/wordlist-english';
const words = new Set();
for (const f of fs.readdirSync(dir)) {
  const m = /^(english|american)-words-(\d+)\.json$/.exec(f);
  if (!m || Number(m[2]) > 50) continue;
  for (const w of JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'))) if (/^[a-z][a-z']*$/i.test(w)) words.add(w.toLowerCase());
}
for (const extra of ['fruit', 'tabby', 'seeker', 'intext', 'sahara', 'submitfolder', 'cornucopia', 'glasspanes', 'ok', 'email', 'online', 'website', 'internet', 'app', 'apps', 'wifi', 'username', 'login', 'logout', 'todo', 'emoji']) words.add(extra);
fs.mkdirSync('public/dict', { recursive: true });
fs.writeFileSync('public/dict/en.txt', [...words].sort().join('\n'));
console.log('words:', words.size, 'bytes:', fs.statSync('public/dict/en.txt').size);
