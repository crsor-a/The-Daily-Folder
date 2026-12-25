# Weather and water for Flyby: where it stands

For whoever carries on "1. Weather and water" of `docs/flyby-agreement.md`. Branch `flyby/weather`, cut from b7c14b9, never pushed. Delete this file once the part is finished and written up in `docs/environment-engine.md`.

**In short:** the lake works and looks good at low quality. Mountain shadows are written but not connected and have never been drawn. Everything else in the part is designed but not started. **Crawford and Gavel have not been compared since the shared files changed; do that first.**

## Done: the lake

```ts
import { Lake } from '../../world';
const lake = new Lake(world, { at: [x, z, half], depth, level: 0, far: 7000, mirror: (on) => { small.visible = !on; } });
lake.height(x, z); lake.ring(x, z, strength); lake.iceAt(x, z); lake.hole = { x, z, r: 0.14 }; lake.dispose();
```

It adds itself to the scene and runs itself; calling `tick` as well does no harm. The depth map's first row is the −z edge and its first column the −x edge.

- **More than the agreement asked for:** options `block` (metres; snow on the ice changes whole blocks) and `tint` (the deep water's colour); `lake.ice` (0 to 1, or null to follow the weather); `lake.deep(x, z)`; `lake.level`.
- **What it does:** a true reflection drawn from under the water, a bottom that fades with depth, moving light on the bottom and thrown up onto posts, cat's paws, white tops in wind, waves lapping the shore, the sun's and moon's path, rain rings, and ice from the shore outwards with cracks, bubbles, rime and drifted snow.
- **For the landscape shader:** `wxBent(p)` gives the place on the bottom you're really looking at through the water. Use it before working out `wxCell`, as `range/valley.ts` does. It's always there, and gives `p` back when there's no lake.

| File in `src/world/` | What it holds |
|---|---|
| `lake.ts`, `lake.glsl.ts` | The class, and its shaders. `frozen()` is written twice, once for each processor: keep the two the same |
| `waves.ts` | The waves, lapping and rings. No drawing in the sums, so they can be tested |
| `reflection.ts` | The picture of what the lake sees |
| `sky.ts` | `around`, `second()`, `reflected()`: clouds for a second view |
| `world.ts` | `wear(flag, uniforms)`, `parts`, `early(fn)`: how a new piece switches itself on |
| `glsl.ts`, `surfaces.ts` | Air, wet shoreline and everything under water, all inside `#ifdef WX_LAKE` |
| `quality.ts` | `lake: [size, every, looks]` for each level |
| `range/valley.ts`, `range/views.ts` | The test valley |

### What was looked at

All in software drawing, at `low`, 800×452: clear at 9:00 (dock, water, high up), noon at the shore, 15:30 from the air, sunrise, dusk, moonlight, fog, rain, mist, wind twice, and full ice in frost. The bottom's light pattern was softened and stray white dots in the water fixed after the daytime pictures, and those views haven't been taken again except from the air in wind.

### Not seen, or not right

- Never seen: a low sun's path across the water (the "golden" picture turned out to be after sunset), half-frozen water, the drilled hole, `ring()`, snow lying on the ice, rain rings close up, time running fast, and any level above `low`.
- Never timed on a real graphics chip. A frame took 1.0 to 1.5 s in software with the lake, and there's no figure without it to compare.
- **Known fault, from reading the code:** shadows can be redrawn while the reflection is being drawn, when `mirror` has hidden things, so those things would lose their shadows. In `reflection.ts`, put `key.shadow.needsUpdate` to false round the render and give it back after, unless `key.shadow.map` is still null.
- Ice: bubbles look like little mushrooms, and the test valley's land goes almost pure white in `frost`.
- Wind: the foam streaks near the dock are a bit wide and hazy.
- `made` and `flat` in `reflection.ts` are unused.
- The header of `lake.ts` points to `docs/environment-engine.md`, where nothing about it is written yet.

## Half done: mountains that throw shadows

`src/world/terrain.ts` holds the sums and the drawing passes. Nothing imports it, so `world.terrain()` **does not exist yet**. The edits that connect it are at the end of this file. With them in, `npx tsc -b` passes, but no shader in it has ever been compiled or drawn. I took them out again so the branch only holds what has been seen working.

How it works: a map of the height the shade reaches above every spot, made by stepping towards the sun in doubling steps. Anything lower than that is in shade, so planes, trees and water all get it at their own height. `ridgeAir` samples it along the line of sight, so haze in the shade is darker. The camera's own `gate`, the exposure and the skyline come from a copy on the processor.

## Left, in order

1. Compare Crawford, Gavel and the old weather page with the before-pictures.
2. Connect and check the mountain shadows. The agreement wants them right for land, trees, water, people and planes, and keeping up when hours pass in seconds.
3. **Ground that remembers** (`remembers: true` on `WorldView` and `createWorld`, off by default). Plan: `memory.ts` with no drawing in it, stepping a simulation in fixed steps from before the day began, from the weather line and the clock alone. It gives snow, ice, wet, puddles and frost, which replace the weather's own amounts after `settleTo` in `world.ts`. The first spell counts as having gone on already; the season sets the starting ice. Test that asking once and stepping through the day give the same answer.
4. **Ice and snow** on the lake and land, driven by that. Look at it half frozen, and with the hole.
5. **`world.peaks = true`** (off by default). Plan: in `throughAir`, blend towards the sky picture by how far a point is above the cloud base, with a ragged drifting edge; after rain, low cloud clinging to slopes.
6. **`new Slide(world, path)`**, `run(seconds?)`. Plan: soft lit puffs running down the path at 30 to 60 m/s, dust that hangs and settles, and a rumble in `ambience.ts` delayed by distance ÷ 343.
7. **Mist off the lake** on cold, calm mornings with no ice. Plan: a thin layer drawn at half size through `world.air`.
8. **The test page:** the valley can only be reached as a still so far. It needs a place switch, memory and peaks switches, a "Send a slide" button, and ice and hole controls. The existing page must keep working.
9. **Unit tests:** waves and `height`, rings, `frozen` (same sum in both places), `shadeOver`, memory.
10. At least three rounds of looking and improving, including `high` for the final pictures: sunrise, noon, golden hour, midnight moon, fog, rain and half frozen, from 1.4 m and from 300 m.
11. Export `Slide` and the new types from `index.ts`, write everything up in `docs/environment-engine.md`, and put at most 4 JPEGs under 200 KB in `docs/flyby-pictures/weather/`.
12. `npx tsc -b`, `npx vitest run`, `npm run build`. **Only `tsc` has been run so far**, and it passes.

## Decisions

- **New pieces switch on with `world.wear('WX_…')`,** which adds a `#define` and recompiles. A game that never asks compiles none of it.
- **The lake is drawn after the land and before the sky** (`renderOrder` 800) and lets the bottom through by as much as it doesn't reflect. That needs no copy of the scene.
- **The sun isn't drawn in the reflection.** The lake works out its glitter itself, because a small bright disc breaks into blocks.
- **Ground marked `land` no longer reads the previous frame for puddle reflections.** That frees two textures.

## Traps

- A material can read 16 textures. Patched ones already use about 10 with the lake, and 11 with the mountains. Tell the lead: `land.ts` can have about 3 of its own.
- In `early`, `parts.jumped` is always false. Use `parts.count === 0` to tell a fresh start.
- `onFrame` runs before the weather is worked out, so `world.now` there is one frame old.
- `gl.info` and the page's times mean nothing about real speed here: it's drawn in software.
- `npx tsc -b` rewrites `tsconfig.tsbuildinfo`, which is tracked. Run `git checkout tsconfig.tsbuildinfo` before committing.

## Looking at it

```bash
npx vite --port 5181 --strictPort
# /weather.html?still=1&place=valley&w=clear&t=09:00&v=Dock&q=low&f=345
```

`v` is Dock, Water, Shore, Perch, Bird, High or Peaks (Perch and Peaks haven't been looked at). `f` is the way the camera faces, `d` the date. A still draws nothing until told: `world.settle(10, 1 / 20)`, then read `world.canvas`. `window.valley.lake` is the lake. `shot.mjs` below does this.

## The before-pictures

Taken from untouched code at b7c14b9, 640×400: Crawford's dining room (21:30, rain), Gavel's street (12:30 fair, and 15:30 snow), and the old weather page at clear, rain, snow, frost, mist and fair, all at `low`, plus rain at `rich`. They're on the first computer only, in `/tmp/claude-0/s/189388978037/scratchpad/weather/before/`, so on another one take them again: check out b7c14b9 in a separate worktree, run a server there, and use `base.mjs`, then `cmp.mjs` on the two folders.

A second run showed no difference in nine pictures and 0.019% of values in Crawford's. The files were being edited during that run, so it proves neither how steady the pictures are nor that the new code leaves the games alone.

### `base.mjs`

```js
// node base.mjs <outdir> <baseurl>  : stills of the existing pages, plus hashes of every compiled shader
import { createRequire } from 'node:module'; import fs from 'node:fs'; import crypto from 'node:crypto';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const [out, base = 'http://localhost:5181', only = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const W = [['clear', '12:00', 'Lake'], ['rain', '21:30', 'Road'], ['snow', '15:00', 'Lake'], ['frost', '23:00', 'Road'], ['mist', '07:10', 'Lake'], ['fair', '19:05', 'Lake']];
const jobs = [...W.map(([w, t, v]) => ({ n: `wx-${w}-${v}`, u: `/weather.html?still=1&w=${w}&t=${t}&v=${v}&q=low`, wx: 1 })), { n: 'wx-rich', u: '/weather.html?still=1&w=rain&t=14:00&v=Puddle&q=rich', wx: 1 },
  { n: 'cf-day', u: '/voxel.html?place=crawford/dining&still&plain&quality=low&hour=21:30&weather=rain' }, { n: 'gv-day', u: '/voxel.html?place=gavel/street&still&plain&quality=low&hour=12:30&weather=fair' }, { n: 'gv-snow', u: '/voxel.html?place=gavel/street&still&plain&quality=low&hour=15:30&weather=snow' }];
const sums = {};
for (const j of jobs) { if (only && !j.n.startsWith(only)) continue; const t0 = Date.now(), p = await b.newPage({ viewport: { width: 640, height: 400 } }); p.setDefaultTimeout(240000); p.on('pageerror', (e) => console.log('ERR', j.n, e.message)); p.on('console', (m) => { if (['error','warning'].includes(m.type())) console.log(j.n, m.text().slice(0, 400)); });
  try { await p.goto(base + j.u); await p.waitForFunction(() => window.ready || window.__ready);
    const r = await p.evaluate(async () => { const w = window.world ?? window.__world; w.pause?.(); w.t = 100; w.settle(8); const gl = w.gl.getContext(); const src = w.gl.info.programs.map((q) => q.name + '\n' + gl.getShaderSource(q.vertexShader) + gl.getShaderSource(q.fragmentShader)); return { png: w.canvas.toDataURL(), src }; });
    fs.writeFileSync(`${out}/${j.n}.png`, Buffer.from(r.png.split(',')[1], 'base64')); sums[j.n] = r.src.map((s) => s.split('\n')[0] + ' ' + crypto.createHash('md5').update(s).digest('hex')).sort(); console.log(j.n, r.src.length, 'programs', Date.now() - t0, 'ms');
  } catch (e) { console.log('FAIL', j.n, e.message.slice(0, 300)); } await p.close(); }
fs.writeFileSync(`${out}/shaders.json`, JSON.stringify(sums, null, 1)); await b.close();

```

### `cmp.mjs`

```js
import fs from 'node:fs'; import { createRequire } from 'node:module'; const r = createRequire('/home/user/The-Daily-Folder/node_modules/'); const { PNG } = r('pngjs');
const [a, b] = process.argv.slice(2);
for (const f of fs.readdirSync(a).filter((f) => f.endsWith('.png') && fs.existsSync(`${b}/${f}`))) { const p = PNG.sync.read(fs.readFileSync(`${a}/${f}`)), q = PNG.sync.read(fs.readFileSync(`${b}/${f}`)); let max = 0, n = 0, s = 0; for (let i = 0; i < p.data.length; i++) { const d = Math.abs(p.data[i] - q.data[i]); max = Math.max(max, d); if (d > 2) n++; s += d; } console.log(f.padEnd(20), 'max', max, 'over2', (100 * n / p.data.length).toFixed(3) + '%', 'mean', (s / p.data.length).toFixed(4)); }

```

### `shot.mjs`

```js
// node shot.mjs out.png|prefix 'query' ['query' ...]  env: W,H,N(settle frames),EVAL(js run before settling)
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const [name, ...qs] = process.argv.slice(2), env = process.env, D = '/tmp/claude-0/s/189388978037/scratchpad/weather/shots'; fs.mkdirSync(D, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +(env.W ?? 800), height: +(env.H ?? 452) } }); p.setDefaultTimeout(240000);
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 600))); const seen = new Set(); p.on('console', (m) => { const t = m.text(); if (['error', 'warning'].includes(m.type()) && !t.includes('GPU stall') && !seen.has(t)) { seen.add(t); console.log(t.slice(0, 1800)); } });
let i = 0; for (const u of qs) { const t0 = Date.now(), n = u.match(/#(\S+)/)?.[1] ?? String(i); i++;
  await p.goto('about:blank'); await p.goto(`${env.BASE ?? 'http://localhost:5181'}/weather.html?still=1&place=${env.PLACE ?? 'valley'}&${u.replace(/#\S+/, '')}`); await p.waitForFunction(() => window.ready); const t1 = Date.now();
  const r = await p.evaluate(async ([n, js]) => { const w = window.world; w.t = 100; if (js) await eval(`(async()=>{${js}})()`); const t = performance.now(); w.settle(n, 1 / 20); await new Promise((r) => setTimeout(r, 60)); w.settle(2, 1 / 20); const ms = (performance.now() - t) / (n + 2), i = w.gl.info.render; return { png: w.canvas.toDataURL('image/png'), ms, draws: i.calls, tris: i.triangles, now: { lux: w.now.lux, sun: w.now.heavens.sunAlt, moon: w.now.heavens.moonAlt } }; }, [+(env.N ?? 10), env.EVAL ?? '']);
  fs.writeFileSync(`${D}/${name}-${n}.png`, Buffer.from(r.png.split(',')[1], 'base64')); console.log(`${name}-${n}`, 'load', t1 - t0, 'frame', r.ms.toFixed(0), 'draws', r.draws, 'tris', r.tris, JSON.stringify(r.now)); }
await b.close();

```

### Connecting the mountain shadows

Run from the root of the repository. Each edit stops if the text it looks for has changed.

```python
def edit(p, reps):
    s = open(p).read()
    for a, b in reps:
        assert s.count(a) == 1, (p, s.count(a), a[:90]); s = s.replace(a, b)
    open(p, 'w').write(s)
edit('src/world/glsl.ts', [
("export const AIR = /* glsl */`\n#ifndef WX_AIR\n#define WX_AIR\n", "export const AIR = /* glsl */`\n#ifndef WX_AIR\n#define WX_AIR\n#ifdef WX_TERRAIN\n${RIDGE}\n#endif\n"),
("  vec3 lit = uKeyE * uKeyVis;\n", """  #ifdef WX_TERRAIN
  float sunny = ridgeAir(o, v, t); vec3 lit = uKeyE * uKeyOver * sunny; glow *= mix(.62, 1., sunny);
  #else
  vec3 lit = uKeyE * uKeyVis;
  #endif
"""),
("export const NOISE =", "import { RIDGE } from './terrain';\n\nexport const NOISE ="),
])
edit('src/world/surfaces.ts', [
("  #if defined( WX_FAR ) || defined( WX_LAND )\n  float gate", "  #ifdef WX_TERRAIN\n  float gate = ridgeLit(p, 0.), over = uKeyOver;\n  #else\n  float over = uKeyVis;\n  #if defined( WX_FAR ) || defined( WX_LAND )\n  float gate"),
("  float gate = uGate;\n  #endif\n  return gate * mix(1., mix(uKeyVis,", "  float gate = uGate;\n  #endif\n  #endif\n  return gate * mix(1., mix(over,"),
])
edit('src/world/lake.glsl.ts', [
("  return uGate * mix(1., mix(uKeyVis, textureLod(uCloudShadow, q * .5 + .5, 0.).r, e), uCloudy);", "  #ifdef WX_TERRAIN\n  return ridgeLit(p, 0.) * mix(1., mix(uKeyOver, textureLod(uCloudShadow, q * .5 + .5, 0.).r, e), uCloudy);\n  #else\n  return uGate * mix(1., mix(uKeyVis, textureLod(uCloudShadow, q * .5 + .5, 0.).r, e), uCloudy);\n  #endif"),
])
edit('src/world/world.ts', [
("import { StillShadow } from './still';", "import { StillShadow } from './still';\nimport { Terrain, type TerrainOptions } from './terrain';"),
("  // ————— what the engine's own parts use", """  /** Mountains that throw their shadows across everything here, at whatever height it is. Takes the place of the outline `far` meshes make. */
  terrain(o: TerrainOptions) {
    this.land?.dispose(); const t = this.land = new Terrain(this.gl, o, this.governor.level); this.wear('WX_TERRAIN', t.uniforms); for (const [k, v] of Object.entries(t.uniforms)) this.U[k].value = v.value; t.outline(this.spot.x, this.spot.y + 2, this.spot.z, this.ridge); this.ridgePic.needsUpdate = true; this.jump();
  }
  private land: Terrain | null = null; private shone = 1;
  // ————— what the engine's own parts use"""),
("total = Math.max(skyE, 1e-7) + luma(keyG) * Math.max(dir.y, 0.05) * over + FLOOR * 0.8", "total = Math.max(skyE, 1e-7) + luma(keyG) * Math.max(dir.y, 0.05) * over * (this.land ? 0.3 + 0.7 * this.shone : 1) + FLOOR * 0.8"),
("const gate = U.uGate.value = smooth(-0.004, 0.012, dir.y - this.ridgeAt(dir));", "const gate = U.uGate.value = this.land ? this.land.lit(U.uCamPos.value.x, U.uCamPos.value.y, U.uCamPos.value.z, dir) : smooth(-0.004, 0.012, dir.y - this.ridgeAt(dir)); if (this.land) this.shone = this.jumped || !this.count ? gate : this.shone + (gate - this.shone) * (1 - Math.exp(-dt * (0.7 + 12 * rush)));"),
("    if (sky.environment) { this.scene.environment =", "    if (this.land) { U.uPeakOn.value = this.flashShadow ? 0 : 1; U.uKeyOver.value = this.flashShadow ? 1 : sky.overhead; U.uPeakRays.value = q.rays; if (!this.flashShadow) this.land.draw(U.uKeyDir.value, this.rush, this.count === 0); U.uPeakShade.value = this.land.uniforms.uPeakShade.value; }\n    if (sky.environment) { this.scene.environment ="),
("this.finish.dispose(); this.shelter.depthTexture", "this.finish.dispose(); this.land?.dispose(); this.shelter.depthTexture"),
("if (o.material.userData?.far && !o.isInstancedMesh) this.skyline(o);", "if (o.material.userData?.far && !o.isInstancedMesh && !this.land) this.skyline(o);"),
])
edit('src/world/quality.ts', [
("looks: number] }", "looks: number]; /** With `World.terrain`: how many places along each line of sight are asked whether the sun is on the air there. */ rays: number }"),
("lake: [0.36, 3, 2] }", "lake: [0.36, 3, 2], rays: 1 }"), ("lake: [0.45, 2, 3] }", "lake: [0.45, 2, 3], rays: 2 }"), ("lake: [0.5, 2, 4] }", "lake: [0.5, 2, 4], rays: 3 }"), ("lake: [0.55, 1, 4] }", "lake: [0.55, 1, 4], rays: 6 }"),
])
edit('src/world/range/valley.ts', [
("  const at: [number, number, number] = [LX, LZ, 2000]", "  const wide: [number, number, number] = [0, -600, 5600]; world.terrain({ height: chart(wide, 512, ground), at: wide, top: 2700 });\n  const at: [number, number, number] = [LX, LZ, 2000]"),
])
```
