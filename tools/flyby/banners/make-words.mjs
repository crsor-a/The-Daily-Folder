// Makes src/games/flyby/real-words.json: everyday words that are one slip of the finger from some other word (mouse, from moose).
// The game forgives a slip, but not one that spells something else. Run from the project's folder: node tools/flyby/banners/make-words.mjs
// The words come from the wordlist-english package (SCOWL, by Kevin Atkinson: free to use), the commonest ones only.
import fs from 'node:fs';
// Animals and food the commonest lists leave out, which are just what a banner is likely to be about
const ALSO = 'moose goose raven heron stork otter camel bison squid trout peach melon mango crane robin finch hound beetle hornet lizard badger beaver weasel ferret'.split(' ');
const dir = 'node_modules/wordlist-english', load = (sizes) => new Set(sizes.flatMap((n) => [`english-words-${n}`, `american-words-${n}`]).flatMap((f) => JSON.parse(fs.readFileSync(`${dir}/${f}.json`, 'utf8'))).filter((w) => /^[a-z]{4,}$/.test(w))), common = load([10, 20]).union(new Set(ALSO)), any = load([10, 20, 35, 40, 50]);
const one = (w) => [w, ...(w.endsWith('ies') ? [`${w.slice(0, -3)}y`] : []), ...(w.endsWith('ves') ? [`${w.slice(0, -3)}f`, `${w.slice(0, -3)}fe`] : []), ...(w.endsWith('es') ? [w.slice(0, -2)] : []), ...(w.endsWith('s') && !w.endsWith('ss') ? [w.slice(0, -1)] : [])];
// Ran, running and runner aren't worth their room here
const base = [...common].filter((w) => { if (one(w).slice(1).some((x) => common.has(x))) return false; for (const end of ['ed', 'ing', 'er', 'ly', 'est', 'd', 'r']) { if (!w.endsWith(end)) continue; const s = w.slice(0, -end.length); if (s.length > 2 && [s, `${s}e`, s.replace(/(.)\1$/, '$1'), s.replace(/i$/, 'y')].some((x) => common.has(x)) && !['er', 'd', 'r', 'est'].includes(end)) return false; } return true; });
const abc = 'abcdefghijklmnopqrstuvwxyz', slips = (w) => { const s = new Set(); for (let i = 0; i <= w.length; i++) { for (const c of abc) { s.add(w.slice(0, i) + c + w.slice(i)); if (i < w.length) s.add(w.slice(0, i) + c + w.slice(i + 1)); } if (i < w.length) s.add(w.slice(0, i) + w.slice(i + 1)); if (i + 1 < w.length) s.add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)); } s.delete(w); return s; };
const out = base.filter((w) => [...slips(w)].some((t) => t.length >= 5 && any.has(t) && !one(t).includes(w))).sort();
fs.writeFileSync('src/games/flyby/real-words.json', `${JSON.stringify(out.join(' '))}\n`);
console.log(`${base.length} everyday words, ${out.length} of them a slip from another word, ${fs.statSync('src/games/flyby/real-words.json').size} bytes`);
