// Eyelids: two dark curves that close over the picture and open again. How the camera gets from outside somebody's head to inside it.
import type { Reel } from '../../../voxel/film';

export class Lids {
  private el: HTMLDivElement; private k = 0; private path: SVGPathElement;
  constructor(host: HTMLElement) {
    const d = this.el = document.createElement('div'); d.className = 'fb-lids'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><filter id="fb-lash" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.6 1.6"/></filter></defs><path filter="url(#fb-lash)" fill="#070504" fill-rule="evenodd"/></svg>'; this.path = d.querySelector('path')!; host.append(d); this.draw(0);
  }
  /** 0 open, 1 shut. */
  private draw(k: number) { this.k = k; this.el.style.visibility = k > 0.001 ? 'visible' : 'hidden'; const o = 1 - k, top = 50 - 88 * o, low = 50 + 84 * o; this.path.setAttribute('d', `M-20 -80H120V180H-20Z M-14 50Q50 ${top} 114 50Q50 ${low} -14 50Z`); this.el.style.background = k > 0.995 ? '#070504' : 'none'; }
  close(reel: Reel, seconds: number) { const a = this.k; return reel.move(seconds, (k) => this.draw(a + (1 - a) * k)); }
  open(reel: Reel, seconds: number) { const a = this.k; return reel.move(seconds, (k) => this.draw(a * (1 - k)), (x) => x * x * (3 - 2 * x)); }
  clear() { this.draw(0); }
  dispose() { this.el.remove(); }
}
