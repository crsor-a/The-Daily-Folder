import type { World } from '../../../world';
import type { GavelCase } from '../data';
import { Plain } from '../director';
import type { GavelRecord } from '../logic';
export interface StageOptions { c: GavelCase; base: string; calm: boolean; sounds: () => boolean; page: () => HTMLElement | null }
export class Stage extends Plain { constructor(readonly world: World, readonly o: StageOptions) { super(); } async load(_r: Partial<GavelRecord>) {} }
