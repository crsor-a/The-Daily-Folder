import { lazy, Suspense } from 'react';
import { useOS } from './core/os';
import { FruitX } from './shells/fruitx/FruitX';
import { setViewingOs } from './core/fs';

const GlassPanes = lazy(() => import('./shells/glasspanes/GlassPanes').then((m) => ({ default: m.GlassPanes })));

/** One computer per day: Fruit X Tabby or GlassPanes RT. */
export function App() {
  const os = useOS((s) => s.running);
  setViewingOs(os); // each computer sees only its own copy of a game's program file
  if (os === 'glasspanes') return <Suspense fallback={<div style={{ background: '#000', position: 'fixed', inset: 0 }} />}><GlassPanes /></Suspense>;
  return <FruitX />;
}
