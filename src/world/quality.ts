// Keeps the game smooth on whatever it's running on. The target is an ordinary laptop with built-in graphics;
// extras switch on only when there is measured time to spare, and never at the cost of the frame rate.
// Quality only changes how finely things are drawn, never what is there: the weather, light and time are the same for everyone.

export type Level = 'low' | 'standard' | 'rich' | 'high';
export interface Quality { pixels: number; samples: number; ao: boolean; taps: number; steps: number; shadow: number; shadowEvery: number; share: number; mirror: boolean; shafts: boolean; /** A lake's reflection: its size against the picture's, how many frames each one lasts, and how many looks a pixel takes at it. */ lake: [size: number, every: number, looks: number]; /** With `World.terrain`: how many places along each line of sight are asked whether the sun is on the air there. */ rays: number }

export const LEVELS: Record<Level, Quality> = {
  //          most pixels drawn   edge smoothing                  cloud detail   shadow map                       particles
  low:      { pixels: 420_000,    samples: 2, ao: false, taps: 2, steps: 20, shadow: 1024, shadowEvery: 4, share: 0.45, mirror: false, shafts: false, lake: [0.36, 3, 2], rays: 1 },
  standard: { pixels: 850_000,    samples: 4, ao: true,  taps: 3, steps: 28, shadow: 2048, shadowEvery: 2, share: 0.75, mirror: false, shafts: false, lake: [0.45, 2, 3], rays: 2 },
  rich:     { pixels: 1_000_000,  samples: 4, ao: true,  taps: 4, steps: 34, shadow: 2048, shadowEvery: 2, share: 1,    mirror: true,  shafts: true, lake: [0.5, 2, 4], rays: 3 },
  high:     { pixels: 2_300_000,  samples: 4, ao: true,  taps: 5, steps: 44, shadow: 2048, shadowEvery: 1, share: 1,    mirror: true,  shafts: true, lake: [0.55, 1, 4], rays: 6 },
};
const ORDER: Level[] = ['low', 'standard', 'rich', 'high'];

export function guessLevel(gl: WebGL2RenderingContext): Level {
  const e = gl.getExtension('WEBGL_debug_renderer_info'); const name = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  if (/swiftshader|llvmpipe|basic render|software/i.test(name)) return 'low';
  if (/nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|apple m\d/i.test(name)) return 'high';
  return 'standard';
}

/** Watches frame times and says when to change something. */
export class Governor {
  scale = 1; /** 0 until measured. */ fps = 0; gpuMs: number | null = null;
  private times: number[] = []; private span = 0; private gaps = 0; private slow = 0; private easy = 0; private ceiling: number; private q: any; private pending: WebGLQuery[] = []; private open: WebGLQuery | null = null; private rest = 20;
  private from: Level | null = null; private before = 0; private floor = 0;   // where slowing down began, how slow it was, and the pace this computer turned out to be held to
  constructor(private gl: WebGL2RenderingContext, public level: Level, private fixed: boolean, private changed: () => void) { this.ceiling = ORDER.length - 1; this.q = gl.getExtension('EXT_disjoint_timer_query_webgl2'); }
  begin() { if (!this.q || this.open || this.pending.length > 3) return; this.open = this.gl.createQuery(); this.gl.beginQuery(this.q.TIME_ELAPSED_EXT, this.open!); }
  end() {
    if (this.open) { this.gl.endQuery(this.q.TIME_ELAPSED_EXT); this.pending.push(this.open); this.open = null; }
    const p = this.pending[0]; if (p && this.gl.getQueryParameter(p, this.gl.QUERY_RESULT_AVAILABLE)) { this.pending.shift(); if (!this.gl.getParameter(this.q.GPU_DISJOINT_EXT)) { const ms = this.gl.getQueryParameter(p, this.gl.QUERY_RESULT) / 1e6; this.gpuMs = this.gpuMs === null ? ms : this.gpuMs * 0.93 + ms * 0.07; } this.gl.deleteQuery(p); }
  }
  frame(dt: number) {
    // One long gap is the tab having been away and says nothing about speed. Several in a row is a computer in trouble.
    if (dt > 0.25) { if (++this.gaps < 3 || dt > 4) return; } else this.gaps = 0;
    this.times.push(dt); this.span += dt; if (this.times.length < 40 && (this.span < 1.2 || this.times.length < 4)) return;
    const mid = this.times.sort((a, b) => a - b)[this.times.length >> 1]; this.times = []; this.span = 0; this.fps = 1 / mid; if (this.fixed) return;
    if (this.rest > 0) { this.rest -= 10; return; }
    const heavy = mid > 1 / 50 && mid > this.floor * 1.15, roomy = this.gpuMs !== null && this.gpuMs < 6.5 && mid < 1 / 55;
    this.slow = heavy ? this.slow + 1 : 0; this.easy = roomy ? this.easy + 1 : 0;
    const i = ORDER.indexOf(this.level);
    if (this.slow >= 2) {
      if (!this.from) { this.from = this.level; this.before = mid; }
      // Drawing far less made no difference: a battery saver or a 30 Hz screen is setting the pace, so put the picture back
      if (i === 0 && this.scale < 0.7 && mid > this.before * 0.93) { this.floor = mid; this.ceiling = ORDER.length - 1; this.set(this.from); this.from = null; return; }
      if (this.scale > 0.8 && mid < 1 / 30) this.set(this.level, this.scale - 0.15);
      else if (i > 0) { this.ceiling = i - 1; this.set(ORDER[i - 1]); }
      else if (this.scale > 0.55) this.set(this.level, this.scale - 0.18);
      this.rest = 10;   // struggling: look again soon
    }
    else if (this.easy >= 6) { this.from = null; if (this.scale < 1) this.set(this.level, Math.min(1, this.scale + 0.15)); else if (i < this.ceiling) this.set(ORDER[i + 1], 1); }
  }
  set(level: Level, scale = 1) { this.level = level; this.scale = scale; this.slow = this.easy = 0; this.rest = 30; this.gpuMs = null; this.changed(); }
}
