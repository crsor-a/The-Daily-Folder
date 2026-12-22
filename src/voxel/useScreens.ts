// Which screen a game is on, with a guard against late clicks. Between a click and the next drawing, the old buttons are still up, and on a slow computer
// that is long enough to press one twice. `on` knows where the game really is, so a handler starts with: if (!on('tablet')) return;
import { useCallback, useRef, useState } from 'react';

export function useScreens<K extends string>(first: K): { /** What has been drawn: use it to choose what to show. */ shown: K; show: (k: K) => void; /** Whether the game is really on this screen right now. */ on: (k: K) => boolean } {
  const now = useRef(first), [shown, set] = useState(first); const show = useCallback((k: K) => { now.current = k; set(k); }, []), on = useCallback((k: K) => now.current === k, []); return { shown, show, on };
}
/** Whether the player's computer asks for less movement. */
export const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
