import { useEffect, useState, type CSSProperties } from 'react';
import { useSettings } from '../../../core/settings';
import { useDay } from '../../../core/day';
import { effectiveWallpaperId, findWallpaper, wallpaperUrl } from './wallpapers';

const loaded = new Map<string, boolean>();
function useImage(url: string | null) {
  const [ok, setOk] = useState<boolean | null>(url ? loaded.get(url) ?? null : null);
  useEffect(() => {
    if (!url) { setOk(null); return; }
    if (loaded.has(url)) { setOk(loaded.get(url)!); return; }
    const img = new Image();
    img.onload = () => { loaded.set(url, true); setOk(true); };
    img.onerror = () => { loaded.set(url, false); setOk(false); };
    img.src = url;
  }, [url]);
  return ok;
}

export function wallpaperStyle(id: string, fill: string, ok: boolean | null): CSSProperties {
  const w = findWallpaper(id); const url = wallpaperUrl(w);
  if (w.color) return { background: w.color };
  if (!url || ok === false) return { background: w.fallback };
  const base: CSSProperties = { backgroundColor: '#1d1d2b', backgroundImage: `url("${url}")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'center' };
  switch (fill) {
    case 'fit': return { ...base, backgroundSize: 'contain' };
    case 'stretch': return { ...base, backgroundSize: '100% 100%' };
    case 'center': return { ...base, backgroundSize: 'auto' };
    case 'tile': return { ...base, backgroundRepeat: 'repeat', backgroundSize: 'auto', backgroundPosition: '0 0' };
    default: return { ...base, backgroundSize: 'cover' };
  }
}

export function Wallpaper({ blur, dim, preview }: { blur?: boolean; dim?: boolean; preview?: string }) {
  const chosen = useSettings((s) => s.wallpaper);
  const fill = useSettings((s) => s.fillMode);
  const useToday = useSettings((s) => s.useTodaysWallpaper);
  const todays = useDay((s) => s.content?.wallpaper);
  const id = preview ?? effectiveWallpaperId(useToday, chosen, todays);
  const ok = useImage(wallpaperUrl(findWallpaper(id)));
  return (
    <div className={`wallpaper ${blur ? 'blur' : ''}`} style={wallpaperStyle(id, fill, ok)}>
      {dim && <div className="wallpaper-dim" />}
    </div>
  );
}
