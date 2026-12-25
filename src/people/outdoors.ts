// Clothes for a day by the water, in any weather: more words for lexicon.ts, a set of looks for sets.ts, and what the cold adds on top.
import type { WornKind } from './attire';
import type { Dice } from './dice';
import { tint, type RGB } from './fabrics';
import type { Headwear } from './headwear';
import type { Loan } from './lexicon';
import type { Detail } from './tailoring';
import type { Look } from './sets';
import type { Garment, Outfit, Shoes } from './wardrobe';

type Slot = 'shirt' | 'jumper' | 'jacket' | 'coat' | 'dress' | 'skirt' | 'cape';
/** What lexicon.ts lends on top of what words.ts lent it. */
export interface Rack {
  top: (names: string, slot: Slot, base: Partial<Garment>, more?: (g: Garment, a: Parameters<Parameters<Loan['thing']>[2]>[0]) => void) => void;
  legs: (names: string, kind: string, fabric: string, colour: RGB, detail?: Detail) => void;
  worn: (names: string, kind: WornKind, colour: RGB, fabric?: string) => void;
  cap: (names: string, kind: Headwear, fabric?: string, colour?: RGB) => void;
  whole: (names: string, base: RGB | null, make: (c: { a: RGB; b?: RGB; fabric?: string }) => Partial<Outfit>) => void;
}
export function outdoors({ C, simple, shoe }: Loan, { top, legs, worn, cap, whole }: Rack) {
  const hooded = (slot: 'coat' | 'jumper') => (g: Garment, a: { outfit: Partial<Outfit> }) => { (a.outfit.worn ??= []).push({ kind: 'hood down', fabric: g.fabric, colour: g.colour, match: slot }); };
  // ————— coats and jackets —————
  top('rain shell|rain jacket|shell jacket', 'coat', { fabric: 'nylon', room: 1.35, long: 0.25, collar: 'funnel', fit: 0.25, buttons: null, detail: { zip: 'full', pockets: ['chest pair', 'low pair'] } }, hooded('coat'));
  top('waxed coat|long waxed coat', 'coat', { fabric: 'canvas', colour: C.olive, room: 1.4, long: 0.48, collar: 'stand', fit: 0.25, trim: { fabric: 'corduroy', colour: C.brown }, detail: { pockets: ['low pair'] } });
  top('oilskin|oilskin coat', 'coat', { fabric: 'nylon', colour: C.yellow, room: 1.7, long: 0.44, collar: 'stand', fit: 0.1, detail: { pockets: ['low pair'] } });
  top('wading jacket', 'coat', { fabric: 'nylon', colour: C.sage, room: 1.35, long: 0.1, collar: 'funnel', fit: 0.2, buttons: null, detail: { zip: 'full', pockets: ['chest pair'] } }, hooded('coat'));
  top('quilted jacket', 'coat', { fabric: 'quilted', colour: C.olive, room: 1, long: 0.25, collar: 'stand', fit: 0.35, trim: { fabric: 'corduroy', colour: C.brown }, detail: { pockets: ['low pair'] } });
  top('down jacket', 'coat', { fabric: 'quilted', room: 1.8, long: 0.22, collar: 'funnel', fit: 0.2, buttons: null, detail: { zip: 'full' } });
  top('long down coat', 'coat', { fabric: 'quilted', room: 1.7, long: 0.52, collar: 'funnel', fit: 0.2, buttons: null, detail: { zip: 'full' } }, hooded('coat'));
  top('shearling lined jacket|lined trucker jacket', 'coat', { fabric: 'denim', colour: C['denim blue'], room: 1.35, long: 0.14, collar: 'fur', fit: 0.3, trim: { fabric: 'shearling', colour: C.cream }, detail: { pockets: ['chest pair'], stitch: [0.72, 0.55, 0.33] } });
  top('overshirt|shacket', 'jacket', { fabric: 'flannel', room: 1.35, long: 0.25, collar: 'shirt', fit: 0.2, detail: { pockets: ['chest pair'] } }); top('softshell', 'jacket', { fabric: 'jersey', room: 0.95, long: 0.2, collar: 'funnel', fit: 0.45, buttons: null, detail: { zip: 'full', pockets: ['slash'] } });
  top('pile fleece|teddy fleece', 'jacket', { fabric: 'shearling', colour: C.cream, room: 1.25, long: 0.18, collar: 'funnel', fit: 0.2, buttons: null, detail: { zip: 'full', pockets: ['chest'] } });
  // ————— jumpers and shirts —————
  top('fisherman\'s jumper|fishermans jumper|aran jumper', 'jumper', { fabric: 'cable knit', colour: C.cream, room: 1.15, long: 0.2, collar: 'crew', fit: 0.3, detail: { ribbed: true } });
  top('guernsey|gansey', 'jumper', { fabric: 'knit', colour: C.navy, room: 0.85, long: 0.2, collar: 'funnel', fit: 0.4, detail: { ribbed: true } });
  top('nordic jumper|snowflake jumper', 'jumper', { fabric: 'knit', colour: C.navy, second: C.cream, pattern: 'fair isle', room: 1.05, long: 0.2, collar: 'crew', fit: 0.35, detail: { ribbed: true } });
  top('fleece pullover|half zip fleece', 'jumper', { fabric: 'fleece', room: 1.15, long: 0.2, collar: 'funnel', neck: 'high', fit: 0.3, detail: { zip: 'half' } });
  top('fisherman\'s smock|fishermans smock|canvas smock', 'jumper', { fabric: 'canvas', colour: C.rust, room: 1.5, long: 0.25, collar: 'crew', fit: 0.05, detail: { pockets: ['patch'] } });
  top('fishing shirt|sun shirt', 'shirt', { fabric: 'cotton', colour: C.sage, room: 1.15, long: 0.24, collar: 'shirt', fit: 0.25, detail: { pockets: ['chest pair'] } });
  top('base layer|thermal top', 'shirt', { fabric: 'jersey', colour: C.charcoal, room: 0.2, long: 0.2, collar: 'none', neck: 'high', fit: 0.85, buttons: null });
  // ————— legs —————
  legs('walking trousers|hiking trousers', 'straight', 'canvas', C.taupe, { pockets: ['cargo'] }); legs('waterproof trousers|rain trousers', 'wide', 'nylon', C.charcoal, {}); legs('moleskins|moleskin trousers', 'straight', 'suede', C.olive, {}); legs('walking shorts|fishing shorts', 'shorts', 'canvas', C.khaki, { pockets: ['cargo'] }); legs('snow trousers|padded trousers', 'wide', 'nylon', C.black, {}); legs('lined jeans', 'straight', 'denim', C.navy, { stitch: [0.72, 0.55, 0.33] });
  const boots = (kind: Shoes['kind'], colour: RGB, fabric: string): Shoes => ({ kind, colour, fabric }), under = (): Garment => ({ fabric: 'flannel', colour: C.grey, room: 0.8, long: 0.22, collar: 'shirt' });
  whole('waders|chest waders', C.taupe, ({ a, fabric }) => ({ shirt: under(), trousers: { fabric: fabric ?? 'nylon', colour: a, cut: 'wide' }, shoes: boots('work boots', tint(a, -0.45), 'canvas'), worn: [{ kind: 'waders', colour: a, fabric: fabric ?? 'nylon' }] }));
  whole('waist waders|hip waders', C.olive, ({ a }) => ({ shirt: under(), trousers: { fabric: 'nylon', colour: a, cut: 'wide' }, shoes: boots('wellingtons', tint(a, -0.3), 'patent'), belt: { fabric: 'canvas', colour: C.black } }));
  whole('fishing bibs|waterproof bibs', C.orange, ({ a }) => ({ jumper: { fabric: 'knit', colour: C.navy, room: 0.9, long: 0.2, collar: 'crew' }, trousers: { fabric: 'nylon', colour: a, cut: 'wide' }, shoes: boots('wellingtons', C.black, 'patent'), worn: [{ kind: 'bib', colour: a, fabric: 'nylon' }] }));
  // ————— feet and hands —————
  shoe('walking boots|hiking boots', 'work boots', 'suede', C.brown); shoe('wading boots', 'work boots', 'canvas', C['dark grey']); shoe('duck boots|rubber boots', 'work boots', 'patent', C.chocolate); shoe('snow boots', 'boots', 'nylon', C.charcoal); shoe('river sandals|hiking sandals', 'sandals', 'nylon', C.charcoal);
  simple('mittens|mitts', 'gloves', { fabric: 'knit', colour: C.cream, long: false, mitt: true }); simple('fleece gloves|woolly gloves', 'gloves', { fabric: 'fleece', colour: C.charcoal, long: false }); simple('neck warmer|snood', 'scarf', { fabric: 'fleece', colour: C.charcoal, kind: 'scarf' });
  // ————— heads —————
  cap('bush hat|fishing hat', 'bush hat', 'canvas', C.khaki); cap('bucket hat with flies|fly hat', 'fly hat', 'canvas', C.sand); cap('straw hat', 'straw hat', 'linen', C.sand); cap('bobble hat|pompom hat', 'bobble hat', 'knit', C.red); cap('ear flap hat|knitted ear flap hat', 'ear flap hat', 'knit', C.grey); cap('sou\'wester|souwester|rain hat', 'souwester', 'nylon', C.yellow);
  // ————— what they fish with, on them —————
  worn('fishing vest|fly vest|angler\'s vest|anglers vest', 'fishing vest', C.khaki, 'canvas'); worn('creel|wicker creel', 'creel', C.tan, 'canvas'); worn('landing net', 'landing net', C.brown, 'leather'); worn('binoculars', 'binoculars', C.charcoal, 'canvas');
}

