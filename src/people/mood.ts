// What a face does when it isn't doing anything. Every one is small on purpose: you should notice the person before the expression.

/** A resting face. Everything is 0 for a blank one, and 1 would be theatrical, so nothing here goes near it. */
export interface Rest { /** The corners of the mouth: above 0 is up. */ mouth: number; /** One corner a little higher than the other. */ side: number; /** How far the upper lids hang. */ lids: number; /** How far the lower lids are pushed up, as in a real smile. */ under: number; /** The inner ends of the brows: above 0 is down and together, below 0 is lifted. */ brow: number; lift: number; /** One brow higher. */ quirk: number; /** Chin up or down, in radians. */ chin: number; /** The head leans to one side, in radians. */ tilt: number }
const R = (o: Partial<Rest>): Rest => ({ mouth: 0, side: 0, lids: 0, under: 0, brow: 0, lift: 0, quirk: 0, chin: 0, tilt: 0, ...o });
export const MOODS = {
  composed: R({}), warm: R({ mouth: 0.36, under: 0.4, brow: -0.14, lift: 0.1, tilt: 0.02 }), amused: R({ mouth: 0.1, side: 0.5, under: 0.24, quirk: 0.34, tilt: 0.02 }), bright: R({ mouth: 0.3, lids: -0.2, lift: 0.4, under: 0.1 }),
  aloof: R({ mouth: -0.1, lids: 0.6, lift: 0.3, chin: 0.05 }), stern: R({ mouth: -0.2, brow: 0.62, lids: 0.12, under: 0.16 }), thoughtful: R({ mouth: -0.03, side: -0.22, lids: 0.3, brow: 0.16, chin: -0.025, tilt: 0.035 }), shy: R({ mouth: 0.12, brow: -0.5, lids: 0.16, lift: 0.1, chin: -0.045, tilt: 0.03 }), weary: R({ mouth: -0.12, lids: 0.62, brow: -0.36, under: 0.05 }), sceptical: R({ mouth: -0.06, side: -0.2, brow: 0.26, quirk: 0.7, lids: 0.2 }),
} satisfies Record<string, Rest>;
export type Mood = keyof typeof MOODS;
