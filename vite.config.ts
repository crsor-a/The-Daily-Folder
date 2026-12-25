import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// Dev-only: serves git-ignored reference screenshots from ./reference for the overlay tool.
function referenceScreenshots(): Plugin {
  const dir = path.resolve(import.meta.dirname, 'reference');
  return {
    name: 'reference-screenshots',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__reference', (req, res) => {
        const url = decodeURIComponent((req.url || '/').split('?')[0]);
        if (url === '/' || url === '') {
          const files = fs.existsSync(dir)
            ? fs.readdirSync(dir).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f)).sort()
            : [];
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(files));
          return;
        }
        const file = path.join(dir, path.basename(url));
        if (!fs.existsSync(file)) { res.statusCode = 404; res.end(); return; }
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}

// Dev-only: the Fine Voxel Engine's showroom (/voxel.html) keeps its baked places out of public/, so they never ship with the site.
function showroom(): Plugin {
  const dir = path.resolve(import.meta.dirname, 'tools/voxel/showroom/baked');
  return { name: 'voxel-showroom', apply: 'serve', configureServer(server) {
    server.middlewares.use('/showroom', (req, res) => { const file = path.join(dir, path.basename(decodeURIComponent((req.url || '/').split('?')[0]))); if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.statusCode = 404; res.end(); return; } res.setHeader('Cache-Control', 'no-store'); fs.createReadStream(file).pipe(res); });
  } };
}

export default defineConfig({
  base: './',
  plugins: [react(), referenceScreenshots(), showroom()],
  build: { rollupOptions: { input: { main: path.resolve(import.meta.dirname, 'index.html'), crawford: path.resolve(import.meta.dirname, 'crawford.html'), gavel: path.resolve(import.meta.dirname, 'gavel.html'), flyby: path.resolve(import.meta.dirname, 'flyby.html') } } },   // these three also have pages of their own
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
  },
} as any);
