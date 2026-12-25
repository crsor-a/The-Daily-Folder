// Sculpts one person at a time, away from the page, so nothing on screen stutters.
import { sculptArm } from './arm';
import { MAKERS, type Order } from './makers';
import { sculpt, type Person } from './sculpt';
const post = (m: unknown, t: Transferable[] = []) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, t);
self.onmessage = (e: MessageEvent<{ n: number; person: Person | null; only?: 'head' | 'crowd'; order?: Order }>) => {
  const { n, person, only, order } = e.data; try { const t = performance.now(), s = order ? MAKERS[order.what](order.with as never) : person ? sculpt(person, only) : sculptArm(), b = s.built; post({ n, s, ms: performance.now() - t }, [b.blocks.buffer, b.bricks.buffer, b.index.buffer, ...b.hulls.flatMap((h) => [h.at.buffer, h.bone.buffer, h.hold.buffer, h.region.buffer, h.loose.buffer, h.patch.buffer, h.hems.buffer, h.index.buffer])] as Transferable[]); } catch (err) { post({ n, error: String((err as Error)?.stack ?? err) }); }
};
