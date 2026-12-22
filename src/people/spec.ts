// How a person is described in a day file. Everything here is a word or a number, so a script can write it, and nothing
// here loads any 3D. `checkPerson` says in plain words what is wrong with a description.
export const HAIR = {
  crop: 'short04', side: 'short02', swept: 'short01', tousled: 'short03', afro: 'afro01', bob: 'bob01', shag: 'bob02', long: 'long01', ponytail: 'ponytail01', plait: 'braid01',
  bluntBob: 'toigo_blunt_bob', bluntFringe: 'toigo_blunt_bob_with_bangs', curledBob: 'toigo_curled_under_bob', curledFringe: 'toigo_curled_under_bob_with_bangs', slantBob: 'toigo_inverted_bob', slantFringe: 'toigo_inverted_bob_with_bangs',
  bun: 'rehmanpolanski_hair_bun_brown', braidedBun: 'elvs_reverse_french_braid_bun', frenchBraid: 'elvs_french_braid_variation', twoBraids: 'elvs_double_mh_braid', waves: 'culturalibre_hair_01', loose: 'culturalibre_hair_02',
} as const;
export const OUTFITS = {
  dinnerSuit: { file: 'toigo_suit_with_jacket_and_bowtie', for: 'm', name: 'dinner suit and bow tie' }, whiteJacket: { file: 'toigo_suit_with_dinner_jacket', for: 'm', name: 'white dinner jacket' },
  doubleBreasted: { file: 'toigo_male_double-breasted_suit', for: 'm', name: 'double-breasted suit' }, suit: { file: 'male_elegantsuit01', for: 'm', name: 'suit' },
  cameoSuit: { file: 'toigo_female_suit', for: 'f', name: 'jacket and skirt with a cameo' }, powerSuit: { file: 'toigo_female_double-breasted_suit', for: 'f', name: 'double-breasted suit' }, skirtSuit: { file: 'female_elegantsuit01', for: 'f', name: 'skirt suit' },
  halterDress: { file: 'toigo_halter_dress_midi', for: 'f', name: 'halter dress' }, halterGown: { file: 'toigo_halter_dress_with_fluted_skirt', for: 'f', name: 'halter gown' }, cutOutDress: { file: 'toigo_cut_out_dress', for: 'f', name: 'cut-out dress' },
  tieredGown: { file: 'toigo_dress_with_tiered_skirt', for: 'f', name: 'tiered gown' }, laceDress: { file: 'toigo_bodice_dress_with_lace_ruffle_skirt', for: 'f', name: 'dress with a lace hem' }, ruffleDress: { file: 'toigo_strapless_ruffle_top_dress', for: 'f', name: 'strapless ruffle dress' },
  flapperDress: { file: 'aethelraed_flapper_dress', for: 'f', name: 'flapper dress' }, kimono: { file: 'mindfront_kimono', for: 'f', name: 'kimono' },
} as const;
export const FABRICS = ['wool', 'silk', 'satin', 'velvet', 'sequin', 'linen', 'lace', 'leather'] as const;
export const EXTRAS = ['pearls', 'bigPearls', 'diamonds', 'choker', 'pendant', 'chain', 'dropEarrings', 'studs', 'hoops', 'glasses', 'roundGlasses', 'sunglasses', 'monocle', 'watch', 'bangles', 'rings', 'brooch', 'medal', 'flower', 'pocketSquare', 'furStole', 'furCollar', 'scarf', 'hat', 'tiara', 'headband', 'featherFascinator', 'gloves'] as const;
export const EYES = ['blue', 'bluegreen', 'brown', 'brownlight', 'darkbrown', 'blackbrown', 'deepblue', 'green', 'grey', 'ice', 'lightblue'] as const;
/** Face settings, each from −1 to 1, where 0 is ordinary. */
export const FACE = ['nose', 'noseWidth', 'hump', 'noseTip', 'cheekbones', 'cheeks', 'jaw', 'chin', 'chinWidth', 'lips', 'mouthWidth', 'eyes', 'eyeTilt', 'eyeBags', 'brow', 'forehead', 'headWidth', 'headLength', 'ears', 'neck', 'doubleChin', 'pulled', 'lines'] as const;
export const HEADS = ['oval', 'round', 'square', 'rectangular', 'diamond', 'triangular', 'invertedtriangular'] as const;
/** Whole-body builds. weight and muscle 0–1, chest −1–1, then hips, belly, shoulders-to-waist taper, limb length and stoop, each −1–1. */
export const BUILDS = {
  slight:   { weight: 0.1, muscle: 0.15, chest: -0.9, hips: -0.5, belly: -0.5, taper: 0, legs: 0, stoop: 0 },
  lean:     { weight: 0.24, muscle: 0.5, chest: -0.45, hips: -0.4, belly: -0.7, taper: 0.4, legs: 0.2, stoop: 0 },
  lanky:    { weight: 0.08, muscle: 0.28, chest: -0.8, hips: -0.5, belly: -0.4, taper: 0, legs: 0.9, stoop: 0.35 },
  frail:    { weight: 0.02, muscle: 0.02, chest: -1, hips: -0.3, belly: 0.15, taper: -0.4, legs: -0.1, stoop: 1 },
  average:  { weight: 0.42, muscle: 0.36, chest: -0.35, hips: 0, belly: 0.1, taper: 0, legs: 0, stoop: 0.1 },
  athletic: { weight: 0.42, muscle: 0.82, chest: 0.35, hips: -0.3, belly: -0.8, taper: 0.8, legs: 0.2, stoop: -0.1 },
  broad:    { weight: 0.62, muscle: 0.6, chest: 0.8, hips: 0.1, belly: 0.3, taper: 0.4, legs: -0.1, stoop: 0 },
  stout:    { weight: 0.74, muscle: 0.3, chest: 0.1, hips: 0.4, belly: 1, taper: -0.7, legs: -0.5, stoop: 0.1 },
  heavy:    { weight: 0.98, muscle: 0.35, chest: 0.4, hips: 0.7, belly: 0.9, taper: -0.5, legs: -0.2, stoop: 0.1 },
  pear:     { weight: 0.58, muscle: 0.25, chest: -0.8, hips: 1, belly: 0.3, taper: -0.8, legs: -0.2, stoop: 0 },
} as const;
/** How they stand when nothing is happening. */
export const STANCES = ['easy', 'clasped', 'behind', 'pocket', 'hip', 'crossed'] as const;
export const WALKS = ['walk', 'strut', 'amble'] as const;

