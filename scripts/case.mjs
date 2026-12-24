// The kit for writing a day of Gavel: npm run case. What each command does is in tools/case/command.ts, and the guide is docs/writing-a-case.md.
// The tools share their code with the game, which is TypeScript, so vite reads it for us. Nothing is served.
import path from 'node:path';
import { createServer } from 'vite';

const root = path.resolve(import.meta.dirname, '..'), server = await createServer({ root, configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, watch: null, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
let code = 1; try { code = (await server.ssrLoadModule('/tools/case/command.ts')).run(process.argv.slice(2), { root, env: process.env, out: (s) => console.log(s) }); } finally { await server.close(); }
process.exitCode = code;