const JEANS = '[|faded |midnight |black ]jeans', CHECK = '[red|blue|bottle green|mustard|rust|navy|teal] [flannel shirt|check flannel shirt]', TEE = '[white|grey|{bold}|{pale}|navy|sage] [t shirt|t shirt|henley|striped t shirt]', WELLIES = '[bottle green|navy|black|olive|{dark}] wellingtons', TREAD = '[brown|tan|dark grey|chocolate] [walking boots|walking boots|work boots]', KNIT = '[{bold}|{quiet}|navy|cream|rust|mustard] [cable knit jumper|knit jumper|fair isle jumper|nordic jumper|guernsey]', LOW = '[olive|taupe|khaki|sand|charcoal] [walking trousers|cargo trousers|chinos]', WARM = '[{bold}|navy|grey|cream|mustard|rust] [beanie|beanie|bobble hat|ear flap hat]', SUN = '[khaki|olive|sand|cream|navy|rust] [bush hat|bucket hat|fly hat|bucket hat|baseball cap]';
/** How anyone dresses for a lake. cold: the weather a look is for, from 0 (a July noon) to 1 (January, wind off the ice). wet: made for rain. */
export const LAKE: Look[] = [
  // Hot
  { name: 'tee and walking shorts', w: [3, 4], ages: [18, 72], cold: [0, 0.26], say: `${TEE}, [khaki|navy|olive|sand] walking shorts, [river sandals|white trainers|tan walking boots, grey socks], [${SUN}|navy baseball cap|{bold} baseball cap]` },
  { name: 'vest over a tee', w: [1.8, 3], ages: [24, 84], cold: [0, 0.34], say: `${TEE}, [khaki|olive|sand|sage] fishing vest, [${LOW}|khaki walking shorts], ${TREAD}, ${SUN}` },
  { name: 'fishing shirt and a straw hat', w: [3, 3], ages: [28, 90], cold: [0, 0.36], say: `[sky blue|coral|sage|white|mint|{pale}|sand] fishing shirt with rolled sleeves, [${LOW}|stone chinos], [river sandals|canvas shoes|brown walking boots], [straw hat|bush hat|{bold} baseball cap]`.replace('stone', 'beige') },
  { name: 'dungarees in July', w: [3.4, 1.4], ages: [18, 66], cold: [0, 0.4], say: `[|black|{dark}|rust] dungarees, [white|striped white|{bold}|cream] t shirt, [white trainers|tan work boots|canvas shoes](, [red bandana|{bold} bucket hat])` },
  { name: 'sundress by the water', w: [3, 0], ages: [18, 70], cold: [0, 0.22], say: `[{bold}|{pale}|white] [floral|gingham|striped|plain] [tea dress|shirt dress|smock dress], [canvas shoes|river sandals|white trainers], straw hat` },
  { name: 'polo and cap', w: [1, 2.6], ages: [30, 86], cold: [0, 0.36], say: `[{bold}|white|navy|bottle green] [||striped] polo shirt, [sand|olive|navy] [chinos|walking shorts], [canvas shoes|brown walking boots], [{bold}|navy|cream] baseball cap(, sunglasses)` },
  { name: 'linen and a panama', w: [0.8, 1.6], ages: [48, 92], cold: [0, 0.28], say: `[white|pale blue|cream|sage] linen shirt with rolled sleeves, [sand|beige|navy] linen trousers, [brown loafers|tan canvas shoes], cream straw hat(, {bold} neckerchief)` },
  { name: 'waders in summer', w: [1.4, 2.8], ages: [22, 74], cold: [0, 0.42], say: `[taupe|olive|sage|grey] waders, [${TEE}|sky blue fishing shirt|check flannel shirt], [baseball cap|bush hat|{bold} bucket hat](, landing net)` },
  { name: 'denim shirt', w: [2, 2.4], ages: [20, 76], cold: [0.08, 0.44], say: `denim blue cotton shirt with rolled sleeves, white t shirt, ${LOW}, ${TREAD}(, [${SUN}|rust bandana])` },
  // Mild
  { name: 'checked shirt and jeans', w: [2.6, 4], ages: [18, 88], cold: [0.16, 0.54], say: `${CHECK}, [white|grey] t shirt, ${JEANS}, [${TREAD}|${WELLIES}](, [baseball cap|flat cap|bush hat])` },
  { name: 'shirt, vest and a creel', w: [1.6, 3], ages: [40, 92], cold: [0.14, 0.52], say: `${CHECK}, [khaki|olive|sand] fishing vest, [olive|brown] [cords|moleskins], ${WELLIES}, [bush hat|fly hat|tweed flat cap](, creel)` },
  { name: 'overshirt', w: [2.2, 3], ages: [18, 64], cold: [0.26, 0.58], say: `[rust|olive|navy|mustard|{bold}] [|check|plaid] overshirt, [white|grey|black] t shirt, [${JEANS}|${LOW}], ${TREAD}(, ${WARM})` },
  { name: 'jumper and wellingtons', w: [3.4, 2.8], ages: [18, 90], cold: [0.28, 0.6], say: `${KNIT}, [${JEANS}|olive cords|navy moleskins], ${WELLIES}(, [bucket hat|beanie])` },
  { name: 'fisherman\'s jumper', w: [2.4, 3.4], ages: [24, 94], cold: [0.32, 0.64], say: `[cream|navy|grey|oatmeal|bottle green] fisherman's jumper, [${JEANS}|brown cords|olive moleskins], ${WELLIES}(, [navy beanie|tweed flat cap])`.replace('oatmeal', 'beige') },
  { name: 'canvas smock', w: [1.6, 2], ages: [30, 90], cold: [0.24, 0.6], say: `[rust|navy|faded blue|mustard] canvas smock, [striped navy|white|cream] t shirt, ${JEANS}, [${WELLIES}|canvas shoes](, [{bold} neckerchief|navy beanie])` },
  { name: 'dungarees and a jumper', w: [3, 1], ages: [18, 62], cold: [0.32, 0.62], say: `[|black|olive|rust] dungarees, [striped navy|cream|{bold}] jumper, [${WELLIES}|${TREAD}](, ${WARM})` },
  { name: 'fleece and walking trousers', w: [3.4, 3.4], ages: [18, 84], cold: [0.3, 0.62], say: `[{bold}|teal|coral|navy|mustard|bottle green] [fleece jacket|fleece pullover], [white t shirt|grey t shirt], ${LOW}, ${TREAD}(, [baseball cap|beanie|bucket hat])` },
  { name: 'teddy fleece', w: [2.8, 1.4], ages: [18, 50], cold: [0.34, 0.66], say: `[cream|rust|sage|mustard|brown] teddy fleece, white t shirt, [${JEANS}|olive cords], [${TREAD}|white trainers](, ${WARM})` },
  { name: 'body warmer', w: [2.4, 3], ages: [22, 84], cold: [0.34, 0.66], say: `[{bold}|navy|olive|mustard|red] gilet, [${CHECK}|${KNIT}], [${JEANS}|olive moleskins], [${WELLIES}|${TREAD}](, [flat cap|baseball cap|beanie])` },
  { name: 'waders and a jumper', w: [1.6, 3.2], ages: [22, 78], cold: [0.34, 0.72], say: `[taupe|olive|sage|charcoal] waders, ${KNIT}, [bush hat|beanie|baseball cap](, landing net)` },
  { name: 'tweed and a tie', w: [0.5, 1.6], ages: [56, 96], cold: [0.3, 0.68], say: `[brown|olive|grey] [herringbone|check|plain] tweed jacket, check cream shirt, [bottle green|burgundy|mustard] wool tie, [olive|brown] [cords|moleskins], [bottle green wellingtons|brown walking boots], [fly hat|tweed flat cap|bush hat](, creel)` },
  // Rain
  { name: 'rain shell', w: [3.4, 3.4], ages: [18, 84], cold: [0.2, 0.72], wet: true, say: `[{bold}|yellow|red|teal|orange|cobalt|bottle green] rain shell, [grey|white|navy] t shirt, [charcoal waterproof trousers|${LOW}|${JEANS}], [${WELLIES}|${TREAD}](, [bucket hat|baseball cap])` },
  { name: 'yellow oilskin', w: [2, 2.4], ages: [18, 92], cold: [0.2, 0.74], wet: true, say: `[yellow|yellow|orange|navy|bottle green] oilskin, ${KNIT}, [${JEANS}|navy moleskins], ${WELLIES}, sou'wester` },
  { name: 'wading jacket', w: [1.4, 2.8], ages: [22, 76], cold: [0.24, 0.78], wet: true, say: `[sage|petrol|rust|grey|olive] wading jacket, [taupe|charcoal|olive] waders, [baseball cap|bush hat|beanie](, landing net)` },
  { name: 'fishing bibs', w: [1.2, 2.4], ages: [20, 74], cold: [0.3, 0.8], wet: true, say: `[orange|yellow|navy|bottle green] fishing bibs, [navy|cream|grey] fisherman's jumper, black wellingtons, [beanie|sou'wester|baseball cap]` },
  // Cold
  { name: 'waxed jacket', w: [3, 4], ages: [24, 94], cold: [0.42, 0.82], wet: true, say: `[olive|navy|brown|olive] waxed jacket, [${KNIT}|${CHECK}], [${JEANS}|olive moleskins|brown cords], ${WELLIES}, [tweed flat cap|navy beanie|bush hat]` },
  { name: 'waxed coat and scarf', w: [2.6, 2], ages: [28, 90], cold: [0.5, 0.88], wet: true, say: `[olive|navy|black] long waxed coat, ${KNIT}, [${JEANS}|navy moleskins], [${WELLIES}|chocolate duck boots], [{bold}|mustard|cream] scarf, ${WARM}` },
  { name: 'quilted jacket', w: [3, 2.6], ages: [26, 90], cold: [0.42, 0.76], say: `[olive|navy|bottle green|burgundy] quilted jacket, [${CHECK}|${KNIT}], [${JEANS}|brown cords], [${WELLIES}|chocolate duck boots](, [flat cap|beanie])` },
  { name: 'puffer and a bobble hat', w: [4, 3.6], ages: [18, 72], cold: [0.56, 0.94], say: `[{bold}|red|teal|mustard|cobalt|black|rust] down jacket, [grey|cream|navy] [hoodie|jumper|turtleneck], [${JEANS}|charcoal walking trousers], [${TREAD}|chocolate duck boots], ${WARM}` },
  { name: 'shearling collar', w: [2, 3], ages: [20, 70], cold: [0.5, 0.86], say: `[|brown|black|rust] lined trucker jacket, [${CHECK}|grey hoodie|cream fisherman's jumper], [lined jeans|brown cords], [tan work boots|chocolate duck boots], [beanie|trapper hat]` },
  { name: 'duffle coat', w: [2.4, 2], ages: [18, 86], cold: [0.54, 0.9], say: `[camel|navy|bottle green|burgundy] duffle coat, ${KNIT}, [${JEANS}|grey cords], [${WELLIES}|brown boots], ${WARM}, [{bold}|cream|grey] scarf` },
  // Bitter
  { name: 'parka and mittens', w: [3.6, 3.6], ages: [18, 86], cold: [0.74, 1], say: `[olive|navy|black|rust|{dark}] parka, ${KNIT}, [charcoal padded trousers|lined jeans], [snow boots|chocolate duck boots], ${WARM}, [{bold}|cream|red|grey] mittens` },
  { name: 'long down coat', w: [4, 2], ages: [18, 88], cold: [0.76, 1], say: `[{bold}|black|navy|burgundy|bottle green|petrol] long down coat, [cream|grey|navy] turtleneck, [${JEANS}|black padded trousers], snow boots, ${WARM}, [{bold}|cream|mustard] mittens` },
  { name: 'trapper hat', w: [1.4, 3], ages: [28, 90], cold: [0.74, 1], say: `[brown|olive|navy] waxed coat, [cream|grey|navy] fisherman's jumper, [brown cords|lined jeans], [chocolate duck boots|snow boots], [brown|olive|black] trapper hat, [brown leather gloves|charcoal woolly gloves], [grey|burgundy|navy] scarf` },
  { name: 'dressed for the ice', w: [2, 3], ages: [18, 70], cold: [0.8, 1], say: `[orange|cobalt|red|yellow|teal|black] down jacket, [navy|grey|cream] nordic jumper, [black|navy|charcoal] padded trousers, snow boots, [{bold}|grey|navy] ear flap hat, [charcoal|{bold}] snood, [{bold}|charcoal|cream] mittens` },
];

