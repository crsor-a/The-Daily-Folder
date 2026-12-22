// The button that skips a cutscene. It waits a moment before appearing, so the click that started the scene can't also skip it.
import { useEffect, useState } from 'react';

export function Skip({ onSkip, className, label = 'Skip', after = 1200 }: { onSkip: () => void; className?: string; label?: string; after?: number }) {
  const [on, setOn] = useState(false); useEffect(() => { const t = window.setTimeout(() => setOn(true), after); return () => window.clearTimeout(t); }, [after]);
  return on ? <button className={className} onClick={onSkip}>{label}</button> : null;
}
