// Packs the weather range (weather.html) into one file that opens anywhere, for trying the graphics on another computer.
//   npm run weather        writes dist-weather/index.html
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'dist-weather');
const { output } = await build({
  root, configFile: false, base: './', logLevel: 'warn', publicDir: false, plugins: [react()],
  build: { write: false, assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 4000, rollupOptions: { input: path.join(root, 'weather.html'), output: { codeSplitting: false } } },
}).then((r) => (Array.isArray(r) ? r[0] : r));

const text = (f) => (f.type === 'chunk' ? f.code : String(f.source));
const js = output.filter((f) => f.type === 'chunk').map(text), css = output.filter((f) => f.fileName.endsWith('.css')).map(text).join('\n');
if (js.length !== 1) throw new Error(`Expected one script, got ${js.length}`);
let html = text(output.find((f) => f.fileName.endsWith('.html'))).replace(/\s*<script[^>]*src=[^>]*><\/script>/g, '').replace(/\s*<link[^>]*rel="(stylesheet|modulepreload)"[^>]*>/g, '');
html = html.replace('</head>', () => `<style>${css}</style>\n  </head>`).replace('</body>', () => `<script type="module">${js[0].replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script>\n  </body>`);
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'index.html'), html);
console.log(`dist-weather/index.html, ${(html.length / 1024).toFixed(0)} KB`);