export type HairStyle = keyof typeof HAIR; export type OutfitName = keyof typeof OUTFITS; export type Fabric = (typeof FABRICS)[number]; export type Extra = (typeof EXTRAS)[number]; export type FaceDial = (typeof FACE)[number];
export interface PersonSpec {
  sex: 'f' | 'm'; /** 22–95 */ age: number;
  build?: keyof typeof BUILDS; stance?: (typeof STANCES)[number];
  /** These four adjust the build. 0 thin – 1 large */ weight?: number; /** 0–1 */ muscle?: number; /** −1 short – 1 tall */ height?: number; /** −1 slight – 1 broad, around the chest and shoulders */ chest?: number;
  /** Shares of each of the three face families the shapes come from. They're mixed, so most people are a blend. */
  roots?: { african?: number; asian?: number; european?: number };
  /** Multiplies the skin: '#ffffff' leaves it alone. */ tone?: string;
  head?: (typeof HEADS)[number]; face?: Partial<Record<FaceDial, number>>;
  eyes?: (typeof EYES)[number]; brows?: number; hair?: HairStyle | 'bald'; hairColour?: string; beard?: 'stubble' | 'short' | 'moustache'; beardColour?: string;
  makeup?: { lips?: string; lids?: string; blush?: number };
  wears: OutfitName; /** main cloth, second (shirt, trim), accent (tie, sash), lower (trousers, skirt), metal. A missing one keeps the garment's own colour. */
  colours?: Partial<Record<'main' | 'second' | 'accent' | 'lower' | 'metal', string>>; fabric?: Fabric; shoes?: 1 | 2 | 3 | 4 | 5 | 6; shoeColour?: string; /** Tights, or bare legs with 'none'. */ legs?: string;
  extras?: (Extra | [Extra, string])[]; walk?: (typeof WALKS)[number]; /** −1 slumped – 1 ramrod */ posture?: number; /** 0–1, how wide they smile for a photo */ smile?: number;
}
const hex = /^#[0-9a-f]{6}$/i, has = (l: readonly unknown[], v: unknown) => l.includes(v as never);
export const extraName = (e: Extra | [Extra, string]): Extra => (Array.isArray(e) ? e[0] : e);

