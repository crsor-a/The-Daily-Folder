import { useDay } from '../../../core/day';
import { BUILT_IN as FX_BUILT_IN } from '../../fruitx/desktop/wallpapers';

export interface GpWallpaper { id: string; name: string; src?: string; credit?: string; fallback: string }
const BLISS_FALLBACK = 'radial-gradient(ellipse 30% 9% at 22% 22%, rgba(255,255,255,.9), transparent 70%), radial-gradient(ellipse 22% 7% at 68% 15%, rgba(255,255,255,.8), transparent 70%), radial-gradient(ellipse 140% 55% at 38% 112%, #4fa63a 0 56%, transparent 57%), radial-gradient(ellipse 120% 50% at 90% 118%, #3f9230 0 52%, transparent 53%), linear-gradient(#1d5fd0 0%, #4f93e8 45%, #a9d2f7 75%)';
export const GP_BUILT_IN: GpWallpaper[] = [
  { id: 'bliss', name: 'Bliss', src: 'wallpapers/bliss.jpg', credit: 'Exoplanetaryscience, “Bliss hill July 2017”, CC0', fallback: BLISS_FALLBACK },
  ...FX_BUILT_IN.map((w) => ({ id: w.id, name: w.name, src: w.src, credit: w.credit, fallback: w.fallback })),
];
export function gpDailyWallpapers(): GpWallpaper[] {
  return useDay.getState().unlockedWallpapers.map((w) => ({ id: `daily:${w.id}`, name: w.name, src: w.src, credit: w.credit, fallback: '#3a6ea5' }));
}
export function gpAllWallpapers() { return [...GP_BUILT_IN, ...gpDailyWallpapers()]; }
export function gpFindWallpaper(id: string) { return gpAllWallpapers().find((w) => w.id === id); }
const url = (src: string) => (/^(https?:|data:|\/)/.test(src) ? src : `${import.meta.env.BASE_URL}${src}`);
export function gpWallpaperStyle(id: string, pos: 'center' | 'tile' | 'stretch', color: string): React.CSSProperties {
  if (id === 'none') return { background: color };
  const w = gpFindWallpaper(id) ?? GP_BUILT_IN[0];
  const layers = [w.src ? `url("${url(w.src)}")` : '', pos === 'stretch' && w.fallback.includes('gradient') ? w.fallback : ''].filter(Boolean).join(', ');
  const size = pos === 'stretch' ? '100% 100%' : 'auto';
  return { backgroundColor: color, backgroundImage: layers, backgroundRepeat: pos === 'tile' ? 'repeat' : 'no-repeat', backgroundPosition: pos === 'tile' ? '0 0' : 'center', backgroundSize: pos === 'stretch' ? `${size}, 100% 100%` : size };
}