const SUNNY = new Set(['straw hat', 'bush hat', 'fly hat', 'bucket hat', 'sun visor', 'wide brim', 'baseball cap', 'cap worn backwards', 'bandana']), COVERS = new Set(['hijab', 'khimar', 'keffiyeh', 'dastar', 'veil', 'gele', 'headwrap', 'tichel', 'turban', 'headscarf', 'hood']);
/** The cold has the last word. Whatever somebody was described or dressed in, they add what they would need: a coat, a hat, a scarf, gloves and, when it's bitter, mittens. Nothing that was asked for by name is taken away; asked: what was. */
export function wrapUp(o: Outfit, cold: number, d: Dice, no: Set<string>, asked: Set<string>, C: Record<string, RGB>) {
  const bright = () => d.pick([C.red, C.mustard, C.teal, C.cream, C.navy, C.rust, C.cobalt, C['bottle green'], C.grey, C.coral]), swap = (k: string) => !asked.has(k) && !no.has(k);
  if (cold > 0.48 && !o.coat && !o.cape && !o.jacket && !o.worn?.some((w) => ['gilet', 'waders', 'bib'].includes(w.kind) && cold < 0.66) && !no.has('coat')) { const g: Garment = cold > 0.62 ? { fabric: 'quilted', colour: bright(), room: 1.8, long: 0.22, collar: 'funnel', fit: 0.2, buttons: null, detail: { zip: 'full' } } : { fabric: 'nylon', colour: bright(), room: 1.45, long: 0.25, collar: 'funnel', fit: 0.25, buttons: null, detail: { zip: 'full', pockets: ['low pair'] } }; o.coat = g; }
  if (cold > 0.4 && o.trousers?.cut === 'shorts' && swap('trousers')) o.trousers = { fabric: 'denim', colour: C['denim blue'], cut: 'straight', detail: {} };
  if (cold > 0.3 && !o.trousers && !o.dress && swap('skirt')) { delete o.skirt; delete o.tights; o.trousers = { fabric: 'denim', colour: d.pick([C['denim blue'], C.navy, C.charcoal]), cut: 'straight', detail: {} }; }
  if (cold > 0.3 && !o.trousers && !o.tights && !no.has('tights')) o.tights = { fabric: 'jersey', colour: d.pick([C.charcoal, C.navy, C.burgundy]) };
  // Nobody comes out on a wet dock in heels
  if ((['heels', 'platforms', 'court shoes', 'slippers', 'flats', 'mary janes', 'oxfords'].includes(o.shoes.kind) || (cold > 0.4 && ['sandals', 'slides', 'canvas shoes'].includes(o.shoes.kind))) && swap('shoes')) o.shoes = { kind: cold > 0.2 ? 'work boots' : 'canvas shoes', fabric: cold > 0.2 ? 'suede' : 'canvas', colour: cold > 0.2 ? C.brown : C.navy };
  const covered = !!o.hat && COVERS.has(o.hat.kind); if (cold > 0.62 && !covered && (!o.hat || (cold > 0.72 && SUNNY.has(o.hat.kind) && swap('hat'))) && !no.has('hat')) o.hat = { fabric: 'knit', colour: bright(), kind: d.pick(['beanie', 'beanie', 'bobble hat', 'ear flap hat']) };
  if (cold > 0.66 && !o.scarf && !o.worn?.some((w) => w.kind === 'fur hood') && !no.has('scarf') && !covered && d.chance(cold > 0.84 ? 0.8 : 0.5)) o.scarf = { fabric: 'cashmere', colour: bright(), kind: 'scarf' };
  if (cold > 0.7 && !o.gloves && !no.has('gloves')) { const mitt = d.chance(cold > 0.84 ? 0.7 : 0.25); o.gloves = { fabric: mitt ? 'knit' : d.pick(['leather', 'fleece', 'knit']), colour: mitt ? bright() : d.pick([C.charcoal, C.black, C.brown, C.navy]), long: false, ...(mitt ? { mitt: true } : {}) }; }
  if (o.scarf?.kind === 'scarf' && o.coat) o.scarf.over = true;
  if (!o.trousers && ['wellingtons', 'work boots', 'boots'].includes(o.shoes.kind)) o.shoes = { ...o.shoes, tucked: true };
  // Boots the colour of the trousers tucked into them look like the feet of a sleepsuit
  if (o.shoes.kind === 'wellingtons' && o.trousers && swap('shoes')) { const t = o.trousers.colour, far = (c: RGB) => Math.hypot(c[0] - t[0], c[1] - t[1], c[2] - t[2]); if (far(o.shoes.colour) < 0.2) { const other = [C['bottle green'], C.red, C.mustard, C.black, C.olive].filter((c) => far(c) >= 0.2); if (other.length) o.shoes = { ...o.shoes, colour: d.pick(other) }; } }
  if (o.shoes.kind === 'wellingtons' && o.trousers && !['shorts', 'wide'].includes(o.trousers.cut) && d.chance(0.86)) o.shoes = { ...o.shoes, tucked: true };
}
