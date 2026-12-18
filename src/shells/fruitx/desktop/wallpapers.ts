import { useSettings } from '../../../core/settings';
import { useDay, type DayWallpaper } from '../../../core/day';

export interface WallpaperDef { id: string; name: string; src?: string; color?: string; credit?: string; fallback: string }
const AURORA_FALLBACK = 'radial-gradient(ellipse at 30% 110%, #0b3d2e 0%, transparent 55%), radial-gradient(ellipse at 70% 40%, rgba(120,60,200,.55) 0%, transparent 60%), radial-gradient(ellipse at 40% 60%, rgba(40,200,140,.35) 0%, transparent 55%), linear-gradient(#07071a, #1a0d3a 55%, #08121f)';
export const BUILT_IN: WallpaperDef[] = [
  { id: 'aurora', name: 'Aurora', src: 'wallpapers/aurora.jpg', credit: 'NASA / Scott Kelly, ISS044-E-069576 (public domain)', fallback: AURORA_FALLBACK },
  { id: 'aurora-stars', name: 'Aurora and Stars', src: 'wallpapers/aurora-and-stars.jpg', credit: 'NASA / Kimiya Yui, ISS045-E-166792 (public domain)', fallback: 'radial-gradient(ellipse at 50% 120%, rgba(60,220,140,.5), transparent 60%), linear-gradient(#020412, #0a1a2c)' },
];
export const SOLIDS: WallpaperDef[] = [
  ['Deep Space', '#14213d'], ['Aqua Blue', '#3a7bd5'], ['Tabby Orange', '#d9822b'], ['Kiwi', '#5c9e31'], ['Plum', '#5b3a7a'],
  ['Graphite', '#4a4f55'], ['Silver Mist', '#b9bec4'], ['Night', '#111111'], ['Peach', '#f2a38c'], ['Lagoon', '#1f8a8a'],
  ['Cranberry', '#8e2436'], ['Butter', '#e9d78a'],
].map(([name, color]) => ({ id: `solid:${color}`, name, color, fallback: color }));

export function dailyWallpapers(): WallpaperDef[] {
  return useDay.getState().unlockedWallpapers.map((w: DayWallpaper) => ({ id: `daily:${w.id}`, name: w.name, src: w.src, credit: w.credit, fallback: '#333' }));
}
export function allWallpapers(): WallpaperDef[] { return [...BUILT_IN, ...dailyWallpapers(), ...SOLIDS]; }
export function findWallpaper(id: string): WallpaperDef {
  return allWallpapers().find((w) => w.id === id) ?? (id.startsWith('solid:') ? { id, name: 'Custom Color', color: id.slice(6), fallback: id.slice(6) } : BUILT_IN[0]);
}
/** The wallpaper actually shown: today's daily wallpaper if enabled, else the user's choice. */
export function effectiveWallpaperId(useToday: boolean, chosen: string, todays?: DayWallpaper): string {
  if (useToday && todays) return `daily:${todays.id}`;
  return chosen;
}
export function wallpaperUrl(w: WallpaperDef) { return w.src ? (/^(https?:|data:|\/)/.test(w.src) ? w.src : `${import.meta.env.BASE_URL}${w.src}`) : null; }
void useSettings;
