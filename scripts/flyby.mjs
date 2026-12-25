// The kit for writing a day of Flyby: npm run flyby. What each command does is in tools/flyby/banners/command.ts, and the guide is docs/writing-a-flyby.md.
// The tools share their code with the game, which is TypeScript, so vite reads it for us. Nothing is served.
import path from 'node:path';
import readline from 'node:readline/promises';
import { createServer } from 'vite';

const root = path.resolve(import.meta.dirname, '..'), server = await createServer({ root, configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, watch: null, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
const person = process.stdin.isTTY && process.stdout.isTTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
let code = 1; try { code = await (await server.ssrLoadModule('/tools/flyby/banners/command.ts')).run(process.argv.slice(2), { root, out: (s) => console.log(s), ...(person ? { ask: (q) => person.question(q) } : {}) }); } finally { person?.close(); await server.close(); }
process.exitCode = code;