/** Plain sentences about anything wrong, or nothing at all. */
export function checkPerson(p: unknown, who: string): string[] {
  const bad: string[] = [], s = p as PersonSpec; if (!p || typeof p !== 'object') return [`${who} has no look.`];
  const say = (ok: unknown, t: string) => { if (!ok) bad.push(`${who}: ${t}`); }, num = (v: unknown, a: number, b: number) => v === undefined || (typeof v === 'number' && v >= a && v <= b), list = (l: readonly string[]) => l.join(', ');
  say(s.sex === 'f' || s.sex === 'm', 'sex must be "f" or "m".'); say(typeof s.age === 'number' && s.age >= 22 && s.age <= 95, 'age must be 22–95.');
  say(num(s.weight, 0, 1) && num(s.muscle, 0, 1), 'weight and muscle go from 0 to 1.'); say(num(s.height, -1, 1) && num(s.chest, -1, 1), 'height and chest go from −1 to 1.'); say(num(s.posture, -1, 1), 'posture goes from −1 to 1.'); say(num(s.smile, 0, 1), 'smile goes from 0 to 1.');
  say(s.build === undefined || Object.hasOwn(BUILDS, s.build), `build must be one of ${list(Object.keys(BUILDS))}.`); say(s.stance === undefined || has(STANCES, s.stance), `stance must be one of ${list(STANCES)}.`);
  const o = OUTFITS[s.wears as OutfitName]; say(o, `wears must be one of ${list(Object.keys(OUTFITS))}.`); if (o) say(o.for === s.sex, `${s.wears} is cut for the other body.`);
  say(s.hair === undefined || s.hair === 'bald' || Object.hasOwn(HAIR, s.hair), `hair must be bald or one of ${list(Object.keys(HAIR))}.`);
  say(s.head === undefined || has(HEADS, s.head), `head must be one of ${list(HEADS)}.`); say(s.eyes === undefined || has(EYES, s.eyes), `eyes must be one of ${list(EYES)}.`); say(s.fabric === undefined || has(FABRICS, s.fabric), `fabric must be one of ${list(FABRICS)}.`);
  say(s.walk === undefined || has(WALKS, s.walk), `walk must be one of ${list(WALKS)}.`); say(s.brows === undefined || (Number.isInteger(s.brows) && s.brows >= 1 && s.brows <= 12), 'brows must be 1–12.'); say(s.beard === undefined || ['stubble', 'short', 'moustache'].includes(s.beard), 'beard must be stubble, short or moustache.');
  for (const [k, v] of Object.entries(s.face ?? {})) say(has(FACE, k) && num(v, -1, 1), `face.${k} isn’t a face setting from −1 to 1.`);
  const cols = [s.tone, s.hairColour, s.beardColour, s.shoeColour, s.legs === 'none' ? undefined : s.legs, s.makeup?.lips, s.makeup?.lids, ...Object.values(s.colours ?? {})]; say(cols.every((c) => c === undefined || hex.test(c)), 'colours look like "#1a2b3c".');
  for (const e of s.extras ?? []) say(has(EXTRAS, extraName(e)) && (!Array.isArray(e) || hex.test(e[1])), `extras can’t include ${JSON.stringify(e)}. Use ${list(EXTRAS)}.`);
  say(!(s.extras ?? []).some((e) => extraName(e) === 'hat') || !(s.extras ?? []).some((e) => ['tiara', 'headband', 'featherFascinator'].includes(extraName(e))), 'only one thing fits on a head.');
  const r = s.roots; if (r) say(Object.values(r).every((v) => typeof v === 'number' && v >= 0) && Object.values(r).reduce((a, b) => a + b, 0) > 0, 'roots are shares, at least one above 0.');
  return bad;
}
