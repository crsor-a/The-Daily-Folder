import type { World } from '../../../world';
import { Plain } from '../director';
export class Stage extends Plain { constructor(readonly world: World, readonly o: { base: string; calm: boolean; sounds: () => boolean; day: string }) { super(); } async load() {} }
