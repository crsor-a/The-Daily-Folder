// What the workers can carve besides whole people. Each maker takes a small plain description and gives back blocks and paints.
import { sculptFish } from './fishes';
import { sculptArms } from './grip';
import { sculptTackle } from './tackle';

export const MAKERS = { arms: sculptArms, tackle: sculptTackle, fish: sculptFish };
export type Order = { [K in keyof typeof MAKERS]: { what: K; with: Parameters<(typeof MAKERS)[K]>[0] } }[keyof typeof MAKERS];
