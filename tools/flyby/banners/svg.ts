// The same drawing as drawPlace, written down as an SVG instead of painted, for looking at a flag where there's no canvas.
import { drawPlace } from '../../../src/games/flyby/places/draw';

export function placeSvg(p: { code: string; as: 'flag' | 'outline' }, height = 200, ink = '#17443a'): string {
  const { shape, draw } = drawPlace(p), w = height * shape, out: string[] = []; let path = '', scale = [1, 1]; const n = (v: number) => +v.toFixed(2), x = (v: number) => n(v * scale[0]), y = (v: number) => n(v * scale[1]);
  const pen = {
    fillStyle: ink, save() {}, restore() { scale = [1, 1]; }, translate() {}, scale(a: number, b: number) { scale = [a, b]; }, beginPath() { path = ''; }, moveTo(a: number, b: number) { path += `M${x(a)} ${y(b)}`; }, lineTo(a: number, b: number) { path += `L${x(a)} ${y(b)}`; }, closePath() { path += 'Z'; },
    arc(a: number, b: number, r: number) { path += `A${x(r)} ${y(r)} 0 1 1 ${x(a - r)} ${y(b)}A${x(r)} ${y(r)} 0 1 1 ${x(a + r)} ${y(b)}`; }, fill() { out.push(`<path fill="${this.fillStyle}" fill-rule="evenodd" d="${path}"/>`); },
  };
  draw(pen as unknown as CanvasRenderingContext2D, w, height); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${height}" height="${height}">${out.join('')}</svg>`;
}
